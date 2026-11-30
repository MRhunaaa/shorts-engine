// Horror13 "Ketukan Misteri" (Tinta Suluh 10), shots A: hook, place, taman, cctv. QUALITY v2 + playbook (moving frame 0, loop ending).
// Every time comes from timeline.json via types.ts (CUE / SHOT_RANGE / cricketsOn / breathPhase). Two passes (dark navy / lit woodcut paper)
// multiplied by the light map; parallax L(depth); static detail cached ONCE per pass in offscreen canvases, only living details per frame.
// THE KNOCKER IS NEVER DRAWN: no figure, no shadow, no hand. Fear by absence: the door shakes, dust falls, the grille rattles, the porch is empty.
// Knock SFX (make_audio.py): knock(n, gap) at pintuHook-0.25 (3 x 0.32), ketukan-0.1 (3 x 0.28), tingkap-0.1 (2 x 0.3), bunyi (3 x 0.32),
// diketuk-0.2 (3 x 0.3), kalau+2.2 (3 x 0.34). KNOCKS below lists every hit; door / grille / dust / louvres react exactly on them.
// LOOP: drawFrontDoor() + HOOK_CAM0 + hookLights() + HOOK_AMB are exported so the B agent's "question" shot ends on the identical frame 0.
// CCTV screens (night-vision grey, scanlines, timestamp 12:27) are drawn in the DARK pass only (lit pass = black) so the light map never
// changes them: they read exactly as drawn.
import { C2, Pal } from "../horror1/paint";
import { Shot, Light, Cam, SHOT_RANGE, CUE, WARM, MOON, PHONE, move, cricketsOn, breathPhase } from "./types";
import { lit, fg, fogBand, hash, clamp, lerp, cuts, gust } from "./kit";
import { phoneHands, selipar } from "./cast";

const TAU = Math.PI * 2;
type P2 = [number, number];
type Tone = (l: string, d: string) => string;
const pc = (p: Pal, l: string, d: string) => (lit(p) ? l : d);
const shade = (p: Pal, a = 0.42) => (lit(p) ? `rgba(26,16,10,${a})` : `rgba(0,0,0,${a * 0.9})`);
const sst = (a: number, b: number, x: number) => { const q = clamp((x - a) / (b - a)); return q * q * (3 - 2 * q); };
const pos = (x: number) => Math.max(0, x);
const FONT = (px: number, wt = 800) => `${wt} ${Math.round(px)}px "DejaVu Sans", Arial, sans-serif`;
const MONO = (px: number, wt = 700) => `${wt} ${Math.round(px)}px "DejaVu Sans Mono", "Courier New", monospace`;

// ------------------------------------------------------------------ knocks (synced with the SFX)
const k3 = (t0: number, n: number, gap: number) => Array.from({ length: n }, (_, i) => t0 + i * gap);
const KN_HOOK = k3(CUE("pintuHook") - 0.25, 3, 0.32), KN_KET = k3(CUE("ketukan") - 0.1, 3, 0.28), KN_TING = k3(CUE("tingkap") - 0.1, 2, 0.3);
const KN_BUNYI = k3(CUE("bunyi"), 3, 0.32), KN_DIK = k3(CUE("diketuk") - 0.2, 3, 0.3), KN_KALAU = k3(CUE("kalau") + 2.2, 3, 0.34);
/** every knock hit time in the film (s) */
export const KNOCKS = [...KN_HOOK, ...KN_KET, ...KN_TING, ...KN_BUNYI, ...KN_DIK, ...KN_KALAU].sort((a, b) => a - b);
/** door / grille shake -1..1 (fast decaying ring after each hit) */
export const knockShake = (t: number, ks = KNOCKS) => { let s = 0; for (const k of ks) { const d = t - k; if (d >= 0 && d < 0.45) s += Math.exp(-d / 0.055) * Math.sin(d * TAU * 15); } return s; };
/** hit envelope 0..~1.4 (slower decay: lights flicker, keychain, dust) */
export const knockHit = (t: number, ks = KNOCKS) => { let s = 0; for (const k of ks) { const d = t - k; if (d >= 0 && d < 1.6) s += Math.exp(-d / 0.18); } return s; };
/** pendulum excited by the knocks (keychain, calendar, safety chain) */
const knockSwing = (t: number, per: number, damp: number, ks = KNOCKS) => { let s = 0; for (const k of ks) { const d = t - k; if (d >= 0 && d < 5) s += Math.exp(-d / damp) * Math.sin((d * TAU) / per); } return s; };

// ------------------------------------------------------------------ offscreen cache (per key + pass)
const CACHE = new Map<string, HTMLCanvasElement>();
function cv(id: string, x: number, y: number, w: number, h: number, s: number, fn: (k: C2) => void) {
  let c = CACHE.get(id);
  if (!c) { c = document.createElement("canvas"); c.width = Math.ceil(w * s); c.height = Math.ceil(h * s); const k = c.getContext("2d")!; k.setTransform(s, 0, 0, s, -x * s, -y * s); k.lineCap = "round"; k.lineJoin = "round"; fn(k); CACHE.set(id, c); }
  return c;
}
function cached(c: C2, p: Pal, key: string, x: number, y: number, w: number, h: number, s: number, fn: (k: C2) => void) { c.drawImage(cv(key + "|" + p.mode, x, y, w, h, s, fn), x, y, w, h); }

