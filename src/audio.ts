// Voces (mp3 generados con Kokoro em_alex) + efectos sintetizados con Web Audio.

const AUDIO_BASE = './audio/';

let ctx: AudioContext | null = null;
let master: GainNode | null = null;

export function unlockAudio(): void {
  if (!ctx) {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') void ctx.resume();
}

// ───────────── VOZ ─────────────
let current: HTMLAudioElement | null = null;
let token = 0;
const cache = new Map<string, HTMLAudioElement>();
export const voiceState = { speaking: false };

function getAudio(key: string): HTMLAudioElement {
  let a = cache.get(key);
  if (!a) {
    a = new Audio(`${AUDIO_BASE}${key}.mp3`);
    a.preload = 'auto';
    cache.set(key, a);
  }
  return a;
}

export function preloadVoices(keys: string[]): void {
  keys.forEach(getAudio);
}

/** Dice una secuencia de clips; interrumpe lo que se estuviera diciendo. */
export function speak(keys: string[]): Promise<void> {
  const my = ++token;
  if (current) {
    current.pause();
    current = null;
  }
  return (async () => {
    for (const k of keys) {
      if (my !== token) return;
      const a = getAudio(k);
      try {
        a.currentTime = 0;
      } catch {
        /* sin metadata todavía */
      }
      current = a;
      voiceState.speaking = true;
      await new Promise<void>((res) => {
        const done = () => {
          a.removeEventListener('ended', done);
          a.removeEventListener('error', done);
          a.removeEventListener('pause', done);
          res();
        };
        a.addEventListener('ended', done);
        a.addEventListener('error', done);
        a.addEventListener('pause', done);
        a.play().catch(done);
      });
    }
    if (my === token) {
      voiceState.speaking = false;
      current = null;
    }
  })();
}

// ───────────── EFECTOS ─────────────
function tone(freq: number, start: number, dur: number, type: OscillatorType = 'sine', vol = 0.3, endFreq?: number): void {
  if (!ctx || !master) return;
  const t = ctx.currentTime + start;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (endFreq) o.frequency.exponentialRampToValueAtTime(endFreq, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + dur + 0.05);
}

function noise(start: number, dur: number, vol = 0.2, f0 = 800, f1 = 3000, type: BiquadFilterType = 'bandpass'): void {
  if (!ctx || !master) return;
  const t = ctx.currentTime + start;
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const f = ctx.createBiquadFilter();
  f.type = type;
  f.frequency.setValueAtTime(f0, t);
  f.frequency.exponentialRampToValueAtTime(f1, t + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(g).connect(master);
  src.start(t);
}

export const sfx = {
  coin() {
    const p = 1 + Math.random() * 0.08;
    tone(1900 * p, 0, 0.18, 'sine', 0.25);
    tone(2850 * p, 0.03, 0.22, 'sine', 0.18);
    tone(1200 * p, 0.06, 0.12, 'triangle', 0.1);
  },
  /** ¡clin-caja! */
  cash() {
    tone(1568, 0, 0.5, 'triangle', 0.3);
    tone(2093, 0, 0.6, 'sine', 0.2);
    tone(3136, 0.02, 0.4, 'sine', 0.12);
    noise(0.22, 0.18, 0.25, 400, 200, 'lowpass');
    tone(140, 0.22, 0.2, 'sine', 0.35, 70);
    [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.42 + i * 0.08, 0.25, 'triangle', 0.18));
  },
  giveBack() {
    for (let i = 0; i < 7; i++) {
      const p = 1500 + Math.random() * 1400;
      tone(p, i * 0.06, 0.12, 'sine', 0.15);
    }
  },
  click() {
    tone(900, 0, 0.06, 'square', 0.08, 600);
  },
  arrow() {
    tone(500, 0, 0.12, 'triangle', 0.2, 900);
  },
  error() {
    tone(330, 0, 0.18, 'square', 0.08);
    tone(247, 0.18, 0.3, 'square', 0.08);
  },
  whoosh() {
    noise(0, 0.45, 0.25, 300, 3000, 'bandpass');
  },
  pop() {
    tone(900, 0, 0.15, 'sine', 0.3, 300);
  },
  fanfare() {
    const seq = [523, 659, 784, 1047, 784, 1047];
    seq.forEach((f, i) => {
      tone(f, i * 0.13, 0.3, 'triangle', 0.22);
      tone(f / 2, i * 0.13, 0.3, 'sine', 0.12);
    });
    tone(1047, 0.8, 0.8, 'triangle', 0.22);
    tone(1319, 0.8, 0.8, 'sine', 0.15);
    tone(1568, 0.8, 0.8, 'sine', 0.12);
  },
  wrap() {
    noise(0, 0.25, 0.2, 2000, 6000, 'highpass');
    tone(400, 0.2, 0.2, 'sine', 0.2, 800);
    tone(600, 0.35, 0.25, 'sine', 0.2, 1200);
  },
  locked() {
    tone(180, 0, 0.08, 'square', 0.12);
    tone(160, 0.1, 0.12, 'square', 0.12);
  },
};
