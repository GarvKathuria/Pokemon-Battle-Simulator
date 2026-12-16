// ══════════════════════════════════════════════════════════════════════
//  DAILY CHALLENGES SCREEN
// ══════════════════════════════════════════════════════════════════════
export function DailyChallengesScreen({ challenges, onClose }) {
  const totalReward = challenges.reduce((a, c) => a + (c.done ? c.reward : 0), 0);
  const remaining = challenges.filter((c) => !c.done).length;
  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.94)",
        zIndex: 400,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "16px",
      }}
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          background: "linear-gradient(160deg,#0a0a22,#04040e)",
          border: "2px solid rgba(255,213,79,0.3)",
          borderRadius: 20,
          padding: "28px 24px",
          maxWidth: 440,
          width: "100%",
          boxShadow: "0 0 60px rgba(255,213,79,0.1)",
        }}
      >
        <div style={{ textAlign: "center", marginBottom: 20 }}>
          <div
            style={{
              fontFamily: "'Press Start 2P',monospace",
              fontSize: "14px",
              color: "#FFD54F",
              marginBottom: 4,
            }}
          >
            📅 DAILY CHALLENGES
          </div>
          <div
            style={{
              fontFamily: "'Press Start 2P',monospace",
              fontSize: "8px",
              color: "#333",
              marginBottom: 8,
            }}
          >
            Resets at midnight · {remaining} remaining
          </div>
          {totalReward > 0 && (
            <div style={{ fontFamily: "'Press Start 2P',monospace", fontSize: "9px", color: "#4CAF50" }}>
              +{totalReward}🪙 earned today!
            </div>
          )}
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 20 }}>
          {challenges.map((ch, i) => (
            <div
              key={i}
              style={{
                background: ch.done ? "rgba(76,175,80,0.08)" : "rgba(255,255,255,0.025)",
                border: `1.5px solid ${ch.done ? "rgba(76,175,80,0.4)" : "rgba(255,255,255,0.07)"}`,
                borderRadius: 12,
                padding: "12px 16px",
                display: "flex",
                alignItems: "center",
                gap: 12,
                transition: "all 0.2s",
              }}
            >
              <div style={{ fontSize: "22px", minWidth: 28 }}>{ch.done ? "✅" : ch.icon}</div>
              <div style={{ flex: 1 }}>
                <div
                  style={{
                    fontFamily: "'Press Start 2P',monospace",
                    fontSize: "9px",
                    color: ch.done ? "#4CAF50" : "#ccc",
                    marginBottom: 4,
                    textDecoration: ch.done ? "line-through" : "none",
                  }}
                >
                  {ch.desc}
                </div>
                {/* Progress bar for count goals */}
                {ch.countGoal && !ch.done && (
                  <div
                    style={{
                      background: "rgba(255,255,255,0.06)",
                      borderRadius: 3,
                      height: 5,
                      overflow: "hidden",
                      marginBottom: 3,
                    }}
                  >
                    <div
                      style={{
                        width: `${Math.min(100, ((ch.progress || 0) / ch.countGoal) * 100)}%`,
                        background: "#FFD54F",
                        height: "100%",
                        borderRadius: 3,
                        transition: "width 0.4s",
                      }}
                    />
                  </div>
                )}
                {ch.countGoal && (
                  <div style={{ fontFamily: "'Press Start 2P',monospace", fontSize: "7px", color: "#444" }}>
                    {ch.progress || 0}/{ch.countGoal}
                  </div>
                )}
              </div>
              <div style={{ textAlign: "right" }}>
                <div
                  style={{
                    fontFamily: "'Press Start 2P',monospace",
                    fontSize: "9px",
                    color: ch.done ? "#4CAF50" : "#FFD54F",
                  }}
                >
                  +{ch.reward}
                </div>
                <div style={{ fontFamily: "'Press Start 2P',monospace", fontSize: "7px", color: "#333" }}>
                  🪙
                </div>
              </div>
            </div>
          ))}
        </div>
        <button
          onClick={onClose}
          style={{
            width: "100%",
            background: "rgba(255,213,79,0.07)",
            border: "1px solid rgba(255,213,79,0.25)",
            borderRadius: 10,
            padding: "11px",
            color: "#FFD54F",
            cursor: "pointer",
            fontFamily: "'Press Start 2P',monospace",
            fontSize: "10px",
          }}
        >
          CLOSE
        </button>
      </div>
    </div>
  );
}
