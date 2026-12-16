// ── Battle History Screen ─────────────────────────────────
export function HistoryScreen({ history, onBack }) {
  return (
    <div style={{ width: "100%", maxWidth: 600 }}>
      <div style={{ textAlign: "center", marginBottom: 20 }}>
        <div style={{ fontSize: "24px", marginBottom: 6 }}>📜</div>
        <div
          style={{
            color: "#FFD54F",
            fontSize: "13px",
            fontFamily: "'Press Start 2P',monospace",
            marginBottom: 4,
          }}
        >
          BATTLE HISTORY
        </div>
        <div style={{ color: "#333", fontSize: "8px", fontFamily: "'Press Start 2P',monospace" }}>
          Last {history.length} battles
        </div>
      </div>
      {history.length === 0 ? (
        <div
          style={{
            textAlign: "center",
            background: "rgba(255,255,255,0.02)",
            border: "1px solid rgba(255,255,255,0.06)",
            borderRadius: 14,
            padding: 32,
          }}
        >
          <div style={{ fontSize: "32px", marginBottom: 8 }}>⚔️</div>
          <div style={{ color: "#333", fontSize: "9px", fontFamily: "'Press Start 2P',monospace" }}>
            No battles yet!
          </div>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {history.map((r) => (
            <div
              key={r.id}
              style={{
                background: "rgba(10,10,28,0.98)",
                border: `1.5px solid ${r.winner === "player" ? "rgba(76,175,80,0.3)" : "rgba(244,67,54,0.3)"}`,
                borderRadius: 12,
                padding: "12px 16px",
                display: "flex",
                alignItems: "center",
                gap: 12,
                flexWrap: "wrap",
              }}
            >
              <div style={{ fontSize: "24px" }}>{r.winner === "player" ? "🏆" : "💀"}</div>
              <div style={{ display: "flex", alignItems: "center", gap: 8, flex: 1 }}>
                <img
                  src={`https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${r.pId}.png`}
                  style={{ width: 36, imageRendering: "pixelated" }}
                />
                <div>
                  <div
                    style={{
                      color: "#fff",
                      fontSize: "9px",
                      fontFamily: "'Press Start 2P',monospace",
                      textTransform: "capitalize",
                    }}
                  >
                    {r.pName} <span style={{ color: "#FFD54F" }}>Lv{r.pLevel}</span>
                  </div>
                  <div
                    style={{
                      color: "#444",
                      fontSize: "7px",
                      fontFamily: "'Press Start 2P',monospace",
                      marginTop: 2,
                    }}
                  >
                    vs
                  </div>
                  <div
                    style={{
                      color: "#ccc",
                      fontSize: "9px",
                      fontFamily: "'Press Start 2P',monospace",
                      textTransform: "capitalize",
                    }}
                  >
                    {r.eName}
                  </div>
                </div>
              </div>
              <div style={{ textAlign: "right" }}>
                <div
                  style={{
                    color: r.winner === "player" ? "#4CAF50" : "#f44336",
                    fontSize: "9px",
                    fontFamily: "'Press Start 2P',monospace",
                  }}
                >
                  {r.winner === "player" ? "WIN" : "LOSS"}
                </div>
                <div
                  style={{
                    color: "#333",
                    fontSize: "7px",
                    fontFamily: "'Press Start 2P',monospace",
                    marginTop: 2,
                  }}
                >
                  {r.turns} turns
                </div>
                <div style={{ color: "#222", fontSize: "7px", fontFamily: "'Press Start 2P',monospace" }}>
                  {r.date}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
