import { HAS_SUPABASE, SUPA_KEY, SUPA_URL } from "../config";
import { useEffect, useState } from "react";
import { AvatarPreview } from "../components/Avatar";

// ══════════════════════════════════════════════════════════════════════
//  HALL OF FAME — proper ranked ladder with tiers
// ══════════════════════════════════════════════════════════════════════
export function HallOfFame({ onClose, currentName }) {
  const [allPlayers, setAllPlayers] = useState(() => {
    return JSON.parse(localStorage.getItem("pkmn_profiles") || "[]");
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!HAS_SUPABASE) {
      setLoading(false);
      return;
    }
    const URL = SUPA_URL;
    const KEY = SUPA_KEY;
    const headers = { apikey: KEY, Authorization: `Bearer ${KEY}` };

    // Fetch all stats_update rows, ordered by wins desc
    // We aggregate by username keeping the row with the most wins
    fetch(
      `${URL}/rest/v1/players?select=username,wins,losses,coins,avatar,score,action&action=eq.stats_update&order=wins.desc&limit=500`,
      { headers },
    )
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .then((rows) => {
        if (!Array.isArray(rows)) throw new Error("bad response");

        // Aggregate: best stats per username (highest wins wins)
        const map = {};
        rows.forEach((r) => {
          if (!r.username) return;
          const ex = map[r.username];
          if (!ex || (r.wins || 0) > (ex.wins || 0)) {
            map[r.username] = {
              name: r.username,
              wins: r.wins || 0,
              losses: r.losses || 0,
              coins: r.coins || 0,
              avatar: r.avatar || "🔴",
            };
          }
        });

        // Merge with local profiles (local wins for avatar/avatarData since it's richer)
        const local = JSON.parse(localStorage.getItem("pkmn_profiles") || "[]");
        local.forEach((p) => {
          if (!p.name) return;
          map[p.name] = { ...(map[p.name] || {}), ...p };
        });

        const merged = Object.values(map).filter((p) => p.name);
        setAllPlayers(merged.length > 0 ? merged : local);
        setError(null);
      })
      .catch((err) => {
        setError("Could not load global data");
        // Fallback: show local profiles only
        const local = JSON.parse(localStorage.getItem("pkmn_profiles") || "[]");
        setAllPlayers(local);
      })
      .finally(() => setLoading(false));
  }, []);

  // Score formula: wins * 100 + win_rate_bonus - losses * 10
  const scored = allPlayers.map((p) => {
    const total = (p.wins || 0) + (p.losses || 0);
    const wr = total > 0 ? (p.wins || 0) / total : 0;
    const score = (p.wins || 0) * 100 + Math.round(wr * 500) - (p.losses || 0) * 10;
    return { ...p, score: Math.max(0, score), wr: Math.round(wr * 100) };
  });
  const ranked = [...scored].sort((a, b) => b.score - a.score);

  // Tier system
  const getTier = (i, score) => {
    if (i === 0) return { name: "CHAMPION", color: "#FFD700", bg: "rgba(255,215,0,0.12)", icon: "👑" };
    if (i < 3) return { name: "ELITE 4", color: "#C0C0C0", bg: "rgba(192,192,192,0.08)", icon: "⭐" };
    if (i < 8) return { name: "GYM LEADER", color: "#9C7DFF", bg: "rgba(156,125,255,0.07)", icon: "🏅" };
    if (i < 15) return { name: "ACE TRAINER", color: "#4FC3F7", bg: "rgba(79,195,247,0.07)", icon: "🎖️" };
    if (i < 25) return { name: "TRAINER", color: "#66BB6A", bg: "rgba(102,187,106,0.07)", icon: "🔰" };
    return { name: "ROOKIE", color: "#555", bg: "transparent", icon: "🌱" };
  };

  const rankBadge = (i) => {
    if (i === 0) return "🥇";
    if (i === 1) return "🥈";
    if (i === 2) return "🥉";
    return `#${i + 1}`;
  };

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.94)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 500,
        padding: "16px",
      }}
      onClick={onClose}
    >
      <div
        style={{
          background: "#07070f",
          border: "1px solid rgba(255,213,79,0.3)",
          borderRadius: 18,
          padding: "24px 20px",
          maxWidth: 520,
          width: "100%",
          maxHeight: "88vh",
          overflowY: "auto",
          boxShadow: "0 0 80px rgba(255,213,79,0.1)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div style={{ textAlign: "center", marginBottom: 20 }}>
          <div
            style={{
              fontFamily: "'Press Start 2P',monospace",
              fontSize: "16px",
              color: "#FFD54F",
              marginBottom: 4,
            }}
          >
            🏆 HALL OF FAME
          </div>
          <div
            style={{
              fontFamily: "'Press Start 2P',monospace",
              fontSize: "8px",
              color: "#333",
              marginBottom: 6,
            }}
          >
            🌐 GLOBAL TRAINER RANKINGS
          </div>
          {loading && (
            <div
              style={{
                fontFamily: "'Press Start 2P',monospace",
                fontSize: "7px",
                color: "#7C4DFF",
                marginBottom: 8,
                animation: "pulse 1s infinite",
              }}
            >
              ⏳ Fetching global data…
            </div>
          )}
          {error && (
            <div
              style={{
                fontFamily: "'Press Start 2P',monospace",
                fontSize: "7px",
                color: "#f44336",
                marginBottom: 8,
              }}
            >
              ⚠️ {error} — showing local data
            </div>
          )}
          {!loading && !error && (
            <div
              style={{
                fontFamily: "'Press Start 2P',monospace",
                fontSize: "7px",
                color: "#4CAF50",
                marginBottom: 8,
              }}
            >
              ✅ {ranked.length} trainers worldwide
            </div>
          )}
          {/* Tier legend */}
          <div
            style={{ display: "flex", gap: 6, flexWrap: "wrap", justifyContent: "center", marginBottom: 4 }}
          >
            {[
              { name: "CHAMPION", color: "#FFD700", icon: "👑" },
              { name: "ELITE 4", color: "#C0C0C0", icon: "⭐" },
              { name: "GYM LEADER", color: "#9C7DFF", icon: "🏅" },
              { name: "ACE", color: "#4FC3F7", icon: "🎖️" },
            ].map((t) => (
              <div
                key={t.name}
                style={{
                  fontFamily: "'Press Start 2P',monospace",
                  fontSize: "6px",
                  color: t.color,
                  background: `${t.color}14`,
                  border: `1px solid ${t.color}30`,
                  borderRadius: 5,
                  padding: "3px 6px",
                }}
              >
                {t.icon} {t.name}
              </div>
            ))}
          </div>
          <div style={{ fontFamily: "'Press Start 2P',monospace", fontSize: "7px", color: "#1e1e2e" }}>
            Score = Wins×100 + WinRate×500 - Losses×10
          </div>
        </div>

        {ranked.length === 0 && (
          <div
            style={{
              color: "#222",
              fontSize: "10px",
              textAlign: "center",
              fontFamily: "'Press Start 2P',monospace",
              padding: 28,
            }}
          >
            No trainers yet!
            <br />
            Start battling to appear here.
          </div>
        )}

        {ranked.map((p, i) => {
          const tier = getTier(i, p.score);
          const isMe = currentName && p.name === currentName;
          const total = (p.wins || 0) + (p.losses || 0);
          return (
            <div
              key={p.name}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                padding: "11px 12px",
                borderRadius: 10,
                marginBottom: 6,
                background: isMe ? "rgba(124,77,255,0.12)" : tier.bg,
                border: isMe
                  ? "1.5px solid rgba(124,77,255,0.5)"
                  : i < 3
                    ? `1.5px solid ${tier.color}35`
                    : "1px solid rgba(255,255,255,0.04)",
                position: "relative",
                overflow: "hidden",
                transition: "all 0.2s",
              }}
            >
              {/* Rank glow for top 3 */}
              {i < 3 && (
                <div
                  style={{
                    position: "absolute",
                    left: 0,
                    top: 0,
                    bottom: 0,
                    width: 3,
                    background: tier.color,
                    borderRadius: "3px 0 0 3px",
                  }}
                />
              )}
              {isMe && (
                <div
                  style={{
                    position: "absolute",
                    left: 0,
                    top: 0,
                    bottom: 0,
                    width: 3,
                    background: "#7C4DFF",
                    borderRadius: "3px 0 0 3px",
                  }}
                />
              )}

              {/* Rank badge */}
              <div style={{ minWidth: 32, textAlign: "center" }}>
                <div
                  style={{
                    fontFamily: "'Press Start 2P',monospace",
                    fontSize: i < 3 ? "16px" : "11px",
                    color: tier.color,
                  }}
                >
                  {rankBadge(i)}
                </div>
              </div>

              {/* Avatar */}
              <div style={{ fontSize: "20px", minWidth: 28, textAlign: "center" }}>
                {p.avatarData?.type === "built" ? (
                  <AvatarPreview
                    hair={p.avatarData.hair}
                    face={p.avatarData.face}
                    skin={p.avatarData.skin}
                    hairColor={p.avatarData.hairColor}
                    eyes={p.avatarData.eyes}
                    size={28}
                  />
                ) : (
                  p.avatar
                )}
              </div>

              {/* Name + stats */}
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 5, marginBottom: 3 }}>
                  <div
                    style={{
                      color: isMe ? "#9C7DFF" : i < 3 ? tier.color : "#ccc",
                      fontSize: "10px",
                      fontFamily: "'Press Start 2P',monospace",
                      textOverflow: "ellipsis",
                      overflow: "hidden",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {p.name}
                  </div>
                  {isMe && (
                    <span
                      style={{
                        fontSize: "7px",
                        color: "#7C4DFF",
                        fontFamily: "'Press Start 2P',monospace",
                        background: "rgba(124,77,255,0.2)",
                        borderRadius: 4,
                        padding: "1px 4px",
                      }}
                    >
                      YOU
                    </span>
                  )}
                </div>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <span
                    style={{ color: "#4CAF50", fontSize: "8px", fontFamily: "'Press Start 2P',monospace" }}
                  >
                    {p.wins || 0}W
                  </span>
                  <span
                    style={{ color: "#f44336", fontSize: "8px", fontFamily: "'Press Start 2P',monospace" }}
                  >
                    {p.losses || 0}L
                  </span>
                  <span style={{ color: "#888", fontSize: "8px", fontFamily: "'Press Start 2P',monospace" }}>
                    {p.wr}% WR
                  </span>
                  {total > 0 && (
                    <span
                      style={{ color: "#555", fontSize: "7px", fontFamily: "'Press Start 2P',monospace" }}
                    >
                      {total} battles
                    </span>
                  )}
                </div>
              </div>

              {/* Tier + score */}
              <div style={{ textAlign: "right", minWidth: 60 }}>
                <div
                  style={{
                    fontFamily: "'Press Start 2P',monospace",
                    fontSize: "8px",
                    color: tier.color,
                    marginBottom: 3,
                  }}
                >
                  {tier.icon} {tier.name.split(" ")[0]}
                </div>
                <div style={{ fontFamily: "'Press Start 2P',monospace", fontSize: "9px", color: tier.color }}>
                  {p.score}
                </div>
                <div style={{ fontFamily: "'Press Start 2P',monospace", fontSize: "6px", color: "#222" }}>
                  pts
                </div>
              </div>
            </div>
          );
        })}

        <button
          onClick={onClose}
          style={{
            width: "100%",
            marginTop: 14,
            background: "rgba(255,213,79,0.06)",
            border: "1px solid rgba(255,213,79,0.2)",
            borderRadius: 10,
            padding: "11px",
            color: "#FFD54F",
            cursor: "pointer",
            fontFamily: "'Press Start 2P',monospace",
            fontSize: "10px",
          }}
        >
          CLOSE ×
        </button>
      </div>
    </div>
  );
}
