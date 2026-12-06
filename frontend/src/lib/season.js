// Год сезона: с марта N по февраль N+1 — сезон N (как app/core/unlock.py).
// Точный момент распаковки всегда приходит с сервера (/api/ring/status → unlock_at),
// здесь — только запасное значение до ответа сервера.
export function seasonYearFor(nowMs = Date.now()) {
  const d = new Date(nowMs + 3 * 3600 * 1000); // по Москве
  return d.getUTCMonth() >= 2 ? d.getUTCFullYear() : d.getUTCFullYear() - 1;
}

export const SEASON_YEAR = seasonYearFor();
export const FALLBACK_UNLOCK_MS = Date.UTC(SEASON_YEAR, 11, 31, 21, 0, 0); // полночь по Москве
