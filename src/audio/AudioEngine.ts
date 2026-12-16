// ══════════════════════════════════════════════════════════════════════
//  AUDIO ENGINE — 6 distinct tracks + SFX
// ══════════════════════════════════════════════════════════════════════
export type Theme = "home" | "battle" | "select" | "shop" | "team" | "heal" | "victory" | "defeat";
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

/** Procedural chiptune music + SFX via the Web Audio API — no audio files. */
export class AudioEngine {
  // `ctx`/`master` are created lazily on first user gesture (browser autoplay rules).
  private ctx!: AudioContext;
  private master!: GainNode;
  private ready = false;
  private tid: ReturnType<typeof setTimeout> | null = null;
  private theme: Theme | null = null;
  private vol = 0.55;
  private _nodes: OscillatorNode[] = [];

  private _init(): void {
    if (this.ready) return;
    this.ready = true;
    const Ctx = window.AudioContext || window.webkitAudioContext!;
    this.ctx = new Ctx();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.vol;
    this.master.connect(this.ctx.destination);
  }
  private _kill(): void {
    if (this.tid) {
      clearTimeout(this.tid);
      this.tid = null;
    }
    for (const n of this._nodes) {
      try {
        n.stop();
      } catch {
        /* already stopped */
      }
    }
    this._nodes = [];
  }
  private _note(f: number, t: number, dur: number, wave: OscillatorType = "square", v = 0.28): void {
    if (!this.ready || f <= 0) return;
    const o = this.ctx.createOscillator(),
      g = this.ctx.createGain();
    o.type = wave;
    o.frequency.value = f;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(v, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g);
    g.connect(this.master);
    try {
      o.start(t);
      o.stop(t + dur + 0.05);
    } catch {
      /* context closed */
    }
    this._nodes.push(o);
  }
  private _drum(f: number, t: number, decay = 0.15, v = 0.4): void {
    if (!this.ready) return;
    const o = this.ctx.createOscillator(),
      g = this.ctx.createGain();
    o.type = "sine";
    o.frequency.setValueAtTime(f, t);
    o.frequency.exponentialRampToValueAtTime(f * 0.08, t + decay);
    g.gain.setValueAtTime(v, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + decay);
    o.connect(g);
    g.connect(this.master);
    try {
      o.start(t);
      o.stop(t + decay + 0.05);
    } catch {
      /* context closed */
    }
    this._nodes.push(o);
  }

  // 1. HOME SCREEN — warm, peaceful overworld town music
  private _home(): void {
    if (this.theme !== "home") return;
    const now = this.ctx.currentTime,
      b = 60 / 100;
    const mel = [
      523, 1, 659, 1, 784, 2, 659, 1, 523, 1, 440, 2, 493, 1, 587, 1, 698, 2, 587, 1, 493, 1, 440, 2,
    ];
    const bas = [130, 4, 165, 4, 196, 4, 130, 4];
    let t = now;
    for (let i = 0; i < mel.length; i += 2) {
      if (mel[i]) this._note(mel[i], t, b * mel[i + 1] * 0.8, "triangle", 0.18);
      t += b * mel[i + 1];
    }
    bas.forEach((f, i) => {
      this._note(f, now + i * b * 4, b * 3.8, "sine", 0.14);
    });
    [
      [261, 329, 392],
      [293, 369, 440],
    ].forEach(([a, bb, c], i) => {
      [a, bb, c].forEach((f) => this._note(f, now + i * b * 8, b * 7, "triangle", 0.07));
    });
    const dur = mel.reduce((s, v, i) => (i % 2 === 1 ? s + v : s), 0) * b * 1000;
    this.tid = setTimeout(() => this._home(), dur - 200);
  }

