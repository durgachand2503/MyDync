// Studio-grade offline Web Audio ambient engine
// Features: stereo algorithmic convolution reverb, true stereo panning,
// layered pink/brown/white noise beds, felt-piano harmonic synthesis, and
// gentle low-frequency surf/wind modulation. Zero external files, 100% offline.

export type AmbientKind =
  | 'off'
  | 'piano'
  | 'lofi'
  | 'rain'
  | 'waves'
  | 'thunder'
  | 'meadow'
  | 'nature'
  | 'alpine'
  | 'studio'
  | 'sakura'
  | 'brown'
  | 'hum'
  | 'birds'
  | 'engine'
  | 'farm'
  | 'ocean'; // backward-compatible aliases

export interface AmbientOption {
  id: AmbientKind;
  label: string;
  short: string;
  description: string;
}

export const AMBIENT_OPTIONS: AmbientOption[] = [
  { id: 'off', label: 'Silent', short: 'Off', description: 'No background sound' },
  { id: 'piano', label: 'Felt Piano', short: 'Piano', description: 'Warm reverberant slow piano chords' },
  { id: 'lofi', label: 'Lo-fi Chill', short: 'Lo-fi', description: 'Mellow Rhodes chords, soft bass & vinyl' },
  { id: 'rain', label: 'Soft Rain', short: 'Rain', description: 'Rich layered stereo rainfall' },
  { id: 'waves', label: 'Ocean Waves', short: 'Waves', description: 'Rolling stereo surf & gentle foam' },
  { id: 'thunder', label: 'Rain & Thunder', short: 'Storm', description: 'Cozy rain with distant thunder rolls' },
  { id: 'meadow', label: 'Forest Stream', short: 'Stream', description: 'Gentle bubbling brook in stereo' },
  { id: 'nature', label: 'Pine Breeze', short: 'Breeze', description: 'Soft wind swaying through trees' },
  { id: 'alpine', label: 'Cozy Fireplace', short: 'Fire', description: 'Warm hearth roar & soft crackles' },
  { id: 'studio', label: 'Rain on Window', short: 'Window', description: 'Muffled indoor rain & room warmth' },
  { id: 'sakura', label: 'Temple Chimes', short: 'Chimes', description: 'Lush wind chimes & singing bowls' },
  { id: 'brown', label: 'Deep Focus Noise', short: 'Brown', description: 'Velvet low-frequency brown noise' },
  { id: 'hum', label: 'Singing Bowl', short: 'Bowl', description: 'Warm harmonic meditation drone' },
];

export const AMBIENT_LABELS: Record<AmbientKind, string> = {
  off: 'Silent',
  piano: 'Felt Piano',
  lofi: 'Lo-fi Chill',
  rain: 'Soft Rain',
  waves: 'Ocean Waves',
  ocean: 'Ocean Waves',
  thunder: 'Rain & Thunder',
  meadow: 'Forest Stream',
  nature: 'Pine Breeze',
  birds: 'Pine Breeze',
  alpine: 'Cozy Fireplace',
  studio: 'Rain on Window',
  sakura: 'Temple Chimes',
  brown: 'Deep Focus Noise',
  engine: 'Deep Focus Noise',
  farm: 'Forest Stream',
  hum: 'Singing Bowl',
};

export function isValidAmbientKind(val: unknown): val is AmbientKind {
  return typeof val === 'string' && val in AMBIENT_LABELS;
}

class AmbientAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private reverbNode: ConvolverNode | null = null;
  private reverbWet: GainNode | null = null;
  private nodes: AudioNode[] = [];
  private timers: number[] = [];
  private fileAudio: HTMLAudioElement | null = null;
  private current: AmbientKind = 'off';

  /**
   * Optional real audio loop hook: drop `.mp3` / `.ogg` files into `public/audio/`
   * and map a soundscape id -> `/audio/<file>.mp3` here to play recorded tracks
   * instead of the offline Web Audio synthesizer.
   */
  public static readonly AUDIO_FILE_URLS: Partial<Record<AmbientKind, string>> = {};

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return null;

    if (!this.ctx) {
      this.ctx = new Ctx();

      // Master bus with gentle safety limiter/compressor
      const compressor = this.ctx.createDynamicsCompressor();
      compressor.threshold.value = -16;
      compressor.knee.value = 18;
      compressor.ratio.value = 3;
      compressor.connect(this.ctx.destination);

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.25;
      this.masterGain.connect(compressor);

      // Warm stereo algorithmic convolution reverb (2.8s lush tail)
      this.reverbNode = this.ctx.createConvolver();
      this.reverbNode.buffer = this.createImpulseResponse(this.ctx, 2.8, 2.4);
      this.reverbWet = this.ctx.createGain();
      this.reverbWet.gain.value = 0.55;

      const reverbFilter = this.ctx.createBiquadFilter();
      reverbFilter.type = 'lowpass';
      reverbFilter.frequency.value = 2600;
      this.reverbNode.connect(reverbFilter);
      reverbFilter.connect(this.reverbWet);
      this.reverbWet.connect(this.masterGain);
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private createImpulseResponse(ctx: AudioContext, durationSec: number, decay: number): AudioBuffer {
    const rate = ctx.sampleRate;
    const length = Math.floor(rate * durationSec);
    const impulse = ctx.createBuffer(2, length, rate);
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      let last = 0;
      for (let i = 0; i < length; i++) {
        const env = Math.pow(1 - i / length, decay);
        const white = Math.random() * 2 - 1;
        // One-pole lowpass smooths early reflections for warm hall tone
        last = last * 0.4 + white * 0.6;
        data[i] = last * env * 0.55;
      }
    }
    return impulse;
  }

  private createNoiseBuffer(
    ctx: AudioContext,
    type: 'white' | 'pink' | 'brown',
    seconds = 5,
  ): AudioBuffer {
    const length = ctx.sampleRate * seconds;
    const buffer = ctx.createBuffer(2, length, ctx.sampleRate); // TRUE STEREO
    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch);
      if (type === 'white') {
        for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * 0.6;
      } else if (type === 'brown') {
        let last = 0;
        for (let i = 0; i < length; i++) {
          const w = Math.random() * 2 - 1;
          last = (last + 0.02 * w) / 1.02;
          data[i] = last * 3.1;
        }
      } else {
        let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
        for (let i = 0; i < length; i++) {
          const w = Math.random() * 2 - 1;
          b0 = 0.99886 * b0 + w * 0.0555179;
          b1 = 0.99332 * b1 + w * 0.0750759;
          b2 = 0.96900 * b2 + w * 0.1538520;
          b3 = 0.86650 * b3 + w * 0.3104856;
          b4 = 0.55000 * b4 + w * 0.5329522;
          b5 = -0.7616 * b5 - w * 0.0168980;
          data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11;
          b6 = w * 0.115926;
        }
      }
    }
    return buffer;
  }

  private playStereoNoise(
    ctx: AudioContext,
    type: 'white' | 'pink' | 'brown',
    filterType: BiquadFilterType,
    freq: number,
    q = 0.7,
    level = 0.6,
    reverbSend = 0,
  ) {
    const src = ctx.createBufferSource();
    src.buffer = this.createNoiseBuffer(ctx, type, 5);
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.value = freq;
    filter.Q.value = q;

    const out = ctx.createGain();
    out.gain.value = level;

    src.connect(filter);
    filter.connect(out);
    out.connect(this.masterGain!);

    if (reverbSend > 0 && this.reverbNode) {
      const send = ctx.createGain();
      send.gain.value = reverbSend;
      out.connect(send);
      send.connect(this.reverbNode);
      this.nodes.push(send);
    }

    src.start();
    this.nodes.push(src, filter, out);
    return { src, filter, out };
  }

  private addLfo(ctx: AudioContext, hz: number, depth: number, target: AudioParam) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = hz;
    g.gain.value = depth;
    osc.connect(g);
    g.connect(target);
    osc.start();
    this.nodes.push(osc, g);
  }

  /** Warm felt-piano tone: slightly detuned oscillators + gentle hammer thud + stereo pan + reverb */
  private triggerPianoNote(
    ctx: AudioContext,
    freq: number,
    duration = 3.8,
    velocity = 0.14,
    pan = 0,
  ) {
    if (!this.masterGain || !this.reverbNode) return;
    const now = ctx.currentTime;

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    osc1.type = 'triangle';
    osc2.type = 'sine';
    osc1.frequency.value = freq;
    osc2.frequency.value = freq * 1.0018; // subtle warm chorus detune

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(freq * 4.5, now);
    lp.frequency.exponentialRampToValueAtTime(Math.max(240, freq * 1.6), now + duration * 0.7);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(velocity, now + 0.025);
    env.gain.exponentialRampToValueAtTime(velocity * 0.35, now + 0.45);
    env.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    const panner = ctx.createStereoPanner();
    panner.pan.value = Math.max(-0.7, Math.min(0.7, pan));

    const send = ctx.createGain();
    send.gain.value = 0.75;

    osc1.connect(lp);
    osc2.connect(lp);
    lp.connect(env);
    env.connect(panner);
    panner.connect(this.masterGain);
    panner.connect(send);
    send.connect(this.reverbNode);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + duration + 0.1);
    osc2.stop(now + duration + 0.1);
  }

  /** Rich metallic/temple chime bell with inharmonic overtones routed through reverb */
  private triggerBell(ctx: AudioContext, baseFreq: number, peak = 0.075, pan = 0) {
    if (!this.masterGain || !this.reverbNode) return;
    const now = ctx.currentTime;
    const partials = [
      { ratio: 1.0, amp: 1.0, decay: 4.5 },
      { ratio: 2.01, amp: 0.38, decay: 3.0 },
      { ratio: 2.98, amp: 0.16, decay: 2.1 },
    ];
    const panner = ctx.createStereoPanner();
    panner.pan.value = pan;
    panner.connect(this.masterGain);
    panner.connect(this.reverbNode);

    for (const part of partials) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = baseFreq * part.ratio;
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(peak * part.amp, now + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, now + part.decay);
      osc.connect(g);
      g.connect(panner);
      osc.start(now);
      osc.stop(now + part.decay + 0.1);
    }
  }

  public getCurrent(): AmbientKind {
    return this.current;
  }

  public setVolume(vol: number) {
    const clamped = Math.max(0, Math.min(0.65, vol));
    if (this.fileAudio) {
      this.fileAudio.volume = Math.max(0, Math.min(1, clamped / 0.65));
    }
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(clamped, this.ctx.currentTime, 0.08);
    }
  }

  public stop() {
    for (const id of this.timers) window.clearInterval(id);
    this.timers = [];
    if (this.fileAudio) {
      try {
        this.fileAudio.pause();
        this.fileAudio.currentTime = 0;
      } catch {
        // ignore
      }
      this.fileAudio = null;
    }
    for (const node of this.nodes) {
      try {
        if ('stop' in node) (node as AudioScheduledSourceNode).stop();
        node.disconnect();
      } catch {
        // ignore
      }
    }
    this.nodes = [];
    this.current = 'off';
  }

  /** Play a custom looped MP3/OGG URL if configured in AUDIO_FILE_URLS. */
  public playFileUrl(kind: AmbientKind, url: string, volume = 0.25) {
    this.stop();
    if (typeof Audio === 'undefined') return;
    const audio = new Audio(url);
    audio.loop = true;
    audio.volume = Math.max(0, Math.min(1, volume / 0.65));
    void audio.play().catch(() => {
      // Autoplay blocked until next user gesture
    });
    this.fileAudio = audio;
    this.current = kind;
  }

  public play(kind: AmbientKind, volume = 0.25) {
    const mapAlias: Partial<Record<AmbientKind, AmbientKind>> = {
      ocean: 'waves',
      birds: 'nature',
      engine: 'brown',
      farm: 'meadow',
    };
    const resolved = mapAlias[kind] ?? kind;

    if (resolved === 'off') {
      this.stop();
      return;
    }
    if (this.current === resolved) {
      this.setVolume(volume);
      return;
    }
    const mappedUrl =
      AmbientAudioEngine.AUDIO_FILE_URLS[kind] ?? AmbientAudioEngine.AUDIO_FILE_URLS[resolved];
    if (mappedUrl) {
      this.playFileUrl(resolved, mappedUrl, volume);
      return;
    }
    this.stop();
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    this.setVolume(volume);

    switch (resolved) {
      case 'piano': {
        // Peaceful felt-piano ballad in Fmaj7 -> Dm9 -> Bbmaj7 -> C6
        const progression = [
          [174.61, 261.63, 329.63, 392.0, 440.0], // Fmaj9
          [146.83, 220.0, 261.63, 329.63, 392.0], // Dm9
          [116.54, 233.08, 293.66, 349.23, 440.0], // Bbmaj7
          [130.81, 196.0, 261.63, 329.63, 392.0], // C6
        ];
        let bar = 0;
        const playBar = () => {
          if (!this.ctx || this.current !== 'piano') return;
          const chord = progression[bar % progression.length];
          // Warm bass root + soft rolling right-hand notes
          this.triggerPianoNote(this.ctx, chord[0], 5.2, 0.13, -0.35);
          chord.slice(1).forEach((note, idx) => {
            window.setTimeout(() => {
              if (!this.ctx || this.current !== 'piano') return;
              this.triggerPianoNote(this.ctx, note, 3.6, 0.085 + (idx === 3 ? 0.02 : 0), -0.2 + idx * 0.2);
            }, 350 + idx * 620 + Math.random() * 140);
          });
          bar += 1;
        };
        playBar();
        this.timers.push(window.setInterval(playBar, 4600));
        break;
      }

      case 'lofi': {
        // Warm dusty vinyl bed + mellow Rhodes 7th chords + soft deep bass pulse
        this.playStereoNoise(ctx, 'pink', 'bandpass', 2400, 0.6, 0.04);
        const chords = [
          [196.0, 246.94, 293.66, 369.99], // Gmaj7
          [164.81, 196.0, 246.94, 293.66], // Em7
          [130.81, 196.0, 246.94, 329.63], // Cmaj7
          [146.83, 220.0, 261.63, 329.63], // D9sus
        ];
        let idx = 0;
        const loopChord = () => {
          if (!this.ctx || this.current !== 'lofi') return;
          const chord = chords[idx % chords.length];
          this.triggerPianoNote(this.ctx, chord[0] / 2, 3.8, 0.12, 0);
          chord.forEach((f, i) => {
            this.triggerPianoNote(this.ctx!, f, 3.6, 0.055, -0.35 + i * 0.22);
          });
          idx += 1;
        };
        loopChord();
        this.timers.push(window.setInterval(loopChord, 3800));
        break;
      }

      case 'rain': {
        // 3-layer realistic stereo rain (low roof + mid patter + airy shimmer)
        this.playStereoNoise(ctx, 'brown', 'lowpass', 320, 0.7, 0.55);
        this.playStereoNoise(ctx, 'pink', 'bandpass', 1100, 0.45, 0.65, 0.25);
        this.playStereoNoise(ctx, 'white', 'highpass', 3200, 0.4, 0.09);
        break;
      }

      case 'waves': {
        // Deep asynchronous ocean surf swelling left & right naturally
        const deep = this.playStereoNoise(ctx, 'brown', 'lowpass', 280, 0.55, 0.65);
        this.addLfo(ctx, 0.125, 0.42, deep.out.gain);
        this.addLfo(ctx, 0.125, 160, deep.filter.frequency);

        const foam = this.playStereoNoise(ctx, 'pink', 'bandpass', 950, 0.45, 0.26, 0.35);
        this.addLfo(ctx, 0.11, 0.22, foam.out.gain);
        this.addLfo(ctx, 0.14, 520, foam.filter.frequency);
        break;
      }

      case 'thunder': {
        this.playStereoNoise(ctx, 'brown', 'lowpass', 300, 0.65, 0.6);
        this.playStereoNoise(ctx, 'pink', 'bandpass', 1050, 0.5, 0.58, 0.3);
        const thunderId = window.setInterval(() => {
          if (!this.ctx || !this.masterGain || !this.reverbNode || this.current !== 'thunder') return;
          if (Math.random() > 0.38) return;
          const now = this.ctx.currentTime;
          const src = this.ctx.createBufferSource();
          src.buffer = this.createNoiseBuffer(this.ctx, 'brown', 5.5);
          const lp = this.ctx.createBiquadFilter();
          lp.type = 'lowpass';
          lp.frequency.setValueAtTime(160, now);
          lp.frequency.exponentialRampToValueAtTime(48, now + 4.8);
          const g = this.ctx.createGain();
          g.gain.setValueAtTime(0.0001, now);
          g.gain.linearRampToValueAtTime(0.45, now + 0.5);
          g.gain.exponentialRampToValueAtTime(0.0001, now + 5.2);
          src.connect(lp);
          lp.connect(g);
          g.connect(this.masterGain);
          g.connect(this.reverbNode);
          src.start(now);
          src.stop(now + 5.4);
        }, 5500);
        this.timers.push(thunderId);
        break;
      }

      case 'meadow': {
        // Gentle bubbling forest stream across stereo field
        const bed = this.playStereoNoise(ctx, 'pink', 'bandpass', 620, 0.7, 0.55, 0.2);
        this.addLfo(ctx, 0.24, 180, bed.filter.frequency);
        const trickle = this.playStereoNoise(ctx, 'white', 'bandpass', 1850, 1.4, 0.14, 0.35);
        this.addLfo(ctx, 0.41, 640, trickle.filter.frequency);
        this.addLfo(ctx, 0.33, 0.08, trickle.out.gain);
        break;
      }

      case 'nature': {
        // Swaying warm pine-forest breeze
        const wind1 = this.playStereoNoise(ctx, 'pink', 'bandpass', 420, 0.85, 0.62, 0.28);
        this.addLfo(ctx, 0.09, 175, wind1.filter.frequency);
        this.addLfo(ctx, 0.07, 0.25, wind1.out.gain);
        this.playStereoNoise(ctx, 'brown', 'lowpass', 190, 0.6, 0.32);
        break;
      }

      case 'alpine': {
        // Cozy fireplace: warm low roar + soft muffled wood crackles (zero harsh clicks)
        const roar = this.playStereoNoise(ctx, 'brown', 'lowpass', 240, 0.6, 0.68);
        this.addLfo(ctx, 0.22, 0.14, roar.out.gain);
        this.playStereoNoise(ctx, 'pink', 'bandpass', 640, 0.5, 0.2);

        const crackleId = window.setInterval(() => {
          if (!this.ctx || !this.masterGain || !this.reverbNode || this.current !== 'alpine') return;
          if (Math.random() > 0.55) return;
          const now = this.ctx.currentTime;
          const buf = this.ctx.createBuffer(1, 520, this.ctx.sampleRate);
          const d = buf.getChannelData(0);
          for (let i = 0; i < d.length; i++) {
            d[i] = (Math.random() * 2 - 1) * Math.exp(-i / 90);
          }
          const src = this.ctx.createBufferSource();
          src.buffer = buf;
          const bp = this.ctx.createBiquadFilter();
          bp.type = 'bandpass';
          bp.frequency.value = 1100 + Math.random() * 1200;
          bp.Q.value = 1.2;
          const g = this.ctx.createGain();
          g.gain.value = 0.08 + Math.random() * 0.09;
          const pan = this.ctx.createStereoPanner();
          pan.pan.value = Math.random() * 1.2 - 0.6;
          src.connect(bp);
          bp.connect(g);
          g.connect(pan);
          pan.connect(this.masterGain);
          pan.connect(this.reverbNode);
          src.start(now);
        }, 420);
        this.timers.push(crackleId);
        break;
      }

      case 'studio': {
        // Warm muffled rain heard from inside a cozy room
        this.playStereoNoise(ctx, 'brown', 'lowpass', 220, 0.7, 0.58);
        this.playStereoNoise(ctx, 'pink', 'bandpass', 720, 0.55, 0.42, 0.35);
        break;
      }

      case 'sakura': {
        // Serene temple bells + gentle singing-bowl shimmer
        const notes = [392.0, 440.0, 523.25, 587.33, 659.25, 783.99];
        const ring = () => {
          if (!this.ctx || this.current !== 'sakura') return;
          const freq = notes[Math.floor(Math.random() * notes.length)];
          this.triggerBell(this.ctx, freq, 0.065, Math.random() * 1.1 - 0.55);
        };
        this.playStereoNoise(ctx, 'pink', 'bandpass', 380, 0.8, 0.22);
        ring();
        this.timers.push(window.setInterval(ring, 3100));
        break;
      }

      case 'brown': {
        // Pure velvet low-frequency focus brown noise
        this.playStereoNoise(ctx, 'brown', 'lowpass', 310, 0.65, 0.92);
        break;
      }

      case 'hum': {
        // Lush Tibetan singing-bowl harmonic drone with gentle binaural warmth
        const freqs = [174.0, 174.8, 261.0, 348.0];
        const bowlGain = ctx.createGain();
        bowlGain.gain.value = 0.065;
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 540;
        bowlGain.connect(lp);
        lp.connect(this.masterGain);
        if (this.reverbNode) lp.connect(this.reverbNode);
        this.nodes.push(bowlGain, lp);

        for (const f of freqs) {
          const osc = ctx.createOscillator();
          osc.type = 'sine';
          osc.frequency.value = f;
          osc.connect(bowlGain);
          osc.start();
          this.nodes.push(osc);
        }
        break;
      }
    }

    this.current = resolved;
  }
}

export const ambientAudio = new AmbientAudioEngine();
