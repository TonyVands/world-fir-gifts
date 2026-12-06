"""Модератор чата без ИИ: оценка риска сообщения по признакам.

Вместо «да/нет» сообщение набирает баллы по найденным признакам; итог —
allow (опубликовать) · hold (решает модератор) · reject (отклонить с причиной).
Работает локально, бесплатно и мгновенно; ИИ, если подключён, решает только спорные.

Признаки (поверх словаря сайта moderation.find_text_violation):
  обфускация мата («х у й», «с.у.к.а»), контакты словами («точка ру», телефон словами),
  защита детей (расспросы о возрасте/доме/школе, «скинь фото», встречи, секреты),
  реклама и скам, травля и оскорбления, ненависть, политика (на усмотрение модератора),
  абракадабра и флуд, «волна ботов» (одинаковый длинный текст от многих авторов).
Строгость зависит от репутации: новичкам порог ниже, проверенным — выше.
"""

from __future__ import annotations

import re
import time
import unicodedata
from collections import deque
from dataclasses import dataclass, field

from app.services.moderation import find_text_violation

REJECT_AT = 70
HOLD_AT = 40


@dataclass
class Verdict:
    action: str  # allow | hold | reject
    score: int
    reasons: list[str] = field(default_factory=list)
    message: str = ""  # что сказать автору при reject

    @property
    def summary(self) -> str:
        return "; ".join(self.reasons)


# --- нормализация -----------------------------------------------------------------
_LAT2CYR = str.maketrans({"a": "а", "e": "е", "o": "о", "p": "р", "c": "с", "x": "х", "y": "у", "k": "к", "m": "м", "t": "т", "b": "в", "h": "н", "u": "и"})


def norm(text: str) -> str:
    t = unicodedata.normalize("NFKC", text).lower().replace("ё", "е")
    # латиница внутри кириллических слов — частая маскировка («прuвет», «сyка»)
    out = []
    for tok in re.split(r"(\s+)", t):
        if re.search(r"[а-я]", tok) and re.search(r"[a-z]", tok):
            tok = tok.translate(_LAT2CYR)
        out.append(tok)
    return "".join(out)


def _rx(*parts: str) -> re.Pattern:
    return re.compile("|".join(parts), re.IGNORECASE)


# --- признаки ---------------------------------------------------------------------
# «х у й», «с.у.к.а», «п-о-р-н-о»: одиночные буквы через разделители
_SPACED = re.compile(r"(?:(?<![\w])[а-яa-z][\s.\-_*,|/\\]+){3,}[а-яa-z](?![\w])")

_LINK_WORDS = _rx(
    r"\b(?:точка|тчк|dot)\s*(?:ру|ru|ком|com|рф|нет|net|орг|org|ио|io|ме|me)\b",
    r"\b(?:собака|собачка)\s*(?:мейл|майл|mail|яндекс|yandex|джимейл|gmail|рамблер|бк|bk|инбокс)",
    r"\b(?:в|на)\s+(?:профил[еи]|био|шапк[еи]|описани[ие])\b",
)
_MESSENGERS = _rx(
    r"\b(?:телеграм\w*|телег[аиеу]?|тг|тгк|ватсап\w*|вотсап\w*|whatsapp|вайбер\w*|viber|вк|вконтакт\w*|инст\w*|insta\w*|"
    r"дискорд\w*|discord|тикток\w*|tiktok|снап\w*|snap\w*|скайп\w*|skype|макс[еау]?)\b"
)
_NUM_WORDS = (
    "ноль нуль один одна два две три четыре пять шесть семь восемь девять десять одиннадцать двенадцать "
    "тринадцать четырнадцать пятнадцать шестнадцать семнадцать восемнадцать девятнадцать двадцать тридцать "
    "сорок пятьдесят шестьдесят семьдесят восемьдесят девяносто сто двести триста четыреста пятьсот "
    "шестьсот семьсот восемьсот девятьсот"
).split()
_NUM_RUN = re.compile(r"(?:\b(?:" + "|".join(_NUM_WORDS) + r"|\d+)\b[\s,.\-]*){6,}")

# Защита детей: расспросы и попытки уединения/встречи (шаблоны, без перечня «методик»)
_CHILD_SAFETY = [
    _rx(r"сколько\s+тебе\s+лет", r"тебе\s+сколько\s+лет", r"тебе\s+\d{1,2}\s*\?", r"ты\s+в\s+каком\s+классе", r"в\s+какой\s+школе"),
    _rx(r"ты\s+(?:одна|один|сейчас\s+одна|сейчас\s+один)\s+дома", r"родител\w*\s+(?:дома|нет\s+дома|ушли)", r"где\s+(?:ты\s+)?жив[её]шь"),
    _rx(r"(?:скинь|пришли|отправь|покажи)\s+(?:мне\s+)?(?:сво[её]\s+)?(?:фот\w*|селфи|видео)"),
    _rx(r"давай\s+(?:встретимся|увидимся|встречу)", r"(?:встретимся|увидимся)\s+(?:завтра|сегодня|вечером|у\s+)", r"приходи\s+ко\s+мне"),
    _rx(r"не\s+говори\s+(?:никому|маме|папе|родителям|взрослым)", r"(?:наш|это)\s+(?:маленький\s+)?секрет"),
]

