import { useState } from "react";
import { Badge } from "../components/ui";
import { GENS, STARTER_CHOICES, TC, getGen } from "../data/constants";

export function StarterScreen({ onDone, allPokemon, onBack }) {
  const [chosen, setChosen] = useState(null);
  const [genFilt, setGenFilt] = useState("all");
  const allStarters = allPokemon.filter((p) => STARTER_CHOICES.some((s) => s.id === p.id));
  const starters =
    genFilt === "all"
      ? allStarters
      : allStarters.filter((p) => {
          const sc = STARTER_CHOICES.find((s) => s.id === p.id);
          const gen = getGen(p.id);
          return genFilt === "all" || String(gen.g) === genFilt;
        });
  const GEN_LABELS = {
    1: "Kanto",
    2: "Johto",
    3: "Hoenn",
    4: "Sinnoh",
    5: "Unova",
    6: "Kalos",
    7: "Alola",
    8: "Galar",
    9: "Paldea",
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        background: "#05050d",
        padding: "20px",
      }}
    >
      {/* Back button for guests */}
      {onBack && (
        <div style={{ position: "fixed", top: 14, left: 14, zIndex: 100 }}>
          <button
            onClick={onBack}
            className="btn"
            style={{
              background: "rgba(255,255,255,0.04)",
              border: "1px solid rgba(255,255,255,0.12)",
              borderRadius: 9,
              padding: "7px 14px",
              color: "#888",
              cursor: "pointer",
              fontFamily: "'Press Start 2P',monospace",
              fontSize: "clamp(9px,1.8vw,12px)",
              display: "flex",
              alignItems: "center",
              gap: 5,
            }}
          >
            ← LOGIN
          </button>
        </div>
      )}
      <div
        style={{
          fontSize: "clamp(11px,2.5vw,15px)",
          fontFamily: "'Press Start 2P',monospace",
          color: "#FFD54F",
          marginBottom: 6,
          textAlign: "center",
        }}
      >
        🌟 CHOOSE YOUR STARTER!
      </div>
      <div
        style={{
          fontSize: "clamp(8px,1.5vw,10px)",
          fontFamily: "'Press Start 2P',monospace",
          color: "#555",
          marginBottom: 16,
          textAlign: "center",
        }}
      >
        Your partner Pokémon — choose wisely!
      </div>

      {/* Gen filter tabs */}
      <div style={{ display: "flex", gap: 4, marginBottom: 16, flexWrap: "wrap", justifyContent: "center" }}>
        <button
          onClick={() => setGenFilt("all")}
          style={{
            padding: "6px 10px",
            background: genFilt === "all" ? "rgba(255,213,79,0.2)" : "rgba(255,255,255,0.04)",
            border: `1px solid ${genFilt === "all" ? "rgba(255,213,79,0.5)" : "rgba(255,255,255,0.08)"}`,
            borderRadius: 7,
            color: genFilt === "all" ? "#FFD54F" : "#444",
            cursor: "pointer",
            fontFamily: "'Press Start 2P',monospace",
            fontSize: "clamp(7px,1.3vw,9px)",
          }}
        >
          ALL
        </button>
        {Object.entries(GEN_LABELS).map(([g, label]) => {
          const col = GENS[+g]?.col || "#888";
          return (
            <button
              key={g}
              onClick={() => setGenFilt(g)}
              style={{
                padding: "6px 10px",
                background: genFilt === g ? `${col}28` : "rgba(255,255,255,0.04)",
                border: `1px solid ${genFilt === g ? col + "66" : "rgba(255,255,255,0.08)"}`,
                borderRadius: 7,
                color: genFilt === g ? col : "#333",
                cursor: "pointer",
                fontFamily: "'Press Start 2P',monospace",
                fontSize: "clamp(7px,1.3vw,9px)",
              }}
            >
              G{g}
            </button>
          );
        })}
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill,minmax(110px,1fr))",
          gap: 10,
          maxWidth: 820,
          width: "100%",
          marginBottom: 24,
        }}
      >
        {starters.map((p) => {
          const c = TC[p.types[0]] || "#888";
          const sel = chosen?.id === p.id;
          const gen = getGen(p.id);
          return (
            <div
              key={p.id}
              onClick={() => setChosen(p)}
              style={{
                background: sel
                  ? `linear-gradient(160deg,rgba(255,213,79,0.15),rgba(255,107,53,0.1))`
                  : "rgba(10,10,24,0.98)",
                border: `2px solid ${sel ? "#FFD54F" : `${c}33`}`,
                borderRadius: 14,
                padding: "12px 8px",
                cursor: "pointer",
                textAlign: "center",
                transition: "all 0.18s",
                boxShadow: sel ? "0 0 30px rgba(255,213,79,0.3)" : "none",
                transform: sel ? "scale(1.06)" : "scale(1)",
                position: "relative",
              }}
            >
              <div
                style={{
                  position: "absolute",
                  top: 4,
                  right: 4,
                  fontSize: "7px",
                  color: gen.col,
                  fontFamily: "'Press Start 2P',monospace",
                }}
              >
                G{gen.g}
              </div>
              <img
                src={`https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${p.id}.png`}
                style={{ width: 64, imageRendering: "pixelated", filter: `drop-shadow(0 0 8px ${c}99)` }}
              />
              <div
                style={{
                  fontFamily: "'Press Start 2P',monospace",
                  fontSize: "clamp(8px,1.6vw,10px)",
                  color: "#fff",
                  marginBottom: 4,
                  textTransform: "capitalize",
                }}
              >
                {p.name}
              </div>
              <div style={{ display: "flex", gap: 3, justifyContent: "center", flexWrap: "wrap" }}>
                {p.types.map((t) => (
                  <Badge key={t} type={t} small />
                ))}
              </div>
              {sel && <div style={{ marginTop: 5, fontSize: "14px" }}>✅</div>}
            </div>
          );
        })}
      </div>

      <button
        onClick={() => {
          if (chosen) onDone(chosen);
        }}
        disabled={!chosen}
        style={{
          background: chosen
            ? "linear-gradient(135deg,rgba(76,175,80,0.3),rgba(79,195,247,0.2))"
            : "rgba(255,255,255,0.03)",
          border: `1.5px solid ${chosen ? "rgba(76,175,80,0.6)" : "rgba(255,255,255,0.1)"}`,
          borderRadius: 12,
          padding: "14px 36px",
          color: chosen ? "#fff" : "#444",
          cursor: chosen ? "pointer" : "not-allowed",
          fontFamily: "'Press Start 2P',monospace",
          fontSize: "12px",
          transition: "all 0.2s",
        }}
      >
        {chosen ? `I CHOOSE ${chosen.name.toUpperCase()}! →` : "← Select a starter"}
      </button>
    </div>
  );
}
