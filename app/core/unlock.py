"""Новогодняя полночь и «год сезона».

Сезон N — с марта N по февраль N+1: Кольцо и адвент 2026 года живут
до весны 2027-го. Год можно задать явно (SEASON_YEAR), иначе он берётся
из NEW_YEAR_UNLOCK_AT, а если нет и её — из текущей даты.
"""

import os
from datetime import datetime, timedelta, timezone


def season_year_for(now: datetime) -> int:
    return now.year if now.month >= 3 else now.year - 1


def _parse_iso(raw: str) -> datetime | None:
    try:
        parsed = datetime.fromisoformat(raw.strip())
    except ValueError:
        return None
    if parsed.tzinfo is None:
        parsed = parsed.replace(tzinfo=timezone.utc)
    return parsed.astimezone(timezone.utc)


def _resolve() -> tuple[int, datetime]:
    explicit_unlock = _parse_iso(os.getenv("NEW_YEAR_UNLOCK_AT", "")) if os.getenv("NEW_YEAR_UNLOCK_AT") else None
    raw_year = os.getenv("SEASON_YEAR", "").strip()
    if raw_year.isdigit():
        year = int(raw_year)
    elif explicit_unlock is not None:
        # Полночь Камчатки (31.12 12:00 UTC) и Москвы (21:00 UTC) — всё ещё 31 декабря;
        # «2027-01-01T00:00+00:00» тоже относится к сезону 2026 → сдвигаем на 2 дня назад.
        year = (explicit_unlock - timedelta(days=2)).year
    else:
        year = season_year_for(datetime.now(timezone.utc))
    unlock = explicit_unlock or datetime(year, 12, 31, 23, 59, 59, tzinfo=timezone.utc)
    return year, unlock


SEASON_YEAR, UNLOCK_TIMESTAMP = _resolve()
DEFAULT_UNLOCK_ISO = f"{SEASON_YEAR}-12-31T23:59:59+00:00"


def get_unlock_timestamp() -> datetime:
    return UNLOCK_TIMESTAMP


def is_new_year_unlocked(now: datetime | None = None) -> bool:
    current = now or datetime.now(timezone.utc)
    return current >= get_unlock_timestamp()
