import { Badge } from "./ui";
import { GIGANTAMAX_IDS, LEGENDARY_IDS, MEGA_MAP, TC, getGen } from "../data/constants";

// ══════════════════════════════════════════════════════════════════════
//  POKÉMON SELECT CARD
// ══════════════════════════════════════════════════════════════════════
export function PokemonCard({ mon, onSelect, selected, unlocked, coins, onUnlock, cost, shopMode = false }) {
  const col = TC[mon.types[0]] || "#888";
  const isLeg = LEGENDARY_IDS.has(mon.id);
  const isMega = !!MEGA_MAP[mon.id];
  const isGiga = GIGANTAMAX_IDS.has(mon.id);
  const gen = getGen(mon.id);
  const canAfford = (coins || 0) >= cost;
  const locked = !unlocked;

  return (
    <div
      onClick={() => {
        if (!locked && !shopMode) onSelect(mon);
      }}
      style={{
        background: locked
          ? shopMode
            ? "rgba(6,6,18,0.9)"
            : "rgba(4,4,12,0.8)"
          : selected
            ? "rgba(255,213,79,0.12)"
            : `linear-gradient(160deg,rgba(14,14,36,0.98),rgba(6,6,20,0.99))`,
        border: selected
          ? `2px solid #FFD54F`
          : locked
            ? `1px solid rgba(255,255,255,0.05)`
            : `1.5px solid ${isLeg ? "#FFD54F55" : isMega ? "#CE93D855" : `${col}33`}`,
        borderRadius: 14,
        padding: "clamp(10px,2vw,14px) clamp(8px,1.5vw,12px)",
        cursor: locked && !shopMode ? "default" : "pointer",
        transition: "all 0.18s",
        textAlign: "center",
        boxShadow: selected
          ? "0 0 28px rgba(255,213,79,0.3)"
          : isLeg
            ? "0 2px 18px rgba(255,213,79,0.1)"
            : "none",
        position: "relative",
        filter: locked && !shopMode ? "grayscale(0.8) brightness(0.4)" : "none",
      }}
    >
      {/* Badges */}
      {isLeg && (
        <div style={{ position: "absolute", top: 5, left: 5, fontSize: "clamp(9px,1.8vw,12px)" }}>⭐</div>
      )}
      {isMega && (
        <div
          style={{ position: "absolute", top: isLeg ? 20 : 5, left: 5, fontSize: "clamp(9px,1.8vw,12px)" }}
        >
          💎
        </div>
      )}
      {isGiga && (
        <div
          style={{
            position: "absolute",
            top: 5,
            right: selected ? 22 : 5,
            fontSize: "clamp(9px,1.8vw,12px)",
          }}
        >
          ⭕
        </div>
      )}
      {selected && (
        <div style={{ position: "absolute", top: 5, right: 5, fontSize: "clamp(12px,2vw,16px)" }}>✅</div>
      )}
      <div
        style={{
          position: "absolute",
          top: 5,
          right: isGiga || selected ? 22 : 5,
          fontSize: "clamp(6px,1vw,8px)",
          color: gen.col,
          fontFamily: "'Press Start 2P',monospace",
          opacity: 0.8,
        }}
      >
        G{gen.g}
      </div>

      {/* Sprite */}
      <div style={{ position: "relative", display: "inline-block" }}>
        <img
          src={`https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${mon.id}.png`}
          style={{
            width: "clamp(64px,11vw,84px)",
            imageRendering: "pixelated",
            filter: `drop-shadow(0 0 8px ${col}88)`,
            display: "block",
          }}
        />
        {locked && shopMode && (
          <div
            style={{
              position: "absolute",
              inset: 0,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              background: "rgba(0,0,0,0.6)",
              borderRadius: 8,
            }}
          >
            <span style={{ fontSize: "clamp(14px,2.5vw,20px)" }}>🔒</span>
          </div>
        )}
      </div>

      {/* Name — large and clearly readable */}
      <div
        style={{
          fontFamily: "'Press Start 2P',monospace",
          fontSize: "clamp(9px,1.8vw,13px)",
          color: locked && !shopMode ? "#444" : "#fff",
          marginBottom: 3,
          textTransform: "capitalize",
          lineHeight: 1.5,
          wordBreak: "break-word",
          marginTop: 4,
        }}
      >
        {mon.name}
      </div>
      <div
        style={{
          fontFamily: "'Press Start 2P',monospace",
          fontSize: "clamp(7px,1.2vw,9px)",
          color: "#2a2a4a",
          marginBottom: 5,
        }}
      >
        #{String(mon.id).padStart(3, "0")}
      </div>
      <div
        style={{
          display: "flex",
          gap: 3,
          justifyContent: "center",
          flexWrap: "wrap",
          marginBottom: shopMode && locked ? 6 : 0,
        }}
      >
        {mon.types.map((t) => (
          <Badge key={t} type={t} small />
        ))}
      </div>

      {/* Shop mode: unlock button */}
      {shopMode && locked && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            onUnlock(mon);
          }}
          disabled={!canAfford}
          style={{
            marginTop: 8,
            width: "100%",
            background: canAfford ? "rgba(255,213,79,0.15)" : "rgba(255,255,255,0.02)",
            border: `1.5px solid ${canAfford ? "rgba(255,213,79,0.5)" : "rgba(255,255,255,0.06)"}`,
            borderRadius: 8,
            padding: "clamp(6px,1.2vw,9px)",
            color: canAfford ? "#FFD54F" : "#333",
            cursor: canAfford ? "pointer" : "not-allowed",
            fontFamily: "'Press Start 2P',monospace",
            fontSize: "clamp(8px,1.4vw,10px)",
            lineHeight: 1.5,
          }}
        >
          🔓 {cost}🪙
        </button>
      )}
      {shopMode && !locked && (
        <div
          style={{
            marginTop: 6,
            color: "#4CAF50",
            fontSize: "clamp(7px,1.2vw,9px)",
            fontFamily: "'Press Start 2P',monospace",
          }}
        >
          ✅ OWNED
        </div>
      )}
    </div>
  );
}
