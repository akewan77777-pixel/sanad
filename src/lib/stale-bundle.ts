/**
 * Recovery from a stale app shell: after a deploy the cached HTML can ask for
 * chunk files whose hashes no longer exist, which throws and lands on the error
 * boundary. Clear every cache, drop the service worker and reload once.
 */
export function isChunkError(error: unknown): boolean {
  const message = String((error as { message?: string })?.message ?? error ?? '');
  return /Loading chunk|ChunkLoadError|Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module/i.test(message);
}

export function recoverStaleBundleOnce(): boolean {
  const KEY = 'sanad:chunk-recovery';
  try {
    const last = Number(window.sessionStorage.getItem(KEY) || 0);
    if (Date.now() - last < 30000) return false;
    window.sessionStorage.setItem(KEY, String(Date.now()));
  } catch {
    /* storage blocked: still try the reload below */
  }
  void (async () => {
    try {
      if ('caches' in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((key) => caches.delete(key)));
      }
    } catch {
      /* ignore */
    }
    try {
      const regs = await navigator.serviceWorker?.getRegistrations?.();
      await Promise.all((regs ?? []).map((reg) => reg.unregister()));
    } catch {
      /* ignore */
    }
    window.location.reload();
  })();
  return true;
}
