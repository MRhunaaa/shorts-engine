// Horror17 "Live Terputus" (Tinta Suluh 14), shots A: hook, who, cut, calls, search. QUALITY v2 + analytics rules (moving frame 0, loop).
// TRUE REPORT (Sinar Harian, MalaysiaGazette, mStar, 21/6/2026): Boss Ojang, 34, paranormal content creator, live stream at an abandoned
// resort in Ayer Keroh, Melaka, cut off at about 9 pm on 19 June 2026; Bomba, police and SWCorp searched; found weak 21 June. Nothing
// about WHY is reported, so nothing is shown: no ghosts, creatures, faces, shadows of beings. The horror device is the frozen live screen,
// the empty corridor and the unanswered phone. He is a real person: rig silhouette with a cap, no face close-up, no readable usernames.
// Every time comes from timeline.json via types.ts (CUE / SHOT_RANGE / walkPhase / cricketsOn / mist). In-shot hard cuts land on half
// frames (snap()); the frame straddling a hard shot boundary (hook->who, cut->calls) is drawn by the earlier shot (chain()).
// Two passes (dark navy / lit woodcut paper) multiplied by the light map; parallax L(depth) + manual pan offsets per depth; static detail
// cached ONCE per pass (p.mode) in offscreen canvases; only living details are drawn per frame. Emissive things (phone UI, screens,
// beacons) glow in the DARK pass only.
//
// LOOP HELPER (B agent's "question" shot must end on hook frame 0):
//   import * as A from "./scenesA";
//   A.drawLiveHook(c: C2, p: Pal, L: (depth: number) => void, t: number): void
//       t = the HOOK clock in seconds. Pass (t - QUESTION_END) so the last question frame draws t = 0 = hook frame 0.
//       Negative t is safe: everything is sin/fmod based; the freeze (CUE terputus) and the toilet insert (CUE tandas) only act for t >= them.
//   A.hookLights(t: number): Light[]   same t (torch cone in the stream image, screen glow; the toilet tube during the insert)
//   A.HOOK_CAM0: Cam = { z: 1.05, cx: 540, cy: 960, rot: 0 }   the hook's frame-0 camera
//   A.HOOK_AMB: number                  the hook's ambient
// Shared kit for scenesB is exported too (corridor, toilet, phone UI, cache helpers, ojang(), gimbal(), chain()).
import { C2, Pal } from "../horror1/paint";
import { Shot, Light, Cam, RGB, SHOT_RANGE, CUE, MOON, TORCH, WARM, NOON, BEACON, move, walkPhase, cricketsOn, mist, flick, W, H } from "./types";
import { lit, fg, fogBand, hash, clamp, lerp, gust, box } from "./kit";
import { stanley, penduduk, penyelamat, kawan, sizeFor, walkDistance, handAnchor } from "./cast";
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
export const cone = (o: P2, aim: P2, w: number, i: number, col: RGB = TORCH, beam = 0.8): Light => ({ k: "cone", ox: o[0], oy: o[1], tx: aim[0], ty: aim[1], w, r: w * 1.3, i, col, beam });
export const FONT = (px: number, wt = 800) => `${wt} ${Math.round(px * 10) / 10}px "DejaVu Sans", Arial, sans-serif`;
export const TUBE: RGB = [220, 242, 255], SCREENC: RGB = [165, 200, 255], SODIUM: RGB = [255, 166, 88], LED: RGB = [235, 240, 255], BLUEB: RGB = [80, 130, 255];

