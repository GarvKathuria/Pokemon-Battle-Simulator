/**
 * Original music for every screen, written in a tiny text notation:
 *   "A4"        note          "C4+E4+G4"  chord
 *   "-"         hold previous "."         rest
 *   "x" / "X" / "o"  drum hit / accent / ghost (drum tracks)
 * Each token lasts `res` sixteenth-notes. Tracks repeat to fill the theme length.
 */
import { noteToMidi, type InstrumentName } from "./synth";

export type ThemeName =
  | "title"
  | "home"
  | "explore"
  | "team"
  | "shop"
  | "heal"
  | "story"
  | "battle"
  | "boss"
  | "victory"
  | "defeat";

export interface Track {
  inst: InstrumentName;
  /** Sixteenth-notes per token. */
  res: number;
  pattern: string;
  vel?: number;
}

export interface Theme {
  bpm: number;
  loop: boolean;
  /** 0–0.5: delays every off-beat 8th for a swung feel. */
  swing?: number;
  /** Overall level for this theme (balances calm vs. loud tracks). */
  gain?: number;
  /** For one-shot jingles: the looping theme to continue into, so music never stops. */
  then?: ThemeName;
  tracks: Track[];
}

const bar = (...parts: string[]) => parts.join(" ");
/** Repeat a 16-step drum bar n times, optionally with a different last bar (fill). */
const drums = (main: string, n: number, fill = main) =>
  Array.from({ length: n }, (_, i) => (i === n - 1 ? fill : main)).join("");

