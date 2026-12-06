"""Диагностика ключей шифрования контактов и прежние ключи (v18.9)."""

import pytest

from app.core import security
from app.core.security import CryptoService, token_created_at
from tests.conftest import ADMIN_HEADERS, GIFT_PAYLOAD, session_headers


@pytest.fixture()
def swap_key(monkeypatch):
    def _swap(service: CryptoService):
        monkeypatch.setattr(security, "crypto_service", service)

    return _swap


async def test_diagnostics_report_unreadable_and_try_key(client, swap_key, monkeypatch):
    old = CryptoService(secret="old-secret", salt="old-salt", legacy=[])
    swap_key(old)
    monkeypatch.setattr("app.routers.gifts.encrypt_contact", old.encrypt_contact, raising=False)
    assert (await client.post("/api/gifts", json=GIFT_PAYLOAD, headers=session_headers("k1"))).status_code == 201

    swap_key(CryptoService(secret="new-secret", salt="new-salt", legacy=[]))
    body = (await client.get("/api/admin/contacts/keys", headers=ADMIN_HEADERS)).json()
    assert body["by_key"].get("НЕ ЧИТАЕТСЯ", 0) >= 1
    assert body["unreadable_by_day"]
    assert "НЕ ЧИТАЕТСЯ" in body["created_between"]
    assert "new-secret" not in str(body) and "old-secret" not in str(body)

    wrong = (await client.post("/api/admin/contacts/try-key", json={"secret": "nope", "salt": "old-salt"}, headers=ADMIN_HEADERS)).json()
    assert wrong["opens"] == {"custom-salt": 0}
    right = (await client.post("/api/admin/contacts/try-key", json={"secret": "old-secret", "salt": "old-salt"}, headers=ADMIN_HEADERS)).json()
    assert right["opens"]["custom-salt"] == right["unreadable_total"] >= 1


async def test_admin_only(client):
    assert (await client.get("/api/admin/contacts/keys")).status_code == 403
    assert (await client.post("/api/admin/contacts/try-key", json={"secret": "x"})).status_code == 403


def test_legacy_env_keys_decrypt_and_rotate(monkeypatch):
    old = CryptoService(secret="old-secret", salt="old-salt", legacy=[])
    token = old.encrypt_contact("@friend")
    assert token_created_at(token) is not None

    monkeypatch.setenv("CONTACT_ENCRYPTION_LEGACY", "zzz;old-secret|old-salt")
    new = CryptoService(secret="new-secret", salt="new-salt")
    assert new.decrypt_contact(token) == "@friend"
    assert new.which_key(token).startswith("legacy2/")
    rotated = new.rotate_token(token)
    assert rotated and new.decrypts_with_primary(rotated)
    assert "legacy2/custom-salt" in new.describe()["known_keys"]


def test_without_legacy_token_is_unreadable(monkeypatch):
    monkeypatch.delenv("CONTACT_ENCRYPTION_LEGACY", raising=False)
    token = CryptoService(secret="old-secret", salt="old-salt", legacy=[]).encrypt_contact("@x")
    new = CryptoService(secret="new-secret", salt="new-salt")
    assert new.decrypt_contact(token) == security.PROTECTED_PLACEHOLDER
    assert new.which_key(token) is None
