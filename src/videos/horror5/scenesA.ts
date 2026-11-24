// Horror5 "Pokok Terap", shots A: hook, title, semak, gone, search. Every time comes from timeline.json via types.ts
// (CUE / SHOT_RANGE / walkPhase / cricketsOn / mist). Two passes (dark navy / lit woodcut paper), parallax L(depth) + own scroll factors,
// static detail cached ONCE per pass into offscreen canvases, only living details drawn per frame. People = cast.ts on the horror2 side rig.
import { C2, Pal } from "../horror1/paint";
import { Shot, Light, RGB, SHOT_RANGE, CUE, TL, W, H, MOON, WARM, TORCH, SIZE, move, settle, walkPhase, breeze, cricketsOn, mist, flick } from "./types";
import { lit, fg, fogBand, hash, clamp, lerp } from "./kit";
import { remaja, ustaz, polis, orangKampung, terap, sawit, lantern, torchConeOf } from "./cast";

const TAU = Math.PI * 2;
type P2 = [number, number];
const pc = (p: Pal, l: string, d: string) => (lit(p) ? l : d);
const shade = (p: Pal, a = 0.42) => (lit(p) ? `rgba(26,16,10,${a})` : `rgba(0,0,0,${a * 0.9})`);
const ink = (p: Pal, a = 1) => (lit(p) ? `rgba(22,14,10,${a})` : `rgba(4,6,11,${a})`);
const carve = (p: Pal, a = 1) => (lit(p) ? `rgba(228,212,178,${0.6 * a})` : `rgba(84,104,142,${0.3 * a})`);
const LAMP = (p: Pal, a = 1) => pc(p, `rgba(255,226,150,${a})`, `rgba(214,160,80,${a})`); // warm lit window / door: bright in both passes
const BLUE: RGB = [90, 140, 255];
const [HA, HB] = SHOT_RANGE("hook"), [TA, TB] = SHOT_RANGE("title"), [SA, SB] = SHOT_RANGE("semak"), [GA, GB] = SHOT_RANGE("gone"), [RA, RB] = SHOT_RANGE("search");
const TEEN = SIZE.remaja * SIZE.wide; // ≈ 605 px
const ADULT = SIZE.wide;              // 672 px

// ------------------------------------------------------------------ offscreen cache (per key + pass)
const CACHE = new Map<string, HTMLCanvasElement>();
function cached(c: C2, p: Pal, key: string, x: number, y: number, w: number, h: number, s: number, fn: (k: C2) => void) {
  const id = key + "|" + p.mode; let cv = CACHE.get(id);
  if (!cv) { cv = document.createElement("canvas"); cv.width = Math.ceil(w * s); cv.height = Math.ceil(h * s); const k = cv.getContext("2d")!; k.setTransform(s, 0, 0, s, -x * s, -y * s); k.lineCap = "round"; k.lineJoin = "round"; fn(k); CACHE.set(id, cv); }
  c.drawImage(cv, x, y, w, h);
}

