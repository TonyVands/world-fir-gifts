# Инструкции для ручного деплоя исправлений

## Содержание изменений

### Изменённые файлы:
1. `app/schemas.py` - сделали contact_handle опциональным
2. `app/models.py` - сделали contact_type и encrypted_contact nullable
3. `app/routers/gifts.py` - обновили логику создания подарка
4. `app/routers/handshakes.py` - добавили защиту от None
5. `frontend/src/App.jsx` - улучшили обработку ошибок
6. `tests/test_api_gifts.py` - добавлены тесты

## Команда для коммита

```bash
git commit -m "Fix: make contact optional when creating gifts

- contact_handle is now optional (default empty string)
- contact_type and encrypted_contact are now nullable in DB models
- server errors are properly shown in workshop modal
- added tests for creating gifts without contact"
```

## Команда для пуша

```bash
git push origin master
```

## Полная последовательность команд

```bash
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
3. Проверьте, что ошибки отображаются в модальном окне