import { describe, expect, it } from "vitest";
import { POKEMON_TYPES } from "../types";
import { TYPE_CHART } from "../data/constants";
import { calcDmg, genRoomCode, getEff, scaleStat } from "./combat";

const fixed = (v: number) => () => v;

describe("getEff", () => {
  it("applies super effective, resisted and immune multipliers", () => {
    expect(getEff("water", ["fire"])).toBe(2);
    expect(getEff("fire", ["water"])).toBe(0.5);
    expect(getEff("electric", ["ground"])).toBe(0);
    expect(getEff("normal", ["normal"])).toBe(1);
  });

  it("stacks across dual types", () => {
    expect(getEff("ice", ["dragon", "flying"])).toBe(4); // e.g. Dragonite
    expect(getEff("grass", ["fire", "flying"])).toBe(0.25); // e.g. Charizard
  });

  it("covers bug, flying and rock attacks", () => {
    expect(getEff("bug", ["psychic"])).toBe(2);
    expect(getEff("flying", ["fighting"])).toBe(2);
    expect(getEff("rock", ["fire", "flying"])).toBe(4);
  });

  it("has an attacking row for every type", () => {
    for (const t of POKEMON_TYPES) expect(TYPE_CHART[t], t).toBeDefined();
  });
});

describe("scaleStat", () => {
  it("matches the main-series formula", () => {
    expect(scaleStat(100, 50)).toBe(160);
    expect(scaleStat(0, 1)).toBe(11);
  });
});

describe("calcDmg", () => {
  const attacker = { types: ["fire" as const], attack: 100 };
  const defender = { types: ["grass" as const], defense: 100 };
  const move = { type: "fire" as const, power: 90 };

  it("is deterministic with an injected rng", () => {
    const a = calcDmg(attacker, move, defender, 50, fixed(0.5));
    const b = calcDmg(attacker, move, defender, 50, fixed(0.5));
    expect(a).toEqual(b);
    expect(a.eff).toBe(2);
  });

  it("applies STAB (×1.5)", () => {
    const stab = calcDmg(attacker, move, { types: ["normal"], defense: 100 }, 50, fixed(1)).dmg;
    const noStab = calcDmg(
      { types: ["water"], attack: 100 },
      move,
      { types: ["normal"], defense: 100 },
      50,
      fixed(1),
    ).dmg;
    expect(stab / noStab).toBeCloseTo(1.5, 1);
  });

  it("always deals at least 1 damage, even to immune targets", () => {
    expect(calcDmg(attacker, { type: "normal", power: 40 }, { types: ["ghost"] }, 5, fixed(0)).dmg).toBe(1);
  });

  it("random roll stays within 85–100%", () => {
    const lo = calcDmg(attacker, move, defender, 50, fixed(0)).dmg;
    const hi = calcDmg(attacker, move, defender, 50, fixed(0.9999)).dmg;
    expect(lo / hi).toBeGreaterThanOrEqual(0.84);
    expect(lo).toBeLessThanOrEqual(hi);
  });
});

describe("genRoomCode", () => {
  it("returns 6 unambiguous characters", () => {
    const code = genRoomCode();
    expect(code).toMatch(/^[A-HJ-NP-Z2-9]{6}$/);
  });
});