export function poly(c: C2, pts: P2[]) { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); }
export function rr(c: C2, x: number, y: number, w: number, h: number, r: number) { c.beginPath(); c.roundRect(x, y, w, h, r); }
export function txt(c: C2, s: string, x: number, y: number, px: number, col: string, al: CanvasTextAlign = "left", wt = 700) { c.font = FONT(px, wt); c.textAlign = al; c.textBaseline = "middle"; c.fillStyle = col; c.fillText(s, x, y); }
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
export function puff(c: C2, p: Pal, x: number, y: number, r: number, a: number, lcol = "226,220,206", dcol = "96,104,124") {
  if (a <= 0.003) return; const col = lit(p) ? lcol : dcol, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${col},${clamp(a)})`); g.addColorStop(0.6, `rgba(${col},${clamp(a * 0.5)})`); g.addColorStop(1, `rgba(${col},0)`);
  c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r);
}
export function moth(c: C2, p: Pal, x: number, y: number, s: number, flap: number, rot = 0) {
  c.save(); c.translate(x, y); c.rotate(rot); c.fillStyle = pc(p, "#4a3a28", "#c8c6b0"); const wv = s * (0.3 + 0.7 * flap);
  c.beginPath(); c.ellipse(-wv * 0.55, 0, wv * 0.6, s * 0.42, 0.5, 0, TAU); c.ellipse(wv * 0.55, 0, wv * 0.6, s * 0.42, -0.5, 0, TAU); c.fill(); c.restore();
}
/** moths circling a light point */
export function mothsAt(c: C2, p: Pal, x: number, y: number, r: number, n: number, t: number, seed: number, s = 5) {
  for (let m = 0; m < n; m++) { const a = t * (1.3 + 0.4 * hash(m + seed)) + m * 2.1 + seed, rr0 = r * (0.5 + 0.5 * hash(m * 3.1 + seed)); moth(c, p, x + Math.cos(a) * rr0, y + Math.sin(a * 1.3) * rr0 * 0.7, s, 0.5 + 0.5 * Math.sin(t * 24 + m * 1.7), Math.sin(a) * 0.6); }
}
export function fireflies(c: C2, t: number, n: number, x0: number, x1: number, y0: number, y1: number, seed: number, amt = 1, r = 12) {
  for (let i = 0; i < n; i++) {
    const fx = x0 + hash(i * 3.1 + seed) * (x1 - x0) + 30 * Math.sin(t * 0.3 + i * 1.7), fy = y0 + hash(i * 5.3 + seed) * (y1 - y0) + 16 * Math.sin(t * 0.45 + i);
    const fa = amt * (0.15 + 0.85 * Math.pow(pos(Math.sin(t * 1.1 + i * 2.2 + seed)), 2)); glowDot(c, fx, fy, r, fa * 0.7, "214,255,160"); c.fillStyle = `rgba(235,255,190,${clamp(fa)})`; c.beginPath(); c.arc(fx, fy, 1.6, 0, TAU); c.fill();
  }
}
export function groundShadow(c: C2, p: Pal, x: number, y: number, rx: number, ry: number, a = 0.4) { c.fillStyle = shade(p, a); c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fill(); }
/** drifting dust specks (both passes, faint) */
export function specks(c: C2, p: Pal, t: number, n: number, x0: number, x1: number, y0: number, y1: number, seed: number, a = 0.35) {
  for (let i = 0; i < n; i++) {
    const x = x0 + fmod(hash(i * 2.3 + seed) * (x1 - x0) + t * (4 + 6 * hash(i)) , x1 - x0), y = y0 + fmod(hash(i * 4.1 + seed) * (y1 - y0) - t * (3 + 5 * hash(i * 1.3)), y1 - y0);
    c.fillStyle = pc(p, `rgba(255,250,235,${a * (0.5 + 0.5 * Math.sin(t * 1.3 + i))})`, `rgba(170,190,230,${a * 0.8 * (0.5 + 0.5 * Math.sin(t * 1.3 + i))})`); c.beginPath(); c.arc(x, y, 1 + 1.5 * hash(i * 7.7), 0, TAU); c.fill();
  }
}
/** lanceolate leaf */
export function leafS(c: C2, x: number, y: number, L: number, a: number, w: number, fill: string) {
  const ca = Math.cos(a), sa = Math.sin(a), nx = -sa, ny = ca; c.fillStyle = fill; c.beginPath(); c.moveTo(x, y);
  c.quadraticCurveTo(x + ca * L * 0.4 + nx * w, y + sa * L * 0.4 + ny * w, x + ca * L, y + sa * L); c.quadraticCurveTo(x + ca * L * 0.4 - nx * w, y + sa * L * 0.4 - ny * w, x, y); c.fill();
}
export function lalang(c: C2, x: number, y: number, h: number, sway: number, seed: number, col: string, lw = 1.5) {
  c.strokeStyle = col; c.lineWidth = lw; c.beginPath();
  for (let i = 0; i < 5; i++) { const a = (hash(seed * 3.1 + i) - 0.5) * 0.7 + sway, hh = h * (0.6 + 0.4 * hash(seed + i * 1.7)); c.moveTo(x + i * 3 - 6, y); c.quadraticCurveTo(x + i * 3 - 6 + Math.sin(a) * hh * 0.5, y - hh * 0.6, x + i * 3 - 6 + Math.sin(a) * hh, y - hh * Math.cos(a)); }
  c.stroke();
}
/** coconut palm: trunk (x, y) base, height h, lean, fronds sway (rad) */
export function palm(c: C2, p: Pal, x: number, y: number, h: number, lean: number, sway: number, seed: number, trunk: string, leaf: string) {
  const tx = x + lean * h, ty = y - h;
  c.strokeStyle = trunk; c.lineWidth = Math.max(3, h * 0.035); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + lean * h * 0.2, y - h * 0.6, tx, ty); c.stroke();
  c.strokeStyle = INKL(p, 0.6); c.lineWidth = 1.2; c.beginPath(); for (let i = 1; i < 12; i++) { const q = i / 12, px = lerp(x, tx, q * q * 0.3 + q * 0.7), py = lerp(y, ty, q); c.moveTo(px - h * 0.017, py); c.lineTo(px + h * 0.017, py - 2); } c.stroke();
  for (let i = 0; i < 9; i++) {
    const a = -Math.PI / 2 + (i - 4) * 0.42 + sway * (0.6 + 0.4 * hash(seed + i)) + (hash(seed * 2 + i) - 0.5) * 0.2, L = h * (0.32 + 0.12 * hash(seed + i * 3.3));
    const ex = tx + Math.cos(a) * L, ey = ty + Math.sin(a) * L * 0.55 + L * 0.42 * Math.abs(Math.cos(a)), mx = tx + Math.cos(a) * L * 0.5, my = ty + Math.sin(a) * L * 0.45 - L * 0.06;
    c.strokeStyle = leaf; c.lineWidth = Math.max(1.5, h * 0.008); c.beginPath(); c.moveTo(tx, ty); c.quadraticCurveTo(mx, my, ex, ey); c.stroke();
    c.lineWidth = Math.max(1, h * 0.004); c.beginPath();
    for (let k = 1; k < 10; k++) { const q = k / 10, bx = (1 - q) * (1 - q) * tx + 2 * (1 - q) * q * mx + q * q * ex, by = (1 - q) * (1 - q) * ty + 2 * (1 - q) * q * my + q * q * ey, ll = L * 0.16 * (1 - q * 0.6); c.moveTo(bx, by); c.lineTo(bx + Math.cos(a + 0.9) * ll * 0.4, by + ll); c.moveTo(bx, by); c.lineTo(bx + Math.cos(a - 0.9) * ll * 0.4, by + ll * 0.9); }
    c.stroke();
  }
  c.fillStyle = trunk; for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(tx + (i - 1.5) * h * 0.02, ty + h * 0.03, h * 0.016, 0, TAU); c.fill(); }
}

// ------------------------------------------------------------------ people: Boss Ojang (rig silhouette with a cap, no pack) + gimbal
/** Boss Ojang = the cast's cap/tee/trekking-pants adult (stanley rig, no backpack). act: walk (gimbal held forward in the near hand),
 *  slump (sitting on the floor, weak), lie (on a stretcher), stand. weak 0..1. Returns the joints. */
export function ojang(c: C2, p: Pal, x: number, y: number, Hh: number, pose0: SidePose, t: number, o: { act?: "walk" | "slump" | "lie" | "stand"; weak?: number; gimbal?: boolean; screen?: number } = {}) {
  const act = o.act ?? "walk", d = pose0.dir ?? 1;
  if (act === "slump") return stanley(c, p, x, y, Hh, p.fig, pose0, { t, act: "slump", weak: o.weak ?? 0.85, pack: false, seed: 5 });
  if (act === "lie") return stanley(c, p, x, y, Hh, p.fig, pose0, { t, act: "lie", weak: o.weak ?? 0.8, pack: false, seed: 5 });
  const pose: SidePose = o.gimbal === false ? { ...pose0 } : { gripB: "fist", reachB: [x + d * 0.2 * Hh, y - 0.66 * Hh + 0.004 * Hh * Math.sin(t * 1.7)], head: 0.12, ...pose0 };
  const J = stanley(c, p, x, y, Hh, p.fig, pose, { t, act: act === "stand" ? "listen" : "hike", pack: false, seed: 5, weak: o.weak ?? 0 });
  if (o.gimbal !== false) gimbal(c, p, J, Hh, t, o.screen ?? 1);
  return J;
}
/** handheld 3-axis phone gimbal in the near fist: handle up from the hand, motor arms, the phone (edge-on, 3/4), a small LED light on top */
export function gimbal(c: C2, p: Pal, J: Joints, Hh: number, t: number, screen = 1) {
  const a = handAnchor(J, "B"), d = J.d, u = Hh, x = a.x, y = a.y, col = pc(p, "#1a1614", "#020308");
  c.save(); c.strokeStyle = col; c.fillStyle = col; c.lineCap = "round";
  c.lineWidth = 0.016 * u; c.beginPath(); c.moveTo(x, y + 0.03 * u); c.lineTo(x + d * 0.006 * u, y - 0.075 * u); c.stroke(); // handle
  c.lineWidth = 0.009 * u; c.beginPath(); c.moveTo(x + d * 0.006 * u, y - 0.075 * u); c.lineTo(x + d * 0.04 * u, y - 0.085 * u); c.lineTo(x + d * 0.045 * u, y - 0.11 * u); c.stroke(); // arms
  c.beginPath(); c.arc(x + d * 0.006 * u, y - 0.075 * u, 0.01 * u, 0, TAU); c.fill(); // motor
  const px = x + d * 0.05 * u, py = y - 0.125 * u; // phone (portrait, 3/4 from the back)
  c.save(); c.translate(px, py); c.rotate(d * 0.06 + 0.01 * Math.sin(t * 1.3)); rr(c, -0.012 * u, -0.06 * u, 0.026 * u, 0.12 * u, 0.006 * u); c.fill();
  c.strokeStyle = pc(p, "rgba(240,230,210,0.5)", "rgba(90,110,150,0.6)"); c.lineWidth = Math.max(1, 0.002 * u); c.stroke();
  c.fillStyle = pc(p, "#3a3430", "#0a1020"); c.beginPath(); c.arc(d * 0.004 * u, -0.045 * u, 0.004 * u, 0, TAU); c.fill(); // lens
  c.restore();
  c.fillStyle = col; rr(c, px - 0.012 * u, py - 0.085 * u, 0.024 * u, 0.014 * u, 0.003 * u); c.fill(); // LED panel on the cold shoe
  if (DK(p)) { glowDot(c, px + d * 0.006 * u, py - 0.078 * u, 0.08 * u, 0.75 * screen, "235,240,255"); c.fillStyle = `rgba(245,248,255,${0.9 * screen})`; c.fillRect(px - 0.008 * u, py - 0.081 * u, 0.016 * u, 0.006 * u);
    glowDot(c, px - d * 0.016 * u, py, 0.1 * u, 0.4 * screen, "160,200,255"); }
  c.restore();
}
/** the lens end of the gimbal light (for cones) */
export const gimbalLight = (J: Joints, Hh: number): P2 => { const a = handAnchor(J, "B"); return [a.x + J.d * 0.056 * Hh, a.y - 0.203 * Hh]; };
/** green SWCorp-style vest (no logo) with two reflective bands, drawn over the torso */
export function vest(c: C2, p: Pal, J: Joints) {
  const u = J.u, d = J.d, sh = J.sh, hp = J.hip, ax = hp[0] - sh[0], ay = hp[1] - sh[1], L = Math.hypot(ax, ay) || 1, nx = -ay / L, ny = ax / L;
  const f = (k: number, w: number): P2 => [lerp(sh[0], hp[0], k) + nx * w * d, lerp(sh[1], hp[1], k) + ny * w * d];
  const pts: P2[] = [f(-0.02, 0.05 * u), f(-0.02, -0.06 * u), f(0.92, -0.075 * u), f(0.92, 0.07 * u)];
  c.save(); c.fillStyle = pc(p, "#5f8a3a", "#0b1a16"); poly(c, pts); c.fill();
  c.strokeStyle = pc(p, "rgba(20,16,10,0.6)", "rgba(0,0,0,0.5)"); c.lineWidth = Math.max(1, 0.003 * u); c.stroke();
  c.fillStyle = pc(p, "#e8e4c8", "#3a4a6a"); for (const k of [0.45, 0.68]) { poly(c, [f(k, -0.068 * u), f(k, 0.064 * u), f(k + 0.06, 0.066 * u), f(k + 0.06, -0.07 * u)]); c.fill(); }
  c.restore();
}

// ================================================================== CORRIDOR (abandoned resort block): 3D-projected, used by hook (stream image), cut, B unknown
export type Cor = { vx: number; vy: number; f: number; eye: number };
export const prjC = (C: Cor, X: number, Y: number, Z: number): P2 => [C.vx + (C.f * X) / Z, C.vy + (C.f * (C.eye - Y)) / Z];
const CW = 1.5, CH = 2.9, ZN = 0.26, ZF = 15;
const CWALL = (p: Pal, k = 0) => pc(p, ["#8e8672", "#a09682", "#7c7462"][k % 3], ["#0b111e", "#0d1422", "#09101b"][k % 3]);
function corStatic(k: C2, p: Pal, C: Cor) {
  const P = (X: number, Y: number, Z: number) => prjC(C, X, Y, Z), q4 = (pts: P2[], fill: string | CanvasGradient) => { poly(k, pts); k.fillStyle = fill; k.fill(); };
  k.fillStyle = pc(p, "#2a2620", "#03050a"); k.fillRect(-300, -300, 1680, 2520);
  const fy = P(0, 0, ZF)[1], cy = P(0, CH, ZF)[1];
  const fg0 = k.createLinearGradient(0, fy, 0, 2100); fg0.addColorStop(0, pc(p, "#4e463a", "#04060c")); fg0.addColorStop(0.3, pc(p, "#7c705a", "#080c16")); fg0.addColorStop(1, pc(p, "#8e8064", "#0b101c"));
  q4([P(-CW, 0, ZN), P(-CW, 0, ZF), P(CW, 0, ZF), P(CW, 0, ZN)], fg0);
  const cg = k.createLinearGradient(0, -300, 0, cy); cg.addColorStop(0, pc(p, "#6e685a", "#080c16")); cg.addColorStop(1, pc(p, "#3e3a32", "#03050a"));
  q4([P(-CW, CH, ZN), P(-CW, CH, ZF), P(CW, CH, ZF), P(CW, CH, ZN)], cg);
  for (const s of [-1, 1]) { const wg = k.createLinearGradient(s < 0 ? -300 : 1380, 0, C.vx, 0); wg.addColorStop(0, CWALL(p, s < 0 ? 0 : 1)); wg.addColorStop(1, pc(p, "#3a362e", "#04070d")); q4([P(s * CW, 0, ZN), P(s * CW, 0, ZF), P(s * CW, CH, ZF), P(s * CW, CH, ZN)], wg); }
  q4([P(-CW, 0, ZF), P(CW, 0, ZF), P(CW, CH, ZF), P(-CW, CH, ZF)], pc(p, "#5e584a", "#060a14"));
  // end window: moonlit sky, treeline, broken panes, vines
  { const a = P(-0.6, 2.2, ZF), b = P(0.6, 0.9, ZF), g = k.createLinearGradient(0, a[1], 0, b[1]); g.addColorStop(0, pc(p, "#d4d0bc", "#24365a")); g.addColorStop(1, pc(p, "#b8b29a", "#16243e")); k.fillStyle = g; k.fillRect(a[0], a[1], b[0] - a[0], b[1] - a[1]);
    k.fillStyle = pc(p, "#3a3e30", "#050a14"); k.beginPath(); k.moveTo(a[0], b[1]); for (let x = a[0]; x <= b[0]; x += 3) k.lineTo(x, b[1] - 18 - 10 * Math.sin(x * 0.2) - 8 * hash(x)); k.lineTo(b[0], b[1]); k.fill();
    k.strokeStyle = pc(p, "#2a2620", "#02040a"); k.lineWidth = 4; k.strokeRect(a[0], a[1], b[0] - a[0], b[1] - a[1]); k.beginPath(); k.moveTo((a[0] + b[0]) / 2, a[1]); k.lineTo((a[0] + b[0]) / 2, b[1]); k.moveTo(a[0], (a[1] + b[1]) / 2); k.lineTo(b[0], (a[1] + b[1]) / 2); k.stroke();
    k.fillStyle = pc(p, "rgba(40,36,30,0.75)", "rgba(2,4,10,0.8)"); poly(k, [[a[0], a[1]], [a[0] + 26, a[1]], [a[0] + 8, a[1] + 30]]); k.fill(); poly(k, [[b[0], (a[1] + b[1]) / 2], [b[0] - 30, (a[1] + b[1]) / 2], [b[0], (a[1] + b[1]) / 2 + 22]]); k.fill(); }
  // floor tiles + cracks
  k.strokeStyle = pc(p, "rgba(30,24,16,0.35)", "rgba(0,0,0,0.4)"); k.lineWidth = 1.5; k.beginPath();
  for (let i = 0; i <= 10; i++) { const X = -CW + i * 0.3, a = P(X, 0, ZN + 0.3), b = P(X, 0, ZF); k.moveTo(a[0], a[1]); k.lineTo(b[0], b[1]); }
  for (let Z = 0.6; Z < ZF; Z += 0.3) { const a = P(-CW, 0, Z), b = P(CW, 0, Z); k.moveTo(a[0], a[1]); k.lineTo(b[0], b[1]); }
  k.stroke();
  k.strokeStyle = pc(p, "rgba(30,20,12,0.5)", "rgba(0,0,0,0.5)"); k.lineWidth = 2; k.beginPath(); for (let i = 0; i < 14; i++) { const Z = 0.7 + hash(i * 3.1) * 7, X = -1.2 + hash(i * 5.7) * 2.4; let q = P(X, 0, Z); k.moveTo(q[0], q[1]); for (let j = 0; j < 4; j++) { q = P(X + (hash(i + j * 9.1) - 0.5) * 0.4, 0, Z + 0.1 + j * 0.15); k.lineTo(q[0], q[1]); } } k.stroke();
  // ceiling grid, missing panels (dark holes) and stains, dead tube fixtures
  k.strokeStyle = pc(p, "rgba(30,24,16,0.4)", "rgba(0,0,0,0.45)"); k.lineWidth = 1.5; k.beginPath();
  for (let i = 0; i <= 5; i++) { const X = -CW + i * 0.6, a = P(X, CH, ZN + 0.2), b = P(X, CH, ZF); k.moveTo(a[0], a[1]); k.lineTo(b[0], b[1]); }
  for (let Z = 0.6; Z < ZF; Z += 0.6) { const a = P(-CW, CH, Z), b = P(CW, CH, Z); k.moveTo(a[0], a[1]); k.lineTo(b[0], b[1]); }
  k.stroke();
  for (let i = 0; i < 5; i++) for (let j = 1; j < 24; j++) { const hsh = hash(i * 17.1 + j * 3.3), X = -CW + i * 0.6, Z = j * 0.6; if (hsh < 0.16) { q4([P(X, CH, Z), P(X + 0.6, CH, Z), P(X + 0.6, CH, Z + 0.6), P(X, CH, Z + 0.6)], pc(p, "#141210", "#010205")); } else if (hsh < 0.34) { q4([P(X + 0.1, CH, Z + 0.1), P(X + 0.45, CH, Z + 0.08), P(X + 0.5, CH, Z + 0.5), P(X + 0.05, CH, Z + 0.45)], pc(p, "rgba(110,80,40,0.35)", "rgba(0,0,0,0.3)")); } }
  for (let j = 0; j < 6; j++) { const Z = 1.5 + j * 2.2; q4([P(-0.09, CH - 0.02, Z), P(0.09, CH - 0.02, Z), P(0.09, CH - 0.02, Z + 1.2), P(-0.09, CH - 0.02, Z + 1.2)], pc(p, "#cfc8b4", "#141c2c")); }
  // doors on both walls (some ajar: dark gap, nothing inside), plates, knobs, baseboards
  for (const s of [-1, 1]) for (let j = 0; j < 6; j++) {
    const Z0 = 1.3 + j * 2.2 + (s > 0 ? 0.8 : 0), Z1 = Z0 + 0.95, sd = j * 7 + (s > 0 ? 3 : 0), ajar = hash(sd * 1.9) < 0.4;
    q4([P(s * CW, 0, Z0 - 0.08), P(s * CW, 2.25, Z0 - 0.08), P(s * CW, 2.25, Z1 + 0.08), P(s * CW, 0, Z1 + 0.08)], pc(p, "#5a4a36", "#05080f"));
    q4([P(s * CW, 0, Z0), P(s * CW, 2.15, Z0), P(s * CW, 2.15, Z1), P(s * CW, 0, Z1)], pc(p, ["#8a6a48", "#9a7c56", "#76583a"][j % 3], "#0a0f1a"));
    if (ajar) { const g = 0.3 + 0.3 * hash(sd); q4([P(s * CW, 0, Z0), P(s * CW, 2.15, Z0), P(s * CW, 2.15, Z0 + g), P(s * CW, 0, Z0 + g)], pc(p, "#0e0c0a", "#000105")); }
    k.strokeStyle = INKL(p, 0.8); k.lineWidth = 1.5; k.beginPath(); for (const Y of [0.5, 1.4]) { const a = P(s * CW, Y, Z0 + 0.12), b = P(s * CW, Y, Z1 - 0.12); k.moveTo(a[0], a[1]); k.lineTo(b[0], b[1]); } k.stroke();
    const pl = P(s * CW, 1.8, Z0 + 0.4), pl2 = P(s * CW, 1.7, Z0 + 0.55); k.fillStyle = pc(p, "#d8d0b8", "#1a2438"); k.fillRect(pl[0], pl[1], pl2[0] - pl[0], pl2[1] - pl[1]);
    const kn = P(s * CW, 1.0, Z1 - 0.1); k.fillStyle = pc(p, "#c8b890", "#18223a"); k.beginPath(); k.arc(kn[0], kn[1], 40 / Z1, 0, TAU); k.fill();
  }
  k.strokeStyle = pc(p, "#3e3426", "#03050a"); k.lineWidth = 3; k.beginPath(); for (const s of [-1, 1]) { const a = P(s * CW, 0.12, ZN + 0.2), b = P(s * CW, 0.12, ZF); k.moveTo(a[0], a[1]); k.lineTo(b[0], b[1]); } k.stroke();
  // peeling paint, water stains, scribbles (unreadable)
  for (let i = 0; i < 90; i++) { const s = hash(i * 1.3) < 0.5 ? -1 : 1, Z = 1.4 + Math.pow(hash(i * 2.9), 1.2) * 11, Y = 0.2 + hash(i * 4.1) * 2.4, dz = 0.08 + 0.2 * hash(i * 5.5), dy = 0.04 + 0.14 * hash(i * 6.6);
    q4([P(s * CW, Y, Z), P(s * CW, Y + dy, Z + 0.05), P(s * CW, Y + dy * 0.8, Z + dz), P(s * CW, Y - 0.04, Z + dz * 0.9)], i % 3 ? pc(p, "rgba(220,212,190,0.22)", "rgba(40,54,80,0.18)") : pc(p, "rgba(60,48,32,0.25)", "rgba(0,0,0,0.3)")); }
  for (let i = 0; i < 22; i++) { const s = i % 2 ? -1 : 1, Z = 0.6 + hash(i * 3.7) * 11, w = 0.1 + 0.3 * hash(i), L0 = 0.6 + 1.6 * hash(i * 9.9); const a = P(s * CW, CH, Z), b = P(s * CW, CH - L0, Z + w * 0.3), c2 = P(s * CW, CH, Z + w);
    const g = k.createLinearGradient(a[0], a[1], b[0], b[1]); g.addColorStop(0, pc(p, "rgba(90,64,30,0.45)", "rgba(0,0,0,0.4)")); g.addColorStop(1, "rgba(0,0,0,0)"); poly(k, [a, b, c2]); k.fillStyle = g; k.fill(); }
  k.strokeStyle = pc(p, "rgba(40,30,30,0.45)", "rgba(30,40,70,0.5)"); k.lineWidth = 3; k.beginPath(); for (let i = 0; i < 7; i++) { const Z = 0.8 + i * 0.35; let q = P(-CW, 1.1 + 0.4 * hash(i), Z); k.moveTo(q[0], q[1]); for (let j = 0; j < 6; j++) { q = P(-CW, 1.1 + 0.5 * hash(i * 9 + j), Z + j * 0.05); k.lineTo(q[0], q[1]); } } k.stroke();
  // vines from the end window along the ceiling and walls
  k.strokeStyle = pc(p, "#4a5a2c", "#050c14"); k.lineWidth = 2.5;
  for (let i = 0; i < 8; i++) { const s = i % 2 ? -1 : 1; k.beginPath(); let q = P(s * (0.3 + 0.1 * i), 2.2, ZF); k.moveTo(q[0], q[1]); for (let j = 1; j < 10; j++) { q = P(s * Math.min(CW, 0.3 + 0.1 * i + j * 0.12), CH - 0.1 * hash(i + j), ZF - j * 0.5); k.lineTo(q[0], q[1]); } k.stroke();
    for (let j = 1; j < 10; j++) { const z = ZF - j * 0.5, q2 = P(s * Math.min(CW, 0.3 + 0.1 * i + j * 0.12), CH - 0.12, z); leafS(k, q2[0], q2[1], 180 / z, 1.2 + hash(i * 3 + j), 70 / z, pc(p, ["#5a6a34", "#6c7a40"][j % 2], "#06101a")); } }
  // floor debris: dead leaves, broken panels, puddle, a fallen chair, plastic bottle, newspaper
  for (let i = 0; i < 120; i++) { const Z = 0.6 + Math.pow(hash(i * 1.7), 1.3) * 12, X = (hash(i * 3.9) - 0.5) * 2.7 * (0.6 + 0.4 * hash(i * 8.1)), q = P(X, 0, Z), s = 55 / Z; k.fillStyle = pc(p, ["#9a7444", "#7a5a32", "#b08c58", "#6a4e2c"][i % 4], ["#0c1018", "#0a0e16", "#0e1320", "#080b13"][i % 4]); k.beginPath(); k.ellipse(q[0], q[1], s, s * 0.35, hash(i) * 3, 0, TAU); k.fill(); }
  for (let i = 0; i < 6; i++) { const Z = 1.2 + i * 1.6, X = (hash(i * 7.1) - 0.5) * 2; q4([P(X, 0.01, Z), P(X + 0.5, 0.01, Z + 0.1), P(X + 0.45, 0.01, Z + 0.5), P(X - 0.05, 0.01, Z + 0.45)], pc(p, "#c0b8a2", "#121a2a")); }
  { const c0 = P(-0.4, 0, 2.3); k.fillStyle = pc(p, "#3c3a34", "#0a1424"); k.beginPath(); k.ellipse(c0[0], c0[1], 170, 26, 0, 0, TAU); k.fill(); const g = k.createLinearGradient(0, c0[1] - 20, 0, c0[1] + 24); g.addColorStop(0, pc(p, "rgba(210,206,190,0.45)", "rgba(50,70,110,0.5)")); g.addColorStop(1, "rgba(0,0,0,0)"); k.fillStyle = g; k.beginPath(); k.ellipse(c0[0], c0[1], 150, 18, 0, 0, TAU); k.fill(); }
  { const b = P(0.95, 0, 3.4), s = 360 / 3.4; k.strokeStyle = pc(p, "#2a2018", "#03050c"); k.lineWidth = 5; k.beginPath(); k.moveTo(b[0] - s * 0.4, b[1]); k.lineTo(b[0] - s * 0.1, b[1] - s * 0.35); k.lineTo(b[0] + s * 0.35, b[1] - s * 0.3); k.lineTo(b[0] + s * 0.4, b[1]); k.moveTo(b[0] - s * 0.1, b[1] - s * 0.35); k.lineTo(b[0] - s * 0.2, b[1] - s * 0.75); k.moveTo(b[0] + s * 0.35, b[1] - s * 0.3); k.lineTo(b[0] + s * 0.1, b[1] - s * 0.05); k.stroke(); }
  { const b = P(-1.0, 0, 1.9); k.save(); k.translate(b[0], b[1] - 8); k.rotate(0.3); k.fillStyle = pc(p, "rgba(220,226,220,0.7)", "rgba(60,80,120,0.6)"); rr(k, -34, -12, 68, 24, 10); k.fill(); k.restore(); }
  { const b = P(0.4, 0, 1.6); k.save(); k.translate(b[0], b[1]); k.rotate(-0.15); k.fillStyle = pc(p, "#d8d0b6", "#1a2236"); k.fillRect(-90, -20, 180, 40); k.fillStyle = pc(p, "rgba(40,30,20,0.4)", "rgba(0,0,0,0.4)"); for (let i = 0; i < 6; i++) k.fillRect(-80, -14 + i * 6, 60 + 80 * hash(i), 2); k.restore(); }
}
/** corridor living details. aim = torch target (or null) */
function corLive(c: C2, p: Pal, C: Cor, t: number, aim: P2 | null, g0: number) {
  const P = (X: number, Y: number, Z: number) => prjC(C, X, Y, Z);
  if (DK(p)) { const w = P(0, 1.55, ZF); glowDot(c, w[0], w[1], 150, 0.32 + 0.03 * Math.sin(t * 0.7), "160,190,250"); }
  // hanging ceiling panel (hinged on one edge) swinging
  { const a = 0.55 + 0.07 * Math.sin(t * 0.9) * (0.6 + g0), X0 = 0.3, Z0 = 3.0, Z1 = 3.6, X1 = X0 + 0.6 * Math.cos(a), Y1 = CH - 0.6 * Math.sin(a);
    poly(c, [P(X0, CH, Z0), P(X0, CH, Z1), P(X1, Y1, Z1), P(X1, Y1, Z0)]); c.fillStyle = pc(p, "#b4ac96", "#101828"); c.fill(); c.strokeStyle = INKL(p, 0.9); c.lineWidth = 2; c.stroke(); }
  // dangling wires
  c.strokeStyle = pc(p, "#1c1814", "#010205"); c.lineWidth = 2.2;
  for (let i = 0; i < 5; i++) { const X = -1.1 + i * 0.55, Z = 1.6 + hash(i * 3.3) * 6, Lw = 0.4 + 0.6 * hash(i * 1.1), sw = 0.08 * Math.sin(t * (0.8 + 0.2 * i) + i * 1.7) * (0.5 + g0); const a = P(X, CH, Z), b = P(X + sw, CH - Lw, Z), m = P(X + sw * 0.3, CH - Lw * 0.6, Z); c.beginPath(); c.moveTo(a[0], a[1]); c.quadraticCurveTo(m[0], m[1], b[0], b[1]); c.stroke(); }
  // cobwebs in the top corners breathing
  for (const [s, Z] of [[-1, 1.2], [1, 2.0], [-1, 4.6]] as [number, number][]) { const o = P(s * CW, CH, Z), r = 260 / Z, b = 1 + 0.04 * Math.sin(t * 0.9 + Z); c.strokeStyle = pc(p, "rgba(250,248,240,0.4)", "rgba(150,170,210,0.3)"); c.lineWidth = 1; c.beginPath();
    for (let i = 0; i <= 6; i++) { const an = (s < 0 ? 0 : Math.PI / 2) + (i / 6) * (Math.PI / 2); c.moveTo(o[0], o[1]); c.lineTo(o[0] + Math.cos(an) * r * b * -s * -1, o[1] + Math.sin(an) * r); }
    for (let k2 = 1; k2 < 5; k2++) { for (let i = 0; i <= 6; i++) { const an = (s < 0 ? 0 : Math.PI / 2) + (i / 6) * (Math.PI / 2), rr0 = (k2 / 5) * r; const px = o[0] + Math.cos(an) * rr0 * b * -s * -1, py = o[1] + Math.sin(an) * rr0 + 3 * Math.sin(i + k2 + t); i ? c.lineTo(px, py) : c.moveTo(px, py); } } c.stroke(); }
  // skittering leaves
  for (let i = 0; i < 9; i++) { const Z = 1.2 + hash(i * 2.2) * 5, X = -1.3 + fmod(hash(i * 5.1) * 2.6 + t * 0.06 * (0.4 + hash(i)) * (0.5 + g0), 2.6), q = P(X, 0, Z), s = 60 / Z; c.fillStyle = pc(p, "#a07a48", "#0e1220"); c.beginPath(); c.ellipse(q[0], q[1] - 2, s, s * 0.32, Math.sin(t * 2 + i) * 0.6, 0, TAU); c.fill(); }
  // drips from a ceiling hole into the puddle + rings
  for (let i = 0; i < 2; i++) { const per = 2.1 + 0.6 * i, q = fmod(t / per + i * 0.4, 1), X = -0.5 + i * 0.25, Z = 2.3, top = P(X, CH, Z), bot = P(X, 0, Z), fall = clamp(q / 0.35);
    if (q < 0.35) { const yy = lerp(top[1], bot[1], fall * fall); c.fillStyle = pc(p, "rgba(230,236,240,0.8)", "rgba(150,180,230,0.7)"); c.beginPath(); c.ellipse(top[0], yy, 2.5, 5, 0, 0, TAU); c.fill(); }
    else { const r = (q - 0.35) * 260; c.strokeStyle = pc(p, `rgba(250,246,236,${0.6 * (1 - q)})`, `rgba(140,160,200,${0.5 * (1 - q)})`); c.lineWidth = 1.5; c.beginPath(); c.ellipse(bot[0], bot[1], r, r * 0.16, 0, 0, TAU); c.stroke(); } }
  // tattered curtain in the end window + vine tips
  { const a = P(-0.6, 2.2, ZF), b = P(-0.25, 0.95, ZF); c.fillStyle = pc(p, "rgba(200,190,170,0.75)", "rgba(40,56,90,0.75)"); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], a[1]); for (let i = 0; i <= 8; i++) { const yy = lerp(a[1], b[1], i / 8); c.lineTo(b[0] + 6 * Math.sin(t * 1.4 + i * 0.8) * (i / 8) * (0.5 + g0), yy); } c.lineTo(a[0], b[1]); c.fill(); }
  for (let i = 0; i < 6; i++) { const s = i % 2 ? -1 : 1, q = P(s * (0.4 + 0.12 * i), 2.25, ZF - 0.2), sw = 0.3 * Math.sin(t * 1.1 + i) * (0.5 + g0); c.strokeStyle = pc(p, "#4a5a2c", "#050c14"); c.lineWidth = 1.6; c.beginPath(); c.moveTo(q[0], q[1]); c.quadraticCurveTo(q[0] + 8 * sw, q[1] + 14, q[0] + 14 * sw, q[1] + 30 + 6 * i); c.stroke(); }
  // gecko on the left wall, slow
  { const q = P(-CW, 1.55 + 0.05 * Math.sin(t * 0.3), 2.6 + 0.08 * Math.sin(t * 0.21)), s = 30; c.fillStyle = pc(p, "#5a4a30", "#0a0e18"); c.beginPath(); c.ellipse(q[0], q[1], s * 0.18, s * 0.55, 0.3, 0, TAU); c.fill(); c.strokeStyle = c.fillStyle as string; c.lineWidth = 2.5; c.beginPath(); c.moveTo(q[0], q[1] + s * 0.5); c.quadraticCurveTo(q[0] + 8 * Math.sin(t * 0.7), q[1] + s, q[0] + 4, q[1] + s * 1.3); for (const [dx, dy] of [[-1, -0.3], [1, -0.3], [-1, 0.3], [1, 0.3]]) { c.moveTo(q[0], q[1] + dy * s); c.lineTo(q[0] + dx * s * 0.35, q[1] + dy * s + 4); } c.stroke(); }
  // loose newspaper corner lifting in the draught
  { const q = P(0.4, 0, 1.6), lift = 8 + 6 * Math.sin(t * 1.3) * (0.5 + g0); c.fillStyle = pc(p, "#e4dcc4", "#1c2438"); poly(c, [[q[0] + 60, q[1] - 30], [q[0] + 90, q[1] - 22], [q[0] + 84, q[1] - 22 - lift]]); c.fill(); }
  // moths in the torch
  if (aim) mothsAt(c, p, aim[0], aim[1] - 30, 90, 5, t, 3, 5);
  specks(c, p, t, 34, 100, 980, 300, 1700, 11, 0.3);
}
/** full corridor (cached static + live) in world coords */
export function drawCorridor(c: C2, p: Pal, C: Cor, key: string, t: number, aim: P2 | null) {
  cached(c, p, key, -300, -300, 1680, 2520, 0.6, (k) => corStatic(k, p, C));
  corLive(c, p, C, t, aim, gust(t));
}

// ================================================================== TOILET (public toilet block interior): hook insert + B found/weak
export const TUBE_Y = 640;
/** tube flicker: calm hum with soft dips and two short drop-outs per cycle (deterministic) */
export const tubeFlick = (t: number) => { const q = fmod(t, 3.7); return clamp(0.86 + 0.06 * Math.sin(t * 9.1) + 0.04 * Math.sin(t * 23.3) - 0.75 * gs(q - 1.2, 0.05) - 0.55 * gs(q - 1.38, 0.04) - 0.4 * gs(q - 3.1, 0.06)); };
function toiletStatic(k: C2, p: Pal) {
  const tile = pc(p, "#d6d2c2", "#101a2a"), tile2 = pc(p, "#c4bfae", "#0c1422");
  k.fillStyle = tile; k.fillRect(-200, -200, 1480, 1500);
  k.strokeStyle = pc(p, "rgba(60,50,40,0.3)", "rgba(0,0,0,0.4)"); k.lineWidth = 2; k.beginPath(); for (let x = -200; x < 1280; x += 60) { k.moveTo(x, -200); k.lineTo(x, 1300); } for (let y = -200; y < 1300; y += 60) { k.moveTo(-200, y); k.lineTo(1280, y); } k.stroke();
  for (let i = 0; i < 70; i++) { const x = -200 + Math.floor(hash(i * 3.1) * 24) * 60, y = -200 + Math.floor(hash(i * 5.3) * 25) * 60; k.fillStyle = i % 3 ? tile2 : pc(p, "rgba(120,100,60,0.35)", "rgba(0,0,0,0.35)"); k.fillRect(x + 1, y + 1, 58, 58); }
  k.fillStyle = pc(p, "#5e7a6a", "#0a1420"); k.fillRect(-200, 1000, 1480, 26); // trim band
  for (let i = 0; i < 26; i++) { const x = -200 + hash(i * 7.7) * 1480; const g = k.createLinearGradient(0, 300, 0, 1300); g.addColorStop(0, pc(p, "rgba(110,80,40,0.3)", "rgba(0,0,0,0.3)")); g.addColorStop(1, "rgba(0,0,0,0)"); k.fillStyle = g; k.fillRect(x, 300 + hash(i) * 300, 6 + 18 * hash(i * 2.2), 400 + 400 * hash(i * 3)); }
  // ceiling strip + tube fitting
  k.fillStyle = pc(p, "#8e887a", "#060a14"); k.fillRect(-200, -200, 1480, 470); k.fillStyle = pc(p, "#6e6a5e", "#04070e"); k.fillRect(-200, 250, 1480, 22);
  k.fillStyle = pc(p, "#a8a290", "#0e1422"); k.fillRect(170, TUBE_Y - 40, 400, 30); k.fillRect(200, TUBE_Y - 12, 20, 22); k.fillRect(520, TUBE_Y - 12, 20, 22);
  k.strokeStyle = pc(p, "#2a2620", "#02040a"); k.lineWidth = 2; k.beginPath(); k.moveTo(370, TUBE_Y - 40); k.lineTo(370, 272); k.stroke();
  // vent grille high right, exposed pipe
  k.fillStyle = pc(p, "#6a665a", "#060a14"); k.fillRect(860, 330, 160, 110); k.strokeStyle = INKL(p, 0.8); k.lineWidth = 3; k.beginPath(); for (let i = 0; i < 7; i++) { k.moveTo(866, 342 + i * 15); k.lineTo(1014, 342 + i * 15); } k.stroke();
  k.strokeStyle = pc(p, "#8a8070", "#0c1422"); k.lineWidth = 14; k.beginPath(); k.moveTo(-200, 300); k.lineTo(1280, 300); k.stroke();
  // mirror (stained, empty dark reflection of the opposite wall)
  k.fillStyle = pc(p, "#6e7470", "#0a1424"); k.fillRect(90, 700, 520, 300);
  const mg = k.createLinearGradient(90, 700, 610, 1000); mg.addColorStop(0, pc(p, "rgba(240,244,236,0.35)", "rgba(80,110,150,0.25)")); mg.addColorStop(0.5, "rgba(0,0,0,0)"); mg.addColorStop(1, pc(p, "rgba(240,244,236,0.15)", "rgba(80,110,150,0.15)")); k.fillStyle = mg; k.fillRect(90, 700, 520, 300);
  k.strokeStyle = pc(p, "rgba(60,64,60,0.6)", "rgba(0,0,0,0.5)"); k.lineWidth = 2; k.beginPath(); for (let x = 90; x < 610; x += 40) { k.moveTo(x, 700); k.lineTo(x, 1000); } k.stroke(); // reflected tile lines
  for (let i = 0; i < 40; i++) { k.fillStyle = pc(p, "rgba(60,50,30,0.35)", "rgba(0,0,0,0.4)"); k.beginPath(); k.arc(90 + hash(i * 2.1) * 520, 700 + Math.pow(hash(i * 3.7), 0.5) * 300, 3 + 12 * hash(i), 0, TAU); k.fill(); }
  k.strokeStyle = pc(p, "#7a7466", "#0e1626"); k.lineWidth = 8; k.strokeRect(90, 700, 520, 300);
  k.strokeStyle = pc(p, "rgba(30,30,30,0.6)", "rgba(120,140,180,0.4)"); k.lineWidth = 1.5; k.beginPath(); k.moveTo(480, 700); k.lineTo(520, 820); k.lineTo(470, 900); k.moveTo(520, 820); k.lineTo(600, 860); k.stroke(); // crack
  // counter with 3 basins, taps, soap dispenser, pipes underneath
  box(k, p, 60, 1040, 580, 50, pc(p, "#cfc8b4", "#141c2c"), 0.2, 3, 0.8, 3);
  for (let i = 0; i < 3; i++) { const x = 150 + i * 180; k.fillStyle = pc(p, "#9a968a", "#070c16"); k.beginPath(); k.ellipse(x, 1052, 62, 12, 0, 0, TAU); k.fill();
    k.strokeStyle = pc(p, "#6e6a60", "#18223a"); k.lineWidth = 7; k.beginPath(); k.moveTo(x, 1040); k.lineTo(x, 1006); k.quadraticCurveTo(x, 996, x + 18, 1000); k.stroke(); k.fillStyle = pc(p, "#8a867a", "#1a2438"); k.fillRect(x - 10, 1030, 20, 10);
    k.strokeStyle = pc(p, "#4a463e", "#04070e"); k.lineWidth = 8; k.beginPath(); k.moveTo(x, 1090); k.lineTo(x, 1180); k.quadraticCurveTo(x, 1210, x - 30, 1210); k.lineTo(x - 30, 1300); k.stroke(); }
  k.fillStyle = pc(p, "#e0dccc", "#1a2236"); rr(k, 620, 880, 50, 80, 8); k.fill();
  // cubicle partitions + doors (right): first door ajar (dark, empty), second shut
  for (let i = 0; i < 2; i++) { const x = 700 + i * 220; box(k, p, x, 560, 200, 760, pc(p, "#8a9c86", "#0c1624"), 0.3, 11 + i, 0.8, 3);
    k.fillStyle = pc(p, "#6a7a66", "#070e18"); k.fillRect(x + 6, 1320, 188, 8); k.fillStyle = pc(p, "#bcb6a2", "#18223a"); k.fillRect(x + 12, 900, 14, 40); k.fillStyle = pc(p, "#c04030", "#2a1420"); k.fillRect(x + 170, 920, 16, 10); }
  k.fillStyle = pc(p, "#262420", "#000104"); k.fillRect(700, 560, 70, 760); // ajar gap (dark)
  k.fillStyle = pc(p, "#4a4a40", "#03060c"); k.fillRect(690, 520, 470, 40); // partition top rail
  // floor: wet tiles, drain, a mop bucket, tissue
  const fg0 = k.createLinearGradient(0, 1300, 0, 2100); fg0.addColorStop(0, pc(p, "#a8a490", "#0a1220")); fg0.addColorStop(1, pc(p, "#8e8a78", "#070c16")); k.fillStyle = fg0; k.fillRect(-200, 1300, 1480, 820);
  k.strokeStyle = pc(p, "rgba(50,44,36,0.4)", "rgba(0,0,0,0.45)"); k.lineWidth = 2; k.beginPath(); for (let i = -12; i < 14; i++) { k.moveTo(540 + i * 40, 1300); k.lineTo(540 + i * 130, 2120); } for (let y = 1300, s = 30; y < 2120; y += s, s *= 1.25) { k.moveTo(-200, y); k.lineTo(1280, y); } k.stroke();
  k.fillStyle = pc(p, "rgba(220,226,226,0.35)", "rgba(50,70,110,0.35)"); for (let i = 0; i < 6; i++) { k.beginPath(); k.ellipse(200 + hash(i * 3.3) * 700, 1400 + hash(i * 5.1) * 500, 60 + 80 * hash(i), 10 + 10 * hash(i * 2), 0, 0, TAU); k.fill(); }
  k.fillStyle = pc(p, "#4a4840", "#03060c"); k.beginPath(); k.ellipse(540, 1560, 40, 10, 0, 0, TAU); k.fill();
  box(k, p, 40, 1330, 120, 130, pc(p, "#b8a450", "#141a26"), 0.3, 21, 0.8, 3); k.strokeStyle = pc(p, "#5a5040", "#04070e"); k.lineWidth = 5; k.beginPath(); k.moveTo(130, 1330); k.lineTo(230, 1060); k.stroke();
}
/** toilet living details (tube is emissive in the dark pass) */
export function drawToilet(c: C2, p: Pal, t: number, L: LayerFn) {
  const fl = tubeFlick(t);
  L(1); cached(c, p, "h17_toilet", -200, -200, 1480, 2320, 0.55, (k) => toiletStatic(k, p));
  // the tube itself + glow
  c.fillStyle = pc(p, "#f4f2ea", `rgba(${Math.round(150 + 105 * fl)},${Math.round(170 + 85 * fl)},${Math.round(190 + 65 * fl)},1)`); rr(c, 180, TUBE_Y - 12, 380, 20, 10); c.fill();
  if (DK(p)) { glowDot(c, 370, TUBE_Y, 300, 0.45 * fl, "220,240,255"); c.save(); c.translate(370, TUBE_Y); c.scale(3, 0.5); glowDot(c, 0, 0, 120, 0.5 * fl, "235,248,255"); c.restore(); glowDot(c, 350, 860, 260, 0.08 * fl, "200,220,240"); }
  c.fillStyle = pc(p, "rgba(60,50,40,0.5)", "rgba(0,0,0,0.5)"); c.fillRect(190, TUBE_Y - 8, 26, 12); c.fillRect(524, TUBE_Y - 8, 26, 12); // blackened tube ends
  mothsAt(c, p, 370, TUBE_Y + 10, 130, 6, t, 7, 6);
  // a tap drip + ring in the basin, the drip from the tube fitting, the hanging pull-cord
  for (let i = 0; i < 2; i++) { const x = i ? 168 : 348, q = fmod(t / (1.6 + i * 0.7) + i * 0.3, 1); if (q < 0.25) { c.fillStyle = pc(p, "rgba(230,236,240,0.8)", "rgba(150,180,230,0.7)"); c.beginPath(); c.ellipse(x, 1002 + q * 4 * 46, 2.4, 4.5, 0, 0, TAU); c.fill(); } else { const r = (q - 0.25) * 60; c.strokeStyle = pc(p, `rgba(250,246,236,${0.6 * (1 - q)})`, `rgba(140,160,200,${0.5 * (1 - q)})`); c.lineWidth = 1.2; c.beginPath(); c.ellipse(x - 18, 1052, r, r * 0.2, 0, 0, TAU); c.stroke(); } }
  c.strokeStyle = pc(p, "#3a3630", "#02040a"); c.lineWidth = 2; c.beginPath(); c.moveTo(560, TUBE_Y); c.quadraticCurveTo(562 + 4 * Math.sin(t * 0.9), TUBE_Y + 80, 560 + 6 * Math.sin(t * 0.9), TUBE_Y + 150); c.stroke();
  // the ajar door breathing on a draught (a few px), nothing inside
  { const g = 70 + 6 * Math.sin(t * 0.6) + 3 * Math.sin(t * 1.7); c.fillStyle = pc(p, "#8a9c86", "#0c1624"); c.fillRect(700 + g, 560, 6, 760); c.fillStyle = shade(p, 0.35); c.fillRect(700 + g - 8, 560, 8, 760); }
  // flies near the bin, a cockroach-free floor: a moving water sheen on the wet tiles, tissue paper lifting at the vent draught
  for (let i = 0; i < 4; i++) { const a = t * 2.4 + i * 1.7; c.fillStyle = pc(p, "#2a2620", "#b0b8c8"); c.beginPath(); c.arc(110 + 30 * Math.cos(a), 1300 + 20 * Math.sin(a * 1.3), 2.2, 0, TAU); c.fill(); }
  { const sx = 300 + 160 * Math.sin(t * 0.25); c.fillStyle = pc(p, "rgba(250,250,240,0.18)", "rgba(120,150,200,0.2)"); c.beginPath(); c.ellipse(sx, 1480, 120, 8, 0, 0, TAU); c.fill(); }
  { c.fillStyle = pc(p, "#f0ece0", "#2a3450"); const lf = 6 * Math.sin(t * 1.5); poly(c, [[1000, 1340], [1060, 1336], [1056, 1330 - lf], [1004, 1334 - lf * 0.5]]); c.fill(); }
  specks(c, p, t, 26, 120, 700, 500, 1100, 21, 0.35);
  fogBand(c, p, 760, 90, 0.18 * (0.6 + 0.4 * fl), t, 5, -200, 1280);
}
export const toiletLights = (t: number): Light[] => { const fl = tubeFlick(t); return [spot(370, TUBE_Y + 40, 900, 0.95 * fl, TUBE), spot(370, 1050, 700, 0.35 * fl, TUBE), spot(850, 1000, 500, 0.12 * fl, TUBE)]; };

// ================================================================== PHONE / LIVE UI (dark pass, emissive). Screen-local coords via a rect.
export type Rect = { x: number; y: number; w: number; h: number };
const NAME_COLS = ["232,90,80", "90,170,240", "240,190,70", "120,210,140", "200,130,230", "240,140,180"];
export const LIVE_COMMENTS = ["seram gila weh", "hati-hati bang", "gelapnya tempat ni", "masuk bilik hujung bang", "live ni real ke", "salam dari Johor", "bunyi apa tu", "jangan lama-lama bang", "tengok belakang bang", "suara bergema"];
export const FROZEN_COMMENTS = ["bang ok ke?", "skrin freeze?", "hello??", "kenapa senyap", "line putus ke", "bang??", "bang jawab la", "risau pulak"];
/** one live comment row (avatar dot, blurred name bar, text) */
function commentRow(c: C2, x: number, y: number, s: number, text: string, seed: number, a: number) {
  if (a <= 0.01) return;
  c.globalAlpha = clamp(a); c.fillStyle = `rgb(${NAME_COLS[seed % NAME_COLS.length]})`; c.beginPath(); c.arc(x + 15 * s, y, 15 * s, 0, TAU); c.fill();
  c.fillStyle = "rgba(220,225,235,0.55)"; rr(c, x + 40 * s, y - 20 * s, (50 + 50 * hash(seed * 1.7)) * s, 11 * s, 5 * s); c.fill(); // unreadable username
  c.fillStyle = "rgba(0,0,0,0.35)"; c.font = FONT(26 * s, 700); const tw = c.measureText(text).width; rr(c, x + 36 * s, y - 4 * s, tw + 18 * s, 34 * s, 14 * s); c.fill();
  txt(c, text, x + 45 * s, y + 13 * s, 26 * s, "rgba(255,255,255,0.96)", "left", 700); c.globalAlpha = 1;
}
/** scrolling comment column. list switches at tSwitch. */
function comments(c: C2, x: number, yb: number, s: number, t: number, per: number, tSwitch: number, rows = 5) {
  const n = Math.floor(t / per), f = t / per - n, ease = 1 - Math.pow(1 - clamp(f / 0.35), 3);
  for (let r = -1; r < rows; r++) {
    const idx = n - r, tAt = idx * per, list = tAt >= tSwitch ? FROZEN_COMMENTS : LIVE_COMMENTS, sd = Math.abs(Math.floor(hash(idx * 3.71) * 1000));
    const y = yb - (r + ease) * 58 * s + 58 * s, a = r === -1 ? ease : r >= rows - 1 ? 1 - ease : 1;
    commentRow(c, x, y, s, list[fmod(idx * 3 + (list === FROZEN_COMMENTS ? 0 : 1), list.length)], sd, a * (y < yb - (rows - 0.6) * 58 * s ? 0.4 : 1));
  }
}
/** the live stream overlay. live 1 = streaming (red), 0 = grey; frozen = 0..1 reconnect state; ended = 0..1 "Siaran tamat" card. */
export function liveUI(c: C2, S: Rect, t: number, o: { live: number; frozen: number; ended?: number; tSwitch: number; viewers: number; hearts?: number; clock?: string }) {
  const s = S.w / 912, X = (v: number) => S.x + v * s, Y = (v: number) => S.y + v * s;
  c.save(); rr(c, S.x, S.y, S.w, S.h, 40 * s); c.clip();
  // top + bottom scrims
  let g = c.createLinearGradient(0, S.y, 0, Y(260)); g.addColorStop(0, "rgba(0,0,0,0.55)"); g.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = g; c.fillRect(S.x, S.y, S.w, 260 * s);
  g = c.createLinearGradient(0, Y(1330), 0, S.y + S.h); g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,0,0,0.6)"); c.fillStyle = g; c.fillRect(S.x, Y(1330), S.w, S.h - 1330 * s);
  // status bar
  txt(c, o.clock ?? "9:03", X(52), Y(30), 24 * s, "rgba(255,255,255,0.92)", "left", 700);
  const bars = o.frozen > 0.5 ? 1 : 4; for (let i = 0; i < 4; i++) { c.fillStyle = i < bars ? "rgba(255,255,255,0.92)" : "rgba(255,255,255,0.3)"; c.fillRect(X(760 + i * 11), Y(38 - i * 5), 7 * s, (6 + i * 5) * s); }
  c.strokeStyle = "rgba(255,255,255,0.9)"; c.lineWidth = 2 * s; rr(c, X(818), Y(20), 44 * s, 22 * s, 5 * s); c.stroke(); c.fillStyle = "rgba(255,255,255,0.9)"; c.fillRect(X(822), Y(24), 26 * s, 14 * s); c.fillRect(X(864), Y(27), 4 * s, 8 * s);
  // LIVE badge (red -> grey), viewer pill, host pill (no readable name), close
  const lv = clamp(o.live), br = lerp(120, 232, lv), bg = lerp(120, 40, lv), bb = lerp(128, 58, lv);
  c.fillStyle = `rgb(${br | 0},${bg | 0},${bb | 0})`; rr(c, X(34), Y(74), 108 * s, 46 * s, 9 * s); c.fill();
  if (lv > 0.5) { c.fillStyle = `rgba(255,255,255,${0.6 + 0.4 * Math.sin(t * 5)})`; c.beginPath(); c.arc(X(54), Y(97), 6 * s, 0, TAU); c.fill(); }
  txt(c, "LIVE", X(lv > 0.5 ? 68 : 88), Y(98), 25 * s, lv > 0.5 ? "#fff" : "rgba(235,235,240,0.85)", lv > 0.5 ? "left" : "center", 900);
  c.fillStyle = "rgba(0,0,0,0.42)"; rr(c, X(152), Y(74), 150 * s, 46 * s, 23 * s); c.fill();
  c.strokeStyle = "rgba(255,255,255,0.9)"; c.lineWidth = 2.5 * s; c.beginPath(); c.ellipse(X(178), Y(97), 12 * s, 7 * s, 0, 0, TAU); c.stroke(); c.fillStyle = "#fff"; c.beginPath(); c.arc(X(178), Y(97), 3.5 * s, 0, TAU); c.fill();
  const v = Math.round(o.viewers); txt(c, v >= 1000 ? (v / 1000).toFixed(1) + "K" : String(v), X(200), Y(98), 24 * s, "#fff", "left", 800);
  c.fillStyle = "rgba(0,0,0,0.42)"; rr(c, X(34), Y(134), 250 * s, 56 * s, 28 * s); c.fill(); c.fillStyle = "rgb(90,90,100)"; c.beginPath(); c.arc(X(62), Y(162), 22 * s, 0, TAU); c.fill();
  c.fillStyle = "rgba(255,255,255,0.75)"; c.beginPath(); c.arc(X(62), Y(156), 8 * s, 0, TAU); c.fill(); c.beginPath(); c.ellipse(X(62), Y(176), 13 * s, 8 * s, 0, Math.PI, 0); c.fill();
  c.fillStyle = "rgba(230,232,240,0.55)"; rr(c, X(94), Y(148), 120 * s, 12 * s, 6 * s); c.fill(); c.fillStyle = "rgba(230,232,240,0.32)"; rr(c, X(94), Y(167), 80 * s, 9 * s, 4 * s); c.fill();
  c.fillStyle = "rgba(240,60,80,0.9)"; rr(c, X(222), Y(146), 50 * s, 32 * s, 16 * s); c.fill(); txt(c, "+", X(247), Y(162), 26 * s, "#fff", "center", 900);
  c.strokeStyle = "rgba(255,255,255,0.9)"; c.lineWidth = 4 * s; c.beginPath(); c.moveTo(X(842), Y(80)); c.lineTo(X(874), Y(112)); c.moveTo(X(874), Y(80)); c.lineTo(X(842), Y(112)); c.stroke();
  for (let i = 0; i < 3; i++) { c.fillStyle = `rgb(${NAME_COLS[(i * 2 + 1) % 6]})`; c.beginPath(); c.arc(X(700 + i * 34), Y(96), 17 * s, 0, TAU); c.fill(); c.strokeStyle = "rgba(0,0,0,0.5)"; c.lineWidth = 2 * s; c.stroke(); } // top viewers (dots)
  // comments + input bar + floating hearts
  if ((o.ended ?? 0) < 0.99) { c.globalAlpha = 1 - (o.ended ?? 0); comments(c, X(30), Y(1556), s, t, 0.85, o.tSwitch); c.globalAlpha = 1; }
  c.fillStyle = "rgba(0,0,0,0.4)"; rr(c, X(30), Y(1660), 560 * s, 54 * s, 27 * s); c.fill(); txt(c, "Tambah komen...", X(60), Y(1688), 24 * s, "rgba(255,255,255,0.6)", "left", 600);
  if (fmod(t, 1.1) < 0.55) { c.fillStyle = "rgba(255,255,255,0.7)"; c.fillRect(X(250), Y(1672), 2 * s, 30 * s); }
  for (let i = 0; i < 3; i++) { c.strokeStyle = "rgba(255,255,255,0.85)"; c.lineWidth = 3 * s; c.beginPath(); c.arc(X(660 + i * 80), Y(1687), 20 * s, 0, TAU); c.stroke(); }
  const hs = o.hearts ?? o.live;
  if (hs > 0.01) for (let i = 0; i < 9; i++) { const q = fmod(t / 2.6 + hash(i * 3.3), 1), hx = X(820 + 40 * Math.sin(q * 5 + i) + 20 * hash(i)), hy = Y(1640 - q * 300), sz = (10 + 6 * hash(i)) * s * (0.6 + 0.6 * q);
    c.globalAlpha = clamp(Math.min(q * 5, (1 - q) * 2.5)) * hs; c.fillStyle = `rgb(${NAME_COLS[i % 6]})`; c.beginPath(); c.moveTo(hx, hy + sz); c.bezierCurveTo(hx - sz * 1.6, hy - sz * 0.2, hx - sz * 0.6, hy - sz * 1.3, hx, hy - sz * 0.4); c.bezierCurveTo(hx + sz * 0.6, hy - sz * 1.3, hx + sz * 1.6, hy - sz * 0.2, hx, hy + sz); c.fill(); c.globalAlpha = 1; }
  // reconnect state: spinner + pill
  if (o.frozen > 0.01) { c.globalAlpha = clamp(o.frozen) * (1 - (o.ended ?? 0));
    const cx = X(456), cy = Y(760); c.lineWidth = 6 * s; c.strokeStyle = "rgba(255,255,255,0.25)"; c.beginPath(); c.arc(cx, cy, 34 * s, 0, TAU); c.stroke();
    const a0 = t * 4.2; c.strokeStyle = "rgba(255,255,255,0.92)"; c.beginPath(); c.arc(cx, cy, 34 * s, a0, a0 + 1.6 + 0.6 * Math.sin(t * 2.1)); c.stroke();
    c.fillStyle = "rgba(0,0,0,0.55)"; rr(c, X(276), Y(830), 360 * s, 54 * s, 27 * s); c.fill(); txt(c, "Menyambung semula…", X(456), Y(858), 25 * s, "rgba(255,255,255,0.92)", "center", 700); c.globalAlpha = 1; }
  // ended card
  if ((o.ended ?? 0) > 0.01) { const e = clamp(o.ended ?? 0); c.fillStyle = `rgba(6,7,10,${0.92 * e})`; c.fillRect(S.x, S.y, S.w, S.h); c.globalAlpha = e;
    c.fillStyle = "rgb(70,70,78)"; c.beginPath(); c.arc(X(456), Y(680), 70 * s, 0, TAU); c.fill(); c.fillStyle = "rgba(200,200,210,0.8)"; c.beginPath(); c.arc(X(456), Y(660), 26 * s, 0, TAU); c.fill(); c.beginPath(); c.ellipse(X(456), Y(724), 42 * s, 26 * s, 0, Math.PI, 0); c.fill();
    txt(c, "Siaran tamat", X(456), Y(820), 50 * s, "rgba(255,255,255,0.95)", "center", 800); txt(c, "Siaran langsung ini telah berakhir", X(456), Y(880), 26 * s, "rgba(200,200,210,0.85)", "center", 600);
    c.strokeStyle = "rgba(255,255,255,0.35)"; c.lineWidth = 2 * s; rr(c, X(316), Y(940), 280 * s, 60 * s, 30 * s); c.stroke(); txt(c, "Kembali", X(456), Y(970), 25 * s, "rgba(255,255,255,0.8)", "center", 700); c.globalAlpha = 1; }
  c.restore();
}

// ================================================================== 1 HOOK: a phone filling the frame in the dark, his live stream: the corridor, a torch beam swaying,
// comments scrolling. [terputus] the image freezes and glitches, LIVE turns grey, "Menyambung semula…", comments keep coming (worried).
// [tandas] hard cut-in: a buzzing fluorescent tube over a public toilet's sinks; then back to the frozen phone.
const [HA, HB] = SHOT_RANGE("hook"), TERP = CUE("terputus"), H_TO = snap(CUE("tandas")), H_BACK = snap(CUE("tandas") + 0.6);
export const HOOK_CAM0: Cam = { z: 1.05, cx: 540, cy: 960, rot: 0 };
export const HOOK_AMB = 0.07;
const PHB: Rect = { x: 56, y: 62, w: 968, h: 1796 };
export const HS: Rect = { x: 84, y: 96, w: 912, h: 1728 };
export const HCOR: Cor = { vx: 540, vy: 900, f: 380, eye: 1.55 };
export const HOOK_TERP = TERP;
/** stream image clock (frozen at [terputus]) */
const imgT = (t: number) => Math.min(t, TERP);
export const hookAim = (t: number): P2 => { const q = imgT(t); return [540 + 170 * Math.sin(q * 0.72 + 0.4) + 40 * Math.sin(q * 1.9), 1010 + 70 * Math.sin(q * 0.93 + 1.1)]; };
const bobOf = (t: number): P2 => { const q = imgT(t); return [10 * Math.sin(q * 2.4), 9 * Math.sin(q * 4.8 + 0.6)]; };
const frozenAt = (t: number) => sst(TERP + 0.4, TERP + 1.1, t);
const liveAt = (t: number) => 1 - sst(TERP + 0.15, TERP + 0.8, t);
/** glitch envelope: strong at the freeze, short pulses after */
const glitchAt = (t: number) => (t < TERP - 0.04 ? 0 : gs(t - TERP - 0.18, 0.2) + 0.6 * gs(t - TERP - 1.7, 0.07) + 0.5 * gs(t - TERP - 3.0, 0.06) + 0.7 * gs(t - TERP - 4.3, 0.08));
function hookPhoneBody(k: C2, p: Pal) {
  // the dark room around the phone (blanket folds, a pillow edge) and the phone body
  k.fillStyle = pc(p, "#1e1a16", "#010205"); k.fillRect(-200, -200, 1480, 2320);
  k.strokeStyle = pc(p, "rgba(90,80,66,0.5)", "rgba(30,40,64,0.5)"); k.lineWidth = 14; k.beginPath(); for (let i = 0; i < 7; i++) { k.moveTo(-200, 1880 + i * 40); k.quadraticCurveTo(540, 1830 + i * 50 + 40 * hash(i), 1280, 1900 + i * 36); } k.stroke();
  k.fillStyle = pc(p, "#121010", "#000003"); rr(k, PHB.x, PHB.y, PHB.w, PHB.h, 96); k.fill();
  k.strokeStyle = pc(p, "#5a5650", "#1a2440"); k.lineWidth = 4; rr(k, PHB.x + 2, PHB.y + 2, PHB.w - 4, PHB.h - 4, 94); k.stroke();
  k.fillStyle = pc(p, "#2a2826", "#05070e"); k.fillRect(PHB.x + PHB.w - 2, 420, 8, 140); k.fillRect(PHB.x - 6, 380, 8, 90); k.fillRect(PHB.x - 6, 500, 8, 90); // side buttons
}
/** THE LOOP FRAME: the phone in the dark showing his live stream. Pure function of t (negative t safe). */
export function drawLiveHook(c: C2, p: Pal, L: LayerFn, t: number) {
  if (t >= H_TO && t < H_BACK) { drawToilet(c, p, t, L); return; }
  L(1); cached(c, p, "h17_hk_body", -200, -200, 1480, 2320, 0.4, (k) => hookPhoneBody(k, p));
  const q = imgT(t), aim = hookAim(t), [bx, by] = bobOf(t), zm = 1.02 + 0.03 * sst(-6, TERP, q) + 0.006 * Math.sin(q * 0.5), gl = glitchAt(t), fr = frozenAt(t);
  const scene = (dx: number) => { c.save(); c.translate(HCOR.vx + bx + dx, HCOR.vy + by); c.scale(zm, zm); c.translate(-HCOR.vx, -HCOR.vy); drawCorridor(c, p, HCOR, "h17_hk_cor", q, aim); c.restore(); };
  c.save(); rr(c, HS.x, HS.y, HS.w, HS.h, 40); c.clip();
  if (gl < 0.02) scene(0);
  else { // glitch: horizontal bands shifted smoothly (deterministic, no per-frame random)
    const nb = 9; for (let i = 0; i < nb; i++) { const y0 = HS.y + (i / nb) * HS.h, hh = HS.h / nb + 1, dx = gl * 70 * Math.sin(t * 17 + i * 2.3) * (hash(i * 3.1) < 0.6 ? 1 : 0.2);
      c.save(); c.beginPath(); c.rect(HS.x, y0, HS.w, hh); c.clip(); scene(dx); c.restore(); }
    if (DK(p)) { c.globalCompositeOperation = "lighter"; for (let i = 0; i < 5; i++) { const yy = HS.y + fmod(hash(i * 7.3) * HS.h + t * 140 * (i + 1), HS.h), hh = 6 + 30 * hash(i * 2.1); c.fillStyle = `rgba(${i % 2 ? "255,40,80" : "40,200,255"},${0.25 * gl})`; c.fillRect(HS.x, yy, HS.w, hh); } c.globalCompositeOperation = "source-over"; }
  }
  // frozen: image dims + desaturates a little
  if (fr > 0.01) { c.fillStyle = pc(p, `rgba(40,36,32,${0.3 * fr})`, `rgba(0,0,6,${0.35 * fr})`); c.fillRect(HS.x, HS.y, HS.w, HS.h); }
  // screen: soft glass glare + fine scanlines (both passes faint)
  const gg = c.createLinearGradient(HS.x, HS.y, HS.x + HS.w, HS.y + HS.h); gg.addColorStop(0, pc(p, "rgba(255,255,255,0.08)", "rgba(140,170,230,0.06)")); gg.addColorStop(0.45, "rgba(0,0,0,0)"); c.fillStyle = gg; c.fillRect(HS.x, HS.y, HS.w, HS.h);
  c.restore();
  if (DK(p)) liveUI(c, HS, t, { live: liveAt(t), frozen: fr, tSwitch: TERP + 0.2, viewers: 1180 + 9 * (t + 8) + 40 * sst(TERP, TERP + 3, t), hearts: liveAt(t), clock: t < CUE("sembilan") ? "9:03" : "9:03" });
  else { c.fillStyle = "rgba(20,14,10,0.22)"; rr(c, HS.x + 30, HS.y + 74, 108, 46, 9); c.fill(); }
  // notch / camera hole + dust on the glass (both passes)
  c.fillStyle = "#000"; c.beginPath(); c.arc(540, HS.y + 34, 13, 0, TAU); c.fill();
  for (let i = 0; i < 14; i++) { c.fillStyle = pc(p, "rgba(255,250,235,0.25)", "rgba(170,190,230,0.22)"); c.beginPath(); c.arc(HS.x + hash(i * 2.9) * HS.w, HS.y + hash(i * 4.7) * HS.h, 1.2 + 1.6 * hash(i), 0, TAU); c.fill(); }
  // screen glow spilling on the blanket below
  if (DK(p)) glowDot(c, 540, 1880, 520, 0.18, "150,190,255");
}
export function hookLights(t: number): Light[] {
  if (t >= H_TO && t < H_BACK) return toiletLights(t);
  const aim = hookAim(t), [bx, by] = bobOf(t), fr = frozenAt(t), f = imgT(t) < TERP ? flick(t) : 0.95;
  return [
    cone([540 + bx, 1900 + by], [aim[0] + bx, aim[1] + by], 230, (0.95 - 0.25 * fr) * f, TORCH, 0.7), spot(aim[0] + bx, aim[1] + by, 260, 0.45 * (1 - 0.3 * fr), TORCH),
    spot(540, 860, 200, 0.22, MOON), spot(540, 960, 1100, 0.16, SCREENC), spot(540, 1880, 500, 0.12, SCREENC),
  ];
}
export const hookAmb = (t: number) => (t >= H_TO && t < H_BACK ? 0.12 : HOOK_AMB);
export const hookCam = (t: number): Cam => {
  if (t >= H_TO && t < H_BACK) return { z: move(t, H_TO, H_BACK, 1.42, 1.5), cx: move(t, H_TO, H_BACK, 380, 370), cy: 790, rot: 0 };
  if (t >= H_BACK) return { z: move(t, H_BACK, HB + 0.3, 1.2, 1.24), cx: 540, cy: 930, rot: 0 };
  return { z: move(t, 0, TERP + 0.2, HOOK_CAM0.z, 1.07) + move(t, TERP + 0.2, H_TO, 0, 0.11), cx: HOOK_CAM0.cx, cy: move(t, TERP + 0.2, H_TO, HOOK_CAM0.cy, 930), rot: 0 };
};
function hookShot(): Shot {
  return { name: "hook", a: HA, b: HB, dust: 0.25, draw: (c, p, _u, t, L) => drawLiveHook(c, p, L, t), lights: (_u, t) => hookLights(t), amb: (_u, t) => hookAmb(t), cam: (_u, t) => hookCam(t) };
}

// ================================================================== 2 WHO: the abandoned resort at night. a) wide tracking: Boss Ojang walks the cracked walkway past
// decayed chalets and the empty pool, gimbal + small LED light, comment bubbles floating up (walkPhase) b) [paranormal] medium on him, same
// world, the light raking a chalet door c) [terbiar] high wide of the whole decayed resort, his light a speck between the chalets.
const [WA, WB] = SHOT_RANGE("who"), W_PA = snap(CUE("paranormal")), W_TE = snap(CUE("terbiar"));
const OH = sizeFor("adult", "wide"), O_STR = 0.78, W_GY = 1270, W_X0 = 300;
const wPh = (t: number) => walkPhase(t) ?? 0;
const wDist = (t: number) => walkDistance(wPh(t), OH, { stride: O_STR });
/** camera pan (world px at depth 1): he drifts from x 330 to 470 on screen during a), stays put in b) */
const wPan = (t: number) => wDist(t) - move(t, WA, W_PA, 30, 170) - (t >= W_PA ? 0 : 0);
const wSX = (t: number) => W_X0 + wDist(t) - wPan(t); // his screen x
const CHALETS = [-260, 260, 780, 1300, 1820, 2340, 2860];
function rnSky(k: C2, p: Pal) {
  const g = k.createLinearGradient(0, -200, 0, 1300); g.addColorStop(0, pc(p, "#4a4a46", "#02040c")); g.addColorStop(0.5, pc(p, "#7a7666", "#0a1428")); g.addColorStop(1, pc(p, "#9a9076", "#14223c")); k.fillStyle = g; k.fillRect(-300, -200, 2400, 1500);
  for (let i = 0; i < 140; i++) { k.fillStyle = pc(p, "rgba(250,246,236,0.5)", "rgba(200,212,240,0.6)"); k.fillRect(-300 + hash(i * 7.7) * 2400, -200 + hash(i * 3.1) * 800, 1.8, 1.8); }
  k.fillStyle = pc(p, "#3a4030", "#050b16"); k.beginPath(); k.moveTo(-300, 1100); for (let x = -300; x <= 2100; x += 16) k.lineTo(x, 860 - 70 * Math.sin(x * 0.0025 + 1) - 30 * Math.sin(x * 0.011) - 14 * hash(x)); k.lineTo(2100, 1300); k.lineTo(-300, 1300); k.fill();
  for (let i = 0; i < 26; i++) { const x = -300 + hash(i * 4.4) * 2400, y = 900 - 40 * hash(i); k.fillStyle = pc(p, "#323828", "#040912"); k.beginPath(); k.ellipse(x, y - 40, 60 + 50 * hash(i * 2), 50 + 30 * hash(i * 3), 0, 0, TAU); k.fill(); }
  k.fillStyle = pc(p, "#2e3226", "#030710"); k.fillRect(1500, 640, 14, 300); k.fillRect(1466, 600, 82, 60); // old water tower
  k.strokeStyle = pc(p, "#2e3226", "#030710"); k.lineWidth = 4; k.beginPath(); k.moveTo(1470, 940); k.lineTo(1500, 660); k.moveTo(1544, 940); k.lineTo(1514, 660); k.stroke();
}
export function chalet(k: C2, p: Pal, x: number, y: number, s: number, seed: number) {
  const w = 360 * s, h = 230 * s, roof = 190 * s, wd = pc(p, ["#9a7a54", "#8a6a46", "#a8885c"][seed % 3], "#0f1626"), dk = pc(p, "#2a2018", "#02040a");
  for (let i = 0; i < 5; i++) { k.fillStyle = dk; k.fillRect(x + 10 * s + i * (w - 30 * s) / 4, y - 40 * s, 12 * s, 40 * s); } // stilts
  box(k, p, x, y - 40 * s - h, w, h, wd, 0.35, seed, 0.8, 3);
  k.strokeStyle = INKL(p, 0.6); k.lineWidth = 1.5; k.beginPath(); for (let i = 1; i < 9; i++) { k.moveTo(x, y - 40 * s - h + i * h / 9); k.lineTo(x + w, y - 40 * s - h + i * h / 9 + 2); } k.stroke(); // planks
  // roof with a hole and missing tiles
  k.fillStyle = pc(p, "#7a4a34", "#0b0f1c"); poly(k, [[x - 40 * s, y - 40 * s - h], [x + w / 2, y - 40 * s - h - roof], [x + w + 40 * s, y - 40 * s - h]]); k.fill();
  k.strokeStyle = INKL(p, 0.7); k.lineWidth = 2; k.beginPath(); for (let i = 1; i < 7; i++) { const yy = y - 40 * s - h - roof + i * roof / 7, hw = (i / 7) * (w / 2 + 40 * s); k.moveTo(x + w / 2 - hw, yy); k.lineTo(x + w / 2 + hw, yy); } k.stroke();
  k.fillStyle = pc(p, "#1c1612", "#000206"); poly(k, [[x + w * 0.55, y - 40 * s - h - roof * 0.62], [x + w * 0.72, y - 40 * s - h - roof * 0.3], [x + w * 0.6, y - 40 * s - h - roof * 0.18], [x + w * 0.5, y - 40 * s - h - roof * 0.4]]); k.fill();
  // door (ajar, dark), broken window (dark, shards), number plate, steps, vines
  k.fillStyle = dk; k.fillRect(x + w * 0.12, y - 40 * s - h * 0.85, w * 0.2, h * 0.85); k.fillStyle = wd; k.fillRect(x + w * 0.12, y - 40 * s - h * 0.85, w * 0.07, h * 0.85);
  k.fillStyle = dk; k.fillRect(x + w * 0.5, y - 40 * s - h * 0.75, w * 0.36, h * 0.4); k.fillStyle = pc(p, "#5a5a50", "#0e1830"); poly(k, [[x + w * 0.5, y - 40 * s - h * 0.75], [x + w * 0.62, y - 40 * s - h * 0.75], [x + w * 0.5, y - 40 * s - h * 0.58]]); k.fill();
  k.strokeStyle = wd; k.lineWidth = 4 * s; k.beginPath(); k.moveTo(x + w * 0.68, y - 40 * s - h * 0.75); k.lineTo(x + w * 0.68, y - 40 * s - h * 0.35); k.stroke();
  k.fillStyle = pc(p, "#d8ccb0", "#1a2438"); k.fillRect(x + w * 0.36, y - 40 * s - h * 0.8, 26 * s, 16 * s);
  for (let i = 0; i < 3; i++) { k.fillStyle = pc(p, "#7a6a50", "#0a0f1a"); k.fillRect(x + w * 0.1 - i * 10 * s, y - 40 * s + i * 13 * s, w * 0.26, 8 * s); }
  k.strokeStyle = pc(p, "#4a5a2c", "#050c14"); k.lineWidth = 2.5; for (let v = 0; v < 4; v++) { const vx = x + w * (0.2 + 0.25 * v); k.beginPath(); k.moveTo(vx, y - 40 * s - h - 10); for (let j = 1; j < 8; j++) k.lineTo(vx + 14 * Math.sin(j + v + seed), y - 40 * s - h + j * h / 9); k.stroke(); for (let j = 1; j < 8; j++) leafS(k, vx + 14 * Math.sin(j + v + seed), y - 40 * s - h + j * h / 9, 16 * s, hash(j + v) * 6, 6 * s, pc(p, "#5a6a34", "#06101a")); }
}
function rnMid(k: C2, p: Pal) {
  CHALETS.forEach((x, i) => chalet(k, p, x, 1160, 1, i + 2));
  for (let i = 0; i < 70; i++) { const x = -400 + hash(i * 3.3) * 3600; lalang(k, x, 1170, 40 + 60 * hash(i), (hash(i * 2) - 0.5) * 0.4, i, pc(p, "#5a603e", "#071020"), 1.6); }
  for (let i = 0; i < 30; i++) { const x = -400 + hash(i * 5.7) * 3600; k.fillStyle = pc(p, ["#4e5a30", "#5e6a38"][i % 2], "#060e1a"); k.beginPath(); k.ellipse(x, 1150, 50 + 40 * hash(i), 30 + 20 * hash(i * 3), 0, 0, TAU); k.fill(); } // shrubs
  // the faded resort signboard (blank, peeling: no brand text)
  { const x = 120, y = 1160; k.fillStyle = pc(p, "#2a2018", "#02040a"); k.fillRect(x, y - 330, 16, 330); k.fillRect(x + 300, y - 330, 16, 330);
    box(k, p, x - 20, y - 420, 356, 140, pc(p, "#b8ae92", "#141c2e"), 0.25, 61, 0.8, 4);
    for (let i = 0; i < 18; i++) { k.fillStyle = pc(p, "rgba(70,60,40,0.35)", "rgba(0,0,0,0.4)"); k.fillRect(x + hash(i * 3.1) * 300, y - 410 + hash(i * 1.7) * 120, 10 + 40 * hash(i), 4 + 10 * hash(i * 2)); }
    k.fillStyle = pc(p, "rgba(150,70,50,0.35)", "rgba(40,30,50,0.4)"); rr(k, x + 20, y - 395, 120, 30, 8); k.fill(); rr(k, x + 20, y - 345, 230, 22, 8); k.fill(); } // ghosted paint blocks of an old logo, unreadable
  // dead lamp posts
  for (let i = 0; i < 6; i++) { const x = 0 + i * 560; k.fillStyle = pc(p, "#2a2622", "#02040a"); k.fillRect(x, 820, 10, 440); k.fillRect(x - 30, 812, 70, 14); k.fillStyle = pc(p, "#9a9480", "#141c2c"); k.beginPath(); k.ellipse(x + 5, 830, 22, 8, 0, 0, TAU); k.fill(); }
}
function rnPath(k: C2, p: Pal) {
  k.fillStyle = pc(p, "#8a8270", "#0a0f1a"); k.fillRect(-400, 1185, 3600, 110);
  k.strokeStyle = INKL(p, 0.6); k.lineWidth = 2; k.beginPath(); for (let x = -400; x < 3200; x += 120) { k.moveTo(x, 1186); k.lineTo(x + 10, 1294); } k.stroke();
  k.lineWidth = 1.5; k.beginPath(); for (let i = 0; i < 60; i++) { const x = -400 + hash(i * 2.7) * 3600; k.moveTo(x, 1190 + 90 * hash(i)); k.lineTo(x + 30 * hash(i * 3) - 15, 1200 + 80 * hash(i * 5)); k.lineTo(x + 40 * hash(i * 7) - 10, 1230 + 60 * hash(i * 9)); } k.stroke();
  for (let i = 0; i < 90; i++) { const x = -400 + hash(i * 1.9) * 3600; lalang(k, x, 1200 + 90 * hash(i * 4), 14 + 20 * hash(i), 0, i + 40, pc(p, "#6a7040", "#0a1424"), 1.2); }
  for (let i = 0; i < 160; i++) { const x = -400 + hash(i * 3.9) * 3600, y = 1190 + hash(i * 2.2) * 100; k.fillStyle = pc(p, ["#9a7444", "#7a5a32", "#b08c58"][i % 3], "#0c1018"); k.beginPath(); k.ellipse(x, y, 8, 3, hash(i) * 3, 0, TAU); k.fill(); }
  // the empty pool below the walkway: rim tiles, basin sloping to the deep end, dead-leaf drift, ladder, black puddle, a chair
  k.fillStyle = pc(p, "#d0c8b0", "#141c2e"); k.fillRect(-400, 1295, 3600, 26);
  k.strokeStyle = INKL(p, 0.5); k.lineWidth = 1.5; k.beginPath(); for (let x = -400; x < 3200; x += 40) { k.moveTo(x, 1295); k.lineTo(x, 1321); } k.stroke();
  const pg = k.createLinearGradient(0, 1321, 0, 2100); pg.addColorStop(0, pc(p, "#6e8a86", "#0a1626")); pg.addColorStop(1, pc(p, "#5a6e68", "#060e1a")); k.fillStyle = pg; k.fillRect(-400, 1321, 3600, 800);
  k.strokeStyle = pc(p, "rgba(30,40,40,0.35)", "rgba(0,0,0,0.4)"); k.lineWidth = 1.5; k.beginPath(); for (let x = -400; x < 3200; x += 50) { k.moveTo(x, 1321); k.lineTo(x - 10, 2100); } for (let y = 1360; y < 2100; y += 50) { k.moveTo(-400, y); k.lineTo(3200, y); } k.stroke();
  for (let i = 0; i < 40; i++) { const x = -400 + hash(i * 6.1) * 3600, y = 1340 + hash(i * 2.3) * 700; k.fillStyle = pc(p, "rgba(40,50,40,0.4)", "rgba(0,0,0,0.4)"); k.beginPath(); k.ellipse(x, y, 30 + 80 * hash(i), 10 + 20 * hash(i * 3), 0, 0, TAU); k.fill(); } // algae stains
  for (let i = 0; i < 700; i++) { const x = -400 + hash(i * 1.37) * 3600, y = 1500 + Math.pow(hash(i * 2.71), 0.7) * 600; k.fillStyle = pc(p, ["#9a7444", "#7a5a32", "#b08c58", "#5e4a2c"][i % 4], ["#0c1018", "#0a0e16", "#0e1320", "#080b13"][i % 4]); k.beginPath(); k.ellipse(x, y, 10 + 6 * hash(i), 4, hash(i * 9) * 3, 0, TAU); k.fill(); }
  for (const lx of [560, 1880]) { k.strokeStyle = pc(p, "#c0bcb0", "#1a2438"); k.lineWidth = 7; k.beginPath(); k.moveTo(lx, 1250); k.quadraticCurveTo(lx + 10, 1230, lx + 30, 1270); k.lineTo(lx + 30, 1520); k.moveTo(lx + 60, 1250); k.quadraticCurveTo(lx + 70, 1230, lx + 90, 1270); k.lineTo(lx + 90, 1520); k.stroke(); }
  k.fillStyle = pc(p, "#1e2422", "#01040a"); k.beginPath(); k.ellipse(1200, 1900, 420, 60, 0, 0, TAU); k.fill();
  { const x = 980, y = 1640; k.strokeStyle = pc(p, "#e0dccc", "#1e2840"); k.lineWidth = 6; k.beginPath(); k.moveTo(x, y); k.lineTo(x + 20, y - 70); k.lineTo(x + 90, y - 74); k.lineTo(x + 100, y); k.moveTo(x + 20, y - 70); k.lineTo(x + 10, y - 150); k.lineTo(x + 70, y - 156); k.stroke(); }
}
/** comment bubble floating up (dark pass: glowing; lit pass: pale paper) */
function bubble(c: C2, p: Pal, x: number, y: number, s: number, a: number, seed: number) {
  if (a <= 0.01) return; c.globalAlpha = clamp(a);
  c.fillStyle = pc(p, "rgba(245,240,226,0.85)", "rgba(28,34,52,0.85)"); rr(c, x, y, 120 * s, 38 * s, 16 * s); c.fill();
  c.beginPath(); c.moveTo(x + 18 * s, y + 38 * s); c.lineTo(x + 10 * s, y + 50 * s); c.lineTo(x + 30 * s, y + 38 * s); c.fill();
  c.fillStyle = `rgb(${NAME_COLS[seed % 6]})`; c.beginPath(); c.arc(x + 18 * s, y + 19 * s, 9 * s, 0, TAU); c.fill();
  c.fillStyle = pc(p, "rgba(60,50,40,0.6)", "rgba(220,226,240,0.7)"); rr(c, x + 34 * s, y + 10 * s, (50 + 30 * hash(seed)) * s, 7 * s, 3 * s); c.fill(); rr(c, x + 34 * s, y + 22 * s, (30 + 40 * hash(seed * 2)) * s, 7 * s, 3 * s); c.fill();
  c.globalAlpha = 1;
}
function bubbles(c: C2, p: Pal, ox: number, oy: number, t: number, s: number, n: number) {
  for (let i = 0; i < n; i++) { const per = 3.2 + hash(i) * 1.5, q = fmod(t / per + hash(i * 3.3), 1), x = ox + (hash(i * 5.1) - 0.3) * 260 * s + 40 * Math.sin(q * 4 + i), y = oy - q * 330 * s;
    bubble(c, p, x, y, s * (0.7 + 0.4 * q), Math.min(q * 6, (1 - q) * 2.2) * 0.9 * clamp((y - 470) / 120), i + 3);
    if (i % 2 === 0) { const hq = fmod(q + 0.4, 1), hx = ox + 60 * Math.sin(hq * 6 + i), hy = oy - hq * 400 * s, sz = 9 * s; c.globalAlpha = clamp(Math.min(hq * 5, (1 - hq) * 2)) * 0.8; c.fillStyle = pc(p, "#c04040", "#ff5a6a"); c.beginPath(); c.moveTo(hx, hy + sz); c.bezierCurveTo(hx - sz * 1.6, hy - sz * 0.2, hx - sz * 0.6, hy - sz * 1.3, hx, hy - sz * 0.4); c.bezierCurveTo(hx + sz * 0.6, hy - sz * 1.3, hx + sz * 1.6, hy - sz * 0.2, hx, hy + sz); c.fill(); c.globalAlpha = 1; } }
}
/** shared night-resort walkway world (who a/b): panned layers */
function drawResortWalk(c: C2, p: Pal, t: number, L: LayerFn, medium: boolean) {
  const pan = wPan(t), g0 = gust(t), cr = cricketsOn(t), ms = mist(t);
  L(0.3); c.save(); c.translate(-pan * 0.15, 0); cachedBlur(c, p, "h17_rn_sky", -300, -200, 2400, 1500, 0.4, 2, (k) => rnSky(k, p));
  if (DK(p)) glowDot(c, 820, 380, 300, 0.2, "190,210,255"); c.fillStyle = pc(p, "#f4f0e0", "#dfe6f4"); c.beginPath(); c.arc(820, 380, 34, 0, TAU); c.fill();
  for (let i = 0; i < 4; i++) { const x = fmod(hash(i) * 2400 + t * (8 + 4 * i), 2600) - 400; puff(c, p, x, 300 + i * 90, 160 + 60 * hash(i), 0.18, "220,214,200", "40,52,80"); }
  c.restore();
  fogBand(c, p, 1050, 80, (lit(p) ? 0.3 : 0.4) * (0.6 + ms), t, 3, -200, 1280);
  L(0.65); c.save(); c.translate(-pan * 0.6, 0); cached(c, p, "h17_rn_mid", -500, 700, 3800, 520, 0.5, (k) => rnMid(k, p));
  for (const [x, h, ln, sd] of [[60, 560, 0.08, 1], [560, 640, -0.06, 2], [1050, 520, 0.1, 3], [1580, 600, -0.04, 4], [2100, 580, 0.07, 5], [2620, 620, -0.08, 6]] as [number, number, number, number][]) palm(c, p, x, 1170, h, ln, 0.1 * Math.sin(t * 0.8 + sd) * (0.5 + g0), sd * 13, pc(p, "#4a4030", "#04070e"), pc(p, "#3e4a26", "#050c16"));
  for (let i = 0; i < 6; i++) { const x = CHALETS[i % CHALETS.length] + 300, y = 1160 - 40 - 230 * 0.6; c.fillStyle = pc(p, "rgba(220,210,190,0.6)", "rgba(40,56,90,0.6)"); c.beginPath(); c.moveTo(x, y - 40); for (let j = 0; j <= 6; j++) c.lineTo(x + 10 * Math.sin(t * 1.3 + j + i) * (j / 6) * (0.5 + g0) + 8, y - 40 + j * 12); c.lineTo(x, y + 32); c.fill(); } // torn curtains in broken windows
  { const sx = 120 + 336, sy = 1160 - 280; c.save(); c.translate(sx, sy); c.rotate(0.5 + 0.06 * Math.sin(t * 0.9) * (0.5 + g0)); c.fillStyle = pc(p, "#a89a7a", "#121a2c"); c.fillRect(0, -6, 90, 14); c.restore(); } // a loose plank hanging from the sign
  fireflies(c, t, 12, -200 + pan * 0.6, 1300 + pan * 0.6, 980, 1160, 5, 0.3 + 0.6 * cr, 10);
  c.restore();
  fogBand(c, p, 1170, 60, (lit(p) ? 0.22 : 0.3) * (0.6 + ms), t * 1.2, 7, -200, 1280);
  // walkway + pool (depth 1) and Boss Ojang
  L(1); c.save(); c.translate(-pan, 0); cached(c, p, "h17_rn_path", -500, 1180, 3800, 940, 0.5, (k) => rnPath(k, p));
  for (let i = 0; i < 16; i++) { const x = 200 + i * 140 + 50 * hash(i); lalang(c, x, 1294, 30 + 26 * hash(i), 0.2 * Math.sin(t * 1.2 + i) * (0.5 + g0), 70 + i, pc(p, "#6a7040", "#0a1424"), 1.5); }
  for (let i = 0; i < 7; i++) { const q = fmod(t / (5 + 2 * hash(i)) + hash(i * 3.3), 1), x = 200 + hash(i * 1.3) * 2200 + 60 * Math.sin(q * 9 + i), y = lerp(700, 1295, q); c.globalAlpha = clamp(Math.min(q * 6, (1 - q) * 6)); leafS(c, x, y, 16, 1.2 * Math.sin(q * 11 + i), 4, pc(p, "#a07a48", "#0e1220")); c.globalAlpha = 1; }
  for (let i = 0; i < 2; i++) { const x = 1200 + i * 120, q = fmod(t / (2.3 + i) + i * 0.4, 1), r = q * 40; c.strokeStyle = pc(p, `rgba(250,246,236,${0.5 * (1 - q)})`, `rgba(140,160,200,${0.45 * (1 - q)})`); c.lineWidth = 1.4; c.beginPath(); c.ellipse(x, 1900, r, r * 0.25, 0, 0, TAU); c.stroke(); } // drips in the black puddle
  { const th = 1 + 0.15 * Math.pow(pos(Math.sin(t * 5)), 2) * cr; c.fillStyle = pc(p, "#4a5030", "#04060c"); c.beginPath(); c.ellipse(1380, 1880, 14, 9, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(1370, 1886, 8 * th, 5 * th, 0, 0, TAU); c.fill(); } // frog at the puddle
  const ox = W_X0 + wDist(t);
  groundShadow(c, p, ox, W_GY + 3, 0.15 * OH, 0.02 * OH, 0.4);
  const J = ojang(c, p, ox, W_GY, OH, { dir: 1, walk: wPh(t), stride: O_STR, idle: { t, seed: 5, amount: 0.5 } }, t, { act: "walk" });
  const lo = gimbalLight(J, OH); mothsAt(c, p, lo[0] + 30, lo[1] + 20, 60, medium ? 6 : 4, t, 9, medium ? 4 : 5);
  bubbles(c, p, lo[0] - 20, lo[1] - 40, t, medium ? 0.7 : 1, medium ? 7 : 6);
  c.restore();
  fogBand(c, p, 1500, 80, (lit(p) ? 0.12 : 0.18) * (0.6 + ms), t * 0.7, 11, -200, 1280);
  fg(c, p, L, () => { c.save(); c.translate(-pan * 1.6, 0); for (let i = 0; i < 4; i++) { const x = -100 + i * 900; c.beginPath(); c.ellipse(x, 1980, 260, 120, 0, 0, TAU); c.fill(); } c.restore();
    palm(c, p, 1120, 1900, 1900, -0.18, 0.06 * Math.sin(t * 0.7), 77, p.fig, p.fig); }, 9);
}
export function whoWide(k: C2, p: Pal) {
  // the whole decayed resort from the hillside: lobby with collapsed roof, rows of chalets down the slope, kidney pool, palms, jungle
  const g = k.createLinearGradient(0, -200, 0, 2100); g.addColorStop(0, pc(p, "#4a4a44", "#02040c")); g.addColorStop(0.3, pc(p, "#7a7464", "#0a1428")); g.addColorStop(0.32, pc(p, "#3e4430", "#050b16")); g.addColorStop(1, pc(p, "#4a4a36", "#050910")); k.fillStyle = g; k.fillRect(-200, -200, 1480, 2320);
  for (let i = 0; i < 90; i++) { k.fillStyle = pc(p, "rgba(250,246,236,0.5)", "rgba(200,212,240,0.6)"); k.fillRect(-200 + hash(i * 7.7) * 1480, -200 + hash(i * 3.1) * 560, 1.8, 1.8); }
  k.fillStyle = pc(p, "#303828", "#040912"); k.beginPath(); k.moveTo(-200, 520); for (let x = -200; x <= 1280; x += 12) k.lineTo(x, 430 - 60 * Math.sin(x * 0.004 + 1) - 20 * hash(x)); k.lineTo(1280, 900); k.lineTo(-200, 900); k.fill();
  for (let i = 0; i < 160; i++) { const x = -200 + hash(i * 4.4) * 1480, y = 460 + Math.pow(hash(i * 2.2), 1.2) * 1500; if (y > 700 && y < 1700 && x > 60 && x < 1020 && hash(i * 9) < 0.75) continue; k.fillStyle = pc(p, ["#3a4628", "#46522e", "#323e22"][i % 3], ["#050c16", "#060e1a", "#040a12"][i % 3]); k.beginPath(); k.arc(x, y, 30 + 50 * hash(i * 3), 0, TAU); k.fill(); }
  // lobby (collapsed roof) top centre
  box(k, p, 300, 640, 480, 180, pc(p, "#a89c80", "#121a2c"), 0.3, 81, 0.8, 3);
  k.fillStyle = pc(p, "#6a4a34", "#0a0e1a"); poly(k, [[280, 640], [540, 560], [600, 600], [640, 590], [800, 640]]); k.fill();
  k.fillStyle = pc(p, "#1c1612", "#000206"); for (let i = 0; i < 7; i++) k.fillRect(320 + i * 66, 690, 40, 70); k.fillRect(500, 760, 80, 60);
  // rows of chalets down the slope (smaller further up)
  for (let r = 0; r < 4; r++) for (let i = 0; i < 4 - (r === 0 ? 1 : 0); i++) { const s = 0.28 + r * 0.1, x = 80 + i * (240 + r * 40) + (r % 2) * 80, y = 940 + r * 210; if (x > 1100) continue; chalet(k, p, x, y, s, r * 5 + i); }
  // kidney pool, empty, centre
  k.fillStyle = pc(p, "#cfc6aa", "#16203a"); k.beginPath(); k.ellipse(560, 1520, 260, 90, -0.1, 0, TAU); k.fill();
  k.fillStyle = pc(p, "#6a8480", "#0a1626"); k.beginPath(); k.ellipse(560, 1524, 236, 76, -0.1, 0, TAU); k.fill();
  for (let i = 0; i < 200; i++) { const a = hash(i * 2.1) * TAU, rr0 = Math.sqrt(hash(i * 3.3)); k.fillStyle = pc(p, "#9a7444", "#0c1018"); k.fillRect(560 + Math.cos(a) * 220 * rr0, 1530 + Math.sin(a) * 60 * rr0, 4, 2); }
  k.fillStyle = pc(p, "#1e2422", "#01040a"); k.beginPath(); k.ellipse(640, 1540, 80, 22, 0, 0, TAU); k.fill();
  // paths between, overgrown
  k.strokeStyle = pc(p, "#8a8270", "#0c1220"); k.lineWidth = 14; k.beginPath(); k.moveTo(540, 830); k.quadraticCurveTo(500, 1100, 560, 1420); k.moveTo(560, 1620); k.quadraticCurveTo(620, 1800, 540, 2100); k.stroke();
  for (let i = 0; i < 40; i++) { const x = 60 + hash(i * 8.1) * 960, y = 900 + hash(i * 6.6) * 1100; k.fillStyle = pc(p, "#4a5a2e", "#060e1a"); k.beginPath(); k.arc(x, y, 14 + 20 * hash(i), 0, TAU); k.fill(); }
}
function drawWhoWide(c: C2, p: Pal, t: number, L: LayerFn) {
  const g0 = gust(t), cr = cricketsOn(t), ms = mist(t);
  L(0.6); cached(c, p, "h17_who_wide", -200, -200, 1480, 2320, 0.5, (k) => whoWide(k, p));
  if (DK(p)) { glowDot(c, 880, 220, 260, 0.2, "190,210,255"); }
  c.fillStyle = pc(p, "#f4f0e0", "#dfe6f4"); c.beginPath(); c.arc(880, 220, 26, 0, TAU); c.fill();
  for (let i = 0; i < 3; i++) { const x = fmod(hash(i) * 1400 + t * 10, 1600) - 260; puff(c, p, x, 180 + i * 80, 140, 0.18, "220,214,200", "40,52,80"); }
  fogBand(c, p, 900, 90, (lit(p) ? 0.3 : 0.42) * (0.6 + ms), t, 13, -200, 1280);
  L(0.85);
  for (const [x, y, h, sd] of [[140, 1200, 300, 1], [900, 1150, 320, 2], [300, 1700, 360, 3], [860, 1760, 380, 4], [60, 1500, 280, 5], [1000, 1450, 300, 6], [440, 1000, 220, 7], [700, 1020, 240, 8]] as [number, number, number, number][]) palm(c, p, x, y, h, (hash(sd) - 0.5) * 0.2, 0.12 * Math.sin(t * 0.8 + sd) * (0.5 + g0), sd * 17, pc(p, "#4a4030", "#04070e"), pc(p, "#3e4a26", "#050c16"));
  // his light: a speck moving between the chalets (no detail at this size)
  { const q = move(t, W_TE - 0.2, WB + 0.4, 0, 1), x = lerp(420, 520, q), y = lerp(1200, 1235, q); c.fillStyle = p.fig; c.fillRect(x - 4, y - 46, 9, 46); c.beginPath(); c.arc(x, y - 52, 6, 0, TAU); c.fill(); if (DK(p)) { glowDot(c, x + 10, y - 40, 70, 0.8, "235,240,255"); glowDot(c, x + 10, y - 40, 16, 1, "255,255,255"); } }
  fireflies(c, t, 16, 40, 1040, 900, 1900, 21, 0.3 + 0.6 * cr, 9);
  for (let i = 0; i < 5; i++) { const q = fmod(t / 9 + i * 0.2, 1); const bx = lerp(-100, 1180, q), by = 560 + 40 * Math.sin(q * 8 + i) + i * 30; c.strokeStyle = pc(p, "#1a1c16", "#020308"); c.lineWidth = 2; const fl0 = Math.sin(t * 12 + i) * 6; c.beginPath(); c.moveTo(bx - 9, by - fl0); c.lineTo(bx, by); c.lineTo(bx + 9, by - fl0); c.stroke(); } // night birds
  fogBand(c, p, 1300, 120, (lit(p) ? 0.24 : 0.34) * (0.6 + ms), t * 0.8, 17, -200, 1280);
  L(1.3); specks(c, p, t, 20, 0, 1080, 300, 1700, 31, 0.25);
  fg(c, p, L, () => { for (let i = 0; i < 6; i++) { c.beginPath(); c.ellipse(i < 3 ? -40 : 1120, 1700 + (i % 3) * 120, 160, 90, 0, 0, TAU); c.fill(); } }, 10);
}
function drawWho(c: C2, p: Pal, _u: number, t: number, L: LayerFn) {
  if (t < W_TE) drawResortWalk(c, p, t, L, t >= W_PA); else drawWhoWide(c, p, t, L);
}
function whoLights(_u: number, t: number): Light[] {
  if (t >= W_TE) { const q = move(t, W_TE - 0.2, WB + 0.4, 0, 1), x = lerp(420, 520, q) + 10, y = lerp(1200, 1235, q) - 40; return [spot(880, 220, 900, 0.3, MOON), spot(540, 1300, 1100, 0.16, MOON), spot(x, y, 140, 0.8, LED), cone([x, y], [x + 120, y + 60], 70, 0.6, LED, 0.5)]; }
  const pan = wPan(t), ox = W_X0 + wDist(t) - pan, lx = ox + 0.056 * OH + 0.2 * OH, ly = W_GY - 0.66 * OH - 0.2 * OH;
  return [spot(820 - pan * 0.15, 380, 1000, 0.3, MOON), spot(540, 1100, 900, 0.18, MOON),
    cone([lx, ly], [lx + 330, W_GY - 60], 210, 0.85 * flick(t), LED, 0.75), spot(lx, ly, 150, 0.55, LED), spot(lx - 40, ly + 120, 260, 0.25, SCREENC)];
}
const whoCam = (_u: number, t: number): Cam => {
  if (t >= W_TE) return { z: move(t, W_TE, WB + 0.4, 1.05, 1.12), cx: move(t, W_TE, WB + 0.4, 540, 500), cy: move(t, W_TE, WB + 0.4, 1000, 1080), rot: 0 };
  if (t >= W_PA) { const sx = wSX(t); return { z: move(t, W_PA, W_TE, 1.62, 1.7), cx: sx + 120, cy: W_GY - 0.52 * OH, rot: 0 }; }
  return { z: move(t, WA, W_PA, 1.06, 1.1), cx: 540, cy: move(t, WA, W_PA, 1000, 990), rot: 0 };
};

// ================================================================== 3 CUT: a) a friend's phone in his hands, the stream playing; [skrin] the image glitches to black
// b) [gelap] the empty corridor in moonlight, no torch c) [terputus2] the phone again: "Siaran tamat".
const [CA, CB] = SHOT_RANGE("cut"), C_SK = CUE("skrin"), C_GE = snap(CUE("gelap")), C_T2 = snap(CUE("terputus2"));
const FPH: Rect = { x: 300, y: 470, w: 480, h: 910 };
function bedroom(k: C2, p: Pal) {
  const g = k.createLinearGradient(0, -200, 0, 2100); g.addColorStop(0, pc(p, "#3a342c", "#03050a")); g.addColorStop(1, pc(p, "#24201a", "#020308")); k.fillStyle = g; k.fillRect(-200, -200, 1480, 2320);
  k.fillStyle = pc(p, "#6a6656", "#0c1424"); k.fillRect(700, 160, 300, 420); k.fillStyle = pc(p, "#2a2620", "#03060c"); k.fillRect(845, 160, 10, 420); k.fillRect(700, 365, 300, 10); // window
  k.fillStyle = pc(p, "#8a7a5a", "#101828"); for (let i = 0; i < 9; i++) k.fillRect(690 + i * 36, 150, 22, 450); // curtains folds
  k.fillStyle = pc(p, "#4a4234", "#060a14"); k.fillRect(-200, 1100, 1480, 1020); // bed
  k.strokeStyle = pc(p, "rgba(30,24,16,0.4)", "rgba(30,40,64,0.4)"); k.lineWidth = 16; k.beginPath(); for (let i = 0; i < 9; i++) { k.moveTo(-200, 1200 + i * 100); k.quadraticCurveTo(540, 1150 + i * 110 + 50 * hash(i), 1280, 1220 + i * 96); } k.stroke();
  k.fillStyle = pc(p, "#8a826c", "#0e1626"); k.beginPath(); k.ellipse(140, 1120, 260, 90, -0.1, 0, TAU); k.fill(); // pillow
  k.fillStyle = pc(p, "#3a3228", "#04070e"); k.fillRect(-200, 700, 300, 400); k.fillStyle = pc(p, "#5a5044", "#080c16"); k.fillRect(-180, 690, 280, 20); // side table
  k.fillStyle = pc(p, "#2a2420", "#020408"); rr(k, -120, 610, 130, 80, 10); k.fill(); // alarm clock body
  for (let i = 0; i < 10; i++) { k.fillStyle = pc(p, "#7a7262", "#0c1424"); k.fillRect(150 + i * 50, 230 + 20 * hash(i), 30, 200 + 60 * hash(i * 2)); } // shelf of books (spines, no text)
  k.fillStyle = pc(p, "#4a4234", "#070b14"); k.fillRect(120, 440, 560, 18);
}
function friendHands(c: C2, p: Pal, R: Rect, t: number, low: number) {
  const f = pc(p, "#1a120c", "#020308"); c.fillStyle = f;
  // phone body
  c.fillStyle = pc(p, "#141210", "#000103"); rr(c, R.x - 14, R.y - 14, R.w + 28, R.h + 28, 50); c.fill(); c.strokeStyle = pc(p, "#5a5650", "#1a2440"); c.lineWidth = 3; c.stroke();
  // left hand fingers wrapping the left edge, right thumb at the lower right
  c.fillStyle = f; for (let i = 0; i < 4; i++) { rr(c, R.x - 52, R.y + 300 + i * 92 + 3 * Math.sin(t * 0.7 + i), 70, 70, 30); c.fill(); }
  c.beginPath(); c.moveTo(R.x - 60, R.y + 260); c.quadraticCurveTo(R.x - 150, R.y + 700, R.x - 170, 2100); c.lineTo(R.x - 10, 2100); c.quadraticCurveTo(R.x - 10, R.y + 900, R.x + 10, R.y + 700); c.fill();
  c.beginPath(); c.moveTo(R.x + R.w + 20, R.y + 600); c.quadraticCurveTo(R.x + R.w + 110, R.y + 900, R.x + R.w + 170, 2100); c.lineTo(R.x + R.w - 20, 2100); c.quadraticCurveTo(R.x + R.w - 40, R.y + R.h + 60, R.x + R.w - 10, R.y + R.h - 20); c.fill();
  c.save(); c.translate(R.x + R.w - 70 + 6 * low, R.y + R.h - 120); c.rotate(-0.7); rr(c, -30, -110, 64, 170, 30); c.fill(); c.restore(); // thumb
  c.strokeStyle = pc(p, "rgba(200,180,150,0.35)", "rgba(60,80,120,0.4)"); c.lineWidth = 2; for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(R.x - 20, R.y + 335 + i * 92, 18, -1, 1); c.stroke(); }
}
/** miniature stream screen (same image, scaled into R) */
function miniStream(c: C2, p: Pal, R: Rect, t: number, o: { black: number; ended: number; frozen: number }) {
  const s = R.w / HS.w;
  c.save(); rr(c, R.x, R.y, R.w, R.h, 40 * s); c.clip(); c.fillStyle = "#000"; c.fillRect(R.x, R.y, R.w, R.h);
  if (o.black < 0.99) { c.save(); c.translate(R.x, R.y); c.scale(s, s); c.translate(-HS.x, -HS.y); const q = t - 3, gl = gs(t - C_SK, 0.12);
    const draw = (dx: number) => { c.save(); c.translate(dx, 0); drawCorridor(c, p, HCOR, "h17_hk_cor", Math.min(q, C_SK - 3), hookAim(Math.min(q, 0.9))); c.restore(); };
    if (gl < 0.03) draw(0); else for (let i = 0; i < 7; i++) { const y0 = HS.y + (i / 7) * HS.h; c.save(); c.beginPath(); c.rect(HS.x, y0, HS.w, HS.h / 7 + 1); c.clip(); draw(gl * 90 * Math.sin(t * 19 + i * 2.1)); c.restore(); }
    c.restore(); c.fillStyle = `rgba(0,0,0,${clamp(o.black)})`; c.fillRect(R.x, R.y, R.w, R.h); }
  c.restore();
  if (DK(p)) liveUI(c, R, t, { live: 1 - o.frozen, frozen: o.frozen * (1 - o.ended), ended: o.ended, tSwitch: C_SK, viewers: 1300 + 6 * t, hearts: 1 - o.frozen, clock: "9:07" });
}
function drawCut(c: C2, p: Pal, _u: number, t: number, L: LayerFn) {
  if (t >= C_GE && t < C_T2) { // b) the empty corridor, moonlight only
    L(1); drawCorridor(c, p, HCOR, "h17_hk_cor", t, null); fogBand(c, p, 900, 120, lit(p) ? 0.2 : 0.3, t, 9, -200, 1280);
    if (DK(p)) glowDot(c, 540, 900, 160, 0.25, "160,190,250");
    return;
  }
  L(0.5); cachedBlur(c, p, "h17_bedroom", -200, -200, 1480, 2320, 0.4, 6, (k) => bedroom(k, p));
  if (DK(p)) { txt(c, "21:07", -55, 650, 34, "rgba(120,255,170,0.7)", "center", 700); glowDot(c, -55, 650, 90, 0.15, "120,255,170"); glowDot(c, 850, 370, 260, 0.12, "255,180,110"); }
  { const a = t * 2.6; c.save(); c.translate(540, -60); c.scale(1, 0.25); c.fillStyle = pc(p, "rgba(60,50,40,0.35)", "rgba(10,16,30,0.5)"); for (let i = 0; i < 3; i++) { c.beginPath(); c.ellipse(Math.cos(a + i * 2.09) * 170, Math.sin(a + i * 2.09) * 170, 150, 40, a + i * 2.09, 0, TAU); c.fill(); } c.restore(); } // ceiling fan blur
  for (let i = 0; i < 4; i++) { const x = 760 + i * 60 + 10 * Math.sin(t * 0.8 + i); c.fillStyle = pc(p, "rgba(140,120,90,0.25)", "rgba(20,30,50,0.4)"); c.fillRect(x, 150, 18, 450); } // curtains in the fan draught
  L(1);
  const ended = t >= C_T2 ? sst(C_T2, C_T2 + 0.2, t) : 0, black = t >= C_T2 ? 1 : sst(C_SK + 0.12, C_SK + 0.3, t), frozen = sst(C_SK - 0.1, C_SK + 0.1, t);
  friendHands(c, p, FPH, t, move(t, C_T2, CB, 0, 1));
  miniStream(c, p, FPH, t, { black, ended, frozen });
  if (DK(p)) glowDot(c, 540, 930, 620, (0.16 + 0.1 * (1 - black)) * (1 - 0.5 * ended), "150,190,255");
  specks(c, p, t, 24, 100, 980, 300, 1600, 41, 0.3);
}
function cutLights(_u: number, t: number): Light[] {
  if (t >= C_GE && t < C_T2) return [spot(540, 880, 400, 0.55, MOON), spot(540, 1300, 900, 0.18, MOON), cone([540, 880], [540, 1500], 260, 0.4, MOON, 0.6)];
  const black = t >= C_T2 ? 0.6 : sst(C_SK + 0.12, C_SK + 0.3, t);
  return [spot(540, 920, 760, 0.55 * (1 - 0.6 * black), SCREENC), spot(540, 1500, 700, 0.25 * (1 - 0.5 * black), SCREENC), spot(850, 370, 400, 0.18, SODIUM)];
}
const cutCam = (_u: number, t: number): Cam => {
  if (t >= C_GE && t < C_T2) return { z: move(t, C_GE, C_T2, 1.1, 1.16), cx: 540, cy: 920, rot: 0 };
  if (t >= C_T2) return { z: move(t, C_T2, CB + 0.3, 1.3, 1.36), cx: 540, cy: 960, rot: 0 };
  return { z: move(t, CA, C_GE, 1.1, 1.26), cx: 540, cy: move(t, CA, C_GE, 980, 950), rot: 0 };
};

// ================================================================== 4 CALLS: a) two friends outside a closed shop row at night, one calling, one texting
// b) [hubungi] close: the phone, a chat with single grey ticks and the call banner "Memanggil…" c) [jawapan] "Tiada jawapan", call ended.
const [KA, KB] = SHOT_RANGE("calls"), K_HU = snap(CUE("hubungi")), K_JA = snap(CUE("jawapan"));
function shopRow(k: C2, p: Pal) {
  const g = k.createLinearGradient(0, -200, 0, 1300); g.addColorStop(0, pc(p, "#3a3a38", "#02040a")); g.addColorStop(1, pc(p, "#6a6252", "#0c1424")); k.fillStyle = g; k.fillRect(-200, -200, 1480, 1500);
  for (let i = 0; i < 5; i++) { const x = -180 + i * 300; box(k, p, x, 260, 290, 1000, pc(p, ["#a89a80", "#9a8e76", "#b0a488"][i % 3], "#0e1626"), 0.3, 90 + i, 0.8, 3);
    for (let w = 0; w < 2; w++) { k.fillStyle = pc(p, "#2e2a24", "#03060c"); k.fillRect(x + 30 + w * 130, 340, 100, 150); k.strokeStyle = INKL(p, 0.6); k.lineWidth = 2; k.beginPath(); k.moveTo(x + 80 + w * 130, 340); k.lineTo(x + 80 + w * 130, 490); k.stroke(); }
    k.fillStyle = pc(p, "#c8bc9c", "#141c2e"); k.fillRect(x + 20, 560, 250, 60); // blank sign panel
    k.fillStyle = pc(p, "#8a8678", "#0a1220"); k.fillRect(x + 20, 660, 250, 560); k.strokeStyle = INKL(p, 0.5); k.lineWidth = 1.5; k.beginPath(); for (let y = 670; y < 1220; y += 16) { k.moveTo(x + 20, y); k.lineTo(x + 270, y); } k.stroke(); // roller shutter
    k.fillStyle = pc(p, "#6e6658", "#0a0f1a"); k.fillRect(x, 630, 290, 26); }
  k.fillStyle = pc(p, "#7a7466", "#0b1220"); k.fillRect(-200, 1220, 1480, 900); // five-foot way + road
  k.fillStyle = pc(p, "#5a564c", "#070b14"); k.fillRect(-200, 1360, 1480, 760); k.strokeStyle = pc(p, "#d8d0b4", "#1e2840"); k.lineWidth = 6; k.setLineDash([60, 50]); k.beginPath(); k.moveTo(-200, 1800); k.lineTo(1280, 1800); k.stroke(); k.setLineDash([]);
  k.fillStyle = pc(p, "#3a3630", "#03060c"); k.fillRect(-200, 1350, 1480, 14);
  // street lamp right, parked motorbike, plastic chairs stacked, a drain grate
  k.fillStyle = pc(p, "#2a2622", "#02040a"); k.fillRect(960, 300, 14, 1060); k.fillRect(880, 296, 100, 14); k.fillStyle = pc(p, "#c0b89c", "#1a2236"); k.beginPath(); k.ellipse(890, 316, 34, 10, 0, 0, TAU); k.fill();
  for (let i = 0; i < 3; i++) { k.strokeStyle = pc(p, "#c04a3a", "#1a1424"); k.lineWidth = 6; const x = 60 + i * 12, y = 1230 - i * 14; k.beginPath(); k.moveTo(x, y); k.lineTo(x + 10, y - 120); k.lineTo(x + 80, y - 120); k.lineTo(x + 90, y); k.stroke(); }
  k.fillStyle = pc(p, "#3a3630", "#04070e"); for (let i = 0; i < 8; i++) k.fillRect(700 + i * 22, 1366, 12, 40);
}
function phoneGrip(c: C2, p: Pal, R: Rect) {
  const f = pc(p, "#1a120c", "#020308"); c.fillStyle = pc(p, "#141210", "#000103"); rr(c, R.x - 14, R.y - 14, R.w + 28, R.h + 28, 50); c.fill(); c.strokeStyle = pc(p, "#5a5650", "#1a2440"); c.lineWidth = 3; c.stroke();
  c.fillStyle = f; for (let i = 0; i < 3; i++) { rr(c, R.x + R.w - 18, R.y + 380 + i * 92, 70, 72, 30); c.fill(); }
  c.beginPath(); c.moveTo(R.x + R.w + 50, R.y + 330); c.quadraticCurveTo(R.x + R.w + 240, R.y + 800, R.x + R.w + 300, 2100); c.lineTo(R.x + 60, 2100); c.quadraticCurveTo(R.x + 80, R.y + R.h + 80, R.x + R.w * 0.3, R.y + R.h - 10); c.fill();
  c.save(); c.translate(R.x + 20, R.y + R.h - 160); c.rotate(0.5); rr(c, -30, -110, 64, 180, 30); c.fill(); c.restore();
}
/** chat + call screen (dark pass): msgs with single grey ticks, call banner calling / no answer */
function callScreen(c: C2, R: Rect, t: number, ended: number) {
  const s = R.w / 520, X = (v: number) => R.x + v * s, Y = (v: number) => R.y + v * s;
  c.save(); rr(c, R.x, R.y, R.w, R.h, 40 * s); c.clip();
  c.fillStyle = "rgb(14,18,22)"; c.fillRect(R.x, R.y, R.w, R.h);
  for (let i = 0; i < 40; i++) { c.fillStyle = "rgba(255,255,255,0.03)"; c.beginPath(); c.arc(X(hash(i * 3.3) * 520), Y(hash(i * 5.1) * 980), 6 + 10 * hash(i), 0, TAU); c.fill(); } // wallpaper doodles
  txt(c, "9:41", X(34), Y(26), 18 * s, "rgba(255,255,255,0.85)", "left", 700);
  c.fillStyle = "rgb(28,36,40)"; c.fillRect(R.x, Y(46), R.w, 76 * s); c.fillStyle = "rgb(90,90,100)"; c.beginPath(); c.arc(X(70), Y(84), 24 * s, 0, TAU); c.fill();
  c.fillStyle = "rgba(220,225,235,0.6)"; rr(c, X(108), Y(72), 130 * s, 12 * s, 6 * s); c.fill(); txt(c, "terakhir dilihat 9:02 PTG", X(108), Y(100), 15 * s, "rgba(200,205,215,0.65)", "left", 600);
  const msgs = ["Bang ok ke?", "Live tadi putus", "Angkat call bang", "Bang??"];
  msgs.forEach((m, i) => { const yy = Y(470 + i * 78), appear = sst(KA + 0.2 + i * 0.35, KA + 0.4 + i * 0.35, t); if (appear < 0.01) return; c.globalAlpha = appear; c.font = FONT(24 * s, 600); const tw = c.measureText(m).width;
    c.fillStyle = "rgb(0,92,75)"; rr(c, X(490) - tw - 80 * s, yy, tw + 64 * s, 62 * s, 14 * s); c.fill(); txt(c, m, X(490) - tw - 56 * s, yy + 24 * s, 24 * s, "rgba(240,248,244,0.96)", "left", 600);
    txt(c, "9:0" + (4 + i), X(490) - 60 * s, yy + 48 * s, 13 * s, "rgba(200,220,214,0.7)", "right", 600);
    c.strokeStyle = "rgba(200,210,214,0.8)"; c.lineWidth = 2 * s; c.beginPath(); c.moveTo(X(490) - 50 * s, yy + 48 * s); c.lineTo(X(490) - 44 * s, yy + 54 * s); c.lineTo(X(490) - 32 * s, yy + 40 * s); c.stroke(); c.globalAlpha = 1; }); // single grey tick (not delivered)
  // call banner
  const by = Y(150), col = ended > 0.5 ? "rgb(150,40,44)" : "rgb(20,120,80)"; c.fillStyle = col; rr(c, X(20), by, 480 * s, 300 * s, 26 * s); c.fill();
  const pq = fmod(t * 0.9, 1); if (ended < 0.5) { c.strokeStyle = `rgba(255,255,255,${0.5 * (1 - pq)})`; c.lineWidth = 3 * s; c.beginPath(); c.arc(X(260), Y(250), (52 + 40 * pq) * s, 0, TAU); c.stroke(); }
  c.fillStyle = "rgb(90,90,100)"; c.beginPath(); c.arc(X(260), Y(250), 52 * s, 0, TAU); c.fill(); c.fillStyle = "rgba(220,220,228,0.85)"; c.beginPath(); c.arc(X(260), Y(234), 18 * s, 0, TAU); c.fill(); c.beginPath(); c.ellipse(X(260), Y(282), 30 * s, 20 * s, 0, Math.PI, 0); c.fill();
  const dots = ".".repeat(1 + (Math.floor(t * 2.5) % 3));
  txt(c, ended > 0.5 ? "Tiada jawapan" : "Memanggil" + dots, X(ended > 0.5 ? 260 : 200), Y(344), 30 * s, "#fff", ended > 0.5 ? "center" : "left", 800);
  txt(c, ended > 0.5 ? "Panggilan tamat" : "Panggilan suara", X(260), Y(386), 18 * s, "rgba(255,255,255,0.75)", "center", 600);
  c.fillStyle = ended > 0.5 ? "rgba(255,255,255,0.25)" : "rgb(220,50,50)"; c.beginPath(); c.arc(X(260), Y(830), 34 * s, 0, TAU); c.fill(); c.strokeStyle = "#fff"; c.lineWidth = 6 * s; c.beginPath(); c.arc(X(260), Y(836), 16 * s, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); // hang-up
  c.fillStyle = "rgb(28,36,40)"; c.fillRect(R.x, Y(900), R.w, 80 * s); c.fillStyle = "rgba(255,255,255,0.1)"; rr(c, X(20), Y(915), 400 * s, 50 * s, 25 * s); c.fill(); txt(c, "Mesej", X(50), Y(940), 20 * s, "rgba(255,255,255,0.45)", "left", 600);
  c.restore();
}
const KPH: Rect = { x: 270, y: 450, w: 520, h: 980 };
function drawCalls(c: C2, p: Pal, _u: number, t: number, L: LayerFn) {
  const g0 = gust(t);
  if (t < K_HU) {
    L(0.7); cached(c, p, "h17_shops", -200, -200, 1480, 2320, 0.5, (k) => shopRow(k, p));
    if (DK(p)) { glowDot(c, 890, 330, 260, 0.45, "255,170,90"); for (let i = 0; i < 4; i++) glowDot(c, -30 + i * 300 + 145, 590, 80, 0.12 + 0.05 * Math.sin(t * 0.7 + i), "255,220,160"); }
    mothsAt(c, p, 890, 350, 70, 7, t, 31, 5);
    fogBand(c, p, 1240, 80, lit(p) ? 0.15 : 0.22, t, 23, -200, 1280);
    L(1); const FH = sizeFor("adult", "medium") * 0.82;
    groundShadow(c, p, 330, 1330, 0.15 * FH, 0.02 * FH, 0.4); groundShadow(c, p, 760, 1330, 0.15 * FH, 0.02 * FH, 0.4);
    kawan(c, p, 330, 1330, FH, p.fig, { dir: 1, head: 0.1 + 0.03 * Math.sin(t * 0.9) }, { t, seed: 2, act: "phone" });
    const J2 = kawan(c, p, 760, 1330, FH * 0.97, p.fig, { dir: -1, gripB: "phone", reachB: [760 - 0.16 * FH, 1330 - 0.66 * FH], holdAngB: 2.3, head: 0.34 }, { t, seed: 7, act: "stand" });
    if (DK(p)) { const a = handAnchor(J2, "B"); glowDot(c, a.x, a.y - 10, 120, 0.5, "160,200,255"); }
    { const a = t * 0.6; c.fillStyle = pc(p, "#2a2018", "#02040a"); c.beginPath(); c.ellipse(540 + 20 * Math.sin(a), 1340, 26, 14, 0, 0, TAU); c.fill(); c.beginPath(); c.arc(566 + 20 * Math.sin(a), 1326, 10, 0, TAU); c.fill(); c.strokeStyle = c.fillStyle as string; c.lineWidth = 4; c.beginPath(); c.moveTo(514 + 20 * Math.sin(a), 1338); c.quadraticCurveTo(494, 1310 + 6 * Math.sin(t * 2), 500, 1296); c.stroke(); } // a stray cat sniffing the drain
    for (let i = 0; i < 6; i++) { const q = fmod(t / 4 + i / 6, 1); c.globalAlpha = clamp(Math.min(q * 5, (1 - q) * 5)) * 0.6; c.fillStyle = pc(p, "#d8d0b8", "#2a3450"); c.save(); c.translate(lerp(-100, 1200, q), 1450 + 40 * Math.sin(q * 7 + i)); c.rotate(q * 6 + i); c.fillRect(-10, -6, 20, 12); c.restore(); c.globalAlpha = 1; } // litter blowing along the road
    specks(c, p, t, 20, 700, 1080, 250, 700, 51, 0.3);
    fg(c, p, L, () => { c.fillRect(-60, -200, 90, 2400); c.beginPath(); c.ellipse(1120, 1900, 200, 160, 0, 0, TAU); c.fill(); }, 9);
    void g0; return;
  }
  L(0.5); cachedBlur(c, p, "h17_shops_b", -200, -200, 1480, 2320, 0.35, 10, (k) => shopRow(k, p));
  if (DK(p)) glowDot(c, 890, 330, 300, 0.35, "255,170,90");
  L(1); phoneGrip(c, p, KPH);
  if (DK(p)) { callScreen(c, KPH, t, t >= K_JA ? 1 : 0); glowDot(c, 530, 940, 560, 0.18, "150,200,240"); }
  else { c.fillStyle = "#000"; rr(c, KPH.x, KPH.y, KPH.w, KPH.h, 40); c.fill(); }
  specks(c, p, t, 24, 100, 980, 300, 1600, 61, 0.3);
}
function callsLights(_u: number, t: number): Light[] {
  if (t < K_HU) return [spot(890, 360, 900, 0.75, SODIUM), cone([890, 330], [800, 1330], 300, 0.6, SODIUM, 0.5), spot(300, 600, 700, 0.15, WARM), spot(700, 1000, 260, 0.25, SCREENC)];
  return [spot(530, 940, 760, 0.6, SCREENC), spot(890, 330, 600, 0.25, SODIUM)];
}
const callsCam = cutsCam([{ a: KA, z0: 1.06, z1: 1.1, cx0: 540, cy0: 1000, cx1: 550, cy1: 990 }, { a: K_HU, z0: 1.16, z1: 1.24, cx0: 530, cy0: 960, cx1: 530, cy1: 950 }], KB);
export function cutsCam(sets: { a: number; z0: number; z1: number; cx0: number; cy0: number; cx1?: number; cy1?: number }[], end: number) {
  return (_u: number, t: number): Cam => { let i = 0; for (let k = 0; k < sets.length; k++) if (t >= sets[k].a) i = k; const s = sets[i], b = sets[i + 1]?.a ?? end;
    return { z: move(t, s.a, b, s.z0, s.z1), cx: move(t, s.a, b, s.cx0, s.cx1 ?? s.cx0), cy: move(t, s.a, b, s.cy0, s.cy1 ?? s.cy0), rot: 0 }; };
}

// ================================================================== 5 SEARCH (day): a) the resort entrance: a fire engine (no logo), a police car, Bomba men walking
// in a search line across the overgrown lawn (walkPhase) b) [swcorp] workers in green vests walking the monsoon drain beside the empty pool, poking with sticks.
const [SA, SB] = SHOT_RANGE("search"), S_SW = snap(CUE("swcorp"));
const SH = sizeFor("adult", "wide") * 0.92, S_STR = 0.72;
const sPh = (t: number) => walkPhase(t) ?? 0;
export function fireEngine(k: C2, p: Pal, x: number, y: number, s: number) {
  const red = pc(p, "#b5432f", "#1a1020"), dk = pc(p, "#1e1a18", "#02040a");
  box(k, p, x, y - 300 * s, 620 * s, 250 * s, red, 0.25, 101, 0.8, 3); // body
  box(k, p, x + 620 * s, y - 280 * s, 190 * s, 230 * s, red, 0.2, 102, 0.8, 3); // cab
  k.fillStyle = pc(p, "#3a4048", "#0a1424"); poly(k, [[x + 640 * s, y - 270 * s], [x + 780 * s, y - 270 * s], [x + 805 * s, y - 180 * s], [x + 640 * s, y - 180 * s]]); k.fill();
  k.strokeStyle = INKL(p, 0.7); k.lineWidth = 2; k.beginPath(); for (let i = 1; i < 6; i++) { k.moveTo(x + i * 103 * s, y - 296 * s); k.lineTo(x + i * 103 * s, y - 54 * s); } k.stroke(); // roller shutters
  k.lineWidth = 1; k.beginPath(); for (let i = 0; i < 6; i++) for (let j = 0; j < 14; j++) { k.moveTo(x + i * 103 * s + 8 * s, y - 290 * s + j * 16 * s); k.lineTo(x + (i + 1) * 103 * s - 8 * s, y - 290 * s + j * 16 * s); } k.stroke();
  k.fillStyle = pc(p, "#f0e8c8", "#3a4a6a"); k.fillRect(x, y - 110 * s, 810 * s, 14 * s); k.fillStyle = pc(p, "#e8c040", "#2a2a30"); k.fillRect(x, y - 92 * s, 810 * s, 10 * s); // reflective stripes
  k.strokeStyle = pc(p, "#c0bcb0", "#1a2438"); k.lineWidth = 6 * s; k.beginPath(); k.moveTo(x + 40 * s, y - 320 * s); k.lineTo(x + 600 * s, y - 320 * s); k.moveTo(x + 40 * s, y - 340 * s); k.lineTo(x + 600 * s, y - 340 * s); for (let i = 0; i < 15; i++) { k.moveTo(x + 50 * s + i * 37 * s, y - 340 * s); k.lineTo(x + 50 * s + i * 37 * s, y - 320 * s); } k.stroke(); // ladder
  k.fillStyle = dk; for (const wx of [130, 470, 700]) { k.beginPath(); k.arc(x + wx * s, y - 40 * s, 48 * s, 0, TAU); k.fill(); k.fillStyle = pc(p, "#8a867a", "#1a2236"); k.beginPath(); k.arc(x + wx * s, y - 40 * s, 20 * s, 0, TAU); k.fill(); k.fillStyle = dk; }
  k.fillStyle = pc(p, "#2a2620", "#04070e"); k.fillRect(x + 760 * s, y - 70 * s, 60 * s, 20 * s); k.fillStyle = pc(p, "#e8e0c0", "#2a3450"); k.fillRect(x + 800 * s, y - 130 * s, 14 * s, 22 * s); // bumper, headlight
  k.fillStyle = dk; k.fillRect(x + 660 * s, y - 296 * s, 110 * s, 16 * s); // beacon bar (lit live)
}
export function policeCar(k: C2, p: Pal, x: number, y: number, s: number, dir: 1 | -1 = 1) {
  k.save(); k.translate(x, y); k.scale(dir * s, s);
  const body = pc(p, "#e4e0d4", "#121c30"), dk = pc(p, "#1e1a18", "#02040a");
  k.fillStyle = body; k.beginPath(); k.moveTo(-230, -40); k.lineTo(-220, -110); k.lineTo(-120, -120); k.lineTo(-70, -190); k.lineTo(90, -190); k.lineTo(150, -120); k.lineTo(230, -105); k.lineTo(240, -40); k.closePath(); k.fill(); k.strokeStyle = p.ink; k.lineWidth = 3; k.stroke();
  k.fillStyle = pc(p, "#3a4048", "#0a1424"); poly(k, [[-60, -178], [10, -178], [10, -126], [-110, -126]]); k.fill(); poly(k, [[24, -178], [84, -178], [130, -126], [24, -126]]); k.fill();
  k.fillStyle = pc(p, "#2a4a8a", "#0c1a3a"); k.fillRect(-228, -92, 466, 22); k.fillStyle = pc(p, "#c03a30", "#2a1424"); k.fillRect(-228, -70, 466, 8); // livery stripes (no text)
  k.fillStyle = dk; k.fillRect(-40, -204, 100, 14); for (const wx of [-140, 150]) { k.beginPath(); k.arc(wx, -40, 40, 0, TAU); k.fill(); }
  k.restore();
}
function lawnDay(k: C2, p: Pal) {
  const g = k.createLinearGradient(0, -200, 0, 1000); g.addColorStop(0, pc(p, "#6e6c64", "#101a30")); g.addColorStop(0.45, pc(p, "#b0ac9a", "#1a2a48")); g.addColorStop(1, pc(p, "#e4dcc4", "#2a3a58")); k.fillStyle = g; k.fillRect(-200, -200, 1480, 1300);
  for (let i = 0; i < 6; i++) puff(k, p, hash(i * 3.3) * 1400 - 160, 100 + hash(i) * 400, 200 + 100 * hash(i * 2), 0.6, "248,246,238", "60,74,110");
  k.fillStyle = pc(p, "#6a7a48", "#081220"); k.beginPath(); k.moveTo(-200, 820); for (let x = -200; x <= 1280; x += 14) k.lineTo(x, 760 - 60 * Math.sin(x * 0.004) - 30 * hash(x)); k.lineTo(1280, 1000); k.lineTo(-200, 1000); k.fill();
  for (let i = 0; i < 4; i++) chalet(k, p, -120 + i * 340, 960, 0.6, i + 20);
  for (let i = 0; i < 4; i++) palm(k, p, 40 + i * 330, 960, 420, (hash(i) - 0.5) * 0.2, 0, i * 7 + 3, pc(p, "#6a5a40", "#04070e"), pc(p, "#5a6e36", "#050c16"));
  const lg = k.createLinearGradient(0, 960, 0, 2100); lg.addColorStop(0, pc(p, "#9aa06a", "#0a1424")); lg.addColorStop(1, pc(p, "#7e8a52", "#070e1a")); k.fillStyle = lg; k.fillRect(-200, 960, 1480, 1160);
  for (let i = 0; i < 260; i++) lalang(k, -200 + hash(i * 2.3) * 1480, 980 + Math.pow(hash(i * 4.1), 0.8) * 1100, 20 + 40 * hash(i), (hash(i * 7) - 0.5) * 0.3, i, pc(p, ["#6a7440", "#8a8a50", "#5a6436"][i % 3], "#0a1424"), 1.6);
  k.fillStyle = pc(p, "#a49c84", "#0c1424"); poly(k, [[-200, 1330], [1280, 1290], [1280, 1420], [-200, 1470]]); k.fill(); // driveway
  k.strokeStyle = INKL(p, 0.5); k.lineWidth = 2; k.beginPath(); for (let i = 0; i < 30; i++) { const x = -200 + hash(i * 5.5) * 1480, y = 1330 + 90 * hash(i * 2.1); k.moveTo(x, y); k.lineTo(x + 40 * hash(i) - 20, y + 30); } k.stroke();
  box(k, p, 1010, 880, 70, 460, pc(p, "#b8ae94", "#121a2c"), 0.3, 77, 0.8, 3); k.fillStyle = pc(p, "#8a7a5a", "#0a0f1a"); k.fillRect(1000, 860, 90, 30); // gate pillar
}
function drainDay(k: C2, p: Pal) {
  const g = k.createLinearGradient(0, -200, 0, 900); g.addColorStop(0, pc(p, "#6e6c64", "#101a30")); g.addColorStop(0.5, pc(p, "#b0ac9a", "#1a2a48")); g.addColorStop(1, pc(p, "#e0d8c0", "#2a3a58")); k.fillStyle = g; k.fillRect(-200, -200, 1480, 1200);
  for (let i = 0; i < 5; i++) puff(k, p, hash(i * 5.3) * 1400 - 160, 60 + hash(i * 2) * 300, 220, 0.6, "248,246,238", "60,74,110");
  for (let i = 0; i < 3; i++) chalet(k, p, -60 + i * 420, 860, 0.75, i + 30);
  for (let i = 0; i < 3; i++) palm(k, p, 300 + i * 420, 860, 520, (hash(i + 4) - 0.5) * 0.2, 0, i * 5 + 9, pc(p, "#6a5a40", "#04070e"), pc(p, "#5a6e36", "#050c16"));
  k.fillStyle = pc(p, "#9aa06a", "#0a1424"); k.fillRect(-200, 860, 1480, 300);
  k.fillStyle = pc(p, "#d0c8b0", "#141c2e"); k.fillRect(-200, 1000, 1480, 24); k.fillStyle = pc(p, "#6e8a86", "#0a1626"); k.fillRect(-200, 1024, 1480, 136); // pool edge behind
  for (let i = 0; i < 200; i++) { k.fillStyle = pc(p, "#9a7444", "#0c1018"); k.fillRect(-200 + hash(i * 1.7) * 1480, 1080 + hash(i * 3.1) * 80, 6, 3); }
  k.fillStyle = pc(p, "#a49c84", "#0c1424"); k.fillRect(-200, 1160, 1480, 140); // service path
  // the monsoon drain (U-drain) across the foreground: walls, dark water, leaves, a culvert mouth
  k.fillStyle = pc(p, "#b8b09a", "#121a2c"); k.fillRect(-200, 1300, 1480, 40); k.fillStyle = pc(p, "#7a7464", "#080e1a"); k.fillRect(-200, 1340, 1480, 260);
  k.fillStyle = pc(p, "#3a3a32", "#02050c"); k.fillRect(-200, 1520, 1480, 80); k.fillStyle = pc(p, "#b8b09a", "#121a2c"); k.fillRect(-200, 1600, 1480, 40);
  for (let i = 0; i < 160; i++) { k.fillStyle = pc(p, ["#9a7444", "#5e4a2c"][i % 2], "#0c1018"); k.beginPath(); k.ellipse(-200 + hash(i * 2.9) * 1480, 1530 + hash(i * 1.1) * 60, 9, 3, hash(i) * 3, 0, TAU); k.fill(); }
  k.fillStyle = pc(p, "#1a1814", "#000104"); k.beginPath(); k.ellipse(860, 1440, 90, 90, 0, 0, TAU); k.fill(); k.strokeStyle = pc(p, "#9a9480", "#18223a"); k.lineWidth = 12; k.stroke(); // culvert
  k.strokeStyle = INKL(p, 0.4); k.lineWidth = 1.5; k.beginPath(); for (let x = -200; x < 1280; x += 90) { k.moveTo(x, 1340); k.lineTo(x, 1520); } k.stroke();
  const fgr = k.createLinearGradient(0, 1640, 0, 2100); fgr.addColorStop(0, pc(p, "#8a9258", "#0a1424")); fgr.addColorStop(1, pc(p, "#6a7444", "#050c18")); k.fillStyle = fgr; k.fillRect(-200, 1640, 1480, 480);
  for (let i = 0; i < 140; i++) lalang(k, -200 + hash(i * 3.7) * 1480, 1660 + hash(i * 2.2) * 450, 30 + 50 * hash(i), (hash(i * 5) - 0.5) * 0.3, i + 300, pc(p, "#6a7440", "#0a1424"), 1.8);
}
function drawSearch(c: C2, p: Pal, _u: number, t: number, L: LayerFn) {
  const g0 = gust(t), ms = mist(t), ph = sPh(t);
  if (t < S_SW) {
    L(0.7); cached(c, p, "h17_lawn", -200, -200, 1480, 2320, 0.5, (k) => lawnDay(k, p));
    for (let i = 0; i < 4; i++) { const x = fmod(hash(i * 9) * 1500 + t * 12, 1700) - 300; puff(c, p, x, 160 + i * 70, 180, 0.25, "250,248,240", "60,74,110"); }
    for (let i = 0; i < 5; i++) { const q = fmod(t / 6 + i * 0.2, 1); const bx = lerp(-100, 1180, q), by = 380 + 50 * Math.sin(q * 6 + i) + i * 25, fl0 = Math.sin(t * 10 + i) * 6; c.strokeStyle = pc(p, "#2a2620", "#04060c"); c.lineWidth = 2; c.beginPath(); c.moveTo(bx - 9, by - fl0); c.lineTo(bx, by); c.lineTo(bx + 9, by - fl0); c.stroke(); } // swiftlets
    fogBand(c, p, 960, 70, (lit(p) ? 0.25 : 0.3) * (0.4 + ms), t, 41, -200, 1280);
    L(0.85); fireEngine(c, p, -150, 1300, 0.62); policeCar(c, p, 900, 1290, 0.6, -1);
    { const on = Math.pow(pos(Math.sin(t * 7)), 4), on2 = Math.pow(pos(Math.sin(t * 7 + 2)), 4); if (DK(p)) { glowDot(c, -150 + 690 * 0.62, 1300 - 290 * 0.62, 70, 0.6 * on, "255,60,40"); glowDot(c, -150 + 740 * 0.62, 1300 - 290 * 0.62, 70, 0.6 * on2, "255,60,40"); glowDot(c, 900 - 10 * 0.6, 1290 - 200 * 0.6, 60, 0.6 * on, "80,130,255"); glowDot(c, 900 + 30 * 0.6, 1290 - 200 * 0.6, 60, 0.6 * on2, "255,60,40"); }
      c.fillStyle = pc(p, "#e04030", on > 0.5 ? "#ff6a50" : "#3a1418"); c.fillRect(-150 + 670 * 0.62, 1300 - 296 * 0.62, 30, 10); c.fillStyle = pc(p, "#3060c0", on2 > 0.5 ? "#6a9aff" : "#142040"); c.fillRect(-150 + 730 * 0.62, 1300 - 296 * 0.62, 30, 10); }
    // a Bomba officer by the engine with a radio
    penyelamat(c, p, 380, 1380, SH * 0.95, p.fig, { dir: 1 }, { t, seed: 41, act: "radio" });
    L(1);
    const line: [number, number, number][] = [[-40, 1560, 61], [230, 1600, 62], [500, 1585, 63], [770, 1620, 64]];
    for (const [x0, y, sd] of line) { const off = hash(sd) * 2, x = x0 - 260 + walkDistance(ph + off, SH, { stride: S_STR });
      groundShadow(c, p, x, y + 3, 0.15 * SH, 0.02 * SH, 0.35); penyelamat(c, p, x, y, SH, p.fig, { dir: 1, walk: ph + off, stride: S_STR, head: 0.15 + 0.05 * Math.sin(t + sd) }, { t, seed: sd, act: x0 === 230 ? "point" : "stand" }); }
    for (let i = 0; i < 18; i++) lalang(c, -100 + i * 72 + 20 * hash(i), 1720 + 30 * hash(i * 3), 60 + 40 * hash(i), 0.25 * Math.sin(t * 1.3 + i) * (0.5 + g0), 500 + i, pc(p, "#6a7440", "#0a1424"), 2);
    for (let i = 0; i < 10; i++) { const a = t * 1.6 + i * 2.3; c.fillStyle = pc(p, "#c89a30", "#1a2030"); c.beginPath(); c.arc(200 + i * 80 + 30 * Math.cos(a), 1500 + 40 * Math.sin(a * 1.2), 3, 0, TAU); c.fill(); } // grasshoppers / flies over the grass
    specks(c, p, t, 24, 0, 1080, 400, 1700, 71, 0.3);
    fg(c, p, L, () => { for (let i = 0; i < 7; i++) lalang(c, -60 + i * 30, 2100, 500 + 100 * hash(i), 0.1 * Math.sin(t * 0.8 + i), 600 + i, p.fig, 7); }, 8);
    return;
  }
  L(0.7); cached(c, p, "h17_drain", -200, -200, 1480, 2320, 0.5, (k) => drainDay(k, p));
  for (let i = 0; i < 4; i++) { const x = fmod(hash(i * 4) * 1500 + t * 12, 1700) - 300; puff(c, p, x, 140 + i * 60, 180, 0.25, "250,248,240", "60,74,110"); }
  for (let i = 0; i < 3; i++) palm(c, p, 300 + i * 420, 860, 520, (hash(i + 4) - 0.5) * 0.2, 0.08 * Math.sin(t * 0.8 + i) * (0.5 + g0), i * 5 + 9, pc(p, "#6a5a40", "#04070e"), pc(p, "#5a6e36", "#050c16"));
  fogBand(c, p, 900, 60, (lit(p) ? 0.2 : 0.28) * (0.4 + ms), t, 43, -200, 1280);
  L(1);
  // water sheen + floating leaves moving along the drain
  for (let i = 0; i < 14; i++) { const x = fmod(hash(i * 2.1) * 1480 + t * 22, 1480) - 200; leafS(c, x, 1545 + 30 * hash(i), 14, 0.3 * Math.sin(t + i), 4, pc(p, "#9a7444", "#0e1220")); }
  { const sx = fmod(t * 40, 1480) - 200; c.fillStyle = pc(p, "rgba(250,250,240,0.25)", "rgba(120,150,200,0.25)"); c.beginPath(); c.ellipse(sx, 1555, 160, 6, 0, 0, TAU); c.fill(); }
  // SWCorp workers in green vests walking the service path with sticks, one crouched at the culvert
  const ws: [number, number][] = [[-560, 16], [-250, 22]];
  for (const [x0, sd] of ws) { const x = x0 + walkDistance(ph + hash(sd), SH, { stride: S_STR }), y = 1300;
    groundShadow(c, p, x, y + 3, 0.15 * SH, 0.02 * SH, 0.35);
    const J = penduduk(c, p, x, y, SH, p.fig, { dir: 1, walk: ph + hash(sd), stride: S_STR, gripB: "fist", reachB: [x + 0.2 * SH, y - 0.5 * SH], head: 0.25 }, { t, seed: sd, act: "stand" }); vest(c, p, J);
    const a = handAnchor(J, "B"); c.strokeStyle = pc(p, "#6a5034", "#0a0c14"); c.lineWidth = 6; c.beginPath(); c.moveTo(a.x - 0.1 * SH, a.y - 0.1 * SH); c.lineTo(a.x + 0.28 * SH, a.y + 0.36 * SH + 10 * Math.sin(t * 2 + sd)); c.stroke(); }
  { const x = 640, y = 1300; groundShadow(c, p, x, y + 3, 0.15 * SH, 0.02 * SH, 0.35);
    const J = penduduk(c, p, x, y, SH, p.fig, { dir: 1, posture: "crouch", head: 0.4, gripB: "fist", reachB: [x + 0.18 * SH, y - 0.25 * SH] }, { t, seed: 27, act: "stand" }); vest(c, p, J);
    const a = handAnchor(J, "B"); c.strokeStyle = pc(p, "#2a2620", "#02040a"); c.lineWidth = 7; c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(a.x + 22, a.y + 14); c.stroke(); if (DK(p)) glowDot(c, a.x + 40, a.y + 30, 90, 0.4, "255,236,200"); }
  penyelamat(c, p, 890, 1290, SH * 0.95, p.fig, { dir: -1, head: 0.25 }, { t, seed: 91, act: "point" });
  for (let i = 0; i < 16; i++) lalang(c, -100 + i * 80 + 20 * hash(i), 1700 + 30 * hash(i * 3), 70 + 50 * hash(i), 0.25 * Math.sin(t * 1.3 + i) * (0.5 + g0), 700 + i, pc(p, "#6a7440", "#0a1424"), 2);
  for (let i = 0; i < 8; i++) { const a = t * 2 + i * 2.3; c.fillStyle = pc(p, "#2a2620", "#b0b8c8"); c.beginPath(); c.arc(860 + 50 * Math.cos(a), 1400 + 30 * Math.sin(a * 1.3), 2.2, 0, TAU); c.fill(); } // gnats at the culvert
  for (let i = 0; i < 2; i++) { const q = fmod(t / 1.7 + i * 0.5, 1); c.strokeStyle = pc(p, `rgba(250,246,236,${0.6 * (1 - q)})`, `rgba(140,160,200,${0.5 * (1 - q)})`); c.lineWidth = 1.5; c.beginPath(); c.ellipse(300 + i * 400, 1550, q * 40, q * 8, 0, 0, TAU); c.stroke(); }
  specks(c, p, t, 24, 0, 1080, 400, 1700, 81, 0.3);
  fg(c, p, L, () => { for (let i = 0; i < 6; i++) lalang(c, 1080 + i * 30, 2100, 500 + 100 * hash(i), 0.1 * Math.sin(t * 0.8 + i), 650 + i, p.fig, 7); }, 8);
}
function searchLights(_u: number, t: number): Light[] {
  return [spot(900, 200, 1500, 0.75, NOON), spot(400, 1300, 1100, 0.35, NOON), ...(t < S_SW ? [spot(-150 + 700 * 0.62, 1300 - 290 * 0.62, 260, 0.3 * Math.pow(pos(Math.sin(t * 7)), 4), BEACON)] : [])];
}
const searchCam = cutsCam([{ a: SA, z0: 1.05, z1: 1.1, cx0: 520, cy0: 1060, cx1: 580, cy1: 1050 }, { a: S_SW, z0: 1.08, z1: 1.14, cx0: 480, cy0: 1080, cx1: 540, cy1: 1070 }], SB);

// ================================================================== assembly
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
void W; void H; void lerp;
const RAW_A: Shot[] = [
  hookShot(),
  { name: "who", a: WA, b: WB, dust: 0.3, draw: drawWho, lights: whoLights, amb: (_u, t) => (t >= W_TE ? 0.1 : 0.09), cam: whoCam },
  { name: "cut", a: CA, b: CB, dust: 0.25, draw: drawCut, lights: cutLights, amb: (_u, t) => (t >= C_GE && t < C_T2 ? 0.08 : 0.07), cam: cutCam },
  { name: "calls", a: KA, b: KB, dust: 0.2, draw: drawCalls, lights: callsLights, amb: () => 0.08, cam: callsCam },
  { name: "search", a: SA, b: SB, dust: 0.2, draw: drawSearch, lights: searchLights, amb: () => 0.55, cam: searchCam },
];
export const SHOTS_A: Shot[] = chain(RAW_A, ["who", "calls"]);
