/** Fireworks drawn on a 2D canvas: no images, no libraries. `drawFireworks` is a pure function of time, so a frame can be redrawn at any moment. */

export type Shell = { t0: number; x: number; y: number; color: string; color2: string; sparks: number; spread: number; seed: number };

const PALETTE = ["#8b83ff", "#5eead4", "#fbbf24", "#fb7185", "#afa9ff", "#ffffff"];
const RISE = 0.7; // seconds from launch to burst
const LIFE = 1.6; // seconds a burst stays visible

function rng(seed: number) {
  let s = seed % 2147483647 || 1;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/** A show of `count` shells launched across the first 80% of `duration` seconds. */
export function planShow(count: number, duration: number, seed = 11): Shell[] {
  const r = rng(seed);
  return Array.from({ length: count }, () => ({
    t0: r() * duration * 0.8,
    x: 0.15 + r() * 0.7,
    y: 0.18 + r() * 0.35,
    color: PALETTE[Math.floor(r() * PALETTE.length)],
    color2: PALETTE[Math.floor(r() * PALETTE.length)],
    sparks: 28 + Math.floor(r() * 26),
    spread: 0.55 + r() * 0.5,
    seed: Math.floor(r() * 1e6),
  }));
}

/** Three small bursts for the greeting card, one after another. */
export function cardShells(light: boolean): Shell[] {
  return [
    { t0: 0, x: 0.3, y: 0.5, color: "#7c6bff", color2: "#fbbf24", sparks: 26, spread: 0.85, seed: 5 },
    { t0: 0.55, x: 0.58, y: 0.62, color: "#fb7185", color2: "#5eead4", sparks: 24, spread: 0.7, seed: 9 },
    { t0: 1.1, x: 0.82, y: 0.42, color: light ? "#0e8a5f" : "#5eead4", color2: "#8b83ff", sparks: 22, spread: 0.6, seed: 13 },
  ];
}
/** Length of one card loop, and the moment used for the still (reduced motion) card. */
export const CARD_LOOP = 3.2;
export const CARD_STILL_AT = 2.0;

/** Evening sky with stars and a skyline, for the full-screen show. */
export function drawSky(ctx: CanvasRenderingContext2D, w: number, h: number, t: number) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, "#070a1e");
  g.addColorStop(0.55, "#1b1f5e");
  g.addColorStop(0.85, "#4b3a8f");
  g.addColorStop(1, "#c2607a");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  const stars = rng(7);
  for (let i = 0; i < 90; i++) {
    const x = stars() * w;
    const y = stars() * h * 0.6;
    ctx.fillStyle = `rgba(255,255,255,${0.6 * (0.3 + 0.5 * Math.abs(Math.sin(t * 2 + i)))})`;
    ctx.fillRect(x, y, 1.3, 1.3);
  }
  const b = rng(3);
  const unit = Math.max(1, Math.min(w, h) / 400);
  let x = 0;
  while (x < w) {
    const bw = (20 + b() * 50) * unit;
    const bh = h * (0.06 + b() * 0.14);
    ctx.fillStyle = "#070a1e";
    ctx.fillRect(x, h - bh, bw, bh);
    ctx.fillStyle = "rgba(251,191,36,.55)";
    for (let wy = h - bh + 8 * unit; wy < h - 6 * unit; wy += 12 * unit)
      for (let wx = x + 5 * unit; wx < x + bw - 6 * unit; wx += 10 * unit) if (b() > 0.72) ctx.fillRect(wx, wy, 3 * unit, 4 * unit);
    x += bw + 2 * unit;
  }
}

/** Draws every shell at time `t` (seconds). `scale` is the device pixel ratio; `radius` is burst size as a share of the shorter side. */
export function drawFireworks(ctx: CanvasRenderingContext2D, w: number, h: number, t: number, shells: Shell[], opts: { scale?: number; radius?: number; light?: boolean } = {}) {
  const scale = opts.scale ?? 1;
  const radius = opts.radius ?? 0.22;
  ctx.globalCompositeOperation = opts.light ? "source-over" : "lighter";
  for (const s of shells) {
    const lt = t - s.t0;
    if (lt < 0) continue;
    const bx = s.x * w;
    const by = s.y * h;
    if (lt < RISE) {
      const e = 1 - Math.pow(1 - lt / RISE, 2);
      const yy = h - (h - by) * e;
      ctx.strokeStyle = "rgba(255,230,180,.8)";
      ctx.lineWidth = 2 * scale;
      ctx.beginPath();
      ctx.moveTo(bx, yy);
      ctx.lineTo(bx, yy + 18 * scale);
      ctx.stroke();
      continue;
    }
    const bt = lt - RISE;
    if (bt > LIFE) continue;
    const fade = 1 - bt / LIFE;
    const R = Math.min(w, h) * radius * s.spread * (1 - Math.exp(-bt * 3));
    const r = rng(s.seed);
    if (bt < 0.12) {
      ctx.fillStyle = `rgba(255,240,220,${0.25 * (1 - bt / 0.12)})`;
      ctx.beginPath();
      ctx.arc(bx, by, R * 0.5 + 4 * scale, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < s.sparks; i++) {
      const ang = (i / s.sparks) * Math.PI * 2 + r() * 0.2;
      const rr = R * (0.85 + r() * 0.3);
      const px = bx + Math.cos(ang) * rr;
      const py = by + Math.sin(ang) * rr + bt * bt * 22 * scale;
      const col = i % 3 ? s.color : s.color2;
      ctx.globalAlpha = fade * 0.35;
      ctx.strokeStyle = col;
      ctx.lineWidth = 1.4 * scale;
      ctx.beginPath();
      ctx.moveTo(bx + Math.cos(ang) * rr * 0.7, by + Math.sin(ang) * rr * 0.7 + bt * bt * 16 * scale);
      ctx.lineTo(px, py);
      ctx.stroke();
      ctx.globalAlpha = fade * (0.7 + 0.3 * Math.sin(bt * 30 + i));
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(px, py, 1.8 * scale, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  ctx.globalCompositeOperation = "source-over";
}
