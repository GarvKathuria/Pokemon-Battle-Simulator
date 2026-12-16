import { useEffect, useState } from "react";

// ══════════════════════════════════════════════════════════════════════
//  MULTIPLAYER — FULL PAGE COMING SOON SCREEN
// ══════════════════════════════════════════════════════════════════════
export function MultiplayerComingSoonPage({ onBack }) {
  const [frame, setFrame] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setFrame((f) => f + 1), 100);
    return () => clearInterval(id);
  }, []);

  const glowPulse = 0.5 + 0.5 * Math.abs(Math.sin(frame * 0.05));
  const textPulse = 0.65 + 0.35 * Math.abs(Math.sin(frame * 0.035));
  const dots = ".".repeat(Math.floor(frame / 12) % 4);

  const auras = [0, 1, 2, 3, 4, 5].map((i) => ({
    x: 50 + Math.cos(frame * 0.012 + (i * Math.PI) / 3) * (20 + i * 5),
    y: 50 + Math.sin(frame * 0.016 + (i * Math.PI) / 3) * (14 + i * 2),
    color: [
      "rgba(124,77,255,",
      "rgba(79,195,247,",
      "rgba(240,98,146,",
      "rgba(255,213,79,",
      "rgba(102,187,106,",
      "rgba(255,107,53,",
    ][i],
    size: 220 + i * 55,
    alpha: (0.1 + glowPulse * 0.07).toFixed(2),
  }));

  const features = [
    { icon: "⚔️", title: "PvP Battles", desc: "Fight real trainers online", col: "#EF5350" },
    { icon: "🏆", title: "Ranked Mode", desc: "Climb the global leaderboard", col: "#FFD54F" },
    { icon: "🎲", title: "Room Codes", desc: "Private battles with friends", col: "#7C4DFF" },
    { icon: "💬", title: "Battle Chat", desc: "Talk smack mid-fight", col: "#4FC3F7" },
  ];

  return (
    <div
      style={{
        width: "100%",
        height: "100vh" /* exactly one viewport height — no scroll */,
        maxHeight: "100vh",
        overflow: "hidden" /* this page only: lock scroll */,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        background: "#05050d",
        position: "relative",
        fontFamily: "'Press Start 2P',monospace",
      }}
    >
      {/* Aura blobs */}
      {auras.map((a, i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            left: a.x + "%",
            top: a.y + "%",
            width: a.size + "px",
            height: a.size + "px",
            transform: "translate(-50%,-50%)",
            borderRadius: "50%",
            background: "radial-gradient(circle, " + a.color + a.alpha + "), transparent 70%)",
            pointerEvents: "none",
            zIndex: 0,
          }}
        />
      ))}

      {/* Grid */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          zIndex: 0,
          pointerEvents: "none",
          backgroundImage:
            "linear-gradient(rgba(124,77,255,0.04)1px,transparent 1px),linear-gradient(90deg,rgba(124,77,255,0.04)1px,transparent 1px)",
          backgroundSize: "40px 40px",
        }}
      />

      {/* ← HOME button — top-left floating, matches app style */}
      <div style={{ position: "absolute", top: 14, left: 14, zIndex: 10 }}>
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
            fontSize: "clamp(9px,1.8vw,12px)",
            fontFamily: "'Press Start 2P',monospace",
            display: "flex",
            alignItems: "center",
            gap: 5,
            letterSpacing: 1,
          }}
        >
          ← HOME
        </button>
      </div>

      {/* Content — compact, fits in one screen */}
      <div
        style={{
          position: "relative",
          zIndex: 1,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: "clamp(12px,1.8vh,24px)",
          width: "100%",
          maxWidth: 620,
          padding: "0 clamp(20px,4vw,40px)",
        }}
      >
        {/* VS icons */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "clamp(32px,7vw,80px)",
          }}
        >
          {[
            { emoji: "🔴", shadow: "rgba(240,98,146,0.9)" },
            { emoji: "🔵", shadow: "rgba(79,195,247,0.9)" },
          ].map((t, i) => (
            <div
              key={i}
              style={{
                fontSize: "clamp(42px,7vw,68px)",
                filter: "drop-shadow(0 0 " + Math.round(10 + glowPulse * 22) + "px " + t.shadow + ")",
                transform: "translateY(" + Math.sin(frame * 0.04 + i * Math.PI) * 9 + "px)",
                transition: "transform 0.1s",
                lineHeight: 1,
              }}
            >
              {t.emoji}
            </div>
          ))}
        </div>

        {/* Heading */}
        <div style={{ textAlign: "center" }}>
          <div
            style={{
              fontSize: "clamp(24px,4.2vw,46px)",
              background: "linear-gradient(135deg,#7C4DFF,#4FC3F7,#F06292)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              letterSpacing: "clamp(3px,0.5vw,7px)",
              marginBottom: "clamp(7px,1vh,12px)",
              lineHeight: 1.2,
            }}
          >
            MULTIPLAYER
          </div>
          <div
            style={{
              fontSize: "clamp(13px,2.4vw,24px)",
              color: "rgba(255,213,79," + textPulse.toFixed(2) + ")",
              textShadow:
                "0 0 " +
                Math.round(14 + glowPulse * 22) +
                "px rgba(255,213,79,0.85), 0 0 50px rgba(255,107,53,0.5)",
              letterSpacing: "clamp(3px,0.6vw,6px)",
            }}
          >
            {"COMING SOON" + dots}
          </div>
        </div>

        {/* Progress bar */}
        <div style={{ width: "100%", maxWidth: 420 }}>
          <div
            style={{
              background: "rgba(255,255,255,0.06)",
              borderRadius: 8,
              height: 9,
              overflow: "hidden",
              border: "1px solid rgba(124,77,255,0.18)",
            }}
          >
            <div
              style={{
                width: 42 + 28 * Math.abs(Math.sin(frame * 0.018)) + "%",
                height: "100%",
                background: "linear-gradient(90deg,#7C4DFF,#4FC3F7,#F06292,#FFD54F)",
                borderRadius: 8,
                boxShadow: "0 0 12px rgba(124,77,255,0.8)",
                transition: "width 0.15s ease",
              }}
            />
          </div>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              marginTop: 5,
              fontSize: "clamp(6px,1vw,8px)",
              color: "#2a2a3a",
            }}
          >
            <span>IN DEVELOPMENT</span>
            <span>{"~" + Math.round(42 + 28 * Math.abs(Math.sin(frame * 0.018))) + "%"}</span>
          </div>
        </div>

        {/* Feature cards */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(2,1fr)",
            gap: "clamp(8px,1.2vw,14px)",
            width: "100%",
          }}
        >
          {features.map((f, i) => (
            <div
              key={i}
              style={{
                background: "rgba(8,8,24,0.88)",
                border: "1px solid " + f.col + "30",
                borderRadius: 12,
                padding: "clamp(12px,1.6vh,18px) clamp(12px,1.8vw,18px)",
                display: "flex",
                alignItems: "center",
                gap: "clamp(10px,1.4vw,14px)",
                backdropFilter: "blur(4px)",
              }}
            >
              <div
                style={{
                  fontSize: "clamp(18px,2.8vw,26px)",
                  minWidth: "clamp(24px,3.5vw,32px)",
                  filter: "drop-shadow(0 0 7px " + f.col + "99)",
                  flexShrink: 0,
                }}
              >
                {f.icon}
              </div>
              <div>
                <div
                  style={{
                    color: "#ccc",
                    fontSize: "clamp(8px,1.3vw,11px)",
                    marginBottom: 4,
                    lineHeight: 1.5,
                  }}
                >
                  {f.title}
                </div>
                <div style={{ color: "#444", fontSize: "clamp(6px,0.9vw,8px)", lineHeight: 1.8 }}>
                  {f.desc}
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Footer note */}
        <div style={{ textAlign: "center", color: "#252535", fontSize: "clamp(6px,1vw,9px)", lineHeight: 2 }}>
          We're building something epic. Stay tuned for updates!
        </div>
      </div>
    </div>
  );
}
