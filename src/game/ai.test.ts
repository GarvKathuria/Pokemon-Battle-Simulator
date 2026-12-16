import { describe, expect, it } from "vitest";
import type { Move } from "../types";
import { aiPickMove } from "./ai";

const moves: Move[] = [
  { name: "Tackle", type: "normal", power: 40 },
  { name: "Surf", type: "water", power: 90 },
  { name: "Thunderbolt", type: "electric", power: 90 },
];
const enemy = { moves, types: ["water" as const], attack: 80 };

describe("aiPickMove", () => {
  // rng of 0.99 skips the 25% random-pick branch
  const smart = () => 0.99;

  it("prefers super-effective moves", () => {
    expect(aiPickMove(enemy, { types: ["fire"], defense: 80 }, null, null, smart).name).toBe("Surf");
    expect(aiPickMove(enemy, { types: ["water"], defense: 80 }, null, null, smart).name).toBe("Thunderbolt");
  });

  it("never picks a move the target is immune to when it has alternatives", () => {
    const pick = aiPickMove(enemy, { types: ["ground"], defense: 80 }, null, null, smart);
    expect(pick.name).not.toBe("Thunderbolt");
  });

  it("sometimes picks randomly", () => {
    const pick = aiPickMove(enemy, { types: ["fire"], defense: 80 }, null, null, () => 0);
    expect(pick.name).toBe("Tackle");
  });
});
