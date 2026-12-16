/**
 * PokéAPI client: fetches Pokémon and maps them to the game's battle model.
 * Results are cached in localStorage so repeat visits don't refetch all 1,010 Pokémon.
 */
import { GIGANTAMAX_IDS, LEGENDARY_IDS, MEGA_MAP, getMoves } from "../data/constants";
import type { Pokemon, PokemonType } from "../types";

const API = "https://pokeapi.co/api/v2";
const CACHE_KEY = "pkmn_dex_cache_v1";
const CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000;

/** Legendaries get a stat bump so they feel like boss fights. */
export const LEGENDARY_BOOST = 1.35;

/** Subset of the PokéAPI /pokemon/{id} response we rely on. */
export interface ApiPokemon {
  id: number;
  name: string;
  stats: { base_stat: number; stat: { name: string } }[];
  types: { type: { name: string } }[];
}

export function toBattlePokemon(d: ApiPokemon): Pokemon {
  const stats = Object.fromEntries(d.stats.map((s) => [s.stat.name, s.base_stat]));
  const types = d.types.map((t) => t.type.name as PokemonType);
  const legendary = LEGENDARY_IDS.has(d.id);
  const boost = legendary ? LEGENDARY_BOOST : 1;
  const scaled = (v: number | undefined, fallback: number) => Math.floor((v || fallback) * boost);
  return {
    id: d.id,
    name: d.name,
    types,
    hp: scaled(stats.hp, 45),
    attack: scaled(stats.attack, 50),
    defense: scaled(stats.defense, 50),
    speed: scaled(stats.speed, 50),
    moves: getMoves(types[0]),
    legendary,
    canMega: !!MEGA_MAP[d.id],
    canGiga: GIGANTAMAX_IDS.has(d.id),
  };
}

// ── cache ──────────────────────────────────────────────────────────────
type Cache = { ts: number; byId: Record<number, Pokemon> };

function readCache(): Cache {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (raw) {
      const c = JSON.parse(raw) as Cache;
      if (Date.now() - c.ts < CACHE_TTL_MS) return c;
    }
  } catch {
    /* corrupt or unavailable storage — start fresh */
  }
  return { ts: Date.now(), byId: {} };
}

let cache: Cache | null = null;
const getCache = () => (cache ??= readCache());

function persistCache(): void {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(getCache()));
  } catch {
    /* quota exceeded — cache is an optimisation only */
  }
}

// ── fetching ───────────────────────────────────────────────────────────
export async function fetchPokemon(id: number): Promise<Pokemon | null> {
  const hit = getCache().byId[id];
  if (hit) return hit;
  try {
    const res = await fetch(`${API}/pokemon/${id}`);
    if (!res.ok) return null;
    const mon = toBattlePokemon((await res.json()) as ApiPokemon);
    getCache().byId[id] = mon;
    return mon;
  } catch {
    return null;
  }
}

/** Fetch many Pokémon in parallel; failed ids are dropped. `onProgress` fires as each one settles. */
export async function fetchPokemonBatch(
  ids: number[],
  onProgress?: (done: number, total: number) => void,
): Promise<Pokemon[]> {
  let done = 0;
  const results = await Promise.all(
    ids.map((id) =>
      fetchPokemon(id).then((p) => {
        onProgress?.(++done, ids.length);
        return p;
      }),
    ),
  );
  persistCache();
  return results.filter((p): p is Pokemon => p !== null);
}

/** True when this id is already cached (lets the loader skip throttling). */
export const isCached = (id: number): boolean => !!getCache().byId[id];
