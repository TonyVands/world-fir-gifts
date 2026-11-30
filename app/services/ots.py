"""Минимальная реализация формата OpenTimestamps (.ots) и «апгрейда» доказательства.

Сразу после отправки хеша календарь отвечает «ожидающим» доказательством
(PendingAttestation с адресом календаря). Через несколько часов календарь
записывает общий корень в блок Bitcoin, и по запросу
GET <календарь>/timestamp/<hex сообщения> отдаёт недостающую ветку до блока.
Апгрейд — пройти по дереву, для каждого ожидающего свидетельства спросить
календарь и вклеить ответ. Тогда файл .ots проверяется на opentimestamps.org
без обращения к календарям: от хеша записи до заголовка блока Bitcoin.

Формат (как в python-opentimestamps):
  файл      = MAGIC, varuint(версия=1), op хеша файла (0x08 = sha256), дайджест, timestamp
  timestamp = элементы; перед каждым, кроме последнего, байт 0xff
  элемент   = 0x00 + тег(8) + varbytes(payload)    — свидетельство
            | op [+ varbytes(arg)] + timestamp      — операция и ветка от её результата
"""

from __future__ import annotations

import hashlib
import logging
from dataclasses import dataclass, field

import httpx

logger = logging.getLogger("worldfir.ots")

MAGIC = b"\x00OpenTimestamps\x00\x00Proof\x00\xbf\x89\xe2\xe8\x84\xe8\x92\x94"
TAG_PENDING = bytes.fromhex("83dfe30d2ef90c8e")
TAG_BITCOIN = bytes.fromhex("0588960d73d71901")
OP_SHA256, OP_SHA1, OP_RIPEMD160 = 0x08, 0x02, 0x03
OP_APPEND, OP_PREPEND, OP_REVERSE, OP_HEXLIFY = 0xF0, 0xF1, 0xF2, 0xF3
BINARY_OPS = (OP_APPEND, OP_PREPEND)
UNARY_OPS = (OP_SHA256, OP_SHA1, OP_RIPEMD160, OP_REVERSE, OP_HEXLIFY)
MAX_DEPTH = 256
MAX_MSG = 4096


class OtsError(ValueError):
    pass


@dataclass
class Timestamp:
    msg: bytes
    attestations: list[tuple[bytes, bytes]] = field(default_factory=list)  # (тег, payload)
    ops: list[tuple[int, bytes, "Timestamp"]] = field(default_factory=list)  # (op, arg, ветка)


# --- varint / varbytes ------------------------------------------------------
class _Reader:
    def __init__(self, data: bytes, pos: int = 0):
        self.data, self.pos = data, pos

    def byte(self) -> int:
        if self.pos >= len(self.data):
            raise OtsError("Файл .ots обрывается")
        b = self.data[self.pos]
        self.pos += 1
        return b

    def bytes(self, n: int) -> bytes:
        if self.pos + n > len(self.data):
            raise OtsError("Файл .ots обрывается")
        out = self.data[self.pos : self.pos + n]
        self.pos += n
        return out

    def varuint(self) -> int:
        value, shift = 0, 0
        while True:
            b = self.byte()
            value |= (b & 0x7F) << shift
            if not b & 0x80:
                return value
            shift += 7
            if shift > 63:
                raise OtsError("Слишком длинное число в .ots")

    def varbytes(self, limit: int = 8192) -> bytes:
        n = self.varuint()
        if n > limit:
            raise OtsError("Слишком длинное поле в .ots")
        return self.bytes(n)


def varuint(n: int) -> bytes:
    out = bytearray()
    while True:
        b = n & 0x7F
        n >>= 7
        if n:
            out.append(b | 0x80)
        else:
            out.append(b)
            return bytes(out)


def varbytes(b: bytes) -> bytes:
    return varuint(len(b)) + b


# --- операции ----------------------------------------------------------------
def apply_op(op: int, arg: bytes, msg: bytes) -> bytes:
    if op == OP_APPEND:
        out = msg + arg
    elif op == OP_PREPEND:
        out = arg + msg
    elif op == OP_SHA256:
        out = hashlib.sha256(msg).digest()
    elif op == OP_SHA1:
        out = hashlib.sha1(msg).digest()  # noqa: S324 — так устроен формат
    elif op == OP_RIPEMD160:
        try:
            out = hashlib.new("ripemd160", msg).digest()
        except ValueError as exc:  # нет в сборке OpenSSL
            raise OtsError("ripemd160 недоступен") from exc
    elif op == OP_REVERSE:
        out = msg[::-1]
    elif op == OP_HEXLIFY:
        out = msg.hex().encode()
    else:
        raise OtsError(f"Неизвестная операция 0x{op:02x}")
    if len(out) > MAX_MSG:
        raise OtsError("Слишком длинное сообщение в .ots")
    return out


