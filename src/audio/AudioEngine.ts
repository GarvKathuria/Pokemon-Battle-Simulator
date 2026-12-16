/**
 * Music + SFX engine (Web Audio, no audio files).
 *
 * Music: a look-ahead step sequencer plays the themes in ./themes.ts, with crossfades
 * between screens and shared reverb/delay. SFX: short one-off blips.
 */
import { makeReverb, playNote, type Sends } from "./synth";
import { compileTheme, THEMES, type CompiledTheme, type ThemeName } from "./themes";

export type { ThemeName } from "./themes";
export type Sfx =
  | "hit"
  | "super"
  | "heal_chime"
  | "catch_shake"
  | "coin"
  | "mega_sfx"
  | "giga_sfx"
  | "zmove_sfx"
  | "faint"
  | "select_blip";

const LOOKAHEAD_S = 0.15;
const TICK_MS = 25;
const FADE_IN_S = 0.6;
const FADE_OUT_S = 0.9;

interface Playing {
  name: ThemeName;
  theme: CompiledTheme;
  bus: GainNode;
  step: number;
  nextTime: number;
  stepDur: number;
}

/** Old track names from earlier versions, so stale calls never crash the game. */
const ALIASES: Record<string, ThemeName> = { select: "explore" };
const resolve = (name: string): ThemeName =>
  name in THEMES ? (name as ThemeName) : (ALIASES[name] ?? "home");

const compiled = new Map<ThemeName, CompiledTheme>();
const getTheme = (name: ThemeName) => {
  let t = compiled.get(name);
  if (!t) compiled.set(name, (t = compileTheme(THEMES[name])));
  return t;
};

export class AudioEngine {
  // Created lazily on first user gesture (browser autoplay rules).
  private ctx!: AudioContext;
  private master!: GainNode;
  private fx!: Sends;
  private ready = false;
  private current: Playing | null = null;
  private timer: ReturnType<typeof setInterval> | null = null;
  private vol = 0.6;

  /** Name of the theme currently playing (null when silent). */
  get theme(): ThemeName | null {
    return this.current?.name ?? null;
  }

  private _init(): void {
    if (this.ready) return;
    this.ready = true;
    const Ctx = window.AudioContext || window.webkitAudioContext!;
    this.ctx = new Ctx();

    const comp = this.ctx.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.ratio.value = 4;
    comp.connect(this.ctx.destination);
    this.master = this.ctx.createGain();
    this.master.gain.value = this.vol;
    this.master.connect(comp);

    const reverb = makeReverb(this.ctx);
    const revReturn = this.ctx.createGain();
    revReturn.gain.value = 0.35;
    reverb.connect(revReturn).connect(this.master);

    // Feedback echo, ~dotted-8th feel
    const delay = this.ctx.createDelay(1);
    delay.delayTime.value = 0.33;
    const fb = this.ctx.createGain();
    fb.gain.value = 0.32;
    const tone = this.ctx.createBiquadFilter();
    tone.type = "lowpass";
    tone.frequency.value = 2500;
    delay.connect(tone).connect(fb).connect(delay);
    const dlyReturn = this.ctx.createGain();
    dlyReturn.gain.value = 0.3;
    tone.connect(dlyReturn).connect(this.master);

    this.fx = { reverb, delay };
  }

  /** Crossfade to a theme. Calling it with the theme already playing does nothing. */
  play(requested: ThemeName): void {
    const name = resolve(requested);
    this._init();
    if (this.ctx.state === "suspended") void this.ctx.resume();
    if (this.current?.name === name) return;
    this.fadeOutCurrent();
    this.start(name, this.ctx.currentTime + 0.06, FADE_IN_S);
    if (!this.timer) this.timer = setInterval(() => this.schedule(), TICK_MS);
    this.schedule();
  }

  private start(name: ThemeName, at: number, fadeIn: number): void {
    const theme = getTheme(name);
    const bus = this.ctx.createGain();
    bus.gain.setValueAtTime(0.0001, at);
    bus.gain.exponentialRampToValueAtTime(theme.gain ?? 1, at + fadeIn);
    bus.connect(this.master);
    this.current = { name, theme, bus, step: 0, nextTime: at, stepDur: 60 / theme.bpm / 4 };
  }

