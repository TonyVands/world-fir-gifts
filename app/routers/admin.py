"""Служебные ручки администратора (заголовок X-Admin-Token)."""

import os

from fastapi import APIRouter, Depends, Request
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core import config, ratelimit
from app.core.auth import require_admin
from app.database import get_db

router = APIRouter(prefix="/api/admin", tags=["admin"], dependencies=[Depends(require_admin)])


@router.get("/ip-check")
async def ip_check(request: Request):
    """Какие адреса видит сервер. Пришлите запрос с подставным X-Real-IP:
    если «client_ip» стал подставным — прокси его не перезаписывает, задайте TRUST_X_REAL_IP=0.
    """
    h = request.headers
    return {
        "client_ip": ratelimit.client_ip(request),
        "x_real_ip": h.get("x-real-ip"),
        "x_forwarded_for": h.get("x-forwarded-for"),
        "peer": request.client.host if request.client else None,
        "trust_proxy": ratelimit.TRUST_PROXY,
        "trust_x_real_ip": ratelimit.TRUST_X_REAL_IP,
    }


@router.get("/readiness")
async def readiness(session: AsyncSession = Depends(get_db)):
    """Чек-лист прода: что ещё не настроено перед новогодней ночью."""
    from app.database import DATABASE_URL
    from app.main import _db_mode
    from app.models import Gift, Memorial, User

    operator = {
        "OPERATOR_NAME": bool(config.OPERATOR_NAME),
        "OPERATOR_STATUS": bool(config.OPERATOR_STATUS),
        "OPERATOR_EMAIL": bool(config.OPERATOR_EMAIL),
        "OPERATOR_ADDRESS": bool(config.OPERATOR_ADDRESS),
        "DATA_LOCATION": bool(config.DATA_LOCATION),
    }
    checks = {
        "app_env_production": config.IS_PRODUCTION,
        "contact_secret_from_env": bool(os.getenv("CONTACT_ENCRYPTION_SECRET")),
        "telegram_bot": bool(config.TELEGRAM_BOT_TOKEN),
        "telegram_admin_chat": bool(config.TELEGRAM_ADMIN_CHAT_ID),
        "public_url": bool(config.PUBLIC_URL),
        "operator_filled": all(operator.values()),
        "db_external": _db_mode() == "postgresql-external",
    }
    pending_memorials = (
        await session.execute(select(func.count(Memorial.id)).where(Memorial.status == "pending"))
    ).scalar_one()
    real_users = (await session.execute(select(func.count(User.id)).where(User.is_demo.is_(False)))).scalar_one()
    hidden = (await session.execute(select(func.count(Gift.id)).where(Gift.is_quarantined.is_(True)))).scalar_one()
    todo = [k for k, ok in checks.items() if not ok]
    return {
        "ready": not todo,
        "todo": todo,
        "checks": checks,
        "operator": operator,
        "season_year": config.SEASON_YEAR,
        "unlock_at": config.get_unlock_timestamp().isoformat(),
        "ring_match_at": (config.get_ring_match_at() or None) and config.get_ring_match_at().isoformat(),
        "db_mode": _db_mode(),
        "db_is_sqlite": DATABASE_URL.startswith("sqlite"),
        "real_users": real_users,
        "hidden_gifts": hidden,
        "pending_memorials": pending_memorials,
    }
