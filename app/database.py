import os
import re
from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker, AsyncSession
from sqlalchemy.orm import DeclarativeBase

def normalize_db_url(raw: str) -> str:
    """Приводит адрес PostgreSQL к драйверу asyncpg: любая схема postgres(ql)[+драйвер]://,
    пробелы/кавычки по краям, sslmode= → ssl= (так его понимает asyncpg)."""
    url = raw.strip().strip("\"'").strip()
    if url.startswith("sqlite"):
        return url
    url = re.sub(r"^postgres(ql)?(\+[A-Za-z0-9_]+)?://", "postgresql+asyncpg://", url)
    return re.sub(r"([?&])sslmode=", r"\1ssl=", url)


RAW_DB_URL = os.getenv("DATABASE_URL", "sqlite+aiosqlite:///./world_fir.db")
DATABASE_URL = normalize_db_url(RAW_DB_URL)

_engine_kwargs: dict = {"echo": False, "future": True}
if not DATABASE_URL.startswith("sqlite"):
    # Пул под пиковую нагрузку новогодней ночи; pre_ping лечит «протухшие» соединения.
    _engine_kwargs.update(
        pool_size=int(os.getenv("DB_POOL_SIZE", "10")),
        max_overflow=int(os.getenv("DB_MAX_OVERFLOW", "20")),
        pool_timeout=float(os.getenv("DB_POOL_TIMEOUT", "10")),
        pool_pre_ping=True,
        pool_recycle=1800,
    )

engine = create_async_engine(DATABASE_URL, **_engine_kwargs)
AsyncSessionLocal = async_sessionmaker(engine, expire_on_commit=False, class_=AsyncSession)

class Base(DeclarativeBase):
    pass

async def get_db():
    async with AsyncSessionLocal() as session:
        yield session