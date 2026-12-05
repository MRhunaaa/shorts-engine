// Horror22 "Wanita Cantik" (Tinta Suluh 19, SIAPA YANG BAWA? EP 7), shots A: hook, leaves, search, night, found. QUALITY v2 + analytics rules.
// TRUE REPORTS (RTM x2, TV Sarawak, Borneo Post, Utusan Sarawak, DayakDaily, Dec 2025): Renggi Minggat, 70, of Kampung Merasam Darat,
// Limbang, Sarawak, left for his durian orchard at about 7.30 am on Saturday 6 Dec 2025 and did not come home. Family and villagers searched;
// the next day Bomba, police and APM joined. At about 3.30 pm on Sunday 7 Dec villagers found him weak in a roadside hut (pondok), not far
// from where he vanished; he was taken to Hospital Limbang for checks. His own claim (relayed by the district police chief): a "beautiful
// woman" accompanied him while he cut durian trees and he followed her deep into the forest. Respectful: a tired elder, never confused.
// NEVER DRAWN: no woman, no figure, no silhouette, no long hair, no dress, no face, no hand, no reflection. ABSENCE ONLY: a trail of pale
// fallen durian flowers into the dark forest, ferns at the trail mouth swaying/parting as if someone just passed, a parang left in a fresh
// cut, a faint pale ROUND glow far ahead at night that never resolves into anything.
// Every time comes from timeline.json via types.ts (CUE / SHOT_RANGE / walkPhase / breathPhase / cricketsOn / mist). In-shot hard cuts land
// on half frames (snap()); the frame straddling the hard boundary hook->leaves is drawn by the earlier shot (chain()).
// Two passes (dark navy / lit woodcut paper) x light map; parallax L(depth); static scenery cached ONCE per pass (p.mode) offscreen; only
// living details are drawn per frame; deterministic hash() only.
//
// LOOP HELPER (scenesB "question" must end on hook frame 0):
//   import * as A from "./scenesA";
//   A.drawDurianHook(c: C2, p: Pal, L: (depth: number) => void, t: number): void   t = the HOOK clock (s). Pass (t - QUESTION_END) so the
//       last question frame draws t = 0 = hook frame 0. Negative t is safe: motion is sin/fmod based; the durian drop ([durian]) and the
//       fern parting ([cantik]) only act for t >= them.
//   A.hookLights(t): Light[]   A.hookCam(t): Cam (hookCam(0) === HOOK_CAM0)   A.HOOK_CAM0: Cam   A.HOOK_AMB: number   A.hookAmb(t)
// Also exported for scenesB: drawOrchard / orchardLights (the orchard at the forest edge, any time of day, with the cut tree), renggi(),
// parangHeld / parangStuck, durianFlower, forest kit (trunk, liana, palmFrond, bigLeaf), small life kit, cached(), amber(), chain(), cutsCam().
import { C2, Pal } from "../horror1/paint";
import { TL, Shot, Light, Cam, RGB, SHOT_RANGE, CUE, MOON, TORCH, WARM, DUSK, NOON, SUNRISE, DAWN, move, settle, walkPhase, breathPhase, cricketsOn, mist, flick, W, H } from "./types";
import { lit, fg, fogBand, hash, clamp, lerp, gust } from "./kit";
import { penduduk, penyelamat, kawan, keluarga, sizeFor, walkDistance } from "./cast";
import type { Joints, SidePose } from "./cast";
import { polis } from "../horror7/cast";
import { kereta } from "../horror8/cast";

export const TAU = Math.PI * 2;
export type P2 = [number, number];
export type LayerFn = (d: number) => void;
export const pc = (p: Pal, l: string, d: string) => (lit(p) ? l : d);
export const DK = (p: Pal) => !lit(p);
export const sst = (a: number, b: number, x: number) => { const q = clamp((x - a) / (b - a)); return q * q * (3 - 2 * q); };
export const pos = (x: number) => Math.max(0, x);
export const fmod = (a: number, m: number) => ((a % m) + m) % m;
export const gs = (x: number, w: number) => Math.exp(-(x / w) * (x / w));
/** internal hard cuts land between two frames so the 5-sub-frame motion blur never mixes two setups */
export const snap = (s: number) => (Math.round(s * 30 - 0.5) + 0.5) / 30;
export const spot = (x: number, y: number, r: number, i: number, col: RGB): Light => ({ k: "spot", x, y, r, i, col });
export const cone = (o: P2, aim: P2, w: number, i: number, col: RGB = TORCH, beam = 0.8): Light => ({ k: "cone", ox: o[0], oy: o[1], tx: aim[0], ty: aim[1], w, r: w * 1.3, i, col, beam });
export const AFTER: RGB = [255, 222, 172];   // hazy afternoon sun
export const PALE: RGB = [214, 226, 236];    // the pale glow (never shaped)
export const FONT = (px: number, wt = 800) => `${wt} ${Math.round(px * 10) / 10}px "DejaVu Sans", Arial, sans-serif`;

