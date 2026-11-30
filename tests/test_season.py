"""Год сезона и момент распаковки берутся из настроек, а не из кода (v18.7)."""

import importlib
from datetime import datetime, timezone

import pytest

from app.core import unlock


@pytest.fixture()
def reload_unlock(monkeypatch):
    def _reload(**env):
        for k in ("NEW_YEAR_UNLOCK_AT", "SEASON_YEAR"):
            monkeypatch.delenv(k, raising=False)
        for k, v in env.items():
            monkeypatch.setenv(k, v)
        return importlib.reload(unlock)

    yield _reload
    for k in ("NEW_YEAR_UNLOCK_AT", "SEASON_YEAR"):
        monkeypatch.delenv(k, raising=False)
    importlib.reload(unlock)


def test_season_year_rule():
    assert unlock.season_year_for(datetime(2026, 12, 1, tzinfo=timezone.utc)) == 2026
    assert unlock.season_year_for(datetime(2027, 1, 1, tzinfo=timezone.utc)) == 2026
    assert unlock.season_year_for(datetime(2027, 2, 28, tzinfo=timezone.utc)) == 2026
    assert unlock.season_year_for(datetime(2027, 3, 1, tzinfo=timezone.utc)) == 2027


@pytest.mark.parametrize(
    "raw,year",
    [
        ("2026-12-31T21:00:00+00:00", 2026),  # полночь Москвы
        ("2026-12-31T12:00:00+00:00", 2026),  # полночь Камчатки
        ("2027-01-01T00:00:00+03:00", 2026),
        ("2027-12-31T21:00:00+00:00", 2027),
    ],
)
def test_year_from_unlock_env(reload_unlock, raw, year):
    mod = reload_unlock(NEW_YEAR_UNLOCK_AT=raw)
    assert mod.SEASON_YEAR == year
    assert mod.get_unlock_timestamp() == datetime.fromisoformat(raw).astimezone(timezone.utc)


def test_explicit_season_year(reload_unlock):
    mod = reload_unlock(SEASON_YEAR="2030")
    assert mod.SEASON_YEAR == 2030
    assert mod.get_unlock_timestamp() == datetime(2030, 12, 31, 23, 59, 59, tzinfo=timezone.utc)
