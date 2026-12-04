// Horror18 "Dijaga Seorang Wanita" (Tinta Suluh 15, SIAPA YANG BAWA? EP 6), shots A: hook, elder, search, night, found. QUALITY v2 + analytics rules.
// TRUE REPORT (Harian Metro 20/12/2025, Buletin TV3; Bomba Baling chief Zulkhairi Mat Tanjil): an unnamed man, 77, of Kampung Bukit Rawa,
// Baling, Kedah, did not come home one evening; 15 Bomba, 10 police, 5 APM and ~30 villagers searched ~2 km around the house all night; at
// about 11.25 am villagers found him in belukar ~500 m from the search area (cuts on elbow and knees, sent to Hospital Baling). He said
// (katanya) a woman looked after him. He stays unnamed, simple, no face detail, no hint of illness.
// NEVER DRAWN: no woman, no figure, no silhouette, no ghost, no hand, no invented object (no cloth, lamp, food). ABSENCE ONLY: a second
// pressed-down spot in the grass beside him, grass bending as if someone just moved, a soft unexplained warm glow low on that spot
// (it fades when the searchers' torches come near).
// Every time comes from timeline.json via types.ts (CUE / SHOT_RANGE / walkPhase / breathPhase / cricketsOn / mist). In-shot hard cuts
// land on half frames (snap()); the frame straddling the hard boundary hook->elder is drawn by the earlier shot (chain()).
// Two passes (dark navy / lit woodcut paper) x light map; parallax L(depth); static scenery cached once per pass (p.mode) offscreen;
// only living details are drawn per frame; deterministic hash() only.
//
// LOOP HELPER (scenesB "question" ends on hook frame 0):
//   import * as A from "./scenesA";
//   A.drawBelukarHook(c: C2, p: Pal, L: (depth: number) => void, t: number): void   t = HOOK clock (s). Pass (t - QUESTION_END) so the
//       last question frame draws t = 0 = hook frame 0. Negative t is safe (motion is sin/fmod; the [jaga] pulse/bend are 0 for t < 2.5).
//   A.hookLights(t): Light[]   A.hookCam(t): Cam (hookCam(0) === HOOK_CAM0)   A.HOOK_CAM0: Cam   A.HOOK_AMB: number   A.hookAmb(t)
// Also exported for scenesB (same look across both files): drawHollow (the belukar hollow, any time of day, with/without him),
// hollowLights, pakcik (the old man), drawMap / MAP (top-down search map), kampung kit (glowDot, fireflies, lalang, resam, moth, web...).
import { C2, Pal } from "../horror1/paint";
import { Shot, Light, Cam, RGB, TL, SHOT_RANGE, CUE, MOON, TORCH, WARM, DUSK, SUNRISE, move, settle, walkPhase, breathPhase, cricketsOn, mist, flick, W, H } from "./types";
import { lit, fg, fogBand, hash, clamp, lerp, gust } from "./kit";
import { penduduk, penyelamat, kawan, sizeFor, walkDistance, selipar } from "./cast";
import type { Joints, SidePose } from "./cast";
import { orang, polis } from "../horror7/cast";

export const TAU = Math.PI * 2;
export type P2 = [number, number];
type LayerFn = (d: number) => void;
export const pc = (p: Pal, l: string, d: string) => (lit(p) ? l : d);
const DK = (p: Pal) => !lit(p);
export const sst = (a: number, b: number, x: number) => { const q = clamp((x - a) / (b - a)); return q * q * (3 - 2 * q); };
const pos = (x: number) => Math.max(0, x);
export const fmod = (a: number, m: number) => ((a % m) + m) % m;
export const gs = (x: number, w: number) => Math.exp(-(x / w) * (x / w));
/** internal hard cuts land between two frames so the 5-sub-frame motion blur never mixes two setups */
export const snap = (s: number) => (Math.round(s * 30 - 0.5) + 0.5) / 30;
export const spot = (x: number, y: number, r: number, i: number, col: RGB): Light => ({ k: "spot", x, y, r, i, col });
export const cone = (o: P2, aim: P2, w: number, i: number, col: RGB = TORCH, beam = 0.8): Light => ({ k: "cone", ox: o[0], oy: o[1], tx: aim[0], ty: aim[1], w, r: w * 1.3, i, col, beam });
/** the unexplained glow: a low, warm, soft light (never shaped, never tall) */
export const EMBER: RGB = [255, 196, 140];
const PADI_SUN: RGB = [255, 150, 90];

// palette (lit paper woodcut / dark navy)
export const GRASS = (p: Pal, k = 0) => pc(p, ["#6e7038", "#7e7c44", "#5c642e", "#8a8450"][k & 3], ["#0a1424", "#0c1728", "#08111f", "#0e192c"][k & 3]);
export const DRY = (p: Pal) => pc(p, "#d8ccaa", "#1a2438");
export const FERN = (p: Pal, k = 0) => pc(p, ["#5e7038", "#4a5c2a", "#6e8040", "#3e4c22"][k & 3], ["#07101c", "#091424", "#050c16", "#0b1626"][k & 3]);
export const LITR = (p: Pal, k = 0) => pc(p, ["#a07a48", "#8a6438", "#b8945a", "#6e5030"][k & 3], ["#0c0e18", "#0a0c16", "#10121e", "#080a12"][k & 3]);
const BARK = (p: Pal, k = 0) => pc(p, ["#8a8478", "#9a9486", "#7a7468", "#a8a092"][k & 3], ["#0c1220", "#0e1424", "#0a101c", "#101728"][k & 3]);
const SOIL = (p: Pal) => pc(p, "#7a5a3c", "#07090f");
const WOOD = (p: Pal) => pc(p, "#9a7a54", "#0f1626"), WOOD2 = (p: Pal) => pc(p, "#76593a", "#0b111f"), ZINC = (p: Pal) => pc(p, "#a8a69a", "#18223a"), RUST = (p: Pal) => pc(p, "#9a5a34", "#1a1426");
export const INKL = (p: Pal, a = 1) => pc(p, `rgba(22,14,10,${0.55 * a})`, `rgba(0,0,0,${0.45 * a})`);
export const shade = (p: Pal, a = 0.42) => (lit(p) ? `rgba(26,16,10,${a})` : `rgba(0,0,0,${a * 0.9})`);
export const hi = (p: Pal, a = 1) => (lit(p) ? `rgba(255,248,222,${0.3 * a})` : `rgba(70,92,132,${0.22 * a})`);

// ------------------------------------------------------------------ offscreen cache (per key + pass)
const CACHE = new Map<string, HTMLCanvasElement>();
export function cached(c: C2, p: Pal, key: string, x: number, y: number, w: number, h: number, s: number, fn: (k: C2) => void) {
  const id = key + "|" + p.mode; let cv = CACHE.get(id);
  if (!cv) { cv = document.createElement("canvas"); cv.width = Math.ceil(w * s); cv.height = Math.ceil(h * s); const k = cv.getContext("2d")!; k.setTransform(s, 0, 0, s, -x * s, -y * s); k.lineCap = "round"; k.lineJoin = "round"; fn(k); CACHE.set(id, cv); }
  c.drawImage(cv, x, y, w, h);
}
export function cachedBlur(c: C2, p: Pal, key: string, x: number, y: number, w: number, h: number, s: number, blur: number, fn: (k: C2) => void) {
  cached(c, p, key, x, y, w, h, s, (k) => {
    const tmp = document.createElement("canvas"); tmp.width = Math.ceil(w * s); tmp.height = Math.ceil(h * s); const q = tmp.getContext("2d")!; q.setTransform(s, 0, 0, s, -x * s, -y * s); q.lineCap = "round"; q.lineJoin = "round"; fn(q);
    k.save(); k.setTransform(1, 0, 0, 1, 0, 0); k.filter = `blur(${blur * s}px)`; k.drawImage(tmp, 0, 0); k.restore(); k.filter = "none";
  });
}

