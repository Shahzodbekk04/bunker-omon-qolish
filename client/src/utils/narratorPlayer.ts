import type { NarratorAnnouncement, NarratorVoice } from '@bunker/shared';
import {
  getSavedNarratorEnabled,
  getSavedNarratorVoice,
  saveNarratorEnabled,
  saveNarratorVoice,
} from './storage';

export interface NarratorStatus {
  speaking: boolean;
  loading: boolean;
  blockedByAutoplay: boolean;
  needsApiKey: boolean;
  errorMessage: string | null;
  currentText: string;
}

const MAX_NORMAL_AGE_MS = 14000;
const MAX_BLOB_CACHE = 80;
const MAX_SEEN_IDS = 100;

class UzbekNarratorPlayer {
  private enabled: boolean = getSavedNarratorEnabled();
  private voice: NarratorVoice = getSavedNarratorVoice();

  private pendingHigh: NarratorAnnouncement | null = null;
  private pendingNormal: NarratorAnnouncement | null = null;
  private isLoopRunning = false;
  private epoch = 0;

  private activeAbort: AbortController | null = null;
  private activeAudio: HTMLAudioElement | null = null;

  private blobCache = new Map<string, string>();
  private inflightFetches = new Map<string, Promise<string>>();
  private seenIds = new Set<string>();

  private lastBlockedItem: NarratorAnnouncement | null = null;
  private status: NarratorStatus = {
    speaking: false,
    loading: false,
    blockedByAutoplay: false,
    needsApiKey: false,
    errorMessage: null,
    currentText: '',
  };
  private listeners = new Set<(s: NarratorStatus) => void>();

  constructor() {
    if (typeof window !== 'undefined') {
      window.addEventListener('pagehide', () => {
        this.stop();
      });
    }
  }

  public subscribe(cb: (s: NarratorStatus) => void): () => void {
    this.listeners.add(cb);
    cb({ ...this.status });
    return () => {
      this.listeners.delete(cb);
    };
  }

