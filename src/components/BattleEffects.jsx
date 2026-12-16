import { useEffect, useRef } from "react";
import { STATUSES } from "../data/effects";
import { TC, TYPE_CHART } from "../data/constants";

// ── Weather Particle Canvas ───────────────────────────────────────────
export function WeatherCanvas({ weather }) {
  const canvasRef = useRef(null);
  useEffect(() => {
    if (!weather || weather.id === "clear") return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const W = canvas.offsetWidth || 600,
      H = canvas.offsetHeight || 200;
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d");
    const col = TC[weather.typeBoost] || "#aaa";
    const particles = [];
    const COUNT = weather.id === "sand" ? 60 : weather.id === "thunder" ? 12 : weather.id === "fog" ? 20 : 40;
    for (let i = 0; i < COUNT; i++) {
      if (weather.id === "rain" || weather.id === "hail") {
        particles.push({
          x: Math.random() * W,
          y: Math.random() * H,
          vy: weather.id === "hail" ? 3.5 : 5,
          vx: weather.id === "rain" ? -1.5 : 0,
          len: weather.id === "hail" ? 4 : 12,
        });
      } else if (weather.id === "sand") {
        particles.push({
          x: Math.random() * W,
          y: Math.random() * H,
          vx: 3 + Math.random() * 2,
          vy: (Math.random() - 0.5) * 0.5,
          r: 1 + Math.random() * 3,
        });
      } else if (weather.id === "sun") {
        particles.push({
          x: Math.random() * W,
          y: Math.random() * H,
          a: Math.random() * Math.PI * 2,
          r: 30 + Math.random() * 40,
          rot: 0.01 * (Math.random() > 0.5 ? 1 : -1),
          size: 1 + Math.random() * 2,
        });
      } else if (weather.id === "fog") {
        particles.push({
          x: Math.random() * W,
          y: Math.random() * H,
          vx: 0.5,
          r: 30 + Math.random() * 50,
          a: Math.random() * 0.06 + 0.02,
        });
      } else if (weather.id === "thunder") {
        particles.push({ x: Math.random() * W, y: 0, flash: false, timer: Math.random() * 80 });
      }
    }
    let frame = 0,
      raf;
    function draw() {
      ctx.clearRect(0, 0, W, H);
      frame++;
      if (weather.id === "rain") {
        ctx.strokeStyle = "rgba(79,195,247,0.45)";
        ctx.lineWidth = 1.5;
        particles.forEach((p) => {
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x + p.vx * 3, p.y + p.len);
          ctx.stroke();
          p.x += p.vx;
          p.y += p.vy;
          if (p.y > H) {
            p.y = 0;
            p.x = Math.random() * W;
          }
        });
      } else if (weather.id === "hail") {
        ctx.fillStyle = "rgba(128,222,234,0.65)";
        particles.forEach((p) => {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.len / 2, 0, Math.PI * 2);
          ctx.fill();
          p.y += p.vy;
          p.x += p.vx;
          if (p.y > H) {
            p.y = 0;
            p.x = Math.random() * W;
          }
        });
      } else if (weather.id === "sand") {
        particles.forEach((p) => {
          ctx.fillStyle = `rgba(255,204,128,${0.3 + Math.random() * 0.25})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
          p.x += p.vx;
          p.y += p.vy;
          if (p.x > W) {
            p.x = 0;
            p.y = Math.random() * H;
          }
        });
      } else if (weather.id === "sun") {
        particles.forEach((p) => {
          p.a += p.rot;
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.a);
          ctx.fillStyle = `rgba(255,213,79,0.15)`;
          ctx.beginPath();
          for (let i = 0; i < 8; i++) {
            const a2 = (i / 8) * Math.PI * 2;
            ctx.lineTo(Math.cos(a2) * p.r, Math.sin(a2) * p.r);
          }
          ctx.fill();
          ctx.restore();
        });
      } else if (weather.id === "fog") {
        particles.forEach((p) => {
          ctx.fillStyle = `rgba(200,200,200,${p.a})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
          p.x += p.vx;
          if (p.x > W + p.r) p.x = -p.r;
        });
      } else if (weather.id === "thunder") {
        particles.forEach((p) => {
          p.timer--;
          if (p.timer <= 0) {
            p.flash = true;
            p.timer = 60 + Math.random() * 120;
            p.x = Math.random() * W;
          }
          if (p.flash) {
            ctx.strokeStyle = "rgba(255,213,79,0.9)";
            ctx.lineWidth = 2;
            ctx.beginPath();
            let cy = 0;
            ctx.moveTo(p.x, 0);
            while (cy < H) {
              cy += 20 + Math.random() * 20;
              ctx.lineTo(p.x + (Math.random() - 0.5) * 30, cy);
            }
            ctx.stroke();
            p.flash = false;
          }
        });
      }
      raf = requestAnimationFrame(draw);
    }
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [weather]);
  if (!weather || weather.id === "clear") return null;
  return (
    <canvas
      ref={canvasRef}
      style={{
        position: "absolute",
        inset: 0,
        width: "100%",
        height: "100%",
        pointerEvents: "none",
        zIndex: 5,
        opacity: 0.55,
      }}
    />
  );
}

