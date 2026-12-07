type SfxKind = "click" | "click" | "clue" | "share" | "contradiction" | "twist" | "accuse" | "reveal" | "wrongLink" | "wrongLink";

class NoirAudioEngine {
  private ctx: AudioContext | null = null;
  private musicTimer: number | null = null;
  private stepIndex = 0;
  private muted = false;
  private musicEnabled = true;
  private gestureBound = false;

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === "undefined") return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }

    if (!this.gestureBound) {
      this.gestureBound = true;
      const unlock = () => {
        if (this.muted) return;
        this.ensureContext();
        if (this.ctx && this.ctx.state === "suspended") {
          this.ctx.resume().catch(() => {});
        }
        if (this.musicEnabled && this.musicTimer === null) {
          this.startMusic();
        }
      };
      window.addEventListener("pointerdown", unlock, { passive: true });
      window.addEventListener("keydown", unlock, { passive: true });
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

  /**
   * Calm, warm mystery motif using smooth sine + soft triangle waves
   * (zero harsh sawtooth buzz, zero noise static, zero radio crackle).
   */
  public startMusic(): void {
    if (this.muted || !this.musicEnabled || this.musicTimer !== null) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const bassNotes = [73.42, 73.42, 65.41, 55.0]; // D2, D2, C2, A1
    const melodyNotes = [293.66, 349.23, 440.0, 329.63, 293.66, 261.63, 220.0, 277.18];

    const tick = () => {
      if (this.muted || !this.musicEnabled || !this.ctx || this.ctx.state !== "running") return;
      const now = this.ctx.currentTime;
      const step = this.stepIndex;
      this.stepIndex += 1;

      // Soft warm bass every 4 steps
      if (step % 4 === 0) {
        const bFreq = bassNotes[Math.floor(step / 4) % bassNotes.length]!;
        const bassOsc = ctx.createOscillator();
        const bassGain = ctx.createGain();
        bassOsc.type = "sine";
        bassOsc.frequency.setValueAtTime(bFreq, now);

        bassGain.gain.setValueAtTime(0.0001, now);
        bassGain.gain.linearRampToValueAtTime(0.08, now + 0.35);
        bassGain.gain.exponentialRampToValueAtTime(0.0001, now + 2.7);

        bassOsc.connect(bassGain);
        bassGain.connect(ctx.destination);
        bassOsc.start(now);
        bassOsc.stop(now + 2.75);
      }

      // Gentle mystery pluck/bell note every 2 steps
      if (step % 2 === 0) {
        const mFreq = melodyNotes[Math.floor(step / 2) % melodyNotes.length]!;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(mFreq, now);

        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.055, now + 0.06);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.15);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 1.2);
      }
    };

    tick();
    this.musicTimer = window.setInterval(tick, 700);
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

    const softTone = (
      freq: number,
      duration: number,
      type: OscillatorType,
      volume: number,
      delay = 0
    ) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now + delay);
      gain.gain.setValueAtTime(0.0001, now + delay);
      gain.gain.linearRampToValueAtTime(volume, now + delay + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + delay + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + delay);
      osc.stop(now + delay + duration + 0.03);
    };

    switch (kind) {
      case "click":
        softTone(620, 0.045, "sine", 0.035, 0);
        break;
      case "wrongLink":
        softTone(165, 0.22, "triangle", 0.085, 0);
        softTone(130.81, 0.28, "triangle", 0.085, 0.11);
        break;
      case "click":
        softTone(620, 0.045, "sine", 0.035, 0);
        break;
      case "wrongLink":
        softTone(165, 0.22, "triangle", 0.085, 0);
        softTone(130.81, 0.28, "triangle", 0.085, 0.11);
        break;
      case "clue":
        softTone(523.25, 0.2, "sine", 0.07, 0);
        softTone(659.25, 0.25, "sine", 0.07, 0.1);
        break;
      case "share":
        softTone(440.0, 0.18, "sine", 0.06, 0);
        softTone(554.37, 0.22, "sine", 0.06, 0.09);
        break;
      case "contradiction":
        softTone(220.0, 0.22, "triangle", 0.09, 0);
        softTone(174.61, 0.3, "triangle", 0.09, 0.12);
        break;
      case "twist":
        softTone(329.63, 0.22, "sine", 0.07, 0);
        softTone(293.66, 0.28, "sine", 0.07, 0.15);
        break;
      case "accuse":
        softTone(392.0, 0.18, "triangle", 0.07, 0);
        softTone(493.88, 0.24, "triangle", 0.07, 0.1);
        break;
      case "reveal":
        softTone(293.66, 0.24, "sine", 0.07, 0);
        softTone(369.99, 0.24, "sine", 0.07, 0.14);
        softTone(440.0, 0.36, "sine", 0.07, 0.28);
        break;
    }
  }
}

export const noirAudio = new NoirAudioEngine();


