// Horror19 "19 Hari" (Tinta Suluh 16), shots A: hook, who, gone, search, weeks. QUALITY v2 + analytics rules.
// TRUE REPORT (Kosmo 9/7/2024, Sinar Harian, BH, HM, Bernama, The Star, FMT, Malay Mail): Prebet Muhammad Syafiq Hilmi (7th Bn Border
// Regiment) escorting Op Ukur (Malaysia-Brunei border survey with JUPEM) in Limbang went missing from the rear of the group on 18 June
// 2024 about noon; ~15 agencies searched, incl. the Royal Brunei Armed Forces; found 6 July 11.29 am, weak, with his kit and weapon.
// He is a serving soldier: drawn respectfully, rig only (no face detail), generic uniforms (camouflage tint, no insignia, no text).
// NEVER DRAWN: ghosts, creatures, figures in the trees, faces in leaves. The device is TIME: the wristwatch in the leaf litter (ticks for
// us, spins on at [dua]), the sun/moon running on over the canopy, boot prints, red-white trail ribbons, the border stone.
// Every time comes from timeline.json via types.ts (CUE / SHOT_RANGE / walkPhase / mist / cricketsOn). In-shot hard cuts land on half
// frames (snap()); the frame straddling a hard shot boundary (hook->who, gone->search) is drawn by the earlier shot (chain()).
// Two passes (dark navy / lit woodcut paper) x light map; parallax L(depth); static scenery cached once per pass (p.mode) offscreen
// (periodic tiles for the scrolling jungle trail); only living details drawn per frame; deterministic hash() only.
//
// LOOP HELPER (scenesB "question" ends on hook frame 0):
//   import * as A from "./scenesA";
//   A.drawBorderHook(c: C2, p: Pal, L: (depth: number) => void, t: number): void   t = HOOK clock (s). Pass (t - QUESTION_END) so the
//       last question frame draws t = 0 = hook frame 0. Negative t is safe (motion is sin/fmod/floor; the [dua] spin is 0 for t < CUE("dua")).
//   A.hookLights(t): Light[]   A.hookCam(t): Cam (hookCam(0) === HOOK_CAM0)   A.HOOK_CAM0: Cam   A.HOOK_AMB: number   A.hookAmb(t)
// Also exported for scenesB: drawFloor / floorLights (the forest-floor watch world), drawTrail / trailLights / TY (the jungle trail world,
// scrollable), watch, ribbonRW, borderStone, soldier, surveyor, theodolite, rifle, tinted, the jungle kit, chain, snap...
import { C2, Pal } from "../horror1/paint";
import { Shot, Light, Cam, RGB, SHOT_RANGE, CUE, TORCH, DUSK, NOON, DAWN, MOON, HELI, move, settle, walkPhase, cricketsOn, mist, W, H } from "./types";
import { lit, fg, fogBand, hash, clamp, lerp, gust } from "./kit";
import { penyelamat, kawan, sizeFor, walkDistance } from "./cast";
import type { Joints, SidePose } from "./cast";
import { sideJoints } from "../shared/rig4";

export const TAU = Math.PI * 2;
export type P2 = [number, number];
export type LayerFn = (d: number) => void;
export const pc = (p: Pal, l: string, d: string) => (lit(p) ? l : d);
export const DK = (p: Pal) => !lit(p);
export const sst = (a: number, b: number, x: number) => { const q = clamp((x - a) / (b - a)); return q * q * (3 - 2 * q); };
const pos = (x: number) => Math.max(0, x);
export const fmod = (a: number, m: number) => ((a % m) + m) % m;
export const gs = (x: number, w: number) => Math.exp(-(x / w) * (x / w));
/** internal hard cuts land between two frames so the 5-sub-frame motion blur never mixes two setups */
export const snap = (s: number) => (Math.round(s * 30 - 0.5) + 0.5) / 30;
export const spot = (x: number, y: number, r: number, i: number, col: RGB): Light => ({ k: "spot", x, y, r, i, col });
export const cone = (o: P2, aim: P2, w: number, i: number, col: RGB = TORCH, beam = 0.8): Light => ({ k: "cone", ox: o[0], oy: o[1], tx: aim[0], ty: aim[1], w, r: w * 1.3, i, col, beam });
export const LUME: RGB = [190, 255, 200];

// palette (lit paper woodcut / dark navy)
export const LEAF = (p: Pal, k = 0) => pc(p, ["#5e7038", "#4a5c2a", "#6e8040", "#3e4c22"][k & 3], ["#07101c", "#091424", "#050c16", "#0b1626"][k & 3]);
export const LEAFD = (p: Pal, k = 0) => pc(p, ["#3e4a24", "#34401e", "#46542a", "#2c3618"][k & 3], ["#040a14", "#050c18", "#03080f", "#060e1a"][k & 3]);
export const LITR = (p: Pal, k = 0) => pc(p, ["#a07a48", "#8a6438", "#b8945a", "#6e5030"][k & 3], ["#0c0e18", "#0a0c16", "#10121e", "#080a12"][k & 3]);
export const BARK = (p: Pal, k = 0) => pc(p, ["#7e7868", "#8a8474", "#6e6a5c", "#968e7c"][k & 3], ["#0a101c", "#0c1220", "#080e1a", "#0e1424"][k & 3]);
export const SOIL = (p: Pal) => pc(p, "#7a5a3c", "#07090f");
export const TRAILC = (p: Pal) => pc(p, "#a88a64", "#0d121e");
export const MOSS = (p: Pal) => pc(p, "#6a7a34", "#0a1420");
export const ROCK = (p: Pal) => pc(p, "#a8a290", "#141c2c"), ROCK2 = (p: Pal) => pc(p, "#8a8474", "#0e1422");
export const CONC = (p: Pal) => pc(p, "#d8d2c0", "#1c2638"), CONC2 = (p: Pal) => pc(p, "#b4ae9c", "#141c2c");
export const RIB_R = (p: Pal) => pc(p, "#c42a24", "#2a1420"), RIB_W = (p: Pal) => pc(p, "#f4efe2", "#26304a");
export const shade = (p: Pal, a = 0.42) => (lit(p) ? `rgba(26,16,10,${a})` : `rgba(0,0,0,${a * 0.9})`);
export const hi = (p: Pal, a = 1) => (lit(p) ? `rgba(255,248,222,${0.3 * a})` : `rgba(70,92,132,${0.22 * a})`);
export const cvl = (p: Pal, a = 1) => (lit(p) ? `rgba(228,212,178,${Math.min(1, 0.62 * a).toFixed(3)})` : `rgba(84,104,142,${Math.min(1, 0.3 * a).toFixed(3)})`);
export const INK = (p: Pal, a = 1) => pc(p, `rgba(22,14,10,${0.55 * a})`, `rgba(0,0,0,${0.45 * a})`);
export function txt(g: C2, s: string, x: number, y: number, px: number, col: string, wt = 700, al: CanvasTextAlign = "center", sp = 0) {
  g.font = `${wt} ${Math.max(4, Math.round(px))}px "DejaVu Sans", Arial, sans-serif`; g.textAlign = al; g.textBaseline = "middle"; g.fillStyle = col;
  if (sp) (g as unknown as { letterSpacing: string }).letterSpacing = `${sp}px`;
  g.fillText(s, x, y);
  if (sp) (g as unknown as { letterSpacing: string }).letterSpacing = "0px";
}

// ------------------------------------------------------------------ offscreen caches (per key + pass)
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
/** periodic tile (period TW in x) for scrolling scenery: fn draws in tile space x in [0, TW]; it is drawn 3x (wrapped) so edges join */
export const TW = 1800;
export function tile(c: C2, p: Pal, key: string, y0: number, h: number, s: number, scroll: number, fn: (k: C2) => void, blur = 0) {
  const id = "tile_" + key + "|" + p.mode; let cv = CACHE.get(id);
  if (!cv) {
    const mk = () => { const q = document.createElement("canvas"); q.width = Math.ceil(TW * s); q.height = Math.ceil(h * s); return q; };
    const src = mk(), q = src.getContext("2d")!; q.lineCap = "round"; q.lineJoin = "round";
    for (const dx of [-TW, 0, TW]) { q.setTransform(s, 0, 0, s, dx * s, -y0 * s); fn(q); }
    if (blur > 0) { cv = mk(); const k = cv.getContext("2d")!; k.filter = `blur(${blur * s}px)`; k.drawImage(src, -TW * s, 0); k.drawImage(src, 0, 0); k.drawImage(src, TW * s, 0); k.filter = "none"; }
    else cv = src;
    CACHE.set(id, cv);
  }
  const off = -fmod(scroll, TW);
  for (let k = -1; k <= 1; k++) { const x = off + k * TW; if (x > 1700 || x + TW < -620) continue; c.drawImage(cv, x, y0, TW + 0.5, h); }
}
/** live things placed along a scrolling strip: callback gets the world x of each slot k (deterministic per k) */
export function along(scroll: number, sp: number, fn: (x: number, k: number) => void, x0 = -500, x1 = 1600) {
  const k0 = Math.floor((scroll + x0) / sp), k1 = Math.ceil((scroll + x1) / sp);
  for (let k = k0; k <= k1; k++) fn(k * sp - scroll + (hash(k * 1.913) - 0.5) * sp * 0.6, k);
}

