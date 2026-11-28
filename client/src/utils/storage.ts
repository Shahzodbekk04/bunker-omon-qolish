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
