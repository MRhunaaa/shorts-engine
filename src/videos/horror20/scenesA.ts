// Horror20 "Klinik Ditutup" (Tinta Suluh 17), shots A: hook, nurses, figures, since, rice. QUALITY v2 + analytics rules (moving frame 0, loop).
// TRUE REPORTS (Sinar Harian 7-8/5/2019, Harian Metro, mStar, The Rakyat Post, CodeBlue, PDT Hulu Selangor portal): Klinik Desa Gesir Tengah,
// Hulu Bernam, Hulu Selangor, a small single-storey government village clinic, was temporarily closed in early 2019. The community nurses
// were reported traumatised, afraid to work there even by day; they CLAIMED (didakwa) to have seen a black figure and an old woman since 2007,
// and rice grains were found scattered inside most mornings.
// NEVER DRAWN: no black figure, no old woman, no silhouette, face or ghost. ABSENCE ONLY: the locked door with the closure notice, empty waiting
// chairs, a flickering tube, a dark doorway with nothing in it, an empty plastic chair, rice grains on the floor tiles. Nurses are unnamed,
// side view (rig), never in face close-up; no real logos or letterheads.
// Every time comes from timeline.json via types.ts (CUE / SHOT_RANGE / breathPhase / cricketsOn / mist). In-shot hard cuts land on half
// frames (snap()); the frame straddling a hard shot boundary (hook->nurses, figures->since) is drawn by the earlier shot (chain());
// timeline.json dissolves (through dark) sit at the starts of figures, rice, ministry, reopen, question.
// Two passes (dark navy / lit woodcut paper) x light map; parallax L(depth); static scenery cached ONCE per pass (p.mode) offscreen; only
// living details are drawn per frame; deterministic hash() only. "figures" gets the amber "dakwaan" grade (in-shot), "since" a light one.
//
// LOOP HELPER (scenesB "question" must end on hook frame 0):
//   import * as A from "./scenesA";
//   A.drawClinicHook(c: C2, p: Pal, L: (depth: number) => void, t: number): void
//       t = the HOOK clock in seconds. Pass (t - QUESTION_END) so the last question frame draws t = 0 = hook frame 0. Negative t is safe:
//       motion is sin/fmod based; the padlock hand / click (CUE ditutup) and the flicker stutter (CUE gangguan) only act for t >= them.
//   A.hookLights(t: number): Light[]   A.HOOK_CAM0: Cam (= hookCam(0))   A.HOOK_AMB: number
// Also exported for scenesB: the clinic exterior (drawClinicExt), the waiting hall (drawHall), nurse(), the small life kit, cache helpers,
// amber(), cutsCam(), chain().
import { C2, Pal } from "../horror1/paint";
import { Shot, Light, Cam, RGB, SHOT_RANGE, CUE, MOON, NOON, DAWN, WARM, move, settle, breathPhase, cricketsOn, mist, W, H } from "./types";
import { lit, fg, fogBand, hash, clamp, lerp, gust } from "./kit";
import { sizeFor } from "./cast";
import { sideFigure } from "../shared/rig4";
import type { Joints, SidePose } from "./cast";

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
export const cone = (o: P2, aim: P2, w: number, i: number, col: RGB, beam = 0.8): Light => ({ k: "cone", ox: o[0], oy: o[1], tx: aim[0], ty: aim[1], w, r: w * 1.3, i, col, beam });
export const FONT = (px: number, wt = 800) => `${wt} ${Math.round(px * 10) / 10}px "DejaVu Sans", Arial, sans-serif`;
export const TUBE: RGB = [220, 242, 255], SODIUM: RGB = [255, 170, 92], SUNC: RGB = [255, 236, 200], BULB: RGB = [255, 196, 130];

