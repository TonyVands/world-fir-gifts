# Внесённые изменения для исправления проблемы создания шара

## Проблема
При нажатии кнопки "Создать шар" окно мастерской зависало.

## Причина
1. Сервер требовал `contact_handle` минимум 3 символа при создании подарка
2. Фронтенд не показывал ошибку сервера - вместо этого ошибка "падала"

## Решение

### Изменённые файлы:

1. **app/schemas.py** (строка 178)
   - Поле `contact_handle` теперь опционально с пустой строкой по умолчанию

2. **app/models.py** (строки 27-28, 49)
   - `contact_type` и `encrypted_contact` в модели `User` теперь nullable
   - `encrypted_contact` в модели `Gift` теперь nullable

3. **app/routers/gifts.py** (строки 354-421)
   - Логика создания подарка обновлена
   - Контакт обрабатывается условно (игнорируется если пустой или < 3 символа)

4. **app/routers/handshakes.py** (строка 47)
   - Добавлена защита от `None` при расшифровке контакта

5. **frontend/src/App.jsx** (строки 3805-3811, 8540-8548)
   - `contact_handle` отправляется только если заполнен
   - Ошибки сервера показываются пользователю в модальном окне

6. **tests/test_api_gifts.py** (строки 173-187)
   - Добавлен тест `test_create_gift_without_contact`
   - Добавлен тест `test_create_gift_with_short_contact_is_ignored`

## Команды для деплоя

Откройте терминал в папке проекта и выполните:

```bash
git add app/schemas.py app/models.py app/routers/gifts.py app/routers/handshakes.py frontend/src/App.jsx tests/test_api_gifts.py
git commit -m "Fix: make contact optional when creating gifts"
git push origin master
```

## После деплоя

1. Перезапустите приложение на Amvera
2. Проверьте, что можно создать шар без контакта
3. Проверьте, что ошибки отображаются в модальном окне