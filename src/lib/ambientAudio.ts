// Pure Web Audio API offline ambient sound engine (zero external audio files needed)

export type AmbientKind = 'off' | 'brown' | 'rain' | 'hum';

class AmbientAudioEngine {
  private ctx: AudioContext | null = null;
  private gain: GainNode | null = null;
  private source: AudioNode | null = null;
  private secondary: AudioNode[] = [];
  private current: AmbientKind = 'off';

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return null;
    if (!this.ctx) {
      this.ctx = new Ctx();
      this.gain = this.ctx.createGain();
      this.gain.gain.value = 0.18;
      this.gain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public setVolume(vol: number) {
    if (this.gain && this.ctx) {
      this.gain.gain.setTargetAtTime(Math.max(0, Math.min(0.6, vol)), this.ctx.currentTime, 0.08);
    }
  }

  public stop() {
    try {
      if (this.source && 'stop' in this.source) {
        (this.source as AudioScheduledSourceNode).stop();
      }
      this.source?.disconnect();
    } catch {
      // ignore
    }
    for (const node of this.secondary) {
      try {
        if ('stop' in node) (node as AudioScheduledSourceNode).stop();
        node.disconnect();
      } catch {
        // ignore
      }
    }
    this.source = null;
    this.secondary = [];
    this.current = 'off';
  }

  public play(kind: AmbientKind, volume = 0.18) {
    if (kind === 'off') {
      this.stop();
      return;
    }
    if (this.current === kind) {
      this.setVolume(volume);
      return;
    }
    this.stop();
    const ctx = this.ensureContext();
    if (!ctx || !this.gain) return;
    this.setVolume(volume);

    if (kind === 'brown' || kind === 'rain') {
      const length = ctx.sampleRate * 3;
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      if (kind === 'brown') {
        let lastOut = 0;
        for (let i = 0; i < length; i++) {
          const white = Math.random() * 2 - 1;
          data[i] = (lastOut + 0.02 * white) / 1.02;
          lastOut = data[i];
          data[i] *= 2.8;
        }
      } else {
        for (let i = 0; i < length; i++) {
          data[i] = (Math.random() * 2 - 1) * 0.55;
        }
      }

      const bufSrc = ctx.createBufferSource();
      bufSrc.buffer = buffer;
      bufSrc.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = kind === 'brown' ? 'lowpass' : 'bandpass';
      filter.frequency.value = kind === 'brown' ? 420 : 1200;
      filter.Q.value = kind === 'brown' ? 0.7 : 0.6;

      bufSrc.connect(filter);
      filter.connect(this.gain);
      bufSrc.start();
      this.source = bufSrc;
      this.secondary = [filter];
    } else if (kind === 'hum') {
      // Soft warm drone (A2 + E3 sine oscillators)
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const localGain = ctx.createGain();
      osc1.type = 'sine';
      osc2.type = 'triangle';
      osc1.frequency.value = 110;
      osc2.frequency.value = 164.81;
      localGain.gain.value = 0.25;

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 340;

      osc1.connect(localGain);
      osc2.connect(localGain);
      localGain.connect(lp);
      lp.connect(this.gain);
      osc1.start();
      osc2.start();
      this.source = osc1;
      this.secondary = [osc2, localGain, lp];
    }

    this.current = kind;
  }
}

export const ambientAudio = new AmbientAudioEngine();
