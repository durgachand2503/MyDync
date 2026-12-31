// Studio-grade offline Web Audio ambient engine for all 19 MyDync themes.
// Features:
//  - 19 distinct seamless loops (one matched to every theme)
//  - True 1.0-second click-free equal-power crossfade between sounds
//  - Loop-edge crossfaded stereo noise buffers (zero seam clicks)
//  - Drop-in support for CC0 recorded .ogg/.mp3 files in public/sounds/
//  - Zero external unverified URLs, 100% offline-ready

export type AmbientKind =
  | 'off'
  | 'forest_stream_birds'
  | 'gentle_waves'
  | 'fireplace_wind'
  | 'focus_drone'
  | 'studio_rain'
  | 'garden_chimes'
  | 'fast_synthwave'
  | 'night_synthwave'
  | 'open_road_beat'
  | 'meadow_birds_bees'
  | 'rain_on_leaves'
  | 'bamboo_water'
  | 'acoustic_guitar'
  | 'purr_piano'
  | 'dusk_crickets'
  | 'country_morning'
  | 'ambient_pad'
  | 'cinematic_pulse'
  | 'rainy_city_thunder'
  // Legacy aliases so previously saved preferences stay valid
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
  | 'ocean';

export interface AmbientOption {
  id: AmbientKind;
  label: string;
  short: string;
  description: string;
}

export const AMBIENT_OPTIONS: AmbientOption[] = [
  { id: 'off', label: 'Silent', short: 'Off', description: 'No background sound' },
  { id: 'forest_stream_birds', label: 'Forest Stream & Birds', short: 'Stream', description: 'Flowing brook with soft birdsong' },
  { id: 'gentle_waves', label: 'Gentle Waves', short: 'Waves', description: 'Slow rolling coastal surf' },
  { id: 'fireplace_wind', label: 'Fireplace & Wind', short: 'Hearth', description: 'Crackling hearth and winter breeze' },
  { id: 'focus_drone', label: 'Low Focus Drone', short: 'Drone', description: 'Deep calm harmonic hum' },
  { id: 'studio_rain', label: 'Studio Window Rain', short: 'Window', description: 'Muffled indoor rain on glass' },
  { id: 'garden_chimes', label: 'Garden Breeze & Chimes', short: 'Chimes', description: 'Airy breeze with light chimes' },
  { id: 'fast_synthwave', label: 'Fast Synthwave', short: 'Fast Synth', description: 'Energetic retro arpeggio pulse' },
  { id: 'night_synthwave', label: 'Night-Drive Synthwave', short: 'Night Synth', description: 'Warm cruising analog chords' },
  { id: 'open_road_beat', label: 'Open-Road Wind & Beat', short: 'Road', description: 'Soft canyon wind with mellow beat' },
  { id: 'meadow_birds_bees', label: 'Meadow Birds & Bees', short: 'Meadow', description: 'Sunlit chirps and soft meadow hum' },
  { id: 'rain_on_leaves', label: 'Rain on Leaves', short: 'Leaves', description: 'Crisp rainfall over garden foliage' },
  { id: 'bamboo_water', label: 'Bamboo & Water Drips', short: 'Bamboo', description: 'Rustling stalks and echoing drops' },
  { id: 'acoustic_guitar', label: 'Warm Acoustic Guitar', short: 'Guitar', description: 'Gentle fingerpicked warm chords' },
  { id: 'purr_piano', label: 'Purring & Felt Piano', short: 'Purr', description: 'Soft purr beneath slow piano' },
  { id: 'dusk_crickets', label: 'Dusk Crickets', short: 'Crickets', description: 'Warm evening savanna chorus' },
  { id: 'country_morning', label: 'Countryside Morning', short: 'Morning', description: 'Open breeze and bright dawn birds' },
  { id: 'ambient_pad', label: 'Slow Ambient Pad', short: 'Pad', description: 'Expansive drifting cosmic chords' },
  { id: 'cinematic_pulse', label: 'Calm Cinematic Pulse', short: 'Pulse', description: 'Steady warm sub-pulse and fifths' },
  { id: 'rainy_city_thunder', label: 'Rainy City & Thunder', short: 'Storm', description: 'City rainfall with distant thunder' },
];