// ------------------------------------------------------------------ small life kit
export function glowDot(c: C2, x: number, y: number, r: number, a: number, rgb = "255,236,200") {
  if (a <= 0.003 || r <= 0.5) return;
  const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${rgb},${clamp(a)})`); g.addColorStop(0.22, `rgba(${rgb},${clamp(a * 0.45)})`); g.addColorStop(1, `rgba(${rgb},0)`);
  c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r);
}
/** flat soft glow (an ellipse, wider than tall): the unexplained warm light low on the empty spot */
export function lowGlow(c: C2, x: number, y: number, rx: number, ry: number, a: number, rgb = "255,196,140") {
  if (a <= 0.003) return; c.save(); c.translate(x, y); c.scale(1, ry / rx); glowDot(c, 0, 0, rx, a, rgb); c.restore();
}
export const lowGlowA = (c: C2, x: number, y: number, rx: number, ry: number, a: number) => lowGlow(c, x, y, rx, ry, a, "255,236,200");
export function puff(c: C2, p: Pal, x: number, y: number, r: number, a: number, lcol = "226,220,206", dcol = "96,104,124") {
  if (a <= 0.003) return; const col = lit(p) ? lcol : dcol, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${col},${clamp(a)})`); g.addColorStop(0.6, `rgba(${col},${clamp(a * 0.5)})`); g.addColorStop(1, `rgba(${col},0)`);
  c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r);
}
export function moth(c: C2, p: Pal, x: number, y: number, s: number, flap: number, rot = 0) {
  c.save(); c.translate(x, y); c.rotate(rot); c.fillStyle = pc(p, "#4a3a28", "#c8c6b0"); const wv = s * (0.3 + 0.7 * flap);
  c.beginPath(); c.ellipse(-wv * 0.55, 0, wv * 0.6, s * 0.42, 0.5, 0, TAU); c.ellipse(wv * 0.55, 0, wv * 0.6, s * 0.42, -0.5, 0, TAU); c.fill(); c.restore();
}
export function fireflies(c: C2, t: number, n: number, x0: number, x1: number, y0: number, y1: number, seed: number, amt = 1, r = 12) {
  for (let i = 0; i < n; i++) {
    const fx = x0 + hash(i * 3.1 + seed) * (x1 - x0) + 30 * Math.sin(t * 0.3 + i * 1.7), fy = y0 + hash(i * 5.3 + seed) * (y1 - y0) + 16 * Math.sin(t * 0.45 + i);
    const fa = amt * (0.15 + 0.85 * Math.pow(pos(Math.sin(t * 1.1 + i * 2.2 + seed)), 2)); glowDot(c, fx, fy, r, fa * 0.7, "214,255,160"); c.fillStyle = `rgba(235,255,190,${clamp(fa)})`; c.beginPath(); c.arc(fx, fy, 1.6, 0, TAU); c.fill();
  }
}
export function flyer(c: C2, x: number, y: number, s: number, flap: number, fill: string) {
  const up = (flap - 0.5) * s * 0.8; c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, s * 0.25, s * 0.09, 0, 0, TAU); c.fill();
  c.strokeStyle = fill; c.lineWidth = Math.max(1.2, s * 0.12); c.beginPath(); c.moveTo(x - s, y - up); c.quadraticCurveTo(x - s * 0.4, y - up * 0.3 - s * 0.15, x, y); c.quadraticCurveTo(x + s * 0.4, y - up * 0.3 - s * 0.15, x + s, y - up); c.stroke();
}
export function cricket(c: C2, p: Pal, x: number, y: number, s: number, chirp: number, rot = 0) {
  c.save(); c.translate(x, y); c.rotate(rot); c.fillStyle = pc(p, "#5a6a2a", "#060a14"); c.strokeStyle = c.fillStyle as string; c.lineWidth = Math.max(1, s * 0.06);
  c.beginPath(); c.ellipse(0, 0, s * 0.5, s * 0.14, 0, 0, TAU); c.fill(); c.beginPath(); c.arc(s * 0.5, -s * 0.04, s * 0.13, 0, TAU); c.fill();
  c.beginPath(); c.moveTo(-s * 0.1, 0); c.lineTo(-s * 0.35, -s * (0.35 + 0.08 * chirp)); c.lineTo(-s * 0.6, s * 0.18); c.moveTo(s * 0.2, s * 0.08); c.lineTo(s * 0.25, s * 0.3); c.moveTo(s * 0.6, -s * 0.1); c.quadraticCurveTo(s * 0.9, -s * 0.6, s * 1.2, -s * 0.5); c.stroke();
  c.restore();
}
export function frog(c: C2, p: Pal, x: number, y: number, s: number, t: number, cr: number) {
  const th = 1 + 0.16 * Math.pow(pos(Math.sin(t * 5)), 2) * cr; c.fillStyle = pc(p, "#4a5030", "#04060c");
  c.beginPath(); c.ellipse(x, y, 15 * s, 10 * s, -0.2, 0, TAU); c.fill(); c.beginPath(); c.ellipse(x - 10 * s, y + 6 * s, 8 * th * s, 5 * th * s, 0, 0, TAU); c.fill();
  c.strokeStyle = c.fillStyle as string; c.lineWidth = 3 * s; c.beginPath(); c.moveTo(x + 10 * s, y + 5 * s); c.lineTo(x + 20 * s, y + 12 * s); c.lineTo(x + 12 * s, y + 13 * s); c.stroke();
  c.fillStyle = pc(p, "#f0e8c0", "#3a4a6a"); c.beginPath(); c.arc(x - 6 * s, y - 7 * s, 2.2 * s, 0, TAU); c.fill();
}
export function web(c: C2, p: Pal, x: number, y: number, r: number, t: number, a = 1, dew = 0) {
  const b = 1 + 0.03 * Math.sin(t * 0.9); c.strokeStyle = pc(p, `rgba(250,248,240,${0.5 * a})`, `rgba(150,170,210,${0.35 * a})`); c.lineWidth = 0.9; c.beginPath();
  for (let i = 0; i < 9; i++) { const an = (i / 9) * TAU; c.moveTo(x, y); c.lineTo(x + Math.cos(an) * r * b, y + Math.sin(an) * r); }
  for (let k = 1; k < 6; k++) { const rr = (k / 6) * r; for (let i = 0; i <= 9; i++) { const an = (i / 9) * TAU, px = x + Math.cos(an) * rr * b, py = y + Math.sin(an) * rr + 2 * Math.sin(i + k); i ? c.lineTo(px, py) : c.moveTo(px, py); } }
  c.stroke();
  if (dew > 0) for (let i = 0; i < 14; i++) { const an = hash(i * 2.1 + x) * TAU, rr = (0.2 + 0.8 * hash(i * 3.3 + y)) * r, gl = Math.pow(pos(Math.sin(t * 1.2 + i * 1.9)), 6); c.fillStyle = pc(p, `rgba(255,255,250,${(0.5 + 0.5 * gl) * dew})`, `rgba(170,190,230,${(0.3 + 0.5 * gl) * dew})`); c.beginPath(); c.arc(x + Math.cos(an) * rr * b, y + Math.sin(an) * rr, 1.6 + 1.6 * gl, 0, TAU); c.fill(); }
}
export function ant(c: C2, x: number, y: number, s: number, a: number, col: string) {
  c.fillStyle = col; const ca = Math.cos(a), sa = Math.sin(a); for (let k = -1; k <= 1; k++) { c.beginPath(); c.arc(x + ca * k * s * 0.7, y + sa * k * s * 0.7, s * (k === 1 ? 0.42 : 0.32), 0, TAU); c.fill(); }
}
export function groundShadow(c: C2, p: Pal, x: number, y: number, rx: number, ry: number, a = 0.4) { c.fillStyle = shade(p, a); c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fill(); }
/** lanceolate leaf: base (x, y), length L, angle a, half-width w */
export function leafS(c: C2, x: number, y: number, L: number, a: number, w: number, fill: string) {
  const ca = Math.cos(a), sa = Math.sin(a), nx = -sa, ny = ca; c.fillStyle = fill; c.beginPath(); c.moveTo(x, y);
  c.quadraticCurveTo(x + ca * L * 0.4 + nx * w, y + sa * L * 0.4 + ny * w, x + ca * L, y + sa * L); c.quadraticCurveTo(x + ca * L * 0.4 - nx * w, y + sa * L * 0.4 - ny * w, x, y); c.fill();
}
export function fallLeaf(c: C2, p: Pal, t: number, i: number, x0: number, x1: number, y0: number, y1: number, per: number, s: number) {
  const q = fmod(t / per + hash(i * 3.7), 1), x = x0 + hash(i * 1.3) * (x1 - x0) + 40 * Math.sin(q * 9 + i), y = lerp(y0, y1, q), a = 1.2 * Math.sin(q * 11 + i) + 0.4;
  const al = clamp(Math.min(q * 6, (1 - q) * 6)); if (al <= 0) return;
  c.globalAlpha = al; leafS(c, x, y, s, a, s * 0.22 * (0.4 + 0.6 * Math.abs(Math.cos(q * 13 + i))), LITR(p, i)); c.globalAlpha = 1;
}
export function litter(k: C2, p: Pal, x0: number, x1: number, y0: number, y1: number, n: number, seed: number, s = 1) {
  for (let i = 0; i < n; i++) { const x = x0 + hash(i * 2.3 + seed) * (x1 - x0), y = y0 + hash(i * 4.1 + seed) * (y1 - y0), L = (12 + 22 * hash(i * 6.7 + seed)) * s * (0.6 + 0.6 * (y - y0) / Math.max(1, y1 - y0));
    leafS(k, x, y, L, hash(i * 1.9 + seed) * TAU, L * 0.22, LITR(p, i)); }
}
/** lalang (cogon grass) tuft: blades fanning up from (x, y), h tall, sway rad, optional white plumes (bunga lalang) */
export function lalang(c: C2, p: Pal, x: number, y: number, h: number, sway: number, seed: number, col: string, lw = 1.5, plume = 0, n = 7) {
  c.fillStyle = col; c.beginPath();
  for (let j = 0; j < n; j++) {
    const s = (j - (n - 1) / 2) / ((n - 1) / 2), hh = h * (0.5 + 0.5 * hash(seed + j)), sw = s * 0.55 + sway * (0.7 + 0.5 * hash(seed + j * 3)) + 0.12 * (hash(seed + j * 5) - 0.5);
    const bx = x + s * (4 + lw * 2), w = lw * 1.9, tx = bx + sw * hh * 0.62, ty = y - hh + Math.abs(sw) * hh * 0.28, cx = bx + sw * hh * 0.18, cy = y - hh * 0.62;
    c.moveTo(bx - w / 2, y); c.quadraticCurveTo(cx - w * 0.3, cy, tx, ty); c.quadraticCurveTo(cx + w * 0.3, cy, bx + w / 2, y);
  }
  c.fill();
  if (plume > 0) for (let j = 0; j < 2; j++) { if (hash(seed * 1.7 + j) > plume * 0.6) continue; const hh = h * (1.05 + 0.2 * hash(seed + j * 7)), sw = (j - 0.5) * 0.3 + sway, tx = x + sw * hh * 0.5, ty = y - hh;
    c.strokeStyle = col; c.lineWidth = Math.max(1, lw * 0.6); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + sw * hh * 0.2, y - hh * 0.6, tx, ty); c.stroke();
    c.fillStyle = DRY(p); c.globalAlpha = 0.55; for (let q = 0; q < 4; q++) { c.beginPath(); c.ellipse(tx + sw * 8 * q, ty - h * 0.035 * q, lw * 1.4, h * 0.045, sw * 0.8, 0, TAU); c.fill(); } c.globalAlpha = 1; }
}
/** resam (Dicranopteris) fern: a wiry stem that forks twice, comb-like pinnae on the end segments */
export function resam(c: C2, p: Pal, x: number, y: number, s: number, sway: number, seed: number, col: string, lw = 1.6) {
  c.strokeStyle = col; c.lineWidth = lw;
  const seg = (x0: number, y0: number, a: number, L: number, depth: number) => {
    const aa = a + sway * (0.4 + depth * 0.3), x1 = x0 + Math.cos(aa) * L, y1 = y0 + Math.sin(aa) * L + L * 0.1 * depth;
    c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 - L * 0.08, x1, y1); c.stroke();
    if (depth < 2) { const sp = 0.55 + 0.2 * hash(seed + depth * 3.1 + x0); seg(x1, y1, aa - sp, L * 0.78, depth + 1); seg(x1, y1, aa + sp, L * 0.78, depth + 1); }
    else { c.beginPath(); for (let k = 1; k < 9; k++) { const q = k / 9, qx = lerp(x0, x1, q), qy = lerp(y0, y1, q), ll = L * 0.22 * Math.sin(q * Math.PI * 0.95 + 0.1); for (const sd of [-1, 1]) { c.moveTo(qx, qy); c.lineTo(qx + Math.cos(aa + sd * 1.35) * ll, qy + Math.sin(aa + sd * 1.35) * ll + ll * 0.35); } } c.stroke(); }
  };
  c.beginPath(); c.moveTo(x, y); c.lineTo(x + sway * 6, y - s * 0.55); c.stroke();
  seg(x + sway * 6, y - s * 0.55, -Math.PI / 2 - 0.65 + 0.2 * (hash(seed) - 0.5), s * 0.42, 0); seg(x + sway * 6, y - s * 0.55, -Math.PI / 2 + 0.65 + 0.2 * (hash(seed + 1) - 0.5), s * 0.42, 0);
}
export function fern(c: C2, x: number, y: number, L: number, a: number, sway: number, col: string, lw = 1.6) {
  const aa = a + sway, ex = x + Math.cos(aa) * L, ey = y + Math.sin(aa) * L + L * 0.25, mx = x + Math.cos(aa) * L * 0.5, my = y + Math.sin(aa) * L * 0.5 - L * 0.05;
  c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(mx, my, ex, ey);
  for (let k = 1; k < 12; k++) { const q = k / 12, qx = (1 - q) * (1 - q) * x + 2 * (1 - q) * q * mx + q * q * ex, qy = (1 - q) * (1 - q) * y + 2 * (1 - q) * q * my + q * q * ey, ll = L * 0.17 * Math.sin(q * Math.PI * 0.9 + 0.2);
    c.moveTo(qx, qy); c.lineTo(qx + Math.cos(aa - 1.2) * ll, qy + Math.sin(aa - 1.2) * ll + ll * 0.3); c.moveTo(qx, qy); c.lineTo(qx + Math.cos(aa + 1.2) * ll, qy + Math.sin(aa + 1.2) * ll + ll * 0.3); }
  c.stroke();
}
export function fernClump(c: C2, x: number, y: number, L: number, sway: number, seed: number, col: string, lw = 1.6) {
  for (let j = 0; j < 7; j++) { const a = -Math.PI / 2 + (j / 6 - 0.5) * 2.6 + (hash(seed + j) - 0.5) * 0.2; fern(c, x, y, L * (0.7 + 0.4 * hash(seed + j * 2)), a, sway * (0.5 + hash(j + seed)), col, lw); }
}
/** an irregular tree crown made of many small leaf masses (no lollipop blobs) */
export function crown(k: C2, x: number, y: number, r: number, seed: number, col: string, n = 26) {
  k.fillStyle = col; for (let i = 0; i < n; i++) { const a = hash(seed + i * 1.3) * TAU, rr = r * Math.sqrt(hash(seed + i * 2.7)), s = r * (0.22 + 0.2 * hash(seed + i * 4.1));
    k.beginPath(); k.ellipse(x + Math.cos(a) * rr * 1.3, y + Math.sin(a) * rr * 0.7, s, s * 0.55, hash(seed + i * 5.9) * 3, 0, TAU); k.fill(); }
}
/** rubber tree (pokok getah): straight grey trunk with lichen, a spiral tapping panel (diagonal cuts) and a latex cup on a wire low down */
export function rubberTree(k: C2, p: Pal, x: number, yb: number, yt: number, w: number, lean: number, seed: number, o: { panel?: boolean; detail?: number; col?: string } = {}) {
  const hg = yb - yt, cx = (q: number) => x + lean * hg * q + w * 0.25 * Math.sin(q * 2.3 + seed), wd = (q: number) => w * (1 - 0.35 * q), yq = (q: number) => yb - hg * q, n = 14;
  const band = (f0: number, f1: number, fill: string) => { k.fillStyle = fill; k.beginPath(); for (let i = 0; i <= n; i++) { const q = i / n; k.lineTo(cx(q) - wd(q) / 2 + wd(q) * f0, yq(q)); } for (let i = n; i >= 0; i--) { const q = i / n; k.lineTo(cx(q) - wd(q) / 2 + wd(q) * f1, yq(q)); } k.closePath(); k.fill(); };
  band(0, 1, o.col ?? BARK(p, seed)); band(0.12, 0.3, hi(p, 0.9)); band(0.66, 1, shade(p, 0.32));
  if ((o.detail ?? 1) <= 0) return;
  // root flare
  k.fillStyle = o.col ?? BARK(p, seed); k.beginPath(); k.moveTo(x - w * 0.9, yb + 4); k.quadraticCurveTo(x - w * 0.5, yb - w * 0.3, x - w * 0.5, yb - w * 0.9); k.lineTo(x + w * 0.5, yb - w * 0.9); k.quadraticCurveTo(x + w * 0.5, yb - w * 0.3, x + w * 0.9, yb + 4); k.closePath(); k.fill();
  for (let i = 0; i < 10; i++) { k.fillStyle = pc(p, `rgba(236,232,214,${0.25 + 0.25 * hash(seed + i)})`, `rgba(60,80,110,0.25)`); const q = hash(seed * 3 + i * 1.7); k.beginPath(); k.ellipse(cx(q) - wd(q) * 0.3 + hash(seed + i * 2.9) * wd(q) * 0.5, yq(q), w * 0.12, w * 0.3, 0, 0, TAU); k.fill(); } // lichen
  if (lit(p)) { k.strokeStyle = "rgba(22,14,10,0.3)"; k.lineWidth = 1; k.beginPath(); const nt = Math.floor(hg / 22); for (let j = 0; j < nt; j++) { const qq = (j + hash(seed + j)) / nt, xx = cx(qq) + wd(qq) * (0.2 + 0.25 * hash(j * 1.3 + seed)), yy = yq(qq); k.moveTo(xx, yy); k.lineTo(xx, yy - 6); } k.stroke(); }
  if (o.panel !== false) { // tapping panel: parallel diagonal cuts from 0.08 to 0.26 of the height, a spout + cup on a wire
    const q0 = 0.05, q1 = Math.min(0.3, (w * 5) / hg); k.strokeStyle = pc(p, "rgba(40,24,12,0.7)", "rgba(0,0,0,0.6)"); k.lineWidth = Math.max(1, w * 0.04); k.beginPath();
    for (let j = 0; j < 9; j++) { const q = lerp(q0, q1, j / 8), y0 = yq(q), xl = cx(q) - wd(q) / 2, xr = cx(q) + wd(q) / 2; k.moveTo(xl, y0 + w * 0.35); k.lineTo(xr, y0); } k.stroke();
    if (lit(p)) { k.fillStyle = "rgba(255,250,236,0.35)"; const q = q0; k.fillRect(cx(q) - wd(q) / 2, yq(q1), wd(q), yq(q) - yq(q1)); }
    const cy = yq(q0) + w * 0.6, ccx = cx(q0) + wd(q0) * 0.1; k.strokeStyle = pc(p, "#5a5a54", "#141c2c"); k.lineWidth = 1.2; k.beginPath(); k.ellipse(ccx, cy - w * 0.1, wd(q0) * 0.52, w * 0.12, 0, 0, Math.PI); k.stroke(); // wire
    k.fillStyle = pc(p, "#6a5a48", "#0a0e18"); k.beginPath(); k.moveTo(ccx - w * 0.28, cy); k.lineTo(ccx + w * 0.28, cy); k.lineTo(ccx + w * 0.2, cy + w * 0.3); k.lineTo(ccx - w * 0.2, cy + w * 0.3); k.closePath(); k.fill(); // cup
    k.fillStyle = pc(p, "#f0ece0", "#2a3450"); k.beginPath(); k.ellipse(ccx, cy + 1, w * 0.26, w * 0.05, 0, 0, TAU); k.fill(); // latex in the cup
    k.strokeStyle = pc(p, "#7a7a70", "#1a2236"); k.lineWidth = 2; k.beginPath(); k.moveTo(ccx - w * 0.05, cy - w * 0.35); k.lineTo(ccx, cy - w * 0.05); k.stroke(); // spout
  }
}
export function root(k: C2, p: Pal, x0: number, y0: number, x1: number, y1: number, w: number, seed: number) {
  k.strokeStyle = pc(p, "#5a4630", "#060810"); k.lineWidth = w; k.beginPath(); k.moveTo(x0, y0); k.bezierCurveTo(lerp(x0, x1, 0.3), y0 - 20 + 30 * hash(seed), lerp(x0, x1, 0.7), y1 + 20 - 30 * hash(seed + 1), x1, y1); k.stroke();
}
/** a pressed-down spot in the grass (seen at a low angle): a flattened oval, stalks lying radially + tangentially, a rim of bent
 *  stalks. Pure absence: nothing else is ever drawn in it. fresh 0..1 = how crisp/dark the flattening reads. */
export function dent(k: C2, p: Pal, x: number, y: number, rx: number, ry: number, seed: number, fresh = 1) {
  const g = k.createRadialGradient(x, y, 0, x, y, rx); g.addColorStop(0, shade(p, 0.42 * fresh)); g.addColorStop(0.7, shade(p, 0.28 * fresh)); g.addColorStop(1, shade(p, 0));
  k.save(); k.translate(x, y); k.scale(1, ry / rx); k.fillStyle = g; k.beginPath(); k.arc(0, 0, rx, 0, TAU); k.fill(); k.restore();
  k.lineCap = "round";
  for (let i = 0; i < 70; i++) { // flattened stalks: lying round the oval like a swirl (pressed by weight)
    const a = hash(seed + i * 1.37) * TAU, r0 = (0.15 + 0.6 * hash(seed + i * 2.11)), L = rx * (0.25 + 0.35 * hash(seed + i * 3.7)), ta = a + Math.PI / 2 + 0.5 * (hash(seed + i) - 0.5);
    const sx = x + Math.cos(a) * rx * r0, sy = y + Math.sin(a) * ry * r0;
    k.strokeStyle = i % 3 ? GRASS(p, i) : pc(p, "#9a9458", "#141e30"); k.lineWidth = 1.6 + 1.2 * hash(i + seed); k.beginPath(); k.moveTo(sx, sy); k.quadraticCurveTo(sx + Math.cos(ta) * L * 0.5, sy + Math.sin(ta) * L * 0.5 * (ry / rx), sx + Math.cos(ta) * L, sy + Math.sin(ta) * L * (ry / rx)); k.stroke();
  }
  if (lit(p)) { k.strokeStyle = `rgba(255,248,226,${0.14 * fresh})`; k.lineWidth = 1.2; k.beginPath(); for (let i = 0; i < 26; i++) { const a = hash(seed + i * 5.1) * TAU, r0 = 0.2 + 0.6 * hash(seed + i * 4.3), sx = x + Math.cos(a) * rx * r0, sy = y + Math.sin(a) * ry * r0, ta = a + Math.PI / 2; k.moveTo(sx, sy); k.lineTo(sx + Math.cos(ta) * rx * 0.2, sy + Math.sin(ta) * ry * 0.2); } k.stroke(); } // sheen on the pressed blades
  for (let i = 0; i < 26; i++) { // rim: stalks bent outward (half lying)
    const a = (i / 26) * TAU + hash(seed + i) * 0.2, bx = x + Math.cos(a) * rx * 0.98, by = y + Math.sin(a) * ry * 0.98, out = Math.cos(a) >= 0 ? 1 : -1;
    k.strokeStyle = GRASS(p, i + 1); k.lineWidth = 1.5; k.beginPath(); k.moveTo(bx, by); k.quadraticCurveTo(bx + out * rx * 0.12, by - ry * 0.4, bx + out * rx * 0.25, by - ry * (0.3 + 0.4 * hash(seed + i * 9))); k.stroke();
  }
}

// ------------------------------------------------------------------ the old man (unnamed, 77): kopiah, kemeja, kain pelikat, selipar.
// rig v4 elder proportions (stoop) via horror7 orang(role "ayah"); simple side view, no face detail, no hint of illness.
export const PAKCIK_SEED = 3;
export function pakcik(c: C2, p: Pal, x: number, y: number, Hh: number, pose0: SidePose, t: number): Joints {
  return orang(c, p, x, y, Hh, p.fig, { age: "elder", idle: { t, seed: PAKCIK_SEED, amount: 0.4 }, ...pose0 }, { t, seed: PAKCIK_SEED, role: "ayah" });
}
/** seated, curled: knees up, arms round the knees, head bowed (calm, tired; breathing) */
export const curlPose = (t: number, o: { dir?: 1 | -1; head?: number; breath?: number; eye?: number } = {}): SidePose => ({
  dir: o.dir ?? 1, posture: "kneesUp", lean: 0.26, head: o.head ?? 0.42, eye: o.eye ?? 0.35, curlF: 0.55, curlB: 0.55, breath: o.breath, idle: { t, seed: PAKCIK_SEED, amount: 0.25 },
});
export function torchPose(x: number, y: number, h: number, d: 1 | -1, aim: P2, extra: SidePose = {}): SidePose {
  const sh: P2 = [x + d * 0.01 * h, y - 0.8 * h], dx = aim[0] - sh[0], dy = aim[1] - sh[1], L = Math.hypot(dx, dy) || 1;
  return { dir: d, torch: "F", torchOn: 1, gripF: "torch", reachF: [sh[0] + (dx / L) * 0.24 * h, sh[1] + (dy / L) * 0.24 * h + 0.03 * h], ...extra };
}
export const torchLens = (x: number, y: number, h: number, d: 1 | -1, aim: P2): P2 => {
  const sh: P2 = [x + d * 0.01 * h, y - 0.8 * h], dx = aim[0] - sh[0], dy = aim[1] - sh[1], L = Math.hypot(dx, dy) || 1;
  return [sh[0] + (dx / L) * 0.32 * h, sh[1] + (dy / L) * 0.32 * h + 0.03 * h];
};

