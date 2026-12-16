import { useState } from "react";
import { ProfileAvatar } from "../components/ProfileAvatar";

// ══════════════════════════════════════════════════════════════════════
//  TRAINER CARD
// ══════════════════════════════════════════════════════════════════════
export function TrainerCard({ profile, starterPokemon, winStreak, unlockedIds, onClose }) {
  const [copied, setCopied] = useState(false);
  const [shared, setShared] = useState(false);
  const profiles = JSON.parse(localStorage.getItem("pkmn_profiles") || "[]");
  const scored = profiles.map((p) => {
    const t = (p.wins || 0) + (p.losses || 0);
    const wr = t > 0 ? (p.wins || 0) / t : 0;
    return { ...p, score: (p.wins || 0) * 100 + Math.round(wr * 500) - (p.losses || 0) * 10 };
  });
  const ranked = [...scored].sort((a, b) => b.score - a.score);
  const myRank = ranked.findIndex((p) => p.name === profile?.name) + 1;
  const total = (profile?.wins || 0) + (profile?.losses || 0);
  const wr = total > 0 ? Math.round(((profile?.wins || 0) / total) * 100) : 0;
  // Count owned: unlockedIds always includes the starter (added on starter selection).
  // Never add +1 for the starter again — that causes the double-count bug.
  const ownedCount = unlockedIds.size;
  const tier =
    myRank === 1
      ? "CHAMPION"
      : myRank <= 3
        ? "ELITE 4"
        : myRank <= 8
          ? "GYM LEADER"
          : myRank <= 15
            ? "ACE TRAINER"
            : "TRAINER";
  const tierColor =
    myRank === 1
      ? "#FFD700"
      : myRank <= 3
        ? "#C0C0C0"
        : myRank <= 8
          ? "#9C7DFF"
          : myRank <= 15
            ? "#4FC3F7"
            : "#66BB6A";

  const shareText = `⚡ Pokémon Battle Arena — Trainer Card
👤 ${profile?.name} · ${tier}
🏆 Rank #${myRank || "—"} · ${profile?.wins || 0}W ${profile?.losses || 0}L · ${wr}% WR
🔥 ${winStreak} win streak · ${ownedCount} Pokémon caught
🎮 Play at: pokemon-battle-simulator-xnmd.vercel.app`;

  async function handleShare() {
    // Try Web Share API first (works on mobile + some desktop)
    if (navigator.share) {
      try {
        await navigator.share({ title: "My Pokémon Trainer Card", text: shareText });
        setShared(true);
        setTimeout(() => setShared(false), 2500);
        return;
      } catch (e) {}
    }
    // Fallback: copy to clipboard
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch (e) {
      // Last resort: prompt
      window.prompt("Copy your trainer card:", shareText);
    }
  }

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.93)",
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
          border: `2px solid ${tierColor}55`,
          borderRadius: 20,
          padding: "clamp(20px,4vw,28px) clamp(18px,3.5vw,24px)",
          maxWidth: 400,
          width: "100%",
          boxShadow: `0 0 80px ${tierColor}22,0 0 40px rgba(0,0,0,0.8)`,
          position: "relative",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: `linear-gradient(135deg,${tierColor}08,transparent,${tierColor}05)`,
            pointerEvents: "none",
          }}
        />
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            height: 3,
            background: `linear-gradient(90deg,transparent,${tierColor},transparent)`,
          }}
        />

        {/* Header */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            marginBottom: "clamp(14px,3vw,20px)",
          }}
        >
          <div>
            <div
              style={{
                fontFamily: "'Press Start 2P',monospace",
                fontSize: "clamp(8px,1.6vw,11px)",
                color: tierColor,
                marginBottom: 5,
                letterSpacing: 2,
              }}
            >
              {tier}
            </div>
            <div
              style={{
                fontFamily: "'Press Start 2P',monospace",
                fontSize: "clamp(14px,3vw,20px)",
                color: "#fff",
              }}
            >
              {profile?.name}
            </div>
            <div
              style={{
                fontFamily: "'Press Start 2P',monospace",
                fontSize: "clamp(7px,1.3vw,9px)",
                color: "#333",
                marginTop: 4,
              }}
            >
              Rank #{myRank || "—"}
            </div>
          </div>
          <ProfileAvatar profile={profile} size={52} />
        </div>

        {/* Starter */}
        {starterPokemon && (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              background: "rgba(255,255,255,0.03)",
              border: "1px solid rgba(255,255,255,0.07)",
              borderRadius: 12,
              padding: "clamp(8px,1.5vw,12px)",
              marginBottom: "clamp(12px,2.5vw,16px)",
            }}
          >
            <img
              src={`https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${starterPokemon.id}.png`}
              style={{ width: "clamp(36px,7vw,48px)", imageRendering: "pixelated" }}
            />
            <div>
              <div
                style={{
                  fontFamily: "'Press Start 2P',monospace",
                  fontSize: "clamp(6px,1.2vw,8px)",
                  color: "#444",
                  marginBottom: 3,
                }}
              >
                STARTER PARTNER
              </div>
              <div
                style={{
                  fontFamily: "'Press Start 2P',monospace",
                  fontSize: "clamp(9px,1.8vw,12px)",
                  color: "#FFD54F",
                  textTransform: "capitalize",
                }}
              >
                {starterPokemon.name}
              </div>
            </div>
          </div>
        )}

        {/* Stats grid */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: "clamp(6px,1.2vw,9px)",
            marginBottom: "clamp(14px,3vw,18px)",
          }}
        >
          {[
            { label: "WIN STREAK", val: `${winStreak}🔥`, col: "#FF6B35" },
            { label: "WIN RATE", val: `${wr}%`, col: "#FFD54F" },
            { label: "WINS", val: profile?.wins || 0, col: "#4CAF50" },
            { label: "LOSSES", val: profile?.losses || 0, col: "#f44336" },
            { label: "POKÉDEX", val: `${ownedCount} caught`, col: "#4FC3F7" },
            { label: "BATTLES", val: total, col: "#888" },
          ].map(({ label, val, col }) => (
            <div
              key={label}
              style={{
                background: "rgba(255,255,255,0.025)",
                border: "1px solid rgba(255,255,255,0.06)",
                borderRadius: 10,
                padding: "clamp(8px,1.5vw,11px)",
              }}
            >
              <div
                style={{
                  fontFamily: "'Press Start 2P',monospace",
                  fontSize: "clamp(6px,1vw,7px)",
                  color: "#333",
                  marginBottom: 4,
                }}
              >
                {label}
              </div>
              <div
                style={{
                  fontFamily: "'Press Start 2P',monospace",
                  fontSize: "clamp(10px,2vw,13px)",
                  color: col,
                }}
              >
                {val}
              </div>
            </div>
          ))}
        </div>

        {/* Buttons */}
        <div style={{ display: "flex", gap: 8 }}>
          <button
            onClick={handleShare}
            className="btn"
            style={{
              flex: 2,
              background: copied || shared ? `${tierColor}25` : "rgba(255,255,255,0.05)",
              border: `1.5px solid ${copied || shared ? tierColor : "rgba(255,255,255,0.15)"}`,
              borderRadius: 10,
              padding: "clamp(10px,2vw,13px)",
              color: copied || shared ? tierColor : "#ccc",
              cursor: "pointer",
              fontFamily: "'Press Start 2P',monospace",
              fontSize: "clamp(9px,1.8vw,12px)",
              transition: "all 0.2s",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 6,
            }}
          >
            {shared ? "✅ SHARED!" : copied ? "✅ COPIED!" : "📤 SHARE CARD"}
          </button>
          <button
            onClick={onClose}
            className="btn"
            style={{
              flex: 1,
              background: `${tierColor}18`,
              border: `1.5px solid ${tierColor}44`,
              borderRadius: 10,
              padding: "clamp(10px,2vw,13px)",
              color: tierColor,
              cursor: "pointer",
              fontFamily: "'Press Start 2P',monospace",
              fontSize: "clamp(9px,1.8vw,12px)",
            }}
          >
            ✕ CLOSE
          </button>
        </div>

        {/* Share preview text */}
        {(copied || shared) && (
          <div
            style={{
              marginTop: 10,
              background: "rgba(255,255,255,0.03)",
              border: "1px solid rgba(255,255,255,0.08)",
              borderRadius: 8,
              padding: "10px 12px",
            }}
          >
            <div
              style={{
                color: "#555",
                fontSize: "clamp(6px,1vw,8px)",
                fontFamily: "monospace",
                lineHeight: 1.8,
                whiteSpace: "pre-wrap",
                wordBreak: "break-word",
              }}
            >
              {shareText}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
