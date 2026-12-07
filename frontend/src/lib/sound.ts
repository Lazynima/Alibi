type SfxKind = "clue" | "share" | "contradiction" | "twist" | "accuse" | "reveal";

class NoirAudioEngine {
  private ctx: AudioContext | null = null;
  private musicTimer: number | null = null;
  private stepIndex = 0;
  private muted = false;
  private musicEnabled = true;

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === "undefined") return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public isMusicEnabled(): boolean {
    return this.musicEnabled;
  }

  public setMuted(nextMuted: boolean): void {
    this.muted = nextMuted;
    if (nextMuted) {
      this.stopMusic();
    } else if (this.musicEnabled) {
      this.startMusic();
    }
  }

  public toggleMusic(): boolean {
    this.musicEnabled = !this.musicEnabled;
    if (this.musicEnabled && !this.muted) {
      this.startMusic();
    } else {
      this.stopMusic();
    }
    return this.musicEnabled;
  }

  public startMusic(): void {
    if (this.muted || !this.musicEnabled || this.musicTimer !== null) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const notes = [73.42, 110.0, 174.61, 164.81];

    this.musicTimer = window.setInterval(() => {
      if (this.muted || !this.musicEnabled || !this.ctx || this.ctx.state !== "running") return;
      const now = this.ctx.currentTime;
      const freq = notes[this.stepIndex % notes.length]!;
      this.stepIndex += 1;

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.024, now + 0.18);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.35);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 1.4);
    }, 1500);
  }

  public stopMusic(): void {
    if (this.musicTimer !== null) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  public playSfx(kind: SfxKind): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const tone = (freq: number, duration: number, type: OscillatorType, volume: number, delay = 0) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now + delay);
      gain.gain.setValueAtTime(0.0001, now + delay);
      gain.gain.exponentialRampToValueAtTime(volume, now + delay + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + delay + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + delay);
      osc.stop(now + delay + duration + 0.02);
    };

    switch (kind) {
      case "clue":
        tone(523.25, 0.14, "sine", 0.06, 0);
        tone(659.25, 0.18, "sine", 0.06, 0.09);
        break;
      case "share":
        tone(440, 0.12, "triangle", 0.05, 0);
        tone(587.33, 0.16, "triangle", 0.05, 0.07);
        break;
      case "contradiction":
        tone(196.0, 0.16, "sawtooth", 0.08, 0);
        tone(146.83, 0.28, "sawtooth", 0.08, 0.12);
        break;
      case "twist":
        tone(311.13, 0.18, "triangle", 0.06, 0);
        tone(277.18, 0.24, "triangle", 0.06, 0.15);
        break;
      case "accuse":
        tone(392.0, 0.14, "square", 0.04, 0);
        tone(523.25, 0.2, "square", 0.04, 0.1);
        break;
      case "reveal":
        tone(293.66, 0.2, "triangle", 0.06, 0);
        tone(369.99, 0.2, "triangle", 0.06, 0.14);
        tone(440.0, 0.35, "triangle", 0.06, 0.28);
        break;
    }
  }
}

export const noirAudio = new NoirAudioEngine();
