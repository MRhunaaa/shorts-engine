// Horror6 "Suara dari Gaung", shots A: hook, title, climb, fall, lost, rim (true story, documentary; calm, smooth, synced).
// Two passes (dark navy / lit woodcut paper), parallax L(depth) + own scroll factors, static detail cached ONCE per pass into
// offscreen canvases, only living details drawn per frame. People = ./cast (hiker / friend). Props (gear, phone, signs) live here.
// Every time comes from timeline.json via types.ts (CUE / SHOT_RANGE / walkPhase / breathPhase / cricketsOn / mist).
import { C2, Pal } from "../horror1/paint";
import { Shot, RGB, SHOT_RANGE, CUE, W, H, MOON, DUSK, SIZE, move, settle, walkPhase, breathPhase, cricketsOn, mist, breeze } from "./types";
import { lit, fg, fogBand, hash, clamp, lerp, rcut, rough } from "./kit";
import { hiker, friend, SidePose, Joints } from "./cast";
import { sideJoints } from "../horror2/rig";

const TAU = Math.PI * 2;
type P2 = [number, number];
const pc = (p: Pal, l: string, d: string) => (lit(p) ? l : d);
const ink = (p: Pal) => (lit(p) ? p.ink : "#04070d");
const shade = (p: Pal, a = 0.42) => (lit(p) ? `rgba(26,16,10,${a})` : `rgba(0,0,0,${a * 0.9})`);
const AFTN: RGB = [255, 230, 190];
const [HA, HB] = SHOT_RANGE("hook"), [TA, TB] = SHOT_RANGE("title"), [CA, CB] = SHOT_RANGE("climb"), [FA, FB] = SHOT_RANGE("fall"), [OA, OB] = SHOT_RANGE("lost"), [RA, RB] = SHOT_RANGE("rim");

// ------------------------------------------------------------------ offscreen cache (per key + pass)
const CACHE = new Map<string, HTMLCanvasElement>();
function cached(c: C2, p: Pal, key: string, x: number, y: number, w: number, h: number, s: number, fn: (k: C2) => void) {
  const id = key + "|" + p.mode; let cv = CACHE.get(id);
  if (!cv) {
    cv = document.createElement("canvas"); cv.width = Math.ceil(w * s); cv.height = Math.ceil(h * s);
    const k = cv.getContext("2d")!; k.setTransform(s, 0, 0, s, -x * s, -y * s); k.lineCap = "round"; k.lineJoin = "round"; fn(k); CACHE.set(id, cv);
  }
  c.drawImage(cv, x, y, w, h);
}