export const THEMES: Record<ThemeName, Theme> = {
  // ── Login / starter pick: majestic, "your journey begins" ─────────────
  title: {
    bpm: 92,
    loop: true,
    gain: 0.9,
    tracks: [
      {
        inst: "pad",
        res: 16,
        vel: 0.9,
        pattern:
          "C3+G3+C4+E4 B2+G3+B3+D4 A2+E3+A3+C4 F2+C3+F3+A3 C3+G3+C4+E4 B2+G3+B3+D4 F2+C3+F3+A3 G2+D3+G3+B3",
      },
      {
        inst: "brass",
        res: 4,
        vel: 0.85,
        pattern: bar(
          "G4 - C5 -",
          "D5 - - B4",
          "C5 - E5 -",
          "A5 - - -",
          "G5 - E5 C5",
          "D5 - G5 -",
          "F5 - E5 D5",
          "D5 - - -",
        ),
      },
      {
        inst: "keys",
        res: 2,
        vel: 0.45,
        pattern: bar(
          "C5 E5 G5 E5 C5 E5 G5 E5",
          "B4 D5 G5 D5 B4 D5 G5 D5",
          "A4 C5 E5 C5 A4 C5 E5 C5",
          "F4 A4 C5 A4 F4 A4 C5 A4",
          "C5 E5 G5 E5 C5 E5 G5 E5",
          "B4 D5 G5 D5 B4 D5 G5 D5",
          "A4 C5 F5 C5 A4 C5 F5 C5",
          "B4 D5 G5 D5 B4 D5 G5 D5",
        ),
      },
      { inst: "subbass", res: 16, vel: 0.9, pattern: "C2 B1 A1 F1 C2 B1 F1 G1" },
      { inst: "tom", res: 4, vel: 0.7, pattern: bar(...Array(7).fill("C3 . . ."), "C3 . G2 G2") },
      { inst: "snare", res: 1, vel: 0.35, pattern: drums("................", 8, "........xxxxXXXX") },
    ],
  },

  // ── Home: soft, soothing lo-fi lullaby ────────────────────────────────
  home: {
    bpm: 72,
    loop: true,
    gain: 0.85,
    tracks: [
      {
        inst: "pad",
        res: 16,
        vel: 0.8,
        pattern:
          "F3+A3+C4+E4 A3+C4+E4+G4 D3+F3+A3+C4 Bb2+D3+F3+A3 G3+Bb3+D4+F4 A3+C4+E4+G4 Bb2+D3+F3+A3 C3+F3+G3+C4",
      },
      {
        inst: "keys",
        res: 2,
        vel: 0.5,
        pattern: bar(
          "F4 A4 C5 E5 C5 A4 F4 A4",
          "E4 A4 C5 G5 C5 A4 E4 A4",
          "D4 F4 A4 C5 A4 F4 D4 F4",
          "D4 F4 A4 D5 A4 F4 D4 F4",
          "D4 G4 Bb4 F5 Bb4 G4 D4 G4",
          "E4 A4 C5 G5 C5 A4 E4 A4",
          "F4 Bb4 D5 A5 D5 Bb4 F4 Bb4",
          "G4 C5 F5 G5 E5 C5 G4 E4",
        ),
      },
      {
        inst: "bell",
        res: 4,
        vel: 0.55,
        pattern: bar(
          "A5 - - C6",
          "G5 - E5 -",
          "F5 - A5 -",
          "D5 - - -",
          "Bb5 - A5 G5",
          "E5 - - G5",
          "F5 - D5 -",
          "G5 - - -",
        ),
      },
      { inst: "subbass", res: 16, vel: 0.8, pattern: "F2 A1 D2 Bb1 G1 A1 Bb1 C2" },
      { inst: "shaker", res: 2, vel: 0.35, pattern: "o x o x o x o x" },
    ],
  },

  // ── Battle select / Pokédex / challenges: bright and adventurous ──────
  explore: {
    bpm: 116,
    loop: true,
    gain: 1.3,
    tracks: [
      {
        inst: "lead",
        res: 2,
        vel: 0.6,
        pattern: bar(
          "F#5 - A5 - F#5 E5 D5 -",
          "E5 - C#5 - A4 - B4 C#5",
          "D5 - F#5 - B5 - A5 F#5",
          "G5 - - - B4 - D5 -",
          "F#5 - A5 - D6 - A5 F#5",
          "E5 - F#5 E5 C#5 - A4 -",
          "B4 - D5 - G5 F#5 E5 D5",
          "E5 - - - . . . .",
        ),
      },
      {
        inst: "pluck",
        res: 2,
        vel: 0.55,
        pattern: bar(
          "D4 F#4 A4 D5 A4 F#4 A4 F#4",
          "C#4 E4 A4 C#5 A4 E4 A4 E4",
          "B3 D4 F#4 B4 F#4 D4 F#4 D4",
          "B3 D4 G4 B4 G4 D4 G4 D4",
          "D4 F#4 A4 D5 A4 F#4 A4 F#4",
          "C#4 E4 A4 C#5 A4 E4 A4 E4",
          "B3 D4 G4 B4 G4 D4 G4 D4",
          "C#4 E4 A4 C#5 A4 E4 A4 E4",
        ),
      },
      {
        inst: "bass",
        res: 2,
        vel: 0.6,
        pattern: bar(
          "D2 . D3 . D2 . A2 .",
          "A1 . A2 . A1 . E2 .",
          "B1 . B2 . B1 . F#2 .",
          "G1 . G2 . G1 . D2 .",
          "D2 . D3 . D2 . A2 .",
          "A1 . A2 . A1 . E2 .",
          "G1 . G2 . G1 . D2 .",
          "A1 . A2 . A1 . E2 .",
        ),
      },
      { inst: "kick", res: 1, vel: 0.6, pattern: drums("x.......x.x.....", 8) },
      { inst: "snare", res: 1, vel: 0.45, pattern: drums("....x.......x...", 8, "....x.......x.xx") },
      { inst: "shaker", res: 1, vel: 0.8, pattern: "oxoxoxoxoxoxoxox" },
    ],
  },

  // ── Team builder: thoughtful, strategic ───────────────────────────────
  team: {
    bpm: 88,
    loop: true,
    tracks: [
      {
        inst: "pad",
        res: 16,
        vel: 0.75,
        pattern:
          "E3+G3+B3+D4 C3+E3+G3+B3 A2+C3+E3+G3 B2+D#3+F#3+A3 E3+G3+B3+D4 C3+E3+G3+B3 A2+C3+E3+G3 B2+E3+F#3+A3",
      },
      {
        inst: "pluck",
        res: 4,
        vel: 0.7,
        pattern: bar(
          "B4 - G4 A4",
          "E5 - D5 B4",
          "C5 - A4 C5",
          "D#5 - - -",
          "B4 - E5 F#5",
          "G5 - F#5 E5",
          "C5 - E5 A4",
          "B4 - - -",
        ),
      },
      {
        inst: "keys",
        res: 2,
        vel: 0.35,
        pattern: bar(
          "E4 B4 D5 B4 G4 B4 D5 B4",
          "E4 G4 B4 G4 C5 G4 B4 G4",
          "C4 E4 G4 E4 A4 E4 G4 E4",
          "D#4 F#4 A4 F#4 B4 F#4 A4 F#4",
          "E4 B4 D5 B4 G4 B4 D5 B4",
          "E4 G4 B4 G4 C5 G4 B4 G4",
          "C4 E4 G4 E4 A4 E4 G4 E4",
          "E4 F#4 A4 F#4 B4 F#4 A4 F#4",
        ),
      },
      { inst: "subbass", res: 16, vel: 0.8, pattern: "E2 C2 A1 B1 E2 C2 A1 B1" },
      { inst: "kick", res: 1, vel: 0.45, pattern: "x.........x....." },
      { inst: "rim", res: 1, vel: 0.5, pattern: "....x.......x..." },
      { inst: "hat", res: 1, vel: 0.5, pattern: "..x...x...x...x." },
    ],
  },

  // ── Shop: bouncy, swung market tune ───────────────────────────────────
  shop: {
    bpm: 124,
    loop: true,
    swing: 0.18,
    tracks: [
      {
        inst: "marimba",
        res: 2,
        vel: 0.85,
        pattern: bar(
          "B4 D5 G5 D5 B4 - G4 B4",
          "E5 G5 B5 G5 E5 - B4 E5",
          "C5 E5 G5 E5 C5 - E5 G5",
          "A5 - F#5 - D5 - . .",
          "B4 D5 G5 B5 A5 G5 D5 B4",
          "E5 - G5 E5 B4 - E5 -",
          "C5 E5 A5 E5 C5 - A4 C5",
          "D5 F#5 A5 - D5 - . .",
        ),
      },
      {
        inst: "subbass",
        res: 4,
        vel: 0.9,
        pattern: bar(
          "G2 B2 D3 B2",
          "E2 G2 B2 G2",
          "C2 E2 G2 E2",
          "D2 F#2 A2 C3",
          "G2 B2 D3 E3",
          "E2 G2 B2 D3",
          "A2 C3 E3 C3",
          "D2 E2 F#2 A2",
        ),
      },
      {
        inst: "pluck",
        res: 2,
        vel: 0.35,
        pattern: bar(
          ". G3+B3+D4 . G3+B3+D4 . G3+B3+D4 . G3+B3+D4",
          ". E3+G3+B3 . E3+G3+B3 . E3+G3+B3 . E3+G3+B3",
          ". C4+E4+G4 . C4+E4+G4 . C4+E4+G4 . C4+E4+G4",
          ". D4+F#4+A4 . D4+F#4+A4 . D4+F#4+A4 . D4+F#4+A4",
          ". G3+B3+D4 . G3+B3+D4 . G3+B3+D4 . G3+B3+D4",
          ". E3+G3+B3 . E3+G3+B3 . E3+G3+B3 . E3+G3+B3",
          ". A3+C4+E4 . A3+C4+E4 . A3+C4+E4 . A3+C4+E4",
          ". D4+F#4+A4 . D4+F#4+A4 . D4+F#4+A4 . D4+F#4+A4",
        ),
      },
      { inst: "kick", res: 1, vel: 0.55, pattern: "x.......x......." },
      { inst: "rim", res: 1, vel: 0.55, pattern: "....x.......x..." },
      { inst: "hat", res: 1, vel: 0.6, pattern: "x.x.x.x.x.x.x.x." },
    ],
  },

  // ── Pokémon Center: gentle music box ──────────────────────────────────
  heal: {
    bpm: 76,
    loop: true,
    gain: 0.9,
    tracks: [
      {
        inst: "bell",
        res: 2,
        vel: 0.65,
        pattern: bar(
          "E5 . G5 . C6 . G5 .",
          "A5 . E5 . C5 . E5 .",
          "F5 . A5 . C6 . A5 .",
          "G5 . D5 . B4 . D5 .",
          "E5 . G5 . C6 . E6 .",
          "D6 . C6 . A5 . E5 .",
          "F5 . A5 . D6 . A5 .",
          "G5 . B5 . D6 . . .",
        ),
      },
      {
        inst: "pad",
        res: 16,
        vel: 0.6,
        pattern: "C3+G3+E4 A2+E3+C4 F2+C3+A3 G2+D3+B3 C3+G3+E4 A2+E3+C4 D3+A3+F4 G2+D3+B3",
      },
      { inst: "subbass", res: 16, vel: 0.6, pattern: "C2 A1 F1 G1 C2 A1 D2 G1" },
    ],
  },

  // ── Story map: heroic march ───────────────────────────────────────────
  story: {
    bpm: 100,
    loop: true,
    tracks: [
      {
        inst: "brass",
        res: 2,
        vel: 0.85,
        pattern: bar(
          "F4 - Bb4 - D5 - F5 -",
          "F5 - Eb5 D5 C5 - A4 -",
          "Bb4 - D5 - G5 - F5 Eb5",
          "D5 - C5 - Bb4 - G4 -",
          "F4 - Bb4 - D5 - Bb5 -",
          "A5 - G5 F5 C5 - F5 -",
          "G5 - F5 Eb5 Bb4 - Eb5 -",
          "F5 - - - - - . .",
        ),
      },
      {
        inst: "pad",
        res: 16,
        vel: 0.7,
        pattern: "Bb2+F3+D4 A2+F3+C4 G2+D3+Bb3 Eb3+G3+Bb3 Bb2+F3+D4 A2+F3+C4 Eb3+G3+Bb3 F3+A3+C4",
      },
      {
        inst: "subbass",
        res: 4,
        vel: 0.85,
        pattern: bar(
          "Bb1 F2 Bb1 F2",
          "F1 C2 F1 C2",
          "G1 D2 G1 D2",
          "Eb2 Bb1 Eb2 Bb1",
          "Bb1 F2 Bb1 F2",
          "F1 C2 F1 C2",
          "Eb2 Bb1 Eb2 Bb1",
          "F1 C2 F2 C2",
        ),
      },
      { inst: "snare", res: 1, vel: 0.4, pattern: drums("x..xx.x.x..xx.x.", 8, "x.x.x.x.xxxxXXXX") },
      { inst: "kick", res: 1, vel: 0.6, pattern: "x.......x......." },
    ],
  },

  // ── Wild battle: driving minor-key chiptune ───────────────────────────
  battle: {
    bpm: 164,
    loop: true,
    gain: 0.95,
    tracks: [
      {
        inst: "lead",
        res: 2,
        vel: 1,
        pattern: bar(
          "A4 - C5 E5 D5 C5 B4 C5",
          "A4 - - E4 A4 B4 C5 D5",
          "E5 - F5 E5 D5 C5 A4 C5",
          "D5 - - B4 G4 A4 B4 D5",
          "E5 - A5 G5 E5 - C5 E5",
          "D5 C5 B4 C5 A4 - E4 A4",
          "C5 - D5 E5 F5 E5 D5 C5",
          "B4 - G#4 - E4 - B4 D5",
        ),
      },
      {
        inst: "bass",
        res: 2,
        vel: 0.9,
        pattern: bar(
          "A2 A2 A3 A2 A2 A2 A3 A2",
          "A2 A2 A3 A2 A2 A2 G2 A2",
          "F2 F2 F3 F2 F2 F2 F3 F2",
          "G2 G2 G3 G2 G2 G2 G3 G2",
          "A2 A2 A3 A2 A2 A2 A3 A2",
          "A2 A2 A3 A2 A2 A2 G2 A2",
          "F2 F2 F3 F2 F2 F2 F3 F2",
          "E2 E2 E3 E2 E2 E2 E3 E2",
        ),
      },
      {
        inst: "brass",
        res: 2,
        vel: 0.5,
        pattern: bar(
          "A3+C4+E4 . . A3+C4+E4 . . A3+C4+E4 .",
          "A3+C4+E4 . . A3+C4+E4 . . A3+C4+E4 .",
          "F3+A3+C4 . . F3+A3+C4 . . F3+A3+C4 .",
          "G3+B3+D4 . . G3+B3+D4 . . G3+B3+D4 .",
          "A3+C4+E4 . . A3+C4+E4 . . A3+C4+E4 .",
          "A3+C4+E4 . . A3+C4+E4 . . A3+C4+E4 .",
          "F3+A3+C4 . . F3+A3+C4 . . F3+A3+C4 .",
          "E3+G#3+B3 . . E3+G#3+B3 . . E3+G#3+B3 .",
        ),
      },
      { inst: "kick", res: 1, vel: 0.9, pattern: drums("x.....x.x.......", 8, "x.....x.x...x.x.") },
      { inst: "snare", res: 1, vel: 0.8, pattern: drums("....x.......x...", 8, "....x...x.x.XXXX") },
      { inst: "hat", res: 1, vel: 0.9, pattern: "x.x.X.x.x.x.X.x." },
    ],
  },

  // ── Gym leaders & legendaries: faster, heavier boss theme ─────────────
  boss: {
    bpm: 176,
    loop: true,
    gain: 0.95,
    tracks: [
      {
        inst: "brass",
        res: 4,
        vel: 1,
        pattern: bar(
          "D5 - - A4",
          "F5 - E5 D5",
          "D5 - - F5",
          "E5 - - -",
          "A5 - G5 F5",
          "E5 - D5 F5",
          "G5 - F5 D5",
          "C#5 - - E5",
        ),
      },
      {
        inst: "pluck",
        res: 1,
        vel: 0.5,
        pattern: bar(
          "D4 F4 A4 D5 A4 F4 D4 F4 D4 F4 A4 D5 A4 F4 D4 F4",
          "D4 F4 A4 D5 A4 F4 D4 F4 D4 F4 A4 D5 A4 F4 D4 F4",
          "Bb3 D4 F4 Bb4 F4 D4 Bb3 D4 Bb3 D4 F4 Bb4 F4 D4 Bb3 D4",
          "C4 E4 G4 C5 G4 E4 C4 E4 C4 E4 G4 C5 G4 E4 C4 E4",
          "D4 F4 A4 D5 A4 F4 D4 F4 D4 F4 A4 D5 A4 F4 D4 F4",
          "D4 F4 A4 D5 A4 F4 D4 F4 D4 F4 A4 D5 A4 F4 D4 F4",
          "Bb3 D4 F4 Bb4 F4 D4 Bb3 D4 Bb3 D4 F4 Bb4 F4 D4 Bb3 D4",
          "A3 C#4 E4 A4 E4 C#4 A3 C#4 A3 C#4 E4 A4 E4 C#4 A3 C#4",
        ),
      },
      {
        inst: "bass",
        res: 1,
        vel: 0.85,
        pattern: bar(
          "D2 . D2 D2 D2 . D2 D2 D2 . D2 D2 D3 . D2 D2",
          "D2 . D2 D2 D2 . D2 D2 D2 . D2 D2 D3 . C3 D3",
          "Bb1 . Bb1 Bb1 Bb1 . Bb1 Bb1 Bb1 . Bb1 Bb1 Bb2 . Bb1 Bb1",
          "C2 . C2 C2 C2 . C2 C2 C2 . C2 C2 C3 . C2 C2",
          "D2 . D2 D2 D2 . D2 D2 D2 . D2 D2 D3 . D2 D2",
          "D2 . D2 D2 D2 . D2 D2 D2 . D2 D2 D3 . C3 D3",
          "Bb1 . Bb1 Bb1 Bb1 . Bb1 Bb1 Bb1 . Bb1 Bb1 Bb2 . Bb1 Bb1",
          "A1 . A1 A1 A1 . A1 A1 A2 . A1 A1 A2 . C#2 E2",
        ),
      },
      {
        inst: "pad",
        res: 16,
        vel: 0.6,
        pattern: "D3+A3+F4 D3+A3+F4 Bb2+F3+D4 C3+G3+E4 D3+A3+F4 D3+A3+F4 Bb2+F3+D4 A2+E3+C#4",
      },
      { inst: "kick", res: 1, vel: 1, pattern: "x...x...x...x..." },
      { inst: "snare", res: 1, vel: 0.85, pattern: drums("....x.......x...", 8, "....x.......XXXX") },
      { inst: "hat", res: 1, vel: 0.8, pattern: "XoxoXoxoXoxoXoxo" },
      {
        inst: "tom",
        res: 1,
        vel: 0.8,
        pattern: bar(...Array(7 * 16).fill("."), "G3 . E3 . C3 . . . . . . . . . . ."),
      },
    ],
  },

  // ── Jingles (play once) ───────────────────────────────────────────────
  victory: {
    bpm: 140,
    loop: false,
    then: "title", // triumphant loop on the results screen
    tracks: [
      {
        inst: "brass",
        res: 2,
        vel: 1,
        pattern: bar("C5 E5 G5 C6 - - G5 -", "A5 - F5 - C6 - - -", "B5 - G5 - D6 - - -", "C6 - - - - - - -"),
      },
      { inst: "pad", res: 16, vel: 0.8, pattern: "C3+G3+E4 F3+C4+A4 G3+D4+B4 C3+G3+E4" },
      { inst: "bell", res: 4, vel: 0.5, pattern: bar(". . . .", ". . . .", ". . . .", "C6 G5 E6 C7") },
      { inst: "kick", res: 4, vel: 0.8, pattern: bar("x . x .", "x . x .", "x . x .", "x . . .") },
      { inst: "snare", res: 1, vel: 0.6, pattern: drums("....x.......x...", 4, "x...............") },
    ],
  },

  defeat: {
    bpm: 66,
    loop: false,
    then: "heal", // gentle, consoling loop on the results screen
    gain: 0.85,
    tracks: [
      { inst: "keys", res: 4, vel: 0.8, pattern: bar("E5 D5 C5 B4", "A4 G4 F4 E4", "F4 - E4 -", "A3 - - -") },
      { inst: "pad", res: 16, vel: 0.7, pattern: "A2+E3+C4 D3+F3+A3 E2+B2+G#3 A2+E3+A3" },
      { inst: "subbass", res: 16, vel: 0.7, pattern: "A1 D2 E1 A1" },
    ],
  },
};

