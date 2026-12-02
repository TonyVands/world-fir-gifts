// Мост между WebSocket Ёлки (App.jsx) и панелью «Волна поздравлений»: открытки и чат.
function makeBus() {
  const listeners = new Set();
  return {
    on(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    emit(payload) {
      for (const fn of listeners) {
        try {
          fn(payload);
        } catch {
          /* один подписчик не ломает остальных */
        }
      }
    },
  };
}

const greetings = makeBus();
const chat = makeBus();

export const onGreetings = greetings.on;
export const emitGreetings = greetings.emit;
export const onChat = chat.on;
export const emitChat = chat.emit;
