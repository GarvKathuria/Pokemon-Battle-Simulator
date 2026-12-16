import { describe, expect, it } from "vitest";
import { LEGENDARY_BOOST, toBattlePokemon, type ApiPokemon } from "./pokeapi";

const api = (id: number, types: string[]): ApiPokemon => ({
  id,
  name: `mon-${id}`,
  types: types.map((name) => ({ type: { name } })),
  stats: [
    { base_stat: 100, stat: { name: "hp" } },
    { base_stat: 80, stat: { name: "attack" } },
    { base_stat: 60, stat: { name: "defense" } },
    { base_stat: 90, stat: { name: "speed" } },
  ],
});

describe("toBattlePokemon", () => {
  it("maps stats, types and moves", () => {
    const p = toBattlePokemon(api(6, ["fire", "flying"]));
    expect(p).toMatchObject({ id: 6, hp: 100, attack: 80, defense: 60, speed: 90, legendary: false });
    expect(p.types).toEqual(["fire", "flying"]);
    expect(p.moves.every((m) => m.type === "fire")).toBe(true);
    expect(p.canMega).toBe(true);
    expect(p.canGiga).toBe(true);
  });

  it("boosts legendaries", () => {
    const p = toBattlePokemon(api(150, ["psychic"]));
    expect(p.legendary).toBe(true);
    expect(p.hp).toBe(Math.floor(100 * LEGENDARY_BOOST));
  });
});