// ================================================================== THE BELUKAR HOLLOW (hook, night, found b, told b, nobody, question)
// A small sheltered hollow in dense belukar: lalang + resam ferns around it, rubber trees behind (tapping panels, cups), mist.
// TWO pressed-down spots side by side: D1 where he sits, D2 empty beside him (the absence device).
export const HG = 1100;                                   // hollow ground line (world)
export const D1: P2 = [400, HG + 8], D2: P2 = [770, HG + 14];
export const MAN = { x: 372, y: HG + 10, h: 600 };        // the hook / wide seat (standing-height units; seated he is ~0.55 of it)
export type Tod = "night" | "morning";
function hwFar(k: C2, p: Pal, tod: Tod) {
  const night = tod === "night", g = k.createLinearGradient(0, -260, 0, 1200);
  if (night) { g.addColorStop(0, pc(p, "#2a2e2a", "#01030a")); g.addColorStop(0.5, pc(p, "#4a4e42", "#07101f")); g.addColorStop(1, pc(p, "#6a6a58", "#0e1a2e")); }
  else { g.addColorStop(0, pc(p, "#c8ccc0", "#16223a")); g.addColorStop(0.55, pc(p, "#e8e0c8", "#22304a")); g.addColorStop(1, pc(p, "#d8d0b4", "#1c2840")); }
  k.fillStyle = g; k.fillRect(-260, -260, 1600, 1460);
  if (night) for (let i = 0; i < 120; i++) { k.fillStyle = pc(p, "rgba(250,246,236,0.5)", "rgba(200,212,240,0.55)"); k.fillRect(-260 + hash(i * 7.7) * 1600, -260 + hash(i * 3.1) * 700, 1.6, 1.6); }
  // far ridge (Baling hills) + the rubber estate rows going back
  k.fillStyle = pc(p, night ? "#3c4232" : "#a8ac98", "#060c18"); k.beginPath(); k.moveTo(-260, 900); for (let x = -260; x <= 1340; x += 16) k.lineTo(x, 640 - 120 * Math.exp(-Math.pow((x - 260) / 380, 2)) - 60 * Math.exp(-Math.pow((x - 980) / 260, 2)) + 14 * Math.sin(x * 0.05) + 8 * hash(x)); k.lineTo(1340, 900); k.closePath(); k.fill();
  for (let i = 0; i < 70; i++) { const x = -260 + hash(i * 2.7) * 1600, w = 6 + 10 * hash(i * 3.3); rubberTree(k, p, x, 905 + hash(i) * 30, -260, w, (hash(i * 4.4) - 0.5) * 0.03, i * 7, { panel: false, detail: 0, col: pc(p, night ? "#4a4c40" : "#b4b2a0", "#0a1222") }); }
  for (let i = 0; i < 40; i++) crown(k, -260 + hash(i * 1.9) * 1600, -260 + Math.pow(hash(i * 2.3), 1.3) * 480, 90 + 60 * hash(i * 3), 600 + i * 7, pc(p, night ? ["#2e3426", "#343a2a", "#282e22"][i % 3] : ["#8e9676", "#98a080", "#848c6c"][i % 3], "#050a14"), 30); // canopy
  k.fillStyle = pc(p, night ? "#5a5a48" : "#c0b898", "#0b1424"); k.fillRect(-260, 900, 1600, 300);
}
function hwBack(k: C2, p: Pal) {
  // closer rubber trees (tapping panels + cups) and the lalang/resam wall behind the hollow
  for (const [x, w, s] of [[60, 34, 1], [250, 26, 2], [860, 38, 3], [1010, 28, 4], [590, 22, 5], [-80, 30, 6], [1180, 32, 7]] as [number, number, number][]) rubberTree(k, p, x, 1010 + 10 * hash(s), -360, w, (hash(s) - 0.5) * 0.04, s * 31);
  for (let i = 0; i < 40; i++) { const x = -200 + hash(i * 3.3) * 1480; resam(k, p, x, 1060 + hash(i * 1.7) * 30, 120 + 60 * hash(i), 0, 300 + i, FERN(p, i), 1.5); }
  for (let i = 0; i < 90; i++) lalang(k, p, -220 + hash(i * 2.9) * 1520, 1070 + hash(i * 1.3) * 30, 110 + 90 * hash(i), (hash(i * 3) - 0.5) * 0.5, 500 + i, GRASS(p, i), 1.6, 0.5);
}
function hwGround(k: C2, p: Pal) {
  const g = k.createLinearGradient(0, 1040, 0, 2120); g.addColorStop(0, pc(p, "#8a845a", "#080d18")); g.addColorStop(0.3, pc(p, "#7a744c", "#060a14")); g.addColorStop(1, pc(p, "#4a4430", "#020408")); k.fillStyle = g; k.fillRect(-220, 1040, 1520, 1080);
  // the hollow floor: short grass and litter, a bare patch of soil, a few dry rubber leaves (they turn red-brown)
  for (let i = 0; i < 260; i++) { const x = -200 + hash(i * 1.7) * 1480, y = 1060 + hash(i * 2.9) * 260; lalang(k, p, x, y, 18 + 24 * hash(i), (hash(i * 5) - 0.5) * 0.8, 900 + i, GRASS(p, i), 1.2, 0, 4); }
  litter(k, p, -200, 1280, 1070, 1320, 260, 61, 1);
  k.fillStyle = SOIL(p); k.globalAlpha = 0.6; k.beginPath(); k.ellipse(560, 1150, 120, 18, 0.05, 0, TAU); k.fill(); k.globalAlpha = 1;
  dent(k, p, D1[0], D1[1], 120, 30, 11, 1);
  dent(k, p, D2[0], D2[1], 104, 26, 23, 1);
  for (let i = 0; i < 7; i++) root(k, p, -150 + hash(i * 3.1) * 1400, 1140 + hash(i * 1.7) * 160, -150 + hash(i * 5.3) * 1400, 1180 + hash(i * 2.9) * 200, 3 + 4 * hash(i), i);
}
function hwNear(k: C2, p: Pal) {
  const g = k.createLinearGradient(0, 1240, 0, 2140); g.addColorStop(0, pc(p, "rgba(60,52,30,0)", "rgba(2,3,8,0)")); g.addColorStop(0.35, pc(p, "#4a4228", "#02040a")); g.addColorStop(1, pc(p, "#2a2416", "#010206")); k.fillStyle = g; k.fillRect(-260, 1240, 1600, 900);
  for (let i = 0; i < 70; i++) { const x = -240 + hash(i * 4.7) * 1560, y = 1320 + hash(i * 2.1) * 700; lalang(k, p, x, y, 200 + 200 * hash(i), (hash(i * 3) - 0.5) * 0.6, 1300 + i, pc(p, ["#5e5c30", "#6e6a38", "#4e4e28", "#7a7440"][i & 3], "#02050c"), 2.6, 0.6, 9); }
  for (let i = 0; i < 16; i++) resam(k, p, -200 + hash(i * 6.1) * 1480, 1400 + hash(i * 2.7) * 600, 260 + 120 * hash(i), 0, 1400 + i, pc(p, "#3e4c22", "#02050c"), 2.6);
}
/** live grass ring around the hollow (bends at the absence beats); bend = 0..1 lean away from D2 */
function liveGrass(c: C2, p: Pal, t: number, g0: number, bend: number) {
  for (let i = 0; i < 26; i++) { // behind the dents, around the hollow rim
    const x = 160 + i * 34 + 14 * hash(i * 2.2), y = HG - 22 + 14 * hash(i * 3.1), near2 = gs((x - D2[0]) / 120, 1), lean = bend * near2 * Math.sign(x - D2[0] || 1) * 0.55;
    lalang(c, p, x, y, 90 + 60 * hash(i * 1.3), 0.14 * Math.sin(t * 0.9 + i * 0.7) * (0.5 + g0) + lean, 2000 + i, GRASS(p, i + 2), 1.5, 0.45);
  }
  for (let i = 0; i < 6; i++) { const x = D2[0] - 150 + i * 60, y = D2[1] + 22 + 6 * hash(i), side = Math.sign(x - D2[0] || 1), lean = bend * side * (0.6 + 0.3 * hash(i)); // the tufts right at the empty spot's edge
    lalang(c, p, x, y, 56 + 26 * hash(i * 2.7), 0.1 * Math.sin(t * 1.1 + i) * (0.5 + g0) + lean, 2100 + i, GRASS(p, i), 1.4, 0, 6); }
  for (let i = 0; i < 6; i++) resam(c, p, 120 + i * 170 + 40 * hash(i * 9), HG + 70 + 30 * hash(i * 4), 120 + 40 * hash(i), 0.1 * Math.sin(t * 0.7 + i * 1.4) * (0.5 + g0), 2200 + i, FERN(p, i + 1), 1.6);
}
export type HollowO = { tod: Tod; man?: "curl" | "seated" | "none"; glow?: number; bend?: number; breath?: number; torchesFar?: number; dew?: number; head?: number; kneel?: number; manH?: number };
/** the hollow, pure function of t. glow 0..1 (dark-pass emissive part; pair with hollowLights), bend 0..1 (grass at D2 leans away). */
export function drawHollow(c: C2, p: Pal, L: LayerFn, t: number, o: HollowO) {
  const night = o.tod === "night", cr = cricketsOn(Math.max(0, t)), ms = mist(Math.max(0, t)), g0 = gust(t), gl = o.glow ?? 0, bend = o.bend ?? 0, dew = o.dew ?? (night ? 0 : 1);
  // sky + far estate (blurred cache) + live: moon / sun glow, a bat or birds, far torches on the ridge path
  L(0.35); cachedBlur(c, p, "h18_hw_far_" + o.tod, -260, -260, 1600, 1460, 0.4, 2.5, (k) => hwFar(k, p, o.tod));
  if (night) { if (DK(p)) { glowDot(c, 930, 170, 200, 0.16, "180,200,255"); c.fillStyle = "rgba(220,228,250,0.9)"; c.beginPath(); c.arc(930, 170, 22, 0.5, Math.PI + 0.8); c.arc(921, 165, 19, Math.PI + 0.8, 0.5, true); c.fill(); }
    { const q = fmod((t + 3.2) / 8, 1); flyer(c, lerp(-100, 1180, q), 560 - 60 * Math.sin(q * 7), 10, 0.5 + 0.5 * Math.sin(t * 12), pc(p, "#1a1c16", "#020308")); } // bat
    const tf = o.torchesFar ?? 0; if (tf > 0.01) for (let i = 0; i < 6; i++) { const x = fmod(-140 + i * 210 + t * (34 + 6 * hash(i)), 1500) - 200, y = 745 + 12 * Math.sin(x * 0.01 + i); if (DK(p)) { glowDot(c, x, y, 34, 0.9 * tf * (0.85 + 0.15 * Math.sin(t * 5 + i)), "255,236,200"); c.save(); c.translate(x, y); c.rotate(0.35 + 0.3 * Math.sin(t * 0.6 + i)); c.scale(1, 0.3); glowDot(c, 90, 0, 120, 0.35 * tf, "255,236,200"); c.restore(); } }
  } else { if (DK(p)) glowDot(c, 120, 520, 420, 0.18, "255,220,170"); for (let i = 0; i < 4; i++) { const q = fmod((t + i * 2.3) / 9, 1); flyer(c, lerp(1200, -120, q), 380 + i * 40 + 30 * Math.sin(q * 6 + i), 8 + 2 * i, 0.5 + 0.5 * Math.sin(t * 9 + i), pc(p, "#3a3028", "#04060e")); } }
  fogBand(c, p, 880, 70, (lit(p) ? 0.36 : 0.42) * (0.6 + ms), t, 3, -260, 1340);
  // back trees + lalang wall (cache) + live plumes swaying, fireflies, moths
  L(0.65); cached(c, p, "h18_hw_back", -260, -380, 1600, 1520, 0.5, (k) => hwBack(k, p));
  for (let i = 0; i < 14; i++) { const x = -120 + i * 96 + 30 * hash(i * 7), y = 1060 + 20 * hash(i); lalang(c, p, x, y, 150 + 60 * hash(i * 2), 0.18 * Math.sin(t * 0.8 + i * 0.9) * (0.5 + g0), 3000 + i, GRASS(p, i + 1), 1.6, 0.9, 5); }
  if (night) fireflies(c, t, 12, -80, 1160, 820, 1060, 7, 0.35 + 0.65 * cr, 11);
  fogBand(c, p, 1050, 60, (lit(p) ? 0.26 : 0.34) * (0.6 + ms), t * 1.2, 7, -260, 1340);
  // the hollow ground with both dents (cache, full res: the camera pushes in on it)
  L(1); cached(c, p, "h18_hw_gnd", -220, 1040, 1520, 1080, 1, (k) => hwGround(k, p));
  // THE GLOW: low, soft, warm, flat on the empty spot (dark pass only; the light map carries the rest). Never shaped.
  if (gl > 0.005 && DK(p)) { lowGlow(c, D2[0], D2[1] - 6, 190, 60, 0.34 * gl, "255,196,140"); lowGlow(c, D2[0], D2[1] - 4, 80, 22, 0.42 * gl, "255,214,170"); }
  // dew on the pressed blades (morning)
  if (dew > 0.01) for (let i = 0; i < 28; i++) { const [cx, cy] = i % 2 ? D2 : D1, a = hash(i * 3.7) * TAU, r = 0.2 + 0.75 * hash(i * 1.9), x = cx + Math.cos(a) * 110 * r, y = cy + Math.sin(a) * 26 * r, gli = Math.pow(pos(Math.sin(t * 1.3 + i * 2.1)), 6);
    c.fillStyle = pc(p, `rgba(255,255,250,${(0.55 + 0.45 * gli) * dew})`, `rgba(170,190,230,${(0.3 + 0.6 * gli) * dew})`); c.beginPath(); c.arc(x, y, 1.3 + 1.6 * gli, 0, TAU); c.fill(); }
  // he sits in D1 (or nobody: both spots empty)
  const man = o.man ?? "curl", mh = o.manH ?? MAN.h;
  if (man !== "none") {
    groundShadow(c, p, MAN.x + 40, MAN.y + 2, 0.2 * mh, 0.03 * mh, 0.45);
    const br = o.breath ?? (t * TAU) / 3.4;
    if (man === "curl") pakcik(c, p, MAN.x, MAN.y, mh, curlPose(t, { breath: br, head: o.head }), t);
    else pakcik(c, p, MAN.x, MAN.y, mh, { dir: 1, posture: "kneesUp", lean: 0.16, head: o.head ?? 0.18, eye: 0.25, curlF: 0.5, curlB: 0.5, breath: br, idle: { t, seed: PAKCIK_SEED, amount: 0.35 } }, t);
  }
  if ((o.kneel ?? 0) > 0) { // a villager kneels beside him, on the side away from the empty spot (found, morning)
    const kx = MAN.x - 210, k0 = settle(t, (o.kneel ?? 0), (o.kneel ?? 0) + 0.6, 0, 1, 0.05);
    groundShadow(c, p, kx, HG + 14, 90, 14, 0.4);
    penduduk(c, p, kx, HG + 12, sizeFor("adult", "wide") * 0.92, p.fig, { dir: 1, posture: "kneel", lean: 0.1 + 0.08 * k0, head: 0.24, gripF: "open", curlF: 0.4, reachF: [kx + 140 + 25 * k0, HG - 120 + 6 * k0], idle: { t, seed: 27, amount: 0.3 } }, { t, seed: 27, act: "stand" });
  }
  liveGrass(c, p, t, g0, bend);
  // life on the hollow floor: frog, cricket, ants on a root, a web between two lalang stalks, moths, falling rubber leaves
  frog(c, p, 900, HG + 70, 1, t, cr); cricket(c, p, 250, HG + 120, 20, cr * Math.pow(pos(Math.sin(t * 9)), 2), -0.15);
  for (let i = 0; i < 9; i++) { const q = fmod(t * 0.05 + i / 9, 1); ant(c, lerp(40, 360, q), HG + 180 + 30 * Math.sin(q * 5), 2.4, 0.1, pc(p, "#2a1810", "#03040a")); }
  web(c, p, 980, HG - 60, 44, t, night ? 0.5 : 0.9, dew);
  if (night) for (let m = 0; m < 4; m++) { const a = t * (1.1 + 0.2 * m) + m * 2; moth(c, p, 640 + Math.cos(a) * 160, 760 + Math.sin(a * 1.3) * 60, 4.5, 0.5 + 0.5 * Math.sin(t * 22 + m), Math.sin(a) * 0.6); }
  for (let i = 0; i < 4; i++) fallLeaf(c, p, t, i, 0, 1080, 300, HG + 60, 7 + 2 * hash(i), 22);
  fogBand(c, p, HG + 60, 70, (lit(p) ? 0.2 : 0.26) * (0.6 + ms), t * 0.7, 11, -260, 1340);
  // near grass + resam (cache) + live near tufts swaying, a firefly or two up close
  L(1.25); cached(c, p, "h18_hw_near", -260, 1240, 1600, 900, 0.45, (k) => hwNear(k, p));
  for (let i = 0; i < 9; i++) { const x = -100 + i * 150 + 40 * hash(i * 5), y = 1700 + 160 * hash(i * 3); lalang(c, p, x, y, 300 + 160 * hash(i), 0.1 * Math.sin(t * 0.8 + i) * (0.5 + g0), 4000 + i, pc(p, "#4e4e28", "#02050c"), 2.8, 0.7, 7); }
  if (night) fireflies(c, t, 5, 0, 1080, 1250, 1500, 19, 0.4 + 0.6 * cr, 16);
  fg(c, p, L, () => { lalang(c, p, -20, 1900, 900, 0.25 + 0.05 * Math.sin(t * 0.6), 4101, p.fig, 8, 0, 5); lalang(c, p, 1110, 1950, 760, -0.25 + 0.05 * Math.sin(t * 0.7), 4102, p.fig, 8, 0, 5); }, 8);
}
/** lights for the hollow: moon (night) or low sun (morning) + the warm glow on D2 + optional torch passing */
export function hollowLights(t: number, o: { tod: Tod; glow?: number }): Light[] {
  const gl = o.glow ?? 0;
  const base = o.tod === "night"
    ? [spot(930, 170, 900, 0.12, MOON), spot(560, 1000, 560, 0.3, MOON), spot(540, 1650, 800, 0.06, MOON)]
    : [spot(120, 520, 1500, 0.5, SUNRISE), spot(560, 1080, 700, 0.35, SUNRISE), spot(540, 1700, 900, 0.18, SUNRISE), { k: "cone" as const, ox: -200, oy: 200, tx: 620, ty: 1100, w: 190, r: 240, i: 0.35, col: SUNRISE, beam: 0.8 }];
  if (gl > 0.005) base.push(spot(D2[0], D2[1] - 10, 230, 0.32 * gl, EMBER), spot(D2[0] - 120, D2[1] - 140, 300, 0.12 * gl, EMBER));
  return base;
}

