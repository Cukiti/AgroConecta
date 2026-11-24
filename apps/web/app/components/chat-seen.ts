type ThreadCue = {
  orderId: string;
  unseen?: boolean;
};

const seenNow = new Set<string>();
let version = 0;
const listeners = new Set<() => void>();

export function markSeen(orderId: string) {
  seenNow.add(orderId);
  version += 1;
  listeners.forEach((listener) => listener());
}

export function subscribeSeen(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function seenSnapshot() {
  return version;
}

export function isFresh(_role: 'client' | 'producer', thread: ThreadCue) {
  if (seenNow.has(thread.orderId)) return false;
  return thread.unseen === true;
}
