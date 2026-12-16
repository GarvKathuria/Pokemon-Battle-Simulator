/** Domain types shared across the game. */

export const POKEMON_TYPES = [
  "normal",
  "fire",
  "water",
  "grass",
  "electric",
  "ice",
  "fighting",
  "poison",
  "ground",
  "flying",
  "psychic",
  "bug",
  "rock",
  "ghost",
  "dragon",
  "dark",
  "steel",
  "fairy",
] as const;

export type PokemonType = (typeof POKEMON_TYPES)[number];

export interface Move {
  name: string;
  type: PokemonType;
  power: number;
}

/** A Pokémon as used in battle (built from PokéAPI data). */
export interface Pokemon {
  id: number;
  name: string;
  types: PokemonType[];
  hp: number;
  attack: number;
  defense: number;
  speed: number;
  moves: Move[];
  legendary: boolean;
  canMega: boolean;
  canGiga: boolean;
  /** Enemy level override used by the damage formula. */
  _eLvl?: number;
}

/** Minimal shape needed by the damage formula. */
export type Combatant = Pick<Pokemon, "types"> & {
  attack?: number;
  defense?: number;
  _eLvl?: number;
};

export type TypeChart = Partial<Record<PokemonType, Partial<Record<PokemonType, number>>>>;

export interface Generation {
  sub: string;
  range: [number, number];
  col: string;
}

export interface MegaForm {
  name: string;
  slug: string;
  atkMult?: number;
  defMult?: number;
  spdMult?: number;
  typeOverride?: PokemonType[];
}

export type GmaxMove = Move;

export interface ZMove {
  name: string;
  power: number;
}

export interface ShopItem {
  id: string;
  name: string;
  emoji: string;
  desc: string;
  cost: number;
  heal?: number;
  isBall?: boolean;
  catch?: number;
}

export interface StarterChoice {
  id: number;
  name: string;
}

export type WeatherId = "clear" | "rain" | "sand" | "hail" | "sun" | "fog" | "thunder";

export interface Weather {
  id: WeatherId;
  name: string;
  icon: string;
  typeBoost: PokemonType | null;
  typePenalty: PokemonType | null;
  chip: number;
  desc: string;
}

export type StatusId = "burn" | "poison" | "paralysis" | "sleep" | "freeze";

export interface StatusDef {
  name: string;
  icon: string;
  color: string;
  chipPct?: number;
  atkMult?: number;
  skipChance?: number;
  spdMult?: number;
  skipTurns?: boolean;
  thawChance?: number;
}

/** A status currently applied to a battling Pokémon. */
export interface ActiveStatus {
  type: StatusId;
  [extra: string]: unknown;
}

export interface ChallengeDef {
  id: string;
  desc: string;
  reward: number;
  icon: string;
  checkWin?: (enemy: Partial<Pokemon> | null | undefined) => boolean | undefined;
  isNoItems?: boolean;
  countGoal?: number;
  isCatch?: boolean;
  isZWin?: boolean;
  isMegaWin?: boolean;
  isStreak?: boolean;
}

export interface DailyChallenge extends ChallengeDef {
  date: string;
  progress: number;
  done: boolean;
}

export interface Evolution {
  evolvesTo: number;
  minLevel: number;
  item?: boolean;
}

export interface Gym {
  id: number;
  region: string;
  name: string;
  badge: string;
  type: PokemonType;
  level: number;
  icon: string;
  reward: number;
  hint: string;
}

export interface StoryRegion {
  id: string;
  name: string;
  icon: string;
  color: string;
  desc: string;
  gyms: Gym[];
}

export interface BattleRecord {
  id: number;
  date: string;
  pName: string;
  pId: number;
  pLevel: number;
  eName: string;
  eId: number;
  winner: string;
  turns: number;
}
