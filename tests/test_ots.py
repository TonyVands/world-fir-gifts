"""OpenTimestamps: разбор .ots и апгрейд до подтверждения в Bitcoin (без сети)."""

import hashlib

import httpx
from sqlalchemy import select

from app.services import ots
from app.services.memorial import OTS_MAGIC, OTS_OP_SHA256, _merge_calendar_replies

_RealClient = httpx.AsyncClient
CAL_A = "https://a.cal.test"
CAL_B = "https://b.cal.test"


def _pending(uri: str) -> bytes:
    return b"\x00" + ots.TAG_PENDING + ots.varbytes(ots.varbytes(uri.encode()))


def _calendar_reply(nonce: bytes, uri: str) -> bytes:
    # как отвечает настоящий календарь на POST /digest: append(nonce) → sha256 → pending
    return b"\xf0" + ots.varbytes(nonce) + b"\x08" + _pending(uri)


def _proof(digest: bytes) -> bytes:
    replies = [_calendar_reply(b"A" * 16, CAL_A), _calendar_reply(b"B" * 16, CAL_B)]
    return OTS_MAGIC + b"\x01" + OTS_OP_SHA256 + digest + _merge_calendar_replies(replies)


def _pending_msg(digest: bytes, nonce: bytes) -> bytes:
    return hashlib.sha256(digest + nonce).digest()


def _upgrade_reply(height: int) -> bytes:
    # ветка от сообщения до заголовка блока: prepend → sha256 → bitcoin(height)
    return b"\xf1" + ots.varbytes(b"\x11" * 32) + b"\x08" + b"\x00" + ots.TAG_BITCOIN + ots.varbytes(ots.varuint(height))


def _mock_client(ready: dict[str, int], digest: bytes, seen: list[str]) -> httpx.AsyncClient:
    def handler(request: httpx.Request) -> httpx.Response:
        seen.append(str(request.url))
        base = f"{request.url.scheme}://{request.url.host}"
        nonce = b"A" * 16 if base == CAL_A else b"B" * 16
        assert request.url.path == f"/timestamp/{_pending_msg(digest, nonce).hex()}"
        if base in ready:
            return httpx.Response(200, content=_upgrade_reply(ready[base]))
        return httpx.Response(404)

    return _RealClient(transport=httpx.MockTransport(handler))


def test_roundtrip_and_pending():
    digest = hashlib.sha256(b"record").digest()
    proof = _proof(digest)
    d, ts = ots.parse_file(proof)
    assert d == digest
    assert ots.serialize_file(d, ts) == proof
    assert sorted(uri for _, uri in ots.pending_uris(ts)) == [CAL_A, CAL_B]
    assert ots.bitcoin_heights(ts) == []


async def test_upgrade_not_ready_then_ready():
    digest = hashlib.sha256(b"record").digest()
    proof = _proof(digest)
    seen: list[str] = []
    async with _mock_client({}, digest, seen) as client:
        same, height = await ots.upgrade(proof, [CAL_A, CAL_B], client)
    assert height is None and same == proof and len(seen) == 2

    async with _mock_client({CAL_B: 925_001}, digest, seen) as client:
        upgraded, height = await ots.upgrade(proof, [CAL_A, CAL_B], client)
    assert height == 925_001
    d, ts = ots.parse_file(upgraded)
    assert ots.bitcoin_heights(ts) == [925_001]
    # путь до блока вычисляется заново из дайджеста — доказательство самодостаточно
    node = next(n for n in ots.walk(ts) if any(t == ots.TAG_BITCOIN for t, _ in n.attestations))
    expected = hashlib.sha256(b"\x11" * 32 + _pending_msg(digest, b"B" * 16)).digest()
    assert node.msg == expected


async def test_upgrade_ignores_unknown_calendars():
    digest = hashlib.sha256(b"record").digest()
    seen: list[str] = []
    async with _mock_client({CAL_A: 1}, digest, seen) as client:
        _, height = await ots.upgrade(_proof(digest), [CAL_B], client)  # CAL_A не в списке
    assert height is None
    assert all(CAL_B in u for u in seen)


async def test_upgrade_pending_stamps_marks_confirmed(db_session, monkeypatch):
    from app.core import config
    from app.models import Memorial
    from app.services import memorial as memsvc

    digest = hashlib.sha256(b"memorial").digest()
    m = Memorial(
        creator_hash="h1:x", full_name="Тест", death_date="2020-01-01", portrait={},
        status="approved", record_hash=digest.hex(), ots_status="submitted", ots_proof=_proof(digest),
    )
    db_session.add(m)
    await db_session.commit()
    monkeypatch.setattr(config, "OTS_CALENDARS", [CAL_A, CAL_B])
    seen: list[str] = []
    monkeypatch.setattr(memsvc.httpx, "AsyncClient", lambda *a, **kw: _mock_client({CAL_A: 930_000}, digest, seen))
    assert await memsvc.upgrade_pending_stamps(db_session) == 1
    row = (await db_session.execute(select(Memorial))).scalar_one()
    assert row.ots_status == "confirmed" and row.ots_block == 930_000
    assert ots.bitcoin_heights(ots.parse_file(bytes(row.ots_proof))[1]) == [930_000]
