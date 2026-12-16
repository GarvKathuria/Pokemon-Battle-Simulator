/**
 * Small Web Audio synth: instruments + shared reverb/delay sends.
 * Every instrument schedules one note at an exact AudioContext time.
 */

export type InstrumentName =
  | "pad"
  | "keys"
  | "bell"
  | "pluck"
  | "marimba"
  | "lead"
  | "brass"
  | "bass"
  | "subbass"
  | "kick"
  | "snare"
  | "hat"
  | "shaker"
  | "rim"
  | "tom";

export interface Sends {
  reverb: AudioNode;
  delay: AudioNode;
}

export const midiToFreq = (m: number): number => 440 * 2 ** ((m - 69) / 12);

const NOTE_INDEX: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** "C4" → 60, "F#3" → 54, "Bb2" → 46 */
export function noteToMidi(name: string): number {
  const m = /^([A-G])(#|b)?(-?\d)$/.exec(name);
  if (!m) throw new Error(`Bad note: ${name}`);
  const acc = m[2] === "#" ? 1 : m[2] === "b" ? -1 : 0;
  return 12 * (Number(m[3]) + 1) + NOTE_INDEX[m[1]] + acc;
}

let noiseBuf: AudioBuffer | null = null;
function noise(ctx: BaseAudioContext): AudioBuffer {
  if (noiseBuf && noiseBuf.sampleRate === ctx.sampleRate) return noiseBuf;
  const b = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return (noiseBuf = b);
}

/** Generated stereo impulse response — a soft hall reverb without loading any file. */
export function makeReverb(ctx: BaseAudioContext, seconds = 2.4, decay = 3): ConvolverNode {
  const len = Math.floor(ctx.sampleRate * seconds);
  const ir = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = ir.getChannelData(ch);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** decay;
  }
  const conv = ctx.createConvolver();
  conv.buffer = ir;
  return conv;
}

// ── helpers ────────────────────────────────────────────────────────────
function env(
  ctx: BaseAudioContext,
  t: number,
  peak: number,
  a: number,
  d: number,
  sustain = 0,
  rel = 0.05,
): GainNode {
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(peak, t + a);
  if (sustain > 0) {
    g.gain.setTargetAtTime(peak * sustain, t + a, d / 3);
    g.gain.setTargetAtTime(0.0001, t + a + d, rel / 3);
  } else {
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
  }
  return g;
}

function osc(ctx: BaseAudioContext, type: OscillatorType, f: number, t: number, stop: number, detune = 0) {
  const o = ctx.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  o.detune.value = detune;
  o.start(t);
  o.stop(stop);
  return o;
}

function send(ctx: BaseAudioContext, from: AudioNode, to: AudioNode, amount: number) {
  if (amount <= 0) return;
  const g = ctx.createGain();
  g.gain.value = amount;
  from.connect(g);
  g.connect(to);
}

function route(ctx: BaseAudioContext, node: AudioNode, out: AudioNode, fx: Sends, rev: number, dly: number) {
  node.connect(out);
  send(ctx, node, fx.reverb, rev);
  send(ctx, node, fx.delay, dly);
}

// ── instruments ────────────────────────────────────────────────────────
type Play = (
  ctx: BaseAudioContext,
  out: AudioNode,
  fx: Sends,
  f: number,
  t: number,
  dur: number,
  v: number,
) => void;