// ── Status Badge ──────────────────────────────────────────────────────
export function StatusBadge({ status }) {
  if (!status) return null;
  const s = STATUSES[status.type];
  if (!s) return null;
  return (
    <span
      style={{
        fontFamily: "'Press Start 2P',monospace",
        fontSize: "9px",
        color: s.color,
        background: `${s.color}20`,
        border: `1px solid ${s.color}50`,
        borderRadius: 5,
        padding: "2px 6px",
        marginLeft: 5,
        animation: "pulse 1s infinite",
      }}
    >
      {s.icon}
      {s.name}
    </span>
  );
}

// ── Weather Banner ────────────────────────────────────────────────────
export function WeatherBanner({ weather }) {
  if (!weather || weather.id === "clear") return null;
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 8,
        background: "rgba(0,0,0,0.5)",
        border: `1px solid rgba(255,255,255,0.08)`,
        borderRadius: 8,
        padding: "5px 10px",
        marginBottom: 8,
      }}
    >
      <span style={{ fontSize: "16px" }}>{weather.icon}</span>
      <div>
        <div style={{ fontFamily: "'Press Start 2P',monospace", fontSize: "8px", color: "#FFD54F" }}>
          {weather.name}
        </div>
        <div style={{ fontFamily: "'Press Start 2P',monospace", fontSize: "7px", color: "#444" }}>
          {weather.desc}
        </div>
      </div>
    </div>
  );
}

// ── Streak Banner ─────────────────────────────────────────────────────
export function StreakBanner({ streak }) {
  return (
    <div
      style={{
        position: "fixed",
        top: "50%",
        left: "50%",
        transform: "translate(-50%,-50%)",
        zIndex: 500,
        textAlign: "center",
        animation: "slideIn 0.3s ease",
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          background: "linear-gradient(135deg,rgba(255,107,53,0.95),rgba(255,213,79,0.95))",
          borderRadius: 16,
          padding: "20px 36px",
          boxShadow: "0 0 80px rgba(255,107,53,0.6)",
        }}
      >
        <div style={{ fontSize: "36px", marginBottom: 6 }}>🔥</div>
        <div
          style={{
            fontFamily: "'Press Start 2P',monospace",
            fontSize: "16px",
            color: "#fff",
            marginBottom: 4,
          }}
        >
          WIN STREAK!
        </div>
        <div style={{ fontFamily: "'Press Start 2P',monospace", fontSize: "12px", color: "#fff" }}>
          {streak} IN A ROW!
        </div>
        {streak >= 3 && (
          <div
            style={{ fontFamily: "'Press Start 2P',monospace", fontSize: "9px", color: "#fff", marginTop: 6 }}
          >
            💰 COIN BONUS ×{streak >= 5 ? 3 : 2}!
          </div>
        )}
      </div>
    </div>
  );
}

// ── Type Matchup Preview ──────────────────────────────────────────────
export function MatchupPreview({ move, enemyTypes }) {
  if (!move || !enemyTypes) return null;
  const eff = (() => {
    let m = 1;
    for (const d of enemyTypes) m *= (TYPE_CHART[move.type] || {})[d] ?? 1;
    return m;
  })();
  const stab = false; // shown separately
  const label =
    eff >= 2
      ? "SUPER EFFECTIVE!"
      : eff === 1.5
        ? "Effective"
        : eff === 0
          ? "No Effect"
          : eff < 1
            ? "Not Very Effective"
            : "Normal";
  const col = eff >= 2 ? "#4CAF50" : eff === 0 ? "#555" : eff < 1 ? "#f44336" : "#888";
  return (
    <div
      style={{
        position: "absolute",
        bottom: "100%",
        left: "50%",
        transform: "translateX(-50%)",
        background: "rgba(4,4,14,0.97)",
        border: `1px solid ${col}55`,
        borderRadius: 8,
        padding: "5px 10px",
        whiteSpace: "nowrap",
        zIndex: 50,
        marginBottom: 4,
        pointerEvents: "none",
      }}
    >
      <div style={{ fontFamily: "'Press Start 2P',monospace", fontSize: "8px", color: col }}>
        {eff >= 2 ? "💥" : eff === 0 ? "❌" : eff < 1 ? "😶" : "→"} {label}
      </div>
      <div style={{ fontFamily: "'Press Start 2P',monospace", fontSize: "7px", color: "#333", marginTop: 2 }}>
        ×{eff} dmg
      </div>
    </div>
  );
}

