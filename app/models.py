import uuid
from datetime import datetime, timezone

from sqlalchemy import Boolean, DateTime, Float, ForeignKey, Index, Integer, JSON, LargeBinary, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


def _uuid() -> str:
    return str(uuid.uuid4())


def _season_year() -> int:
    from app.core.unlock import SEASON_YEAR

    return SEASON_YEAR


def _now() -> datetime:
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "users"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    # SHA-256 от сессионного токена ("h1:<hex>"), сам токен на сервере не хранится.
    session_fingerprint: Mapped[str] = mapped_column(String(128), unique=True, index=True)
    display_name: Mapped[str] = mapped_column(String(60))
    city: Mapped[str] = mapped_column(String(60))
    totem_pet: Mapped[str] = mapped_column(String(60), default="Полярная сова")
    contact_type: Mapped[str] = mapped_column(String(32), default="telegram")
    encrypted_contact: Mapped[str] = mapped_column(Text)
    # Демо-мастера из сидера: видны на Ёлке, но НЕ участвуют в Кольце Чудес.
    is_demo: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)
    # Доказательство согласий (152-ФЗ): версия документов и момент, когда их приняли
    consent_version: Mapped[str | None] = mapped_column(String(20), nullable=True, default=None)
    consent_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True, default=None)


class Gift(Base):
    __tablename__ = "gifts"
    __table_args__ = (Index("uq_gifts_sequence_number", "sequence_number", unique=True),)

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    author_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id"), index=True)
    sequence_number: Mapped[int] = mapped_column(Integer, index=True)
    snowglobe: Mapped[dict] = mapped_column(JSON)
    packaging: Mapped[dict] = mapped_column(JSON)
    melody: Mapped[dict] = mapped_column(JSON)
    card_preview: Mapped[dict] = mapped_column(JSON)
    secret_wish: Mapped[str] = mapped_column(Text)
    encrypted_contact: Mapped[str] = mapped_column(Text)
    quality_score: Mapped[float] = mapped_column(Float, default=50.0, index=True)
    candles_count: Mapped[int] = mapped_column(Integer, default=1)
    reports_count: Mapped[int] = mapped_column(Integer, default=0)
    is_quarantined: Mapped[bool] = mapped_column(Boolean, default=False)
    is_matched: Mapped[bool] = mapped_column(Boolean, default=False)
    genome_hash: Mapped[str] = mapped_column(String(64), default="0x00000000")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)
    # Последнее редактирование автором (раз в GIFT_EDIT_COOLDOWN_DAYS дней).
    edited_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True, default=None)

    author: Mapped["User"] = relationship("User", lazy="selectin")


class GiftCandle(Base):
    """Одна свеча от одной сессии на один подарок."""

    __tablename__ = "gift_candles"
    __table_args__ = (UniqueConstraint("gift_id", "voter_hash", name="uq_gift_candles_gift_voter"),)

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    gift_id: Mapped[str] = mapped_column(String(36), ForeignKey("gifts.id"), index=True)
    voter_hash: Mapped[str] = mapped_column(String(128))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)


class CandleLight(Base):
    """Свеча дня: одна сессия — одна свеча на шар в сутки, DAILY_CANDLES в сутки.

    Старая таблица gift_candles («одна свеча навсегда») остаётся для истории.
    """

    __tablename__ = "candle_lights"
    __table_args__ = (
        UniqueConstraint("gift_id", "voter_hash", "day", name="uq_candle_lights_gift_voter_day"),
        Index("ix_candle_lights_voter_day", "voter_hash", "day"),
        Index("ix_candle_lights_day_gift", "day", "gift_id"),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    gift_id: Mapped[str] = mapped_column(String(36), ForeignKey("gifts.id"))
    voter_hash: Mapped[str] = mapped_column(String(128))
    day: Mapped[str] = mapped_column(String(10))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)


class MaxLink(Base):
    """Мастер подключил уведомления в боте мессенджера MAX."""

    __tablename__ = "max_links"

    user_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id"), primary_key=True)
    max_user_id: Mapped[str] = mapped_column(String(32), index=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)


class TelegramLink(Base):
    """Мастер подключил уведомления в Telegram-боте."""

    __tablename__ = "telegram_links"

    user_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id"), primary_key=True)
    chat_id: Mapped[str] = mapped_column(String(32), index=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)


class AppFlag(Base):
    """Маленькое хранилище «уже сделано» для фоновых задач (переживает рестарт)."""

    __tablename__ = "app_flags"

    key: Mapped[str] = mapped_column(String(80), primary_key=True)
    value: Mapped[str] = mapped_column(String(200), default="")
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)


