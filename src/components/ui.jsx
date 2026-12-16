import { useEffect, useState } from "react";
import { TC } from "../data/constants";

// ══════════════════════════════════════════════════════════════════════
//  UI COMPONENTS
// ══════════════════════════════════════════════════════════════════════
export function Badge({ type, small }) {
  const fs = small ? "clamp(8px,1.4vw,10px)" : "clamp(9px,1.6vw,12px)";
  return (
    <span
      style={{
        background: TC[type] || "#888",
        color: "#fff",
        fontSize: fs,
        padding: "2px 7px",
        borderRadius: 10,
        textTransform: "uppercase",
        letterSpacing: "0.5px",
        fontWeight: 700,
        fontFamily: "'Press Start 2P',monospace",
        textShadow: "0 1px 3px rgba(0,0,0,0.5)",
        display: "inline-block",
      }}
    >
      {type}
    </span>
  );
}

export function HPBar({ cur, max }) {
  const pct = Math.max(0, (cur / max) * 100);
  const col = pct > 50 ? "#4CAF50" : pct > 25 ? "#FFC107" : "#f44336";
  return (
    <div
      style={{
        width: "100%",
        background: "rgba(0,0,0,0.5)",
        borderRadius: 4,
        height: 10,
        overflow: "hidden",
        border: "1px solid rgba(255,255,255,0.08)",
      }}
    >
      <div
        style={{
          width: `${pct}%`,
          background: col,
          height: "100%",
          transition: "width 0.6s cubic-bezier(0.25,0.46,0.45,0.94)",
          boxShadow: `0 0 10px ${col}cc`,
        }}
      />
    </div>
  );
}

export function PokemonSprite({ id, isPlayer, shake, hit, faint, isMega, isGiga, megaSlug }) {
  // Gen 9 IDs (906+) have no animated or back sprites — go straight to static
  const isGen9 = id >= 906;

  const animUrl = isPlayer
    ? isGen9
      ? `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${id}.png`
      : `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/back/${id}.png`
    : isGen9
      ? `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${id}.png`
      : `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/versions/generation-v/black-white/animated/${id}.gif`;

  // Fallback 1: official-artwork (works for all gens)
  const fallback1Url = `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${id}.png`;
  // Fallback 2: plain static sprite
  const normalUrl = `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${id}.png`;

  const megaUrl = megaSlug ? `https://img.pokemondb.net/sprites/x-y/normal/${megaSlug}.png` : fallback1Url;

  const gigaUrl = id
    ? `https://img.pokemondb.net/sprites/sword-shield/normal/${
        id === 6
          ? "charizard-giga"
          : id === 25
            ? "pikachu-giga"
            : id === 143
              ? "snorlax-giga"
              : id === 131
                ? "lapras-giga"
                : id === 94
                  ? "gengar-giga"
                  : id === 68
                    ? "machamp-giga"
                    : id === 99
                      ? "kingler-giga"
                      : id === 569
                        ? "garbodor-giga"
                        : id === 823
                          ? "corviknight-giga"
                          : id === 826
                            ? "hatterene-giga"
                            : id === 834
                              ? "drednaw-giga"
                              : id === 844
                                ? "sandaconda-giga"
                                : id === 851
                                  ? "centiskorch-giga"
                                  : id === 858
                                    ? "hatterene-giga"
                                    : id === 861
                                      ? "grimmsnarl-giga"
                                      : id === 869
                                        ? "alcremie-giga"
                                        : id === 884
                                          ? "duraludon-giga"
                                          : id === 892
                                            ? "urshifu-giga"
                                            : id === 898
                                              ? "calyrex-giga"
                                              : "charizard-giga"
      }.png`
    : fallback1Url;

  const [src, setSrc] = useState(isMega ? megaUrl : isGiga ? gigaUrl : animUrl);
  const [errCount, setErrCount] = useState(0);

  useEffect(() => {
    setErrCount(0);
    setSrc(isMega ? megaUrl : isGiga ? gigaUrl : animUrl);
  }, [isMega, isGiga, megaSlug, id]);

  function onErr() {
    setErrCount((n) => {
      if (n === 0) {
        setSrc(fallback1Url);
        return 1;
      }
      if (n === 1) {
        setSrc(normalUrl);
        return 2;
      }
      return 2; // give up
    });
  }

  // Soft ground shadow only — no glow halo tracing the sprite outline
  let filter = "drop-shadow(0 10px 6px rgba(0,0,0,0.35))";
  if (faint) filter = "grayscale(1) brightness(0.1)";
  else if (hit) filter = "brightness(10) saturate(0)";
  else if (isGiga)
    filter = "drop-shadow(0 0 30px #FFD54F) drop-shadow(0 0 60px #FF6B35) brightness(1.25) saturate(1.3)";
  else if (isMega)
    filter =
      "drop-shadow(0 0 28px #7C4DFF) drop-shadow(0 0 55px #F06292) drop-shadow(0 0 10px #fff) brightness(1.25)";

  const gigaScale = isGiga ? (isPlayer ? 2.3 : 2.0) : isPlayer ? 1.65 : 1.42;

  let animation = "floatMon 2.2s ease-in-out infinite";
  if (shake) animation = isPlayer ? "shakeBack 0.42s ease" : "shake 0.42s ease";
  else if (faint) animation = "faintAnim 0.65s ease forwards";
  else if (isGiga) animation = "floatGiga 1.8s ease-in-out infinite";
  else if (isMega) animation = "floatMega 1.5s ease-in-out infinite";

  return (
    <img
      src={src}
      alt=""
      onError={onErr}
      style={{
        width: isPlayer ? 112 : 100,
        imageRendering: "pixelated",
        filter,
        transform: isPlayer ? `scaleX(-1) scale(${gigaScale})` : `scale(${gigaScale})`,
        transition: "filter 0.2s linear, transform 0.5s cubic-bezier(0.34,1.56,0.64,1)",
        animation,
      }}
    />
  );
}
