#!/bin/bash
# Скрипт для коммита и пуша изменений

cd "$(dirname "$0")"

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