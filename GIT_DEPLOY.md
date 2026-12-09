# Git Deploy Instructions

## Выполните эти команды в терминале Windows:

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

## Или запустите готовый скрипт:
- Двойной клик по файлу `GIT_PUSH.bat`