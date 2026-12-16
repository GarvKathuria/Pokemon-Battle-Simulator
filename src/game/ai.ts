import { WEATHER_MULT } from "../data/effects";
import type { ActiveStatus, BattleRecord, Move, Pokemon, Weather } from "../types";
import { calcDmg } from "./combat";

/** Chance the AI ignores its best move and picks randomly — keeps battles beatable. */
const AI_RANDOM_PICK_CHANCE = 0.25;

/** Score every move against the player and pick the best (with some randomness). */
export function aiPickMove(
  eMon: Pick<Pokemon, "moves" | "types" | "attack">,
  pMon: Pick<Pokemon, "types" | "defense">,
  eStatus: ActiveStatus | null | undefined,
  weather: Weather | null | undefined,
  rng: () => number = Math.random,
): Move {
  const moves = eMon.moves;
  let best = moves[0];
  let bestScore = -Infinity;
  for (const mv of moves) {
    const { dmg, eff } = calcDmg(eMon, mv, pMon, 50, rng);
    let score = dmg * WEATHER_MULT(weather, mv.type) * (eStatus?.type === "burn" ? 0.5 : 1);
    if (eff >= 2) score *= 2.5;
    if (eff === 0) score = -999;
    if (eMon.types.includes(mv.type)) score *= 1.3;
    if (eff <= 0.5) score *= 0.4;
    if (score > bestScore) {
      bestScore = score;
      best = mv;
    }
  }
  return rng() < AI_RANDOM_PICK_CHANCE ? moves[Math.floor(rng() * moves.length)] : best;
}

const SPRITE_BASE = "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon";

/** Animated (Gen V) front sprite, or static back sprite. */
export const animSpriteUrl = (id: number, back = false): string =>
  back
    ? `${SPRITE_BASE}/back/${id}.png`
    : `${SPRITE_BASE}/versions/generation-v/black-white/animated/${id}.gif`;

export const makeBattleRecord = (
  pMon: Pick<Pokemon, "id" | "name">,
  eMon: Pick<Pokemon, "id" | "name">,
  winner: string,
  turns: number,
  pLevel: number,
): BattleRecord => ({
  id: Date.now(),
  date: new Date().toLocaleDateString(),
  pName: pMon.name,
  pId: pMon.id,
  pLevel,
  eName: eMon.name,
  eId: eMon.id,
  winner,
  turns,
});