// ================================================================== 1 HOOK (0-5.65): night, the hollow: him curled in one spot, the second spot empty beside him,
// mist, fireflies, a faint warm glow on the empty spot. [jaga] the glow pulses once and the grass beside him bends. Pure function of t.
const [HA, HB] = SHOT_RANGE("hook"), JAGA = CUE("jaga");
export const HOOK_CAM0: Cam = { z: 1.06, cx: 548, cy: 990, rot: 0 };
export const HOOK_AMB = 0.08;
const hookGlow = (t: number) => 0.55 + 0.08 * Math.sin(t * 0.9) + 0.06 * Math.sin(t * 2.3 + 1) + 0.6 * gs(t - JAGA - 0.15, 0.32);
const hookBend = (t: number) => gs(t - JAGA - 0.45, 0.45);
export function drawBelukarHook(c: C2, p: Pal, L: LayerFn, t: number) {
  drawHollow(c, p, L, t, { tod: "night", man: "curl", glow: hookGlow(t), bend: hookBend(t) });
}
export const hookLights = (t: number): Light[] => hollowLights(t, { tod: "night", glow: hookGlow(t) });
export const hookAmb = (t: number) => HOOK_AMB + 0.015 * gs(t - JAGA - 0.15, 0.32);
export const hookCam = (t: number): Cam => ({ z: move(t, 0, HB, HOOK_CAM0.z, 1.14), cx: move(t, 0, HB, HOOK_CAM0.cx, 575), cy: move(t, 0, HB, HOOK_CAM0.cy, 1010), rot: 0 });
function hookShot(): Shot {
  return { name: "hook", a: HA, b: HB, dust: 0.3, draw: (c, p, _u, t, L) => drawBelukarHook(c, p, L, t), lights: (_u, t) => hookLights(t), amb: (_u, t) => hookAmb(t), cam: (_u, t) => hookCam(t) };
}