// ------------------------------------------------------------------ small life kit
export function glowDot(c: C2, x: number, y: number, r: number, a: number, rgb = "255,236,200") {
  if (a <= 0.003 || r <= 0.5) return;
  const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${rgb},${clamp(a)})`); g.addColorStop(0.22, `rgba(${rgb},${clamp(a * 0.45)})`); g.addColorStop(1, `rgba(${rgb},0)`);
  c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r);
}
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
export function hornbill(c: C2, p: Pal, x: number, y: number, s: number, flap: number, dir = 1) {
  c.save(); c.translate(x, y); c.scale(dir, 1); c.fillStyle = pc(p, "#1e1a16", "#03050a");
  c.beginPath(); c.ellipse(0, 0, s, s * 0.28, 0, 0, TAU); c.fill(); c.beginPath(); c.arc(s * 0.95, -s * 0.1, s * 0.2, 0, TAU); c.fill();
  c.beginPath(); c.moveTo(s * 1.1, -s * 0.18); c.quadraticCurveTo(s * 1.6, -s * 0.12, s * 1.75, s * 0.12); c.lineTo(s * 1.1, s * 0.0); c.fill(); // bill
  c.fillStyle = pc(p, "#d8a040", "#1a1a24"); c.beginPath(); c.ellipse(s * 1.3, -s * 0.22, s * 0.25, s * 0.08, 0.1, 0, TAU); c.fill(); // casque
  c.fillStyle = pc(p, "#1e1a16", "#03050a"); const up = (flap - 0.5) * s * 1.6;
  c.beginPath(); c.moveTo(-s * 0.4, 0); c.quadraticCurveTo(-s * 0.2, -up - s * 0.2, s * 0.3, -up * 1.1); c.lineTo(s * 0.4, 0); c.fill();
  c.beginPath(); c.moveTo(-s * 0.9, 0); c.lineTo(-s * 1.6, -s * 0.15); c.lineTo(-s * 1.6, s * 0.2); c.closePath(); c.fill(); // tail
  if (lit(p)) { c.fillStyle = "rgba(244,238,220,0.9)"; c.fillRect(-s * 1.6, -s * 0.05, s * 0.4, s * 0.12); }
  c.restore();
}
export function butterfly(c: C2, p: Pal, x: number, y: number, s: number, flap: number, rot: number, col: string) {
  c.save(); c.translate(x, y); c.rotate(rot); const f = 0.25 + 0.75 * Math.abs(flap); c.fillStyle = pc(p, col, "#1a2440");
  c.beginPath(); c.ellipse(-s * 0.5 * f, -s * 0.2, s * 0.55 * f, s * 0.42, 0.4, 0, TAU); c.ellipse(s * 0.5 * f, -s * 0.2, s * 0.55 * f, s * 0.42, -0.4, 0, TAU); c.ellipse(-s * 0.35 * f, s * 0.3, s * 0.35 * f, s * 0.3, -0.3, 0, TAU); c.ellipse(s * 0.35 * f, s * 0.3, s * 0.35 * f, s * 0.3, 0.3, 0, TAU); c.fill();
  c.fillStyle = pc(p, "#1a1410", "#03050a"); c.fillRect(-s * 0.05, -s * 0.5, s * 0.1, s * 0.9); c.restore();
}
export function cicada(c: C2, p: Pal, x: number, y: number, s: number, rot: number, buzz: number) {
  c.save(); c.translate(x, y); c.rotate(rot); c.fillStyle = pc(p, "#3a3424", "#04060c");
  c.beginPath(); c.ellipse(0, 0, s * 0.18, s * 0.5, 0, 0, TAU); c.fill(); c.beginPath(); c.arc(0, -s * 0.5, s * 0.16, 0, TAU); c.fill();
  c.fillStyle = pc(p, `rgba(230,232,220,${0.55 + 0.2 * buzz})`, "rgba(90,110,150,0.35)"); const v = buzz * s * 0.04;
  c.beginPath(); c.ellipse(-s * 0.16 - v, s * 0.1, s * 0.14, s * 0.55, 0.12, 0, TAU); c.ellipse(s * 0.16 + v, s * 0.1, s * 0.14, s * 0.55, -0.12, 0, TAU); c.fill(); c.restore();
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
/** a column of ants along a path p(q) (q in 0..1), marching with t */
export function antTrail(c: C2, p: Pal, t: number, n: number, path: (q: number) => P2, s = 2.4, speed = 0.05, seed = 0) {
  for (let i = 0; i < n; i++) { const q = fmod(t * speed + i / n + hash(i + seed) * 0.02, 1), a = path(q), b = path(Math.min(1, q + 0.01)); ant(c, a[0], a[1], s, Math.atan2(b[1] - a[1], b[0] - a[0]), pc(p, "#2a1810", "#03040a")); }
}
export function gnats(c: C2, p: Pal, t: number, x: number, y: number, r: number, n: number, seed: number) {
  c.fillStyle = pc(p, "rgba(30,22,14,0.8)", "rgba(150,170,210,0.5)");
  for (let i = 0; i < n; i++) { const a = t * (1.3 + hash(i + seed)) + i * 2.4, gx = x + Math.cos(a) * r * (0.3 + 0.7 * hash(i * 2 + seed)) + 6 * Math.sin(t * 3.1 + i), gy = y + Math.sin(a * 1.4) * r * 0.5 * (0.3 + 0.7 * hash(i * 3 + seed)); c.fillRect(gx, gy, 2, 2); }
}
export function groundShadow(c: C2, p: Pal, x: number, y: number, rx: number, ry: number, a = 0.4) { c.fillStyle = shade(p, a); c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fill(); }
export function drip(c: C2, p: Pal, x: number, y0: number, y1: number, t: number, per: number, seed: number) {
  const q = fmod(t + seed * per, per) / per, fallQ = clamp((q - 0.55) / 0.2);
  c.fillStyle = pc(p, "rgba(236,240,240,0.85)", "rgba(140,170,220,0.55)");
  if (q < 0.55) { const g = q / 0.55; c.beginPath(); c.ellipse(x, y0 + 2 * g, 1.6 + 1.6 * g, 2 + 2.5 * g, 0, 0, TAU); c.fill(); }
  else if (fallQ < 1) { c.beginPath(); c.ellipse(x, lerp(y0, y1, fallQ * fallQ), 2, 4, 0, 0, TAU); c.fill(); }
  const rq = clamp((q - 0.75) / 0.25); if (rq > 0 && rq < 1) { c.strokeStyle = pc(p, `rgba(240,240,230,${0.6 * (1 - rq)})`, `rgba(140,170,220,${0.4 * (1 - rq)})`); c.lineWidth = 1.2; c.beginPath(); c.ellipse(x, y1, 4 + 26 * rq, (4 + 26 * rq) * 0.3, 0, 0, TAU); c.stroke(); }
}
/** lanceolate leaf: base (x, y), length L, angle a, half-width w (px) */
export function leafS(c: C2, x: number, y: number, L: number, a: number, w: number, fill: string) {
  const ca = Math.cos(a), sa = Math.sin(a), nx = -sa, ny = ca; c.fillStyle = fill; c.beginPath(); c.moveTo(x, y);
  c.quadraticCurveTo(x + ca * L * 0.4 + nx * w, y + sa * L * 0.4 + ny * w, x + ca * L, y + sa * L); c.quadraticCurveTo(x + ca * L * 0.4 - nx * w, y + sa * L * 0.4 - ny * w, x, y); c.fill();
}
/** broad leaf with veins (lit pass) */
export function leafV(c: C2, p: Pal, x: number, y: number, L: number, a: number, w: number, fill: string) {
  c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = fill; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(L * 0.45, -w * L, L, 0); c.quadraticCurveTo(L * 0.45, w * L, 0, 0); c.fill();
  if (lit(p) && L > 16) { c.strokeStyle = "rgba(30,26,12,0.45)"; c.lineWidth = Math.max(0.6, L * 0.016); c.beginPath(); c.moveTo(0, 0); c.lineTo(L * 0.95, 0); for (let i = 1; i < 5; i++) { const q = i / 5, d = w * L * 0.75 * Math.sin(q * Math.PI); c.moveTo(L * q, 0); c.lineTo(L * (q + 0.12), -d); c.moveTo(L * q, 0); c.lineTo(L * (q + 0.12), d); } c.stroke(); }
  c.restore();
}
export function fallLeaf(c: C2, p: Pal, t: number, i: number, x0: number, x1: number, y0: number, y1: number, per: number, s: number) {
  const q = fmod(t / per + hash(i * 3.7), 1), x = x0 + hash(i * 1.3) * (x1 - x0) + 40 * Math.sin(q * 9 + i), y = lerp(y0, y1, q), a = 1.2 * Math.sin(q * 11 + i) + 0.4;
  const al = clamp(Math.min(q * 6, (1 - q) * 6)); if (al <= 0) return;
  c.globalAlpha = al; leafS(c, x, y, s, a, s * 0.22 * (0.4 + 0.6 * Math.abs(Math.cos(q * 13 + i))), LITR(p, i)); c.globalAlpha = 1;
}
export function litter(k: C2, p: Pal, x0: number, x1: number, y0: number, y1: number, n: number, seed: number, s = 1) {
  for (let i = 0; i < n; i++) {
    const q = hash(seed + i * 1.13), x = x0 + hash(seed + i * 2.71) * (x1 - x0), y = lerp(y0, y1, q), kk = s * (0.5 + 0.8 * q) * (0.7 + 0.6 * hash(seed + i * 3.3));
    k.save(); k.translate(x, y); k.rotate(hash(seed + i * 5.9) * TAU); k.scale(1, 0.45); k.fillStyle = LITR(p, i); k.beginPath(); k.moveTo(-14 * kk, 0); k.quadraticCurveTo(0, -7 * kk, 14 * kk, 0); k.quadraticCurveTo(0, 7 * kk, -14 * kk, 0); k.fill();
    if (lit(p) && kk > 0.7) { k.strokeStyle = "rgba(40,26,14,0.55)"; k.lineWidth = 0.8; k.beginPath(); k.moveTo(-13 * kk, 0); k.lineTo(13 * kk, 0); k.stroke(); } k.restore();
  }
  k.strokeStyle = pc(p, "#5a4630", "#070c18"); k.lineWidth = 1.6 * s; k.beginPath();
  for (let i = 0; i < n / 14; i++) { const x = x0 + hash(seed + i * 9.1) * (x1 - x0), y = lerp(y0, y1, hash(seed + i * 4.4)), a = hash(seed + i) * 3, L = 20 + 40 * hash(seed + i * 2) * s; k.moveTo(x, y); k.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L * 0.4); }
  k.stroke(); // twigs
}
/** fern frond: rachis from (x, y) at angle a (0 = right, -PI/2 = up), droops toward the tip, pinnae both sides */
export function fern(c: C2, x: number, y: number, L: number, a: number, sway: number, fill: string, lw = 1.6) {
  const n = 16, side = Math.cos(a) >= 0 ? 1 : -1, pts: [number, number, number][] = []; let px = x, py = y, ang = a + sway * 0.05;
  for (let i = 0; i <= n; i++) { pts.push([px, py, ang]); ang += side * (0.05 + 0.02 * i / n) + sway * 0.012; px += Math.cos(ang) * L / n; py += Math.sin(ang) * L / n; }
  c.strokeStyle = fill; c.fillStyle = fill; c.lineCap = "round"; c.lineWidth = lw; c.beginPath(); pts.forEach(([qx, qy], i) => (i ? c.lineTo(qx, qy) : c.moveTo(qx, qy))); c.stroke();
  c.beginPath();
  for (let i = 1; i < n; i++) {
    const [qx, qy, qa] = pts[i], pl = L * (0.2 * Math.sin((i / n) * Math.PI) + 0.03), pw = pl * 0.22;
    for (const sd of [-1, 1]) { const b = qa + sd * 1.15, ex = qx + Math.cos(b) * pl, ey = qy + Math.sin(b) * pl + pl * 0.15, nx = Math.cos(b + Math.PI / 2) * pw, ny = Math.sin(b + Math.PI / 2) * pw;
      c.moveTo(qx, qy); c.quadraticCurveTo((qx + ex) / 2 + nx, (qy + ey) / 2 + ny, ex, ey); c.quadraticCurveTo((qx + ex) / 2 - nx, (qy + ey) / 2 - ny, qx, qy); }
  }
  c.fill();
}
export function fernClump(c: C2, x: number, y: number, L: number, sway: number, seed: number, fill: string, lw = 1.6, n = 7) {
  for (let j = 0; j < n; j++) { const a = -Math.PI / 2 + (j / (n - 1) - 0.5) * 2.6 + (hash(seed + j) - 0.5) * 0.2; fern(c, x, y, L * (0.7 + 0.4 * hash(seed + j * 2)), a, sway * (0.5 + hash(j + seed)), fill, lw); }
}
/** rattan palm frond with the whip */
export function rattan(c: C2, x: number, y: number, L: number, a: number, sway: number, fill: string) {
  const n = 16, side = Math.cos(a) >= 0 ? 1 : -1; let px = x, py = y, ang = a + 0.04 * sway; const pts: P2[] = [];
  for (let i = 0; i <= n; i++) { pts.push([px, py]); ang += side * 0.07 + 0.01 * sway; px += Math.cos(ang) * L / n; py += Math.sin(ang) * L / n; }
  c.strokeStyle = fill; c.fillStyle = fill; c.lineWidth = Math.max(1.2, L * 0.006); c.beginPath(); pts.forEach(([qx, qy], i) => (i ? c.lineTo(qx, qy) : c.moveTo(qx, qy))); c.stroke();
  c.beginPath(); for (let i = 1; i < n * 0.7; i++) { const [qx, qy] = pts[i]; for (const sd of [-1, 1]) { const ll = L * 0.17, b = ang - side * 0.4 + sd * 0.9; c.moveTo(qx, qy); c.quadraticCurveTo(qx + Math.cos(b) * ll * 0.5, qy + Math.sin(b) * ll * 0.5 - 3, qx + Math.cos(b) * ll, qy + Math.sin(b) * ll + ll * 0.35); c.lineTo(qx + 2, qy + 1); } } c.fill();
}
export function liana(c: C2, a: P2, b: P2, sag: number, lw: number, fill: string) {
  c.strokeStyle = fill; c.lineWidth = lw; c.beginPath(); c.moveTo(a[0], a[1]); c.quadraticCurveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + sag, b[0], b[1]); c.stroke();
}
export function hangVine(c: C2, p: Pal, x: number, y: number, L: number, sway: number, fill: string, seed: number, leafy = true) {
  c.strokeStyle = fill; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x, y); const n = 12;
  for (let i = 1; i <= n; i++) { const q = i / n; c.lineTo(x + sway * q * q * 30 + 4 * Math.sin(q * 6 + seed), y + L * q); } c.stroke();
  if (leafy) for (let i = 1; i < n; i += 2) { const q = i / n; leafV(c, p, x + sway * q * q * 30 + 4 * Math.sin(q * 6 + seed), y + L * q, 9 + 6 * hash(seed + i), i % 4 ? 0.6 : 2.5, 0.35, fill); }
}
/** rainforest trunk (tall, leaves the frame at the top) with optional buttress flanges, bark fissures, moss + lichen */
export function trunk(c: C2, p: Pal, x: number, yb: number, w: number, ytop: number, seed: number, fill: string, buttress = 0, detail = true) {
  const pts: P2[] = [], n = 14;
  for (let i = 0; i <= n; i++) { const q = i / n, y = lerp(yb, ytop, q), ww = w * (1 - 0.18 * q) * 0.5, wob = 6 * Math.sin(q * 5 + seed) * (w / 120); pts.push([x - ww + wob, y]); }
  for (let i = n; i >= 0; i--) { const q = i / n, y = lerp(yb, ytop, q), ww = w * (1 - 0.18 * q) * 0.5, wob = 6 * Math.sin(q * 5 + seed) * (w / 120); pts.push([x + ww + wob, y]); }
  c.fillStyle = fill; c.beginPath(); pts.forEach(([qx, qy], i) => (i ? c.lineTo(qx, qy) : c.moveTo(qx, qy))); c.closePath(); c.fill();
  if (buttress > 0) {
    const hb = w * 2.4 * buttress, sp = w * 1.9 * buttress;
    for (const [sd, k] of [[-1, 1], [1, 0.85], [-0.25, 0.7], [0.45, 0.6]] as P2[]) {
      const ex = x + sd * sp * k + (sd < 0 ? -1 : 1) * w * 0.2, top = yb - hb * k;
      c.fillStyle = fill; c.beginPath(); c.moveTo(x + sd * w * 0.3, top); c.quadraticCurveTo(x + sd * w * 0.45, yb - hb * k * 0.25, ex, yb + 4); c.lineTo(ex - (sd < 0 ? -1 : 1) * w * 0.12, yb + 6); c.lineTo(x + sd * w * 0.05, yb + 6); c.closePath(); c.fill();
      if (detail) { c.strokeStyle = pc(p, "rgba(240,226,196,0.45)", "rgba(80,100,140,0.25)"); c.lineWidth = Math.max(1, w * 0.012); c.beginPath(); c.moveTo(x + sd * w * 0.3, top); c.quadraticCurveTo(x + sd * w * 0.45, yb - hb * k * 0.25, ex, yb + 4); c.stroke(); }
    }
  }
  if (!detail) return;
  if (lit(p)) {
    c.save(); c.beginPath(); pts.forEach(([qx, qy], i) => (i ? c.lineTo(qx, qy) : c.moveTo(qx, qy))); c.closePath(); c.clip();
    c.fillStyle = "rgba(26,16,10,0.22)"; c.fillRect(x + w * 0.12, ytop, w * 0.5, yb - ytop);
    c.strokeStyle = "rgba(30,20,12,0.45)"; c.lineWidth = Math.max(1, w * 0.012); c.beginPath();
    for (let i = 0; i < Math.max(4, w / 14); i++) { const fx = x - w * 0.45 + hash(seed + i * 1.3) * w * 0.9; c.moveTo(fx, yb); for (let y = yb; y > ytop; y -= 40) c.lineTo(fx + 5 * Math.sin(y * 0.02 + i), y); }
    c.stroke(); c.strokeStyle = "rgba(240,228,200,0.35)"; c.beginPath(); for (let i = 0; i < w * 0.6; i++) { const lx = x - w * 0.45 + hash(seed + i * 2.9) * w * 0.9, ly = lerp(yb, ytop, hash(seed + i * 5.3)); c.moveTo(lx, ly); c.lineTo(lx + w * 0.05, ly); } c.stroke();
    for (let i = 0; i < w * 0.08; i++) { const lx = x - w * 0.4 + hash(seed + i * 4.1) * w * 0.8, ly = lerp(yb, ytop, hash(seed + i * 6.7)); c.fillStyle = `rgba(226,222,196,${0.25 + 0.3 * hash(i + seed)})`; c.beginPath(); c.ellipse(lx, ly, w * 0.04, w * 0.03, 0, 0, TAU); c.fill(); }
    c.fillStyle = "rgba(110,130,60,0.5)"; for (let i = 0; i < w * 0.5; i++) { const ly = lerp(yb, ytop, Math.pow(hash(seed + i * 7.7), 1.6) * 0.7); c.beginPath(); c.arc(x - w * 0.48 + hash(seed + i * 3.3) * w * 0.3, ly, 2 + w * 0.02 * hash(i), 0, TAU); c.fill(); }
    c.restore();
  } else { c.fillStyle = "rgba(60,80,120,0.12)"; c.fillRect(x - w * 0.3, ytop, w * 0.2, yb - ytop); }
}
export function rock(c: C2, p: Pal, x: number, y: number, w: number, h: number, seed: number, moss = 0.6) {
  const pts: P2[] = [], n = 16;
  for (let i = 0; i <= n; i++) { const a = Math.PI + (i / n) * Math.PI, r = 0.85 + 0.25 * hash(seed + i * 1.9); pts.push([x + Math.cos(a) * w * 0.5 * r, y + Math.sin(a) * h * r]); }
  c.fillStyle = ROCK(p); c.beginPath(); pts.forEach(([qx, qy], i) => (i ? c.lineTo(qx, qy) : c.moveTo(qx, qy))); c.closePath(); c.fill();
  c.save(); c.clip(); c.fillStyle = ROCK2(p); c.beginPath(); c.ellipse(x + w * 0.2, y, w * 0.45, h * 0.7, 0, 0, TAU); c.fill();
  if (lit(p)) { c.strokeStyle = "rgba(30,22,14,0.5)"; c.lineWidth = 1.4; c.beginPath(); for (let i = 0; i < 6; i++) { let cx = x + (hash(seed + i * 2.1) - 0.5) * w * 0.8, cy = y - h * 0.8 * hash(seed + i * 3.7); c.moveTo(cx, cy); for (let j = 0; j < 4; j++) { cx += (hash(seed + i + j * 5.1) - 0.5) * w * 0.12; cy += h * 0.12; c.lineTo(cx, cy); } } c.stroke(); }
  c.fillStyle = MOSS(p); c.beginPath(); for (let i = 0; i <= n; i++) { const [qx, qy] = pts[i], mq = Math.sin((i / n) * Math.PI); c.lineTo(qx, qy + h * moss * 0.35 * mq * (0.7 + 0.3 * hash(seed + i * 4.4))); } for (let i = n; i >= 0; i--) { const [qx, qy] = pts[i]; c.lineTo(qx, qy - 6); } c.closePath(); c.fill();
  c.restore();
  if (lit(p)) { c.strokeStyle = p.ink; c.lineWidth = 1.6; c.beginPath(); pts.forEach(([qx, qy], i) => (i ? c.lineTo(qx, qy) : c.moveTo(qx, qy))); c.stroke(); }
}
export function mushrooms(c: C2, p: Pal, x: number, y: number, s: number, n: number, seed: number) {
  for (let i = 0; i < n; i++) {
    const mx = x + (hash(seed + i) - 0.5) * s * 2.2, hh = s * (0.5 + 0.6 * hash(seed + i * 2.2)), r = s * (0.22 + 0.2 * hash(seed + i * 3.1)), lean = (hash(seed + i * 4) - 0.5) * 0.3;
    c.strokeStyle = pc(p, "#e8dcc0", "#1a2440"); c.lineWidth = Math.max(1.2, s * 0.07); c.beginPath(); c.moveTo(mx, y); c.lineTo(mx + lean * hh, y - hh); c.stroke();
    c.fillStyle = pc(p, "#d8b888", "#1c2640"); c.beginPath(); c.ellipse(mx + lean * hh, y - hh, r, r * 0.45, lean, Math.PI, TAU); c.fill();
    if (lit(p)) { c.strokeStyle = "rgba(60,40,20,0.6)"; c.lineWidth = 0.8; c.beginPath(); c.ellipse(mx + lean * hh, y - hh, r, r * 0.45, lean, Math.PI, TAU); c.stroke(); }
  }
}
export function bracket(c: C2, p: Pal, x: number, y: number, w: number, n: number, dir = 1) {
  for (let i = 0; i < n; i++) { const yy = y + i * w * 0.32, ww = w * (1 - 0.15 * i); c.fillStyle = pc(p, i % 2 ? "#c8a878" : "#b89868", "#121a2c"); c.beginPath(); c.ellipse(x + dir * ww * 0.35, yy, ww * 0.5, ww * 0.16, 0, dir > 0 ? -Math.PI / 2 : Math.PI / 2, dir > 0 ? Math.PI / 2 : Math.PI * 1.5); c.fill(); }
}
export function ginger(c: C2, p: Pal, x: number, y: number, h: number, seed: number, sway: number) {
  for (let i = 0; i < 5; i++) {
    const sx = x + (i - 2) * h * 0.06, lean = (i - 2) * 0.12 + sway * 0.03, tx = sx + lean * h, ty = y - h * (0.75 + 0.25 * hash(seed + i));
    c.strokeStyle = LEAFD(p, i); c.lineWidth = Math.max(1, h * 0.012); c.beginPath(); c.moveTo(sx, y); c.lineTo(tx, ty); c.stroke();
    for (let j = 1; j < 7; j++) { const q = j / 7; leafV(c, p, lerp(sx, tx, q), lerp(y, ty, q), h * 0.28 * (1 - q * 0.4), (j % 2 ? -0.25 : Math.PI + 0.25) + lean + sway * 0.04, 0.16, LEAF(p, j)); }
  }
}
export function pandan(c: C2, p: Pal, x: number, y: number, h: number, seed: number, sway: number) {
  c.fillStyle = LEAFD(p, seed);
  for (let i = 0; i < 11; i++) { const a = -Math.PI / 2 + (i - 5) * 0.2 + sway * 0.03, L = h * (0.7 + 0.3 * hash(seed + i)), mx = x + Math.cos(a) * L * 0.5, my = y + Math.sin(a) * L * 0.5, ex = x + Math.cos(a) * L * 1.3, ey = y + Math.sin(a) * L * 0.6 + L * 0.15 * Math.abs(i - 5) / 5;
    c.beginPath(); c.moveTo(x - 4, y); c.quadraticCurveTo(mx - 3, my, ex, ey); c.quadraticCurveTo(mx + 3, my, x + 4, y); c.fill(); }
}
/** thick root along a polyline, tapering, glossy top */
export function rootP(c: C2, p: Pal, pts: P2[], w0: number, w1: number, seed = 1) {
  const n = pts.length, fill = pc(p, "#5a4630", "#060810");
  const side = (sd: number) => pts.map(([x, y], i) => { const w = lerp(w0, w1, i / (n - 1)) * (0.9 + 0.2 * hash(seed + i)); return [x, y + sd * w * 0.5] as P2; });
  const top = side(-1), bot = side(1).reverse(); c.fillStyle = fill; c.beginPath(); [...top, ...bot].forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill();
  if (lit(p)) { c.strokeStyle = p.ink; c.lineWidth = 1.2; c.stroke(); }
  c.strokeStyle = pc(p, "rgba(246,238,214,0.35)", "rgba(110,135,180,0.2)"); c.lineWidth = Math.max(1, w0 * 0.08); c.beginPath(); top.forEach(([x, y], i) => (i ? c.lineTo(x, y + w0 * 0.12) : c.moveTo(x, y + w0 * 0.12))); c.stroke();
}
export function crowns(c: C2, x0: number, x1: number, yAt: (x: number) => number, r: number, seed: number, fill: string) {
  c.fillStyle = fill; c.beginPath();
  for (let x = x0, i = 0; x < x1; x += r * (0.9 + 0.5 * hash(seed + i)), i++) { const rr = r * (0.7 + 0.6 * hash(seed + i * 2.3)), y = yAt(x); c.moveTo(x + rr, y); c.arc(x, y, rr, 0, TAU); }
  c.fill();
}
/** irregular crown of many leaf masses */
export function crown(k: C2, x: number, y: number, r: number, seed: number, col: string, n = 26) {
  k.fillStyle = col; for (let i = 0; i < n; i++) { const a = hash(seed + i * 1.3) * TAU, rr = r * Math.sqrt(hash(seed + i * 2.7)), s = r * (0.22 + 0.2 * hash(seed + i * 4.1));
    k.beginPath(); k.ellipse(x + Math.cos(a) * rr * 1.3, y + Math.sin(a) * rr * 0.7, s, s * 0.55, hash(seed + i * 5.9) * 3, 0, TAU); k.fill(); }
}
/** back forest: layered trunk rows with fog between */
export function forestRows(k: C2, p: Pal, x0: number, x1: number, yb: number, ytop: number, seed: number, rows = 3) {
  for (let r = 0; r < rows; r++) {
    const far = rows - 1 - r, n = 9 + far * 6, wv = 26 + r * 28, col = lit(p) ? `rgb(${130 - r * 22},${134 - r * 20},${104 - r * 18})` : `rgb(${10 + far * 5},${16 + far * 7},${30 + far * 10})`;
    for (let i = 0; i < n; i++) { const x = x0 + ((i + hash(seed + r * 31 + i)) / n) * (x1 - x0); trunk(k, p, x, yb - far * 30, wv * (0.6 + 0.8 * hash(seed + i * 1.7 + r)), ytop, seed + i * 7 + r * 101, col, r === rows - 1 ? 0.3 : 0, false); }
    for (let i = 0; i < 5 + r * 2; i++) { const x = x0 + hash(seed + i * 4.3 + r * 9) * (x1 - x0); hangVine(k, p, x, ytop + 80, 260 + 380 * hash(seed + i * 2.7 + r), 0, col, seed + i + r * 13, r > 0); }
    const fogc = lit(p) ? "214,210,190" : "60,76,104", g = k.createLinearGradient(0, ytop, 0, yb); g.addColorStop(0, `rgba(${fogc},0.08)`); g.addColorStop(1, `rgba(${fogc},${r < rows - 1 ? 0.42 : 0.1})`); k.fillStyle = g; k.fillRect(x0, ytop, x1 - x0, yb - ytop + 40);
  }
}

// ------------------------------------------------------------------ story props
/** red-white flagging tape (trail marker) tied at (x, y): knot + two fluttering striped tails. s = scale (1 = 70 px long), wind 0..1.5 */
export function ribbonRW(c: C2, p: Pal, x: number, y: number, s: number, t: number, seed: number, wind = 1, still = 0) {
  const w = 5 * s;
  for (let k = 0; k < 2; k++) {
    const len = 70 * s * (k ? 0.78 : 1), n = 12, wv = (q: number) => (1 - still) * wind * (5 + 9 * q) * s * Math.sin(t * 2.1 + q * 4 + seed + k * 1.3) + wind * q * 14 * s * (k ? 1 : 0.55) * (1 - still * 0.7);
    const pts: P2[] = []; for (let i = 0; i <= n; i++) { const q = i / n; pts.push([x + wv(q), y + q * len]); }
    const quad = (i: number, col: string) => { const a = pts[i], b = pts[i + 1]; c.fillStyle = col; c.beginPath(); c.moveTo(a[0] - w * 0.5, a[1]); c.lineTo(b[0] - w * 0.5, b[1]); c.lineTo(b[0] + w * 0.5 + 0.3 * s, b[1]); c.lineTo(a[0] + w * 0.5, a[1]); c.closePath(); c.fill(); };
    for (let i = 0; i < n; i++) quad(i, Math.floor(i / 2) % 2 ? RIB_W(p) : RIB_R(p));
    if (lit(p)) { c.strokeStyle = "rgba(60,20,16,0.45)"; c.lineWidth = 0.8; c.beginPath(); pts.forEach(([qx, qy], i) => (i ? c.lineTo(qx - w * 0.5, qy) : c.moveTo(qx - w * 0.5, qy))); c.stroke(); }
  }
  c.fillStyle = RIB_R(p); c.beginPath(); c.ellipse(x, y, 5.5 * s, 4 * s, 0, 0, TAU); c.fill();
  if (lit(p)) { c.strokeStyle = "rgba(60,20,20,0.5)"; c.lineWidth = 0.8; c.stroke(); }
}
/** a ribbon tied round a trunk/sapling of half-width rw at (x, y): wrap band + the hanging tails */
export function ribbonOnTrunk(c: C2, p: Pal, x: number, y: number, rw: number, s: number, t: number, seed: number, wind = 1) {
  c.fillStyle = RIB_R(p); c.beginPath(); c.moveTo(x - rw, y - 3 * s); c.quadraticCurveTo(x, y + 4 * s, x + rw, y - 3 * s); c.lineTo(x + rw, y + 4 * s); c.quadraticCurveTo(x, y + 11 * s, x - rw, y + 4 * s); c.closePath(); c.fill();
  c.fillStyle = RIB_W(p); c.beginPath(); c.moveTo(x - rw * 0.2, y - 0.5 * s); c.lineTo(x + rw * 0.25, y + 0.5 * s); c.lineTo(x + rw * 0.25, y + 5 * s); c.lineTo(x - rw * 0.2, y + 4.5 * s); c.closePath(); c.fill();
  ribbonRW(c, p, x + rw * 0.7, y + 2 * s, s, t, seed, wind);
}
/** concrete border survey pillar (3/4 view): (x, y) = ground at the front-bottom centre, s = scale (1 = 240 px tall). Plain "SEMPADAN". */
export function borderStone(k: C2, p: Pal, x: number, y: number, s: number) {
  const w = 92 * s, d = 44 * s, h = 190 * s, cap = 50 * s, L = x - w / 2, R = x + w / 2;
  k.fillStyle = shade(p, 0.45); k.beginPath(); k.ellipse(x + d * 0.4, y + 4 * s, w * 0.9, 14 * s, 0, 0, TAU); k.fill();
  // side face (right, receding up-right), front face, pyramid cap
  k.fillStyle = CONC2(p); k.beginPath(); k.moveTo(R, y); k.lineTo(R + d, y - d * 0.5); k.lineTo(R + d, y - h - d * 0.5); k.lineTo(R, y - h); k.closePath(); k.fill();
  k.fillStyle = CONC(p); k.fillRect(L, y - h, w, h);
  k.fillStyle = CONC2(p); k.beginPath(); k.moveTo(L, y - h); k.lineTo(R, y - h); k.lineTo(x + d * 0.5, y - h - cap); k.closePath(); k.fill();
  k.fillStyle = pc(p, "#9c9684", "#10172a"); k.beginPath(); k.moveTo(R, y - h); k.lineTo(R + d, y - h - d * 0.5); k.lineTo(x + d * 0.5, y - h - cap); k.closePath(); k.fill();
  k.fillStyle = pc(p, "#8a7a5a", "#18202e"); k.beginPath(); k.arc(x + d * 0.5, y - h - cap - 3 * s, 6 * s, 0, TAU); k.fill(); // brass survey mark on top
  // plinth step
  k.fillStyle = CONC2(p); k.fillRect(L - 8 * s, y - 16 * s, w + 16 * s, 16 * s); k.beginPath(); k.moveTo(R + 8 * s, y); k.lineTo(R + d + 8 * s, y - d * 0.5); k.lineTo(R + d + 8 * s, y - d * 0.5 - 16 * s); k.lineTo(R + 8 * s, y - 16 * s); k.closePath(); k.fill();
  if (lit(p)) {
    k.strokeStyle = p.ink; k.lineWidth = 2 * s; k.strokeRect(L, y - h, w, h); k.beginPath(); k.moveTo(R, y - h); k.lineTo(R + d, y - h - d * 0.5); k.lineTo(R + d, y - d * 0.5); k.moveTo(L, y - h); k.lineTo(x + d * 0.5, y - h - cap); k.lineTo(R + d, y - h - d * 0.5); k.moveTo(x + d * 0.5, y - h - cap); k.lineTo(R, y - h); k.stroke();
    k.strokeStyle = "rgba(26,16,10,0.35)"; k.lineWidth = 1; k.beginPath(); for (let i = 0; i < 14; i++) { const yy = y - h + 8 * s + i * 13 * s; k.moveTo(R + 2, yy - 1); k.lineTo(R + d - 2, yy - d * 0.5 - 1); } k.stroke(); // side hatch
    k.fillStyle = "rgba(90,80,60,0.25)"; for (let i = 0; i < 9; i++) k.fillRect(L + hash(i * 3.1) * w * 0.8, y - h + 20 * s + hash(i * 2.3) * h * 0.4, 3 * s, (20 + 50 * hash(i)) * s); // rain streaks
    txt(k, "SEMPADAN", x, y - h * 0.62, 13 * s, "rgba(40,30,20,0.75)", 800, "center", 1);
    k.strokeStyle = "rgba(40,30,20,0.55)"; k.lineWidth = 1.5 * s; k.beginPath(); k.moveTo(L + 12 * s, y - h * 0.52); k.lineTo(R - 12 * s, y - h * 0.52); k.stroke();
  }
  k.fillStyle = MOSS(p); k.beginPath(); k.moveTo(L - 8 * s, y - 16 * s); for (let i = 0; i <= 10; i++) k.lineTo(L - 8 * s + i * (w + 16 * s) / 10, y - 16 * s - (8 + 18 * hash(i * 1.7)) * s); k.lineTo(R + 8 * s, y); k.lineTo(L - 8 * s, y); k.closePath(); k.fill(); // moss creeping up
  for (let i = 0; i < 6; i++) { k.fillStyle = MOSS(p); k.beginPath(); k.ellipse(L + hash(i * 5.7) * w, y - h + hash(i * 1.9) * h * 0.8, (4 + 6 * hash(i)) * s, (3 + 3 * hash(i * 2)) * s, 0, 0, TAU); k.fill(); }
}
/** the wristwatch lying in the litter (seen from above at a slight angle). (x, y) centre, r = case radius px.
 *  o.hours = extra time added (spin), o.stuck = 0..1 (second hand trembles at one second instead of ticking), o.date = date window. */
export type WatchO = { t: number; hours?: number; stuck?: number; date?: number; rot?: number; glint?: number };
const WATCH_T0 = 12 * 3600 + 3 * 60 + 41; // the time on the watch at hook t = 0 (12:03:41, noon-ish: when he went missing)
export function watch(c: C2, p: Pal, x: number, y: number, r: number, o: WatchO) {
  const t = o.t, sy = 0.8, rot = o.rot ?? -0.18;
  c.save(); c.translate(x, y); c.rotate(rot);
  const strapC = pc(p, "#3a3a28", "#05080f"), caseC = pc(p, "#2a2824", "#0a0f1a"), ink = INK(p, 1);
  // strap: two bands lying in the leaves (top band curls away, bottom band runs down-left), keeper loops, holes, buckle
  c.fillStyle = strapC;
  c.beginPath(); c.moveTo(-r * 0.5, -r * 0.7); c.quadraticCurveTo(-r * 0.55, -r * 1.9, -r * 0.1, -r * 2.6); c.lineTo(r * 0.5, -r * 2.5); c.quadraticCurveTo(r * 0.55, -r * 1.7, r * 0.5, -r * 0.7); c.closePath(); c.fill();
  c.beginPath(); c.moveTo(-r * 0.5, r * 0.7); c.quadraticCurveTo(-r * 0.6, r * 1.8, -r * 1.1, r * 2.5); c.lineTo(-r * 0.5, r * 2.8); c.quadraticCurveTo(r * 0.1, r * 2.0, r * 0.5, r * 0.7); c.closePath(); c.fill();
  c.strokeStyle = cvl(p, 0.7); c.lineWidth = Math.max(1, r * 0.025);
  c.beginPath(); for (let i = 0; i < 5; i++) { const yy = -r * (1.2 + i * 0.26); c.moveTo(-r * 0.05 + i * r * 0.03, yy); c.arc(i * r * 0.03, yy, r * 0.05, 0, TAU); } c.stroke(); // holes
  c.beginPath(); c.moveTo(-r * 0.44, -r * 0.8); c.quadraticCurveTo(-r * 0.4, -r * 1.8, -r * 0.05, -r * 2.45); c.moveTo(r * 0.44, -r * 0.8); c.quadraticCurveTo(r * 0.45, -r * 1.6, r * 0.42, -r * 2.4); c.stroke(); // stitching
  c.strokeStyle = pc(p, "#8a8678", "#1c2438"); c.lineWidth = r * 0.07; c.beginPath(); c.moveTo(-r * 0.6, r * 1.15); c.quadraticCurveTo(-r * 0.1, r * 1.0, r * 0.32, r * 1.05); c.stroke(); // buckle frame
  c.lineWidth = r * 0.05; c.beginPath(); c.moveTo(-r * 0.15, r * 1.05); c.lineTo(-r * 0.2, r * 0.85); c.stroke(); // tongue
  c.fillStyle = strapC; c.fillRect(-r * 0.62, r * 1.4, r * 1.0, r * 0.14); // keeper
  // case (squashed for the viewing angle) + lugs + crown + rotating bezel
  c.scale(1, sy);
  c.fillStyle = caseC; for (const sx of [-1, 1]) for (const syy of [-1, 1]) c.fillRect(sx * r * 0.55 - r * 0.12, syy * r * 0.95 - r * 0.15, r * 0.24, r * 0.3);
  c.beginPath(); c.arc(0, 0, r * 1.08, 0, TAU); c.fill();
  c.fillRect(r * 1.02, -r * 0.14, r * 0.2, r * 0.28); // crown
  c.strokeStyle = cvl(p, 0.8); c.lineWidth = Math.max(1, r * 0.02); c.beginPath(); for (let i = 0; i < 5; i++) { c.moveTo(r * 1.06 + i * r * 0.035, -r * 0.13); c.lineTo(r * 1.06 + i * r * 0.035, r * 0.13); } c.stroke();
  c.fillStyle = pc(p, "#1a1814", "#06090f"); c.beginPath(); c.arc(0, 0, r * 1.0, 0, TAU); c.fill();
  c.strokeStyle = pc(p, "#d8d0b8", "#3a4a6a"); c.lineWidth = Math.max(1, r * 0.02); c.beginPath();
  for (let i = 0; i < 60; i++) { const a = (i / 60) * TAU, r0 = i % 5 ? r * 0.94 : r * 0.88; c.moveTo(Math.sin(a) * r0, -Math.cos(a) * r0); c.lineTo(Math.sin(a) * r * 0.98, -Math.cos(a) * r * 0.98); } c.stroke();
  c.fillStyle = pc(p, "#e8e0c8", "#4a5a7a"); c.beginPath(); c.moveTo(0, -r * 0.99); c.lineTo(r * 0.05, -r * 0.9); c.lineTo(-r * 0.05, -r * 0.9); c.fill(); // bezel pip
  // dial
  const dial = pc(p, "#22261e", "#070b14"); c.fillStyle = dial; c.beginPath(); c.arc(0, 0, r * 0.84, 0, TAU); c.fill();
  c.strokeStyle = pc(p, "rgba(230,226,206,0.85)", "rgba(120,140,180,0.55)"); c.lineWidth = Math.max(1, r * 0.012); c.beginPath();
  for (let i = 0; i < 60; i++) { const a = (i / 60) * TAU; c.moveTo(Math.sin(a) * r * 0.8, -Math.cos(a) * r * 0.8); c.lineTo(Math.sin(a) * r * 0.76, -Math.cos(a) * r * 0.76); } c.stroke();
  for (let i = 0; i < 12; i++) { // hour markers with lume
    const a = (i / 12) * TAU; if (i === 3) continue; c.save(); c.rotate(a); c.fillStyle = pc(p, "#f0ead2", "#5a6a8a");
    if (i % 3 === 0) c.fillRect(-r * 0.045, -r * 0.74, r * 0.09, r * 0.2); else { c.beginPath(); c.arc(0, -r * 0.66, r * 0.05, 0, TAU); c.fill(); }
    c.restore();
    if (DK(p)) glowDot(c, Math.sin(a) * r * 0.66, -Math.cos(a) * r * 0.66, r * 0.12, 0.35, "190,255,200");
  }
  // date window at 3
  const dt = o.date ?? 18; c.fillStyle = pc(p, "#f2ecda", "#3a4868"); c.fillRect(r * 0.5, -r * 0.1, r * 0.24, r * 0.2);
  c.save(); c.translate(r * 0.62, 0); c.scale(1, 1 / sy * 0.8); txt(c, String(dt), 0, 0, r * 0.15, pc(p, "#1a1410", "#0a0f1a"), 800); c.restore();
  if (lit(p)) { c.strokeStyle = p.ink; c.lineWidth = 1; c.strokeRect(r * 0.5, -r * 0.1, r * 0.24, r * 0.2); }
  // hands: hour, minute, second (ticks: one eased step per second, with a small overshoot), or stuck (trembles on one second)
  const extra = (o.hours ?? 0) * 3600, T = WATCH_T0 + t + extra;
  const hA = ((T / 3600) % 12) / 12 * TAU, mA = ((T / 60) % 60) / 60 * TAU;
  const st = o.stuck ?? 0, sec = Math.floor(WATCH_T0 + t), fr = (WATCH_T0 + t) - sec;
  const tick = fr < 0.14 ? settle(fr, 0, 0.14, 0, 1, 0.25) : 1;
  const sMove = (sec - 1 + tick) / 60 * TAU + (o.hours ?? 0) * TAU * 60;
  const sStuck = (41 / 60) * TAU + 0.035 * Math.pow(pos(Math.sin(t * TAU)), 8) - 0.012 * Math.sin(t * 9) * Math.pow(pos(Math.sin(t * TAU)), 4);
  const sA = lerp(sMove, sStuck, st);
  const hand = (a: number, len: number, w: number, tail: number, col: string, lume: boolean) => {
    c.save(); c.rotate(a); c.fillStyle = col; c.beginPath(); c.moveTo(-w, tail); c.lineTo(-w * 0.8, -len * 0.85); c.lineTo(0, -len); c.lineTo(w * 0.8, -len * 0.85); c.lineTo(w, tail); c.closePath(); c.fill();
    if (lume) { c.fillStyle = pc(p, "#f4eed8", "#6a7a9a"); c.fillRect(-w * 0.45, -len * 0.82, w * 0.9, len * 0.55); if (DK(p)) glowDot(c, 0, -len * 0.55, len * 0.4, 0.3, "190,255,200"); }
    c.restore();
  };
  hand(hA, r * 0.46, r * 0.06, r * 0.1, pc(p, "#d8d2bc", "#46567a"), true);
  hand(mA, r * 0.7, r * 0.045, r * 0.12, pc(p, "#d8d2bc", "#46567a"), true);
  c.save(); c.rotate(sA); c.strokeStyle = pc(p, "#c42a24", "#5a2a3a"); c.lineWidth = Math.max(1, r * 0.018); c.beginPath(); c.moveTo(0, r * 0.2); c.lineTo(0, -r * 0.78); c.stroke();
  c.fillStyle = pc(p, "#c42a24", "#5a2a3a"); c.beginPath(); c.arc(0, r * 0.16, r * 0.04, 0, TAU); c.fill(); c.beginPath(); c.arc(0, -r * 0.62, r * 0.03, 0, TAU); c.fill(); c.restore();
  c.fillStyle = pc(p, "#8a8678", "#2a3450"); c.beginPath(); c.arc(0, 0, r * 0.04, 0, TAU); c.fill();
  // crystal: soft reflection arc + a scratch, glint that slides slowly
  const gl = o.glint ?? 1;
  c.strokeStyle = pc(p, `rgba(255,252,240,${0.35 * gl})`, `rgba(160,180,220,${0.22 * gl})`); c.lineWidth = r * 0.06; c.beginPath(); c.arc(0, 0, r * 0.7, -2.6 + 0.1 * Math.sin(t * 0.4), -1.7 + 0.1 * Math.sin(t * 0.4)); c.stroke();
  c.strokeStyle = pc(p, "rgba(255,250,236,0.4)", "rgba(140,160,200,0.25)"); c.lineWidth = 1; c.beginPath(); c.moveTo(-r * 0.3, r * 0.4); c.lineTo(r * 0.12, r * 0.22); c.stroke();
  if (lit(p)) { c.strokeStyle = p.ink; c.lineWidth = Math.max(1.2, r * 0.03); c.beginPath(); c.arc(0, 0, r * 1.08, 0, TAU); c.stroke(); }
  c.restore();
}
/** generic assault rifle (no markings): (x, y) = butt, ang = direction to the muzzle, L = length px, flip = mirror the underside */
export function rifle(c: C2, p: Pal, x: number, y: number, L: number, ang: number, flip = 1) {
  c.save(); c.translate(x, y); c.rotate(ang); c.scale(1, flip);
  const f = pc(p, "#1c1a16", "#03050a"), q = (pts: number[][]) => { c.beginPath(); pts.forEach(([a, b], i) => (i ? c.lineTo(a * L, b * L) : c.moveTo(a * L, b * L))); c.closePath(); c.fill(); };
  c.fillStyle = f;
  q([[0, -0.04], [0.06, -0.034], [0.22, -0.03], [0.22, 0.028], [0.06, 0.05], [0, 0.058]]); // stock
  q([[0.2, -0.036], [0.56, -0.034], [0.56, 0.026], [0.2, 0.03]]); // receiver
  q([[0.27, -0.036], [0.27, -0.058], [0.48, -0.058], [0.48, -0.036]]); // top rail
  q([[0.3, 0.02], [0.36, 0.02], [0.34, 0.13], [0.28, 0.122]]); // pistol grip
  q([[0.4, 0.024], [0.47, 0.024], [0.49, 0.16], [0.43, 0.172]]); // magazine (curved)
  q([[0.56, -0.032], [0.79, -0.028], [0.79, 0.024], [0.56, 0.026]]); // handguard
  q([[0.79, -0.011], [1.0, -0.01], [1.0, 0.007], [0.79, 0.008]]); // barrel
  q([[0.75, -0.028], [0.765, -0.07], [0.78, -0.028]]); // front sight post
  q([[0.95, -0.016], [1.0, -0.016], [1.0, 0.013], [0.95, 0.013]]); // muzzle device
  c.strokeStyle = cvl(p, 0.9); c.lineWidth = Math.max(1, L * 0.007); c.lineCap = "round"; c.beginPath();
  c.moveTo(0.22 * L, -0.03 * L); c.lineTo(0.22 * L, 0.028 * L); c.moveTo(0.56 * L, -0.03 * L); c.lineTo(0.56 * L, 0.022 * L);
  for (let i = 0; i < 6; i++) { const xx = (0.59 + i * 0.033) * L; c.moveTo(xx, -0.016 * L); c.lineTo(xx + 0.016 * L, -0.016 * L); } // vent slots
  c.moveTo(0.36 * L, 0.03 * L); c.quadraticCurveTo(0.38 * L, 0.085 * L, 0.42 * L, 0.03 * L); // trigger guard
  c.moveTo(0.03 * L, -0.03 * L); c.lineTo(0.2 * L, -0.024 * L); c.moveTo(0.42 * L, 0.06 * L); c.lineTo(0.465 * L, 0.055 * L); c.stroke();
  c.restore();
}
/** soldier's tinted uniform: the figure is drawn into a scratch canvas with the same transform, then a camouflage tint is laid
 *  "source-atop" (only on the figure), pinned to the figure's ground point so the pattern rides with him. Generic, no insignia. */
let SCR: HTMLCanvasElement | null = null;
export type Camo = "mal" | "bru" | "civ";
const CAMO = {
  mal: { lb: "rgba(84,92,50,0.52)", lc: ["rgba(40,50,26,0.42)", "rgba(80,64,40,0.38)", "rgba(24,28,18,0.48)"], db: "rgba(26,38,26,0.4)", dc: ["rgba(10,18,12,0.45)", "rgba(30,34,26,0.3)", "rgba(6,10,8,0.45)"] },
  bru: { lb: "rgba(96,98,92,0.5)", lc: ["rgba(56,62,60,0.4)", "rgba(96,90,76,0.36)", "rgba(34,38,42,0.45)"], db: "rgba(28,32,44,0.4)", dc: ["rgba(14,16,24,0.45)", "rgba(36,40,48,0.3)", "rgba(8,10,14,0.45)"] },
  civ: { lb: "rgba(128,116,92,0.46)", lc: [], db: "rgba(30,36,50,0.35)", dc: [] },
};
export function tinted(c: C2, p: Pal, kind: Camo, x: number, y: number, Hh: number, seed: number, fn: (k: C2) => void) {
  if (!SCR) { SCR = document.createElement("canvas"); SCR.width = W; SCR.height = H; }
  const k = SCR.getContext("2d")!, m = c.getTransform();
  k.setTransform(1, 0, 0, 1, 0, 0); k.globalCompositeOperation = "source-over"; k.globalAlpha = 1; k.filter = "none"; k.clearRect(0, 0, W, H);
  k.setTransform(m); k.lineCap = "round"; k.lineJoin = "round"; fn(k);
  const cm = CAMO[kind], L = lit(p); k.globalCompositeOperation = "source-atop";
  k.fillStyle = L ? cm.lb : cm.db; k.fillRect(x - Hh, y - Hh * 1.3, Hh * 2, Hh * 1.5);
  const cols = L ? cm.lc : cm.dc;
  if (cols.length) for (let i = 0; i < 90; i++) { // small irregular multi-lobe blotches
    const bx = x + (hash(seed * 3.1 + i * 1.7) - 0.5) * Hh * 0.7, by = y - hash(seed * 1.3 + i * 2.9) * Hh * 1.05, rr = Hh * (0.007 + 0.012 * hash(i * 4.3 + seed));
    k.fillStyle = cols[i % 3]; k.beginPath();
    for (let j = 0; j < 3; j++) { const a = hash(i * 9.1 + j + seed) * TAU, ex = bx + Math.cos(a) * rr * 1.1, ey = by + Math.sin(a) * rr * 0.8; k.moveTo(ex + rr, ey); k.ellipse(ex, ey, rr * (1.1 + 0.6 * hash(i + j * 3)), rr * 0.7, a, 0, TAU); }
    k.fill();
  }
  k.globalCompositeOperation = "source-over";
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(SCR, 0, 0); c.restore();
}
/** big military rucksack behind the back (+ bedroll), drawn in the figure's local frame from its joints */
function rucksack(c: C2, p: Pal, J: Joints, Hh: number, fill: string) {
  const L = J.local, u = Hh, sh = L.sh as P2, hp = L.hip as P2, vx = sh[0] - hp[0], vy = sh[1] - hp[1], vl = Math.hypot(vx, vy) || 1, v: P2 = [vx / vl, vy / vl], n: P2 = [-v[1], v[0]];
  const P = (a: P2, kv: number, kn: number): P2 => [a[0] + v[0] * kv * u + n[0] * kn * u, a[1] + v[1] * kv * u + n[1] * kn * u];
  // n points "forward" when v points up (facing +x): n = (-vy, vx) = (+, ...) -> back = -n
  const pts: P2[] = [P(sh, 0.05, -0.04), P(sh, 0.05, -0.13), P(sh, 0.0, -0.155), P(hp, 0.07, -0.16), P(hp, 0.0, -0.13), P(hp, 0.0, -0.06)];
  c.save(); c.translate(J.x, J.y); c.scale(J.d, 1); c.fillStyle = fill;
  c.beginPath(); pts.forEach((q, i) => (i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]))); c.closePath(); c.fill();
  const br = P(sh, 0.085, -0.1); c.beginPath(); c.arc(br[0], br[1], 0.036 * u, 0, TAU); c.fill(); // bedroll (seen end-on)
  c.strokeStyle = cvl(p, 0.8); c.lineWidth = Math.max(1, 0.004 * u); c.beginPath();
  for (let i = 0; i < 3; i++) { const a = P(sh, -0.02 - i * 0.075, -0.165), b = P(sh, -0.02 - i * 0.075, -0.05); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); } // compression straps
  const pk = P(hp, 0.1, -0.19), pk2 = P(hp, 0.02, -0.19); c.moveTo(pk[0], pk[1]); c.lineTo(pk2[0], pk2[1]); // side pocket
  c.moveTo(br[0] + 0.024 * u, br[1]); c.arc(br[0], br[1], 0.024 * u, 0, TAU); c.moveTo(br[0] + 0.01 * u, br[1]); c.arc(br[0], br[1], 0.01 * u, 0, TAU); c.stroke();
  c.restore();
}
export type SoldierO = { t: number; seed: number; kind?: Camo; rifle?: boolean; back?: boolean; pack?: boolean; act?: "stand" | "torch" | "radio" | "rope" | "point" | "help"; bob?: number };
/** a soldier: rig v4 rescuer body (helmet, webbing, chest radio) in a camouflage tint, rifle at the patrol low-ready (both hands on it)
 *  unless rifle:false or the pose sets its own hands, rucksack on the back. Returns the joints. */
export function soldier(c: C2, p: Pal, x: number, y: number, Hh: number, pose0: SidePose, o: SoldierO): Joints {
  const d = pose0.dir ?? 1, pose: SidePose = { idle: { t: o.t, seed: o.seed, amount: 0.6 }, ...pose0 }, kind = o.kind ?? "mal";
  const useRifle = o.rifle !== false && !o.back && !pose0.reachB && !pose0.reachF, bob = o.bob ?? 0;
  if (o.back) rifle(c, p, x - d * 0.1 * Hh, y - 0.44 * Hh + bob, 0.37 * Hh, d > 0 ? -Math.PI / 2 - 0.22 : -Math.PI / 2 + 0.22, d > 0 ? -1 : 1); // slung on the back, behind the pack
  const ang = 0.5, L = 0.37 * Hh, b0: P2 = [x - d * 0.02 * Hh, y - 0.69 * Hh + bob], dirv: P2 = [d * Math.cos(ang), Math.sin(ang)], nrm: P2 = [-dirv[1] * d, dirv[0] * d];
  const at = (k: number, below: number): P2 => [b0[0] + dirv[0] * k * L + nrm[0] * below * L * d, b0[1] + dirv[1] * k * L + nrm[1] * below * L * d];
  if (useRifle) Object.assign(pose, { reachB: at(0.33, 0.1), gripB: "fist", reachF: at(0.66, 0.035), gripF: "fist" });
  let J: Joints | null = null;
  tinted(c, p, kind, x, y, Hh, o.seed, (k) => {
    if (o.pack !== false) { const J0 = sideJoints(x, y, Hh, pose, { age: "adult", hairStyle: "helmet" }); rucksack(k, p, J0, Hh, p.fig); }
    J = penyelamat(k, p, x, y, Hh, p.fig, pose, { t: o.t, seed: o.seed, act: o.act ?? "stand" });
  });
  if (o.back) { c.strokeStyle = pc(p, "#2a2a1e", "#04060c"); c.lineWidth = Math.max(1.5, 0.008 * Hh); c.beginPath(); c.moveTo(x + d * 0.05 * Hh, y - 0.8 * Hh + bob); c.quadraticCurveTo(x + d * 0.04 * Hh, y - 0.62 * Hh + bob, x - d * 0.07 * Hh, y - 0.5 * Hh + bob); c.stroke(); } // sling across the chest
  if (useRifle) {
    rifle(c, p, b0[0], b0[1], L, d > 0 ? ang : Math.PI - ang, d > 0 ? 1 : -1);
    const sw = at(0.05, -0.02), fw = at(0.7, 0.02); c.strokeStyle = pc(p, "#2a2a1e", "#04060c"); c.lineWidth = Math.max(1.2, 0.006 * Hh); c.beginPath(); c.moveTo(sw[0], sw[1]); c.quadraticCurveTo((sw[0] + fw[0]) / 2, Math.max(sw[1], fw[1]) + 0.09 * Hh, fw[0], fw[1]); c.stroke(); // sling
  }
  return J!;
}
/** JUPEM surveyor (civilian field clothes via kawan): carry = tripod over the shoulder | case (instrument case in hand) | none */
export function surveyor(c: C2, p: Pal, x: number, y: number, Hh: number, pose0: SidePose, o: { t: number; seed: number; carry?: "tripod" | "case" | "none" }): Joints {
  const d = pose0.dir ?? 1, carry = o.carry ?? "none", pose: SidePose = { idle: { t: o.t, seed: o.seed, amount: 0.6 }, ...pose0 };
  const hand: P2 = [x + d * 0.07 * Hh, y - 0.79 * Hh], cs: P2 = [x + d * 0.05 * Hh, y - 0.46 * Hh];
  if (carry === "tripod" && !pose0.reachB) Object.assign(pose, { reachB: hand, gripB: "fist" });
  if (carry === "case" && !pose0.reachF) Object.assign(pose, { reachF: cs, gripF: "rope" });
  if (carry === "case") { const w = 0.15 * Hh, h = 0.11 * Hh; c.fillStyle = pc(p, "#c8a040", "#1a1a24"); c.fillRect(cs[0] - w / 2, cs[1] + 0.012 * Hh, w, h); c.strokeStyle = INK(p, 1); c.lineWidth = 1.5; c.strokeRect(cs[0] - w / 2, cs[1] + 0.012 * Hh, w, h); c.beginPath(); c.moveTo(cs[0] - w / 2, cs[1] + 0.04 * Hh); c.lineTo(cs[0] + w / 2, cs[1] + 0.04 * Hh); c.stroke(); }
  let J: Joints | null = null;
  tinted(c, p, "civ", x, y, Hh, o.seed, (k) => { J = kawan(k, p, x, y, Hh, p.fig, pose, { t: o.t, seed: o.seed, act: "stand" }); });
  if (carry === "tripod") { // collapsed tripod over the near shoulder: head forward-up, three legs going back-down
    const head: P2 = [hand[0] + d * 0.07 * Hh, hand[1] - 0.035 * Hh];
    c.lineCap = "round";
    for (let i = 0; i < 3; i++) { const e: P2 = [hand[0] - d * (0.36 - i * 0.025) * Hh, hand[1] + (0.07 + i * 0.022) * Hh]; c.strokeStyle = pc(p, "#4a4434", "#070b14"); c.lineWidth = Math.max(2, 0.013 * Hh); c.beginPath(); c.moveTo(head[0], head[1] + i * 3); c.lineTo(e[0], e[1]); c.stroke(); c.strokeStyle = cvl(p, 0.7); c.lineWidth = 1; c.beginPath(); c.moveTo(head[0], head[1] + i * 3 - 1.5); c.lineTo(e[0], e[1] - 1.5); c.stroke(); }
    c.strokeStyle = pc(p, "#2a2a24", "#04060c"); c.lineWidth = Math.max(2, 0.02 * Hh); c.beginPath(); c.moveTo(head[0] - d * 0.02 * Hh, head[1]); c.lineTo(head[0] + d * 0.03 * Hh, head[1] - 0.01 * Hh); c.stroke(); // head plate
    c.strokeStyle = INK(p, 1); c.lineWidth = 1.2; c.beginPath(); for (let i = 1; i < 4; i++) { const q: P2 = [lerp(head[0], hand[0] - d * 0.36 * Hh, i * 0.22), lerp(head[1], hand[1] + 0.1 * Hh, i * 0.22)]; c.moveTo(q[0] - 4, q[1] - 6); c.lineTo(q[0] + 4, q[1] + 6); } c.stroke(); // leg clamps
  }
  return J!;
}
/** theodolite on its tripod: (x, y) = ground between the feet, s = height px (instrument top) */
export function theodolite(c: C2, p: Pal, x: number, y: number, s: number, t: number) {
  const hd: P2 = [x, y - s * 0.78];
  c.strokeStyle = pc(p, "#c8b080", "#141c2c"); c.lineWidth = Math.max(2, s * 0.018); c.lineCap = "round"; c.beginPath();
  for (const [fx, fy] of [[-0.3, 0], [0.28, 0.02], [0.05, 0.05]] as P2[]) { c.moveTo(hd[0], hd[1]); c.lineTo(x + fx * s, y + fy * s); } c.stroke();
  c.strokeStyle = INK(p, 1); c.lineWidth = 1; c.beginPath(); for (const [fx, fy] of [[-0.3, 0], [0.28, 0.02]] as P2[]) { const q: P2 = [lerp(hd[0], x + fx * s, 0.55), lerp(hd[1], y + fy * s, 0.55)]; c.moveTo(q[0] - 4, q[1]); c.lineTo(q[0] + 4, q[1]); } c.stroke();
  c.fillStyle = pc(p, "#2a2a24", "#05080f"); c.fillRect(hd[0] - s * 0.09, hd[1] - s * 0.03, s * 0.18, s * 0.04); // head plate
  c.fillStyle = pc(p, "#e0d6b8", "#1c2438"); c.fillRect(hd[0] - s * 0.055, hd[1] - s * 0.2, s * 0.11, s * 0.17); // body (yellow-cream)
  c.fillStyle = pc(p, "#2a2a24", "#05080f"); c.fillRect(hd[0] - s * 0.07, hd[1] - s * 0.05, s * 0.14, s * 0.03);
  const ta = -0.05 + 0.03 * Math.sin(t * 0.3); c.save(); c.translate(hd[0], hd[1] - s * 0.15); c.rotate(ta); c.fillRect(-s * 0.1, -s * 0.025, s * 0.2, s * 0.05); c.restore(); // telescope
  c.fillStyle = pc(p, "#c8a040", "#1a1a24"); c.beginPath(); c.arc(hd[0] + s * 0.06, hd[1] - s * 0.12, s * 0.02, 0, TAU); c.fill(); // knob
  if (lit(p)) { c.strokeStyle = p.ink; c.lineWidth = 1.2; c.strokeRect(hd[0] - s * 0.055, hd[1] - s * 0.2, s * 0.11, s * 0.17); }
}

// ================================================================== THE FOREST FLOOR (hook, question, mystic close): the watch in the leaf litter
// at dusk, the border stone behind it, a red-white ribbon on a sapling, buttress trunk, mist.
export const WATCH = { x: 470, y: 1052, r: 96 };
export const STONE = { x: 770, y: 1012, s: 1.15 };
const SAPLING: P2 = [610, 1010];
function flFar(k: C2, p: Pal) {
  const g = k.createLinearGradient(0, -300, 0, 1100); g.addColorStop(0, pc(p, "#8a6a58", "#060a18")); g.addColorStop(0.45, pc(p, "#c8946a", "#140e22")); g.addColorStop(1, pc(p, "#8a7a5a", "#0a1020")); k.fillStyle = g; k.fillRect(-300, -300, 1700, 1400);
  forestRows(k, p, -300, 1400, 960, -300, 11, 3);
  crowns(k, -300, 1400, (x) => -120 + 60 * Math.sin(x * 0.01), 110, 5, pc(p, "#3e4430", "#04080f"));
}
function flMid(k: C2, p: Pal) {
  const gg = k.createLinearGradient(0, 940, 0, 1060); gg.addColorStop(0, pc(p, "rgba(122,100,72,0)", "rgba(6,9,16,0)")); gg.addColorStop(0.4, pc(p, "#7e684a", "#060910")); gg.addColorStop(1, pc(p, "#7a6448", "#060910")); k.fillStyle = gg; k.fillRect(-300, 940, 1700, 120);
  litter(k, p, -300, 1400, 975, 1058, 520, 33, 0.7);
  trunk(k, p, 130, 1000, 150, -400, 3, BARK(p, 1), 0.9);
  trunk(k, p, 1010, 990, 110, -400, 7, BARK(p, 2), 0.6);
  trunk(k, p, 380, 960, 46, -400, 9, BARK(p, 3), 0.2);
  bracket(k, p, 190, 640, 60, 4, 1); bracket(k, p, 960, 520, 46, 3, -1);
  for (let i = 0; i < 6; i++) hangVine(k, p, 60 + i * 190 + 40 * hash(i), -300, 700 + 300 * hash(i * 3), 0, LEAFD(p, i), 40 + i);
  liana(k, [160, 300], [1000, 220], 220, 9, BARK(p, 0)); liana(k, [130, 560], [380, 420], 90, 5, BARK(p, 2));
  for (let i = 0; i < 5; i++) ginger(k, p, -40 + i * 260 + 60 * hash(i * 2), 990 + 10 * hash(i), 180 + 80 * hash(i), 70 + i, 0);
  pandan(k, p, 920, 1000, 200, 3, 0); pandan(k, p, 260, 1000, 160, 5, 0);
  for (let i = 0; i < 7; i++) rattan(k, 200 + i * 140, 980, 260 + 120 * hash(i), -Math.PI / 2 + (hash(i * 3) - 0.5) * 2.2, 0, LEAF(p, i));
  borderStone(k, p, STONE.x, STONE.y, STONE.s);
  rock(k, p, 330, 1006, 120, 50, 21, 0.7); rock(k, p, 930, 1012, 90, 36, 22, 0.8);
  // the sapling the ribbon is tied to (live ribbon drawn per frame)
  k.strokeStyle = BARK(p, 0); k.lineWidth = 9; k.beginPath(); k.moveTo(SAPLING[0], SAPLING[1]); k.quadraticCurveTo(SAPLING[0] - 8, 700, SAPLING[0] + 14, 420); k.stroke();
  for (let j = 0; j < 9; j++) leafV(k, p, SAPLING[0] + 10 - j * 2, 440 + j * 34, 60 + 30 * hash(j), (j % 2 ? -0.4 : Math.PI + 0.4), 0.28, LEAF(p, j));
}
function flGround(k: C2, p: Pal) {
  const g = k.createLinearGradient(0, 1000, 0, 2000); g.addColorStop(0, pc(p, "rgba(122,100,72,0)", "rgba(6,9,16,0)")); g.addColorStop(0.06, pc(p, "#7a6448", "#060910")); g.addColorStop(0.4, pc(p, "#6e563a", "#05070d")); g.addColorStop(1, pc(p, "#4a3622", "#030407")); k.fillStyle = g; k.fillRect(-260, 1000, 1600, 1000);
  litter(k, p, -260, 1340, 1050, 1110, 260, 31, 0.9);
  litter(k, p, -260, 1340, 1080, 1950, 520, 37, 2.0);
  rootP(k, p, [[-200, 1130], [60, 1100], [240, 1150], [420, 1180], [700, 1240]], 30, 10, 3);
  rootP(k, p, [[1300, 1200], [1000, 1160], [820, 1180], [640, 1150]], 24, 8, 5);
  mushrooms(k, p, 250, 1120, 26, 5, 7); mushrooms(k, p, 880, 1105, 20, 4, 9);
  for (let i = 0; i < 26; i++) { k.fillStyle = MOSS(p); k.beginPath(); k.ellipse(-200 + hash(i * 3.3) * 1500, 1100 + hash(i * 1.9) * 700, 20 + 30 * hash(i), 7 + 8 * hash(i * 2), 0, 0, TAU); k.fill(); }
  // big fallen leaves close to the lens (dipterocarp, palm segments), seeds, a broken twig
  for (let i = 0; i < 16; i++) leafV(k, p, -200 + hash(i * 4.4) * 1500, 1200 + hash(i * 2.2) * 700, 90 + 70 * hash(i), hash(i * 7) * TAU, 0.3, LITR(p, i));
  for (let i = 0; i < 12; i++) { k.fillStyle = pc(p, "#6a4a2a", "#0a0c14"); const x = -100 + hash(i * 5.5) * 1300, y = 1100 + hash(i * 6.6) * 500; k.beginPath(); k.ellipse(x, y, 9, 6, 0, 0, TAU); k.fill(); for (const s of [-1, 1]) { k.beginPath(); k.ellipse(x + s * 14, y - 10, 16, 4, s * 0.7, 0, TAU); k.fill(); } } // winged dipterocarp seeds
  // the boot print in the soft soil left of the watch (deep, with lugs)
  k.save(); k.translate(240, 1220); k.rotate(-0.25); k.fillStyle = shade(p, 0.5); k.beginPath(); k.ellipse(0, 0, 34, 80, 0, 0, TAU); k.fill();
  k.strokeStyle = shade(p, 0.6); k.lineWidth = 5; k.beginPath(); for (let i = 0; i < 7; i++) { k.moveTo(-22, -60 + i * 17); k.lineTo(22, -54 + i * 17); } k.stroke(); k.restore();
}
function flNear(k: C2, p: Pal) {
  for (let i = 0; i < 6; i++) fern(k, -60 + i * 70, 1980, 520 + 100 * hash(i), -Math.PI / 2 + 0.3 + i * 0.1, 0, LEAFD(p, i), 3);
  for (let i = 0; i < 5; i++) fern(k, 1160 - i * 60, 1990, 480 + 100 * hash(i * 2), -Math.PI / 2 - 0.3 - i * 0.1, 0, LEAFD(p, i + 1), 3);
}
export type FloorO = { hours?: number; stuck?: number; date?: number; amber?: number; dim?: number };
/** the forest-floor watch world, pure function of t */
export function drawFloor(c: C2, p: Pal, L: LayerFn, t: number, o: FloorO = {}) {
  const ms = mist(Math.max(0, t)), g0 = gust(t), cr = cricketsOn(Math.max(0, t));
  L(0.35); cachedBlur(c, p, "h19_fl_far", -300, -300, 1700, 1400, 0.35, 3, (k) => flFar(k, p));
  if (DK(p)) glowDot(c, 640, 380, 520, 0.16, "255,170,120");
  { const q = fmod((t + 4) / 11, 1); hornbill(c, p, lerp(1250, -200, q), 230 + 40 * Math.sin(q * 5), 26, 0.5 + 0.5 * Math.sin(t * 6), -1); }
  for (let i = 0; i < 3; i++) { const q = fmod((t + i * 2.7) / 7, 1); flyer(c, lerp(-100, 1180, q), 330 + i * 50 + 20 * Math.sin(q * 8 + i), 8, 0.5 + 0.5 * Math.sin(t * 13 + i), pc(p, "#2a2220", "#03050a")); } // bats leaving at dusk
  fogBand(c, p, 900, 90, (lit(p) ? 0.34 : 0.42) * (0.6 + ms), t, 3, -300, 1400);
  L(0.7); cached(c, p, "h19_fl_mid", -300, -400, 1700, 1460, 0.5, (k) => flMid(k, p));
  // live mid: vines sway, the ribbon on the sapling flutters, cicada on the big trunk, a web with dew, fireflies starting, moths
  for (let i = 0; i < 4; i++) hangVine(c, p, 260 + i * 220, -200, 600 + 200 * hash(i * 9), 0.6 * Math.sin(t * 0.5 + i) * (0.4 + g0), LEAF(p, i), 90 + i);
  ribbonOnTrunk(c, p, SAPLING[0] - 4, 830, 6, 1.5, t, 1, 0.7 + 0.5 * g0);
  cicada(c, p, 175, 760, 30, -0.1, cr * Math.pow(pos(Math.sin(t * 20)), 2));
  web(c, p, 330, 880, 56, t, 0.8, 0.6);
  for (let i = 0; i < 3; i++) drip(c, p, 600 + i * 28, 520 + i * 60, 1010, t, 2.2 + 0.4 * i, i * 0.37);
  fireflies(c, t, 9, 0, 1080, 640, 980, 5, 0.25 + 0.5 * cr, 10);
  for (let m = 0; m < 3; m++) { const a = t * (1.0 + 0.2 * m) + m * 2; moth(c, p, 700 + Math.cos(a) * 120, 640 + Math.sin(a * 1.3) * 60, 4, 0.5 + 0.5 * Math.sin(t * 22 + m), Math.sin(a) * 0.6); }
  gnats(c, p, t, 520, 860, 60, 18, 3);
  fogBand(c, p, 1000, 70, (lit(p) ? 0.28 : 0.34) * (0.6 + ms), t * 1.2, 7, -300, 1400);
  // ground (full res: the camera pushes in on the watch)
  L(1); cached(c, p, "h19_fl_gnd", -260, 950, 1600, 1050, 1, (k) => flGround(k, p));
  for (let i = 0; i < 5; i++) { const x = [40, 250, 700, 900, 1060][i] + 30 * hash(i), y = 1000 + 20 * hash(i * 2); fernClump(c, x, y, 110 + 40 * hash(i), 0.4 * Math.sin(t * 0.8 + i) * (0.5 + g0), 300 + i, LEAF(p, i), 1.6, 6); }
  // shadow + the watch + a leaf partly over the strap; ants crossing the strap; a millipede; falling leaves
  c.fillStyle = shade(p, 0.45); c.beginPath(); c.ellipse(WATCH.x + 14, WATCH.y + 18, WATCH.r * 1.25, WATCH.r * 0.7, -0.2, 0, TAU); c.fill();
  const wo: WatchO = { t, hours: o.hours ?? 0, stuck: o.stuck ?? 0, date: o.date ?? 18 };
  watch(c, p, WATCH.x, WATCH.y, WATCH.r, wo);
  leafV(c, p, WATCH.x - 170, WATCH.y + 150, 150, -0.75, 0.3, LITR(p, 2)); leafV(c, p, WATCH.x + 60, WATCH.y - 240, 110, -2.2, 0.28, LITR(p, 1));
  antTrail(c, p, t, 12, (q) => [lerp(WATCH.x - 300, WATCH.x + 260, q), WATCH.y + 120 + 40 * Math.sin(q * 6)], 3, 0.04, 1);
  { const q = fmod(t * 0.03, 1), mx = lerp(-60, 420, q), my = 1330 + 20 * Math.sin(q * 9); c.fillStyle = pc(p, "#3a2418", "#04060c"); for (let i = 0; i < 16; i++) { c.beginPath(); c.arc(mx - i * 7, my + 3 * Math.sin(i * 0.9 + t * 4), 4.5 - i * 0.12, 0, TAU); c.fill(); } } // millipede
  for (let i = 0; i < 5; i++) fallLeaf(c, p, t, i, 0, 1080, 300, 1150, 6 + 2 * hash(i), 26);
  fogBand(c, p, 1080, 80, (lit(p) ? 0.18 : 0.24) * (0.6 + ms), t * 0.7, 11, -300, 1400);
  // near ferns (cache) + soft foreground frond edges
  L(1.3); cachedBlur(c, p, "h19_fl_near", -260, 1300, 1600, 760, 0.4, 4, (k) => flNear(k, p));
  fg(c, p, L, () => { fern(c, -40, 1600, 520, -0.6 + 0.04 * Math.sin(t * 0.6), 0, p.fig, 5); fern(c, 1120, 1500, 460, Math.PI + 0.7 + 0.04 * Math.sin(t * 0.7), 0, p.fig, 5); }, 9);
}
/** dusk light through the canopy: a warm shaft onto the watch + the stone, sky glow, a low fill */
export function floorLights(t: number, o: { col?: RGB; k?: number } = {}): Light[] {
  const col = o.col ?? DUSK, k = o.k ?? 1;
  return [spot(640, 380, 1000, 0.3 * k, col), cone([-180, 120], [WATCH.x + 40 + 10 * Math.sin(t * 0.2), WATCH.y - 20], 270, 0.55 * k, col, 0.7),
    spot(WATCH.x, WATCH.y, 330, 0.35 * k, col), spot(STONE.x + 20, STONE.y - 150, 280, 0.28 * k, col), spot(540, 1450, 800, 0.22 * k, col), spot(300, 1250, 500, 0.12 * k, col)];
}

// ================================================================== 1 HOOK (0-6.47): dusk, the border jungle floor: the watch ticking in the leaves, the stone, the
// ribbon fluttering, mist. [dua] the hands spin fast forward (the date window runs 18 -> 6) while the jungle light stays the same.
const [HA, HB] = SHOT_RANGE("hook"), DUA = CUE("dua");
export const HOOK_CAM0: Cam = { z: 1.06, cx: 540, cy: 980, rot: 0 };
export const HOOK_AMB = 0.12;
const spinQ = (t: number) => { const q = clamp((t - DUA) / (HB - DUA)); return q * q * (1.6 - 0.6 * q); };
export const hookHours = (t: number) => (t < DUA ? 0 : 18 * 24 * spinQ(t));
const hookDate = (t: number) => { const dd = Math.floor(hookHours(t) / 24); const v = 18 + dd; return v > 30 ? v - 30 : v; };
export function drawBorderHook(c: C2, p: Pal, L: LayerFn, t: number) {
  drawFloor(c, p, L, t, { hours: hookHours(t), date: hookDate(t) });
}
export const hookLights = (t: number): Light[] => floorLights(t);
export const hookAmb = (_t: number) => HOOK_AMB;
export const hookCam = (t: number): Cam => ({ z: move(t, 0, HB, HOOK_CAM0.z, 1.16), cx: move(t, 0, HB, HOOK_CAM0.cx, 520), cy: move(t, 0, HB, HOOK_CAM0.cy, 1010), rot: 0 });
function hookShot(): Shot {
  return { name: "hook", a: HA, b: HB, dust: 0.35, draw: (c, p, _u, t, L) => drawBorderHook(c, p, L, t), lights: (_u, t) => hookLights(t), amb: (_u, t) => hookAmb(t), cam: (_u, t) => hookCam(t) };
}

// ================================================================== THE JUNGLE TRAIL (who, gone, search meeting; scenesB out/mystic): a contour path on a steep
// hillside: forest rows far, buttress trunks mid, the trail bed with roots, the drop below with ferns + crowns of trees growing below.
// scroll = how far the world has moved left (px at depth 1); mid layers scroll less (parallax).
export const TY = 1130;
function trFar(k: C2, p: Pal) {
  const g = k.createLinearGradient(0, -400, 0, 1100); g.addColorStop(0, pc(p, "#d8dcc8", "#0c1428")); g.addColorStop(0.5, pc(p, "#b8bca0", "#0a1222")); g.addColorStop(1, pc(p, "#8c9070", "#081020")); k.fillStyle = g; k.fillRect(0, -400, TW, 1500);
  forestRows(k, p, 0, TW, 980, -400, 21, 3);
  crowns(k, 0, TW, (x) => -260 + 80 * Math.sin(x * 0.006), 120, 8, pc(p, "#7a8460", "#050a16"));
  for (let i = 0; i < 18; i++) { k.fillStyle = pc(p, "rgba(250,248,232,0.5)", "rgba(60,80,120,0.2)"); k.beginPath(); k.ellipse(hash(i * 3.3) * TW, -300 + hash(i * 1.7) * 300, 30 + 50 * hash(i), 16 + 20 * hash(i * 2), 0, 0, TAU); k.fill(); } // sky gaps
}
function trMid(k: C2, p: Pal) {
  const xs = [120, 420, 760, 1080, 1400, 1650];
  xs.forEach((x, i) => { const w = 60 + 100 * hash(i * 2.7); trunk(k, p, x, 1010 + 30 * hash(i), w, -500, 40 + i * 7, BARK(p, i), w > 110 ? 0.7 : 0.25); if (i % 2) bracket(k, p, x + w * 0.4, 500 + 200 * hash(i), 40, 3, 1); });
  for (let i = 0; i < 10; i++) hangVine(k, p, hash(i * 5.1) * TW, -400, 600 + 500 * hash(i * 2), 0, LEAFD(p, i), 60 + i);
  for (let i = 0; i < 5; i++) liana(k, [hash(i * 2.2) * TW, -200 + hash(i) * 300], [hash(i * 3.9) * TW, 100 + hash(i * 4) * 400], 160, 6, BARK(p, i));
  for (let i = 0; i < 14; i++) rattan(k, hash(i * 7.7) * TW, 990 + 20 * hash(i), 300 + 160 * hash(i * 3), -Math.PI / 2 + (hash(i * 3) - 0.5) * 2.2, 0, LEAF(p, i));
  for (let i = 0; i < 8; i++) { const x = hash(i * 9.3) * TW, y = 300 + 400 * hash(i * 2.1); k.fillStyle = LEAF(p, i); for (let j = 0; j < 9; j++) leafS(k, x, y, 50 + 20 * hash(j + i), -Math.PI / 2 + (j - 4) * 0.35, 12, LEAF(p, j + i)); } // bird's-nest ferns on trunks
}
function trGround(k: C2, p: Pal) {
  // upper bank (rising behind the trail), the trail bed, the drop below
  const g = k.createLinearGradient(0, 860, 0, TY); g.addColorStop(0, pc(p, "#6e6440", "#050912")); g.addColorStop(1, pc(p, "#86704c", "#080c16")); k.fillStyle = g;
  k.beginPath(); k.moveTo(0, TY); for (let x = 0; x <= TW; x += 30) k.lineTo(x, 960 + 30 * Math.sin(x * 0.011) + 18 * Math.sin(x * 0.031 + 1)); k.lineTo(TW, TY); k.closePath(); k.fill();
  litter(k, p, 0, TW, 960, TY - 10, 500, 41, 0.7);
  for (let i = 0; i < 40; i++) fernClump(k, hash(i * 3.7) * TW, 990 + hash(i * 1.3) * 110, 70 + 50 * hash(i), 0, 120 + i, LEAF(p, i), 1.3, 5);
  for (let i = 0; i < 10; i++) rock(k, p, hash(i * 6.1) * TW, 1060 + 50 * hash(i), 60 + 50 * hash(i * 2), 28 + 20 * hash(i), 70 + i, 0.7);
  const g2 = k.createLinearGradient(0, TY - 20, 0, TY + 40); g2.addColorStop(0, TRAILC(p)); g2.addColorStop(1, pc(p, "#8a6c48", "#0a0e18")); k.fillStyle = g2; k.fillRect(0, TY - 26, TW, 66); // the trail bed
  litter(k, p, 0, TW, TY - 22, TY + 30, 260, 43, 0.6);
  for (let i = 0; i < 9; i++) { const x = i * 200 + 60 * hash(i); rootP(k, p, [[x - 60, TY - 20], [x, TY + 4], [x + 80, TY + 10], [x + 160, TY + 30]], 14, 6, 90 + i); } // roots across the path
  for (let i = 0; i < 30; i++) { k.save(); k.translate(hash(i * 2.9) * TW, TY - 8 + 22 * hash(i * 1.1)); k.rotate(0.05); k.fillStyle = shade(p, 0.28); k.beginPath(); k.ellipse(0, 0, 24, 7, 0, 0, TAU); k.fill(); k.strokeStyle = shade(p, 0.35); k.lineWidth = 2; k.beginPath(); for (let j = -2; j <= 2; j++) { k.moveTo(j * 8, -5); k.lineTo(j * 8 + 2, 5); } k.stroke(); k.restore(); } // boot prints
  // the drop: a dark falling slope, fern tops, crowns of the trees below, mist in the valley
  const g3 = k.createLinearGradient(0, TY + 30, 0, 1960); g3.addColorStop(0, pc(p, "#5a5034", "#04070e")); g3.addColorStop(1, pc(p, "#2a2818", "#010205")); k.fillStyle = g3; k.fillRect(0, TY + 30, TW, 1960 - TY - 30);
  for (let i = 0; i < 40; i++) crown(k, hash(i * 4.7) * TW, TY + 200 + hash(i * 2.3) * 600, 70 + 60 * hash(i), 300 + i * 3, LEAFD(p, i), 22);
  for (let i = 0; i < 50; i++) fernClump(k, hash(i * 5.3) * TW, TY + 60 + hash(i * 1.7) * 160, 90 + 60 * hash(i), 0, 400 + i, LEAF(p, i + 1), 1.6, 6);
  k.fillStyle = pc(p, "#7a6a4a", "#0a0e18"); for (let i = 0; i < 20; i++) { k.beginPath(); k.ellipse(hash(i * 8.1) * TW, TY + 32 + 6 * hash(i), 30 + 30 * hash(i), 6, 0, 0, TAU); k.fill(); } // crumbling edge
}
function trNear(k: C2, p: Pal) {
  for (let i = 0; i < 16; i++) { const x = hash(i * 3.9) * TW; fern(k, x, 1980, 420 + 160 * hash(i), -Math.PI / 2 + (hash(i * 2) - 0.5) * 1.4, 0, LEAFD(p, i), 3.4); }
  for (let i = 0; i < 10; i++) { const x = hash(i * 7.3) * TW; for (let j = 0; j < 5; j++) leafV(k, p, x, 1900, 160 + 60 * hash(i + j), -Math.PI / 2 + (j - 2) * 0.5, 0.25, LEAFD(p, i + j)); }
}
export type TrailO = { scroll?: number; ribbons?: boolean; people?: (L: LayerFn) => void; front?: (L: LayerFn) => void; near?: boolean; amber?: boolean; dew?: number };
export function drawTrail(c: C2, p: Pal, L: LayerFn, t: number, o: TrailO = {}) {
  const sc = o.scroll ?? 0, ms = mist(Math.max(0, t)), g0 = gust(t);
  L(0.4); tile(c, p, "h19_tr_far", -420, 1520, 0.35, sc * 0.4, (k) => trFar(k, p), 3);
  for (let i = 0; i < 3; i++) { const q = fmod((t + i * 3.1) / 9, 1); flyer(c, lerp(1250, -150, q), 160 + i * 60 + 30 * Math.sin(q * 6 + i), 9, 0.5 + 0.5 * Math.sin(t * 9 + i), pc(p, "#3a3028", "#04060e")); }
  fogBand(c, p, 880, 100, (lit(p) ? 0.36 : 0.42) * (0.6 + ms), t, 3, -300, 1400);
  L(0.7); tile(c, p, "h19_tr_mid", -520, 1580, 0.5, sc * 0.7, (k) => trMid(k, p));
  along(sc * 0.7, 520, (x, k) => { hangVine(c, p, x, -300, 500 + 300 * hash(k * 2.3), 0.5 * Math.sin(t * 0.5 + k) * (0.4 + g0), LEAF(p, k), 200 + k); cicada(c, p, x + 40, 600 + 200 * hash(k * 5), 22, 0.1, 0.5 + 0.5 * Math.sin(t * 18 + k)); });
  for (let i = 0; i < 3; i++) { const bx = 200 + i * 300 + 80 * Math.sin(t * 0.6 + i), by = 760 + 50 * Math.sin(t * 1.1 + i * 2); butterfly(c, p, bx, by, 12, Math.sin(t * 9 + i), 0.3 * Math.sin(t + i), ["#e8c050", "#d8e8f0", "#c86a40"][i]); }
  gnats(c, p, t, 700, 820, 70, 16, 9);
  fogBand(c, p, 1000, 80, (lit(p) ? 0.28 : 0.34) * (0.6 + ms), t * 1.2, 7, -300, 1400);
  L(1); tile(c, p, "h19_tr_gnd", 850, 1110, 0.75, sc, (k) => trGround(k, p));
  // live along the path: saplings with ribbons (optional), fern clumps on the bank edge, drips, ants
  if (o.ribbons) along(sc, 640, (x, k) => { const yb = TY - 30; c.strokeStyle = BARK(p, k); c.lineWidth = 8; c.beginPath(); c.moveTo(x, yb); c.quadraticCurveTo(x - 6, yb - 240, x + 10, yb - 520); c.stroke(); for (let j = 0; j < 6; j++) leafV(c, p, x + 6, yb - 500 + j * 40, 50 + 20 * hash(j + k), j % 2 ? -0.5 : Math.PI + 0.5, 0.28, LEAF(p, j)); ribbonOnTrunk(c, p, x - 2, yb - 300, 5, 1.2, t, k, 0.7 + 0.5 * g0); }, -400, 1500);
  along(sc, 170, (x, k) => fernClump(c, x, TY - 24 + 8 * hash(k * 3), 80 + 40 * hash(k), 0.35 * Math.sin(t * 0.8 + k * 0.7) * (0.5 + g0), 500 + k, LEAF(p, k), 1.5, 5));
  along(sc, 460, (x, k) => drip(c, p, x, 700 + 100 * hash(k), TY - 10, t, 2 + hash(k), k * 0.3));
  if (o.people) o.people(L);
  L(1);
  along(sc, 210, (x, k) => fernClump(c, x, TY + 60 + 30 * hash(k * 7), 110 + 60 * hash(k * 2), 0.3 * Math.sin(t * 0.7 + k) * (0.5 + g0), 700 + k, LEAFD(p, k), 1.8, 6));
  for (let i = 0; i < 4; i++) fallLeaf(c, p, t, i + 20, 0, 1080, 200, TY + 80, 6.5 + hash(i), 24);
  if (o.front) o.front(L);
  fogBand(c, p, TY + 150, 90, (lit(p) ? 0.22 : 0.28) * (0.6 + ms), t * 0.7, 9, -300, 1400);
  if (o.near !== false) {
    L(1.3); tile(c, p, "h19_tr_near", 1340, 680, 0.4, sc * 1.3, (k) => trNear(k, p), 4);
    fg(c, p, L, () => { fern(c, -40, 1500, 520, -0.5 + 0.04 * Math.sin(t * 0.6), 0, p.fig, 5); }, 9);
  }
}
/** daylight through the canopy (morning / noon): sky fill, two dappled shafts, a low fill on the drop. col = NOON | DAWN */
export function trailLights(t: number, col: RGB = NOON, k = 1, shafts: [number, number][] = [[380, TY - 60], [820, TY - 120]]): Light[] {
  const ls: Light[] = [spot(540, 300, 1300, 0.42 * k, col), spot(540, TY - 200, 900, 0.32 * k, col), spot(540, 1600, 900, 0.24 * k, col)];
  shafts.forEach(([x, y], i) => ls.push(cone([x - 500 + 60 * i, -300], [x + 12 * Math.sin(t * 0.25 + i), y], 150, 0.42 * k, col, 0.85)));
  return ls;
}

// ================================================================== 2 WHO (6.47-11.81): walkPhase. a) the front of the survey patrol on the contour trail: a soldier
// leading, JUPEM surveyors with the tripod and the instrument case; [syafiq] b) medium tracking the last soldier in line (helmet, rucksack,
// rifle at the patrol carry); c) wide: the tail of the line, him last; [brunei] d) map insert: the border, Limbang between the two parts of Brunei.
const [WA, WB] = SHOT_RANGE("who"), W_SY = snap(CUE("syafiq")), W_BR = snap(CUE("brunei")), W_TAIL = snap((CUE("syafiq") + CUE("brunei")) / 2);
const HW = sizeFor("adult", "wide"), STR = 0.8;
const wph = (t: number) => walkPhase(t) ?? 0;
const wd = (t: number) => walkDistance(wph(t), HW, { stride: STR });
const wSeg = (t: number) => (t < W_SY ? 0 : t < W_TAIL ? 1 : t < W_BR ? 2 : 3);
const bobOf = (ph: number) => 0.004 * HW * Math.sin(ph * 2);
function patrolFront(c: C2, p: Pal, t: number) {
  const ph = wph(t), dx = wd(t);
  const pose = (off: number, sd: number): SidePose => ({ dir: 1, walk: ph + off, stride: STR, lean: 0.06, idle: { t, seed: sd, amount: 0.4 } });
  const xs = [-150, 230, 520, 820];
  groundShadow(c, p, xs[0] + dx + 20, TY + 4, 90, 12); soldier(c, p, xs[0] + dx, TY, HW * 0.98, pose(1.2, 31), { t, seed: 31, bob: bobOf(ph + 1.2) });
  groundShadow(c, p, xs[1] + dx + 20, TY + 4, 90, 12); surveyor(c, p, xs[1] + dx, TY, HW * 0.96, pose(0.5, 12), { t, seed: 12, carry: "case" });
  groundShadow(c, p, xs[2] + dx + 20, TY + 4, 90, 12); surveyor(c, p, xs[2] + dx, TY, HW, pose(2.3, 7), { t, seed: 7, carry: "tripod" });
  groundShadow(c, p, xs[3] + dx + 20, TY + 4, 90, 12); soldier(c, p, xs[3] + dx, TY, HW, pose(0, 44), { t, seed: 44, bob: bobOf(ph) });
}
/** Syafiq (b, c): the same soldier (seed 19), always last in line */
export const SYAFIQ_SEED = 19;
function patrolMedium(c: C2, p: Pal, t: number) {
  const ph = wph(t);
  groundShadow(c, p, 560, TY + 4, 110, 14, 0.5);
  soldier(c, p, 540, TY, HW, { dir: 1, walk: ph, stride: STR, lean: 0.07, head: 0.04 + 0.04 * Math.sin(t * 0.7), idle: { t, seed: SYAFIQ_SEED, amount: 0.5 } }, { t, seed: SYAFIQ_SEED, bob: bobOf(ph) });
}
function patrolTail(c: C2, p: Pal, t: number) {
  const ph = wph(t), dx = walkDistance(ph, HW, { stride: STR }) - walkDistance(wph(W_TAIL), HW, { stride: STR });
  const xs = [-330, 30, 360, 700, 1010];
  xs.slice().reverse().forEach((x0, j) => {
    const i = xs.length - 1 - j, x = x0 + dx, off = [0, 1.9, 0.7, 2.8, 1.4][i], sd = [SYAFIQ_SEED, 44, 7, 12, 31][i], hh = HW * [1, 0.98, 1, 0.96, 0.98][i];
    if (x < -260 || x > 1340) return;
    groundShadow(c, p, x + 20, TY + 4, 90, 12);
    const pose: SidePose = { dir: 1, walk: ph + off, stride: STR, lean: 0.06, idle: { t, seed: sd, amount: 0.4 } };
    if (i === 2) surveyor(c, p, x, TY, hh, pose, { t, seed: 7, carry: "tripod" }); else if (i === 3) surveyor(c, p, x, TY, hh, pose, { t, seed: 12, carry: "case" });
    else soldier(c, p, x, TY, hh, pose, { t, seed: sd, bob: bobOf(ph + off) });
  });
}
// ---- the map insert (paper map, Limbang between the two parts of Brunei; generic, labels only)
export function drawBorderMap(c: C2, p: Pal, t: number, a0: number, o: { trace?: number; pin?: number } = {}) {
  const tr = o.trace ?? sst(a0, a0 + 0.35, t), pin = o.pin ?? sst(a0 + 0.2, a0 + 0.4, t), L = lit(p);
  cached(c, p, "h19_map", -200, -200, 1480, 2320, 0.5, (k) => {
    k.fillStyle = pc(p, "#e6dcc0", "#121a2c"); k.fillRect(-200, -200, 1480, 2320);
    if (L) { k.strokeStyle = "rgba(120,100,70,0.18)"; k.lineWidth = 1; k.beginPath(); for (let x = -200; x < 1300; x += 90) { k.moveTo(x, -200); k.lineTo(x, 2120); } for (let y = -200; y < 2120; y += 90) { k.moveTo(-200, y); k.lineTo(1280, y); } k.stroke(); }
    // sea (top) with hatch, coastline
    const coast = (x: number) => 560 + 40 * Math.sin(x * 0.008) + 18 * Math.sin(x * 0.03) + (x > 440 && x < 640 ? 70 * Math.sin(((x - 440) / 200) * Math.PI) : 0);
    k.fillStyle = pc(p, "#a8bcb8", "#0c1830"); k.beginPath(); k.moveTo(-200, -200); k.lineTo(1280, -200); for (let x = 1280; x >= -200; x -= 10) k.lineTo(x, coast(x)); k.closePath(); k.fill();
    if (L) { k.strokeStyle = "rgba(40,70,80,0.3)"; k.lineWidth = 1; k.beginPath(); for (let y = -180; y < 600; y += 14) for (let x = -200; x < 1280; x += 60) if (y < coast(x) - 12) { k.moveTo(x, y); k.lineTo(x + 30, y); } k.stroke(); }
    k.strokeStyle = pc(p, "#3a3428", "#4a5a7a"); k.lineWidth = 3; k.beginPath(); for (let x = -200; x <= 1280; x += 10) x === -200 ? k.moveTo(x, coast(x)) : k.lineTo(x, coast(x)); k.stroke();
    // terrain: contour hatch, rivers
    if (L) { k.strokeStyle = "rgba(110,90,60,0.25)"; k.lineWidth = 1.2; for (let i = 0; i < 9; i++) { k.beginPath(); for (let x = -200; x <= 1280; x += 20) { const y = 1000 + i * 70 + 30 * Math.sin(x * 0.01 + i) + 20 * Math.sin(x * 0.027 + i * 2); x === -200 ? k.moveTo(x, y) : k.lineTo(x, y); } k.stroke(); } }
    k.strokeStyle = pc(p, "#5a8a9a", "#2a4a7a"); k.lineWidth = 3.5; k.beginPath(); k.moveTo(560, coast(560)); k.bezierCurveTo(520, 760, 600, 900, 540, 1160); k.stroke(); // Limbang river
    k.lineWidth = 2.5; k.beginPath(); k.moveTo(240, coast(240)); k.bezierCurveTo(260, 720, 200, 860, 230, 1000); k.moveTo(780, coast(780)); k.bezierCurveTo(800, 720, 760, 840, 790, 960); k.stroke();
    // Brunei: two parts tinted (west, Temburong east); Limbang (Sarawak) between them
    const bru = pc(p, "rgba(214,196,150,0.75)", "rgba(40,48,72,0.8)");
    k.fillStyle = bru; k.beginPath(); k.moveTo(60, coast(60)); for (let x = 60; x <= 450; x += 10) k.lineTo(x, coast(x)); k.lineTo(470, 820); k.lineTo(400, 980); k.lineTo(250, 1060); k.lineTo(120, 900); k.closePath(); k.fill();
    k.beginPath(); k.moveTo(660, coast(660)); for (let x = 660; x <= 860; x += 10) k.lineTo(x, coast(x)); k.lineTo(870, 820); k.lineTo(780, 960); k.lineTo(680, 860); k.closePath(); k.fill();
    if (L) { k.strokeStyle = "rgba(60,40,20,0.3)"; k.lineWidth = 1; k.beginPath(); for (let i = 0; i < 40; i++) { const x = 100 + i * 9, y = 640 + (i % 5) * 70; k.moveTo(x, y); k.lineTo(x + 20, y + 20); } k.stroke(); }
    txt(k, "LAUT CHINA SELATAN", 540, 330, 30, pc(p, "rgba(40,60,70,0.7)", "rgba(120,140,180,0.6)"), 600, "center", 6);
    txt(k, "BRUNEI", 280, 760, 40, pc(p, "#3a2a18", "#9aa8c8"), 800, "center", 4);
    txt(k, "BRUNEI", 770, 700, 24, pc(p, "#3a2a18", "#9aa8c8"), 800, "center", 3);
    txt(k, "LIMBANG", 575, 880, 34, pc(p, "#8a1a14", "#c86a6a"), 900, "center", 3);
    txt(k, "SARAWAK, MALAYSIA", 560, 1060, 26, pc(p, "#3a2a18", "#8a98b8"), 700, "center", 4);
  });
  // the border line traces in (dashed red), then a pin where the survey worked (south Limbang, on the line)
  const pts: P2[] = [[60, 640], [120, 900], [250, 1060], [400, 980], [470, 820], [520, 760], [600, 820], [680, 860], [780, 960], [870, 820], [900, 700]];
  const tot = pts.slice(1).reduce((s, q, i) => s + Math.hypot(q[0] - pts[i][0], q[1] - pts[i][1]), 0); let left = tot * tr;
  c.strokeStyle = pc(p, "#c42a24", "#d04a40"); c.lineWidth = 6; c.setLineDash([18, 10]); c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length && left > 0; i++) { const a = pts[i - 1], b = pts[i], sl = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.min(1, left / sl); c.lineTo(lerp(a[0], b[0], k), lerp(a[1], b[1], k)); left -= sl; }
  c.stroke(); c.setLineDash([]);
  if (pin > 0.01) { const px = 700, py = 880, s = settle(pin, 0, 1, 0, 1, 0.2); if (DK(p)) glowDot(c, px, py - 10, 80 * s, 0.5 * s, "255,90,70"); c.fillStyle = pc(p, "#c42a24", "#e05040"); c.beginPath(); c.arc(px, py - 34 * s, 16 * s, Math.PI * 0.85, Math.PI * 2.15); c.lineTo(px, py); c.closePath(); c.fill(); c.fillStyle = pc(p, "#f4efe2", "#2a3450"); c.beginPath(); c.arc(px, py - 34 * s, 6 * s, 0, TAU); c.fill(); }
}
function drawWho(c: C2, p: Pal, t: number, L: LayerFn) {
  const s = wSeg(t);
  if (s === 3) { L(1); drawBorderMap(c, p, t, W_BR); return; }
  if (s === 0) drawTrail(c, p, L, t, { scroll: 0, people: () => { L(1); patrolFront(c, p, t); } });
  else if (s === 1) drawTrail(c, p, L, t, { scroll: wd(t) - wd(W_SY), people: () => { L(1); patrolMedium(c, p, t); } });
  else drawTrail(c, p, L, t, { scroll: 260, people: () => { L(1); patrolTail(c, p, t); } });
}
function whoShot(): Shot {
  return {
    name: "who", a: WA, b: WB, dust: 0.4,
    draw: (c, p, _u, t, L) => drawWho(c, p, t, L),
    lights: (_u, t) => (wSeg(t) === 3 ? [spot(540, 900, 1300, 0.55, [255, 244, 224])] : trailLights(t, DAWN, 0.95)),
    amb: (_u, t) => (wSeg(t) === 3 ? 0.42 : 0.3),
    cam: (_u, t) => {
      const s = wSeg(t);
      if (s === 0) return { z: move(t, WA, W_SY, 1.12, 1.16), cx: move(t, WA, W_SY, 560, 590), cy: 930, rot: 0 };
      if (s === 1) return { z: move(t, W_SY, W_TAIL, 1.62, 1.68), cx: 470, cy: move(t, W_SY, W_TAIL, 800, 790), rot: 0 };
      if (s === 2) return { z: move(t, W_TAIL, W_BR, 1.08, 1.12), cx: move(t, W_TAIL, W_BR, 540, 520), cy: 920, rot: 0 };
      return { z: move(t, W_BR, WB + 0.3, 1.08, 1.14), cx: 560, cy: 860, rot: 0 };
    },
  };
}

// ================================================================== 3 GONE (11.81-16.1): noon on the ridge, the group stopped. [tengah] the leader has turned and looks
// back down the line (pointing); a slow pan toward the rear. [tiada] close on the rear of the line: the trail empty, ferns swaying, a boot print.
const [GA, GB] = SHOT_RANGE("gone"), G_TE = CUE("tengah"), G_TI = snap(CUE("tiada"));
function goneGroup(c: C2, p: Pal, t: number, sh: number) {
  const turn = settle(t, G_TE - 0.1, G_TE + 0.7, 0, 1, 0.06), X = (x: number) => x + sh;
  // last in line now (soldier 44), surveyors resting (one drinks), the leader at the front turned back, a hand raised: "where is he?"
  groundShadow(c, p, X(490), TY + 4, 90, 12); soldier(c, p, X(470), TY + 6, HW * 0.98, { dir: 1, head: 0.08, idle: { t, seed: 44, amount: 0.8 } }, { t, seed: 44 });
  groundShadow(c, p, X(650), TY - 2, 90, 12); surveyor(c, p, X(630), TY - 6, HW * 0.95, { dir: 1, head: -0.12, gripB: "bottle", reachB: [X(652), TY - 6 - 0.84 * HW], holdAngB: 2.6, idle: { t, seed: 12, amount: 0.6 } }, { t, seed: 12 });
  groundShadow(c, p, X(800), TY + 4, 90, 12); surveyor(c, p, X(780), TY + 4, HW, { dir: 1, idle: { t, seed: 7, amount: 0.7 } }, { t, seed: 7, carry: "tripod" });
  groundShadow(c, p, X(950), TY, 90, 12);
  soldier(c, p, X(950), TY - 2, HW * 0.98, { dir: -1, gripF: "open", curlF: 0.2, reachF: [X(950) - 0.17 * HW, TY - 2 - (0.62 + 0.12 * turn) * HW], head: -0.04 + 0.1 * (1 - turn), idle: { t, seed: 31, amount: 0.4 } }, { t, seed: 31, rifle: false });
}
function goneShot(): Shot {
  return {
    name: "gone", a: GA, b: GB, dust: 0.45,
    draw: (c, p, _u, t, L) => drawTrail(c, p, L, t, { scroll: t < G_TI ? 900 : 670, people: () => { L(1); goneGroup(c, p, t, t < G_TI ? 0 : 240); },
      front: () => { if (t >= G_TI) { for (let i = 0; i < 5; i++) fernClump(c, 150 + i * 70, TY - 4 + 10 * hash(i), 120 + 40 * hash(i * 3), 0.5 * Math.sin(t * 1.1 + i * 0.8) + 0.25 * gs(t - G_TI - 0.6, 0.6), 900 + i, LEAF(p, i), 1.8, 6); } } }),
    lights: (_u, t) => trailLights(t, NOON, 1.1, [[300, TY - 40], [760, TY - 120]]),
    amb: () => 0.36,
    cam: (_u, t) => (t < G_TI ? { z: move(t, GA - 0.3, G_TI, 1.1, 1.2), cx: move(t, GA - 0.3, G_TI, 640, 540), cy: move(t, GA - 0.3, G_TI, 900, 920), rot: 0 }
      : { z: move(t, G_TI, GB + 0.4, 1.72, 1.85), cx: move(t, G_TI, GB + 0.4, 340, 320), cy: move(t, G_TI, GB + 0.4, 980, 1000), rot: 0 }),
  };
}

// ================================================================== 4 SEARCH (16.1-19.68): a) the SAR base by a stream: tarp shelters, radio mast, a radio operator,
// soldiers; Brunei soldiers (grey tint) walk the far bank (walkPhase); a helicopter crosses the canopy gap. [askar] b) the two teams meet
// at the border stone: a handshake across it, both lines behind.
const [SA, SB] = SHOT_RANGE("search"), S_AS = snap(CUE("askar"));
const sph = (t: number) => walkPhase(t) ?? 0;
function campFar(k: C2, p: Pal) {
  const g = k.createLinearGradient(0, -300, 0, 900); g.addColorStop(0, pc(p, "#e8ecdc", "#101a34")); g.addColorStop(1, pc(p, "#c8ccb4", "#0c1428")); k.fillStyle = g; k.fillRect(-300, -300, 1700, 1300);
  for (let i = 0; i < 8; i++) { k.fillStyle = pc(p, "rgba(255,255,250,0.6)", "rgba(70,90,130,0.25)"); k.beginPath(); k.ellipse(hash(i * 2.1) * 1400 - 150, 40 + hash(i * 3.3) * 200, 120 + 90 * hash(i), 30 + 20 * hash(i), 0, 0, TAU); k.fill(); } // clouds
  k.fillStyle = pc(p, "#9aa088", "#0a1222"); k.beginPath(); k.moveTo(-300, 700); for (let x = -300; x <= 1400; x += 20) k.lineTo(x, 520 - 90 * Math.exp(-Math.pow((x - 700) / 300, 2)) + 20 * Math.sin(x * 0.02)); k.lineTo(1400, 700); k.closePath(); k.fill(); // far ridge (Brunei side)
  crowns(k, -300, 1400, (x) => 560 + 20 * Math.sin(x * 0.03), 50, 3, pc(p, "#7e8868", "#081020"));
  for (const sd of [-1, 1]) for (let i = 0; i < 16; i++) { const x = 540 + sd * (420 + i * 40 + 60 * hash(i)), y = -200 + i * 50; crown(k, x, y, 160, 900 + i + (sd > 0 ? 50 : 0), pc(p, ["#5a6644", "#64704a", "#4e5a3a"][i % 3], "#050a14"), 30); } // canopy walls framing the gap
  forestRows(k, p, -300, 1400, 860, 300, 61, 2);
}
function campGround(k: C2, p: Pal) {
  // far bank, the stream, the near bank (the base)
  k.fillStyle = pc(p, "#6e6a48", "#060a14"); k.fillRect(-300, 820, 1700, 80);
  for (let i = 0; i < 60; i++) fernClump(k, -300 + hash(i * 2.3) * 1700, 830 + 50 * hash(i), 40 + 30 * hash(i), 0, 30 + i, LEAF(p, i), 1.1, 5);
  const g = k.createLinearGradient(0, 890, 0, 1010); g.addColorStop(0, pc(p, "#8a9a90", "#0c1830")); g.addColorStop(1, pc(p, "#6a7a70", "#081224")); k.fillStyle = g; k.fillRect(-300, 890, 1700, 120);
  for (let i = 0; i < 14; i++) rock(k, p, -300 + hash(i * 5.1) * 1700, 925 + 70 * hash(i * 2), 50 + 40 * hash(i), 20 + 16 * hash(i), 300 + i, 0.4);
  const g2 = k.createLinearGradient(0, 1000, 0, 1960); g2.addColorStop(0, pc(p, "#8a7650", "#080c16")); g2.addColorStop(1, pc(p, "#5a4a30", "#020408")); k.fillStyle = g2; k.fillRect(-300, 1000, 1700, 960);
  litter(k, p, -300, 1400, 1010, 1900, 700, 71, 1.4);
  // tarp shelters (A-frame on a ridge line between two poles), hammocks under, jerry cans, ration boxes, rucksacks
  for (const [x, w, sd] of [[150, 420, 1], [930, 360, 2]] as [number, number, number][]) {
    const top = 1010, base = 1240;
    k.strokeStyle = pc(p, "#6a5a40", "#0a0e18"); k.lineWidth = 7; k.beginPath(); k.moveTo(x - w / 2, base); k.lineTo(x - w / 2 + 10, top - 20); k.moveTo(x + w / 2, base); k.lineTo(x + w / 2 - 10, top - 20); k.stroke();
    k.fillStyle = pc(p, "#6a7048", "#0a1020"); k.beginPath(); k.moveTo(x - w / 2 - 40, top + 150); k.lineTo(x - w / 2 + 10, top - 20); k.lineTo(x + w / 2 - 10, top - 20); k.lineTo(x + w / 2 + 40, top + 150); k.closePath(); k.fill();
    if (lit(p)) { k.strokeStyle = "rgba(30,26,14,0.45)"; k.lineWidth = 1.2; k.beginPath(); for (let i = 0; i < 12; i++) { const xx = x - w / 2 + i * w / 11; k.moveTo(xx, top - 18); k.lineTo(xx + (xx - x) * 0.15, top + 148); } k.stroke(); k.strokeStyle = p.ink; k.lineWidth = 2; k.beginPath(); k.moveTo(x - w / 2 + 10, top - 20); k.lineTo(x + w / 2 - 10, top - 20); k.stroke(); }
    k.strokeStyle = pc(p, "#8a8060", "#141c2c"); k.lineWidth = 2; k.beginPath(); k.moveTo(x - w / 2 - 40, top + 150); k.lineTo(x - w / 2 - 90, base); k.moveTo(x + w / 2 + 40, top + 150); k.lineTo(x + w / 2 + 90, base); k.stroke(); // guy lines
    k.fillStyle = pc(p, "#3a4030", "#05080f"); k.beginPath(); k.moveTo(x - w / 2 + 30, top + 120); k.quadraticCurveTo(x, top + 210, x + w / 2 - 30, top + 120); k.lineTo(x + w / 2 - 30, top + 128); k.quadraticCurveTo(x, top + 222, x - w / 2 + 30, top + 128); k.fill(); // hammock
    for (let i = 0; i < 3; i++) { k.fillStyle = pc(p, ["#4a5034", "#5a5a3a", "#3e4430"][i], "#060a12"); k.beginPath(); k.roundRect(x - 120 + i * 80 + sd * 10, base - 70 - 10 * i, 60, 70 + 10 * i, 10); k.fill(); } // rucksacks
  }
  for (let i = 0; i < 3; i++) { k.fillStyle = pc(p, "#4a5a34", "#070b14"); k.fillRect(560 + i * 44, 1210, 36, 50); k.fillStyle = pc(p, "#2a3020", "#04060c"); k.fillRect(568 + i * 44, 1202, 10, 10); } // jerry cans
  k.fillStyle = pc(p, "#a89060", "#10141e"); k.fillRect(420, 1150, 120, 60); k.strokeStyle = INK(p, 1); k.lineWidth = 1.5; k.strokeRect(420, 1150, 120, 60); // ration boxes
  // radio mast with guy wires
  k.strokeStyle = pc(p, "#3a3a30", "#05080f"); k.lineWidth = 4; k.beginPath(); k.moveTo(700, 1180); k.lineTo(700, 560); k.stroke();
  k.lineWidth = 1.2; k.beginPath(); k.moveTo(700, 620); k.lineTo(560, 1180); k.moveTo(700, 620); k.lineTo(860, 1180); k.stroke();
  k.lineWidth = 2; k.beginPath(); for (let i = 0; i < 4; i++) { k.moveTo(680, 580 + i * 18); k.lineTo(720, 580 + i * 18); } k.stroke();
  for (let i = 0; i < 20; i++) fernClump(k, -300 + hash(i * 6.7) * 1700, 1500 + 400 * hash(i * 2), 160 + 80 * hash(i), 0, 60 + i, LEAFD(p, i), 2.4, 6);
}
function heli(c: C2, p: Pal, x: number, y: number, s: number, t: number) {
  c.save(); c.translate(x, y); c.scale(-1, 1); const f = pc(p, "#2a2e24", "#03050a"); c.fillStyle = f;
  c.beginPath(); c.ellipse(0, 0, 90 * s, 34 * s, 0, 0, TAU); c.fill(); c.beginPath(); c.moveTo(60 * s, -10 * s); c.lineTo(230 * s, -16 * s); c.lineTo(230 * s, -2 * s); c.lineTo(70 * s, 14 * s); c.fill(); // body + tail boom
  c.beginPath(); c.moveTo(220 * s, -16 * s); c.lineTo(240 * s, -46 * s); c.lineTo(250 * s, -42 * s); c.lineTo(236 * s, -4 * s); c.fill(); // fin
  c.fillRect(-40 * s, -46 * s, 70 * s, 16 * s); c.fillRect(-4 * s, -60 * s, 8 * s, 16 * s); // engine + mast
  c.strokeStyle = f; c.lineWidth = 3 * s; c.beginPath(); c.moveTo(-60 * s, 44 * s); c.lineTo(50 * s, 44 * s); c.moveTo(-40 * s, 30 * s); c.lineTo(-44 * s, 44 * s); c.moveTo(30 * s, 30 * s); c.lineTo(34 * s, 44 * s); c.stroke(); // skids
  c.fillStyle = pc(p, "rgba(200,214,220,0.8)", "rgba(60,80,120,0.5)"); c.beginPath(); c.ellipse(-52 * s, -6 * s, 30 * s, 20 * s, 0.3, Math.PI, TAU); c.fill(); // canopy glass
  c.fillStyle = pc(p, "rgba(40,40,32,0.35)", "rgba(10,14,24,0.4)"); c.beginPath(); c.ellipse(0, -62 * s, 190 * s, 9 * s, 0, 0, TAU); c.fill(); // main rotor disc (blur)
  c.strokeStyle = f; c.lineWidth = 3 * s; const ra = t * 40; c.beginPath(); c.moveTo(-190 * s * Math.cos(ra), -62 * s); c.lineTo(190 * s * Math.cos(ra), -62 * s); c.stroke();
  c.beginPath(); c.arc(240 * s, -14 * s, 22 * s, 0, TAU); c.fillStyle = pc(p, "rgba(40,40,32,0.25)", "rgba(10,14,24,0.3)"); c.fill(); // tail rotor
  if (DK(p)) { const bl = Math.pow(pos(Math.sin(t * 6)), 12); glowDot(c, 20 * s, 30 * s, 30 * s, 0.8 * bl, "255,80,60"); } // anti-collision beacon
  c.restore();
}
function drawCamp(c: C2, p: Pal, t: number, L: LayerFn) {
  const ms = mist(t), g0 = gust(t), ph = sph(t);
  L(0.35); cachedBlur(c, p, "h19_camp_far", -300, -300, 1700, 1300, 0.35, 2.5, (k) => campFar(k, p));
  { const q = clamp((t - SA + 0.4) / 2.6), hx = lerp(1250, -220, q), hy = 140 - 30 * Math.sin(q * Math.PI); heli(c, p, hx, hy, 0.85, t); }
  for (let i = 0; i < 4; i++) { const q = fmod((t + i * 1.3) / 6, 1); flyer(c, lerp(-100, 1180, q), 420 + i * 30, 7, 0.5 + 0.5 * Math.sin(t * 11 + i), pc(p, "#3a3028", "#04060e")); }
  fogBand(c, p, 760, 80, (lit(p) ? 0.3 : 0.36) * (0.6 + ms), t, 5, -300, 1400);
  L(1); cached(c, p, "h19_camp_gnd", -300, 800, 1700, 1160, 0.75, (k) => campGround(k, p));
  // stream: moving glints + ripples
  for (let i = 0; i < 40; i++) { const x = fmod(hash(i * 3.1) * 1700 + t * (40 + 30 * hash(i)), 1700) - 300, y = 900 + hash(i * 1.7) * 100, a = 0.4 + 0.6 * Math.pow(pos(Math.sin(t * 2 + i)), 3); c.strokeStyle = pc(p, `rgba(255,255,248,${0.7 * a})`, `rgba(150,170,210,${0.4 * a})`); c.lineWidth = 2; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 16 + 20 * hash(i), y); c.stroke(); }
  // Brunei soldiers on the far bank walking left (walkPhase), smaller (further)
  const hf = HW * 0.62;
  for (let i = 0; i < 4; i++) { const x = 1020 + i * 150 - walkDistance(ph, hf, { stride: STR }), sd = 60 + i; if (x < -150 || x > 1250) continue; soldier(c, p, x, 878, hf, { dir: -1, walk: ph + i * 0.9, stride: STR, lean: 0.06, idle: { t, seed: sd, amount: 0.4 } }, { t, seed: sd, kind: "bru", bob: bobOf(ph + i * 0.9) * 0.6 }); }
  // the base: radio operator at the mast (radio to the mouth), a soldier pointing across the stream, a seated soldier with a map
  groundShadow(c, p, 640, 1252, 90, 12); soldier(c, p, 620, 1250, HW, { dir: 1, idle: { t, seed: 52, amount: 0.5 } }, { t, seed: 52, act: "radio", rifle: false });
  groundShadow(c, p, 345, 1302, 90, 12); soldier(c, p, 330, 1300, HW * 1.03, { dir: 1, gripF: "point", reachF: [330 + 0.32 * HW, 1300 - 0.92 * HW + 6 * Math.sin(t * 0.8)], head: -0.06, idle: { t, seed: 53, amount: 0.4 } }, { t, seed: 53, rifle: false, act: "point" });
  // radio set on the ration box: LED + handset cord
  if (DK(p)) glowDot(c, 470, 1140, 18, 0.7 * (0.6 + 0.4 * Math.pow(pos(Math.sin(t * 4)), 4)), "120,255,140");
  for (let i = 0; i < 4; i++) fallLeaf(c, p, t, i + 40, 0, 1080, 300, 1300, 6, 22);
  for (let i = 0; i < 8; i++) fernClump(c, 40 + i * 140, 1420 + 30 * hash(i), 140 + 50 * hash(i), 0.35 * Math.sin(t * 0.8 + i) * (0.5 + g0), 70 + i, LEAF(p, i), 2, 6);
  gnats(c, p, t, 820, 1080, 60, 14, 5);
  fogBand(c, p, 1000, 70, (lit(p) ? 0.2 : 0.26) * (0.6 + ms), t * 0.8, 9, -300, 1400);
  fg(c, p, L, () => { fern(c, 1120, 1700, 380, Math.PI + 0.6 + 0.04 * Math.sin(t * 0.7), 0, p.fig, 4); }, 9);
}
function meetPeople(c: C2, p: Pal, t: number) {
  const k = settle(t, S_AS + 0.15, S_AS + 1.0, 0, 1, 0.06), shake = 0.012 * HW * Math.sin(t * 9) * gs(t - S_AS - 1.3, 0.35);
  // second ranks (further back, smaller)
  for (const [x, sd, kind, d] of [[60, 54, "mal", 1], [205, 55, "mal", 1], [880, 64, "bru", -1], [1020, 65, "bru", -1]] as [number, number, Camo, 1 | -1][]) { groundShadow(c, p, x, TY - 58, 60, 9); soldier(c, p, x, TY - 60, HW * 0.82, { dir: d, idle: { t, seed: sd, amount: 0.7 } }, { t, seed: sd, kind }); }
  c.save(); c.translate(0, 0); borderStone(c, p, 540, TY + 10, 0.95); c.restore();
  const hand: P2 = [548, TY - 0.53 * HW + shake];
  groundShadow(c, p, 385, TY + 6, 90, 12);
  soldier(c, p, lerp(330, 372, k), TY + 4, HW, { dir: 1, gripF: "open", curlF: 0.5, reachF: [lerp(430, hand[0] - 6, k), lerp(TY - 0.45 * HW, hand[1], k)], gripB: "fist", reachB: [lerp(330, 372, k) + 0.08 * HW, TY - 0.55 * HW], idle: { t, seed: 56, amount: 0.4 } }, { t, seed: 56, rifle: false });
  groundShadow(c, p, 705, TY + 6, 90, 12);
  soldier(c, p, lerp(760, 722, k), TY + 4, HW * 0.99, { dir: -1, gripF: "open", curlF: 0.5, reachF: [lerp(650, hand[0] + 6, k), lerp(TY - 0.45 * HW, hand[1] + 2, k)], gripB: "fist", reachB: [lerp(760, 722, k) - 0.08 * HW, TY - 0.55 * HW], idle: { t, seed: 66, amount: 0.4 } }, { t, seed: 66, kind: "bru", rifle: false });
}
function searchShot(): Shot {
  return {
    name: "search", a: SA, b: SB, dust: 0.45,
    draw: (c, p, _u, t, L) => { if (t < S_AS) drawCamp(c, p, t, L); else drawTrail(c, p, L, t, { scroll: 1500, people: () => { L(1); meetPeople(c, p, t); } }); },
    lights: (_u, t) => (t < S_AS ? [spot(540, 200, 1300, 0.5, NOON), cone([420, -200], [560, 1150], 260, 0.4, NOON, 0.7), spot(540, 950, 900, 0.32, NOON), spot(540, 1600, 900, 0.16, NOON)]
      : trailLights(t, NOON, 1.05, [[540, TY - 120], [900, TY - 80]])),
    amb: (_u, t) => (t < S_AS ? 0.36 : 0.34),
    cam: (_u, t) => (t < S_AS ? { z: move(t, SA - 0.2, S_AS, 1.06, 1.1), cx: move(t, SA - 0.2, S_AS, 560, 530), cy: move(t, SA - 0.2, S_AS, 900, 920), rot: 0 }
      : { z: move(t, S_AS, SB + 0.4, 1.14, 1.26), cx: 545, cy: move(t, S_AS, SB + 0.4, 930, 900), rot: 0 }),
  };
}

// ================================================================== 5 WEEKS (19.68-21.51): time-lapse over the canopy: days and nights flicker (sun + moon arcs, stars,
// rain bursts, mist rising), slowing to a grey morning. A ribbon on a near branch stays. [minggu] stamp "19 HARI" (engine).
const [KA, KB] = SHOT_RANGE("weeks");
const NCYC = 6;
/** day phase in cycles: 0 midnight, .25 dawn, .5 noon, .75 dusk; starts at noon, runs NCYC days, lands on a grey morning (~.33) */
export const dayPh = (t: number) => 0.5 + (NCYC - 0.17) * move(t, KA - 0.25, KB, 0, 1);
const sunH = (ph: number) => Math.sin(TAU * (ph - 0.25));
const dayness = (ph: number) => sst(-0.3, 0.35, sunH(ph));
const rainAt = (ph: number) => gs(ph - 2.6, 0.18) + gs(ph - 4.15, 0.22) + 0.5 * gs(ph - NCYC - 0.3, 0.25);
const cloudAt = (ph: number) => 0.25 + 0.5 * sst(NCYC - 0.6, NCYC + 0.3, ph) + 0.4 * rainAt(ph);
function canopy(k: C2, p: Pal) {
  const f = pc(p, "#3a4228", "#03070e"), f2 = pc(p, "#4a5434", "#050a14");
  k.fillStyle = pc(p, "#7a8460", "#0a1224"); k.beginPath(); k.moveTo(-300, 1300); for (let x = -300; x <= 1400; x += 20) k.lineTo(x, 980 - 120 * Math.exp(-Math.pow((x - 250) / 260, 2)) - 60 * Math.exp(-Math.pow((x - 900) / 200, 2)) + 10 * Math.sin(x * 0.05)); k.lineTo(1400, 1300); k.closePath(); k.fill(); // far ridges
  crowns(k, -300, 1400, (x) => 1000 - 100 * Math.exp(-Math.pow((x - 250) / 260, 2)) + 14 * Math.sin(x * 0.04), 40, 4, pc(p, "#6a7650", "#081020"));
  for (let i = 0; i < 26; i++) crown(k, -300 + hash(i * 2.9) * 1700, 1180 + hash(i * 1.3) * 120, 150 + 60 * hash(i), 200 + i * 7, i % 2 ? f : f2, 34);
  for (const [x, y, r] of [[160, 880, 170], [880, 820, 200]] as [number, number, number][]) { k.strokeStyle = f; k.lineWidth = 24; k.beginPath(); k.moveTo(x, 1400); k.lineTo(x + 10, y + 60); k.stroke(); crown(k, x, y, r, x, f, 40); } // emergents
  k.fillStyle = f; k.fillRect(-300, 1280, 1700, 700);
  for (let i = 0; i < 40; i++) crown(k, -300 + hash(i * 3.7) * 1700, 1300 + hash(i * 2.3) * 500, 120 + 80 * hash(i), 500 + i, i % 3 ? f : f2, 26);
  // the near branch with the ribbon (left edge), leaves
  k.strokeStyle = pc(p, "#2a2418", "#020408"); k.lineWidth = 26; k.beginPath(); k.moveTo(-300, 1180); k.quadraticCurveTo(80, 1120, 300, 1180); k.stroke(); k.lineWidth = 10; k.beginPath(); k.moveTo(150, 1140); k.quadraticCurveTo(220, 1080, 330, 1060); k.stroke();
  for (let j = 0; j < 12; j++) leafV(k, p, 40 + j * 24, 1150 - (j % 3) * 10, 70 + 30 * hash(j), (j % 2 ? -0.6 : Math.PI + 0.9) + 0.2 * hash(j), 0.3, pc(p, "#2e3820", "#020509"));
}
function drawWeeks(c: C2, p: Pal, t: number, L: LayerFn) {
  const ph = dayPh(t), dn = dayness(ph), cl = cloudAt(ph), rn = rainAt(ph), sh = sunH(ph);
  L(0.3);
  // sky (live): night navy -> dawn -> day -> dusk, greyed by cloud
  const top = lit(p) ? [lerp(40, 200, dn), lerp(44, 214, dn), lerp(70, 226, dn)] : [lerp(4, 22, dn), lerp(8, 36, dn), lerp(22, 66, dn)];
  const warm = gs(sh, 0.25) * (1 - cl), bot = lit(p) ? [lerp(60, 236, dn) + 30 * warm, lerp(64, 226, dn) + 6 * warm, lerp(84, 210, dn) - 20 * warm] : [lerp(10, 40, dn) + 30 * warm, lerp(14, 46, dn), lerp(30, 70, dn)];
  const grey = lit(p) ? 196 : 40, mix = (a: number[]) => a.map((v) => Math.round(lerp(v, grey * (0.4 + 0.6 * dn), cl * 0.6)));
  const tc = mix(top), bc = mix(bot), g = c.createLinearGradient(0, -300, 0, 1200); g.addColorStop(0, `rgb(${tc.join(",")})`); g.addColorStop(1, `rgb(${bc.join(",")})`); c.fillStyle = g; c.fillRect(-400, -400, 1900, 1700);
  // stars at night
  const nite = 1 - dn; if (nite > 0.05) for (let i = 0; i < 140; i++) { c.fillStyle = pc(p, `rgba(250,246,236,${0.6 * nite * (1 - cl)})`, `rgba(210,220,250,${0.8 * nite * (1 - cl)})`); c.fillRect(-300 + hash(i * 7.7) * 1700, -300 + hash(i * 3.1) * 1100, 2, 2); }
  // sun arc (day) and moon arc (night), moving fast
  const arc = (q: number): P2 => [lerp(-200, 1280, q), 950 - 900 * Math.sin(Math.PI * q)];
  const sq = fmod(ph - 0.25, 1) * 2, mq = fmod(ph - 0.75, 1) * 2;
  if (sq <= 1) { const [x, y] = arc(sq); if (DK(p)) glowDot(c, x, y, 260, 0.5 * (1 - cl * 0.7), "255,236,190"); c.fillStyle = pc(p, `rgba(255,252,236,${0.95 * (1 - cl * 0.6)})`, `rgba(255,236,200,${0.9 * (1 - cl * 0.6)})`); c.beginPath(); c.arc(x, y, 38, 0, TAU); c.fill(); }
  if (mq <= 1) { const [x, y] = arc(mq); if (DK(p)) glowDot(c, x, y, 160, 0.3 * (1 - cl * 0.7), "190,205,255"); c.fillStyle = pc(p, "rgba(246,244,232,0.9)", "rgba(220,228,250,0.9)"); c.beginPath(); c.arc(x, y, 26, 0.5, Math.PI + 0.8); c.arc(x - 9, y - 5, 22, Math.PI + 0.8, 0.5, true); c.fill(); }
  // clouds rushing across (time-lapse), thicker at the end
  for (let i = 0; i < 12; i++) { const x = fmod(hash(i * 3.3) * 1900 - (t - KA) * (900 + 400 * hash(i)), 1900) - 400, y = -100 + hash(i * 1.9) * 700; puff(c, p, x, y, 180 + 120 * hash(i), (0.25 + 0.5 * cl) * (0.6 + 0.4 * dn), "236,234,226", "60,70,96"); }
  // the canopy (cache) on top
  L(0.8); cached(c, p, "h19_canopy", -300, 600, 1700, 1400, 0.5, (k) => canopy(k, p));
  // mist rising out of the valleys at each dawn, birds at dawn/dusk, rain bursts (streaks), the ribbon on the branch
  const dawn = gs(fmod(ph, 1) - 0.27, 0.06) + 0.8 * sst(NCYC - 0.2, NCYC + 0.3, ph);
  fogBand(c, p, 1080, 120, (lit(p) ? 0.5 : 0.45) * (0.3 + dawn), t * 6, 3, -300, 1400);
  fogBand(c, p, 1220, 100, (lit(p) ? 0.4 : 0.4) * (0.2 + dawn), t * 4, 9, -300, 1400);
  for (let i = 0; i < 5; i++) { const q = fmod((t * 3 + i * 0.37), 1); flyer(c, lerp(-100, 1180, q), 700 + i * 30 + 20 * Math.sin(q * 9), 8, 0.5 + 0.5 * Math.sin(t * 15 + i), pc(p, "#2a2a24", "#02040a")); }
  if (rn > 0.02) { c.strokeStyle = pc(p, `rgba(80,90,96,${0.45 * rn})`, `rgba(150,170,210,${0.35 * rn})`); c.lineWidth = 1.6; c.beginPath(); for (let i = 0; i < 160; i++) { const x = hash(i * 2.7) * 1300 - 100, y = fmod(hash(i * 5.1) * 1900 + t * 2600, 1900) - 200; c.moveTo(x, y); c.lineTo(x - 8, y + 46); } c.stroke(); }
  ribbonRW(c, p, 300, 1066, 1.6, t * 3, 7, 1.2);
  L(1.25); fg(c, p, L, () => { for (let j = 0; j < 5; j++) leafS(c, 1100, 1700 + j * 40, 300, Math.PI + 0.6 + j * 0.15 + 0.05 * Math.sin(t * 2 + j), 50, p.fig); }, 9);
}
function weeksLights(t: number): Light[] {
  const ph = dayPh(t), dn = dayness(ph), cl = cloudAt(ph), sq = fmod(ph - 0.25, 1) * 2, mq = fmod(ph - 0.75, 1) * 2;
  const arc = (q: number): P2 => [lerp(-200, 1280, q), 950 - 900 * Math.sin(Math.PI * q)];
  const ls: Light[] = [spot(540, 500, 1400, 0.45 * dn * (1 - 0.4 * cl), DAWN), spot(540, 1300, 900, 0.2 * dn, DAWN)];
  if (sq <= 1) { const [x, y] = arc(sq); ls.push(spot(x, y, 900, 0.5 * (1 - cl * 0.7) * sst(0, 0.1, Math.min(sq, 1 - sq)), gs(sunH(ph), 0.4) > 0.5 ? DUSK : NOON)); }
  if (mq <= 1) { const [x, y] = arc(mq); ls.push(spot(x, y, 700, 0.18 * (1 - cl * 0.7), MOON)); }
  return ls;
}
function weeksShot(): Shot {
  return { name: "weeks", a: KA, b: KB, dust: 0.1, draw: (c, p, _u, t, L) => drawWeeks(c, p, t, L), lights: (_u, t) => weeksLights(t), amb: (_u, t) => 0.08 + 0.34 * dayness(dayPh(t)), cam: (_u, t) => ({ z: move(t, KA - 0.4, KB, 1.06, 1.14), cx: 540, cy: move(t, KA - 0.4, KB, 960, 930), rot: 0 }) };
}

/** hard cuts between shots: the sub-frames of the frame that straddles a boundary are all drawn by the earlier shot. */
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
void HELI; void H;
export type { RGB };
export const SHOTS_A: Shot[] = chain([hookShot(), whoShot(), goneShot(), searchShot(), weeksShot()], ["who", "search"]);
