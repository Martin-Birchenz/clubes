// Notificaciones globales (reemplazan a alert()). Se pueden disparar desde
// cualquier parte; <Toaster /> las muestra.
const listeners = new Set();
let nextId = 1;

function emit(type, message) {
  const toast = { id: nextId++, type, message };
  listeners.forEach((fn) => fn(toast));
}

export const notify = {
  success: (message) => emit("success", message),
  error: (message) => emit("error", message),
  info: (message) => emit("info", message),
};

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
