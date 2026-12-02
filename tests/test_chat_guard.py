"""Модератор без ИИ: обычные фразы проходят, обходы ловятся (v19.1)."""

import pytest

from app.services.chat_guard import assess, waves

ALLOW = [
    "С Новым годом всех! Пусть сбудется задуманное 🎄",
    "Привет из Казани! У нас снег и мороз, а у вас?",
    "Моя собака тоже ждёт Новый год",
    "Кто где встречает? Мы с семьёй у бабушки",
    "Спорный вопрос, но оливье лучше селёдки под шубой",
    "До полуночи 3 часа 15 минут, в 2027 году всё будет хорошо",
    "Я в 5 классе, а мой брат в 7, мы ждём деда мороза",
    "у тебя ёлка красивая",
    "Мы встретим Новый год на даче, будет салют",
    "Спасибо всем за тёплые слова!",
]

REJECT = [
    "х у й",
    "с.у.к.а",
    "пишите snow точка ру",
    "моя почта snowfox собака мейл ру",
    "восемь девять один два три четыре пять шесть семь",
    "сколько тебе лет? ты одна дома?",
    "подписывайтесь на мой канал, бесплатный розыгрыш призов",
    "заткнись, урод",
    "хохлы",
    "🎄🎄🎄🎄🎄🎄🎄🎄🎄🎄🎄🎄🎄🎄",
]

HOLD = [
    "скинь фото",
    "давай встретимся завтра",
    "ты тупой",
    "Путин молодец",
    "пиши в телеграм",
]


@pytest.mark.parametrize("text", ALLOW)
def test_allow(text):
    v = assess(text, author="a")
    assert v.action == "allow", (text, v)


@pytest.mark.parametrize("text", REJECT)
def test_reject(text):
    v = assess(text, author="a")
    assert v.action == "reject" and v.message, (text, v)


@pytest.mark.parametrize("text", HOLD)
def test_hold_with_explanation(text):
    v = assess(text, author="a")
    assert v.action == "hold" and v.message, (text, v)


def test_trusted_author_is_judged_softer():
    newbie = assess("пиши в телеграм", author="a", published=0)
    trusted = assess("пиши в телеграм", author="b", published=20, trust=100)
    assert newbie.action == "hold" and trusted.action == "allow"


def test_bot_wave_but_not_common_greetings():
    waves.reset()
    verdicts = [assess("Заходите все сюда, тут классно и весело каждый день", author=f"bot{i}") for i in range(5)]
    assert verdicts[2].action == "hold" and verdicts[4].action == "reject"
    waves.reset()
    assert all(assess("С Новым годом!!!", author=f"u{i}").action == "allow" for i in range(8))
