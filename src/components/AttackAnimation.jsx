import { useEffect, useRef } from "react";
import { TC } from "../data/constants";

// ══════════════════════════════════════════════════════════════════════
//  ATTACK ANIMATION — unique per type, pixel art style
// ══════════════════════════════════════════════════════════════════════
export function AttackAnimation({ type, fromPlayer, onDone, isZMove, isMega, isGiga }) {
  const canvasRef = useRef(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const W = 600,
      H = 220;
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d");
    const col = TC[type] || "#fff";
    const [R, G, B] = col.match(/\w\w/g).map((h) => parseInt(h, 16));
    const PX = isZMove ? 11 : isGiga ? 10 : isMega ? 9 : 6;
    const totalFrames = isZMove ? 88 : isGiga ? 80 : isMega ? 72 : 55;
    const srcX = fromPlayer ? W * 0.18 : W * 0.78,
      srcY = H * 0.6;
    const dstX = fromPlayer ? W * 0.78 : W * 0.18,
      dstY = H * 0.45;
    const lerp = (a, b, t) => a + (b - a) * t;
    const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

    // Helper: draw pixel-art square
    const px = (x, y, w, h, r, g, b, a) => {
      if (a <= 0.01) return;
      ctx.fillStyle = `rgba(${r},${g},${b},${Math.min(1, a)})`;
      ctx.fillRect(Math.round(x), Math.round(y), w, h);
    };

    // Build type-specific animation function
    function buildAnim() {
      // FIRE — rolling fireballs with trails and sparks
      if (type === "fire") {
        const balls = Array.from({ length: isZMove ? 8 : isGiga ? 6 : 4 }, (_, i) => ({
          delay: i * 4,
          trail: [],
        }));
        return (f) => {
          balls.forEach((ball) => {
            const ef = f - ball.delay;
            if (ef < 0) return;
            const t = ease(Math.min(1, ef / 38));
            const x = lerp(srcX, dstX, t),
              y = lerp(srcY, dstY, t) + Math.sin(t * Math.PI) * -15;
            ball.trail.push({ x, y, a: 1 });
            if (ball.trail.length > 10) ball.trail.shift();
            // Trail
            ball.trail.forEach((p, i) => {
              const a = (i / ball.trail.length) * 0.7;
              px(p.x - PX / 2, p.y - PX / 2, PX, PX, 255, 140, 20, a);
              p.a -= 0.08;
            });
            // Core fireball
            const sz = PX * (1.8 - t * 0.4);
            px(x - sz, y - sz, sz * 2, sz * 2, 255, 80, 10, 0.95);
            px(x - sz * 0.7, y - sz * 0.7, sz * 1.4, sz * 1.4, 255, 180, 50, 0.9);
            px(x - sz * 0.3, y - sz * 0.3, sz * 0.6, sz * 0.6, 255, 240, 200, 0.85);
            // Sparks
            if (f % 3 === 0)
              for (let s = 0; s < 4; s++) {
                const a = (s / 4) * Math.PI * 2;
                px(x + Math.cos(a) * PX * 2, y + Math.sin(a) * PX * 2, PX * 0.8, PX * 0.8, 255, 200, 50, 0.7);
              }
          });
        };
      }
      // WATER — arcing water wave with bubbles
      if (type === "water") {
        const drops = Array.from({ length: isZMove ? 14 : 6 }, (_, i) => ({
          delay: i * 3,
          oy: (i - 3) * 12,
        }));
        return (f) => {
          drops.forEach((d) => {
            const ef = f - d.delay;
            if (ef < 0) return;
            const t = ease(Math.min(1, ef / 34));
            const x = lerp(srcX, dstX, t),
              y = lerp(srcY, dstY, t) + d.oy * (1 - t) + Math.sin(t * Math.PI) * -20;
            // Teardrop
            px(x - PX / 2, y - PX, PX, PX * 1.5, R, G, B, 0.92);
            px(x - PX * 0.8, y - PX * 0.3, PX * 1.6, PX, 170, 230, 255, 0.85);
            px(x - PX * 0.3, y - PX * 1.2, PX * 0.6, PX * 0.6, 220, 245, 255, 0.8);
            // Ripples on hit
            if (t > 0.9) {
              const r2 = (t - 0.9) * 10 * PX;
              for (let i = 0; i < 8; i++) {
                const a = (i / 8) * Math.PI * 2;
                px(
                  dstX + Math.cos(a) * r2 - PX / 2,
                  dstY + Math.sin(a) * r2 - PX / 2,
                  PX,
                  PX,
                  R,
                  G,
                  B,
                  (1 - t) * 5,
                );
              }
            }
          });
        };
      }
      // GRASS — spinning leaf cluster
      if (type === "grass") {
        const leaves = Array.from({ length: isZMove ? 12 : 6 }, (_, i) => ({
          delay: i * 2,
          angle: i * ((Math.PI * 2) / 6),
        }));
        return (f) => {
          const t = ease(Math.min(1, f / 42));
          const cx = lerp(srcX, dstX, t),
            cy = lerp(srcY, dstY, t);
          leaves.forEach((leaf) => {
            const ef = f - leaf.delay;
            if (ef < 0) return;
            const spin = leaf.angle + ef * 0.18;
            const r2 = PX * (2 + Math.sin(ef * 0.2) * 0.5);
            const lx = cx + Math.cos(spin) * r2 * 3,
              ly = cy + Math.sin(spin) * r2 * 1.8;
            // Leaf shape
            px(lx - PX, ly - PX / 2, PX * 2, PX, R, G, B, 0.9);
            px(lx - PX / 2, ly - PX, PX, PX * 2, R, G, B, 0.9);
            px(lx - PX * 0.4, ly - PX * 0.4, PX * 0.8, PX * 0.8, 200, 255, 180, 0.7);
          });
        };
      }
      // ELECTRIC — zigzag lightning bolt
      if (type === "electric") {
        const segs = 14;
        const path = [];
        for (let i = 0; i <= segs; i++) {
          const t2 = i / segs;
          path.push({
            x: lerp(srcX, dstX, t2) + (i > 0 && i < segs ? (Math.random() - 0.5) * 45 : 0),
            y: lerp(srcY, dstY, t2) + (i > 0 && i < segs ? (Math.random() - 0.5) * 35 : 0),
          });
        }
        path[0] = { x: srcX, y: srcY };
        path[segs] = { x: dstX, y: dstY };
        return (f) => {
          const reveal = Math.min(1, f / (totalFrames * 0.55)),
            vs = Math.floor(reveal * segs),
            fl = f % 4 < 3 ? 1 : 0.4;
          for (let i = 0; i < vs; i++) {
            const p = path[i],
              q = path[i + 1];
            for (let s = 0; s <= 16; s++) {
              const tt = s / 16,
                lx = lerp(p.x, q.x, tt),
                ly = lerp(p.y, q.y, tt);
              px(lx - PX / 2, ly - PX / 2, PX, PX, 255, 255, 120, fl * 0.95);
              px(lx - PX, ly - PX, PX * 2, PX * 2, R, G, B, fl * 0.3);
            }
          }
          // Spark at tip
          if (vs > 0 && vs <= segs) {
            const p = path[vs - 1];
            for (let s = 0; s < 8; s++) {
              const a = (s / 8) * Math.PI * 2;
              px(
                p.x + Math.cos(a) * PX * 1.5 - PX / 2,
                p.y + Math.sin(a) * PX * 1.5 - PX / 2,
                PX,
                PX,
                255,
                255,
                200,
                0.9,
              );
            }
          }
        };
      }
      // ICE — crystalline shards flying
      if (type === "ice") {
        const shards = Array.from({ length: isZMove ? 10 : 5 }, (_, i) => ({
          delay: i * 2,
          oy: (i - 2) * 14,
          angle: i * 0.4,
        }));
        return (f) => {
          shards.forEach((s) => {
            const ef = f - s.delay;
            if (ef < 0) return;
            const t = ease(Math.min(1, ef / 34));
            const x = lerp(srcX, dstX, t),
              y = lerp(srcY, dstY, t) + s.oy * (1 - t);
            const rot = s.angle + ef * 0.1;
            // Crystal cross
            px(x - PX * 1.6, y - PX / 3, PX * 3.2, PX * 0.7, 160, 230, 255, 0.95);
            px(x - PX / 3, y - PX * 1.6, PX * 0.7, PX * 3.2, 160, 230, 255, 0.95);
            px(x - PX * 1, y - PX * 1, PX * 0.6, PX * 0.6, 220, 245, 255, 0.85);
            px(x + PX * 0.4, y - PX * 1, PX * 0.6, PX * 0.6, 220, 245, 255, 0.85);
            px(x - PX * 1, y + PX * 0.4, PX * 0.6, PX * 0.6, 220, 245, 255, 0.85);
            px(x + PX * 0.4, y + PX * 0.4, PX * 0.6, PX * 0.6, 220, 245, 255, 0.85);
          });
        };
      }
      // PSYCHIC — expanding ripple rings with orb
      if (type === "psychic") {
        const rings = [{ start: 0 }, { start: 8 }, { start: 16 }, { start: 24 }];
        return (f) => {
          // Traveling orb
          const t = ease(Math.min(1, f / (totalFrames * 0.6)));
          const cx = lerp(srcX, dstX, t),
            cy = lerp(srcY, dstY, t);
          const wobble = Math.sin(f * 0.5) * 5;
          px(cx - PX * 1.2 + wobble / 2, cy - PX * 1.2, PX * 2.4, PX * 2.4, R, G, B, 0.9);
          px(cx - PX * 0.7, cy - PX * 0.7, PX * 1.4, PX * 1.4, 255, 180, 255, 0.85);
          px(cx - PX * 0.3, cy - PX * 0.3, PX * 0.6, PX * 0.6, 255, 240, 255, 1);
          // Trail
          for (let tr = 1; tr <= 4; tr++) {
            const tt = Math.max(0, t - tr * 0.05);
            const tx = lerp(srcX, dstX, tt),
              ty = lerp(srcY, dstY, tt);
            px(tx - PX / 2, ty - PX / 2, PX, PX, R, G, B, 0.4 - tr * 0.08);
          }
          // Rings at destination
          rings.forEach((ring) => {
            const ef = f - ring.start;
            if (ef < 0) return;
            const rad = ef * 5,
              alpha = Math.max(0, 1 - ef / 28) * 0.85;
            for (let i = 0; i < 24; i++) {
              const a = (i / 24) * Math.PI * 2;
              px(
                dstX + Math.cos(a) * rad - PX / 2,
                dstY + Math.sin(a) * rad * 0.65 - PX / 2,
                PX,
                PX,
                R,
                G,
                B,
                alpha,
              );
            }
          });
        };
      }
      // GHOST — shadowy orb with phantom wisps
      if (type === "ghost") {
        return (f) => {
          const t = ease(Math.min(1, f / (totalFrames * 0.6)));
          const cx = lerp(srcX, dstX, t),
            cy = lerp(srcY, dstY, t);
          const wobble = Math.sin(f * 0.4) * 7;
          // Wisps
          for (let i = 0; i < 8; i++) {
            const a = (i / 8) * Math.PI * 2 + f * 0.1;
            const r2 = PX * 2.5 + Math.sin(f * 0.3 + i) * 3;
            px(cx + Math.cos(a) * r2 - PX / 2, cy + Math.sin(a) * r2 * 0.7 - PX / 2, PX, PX, R, G, B, 0.65);
          }
          // Core
          px(cx - PX * 1.2 + wobble / 2, cy - PX * 1.2, PX * 2.4, PX * 2.4, 80, 50, 120, 0.9);
          px(cx - PX * 0.9, cy - PX * 0.9, PX * 1.8, PX * 1.8, R, G, B, 0.85);
          px(cx - PX * 0.4, cy - PX * 0.4, PX * 0.8, PX * 0.8, 200, 170, 255, 0.9);
          // Trail
          for (let tr = 1; tr <= 5; tr++) {
            const tt = Math.max(0, t - tr * 0.06);
            const tx = lerp(srcX, dstX, tt),
              ty = lerp(srcY, dstY, tt);
            px(tx - PX / 2, ty - PX / 2, PX, PX, R, G, B, 0.45 - tr * 0.08);
          }
        };
      }
      // DRAGON — powerful energy beam
      if (type === "dragon") {
        return (f) => {
          const reveal = Math.min(1, f / (totalFrames * 0.55));
          const steps = Math.floor(reveal * 22);
          for (let i = 0; i < steps; i++) {
            const t = i / 22;
            const bx = lerp(srcX, dstX, t),
              by = lerp(srcY, dstY, t);
            const w = PX * (2.8 - t * 0.7);
            px(bx - w, by - w / 3, w * 2, w * 0.7, 100, 50, 200, 0.9 - t * 0.2);
            px(bx - w / 2, by - w / 4, w, w / 2, R, G, B, 0.85 - t * 0.2);
            px(bx - w * 0.3, by - w * 0.15, w * 0.6, w * 0.3, 210, 180, 255, 0.8 - t * 0.2);
          }
          // Dragon energy burst at end
          if (reveal > 0.85) {
            const ef = (reveal - 0.85) / 0.15;
            for (let i = 0; i < 16; i++) {
              const a = (i / 16) * Math.PI * 2;
              const r2 = ef * PX * 5;
              px(
                dstX + Math.cos(a) * r2 - PX / 2,
                dstY + Math.sin(a) * r2 - PX / 2,
                PX,
                PX,
                R,
                G,
                B,
                ef * 0.9,
              );
            }
          }
        };
      }
      // FIGHTING — rushing fist + shockwave
      if (type === "fighting") {
        return (f) => {
          const t = ease(Math.min(1, f / (totalFrames * 0.45)));
          if (t < 1) {
            const sx = lerp(srcX, dstX, t),
              sy = lerp(srcY, dstY, t);
            // Fist rush streaks
            for (let i = 0; i < 5; i++) {
              const off = (i - 2) * PX * 1.3;
              px(
                lerp(srcX, sx, 0.3),
                sy + off,
                sx - lerp(srcX, sx, 0.3),
                PX * 0.7,
                R,
                G,
                B,
                0.5 * (1 - i * 0.12),
              );
            }
            px(sx - PX * 1.2, sy - PX * 1.2, PX * 2.4, PX * 2.4, 255, 180, 150, 0.95);
            px(sx - PX * 0.7, sy - PX * 0.7, PX * 1.4, PX * 1.4, 255, 220, 200, 0.9);
          }
          if (f > totalFrames * 0.4) {
            const ef = f - totalFrames * 0.4;
            [0, 7, 14].forEach((d) => {
              const wf = ef - d;
              if (wf < 0) return;
              const r2 = wf * 4.5,
                al = Math.max(0, 1 - wf / 22) * 0.9;
              for (let i = 0; i < 14; i++) {
                const a = (i / 14) * Math.PI * 2;
                px(
                  dstX + Math.cos(a) * r2 - PX / 2,
                  dstY + Math.sin(a) * r2 * 0.7 - PX / 2,
                  PX,
                  PX,
                  R,
                  G,
                  B,
                  al,
                );
              }
            });
          }
        };
      }
      // DARK — slash marks
      if (type === "dark") {
        const slashes = [
          { dx: -22, dy: -16, delay: 0 },
          { dx: 2, dy: 0, delay: 7 },
          { dx: 22, dy: 16, delay: 14 },
        ];
        return (f) => {
          const t = ease(Math.min(1, f / (totalFrames * 0.55)));
          if (t < 1) {
            const sx = lerp(srcX, dstX, t),
              sy = lerp(srcY, dstY, t);
            px(sx - PX, sy - PX, PX * 2, PX * 2, R, G, B, 0.85);
          }
          slashes.forEach((sl) => {
            const ef = f - sl.delay;
            if (ef < 0) return;
            const alpha = Math.max(0, 1 - ef / 20) * 0.95;
            for (let i = 0; i < 10; i++) {
              const tt = i / 9;
              px(
                dstX + sl.dx - PX * 2 + tt * PX * 4,
                dstY + sl.dy - PX * 2 + tt * PX * 4,
                PX,
                PX,
                R,
                G,
                B,
                alpha,
              );
            }
          });
        };
      }
      // POISON — toxic bubbles
      if (type === "poison") {
        const bubbles = Array.from({ length: 7 }, (_, i) => ({ delay: i * 3, oy: (i - 3) * 13 }));
        return (f) => {
          bubbles.forEach((b) => {
            const ef = f - b.delay;
            if (ef < 0) return;
            const t = ease(Math.min(1, ef / 32));
            const x = lerp(srcX, dstX, t),
              y = lerp(srcY, dstY, t) + b.oy * (1 - t);
            for (let i = 0; i < 8; i++) {
              const a = (i / 8) * Math.PI * 2;
              px(
                x + Math.cos(a) * PX * 1.5 - PX / 2,
                y + Math.sin(a) * PX * 1.5 - PX / 2,
                PX,
                PX,
                R,
                G,
                B,
                0.85,
              );
            }
            px(x - PX * 0.8, y - PX * 0.8, PX, PX, 255, 220, 255, 0.6);
            px(x - PX * 0.3, y - PX * 0.3, PX * 0.5, PX * 0.5, 255, 240, 255, 0.5);
          });
        };
      }
      // GROUND — boulders + dust
      if (type === "ground") {
        const rocks = Array.from({ length: 5 }, (_, i) => ({
          delay: i * 3,
          oy: (i - 2) * 16,
          sz: PX * (1.3 + i * 0.25),
        }));
        return (f) => {
          // Ground shockwave
          if (f > totalFrames * 0.3) {
            const ef = f - totalFrames * 0.3;
            for (let i = 0; i < 6; i++) {
              const a = (i / 6) * Math.PI;
              px(
                dstX + Math.cos(a) * ef * 2 - PX / 2,
                dstY + Math.sin(a) * ef * 0.5 + PX - PX / 2,
                PX,
                PX,
                R,
                G,
                B,
                Math.max(0, 1 - ef / 30) * 0.7,
              );
            }
          }
          rocks.forEach((r) => {
            const ef = f - r.delay;
            if (ef < 0) return;
            const t = ease(Math.min(1, ef / 36));
            const x = lerp(srcX, dstX, t),
              y = lerp(srcY, dstY, t) + r.oy * (1 - t) * 0.6;
            px(x - r.sz / 2, y - r.sz / 2, r.sz, r.sz, R, G, B, 0.92);
            px(x - r.sz * 0.35, y - r.sz * 0.35, r.sz * 0.5, r.sz * 0.5, 200, 175, 145, 0.5);
            // Dust trail
            for (let tr = 1; tr <= 3; tr++) {
              const tt = Math.max(0, t - tr * 0.08);
              const tx = lerp(srcX, dstX, tt),
                ty = lerp(srcY, dstY, tt);
              px(tx - PX / 2, ty - PX / 2, PX, PX, R, G, B, 0.3 - tr * 0.08);
            }
          });
        };
      }
      // ROCK — stone projectile
      if (type === "rock") {
        const stones = Array.from({ length: 4 }, (_, i) => ({ delay: i * 4, oy: (i - 1.5) * 18 }));
        return (f) => {
          stones.forEach((s) => {
            const ef = f - s.delay;
            if (ef < 0) return;
            const t = ease(Math.min(1, ef / 34));
            const x = lerp(srcX, dstX, t),
              y = lerp(srcY, dstY, t) + s.oy * (1 - t);
            const sz = PX * 1.6;
            px(x - sz / 2, y - sz / 2, sz, sz, R, G, B, 0.92);
            px(x - sz * 0.3, y - sz * 0.3, sz * 0.5, sz * 0.5, 190, 165, 140, 0.6);
            // Chip fragments
            if (f % 5 === 0)
              for (let i = 0; i < 3; i++) {
                px(
                  x + (Math.random() - 0.5) * PX * 3,
                  y + (Math.random() - 0.5) * PX * 3,
                  PX * 0.7,
                  PX * 0.7,
                  R,
                  G,
                  B,
                  0.5,
                );
              }
          });
        };
      }
      // BUG — spinning energy burst
      if (type === "bug") {
        return (f) => {
          const t = ease(Math.min(1, f / (totalFrames * 0.6)));
          const cx = lerp(srcX, dstX, t),
            cy = lerp(srcY, dstY, t);
          for (let i = 0; i < 10; i++) {
            const a = (i / 10) * Math.PI * 2 + f * 0.18;
            const r2 = PX * 2.2 + Math.sin(f * 0.3 + i) * 2;
            px(cx + Math.cos(a) * r2 - PX / 2, cy + Math.sin(a) * r2 * 0.8 - PX / 2, PX, PX, R, G, B, 0.88);
          }
          px(cx - PX * 0.8, cy - PX * 0.8, PX * 1.6, PX * 1.6, 220, 240, 100, 0.9);
          px(cx - PX * 0.4, cy - PX * 0.4, PX * 0.8, PX * 0.8, 255, 255, 200, 0.85);
        };
      }
      // FLYING — wind arcs sweeping across
      if (type === "flying") {
        const arcs = Array.from({ length: 4 }, (_, i) => ({ delay: i * 5, oy: (i - 1.5) * 20 }));
        return (f) => {
          arcs.forEach((arc) => {
            const ef = f - arc.delay;
            if (ef < 0) return;
            const t = ease(Math.min(1, ef / 32));
            const progX = lerp(srcX, dstX, t),
              progY = lerp(srcY, dstY, t) + arc.oy;
            const arcW = Math.min(ef * 8, W * 0.5);
            for (let s = 0; s < 12; s++) {
              const p = s / 11;
              px(
                progX + Math.cos(p * Math.PI * 0.6 - 0.3) * arcW - PX / 2,
                progY + Math.sin(p * Math.PI * 0.6 - 0.3) * PX * 2 - PX / 2,
                PX,
                PX,
                R,
                G,
                B,
                0.85 * (1 - p * 0.3),
              );
            }
          });
        };
      }
      // STEEL — metallic shards beam
      if (type === "steel") {
        return (f) => {
          const t = Math.min(1, f / (totalFrames * 0.6));
          const steps = Math.floor(t * 18);
          for (let i = 0; i < steps; i++) {
            const tt = i / 18,
              bx = lerp(srcX, dstX, tt),
              by = lerp(srcY, dstY, tt),
              sz = PX * (1.8 - tt * 0.5);
            px(bx - sz, by - sz / 3, sz * 2, sz * 0.7, R, G, B, 0.92 - tt * 0.25);
            px(bx - sz / 2, by - sz / 4, sz, sz / 2, 230, 240, 250, 0.4 - tt * 0.2);
          }
        };
      }
      // FAIRY — sparkling stars
      if (type === "fairy") {
        const stars = Array.from({ length: isZMove ? 16 : 8 }, (_, i) => ({
          delay: i * 2,
          ox: (Math.random() - 0.5) * 14,
          oy: (Math.random() - 0.5) * 28,
        }));
        return (f) => {
          stars.forEach((s) => {
            const ef = f - s.delay;
            if (ef < 0) return;
            const t = ease(Math.min(1, ef / 30));
            const x = lerp(srcX, dstX, t) + s.ox * (1 - t),
              y = lerp(srcY, dstY, t) + s.oy * (1 - t);
            const sz = PX * (1.3 + Math.sin(ef * 0.5) * 0.3);
            // Star shape
            px(x - sz * 1.8, y - sz / 3, sz * 3.6, sz * 0.7, R, G, B, 0.88);
            px(x - sz / 3, y - sz * 1.8, sz * 0.7, sz * 3.6, R, G, B, 0.88);
            px(x - sz / 2, y - sz / 2, sz, sz, 255, 240, 255, 0.95);
          });
        };
      }
      // NORMAL — fast solid projectile
      if (type === "normal") {
        return (f) => {
          const t = ease(Math.min(1, f / (totalFrames * 0.55)));
          const x = lerp(srcX, dstX, t),
            y = lerp(srcY, dstY, t);
          const sz = PX * 2;
          px(x - sz, y - sz / 2, sz * 2, sz, R, G, B, 0.92);
          px(x - sz * 0.6, y - sz * 0.4, sz * 1.2, sz * 0.8, 240, 240, 240, 0.7);
          for (let tr = 1; tr <= 5; tr++) {
            const tt = Math.max(0, t - tr * 0.07);
            const tx = lerp(srcX, dstX, tt),
              ty = lerp(srcY, dstY, tt);
            px(tx - PX / 2, ty - PX / 2, PX, PX, R, G, B, 0.45 - tr * 0.07);
          }
        };
      }
      // Default fallback
      return (f) => {
        const t = ease(Math.min(1, f / (totalFrames * 0.6)));
        const x = lerp(srcX, dstX, t),
          y = lerp(srcY, dstY, t);
        px(x - PX, y - PX, PX * 2, PX * 2, R, G, B, 0.9);
        px(x - PX / 2, y - PX / 2, PX, PX, 255, 255, 255, 0.8);
      };
    }

    const drawFrame = buildAnim();
    let frame = 0,
      raf;
    function draw() {
      ctx.clearRect(0, 0, W, H);
      // Special screen flashes for Z-move, Giga, Mega
      if (isZMove && frame < 14) {
        ctx.fillStyle = `rgba(${R},${G},${B},${(0.55 - frame * 0.04).toFixed(2)})`;
        ctx.fillRect(0, 0, W, H);
      }
      if (isGiga && frame < 12) {
        ctx.fillStyle = `rgba(255,213,79,${(0.45 - frame * 0.038).toFixed(2)})`;
        ctx.fillRect(0, 0, W, H);
      }
      if (isMega && frame < 10) {
        ctx.fillStyle = `rgba(124,77,255,${(0.38 - frame * 0.038).toFixed(2)})`;
        ctx.fillRect(0, 0, W, H);
      }
      drawFrame(frame);
      // Impact flash
      const impF = Math.floor(totalFrames * 0.62);
      if (frame >= impF && frame < impF + 10) {
        ctx.fillStyle = `rgba(${R},${G},${B},${((1 - (frame - impF) / 10) * 0.3).toFixed(2)})`;
        ctx.fillRect(0, 0, W, H);
      }
      if (frame === impF) {
        const cnt = isZMove ? 28 : isGiga ? 22 : 16;
        for (let i = 0; i < cnt; i++) {
          const a = (i / cnt) * Math.PI * 2;
          const r2 = PX * (1 + Math.random() * 4);
          px(dstX + Math.cos(a) * r2 - PX / 2, dstY + Math.sin(a) * r2 * 0.7 - PX / 2, PX, PX, R, G, B, 0.95);
        }
        ctx.fillStyle = `rgba(255,255,255,0.88)`;
        ctx.fillRect(dstX - PX / 2, dstY - PX / 2, PX, PX);
      }
      frame++;
      if (frame < totalFrames + 10) raf = requestAnimationFrame(draw);
      else {
        onDone && onDone();
      }
    }
    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
    };
  }, []);
  return (
    <canvas
      ref={canvasRef}
      style={{
        position: "absolute",
        inset: 0,
        width: "100%",
        height: "100%",
        pointerEvents: "none",
        zIndex: 10,
      }}
    />
  );
}
