import type { NarratorVoice } from '@bunker/shared';

export interface SavedSession {
  roomCode: string;
  playerId: string;
  playerToken: string;
}

const KEYS = {
  NAME: 'bunker_player_name',
  SESSION: 'bunker_active_session',
  MUTED: 'bunker_sound_muted',
  VOICE_MODE: 'bunker_voice_mode',
  NARRATOR_ON: 'bunker_narrator_enabled',
  NARRATOR_VOICE: 'bunker_narrator_voice',
  MUSIC_ON: 'bunker_music_enabled',
  MUSIC_VOL: 'bunker_music_volume',
  MUSIC_SCOPE: 'bunker_music_scope',
};

export function getSavedPlayerName(): string {
  try {
    return localStorage.getItem(KEYS.NAME) ?? '';
  } catch {
    return '';
  }
}

export function savePlayerName(name: string): void {
  try {
    localStorage.setItem(KEYS.NAME, name);
  } catch {
    // ignore storage quota errors
  }
}

export function getSavedSession(): SavedSession | null {
  try {
    const raw = localStorage.getItem(KEYS.SESSION);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SavedSession;
    if (parsed.roomCode && parsed.playerId && parsed.playerToken) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function saveSession(session: SavedSession): void {
  try {
    localStorage.setItem(KEYS.SESSION, JSON.stringify(session));
  } catch {
    // ignore
  }
}

export function clearSession(): void {
  try {
    localStorage.removeItem(KEYS.SESSION);
  } catch {
    // ignore
  }
}

export function getSavedMuted(): boolean {
  try {
    return localStorage.getItem(KEYS.MUTED) === 'true';
  } catch {
    return false;
  }
}

export function saveMuted(muted: boolean): void {
  try {
    localStorage.setItem(KEYS.MUTED, muted ? 'true' : 'false');
  } catch {
    // ignore
  }
}

export function getSavedVoiceMode(): boolean {
  try {
    return localStorage.getItem(KEYS.VOICE_MODE) === 'true';
  } catch {
    return false;
  }
}

export function saveVoiceMode(enabled: boolean): void {
  try {
    localStorage.setItem(KEYS.VOICE_MODE, enabled ? 'true' : 'false');
  } catch {
    // ignore
  }
}

export function getSavedNarratorEnabled(): boolean {
  try {
    const val = localStorage.getItem(KEYS.NARRATOR_ON);
    return val === null ? true : val === 'true';
  } catch {
    return true;
  }
}

export function saveNarratorEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(KEYS.NARRATOR_ON, enabled ? 'true' : 'false');
  } catch {
    // ignore
  }
}

export function getSavedNarratorVoice(): NarratorVoice {
  try {
    const v = localStorage.getItem(KEYS.NARRATOR_VOICE);
    return v === 'madina' ? 'madina' : 'sardor';
  } catch {
    return 'sardor';
  }
}

export function saveNarratorVoice(voice: NarratorVoice): void {
  try {
    localStorage.setItem(KEYS.NARRATOR_VOICE, voice);
  } catch {
    // ignore
  }
}

export function getSavedMusicEnabled(): boolean {
  try {
    const val = localStorage.getItem(KEYS.MUSIC_ON);
    return val === null ? true : val === 'true';
  } catch {
    return true;
  }
}

export function saveMusicEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(KEYS.MUSIC_ON, enabled ? 'true' : 'false');
  } catch {
    // ignore
  }
}

export function getSavedMusicVolume(): number {
  try {
    const raw = localStorage.getItem(KEYS.MUSIC_VOL);
    if (raw === null) return 0.5;
    const num = Number(raw);
    if (!Number.isFinite(num)) return 0.5;
    return Math.max(0, Math.min(1, num));
  } catch {
    return 0.5;
  }
}

export function saveMusicVolume(volume: number): void {
  try {
    const clamped = Math.max(0, Math.min(1, volume));
    localStorage.setItem(KEYS.MUSIC_VOL, String(clamped));
  } catch {
    // ignore
  }
}

export type MusicScope = 'home' | 'always';

export function getSavedMusicScope(): MusicScope {
  try {
    return localStorage.getItem(KEYS.MUSIC_SCOPE) === 'always'
      ? 'always'
      : 'home';
  } catch {
    return 'home';
  }
}

export function saveMusicScope(scope: MusicScope): void {
  try {
    localStorage.setItem(KEYS.MUSIC_SCOPE, scope);
  } catch {
    // ignore
  }
}