// ------------------------------------------------------------------ atmosphere
const fogRGB = (p: Pal) => (lit(p) ? "214,206,188" : "64,80,108");
function fogSheet(c: C2, p: Pal, y0: number, y1: number, a: number, x0 = -300, x1 = W + 300) {
  const g = c.createLinearGradient(0, y0, 0, y1), col = fogRGB(p);
  g.addColorStop(0, `rgba(${col},0)`); g.addColorStop(0.5, `rgba(${col},${clamp(a)})`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.fillRect(x0, y0, x1 - x0, y1 - y0);
}
function glowDot(c: C2, x: number, y: number, r: number, a: number, rgb = "214,255,160") {
  const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${rgb},${clamp(a)})`); g.addColorStop(0.22, `rgba(${rgb},${clamp(a * 0.45)})`); g.addColorStop(1, `rgba(${rgb},0)`);
  c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r);
}
function puff(c: C2, p: Pal, x: number, y: number, r: number, a: number) {
  if (a <= 0.005) return; const rgb = lit(p) ? "222,206,176" : "90,100,120";
  for (let k = 0; k < 3; k++) { const px = x + (k - 1) * r * 0.45, py = y - k * r * 0.15, g = c.createRadialGradient(px, py, 0, px, py, r * (0.8 + 0.2 * k));
    g.addColorStop(0, `rgba(${rgb},${clamp(a * (0.55 - k * 0.12))})`); g.addColorStop(1, `rgba(${rgb},0)`); c.fillStyle = g; c.fillRect(px - 2 * r, py - 2 * r, 4 * r, 4 * r); }
}

// ------------------------------------------------------------------ nature primitives
function fern(c: C2, x: number, y: number, len: number, ang: number, sway: number, fill: string) {
  c.save(); c.translate(x, y); c.rotate(ang + sway * 0.06); c.strokeStyle = fill; c.fillStyle = fill; c.lineWidth = Math.max(1, len * 0.014);
  const P1: P2 = [len * 0.35, -len * 0.55], Q: P2 = [len * 0.8, -len * 0.62 + sway * len * 0.03];
  const B = (q: number): P2 => [2 * (1 - q) * q * P1[0] + q * q * Q[0], 2 * (1 - q) * q * P1[1] + q * q * Q[1]];
  c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(P1[0], P1[1], Q[0], Q[1]); c.stroke();
  c.beginPath();
  for (let i = 2; i < 16; i++) {
    const q = i / 16, [bx, by] = B(q), [nx, ny] = B(q + 0.02), dx = nx - bx, dy = ny - by, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, pl = len * 0.13 * (1 - q * 0.85);
    for (const s of [-1, 1]) { const px = bx + (-uy * s + ux * 0.5) * pl, py = by + (ux * s + uy * 0.5) * pl; c.moveTo(bx, by); c.quadraticCurveTo((bx + px) / 2 - uy * s * pl * 0.25, (by + py) / 2 + ux * s * pl * 0.25, px, py); c.quadraticCurveTo((bx + px) / 2 + uy * s * pl * 0.1, (by + py) / 2 - ux * s * pl * 0.1, bx, by); }
  }
  c.fill(); c.restore();
}
function fernClump(c: C2, x: number, y: number, len: number, n: number, seed: number, fill: string, sway = 0) {
  for (let k = 0; k < n; k++) fern(c, x + (k - n / 2) * len * 0.06, y, len * (0.7 + 0.4 * hash(seed + k)), -1.75 + (k / Math.max(1, n - 1)) * 1.9 + (hash(seed * 3 + k) - 0.5) * 0.2, sway * (0.6 + 0.6 * hash(k + seed)), fill);
}
function tussock(c: C2, x: number, y: number, h: number, n: number, sway: number, seed: number, fill: string, w = 2.4) {
  c.fillStyle = fill; c.beginPath();
  for (let k = 0; k < n; k++) {
    const h1 = hash(seed + k * 1.31), h2 = hash(seed * 1.7 + k * 2.9), a = (h1 - 0.5) * 1.35, L = h * (0.5 + 0.5 * h2), bx = x + (h2 - 0.5) * h * 0.22;
    const tx = bx + Math.sin(a) * L + sway * L * (0.6 + 0.8 * h1), ty = y - Math.cos(a) * L * 0.95, mx = bx + Math.sin(a) * L * 0.45 + sway * L * 0.2, my = y - L * 0.5;
    c.moveTo(bx - w * 0.6, y); c.quadraticCurveTo(mx - w * 0.3, my, tx, ty); c.quadraticCurveTo(mx + w * 0.5, my, bx + w * 0.6, y);
  }
  c.fill();
}
/** montane pine (Jerai's planted pines near Padang Tok Sheikh): tall trunk, drooping needle tiers */
function pine(c: C2, x: number, y: number, h: number, fill: string, seed: number, sway = 0) {
  c.fillStyle = fill; c.beginPath(); c.moveTo(x - h * 0.014, y); c.lineTo(x - h * 0.003 + sway, y - h); c.lineTo(x + h * 0.003 + sway, y - h); c.lineTo(x + h * 0.014, y); c.fill();
  for (let k = 0; k < 11; k++) {
    const q = k / 11, ty = y - h * (0.32 + 0.66 * q), sx = x + sway * (0.32 + 0.66 * q), wd = h * (0.15 * (1 - q) + 0.035) * (0.75 + 0.5 * hash(seed + k));
    for (const s of [-1, 1]) {
      const ww = wd * (0.8 + 0.4 * hash(seed * 3 + k + s));
      c.beginPath(); c.moveTo(sx, ty); c.quadraticCurveTo(sx + s * ww * 0.6, ty - h * 0.018, sx + s * ww, ty + h * 0.045);
      for (let j = 0; j < 4; j++) c.lineTo(sx + s * ww * (1 - j * 0.22), ty + h * (0.06 - j * 0.004) + (j % 2) * h * 0.012);
      c.quadraticCurveTo(sx + s * ww * 0.3, ty + h * 0.03, sx, ty + h * 0.022); c.fill();
    }
  }
}
function shrub(c: C2, x: number, y: number, r: number, seed: number, fill: string, n = 26) {
  c.fillStyle = fill; c.beginPath();
  for (let i = 0; i < n; i++) { const a = hash(seed + i) * Math.PI, d = Math.sqrt(hash(seed + i * 2.3)) * r, lx = x - Math.cos(a) * d * 1.15, ly = y - Math.sin(a) * d * 0.9, rr = r * (0.16 + 0.1 * hash(seed + i * 5));
    c.moveTo(lx + rr, ly); c.ellipse(lx, ly, rr, rr * 0.62, hash(seed + i * 3) * 3, 0, TAU); }
  c.fill();
}
/** tree fern (paku gajah): slim trunk + arching fronds */
function treeFern(c: C2, p: Pal, x: number, y: number, h: number, seed: number, fill: string, sway = 0) {
  c.strokeStyle = fill; c.lineWidth = h * 0.045; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + h * 0.04, y - h * 0.5, x + h * 0.02, y - h); c.stroke();
  if (lit(p)) { c.strokeStyle = "rgba(22,14,10,0.5)"; c.lineWidth = 1; for (let i = 1; i < 12; i++) { const yy = y - (h * i) / 12; c.beginPath(); c.moveTo(x - h * 0.02, yy); c.lineTo(x + h * 0.03, yy - 4); c.stroke(); } }
  for (let k = 0; k < 9; k++) fern(c, x + h * 0.02, y - h, h * (0.55 + 0.2 * hash(seed + k)), -2.6 + k * 0.62, sway, fill);
}
function rock(c: C2, p: Pal, x: number, y: number, w: number, h: number, seed: number, fill?: string, hatch = 0.5) {
  c.fillStyle = shade(p, 0.35); c.beginPath(); c.ellipse(x + w * 0.04, y + h * 0.05, w * 0.58, Math.max(4, h * 0.12), 0, 0, TAU); c.fill();
  const pts: P2[] = []; const n = 18, ph = hash(seed) * 6, ex = 0.3 + 0.7 * hash(seed * 1.9), sk = (hash(seed * 2.7) - 0.5) * 0.5;
  for (let i = 0; i <= n; i++) { const q = i / n, a = Math.PI + q * Math.PI, bump = 1 + 0.07 * Math.sin(q * 7 + ph) + 0.04 * Math.sin(q * 15 + ph * 2) - 0.06 * q;
    const hy = Math.pow(Math.abs(Math.sin(a)), ex) * h * bump; pts.push([x + Math.cos(a) * w * 0.5 + sk * hy, y - hy]); }
  pts.push([x + w * 0.54, y + h * 0.05]); pts.push([x - w * 0.54, y + h * 0.05]);
  rcut(c, p, pts, Math.max(1.5, w * 0.008), seed, fill ?? pc(p, "#b5aa90", "#111a2c"), { edge: Math.max(1.5, Math.min(3, w * 0.012)), hatch, dir: 0.35, seed, bbox: [x - w / 2, y - h, w, h * 1.1] });
  if (!lit(p)) return;
  c.strokeStyle = p.ink; c.lineWidth = 1.3; c.beginPath(); const fx = x - w * (0.1 + 0.2 * hash(seed * 2)); c.moveTo(fx, y - h * 0.9); c.quadraticCurveTo(fx + w * 0.12, y - h * 0.5, fx + w * 0.3, y + h * 0.02); c.stroke();
  for (let k = 0; k < Math.round(4 * Math.max(1, w / 90)); k++) { const qx = hash(seed * 7 + k) - 0.5, lx = x + qx * w * 0.7, ly = y - h * (0.2 + 0.6 * hash(seed * 11 + k)) * Math.sqrt(Math.max(0, 1 - 4 * qx * qx * 0.49)), r = 1.5 + 3.5 * hash(seed * 13 + k);
    c.fillStyle = hash(seed + k * 2.3) > 0.5 ? "rgba(238,232,206,0.95)" : "rgba(168,156,98,0.9)"; c.beginPath(); c.arc(lx, ly, r, 0, TAU); c.fill(); }
}
function moss(c: C2, p: Pal, x: number, y: number, r: number, seed: number, squash = 0.5) {
  c.fillStyle = pc(p, "#6f7a4c", "#0a1220"); c.beginPath(); c.ellipse(x, y, r, r * squash, 0, 0, TAU); c.fill();
  c.fillStyle = pc(p, "#8e9a62", "#0e1828");
  for (let i = 0; i < 7; i++) { const a = hash(seed + i) * TAU, d = Math.sqrt(hash(seed + i * 3.3)) * r * 0.8; c.beginPath(); c.arc(x + Math.cos(a) * d, y + Math.sin(a) * d * squash, r * (0.16 + 0.14 * hash(seed + i * 5.1)), 0, TAU); c.fill(); }
  if (lit(p)) { c.fillStyle = "rgba(244,240,205,0.6)"; for (let i = 0; i < 5; i++) { const a = hash(seed + i * 7) * TAU, d = hash(seed + i * 9) * r * 0.75; c.fillRect(x + Math.cos(a) * d, y + Math.sin(a) * d * squash, 1.8, 1.8); } }
}
function lichen(c: C2, p: Pal, x: number, y: number, r: number, seed: number) {
  c.fillStyle = pc(p, "rgba(226,226,196,0.75)", "rgba(40,54,78,0.6)");
  for (let i = 0; i < 5; i++) { const a = hash(seed + i) * TAU, d = hash(seed + i * 2.1) * r; c.beginPath(); c.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, r * (0.18 + 0.2 * hash(seed + i * 4.3)), 0, TAU); c.fill(); }
}
function litter(c: C2, p: Pal, x0: number, y0: number, w: number, h: number, n: number, seed: number, s = 1) {
  const cols = lit(p) ? ["#8e7150", "#a48a5e", "#6f5a3c", "#b9a070", "#7a6a48"] : ["#0a0f1b", "#0c1220", "#080c16", "#0e1424", "#0b101c"];
  for (let i = 0; i < n; i++) {
    const fy = hash(seed + i * 2.31), x = x0 + hash(seed + i * 1.17) * w, y = y0 + fy * h, sc = s * (0.55 + 0.8 * fy) * (0.7 + 0.6 * hash(seed + i * 3.7));
    c.save(); c.translate(x, y); c.rotate(hash(seed + i * 4.9) * TAU); c.scale(1, 0.6); c.fillStyle = cols[i % 5];
    c.beginPath(); c.moveTo(-9 * sc, 0); c.quadraticCurveTo(0, -5 * sc, 9 * sc, 0); c.quadraticCurveTo(0, 5 * sc, -9 * sc, 0); c.fill(); c.restore();
  }
}
function pebbles(c: C2, p: Pal, x0: number, x1: number, y0: number, y1: number, n: number, seed: number, s0: number) {
  for (let i = 0; i < n; i++) {
    const q = hash(seed + i * 2.3), x = x0 + hash(seed * 5 + i * 1.3) * (x1 - x0), y = y0 + q * (y1 - y0), r = s0 * (0.4 + q) * (0.6 + 0.8 * hash(i * 3.1 + seed));
    c.fillStyle = pc(p, hash(i * 9 + seed) > 0.5 ? "#a99c80" : "#cbbf9f", "#0f1728"); c.beginPath(); c.ellipse(x, y, r, r * 0.6, 0, 0, TAU); c.fill();
    if (lit(p) && r > 2.5) { c.strokeStyle = "rgba(22,14,10,0.7)"; c.lineWidth = 1; c.beginPath(); c.ellipse(x, y, r, r * 0.6, 0, 0.2, Math.PI - 0.2); c.stroke(); }
  }
}
function mushroom(c: C2, p: Pal, x: number, y: number, s: number, tilt = 0) {
  c.save(); c.translate(x, y); c.rotate(tilt);
  c.fillStyle = pc(p, "#ebe2cc", "#1c2840"); c.beginPath(); c.moveTo(-s * 0.1, 0); c.lineTo(-s * 0.07, -s * 0.8); c.lineTo(s * 0.07, -s * 0.8); c.lineTo(s * 0.12, 0); c.closePath(); c.fill();
  c.fillStyle = pc(p, "#a5815a", "#162036"); c.beginPath(); c.ellipse(0, -s * 0.8, s * 0.48, s * 0.3, 0, Math.PI, TAU); c.closePath(); c.fill();
  if (lit(p)) { c.strokeStyle = p.ink; c.lineWidth = 1.1; c.stroke(); }
  c.restore();
}
function rootLine(c: C2, pts: P2[], w0: number, w1: number, col: string) {
  c.strokeStyle = col; c.lineCap = "round";
  for (let i = 0; i < pts.length - 1; i++) { c.lineWidth = lerp(w0, w1, i / (pts.length - 1)); c.beginPath(); c.moveTo(pts[i][0], pts[i][1]); c.lineTo(pts[i + 1][0], pts[i + 1][1]); c.stroke(); }
}
function flower(c: C2, p: Pal, x: number, y: number, s: number, seed: number, sway = 0) {
  c.strokeStyle = pc(p, "#6e6a45", "#121c30"); c.lineWidth = Math.max(1, s * 0.08); const hx = x + sway * s, hy = y - s * (1.4 + 0.6 * hash(seed));
  c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + sway * s * 0.3, y - s, hx, hy); c.stroke();
  c.fillStyle = pc(p, ["#e8d8a8", "#d8b0b8", "#efe6d0"][Math.floor(hash(seed * 3) * 3)], "#2a3858");
  for (let k = 0; k < 5; k++) { const a = (k / 5) * TAU + seed; c.beginPath(); c.ellipse(hx + Math.cos(a) * s * 0.22, hy + Math.sin(a) * s * 0.22, s * 0.2, s * 0.1, a, 0, TAU); c.fill(); }
  c.fillStyle = pc(p, "#c08a30", "#1a2438"); c.beginPath(); c.arc(hx, hy, s * 0.1, 0, TAU); c.fill();
}
/** rock face: woodcut slab + strata + joints + seep streaks + moss + lichen (clipped) */
function cliff(g: C2, p: Pal, pts: P2[], seed: number, fill: string, bb: [number, number, number, number], dir: number, slope = 0.08) {
  rcut(g, p, pts, 4, seed, fill, { edge: 3, hatch: 0.42, dir, seed, bbox: bb });
  g.save(); rough(g, pts, true, 4, seed); g.clip();
  const [bx, by, bw, bh] = bb;
  g.strokeStyle = pc(p, "rgba(22,14,10,0.32)", "rgba(0,0,0,0.42)");
  for (let k = 0; k * 46 < bh; k++) { const y0 = by + k * 46 + 18 * hash(seed + k); g.lineWidth = 1 + 2.2 * hash(seed + k * 3); g.beginPath();
    for (let x = bx; x <= bx + bw; x += 36) { const yy = y0 + (x - bx) * slope + 7 * Math.sin(x * 0.031 + k * 1.3); x === bx ? g.moveTo(x, yy) : g.lineTo(x, yy); } g.stroke(); }
  const n = Math.round((bw * bh) / 26000);
  for (let k = 0; k < n; k++) { let x = bx + hash(seed * 3 + k) * bw, y = by + hash(seed * 5 + k) * bh; g.lineWidth = 1.2 + 1.6 * hash(k + seed); g.beginPath(); g.moveTo(x, y);
    for (let j = 0; j < 5; j++) { x += (hash(seed + k * 7 + j) - 0.5) * 16; y += 18 + 14 * hash(seed + k + j * 3); g.lineTo(x, y); } g.stroke(); }
  for (let k = 0; k < n * 0.5; k++) { const x = bx + hash(seed * 7 + k) * bw, y = by + hash(seed * 9 + k) * bh * 0.8, L = 80 + 220 * hash(seed + k * 1.3);
    const gr = g.createLinearGradient(0, y, 0, y + L); gr.addColorStop(0, pc(p, "rgba(40,30,20,0.38)", "rgba(0,0,0,0.38)")); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(x - 4 - 6 * hash(k), y, 8 + 12 * hash(k * 3), L); }
  for (let k = 0; k < n; k++) moss(g, p, bx + hash(seed * 11 + k) * bw, by + hash(seed * 13 + k) * bh, 8 + 14 * hash(seed + k * 5), seed * 17 + k, 0.4);
  for (let k = 0; k < n * 1.3; k++) lichen(g, p, bx + hash(seed * 19 + k) * bw, by + hash(seed * 23 + k) * bh, 5 + 7 * hash(k * 1.7 + seed), seed * 29 + k);
  g.restore();
}

// ------------------------------------------------------------------ creatures
function moth(c: C2, p: Pal, x: number, y: number, s: number, flap: number, rot = 0) {
  c.save(); c.translate(x, y); c.rotate(rot); c.fillStyle = pc(p, "#2a1c12", "#0a0e18"); const wv = s * (0.3 + 0.7 * flap);
  c.beginPath(); c.ellipse(-wv * 0.55, -s * 0.05, wv * 0.6, s * 0.42, 0.5, 0, TAU); c.ellipse(wv * 0.55, -s * 0.05, wv * 0.6, s * 0.42, -0.5, 0, TAU); c.fill();
  c.beginPath(); c.ellipse(0, 0, s * 0.11, s * 0.45, 0, 0, TAU); c.fill(); c.restore();
}
function flyer(c: C2, x: number, y: number, s: number, flap: number, fill: string, bat = true) {
  c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, s * 0.22, s * 0.12, 0, 0, TAU); c.fill(); const up = (flap - 0.5) * s * 0.9;
  for (const sd of [-1, 1]) {
    c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + sd * s * 0.5, y - up - s * 0.1, x + sd * s, y - up * 0.6);
    if (bat) { c.lineTo(x + sd * s * 0.82, y - up * 0.3 + s * 0.1); c.lineTo(x + sd * s * 0.62, y - up * 0.4 + s * 0.04); c.lineTo(x + sd * s * 0.45, y - up * 0.2 + s * 0.12); }
    c.quadraticCurveTo(x + sd * s * 0.3, y + s * 0.05, x, y + s * 0.05); c.fill();
  }
}
function frog(c: C2, p: Pal, x: number, y: number, s: number, throat: number, dir = 1) {
  c.save(); c.translate(x, y); c.scale(dir, 1); c.fillStyle = pc(p, "#4c5434", "#070c18");
  c.beginPath(); c.ellipse(0, -s * 0.35, s * 0.55, s * 0.32, -0.25, 0, TAU); c.fill();
  c.beginPath(); c.ellipse(s * 0.42, -s * 0.55, s * 0.22, s * 0.18, 0, 0, TAU); c.fill();
  c.beginPath(); c.ellipse(-s * 0.25, -s * 0.1, s * 0.3, s * 0.12, 0.3, 0, TAU); c.fill();
  c.fillStyle = pc(p, "#d8cfa8", "#2a3a58"); c.beginPath(); c.ellipse(s * 0.5, -s * 0.38, s * 0.12 * (0.5 + throat), s * 0.1 * (0.5 + throat), 0, 0, TAU); c.fill();
  c.fillStyle = pc(p, "#f4ecd8", "#6a7ca0"); c.beginPath(); c.arc(s * 0.48, -s * 0.68, s * 0.05, 0, TAU); c.fill(); c.restore();
}
function beetle(c: C2, p: Pal, x: number, y: number, ang: number, s: number, t: number) {
  c.save(); c.translate(x, y); c.rotate(ang); c.fillStyle = ink(p); c.strokeStyle = ink(p); c.lineWidth = Math.max(1, s * 0.09);
  for (let k = -1; k <= 1; k++) for (const sd of [-1, 1]) { const ph = Math.sin(t * 7 + k * 2 + (sd > 0 ? Math.PI : 0)) * s * 0.12; c.beginPath(); c.moveTo(k * s * 0.3, 0); c.lineTo(k * s * 0.3 + ph + k * s * 0.1, sd * s * 0.55); c.stroke(); }
  c.beginPath(); c.ellipse(0, 0, s * 0.5, s * 0.32, 0, 0, TAU); c.fill(); c.beginPath(); c.arc(s * 0.55, 0, s * 0.16, 0, TAU); c.fill();
  if (lit(p)) { c.strokeStyle = "rgba(255,250,230,0.6)"; c.lineWidth = 1; c.beginPath(); c.moveTo(-s * 0.45, 0); c.lineTo(s * 0.4, 0); c.stroke(); }
  c.restore();
}
function web(c: C2, p: Pal, cx: number, cy: number, r: number, t: number, seed: number, sway = 0) {
  c.save(); c.translate(cx, cy); c.strokeStyle = pc(p, "rgba(250,246,230,0.6)", "rgba(90,110,150,0.28)"); c.lineWidth = 0.9;
  for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU + hash(seed + i) * 0.2; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * r, Math.sin(a) * r + sway); c.stroke(); }
  c.beginPath(); for (let k = 0; k < 70; k++) { const f = k / 70, a = f * TAU * 6, rr = r * (0.12 + 0.85 * f); const xx = Math.cos(a) * rr, yy = Math.sin(a) * rr + sway * f; k ? c.lineTo(xx, yy) : c.moveTo(xx, yy); } c.stroke();
  c.fillStyle = ink(p); c.beginPath(); c.arc(0, 0, r * 0.06, 0, TAU); c.fill(); c.beginPath(); c.arc(0, r * 0.08, r * 0.045, 0, TAU); c.fill();
  if (lit(p)) for (let k = 0; k < 14; k++) { const a = hash(seed + k * 3.1) * TAU, rr = r * (0.2 + 0.75 * hash(seed + k * 1.7)), tw = 0.4 + 0.6 * Math.max(0, Math.sin(t * 1.4 + k * 2.3));
    c.fillStyle = `rgba(255,255,250,${0.85 * tw})`; c.beginPath(); c.arc(Math.cos(a) * rr, Math.sin(a) * rr + (sway * rr) / r, 1.2 + 1.2 * tw, 0, TAU); c.fill(); }
  c.restore();
}
function drip(c: C2, p: Pal, x: number, y0: number, y1: number, t: number, period: number, seed: number, s = 1) {
  const ph = ((((t + hash(seed) * period) % period) + period) % period) / period;
  c.fillStyle = pc(p, "rgba(236,242,246,0.9)", "rgba(120,140,180,0.55)");
  if (ph < 0.78) { const g = ph / 0.78; c.beginPath(); c.ellipse(x, y0 + 2 * s * g, 1.5 * s * (0.5 + g * 0.6), 2.3 * s * (0.5 + g * 0.7), 0, 0, TAU); c.fill(); }
  else { const f = (ph - 0.78) / 0.22, yy = y0 + (y1 - y0) * f * f; c.beginPath(); c.ellipse(x, yy, 1.3 * s, 3.4 * s, 0, 0, TAU); c.fill(); }
  if (ph < 0.3) { const r = 3 + ph * 40 * s; c.strokeStyle = pc(p, `rgba(240,244,248,${0.6 * (1 - ph / 0.3)})`, `rgba(110,130,170,${0.35 * (1 - ph / 0.3)})`); c.lineWidth = 1.2; c.beginPath(); c.ellipse(x, y1, r, r * 0.3, 0, 0, TAU); c.stroke(); }
}
function butterfly(c: C2, p: Pal, x: number, y: number, s: number, flap: number, rot: number, seed: number) {
  c.save(); c.translate(x, y); c.rotate(rot); const f = 0.25 + 0.75 * Math.abs(Math.sin(flap));
  c.fillStyle = pc(p, ["#d8a848", "#efe6d0", "#9a5a30"][seed % 3], "#1a2640");
  for (const sd of [-1, 1]) { c.beginPath(); c.ellipse(sd * s * 0.45 * f, -s * 0.15, s * 0.5 * f, s * 0.42, sd * 0.4, 0, TAU); c.fill(); c.beginPath(); c.ellipse(sd * s * 0.3 * f, s * 0.25, s * 0.3 * f, s * 0.26, -sd * 0.4, 0, TAU); c.fill(); }
  c.fillStyle = ink(p); c.fillRect(-s * 0.05, -s * 0.4, s * 0.1, s * 0.8); c.restore();
}
function dragonfly(c: C2, p: Pal, x: number, y: number, s: number, t: number) {
  c.save(); c.translate(x, y); c.strokeStyle = ink(p); c.lineWidth = Math.max(1.2, s * 0.08); c.beginPath(); c.moveTo(-s, 0); c.lineTo(s * 0.3, 0); c.stroke();
  c.fillStyle = ink(p); c.beginPath(); c.arc(s * 0.38, 0, s * 0.12, 0, TAU); c.fill();
  const fl = 0.3 * Math.sin(t * 40); c.fillStyle = pc(p, "rgba(250,250,240,0.55)", "rgba(110,130,170,0.35)");
  for (const sd of [-1, 1]) for (const o of [0.1, -0.12]) { c.beginPath(); c.ellipse(s * o, sd * s * 0.35, s * 0.55, s * 0.1, sd * (0.15 + fl), 0, TAU); c.fill(); }
  c.restore();
}
function snail(c: C2, p: Pal, x: number, y: number, s: number) {
  c.fillStyle = pc(p, "#8a7a5a", "#0c1424"); c.beginPath(); c.ellipse(x + s * 0.2, y, s * 0.7, s * 0.14, 0, 0, TAU); c.fill();
  c.fillStyle = pc(p, "#b09468", "#121c30"); c.beginPath(); c.arc(x, y - s * 0.35, s * 0.38, 0, TAU); c.fill();
  c.strokeStyle = ink(p); c.lineWidth = 1; c.beginPath(); for (let k = 0; k < 20; k++) { const a = k * 0.6, r = s * 0.36 * (1 - k / 22); k ? c.lineTo(x + Math.cos(a) * r, y - s * 0.35 + Math.sin(a) * r) : c.moveTo(x + r, y - s * 0.35); } c.stroke();
  c.beginPath(); c.moveTo(x + s * 0.75, y - s * 0.1); c.lineTo(x + s * 0.9, y - s * 0.45); c.stroke();
}

// ------------------------------------------------------------------ props (his gear)
function packOnGround(c: C2, p: Pal, x: number, y: number, h: number, lean: number, t: number) {
  c.fillStyle = shade(p, 0.4); c.beginPath(); c.ellipse(x, y + 2, h * 0.42, h * 0.07, 0, 0, TAU); c.fill();
  c.save(); c.translate(x, y); c.rotate(lean);
  const w = h * 0.5, body = pc(p, "#3e4c40", "#0a0f1b"), dark = pc(p, "#2a342c", "#060a12");
  c.fillStyle = body; c.beginPath(); c.moveTo(-w * 0.52, -h * 0.04); c.bezierCurveTo(-w * 0.62, -h * 0.4, -w * 0.5, -h * 0.82, -w * 0.2, -h * 0.88); c.quadraticCurveTo(0, -h * 0.92, w * 0.22, -h * 0.87);
  c.bezierCurveTo(w * 0.52, -h * 0.8, w * 0.6, -h * 0.4, w * 0.5, -h * 0.03); c.quadraticCurveTo(0, h * 0.03, -w * 0.52, -h * 0.04); c.closePath(); c.fill(); c.strokeStyle = ink(p); c.lineWidth = 2; c.stroke();
  c.fillStyle = dark; c.beginPath(); c.moveTo(-w * 0.42, -h * 0.8); c.quadraticCurveTo(0, -h * 0.98, w * 0.42, -h * 0.8); c.quadraticCurveTo(w * 0.3, -h * 0.66, 0, -h * 0.64); c.quadraticCurveTo(-w * 0.3, -h * 0.66, -w * 0.42, -h * 0.8); c.fill(); c.stroke();
  c.beginPath(); c.moveTo(-w * 0.36, -h * 0.5); c.quadraticCurveTo(0, -h * 0.56, w * 0.36, -h * 0.5); c.lineTo(w * 0.34, -h * 0.16); c.quadraticCurveTo(0, -h * 0.1, -w * 0.34, -h * 0.16); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = pc(p, "#b8a070", "#0e1626"); c.fillRect(-w * 0.46, -h * 1.0, w * 0.92, h * 0.12); c.strokeRect(-w * 0.46, -h * 1.0, w * 0.92, h * 0.12);
  c.lineWidth = 2.5; for (const sx of [-w * 0.25, w * 0.25]) { c.beginPath(); c.moveTo(sx, -h * 1.0); c.lineTo(sx, -h * 0.6); c.stroke(); }
  if (lit(p)) { c.setLineDash([3, 3]); c.strokeStyle = "rgba(240,230,200,0.6)"; c.lineWidth = 1; c.strokeRect(-w * 0.34, -h * 0.5, w * 0.68, h * 0.3); c.setLineDash([]); }
  // a loose shoulder strap hanging + zip pulls swaying a hair
  c.strokeStyle = body; c.lineWidth = Math.max(3, h * 0.05); const sw = 0.04 * Math.sin(t * 0.9);
  c.beginPath(); c.moveTo(w * 0.42, -h * 0.75); c.quadraticCurveTo(w * 0.8, -h * 0.4, w * 0.62 + Math.sin(sw) * h * 0.4, -h * 0.05 + h * 0.3); c.stroke();
  c.strokeStyle = pc(p, "#c9a35a", "#121a2c"); c.lineWidth = 1.6; for (const zx of [-w * 0.15, w * 0.12]) { const s2 = 0.06 * Math.sin(t * 1.3 + zx); c.beginPath(); c.moveTo(zx, -h * 0.52); c.lineTo(zx + Math.sin(s2) * 10, -h * 0.52 + 10); c.stroke(); }
  c.restore();
}
function bottle(c: C2, p: Pal, x: number, y: number, s: number, ang: number) {
  c.save(); c.translate(x, y); c.rotate(ang);
  c.fillStyle = pc(p, "rgba(220,230,236,0.6)", "rgba(40,56,84,0.6)"); c.beginPath(); c.moveTo(-s * 0.5, -s * 0.13); c.lineTo(s * 0.3, -s * 0.13); c.lineTo(s * 0.42, -s * 0.06); c.lineTo(s * 0.5, -s * 0.06); c.lineTo(s * 0.5, s * 0.06); c.lineTo(s * 0.42, s * 0.06); c.lineTo(s * 0.3, s * 0.13); c.lineTo(-s * 0.5, s * 0.13); c.closePath(); c.fill();
  c.strokeStyle = ink(p); c.lineWidth = 1.4; c.stroke(); c.fillStyle = pc(p, "#2a3a6a", "#060a12"); c.fillRect(s * 0.48, -s * 0.07, s * 0.1, s * 0.14);
  if (lit(p)) { c.strokeStyle = "rgba(255,255,250,0.7)"; c.lineWidth = 1.3; c.beginPath(); c.moveTo(-s * 0.4, -s * 0.08); c.lineTo(s * 0.25, -s * 0.08); c.stroke(); }
  c.restore();
}
/** his cap lying on the ground (s = crown width) */
function capProp(c: C2, p: Pal, x: number, y: number, s: number, ang: number) {
  c.fillStyle = shade(p, 0.35); c.beginPath(); c.ellipse(x + s * 0.2, y + 2, s * 0.75, s * 0.12, 0, 0, TAU); c.fill();
  c.save(); c.translate(x, y); c.rotate(ang); const col = pc(p, "#4a5a6a", "#0b1222");
  c.fillStyle = col; c.beginPath(); c.moveTo(-s * 0.5, 0); c.quadraticCurveTo(-s * 0.46, -s * 0.56, 0, -s * 0.58); c.quadraticCurveTo(s * 0.46, -s * 0.56, s * 0.5, 0); c.closePath(); c.fill();
  c.strokeStyle = ink(p); c.lineWidth = 1.6; c.stroke();
  c.beginPath(); c.moveTo(s * 0.44, -s * 0.04); c.quadraticCurveTo(s * 0.8, -s * 0.07, s * 1.02, s * 0.04); c.quadraticCurveTo(s * 0.76, s * 0.09, s * 0.44, s * 0.04); c.closePath(); c.fill(); c.stroke();
  if (lit(p)) { c.lineWidth = 0.9; c.beginPath(); c.moveTo(0, -s * 0.58); c.quadraticCurveTo(-s * 0.12, -s * 0.3, -s * 0.2, 0); c.moveTo(0, -s * 0.58); c.quadraticCurveTo(s * 0.14, -s * 0.3, s * 0.22, 0); c.stroke();
    c.fillStyle = p.ink; c.beginPath(); c.arc(0, -s * 0.58, s * 0.05, 0, TAU); c.fill(); c.fillStyle = "rgba(240,230,200,0.75)"; c.fillRect(-s * 0.15, -s * 0.36, s * 0.3, s * 0.08); }
  c.restore();
}
/** the phone: dark screen, cracked glass, a faint sky glint drifting across it (never lit) */
function phoneProp(c: C2, p: Pal, x: number, y: number, s: number, ang: number, t: number) {
  c.fillStyle = shade(p, 0.4); c.beginPath(); c.ellipse(x + 3, y + 3, s * 0.6, s * 0.12, ang, 0, TAU); c.fill();
  c.save(); c.translate(x, y); c.rotate(ang); const w = s, h = s * 0.48;
  c.fillStyle = pc(p, "#1c1c22", "#03050a"); c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, h * 0.18); c.fill(); c.strokeStyle = pc(p, "#6a6a70", "#141c2e"); c.lineWidth = 1.5; c.stroke();
  c.fillStyle = pc(p, "#0c0c10", "#020308"); c.beginPath(); c.roundRect(-w * 0.44, -h * 0.38, w * 0.88, h * 0.76, h * 0.1); c.fill();
  if (lit(p)) {
    c.strokeStyle = "rgba(220,224,230,0.55)"; c.lineWidth = 0.9; c.beginPath(); c.moveTo(w * 0.1, -h * 0.05); c.lineTo(-w * 0.2, -h * 0.36); c.moveTo(w * 0.1, -h * 0.05); c.lineTo(w * 0.42, -h * 0.2); c.moveTo(w * 0.1, -h * 0.05); c.lineTo(w * 0.02, h * 0.36); c.moveTo(w * 0.1, -h * 0.05); c.lineTo(-w * 0.34, h * 0.12); c.stroke();
    const gx = -w * 0.4 + ((t * 0.08) % 1) * w * 0.8; const gr = c.createLinearGradient(gx - 10, 0, gx + 10, 0); gr.addColorStop(0, "rgba(255,255,255,0)"); gr.addColorStop(0.5, "rgba(255,255,255,0.22)"); gr.addColorStop(1, "rgba(255,255,255,0)");
    c.fillStyle = gr; c.fillRect(-w * 0.44, -h * 0.38, w * 0.88, h * 0.76);
  }
  c.fillStyle = pc(p, "#3a3a42", "#0a0e18"); c.beginPath(); c.arc(-w * 0.47, -h * 0.25, h * 0.05, 0, TAU); c.fill();
  c.restore();
}
function poleProp(c: C2, p: Pal, x0: number, y0: number, x1: number, y1: number) {
  c.strokeStyle = pc(p, "#8a8f96", "#0e1422"); c.lineCap = "round"; c.lineWidth = 5; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
  c.fillStyle = pc(p, "#20262e", "#04070d"); c.save(); c.translate(x0, y0); c.rotate(Math.atan2(y1 - y0, x1 - x0)); c.fillRect(-4, -6, 40, 12); c.restore();
}
/** cap on his head (head frame: ear at origin, face +x, crown ≈ -0.62) */
function capOn(c: C2, p: Pal, J: Joints, fill: string) {
  const s = 0.118 * J.u, pt = J.local.headPitch;
  c.save(); c.translate(J.head[0], J.head[1]); c.scale(J.d, 1); c.rotate(pt); c.scale(s, s);
  c.fillStyle = fill; c.beginPath(); c.moveTo(-0.6, -0.1); c.bezierCurveTo(-0.68, -0.64, -0.05, -0.82, 0.36, -0.6); c.quadraticCurveTo(0.5, -0.5, 0.5, -0.4); c.lineTo(0.96, -0.36); c.quadraticCurveTo(1.0, -0.3, 0.92, -0.28); c.lineTo(0.42, -0.3); c.lineTo(-0.56, -0.04); c.closePath(); c.fill();
  if (lit(p)) { c.strokeStyle = "rgba(228,212,178,0.55)"; c.lineWidth = 0.025; c.beginPath(); c.moveTo(-0.05, -0.76); c.quadraticCurveTo(0.1, -0.5, 0.42, -0.36); c.moveTo(-0.05, -0.76); c.quadraticCurveTo(-0.3, -0.45, -0.5, -0.12); c.moveTo(0.48, -0.37); c.lineTo(0.94, -0.32); c.stroke(); }
  c.restore();
}

// ------------------------------------------------------------------ ground sitting (rig chair-sit rotated back about the hip)
type RotSit = { base: SidePose; toWorld: (q: P2) => P2; toLocal: (q: P2) => P2; X0: number; Y0: number; hx: number; hy: number; rot: number; u: number };
function rotSit(hx: number, gy: number, u: number, d: 1 | -1, phi: number, torso: number, headW: number, extra: SidePose): RotSit {
  const sit = 0.3 * u, hy = gy - 0.03 * u, rot = -phi * d, lean = torso + phi - 0.09;
  const base: SidePose = { ...extra, dir: d, sit, lean, head: headW + phi - lean * 0.3 + 0.05 };
  const rp = (q: P2, a: number): P2 => { const dx = q[0] - hx, dy = q[1] - hy, cs = Math.cos(a), sn = Math.sin(a); return [hx + dx * cs - dy * sn, hy + dx * sn + dy * cs]; };
  return { base, toWorld: (q) => rp(q, rot), toLocal: (q) => rp(q, -rot), X0: hx, Y0: hy + sit, hx, hy, rot, u };
}
function inRot<T>(c: C2, R: RotSit, fn: () => T): T { c.save(); c.translate(R.hx, R.hy); c.rotate(R.rot); c.translate(-R.hx, -R.hy); const r = fn(); c.restore(); return r; }
/** walk phase that decelerates smoothly to a planted heel strike (π/2 + kπ), at least minDur after ts. a = phase origin time, off = phase offset */
function stopPhase(period: number, a: number, ts: number, minDur: number, off = 0) {
  const om = TAU / period, ph0 = om * (ts - a) + off, target = Math.PI / 2 + Math.ceil((ph0 + (om * minDur) / 2 - Math.PI / 2) / Math.PI) * Math.PI, D = (2 * (target - ph0)) / om;
  return (t: number) => { if (t <= ts) return om * (t - a) + off; const x = Math.min(1, (t - ts) / D); return ph0 + om * D * (x - x * x * x + (x * x * x * x) / 2); };
}

/** forest crowns falling away down a slope (seen from above): pines, round crowns on trunks, tree ferns, hanging lianas; sorted far -> near */
function crowns(k: C2, p: Pal, x0: number, x1: number, top: (x: number) => number, depthY: number, n: number, s: number, col: string, seed: number) {
  const L: [number, number, number][] = [];
  for (let i = 0; i < n; i++) { const x = x0 + hash(seed + i * 1.37) * (x1 - x0); L.push([x, top(x) + hash(seed + i * 2.9) * depthY, i]); }
  L.sort((a, b) => a[1] - b[1]);
  for (const [x, y, i] of L) {
    const kind = hash(seed + i * 4.1), sc = s * (0.75 + 0.5 * hash(seed + i * 5.3));
    if (kind < 0.35) pine(k, x, y + 170 * sc, 320 * sc, col, seed + i);
    else if (kind < 0.55) treeFern(k, p, x, y + 130 * sc, 150 * sc, seed + i, col);
    else {
      k.strokeStyle = col; k.lineWidth = 9 * sc; k.beginPath(); k.moveTo(x - 4 * sc, y + 220 * sc); k.quadraticCurveTo(x + 10 * sc, y + 100 * sc, x + 4 * sc, y + 10 * sc); k.stroke();
      shrub(k, x, y + 30 * sc, 95 * sc, seed + i, col, 30);
      k.lineWidth = Math.max(1, 1.6 * sc); for (let j = 0; j < 3; j++) { const lx = x + (hash(seed + i + j * 3) - 0.5) * 130 * sc, ly = y + 20 * sc; k.beginPath(); k.moveTo(lx, ly); k.bezierCurveTo(lx + 12 * sc, ly + 60 * sc, lx - 12 * sc, ly + 120 * sc, lx + 4 * sc, ly + (150 + 90 * hash(i + j)) * sc); k.stroke(); }
    }
  }
}
function darkUnder(c: C2, p: Pal, y0 = 1040, y1 = 1720, a = 0.42) {
  const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(0.55, lit(p) ? `rgba(24,16,10,${a})` : `rgba(0,0,0,${a * 0.8})`); g.addColorStop(1, lit(p) ? `rgba(24,16,10,${a * 0.75})` : `rgba(0,0,0,${a * 0.6})`);
  c.fillStyle = g; c.fillRect(-400, y0, W + 800, y1 - y0 + 600);
}

// ================================================================== RAVINE (shared world of hook + lost: same place, night vs dusk)
const RV = { HX: 400, GY: 1088, U: 0.25 * H };
const rimLy = (x: number) => 250 + (x + 200) * 0.17 + 12 * Math.sin(x * 0.045);
const rimRy = (x: number) => 335 - (x - 690) * 0.2 + 10 * Math.sin(x * 0.05 + 1);
const chuteX = (y: number) => lerp(840, 650, clamp((y - 330) / 740)) + 26 * Math.sin(y * 0.012);
const GEAR = { phone: [chuteX(575) + 44, 575] as P2, pack: [chuteX(720) + 92, 726] as P2, cap: [chuteX(905) - 6, 905] as P2, bottle: [chuteX(1010) - 40, 1030] as P2 };
const streamX = (y: number) => lerp(545, 760, clamp((y - 990) / 1100)) + 50 * Math.sin((y - 990) * 0.006);
function rvSky(c: C2, p: Pal, t: number, dusk: number, moon: boolean) {
  const g = c.createLinearGradient(0, -200, 0, 760);
  g.addColorStop(0, pc(p, "#8c8676", "#02040a")); g.addColorStop(1, pc(p, "#c9c0a6", "#1a2640")); c.fillStyle = g; c.fillRect(-300, -300, W + 600, 1100);
  if (dusk > 0.01) { c.globalAlpha = dusk; const d = c.createLinearGradient(0, -200, 0, 760); d.addColorStop(0, pc(p, "#c8b48e", "#1c2236")); d.addColorStop(0.7, pc(p, "#efd6a8", "#4a3a44")); d.addColorStop(1, pc(p, "#f6e2bc", "#5a4448")); c.fillStyle = d; c.fillRect(-300, -300, W + 600, 1100); c.globalAlpha = 1; }
  if (!lit(p) && dusk < 0.6) for (let i = 0; i < 46; i++) { const tw = 0.55 + 0.45 * Math.sin(t * (0.7 + hash(i) * 0.8) + i * 2.1); c.fillStyle = `rgba(220,228,255,${(0.1 + 0.4 * hash(i * 3.3)) * tw * (1 - dusk)})`; c.fillRect(-100 + hash(i) * 1280, -120 + hash(i * 7.1) * 520, 2, 2); }
  if (moon) { const mx = 850, my = 120, hg = c.createRadialGradient(mx, my, 8, mx, my, 240); hg.addColorStop(0, pc(p, "rgba(255,252,236,0.85)", "rgba(190,210,255,0.5)")); hg.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = hg; c.fillRect(mx - 240, my - 240, 480, 480);
    c.fillStyle = pc(p, "#fbf6e8", "#c8d6f4"); c.beginPath(); c.arc(mx, my, 30, 0, TAU); c.fill(); c.fillStyle = pc(p, "rgba(150,140,120,0.45)", "rgba(120,140,180,0.45)"); for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(mx - 10 + hash(i) * 22, my - 10 + hash(i * 3) * 20, 3 + 4 * hash(i * 5), 0, TAU); c.fill(); } }
  // slow cloud bars drifting across the slit
  c.fillStyle = pc(p, "rgba(150,142,124,0.32)", "rgba(30,40,64,0.4)");
  for (let i = 0; i < 4; i++) { const x = ((i * 380 + t * (9 + 3 * i)) % 1700) - 300, y = 90 + i * 70; for (let k = 0; k < 6; k++) { c.beginPath(); c.ellipse(x + k * 44, y + 8 * Math.sin(k * 1.7 + i), 60, 9 + 4 * hash(k + i), -0.05, 0, TAU); c.fill(); } }
}
function rvFar(g: C2, p: Pal) {
  const ry = (x: number) => 430 + 34 * Math.sin(x * 0.012) + 12 * hash(Math.round(x * 0.3));
  g.fillStyle = pc(p, "#a8a290", "#16203a"); g.beginPath(); g.moveTo(280, 1100); for (let x = 280; x <= 920; x += 14) g.lineTo(x, ry(x)); g.lineTo(920, 1100); g.closePath(); g.fill();
  for (let i = 0; i < 30; i++) { const x = 290 + i * 21 + 8 * hash(i); pine(g, x, ry(x) + 6, 26 + 34 * hash(i * 3), pc(p, "#8e8a78", "#121a30"), 300 + i); }
  fogSheet(g, p, 430, 720, 0.55, 260, 940);
  // receding wall slabs (two per side), hazier with distance
  const slab = (pts: P2[], seed: number, col: string) => rcut(g, p, pts, 3, seed, col, { edge: 2, hatch: 0.3, dir: 1.3, seed, bbox: [260, 450, 680, 650] });
  slab([[300, 470], [440, 520], [470, 760], [430, 1000], [300, 1050]], 51, pc(p, "#aaa292", "#141e34"));
  slab([[900, 450], [700, 520], [660, 760], [690, 1000], [900, 1050]], 52, pc(p, "#a29a88", "#121c30"));
  g.strokeStyle = pc(p, "rgba(22,14,10,0.28)", "rgba(0,0,0,0.35)"); g.lineWidth = 1.2;
  for (let k = 0; k < 12; k++) { const x = 330 + k * 48 + 10 * hash(k); if (x > 470 && x < 660) continue; g.beginPath(); g.moveTo(x, 540 + 30 * hash(k)); g.lineTo(x + 8, 700); g.lineTo(x - 4, 860); g.stroke(); }
  fogSheet(g, p, 640, 1080, 0.6, 260, 940);
}
function rvWalls(g: C2, p: Pal) {
  const Lw: P2[] = [[-220, 180]]; for (let k = 0; k <= 18; k++) { const x = lerp(-200, 470, k / 18); Lw.push([x, rimLy(x) + (k % 2 ? 14 : -5) * hash(k * 2.9)]); }
  Lw.push([505, 480], [496, 610], [480, 730], [452, 840], [400, 940], [320, 1015], [220, 1062], [-220, 1080]);
  cliff(g, p, Lw, 92, pc(p, "#8f8572", "#0b111d"), [-220, 180, 740, 900], 0.5, 0.12);
  const Rw: P2[] = [[W + 220, 160]]; for (let k = 0; k <= 16; k++) { const x = lerp(W + 200, 690, k / 16); Rw.push([x, rimRy(x) + (k % 2 ? 12 : -5) * hash(k * 4.3)]); }
  Rw.push([660, 420], [642, 520], [630, 640], [612, 760], [592, 880], [574, 985], [562, 1060], [W + 220, 1085]);
  cliff(g, p, Rw, 93, pc(p, "#7e7564", "#080d18"), [560, 160, 740, 925], 2.4, -0.1);
  // the scree chute he slid down (right wall): pale gravel band with loose stones + torn vegetation
  g.fillStyle = pc(p, "rgba(196,184,150,0.75)", "rgba(20,28,46,0.85)"); g.beginPath();
  for (let y = 330; y <= 1070; y += 20) { const w = 26 + 70 * ((y - 330) / 740); y === 330 ? g.moveTo(chuteX(y) - w, y) : g.lineTo(chuteX(y) - w, y); }
  for (let y = 1070; y >= 330; y -= 20) { const w = 26 + 70 * ((y - 330) / 740); g.lineTo(chuteX(y) + w, y); } g.closePath(); g.fill();
  for (let i = 0; i < 130; i++) { const y = 340 + hash(i * 3.3) * 730, w = 26 + 70 * ((y - 330) / 740), x = chuteX(y) + (hash(i * 5.7) - 0.5) * 2 * w; pebbles(g, p, x - 2, x + 2, y - 2, y + 2, 1, i * 7, 3 + 5 * (y - 330) / 740); }
  if (lit(p)) { g.strokeStyle = "rgba(22,14,10,0.4)"; g.lineWidth = 1.2; for (let k = 0; k < 8; k++) { const y0 = 360 + k * 90; g.beginPath(); g.moveTo(chuteX(y0) - 10, y0); g.quadraticCurveTo(chuteX(y0 + 40) + 6, y0 + 40, chuteX(y0 + 80) - 4, y0 + 80); g.stroke(); } }
  // broken shrubs along the chute (the path of his slide), ledges, ferns in cracks
  const veg = pc(p, "#5f6a42", "#08101c"), veg2 = pc(p, "#6c7448", "#0a1220");
  for (const [x, y, r] of [[chuteX(720) + 100, 742, 46], [chuteX(560) - 90, 575, 36], [chuteX(860) + 120, 880, 52], [chuteX(470) + 90, 470, 30], [chuteX(990) + 160, 1000, 60]] as [number, number, number][]) shrub(g, x, y, r, x, veg2);
  for (const [x, y, l, a] of [[540, 560, 70, 0.2], [470, 700, 60, -0.3], [660, 900, 80, 0.4], [960, 420, 70, 0.3], [1040, 640, 90, 0.2], [380, 420, 60, 0.4], [120, 520, 90, 0.3], [250, 760, 80, -0.2], [930, 980, 90, 0.4]] as [number, number, number, number][]) fernClump(g, x, y, l, 4, x + y, veg);
  // ledges on the right wall (where the phone lies) and left wall
  for (const [x, y, w] of [[GEAR.phone[0] - 10, GEAR.phone[1] + 6, 120], [860, 640, 100], [300, 640, 140], [150, 880, 160]] as [number, number, number][]) { g.fillStyle = pc(p, "#a49a84", "#111a2c"); g.beginPath(); g.moveTo(x - w / 2, y); g.lineTo(x + w / 2, y - 4); g.lineTo(x + w / 2 - 10, y + 14); g.lineTo(x - w / 2 + 8, y + 16); g.closePath(); g.fill(); g.strokeStyle = ink(p); g.lineWidth = 2; g.stroke(); }
  // rim growth: grass, shrubs and pines against the sky; roots hanging over the rims
  const rimC = pc(p, "#4e5038", "#060a14");
  for (let i = 0; i < 26; i++) { const x = -180 + i * 27; tussock(g, x, rimLy(x) + 4, 30 + 26 * hash(i), 9, 0.1, 100 + i, rimC, 2); }
  for (let i = 0; i < 22; i++) { const x = 700 + i * 26; tussock(g, x, rimRy(x) + 4, 28 + 24 * hash(i * 3), 9, -0.08, 200 + i, rimC, 2); }
  shrub(g, 60, rimLy(60) + 6, 46, 11, rimC); shrub(g, 330, rimLy(330) + 6, 38, 12, rimC); shrub(g, 1010, rimRy(1010) + 6, 50, 13, rimC);
  pine(g, 150, rimLy(150) + 8, 260, rimC, 21); pine(g, 925, rimRy(925) + 8, 300, rimC, 22); pine(g, 1150, rimRy(1150) + 8, 220, rimC, 23);
  g.strokeStyle = pc(p, "#5a4630", "#060a12");
  for (let k = 0; k < 16; k++) { const x = k < 8 ? -60 + k * 66 : 720 + (k - 8) * 60, y = (k < 8 ? rimLy(x) : rimRy(x)) + 4; g.lineWidth = 1.5 + 1.5 * hash(k); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 10, y + 40, x + (hash(k) - 0.5) * 30, y + 60 + 70 * hash(k * 2)); g.stroke(); }
  // dead tree leaning out from the left rim
  rootLine(g, [[300, rimLy(300)], [340, 300], [400, 230], [430, 190]], 12, 4, pc(p, "#4a3a28", "#05080f")); rootLine(g, [[370, 262], [420, 262], [455, 238]], 5, 2, pc(p, "#4a3a28", "#05080f"));
}
function rvFloor(g: C2, p: Pal) {
  const top: P2[] = [[-220, 1075], [240, 1062], [340, 1018], [430, 990], [520, 978], [580, 1000], [575, 1062], [W + 220, 1082]];
  const gr = g.createLinearGradient(0, 980, 0, 2120); gr.addColorStop(0, pc(p, "#8a8274", "#0c121e")); gr.addColorStop(1, pc(p, "#6a6252", "#070b14"));
  g.fillStyle = gr; g.beginPath(); g.moveTo(top[0][0], top[0][1]); for (const q of top) g.lineTo(q[0], q[1]); g.lineTo(W + 220, 2140); g.lineTo(-220, 2140); g.closePath(); g.fill();
  // stream: comes out of the far end, runs down through the frame (calm water under the captions)
  g.fillStyle = pc(p, "#7c8a8c", "#0e1830"); g.beginPath();
  for (let y = 985; y <= 2140; y += 25) { const w = 10 + 90 * ((y - 985) / 1150); y === 985 ? g.moveTo(streamX(y) - w, y) : g.lineTo(streamX(y) - w, y); }
  for (let y = 2140; y >= 985; y -= 25) { const w = 10 + 90 * ((y - 985) / 1150); g.lineTo(streamX(y) + w, y); } g.closePath(); g.fill(); g.strokeStyle = ink(p); g.lineWidth = 2; g.stroke();
  for (let k = 0; k < 60; k++) { const f = hash(k * 2.3), y = 1000 + f * 1100, x = streamX(y) + (hash(k * 4.1) - 0.5) * (40 + f * 220); pebbles(g, p, x, x + 1, y, y + 1, 1, k + 1200, 5 + 9 * f); }
  litter(g, p, -200, 1060, W + 400, 1060, 420, 41, 1.2);
  pebbles(g, p, -200, W + 200, 1080, 2100, 180, 61, 7);
  // his boulder + others
  rock(g, p, 245, RV.GY + 14, 340, 210, 1001, pc(p, "#9a9080", "#0d1320"), 0.6);
  rock(g, p, 960, 1170, 260, 130, 1002, undefined, 0.55); rock(g, p, 70, 1590, 360, 170, 1003, undefined, 0.6); rock(g, p, 1000, 1760, 320, 170, 1004, undefined, 0.6); rock(g, p, 655, 1108, 90, 46, 1005);
  for (const [x, y, r] of [[230, 900, 40], [70, 1450, 46], [980, 1060, 34], [990, 1610, 40]] as [number, number, number][]) moss(g, p, x, y, r, x, 0.32);
  // fallen branch with mushrooms (low, under the captions: calm)
  rootLine(g, [[-80, 1680], [180, 1640], [420, 1620], [600, 1650]], 30, 12, pc(p, "#6e5a40", "#070b14"));
  for (let k = 0; k < 6; k++) mushroom(g, p, 230 + k * 30, 1630 + 3 * hash(k), 22 + 10 * hash(k * 2), (hash(k * 3) - 0.5) * 0.4);
  const fernC = pc(p, "#5f6e40", "#08101c");
  for (const [x, y, s] of [[40, 1150, 1.2], [560, 1100, 0.8], [1040, 1250, 1.1], [380, 1760, 1.3], [880, 1560, 1.1], [720, 1900, 1.2]] as [number, number, number][]) fernClump(g, x, y, 120 * s, 5, x, fernC);
}
const HSIAPA = CUE("hookSiapa");
function hookMan(t: number) {
  const look = 0.22 - 0.5 * settle(t, HSIAPA - 0.2, HSIAPA + 1.3, 0, 1, 0.04);
  const R = rotSit(RV.HX, RV.GY, RV.U, 1, 0.72, -0.34, look, { idle: { t, seed: 21, amount: 0.25 } });
  return { R, pose: R.base };
}
const BARANG = CUE("barang"), TELEFON = CUE("telefon"), HUBUNGI = CUE("hubungi");
function lostMan(t: number) {
  const look = 0.18 - 0.38 * settle(t, BARANG, BARANG + 1.2, 0, 1, 0.04) + 0.5 * move(t, HUBUNGI + 0.1, HUBUNGI + 1.5, 0, 1);
  const R = rotSit(RV.HX, RV.GY, RV.U, 1, 0.72, -0.34, look, { breath: breathPhase(t), idle: { t, seed: 21, amount: 0.2 } });
  const J0 = sideJoints(R.X0, R.Y0, RV.U, R.base), sh = R.toWorld(J0.sh), rest = R.toWorld(J0.AB.ha);
  const k = settle(t, TELEFON + 0.25, TELEFON + 1.2, 0, 1, 0.05) * (1 - move(t, HUBUNGI + 0.05, HUBUNGI + 1.1, 0, 1));
  const tgt: P2 = [sh[0] + 0.27 * RV.U, sh[1] - 0.1 * RV.U];
  const pose: SidePose = { ...R.base, reachB: R.toLocal([lerp(rest[0], tgt[0], k), lerp(rest[1], tgt[1], k)]), gripB: "open" };
  return { R, pose };
}
function rvDraw(c: C2, p: Pal, t: number, L: (d: number) => void, night: boolean, dusk: number) {
  const cr = cricketsOn(t), ms = mist(t), br = breeze(t);
  L(0.5); rvSky(c, p, t, dusk, night);
  if (night) { for (let i = 0; i < 2; i++) { const q = ((t * 0.06 + i * 0.5) % 1), x = 420 + q * 460, y = 170 + 50 * Math.sin(q * 5 + i) + i * 60; flyer(c, x, y, 15 - i * 4, 0.5 + 0.5 * Math.sin(t * 9 + i * 2), pc(p, "#2a2018", "#03050a")); } }
  else for (let i = 0; i < 3; i++) { const q = ((t - OA) * 0.11 + i * 0.31) % 1, x = lerp(300, 950, q), y = 160 + 40 * i + 25 * Math.sin(q * 7 + i); flyer(c, x, y, 10, 0.5 + 0.5 * Math.sin(t * 11 + i), pc(p, "#3a3228", "#060a14"), false); }
  L(0.7); cached(c, p, "h6_rv_far", 240, 300, 720, 820, 0.6, (k) => rvFar(k, p));
  fogBand(c, p, 760, 160, (lit(p) ? 0.3 : 0.36) * (0.5 + ms), t * 0.6, 3, 250, 950);
  L(0.85); cached(c, p, "h6_rv_walls", -220, 150, W + 440, 950, 0.7, (k) => rvWalls(k, p));
  // hanging roots/vines at the rims, swaying in the breeze (live)
  c.strokeStyle = pc(p, "#5a4a36", "#060a12"); c.lineCap = "round";
  for (let k = 0; k < 5; k++) { const x = [40, 210, 380, 760, 880][k], y0 = k < 3 ? rimLy(x) : rimRy(x), Lr = 150 + 90 * hash(k * 3), sw = 9 * Math.sin(t * 0.6 + k * 1.7) * br; c.lineWidth = 2 + hash(k); c.beginPath(); c.moveTo(x, y0); c.bezierCurveTo(x + 6, y0 + Lr * 0.4, x + sw * 0.6, y0 + Lr * 0.7, x + sw, y0 + Lr); c.stroke(); }
  // drips running off the wet walls
  for (let k = 0; k < 4; k++) drip(c, p, [488, 640, 455, 600][k], [650, 520, 840, 800][k], [990, 1000, 1010, 1040][k], t, 2.0 + 0.45 * k, 80 + k, 1.3);
  // gear up the slope, out of reach: phone on the ledge, pack snagged in a shrub, cap in the gravel, bottle
  phoneProp(c, p, GEAR.phone[0], GEAR.phone[1], 40, -0.18, t);
  packOnGround(c, p, GEAR.pack[0], GEAR.pack[1], 0.33 * RV.U * 0.95, -0.4, t);
  capProp(c, p, GEAR.cap[0], GEAR.cap[1], 34, 0.25);
  bottle(c, p, GEAR.bottle[0], GEAR.bottle[1], 0.11 * 0.6 * RV.U, 0.5);
  fogBand(c, p, 980, 130, (lit(p) ? 0.26 : 0.32) * (0.4 + ms), t * 0.5, 5, 300, 900);
  L(1); cached(c, p, "h6_rv_floor", -220, 960, W + 440, 1180, 0.7, (k) => rvFloor(k, p));
  // stream: ripples + glints + a leaf drifting
  for (let k = 0; k < 14; k++) { const f = (k / 14 + t * 0.045) % 1, y = 1000 + f * 1080, x = streamX(y) + (hash(k) - 0.5) * 60; c.strokeStyle = pc(p, "rgba(245,248,250,0.65)", "rgba(110,130,170,0.4)"); c.lineWidth = 1.5; c.beginPath(); c.ellipse(x, y, 12 + 14 * f, 3 + 2 * f, 0, 0.2, Math.PI - 0.2); c.stroke(); }
  if (lit(p)) for (let k = 0; k < 16; k++) { const y = 1010 + hash(k * 3.3) * 1060, x = streamX(y) + (hash(k * 5.1) - 0.5) * 80, tw = Math.max(0, Math.sin(t * 2.0 + k * 1.9)); if (tw > 0.3) { c.fillStyle = `rgba(255,255,252,${0.8 * tw})`; c.beginPath(); c.ellipse(x, y, 5 * tw + 1, 1.5, 0, 0, TAU); c.fill(); } }
  { const f = (t * 0.05) % 1, y = 1000 + f * 1000, x = streamX(y); c.save(); c.translate(x, y); c.rotate(t * 0.4); c.fillStyle = pc(p, "#a48a5e", "#0c1222"); c.beginPath(); c.moveTo(-11, 0); c.quadraticCurveTo(0, -6, 11, 0); c.quadraticCurveTo(0, 6, -11, 0); c.fill(); c.restore(); }
  // frog by the stream (throat with the crickets), a snail on his boulder, a beetle on the branch, a web between the ferns
  frog(c, p, streamX(1250) - 95, 1252, 30, cr * Math.pow(Math.max(0, Math.sin(t * 7.5)), 2), 1);
  snail(c, p, 150 + 2.5 * (t % 30), RV.GY - 150 + 0.6 * (t % 30), 16);
  beetle(c, p, 40 + ((t * 8) % 520), 1652 - ((t * 8) % 520) * 0.05, -0.06, 13, t);
  web(c, p, 980, 1150, 46, t, 7, 2 * Math.sin(t * 0.7) * br);
  // cricket on the boulder: wings shiver while the crickets sing
  { const x = 90, y = 960; c.save(); c.translate(x, y); c.rotate(-0.25); c.fillStyle = pc(p, "#2a2418", "#04070e"); c.beginPath(); c.ellipse(0, 0, 11, 4, 0, 0, TAU); c.fill();
    c.strokeStyle = c.fillStyle as string; c.lineWidth = 1.1; c.beginPath(); c.moveTo(8, -2); c.quadraticCurveTo(24, -14 - 3 * cr * Math.sin(t * 40), 36, -10); c.moveTo(-3, 2); c.lineTo(-10, 10); c.lineTo(-15, 7); c.stroke(); c.restore(); }
  // the man: slumped against the boulder (weak), breathing
  const M = night ? hookMan(t) : lostMan(t);
  const J = inRot(c, M.R, () => hiker(c, p, M.R.X0, M.R.Y0, RV.U, p.fig, M.pose, { t, pack: false, pole: false, beanie: false, weak: 1, breathFog: 0 }));
  // torn sleeve flap + scratch line on the near forearm (lit), mud on the trousers
  if (lit(p)) { const a = M.R.toWorld(J.AB.el), b = M.R.toWorld(J.AB.ha); c.strokeStyle = "rgba(228,212,178,0.55)"; c.lineWidth = 1.2; c.beginPath(); c.moveTo(lerp(a[0], b[0], 0.3), lerp(a[1], b[1], 0.3) - 3); c.lineTo(lerp(a[0], b[0], 0.45) + 3, lerp(a[1], b[1], 0.45) + 4); c.stroke(); }
  // fireflies (night, or late dusk), moths near the moon shaft
  const ff = night ? 1 : move(t, OA + 2.5, OB, 0, 0.8);
  for (let i = 0; i < 7; i++) { const fx = 180 + i * 120 + 40 * Math.sin(t * 0.3 + i * 1.7), fy = 1000 + 120 * hash(i * 3) + 25 * Math.sin(t * 0.45 + i), fa = ff * (0.25 + 0.75 * Math.pow(Math.max(0, Math.sin(t * 1.1 + i * 2.2)), 2)) * (i % 3 === 1 ? 0.5 : 1);
    if (fa < 0.02) continue; glowDot(c, fx, fy, 15, fa * 0.8); c.fillStyle = `rgba(235,255,190,${fa})`; c.beginPath(); c.arc(fx, fy, 1.7, 0, TAU); c.fill(); }
  if (night) for (let m = 0; m < 2; m++) { const a = t * (0.9 + 0.3 * m) + m * 2.1; moth(c, p, 560 + Math.cos(a) * 40 + m * 30, 620 + m * 90 + Math.sin(a * 1.3) * 26, 4, 0.5 + 0.5 * Math.sin(t * 22 + m), Math.sin(a) * 0.5); }
  else { const q = clamp((t - OA) / 2.6); if (q < 1) dragonfly(c, p, lerp(700, 860, q) + 20 * Math.sin(t * 1.3), 1200 - 60 * Math.sin(q * 3), 16, t); }
  // leaves turning down the light shaft
  for (let k = 0; k < 2; k++) { const f = ((t * 0.07 + k * 0.5) % 1), x = 600 + 50 * Math.sin(f * 7 + k) + k * 40, y = 380 + f * 640; c.save(); c.translate(x, y); c.rotate(f * 9 + k); c.fillStyle = pc(p, "#8e7150", "#0c1222"); c.beginPath(); c.moveTo(-8, 0); c.quadraticCurveTo(0, -5 * Math.cos(f * 12), 8, 0); c.quadraticCurveTo(0, 5, -8, 0); c.fill(); c.restore(); }
  // mist pooling at the bottom (under the captions)
  L(1.05); fogBand(c, p, 1300, 180, (lit(p) ? 0.18 : 0.26) * (0.4 + ms), t * 0.7, 7); fogBand(c, p, 1720, 200, (lit(p) ? 0.16 : 0.24) * (0.4 + ms), t * 0.5, 9);
  // foreground: blurred fern at the right edge, a dark rock edge at the bottom-left
  fg(c, p, L, () => { fern(c, 1110, 1960, 300, -0.75 + 0.03 * br * Math.sin(t * 0.7), 0.2, p.fig); c.beginPath(); c.ellipse(-60, 2010, 260, 120, 0.15, 0, TAU); c.fill(); }, 7);
  return J;
}
function hookShot(): Shot {
  return {
    name: "hook", a: HA, b: HB, dust: 0.35,
    draw: (c, p, u, t, L) => { rvDraw(c, p, t, L, true, 0); },
    lights: () => [
      { k: "spot", x: 850, y: 120, r: 280, i: 0.55, col: MOON },
      { k: "cone", ox: 760, oy: -150, tx: RV.HX - 20, ty: RV.GY - 120, w: 250, r: 300, i: 0.46, col: MOON, beam: 0.45 },
      { k: "spot", x: 560, y: 620, r: 900, i: 0.12, col: MOON },
      { k: "spot", x: 800, y: 760, r: 380, i: 0.2, col: MOON },
      { k: "spot", x: 560, y: 1500, r: 640, i: 0.13, col: MOON },
    ],
    amb: () => 0.07,
    cam: (u, t) => { const k = move(t, HSIAPA - 0.1, HB, 0, 1); return { z: lerp(move(t, HA, HSIAPA, 1.13, 1.15), 1.06, k), cx: lerp(500, 560, k), cy: lerp(930, 900, k), rot: 0 }; },
  };
}
function lostShot(): Shot {
  const dk = (t: number) => move(t, OA, OB, 0, 1);
  return {
    name: "lost", a: OA, b: OB, dust: 0.3,
    draw: (c, p, u, t, L) => { rvDraw(c, p, t, L, false, lerp(1, 0.35, dk(t))); },
    lights: (u, t) => [
      { k: "spot", x: 620, y: 120, r: 900, i: 0.7 - 0.35 * dk(t), col: DUSK },
      { k: "cone", ox: 150, oy: -150, tx: GEAR.pack[0] - 20, ty: GEAR.pack[1] - 60, w: 240, r: 330, i: 0.62 * (1 - 0.55 * dk(t)), col: DUSK, beam: 0.55 },
      { k: "spot", x: RV.HX + 10, y: RV.GY - 160, r: 420, i: 0.3, col: [235, 220, 200] },
      { k: "spot", x: 560, y: 1500, r: 800, i: 0.16, col: [205, 212, 235] },
    ],
    amb: (u, t) => lerp(0.3, 0.13, dk(t)),
    cam: (u, t) => {
      const k1 = move(t, TELEFON - 0.1, TELEFON + 1.0, 0, 1), k2 = move(t, HUBUNGI + 0.1, OB, 0, 1);
      const z = lerp(lerp(move(t, OA, TELEFON, 1.18, 1.22), 1.26, k1), 1.22, k2), cx = lerp(lerp(500, 570, k1), 480, k2), cy = lerp(lerp(985, 800, k1), 975, k2);
      return { z, cx, cy, rot: 0 };
    },
  };
}

// ================================================================== TITLE (Gunung Jerai over the Kedah rice plains at dusk, dim under the title)
const jeraiY = (x: number) => 1000 - 380 * Math.exp(-Math.pow((x - 580) / 330, 2)) - 120 * Math.exp(-Math.pow((x - 300) / 260, 2)) + 10 * Math.sin(x * 0.03);
function titleBg(k: C2, p: Pal) {
  const g = k.createLinearGradient(0, -200, 0, 1050); g.addColorStop(0, pc(p, "#7a7468", "#060a18")); g.addColorStop(0.6, pc(p, "#c8b08a", "#2a2a44")); g.addColorStop(1, pc(p, "#e8c898", "#4a3a44"));
  k.fillStyle = g; k.fillRect(-200, -200, 1480, 1300);
  const sg = k.createRadialGradient(960, 930, 10, 960, 930, 380); sg.addColorStop(0, pc(p, "rgba(255,236,200,0.9)", "rgba(255,170,120,0.35)")); sg.addColorStop(1, "rgba(0,0,0,0)"); k.fillStyle = sg; k.fillRect(560, 530, 800, 800);
  // the massif: far shoulder, main body with ridges, forest texture
  k.fillStyle = pc(p, "#8a826e", "#141a30"); k.beginPath(); k.moveTo(-200, 1060); for (let x = -200; x <= 1280; x += 12) k.lineTo(x, jeraiY(x) + 30); k.lineTo(1280, 1060); k.closePath(); k.fill();
  k.fillStyle = pc(p, "#6e6656", "#0e1426"); k.beginPath(); k.moveTo(-200, 1070); for (let x = -200; x <= 1280; x += 12) k.lineTo(x, jeraiY(x) + 60 + 40 * Math.sin(x * 0.008)); k.lineTo(1280, 1070); k.closePath(); k.fill();
  if (lit(p)) { k.strokeStyle = "rgba(22,14,10,0.35)"; k.lineWidth = 1.2; for (let i = 0; i < 18; i++) { const x0 = 200 + i * 45; k.beginPath(); k.moveTo(x0, jeraiY(x0) + 40); k.quadraticCurveTo(x0 + (x0 - 580) * 0.3, jeraiY(x0) + 200, x0 + (x0 - 580) * 0.6, 1040); k.stroke(); } }
  for (let i = 0; i < 300; i++) { const x = -180 + hash(i * 1.7) * 1440, y = jeraiY(x) + 70 + hash(i * 3.1) * (1050 - jeraiY(x) - 70); k.fillStyle = pc(p, "rgba(70,62,48,0.5)", "rgba(6,10,20,0.5)"); k.beginPath(); k.arc(x, y, 3 + 4 * hash(i), 0, TAU); k.fill(); }
  // telecom mast + a resort light on the summit (tiny)
  k.strokeStyle = pc(p, "#3a342a", "#060a14"); k.lineWidth = 2; k.beginPath(); k.moveTo(585, jeraiY(585) + 4); k.lineTo(585, jeraiY(585) - 34); k.stroke();
  // plain: paddy patchwork in perspective (horizon at 1050), bunds, water catching the dusk sky
  const hz = 1050;
  const sx = (y: number) => 0.25 + 1.5 * (y - hz) / 1000, px = (x: number, y: number) => 540 + (x - 540) * sx(y);
  for (let r = 0; r < 22; r++) { const y0 = hz + Math.pow(r / 22, 1.7) * 1000, y1 = hz + Math.pow((r + 1) / 22, 1.7) * 1000; for (let c2 = -6; c2 < 7; c2++) {
    const w = 230, xa = 540 + c2 * w + (hash(r * 9 + c2) - 0.5) * 60, xb = xa + w, water = hash(r * 3.1 + c2 * 7.3) > 0.6;
    k.fillStyle = water ? pc(p, "#d6c8a6", "#2e3048") : pc(p, hash(r + c2) > 0.5 ? "#a49870" : "#9c9068", "#141c30");
    k.beginPath(); k.moveTo(px(xa, y0), y0); k.lineTo(px(xb, y0), y0); k.lineTo(px(xb, y1), y1 + 1); k.lineTo(px(xa, y1), y1 + 1); k.closePath(); k.fill();
    if (lit(p) && !water) { k.strokeStyle = "rgba(60,50,30,0.16)"; k.lineWidth = 0.7; for (let s = 1; s < 4; s++) { const yy = y0 + ((y1 - y0) * s) / 4; k.beginPath(); k.moveTo(px(xa, yy), yy); k.lineTo(px(xb, yy), yy); k.stroke(); } } } }
  k.strokeStyle = pc(p, "rgba(90,74,50,0.55)", "rgba(10,15,28,0.8)"); for (let r = 1; r < 22; r++) { const y = hz + Math.pow(r / 22, 1.7) * 1000; k.lineWidth = 0.6 + r * 0.12; k.beginPath(); k.moveTo(-200, y + 4 * Math.sin(r)); k.lineTo(1280, y - 4 * Math.sin(r)); k.stroke(); }
  // kampung line at the foot: coconut palms, stilt houses, a surau dome, power poles
  const sil = pc(p, "#4a4234", "#05080f");
  for (let i = 0; i < 40; i++) { const x = -180 + i * 38 + 14 * hash(i), h = 60 + 50 * hash(i * 3), lean = (hash(i * 5) - 0.5) * 0.3; k.strokeStyle = sil; k.lineWidth = 2.5; k.beginPath(); k.moveTo(x, hz + 6); k.quadraticCurveTo(x + lean * h * 0.3, hz - h * 0.5, x + lean * h, hz - h); k.stroke();
    k.fillStyle = sil; for (let f = 0; f < 7; f++) { const a = -Math.PI / 2 + (f - 3) * 0.55; k.beginPath(); k.ellipse(x + lean * h + Math.cos(a) * h * 0.16, hz - h + Math.sin(a) * h * 0.08 + h * 0.06, h * 0.17, h * 0.03, a, 0, TAU); k.fill(); } }
  k.fillStyle = sil; for (let i = 0; i < 8; i++) { const x = -100 + i * 170 + 40 * hash(i * 2), s = 14; k.fillRect(x, hz - s * 1.6, s * 4, s * 1.2); k.beginPath(); k.moveTo(x - 6, hz - s * 1.6); k.lineTo(x + s * 2, hz - s * 2.8); k.lineTo(x + s * 4 + 6, hz - s * 1.6); k.closePath(); k.fill(); for (let j = 0; j < 4; j++) k.fillRect(x + j * s * 1.2, hz - s * 0.4, 2, s * 0.5); }
  k.beginPath(); k.arc(820, hz - 40, 18, Math.PI, TAU); k.fill(); k.fillRect(800, hz - 40, 40, 34); k.fillRect(818, hz - 76, 4, 18);
  k.strokeStyle = sil; k.lineWidth = 2; for (let i = 0; i < 6; i++) { const x = -120 + i * 260; k.beginPath(); k.moveTo(x, hz + 30); k.lineTo(x, hz - 70); k.moveTo(x - 10, hz - 62); k.lineTo(x + 10, hz - 62); k.stroke(); }
  k.lineWidth = 1; k.beginPath(); for (let i = 0; i < 5; i++) { const x = -120 + i * 260; k.moveTo(x, hz - 62); k.quadraticCurveTo(x + 130, hz - 44, x + 260, hz - 62); } k.stroke();
}
function titleShot(): Shot {
  return {
    name: "title", a: TA, b: TB,
    draw: (c, p, u, t, L) => {
      L(0.6); cached(c, p, "h6_title", -200, -200, 1480, 2300, 0.5, (k) => titleBg(k, p));
      // cloud cap clinging to the summit (drifts slowly), mist band at the foot
      c.fillStyle = pc(p, "rgba(240,232,214,0.8)", "rgba(70,80,110,0.6)");
      for (let i = 0; i < 9; i++) { const x = 440 + i * 36 + 12 * Math.sin(t * 0.3 + i) + (t - TA) * 6, y = jeraiY(580) - 10 + 14 * Math.sin(i * 1.7); c.beginPath(); c.ellipse(x, y, 60 + 14 * hash(i), 20 + 6 * hash(i * 3), 0, 0, TAU); c.fill(); }
      fogBand(c, p, 1010, 80, lit(p) ? 0.35 : 0.4, t, 4);
      // straw smoke from a burnt paddy plot, egrets flying home, birds on the wire, a motorbike light on the bund road
      for (let k = 0; k < 6; k++) { const a = ((t * 0.25 + k / 6) % 1); c.fillStyle = pc(p, `rgba(210,200,180,${0.4 * (1 - a)})`, `rgba(80,90,110,${0.35 * (1 - a)})`); c.beginPath(); c.arc(260 + a * 60 + 8 * Math.sin(a * 6), 1080 - a * 140, 8 + a * 34, 0, TAU); c.fill(); }
      for (let i = 0; i < 5; i++) { const q = ((t - TA) * 0.09 + i * 0.07) % 1, x = lerp(1100, 200, q) + i * 30, y = 820 + i * 18 + 10 * Math.sin(q * 6 + i); flyer(c, x, y, 13, 0.5 + 0.5 * Math.sin(t * 6 + i), pc(p, "#f4eee0", "#2a3450"), false); }
      for (let i = 0; i < 4; i++) { c.fillStyle = pc(p, "#3a3228", "#05080f"); c.beginPath(); c.ellipse(170 + i * 22, 1003 + 0.3 * i, 4, 3, 0, 0, TAU); c.fill(); }
      { const q = ((t - TA) * 0.12) % 1, x = lerp(-50, 900, q), y = 1240 - q * 40; glowDot(c, x, y, 22, 0.8, "255,236,190"); }
      L(1);
      if (lit(p)) for (let i = 0; i < 10; i++) { const y = 1150 + hash(i * 3) * 700, x = 100 + hash(i * 7) * 880, tw = Math.max(0, Math.sin(t * 1.5 + i * 2)); c.fillStyle = `rgba(255,248,226,${0.6 * tw})`; c.fillRect(x, y, 30 * tw + 4, 2); }
      fg(c, p, L, () => { tussock(c, -30, 1990, 280, 14, 0.1 * Math.sin(t * 0.6), 77, p.fig, 7); tussock(c, 1110, 1980, 240, 12, -0.1 * Math.sin(t * 0.5), 78, p.fig, 7); }, 7);
    },
    lights: () => [{ k: "spot", x: 960, y: 930, r: 900, i: 0.7, col: DUSK }, { k: "spot", x: 540, y: 1500, r: 900, i: 0.3, col: DUSK }, { k: "spot", x: 560, y: 600, r: 700, i: 0.25, col: DUSK }],
    amb: () => 0.2,
    cam: (u, t) => ({ z: move(t, TA, TB, 1.05, 1.09), cx: 560, cy: move(t, TA, TB, 960, 930), rot: 0 }),
  };
}

// ================================================================== CLIMB (Sunday 4 pm, montane trail near Padang Tok Sheikh; he hikes up alone)
const CL = { NX: 520, GY: 1110, H: SIZE.wide, SL: -0.09, ST: 0.9 };
const STEPK = (0.345 * CL.ST * CL.H) / Math.PI;
/** his pose phase (heel strike at π/2 + kπ = the footstep SFX at walkPhase = kπ); continues past the range for the fall shot */
const phC = (t: number) => (walkPhase(t) ?? (TAU * (t - 6.1)) / 1.15) + Math.PI / 2;
const cX = (t: number) => STEPK * (phC(t) - phC(CA));
const gyC = (xl: number) => CL.GY + CL.SL * (xl - CL.NX);
const SEORANG = CUE("seorangDiri"), LELAKI = CUE("lelaki");
const SIGN1 = CL.NX + 330, SIGN2 = CL.NX + 2050;
function signboard(k: C2, p: Pal, x: number, gy: number, s: number, lines: string[], arrow: boolean) {
  k.fillStyle = pc(p, "#6c5840", "#0a0f1c"); k.fillRect(x - 6 * s, gy - 150 * s, 12 * s, 156 * s); k.fillRect(x + 92 * s, gy - 150 * s, 12 * s, 156 * s);
  k.save(); k.translate(x - 20 * s, gy - 210 * s); k.rotate(-0.02);
  k.fillStyle = pc(p, "#b6a888", "#1a2640"); k.fillRect(0, 0, 150 * s, 82 * s);
  if (lit(p)) { k.strokeStyle = p.ink; k.lineWidth = 2; k.strokeRect(0, 0, 150 * s, 82 * s); k.lineWidth = 0.8; k.strokeStyle = "rgba(22,14,10,0.4)"; for (let i = 1; i < 4; i++) { k.beginPath(); k.moveTo(0, i * 20.5 * s); k.lineTo(150 * s, i * 20.5 * s); k.stroke(); }
    k.fillStyle = "rgba(120,62,28,0.45)"; for (let i = 0; i < 14; i++) { k.beginPath(); k.arc(hash(i * 2.2 + x) * 150 * s, hash(i * 3.1 + x) * 82 * s, (1 + 3 * hash(i)) * s, 0, TAU); k.fill(); }
    k.fillStyle = "#1a100a"; k.textAlign = "center"; lines.forEach((ln, i) => { k.font = `bold ${Math.round((i ? 13 : 16) * s)}px Arial`; k.fillText(ln, 75 * s, (24 + i * 22) * s); });
    if (arrow) { k.beginPath(); k.moveTo(108 * s, 70 * s); k.lineTo(132 * s, 70 * s); k.lineTo(132 * s, 64 * s); k.lineTo(142 * s, 72 * s); k.lineTo(132 * s, 80 * s); k.lineTo(132 * s, 74 * s); k.lineTo(108 * s, 74 * s); k.fill(); }
    k.textAlign = "left"; k.fillStyle = "#2a2018"; for (const nx of [10, 140]) { k.beginPath(); k.arc(nx * s, 8 * s, 2 * s, 0, TAU); k.fill(); } }
  k.restore();
}
function clSky(k: C2, p: Pal) {
  const g = k.createLinearGradient(0, -200, 0, 1100); g.addColorStop(0, pc(p, "#b8b09a", "#1a2640")); g.addColorStop(1, pc(p, "#efe4c8", "#3a4a68")); k.fillStyle = g; k.fillRect(-200, -200, 1480, 1500);
  const sg = k.createRadialGradient(140, 180, 10, 140, 180, 420); sg.addColorStop(0, pc(p, "rgba(255,248,226,0.95)", "rgba(200,190,170,0.4)")); sg.addColorStop(1, "rgba(0,0,0,0)"); k.fillStyle = sg; k.fillRect(-300, -250, 860, 860);
}
function clFar(k: C2, p: Pal) {
  // the plain far below (paddy haze), the coast line, a far hill row
  k.fillStyle = pc(p, "#d8ccae", "#2a3654"); k.fillRect(-400, 760, 2300, 500);
  if (lit(p)) { k.strokeStyle = "rgba(120,100,70,0.25)"; k.lineWidth = 1; for (let i = 0; i < 40; i++) { const y = 770 + Math.pow(i / 40, 1.6) * 420; k.beginPath(); k.moveTo(-400, y); k.lineTo(1900, y); k.stroke(); } for (let i = 0; i < 70; i++) { const x = -400 + i * 33; k.beginPath(); k.moveTo(x, 770); k.lineTo(x + (x - 700) * 0.4, 1200); k.stroke(); } }
  k.fillStyle = pc(p, "#f2ead6", "#3e4c6c"); k.fillRect(-400, 740, 2300, 22);
  k.fillStyle = pc(p, "#b8ae94", "#202c48"); k.beginPath(); k.moveTo(-400, 780); for (let x = -400; x <= 1900; x += 30) k.lineTo(x, 760 - 26 * Math.sin(x * 0.006) - 12 * Math.sin(x * 0.021)); k.lineTo(1900, 800); k.closePath(); k.fill();
  fogSheet(k, p, 680, 900, 0.5, -400, 1900);
  // Jerai's own forested flank on the left, falling away
  k.fillStyle = pc(p, "#8c8a70", "#16203a"); k.beginPath(); k.moveTo(-400, 300); for (let x = -400; x <= 700; x += 20) k.lineTo(x, 300 + Math.pow((x + 400) / 1100, 1.6) * 600 + 10 * Math.sin(x * 0.05)); k.lineTo(700, 1300); k.lineTo(-400, 1300); k.closePath(); k.fill();
  for (let i = 0; i < 40; i++) { const x = -390 + i * 28, y = 300 + Math.pow((x + 400) / 1100, 1.6) * 600; pine(k, x, y + 8, 50 + 30 * hash(i), pc(p, "#7a7a60", "#121a30"), 400 + i); }
}
function clMid(k: C2, p: Pal) {
  const ym = (x: number) => gyC(x) - 170 + 12 * Math.sin(x * 0.011);
  k.fillStyle = pc(p, "#a89c70", "#141e36"); k.beginPath(); k.moveTo(-400, ym(-400)); for (let x = -400; x <= 2400; x += 30) k.lineTo(x, ym(x)); k.lineTo(2400, 2000); k.lineTo(-400, 2000); k.closePath(); k.fill();
  for (let i = 0; i < 120; i++) { const x = -380 + hash(i * 3.3) * 2760; tussock(k, x, ym(x) + 6 + hash(i * 7) * 30, 40 + 26 * hash(i * 1.7), 10, 0.08, 700 + i, pc(p, i % 2 ? "#958a5d" : "#ab9c69", "#121c32"), 2); }
  for (let i = 0; i < 16; i++) { const x = -300 + i * 175 + 70 * hash(i * 5.7); pine(k, x, ym(x) + 8, 420 + 260 * hash(i * 2.9), pc(p, "#6c6a50", "#0e1628"), 800 + i); }
  for (let i = 0; i < 7; i++) { const x = -200 + i * 400 + 120 * hash(i * 4.1); treeFern(k, p, x, ym(x) + 10, 220 + 80 * hash(i), 850 + i, pc(p, "#62684a", "#0e1828")); }
  for (let i = 0; i < 18; i++) { const x = -350 + i * 160 + 60 * hash(i * 8); shrub(k, x, ym(x) + 14, 40 + 30 * hash(i), 880 + i, pc(p, "#787a56", "#101a2e")); }
}
function clGround(k: C2, p: Pal) {
  const x0 = -400, x1 = 3400;
  k.fillStyle = pc(p, "#a8996a", "#121b30"); k.beginPath(); k.moveTo(x0, gyC(x0) - 40); for (let x = x0; x <= x1; x += 30) k.lineTo(x, gyC(x) - 40 + 6 * Math.sin(x * 0.02)); for (let x = x1; x >= x0; x -= 30) k.lineTo(x, gyC(x) + 70 + 10 * Math.sin(x * 0.017) + 6 * hash(x)); k.closePath(); k.fill();
  // grassland patches (the "padang") behind the trail: tall tussocks + wildflowers
  for (let i = 0; i < 360; i++) { const x = x0 + hash(i * 1.37) * (x1 - x0); tussock(k, x, gyC(x) - 30 - hash(i * 5.3) * 14, 70 + 80 * hash(i * 2.1), 12, 0.1 * (hash(i * 9) - 0.3), 1000 + i, pc(p, i % 3 ? "#a8975f" : "#c4b27a", "#111a2e"), 2.4); }
  for (let i = 0; i < 40; i++) { const x = x0 + hash(i * 4.7) * (x1 - x0); flower(k, p, x, gyC(x) - 26, 14, i); }
  // eroded trail: pale tread, ruts, steps cut with roots, pebbles
  k.fillStyle = pc(p, "#cfc19a", "#18233a"); k.beginPath(); k.moveTo(x0, gyC(x0) - 8); for (let x = x0; x <= x1; x += 40) k.lineTo(x, gyC(x) - 8 + 2 * Math.sin(x * 0.05)); for (let x = x1; x >= x0; x -= 40) k.lineTo(x, gyC(x) + 40 + 5 * Math.sin(x * 0.021)); k.closePath(); k.fill();
  if (lit(p)) { k.strokeStyle = "rgba(22,14,10,0.5)"; for (const [o, w] of [[6, 1.5], [18, 1.1], [30, 2]] as [number, number][]) { k.lineWidth = w; k.beginPath(); for (let x = x0; x <= x1; x += 20) { const y = gyC(x) + o + 2 * Math.sin(x * 0.04 + o); x === x0 ? k.moveTo(x, y) : k.lineTo(x, y); } k.stroke(); } }
  for (let i = 0; i < 12; i++) { const x = x0 + 200 + i * 300 + 60 * hash(i); k.strokeStyle = pc(p, "#6c5840", "#0a0f1c"); k.lineWidth = 7; k.beginPath(); k.moveTo(x, gyC(x) + 34); k.quadraticCurveTo(x + 40, gyC(x + 40) + 4, x + 120, gyC(x + 120) + 28); k.stroke(); }
  for (let i = 0; i < 300; i++) { const x = x0 + hash(i * 2.3) * (x1 - x0); pebbles(k, p, x, x + 1, gyC(x) + hash(i * 3.9) * 50, gyC(x) + 51, 1, i + 61, 5); }
  litter(k, p, x0, 0, x1 - x0, 1, 0, 71, 1);
  for (let i = 0; i < 260; i++) { const x = x0 + hash(i * 6.7) * (x1 - x0); litter(k, p, x, gyC(x) + 4 + hash(i * 1.9) * 50, 1, 1, 1, 71 + i, 1.1); }
  // the lip: roots hanging over, rocks + ferns at the edge
  for (let i = 0; i < 46; i++) { const x = x0 + hash(i * 3.3) * (x1 - x0), y = gyC(x) + 66; rootLine(k, [[x, y], [x + 8, y + 40], [x - 4, y + 80 + 70 * hash(i)]], 4, 1.4, pc(p, "#5a4630", "#060a12")); }
  for (let i = 0; i < 18; i++) { const x = x0 + 60 + i * 215 + 60 * hash(i * 3); rock(k, p, x, gyC(x) + 74, 70 + 60 * hash(i), 30 + 20 * hash(i * 5), 1100 + i); }
  for (let i = 0; i < 22; i++) { const x = x0 + hash(i * 6.1) * (x1 - x0); fernClump(k, x, gyC(x) + 70, 80 + 40 * hash(i), 4, 1300 + i, pc(p, "#5f6e40", "#08101c")); }
  signboard(k, p, SIGN1, gyC(SIGN1) - 26, 1.25, ["GUNUNG JERAI", "PUNCAK"], true);
  signboard(k, p, SIGN2, gyC(SIGN2) - 26, 1.25, ["PADANG", "TOK SHEIKH"], true);
}
function clGorge(k: C2, p: Pal, layer: number) {
  const x0 = -400, x1 = [2200, 2600, 3200][layer], col = [pc(p, "#aea88e", "#1a2440"), pc(p, "#8a866a", "#121a30"), pc(p, "#5e6046", "#0a1020")][layer];
  if (layer === 0) { // valley floor far below: a stream glint winding through the haze
    k.fillStyle = pc(p, "#bdb59a", "#1c2844"); k.fillRect(x0, 1500, x1 - x0, 900);
    k.strokeStyle = pc(p, "#f4eee0", "#4a5a80"); k.lineWidth = 6; k.beginPath(); for (let x = x0; x <= x1; x += 30) { const y = gyC(x) + 1000 + 60 * Math.sin(x * 0.004); x === x0 ? k.moveTo(x, y) : k.lineTo(x, y); } k.stroke();
  }
  crowns(k, p, x0, x1, (x) => gyC(x) + [260, 140, 60][layer], [1100, 900, 700][layer], [70, 60, 46][layer], [0.42, 0.65, 0.95][layer], col, 5000 + layer * 300);
  fogSheet(k, p, 1150 + layer * 120, 2300, [0.55, 0.45, 0.3][layer], x0, x1);
}
const climbPose = (t: number): SidePose => ({ dir: 1, walk: phC(t), stride: CL.ST, idle: { t, seed: 5, amount: 0.3 }, head: 0.04 });
function climbShot(): Shot {
  return {
    name: "climb", a: CA, b: CB, dust: 0.3,
    draw: (c, p, u, t, L) => {
      const X = cX(t), br = breeze(t), ms = mist(t);
      const scroll = (k: number) => c.translate(-X * k, -CL.SL * X * k);
      L(0.4); cached(c, p, "h6_cl_sky", -200, -200, 1480, 1500, 0.4, (k) => clSky(k, p));
      c.fillStyle = pc(p, "rgba(250,246,234,0.7)", "rgba(60,74,104,0.5)"); for (let i = 0; i < 3; i++) { const x = ((i * 520 + t * 7) % 1700) - 300, y = 120 + i * 110; for (let k = 0; k < 7; k++) { c.beginPath(); c.ellipse(x + k * 46, y + 10 * Math.sin(k * 1.9 + i), 70, 18 + 6 * hash(k + i), 0, 0, TAU); c.fill(); } }
      c.save(); scroll(0.12); cached(c, p, "h6_cl_far", -400, 250, 2300, 1050, 0.45, (k) => clFar(k, p)); c.restore();
      // a raptor circling far over the valley
      { const a = t * 0.35, x = 860 + 110 * Math.cos(a), y = 520 + 40 * Math.sin(a); flyer(c, x, y, 20, 0.5 + 0.08 * Math.sin(t * 2), pc(p, "#4a4034", "#0a0f1c"), false); }
      fogBand(c, p, 760, 120, (lit(p) ? 0.3 : 0.35) * (0.5 + ms), t * 0.6, 3);
      L(0.8); c.save(); scroll(0.5); cached(c, p, "h6_cl_mid", -400, 0, 2800, 1300, 0.55, (k) => clMid(k, p));
      // a squirrel on a mid pine trunk, tail flicking
      { const x = -300 + 3 * 175 + 70 * hash(3 * 5.7), y = gyC(x) - 170 - 160; c.fillStyle = pc(p, "#4a3a28", "#0a0f1c"); c.beginPath(); c.ellipse(x + 8, y, 7, 13, 0.2, 0, TAU); c.fill(); c.beginPath(); c.arc(x + 9, y - 14, 5, 0, TAU); c.fill();
        c.strokeStyle = c.fillStyle as string; c.lineWidth = 6; c.beginPath(); c.moveTo(x + 6, y + 10); c.quadraticCurveTo(x - 10, y + 6 + 8 * Math.sin(t * 3), x - 4, y - 14 + 6 * Math.sin(t * 3)); c.stroke(); }
      c.restore();
      fogBand(c, p, 950, 140, (lit(p) ? 0.22 : 0.3) * (0.5 + ms), t * 0.8, 6);
      // the gorge below the trail: three depths of forest crowns falling away, mist between them
      L(0.75); c.save(); scroll(0.3); cached(c, p, "h6_cl_g0", -400, 1100, 2600, 1300, 0.4, (k) => clGorge(k, p, 0)); c.restore();
      fogBand(c, p, 1350, 150, (lit(p) ? 0.3 : 0.34) * (0.5 + ms), t * 0.5, 31);
      L(0.85); c.save(); scroll(0.55); cached(c, p, "h6_cl_g1", -400, 1050, 3000, 1350, 0.45, (k) => clGorge(k, p, 1)); c.restore();
      fogBand(c, p, 1550, 170, (lit(p) ? 0.26 : 0.3) * (0.5 + ms), t * 0.6, 33);
      L(0.95); c.save(); scroll(0.8); cached(c, p, "h6_cl_g2", -400, 1000, 3600, 1400, 0.5, (k) => clGorge(k, p, 2)); c.restore();
      L(1); darkUnder(c, p);
      // swifts over the gorge
      for (let i = 0; i < 3; i++) { const q = (t * 0.12 + i * 0.33) % 1; flyer(c, lerp(1150, -80, q), 1300 + 80 * i + 30 * Math.sin(q * 9 + i), 9, 0.5 + 0.5 * Math.sin(t * 12 + i), pc(p, "#3a3228", "#060a14"), false); }
      L(1); c.save(); scroll(1);
      cached(c, p, "h6_cl_gnd", -400, 700, 3800, 1600, 0.6, (k) => clGround(k, p));
      const v0 = X - 300, v1 = X + 1400;
      // his boot prints in the trail dust
      if (lit(p)) { c.fillStyle = "rgba(40,28,16,0.33)"; for (let n = 0; n < 40; n++) { const ph = n * Math.PI + Math.PI / 2; if (ph < phC(CA - 4)) continue; if (ph > phC(t) - 0.6) break; const xl = CL.NX + STEPK * (ph - phC(CA)) + 0.1 * CL.H; if (xl < v0) continue; c.beginPath(); c.ellipse(xl, gyC(xl) + 10 + (n % 2) * 8, 14, 4.2, CL.SL, 0, TAU); c.fill(); } }
      // live grass + ferns at the trail edge
      for (let i = 0; i < 80; i++) { const xl = -300 + i * 45 + 25 * hash(i * 5.3); if (xl < v0 || xl > v1) continue; tussock(c, xl, gyC(xl) - 22, 90 + 70 * hash(i * 1.9), 11, 0.08 * Math.sin(t * 1.1 + i) + 0.12 * br, 2000 + i, pc(p, i % 2 ? "#ab9a62" : "#c6b47c", "#121b30"), 2.4); }
      for (let i = 0; i < 16; i++) { const xl = -200 + i * 230 + 50 * hash(i * 2.7); if (xl < v0 || xl > v1) continue; fernClump(c, xl, gyC(xl) + 52, 90 + 40 * hash(i), 4, 2400 + i, pc(p, "#5f6e40", "#08101c"), Math.sin(t * 0.9 + i) * br); }
      // a bulbul hopping on the first sign, a spider web on the second
      { const bx = SIGN1 - 20 + 60, by = gyC(SIGN1) - 26 - 212 * 1.25 - 2, hop = Math.max(0, Math.sin(t * 2.4)) * 6; c.fillStyle = ink(p); c.beginPath(); c.ellipse(bx, by - 8 - hop, 10, 7, -0.2, 0, TAU); c.fill(); c.beginPath(); c.arc(bx + 9, by - 15 - hop, 5, 0, TAU); c.fill(); c.beginPath(); c.moveTo(bx + 10, by - 21 - hop); c.lineTo(bx + 12, by - 27 - hop); c.lineTo(bx + 14, by - 20 - hop); c.fill(); c.fillRect(bx - 22, by - 10 - hop, 14, 3); }
      web(c, p, SIGN2 + 115 * 1.25, gyC(SIGN2) - 26 - 70, 34, t, 5, 1.5 * Math.sin(t * 0.8) * br);
      // butterflies over the grass, a dragonfly ahead of him
      for (let i = 0; i < 3; i++) { const xl = X + 250 + i * 330 + 60 * Math.sin(t * 0.5 + i * 2), yl = gyC(xl) - 160 - 50 * Math.sin(t * 0.8 + i); butterfly(c, p, xl, yl, 9, t * 9 + i, 0.3 * Math.sin(t + i), i); }
      { const xl = X + 760 + 40 * Math.sin(t * 0.7); dragonfly(c, p, xl, gyC(xl) - 300 + 20 * Math.sin(t * 1.1), 18, t); }
      c.restore();
      // the hiker (pack + pole + cap)
      const J = hiker(c, p, CL.NX, CL.GY, CL.H, p.fig, climbPose(t), { t, pack: true, pole: true, beanie: false });
      capOn(c, p, J, p.fig);
      // falling leaf crossing in front
      { const f = ((t - CA) * 0.12) % 1, x = 900 - f * 500, y = 300 + f * 900; c.save(); c.translate(x, y); c.rotate(f * 10); c.fillStyle = pc(p, "#8e7150", "#0c1222"); c.beginPath(); c.moveTo(-10, 0); c.quadraticCurveTo(0, -6 * Math.cos(f * 14), 10, 0); c.quadraticCurveTo(0, 6, -10, 0); c.fill(); c.restore(); }
      L(1.6); for (let i = 0; i < 3; i++) { const gx = (((i * 610 - X * 1.5) % 1830) + 1830) % 1830 - 300; rock(c, p, gx, 2010, 280 + 60 * hash(i), 160, 4000 + i, pc(p, "#6e6656", "#080d18"), 0.7); fernClump(c, gx + 130, 1890, 150, 5, 4100 + i, pc(p, "#4e5a36", "#060c18"), Math.sin(t * 0.8 + i) * br); }
      fg(c, p, L, () => { for (let i = 0; i < 22; i++) { const gx = (((i * 97 - X * 1.4) % 1500) + 1500) % 1500 - 210, sw = 0.12 * Math.sin(t * 1.2 + i) + 0.15 * br; c.beginPath(); c.moveTo(gx, 2000); c.quadraticCurveTo(gx + 10, 1880, gx + 20 + sw * 120, 1790 - 60 * hash(i)); c.lineTo(gx + 12, 2000); c.fill(); } }, 6);
    },
    lights: () => [
      { k: "spot", x: 140, y: 180, r: 1500, i: 0.55, col: AFTN },
      { k: "cone", ox: -60, oy: -100, tx: 640, ty: 1000, w: 220, r: 280, i: 0.32, col: AFTN, beam: 0.55 },
      { k: "cone", ox: 200, oy: -150, tx: 980, ty: 820, w: 150, r: 200, i: 0.22, col: AFTN, beam: 0.45 },
    ],
    amb: () => 0.42,
    cam: (u, t) => { const k = move(t, SEORANG - 0.1, CB, 0, 1); return { z: lerp(move(t, CA, LELAKI, 1.06, 1.1), 1.05, k), cx: lerp(560, 600, k), cy: lerp(940, 900, k), rot: 0 }; },
  };
}

// ================================================================== FALL (the slip at the edge, eased; the camera eases down into the gorge, no impact shown)
const TG = CUE("tergelincir"), JT = CUE("jatuh");
const FL = { X0: 470, GY: 1060, LIP: 720 };
const fPh = stopPhase(1.15, 6.1, TG - 0.05, 0.35, Math.PI / 2);
const fX = (t: number) => FL.X0 + STEPK * (fPh(t) - fPh(FA));
const panK = (t: number) => move(t, JT, JT + 2.0, 0, 1);
const PANY = 2900, PANX = 130;
const edgeX = (y: number) => (y < 1420 ? lerp(FL.LIP + 20, 250, smooth01((y - 1060) / 360)) : 250 - 40 * clamp((y - 1420) / 2800)) + 18 * Math.sin(y * 0.013);
function smooth01(x: number) { const v = clamp(x); return v * v * (3 - 2 * v); }
function flSky(k: C2, p: Pal) {
  const g = k.createLinearGradient(0, -200, 0, 2600); g.addColorStop(0, pc(p, "#c4bca4", "#1a2640")); g.addColorStop(0.3, pc(p, "#ece2c6", "#344462")); g.addColorStop(0.5, pc(p, "#8e8676", "#141c30")); g.addColorStop(1, pc(p, "#3a362e", "#04060c"));
  k.fillStyle = g; k.fillRect(-200, -200, 1480, 2800);
  k.fillStyle = pc(p, "#d8ccae", "#2a3654"); k.fillRect(-200, 700, 1480, 160); fogSheet(k, p, 600, 900, 0.5, -200, 1280);
}
function flFar(k: C2, p: Pal) {
  // the opposite wall of the gorge: forested top, then wet rock going down into shadow
  const top = (x: number) => 860 + 40 * Math.sin(x * 0.01);
  k.fillStyle = pc(p, "#7a7666", "#121a2e"); k.beginPath(); k.moveTo(640, 3700); for (let x = 640; x <= 1400; x += 20) k.lineTo(x, top(x)); k.lineTo(1400, 3700); k.closePath(); k.fill();
  for (let i = 0; i < 14; i++) { const x = 660 + i * 58; shrub(k, x, top(x) + 30, 70 + 40 * hash(i * 2), 600 + i, pc(p, "#6a6a52", "#0e1628"), 34); }
  const pts: P2[] = [[640, 980]]; for (let y = 980; y <= 3700; y += 120) pts.push([640 - 60 * Math.sin(y * 0.002) + 20 * hash(y), y]); pts.push([1400, 3700], [1400, 980]);
  cliff(k, p, pts, 77, pc(p, "#8a8070", "#0b111d"), [560, 980, 840, 2720], 2.2, -0.05);
  for (let i = 0; i < 26; i++) fernClump(k, 650 + hash(i * 3) * 700, 1100 + hash(i * 5) * 2400, 70 + 40 * hash(i), 4, 610 + i, pc(p, "#5f6a42", "#08101c"));
  crowns(k, p, 600, 1400, () => 920, 2700, 90, 0.5, pc(p, "#7e7a64", "#141c30"), 6100);
  k.strokeStyle = pc(p, "#f4eee0", "#4a5a80"); k.lineWidth = 5; k.beginPath(); k.moveTo(700, 3500); k.quadraticCurveTo(900, 3580, 1000, 3700); k.stroke();
  const dk = k.createLinearGradient(0, 1600, 0, 3700); dk.addColorStop(0, "rgba(0,0,0,0)"); dk.addColorStop(1, pc(p, "rgba(30,24,18,0.75)", "rgba(0,0,0,0.6)")); k.fillStyle = dk; k.fillRect(600, 1600, 840, 2100);
}
function flNear(k: C2, p: Pal) {
  // trail top (grass bank behind, tread, lip) + the near cliff face below it + the gorge floor
  k.fillStyle = pc(p, "#a8996a", "#121b30"); k.beginPath(); k.moveTo(-220, 1080); for (let x = -220; x <= FL.LIP; x += 30) k.lineTo(x, 880 + 30 * Math.sin(x * 0.012) + (x > FL.LIP - 200 ? (x - FL.LIP + 200) * 0.8 : 0)); k.lineTo(FL.LIP + 20, FL.GY + 10); k.closePath(); k.fill();
  for (let i = 0; i < 70; i++) { const x = -190 + hash(i * 1.37) * (FL.LIP + 150); tussock(k, x, 1040 - hash(i * 5.3) * 140, 70 + 80 * hash(i * 2.1), 12, 0.06, 3000 + i, pc(p, i % 3 ? "#a8975f" : "#c4b27a", "#111a2e"), 2.4); }
  pine(k, 40, 900, 620, pc(p, "#5e5c44", "#0b1222"), 41); pine(k, 330, 880, 520, pc(p, "#666450", "#0c1424"), 42); treeFern(k, p, 560, 960, 240, 43, pc(p, "#62684a", "#0e1828"));
  k.fillStyle = pc(p, "#cfc19a", "#18233a"); k.beginPath(); k.moveTo(-200, FL.GY - 6); k.lineTo(FL.LIP - 30, FL.GY - 6); k.quadraticCurveTo(FL.LIP + 10, FL.GY - 2, FL.LIP + 20, FL.GY + 14); k.lineTo(-200, FL.GY + 30); k.closePath(); k.fill();
  pebbles(k, p, -200, FL.LIP, FL.GY - 4, FL.GY + 24, 80, 5, 5);
  // near cliff face
  const pts: P2[] = [[-220, FL.GY + 20], [FL.LIP + 20, FL.GY + 14]]; for (let y = 1100; y <= 4300; y += 80) pts.push([edgeX(y), y]); pts.push([-220, 4300]);
  cliff(k, p, pts, 88, pc(p, "#958a76", "#0c121e"), [-220, 1060, 1000, 3240], 0.6, 0.1);
  for (let i = 0; i < 30; i++) { const y = 1150 + hash(i * 3.7) * 3000, x = edgeX(y) - 20 - hash(i * 2.1) * 200; fernClump(k, x, y, 80 + 50 * hash(i), 4, 700 + i, pc(p, "#5f6e40", "#08101c")); }
  for (let i = 0; i < 18; i++) { const y = 1100 + hash(i * 5.1) * 3000, x = edgeX(y) - 10; rootLine(k, [[x, y], [x + 14, y + 50], [x + 6, y + 110 + 60 * hash(i)]], 4, 1.5, pc(p, "#5a4630", "#060a12")); }
  for (let i = 0; i < 6; i++) { const y = 1500 + i * 450, x = edgeX(y) - 50 - 80 * hash(i); shrub(k, x, y, 44, 720 + i, pc(p, "#6c7448", "#0a1220")); }
  // gorge floor far below: boulders, stream, mist
  k.fillStyle = pc(p, "#6a6252", "#070b14"); k.fillRect(-220, 4250, 1700, 700);
  for (let i = 0; i < 6; i++) rock(k, p, -100 + i * 230 + 60 * hash(i), 4380 + 120 * hash(i * 3), 220 + 120 * hash(i * 2), 110 + 60 * hash(i * 4), 740 + i, pc(p, "#7e7666", "#0b111d"), 0.6);
  k.fillStyle = pc(p, "#6e7a7c", "#0c1426"); k.beginPath(); k.moveTo(560, 4300); k.quadraticCurveTo(700, 4600, 640, 4950); k.lineTo(800, 4950); k.quadraticCurveTo(820, 4600, 640, 4300); k.closePath(); k.fill();
  fernClump(k, 120, 4320, 130, 5, 760, pc(p, "#5f6e40", "#08101c")); fernClump(k, 900, 4350, 120, 5, 761, pc(p, "#5f6e40", "#08101c"));
}
function flMid(k: C2, p: Pal) {
  crowns(k, p, 180, 1350, () => 1180, 2900, 80, 0.85, pc(p, "#6a6850", "#0e1628"), 6400);
  for (let i = 0; i < 6; i++) fogSheet(k, p, 1400 + i * 480, 1700 + i * 480, 0.35, 150, 1380);
}
function fallFigure(t: number) {
  const s1 = settle(t, TG, TG + 0.7, 0, 1, 0.06), k2 = move(t, TG + 0.35, TG + 1.3, 0, 1), ph = fPh(t);
  const walkF = 0.3 * Math.sin(ph + Math.PI);
  const pose: SidePose = { dir: 1, walk: ph, stride: CL.ST, idle: { t, seed: 5, amount: 0.3 * (1 - s1) }, lean: -0.34 * s1, head: 0.04 - 0.3 * s1,
    armF: [lerp(0.28 + 0.22 * Math.sin(ph), 1.15, s1), lerp(-(0.85 + 0.25 * Math.sin(ph)), -1.1, s1)], armB: [lerp(walkF, -0.6, s1), lerp(-0.25, -0.9, s1)], gripF: s1 > 0.3 ? "open" : "fist", gripB: "open" };
  return { x: fX(t) + 200 * k2, y: FL.GY + 1050 * k2 * k2, rot: -0.55 * k2, alpha: 1 - move(t, TG + 0.75, TG + 1.25, 0, 1), pose, s1, k2 };
}
function fallShot(): Shot {
  return {
    name: "fall", a: FA, b: FB, dust: 0.2,
    draw: (c, p, u, t, L) => {
      const pk = panK(t), py = PANY * pk, px = PANX * pk, br = breeze(t), ms = mist(t);
      const pan = (k: number) => c.translate(-px * k, -py * k);
      L(0.3); c.save(); pan(0.15); cached(c, p, "h6_fl_sky", -200, -200, 1480, 2800, 0.35, (k) => flSky(k, p)); c.restore();
      L(0.6); c.save(); pan(0.55); cached(c, p, "h6_fl_far", 540, 800, 900, 2920, 0.45, (k) => flFar(k, p));
      for (let i = 0; i < 3; i++) drip(c, p, 700 + i * 160, 1500 + i * 500, 1700 + i * 500, t, 2.2 + 0.4 * i, 90 + i, 1.4);
      c.restore();
      fogBand(c, p, 900, 160, (lit(p) ? 0.25 : 0.3) * (0.5 + ms), t * 0.6, 11);
      L(0.8); c.save(); pan(0.75); cached(c, p, "h6_fl_mid", 150, 1100, 1250, 3600, 0.45, (k) => flMid(k, p)); c.restore();
      fogBand(c, p, 1450, 180, (lit(p) ? 0.24 : 0.3) * (0.5 + ms), t * 0.5, 35);
      L(1); darkUnder(c, p, 1060, 1700, 0.36);
      c.save(); pan(1);
      cached(c, p, "h6_fl_near", -220, 800, 1700, 4150, 0.5, (k) => flNear(k, p));
      // live grass at the trail edge
      for (let i = 0; i < 18; i++) { const x = -150 + i * 50 + 20 * hash(i); tussock(c, x, FL.GY - 4, 70 + 50 * hash(i * 3), 10, 0.08 * Math.sin(t * 1.1 + i) + 0.1 * br, 3300 + i, pc(p, "#b09f66", "#121b30"), 2.3); }
      // the hiker: walks onto the soft lip, the foot slips, he goes over (eased, faded behind the dust)
      const F = fallFigure(t);
      if (F.alpha > 0.01) { c.save(); c.globalAlpha = F.alpha; c.translate(F.x, F.y); c.rotate(F.rot); c.translate(-F.x, -F.y);
        const J = hiker(c, p, F.x, F.y, CL.H, p.fig, F.pose, { t, pack: true, pole: t < TG, beanie: false }); capOn(c, p, J, p.fig); c.restore(); }
      // the pole tumbles away slowly, the soil chunk + pebbles + leaves fall down the gorge (the camera follows them)
      if (t > TG) { const q = clamp((t - TG) / 2.6), x = fX(TG) + 120 + 260 * q, y = FL.GY - 300 + 3100 * Math.pow(q, 1.7), a = -0.8 + q * 5; poleProp(c, p, x - Math.cos(a) * 120, y - Math.sin(a) * 120, x + Math.cos(a) * 120, y + Math.sin(a) * 120); }
      for (let i = 0; i < 14; i++) { const t0 = TG + 0.1 + 0.07 * i, q = clamp((t - t0) / (2.4 + 0.3 * hash(i))); if (t < t0 || q >= 1) continue; const x = FL.LIP - 60 + 80 * hash(i * 3) + (30 + 60 * hash(i)) * q + 10 * Math.sin(q * 8 + i), y = FL.GY + 10 + 3200 * Math.pow(q, 1.8);
        c.save(); c.translate(x, y); c.rotate(q * (6 + 6 * hash(i))); c.fillStyle = pc(p, hash(i) > 0.4 ? "#8a7656" : "#a39a88", "#0c121e"); const r = 4 + (i === 0 ? 22 : 9 * hash(i * 5)); c.beginPath(); c.ellipse(0, 0, r, r * 0.7, 0, 0, TAU); c.fill(); if (lit(p)) { c.strokeStyle = p.ink; c.lineWidth = 1; c.stroke(); } c.restore(); }
      for (let i = 0; i < 4; i++) { const t0 = TG + 0.2 + 0.25 * i, q = clamp((t - t0) / 3.6); if (t < t0) continue; const x = FL.LIP + 40 * i + 60 * Math.sin(q * 9 + i), y = FL.GY - 40 + 3000 * q * q; c.save(); c.translate(x, y); c.rotate(q * 12 + i); c.fillStyle = pc(p, "#7d7a4a", "#0e1628"); c.beginPath(); c.moveTo(-10, 0); c.quadraticCurveTo(0, -6 * Math.cos(q * 20), 10, 0); c.quadraticCurveTo(0, 6, -10, 0); c.fill(); c.restore(); }
      // dust + soil cloud at the lip
      { const k = clamp((t - TG - 0.15) / 2.2); if (k > 0 && k < 1) for (let i = 0; i < 4; i++) puff(c, p, FL.LIP - 30 + i * 40 + 60 * k, FL.GY + 10 - 40 * k + i * 20, 40 + 80 * k, 0.55 * Math.sin(Math.PI * k)); }
      // lip overhang: grass + roots in front of his feet
      for (let i = 0; i < 6; i++) { const x = FL.LIP - 140 + i * 34; tussock(c, x, FL.GY + 28, 46 + 26 * hash(i), 9, 0.08 * Math.sin(t + i) - 0.05, 3400 + i, pc(p, "#9a8b58", "#0f1729"), 2.2); }
      // a lizard on the cliff face partway down, a moth, a web
      { const y = 2200, x = edgeX(y) - 120; c.save(); c.translate(x, y); c.rotate(-1.3); c.fillStyle = ink(p); c.beginPath(); c.ellipse(0, 0, 18, 5, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(20 + 2 * Math.sin(t * 2), 0, 6, 4, 0, 0, TAU); c.fill(); c.lineWidth = 2; c.strokeStyle = ink(p); c.beginPath(); c.moveTo(-18, 0); c.quadraticCurveTo(-34, 6 * Math.sin(t * 1.4), -46, 2); c.stroke(); c.restore(); }
      web(c, p, edgeX(3000) - 70, 3000, 40, t, 9, 1.5 * Math.sin(t * 0.8));
      c.restore();
      L(1.05); fogBand(c, p, 1500, 220, (lit(p) ? 0.22 : 0.3) * pk * (0.5 + ms), t * 0.6, 13); fogBand(c, p, 1300, 260, (lit(p) ? 0.25 : 0.32) * pk, t * 0.4, 14);
      fg(c, p, L, () => { fern(c, 1120, 1960, 260, -0.8 + 0.03 * Math.sin(t * 0.7), 0.2, p.fig); }, 7);
    },
    lights: (u, t) => { const pk = panK(t); return [
      { k: "spot", x: 200, y: 200 - 1200 * pk, r: 1500, i: 0.55 * (1 - 0.6 * pk), col: AFTN },
      { k: "cone", ox: 1100, oy: -200, tx: 760, ty: 1300, w: 240, r: 300, i: 0.3 * (1 - 0.5 * pk), col: AFTN, beam: 0.6 },
      { k: "spot", x: 560, y: 900, r: 800, i: 0.18 * pk, col: [215, 215, 225] },
    ]; },
    amb: (u, t) => lerp(0.44, 0.15, panK(t)),
    cam: (u, t) => ({ z: lerp(move(t, FA, TG, 1.06, 1.08), 1.12, move(t, TG, JT, 0, 1)) - 0.06 * panK(t), cx: 560, cy: lerp(930, 960, panK(t)), rot: 0 }),
  };
}

// ================================================================== RIM (Tuesday afternoon: three hikers on the far rim, seen across the gorge; they hear the voice)
const RM = { H: 0.3 * H, GY: 1075, ST: 0.92 };
const TERDENGAR = CUE("terdengar"), SUARA = CUE("suara"), DARI = CUE("dariDalam");
const rPh = [0, Math.PI, 2 * Math.PI].map((off) => stopPhase(1.2, RA, 24.0, 0.8, Math.PI / 2 + off));
const RSTEPK = (0.345 * RM.ST * RM.H) / Math.PI;
const rX = (t: number) => RSTEPK * (rPh[0](t) - rPh[0](RA));
const RIM_X = [300, 530, 760], RIM_SEED = [3, 7, 11];
function rmSky(k: C2, p: Pal) {
  const g = k.createLinearGradient(0, -200, 0, 900); g.addColorStop(0, pc(p, "#b4ae9c", "#1a2640")); g.addColorStop(1, pc(p, "#e6dcc4", "#36466a")); k.fillStyle = g; k.fillRect(-300, -200, 2100, 1300);
  k.fillStyle = pc(p, "#cfc4a8", "#26324e"); k.fillRect(-300, 640, 2100, 300); k.fillStyle = pc(p, "#efe6d2", "#3e4c6c"); k.fillRect(-300, 628, 2100, 14);
  if (lit(p)) { k.strokeStyle = "rgba(120,100,70,0.22)"; k.lineWidth = 1; for (let i = 0; i < 18; i++) { const y = 650 + Math.pow(i / 18, 1.6) * 260; k.beginPath(); k.moveTo(-300, y); k.lineTo(1800, y); k.stroke(); } }
  k.fillStyle = pc(p, "#a89e84", "#1d2844"); k.beginPath(); k.moveTo(-300, 700); for (let x = -300; x <= 1800; x += 30) k.lineTo(x, 650 - 30 * Math.sin(x * 0.005 + 1) - 10 * Math.sin(x * 0.03)); k.lineTo(1800, 720); k.closePath(); k.fill();
  fogSheet(k, p, 560, 820, 0.45, -300, 1800);
}
function rmMid(k: C2, p: Pal) {
  const ym = (x: number) => RM.GY - 120 + 14 * Math.sin(x * 0.009);
  k.fillStyle = pc(p, "#a49a70", "#141e36"); k.beginPath(); k.moveTo(-400, ym(-400)); for (let x = -400; x <= 2200; x += 30) k.lineTo(x, ym(x)); k.lineTo(2200, 1300); k.lineTo(-400, 1300); k.closePath(); k.fill();
  for (let i = 0; i < 15; i++) { const x = -350 + i * 180 + 70 * hash(i * 5.1); pine(k, x, ym(x) + 8, 380 + 260 * hash(i * 2.3), pc(p, "#6c6a50", "#0e1628"), 900 + i); }
  for (let i = 0; i < 100; i++) { const x = -380 + hash(i * 3.9) * 2560; tussock(k, x, ym(x) + 8 + hash(i * 7) * 24, 40 + 26 * hash(i), 10, 0.08, 950 + i, pc(p, i % 2 ? "#958a5d" : "#ab9c69", "#121c32"), 2); }
  for (let i = 0; i < 6; i++) { const x = -200 + i * 420 + 100 * hash(i * 6); treeFern(k, p, x, ym(x) + 12, 200 + 60 * hash(i), 960 + i, pc(p, "#62684a", "#0e1828")); }
}
function rmGround(k: C2, p: Pal) {
  const x0 = -400, x1 = 2600, lip = (x: number) => RM.GY + 40 + 10 * Math.sin(x * 0.013) + 6 * Math.sin(x * 0.051);
  // rim path + grass bank behind it
  k.fillStyle = pc(p, "#a8996a", "#121b30"); k.fillRect(x0, RM.GY - 60, x1 - x0, 120);
  for (let i = 0; i < 260; i++) { const x = x0 + hash(i * 1.37) * (x1 - x0); tussock(k, x, RM.GY - 18 - hash(i * 5.3) * 30, 60 + 60 * hash(i * 2.1), 11, 0.1 * (hash(i * 9) - 0.3), 1700 + i, pc(p, i % 3 ? "#a8975f" : "#c4b27a", "#111a2e"), 2.2); }
  for (let i = 0; i < 30; i++) { const x = x0 + hash(i * 4.1) * (x1 - x0); flower(k, p, x, RM.GY - 16, 12, i + 50); }
  k.fillStyle = pc(p, "#cfc19a", "#18233a"); k.beginPath(); k.moveTo(x0, RM.GY - 6); for (let x = x0; x <= x1; x += 40) k.lineTo(x, RM.GY - 6 + 2 * Math.sin(x * 0.05)); for (let x = x1; x >= x0; x -= 40) k.lineTo(x, lip(x) - 12); k.closePath(); k.fill();
  pebbles(k, p, x0, x1, RM.GY - 4, RM.GY + 22, 220, 81, 4);
  // the gorge face under the rim, dropping into shadow (calm dark background for the captions)
  const pts: P2[] = []; for (let x = x0; x <= x1; x += 40) pts.push([x, lip(x)]); pts.push([x1, 2400], [x0, 2400]);
  cliff(k, p, pts, 66, pc(p, "#8e8472", "#0b111d"), [x0, RM.GY + 20, x1 - x0, 1380], 0.6, 0.05);
  for (let i = 0; i < 40; i++) { const x = x0 + hash(i * 2.7) * (x1 - x0), y = lip(x) + 4; rootLine(k, [[x, y], [x + 8, y + 40], [x - 4, y + 80 + 70 * hash(i)]], 3.5, 1.2, pc(p, "#5a4630", "#060a12")); }
  for (let i = 0; i < 30; i++) fernClump(k, x0 + hash(i * 3.1) * (x1 - x0), RM.GY + 140 + hash(i * 5.7) * 800, 80 + 50 * hash(i), 4, 1900 + i, pc(p, "#5f6e40", "#08101c"));
  for (let i = 0; i < 12; i++) shrub(k, x0 + hash(i * 7.3) * (x1 - x0), RM.GY + 260 + hash(i * 2.2) * 700, 40 + 30 * hash(i), 1950 + i, pc(p, "#6c7448", "#0a1220"));
  const dk = k.createLinearGradient(0, RM.GY + 300, 0, 2300); dk.addColorStop(0, "rgba(0,0,0,0)"); dk.addColorStop(1, pc(p, "rgba(30,24,18,0.8)", "rgba(0,0,0,0.7)")); k.fillStyle = dk; k.fillRect(x0, RM.GY + 300, x1 - x0, 2000);
  // warning sign on the rim + a few rocks
  signboard(k, p, 1500, RM.GY - 10, 1.0, ["AWAS!", "TEBING CURAM"], false);
  for (let i = 0; i < 9; i++) { const x = x0 + 150 + i * 330 + 80 * hash(i); rock(k, p, x, RM.GY + 4, 60 + 50 * hash(i * 3), 26 + 20 * hash(i * 5), 1980 + i); }
}
function rimPose(i: number, t: number): { pose: SidePose; squish: number } {
  const ph = rPh[i](t), stop = move(t, 24.0, 25.0, 0, 1);
  const pose: SidePose = { dir: 1, walk: ph, stride: RM.ST, idle: { t, seed: RIM_SEED[i], amount: 0.3 + 0.5 * stop }, head: 0.05 };
  if (stop >= 1) { delete pose.walk; }
  const down = settle(t, DARI, DARI + 1.3, 0, 1, 0.05);
  let squish = 1;
  if (i === 1) { // the one who hears: turns to the gorge, hand to the ear, then looks down into it
    const k = settle(t, TERDENGAR + 0.1, TERDENGAR + 1.2, 0, 1, 0.05); squish = 1 - 0.28 * k;
    pose.head = 0.05 + 0.35 * k + 0.25 * down; pose.lean = 0.06 * k + 0.24 * down;
    if (stop >= 1) { const kh = k * (1 - move(t, SUARA + 0.6, SUARA + 1.6, 0, 1)); if (kh > 0.01) { pose.armB = [lerp(0.05, 2.5, kh), lerp(-0.15, -2.2, kh)]; pose.gripB = "open"; } }
  } else {
    const k = settle(t, SUARA + (i === 0 ? 0.1 : 0.35), SUARA + 1.3, 0, 1, 0.05);
    pose.head = 0.05 + 0.18 * k + 0.4 * down; pose.lean = 0.28 * down; squish = 1 - 0.12 * k;
  }
  return { pose, squish };
}
function rimShot(): Shot {
  return {
    name: "rim", a: RA, b: RB, dust: 0.25,
    draw: (c, p, u, t, L) => {
      const X = rX(t), br = breeze(t), ms = mist(t);
      L(0.4); c.save(); c.translate(-X * 0.06, 0); cached(c, p, "h6_rm_sky", -300, -200, 2100, 1300, 0.4, (k) => rmSky(k, p)); c.restore();
      c.fillStyle = pc(p, "rgba(250,246,234,0.6)", "rgba(60,74,104,0.45)"); for (let i = 0; i < 3; i++) { const x = ((i * 520 + t * 6) % 1700) - 300, y = 140 + i * 120; for (let k = 0; k < 7; k++) { c.beginPath(); c.ellipse(x + k * 46, y + 10 * Math.sin(k * 1.9 + i), 70, 16 + 6 * hash(k + i), 0, 0, TAU); c.fill(); } }
      // a brahminy kite circling, swifts
      { const a = t * 0.3, x = 700 + 150 * Math.cos(a), y = 380 + 50 * Math.sin(a); flyer(c, x, y, 24, 0.5 + 0.06 * Math.sin(t * 2), pc(p, "#5a4030", "#0a0f1c"), false); }
      for (let i = 0; i < 3; i++) { const q = (t * 0.13 + i * 0.3) % 1; flyer(c, lerp(-50, 1150, q), 300 + 60 * i + 30 * Math.sin(q * 9), 9, 0.5 + 0.5 * Math.sin(t * 12 + i), pc(p, "#3a3228", "#060a14"), false); }
      L(0.75); c.save(); c.translate(-X * 0.55, 0); cached(c, p, "h6_rm_mid", -400, 300, 2600, 1000, 0.5, (k) => rmMid(k, p)); c.restore();
      fogBand(c, p, 960, 110, (lit(p) ? 0.2 : 0.28) * (0.5 + ms), t * 0.6, 17);
      L(1); c.save(); c.translate(-X, 0); cached(c, p, "h6_rm_gnd", -400, 900, 3000, 1500, 0.5, (k) => rmGround(k, p));
      // live grass sway along the path, butterflies, a lizard on a rock, a pebble rolling off the lip at dariDalam
      for (let i = 0; i < 50; i++) { const xl = -300 + i * 52 + 20 * hash(i * 5.3); if (xl < X - 300 || xl > X + 1400) continue; tussock(c, xl, RM.GY - 14, 60 + 50 * hash(i * 1.9), 10, 0.08 * Math.sin(t * 1.1 + i) + 0.12 * br, 2200 + i, pc(p, i % 2 ? "#ab9a62" : "#c6b47c", "#121b30"), 2.2); }
      for (let i = 0; i < 2; i++) { const xl = X + 200 + i * 520 + 60 * Math.sin(t * 0.5 + i * 2); butterfly(c, p, xl, RM.GY - 150 - 40 * Math.sin(t * 0.8 + i), 8, t * 9 + i, 0.3 * Math.sin(t + i), i + 1); }
      { const xl = -400 + 150 + 4 * 330 + 80 * hash(4), y = RM.GY - 30; c.save(); c.translate(xl, y); c.fillStyle = ink(p); c.beginPath(); c.ellipse(0, 0, 16, 4.5, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(18, -2 - 2 * Math.max(0, Math.sin(t * 1.7)), 6, 4, -0.2, 0, TAU); c.fill(); c.lineWidth = 2; c.strokeStyle = ink(p); c.beginPath(); c.moveTo(-16, 0); c.quadraticCurveTo(-30, 4, -40, 1); c.stroke(); c.restore(); }
      if (t > DARI + 0.4) { const q = clamp((t - DARI - 0.4) / 2.2), x = X + RIM_X[1] + 70 + 30 * q, y = RM.GY + 40 + 900 * q * q; c.fillStyle = pc(p, "#a39a88", "#0e1422"); c.beginPath(); c.ellipse(x, y, 6, 4, q * 8, 0, TAU); c.fill(); }
      c.restore();
      // the three hikers (same size, same depth), each on its own walk phase (no foot slide)
      for (let i = 0; i < 3; i++) {
        const x = RIM_X[i] + RSTEPK * (rPh[i](t) - rPh[i](RA)) - X, { pose, squish } = rimPose(i, t);
        c.fillStyle = shade(p, 0.3); c.beginPath(); c.ellipse(x, RM.GY + 4, 0.1 * RM.H, 0.012 * RM.H, 0, 0, TAU); c.fill();
        c.save(); c.translate(x, 0); c.scale(squish, 1); c.translate(-x, 0); friend(c, p, x, RM.GY, RM.H, p.fig, pose, { t, seed: RIM_SEED[i], pole: i === 2 }); c.restore();
      }
      // mist rising out of the gorge below them (under the captions)
      L(1.05); fogBand(c, p, 1350, 200, (lit(p) ? 0.24 : 0.32) * (0.5 + ms), t * 0.5, 19); fogBand(c, p, 1700, 240, (lit(p) ? 0.22 : 0.3) * (0.5 + ms), t * 0.4, 21);
      fg(c, p, L, () => { tussock(c, -30, 1990, 300, 16, 0.1 * Math.sin(t * 0.6) + 0.06 * br, 88, p.fig, 7); tussock(c, 1110, 1990, 260, 14, -0.1 * Math.sin(t * 0.5), 89, p.fig, 7); }, 7);
    },
    lights: (u, t) => [
      { k: "spot", x: 300, y: 200, r: 1500, i: 0.5, col: AFTN },
      { k: "spot", x: 540, y: 800, r: 700, i: 0.25, col: AFTN },
      { k: "spot", x: 600, y: 1500, r: 700, i: 0.08 + 0.06 * move(t, DARI, DARI + 1.5, 0, 1), col: [215, 215, 225] },
    ],
    amb: () => 0.4,
    cam: (u, t) => { const k = move(t, DARI - 0.2, RB, 0, 1); return { z: lerp(move(t, RA, TERDENGAR, 1.06, 1.1), 1.16, k), cx: lerp(560, 540, k), cy: lerp(950, 1000, k), rot: 0 }; },
  };
}

export const SHOTS_A: Shot[] = [hookShot(), titleShot(), climbShot(), fallShot(), lostShot(), rimShot()];

