"""«Волна поздравлений» — готовые фразы со всего мира в левом нижнем углу Ёлки."""

from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from pydantic import BaseModel, Field
from sqlalchemy.ext.asyncio import AsyncSession

from app.core import config, ratelimit
from app.core.auth import require_admin, require_session_hash
from app.database import get_db
from app.services import greetings as svc

router = APIRouter(prefix="/api/greetings", tags=["greetings"])


class GreetingIn(BaseModel):
    phrase: str = Field(max_length=32)
    lang: str = Field(max_length=8)
    emoji: str = Field(max_length=16)
    city: str = Field(max_length=60)
    to_city: str | None = Field(default=None, max_length=60)


class WaveControl(BaseModel):
    enabled: bool | None = None
    cooldown_s: int | None = Field(default=None, ge=5, le=3600)


@router.get("/catalog")
async def get_catalog(response: Response):
    response.headers["Cache-Control"] = "public, max-age=600"
    return svc.catalog()


@router.get("")
async def get_feed(session: AsyncSession = Depends(get_db)):
    return {
        "items": await svc.history(session),
        "stats": await svc.stats(session),
        "season_year": config.SEASON_YEAR,
    }


@router.post("", status_code=status.HTTP_202_ACCEPTED)
async def post_greeting(
    body: GreetingIn,
    request: Request,
    session_hash: str = Depends(require_session_hash),
):
    ratelimit.enforce(request, "greeting", limit=config.GREETINGS_PER_IP_MIN, window_s=60)
    try:
        next_in = svc.submit(session_hash, body.phrase, body.lang, body.emoji, body.city, body.to_city)
    except PermissionError as exc:
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc)) from exc
    except TimeoutError as exc:
        left = int(exc.args[0]) if exc.args else svc.state.cooldown_s
        raise HTTPException(
            status.HTTP_429_TOO_MANY_REQUESTS,
            detail=f"Следующее поздравление — через {left} с",
            headers={"Retry-After": str(left)},
        ) from exc
    except svc.GreetingError as exc:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, detail=str(exc)) from exc
    return {"accepted": True, "next_in_s": next_in}


@router.post("/control", dependencies=[Depends(require_admin)])
async def control(body: WaveControl, session: AsyncSession = Depends(get_db)):
    if body.enabled is not None:
        svc.set_enabled(body.enabled)
    if body.cooldown_s is not None:
        svc.set_cooldown(body.cooldown_s)
    return await svc.stats(session)
