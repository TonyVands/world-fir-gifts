// Мост между WebSocket Ёлки (App.jsx) и лентой «Волны поздравлений».
const listeners = new Set();

export function onGreetings(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function emitGreetings(payload) {
  for (const fn of listeners) {
    try {
      fn(payload);
    } catch {
      /* один подписчик не ломает остальных */
    }
  }
}