export function poly(c: C2, pts: P2[]) { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); }
export function rr(c: C2, x: number, y: number, w: number, h: number, r: number) { c.beginPath(); c.roundRect(x, y, w, h, r); }
export function txt(c: C2, s: string, x: number, y: number, px: number, col: string, al: CanvasTextAlign = "left", wt = 700) { c.font = FONT(px, wt); c.textAlign = al; c.textBaseline = "middle"; c.fillStyle = col; c.fillText(s, x, y); }
export const INKL = (p: Pal, a = 1) => pc(p, `rgba(22,14,10,${0.55 * a})`, `rgba(0,0,0,${0.45 * a})`);
export const shade = (p: Pal, a = 0.42) => (lit(p) ? `rgba(26,16,10,${a})` : `rgba(0,0,0,${a * 0.9})`);
export const hi = (p: Pal, a = 1) => (lit(p) ? `rgba(255,248,222,${0.3 * a})` : `rgba(70,92,132,${0.22 * a})`);
const P2L = (a: P2, b: P2, k: number): P2 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];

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
export function puff(c: C2, p: Pal, x: number, y: number, r: number, a: number, lcol = "226,220,206", dcol = "96,104,124") {
  if (a <= 0.003) return; const col = lit(p) ? lcol : dcol, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${col},${clamp(a)})`); g.addColorStop(0.6, `rgba(${col},${clamp(a * 0.5)})`); g.addColorStop(1, `rgba(${col},0)`);
  c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r);
}
export function moth(c: C2, p: Pal, x: number, y: number, s: number, flap: number, rot = 0) {
  c.save(); c.translate(x, y); c.rotate(rot); c.fillStyle = pc(p, "#4a3a28", "#c8c6b0"); const wv = s * (0.3 + 0.7 * flap);
  c.beginPath(); c.ellipse(-wv * 0.55, 0, wv * 0.6, s * 0.42, 0.5, 0, TAU); c.ellipse(wv * 0.55, 0, wv * 0.6, s * 0.42, -0.5, 0, TAU); c.fill(); c.restore();
}
export function mothsAt(c: C2, p: Pal, x: number, y: number, r: number, n: number, t: number, seed: number, s = 5) {
  for (let m = 0; m < n; m++) { const a = t * (1.3 + 0.4 * hash(m + seed)) + m * 2.1 + seed, r0 = r * (0.5 + 0.5 * hash(m * 3.1 + seed)); moth(c, p, x + Math.cos(a) * r0, y + Math.sin(a * 1.3) * r0 * 0.7, s, 0.5 + 0.5 * Math.sin(t * 24 + m * 1.7), Math.sin(a) * 0.6); }
}
export function fireflies(c: C2, t: number, n: number, x0: number, x1: number, y0: number, y1: number, seed: number, amt = 1, r = 12) {
  for (let i = 0; i < n; i++) {
    const fx = x0 + hash(i * 3.1 + seed) * (x1 - x0) + 30 * Math.sin(t * 0.3 + i * 1.7), fy = y0 + hash(i * 5.3 + seed) * (y1 - y0) + 16 * Math.sin(t * 0.45 + i);
    const fa = amt * (0.15 + 0.85 * Math.pow(pos(Math.sin(t * 1.1 + i * 2.2 + seed)), 2)); glowDot(c, fx, fy, r, fa * 0.7, "214,255,160"); c.fillStyle = `rgba(235,255,190,${clamp(fa)})`; c.beginPath(); c.arc(fx, fy, 1.6, 0, TAU); c.fill();
  }
}
export function groundShadow(c: C2, p: Pal, x: number, y: number, rx: number, ry: number, a = 0.4) { c.fillStyle = shade(p, a); c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fill(); }
export function specks(c: C2, p: Pal, t: number, n: number, x0: number, x1: number, y0: number, y1: number, seed: number, a = 0.35) {
  for (let i = 0; i < n; i++) {
    const x = x0 + fmod(hash(i * 2.3 + seed) * (x1 - x0) + t * (4 + 6 * hash(i)), x1 - x0), y = y0 + fmod(hash(i * 4.1 + seed) * (y1 - y0) - t * (3 + 5 * hash(i * 1.3)), y1 - y0);
    c.fillStyle = pc(p, `rgba(255,250,235,${a * (0.5 + 0.5 * Math.sin(t * 1.3 + i))})`, `rgba(170,190,230,${a * 0.8 * (0.5 + 0.5 * Math.sin(t * 1.3 + i))})`); c.beginPath(); c.arc(x, y, 1 + 1.5 * hash(i * 7.7), 0, TAU); c.fill();
  }
}
export function leafS(c: C2, x: number, y: number, L: number, a: number, w: number, fill: string) {
  const ca = Math.cos(a), sa = Math.sin(a), nx = -sa, ny = ca; c.fillStyle = fill; c.beginPath(); c.moveTo(x, y);
  c.quadraticCurveTo(x + ca * L * 0.4 + nx * w, y + sa * L * 0.4 + ny * w, x + ca * L, y + sa * L); c.quadraticCurveTo(x + ca * L * 0.4 - nx * w, y + sa * L * 0.4 - ny * w, x, y); c.fill();
}
export function lalang(c: C2, x: number, y: number, h: number, sway: number, seed: number, col: string, lw = 1.5) {
  c.strokeStyle = col; c.lineWidth = lw; c.beginPath();
  for (let i = 0; i < 5; i++) { const a = (hash(seed * 3.1 + i) - 0.5) * 0.7 + sway, hh = h * (0.6 + 0.4 * hash(seed + i * 1.7)); c.moveTo(x + i * 3 - 6, y); c.quadraticCurveTo(x + i * 3 - 6 + Math.sin(a) * hh * 0.5, y - hh * 0.6, x + i * 3 - 6 + Math.sin(a) * hh, y - hh * Math.cos(a)); }
  c.stroke();
}
/** banana plant: pseudo-stem + broad torn leaves swaying */
export function banana(c: C2, p: Pal, x: number, y: number, h: number, sway: number, seed: number) {
  const stem = pc(p, "#6a7a46", "#060d18"), leaf = pc(p, "#5e7a3a", "#071222"), vein = pc(p, "rgba(30,40,14,0.5)", "rgba(0,0,0,0.5)");
  c.strokeStyle = stem; c.lineWidth = h * 0.06; c.beginPath(); c.moveTo(x, y); c.lineTo(x + h * 0.03, y - h * 0.62); c.stroke();
  for (let i = 0; i < 6; i++) {
    const a = -Math.PI / 2 + (i - 2.5) * 0.55 + sway * (0.6 + 0.5 * hash(seed + i)), L = h * (0.5 + 0.18 * hash(seed * 2 + i)), bx = x + h * 0.03, by = y - h * 0.6;
    const ex = bx + Math.cos(a) * L, ey = by + Math.sin(a) * L * 0.6 + L * 0.25 * Math.abs(Math.cos(a)), mx = (bx + ex) / 2, my = (by + ey) / 2 - L * 0.12, wd = L * 0.16;
    c.fillStyle = leaf; c.beginPath(); c.moveTo(bx, by); c.quadraticCurveTo(mx - wd * Math.sin(a), my - wd, ex, ey); c.quadraticCurveTo(mx + wd * Math.sin(a), my + wd * 0.6, bx, by); c.fill();
    c.strokeStyle = vein; c.lineWidth = 1.5; c.beginPath(); c.moveTo(bx, by); c.quadraticCurveTo(mx, my, ex, ey); for (let k = 1; k < 8; k++) { const q = k / 8, px = lerp(bx, ex, q), py = lerp(by, ey, q) - Math.sin(q * Math.PI) * L * 0.12; c.moveTo(px, py); c.lineTo(px + 8 * Math.cos(a + 1.3), py + wd * 0.8); } c.stroke();
  }
}
/** small gecko (cicak) on a wall: eased dart-and-stop, tail curl */
export function cicak(c: C2, p: Pal, x: number, y: number, s: number, ang: number, t: number) {
  c.save(); c.translate(x, y); c.rotate(ang); c.fillStyle = pc(p, "#8a7a5a", "#1a2236"); c.strokeStyle = c.fillStyle; c.lineWidth = s * 0.18;
  c.beginPath(); c.ellipse(0, 0, s, s * 0.28, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(s * 1.05, 0, s * 0.32, s * 0.22, 0, 0, TAU); c.fill();
  c.beginPath(); c.moveTo(-s * 0.9, 0); c.quadraticCurveTo(-s * 1.6, s * 0.3 * Math.sin(t * 1.7), -s * 2.2, s * 0.5 * Math.sin(t * 1.1 + 1)); c.stroke();
  c.lineWidth = s * 0.12; c.beginPath(); for (const [lx, ly] of [[0.5, 1], [-0.5, 1], [0.5, -1], [-0.5, -1]] as P2[]) { c.moveTo(lx * s, 0); c.lineTo(lx * s + s * 0.3 * Math.sign(lx), ly * s * 0.55); } c.stroke(); c.restore();
}
/** the stray cat: sits, tail sways, ear flicks, head turns (eased); eyes glint in the dark pass */
export function cat(c: C2, p: Pal, x: number, y: number, s: number, t: number, turn: number, glint = 0) {
  const col = pc(p, "#3a2e24", "#04070e"); c.fillStyle = col; c.strokeStyle = col;
  c.beginPath(); c.ellipse(x, y - s * 0.42, s * 0.36, s * 0.44, 0, 0, TAU); c.fill(); // body (sitting)
  c.beginPath(); c.ellipse(x + s * 0.18, y - s * 0.06, s * 0.3, s * 0.08, 0, 0, TAU); c.fill(); // paws
  const hx = x + s * 0.12 + s * 0.06 * turn, hy = y - s * 0.95; c.beginPath(); c.ellipse(hx, hy, s * 0.22, s * 0.19, 0, 0, TAU); c.fill();
  const ef = 0.15 * gs(fmod(t, 4.3) - 2.1, 0.08);
  poly(c, [[hx - s * 0.18, hy - s * 0.08], [hx - s * 0.14, hy - s * 0.36 - ef * s], [hx - s * 0.02, hy - s * 0.16]]); c.fill();
  poly(c, [[hx + s * 0.02, hy - s * 0.16], [hx + s * 0.14, hy - s * 0.36], [hx + s * 0.2, hy - s * 0.06]]); c.fill();
  const tw = Math.sin(t * 1.3) * 0.5 + 0.3 * Math.sin(t * 0.47); c.lineWidth = s * 0.08; c.beginPath(); c.moveTo(x - s * 0.3, y - s * 0.1);
  c.bezierCurveTo(x - s * 0.7, y, x - s * 0.8 + tw * s * 0.2, y - s * 0.4, x - s * 0.62 + tw * s * 0.35, y - s * 0.62 - tw * s * 0.1); c.stroke();
  if (DK(p) && glint > 0) { const blink = 1 - gs(fmod(t, 5.1) - 3.0, 0.07); for (const dx of [-0.08, 0.08]) { glowDot(c, hx + dx * s + s * 0.04 * turn, hy, s * 0.12, 0.7 * glint * blink, "200,255,210"); c.fillStyle = `rgba(220,255,220,${0.9 * glint * blink})`; c.beginPath(); c.arc(hx + dx * s + s * 0.04 * turn, hy, s * 0.03, 0, TAU); c.fill(); } }
}
/** amber "dakwaan" film grade + grain (types' tint has no amber): call last in draw() */
let GRAIN: HTMLCanvasElement | null = null;
function grainCv() {
  if (GRAIN) return GRAIN;
  const g = document.createElement("canvas"); g.width = 360; g.height = 640; const x = g.getContext("2d")!, im = x.createImageData(360, 640);
  for (let i = 0; i < im.data.length; i += 4) { const v = 128 + (hash(i * 0.0173 + 7.1) - 0.5) * 255; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; }
  x.putImageData(im, 0, 0); GRAIN = g; return g;
}
export function amber(c: C2, p: Pal, t: number, k = 1) {
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.filter = "none";
  if (lit(p)) { c.globalCompositeOperation = "multiply"; c.fillStyle = `rgb(255,${Math.round(255 - 40 * k)},${Math.round(255 - 95 * k)})`; c.fillRect(0, 0, W, H); }
  else { c.globalCompositeOperation = "lighter"; const lk = c.createRadialGradient(W * 0.5, H * 0.45, 0, W * 0.5, H * 0.45, 900); lk.addColorStop(0, `rgba(120,64,20,${(0.13 + 0.03 * Math.sin(t * 0.7)) * k})`); lk.addColorStop(1, "rgba(120,64,20,0)"); c.fillStyle = lk; c.fillRect(0, 0, W, H); }
  c.globalCompositeOperation = "source-over";
  const vg = c.createRadialGradient(W / 2, H * 0.48, H * 0.25, W / 2, H * 0.5, H * 0.7); vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, `rgba(12,4,0,${0.45 * k})`); c.fillStyle = vg; c.fillRect(0, 0, W, H);
  const f = Math.floor(t * 15), ox = Math.floor(hash(f * 1.7) * 300), oy = Math.floor(hash(f * 2.3) * 500);
  c.globalAlpha = 0.07 * k; c.globalCompositeOperation = "overlay"; c.drawImage(grainCv(), -ox, -oy, W + 900, H + 1500); c.globalAlpha = 1; c.globalCompositeOperation = "source-over";
  c.strokeStyle = pc(p, "rgba(40,20,10,0.22)", "rgba(0,0,0,0.3)"); c.lineWidth = 1.5; c.beginPath(); const hx = 120 + 30 * Math.sin(t * 0.4); c.moveTo(hx, 1540); c.quadraticCurveTo(hx + 20, 1600, hx - 10, 1660); c.stroke(); // film hair
  c.restore();
}

// ------------------------------------------------------------------ the nurses (unnamed): rig v4 woman (sideFigure) in a tunic + trouser
// uniform (blue), a pale tudung, white shoes, a blank name tag, a fob watch and a pen in the pocket. Never a face close-up: medium or wider.
export const NURSE = (p: Pal) => pc(p, "#4a6c96", p.fig);
const NCV = (p: Pal, a = 1) => pc(p, `rgba(228,212,178,${0.6 * a})`, `rgba(84,104,142,${0.3 * a})`);
export type NurseAct = "stand" | "worry";
export function nurse(c: C2, p: Pal, x: number, y: number, Hh: number, pose0: SidePose, t: number, o: { act?: NurseAct; seed?: number; shoes?: boolean; tag?: boolean } = {}): Joints {
  const d = pose0.dir ?? 1, u = Hh, sd = o.seed ?? 4, Wp = (fx: number, fy: number): P2 => [x + d * fx * u, y - fy * u];
  const look = { age: "adult" as const, hairStyle: "tudung" as const, fem: true, line: NCV(p, 1.4), hairFill: pc(p, "#2a3e5e", "#050a16") };
  const pose: SidePose = { idle: { t, seed: sd, amount: 0.8 } };
  if ((o.act ?? "worry") === "worry") { const wr = Math.sin(t * 1.25); Object.assign(pose, { head: 0.14, look: 0.04, gripF: "fist", gripB: "relaxed", curlB: 0.72, reachF: Wp(0.085, 0.71), reachB: Wp(0.095 + 0.005 * wr, 0.715 + 0.004 * Math.cos(t * 1.25)) }); }
  else Object.assign(pose, { gripF: "relaxed", gripB: "relaxed" });
  Object.assign(pose, pose0);
  const J = sideFigure(c, x, y, Hh, NURSE(p), look, pose);
  // tunic: hem across the thighs, front placket + buttons, breast pocket with a pen, collar
  const sh = J.sh, hp = J.hip, ax = hp[0] - sh[0], ay = hp[1] - sh[1], Lq = Math.hypot(ax, ay) || 1, nx = (ay / Lq) * d, ny = (-ax / Lq) * d; // normal toward her front
  const f = (k: number, w: number): P2 => [lerp(sh[0], hp[0], k) + nx * w * u, lerp(sh[1], hp[1], k) + ny * w * u];
  c.save(); c.lineCap = "round"; c.strokeStyle = NCV(p, 1.3); c.lineWidth = Math.max(1, 0.004 * u);
  c.beginPath(); const h0 = f(1.38, -0.075), h1 = f(1.38, 0.075); c.moveTo(h0[0], h0[1]); c.quadraticCurveTo((h0[0] + h1[0]) / 2, (h0[1] + h1[1]) / 2 + 0.012 * u, h1[0], h1[1]); c.stroke(); // hem
  c.beginPath(); const pl0 = f(0.05, 0.055), pl1 = f(1.3, 0.06); c.moveTo(pl0[0], pl0[1]); c.lineTo(pl1[0], pl1[1]); c.stroke(); // placket
  c.fillStyle = NCV(p, 1.4); for (let i = 0; i < 5; i++) { const q = f(0.15 + i * 0.24, 0.05); c.beginPath(); c.arc(q[0], q[1], Math.max(1, 0.0035 * u), 0, TAU); c.fill(); }
  c.beginPath(); const pk = f(0.3, 0.0), pk1 = f(0.3, 0.04); c.moveTo(pk[0], pk[1]); c.lineTo(pk1[0], pk1[1]); c.stroke(); // pocket
  c.strokeStyle = pc(p, "#1a2a5a", "#0a1020"); c.lineWidth = Math.max(1.5, 0.006 * u); c.beginPath(); const pn = f(0.27, 0.012); c.moveTo(pn[0], pn[1]); c.lineTo(pn[0], pn[1] - 0.03 * u); c.stroke(); // pen
  c.restore();
  if (o.shoes !== false && (pose.posture ?? "stand") === "stand" && pose.sit === undefined) for (const a of [J.LB.a, J.LF.a]) {
    c.fillStyle = pc(p, "#ece8dc", "#18223a"); c.beginPath(); c.ellipse(a[0] + d * 0.03 * u, a[1] + 0.024 * u, 0.042 * u, 0.017 * u, 0, 0, TAU); c.fill();
    c.strokeStyle = INKL(p, 0.7); c.lineWidth = Math.max(1, 0.0025 * u); c.stroke();
  }
  if (o.tag !== false) { // blank name tag + fob watch (no readable name)
    const q = f(0.22, 0.035);
    c.fillStyle = pc(p, "#f2eee2", "#2a3656"); c.fillRect(q[0] - 0.016 * u, q[1] - 0.005 * u, 0.032 * u, 0.01 * u);
    c.fillStyle = pc(p, "#d8d2c0", "#22304e"); c.beginPath(); c.arc(q[0] - d * 0.03 * u, q[1] + 0.03 * u + 0.002 * u * Math.sin(t * 1.4), 0.008 * u, 0, TAU); c.fill();
  }
  return J;
}

// ================================================================== CLINIC EXTERIOR (hook, question, rice, B reopen): single storey, green hip roof,
// "KLINIK DESA" board (no logo), glass double door with a folding steel grille in front, louvred windows, verandah, yard, low fence.
export const CL = { wl: 70, wr: 1010, eave: 652, base: 1150, ridge: 470, dl: 420, dr: 660, dt: 792, db: 1146, wy0: 800, wy1: 1010, tubeY: 814 };
function extFar(k: C2, p: Pal) {
  const g = k.createLinearGradient(0, -400, 0, 1000); g.addColorStop(0, pc(p, "#b8b6a4", "#060b18")); g.addColorStop(0.6, pc(p, "#d2ccb6", "#101c34")); g.addColorStop(1, pc(p, "#ddd4bc", "#18284a")); k.fillStyle = g; k.fillRect(-300, -400, 1680, 1500);
  k.fillStyle = pc(p, "#8e9480", "#0c1628"); k.beginPath(); k.moveTo(-300, 760); for (let x = -300; x <= 1380; x += 40) k.lineTo(x, 610 - 70 * Math.sin(x * 0.004 + 1) - 30 * Math.sin(x * 0.013)); k.lineTo(1380, 1100); k.lineTo(-300, 1100); k.fill(); // far hill (Titiwangsa foothills)
  for (let i = 0; i < 46; i++) { const x = -300 + hash(i * 3.7) * 1680, y = 640 + hash(i * 1.9) * 120, r = 50 + 60 * hash(i * 5.3); k.fillStyle = pc(p, ["#6e7a5a", "#5e6a4c", "#7a8462"][i % 3], ["#081222", "#070f1e", "#0a1526"][i % 3]); k.beginPath(); k.arc(x, y, r, 0, TAU); k.fill(); } // rubber tree crowns
  k.strokeStyle = pc(p, "#4a4a38", "#050b16"); k.lineWidth = 7; k.beginPath(); for (let i = 0; i < 18; i++) { const x = -260 + i * 95 + 30 * hash(i); k.moveTo(x, 1100); k.lineTo(x + 10 * Math.sin(i), 680 + 40 * hash(i * 2)); } k.stroke(); // trunks
  for (let i = 0; i < 10; i++) { const x = -250 + i * 170 + 40 * hash(i * 9); k.strokeStyle = pc(p, "#5a5a44", "#060c18"); k.lineWidth = 9; k.beginPath(); k.moveTo(x, 1000); k.quadraticCurveTo(x + 20, 700, x + 6, 470); k.stroke(); } // coconut trunks
}
function extMid(k: C2, p: Pal) {
  const { wl, wr, eave, base, ridge, dl, dr, dt, db, wy0, wy1 } = CL;
  // yard + drain + grass edges (from the base down to the bottom)
  const yg = k.createLinearGradient(0, base, 0, 2120); yg.addColorStop(0, pc(p, "#b4ac94", "#0e1628")); yg.addColorStop(0.4, pc(p, "#a49c84", "#0c1424")); yg.addColorStop(1, pc(p, "#8e866e", "#09101e")); k.fillStyle = yg; k.fillRect(-300, base, 1680, 1000);
  k.strokeStyle = pc(p, "rgba(60,50,36,0.28)", "rgba(0,0,0,0.3)"); k.lineWidth = 2; k.beginPath(); for (let i = 0; i < 9; i++) { const y = 1300 + i * 90 + i * i * 6; k.moveTo(-300, y); k.lineTo(1380, y + 10 * Math.sin(i)); } for (let i = -6; i < 16; i++) { k.moveTo(540 + i * 70, 1250); k.lineTo(540 + i * 160, 2120); } k.stroke(); // concrete slabs
  for (let i = 0; i < 40; i++) { k.fillStyle = pc(p, "rgba(70,60,40,0.2)", "rgba(0,0,0,0.25)"); k.beginPath(); k.ellipse(-200 + hash(i * 4.1) * 1480, 1300 + hash(i * 2.3) * 800, 20 + 60 * hash(i), 6 + 14 * hash(i * 3), 0, 0, TAU); k.fill(); } // stains, oil
  k.fillStyle = pc(p, "#5e5848", "#04080f"); k.fillRect(-300, 1236, 1680, 22); k.fillStyle = pc(p, "#7e7866", "#0a1220"); for (let x = -300; x < 1380; x += 26) k.fillRect(x, 1238, 14, 18); // drain + grate
  for (let i = 0; i < 70; i++) { const x = -260 + hash(i * 5.7) * 1620; lalang(k, x, 1262 + 6 * hash(i), 14 + 16 * hash(i * 2), (hash(i * 3) - 0.5) * 0.5, i + 40, pc(p, "#6e7a44", "#0a1626"), 1.4); }
  for (let i = 0; i < 90; i++) { k.fillStyle = pc(p, ["#9a7a48", "#7e6238", "#b0905a"][i % 3], "#0b1020"); k.beginPath(); k.ellipse(-200 + hash(i * 1.37) * 1480, 1290 + hash(i * 2.71) * 820, 8, 3.5, hash(i) * 3, 0, TAU); k.fill(); } // fallen leaves
  // yard life-traces: tyre tracks, weeds in the slab joints, a coconut husk, a plastic bag, a broken pot, a hose coil, a painted line
  k.strokeStyle = pc(p, "rgba(70,60,44,0.3)", "rgba(0,0,0,0.32)"); k.lineWidth = 16; k.beginPath(); k.moveTo(-300, 1500); k.bezierCurveTo(200, 1420, 700, 1700, 1380, 1560); k.moveTo(-300, 1580); k.bezierCurveTo(200, 1500, 700, 1780, 1380, 1640); k.stroke();
  for (let i = 0; i < 9; i++) { const y = 1300 + i * 90 + i * i * 6; for (let j = 0; j < 5; j++) lalang(k, -200 + hash(i * 7 + j) * 1480, y + 2, 10 + 10 * hash(i + j * 3), (hash(j) - 0.5) * 0.6, i * 9 + j, pc(p, "#6e7a44", "#0a1626"), 1.2); }
  k.fillStyle = pc(p, "#7a5a36", "#0c0e18"); k.beginPath(); k.ellipse(300, 1470, 34, 22, 0.4, 0, TAU); k.fill(); k.strokeStyle = INKL(p, 0.5); k.lineWidth = 1.5; k.beginPath(); for (let i = 0; i < 6; i++) { k.moveTo(275 + i * 8, 1455); k.lineTo(285 + i * 8, 1488); } k.stroke();
  k.fillStyle = pc(p, "rgba(236,236,226,0.75)", "rgba(60,76,110,0.6)"); poly(k, [[640, 1540], [700, 1528], [712, 1556], [668, 1570], [644, 1562]]); k.fill();
  k.fillStyle = pc(p, "#a05a3a", "#120e1a"); poly(k, [[860, 1420], [900, 1416], [892, 1446], [866, 1448]]); k.fill(); poly(k, [[910, 1440], [934, 1432], [940, 1452]]); k.fill();
  k.strokeStyle = pc(p, "#3e6a4a", "#06101c"); k.lineWidth = 6; for (let i = 0; i < 4; i++) { k.beginPath(); k.ellipse(140, 1330, 50 - i * 6, 18 - i * 2, 0, 0, TAU); k.stroke(); }
  k.strokeStyle = pc(p, "rgba(236,228,190,0.5)", "rgba(60,70,90,0.4)"); k.lineWidth = 8; k.beginPath(); k.moveTo(420, 1300); k.lineTo(360, 1660); k.stroke();
  // verandah, step, pillars
  k.fillStyle = pc(p, "#c2baa4", "#121a2c"); k.fillRect(10, base, 1060, 38); k.fillStyle = pc(p, "#9a927c", "#0a101e"); k.fillRect(0, base + 38, 1080, 34);
  k.strokeStyle = INKL(p, 0.5); k.lineWidth = 2; k.beginPath(); for (let x = 10; x < 1070; x += 60) { k.moveTo(x, base); k.lineTo(x - 8, base + 38); } k.moveTo(10, base + 38); k.lineTo(1070, base + 38); k.stroke();
  // wall
  const wg = k.createLinearGradient(0, eave, 0, base); wg.addColorStop(0, pc(p, "#d6ceb4", "#0c1322")); wg.addColorStop(1, pc(p, "#e4dcc4", "#111a2c")); k.fillStyle = wg; k.fillRect(wl, eave, wr - wl, base - eave);
  k.fillStyle = pc(p, "#7aa294", "#0a1624"); k.fillRect(wl, 1062, wr - wl, base - 1062); k.fillStyle = pc(p, "#4e7a6a", "#06101c"); k.fillRect(wl, 1058, wr - wl, 6); // green dado
  for (let i = 0; i < 18; i++) { const x = wl + hash(i * 7.7) * (wr - wl); const g = k.createLinearGradient(0, eave, 0, eave + 300); g.addColorStop(0, pc(p, "rgba(90,70,40,0.28)", "rgba(0,0,0,0.3)")); g.addColorStop(1, "rgba(0,0,0,0)"); k.fillStyle = g; k.fillRect(x, eave + 20, 5 + 14 * hash(i), 200 + 200 * hash(i * 3)); } // rain streaks
  // roster vent blocks above the windows
  for (const [x0, x1] of [[110, 360], [720, 970]] as P2[]) for (let x = x0; x < x1; x += 42) { k.fillStyle = pc(p, "#c8c0a8", "#0e1626"); k.fillRect(x, 700, 38, 38); k.fillStyle = pc(p, "#3a3428", "#03060c"); k.beginPath(); k.arc(x + 19, 719, 12, 0, TAU); k.fill(); k.fillStyle = pc(p, "#c8c0a8", "#0e1626"); k.fillRect(x + 17, 703, 4, 32); k.fillRect(x + 3, 717, 32, 4); }
  // windows (louvred glass + grille), dim interior behind
  for (const [x0, x1, s] of [[110, 360, 1], [720, 970, 2]] as [number, number, number][]) {
    const ig = k.createLinearGradient(0, wy0, 0, wy1); ig.addColorStop(0, pc(p, "#7e8a82", "#0a1422")); ig.addColorStop(1, pc(p, "#5e665e", "#070e1a")); k.fillStyle = ig; k.fillRect(x0, wy0, x1 - x0, wy1 - wy0);
    if (s === 1) for (let i = 0; i < 4; i++) { const cx = x0 + 30 + i * 58; k.fillStyle = pc(p, i % 2 ? "#c06a3a" : "#4a6a9a", "#0e1830"); rr(k, cx, 950, 46, 34, 8); k.fill(); k.fillRect(cx + 4, 984, 38, 6); } // more waiting chairs
    else { k.fillStyle = pc(p, "#a49a82", "#0e1626"); k.fillRect(x0 + 10, 930, 230, 80); k.fillStyle = pc(p, "#d8d4c4", "#1a2438"); k.fillRect(x0 + 40, 880, 50, 40); k.fillRect(x0 + 120, 860, 70, 60); } // counter + boxes
    k.strokeStyle = pc(p, "rgba(230,236,232,0.55)", "rgba(80,110,150,0.4)"); k.lineWidth = 3; k.beginPath(); for (let y = wy0 + 12; y < wy1; y += 22) { k.moveTo(x0, y); k.lineTo(x1, y - 4); } k.stroke(); // louvre blades
    k.strokeStyle = pc(p, "#4a4640", "#03060c"); k.lineWidth = 5; k.beginPath(); for (let x = x0 + 25; x < x1; x += 32) { k.moveTo(x, wy0); k.lineTo(x, wy1); } k.moveTo(x0, (wy0 + wy1) / 2); k.lineTo(x1, (wy0 + wy1) / 2); k.stroke(); // grille
    k.strokeStyle = pc(p, "#8a8270", "#141c2e"); k.lineWidth = 9; k.strokeRect(x0, wy0, x1 - x0, wy1 - wy0); k.fillStyle = pc(p, "#b8b09a", "#141c2e"); k.fillRect(x0 - 10, wy1 + 4, x1 - x0 + 20, 12); // frame + sill
  }
  // door opening: the waiting room inside (pale green wall, notice board, clock, chairs, floor)
  const dg = k.createLinearGradient(0, dt, 0, db); dg.addColorStop(0, pc(p, "#a8b4a0", "#0e1a2a")); dg.addColorStop(1, pc(p, "#8e9a86", "#0b1524")); k.fillStyle = dg; k.fillRect(dl, dt, dr - dl, db - dt);
  k.fillStyle = pc(p, "#b8ae94", "#0e1626"); k.fillRect(dl, 1100, dr - dl, db - 1100); k.strokeStyle = INKL(p, 0.35); k.lineWidth = 1.5; k.beginPath(); for (let x = dl; x < dr; x += 30) { k.moveTo(x, 1100); k.lineTo(x - 6, db); } k.stroke(); // floor tiles
  k.fillStyle = pc(p, "#8a6a44", "#0c1220"); k.fillRect(dl + 150, 840, 60, 50); for (let i = 0; i < 5; i++) { k.fillStyle = pc(p, "#ece6d4", "#1c2640"); k.fillRect(dl + 155 + (i % 3) * 18, 845 + Math.floor(i / 3) * 22, 14, 18); } // notice board
  for (let i = 0; i < 3; i++) { const cx = dl + 24 + i * 66; k.fillStyle = pc(p, i === 1 ? "#c06a3a" : "#4a6a9a", "#101a30"); rr(k, cx, 1040, 54, 40, 9); k.fill(); rr(k, cx + 6, 1010, 42, 36, 8); k.fill(); k.strokeStyle = pc(p, "#3a3a38", "#03060c"); k.lineWidth = 4; k.beginPath(); k.moveTo(cx + 10, 1080); k.lineTo(cx + 8, 1100); k.moveTo(cx + 44, 1080); k.lineTo(cx + 46, 1100); k.stroke(); } // empty plastic waiting chairs
  k.strokeStyle = pc(p, "#5a5a56", "#04070e"); k.lineWidth = 5; k.beginPath(); k.moveTo(dl + 14, 1082); k.lineTo(dl + 214, 1082); k.stroke(); // chair beam
  // door frame + aluminium transom
  k.strokeStyle = pc(p, "#8e8a80", "#1a2236"); k.lineWidth = 12; k.strokeRect(dl, dt, dr - dl, db - dt); k.lineWidth = 6; k.beginPath(); k.moveTo(dl, dt + 18); k.lineTo(dr, dt + 18); k.stroke();
  // "KLINIK DESA" board (plain text, no logo)
  k.fillStyle = pc(p, "#2e5a40", "#081420"); k.fillRect(388, 690, 304, 64); k.fillStyle = pc(p, "#f2eee0", "#1e2a44"); k.fillRect(396, 698, 288, 48);
  txt(k, "KLINIK DESA", 540, 723, 38, pc(p, "#1e4a30", "#2e4a6a"), "center", 900);
  k.strokeStyle = pc(p, "#5a5040", "#04070e"); k.lineWidth = 3; k.beginPath(); k.moveTo(420, 690); k.lineTo(430, eave + 4); k.moveTo(660, 690); k.lineTo(650, eave + 4); k.stroke();
  // pillars
  for (const x of [22, 1020]) { k.fillStyle = pc(p, "#d0c8b0", "#0e1626"); k.fillRect(x, eave, 40, base - eave + 4); k.fillStyle = shade(p, 0.25); k.fillRect(x + 26, eave, 14, base - eave); k.fillStyle = pc(p, "#7aa294", "#0a1624"); k.fillRect(x, 1062, 40, base - 1058); }
  // aircon compressor, downpipe, electric meter, a tap + pail, flower pots on the verandah, a shoe rack
  k.fillStyle = pc(p, "#c4c0b2", "#121a2c"); k.fillRect(860, 1066, 110, 74); k.strokeStyle = INKL(p, 0.6); k.lineWidth = 2; k.beginPath(); k.arc(900, 1103, 26, 0, TAU); for (let i = 0; i < 6; i++) { k.moveTo(940, 1076 + i * 10); k.lineTo(964, 1076 + i * 10); } k.stroke();
  k.strokeStyle = pc(p, "#8a8476", "#0c1424"); k.lineWidth = 10; k.beginPath(); k.moveTo(1000, eave + 10); k.lineTo(1000, base + 30); k.stroke();
  k.fillStyle = pc(p, "#d8d4c6", "#141c30"); k.fillRect(80, 760, 34, 40); k.fillStyle = pc(p, "#3a3a38", "#04070e"); k.beginPath(); k.arc(97, 778, 8, 0, TAU); k.fill();
  for (const [x, s] of [[150, 1], [330, 2], [740, 3], [690, 4]] as P2[]) { k.fillStyle = pc(p, "#a05a3a", "#120e1a"); poly(k, [[x - 22, base - 2], [x + 22, base - 2], [x + 16, base + 34], [x - 16, base + 34]]); k.fill();
    for (let i = 0; i < 9; i++) leafS(k, x, base, 30 + 24 * hash(s * 9 + i), -Math.PI / 2 + (i - 4) * 0.32, 7, pc(p, "#5e7a3a", "#081424")); }
  k.fillStyle = pc(p, "#6a5a44", "#0a0e1a"); k.fillRect(220, 1110, 110, 8); k.fillRect(220, 1132, 110, 8); k.fillRect(222, 1110, 6, 40); k.fillRect(322, 1110, 6, 40); // shoe rack (empty)
  // roof: hip roof, green metal tiles, fascia + gutter
  k.fillStyle = pc(p, "#5a8460", "#0a1624"); poly(k, [[0, eave + 4], [300, ridge], [780, ridge], [1080, eave + 4]]); k.fill();
  k.strokeStyle = pc(p, "rgba(20,40,24,0.55)", "rgba(0,0,0,0.5)"); k.lineWidth = 2.5; k.beginPath();
  for (let i = 1; i < 9; i++) { const y = ridge + (eave - ridge) * (i / 9), hw = 240 + (300 * i) / 9; k.moveTo(540 - hw, y); k.lineTo(540 + hw, y); }
  for (let i = 0; i < 26; i++) { const q = i / 25, xt = lerp(300, 780, q), xb = lerp(20, 1060, q); k.moveTo(xt, ridge); k.lineTo(xb, eave); } k.stroke();
  k.fillStyle = pc(p, "#406a48", "#071220"); poly(k, [[0, eave + 4], [300, ridge], [312, ridge], [30, eave + 4]]); k.fill(); poly(k, [[1080, eave + 4], [780, ridge], [768, ridge], [1050, eave + 4]]); k.fill(); // hips
  k.fillStyle = pc(p, "#3e6a4a", "#06101c"); k.fillRect(-10, eave, 1100, 22); k.fillStyle = pc(p, "#8a8a80", "#0e1626"); k.fillRect(-10, eave + 22, 1100, 8); // fascia + gutter
  k.fillStyle = pc(p, "rgba(60,90,60,0.6)", "rgba(0,0,0,0.4)"); for (let i = 0; i < 30; i++) { k.beginPath(); k.ellipse(hash(i * 2.2) * 1080, ridge + 20 + hash(i * 3.9) * (eave - ridge - 30), 20 + 30 * hash(i), 6, 0, 0, TAU); k.fill(); } // moss / rust patches
  // lamp post (right)
  k.strokeStyle = pc(p, "#5a5a54", "#060c18"); k.lineWidth = 10; k.beginPath(); k.moveTo(1050, 1300); k.lineTo(1050, 520); k.quadraticCurveTo(1050, 480, 990, 486); k.stroke(); k.fillStyle = pc(p, "#4a4a44", "#050a14"); poly(k, [[960, 480], [1010, 476], [1002, 500], [966, 500]]); k.fill();
  // hibiscus bush right, fern clump left
  for (let i = 0; i < 40; i++) { const a = hash(i * 3.3) * Math.PI, r = 30 + 90 * hash(i * 1.7); leafS(k, 960 + Math.cos(a) * r * 0.9, 1240 - Math.sin(a) * r, 30, a + Math.PI, 10, pc(p, "#4e6a34", "#061020")); }
  for (let i = 0; i < 7; i++) { k.fillStyle = pc(p, "#c43a3a", "#1a0e18"); k.beginPath(); k.arc(900 + hash(i * 5.5) * 140, 1150 + hash(i * 2.9) * 70, 9, 0, TAU); k.fill(); }
}
/** low fence posts + chain-link along the bottom (foreground, blurred a little) */
function extFence(k: C2, p: Pal) {
  k.strokeStyle = pc(p, "#5a5a50", "#050a14"); k.lineWidth = 12; k.beginPath(); for (let x = -180; x < 1300; x += 260) { k.moveTo(x, 2120); k.lineTo(x, 1660); } k.stroke();
  k.lineWidth = 6; k.beginPath(); k.moveTo(-300, 1672); k.lineTo(1380, 1662); k.stroke();
  k.strokeStyle = pc(p, "rgba(70,70,64,0.55)", "rgba(20,30,50,0.6)"); k.lineWidth = 2; k.beginPath(); for (let x = -300; x < 1380; x += 30) { k.moveTo(x, 1672); k.lineTo(x + 120, 2120); k.moveTo(x + 120, 1672); k.lineTo(x, 2120); } k.stroke();
  for (let i = 0; i < 40; i++) lalang(k, -250 + hash(i * 3.1) * 1600, 2000 + 60 * hash(i), 60 + 60 * hash(i * 2), (hash(i) - 0.5) * 0.6, i + 300, pc(p, "#5e6a3a", "#071020"), 3);
}
/** the notice taped on the glass: "DITUTUP SEMENTARA" (plain A4, no letterhead). lift 0..1 = peeled off (reopen) */
export function notice(c: C2, p: Pal, t: number, peel = 0, gone = 0) {
  if (gone >= 1) return;
  const x = 462, y = 852, w = 156, h = 140, fl = 4 * Math.sin(t * 2.1) + 2 * Math.sin(t * 5.3);
  c.save(); c.translate(x + w, y); c.rotate(-0.03 - 0.5 * peel); c.translate(-(x + w), -y); c.globalAlpha = 1 - gone;
  c.fillStyle = pc(p, "#f6f2e6", "#7a8aa8"); poly(c, [[x, y], [x + w, y], [x + w, y + h], [x + 10 + 30 * peel, y + h - fl * (1 + 4 * peel)], [x, y + h - 14 - fl]]); c.fill();
  c.fillStyle = pc(p, "rgba(220,214,190,0.9)", "rgba(80,96,130,0.8)"); c.fillRect(x + 4, y - 6, 30, 14); c.fillRect(x + w - 34, y - 6, 30, 14); // tape
  txt(c, "DITUTUP", x + w / 2, y + 40, 27, pc(p, "#b4141a", "#c83a40"), "center", 900);
  txt(c, "SEMENTARA", x + w / 2, y + 74, 19, pc(p, "#1a1410", "#0a0e1a"), "center", 900);
  c.fillStyle = pc(p, "rgba(30,24,20,0.5)", "rgba(10,14,26,0.6)"); for (let i = 0; i < 4; i++) c.fillRect(x + 18, y + 96 + i * 9, (w - 36) * (0.5 + 0.5 * hash(i * 3.3)), 3); // unreadable small print
  c.restore();
}
/** folding steel grille gate across the door: open 0..1 (folds to the left) */
export function grille(c: C2, p: Pal, open: number) {
  const { dl, dr, dt, db } = CL, x0 = dl + 6, x1 = lerp(dr - 6, dl + 22, open), n = 8, step = (x1 - x0) / n;
  c.strokeStyle = pc(p, "#3e3c36", "#02050b"); c.lineWidth = 6; c.beginPath(); c.moveTo(dl, dt + 26); c.lineTo(dr, dt + 26); c.moveTo(dl, db - 6); c.lineTo(dr, db - 6); c.stroke(); // rails
  c.lineWidth = 5; c.beginPath(); for (let i = 0; i <= n; i++) { const x = x0 + i * step; c.moveTo(x, dt + 26); c.lineTo(x, db - 6); } c.stroke();
  c.lineWidth = 2.5; c.beginPath(); for (let i = 0; i < n; i++) { const xa = x0 + i * step, xb = xa + step; for (let j = 0; j < 4; j++) { const ya = dt + 26 + j * ((db - dt - 32) / 4), yb = ya + (db - dt - 32) / 4; c.moveTo(xa, ya); c.lineTo(xb, yb); c.moveTo(xb, ya); c.lineTo(xa, yb); } } c.stroke(); // scissor lattice
  c.strokeStyle = pc(p, "rgba(255,240,210,0.25)", "rgba(90,110,150,0.35)"); c.lineWidth = 1.5; c.beginPath(); for (let i = 0; i <= n; i++) { const x = x0 + i * step + 2; c.moveTo(x, dt + 26); c.lineTo(x, db - 6); } c.stroke(); // highlights
  c.fillStyle = pc(p, "#3e3c36", "#02050b"); c.fillRect(x1 - 4, dt + 20, 12, db - dt - 20); c.fillRect(dr - 12, dt + 20, 14, db - dt - 20); // lock stiles
}
/** padlock + chain at the grille lock stile. shut 0..1 (shackle down), swing (rad) */
export function padlock(c: C2, p: Pal, x: number, y: number, shut: number, swing: number) {
  c.save(); c.translate(x, y); c.rotate(swing);
  c.strokeStyle = pc(p, "#8a8678", "#2a3654"); c.lineWidth = 5; c.beginPath(); c.arc(0, -18 - 14 * (1 - shut), 12, Math.PI, 0); c.lineTo(12, -18 + 4 - 14 * (1 - shut) * 0.2); c.moveTo(-12, -18 - 14 * (1 - shut)); c.lineTo(-12, -14); c.stroke(); // shackle
  c.fillStyle = pc(p, "#b89a4a", "#3a3a40"); rr(c, -18, -18, 36, 32, 6); c.fill(); c.strokeStyle = INKL(p, 0.8); c.lineWidth = 2; c.stroke();
  c.fillStyle = pc(p, "#3a2e1a", "#05070c"); c.beginPath(); c.arc(0, -4, 4, 0, TAU); c.fill(); c.fillRect(-1.5, -4, 3, 10);
  c.fillStyle = pc(p, "rgba(255,240,200,0.4)", "rgba(150,170,210,0.4)"); c.fillRect(-14, -15, 6, 24);
  c.restore();
}
/** chain links hanging from the stile */
function chainLinks(c: C2, p: Pal, x: number, y: number, t: number) {
  c.strokeStyle = pc(p, "#7a7668", "#26304a"); c.lineWidth = 3;
  for (let i = 0; i < 7; i++) { const sw = 3 * Math.sin(t * 1.2 + i * 0.4), lx = x - 14 + i * 4 + sw * (i / 7), ly = y - 40 + i * 9; c.beginPath(); c.ellipse(lx, ly, i % 2 ? 3 : 6, i % 2 ? 6 : 3, 0, 0, TAU); c.stroke(); }
}
/** a sleeved forearm + hand (uniform blue, white cuff) reaching in from the right to squeeze the padlock shut: k 0..1 in, sq = squeeze */
function lockHand(c: C2, p: Pal, x: number, y: number, k: number, sq: number) {
  if (k <= 0.001) return;
  const wx = lerp(x + 520, x + 46, k), wy = lerp(y + 40, y + 2, k), ex = wx + 430, ey = wy + 70, skin = pc(p, "#4a3426", "#04070e");
  c.fillStyle = NURSE(p); poly(c, [[wx + 20, wy - 19], [ex, ey - 30], [ex + 60, ey + 40], [ex, ey + 34], [wx + 20, wy + 19]]); c.fill(); // sleeve, tapering to the wrist
  c.strokeStyle = pc(p, "rgba(228,212,178,0.55)", "rgba(84,104,142,0.35)"); c.lineWidth = 2; c.beginPath(); for (let i = 0; i < 3; i++) { const q = 0.35 + i * 0.18; c.moveTo(lerp(wx, ex, q), lerp(wy, ey, q) - 18 - 6 * q); c.quadraticCurveTo(lerp(wx, ex, q) + 14, lerp(wy, ey, q), lerp(wx, ex, q) + 4, lerp(wy, ey, q) + 18 + 6 * q); } c.stroke(); // folds
  c.fillStyle = pc(p, "#ece6d6", "#1a2440"); poly(c, [[wx + 14, wy - 20], [wx + 34, wy - 22], [wx + 34, wy + 22], [wx + 14, wy + 20]]); c.fill(); // cuff
  c.fillStyle = skin; c.beginPath(); c.ellipse(wx - 6, wy + 2, 26, 17, 0.12, 0, TAU); c.fill(); // back of the hand
  c.strokeStyle = skin; c.lineCap = "round"; c.lineWidth = 9; c.beginPath();
  for (let i = 0; i < 4; i++) { const fy = wy - 8 + i * 7; c.moveTo(wx - 22, fy); c.quadraticCurveTo(wx - 44 + 4 * sq, fy + 2, wx - 40 + 6 * sq, fy + 14 + 2 * i); } // fingers curled round the lock
  c.moveTo(wx - 14, wy - 14); c.quadraticCurveTo(wx - 30, wy - 30 + 8 * sq, wx - 38 + 4 * sq, wy - 24 + 10 * sq); c.stroke(); // thumb on the shackle
  c.lineCap = "butt";
}
export type ExtOpt = { night: boolean; grilleOpen: number; peel: number; gone: number; lockShut: number; lockSwing: number; leaf: number; tube: number; catTurn: number };
/** the clinic exterior, any time of day: far (0.6), mid (1), fence (1.25). Living details drawn per frame. */
export function drawClinicExt(c: C2, p: Pal, L: LayerFn, t: number, o: ExtOpt) {
  const g0 = gust(t), fl = o.tube, n = o.night ? 1 : 0;
  L(0.6); cached(c, p, "h20_ext_far", -300, -400, 1680, 1500, 0.45, (k) => extFar(k, p));
  if (DK(p) && n) { for (let i = 0; i < 34; i++) { const tw = 0.3 + 0.7 * Math.pow(0.5 + 0.5 * Math.sin(t * (0.8 + hash(i) * 1.5) + i * 2.3), 2); c.fillStyle = `rgba(220,228,255,${0.7 * tw})`; c.beginPath(); c.arc(-100 + hash(i * 4.3) * 1280, -200 + hash(i * 2.9) * 640, 1 + 1.4 * hash(i * 7), 0, TAU); c.fill(); }
    glowDot(c, 830, 150, 260, 0.35, "200,215,255"); c.fillStyle = "rgba(232,236,250,0.95)"; c.beginPath(); c.arc(830, 150, 34, 0, TAU); c.fill(); c.fillStyle = "rgba(10,18,36,0.9)"; c.beginPath(); c.arc(846, 142, 32, 0, TAU); c.fill(); } // stars, crescent
  if (!n) { for (let i = 0; i < 5; i++) { const x = fmod(hash(i * 2.1) * 1600 + t * 9 * (0.6 + 0.4 * hash(i)), 1700) - 300; puff(c, p, x, 40 + i * 70, 170 + 60 * hash(i), 0.35, "246,242,230", "60,74,104"); } } // day clouds
  for (let i = 0; i < 2 + 3 * (1 - n); i++) { const q = fmod(t / (9 + 3 * i) + hash(i * 4.4), 1), bx = lerp(-150, 1250, q), by = 200 + 120 * hash(i * 3) + 30 * Math.sin(q * 9), fl0 = Math.sin(t * (n ? 11 : 7) + i) * 7; c.strokeStyle = pc(p, "#2a2620", "#03060c"); c.lineWidth = 2.5; c.beginPath(); c.moveTo(bx - 10, by - fl0); c.lineTo(bx, by); c.lineTo(bx + 10, by - fl0); c.stroke(); } // bats at night / swifts by day
  for (let i = 0; i < 12; i++) { const x = -60 + hash(i * 7.1) * 1200, y = 600 + hash(i * 4.3) * 120, a = 0.35 * Math.sin(t * 0.9 + i) * (0.5 + g0); leafS(c, x, y, 34, -Math.PI / 2 + a + (hash(i) - 0.5), 9, pc(p, "#6a7a52", "#081424")); } // crown leaves stirring
  fogBand(c, p, 860, 110, (lit(p) ? 0.18 : 0.28) * (0.6 + 0.6 * mist(t)), t, 11, -300, 1380);
  L(1); cached(c, p, "h20_ext_mid", -300, 300, 1680, 1820, 0.5, (k) => extMid(k, p));
  const { dl, dr, dt, db, tubeY } = CL;
  // inside the door: the tube (emissive at night), moths on it, its light on the floor and chairs
  c.fillStyle = pc(p, "#f4f2ea", `rgba(${Math.round(110 + 140 * fl)},${Math.round(130 + 120 * fl)},${Math.round(150 + 100 * fl)},1)`); rr(c, dl + 40, tubeY - 6, dr - dl - 80, 11, 5); c.fill();
  if (DK(p)) { glowDot(c, 540, tubeY, 220, 0.55 * fl * (0.4 + 0.6 * n), "220,240,255"); glowDot(c, 540, 1080, 180, 0.18 * fl * n, "200,225,250"); glowDot(c, 235, 905, 150, 0.2 * fl * n, "200,225,250"); glowDot(c, 845, 905, 150, 0.2 * fl * n, "200,225,250"); }
  c.save(); c.beginPath(); c.rect(dl + 6, dt + 6, dr - dl - 12, db - dt - 12); c.clip(); mothsAt(c, p, 540, tubeY + 8, 70, 5, t, 3, 4.5); c.restore();
  // the glass leaves (left leaf can swing open: leaf 0..1), reflections drift
  const mid = (dl + dr) / 2, lw0 = mid - dl - 8, lw = lw0 * (1 - 0.82 * o.leaf);
  c.fillStyle = pc(p, "rgba(200,214,210,0.16)", "rgba(60,90,130,0.16)"); c.fillRect(dl + 8, dt + 24, lw, db - dt - 32); c.fillRect(mid, dt + 24, lw0, db - dt - 32);
  c.strokeStyle = pc(p, "#9a968a", "#1e2840"); c.lineWidth = 6; c.strokeRect(dl + 8, dt + 24, lw, db - dt - 32); c.strokeRect(mid, dt + 24, lw0, db - dt - 32);
  c.fillStyle = pc(p, "#c8c4b4", "#2a3654"); c.fillRect(dl + 8 + lw - 14, 960, 8, 60); c.fillRect(mid + 8, 960, 8, 60); // handles
  const rx = fmod(t * 14, 300); c.strokeStyle = pc(p, "rgba(255,255,255,0.16)", "rgba(140,170,220,0.14)"); c.lineWidth = 16; c.beginPath(); c.moveTo(dl + 20 + rx * 0.5, db - 20); c.lineTo(dl + 80 + rx * 0.5, dt + 40); c.moveTo(mid + 40 + rx * 0.4, db - 20); c.lineTo(mid + 90 + rx * 0.4, dt + 40); c.stroke();
  notice(c, p, t, o.peel, o.gone);
  grille(c, p, o.grilleOpen);
  if (o.grilleOpen < 0.05) { chainLinks(c, p, dr - 6, 1012, t); padlock(c, p, dr - 6, 1030, o.lockShut, o.lockSwing); }
  // tube light spilling over the verandah; window light pools; the porch light off (a dead bulb with a web)
  c.strokeStyle = pc(p, "rgba(200,200,200,0.35)", "rgba(110,130,170,0.3)"); c.lineWidth = 1; c.beginPath(); c.moveTo(560, 760); c.quadraticCurveTo(600 + 6 * Math.sin(t * 0.7), 770, 640, 762); c.stroke(); // cobweb strand
  // drips from the gutter into puddles (after rain): ring ripples
  for (let i = 0; i < 6; i++) { const x = 90 + i * 180 + 40 * hash(i), q = fmod(t / (1.4 + 0.5 * hash(i * 3)) + hash(i), 1), y0 = CL.eave + 30;
    if (q < 0.35) { const yy = lerp(y0, 1214, (q / 0.35) * (q / 0.35)); c.fillStyle = pc(p, "rgba(220,230,236,0.8)", "rgba(150,180,230,0.65)"); c.beginPath(); c.ellipse(x, yy, 2.2, 5, 0, 0, TAU); c.fill(); }
    else { const r = (q - 0.35) * 90; c.strokeStyle = pc(p, `rgba(250,246,236,${0.6 * (1 - q)})`, `rgba(150,170,210,${0.6 * (1 - q)})`); c.lineWidth = 1.5; c.beginPath(); c.ellipse(x, 1222, r, r * 0.22, 0, 0, TAU); c.stroke(); } }
  c.fillStyle = pc(p, "rgba(230,236,240,0.2)", "rgba(80,110,160,0.22)"); for (let i = 0; i < 5; i++) { c.beginPath(); c.ellipse(120 + i * 210 + 30 * hash(i), 1340 + 140 * hash(i * 2), 70 + 40 * hash(i * 3), 9, 0, 0, TAU); c.fill(); } // puddles
  if (DK(p) && n) { c.save(); c.globalCompositeOperation = "lighter"; for (let i = 0; i < 5; i++) { const x = 120 + i * 210 + 30 * hash(i), y = 1340 + 140 * hash(i * 2); glowDot(c, x + 6 * Math.sin(t * 0.6 + i), y, 50, 0.12 * fl, "200,220,250"); } c.restore(); } // the tube reflected in puddles
  // frog on the drain lip (throat pulses with the crickets bed), lamp bugs, fireflies by the hibiscus
  { const cr = cricketsOn(t), th = 0.5 + 0.5 * Math.sin(t * 9) * cr; c.fillStyle = pc(p, "#4a5a30", "#050a14"); c.beginPath(); c.ellipse(160, 1230, 18, 11, 0, 0, TAU); c.fill(); c.beginPath(); c.arc(172, 1222, 7, 0, TAU); c.fill();
    c.fillStyle = pc(p, "#c8c098", "#3a4a6a"); c.beginPath(); c.ellipse(176, 1236, 6 + 4 * th, 5 + 3 * th, 0, 0, TAU); c.fill(); }
  if (n) { mothsAt(c, p, 985, 500, 70, 7, t, 9, 4); fireflies(c, t, 7, 860, 1060, 1080, 1250, 13, 0.8, 10); }
  else for (let i = 0; i < 3; i++) { const a = t * 0.9 + i * 2, x = 920 + 60 * Math.sin(a), y = 1120 + 50 * Math.sin(a * 1.3 + i), f = Math.abs(Math.sin(t * 9 + i)); c.fillStyle = pc(p, ["#d8a030", "#e8e0c0", "#c06030"][i], "#2a3048"); c.beginPath(); c.ellipse(x - 5 * f, y, 6 * f + 1, 8, 0.3, 0, TAU); c.ellipse(x + 5 * f, y, 6 * f + 1, 8, -0.3, 0, TAU); c.fill(); } // butterflies
  for (let i = 0; i < 26; i++) lalang(c, -200 + i * 58 + 20 * hash(i), 1262, 16 + 14 * hash(i), 0.25 * Math.sin(t * 1.2 + i * 0.7) * (0.5 + g0), 200 + i, pc(p, "#6e7a44", "#0a1626"), 1.4);
  for (let i = 0; i < 6; i++) { const q = fmod(t / (7 + 2 * hash(i)) + hash(i * 3.3), 1), x = hash(i * 1.3) * 1080 + 70 * Math.sin(q * 8 + i), y = lerp(560, 1600, q); c.globalAlpha = clamp(Math.min(q * 6, (1 - q) * 6)); leafS(c, x, y, 16, 1.2 * Math.sin(q * 11 + i), 5, pc(p, "#8a6a40", "#0e1220")); c.globalAlpha = 1; } // falling leaves
  cat(c, p, 820, CL.base + 34, 70, t, o.catTurn, n * (0.4 + 0.6 * fl));
  specks(c, p, t, 30, 0, 1080, 700, 1700, 15, 0.3);
  fogBand(c, p, 1240, 80, (lit(p) ? 0.14 : 0.22) * (0.6 + 0.6 * mist(t)), t * 2, 17, -300, 1380);
  // foreground: banana plants (left), fence, grass (depth 1.25)
  L(1.25); banana(c, p, -30, 1700, 900, 0.12 * Math.sin(t * 0.8) * (0.6 + g0), 3); banana(c, p, 1120, 1760, 760, 0.1 * Math.sin(t * 0.7 + 2) * (0.6 + g0), 7);
  cachedBlur(c, p, "h20_ext_fence", -300, 1500, 1680, 620, 0.4, 3, (k) => extFence(k, p));
  for (let i = 0; i < 14; i++) lalang(c, -150 + i * 100 + 30 * hash(i * 2), 1990, 70 + 40 * hash(i), 0.3 * Math.sin(t * 1.1 + i) * (0.5 + g0), 500 + i, pc(p, "#5e6a3a", "#071020"), 3);
}
export const extLights = (t: number, o: { night: boolean; tube: number; sun?: number; sunX?: number }): Light[] => {
  const fl = o.tube;
  if (o.night) return [
    spot(540, 860, 560, 0.85 * fl, TUBE), spot(540, 1190, 480, 0.32 * fl, TUBE), spot(235, 905, 230, 0.32 * fl, TUBE), spot(845, 905, 230, 0.32 * fl, TUBE),
    spot(985, 500, 300, 0.55 + 0.03 * Math.sin(t * 7), SODIUM), cone([985, 500], [860, 1380], 330, 0.42, SODIUM, 0.45),
    spot(830, 150, 700, 0.2, MOON), spot(540, 1500, 900, 0.1, MOON),
  ];
  const s = o.sun ?? 1, sx = o.sunX ?? 200;
  return [spot(sx, 200, 1500, 0.65 * s, NOON), spot(540, 1300, 1100, 0.42 * s, NOON), spot(540, 900, 600, 0.2, SUNC), spot(540, 860, 300, 0.25 * fl, TUBE)];
};

// ================================================================== 1 HOOK: night outside the closed village clinic. The tube inside flickers over
// the empty waiting chairs, moths, a stray cat, drips into puddles. [ditutup] a hand locks the padlock on the grille (click); [gangguan] the
// flicker stutters. LOOP FRAME = hook frame 0.
const [HA, HB] = SHOT_RANGE("hook"), HD = CUE("ditutup"), HG = CUE("gangguan");
export const HOOK_CAM0: Cam = { z: 1.05, cx: 540, cy: 960, rot: 0 };
export const HOOK_AMB = 0.07;
/** tube flicker: calm hum with soft dips and short drop-outs per 3.7 s cycle (deterministic, periodic: safe for negative t) */
export const tubeFlick = (t: number) => { const q = fmod(t, 3.7); return clamp(0.86 + 0.06 * Math.sin(t * 9.1) + 0.04 * Math.sin(t * 23.3) - 0.6 * gs(q - 1.2, 0.05) - 0.45 * gs(q - 1.38, 0.04) - 0.3 * gs(q - 3.1, 0.06)); };
/** hook flicker incl. the [gangguan] stutter (only for t >= gangguan - 0.1) */
export const hookFlick = (t: number) => { let f = tubeFlick(t); if (t >= HG - 0.1) { const k = t - HG; f *= clamp(1 - 0.9 * gs(k - 0.02, 0.04) - 0.85 * gs(k - 0.17, 0.035) - 0.9 * gs(k - 0.31, 0.05) - 0.6 * gs(k - 0.5, 0.04) - 0.75 * gs(k - 0.62, 0.03)); } return f; };
const hookExt = (t: number): ExtOpt => {
  const shut = t >= HD ? 1 : 0, k = t - HD;
  return { night: true, grilleOpen: 0, peel: 0, gone: 0, lockShut: t < HD - 0.12 ? 0 : clamp((t - (HD - 0.12)) / 0.12), lockSwing: shut ? 0.16 * Math.exp(-k / 0.45) * Math.sin(k * 13) : 0.03 * Math.sin(t * 1.1), leaf: 0, tube: hookFlick(t), catTurn: t >= HD ? settle(t, HD + 0.1, HD + 0.9, 0, 1) - (t >= HG ? settle(t, HG + 0.2, HG + 0.8, 0, 0.6) : 0) : 0.2 * Math.sin(t * 0.5) };
};
/** THE LOOP FRAME: the closed clinic at night. Pure function of t (negative t safe). */
export function drawClinicHook(c: C2, p: Pal, L: LayerFn, t: number) {
  const o = hookExt(t);
  drawClinicExt(c, p, L, t, o);
  L(1); // the locking hand: in from the bottom right, squeezes the shackle shut at [ditutup], withdraws
  const hk = t < HD - 0.7 ? 0 : t < HD + 0.15 ? sst(HD - 0.7, HD - 0.1, t) : 1 - sst(HD + 0.35, HD + 1.1, t);
  if (hk > 0.001) lockHand(c, p, CL.dr - 6, 1030, hk, sst(HD - 0.2, HD, t));
  if (DK(p) && t >= HD && t < HD + 0.3) glowDot(c, CL.dr - 6, 1012, 40, 0.5 * (1 - (t - HD) / 0.3), "230,240,255"); // the glint of the click
}
export function hookLights(t: number): Light[] { return extLights(t, { night: true, tube: hookFlick(t) }); }
export const hookCam = (t: number): Cam => ({ z: HOOK_CAM0.z + move(t, 0, HB + 0.3, 0, 0.08), cx: HOOK_CAM0.cx + move(t, 0, HB + 0.3, 0, 10), cy: HOOK_CAM0.cy + move(t, 0, HB + 0.3, 0, 40), rot: 0 });
function hookShot(): Shot {
  return { name: "hook", a: HA, b: HB, dust: 0.25, draw: (c, p, _u, t, L) => drawClinicHook(c, p, L, t), lights: (_u, t) => hookLights(t), amb: () => HOOK_AMB, cam: (_u, t) => hookCam(t) };
}

// ================================================================== THE WAITING HALL (nurses; B reopen): counter with a glass screen (left), the
// corridor mouth (right), louvred nako windows high on the back wall, ceiling fan, tubes, posters (generic, no logos), queue display, floor.
export const HALL = { floor: 1262, ctrTop: 1120, ctrBot: 1592, ctrL: 40, ctrR: 660, corL: 780, corR: 1000, corT: 560 };
function hallStatic(k: C2, p: Pal) {
  const { floor, ctrL, ctrR, corL, corR, corT } = HALL;
  // ceiling + back wall (cream over a green dado)
  k.fillStyle = pc(p, "#cfc8b4", "#0b111e"); k.fillRect(-300, -300, 1680, 560);
  k.strokeStyle = pc(p, "rgba(40,34,24,0.3)", "rgba(0,0,0,0.4)"); k.lineWidth = 2; k.beginPath(); for (let x = -300; x < 1380; x += 120) { k.moveTo(x, -300); k.lineTo(x, 250); } for (let y = -300; y < 260; y += 120) { k.moveTo(-300, y); k.lineTo(1380, y); } k.stroke(); // ceiling boards
  const wg = k.createLinearGradient(0, 260, 0, floor); wg.addColorStop(0, pc(p, "#d8d0b6", "#0d1424")); wg.addColorStop(1, pc(p, "#e2dac2", "#111a2c")); k.fillStyle = wg; k.fillRect(-300, 260, 1680, floor - 260);
  k.fillStyle = pc(p, "#86ac9c", "#0a1626"); k.fillRect(-300, 940, 1680, floor - 940); k.fillStyle = pc(p, "#5a8676", "#06101c"); k.fillRect(-300, 936, 1680, 7);
  k.fillStyle = pc(p, "#a89c80", "#0a0f1c"); k.fillRect(-300, 250, 1680, 14); // cornice
  for (let i = 0; i < 20; i++) { const x = -250 + hash(i * 7.7) * 1600, g = k.createLinearGradient(0, 270, 0, 600); g.addColorStop(0, pc(p, "rgba(110,90,50,0.2)", "rgba(0,0,0,0.25)")); g.addColorStop(1, "rgba(0,0,0,0)"); k.fillStyle = g; k.fillRect(x, 270, 4 + 10 * hash(i), 160 + 200 * hash(i * 3)); } // damp streaks
  // nako louvre windows high on the wall (sun comes through them)
  for (const [x0, x1] of [[60, 330], [390, 660]] as P2[]) { k.fillStyle = pc(p, "#f4f0dc", "#16223a"); k.fillRect(x0, 320, x1 - x0, 230);
    k.strokeStyle = pc(p, "#9a9480", "#0c1424"); k.lineWidth = 4; k.beginPath(); for (let y = 336; y < 550; y += 20) { k.moveTo(x0, y); k.lineTo(x1, y + 5); } k.stroke();
    k.strokeStyle = pc(p, "#6a665a", "#060a14"); k.lineWidth = 8; k.strokeRect(x0, 320, x1 - x0, 230); k.beginPath(); k.moveTo((x0 + x1) / 2, 320); k.lineTo((x0 + x1) / 2, 550); k.stroke(); }
  // corridor mouth (right): receding walls, far tube, end door (closed), floor, dim
  const cg = k.createLinearGradient(corL, 0, corR, 0); cg.addColorStop(0, pc(p, "#8e8a78", "#070c18")); cg.addColorStop(0.5, pc(p, "#6e6a5a", "#04080f")); cg.addColorStop(1, pc(p, "#86826e", "#070c18")); k.fillStyle = cg; k.fillRect(corL, corT, corR - corL, floor - corT);
  k.fillStyle = pc(p, "#a49e88", "#0a1020"); poly(k, [[corL, corT], [corL + 70, corT + 90], [corL + 70, floor - 110], [corL, floor]]); k.fill(); poly(k, [[corR, corT], [corR - 70, corT + 90], [corR - 70, floor - 110], [corR, floor]]); k.fill();
  k.fillStyle = pc(p, "#6e7c70", "#060c18"); poly(k, [[corL, 1000], [corL + 70, 1000 - 30], [corL + 70, floor - 110], [corL, floor]]); k.fill(); poly(k, [[corR, 1000], [corR - 70, 970], [corR - 70, floor - 110], [corR, floor]]); k.fill();
  k.fillStyle = pc(p, "#7a725e", "#05090f"); poly(k, [[corL, floor], [corL + 70, floor - 110], [corR - 70, floor - 110], [corR, floor]]); k.fill();
  k.fillStyle = pc(p, "#4a4438", "#020408"); k.fillRect(corL + 102, corT + 170, 76, 210); k.strokeStyle = pc(p, "#7a7060", "#0a0f1a"); k.lineWidth = 4; k.strokeRect(corL + 102, corT + 170, 76, 210); // far door (shut)
  k.fillStyle = pc(p, "#5a5242", "#04070e"); for (const [x, s] of [[corL + 20, 1], [corR - 46, -1]] as P2[]) { poly(k, [[x, corT + 120], [x + 26 * s, corT + 140], [x + 26 * s, floor - 200], [x, floor - 160]]); k.fill(); } // side doors
  k.strokeStyle = pc(p, "#8a8470", "#121a2c"); k.lineWidth = 14; k.strokeRect(corL, corT, corR - corL, floor - corT); // architrave
  // poster column between counter and corridor: hand-washing poster (pictogram), dengue poster (mosquito), wall clock
  k.fillStyle = pc(p, "#f0ecdc", "#1a2438"); k.fillRect(676, 620, 92, 124); k.fillRect(676, 770, 92, 120);
  txt(k, "BASUH", 722, 640, 15, pc(p, "#2a5a8a", "#2a3a5a"), "center", 900); txt(k, "TANGAN", 722, 658, 13, pc(p, "#2a5a8a", "#2a3a5a"), "center", 900);
  k.fillStyle = pc(p, "#c8a080", "#22304a"); k.beginPath(); k.ellipse(708, 700, 16, 24, -0.3, 0, TAU); k.ellipse(738, 700, 16, 24, 0.3, 0, TAU); k.fill(); k.fillStyle = pc(p, "#8ab4d8", "#2a3a5a"); for (let i = 0; i < 6; i++) { k.beginPath(); k.arc(700 + i * 8, 724 + 6 * Math.sin(i), 3, 0, TAU); k.fill(); }
  txt(k, "AWAS", 722, 790, 15, pc(p, "#b4141a", "#4a2a3a"), "center", 900); txt(k, "AEDES", 722, 808, 14, pc(p, "#1a1410", "#1a2236"), "center", 900);
  k.strokeStyle = pc(p, "#2a2420", "#0a0e18"); k.lineWidth = 3; k.beginPath(); k.ellipse(722, 850, 22, 9, 0, 0, TAU); k.moveTo(700, 850); k.lineTo(686, 868); k.moveTo(744, 850); k.lineTo(760, 868); k.moveTo(714, 842); k.lineTo(700, 826); k.moveTo(730, 842); k.lineTo(744, 826); k.stroke();
  // back counter (behind the nurses): cabinets with patient card drawers, files, a kettle, a printer
  k.fillStyle = pc(p, "#9a8a6a", "#0c1220"); k.fillRect(ctrL, 980, ctrR - ctrL, 120);
  for (let i = 0; i < 12; i++) { k.fillStyle = pc(p, "#b0a07c", "#101828"); k.fillRect(ctrL + 10 + i * 51, 990, 44, 24); k.fillStyle = pc(p, "#4a3e2e", "#04070e"); k.fillRect(ctrL + 28 + i * 51, 1000, 8, 4); }
  for (let i = 0; i < 26; i++) { k.fillStyle = pc(p, ["#c85a3a", "#3a6aa8", "#e0c050", "#5a8a4a"][i % 4], ["#1a1020", "#0e1830", "#1a1a20", "#0e1a20"][i % 4]); k.fillRect(ctrL + 20 + i * 9, 900 + 10 * hash(i), 7, 80 - 10 * hash(i)); } // file spines on the back shelf
  k.fillStyle = pc(p, "#7a6a50", "#0a0f1a"); k.fillRect(ctrL, 980, 320, 8);
  // queue number display (red LED) above the corridor
  k.fillStyle = pc(p, "#1a1814", "#020408"); k.fillRect(820, 440, 150, 70); k.strokeStyle = pc(p, "#6a665a", "#121a2c"); k.lineWidth = 4; k.strokeRect(820, 440, 150, 70);
  // floor: terrazzo tiles in perspective
  const fgg = k.createLinearGradient(0, floor, 0, 2120); fgg.addColorStop(0, pc(p, "#c4bca4", "#0e1626")); fgg.addColorStop(1, pc(p, "#aaa28a", "#0a1120")); k.fillStyle = fgg; k.fillRect(-300, floor, 1680, 860);
  k.strokeStyle = pc(p, "rgba(60,50,36,0.3)", "rgba(0,0,0,0.38)"); k.lineWidth = 2; k.beginPath(); for (let i = -14; i < 16; i++) { k.moveTo(540 + i * 60, floor); k.lineTo(540 + i * 190, 2120); } for (let y = floor + 30, s = 34; y < 2120; y += s, s *= 1.22) { k.moveTo(-300, y); k.lineTo(1380, y); } k.stroke();
  for (let i = 0; i < 400; i++) { k.fillStyle = pc(p, ["rgba(90,80,60,0.35)", "rgba(240,236,220,0.4)", "rgba(140,120,90,0.3)"][i % 3], "rgba(40,60,90,0.3)"); k.fillRect(-250 + hash(i * 2.3) * 1600, floor + hash(i * 3.7) * 850, 3, 3); } // terrazzo chips
  k.fillStyle = pc(p, "#7a7060", "#070c18"); k.fillRect(-300, floor - 10, 1680, 10); // skirting
}
/** foreground plastic waiting chairs (rows on a steel beam) */
function hallChairs(k: C2, p: Pal) {
  for (const [y, x0, n, s] of [[1850, -160, 6, 1.7]] as [number, number, number, number][]) {
    k.strokeStyle = pc(p, "#4a4a46", "#03060c"); k.lineWidth = 10 * s; k.beginPath(); k.moveTo(x0, y + 40 * s); k.lineTo(x0 + n * 150 * s, y + 40 * s); k.stroke();
    for (let i = 0; i < n; i++) { const x = x0 + 20 * s + i * 150 * s; k.fillStyle = pc(p, i % 3 === 1 ? "#c06a3a" : "#3e6aa0", i % 3 === 1 ? "#1a1220" : "#0c162c"); rr(k, x, y - 90 * s, 120 * s, 80 * s, 18 * s); k.fill(); rr(k, x - 6 * s, y, 132 * s, 34 * s, 12 * s); k.fill();
      k.fillStyle = pc(p, "rgba(255,255,255,0.18)", "rgba(110,140,190,0.2)"); k.fillRect(x + 12 * s, y - 80 * s, 10 * s, 60 * s);
      k.strokeStyle = pc(p, "#3a3a36", "#02050a"); k.lineWidth = 8 * s; k.beginPath(); k.moveTo(x + 20 * s, y + 40 * s); k.lineTo(x + 10 * s, y + 140 * s); k.moveTo(x + 100 * s, y + 40 * s); k.lineTo(x + 110 * s, y + 140 * s); k.stroke(); }
  }
}
export type HallOpt = { fan: number; tubes: number; sun: number; queue: string };
/** hall layers: back (L 1 = cached static + living), then the caller draws people, then hallFront() (counter panel, chairs) */
export function drawHall(c: C2, p: Pal, L: LayerFn, t: number, o: HallOpt) {
  L(1); cached(c, p, "h20_hall", -300, -300, 1680, 2420, 0.5, (k) => hallStatic(k, p));
  // tubes (two on the ceiling + one far in the corridor), fan, moths at the tubes
  for (const [x, w] of [[90, 300], [600, 300]] as P2[]) { c.fillStyle = pc(p, "#9e9a8e", "#060a14"); c.fillRect(x - 10, 196, w + 20, 18); c.fillStyle = pc(p, "#f4f2ea", `rgba(${Math.round(120 + 130 * o.tubes)},${Math.round(140 + 115 * o.tubes)},${Math.round(160 + 95 * o.tubes)},1)`); rr(c, x, 212, w, 12, 6); c.fill(); if (DK(p)) glowDot(c, x + w / 2, 218, 220, 0.35 * o.tubes, "220,240,255"); }
  c.fillStyle = pc(p, "#e8e6dc", `rgba(180,200,220,${0.5 + 0.5 * o.tubes})`); c.fillRect(HALL.corL + 110, HALL.corT + 40, 60, 6);
  { const cx = 540, cy = 120, a = o.fan; c.strokeStyle = pc(p, "#4a463e", "#04070e"); c.lineWidth = 6; c.beginPath(); c.moveTo(cx, -300); c.lineTo(cx, cy); c.stroke(); c.fillStyle = pc(p, "#5a564c", "#060a14"); c.beginPath(); c.ellipse(cx, cy, 34, 14, 0, 0, TAU); c.fill();
    for (let i = 0; i < 3; i++) { const b = a + (i * TAU) / 3, ex = cx + Math.cos(b) * 280, ey = cy + Math.sin(b) * 34; c.fillStyle = pc(p, "#8a8476", "#0a1020"); poly(c, [[cx + Math.cos(b - 0.25) * 30, cy + Math.sin(b - 0.25) * 8], [ex - 14 * Math.sin(b), ey - 4], [ex + 14 * Math.sin(b), ey + 4], [cx + Math.cos(b + 0.25) * 30, cy + Math.sin(b + 0.25) * 8]]); c.fill(); } }
  mothsAt(c, p, 240, 222, 60, 3, t, 21, 4); mothsAt(c, p, 750, 222, 60, 3, t, 23, 4);
  // queue display digits (dark pass emissive), the wall clock ticking, a poster corner lifting in the fan draught, a cicak on the wall
  if (DK(p)) { glowDot(c, 895, 475, 80, 0.35, "255,60,40"); txt(c, o.queue, 895, 477, 44, "rgba(255,80,60,0.95)", "center", 800); } else txt(c, o.queue, 895, 477, 44, "rgba(120,30,20,0.9)", "center", 800);
  { const cx = 722, cy = 560; c.fillStyle = pc(p, "#f4f0e4", "#1c2640"); c.beginPath(); c.arc(cx, cy, 34, 0, TAU); c.fill(); c.strokeStyle = pc(p, "#3a3430", "#04070e"); c.lineWidth = 4; c.stroke();
    for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; c.lineWidth = 2; c.beginPath(); c.moveTo(cx + Math.cos(a) * 28, cy + Math.sin(a) * 28); c.lineTo(cx + Math.cos(a) * 32, cy + Math.sin(a) * 32); c.stroke(); }
    const sa = Math.floor(t) * (TAU / 60) - Math.PI / 2 + 0.05 * gs(t - Math.floor(t), 0.06), ma = t * 0.004 + 1.2; c.lineWidth = 3; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(ma) * 22, cy + Math.sin(ma) * 22); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(-0.6) * 15, cy + Math.sin(-0.6) * 15); c.stroke();
    c.strokeStyle = pc(p, "#b4141a", "#4a2030"); c.lineWidth = 1.5; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(sa) * 28, cy + Math.sin(sa) * 28); c.stroke(); }
  { const lf = (5 + 4 * Math.sin(o.fan * 0.5)) * (0.5 + 0.5 * Math.sin(t * 2.3)); c.fillStyle = pc(p, "#e4e0d0", "#1a2438"); poly(c, [[768, 890], [768 - lf, 890 - lf * 0.4], [750, 890]]); c.fill(); }
  { const q = fmod(t / 6, 1), mv = sst(0, 0.3, q) + sst(0.55, 0.8, q); cicak(c, p, 1050 - 40 * mv, 700 + 160 * mv, 14, Math.PI / 2 + 0.3, t); }
  // sun through the louvres: bright slats on the floor + on the counter (lit pass patches), dust
  if (o.sun > 0.01) { c.save(); c.globalAlpha = o.sun; for (let i = 0; i < 9; i++) { const y = 1300 + i * 34, x0 = 120 + i * 40; c.fillStyle = pc(p, "rgba(255,246,220,0.5)", "rgba(120,140,180,0.25)"); poly(c, [[x0, y], [x0 + 420, y + 4], [x0 + 440, y + 18], [x0 + 20, y + 14]]); c.fill(); } c.restore(); }
  specks(c, p, t, 34, 60, 1000, 300, 1500, 31, 0.3 + 0.2 * o.sun);
  fogBand(c, p, 780, 90, lit(p) ? 0.12 : 0.2, t, 33, -300, 1380);
}
/** counter front panel (over the nurses' legs), the glass screen with its speech hole (over them), papers on the counter top */
export function hallCounter(c: C2, p: Pal, t: number) {
  const { ctrTop, ctrBot, ctrL, ctrR } = HALL;
  c.fillStyle = pc(p, "#b49a72", "#0d1424"); c.fillRect(ctrL - 20, ctrTop, ctrR - ctrL + 40, ctrBot - ctrTop);
  c.fillStyle = pc(p, "#d8ccb0", "#141c30"); c.fillRect(ctrL - 26, ctrTop - 10, ctrR - ctrL + 52, 20);
  c.strokeStyle = INKL(p, 0.5); c.lineWidth = 2; c.beginPath(); for (let x = ctrL + 20; x < ctrR; x += 90) { c.moveTo(x, ctrTop + 30); c.lineTo(x, ctrBot - 50); } c.stroke(); // panel grooves
  c.fillStyle = pc(p, "#86ac9c", "#0a1626"); c.fillRect(ctrL - 20, ctrBot - 50, ctrR - ctrL + 40, 50); c.fillStyle = shade(p, 0.25); c.fillRect(ctrL - 20, ctrTop + 10, ctrR - ctrL + 40, 16);
  c.fillStyle = pc(p, "#e8e0c8", "#1a2236"); c.fillRect(120, 1250, 180, 110); c.fillRect(380, 1260, 150, 90); // notices taped on the front (illegible)
  c.fillStyle = INKL(p, 0.5); for (let i = 0; i < 6; i++) { c.fillRect(134, 1270 + i * 14, 150 * (0.5 + 0.5 * hash(i)), 4); c.fillRect(394, 1276 + i * 11, 120 * (0.5 + 0.5 * hash(i + 9)), 3); }
  txt(c, "PENDAFTARAN", 210, 1268, 18, pc(p, "#2a5a8a", "#2a3a5a"), "center", 900);
  // papers, register, pen cup, a leaflet stirring in the fan draught
  c.fillStyle = pc(p, "#f0ecdc", "#1c2640"); c.fillRect(100, ctrTop - 18, 120, 10); c.fillRect(470, ctrTop - 16, 90, 8);
  c.fillStyle = pc(p, "#4a6a9a", "#0e1830"); c.fillRect(560, ctrTop - 26, 60, 18);
  { const lf = 4 * Math.sin(t * 2.6) * (0.5 + 0.5 * Math.sin(t * 0.7)); c.fillStyle = pc(p, "#f4f0e4", "#1e2842"); poly(c, [[300, ctrTop - 9], [380, ctrTop - 9], [380, ctrTop - 12 - lf], [300, ctrTop - 12]]); c.fill(); }
  c.fillStyle = pc(p, "#d8d2c0", "#18223a"); c.fillRect(250, ctrTop - 40, 24, 32); c.strokeStyle = pc(p, "#3a3a6a", "#0a0e1a"); c.lineWidth = 3; c.beginPath(); c.moveTo(256, ctrTop - 40); c.lineTo(252, ctrTop - 70); c.moveTo(264, ctrTop - 40); c.lineTo(270, ctrTop - 68); c.stroke();
  // the glass screen over the counter: frame, speech hole, slot, reflections drifting
  c.fillStyle = pc(p, "rgba(214,228,230,0.22)", "rgba(70,100,140,0.14)"); c.fillRect(ctrL, 740, ctrR - ctrL, ctrTop - 750);
  const rx = fmod(t * 10, 400); c.strokeStyle = pc(p, "rgba(255,255,255,0.2)", "rgba(140,170,220,0.12)"); c.lineWidth = 26; c.beginPath(); c.moveTo(ctrL + 40 + rx, ctrTop - 20); c.lineTo(ctrL + 140 + rx, 760); c.moveTo(ctrL + 110 + rx, ctrTop - 20); c.lineTo(ctrL + 170 + rx, 760); c.stroke();
  c.strokeStyle = pc(p, "#8a867a", "#1a2236"); c.lineWidth = 8; c.strokeRect(ctrL, 740, ctrR - ctrL, ctrTop - 750); c.beginPath(); c.moveTo((ctrL + ctrR) / 2, 740); c.lineTo((ctrL + ctrR) / 2, ctrTop - 10); c.stroke();
  c.lineWidth = 3; for (const cx of [195, 505]) { c.beginPath(); c.arc(cx, 1062, 22, 0, TAU); c.stroke(); for (let i = 0; i < 7; i++) { c.beginPath(); c.arc(cx + 10 * Math.cos(i), 1062 + 10 * Math.sin(i), 2, 0, TAU); c.stroke(); } }
  c.fillStyle = pc(p, "#8a867a", "#1a2236"); c.fillRect(ctrL + 60, ctrTop - 40, 180, 6); c.fillRect(ctrR - 240, ctrTop - 40, 180, 6); // slot rails
}
export function drawHallChairs(c: C2, p: Pal, L: LayerFn) { L(1.2); cached(c, p, "h20_hall_ch", -300, 1450, 1680, 680, 0.5, (k) => hallChairs(k, p)); }
export const hallLights = (sun: number, tubes: number): Light[] => [
  spot(240, 260, 760, 0.55 * tubes, TUBE), spot(750, 260, 760, 0.55 * tubes, TUBE), spot(540, 1100, 900, 0.35 * tubes, TUBE),
  cone([200, 440], [380, 1440], 260, 0.75 * sun, SUNC, 0.75), cone([530, 440], [720, 1470], 260, 0.7 * sun, SUNC, 0.7), spot(470, 1360, 600, 0.45 * sun, NOON), spot(890, 900, 200, 0.12, TUBE),
];

// ================================================================== 2 NURSES (4.55-10.18): daytime, two nurses at the registration counter.
// a) working (one writes in the register, one sorts patient cards); b) [trauma] the first stops writing, lifts her head toward the corridor;
// c) [siang] wide: sun through the nako louvres, the floor striped bright, yet the two stand close together facing the corridor.
const [NA, NB] = SHOT_RANGE("nurses"), N_TR = CUE("trauma"), N_SI = snap(CUE("siang"));
const NH = 840;
function drawNurses(c: C2, p: Pal, _u: number, t: number, L: LayerFn) {
  const wide = t >= N_SI, sun = wide ? 1 : 0.45, top = HALL.ctrTop;
  drawHall(c, p, L, t, { fan: t * 2.6, tubes: 0.85, sun, queue: "017" });
  L(1);
  if (!wide) {
    const stop = sst(N_TR - 0.1, N_TR + 0.5, t), wr = (1 - stop) * Math.sin(t * 7.5), fy = HALL.ctrBot - 30;
    // the far one (left, facing right) writes in the register; at [trauma] the pen stops, her head lifts toward the corridor
    nurse(c, p, 230, fy, NH, { dir: 1, head: lerp(0.32, -0.04, settle(t, N_TR, N_TR + 0.9, 0, 1)), lean: lerp(0.14, 0.02, stop), gripB: "fist", reachB: [360 + 10 * wr, top - 20 - 3 * Math.abs(wr)], gripF: "open", curlF: 0.3, reachF: [320, top - 12], idle: { t, seed: 41, amount: 0.5 * (1 - stop) + 0.15 } }, t, { act: "stand", seed: 41, shoes: false });
    c.strokeStyle = pc(p, "#1a2a5a", "#060a14"); c.lineWidth = 3; c.beginPath(); c.moveTo(362 + 10 * wr, top - 24); c.lineTo(378 + 10 * wr, top - 48); c.stroke(); // pen
    // the other (facing left) sorts patient cards, then stops and looks up at her colleague
    const bh = settle(t, N_TR + 0.7, N_TR + 1.6, 0, 1), card = Math.sin(t * 2.4) * (1 - bh);
    nurse(c, p, 560, fy - 4, NH * 0.98, { dir: -1, head: lerp(0.3, 0.06, bh), lean: 0.08, gripB: "fist", reachB: [470 + 14 * card, top - 26], gripF: "fist", reachF: [445, top - 16], idle: { t, seed: 43, amount: 0.5 } }, t, { act: "stand", seed: 43, shoes: false });
    c.fillStyle = pc(p, "#f0e8c8", "#22304e"); c.save(); c.translate(470 + 14 * card, top - 30); c.rotate(-0.2 + 0.2 * card); c.fillRect(-14, -9, 28, 18); c.restore(); // patient card
    c.fillStyle = pc(p, "#e8dcae", "#1e2a46"); for (let i = 0; i < 4; i++) c.fillRect(420 + i * 3, top - 22 - i * 4, 34, 8); // card stack
    // a starched nurse's cap left on the counter, a cup of teh (steam)
    c.fillStyle = pc(p, "#f4f2ea", "#26304a"); poly(c, [[110, top - 10], [176, top - 10], [166, top - 36], [120, top - 36]]); c.fill(); c.strokeStyle = INKL(p, 0.4); c.lineWidth = 1.5; c.beginPath(); c.moveTo(118, top - 24); c.lineTo(170, top - 24); c.stroke();
    c.fillStyle = pc(p, "#e8e0d0", "#1a2238"); rr(c, 600, top - 48, 34, 38, 5); c.fill(); for (let i = 0; i < 3; i++) { const q = fmod(t / 2.2 + i / 3, 1); puff(c, p, 617 + 10 * Math.sin(q * 6 + i), top - 52 - q * 80, 10 + 14 * q, 0.25 * (1 - q), "250,248,240", "120,140,180"); }
    hallCounter(c, p, t);
    specks(c, p, t, 20, 60, 700, 700, 1100, 45, 0.3);
  } else {
    // wide: the two stand close together in front of the counter, facing the corridor; one's hand on the other's arm
    hallCounter(c, p, t);
    const y = 1650, br = Math.sin(t * 1.6);
    groundShadow(c, p, 420, y + 4, 200, 20, 0.35);
    nurse(c, p, 350, y - 14, 826, { dir: 1, head: 0.02 + 0.02 * br, lean: 0.03, idle: { t, seed: 53, amount: 0.25 } }, t, { act: "worry", seed: 53 });
    const J1 = nurse(c, p, 485, y, 845, { dir: 1, head: -0.03, breath: t * 2.2, idle: { t, seed: 51, amount: 0.25 } }, t, { act: "worry", seed: 51 });
    c.fillStyle = pc(p, "#f0e8c8", "#22304e"); c.save(); c.translate(J1.anchF.c[0] + 10, J1.anchF.c[1] - 10); c.rotate(0.25); c.fillRect(-18, -30, 36, 54); c.restore(); // clipboard held to her chest
  }
  drawHallChairs(c, p, L);
  if (wide) specks(c, p, t, 26, 100, 900, 1150, 1700, 47, 0.4);
  fg(c, p, L, () => { c.fillRect(-60, -300, 80, 2500); }, 10);
}
const nursesLights = (_u: number, t: number): Light[] => hallLights(t >= N_SI ? 1 : 0.45, 0.85);
const nursesCam = cutsCam([
  { a: NA, z0: 1.3, z1: 1.38, cx0: 430, cy0: 1020, cx1: 430, cy1: 1010 },
  { a: N_TR, z0: 1.4, z1: 1.5, cx0: 450, cy0: 990, cx1: 520, cy1: 980 },
  { a: N_SI, z0: 1.12, z1: 1.16, cx0: 560, cy0: 1040, cx1: 580, cy1: 1030 },
], NB);

// ================================================================== 3 FIGURES (10.18-14.24): the corridor ("dakwaan" amber). A nurse stands
// frozen at the left, holding a folder to her chest, breathing (breathPhase). The end of the corridor: a dark doorway, nothing in it.
// [lembaga] the doorway seems deeper (inner frames recede, the end tube dies); [wanita] a weak light inside shows an EMPTY plastic chair.
export type Cor = { vx: number; vy: number; f: number; eye: number };
export const prjC = (C: Cor, X: number, Y: number, Z: number): P2 => [C.vx + (C.f * X) / Z, C.vy + (C.f * (C.eye - Y)) / Z];
const COR: Cor = { vx: 560, vy: 860, f: 700, eye: 1.55 }, CWH = 1.15, CHT = 2.8, ZN = 0.32, ZE = 5.2;
const [FA, FB] = SHOT_RANGE("figures"), F_LE = CUE("lembaga"), F_WA = CUE("wanita");
function corStatic(k: C2, p: Pal, C: Cor) {
  const P = (X: number, Y: number, Z: number) => prjC(C, X, Y, Z), q4 = (pts: P2[], fill: string | CanvasGradient) => { poly(k, pts); k.fillStyle = fill; k.fill(); };
  k.fillStyle = pc(p, "#3a342a", "#03050a"); k.fillRect(-300, -300, 1680, 2520);
  const fy = P(0, 0, ZE)[1];
  const fg0 = k.createLinearGradient(0, fy, 0, 2100); fg0.addColorStop(0, pc(p, "#8e8670", "#070b16")); fg0.addColorStop(1, pc(p, "#b4ac94", "#0d1424")); q4([P(-CWH, 0, ZN), P(-CWH, 0, ZE), P(CWH, 0, ZE), P(CWH, 0, ZN)], fg0);
  q4([P(-CWH, CHT, ZN), P(-CWH, CHT, ZE), P(CWH, CHT, ZE), P(CWH, CHT, ZN)], pc(p, "#a8a290", "#060a14"));
  for (const s of [-1, 1]) {
    const wg = k.createLinearGradient(s < 0 ? -300 : 1380, 0, C.vx, 0); wg.addColorStop(0, pc(p, "#d8d0b8", "#0e1526")); wg.addColorStop(1, pc(p, "#a49c86", "#060a14"));
    q4([P(s * CWH, 0, ZN), P(s * CWH, 0, ZE), P(s * CWH, CHT, ZE), P(s * CWH, CHT, ZN)], wg);
    const dg = k.createLinearGradient(s < 0 ? -300 : 1380, 0, C.vx, 0); dg.addColorStop(0, pc(p, "#86ac9c", "#0a1626")); dg.addColorStop(1, pc(p, "#6a8a7c", "#050c16"));
    q4([P(s * CWH, 0, ZN), P(s * CWH, 0, ZE), P(s * CWH, 1.1, ZE), P(s * CWH, 1.1, ZN)], dg); // green dado
    k.strokeStyle = pc(p, "#4e7a6a", "#04080f"); k.lineWidth = 3; k.beginPath(); const a = P(s * CWH, 1.1, ZN), b = P(s * CWH, 1.1, ZE); k.moveTo(a[0], a[1]); k.lineTo(b[0], b[1]); k.stroke();
  }
  // end wall + the dark doorway (drawn live)
  q4([P(-CWH, 0, ZE), P(CWH, 0, ZE), P(CWH, CHT, ZE), P(-CWH, CHT, ZE)], pc(p, "#c4bca4", "#0a101e"));
  q4([P(-CWH, 0, ZE), P(CWH, 0, ZE), P(CWH, 1.1, ZE), P(-CWH, 1.1, ZE)], pc(p, "#7a9e90", "#081220"));
  { const a = P(-0.55, 2.2, ZE), b = P(0.55, 0, ZE); k.strokeStyle = pc(p, "#8a8270", "#121a2c"); k.lineWidth = 8; k.strokeRect(a[0] - 4, a[1] - 4, b[0] - a[0] + 8, b[1] - a[1] + 4); }
  // floor tiles
  k.strokeStyle = pc(p, "rgba(40,32,22,0.35)", "rgba(0,0,0,0.42)"); k.lineWidth = 1.6; k.beginPath();
  for (let i = 0; i <= 8; i++) { const X = -CWH + i * (2 * CWH / 8), a = P(X, 0, ZN + 0.2), b = P(X, 0, ZE); k.moveTo(a[0], a[1]); k.lineTo(b[0], b[1]); }
  for (let Z = 0.5; Z < ZE; Z += 0.3) { const a = P(-CWH, 0, Z), b = P(CWH, 0, Z); k.moveTo(a[0], a[1]); k.lineTo(b[0], b[1]); } k.stroke();
  for (let i = 0; i < 260; i++) { const q = P(-CWH + hash(i * 3.1) * 2 * CWH, 0, 0.5 + hash(i * 5.7) * 4.6); k.fillStyle = pc(p, "rgba(90,80,60,0.35)", "rgba(40,60,90,0.3)"); k.fillRect(q[0], q[1], 2.5, 2.5); }
  // the floor sheen line (polished)
  { const a = P(-0.2, 0, 0.6), b = P(0.2, 0, ZE); const g = k.createLinearGradient(0, a[1], 0, b[1]); g.addColorStop(0, pc(p, "rgba(255,250,236,0.2)", "rgba(90,110,150,0.15)")); g.addColorStop(1, "rgba(0,0,0,0)"); q4([P(-0.25, 0, 0.6), P(-0.08, 0, ZE), P(0.08, 0, ZE), P(0.25, 0, 0.6)], g); }
  // ceiling: tube fittings at Z 1.2 / 2.6 / 4.0 (tubes live), a vent, a stain
  for (const Z of [1.2, 2.6, 4.0]) q4([P(-0.12, CHT - 0.01, Z), P(0.12, CHT - 0.01, Z), P(0.12, CHT - 0.01, Z + 0.9), P(-0.12, CHT - 0.01, Z + 0.9)], pc(p, "#8e8a7c", "#0c1220"));
  q4([P(0.4, CHT, 1.6), P(0.8, CHT, 1.6), P(0.8, CHT, 2.0), P(0.4, CHT, 2.0)], pc(p, "#6a665a", "#04070e"));
  q4([P(-0.9, CHT, 3.0), P(-0.3, CHT, 2.9), P(-0.4, CHT, 3.6), P(-1.0, CHT, 3.5)], pc(p, "rgba(110,80,40,0.35)", "rgba(0,0,0,0.3)"));
  // doors on both walls (closed, with blank plates), a bench, a fire extinguisher, a folded wheelchair, a mop bucket, posters
  for (const [s, Z0, Z1] of [[-1, 1.0, 1.8], [-1, 2.9, 3.6], [1, 1.6, 2.4], [1, 3.4, 4.0]] as [number, number, number][]) {
    q4([P(s * CWH, 0, Z0), P(s * CWH, 2.1, Z0), P(s * CWH, 2.1, Z1), P(s * CWH, 0, Z1)], pc(p, "#8a6e4c", "#070b14"));
    k.strokeStyle = pc(p, "#5a4630", "#03060c"); k.lineWidth = 4; poly(k, [P(s * CWH, 0, Z0), P(s * CWH, 2.1, Z0), P(s * CWH, 2.1, Z1), P(s * CWH, 0, Z1)]); k.stroke();
    q4([P(s * CWH, 1.7, Z0 + 0.15), P(s * CWH, 1.85, Z0 + 0.15), P(s * CWH, 1.85, Z0 + 0.45), P(s * CWH, 1.7, Z0 + 0.45)], pc(p, "#ece6d4", "#1a2438"));
    const kb = P(s * CWH, 1.0, Z1 - 0.1); k.fillStyle = pc(p, "#c8c0a0", "#222c44"); k.beginPath(); k.arc(kb[0], kb[1], Math.max(2, 22 / Z1), 0, TAU); k.fill();
  }
  { const s = -1, Z0 = 2.0, Z1 = 2.7; q4([P(s * CWH, 0.45, Z0), P(s * (CWH - 0.38), 0.45, Z0), P(s * (CWH - 0.38), 0.45, Z1), P(s * CWH, 0.45, Z1)], pc(p, "#8a6a44", "#0a0f1c"));
    k.strokeStyle = pc(p, "#3a3028", "#02050a"); k.lineWidth = 5; k.beginPath(); for (const Z of [Z0 + 0.05, Z1 - 0.05]) { const a = P(s * (CWH - 0.35), 0.45, Z), b = P(s * (CWH - 0.35), 0, Z); k.moveTo(a[0], a[1]); k.lineTo(b[0], b[1]); } k.stroke(); } // wooden bench
  { const a = P(CWH, 0.9, 1.25), b = P(CWH, 0.4, 1.3); k.fillStyle = pc(p, "#b42a22", "#1a0c14"); rr(k, a[0] - 30, a[1], 44, b[1] - a[1], 12); k.fill(); k.fillStyle = pc(p, "#2a2420", "#03050a"); k.fillRect(a[0] - 18, a[1] - 22, 16, 22); } // extinguisher
  { const c0 = P(CWH - 0.25, 0.32, 3.1), r = 700 * 0.3 / 3.1; k.strokeStyle = pc(p, "#4a4a48", "#05080f"); k.lineWidth = 4; k.beginPath(); k.ellipse(c0[0], c0[1], r * 0.25, r, 0, 0, TAU); k.moveTo(c0[0] - 10, c0[1] - r * 1.6); k.lineTo(c0[0] + 6, c0[1] + r); k.moveTo(c0[0] - 30, c0[1] - r * 1.6); k.lineTo(c0[0] - 10, c0[1] - r * 1.6); k.stroke(); } // folded wheelchair
  { const a = P(-CWH + 0.25, 0.35, 4.4); k.fillStyle = pc(p, "#c8a040", "#14161e"); k.fillRect(a[0] - 16, a[1], 32, 26); k.strokeStyle = pc(p, "#5a4a30", "#03060c"); k.lineWidth = 3; k.beginPath(); k.moveTo(a[0] + 6, a[1]); k.lineTo(a[0] + 18, a[1] - 60); k.stroke(); } // mop bucket
  for (const [Z, Y] of [[1.9, 1.6], [3.0, 1.5]] as P2[]) { const a = P(CWH, Y + 0.5, Z), b = P(CWH, Y, Z + 0.35); k.fillStyle = pc(p, "#eee8d6", "#18223a"); k.fillRect(a[0], a[1], b[0] - a[0] + 4, b[1] - a[1]); k.fillStyle = pc(p, "rgba(60,90,140,0.5)", "rgba(40,60,100,0.4)"); k.fillRect(a[0] + 4, a[1] + 6, Math.max(4, b[0] - a[0] - 4), (b[1] - a[1]) * 0.3); } // posters
  // the wall clock on the left near wall
  { const q = P(-CWH, 2.15, 0.95); k.fillStyle = pc(p, "#f4f0e4", "#1c2640"); k.beginPath(); k.ellipse(q[0], q[1], 22, 46, 0, 0, TAU); k.fill(); k.strokeStyle = pc(p, "#3a3430", "#04070e"); k.lineWidth = 4; k.stroke(); }
}
/** the doorway at the end: dark; deep 0..1 (inner frames recede, darkness grows); chair 0..1 (a weak bulb shows an empty plastic chair) */
function endDoor(c: C2, p: Pal, C: Cor, t: number, deep: number, chair: number) {
  const P = (X: number, Y: number, Z: number) => prjC(C, X, Y, Z), a = P(-0.55, 2.2, ZE), b = P(0.55, 0, ZE), w = b[0] - a[0], h = b[1] - a[1];
  c.save(); c.beginPath(); c.rect(a[0], a[1], w, h); c.clip();
  c.fillStyle = pc(p, "#1a1610", "#000002"); c.fillRect(a[0], a[1], w, h);
  // receding inner frames (barely visible): a room behind a room
  for (let i = 1; i <= 4; i++) { const Z = ZE + i * (0.9 + 2.2 * deep), q0 = P(-0.55, 2.2, Z), q1 = P(0.55, 0, Z), al = (0.18 - i * 0.035) * (0.6 + 0.4 * deep);
    c.strokeStyle = pc(p, `rgba(120,104,80,${al})`, `rgba(60,76,110,${al})`); c.lineWidth = 2; c.strokeRect(q0[0], q0[1], q1[0] - q0[0], q1[1] - q0[1]);
    c.beginPath(); c.moveTo(a[0], b[1]); c.lineTo(q0[0], q1[1]); c.moveTo(b[0], b[1]); c.lineTo(q1[0], q1[1]); c.stroke(); }
  // the weak bulb + the EMPTY monobloc chair facing out (nobody on it)
  if (chair > 0.01) {
    const Zc = ZE + 1.0 + 1.2 * deep, s = C.f / Zc, cx = P(0, 0, Zc)[0], fy = P(0, 0, Zc)[1], fl = 0.85 + 0.1 * Math.sin(t * 6.3) + 0.05 * Math.sin(t * 17);
    if (DK(p)) { glowDot(c, cx, fy - 2.1 * s, 0.9 * s, 0.3 * chair * fl, "255,196,130"); glowDot(c, cx, fy, 0.9 * s, 0.25 * chair * fl, "255,196,130"); }
    c.globalAlpha = chair; c.fillStyle = pc(p, "rgba(255,220,170,0.35)", "rgba(120,90,60,0.3)"); c.beginPath(); c.ellipse(cx, fy, 0.7 * s, 0.12 * s, 0, 0, TAU); c.fill(); // light pool
    const ch = pc(p, "#ece6d6", "#4a5068"), cw = 0.46 * s; c.fillStyle = ch; c.strokeStyle = ch;
    rr(c, cx - cw / 2, fy - 0.95 * s, cw, 0.5 * s, 0.08 * s); c.fill(); // back
    c.fillStyle = pc(p, "#2a2420", "#100c10"); for (let i = 0; i < 3; i++) c.fillRect(cx - cw * 0.3 + i * cw * 0.25, fy - 0.85 * s, cw * 0.08, 0.28 * s); // slots
    c.fillStyle = ch; poly(c, [[cx - cw * 0.55, fy - 0.42 * s], [cx + cw * 0.55, fy - 0.42 * s], [cx + cw * 0.6, fy - 0.36 * s], [cx - cw * 0.6, fy - 0.36 * s]]); c.fill(); // seat (empty)
    c.lineWidth = Math.max(2, 0.05 * s); c.beginPath(); c.moveTo(cx - cw * 0.5, fy - 0.38 * s); c.lineTo(cx - cw * 0.6, fy); c.moveTo(cx + cw * 0.5, fy - 0.38 * s); c.lineTo(cx + cw * 0.6, fy); c.moveTo(cx - cw * 0.3, fy - 0.38 * s); c.lineTo(cx - cw * 0.35, fy - 0.04 * s); c.moveTo(cx + cw * 0.3, fy - 0.38 * s); c.lineTo(cx + cw * 0.35, fy - 0.04 * s); c.stroke(); // legs
    c.strokeStyle = pc(p, "#3a3430", "#0a0c14"); c.lineWidth = 1.5; c.beginPath(); c.moveTo(cx, fy - 2.6 * s); c.lineTo(cx, fy - 2.15 * s); c.stroke(); c.fillStyle = pc(p, "#fff4d8", `rgba(255,220,160,${fl})`); c.beginPath(); c.arc(cx, fy - 2.1 * s, 0.05 * s, 0, TAU); c.fill(); // bulb on its wire
    c.globalAlpha = 1;
  }
  // darkness deepening toward the centre
  const g = c.createRadialGradient(a[0] + w / 2, a[1] + h * 0.55, 0, a[0] + w / 2, a[1] + h * 0.55, h * 0.7); g.addColorStop(0, `rgba(0,0,0,${0.55 * deep * (1 - 0.6 * chair)})`); g.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = g; c.fillRect(a[0], a[1], w, h);
  c.restore();
  // the open door leaf, pushed inward (edge-on, at the right jamb), and the threshold
  c.fillStyle = pc(p, "#7a6044", "#05080f"); poly(c, [b, [b[0], a[1]], [b[0] - w * 0.12, a[1] + h * 0.06], [b[0] - w * 0.12, b[1] - h * 0.04]]); c.fill();
  c.fillStyle = pc(p, "#9a9280", "#0e1626"); c.fillRect(a[0] - 4, b[1] - 3, w + 8, 6);
}
function corTubes(c: C2, p: Pal, C: Cor, t: number, endDim: number) {
  const P = (X: number, Y: number, Z: number) => prjC(C, X, Y, Z), out: { x: number; y: number; i: number }[] = [];
  [1.2, 2.6, 4.0].forEach((Z, i) => {
    const f = i === 0 ? tubeFlick(t + 0.7) : i === 1 ? 0.9 + 0.04 * Math.sin(t * 7.1) : (0.85 + 0.05 * Math.sin(t * 11)) * (1 - endDim) * (1 - 0.7 * gs(fmod(t, 2.9) - 1.4, 0.06));
    const a = P(-0.06, CHT - 0.03, Z + 0.05), b = P(0.06, CHT - 0.03, Z + 0.85);
    c.fillStyle = pc(p, "#f4f2ea", `rgba(${Math.round(90 + 160 * f)},${Math.round(110 + 140 * f)},${Math.round(130 + 120 * f)},1)`); poly(c, [a, [b[0], a[1]], b, [a[0], b[1]]]); c.fill();
    const m = P(0, CHT - 0.05, Z + 0.45); if (DK(p)) glowDot(c, m[0], m[1], 500 / Z, 0.4 * f, "220,240,255"); out.push({ x: m[0], y: m[1], i: f });
  });
  return out;
}
function drawFigures(c: C2, p: Pal, _u: number, t: number, L: LayerFn) {
  const deep = move(t, F_LE, F_LE + 1.6, 0, 1), chair = sst(F_WA, F_WA + 0.7, t), br = Math.sin(breathPhase(t));
  L(1); cached(c, p, "h20_cor", -300, -300, 1680, 2520, 0.5, (k) => corStatic(k, p, COR));
  const tb = corTubes(c, p, COR, t, deep * 0.85);
  endDoor(c, p, COR, t, deep, chair);
  // living: moths at the tubes, a cicak darting on the right wall, a cobweb strand, an AC drip, the clock's second hand, a leaf on the floor
  tb.forEach((q, i) => mothsAt(c, p, q.x, q.y + 8, 90 / (i + 1), 3, t, 61 + i * 3, 6 / (i + 1)));
  { const q = fmod(t / 5, 1), mv = sst(0.1, 0.35, q) + sst(0.6, 0.8, q), a = prjC(COR, CWH, 1.9 - 0.4 * mv, 1.5 + 0.6 * mv); cicak(c, p, a[0] - 4, a[1], 16, Math.PI / 2 + 0.4, t); }
  { const a = prjC(COR, -0.6, CHT, 1.0); c.strokeStyle = pc(p, "rgba(220,220,210,0.4)", "rgba(110,130,170,0.35)"); c.lineWidth = 1.2; c.beginPath(); c.moveTo(a[0], a[1]); c.quadraticCurveTo(a[0] + 20 + 10 * Math.sin(t * 0.8), a[1] + 60, a[0] + 6 * Math.sin(t * 0.8), a[1] + 130); c.stroke(); }
  { const q = fmod(t / 1.9, 1), a = prjC(COR, 0.9, 2.4, 2.2), b = prjC(COR, 0.9, 0, 2.2); if (q < 0.4) { c.fillStyle = pc(p, "rgba(220,230,236,0.8)", "rgba(140,170,220,0.6)"); c.beginPath(); c.arc(a[0], lerp(a[1], b[1], (q / 0.4) ** 2), 2.5, 0, TAU); c.fill(); } else { const r = (q - 0.4) * 40; c.strokeStyle = pc(p, `rgba(250,246,236,${0.5 * (1 - q)})`, `rgba(140,160,200,${0.5 * (1 - q)})`); c.lineWidth = 1; c.beginPath(); c.ellipse(b[0], b[1], r, r * 0.25, 0, 0, TAU); c.stroke(); } }
  { const q = prjC(COR, -CWH, 2.15, 0.95), sa = Math.floor(t) * (TAU / 60) - Math.PI / 2; c.strokeStyle = pc(p, "#b4141a", "#4a2030"); c.lineWidth = 2; c.beginPath(); c.moveTo(q[0], q[1]); c.lineTo(q[0] + Math.cos(sa) * 18, q[1] + Math.sin(sa) * 38); c.stroke(); }
  { const lx = prjC(COR, 0.3 + 0.06 * Math.sin(t * 0.5), 0, 1.4); c.save(); c.globalAlpha = 0.9; leafS(c, lx[0], lx[1], 40, 0.3 + 0.1 * Math.sin(t * 0.7), 12, pc(p, "#8a6a40", "#0e1220")); c.restore(); }
  specks(c, p, t, 40, 200, 950, 300, 1500, 63, 0.35);
  fogBand(c, p, 900, 110, (lit(p) ? 0.16 : 0.26) * (0.6 + mist(t)), t, 65, -300, 1380);
  // the nurse: left foreground, frozen, folder clutched, breathing
  L(1.15); const NHh = 1120, nx = 250, ny = 1860;
  groundShadow(c, p, nx + 30, ny + 4, 190, 22, 0.4);
  nurse(c, p, nx, ny, NHh, { dir: 1, head: -0.05 + 0.012 * br, lean: -0.04, breath: breathPhase(t), eye: 0.08, idle: { t, seed: 71, amount: 0.12 } }, t, { act: "worry", seed: 71 });
  L(1.4); fg(c, p, L, () => { c.fillRect(1030, -300, 80, 2500); }, 12);
  amber(c, p, t, 1);
}
function figuresLights(_u: number, t: number): Light[] {
  const deep = move(t, F_LE, F_LE + 1.6, 0, 1), chair = sst(F_WA, F_WA + 0.7, t), f0 = tubeFlick(t + 0.7);
  const m0 = prjC(COR, 0, CHT, 1.6), m1 = prjC(COR, 0, CHT, 3.0), m2 = prjC(COR, 0, CHT, 4.4), dr = prjC(COR, 0, 0.3, ZE + 1.2);
  return [spot(m0[0], m0[1] + 200, 900, 0.6 * f0, TUBE), spot(m1[0], m1[1] + 120, 520, 0.5, TUBE), spot(m2[0], m2[1] + 60, 300, 0.45 * (1 - 0.85 * deep), TUBE),
    spot(300, 1200, 700, 0.3 * f0, TUBE), spot(dr[0], dr[1], 120, 0.35 * chair, BULB)];
}
const figuresCam = (_u: number, t: number): Cam => {
  const k = move(t, FA, F_LE, 0, 1), dz = move(t, F_LE, FB, 0, 1);
  return { z: 1.1 + 0.06 * k + 0.32 * dz + 0.004 * Math.sin(breathPhase(t)), cx: lerp(520, 556, dz), cy: lerp(980, 900, dz), rot: 0 };
};

// ================================================================== 4 SINCE (14.24-17.75): an old wall calendar by a louvred window, sun shafts
// with dust. [sejak] its pages flip from 2007 to 2019 (eased, accelerating, settling). Light amber grade (the past).
const [SA, SB] = SHOT_RANGE("since"), S_SE = CUE("sejak");
const flipT = (i: number) => S_SE + 0.12 + 1.45 * Math.pow(i / 12, 0.8); // the start of flip i (0..11)
const FLIPD = (i: number) => 0.34 - 0.2 * (i / 11);
const CALR = { x: 310, y: 730, w: 460, h: 660 };
const MONTHS = ["JANUARI", "FEBRUARI", "MAC", "APRIL", "MEI", "JUN", "JULAI", "OGOS", "SEPTEMBER", "OKTOBER", "NOVEMBER", "DISEMBER"];
function calPage(c: C2, p: Pal, x: number, y: number, w: number, h: number, year: number) {
  c.fillStyle = pc(p, "#f2ecd8", "#1a2236"); c.fillRect(x, y, w, h);
  // picture: padi field + hills (generic)
  const ph = h * 0.42, g = c.createLinearGradient(0, y, 0, y + ph); g.addColorStop(0, pc(p, "#9ab8c8", "#18284a")); g.addColorStop(1, pc(p, "#d8d4b0", "#1c2a44")); c.fillStyle = g; c.fillRect(x + 14, y + 14, w - 28, ph);
  c.fillStyle = pc(p, "#6a8a6a", "#0e1a2a"); c.beginPath(); c.moveTo(x + 14, y + 14 + ph * 0.6); for (let i = 0; i <= 10; i++) c.lineTo(x + 14 + (i / 10) * (w - 28), y + 14 + ph * (0.5 - 0.15 * Math.sin(i * 0.9 + year))); c.lineTo(x + w - 14, y + 14 + ph); c.lineTo(x + 14, y + 14 + ph); c.fill();
  c.fillStyle = pc(p, "#8aa84a", "#122030"); c.fillRect(x + 14, y + 14 + ph * 0.72, w - 28, ph * 0.28); c.strokeStyle = pc(p, "rgba(60,80,30,0.5)", "rgba(0,0,0,0.4)"); c.lineWidth = 1.5; c.beginPath(); for (let i = 0; i < 12; i++) { c.moveTo(x + 14, y + 14 + ph * (0.74 + i * 0.022)); c.lineTo(x + w - 14, y + 14 + ph * (0.74 + i * 0.022)); } c.stroke();
  txt(c, String(year), x + w / 2, y + ph + 64, 74, pc(p, "#b4141a", "#c83a40"), "center", 900);
  txt(c, MONTHS[(year * 7) % 12], x + w / 2, y + ph + 120, 22, pc(p, "#2a2420", "#3a4a6a"), "center", 800);
  const gx = x + 30, gy = y + ph + 150, cw = (w - 60) / 7; c.font = FONT(16, 700); c.textAlign = "center"; c.textBaseline = "middle";
  ["A", "I", "S", "R", "K", "J", "S"].forEach((d, i) => { c.fillStyle = pc(p, i === 0 ? "#b4141a" : "#3a3430", i === 0 ? "#6a3040" : "#3a4a6a"); c.fillText(d, gx + cw * (i + 0.5), gy); });
  const off = (year * 3) % 7; for (let dd = 1; dd <= 31; dd++) { const k = dd - 1 + off, col = k % 7, row = Math.floor(k / 7); c.fillStyle = pc(p, col === 0 ? "#b4141a" : "#2a2420", col === 0 ? "#6a3040" : "#34446a"); c.fillText(String(dd), gx + cw * (col + 0.5), gy + 32 + row * 30); }
  c.strokeStyle = pc(p, "rgba(120,100,70,0.35)", "rgba(0,0,0,0.3)"); c.lineWidth = 1; c.strokeRect(x, y, w, h);
}
function sinceWall(k: C2, p: Pal) {
  const wg = k.createLinearGradient(0, -300, 0, 2100); wg.addColorStop(0, pc(p, "#d4ccb2", "#0c1322")); wg.addColorStop(1, pc(p, "#ded6be", "#111a2c")); k.fillStyle = wg; k.fillRect(-300, -300, 1680, 2420);
  k.fillStyle = pc(p, "#86ac9c", "#0a1626"); k.fillRect(-300, 1500, 1680, 620); k.fillStyle = pc(p, "#5a8676", "#06101c"); k.fillRect(-300, 1496, 1680, 7);
  for (let i = 0; i < 60; i++) { k.fillStyle = pc(p, "rgba(120,100,60,0.12)", "rgba(0,0,0,0.15)"); k.beginPath(); k.arc(-250 + hash(i * 3.3) * 1600, -250 + hash(i * 5.9) * 2300, 10 + 40 * hash(i), 0, TAU); k.fill(); } // old paint blotches
  k.strokeStyle = pc(p, "rgba(60,50,36,0.4)", "rgba(0,0,0,0.4)"); k.lineWidth = 1.5; k.beginPath(); k.moveTo(860, -300); k.lineTo(880, 200); k.lineTo(850, 420); k.lineTo(900, 700); k.stroke(); // hairline crack
  // the louvred window (left): sky + leaves outside, glass blades, grille
  k.fillStyle = pc(p, "#f4f0dc", "#16223a"); k.fillRect(-120, 200, 300, 900);
  for (let i = 0; i < 30; i++) leafS(k, -120 + hash(i * 2.1) * 300, 220 + hash(i * 4.3) * 880, 50, hash(i) * 6, 14, pc(p, "rgba(110,140,80,0.6)", "rgba(10,24,30,0.7)"));
  k.strokeStyle = pc(p, "#9a9480", "#0c1424"); k.lineWidth = 6; k.beginPath(); for (let y = 220; y < 1100; y += 34) { k.moveTo(-120, y); k.lineTo(180, y + 8); } k.stroke();
  k.strokeStyle = pc(p, "#6a665a", "#060a14"); k.lineWidth = 16; k.strokeRect(-120, 200, 300, 900); k.fillStyle = pc(p, "#b8b09a", "#141c2e"); k.fillRect(-140, 1100, 340, 24);
  // old nail holes, a light switch, a faded rectangle where a poster was
  k.fillStyle = pc(p, "rgba(255,250,235,0.35)", "rgba(60,80,110,0.2)"); k.fillRect(840, 980, 170, 240); k.fillStyle = pc(p, "#ece6d4", "#18223a"); k.fillRect(900, 1300, 60, 90); k.fillStyle = pc(p, "#3a3430", "#04070e"); k.fillRect(922, 1325, 16, 30);
  for (let i = 0; i < 6; i++) { k.fillStyle = pc(p, "#3a3028", "#03050a"); k.beginPath(); k.arc(700 + hash(i * 3) * 300, 300 + hash(i * 5) * 500, 3, 0, TAU); k.fill(); }
}
function drawSince(c: C2, p: Pal, _u: number, t: number, L: LayerFn) {
  L(1); cached(c, p, "h20_since", -300, -300, 1680, 2420, 0.5, (k) => sinceWall(k, p));
  // sun patches from the louvres on the wall (moving slowly with the sun) with leaf shadows trembling
  const sx = 20 * Math.sin(t * 0.1);
  c.save(); c.globalAlpha = 0.9; for (let i = 0; i < 10; i++) { const y = 420 + i * 70 + sx; c.fillStyle = pc(p, "rgba(255,244,214,0.55)", "rgba(110,130,170,0.18)"); poly(c, [[200, y], [1000, y + 140], [1000, y + 170], [200, y + 24]]); c.fill(); } c.restore();
  for (let i = 0; i < 14; i++) { const x = 300 + hash(i * 3.1) * 700, y = 500 + hash(i * 5.7) * 800, a = 0.3 * Math.sin(t * 1.3 + i); c.globalAlpha = 0.35; leafS(c, x + 10 * Math.sin(t * 0.9 + i), y, 50, a + hash(i) * 6, 16, shade(p, 0.5)); c.globalAlpha = 1; }
  // the calendar: string + nail, slight sway, pages flipping from 2007 to 2019
  let n = 0; for (let i = 0; i < 12; i++) if (t >= flipT(i) + FLIPD(i)) n++;
  const cur = (() => { for (let i = 0; i < 12; i++) if (t >= flipT(i) && t < flipT(i) + FLIPD(i)) return i; return -1; })();
  const sw = 0.012 * Math.sin(t * 1.1) + (cur >= 0 ? 0.01 * Math.sin(t * 20) : 0), { x, y, w, h } = CALR;
  c.save(); c.translate(x + w / 2, y - 90); c.rotate(sw); c.translate(-(x + w / 2), -(y - 90));
  c.strokeStyle = pc(p, "#5a4a36", "#04070e"); c.lineWidth = 2.5; c.beginPath(); c.moveTo(x + 40, y + 6); c.lineTo(x + w / 2, y - 90); c.lineTo(x + w - 40, y + 6); c.stroke();
  c.fillStyle = shade(p, 0.3); c.fillRect(x + 12, y + 14, w, h);
  for (let i = 3; i >= 1; i--) { c.fillStyle = pc(p, "#e4dcc4", "#151c2e"); c.fillRect(x + i * 2, y + h - 6 + i * 3, w, 6); } // page stack edge
  calPage(c, p, x, y, w, h, 2007 + n + (cur >= 0 ? 1 : 0));
  if (cur >= 0) { // the top page lifting over the binding: squashed upward, curling, its back side showing
    const q = (t - flipT(cur)) / FLIPD(cur), e = q * q * (3 - 2 * q), ang = e * Math.PI;
    const hh = h * Math.cos(ang), lift = Math.sin(ang) * 40;
    if (hh > 0) { c.save(); c.beginPath(); c.rect(x - 40, y, w + 80, hh); c.clip(); c.translate(x, y); c.scale(1, hh / h); c.translate(-x, -y); calPage(c, p, x, y, w, h, 2007 + n); c.restore(); c.fillStyle = shade(p, 0.25 * Math.sin(ang)); c.fillRect(x, y, w, hh); }
    else { c.fillStyle = pc(p, "#e8e0c8", "#18203a"); c.fillRect(x - lift * 0.2, y + hh, w + lift * 0.4, -hh); c.strokeStyle = INKL(p, 0.4); c.lineWidth = 1.5; c.strokeRect(x - lift * 0.2, y + hh, w + lift * 0.4, -hh); }
  }
  c.fillStyle = pc(p, "#8a8476", "#1a2236"); c.fillRect(x - 6, y - 8, w + 12, 18); c.fillStyle = pc(p, "#3a3430", "#04070e"); for (let i = 0; i < 22; i++) { c.beginPath(); c.arc(x + 10 + i * (w - 20) / 21, y, 4, 0, TAU); c.fill(); } // spiral binding
  c.fillStyle = pc(p, "#3a3028", "#03050a"); c.beginPath(); c.arc(x + w / 2, y - 90, 6, 0, TAU); c.fill(); // nail
  c.restore();
  // a moth on the wall, a cicak, a fly orbiting the light, dust
  { const q = fmod(t / 7, 1), mv = sst(0.2, 0.5, q); cicak(c, p, 950 - 60 * mv, 1450 - 220 * mv, 18, -Math.PI / 2 - 0.3, t); }
  moth(c, p, 860, 540, 7, 0.2 + 0.1 * Math.sin(t * 3), 0.3);
  for (let i = 0; i < 3; i++) { const a = t * 2.2 + i * 2.1; c.fillStyle = pc(p, "#2a2620", "#b0b8c8"); c.beginPath(); c.arc(620 + 120 * Math.cos(a), 480 + 60 * Math.sin(a * 1.4), 2.2, 0, TAU); c.fill(); }
  specks(c, p, t, 50, 100, 1000, 300, 1600, 81, 0.45);
  fogBand(c, p, 1000, 120, lit(p) ? 0.12 : 0.2, t, 83, -300, 1380);
  L(1.35); fg(c, p, L, () => { c.fillRect(-80, -300, 110, 2500); }, 12);
  amber(c, p, t, 0.55);
}
const sinceLights = (_u: number, t: number): Light[] => [cone([30, 400], [700, 900], 340, 0.8, SUNC, 0.9), cone([30, 760], [760, 1350], 300, 0.6, SUNC, 0.8), spot(540, 990, 800, 0.4, NOON), spot(540, 960, 400, 0.15 + 0.02 * Math.sin(t), WARM)];
const sinceCam = (_u: number, t: number): Cam => ({ z: move(t, SA, SB, 1.12, 1.26), cx: move(t, SA, SB, 560, 548), cy: move(t, SA, SB, 960, 980), rot: 0 });

// ================================================================== 5 RICE (17.75-22.09): morning. a) a nurse at the clinic door, unlocking the
// padlock (keys); b) the glass door swings open, the morning light falls across the floor inside; c) [beras] close on rice grains scattered over
// the floor tiles in a sun shaft; she kneels and reaches toward them.
const [RA, RB] = SHOT_RANGE("rice"), R_OP = snap(RA + 1.35), R_BE = snap(CUE("beras"));
const RICE_N = 420;
/** grain i on the floor: three small heaps-ish clusters + a wide scatter */
const riceAt = (i: number): P2 => { const cl = i % 7, a = hash(i * 1.73) * TAU, r = Math.pow(hash(i * 2.91), cl < 3 ? 1.6 : 0.9) * (cl < 3 ? 160 : 440); return [560 + (cl < 3 ? -60 + 60 * cl : 0) + Math.cos(a) * r * 1.25, 1100 + Math.sin(a) * r * 0.5 + (cl < 3 ? 30 * cl : 0)]; };
function riceFloor(k: C2, p: Pal) {
  const g = k.createLinearGradient(0, -300, 0, 2100); g.addColorStop(0, pc(p, "#b4ac94", "#0b1222")); g.addColorStop(1, pc(p, "#c8c0a8", "#0e1626")); k.fillStyle = g; k.fillRect(-300, -300, 1680, 2420);
  // big terrazzo tiles in steep perspective (looking down along the floor)
  k.strokeStyle = pc(p, "rgba(60,50,36,0.4)", "rgba(0,0,0,0.45)"); k.lineWidth = 3; k.beginPath(); for (let i = -10; i < 12; i++) { k.moveTo(540 + i * 110, -300); k.lineTo(540 + i * 260, 2120); } for (let y = -300, s = 120; y < 2120; y += s, s *= 1.12) { k.moveTo(-300, y); k.lineTo(1380, y); } k.stroke();
  for (let i = 0; i < 1400; i++) { k.fillStyle = pc(p, ["rgba(90,80,60,0.4)", "rgba(250,246,230,0.45)", "rgba(150,120,80,0.35)", "rgba(60,90,80,0.3)"][i % 4], "rgba(40,60,90,0.35)"); const s = 2 + 3 * hash(i * 9.1); k.fillRect(-250 + hash(i * 2.3) * 1600, -250 + hash(i * 3.7) * 2350, s, s); }
  for (let i = 0; i < 30; i++) { k.fillStyle = pc(p, "rgba(70,60,40,0.15)", "rgba(0,0,0,0.2)"); k.beginPath(); k.ellipse(-200 + hash(i * 6.1) * 1500, -200 + hash(i * 8.3) * 2300, 40 + 60 * hash(i), 10 + 20 * hash(i), hash(i) * 3, 0, TAU); k.fill(); }
  // the grains: scattered in a loose arc, thicker in the middle (static)
  for (let i = 0; i < RICE_N; i++) { const [x, y] = riceAt(i);
    k.save(); k.translate(x, y); k.rotate(hash(i * 4.4) * Math.PI); k.fillStyle = pc(p, "#f8f4e6", "#3a4a6c"); k.beginPath(); k.ellipse(0, 0, 5, 2.3, 0, 0, TAU); k.fill(); k.strokeStyle = pc(p, "rgba(120,100,70,0.5)", "rgba(0,0,0,0.5)"); k.lineWidth = 1; k.stroke(); k.restore(); }
  // the door threshold + the edge of the glass door at the top-left, a doormat
  k.fillStyle = pc(p, "#8a8270", "#0e1626"); k.fillRect(-300, 180, 1680, 30); k.fillStyle = pc(p, "#7a5a3a", "#0a0e1a"); k.fillRect(120, 240, 420, 120); k.strokeStyle = INKL(p, 0.4); k.lineWidth = 2; k.beginPath(); for (let x = 130; x < 540; x += 12) { k.moveTo(x, 244); k.lineTo(x, 356); } k.stroke();
}
function drawRice(c: C2, p: Pal, _u: number, t: number, L: LayerFn) {
  if (t < R_BE) {
    const leaf = move(t, R_OP, R_OP + 1.1, 0, 1), k0 = move(t, RA + 0.25, RA + 1.15, 0, 1);
    drawClinicExt(c, p, L, t, { night: false, grilleOpen: move(t, RA + 0.1, RA + 0.9, 0.3, 0.92), peel: 0, gone: 0, lockShut: 0, lockSwing: 0, leaf, tube: 0, catTurn: 0.5 });
    L(1); const NHh = 300, x = 712, y = CL.base + 4;
    groundShadow(c, p, x - 20, y + 2, 70, 8, 0.35);
    // she unlocks: near hand at the lock stile with the keys (jingling), then pushes the glass leaf; finally looks down at the floor
    const lookDown = sst(R_OP + 0.6, R_OP + 1.3, t);
    const J = nurse(c, p, x, y, NHh, { dir: -1, head: lerp(0.05, 0.35, lookDown), lean: 0.06 + 0.08 * lookDown, gripB: "fist", reachB: t < R_OP ? [CL.dr + 2 + 3 * Math.sin(t * 9) * (1 - k0), 1030 - 6 * k0] : [lerp(CL.dr - 4, 560, leaf), 990], gripF: "fist", reachF: [x - 40, y - 0.5 * NHh], idle: { t, seed: 75, amount: 0.3 } }, t, { act: "worry", seed: 4 });
    { const a = J.anchB.c; c.strokeStyle = pc(p, "#c8b46a", "#4a5a7a"); c.lineWidth = 2; for (let i = 0; i < 3; i++) { const sw = 0.4 * Math.sin(t * 6 + i) * (1 - leaf); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(a[0] + Math.sin(sw + i * 0.5) * 12, a[1] + Math.cos(sw + i * 0.5) * 14); c.stroke(); } }
    c.fillStyle = pc(p, "#7a5a3a", "#0a0e1a"); c.fillRect(x + 4, y - 0.45 * NHh, 0.07 * NHh, 0.1 * NHh); // her handbag at the hip
    // morning: birds, mist, a dew sparkle on the hibiscus
    for (let i = 0; i < 6; i++) { const q = fmod(t * 0.8 + i * 0.37, 1); glowDot(c, 880 + hash(i * 3) * 170, 1150 + hash(i * 5) * 80, 8, 0.4 * Math.pow(pos(Math.sin(q * TAU)), 6), "255,250,230"); }
    return;
  }
  // c) close on the grains in the sun shaft; she kneels at the right and reaches
  L(1); cached(c, p, "h20_rice", -300, -300, 1680, 2420, 0.5, (k) => riceFloor(k, p));
  // grains glinting in the shaft, a few rolling as her fingers come near, an ant carrying one grain, dust
  const reach = settle(t, R_BE + 0.3, R_BE + 1.4, 0, 1);
  for (let i = 0; i < 40; i++) { const [x, y] = riceAt(i * 10 + 3); const gl = Math.pow(pos(Math.sin(t * (0.8 + hash(i) * 1.2) + i * 2.7)), 8);
    c.fillStyle = pc(p, `rgba(255,255,248,${0.8 * gl})`, `rgba(210,225,255,${0.7 * gl})`); c.beginPath(); c.arc(x, y, 2 + 2 * gl, 0, TAU); c.fill(); }
  for (let i = 0; i < 5; i++) { const rk = sst(R_BE + 0.9 + i * 0.08, R_BE + 1.6 + i * 0.1, t), x = 780 - i * 20 - 50 * rk, y = 1180 + i * 14 + 6 * rk; c.save(); c.translate(x, y); c.rotate(rk * 3 + i); c.fillStyle = pc(p, "#fbf8ec", "#4a5a7c"); c.beginPath(); c.ellipse(0, 0, 7, 3, 0, 0, TAU); c.fill(); c.restore(); }
  { const q = fmod(t / 9, 1), ax = lerp(1000, 640, q), ay = 1420 - 60 * Math.sin(q * 3); c.fillStyle = pc(p, "#2a1a10", "#03050a"); c.beginPath(); c.ellipse(ax, ay, 6, 3, 0.3, 0, TAU); c.arc(ax - 8, ay + 2, 3, 0, TAU); c.fill(); c.save(); c.translate(ax - 14, ay + 2); c.rotate(0.4); c.fillStyle = pc(p, "#fbf8ec", "#4a5a7c"); c.beginPath(); c.ellipse(0, 0, 7, 3, 0, 0, TAU); c.fill(); c.restore();
    c.strokeStyle = pc(p, "#2a1a10", "#03050a"); c.lineWidth = 1; c.beginPath(); for (let j = 0; j < 3; j++) { const lg = Math.sin(t * 20 + j * 2) * 3; c.moveTo(ax - 3 + j * 4, ay); c.lineTo(ax - 5 + j * 4 + lg, ay + 6); } c.stroke(); }
  specks(c, p, t, 50, 100, 1000, 200, 1500, 91, 0.5);
  // her: kneeling at the right, side view (no face close-up), hand reaching toward the grains
  L(1.05); const KH = 900, kx = 900, ky = 1650;
  groundShadow(c, p, kx - 40, ky + 4, 180, 20, 0.35);
  nurse(c, p, kx, ky, KH, { dir: -1, posture: "kneel", lean: 0.3 + 0.1 * reach, head: 0.5, gripF: "open", curlF: 0.3, reachF: [lerp(kx - 170, 770, reach), lerp(ky - 330, 1190, reach)], gripB: "fist", reachB: [kx - 110, ky - 300], idle: { t, seed: 77, amount: 0.2 } }, t, { act: "stand", seed: 77 });
  fogBand(c, p, 700, 100, lit(p) ? 0.12 : 0.2, t, 93, -300, 1380);
  L(1.4); fg(c, p, L, () => { c.fillRect(-80, -300, 100, 2500); }, 12);
}
function riceLights(_u: number, t: number): Light[] {
  if (t < R_BE) { const leaf = move(t, R_OP, R_OP + 1.1, 0, 1); return [...extLights(t, { night: false, tube: 0, sun: 0.75, sunX: -100 }), spot(540, 1000, 300, 0.45 * leaf, DAWN), spot(-200, 300, 1300, 0.35, SUNC)]; }
  return [cone([200, -200], [560, 1100], 360, 0.95, SUNC, 0.9), spot(560, 1080, 560, 0.55, SUNC), spot(540, 900, 1400, 0.3, DAWN)];
}
const riceCam = cutsCam([
  { a: RA, z0: 2.15, z1: 2.25, cx0: 610, cy0: 990, cx1: 600, cy1: 985 },
  { a: R_OP, z0: 2.3, z1: 2.55, cx0: 590, cy0: 990, cx1: 560, cy1: 1000 },
  { a: R_BE, z0: 1.12, z1: 1.22, cx0: 620, cy0: 1080, cx1: 600, cy1: 1110 },
], RB);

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
void sizeFor; void W; void H;
export const RAW_A: Shot[] = [
  hookShot(),
  { name: "nurses", a: NA, b: NB, dust: 0.5, draw: drawNurses, lights: nursesLights, amb: (_u, t) => (t >= N_SI ? 0.52 : 0.42), cam: nursesCam },
  { name: "figures", a: FA, b: FB, dust: 0.35, draw: drawFigures, lights: figuresLights, amb: (_u, t) => 0.16 - 0.05 * move(t, F_LE, F_LE + 1.6, 0, 1), cam: figuresCam },
  { name: "since", a: SA, b: SB, dust: 0.7, draw: drawSince, lights: sinceLights, amb: () => 0.42, cam: sinceCam },
  { name: "rice", a: RA, b: RB, dust: 0.6, draw: drawRice, lights: riceLights, amb: (_u, t) => (t < R_BE ? 0.5 : 0.36), cam: riceCam },
];
export const SHOTS_A: Shot[] = chain(RAW_A, ["nurses", "since"]);
