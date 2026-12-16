import { useState } from "react";

// ── Trade Screen ──────────────────────────────────────────
export function TradeScreen({ allPokemon, unlockedIds, starterPokemon, onTrade, profile }) {
  const [offering, setOffering] = useState(null);
  const [wanting, setWanting] = useState(null);
  const [confirm, setConfirm] = useState(false);

  // owned = pokemon the user has (starter + unlocked)
  const owned = allPokemon.filter((p) => unlockedIds.has(p.id) || starterPokemon?.id === p.id);
  // available = pokemon NOT owned yet, limited to first 80 to keep the list manageable
  const available = allPokemon
    .filter((p) => !unlockedIds.has(p.id) && starterPokemon?.id !== p.id)
    .slice(0, 80);

  const tradeCost = wanting ? (wanting.legendary ? 600 : wanting.canMega ? 400 : 200) : 0;
  const canAfford = (profile?.coins || 0) >= tradeCost;

  function doTrade() {
    if (!offering || !wanting) return;
    if (!canAfford) {
      alert(`Need ${tradeCost}🪙! You have ${profile?.coins || 0}🪙.`);
      return;
    }
    setConfirm(false);
    // Pass full pokemon objects — onTrade will re-fetch from allPokemon for safety
    onTrade(offering, wanting, tradeCost);
  }

  return (
    <div style={{ width: "100%", maxWidth: 720 }}>
      <div style={{ textAlign: "center", marginBottom: 20 }}>
        <div style={{ fontSize: "24px", marginBottom: 6 }}>🔄</div>
        <div
          style={{
            color: "#FFD54F",
            fontSize: "13px",
            fontFamily: "'Press Start 2P',monospace",
            marginBottom: 4,
          }}
        >
          TRADE CENTER
        </div>
        <div style={{ color: "#333", fontSize: "8px", fontFamily: "'Press Start 2P',monospace" }}>
          Give one of yours · Get one you want
        </div>
        <div
          style={{
            color: "#FFD54F",
            fontSize: "8px",
            fontFamily: "'Press Start 2P',monospace",
            marginTop: 4,
          }}
        >
          Balance: {profile?.coins || 0}🪙
        </div>
      </div>

      {/* Confirm dialog */}
      {confirm && offering && wanting && (
        <div
          style={{
            background: "rgba(0,0,0,0.9)",
            position: "fixed",
            inset: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 600,
          }}
          onClick={() => setConfirm(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: "#07070f",
              border: "1.5px solid rgba(255,213,79,0.4)",
              borderRadius: 16,
              padding: "24px 22px",
              maxWidth: 360,
              width: "100%",
              textAlign: "center",
            }}
          >
            <div style={{ fontSize: "18px", marginBottom: 10 }}>⇄</div>
            <div
              style={{
                fontFamily: "'Press Start 2P',monospace",
                fontSize: "10px",
                color: "#fff",
                marginBottom: 6,
              }}
            >
              Confirm Trade?
            </div>
            <div
              style={{
                display: "flex",
                justifyContent: "center",
                gap: 20,
                marginBottom: 14,
                alignItems: "center",
              }}
            >
              <div style={{ textAlign: "center" }}>
                <img
                  src={`https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${offering.id}.png`}
                  style={{ width: 52, imageRendering: "pixelated" }}
                />
                <div
                  style={{
                    color: "#f44336",
                    fontSize: "7px",
                    fontFamily: "'Press Start 2P',monospace",
                    textTransform: "capitalize",
                  }}
                >
                  {offering.name}
                </div>
                <div style={{ color: "#555", fontSize: "6px", fontFamily: "'Press Start 2P',monospace" }}>
                  YOU GIVE
                </div>
              </div>
              <div style={{ color: "#FFD54F", fontSize: "20px" }}>→</div>
              <div style={{ textAlign: "center" }}>
                <img
                  src={`https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${wanting.id}.png`}
                  style={{ width: 52, imageRendering: "pixelated" }}
                />
                <div
                  style={{
                    color: "#4CAF50",
                    fontSize: "7px",
                    fontFamily: "'Press Start 2P',monospace",
                    textTransform: "capitalize",
                  }}
                >
                  {wanting.name}
                </div>
                <div style={{ color: "#555", fontSize: "6px", fontFamily: "'Press Start 2P',monospace" }}>
                  YOU GET
                </div>
              </div>
            </div>
            <div
              style={{
                color: "#FFD54F",
                fontSize: "9px",
                fontFamily: "'Press Start 2P',monospace",
                marginBottom: 16,
              }}
            >
              Cost: {tradeCost}🪙
            </div>
            {!canAfford && (
              <div
                style={{
                  color: "#f44336",
                  fontSize: "8px",
                  fontFamily: "'Press Start 2P',monospace",
                  marginBottom: 10,
                }}
              >
                ⚠️ Not enough coins!
              </div>
            )}
            <div style={{ display: "flex", gap: 8 }}>
              <button
                onClick={() => setConfirm(false)}
                style={{
                  flex: 1,
                  background: "rgba(255,255,255,0.04)",
                  border: "1px solid rgba(255,255,255,0.1)",
                  borderRadius: 8,
                  padding: "10px",
                  color: "#666",
                  cursor: "pointer",
                  fontFamily: "'Press Start 2P',monospace",
                  fontSize: "9px",
                }}
              >
                CANCEL
              </button>
              <button
                onClick={doTrade}
                disabled={!canAfford}
                style={{
                  flex: 2,
                  background: canAfford ? "rgba(76,175,80,0.25)" : "rgba(255,255,255,0.03)",
                  border: `1.5px solid ${canAfford ? "rgba(76,175,80,0.6)" : "rgba(255,255,255,0.06)"}`,
                  borderRadius: 8,
                  padding: "10px",
                  color: canAfford ? "#4CAF50" : "#333",
                  cursor: canAfford ? "pointer" : "not-allowed",
                  fontFamily: "'Press Start 2P',monospace",
                  fontSize: "9px",
                }}
              >
                ✅ CONFIRM
              </button>
            </div>
          </div>
        </div>
      )}

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr auto 1fr",
          gap: 12,
          marginBottom: 16,
          alignItems: "start",
        }}
      >
        {/* Offering */}
        <div>
          <div
            style={{
              color: "#f44336",
              fontSize: "9px",
              fontFamily: "'Press Start 2P',monospace",
              marginBottom: 8,
              textAlign: "center",
            }}
          >
            YOU GIVE
          </div>
          {owned.length === 0 ? (
            <div
              style={{
                color: "#333",
                fontSize: "7px",
                fontFamily: "'Press Start 2P',monospace",
                textAlign: "center",
                padding: "16px 0",
              }}
            >
              No Pokémon owned yet!
            </div>
          ) : (
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill,minmax(70px,1fr))",
                gap: 6,
                maxHeight: 280,
                overflowY: "auto",
              }}
            >
              {owned.map((p) => (
                <div
                  key={p.id}
                  onClick={() => setOffering(offering?.id === p.id ? null : p)}
                  style={{
                    background: offering?.id === p.id ? "rgba(244,67,54,0.2)" : "rgba(10,10,28,0.98)",
                    border: `1.5px solid ${offering?.id === p.id ? "#f44336" : "rgba(255,255,255,0.06)"}`,
                    borderRadius: 9,
                    padding: "6px 4px",
                    cursor: "pointer",
                    textAlign: "center",
                    transition: "all 0.14s",
                  }}
                >
                  <img
                    src={`https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${p.id}.png`}
                    style={{ width: 44, imageRendering: "pixelated" }}
                  />
                  <div
                    style={{
                      color: "#ccc",
                      fontSize: "6px",
                      fontFamily: "'Press Start 2P',monospace",
                      textTransform: "capitalize",
                      lineHeight: 1.4,
                    }}
                  >
                    {p.name}
                  </div>
                  {starterPokemon?.id === p.id && (
                    <div
                      style={{ color: "#FFD54F", fontSize: "5px", fontFamily: "'Press Start 2P',monospace" }}
                    >
                      STARTER
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Arrow + Trade button */}
        <div style={{ textAlign: "center", paddingTop: 40 }}>
          <div style={{ fontSize: "24px" }}>⇄</div>
          {offering && wanting && (
            <div style={{ marginTop: 12 }}>
              <div
                style={{
                  color: canAfford ? "#FFD54F" : "#f44336",
                  fontSize: "7px",
                  fontFamily: "'Press Start 2P',monospace",
                  marginBottom: 6,
                }}
              >
                {tradeCost}🪙
              </div>
              <button
                onClick={() => setConfirm(true)}
                className="btn"
                style={{
                  background: "rgba(76,175,80,0.2)",
                  border: "1.5px solid rgba(76,175,80,0.5)",
                  borderRadius: 8,
                  padding: "8px 10px",
                  color: "#4CAF50",
                  cursor: "pointer",
                  fontFamily: "'Press Start 2P',monospace",
                  fontSize: "8px",
                }}
              >
                TRADE!
              </button>
            </div>
          )}
        </div>

        {/* Wanting */}
        <div>
          <div
            style={{
              color: "#4CAF50",
              fontSize: "9px",
              fontFamily: "'Press Start 2P',monospace",
              marginBottom: 8,
              textAlign: "center",
            }}
          >
            YOU GET
          </div>
          {available.length === 0 ? (
            <div
              style={{
                color: "#333",
                fontSize: "7px",
                fontFamily: "'Press Start 2P',monospace",
                textAlign: "center",
                padding: "16px 0",
              }}
            >
              All Pokémon already owned!
            </div>
          ) : (
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill,minmax(70px,1fr))",
                gap: 6,
                maxHeight: 280,
                overflowY: "auto",
              }}
            >
              {available.map((p) => (
                <div
                  key={p.id}
                  onClick={() => setWanting(wanting?.id === p.id ? null : p)}
                  style={{
                    background: wanting?.id === p.id ? "rgba(76,175,80,0.2)" : "rgba(10,10,28,0.98)",
                    border: `1.5px solid ${wanting?.id === p.id ? "#4CAF50" : "rgba(255,255,255,0.06)"}`,
                    borderRadius: 9,
                    padding: "6px 4px",
                    cursor: "pointer",
                    textAlign: "center",
                    transition: "all 0.14s",
                  }}
                >
                  <img
                    src={`https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${p.id}.png`}
                    style={{ width: 44, imageRendering: "pixelated" }}
                  />
                  <div
                    style={{
                      color: "#ccc",
                      fontSize: "6px",
                      fontFamily: "'Press Start 2P',monospace",
                      textTransform: "capitalize",
                      lineHeight: 1.4,
                    }}
                  >
                    {p.name}
                  </div>
                  <div
                    style={{ color: "#FFD54F", fontSize: "6px", fontFamily: "'Press Start 2P',monospace" }}
                  >
                    {p.legendary ? "⭐" : p.canMega ? "💎" : ""}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