export function MegaEvolutionAnim({ onDone, isGiga }) {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    canvas.width = canvas.offsetWidth || 300;
    canvas.height = canvas.offsetHeight || 200;
    const W = canvas.width,
      H = canvas.height,
      ctx = canvas.getContext("2d");
    let t = 0,
      raf;
    const colors = isGiga
      ? ["#FFD54F", "#FF6B35", "#FF8A80", "#fff", "#FFD54F", "#FF6B35"]
      : ["#7C4DFF", "#F06292", "#4FC3F7", "#FFD54F", "#FF6B35", "#fff"];

    function draw() {
      ctx.clearRect(0, 0, W, H);
      const phase = t / 100;

      // Background flash
      if (phase < 0.3) {
        const alpha = Math.sin((phase / 0.3) * Math.PI);
        ctx.fillStyle = isGiga
          ? `rgba(255,213,79,${(alpha * 0.7).toFixed(2)})`
          : `rgba(124,77,255,${(alpha * 0.6).toFixed(2)})`;
        ctx.fillRect(0, 0, W, H);
      }

      // Spinning energy rings
      for (let r = 0; r < 3; r++) {
        const rad = 40 + r * 25 + Math.sin(t * 0.08 + r) * 10;
        const angleOff = (r / 3) * Math.PI * 2 + t * 0.12 * (r % 2 === 0 ? 1 : -1);
        for (let i = 0; i < 12; i++) {
          const a = angleOff + (i / 12) * Math.PI * 2;
          const x = W / 2 + Math.cos(a) * rad,
            y = H / 2 + Math.sin(a) * rad * 0.65;
          const c = colors[(i + r) % colors.length];
          ctx.fillStyle = c;
          const sz = 6 + Math.sin(t * 0.15 + i) * 3;
          ctx.fillRect(x - sz / 2, y - sz / 2, sz, sz);
          ctx.fillStyle = "rgba(255,255,255,0.5)";
          ctx.fillRect(x - sz / 4, y - sz / 4, sz / 2, sz / 2);
        }
      }

      // Particle burst
      for (let i = 0; i < 20; i++) {
        const a = (i / 20) * Math.PI * 2 + t * 0.06;
        const rad2 = (50 + t * 2) * Math.min(1, phase * 3);
        const x = W / 2 + Math.cos(a) * rad2,
          y = H / 2 + Math.sin(a) * rad2 * 0.6;
        const alpha = Math.max(0, 1 - phase * 2);
        ctx.fillStyle = `rgba(255,255,255,${(alpha * 0.8).toFixed(2)})`;
        ctx.fillRect(x - 3, y - 3, 6, 6);
      }

      // Center glow
      const glowR = 20 + Math.sin(t * 0.2) * 8;
      const grd = ctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, glowR * 3);
      grd.addColorStop(0, isGiga ? "rgba(255,213,79,0.9)" : "rgba(124,77,255,0.9)");
      grd.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = grd;
      ctx.beginPath();
      ctx.arc(W / 2, H / 2, glowR * 3, 0, Math.PI * 2);
      ctx.fill();

      // Text
      if (phase > 0.35) {
        const textAlpha = Math.min(1, (phase - 0.35) * 4);
        ctx.save();
        ctx.shadowBlur = 20;
        ctx.shadowColor = isGiga ? "#FFD54F" : "#7C4DFF";
        ctx.fillStyle = `rgba(255,255,255,${textAlpha.toFixed(2)})`;
        ctx.font = `bold ${Math.round(12 + Math.sin(t * 0.1) * 2)}px 'Press Start 2P',monospace`;
        ctx.textAlign = "center";
        ctx.fillText(isGiga ? "GIGANTAMAX!" : "MEGA EVOLVED!", W / 2, H / 2 + 5);
        ctx.restore();
      }

      t++;
      if (t > 100) {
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
        zIndex: 20,
      }}
    />
  );
}
