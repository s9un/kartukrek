// Pure Web Audio API synthesizer for authentic KartuKrek vending machine SFX
// Zero external audio files required — instant playback & tiny bundle!

class KartuKrekSoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private krekBuffer: AudioBuffer | null = null;
  private krekLoading: Promise<void> | null = null;

  setMuted(muted: boolean) {
    this.muted = muted;
  }

  isMuted(): boolean {
    return this.muted;
  }

  private getCtx(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  // Preload custom krek.mp3 into Web Audio buffer for instant zero-latency playback
  preloadKrek() {
    if (this.krekBuffer || this.krekLoading || typeof window === 'undefined') return;
    const ctx = this.getCtx();
    if (!ctx) return;
    this.krekLoading = fetch('/audio/krek.mp3')
      .then((res) => (res.ok ? res.arrayBuffer() : Promise.reject(new Error('Audio fetch failed'))))
      .then((buf) => ctx.decodeAudioData(buf))
      .then((decoded) => {
        this.krekBuffer = decoded;
      })
      .catch(() => {
        this.krekLoading = null;
      });
  }

  // Metallic coin drop & clink inside the chute
  playCoinInsert() {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    const freqs = [2450, 3220, 4180];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + idx * 0.055;
      osc.frequency.setValueAtTime(f, t);
      osc.frequency.exponentialRampToValueAtTime(f * 0.92, t + 0.14);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.11 / (idx + 1), t + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.18 + idx * 0.04);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.28);
    });
  }

  // Authentic uploaded "KREK!" audio clip with Web Audio fallback
  playKrek(step: number) {
    const ctx = this.getCtx();
    if (!ctx) return;

    if (this.krekBuffer) {
      const src = ctx.createBufferSource();
      const gain = ctx.createGain();
      src.buffer = this.krekBuffer;
      gain.gain.setValueAtTime(1.0, ctx.currentTime);
      src.connect(gain);
      gain.connect(ctx.destination);
      src.start(0);
      return;
    }

    // Trigger load for next turn & use instant synth fallback for this tap
    this.preloadKrek();
    const now = ctx.currentTime;

    // 1. Short filtered white-noise burst for authentic plastic gear snap
    const bufLen = Math.floor(ctx.sampleRate * 0.042);
    const buffer = ctx.createBuffer(1, bufLen, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufLen; i++) {
      const env = Math.pow(1 - i / bufLen, 2.2);
      data[i] = (Math.random() * 2 - 1) * env;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1450 + step * 110, now);
    filter.Q.setValueAtTime(2.8, now);

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.28, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.042);

    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(ctx.destination);
    noise.start(now);

    // 2. Low woody thump for the spring latch seating into the next tooth
    const thump = ctx.createOscillator();
    const tGain = ctx.createGain();
    thump.type = 'square';
    thump.frequency.setValueAtTime(220 + step * 18, now);
    thump.frequency.exponentialRampToValueAtTime(75, now + 0.045);
    tGain.gain.setValueAtTime(0.09, now);
    tGain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    thump.connect(tGain);
    tGain.connect(ctx.destination);
    thump.start(now);
    thump.stop(now + 0.055);
  }

  // Smooth cardboard-sliding-through-metal-slot sound when card dispenses
  playCardDispense() {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    const duration = 0.28;
    const bufLen = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, bufLen, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufLen; i++) {
      const p = i / bufLen;
      const env = Math.sin(p * Math.PI) * 0.7;
      data[i] = (Math.random() * 2 - 1) * env;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(900, now);
    filter.frequency.linearRampToValueAtTime(2400, now + duration);
    filter.Q.setValueAtTime(1.4, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
  }

  // Reveal fanfare scaled by tier
  playReveal(tier: 'common' | 'uncommon' | 'rare' | 'ss' | 'ssr') {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    const chords: Record<typeof tier, number[]> = {
      common: [523.25],
      uncommon: [523.25, 659.25],
      rare: [523.25, 659.25, 783.99],
      ss: [523.25, 659.25, 783.99, 1046.5],
      ssr: [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98],
    };
    const notes = chords[tier];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = tier === 'ssr' || tier === 'ss' ? 'triangle' : 'sine';
      const t = now + idx * 0.065;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(tier === 'ssr' ? 0.14 : 0.1, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, t + (tier === 'ssr' ? 0.65 : 0.36));
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.7);
    });
  }
}

export const soundEngine = new KartuKrekSoundEngine();
