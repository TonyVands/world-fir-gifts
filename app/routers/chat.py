"""Всемирный чат: вкладка «Чат» в панели волны поздравлений."""

from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel, Field
from sqlalchemy.ext.asyncio import AsyncSession

from app.core import config, ratelimit
from app.core.auth import optional_session_hash, require_admin, require_session_hash
from app.database import get_db
from app.services import chat as svc

router = APIRouter(prefix="/api/chat", tags=["chat"])


class ChatIn(BaseModel):
    text: str = Field(max_length=2000)
    city: str = Field(max_length=60)


class ChatControl(BaseModel):
    enabled: bool | None = None
    cooldown_s: int | None = Field(default=None, ge=2, le=600)
    strict: bool | None = None


def _raise(exc: svc.ChatError):
    headers = {"Retry-After": str(exc.retry_after)} if exc.retry_after else None
    raise HTTPException(status_code=exc.status, detail=exc.message, headers=headers) from exc


@router.get("")
async def get_chat(
    session: AsyncSession = Depends(get_db),
    session_hash: str | None = Depends(optional_session_hash),
):
    return await svc.feed(session, session_hash)


@router.post("", status_code=202)
async def post_chat(
    body: ChatIn,
    request: Request,
    session: AsyncSession = Depends(get_db),
    session_hash: str = Depends(require_session_hash),
):
    ratelimit.enforce(request, "chat", limit=config.CHAT_PER_IP_MIN, window_s=60)
    try:
        return await svc.post_message(session, session_hash, ratelimit.network_tag(request), body.text, body.city)
    except svc.ChatError as exc:
        _raise(exc)


@router.delete("/{message_id}")
async def delete_chat(
    message_id: str,
    session: AsyncSession = Depends(get_db),
    session_hash: str = Depends(require_session_hash),
):
    try:
        await svc.delete_own(session, session_hash, message_id)
    except svc.ChatError as exc:
        _raise(exc)
    return {"deleted": True}


@router.post("/{message_id}/report")
async def report_chat(
    message_id: str,
    request: Request,
    session: AsyncSession = Depends(get_db),
    session_hash: str = Depends(require_session_hash),
):
    ratelimit.enforce(request, "chat-report", limit=config.REPORTS_PER_IP_HOUR, window_s=3600)
    try:
        return await svc.report(session, message_id, session_hash, ratelimit.network_tag(request))
    except svc.ChatError as exc:
        _raise(exc)


@router.post("/control", dependencies=[Depends(require_admin)])
async def control(body: ChatControl, session: AsyncSession = Depends(get_db)):
    if body.enabled is not None:
        svc.set_enabled(body.enabled)
    if body.cooldown_s is not None:
        svc.set_cooldown(body.cooldown_s)
    if body.strict is not None:
        svc.set_strict(body.strict)
    return await svc.stats(session)


@router.post("/{message_id}/moderate/{action}", dependencies=[Depends(require_admin)])
async def moderate(message_id: str, action: str, session: AsyncSession = Depends(get_db)):
    if action not in ("show", "delete", "mute", "forgive"):
        raise HTTPException(status_code=422, detail="Действие: show, delete, mute или forgive")
    return {"result": await svc.moderator_action(session, action, message_id)}
