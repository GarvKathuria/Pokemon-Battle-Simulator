import { useEffect, useRef } from "react";
import { EXP_TO_LEVEL } from "../data/story";

// ── Evolution Animation ───────────────────────────────────
export function EvolutionAnim({ oldMon, newId, onDone }) {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    canvas.width = canvas.offsetWidth || 320;
    canvas.height = canvas.offsetHeight || 220;
    const W = canvas.width,
      H = canvas.height,
      ctx = canvas.getContext("2d");
    let t = 0,
      raf;
    function draw() {
      ctx.clearRect(0, 0, W, H);
      const phase = t / 120;
      // Background flash
      const alpha = Math.sin(phase * Math.PI) * 0.7;
      ctx.fillStyle = `rgba(255,255,255,${alpha.toFixed(3)})`;
      ctx.fillRect(0, 0, W, H);
      // Spinning stars
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2 + t * 0.08;
        const r = 50 + 20 * Math.sin(t * 0.12 + i);
        const x = W / 2 + Math.cos(a) * r,
          y = H / 2 + Math.sin(a) * r * 0.65;
        const sc = ["#FFD54F", "#4FC3F7", "#FF6B35", "#7C4DFF", "#66BB6A", "#F06292"][i % 6];
        ctx.fillStyle = sc;
        const sz = 5 + Math.sin(t * 0.2 + i) * 3;
        ctx.beginPath();
        ctx.arc(x, y, sz, 0, Math.PI * 2);
        ctx.fill();
      }
      // Center glow
      const g = ctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, 60 + Math.sin(t * 0.1) * 15);
      g.addColorStop(0, `rgba(255,255,255,${(0.9 * Math.sin(phase * Math.PI)).toFixed(3)})`);
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(W / 2, H / 2, 80, 0, Math.PI * 2);
      ctx.fill();
      // Text
      if (phase > 0.5) {
        const ta = Math.min(1, (phase - 0.5) * 4);
        ctx.save();
        ctx.shadowBlur = 20;
        ctx.shadowColor = "#FFD54F";
        ctx.fillStyle = `rgba(255,213,79,${ta.toFixed(3)})`;
        ctx.font = "bold 13px 'Press Start 2P',monospace";
        ctx.textAlign = "center";
        ctx.fillText("EVOLVING!", W / 2, H / 2 + 8);
        ctx.restore();
      }
      t++;
      if (t > 120) {
        onDone();
        return;
      }
      raf = requestAnimationFrame(draw);
    }
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, []);
  return (
    <canvas
      ref={ref}
      style={{
        position: "absolute",
        inset: 0,
        width: "100%",
        height: "100%",
        pointerEvents: "none",
        zIndex: 25,
      }}
    />
  );
}

// ── EXP Bar ───────────────────────────────────────────────
export function EXPBar({ exp, level }) {
  const cur = exp || 0;
  const toNext = EXP_TO_LEVEL(level + 1);
  const fromCur = EXP_TO_LEVEL(level);
  const pct = level >= 100 ? 100 : Math.round(((cur - fromCur) / (toNext - fromCur)) * 100);
  return (
    <div style={{ width: "100%", marginTop: 4 }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 2 }}>
        <span style={{ color: "#4FC3F7", fontSize: "7px", fontFamily: "'Press Start 2P',monospace" }}>
          EXP
        </span>
        <span style={{ color: "#4FC3F7", fontSize: "7px", fontFamily: "'Press Start 2P',monospace" }}>
          {pct}%
        </span>
      </div>
      <div
        style={{
          width: "100%",
          background: "rgba(0,0,0,0.4)",
          borderRadius: 3,
          height: 5,
          overflow: "hidden",
          border: "1px solid rgba(79,195,247,0.2)",
        }}
      >
        <div
          style={{
            width: `${pct}%`,
            background: "linear-gradient(90deg,#4FC3F7,#7C4DFF)",
            height: "100%",
            transition: "width 0.8s ease",
            boxShadow: "0 0 6px #4FC3F7",
          }}
        />
      </div>
    </div>
  );
}
