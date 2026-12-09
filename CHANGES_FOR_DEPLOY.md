# Внесённые изменения для исправления проблемы создания шара

## Проблема
При нажатии кнопки "Создать шар" окно мастерской зависало.

## Причина
1. Сервер требовал `contact_handle` минимум 3 символа при создании подарка
2. Фронтенд не показывал ошибку сервера - вместо этого ошибка "падала"

## Внесённые изменения

### 1. app/schemas.py (строка 178)
**Было:**
```python
contact_handle: Annotated[SingleLine, Field(min_length=3, max_length=120)]
```

**Стало:**
```python
contact_handle: Annotated[SingleLine, Field(max_length=120)] = ""
```

### 2. app/models.py (строки 27-28, 49)
**Было:**
```python
contact_type: Mapped[str] = mapped_column(String(32), default="telegram")
encrypted_contact: Mapped[str] = mapped_column(Text)
```

**Стало:**
```python
contact_type: Mapped[str | None] = mapped_column(String(32), default=None)
encrypted_contact: Mapped[str | None] = mapped_column(Text, nullable=True)
```

И для Gift:
```python
encrypted_contact: Mapped[str | None] = mapped_column(Text, nullable=True)
```

### 3. app/routers/gifts.py (строки 354-421)
Обновлена логика создания подарка - контакт теперь обрабатывается условно.

### 4. app/routers/handshakes.py (строка 47)
**Было:**
```python
decrypted_contact = crypto_service.decrypt_contact(partner.encrypted_contact) if mutual_unlocked else None
```

**Стало:**
```python
decrypted_contact = crypto_service.decrypt_contact(partner.encrypted_contact or "") if mutual_unlocked else None
```

### 5. frontend/src/App.jsx (строки 3805-3811, 8540-8548)
- `contact_handle` теперь отправляется только если заполнен
- Ошибки сервера показываются пользователю в модальном окне

### 6. tests/test_api_gifts.py (строки 173-187)
Добавлены тесты:
- `test_create_gift_without_contact`
- `test_create_gift_with_short_contact_is_ignored`

## Команды для деплоя

```bash
cd C:\Users\Timyr\Desktop\Project\world-fir

git add app/schemas.py app/models.py app/routers/gifts.py app/routers/handshakes.py frontend/src/App.jsx tests/test_api_gifts.py

git commit -m "Fix: make contact optional when creating gifts

- contact_handle is now optional (default empty string)
- contact_type and encrypted_contact are now nullable in DB models
- server errors are properly shown in workshop modal
- added tests for creating gifts without contact"

git push origin master
```

## После деплоя

1. Перезапустите приложение на Amvera
2. Проверьте, что можно создать шар без контакта
3. Проверьте, что ошибки отображаются в модальном окне мастерской