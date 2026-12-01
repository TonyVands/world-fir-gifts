"""«Волна поздравлений»: каталог, антиспам, пакетная рассылка, полуночная волна, пульт."""

from datetime import datetime, timezone

import pytest

from app.core import config, ratelimit
from app.services import greetings as wave
from app.services import telegram
from tests.conftest import ADMIN_HEADERS, session_headers

OK = {"phrase": "happy_ny", "lang": "es", "emoji": "🎆", "city": "Казань"}


@pytest.fixture(autouse=True)
def _fresh_wave(monkeypatch):
    wave.reset_state()
    sent: list[tuple[str, dict]] = []

    async def fake_broadcast(event, payload):
        sent.append((event, payload))

    from app.routers.ws import ws_manager

    monkeypatch.setattr(ws_manager, "broadcast_event", fake_broadcast)
    yield sent
    wave.reset_state()


async def test_catalog_is_complete(client):
    body = (await client.get("/api/greetings/catalog")).json()
    langs = {lang["id"] for lang in body["langs"]}
    assert {"ru", "en", "zh"} <= langs
    assert all(set(texts) == langs for texts in body["phrases"].values())
    cities = {c["name"]: c["utc"] for c in body["cities"]}
    assert cities["Москва"] == 3 and cities["Киритимати"] == 14
    assert body["cities"][0]["utc"] == 14  # список идёт по ходу полуночи


async def test_post_requires_session_and_valid_ids(client):
    assert (await client.post("/api/greetings", json=OK)).status_code == 401
    h = session_headers("w-valid")
    for bad in (
        {**OK, "phrase": "мат"},
        {**OK, "lang": "xx"},
        {**OK, "emoji": "💩"},
        {**OK, "city": "Нигдеград"},
        {**OK, "to_city": "Казань"},
    ):
        res = await client.post("/api/greetings", json=bad, headers=h)
        assert res.status_code == 422, bad


async def test_cooldown_per_session(client):
    h = session_headers("w-cool")
    first = await client.post("/api/greetings", json=OK, headers=h)
    assert first.status_code == 202 and first.json()["next_in_s"] == config.GREETING_COOLDOWN_S
    again = await client.post("/api/greetings", json=OK, headers=h)
    assert again.status_code == 429 and int(again.headers["Retry-After"]) > 0
    other = await client.post("/api/greetings", json=OK, headers=session_headers("w-cool-2"))
    assert other.status_code == 202


async def test_ip_limit(client, monkeypatch):
    monkeypatch.setattr(ratelimit, "ENABLED", True)
    monkeypatch.setattr(config, "GREETINGS_PER_IP_MIN", 2)
    codes = [
        (await client.post("/api/greetings", json=OK, headers={**session_headers(f"w-ip{i}"), "X-Real-IP": "198.51.100.9"})).status_code
        for i in range(3)
    ]
    assert codes == [202, 202, 429]


async def test_batch_merges_duplicates_and_broadcasts_once(client, db_session, _fresh_wave):
    for i in range(3):
        assert (await client.post("/api/greetings", json=OK, headers=session_headers(f"w-b{i}"))).status_code == 202
    to_moscow = {**OK, "lang": "ru", "phrase": "warmth", "to_city": "Москва"}
    assert (await client.post("/api/greetings", json=to_moscow, headers=session_headers("w-b9"))).status_code == 202

    items = await wave.flush_once(db_session)
    assert len(_fresh_wave) == 1, "один пакет — одно сообщение всем"
    event, payload = _fresh_wave[0]
    assert event == "greetings" and payload["more"] == 0
    assert [(i["phrase"], i["count"]) for i in items] == [("happy_ny", 3), ("warmth", 1)]
    assert await wave.flush_once(db_session) == []  # пусто — ничего не шлём
    assert len(_fresh_wave) == 1

    feed = (await client.get("/api/greetings")).json()
    assert [(i["city"], i["to_city"], i["count"]) for i in feed["items"]] == [("Казань", None, 3), ("Казань", "Москва", 1)]
    assert feed["stats"]["day_total"] == 4 and feed["stats"]["day_cities"] == 1


async def test_overflow_is_counted_not_queued(client, monkeypatch):
    monkeypatch.setattr(wave, "MAX_PENDING_KEYS", 1)
    await client.post("/api/greetings", json=OK, headers=session_headers("w-o1"))
    await client.post("/api/greetings", json={**OK, "city": "Москва"}, headers=session_headers("w-o2"))
    assert len(wave._pending) == 1 and wave.state.overflow_total == 1


async def test_admin_control(client):
    assert (await client.post("/api/greetings/control", json={"enabled": False})).status_code == 403
    st = (await client.post("/api/greetings/control", json={"enabled": False, "cooldown_s": 90}, headers=ADMIN_HEADERS)).json()
    assert st["enabled"] is False and st["cooldown_s"] == 90
    res = await client.post("/api/greetings", json=OK, headers=session_headers("w-off"))
    assert res.status_code == 503


def test_midnight_schedule():
    sched = wave.midnight_schedule(2026)
    assert sched[0] == (datetime(2026, 12, 31, 10, 0, tzinfo=timezone.utc), 14)  # Киритимати
    moscow = next(at for at, off in sched if off == 3)
    assert moscow == datetime(2026, 12, 31, 21, 0, tzinfo=timezone.utc)
    assert sched[-1][1] == -10  # Гонолулу — последним
    assert [at for at, _ in sched] == sorted(at for at, _ in sched)


async def test_catch_up_midnights_idempotent(client, db_session):
    now = datetime(2026, 12, 31, 21, 30, tzinfo=timezone.utc)  # Москва уже, Калининград ещё нет
    added = await wave.catch_up_midnights(db_session, now=now, year=2026)
    assert added == len([1 for at, _ in wave.midnight_schedule(2026) if at <= now])
    assert await wave.catch_up_midnights(db_session, now=now, year=2026) == 0
    items = (await client.get("/api/greetings")).json()["items"]
    mids = [i for i in items if i["kind"] == "midnight"]
    assert mids[-1]["utc"] == 3 and mids[0]["utc"] == 14


async def test_telegram_wave_commands(db_session, monkeypatch):
    async def fake_send(chat_id, text):
        return True

    monkeypatch.setattr(telegram, "send_message", fake_send)
    monkeypatch.setattr(config, "TELEGRAM_ADMIN_CHAT_ID", "42")

    def upd(chat, text):
        return {"message": {"chat": {"id": chat}, "text": text}}

    stranger = await telegram.handle_update(db_session, upd(7, "/wave_off"))
    assert "Волна" not in stranger and wave.state.enabled is True
    off = await telegram.handle_update(db_session, upd(42, "/wave_off"))
    assert "выключена" in off and wave.state.enabled is False
    slow = await telegram.handle_update(db_session, upd(42, "/wave_slow 60"))
    assert "60 с" in slow and wave.state.cooldown_s == 60
    on = await telegram.handle_update(db_session, upd(42, "/wave_on"))
    assert "включена" in on and wave.state.enabled is True