const INSTRUMENTS: Record<InstrumentName, Play> = {
  /** Warm detuned pad with slow attack — the "soothing" backbone. */
  pad(ctx, out, fx, f, t, dur, v) {
    const end = t + dur + 1.2;
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 1100;
    const g = env(ctx, t, 0.07 * v, Math.min(0.6, dur * 0.4), dur, 0.85, 1.0);
    for (const det of [-7, 7]) osc(ctx, "sawtooth", f, t, end, det).connect(lp);
    osc(ctx, "triangle", f / 2, t, end).connect(lp);
    lp.connect(g);
    route(ctx, g, out, fx, 0.55, 0);
  },
  /** Soft electric-piano-like keys. */
  keys(ctx, out, fx, f, t, dur, v) {
    const end = t + dur + 1.5;
    const g = env(ctx, t, 0.12 * v, 0.008, Math.max(0.6, dur * 1.4));
    osc(ctx, "sine", f, t, end).connect(g);
    const h = ctx.createGain();
    h.gain.value = 0.18;
    osc(ctx, "sine", f * 2, t, end).connect(h);
    h.connect(g);
    route(ctx, g, out, fx, 0.4, 0.18);
  },
  /** Music-box / bell tone. */
  bell(ctx, out, fx, f, t, _dur, v) {
    const end = t + 2.2;
    const g = env(ctx, t, 0.1 * v, 0.004, 1.8);
    osc(ctx, "sine", f, t, end).connect(g);
    const h = ctx.createGain();
    h.gain.value = 0.25;
    osc(ctx, "sine", f * 3.01, t, end).connect(h);
    h.connect(g);
    route(ctx, g, out, fx, 0.6, 0.25);
  },
  pluck(ctx, out, fx, f, t, _dur, v) {
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.setValueAtTime(4000, t);
    lp.frequency.exponentialRampToValueAtTime(600, t + 0.25);
    const g = env(ctx, t, 0.11 * v, 0.003, 0.35);
    osc(ctx, "triangle", f, t, t + 0.5).connect(lp);
    osc(ctx, "square", f, t, t + 0.5, 5).connect(lp);
    lp.connect(g);
    route(ctx, g, out, fx, 0.25, 0.2);
  },
  marimba(ctx, out, fx, f, t, _dur, v) {
    const g = env(ctx, t, 0.16 * v, 0.002, 0.28);
    osc(ctx, "sine", f, t, t + 0.4).connect(g);
    const h = ctx.createGain();
    h.gain.value = 0.12;
    osc(ctx, "sine", f * 4, t, t + 0.1).connect(h);
    h.connect(g);
    route(ctx, g, out, fx, 0.2, 0.05);
  },
  /** Chiptune square lead with a touch of vibrato. */
  lead(ctx, out, fx, f, t, dur, v) {
    const end = t + dur + 0.15;
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 3200;
    const g = env(ctx, t, 0.075 * v, 0.006, dur, 0.75, 0.08);
    const o1 = osc(ctx, "square", f, t, end);
    const o2 = osc(ctx, "square", f, t, end, 8);
    if (dur > 0.25) {
      const lfo = osc(ctx, "sine", 5.5, t, end);
      const depth = ctx.createGain();
      depth.gain.setValueAtTime(0, t);
      depth.gain.linearRampToValueAtTime(f * 0.012, t + Math.min(dur, 0.4));
      lfo.connect(depth);
      depth.connect(o1.frequency);
      depth.connect(o2.frequency);
    }
    o1.connect(lp);
    o2.connect(lp);
    lp.connect(g);
    route(ctx, g, out, fx, 0.18, 0.12);
  },
  /** Filter-swept saw "brass" for heroic/boss parts. */
  brass(ctx, out, fx, f, t, dur, v) {
    const end = t + dur + 0.2;
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.Q.value = 2;
    lp.frequency.setValueAtTime(400, t);
    lp.frequency.linearRampToValueAtTime(2600, t + 0.08);
    lp.frequency.setTargetAtTime(1400, t + 0.1, 0.2);
    const g = env(ctx, t, 0.07 * v, 0.03, dur, 0.8, 0.12);
    for (const det of [-6, 6]) osc(ctx, "sawtooth", f, t, end, det).connect(lp);
    lp.connect(g);
    route(ctx, g, out, fx, 0.3, 0.05);
  },
  bass(ctx, out, fx, f, t, dur, v) {
    const end = t + dur + 0.1;
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.setValueAtTime(1200, t);
    lp.frequency.exponentialRampToValueAtTime(300, t + Math.max(0.1, dur));
    const g = env(ctx, t, 0.16 * v, 0.005, dur, 0.7, 0.06);
    osc(ctx, "sawtooth", f, t, end).connect(lp);
    osc(ctx, "square", f / 2, t, end).connect(lp);
    lp.connect(g);
    route(ctx, g, out, fx, 0, 0);
  },
  /** Round sine bass for calm themes. */
  subbass(ctx, out, fx, f, t, dur, v) {
    const g = env(ctx, t, 0.2 * v, 0.03, dur, 0.8, 0.2);
    osc(ctx, "sine", f, t, t + dur + 0.4).connect(g);
    osc(ctx, "triangle", f * 2, t, t + dur + 0.4)
      .connect(env(ctx, t, 0.04 * v, 0.03, dur))
      .connect(g);
    route(ctx, g, out, fx, 0.05, 0);
  },
  kick(ctx, out, _fx, _f, t, _dur, v) {
    const o = osc(ctx, "sine", 150, t, t + 0.4);
    o.frequency.exponentialRampToValueAtTime(42, t + 0.12);
    const g = env(ctx, t, 0.55 * v, 0.002, 0.32);
    o.connect(g);
    g.connect(out);
  },
  tom(ctx, out, fx, f, t, _dur, v) {
    const o = osc(ctx, "sine", f, t, t + 0.5);
    o.frequency.exponentialRampToValueAtTime(f * 0.5, t + 0.3);
    const g = env(ctx, t, 0.35 * v, 0.002, 0.4);
    o.connect(g);
    route(ctx, g, out, fx, 0.25, 0);
  },
  snare(ctx, out, fx, _f, t, _dur, v) {
    const n = ctx.createBufferSource();
    n.buffer = noise(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 1800;
    bp.Q.value = 0.8;
    const g = env(ctx, t, 0.32 * v, 0.002, 0.16);
    n.connect(bp);
    bp.connect(g);
    n.start(t);
    n.stop(t + 0.25);
    const body = osc(ctx, "triangle", 190, t, t + 0.12);
    body.connect(env(ctx, t, 0.18 * v, 0.002, 0.08)).connect(g);
    route(ctx, g, out, fx, 0.15, 0);
  },
  hat(ctx, out, _fx, _f, t, _dur, v) {
    const n = ctx.createBufferSource();
    n.buffer = noise(ctx);
    const hp = ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = 7500;
    const g = env(ctx, t, 0.09 * v, 0.001, 0.045);
    n.connect(hp);
    hp.connect(g);
    g.connect(out);
    n.start(t);
    n.stop(t + 0.08);
  },
  shaker(ctx, out, _fx, _f, t, _dur, v) {
    const n = ctx.createBufferSource();
    n.buffer = noise(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 6000;
    const g = env(ctx, t, 0.05 * v, 0.015, 0.06);
    n.connect(bp);
    bp.connect(g);
    g.connect(out);
    n.start(t);
    n.stop(t + 0.1);
  },
  rim(ctx, out, fx, _f, t, _dur, v) {
    const g = env(ctx, t, 0.12 * v, 0.001, 0.04);
    osc(ctx, "square", 1700, t, t + 0.06).connect(g);
    route(ctx, g, out, fx, 0.2, 0);
  },
};

export function playNote(
  ctx: BaseAudioContext,
  out: AudioNode,
  fx: Sends,
  inst: InstrumentName,
  midi: number,
  t: number,
  dur: number,
  vel: number,
): void {
  INSTRUMENTS[inst](ctx, out, fx, midiToFreq(midi), t, dur, vel);
}