export function poly(c: C2, pts: P2[]) { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); }
export function rr(c: C2, x: number, y: number, w: number, h: number, r: number) { c.beginPath(); c.roundRect(x, y, w, h, r); }
export function txt(c: C2, s: string, x: number, y: number, px: number, col: string, al: CanvasTextAlign = "left", wt = 700) { c.font = FONT(px, wt); c.textAlign = al; c.textBaseline = "middle"; c.fillStyle = col; c.fillText(s, x, y); }
export const INKL = (p: Pal, a = 1) => pc(p, `rgba(22,14,10,${0.55 * a})`, `rgba(0,0,0,${0.45 * a})`);
export const shade = (p: Pal, a = 0.42) => (lit(p) ? `rgba(26,16,10,${a})` : `rgba(0,0,0,${a * 0.9})`);
export const hi = (p: Pal, a = 1) => (lit(p) ? `rgba(255,248,222,${0.3 * a})` : `rgba(70,92,132,${0.22 * a})`);
export const GRASS = (p: Pal, k = 0) => pc(p, ["#7a7c40", "#8a8648", "#646c34", "#94904e"][k & 3], ["#0c1626", "#0e192c", "#0a1322", "#101c30"][k & 3]);
export const FERN = (p: Pal, k = 0) => pc(p, ["#5e7038", "#4a5c2a", "#6e8040", "#3e4c22"][k & 3], ["#08111e", "#0a1526", "#060d18", "#0c1728"][k & 3]);
export const LEAFD = (p: Pal, k = 0) => pc(p, ["#4e6030", "#5a6c36", "#44562a", "#62723c"][k & 3], ["#060e1a", "#08111e", "#050b16", "#0a1422"][k & 3]);
export const LITR = (p: Pal, k = 0) => pc(p, ["#a07a48", "#8a6438", "#b8945a", "#6e5030"][k & 3], ["#0c0e18", "#0a0c16", "#10121e", "#080a12"][k & 3]);
export const BARK = (p: Pal, k = 0) => pc(p, ["#8a7460", "#7a6450", "#96806a", "#6e5a48"][k & 3], ["#0c1220", "#0e1424", "#0a101c", "#101728"][k & 3]);
export const SOIL = (p: Pal) => pc(p, "#7a5a3c", "#07090f");
export const WOOD = (p: Pal) => pc(p, "#9a7a54", "#0f1626"), WOOD2 = (p: Pal) => pc(p, "#76593a", "#0b111f"), ZINC = (p: Pal) => pc(p, "#a8a69a", "#18223a"), RUST = (p: Pal) => pc(p, "#9a5a34", "#1a1426");
export const FLOWER = (p: Pal, a = 1) => pc(p, `rgba(246,240,220,${a})`, `rgba(176,192,220,${a * 0.85})`);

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
/** soft round-to-flat glow (never vertical, never shaped) */
export function lowGlow(c: C2, x: number, y: number, rx: number, ry: number, a: number, rgb = "214,226,236") {
  if (a <= 0.003) return; c.save(); c.translate(x, y); c.scale(1, Math.min(1, ry / rx)); glowDot(c, 0, 0, rx, a, rgb); c.restore();
}
export function puff(c: C2, p: Pal, x: number, y: number, r: number, a: number, lcol = "226,220,206", dcol = "96,104,124") {
  if (a <= 0.003) return; const col = lit(p) ? lcol : dcol, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${col},${clamp(a)})`); g.addColorStop(0.6, `rgba(${col},${clamp(a * 0.5)})`); g.addColorStop(1, `rgba(${col},0)`);
  c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r);
}
export function moth(c: C2, p: Pal, x: number, y: number, s: number, flap: number, rot = 0) {
  c.save(); c.translate(x, y); c.rotate(rot); c.fillStyle = pc(p, "#4a3a28", "#c8c6b0"); const wv = s * (0.3 + 0.7 * flap);
  c.beginPath(); c.ellipse(-wv * 0.55, 0, wv * 0.6, s * 0.42, 0.5, 0, TAU); c.ellipse(wv * 0.55, 0, wv * 0.6, s * 0.42, -0.5, 0, TAU); c.fill(); c.restore();
}
export function mothsAt(c: C2, p: Pal, x: number, y: number, r: number, n: number, t: number, seed: number, s = 4.5) {
  for (let m = 0; m < n; m++) { const a = t * (1.3 + 0.4 * hash(m + seed)) + m * 2.1 + seed, r0 = r * (0.5 + 0.5 * hash(m * 3.1 + seed)); moth(c, p, x + Math.cos(a) * r0, y + Math.sin(a * 1.3) * r0 * 0.7, s, 0.5 + 0.5 * Math.sin(t * 24 + m * 1.7), Math.sin(a) * 0.6); }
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
/** a hornbill gliding (big bill + casque, white tail band), s = wingspan/2 */
export function hornbill(c: C2, p: Pal, x: number, y: number, s: number, flap: number) {
  const col = pc(p, "#2a2622", "#03050b"), up = (flap - 0.5) * s * 0.5; c.fillStyle = col; c.strokeStyle = col;
  c.beginPath(); c.ellipse(x, y, s * 0.42, s * 0.1, 0, 0, TAU); c.fill();
  c.beginPath(); c.moveTo(x - s * 0.1, y); c.quadraticCurveTo(x - s * 0.5, y - up - s * 0.3, x - s, y - up); c.lineTo(x - s * 0.9, y - up + s * 0.12); c.quadraticCurveTo(x - s * 0.45, y - up * 0.3, x + s * 0.05, y + s * 0.06); c.fill();
  c.beginPath(); c.moveTo(x + s * 0.1, y); c.quadraticCurveTo(x + s * 0.5, y - up - s * 0.3, x + s, y - up); c.lineTo(x + s * 0.9, y - up + s * 0.12); c.quadraticCurveTo(x + s * 0.45, y - up * 0.3, x - s * 0.05, y + s * 0.06); c.fill();
  c.beginPath(); c.moveTo(x + s * 0.38, y - s * 0.04); c.quadraticCurveTo(x + s * 0.62, y - s * 0.06, x + s * 0.72, y + s * 0.04); c.lineTo(x + s * 0.38, y + s * 0.05); c.fill(); // bill
  c.fillStyle = pc(p, "#d8a040", "#1a1a26"); c.beginPath(); c.ellipse(x + s * 0.5, y - s * 0.07, s * 0.12, s * 0.04, 0.1, 0, TAU); c.fill(); // casque
  c.fillStyle = pc(p, "#f2ead8", "#2a3450"); c.fillRect(x - s * 0.6, y - s * 0.03, s * 0.16, s * 0.07); // tail band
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
  for (let k = 1; k < 6; k++) { const q = (k / 6) * r; for (let i = 0; i <= 9; i++) { const an = (i / 9) * TAU, px = x + Math.cos(an) * q * b, py = y + Math.sin(an) * q + 2 * Math.sin(i + k); i ? c.lineTo(px, py) : c.moveTo(px, py); } }
  c.stroke();
  if (dew > 0) for (let i = 0; i < 12; i++) { const an = hash(i * 2.1 + x) * TAU, q = (0.2 + 0.8 * hash(i * 3.3 + y)) * r, gl = Math.pow(pos(Math.sin(t * 1.2 + i * 1.9)), 6); c.fillStyle = pc(p, `rgba(255,255,250,${(0.5 + 0.5 * gl) * dew})`, `rgba(170,190,230,${(0.3 + 0.5 * gl) * dew})`); c.beginPath(); c.arc(x + Math.cos(an) * q * b, y + Math.sin(an) * q, 1.5 + 1.5 * gl, 0, TAU); c.fill(); }
}
export function ant(c: C2, x: number, y: number, s: number, a: number, col: string) {
  c.fillStyle = col; const ca = Math.cos(a), sa = Math.sin(a); for (let k = -1; k <= 1; k++) { c.beginPath(); c.arc(x + ca * k * s * 0.7, y + sa * k * s * 0.7, s * (k === 1 ? 0.42 : 0.32), 0, TAU); c.fill(); }
}
export function antLine(c: C2, x0: number, y0: number, x1: number, y1: number, n: number, t: number, col: string, sp = 0.05) {
  for (let i = 0; i < n; i++) { const q = fmod(t * sp + i / n, 1); ant(c, lerp(x0, x1, q) + 2 * Math.sin(q * 30 + i), lerp(y0, y1, q), 2.4, Math.atan2(y1 - y0, x1 - x0), col); }
}
export function groundShadow(c: C2, p: Pal, x: number, y: number, rx: number, ry: number, a = 0.4) { c.fillStyle = shade(p, a); c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fill(); }
export function leafS(c: C2, x: number, y: number, Lh: number, a: number, w: number, fill: string) {
  const ca = Math.cos(a), sa = Math.sin(a), nx = -sa, ny = ca; c.fillStyle = fill; c.beginPath(); c.moveTo(x, y);
  c.quadraticCurveTo(x + ca * Lh * 0.4 + nx * w, y + sa * Lh * 0.4 + ny * w, x + ca * Lh, y + sa * Lh); c.quadraticCurveTo(x + ca * Lh * 0.4 - nx * w, y + sa * Lh * 0.4 - ny * w, x, y); c.fill();
}
export function fallLeaf(c: C2, p: Pal, t: number, i: number, x0: number, x1: number, y0: number, y1: number, per: number, s: number) {
  const q = fmod(t / per + hash(i * 3.7), 1), x = x0 + hash(i * 1.3) * (x1 - x0) + 40 * Math.sin(q * 9 + i), y = lerp(y0, y1, q), a = 1.2 * Math.sin(q * 11 + i) + 0.4;
  const al = clamp(Math.min(q * 6, (1 - q) * 6)); if (al <= 0) return;
  c.globalAlpha = al; leafS(c, x, y, s, a, s * 0.22 * (0.4 + 0.6 * Math.abs(Math.cos(q * 13 + i))), LITR(p, i)); c.globalAlpha = 1;
}
export function litter(k: C2, p: Pal, x0: number, x1: number, y0: number, y1: number, n: number, seed: number, s = 1) {
  for (let i = 0; i < n; i++) { const x = x0 + hash(i * 2.3 + seed) * (x1 - x0), y = y0 + hash(i * 4.1 + seed) * (y1 - y0), Lq = (12 + 22 * hash(i * 6.7 + seed)) * s * (0.5 + 0.7 * (y - y0) / Math.max(1, y1 - y0));
    leafS(k, x, y, Lq, hash(i * 1.9 + seed) * TAU, Lq * 0.22, LITR(p, i)); }
}
/** grass tuft: blades fanning up from (x, y), h tall, sway rad */
export function lalang(c: C2, p: Pal, x: number, y: number, h: number, sway: number, seed: number, col: string, lw = 1.5, n = 7) {
  c.fillStyle = col; c.beginPath();
  for (let j = 0; j < n; j++) {
    const s = (j - (n - 1) / 2) / ((n - 1) / 2), hh = h * (0.5 + 0.5 * hash(seed + j)), sw = s * 0.55 + sway * (0.7 + 0.5 * hash(seed + j * 3)) + 0.12 * (hash(seed + j * 5) - 0.5);
    const bx = x + s * (4 + lw * 2), w = lw * 1.9, tx = bx + sw * hh * 0.62, ty = y - hh + Math.abs(sw) * hh * 0.28, cx = bx + sw * hh * 0.18, cy = y - hh * 0.62;
    c.moveTo(bx - w / 2, y); c.quadraticCurveTo(cx - w * 0.3, cy, tx, ty); c.quadraticCurveTo(cx + w * 0.3, cy, bx + w / 2, y);
  }
  c.fill();
  void p;
}
export function fern(c: C2, x: number, y: number, Lf: number, a: number, sway: number, col: string, lw = 1.6) {
  const aa = a + sway, ex = x + Math.cos(aa) * Lf, ey = y + Math.sin(aa) * Lf + Lf * 0.25, mx = x + Math.cos(aa) * Lf * 0.5, my = y + Math.sin(aa) * Lf * 0.5 - Lf * 0.05;
  c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(mx, my, ex, ey);
  for (let k = 1; k < 12; k++) { const q = k / 12, qx = (1 - q) * (1 - q) * x + 2 * (1 - q) * q * mx + q * q * ex, qy = (1 - q) * (1 - q) * y + 2 * (1 - q) * q * my + q * q * ey, ll = Lf * 0.17 * Math.sin(q * Math.PI * 0.9 + 0.2);
    c.moveTo(qx, qy); c.lineTo(qx + Math.cos(aa - 1.2) * ll, qy + Math.sin(aa - 1.2) * ll + ll * 0.3); c.moveTo(qx, qy); c.lineTo(qx + Math.cos(aa + 1.2) * ll, qy + Math.sin(aa + 1.2) * ll + ll * 0.3); }
  c.stroke();
}
/** fern clump; part = signed lean of the whole clump (rad): + leans right, - leans left (the "parting") */
export function fernClump(c: C2, x: number, y: number, Lf: number, sway: number, seed: number, col: string, lw = 1.6, part = 0) {
  for (let j = 0; j < 7; j++) { const a = -Math.PI / 2 + (j / 6 - 0.5) * 2.6 + (hash(seed + j) - 0.5) * 0.2; fern(c, x, y, Lf * (0.7 + 0.4 * hash(seed + j * 2)), a + part * (0.6 + 0.4 * hash(seed + j * 7)), sway * (0.5 + hash(j + seed)), col, lw); }
}
export function crown(k: C2, x: number, y: number, r: number, seed: number, col: string, n = 26) {
  k.fillStyle = col; for (let i = 0; i < n; i++) { const a = hash(seed + i * 1.3) * TAU, q = r * Math.sqrt(hash(seed + i * 2.7)), s = r * (0.22 + 0.2 * hash(seed + i * 4.1));
    k.beginPath(); k.ellipse(x + Math.cos(a) * q * 1.3, y + Math.sin(a) * q * 0.7, s, s * 0.55, hash(seed + i * 5.9) * 3, 0, TAU); k.fill(); }
}
export function specks(c: C2, p: Pal, t: number, n: number, x0: number, x1: number, y0: number, y1: number, seed: number, a = 0.35) {
  for (let i = 0; i < n; i++) {
    const x = x0 + fmod(hash(i * 2.3 + seed) * (x1 - x0) + t * (4 + 6 * hash(i)), x1 - x0), y = y0 + fmod(hash(i * 4.1 + seed) * (y1 - y0) - t * (3 + 5 * hash(i * 1.3)), y1 - y0);
    c.fillStyle = pc(p, `rgba(255,250,235,${a * (0.5 + 0.5 * Math.sin(t * 1.3 + i))})`, `rgba(170,190,230,${a * 0.8 * (0.5 + 0.5 * Math.sin(t * 1.3 + i))})`); c.beginPath(); c.arc(x, y, 1 + 1.5 * hash(i * 7.7), 0, TAU); c.fill();
  }
}
export function butterfly(c: C2, p: Pal, x: number, y: number, s: number, t: number, i: number) {
  const f = Math.abs(Math.sin(t * 9 + i)); c.fillStyle = pc(p, ["#d8a030", "#e8e0c0", "#c06030"][i % 3], "#2a3048");
  c.beginPath(); c.ellipse(x - s * 0.6 * f, y, s * 0.7 * f + 1, s, 0.3, 0, TAU); c.ellipse(x + s * 0.6 * f, y, s * 0.7 * f + 1, s, -0.3, 0, TAU); c.fill();
}
export function dragonfly(c: C2, p: Pal, x: number, y: number, s: number, t: number) {
  c.strokeStyle = pc(p, "#3a4a5a", "#05080f"); c.lineWidth = Math.max(1.2, s * 0.08); c.beginPath(); c.moveTo(x - s, y); c.lineTo(x + s * 0.4, y); c.stroke();
  const f = Math.sin(t * 40) * 0.3; c.fillStyle = pc(p, "rgba(230,236,240,0.55)", "rgba(120,140,180,0.4)");
  for (const [dx, sg] of [[0.15, 1], [0.15, -1], [-0.1, 1], [-0.1, -1]] as P2[]) { c.beginPath(); c.ellipse(x + dx * s, y + sg * s * 0.35 * (1 + f), s * 0.12, s * 0.38, 0, 0, TAU); c.fill(); }
}
export function cicada(c: C2, p: Pal, x: number, y: number, s: number, t: number, cr: number) {
  const v = cr * Math.pow(pos(Math.sin(t * 31)), 2); c.fillStyle = pc(p, "#4a4030", "#04060c"); c.beginPath(); c.ellipse(x, y, 5 * s, 11 * s, 0, 0, TAU); c.fill();
  c.fillStyle = pc(p, `rgba(230,226,206,${0.5 + 0.3 * v})`, "rgba(90,110,150,0.5)"); c.beginPath(); c.ellipse(x - 3 * s, y + 4 * s, 3 * s, 10 * s, 0.15 + 0.05 * v, 0, TAU); c.ellipse(x + 3 * s, y + 4 * s, 3 * s, 10 * s, -0.15 - 0.05 * v, 0, TAU); c.fill();
}
export function squirrel(c: C2, p: Pal, x: number, y: number, s: number, t: number) {
  const tw = Math.sin(t * 2.1) * 0.4, col = pc(p, "#6a4a2e", "#05070e"); c.fillStyle = col; c.strokeStyle = col;
  c.beginPath(); c.ellipse(x, y, 7 * s, 16 * s, 0.1, 0, TAU); c.fill(); c.beginPath(); c.arc(x + 2 * s, y - 18 * s, 6 * s, 0, TAU); c.fill();
  c.lineWidth = 7 * s; c.lineCap = "round"; c.beginPath(); c.moveTo(x - 2 * s, y + 12 * s); c.quadraticCurveTo(x - 16 * s, y + 26 * s + tw * 8 * s, x - 14 * s + tw * 6 * s, y + 42 * s); c.stroke(); c.lineCap = "butt";
}

// ------------------------------------------------------------------ "katanya" (his own claim): amber grade + grain + vignette, call last in draw()
let GRAIN: HTMLCanvasElement | null = null;
function grainCv() {
  if (GRAIN) return GRAIN;
  const g = document.createElement("canvas"); g.width = 360; g.height = 640; const x = g.getContext("2d")!, im = x.createImageData(360, 640);
  for (let i = 0; i < im.data.length; i += 4) { const v = 128 + (hash(i * 0.0173 + 7.1) - 0.5) * 255; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; }
  x.putImageData(im, 0, 0); GRAIN = g; return g;
}
export function amber(c: C2, p: Pal, t: number, k = 1) {
  if (k <= 0.001) return;
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.filter = "none";
  if (lit(p)) { c.globalCompositeOperation = "multiply"; c.fillStyle = `rgb(255,${Math.round(255 - 40 * k)},${Math.round(255 - 92 * k)})`; c.fillRect(0, 0, W, H); }
  else { c.globalCompositeOperation = "lighter"; const lk = c.createRadialGradient(W * 0.3, H * 0.3, 0, W * 0.3, H * 0.3, 900); lk.addColorStop(0, `rgba(120,62,20,${(0.14 + 0.03 * Math.sin(t * 0.7)) * k})`); lk.addColorStop(1, "rgba(120,62,20,0)"); c.fillStyle = lk; c.fillRect(0, 0, W, H); }
  c.globalCompositeOperation = "source-over";
  const vg = c.createRadialGradient(W / 2, H * 0.48, H * 0.25, W / 2, H * 0.5, H * 0.7); vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, `rgba(12,4,0,${0.42 * k})`); c.fillStyle = vg; c.fillRect(0, 0, W, H);
  const f = Math.floor(t * 15), ox = Math.floor(hash(f * 1.7) * 300), oy = Math.floor(hash(f * 2.3) * 500);
  c.globalAlpha = 0.07 * k; c.globalCompositeOperation = "overlay"; c.drawImage(grainCv(), -ox, -oy, W + 900, H + 1500); c.globalAlpha = 1; c.globalCompositeOperation = "source-over";
  c.strokeStyle = pc(p, "rgba(40,20,10,0.22)", "rgba(0,0,0,0.3)"); c.lineWidth = 1.5; c.beginPath(); const hx = 120 + 30 * Math.sin(t * 0.4); c.moveTo(hx, 1540); c.quadraticCurveTo(hx + 20, 1600, hx - 10, 1660); c.stroke(); // film hair
  c.restore();
}

// ------------------------------------------------------------------ durian props
/** a durian fruit (spiky oval), r = half width */
export function durianFruit(c: C2, p: Pal, x: number, y: number, r: number, rot = 0, stalk = true) {
  c.save(); c.translate(x, y); c.rotate(rot);
  const body = pc(p, "#74763a", "#0d1828"), spike = pc(p, "#5a5c2a", "#0a1322");
  if (stalk) { c.strokeStyle = pc(p, "#5a4a30", "#070b14"); c.lineWidth = Math.max(1.5, r * 0.16); c.beginPath(); c.moveTo(0, -r * 1.05); c.lineTo(r * 0.05, -r * 1.7); c.stroke(); }
  c.fillStyle = spike; c.beginPath();
  for (let i = 0; i < 22; i++) { const a = (i / 22) * TAU, ex = Math.cos(a) * r * 0.92, ey = Math.sin(a) * r * 1.1, nx = Math.cos(a), ny = Math.sin(a) * 0.85; c.moveTo(ex - ny * r * 0.1, ey + nx * r * 0.1); c.lineTo(ex + nx * r * 0.2, ey + ny * r * 0.2); c.lineTo(ex + ny * r * 0.1, ey - nx * r * 0.1); }
  c.fill();
  c.fillStyle = body; c.beginPath(); c.ellipse(0, 0, r * 0.94, r * 1.12, 0, 0, TAU); c.fill();
  if (lit(p)) {
    c.strokeStyle = "rgba(40,36,10,0.45)"; c.lineWidth = Math.max(0.8, r * 0.05); c.beginPath();
    for (let i = 0; i < 16; i++) { const a = hash(i * 3.7 + 1) * TAU, q = Math.sqrt(hash(i * 1.9 + 2)) * 0.8, px = Math.cos(a) * r * q * 0.9, py = Math.sin(a) * r * q * 1.05; c.moveTo(px - r * 0.07, py + r * 0.05); c.lineTo(px, py - r * 0.06); c.lineTo(px + r * 0.07, py + r * 0.05); }
    c.stroke(); c.fillStyle = "rgba(255,250,220,0.14)"; c.beginPath(); c.ellipse(-r * 0.35, -r * 0.4, r * 0.18, r * 0.3, 0.4, 0, TAU); c.fill();
  } else { c.fillStyle = "rgba(70,92,132,0.25)"; c.beginPath(); c.ellipse(-r * 0.35, -r * 0.4, r * 0.25, r * 0.4, 0.4, 0, TAU); c.fill(); }
  c.restore();
}
/** a fallen durian flower: five pale petals round a stamen tuft (s = radius), a = alpha */
export function durianFlower(c: C2, p: Pal, x: number, y: number, s: number, rot: number, a = 1, flat = 0.55) {
  if (a <= 0.01 || s < 0.6) return;
  c.save(); c.translate(x, y); c.scale(1, flat); c.rotate(rot);
  c.fillStyle = FLOWER(p, a); for (let i = 0; i < 5; i++) { const an = (i / 5) * TAU; c.beginPath(); c.ellipse(Math.cos(an) * s * 0.52, Math.sin(an) * s * 0.52, s * 0.52, s * 0.3, an, 0, TAU); c.fill(); }
  c.fillStyle = pc(p, `rgba(214,196,138,${a})`, `rgba(120,132,160,${a * 0.8})`); c.beginPath(); c.arc(0, 0, s * 0.32, 0, TAU); c.fill();
  if (s > 4) { c.strokeStyle = pc(p, `rgba(190,160,90,${a * 0.8})`, `rgba(150,166,200,${a * 0.6})`); c.lineWidth = Math.max(0.8, s * 0.06); c.beginPath(); for (let i = 0; i < 7; i++) { const an = (i / 7) * TAU + 0.3; c.moveTo(0, 0); c.lineTo(Math.cos(an) * s * 0.85, Math.sin(an) * s * 0.85); } c.stroke(); }
  c.restore();
}
/** a flower falling from the canopy: q 0..1 along its fall */
export function fallingFlower(c: C2, p: Pal, x0: number, y0: number, y1: number, q: number, s: number, i: number) {
  if (q <= 0 || q >= 1) return;
  const x = x0 + 30 * Math.sin(q * 7 + i) + 12 * Math.sin(q * 17 + i * 2), y = lerp(y0, y1, q), sp = Math.sin(q * 19 + i);
  c.save(); c.translate(x, y); c.rotate(q * 9 + i); c.scale(0.4 + 0.6 * Math.abs(sp), 1); durianFlower(c, p, 0, 0, s, 0, clamp(Math.min(q * 8, 1)), 1); c.restore();
}
/** parang (Sarawak bush knife) held: hilt at (hx, hy), pointing along angle a (rad, canvas), len = blade length */
export function parangHeld(c: C2, p: Pal, hx: number, hy: number, a: number, len: number) {
  const ca = Math.cos(a), sa = Math.sin(a), nx = -sa, ny = ca, hl = len * 0.36;
  c.save(); c.lineCap = "round";
  c.strokeStyle = pc(p, "#5a3e24", "#070a12"); c.lineWidth = len * 0.075; c.beginPath(); c.moveTo(hx - ca * hl * 0.5, hy - sa * hl * 0.5); c.lineTo(hx + ca * hl * 0.5, hy + sa * hl * 0.5); c.stroke(); // hilt
  c.strokeStyle = pc(p, "#c8b080", "#1a2236"); c.lineWidth = len * 0.02; c.beginPath(); for (let i = 0; i < 4; i++) { const q = -0.35 + i * 0.2; c.moveTo(hx + ca * hl * q + nx * len * 0.04, hy + sa * hl * q + ny * len * 0.04); c.lineTo(hx + ca * hl * q - nx * len * 0.04, hy + sa * hl * q - ny * len * 0.04); } c.stroke(); // rattan binding
  const b0x = hx + ca * hl * 0.5, b0y = hy + sa * hl * 0.5;
  c.fillStyle = pc(p, "#b8bcb8", "#2a3656"); c.beginPath(); c.moveTo(b0x + nx * len * 0.03, b0y + ny * len * 0.03);
  c.quadraticCurveTo(b0x + ca * len * 0.5 + nx * len * 0.05, b0y + sa * len * 0.5 + ny * len * 0.05, b0x + ca * len + nx * len * 0.02, b0y + sa * len + ny * len * 0.02);
  c.quadraticCurveTo(b0x + ca * len * 1.03 - nx * len * 0.06, b0y + sa * len * 1.03 - ny * len * 0.06, b0x + ca * len * 0.85 - nx * len * 0.1, b0y + sa * len * 0.85 - ny * len * 0.1);
  c.quadraticCurveTo(b0x + ca * len * 0.4 - nx * len * 0.06, b0y + sa * len * 0.4 - ny * len * 0.06, b0x - nx * len * 0.03, b0y - ny * len * 0.03); c.closePath(); c.fill();
  c.strokeStyle = pc(p, "rgba(255,255,250,0.7)", "rgba(150,175,215,0.6)"); c.lineWidth = Math.max(1, len * 0.012); c.beginPath(); c.moveTo(b0x - nx * len * 0.06 + ca * len * 0.1, b0y - ny * len * 0.06 + sa * len * 0.1); c.quadraticCurveTo(b0x + ca * len * 0.5 - nx * len * 0.08, b0y + sa * len * 0.5 - ny * len * 0.08, b0x + ca * len * 0.85 - nx * len * 0.09, b0y + sa * len * 0.85 - ny * len * 0.09); c.stroke(); // edge shine
  c.restore();
}

// ------------------------------------------------------------------ Renggi (70): penduduk(old) seed 9 = cap, long-sleeved work shirt, rattan tambok
// on his back, parang sheath at the hip, rubber boots. Calm, steady elder; side view; never a face close-up.
export const RENGGI_SEED = 9;
export const RENGGI_H = sizeFor("elder", "wide");
export const R_STRIDE = 0.72;
export function renggi(c: C2, p: Pal, x: number, y: number, Hh: number, pose0: SidePose, t: number): Joints {
  return penduduk(c, p, x, y, Hh, p.fig, { idle: { t, seed: RENGGI_SEED, amount: 0.6 }, ...pose0 }, { t, seed: RENGGI_SEED, act: "stand", old: true });
}
/** walk phase of the TL.walks range that starts at a (walkPhase() returns the FIRST matching range, which overlaps 0.5 s at a boundary) */
export const walkPh = (a: number, t: number) => { const w = TL.walks.find((q) => Math.abs(q[0] - a) < 1e-6); return w ? (TAU * (t - w[0])) / w[2] : 0; };
export const renggiWalk = (ph: number, Hh: number) => walkDistance(ph, Hh, { stride: R_STRIDE, age: "elder" });

// ================================================================== FOREST KIT (orchard edge, night forest, scenesB follow/nobody)
/** a tall tapering trunk with bark texture and optional buttress fins (cache) */
export function trunk(k: C2, p: Pal, x: number, yb: number, yt: number, w: number, lean: number, seed: number, o: { col?: string; buttress?: number; detail?: number } = {}) {
  const hg = yb - yt, cx = (q: number) => x + lean * hg * q + w * 0.15 * Math.sin(q * 2.3 + seed), wd = (q: number) => w * (1 - 0.4 * q), yq = (q: number) => yb - hg * q, n = 16;
  const band = (f0: number, f1: number, fill: string) => { k.fillStyle = fill; k.beginPath(); for (let i = 0; i <= n; i++) { const q = i / n; k.lineTo(cx(q) - wd(q) / 2 + wd(q) * f0, yq(q)); } for (let i = n; i >= 0; i--) { const q = i / n; k.lineTo(cx(q) - wd(q) / 2 + wd(q) * f1, yq(q)); } k.closePath(); k.fill(); };
  const col = o.col ?? BARK(p, seed);
  band(0, 1, col); band(0.1, 0.32, hi(p, 0.8)); band(0.68, 1, shade(p, 0.3));
  const bt = o.buttress ?? 0;
  if (bt > 0) { // buttress fins: thin plank roots flaring out to both sides + one toward us
    k.fillStyle = col;
    for (const [sd, sp] of [[-1, 1], [1, 0.9], [-0.3, 0.6]] as P2[]) { const fx = x + sd * w * (1.4 + 1.2 * bt) * sp, fy = yb + 6 + 10 * Math.abs(sd); k.beginPath(); k.moveTo(x + sd * w * 0.2, yb - w * 2.2 * bt); k.quadraticCurveTo(x + sd * w * 0.45, yb - w * 0.4, fx, fy); k.lineTo(x + sd * w * 0.1, fy - 2); k.closePath(); k.fill();
      k.strokeStyle = hi(p, 0.9); k.lineWidth = 1.5; k.beginPath(); k.moveTo(x + sd * w * 0.22, yb - w * 2.1 * bt); k.quadraticCurveTo(x + sd * w * 0.5, yb - w * 0.4, fx - sd * 4, fy - 2); k.stroke(); }
  } else { k.fillStyle = col; k.beginPath(); k.moveTo(x - w * 0.85, yb + 4); k.quadraticCurveTo(x - w * 0.5, yb - w * 0.3, x - w * 0.5, yb - w * 0.8); k.lineTo(x + w * 0.5, yb - w * 0.8); k.quadraticCurveTo(x + w * 0.5, yb - w * 0.3, x + w * 0.85, yb + 4); k.closePath(); k.fill(); }
  if ((o.detail ?? 1) <= 0) return;
  for (let i = 0; i < 9; i++) { k.fillStyle = pc(p, `rgba(226,222,196,${0.18 + 0.2 * hash(seed + i)})`, "rgba(60,80,110,0.2)"); const q = hash(seed * 3 + i * 1.7); k.beginPath(); k.ellipse(cx(q) - wd(q) * 0.25 + hash(seed + i * 2.9) * wd(q) * 0.5, yq(q), w * 0.14, w * 0.34, 0, 0, TAU); k.fill(); } // lichen / moss
  if (lit(p)) { k.strokeStyle = "rgba(22,14,10,0.32)"; k.lineWidth = 1; k.beginPath(); const nt = Math.floor(hg / 18); for (let j = 0; j < nt; j++) { const q = (j + hash(seed + j)) / nt, xx = cx(q) + wd(q) * (hash(j * 1.3 + seed) - 0.5) * 0.8, yy = yq(q); k.moveTo(xx, yy); k.lineTo(xx + 1, yy - 8 - 8 * hash(j)); } k.stroke(); }
}
/** a hanging liana (rope vine) from (x0, y0) sagging to (x1, y1) */
export function liana(k: C2, p: Pal, x0: number, y0: number, x1: number, y1: number, sag: number, w: number, seed: number) {
  k.strokeStyle = pc(p, "#5a4a34", "#060a14"); k.lineWidth = w; k.beginPath(); k.moveTo(x0, y0); k.bezierCurveTo(x0 + (x1 - x0) * 0.2, y0 + sag, x0 + (x1 - x0) * 0.8, y1 + sag * 0.6, x1, y1); k.stroke();
  for (let i = 0; i < 6; i++) { const q = hash(seed + i * 2.1), bx = lerp(x0, x1, q), by = lerp(y0, y1, q) + sag * 0.75 * Math.sin(q * Math.PI); leafS(k, bx, by, 18 + 10 * hash(i + seed), Math.PI / 2 + (hash(i * 3 + seed) - 0.5) * 1.6, 6, LEAFD(p, i)); }
}
/** a palm / bertam frond arching from (x, y) */
export function palmFrond(c: C2, x: number, y: number, Lf: number, a: number, droop: number, col: string, lw = 2) {
  const ex = x + Math.cos(a) * Lf, ey = y + Math.sin(a) * Lf + droop * Lf, mx = x + Math.cos(a) * Lf * 0.55, my = y + Math.sin(a) * Lf * 0.55 - Lf * 0.12;
  c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(mx, my, ex, ey);
  for (let k = 1; k < 16; k++) { const q = k / 16, qx = (1 - q) * (1 - q) * x + 2 * (1 - q) * q * mx + q * q * ex, qy = (1 - q) * (1 - q) * y + 2 * (1 - q) * q * my + q * q * ey, ll = Lf * 0.22 * Math.sin(q * Math.PI * 0.85 + 0.15);
    c.moveTo(qx, qy); c.lineTo(qx + Math.cos(a + 1.9) * ll * 0.4, qy + ll * 0.9); c.moveTo(qx, qy); c.lineTo(qx + Math.cos(a - 1.9) * ll * 0.4, qy + ll * 0.85); }
  c.stroke();
}
/** a big heart-shaped understory leaf (keladi) on a stalk */
export function bigLeaf(c: C2, p: Pal, x: number, y: number, s: number, a: number, col: string) {
  const tx = x + Math.cos(a) * s * 0.4, ty = y + Math.sin(a) * s * 0.4 - s * 0.5;
  c.strokeStyle = col; c.lineWidth = Math.max(1.5, s * 0.04); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x, ty + s * 0.2, tx, ty); c.stroke();
  c.save(); c.translate(tx, ty); c.rotate(a + Math.PI / 2); c.fillStyle = col; c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(-s * 0.5, -s * 0.15, -s * 0.45, s * 0.5, 0, s * 0.75); c.bezierCurveTo(s * 0.45, s * 0.5, s * 0.5, -s * 0.15, 0, 0); c.fill();
  c.strokeStyle = pc(p, "rgba(230,236,200,0.35)", "rgba(60,80,110,0.3)"); c.lineWidth = 1; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, s * 0.7); for (let i = 1; i < 4; i++) { c.moveTo(0, s * 0.16 * i); c.lineTo(-s * 0.3, s * 0.16 * i + s * 0.12); c.moveTo(0, s * 0.16 * i); c.lineTo(s * 0.3, s * 0.16 * i + s * 0.12); } c.stroke(); c.restore();
}
/** durian tree (cache): straight trunk, near-horizontal drooping branches with dense leaf masses, fruits hanging under them */
export function durianTree(k: C2, p: Pal, x: number, yb: number, yt: number, w: number, seed: number, o: { fruits?: number; dark?: boolean } = {}) {
  trunk(k, p, x, yb, yt, w, 0.0, seed, { col: pc(p, ["#7e6650", "#8a705a"][seed & 1], "#0b111e") });
  const hg = yb - yt, nb = 8;
  for (let i = 0; i < nb; i++) {
    const q = 0.42 + 0.56 * (i / (nb - 1)), by = yb - hg * q, sd = i % 2 ? 1 : -1, Lb = w * (3.4 - 1.6 * (i / nb)) * (0.8 + 0.4 * hash(seed + i)), ex = x + sd * Lb, ey = by + Lb * 0.22;
    k.strokeStyle = pc(p, "#6e5844", "#0a0f1c"); k.lineWidth = w * (0.22 - 0.1 * (i / nb)); k.beginPath(); k.moveTo(x, by); k.quadraticCurveTo(x + sd * Lb * 0.5, by - Lb * 0.1, ex, ey); k.stroke();
    for (let j = 0; j < 5; j++) { const qq = 0.35 + j * 0.16, lx = lerp(x, ex, qq), ly = lerp(by, ey, qq) - Lb * 0.06 * Math.sin(qq * Math.PI); crown(k, lx, ly - w * 0.25, w * (0.75 + 0.3 * hash(seed + i * 7 + j)), seed * 31 + i * 9 + j, LEAFD(p, i + j), 18); }
    const nf = o.fruits ?? 2; for (let f = 0; f < nf; f++) { if (hash(seed + i * 3.3 + f) < 0.45) continue; const qq = 0.4 + 0.45 * hash(seed + i * 1.7 + f * 2.3), fx = lerp(x, ex, qq), fy = lerp(by, ey, qq) + w * 0.55; durianFruit(k, p, fx, fy, w * 0.2, (hash(i + f) - 0.5) * 0.4); }
  }
  crown(k, x, yt + w * 0.4, w * 1.6, seed * 7 + 3, LEAFD(p, seed), 30);
}

// ================================================================== THE ORCHARD AT THE FOREST EDGE (hook, leaves b, search b, B police b, question)
// Forest edge base OR.edge; the trail mouth (a dark gap) at OR.gap; the half-cut durian tree OR.cut (notch on its right side, his side).
export const OR = { edge: 1010, gap: [722, 985] as P2, tree: { x: 300, yb: 1300, w: 150 }, notchY: 1000 };
/** perspective: standing height of an adult at ground y (forest edge ~290, cut tree base ~640) */
export const orH = (y: number) => 1.164 * (y - 760);
const TR0: P2 = [470, 2000], TR1: P2 = [560, 1440], TR2: P2 = [790, 1230], TR3: P2 = [722, 985];
export const trailAt = (q: number): P2 => { const u = 1 - q; return [u * u * u * TR0[0] + 3 * u * u * q * TR1[0] + 3 * u * q * q * TR2[0] + q * q * q * TR3[0], u * u * u * TR0[1] + 3 * u * u * q * TR1[1] + 3 * u * q * q * TR2[1] + q * q * q * TR3[1]]; };
function orFar(k: C2, p: Pal) {
  const g = k.createLinearGradient(0, -300, 0, 1150); g.addColorStop(0, pc(p, "#b8b4a0", "#08101f")); g.addColorStop(0.55, pc(p, "#e2d6b8", "#16223c")); g.addColorStop(1, pc(p, "#d4caa8", "#1a2846")); k.fillStyle = g; k.fillRect(-300, -300, 1680, 1450);
  k.fillStyle = pc(p, "#a4a48c", "#0a1426"); k.beginPath(); k.moveTo(-300, 1000); for (let x = -300; x <= 1380; x += 20) k.lineTo(x, 640 - 90 * Math.exp(-Math.pow((x - 900) / 300, 2)) - 40 * Math.sin(x * 0.006 + 1) - 14 * hash(x)); k.lineTo(1380, 1150); k.lineTo(-300, 1150); k.closePath(); k.fill(); // far ridge
  for (let i = 0; i < 60; i++) crown(k, -300 + hash(i * 2.7) * 1680, 600 + hash(i * 1.9) * 160, 60 + 50 * hash(i * 3), 100 + i * 7, pc(p, ["#8e927a", "#9a9c82", "#868a72"][i % 3], ["#0a1324", "#0b1528", "#091222"][i % 3]), 22);
  for (let i = 0; i < 5; i++) { const x = -200 + i * 360 + 80 * hash(i * 9); k.strokeStyle = pc(p, "#8a8672", "#0a1222"); k.lineWidth = 9; k.beginPath(); k.moveTo(x, 760); k.lineTo(x + 6, 300 + 60 * hash(i)); k.stroke(); crown(k, x + 6, 290 + 60 * hash(i), 120, 200 + i, pc(p, "#8a8e76", "#0b1426"), 28); } // emergent tualang-like crowns
}
function orEdge(k: C2, p: Pal) {
  const e = OR.edge;
  // the canopy mass + the dark under-canopy
  const g = k.createLinearGradient(0, 420, 0, e + 20); g.addColorStop(0, pc(p, "#5e6648", "#060c18")); g.addColorStop(1, pc(p, "#3e4430", "#03060d")); k.fillStyle = g; k.fillRect(-300, 520, 1680, e - 500);
  for (let i = 0; i < 70; i++) crown(k, -300 + hash(i * 1.7) * 1680, 420 + hash(i * 2.3) * 200, 80 + 50 * hash(i * 3.1), 300 + i * 5, pc(p, ["#5e6a44", "#687450", "#56603e", "#6e7852"][i & 3], ["#060c18", "#070e1a", "#050a15", "#08101c"][i & 3]), 26);
  // the trail gap: a darker, deeper opening between two trunks
  const [gx, gy] = OR.gap, gg = k.createRadialGradient(gx, gy - 40, 10, gx, gy - 60, 220); gg.addColorStop(0, pc(p, "rgba(18,16,10,0.85)", "rgba(0,0,0,0.85)")); gg.addColorStop(1, pc(p, "rgba(18,16,10,0)", "rgba(0,0,0,0)")); k.fillStyle = gg; k.fillRect(gx - 240, gy - 300, 480, 340);
  // trunks of the forest wall (two framing the gap)
  for (let i = 0; i < 34; i++) { const x = -260 + hash(i * 3.3) * 1600; if (Math.abs(x - gx) < 70) continue; const w = 10 + 30 * hash(i * 1.9); trunk(k, p, x, e + 8 * hash(i), 380, w, (hash(i * 4.4) - 0.5) * 0.03, 400 + i, { col: pc(p, ["#6a6050", "#5e5646", "#746a58"][i % 3], "#060b16"), detail: w > 26 ? 1 : 0 }); }
  trunk(k, p, gx - 95, e + 4, 360, 34, -0.02, 451, { col: pc(p, "#5e5444", "#050a14"), buttress: 0.5 }); trunk(k, p, gx + 100, e + 6, 360, 40, 0.02, 452, { col: pc(p, "#625848", "#050a14"), buttress: 0.6 });
  for (let i = 0; i < 12; i++) liana(k, p, -200 + hash(i * 5.1) * 1480, 480 + 60 * hash(i), -200 + hash(i * 2.7) * 1480, 560 + 200 * hash(i * 3), 120 + 160 * hash(i * 7), 2 + 2 * hash(i), 500 + i);
  // understory along the base: palms, big leaves, ferns (leave the gap open)
  for (let i = 0; i < 26; i++) { const x = -260 + hash(i * 6.1) * 1600; if (Math.abs(x - gx) < 90) continue; for (let j = 0; j < 7; j++) palmFrond(k, x, e + 10, 90 + 60 * hash(i + j), -Math.PI / 2 + (j - 3) * 0.42, 0.25, FERN(p, i + j), 2); }
  for (let i = 0; i < 18; i++) { const x = -260 + hash(i * 8.3) * 1600; if (Math.abs(x - gx) < 110) continue; bigLeaf(k, p, x, e + 16, 60 + 40 * hash(i), -Math.PI / 2 + (hash(i * 2) - 0.5) * 1.4, LEAFD(p, i)); }
  k.fillStyle = pc(p, "#6e6a48", "#070c16"); k.fillRect(-300, e, 1680, 30);
}
function orGround(k: C2, p: Pal) {
  const e = OR.edge, g = k.createLinearGradient(0, e, 0, 2200); g.addColorStop(0, pc(p, "#9a9662", "#0c1526")); g.addColorStop(0.35, pc(p, "#8a8452", "#0a1220")); g.addColorStop(1, pc(p, "#6a623e", "#070c18")); k.fillStyle = g; k.fillRect(-300, e, 1680, 2200 - e);
  // mown grass texture in perspective, a worn dirt patch round the cut tree, leaf litter, twigs, old durian husks (eaten), stones
  for (let i = 0; i < 420; i++) { const y = e + Math.pow(hash(i * 2.9), 1.4) * (2150 - e), x = -280 + hash(i * 1.7) * 1640, s = 0.3 + 1.2 * (y - e) / 1100; lalang(k, p, x, y, (10 + 14 * hash(i)) * s, (hash(i * 5) - 0.5) * 0.8, 900 + i, GRASS(p, i), Math.max(0.8, 1.1 * s), 5); }
  k.fillStyle = SOIL(p); k.globalAlpha = 0.5; k.beginPath(); k.ellipse(OR.tree.x + 40, OR.tree.yb + 10, 220, 34, 0, 0, TAU); k.fill(); k.globalAlpha = 1;
  litter(k, p, -280, 1360, e + 20, 2150, 520, 61, 1.2);
  for (let i = 0; i < 16; i++) { const x = -200 + hash(i * 4.3) * 1480, y = e + 60 + hash(i * 2.1) * 900, s = 0.5 + (y - e) / 900; k.strokeStyle = pc(p, "#6a5030", "#05080f"); k.lineWidth = 2.5 * s; k.beginPath(); k.moveTo(x, y); k.lineTo(x + 40 * s, y - 6 * s); k.lineTo(x + 60 * s, y + 2 * s); k.stroke(); } // twigs
  for (let i = 0; i < 6; i++) { const x = 820 + hash(i * 3.3) * 400, y = 1320 + hash(i * 1.1) * 400; k.fillStyle = pc(p, "#8a7a40", "#0a1222"); k.beginPath(); k.ellipse(x, y, 26, 12, hash(i) * 2, Math.PI, TAU); k.fill(); k.fillStyle = pc(p, "#e8dca8", "#141c30"); k.beginPath(); k.ellipse(x, y - 2, 20, 7, hash(i) * 2, Math.PI, TAU); k.fill(); } // opened husks
  for (let i = 0; i < 14; i++) { k.fillStyle = pc(p, "#9a9284", "#10141e"); k.beginPath(); k.ellipse(-150 + hash(i * 4.1) * 1400, e + 120 + hash(i * 2.3) * 900, 8 + 10 * hash(i), 5 + 5 * hash(i), 0, 0, TAU); k.fill(); }
  // fallen durians lying near the trees
  for (const [x, y, r, a] of [[180, 1360, 24, 0.4], [470, 1330, 21, -0.6], [560, 1395, 26, 1.1], [905, 1205, 17, 0.3]] as [number, number, number, number][]) { k.fillStyle = shade(p, 0.35); k.beginPath(); k.ellipse(x + 6, y + r * 0.9, r * 1.2, r * 0.3, 0, 0, TAU); k.fill(); durianFruit(k, p, x, y, r, a, false); }
}
function orTrees(k: C2, p: Pal) { // the orchard's other durian trees, standing between us and the forest edge
  durianTree(k, p, 80, 1060, -260, 54, 11, { fruits: 2 }); durianTree(k, p, 520, 1045, -200, 44, 12, { fruits: 1 }); durianTree(k, p, 990, 1180, -300, 86, 13, { fruits: 3 });
}
function orCutTree(k: C2, p: Pal) { const { x, yb, w } = OR.tree; durianTree(k, p, x, yb, -420, w, 21, { fruits: 2 }); }
function orNear(k: C2, p: Pal) {
  for (let i = 0; i < 46; i++) { const x = -260 + hash(i * 4.7) * 1600, y = 1780 + hash(i * 2.1) * 360; lalang(k, p, x, y, 120 + 120 * hash(i), (hash(i * 3) - 0.5) * 0.6, 1300 + i, pc(p, ["#6e6c3a", "#7a7642", "#5e5e32"][i % 3], "#03060c"), 2.6, 9); }
  for (let i = 0; i < 10; i++) fernClump(k, -200 + hash(i * 6.1) * 1480, 1880 + hash(i * 2.7) * 200, 150 + 60 * hash(i), 0, 1400 + i, pc(p, "#4e6030", "#03060c"), 2.4);
}
/** the notch on the right side of the cut tree (live): depth 0..1 */
export function notchCut(c: C2, p: Pal, depth: number) {
  if (depth <= 0.01) return;
  const { w } = OR.tree, y = OR.notchY, re = cutEdge() - 2, dp = depth * w * 0.42, hh = 14 + 20 * depth;
  c.fillStyle = pc(p, "#e8d2a0", "#2a3250"); poly(c, [[re + 2, y - hh], [re - dp, y + 2], [re + 2, y + hh * 0.55]]); c.fill(); // pale fresh wood
  c.fillStyle = pc(p, "rgba(120,80,40,0.55)", "rgba(0,0,0,0.5)"); poly(c, [[re - dp, y + 2], [re + 2, y + hh * 0.55], [re + 2, y + hh * 0.2]]); c.fill(); // lower face in shade
  c.strokeStyle = INKL(p, 1); c.lineWidth = 2; c.beginPath(); c.moveTo(re + 3, y - hh); c.lineTo(re - dp, y + 2); c.lineTo(re + 3, y + hh * 0.55); c.stroke();
  if (lit(p)) { c.strokeStyle = "rgba(160,110,60,0.5)"; c.lineWidth = 1; c.beginPath(); for (let i = 1; i < 5; i++) { const q = i / 5; c.moveTo(re, y - hh * (1 - q)); c.lineTo(re - dp * q, y + 2 - hh * 0.1 * q); } c.stroke(); } // growth rings / chop marks
}
/** the parang left in the cut: blade buried in the notch, the hilt sticking out to the right */
export function parangStuck(c: C2, p: Pal, wob = 0) {
  const re = cutEdge(), y = OR.notchY;
  c.save(); c.beginPath(); c.rect(re - OR.tree.w * 0.3, y - 400, 800, 800); c.clip(); // the blade is buried in the cut: only the last bit + the hilt show
  parangHeld(c, p, re + 58, y + 10, Math.PI + 0.14 + wob, 130); c.restore();
  c.strokeStyle = INKL(p, 1); c.lineWidth = 2; c.beginPath(); c.moveTo(re - OR.tree.w * 0.3, y - 4); c.lineTo(re - OR.tree.w * 0.3, y + 14); c.stroke();
}
/** the cut tree's right bark edge at the notch height (same curve as trunk()) */
export function cutEdge() { const { x, yb, w } = OR.tree, q = (yb - OR.notchY) / (yb + 420); return x + w * 0.15 * Math.sin(q * 2.3 + 21) + (w * (1 - 0.4 * q)) / 2; }
export type OrchardO = { tod: "pm" | "am" | "day"; cut?: number; parang?: boolean; trail?: number; part?: number; mouth?: number; drop?: number; behind?: () => void; front?: () => void; chips?: number; extraFlowers?: number };
/** the orchard, pure function of t. drop = durian fall progress (-1 none, 0..1 falling, >1 landed); trail = flower trail visibility */
export function drawOrchard(c: C2, p: Pal, L: LayerFn, t: number, o: OrchardO) {
  const g0 = gust(t), ms = mist(Math.max(0, t)), cr = cricketsOn(Math.max(0, t)), trail = o.trail ?? 0, part = o.part ?? 0, mouth = o.mouth ?? 0.4;
  L(0.4); cachedBlur(c, p, "h22_or_far", -300, -300, 1680, 1450, 0.4, 2.5, (k) => orFar(k, p));
  if (DK(p)) glowDot(c, o.tod === "am" ? 1000 : 80, o.tod === "day" ? 100 : 260, 460, 0.2, "255,214,160");
  for (let i = 0; i < 4; i++) { const q = fmod((t + i * 3.1) / 11, 1); flyer(c, lerp(-140, 1220, q), 300 + i * 60 + 40 * Math.sin(q * 6 + i), 9 + 2 * i, 0.5 + 0.5 * Math.sin(t * 8 + i * 1.7), pc(p, "#3a3028", "#04060e")); } // birds far
  { const q = fmod((t + 6) / 14, 1); hornbill(c, p, lerp(1250, -200, q), 470 + 50 * Math.sin(q * 4), 34, 0.5 + 0.5 * Math.sin(t * 3.2)); } // a hornbill crossing (Sarawak)
  fogBand(c, p, 760, 120, (lit(p) ? 0.3 : 0.36) * (0.6 + ms), t, 2, -300, 1380);
  L(0.7); cached(c, p, "h22_or_edge", -300, 300, 1680, 760, 0.5, (k) => orEdge(k, p));
  for (let i = 0; i < 16; i++) { const x = -200 + i * 96 + 30 * hash(i * 7), y = 560 + 60 * hash(i); leafS(c, x, y, 40, -Math.PI / 2 + 0.3 * Math.sin(t * 0.8 + i) * (0.4 + g0) + (hash(i) - 0.5), 11, LEAFD(p, i)); } // canopy leaves stirring
  for (let i = 0; i < 5; i++) { const x = -100 + i * 300 + 50 * hash(i * 2), sw = 0.08 * Math.sin(t * 0.7 + i * 1.3) * (0.5 + g0); c.strokeStyle = pc(p, "#5a4a34", "#060a14"); c.lineWidth = 2.5; c.beginPath(); c.moveTo(x, 520); c.quadraticCurveTo(x + 40 + 200 * sw, 700, x + 20 + 300 * sw, 880); c.stroke(); } // hanging lianas swaying
  cicada(c, p, OR.gap[0] - 95, 860, 1.3, t, cr); cicada(c, p, 255, 760, 1.1, t + 1, cr);
  // the trail mouth: ferns deeper in the gap part at [cantik]; ferns at the mouth sway as if someone just passed
  { const [gx, gy] = OR.gap;
    for (let i = 0; i < 4; i++) { const sd = i % 2 ? 1 : -1, x = gx + sd * (16 + 14 * i), y = gy - 22 + 4 * i; fernClump(c, x, y, 32 + 6 * i, 0.06 * Math.sin(t * 1.4 + i), 600 + i, FERN(p, i), 1.3, sd * 0.45 * part); }
    for (let i = 0; i < 6; i++) { const sd = i % 2 ? 1 : -1, x = gx + sd * (60 + 26 * Math.floor(i / 2)), y = gy + 12 + 12 * Math.floor(i / 2), osc = Math.sin(t * 2.3 + i * 0.9) * (0.55 + 0.45 * Math.sin(t * 0.47 + i)); fernClump(c, x, y, 70 + 18 * Math.floor(i / 2), 0.1 * osc * (0.4 + mouth), 620 + i, FERN(p, i + 1), 1.8, sd * (0.16 * mouth + 0.08 * osc * mouth)); } }
  fogBand(c, p, OR.edge - 20, 70, (lit(p) ? 0.26 : 0.34) * (0.6 + ms), t * 1.2, 6, -300, 1380);
  L(0.85); cached(c, p, "h22_or_trees", -300, -300, 1680, 1520, 0.5, (k) => orTrees(k, p));
  for (let i = 0; i < 3; i++) { const sw = 0.04 * Math.sin(t * 1.1 + i * 2) * (0.5 + g0); durianFruit(c, p, [700, 1180, 1120][i] + 60 * sw, [520, 560, 690][i], [12, 17, 15][i], sw * 2); } // fruits on the right tree swinging
  squirrel(c, p, 1004, 860 + 30 * Math.sin(t * 0.35), 1.4, t);
  L(1); cached(c, p, "h22_or_gnd", -300, OR.edge, 1680, 1200, 0.5, (k) => orGround(k, p));
  // the flower trail into the gap (pale, lying flat, fainter with depth); a few tremble
  if (trail > 0.01) for (let i = 0; i < 96; i++) {
    const q = Math.pow((i + hash(i * 1.3)) / 96, 0.85), [bx, by] = trailAt(q), w = lerp(70, 6, Math.pow(q, 0.7)), off = (hash(i * 2.7) - 0.5) * 2 * w, s = lerp(15, 2.6, Math.pow(q, 0.6)), tr = 0.08 * Math.sin(t * 2 + i) * gs(fmod(t * 0.3 + hash(i), 1) - 0.5, 0.2);
    durianFlower(c, p, bx + off, by + (hash(i * 5.3) - 0.5) * w * 0.25, s, hash(i * 3.1) * TAU + tr, trail * lerp(1, 0.4, q));
  }
  if (DK(p) && trail > 0.01) for (let i = 0; i < 6; i++) { const [bx, by] = trailAt(0.1 + i * 0.15); lowGlow(c, bx, by, 90 - 10 * i, 24, 0.05 * trail, "170,186,214"); }
  for (let i = 0; i < 3; i++) { const q = fmod(t / 5.5 + i / 3, 1), [bx] = trailAt(0.2 + 0.25 * i); fallingFlower(c, p, bx + 40, 300, 1250 + 220 * (1 - i * 0.4) * (1 - 0.5 * i), q, 9 - 2 * i, i); } // flowers still drifting down
  for (let i = 0; i < (o.extraFlowers ?? 0); i++) { const q = fmod(t / 4.2 + i / 5 + 0.13, 1), [bx, by] = trailAt(0.08 + i * 0.12); fallingFlower(c, p, bx - 30, 200, by, q, 11, i + 7); }
  // ground life: grass near the trail, butterflies, a dragonfly, ants on the cut tree, gnats in the beams
  for (let i = 0; i < 26; i++) { const x = -200 + i * 60 + 22 * hash(i * 2.2), y = 1060 + (i % 5) * 70 + 20 * hash(i); lalang(c, p, x, y, 26 + 16 * (y - 1000) / 300, 0.16 * Math.sin(t * 1.2 + i * 0.7) * (0.5 + g0), 2000 + i, GRASS(p, i + 2), 1.4, 6); }
  for (let i = 0; i < 3; i++) { const a = t * 0.8 + i * 2.1; butterfly(c, p, 600 + 220 * Math.sin(a * 0.7 + i), 1150 + 90 * Math.sin(a * 1.2 + i), 9, t, i); }
  { const q = fmod(t / 6, 1); dragonfly(c, p, lerp(1200, -120, q), 1120 + 60 * Math.sin(q * 13) + 18 * Math.sin(t * 5), 20, t); }
  for (let i = 0; i < 8; i++) { const a = t * (2 + 0.3 * i) + i; c.fillStyle = pc(p, "#2a2018", "#020308"); c.beginPath(); c.arc(460 + Math.cos(a) * 60, 1100 + Math.sin(a * 1.3) * 40, 1.6, 0, TAU); c.fill(); } // gnats
  if (o.behind) o.behind();
  // falling durian (hook [durian]): from the cut tree's right branch to the ground, one small bounce
  if (o.drop !== undefined && o.drop >= 0) { const d = o.drop, fx = 470, y0 = 470, y1 = 1325; let fy = y1, rot = 0.4; if (d < 1) { fy = lerp(y0, y1, d * d); rot = 0.4 + d * 1.5; } else { const k = d - 1; fy = y1 - 22 * Math.exp(-k * 6) * Math.abs(Math.sin(k * 9)); rot = 1.9 + 0.3 * (1 - Math.exp(-k * 4)); }
    if (d >= 1) groundShadow(c, p, fx + 8, y1 + 20, 30, 7, 0.35); durianFruit(c, p, fx + (d < 1 ? 6 * d : 6 + 10 * (1 - Math.exp(-(d - 1) * 4))), fy, 21, rot, d < 0.02);
    if (d > 1 && d < 1.6) for (let i = 0; i < 8; i++) { const k = (d - 1) / 0.6, a = -Math.PI * (0.15 + 0.7 * hash(i)); c.fillStyle = LITR(p, i); c.globalAlpha = 1 - k; c.beginPath(); c.arc(fx + Math.cos(a) * 60 * k, y1 + 18 + Math.sin(a) * 40 * k + 50 * k * k, 2.5, 0, TAU); c.fill(); c.globalAlpha = 1; } } // dust and leaf bits kicked up
  // the cut tree (cache) + notch + parang + fresh chips round its base
  L(1); cached(c, p, "h22_or_cut", -300, -440, 1000, 1800, 0.5, (k) => orCutTree(k, p));
  antLine(c, OR.tree.x - 30, 1270, OR.tree.x - 10, 820, 9, t, pc(p, "#2a1810", "#03040a"), 0.04);
  notchCut(c, p, o.cut ?? 0);
  if (o.parang) parangStuck(c, p);
  const ch = o.chips ?? (o.cut ?? 0);
  if (ch > 0.01) for (let i = 0; i < 30; i++) { if (hash(i * 4.7) > ch) continue; const x = OR.tree.x + 60 + hash(i * 1.3) * 160, y = OR.tree.yb - 8 + hash(i * 2.9) * 40; c.fillStyle = pc(p, i % 2 ? "#e8d2a0" : "#d4b880", "#262e48"); c.save(); c.translate(x, y); c.rotate(hash(i) * 3); c.fillRect(-6, -2, 12, 4); c.restore(); }
  if (o.front) o.front();
  // near grass + fern (cache), live near tufts, a blurred fg leaf at the right edge
  fogBand(c, p, 1330, 90, (lit(p) ? 0.12 : 0.2) * (0.6 + ms), t * 0.7, 11, -300, 1380);
  L(1.25); cached(c, p, "h22_or_near", -300, 1700, 1680, 500, 0.45, (k) => orNear(k, p));
  for (let i = 0; i < 12; i++) { const x = -120 + i * 120 + 40 * hash(i * 5), y = 1860 + 120 * hash(i * 3); lalang(c, p, x, y, 200 + 120 * hash(i), 0.1 * Math.sin(t * 0.8 + i) * (0.5 + g0), 4000 + i, pc(p, "#5e5c30", "#03060c"), 2.8, 7); }
  fg(c, p, L, () => { for (let i = 0; i < 3; i++) leafS(c, 1150, -40 + i * 60, 260, Math.PI + 0.2 + i * 0.15 + 0.04 * Math.sin(t * 0.8 + i), 36, p.fig); }, 10);
}
export function orchardLights(t: number, tod: "pm" | "am" | "day"): Light[] {
  if (tod === "pm") return [spot(80, 260, 1500, 0.5, AFTER), cone([-150, 100], [560, 1320], 220, 0.42, AFTER, 0.65), cone([160, -80], [980, 1240], 160, 0.26, AFTER, 0.5), spot(540, 1600, 1000, 0.32, AFTER), spot(330, 1000, 300, 0.18 + 0.02 * Math.sin(t * 0.7), WARM), spot(560, 1250, 520, 0.2, AFTER)];
  if (tod === "am") return [spot(1000, 260, 1500, 0.5, SUNRISE), cone([1250, 80], [440, 1320], 230, 0.42, SUNRISE, 0.7), cone([900, -100], [120, 1200], 160, 0.24, SUNRISE, 0.5), spot(540, 1600, 1000, 0.3, SUNRISE), spot(560, 1250, 520, 0.18, DAWN)];
  return [spot(540, 200, 1700, 0.55, NOON), spot(540, 1450, 1100, 0.4, NOON), cone([200, -100], [620, 1300], 220, 0.3, NOON, 0.4), spot(300, 1000, 400, 0.15, NOON)];
}

// ================================================================== 1 HOOK (0-4.94): hazy afternoon at the orchard edge. The parang left in the half-cut trunk, fallen
// durians, pale fallen flowers making a faint trail into the dark forest gap, the ferns at the mouth still swaying as if someone just passed.
// [durian] a durian drops from the cut tree with a thud. [cantik] the ferns deeper in part slightly. LOOP FRAME = hook frame 0.
const [HA, HB] = SHOT_RANGE("hook"), H_DU = CUE("durian"), H_CA = CUE("cantik");
export const HOOK_CAM0: Cam = { z: 1.06, cx: 560, cy: 1000, rot: 0 };
export const HOOK_AMB = 0.3;
const hookDrop = (t: number) => (t < H_DU - 0.55 ? -1 : (t - (H_DU - 0.55)) / 0.55);
const hookPart = (t: number) => (t < H_CA - 0.1 ? 0 : sst(H_CA - 0.1, H_CA + 0.6, t) * (1 - 0.45 * sst(H_CA + 0.9, H_CA + 3, t)));
/** THE LOOP FRAME: the orchard edge in the afternoon. Pure function of t (negative t safe). */
export function drawDurianHook(c: C2, p: Pal, L: LayerFn, t: number) {
  const d = hookDrop(t);
  drawOrchard(c, p, L, t, { tod: "pm", cut: 1, parang: true, trail: 1, part: hookPart(t), mouth: 1, drop: d < 0 ? undefined : d });
  if (d < 0) { L(1); durianFruit(c, p, 470 + 2 * Math.sin(t * 1.3), 470, 21, 0.4 + 0.05 * Math.sin(t * 1.3)); } // still hanging (the one that drops)
}
export const hookLights = (t: number): Light[] => orchardLights(t, "pm");
export const hookAmb = (t: number) => HOOK_AMB + 0.0 * t;
export const hookCam = (t: number): Cam => ({ z: move(t, 0, HB + 0.4, HOOK_CAM0.z, 1.17), cx: move(t, 0, HB + 0.4, HOOK_CAM0.cx, 640), cy: move(t, 0, HB + 0.4, HOOK_CAM0.cy, 1010), rot: 0 });
function hookShot(): Shot {
  return { name: "hook", a: HA, b: HB, dust: 0.45, draw: (c, p, _u, t, L) => drawDurianHook(c, p, L, t), lights: (_u, t) => hookLights(t), amb: (_u, t) => hookAmb(t), cam: (_u, t) => hookCam(t) };
}

// ================================================================== 2 LEAVES (4.94-9.75): a) 7.30 am, his kampung house (Sarawak wooden house on stilts, zinc roof,
// long verandah): Renggi comes down past the steps with his parang and tambok, walking toward the orchard (walkPhase). b) [kebun] the
// orchard in the morning sun: he walks in toward his tree. c) [pulang] dusk at the house: the path empty, his family on the verandah.
const [LA, LB] = SHOT_RANGE("leaves"), L_KE = snap(CUE("kebun")), L_PU = snap(CUE("pulang"));
const HS = { gy: 1250, floor: 1000, wall: 600, ridge: 430, x0: -120, x1: 620 };
function hsFar(k: C2, p: Pal) {
  const g = k.createLinearGradient(0, -300, 0, 1300); g.addColorStop(0, pc(p, "#c4c8c0", "#0e1630")); g.addColorStop(0.6, pc(p, "#ece2c8", "#1e2a48")); g.addColorStop(1, pc(p, "#e4d8b8", "#202c48")); k.fillStyle = g; k.fillRect(-300, -300, 1680, 1600);
  k.fillStyle = pc(p, "#aeae98", "#0c1628"); k.beginPath(); k.moveTo(-300, 1000); for (let x = -300; x <= 1380; x += 16) k.lineTo(x, 760 - 160 * Math.exp(-Math.pow((x - 760) / 260, 2)) - 50 * Math.sin(x * 0.005) - 10 * hash(x)); k.lineTo(1380, 1300); k.lineTo(-300, 1300); k.closePath(); k.fill(); // hill behind the kampung
  for (let i = 0; i < 50; i++) crown(k, -300 + hash(i * 2.1) * 1680, 760 + hash(i * 1.3) * 160, 50 + 40 * hash(i * 3), 1000 + i, pc(p, ["#90967c", "#9aa086", "#868c72"][i % 3], "#0a1426"), 20);
  for (let i = 0; i < 7; i++) { const x = 640 + i * 110 + 40 * hash(i), h = 380 + 100 * hash(i * 2); k.strokeStyle = pc(p, "#7a7464", "#0a1222"); k.lineWidth = 7; k.beginPath(); k.moveTo(x, 1060); k.quadraticCurveTo(x + 15, 1060 - h * 0.5, x + 24, 1060 - h); k.stroke(); for (let j = 0; j < 9; j++) palmFrond(k, x + 24, 1060 - h, 90, (j / 9) * TAU, 0.5, pc(p, "#7e8466", "#0a1426"), 2.4); } // coconut palms
}
function hsHouse(k: C2, p: Pal) {
  const { gy, floor, wall, ridge, x0, x1 } = HS;
  // yard + path to the right
  const yg = k.createLinearGradient(0, 1040, 0, 2150); yg.addColorStop(0, pc(p, "#a89a74", "#0c1424")); yg.addColorStop(1, pc(p, "#7e7050", "#060a14")); k.fillStyle = yg; k.fillRect(-300, 1040, 1680, 1110);
  k.fillStyle = pc(p, "#c8b088", "#121a2c"); k.beginPath(); k.moveTo(400, gy); k.quadraticCurveTo(800, gy - 30, 1380, gy - 40); k.lineTo(1380, gy + 120); k.quadraticCurveTo(800, gy + 110, 380, gy + 90); k.closePath(); k.fill(); // the path toward the orchard
  for (let i = 0; i < 220; i++) { const x = -280 + hash(i * 1.7) * 1640, y = 1050 + Math.pow(hash(i * 2.9), 1.2) * 1050; if (y > gy - 40 && y < gy + 100 && x > 380) continue; lalang(k, p, x, y, 14 + 26 * hash(i) * (0.4 + (y - 1000) / 900), (hash(i * 5) - 0.5) * 0.7, 1500 + i, GRASS(p, i), 1.3, 5); }
  litter(k, p, -280, 1360, 1060, 2100, 220, 71, 1.1);
  // stilts + cross braces, the floor beam
  k.fillStyle = shade(p, 0.5); k.fillRect(x0, floor, x1 - x0, gy - floor);
  k.strokeStyle = WOOD2(p); k.lineWidth = 14; k.beginPath(); for (let x = x0 + 20; x <= x1; x += 125) { k.moveTo(x, floor); k.lineTo(x, gy - 18); } k.stroke();
  k.fillStyle = pc(p, "#b8b0a0", "#141c2c"); for (let x = x0 + 20; x <= x1; x += 125) k.fillRect(x - 14, gy - 20, 28, 24); // concrete footings
  k.lineWidth = 4; k.beginPath(); for (let x = x0 + 20; x < x1 - 100; x += 250) { k.moveTo(x, floor + 30); k.lineTo(x + 125, gy - 40); } k.stroke();
  for (let i = 0; i < 12; i++) { k.fillStyle = i % 2 ? WOOD(p) : WOOD2(p); k.beginPath(); k.ellipse(60 + (i % 6) * 24, gy - 12 - Math.floor(i / 6) * 16, 13, 8, 0, 0, TAU); k.fill(); } // firewood under the house
  k.fillStyle = WOOD2(p); k.fillRect(x0 - 10, floor - 14, x1 - x0 + 20, 18);
  // plank walls (main room on the right part), louvred windows, a door
  k.fillStyle = WOOD(p); k.fillRect(220, wall, x1 - 220, floor - wall); if (lit(p)) { k.strokeStyle = "rgba(50,30,14,0.45)"; k.lineWidth = 1; k.beginPath(); for (let x = 228; x < x1; x += 14) { k.moveTo(x, wall); k.lineTo(x, floor); } k.stroke(); k.strokeStyle = p.ink; k.lineWidth = 2; k.strokeRect(220, wall, x1 - 220, floor - wall); }
  for (const wx of [400, 510]) { k.fillStyle = pc(p, "#3a2a1a", "#05080f"); k.fillRect(wx, 680, 80, 130); k.strokeStyle = pc(p, "#c8b088", "#1c2640"); k.lineWidth = 2; k.beginPath(); for (let j = 1; j < 9; j++) { k.moveTo(wx + 3, 680 + j * 14); k.lineTo(wx + 77, 678 + j * 14); } k.stroke(); k.strokeStyle = WOOD2(p); k.lineWidth = 4; k.strokeRect(wx, 680, 80, 130); }
  k.fillStyle = pc(p, "#2a1e14", "#04060c"); k.fillRect(250, 660, 90, floor - 660); k.strokeStyle = WOOD2(p); k.lineWidth = 4; k.strokeRect(250, 660, 90, floor - 660);
  // the long verandah (open, left): floor, railing, posts
  k.strokeStyle = WOOD2(p); k.lineWidth = 8; k.beginPath(); for (const x of [x0 + 10, 60, 210]) { k.moveTo(x, floor - 14); k.lineTo(x, wall + 10); } k.stroke();
  k.lineWidth = 5; k.beginPath(); k.moveTo(x0, 900); k.lineTo(210, 900); k.stroke(); k.lineWidth = 3; k.beginPath(); for (let x = x0 + 10; x < 210; x += 14) { k.moveTo(x, 900); k.lineTo(x, floor - 14); } k.stroke();
  // zinc roof: long gable, the ridge, corrugation, rust
  k.fillStyle = ZINC(p); k.beginPath(); k.moveTo(x0 - 60, wall + 30); k.lineTo(x0 + 40, ridge); k.lineTo(x1 - 40, ridge); k.lineTo(x1 + 60, wall + 30); k.closePath(); k.fill();
  k.save(); k.clip(); k.strokeStyle = pc(p, "rgba(60,58,50,0.45)", "rgba(0,0,0,0.35)"); k.lineWidth = 1.2; k.beginPath(); for (let x = x0 - 60; x < x1 + 60; x += 8) { k.moveTo(x, wall + 32); k.lineTo(x + (x - 250) * 0.05, ridge); } k.stroke(); k.fillStyle = RUST(p); k.globalAlpha = 0.4; for (let i = 0; i < 9; i++) k.fillRect(x0 - 60 + hash(i * 2.2) * (x1 - x0 + 120), ridge + 170 * hash(i), 8 + 14 * hash(i * 3), 30 + 60 * hash(i * 4)); k.globalAlpha = 1; k.restore();
  k.fillStyle = WOOD(p); k.beginPath(); k.moveTo(x1 - 40, ridge); k.lineTo(x1 + 60, wall + 30); k.lineTo(x1, wall + 30); k.closePath(); k.fill(); // gable end
  // steps down from the verandah (right side of it) to the yard
  for (let i = 0; i < 6; i++) { const q = i / 5, y = lerp(floor, gy - 14, q), x = lerp(220, 330, q); k.fillStyle = i === 5 ? pc(p, "#b8b0a0", "#141c2c") : WOOD(p); k.fillRect(x, y, 70, 10); if (lit(p)) { k.strokeStyle = p.ink; k.lineWidth = 1.2; k.strokeRect(x, y, 70, 10); } }
  k.strokeStyle = WOOD2(p); k.lineWidth = 6; k.beginPath(); k.moveTo(220, floor); k.lineTo(330, gy); k.moveTo(290, floor); k.lineTo(400, gy); k.stroke();
  // a tempayan water jar, potted plants, rubber boots? (he wears them) - a pail; a banana clump right of the house
  { const x = 470, s = 1; k.fillStyle = pc(p, "#6a4a30", "#0a0c16"); k.beginPath(); k.ellipse(x, gy - 34 * s, 30 * s, 36 * s, 0, 0, TAU); k.fill(); k.fillStyle = pc(p, "#4a3220", "#05070d"); k.fillRect(x - 18, gy - 72, 36, 8); }
  for (const [x, s] of [[-40, 1], [140, 2], [600, 3]] as P2[]) { k.fillStyle = pc(p, "#a05a3a", "#120e1a"); poly(k, [[x - 18, gy - 2], [x + 18, gy - 2], [x + 13, gy + 28], [x - 13, gy + 28]]); k.fill(); for (let i = 0; i < 9; i++) leafS(k, x, gy, 26 + 20 * hash(s * 9 + i), -Math.PI / 2 + (i - 4) * 0.32, 7, LEAFD(p, i)); }
}
function hsNear(k: C2, p: Pal) {
  k.strokeStyle = pc(p, "#6a5a40", "#04080f"); k.lineWidth = 10; k.beginPath(); for (let x = -260; x < 1380; x += 230) { k.moveTo(x, 2150); k.lineTo(x + 4, 1720); } k.moveTo(-300, 1760); k.lineTo(1380, 1740); k.moveTo(-300, 1840); k.lineTo(1380, 1825); k.stroke(); // bamboo fence
  for (let i = 0; i < 40; i++) lalang(k, p, -260 + hash(i * 3.1) * 1600, 1950 + 150 * hash(i), 120 + 90 * hash(i * 2), (hash(i) - 0.5) * 0.6, 1700 + i, pc(p, "#5e6a3a", "#03070f"), 2.6, 8);
}
function drawHouse(c: C2, p: Pal, L: LayerFn, t: number, dusk: number) {
  const g0 = gust(t);
  L(0.45); cachedBlur(c, p, "h22_hs_far", -300, -300, 1680, 1600, 0.4, 2, (k) => hsFar(k, p));
  if (DK(p)) glowDot(c, dusk ? 860 : 980, dusk ? 840 : 420, 420, 0.24, dusk ? "255,150,100" : "255,214,170");
  for (let i = 0; i < 5; i++) { const q = fmod((t + i * 2.3) / 9, 1); flyer(c, lerp(1200, -120, q), 260 + i * 50 + 30 * Math.sin(q * 6 + i), 9 + i, 0.5 + 0.5 * Math.sin(t * 9 + i), pc(p, "#3a3028", "#04060e")); }
  for (let i = 0; i < 7; i++) { const x = 664 + i * 110 + 40 * hash(i), h = 380 + 100 * hash(i * 2); for (let j = 0; j < 3; j++) palmFrond(c, x, 1060 - h, 80, (j / 3) * TAU + 0.15 * Math.sin(t * 0.9 + i) * (0.5 + g0), 0.5, pc(p, "#7e8466", "#0a1426"), 2.2); } // fronds stirring
  fogBand(c, p, 940, 110, (lit(p) ? 0.34 : 0.4) * (dusk ? 0.8 : 1.1), t, 3, -300, 1380);
  L(1); cached(c, p, "h22_hs_house", -300, 300, 1680, 1850, 0.5, (k) => hsHouse(k, p));
  // kitchen smoke from the back, laundry on the verandah line, the window (lit at dusk), chickens, a cat, a banana clump swaying
  for (let i = 0; i < 7; i++) { const q = fmod(t * 0.07 + i / 7, 1); puff(c, p, 600 + 40 * Math.sin(q * 5 + i) + q * 80, 560 - q * 380, 26 + 60 * q, 0.22 * (1 - q)); }
  c.strokeStyle = pc(p, "#3a3428", "#04070e"); c.lineWidth = 1.5; c.beginPath(); c.moveTo(-100, 760); c.quadraticCurveTo(50, 780, 200, 760); c.stroke();
  for (let i = 0; i < 4; i++) { const x = -80 + i * 70, sw = 0.08 * Math.sin(t * 1.1 + i) * (0.5 + g0); c.save(); c.translate(x, 768); c.rotate(sw); c.fillStyle = pc(p, ["#9a4a3a", "#3a5a8a", "#c8a040", "#5a7a4a"][i], "#0e1628"); c.fillRect(-20, 0, 40, 90 + 20 * hash(i)); if (lit(p)) { c.strokeStyle = "rgba(255,240,210,0.35)"; c.lineWidth = 2; c.beginPath(); for (let j = 0; j < 4; j++) { c.moveTo(-20, 18 + j * 20); c.lineTo(20, 18 + j * 20); } c.stroke(); } c.restore(); } // sarongs drying
  if (DK(p) && dusk) for (const wx of [400, 510]) { c.fillStyle = `rgba(255,196,120,${0.75 * dusk})`; c.fillRect(wx + 6, 690, 68, 110); glowDot(c, wx + 40, 745, 120, 0.4 * dusk, "255,196,120"); }
  for (let i = 0; i < 3; i++) { const x = 700 + i * 110 + 20 * Math.sin(t * 0.3 + i), y = HS.gy + 160 + 40 * i, pk = Math.pow(pos(Math.sin(t * 2.4 + i * 1.7)), 4); c.fillStyle = pc(p, ["#8a5a30", "#c8b898", "#3a2a20"][i], "#04060c"); c.beginPath(); c.ellipse(x, y - 22, 22, 15, -0.2, 0, TAU); c.fill(); c.beginPath(); c.arc(x + 18, y - 34 + 14 * pk, 8, 0, TAU); c.fill(); c.beginPath(); c.moveTo(x - 20, y - 26); c.lineTo(x - 38, y - 44); c.lineTo(x - 28, y - 20); c.fill(); c.strokeStyle = c.fillStyle as string; c.lineWidth = 2.4; c.beginPath(); c.moveTo(x - 4, y - 10); c.lineTo(x - 6, y); c.moveTo(x + 4, y - 10); c.lineTo(x + 6, y); c.stroke(); c.fillStyle = pc(p, "#c03020", "#140810"); c.beginPath(); c.arc(x + 18, y - 42 + 14 * pk, 3.5, 0, TAU); c.fill(); }
  { const x = 120, y = HS.gy - 2, tl = Math.sin(t * 1.1); c.fillStyle = pc(p, "#3a3028", "#04060c"); c.beginPath(); c.ellipse(x, y - 14, 16, 12, 0, 0, TAU); c.fill(); c.beginPath(); c.arc(x - 12, y - 28, 9, 0, TAU); c.fill(); c.strokeStyle = c.fillStyle as string; c.lineWidth = 4; c.beginPath(); c.moveTo(x + 14, y - 6); c.quadraticCurveTo(x + 32, y - 6 + 4 * tl, x + 30, y - 24 + 6 * tl); c.stroke(); } // cat under the house
  { const x = 760, y = HS.gy - 10; c.strokeStyle = pc(p, "#6a7a3a", "#060c16"); c.lineWidth = 16; c.beginPath(); c.moveTo(x, y); c.lineTo(x - 6, y - 300); c.stroke(); for (let j = 0; j < 7; j++) leafS(c, x - 6, y - 290 + j * 12, 210 + 40 * hash(j), -Math.PI / 2 + (j - 3) * 0.5 + 0.07 * Math.sin(t * 0.9 + j) * (0.5 + g0), 42, FERN(p, j)); }
  for (let i = 0; i < 20; i++) lalang(c, p, -200 + i * 80 + 30 * hash(i), HS.gy + 50 + 60 * hash(i * 3), 40 + 30 * hash(i), 0.14 * Math.sin(t * 1.1 + i) * (0.5 + g0), 4500 + i, GRASS(p, i), 1.6, 6);
  for (let i = 0; i < 6; i++) { const a = t * (2 + 0.3 * i) + i; c.fillStyle = pc(p, "#2a2018", "#020308"); c.beginPath(); c.arc(150 + Math.cos(a) * 50, 640 + Math.sin(a * 1.3) * 30, 1.6, 0, TAU); c.fill(); } // gnats under the eave
  for (let i = 0; i < 2; i++) { const a = t * 0.8 + i * 2.7; butterfly(c, p, 860 + 140 * Math.sin(a * 0.7 + i), 1180 + 60 * Math.sin(a * 1.3 + i), 9, t, i); }
  if (dusk) fireflies(c, t, 8, 600, 1100, 1060, 1300, 41, 0.6 * dusk, 10);
  fogBand(c, p, 1240, 70, lit(p) ? 0.16 : 0.24, t, 4, -300, 1380);
}
function drawLeaves(c: C2, p: Pal, _u: number, t: number, L: LayerFn) {
  const ph = walkPh(LA, t);
  if (t < L_KE) { // a) the house, morning
    drawHouse(c, p, L, t, 0);
    L(1); const Hh = 470, x = 300 + renggiWalk(ph, Hh), y = HS.gy + 70;
    groundShadow(c, p, x + 0.05 * Hh, y + 3, 0.17 * Hh, 0.02 * Hh, 0.35);
    renggi(c, p, x, y, Hh, { dir: 1, walk: ph, stride: R_STRIDE, head: 0.06, gripF: "relaxed", idle: { t, seed: RENGGI_SEED, amount: 0.3 } }, t);
    specks(c, p, t, 26, 500, 1100, 500, 1300, 21, 0.3);
    L(1.25); cachedBlur(c, p, "h22_hs_near", -300, 1700, 1680, 450, 0.4, 2.5, (k) => hsNear(k, p));
  } else if (t < L_PU) { // b) the orchard, morning: he walks in toward his tree
    const y = 1150, Hh = orH(y), x = 420 + renggiWalk(ph - walkPh(LA, L_KE), Hh);
    drawOrchard(c, p, L, t, { tod: "am", cut: 0, parang: false, trail: 0, mouth: 0.25, behind: () => {
      groundShadow(c, p, x + 0.05 * Hh, y + 3, 0.17 * Hh, 0.02 * Hh, 0.35);
      renggi(c, p, x, y, Hh, { dir: 1, walk: ph, stride: R_STRIDE, head: 0.0, idle: { t, seed: RENGGI_SEED, amount: 0.3 } }, t);
    } });
  } else { // c) dusk: the path empty, his family on the verandah looking toward it
    drawHouse(c, p, L, t, 1);
    L(1); const fh = 300;
    keluarga(c, p, 20, HS.floor - 12, fh * 0.96, p.fig, { dir: 1, head: -0.02, idle: { t, seed: 5, amount: 0.5 } }, { t, role: "ibu", act: "worry" });
    kawan(c, p, 150, HS.floor - 12, fh, p.fig, { dir: 1, head: -0.06 + 0.03 * Math.sin(t * 0.6), idle: { t, seed: 12, amount: 0.5 } }, { t, seed: 12, act: "stand" });
    L(1.25); cachedBlur(c, p, "h22_hs_near", -300, 1700, 1680, 450, 0.4, 2.5, (k) => hsNear(k, p));
  }
}
const leavesLights = (_u: number, t: number): Light[] => {
  if (t < L_KE) return [spot(1000, 420, 1500, 0.5, SUNRISE), cone([1300, 200], [520, 1300], 260, 0.4, SUNRISE, 0.6), spot(400, 1350, 900, 0.3, SUNRISE), spot(300, 820, 400, 0.15, DAWN)];
  if (t < L_PU) return orchardLights(t, "am");
  return [spot(860, 840, 1300, 0.4, DUSK), spot(300, 1200, 900, 0.18, DUSK), spot(455, 745, 260, 0.45, WARM), spot(140, 900, 300, 0.2, WARM)];
};
const leavesCam = cutsCam([
  { a: LA, z0: 1.12, z1: 1.16, cx0: 430, cy0: 1030, cx1: 470, cy1: 1030 },
  { a: L_KE, z0: 1.08, z1: 1.14, cx0: 440, cy0: 1020, cx1: 400, cy1: 1030 },
  { a: L_PU, z0: 1.1, z1: 1.14, cx0: 480, cy0: 1000, cx1: 520, cy1: 1010 },
], LB);
const leavesAmb = (_u: number, t: number) => (t < L_KE ? 0.32 : t < L_PU ? 0.3 : 0.16);

// ================================================================== 3 SEARCH (9.75-14.92): a) night: villagers with torches in a line through the orchard edge,
// calling his name (walkPhase); b) [bomba] the next day: Bomba, police and APM at the orchard edge; one points into the forest gap.
const [SA, SB] = SHOT_RANGE("search"), S_BO = snap(CUE("bomba"));
const S_HREF = sizeFor("adult", "wide") * 0.8, S_STR = 0.74;
const sPh = (t: number) => walkPh(SA, Math.min(t, S_BO));
const sPan = (t: number) => walkDistance(sPh(t), S_HREF, { stride: S_STR });
type Searcher = { x0: number; y: number; h: number; kind: "v" | "c" | "o"; seed: number; off: number; aimDy: number };
const SEARCHERS: Searcher[] = [
  { x0: 560, y: 1080, h: 330, kind: "v", seed: 27, off: 2.7, aimDy: 120 },
  { x0: 820, y: 1110, h: 380, kind: "o", seed: 22, off: 2.1, aimDy: 140 },
  { x0: 300, y: 1150, h: 440, kind: "c", seed: 16, off: 1.3, aimDy: 180 },
  { x0: 60, y: 1230, h: S_HREF, kind: "v", seed: 8, off: 0.4, aimDy: 220 },
];
function snFar(k: C2, p: Pal) {
  const g = k.createLinearGradient(0, -200, 0, 1200); g.addColorStop(0, pc(p, "#2a2e2a", "#01030a")); g.addColorStop(1, pc(p, "#5a5a4a", "#0c1628")); k.fillStyle = g; k.fillRect(-400, -200, 2800, 1400);
  for (let i = 0; i < 90; i++) { k.fillStyle = pc(p, "rgba(250,246,236,0.5)", "rgba(200,212,240,0.55)"); k.fillRect(-400 + hash(i * 5.7) * 2800, -200 + hash(i * 2.3) * 500, 1.6, 1.6); }
  for (let i = 0; i < 70; i++) trunk(k, p, -400 + hash(i * 2.3) * 2800, 1000 + hash(i) * 30, -200, 8 + 18 * hash(i * 3), (hash(i * 4) - 0.5) * 0.03, i * 13, { col: pc(p, "#4a4c40", "#0a1222"), detail: 0 });
  for (let i = 0; i < 50; i++) crown(k, -400 + hash(i * 1.7) * 2800, -200 + Math.pow(hash(i * 2.9), 1.3) * 520, 100 + 60 * hash(i), 700 + i * 5, pc(p, ["#2e3426", "#343a2a", "#282e22"][i % 3], "#050a14"), 30);
  k.fillStyle = pc(p, "#4a4a3a", "#0b1424"); k.fillRect(-400, 1000, 2800, 300);
}
function snMid(k: C2, p: Pal) {
  for (let i = 0; i < 9; i++) durianTree(k, p, -300 + i * 380 + 90 * hash(i), 1060, -420, 36 + 14 * hash(i), 30 + i, { fruits: 2 });
  for (let i = 0; i < 40; i++) { const x = -400 + hash(i * 3.3) * 3600; for (let j = 0; j < 6; j++) palmFrond(k, x, 1070, 70 + 50 * hash(i + j), -Math.PI / 2 + (j - 2.5) * 0.45, 0.25, FERN(p, i + j), 1.8); }
}
function snGround(k: C2, p: Pal) {
  const g = k.createLinearGradient(0, 1060, 0, 2140); g.addColorStop(0, pc(p, "#6e6a46", "#0a1222")); g.addColorStop(1, pc(p, "#46402a", "#04070e")); k.fillStyle = g; k.fillRect(-400, 1060, 4400, 1080);
  litter(k, p, -400, 4000, 1080, 2120, 1800, 5400, 1.5);
  for (let i = 0; i < 260; i++) lalang(k, p, -400 + hash(i * 4.1) * 4400, 1090 + Math.pow(hash(i * 2.2), 1.2) * 1000, 30 + 60 * hash(i), (hash(i * 5) - 0.5) * 0.6, 5600 + i, GRASS(p, i + 1), 1.6, 6);
  for (let i = 0; i < 7; i++) durianTree(k, p, 300 + i * 600 + 150 * hash(i * 3), 1300 + 60 * hash(i), -700, 70 + 20 * hash(i), 60 + i, { fruits: 2 });
}
function snNear(k: C2, p: Pal) {
  for (let i = 0; i < 60; i++) lalang(k, p, -400 + hash(i * 3.7) * 5200, 1950 + hash(i) * 200, 260 + 200 * hash(i * 2), (hash(i * 3) - 0.5) * 0.5, 5700 + i, pc(p, "#4e4e28", "#02050c"), 3, 9);
  for (let i = 0; i < 18; i++) fernClump(k, -400 + hash(i * 6.1) * 5200, 1990 + hash(i * 2.7) * 120, 220 + 100 * hash(i), 0, 5800 + i, pc(p, "#3e4c22", "#02050c"), 2.6);
}
export function torchPose(x: number, y: number, h: number, d: 1 | -1, aim: P2, extra: SidePose = {}): SidePose {
  const sh: P2 = [x + d * 0.01 * h, y - 0.8 * h], dx = aim[0] - sh[0], dy = aim[1] - sh[1], Lq = Math.hypot(dx, dy) || 1;
  return { dir: d, torch: "F", torchOn: 1, gripF: "torch", reachF: [sh[0] + (dx / Lq) * 0.24 * h, sh[1] + (dy / Lq) * 0.24 * h + 0.03 * h], ...extra };
}
export const torchLens = (x: number, y: number, h: number, aim: P2): P2 => {
  const sh: P2 = [x + 0.01 * h, y - 0.8 * h], dx = aim[0] - sh[0], dy = aim[1] - sh[1], Lq = Math.hypot(dx, dy) || 1;
  return [sh[0] + (dx / Lq) * 0.32 * h, sh[1] + (dy / Lq) * 0.32 * h + 0.03 * h];
};
const sAim = (s: Searcher, x: number, t: number): P2 => [x + s.h * 0.8 + 0.25 * s.h * Math.sin(t * 0.6 + s.seed), s.y - 0.4 * s.h + s.aimDy * (0.8 + 0.3 * Math.sin(t * 0.45 + s.seed * 1.7))];
const sX = (s: Searcher, t: number) => s.x0 + walkDistance(sPh(t) + s.off, s.h, { stride: S_STR });
function drawSearchNight(c: C2, p: Pal, t: number, L: LayerFn) {
  const px = sPan(t), ph = sPh(t), g0 = gust(t), cr = cricketsOn(t);
  const lay = (d: number, f: number) => { L(d); c.translate(-px * f, 0); };
  lay(0.3, 0.3); cachedBlur(c, p, "h22_sn_far", -400, -200, 2800, 1400, 0.35, 3, (k) => snFar(k, p));
  if (DK(p)) glowDot(c, 820 + px * 0.3, 150, 220, 0.14, "180,200,255");
  fogBand(c, p, 960, 90, lit(p) ? 0.3 : 0.4, t, 2, -400, 2400);
  lay(0.6, 0.6); cached(c, p, "h22_sn_mid", -400, -460, 3800, 1600, 0.38, (k) => snMid(k, p));
  fogBand(c, p, 1060, 70, lit(p) ? 0.22 : 0.3, t * 1.2, 6, -400, 3200);
  const drawS = (s: Searcher) => {
    const f = s.h / S_HREF; lay(lerp(0.6, 1, f), f);
    const x = sX(s, t), aim = sAim(s, x, t), ex: SidePose = { walk: ph + s.off, stride: S_STR, lean: 0.06, head: 0.1 + 0.1 * Math.sin(t * 0.55 + s.seed), idle: { t, seed: s.seed, amount: 0.35 } };
    groundShadow(c, p, x + 0.04 * s.h, s.y + 3, 0.17 * s.h, 0.02 * s.h, 0.35);
    if (s.kind === "c") penduduk(c, p, x, s.y, s.h, p.fig, { dir: 1, ...ex, head: -0.12 }, { t, seed: s.seed, act: "call" });
    else if (s.kind === "o") kawan(c, p, x, s.y, s.h, p.fig, torchPose(x, s.y, s.h, 1, aim, ex), { t, seed: s.seed, act: "torch" });
    else penduduk(c, p, x, s.y, s.h, p.fig, torchPose(x, s.y, s.h, 1, aim, ex), { t, seed: s.seed, act: "stand" });
    if (s.kind !== "c") { const o = torchLens(x, s.y, s.h, aim); mothsAt(c, p, lerp(o[0], aim[0], 0.55), lerp(o[1], aim[1], 0.55), 40 * f, 3, t, s.seed, 3.6 * f + 1.5); }
  };
  drawS(SEARCHERS[0]); drawS(SEARCHERS[1]);
  lay(0.8, 0.8); for (let i = 0; i < 9; i++) { const x = -200 + i * 380 + 90 * hash(i * 7); lalang(c, p, x, 1090, 90 + 40 * hash(i), 0.15 * Math.sin(t * 0.8 + i) * (0.5 + g0), 5900 + i, GRASS(p, i), 1.6, 7); }
  fireflies(c, t, 10, 0 + px * 0.8, 1080 + px * 0.8, 860, 1080, 23, 0.3 + 0.6 * cr, 10);
  drawS(SEARCHERS[2]);
  lay(1, 1); cached(c, p, "h22_sn_gnd", -400, -720, 4400, 2860, 0.34, (k) => snGround(k, p));
  for (let i = 0; i < 14; i++) { const x = 60 + i * 260, y = 1260 + 160 * hash(i * 2.2); lalang(c, p, x, y, 80 + 60 * hash(i), 0.16 * Math.sin(t * 0.9 + i) * (0.5 + g0), 6000 + i, GRASS(p, i + 2), 2, 7); }
  for (let i = 0; i < 5; i++) fallLeaf(c, p, t, i + 40, -200 + px, 1300 + px, 0, 1250, 7, 22);
  for (let i = 0; i < 4; i++) { const q = fmod(t / 5 + i / 4, 1); fallingFlower(c, p, 200 + i * 300 + px, 200, 1300, q, 8, i); }
  frog(c, p, 1500, 1420, 1.2, t, cr); cricket(c, p, 900, 1520, 22, cr * Math.pow(pos(Math.sin(t * 9)), 2));
  fogBand(c, p, 1230, 80, lit(p) ? 0.14 : 0.2, t * 0.7, 9, -400, 3600);
  drawS(SEARCHERS[3]);
  lay(1.3, 1.3); cached(c, p, "h22_sn_near", -400, 1500, 5400, 700, 0.32, (k) => snNear(k, p));
  fg(c, p, L, () => { c.translate(-px * 1.6, 0); for (let i = 0; i < 4; i++) { const x = 1000 + i * 900; c.fillRect(x, -500, 46, 2700); } }, 9);
}
const searchNightLights = (t: number): Light[] => {
  const px = sPan(t), out: Light[] = [spot(820, 150, 900, 0.1, MOON), spot(540, 1500, 1000, 0.08, MOON)];
  for (const s of SEARCHERS) { if (s.kind === "c") continue; const f = s.h / S_HREF, x = sX(s, t) - px * f, aim0 = sAim(s, sX(s, t), t), aim: P2 = [aim0[0] - px * f, aim0[1]], o = torchLens(x, s.y, s.h, aim); out.push(cone(o, aim, 60 + 90 * f, (0.62 + 0.25 * f) * flick(t + s.seed), TORCH, 0.85), spot(o[0], o[1], 40 + 30 * f, 0.4, TORCH), spot(aim[0], aim[1] + 120 * f, 160 * f, 0.25, TORCH)); }
  { const s = SEARCHERS[2], x = sX(s, t) - px; out.push(spot(x + 40, s.y - 0.8 * s.h, 260, 0.25, TORCH)); }
  return out;
};
function drawSearchDay(c: C2, p: Pal, t: number, L: LayerFn) {
  drawOrchard(c, p, L, t, { tod: "day", cut: 1, parang: true, trail: 0.45, mouth: 0.15, behind: () => {
    // the search party gathered at the orchard edge: Bomba (pointing at the gap, radio), police, APM (vest), a villager
    const P = (x: number, y: number) => ({ x, y, h: orH(y) });
    const b1 = P(580, 1080), po = P(820, 1120), ap = P(450, 1050), b2 = P(140, 1150);
    for (const q of [b1, po, ap, b2]) groundShadow(c, p, q.x + 0.04 * q.h, q.y + 3, 0.16 * q.h, 0.02 * q.h, 0.3);
    penyelamat(c, p, b1.x, b1.y, b1.h, p.fig, { dir: 1, gripF: "point", reachF: [b1.x + 0.24 * b1.h, b1.y - 1.0 * b1.h], head: -0.1, idle: { t, seed: 61, amount: 0.5 } }, { t, seed: 61, act: "point" });
    polis(c, p, ap.x, ap.y, ap.h, p.fig, { dir: 1, head: 0.04, idle: { t, seed: 5, amount: 0.5 } }, { t, seed: 5 });
    polis(c, p, po.x, po.y, po.h, p.fig, { dir: 1, head: 0.02, idle: { t, seed: 4, amount: 0.5 } }, { t, seed: 4 });
    penyelamat(c, p, b2.x, b2.y, b2.h, p.fig, { dir: 1, idle: { t, seed: 64, amount: 0.5 } }, { t, seed: 64, act: "radio" });
  } });
}
const searchCam = cutsCam([
  { a: SA, z0: 1.05, z1: 1.09, cx0: 560, cy0: 980, cx1: 560, cy1: 960 },
  { a: S_BO, z0: 1.2, z1: 1.26, cx0: 520, cy0: 990, cx1: 560, cy1: 980 },
], SB);
function searchShot(): Shot {
  return {
    name: "search", a: SA, b: SB, dust: 0.4,
    draw: (c, p, _u, t, L) => (t < S_BO ? drawSearchNight(c, p, t, L) : drawSearchDay(c, p, t, L)),
    lights: (_u, t) => (t < S_BO ? searchNightLights(t) : orchardLights(t, "day")),
    amb: (_u, t) => (t < S_BO ? 0.07 : 0.42), cam: searchCam,
  };
}

// ================================================================== 4 NIGHT (14.92-17.2): alone with him in the deep forest (breathPhase): he sits against a buttress,
// tired, breathing, looking ahead; far between the trunks a faint pale ROUND glow that never resolves. [sunyi] wide: giant trunks, him small.
const [NA, NB] = SHOT_RANGE("night"), N_SU = snap(CUE("sunyi"));
export const NF = { gy: 1270, glow: [700, 1000] as P2, man: { x: 360, y: 1272, h: 620 } };
function nfFar(k: C2, p: Pal) {
  const g = k.createLinearGradient(0, -300, 0, 1300); g.addColorStop(0, pc(p, "#1e2220", "#010309")); g.addColorStop(0.6, pc(p, "#3a3e34", "#060c1a")); g.addColorStop(1, pc(p, "#4a4a3c", "#0a1424")); k.fillStyle = g; k.fillRect(-300, -300, 1680, 1600);
  for (let i = 0; i < 46; i++) trunk(k, p, -300 + hash(i * 2.9) * 1680, 1040 + 30 * hash(i), -300, 10 + 26 * hash(i * 3), (hash(i * 4) - 0.5) * 0.02, 900 + i, { col: pc(p, ["#4e5044", "#56584a", "#46483c"][i % 3], ["#0a1222", "#0c1426", "#08101e"][i % 3]), detail: 0 });
  for (let i = 0; i < 14; i++) liana(k, p, -260 + hash(i * 3.7) * 1600, -100 + 300 * hash(i), -260 + hash(i * 1.9) * 1600, 100 + 400 * hash(i * 5), 200 + 200 * hash(i * 2), 2, 950 + i);
  k.fillStyle = pc(p, "#3e3e30", "#08101e"); k.fillRect(-300, 1040, 1680, 260);
}
function nfMid(k: C2, p: Pal) {
  trunk(k, p, 610, 1110, -400, 70, 0.01, 1001, { col: pc(p, "#5a5446", "#070c18"), buttress: 0.6 });
  trunk(k, p, 1020, 1130, -400, 90, -0.01, 1002, { col: pc(p, "#5e5848", "#070c18"), buttress: 0.7 });
  trunk(k, p, 860, 1080, -400, 34, 0.0, 1003, { col: pc(p, "#544e40", "#060b16"), detail: 0.5 });
  for (let i = 0; i < 8; i++) liana(k, p, 400 + hash(i * 3.1) * 800, -200 + 200 * hash(i), 300 + hash(i * 5.3) * 900, 200 + 500 * hash(i * 2), 160, 3, 1010 + i);
  for (let i = 0; i < 22; i++) { const x = -260 + hash(i * 6.3) * 1600; for (let j = 0; j < 6; j++) palmFrond(k, x, 1120, 80 + 60 * hash(i + j), -Math.PI / 2 + (j - 2.5) * 0.45, 0.3, FERN(p, i + j), 2); }
}
function nfGround(k: C2, p: Pal) {
  const g = k.createLinearGradient(0, 1100, 0, 2160); g.addColorStop(0, pc(p, "#5a5438", "#0a1222")); g.addColorStop(0.5, pc(p, "#4e4830", "#070d1a")); g.addColorStop(1, pc(p, "#3e3826", "#050a14")); k.fillStyle = g; k.fillRect(-300, 1100, 1680, 1060);
  litter(k, p, -300, 1380, 1110, 2140, 700, 1100, 1.5);
  for (let i = 0; i < 10; i++) { k.strokeStyle = pc(p, "#5a4630", "#060810"); k.lineWidth = 4 + 6 * hash(i); k.beginPath(); const x0 = -260 + hash(i * 3.1) * 1600, y0 = 1150 + hash(i * 1.7) * 700; k.moveTo(x0, y0); k.bezierCurveTo(x0 + 120, y0 - 30, x0 + 240, y0 + 40, x0 + 380 * (hash(i) - 0.3), y0 + 120); k.stroke(); } // roots
  for (let i = 0; i < 40; i++) { const x = -260 + hash(i * 2.3) * 1600, y = 1150 + hash(i * 4.4) * 900; k.fillStyle = pc(p, "rgba(120,140,70,0.45)", "rgba(30,50,60,0.4)"); k.beginPath(); k.ellipse(x, y, 30 + 30 * hash(i), 8 + 6 * hash(i), 0, 0, TAU); k.fill(); } // moss patches
  // the big buttress tree he sits against (left)
  trunk(k, p, 180, 1290, -500, 180, 0.0, 1101, { col: pc(p, "#6a6050", "#0a101e"), buttress: 1 });
  for (let i = 0; i < 6; i++) fernClump(k, -200 + i * 290 + 80 * hash(i), 1400 + 200 * hash(i * 3), 120 + 50 * hash(i), 0, 1110 + i, FERN(p, i), 2);
}
function drawNightForest(c: C2, p: Pal, L: LayerFn, t: number, o: { man: boolean; glow: number; br: number; wide: boolean }) {
  const ms = mist(t), cr = cricketsOn(t), g0 = gust(t);
  L(0.4); cachedBlur(c, p, "h22_nf_far", -300, -300, 1680, 1600, 0.4, 3, (k) => nfFar(k, p));
  if (DK(p)) { for (let i = 0; i < 4; i++) { c.save(); c.globalCompositeOperation = "lighter"; const x = 200 + i * 260; c.translate(x, 0); c.rotate(0.15); const gr = c.createLinearGradient(-30, 0, 30, 0); gr.addColorStop(0, "rgba(120,140,190,0)"); gr.addColorStop(0.5, `rgba(120,140,190,${0.05 + 0.02 * Math.sin(t * 0.4 + i)})`); gr.addColorStop(1, "rgba(120,140,190,0)"); c.fillStyle = gr; c.fillRect(-30, -200, 60, 1400); c.restore(); } } // moon shafts
  fogBand(c, p, 980, 120, (lit(p) ? 0.3 : 0.4) * (0.6 + ms), t, 3, -300, 1380);
  // THE GLOW: far ahead, low between the trunks, soft and round; it breathes slowly, never sharpens, never takes a shape
  L(0.7); cached(c, p, "h22_nf_mid", -300, -500, 1680, 1700, 0.45, (k) => nfMid(k, p));
  if (o.glow > 0.005) { const [gx, gy] = NF.glow, dx = 14 * Math.sin(t * 0.31), a = o.glow * (0.75 + 0.15 * Math.sin(t * 0.83) + 0.1 * Math.sin(t * 2.1 + 1));
    if (DK(p)) { lowGlow(c, gx + dx, gy, 130, 110, 0.36 * a, "200,214,232"); lowGlow(c, gx + dx, gy + 6, 50, 44, 0.46 * a, "222,232,242"); }
    else { lowGlow(c, gx + dx, gy, 90, 76, 0.26 * a, "250,248,240"); } }
  for (let i = 0; i < 8; i++) { const x = -100 + i * 170 + 40 * hash(i), sw = 0.08 * Math.sin(t * 0.6 + i * 1.3) * (0.5 + g0); c.strokeStyle = pc(p, "#4a3e2c", "#050911"); c.lineWidth = 2.2; c.beginPath(); c.moveTo(x, -100); c.quadraticCurveTo(x + 30 + 200 * sw, 300, x + 10 + 300 * sw, 640 + 60 * hash(i)); c.stroke(); } // lianas swaying
  fireflies(c, t, 16, -80, 1160, 760, 1180, 7, 0.35 + 0.65 * cr, 11);
  for (let m = 0; m < 5; m++) { const a = t * (1.1 + 0.2 * m) + m * 2; moth(c, p, 640 + Math.cos(a) * 200, 820 + Math.sin(a * 1.3) * 80, 4, 0.5 + 0.5 * Math.sin(t * 22 + m), Math.sin(a) * 0.6); }
  fogBand(c, p, 1110, 80, (lit(p) ? 0.26 : 0.34) * (0.6 + ms), t * 1.2, 7, -300, 1380);
  L(1); cached(c, p, "h22_nf_gnd", -300, -500, 1680, 2660, 0.45, (k) => nfGround(k, p));
  for (let i = 0; i < 6; i++) fernClump(c, 420 + i * 120 + 30 * hash(i), 1240 + 40 * hash(i * 2), 70 + 30 * hash(i), 0.08 * Math.sin(t * 0.7 + i * 1.1) * (0.5 + g0), 1200 + i, FERN(p, i + 1), 1.7);
  for (let i = 0; i < 20; i++) { const x = -200 + i * 80 + 20 * hash(i), y = 1300 + 300 * hash(i * 3); lalang(c, p, x, y, 40 + 30 * hash(i), 0.1 * Math.sin(t * 0.9 + i) * (0.5 + g0), 1250 + i, GRASS(p, i), 1.5, 6); }
  if (o.man) {
    const { x, y, h } = NF.man;
    groundShadow(c, p, x + 60, y + 4, 0.22 * h, 0.03 * h, 0.45);
    renggi(c, p, x, y, h, { dir: 1, posture: "kneesUp", lean: 0.14, head: 0.02 + 0.02 * Math.sin(o.br), eye: 0.3, curlF: 0.5, curlB: 0.5, breath: o.br, idle: { t, seed: RENGGI_SEED, amount: 0.2 } }, t);
  }
  frog(c, p, 860, 1330, 1.1, t, cr); cricket(c, p, 640, 1420, 20, cr * Math.pow(pos(Math.sin(t * 9)), 2), -0.15);
  antLine(c, 40, 1300, 300, 1360, 8, t, pc(p, "#2a1810", "#03040a"));
  web(c, p, 760, 1150, 40, t, 0.5);
  for (let i = 0; i < 3; i++) fallLeaf(c, p, t, i + 90, 0, 1080, 300, 1300, 8, 20);
  fogBand(c, p, 1330, 80, (lit(p) ? 0.18 : 0.26) * (0.6 + ms), t * 0.7, 11, -300, 1380);
  L(1.25); for (let i = 0; i < 9; i++) { const x = -100 + i * 150 + 40 * hash(i * 5), y = 1760 + 200 * hash(i * 3); fernClump(c, x, y, 220 + 80 * hash(i), 0.06 * Math.sin(t * 0.8 + i) * (0.5 + g0), 1300 + i, pc(p, "#3e4c22", "#02050c"), 2.6); }
  if (o.wide) fireflies(c, t, 5, 0, 1080, 1300, 1600, 19, 0.5 * cr + 0.3, 16);
  fg(c, p, L, () => { bigLeaf(c, p, 1140, 1900, 420, -Math.PI / 2 - 0.5 + 0.04 * Math.sin(t * 0.6), p.fig); }, 9);
}
const nightGlow = (t: number) => 0.8 + 0.2 * sst(N_SU, N_SU + 0.6, t);
const nightLights = (_u: number, t: number): Light[] => [spot(600, 100, 1000, 0.08, MOON), spot(NF.man.x + 80, NF.man.y - 260, 520, 0.2, MOON), spot(540, 1600, 900, 0.1, MOON), spot(NF.glow[0], NF.glow[1], 280, 0.2 * nightGlow(t) * (0.85 + 0.15 * Math.sin(t * 0.83)), PALE)];
const nightCam = cutsCam([
  { a: NA - 0.2, z0: 1.5, z1: 1.58, cx0: 520, cy0: 1060, cx1: 540, cy1: 1050 },
  { a: N_SU, z0: 1.05, z1: 1.09, cx0: 560, cy0: 1000, cx1: 570, cy1: 990 },
], NB);
function nightShot(): Shot {
  return { name: "night", a: NA, b: NB, dust: 0.25, draw: (c, p, _u, t, L) => drawNightForest(c, p, L, t, { man: true, glow: nightGlow(t), br: breathPhase(t), wide: t >= N_SU }), lights: nightLights, amb: () => 0.075, cam: nightCam };
}

// ================================================================== 5 FOUND (17.2-22.17): afternoon (about 3.30 pm): a) the main road and the small wooden roadside hut
// (pondok) at the forest edge; a car passes; a villager at the verge points and calls. Inside, in the shade, he sits. b) [pondok] in the
// hut: he sits on the bench, weak and tired, head low; a villager kneels and offers water; another phones the family. [lemah] slow push.
const [FA, FB] = SHOT_RANGE("found"), F_PO = snap(CUE("pondok")), F_LE = CUE("lemah");
export const RD = { far: 1110, road0: 1250, road1: 1470, hut: { x0: 340, x1: 730, base: 1210, floor: 1080, roofB: 700, roofF: 760 } };
function rdFar(k: C2, p: Pal) {
  const g = k.createLinearGradient(0, -300, 0, 1200); g.addColorStop(0, pc(p, "#bcbcaa", "#0a1428")); g.addColorStop(1, pc(p, "#e6dcbe", "#1c2a48")); k.fillStyle = g; k.fillRect(-300, -300, 1680, 1500);
  k.fillStyle = pc(p, "#9ea08a", "#0a1426"); k.beginPath(); k.moveTo(-300, 1000); for (let x = -300; x <= 1380; x += 18) k.lineTo(x, 700 - 120 * Math.exp(-Math.pow((x - 300) / 320, 2)) - 30 * Math.sin(x * 0.01) - 10 * hash(x)); k.lineTo(1380, 1200); k.lineTo(-300, 1200); k.closePath(); k.fill();
  for (let i = 0; i < 50; i++) crown(k, -300 + hash(i * 2.7) * 1680, 680 + hash(i * 1.3) * 160, 60 + 50 * hash(i * 3), 1500 + i, pc(p, ["#7e8668", "#889072", "#767e62"][i % 3], "#0a1326"), 22);
}
function rdMid(k: C2, p: Pal) { // the forest edge across the verge (the forest he walked out of)
  const g = k.createLinearGradient(0, 600, 0, RD.far); g.addColorStop(0, pc(p, "#5a6244", "#060c18")); g.addColorStop(1, pc(p, "#40462e", "#04080f")); k.fillStyle = g; k.fillRect(-300, 640, 1680, RD.far - 620);
  for (let i = 0; i < 50; i++) crown(k, -300 + hash(i * 1.9) * 1680, 600 + hash(i * 2.3) * 160, 70 + 50 * hash(i * 3.1), 1600 + i * 5, pc(p, ["#5e6a44", "#687450", "#56603e"][i % 3], "#060c18"), 24);
  for (let i = 0; i < 26; i++) trunk(k, p, -280 + hash(i * 3.9) * 1640, RD.far + 10, 640, 8 + 22 * hash(i * 1.3), (hash(i) - 0.5) * 0.03, 1700 + i, { col: pc(p, "#6a6252", "#070c18"), detail: 0 });
  for (let i = 0; i < 26; i++) { const x = -260 + hash(i * 6.7) * 1600; for (let j = 0; j < 6; j++) palmFrond(k, x, RD.far + 14, 80 + 50 * hash(i + j), -Math.PI / 2 + (j - 2.5) * 0.45, 0.25, FERN(p, i + j), 2); }
  // utility poles + wires along the road (far side)
  k.strokeStyle = pc(p, "#7a7468", "#0a1020"); k.lineWidth = 9; k.beginPath(); for (const x of [-120, 860]) { k.moveTo(x, RD.far + 140); k.lineTo(x, 520); k.moveTo(x - 40, 560); k.lineTo(x + 40, 560); } k.stroke();
  k.strokeStyle = pc(p, "rgba(40,36,30,0.6)", "rgba(0,0,0,0.5)"); k.lineWidth = 1.5; k.beginPath(); for (const dy of [0, 20]) { k.moveTo(-400, 600 + dy); k.quadraticCurveTo(-120, 580 + dy, 370, 640 + dy); k.quadraticCurveTo(860, 560 + dy, 1400, 640 + dy); } k.stroke();
}
function rdGround(k: C2, p: Pal) {
  const { far, road0, road1 } = RD;
  // verge (far side) with grass + a drain, the road (asphalt, edge lines, centre dashes), near verge
  k.fillStyle = pc(p, "#8a8a58", "#0b1424"); k.fillRect(-300, far, 1680, road0 - far);
  for (let i = 0; i < 160; i++) lalang(k, p, -280 + hash(i * 1.7) * 1640, far + 10 + hash(i * 2.9) * (road0 - far - 20), 16 + 22 * hash(i), (hash(i * 5) - 0.5) * 0.7, 2500 + i, GRASS(p, i), 1.3, 5);
  const ag = k.createLinearGradient(0, road0, 0, road1); ag.addColorStop(0, pc(p, "#7a7870", "#121a2c")); ag.addColorStop(1, pc(p, "#6a6862", "#0e1626")); k.fillStyle = ag; k.fillRect(-300, road0, 1680, road1 - road0);
  for (let i = 0; i < 500; i++) { k.fillStyle = pc(p, `rgba(40,38,34,${0.15 + 0.2 * hash(i)})`, "rgba(0,0,0,0.2)"); k.fillRect(-300 + hash(i * 3.1) * 1680, road0 + hash(i * 1.9) * (road1 - road0), 2 + 3 * hash(i), 2); } // aggregate
  k.fillStyle = pc(p, "#e8dc90", "#2a3048"); k.fillRect(-300, road0 + 10, 1680, 6); k.fillRect(-300, road1 - 16, 1680, 6); // yellow edge lines
  k.fillStyle = pc(p, "#f2eee2", "#323a56"); for (let x = -300; x < 1380; x += 160) k.fillRect(x, (road0 + road1) / 2 - 4, 90, 8); // centre dashes
  for (let i = 0; i < 6; i++) { k.fillStyle = pc(p, "rgba(30,26,20,0.2)", "rgba(0,0,0,0.25)"); k.beginPath(); k.ellipse(-200 + hash(i * 7.1) * 1480, road0 + 40 + hash(i * 2.2) * 160, 60 + 60 * hash(i), 10, 0, 0, TAU); k.fill(); } // patches
  const ng = k.createLinearGradient(0, road1, 0, 2160); ng.addColorStop(0, pc(p, "#8e8a5a", "#0c1424")); ng.addColorStop(1, pc(p, "#6a6440", "#070c18")); k.fillStyle = ng; k.fillRect(-300, road1, 1680, 2160 - road1);
  for (let i = 0; i < 200; i++) lalang(k, p, -280 + hash(i * 3.7) * 1640, road1 + 20 + Math.pow(hash(i * 2.1), 0.9) * 680, 30 + 70 * hash(i) * (0.5 + hash(i * 3)), (hash(i * 5) - 0.5) * 0.6, 2800 + i, GRASS(p, i + 1), 1.8, 6);
  litter(k, p, -280, 1360, road1 + 30, 2140, 160, 81, 1.2);
  // km marker post (blank), a road sign post (blank plate)
  k.fillStyle = pc(p, "#f2eee2", "#2a3450"); k.fillRect(880, road0 - 70, 26, 60); k.fillStyle = pc(p, "#c43a2a", "#1a1020"); k.fillRect(880, road0 - 70, 26, 14);
}
function rdHutBack(k: C2, p: Pal) {
  const { hut } = RD;
  const { x0, x1, base, floor, roofB, roofF } = hut;
  k.fillStyle = shade(p, 0.4); k.beginPath(); k.ellipse((x0 + x1) / 2, base + 6, (x1 - x0) * 0.62, 18, 0, 0, TAU); k.fill();
  k.fillStyle = WOOD2(p); k.fillRect(x0 + 20, roofB + 10, x1 - x0 - 40, floor - roofB - 10); if (lit(p)) { k.strokeStyle = "rgba(50,30,14,0.45)"; k.lineWidth = 1; k.beginPath(); for (let y = roofB + 20; y < floor; y += 16) { k.moveTo(x0 + 20, y); k.lineTo(x1 - 20, y); } k.stroke(); } // back wall
  k.fillStyle = shade(p, 0.35); k.fillRect(x0 + 20, roofB + 10, x1 - x0 - 40, floor - roofB - 10); // shade under the roof
  k.fillStyle = WOOD(p); k.fillRect(x0 + 30, floor - 70, x1 - x0 - 60, 12); k.fillRect(x0 + 40, floor - 58, 10, 58); k.fillRect(x1 - 50, floor - 58, 10, 58); // bench
  k.fillStyle = WOOD(p); k.fillRect(x0, floor, x1 - x0, 18); if (lit(p)) { k.strokeStyle = p.ink; k.lineWidth = 1.5; k.strokeRect(x0, floor, x1 - x0, 18); }
  k.fillStyle = shade(p, 0.55); k.fillRect(x0 + 6, floor + 18, x1 - x0 - 12, base - floor - 18);
}
function rdHutFront(k: C2, p: Pal) {
  const { x0, x1, base, floor, roofB, roofF } = RD.hut;
  k.strokeStyle = WOOD2(p); k.lineWidth = 14; k.beginPath(); for (const x of [x0 + 10, x1 - 10]) { k.moveTo(x, base); k.lineTo(x, roofF); } k.stroke(); // front posts
  k.lineWidth = 6; k.beginPath(); k.moveTo(x0 + 10, floor + 60); k.lineTo(x1 - 10, floor + 60); k.stroke();
  k.fillStyle = ZINC(p); k.beginPath(); k.moveTo(x0 - 50, roofF + 6); k.lineTo(x0 - 20, roofB - 14); k.lineTo(x1 + 20, roofB - 14); k.lineTo(x1 + 50, roofF + 6); k.closePath(); k.fill();
  k.save(); k.clip(); k.strokeStyle = pc(p, "rgba(60,58,50,0.5)", "rgba(0,0,0,0.35)"); k.lineWidth = 1.3; k.beginPath(); for (let x = x0 - 50; x < x1 + 50; x += 9) { k.moveTo(x, roofF + 6); k.lineTo(x + 6, roofB - 14); } k.stroke(); k.fillStyle = RUST(p); k.globalAlpha = 0.45; for (let i = 0; i < 7; i++) k.fillRect(x0 - 40 + hash(i * 2.2) * (x1 - x0 + 80), roofB + 40 * hash(i), 10 + 14 * hash(i * 3), 20 + 30 * hash(i * 4)); k.globalAlpha = 1; k.restore();
  k.fillStyle = WOOD2(p); k.fillRect(x0 - 50, roofF + 4, x1 - x0 + 100, 8);
  // a few fruit-stall leftovers: an empty rattan basket, plastic sacks
  k.fillStyle = pc(p, "#a88a58", "#10141e"); k.beginPath(); k.ellipse(x1 - 90, floor - 14, 30, 16, 0, Math.PI, TAU); k.fill(); k.fillRect(x1 - 120, floor - 14, 60, 14);
}
function rdNear(k: C2, p: Pal) {
  for (let i = 0; i < 40; i++) lalang(k, p, -260 + hash(i * 3.1) * 1600, 1950 + 150 * hash(i), 140 + 110 * hash(i * 2), (hash(i) - 0.5) * 0.6, 3100 + i, pc(p, "#5e6a3a", "#03070f"), 2.6, 8);
  for (let i = 0; i < 6; i++) fernClump(k, -200 + hash(i * 6.1) * 1480, 2000 + hash(i * 2.7) * 120, 180 + 60 * hash(i), 0, 3200 + i, pc(p, "#3e4c22", "#02050c"), 2.4);
}
function drawRoad(c: C2, p: Pal, L: LayerFn, t: number, o: { close: boolean }) {
  const g0 = gust(t), { hut } = RD;
  L(0.45); cachedBlur(c, p, "h22_rd_far", -300, -300, 1680, 1500, 0.4, 2, (k) => rdFar(k, p));
  if (DK(p)) glowDot(c, 120, 260, 420, 0.2, "255,214,160");
  for (let i = 0; i < 4; i++) { const q = fmod((t + i * 2.9) / 10, 1); flyer(c, lerp(-140, 1220, q), 280 + i * 60 + 30 * Math.sin(q * 6 + i), 9 + i, 0.5 + 0.5 * Math.sin(t * 8 + i), pc(p, "#3a3028", "#04060e")); }
  fogBand(c, p, 880, 100, lit(p) ? 0.26 : 0.32, t, 2, -300, 1380);
  L(0.75); cached(c, p, "h22_rd_mid", -300, 480, 1680, 700, 0.5, (k) => rdMid(k, p));
  for (let i = 0; i < 14; i++) { const x = -200 + i * 110 + 30 * hash(i * 7), y = 640 + 60 * hash(i); leafS(c, x, y, 40, -Math.PI / 2 + 0.3 * Math.sin(t * 0.8 + i) * (0.4 + g0) + (hash(i) - 0.5), 11, LEAFD(p, i)); }
  for (let i = 0; i < 3; i++) { const x = -60 + i * 60, y = 560 + 10 * i; c.fillStyle = pc(p, "#3a3028", "#04060e"); c.beginPath(); c.ellipse(x + 40 + 2 * Math.sin(t * 2 + i), y + 8, 6, 5, 0, 0, TAU); c.fill(); } // swallows on the wire
  L(1); cached(c, p, "h22_rd_gnd", -300, 1080, 1680, 1080, 0.5, (k) => rdGround(k, p));
  if (!o.close) { const q = sst(FA + 0.1, FA + 2.4, t), carX = lerp(1500, -500, q); if (q > 0 && q < 1) { kereta(c, p, carX, 1430, 560, p.fig, { t, dir: -1, dusty: 0.5 }); for (let i = 0; i < 8; i++) puff(c, p, carX + 260 + i * 40, 1420 - 10 * hash(i), 30 + 10 * i, 0.12 * (1 - i / 8)); } } // a car passes on the road
  cached(c, p, "h22_rd_hutb", 240, 640, 600, 600, 0.6, (k) => rdHutBack(k, p));
  // him in the hut: seated on the bench edge, tired, head low; hands on his knees; the tambok set down beside him
  const Hh = sizeFor("elder", "wide") * 0.78, sx = 480, fy = hut.floor - 2, seat = 58;
  const br = (t * TAU) / 3.2;
  renggi(c, p, sx, fy, Hh, { dir: 1, sit: seat, lean: 0.22, head: o.close ? 0.3 + 0.03 * Math.sin(br) : 0.36, eye: 0.55, gripF: "relaxed", gripB: "relaxed", curlF: 0.5, curlB: 0.5, breath: br, idle: { t, seed: RENGGI_SEED, amount: 0.25 } }, t);
  cached(c, p, "h22_rd_hutf", 240, 640, 600, 600, 0.6, (k) => rdHutFront(k, p));
  if (!o.close) { // the villager at the near verge points and calls
    const vx = 170, vy = 1560, vh = 560; groundShadow(c, p, vx + 20, vy + 3, 90, 12, 0.35);
    penduduk(c, p, vx, vy, vh, p.fig, { dir: 1, idle: { t, seed: 16, amount: 0.4 } }, { t, seed: 16, act: (t < FA + 1.6 ? "call" : "point") });
  } else { // close: a villager kneels and offers water; another (left) phones the family
    const kx = 690, ky = hut.base + 25, kh = 540, off = settle(t, F_PO + 0.2, F_PO + 1.0, 0, 1, 0.05);
    groundShadow(c, p, kx, ky + 3, 90, 12, 0.35);
    penduduk(c, p, kx, ky, kh, p.fig, { dir: -1, posture: "kneel", lean: 0.12, head: 0.14, gripF: "bottle", holdAngF: Math.PI - 0.2, reachF: [kx - 90 - 30 * off, hut.floor - 70 + 4 * off], idle: { t, seed: 27, amount: 0.3 } }, { t, seed: 27, act: "stand" });
    groundShadow(c, p, 340, hut.base + 52, 80, 12, 0.35); kawan(c, p, 330, hut.base + 50, 600, p.fig, { dir: 1, head: 0.1, idle: { t, seed: 12, amount: 0.4 } }, { t, seed: 12, act: "phone" });
  }
  // life: grass on the verges, butterflies, a dragonfly, heat shimmer specks, ants up a post, gnats under the roof
  for (let i = 0; i < 22; i++) lalang(c, p, -200 + i * 70 + 20 * hash(i), RD.far + 30 + 90 * hash(i * 3), 30 + 20 * hash(i), 0.16 * Math.sin(t * 1.2 + i * 0.7) * (0.5 + g0), 3300 + i, GRASS(p, i + 2), 1.4, 6);
  for (let i = 0; i < 2; i++) { const a = t * 0.8 + i * 2.9; butterfly(c, p, 820 + 140 * Math.sin(a * 0.7 + i), 1160 + 60 * Math.sin(a * 1.3 + i), 9, t, i); }
  { const q = fmod(t / 5, 1); dragonfly(c, p, lerp(-120, 1200, q), 1200 + 50 * Math.sin(q * 11) + 12 * Math.sin(t * 6), 18, t); }
  antLine(c, hut.x1 - 10, RD.hut.base, hut.x1 - 10, hut.roofF + 10, 8, t, pc(p, "#2a1810", "#03040a"), 0.04);
  for (let i = 0; i < 7; i++) { const a = t * (2 + 0.3 * i) + i; c.fillStyle = pc(p, "#2a2018", "#020308"); c.beginPath(); c.arc(600 + Math.cos(a) * 50, 880 + Math.sin(a * 1.3) * 26, 1.6, 0, TAU); c.fill(); }
  specks(c, p, t, 24, 0, 1080, 1100, 1500, 33, 0.25);
  fogBand(c, p, 1240, 60, lit(p) ? 0.1 : 0.16, t * 0.7, 9, -300, 1380);
  L(1.25); cached(c, p, "h22_rd_near", -300, 1700, 1680, 480, 0.4, (k) => rdNear(k, p));
  for (let i = 0; i < 10; i++) lalang(c, p, -100 + i * 140 + 40 * hash(i * 5), 1900 + 120 * hash(i * 3), 220 + 100 * hash(i), 0.1 * Math.sin(t * 0.8 + i) * (0.5 + g0), 3400 + i, pc(p, "#4e5a30", "#02050c"), 2.8, 7);
  fg(c, p, L, () => { for (let i = 0; i < 3; i++) leafS(c, -60, 300 + i * 90, 300, 0.25 - i * 0.12 + 0.04 * Math.sin(t * 0.8 + i), 40, p.fig); }, 9);
}
const foundLights = (_u: number, t: number): Light[] => [spot(120, 260, 1500, 0.5, AFTER), cone([-100, 100], [700, 1500], 240, 0.36, AFTER, 0.5), spot(540, 1500, 1000, 0.36, AFTER), spot(540, 1000, 360, 0.16 + 0.04 * sst(F_PO, F_PO + 0.6, t), AFTER)];
const foundCam = cutsCam([
  { a: FA - 0.2, z0: 1.06, z1: 1.1, cx0: 520, cy0: 1080, cx1: 540, cy1: 1070 },
  { a: F_PO, z0: 1.55, z1: 1.6, cx0: 530, cy0: 960, cx1: 532, cy1: 962 },
  { a: F_LE, z0: 1.6, z1: 1.7, cx0: 532, cy0: 962, cx1: 530, cy1: 955 },
], FB);
function foundShot(): Shot {
  return { name: "found", a: FA, b: FB, dust: 0.35, draw: (c, p, _u, t, L) => drawRoad(c, p, L, t, { close: t >= F_PO }), lights: foundLights, amb: () => 0.42, cam: foundCam };
}

// ================================================================== cameras + assembly
export function cutsCam(sets: { a: number; z0: number; z1: number; cx0: number; cy0: number; cx1?: number; cy1?: number }[], end: number) {
  return (_u: number, t: number): Cam => { let i = 0; for (let k = 0; k < sets.length; k++) if (t >= sets[k].a) i = k; const s = sets[i], b = sets[i + 1]?.a ?? end;
    return { z: move(t, s.a, b, s.z0, s.z1), cx: move(t, s.a, b, s.cx0, s.cx1 ?? s.cx0), cy: move(t, s.a, b, s.cy0, s.cy1 ?? s.cy0), rot: 0 }; };
}
/** hard cuts between shots: the sub-frames of the frame that straddles a boundary are all drawn by the earlier shot, so the motion
 *  blur never double-exposes two setups. Dissolve boundaries are left alone. */
export function chain(shots: Shot[], hard: string[]): Shot[] {
  return shots.map((s) => {
    if (!hard.includes(s.name)) return s;
    const prev = shots.find((q) => Math.abs(q.b - s.a) < 1e-6); if (!prev) return s;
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
export const RAW_A: Shot[] = [
  hookShot(),
  { name: "leaves", a: LA, b: LB, dust: 0.4, draw: drawLeaves, lights: leavesLights, amb: leavesAmb, cam: leavesCam },
  searchShot(),
  nightShot(),
  foundShot(),
];
export const SHOTS_A: Shot[] = chain(RAW_A, ["leaves"]);