// ------------------------------------------------------------------ small life kit
function glowDot(c: C2, x: number, y: number, r: number, a: number, rgb = "255,240,210") {
  if (a <= 0.003) return;
  const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${rgb},${clamp(a)})`); g.addColorStop(0.22, `rgba(${rgb},${clamp(a * 0.45)})`); g.addColorStop(1, `rgba(${rgb},0)`);
  c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r);
}
function moth(c: C2, x: number, y: number, s: number, t: number, fill: string) {
  const f = 0.35 + 0.65 * Math.abs(Math.sin(t * 22)); c.fillStyle = fill;
  for (const sd of [-1, 1]) { c.beginPath(); c.ellipse(x + sd * s * 0.45 * f, y, s * 0.5 * f + 0.5, s * 0.32, sd * 0.4, 0, TAU); c.fill(); }
  c.beginPath(); c.ellipse(x, y, s * 0.12, s * 0.35, 0, 0, TAU); c.fill();
}
/** moths circling a lamp (deterministic orbits) */
function moths(c: C2, x: number, y: number, r: number, n: number, t: number, s: number, fill: string, seed = 1) {
  for (let i = 0; i < n; i++) { const a = t * (1.3 + 0.7 * hash(seed + i)) + hash(seed + i * 3) * TAU, rr = r * (0.4 + 0.6 * hash(seed + i * 5)); moth(c, x + Math.cos(a) * rr, y + Math.sin(a * 1.3) * rr * 0.6, s * (0.7 + 0.5 * hash(i + seed)), t + i, fill); }
}
function leaf(c: C2, x: number, y: number, L: number, a: number, w: number, fill: string) {
  c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = fill; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(L * 0.45, -w * L, L, 0); c.quadraticCurveTo(L * 0.45, w * L, 0, 0); c.fill(); c.restore();
}
function frog(c: C2, p: Pal, x: number, y: number, s: number, t: number) {
  const th = 0.5 + 0.5 * Math.sin(t * 6); c.fillStyle = pc(p, "#6a7a3a", "#060a14");
  c.beginPath(); c.ellipse(x, y - s * 0.3, s * 0.5, s * 0.3, -0.2, 0, TAU); c.fill(); c.beginPath(); c.ellipse(x + s * 0.4, y - s * 0.45, s * 0.22, s * 0.18, 0, 0, TAU); c.fill();
  c.fillStyle = pc(p, "#d8d0a0", "#1a2238"); c.beginPath(); c.ellipse(x + s * 0.35, y - s * 0.18, s * 0.16 * (0.6 + 0.6 * th), s * 0.1 * (0.6 + 0.6 * th), 0, 0, TAU); c.fill();
}
function egret(c: C2, p: Pal, x: number, y: number, s: number, t: number, flying: boolean) {
  c.save(); c.translate(x, y); c.fillStyle = pc(p, "#f6f2e6", "#3a4a6a"); c.strokeStyle = c.fillStyle as string;
  if (flying) { const f = Math.sin(t * 4.2); c.beginPath(); c.ellipse(0, 0, s * 0.5, s * 0.12, 0, 0, TAU); c.fill(); for (const k of [0, 1]) { c.beginPath(); c.moveTo(-s * 0.1, 0); c.quadraticCurveTo(-s * 0.05, -s * 0.5 * f - s * 0.1, -s * 0.45 + k * 0.1 * s, -s * 0.7 * f); c.lineTo(s * 0.2, 0); c.fill(); } }
  else { c.beginPath(); c.ellipse(0, -s * 0.5, s * 0.3, s * 0.16, 0, 0, TAU); c.fill(); c.beginPath(); c.arc(s * 0.22, -s * 0.62, s * 0.1, 0, TAU); c.fill(); c.lineWidth = s * 0.03; c.strokeStyle = pc(p, "#2a2018", "#04060c"); c.beginPath(); c.moveTo(0, -s * 0.38); c.lineTo(0, 0); c.stroke(); }
  c.restore();
}
function cat(c: C2, p: Pal, x: number, y: number, s: number, t: number, walk = 0) {
  c.save(); c.translate(x, y); c.fillStyle = pc(p, "#6a5240", "#04060c");
  c.beginPath(); c.ellipse(0, -s * 0.42, s * 0.5, s * 0.2, 0, 0, TAU); c.fill(); c.beginPath(); c.arc(s * 0.5, -s * 0.58, s * 0.17, 0, TAU); c.fill();
  c.beginPath(); c.moveTo(s * 0.4, -s * 0.68); c.lineTo(s * 0.43, -s * 0.84); c.lineTo(s * 0.52, -s * 0.72); c.moveTo(s * 0.55, -s * 0.72); c.lineTo(s * 0.64, -s * 0.84); c.lineTo(s * 0.66, -s * 0.64); c.fill();
  c.strokeStyle = c.fillStyle as string; c.lineWidth = s * 0.08; c.lineCap = "round"; c.beginPath();
  for (let i = 0; i < 4; i++) { const lx = (i < 2 ? -0.35 : 0.3) * s + (i % 2) * s * 0.08, sw = walk ? Math.sin(walk + i * Math.PI) * s * 0.1 : 0; c.moveTo(lx, -s * 0.35); c.lineTo(lx + sw, 0); }
  c.stroke(); const tw = Math.sin(t * 1.2) * 0.3; c.beginPath(); c.moveTo(-s * 0.45, -s * 0.45); c.quadraticCurveTo(-s * 0.8, -s * 0.5, -s * (0.75 + 0.15 * tw), -s * (0.85 + 0.15 * tw)); c.stroke();
  if (lit(p)) { c.fillStyle = "rgba(240,230,150,0.9)"; c.beginPath(); c.arc(s * 0.58, -s * 0.6, s * 0.03, 0, TAU); c.fill(); }
  c.restore();
}
function coconut(k: C2, p: Pal, x: number, yb: number, h: number, lean: number, seed: number, sway = 0, fill?: string) {
  const top: P2 = [x + lean * h, yb - h], mid: P2 = [x + lean * h * 0.15, yb - h * 0.55];
  k.strokeStyle = fill ?? pc(p, "#7a6a52", "#0b1222"); k.lineWidth = h * 0.04; k.lineCap = "round"; k.beginPath(); k.moveTo(x, yb); k.quadraticCurveTo(mid[0], mid[1], top[0], top[1]); k.stroke();
  for (let i = 0; i < 10; i++) {
    const a0 = -Math.PI / 2 + (i - 4.5) * 0.36 + (hash(seed + i) - 0.5) * 0.2, L = h * (0.32 + 0.1 * hash(seed + i * 2)), sw = sway * (0.06 + 0.04 * hash(seed + i * 3)) * Math.sin(seed + i);
    const droop = 0.9 + 0.5 * Math.abs(Math.cos(a0)), ex = top[0] + Math.cos(a0 + sw) * L, ey = top[1] + Math.sin(a0) * L * 0.4 + L * droop * 0.55, cx = top[0] + Math.cos(a0 + sw) * L * 0.55, cy = top[1] + Math.sin(a0) * L * 0.55 - L * 0.12;
    k.strokeStyle = fill ?? (i % 2 ? pc(p, "#5e7040", "#0a1424") : pc(p, "#46582c", "#08111f")); k.lineWidth = Math.max(1, h * 0.008); k.beginPath(); k.moveTo(top[0], top[1]); k.quadraticCurveTo(cx, cy, ex, ey); k.stroke();
    k.lineWidth = Math.max(1, h * 0.006); k.beginPath();
    for (let j = 1; j < 14; j++) { const q = j / 14, bx = (1 - q) * (1 - q) * top[0] + 2 * (1 - q) * q * cx + q * q * ex, by = (1 - q) * (1 - q) * top[1] + 2 * (1 - q) * q * cy + q * q * ey, ll = L * 0.2 * Math.sin(q * Math.PI * 0.9 + 0.2); k.moveTo(bx, by); k.lineTo(bx + ll * 0.35, by + ll); k.moveTo(bx, by); k.lineTo(bx - ll * 0.35, by + ll * 0.9); }
    k.stroke();
  }
}
function bush(k: C2, x: number, y: number, r: number, n: number, seed: number, cols: string[]) {
  for (let i = 0; i < n; i++) { const a = hash(seed + i) * TAU, q = Math.sqrt(hash(seed + i * 2.3)); leaf(k, x + Math.cos(a) * r * q, y + Math.sin(a) * r * q * 0.6, r * 0.32, a, 0.36, cols[i % cols.length]); }
}
function potPlant(k: C2, x: number, y: number, s: number, seed: number, pot: string, cols: string[]) {
  k.fillStyle = pot; k.beginPath(); k.moveTo(x - s * 0.32, y - s * 0.45); k.lineTo(x + s * 0.32, y - s * 0.45); k.lineTo(x + s * 0.24, y); k.lineTo(x - s * 0.24, y); k.fill();
  bush(k, x, y - s * 0.75, s * 0.5, 22, seed, cols);
}
/** terrace-house front grille gate / window grille bars inside a rect (Malaysian pattern: verticals + a diamond band) */
function grille(k: C2, x: number, y: number, w: number, h: number, col: string, lw: number, step = 22) {
  k.strokeStyle = col; k.lineWidth = lw; k.beginPath();
  for (let gx = x + step / 2; gx < x + w; gx += step) { k.moveTo(gx, y); k.lineTo(gx, y + h); }
  k.moveTo(x, y); k.lineTo(x + w, y); k.moveTo(x, y + h); k.lineTo(x + w, y + h); const by = y + h * 0.32, bh = Math.min(step * 1.2, h * 0.16);
  k.moveTo(x, by); k.lineTo(x + w, by); k.moveTo(x, by + bh); k.lineTo(x + w, by + bh);
  for (let gx = x; gx < x + w - 1; gx += step) { k.moveTo(gx, by + bh / 2); k.lineTo(gx + step / 2, by); k.lineTo(gx + step, by + bh / 2); k.lineTo(gx + step / 2, by + bh); k.closePath(); }
  k.stroke();
}

// ================================================================== THE FRONT DOOR FROM INSIDE (hook frame 0 + question end: the loop)
// world px at z = 1. Door leaf 378..702 x 424..1180, floor line 1180, eye level 748 (VP 540,748), side window 790..1010 x 520..960.
const DX0 = 378, DX1 = 702, DY0 = 424, FLY = 1180, VPX = 540, VPY = 748;
const WIN = { x: 790, y: 520, w: 220, h: 440 };
const WALL = (p: Pal) => pc(p, "#d6ccb2", "#0b1120"), WALL2 = (p: Pal) => pc(p, "#c4b89a", "#0a0f1c");
const DOOR = (p: Pal) => pc(p, "#8a5a34", "#100c16"), DOOR2 = (p: Pal) => pc(p, "#6e4426", "#0c0912"), DOOR3 = (p: Pal) => pc(p, "#a87a4e", "#16121e");
function roomBack(k: C2, p: Pal) {
  // wall with soft paint texture, skirting, door frame (architrave), light switch, socket + cable, calendar nail, photo frame, Quran verse frame
  k.fillStyle = WALL(p); k.fillRect(-250, -100, 1580, FLY + 100);
  for (let i = 0; i < 260; i++) { k.fillStyle = lit(p) ? `rgba(120,100,70,${0.05 + 0.06 * hash(i)})` : `rgba(0,0,0,${0.1 * hash(i)})`; k.beginPath(); k.ellipse(-250 + hash(i * 1.7) * 1580, hash(i * 2.9) * FLY, 20 + 60 * hash(i * 3), 8 + 20 * hash(i * 5), hash(i) * 3, 0, TAU); k.fill(); }
  if (lit(p)) { k.strokeStyle = "rgba(90,70,40,0.35)"; k.lineWidth = 1; k.beginPath(); k.moveTo(1040, 300); k.lineTo(1020, 360); k.lineTo(1032, 420); k.lineTo(1018, 470); k.moveTo(160, 1080); k.lineTo(180, 1120); k.lineTo(172, 1160); k.stroke(); } // hairline cracks
  // skirting
  k.fillStyle = WALL2(p); k.fillRect(-250, FLY - 26, 1580, 26); if (lit(p)) { k.strokeStyle = p.ink; k.lineWidth = 1.4; k.beginPath(); k.moveTo(-250, FLY - 26); k.lineTo(1330, FLY - 26); k.stroke(); }
  // door frame (architrave, mitred corners)
  k.fillStyle = pc(p, "#b48c62", "#141220"); k.fillRect(DX0 - 32, DY0 - 32, DX1 - DX0 + 64, FLY - DY0 + 32);
  k.fillStyle = pc(p, "#9a724a", "#100e1a"); k.fillRect(DX0 - 10, DY0 - 10, DX1 - DX0 + 20, FLY - DY0 + 10);
  if (lit(p)) { k.strokeStyle = p.ink; k.lineWidth = 1.6; k.strokeRect(DX0 - 32, DY0 - 32, DX1 - DX0 + 64, FLY - DY0 + 32); k.strokeRect(DX0 - 10, DY0 - 10, DX1 - DX0 + 20, FLY - DY0 + 10); k.beginPath(); k.moveTo(DX0 - 32, DY0 - 32); k.lineTo(DX0 - 10, DY0 - 10); k.moveTo(DX1 + 32, DY0 - 32); k.lineTo(DX1 + 10, DY0 - 10); k.stroke(); k.strokeStyle = "rgba(60,36,16,0.4)"; k.lineWidth = 1; k.beginPath(); for (let i = 0; i < 6; i++) { k.moveTo(DX0 - 28 + i * 3, DY0); k.lineTo(DX0 - 28 + i * 3, FLY - 4); k.moveTo(DX1 + 13 + i * 3, DY0); k.lineTo(DX1 + 13 + i * 3, FLY - 4); } k.stroke(); }
  // the gap where the door sits: dark (the leaf is drawn live on top); the sliver of glow under it is live too
  k.fillStyle = pc(p, "#2a1a10", "#020308"); k.fillRect(DX0, DY0, DX1 - DX0, FLY - DY0);
  // light switch panel (3 rockers) + socket + a phone charger cable
  k.fillStyle = pc(p, "#f0ebe0", "#1a2032"); k.fillRect(300, 740, 34, 56); k.fillStyle = pc(p, "#d8d2c4", "#141a2a"); for (let i = 0; i < 3; i++) k.fillRect(304 + i * 10, 752, 7, 30);
  if (lit(p)) { k.strokeStyle = p.ink; k.lineWidth = 1.2; k.strokeRect(300, 740, 34, 56); }
  k.fillStyle = pc(p, "#f0ebe0", "#1a2032"); k.fillRect(286, 1098, 40, 40); k.fillStyle = pc(p, "#2a2420", "#04060c"); k.fillRect(296, 1108, 6, 10); k.fillRect(310, 1108, 6, 10); k.fillRect(303, 1124, 6, 8);
  k.strokeStyle = pc(p, "#f4f0e8", "#1e2638"); k.lineWidth = 3; k.beginPath(); k.moveTo(306, 1138); k.bezierCurveTo(300, 1180, 250, 1170, 240, 1150); k.stroke();
  // family photo frame + Quran verse frame (calligraphy squiggles, no readable text needed)
  k.fillStyle = pc(p, "#6a4a2a", "#0e0c18"); k.fillRect(118, 930, 150, 108); k.fillStyle = pc(p, "#b8b0a0", "#141a2c"); k.fillRect(128, 940, 130, 88);
  k.fillStyle = pc(p, "#6c7a8a", "#10182a"); k.fillRect(128, 940, 130, 50); for (let i = 0; i < 4; i++) { k.fillStyle = pc(p, "#4a3a30", "#080a14"); k.beginPath(); k.arc(150 + i * 30, 990, 9 + (i % 2) * 2, 0, TAU); k.fill(); k.fillRect(141 + i * 30, 998, 18 + (i % 2) * 4, 30); }
  k.fillStyle = pc(p, "#2a3a2a", "#080e18"); k.fillRect(820, 400, 170, 74); k.strokeStyle = pc(p, "#d8b860", "#2a2a30"); k.lineWidth = 3; k.strokeRect(826, 406, 158, 62);
  k.lineWidth = 2.4; k.beginPath(); for (let i = 0; i < 6; i++) { const x = 970 - i * 26; k.moveTo(x, 448); k.quadraticCurveTo(x - 8, 420 - 8 * hash(i), x - 16, 446); k.moveTo(x - 4, 452); k.lineTo(x - 18, 452); } k.stroke();
  // calendar on a nail: picture top, "OGOS 2026", day grid (1 Aug 2026 = Saturday), red Sundays/public holidays
}
function calendar(c: C2, p: Pal, x: number, y: number, sw: number) {
  c.save(); c.translate(x + 95, y - 8); c.rotate(sw * 0.02); c.translate(-(x + 95), -(y - 8));
  c.strokeStyle = pc(p, "#3a2a1a", "#04060c"); c.lineWidth = 1.5; c.beginPath(); c.moveTo(x + 95, y - 8); c.lineTo(x + 30, y + 4); c.moveTo(x + 95, y - 8); c.lineTo(x + 160, y + 4); c.stroke();
  c.fillStyle = pc(p, "#7a5a3a", "#0a0c16"); c.beginPath(); c.arc(x + 95, y - 9, 3, 0, TAU); c.fill();
  c.fillStyle = pc(p, "#f6f2e8", "#151c2e"); c.fillRect(x, y, 190, 262); c.fillStyle = pc(p, "#c42a20", "#2a1424"); c.fillRect(x, y, 190, 10);
  // picture: Masjid Zahir style dome + paddy (simple, calm)
  c.fillStyle = pc(p, "#9ab0c4", "#1a2438"); c.fillRect(x + 8, y + 16, 174, 88); c.fillStyle = pc(p, "#7a9a4a", "#14202c"); c.fillRect(x + 8, y + 82, 174, 22);
  c.fillStyle = pc(p, "#2a2a30", "#0a0c16"); c.beginPath(); c.arc(x + 95, y + 70, 20, Math.PI, TAU); c.fill(); c.fillRect(x + 70, y + 70, 50, 14); c.fillRect(x + 56, y + 40, 6, 44); c.fillRect(x + 128, y + 40, 6, 44);
  c.font = FONT(17, 800); c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = pc(p, "#1a1410", "#5a6890"); c.fillText("OGOS 2026", x + 95, y + 120);
  const days = ["A", "I", "S", "R", "K", "J", "S"]; c.font = FONT(9.5, 700);
  days.forEach((d, i) => { c.fillStyle = i === 0 ? pc(p, "#c42a20", "#5a3048") : pc(p, "#4a4038", "#404a68"); c.fillText(d, x + 18 + i * 25.5, y + 140); });
  c.font = FONT(10, 600);
  for (let dd = 1; dd <= 31; dd++) { const slot = dd + 5, col = slot % 7, row = Math.floor(slot / 7); c.fillStyle = col === 0 || dd === 31 ? pc(p, "#c42a20", "#5a3048") : pc(p, "#2a2420", "#4a5678"); c.fillText(String(dd), x + 18 + col * 25.5, y + 158 + row * 19); }
  if (lit(p)) { c.strokeStyle = p.ink; c.lineWidth = 1.2; c.strokeRect(x, y, 190, 262); }
  c.restore();
}
function doorLeaf(k: C2, p: Pal) {
  // solid timber door: grain, a frosted glass panel up top (cut out: drawn live behind), two raised panels, peephole, hinges, kick plate
  const x0 = DX0, x1 = DX1, y0 = DY0, y1 = FLY - 2, gx0 = 436, gx1 = 644, gy0 = 470, gy1 = 640;
  k.fillStyle = DOOR(p); k.beginPath(); k.rect(x0, y0, x1 - x0, y1 - y0); k.rect(gx1, gy0, gx0 - gx1, gy1 - gy0); k.fill("evenodd");
  if (lit(p)) { k.save(); k.beginPath(); k.rect(x0, y0, x1 - x0, y1 - y0); k.rect(gx1, gy0, gx0 - gx1, gy1 - gy0); k.clip("evenodd"); k.strokeStyle = "rgba(50,26,10,0.45)"; k.lineWidth = 1.1; k.beginPath();
    for (let i = 0; i < 46; i++) { const gx = x0 + 4 + i * 7 + 3 * hash(i); k.moveTo(gx, y0); for (let y = y0; y <= y1; y += 40) k.lineTo(gx + 3 * Math.sin(y * 0.01 + i) + (Math.abs(y - 760 - 30 * hash(i)) < 40 ? 6 * Math.sin(i) : 0), y); } k.stroke();
    k.fillStyle = "rgba(60,30,10,0.5)"; for (let i = 0; i < 3; i++) { k.beginPath(); k.ellipse(420 + i * 110, 700 + i * 160, 7, 14, 0, 0, TAU); k.fill(); } k.restore(); }
  // glass rebate moulding
  k.strokeStyle = DOOR3(p); k.lineWidth = 8; k.strokeRect(gx0 - 4, gy0 - 4, gx1 - gx0 + 8, gy1 - gy0 + 8); if (lit(p)) { k.strokeStyle = p.ink; k.lineWidth = 1.4; k.strokeRect(gx0 - 8, gy0 - 8, gx1 - gx0 + 16, gy1 - gy0 + 16); }
  // raised panels with bevels (light top-left, dark bottom-right)
  for (const [px, py, pw, ph] of [[426, 690, 104, 220], [550, 690, 104, 220], [426, 940, 104, 200], [550, 940, 104, 200]] as [number, number, number, number][]) {
    k.fillStyle = DOOR2(p); k.fillRect(px, py, pw, ph); k.fillStyle = DOOR3(p); k.beginPath(); k.moveTo(px, py); k.lineTo(px + pw, py); k.lineTo(px + pw - 12, py + 12); k.lineTo(px + 12, py + 12); k.lineTo(px + 12, py + ph - 12); k.lineTo(px, py + ph); k.fill();
    k.fillStyle = DOOR(p); k.fillRect(px + 14, py + 14, pw - 28, ph - 28); if (lit(p)) { k.strokeStyle = p.ink; k.lineWidth = 1.3; k.strokeRect(px, py, pw, ph); k.strokeRect(px + 13, py + 13, pw - 26, ph - 26); } }
  // hinges (left), peephole, kick plate, weather strip at the bottom
  k.fillStyle = pc(p, "#b8a070", "#2a2a34"); for (const hy of [470, 800, 1120]) { k.fillRect(x0 - 2, hy, 10, 46); k.fillStyle = pc(p, "#8a7450", "#1a1a24"); k.fillRect(x0 - 2, hy + 22, 10, 2); k.fillStyle = pc(p, "#b8a070", "#2a2a34"); }
  k.fillStyle = pc(p, "#c8b080", "#2a2a34"); k.beginPath(); k.arc(540, 664, 6, 0, TAU); k.fill();
  k.fillStyle = pc(p, "#a08a60", "#1a1a26"); k.fillRect(x0 + 6, y1 - 34, x1 - x0 - 12, 26); if (lit(p)) { k.strokeStyle = p.ink; k.lineWidth = 1.2; k.strokeRect(x0 + 6, y1 - 34, x1 - x0 - 12, 26); k.strokeRect(x0, y0, x1 - x0, y1 - y0); }
  // lever handle back plate + deadbolt rose (handle + key are live)
  k.fillStyle = pc(p, "#c8b488", "#2c2c38"); k.beginPath(); k.roundRect(650, 750, 26, 120, 8); k.fill(); if (lit(p)) { k.strokeStyle = p.ink; k.lineWidth = 1.2; k.stroke(); }
  k.fillStyle = pc(p, "#3a3028", "#05060c"); k.fillRect(660, 846, 6, 12); // the keyhole of the lever lock
}
function windowFrame(k: C2, p: Pal) {
  // wooden frame (pane region cut out: night outside drawn live behind), sill with a small pot plant + a tin of Milo used as a pen holder
  const { x, y, w, h } = WIN, f = 18;
  k.fillStyle = pc(p, "#c8b090", "#141826"); k.beginPath(); k.rect(x - f, y - f, w + 2 * f, h + 2 * f); k.rect(x + w, y, -w, h); k.fill("evenodd");
  k.fillStyle = pc(p, "#b49a74", "#10141f"); k.fillRect(x - f - 12, y + h + f - 4, w + 2 * f + 24, 16);
  if (lit(p)) { k.strokeStyle = p.ink; k.lineWidth = 1.5; k.strokeRect(x - f, y - f, w + 2 * f, h + 2 * f); k.strokeRect(x, y, w, h); k.strokeRect(x - f - 12, y + h + f - 4, w + 2 * f + 24, 16); }
  k.strokeStyle = pc(p, "#c8b090", "#141826"); k.lineWidth = 10; k.beginPath(); k.moveTo(x + w / 2, y); k.lineTo(x + w / 2, y + h); k.stroke(); // mullion
  potPlant(k, x + 34, y + h + f - 4, 46, 7, pc(p, "#a4583a", "#140e1a"), [pc(p, "#5e7040", "#0a1424"), pc(p, "#86965a", "#0e1a2c")]);
  // curtain rod + gathered curtain on the left side of the window
  k.strokeStyle = pc(p, "#8a7050", "#141420"); k.lineWidth = 6; k.beginPath(); k.moveTo(x - 50, y - 40); k.lineTo(x + w + 50, y - 40); k.stroke();
}
/** the night outside the door glass / window: porch glow, the outside steel grille (rattles: dx), a palm and the street light far */
function outsideGlass(c: C2, p: Pal, x: number, y: number, w: number, h: number, t: number, dx: number, warm: number, grilleStep: number) {
  const g = c.createRadialGradient(x + w * 0.5, y - h * 0.1, 0, x + w * 0.5, y + h * 0.3, h * 1.1);
  g.addColorStop(0, `rgba(255,${200 + 20 * warm},${130 + 30 * warm},${lit(p) ? 0.95 : 0.55 * warm})`); g.addColorStop(1, lit(p) ? "rgba(120,90,60,0.9)" : `rgba(40,40,60,0.9)`);
  c.fillStyle = g; c.fillRect(x, y, w, h);
  // outer grille door silhouette (dark bars against the porch light)
  grille(c, x - 30 + dx, y - 10, w + 60, h + 20, pc(p, "#1a120c", "#020306"), 5, grilleStep);
}
/** frosted texture over a glass rect (pebbled), alpha */
function frosted(c: C2, p: Pal, x: number, y: number, w: number, h: number, a: number) {
  c.fillStyle = lit(p) ? `rgba(255,246,226,${a})` : `rgba(120,110,110,${a * 0.4})`; c.fillRect(x, y, w, h);
  c.fillStyle = lit(p) ? `rgba(255,255,250,${a * 0.6})` : `rgba(160,150,140,${a * 0.25})`;
  for (let i = 0; i < 120; i++) { c.beginPath(); c.arc(x + hash(i * 1.3) * w, y + hash(i * 2.7) * h, 1.5 + 2 * hash(i * 4), 0, TAU); c.fill(); }
}
function floorTiles(k: C2, p: Pal) {
  // ceramic tiles in perspective (wall at 2.2 m, 0.6 m tiles), grout lines, a worn shine path to the door
  const g = k.createLinearGradient(0, FLY, 0, 2000); g.addColorStop(0, pc(p, "#b8ae9a", "#0a0e1a")); g.addColorStop(1, pc(p, "#9a907c", "#060810")); k.fillStyle = g; k.fillRect(-250, FLY, 1580, 900);
  k.strokeStyle = pc(p, "rgba(60,50,40,0.5)", "rgba(0,0,0,0.5)"); k.lineWidth = 1.6; k.beginPath();
  const D0 = 2.2, Y = (d: number) => VPY + 432 * (D0 / d);
  for (let i = 1; i < 6; i++) { const d = D0 - i * 0.6; if (d <= 0.05) break; const yy = Y(d); if (yy > 2050) break; k.moveTo(-250, yy); k.lineTo(1330, yy); }
  for (let X = -3.0; X <= 3.01; X += 0.6) { const xa = VPX + X * 360, xb = VPX + X * 360 * (D0 / 0.5); k.moveTo(xa, FLY); k.lineTo(xb, Y(0.5)); }
  k.stroke();
  for (let i = 0; i < 40; i++) { k.fillStyle = lit(p) ? `rgba(255,250,240,${0.06 + 0.08 * hash(i)})` : `rgba(40,50,80,${0.08 * hash(i)})`; k.beginPath(); k.ellipse(-100 + hash(i * 3.1) * 1300, FLY + 30 + hash(i * 1.7) * 700, 40 + 60 * hash(i), 4 + 6 * hash(i * 2), 0, 0, TAU); k.fill(); }
}
function shoeRack(k: C2, p: Pal) {
  // 2-shelf steel shoe rack against the wall, shoes paired, a motorbike helmet + a bowl of keys on top, an umbrella at the frame
  const x = 92, y = 1030, w = 210, h = 150; k.fillStyle = shade(p, 0.35); k.beginPath(); k.ellipse(x + w / 2, FLY + 6, w * 0.6, 12, 0, 0, TAU); k.fill();
  k.strokeStyle = pc(p, "#6a6460", "#10141e"); k.lineWidth = 5; k.beginPath(); for (const px of [x, x + w]) { k.moveTo(px, y); k.lineTo(px, FLY); } for (const sy of [y, y + 70, y + 140]) { k.moveTo(x, sy); k.lineTo(x + w, sy); } k.stroke();
  const sc = lit(p) ? ["#2a2a30", "#8a3a2a", "#e8e0cc", "#3a5a8a", "#5a4030", "#c8a040"] : ["#05070e", "#140c18", "#1c2234", "#0e1428", "#0a0a14", "#1a1a20"];
  for (let i = 0; i < 6; i++) { const sx = x + 12 + (i % 3) * 66, sy = i < 3 ? y + 68 : y + 138; k.fillStyle = sc[i]; for (const o of [0, 26]) { k.beginPath(); k.moveTo(sx + o, sy); k.quadraticCurveTo(sx + o + 2, sy - 22, sx + o + 14, sy - 24); k.quadraticCurveTo(sx + o + 26, sy - 16, sx + o + 28, sy); k.closePath(); k.fill(); } }
  k.fillStyle = pc(p, "#c42a20", "#1e1020"); k.beginPath(); k.arc(x + 60, y - 30, 32, Math.PI, TAU); k.lineTo(x + 92, y - 4); k.lineTo(x + 28, y - 4); k.fill(); k.fillStyle = pc(p, "#2a2a30", "#05070e"); k.fillRect(x + 54, y - 40, 40, 16);
  k.fillStyle = pc(p, "#d8d0c0", "#1a2030"); k.beginPath(); k.ellipse(x + 160, y - 8, 30, 10, 0, 0, TAU); k.fill(); k.fillStyle = pc(p, "#a89060", "#2a2a34"); k.beginPath(); k.arc(x + 152, y - 14, 5, 0, TAU); k.arc(x + 168, y - 12, 4, 0, TAU); k.fill();
  // umbrella leaning at the right of the door frame + a plastic bag on a wall hook
  k.strokeStyle = pc(p, "#2a3a6a", "#0a1020"); k.fillStyle = k.strokeStyle as string; k.beginPath(); k.moveTo(752, FLY - 4); k.lineTo(772, 930); k.lineTo(790, FLY - 8); k.closePath(); k.fill();
  k.lineWidth = 4; k.strokeStyle = pc(p, "#3a2a1a", "#05060c"); k.beginPath(); k.moveTo(772, 930); k.lineTo(774, 900); k.arc(782, 900, 8, Math.PI, TAU); k.stroke();
  k.fillStyle = pc(p, "#f0ece0", "#182030"); k.beginPath(); k.moveTo(330, 640); k.lineTo(314, 700); k.quadraticCurveTo(330, 730, 346, 700); k.closePath(); k.fill(); k.strokeStyle = pc(p, "#8a8070", "#10141e"); k.lineWidth = 2; k.beginPath(); k.arc(330, 636, 5, 0, TAU); k.stroke();
}
function doorMat(k: C2, p: Pal) {
  // coir mat in perspective in front of the door with a woven border + fringe
  const pts: P2[] = [[408, 1196], [672, 1196], [700, 1290], [380, 1290]];
  k.fillStyle = pc(p, "#9a6a3a", "#0c0a14"); k.beginPath(); pts.forEach(([x, y], i) => (i ? k.lineTo(x, y) : k.moveTo(x, y))); k.closePath(); k.fill();
  k.strokeStyle = pc(p, "#6a4422", "#060610"); k.lineWidth = 6; k.beginPath(); k.moveTo(420, 1206); k.lineTo(660, 1206); k.lineTo(684, 1280); k.lineTo(396, 1280); k.closePath(); k.stroke();
  if (lit(p)) { k.strokeStyle = "rgba(60,36,14,0.35)"; k.lineWidth = 1; k.beginPath(); for (let i = 0; i < 30; i++) { const q = i / 30; k.moveTo(lerp(408, 672, q), 1196); k.lineTo(lerp(380, 700, q), 1290); } k.stroke(); }
  k.strokeStyle = pc(p, "#b48a50", "#100e18"); k.lineWidth = 1.4; k.beginPath(); for (let i = 0; i < 40; i++) { const x = lerp(382, 698, i / 40); k.moveTo(x, 1290); k.lineTo(x + 2, 1300); } k.stroke();
}
export const HOOK_CAM0: Cam = { z: 1.08, cx: 540, cy: 940, rot: 0 };
export const HOOK_AMB = 0.12;
/** THE LOOP FRAME. Draws the inside of the front door at night (Alor Setar terrace house): timber door with frosted glass, the outer steel
 *  grille seen through it, porch light leaking under the door, key in the lock, slippers on the mat, calendar, shoe rack, side window.
 *  Knocks (KNOCKS) shake the door, rattle the grille / louvres, drop dust from the frame. u = unused (kept for the loop API). */
export function drawFrontDoor(c: C2, p: Pal, L: (d: number) => void, t: number, u = 0) {
  void u;
  const sh = knockShake(t), hit = knockHit(t), cr = cricketsOn(t), fl = 0.94 + 0.04 * Math.sin(t * 2.1) + 0.02 * Math.sin(t * 7.3) - 0.12 * Math.min(1, hit) * (0.5 + 0.5 * Math.sin(t * 40));
  L(1); cached(c, p, "h13a_room", -250, -100, 1580, FLY + 100, 0.7, (k) => roomBack(k, p));
  // the side window: night, the street light, a palm, the outside grille (rattles), louvres, curtain
  { const { x, y, w, h } = WIN, rd = 2.2 * sh;
    const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, pc(p, "#6a7a90", "#0a1428")); g.addColorStop(1, pc(p, "#3a4256", "#060a18")); c.fillStyle = g; c.fillRect(x, y, w, h);
    glowDot(c, x + w * 0.8, y + h * 0.18, 140, lit(p) ? 0.7 : 0.4, "230,236,255"); glowDot(c, x + w * 0.8, y + h * 0.18, 18, 0.9, "250,250,255");
    coconut(c, p, x + w * 0.25, y + h + 80, 330, 0.12, 5, 1 + gust(t), pc(p, "#2a3040", "#03060e"));
    c.fillStyle = pc(p, "#2a2a34", "#03050c"); c.fillRect(x, y + h * 0.78, w, h * 0.22); // neighbour's wall beyond
    // nako louvres (8 glass slats): rattle on each knock
    for (let i = 0; i < 9; i++) { const ly = y + 14 + i * (h - 28) / 8, a = 0.012 * Math.sin(i * 1.7 + t * 50) * Math.min(1, hit) * 1.4;
      c.save(); c.translate(x + w / 2, ly); c.rotate(a); c.fillStyle = lit(p) ? "rgba(230,240,250,0.18)" : "rgba(100,130,180,0.12)"; c.fillRect(-w / 2 + 6, -3, w - 12, 18);
      c.strokeStyle = lit(p) ? "rgba(250,252,255,0.55)" : "rgba(120,150,200,0.35)"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-w / 2 + 6, -3); c.lineTo(w / 2 - 6, -3); c.stroke(); c.restore(); }
    c.strokeStyle = pc(p, "#8a8a90", "#1a1e2c"); c.lineWidth = 4; c.beginPath(); for (const sx of [x + 8, x + w - 8]) { c.moveTo(sx, y); c.lineTo(sx, y + h); } c.stroke(); // louvre carriers
    // inside window grille (wrought iron, painted black), moth on the glass outside
    moth(c, x + w * 0.62 + 6 * Math.sin(t * 0.7), y + h * 0.42 + 4 * Math.sin(t * 1.1), 7, t * 0.15, pc(p, "#5a4a3a", "#0a0c16"));
    c.save(); c.translate(rd, 0); grille(c, x, y, w, h, pc(p, "#141010", "#020306"), 4.5, 24); c.restore();
  }
  cached(c, p, "h13a_win", WIN.x - 70, WIN.y - 50, WIN.w + 140, WIN.h + 110, 1.2, (k) => windowFrame(k, p));
  // curtain (left half gathered, slow breathing folds from the fan) + its tie-back
  { const { x, y, h } = WIN, cx0 = x - 40, sw = 3 * Math.sin(t * 0.8) + 2 * Math.sin(t * 1.9 + 1);
    c.fillStyle = pc(p, "#8a5a6a", "#140e1c"); c.beginPath(); c.moveTo(cx0, y - 40); c.lineTo(cx0 + 90, y - 40); c.quadraticCurveTo(cx0 + 50 + sw, y + h * 0.4, cx0 + 60, y + h * 0.55); c.quadraticCurveTo(cx0 + 80 + sw, y + h * 0.8, cx0 + 100 + sw, y + h + 30); c.lineTo(cx0 - 10, y + h + 30); c.closePath(); c.fill();
    if (lit(p)) { c.strokeStyle = "rgba(50,20,30,0.45)"; c.lineWidth = 2; c.beginPath(); for (let i = 1; i < 5; i++) { c.moveTo(cx0 + i * 18, y - 38); c.quadraticCurveTo(cx0 + i * 10 + sw * 0.5, y + h * 0.45, cx0 + 50 + i * 4, y + h * 0.56); c.quadraticCurveTo(cx0 + i * 18 + sw, y + h * 0.8, cx0 + i * 22 + sw, y + h + 28); } c.stroke(); }
    c.fillStyle = pc(p, "#d8b860", "#2a2830"); c.fillRect(cx0 + 40, y + h * 0.52, 34, 8); }
  calendar(c, p, 112, 600, knockSwing(t, 0.9, 0.8) * 1.2 + 0.4 * Math.sin(t * 0.6));
  // light leaking under the door (porch light): a thin hot sliver + its fan across the floor (both passes: it is a light source)
  L(1); cached(c, p, "h13a_floor", -250, FLY, 1580, 900, 0.6, (k) => floorTiles(k, p));
  { const a = fl * (lit(p) ? 0.55 : 0.32); c.save(); c.globalCompositeOperation = "lighter";
    const g = c.createLinearGradient(0, FLY, 0, FLY + 420); g.addColorStop(0, `rgba(255,206,140,${a})`); g.addColorStop(1, "rgba(255,206,140,0)"); c.fillStyle = g;
    c.beginPath(); c.moveTo(DX0 + 4, FLY); c.lineTo(DX1 - 4, FLY); c.lineTo(DX1 + 160, FLY + 420); c.lineTo(DX0 - 160, FLY + 420); c.closePath(); c.fill(); c.restore(); }
  cached(c, p, "h13a_mat", 370, 1190, 340, 120, 1.2, (k) => doorMat(k, p));
  // the door leaf (moves on each knock) + live glass behind it + hardware
  { const dx = 2.6 * sh, dy = 0.6 * sh, gx0 = 436, gx1 = 644, gy0 = 470, gy1 = 640;
    c.save(); c.translate(dx, dy);
    outsideGlass(c, p, gx0, gy0, gx1 - gx0, gy1 - gy0, t, 4.5 * knockShake(t - 0.012), fl, 26);
    frosted(c, p, gx0, gy0, gx1 - gx0, gy1 - gy0, 0.42);
    cached(c, p, "h13a_door", DX0 - 4, DY0 - 4, DX1 - DX0 + 8, FLY - DY0 + 8, 1.3, (k) => doorLeaf(k, p));
    // peephole: a pin of porch light
    glowDot(c, 540, 664, 12, (lit(p) ? 0.9 : 0.55) * fl, "255,220,160");
    // lever handle (jiggles), deadbolt thumb-turn + KEY in the lock with a keychain swinging after the knocks
    const hv = 0.05 * sh + 0.01 * Math.sin(t * 0.9);
    c.save(); c.translate(663, 812); c.rotate(hv); c.fillStyle = pc(p, "#d8c49a", "#34343e"); c.beginPath(); c.roundRect(-74, -8, 84, 16, 7); c.fill(); c.beginPath(); c.arc(0, 0, 13, 0, TAU); c.fill(); if (lit(p)) { c.strokeStyle = p.ink; c.lineWidth = 1.3; c.beginPath(); c.roundRect(-74, -8, 84, 16, 7); c.stroke(); c.fillStyle = "rgba(255,255,240,0.6)"; c.fillRect(-66, -5, 60, 3); } c.restore();
    c.fillStyle = pc(p, "#d8c49a", "#34343e"); c.beginPath(); c.arc(663, 772, 14, 0, TAU); c.fill(); if (lit(p)) { c.strokeStyle = p.ink; c.lineWidth = 1.2; c.stroke(); }
    c.fillStyle = pc(p, "#c0c4c8", "#3a3e4a"); c.fillRect(659, 760, 8, 24); c.beginPath(); c.roundRect(653, 742, 20, 22, 6); c.fill(); c.fillStyle = pc(p, "#2a2a30", "#05060c"); c.beginPath(); c.arc(663, 750, 3.5, 0, TAU); c.fill(); // key bow
    const ksw = 0.08 * Math.sin(t * 2.4) + 0.35 * knockSwing(t, 0.7, 0.9), ring: P2 = [663, 748];
    c.strokeStyle = pc(p, "#b8bcc0", "#3a3e4a"); c.lineWidth = 2; c.beginPath(); c.arc(ring[0], ring[1] + 10, 9, 0, TAU); c.stroke();
    c.save(); c.translate(ring[0], ring[1] + 18); c.rotate(ksw);
    c.fillStyle = pc(p, "#c8ccd0", "#3a3e4a"); c.fillRect(-3, 0, 6, 36); c.fillRect(-3, 30, 11, 4); c.fillRect(-3, 22, 8, 3); // second key
    c.rotate(-0.35); c.fillStyle = pc(p, "#c88a30", "#3a2e24"); c.fillRect(-2, 2, 4, 30); c.fillRect(-2, 26, 9, 3);
    c.rotate(0.7); c.fillStyle = pc(p, "#c42a20", "#2a1424"); c.beginPath(); c.roundRect(-9, 8, 18, 26, 4); c.fill(); c.fillStyle = pc(p, "#f0e8d0", "#3a4060"); c.beginPath(); c.arc(0, 26, 4, 0, TAU); c.fill(); // tag
    c.restore();
    // safety chain: slider plate on the door, chain drooping to the frame (sways after a knock)
    c.fillStyle = pc(p, "#c8b488", "#2c2c38"); c.fillRect(612, 690, 46, 12);
    c.restore();
    const cs = 6 * knockSwing(t, 0.8, 0.7) + 1.5 * Math.sin(t * 0.9), a0: P2 = [646 + dx, 696 + dy], a1: P2 = [722, 690];
    c.strokeStyle = pc(p, "#b8bcc0", "#3a3e4a"); c.lineWidth = 2.2;
    for (let i = 0; i < 12; i++) { const q = i / 11, x = lerp(a0[0], a1[0], q), y = lerp(a0[1], a1[1], q) + Math.sin(q * Math.PI) * (26 + cs); c.beginPath(); c.ellipse(x, y, 3.6, 2.2, (i % 2) * 1.4, 0, TAU); c.stroke(); }
    c.fillStyle = pc(p, "#c8b488", "#2c2c38"); c.fillRect(716, 682, 14, 18);
    // the hot sliver under the door (flickers when the door moves) + porch light around the frame edges
    { const a = fl * (0.9 - 0.25 * Math.abs(sh)); c.save(); c.globalCompositeOperation = "lighter"; const gg = c.createLinearGradient(0, FLY - 6, 0, FLY + 10);
      gg.addColorStop(0, "rgba(255,214,150,0)"); gg.addColorStop(0.5, `rgba(255,224,170,${a * (lit(p) ? 1 : 0.8)})`); gg.addColorStop(1, "rgba(255,214,150,0)"); c.fillStyle = gg; c.fillRect(DX0 + 2, FLY - 6, DX1 - DX0 - 4, 16);
      c.fillStyle = `rgba(255,210,150,${0.18 * a})`; c.fillRect(DX1 - 1 + dx, DY0 + 20, 3, FLY - DY0 - 40); c.restore(); }
  }
  // dust shaken off the top of the frame on each knock (falls, drifts, fades; lit by the glass glow)
  for (const k of KNOCKS) { const d = t - k; if (d < 0 || d > 2.2) continue;
    for (let i = 0; i < 16; i++) { const x0 = DX0 - 20 + hash(k * 7 + i * 1.3) * (DX1 - DX0 + 40), v = 140 + 160 * hash(i * 2.1 + k), y = DY0 - 30 + v * d + 70 * d * d, x = x0 + 14 * Math.sin(d * 2 + i) * d, a = (1 - d / 2.2) * (0.5 + 0.5 * hash(i * 5 + k));
      c.fillStyle = lit(p) ? `rgba(250,236,210,${0.8 * a})` : `rgba(150,140,130,${0.45 * a})`; c.beginPath(); c.arc(x, y, 1.2 + 1.6 * hash(i * 3 + k), 0, TAU); c.fill(); } }
  // shoe rack, umbrella, bag (static) + slippers on the mat
  cached(c, p, "h13a_rack", 60, 600, 760, FLY - 600 + 30, 0.9, (k) => shoeRack(k, p));
  L(1.05);
  for (const [x, y, a, sd, col] of [[470, 1238, -0.12, 1, 0], [512, 1246, 0.06, 2, 0], [590, 1232, 0.1, 3, 1], [628, 1244, -0.05, 4, 1]] as [number, number, number, number, number][]) {
    c.fillStyle = shade(p, 0.35); c.beginPath(); c.ellipse(x + 3, y + 3, 40, 7, a, 0, TAU); c.fill();
    selipar(c, p, x, y, 78, col ? pc(p, "#3a5a8a", "#0e1428") : pc(p, "#c45a78", "#2c1a30"), { t, ang: a, swing: 0, wet: 0, seed: sd }); }
  // mosquito coil on a saucer by the rack: ember + smoke curling up the wall (moving from frame 0)
  { const mx = 250, my = 1250; c.fillStyle = pc(p, "#c8c0b0", "#141a28"); c.beginPath(); c.ellipse(mx, my, 34, 9, 0, 0, TAU); c.fill(); c.strokeStyle = pc(p, "#3a5a3a", "#0a1018"); c.lineWidth = 3; c.beginPath(); for (let a = 0; a < 14; a += 0.3) { const r = 3 + a * 1.6; c.lineTo(mx + Math.cos(a) * r, my - 4 + Math.sin(a) * r * 0.25); } c.stroke();
    const ex = mx + 25, ey = my - 3; glowDot(c, ex, ey, 10, 0.8 + 0.2 * Math.sin(t * 3), "255,120,60");
    for (let i = 0; i < 26; i++) { const q = ((t * 0.09 + i / 26) % 1), y = ey - q * 380, x = ex + Math.sin(q * 7 + t * 0.6) * 18 * q + 10 * Math.sin(q * 15 + i) * q * q;
      c.fillStyle = lit(p) ? `rgba(240,236,228,${0.22 * (1 - q)})` : `rgba(90,100,130,${0.16 * (1 - q)})`; c.beginPath(); c.arc(x, y, 3 + 14 * q, 0, TAU); c.fill(); } }
  // cicak (gecko) on the door frame: creeps up slowly, freezes after the knocks
  { const fz = Math.min(1, knockHit(t) * 2), gy = 1060 - ((t * 6) % 120) * (1 - 0.8 * fz), gx = 742, wig = Math.sin(t * 5) * (1 - fz) * 0.3;
    c.save(); c.translate(gx, gy); c.fillStyle = pc(p, "#b8a882", "#141a28"); c.beginPath(); c.ellipse(0, 0, 4, 11, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(0, -14, 3.5, 5, 0, 0, TAU); c.fill();
    c.strokeStyle = c.fillStyle as string; c.lineWidth = 2; c.beginPath(); c.moveTo(0, 10); c.quadraticCurveTo(5 * wig + 3, 22, -2, 32); for (const [sx, sy] of [[-1, -6], [1, -6], [-1, 6], [1, 6]]) { c.moveTo(0, sy); c.lineTo(sx * 9, sy + (sy < 0 ? -5 : 5) + wig * 4 * sx); } c.stroke(); c.restore(); }
  // night outside: crickets audible → a firefly pulse on the window, dust motes in the glass glow
  if (cr > 0.05) for (let i = 0; i < 2; i++) glowDot(c, WIN.x + 60 + i * 90 + 14 * Math.sin(t * 0.6 + i), WIN.y + 300 + 20 * Math.sin(t * 0.4 + i * 2), 6, 0.4 * cr * pos(Math.sin(t * 1.3 + i * 2)), "214,255,160");
  for (let i = 0; i < 18; i++) { const q = ((t * 0.03 + hash(i * 3.3)) % 1), x = 440 + hash(i * 1.7) * 200 + 20 * Math.sin(t * 0.3 + i), y = 660 + q * 520; c.fillStyle = lit(p) ? `rgba(255,240,210,${0.45 * Math.sin(q * Math.PI)})` : `rgba(140,140,150,${0.25 * Math.sin(q * Math.PI)})`; c.beginPath(); c.arc(x, y, 1.3, 0, TAU); c.fill(); }
  // foreground: a sofa arm (left bottom corner) and the edge of a cabinet (right), soft
  fg(c, p, L, () => { c.beginPath(); c.ellipse(-60, 1820, 260, 190, 0.2, 0, TAU); c.fill(); c.fillRect(1050, 1420, 120, 600); }, 8);
}
export function hookLights(t: number, wide = 0): Light[] {
  const hit = knockHit(t), fl = 0.94 + 0.04 * Math.sin(t * 2.1) + 0.02 * Math.sin(t * 7.3) - 0.12 * Math.min(1, hit) * (0.5 + 0.5 * Math.sin(t * 40));
  const tv = 0.8 + 0.12 * Math.sin(t * 1.7) + 0.08 * Math.sin(t * 4.3 + 1);
  return [
    { k: "cone", ox: 540, oy: FLY, tx: 540, ty: FLY + 330, w: 330, r: 320 + 80 * wide, i: 0.6 * fl, col: WARM },
    { k: "spot", x: 540, y: 1185, r: 230, i: 0.55 * fl, col: WARM },
    { k: "spot", x: 540, y: 560, r: 280 + 100 * wide, i: 0.5 * fl, col: WARM },
    { k: "spot", x: 900, y: 700, r: 300, i: 0.36, col: MOON },
    { k: "spot", x: -20, y: 900, r: 620, i: 0.26 * tv, col: PHONE },
    { k: "spot", x: 540, y: 900, r: 700, i: 0.12, col: MOON },
  ];
}

// ================================================================== THE PORCH (CCTV view + real view): car porch, grille door, gate, street
// world px at z = 1 (a full 1080x1920 frame); a CCTV feed shows the crop y 560..1424. VP (600, 520); floor y(d) = 520 + 1800/d (gate at d 5 → 880).
const CROP = { x: 0, y: 560, w: 1080, h: 864 };
const PVX = 600, PVY = 520, GATE_Y = 880, GATE_TOP = 644, GATE_X0 = 431;
const fb = (x: number) => 1800 - 2.133 * x, ftp = (x: number) => 120 + 0.667 * x; // façade bottom / top lines (left plane)
const fy = (x: number, q: number) => fb(x) - q * (fb(x) - ftp(x)); // height fraction q on the façade at x
function quad(k: C2, pts: P2[]) { k.beginPath(); pts.forEach(([x, y], i) => (i ? k.lineTo(x, y) : k.moveTo(x, y))); k.closePath(); }
const DOORQ = { x0: 40, x1: 200 }, PWIN = { x0: 236, x1: 380 };
function porchStatic(k: C2, T: Tone, ink: string | null) {
  // sky + opposite terrace row + street light pole
  const g = k.createLinearGradient(0, 0, 0, 700); g.addColorStop(0, T("#3a4660", "#050a18")); g.addColorStop(1, T("#6a7088", "#121a30")); k.fillStyle = g; k.fillRect(-50, -50, 1180, 760);
  k.fillStyle = T("#8a8478", "#0e1426"); k.fillRect(300, 400, 820, 300); // opposite row wall
  k.fillStyle = T("#7a3a2a", "#140e1a"); quad(k, [[280, 410], [1120, 410], [1120, 360], [330, 330]]); k.fill(); // roof
  for (let i = 0; i < 4; i++) { const x = 340 + i * 200; k.fillStyle = T("#2a2c34", "#04060c"); k.fillRect(x, 470, 90, 70); k.fillRect(x + 110, 450, 50, 150); grille_(k, x, 470, 90, 70, T("#5a5a60", "#0a0c16"), 2, 12); }
  k.fillStyle = T("#6a6a60", "#0c1222"); k.fillRect(300, 600, 820, 90); // their car porches
  k.fillStyle = T("#a8a090", "#141a2c"); k.fillRect(300, 640, 820, 12); // fence top
  // road + drain + verge
  k.fillStyle = T("#4a4a4c", "#080a14"); k.fillRect(-50, 690, 1180, 190);
  k.strokeStyle = T("#d8d4c8", "#2a3048"); k.lineWidth = 4; k.setLineDash([40, 30]); k.beginPath(); k.moveTo(-50, 780); k.lineTo(1130, 780); k.stroke(); k.setLineDash([]);
  k.fillStyle = T("#3a3a3a", "#05070e"); k.fillRect(-50, 862, 1180, 18);
  // a Myvi parked across the road (behind the gate bars)
  { const x = 620, y = 820; k.fillStyle = T("#c8c8c8", "#1a2030"); quad(k, [[x, y], [x + 300, y], [x + 300, y - 50], [x + 250, y - 54], [x + 205, y - 100], [x + 90, y - 100], [x + 40, y - 56], [x, y - 50]]); k.fill();
    k.fillStyle = T("#3a4048", "#06080e"); quad(k, [[x + 60, y - 58], [x + 98, y - 94], [x + 150, y - 94], [x + 150, y - 58]]); k.fill(); quad(k, [[x + 158, y - 58], [x + 158, y - 94], [x + 200, y - 94], [x + 236, y - 58]]); k.fill();
    k.fillStyle = T("#1a1a1a", "#020306"); for (const wx of [x + 64, x + 238]) { k.beginPath(); k.arc(wx, y, 24, 0, TAU); k.fill(); } }
  // street light pole (lamp head above the CCTV crop)
  k.strokeStyle = T("#8a8a88", "#141a2a"); k.lineWidth = 9; k.beginPath(); k.moveTo(860, 700); k.lineTo(860, 250); k.quadraticCurveTo(860, 210, 800, 205); k.stroke(); k.fillStyle = T("#a0a0a0", "#1a2030"); k.fillRect(770, 198, 50, 14);
  // porch floor (tiles to the VP)
  k.fillStyle = T("#b0a898", "#0c1020"); quad(k, [[GATE_X0, GATE_Y], [1130, GATE_Y], [1130, 1980], [-50, 1980], [-50, fb(-50)]]); k.fill();
  k.strokeStyle = T("#7a7468", "#05070e"); k.lineWidth = 1.6; k.beginPath();
  for (let d = 5; d > 1.2; d -= 0.6) { const y = PVY + 1800 / d; k.moveTo(Math.max(-50, (1800 - y) / 2.133), y); k.lineTo(1130, y); }
  for (let X = -1.8; X <= 4.2; X += 0.6) { const xa = PVX + (GATE_X0 - PVX) * 0 + X * 157 + (PVX - 600), xb = PVX + (xa - PVX) * 4; k.moveTo(xa, GATE_Y); k.lineTo(xb, PVY + 1800 / 1.25); }
  k.stroke();
  for (let i = 0; i < 30; i++) { k.fillStyle = T("#c8c0b0", "#121828"); k.globalAlpha = 0.35; k.beginPath(); k.ellipse(300 + hash(i * 2.3) * 800, 920 + hash(i * 1.7) * 900, 30 + 40 * hash(i), 4 + 4 * hash(i), 0, 0, TAU); k.fill(); } k.globalAlpha = 1;
  k.fillStyle = T("#6a6460", "#080a14"); k.globalAlpha = 0.4; k.beginPath(); k.ellipse(780, 1250, 70, 18, 0, 0, TAU); k.fill(); k.globalAlpha = 1; // oil stain where the car usually is
  // façade (left plane): wall, the front door with the grille door, a window, the porch light fixture, shoe rack, doormat
  k.fillStyle = T("#cfc6b0", "#0e1424"); quad(k, [[-50, fb(-50)], [GATE_X0, fb(GATE_X0)], [GATE_X0, ftp(GATE_X0)], [-50, ftp(-50)]]); k.fill();
  k.fillStyle = T("#a8a090", "#0a0f1c"); quad(k, [[-50, fb(-50)], [GATE_X0, fb(GATE_X0)], [GATE_X0, fb(GATE_X0) - 14], [-50, fb(-50) - 30]]); k.fill(); // skirting
  // the wooden door (closed) + the steel grille door in front of it
  const d0 = DOORQ.x0, d1 = DOORQ.x1;
  k.fillStyle = T("#8a5a34", "#100c16"); quad(k, [[d0, fb(d0)], [d1, fb(d1)], [d1, fy(d1, 0.7)], [d0, fy(d0, 0.7)]]); k.fill();
  k.strokeStyle = T("#5a3a1e", "#05060c"); k.lineWidth = 3; quad(k, [[d0 + 22, fy(d0 + 22, 0.08)], [d1 - 18, fy(d1 - 18, 0.08)], [d1 - 18, fy(d1 - 18, 0.62)], [d0 + 22, fy(d0 + 22, 0.62)]]); k.stroke();
  k.strokeStyle = T("#2a2a2c", "#020306"); k.lineWidth = 6; k.beginPath(); for (let i = 0; i <= 8; i++) { const x = lerp(d0, d1, i / 8); k.moveTo(x, fb(x)); k.lineTo(x, fy(x, 0.7)); } for (const q of [0, 0.25, 0.3, 0.7]) { k.moveTo(d0, fy(d0, q)); k.lineTo(d1, fy(d1, q)); } k.stroke();
  k.fillStyle = T("#3a3a3c", "#05060c"); k.fillRect(d1 - 26, fy(d1 - 26, 0.42) - 10, 22, 34); // padlock box
  // façade window with grille
  const w0 = PWIN.x0, w1 = PWIN.x1; k.fillStyle = T("#3a3e48", "#04060c"); quad(k, [[w0, fy(w0, 0.32)], [w1, fy(w1, 0.32)], [w1, fy(w1, 0.68)], [w0, fy(w0, 0.68)]]); k.fill();
  k.strokeStyle = T("#2a2a2c", "#020306"); k.lineWidth = 4; k.beginPath(); for (let i = 0; i <= 6; i++) { const x = lerp(w0, w1, i / 6); k.moveTo(x, fy(x, 0.32)); k.lineTo(x, fy(x, 0.68)); } k.moveTo(w0, fy(w0, 0.5)); k.lineTo(w1, fy(w1, 0.5)); k.stroke();
  // shoe rack against the façade under the window + doormat in front of the door + slippers (nobody's)
  k.fillStyle = T("#5a5450", "#080a14"); quad(k, [[226, fb(226)], [360, fb(360)], [360, fy(360, 0.2)], [226, fy(226, 0.2)]]); k.fill();
  k.fillStyle = T("#2a2a2c", "#04060c"); for (let i = 0; i < 5; i++) { const x = 236 + i * 24; k.beginPath(); k.ellipse(x, fy(x, 0.12), 9, 5, 0, 0, TAU); k.fill(); }
  k.fillStyle = T("#8a6a3a", "#0c0a14"); quad(k, [[40, 1740], [250, 1300], [380, 1330], [230, 1800]]); k.fill();
  for (const [x, y, a] of [[300, 1420, 0.3], [330, 1440, 0.2], [270, 1520, -0.1], [300, 1530, 0.0]] as [number, number, number][]) { k.save(); k.translate(x, y); k.rotate(a); k.fillStyle = T(x < 290 ? "#3a5a8a" : "#c45a78", "#141830"); k.beginPath(); k.ellipse(0, 0, 13, 32, 0, 0, TAU); k.fill(); k.restore(); }
  // gate: frame + vertical bars + spikes + the main leaves (the small swing gate is live)
  k.strokeStyle = T("#3a3a3e", "#04060c"); k.lineWidth = 9; k.beginPath(); k.moveTo(GATE_X0, GATE_Y); k.lineTo(1130, GATE_Y); k.moveTo(GATE_X0, GATE_TOP); k.lineTo(1130, GATE_TOP); k.moveTo(GATE_X0, GATE_TOP + 40); k.lineTo(1130, GATE_TOP + 40); k.stroke();
  k.lineWidth = 5; k.beginPath(); for (let x = 640; x < 1130; x += 20) { k.moveTo(x, GATE_Y); k.lineTo(x, GATE_TOP - 14); } k.stroke();
  k.fillStyle = T("#3a3a3e", "#04060c"); for (let x = 640; x < 1130; x += 20) { quad(k, [[x - 5, GATE_TOP - 12], [x + 5, GATE_TOP - 12], [x, GATE_TOP - 26]]); k.fill(); }
  k.fillRect(GATE_X0 - 10, GATE_TOP - 40, 22, GATE_Y - GATE_TOP + 40); k.fillRect(620, GATE_TOP - 40, 22, GATE_Y - GATE_TOP + 40); // pillars
  k.fillStyle = T("#c8c0b0", "#141a2c"); k.fillRect(GATE_X0 - 14, GATE_TOP - 52, 30, 14); k.fillRect(616, GATE_TOP - 52, 30, 14);
  k.fillStyle = T("#b84a2a", "#1a1020"); k.fillRect(980, GATE_TOP + 70, 50, 40); k.fillStyle = T("#2a2a2c", "#04060c"); k.fillRect(990, GATE_TOP + 80, 30, 6); // mailbox
  // pot plants along the gate + a water tap + a hose coil
  potPlant(k, 470, GATE_Y + 4, 70, 3, T("#a4583a", "#140e1a"), [T("#5e7040", "#0a1424"), T("#86965a", "#0e1a2c")]);
  potPlant(k, 560, GATE_Y + 8, 56, 9, T("#c87a4a", "#160f1c"), [T("#46582c", "#08111f"), T("#86965a", "#0e1a2c")]);
  potPlant(k, 1050, GATE_Y + 30, 90, 13, T("#6a6a70", "#10141e"), [T("#5e7040", "#0a1424"), T("#46582c", "#08111f")]);
  k.strokeStyle = T("#3a7a4a", "#0a1420"); k.lineWidth = 6; for (let i = 0; i < 4; i++) { k.beginPath(); k.ellipse(400, 1010, 50 - i * 6, 16 - i * 2, 0, 0, TAU); k.stroke(); }
  // the motorbike parked on the right (side view)
  { const x = 860, y = 1120, s = 300; k.fillStyle = T("#2a2a30", "#04060c"); k.strokeStyle = k.fillStyle as string; k.lineWidth = s * 0.05;
    for (const wx of [-0.55, 0.55]) { k.beginPath(); k.arc(x + wx * s, y - s * 0.28, s * 0.25, 0, TAU); k.stroke(); k.beginPath(); k.arc(x + wx * s, y - s * 0.28, s * 0.05, 0, TAU); k.fill(); }
    k.fillStyle = T("#8a2a2a", "#140e1a"); quad(k, [[x - s * 0.5, y - s * 0.5], [x - s * 0.1, y - s * 0.72], [x + s * 0.2, y - s * 0.45], [x + s * 0.45, y - s * 0.75], [x + s * 0.55, y - s * 0.7], [x + s * 0.4, y - s * 0.3], [x - s * 0.3, y - s * 0.3]]); k.fill();
    k.fillStyle = T("#1a1a1a", "#020308"); k.beginPath(); k.ellipse(x - s * 0.25, y - s * 0.62, s * 0.3, s * 0.07, -0.05, 0, TAU); k.fill();
    k.strokeStyle = T("#2a2a30", "#04060c"); k.lineWidth = s * 0.035; k.beginPath(); k.moveTo(x + s * 0.45, y - s * 0.75); k.lineTo(x + s * 0.35, y - s * 0.92); k.lineTo(x + s * 0.2, y - s * 0.92); k.stroke();
    k.fillStyle = T("#2a2a30", "#04060c"); k.globalAlpha = 0.5; k.beginPath(); k.ellipse(x, y + 4, s * 0.85, s * 0.06, 0, 0, TAU); k.fill(); k.globalAlpha = 1; }
  // porch ceiling (top) with the porch lamp fixture on the façade
  k.fillStyle = T("#9a9488", "#0a0e1a"); quad(k, [[-50, -50], [1130, -50], [1130, 120], [GATE_X0, ftp(GATE_X0)], [-50, ftp(-50)]]); k.fill();
  k.fillStyle = T("#e8e4d8", "#2a3048"); quad(k, [[150, fy(150, 0.82)], [190, fy(190, 0.82)], [190, fy(190, 0.9)], [150, fy(150, 0.9)]]); k.fill();
  if (ink) { k.strokeStyle = ink; k.lineWidth = 1.6; k.beginPath(); k.moveTo(-50, fb(-50)); k.lineTo(GATE_X0, fb(GATE_X0)); k.moveTo(GATE_X0, fb(GATE_X0)); k.lineTo(GATE_X0, ftp(GATE_X0)); k.moveTo(GATE_X0, ftp(GATE_X0)); k.lineTo(-50, ftp(-50)); k.stroke(); }
}
function grille_(k: C2, x: number, y: number, w: number, h: number, col: string, lw: number, step: number) { grille(k, x, y, w, h, col, lw, step); }
/** live porch details (both looks): moths at the lamp, the small swing gate (ang), a plant stirring, leaves crossing the floor, the grille door rattle */
function porchLive(c: C2, T: Tone, t: number, gateAng: number, rattle: number, light: boolean) {
  const lx = 170, ly = fy(170, 0.86);
  if (light) moths(c, lx, ly + 10, 50, 6, t, 7, T("#5a4a3a", "#2a3048"), 3);
  // small pedestrian gate at the left of the gate run (hinge at x 431): drawn compressed by cos(ang)
  { const w = 190 * Math.cos(gateAng), hx = GATE_X0 + 12, sk = 18 * Math.sin(gateAng); c.strokeStyle = T("#3a3a3e", "#04060c"); c.lineWidth = 7; c.beginPath();
    c.moveTo(hx, GATE_Y - 4); c.lineTo(hx + w, GATE_Y - 4 + sk); c.moveTo(hx, GATE_TOP + 6); c.lineTo(hx + w, GATE_TOP + 6 + sk * 0.8); c.moveTo(hx + w, GATE_TOP + 6 + sk * 0.8); c.lineTo(hx + w, GATE_Y - 4 + sk); c.stroke();
    c.lineWidth = 4.5; c.beginPath(); for (let i = 1; i < 9; i++) { const q = i / 9, x = hx + w * q, s2 = sk * q; c.moveTo(x, GATE_Y - 4 + s2); c.lineTo(x, GATE_TOP + 6 + s2 * 0.8); } c.stroke(); }
  // bougainvillea on the right pot stirring + 3 dry leaves sliding across the porch floor
  for (let i = 0; i < 3; i++) { const q = ((t * 0.05 + i * 0.33) % 1); c.save(); c.translate(lerp(980, 300, q), 1000 + i * 140 + 30 * Math.sin(q * 6 + i)); c.rotate(q * 6 + i); leaf(c, 0, 0, 22, 0, 0.32, T("#b07a3a", "#141a2c")); c.restore(); }
  // grille door on the façade: rattles (shifted copy of its bars) on knocks
  if (Math.abs(rattle) > 0.02) { const d0 = DOORQ.x0, d1 = DOORQ.x1, dx = 3 * rattle; c.strokeStyle = T("#2a2a2c", "#020306"); c.lineWidth = 6; c.beginPath(); for (let i = 0; i <= 8; i++) { const x = lerp(d0, d1, i / 8); c.moveTo(x + dx, fb(x)); c.lineTo(x + dx, fy(x, 0.7)); } c.stroke(); }
}
const grey = (hex: string) => { const n = parseInt(hex.slice(1), 16), r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255, l = 0.3 * r + 0.59 * g + 0.11 * b, v = Math.round(clamp((l * 1.02 + 14) / 255) * 255); return `rgb(${v},${v},${v})`; };
const TG: Tone = (l) => grey(l);
/** the CCTV feed (night-vision grey) inside a screen rect, porch crop y 560..1424, digital zoom z about (zx, zy) in porch coords.
 *  Scanlines, IR vignette, a slow roll band, CAM label, REC dot, timestamp 12:27:ss AM (crisp). Draw in the DARK pass only. */
function cctvFeed(c: C2, rx: number, ry: number, rw: number, rh: number, t: number, o: { z?: number; zx?: number; zy?: number; gate?: number; rattle?: number; sec0?: number; ui?: number }) {
  const z = o.z ?? 1, zx = o.zx ?? 540, zy = o.zy ?? 992, sc = Math.max(rw / CROP.w, rh / CROP.h) * z;
  c.save(); c.beginPath(); c.rect(rx, ry, rw, rh); c.clip();
  c.fillStyle = "#101010"; c.fillRect(rx, ry, rw, rh);
  c.save(); c.translate(rx + rw / 2, ry + rh / 2); c.scale(sc, sc); c.translate(-zx, -zy);
  c.drawImage(cv("h13a_porch_cctv", -50, -50, 1180, 2030, 0.75, (k) => porchStatic(k, TG, null)), -50, -50, 1180, 2030);
  porchLive(c, TG, t, o.gate ?? 0.02 * Math.sin(t * 0.7), o.rattle ?? 0, true);
  // the porch lamp blows out the IR sensor: a white bloom top-left; street light bloom
  glowDot(c, 170, fy(170, 0.86), 260, 0.55, "255,255,255"); glowDot(c, 795, 215, 220, 0.4, "255,255,255");
  c.restore();
  // IR vignette (bright centre near the camera's own LEDs, dark edges)
  const v = c.createRadialGradient(rx + rw * 0.45, ry + rh * 0.6, rh * 0.15, rx + rw / 2, ry + rh / 2, Math.max(rw, rh) * 0.75); v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(0,0,0,0.72)"); c.fillStyle = v; c.fillRect(rx, ry, rw, rh);
  // slight green-grey cast is avoided: pure grey. scanlines + a slow rolling band
  c.fillStyle = "rgba(0,0,0,0.16)"; const sp = Math.max(2, rh / 220); for (let y = ry; y < ry + rh; y += sp * 2) c.fillRect(rx, y, rw, sp);
  const bq = ((t * 0.18) % 1), by = ry + bq * rh * 1.3 - rh * 0.15; const bg = c.createLinearGradient(0, by - rh * 0.06, 0, by + rh * 0.06); bg.addColorStop(0, "rgba(255,255,255,0)"); bg.addColorStop(0.5, "rgba(255,255,255,0.06)"); bg.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = bg; c.fillRect(rx, by - rh * 0.06, rw, rh * 0.12);
  // grain (deterministic per 1/12 s, very fine and faint: calm)
  const fr = Math.floor(t * 12); c.fillStyle = "rgba(255,255,255,0.05)"; for (let i = 0; i < 160; i++) c.fillRect(rx + hash(fr * 1.3 + i * 7.1) * rw, ry + hash(fr * 2.1 + i * 3.7) * rh, 2, 2);
  // UI text: crisp, outlined
  const ui = o.ui ?? 1, px = Math.max(10, rw * 0.042), sec = Math.floor((o.sec0 ?? 14) + t) % 60;
  const label = (s: string, x: number, y: number, al: CanvasTextAlign) => { c.font = MONO(px, 700); c.textAlign = al; c.textBaseline = "middle"; c.lineWidth = px * 0.22; c.strokeStyle = "rgba(0,0,0,0.85)"; c.strokeText(s, x, y); c.fillStyle = `rgba(245,245,245,${0.95 * ui})`; c.fillText(s, x, y); };
  label("CAM 01", rx + rw * 0.04, ry + rh * 0.07, "left");
  label(`12:27:${String(sec).padStart(2, "0")} AM`, rx + rw * 0.96, ry + rh * 0.07, "right");
  if (Math.sin(t * Math.PI) > 0) { c.fillStyle = `rgba(230,40,40,${0.9 * ui})`; c.beginPath(); c.arc(rx + rw * 0.06, ry + rh * 0.93, px * 0.32, 0, TAU); c.fill(); }
  label("REC", rx + rw * 0.09, ry + rh * 0.93, "left");
  c.restore();
}
function porchLights(t: number): Light[] {
  return [{ k: "spot", x: 170, y: fy(170, 0.86) + 40, r: 820, i: 0.78 * (0.96 + 0.03 * Math.sin(t * 2.3)), col: WARM }, { k: "spot", x: 800, y: 240, r: 620, i: 0.45, col: MOON }, { k: "spot", x: 600, y: 1300, r: 700, i: 0.18, col: WARM }];
}

// ================================================================== 1 HOOK: inside the front door (moving), knocks at pintuHook-0.25 → [cctvHook] CCTV of the empty porch → [sesiapa] hold
const [HA, HB] = SHOT_RANGE("hook"), CCTVH = CUE("cctvHook"), SESIAPA = CUE("sesiapa");
function hookShot(): Shot {
  return {
    name: "hook", a: HA, b: HB, dust: 0.25,
    draw: (c, p, u, t, L) => {
      if (t < CCTVH) { drawFrontDoor(c, p, L, t, 0); return; }
      // CCTV playback (dark pass only; lit pass stays black so the light map cannot change it)
      L(1); c.fillStyle = "#000"; c.fillRect(-100, -100, 1280, 2120); if (lit(p)) return;
      const z = move(t, CCTVH, SESIAPA, 1.0, 1.07) + move(t, SESIAPA, HB, 0, 0.05);
      cctvFeed(c, CROP.x, CROP.y, CROP.w, CROP.h, t, { z, zx: 470, zy: 1000, sec0: 31 - CCTVH });
      // playback UI under the feed: scrub bar + "MAIN DEPAN" (front gate) caption, small and calm
      c.fillStyle = "rgba(255,255,255,0.18)"; c.fillRect(60, 1470, 960, 6); c.fillStyle = "rgba(230,40,40,0.9)"; c.fillRect(60, 1470, 960 * (0.42 + 0.05 * (t - CCTVH)), 6); c.beginPath(); c.arc(60 + 960 * (0.42 + 0.05 * (t - CCTVH)), 1473, 10, 0, TAU); c.fill();
    },
    lights: (u, t) => (t < CCTVH ? hookLights(t, 0) : [{ k: "spot", x: 540, y: 960, r: 900, i: 0.3, col: MOON }]),
    amb: (u, t) => (t < CCTVH ? HOOK_AMB : 0.2),
    cam: (u, t) => { const breath = Math.sin(breathPhase(t)) * 0.004;
      if (t < CCTVH) return { z: move(t, HA, CCTVH, HOOK_CAM0.z, 1.2) + 0.004 * Math.min(1, knockHit(t)) + breath, cx: HOOK_CAM0.cx, cy: move(t, HA, CCTVH, HOOK_CAM0.cy, 905), rot: 0 };
      return { z: 1.04, cx: 540, cy: 960, rot: 0 }; },
  };
}

// ================================================================== 2 PLACE: Langgar / Alor Setar at night: paddy under the moon, the estate, Menara Alor Setar far, a mosque dome
const [PA, PB] = SHOT_RANGE("place");
const HZ = 900; // horizon (top of the far tree line / estate)
function plSky(k: C2, p: Pal) {
  const g = k.createLinearGradient(0, -250, 0, HZ); g.addColorStop(0, pc(p, "#6a7a96", "#030814")); g.addColorStop(0.7, pc(p, "#a8aab8", "#0e1630")); g.addColorStop(1, pc(p, "#d4c8b4", "#1a2240")); k.fillStyle = g; k.fillRect(-250, -250, 1580, HZ + 260);
  for (let i = 0; i < 160; i++) { k.fillStyle = pc(p, `rgba(255,255,250,${0.3 + 0.5 * hash(i)})`, `rgba(200,210,255,${0.3 + 0.5 * hash(i)})`); k.beginPath(); k.arc(-250 + hash(i * 1.7) * 1580, -250 + hash(i * 3.3) * 900, 0.8 + 1.4 * hash(i * 5), 0, TAU); k.fill(); }
  for (let i = 0; i < 8; i++) { k.fillStyle = pc(p, "rgba(230,226,220,0.35)", "rgba(40,52,84,0.4)"); k.beginPath(); k.ellipse(-200 + hash(i * 3.3) * 1400, 250 + i * 70, 200 + 140 * hash(i), 10 + 8 * hash(i), 0, 0, TAU); k.fill(); }
  // city glow of Alor Setar on the horizon (right)
  const cg = k.createRadialGradient(820, HZ, 0, 820, HZ, 520); cg.addColorStop(0, pc(p, "rgba(255,220,170,0.6)", "rgba(120,90,80,0.45)")); cg.addColorStop(1, "rgba(0,0,0,0)"); k.fillStyle = cg; k.fillRect(200, HZ - 520, 1200, 600);
  // Menara Alor Setar (slim shaft, the pod, the mast) + low city blocks
  const mx = 860, col = pc(p, "#3a3a48", "#060a16"); k.fillStyle = col;
  quad(k, [[mx - 9, HZ - 20], [mx + 9, HZ - 20], [mx + 5, HZ - 300], [mx - 5, HZ - 300]]); k.fill();
  k.beginPath(); k.ellipse(mx, HZ - 312, 22, 14, 0, 0, TAU); k.fill(); k.fillRect(mx - 16, HZ - 330, 32, 10); k.beginPath(); k.ellipse(mx, HZ - 334, 14, 6, 0, 0, TAU); k.fill(); k.fillRect(mx - 2, HZ - 400, 4, 66);
  for (let i = 0; i < 18; i++) { const bx = 600 + i * 30 + 10 * hash(i), bh = 20 + 50 * hash(i * 2); k.fillRect(bx, HZ - bh - 10, 24 + 10 * hash(i * 3), bh + 10); }
  // the mosque far left: dome + minaret
  k.beginPath(); k.arc(210, HZ - 60, 34, Math.PI, TAU); k.fill(); k.fillRect(176, HZ - 60, 68, 50); k.fillRect(266, HZ - 150, 10, 140); k.beginPath(); k.moveTo(262, HZ - 150); k.lineTo(271, HZ - 176); k.lineTo(280, HZ - 150); k.fill();
  k.beginPath(); k.arc(150, HZ - 40, 18, Math.PI, TAU); k.fill();
}
function plEstate(k: C2, p: Pal) {
  // far tree line + the estate: 3 rows of terrace roofs (lit windows are live), street lights, water tower, palms
  k.fillStyle = pc(p, "#4a5444", "#060c1a"); k.beginPath(); k.moveTo(-250, HZ + 40); for (let x = -250; x <= 1330; x += 14) k.lineTo(x, HZ - 14 - 16 * hash(x * 0.3) - 10 * Math.sin(x * 0.02)); k.lineTo(1330, HZ + 40); k.fill();
  for (let r = 0; r < 3; r++) { const y = HZ + 14 + r * 26, h = 18 + r * 6, n = 22 - r * 3, w = 1580 / n;
    for (let i = 0; i < n; i++) { const x = -250 + i * w; k.fillStyle = pc(p, r % 2 ? "#8a4a34" : "#7a5040", "#0c0e1c"); quad(k, [[x, y], [x + w - 2, y], [x + w * 0.8, y - h * 0.6], [x + w * 0.2, y - h * 0.6]]); k.fill(); k.fillStyle = pc(p, "#c8bca4", "#10162a"); k.fillRect(x + 2, y, w - 4, h * 0.6); } }
  k.fillStyle = pc(p, "#9a9a94", "#10162a"); k.fillRect(480, HZ - 70, 8, 90); k.fillRect(520, HZ - 70, 8, 90); k.beginPath(); k.ellipse(504, HZ - 80, 46, 22, 0, 0, TAU); k.fill(); // water tower
  for (let i = 0; i < 9; i++) coconut(k, p, -200 + i * 170 + 40 * hash(i), HZ + 20, 120 + 40 * hash(i * 2), (hash(i * 3) - 0.5) * 0.3, 60 + i, 0, pc(p, "#3a4234", "#050a16"));
}
function plPaddy(k: C2, p: Pal) {
  // paddy fields under the moon: flooded plots with bunds (batas), rows of young rice, an irrigation canal, the road to the estate
  const g = k.createLinearGradient(0, HZ + 60, 0, 2000); g.addColorStop(0, pc(p, "#7a8a5a", "#0a1222")); g.addColorStop(1, pc(p, "#5a6a3a", "#060c18")); k.fillStyle = g; k.fillRect(-250, HZ + 60, 1580, 1200);
  // water plots reflecting the sky (perspective bands)
  for (let i = 0; i < 9; i++) { const y0 = HZ + 70 + Math.pow(i / 9, 1.8) * 1000, y1 = HZ + 70 + Math.pow((i + 0.7) / 9, 1.8) * 1000; k.fillStyle = pc(p, "#a4aab4", "#16203a"); k.fillRect(-250, y0, 1580, y1 - y0);
    k.strokeStyle = pc(p, "#5a6a34", "#08101e"); k.lineWidth = 1 + i * 0.5; k.beginPath(); for (let x = -250; x < 1330; x += 10 + i * 4) { k.moveTo(x, y1); k.lineTo(x + 2, y1 - 4 - i * 2); } k.stroke(); }
  // rice rows converging (near plots)
  k.strokeStyle = pc(p, "#6a7a3a", "#0a1424"); k.lineWidth = 2; k.beginPath(); for (let i = -20; i <= 20; i++) { k.moveTo(540 + i * 18, HZ + 200); k.lineTo(540 + i * 180, 2000); } k.stroke();
  // irrigation canal (left diagonal) + the estate road with a street light row (lights live)
  k.fillStyle = pc(p, "#8a94a0", "#121c34"); quad(k, [[-250, 1500], [-250, 1640], [500, HZ + 120], [470, HZ + 120]]); k.fill();
  k.fillStyle = pc(p, "#6a6460", "#0c1020"); quad(k, [[1330, 1300], [1330, 1420], [700, HZ + 90], [680, HZ + 90]]); k.fill();
  k.strokeStyle = pc(p, "#d8d0c0", "#2a3048"); k.lineWidth = 2; k.setLineDash([20, 18]); k.beginPath(); k.moveTo(1330, 1360); k.lineTo(690, HZ + 90); k.stroke(); k.setLineDash([]);
  for (let i = 0; i < 6; i++) { const q = i / 6, x = lerp(1280, 720, Math.pow(q, 0.7)), yb = lerp(1300, HZ + 90, Math.pow(q, 0.7)), h = lerp(260, 40, Math.pow(q, 0.7)); k.strokeStyle = pc(p, "#5a5a5a", "#0c1222"); k.lineWidth = Math.max(1.5, 6 * (1 - q)); k.beginPath(); k.moveTo(x - 30, yb); k.lineTo(x - 30, yb - h); k.lineTo(x - 30 - h * 0.18, yb - h); k.stroke(); }
  // bunds with grass + a hut (dangau) on stilts in the paddy
  for (let i = 0; i < 5; i++) { const y = HZ + 120 + Math.pow(i / 5, 1.6) * 900; k.fillStyle = pc(p, "#6a6a3a", "#0a1020"); k.fillRect(-250, y, 1580, 4 + i * 3); }
  { const x = 260, y = HZ + 210; k.strokeStyle = pc(p, "#5a4a34", "#060a14"); k.lineWidth = 3; k.beginPath(); for (const dx of [0, 50]) { k.moveTo(x + dx, y); k.lineTo(x + dx, y - 40); } k.stroke(); k.fillStyle = pc(p, "#8a7450", "#0a0e1c"); k.fillRect(x - 6, y - 44, 62, 6); quad(k, [[x - 14, y - 44], [x + 64, y - 44], [x + 25, y - 80]]); k.fill(); }
}
function placeShot(): Shot {
  return {
    name: "place", a: PA, b: PB, dust: 0.05,
    draw: (c, p, u, t, L) => {
      const cr = cricketsOn(t), wn = 0.5 + 0.5 * gust(t);
      L(0.3); cached(c, p, "h13a_pl_sky", -250, -250, 1580, HZ + 260, 0.5, (k) => plSky(k, p));
      // moon + halo, aircraft-warning light on the tower (slow blink), a bat pair
      glowDot(c, 600, 600, 260, lit(p) ? 0.5 : 0.3, "240,244,255"); c.fillStyle = pc(p, "#fbf8ee", "#9aa6c8"); c.beginPath(); c.arc(600, 600, 34, 0, TAU); c.fill();
      c.fillStyle = pc(p, "rgba(200,196,180,0.5)", "rgba(80,90,120,0.4)"); c.beginPath(); c.arc(590, 592, 7, 0, TAU); c.arc(612, 610, 5, 0, TAU); c.fill();
      glowDot(c, 860, HZ - 400, 22, 0.9 * pos(Math.sin(t * 2.2)), "255,60,40");
      for (let i = 0; i < 2; i++) { const q = (t * 0.07 + i * 0.4) % 1, x = lerp(-60, 1140, q), y = 560 + 40 * Math.sin(q * 11 + i); c.fillStyle = pc(p, "#1a1a20", "#02040a"); for (const sd of [-1, 1]) { c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + sd * 8, y - 6 * Math.sin(t * 14 + i), x + sd * 14, y + 2); c.lineTo(x, y + 3); c.fill(); } }
      for (let i = 0; i < 3; i++) fogBand(c, p, HZ - 20 + i * 40, 50, lit(p) ? 0.26 : 0.3, t * (2 + i), 21 + i);
      L(0.6); cached(c, p, "h13a_pl_est", -250, HZ - 120, 1580, 260, 1, (k) => plEstate(k, p));
      // estate: lit windows breathing (TV), street lights along the rows
      for (let i = 0; i < 26; i++) { const x = -230 + hash(i * 3.1) * 1540, y = HZ + 22 + Math.floor(hash(i * 1.7) * 3) * 26; glowDot(c, x, y, 10, (lit(p) ? 0.8 : 0.55) * (0.7 + 0.3 * Math.sin(t * (0.8 + hash(i)) + i)), "255,214,160"); }
      for (let i = 0; i < 10; i++) glowDot(c, -200 + i * 160, HZ + 4, 26, lit(p) ? 0.7 : 0.5, "255,236,200");
      L(1); cached(c, p, "h13a_pl_pad", -250, HZ + 60, 1580, 1200, 0.6, (k) => plPaddy(k, p));
      // moon glitter on the plots, road street lights on, fireflies over the paddy, frogs, egrets asleep on a bund, one flying
      for (let i = 0; i < 40; i++) { const y = HZ + 120 + hash(i * 2.3) * 700, x = 600 + (hash(i * 1.1) - 0.5) * (60 + (y - HZ) * 0.3) + 6 * Math.sin(t * 1.4 + i); c.fillStyle = pc(p, `rgba(255,255,248,${0.5 + 0.4 * Math.sin(t * 2 + i)})`, `rgba(170,190,240,${0.3 + 0.3 * Math.sin(t * 2 + i)})`); c.fillRect(x, y, 8 + 10 * hash(i), 1.5); }
      for (let i = 0; i < 6; i++) { const q = i / 6, x = lerp(1280, 720, Math.pow(q, 0.7)) - 30 - lerp(260, 40, Math.pow(q, 0.7)) * 0.18, y = lerp(1300, HZ + 90, Math.pow(q, 0.7)) - lerp(260, 40, Math.pow(q, 0.7)); glowDot(c, x, y + 4, 60 * (1 - q) + 14, lit(p) ? 0.8 : 0.6, "255,236,200"); }
      if (cr > 0.05) for (let i = 0; i < 14; i++) glowDot(c, 80 + hash(i * 4.4) * 900 + 30 * Math.sin(t * 0.5 + i), HZ + 200 + hash(i * 2.2) * 500 + 20 * Math.sin(t * 0.7 + i * 2), 9, 0.55 * cr * pos(Math.sin(t * 1.6 + i * 1.9)), "214,255,160");
      for (let i = 0; i < 4; i++) egret(c, p, 560 + i * 46, HZ + 330 + (i % 2) * 6, 26, t, false);
      { const q = ((t - PA) * 0.12) % 1; egret(c, p, lerp(100, 700, q), 680 - 40 * q, 30, t, true); }
      frog(c, p, 840, 1480, 26, t); frog(c, p, 200, 1560, 22, t + 1);
      // near: rice leaves + grass at the bund in the foreground (sway), the caption band stays calm
      L(1.3); c.strokeStyle = pc(p, "#4a5a2a", "#060c18"); c.lineWidth = 3; c.beginPath();
      for (let i = 0; i < 60; i++) { const x = -250 + i * 27, h = 160 + 80 * hash(i), b = wn * 0.15 * Math.sin(t * 1.1 + i * 0.7); c.moveTo(x, 2000); c.quadraticCurveTo(x + Math.sin(b) * h * 0.4, 2000 - h * 0.6, x + Math.sin(b + 0.2 * (hash(i) - 0.5)) * h, 2000 - h); } c.stroke();
      fg(c, p, L, () => { for (let i = 0; i < 5; i++) leaf(c, 1100 - i * 18, 200 + i * 70, 220, Math.PI * 0.8 - i * 0.15 + 0.05 * Math.sin(t + i), 0.08, p.fig); }, 6);
    },
    lights: () => [{ k: "spot", x: 600, y: 650, r: 1100, i: 0.42, col: MOON }, { k: "spot", x: 820, y: HZ, r: 600, i: 0.35, col: WARM }, { k: "spot", x: 1100, y: 1200, r: 500, i: 0.35, col: WARM }, { k: "spot", x: 400, y: 1400, r: 800, i: 0.2, col: MOON }],
    amb: () => 0.16,
    cam: (u, t) => ({ z: move(t, PA, PB, 1.12, 1.18), cx: move(t, PA, PB, 500, 600), cy: move(t, PA, PB, 960, 940), rot: 0 }),
  };
}

// ================================================================== 3 TAMAN: estates at night: street → TAMAN VISTANA gateway (+ AMIRA sign) → junction signs
// (AWANA, LELASARI, PEKAN LANGGAR) → a terrace row whose windows light up one by one on the knocks → [tingkap] a window rattling.
const [TA, TB] = SHOT_RANGE("taman"), TAMAN = CUE("taman"), PINTUB = CUE("pintuB");
const T_SIGN2 = TAMAN + 1.65, T_ROW = KN_KET[0] - 0.3, T_WIN = PINTUB;
/** single-storey Kedah terrace unit (front elevation): hip roof, wall, car porch slab, grille fence + gate, window + door grilles, porch lamp, Astro dish */
function terraceUnit(k: C2, p: Pal, x: number, yb: number, w: number, h: number, seed: number) {
  const wy = yb - h * 0.62, rf = h * 0.38;
  k.fillStyle = pc(p, hash(seed) > 0.5 ? "#d8d0b8" : "#c8d0c0", "#0e1426"); k.fillRect(x, wy, w, yb - wy);
  k.fillStyle = pc(p, "#8a4a34", "#100e1c"); quad(k, [[x - 4, wy + 4], [x + w + 4, wy + 4], [x + w, wy - rf], [x, wy - rf]]); k.fill();
  if (lit(p)) { k.strokeStyle = "rgba(60,24,12,0.5)"; k.lineWidth = 1; k.beginPath(); for (let yy = wy - rf + 8; yy < wy; yy += 8) { k.moveTo(x, yy); k.lineTo(x + w, yy); } k.stroke(); }
  k.fillStyle = pc(p, "#a8a094", "#121828"); k.fillRect(x - 2, wy - 2, w + 4, 10); // porch slab edge
  // window (left) + door (right) with grilles
  const winX = x + w * 0.1, winW = w * 0.38, winY = wy + h * 0.14, winH = h * 0.24, dX = x + w * 0.62, dW = w * 0.22;
  k.fillStyle = pc(p, "#3a3e48", "#04060c"); k.fillRect(winX, winY, winW, winH); k.fillRect(dX, wy + h * 0.1, dW, yb - wy - h * 0.1 - 6);
  grille(k, winX, winY, winW, winH, pc(p, "#2a2a2c", "#020306"), 2, 12); grille(k, dX, wy + h * 0.1, dW, yb - wy - h * 0.1 - 6, pc(p, "#2a2a2c", "#020306"), 2, 11);
  k.fillStyle = pc(p, "#e8e4d8", "#2a3048"); k.fillRect(x + w * 0.52, wy + h * 0.1, 8, 12); // lamp fixture
  // fence + gate in front (1 m), with a mailbox
  k.strokeStyle = pc(p, "#3a3a3e", "#04060c"); k.lineWidth = 2.5; k.beginPath(); k.moveTo(x, yb - h * 0.22); k.lineTo(x + w, yb - h * 0.22); k.moveTo(x, yb - 2); k.lineTo(x + w, yb - 2); for (let gx = x + 4; gx < x + w; gx += 8) { k.moveTo(gx, yb); k.lineTo(gx, yb - h * 0.24); } k.stroke();
  k.fillStyle = pc(p, "#3a3a3e", "#04060c"); k.fillRect(x - 3, yb - h * 0.3, 7, h * 0.3);
  // Astro dish on the roof edge, AC compressor
  k.fillStyle = pc(p, "#d8d8d0", "#1a2032"); k.beginPath(); k.ellipse(x + w * 0.8, wy - rf * 0.5, 12, 9, -0.4, 0, TAU); k.fill(); k.strokeStyle = pc(p, "#8a8a8a", "#10141e"); k.lineWidth = 1.5; k.beginPath(); k.moveTo(x + w * 0.8, wy - rf * 0.5); k.lineTo(x + w * 0.8 + 10, wy - rf * 0.5 - 8); k.stroke();
  k.fillStyle = pc(p, "#b8b8b0", "#141a2a"); k.fillRect(x + w * 0.04, yb - h * 0.2, w * 0.1, h * 0.12);
  if (lit(p)) { k.strokeStyle = p.ink; k.lineWidth = 1.4; k.strokeRect(x, wy, w, yb - wy); }
}
const ROW = { x0: -40, yb: 1080, w: 280, h: 380, n: 5 };
const rowWin = (i: number): [number, number, number, number] => { const x = ROW.x0 + i * ROW.w, wy = ROW.yb - ROW.h * 0.62; return [x + ROW.w * 0.1, wy + ROW.h * 0.14, ROW.w * 0.38, ROW.h * 0.24]; };
function streetScene(k: C2, p: Pal, seed: number) {
  // night sky, the terrace row (5 units), road, drain with a slab bridge, grass verge, Myvi + motorbike in porches, a street light pole
  const g = k.createLinearGradient(0, -250, 0, 700); g.addColorStop(0, pc(p, "#5a6a86", "#030814")); g.addColorStop(1, pc(p, "#9a9cac", "#121a32")); k.fillStyle = g; k.fillRect(-250, -250, 1580, 1000);
  for (let i = 0; i < 80; i++) { k.fillStyle = pc(p, "rgba(255,255,250,0.6)", "rgba(200,210,255,0.6)"); k.beginPath(); k.arc(-250 + hash(i * 1.7 + seed) * 1580, -250 + hash(i * 3.3 + seed) * 700, 0.8 + 1.2 * hash(i * 5), 0, TAU); k.fill(); }
  for (let i = 0; i < 8; i++) coconut(k, p, -200 + i * 200 + 60 * hash(i + seed), 740, 380 + 100 * hash(i * 2), (hash(i * 3) - 0.5) * 0.3, 80 + i + seed, 0, pc(p, "#3a4234", "#050a16"));
  for (let i = 0; i < ROW.n; i++) terraceUnit(k, p, ROW.x0 + i * ROW.w, ROW.yb, ROW.w, ROW.h, seed + i);
  // wires between poles + the pole
  k.strokeStyle = pc(p, "#2a2a2c", "#03050a"); k.lineWidth = 1.5; for (let j = 0; j < 3; j++) { k.beginPath(); k.moveTo(-250, 520 + j * 14); k.quadraticCurveTo(400, 600 + j * 14, 1330, 530 + j * 14); k.stroke(); }
  k.strokeStyle = pc(p, "#7a7a78", "#10141e"); k.lineWidth = 12; k.beginPath(); k.moveTo(880, 1200); k.lineTo(880, 470); k.quadraticCurveTo(880, 430, 820, 425); k.stroke(); k.fillStyle = pc(p, "#9a9a98", "#141a28"); k.fillRect(780, 418, 50, 14);
  // verge, drain, road
  k.fillStyle = pc(p, "#6a7a4a", "#0a1222"); k.fillRect(-250, ROW.yb, 1580, 40);
  k.fillStyle = pc(p, "#5a6068", "#0a0e1c"); k.fillRect(-250, ROW.yb + 40, 1580, 34); k.fillStyle = pc(p, "#9a9a94", "#121828"); for (let i = 0; i < 5; i++) k.fillRect(ROW.x0 + i * ROW.w + 160, ROW.yb + 36, 70, 40); // slab bridges
  k.fillStyle = pc(p, "#4a4a4e", "#080a14"); k.fillRect(-250, ROW.yb + 74, 1580, 1000);
  k.strokeStyle = pc(p, "#d8d4c8", "#2a3048"); k.lineWidth = 6; k.setLineDash([70, 50]); k.beginPath(); k.moveTo(-250, ROW.yb + 360); k.lineTo(1330, ROW.yb + 360); k.stroke(); k.setLineDash([]);
  for (let i = 0; i < 60; i++) { k.fillStyle = pc(p, "rgba(30,30,30,0.3)", "rgba(0,0,0,0.3)"); k.beginPath(); k.ellipse(-250 + hash(i * 2.2) * 1580, ROW.yb + 100 + hash(i * 1.3) * 800, 10 + 20 * hash(i), 3, 0, 0, TAU); k.fill(); }
  // Myvi in porch 2, motorbike in porch 4, potted plants
  { const x = ROW.x0 + ROW.w + 30, y = ROW.yb - 6; k.fillStyle = pc(p, "#8a2a2a", "#140e1a"); quad(k, [[x, y], [x + 200, y], [x + 200, y - 36], [x + 166, y - 38], [x + 136, y - 70], [x + 60, y - 70], [x + 26, y - 40], [x, y - 36]]); k.fill();
    k.fillStyle = pc(p, "#3a4048", "#06080e"); quad(k, [[x + 40, y - 42], [x + 66, y - 66], [x + 98, y - 66], [x + 98, y - 42]]); k.fill(); k.fillStyle = pc(p, "#1a1a1a", "#020306"); for (const wx of [x + 42, x + 158]) { k.beginPath(); k.arc(wx, y, 17, 0, TAU); k.fill(); } }
  { const x = ROW.x0 + 3 * ROW.w + 120, y = ROW.yb - 6, s = 90; k.strokeStyle = pc(p, "#2a2a30", "#04060c"); k.lineWidth = 5; for (const wx of [-0.55, 0.55]) { k.beginPath(); k.arc(x + wx * s, y - s * 0.28, s * 0.25, 0, TAU); k.stroke(); } k.fillStyle = pc(p, "#2a4a8a", "#0e1428"); quad(k, [[x - s * 0.5, y - s * 0.5], [x + s * 0.2, y - s * 0.45], [x + s * 0.45, y - s * 0.75], [x + s * 0.4, y - s * 0.3], [x - s * 0.3, y - s * 0.3]]); k.fill(); }
  for (let i = 0; i < 5; i++) potPlant(k, ROW.x0 + i * ROW.w + 250, ROW.yb - 4, 50, seed + i * 3, pc(p, "#a4583a", "#140e1a"), [pc(p, "#5e7040", "#0a1424"), pc(p, "#86965a", "#0e1a2c")]);
}
/** masonry estate gateway sign with raised letters (crisp, correct spelling), flower bed + palms; and a green road sign */
function signWall(c: C2, p: Pal, x: number, y: number, w: number, h: number, text: string, sub: string) {
  c.fillStyle = pc(p, "#c8b89a", "#121828"); c.fillRect(x, y, w, h); c.fillStyle = pc(p, "#8a6a4a", "#0c0e1a"); c.fillRect(x - 14, y + h - 30, w + 28, 40); c.fillRect(x - 10, y - 18, w + 20, 22);
  if (lit(p)) { c.strokeStyle = "rgba(60,40,20,0.35)"; c.lineWidth = 1; c.beginPath(); for (let yy = y + 20; yy < y + h - 30; yy += 20) { c.moveTo(x, yy); c.lineTo(x + w, yy); } c.stroke(); c.strokeStyle = p.ink; c.lineWidth = 1.6; c.strokeRect(x, y, w, h); }
  c.textAlign = "center"; c.textBaseline = "middle"; c.font = FONT(h * 0.3, 900);
  c.fillStyle = pc(p, "rgba(40,24,10,0.55)", "rgba(0,0,0,0.5)"); c.fillText(text, x + w / 2 + 3, y + h * 0.4 + 3);
  c.fillStyle = pc(p, "#1e2a3a", "#4a5678"); c.fillText(text, x + w / 2, y + h * 0.4);
  c.font = FONT(h * 0.11, 700); c.fillStyle = pc(p, "#3a2a1a", "#3a4462"); c.fillText(sub, x + w / 2, y + h * 0.7);
}
function roadSign(c: C2, p: Pal, x: number, y: number, w: number, h: number, text: string, dir: 1 | -1, col = "#1e6a3a") {
  c.font = FONT(h * 0.4, 800); const tw = c.measureText(text).width; w = Math.max(w, tw + 92); if (dir < 0) x -= w;
  c.fillStyle = pc(p, col, "#0a1a22"); c.beginPath(); c.roundRect(x, y, w, h, 6); c.fill(); c.strokeStyle = pc(p, "#f4f0e4", "#4a5678"); c.lineWidth = 3; c.beginPath(); c.roundRect(x + 5, y + 5, w - 10, h - 10, 4); c.stroke();
  c.fillStyle = pc(p, "#f8f6ee", "#6a78a0"); c.font = FONT(h * 0.4, 800); c.textAlign = dir > 0 ? "left" : "right"; c.textBaseline = "middle"; c.fillText(text, dir > 0 ? x + 18 : x + w - 18, y + h / 2 + 1);
  const ax = dir > 0 ? x + w - 34 : x + 34, ay = y + h / 2, s = h * 0.26; c.beginPath(); c.moveTo(ax - dir * s, ay - s * 0.35); c.lineTo(ax, ay - s * 0.35); c.lineTo(ax, ay - s); c.lineTo(ax + dir * s, ay); c.lineTo(ax, ay + s); c.lineTo(ax, ay + s * 0.35); c.lineTo(ax - dir * s, ay + s * 0.35); c.closePath(); c.fill();
}
function gateScene(k: C2, p: Pal) {
  // the estate entrance: night sky, palms, terrace roofs behind, flower bed, kerb, road
  const g = k.createLinearGradient(0, -250, 0, 900); g.addColorStop(0, pc(p, "#5a6a86", "#030814")); g.addColorStop(1, pc(p, "#9a9cac", "#121a32")); k.fillStyle = g; k.fillRect(-250, -250, 1580, 1200);
  for (let r = 0; r < 2; r++) for (let i = 0; i < 9; i++) { const x = -250 + i * 190 + r * 90, y = 840 + r * 40; k.fillStyle = pc(p, "#7a4a34", "#0c0e1c"); quad(k, [[x, y], [x + 180, y], [x + 150, y - 60], [x + 30, y - 60]]); k.fill(); k.fillStyle = pc(p, "#c8bca4", "#10162a"); k.fillRect(x + 6, y, 168, 50); }
  for (let i = 0; i < 6; i++) coconut(k, p, -150 + i * 260 + 50 * hash(i * 7), 980, 520 + 80 * hash(i), (hash(i * 3) - 0.5) * 0.25, 120 + i, 0);
  k.fillStyle = pc(p, "#6a7a4a", "#0a1222"); k.fillRect(-250, 960, 1580, 140); bush(k, 300, 1010, 160, 70, 5, [pc(p, "#5e7040", "#0a1424"), pc(p, "#46582c", "#08111f"), pc(p, "#86965a", "#0e1a2c")]); bush(k, 820, 1020, 140, 60, 9, [pc(p, "#5e7040", "#0a1424"), pc(p, "#86965a", "#0e1a2c")]);
  k.fillStyle = pc(p, "#d8302a", "#2a1222"); for (let i = 0; i < 30; i++) { k.beginPath(); k.arc(200 + hash(i * 2.3) * 760, 990 + hash(i * 4.1) * 50, 6, 0, TAU); k.fill(); } // ixora flowers
  k.fillStyle = pc(p, "#e8e4d8", "#1a2030"); for (let i = 0; i < 30; i++) k.fillRect(-250 + i * 54, 1096, 27, 14); k.fillStyle = pc(p, "#2a2a2a", "#04060c"); for (let i = 0; i < 30; i++) k.fillRect(-223 + i * 54, 1096, 27, 14); // kerb stripes
  k.fillStyle = pc(p, "#4a4a4e", "#080a14"); k.fillRect(-250, 1110, 1580, 1000);
  k.strokeStyle = pc(p, "#d8d4c8", "#2a3048"); k.lineWidth = 6; k.setLineDash([70, 50]); k.beginPath(); k.moveTo(-250, 1500); k.lineTo(1330, 1500); k.stroke(); k.setLineDash([]);
}
function junctionScene(k: C2, p: Pal) {
  // a T-junction at the edge of the estates: paddy beyond, a far row of terraces, the road, a bus stop shelter, a drain
  const g = k.createLinearGradient(0, -250, 0, 900); g.addColorStop(0, pc(p, "#5a6a86", "#030814")); g.addColorStop(1, pc(p, "#a4a2ac", "#141c34")); k.fillStyle = g; k.fillRect(-250, -250, 1580, 1200);
  k.fillStyle = pc(p, "#4a5444", "#060c1a"); k.beginPath(); k.moveTo(-250, 960); for (let x = -250; x <= 1330; x += 14) k.lineTo(x, 900 - 20 * hash(x * 0.2)); k.lineTo(1330, 960); k.fill();
  for (let i = 0; i < 12; i++) { const x = 500 + i * 70; k.fillStyle = pc(p, "#7a4a34", "#0c0e1c"); quad(k, [[x, 940], [x + 68, 940], [x + 56, 916], [x + 12, 916]]); k.fill(); k.fillStyle = pc(p, "#c8bca4", "#10162a"); k.fillRect(x + 3, 940, 62, 20); }
  k.fillStyle = pc(p, "#8a945a", "#0c1626"); k.fillRect(-250, 960, 1580, 120); k.fillStyle = pc(p, "#a4aab4", "#16203a"); k.fillRect(-250, 990, 1580, 30);
  k.fillStyle = pc(p, "#4a4a4e", "#080a14"); k.fillRect(-250, 1080, 1580, 1000); quad(k, [[620, 1080], [760, 1080], [1330, 1500], [1330, 1700]]); k.fill();
  k.strokeStyle = pc(p, "#e8e4d8", "#2a3048"); k.lineWidth = 6; k.beginPath(); k.moveTo(-250, 1092); k.lineTo(1330, 1092); k.stroke(); k.setLineDash([70, 50]); k.beginPath(); k.moveTo(-250, 1460); k.lineTo(1330, 1460); k.stroke(); k.setLineDash([]);
  // bus stop shelter (left)
  k.fillStyle = pc(p, "#3a6a8a", "#0e1830"); k.fillRect(-60, 880, 260, 16); k.strokeStyle = pc(p, "#9a9a94", "#121828"); k.lineWidth = 6; k.beginPath(); k.moveTo(-40, 896); k.lineTo(-40, 1080); k.moveTo(180, 896); k.lineTo(180, 1080); k.stroke(); k.fillStyle = pc(p, "#8a7450", "#0a0e1c"); k.fillRect(-30, 1020, 200, 10);
}

/** speed hump (yellow-black) + rain puddles reflecting the floodlights, a cat sitting on the kerb (fills the road below the gateway) */
function humpAndPuddles(c: C2, p: Pal, t: number) {
  const y = 1330; c.fillStyle = pc(p, "#2a2a2a", "#04060c"); c.fillRect(-250, y, 1580, 34);
  c.fillStyle = pc(p, "#e8c030", "#2a2818"); for (let x = -250; x < 1330; x += 80) { c.beginPath(); c.moveTo(x, y + 34); c.lineTo(x + 30, y); c.lineTo(x + 60, y); c.lineTo(x + 30, y + 34); c.fill(); }
  for (const [px, py, w] of [[300, 1200, 170], [760, 1240, 210], [520, 1560, 260]] as [number, number, number][]) {
    c.fillStyle = pc(p, "#6a6e78", "#0e1428"); c.beginPath(); c.ellipse(px, py, w, w * 0.12, 0, 0, TAU); c.fill();
    c.fillStyle = pc(p, "rgba(255,236,200,0.5)", "rgba(140,150,190,0.35)"); c.fillRect(px - 8, py - w * 0.08, 16, w * 0.16);
    const q = (t * 0.7 + px * 0.01) % 1; c.strokeStyle = pc(p, `rgba(250,250,240,${0.5 * (1 - q)})`, `rgba(140,160,200,${0.35 * (1 - q)})`); c.lineWidth = 1.2; c.beginPath(); c.ellipse(px + 30, py, 6 + 40 * q, (6 + 40 * q) * 0.15, 0, 0, TAU); c.stroke(); }
  cat(c, p, 900, 1105, 46, t, 0);
}
/** zebra crossing in perspective + a lamp reflection on the wet road (junction) */
function zebra(c: C2, p: Pal, t: number) {
  c.fillStyle = pc(p, "#e8e4d8", "#1e2438"); for (let i = 0; i < 9; i++) { const x0 = 200 + i * 80; quad(c, [[x0, 1180], [x0 + 44, 1180], [x0 + 60 + (x0 - 540) * 0.25, 1400], [x0 + 6 + (x0 - 540) * 0.25, 1400]]); c.fill(); }
  c.fillStyle = pc(p, "rgba(255,236,200,0.35)", "rgba(140,150,190,0.25)"); c.fillRect(236, 1460, 28, 260 + 10 * Math.sin(t));
  c.strokeStyle = pc(p, "#e8e4d8", "#2a3048"); c.lineWidth = 8; c.beginPath(); c.moveTo(860, 1700); c.lineTo(860, 1560); c.moveTo(830, 1600); c.lineTo(860, 1560); c.lineTo(890, 1600); c.stroke(); // lane arrow
}
function tamanShot(): Shot {
  return {
    name: "taman", a: TA, b: TB, dust: 0.12,
    draw: (c, p, u, t, L) => {
      const wn = 0.5 + 0.5 * gust(t);
      if (t < TAMAN || (t >= T_ROW && t < T_WIN)) {
        // the terrace street (opening wide, then closer for the knocks: windows light one after another)
        L(1); cached(c, p, "h13a_tm_street", -250, -250, 1580, 2300, 0.55, (k) => streetScene(k, p, 3));
        glowDot(c, 805, 434, 120, lit(p) ? 0.8 : 0.5, "255,236,200"); moths(c, 805, 450, 40, 5, t, 5, pc(p, "#5a4a3a", "#2a3048"), 7);
        for (let i = 0; i < ROW.n; i++) { const [wx, wy, ww, wh] = rowWin(i), kn = i - 1 >= 0 && i - 1 < KN_KET.length ? KN_KET[i - 1] : -1, on = kn > 0 ? sst(kn + 0.08, kn + 0.32, t) : i === 4 ? 0.0 : 0;
          if (on > 0.01) { c.fillStyle = `rgba(255,210,150,${on * (lit(p) ? 0.85 : 0.6)})`; c.fillRect(wx + 2, wy + 2, ww - 4, wh - 4); grille(c, wx, wy, ww, wh, pc(p, "#1a1410", "#020306"), 2, 12); glowDot(c, wx + ww / 2, wy + wh / 2, ww, 0.3 * on, "255,214,160"); }
          // porch lamps: two on from the start (calm), others dark
          if (i === 0 || i === 3) glowDot(c, ROW.x0 + i * ROW.w + ROW.w * 0.52 + 4, ROW.yb - ROW.h * 0.62 + ROW.h * 0.1 + 10, 50, lit(p) ? 0.8 : 0.5, "255,220,170"); }
        cat(c, p, 420 + ((t - TA) * 18) % 600, ROW.yb + 66, 40, t, t * 6);
        for (const [px, py, w] of [[220, 1320, 190], [760, 1420, 240], [420, 1680, 280]] as [number, number, number][]) { c.fillStyle = pc(p, "#6a6e78", "#0e1428"); c.beginPath(); c.ellipse(px, py, w, w * 0.1, 0, 0, TAU); c.fill(); c.fillStyle = pc(p, "rgba(255,236,200,0.45)", "rgba(140,150,190,0.3)"); c.fillRect(px - 6, py - w * 0.07, 12, w * 0.14); }
        for (let i = 0; i < 4; i++) { const q = ((t * 0.04 + i * 0.25) % 1); c.save(); c.translate(lerp(1100, -100, q), 1250 + i * 120); c.rotate(q * 8 + i); leaf(c, 0, 0, 24, 0, 0.32, pc(p, "#b07a3a", "#141a2c")); c.restore(); }
        L(1.3); c.strokeStyle = pc(p, "#4a5a2a", "#060c18"); c.lineWidth = 3; c.beginPath(); for (let i = 0; i < 40; i++) { const x = -250 + i * 40, h = 90 + 60 * hash(i), b = wn * 0.12 * Math.sin(t * 1.1 + i); c.moveTo(x, 2000); c.quadraticCurveTo(x + b * h, 2000 - h * 0.6, x + b * h * 2, 2000 - h); } c.stroke();
        return;
      }
      if (t < T_SIGN2) {
        L(1); cached(c, p, "h13a_tm_gate", -250, -250, 1580, 2300, 0.55, (k) => gateScene(k, p));
        signWall(c, p, 210, 780, 660, 220, "TAMAN VISTANA", "LANGGAR · ALOR SETAR");
        // floodlights on the sign (glow), a green post sign for Taman Amira, moths, the road reflectors
        for (const fx of [300, 780]) { c.fillStyle = pc(p, "#2a2a2c", "#04060c"); c.fillRect(fx - 12, 1040, 24, 14); glowDot(c, fx, 1040, 40, 0.7, "255,240,210"); }
        c.fillStyle = pc(p, "#9a9a9a", "#141a28"); c.fillRect(150, 640, 10, 140); roadSign(c, p, 100, 600, 0, 64, "TAMAN AMIRA", 1);
        humpAndPuddles(c, p, t);
        moths(c, 540, 820, 120, 5, t, 6, pc(p, "#5a4a3a", "#2a3048"), 5);
        for (let i = 0; i < 6; i++) glowDot(c, -200 + i * 260, 1500, 10, 0.6, "255,200,140");
        L(1.3); fg(c, p, L, () => { coconut(c, p, -90, 1500, 1300, 0.22, 2, wn * 2); }, 7);
        return;
      }
      if (t < T_ROW) {
        L(1); cached(c, p, "h13a_tm_junc", -250, -250, 1580, 2300, 0.55, (k) => junctionScene(k, p));
        // signpost: three stacked direction signs under a street light
        c.fillStyle = pc(p, "#9a9a9a", "#141a28"); c.fillRect(536, 640, 12, 460);
        roadSign(c, p, 536, 650, 0, 62, "TAMAN AWANA", -1); roadSign(c, p, 548, 650, 0, 62, "TAMAN LELASARI", 1); roadSign(c, p, 548, 724, 0, 62, "PEKAN LANGGAR", 1, "#1e4a8a");
        zebra(c, p, t);
        c.strokeStyle = pc(p, "#7a7a78", "#10141e"); c.lineWidth = 10; c.beginPath(); c.moveTo(160, 1090); c.lineTo(160, 520); c.quadraticCurveTo(160, 480, 230, 476); c.stroke(); glowDot(c, 250, 486, 140, lit(p) ? 0.8 : 0.5, "255,236,200");
        moths(c, 250, 500, 40, 5, t, 5, pc(p, "#5a4a3a", "#2a3048"), 9);
        frog(c, p, 900, 1070, 22, t); cat(c, p, 860 - ((t - T_SIGN2) * 10), 1090, 34, t, t * 5);
        L(1.3); fg(c, p, L, () => { for (let i = 0; i < 5; i++) leaf(c, 1100 - i * 18, 1500 + i * 60, 220, Math.PI * 0.85 - i * 0.12 + 0.05 * Math.sin(t + i), 0.1, p.fig); }, 6);
        return;
      }
      // [pintuB → tingkap]: the side window inside the house (same house as the hook), louvres rattle on the 2 knocks
      drawFrontDoor(c, p, L, t, 0);
    },
    lights: (u, t) => {
      if (t < TAMAN || (t >= T_ROW && t < T_WIN)) { const ls: Light[] = [{ k: "spot", x: 805, y: 560, r: 650, i: 0.55, col: WARM }, { k: "spot", x: 540, y: 600, r: 900, i: 0.22, col: MOON }];
        for (let i = 1; i < 4; i++) { const kn = KN_KET[i - 1], [wx, wy, ww, wh] = rowWin(i); ls.push({ k: "spot", x: wx + ww / 2, y: wy + wh + 60, r: 260, i: 0.5 * sst(kn + 0.08, kn + 0.32, t), col: WARM }); }
        ls.push({ k: "spot", x: ROW.x0 + ROW.w * 0.52, y: ROW.yb - 120, r: 220, i: 0.45, col: WARM }, { k: "spot", x: ROW.x0 + 3 * ROW.w + ROW.w * 0.52, y: ROW.yb - 120, r: 220, i: 0.45, col: WARM }); return ls; }
      if (t < T_SIGN2) return [{ k: "spot", x: 540, y: 900, r: 560, i: 0.75, col: WARM }, { k: "spot", x: 960, y: 740, r: 300, i: 0.4, col: MOON }, { k: "spot", x: 540, y: 500, r: 900, i: 0.2, col: MOON }];
      if (t < T_ROW) return [{ k: "spot", x: 400, y: 720, r: 620, i: 0.75, col: WARM }, { k: "spot", x: 700, y: 760, r: 420, i: 0.4, col: WARM }, { k: "spot", x: 540, y: 400, r: 900, i: 0.2, col: MOON }];
      return hookLights(t, 0);
    },
    amb: (u, t) => (t >= T_WIN ? HOOK_AMB : 0.14),
    cam: cuts([
      { a: TA, z0: 1.06, z1: 1.12, cx0: 540, cy0: 900, cx1: 600, cy1: 900 },
      { a: TAMAN, z0: 1.12, z1: 1.18, cx0: 540, cy0: 920, cx1: 560, cy1: 910 },
      { a: T_SIGN2, z0: 1.15, z1: 1.22, cx0: 560, cy0: 860, cx1: 540, cy1: 870 },
      { a: T_ROW, z0: 1.3, z1: 1.36, cx0: 420, cy0: 900, cx1: 440, cy1: 900 },
      { a: T_WIN, z0: 2.2, z1: 2.35, cx0: 880, cy0: 760, cx1: 890, cy1: 750 },
    ], TB),
  };
}

// ================================================================== 4 CCTV: phone with the viral clip (porch, 12:27, nobody; the 3 knocks audible on the clip) →
// full-screen feed zoom on the empty porch → [kosong] the real empty porch, the small gate swinging
const [CA, CB] = SHOT_RANGE("cctv"), VIDEO = CUE("video"), KOSONG = CUE("kosong"), C_FEED = KN_BUNYI[2] + 0.75;
const PH = { cx: 540, cy: 990, s: 1100, seed: 2 };
function roomBg(k: C2, p: Pal) {
  // a dim living room behind the phone (cached at low res = soft focus): sofa back, TV unit, wall clock, ceiling fan, curtains
  k.fillStyle = pc(p, "#8a8070", "#070a14"); k.fillRect(-250, -250, 1580, 2300);
  k.fillStyle = pc(p, "#6a5a4a", "#05070e"); k.fillRect(-250, 1250, 1580, 900);
  k.fillStyle = pc(p, "#4a3a3a", "#06080f"); k.beginPath(); k.roundRect(-200, 1050, 900, 360, 60); k.fill();
  k.fillStyle = pc(p, "#2a2a30", "#04060c"); k.fillRect(760, 820, 400, 240); k.fillStyle = pc(p, "#5a4a3a", "#080a12"); k.fillRect(720, 1060, 480, 120);
  k.fillStyle = pc(p, "#e8e0d0", "#141a2a"); k.beginPath(); k.arc(180, 520, 60, 0, TAU); k.fill(); k.strokeStyle = pc(p, "#2a2420", "#04060c"); k.lineWidth = 6; k.beginPath(); k.moveTo(180, 520); k.lineTo(180, 476); k.moveTo(180, 520); k.lineTo(212, 532); k.stroke();
  k.fillStyle = pc(p, "#6a4a5a", "#0a0812"); k.fillRect(-250, 200, 160, 1100); k.fillRect(1180, 200, 150, 1100);
  k.fillStyle = pc(p, "#5a5048", "#06080f"); k.fillRect(520, -250, 30, 280); for (let i = 0; i < 3; i++) { k.save(); k.translate(535, 40); k.rotate(i * TAU / 3 + 0.3); k.fillRect(0, -16, 320, 32); k.restore(); }
}
function realPorch(c: C2, p: Pal, t: number, gateAng: number) {
  const T: Tone = (l, d) => pc(p, l, d);
  L1(c); cached(c, p, "h13a_porch", -50, -50, 1180, 2030, 0.75, (k) => porchStatic(k, T, lit(p) ? p.ink : null));
  porchLive(c, T, t, gateAng, 0, true);
  glowDot(c, 170, fy(170, 0.86), 160, lit(p) ? 0.9 : 0.6, "255,224,170"); glowDot(c, 795, 215, 140, lit(p) ? 0.7 : 0.5, "236,240,255");
}
const L1 = (c: C2) => void c;
function cctvShot(): Shot {
  return {
    name: "cctv", a: CA, b: CB, dust: 0.15,
    draw: (c, p, u, t, L) => {
      if (t < C_FEED) {
        L(0.8); cached(c, p, "h13a_cc_room", -250, -250, 1580, 2300, 0.18, (k) => roomBg(k, p));
        glowDot(c, 960, 940, 300, lit(p) ? 0.25 : 0.18, "150,180,255");
        L(1); const glow = sst(CA - 0.1, CA + 0.3, t);
        phoneHands(c, p, PH.cx, PH.cy, PH.s, { t, screen: "viral", glow, seed: PH.seed });
        if (lit(p)) return;
        // overlay in the phone's own transform (same breathing / tilt maths as phoneHands): the CCTV clip over the post photo, the caption
        const s = PH.s, pw = 0.47 * s, br = 0.006 * s * Math.sin(t * 1.6 + PH.seed), rot = 0.012 * Math.sin(t * 0.7 + PH.seed);
        const sx0 = -pw / 2 + s * 0.018, sy0 = -s / 2 + s * 0.018, sw = pw - s * 0.036, sh = s - s * 0.036;
        c.save(); c.translate(PH.cx, PH.cy + br); c.rotate(rot);
        const ix = sx0, iy = sy0 + sh * 0.19, iw = sw, ih = sh * 0.36;
        cctvFeed(c, ix, iy, iw, ih, t, { z: 1.0, zx: 520, zy: 1000, rattle: knockShake(t, KN_BUNYI), sec0: 2 });
        // playback controls on the clip: play bar (progress), elapsed time, a sound meter that jumps on the knocks, "[bunyi ketukan]" subtitle
        const prog = clamp((t - VIDEO + 1.2) / 14); c.fillStyle = "rgba(255,255,255,0.35)"; c.fillRect(ix + iw * 0.04, iy + ih * 0.97, iw * 0.92, ih * 0.012); c.fillStyle = "rgba(240,60,70,0.95)"; c.fillRect(ix + iw * 0.04, iy + ih * 0.97, iw * 0.92 * prog, ih * 0.012);
        c.beginPath(); c.arc(ix + iw * (0.04 + 0.92 * prog), iy + ih * 0.976, ih * 0.018, 0, TAU); c.fill();
        c.font = FONT(ih * 0.05, 700); c.textAlign = "left"; c.textBaseline = "middle"; c.fillStyle = "rgba(255,255,255,0.95)"; c.fillText(`0:0${Math.min(9, Math.floor(clamp(t - VIDEO + 1.2, 0, 9)))} / 0:14`, ix + iw * 0.04, iy + ih * 0.9);
        const hit = knockHit(t, KN_BUNYI); for (let i = 0; i < 7; i++) { const bh = ih * (0.02 + 0.1 * Math.min(1, hit) * (0.4 + 0.6 * hash(i * 3.3 + Math.floor(t * 15))) + 0.01 * Math.sin(t * 3 + i)); c.fillStyle = "rgba(255,255,255,0.9)"; c.fillRect(ix + iw * (0.84 + i * 0.018), iy + ih * 0.92 - bh, iw * 0.011, bh); }
        if (hit > 0.05) { const a = clamp(hit * 1.5); c.font = FONT(ih * 0.065, 800); c.textAlign = "center"; c.lineWidth = ih * 0.014; c.strokeStyle = `rgba(0,0,0,${0.8 * a})`; c.strokeText("[bunyi ketukan]", ix + iw / 2, iy + ih * 0.8); c.fillStyle = `rgba(255,236,120,${a})`; c.fillText("[bunyi ketukan]", ix + iw / 2, iy + ih * 0.8); }
        // caption of the post (replaces the template text): the real claim, no invention
        c.fillStyle = "#fafafa"; c.fillRect(sx0, sy0 + sh * 0.565, sw, sh * 0.085);
        c.font = FONT(sh * 0.023, 700); c.textAlign = "left"; c.fillStyle = "#141418"; c.fillText("Bunyi ketukan pukul 12.27 pagi,", sx0 + sw * 0.05, sy0 + sh * 0.59);
        c.font = FONT(sh * 0.023, 400); c.fillText("tapi tiada sesiapa di depan rumah?", sx0 + sw * 0.05, sy0 + sh * 0.625);
        c.restore();
        return;
      }
      if (t < KOSONG) {
        // full-screen feed, slow digital zoom on the empty floor in front of the door (dark pass only)
        L(1); c.fillStyle = "#000"; c.fillRect(-100, -100, 1280, 2120); if (lit(p)) return;
        cctvFeed(c, CROP.x, CROP.y, CROP.w, CROP.h, t, { z: move(t, C_FEED, KOSONG, 1.0, 1.18), zx: 420, zy: 1060, sec0: 2 });
        const pr = 0.62 + 0.04 * (t - C_FEED); c.fillStyle = "rgba(255,255,255,0.18)"; c.fillRect(60, 1470, 960, 6); c.fillStyle = "rgba(230,40,40,0.9)"; c.fillRect(60, 1470, 960 * pr, 6); c.beginPath(); c.arc(60 + 960 * pr, 1473, 10, 0, TAU); c.fill();
        return;
      }
      // the real porch: empty, warm porch light, moths, the small gate swinging slowly on its hinge
      L(1); realPorch(c, p, t, 0.18 + 0.16 * Math.sin((t - KOSONG) * 2.1) * Math.exp(-(t - KOSONG) * 0.4));
      fogBand(c, p, 760, 80, lit(p) ? 0.18 : 0.22, t * 2, 4);
      L(1.3); fg(c, p, L, () => { c.fillRect(-60, -60, 110, 2100); }, 8);
    },
    lights: (u, t) => (t < C_FEED ? [{ k: "spot", x: PH.cx, y: PH.cy + 300, r: 600, i: 0.55, col: PHONE }, { k: "spot", x: 960, y: 940, r: 500, i: 0.2, col: PHONE }] : t < KOSONG ? [{ k: "spot", x: 540, y: 960, r: 900, i: 0.3, col: MOON }] : porchLights(t)),
    amb: (u, t) => (t < KOSONG ? 0.14 : 0.13),
    cam: cuts([{ a: CA, z0: 1.06, z1: 1.12, cx0: 540, cy0: 960, cx1: 540, cy1: 930 }, { a: C_FEED, z0: 1.04, z1: 1.04, cx0: 540, cy0: 960 }, { a: KOSONG, z0: 1.1, z1: 1.16, cx0: 560, cy0: 960, cx1: 540, cy1: 970 }], CB),
  };
}
void lerp; void fogBand;

export const SHOTS_A: Shot[] = [hookShot(), placeShot(), tamanShot(), cctvShot()];