  // 2. BATTLE — intense fast-paced chiptune, high energy
  private _battle(): void {
    if (this.theme !== "battle") return;
    const now = this.ctx.currentTime,
      b = 60 / 188;
    const lead = [
      880, 0.5, 1047, 0.25, 880, 0.25, 784, 0.5, 698, 0.5, 784, 0.5, 659, 0.5, 587, 0.5, 698, 0.25, 587, 0.25,
      523, 0.5, 587, 0.5, 659, 0.5, 784, 0.5, 880, 0.5, 1047, 0.5, 1175, 0.5, 1047, 0.5, 880, 0.5, 784, 0.5,
      698, 0.5, 659, 0.5, 523, 0.5, 659, 0.5, 784, 0.5, 659, 0.5, 587, 0.5, 523, 0.5, 494, 0.5, 523, 1, 988,
      0.25, 1047, 0.25, 988, 0.25, 880, 0.5, 784, 0.5, 880, 0.5, 698, 0.25, 784, 0.25, 698, 0.25, 659, 0.5,
      587, 0.5, 659, 0.5, 784, 0.5, 880, 0.5, 784, 0.5, 698, 0.5, 659, 0.5, 784, 1,
    ];
    let t = now;
    for (let i = 0; i < lead.length; i += 2) {
      this._note(lead[i], t, b * lead[i + 1] * 0.82, "square", 0.22);
      t += b * lead[i + 1];
    }
    // Bass line
    const bassNotes = [130, 110, 130, 98, 110, 130, 98, 110];
    bassNotes.forEach((f, i) => this._note(f, now + i * b * 4, b * 3.8, "sawtooth", 0.14));
    // Drums
    for (let i = 0; i < 32; i++) this._drum(80, now + i * b * 0.5, 0.1, 0.28);
    for (let i = 0; i < 16; i++) this._drum(200, now + i * b + b * 0.25, 0.06, 0.18);
    this.tid = setTimeout(() => this._battle(), (t - now) * 1000 - 200);
  }

  // 3. SELECT/POKEDEX — adventurous exploration, hopeful
  private _select(): void {
    if (this.theme !== "select") return;
    const now = this.ctx.currentTime,
      b = 60 / 120;
    const mel = [
      392, 0.5, 440, 0.5, 494, 0.5, 523, 0.5, 587, 1, 523, 0.5, 494, 0.5, 440, 0.5, 392, 1, 349, 0.5, 392,
      0.5, 440, 0.5, 494, 0.5, 523, 0.5, 587, 0.5, 659, 1, 523, 0.5, 587, 0.5, 659, 0.5, 698, 0.5, 784, 1.5,
    ];
    let t = now;
    for (let i = 0; i < mel.length; i += 2) {
      this._note(mel[i], t, b * mel[i + 1] * 0.75, "triangle", 0.19);
      t += b * mel[i + 1];
    }
    [196, 220, 247, 196].forEach((f, i) => this._note(f, now + i * b * 4, b * 3.6, "sine", 0.12));
    for (let i = 0; i < 12; i++) this._drum(5000, now + i * b * 0.5, 0.04, 0.12);
    this.tid = setTimeout(() => this._select(), (t - now) * 1000 - 200);
  }

  // 4. SHOP — upbeat market jingle, coins clinking vibe
  private _shop(): void {
    if (this.theme !== "shop") return;
    const now = this.ctx.currentTime,
      b = 60 / 140;
    const mel = [
      659, 0.25, 698, 0.25, 784, 0.5, 880, 0.5, 784, 0.25, 698, 0.25, 659, 0.5, 587, 0.25, 659, 0.25, 698,
      0.5, 784, 0.5, 698, 0.25, 659, 0.25, 587, 1, 523, 0.25, 587, 0.25, 659, 0.5, 698, 0.25, 784, 0.25, 880,
      0.5, 784, 0.25, 698, 0.25, 659, 0.25, 587, 0.25, 523, 1.5,
    ];
    let t = now;
    for (let i = 0; i < mel.length; i += 2) {
      this._note(mel[i], t, b * mel[i + 1] * 0.7, "square", 0.17);
      t += b * mel[i + 1];
    }
    // Bright harmony
    const harm = [988, 0, 1047, 4, 880, 8, 784, 12];
    for (let i = 0; i < harm.length; i += 2)
      this._note(harm[i], now + harm[i + 1] * b, b * 3.5, "triangle", 0.08);
    // Bass pluck
    [130, 165, 196, 220, 196, 165].forEach((f, i) => this._note(f, now + i * b * 2, b * 0.4, "sine", 0.18));
    // Light drum
    for (let i = 0; i < 10; i++) this._drum(4000, now + i * b * 0.5, 0.03, 0.1);
    this.tid = setTimeout(() => this._shop(), (t - now) * 1000 - 200);
  }