// ------------------------------------------------------------------ atmosphere + small life
function veilV(c: C2, p: Pal, y0: number, y1: number, a0: number, a1: number, x = -600, w = W + 1200) {
  const g = c.createLinearGradient(0, y0, 0, y1), rgb = lit(p) ? "196,190,172" : "40,50,70";
  g.addColorStop(0, `rgba(${rgb},${clamp(a0)})`); g.addColorStop(1, `rgba(${rgb},${clamp(a1)})`); c.fillStyle = g; c.fillRect(x, y0, w, y1 - y0);
}
function glowDot(c: C2, x: number, y: number, r: number, a: number, rgb = "214,255,160") {
  const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${rgb},${clamp(a)})`); g.addColorStop(0.22, `rgba(${rgb},${clamp(a * 0.45)})`); g.addColorStop(1, `rgba(${rgb},0)`);
  c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r);
}
function fireflies(c: C2, t: number, n: number, x0: number, x1: number, y0: number, y1: number, seed: number, amt = 1) {
  for (let i = 0; i < n; i++) {
    const fx = x0 + hash(i * 3.1 + seed) * (x1 - x0) + 40 * Math.sin(t * 0.3 + i * 1.7), fy = y0 + hash(i * 5.3 + seed) * (y1 - y0) + 22 * Math.sin(t * 0.45 + i);
    const fa = amt * (0.2 + 0.8 * Math.pow(Math.max(0, Math.sin(t * 1.1 + i * 2.2 + seed)), 2)); glowDot(c, fx, fy, 15, fa * 0.75); c.fillStyle = `rgba(235,255,190,${fa})`; c.beginPath(); c.arc(fx, fy, 1.8, 0, TAU); c.fill();
  }
}
function moth(c: C2, p: Pal, x: number, y: number, s: number, flap: number, rot = 0) {
  c.save(); c.translate(x, y); c.rotate(rot); c.fillStyle = pc(p, "#2a1c12", "#0a0e18"); const wv = s * (0.3 + 0.7 * flap);
  c.beginPath(); c.ellipse(-wv * 0.55, 0, wv * 0.6, s * 0.42, 0.5, 0, TAU); c.ellipse(wv * 0.55, 0, wv * 0.6, s * 0.42, -0.5, 0, TAU); c.fill(); c.restore();
}
function flyer(c: C2, x: number, y: number, s: number, flap: number, fill: string, bat = true) {
  c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, s * 0.22, s * 0.12, 0, 0, TAU); c.fill(); const up = (flap - 0.5) * s * 0.9;
  for (const sd of [-1, 1]) { c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + sd * s * 0.5, y - up - s * 0.1, x + sd * s, y - up * 0.6);
    if (bat) { c.lineTo(x + sd * s * 0.82, y - up * 0.3 + s * 0.1); c.lineTo(x + sd * s * 0.62, y - up * 0.4 + s * 0.04); c.lineTo(x + sd * s * 0.45, y - up * 0.2 + s * 0.12); }
    c.quadraticCurveTo(x + sd * s * 0.3, y + s * 0.05, x, y + s * 0.05); c.fill(); }
}
function frog(c: C2, p: Pal, x: number, y: number, s: number, throat: number, dir = 1) {
  c.save(); c.translate(x, y); c.scale(dir, 1); c.fillStyle = pc(p, "#4c5434", "#070c18");
  c.beginPath(); c.ellipse(0, -s * 0.35, s * 0.55, s * 0.32, -0.25, 0, TAU); c.fill(); c.beginPath(); c.ellipse(s * 0.42, -s * 0.55, s * 0.22, s * 0.18, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(-s * 0.25, -s * 0.1, s * 0.3, s * 0.12, 0.3, 0, TAU); c.fill();
  c.fillStyle = pc(p, "#d8cfa8", "#2a3a58"); c.beginPath(); c.ellipse(s * 0.5, -s * 0.38, s * 0.12 * (0.5 + throat), s * 0.1 * (0.5 + throat), 0, 0, TAU); c.fill();
  c.fillStyle = pc(p, "#f4ecd8", "#6a7ca0"); c.beginPath(); c.arc(s * 0.48, -s * 0.68, s * 0.05, 0, TAU); c.fill(); c.restore();
}
function cicak(c: C2, p: Pal, x: number, y: number, s: number, rot: number, t: number) {
  c.save(); c.translate(x, y); c.rotate(rot); c.fillStyle = pc(p, "#7a6a52", "#0a1020"); c.strokeStyle = c.fillStyle as string; c.lineCap = "round";
  c.beginPath(); c.ellipse(0, 0, s * 0.5, s * 0.11, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(s * 0.55, 0, s * 0.14, s * 0.1, 0, 0, TAU); c.fill();
  c.lineWidth = s * 0.07; c.beginPath(); c.moveTo(-s * 0.45, 0); c.quadraticCurveTo(-s * 0.8, s * 0.1 * Math.sin(t * 0.8), -s * 1.1, s * 0.18); c.stroke();
  c.lineWidth = s * 0.05; for (const [a, b] of [[0.25, 1], [0.25, -1], [-0.3, 1], [-0.3, -1]]) { c.beginPath(); c.moveTo(a * s, 0); c.lineTo(a * s + 0.12 * s, b * 0.25 * s); c.stroke(); }
  c.restore();
}
function tussock(c: C2, x: number, y: number, h: number, n: number, sway: number, seed: number, fill: string, w = 2.4) {
  c.fillStyle = fill; c.beginPath();
  for (let k = 0; k < n; k++) { const h1 = hash(seed + k * 1.31), h2 = hash(seed * 1.7 + k * 2.9), a = (h1 - 0.5) * 1.35, L = h * (0.5 + 0.5 * h2), bx = x + (h2 - 0.5) * h * 0.22;
    const tx = bx + Math.sin(a) * L + sway * L * (0.6 + 0.8 * h1), ty = y - Math.cos(a) * L * 0.95, mx = bx + Math.sin(a) * L * 0.45 + sway * L * 0.2, my = y - L * 0.5;
    c.moveTo(bx - w * 0.6, y); c.quadraticCurveTo(mx - w * 0.3, my, tx, ty); c.quadraticCurveTo(mx + w * 0.5, my, bx + w * 0.6, y); }
  c.fill();
}
function fern(c: C2, x: number, y: number, len: number, ang: number, sway: number, fill: string) {
  c.save(); c.translate(x, y); c.rotate(ang + sway * 0.06); c.strokeStyle = fill; c.fillStyle = fill; c.lineWidth = Math.max(1, len * 0.014);
  const P1: P2 = [len * 0.35, -len * 0.55], P2_: P2 = [len * 0.8, -len * 0.62 + sway * len * 0.03];
  const B = (q: number): P2 => [2 * (1 - q) * q * P1[0] + q * q * P2_[0], 2 * (1 - q) * q * P1[1] + q * q * P2_[1]];
  c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(P1[0], P1[1], P2_[0], P2_[1]); c.stroke(); c.beginPath();
  for (let i = 2; i < 16; i++) { const q = i / 16, [bx, by] = B(q), [nx, ny] = B(q + 0.02), dx = nx - bx, dy = ny - by, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, pl = len * 0.13 * (1 - q * 0.85);
    for (const s of [-1, 1]) { const px = bx + (-uy * s + ux * 0.5) * pl, py = by + (ux * s + uy * 0.5) * pl; c.moveTo(bx, by); c.quadraticCurveTo((bx + px) / 2 - uy * s * pl * 0.25, (by + py) / 2 + ux * s * pl * 0.25, px, py); c.quadraticCurveTo((bx + px) / 2, (by + py) / 2, bx, by); } }
  c.fill(); c.restore();
}
function coconut(c: C2, p: Pal, x: number, y: number, h: number, lean: number, t: number, sway: number, seed: number, fill: string) {
  const tx = x + lean * h, ty = y - h;
  c.strokeStyle = fill; c.lineCap = "round"; c.lineWidth = h * 0.028; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + lean * h * 0.2, y - h * 0.55, tx, ty); c.stroke();
  if (lit(p)) { c.strokeStyle = "rgba(230,220,196,0.45)"; c.lineWidth = 1; for (let i = 1; i < 16; i++) { const q = i / 16, bx = lerp(x, tx, q) + lean * h * 0.1 * 4 * q * (1 - q), by = lerp(y, ty, q); c.beginPath(); c.moveTo(bx - h * 0.012, by); c.lineTo(bx + h * 0.012, by - 2); c.stroke(); } }
  c.strokeStyle = fill; c.fillStyle = fill;
  for (let i = 0; i < 14; i++) {
    const a = -Math.PI / 2 + (i / 13 - 0.5) * 4.2 + 0.05 * sway * Math.sin(t * 0.9 + i + seed), L = h * (0.38 + 0.08 * hash(seed + i)), droop = 0.35 + 0.25 * Math.abs(Math.cos(a));
    const ex = tx + Math.cos(a) * L, ey = ty + Math.sin(a) * L * 0.6 + droop * L, mx = tx + Math.cos(a) * L * 0.5, my = ty + Math.sin(a) * L * 0.5 - L * 0.1;
    c.lineWidth = h * 0.007; c.beginPath(); c.moveTo(tx, ty); c.quadraticCurveTo(mx, my, ex, ey); c.stroke(); c.lineWidth = Math.max(0.8, h * 0.003); c.beginPath();
    for (let j = 2; j < 12; j++) { const q = j / 12, bx = (1 - q) * (1 - q) * tx + 2 * (1 - q) * q * mx + q * q * ex, by = (1 - q) * (1 - q) * ty + 2 * (1 - q) * q * my + q * q * ey, ll = L * 0.16 * (1 - q * 0.5); c.moveTo(bx, by); c.lineTo(bx + ll * 0.3, by + ll); c.moveTo(bx, by); c.lineTo(bx - ll * 0.3, by + ll * 0.9); }
    c.stroke();
  }
  for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(tx + (i - 2) * h * 0.022, ty + h * 0.035 + (i % 2) * h * 0.015, h * 0.018, 0, TAU); c.fill(); }
}
function banana(c: C2, p: Pal, x: number, y: number, h: number, t: number, sway: number, seed: number) {
  const fill = pc(p, "#6e7a48", "#0a1424");
  c.fillStyle = pc(p, "#8a8a5a", "#0b1424"); c.beginPath(); c.moveTo(x - h * 0.05, y); c.lineTo(x - h * 0.035, y - h * 0.55); c.lineTo(x + h * 0.035, y - h * 0.55); c.lineTo(x + h * 0.05, y); c.closePath(); c.fill();
  for (let i = 0; i < 7; i++) {
    const side = i % 2 ? 1 : -1, a = side * (0.35 + 0.18 * i) + 0.04 * sway * Math.sin(t * 1.1 + i + seed), L = h * (0.42 + 0.12 * hash(seed + i)), dry = i >= 5;
    c.save(); c.translate(x, y - h * (0.5 + 0.06 * (i % 3))); c.rotate(a); c.fillStyle = dry ? pc(p, "#9a8058", "#0c1424") : fill;
    c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(L * 0.1, -L * 0.6, 0, -L * (dry ? 0.6 : 1)); c.quadraticCurveTo(-L * 0.28, -L * 0.6, 0, 0); c.fill();
    if (lit(p)) { c.strokeStyle = "rgba(30,34,16,0.75)"; c.lineWidth = 1.2; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(-L * 0.06, -L * 0.6, 0, -L * (dry ? 0.6 : 1)); c.stroke(); c.lineWidth = 0.8;
      for (let j = 1; j < 9; j++) { const q = j / 9; c.beginPath(); c.moveTo(-L * 0.03, -L * q); c.lineTo(-L * 0.2 * Math.sin(q * Math.PI), -L * q + L * 0.05); c.stroke(); } }
    c.restore();
  }
}
function moonSky(k: C2, p: Pal, x0: number, y0: number, w: number, h: number, mx: number, my: number, R: number, seed: number) {
  const g = k.createLinearGradient(0, y0, 0, y0 + h); g.addColorStop(0, pc(p, "#7e7a6c", "#02040a")); g.addColorStop(0.6, pc(p, "#aaa38e", "#0e182c")); g.addColorStop(1, pc(p, "#c0b8a0", "#1a2640"));
  k.fillStyle = g; k.fillRect(x0, y0, w, h);
  for (let i = 0; i < 110; i++) { k.fillStyle = lit(p) ? `rgba(70,60,44,${0.15 + 0.3 * hash(i * 3.3 + seed)})` : `rgba(220,228,255,${0.12 + 0.4 * hash(i * 3.3 + seed)})`; const s = hash(i * 9.1) > 0.9 ? 3 : 2; k.fillRect(x0 + hash(i + seed) * w, y0 + hash(i * 7.1 + seed) * h * 0.6, s, s); }
  const hg = k.createRadialGradient(mx, my, R * 0.4, mx, my, R * 7); hg.addColorStop(0, pc(p, "rgba(255,252,236,0.85)", "rgba(190,210,255,0.5)")); hg.addColorStop(1, "rgba(0,0,0,0)"); k.fillStyle = hg; k.fillRect(mx - R * 7, my - R * 7, R * 14, R * 14);
  k.fillStyle = pc(p, "#fbf6e8", "#c8d6f4"); k.beginPath(); k.arc(mx, my, R, 0, TAU); k.fill();
  k.fillStyle = pc(p, "rgba(150,140,120,0.5)", "rgba(120,140,180,0.5)"); for (let i = 0; i < 7; i++) { k.beginPath(); k.arc(mx - R * 0.4 + hash(i) * R * 0.8, my - R * 0.4 + hash(i * 3) * R * 0.8, R * (0.08 + 0.14 * hash(i * 5)), 0, TAU); k.fill(); }
  k.fillStyle = pc(p, "rgba(140,132,114,0.35)", "rgba(30,40,64,0.4)"); for (let i = 0; i < 9; i++) { k.beginPath(); k.ellipse(mx - R * 4 + i * R * 1.1, my + R * 1.3 + R * 0.3 * Math.sin(i * 1.7), R * 1.4, R * 0.2 + R * 0.08 * hash(i), -0.06, 0, TAU); k.fill(); }
}
/** jungle / rubber tree line silhouette with emergent crowns and a few oil palms; y = ground, ht = typical canopy height */
function treeline(k: C2, p: Pal, x0: number, x1: number, y: number, ht: number, seed: number, col: string) {
  k.fillStyle = col; k.beginPath(); k.moveTo(x0, y + 4);
  for (let x = x0; x <= x1; x += ht * 0.12) { const n = hash(Math.floor(x / (ht * 0.12)) * 1.7 + seed), em = n > 0.9 ? 1.6 : 1; k.lineTo(x, y - ht * (0.6 + 0.4 * n) * em); }
  k.lineTo(x1, y + 4); k.closePath(); k.fill();
  for (let i = 0; i < (x1 - x0) / (ht * 0.2); i++) { const x = x0 + hash(i * 2.3 + seed) * (x1 - x0), yy = y - ht * (0.55 + 0.45 * hash(i * 4.1 + seed)), r = ht * (0.12 + 0.1 * hash(i * 6.7)); k.beginPath(); k.arc(x, yy, r, 0, TAU); k.fill(); }
  for (let i = 0; i < 6; i++) sawit(k, p, x0 + hash(i * 5.5 + seed) * (x1 - x0), y, ht * (1.1 + 0.3 * hash(i)), col, { t: 0, seed: seed * 10 + i, sway: 0 });
  if (lit(p)) { k.strokeStyle = "rgba(228,212,178,0.22)"; k.lineWidth = 1; for (let i = 0; i < (x1 - x0) / 9; i++) { const x = x0 + hash(i * 1.9 + seed) * (x1 - x0), yy = y - ht * 0.2 - hash(i * 3.7) * ht * 0.6; k.beginPath(); k.moveTo(x, yy); k.lineTo(x + 5, yy + 3); k.stroke(); } }
}
/** dense kampung thicket (semak): leafy mass with carved leaves, big simpoh-air leaves, resam ferns on top, lalang at the base.
 *  topY(x) = top edge; drawn from yb (base) up */
function thicket(k: C2, p: Pal, x0: number, x1: number, yb: number, topY: (x: number) => number, seed: number, col: string) {
  k.fillStyle = col; k.beginPath(); k.moveTo(x0, yb + 6);
  for (let x = x0; x <= x1; x += 18) k.lineTo(x, topY(x) + 26 * Math.sin(x * 0.05 + seed) * hash(Math.floor(x / 18) + seed));
  k.lineTo(x1, yb + 6); k.closePath(); k.fill();
  const N = Math.floor((x1 - x0) / 9);
  for (let i = 0; i < N; i++) { const x = x0 + hash(i * 1.37 + seed) * (x1 - x0), ty = topY(x), yy = ty + 10 + Math.pow(hash(i * 2.9 + seed), 0.8) * (yb - ty), r = 14 + 26 * hash(i * 4.4); k.fillStyle = col; k.beginPath(); k.arc(x, yy - r * 0.4, r, 0, TAU); k.fill(); }
  for (let x = x0; x < x1; x += 46) { const ty = topY(x), r = Math.min(yb - ty, 44 + 56 * hash(x * 0.37 + seed)) * 0.9; if (r < 8) continue; k.beginPath(); k.arc(x + 20 * hash(x + seed), ty + r * 0.75, r, 0, TAU); k.fill(); } // big leafy lobes
  // edge bumps + leaves sticking out of the top silhouette
  for (let x = x0; x < x1; x += 22) { const ty = topY(x); for (let j = 0; j < 3; j++) { const a = -Math.PI / 2 + (hash(x * 0.1 + j + seed) - 0.5) * 2.2, L = 16 + 18 * hash(x + j * 3); k.save(); k.translate(x + j * 7, ty + 12); k.rotate(a + Math.PI / 2); k.beginPath(); k.moveTo(0, 0); k.quadraticCurveTo(-L * 0.4, -L * 0.5, 0, -L); k.quadraticCurveTo(L * 0.4, -L * 0.5, 0, 0); k.fill(); k.restore(); } }
  for (let i = 0; i < 14; i++) { const x = x0 + hash(i * 6.6 + seed) * (x1 - x0); fern(k, x, topY(x) + 30, 90 + 70 * hash(i * 2.2), -2.2 + 2.6 * hash(i * 8.8), 0, col); }
  // carved leaf texture (lit), faint moon-blue (dark), denser near the top
  k.lineWidth = 1.1; k.strokeStyle = carve(p, 0.6); k.beginPath();
  for (let i = 0; i < N * 4; i++) { const x = x0 + hash(i * 3.71 + seed) * (x1 - x0), ty = topY(x), yy = ty + 16 + Math.pow(hash(i * 5.13 + seed), 1.6) * (yb - ty - 20), a = hash(i * 2.2) * TAU, L = 7 + 9 * hash(i * 7.7);
    k.moveTo(x, yy); k.quadraticCurveTo(x + Math.cos(a + 0.4) * L * 0.6, yy + Math.sin(a + 0.4) * L * 0.6, x + Math.cos(a) * L, yy + Math.sin(a) * L); }
  k.stroke();
  for (let i = 0; i < N / 10; i++) { const x = x0 + hash(i * 9.3 + seed) * (x1 - x0), ty = topY(x), yy = ty + 40 + hash(i * 4.9) * (yb - ty) * 0.6, R = 22 + 14 * hash(i), a = (hash(i * 3.3) - 0.5) * 1.2; // simpoh air: big round leaves
    k.save(); k.translate(x, yy); k.rotate(a); k.fillStyle = col; k.beginPath(); k.ellipse(0, 0, R, R * 0.78, 0, 0, TAU); k.fill(); k.strokeStyle = carve(p, 0.8); k.lineWidth = 1.3; k.beginPath(); k.moveTo(-R * 0.8, 0); k.lineTo(R * 0.8, 0); for (let j = -2; j <= 2; j++) { k.moveTo(j * R * 0.3, 0); k.lineTo(j * R * 0.3 + R * 0.2, -R * 0.5); k.moveTo(j * R * 0.3, 0); k.lineTo(j * R * 0.3 + R * 0.2, R * 0.5); } k.stroke(); k.restore(); }
  for (let i = 0; i < N / 2; i++) tussock(k, x0 + hash(i * 4.1 + seed) * (x1 - x0), yb + 4, 60 + 50 * hash(i * 1.3), 7, (hash(i) - 0.5) * 0.3, seed + i, col, 2.2);
  // dark gaps between clumps, senduduk shrubs with small flowers, lit rim on the top edge (catches the kitchen / moon light)
  k.fillStyle = lit(p) ? "rgba(8,5,3,0.55)" : "rgba(0,0,0,0.45)"; for (let i = 0; i < N / 6; i++) { const x = x0 + hash(i * 8.1 + seed) * (x1 - x0), ty = topY(x); if (yb - ty < 120) continue; const yy = ty + 70 + hash(i * 2.6) * (yb - ty - 120); k.beginPath(); k.ellipse(x, yy, 18 + 22 * hash(i), 10 + 12 * hash(i * 3), hash(i * 5) * 3, 0, TAU); k.fill(); }
  for (let i = 0; i < N / 14; i++) { const x = x0 + hash(i * 12.3 + seed) * (x1 - x0), ty = topY(x), yy = ty + 30 + hash(i * 6.2) * Math.max(10, (yb - ty) * 0.4);
    for (let j = 0; j < 6; j++) { const fx = x + (hash(i * 7 + j) - 0.5) * 60, fy = yy + (hash(i * 3 + j) - 0.5) * 40; k.fillStyle = pc(p, "#c8a8c8", "#2a2c4c"); for (let q = 0; q < 5; q++) { const a = (q / 5) * TAU; k.beginPath(); k.ellipse(fx + Math.cos(a) * 4, fy + Math.sin(a) * 4, 3.4, 2, a, 0, TAU); k.fill(); } k.fillStyle = pc(p, "#f0e0a0", "#4a4a5a"); k.beginPath(); k.arc(fx, fy, 1.6, 0, TAU); k.fill(); } }
  k.strokeStyle = carve(p, 1.1); k.lineWidth = 2; k.beginPath(); for (let x = x0; x < x1; x += 14) { const ty = topY(x) + 18 + 10 * Math.sin(x * 0.09 + seed); if (hash(x * 0.3 + seed) < 0.55) { k.moveTo(x, ty); k.quadraticCurveTo(x + 6, ty - 5, x + 13, ty + 1); } } k.stroke();
}
/** stilt house seen from the back: concrete stilts, plank wall, louvre window, open kitchen door with light, wooden back stairs (descending
 *  to the left), tempayan + tap, firewood, bicycle, roosting perch. (x = left stilt, y = ground, s = px per metre). Returns key points. */
function houseBack(k: C2, p: Pal, x: number, y: number, s: number, w: number) {
  const L = lit(p), fy = y - 1.6 * s, top = fy - 3.0 * s, dx = x + w * 0.42, dw = 0.85 * s;
  k.fillStyle = shade(p, 0.6); k.fillRect(x - 0.1 * s, fy, w + 0.2 * s, 1.6 * s);
  k.fillStyle = shade(p, 0.35); k.beginPath(); k.ellipse(x + w / 2, y + 4, w * 0.6, 0.25 * s, 0, 0, TAU); k.fill();
  for (let i = 0; i <= 5; i++) { const px = x + (i * w) / 5; k.fillStyle = pc(p, "#b4ab96", "#121a2e"); k.fillRect(px - 0.1 * s, fy, 0.2 * s, 1.6 * s); k.fillStyle = pc(p, "#c8bea8", "#151e34"); k.fillRect(px - 0.17 * s, y - 0.22 * s, 0.34 * s, 0.22 * s);
    if (L) { k.strokeStyle = p.ink; k.lineWidth = 1.5; k.strokeRect(px - 0.1 * s, fy, 0.2 * s, 1.6 * s); k.strokeRect(px - 0.17 * s, y - 0.22 * s, 0.34 * s, 0.22 * s); k.strokeStyle = "rgba(40,30,20,0.4)"; k.beginPath(); k.moveTo(px - 0.05 * s, fy + 0.3 * s); k.lineTo(px - 0.02 * s, fy + 0.9 * s); k.stroke(); } }
  k.fillStyle = pc(p, "#6e5a40", "#0a1020"); k.fillRect(x - 0.2 * s, fy - 0.18 * s, w + 0.4 * s, 0.2 * s); // floor beam
  k.fillStyle = pc(p, "#c9b48e", "#0e1628"); k.fillRect(x, top, w, fy - 0.18 * s - top);
  if (L) { k.strokeStyle = "rgba(40,26,14,0.5)"; k.lineWidth = 1.2; for (let yy = top + 0.17 * s; yy < fy - 0.18 * s; yy += 0.17 * s) { k.beginPath(); k.moveTo(x, yy); k.lineTo(x + w, yy + 1); k.stroke(); }
    k.strokeStyle = p.ink; k.lineWidth = 2.5; k.strokeRect(x, top, w, fy - 0.18 * s - top); k.strokeRect(x - 0.2 * s, fy - 0.18 * s, w + 0.4 * s, 0.2 * s);
    for (let i = 0; i < 26; i++) { const xx = x + hash(i * 3.3) * w, yy = top + hash(i * 5.1) * 2.6 * s; k.strokeStyle = "rgba(60,40,20,0.3)"; k.beginPath(); k.moveTo(xx, yy); k.lineTo(xx + 2, yy + 0.3 * s * hash(i)); k.stroke(); } }
  // open kitchen door (light) + frame, louvre window (lit, nako), a calendar shape, a hanging bulb
  k.fillStyle = LAMP(p, 0.95); k.fillRect(dx, fy - 2.0 * s, dw, 2.0 * s - 0.18 * s);
  k.fillStyle = pc(p, "rgba(150,100,50,0.5)", "rgba(110,70,30,0.5)"); k.fillRect(dx + dw * 0.55, fy - 1.95 * s, dw * 0.12, 0.7 * s); k.fillRect(dx + dw * 0.1, fy - 1.0 * s, dw * 0.5, 0.06 * s); // shelf + calendar inside
  k.fillStyle = pc(p, "#5e4630", "#060a14"); k.fillRect(dx - 0.08 * s, fy - 2.05 * s, 0.08 * s, 1.9 * s); k.fillRect(dx + dw, fy - 2.05 * s, 0.08 * s, 1.9 * s); k.fillRect(dx - 0.08 * s, fy - 2.1 * s, dw + 0.16 * s, 0.08 * s);
  k.save(); k.translate(dx, fy - 2.0 * s); k.transform(1, 0.25, 0, 1, 0, 0); k.fillStyle = pc(p, "#7a5a3a", "#0a1020"); k.fillRect(-0.32 * s, 0, 0.32 * s, 1.8 * s); if (L) { k.strokeStyle = p.ink; k.lineWidth = 2; k.strokeRect(-0.32 * s, 0, 0.32 * s, 1.8 * s); k.strokeRect(-0.26 * s, 0.15 * s, 0.2 * s, 0.6 * s); k.strokeRect(-0.26 * s, 0.95 * s, 0.2 * s, 0.6 * s); } k.restore(); // door leaf swung out
  const wx = x + w * 0.1, wy = fy - 2.0 * s, ww = 0.9 * s, wh = 1.0 * s; k.fillStyle = LAMP(p, 0.75); k.fillRect(wx, wy, ww, wh);
  k.strokeStyle = pc(p, "rgba(70,50,30,0.85)", "rgba(40,28,16,0.8)"); k.lineWidth = 2; for (let j = 1; j < 9; j++) { k.beginPath(); k.moveTo(wx + 2, wy + (j * wh) / 9); k.lineTo(wx + ww - 2, wy + (j * wh) / 9 - 3); k.stroke(); }
  if (L) { k.strokeStyle = p.ink; k.lineWidth = 3; k.strokeRect(wx, wy, ww, wh); } k.fillStyle = pc(p, "#cbb994", "#141c30"); k.fillRect(wx - 0.1 * s, wy + wh, ww + 0.2 * s, 0.08 * s);
  // back stairs: stringers + 6 treads descending to the left of the door, a handrail
  const sx1 = dx + 0.1 * s, sx0 = dx - 1.2 * s, n = 6;
  k.strokeStyle = pc(p, "#6e5436", "#090e1c"); k.lineWidth = 0.09 * s; k.beginPath(); k.moveTo(sx1, fy - 0.1 * s); k.lineTo(sx0, y); k.stroke();
  for (let i = 0; i < n; i++) { const q = (i + 0.5) / n, tx = lerp(sx1, sx0, q), ty = lerp(fy - 0.1 * s, y, q); k.fillStyle = pc(p, "#9a7a52", "#0e1424"); k.fillRect(tx - 0.28 * s, ty - 0.05 * s, 0.42 * s, 0.07 * s); if (L) { k.strokeStyle = p.ink; k.lineWidth = 1.4; k.strokeRect(tx - 0.28 * s, ty - 0.05 * s, 0.42 * s, 0.07 * s); } }
  k.strokeStyle = pc(p, "#5e4630", "#080c18"); k.lineWidth = 0.05 * s; k.beginPath(); k.moveTo(sx1 + 0.05 * s, fy - 1.0 * s); k.lineTo(sx0 + 0.05 * s, y - 0.9 * s); k.moveTo(sx0 + 0.05 * s, y - 0.9 * s); k.lineTo(sx0 + 0.05 * s, y); k.moveTo(lerp(sx1, sx0, 0.5) + 0.05 * s, lerp(fy - 1.0 * s, y - 0.9 * s, 0.5)); k.lineTo(lerp(sx1, sx0, 0.5) + 0.05 * s, lerp(fy, y, 0.5)); k.stroke();
  // selipar pair on the bottom tread, tempayan jar + tap + hose, firewood under the floor, an old bicycle, a gas tong, a broom
  k.fillStyle = pc(p, "#3a3028", "#05080f"); for (const o of [0, 0.14]) { k.beginPath(); k.ellipse(sx0 + 0.25 * s + o * s, y - 0.01 * s, 0.11 * s, 0.025 * s, 0, 0, TAU); k.fill(); }
  { const jx = x + w * 0.78, jr = 0.32 * s; k.fillStyle = pc(p, "#7a4a30", "#0b1222"); k.beginPath(); k.ellipse(jx, y - jr, jr, jr * 1.05, 0, 0, TAU); k.fill(); k.fillRect(jx - jr * 0.55, y - jr * 2.1, jr * 1.1, jr * 0.2);
    if (L) { k.strokeStyle = p.ink; k.lineWidth = 2; k.beginPath(); k.ellipse(jx, y - jr, jr, jr * 1.05, 0, 0, TAU); k.stroke(); k.strokeStyle = "rgba(236,220,190,0.5)"; k.beginPath(); k.ellipse(jx, y - jr * 1.1, jr * 0.8, jr * 0.3, 0, 0.2, 2.6); k.stroke(); for (let i = 0; i < 5; i++) { k.beginPath(); k.moveTo(jx - jr * 0.6 + i * jr * 0.3, y - jr * 1.6); k.lineTo(jx - jr * 0.5 + i * jr * 0.3, y - jr * 1.45); k.stroke(); } }
    k.strokeStyle = pc(p, "#8a8a80", "#121a2c"); k.lineWidth = 0.05 * s; k.beginPath(); k.moveTo(jx + jr * 0.6, fy); k.lineTo(jx + jr * 0.6, y - jr * 2.3); k.lineTo(jx + jr * 0.2, y - jr * 2.3); k.stroke();
    k.strokeStyle = pc(p, "#4a5a48", "#08101e"); k.lineWidth = 0.035 * s; k.beginPath(); k.moveTo(jx + jr * 0.6, y - jr * 2.0); k.bezierCurveTo(jx + jr * 1.8, y - jr * 1.0, jx + jr * 0.4, y + 2, jx + jr * 2.6, y - 0.02 * s); k.stroke(); }
  for (let i = 0; i < 10; i++) { const lx = x + w * 0.52 + (i % 5) * 0.06 * s, ly = y - 0.12 * s - Math.floor(i / 5) * 0.12 * s; k.fillStyle = pc(p, "#8a6a48", "#0b1222"); k.fillRect(lx, ly, 0.9 * s, 0.11 * s); if (L) { k.strokeStyle = p.ink; k.lineWidth = 1; k.strokeRect(lx, ly, 0.9 * s, 0.11 * s); k.beginPath(); k.arc(lx + 0.9 * s, ly + 0.055 * s, 0.04 * s, 0, TAU); k.stroke(); } }
  { const bx = x + w * 0.2, r = 0.32 * s; k.strokeStyle = pc(p, "#3a3430", "#060a14"); k.lineWidth = 0.035 * s; for (const o of [0, 1.05 * s]) { k.beginPath(); k.arc(bx + o, y - r, r, 0, TAU); k.stroke(); }
    k.beginPath(); k.moveTo(bx, y - r); k.lineTo(bx + 0.45 * s, y - r * 2.3); k.lineTo(bx + 1.05 * s, y - r); k.moveTo(bx + 0.45 * s, y - r * 2.3); k.lineTo(bx + 0.95 * s, y - r * 2.4); k.lineTo(bx + 1.05 * s, y - r); k.moveTo(bx + 0.4 * s, y - r * 2.5); k.lineTo(bx + 0.55 * s, y - r * 2.5); k.moveTo(bx + 0.95 * s, y - r * 2.4); k.lineTo(bx + 0.9 * s, y - r * 2.8); k.lineTo(bx + 1.05 * s, y - r * 2.85); k.stroke(); }
  { const gx = x + w * 0.65; k.fillStyle = pc(p, "#9a3a2a", "#0c1428"); k.beginPath(); k.ellipse(gx, y - 0.32 * s, 0.17 * s, 0.32 * s, 0, 0, TAU); k.fill(); k.fillRect(gx - 0.05 * s, y - 0.72 * s, 0.1 * s, 0.1 * s); if (L) { k.strokeStyle = p.ink; k.lineWidth = 1.5; k.beginPath(); k.ellipse(gx, y - 0.32 * s, 0.17 * s, 0.32 * s, 0, 0, TAU); k.stroke(); } }
  k.strokeStyle = pc(p, "#7a6448", "#0a1020"); k.lineWidth = 0.03 * s; k.beginPath(); k.moveTo(x + w * 0.9, y); k.lineTo(x + w * 0.96, fy + 0.1 * s); k.stroke(); for (let i = 0; i < 9; i++) { k.beginPath(); k.moveTo(x + w * 0.9, y); k.lineTo(x + w * 0.9 - 0.12 * s + i * 0.03 * s, y + 0.02 * s); k.stroke(); }
  k.strokeStyle = pc(p, "#6e5436", "#090e1c"); k.lineWidth = 0.05 * s; k.beginPath(); k.moveTo(x + w * 0.05, fy + 0.55 * s); k.lineTo(x + w * 0.4, fy + 0.55 * s); k.stroke(); // roosting perch (chickens drawn live)
  return { door: [dx + dw / 2, fy - 1.0 * s] as P2, sill: [dx + dw / 2, fy] as P2, win: [wx + ww / 2, wy + wh / 2] as P2, stairs0: [sx0, y] as P2, perch: [x + w * 0.05, fy + 0.55 * s, x + w * 0.4] as number[] };
}
function roostHens(c: C2, p: Pal, x0: number, x1: number, y: number, s: number, t: number) {
  s *= 0.6; for (let i = 0; i < 3; i++) { const x = lerp(x0, x1, 0.2 + i * 0.3), br = 0.02 * s * Math.sin(t * 1.6 + i * 2); c.fillStyle = pc(p, i === 1 ? "#4a2e1c" : "#6a5236", "#0a1020");
    c.beginPath(); c.ellipse(x, y - 0.17 * s - br, 0.2 * s, 0.15 * s + br, 0, 0, TAU); c.fill(); c.beginPath(); c.moveTo(x - 0.15 * s, y - 0.22 * s); c.quadraticCurveTo(x - 0.32 * s, y - 0.42 * s, x - 0.26 * s, y - 0.16 * s); c.fill();
    c.beginPath(); c.arc(x + 0.14 * s, y - 0.28 * s - br, 0.065 * s, 0, TAU); c.fill(); c.fillStyle = pc(p, "#8a2a1a", "#0c1428"); c.beginPath(); c.ellipse(x + 0.14 * s, y - 0.35 * s - br, 0.03 * s, 0.022 * s, 0, 0, TAU); c.fill(); }
}
/** clothesline between two posts (layer coords), cloths swaying with the breeze */
function clothes(c: C2, p: Pal, a: number, b: number, top: number, y0: number, t: number, br: number, still = 1) {
  c.strokeStyle = pc(p, "#6a5a44", "#0a1020"); c.lineWidth = 5; c.beginPath(); c.moveTo(a, y0); c.lineTo(a, top - 6); c.moveTo(b, y0); c.lineTo(b, top - 6); c.stroke();
  c.strokeStyle = pc(p, "#3a342a", "#060a14"); c.lineWidth = 1.4; c.beginPath(); c.moveTo(a, top); c.quadraticCurveTo((a + b) / 2, top + 16, b, top); c.stroke();
  const n = 5, cols = ["#c8a070", "#e0d8c4", "#9a6a5a", "#d8d0b0", "#a8b0b8"], hs = [86, 60, 96, 50, 70];
  for (let i = 0; i < n; i++) { const x0 = a + 16 + i * ((b - a - 30) / n), w = (b - a - 30) / n - 8, h = hs[i], sw = still * (4 + 3 * i) * Math.sin(t * 0.9 + i * 1.3) * br, yy = top + 3 + 14 * Math.sin(((x0 + w / 2 - a) / (b - a)) * Math.PI);
    c.fillStyle = pc(p, cols[i], "#16203a"); c.beginPath(); c.moveTo(x0, yy); c.lineTo(x0 + w, yy); c.lineTo(x0 + w + sw, yy + h); c.lineTo(x0 + sw * 0.8, yy + h + 3 * Math.sin(t + i)); c.closePath(); c.fill();
    if (lit(p)) { c.strokeStyle = p.ink; c.lineWidth = 1.2; c.stroke(); c.lineWidth = 0.8; for (let j = 1; j < 4; j++) { c.beginPath(); c.moveTo(x0 + (j * w) / 4, yy + 2); c.lineTo(x0 + (j * w) / 4 + sw * 0.8, yy + h - 2); c.stroke(); } }
    c.fillStyle = pc(p, "#d8cbb0", "#2a3450"); c.fillRect(x0 + 3, yy - 5, 4, 9); c.fillRect(x0 + w - 7, yy - 5, 4, 9); } // pegs
}
/** cat sitting, head turn -1..1 (+ = toward +x), eye glint */
function cat(c: C2, p: Pal, x: number, y: number, s: number, turn: number, flick: number, t: number) {
  c.fillStyle = pc(p, "#4a3c30", "#04070e");
  c.beginPath(); c.moveTo(x - s * 0.28, y); c.quadraticCurveTo(x - s * 0.35, y - s * 0.55, x - s * 0.05, y - s * 0.75); c.quadraticCurveTo(x + s * 0.15, y - s * 0.7, x + s * 0.18, y - s * 0.45); c.quadraticCurveTo(x + s * 0.2, y - s * 0.1, x + s * 0.12, y); c.closePath(); c.fill();
  const hx = x + s * 0.02 + turn * s * 0.08, hy = y - s * 0.82, br = 0.01 * s * Math.sin(t * 1.7);
  c.beginPath(); c.ellipse(hx, hy + br, s * 0.17, s * 0.15, turn * 0.25, 0, TAU); c.fill();
  for (const e of [-1, 1]) { const ex = hx + e * s * 0.1 + turn * s * 0.04; c.beginPath(); c.moveTo(ex - s * 0.06, hy - s * 0.08); c.lineTo(ex + e * s * 0.02, hy - s * 0.25); c.lineTo(ex + s * 0.06, hy - s * 0.07); c.fill(); }
  c.strokeStyle = c.fillStyle as string; c.lineWidth = s * 0.07; c.lineCap = "round"; c.beginPath(); c.moveTo(x - s * 0.25, y - s * 0.05); c.quadraticCurveTo(x - s * 0.55, y - s * 0.02, x - s * 0.55 + flick * s * 0.1, y - s * 0.25 - flick * s * 0.15); c.stroke();
  const blink = Math.pow(Math.max(0, Math.sin(t * 0.7 + 2)), 40); if (blink < 0.5) { c.fillStyle = pc(p, "rgba(230,220,120,0.95)", "rgba(200,220,140,0.7)"); for (const e of [-1, 1]) { c.beginPath(); c.ellipse(hx + e * s * 0.06 + turn * s * 0.08, hy, s * 0.03, s * 0.022, 0, 0, TAU); c.fill(); } }
}
function kapcai(k: C2, p: Pal, x: number, y: number, s: number) {
  const L = lit(p), r = 0.3 * s;
  k.fillStyle = shade(p, 0.5); k.beginPath(); k.ellipse(x + 0.6 * s, y + 2, 0.95 * s, 0.07 * s, 0, 0, TAU); k.fill();
  for (const wx of [x, x + 1.22 * s]) { k.fillStyle = pc(p, "#1e1a16", "#03050a"); k.beginPath(); k.arc(wx, y - r, r, 0, TAU); k.fill(); k.fillStyle = pc(p, "#c8c0ac", "#1a2238"); k.beginPath(); k.arc(wx, y - r, r * 0.55, 0, TAU); k.fill(); if (L) { k.strokeStyle = p.ink; k.lineWidth = 1; for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; k.beginPath(); k.moveTo(wx, y - r); k.lineTo(wx + Math.cos(a) * r * 0.55, y - r + Math.sin(a) * r * 0.55); k.stroke(); } } }
  k.fillStyle = pc(p, "#8a3a2a", "#0c1428"); k.beginPath(); k.moveTo(x - 0.2 * s, y - 0.62 * s); k.quadraticCurveTo(x + 0.3 * s, y - 0.85 * s, x + 0.7 * s, y - 0.7 * s); k.lineTo(x + 1.0 * s, y - 0.95 * s); k.lineTo(x + 1.12 * s, y - 0.62 * s); k.lineTo(x + 0.8 * s, y - 0.4 * s); k.lineTo(x + 0.2 * s, y - 0.42 * s); k.closePath(); k.fill(); if (L) { k.strokeStyle = p.ink; k.lineWidth = 2; k.stroke(); }
  k.fillStyle = pc(p, "#2a2420", "#04070e"); k.fillRect(x - 0.15 * s, y - 0.78 * s, 0.62 * s, 0.1 * s);
  k.strokeStyle = pc(p, "#2a2420", "#04070e"); k.lineWidth = 0.05 * s; k.beginPath(); k.moveTo(x + 1.22 * s, y - r); k.lineTo(x + 1.02 * s, y - 1.1 * s); k.lineTo(x + 0.85 * s, y - 1.15 * s); k.stroke();
  k.fillStyle = pc(p, "#e8e2d2", "#1e2a44"); k.beginPath(); k.ellipse(x + 0.12 * s, y - 0.92 * s, 0.17 * s, 0.15 * s, 0, Math.PI, TAU); k.lineTo(x + 0.29 * s, y - 0.88 * s); k.lineTo(x - 0.05 * s, y - 0.88 * s); k.fill(); if (L) { k.strokeStyle = p.ink; k.lineWidth = 1.5; k.stroke(); }
}
function rumahFar(k: C2, p: Pal, x: number, y: number, s: number, win: boolean) {
  const w = 7 * s, wall = 2.5 * s, stilt = 1.2 * s, roof = 2.2 * s; k.fillStyle = pc(p, "#4a4438", "#060a14");
  for (let i = 0; i <= 4; i++) k.fillRect(x + (i * w) / 4 - s * 0.08, y - stilt, s * 0.16, stilt);
  k.fillRect(x, y - stilt - wall, w, wall); k.beginPath(); k.moveTo(x - 0.5 * s, y - stilt - wall + 0.1 * s); k.lineTo(x + w / 2, y - stilt - wall - roof); k.lineTo(x + w + 0.5 * s, y - stilt - wall + 0.1 * s); k.closePath(); k.fill();
  if (lit(p)) { k.strokeStyle = "rgba(220,210,186,0.3)"; k.lineWidth = 1; for (let i = 1; i < 12; i++) { const q = i / 12; k.beginPath(); k.moveTo(x - 0.5 * s + q * (w + s), y - stilt - wall + 0.1 * s); k.lineTo(x + w / 2, y - stilt - wall - roof); k.stroke(); } }
  k.fillStyle = win ? LAMP(p, 0.85) : pc(p, "#6e6450", "#0c1426"); k.fillRect(x + w * 0.15, y - stilt - wall * 0.75, w * 0.14, wall * 0.42); k.fillStyle = pc(p, "#6e6450", "#0c1426"); k.fillRect(x + w * 0.7, y - stilt - wall * 0.75, w * 0.14, wall * 0.42);
  k.strokeStyle = pc(p, "#3a342a", "#060a14"); k.lineWidth = 2; k.beginPath(); k.moveTo(x + w * 0.62, y - stilt - wall - roof * 0.6); k.lineTo(x + w * 0.62, y - stilt - wall - roof * 1.4); k.moveTo(x + w * 0.52, y - stilt - wall - roof * 1.25); k.lineTo(x + w * 0.72, y - stilt - wall - roof * 1.25); k.stroke();
}
function surau(k: C2, p: Pal, x: number, y: number, s: number) {
  k.fillStyle = pc(p, "#4a4438", "#060a14"); k.fillRect(x - 2.2 * s, y - 2.4 * s, 4.4 * s, 2.4 * s); k.beginPath(); k.ellipse(x, y - 2.4 * s, 1.6 * s, 1.8 * s, 0, Math.PI, TAU); k.fill();
  k.fillRect(x - 0.06 * s, y - 4.8 * s, 0.12 * s, 0.7 * s); k.fillStyle = pc(p, "#a49c88", "#152040"); k.beginPath(); k.arc(x + 0.1 * s, y - 5.05 * s, 0.2 * s, 0, TAU); k.fill(); k.fillStyle = pc(p, "#4a4438", "#060a14"); k.beginPath(); k.arc(x, y - 5.0 * s, 0.22 * s, 0, TAU); k.fill(); k.fillStyle = pc(p, "#a49c88", "#152040"); k.beginPath(); k.arc(x + 0.08 * s, y - 5.06 * s, 0.2 * s, 0, TAU); k.fill();
  k.fillStyle = pc(p, "#4a4438", "#060a14"); k.fillRect(x + 3 * s, y - 5.2 * s, 0.56 * s, 5.2 * s); k.beginPath(); k.ellipse(x + 3.28 * s, y - 5.25 * s, 0.36 * s, 0.52 * s, 0, Math.PI, TAU); k.fill();
  k.fillStyle = LAMP(p, 0.7); for (let i = 0; i < 4; i++) { k.beginPath(); k.moveTo(x - 1.8 * s + i * 1.0 * s, y - 0.4 * s); k.lineTo(x - 1.8 * s + i * 1.0 * s, y - 1.5 * s); k.arc(x - 1.5 * s + i * 1.0 * s, y - 1.5 * s, 0.3 * s, Math.PI, TAU); k.lineTo(x - 1.2 * s + i * 1.0 * s, y - 0.4 * s); k.closePath(); k.fill(); } // arched windows lit
}

/** calm near ground below the captions (depth ≈ 1.6): laterite path, puddle, fallen leaves, roots, grass tufts, a bucket + sandals (opt) */
function nearGround(k: C2, p: Pal, x0: number, x1: number, y0: number, seed: number, props: boolean) {
  const g = k.createLinearGradient(0, y0, 0, y0 + 700); g.addColorStop(0, pc(p, "rgba(110,96,70,0)", "rgba(10,16,30,0)")); g.addColorStop(0.15, pc(p, "#6e6046", "#090e1c")); g.addColorStop(1, pc(p, "#54462f", "#05080f")); k.fillStyle = g; k.fillRect(x0, y0, x1 - x0, 760);
  k.fillStyle = pc(p, "#8a6448", "#0e1424"); k.beginPath(); k.moveTo(x0, y0 + 300); k.quadraticCurveTo((x0 + x1) / 2, y0 + 200, x1, y0 + 260); k.lineTo(x1, y0 + 380); k.quadraticCurveTo((x0 + x1) / 2, y0 + 330, x0, y0 + 440); k.closePath(); k.fill(); // laterite path
  if (lit(p)) for (let i = 0; i < (x1 - x0) / 3; i++) { const x = x0 + hash(i * 1.7 + seed) * (x1 - x0), y = y0 + 220 + hash(i * 2.9 + seed) * 200; k.fillStyle = hash(i * 5) > 0.5 ? "rgba(60,30,14,0.45)" : "rgba(230,210,180,0.35)"; k.fillRect(x, y, 2.5, 2); }
  k.strokeStyle = pc(p, "#4a3a28", "#060a14"); k.lineCap = "round"; for (let i = 0; i < 5; i++) { const x = x0 + hash(i * 9.1 + seed) * (x1 - x0), y = y0 + 120 + hash(i * 3.3) * 400; k.lineWidth = 10 - i; k.beginPath(); k.moveTo(x, y); k.bezierCurveTo(x + 80, y - 20, x + 140, y + 30, x + 260, y + 10); k.stroke(); } // roots
  for (let i = 0; i < (x1 - x0) / 5; i++) { const x = x0 + hash(i * 7.3 + seed) * (x1 - x0), y = y0 + 60 + hash(i * 5.9 + seed) * 640; k.save(); k.translate(x, y); k.rotate(hash(i) * TAU); k.scale(1, 0.4); k.fillStyle = pc(p, hash(i * 2) > 0.5 ? "#7e6544" : "#8e7a50", "#0a101e"); k.beginPath(); k.ellipse(0, 0, 14 + 12 * hash(i * 3), 6, 0, 0, TAU); k.fill(); if (lit(p) && hash(i * 4) > 0.6) { k.strokeStyle = p.ink; k.lineWidth = 1; k.beginPath(); k.moveTo(-12, 0); k.lineTo(12, 0); k.stroke(); } k.restore(); }
  for (let i = 0; i < (x1 - x0) / 40; i++) tussock(k, x0 + hash(i * 3.1 + seed) * (x1 - x0), y0 + 100 + hash(i * 4.7 + seed) * 600, 40 + 40 * hash(i), 8, (hash(i * 2) - 0.5) * 0.3, seed + i * 3, pc(p, "#5e5a38", "#070d1a"), 3);
  { const px = x0 + (x1 - x0) * 0.62, py = y0 + 330; k.fillStyle = pc(p, "#9c9a8e", "#16203a"); k.beginPath(); k.ellipse(px, py, 120, 20, 0, 0, TAU); k.fill(); if (lit(p)) { k.strokeStyle = p.ink; k.lineWidth = 2; k.stroke(); } } // puddle (glint live)
  if (props) { const bx = x0 + (x1 - x0) * 0.82, by = y0 + 220; k.fillStyle = pc(p, "#6a7a86", "#0e1830"); k.beginPath(); k.moveTo(bx - 34, by - 70); k.lineTo(bx + 34, by - 70); k.lineTo(bx + 26, by); k.lineTo(bx - 26, by); k.closePath(); k.fill(); if (lit(p)) { k.strokeStyle = p.ink; k.lineWidth = 2; k.stroke(); k.beginPath(); k.ellipse(bx, by - 70, 34, 7, 0, 0, TAU); k.stroke(); } k.strokeStyle = pc(p, "#3a3a3a", "#060a14"); k.lineWidth = 3; k.beginPath(); k.arc(bx, by - 70, 30, Math.PI, TAU); k.stroke(); // bucket
    k.fillStyle = pc(p, "#3a3028", "#05080f"); for (const o of [0, 44]) { k.beginPath(); k.ellipse(bx - 150 + o, by + 10 + o * 0.2, 30, 8, 0.1, 0, TAU); k.fill(); } } // sandals
}
const puddleGlint = (c: C2, p: Pal, x: number, y: number, t: number) => { const tw = 0.6 + 0.4 * Math.sin(t * 1.2); c.fillStyle = pc(p, `rgba(255,248,226,${0.45 * tw})`, `rgba(190,210,250,${0.35 * tw})`); c.beginPath(); c.ellipse(x + 3 * Math.sin(t * 0.7), y, 26, 5, 0, 0, TAU); c.fill(); };

// ================================================================== 1 HOOK (night, behind the stilt house: the teen at the edge of the bushes, the terap beyond)
const HOOK_SEJAM = CUE("hookSejam");
const HK = { teenX: 600, feet: 1092, treeX: 380, treeY: 846, treeH: 770, houseX: 760, houseY: 1004, hs: 250, hw: 620 };
const thicketTop = (x: number) => 890 - 250 * clamp((Math.abs(x - 380) - 150) / 280) + 170 * clamp((x - 640) / 160);
function hookBack(k: C2, p: Pal) {
  moonSky(k, p, -200, -200, 1480, 1100, 860, 300, 40, 3);
  treeline(k, p, -200, 1300, 800, 120, 7, pc(p, "#57513f", "#0a1222"));
  // misty river below the far bank: pale band, dark reeds on the near bank
  k.fillStyle = pc(p, "#b8b29c", "#1a2640"); k.fillRect(-200, 800, 1480, 52); k.fillStyle = pc(p, "#8e8672", "#0c1424"); k.fillRect(-200, 846, 1480, 40);
  for (let i = 0; i < 80; i++) tussock(k, -180 + i * 19, 852, 26 + 20 * hash(i), 5, 0.1, 400 + i, pc(p, "#5a5440", "#08101e"), 1.6);
}
function hookGround(k: C2, p: Pal) {
  const g = k.createLinearGradient(0, 960, 0, 2000); g.addColorStop(0, pc(p, "#8c8068", "#0c1424")); g.addColorStop(1, pc(p, "#6a5c44", "#070b16")); k.fillStyle = g; k.fillRect(-200, 960, 1480, 1080);
  // worn dirt path from the stairs to the bushes, footprints, a slipper, litter, a rubber ball, a tin
  k.fillStyle = pc(p, "#a8987a", "#111a2e"); k.beginPath(); k.moveTo(960, 1010); k.quadraticCurveTo(700, 1060, 420, 1000); k.lineTo(380, 1020); k.quadraticCurveTo(700, 1130, 1000, 1060); k.closePath(); k.fill();
  for (let i = 0; i < 300; i++) tussock(k, -180 + hash(i * 3.3) * 1460, 1000 + Math.pow(hash(i * 5.1), 0.7) * 900, 14 + 30 * hash(i * 7), 5, (hash(i * 9) - 0.5) * 0.3, 700 + i, pc(p, i % 2 ? "#7a7448" : "#6a6640", "#0a1222"), 1.8);
  for (let i = 0; i < 160; i++) { const x = -190 + hash(i * 7.3) * 1460, y = 1010 + hash(i * 5.9) * 900; k.save(); k.translate(x, y); k.rotate(hash(i) * TAU); k.scale(1, 0.4); k.fillStyle = pc(p, hash(i * 2) > 0.5 ? "#8e7550" : "#a08a5a", "#0b1120"); k.beginPath(); k.ellipse(0, 0, 10 + 8 * hash(i * 3), 4, 0, 0, TAU); k.fill(); k.restore(); }
  for (let i = 0; i < 6; i++) { const x = 940 - i * 70, y = 1040 + 14 * Math.sin(i); k.fillStyle = shade(p, 0.35); k.beginPath(); k.ellipse(x, y + (i % 2) * 10, 14, 5, 0, 0, TAU); k.fill(); }
  k.fillStyle = pc(p, "#d8d0bc", "#1c2844"); k.beginPath(); k.arc(180, 1230, 18, 0, TAU); k.fill(); if (lit(p)) { k.strokeStyle = p.ink; k.lineWidth = 1.4; k.stroke(); k.beginPath(); k.moveTo(166, 1222); k.quadraticCurveTo(180, 1236, 194, 1222); k.stroke(); }
  k.fillStyle = pc(p, "#9a9a92", "#141c30"); k.save(); k.translate(1010, 1260); k.rotate(0.3); k.fillRect(-16, -10, 32, 20); if (lit(p)) { k.strokeStyle = p.ink; k.lineWidth = 1.4; k.strokeRect(-16, -10, 32, 20); } k.restore();
  // longkang (drain) along the right with dark water
  k.fillStyle = pc(p, "#c4bcaa", "#18223a"); k.fillRect(-200, 1500, 1480, 8); k.fillStyle = pc(p, "#4a4a42", "#03060c"); k.fillRect(-200, 1508, 1480, 24); k.fillStyle = pc(p, "#c4bcaa", "#18223a"); k.fillRect(-200, 1532, 1480, 8);
}
const DUMMY = { mode: "dark" } as Pal, dummyCtx = () => document.createElement("canvas").getContext("2d")!;
const HKP = houseBack(dummyCtx(), DUMMY, HK.houseX, HK.houseY, HK.hs, HK.hw);
function hookShot(): Shot {
  return {
    name: "hook", a: HA, b: HB, dust: 0.3,
    draw: (c, p, u, t, L) => {
      const br = breeze(t), cr = cricketsOn(t), ms = mist(t);
      L(0.6); cached(c, p, "h5_hook_back", -200, -200, 1480, 1100, 0.55, (k) => hookBack(k, p));
      for (let i = 0; i < 2; i++) { const q = (t * 0.06 + i * 0.5) % 1; flyer(c, 620 + q * 520, 230 + 60 * Math.sin(q * 5 + i) + i * 70, 15 - i * 4, 0.5 + 0.5 * Math.sin(t * 8 + i * 2), pc(p, "#2a2018", "#03050a")); }
      for (let i = 0; i < 12; i++) { const x = -150 + i * 120 + ((t * 10 + i * 40) % 120), tw = 0.5 + 0.5 * Math.sin(t * 1.3 + i * 2.1); c.fillStyle = pc(p, `rgba(255,252,236,${0.3 + 0.5 * tw})`, `rgba(160,185,240,${0.2 + 0.35 * tw})`); c.fillRect(x, 818 + (i % 3) * 9, 20 + 18 * tw, 2); }
      { const x = 860 + 6 * Math.sin(t * 0.5); c.fillStyle = pc(p, "rgba(255,252,236,0.55)", "rgba(190,210,250,0.4)"); for (let j = 0; j < 4; j++) c.fillRect(x - 30 + j * 6, 806 + j * 11, 60 - j * 12, 3); } // moon path on the river
      fogBand(c, p, 830, 70, (lit(p) ? 0.5 : 0.6) * ms / 0.3, t, 2);
      L(0.8); terap(c, p, HK.treeX, HK.treeY, HK.treeH, pc(p, "#241a12", "#04070f"), { t, seed: 1, sway: 0.7 * br });
      { const q = clamp((t - 0.4) / 4.2); flyer(c, lerp(600, 180, q), 470 - 50 * Math.sin(q * 3), 9, 0.5 + 0.4 * Math.sin(t * 4), pc(p, "#3a3228", "#060a14"), false); } // night bird
      { const ox = HK.treeX - 0.16 * HK.treeH, oy = HK.treeY - 0.57 * HK.treeH, hd = settle(t, HOOK_SEJAM - 0.6, HOOK_SEJAM + 0.8, 0, 1, 0.05); // owl on the low limb turns its head toward the boy
        c.fillStyle = pc(p, "#241a12", "#04070f"); c.beginPath(); c.ellipse(ox, oy - 10, 8, 13, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(ox + 2 * hd, oy - 25, 7.5, 6.5, 0, 0, TAU); c.fill();
        if (Math.pow(Math.max(0, Math.sin(t * 0.9 + 1)), 30) < 0.5) { c.fillStyle = pc(p, "rgba(255,240,200,0.95)", "rgba(200,220,255,0.6)"); c.fillRect(ox - 4 + 3 * hd, oy - 27, 3, 2); c.fillRect(ox + 1 + 3 * hd, oy - 27, 3, 2); } }
      fogBand(c, p, 900, 90, (lit(p) ? 0.35 : 0.42) * ms / 0.3, t * 0.6, 4, -200, 900);
      L(0.9); cached(c, p, "h5_hook_thicket", -200, 560, 1480, 560, 0.7, (k) => thicket(k, p, -200, 1280, 1060, thicketTop, 21, pc(p, "#3a3424", "#050a16")));
      fireflies(c, t, 9, 0, 900, 700, 980, 5, 0.4 + 0.6 * cr);
      L(1); cached(c, p, "h5_hook_gnd", -200, 960, 1480, 1080, 0.6, (k) => hookGround(k, p));
      cached(c, p, "h5_hook_house", 560, -200, 720, 1240, 0.8, (k) => { houseBack(k, p, HK.houseX, HK.houseY, HK.hs, HK.hw); });
      { const H0 = HKP; // live: moths at the door light, a cicak on the wall stalking one, curtain, hens roosting, the cat on the stairs
        for (let m = 0; m < 4; m++) { const a = t * (1 + 0.3 * m) + m * 2.1; moth(c, p, H0.door[0] + Math.cos(a) * 50 + m * 8, H0.door[1] - 160 + Math.sin(a * 1.3) * 40 + m * 20, 5, 0.5 + 0.5 * Math.sin(t * 20 + m), Math.sin(a) * 0.5); }
        cicak(c, p, H0.door[0] - 120 + 10 * Math.sin(t * 0.3), H0.door[1] - 120, 26, -1.3, t);
        c.fillStyle = pc(p, "#d8b8a0", "#2a2030"); { const X = H0.win[0] - 0.45 * HK.hs, Y = H0.win[1] - 0.5 * HK.hs, sw = 4 * Math.sin(t * 0.8) * br; c.beginPath(); c.moveTo(X, Y); c.lineTo(X + 0.35 * HK.hs, Y); c.quadraticCurveTo(X + 0.25 * HK.hs + sw, Y + 0.5 * HK.hs, X + 0.3 * HK.hs + sw * 1.5, Y + HK.hs); c.lineTo(X, Y + HK.hs); c.closePath(); c.fill(); }
        roostHens(c, p, H0.perch[0], H0.perch[2], H0.perch[1], HK.hs, t);
        cat(c, p, H0.stairs0[0] + 0.55 * HK.hs, H0.stairs0[1] - 0.18 * HK.hs, 0.42 * HK.hs, -0.4 - 0.3 * settle(t, HOOK_SEJAM, HOOK_SEJAM + 1, 0, 1), Math.pow(Math.max(0, Math.sin(t * 1.3)), 6), t); }
      // frog by the drain, its throat pulsing with the crickets; a beetle crossing the path
      frog(c, p, 300, 1500, 30, cr * Math.pow(Math.max(0, Math.sin(t * 7.5)), 2), 1);
      { const bx = 560 + 14 * (t - HA); c.fillStyle = pc(p, "#1a120c", "#03050a"); c.beginPath(); c.ellipse(bx, 1160, 7, 5, 0, 0, TAU); c.fill(); }
      // THE TEEN: back to the house, facing the bushes; at "sejam" the head slowly tilts, as if drowsy
      { const tilt = settle(t, HOOK_SEJAM, HOOK_SEJAM + 1.6, 0, 1, 0.04), pose = { dir: -1 as const, head: 0.04 + 0.36 * tilt, lean: 0.03 + 0.05 * tilt, idle: { t, seed: 2, amount: 0.6 - 0.35 * tilt } };
        c.fillStyle = shade(p, 0.45); c.beginPath(); c.ellipse(HK.teenX + 30, HK.feet + 4, 0.16 * TEEN, 0.02 * TEEN, 0, 0, TAU); c.fill();
        c.save(); c.globalAlpha = lit(p) ? 0.75 : 0.5; remaja(c, p, HK.teenX + 3.5, HK.feet - 2, TEEN, pc(p, "#f4dca8", "#a88a5a"), pose, { t, seed: 2 }); c.restore(); // warm rim from the kitchen door behind him
        remaja(c, p, HK.teenX, HK.feet, TEEN, p.fig, pose, { t, seed: 2 }); }
      L(1.6); cached(c, p, "h5_hook_near", -300, 1150, 1680, 900, 0.5, (k) => nearGround(k, p, -300, 1380, 1150, 61, true)); puddleGlint(c, p, -300 + 1680 * 0.62, 1480, t);
      L(1); fogBand(c, p, 1120, 90, (lit(p) ? 0.12 : 0.18), t * 0.5, 8);
      fg(c, p, L, () => { tussock(c, -20, 1960, 320, 16, 0.1 * Math.sin(t * 0.7) * br, 900, p.fig, 7); tussock(c, 1110, 1980, 280, 14, 0.12 * Math.sin(t * 0.8 + 1) * br, 910, p.fig, 7);
        const sw = 10 * Math.sin(t * 0.6) * br; c.lineWidth = 6; c.lineCap = "round"; c.beginPath(); c.moveTo(-60, 60); c.quadraticCurveTo(80, 70 + sw * 0.4, 170 + sw, 150); c.stroke(); for (let i = 1; i < 16; i++) { const q = i / 16, bx = lerp(-55, 168 + sw, q), by = lerp(62, 148, q * q); c.lineWidth = 3.5; c.beginPath(); c.moveTo(bx, by); c.quadraticCurveTo(bx + 8, by + 40, bx + 16 + sw * 0.2, by + 80 * (1 - q * 0.4)); c.stroke(); } }, 7);
    },
    lights: (u, t) => {
      const tilt = settle(t, HOOK_SEJAM, HOOK_SEJAM + 1.6, 0, 1, 0.04);
      return [
        { k: "spot", x: 860, y: 300, r: 260, i: 0.55, col: MOON }, { k: "spot", x: 600, y: 650, r: 1100, i: 0.1, col: MOON },
        { k: "spot", x: HK.treeX + 60, y: HK.treeY - 150, r: 420, i: 0.3, col: MOON }, { k: "spot", x: 700, y: 840, r: 500, i: 0.2, col: MOON },
        { k: "cone", ox: HKP.door[0], oy: HKP.door[1] - 60, tx: HK.teenX + 60, ty: HK.feet - 40, w: 280, r: 360, i: 0.45 * flick(t * 0.2), col: WARM, beam: 0.25 },
        { k: "spot", x: HKP.door[0], y: HKP.door[1], r: 300, i: 0.5, col: WARM }, { k: "spot", x: HKP.win[0], y: HKP.win[1], r: 240, i: 0.35, col: WARM },
        { k: "spot", x: HK.teenX + 40, y: HK.feet - 0.6 * TEEN, r: 420, i: 0.18 - 0.04 * tilt, col: MOON },
        { k: "spot", x: 500, y: 1500, r: 600, i: 0.1, col: MOON },
      ];
    },
    amb: () => 0.07,
    cam: (u, t) => ({ z: move(t, HA, HB, 1.06, 1.1), cx: move(t, HA, HB, 560, 600), cy: move(t, HA, HB, 940, 930), rot: 0 }),
  };
}

// ================================================================== 2 TITLE (dim kampung establishing at night, almost still)
function titleBg(k: C2, p: Pal) {
  moonSky(k, p, -200, -200, 1480, 1500, 820, 380, 28, 11);
  treeline(k, p, -200, 1300, 1180, 160, 13, pc(p, "#5e584a", "#08101e"));
  for (let i = 0; i < 9; i++) sawit(k, p, 760 + i * 60 + 20 * hash(i), 1215, 150 + 40 * hash(i * 3), pc(p, "#4e4a3c", "#060c1a"), { t: 0, seed: 600 + i, sway: 0, fruit: true }); // oil-palm edge
  terap(k, p, 150, 1215, 300, pc(p, "#3e382c", "#050a16"), { t: 0, seed: 1, sway: 0 }); // the big terap crown rising over the bushes by the river
  surau(k, p, 560, 1250, 22);
  k.fillStyle = pc(p, "#5a5244", "#070c18"); k.fillRect(-200, 1250, 1480, 900);
  rumahFar(k, p, -60, 1262, 40, false); rumahFar(k, p, 300, 1286, 46, true); rumahFar(k, p, 820, 1270, 38, true);
  // river with a pale bank line
  k.fillStyle = pc(p, "#9a9480", "#121c34"); k.fillRect(-200, 1390, 1480, 70); k.fillStyle = pc(p, "#4a4436", "#060a14"); k.fillRect(-200, 1460, 1480, 700);
  for (let i = 0; i < 60; i++) tussock(k, -180 + i * 25, 1394, 26 + 18 * hash(i), 5, 0.1, 50 + i, pc(p, "#4a4436", "#060a14"), 1.6);
  k.fillStyle = pc(p, "#2e2a24", "#04070e"); for (const px of [200, 900]) { k.fillRect(px - 4, 860, 8, 420); k.fillRect(px - 34, 880, 68, 6); }
  k.strokeStyle = pc(p, "#2e2a24", "#04070e"); k.lineWidth = 2; for (const dy of [0, 16]) { k.beginPath(); k.moveTo(-200, 900 + dy); k.quadraticCurveTo(0, 930 + dy, 200, 883 + dy); k.quadraticCurveTo(550, 940 + dy, 900, 883 + dy); k.quadraticCurveTo(1100, 920 + dy, 1280, 900 + dy); k.stroke(); }
  k.fillStyle = pc(p, "#d8d0b8", "#1a2238"); k.beginPath(); k.ellipse(170, 1000, 14, 5, 0, 0, TAU); k.fill(); k.strokeStyle = pc(p, "#2e2a24", "#04070e"); k.lineWidth = 4; k.beginPath(); k.moveTo(200, 1010); k.quadraticCurveTo(190, 990, 170, 998); k.stroke(); // street lamp
}
function titleShot(): Shot {
  return {
    name: "title", a: TA, b: TB, dust: 0.2,
    draw: (c, p, u, t, L) => {
      const br = breeze(t);
      L(0.6); cached(c, p, "h5_title_bg", -200, -200, 1480, 2320, 0.5, (k) => titleBg(k, p));
      flyer(c, 300 + 60 * (t - TA), 700 - 40 * Math.sin(t * 0.8), 12, 0.5 + 0.5 * Math.sin(t * 9), pc(p, "#2a2018", "#03050a"));
      for (let i = 0; i < 5; i++) { const q = (i + 0.5) / 5, x = 200 + q * 700, y = 883 + 57 * 4 * q * (1 - q) * 0.75 - 6; c.fillStyle = pc(p, "#2e2a24", "#04070e"); c.beginPath(); c.ellipse(x + 1.5 * Math.sin(t * 0.4 + i), y, 4, 6, 0, 0, TAU); c.fill(); c.beginPath(); c.arc(x + 2, y - 7, 3, 0, TAU); c.fill(); } // birds asleep on the wire
      for (let k2 = 0; k2 < 16; k2++) { const q = k2 / 16, a = 0.2 * (1 - q); c.fillStyle = pc(p, `rgba(230,222,200,${a})`, `rgba(110,124,160,${a})`); c.beginPath(); c.arc(470 + 4 * Math.sin(t * 0.6 + k2 * 0.7) + q * 30, 1150 - q * 240, 6 + q * 20, 0, TAU); c.fill(); } // kitchen smoke
      for (let i = 0; i < 16; i++) { const x = -150 + i * 95 + ((t * 8 + i * 30) % 95), tw = 0.5 + 0.5 * Math.sin(t * 1.2 + i * 2.1); c.fillStyle = pc(p, `rgba(255,252,236,${0.3 + 0.5 * tw})`, `rgba(160,185,240,${0.2 + 0.35 * tw})`); c.fillRect(x, 1405 + (i % 4) * 12, 18 + 16 * tw, 2); }
      coconut(c, p, 60, 1300, 520, 0.1, t, br, 3, pc(p, "#3c362c", "#050912")); coconut(c, p, 1010, 1290, 600, -0.12, t, br, 5, pc(p, "#3c362c", "#050912"));
      banana(c, p, 420, 1300, 180, t, br, 4);
      fireflies(c, t, 8, 100, 1000, 1200, 1380, 9, 0.8);
      fogBand(c, p, 1300, 140, (lit(p) ? 0.35 : 0.4), t * 2, 7);
      fg(c, p, L, () => { tussock(c, 1100, 1960, 360, 14, 0.06 * Math.sin(t), 400, p.fig, 8); tussock(c, -30, 1980, 300, 12, 0.05 * Math.sin(t + 1), 410, p.fig, 8); }, 8);
    },
    lights: () => [{ k: "spot", x: 820, y: 380, r: 600, i: 0.25, col: MOON }, { k: "spot", x: 560, y: 1200, r: 900, i: 0.16, col: MOON }, { k: "spot", x: 420, y: 1220, r: 160, i: 0.4, col: WARM }, { k: "spot", x: 175, y: 1010, r: 200, i: 0.35, col: WARM }],
    amb: () => 0.1,
    cam: (u, t) => ({ z: move(t, TA, TB, 1.06, 1.09), cx: 540, cy: 1000, rot: 0 }),
  };
}

// ================================================================== 3 SEMAK (he walks from the back stairs into the bush) + 4 GONE (same framing, empty, silent)
const KECIL = CUE("kecil"), WEND = TL.walks[0][1];
const SFEET = 1092, SPX = SIZE.wide / 1.65; // px per metre at his plane
const STR = 0.62, KST = (0.345 * STR * TEEN) / Math.PI;
const sPh = (t: number) => (walkPhase(Math.min(t, WEND - 1e-3)) ?? 0) + Math.PI / 2;
const SHX = 700, SHW = 900, X0 = SHX + 0.42 * SHW - 1.2 * SPX - 10;
const herX = (t: number) => X0 - KST * (sPh(t) - sPh(SA));
const BE = herX(KECIL) + 40; // bush front edge (his plane)
const camS = (t: number) => { const tt = Math.min(t, KECIL); return herX(tt) - move(tt, SA, KECIL, 520, 470) - 40 * move(t, KECIL, SB, 0, 1); };
const CAMS_END = camS(SB);
const FS = { sky: 0.03, far: 0.15, yard: 0.55, main: 1, near: 1.3 };
const SY = { far: 830, yard: 1000 };
const bushTop = (x: number) => { const e = Math.pow(clamp((BE - x) / 340), 0.55); return SFEET + 20 - (120 + 640 * e) + 70 * Math.sin(x * 0.011 + 1) * e + 50 * Math.sin(x * 0.027) * e; };
function sBack(k: C2, p: Pal) { moonSky(k, p, -200, -200, 1480, 1300, 900, 260, 30, 17); }
function sFar(k: C2, p: Pal) {
  treeline(k, p, -500, 1500, SY.far, 150, 23, pc(p, "#56503e", "#09111f"));
  terap(k, p, -120, SY.far + 4, 420, pc(p, "#3c3628", "#060c18"), { t: 0, seed: 1, sway: 0 }); // the terap looming over the bush line, 40 m off
  rumahFar(k, p, 900, SY.far + 10, 34, true);
  k.fillStyle = pc(p, "#7a7262", "#0b1424"); k.fillRect(-500, SY.far, 2000, 300);
}
function sYard(k: C2, p: Pal) {
  const y = SY.yard, s = SPX * 0.55;
  k.fillStyle = pc(p, "#8a7e62", "#0d1526"); k.fillRect(-900, y - 30, 2600, 400);
  for (let i = 0; i < 160; i++) tussock(k, -880 + hash(i * 3.3) * 2560, y - 20 + hash(i * 5.1) * 120, 16 + 14 * hash(i * 7), 5, 0.1, 300 + i, pc(p, "#6e6a44", "#0b1424"), 1.5);
  kapcai(k, p, 1150, y + 30, 0.95 * s);
  { const x = 1450; k.fillStyle = pc(p, "#5a7a8a", "#0e1830"); k.fillRect(x, y - 0.95 * s, 0.6 * s, 0.95 * s); if (lit(p)) { k.strokeStyle = p.ink; k.lineWidth = 1.5; k.strokeRect(x, y - 0.95 * s, 0.6 * s, 0.95 * s); k.beginPath(); k.moveTo(x, y - 0.65 * s); k.lineTo(x + 0.6 * s, y - 0.65 * s); k.stroke(); } } // blue drum
  k.fillStyle = pc(p, "#4a4234", "#070b16"); k.fillRect(-640, y - 7.5 * s, 0.22 * s, 7.5 * s); k.fillRect(-1.0 * s - 640, y - 6.6 * s, 2.0 * s, 0.12 * s); // TNB pole
  k.strokeStyle = pc(p, "#4a4234", "#070b16"); k.lineWidth = 0.09 * s; k.beginPath(); k.moveTo(-640, y - 6.2 * s); k.quadraticCurveTo(-640 + 0.8 * s, y - 7.0 * s, -640 + 1.5 * s, y - 6.6 * s); k.stroke(); k.fillStyle = pc(p, "#e8dcc0", "#3a4060"); k.beginPath(); k.ellipse(-640 + 1.5 * s, y - 6.55 * s, 0.3 * s, 0.09 * s, 0, 0, TAU); k.fill();
  k.strokeStyle = pc(p, "#2e2a24", "#04070e"); k.lineWidth = 2; for (const d of [0, 14]) { k.beginPath(); k.moveTo(-900, y - 6.4 * s + d); k.quadraticCurveTo(-770, y - 6.0 * s + d, -640, y - 6.5 * s + d); k.quadraticCurveTo(200, y - 5.6 * s + d, 1700, y - 6.8 * s + d); k.stroke(); }
}
function sMainBack(k: C2, p: Pal) {
  const g = k.createLinearGradient(0, 1000, 0, 2000); g.addColorStop(0, pc(p, "#8c8068", "#0c1424")); g.addColorStop(1, pc(p, "#6a5c44", "#070b16")); k.fillStyle = g; k.fillRect(-1500, 1040, 3400, 1000);
  k.fillStyle = pc(p, "#a8987a", "#111a2e"); k.beginPath(); k.moveTo(820, 1060); k.quadraticCurveTo(200, 1120, -700, 1075); k.lineTo(-700, 1120); k.quadraticCurveTo(200, 1150, 860, 1110); k.closePath(); k.fill(); // worn path to the bush
  for (let i = 0; i < 420; i++) tussock(k, -1480 + hash(i * 3.3) * 3360, 1050 + Math.pow(hash(i * 5.1), 0.7) * 900, 16 + 30 * hash(i * 7), 5, (hash(i * 9) - 0.5) * 0.3, 1700 + i, pc(p, i % 2 ? "#7a7448" : "#6a6640", "#0a1222"), 1.8);
  for (let i = 0; i < 220; i++) { const x = -1490 + hash(i * 7.3) * 3380, y = 1060 + hash(i * 5.9) * 900; k.save(); k.translate(x, y); k.rotate(hash(i) * TAU); k.scale(1, 0.4); k.fillStyle = pc(p, hash(i * 2) > 0.5 ? "#8e7550" : "#a08a5a", "#0b1120"); k.beginPath(); k.ellipse(0, 0, 10 + 8 * hash(i * 3), 4, 0, 0, TAU); k.fill(); k.restore(); }
  // longkang across the foreground + a plank bridge, a coconut husk, a basin
  k.fillStyle = pc(p, "#c4bcaa", "#18223a"); k.fillRect(-1500, 1560, 3400, 8); k.fillStyle = pc(p, "#4a4a42", "#03060c"); k.fillRect(-1500, 1568, 3400, 26); k.fillStyle = pc(p, "#c4bcaa", "#18223a"); k.fillRect(-1500, 1594, 3400, 8);
  k.fillStyle = pc(p, "#9a7a52", "#0e1424"); k.fillRect(300, 1556, 140, 50); if (lit(p)) { k.strokeStyle = p.ink; k.lineWidth = 1.5; k.strokeRect(300, 1556, 140, 50); }
  k.fillStyle = pc(p, "#8a6a40", "#0b1222"); k.beginPath(); k.ellipse(-300, 1250, 34, 26, 0.3, 0, TAU); k.fill();
  k.fillStyle = pc(p, "#7c8e9a", "#0e1830"); k.beginPath(); k.ellipse(1230, 1120, 60, 16, 0, 0, TAU); k.fill(); if (lit(p)) { k.strokeStyle = p.ink; k.lineWidth = 1.5; k.stroke(); }
  houseBack(k, p, SHX, SFEET, SPX, SHW);
  // banana clump at the bush corner (static trunk; leaves live)
}
const SH = houseBack(dummyCtx(), DUMMY, SHX, SFEET, SPX, SHW);
function sBush(k: C2, p: Pal) {
  const col = pc(p, "#332e20", "#040914"), fx = BE - 160;
  k.fillStyle = pc(p, "#6a5a44", "#0a1020"); k.fillRect(fx - 9, bushTop(fx) - 60, 18, SFEET - bushTop(fx) + 80); // old fence post
  k.strokeStyle = pc(p, "#4a4434", "#0a1020"); k.lineWidth = 3; k.beginPath(); k.moveTo(fx + 9, bushTop(fx) - 40); k.lineTo(BE + 50, SFEET - 170); k.moveTo(fx + 9, bushTop(fx) + 40); k.lineTo(BE + 50, SFEET - 60); k.stroke(); // sagging wire
  thicket(k, p, -1500, BE, SFEET + 26, bushTop, 31, col);
  k.fillStyle = col; for (let i = 0; i < 16; i++) { const yy = bushTop(fx) - 50 + i * 12, s2 = i % 2 ? 1 : -1; k.beginPath(); k.ellipse(fx + s2 * 12, yy, 10, 5, s2 * 0.6, 0, TAU); k.fill(); } // creeper over the post
  banana(k, p, BE - 420, SFEET + 10, 360, 0, 0, 8);
}
function semakSet(c: C2, p: Pal, t: number, L: (d: number) => void, camX: number, who: boolean) {
  const br = breeze(t), cr = cricketsOn(t), lay = (d: number, f: number) => { L(d); c.translate(-camX * f, 0); };
  lay(0.5, FS.sky); cached(c, p, "h5_s_sky", -200, -200, 1480, 1300, 0.5, (k) => sBack(k, p));
  { const q = ((t - SA) * 0.05) % 1; flyer(c, 200 + q * 700, 380 + 40 * Math.sin(q * 6), 12, 0.5 + 0.5 * Math.sin(t * 8), pc(p, "#2a2018", "#03050a")); }
  lay(0.6, FS.far); cached(c, p, "h5_s_far", -500, 400, 2000, 760, 0.6, (k) => sFar(k, p));
  coconut(c, p, 560, SY.far + 6, 560, 0.08, t, br, 7, pc(p, "#4a4234", "#070b16")); coconut(c, p, 1240, SY.far + 4, 480, -0.1, t, br, 9, pc(p, "#4a4234", "#070b16"));
  veilV(c, p, 560, SY.far + 60, 0, 0.32 * mist(t) / 0.15 * 0.6, -500, 2000);
  lay(0.8, FS.yard); cached(c, p, "h5_s_yard", -900, 480, 2600, 900, 0.6, (k) => sYard(k, p));
  { const s = SPX * 0.55; banana(c, p, -260, SY.yard, 3.4 * s, t, br, 3); banana(c, p, 620, SY.yard + 6, 3.0 * s, t, br, 6);
    clothes(c, p, 330, 760, SY.yard - 1.8 * s, SY.yard + 10, t, br, who ? 1 : 0.4);
    for (let i = 0; i < 3; i++) { const x = -640 + 1.5 * s + Math.cos(t * 1.4 + i * 2) * 20, y = SY.yard - 6.7 * s + Math.sin(t * 1.9 + i) * 14; moth(c, p, x, y, 3, 0.5 + 0.5 * Math.sin(t * 25 + i)); }
    const ox = -640, oy = SY.yard - 7.5 * s; c.fillStyle = pc(p, "#2a2018", "#04070e"); c.beginPath(); c.ellipse(ox, oy - 12, 8, 12, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(ox + 1, oy - 27, 7, 6, 0, 0, TAU); c.fill(); } // owl on the pole
  fogBand(c, p, SY.yard - 40, 80, (lit(p) ? 0.25 : 0.3) * mist(t) / 0.15 * 0.6, t * 0.5, 3, -900, 1700);
  lay(1, FS.main); cached(c, p, "h5_s_main", -1500, -560, 3400, 2600, 0.6, (k) => sMainBack(k, p));
  // live on the house: moths at the door, cicak, hens breathing, the cat on the stairs following him with its head
  for (let m = 0; m < 4; m++) { const a = t * (1 + 0.3 * m) + m * 2.1; moth(c, p, SH.door[0] + Math.cos(a) * 60 + m * 10, SH.door[1] - 220 + Math.sin(a * 1.3) * 50 + m * 24, 6, 0.5 + 0.5 * Math.sin(t * 20 + m), Math.sin(a) * 0.5); }
  cicak(c, p, SH.win[0] + 160, SH.win[1] + 150 + 6 * Math.sin(t * 0.25), 30, -1.5, t);
  roostHens(c, p, SH.perch[0], SH.perch[2], SH.perch[1], SPX, t);
  { const look = who ? clamp((herX(t) - (SH.stairs0[0] + 140)) / 500, -1, 1) : -1, ears = who ? 0 : settle(t, GA, GA + 1, 0, 1);
    cat(c, p, SH.stairs0[0] + 150 + 2 * ears, SH.stairs0[1] - 0.2 * SPX * 0 - 2, 0.42 * SPX, look, Math.pow(Math.max(0, Math.sin(t * 1.3)), 6) * (1 - ears), t); }
  frog(c, p, -120, 1568, 32, cr * Math.pow(Math.max(0, Math.sin(t * 7.5)), 2), 1);
  for (let i = 0; i < 18; i++) { const x = -1400 + i * 180 + ((t * 9 + i * 37) % 180), tw = 0.5 + 0.5 * Math.sin(t * 1.4 + i * 2.1); c.fillStyle = pc(p, `rgba(255,252,240,${0.3 + 0.4 * tw})`, `rgba(140,160,200,${0.15 + 0.25 * tw})`); c.fillRect(x, 1580, 14 + 10 * tw, 2); }
  if (who && t < WEND + 0.4) {
    const x = herX(t), ph = sPh(t), pose = { dir: -1 as const, walk: ph, stride: STR, idle: { t, seed: 2, amount: 0.4 } };
    c.fillStyle = shade(p, 0.45); c.beginPath(); c.ellipse(x - 20, SFEET + 4, 0.14 * TEEN, 0.018 * TEEN, 0, 0, TAU); c.fill();
    c.save(); c.translate(x, SFEET); c.transform(1, 0, 0.9, -0.16, 0, 0); remaja(c, p, 0, 0, TEEN, shade(p, 0.4), pose, { t, seed: 2 }); c.restore(); // long shadow cast by the door light
    remaja(c, p, x, SFEET, TEEN, p.fig, pose, { t, seed: 2 });
  }
  cached(c, p, "h5_s_bush", -1500, 0, BE + 60 + 1500, SFEET + 140, 0.6, (k) => sBush(k, p));
  // the bush closes behind him: sprigs at the edge part while he pushes through, then swing back and settle (eased)
  { const push = who ? clamp(1 - Math.abs(herX(t) - BE + 40) / 160) : 0, after = who ? Math.max(0, t - KECIL - 0.4) : 9, ring = who ? Math.exp(-after / 0.9) * Math.sin(after * 4.2) * (t > KECIL + 0.4 ? 1 : 0) : 0;
    for (let i = 0; i < 7; i++) { const x = BE - 30 - i * 48 + 14 * hash(i), y = bushTop(x) + 50, ang = -0.4 - 0.15 * i - 0.9 * push * (1 - i * 0.08) + 0.35 * ring + 0.05 * Math.sin(t * 0.8 + i) * br;
      c.save(); c.translate(x, y); c.rotate(ang); c.fillStyle = pc(p, "#332e20", "#040914"); c.strokeStyle = c.fillStyle as string; c.lineWidth = 4; c.beginPath(); c.moveTo(0, 0); c.lineTo(70, -10); c.stroke();
      for (let j = 0; j < 6; j++) { c.save(); c.translate(15 + j * 11, -2 - j * 1.6); c.rotate((j % 2 ? 1 : -1) * 0.9); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(-7, -11, 0, -22); c.quadraticCurveTo(7, -11, 0, 0); c.fill(); if (lit(p)) { c.strokeStyle = carve(p, 0.7); c.lineWidth = 1; c.beginPath(); c.moveTo(0, -2); c.lineTo(0, -20); c.stroke(); } c.restore(); }
      c.restore(); }
    if (who && t > KECIL) for (let i = 0; i < 6; i++) { const r = clamp(after * 0.6), x = herX(t) + (hash(i) - 0.5) * 120, y = 400 + hash(i * 3) * 500 + 100 * r; if (t < WEND + 0.5) { c.fillStyle = pc(p, "#332e20", "#040914"); c.beginPath(); c.ellipse(x + 8 * Math.sin(t * 6 + i), y - 6 * Math.cos(t * 5 + i), 14, 6, t + i, 0, TAU); c.fill(); } } } // leaves shaken inside
  fireflies(c, t, 8, -1300, BE + 200, 600, 1000, 13, 0.25 + 0.75 * cr);
  lay(1.6, FS.near); cached(c, p, "h5_s_near", -1800, 1180, 3600, 900, 0.5, (k) => nearGround(k, p, -1800, 1800, 1180, 71, false)); puddleGlint(c, p, -1800 + 3600 * 0.62, 1510, t);
  for (let i = 0; i < 9; i++) { const x = -1700 + i * 420 + 90 * hash(i), y = 1700 + 200 * hash(i * 3); tussock(c, x, y, 80 + 30 * hash(i * 5), 10, 0.12 * Math.sin(t * 0.9 + i) * br, 3000 + i, pc(p, "#5a5634", "#070d1a"), 3); }
  fg(c, p, L, () => { tussock(c, -10, 1990, 330, 16, 0.1 * Math.sin(t * 0.8) * br, 700, p.fig, 8); tussock(c, 1110, 2000, 280, 14, 0.12 * Math.sin(t * 0.7 + 1) * br, 710, p.fig, 8); }, 8);
}
const sLights = (t: number, camX: number, who: boolean): Light[] => {
  const ox = -camX, hx = herX(t) - camX;
  const ls: Light[] = [
    { k: "spot", x: 900 - camX * FS.sky, y: 260, r: 300, i: 0.45, col: MOON }, { k: "spot", x: 540, y: 800, r: 1300, i: 0.1, col: MOON },
    { k: "cone", ox: SH.door[0] + ox, oy: SH.door[1] - 150, tx: SH.stairs0[0] + ox - 120, ty: SFEET + 40, w: 330, r: 420, i: 0.55, col: WARM, beam: 0.2 },
    { k: "spot", x: SH.door[0] + ox, y: SH.door[1] - 200, r: 420, i: 0.5, col: WARM }, { k: "spot", x: SH.win[0] + ox, y: SH.win[1], r: 300, i: 0.35, col: WARM },
    { k: "spot", x: BE + ox - 260, y: 560, r: 700, i: 0.3, col: MOON }, { k: "spot", x: -640 + 1.5 * SPX * 0.55 - camX * FS.yard, y: SY.yard - 6.5 * SPX * 0.55, r: 260, i: 0.3, col: WARM },
  ];
  if (who) ls.push({ k: "spot", x: hx + 30, y: SFEET - 0.55 * TEEN, r: 440, i: 0.2 * (1 - move(t, KECIL, KECIL + 0.8, 0, 1)), col: MOON });
  return ls;
};
function semakShot(): Shot {
  return { name: "semak", a: SA, b: SB, dust: 0.25, draw: (c, p, u, t, L) => semakSet(c, p, t, L, camS(t), true), lights: (u, t) => sLights(t, camS(t), true), amb: () => 0.08,
    cam: (u, t) => ({ z: move(t, SA, SB, 1.06, 1.08), cx: 540, cy: move(t, SA, SB, 960, 940), rot: 0 }) };
}
function goneShot(): Shot {
  return { name: "gone", a: GA, b: GB, dust: 0.15, draw: (c, p, u, t, L) => semakSet(c, p, t, L, CAMS_END, false), lights: (u, t) => sLights(t, CAMS_END, false), amb: () => 0.075,
    cam: (u, t) => ({ z: move(t, GA, GB + 0.4, 1.08, 1.12), cx: move(t, GA, GB + 0.4, 540, 470), cy: move(t, GA, GB + 0.4, 940, 900), rot: 0 }) };
}

// ================================================================== 5 SEARCH (torches at the bush + riverbank, police car beacon, 8 healers with lanterns)
const KEL = CUE("keluarga"), POL = CUE("polis");
const RP = { carX: 60, carY: 820, cs: 150, bankY: 900, hs: 0.56 * ADULT, mainY: 1050, ms: 0.72 * ADULT };
function patrolCar(k: C2, p: Pal, x: number, y: number, s: number) {
  const L = lit(p), w = 4.5 * s, r = 0.32 * s;
  k.fillStyle = shade(p, 0.5); k.beginPath(); k.ellipse(x + w / 2, y + 3, w * 0.55, 0.1 * s, 0, 0, TAU); k.fill();
  k.fillStyle = pc(p, "#e8e4da", "#1a2440"); k.beginPath(); k.moveTo(x, y - 0.35 * s); k.lineTo(x + 0.1 * s, y - 0.9 * s); k.lineTo(x + 1.1 * s, y - 1.0 * s); k.lineTo(x + 1.6 * s, y - 1.45 * s); k.lineTo(x + 3.1 * s, y - 1.45 * s); k.lineTo(x + 3.7 * s, y - 1.0 * s); k.lineTo(x + w, y - 0.85 * s); k.lineTo(x + w, y - 0.3 * s); k.closePath(); k.fill();
  k.fillStyle = pc(p, "#2a3a6a", "#0a1430"); k.fillRect(x + 0.05 * s, y - 0.62 * s, w - 0.1 * s, 0.16 * s); // blue stripe
  k.fillStyle = pc(p, "#3a4048", "#060a14"); k.beginPath(); k.moveTo(x + 1.7 * s, y - 1.38 * s); k.lineTo(x + 3.0 * s, y - 1.38 * s); k.lineTo(x + 3.5 * s, y - 1.02 * s); k.lineTo(x + 1.3 * s, y - 1.02 * s); k.closePath(); k.fill(); // windows
  k.fillStyle = pc(p, "#e8e4da", "#1a2440"); k.fillRect(x + 2.3 * s, y - 1.4 * s, 0.08 * s, 0.4 * s);
  for (const wx of [x + 0.85 * s, x + 3.6 * s]) { k.fillStyle = pc(p, "#1e1a16", "#03050a"); k.beginPath(); k.arc(wx, y - r, r, 0, TAU); k.fill(); k.fillStyle = pc(p, "#b8b4aa", "#1a2238"); k.beginPath(); k.arc(wx, y - r, r * 0.55, 0, TAU); k.fill(); }
  k.fillStyle = pc(p, "#2a2a30", "#05080f"); k.fillRect(x + 1.9 * s, y - 1.6 * s, 0.9 * s, 0.15 * s); // light bar base
  if (L) { k.strokeStyle = p.ink; k.lineWidth = 2; k.beginPath(); k.moveTo(x, y - 0.35 * s); k.lineTo(x + 0.1 * s, y - 0.9 * s); k.lineTo(x + 1.1 * s, y - 1.0 * s); k.lineTo(x + 1.6 * s, y - 1.45 * s); k.lineTo(x + 3.1 * s, y - 1.45 * s); k.lineTo(x + 3.7 * s, y - 1.0 * s); k.lineTo(x + w, y - 0.85 * s); k.lineTo(x + w, y - 0.3 * s); k.stroke();
    k.beginPath(); k.moveTo(x + 2.35 * s, y - 1.0 * s); k.lineTo(x + 2.35 * s, y - 0.3 * s); k.moveTo(x + 1.2 * s, y - 0.95 * s); k.lineTo(x + 1.2 * s, y - 0.3 * s); k.stroke(); k.fillStyle = p.ink; k.fillRect(x + 2.5 * s, y - 0.75 * s, 0.25 * s, 0.04 * s); }
  k.fillStyle = pc(p, "#f4f0e6", "#8aa0c4"); k.font = `bold ${Math.round(0.28 * s)}px Arial, Helvetica, sans-serif`; k.textAlign = "center"; k.fillText("POLIS", x + 1.75 * s, y - 0.68 * s); k.textAlign = "left";
}
function rBack(k: C2, p: Pal) {
  moonSky(k, p, -200, -200, 1480, 1100, 940, 200, 26, 29);
  treeline(k, p, -200, 1300, 730, 170, 37, pc(p, "#504a3a", "#08101e"));
  k.fillStyle = pc(p, "#b0aa94", "#16223a"); k.fillRect(-200, 728, 1480, 120); // river
  k.fillStyle = pc(p, "#7c745e", "#0b1424"); k.fillRect(-200, 790, 560, 60); // kampung road embankment on the left
  k.fillStyle = pc(p, "#8a8272", "#101a2e"); k.fillRect(-200, 812, 560, 14);
  patrolCar(k, p, RP.carX, RP.carY, RP.cs);
  k.fillStyle = pc(p, "#857b62", "#0c1526"); k.beginPath(); k.moveTo(340, 846); k.lineTo(1280, 836); k.lineTo(1280, 1300); k.lineTo(-200, 1300); k.lineTo(-200, 846); k.closePath(); k.fill(); // near bank
  k.fillStyle = pc(p, "#a49678", "#121c30"); k.beginPath(); k.moveTo(420, 905); k.quadraticCurveTo(800, 880, 1280, 895); k.lineTo(1280, 915); k.quadraticCurveTo(800, 902, 420, 925); k.closePath(); k.fill(); // riverbank path
  for (let i = 0; i < 90; i++) tussock(k, 330 + i * 11 + 6 * hash(i), 846, 40 + 40 * hash(i), 6, 0.12, 900 + i, pc(p, "#5a5440", "#08101e"), 1.8); // reeds
  // sampan tied to a stake, a fishing net on poles
  k.fillStyle = pc(p, "#5a4630", "#060a14"); k.beginPath(); k.moveTo(760, 820); k.quadraticCurveTo(860, 842, 990, 818); k.lineTo(975, 832); k.quadraticCurveTo(860, 852, 772, 832); k.closePath(); k.fill();
  k.strokeStyle = pc(p, "#4a3a28", "#060a14"); k.lineWidth = 4; k.beginPath(); k.moveTo(1050, 850); k.lineTo(1050, 790); k.moveTo(1050, 800); k.quadraticCurveTo(1020, 815, 985, 822); k.stroke();
  k.lineWidth = 3; k.beginPath(); k.moveTo(1150, 850); k.lineTo(1150, 740); k.moveTo(1240, 850); k.lineTo(1240, 740); k.stroke(); k.lineWidth = 0.8; k.beginPath(); for (let i = 0; i < 9; i++) { k.moveTo(1150, 745 + i * 10); k.quadraticCurveTo(1195, 752 + i * 10, 1240, 745 + i * 10); k.moveTo(1150 + i * 11, 745); k.lineTo(1150 + i * 11, 830); } k.stroke();
}
function rMain(k: C2, p: Pal) {
  const g = k.createLinearGradient(0, 1000, 0, 2000); g.addColorStop(0, pc(p, "#857b62", "#0c1526")); g.addColorStop(1, pc(p, "#66583e", "#070b16")); k.fillStyle = g; k.fillRect(-200, 1000, 1480, 1040);
  thicket(k, p, -200, 640, 1060, (x) => 640 + 90 * Math.sin(x * 0.01) + 140 * clamp((x - 400) / 240), 41, pc(p, "#332e20", "#040914"));
  for (let i = 0; i < 260; i++) tussock(k, -180 + hash(i * 3.3) * 1460, 1080 + Math.pow(hash(i * 5.1), 0.7) * 860, 16 + 28 * hash(i * 7), 5, (hash(i * 9) - 0.5) * 0.3, 2700 + i, pc(p, i % 2 ? "#7a7448" : "#6a6640", "#0a1222"), 1.8);
  for (let i = 0; i < 18; i++) { const x = 100 + i * 50 + 20 * hash(i), y = 1110 + 30 * hash(i * 2); k.fillStyle = shade(p, 0.3); k.beginPath(); k.ellipse(x, y, 16, 6, 0, 0, TAU); k.fill(); } // trampled footprints
  k.strokeStyle = pc(p, "#8a6a48", "#0b1222"); k.lineWidth = 3; for (let i = 0; i < 6; i++) { k.beginPath(); k.moveTo(600 + i * 60, 1140 + 30 * hash(i)); k.lineTo(640 + i * 60, 1130 + 30 * hash(i * 3)); k.stroke(); } // broken twigs
}
const healerX = (i: number, t: number) => { const ph = Math.max(0, t - KEL) * (TAU / 1.15); return { x: 1100 + i * 92 - ph * ((0.345 * 0.85 * RP.hs) / Math.PI), ph }; };
const villager = (t: number) => [
  { x: 250, d: -1 as const, seed: 3, sweep: 0.5 + 0.5 * Math.sin(t * 0.55), ph: 0 },
  { x: 430, d: -1 as const, seed: 5, sweep: 0.5 + 0.5 * Math.sin(t * 0.47 + 2), ph: 1 },
  { x: 600, d: -1 as const, seed: 8, sweep: 0.5 + 0.5 * Math.sin(t * 0.4 + 4), ph: 2 },
];
const searchJ = new Map<string, ReturnType<typeof orangKampung>>();
function searchShot(): Shot {
  const beacon = (t: number) => 0.5 + 0.5 * Math.sin(((t - RA) * TAU) / 1.7);
  return {
    name: "search", a: RA, b: RB, dust: 0.35,
    draw: (c, p, u, t, L) => {
      const br = breeze(t), cr = cricketsOn(t), ms = mist(t);
      L(0.6); cached(c, p, "h5_r_back", -200, -200, 1480, 1500, 0.55, (k) => rBack(k, p));
      for (let i = 0; i < 16; i++) { const x = 380 + i * 60 + ((t * 7 + i * 30) % 60), tw = 0.5 + 0.5 * Math.sin(t * 1.3 + i * 2.1); c.fillStyle = pc(p, `rgba(255,252,236,${0.3 + 0.5 * tw})`, `rgba(160,185,240,${0.2 + 0.35 * tw})`); c.fillRect(x, 750 + (i % 4) * 18, 16 + 14 * tw, 2); }
      { const b = beacon(t), cx = RP.carX + 2.35 * RP.cs, cy = RP.carY - 1.62 * RP.cs; glowDot(c, cx - 30, cy, 60 + 40 * b, 0.35 + 0.5 * b, "120,170,255"); glowDot(c, cx + 30, cy, 40 + 30 * (1 - b), 0.15 + 0.35 * (1 - b), "255,90,70");
        c.fillStyle = `rgba(150,190,255,${0.5 + 0.5 * b})`; c.fillRect(cx - 65, cy - 6, 60, 12); c.fillStyle = `rgba(255,120,100,${0.3 + 0.5 * (1 - b)})`; c.fillRect(cx + 5, cy - 6, 60, 12);
        c.fillStyle = LAMP(p, 0.9); c.beginPath(); c.ellipse(RP.carX + 4.45 * RP.cs, RP.carY - 0.7 * RP.cs, 9, 6, 0, 0, TAU); c.fill(); }
      // a second officer by the car with the radio
      L(0.75); polis(c, p, RP.carX + 4.9 * RP.cs, RP.carY + 8, 0.42 * ADULT, p.fig, { dir: -1, armB: [1.9, 1.4], gripB: "fist", jaw: 0.25 * Math.max(0, Math.sin(t * 3)) * (t > POL ? 1 : 0) }, { t, seed: 4 });
      fogBand(c, p, 790, 70, (lit(p) ? 0.4 : 0.5) * ms / 0.45, t, 5);
      // night heron on a stake, frogs, fireflies over the reeds
      { const hx = 1050, hy = 790, nk = settle(t, KEL, KEL + 1.2, 0, 1); c.fillStyle = pc(p, "#2a2418", "#04070e"); c.beginPath(); c.ellipse(hx, hy - 16, 12, 16, -0.3, 0, TAU); c.fill(); c.beginPath(); c.ellipse(hx + 6 + 6 * nk, hy - 36 - 4 * nk, 7, 6, 0, 0, TAU); c.fill(); c.beginPath(); c.moveTo(hx + 12 + 6 * nk, hy - 37 - 4 * nk); c.lineTo(hx + 26 + 6 * nk, hy - 34 - 4 * nk); c.lineTo(hx + 12 + 6 * nk, hy - 33 - 4 * nk); c.fill(); }
      fireflies(c, t, 10, 400, 1200, 700, 860, 17, 0.5 + 0.5 * cr);
      // 8 healers walk in along the riverbank path, lanterns swinging gently
      L(0.85);
      for (let i = 7; i >= 0; i--) { const { x, ph } = healerX(i, t); if (x > 1320 || x < -200) continue;
        const walking = t > KEL - 0.3, pose = { dir: -1 as const, ...(walking ? { walk: ph + i * 0.7, stride: 0.85 } : {}), ...(i % 2 === 0 ? { armF: [0.5 + 0.06 * Math.sin(ph + i), 0.95] as [number, number], gripF: "fist" as const } : {}), head: 0.06 };
        const J = ustaz(c, p, x, RP.bankY + 6, RP.hs, p.fig, pose, { t, seed: 11 + i });
        if (i % 2 === 0) { const sw = 0.12 * Math.sin(ph * 2 + i); c.save(); c.translate(J.AF.ha[0], J.AF.ha[1] + 4); c.rotate(sw); lantern(c, p, 0, 0, 0.17 * RP.hs, p.fig, 1, t + i); c.restore(); } }
      fogBand(c, p, 930, 60, (lit(p) ? 0.18 : 0.24) * ms / 0.45, t * 0.7, 9);
      L(1); cached(c, p, "h5_r_main", -200, 440, 1480, 1600, 0.6, (k) => rMain(k, p));
      // the bush moves where they search (eased), moths in the beams
      for (let i = 0; i < 5; i++) { const x = 60 + i * 120, y = 720 + 60 * hash(i), sh = 0.12 * Math.sin(t * 1.1 + i * 1.7); c.save(); c.translate(x, y); c.rotate(sh); c.fillStyle = pc(p, "#332e20", "#040914"); for (let j = 0; j < 5; j++) { c.beginPath(); c.ellipse(j * 12 - 24, -j * 6, 16, 7, -0.6 + j * 0.3, 0, TAU); c.fill(); } c.restore(); }
      // villagers + the first officer, torches sweeping slowly into the bush
      const vs = villager(t);
      for (const v of vs) { const J = orangKampung(c, p, v.x, RP.mainY, RP.ms * (0.96 + 0.04 * v.ph), p.fig, { dir: v.d, armF: [0.75 + 0.2 * v.sweep, -(0.85 + 0.15 * v.sweep)], head: -0.12 + 0.08 * Math.sin(t * 0.5 + v.ph), jaw: v.ph === 1 ? 0.35 * Math.pow(Math.max(0, Math.sin((t - RA) * 1.6)), 3) : 0 }, { t, seed: v.seed, torch: true }); searchJ.set("v" + v.ph, J); }
      { const J = polis(c, p, 800, RP.mainY + 6, RP.ms, p.fig, { dir: -1, armF: [0.8 + 0.1 * Math.sin(t * 0.45 + 1), -0.9 - 0.1 * Math.sin(t * 0.45 + 1)], head: -0.05 }, { t, seed: 1, torch: true }); searchJ.set("p", J); }
      for (let m = 0; m < 5; m++) { const a = t * (1.1 + 0.2 * m) + m * 1.7; moth(c, p, 380 + Math.cos(a) * 60 + m * 30, 700 + Math.sin(a * 1.3) * 50 - m * 10, 4, 0.5 + 0.5 * Math.sin(t * 22 + m), Math.sin(a) * 0.5); }
      L(1.6); cached(c, p, "h5_r_near", -300, 1170, 1680, 900, 0.5, (k) => nearGround(k, p, -300, 1380, 1170, 81, false)); puddleGlint(c, p, -300 + 1680 * 0.62, 1500, t);
      L(1); frog(c, p, 960, 1200, 34, cr * Math.pow(Math.max(0, Math.sin(t * 7.1)), 2), -1);
      fg(c, p, L, () => { tussock(c, -10, 1990, 330, 16, 0.1 * Math.sin(t * 0.8) * br, 720, p.fig, 8); tussock(c, 1110, 2000, 280, 14, 0.12 * Math.sin(t * 0.7 + 1) * br, 730, p.fig, 8); }, 8);
    },
    lights: (u, t) => {
      const b = beacon(t), ls: Light[] = [
        { k: "spot", x: 940, y: 200, r: 260, i: 0.4, col: MOON }, { k: "spot", x: 540, y: 800, r: 1200, i: 0.08, col: MOON },
        { k: "spot", x: RP.carX + 2.3 * RP.cs, y: RP.carY - 1.4 * RP.cs, r: 520 + 120 * b, i: 0.12 + 0.3 * b, col: BLUE },
        { k: "cone", ox: RP.carX + 4.5 * RP.cs, oy: RP.carY - 0.7 * RP.cs, tx: RP.carX + 9 * RP.cs, ty: RP.carY + 40, w: 140, r: 200, i: 0.3, col: TORCH, beam: 0.3 },
      ];
      for (const key of ["v0", "v1", "v2", "p"]) { const J = searchJ.get(key); if (!J) continue; const L0 = torchConeOf(J, 420, 130, 0.85 * flick(t + key.length), TORCH, 0.8); if (L0) ls.push(L0); }
      for (let i = 0; i < 8; i += 2) { const { x } = healerX(i, t); if (x < 1250) ls.push({ k: "spot", x: x - 30, y: RP.bankY - 0.45 * RP.hs, r: 170, i: 0.55 * flick(t + i), col: WARM }); }
      return ls;
    },
    amb: () => 0.07,
    cam: (u, t) => ({ z: move(t, RA, RB, 1.06, 1.1), cx: move(t, RA, RB, 520, 580), cy: move(t, RA, RB, 960, 930), rot: 0 }),
  };
}

export const SHOTS_A: Shot[] = [hookShot(), titleShot(), semakShot(), goneShot(), searchShot()];
