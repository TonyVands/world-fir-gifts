"""Адрес внешней БД: мелочи при копировании в панель не должны ронять подключение (v18.9.1)."""

import pytest

from app.database import normalize_db_url

TARGET = "postgresql+asyncpg://u:p%40ss@cnpg-world-fir-rw:5432/db"


@pytest.mark.parametrize(
    "raw",
    [
        "postgresql://u:p%40ss@cnpg-world-fir-rw:5432/db",
        "postgres://u:p%40ss@cnpg-world-fir-rw:5432/db",
        "postgresql+asyncpg://u:p%40ss@cnpg-world-fir-rw:5432/db",
        "postgresql+psycopg2://u:p%40ss@cnpg-world-fir-rw:5432/db",
        "postgres+asyncpg://u:p%40ss@cnpg-world-fir-rw:5432/db",
        "  postgresql://u:p%40ss@cnpg-world-fir-rw:5432/db\n",
        '"postgresql://u:p%40ss@cnpg-world-fir-rw:5432/db"',
    ],
)
def test_schemes_and_whitespace(raw):
    assert normalize_db_url(raw) == TARGET


def test_sslmode_becomes_asyncpg_ssl():
    assert normalize_db_url("postgresql://u:p@h/db?sslmode=require").endswith("/db?ssl=require")


def test_sqlite_untouched():
    assert normalize_db_url("sqlite+aiosqlite:///./x.db") == "sqlite+aiosqlite:///./x.db"
