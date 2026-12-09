# Инструкции для деплоя исправлений

## Внесённые изменения

### 1. app/schemas.py
Сделали поле `contact_handle` опциональным при создании подарка.

### 2. app/models.py
Сделали поля `contact_type` и `encrypted_contact` nullable в моделях User и Gift.

### 3. app/routers/gifts.py
Обновили логику создания подарка - контакт теперь обрабатывается условно.

### 4. app/routers/handshakes.py
Добавили защиту от `None` при расшифровке контакта.

### 5. frontend/src/App.jsx
Улучшили обработку ошибок сервера.

### 6. tests/test_api_gifts.py
Добавлены тесты для создания подарков без контакта.

## Команды для деплоя

Откройте командную строку (cmd) и выполните:

```cmd
cd /d C:\Users\Timyr\Desktop\Project\world-fir
git add app/schemas.py app/models.py app/routers/gifts.py app/routers/handshakes.py frontend/src/App.jsx tests/test_api_gifts.py
git commit -m "Fix: make contact optional when creating gifts

- contact_handle is now optional (default empty string)
- contact_type and encrypted_contact are now nullable in DB models
- server errors are properly shown in workshop modal
- added tests for creating gifts without contact"
git push origin master
```

## Альтернатива

Двойным кликом по файлу `GIT_PUSH.bat` в папке проекта.