// ================================================================== 2 ELDER (5.65-10.0): evening at a Kedah kampung house (rumah panggung, rubber trees, padi edge,
// Gunung Jerai far): his empty chair on the serambi, selipar at the steps, family looking out. [pulang] the padi field at sunset: the sun
// sinks behind Jerai, the empty chair against it; a window lights up.
const [EA, EB] = SHOT_RANGE("elder"), E_PU = snap(CUE("pulang"));
const R_GY = 1180, R_FY = 990;
function jerai(k: C2, p: Pal, y: number, col: string) {
  k.fillStyle = col; k.beginPath(); k.moveTo(-260, y + 60);
  for (let x = -260; x <= 1340; x += 12) k.lineTo(x, y - 260 * Math.exp(-Math.pow((x - 640) / 300, 2)) - 70 * Math.exp(-Math.pow((x - 300) / 200, 2)) + 6 * Math.sin(x * 0.07) + 4 * hash(x));
  k.lineTo(1340, y + 60); k.closePath(); k.fill();
}
function padi(k: C2, p: Pal, y0: number, y1: number, seed: number, n = 1400) {
  k.fillStyle = pc(p, "#9aa45a", "#0a1626"); k.fillRect(-260, y0, 1600, y1 - y0);
  for (let i = 0; i < 9; i++) { const yy = lerp(y0, y1, Math.pow(i / 9, 1.6)); k.fillStyle = pc(p, "#7e8846", "#08121f"); k.fillRect(-260, yy, 1600, 2 + i * 0.6); } // batas (bunds)
  for (let i = 0; i < n; i++) { const y = lerp(y0, y1, Math.pow(hash(i * 2.7 + seed), 1.5)), x = -260 + hash(i * 1.3 + seed) * 1600, s = 2 + 10 * (y - y0) / (y1 - y0); k.strokeStyle = pc(p, i % 3 ? "#6e7a3a" : "#b4b46a", "#06101c"); k.lineWidth = Math.max(1, s * 0.18); k.beginPath(); k.moveTo(x, y); k.lineTo(x - s * 0.3, y - s); k.moveTo(x, y); k.lineTo(x + s * 0.3, y - s * 0.9); k.stroke(); }
}
function kedahHouse(k: C2, p: Pal) {
  // sky (evening), Jerai far, rubber trees + coconut palms, padi edge on the right, the yard
  const g = k.createLinearGradient(0, -200, 0, 1100); g.addColorStop(0, pc(p, "#7a7a90", "#0e1430")); g.addColorStop(0.55, pc(p, "#e0a882", "#2a1c34")); g.addColorStop(1, pc(p, "#f2cc98", "#3a2834")); k.fillStyle = g; k.fillRect(-200, -200, 1480, 1400);
  jerai(k, p, 900, pc(p, "#9a8a90", "#121a30"));
  for (let i = 0; i < 26; i++) { const x = 560 + hash(i * 2.1) * 760; rubberTree(k, p, x, 990, 360 + 120 * hash(i), 8 + 8 * hash(i * 3), (hash(i) - 0.5) * 0.04, 70 + i, { panel: false, detail: 0, col: pc(p, "#6e6658", "#070b16") }); }
  for (let i = 0; i < 16; i++) crown(k, 540 + hash(i * 1.7) * 800, 340 + hash(i * 2.3) * 220, 70 + 40 * hash(i * 3.1), 80 + i * 9, pc(p, ["#5e6448", "#6a7050", "#525a3e"][i % 3], "#050a14"));
  for (let i = 0; i < 4; i++) { const x = -60 + i * 190, h = 420 + 120 * hash(i); k.strokeStyle = pc(p, "#5a5048", "#05080f"); k.lineWidth = 9; k.beginPath(); k.moveTo(x, 1000); k.quadraticCurveTo(x + 20, 1000 - h * 0.5, x + 30, 1000 - h); k.stroke(); k.fillStyle = pc(p, "#4a5038", "#04070e"); for (let j = 0; j < 8; j++) { const a = (j / 8) * TAU; k.beginPath(); k.ellipse(x + 30 + Math.cos(a) * 50, 1000 - h + Math.sin(a) * 20 + 14, 56, 9, a, 0, TAU); k.fill(); } }
  padi(k, p, 990, 1060, 7);
  k.fillStyle = pc(p, "#a08060", "#070a12"); k.fillRect(-200, 1040, 1480, 1000); // yard
  // the house: concrete footings, stilts, plank walls, louvred windows, door, zinc gable roof; serambi (verandah) on the left, stairs
  k.fillStyle = shade(p, 0.55); k.fillRect(30, R_FY, 760, R_GY - R_FY);
  k.strokeStyle = WOOD2(p); k.lineWidth = 12; k.beginPath(); for (const x of [40, 190, 330, 480, 630, 780]) { k.moveTo(x, R_FY); k.lineTo(x, R_GY - 22); } k.stroke();
  k.fillStyle = pc(p, "#b8b0a0", "#141c2c"); for (const x of [40, 190, 330, 480, 630, 780]) k.fillRect(x - 12, R_GY - 24, 24, 26); // concrete footings
  k.lineWidth = 4; k.beginPath(); for (let i = 0; i < 4; i++) { const x0 = [40, 330, 480, 630][i], x1 = [190, 480, 630, 780][i]; k.moveTo(x0, R_FY + 30); k.lineTo(x1, R_GY - 40); } k.stroke();
  k.fillStyle = WOOD2(p); k.fillRect(20, R_FY - 12, 780, 16);
  k.fillStyle = WOOD(p); k.fillRect(330, 760, 460, R_FY - 760); if (lit(p)) { k.strokeStyle = "rgba(50,30,14,0.45)"; k.lineWidth = 1; k.beginPath(); for (let y = 770; y < R_FY; y += 10) { k.moveTo(330, y); k.lineTo(790, y); } k.stroke(); k.strokeStyle = p.ink; k.lineWidth = 2; k.strokeRect(330, 760, 460, R_FY - 760); }
  for (const wx of [500, 650]) { k.fillStyle = pc(p, "#3a2a1a", "#05080f"); k.fillRect(wx, 810, 100, 120); k.strokeStyle = pc(p, "#c8b088", "#1c2640"); k.lineWidth = 2; k.beginPath(); for (let j = 1; j < 8; j++) { k.moveTo(wx + 3, 810 + j * 15); k.lineTo(wx + 97, 808 + j * 15); } k.stroke(); k.strokeStyle = WOOD2(p); k.lineWidth = 4; k.strokeRect(wx, 810, 100, 120); }
  k.fillStyle = pc(p, "#2a1e14", "#04060c"); k.fillRect(345, 790, 90, R_FY - 790); k.strokeStyle = WOOD2(p); k.lineWidth = 4; k.strokeRect(345, 790, 90, R_FY - 790); // open door (dark inside)
  k.fillStyle = ZINC(p); k.beginPath(); k.moveTo(300, 780); k.lineTo(410, 590); k.lineTo(720, 590); k.lineTo(830, 780); k.closePath(); k.fill();
  k.save(); k.clip(); k.strokeStyle = pc(p, "rgba(60,58,50,0.45)", "rgba(0,0,0,0.35)"); k.lineWidth = 1.2; k.beginPath(); for (let x = 300; x < 830; x += 8) { k.moveTo(x, 782); k.lineTo(x + (x - 565) * 0.05, 590); } k.stroke(); k.fillStyle = RUST(p); k.globalAlpha = 0.45; for (let i = 0; i < 9; i++) k.fillRect(300 + hash(i * 2.2) * 530, 590 + 190 * hash(i), 8 + 14 * hash(i * 3), 40 + 80 * hash(i * 4)); k.globalAlpha = 1; k.restore();
  // gable end with a ventilation fretwork (kerawang) on the right
  k.fillStyle = WOOD(p); k.beginPath(); k.moveTo(720, 590); k.lineTo(830, 780); k.lineTo(790, 780); k.lineTo(790, 760); k.closePath(); k.fill();
  k.strokeStyle = WOOD2(p); k.lineWidth = 5; k.beginPath(); k.moveTo(300, 782); k.lineTo(830, 782); k.stroke();
  // serambi
  k.fillStyle = WOOD(p); k.fillRect(20, R_FY - 14, 320, 14);
  k.fillStyle = ZINC(p); k.beginPath(); k.moveTo(332, 790); k.lineTo(0, 840); k.lineTo(0, 856); k.lineTo(332, 808); k.fill();
  k.strokeStyle = WOOD2(p); k.lineWidth = 8; k.beginPath(); for (const x of [30, 180, 326]) { k.moveTo(x, R_FY - 14); k.lineTo(x, 840 - (x / 332) * 40); } k.stroke();
  k.lineWidth = 5; k.beginPath(); k.moveTo(20, 920); k.lineTo(140, 920); k.moveTo(230, 920); k.lineTo(330, 920); k.stroke(); k.lineWidth = 3; k.beginPath(); for (let x = 30; x < 330; x += 13) { if (x > 140 && x < 230) continue; k.moveTo(x, 920); k.lineTo(x, R_FY - 14); } k.stroke();
  // stairs from the serambi gap down to the yard (concrete bottom step)
  for (let i = 0; i < 6; i++) { const q = i / 5, y = lerp(R_FY, R_GY - 14, q), w = lerp(84, 116, q); k.fillStyle = i === 5 ? pc(p, "#b8b0a0", "#141c2c") : WOOD(p); k.fillRect(185 - w / 2, y, w, 10); if (lit(p)) { k.strokeStyle = p.ink; k.lineWidth = 1.2; k.strokeRect(185 - w / 2, y, w, 10); } }
  k.strokeStyle = WOOD2(p); k.lineWidth = 6; k.beginPath(); k.moveTo(143, R_FY); k.lineTo(127, R_GY); k.moveTo(227, R_FY); k.lineTo(243, R_GY); k.stroke();
  // yard: tempayan (water jar) by the stairs, a banana plant, the sandy path, lalang edges, a motorcycle? no: keep only kampung staples
  { const x = 300, s = 0.9; k.fillStyle = pc(p, "#6a4a30", "#0a0c16"); k.beginPath(); k.ellipse(x, R_GY - 34 * s, 30 * s, 36 * s, 0, 0, TAU); k.fill(); k.fillStyle = pc(p, "#4a3220", "#05070d"); k.fillRect(x - 18 * s, R_GY - 72 * s, 36 * s, 8 * s); if (lit(p)) { k.strokeStyle = "rgba(255,230,190,0.4)"; k.lineWidth = 2; k.beginPath(); k.arc(x - 8 * s, R_GY - 40 * s, 20 * s, 3.4, 4.4); k.stroke(); } }
  k.fillStyle = pc(p, "#c8a878", "#0e1220"); k.beginPath(); k.moveTo(130, R_GY); k.lineTo(240, R_GY); k.quadraticCurveTo(420, 1500, 760, 2000); k.lineTo(140, 2000); k.quadraticCurveTo(160, 1500, 130, R_GY); k.fill();
  for (let i = 0; i < 260; i++) { k.fillStyle = pc(p, "rgba(60,40,20,0.3)", "rgba(0,0,0,0.3)"); k.fillRect(-200 + hash(i * 3.3) * 1480, R_GY + hash(i * 1.7) * 800, 3, 2); }
  { const x = 960, y = R_GY + 30; k.strokeStyle = pc(p, "#6a7a3a", "#060c16"); k.lineWidth = 16; k.beginPath(); k.moveTo(x, y); k.lineTo(x - 6, y - 260); k.stroke(); for (let j = 0; j < 6; j++) leafS(k, x - 6, y - 250 + j * 12, 200 + 40 * hash(j), -Math.PI / 2 + (j - 2.5) * 0.5, 40, FERN(p, j)); }
  for (let i = 0; i < 40; i++) lalang(k, p, -200 + hash(i * 2.9) * 1480, R_GY + 30 + hash(i * 1.3) * 700, 40 + 60 * hash(i), (hash(i * 3) - 0.5) * 0.4, 4000 + i, GRASS(p, i), 1.8);
  // under the house: a firewood stack, stones; leaf litter + coconut husks in the yard
  for (let i = 0; i < 14; i++) { k.fillStyle = i % 2 ? WOOD(p) : WOOD2(p); k.beginPath(); k.ellipse(560 + (i % 7) * 22, R_GY - 14 - Math.floor(i / 7) * 16, 12, 8, 0, 0, TAU); k.fill(); k.fillRect(470, R_GY - 22 - Math.floor(i / 7) * 16, 90, 2); }
  litter(k, p, -200, 1280, R_GY + 10, 1900, 260, 91, 1.1);
  for (let i = 0; i < 4; i++) { const x = 620 + i * 140 + 40 * hash(i), y = R_GY + 260 + 160 * hash(i * 3); k.fillStyle = pc(p, "#7a5a38", "#0a0c16"); k.beginPath(); k.ellipse(x, y, 22, 14, hash(i) * 2, 0, TAU); k.fill(); if (lit(p)) { k.strokeStyle = "rgba(40,24,12,0.5)"; k.lineWidth = 1; k.beginPath(); for (let j = 0; j < 5; j++) { k.moveTo(x - 18, y - 6 + j * 3); k.lineTo(x + 18, y - 8 + j * 3); } k.stroke(); } }
  for (let i = 0; i < 12; i++) { k.fillStyle = pc(p, "#9a9284", "#10141e"); k.beginPath(); k.ellipse(-150 + hash(i * 4.1) * 1400, R_GY + 80 + hash(i * 2.3) * 700, 8 + 8 * hash(i), 5 + 4 * hash(i), 0, 0, TAU); k.fill(); }
  // HIS EMPTY CHAIR on the serambi (wooden kampung chair) + selipar at the foot of the stairs
  chair(k, p, 80, R_FY - 14, 1);
  selipar(k, p, 168, R_GY - 4, 34, p.fig, { t: 0, ang: -0.05 }); selipar(k, p, 206, R_GY - 2, 34, p.fig, { t: 0, ang: 0.08, seed: 2 });
}
/** a simple wooden kampung chair, side view, (x, y) = floor under its back legs, s = scale (1 = 150 px tall back) */
export function chair(k: C2, p: Pal, x: number, y: number, s: number, rim = false) {
  const W1 = rim ? pc(p, "#6a4a2c", "#0b111f") : WOOD2(p); k.strokeStyle = W1; k.lineCap = "round";
  k.lineWidth = 7 * s; k.beginPath(); k.moveTo(x, y); k.lineTo(x - 6 * s, y - 150 * s); k.moveTo(x + 70 * s, y); k.lineTo(x + 70 * s, y - 70 * s); k.moveTo(x + 6 * s, y - 2 * s); k.lineTo(x + 14 * s, y); k.stroke();
  k.lineWidth = 9 * s; k.beginPath(); k.moveTo(x - 2 * s, y - 70 * s); k.lineTo(x + 76 * s, y - 70 * s); k.stroke(); // seat
  k.lineWidth = 5 * s; k.beginPath(); k.moveTo(x - 4 * s, y - 110 * s); k.lineTo(x - 5 * s, y - 140 * s); k.moveTo(x - 3 * s, y - 100 * s); k.lineTo(x + 40 * s, y - 100 * s); k.lineTo(x + 70 * s, y - 70 * s); k.stroke(); // back slat + arm
  k.lineWidth = 3 * s; k.beginPath(); k.moveTo(x, y - 30 * s); k.lineTo(x + 70 * s, y - 30 * s); k.stroke(); // rung
  if (lit(p)) { k.strokeStyle = rim ? "rgba(255,206,150,0.8)" : "rgba(255,240,210,0.35)"; k.lineWidth = rim ? 2.5 : 1.5; k.beginPath(); k.moveTo(x, y - 73 * s); k.lineTo(x + 74 * s, y - 73 * s); if (rim) { k.moveTo(x + 3 * s, y); k.lineTo(x - 3 * s, y - 150 * s); k.moveTo(x + 73 * s, y); k.lineTo(x + 73 * s, y - 70 * s); k.moveTo(x - 1 * s, y - 103 * s); k.lineTo(x + 41 * s, y - 103 * s); k.lineTo(x + 72 * s, y - 73 * s); } k.stroke(); }
}
const FAM_H = 230;
/** the house set is drawn 1.45x about its yard point so people read at a decent size */
const HSC = (c: C2) => { c.translate(300, 1180); c.scale(1.45, 1.45); c.translate(-300, -1180); };
function drawElderHouse(c: C2, p: Pal, t: number, L: LayerFn) {
  const g0 = gust(t);
  L(0.9); HSC(c); cached(c, p, "h18_kedah_house", -200, -200, 1480, 2240, 0.75, (k) => kedahHouse(k, p));
  if (DK(p)) glowDot(c, 1000, 700, 380, 0.22, "255,170,110"); // low sun glow beyond the rubber trees
  for (let i = 0; i < 3; i++) { const q = fmod((t + i * 2.7) / 8, 1); flyer(c, lerp(1150, -120, q), 300 + i * 50 + 30 * Math.sin(q * 7 + i), 10 + 2 * i, 0.5 + 0.5 * Math.sin(t * 8 + i * 2), pc(p, "#3a3028", "#04060e")); } // birds home to roost
  // swiftlets / bats over the padi, smoke from a far kitchen fire
  for (let i = 0; i < 5; i++) { const a = t * (0.9 + 0.2 * i) + i * 1.3; flyer(c, 900 + Math.cos(a) * 140, 560 + Math.sin(a * 1.4) * 40, 5, 0.5 + 0.5 * Math.sin(t * 16 + i), pc(p, "#2a2420", "#03050b")); }
  for (let i = 0; i < 6; i++) { const q = fmod(t * 0.08 + i / 6, 1); puff(c, p, 1040 + 30 * Math.sin(q * 5 + i) + q * 60, 900 - q * 420, 30 + 60 * q, 0.22 * (1 - q)); }
  // the family at the top of the stairs / on the serambi, looking out toward the road (left)
  L(0.95); HSC(c);
  const look = settle(t, EA + 0.4, EA + 1.6, 0, 1, 0.05);
  kawan(c, p, 262, R_FY - 14, FAM_H, p.fig, { dir: -1, head: -0.05 + 0.06 * look, idle: { t, seed: 12, amount: 0.5 } }, { t, seed: 12, act: "stand" });
  groundShadow(c, p, 470, R_GY + 46, 0.15 * FAM_H, 0.02 * FAM_H, 0.4);
  penduduk(c, p, 470, R_GY + 44, FAM_H * 1.04, p.fig, { dir: -1, head: -0.08, idle: { t, seed: 16, amount: 0.5 } }, { t, seed: 16, act: "cupEar" });
  // chickens pecking in the yard, a cat on the bottom step, lalang + banana leaves swaying
  for (let i = 0; i < 3; i++) { const x = 620 + i * 90 + 20 * Math.sin(t * 0.3 + i), y = R_GY + 120 + 30 * i, pk = Math.pow(pos(Math.sin(t * 2.4 + i * 1.7)), 4); c.fillStyle = pc(p, ["#8a5a30", "#c8b898", "#3a2a20"][i], "#04060c"); c.beginPath(); c.ellipse(x, y - 22, 22, 15, -0.2, 0, TAU); c.fill(); c.beginPath(); c.arc(x + 18, y - 34 + 14 * pk, 8, 0, TAU); c.fill(); c.beginPath(); c.moveTo(x - 20, y - 26); c.lineTo(x - 38, y - 44); c.lineTo(x - 28, y - 20); c.fill(); c.strokeStyle = c.fillStyle as string; c.lineWidth = 2.4; c.beginPath(); c.moveTo(x - 4, y - 10); c.lineTo(x - 6, y); c.moveTo(x + 4, y - 10); c.lineTo(x + 6, y); c.stroke(); c.fillStyle = pc(p, "#c03020", "#140810"); c.beginPath(); c.arc(x + 18, y - 42 + 14 * pk, 3.5, 0, TAU); c.fill(); }
  { const x = 238, y = R_GY - 14, tl = Math.sin(t * 1.1); c.fillStyle = pc(p, "#3a3028", "#04060c"); c.beginPath(); c.ellipse(x, y - 14, 16, 12, 0, 0, TAU); c.fill(); c.beginPath(); c.arc(x - 12, y - 28, 9, 0, TAU); c.fill(); c.beginPath(); c.moveTo(x - 19, y - 33); c.lineTo(x - 18, y - 44); c.lineTo(x - 13, y - 36); c.moveTo(x - 9, y - 36); c.lineTo(x - 6, y - 46); c.lineTo(x - 3, y - 33); c.fill(); c.strokeStyle = c.fillStyle as string; c.lineWidth = 4; c.beginPath(); c.moveTo(x + 14, y - 6); c.quadraticCurveTo(x + 32, y - 6 + 4 * tl, x + 30, y - 24 + 6 * tl); c.stroke(); }
  for (let i = 0; i < 6; i++) leafS(c, 954, R_GY - 220 + i * 12, 200 + 40 * hash(i), -Math.PI / 2 + (i - 2.5) * 0.5 + 0.06 * Math.sin(t * 0.9 + i) * (0.5 + g0), 40, FERN(p, i));
  for (let i = 0; i < 12; i++) lalang(c, p, 520 + i * 50, R_GY + 40 + 20 * hash(i), 60 + 30 * hash(i * 2), 0.14 * Math.sin(t * 1.1 + i) * (0.5 + g0), 4500 + i, GRASS(p, i), 1.6, 0.5);
  for (let i = 0; i < 5; i++) { const q = fmod(t * 0.15 + i / 5, 1), a = t * 2 + i; c.fillStyle = pc(p, "#2a2018", "#020308"); c.beginPath(); c.arc(200 + 40 * Math.cos(a), 700 + 20 * Math.sin(a * 1.3) - q * 6, 1.6, 0, TAU); c.fill(); } // gnats under the eave
  fogBand(c, p, 1000, 50, lit(p) ? 0.18 : 0.24, t, 4, -200, 1280);
  L(1.3); for (let i = 0; i < 22; i++) lalang(c, p, -100 + i * 60, 1960 + 30 * hash(i), 180 + 80 * hash(i * 2), 0.08 * Math.sin(t * 0.8 + i) * (0.5 + g0), 4600 + i, pc(p, "#4a4428", "#030509"), 3, 0.6);
  fg(c, p, L, () => { for (let i = 0; i < 4; i++) leafS(c, 1120, 1500 + i * 70, 260, Math.PI + 0.4 + i * 0.16 + 0.04 * Math.sin(t * 0.8 + i), 34, p.fig); }, 8);
}
const SUNX = 880;
const sunY = (t: number) => move(t, E_PU - 0.4, EB + 0.3, 740, 880);
function drawSunset(c: C2, p: Pal, t: number, L: LayerFn) {
  const g0 = gust(t), sy = sunY(t), dim = sst(E_PU, EB, t);
  L(0.5); // the sun sinking behind Jerai (drawn between the sky and the mountain: sky cache below has the mountain, so draw sun first)
  cached(c, p, "h18_sunset_sky", -200, -200, 1480, 1300, 0.5, (k) => { const g = k.createLinearGradient(0, -200, 0, 1100); g.addColorStop(0, pc(p, "#6a6a88", "#0c1230")); g.addColorStop(0.6, pc(p, "#e09070", "#2c1a30")); g.addColorStop(1, pc(p, "#f4c080", "#40282e")); k.fillStyle = g; k.fillRect(-200, -200, 1480, 1300); });
  if (DK(p)) { glowDot(c, SUNX, sy, 360, 0.5 * (1 - 0.6 * dim), "255,170,100"); c.fillStyle = `rgba(255,214,160,${0.95 - 0.3 * dim})`; c.beginPath(); c.arc(SUNX, sy, 40, 0, TAU); c.fill(); }
  else { c.fillStyle = "#fff4d8"; c.beginPath(); c.arc(SUNX, sy, 40, 0, TAU); c.fill(); }
  for (let i = 0; i < 5; i++) { c.fillStyle = pc(p, "rgba(220,140,120,0.5)", "rgba(60,30,50,0.5)"); c.beginPath(); c.ellipse(fmod(200 + i * 260 + t * 6, 1500) - 200, 600 + i * 50, 140, 8, 0, 0, TAU); c.fill(); } // cloud streaks
  L(0.7); cached(c, p, "h18_sunset_land", -200, 600, 1480, 1600, 0.5, (k) => { jerai(k, p, 960, pc(p, "#7a6070", "#0c1428")); padi(k, p, 1010, 2200, 13, 4200); k.fillStyle = pc(p, "#e8b080", "#2a2034"); k.fillRect(-200, 1100, 1480, 26); k.fillStyle = pc(p, "#d89870", "#221a30"); k.fillRect(-200, 1180, 1480, 18); });
  if (DK(p)) { c.save(); c.translate(SUNX, 1112); c.scale(3, 0.12); glowDot(c, 0, 0, 120, 0.4 * (1 - 0.7 * dim), "255,180,120"); c.restore(); }
  // egrets lifting off the padi, swiftlets, the far house's window lights up at [pulang]
  for (let i = 0; i < 4; i++) { const q = fmod((t - E_PU) / 7 + i * 0.23, 1); flyer(c, lerp(1100, 300, q) + i * 30, 1000 - q * 300 - i * 20, 12, 0.5 + 0.5 * Math.sin(t * 6 + i), pc(p, "#f4f0e4", "#2a3450")); }
  for (let i = 0; i < 6; i++) { const a = t * (1.1 + 0.2 * i) + i; flyer(c, 800 + Math.cos(a) * 200, 760 + Math.sin(a * 1.3) * 60, 5, 0.5 + 0.5 * Math.sin(t * 14 + i), pc(p, "#2a2420", "#03050b")); }
  { const on = sst(E_PU + 0.4, E_PU + 1.0, t); c.fillStyle = pc(p, "#5a4a40", "#070b16"); c.fillRect(930, 980, 70, 34); c.beginPath(); c.moveTo(920, 982); c.lineTo(965, 956); c.lineTo(1010, 982); c.fill(); if (DK(p)) { c.fillStyle = `rgba(255,200,130,${0.85 * on})`; c.fillRect(950, 990, 14, 12); glowDot(c, 957, 996, 40, 0.5 * on, "255,200,130"); } }
  for (let i = 0; i < 16; i++) lalang(c, p, -100 + i * 80, 1460 + 20 * hash(i), 70 + 40 * hash(i), 0.12 * Math.sin(t * 1.1 + i) * (0.5 + g0), 5000 + i, GRASS(p, i), 1.8, 0.6);
  fireflies(c, t, 6, 600, 1080, 1250, 1450, 41, 0.3 + 0.5 * dim, 10);
  L(1.05); for (let i = 0; i < 12; i++) { const x = 560 + i * 50 + 20 * hash(i * 3), y = 1640 + 260 * hash(i * 5); lalang(c, p, x, y, 110 + 50 * hash(i), 0.1 * Math.sin(t * 1.0 + i * 0.8) * (0.5 + g0), 5100 + i, pc(p, ["#7e8846", "#8c9450", "#6e7a3a"][i % 3], "#06101c"), 2.4, 0, 9); } // padi clumps up close
  { const ex = 760, ey = 1600, nod = Math.pow(pos(Math.sin(t * 1.3)), 3); c.fillStyle = pc(p, "#f4f0e4", "#2a3450"); c.beginPath(); c.ellipse(ex, ey - 40, 22, 14, -0.3, 0, TAU); c.fill(); c.strokeStyle = c.fillStyle as string; c.lineWidth = 4; c.beginPath(); c.moveTo(ex + 14, ey - 48); c.quadraticCurveTo(ex + 26, ey - 70, ex + 22, ey - 84 + 18 * nod); c.stroke(); c.strokeStyle = pc(p, "#c8a040", "#1a1a20"); c.lineWidth = 3; c.beginPath(); c.moveTo(ex + 22, ey - 84 + 18 * nod); c.lineTo(ex + 40, ey - 80 + 22 * nod); c.stroke(); c.strokeStyle = pc(p, "#2a2420", "#03050b"); c.lineWidth = 2; c.beginPath(); c.moveTo(ex - 4, ey - 28); c.lineTo(ex - 6, ey); c.moveTo(ex + 4, ey - 28); c.lineTo(ex + 6, ey); c.stroke(); } // an egret wading
  fogBand(c, p, 1060, 60, lit(p) ? 0.3 : 0.34, t, 6, -200, 1280);
  // the serambi in the foreground with his empty chair
  L(1); cached(c, p, "h18_sunset_fore", -200, 240, 820, 1900, 0.6, (k) => { k.fillStyle = WOOD2(p); k.fillRect(-200, 1500, 760, 40); k.fillRect(-200, 1540, 700, 600);
    k.strokeStyle = WOOD2(p); k.lineWidth = 22; k.beginPath(); k.moveTo(520, 1520); k.lineTo(520, 240); k.stroke(); k.lineWidth = 9; k.beginPath(); k.moveTo(-200, 1330); k.lineTo(520, 1330); k.stroke(); k.lineWidth = 5; k.beginPath(); for (let x = -190; x < 520; x += 24) { if (x > 110 && x < 400) continue; k.moveTo(x, 1330); k.lineTo(x, 1500); } k.stroke();
    if (lit(p)) { k.strokeStyle = "rgba(255,220,170,0.4)"; k.lineWidth = 2; k.beginPath(); k.moveTo(530, 1520); k.lineTo(530, 240); k.stroke(); }
    k.fillStyle = ZINC(p); k.beginPath(); k.moveTo(-200, 240); k.lineTo(620, 300); k.lineTo(620, 322); k.lineTo(-200, 270); k.fill(); chair(k, p, 190, 1500, 2.2, true); });
  // moths at the eave, a gecko (cicak) on the post
  { const q = 0.5 + 0.5 * Math.sin(t * 0.7), gx = 532, gy = 900 - 40 * q; c.fillStyle = pc(p, "#8a7a60", "#0a0e18"); c.beginPath(); c.ellipse(gx, gy, 5, 14, 0, 0, TAU); c.fill(); c.strokeStyle = c.fillStyle as string; c.lineWidth = 2; c.beginPath(); c.moveTo(gx, gy + 12); c.quadraticCurveTo(gx + 6, gy + 24, gx + 2, gy + 34); c.moveTo(gx - 4, gy - 6); c.lineTo(gx - 10, gy - 12); c.moveTo(gx + 4, gy - 6); c.lineTo(gx + 10, gy - 12); c.moveTo(gx - 4, gy + 6); c.lineTo(gx - 10, gy + 12); c.moveTo(gx + 4, gy + 6); c.lineTo(gx + 10, gy + 12); c.stroke(); c.beginPath(); c.arc(gx, gy - 16, 4, 0, TAU); c.fill(); }
  fg(c, p, L, () => { for (let i = 0; i < 4; i++) leafS(c, 1120, 300 + i * 80, 300, Math.PI + 0.3 + i * 0.12 + 0.04 * Math.sin(t * 0.8 + i), 40, p.fig); }, 9);
}
function elderShot(): Shot {
  return {
    name: "elder", a: EA, b: EB, dust: 0.3,
    draw: (c, p, _u, t, L) => (t < E_PU ? drawElderHouse(c, p, t, L) : drawSunset(c, p, t, L)),
    lights: (_u, t) => {
      if (t < E_PU) return [spot(1000, 700, 1500, 0.5, DUSK), spot(400, 1300, 900, 0.22, DUSK), spot(380, 880, 260, 0.2, WARM)];
      const dim = sst(E_PU, EB, t), sy = sunY(t);
      return [spot(700, sy, 1300, 0.55 * (1 - 0.55 * dim), PADI_SUN), spot(300, 1300, 900, 0.18 * (1 - 0.4 * dim), DUSK), spot(957, 996, 90, 0.4 * sst(E_PU + 0.4, E_PU + 1.0, t), WARM)];
    },
    amb: (_u, t) => (t < E_PU ? 0.3 : 0.24 - 0.1 * sst(E_PU, EB, t)),
    cam: (_u, t) => (t < E_PU ? { z: move(t, EA, E_PU, 1.05, 1.1), cx: move(t, EA, E_PU, 520, 470), cy: move(t, EA, E_PU, 980, 990), rot: 0 }
      : { z: move(t, E_PU, EB + 0.3, 1.06, 1.12), cx: move(t, E_PU, EB + 0.3, 560, 590), cy: move(t, E_PU, EB + 0.3, 1000, 1020), rot: 0 }),
  };
}