// ── compiler ───────────────────────────────────────────────────────────
export interface NoteEvent {
  inst: InstrumentName;
  midi: number[];
  /** Length in sixteenth-notes. */
  len: number;
  vel: number;
}

export interface CompiledTheme extends Theme {
  steps: number;
  byStep: NoteEvent[][];
}

const DRUM_HITS: Record<string, number> = { x: 1, X: 1.35, o: 0.45 };

function trackSteps(t: Track): number {
  return t.pattern.includes(" ") ? t.pattern.trim().split(/\s+/).length * t.res : t.pattern.length * t.res;
}

function tokens(t: Track): string[] {
  // Drum patterns may be written without spaces ("x...x...")
  return t.pattern.includes(" ") ? t.pattern.trim().split(/\s+/) : [...t.pattern];
}

export function compileTheme(theme: Theme): CompiledTheme {
  const steps = Math.max(...theme.tracks.map(trackSteps));
  const byStep: NoteEvent[][] = Array.from({ length: steps }, () => []);

  for (const track of theme.tracks) {
    const toks = tokens(track);
    const len = toks.length * track.res;
    if (steps % len !== 0) throw new Error(`Track ${track.inst} (${len} steps) doesn't divide ${steps}`);
    const vel = track.vel ?? 1;

    for (let rep = 0; rep < steps / len; rep++) {
      toks.forEach((tok, i) => {
        if (tok === "." || tok === "-") return;
        let hold = 1;
        while (toks[i + hold] === "-") hold++;
        const at = rep * len + i * track.res;
        if (tok in DRUM_HITS) {
          byStep[at].push({ inst: track.inst, midi: [0], len: track.res, vel: vel * DRUM_HITS[tok] });
        } else {
          byStep[at].push({
            inst: track.inst,
            midi: tok.split("+").map(noteToMidi),
            len: hold * track.res,
            vel,
          });
        }
      });
    }
  }
  return { ...theme, steps, byStep };
}
