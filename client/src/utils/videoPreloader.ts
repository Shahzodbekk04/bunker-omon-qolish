const MEDIA_CACHE_NAME = 'bunker-media-v1';
const VIDEO_URL = '/videos/bunker-intro.mp4';

let cachedBlobUrl: string | null = null;
let inflightLoad: Promise<string> | null = null;
let lastProgress = 0;
const progressListeners = new Set<(pct: number) => void>();

function notifyProgress(pct: number): void {
  const clamped = Math.max(0, Math.min(100, Math.round(pct)));
  lastProgress = clamped;
  for (const listener of progressListeners) {
    listener(clamped);
  }
}

export function subscribeVideoPreloadProgress(
  cb: (pct: number) => void,
): () => void {
  progressListeners.add(cb);
  cb(cachedBlobUrl ? 100 : lastProgress);
  return () => {
    progressListeners.delete(cb);
  };
}

export function getCachedBunkerVideoUrl(): string | null {
  return cachedBlobUrl;
}

async function readFromBrowserCache(): Promise<string | null> {
  if (typeof window === 'undefined' || !('caches' in window)) return null;
  try {
    const cache = await caches.open(MEDIA_CACHE_NAME);
    const match = await cache.match(VIDEO_URL);
    if (!match) return null;
    const blob = await match.blob();
    if (blob.size < 100000) return null;
    return URL.createObjectURL(blob);
  } catch {
    return null;
  }
}

async function writeToBrowserCache(blob: Blob): Promise<void> {
  if (typeof window === 'undefined' || !('caches' in window)) return;
  try {
    const cache = await caches.open(MEDIA_CACHE_NAME);
    await cache.put(
      VIDEO_URL,
      new Response(blob, {
        status: 200,
        headers: { 'Content-Type': 'video/mp4' },
      }),
    );
  } catch {
    // Non-fatal: in-memory blobCache still holds the video
  }
}

/**
 * Downloads /videos/bunker-intro.mp4 into an in-memory Blob URL (and Cache API)
 * so playback runs at 60fps completely locally without network stutter or freezes,
 * even on slow mobile connections.
 */
export function preloadBunkerIntroVideo(): Promise<string> {
  if (cachedBlobUrl) {
    notifyProgress(100);
    return Promise.resolve(cachedBlobUrl);
  }
  if (inflightLoad) {
    return inflightLoad;
  }

  inflightLoad = (async () => {
    const fromCache = await readFromBrowserCache();
    if (fromCache) {
      cachedBlobUrl = fromCache;
      notifyProgress(100);
      return fromCache;
    }

    const controller = new AbortController();
    let stallTimer: ReturnType<typeof setTimeout> | undefined;
    const resetStallTimer = () => {
      if (stallTimer) clearTimeout(stallTimer);
      stallTimer = setTimeout(() => {
        controller.abort();
      }, 15000);
    };

    try {
      resetStallTimer();
      const res = await fetch(VIDEO_URL, { signal: controller.signal });
      if (!res.ok) {
        throw new Error(`Video HTTP ${res.status}`);
      }

      const contentLength = Number(res.headers.get('content-length') || 0);
      if (!res.body) {
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        cachedBlobUrl = url;
        notifyProgress(100);
        void writeToBrowserCache(blob);
        return url;
      }

      const reader = res.body.getReader();
      const chunks: BlobPart[] = [];
      let loaded = 0;

      while (true) {
        resetStallTimer();
        const { done, value } = await reader.read();
        if (done) break;
        if (value) {
          chunks.push(value);
          loaded += value.byteLength;
          if (contentLength > 0) {
            notifyProgress((loaded / contentLength) * 99);
          } else {
            notifyProgress(Math.min(95, loaded / 12000));
          }
        }
      }

      if (stallTimer) clearTimeout(stallTimer);
      const blob = new Blob(chunks, { type: 'video/mp4' });
      const url = URL.createObjectURL(blob);
      cachedBlobUrl = url;
      notifyProgress(100);
      void writeToBrowserCache(blob);
      return url;
    } catch {
      if (stallTimer) clearTimeout(stallTimer);
      // Fallback to direct URL if preload aborted on ultra-slow/restricted contexts
      return VIDEO_URL;
    } finally {
      inflightLoad = null;
    }
  })();

  return inflightLoad;
}