// ================================================================== 3 SEARCH (10.0-16.5): night: Bomba, police, APM and villagers with torches in a line through the rubber
// trees and scrub (walkPhase), calling → a closer insert: a villager calling with cupped hands, beams crossing → [kilometer] top-down map:
// a 2 km ring round the house, torch dots combing inside it.
const [SA, SB] = SHOT_RANGE("search"), S_KM = snap(CUE("kilometer")), S_IN = snap(lerp(SA, CUE("kilometer"), 0.52));
const sSeg = (t: number) => (t < S_IN ? 0 : t < S_KM ? 1 : 2);
const S_HREF = sizeFor("adult", "wide") * 0.92, S_STR = 0.72;
const sPh = (t: number) => walkPhase(Math.min(t, S_KM)) ?? 0;
const sPan = (t: number) => walkDistance(sPh(t), S_HREF, { stride: S_STR });
type Searcher = { x0: number; y: number; h: number; kind: "b" | "p" | "a" | "v"; seed: number; off: number; aimDy: number };
const SEARCHERS: Searcher[] = [
  { x0: 520, y: 1010, h: 300, kind: "v", seed: 27, off: 2.7, aimDy: 120 },
  { x0: 860, y: 1030, h: 350, kind: "a", seed: 5, off: 2.1, aimDy: 140 },
  { x0: 660, y: 1075, h: 440, kind: "p", seed: 4, off: 1.3, aimDy: 180 },
  { x0: 330, y: 1110, h: 510, kind: "b", seed: 61, off: 0.6, aimDy: 220 },
  { x0: 40, y: 1170, h: S_HREF, kind: "v", seed: 8, off: 0, aimDy: 260 },
];
function snFar(k: C2, p: Pal) {
  const g = k.createLinearGradient(0, -200, 0, 1200); g.addColorStop(0, pc(p, "#2a2e2a", "#01030a")); g.addColorStop(1, pc(p, "#5a5a4a", "#0c1628")); k.fillStyle = g; k.fillRect(-400, -200, 2800, 1400);
  for (let i = 0; i < 90; i++) { k.fillStyle = pc(p, "rgba(250,246,236,0.5)", "rgba(200,212,240,0.55)"); k.fillRect(-400 + hash(i * 5.7) * 2800, -200 + hash(i * 2.3) * 500, 1.6, 1.6); }
  for (let i = 0; i < 140; i++) rubberTree(k, p, -400 + hash(i * 2.3) * 2800, 990 + hash(i) * 30, -200, 8 + 12 * hash(i * 3), (hash(i * 4) - 0.5) * 0.04, i * 13, { panel: false, detail: 0, col: pc(p, "#4a4c40", "#0a1222") });
  for (let i = 0; i < 46; i++) crown(k, -400 + hash(i * 1.7) * 2800, -200 + Math.pow(hash(i * 2.9), 1.3) * 460, 100 + 60 * hash(i), 700 + i * 5, pc(p, ["#2e3426", "#343a2a", "#282e22"][i % 3], "#050a14"), 30);
  k.fillStyle = pc(p, "#5a5a48", "#0b1424"); k.fillRect(-400, 990, 2800, 300);
}
function snMid(k: C2, p: Pal) {
  for (let i = 0; i < 16; i++) rubberTree(k, p, -300 + i * 200 + 60 * hash(i), 1040, -420, 20 + 10 * hash(i), (hash(i * 3) - 0.5) * 0.04, 5100 + i * 17);
  for (let i = 0; i < 120; i++) lalang(k, p, -400 + hash(i * 2.9) * 3400, 1040 + hash(i * 1.3) * 30, 70 + 70 * hash(i), (hash(i * 3) - 0.5) * 0.5, 5200 + i, GRASS(p, i), 1.5, 0.4);
  for (let i = 0; i < 50; i++) resam(k, p, -400 + hash(i * 3.3) * 3400, 1050 + hash(i) * 20, 90 + 50 * hash(i), 0, 5300 + i, FERN(p, i), 1.4);
}
function snGround(k: C2, p: Pal) {
  const g = k.createLinearGradient(0, 1050, 0, 2100); g.addColorStop(0, pc(p, "#7a7048", "#0a1222")); g.addColorStop(1, pc(p, "#4a4028", "#03050b")); k.fillStyle = g; k.fillRect(-400, 1050, 4400, 1070);
  litter(k, p, -400, 4000, 1080, 2100, 2200, 5400, 1.5);
  for (let i = 0; i < 14; i++) root(k, p, -400 + hash(i * 3.1) * 4400, 1150 + hash(i * 1.7) * 600, -400 + hash(i * 5.3) * 4400, 1200 + hash(i * 2.9) * 700, 3 + 6 * hash(i), i + 50);
  for (let i = 0; i < 8; i++) rubberTree(k, p, 200 + i * 560 + 120 * hash(i * 3), 1200 + 40 * hash(i), -600, 50 + 16 * hash(i), (hash(i * 2) - 0.5) * 0.03, 5500 + i * 23);
  for (let i = 0; i < 90; i++) lalang(k, p, -400 + hash(i * 4.1) * 4400, 1220 + hash(i * 2.2) * 700, 90 + 90 * hash(i), (hash(i * 5) - 0.5) * 0.6, 5600 + i, GRASS(p, i + 1), 2, 0.5);
}
function snNear(k: C2, p: Pal) {
  for (let i = 0; i < 60; i++) lalang(k, p, -400 + hash(i * 3.7) * 5200, 1950 + hash(i) * 200, 300 + 200 * hash(i * 2), (hash(i * 3) - 0.5) * 0.5, 5700 + i, pc(p, "#4e4e28", "#02050c"), 3, 0.6, 9);
  for (let i = 0; i < 24; i++) resam(k, p, -400 + hash(i * 6.1) * 5200, 1980 + hash(i * 2.7) * 120, 320 + 120 * hash(i), 0, 5800 + i, pc(p, "#3e4c22", "#02050c"), 2.8);
}
const sAim = (s: Searcher, x: number, t: number): P2 => [x + s.h * 0.75 + 0.25 * s.h * Math.sin(t * 0.6 + s.seed), s.y - 0.4 * s.h + s.aimDy * (0.8 + 0.3 * Math.sin(t * 0.45 + s.seed * 1.7))];
const sX = (s: Searcher, t: number) => s.x0 + walkDistance(sPh(t) + s.off, s.h, { stride: S_STR });
function drawSearchLine(c: C2, p: Pal, t: number, L: LayerFn) {
  const px = sPan(t), ph = sPh(t), g0 = gust(t), ms = mist(t), cr = cricketsOn(t);
  const lay = (d: number, f: number) => { L(d); c.translate(-px * f, 0); };
  lay(0.3, 0.3); cachedBlur(c, p, "h18_sn_far", -400, -200, 2800, 1400, 0.35, 3, (k) => snFar(k, p));
  if (DK(p)) { glowDot(c, 820 + px * 0.3, 150, 220, 0.14, "180,200,255"); for (let i = 0; i < 6; i++) glowDot(c, 1500 + i * 70 + px * 0.3, 975, 9, 0.5 + 0.3 * Math.sin(t * 0.8 + i), "255,200,130"); }
  fogBand(c, p, 960, 90, (lit(p) ? 0.36 : 0.44) * (0.5 + ms), t, 2, -400, 2400);
  lay(0.6, 0.6); cached(c, p, "h18_sn_mid", -400, -460, 3800, 1580, 0.38, (k) => snMid(k, p));
  fogBand(c, p, 1050, 70, (lit(p) ? 0.26 : 0.34) * (0.5 + ms), t * 1.2, 6, -400, 3200);
  const drawS = (s: Searcher) => {
    const f = s.h / S_HREF; lay(lerp(0.6, 1, f), f);
    const x = sX(s, t), aim = sAim(s, x, t), ex: SidePose = { walk: ph + s.off, stride: S_STR, lean: 0.08, head: 0.12 + 0.1 * Math.sin(t * 0.55 + s.seed), idle: { t, seed: s.seed, amount: 0.35 } };
    groundShadow(c, p, x + 0.04 * s.h, s.y + 3, 0.17 * s.h, 0.02 * s.h, 0.35);
    const pose = torchPose(x, s.y, s.h, 1, aim, ex);
    if (s.kind === "b") penyelamat(c, p, x, s.y, s.h, p.fig, pose, { t, seed: s.seed, act: "torch" });
    else if (s.kind === "p" || s.kind === "a") polis(c, p, x, s.y, s.h, p.fig, pose, { t, seed: s.kind === "a" ? 5 : 4 });
    else penduduk(c, p, x, s.y, s.h, p.fig, pose, { t, seed: s.seed, act: "stand" });
    for (let m = 0; m < 3; m++) { const o = torchLens(x, s.y, s.h, 1, aim), q = 0.35 + m * 0.2, a = t * (1.1 + 0.2 * m) + m * 2 + s.seed; moth(c, p, lerp(o[0], aim[0], q) + Math.cos(a) * 20, lerp(o[1], aim[1], q) + Math.sin(a * 1.3) * 16, 3.6 * f + 1.5, 0.5 + 0.5 * Math.sin(t * 22 + m), Math.sin(a) * 0.6); }
  };
  drawS(SEARCHERS[0]); drawS(SEARCHERS[1]);
  lay(0.8, 0.8); for (let i = 0; i < 9; i++) { const x = -200 + i * 380 + 90 * hash(i * 7); lalang(c, p, x, 1070, 110 + 40 * hash(i), 0.15 * Math.sin(t * 0.8 + i) * (0.5 + g0), 5900 + i, GRASS(p, i), 1.6, 0.6); }
  fireflies(c, t, 8, 0 + px * 0.8, 1080 + px * 0.8, 860, 1060, 23, 0.3 + 0.6 * cr, 10);
  drawS(SEARCHERS[2]); drawS(SEARCHERS[3]);
  lay(1, 1); cached(c, p, "h18_sn_gnd", -400, -620, 4400, 2740, 0.36, (k) => snGround(k, p));
  for (let i = 0; i < 14; i++) { const x = 60 + i * 260, y = 1240 + 120 * hash(i * 2.2); lalang(c, p, x, y, 120 + 60 * hash(i), 0.16 * Math.sin(t * 0.9 + i) * (0.5 + g0), 6000 + i, GRASS(p, i + 2), 2, 0.6); }
  for (let i = 0; i < 6; i++) fallLeaf(c, p, t, i + 40, -200 + px, 1300 + px, 0, 1200, 7, 22);
  for (let i = 0; i < 10; i++) { const q = fmod(t * 0.06 + i / 10, 1); ant(c, 1360 + 20 * Math.sin(i), 1180 - q * 500, 2.6, -Math.PI / 2, pc(p, "#2a1810", "#03040a")); }
  frog(c, p, 1500, 1420, 1.2, t, cr); cricket(c, p, 900, 1500, 22, cr * Math.pow(pos(Math.sin(t * 9)), 2));
  fogBand(c, p, 1200, 80, (lit(p) ? 0.16 : 0.22) * (0.5 + ms), t * 0.7, 9, -400, 3600);
  drawS(SEARCHERS[4]);
  lay(1.3, 1.3); cached(c, p, "h18_sn_near", -400, 1500, 5400, 700, 0.32, (k) => snNear(k, p));
  fg(c, p, L, () => { c.translate(-px * 1.6, 0); for (let i = 0; i < 5; i++) { const x = 900 + i * 900; c.fillRect(x, -500, 50, 2700); } }, 9);
}
const searchLightsLine = (t: number): Light[] => {
  const px = sPan(t), out: Light[] = [spot(820, 150, 900, 0.1, MOON), spot(540, 1500, 900, 0.05, MOON)];
  for (const s of SEARCHERS) { const f = s.h / S_HREF, x = sX(s, t) - px * f, aim0 = sAim(s, sX(s, t), t), aim: P2 = [aim0[0] - px * f, aim0[1]], o = torchLens(x, s.y, s.h, 1, aim); out.push(cone(o, aim, 60 + 90 * f, (0.62 + 0.25 * f) * flick(t + s.seed), TORCH, 0.85), spot(o[0], o[1], 40 + 30 * f, 0.4, TORCH)); }
  return out;
};
// insert: a villager calling into the dark, cupped hands; two beams cross behind him through the rubber trees
const CALLER = { x: 360, y: 1930, h: sizeFor("adult", "medium") };
function drawCaller(c: C2, p: Pal, t: number, L: LayerFn) {
  const g0 = gust(t), ms = mist(t), cr = cricketsOn(t);
  L(0.4); cachedBlur(c, p, "h18_cl_far", -400, -200, 2800, 1400, 0.35, 5, (k) => snFar(k, p));
  fogBand(c, p, 980, 110, (lit(p) ? 0.4 : 0.46) * (0.5 + ms), t, 4, -300, 1400);
  L(0.7); cached(c, p, "h18_cl_mid", -300, -300, 1700, 1500, 0.4, (k) => { for (let i = 0; i < 7; i++) rubberTree(k, p, -200 + i * 220 + 50 * hash(i), 1150, -300, 30 + 10 * hash(i), (hash(i) - 0.5) * 0.03, 6100 + i * 7); for (let i = 0; i < 60; i++) lalang(k, p, -300 + hash(i * 2.1) * 1700, 1150 + hash(i) * 20, 100 + 60 * hash(i * 3), (hash(i * 5) - 0.5) * 0.5, 6200 + i, GRASS(p, i), 1.8, 0.5); });
  // ground in 3 depths: far floor (fades in under the mist, no hard horizon), mid floor with roots + lalang, near floor (below)
  L(0.8); cached(c, p, "h18_cl_gnd", -300, 1040, 1700, 1100, 0.45, (k) => {
    const g = k.createLinearGradient(0, 1040, 0, 2140); g.addColorStop(0, pc(p, "rgba(110,104,70,0)", "rgba(12,20,36,0)")); g.addColorStop(0.08, pc(p, "#6e6844", "#0c1426")); g.addColorStop(0.5, pc(p, "#5a5436", "#080e1c")); g.addColorStop(1, pc(p, "#3a3420", "#03050b")); k.fillStyle = g; k.fillRect(-300, 1040, 1700, 1100);
    litter(k, p, -300, 1400, 1110, 2120, 900, 6500, 1.6);
    for (let i = 0; i < 12; i++) root(k, p, -300 + hash(i * 3.1) * 1700, 1150 + hash(i * 1.7) * 700, -300 + hash(i * 5.3) * 1700, 1200 + hash(i * 2.9) * 800, 3 + 6 * hash(i), 6800 + i);
    for (let i = 0; i < 90; i++) lalang(k, p, -300 + hash(i * 3.9) * 1700, 1110 + Math.pow(hash(i * 1.9), 0.8) * 960, 70 + 110 * hash(i), (hash(i * 5) - 0.5) * 0.6, 6600 + i, GRASS(p, i), 2, 0.5);
    for (let i = 0; i < 18; i++) resam(k, p, -300 + hash(i * 6.3) * 1700, 1180 + hash(i * 2.1) * 860, 150 + 110 * hash(i), 0, 6700 + i, FERN(p, i), 2);
  });
  fogBand(c, p, 1100, 110, (lit(p) ? 0.36 : 0.42) * (0.5 + ms), t * 0.9, 5, -300, 1400); // ground mist over the far floor line
  // torch spill pooling on the ground where the beams land (dark pass soft pools; the light map adds the rest)
  if (DK(p)) for (let k2 = 0; k2 < 2; k2++) { const a = callerAim(t, k2); lowGlowA(c, a[0], a[1] + 260, 260, 60, 0.12); }
  for (let i = 0; i < 10; i++) { const x = -120 + i * 140 + 30 * hash(i * 9), y = 1250 + 120 * hash(i * 4); lalang(c, p, x, y, 120 + 60 * hash(i), 0.14 * Math.sin(t * 0.9 + i) * (0.5 + g0), 6850 + i, GRASS(p, i + 1), 2, 0.6); }
  L(0.7);
  // far torch carriers as glows moving between the trunks
  if (DK(p)) for (let i = 0; i < 4; i++) { const x = fmod(200 + i * 300 + (t - S_IN) * 40, 1500) - 200; glowDot(c, x, 1010 + 10 * i, 22, 0.6, "255,236,200"); }
  fireflies(c, t, 10, -100, 1180, 800, 1150, 31, 0.3 + 0.6 * cr, 12);
  L(1);
  groundShadow(c, p, CALLER.x, CALLER.y, 0.16 * CALLER.h, 0.02 * CALLER.h, 0.4);
  penduduk(c, p, CALLER.x, CALLER.y, CALLER.h, p.fig, { dir: 1, idle: { t, seed: 16, amount: 0.4 } }, { t, seed: 16, act: "call" });
  for (let m = 0; m < 6; m++) { const a = t * (1.2 + 0.2 * m) + m * 2; moth(c, p, 760 + Math.cos(a) * 120, 820 + Math.sin(a * 1.3) * 90, 5, 0.5 + 0.5 * Math.sin(t * 22 + m), Math.sin(a) * 0.6); }
  for (let i = 0; i < 3; i++) fallLeaf(c, p, t, i + 70, 0, 1080, 200, 1500, 6, 26);
  fogBand(c, p, 1450, 90, (lit(p) ? 0.18 : 0.24) * (0.5 + ms), t * 0.8, 9, -300, 1400);
  fogBand(c, p, 1720, 110, (lit(p) ? 0.14 : 0.2) * (0.5 + ms), t * 0.6, 13, -300, 1400);
  L(1.15); cached(c, p, "h18_cl_near", -300, 1500, 1700, 640, 0.4, (k) => { for (let i = 0; i < 40; i++) lalang(k, p, -300 + hash(i * 2.7) * 1700, 1760 + hash(i * 1.3) * 340, 160 + 120 * hash(i), (hash(i * 3) - 0.5) * 0.5, 7000 + i, pc(p, "#5a5630", "#03060e"), 2.6, 0.6, 8); for (let i = 0; i < 8; i++) resam(k, p, -300 + hash(i * 5.1) * 1700, 1820 + hash(i * 2.3) * 260, 240 + 100 * hash(i), 0, 7050 + i, pc(p, "#3e4c22", "#02050c"), 2.4); });
  L(1.3); for (let i = 0; i < 12; i++) lalang(c, p, -60 + i * 100, 1900 + 40 * hash(i), 300 + 140 * hash(i), 0.1 * Math.sin(t * 0.8 + i) * (0.5 + g0), 6300 + i, pc(p, "#4e4e28", "#02050c"), 3, 0.6, 8);
  fg(c, p, L, () => { lalang(c, p, 1120, 1900, 900, -0.3 + 0.05 * Math.sin(t * 0.6), 6401, p.fig, 9, 0, 5); }, 9);
}
const callerAim = (t: number, k: number): P2 => [620 + 380 * Math.sin(t * 0.5 + k * 2.4), 1000 + 120 * Math.sin(t * 0.4 + k)];
const callerLights = (t: number): Light[] => [spot(800, 160, 900, 0.1, MOON), cone([-200, 900], callerAim(t, 0), 120, 0.7 * flick(t), TORCH, 0.9), cone([1300, 940], callerAim(t, 1), 110, 0.65 * flick(t + 2), TORCH, 0.9), spot(CALLER.x + 60, CALLER.y - 0.85 * CALLER.h, 300, 0.32, TORCH),
  ...[0, 1].map((k) => { const a = callerAim(t, k); return spot(a[0], a[1] + 260, 360, 0.22 * flick(t + 2 * k), TORCH); }), spot(540, 1500, 900, 0.07, MOON), spot(760, 1760, 420, 0.1, TORCH)];