  // 5. TEAM BUILDER — thoughtful, strategic, slower melody
  private _team(): void {
    if (this.theme !== "team") return;
    const now = this.ctx.currentTime,
      b = 60 / 90;
    const mel = [
      392, 1, 440, 1, 494, 1, 440, 1, 392, 2, 349, 1, 392, 1, 440, 1, 392, 1, 349, 2, 330, 1, 349, 1, 392, 1,
      440, 1, 494, 2, 523, 1, 494, 1, 440, 1, 392, 1, 330, 2,
    ];
    let t = now;
    for (let i = 0; i < mel.length; i += 2) {
      this._note(mel[i], t, b * mel[i + 1] * 0.85, "triangle", 0.17);
      t += b * mel[i + 1];
    }
    // Pad chords
    [
      [196, 247, 294],
      [175, 220, 262],
      [165, 208, 247],
      [196, 247, 294],
    ].forEach(([a, bb, c], i) => {
      [a, bb, c].forEach((f) => this._note(f, now + i * b * 4, b * 3.8, "sine", 0.07));
    });
    const dur = mel.reduce((s, v, i) => (i % 2 === 1 ? s + v : s), 0) * b * 1000;
    this.tid = setTimeout(() => this._team(), dur - 200);
  }

  // 6. HEAL CENTER — gentle, soft, restorative chimes
  private _heal(): void {
    if (this.theme !== "heal") return;
    const now = this.ctx.currentTime,
      b = 60 / 75;
    const mel = [
      523, 1, 587, 1, 659, 2, 587, 1, 523, 1, 494, 2, 440, 1, 494, 1, 523, 1, 587, 1, 523, 2, 494, 2, 523, 1,
      659, 1, 784, 2, 698, 1, 659, 1, 587, 4,
    ];
    let t = now;
    for (let i = 0; i < mel.length; i += 2) {
      this._note(mel[i], t, b * mel[i + 1] * 0.9, "sine", 0.16);
      t += b * mel[i + 1];
    }
    // Soft bell harmony
    (
      [
        [1047, 0],
        [1175, 4],
        [1319, 8],
        [1047, 12],
      ] as const
    ).forEach(([f, beat]) => this._note(f, now + beat * b, b * 3.5, "triangle", 0.07));
    const dur = mel.reduce((s, v, i) => (i % 2 === 1 ? s + v : s), 0) * b * 1000;
    this.tid = setTimeout(() => this._heal(), dur - 200);
  }

  private readonly loops: Partial<Record<Theme, () => void>> = {
    home: () => this._home(),
    battle: () => this._battle(),
    select: () => this._select(),
    shop: () => this._shop(),
    team: () => this._team(),
    heal: () => this._heal(),
  };

  play(name: Theme): void {
    this._init();
    if (name === "victory" || name === "defeat") {
      this._kill();
      this.theme = name;
      if (name === "victory") this._doVictory();
      else this._doDefeat();
      return;
    }
    if (this.theme === name) return;
    this._kill();
    this.theme = name;
    this.loops[name]?.();
  }
  private _doVictory(): void {
    const now = this.ctx.currentTime,
      b = 60 / 138;
    [523, 659, 784, 1047, 988, 880, 784, 659, 784, 880, 1047, 1175, 1319, 1568].forEach((f, i) =>
      this._note(f, now + i * b * 0.5, b * 0.45, "triangle", 0.22),
    );
    // Harmony
    [659, 784, 1047, 1319].forEach((f, i) => this._note(f, now + i * b * 1.5, b * 1.2, "sine", 0.1));
  }
  private _doDefeat(): void {
    const now = this.ctx.currentTime,
      b = 60 / 68;
    [392, 370, 349, 330, 311, 294, 277, 262, 247].forEach((f, i) =>
      this._note(f, now + i * b, b * 0.9, "sine", 0.18),
    );
    [196, 175, 165, 155].forEach((f, i) => this._note(f, now + i * b * 2, b * 1.8, "sawtooth", 0.08));
  }
  // SFX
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
  stop(): void {
    this._kill();
    this.theme = null;
  }
}
export const AUDIO = new AudioEngine();
