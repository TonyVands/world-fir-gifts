# Инструкции для деплоя исправлений

## Внесённые изменения

### 1. Схемы данных (`app/schemas.py`)
- Поле `contact_handle` в `GiftCardCreateSchema` теперь опционально (по умолчанию пустая строка)

### 2. Модели данных (`app/models.py`)
- Поля `contact_type` и `encrypted_contact` в модели `User` теперь nullable
- Поле `encrypted_contact` в модели `Gift` теперь nullable

### 3. Логика создания подарка (`app/routers/gifts.py`)
- При создании подарка контакт теперь обрабатывается условно
- Если контакт пустой или короче 3 символов - он игнорируется

### 4. Логика рукопожатий (`app/routers/handshakes.py`)
- Добавлена защита от `None` при расшифровке контакта

### 5. Фронтенд (`frontend/src/App.jsx`)
- Поле `contact_handle` теперь отправляется только если заполнено
- Ошибки сервера показываются пользователю вместо "падения"

### 6. Тесты (`tests/test_api_gifts.py`)
- Добавлен тест `test_create_gift_without_contact`
- Добавлен тест `test_create_gift_with_short_contact_is_ignored`

## Инструкции для деплоя

Выполните следующие команды в терминале проекта:

```bash
# 1. Добавить изменения
git add app/schemas.py app/models.py app/routers/gifts.py app/routers/handshakes.py frontend/src/App.jsx tests/test_api_gifts.py

# 2. Создать коммит
git commit -m "Fix: make contact optional when creating gifts

- contact_handle is now optional (default empty string)
- contact_type and encrypted_contact are now nullable in DB models
- server errors are properly shown in workshop modal
- added tests for creating gifts without contact"

# 3. Отправить изменения в GitHub
git push origin master
```

## Проверка

После деплоя проверьте:
1. Можно создать шар без указания контакта
2. Можно создать шар с коротким контактом (< 3 символа) - он будет проигнорирован
3. Ошибки сервера отображаются в модальном окне мастерской