// ------------------------------------------------------------------ TOP-DOWN MAP (search [kilometer] + scenesB "near"): woodcut paper map
// world coords: the house at MAP.house, the 2 km ring radius MAP.R, the find spot 500 m outside the ring (R * 1.25 from the house).
export const MAP = { house: [580, 960] as P2, R: 320, find: [0, 0] as P2, edge: [0, 0] as P2, ang: -2.36 };
MAP.find = [MAP.house[0] + Math.cos(MAP.ang) * MAP.R * 1.25, MAP.house[1] + Math.sin(MAP.ang) * MAP.R * 1.25];
MAP.edge = [MAP.house[0] + Math.cos(MAP.ang) * MAP.R, MAP.house[1] + Math.sin(MAP.ang) * MAP.R];
export function mapText(c: C2, p: Pal, s: string, x: number, y: number, px: number, col?: string, al: CanvasTextAlign = "center", wt = 800) {
  c.font = `${wt} ${Math.round(px)}px "DejaVu Sans", Arial, sans-serif`; c.textAlign = al; c.textBaseline = "middle";
  c.lineWidth = px * 0.22; c.strokeStyle = pc(p, "rgba(242,234,214,0.95)", "rgba(2,4,10,0.9)"); c.lineJoin = "round"; c.strokeText(s, x, y);
  c.fillStyle = lit(p) ? (col ?? "#1a120c") : "#05070d"; c.fillText(s, x, y);
}
function mapPaper(k: C2, p: Pal) {
  k.fillStyle = pc(p, "#e8dcc0", "#0c1424"); k.fillRect(-300, -300, 1680, 2520);
  for (let i = 0; i < 900; i++) { k.fillStyle = pc(p, `rgba(120,90,50,${0.05 + 0.08 * hash(i)})`, `rgba(40,56,90,${0.08 * hash(i)})`); k.fillRect(-300 + hash(i * 1.3) * 1680, -300 + hash(i * 2.7) * 2520, 2 + 3 * hash(i * 5), 2); } // paper fibre
  // contour lines (hills: Baling)
  k.strokeStyle = pc(p, "rgba(120,84,40,0.35)", "rgba(70,90,130,0.3)"); k.lineWidth = 1.5;
  for (const [cx, cy, n] of [[160, 380, 7], [980, 560, 6], [250, 1600, 6], [960, 1500, 5]] as [number, number, number][]) for (let j = 1; j <= n; j++) { k.beginPath(); for (let i = 0; i <= 40; i++) { const a = (i / 40) * TAU, r = j * 34 * (1 + 0.2 * Math.sin(a * 3 + cx) + 0.1 * Math.sin(a * 5 + cy)); k.lineTo(cx + Math.cos(a) * r * 1.3, cy + Math.sin(a) * r); } k.closePath(); k.stroke(); }
  // river (sungai), roads, padi blocks, rubber estate dot grids, kampung houses
  k.strokeStyle = pc(p, "#6a8aa0", "#1e3456"); k.lineWidth = 12; k.beginPath(); k.moveTo(-300, 1260); k.bezierCurveTo(200, 1180, 420, 1420, 720, 1300); k.bezierCurveTo(940, 1200, 1100, 1380, 1400, 1300); k.stroke();
  k.strokeStyle = pc(p, "#c8b088", "#24304a"); k.lineWidth = 9; k.beginPath(); k.moveTo(-300, 1010); k.quadraticCurveTo(300, 990, 580, 990); k.quadraticCurveTo(820, 980, 1400, 820); k.moveTo(580, 990); k.quadraticCurveTo(600, 1300, 520, 2200); k.stroke();
  k.strokeStyle = pc(p, "rgba(60,40,20,0.6)", "rgba(0,0,0,0.6)"); k.lineWidth = 1; k.setLineDash([10, 8]); k.beginPath(); k.moveTo(580, 990); k.quadraticCurveTo(420, 860, 240, 700); k.moveTo(580, 990); k.quadraticCurveTo(760, 900, 900, 620); k.stroke(); k.setLineDash([]); // footpaths
  for (const [x, y, w, h] of [[640, 1050, 260, 180], [180, 1060, 220, 140], [700, 1380, 300, 200]] as [number, number, number, number][]) { k.fillStyle = pc(p, "rgba(150,170,90,0.35)", "rgba(20,40,40,0.4)"); k.fillRect(x, y, w, h); k.strokeStyle = pc(p, "rgba(90,100,40,0.5)", "rgba(40,60,70,0.4)"); k.lineWidth = 1; k.beginPath(); for (let i = 0; i < w; i += 12) { k.moveTo(x + i, y); k.lineTo(x + i, y + h); } k.stroke(); }
  for (let i = 0; i < 1400; i++) { const x = -260 + (i % 40) * 42 + (Math.floor(i / 40) % 2) * 21, y = -260 + Math.floor(i / 40) * 42; const inPadi = (x > 620 && x < 920 && y > 1030 && y < 1250) || (x > 160 && x < 420 && y > 1040 && y < 1220) || (x > 680 && x < 1020 && y > 1360 && y < 1600) || Math.abs(y - 1300) < 40; if (inPadi || hash(i * 1.7) < 0.25) continue; k.fillStyle = pc(p, "rgba(70,90,40,0.55)", "rgba(40,70,70,0.5)"); k.beginPath(); k.arc(x, y, 3, 0, TAU); k.fill(); } // rubber trees
  for (let i = 0; i < 26; i++) { const a = hash(i * 3.3) * TAU, r = 60 + 200 * hash(i * 1.7), x = 580 + Math.cos(a) * r * 1.4, y = 1000 + Math.sin(a) * r * 0.5; k.fillStyle = pc(p, "#8a6a48", "#2a3450"); k.fillRect(x - 7, y - 5, 14, 10); } // kampung houses
  // compass + scale bar (bottom-left is under the safe-zone rule: put them top-right of the map area, y 560-700, away from the labels)
  k.strokeStyle = pc(p, "#3a2a1a", "#8a9ac0"); k.lineWidth = 2; k.beginPath(); k.moveTo(930, 640); k.lineTo(930, 560); k.moveTo(918, 580); k.lineTo(930, 560); k.lineTo(942, 580); k.stroke();
  mapText(k, p, "U", 930, 540, 22, undefined, "center", 800);
}
const KM_T = (t: number) => sst(S_KM + 0.1, S_KM + 1.2, t);
/** the top-down map, live: ring grows in, torch dots comb inside it. o.find = find-spot reveal 0..1, o.measure = 500 m line 0..1 */
export function drawMap(c: C2, p: Pal, L: LayerFn, t: number, o: { ring: number; dots: number; find?: number; measure?: number; labels?: number }) {
  L(1); cached(c, p, "h18_map_paper", -300, -300, 1680, 2520, 0.6, (k) => mapPaper(k, p));
  const [hx, hy] = MAP.house, R = MAP.R;
  // search area (inside the ring), hatched lightly, ring dashed, drawn on with o.ring
  if (o.ring > 0.001) {
    c.save(); c.globalAlpha = 0.6 * o.ring; c.fillStyle = pc(p, "rgba(200,60,40,0.12)", "rgba(200,70,60,0.12)"); c.beginPath(); c.arc(hx, hy, R, 0, TAU); c.fill(); c.restore();
    c.strokeStyle = pc(p, "#b8281c", "#ff5a46"); c.lineWidth = 6; c.setLineDash([22, 14]); c.lineDashOffset = -t * 20; c.beginPath(); c.arc(hx, hy, R, -Math.PI / 2, -Math.PI / 2 + TAU * o.ring); c.stroke(); c.setLineDash([]);
    if (DK(p)) { c.save(); c.globalAlpha = 0.5 * o.ring; c.strokeStyle = "rgba(255,90,70,0.5)"; c.lineWidth = 16; c.filter = "blur(6px)"; c.beginPath(); c.arc(hx, hy, R, 0, TAU); c.stroke(); c.restore(); c.filter = "none"; }
    const lb = sst(0.7, 1, o.ring) * (o.labels ?? 1); if (lb > 0.01) { c.globalAlpha = lb; mapText(c, p, "2 KM", hx + R * 0.72, hy - R * 0.74, 38, pc(p, "#b8281c", "#ff6a56")); c.globalAlpha = 1; }
  }
  // torch dots: lines of searchers sweeping inside the ring (each a warm dot with a faint short beam)
  if (o.dots > 0.001) for (let i = 0; i < 40; i++) {
    const lane = i % 8, k = Math.floor(i / 8), a0 = (lane / 8) * TAU + 0.3, rr = R * (0.25 + 0.65 * fmod(k * 0.21 + (t - S_KM) * 0.05 + hash(i) * 0.2, 1)), a = a0 + 0.25 * Math.sin(t * 0.3 + i);
    const x = hx + Math.cos(a) * rr, y = hy + Math.sin(a) * rr, al = o.dots * (0.75 + 0.25 * Math.sin(t * 4 + i));
    if (DK(p)) { glowDot(c, x, y, 26, 0.7 * al, "255,226,170"); c.save(); c.translate(x, y); c.rotate(a + 0.6 * Math.sin(t * 0.8 + i)); c.scale(1, 0.3); glowDot(c, 30, 0, 36, 0.3 * al, "255,236,200"); c.restore(); }
    c.fillStyle = pc(p, `rgba(200,120,30,${al})`, `rgba(255,236,190,${al})`); c.beginPath(); c.arc(x, y, 5, 0, TAU); c.fill();
  }
  // the house marker
  c.fillStyle = pc(p, "#1a120c", "#e8ecf6"); c.beginPath(); c.moveTo(hx - 18, hy + 4); c.lineTo(hx, hy - 16); c.lineTo(hx + 18, hy + 4); c.closePath(); c.fill(); c.fillRect(hx - 13, hy + 4, 26, 18);
  if (DK(p)) glowDot(c, hx, hy, 60, 0.35, "255,210,160");
  mapText(c, p, "RUMAH", hx, hy + 52, 34);
  // the find spot (scenesB near): a cross mark + "DITEMUI", and the 500 m measure from the ring edge
  const fd = o.find ?? 0;
  if (fd > 0.001) {
    const [fx, fy] = MAP.find, s = 16 + 6 * (1 - fd);
    if (DK(p)) glowDot(c, fx, fy, 70, 0.45 * fd, "255,120,90");
    c.globalAlpha = fd; c.strokeStyle = pc(p, "#b8281c", "#ff5a46"); c.lineWidth = 6; c.beginPath(); c.moveTo(fx - s, fy - s); c.lineTo(fx + s, fy + s); c.moveTo(fx + s, fy - s); c.lineTo(fx - s, fy + s); c.stroke();
    c.lineWidth = 2.5; c.beginPath(); c.arc(fx, fy, 30 + 6 * Math.sin(t * 2.4), 0, TAU); c.stroke();
    mapText(c, p, "DITEMUI", fx + 6, fy - 58, 34, pc(p, "#b8281c", "#ff6a56")); c.globalAlpha = 1;
  }
  const ms = o.measure ?? 0;
  if (ms > 0.001) {
    const [ex, ey] = MAP.edge, [fx, fy] = MAP.find, bx = lerp(ex, fx, ms), by = lerp(ey, fy, ms), nx = -(fy - ey), ny = fx - ex, nl = Math.hypot(nx, ny), ux = (nx / nl) * 14, uy = (ny / nl) * 14;
    c.strokeStyle = pc(p, "#1a120c", "#f4ecda"); c.lineWidth = 4; c.beginPath(); c.moveTo(ex + ux, ey + uy); c.lineTo(bx + ux, by + uy); c.stroke();
    c.lineWidth = 3; c.beginPath(); c.moveTo(ex, ey); c.lineTo(ex + 2 * ux, ey + 2 * uy); if (ms > 0.98) { c.moveTo(fx, fy); c.lineTo(fx + 2 * ux, fy + 2 * uy); } c.stroke();
    const lb = sst(0.6, 1, ms); if (lb > 0.01) { c.globalAlpha = lb; mapText(c, p, "500 M", (ex + fx) / 2 + ux * 4.2, (ey + fy) / 2 + uy * 4.2, 36); c.globalAlpha = 1; }
  }
}
export const mapLights = (t: number): Light[] => [spot(540, 960, 1300, 0.5, [255, 244, 224]), spot(MAP.house[0], MAP.house[1], 500, 0.12 * (0.9 + 0.1 * Math.sin(t * 2)), WARM)];
function searchShot(): Shot {
  return {
    name: "search", a: SA, b: SB, dust: 0.4,
    draw: (c, p, _u, t, L) => { const s = sSeg(t); if (s === 0) drawSearchLine(c, p, t, L); else if (s === 1) drawCaller(c, p, t, L); else drawMap(c, p, L, t, { ring: KM_T(t), dots: sst(S_KM + 0.6, S_KM + 1.6, t) }); },
    lights: (_u, t) => { const s = sSeg(t); return s === 0 ? searchLightsLine(t) : s === 1 ? callerLights(t) : mapLights(t); },
    amb: (_u, t) => [0.07, 0.07, 0.3][sSeg(t)],
    cam: (_u, t) => {
      const s = sSeg(t);
      if (s === 0) return { z: move(t, SA, S_IN, 1.05, 1.08), cx: 560, cy: move(t, SA, S_IN, 970, 950), rot: 0 };
      if (s === 1) return { z: move(t, S_IN, S_KM, 1.06, 1.12), cx: move(t, S_IN, S_KM, 520, 480), cy: move(t, S_IN, S_KM, 980, 960), rot: 0 };
      return { z: move(t, S_KM, SB + 0.4, 1.12, 1.06), cx: 560, cy: move(t, S_KM, SB + 0.4, 940, 960), rot: 0 };
    },
  };
}

