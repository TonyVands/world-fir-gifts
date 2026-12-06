"""Удаление данных участника не разрывает Кольцо Чудес (v18.7)."""

from sqlalchemy import select

from app.models import ExchangeRingHandshake
from tests.test_api_handshakes import _create_masters, _match_ring, locked, unlocked  # noqa: F401


async def _links(db_session) -> dict[str, str]:
    rows = (await db_session.execute(select(ExchangeRingHandshake))).scalars().all()
    return {hs.giver_user_id: hs.receiver_user_id for hs in rows}


def _is_single_cycle(links: dict[str, str]) -> bool:
    if not links:
        return True
    start = next(iter(links))
    seen, cur = set(), start
    while cur not in seen:
        seen.add(cur)
        cur = links.get(cur)
        if cur is None:
            return False
    return cur == start and seen == set(links) == set(links.values())


async def test_delete_me_heals_ring(client, db_session, locked):  # noqa: F811
    masters = await _create_masters(client, 5)
    await _match_ring(client)
    before = await _links(db_session)
    assert _is_single_cycle(before)

    leaver = next(iter(masters))
    santa = next(g for g, r in before.items() if r == leaver)
    recipient = before[leaver]

    res = await client.delete("/api/users/me", headers=masters[leaver])
    assert res.status_code == 200
    db_session.expire_all()
    after = await _links(db_session)

    assert leaver not in after and leaver not in after.values()
    assert after[santa] == recipient  # X→U→Y стало X→Y
    assert len(after) == 4
    assert _is_single_cycle(after)
    status = (await client.get("/api/ring/status")).json()
    assert status["participants"] == 4 and status["handshakes"] == 4


async def test_delete_me_after_unlock_resets_consents(client, db_session, locked, monkeypatch):  # noqa: F811
    from datetime import datetime, timezone

    from app.core import unlock as unlock_module

    masters = await _create_masters(client, 3)
    await _match_ring(client)
    monkeypatch.setattr(unlock_module, "UNLOCK_TIMESTAMP", datetime(2020, 1, 1, tzinfo=timezone.utc))
    before = await _links(db_session)
    leaver = next(iter(masters))
    santa = next(g for g, r in before.items() if r == leaver)

    # Санта уже дал согласие своему (уходящему) получателю
    cards = (await client.get("/api/handshakes/my-ring", headers=masters[santa])).json()
    to_leaver = next(c for c in cards if c["role"] == "MY_RECIPIENT")
    assert (await client.post(f"/api/handshakes/{to_leaver['handshake_id']}/consent", headers=masters[santa])).status_code == 200

    assert (await client.delete("/api/users/me", headers=masters[leaver])).status_code == 200
    db_session.expire_all()
    hs = (
        await db_session.execute(select(ExchangeRingHandshake).where(ExchangeRingHandshake.giver_user_id == santa))
    ).scalar_one()
    assert hs.receiver_user_id == before[leaver]
    assert hs.giver_consent is False and hs.receiver_consent is False and hs.unlocked_contact_at is None
    assert _is_single_cycle(await _links(db_session))


async def test_delete_me_ring_of_two_leaves_nobody_paired(client, db_session, locked):  # noqa: F811
    masters = await _create_masters(client, 2)
    await _match_ring(client)
    leaver = next(iter(masters))
    assert (await client.delete("/api/users/me", headers=masters[leaver])).status_code == 200
    db_session.expire_all()
    assert await _links(db_session) == {}