class ChatAuthor(Base):
    """Автор всемирного чата: анонимная сессия, репутация (как trust_score в боте-модераторе)."""

    __tablename__ = "chat_authors"

    session_hash: Mapped[str] = mapped_column(String(128), primary_key=True)
    trust: Mapped[int] = mapped_column(Integer, default=100)
    strikes: Mapped[int] = mapped_column(Integer, default=0)
    published: Mapped[int] = mapped_column(Integer, default=0)  # опубликованных сообщений — растёт доверие
    muted_until: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True, default=None)
    first_seen: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)


class ChatMessage(Base):
    """Сообщение всемирного чата.

    status: pending (на проверке) · visible · hidden (скрыто модерацией) ·
    rejected (не прошло правила, не публиковалось) · deleted (удалено автором/модератором).
    Хранится и скрытое — для разбора жалоб и требований к хранению.
    """

    __tablename__ = "chat_messages"

    id: Mapped[str] = mapped_column(String(64), primary_key=True, default=lambda: str(uuid.uuid4()))
    session_hash: Mapped[str] = mapped_column(String(128), index=True)
    author_net: Mapped[str] = mapped_column(String(32), default="")  # HMAC от IP, не сам IP
    nickname: Mapped[str] = mapped_column(String(60), default="")
    city: Mapped[str] = mapped_column(String(60), default="")
    text: Mapped[str] = mapped_column(Text, default="")
    status: Mapped[str] = mapped_column(String(12), default="pending", index=True)
    reason: Mapped[str | None] = mapped_column(String(200), nullable=True, default=None)
    reports_count: Mapped[int] = mapped_column(Integer, default=0)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now, index=True)


class ChatReport(Base):
    __tablename__ = "chat_reports"
    __table_args__ = (UniqueConstraint("message_id", "reporter_hash", name="uq_chat_report_once"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    message_id: Mapped[str] = mapped_column(String(64), index=True)
    reporter_hash: Mapped[str] = mapped_column(String(128))
    reporter_net: Mapped[str] = mapped_column(String(32), default="")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)


class Greeting(Base):
    """Запись «Волны поздравлений»: только идентификаторы из каталога, без авторов.

    kind="user" — поздравления посетителей (одинаковые за 2 с склеиваются в count),
    kind="midnight" — системная отметка «Новый год пришёл в пояс UTC+N».
    """

    __tablename__ = "greetings"

    id: Mapped[str] = mapped_column(String(64), primary_key=True, default=lambda: str(uuid.uuid4()))
    kind: Mapped[str] = mapped_column(String(12), default="user")
    phrase: Mapped[str] = mapped_column(String(32), default="happy_ny")
    lang: Mapped[str] = mapped_column(String(8), default="ru")
    emoji: Mapped[str] = mapped_column(String(16), default="🎄")
    city: Mapped[str] = mapped_column(String(60), default="")
    to_city: Mapped[str | None] = mapped_column(String(60), nullable=True, default=None)
    utc: Mapped[float | None] = mapped_column(Float, nullable=True, default=None)
    count: Mapped[int] = mapped_column(Integer, default=1)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now, index=True)


class GiftReport(Base):
    """Жалоба на подарок. Одна сессия — одна жалоба на подарок."""

    __tablename__ = "gift_reports"
    __table_args__ = (UniqueConstraint("gift_id", "reporter_hash", name="uq_gift_reports_gift_reporter"),)

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    gift_id: Mapped[str] = mapped_column(String(36), ForeignKey("gifts.id"), index=True)
    reporter_hash: Mapped[str] = mapped_column(String(128))
    # Обезличенный «сетевой отпечаток» жалобщика (HMAC от IP, сам IP не хранится):
    # автоскрытие считает только жалобы с разных сетей — новые вкладки не помогут.
    reporter_net: Mapped[str] = mapped_column(String(32), default="")
    reason: Mapped[str] = mapped_column(String(32), default="other")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)


class ExchangeRingHandshake(Base):
    __tablename__ = "exchange_ring_handshakes"
    __table_args__ = (
        Index("uq_handshake_cycle_giver", "cycle_year", "giver_user_id", unique=True),
        Index("uq_handshake_cycle_receiver", "cycle_year", "receiver_user_id", unique=True),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    cycle_year: Mapped[int] = mapped_column(Integer, default=lambda: _season_year(), index=True)
    giver_user_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id"), index=True)
    receiver_user_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id"), index=True)
    gift_id: Mapped[str] = mapped_column(String(36), ForeignKey("gifts.id"))
    giver_consent: Mapped[bool] = mapped_column(Boolean, default=False)
    receiver_consent: Mapped[bool] = mapped_column(Boolean, default=False)
    is_unpacked: Mapped[bool] = mapped_column(Boolean, default=False)
    unlocked_contact_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)

    giver: Mapped["User"] = relationship("User", foreign_keys=[giver_user_id], lazy="selectin")
    receiver: Mapped["User"] = relationship("User", foreign_keys=[receiver_user_id], lazy="selectin")
    gift: Mapped["Gift"] = relationship("Gift", foreign_keys=[gift_id], lazy="selectin")


