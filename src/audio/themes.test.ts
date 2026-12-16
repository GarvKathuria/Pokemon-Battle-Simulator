import { describe, expect, it } from "vitest";
import { MODES } from "../data/constants";
import { themeForScreen } from "./music";
import { compileTheme, THEMES, type ThemeName } from "./themes";

describe("music themes", () => {
  it.each(Object.keys(THEMES) as ThemeName[])("%s compiles with aligned tracks", (name) => {
    const t = compileTheme(THEMES[name]);
    expect(t.steps % 16).toBe(0); // whole bars
    expect(t.byStep.flat().length).toBeGreaterThan(10);
    for (const ev of t.byStep.flat()) for (const m of ev.midi) expect(Number.isFinite(m)).toBe(true);
  });
});

describe("themeForScreen", () => {
  it("matches each scene", () => {
    expect(themeForScreen(MODES.HOME)).toBe("home");
    expect(themeForScreen(MODES.CHAR)).toBe("title");
    expect(themeForScreen(MODES.SHOP)).toBe("shop");
    expect(themeForScreen(MODES.HEAL)).toBe("heal");
    expect(themeForScreen(MODES.DEX)).toBe("explore");
    expect(themeForScreen(MODES.BATTLE)).toBe("battle");
    expect(themeForScreen(MODES.BATTLE, { storyBattle: { id: 1 } })).toBe("boss");
    expect(themeForScreen(MODES.BATTLE, { legendary: true })).toBe("boss");
    expect(themeForScreen(MODES.OVER, { winner: "player" })).toBe("victory");
    expect(themeForScreen(MODES.OVER, { winner: "enemy" })).toBe("defeat");
  });

  it("gives every screen a theme", () => {
    for (const m of Object.values(MODES)) expect(THEMES[themeForScreen(m)]).toBeDefined();
  });
});

describe("looping", () => {
  it("every screen theme loops, and jingles hand off to a looping theme", () => {
    for (const [name, t] of Object.entries(THEMES)) {
      if (t.loop) continue;
      expect(t.then, `${name} must continue into a loop`).toBeDefined();
      expect(THEMES[t.then!].loop).toBe(true);
    }
  });

  it("tracks end exactly on a bar line so the loop seam stays in time", () => {
    for (const t of Object.values(THEMES)) {
      const c = compileTheme(t);
      expect(c.steps % 16).toBe(0);
    }
  });
});
