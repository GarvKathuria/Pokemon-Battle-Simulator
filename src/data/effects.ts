import type { ChallengeDef, DailyChallenge, PokemonType, StatusDef, StatusId, Weather } from "../types";

// ── Weather ───────────────────────────────────────────────────────────
export const WEATHERS: Weather[] = [
  {
    id: "clear",
    name: "Clear Sky",
    icon: "☀️",
    typeBoost: null,
    typePenalty: null,
    chip: 0,
    desc: "No weather effects.",
  },
  {
    id: "rain",
    name: "Heavy Rain",
    icon: "🌧️",
    typeBoost: "water",
    typePenalty: "fire",
    chip: 0,
    desc: "Water +50%! Fire -50%.",
  },
  {
    id: "sand",
    name: "Sandstorm",
    icon: "🌪️",
    typeBoost: "rock",
    typePenalty: null,
    chip: 0.06,
    desc: "Rock protected. Chip dmg each turn.",
  },
  {
    id: "hail",
    name: "Hailstorm",
    icon: "🌨️",
    typeBoost: "ice",
    typePenalty: null,
    chip: 0.06,
    desc: "Ice +50%. Chip dmg each turn.",
  },
  {
    id: "sun",
    name: "Harsh Sun",
    icon: "🔆",
    typeBoost: "fire",
    typePenalty: "water",
    chip: 0,
    desc: "Fire +50%! Water -50%.",
  },
  {
    id: "fog",
    name: "Dense Fog",
    icon: "🌫️",
    typeBoost: "ghost",
    typePenalty: null,
    chip: 0,
    desc: "Ghost +50%. Accuracy reduced.",
  },
  {
    id: "thunder",
    name: "Thunderstorm",
    icon: "⛈️",
    typeBoost: "electric",
    typePenalty: null,
    chip: 0,
    desc: "Electric always hits!",
  },
];
export const WEATHER_MULT = (w: Weather | null | undefined, t: PokemonType): number => {
  if (!w || w.id === "clear") return 1;
  if (w.typeBoost === t) return 1.5;
  if (w.typePenalty === t) return 0.5;
  return 1;
};

// ── Status Effects ────────────────────────────────────────────────────
export const STATUSES: Record<StatusId, StatusDef> = {
  burn: { name: "BRN", icon: "🔥", color: "#FF6B35", chipPct: 0.12, atkMult: 0.5 },
  poison: { name: "PSN", icon: "☠️", color: "#CE93D8", chipPct: 0.12 },
  paralysis: { name: "PAR", icon: "⚡", color: "#FFD54F", skipChance: 0.25, spdMult: 0.5 },
  sleep: { name: "SLP", icon: "💤", color: "#90CAF9", skipTurns: true },
  freeze: { name: "FRZ", icon: "❄️", color: "#80DEEA", skipChance: 0.5, thawChance: 0.2 },
};
export const STATUS_CHANCE: Partial<Record<PokemonType, number>> = {
  fire: 0.12,
  poison: 0.18,
  electric: 0.15,
  ice: 0.1,
  psychic: 0.08,
};
export const STATUS_FROM: Partial<Record<PokemonType, StatusId>> = {
  fire: "burn",
  poison: "poison",
  electric: "paralysis",
  ice: "freeze",
  psychic: "sleep",
};

// ── Daily Challenges ──────────────────────────────────────────────────
export const CHALLENGE_POOL: ChallengeDef[] = [
  {
    id: "fire_win",
    desc: "Beat a Fire-type",
    reward: 120,
    icon: "🔥",
    checkWin: (e) => e?.types?.includes("fire"),
  },
  {
    id: "water_win",
    desc: "Beat a Water-type",
    reward: 120,
    icon: "💧",
    checkWin: (e) => e?.types?.includes("water"),
  },
  {
    id: "psychic_win",
    desc: "Beat a Psychic-type",
    reward: 150,
    icon: "🔮",
    checkWin: (e) => e?.types?.includes("psychic"),
  },
  {
    id: "dragon_win",
    desc: "Beat a Dragon-type",
    reward: 200,
    icon: "🐉",
    checkWin: (e) => e?.types?.includes("dragon"),
  },
  { id: "legend_win", desc: "Defeat a Legendary", reward: 400, icon: "⭐", checkWin: (e) => e?.legendary },
  { id: "no_items", desc: "Win without using items", reward: 180, icon: "🚫", isNoItems: true },
  { id: "daily3", desc: "Win 3 battles today", reward: 250, icon: "🏆", countGoal: 3 },
  { id: "catch_one", desc: "Catch any Pokémon today", reward: 150, icon: "⚪", isCatch: true },
  { id: "zmove_win", desc: "Win using a Z-Move", reward: 160, icon: "💎", isZWin: true },
  { id: "mega_win", desc: "Win using Mega Evolution", reward: 180, icon: "✨", isMegaWin: true },
  { id: "streak3", desc: "Achieve a 3-win streak", reward: 300, icon: "🔥", isStreak: true },
  {
    id: "electric_win",
    desc: "Beat an Electric-type",
    reward: 120,
    icon: "⚡",
    checkWin: (e) => e?.types?.includes("electric"),
  },
  {
    id: "ice_win",
    desc: "Beat an Ice-type",
    reward: 130,
    icon: "❄️",
    checkWin: (e) => e?.types?.includes("ice"),
  },
];
export function getDailyChallenges(date: Date = new Date()): DailyChallenge[] {
  const today = date.toDateString();
  let seed = [...today].reduce((a, c) => a + c.charCodeAt(0), 0);
  const out: DailyChallenge[] = [],
    used = new Set<number>();
  while (out.length < 3) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const i = seed % CHALLENGE_POOL.length;
    if (!used.has(i)) {
      used.add(i);
      out.push({ ...CHALLENGE_POOL[i], date: today, progress: 0, done: false });
    }
  }
  return out;
}
export const todayKey = () => new Date().toDateString();
// Per-profile + per-day keys so different accounts never share challenge progress
export const challengeKey = (profileName: string) => `pkmn_challenges_${profileName}_${todayKey()}`;
export const dailyWinsKey = (profileName: string) => `pkmn_dailywins_${profileName}_${todayKey()}`;
export const caughtTodayKey = (profileName: string) => `pkmn_caught_${profileName}_${todayKey()}`;
