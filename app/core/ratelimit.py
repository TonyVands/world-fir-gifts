"""Простой in-memory rate limit (скользящее окно).

Работает в пределах одного процесса — приложение запускается в одном
воркере uvicorn и одной реплике (см. DEPLOY.md). Лимиты по IP сделаны
щедрыми: в новогоднюю ночь много людей сидит за одним NAT мобильного
оператора, и честных пользователей резать нельзя.
"""

import hashlib
import hmac
import ipaddress
import os
import time
from collections import deque

from fastapi import HTTPException, Request

ENABLED = os.getenv("RATE_LIMIT_ENABLED", "1") != "0"
TRUST_PROXY = os.getenv("TRUST_PROXY", "1") != "0"
# X-Real-IP можно подделать, если входной прокси его не перезаписывает.
# Проверка: GET /api/admin/ip-check с подставным X-Real-IP (см. DEPLOY.md).
# Если подмена проходит — TRUST_X_REAL_IP=0, и берётся правый адрес X-Forwarded-For.
TRUST_X_REAL_IP = os.getenv("TRUST_X_REAL_IP", "1") != "0"

_buckets: dict[str, deque] = {}
_MAX_KEYS = 100_000


def client_ip(request: Request) -> str:
    if TRUST_PROXY:
        real_ip = request.headers.get("x-real-ip") if TRUST_X_REAL_IP else None
        if real_ip:
            return real_ip.strip()
        xff = request.headers.get("x-forwarded-for")
        if xff:
            # Правый адрес добавлен нашим входным прокси — его не подделать.
            return xff.split(",")[-1].strip()
    return request.client.host if request.client else "unknown"


def network_tag(request: Request) -> str:
    """Обезличенный отпечаток сети клиента (для подсчёта «разных людей»).

    IPv4 — адрес целиком (за NAT оператора честные люди и так делят адрес),
    IPv6 — префикс /64 (внутри него адреса меняются бесплатно).
    Хранится только HMAC, сам IP восстановить нельзя.
    """
    ip = client_ip(request)
    try:
        addr = ipaddress.ip_address(ip)
        if addr.version == 6:
            ip = str(ipaddress.ip_network(f"{ip}/64", strict=False).network_address) + "/64"
    except ValueError:
        pass
    key = (os.getenv("CONTACT_ENCRYPTION_SALT", "") + "|wfg-net").encode("utf-8")
    return hmac.new(key, ip.encode("utf-8"), hashlib.sha256).hexdigest()[:32]


def _purge(now: float) -> None:
    stale = [k for k, q in _buckets.items() if not q or q[-1] < now - 3600]
    for k in stale:
        _buckets.pop(k, None)


def hit(key: str, limit: int, window_s: int) -> bool:
    """Регистрирует попытку; False — лимит исчерпан."""
    if not ENABLED:
        return True
    now = time.monotonic()
    if len(_buckets) > _MAX_KEYS:
        _purge(now)
    q = _buckets.setdefault(key, deque())
    while q and q[0] <= now - window_s:
        q.popleft()
    if len(q) >= limit:
        return False
    q.append(now)
    return True


def enforce(request: Request, scope: str, limit: int, window_s: int, extra_key: str | None = None) -> None:
    key = f"{scope}:{client_ip(request)}"
    if not hit(key, limit, window_s):
        raise HTTPException(
            status_code=429,
            detail="Слишком много действий подряд. Передохните минутку и попробуйте снова.",
            headers={"Retry-After": str(window_s)},
        )
    if extra_key and not hit(f"{scope}:s:{extra_key}", limit, window_s):
        raise HTTPException(
            status_code=429,
            detail="Слишком много действий подряд. Передохните минутку и попробуйте снова.",
            headers={"Retry-After": str(window_s)},
        )


def reset() -> None:
    _buckets.clear()
