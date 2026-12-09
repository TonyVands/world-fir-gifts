# Обновление версии перед деплоем

Перед каждым значимым пушем в `main` нужно повысить версию.

## Файлы, где задана версия

### 1. `app/main.py`

```python
API_VERSION = "18.2.0"  # ← Поменяй здесь
```

Возьми текущую версию и повысь:
- `18.2.0` → `18.2.1` (патч, малое исправление)
- `18.2.0` → `18.3.0` (минор, новая фича)
- `18.2.0` → `19.0.0` (мажор, большое изменение)

### 2. `frontend/package.json`

```json
{
  "version": "18.2.0",  // ← Поменяй здесь
  "name": "world-fir-gifts",
  ...
}
```

Должна совпадать с `API_VERSION`.

## Пример: повышение с 18.2.0 до 18.3.0

```bash
# Редактируем app/main.py
sed -i 's/API_VERSION = "18\.2\.0"/API_VERSION = "18.3.0"/' app/main.py

# Редактируем frontend/package.json
# (используй Edit tool в Claude Code)

# Проверяем
grep API_VERSION app/main.py
grep '"version"' frontend/package.json
```

## После повышения версии

1. **Удали app/static**
   ```bash
   rm -rf app/static
   ```

2. **Собери фронтенд**
   ```bash
   cd frontend
   npm run build
   cd ..
   ```

3. **Скопируй в static**
   ```bash
   cp -r frontend/dist app/static
   ```

4. **Проверь что собралось**
   ```bash
   ls -la app/static/ | head
   ```

5. **Коммит**
   ```bash
   git add app/main.py frontend/package.json app/static
   git commit -m "Версия 18.3.0: [описание изменений]

   Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
   ```

6. **Пуш**
   ```bash
   git push origin main
   ```

7. **Проверь на Amvera**
   ```bash
   curl https://elkamira.ru/api/health | jq '.version'
   # Должно вернуть: "18.3.0"
   ```

## Когда повышать версию

- **Перед финальным запуском на prodакшен** — поднять на `18.6.1` → `19.0.0` (мажор для продакшена)
- **При багфиксах** — `+0.0.1` (патч)
- **При новых фичах** — `+0.1.0` (минор)
- **При ломающих изменениях** — `+1.0.0` (мажор)

## Шаблон коммита

```
Версия 18.3.0: [что добавили или исправили]

[Опиши изменения кратко]

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
```

Примеры:
```
Версия 19.0.0: Запуск на продакшене elkamira.ru

- Подключены домены elkamira.ru и elkamira.online
- Переменные окружения для продакшена
- Правовые документы заполнены
- Локально протестирована разблокировка полночи

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
```

```
Версия 18.3.1: Исправлен баг с синхронизацией таймера

- Таймер теперь проверяет server_time при каждом обновлении
- Убран race condition в WebSocket при полночи
- Добавлено логирование для отладки

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
```
