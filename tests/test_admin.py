"""Служебные ручки: проверка IP за прокси и чек-лист готовности прода (v18.7)."""

from app.core import ratelimit
from tests.conftest import ADMIN_HEADERS, GIFT_PAYLOAD, session_headers


async def test_admin_endpoints_require_token(client):
    assert (await client.get("/api/admin/ip-check")).status_code == 403
    assert (await client.get("/api/admin/readiness", headers={"X-Admin-Token": "nope"})).status_code == 403


async def test_ip_check_reports_spoofing(client, monkeypatch):
    body = (await client.get("/api/admin/ip-check", headers={**ADMIN_HEADERS, "X-Real-IP": "6.6.6.6"})).json()
    assert body["client_ip"] == "6.6.6.6" and body["trust_x_real_ip"] is True
    monkeypatch.setattr(ratelimit, "TRUST_X_REAL_IP", False)
    body = (
        await client.get(
            "/api/admin/ip-check",
            headers={**ADMIN_HEADERS, "X-Real-IP": "6.6.6.6", "X-Forwarded-For": "6.6.6.6, 203.0.113.5"},
        )
    ).json()
    assert body["client_ip"] == "203.0.113.5"  # правый адрес добавлен нашим прокси


async def test_readiness_lists_todo(client):
    await client.post("/api/gifts", json=GIFT_PAYLOAD, headers=session_headers("ready"))
    body = (await client.get("/api/admin/readiness", headers=ADMIN_HEADERS)).json()
    assert body["ready"] is False
    assert "operator_filled" in body["todo"] and "telegram_admin_chat" in body["todo"]
    assert body["real_users"] == 1
    assert isinstance(body["season_year"], int)