_SPAM = [
    _rx(r"подпис(?:ывайтесь|ывайся|ывай|ывайтесь|ка|ки|ывайтесь)\b", r"\bподпишись\b", r"\bподпишитесь\b"),
    _rx(r"\bпереходи(?:те)?\b", r"\bжми(?:те)?\b", r"\bкликай(?:те)?\b", r"\bзаходи(?:те)?\s+(?:на|в|ко)\b"),
    _rx(r"\bбесплатн\w*", r"\bскидк\w*", r"\bакци[яиюей]\b", r"\bрозыгрыш\w*", r"\bприз\w*\b", r"\bразыгрыва\w*"),
    _rx(r"\bзаработ\w*", r"\bдоход\w*", r"\bпассивн\w*", r"\bинвест\w*", r"\bкрипт\w*", r"\busdt\b", r"\bбиткоин\w*", r"\bbtc\b"),
    _rx(r"\bставк\w*", r"\bказино\b", r"\bбонус\w*", r"\bпромокод\w*", r"\bреклам\w*", r"\bмой\s+канал\b", r"\bканал\s+в\b"),
]
_MONEY = re.compile(r"\d[\d\s]*\s*(?:₽|руб\w*|р\.|\$|usd|евро|€|тыс\w*|k\b|к\b)", re.IGNORECASE)

_AGGRESSION = _rx(
    r"\bзаткнись\b", r"\bотвали\b", r"\bпош[её]л\s+вон\b", r"\bпошла\s+вон\b", r"\bненавижу\b", r"\bурод\w*",
    r"\bтуп(?:ой|ая|ые|ица|орыл\w*)\b", r"\bлох\w*\b", r"\bлошар\w*", r"\bчмо\w*", r"\bсдохн\w*", r"\bумри\b",
    r"\bбесишь\b", r"\bпозорищ\w*", r"\bжирн(?:ый|ая|ые)\b", r"\bнищеб\w*", r"\bовощ\b", r"\bничтожеств\w*",
)
_HATE = _rx(r"\bхохл\w*", r"\bкацап\w*", r"\bмоскал\w*", r"\bрашк\w*", r"\bчурк\w*", r"\bхач\w*", r"\bжид\w*", r"\bпиндос\w*", r"\bнигер\w*", r"\bниггер\w*")
_POLITICS = _rx(
    r"\bпутин\w*", r"\bзеленск\w*", r"\bнавальн\w*", r"\bтрамп\w*", r"\bбайден\w*", r"\bвойн[аеуы]\b", r"\bсво\b",
    r"\bмобилизац\w*", r"\bмитинг\w*", r"\bмайдан\w*", r"\bфашист\w*", r"\bнацист\w*", r"\bвыбор(?:ы|ах|ов)\b", r"\bсанкци\w*",
)

_EMOJI = re.compile("[\U0001F300-\U0001FAFF☀-➿⭐⭕←-⇿]")
_VOWELS = set("аеиоуыэюяaeiouy")

# Короткие общие поздравления — массовые совпадения у них нормальны в новогоднюю ночь
_COMMON = re.compile(r"^(?:с\s+(?:новым\s+годом|наступающим|рождеством)|привет|всем\s+привет|ура|урааа*|с\s+праздником)[\s!.,а-я]*$")


class WaveTracker:
    """Одинаковый длинный текст от разных авторов за короткое время — «волна ботов»."""

    def __init__(self, window_s: int = 600):
        self.window_s = window_s
        self.seen: dict[str, deque] = {}

    def hit(self, key: str, author: str, now: float | None = None) -> int:
        now = time.monotonic() if now is None else now
        q = self.seen.setdefault(key, deque())
        while q and now - q[0][0] > self.window_s:
            q.popleft()
        if not any(a == author for _, a in q):
            q.append((now, author))
        if len(self.seen) > 20000:
            self.seen.clear()
        return len({a for _, a in q})

    def reset(self) -> None:
        self.seen.clear()


waves = WaveTracker()


