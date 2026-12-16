import { MODES, type Mode } from "../data/constants";
import type { ThemeName } from "./themes";

export interface MusicContext {
  winner?: string | null;
  /** Fighting a gym leader / Elite 4 / champion in story mode. */
  storyBattle?: unknown;
  /** The opponent is a legendary Pokémon. */
  legendary?: boolean;
}

/** Which theme plays on which screen — the single source of truth for music. */
export function themeForScreen(screen: Mode | string, ctx: MusicContext = {}): ThemeName {
  switch (screen) {
    case MODES.CHAR:
    case MODES.STARTER:
      return "title";
    case MODES.SELECT:
    case MODES.UNLOCK:
    case MODES.DEX:
    case MODES.CHALLENGES:
    case MODES.CARD:
    case MODES.MP_SOON:
      return "explore";
    case MODES.TEAM:
      return "team";
    case MODES.SHOP:
      return "shop";
    case MODES.HEAL:
      return "heal";
    case MODES.STORY:
      return "story";
    case MODES.BATTLE:
    case MODES.MP:
    case MODES.WAIT:
      return ctx.storyBattle || ctx.legendary ? "boss" : "battle";
    case MODES.OVER:
      return ctx.winner === "player" ? "victory" : "defeat";
    case MODES.HOME:
    case MODES.HISTORY:
    case MODES.PROFILE:
    default:
      return "home";
  }
}
