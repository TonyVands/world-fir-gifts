# Тестирование момента полночи (разблокировки)

## Подготовка

### Способ 1: Локальный docker-compose (быстро)

```bash
cd world-fir

# Переменные для теста: разблокировка через 10 сек
export NEW_YEAR_UNLOCK_AT="$(date -u -d '+10 seconds' +'%Y-%m-%dT%H:%M:%SZ')"
export RING_MATCH_AT="off"  # Не формировать автоматически
export SEED_ON_START=1
export SEED_GIFT_COUNT=10

# Собираем фронтенд (если не собран)
cd frontend
npm install
npm run build
cd ..

# Копируем в static
rm -rf app/static
cp -r frontend/dist app/static

# Запускаем контейнер
docker-compose up --build
```

Сервер поднимется на `http://localhost:8080`.

**В браузере сразу откроется секундомер:** "Осталось: 00:00:10"

### Способ 2: Локальный Python (для тестов)

```bash
# Установи зависимости
pip install -r requirements-dev.txt

# Запусти тест с переменной
NEW_YEAR_UNLOCK_AT="2020-01-01T00:00:00Z" python3 -m pytest tests/test_api_handshakes.py -v -k "my_ring"
```

Результат: проверяет, что до полночи `/api/handshakes/my-ring` возвращает 403, после — пары.

---

## Проверка № 1: Статус и время

```bash
# Перед полночью (должно быть locked)
curl http://localhost:8080/api/ring/status | jq '.unlocked'
# Output: false

# Подожди 10 сек...

# После полночи
curl http://localhost:8080/api/ring/status | jq '.unlocked'
# Output: true
```

---

## Проверка № 2: Доступ к Кольцу

**Создать пару тестовых пользователей (шаров):**

```bash
# Пользователь 1 создаёт шар
curl -X POST http://localhost:8080/api/gifts \
  -H "Content-Type: application/json" \
  -b "session_id=user1" \
  -d '{
    "wish": "Успеха в новом году!",
    "contact": "user1@example.com",
    "voiceline": "",
    "material": "snow",
    "voicepack": "default"
  }'

# Пользователь 2 создаёт шар
curl -X POST http://localhost:8080/api/gifts \
  -H "Content-Type: application/json" \
  -b "session_id=user2" \
  -d '{
    "wish": "Добра и света!",
    "contact": "user2@example.com",
    "voiceline": "",
    "material": "snow",
    "voicepack": "default"
  }'

# Администратор формирует Кольцо
curl -X POST http://localhost:8080/api/ring/match \
  -H "X-Admin-Token: admin123"
```

**Проверить доступ до полночи (должно быть 403):**

```bash
curl -b "session_id=user1" http://localhost:8080/api/handshakes/my-ring
# Output: HTTP 403 Forbidden
```

**Проверить доступ после полночи (должны быть пары):**

```bash
curl -b "session_id=user1" http://localhost:8080/api/handshakes/my-ring | jq
# Output: [{ "id": "...", "partner": {...}, "gift": {...}, "giver_consent": false, ... }]
```

---

## Проверка № 3: WebSocket рассылка совы

**Два браузера (или DevTools):**

1. Откройте оба окна: `http://localhost:8080`
2. Оба подключаются к WebSocket `/ws/tree-events`
3. В консоли браузера видны события

**После полночи:**
- Нажмите «Познакомиться» оба партнёра
- Серверное событие `CELESTIAL_OWL_FLIGHT` приходит обоим
- На экране появляется анимация: **сова летит с подарком**

```javascript
// В консоли браузера (F12 → Console)
// Должны увидеть логирование события
// tree events connected
// CELESTIAL_OWL_FLIGHT: { handshake_id, from_city, to_city }
```

---

## Проверка № 4: 3D-сцена и салют

1. Откройте `http://localhost:8080` за 15 сек до полночи
2. Дождитесь обратного отсчёта "00:00:15"
3. Увидите:
   - **00:00:00** — первый удар куранта + салют
   - **00:00:12** — 12-й удар куранта + звон
   - **00:00:14** — сова вылетает и летит (если два партнёра дали согласие)

---

## Проверка № 5: Rate limiting

```bash
# Быстро жмём на /api/ring/status 150 раз за 60 сек
for i in {1..150}; do
  curl -s http://localhost:8080/api/ring/status > /dev/null &
  sleep 0.4
done
wait

# Лимит: 120 / 60 сек
# Последние ~30 запросов должны вернуть HTTP 429 (Too Many Requests)
```

---

## Проверка № 6: Logs

```bash
# В логах контейнера ищем:
docker-compose logs -f world-fir-gifts | grep -i "unlock\|ring\|owl\|handshake"

# Должны увидеть:
# - [info] Автоформирование Кольца Чудес запланировано на ...
# - [info] Кольцо сформировано: N рукопожатий, M участников
# - [info] schedule_broadcast: CELESTIAL_OWL_FLIGHT → N клиентов
```

---

## Checklist перед live

- [ ] Локально всё работает (docker-compose)
- [ ] Таймер обратного отсчёта синхронизируется с сервером
- [ ] До полночи: `/api/handshakes/my-ring` → 403
- [ ] После полночи: `/api/handshakes/my-ring` → пары
- [ ] WebSocket событие `CELESTIAL_OWL_FLIGHT` приходит обоим партнёрам
- [ ] 3D-сова летит с анимацией
- [ ] Куранты звучат 12 ударов
- [ ] Салют отображается
- [ ] Нет ошибок в консоли браузера
- [ ] Нет CRITICAL ошибок в логах сервера
- [ ] Rate limiting работает (429 на перегруз)

---

## Если тесты не прошли

### Таймер не синхронизируется
- Проверь: `GET /api/ring/status` → `server_time` правильное?
- Если нет — проверь что система выдаёт UTC

### `/api/handshakes/my-ring` не возвращает 403
- Проверь что `is_new_year_unlocked()` работает
- Запроси `/api/ring/status` → `unlocked: false`?

### WebSocket событие не приходит
- Проверь что `connectTreeEvents()` подключился (консоль браузера)
- Проверь что оба партнёра дали согласие
- Проверь логи: `schedule_broadcast()` срабатывает?

### Сова не летит
- Проверь что `ui/MidnightShow.jsx` стартовал (режим "live")
- Проверь консоль браузера на ошибки в `createFireworks3D()`
