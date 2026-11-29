export type PublicStatus = 'pending' | 'ready' | 'error' | 'not_found' | 'offline' | 'paused';
export interface PublicSnapshot<T> {
  data?: T;
  status: PublicStatus;
  updatedAt?: number;
}
interface Options<T> {
  load: (signal: AbortSignal) => Promise<T>;
  publish: (snapshot: PublicSnapshot<T>) => void;
  visible: () => boolean;
  online: () => boolean;
  notFound: (error: unknown) => boolean;
  intervalMs?: number;
  timeoutMs?: number;
  initialTimeoutMs?: number;
}
export const PUBLIC_POLL_INTERVAL_MS = 2000;
export const PUBLIC_REQUEST_TIMEOUT_MS = 2500;

/** Sequential, abortable polling; foreground events invalidate responses from the previous state. */
export function createPublicPoller<T>(options: Options<T>) {
  let snapshot: PublicSnapshot<T> = { status: 'pending' };
  let disposed = false;
  let started = false;
  let running = false;
  let queued = false;
  let generation = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let controller: AbortController | undefined;
  const emit = (next: PublicSnapshot<T>) => {
    snapshot = next;
    options.publish(next);
  };
  const eligible = () => options.visible() && options.online();
  const clear = () => {
    clearTimeout(timer);
    timer = undefined;
  };
  const pause = () => emit({ ...snapshot, status: options.online() ? 'paused' : 'offline' });
  async function run() {
    if (disposed || !started || running || !eligible()) return;
    clear();
    running = true;
    queued = false;
    const version = generation;
    const request = new AbortController();
    controller = request;
    let timedOut = false;
    const timeoutMs = (!snapshot.data ? options.initialTimeoutMs : undefined)
      ?? options.timeoutMs ?? PUBLIC_REQUEST_TIMEOUT_MS;
    const timeout = setTimeout(() => {
      timedOut = true;
      request.abort();
      if (!disposed && version === generation) emit({ ...snapshot, status: 'error' });
    }, timeoutMs);
    try {
      const data = await options.load(request.signal);
      if (!disposed && version === generation && !request.signal.aborted && eligible())
        emit({ data, status: 'ready', updatedAt: Date.now() });
    } catch (error) {
      if (!disposed && version === generation && eligible())
        emit(
          !timedOut && options.notFound(error)
            ? { status: 'not_found' }
            : { ...snapshot, status: 'error' },
        );
    } finally {
      clearTimeout(timeout);
      running = false;
      if (controller === request) controller = undefined;
      if (!disposed && started && eligible()) {
        if (queued) void run();
        else timer = setTimeout(() => void run(), options.intervalMs ?? PUBLIC_POLL_INTERVAL_MS);
      }
    }
  }
  function refresh() {
    if (!started || disposed) return;
    clear();
    generation++;
    if (!eligible()) {
      queued = false;
      controller?.abort();
      pause();
      return;
    }
    emit({ ...snapshot, status: 'pending' });
    if (running) {
      queued = true;
      controller?.abort();
    } else void run();
  }
  return {
    start() {
      if (started || disposed) return;
      started = true;
      refresh();
    },
    refresh,
    stop() {
      disposed = true;
      generation++;
      clear();
      controller?.abort();
      queued = false;
    },
  };
}
