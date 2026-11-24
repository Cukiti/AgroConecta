let version = 0;
const listeners = new Set<() => void>();

export function touchCart() {
  version += 1;
  for (const listener of listeners) listener();
}

export function subscribeCart(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function cartSnapshot() {
  return version;
}
