import { TYPE_CHART } from "../data/constants";
import type { Combatant, Move, PokemonType } from "../types";

/** Type-effectiveness multiplier of a move type against a defender's types. */
export const getEff = (moveType: PokemonType, defTypes: readonly PokemonType[]): number => {
  let m = 1;
  for (const d of defTypes) m *= TYPE_CHART[moveType]?.[d] ?? 1;
  return m;
};

/** Scale a base stat by level (the formula the main-series games use). */
export const scaleStat = (base: number, level: number): number =>
  Math.max(1, Math.floor((2 * base * level) / 100 + level + 10));

export interface DamageResult {
  dmg: number;
  eff: number;
}

/**
 * Gen 3+ damage formula with STAB, type effectiveness and the 0.85–1.0 random roll.
 * `rng` is injectable so the formula can be unit-tested deterministically.
 */
export const calcDmg = (
  atk: Combatant,
  move: Pick<Move, "type" | "power">,
  def: Combatant,
  level = 5,
  rng: () => number = Math.random,
): DamageResult => {
  const eff = getEff(move.type, def.types);
  const stab = atk.types.includes(move.type) ? 1.5 : 1;
  const rand = 0.85 + rng() * 0.15;
  const atkStat = scaleStat(atk.attack || 50, level);
  const defStat = scaleStat(def.defense || 50, def._eLvl || level);
  const d = Math.floor(
    ((((2 * level) / 5 + 2) * move.power * (atkStat / defStat)) / 50 + 2) * stab * eff * rand,
  );
  return { dmg: Math.max(1, d), eff };
};

const ROOM_CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

/** 6-character multiplayer room code (no ambiguous chars like O/0, I/1). */
export const genRoomCode = (rng: () => number = Math.random): string =>
  Array.from({ length: 6 }, () => ROOM_CODE_CHARS[Math.floor(rng() * ROOM_CODE_CHARS.length)]).join("");
