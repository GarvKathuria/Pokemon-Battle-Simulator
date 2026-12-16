import { StatusBadge } from "./BattleEffects";
import { Badge, HPBar } from "./ui";
import { LEGENDARY_IDS, TC } from "../data/constants";
import { scaleStat } from "../game/combat";

const SIDES = {
  you: { label: "YOU", color: "#4FC3F7" },
  enemy: { label: "ENEMY", color: "#EF5350" },
  opponent: { label: "OPPONENT", color: "#EF5350" },
};

export function BattleStatCard({ mon, hp, maxHP, level, isMega, isGiga, exp, side, status }) {
  const sideInfo = side ? SIDES[side] : null;
  const c = TC[mon.types[0]] || "#888";
  const isLeg = LEGENDARY_IDS.has(mon.id);
  const displayTypes = isMega && mon.megaTypes ? mon.megaTypes : mon.types;
  const borderColor = isGiga ? "#FFD54F" : isMega ? "#7C4DFF" : `${c}55`;
  const curLvl = level || 5;
  // Show level-scaled stats so players can see growth
  const atkScaled = scaleStat(mon.attack || 50, curLvl);
  const defScaled = scaleStat(mon.defense || 50, curLvl);
  const spdScaled = scaleStat(mon.speed || 50, curLvl);
  return (
    <div
      style={{
        background: "rgba(8,8,22,0.97)",
        border: `1.5px solid ${borderColor}`,
        borderRadius: 12,
        padding: "12px 16px",
        minWidth: 160,
        boxShadow: `0 0 20px ${c}22,${isGiga ? "0 0 30px rgba(255,213,79,0.2)" : isMega ? "0 0 30px rgba(124,77,255,0.2)" : ""}`,
        position: "relative",
        overflow: "hidden",
        flex: 1,
        transition: "border-color 0.5s,box-shadow 0.5s",
      }}
    >
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          height: 2.5,
          background: `linear-gradient(90deg,transparent,${borderColor},transparent)`,
        }}
      />
      {(isMega || isGiga) && (
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: `radial-gradient(ellipse at top,${isGiga ? "rgba(255,213,79,0.06)" : "rgba(124,77,255,0.06)"},transparent)`,
            pointerEvents: "none",
          }}
        />
      )}
      {sideInfo && (
        <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 6, minHeight: 16 }}>
          <span
            style={{
              fontFamily: "'Press Start 2P',monospace",
              fontSize: "9px",
              letterSpacing: 2,
              color: sideInfo.color,
              background: `${sideInfo.color}26`,
              border: `1px solid ${sideInfo.color}99`,
              borderRadius: 5,
              padding: "4px 8px",
            }}
          >
            {sideInfo.label}
          </span>
          <StatusBadge status={status} />
        </div>
      )}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          marginBottom: 3,
        }}
      >
        <div
          style={{
            fontSize: "clamp(12px,2.2vw,16px)",
            fontFamily: "'Press Start 2P',monospace",
            color: "#fff",
            fontWeight: 700,
            lineHeight: 1.4,
          }}
        >
          {(isMega && mon.megaName
            ? mon.megaName
            : isGiga && mon.gigaName
              ? mon.gigaName
              : mon.name
          ).toUpperCase()}
        </div>
        <div style={{ display: "flex", gap: 4, alignItems: "center" }}>
          {isLeg && <span style={{ fontSize: "12px" }}>⭐</span>}
          {isMega && <span style={{ fontSize: "12px" }}>💎</span>}
          {isGiga && <span style={{ fontSize: "12px", animation: "pulse 1s infinite" }}>⭕</span>}
          <span style={{ fontSize: "10px", color: "#FFD54F", fontFamily: "'Press Start 2P',monospace" }}>
            Lv{curLvl}
          </span>
        </div>
      </div>
      <div style={{ display: "flex", gap: 3, flexWrap: "wrap", marginBottom: 7 }}>
        {displayTypes.map((t) => (
          <Badge key={t} type={t} small />
        ))}
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
        <span style={{ fontSize: "10px", color: "#555", fontFamily: "'Press Start 2P',monospace" }}>HP</span>
        <span
          style={{
            fontSize: "clamp(10px,1.8vw,13px)",
            color: hp / maxHP > 0.5 ? "#4CAF50" : hp / maxHP > 0.25 ? "#FFC107" : "#f44336",
            fontFamily: "'Press Start 2P',monospace",
          }}
        >
          {Math.max(0, hp)}/{maxHP}
        </span>
      </div>
      <HPBar cur={hp} max={maxHP} />
      <div style={{ display: "flex", gap: 8, marginTop: 6 }}>
        {[
          ["ATK", atkScaled],
          ["DEF", defScaled],
          ["SPD", spdScaled],
        ].map(([k, v]) => (
          <span
            key={k}
            style={{ fontSize: "9px", color: "#2a2a4a", fontFamily: "'Press Start 2P',monospace" }}
          >
            {k} {v}
          </span>
        ))}
      </div>
    </div>
  );
}
