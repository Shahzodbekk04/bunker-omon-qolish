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

  public playBunkerGateSequence(): void {
    const ctx = this.getContext();
    if (!ctx) return;

    // 1. Short alert pulse (0.0s)
    this.tone(480, 0.16, 'sawtooth', 0.06, 0, 660);
    this.tone(480, 0.16, 'sawtooth', 0.05, 0.32, 660);

    // 2. Heavy steel lock bolt unlatch thud (0.95s)
    this.tone(135, 0.24, 'triangle', 0.16, 0.95, 42);
    this.tone(260, 0.09, 'square', 0.08, 0.96, 90);

    // 3. Pneumatic steam hiss via filtered white noise (1.45s -> 2.3s)
    try {
      const sampleRate = ctx.sampleRate;
      const hissDur = 0.95;
      const frameCount = Math.floor(sampleRate * hissDur);
      const noiseBuf = ctx.createBuffer(1, frameCount, sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < frameCount; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      const noise = ctx.createBufferSource();
      noise.buffer = noiseBuf;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(2200, ctx.currentTime + 1.45);
      filter.frequency.exponentialRampToValueAtTime(900, ctx.currentTime + 2.35);
      filter.Q.value = 1.4;

      const gain = ctx.createGain();
      const t0 = ctx.currentTime + 1.45;
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(0.09, t0 + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + hissDur);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      noise.start(t0);
      noise.stop(t0 + hissDur + 0.02);
    } catch {
      // Ignore if noise buffer creation fails
    }

    // 4. Heavy hydraulic blast doors sliding open rumble (1.9s -> 3.2s)
    this.tone(86, 1.25, 'sawtooth', 0.09, 1.9, 44);
    this.tone(62, 1.15, 'triangle', 0.11, 2.0, 34);

    // 5. Access granted green chime (3.25s)
    this.tone(523.25, 0.14, 'sine', 0.08, 3.25);
    this.tone(783.99, 0.28, 'sine', 0.09, 3.38);
  }
}

export const soundEngine = new BunkerSoundEngine();
