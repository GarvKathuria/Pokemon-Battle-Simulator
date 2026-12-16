import { describe, expect, it } from "vitest";
import { getGen, getMoves, MOVE_POOL } from "./constants";
import { CHALLENGE_POOL, getDailyChallenges, WEATHER_MULT, WEATHERS } from "./effects";
import { EXP_TO_LEVEL, LEVEL_FROM_EXP, STORY_GYMS } from "./story";

describe("generations", () => {
  it("maps national dex ids to generations", () => {
    expect(getGen(25).g).toBe(1);
    expect(getGen(387).g).toBe(4);
    expect(getGen(1010).g).toBe(9);
  });
});

describe("moves", () => {
  it("gives every type exactly 4 moves of that type", () => {
    for (const [type, pool] of Object.entries(MOVE_POOL)) {
      expect(pool).toHaveLength(4);
      for (const m of pool) expect(m.type).toBe(type);
    }
    expect(getMoves("unknown")).toEqual(MOVE_POOL.normal);
  });
});

describe("experience curve", () => {
  it("is monotonic and inverts correctly", () => {
    for (let l = 2; l <= 100; l++) {
      expect(EXP_TO_LEVEL(l)).toBeGreaterThan(EXP_TO_LEVEL(l - 1));
      expect(LEVEL_FROM_EXP(EXP_TO_LEVEL(l))).toBe(l);
    }
    expect(LEVEL_FROM_EXP(0)).toBe(1);
  });
});

describe("weather", () => {
  it("boosts and penalises the right types", () => {
    const rain = WEATHERS.find((w) => w.id === "rain")!;
    expect(WEATHER_MULT(rain, "water")).toBe(1.5);
    expect(WEATHER_MULT(rain, "fire")).toBe(0.5);
    expect(WEATHER_MULT(null, "fire")).toBe(1);
  });
});

describe("daily challenges", () => {
  it("returns 3 unique challenges, stable for a given day", () => {
    const day = new Date("2026-12-16");
    const a = getDailyChallenges(day);
    expect(a).toHaveLength(3);
    expect(new Set(a.map((c) => c.id)).size).toBe(3);
    expect(getDailyChallenges(day).map((c) => c.id)).toEqual(a.map((c) => c.id));
    for (const c of a) expect(CHALLENGE_POOL.some((p) => p.id === c.id)).toBe(true);
  });
});

describe("story mode", () => {
  it("has unique gym ids", () => {
    expect(new Set(STORY_GYMS.map((g) => g.id)).size).toBe(STORY_GYMS.length);
  });
});