const LEGACY_AMBIENT_MAP: Partial<Record<AmbientKind, AmbientKind>> = {
  piano: 'purr_piano',
  lofi: 'night_synthwave',
  rain: 'studio_rain',
  waves: 'gentle_waves',
  ocean: 'gentle_waves',
  thunder: 'rainy_city_thunder',
  meadow: 'forest_stream_birds',
  nature: 'garden_chimes',
  birds: 'meadow_birds_bees',
  alpine: 'fireplace_wind',
  studio: 'studio_rain',
  sakura: 'garden_chimes',
  brown: 'focus_drone',
  engine: 'fast_synthwave',
  farm: 'country_morning',
  hum: 'ambient_pad',
};

export const AMBIENT_LABELS: Record<AmbientKind, string> = {
  off: 'Silent',
  forest_stream_birds: 'Forest Stream & Birds',
  gentle_waves: 'Gentle Waves',
  fireplace_wind: 'Fireplace & Wind',
  focus_drone: 'Low Focus Drone',
  studio_rain: 'Studio Window Rain',
  garden_chimes: 'Garden Breeze & Chimes',
  fast_synthwave: 'Fast Synthwave',
  night_synthwave: 'Night-Drive Synthwave',
  open_road_beat: 'Open-Road Wind & Beat',
  meadow_birds_bees: 'Meadow Birds & Bees',
  rain_on_leaves: 'Rain on Leaves',
  bamboo_water: 'Bamboo & Water Drips',
  acoustic_guitar: 'Warm Acoustic Guitar',
  purr_piano: 'Purring & Felt Piano',
  dusk_crickets: 'Dusk Crickets',
  country_morning: 'Countryside Morning',
  ambient_pad: 'Slow Ambient Pad',
  cinematic_pulse: 'Calm Cinematic Pulse',
  rainy_city_thunder: 'Rainy City & Thunder',
  // Legacy label compatibility
  piano: 'Purring & Felt Piano',
  lofi: 'Night-Drive Synthwave',
  rain: 'Studio Window Rain',
  waves: 'Gentle Waves',
  ocean: 'Gentle Waves',
  thunder: 'Rainy City & Thunder',
  meadow: 'Forest Stream & Birds',
  nature: 'Garden Breeze & Chimes',
  birds: 'Meadow Birds & Bees',
  alpine: 'Fireplace & Wind',
  studio: 'Studio Window Rain',
  sakura: 'Garden Breeze & Chimes',
  brown: 'Low Focus Drone',
  engine: 'Fast Synthwave',
  farm: 'Countryside Morning',
  hum: 'Slow Ambient Pad',
};

export function resolveAmbientKind(val: unknown): AmbientKind {
  if (typeof val !== 'string') return 'off';
  if (val in LEGACY_AMBIENT_MAP) {
    return LEGACY_AMBIENT_MAP[val as AmbientKind] ?? 'off';
  }
  return val in AMBIENT_LABELS ? (val as AmbientKind) : 'off';
}

export function isValidAmbientKind(val: unknown): val is AmbientKind {
  return typeof val === 'string' && val in AMBIENT_LABELS;
}

interface ActiveChannel {
  kind: AmbientKind;
  bus: GainNode;
  nodes: AudioNode[];
  timers: number[];
  fileAudio?: HTMLAudioElement;
  fadeTimer?: number;
}

const CROSSFADE_SEC = 1.0;

class AmbientAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private reverbNode: ConvolverNode | null = null;
  private active: ActiveChannel | null = null;
  private retiring: ActiveChannel[] = [];
  private targetVolume = 0.22;

  /**
   * Optional CC0 recorded loop overrides: drop seamless `.ogg`/`.mp3` files into
   * `public/sounds/` and map `<AmbientKind>: '/sounds/<file>.ogg'` here.
   * See `public/sounds/README.md` for filenames and recommended CC0 sources.
   */
  public static readonly AUDIO_FILE_URLS: Partial<Record<AmbientKind, string>> = {};

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    // Avoid Chromium autoplay warnings before the first user gesture on page load
    const ua = (navigator as unknown as { userActivation?: { hasBeenActive: boolean } }).userActivation;
    if (!this.ctx && ua && !ua.hasBeenActive) return null;
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return null;

    if (!this.ctx) {
      this.ctx = new Ctx();
      const compressor = this.ctx.createDynamicsCompressor();
      compressor.threshold.value = -16;
      compressor.knee.value = 18;
      compressor.ratio.value = 3;
      compressor.connect(this.ctx.destination);

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.targetVolume;
      this.masterGain.connect(compressor);

      // Warm stereo algorithmic hall reverb (2.8s tail)
      this.reverbNode = this.ctx.createConvolver();
      this.reverbNode.buffer = this.createImpulseResponse(this.ctx, 2.8, 2.4);
      const reverbFilter = this.ctx.createBiquadFilter();
      reverbFilter.type = 'lowpass';
      reverbFilter.frequency.value = 2600;
      const reverbWet = this.ctx.createGain();
      reverbWet.gain.value = 0.5;
      this.reverbNode.connect(reverbFilter);
      reverbFilter.connect(reverbWet);
      reverbWet.connect(this.masterGain);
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
        last = last * 0.4 + (Math.random() * 2 - 1) * 0.6;
        data[i] = last * env * 0.5;
      }
    }
    return impulse;
  }

  /** Click-free stereo noise buffer with equal-power loop seam crossfade */
  private createSeamlessNoiseBuffer(
    ctx: AudioContext,
    type: 'white' | 'pink' | 'brown',
    seconds = 6,
  ): AudioBuffer {
    const rate = ctx.sampleRate;
    const length = rate * seconds;
    const fadeSamples = Math.min(Math.floor(rate * 0.25), Math.floor(length * 0.1));
    const buffer = ctx.createBuffer(2, length, rate);

    for (let ch = 0; ch < 2; ch++) {
      const raw = new Float32Array(length + fadeSamples);
      if (type === 'white') {
        for (let i = 0; i < raw.length; i++) raw[i] = (Math.random() * 2 - 1) * 0.6;
      } else if (type === 'brown') {
        let last = 0;
        for (let i = 0; i < raw.length; i++) {
          last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02;
          raw[i] = last * 3.1;
        }
      } else {
        let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
        for (let i = 0; i < raw.length; i++) {
          const w = Math.random() * 2 - 1;
          b0 = 0.99886 * b0 + w * 0.0555179;
          b1 = 0.99332 * b1 + w * 0.0750759;
          b2 = 0.96900 * b2 + w * 0.1538520;
          b3 = 0.86650 * b3 + w * 0.3104856;
          b4 = 0.55000 * b4 + w * 0.5329522;
          b5 = -0.7616 * b5 - w * 0.0168980;
          raw[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11;
          b6 = w * 0.115926;
        }
      }

      const out = buffer.getChannelData(ch);
      for (let i = 0; i < length; i++) out[i] = raw[i];
      // Equal-power overlap tail -> head so looping is completely click-free
      for (let i = 0; i < fadeSamples; i++) {
        const t = i / fadeSamples;
        out[i] = out[i] * Math.sin(t * Math.PI * 0.5) + raw[length + i] * Math.cos(t * Math.PI * 0.5);
      }
    }
    return buffer;
  }

  private playNoise(
    ctx: AudioContext,
    channel: ActiveChannel,
    type: 'white' | 'pink' | 'brown',
    filterType: BiquadFilterType,
    freq: number,
    q = 0.7,
    level = 0.5,
    reverbSend = 0,
  ) {
    const src = ctx.createBufferSource();
    src.buffer = this.createSeamlessNoiseBuffer(ctx, type, 6);
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.value = freq;
    filter.Q.value = q;

    const out = ctx.createGain();
    out.gain.value = level;

    src.connect(filter);
    filter.connect(out);
    out.connect(channel.bus);

    if (reverbSend > 0 && this.reverbNode) {
      const send = ctx.createGain();
      send.gain.value = reverbSend;
      out.connect(send);
      send.connect(this.reverbNode);
      channel.nodes.push(send);
    }

    src.start();
    channel.nodes.push(src, filter, out);
    return { src, filter, out };
  }

  private addLfo(ctx: AudioContext, channel: ActiveChannel, hz: number, depth: number, target: AudioParam) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = hz;
    g.gain.value = depth;
    osc.connect(g);
    g.connect(target);
    osc.start();
    channel.nodes.push(osc, g);
  }

  private triggerTone(
    ctx: AudioContext,
    channel: ActiveChannel,
    freq: number,
    duration: number,
    peak: number,
    wave: OscillatorType = 'triangle',
    pan = 0,
    attack = 0.025,
    reverbSend = 0.6,
    lpMult = 4.2,
  ) {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = wave;
    osc.frequency.value = freq;

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(Math.max(180, freq * lpMult), now);
    lp.frequency.exponentialRampToValueAtTime(Math.max(160, freq * 1.4), now + duration * 0.8);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(peak, now + attack);
    env.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    const panner = ctx.createStereoPanner();
    panner.pan.value = Math.max(-0.85, Math.min(0.85, pan));

    osc.connect(lp);
    lp.connect(env);
    env.connect(panner);
    panner.connect(channel.bus);
    if (reverbSend > 0 && this.reverbNode) {
      const send = ctx.createGain();
      send.gain.value = reverbSend;
      panner.connect(send);
      send.connect(this.reverbNode);
    }

    osc.start(now);
    osc.stop(now + duration + 0.08);
  }

  private triggerBirdChirp(ctx: AudioContext, channel: ActiveChannel, base = 2400) {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    const pan = ctx.createStereoPanner();
    pan.pan.value = Math.random() * 1.4 - 0.7;
    osc.type = 'sine';
    const f1 = base + Math.random() * 900;
    osc.frequency.setValueAtTime(f1, now);
    osc.frequency.exponentialRampToValueAtTime(f1 * 1.32, now + 0.075);
    osc.frequency.exponentialRampToValueAtTime(f1 * 0.96, now + 0.16);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.042, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
    osc.connect(g);
    g.connect(pan);
    pan.connect(channel.bus);
    if (this.reverbNode) pan.connect(this.reverbNode);
    osc.start(now);
    osc.stop(now + 0.22);
  }

  private triggerSoftKick(ctx: AudioContext, channel: ActiveChannel, peak = 0.22) {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(120, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.14);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(peak, now + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
    osc.connect(g);
    g.connect(channel.bus);
    osc.start(now);
    osc.stop(now + 0.26);
  }

  private triggerBell(ctx: AudioContext, channel: ActiveChannel, baseFreq: number, peak = 0.06, pan = 0) {
    const partials = [
      { ratio: 1, amp: 1, decay: 4.0 },
      { ratio: 2.01, amp: 0.32, decay: 2.6 },
      { ratio: 2.99, amp: 0.14, decay: 1.8 },
    ];
    for (const part of partials) {
      this.triggerTone(ctx, channel, baseFreq * part.ratio, part.decay, peak * part.amp, 'sine', pan, 0.012, 0.72, 6);
    }
  }

  private teardownChannel(ch: ActiveChannel) {
    if (ch.fadeTimer) window.clearTimeout(ch.fadeTimer);
    for (const id of ch.timers) window.clearInterval(id);
    ch.timers = [];
    if (ch.fileAudio) {
      try {
        ch.fileAudio.pause();
        ch.fileAudio.currentTime = 0;
      } catch {
        // ignore
      }
    }
    for (const node of ch.nodes) {
      try {
        if ('stop' in node) (node as AudioScheduledSourceNode).stop();
        node.disconnect();
      } catch {
        // ignore
      }
    }
    ch.nodes = [];
    try {
      ch.bus.disconnect();
    } catch {
      // ignore
    }
    this.retiring = this.retiring.filter((r) => r !== ch);
  }

  private retireActive(immediate = false) {
    if (!this.active) return;
    const ch = this.active;
    this.active = null;
    if (immediate || !this.ctx) {
      this.teardownChannel(ch);
      return;
    }
    this.retiring.push(ch);
    const now = this.ctx.currentTime;
    try {
      ch.bus.gain.cancelScheduledValues(now);
      ch.bus.gain.setValueAtTime(Math.max(0.0001, ch.bus.gain.value), now);
      ch.bus.gain.linearRampToValueAtTime(0.0001, now + CROSSFADE_SEC);
    } catch {
      // ignore
    }
    if (ch.fileAudio) {
      const startVol = ch.fileAudio.volume;
      const startMs = Date.now();
      const step = () => {
        const elapsed = (Date.now() - startMs) / (CROSSFADE_SEC * 1000);
        if (!ch.fileAudio || elapsed >= 1) return;
        ch.fileAudio.volume = Math.max(0, startVol * (1 - elapsed));
        window.requestAnimationFrame(step);
      };
      window.requestAnimationFrame(step);
    }
    ch.fadeTimer = window.setTimeout(() => this.teardownChannel(ch), CROSSFADE_SEC * 1000 + 80);
  }

  public getCurrent(): AmbientKind {
    return this.active?.kind ?? 'off';
  }

  public setVolume(vol: number) {
    this.targetVolume = Math.max(0, Math.min(0.65, vol));
    if (this.active?.fileAudio) {
      this.active.fileAudio.volume = Math.max(0, Math.min(1, this.targetVolume / 0.65));
    }
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.targetVolume, this.ctx.currentTime, 0.08);
    }
  }

  public stop(immediate = false) {
    this.retireActive(immediate);
    if (immediate) {
      for (const ch of [...this.retiring]) this.teardownChannel(ch);
    }
  }

  public play(kind: AmbientKind, volume = 0.22) {
    const resolved = resolveAmbientKind(kind);
    this.targetVolume = Math.max(0, Math.min(0.65, volume));

    if (resolved === 'off') {
      this.retireActive();
      return;
    }
    if (this.active?.kind === resolved) {
      this.setVolume(volume);
      return;
    }

    // Fade out current sound smoothly over 1.0s
    this.retireActive(false);

    // Optional recorded CC0 file URL hook
    const mappedUrl =
      AmbientAudioEngine.AUDIO_FILE_URLS[kind] ?? AmbientAudioEngine.AUDIO_FILE_URLS[resolved];
    if (mappedUrl && typeof Audio !== 'undefined') {
      const ctx = this.ensureContext();
      const bus = ctx ? ctx.createGain() : ({} as GainNode);
      const audio = new Audio(mappedUrl);
      audio.loop = true;
      audio.volume = 0;
      const ch: ActiveChannel = { kind: resolved, bus, nodes: [], timers: [], fileAudio: audio };
      this.active = ch;
      void audio.play().then(() => {
        const startMs = Date.now();
        const targetV = Math.max(0, Math.min(1, this.targetVolume / 0.65));
        const fadeIn = () => {
          if (this.active !== ch || !ch.fileAudio) return;
          const p = Math.min(1, (Date.now() - startMs) / (CROSSFADE_SEC * 1000));
          ch.fileAudio.volume = targetV * p;
          if (p < 1) window.requestAnimationFrame(fadeIn);
        };
        window.requestAnimationFrame(fadeIn);
      }).catch(() => {});
      return;
    }

    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    this.setVolume(volume);

    const bus = ctx.createGain();
    const now = ctx.currentTime;
    bus.gain.setValueAtTime(0.0001, now);
    bus.gain.linearRampToValueAtTime(1.0, now + CROSSFADE_SEC);
    bus.connect(this.masterGain);

    const ch: ActiveChannel = { kind: resolved, bus, nodes: [], timers: [] };
    this.active = ch;

    switch (resolved) {
      case 'forest_stream_birds': {
        const bed = this.playNoise(ctx, ch, 'pink', 'bandpass', 640, 0.75, 0.48, 0.25);
        this.addLfo(ctx, ch, 0.22, 180, bed.filter.frequency);
        const trickle = this.playNoise(ctx, ch, 'white', 'bandpass', 1850, 1.5, 0.12, 0.35);
        this.addLfo(ctx, ch, 0.37, 520, trickle.filter.frequency);
        ch.timers.push(window.setInterval(() => {
          if (this.active !== ch || Math.random() > 0.55) return;
          this.triggerBirdChirp(ctx, ch, 2300);
          window.setTimeout(() => {
            if (this.active === ch && Math.random() > 0.45) this.triggerBirdChirp(ctx, ch, 2650);
          }, 190);
        }, 2900));
        break;
      }

      case 'gentle_waves': {
        const deep = this.playNoise(ctx, ch, 'brown', 'lowpass', 260, 0.55, 0.62);
        this.addLfo(ctx, ch, 0.12, 0.4, deep.out.gain);
        this.addLfo(ctx, ch, 0.12, 140, deep.filter.frequency);
        const foam = this.playNoise(ctx, ch, 'pink', 'bandpass', 920, 0.48, 0.22, 0.32);
        this.addLfo(ctx, ch, 0.11, 0.2, foam.out.gain);
        break;
      }

      case 'fireplace_wind': {
        const roar = this.playNoise(ctx, ch, 'brown', 'lowpass', 230, 0.6, 0.62);
        this.addLfo(ctx, ch, 0.2, 0.12, roar.out.gain);
        const wind = this.playNoise(ctx, ch, 'pink', 'bandpass', 520, 1.8, 0.22, 0.25);
        this.addLfo(ctx, ch, 0.11, 210, wind.filter.frequency);
        ch.timers.push(window.setInterval(() => {
          if (this.active !== ch || Math.random() > 0.55) return;
          const buf = ctx.createBuffer(1, 480, ctx.sampleRate);
          const d = buf.getChannelData(0);
          for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / 85);
          const src = ctx.createBufferSource();
          src.buffer = buf;
          const bp = ctx.createBiquadFilter();
          bp.type = 'bandpass';
          bp.frequency.value = 1150 + Math.random() * 1100;
          const g = ctx.createGain();
          g.gain.value = 0.08 + Math.random() * 0.08;
          src.connect(bp);
          bp.connect(g);
          g.connect(ch.bus);
          src.start();
        }, 430));
        break;
      }

      case 'focus_drone': {
        this.playNoise(ctx, ch, 'brown', 'lowpass', 260, 0.65, 0.52);
        const g = ctx.createGain();
        g.gain.value = 0.055;
        g.connect(ch.bus);
        ch.nodes.push(g);
        for (const f of [98, 98.4, 147, 196]) {
          const osc = ctx.createOscillator();
          osc.type = 'sine';
          osc.frequency.value = f;
          osc.connect(g);
          osc.start();
          ch.nodes.push(osc);
        }
        break;
      }

      case 'studio_rain': {
        this.playNoise(ctx, ch, 'brown', 'lowpass', 240, 0.7, 0.56);
        this.playNoise(ctx, ch, 'pink', 'bandpass', 740, 0.52, 0.42, 0.3);
        break;
      }

      case 'garden_chimes': {
        const breeze = this.playNoise(ctx, ch, 'pink', 'bandpass', 410, 0.85, 0.32, 0.25);
        this.addLfo(ctx, ch, 0.09, 140, breeze.filter.frequency);
        const scale = [392, 440, 523.25, 587.33, 659.25, 783.99];
        const ring = () => {
          if (this.active !== ch) return;
          this.triggerBell(ctx, ch, scale[Math.floor(Math.random() * scale.length)], 0.055, Math.random() * 1.1 - 0.55);
        };
        ring();
        ch.timers.push(window.setInterval(ring, 2900));
        break;
      }

      case 'fast_synthwave': {
        // 126 BPM warm analog bass arpeggio + soft kick + shimmering fifths
        const stepMs = Math.round(60000 / 126 / 2);
        const arp = [110, 164.81, 220, 164.81, 130.81, 196, 261.63, 196, 98, 146.83, 196, 146.83, 110, 164.81, 220, 261.63];
        let step = 0;
        const tick = () => {
          if (this.active !== ch) return;
          this.triggerTone(ctx, ch, arp[step % arp.length], 0.26, 0.085, 'sawtooth', (step % 2 === 0 ? -0.25 : 0.25), 0.01, 0.25, 3.2);
          if (step % 2 === 0) this.triggerSoftKick(ctx, ch, 0.16);
          if (step % 8 === 0) this.triggerTone(ctx, ch, arp[step % arp.length] * 2, 1.8, 0.045, 'triangle', 0, 0.18, 0.65, 2.5);
          step += 1;
        };
        tick();
        ch.timers.push(window.setInterval(tick, stepMs));
        break;
      }

      case 'night_synthwave': {
        // 96 BPM lush nocturnal analog pad & bassline
        const chords = [
          [110, 220, 261.63, 329.63],
          [87.31, 174.61, 220, 261.63],
          [130.81, 261.63, 329.63, 392],
          [98, 196, 246.94, 293.66],
        ];
        let bar = 0;
        const playBar = () => {
          if (this.active !== ch) return;
          const c = chords[bar % chords.length];
          this.triggerTone(ctx, ch, c[0], 2.5, 0.1, 'sawtooth', 0, 0.12, 0.35, 2.4);
          c.slice(1).forEach((f, i) => {
            this.triggerTone(ctx, ch, f, 2.8, 0.04, 'triangle', -0.4 + i * 0.4, 0.22, 0.65, 3.0);
          });
          bar += 1;
        };
        playBar();
        ch.timers.push(window.setInterval(playBar, 2500));
        break;
      }

      case 'open_road_beat': {
        const road = this.playNoise(ctx, ch, 'pink', 'bandpass', 460, 0.9, 0.32);
        this.addLfo(ctx, ch, 0.14, 150, road.filter.frequency);
        let beat = 0;
        ch.timers.push(window.setInterval(() => {
          if (this.active !== ch) return;
          if (beat % 2 === 0) this.triggerSoftKick(ctx, ch, 0.15);
          if (beat % 4 === 2) {
            this.triggerTone(ctx, ch, 196, 0.7, 0.05, 'triangle', -0.2, 0.03, 0.4, 3);
            this.triggerTone(ctx, ch, 293.66, 0.7, 0.04, 'sine', 0.25, 0.03, 0.45, 3);
          }
          beat += 1;
        }, 340));
        break;
      }

      case 'meadow_birds_bees': {
        const breeze = this.playNoise(ctx, ch, 'pink', 'bandpass', 520, 0.75, 0.24, 0.2);
        this.addLfo(ctx, ch, 0.12, 120, breeze.filter.frequency);
        // Gentle buzzing bee drone drifting stereo
        const beeOsc = ctx.createOscillator();
        const beeLp = ctx.createBiquadFilter();
        const beeGain = ctx.createGain();
        const beePan = ctx.createStereoPanner();
        beeOsc.type = 'sawtooth';
        beeOsc.frequency.value = 148;
        beeLp.type = 'bandpass';
        beeLp.frequency.value = 420;
        beeLp.Q.value = 2;
        beeGain.gain.value = 0.014;
        this.addLfo(ctx, ch, 0.18, 0.65, beePan.pan);
        this.addLfo(ctx, ch, 0.25, 0.009, beeGain.gain);
        beeOsc.connect(beeLp);
        beeLp.connect(beeGain);
        beeGain.connect(beePan);
        beePan.connect(ch.bus);
        beeOsc.start();
        ch.nodes.push(beeOsc, beeLp, beeGain, beePan);
        ch.timers.push(window.setInterval(() => {
          if (this.active !== ch || Math.random() > 0.6) return;
          this.triggerBirdChirp(ctx, ch, 2500);
        }, 2600));
        break;
      }

      case 'rain_on_leaves': {
        this.playNoise(ctx, ch, 'brown', 'lowpass', 260, 0.65, 0.42);
        this.playNoise(ctx, ch, 'pink', 'bandpass', 1450, 0.55, 0.48, 0.25);
        this.playNoise(ctx, ch, 'white', 'highpass', 3600, 0.45, 0.08);
        break;
      }

      case 'bamboo_water': {
        const rustle = this.playNoise(ctx, ch, 'pink', 'bandpass', 1200, 0.9, 0.18, 0.2);
        this.addLfo(ctx, ch, 0.18, 380, rustle.filter.frequency);
        ch.timers.push(window.setInterval(() => {
          if (this.active !== ch || Math.random() > 0.55) return;
          const now = ctx.currentTime;
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          const pan = ctx.createStereoPanner();
          pan.pan.value = Math.random() * 1.2 - 0.6;
          const base = 680 + Math.random() * 480;
          osc.type = 'sine';
          osc.frequency.setValueAtTime(base, now);
          osc.frequency.exponentialRampToValueAtTime(base * 1.55, now + 0.06);
          g.gain.setValueAtTime(0.0001, now);
          g.gain.linearRampToValueAtTime(0.065, now + 0.008);
          g.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
          osc.connect(g);
          g.connect(pan);
          pan.connect(ch.bus);
          if (this.reverbNode) pan.connect(this.reverbNode);
          osc.start(now);
          osc.stop(now + 0.25);
        }, 1450));
        break;
      }

      case 'acoustic_guitar': {
        const chords = [
          [196, 246.94, 293.66, 392], // G
          [146.83, 220, 293.66, 369.99], // D
          [164.81, 246.94, 329.63, 392], // Em
          [130.81, 196, 261.63, 329.63], // C
        ];
        let idx = 0;
        const strum = () => {
          if (this.active !== ch) return;
          const chord = chords[idx % chords.length];
          chord.forEach((freq, i) => {
            window.setTimeout(() => {
              if (this.active !== ch) return;
              this.triggerTone(ctx, ch, freq, 2.2, 0.075, 'triangle', -0.25 + i * 0.16, 0.012, 0.55, 5.2);
            }, i * 180);
          });
          idx += 1;
        };
        strum();
        ch.timers.push(window.setInterval(strum, 3200));
        break;
      }

      case 'purr_piano': {
        // Gentle purr breath (low-frequency modulated soft rumble)
        const purr = this.playNoise(ctx, ch, 'brown', 'lowpass', 95, 1.4, 0.42);
        this.addLfo(ctx, ch, 24, 0.16, purr.out.gain);
        this.addLfo(ctx, ch, 0.28, 0.18, purr.out.gain);
        // Slow warm felt piano chords
        const prog = [
          [174.61, 261.63, 329.63, 392],
          [146.83, 220, 261.63, 329.63],
          [116.54, 233.08, 293.66, 349.23],
          [130.81, 196, 261.63, 329.63],
        ];
        let bar = 0;
        const playBar = () => {
          if (this.active !== ch) return;
          const chord = prog[bar % prog.length];
          chord.forEach((f, i) => {
            window.setTimeout(() => {
              if (this.active !== ch) return;
              this.triggerTone(ctx, ch, f, 3.8, i === 0 ? 0.08 : 0.055, 'sine', -0.25 + i * 0.18, 0.03, 0.72, 3.5);
            }, i * 480);
          });
          bar += 1;
        };
        playBar();
        ch.timers.push(window.setInterval(playBar, 4600));
        break;
      }

      case 'dusk_crickets': {
        this.playNoise(ctx, ch, 'pink', 'bandpass', 360, 0.7, 0.16);
        const chirp = () => {
          if (this.active !== ch) return;
          const base = 3600 + Math.random() * 500;
          const pan = Math.random() * 1.4 - 0.7;
          [0, 75, 150].forEach((delay) => {
            window.setTimeout(() => {
              if (this.active !== ch) return;
              this.triggerTone(ctx, ch, base, 0.05, 0.022, 'sine', pan, 0.008, 0.3, 2);
            }, delay);
          });
        };
        chirp();
        ch.timers.push(window.setInterval(chirp, 1100));
        break;
      }

      case 'country_morning': {
        const breeze = this.playNoise(ctx, ch, 'pink', 'bandpass', 480, 0.8, 0.24, 0.2);
        this.addLfo(ctx, ch, 0.09, 120, breeze.filter.frequency);
        ch.timers.push(window.setInterval(() => {
          if (this.active !== ch || Math.random() > 0.6) return;
          this.triggerBirdChirp(ctx, ch, 2100);
          if (Math.random() > 0.6) {
            window.setTimeout(() => {
              if (this.active === ch) this.triggerBirdChirp(ctx, ch, 1750);
            }, 340);
          }
        }, 2800));
        break;
      }

      case 'ambient_pad': {
        const chords = [
          [110, 164.81, 220, 329.63],
          [98, 146.83, 196, 293.66],
          [87.31, 130.81, 174.61, 261.63],
        ];
        let bar = 0;
        const swell = () => {
          if (this.active !== ch) return;
          const c = chords[bar % chords.length];
          c.forEach((f, i) => {
            this.triggerTone(ctx, ch, f, 6.2, 0.042, 'sine', -0.45 + i * 0.3, 1.4, 0.85, 2.2);
          });
          bar += 1;
        };
        swell();
        ch.timers.push(window.setInterval(swell, 5600));
        break;
      }

      case 'cinematic_pulse': {
        let step = 0;
        ch.timers.push(window.setInterval(() => {
          if (this.active !== ch) return;
          if (step % 2 === 0) this.triggerTone(ctx, ch, 73.42, 0.85, 0.14, 'triangle', 0, 0.04, 0.45, 2.5);
          if (step % 8 === 0) {
            this.triggerTone(ctx, ch, 146.83, 3.8, 0.055, 'sawtooth', -0.35, 0.4, 0.72, 2.2);
            this.triggerTone(ctx, ch, 220, 3.8, 0.05, 'sawtooth', 0.35, 0.4, 0.72, 2.2);
          }
          step += 1;
        }, 560));
        break;
      }

      case 'rainy_city_thunder': {
        this.playNoise(ctx, ch, 'brown', 'lowpass', 300, 0.65, 0.56);
        this.playNoise(ctx, ch, 'pink', 'bandpass', 1050, 0.5, 0.52, 0.28);
        ch.timers.push(window.setInterval(() => {
          if (this.active !== ch || Math.random() > 0.36) return;
          const now = ctx.currentTime;
          const src = ctx.createBufferSource();
          src.buffer = this.createSeamlessNoiseBuffer(ctx, 'brown', 5);
          const lp = ctx.createBiquadFilter();
          lp.type = 'lowpass';
          lp.frequency.setValueAtTime(155, now);
          lp.frequency.exponentialRampToValueAtTime(46, now + 4.4);
          const g = ctx.createGain();
          g.gain.setValueAtTime(0.0001, now);
          g.gain.linearRampToValueAtTime(0.42, now + 0.45);
          g.gain.exponentialRampToValueAtTime(0.0001, now + 4.8);
          src.connect(lp);
          lp.connect(g);
          g.connect(ch.bus);
          if (this.reverbNode) g.connect(this.reverbNode);
          src.start(now);
          src.stop(now + 4.9);
        }, 5600));
        break;
      }
    }
  }
}

export const ambientAudio = new AmbientAudioEngine();
