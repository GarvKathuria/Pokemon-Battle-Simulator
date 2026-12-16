import { useState } from "react";
import { STORY_GYMS, STORY_REGIONS } from "../data/story";
import { TC } from "../data/constants";

// ── Story Mode Screen ─────────────────────────────────────
export function StoryScreen({ profile, storyProgress, onStartGym, onBack, allPokemon }) {
  const [activeRegion, setActiveRegion] = useState("kanto");
  const [showBadges, setShowBadges] = useState(false);

  const totalBadges = storyProgress.length;
  const totalGyms = STORY_GYMS.length;
  const isMaster = storyProgress.includes(104); // Beat Leon in Galar = Pokémon Master

  // Badge cabinet — all earned badges across all regions
  function BadgeCabinet() {
    return (
      <div
        style={{
          position: "fixed",
          inset: 0,
          background: "rgba(0,0,0,0.95)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          zIndex: 600,
          padding: 16,
        }}
        onClick={() => setShowBadges(false)}
      >
        <div
          style={{
            background: "#07070f",
            border: "1px solid rgba(255,213,79,0.3)",
            borderRadius: 18,
            padding: "24px 20px",
            maxWidth: 580,
            width: "100%",
            maxHeight: "90vh",
            overflowY: "auto",
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <div style={{ textAlign: "center", marginBottom: 20 }}>
            <div style={{ fontSize: "32px", marginBottom: 6 }}>🏅</div>
            <div
              style={{
                fontFamily: "'Press Start 2P',monospace",
                fontSize: "13px",
                color: "#FFD54F",
                marginBottom: 4,
              }}
            >
              BADGE CABINET
            </div>
            <div style={{ fontFamily: "'Press Start 2P',monospace", fontSize: "8px", color: "#444" }}>
              {totalBadges}/{totalGyms} earned
            </div>
            {isMaster && (
              <div
                style={{
                  marginTop: 8,
                  fontFamily: "'Press Start 2P',monospace",
                  fontSize: "10px",
                  color: "#FFD54F",
                  animation: "glow 1.5s infinite",
                }}
              >
                🌟 POKÉMON MASTER 🌟
              </div>
            )}
          </div>
          {STORY_REGIONS.map((region) => {
            const earned = region.gyms.filter((g) => storyProgress.includes(g.id));
            if (earned.length === 0) return null;
            return (
              <div key={region.id} style={{ marginBottom: 18 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
                  <span style={{ fontSize: "18px" }}>{region.icon}</span>
                  <div
                    style={{ fontFamily: "'Press Start 2P',monospace", fontSize: "9px", color: region.color }}
                  >
                    {region.name.toUpperCase()}
                  </div>
                  <div style={{ fontFamily: "'Press Start 2P',monospace", fontSize: "7px", color: "#444" }}>
                    {earned.length}/{region.gyms.length}
                  </div>
                </div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                  {earned.map((g) => (
                    <div
                      key={g.id}
                      style={{
                        background: `${region.color}14`,
                        border: `1px solid ${region.color}44`,
                        borderRadius: 10,
                        padding: "8px 10px",
                        textAlign: "center",
                        minWidth: 80,
                      }}
                    >
                      <div style={{ fontSize: "20px", marginBottom: 3 }}>{g.icon}</div>
                      <div
                        style={{
                          fontFamily: "'Press Start 2P',monospace",
                          fontSize: "6px",
                          color: region.color,
                          lineHeight: 1.5,
                        }}
                      >
                        {g.badge}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
          {totalBadges === 0 && (
            <div
              style={{
                textAlign: "center",
                color: "#333",
                fontFamily: "'Press Start 2P',monospace",
                fontSize: "9px",
                padding: 28,
              }}
            >
              No badges yet.
              <br />
              Start your journey!
            </div>
          )}
          <button
            onClick={() => setShowBadges(false)}
            style={{
              width: "100%",
              marginTop: 12,
              background: "rgba(255,255,255,0.04)",
              border: "1px solid rgba(255,255,255,0.1)",
              borderRadius: 10,
              padding: "10px",
              color: "#666",
              cursor: "pointer",
              fontFamily: "'Press Start 2P',monospace",
              fontSize: "9px",
            }}
          >
            ← CLOSE
          </button>
        </div>
      </div>
    );
  }

  const region = STORY_REGIONS.find((r) => r.id === activeRegion);
  const regionDone = region.gyms.every((g) => storyProgress.includes(g.id));

  // Region is unlocked if previous region's champion is beaten (or it's Kanto)
  function isRegionUnlocked(r) {
    const idx = STORY_REGIONS.findIndex((x) => x.id === r.id);
    if (idx === 0) return true;
    const prev = STORY_REGIONS[idx - 1];
    return storyProgress.includes(prev.gyms[prev.gyms.length - 1].id);
  }

  return (
    <div style={{ width: "100%", maxWidth: 760 }}>
      {showBadges && <BadgeCabinet />}

      {/* Header */}
      <div style={{ textAlign: "center", marginBottom: 16 }}>
        <div style={{ fontSize: "28px", marginBottom: 4 }}>🗺️</div>
        <div
          style={{
            color: "#FFD54F",
            fontSize: "clamp(11px,2.5vw,15px)",
            fontFamily: "'Press Start 2P',monospace",
            marginBottom: 4,
          }}
        >
          {isMaster ? "🌟 POKÉMON MASTER 🌟" : "STORY MODE"}
        </div>
        <div
          style={{
            color: "#333",
            fontSize: "8px",
            fontFamily: "'Press Start 2P',monospace",
            marginBottom: 12,
          }}
        >
          {totalBadges}/{totalGyms} badges · {STORY_REGIONS.filter((r) => isRegionUnlocked(r)).length}/
          {STORY_REGIONS.length} regions unlocked
        </div>
        {/* Progress bar */}
        <div
          style={{
            maxWidth: 400,
            margin: "0 auto 12px",
            background: "rgba(255,255,255,0.04)",
            borderRadius: 4,
            height: 6,
            overflow: "hidden",
          }}
        >
          <div
            style={{
              width: `${(totalBadges / totalGyms) * 100}%`,
              background: "linear-gradient(90deg,#7C4DFF,#FFD54F)",
              height: "100%",
              transition: "width 0.5s",
            }}
          />
        </div>
        <button
          onClick={() => setShowBadges(true)}
          className="btn"
          style={{
            background: "linear-gradient(135deg,rgba(255,213,79,0.15),rgba(124,77,255,0.1))",
            border: "1.5px solid rgba(255,213,79,0.4)",
            borderRadius: 10,
            padding: "9px 18px",
            color: "#FFD54F",
            cursor: "pointer",
            fontFamily: "'Press Start 2P',monospace",
            fontSize: "9px",
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
          }}
        >
          🏅 VIEW BADGE CABINET ({totalBadges})
        </button>
      </div>

      {/* Region tabs */}
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 16, justifyContent: "center" }}>
        {STORY_REGIONS.map((r) => {
          const unlocked = isRegionUnlocked(r);
          const done = r.gyms.every((g) => storyProgress.includes(g.id));
          const earned = r.gyms.filter((g) => storyProgress.includes(g.id)).length;
          return (
            <button
              key={r.id}
              onClick={() => unlocked && setActiveRegion(r.id)}
              className="btn"
              style={{
                padding: "7px 12px",
                background:
                  activeRegion === r.id
                    ? `${r.color}22`
                    : done
                      ? "rgba(76,175,80,0.08)"
                      : "rgba(255,255,255,0.03)",
                border: `1.5px solid ${activeRegion === r.id ? r.color : done ? "rgba(76,175,80,0.3)" : "rgba(255,255,255,0.08)"}`,
                borderRadius: 9,
                color: activeRegion === r.id ? r.color : done ? "#4CAF50" : unlocked ? "#888" : "#333",
                cursor: unlocked ? "pointer" : "not-allowed",
                fontFamily: "'Press Start 2P',monospace",
                fontSize: "clamp(7px,1.3vw,9px)",
                display: "flex",
                alignItems: "center",
                gap: 4,
                opacity: unlocked ? 1 : 0.4,
              }}
            >
              {r.icon} {r.name} {done ? "✅" : `${earned}/${r.gyms.length}`} {!unlocked && "🔒"}
            </button>
          );
        })}
      </div>

      {/* Active region */}
      {region && (
        <div>
          <div
            style={{
              background: `${region.color}0a`,
              border: `1px solid ${region.color}33`,
              borderRadius: 14,
              padding: "12px 16px",
              marginBottom: 14,
              display: "flex",
              alignItems: "center",
              gap: 12,
            }}
          >
            <span style={{ fontSize: "24px" }}>{region.icon}</span>
            <div>
              <div
                style={{
                  color: region.color,
                  fontFamily: "'Press Start 2P',monospace",
                  fontSize: "11px",
                  marginBottom: 3,
                }}
              >
                {region.name} Region {regionDone && "✅"}
              </div>
              <div
                style={{
                  color: "#444",
                  fontFamily: "'Press Start 2P',monospace",
                  fontSize: "7px",
                  lineHeight: 1.8,
                }}
              >
                {region.desc}
              </div>
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {region.gyms.map((gym, i) => {
              const done = storyProgress.includes(gym.id);
              const prevDone =
                i === 0 ? isRegionUnlocked(region) : storyProgress.includes(region.gyms[i - 1].id);
              const locked = !prevDone && !done;
              const typeCol = TC[gym.type] || "#888";
              const isFinal = gym.badge === "POKÉMON MASTER";
              return (
                <div
                  key={gym.id}
                  style={{
                    background: done
                      ? "rgba(76,175,80,0.08)"
                      : locked
                        ? "rgba(4,4,12,0.8)"
                        : isFinal
                          ? "rgba(255,213,79,0.06)"
                          : "rgba(10,10,28,0.98)",
                    border: `1.5px solid ${done ? "rgba(76,175,80,0.4)" : locked ? "rgba(255,255,255,0.04)" : isFinal ? "rgba(255,213,79,0.4)" : `${typeCol}44`}`,
                    borderRadius: 12,
                    padding: "12px 14px",
                    opacity: locked ? 0.45 : 1,
                    transition: "all 0.2s",
                    position: "relative",
                    overflow: "hidden",
                  }}
                >
                  {isFinal && !done && (
                    <div
                      style={{
                        position: "absolute",
                        inset: 0,
                        background: "linear-gradient(135deg,rgba(255,213,79,0.04),rgba(124,77,255,0.04))",
                        pointerEvents: "none",
                      }}
                    />
                  )}
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      flexWrap: "wrap",
                      gap: 8,
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <div style={{ fontSize: "clamp(18px,3.5vw,24px)" }}>{gym.icon}</div>
                      <div>
                        <div
                          style={{
                            color: done ? "#4CAF50" : locked ? "#333" : isFinal ? "#FFD54F" : "#fff",
                            fontSize: "clamp(9px,1.8vw,12px)",
                            fontFamily: "'Press Start 2P',monospace",
                          }}
                        >
                          {gym.name}
                        </div>
                        <div
                          style={{
                            color: isFinal ? "#FFD54F" : typeCol,
                            fontSize: "7px",
                            fontFamily: "'Press Start 2P',monospace",
                            marginTop: 2,
                          }}
                        >
                          {gym.badge}
                        </div>
                        <div
                          style={{
                            color: "#333",
                            fontSize: "6px",
                            fontFamily: "'Press Start 2P',monospace",
                            marginTop: 1,
                          }}
                        >
                          {gym.hint}
                        </div>
                      </div>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <div style={{ textAlign: "right" }}>
                        <div
                          style={{
                            color: "#FFD54F",
                            fontSize: "8px",
                            fontFamily: "'Press Start 2P',monospace",
                          }}
                        >
                          Lv {gym.level}
                        </div>
                        <div
                          style={{ color: "#444", fontSize: "7px", fontFamily: "'Press Start 2P',monospace" }}
                        >
                          +{gym.reward}🪙
                        </div>
                      </div>
                      {done ? (
                        <div
                          style={{
                            background: "rgba(76,175,80,0.15)",
                            border: "1px solid rgba(76,175,80,0.4)",
                            borderRadius: 7,
                            padding: "5px 9px",
                            color: "#4CAF50",
                            fontSize: "8px",
                            fontFamily: "'Press Start 2P',monospace",
                          }}
                        >
                          ✅
                        </div>
                      ) : locked ? (
                        <div
                          style={{
                            background: "rgba(255,255,255,0.02)",
                            border: "1px solid rgba(255,255,255,0.06)",
                            borderRadius: 7,
                            padding: "5px 9px",
                            color: "#333",
                            fontSize: "8px",
                            fontFamily: "'Press Start 2P',monospace",
                          }}
                        >
                          🔒
                        </div>
                      ) : (
                        <button
                          onClick={() => onStartGym(gym)}
                          className="btn"
                          style={{
                            background: isFinal
                              ? "linear-gradient(135deg,rgba(255,213,79,0.25),rgba(124,77,255,0.2))"
                              : typeCol + "22",
                            border: `1.5px solid ${isFinal ? "rgba(255,213,79,0.6)" : typeCol + "66"}`,
                            borderRadius: 8,
                            padding: "8px 12px",
                            color: isFinal ? "#FFD54F" : "#fff",
                            cursor: "pointer",
                            fontFamily: "'Press Start 2P',monospace",
                            fontSize: "9px",
                            animation: isFinal ? "pulse 1.5s infinite" : "none",
                          }}
                        >
                          {isFinal ? "⚡ FINAL" : "FIGHT →"}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