  private emitStatus(patch: Partial<NarratorStatus>): void {
    this.status = { ...this.status, ...patch };
    for (const cb of this.listeners) {
      cb({ ...this.status });
    }
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public setEnabled(val: boolean): void {
    this.enabled = val;
    saveNarratorEnabled(val);
    if (!val) {
      this.stop();
    }
  }

  public getVoice(): NarratorVoice {
    return this.voice;
  }

  public setVoice(voice: NarratorVoice): void {
    if (this.voice === voice) return;
    this.voice = voice;
    saveNarratorVoice(voice);
    this.interruptPlayback();
  }

  private rememberId(id: string): void {
    this.seenIds.add(id);
    if (this.seenIds.size > MAX_SEEN_IDS) {
      const oldest = this.seenIds.values().next().value;
      if (oldest) this.seenIds.delete(oldest);
    }
  }

  private destroyActiveAudio(): void {
    if (this.activeAudio) {
      try {
        this.activeAudio.onended = null;
        this.activeAudio.onerror = null;
        this.activeAudio.onpause = null;
        this.activeAudio.pause();
        this.activeAudio.src = '';
      } catch {
        // ignore audio teardown errors
      }
      this.activeAudio = null;
    }
  }

  private abortActiveFetch(): void {
    if (this.activeAbort) {
      try {
        this.activeAbort.abort();
      } catch {
        // ignore abort errors
      }
      this.activeAbort = null;
    }
  }

  private interruptPlayback(): void {
    this.epoch++;
    this.pendingHigh = null;
    this.pendingNormal = null;
    this.abortActiveFetch();
    this.destroyActiveAudio();
  }

  public stop(): void {
    this.interruptPlayback();
    this.emitStatus({
      speaking: false,
      loading: false,
      blockedByAutoplay: false,
    });
  }

  public enqueue(announcement: NarratorAnnouncement): void {
    if (this.seenIds.has(announcement.id)) return;
    this.rememberId(announcement.id);

    this.emitStatus({ currentText: announcement.text });
    if (!this.enabled || announcement.speak === false) return;

    if (announcement.priority === 'high') {
      // High-priority phase transitions immediately supersede previous speech
      this.epoch++;
      this.pendingNormal = null;
      this.pendingHigh = announcement;
      this.abortActiveFetch();
      this.destroyActiveAudio();
    } else {
      // Replace any older unplayed normal announcement so narrator never lags behind
      this.pendingNormal = announcement;
      // Background prefetch while active audio completes so next speech starts immediately
      void this.fetchAudioUrl(announcement.text).catch(() => {});
    }

    if (!this.isLoopRunning) {
      void this.runSingleLoop();
    }
  }

  public speakNow(text: string): void {
    if (!this.enabled) return;
    const item: NarratorAnnouncement = {
      id: `manual_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      category: 'intro',
      text,
      priority: 'high',
      speak: true,
      timestamp: Date.now(),
    };
    this.rememberId(item.id);
    this.epoch++;
    this.pendingNormal = null;
    this.pendingHigh = item;
    this.abortActiveFetch();
    this.destroyActiveAudio();
    this.emitStatus({ currentText: text, blockedByAutoplay: false });

    if (!this.isLoopRunning) {
      void this.runSingleLoop();
    }
  }

  public unlockAndRetry(): void {
    const item = this.lastBlockedItem;
    this.lastBlockedItem = null;
    this.emitStatus({ blockedByAutoplay: false });
    if (item && this.enabled) {
      this.speakNow(item.text);
    }
  }

  public clearNeedsKey(): void {
    this.emitStatus({ needsApiKey: false, errorMessage: null });
  }

  public prefetch(text: string): void {
    if (!this.enabled || !text.trim()) return;
    void this.fetchAudioUrl(text).catch(() => {});
  }

  private async fetchAudioUrl(text: string): Promise<string> {
    const voice = this.voice;
    const key = `${voice}::${text}`;
    const cached = this.blobCache.get(key);
    if (cached) return cached;

    const existing = this.inflightFetches.get(key);
    if (existing) return existing;

    const promise = (async () => {
      const url = `/api/tts?voice=${encodeURIComponent(voice)}&text=${encodeURIComponent(text)}`;
      const res = await fetch(url);
      if (!res.ok) {
        let msg = `TTS xatosi (${res.status})`;
        let missingKey = res.status === 412;
        try {
          const data = (await res.json()) as {
            error?: string;
            needsApiKey?: boolean;
          };
          if (data.error) msg = data.error;
          if (data.needsApiKey) missingKey = true;
        } catch {
          // ignore
        }
        const err = new Error(msg) as Error & { needsApiKey?: boolean };
        err.needsApiKey = missingKey;
        throw err;
      }

      const blob = await res.blob();
      const objUrl = URL.createObjectURL(blob);

      if (this.blobCache.size >= MAX_BLOB_CACHE) {
        const oldestKey = this.blobCache.keys().next().value;
        if (oldestKey) {
          const oldUrl = this.blobCache.get(oldestKey);
          if (oldUrl) URL.revokeObjectURL(oldUrl);
          this.blobCache.delete(oldestKey);
        }
      }
      this.blobCache.set(key, objUrl);
      return objUrl;
    })();

    this.inflightFetches.set(key, promise);
    try {
      return await promise;
    } finally {
      this.inflightFetches.delete(key);
    }
  }

  private async fetchAudioCancellable(
    text: string,
    myEpoch: number,
  ): Promise<string | null> {
    const controller = new AbortController();
    this.activeAbort = controller;

    try {
      const url = await new Promise<string>((resolve, reject) => {
        if (controller.signal.aborted) {
          reject(new DOMException('Aborted', 'AbortError'));
          return;
        }
        const onAbort = () => {
          reject(new DOMException('Aborted', 'AbortError'));
        };
        controller.signal.addEventListener('abort', onAbort, { once: true });

        this.fetchAudioUrl(text).then(
          (res) => {
            controller.signal.removeEventListener('abort', onAbort);
            resolve(res);
          },
          (err) => {
            controller.signal.removeEventListener('abort', onAbort);
            reject(err);
          },
        );
      });

      if (!this.enabled || myEpoch !== this.epoch) return null;
      return url;
    } finally {
      if (this.activeAbort === controller) {
        this.activeAbort = null;
      }
    }
  }

  private popNextAnnouncement(): NarratorAnnouncement | null {
    if (this.pendingHigh) {
      const next = this.pendingHigh;
      this.pendingHigh = null;
      return next;
    }
    if (this.pendingNormal) {
      const next = this.pendingNormal;
      this.pendingNormal = null;
      return next;
    }
    return null;
  }

  private async runSingleLoop(): Promise<void> {
    if (this.isLoopRunning) return;
    this.isLoopRunning = true;

    try {
      while (this.enabled) {
        const next = this.popNextAnnouncement();
        if (!next) break;

        // Drop outdated normal cues so voice never trails far behind current action
        if (
          next.priority === 'normal' &&
          Date.now() - next.timestamp > MAX_NORMAL_AGE_MS
        ) {
          continue;
        }

        const myEpoch = this.epoch;
        this.emitStatus({
          loading: true,
          speaking: false,
          errorMessage: null,
          currentText: next.text,
        });

        try {
          const objUrl = await this.fetchAudioCancellable(next.text, myEpoch);
          if (!objUrl || !this.enabled || myEpoch !== this.epoch) {
            continue;
          }

          // Strict guarantee: destroy any previous audio element before creating a new one
          this.destroyActiveAudio();

          const audio = new Audio(objUrl);
          this.activeAudio = audio;

          await new Promise<void>((resolve) => {
            let settled = false;
            const finish = () => {
              if (settled) return;
              settled = true;
              resolve();
            };

            audio.onended = finish;
            audio.onerror = finish;
            audio.onpause = finish;

            this.emitStatus({
              loading: false,
              speaking: true,
              blockedByAutoplay: false,
              needsApiKey: false,
            });

            if (!this.enabled || myEpoch !== this.epoch) {
              finish();
              return;
            }

            audio.play().catch(() => {
              if (myEpoch === this.epoch) {
                this.lastBlockedItem = next;
                this.emitStatus({
                  loading: false,
                  speaking: false,
                  blockedByAutoplay: true,
                });
              }
              finish();
            });
          });

          if (this.activeAudio === audio) {
            this.destroyActiveAudio();
          }
        } catch (err) {
          if (err instanceof DOMException && err.name === 'AbortError') {
            continue;
          }
          if (myEpoch !== this.epoch) {
            continue;
          }

          const missingKey = Boolean(
            (err as Error & { needsApiKey?: boolean })?.needsApiKey,
          );
          const msg = err instanceof Error ? err.message : 'TTS xatosi';
          this.emitStatus({
            loading: false,
            speaking: false,
            needsApiKey: missingKey,
            errorMessage: msg,
          });
          if (missingKey) {
            this.pendingHigh = null;
            this.pendingNormal = null;
            break;
          }
        }
      }
    } finally {
      this.isLoopRunning = false;
      this.emitStatus({ loading: false, speaking: false });
    }
  }
}

export const narratorPlayer = new UzbekNarratorPlayer();
