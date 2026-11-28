import { getSavedMuted, saveMuted } from './storage';

class BunkerSoundEngine {
  private ctx: AudioContext | null = null;
  private muted: boolean = getSavedMuted();

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(val: boolean): void {
    this.muted = val;
    saveMuted(val);
  }

  private getContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private tone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    gainPeak = 0.12,
    delay = 0,
    endFreq?: number,
  ): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq) {
      osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playCue(cue: string): void {
    switch (cue) {
      case 'siren':
        this.playSiren();
        break;
      case 'flip':
        this.playCardFlip();
        break;
      case 'turn':
        this.playTurnChime();
        break;
      case 'vote':
        this.playVoteSonar();
        break;
      case 'powerup':
        this.playPowerup();
        break;
      case 'airlock':
        this.playAirlock();
        break;
      case 'victory':
        this.playVictory();
        break;
      case 'doom':
        this.playDoom();
        break;
      default:
        break;
    }
  }

  public playSiren(): void {
    this.tone(420, 0.45, 'sawtooth', 0.07, 0, 740);
    this.tone(740, 0.45, 'sawtooth', 0.07, 0.45, 420);
  }

  public playCardFlip(): void {
    this.tone(240, 0.09, 'triangle', 0.12, 0, 520);
    this.tone(680, 0.11, 'sine', 0.08, 0.05, 880);
  }

  public playTurnChime(): void {
    this.tone(587.33, 0.12, 'sine', 0.08, 0);
    this.tone(880, 0.16, 'sine', 0.09, 0.09);
  }

  public playTickWarning(): void {
    this.tone(920, 0.05, 'square', 0.04, 0);
  }

  public playVoteSonar(): void {
    this.tone(520, 0.25, 'sine', 0.11, 0, 320);
    this.tone(780, 0.2, 'triangle', 0.07, 0.15);
  }

  public playPowerup(): void {
    this.tone(330, 0.14, 'triangle', 0.1, 0);
    this.tone(440, 0.14, 'triangle', 0.1, 0.08);
    this.tone(660, 0.22, 'sine', 0.12, 0.16, 880);
  }

  public playAirlock(): void {
    this.tone(180, 0.45, 'sawtooth', 0.1, 0, 65);
    this.tone(110, 0.35, 'square', 0.07, 0.12, 55);
  }

  public playVictory(): void {
    this.tone(392, 0.25, 'triangle', 0.1, 0);
    this.tone(493.88, 0.25, 'triangle', 0.1, 0.14);
    this.tone(587.33, 0.25, 'triangle', 0.1, 0.28);
    this.tone(783.99, 0.55, 'sine', 0.12, 0.42);
  }

  public playDoom(): void {
    this.tone(220, 0.4, 'sawtooth', 0.08, 0, 146.83);
    this.tone(146.83, 0.6, 'sawtooth', 0.08, 0.35, 98);
  }
}

export const soundEngine = new BunkerSoundEngine();