# --- разбор и сборка ---------------------------------------------------------
def _parse_item(r: _Reader, ts: Timestamp, depth: int) -> None:
    tag = r.byte()
    if tag == 0x00:
        att_tag = r.bytes(8)
        ts.attestations.append((att_tag, r.varbytes()))
        return
    if tag in BINARY_OPS:
        arg = r.varbytes(MAX_MSG)
    elif tag in UNARY_OPS:
        arg = b""
    else:
        raise OtsError(f"Неизвестная операция 0x{tag:02x}")
    child = _parse_ts(r, apply_op(tag, arg, ts.msg), depth + 1)
    ts.ops.append((tag, arg, child))


def _parse_ts(r: _Reader, msg: bytes, depth: int = 0) -> Timestamp:
    if depth > MAX_DEPTH:
        raise OtsError("Слишком глубокое дерево .ots")
    ts = Timestamp(msg)
    while True:
        if r.pos < len(r.data) and r.data[r.pos] == 0xFF:
            r.pos += 1
            _parse_item(r, ts, depth)
            continue
        _parse_item(r, ts, depth)
        return ts


def parse_timestamp(data: bytes, msg: bytes) -> Timestamp:
    r = _Reader(data)
    ts = _parse_ts(r, msg)
    if r.pos != len(data):
        raise OtsError("Лишние байты после дерева .ots")
    return ts


def serialize_timestamp(ts: Timestamp) -> bytes:
    items: list[bytes] = [b"\x00" + tag + varbytes(payload) for tag, payload in ts.attestations]
    for op, arg, child in ts.ops:
        items.append(bytes([op]) + (varbytes(arg) if op in BINARY_OPS else b"") + serialize_timestamp(child))
    if not items:
        raise OtsError("Пустая ветка .ots")
    return b"".join(b"\xff" + it for it in items[:-1]) + items[-1]


def parse_file(data: bytes) -> tuple[bytes, Timestamp]:
    if not data.startswith(MAGIC):
        raise OtsError("Это не файл OpenTimestamps")
    r = _Reader(data, len(MAGIC))
    if r.varuint() != 1:
        raise OtsError("Неизвестная версия .ots")
    if r.byte() != OP_SHA256:
        raise OtsError("Ожидался хеш файла SHA-256")
    digest = r.bytes(32)
    ts = _parse_ts(r, digest)
    if r.pos != len(data):
        raise OtsError("Лишние байты после дерева .ots")
    return digest, ts


def serialize_file(digest: bytes, ts: Timestamp) -> bytes:
    return MAGIC + varuint(1) + bytes([OP_SHA256]) + digest + serialize_timestamp(ts)


def walk(ts: Timestamp):
    yield ts
    for _, _, child in ts.ops:
        yield from walk(child)


def pending_uris(ts: Timestamp) -> list[tuple[Timestamp, str]]:
    out = []
    for node in walk(ts):
        for tag, payload in node.attestations:
            if tag == TAG_PENDING:
                try:
                    uri = _Reader(payload).varbytes(1000).decode("ascii")
                except (OtsError, UnicodeDecodeError):
                    continue
                out.append((node, uri))
    return out


def bitcoin_heights(ts: Timestamp) -> list[int]:
    heights = []
    for node in walk(ts):
        for tag, payload in node.attestations:
            if tag == TAG_BITCOIN:
                try:
                    heights.append(_Reader(payload).varuint())
                except OtsError:
                    continue
    return heights


def _merge(into: Timestamp, other: Timestamp) -> None:
    if into.msg != other.msg:
        raise OtsError("Ответ календаря не к тому сообщению")
    for att in other.attestations:
        if att not in into.attestations:
            into.attestations.append(att)
    for op, arg, child in other.ops:
        same = next((c for o, a, c in into.ops if o == op and a == arg), None)
        if same is not None:
            _merge(same, child)
        else:
            into.ops.append((op, arg, child))


async def upgrade(proof: bytes, allowed_calendars: list[str], client: httpx.AsyncClient | None = None) -> tuple[bytes, int | None]:
    """Дотягивает ожидающие свидетельства до Bitcoin.

    Возвращает (новый .ots, наименьшая высота блока или None, если ещё не готово).
    Обращается только к календарям из allowed_calendars (адреса из файла не доверяем).
    """
    digest, ts = parse_file(proof)
    allowed = {c.rstrip("/") for c in allowed_calendars}
    own_client = client is None
    client = client or httpx.AsyncClient(timeout=15.0)
    try:
        for node, uri in pending_uris(ts):
            base = uri.rstrip("/")
            if base not in allowed or not base.startswith("https://"):
                continue
            try:
                res = await client.get(
                    f"{base}/timestamp/{node.msg.hex()}",
                    headers={"Accept": "application/vnd.opentimestamps.v1", "User-Agent": "elka-mira"},
                )
            except Exception as exc:  # noqa: BLE001 — сеть
                logger.info("[OTS] календарь %s не ответил: %s", base, exc)
                continue
            if res.status_code != 200 or not res.content or len(res.content) > 20000:
                continue  # 404 — ещё не в блоке
            try:
                _merge(node, parse_timestamp(res.content, node.msg))
            except OtsError as exc:
                logger.warning("[OTS] некорректный ответ календаря %s: %s", base, exc)
    finally:
        if own_client:
            await client.aclose()
    heights = bitcoin_heights(ts)
    return serialize_file(digest, ts), (min(heights) if heights else None)