// ================================================================== 4 NIGHT (16.5-18.86): alone with him in the scrub (breathPhase): medium on him curled in his spot, the second
// dent beside him, mist, the glow low and faint → [jejak] wide: the searchers' torches pass far away on the ridge path (the glow fades as they pass).
const [NA, NB] = SHOT_RANGE("night"), N_JE = snap(CUE("jejak"));
const nightGlow = (t: number) => (t < N_JE ? 0.38 + 0.05 * Math.sin(t * 1.3) : 0.38 * (1 - 0.75 * sst(N_JE, N_JE + 0.5, t)));
function nightShot(): Shot {
  return {
    name: "night", a: NA, b: NB, dust: 0.25,
    draw: (c, p, _u, t, L) => drawHollow(c, p, L, t, { tod: "night", man: "curl", glow: nightGlow(t), breath: breathPhase(t), head: 0.48, torchesFar: t < N_JE ? 0 : sst(N_JE - 0.1, N_JE + 0.3, t) }),
    lights: (_u, t) => { const ls = hollowLights(t, { tod: "night", glow: nightGlow(t) }); if (t >= N_JE) for (let i = 0; i < 3; i++) { const x = fmod(-140 + i * 2 * 210 + t * (34 + 6 * hash(i * 2)), 1500) - 200; ls.push(spot(x, 745, 180, 0.35, TORCH)); } return ls; },
    amb: () => 0.075,
    cam: (_u, t) => (t < N_JE ? { z: move(t, NA - 0.3, N_JE, 1.55, 1.68), cx: move(t, NA - 0.3, N_JE, 560, 545), cy: move(t, NA - 0.3, N_JE, 950, 955), rot: 0 }
      : { z: move(t, N_JE, NB + 0.5, 1.05, 1.08), cx: 540, cy: move(t, N_JE, NB + 0.5, 930, 950), rot: 0 }),
  };
}

// ================================================================== 5 FOUND (18.86-23.1): morning (about 11.25 am per the report): villagers push through the belukar, dew,
// webs, birds → [belukar] the hollow: he sits in his spot, a villager kneels beside him; the second spot is still pressed in the grass.
const [FA, FB] = SHOT_RANGE("found"), F_BE = snap(CUE("belukar"));
const F_PER = TL.walks[0][2] * 1.35;                          // slow push through the grass (no footstep SFX here)
const fPh = (t: number) => (TAU * (t - FA)) / F_PER;
const F_H = sizeFor("adult", "wide") * 1.15;
const F_PEOPLE = [{ x0: 1180, y: 1130, h: F_H * 0.78, seed: 27, kind: "v" }, { x0: 1000, y: 1210, h: F_H, seed: 16, kind: "o" }, { x0: 1320, y: 1260, h: F_H * 1.08, seed: 62, kind: "b" }];
function fdBack(k: C2, p: Pal) {
  const g = k.createLinearGradient(0, -260, 0, 1200); g.addColorStop(0, pc(p, "#c8ccc0", "#16223a")); g.addColorStop(1, pc(p, "#e8e0c4", "#22304a")); k.fillStyle = g; k.fillRect(-300, -300, 1700, 1500);
  for (let i = 0; i < 40; i++) rubberTree(k, p, -300 + hash(i * 2.3) * 1700, 980 + hash(i) * 40, -300, 10 + 14 * hash(i * 3), (hash(i * 4) - 0.5) * 0.04, i * 17 + 9, { panel: false, detail: 0.5, col: pc(p, "#b4b2a0", "#0e1628") });
  for (let i = 0; i < 34; i++) crown(k, -300 + hash(i * 1.7) * 1700, -300 + Math.pow(hash(i * 2.9), 1.4) * 480, 100 + 60 * hash(i), 800 + i * 5, pc(p, ["#9aa486", "#a4ac8e", "#8e9a7c"][i % 3], "#0a1424"), 30);
  for (let i = 0; i < 140; i++) lalang(k, p, -300 + hash(i * 2.9) * 1700, 1020 + hash(i * 1.3) * 50, 100 + 80 * hash(i), (hash(i * 3) - 0.5) * 0.5, 7000 + i, pc(p, ["#a8a676", "#b8b080", "#98986a", "#c4b88a"][i & 3], "#0e1a2c"), 1.6, 0.7);
}
function fdMid(k: C2, p: Pal) {
  const g = k.createLinearGradient(0, 1060, 0, 2140); g.addColorStop(0, pc(p, "#9a9460", "#0a1222")); g.addColorStop(1, pc(p, "#6a6438", "#03050b")); k.fillStyle = g; k.fillRect(-300, 1060, 1700, 1080);
  for (let i = 0; i < 4; i++) rubberTree(k, p, [-60, 300, 760, 1120][i], 1120 + 20 * hash(i), -320, 40 + 10 * hash(i), (hash(i * 2) - 0.5) * 0.03, 7100 + i * 7);
  for (let i = 0; i < 200; i++) lalang(k, p, -300 + hash(i * 3.1) * 1700, 1100 + hash(i * 2.2) * 600, 160 + 160 * hash(i), (hash(i * 5) - 0.5) * 0.5, 7200 + i, GRASS(p, i), 2, 0.6, 8);
  for (let i = 0; i < 30; i++) resam(k, p, -300 + hash(i * 4.4) * 1700, 1150 + hash(i * 1.1) * 500, 180 + 90 * hash(i), 0, 7300 + i, FERN(p, i), 2);
}
function drawPushThrough(c: C2, p: Pal, t: number, L: LayerFn) {
  const g0 = gust(t), ms = mist(t), ph = fPh(t);
  L(0.4); cachedBlur(c, p, "h18_fd_back", -300, -300, 1700, 1500, 0.4, 3, (k) => fdBack(k, p));
  if (DK(p)) glowDot(c, 140, 480, 420, 0.2, "255,220,170");
  for (let i = 0; i < 5; i++) { const q = fmod((t + i * 1.9) / 8, 1); flyer(c, lerp(1250, -150, q), 260 + i * 46 + 30 * Math.sin(q * 6 + i), 9 + i, 0.5 + 0.5 * Math.sin(t * 9 + i), pc(p, "#3a3028", "#04060e")); }
  fogBand(c, p, 1000, 90, (lit(p) ? 0.42 : 0.44) * (0.6 + ms), t, 3, -300, 1400);
  L(0.8); cached(c, p, "h18_fd_mid", -300, -340, 1700, 2480, 0.4, (k) => fdMid(k, p));
  // the villagers, waist/chest deep in the lalang, walking left, one arm parting the grass, calling
  for (const f of F_PEOPLE) {
    const x = f.x0 - walkDistance(ph, f.h, { stride: 0.55 }) * 0.9, d = -1 as const, part: P2 = [x - 0.22 * f.h, f.y - 0.42 * f.h + 0.02 * f.h * Math.sin(ph * 2 + f.seed)];
    const pose: SidePose = { dir: d, walk: ph + f.seed * 0.1, stride: 0.55, lean: 0.14, head: 0.1 + 0.08 * Math.sin(t * 0.6 + f.seed), reachF: part, gripF: "open", curlF: 0.3, idle: { t, seed: f.seed, amount: 0.4 } };
    if (f.kind === "b") penyelamat(c, p, x, f.y, f.h, p.fig, pose, { t, seed: f.seed, act: "stand" });
    else if (f.kind === "o") penduduk(c, p, x, f.y, f.h, p.fig, pose, { t, seed: 22, act: "stand" });
    else penduduk(c, p, x, f.y, f.h, p.fig, { ...pose, reachF: undefined, gripF: undefined }, { t, seed: f.seed, act: "call" });
    // the grass in front of each walker (hides the legs: they wade through it), parted around the reaching arm
    for (let j = 0; j < 9; j++) { const gx = x - 0.3 * f.h + j * 0.08 * f.h, near = gs((gx - part[0]) / (0.12 * f.h), 1); lalang(c, p, gx, f.y + 30, f.h * (0.5 + 0.1 * hash(j + f.seed)), 0.1 * Math.sin(t * 0.9 + j) * (0.5 + g0) - 0.5 * near, 7400 + j + f.seed * 10, GRASS(p, j), 2.2, 0.6, 8); }
  }
  // webs with dew between stalks, droplets falling, butterflies, dragonfly, a bulbul on a stalk
  web(c, p, 260, 1180, 70, t, 0.9, 1); web(c, p, 120, 1500, 54, t, 0.8, 1);
  for (let i = 0; i < 6; i++) { const q = fmod(t / (1.6 + 0.3 * i) + hash(i), 1); if (q < 0.3) { c.fillStyle = pc(p, "rgba(255,255,250,0.85)", "rgba(170,190,230,0.6)"); c.beginPath(); c.ellipse(200 + i * 140, lerp(1100, 1500, q / 0.3), 2.4, 5, 0, 0, TAU); c.fill(); } }
  for (let i = 0; i < 3; i++) { const bx = 300 + i * 220 + 60 * Math.sin(t * 0.7 + i), by = 860 + 40 * Math.sin(t * 1.2 + i), f = Math.abs(Math.sin(t * 9 + i)); c.fillStyle = pc(p, ["#e8c050", "#f0ece0", "#c87040"][i], "#1a2440"); c.beginPath(); c.ellipse(bx - 6 * f, by, 9 * f + 2, 7, 0.3, 0, TAU); c.ellipse(bx + 6 * f, by, 9 * f + 2, 7, -0.3, 0, TAU); c.fill(); }
  { const dx = 620 + 140 * Math.sin(t * 0.4), dy = 760 + 30 * Math.sin(t * 0.9); c.strokeStyle = pc(p, "#3a5a8a", "#0a1426"); c.lineWidth = 3; c.beginPath(); c.moveTo(dx - 22, dy); c.lineTo(dx + 16, dy); c.stroke(); c.fillStyle = pc(p, "rgba(230,236,240,0.6)", "rgba(80,100,140,0.4)"); const fl = 0.6 + 0.4 * Math.sin(t * 40); c.beginPath(); c.ellipse(dx - 2, dy - 6 * fl, 14, 3, -0.3, 0, TAU); c.ellipse(dx - 2, dy + 6 * fl, 14, 3, 0.3, 0, TAU); c.fill(); }
  { const bx = 90, hop = Math.pow(pos(Math.sin(t * 2.6)), 6) * 8, by = 1010 - hop; c.fillStyle = pc(p, "#5a4a34", "#05070d"); c.beginPath(); c.ellipse(bx, by, 16, 10, -0.2, 0, TAU); c.fill(); c.beginPath(); c.arc(bx + 14, by - 8, 7, 0, TAU); c.fill(); c.beginPath(); c.moveTo(bx + 12, by - 18); c.lineTo(bx + 16, by - 24); c.lineTo(bx + 19, by - 13); c.fill(); c.beginPath(); c.moveTo(bx - 14, by); c.lineTo(bx - 32, by + 8); c.lineTo(bx - 14, by + 5); c.fill(); c.fillStyle = pc(p, "#e8d040", "#2a2a20"); c.beginPath(); c.arc(bx - 4, by + 9, 4, 0, TAU); c.fill(); }
  for (let i = 0; i < 4; i++) fallLeaf(c, p, t, i + 90, 0, 1080, 300, 1400, 6.5, 24);
  for (let i = 0; i < 10; i++) { const x = -40 + i * 120 + 30 * hash(i), y = 1380 + 60 * hash(i * 2); lalang(c, p, x, y, 220 + 100 * hash(i * 3), 0.12 * Math.sin(t * 0.8 + i) * (0.5 + g0), 7500 + i, GRASS(p, i + 1), 2.4, 0.7, 8); }
  for (let i = 0; i < 20; i++) { const x = hash(i * 7.3) * 1080, y = 1100 + hash(i * 2.9) * 500, gl = Math.pow(pos(Math.sin(t * 1.4 + i * 1.7)), 6); c.fillStyle = pc(p, `rgba(255,255,250,${0.4 + 0.6 * gl})`, `rgba(170,190,230,${0.25 + 0.6 * gl})`); c.beginPath(); c.arc(x, y, 1.6 + 2 * gl, 0, TAU); c.fill(); } // dew glints
  fogBand(c, p, 1300, 90, (lit(p) ? 0.18 : 0.24) * (0.6 + ms), t * 0.7, 9, -300, 1400);
  L(1.3); cached(c, p, "h18_fd_near", -300, 1300, 1700, 900, 0.4, (k) => { for (let i = 0; i < 60; i++) lalang(k, p, -300 + hash(i * 3.7) * 1700, 1850 + hash(i) * 250, 300 + 200 * hash(i * 2), (hash(i * 3) - 0.5) * 0.5, 7600 + i, pc(p, "#6a6a3a", "#02050c"), 3, 0.7, 9); });
  fg(c, p, L, () => { lalang(c, p, -20, 1900, 900, 0.3 + 0.05 * Math.sin(t * 0.6), 7701, p.fig, 8, 0, 5); }, 8);
}
const pushLights = (t: number): Light[] => [spot(140, 480, 1500, 0.5, SUNRISE), spot(700, 1150, 800, 0.3, SUNRISE), spot(540, 1700, 900, 0.16, SUNRISE),
  ...[[-200, 150, 520, 1150, 150], [100, 80, 900, 1250, 130]].map(([ox, oy, tx, ty, w]) => ({ k: "cone" as const, ox, oy, tx: tx + 20 * Math.sin(t * 0.3), ty, w, r: w * 1.3, i: 0.3, col: SUNRISE, beam: 0.6 }))];
function foundShot(): Shot {
  return {
    name: "found", a: FA, b: FB, dust: 0.45,
    draw: (c, p, _u, t, L) => (t < F_BE ? drawPushThrough(c, p, t, L) : drawHollow(c, p, L, t, { tod: "morning", man: "seated", kneel: F_BE - 0.25, head: 0.1, dew: 1 })),
    lights: (_u, t) => (t < F_BE ? pushLights(t) : hollowLights(t, { tod: "morning" })),
    amb: (_u, t) => (t < F_BE ? 0.42 : 0.4),
    cam: (_u, t) => (t < F_BE ? { z: move(t, FA - 0.3, F_BE, 1.05, 1.1), cx: move(t, FA - 0.3, F_BE, 600, 520), cy: move(t, FA - 0.3, F_BE, 980, 1000), rot: 0 }
      : { z: move(t, F_BE, FB + 0.3, 1.16, 1.22), cx: move(t, F_BE, FB + 0.3, 470, 480), cy: 1000, rot: 0 }),
  };
}

/** hard cuts between shots: the sub-frames of the frame that straddles a boundary are all drawn by the earlier shot (hook -> elder). */
export function chain(shots: Shot[], hard: string[], prevPool: Shot[] = shots): Shot[] {
  return shots.map((s) => {
    if (!hard.includes(s.name)) return s;
    const prev = prevPool.find((q) => Math.abs(q.b - s.a) < 1e-6); if (!prev) return s;
    const cutAt = (Math.floor(s.a * 30 + 0.25) + 0.5) / 30, pick = (t: number) => (t < cutAt ? prev : undefined), uu = (q: Shot, t: number) => clamp((t - q.a) / (q.b - q.a));
    return {
      ...s,
      draw: (c, p, u, t, L) => { const q = pick(t); if (q) q.draw(c, p, uu(q, t), t, L); else s.draw(c, p, u, t, L); },
      lights: (u, t) => { const q = pick(t); return q ? q.lights(uu(q, t), t) : s.lights(u, t); },
      amb: (u, t) => { const q = pick(t); return q ? q.amb(uu(q, t), t) : s.amb(u, t); },
      cam: (u, t) => { const q = pick(t); return q ? q.cam(uu(q, t), t) : s.cam(u, t); },
      dust: s.dust,
    };
  });
}
void W; void H;
export type { RGB };
export const SHOTS_A: Shot[] = chain([hookShot(), elderShot(), searchShot(), nightShot(), foundShot()], ["elder"]);