class Memorial(Base):
    """«Ярус памяти»: пиксельный портрет человека, ушедшего из жизни.

    Создаёт близкий родственник или наследник (ч. 7 ст. 9 152-ФЗ, ст. 152.1 ГК РФ).
    Показывается только после модерации. Отпечаток записи (SHA-256 от
    record_json) фиксируется в Bitcoin через OpenTimestamps — в цепочку уходит
    только хеш, сами данные можно удалить в любой момент.
    """

    __tablename__ = "memorials"
    __table_args__ = (Index("ix_memorials_status_created", "status", "created_at"),)

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    creator_hash: Mapped[str] = mapped_column(String(128), index=True)
    full_name: Mapped[str] = mapped_column(String(80))
    birth_date: Mapped[str] = mapped_column(String(10), default="")  # ГГГГ или ГГГГ-ММ-ДД
    death_date: Mapped[str] = mapped_column(String(10))  # ГГГГ-ММ-ДД
    epitaph: Mapped[str] = mapped_column(String(240), default="")
    relation: Mapped[str] = mapped_column(String(24), default="")
    # Шар памяти: цвет «жизненной энергии» внутри шара и мелодия шкатулки
    energy: Mapped[str] = mapped_column(String(16), default="light")
    melody: Mapped[str] = mapped_column(String(24), default="quiet_candle")
    # Собственная мелодия близких (melody == "custom"): {tempo_bpm, *_track, voices}
    melody_custom: Mapped[dict | None] = mapped_column(JSON, nullable=True, default=None)
    # {"w","h","palette":[...], "px": base64(индексы, 255 — пусто), "depth": base64(0..15)}
    portrait: Mapped[dict] = mapped_column(JSON)
    status: Mapped[str] = mapped_column(String(12), default="pending")  # pending|approved|rejected
    candles_count: Mapped[int] = mapped_column(Integer, default=0)
    consent_version: Mapped[str] = mapped_column(String(20), default="")
    record_json: Mapped[str] = mapped_column(Text, default="")
    record_hash: Mapped[str] = mapped_column(String(64), default="")
    ots_status: Mapped[str] = mapped_column(String(12), default="none")  # none|submitted|confirmed|failed
    # Высота блока Bitcoin, в котором подтверждён отпечаток (после апгрейда .ots)
    ots_block: Mapped[int | None] = mapped_column(Integer, nullable=True, default=None)
    ots_proof: Mapped[bytes | None] = mapped_column(LargeBinary, nullable=True, default=None)
    # Родство скорбящих: секретный токен ссылки-приглашения (видит только автор)
    # и число подтвердивших «я тоже близкий» (без документов, только степень родства).
    kin_token: Mapped[str] = mapped_column(String(32), default="")
    kin_count: Mapped[int] = mapped_column(Integer, default=0)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)
    approved_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True, default=None)


class MemorialCandle(Base):
    """Свеча памяти: одна сессия — одна свеча на память в сутки (не тратит свечи дня)."""

    __tablename__ = "memorial_candles"
    __table_args__ = (UniqueConstraint("memorial_id", "voter_hash", "day", name="uq_memorial_candles"),)

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    memorial_id: Mapped[str] = mapped_column(String(36), ForeignKey("memorials.id"), index=True)
    voter_hash: Mapped[str] = mapped_column(String(128))
    day: Mapped[str] = mapped_column(String(10))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)


class MemorialKin(Base):
    """Подтверждение родства вторым близким человеком (анонимный хеш сессии + степень родства)."""

    __tablename__ = "memorial_kin"
    __table_args__ = (UniqueConstraint("memorial_id", "confirmer_hash", name="uq_memorial_kin"),)

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    memorial_id: Mapped[str] = mapped_column(String(36), ForeignKey("memorials.id"), index=True)
    confirmer_hash: Mapped[str] = mapped_column(String(128))
    relation: Mapped[str] = mapped_column(String(24))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)


class MemorialReport(Base):
    __tablename__ = "memorial_reports"
    __table_args__ = (UniqueConstraint("memorial_id", "reporter_hash", name="uq_memorial_reports"),)

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    memorial_id: Mapped[str] = mapped_column(String(36), ForeignKey("memorials.id"), index=True)
    reporter_hash: Mapped[str] = mapped_column(String(128))
    reason: Mapped[str] = mapped_column(String(16), default="other")  # alive|not_relative|other
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)
