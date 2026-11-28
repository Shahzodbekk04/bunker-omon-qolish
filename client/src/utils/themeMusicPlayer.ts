import { narratorPlayer } from './narratorPlayer';
import {
  getSavedMusicEnabled,
  getSavedMusicScope,
  getSavedMusicVolume,
  saveMusicEnabled,
  saveMusicScope,
  saveMusicVolume,
  type MusicScope,
} from './storage';

const THEME_AUDIO_URL = '/audio/bunker-theme.mp3';

export interface ThemeMusicStatus {
  enabled: boolean;
  volume: number;
  scope: MusicScope;
  playing: boolean;
  pausedForAi: boolean;
  blockedByAutoplay: boolean;
}

class BunkerThemeMusicPlayer {
  private enabled: boolean = getSavedMusicEnabled();
  private volume: number = getSavedMusicVolume();
  private scope: MusicScope = getSavedMusicScope();

  private isHomeScreen = true;
  private inCutscene = false;
  private hasSyncedOnce = false;
  private aiBusy = false;
  private tabHidden = false;

  private playing = false;
  private blockedByAutoplay = false;

  private audio: HTMLAudioElement | null = null;
  private resumeTimer: ReturnType<typeof setTimeout> | null = null;
  private listeners = new Set<(s: ThemeMusicStatus) => void>();
  private unlockListenersAttached = false;

