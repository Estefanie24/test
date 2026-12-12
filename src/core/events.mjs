// Typed event bus (Role 11). Modules never import each other; they talk through this bus and the
// shared services. Every emit is validated against contracts.EVENTS.
import { validateEvent } from './contracts.mjs';

export function createEventBus() {
  const handlers = new Map();
  return {
    on(type, fn) {
      if (!handlers.has(type)) handlers.set(type, new Set());
      handlers.get(type).add(fn);
      return () => handlers.get(type)?.delete(fn);
    },
    async emit(type, payload) {
      const err = validateEvent(type, payload);
      if (err) throw new TypeError(err);
      const frozen = Object.freeze({ ...payload });
      for (const fn of [...(handlers.get(type) ?? [])]) {
        try { await fn(frozen, type); } catch (e) { /* a failing listener must not break the emitter; no data logged */ }
      }
    },
  };
}
