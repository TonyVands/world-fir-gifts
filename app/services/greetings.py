"""«Волна поздравлений»: приём, склейка, пакетная рассылка и полуночная волна.

Антиспам устроен так, чтобы ни поток, ни злоумышленник не могли «утопить» ленту
и сервер:
  * только готовые фразы/языки/эмодзи и города из справочника — текста нет;
  * пауза для сессии (GREETING_COOLDOWN_S) и лимит на IP (GREETINGS_PER_IP_MIN);
  * пакетная рассылка: раз в GREETING_FLUSH_S секунд всем уходит ОДНО сообщение,
    одинаковые поздравления склеиваются в «×N» — нагрузка на WebSocket не растёт
    с числом пишущих;
  * пульт модератора (Telegram: /wave, /wave_on, /wave_off, /wave_slow N)
    и сигнал о всплеске.
Всё состояние — в памяти процесса (приложение работает в одном экземпляре).
"""

from __future__ import annotations

import asyncio
import logging
import time
from collections import deque
from dataclasses import dataclass, field
from datetime import datetime, timedelta, timezone

from sqlalchemy import func, select

from app.core import config
from app.data.cities import CITIES
from app.data.greetings import EMOJIS, LANGS, PHRASES

logger = logging.getLogger("worldfir.greetings")

MAX_PENDING_KEYS = 200  # разных поздравлений в одном пакете; остальное — только в счётчик
MAX_BATCH_ITEMS = 25
HISTORY_LIMIT = 40
MIDNIGHT_EMOJI = "🕛"


class GreetingError(ValueError):
    pass


@dataclass
class WaveState:
    enabled: bool = field(default_factory=lambda: config.GREETINGS_ENABLED)
    cooldown_s: int = field(default_factory=lambda: config.GREETING_COOLDOWN_S)
    accepted_total: int = 0
    overflow_total: int = 0
    last_alert: float = 0.0


state = WaveState()
_pending: dict[tuple, dict] = {}
_last_by_session: dict[str, float] = {}
_recent: deque[float] = deque()  # моменты принятых поздравлений за последнюю минуту
_session_factory = None
_lock = asyncio.Lock()


def bind_session_factory(factory) -> None:
    global _session_factory
    _session_factory = factory


def reset_state() -> None:
    """Для тестов."""
    global state
    state = WaveState()
    _pending.clear()
    _last_by_session.clear()
    _recent.clear()


# --- каталог -------------------------------------------------------------------
def catalog() -> dict:
    return {
        "langs": [{"id": k, "label": v} for k, v in LANGS.items()],
        "phrases": PHRASES,
        "emojis": EMOJIS,
        "cities": [{"name": n, "utc": v[2]} for n, v in sorted(CITIES.items(), key=lambda kv: (-kv[1][2], kv[0]))],
        "cooldown_s": state.cooldown_s,
    }


def validate(phrase: str, lang: str, emoji: str, city: str, to_city: str | None) -> None:
    if phrase not in PHRASES:
        raise GreetingError("Нет такого поздравления")
    if lang not in LANGS:
        raise GreetingError("Нет такого языка")
    if emoji not in EMOJIS:
        raise GreetingError("Нет такого значка")
    if city not in CITIES:
        raise GreetingError("Выберите город из списка")
    if to_city is not None and to_city not in CITIES:
        raise GreetingError("Выберите адресата из списка")
    if to_city == city:
        raise GreetingError("Поздравьте другой город — или весь мир")


# --- приём ---------------------------------------------------------------------
def seconds_left(session_hash: str, now: float | None = None) -> int:
    now = time.monotonic() if now is None else now
    last = _last_by_session.get(session_hash)
    if last is None:
        return 0
    return max(0, int(round(last + state.cooldown_s - now)))


def _prune(now: float) -> None:
    while _recent and now - _recent[0] > 60:
        _recent.popleft()
    if len(_last_by_session) > 50_000:  # не растим память бесконечно
        horizon = now - max(state.cooldown_s, 60)
        for k in [k for k, t in _last_by_session.items() if t < horizon]:
            _last_by_session.pop(k, None)


def submit(session_hash: str, phrase: str, lang: str, emoji: str, city: str, to_city: str | None) -> int:
    """Принимает поздравление в ближайший пакет. Возвращает паузу до следующего."""
    if not state.enabled:
        raise PermissionError("Лента поздравлений на паузе — загляните чуть позже 🎄")
    validate(phrase, lang, emoji, city, to_city)
    now = time.monotonic()
    left = seconds_left(session_hash, now)
    if left > 0:
        raise TimeoutError(left)
    _last_by_session[session_hash] = now
    _prune(now)
    _recent.append(now)
    state.accepted_total += 1
    key = (phrase, lang, emoji, city, to_city)
    if key in _pending:
        _pending[key]["count"] += 1
    elif len(_pending) < MAX_PENDING_KEYS:
        _pending[key] = {"phrase": phrase, "lang": lang, "emoji": emoji, "city": city, "to_city": to_city, "count": 1}
    else:
        state.overflow_total += 1
    _maybe_alert(now)
    return state.cooldown_s


def _maybe_alert(now: float) -> None:
    if len(_recent) < config.GREETING_ALERT_PER_MIN or now - state.last_alert < 15 * 60:
        return
    state.last_alert = now
    from app.services import telegram as tg

    if config.TELEGRAM_ADMIN_CHAT_ID and tg.enabled():
        tg.schedule(
            tg.send_message(
                config.TELEGRAM_ADMIN_CHAT_ID,
                f"🌊 Всплеск поздравлений: {len(_recent)} за минуту (порог {config.GREETING_ALERT_PER_MIN}).\n"
                f"Пауза сейчас {state.cooldown_s} с. Замедлить: /wave_slow 60 · выключить: /wave_off",
            )
        )