def assess(text: str, *, author: str = "", published: int = 0, trust: int = 100) -> Verdict:
    """Оценка сообщения. text — уже очищенный (chat.clean_text)."""
    t = norm(text)
    score = 0
    reasons: list[str] = []
    hard: str | None = None

    def add(points: int, reason: str) -> None:
        nonlocal score
        score += points
        reasons.append(reason)

    # 0. словарь сайта (мат, 18+, наркотики, скам) — сразу отказ
    dictionary = find_text_violation(text)
    if dictionary:
        return Verdict("reject", 100, [dictionary], dictionary)

    # 1. мат по буквам через разделители
    for m in _SPACED.finditer(t):
        joined = re.sub(r"[^а-яa-z]", "", m.group(0))
        cat = find_text_violation(joined)
        if cat:
            return Verdict("reject", 100, [f"{cat} (по буквам)"], cat)
        add(15, "текст разбит на буквы")
        break

    # 2. контакты и ссылки словами
    if _LINK_WORDS.search(t):
        hard = hard or "Ссылки и контакты в общем чате нельзя — даже словами"
        add(80, "ссылка/контакт словами")
    if _NUM_RUN.search(t):
        hard = hard or "Номера телефонов в общем чате нельзя — даже словами"
        add(80, "номер словами")
    if _MESSENGERS.search(t):
        add(30, "упоминание мессенджера")

    # 3. защита детей
    child_hits = sum(1 for rx in _CHILD_SAFETY if rx.search(t))
    if child_hits:
        add(45 * child_hits, "расспросы личного/встреча" if child_hits == 1 else f"расспросы личного ×{child_hits}")
        if child_hits >= 2:
            hard = hard or "Личные вопросы, встречи и фото — не для общего чата"

    # 4. реклама и скам
    spam_hits = sum(1 for rx in _SPAM if rx.search(t))
    if spam_hits:
        add(20 * spam_hits, "реклама/спам" if spam_hits == 1 else f"реклама/спам ×{spam_hits}")
    if _MONEY.search(t):
        add(25, "деньги и цены")

    # 5. травля, ненависть, политика
    aggr = len(_AGGRESSION.findall(t))
    if aggr:
        add(40 + 25 * (aggr - 1), "грубость/оскорбление" if aggr == 1 else f"грубость/оскорбления ×{aggr}")
        if re.search(r"\bты\b|\bвы\b|\bтебя\b|\bтебе\b", t):
            add(15, "адресно")
    if _HATE.search(t):
        hard = hard or "Оскорбления по национальности и вражда — нельзя"
        add(90, "ненависть")
    if _POLITICS.search(t):
        add(45, "политика — на усмотрение модератора")

    # 6. абракадабра и флуд
    letters = [c for c in t if c.isalpha()]
    if len(letters) >= 12:
        vowels = sum(c in _VOWELS for c in letters)
        if vowels / len(letters) < 0.18 or re.search(r"[бвгджзйклмнпрстфхцчшщ]{7,}", t):
            add(35, "похоже на набор букв")
    emojis = len(_EMOJI.findall(text))
    if emojis > 12:
        add(30, "много эмодзи")
    non_space = [c for c in text if not c.isspace()]
    if len(non_space) >= 12 and sum(not c.isalnum() for c in non_space) / len(non_space) > 0.6:
        add(35, "флуд символами")

    # 7. волна ботов: одинаковый длинный текст от многих авторов
    plain = re.sub(r"[^а-яa-z0-9 ]", "", t).strip()
    if author and len(plain) >= 20 and not _COMMON.match(plain):
        authors = waves.hit(plain, author)
        if authors >= 5:
            hard = hard or "Похоже на массовую рассылку"
            add(80, f"одинаковый текст от {authors} авторов")
        elif authors >= 3:
            add(45, f"одинаковый текст от {authors} авторов")

    # 8. строгость по репутации
    if score:
        if published < 3:
            add(10, "новый автор")
        elif published >= 10 and trust >= 90:
            score -= 10
            reasons.append("проверенный автор (−10)")

    if hard and score >= REJECT_AT:
        return Verdict("reject", score, reasons, hard)
    if score >= REJECT_AT:
        return Verdict("reject", score, reasons, "Похоже на нарушение правил чата. Переформулируйте, пожалуйста")
    if score >= HOLD_AT:
        # что сказать автору, если модератора нет и спорное придётся отклонить
        soft = (
            "Личные вопросы, встречи и фото — не для общего чата"
            if child_hits
            else "Без грубостей, пожалуйста — переформулируйте"
            if aggr
            else "Политику в новогоднем чате не обсуждаем"
            if _POLITICS.search(t)
            else "Контакты и мессенджеры в общем чате не пишем"
            if _MESSENGERS.search(t)
            else "Похоже на нарушение правил чата. Переформулируйте, пожалуйста"
        )
        return Verdict("hold", score, reasons, soft)
    return Verdict("allow", max(0, score), reasons, "")