  stop(): void {
    if (!this.ready) return;
    this.fadeOutCurrent();
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }

  private fadeOutCurrent(): void {
    const cur = this.current;
    if (!cur) return;
    this.current = null;
    const now = this.ctx.currentTime;
    cur.bus.gain.cancelScheduledValues(now);
    cur.bus.gain.setValueAtTime(Math.max(cur.bus.gain.value, 0.0001), now);
    cur.bus.gain.exponentialRampToValueAtTime(0.0001, now + FADE_OUT_S);
    setTimeout(() => cur.bus.disconnect(), (FADE_OUT_S + LOOKAHEAD_S + 0.2) * 1000);
  }

  /** Schedule every step that falls inside the look-ahead window. */
  private schedule(): void {
    const p = this.current;
    if (!p) return;
    const { theme } = p;
    while (p.nextTime < this.ctx.currentTime + LOOKAHEAD_S) {
      const swing = theme.swing && p.step % 4 === 2 ? theme.swing * p.stepDur * 2 : 0;
      const t = p.nextTime + swing;
      for (const ev of theme.byStep[p.step]) {
        for (const m of ev.midi)
          playNote(this.ctx, p.bus, this.fx, ev.inst, m, t, ev.len * p.stepDur, ev.vel);
      }
      p.nextTime += p.stepDur;
      p.step++;
      if (p.step >= theme.steps) {
        if (!theme.loop) {
          // Jingle finished: let its last notes ring, then flow into the follow-up loop.
          const bus = p.bus;
          setTimeout(() => bus.disconnect(), 4000);
          this.current = null;
          if (theme.then) {
            this.start(theme.then, p.nextTime + 1.2, 2.5);
            this.schedule();
          }
          return;
        }
        p.step = 0; // seamless loop: next bar starts exactly on the beat
      }
    }
  }

  // ── SFX ──────────────────────────────────────────────────────────────
  private _note(f: number, t: number, dur: number, wave: OscillatorType = "square", v = 0.28): void {
    if (!this.ready || f <= 0) return;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = wave;
    o.frequency.value = f;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(v, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g);
    g.connect(this.master);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  sfx(name: Sfx): void {
    this._init();
    const now = this.ctx.currentTime;
    if (name === "hit") {
      this._note(220, now, 0.06, "square", 0.35);
      this._note(170, now + 0.06, 0.08, "square", 0.25);
    } else if (name === "super") {
      [500, 700, 900, 1100].forEach((f, i) => this._note(f, now + i * 0.05, 0.06, "square", 0.3));
    } else if (name === "heal_chime") {
      [523, 659, 784, 1047, 1319].forEach((f, i) => this._note(f, now + i * 0.1, 0.12, "triangle", 0.25));
    } else if (name === "catch_shake") {
      this._note(300, now, 0.04, "square", 0.25);
      this._note(250, now + 0.08, 0.04, "square", 0.2);
      this._note(200, now + 0.16, 0.04, "square", 0.15);
    } else if (name === "coin") {
      this._note(880, now, 0.06, "triangle", 0.3);
      this._note(1047, now + 0.07, 0.08, "triangle", 0.28);
    } else if (name === "mega_sfx") {
      [440, 554, 659, 880, 1047, 1319].forEach((f, i) => this._note(f, now + i * 0.08, 0.12, "square", 0.28));
    } else if (name === "giga_sfx") {
      [220, 277, 330, 440, 554, 659, 880].forEach((f, i) =>
        this._note(f, now + i * 0.06, 0.18, "sawtooth", 0.24),
      );
    } else if (name === "zmove_sfx") {
      [330, 440, 554, 659, 880, 1100, 1320].forEach((f, i) =>
        this._note(f, now + i * 0.07, 0.15, "square", 0.3),
      );
    } else if (name === "faint") {
      [300, 220, 150, 80].forEach((f, i) => this._note(f, now + i * 0.15, 0.2, "sawtooth", 0.28));
    } else if (name === "select_blip") {
      this._note(700, now, 0.05, "square", 0.3);
      this._note(880, now + 0.06, 0.07, "square", 0.28);
    }
  }
}

export const AUDIO = new AudioEngine();