# --- пакетная рассылка -----------------------------------------------------------
def _iso_utc(dt: datetime | None) -> str | None:
    if dt is None:
        return None
    if dt.tzinfo is None:  # SQLite отдаёт время без пояса — в базе оно всегда UTC
        dt = dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc).isoformat()


def _dto(row) -> dict:
    return {
        "id": row.id,
        "kind": row.kind,
        "phrase": row.phrase,
        "lang": row.lang,
        "emoji": row.emoji,
        "city": row.city,
        "to_city": row.to_city,
        "utc": row.utc,
        "count": row.count,
        "created_at": _iso_utc(row.created_at),
    }


async def flush_once(session) -> list[dict]:
    """Забирает накопленное, сохраняет и рассылает одним сообщением."""
    from app.models import Greeting
    from app.routers.ws import ws_manager

    async with _lock:
        batch = list(_pending.values())
        _pending.clear()
    if not batch:
        return []
    batch.sort(key=lambda x: -x["count"])
    rows = [Greeting(kind="user", **item) for item in batch]
    session.add_all(rows)
    await session.commit()
    items = [_dto(r) for r in rows[:MAX_BATCH_ITEMS]]
    extra = sum(r.count for r in rows[MAX_BATCH_ITEMS:])
    await ws_manager.broadcast_event(
        "greetings", {"items": items, "more": extra, "online": len(ws_manager.active_connections)}
    )
    return items


async def flush_loop() -> None:
    while True:
        await asyncio.sleep(config.GREETING_FLUSH_S)
        if not _pending or _session_factory is None:
            continue
        try:
            async with _session_factory() as session:
                await flush_once(session)
        except Exception:  # noqa: BLE001
            logger.exception("[Greetings] не удалось разослать пакет")


# --- полуночная волна --------------------------------------------------------------
def midnight_schedule(year: int | None = None) -> list[tuple[datetime, float]]:
    """(момент UTC, смещение) для каждого пояса из справочника — от Киритимати до Гонолулу."""
    year = year or config.SEASON_YEAR
    new_year_utc = datetime(year + 1, 1, 1, tzinfo=timezone.utc)
    offsets = sorted({v[2] for v in CITIES.values()}, reverse=True)
    return [(new_year_utc - timedelta(hours=off), off) for off in offsets]


async def record_midnight(session, year: int, offset: float, at: datetime, broadcast: bool) -> bool:
    from app.models import Greeting
    from app.routers.ws import ws_manager

    gid = f"midnight-{year}-{offset:g}"
    if await session.get(Greeting, gid) is not None:
        return False
    row = Greeting(
        id=gid, kind="midnight", phrase="happy_ny", lang="ru", emoji=MIDNIGHT_EMOJI, city="", utc=offset, count=1, created_at=at
    )
    session.add(row)
    await session.commit()
    if broadcast:
        await ws_manager.broadcast_event("greetings", {"items": [_dto(row)], "more": 0})
    return True


async def catch_up_midnights(session, now: datetime | None = None, year: int | None = None) -> int:
    """После перезапуска: дописать уже наступившие полуночи (без рассылки)."""
    now = now or datetime.now(timezone.utc)
    year = year or config.SEASON_YEAR
    added = 0
    for at, off in midnight_schedule(year):
        if at <= now and now - at < timedelta(days=3):
            added += await record_midnight(session, year, off, at, broadcast=False)
    return added


async def midnight_loop() -> None:
    if _session_factory is None:
        return
    year = config.SEASON_YEAR
    try:
        async with _session_factory() as session:
            await catch_up_midnights(session, year=year)
    except Exception:  # noqa: BLE001
        logger.exception("[Greetings] не удалось восстановить полуночи")
    for at, off in midnight_schedule(year):
        delay = (at - datetime.now(timezone.utc)).total_seconds()
        if delay < 0:
            continue
        await asyncio.sleep(delay)
        try:
            async with _session_factory() as session:
                await record_midnight(session, year, off, at, broadcast=True)
            logger.info("[Greetings] Новый год пришёл в UTC%+g", off)
        except Exception:  # noqa: BLE001
            logger.exception("[Greetings] не удалось отметить полночь UTC%+g", off)


# --- лента и статистика ------------------------------------------------------------
async def history(session, limit: int = HISTORY_LIMIT) -> list[dict]:
    from app.models import Greeting

    rows = (
        await session.execute(select(Greeting).order_by(Greeting.created_at.desc()).limit(limit))
    ).scalars().all()
    return [_dto(r) for r in reversed(rows)]


async def stats(session, now: datetime | None = None) -> dict:
    from app.models import Greeting

    now = now or datetime.now(timezone.utc)
    since = now - timedelta(hours=24)
    total, cities = (
        await session.execute(
            select(func.coalesce(func.sum(Greeting.count), 0), func.count(func.distinct(Greeting.city))).where(
                Greeting.kind == "user", Greeting.created_at >= since
            )
        )
    ).one()
    return {
        "day_total": int(total),
        "day_cities": int(cities),
        "last_minute": len(_recent),
        "enabled": state.enabled,
        "cooldown_s": state.cooldown_s,
        "overflow_total": state.overflow_total,
        "online": _online(),
    }


def _online() -> int:
    from app.routers.ws import ws_manager

    return len(ws_manager.active_connections)


def set_enabled(on: bool) -> None:
    state.enabled = on
    logger.warning("[Greetings] Лента %s модератором", "включена" if on else "выключена")


def set_cooldown(seconds: int) -> int:
    state.cooldown_s = max(5, min(3600, int(seconds)))
    return state.cooldown_s