  constructor() {
    narratorPlayer.subscribe((nStatus) => {
      const busy = Boolean(nStatus.loading || nStatus.speaking);
      if (busy === this.aiBusy) return;
      this.aiBusy = busy;

      if (busy) {
        this.clearResumeTimer();
        this.pauseAudio();
        this.emit();
      } else {
        // Brief delay so chained narrator cues don't cause music blips between lines
        this.clearResumeTimer();
        this.resumeTimer = setTimeout(() => {
          this.syncPlayback();
        }, 380);
      }
    });

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        this.tabHidden = document.hidden;
        if (this.tabHidden) {
          this.pauseAudio();
          this.emit();
        } else {
          this.syncPlayback();
        }
      });
    }

    if (typeof window !== 'undefined') {
      window.addEventListener('pagehide', () => {
        this.pauseAudio();
      });
    }
  }

  private ensureAudio(): HTMLAudioElement | null {
    if (typeof window === 'undefined') return null;
    if (!this.audio) {
      const el = new Audio(THEME_AUDIO_URL);
      el.loop = true;
      el.preload = 'auto';
      el.volume = this.volume;
      el.onplay = () => {
        this.playing = true;
        this.blockedByAutoplay = false;
        this.emit();
      };
      el.onpause = () => {
        this.playing = false;
        this.emit();
      };
      this.audio = el;
    }
    return this.audio;
  }

  private getSnapshot(): ThemeMusicStatus {
    return {
      enabled: this.enabled,
      volume: this.volume,
      scope: this.scope,
      playing: this.playing,
      pausedForAi: this.enabled && this.volume > 0 && this.aiBusy && this.isInAllowedScope(),
      blockedByAutoplay: this.blockedByAutoplay,
    };
  }

  private emit(): void {
    const snap = this.getSnapshot();
    for (const cb of this.listeners) {
      cb(snap);
    }
  }

  public subscribe(cb: (s: ThemeMusicStatus) => void): () => void {
    this.listeners.add(cb);
    cb(this.getSnapshot());
    return () => {
      this.listeners.delete(cb);
    };
  }

  private isInAllowedScope(): boolean {
    if (this.inCutscene || this.tabHidden) return false;
    return this.scope === 'always' || this.isHomeScreen;
  }

  private clearResumeTimer(): void {
    if (this.resumeTimer) {
      clearTimeout(this.resumeTimer);
      this.resumeTimer = null;
    }
  }

  private pauseAudio(): void {
    if (this.audio && !this.audio.paused) {
      try {
        this.audio.pause();
      } catch {
        // ignore
      }
    }
    this.playing = false;
  }

  private attachOneTimeUnlock(): void {
    if (this.unlockListenersAttached || typeof window === 'undefined') return;
    this.unlockListenersAttached = true;

    const handleGesture = () => {
      this.detachUnlock();
      if (this.enabled && this.volume > 0 && this.isInAllowedScope() && !this.aiBusy) {
        this.blockedByAutoplay = false;
        this.syncPlayback();
      }
    };

    window.addEventListener('pointerdown', handleGesture, {
      capture: true,
      passive: true,
    });
    window.addEventListener('touchstart', handleGesture, {
      capture: true,
      passive: true,
    });
    window.addEventListener('click', handleGesture, {
      capture: true,
      passive: true,
    });
    window.addEventListener('keydown', handleGesture, {
      capture: true,
      passive: true,
    });
    this.detachFn = () => {
      window.removeEventListener('pointerdown', handleGesture, { capture: true });
      window.removeEventListener('touchstart', handleGesture, { capture: true });
      window.removeEventListener('click', handleGesture, { capture: true });
      window.removeEventListener('keydown', handleGesture, { capture: true });
    };
  }

  private detachFn: (() => void) | null = null;

  private detachUnlock(): void {
    if (this.detachFn) {
      this.detachFn();
      this.detachFn = null;
    }
    this.unlockListenersAttached = false;
  }

  private syncPlayback(): void {
    const el = this.ensureAudio();
    if (!el) return;
    el.volume = this.volume;

    const shouldPlay =
      this.enabled &&
      this.volume > 0 &&
      this.isInAllowedScope() &&
      !this.aiBusy;

    if (!shouldPlay) {
      this.pauseAudio();
      if (!this.enabled || this.volume === 0 || !this.isInAllowedScope()) {
        this.blockedByAutoplay = false;
      }
      this.emit();
      return;
    }

    if (!el.paused) {
      this.playing = true;
      this.blockedByAutoplay = false;
      this.emit();
      return;
    }

    el.play()
      .then(() => {
        this.playing = true;
        this.blockedByAutoplay = false;
        this.detachUnlock();
        this.emit();
      })
      .catch(() => {
        this.playing = false;
        this.blockedByAutoplay = true;
        this.attachOneTimeUnlock();
        this.emit();
      });
  }

  public setContext(ctx: { isHomeScreen: boolean; inCutscene: boolean }): void {
    const changed =
      !this.hasSyncedOnce ||
      this.isHomeScreen !== ctx.isHomeScreen ||
      this.inCutscene !== ctx.inCutscene;
    if (!changed) return;

    this.hasSyncedOnce = true;
    this.isHomeScreen = ctx.isHomeScreen;
    this.inCutscene = ctx.inCutscene;
    this.clearResumeTimer();
    this.syncPlayback();
  }

  public setEnabled(val: boolean): void {
    this.enabled = val;
    saveMusicEnabled(val);
    if (val && this.volume === 0) {
      this.volume = 0.5;
      saveMusicVolume(0.5);
    }
    this.clearResumeTimer();
    this.syncPlayback();
  }

  public setVolume(vol: number): void {
    const clamped = Math.max(0, Math.min(1, vol));
    this.volume = clamped;
    saveMusicVolume(clamped);
    if (clamped > 0 && !this.enabled) {
      this.enabled = true;
      saveMusicEnabled(true);
    }
    if (this.audio) {
      this.audio.volume = clamped;
    }
    this.syncPlayback();
  }

  public setScope(scope: MusicScope): void {
    this.scope = scope;
    saveMusicScope(scope);
    this.syncPlayback();
  }

  public unlockAndPlay(): void {
    this.blockedByAutoplay = false;
    if (!this.enabled) {
      this.enabled = true;
      saveMusicEnabled(true);
    }
    if (this.volume === 0) {
      this.volume = 0.5;
      saveMusicVolume(0.5);
    }
    this.syncPlayback();
  }
}

export const themeMusicPlayer = new BunkerThemeMusicPlayer();
