// Horror15 "Tempahan Tengah Malam" (Tinta Suluh 12), shots A: hook, woman, driver, cemetery. QUALITY v2 + analytics rules (moving frame 0, loop).
// Every time comes from timeline.json via types.ts (CUE / SHOT_RANGE / cricketsOn / mist). Two passes (dark navy / lit woodcut paper)
// multiplied by the light map; parallax L(depth); static detail cached ONCE per pass (p.mode) in offscreen canvases, only living details
// drawn per frame. Emissive things (phone screen, lamps, windows) are painted in the DARK pass only (the lit pass keeps them black/paper).
// NEVER DRAWN: the woman, any passenger, silhouette, face in a mirror, hand, ghost, reflection of a person. She exists only as the job on
// the phone, the rear door shutting on its own weight (dark, empty interior), and the empty dark back seat in the rear-view mirror.
//
// LOOP HELPER (B agent's "question" shot ends on hook frame 0):
//   import * as A from "./scenesA";
//   A.drawHookPhone(c: C2, p: Pal, L: (depth: number) => void, t: number, u?: number): void
//       t = the HOOK clock in seconds (pass t - QUESTION_END so the last question frame draws exactly t = 0 = hook frame 0;
//       negative t is safe: the ring-in pulse (CUE tempahan) and drop-off pin pulse (CUE kubur) are 0 for t < 1).
//   A.hookLights(t: number): Light[]      same t
//   A.HOOK_CAM0: Cam = { z: 1.05, cx: 540, cy: 960, rot: 0 }   the hook's frame-0 camera
//   A.HOOK_AMB: number                     the hook's ambient
//   A.HOOK_PIN: [number, number]           drop-off pin on the phone map (world coords), if B wants to start pushed-in on it
import { C2, Pal } from "../horror1/paint";
import { Shot, Light, Cam, RGB, SHOT_RANGE, CUE, MOON, WARM, HEADLAMP, move, settle, cricketsOn, mist, flick, breeze } from "./types";
import { lit, fg, fogBand, hash, clamp, lerp } from "./kit";
import { kereta } from "./cast";
import { sideFigure, drawHead } from "../shared/rig4";
import type { Look } from "../shared/rig4";
import { WORDS } from "./words";

const TAU = Math.PI * 2;
type P2 = [number, number];
const pc = (p: Pal, l: string, d: string) => (lit(p) ? l : d);
const sst = (a: number, b: number, x: number) => { const q = clamp((x - a) / (b - a)); return q * q * (3 - 2 * q); };
const pos = (x: number) => Math.max(0, x);
const fmod = (a: number, m: number) => ((a % m) + m) % m;
const gs = (x: number, w: number) => Math.exp(-(x / w) * (x / w));
/** internal hard cuts land between two frames so the 5-sub-frame motion blur never mixes two setups */
const snap = (s: number) => (Math.round(s * 30 - 0.5) + 0.5) / 30;
const spot = (x: number, y: number, r: number, i: number, col: RGB): Light => ({ k: "spot", x, y, r, i, col });
const cone = (ox: number, oy: number, tx: number, ty: number, w: number, i: number, col: RGB, beam = 0.6): Light => ({ k: "cone", ox, oy, tx, ty, w, r: w * 1.3, i, col, beam });
const FONT = (px: number, wt = 800) => `${wt} ${Math.round(px * 10) / 10}px "DejaVu Sans", Arial, sans-serif`;
const SODIUM: RGB = [255, 166, 88], AMBER: RGB = [255, 158, 46], COOL: RGB = [205, 225, 255], SCREEN: RGB = [160, 215, 235];
const DK = (p: Pal) => !lit(p);

function poly(c: C2, pts: P2[]) { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); }
function rr(c: C2, x: number, y: number, w: number, h: number, r: number) { c.beginPath(); c.roundRect(x, y, w, h, r); }
function txt(c: C2, s: string, x: number, y: number, px: number, col: string, al: CanvasTextAlign = "left", wt = 700) { c.font = FONT(px, wt); c.textAlign = al; c.textBaseline = "middle"; c.fillStyle = col; c.fillText(s, x, y); }

// ------------------------------------------------------------------ offscreen cache (per key + pass)
const CACHE = new Map<string, HTMLCanvasElement>();
function cached(c: C2, p: Pal, key: string, x: number, y: number, w: number, h: number, s: number, fn: (k: C2) => void) {
  const id = key + "|" + p.mode; let cv = CACHE.get(id);
  if (!cv) { cv = document.createElement("canvas"); cv.width = Math.ceil(w * s); cv.height = Math.ceil(h * s); const k = cv.getContext("2d")!; k.setTransform(s, 0, 0, s, -x * s, -y * s); k.lineCap = "round"; k.lineJoin = "round"; fn(k); CACHE.set(id, cv); }
  c.drawImage(cv, x, y, w, h);
}
function cachedBlur(c: C2, p: Pal, key: string, x: number, y: number, w: number, h: number, s: number, blur: number, fn: (k: C2) => void) {
  cached(c, p, key, x, y, w, h, s, (k) => {
    const tmp = document.createElement("canvas"); tmp.width = Math.ceil(w * s); tmp.height = Math.ceil(h * s); const q = tmp.getContext("2d")!; q.setTransform(s, 0, 0, s, -x * s, -y * s); q.lineCap = "round"; q.lineJoin = "round"; fn(q);
    k.save(); k.setTransform(1, 0, 0, 1, 0, 0); k.filter = `blur(${blur * s}px)`; k.drawImage(tmp, 0, 0); k.restore(); k.filter = "none";
  });
}

// ------------------------------------------------------------------ small life kit
function glowDot(c: C2, x: number, y: number, r: number, a: number, rgb = "255,236,200") {
  if (a <= 0.003 || r <= 0.5) return;
  const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${rgb},${clamp(a)})`); g.addColorStop(0.22, `rgba(${rgb},${clamp(a * 0.45)})`); g.addColorStop(1, `rgba(${rgb},0)`);
  c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r);
}
function moth(c: C2, p: Pal, x: number, y: number, s: number, flap: number, rot = 0) {
  c.save(); c.translate(x, y); c.rotate(rot); c.fillStyle = pc(p, "#4a3a28", "#c8c6b0"); const wv = s * (0.3 + 0.7 * flap);
  c.beginPath(); c.ellipse(-wv * 0.55, 0, wv * 0.6, s * 0.42, 0.5, 0, TAU); c.ellipse(wv * 0.55, 0, wv * 0.6, s * 0.42, -0.5, 0, TAU); c.fill(); c.restore();
}
function lampMoths(c: C2, p: Pal, x: number, y: number, r: number, n: number, t: number, s: number, seed = 1) {
  for (let m = 0; m < n; m++) { const a = t * (1.1 + 0.3 * hash(m + seed)) + m * 2.3, rr2 = r * (0.35 + 0.65 * hash(m * 3.1 + seed)); moth(c, p, x + Math.cos(a) * rr2, y + Math.sin(a * 1.4) * rr2 * 0.6, s, 0.5 + 0.5 * Math.sin(t * 24 + m * 1.7), Math.sin(a) * 0.6); }
}
function bat(c: C2, x: number, y: number, s: number, flap: number, fill: string) {
  c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, s * 0.22, s * 0.1, 0, 0, TAU); c.fill(); const up = (flap - 0.5) * s * 0.9;
  for (const sd of [-1, 1]) { c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + sd * s * 0.5, y - up - s * 0.1, x + sd * s, y - up * 0.6); c.lineTo(x + sd * s * 0.82, y - up * 0.3 + s * 0.1); c.lineTo(x + sd * s * 0.62, y - up * 0.4 + s * 0.04); c.lineTo(x + sd * s * 0.45, y - up * 0.2 + s * 0.12); c.quadraticCurveTo(x + sd * s * 0.3, y + s * 0.05, x, y + s * 0.05); c.fill(); }
}
function fireflies(c: C2, t: number, n: number, x0: number, x1: number, y0: number, y1: number, seed: number, amt = 1, r = 12) {
  for (let i = 0; i < n; i++) {
    const fx = x0 + hash(i * 3.1 + seed) * (x1 - x0) + 30 * Math.sin(t * 0.3 + i * 1.7), fy = y0 + hash(i * 5.3 + seed) * (y1 - y0) + 16 * Math.sin(t * 0.45 + i);
    const fa = amt * (0.15 + 0.85 * Math.pow(pos(Math.sin(t * 1.1 + i * 2.2 + seed)), 2)); glowDot(c, fx, fy, r, fa * 0.7, "214,255,160"); c.fillStyle = `rgba(235,255,190,${clamp(fa)})`; c.beginPath(); c.arc(fx, fy, 1.6, 0, TAU); c.fill();
  }
}
function cricket(c: C2, p: Pal, x: number, y: number, s: number, chirp: number, rot = 0) {
  c.save(); c.translate(x, y); c.rotate(rot); c.fillStyle = pc(p, "#5a6a2a", "#060a14"); c.strokeStyle = c.fillStyle as string; c.lineWidth = Math.max(1, s * 0.06);
  c.beginPath(); c.ellipse(0, 0, s * 0.5, s * 0.14, 0, 0, TAU); c.fill(); c.beginPath(); c.arc(s * 0.5, -s * 0.04, s * 0.13, 0, TAU); c.fill();
  c.beginPath(); c.moveTo(-s * 0.1, 0); c.lineTo(-s * 0.35, -s * (0.35 + 0.08 * chirp)); c.lineTo(-s * 0.6, s * 0.18); c.moveTo(s * 0.2, s * 0.08); c.lineTo(s * 0.25, s * 0.3); c.moveTo(s * 0.6, -s * 0.1); c.quadraticCurveTo(s * 0.9, -s * 0.6, s * 1.2, -s * 0.5); c.stroke();
  c.restore();
}
function blade(c: C2, x: number, y: number, h: number, sw: number, col: string, lw: number) { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + sw * h * 0.2, y - h * 0.6, x + sw * h * 0.55, y - h); c.stroke(); }
function grassTuft(c: C2, x: number, y: number, h: number, sway: number, seed: number, col: string, lw = 1.5) {
  for (let j = 0; j < 6; j++) { const s = (j - 2.5) / 2.5; blade(c, x + s * 4, y, h * (0.6 + 0.4 * hash(seed + j)), s * 0.6 + sway, col, lw); }
}
function palmFronds(c: C2, p: Pal, x: number, y: number, s: number, t: number, seed: number, col: string) {
  const b = breeze(t); c.strokeStyle = col; c.fillStyle = col; c.lineCap = "round";
  for (let i = 0; i < 11; i++) {
    const a0 = -Math.PI / 2 + (i / 10 - 0.5) * 3.6 + (hash(seed + i) - 0.5) * 0.2, sw = 0.06 * Math.sin(t * 0.9 + i * 0.8 + seed) * b, a = a0 + sw;
    const L = s * (0.8 + 0.3 * hash(seed + i * 2.1)), droop = 0.55 * Math.abs(Math.cos(a0)) + 0.15;
    const ex = x + Math.cos(a) * L, ey = y + Math.sin(a) * L * 0.55 + droop * L * 0.6, mx = x + Math.cos(a) * L * 0.5, my = y + Math.sin(a) * L * 0.5 - L * 0.12;
    c.lineWidth = Math.max(1.5, s * 0.03); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(mx, my, ex, ey); c.stroke();
    c.lineWidth = Math.max(1, s * 0.012); c.beginPath();
    for (let k = 1; k < 10; k++) { const q = k / 10, qx = (1 - q) * (1 - q) * x + 2 * (1 - q) * q * mx + q * q * ex, qy = (1 - q) * (1 - q) * y + 2 * (1 - q) * q * my + q * q * ey, ll = s * 0.16 * Math.sin(q * Math.PI) + 2;
      c.moveTo(qx, qy); c.lineTo(qx + Math.cos(a + 1.2) * ll, qy + ll * 0.9); c.moveTo(qx, qy); c.lineTo(qx + Math.cos(a - 1.2) * ll, qy + ll * 0.9); }
    c.stroke();
  }
  c.beginPath(); c.arc(x, y + 4, s * 0.06, 0, TAU); c.fill();
}

// ------------------------------------------------------------------ night road through glass (perspective flow): X lateral m, Y height m, z m ahead
type Road = { vx: number; vy: number; f: number; eye: number };
const prj = (R: Road, X: number, Y: number, z: number): P2 => [R.vx + (X / z) * R.f, R.vy - ((Y - R.eye) / z) * R.f];
/** sodium street lamps flowing toward (dir 1) or away from (dir -1) the camera; posts dark, glows in the dark pass */
function flowLamps(c: C2, p: Pal, R: Road, t: number, speed: number, sides: [number, number, number][], o: { spacing?: number; hgt?: number; zmin?: number; zmax?: number; dir?: number; glow?: number; post?: boolean } = {}) {
  const sp = o.spacing ?? 33, hg = o.hgt ?? 8, z0 = o.zmin ?? 2.2, zr = (o.zmax ?? 230) - z0, dir = o.dir ?? 1, gl = o.glow ?? 1;
  const items: [number, number, number][] = [];
  for (const [X, off, arm] of sides) for (let k = 0; k * sp < zr + sp; k++) { const z = z0 + fmod(k * sp + off - dir * t * speed, Math.ceil(zr / sp) * sp); if (z < zr + z0) items.push([X, z, arm]); }
  items.sort((a, b) => b[1] - a[1]);
  for (const [X, z, arm] of items) {
    const top = prj(R, X, hg, z), base = prj(R, X, 0, z), head = prj(R, X + arm, hg - 0.15, z), lw = clamp((R.f * 0.2) / z, 0.6, 26);
    if (o.post !== false) { c.strokeStyle = pc(p, "#2a2622", "#04060c"); c.lineWidth = lw; c.beginPath(); c.moveTo(base[0], base[1]); c.lineTo(top[0], top[1]); c.quadraticCurveTo(top[0] + (head[0] - top[0]) * 0.3, top[1] - lw * 1.5, head[0], head[1]); c.stroke(); }
    if (DK(p)) { const fade = clamp(1.25 - z / (zr + z0)), r = clamp((R.f * 2.2) / z, 3, 300); glowDot(c, head[0], head[1] + lw * 0.6, r, 0.75 * fade * gl, "255,178,96"); c.fillStyle = `rgba(255,226,170,${0.9 * fade * gl})`; c.beginPath(); c.ellipse(head[0], head[1] + lw * 0.6, clamp(R.f * 0.35 / z, 1, 30), clamp(R.f * 0.12 / z, 0.8, 11), 0, 0, TAU); c.fill(); }
  }
}
/** lane dashes + cat's-eye studs flowing on a dark carriageway */
function flowLane(c: C2, p: Pal, R: Road, t: number, speed: number, X: number, o: { dir?: number; dash?: number; gap?: number; zmax?: number; studs?: boolean } = {}) {
  const dl = o.dash ?? 3, gp = o.gap ?? 9, per = dl + gp, dir = o.dir ?? 1, zm = o.zmax ?? 120;
  c.fillStyle = pc(p, "rgba(236,226,200,0.85)", "rgba(110,120,140,0.6)");
  for (let k = 0; k * per < zm; k++) {
    const z = 1.4 + fmod(k * per - dir * t * speed, Math.ceil(zm / per) * per); const z2 = z + dl; if (z > zm) continue;
    const a = prj(R, X - 0.07, 0, z), b = prj(R, X + 0.07, 0, z), cc = prj(R, X + 0.07, 0, z2), d = prj(R, X - 0.07, 0, z2); poly(c, [a, b, cc, d]); c.fill();
    if (o.studs !== false && DK(p)) { const s = prj(R, X, 0, z + dl + gp * 0.5); glowDot(c, s[0], s[1], clamp(R.f * 0.25 / (z + dl + gp * 0.5), 1.5, 22), 0.5 * clamp(1.2 - z / zm), "255,240,210"); }
  }
}

// ================================================================== CAR INTERIOR KIT
const LINE = (p: Pal, a = 1) => pc(p, `rgba(228,212,178,${0.75 * a})`, `rgba(84,104,142,${0.45 * a})`);
const DRIVER: Look = { hairStyle: "cap", line: "rgba(200,190,170,0.75)" };
const lookFor = (p: Pal): Look => ({ ...DRIVER, line: LINE(p, 0.9) });
/** rear-view mirror glass: ONLY the dark empty rear cabin (rear window with receding lamps, empty seat back, a hanging belt). Never a person. */
function mirrorGlass(c: C2, p: Pal, x: number, y: number, w: number, h: number, t: number, speed: number, glint = 0) {
  c.save(); rr(c, x, y, w, h, h * 0.32); c.clip();
  const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, pc(p, "#3a3836", "#050811")); g.addColorStop(1, pc(p, "#24221f", "#020409")); c.fillStyle = g; c.fillRect(x, y, w, h);
  // rear window (trapezoid) with night road receding to the centre
  const wx0 = x + w * 0.16, wx1 = x + w * 0.84, wy0 = y + h * 0.1, wy1 = y + h * 0.58, vx = x + w * 0.5, vy = y + h * 0.42;
  poly(c, [[wx0 + w * 0.05, wy0], [wx1 - w * 0.05, wy0], [wx1, wy1], [wx0, wy1]]); c.fillStyle = pc(p, "#57524a", "#0b1426"); c.fill();
  c.save(); poly(c, [[wx0 + w * 0.05, wy0], [wx1 - w * 0.05, wy0], [wx1, wy1], [wx0, wy1]]); c.clip();
  const MR: Road = { vx, vy, f: h * 0.9, eye: 1.2 };
  c.fillStyle = pc(p, "#3a3630", "#060a14"); poly(c, [prj(MR, -2, 0, 1.2), prj(MR, -2, 0, 300), prj(MR, 5, 0, 300), prj(MR, 5, 0, 1.2)]); c.fill();
  if (speed > 0) { flowLamps(c, p, MR, t, speed, [[-3.4, 0, 1.6], [6.4, 16, -1.6]], { dir: -1, post: true, glow: 0.8 }); flowLane(c, p, MR, t, speed, 1.6, { dir: -1, studs: false }); }
  else if (DK(p)) for (let i = 0; i < 9; i++) glowDot(c, x + w * (0.25 + 0.5 * hash(i * 3.3)), vy - h * 0.12 * hash(i * 1.7), h * 0.08, 0.35, "255,178,96");
  c.restore();
  // window frame + parcel shelf + the empty rear seat back (stitching), a seat belt hanging on the pillar
  c.strokeStyle = pc(p, "#1a1714", "#020308"); c.lineWidth = h * 0.05; poly(c, [[wx0 + w * 0.05, wy0], [wx1 - w * 0.05, wy0], [wx1, wy1], [wx0, wy1]]); c.stroke();
  c.fillStyle = pc(p, "#2e2b28", "#03050c"); c.fillRect(x, wy1, w, h * 0.08);
  const sy = wy1 + h * 0.08; c.fillStyle = pc(p, "#4a4640", "#070b16"); c.beginPath(); c.moveTo(x, y + h); c.lineTo(x, sy + h * 0.06); c.quadraticCurveTo(x + w * 0.25, sy - h * 0.02, x + w * 0.5, sy + h * 0.02); c.quadraticCurveTo(x + w * 0.75, sy - h * 0.02, x + w, sy + h * 0.06); c.lineTo(x + w, y + h); c.fill();
  c.strokeStyle = LINE(p, 0.5); c.lineWidth = Math.max(1, h * 0.012); c.setLineDash([h * 0.03, h * 0.025]); c.beginPath(); c.moveTo(x + w * 0.05, sy + h * 0.14); c.quadraticCurveTo(x + w * 0.5, sy + h * 0.08, x + w * 0.95, sy + h * 0.14); c.moveTo(x + w * 0.36, sy + h * 0.1); c.lineTo(x + w * 0.34, y + h); c.moveTo(x + w * 0.64, sy + h * 0.1); c.lineTo(x + w * 0.66, y + h); c.stroke(); c.setLineDash([]);
  c.strokeStyle = pc(p, "#3a3630", "#0a0f1c"); c.lineWidth = h * 0.045; c.beginPath(); c.moveTo(x + w * 0.9, y + h * 0.15); c.quadraticCurveTo(x + w * 0.88, y + h * 0.6, x + w * 0.91, y + h); c.stroke(); // belt, unfastened, hanging
  c.fillStyle = pc(p, "#8a8478", "#1a2236"); c.fillRect(x + w * 0.895, y + h * 0.66, h * 0.05, h * 0.09); // its tongue
  // glass: tint, a slow glint stripe when a lamp passes
  if (glint > 0.01) { const gx = x + w * (1.2 - 1.4 * fmod(t * 0.5, 1)); const gg = c.createLinearGradient(gx - w * 0.1, 0, gx + w * 0.1, 0); gg.addColorStop(0, "rgba(255,220,170,0)"); gg.addColorStop(0.5, `rgba(255,220,170,${0.12 * glint})`); gg.addColorStop(1, "rgba(255,220,170,0)"); c.fillStyle = gg; c.fillRect(x, y, w, h); }
  c.restore();
}
/** air freshener tree on a string from (x, y): plain card tree, sways */
function airTree(c: C2, p: Pal, x: number, y: number, s: number, t: number, kick = 0) {
  const sw = 0.12 * Math.sin(t * 1.3) + 0.05 * Math.sin(t * 2.9 + 1) + kick, L = s * 1.4, tx = x + Math.sin(sw) * L, ty = y + Math.cos(sw) * L;
  c.strokeStyle = pc(p, "#d8d0b8", "#2a3550"); c.lineWidth = Math.max(1, s * 0.03); c.beginPath(); c.moveTo(x, y); c.lineTo(tx, ty); c.stroke();
  c.save(); c.translate(tx, ty); c.rotate(sw * 0.8); c.scale(0.55 + 0.45 * Math.abs(Math.cos(t * 0.7)), 1);
  c.fillStyle = pc(p, "#5d8a52", "#0d1a22"); c.beginPath(); c.moveTo(0, 0);
  for (let i = 0; i < 4; i++) { const yy = s * (0.18 + i * 0.2), ww = s * (0.14 + i * 0.09); c.lineTo(ww, yy); c.lineTo(ww * 0.45, yy); }
  c.lineTo(s * 0.06, s * 0.95); c.lineTo(s * 0.06, s * 1.1); c.lineTo(-s * 0.06, s * 1.1); c.lineTo(-s * 0.06, s * 0.95);
  for (let i = 3; i >= 0; i--) { const yy = s * (0.18 + i * 0.2), ww = s * (0.14 + i * 0.09); c.lineTo(-ww * 0.45, yy); c.lineTo(-ww, yy); }
  c.closePath(); c.fill(); c.strokeStyle = LINE(p, 0.6); c.lineWidth = Math.max(0.8, s * 0.015); c.stroke(); c.restore();
}
/** plain keychain (no rosary, no brand) swinging from the ignition */
function keychain(c: C2, p: Pal, x: number, y: number, s: number, t: number) {
  const a = 0.18 * Math.sin(t * 1.6) + 0.06 * Math.sin(t * 3.7); c.save(); c.translate(x, y); c.rotate(a);
  c.strokeStyle = pc(p, "#b8b0a0", "#2c3854"); c.lineWidth = s * 0.06; c.beginPath(); c.arc(0, s * 0.35, s * 0.3, 0, TAU); c.stroke();
  c.fillStyle = pc(p, "#9a9284", "#1e2840"); c.fillRect(-s * 0.08, s * 0.6, s * 0.16, s * 0.9); rr(c, -s * 0.28, s * 1.45, s * 0.56, s * 0.7, s * 0.12); c.fill();
  c.restore();
}

// ================================================================== 1 HOOK: dashboard phone, the job request (moving frame 0); [tempahan] rings in; [kubur] push onto the drop-off pin
const [HA, HB] = SHOT_RANGE("hook"), TEMPAHAN = CUE("tempahan"), KUBUR = CUE("kubur");
export const HOOK_CAM0: Cam = { z: 1.05, cx: 540, cy: 960, rot: 0 };
export const HOOK_AMB = 0.085;
const HR: Road = { vx: 540, vy: 640, f: 520, eye: 1.25 };
const WS: P2[] = [[30, 1034], [165, 150], [915, 150], [1050, 1034]];
const PH = { x: 428, y: 709, w: 224, h: 432 }, SCR = { x: 438, y: 722, w: 204, h: 406 };
const MAP = { y: 800, h: 160 };
export const HOOK_PIN: P2 = [606, 828];
const PIN_A: P2 = [476, 930];
const HK_SPEED = 15, LAMP_PER = 33 / HK_SPEED;
const ringAt = (t: number) => gs(t - TEMPAHAN - 0.1, 0.32) + 0.55 * gs(t - TEMPAHAN - 0.75, 0.28);
const pinAt = (t: number) => sst(KUBUR - 0.25, KUBUR + 0.25, t);
const sweepAt = (t: number, off = 0) => Math.pow(pos(Math.sin((TAU * (t + off)) / LAMP_PER)), 6);
function hkOutside(k: C2, p: Pal) {
  const g = k.createLinearGradient(0, 100, 0, 1080);
  g.addColorStop(0, pc(p, "#5c5c68", "#02050d")); g.addColorStop(0.4, pc(p, "#7a7270", "#0a1124")); g.addColorStop(0.55, pc(p, "#b39478", "#2a2030")); g.addColorStop(0.56, pc(p, "#4c4640", "#090b12")); g.addColorStop(1, pc(p, "#3e3a36", "#06070c"));
  k.fillStyle = g; k.fillRect(-150, 100, 1380, 980);
  for (let i = 0; i < 70; i++) { k.fillStyle = pc(p, "rgba(250,246,236,0.35)", "rgba(200,212,240,0.5)"); k.fillRect(-150 + hash(i * 7.7) * 1380, 120 + hash(i * 3.1) * 330, 1.6, 1.6); }
  // skyline: Kuching low-rise + a few towers with lit windows
  for (let i = 0; i < 52; i++) {
    const x = -150 + i * 27 + hash(i) * 8, w = 22 + hash(i * 2.3) * 36, mid = 1 - Math.min(1, Math.abs(x - 540) / 700), h = 10 + Math.pow(hash(i * 3.1), 2.2) * 120 * (0.4 + 0.6 * mid);
    k.fillStyle = pc(p, "#36322e", "#050810"); k.fillRect(x, HR.vy - h, w, h + 2);
    for (let r = 0; r < h / 9 - 1; r++) for (let q = 0; q < w / 7 - 1; q++) { const hh = hash(i * 31 + r * 7.3 + q * 1.9); if (hh < 0.3) { k.fillStyle = hh < 0.1 ? pc(p, "#e8e6da", "#bcd0ec") : pc(p, "#f0d8a0", "#e8b870"); k.fillRect(x + 3 + q * 7, HR.vy - h + 4 + r * 9, 3, 4); } }
  }
  k.fillStyle = pc(p, "#2e2a26", "#04060d"); k.fillRect(752, HR.vy - 210, 40, 210); k.beginPath(); k.moveTo(748, HR.vy - 210); k.lineTo(772, HR.vy - 250); k.lineTo(796, HR.vy - 210); k.fill();
  // roadside trees (rounded crowns) on both verges
  for (let i = 0; i < 40; i++) { const sd = i % 2 ? 1 : -1, z = 14 + hash(i * 1.7) * 120, X = sd > 0 ? 9 + hash(i) * 4 : -4.5 - hash(i) * 4, b = prj(HR, X, 0, z), r = (HR.f * (2.2 + hash(i * 5.1))) / z;
    k.fillStyle = pc(p, "#2c3226", "#03060c"); k.beginPath(); k.ellipse(b[0], b[1] - r * 1.4, r, r * 0.9, 0, 0, TAU); k.fill(); k.fillRect(b[0] - r * 0.08, b[1] - r * 0.8, r * 0.16, r * 0.8); }
  // carriageway, verges, median kerb
  k.fillStyle = pc(p, "#4a4640", "#080a12"); poly(k, [prj(HR, -8, 0, 1.1), prj(HR, -8, 0, 400), prj(HR, 14, 0, 400), prj(HR, 14, 0, 1.1)]); k.fill();
  k.fillStyle = pc(p, "#57524c", "#0b0e17"); poly(k, [prj(HR, -1.9, 0, 1.1), prj(HR, -1.9, 0, 400), prj(HR, 5.3, 0, 400), prj(HR, 5.3, 0, 1.1)]); k.fill();
  k.fillStyle = pc(p, "#57524c", "#0b0e17"); poly(k, [prj(HR, 7.2, 0, 1.1), prj(HR, 7.2, 0, 400), prj(HR, 14, 0, 400), prj(HR, 14, 0, 1.1)]); k.fill();
  k.strokeStyle = pc(p, "rgba(236,226,200,0.8)", "rgba(90,100,120,0.6)"); k.lineWidth = 3; for (const X of [-1.75, 5.15]) { const a = prj(HR, X, 0, 1.4), b = prj(HR, X, 0, 400); k.beginPath(); k.moveTo(a[0], a[1]); k.lineTo(b[0], b[1]); k.stroke(); }
  k.fillStyle = pc(p, "#3a4232", "#05080e"); poly(k, [prj(HR, 5.4, 0.3, 1.4), prj(HR, 5.4, 0.3, 400), prj(HR, 7.1, 0.3, 400), prj(HR, 7.1, 0.3, 1.4)]); k.fill();
  for (let i = 0; i < 26; i++) { const z = 4 + i * 6, b = prj(HR, 6.25, 0.3, z), r = (HR.f * 0.7) / z; k.fillStyle = pc(p, "#35402c", "#04070d"); k.beginPath(); k.ellipse(b[0], b[1] - r * 0.4, r * 1.2, r * 0.6, 0, 0, TAU); k.fill(); } // median shrubs
  // gantry far ahead (blank green board)
  { const a = prj(HR, -2.4, 6.5, 120), b = prj(HR, 5.8, 6.5, 120), f0 = prj(HR, -2.4, 0, 120), f1 = prj(HR, 5.8, 0, 120); k.strokeStyle = pc(p, "#2a2622", "#04060c"); k.lineWidth = 2; k.beginPath(); k.moveTo(f0[0], f0[1]); k.lineTo(a[0], a[1]); k.lineTo(b[0], b[1]); k.lineTo(f1[0], f1[1]); k.stroke(); k.fillStyle = pc(p, "#4f7a5a", "#0a1f1a"); k.fillRect(a[0] + 8, a[1] - 2, (b[0] - a[0]) * 0.55, 14); }
}
function hkGlassDust(k: C2, p: Pal) {
  k.save(); poly(k, WS); k.clip();
  const sg = k.createLinearGradient(0, 150, 0, 260); sg.addColorStop(0, pc(p, "rgba(60,80,90,0.55)", "rgba(6,20,30,0.7)")); sg.addColorStop(1, "rgba(0,0,0,0)"); k.fillStyle = sg; k.fillRect(0, 150, 1080, 110); // tint strip
  for (let i = 0; i < 260; i++) { const x = 40 + hash(i * 2.9) * 1000, y = 160 + Math.pow(hash(i * 4.3), 0.6) * 870; k.fillStyle = pc(p, `rgba(240,232,214,${0.18 + 0.2 * hash(i)})`, `rgba(120,140,170,${0.12 + 0.12 * hash(i)})`); k.beginPath(); k.arc(x, y, 0.8 + 1.6 * hash(i * 9.1), 0, TAU); k.fill(); }
  k.strokeStyle = pc(p, "rgba(240,232,214,0.12)", "rgba(110,130,160,0.1)"); k.lineWidth = 2; for (const [cx, r] of [[300, 640], [800, 660]] as [number, number][]) { k.beginPath(); k.arc(cx, 1120, r, Math.PI * 1.16, Math.PI * 1.84); k.stroke(); } // wiper arcs
  const rg = k.createLinearGradient(0, 940, 0, 1034); rg.addColorStop(0, "rgba(0,0,0,0)"); rg.addColorStop(1, pc(p, "rgba(200,190,170,0.18)", "rgba(60,74,100,0.22)")); k.fillStyle = rg; k.fillRect(0, 940, 1080, 94); // dash reflection
  k.fillStyle = pc(p, "rgba(230,224,210,0.5)", "rgba(40,52,76,0.6)"); rr(k, 700, 180, 46, 34, 4); k.fill(); // blank toll tag behind the mirror
  k.restore();
  k.strokeStyle = pc(p, "#141210", "#010205"); k.lineWidth = 7; k.beginPath(); k.moveTo(120, 1026); k.lineTo(470, 1004); k.moveTo(600, 1022); k.lineTo(960, 1000); k.stroke(); // wipers resting
  k.lineWidth = 3; k.beginPath(); k.moveTo(130, 1020); k.lineTo(460, 999); k.moveTo(610, 1016); k.lineTo(950, 995); k.stroke();
}
function hkCabin(k: C2, p: Pal) {
  const trim = pc(p, "#3a3734", "#05070d"), trim2 = pc(p, "#2a2826", "#03050a"), dash = pc(p, "#33302c", "#04060c");
  // roof liner + pillars (everything outside the windscreen)
  k.fillStyle = pc(p, "#57524a", "#070a13"); k.beginPath(); k.moveTo(-150, -150); k.lineTo(1230, -150); k.lineTo(1230, 1100); k.lineTo(1050, 1034); k.lineTo(915, 150); k.lineTo(165, 150); k.lineTo(30, 1034); k.lineTo(-150, 1100); k.closePath(); k.fill();
  k.fillStyle = trim; poly(k, [[-150, 60], [175, 140], [40, 1040], [-150, 1100]]); k.fill(); poly(k, [[1230, 60], [905, 140], [1040, 1040], [1230, 1100]]); k.fill();
  k.strokeStyle = LINE(p, 0.5); k.lineWidth = 2; k.beginPath(); k.moveTo(175, 140); k.lineTo(40, 1040); k.moveTo(905, 140); k.lineTo(1040, 1040); k.moveTo(-150, 120); k.quadraticCurveTo(540, 40, 1230, 120); k.stroke();
  // sun visors folded up, dome light console
  k.fillStyle = pc(p, "#625c52", "#090d18"); rr(k, 190, 120, 300, 70, 16); k.fill(); rr(k, 590, 120, 300, 70, 16); k.fill();
  k.strokeStyle = LINE(p, 0.45); k.lineWidth = 2; k.setLineDash([6, 5]); rr(k, 200, 128, 280, 54, 12); k.stroke(); rr(k, 600, 128, 280, 54, 12); k.stroke(); k.setLineDash([]);
  k.fillStyle = trim2; rr(k, 470, 20, 140, 70, 14); k.fill(); k.fillStyle = pc(p, "#7a7468", "#141c2e"); rr(k, 490, 34, 100, 40, 8); k.fill();
  // dashboard
  k.fillStyle = dash; k.beginPath(); k.moveTo(-150, 1070); k.quadraticCurveTo(540, 990, 1230, 1070); k.lineTo(1230, 2070); k.lineTo(-150, 2070); k.closePath(); k.fill();
  const dg = k.createLinearGradient(0, 1000, 0, 1300); dg.addColorStop(0, pc(p, "rgba(255,250,235,0.1)", "rgba(80,100,140,0.08)")); dg.addColorStop(1, "rgba(0,0,0,0)"); k.fillStyle = dg; k.fillRect(-150, 1000, 1380, 300);
  k.strokeStyle = LINE(p, 0.4); k.lineWidth = 2; k.beginPath(); for (let i = 0; i < 16; i++) { const x = 250 + i * 36; k.moveTo(x, 1031 - 0.0001 * (x - 540) ** 2 + 6); k.lineTo(x + 24, 1031 - 0.0001 * (x - 516) ** 2 + 6); } k.stroke(); // defrost slots
  k.beginPath(); k.moveTo(-150, 1150); k.quadraticCurveTo(540, 1080, 1230, 1150); k.stroke(); // dash seam
  // tissue box (left), a parking ticket on the dash
  k.fillStyle = pc(p, "#a49a86", "#141c2c"); poly(k, [[110, 1046], [290, 1032], [300, 1084], [116, 1098]]); k.fill(); k.strokeStyle = p.ink; k.lineWidth = 2; k.stroke();
  k.fillStyle = pc(p, "#f2eee4", "#3a4a68"); k.beginPath(); k.moveTo(180, 1042); k.quadraticCurveTo(200, 1000, 214, 1030); k.quadraticCurveTo(232, 1012, 236, 1038); k.fill();
  k.strokeStyle = LINE(p, 0.5); k.lineWidth = 1.5; k.beginPath(); for (let i = 0; i < 5; i++) { k.moveTo(124 + i * 34, 1086 - i * 2.4); k.lineTo(140 + i * 34, 1060 - i * 2.4); } k.stroke();
  k.save(); k.translate(338, 1052); k.rotate(-0.09); k.fillStyle = pc(p, "#ebe3cf", "#2a364e"); k.fillRect(0, 0, 70, 22); k.fillStyle = pc(p, "#6a6050", "#0c1220"); for (let i = 0; i < 4; i++) k.fillRect(6, 4 + i * 4.5, 30 + 20 * hash(i), 2); k.restore();
  // centre stack: two vents, clock, hazard button, A/C knobs
  for (const vx of [355, 595]) { k.fillStyle = trim2; rr(k, vx, 1205, 130, 74, 14); k.fill(); k.strokeStyle = LINE(p, 0.5); k.lineWidth = 3; k.beginPath(); for (let i = 1; i < 6; i++) { k.moveTo(vx + 10, 1205 + i * 12.3); k.lineTo(vx + 120, 1205 + i * 12.3); } k.stroke(); k.fillStyle = pc(p, "#6a645a", "#121a2c"); rr(k, vx + 56, 1236, 18, 12, 4); k.fill(); }
  k.fillStyle = trim2; rr(k, 470, 1290, 140, 56, 10); k.fill();
  k.fillStyle = trim2; for (const [x, r] of [[400, 32], [540, 38], [680, 32]] as [number, number][]) { k.beginPath(); k.arc(x, 1420, r, 0, TAU); k.fill(); k.strokeStyle = LINE(p, 0.5); k.lineWidth = 2; k.beginPath(); k.arc(x, 1420, r * 0.7, 0, TAU); k.moveTo(x, 1420 - r * 0.7); k.lineTo(x, 1420 - r * 0.25); k.stroke(); }
  k.strokeStyle = LINE(p, 0.35); k.lineWidth = 2; rr(k, 330, 1180, 420, 300, 30); k.stroke();
  // console + coin tray (bottom, background), gear lever
  k.fillStyle = trim2; rr(k, 380, 1560, 320, 520, 40); k.fill(); k.fillStyle = pc(p, "#24221f", "#020409"); rr(k, 410, 1600, 140, 80, 12); k.fill();
  for (let i = 0; i < 7; i++) { k.fillStyle = pc(p, i % 2 ? "#c0b8a0" : "#a89060", "#2a3450"); k.beginPath(); k.ellipse(430 + hash(i * 3.3) * 100, 1620 + hash(i * 5.1) * 44, 11, 8, hash(i) * 3, 0, TAU); k.fill(); }
  k.fillStyle = pc(p, "#1e1c1a", "#020308"); k.beginPath(); k.ellipse(620, 1700, 34, 26, 0, 0, TAU); k.fill(); k.fillRect(608, 1700, 24, 300);
  // instrument hood + steering wheel (right-hand drive), blurred-dark foreground
  k.fillStyle = trim2; k.beginPath(); k.moveTo(760, 1150); k.quadraticCurveTo(960, 1060, 1230, 1120); k.lineTo(1230, 1260); k.lineTo(760, 1260); k.fill();
  k.fillStyle = pc(p, "#141210", "#010205"); rr(k, 790, 1160, 400, 110, 30); k.fill();
  k.strokeStyle = pc(p, "#1a1816", "#010205"); k.lineWidth = 64; k.beginPath(); k.arc(1000, 1560, 340, Math.PI * 1.02, Math.PI * 1.98); k.stroke();
  k.lineWidth = 46; k.beginPath(); k.moveTo(700, 1640); k.lineTo(1000, 1600); k.lineTo(1230, 1640); k.stroke();
  k.fillStyle = pc(p, "#1a1816", "#010205"); k.beginPath(); k.ellipse(1000, 1600, 130, 100, 0, 0, TAU); k.fill();
  k.strokeStyle = LINE(p, 0.35); k.lineWidth = 2; k.beginPath(); k.arc(1000, 1560, 372, Math.PI * 1.05, Math.PI * 1.6); k.stroke();
  // ignition slot
  k.fillStyle = trim2; k.beginPath(); k.arc(760, 1380, 22, 0, TAU); k.fill();
}
/** the job request screen (DARK pass only). ring = ring-in pulse, pin = drop-off pin highlight */
function jobScreen(c: C2, t: number, ring: number, pin: number) {
  const { x, y, w, h } = SCR, br = clamp(0.86 + 0.06 * Math.sin(t * 3.1) + 0.14 * ring);
  const A = (a: number) => (a * br).toFixed(3), ACC = (a: number) => `rgba(32,178,140,${A(a)})`;
  c.save(); rr(c, x, y, w, h, 18); c.clip();
  c.fillStyle = `rgb(${Math.round(12 * br)},${Math.round(17 * br)},${Math.round(23 * br)})`; c.fillRect(x, y, w, h);
  // status bar
  txt(c, "12:04", x + 16, y + 13, 10.5, `rgba(235,240,245,${A(0.9)})`, "left", 700);
  c.fillStyle = `rgba(235,240,245,${A(0.85)})`; for (let i = 0; i < 4; i++) c.fillRect(x + w - 62 + i * 5, y + 17 - i * 2.5, 3, 3 + i * 2.5); rr(c, x + w - 34, y + 8, 20, 10, 2); c.fill(); c.fillRect(x + w - 14, y + 11, 2, 4);
  // header: TEMPAHAN BARU + pulsing ring
  const hy = y + 28; c.fillStyle = ACC(0.9); rr(c, x + 8, hy, w - 16, 44, 10); c.fill();
  const iq = fmod(t * 1.1, 1); c.strokeStyle = `rgba(255,255,255,${A((1 - iq) * (0.6 + 0.4 * ring))})`; c.lineWidth = 2; c.beginPath(); c.arc(x + 29, hy + 22, 9 + 13 * iq, 0, TAU); c.stroke();
  c.fillStyle = `rgba(255,255,255,${A(0.95)})`; c.beginPath(); c.arc(x + 29, hy + 22, 9, 0, TAU); c.fill(); c.fillStyle = ACC(1); c.beginPath(); c.moveTo(x + 25, hy + 17); c.lineTo(x + 34, hy + 22); c.lineTo(x + 25, hy + 27); c.fill();
  txt(c, "TEMPAHAN BARU", x + 45, hy + 16, 12.5, `rgba(255,255,255,${A(1)})`, "left", 800);
  txt(c, "Permintaan perjalanan", x + 45, hy + 32, 9, `rgba(235,255,248,${A(0.85)})`, "left", 600);
  // map
  const my = MAP.y, mh = MAP.h; c.fillStyle = `rgba(26,33,43,${A(1)})`; c.fillRect(x, my, w, mh);
  c.fillStyle = `rgba(34,43,55,${A(1)})`; for (let i = 0; i < 26; i++) c.fillRect(x + hash(i * 3.7) * w, my + hash(i * 5.9) * mh, 14 + 16 * hash(i), 9 + 10 * hash(i * 2.2));
  c.strokeStyle = `rgba(28,58,92,${A(1)})`; c.lineWidth = 13; c.beginPath(); c.moveTo(x - 10, my + 60); c.bezierCurveTo(x + 60, my + 40, x + 110, my + 120, x + w + 10, my + 96); c.stroke(); // the river
  c.strokeStyle = `rgba(58,70,86,${A(1)})`; c.lineWidth = 2.5; c.beginPath();
  for (let i = 0; i < 6; i++) { c.moveTo(x, my + 12 + i * 28); c.lineTo(x + w, my + 4 + i * 30); c.moveTo(x + 14 + i * 36, my); c.lineTo(x + 4 + i * 38, my + mh); } c.stroke();
  c.strokeStyle = `rgba(84,98,116,${A(1)})`; c.lineWidth = 5; c.beginPath(); c.moveTo(x, my + mh - 20); c.quadraticCurveTo(x + 100, my + 70, x + w, my + 30); c.stroke();
  // route line + moving highlight
  const route = () => { c.beginPath(); c.moveTo(PIN_A[0], PIN_A[1]); c.bezierCurveTo(PIN_A[0] + 40, PIN_A[1] - 10, PIN_A[0] + 10, PIN_A[1] - 70, PIN_A[0] + 70, PIN_A[1] - 60); c.bezierCurveTo(PIN_A[0] + 120, PIN_A[1] - 50, HOOK_PIN[0] - 50, HOOK_PIN[1] + 30, HOOK_PIN[0], HOOK_PIN[1] + 6); };
  c.strokeStyle = ACC(1); c.lineWidth = 4.5; route(); c.stroke();
  c.strokeStyle = `rgba(230,255,246,${A(0.85)})`; c.lineWidth = 2.5; c.setLineDash([12, 150]); c.lineDashOffset = -t * 70; route(); c.stroke(); c.setLineDash([]); c.lineDashOffset = 0;
  // pick-up pin (green) + drop-off pin (red, with a small headstone icon)
  c.fillStyle = ACC(1); c.beginPath(); c.arc(PIN_A[0], PIN_A[1], 8, 0, TAU); c.fill(); c.fillStyle = `rgba(255,255,255,${A(1)})`; c.beginPath(); c.arc(PIN_A[0], PIN_A[1], 3, 0, TAU); c.fill();
  const [dx, dy] = HOOK_PIN, pq = fmod(t * 0.9, 1);
  c.strokeStyle = `rgba(240,70,60,${A((1 - pq) * (0.25 + 0.75 * pin))})`; c.lineWidth = 2 + 2 * pin; c.beginPath(); c.ellipse(dx, dy + 6, 8 + 26 * pq, (8 + 26 * pq) * 0.5, 0, 0, TAU); c.stroke();
  c.fillStyle = `rgba(226,56,48,${A(1)})`; c.beginPath(); c.moveTo(dx, dy + 6); c.bezierCurveTo(dx - 14, dy - 10, dx - 12, dy - 24, dx, dy - 24); c.bezierCurveTo(dx + 12, dy - 24, dx + 14, dy - 10, dx, dy + 6); c.fill();
  c.fillStyle = `rgba(255,255,255,${A(1)})`; c.beginPath(); c.moveTo(dx - 4.5, dy - 6); c.lineTo(dx - 4.5, dy - 13); c.arc(dx, dy - 13, 4.5, Math.PI, 0); c.lineTo(dx + 4.5, dy - 6); c.closePath(); c.fill(); c.fillRect(dx - 6.5, dy - 6.5, 13, 2);
  txt(c, "Bintawa", dx + 14, dy - 14, 8.5, `rgba(200,210,222,${A(0.8)})`, "left", 600); txt(c, "Samarahan", PIN_A[0] + 12, PIN_A[1] + 10, 8.5, `rgba(200,210,222,${A(0.8)})`, "left", 600);
  // trip row
  const ty = my + mh + 14; txt(c, "12.8 km · 21 min", x + 12, ty, 9.5, `rgba(170,182,196,${A(1)})`, "left", 600); txt(c, "RM 21.40", x + w - 12, ty, 11.5, `rgba(255,255,255,${A(1)})`, "right", 800);
  c.fillStyle = `rgba(60,70,84,${A(1)})`; c.fillRect(x + 10, ty + 11, w - 20, 1);
  // card: AMBIL / HANTAR
  const cy = ty + 18;
  c.fillStyle = ACC(1); c.beginPath(); c.arc(x + 17, cy + 10, 4.5, 0, TAU); c.fill();
  txt(c, "AMBIL", x + 29, cy + 6, 8.5, `rgba(160,172,186,${A(1)})`, "left", 700); txt(c, "Bulatan Pusat Jantung", x + 29, cy + 21, 11.8, `rgba(255,255,255,${A(1)})`, "left", 800);
  c.strokeStyle = `rgba(120,132,146,${A(1)})`; c.lineWidth = 1.5; c.setLineDash([2, 3]); c.beginPath(); c.moveTo(x + 17, cy + 17); c.lineTo(x + 17, cy + 44); c.stroke(); c.setLineDash([]);
  c.fillStyle = `rgba(226,56,48,${A(1)})`; c.fillRect(x + 12.5, cy + 45, 9, 9);
  const hl = 0.35 * pin; if (hl > 0.01) { c.fillStyle = `rgba(226,56,48,${A(hl * (0.6 + 0.4 * Math.sin(t * 6)))})`; rr(c, x + 6, cy + 38, w - 12, 34, 6); c.fill(); }
  txt(c, "HANTAR", x + 29, cy + 46, 8.5, `rgba(160,172,186,${A(1)})`, "left", 700); txt(c, "Tanah Perkuburan", x + 29, cy + 61, 11.8, `rgba(255,255,255,${A(1)})`, "left", 800);
  // accept button with a countdown fill
  const by = y + h - 40, cd = clamp(0.62 - 0.035 * (t + 5)); c.fillStyle = `rgba(20,110,88,${A(1)})`; rr(c, x + 10, by, w - 20, 30, 15); c.fill();
  c.save(); rr(c, x + 10, by, w - 20, 30, 15); c.clip(); c.fillStyle = ACC(1); c.fillRect(x + 10, by, (w - 20) * (0.3 + 0.7 * cd), 30); c.restore();
  txt(c, "TERIMA", x + w / 2, by + 15.5, 13, `rgba(255,255,255,${A(1)})`, "center", 900);
  // screen glare
  const gg = c.createLinearGradient(x, y, x + w, y + h); gg.addColorStop(0, "rgba(255,255,255,0.07)"); gg.addColorStop(0.4, "rgba(255,255,255,0)"); gg.addColorStop(1, "rgba(255,255,255,0.03)"); c.fillStyle = gg; c.fillRect(x, y, w, h);
  c.restore();
}
/** THE LOOP FRAME: inside the car at night, phone on the dashboard mount with the job request; Kuching road flowing through the
 *  out-of-focus windscreen, lamps sweeping, the rear-view mirror showing only the empty dark back. Pure function of t (any sign). */
export function drawHookPhone(c: C2, p: Pal, L: (d: number) => void, t: number, u = 0) {
  void u; const ring = ringAt(t), pin = pinAt(t), sw = sweepAt(t);
  // outside (blurred cache + live flow), clipped to the windscreen
  L(0.4); c.save(); poly(c, WS); c.clip();
  cachedBlur(c, p, "h15_hk_out", -150, 100, 1380, 980, 0.5, 3, (k) => hkOutside(k, p));
  flowLane(c, p, HR, t, HK_SPEED, 1.6); flowLane(c, p, HR, t, HK_SPEED, 8.9, { dir: 1, studs: false });
  if (DK(p)) {
    // car ahead (tail lights), a motorbike, oncoming headlights on the other carriageway, a far traffic light
    const za = 26 + 3 * Math.sin(t * 0.31); for (const s of [-0.72, 0.72]) { const q = prj(HR, 0.2 + s, 0.85, za); glowDot(c, q[0], q[1], 26, 0.75, "255,60,46"); }
    const zm = 18 + fmod(t * 1.6 + 5, 30); const mq = prj(HR, 3.4, 0.9, zm); glowDot(c, mq[0], mq[1], 16, 0.65 * clamp(1.4 - zm / 48), "255,70,50");
    for (let k = 0; k < 3; k++) { const z = 3 + fmod(140 - t * 28 + k * 52, 150); for (const s of [-0.7, 0.7]) { const q = prj(HR, 10.6 + s, 0.7, z); glowDot(c, q[0], q[1], clamp(1800 / z, 6, 160), 0.8 * clamp(1.3 - z / 150), "245,248,255"); } }
    const tl = prj(HR, -2.6, 5.5, 160); glowDot(c, tl[0], tl[1], 14, 0.9, fmod(t, 12) < 8 ? "255,60,40" : "80,255,140");
  }
  flowLamps(c, p, HR, t, HK_SPEED, [[-3.3, 0, 1.7], [6.25, 16.5, -1.6], [6.25, 16.5, 1.6]], { spacing: 33 });
  if (DK(p)) for (let i = 0; i < 9; i++) { // big soft bokeh discs (out of focus city lights drifting with the turn of the road)
    const bx = fmod(hash(i * 3.3) * 1300 + t * (6 + 5 * hash(i)), 1300) - 110, by = 380 + hash(i * 7.1) * 520, r = 34 + 46 * hash(i * 2.2);
    const col = i % 3 === 0 ? "255,190,120" : i % 3 === 1 ? "235,240,255" : "255,120,90"; c.fillStyle = `rgba(${col},${0.05 + 0.05 * Math.sin(t * 0.7 + i)})`; c.beginPath(); c.arc(bx, by, r, 0, TAU); c.fill(); c.strokeStyle = `rgba(${col},0.07)`; c.lineWidth = 2; c.stroke();
  }
  c.restore();
  L(0.9); cached(c, p, "h15_hk_glass", -150, 100, 1380, 1000, 0.5, (k) => hkGlassDust(k, p));
  if (DK(p) && sw > 0.01) { c.save(); poly(c, WS); c.clip(); glowDot(c, lerp(100, 980, fmod(t / LAMP_PER, 1)), 200, 380, 0.12 * sw, "255,170,90"); c.restore(); }
  // cabin (cached) + live: mirror glass (empty back), air freshener, clock, cluster, keychain
  L(1); cached(c, p, "h15_hk_cabin", -150, -150, 1380, 2220, 0.5, (k) => hkCabin(k, p));
  c.fillStyle = pc(p, "#2a2826", "#03050a"); c.fillRect(530, 150, 20, 42); rr(c, 362, 186, 356, 104, 30); c.fill();
  mirrorGlass(c, p, 374, 196, 332, 84, t, HK_SPEED, sw);
  airTree(c, p, 540, 290, 46, t);
  keychain(c, p, 760, 1380, 34, t);
  if (DK(p)) {
    txt(c, "12:04", 540, 1318, 30, "rgba(120,255,190,0.85)", "center", 700); glowDot(c, 540, 1318, 70, 0.18, "120,255,190");
    glowDot(c, 900, 1214, 60, 0.32, "150,200,255"); glowDot(c, 1080, 1214, 60, 0.32, "150,200,255"); c.strokeStyle = "rgba(170,215,255,0.55)"; c.lineWidth = 3;
    for (const [x0, a] of [[900, 0.6 + 0.04 * Math.sin(t * 0.8)], [1080, 0.3]] as [number, number][]) { c.beginPath(); c.arc(x0, 1220, 40, Math.PI * 0.8, Math.PI * 2.2); c.stroke(); const an = Math.PI * (0.8 + 1.4 * a); c.beginPath(); c.moveTo(x0, 1220); c.lineTo(x0 + Math.cos(an) * 34, 1220 + Math.sin(an) * 34); c.stroke(); }
    c.fillStyle = "rgba(255,70,60,0.8)"; c.beginPath(); c.moveTo(540, 1366); c.lineTo(552, 1386); c.lineTo(528, 1386); c.fill();
    for (let i = 0; i < 7; i++) { const g = Math.pow(pos(Math.sin(t * 0.9 + i * 2.1)), 8); glowDot(c, 430 + hash(i * 3.3) * 100, 1620 + hash(i * 5.1) * 44, 10, 0.4 * g, "255,240,210"); } // coin glints
  }
  // phone on its mount (vibrates at the ring-in), screen (dark pass only), glow
  L(1.1);
  const vx = 2.2 * Math.sin(t * 92) * clamp(ring), px = PH.x + vx;
  c.fillStyle = pc(p, "#1c1a18", "#020308"); c.fillRect(530, PH.y + PH.h - 6, 20, 70); c.beginPath(); c.ellipse(540, 1068, 44, 13, 0, 0, TAU); c.fill();
  c.fillRect(px - 10, 890, 14, 70); c.fillRect(px + PH.w - 4, 890, 14, 70);
  c.fillStyle = pc(p, "#24221f", "#05070d"); rr(c, px, PH.y, PH.w, PH.h, 28); c.fill(); c.strokeStyle = pc(p, "#5a554c", "#18223a"); c.lineWidth = 2.5; c.stroke();
  c.fillStyle = "#000"; rr(c, px + 10, SCR.y, SCR.w, SCR.h, 18); c.fill();
  if (DK(p)) {
    glowDot(c, 540 + vx, 925, 360 + 80 * ring, 0.1 + 0.05 * Math.sin(t * 3.1) + 0.42 * ring, "150,205,240");
    c.save(); c.translate(vx, 0); jobScreen(c, t, ring, pin); c.restore();
    c.fillStyle = "#000"; rr(c, px + PH.w / 2 - 22, PH.y + 6, 44, 10, 5); c.fill();
  }
  // dust motes in the screen light (both passes faint)
  for (let i = 0; i < 18; i++) { const a = t * 0.12 + i * 1.9, mx = 540 + 190 * Math.sin(a + i) * hash(i * 2.3), my = 900 + 160 * Math.cos(a * 0.8 + i * 1.3) * hash(i * 4.1); c.fillStyle = pc(p, "rgba(255,250,235,0.35)", "rgba(170,205,235,0.3)"); c.beginPath(); c.arc(mx, my, 1.2 + hash(i) * 1.4, 0, TAU); c.fill(); }
}
export function hookLights(t: number): Light[] {
  const ring = ringAt(t), sw = sweepAt(t), b = 0.94 + 0.04 * Math.sin(t * 3.1);
  return [
    spot(540, 925, 560, (0.5 + 0.25 * ring) * b, SCREEN), spot(540, 560, 780, 0.26, SODIUM), spot(990, 1220, 260, 0.2, COOL),
    spot(lerp(-100, 1180, fmod(t / LAMP_PER, 1)), 260, 700, 0.3 * sw, SODIUM), spot(540, 1320, 160, 0.12, [120, 255, 190]),
    spot(540, 1700, 700, 0.08, MOON),
  ];
}
function hookShot(): Shot {
  return {
    name: "hook", a: HA, b: HB, dust: 0.3,
    draw: (c, p, u, t, L) => drawHookPhone(c, p, L, t, u),
    lights: (_u, t) => hookLights(t),
    amb: () => HOOK_AMB,
    cam: (_u, t) => ({
      z: move(t, HA, KUBUR - 0.15, HOOK_CAM0.z, 1.15) + move(t, KUBUR - 0.15, HB, 0, 0.95),
      cx: move(t, KUBUR - 0.15, HB, HOOK_CAM0.cx, HOOK_PIN[0] - 10),
      cy: move(t, HA, KUBUR - 0.15, HOOK_CAM0.cy, 940) + move(t, KUBUR - 0.15, HB, 0, HOOK_PIN[1] + 40 - 940), rot: 0,
    }),
  };
}

// ================================================================== 2 WOMAN: the heart-centre roundabout at night; car at the kerb under a sodium lamp → [wanita] the rear door shuts on its
// own weight (dark empty interior) → [baju] close on the driver's eyes lifting to the rear-view mirror (mirror turned away) → [langsung] the car drives off.
const [WA, WB] = SHOT_RANGE("woman"), WANITA = CUE("wanita"), BAJU = CUE("baju"), BERTUDUNG = CUE("bertudung"), LANGSUNG = CUE("langsung");
const W_EYE = snap(BAJU), W_OFF = snap(LANGSUNG);
const CAR = { x: 560, y: 1120, L: 560 }, LAMP_W: P2 = [790, 436];
const doorAt = (t: number) => 1 - settle(t, WANITA - 0.05, WANITA + 0.5, 0, 1, 0.04);
const thunk = WANITA + 0.44;
const rockAt = (t: number) => (t < thunk ? 0 : 2.4 * Math.exp(-(t - thunk) / 0.28) * Math.sin((t - thunk) * 22));
const carXW = (t: number) => CAR.x - 1150 * Math.pow(clamp((t - LANGSUNG - 0.05) / 0.85), 2.1);
const hazard = (t: number) => (t < LANGSUNG ? (fmod(t, 0.8) < 0.4 ? 1 : 0) * 0.85 + 0.15 * Math.sin(t) * 0 : 0);
function wmBack(k: C2, p: Pal) {
  const g = k.createLinearGradient(0, -150, 0, 900); g.addColorStop(0, pc(p, "#5a5a66", "#02050d")); g.addColorStop(0.7, pc(p, "#86786e", "#111628")); g.addColorStop(1, pc(p, "#a88c74", "#24202e")); k.fillStyle = g; k.fillRect(-150, -150, 1380, 1060);
  for (let i = 0; i < 90; i++) { k.fillStyle = pc(p, "rgba(250,246,236,0.4)", "rgba(200,212,240,0.55)"); k.fillRect(-150 + hash(i * 5.7) * 1380, -150 + hash(i * 2.3) * 620, 1.6, 1.6); }
  // far trees + the hospital: long modern block, glass atrium, wings; lit window grid
  for (let i = 0; i < 30; i++) { const x = -150 + i * 48, r = 40 + 30 * hash(i); k.fillStyle = pc(p, "#3a4034", "#04070e"); k.beginPath(); k.ellipse(x, 860 - r * 0.6, r, r * 0.8, 0, 0, TAU); k.fill(); }
  const blocks: [number, number, number, number][] = [[90, 560, 330, 300], [640, 540, 380, 320], [400, 470, 260, 390]];
  for (const [x, y, w, h] of blocks) {
    k.fillStyle = pc(p, "#b8ae9c", "#0c1222"); k.fillRect(x, y, w, h); k.fillStyle = pc(p, "#9a907e", "#090e1c"); k.fillRect(x, y, w, 14);
    const atr = x === 400;
    for (let r = 0; r < Math.floor((h - 40) / 34); r++) for (let q = 0; q < Math.floor(w / (atr ? 26 : 22)); q++) {
      const wx = x + 8 + q * (atr ? 26 : 22), wy = y + 28 + r * 34, hh = hash(wx * 0.37 + wy * 1.13);
      k.fillStyle = atr ? pc(p, "#8a9aa0", "#1a2a44") : hh < 0.46 ? pc(p, "#f2e8c8", "#d8e4f0") : hh < 0.56 ? pc(p, "#f0d8a0", "#e2b470") : pc(p, "#6e6a60", "#070b16");
      k.fillRect(wx, wy, atr ? 20 : 15, atr ? 30 : 20);
    }
    k.strokeStyle = p.ink; k.lineWidth = 2; k.strokeRect(x, y, w, h);
  }
  k.fillStyle = pc(p, "#cfc6b4", "#101830"); poly(k, [[380, 846], [680, 846], [700, 870], [360, 870]]); k.fill(); // entrance canopy
  k.fillStyle = pc(p, "#6a6458", "#060a14"); k.fillRect(-150, 862, 1380, 50); // far road
  // the roundabout island: kerb stripes, grass, a low sign wall "PUSAT JANTUNG", shrubs; palms (trunks; fronds live)
  k.fillStyle = pc(p, "#6f7a56", "#08101a"); k.beginPath(); k.ellipse(200, 950, 330, 44, 0, 0, TAU); k.fill();
  for (let i = 0; i < 28; i++) { const a = Math.PI * (0.05 + 0.9 * (i / 27)), x = 200 + Math.cos(a) * 330, y = 950 + Math.sin(a) * 44; k.fillStyle = i % 2 ? pc(p, "#f0ebe0", "#3a4560") : pc(p, "#1a1814", "#020308"); k.beginPath(); k.ellipse(x, y, 13, 5, 0, 0, TAU); k.fill(); }
  for (let i = 0; i < 18; i++) { const x = -60 + hash(i * 2.2) * 520, y = 925 + hash(i * 4.4) * 30, r = 16 + 14 * hash(i); k.fillStyle = pc(p, "#4e5a3a", "#050a12"); k.beginPath(); k.ellipse(x, y, r, r * 0.6, 0, 0, TAU); k.fill(); }
  k.fillStyle = pc(p, "#d8cfbc", "#141c30"); k.fillRect(40, 880, 300, 50); k.fillStyle = pc(p, "#a49a86", "#0c1222"); k.fillRect(40, 922, 300, 8); k.strokeStyle = p.ink; k.lineWidth = 2; k.strokeRect(40, 880, 300, 50);
  k.font = FONT(25, 900); k.textAlign = "center"; k.textBaseline = "middle"; k.fillStyle = pc(p, "#1e2a5a", "#c8d6f0"); k.fillText("PUSAT JANTUNG", 190, 902);
  k.strokeStyle = pc(p, "#d64a3a", "#5a2a3a"); k.lineWidth = 3; k.beginPath(); k.moveTo(56, 902); k.lineTo(64, 902); k.lineTo(68, 892); k.lineTo(73, 912); k.lineTo(77, 902); k.lineTo(84, 902); k.stroke(); // heart-line logo
  const palmTr = (x: number, y: number, h: number, lean: number) => { k.strokeStyle = pc(p, "#8a7e6a", "#0a0f1c"); k.lineWidth = 12; k.beginPath(); k.moveTo(x, y); k.quadraticCurveTo(x + lean * 0.4, y - h * 0.5, x + lean, y - h); k.stroke(); k.strokeStyle = LINE(p, 0.4); k.lineWidth = 1.5; k.beginPath(); for (let i = 0; i < 18; i++) { const q = i / 18, qx = x + lean * q * q, qy = y - h * q; k.moveTo(qx - 6, qy); k.lineTo(qx + 6, qy - 3); } k.stroke(); };
  for (const [x, y, h, l] of PALMS_W) palmTr(x, y, h, l);
  // pavement behind the car, kerb (painted black/white), drain, road
  k.fillStyle = pc(p, "#c4baa6", "#0e1424"); k.fillRect(-150, 990, 1380, 72);
  k.strokeStyle = pc(p, "rgba(60,50,40,0.4)", "rgba(0,0,0,0.4)"); k.lineWidth = 1.5; k.beginPath(); for (let i = 0; i < 30; i++) { k.moveTo(-150 + i * 50, 990); k.lineTo(-160 + i * 50, 1062); } k.stroke();
  for (let i = 0; i < 28; i++) { k.fillStyle = i % 2 ? pc(p, "#efe9dc", "#3a4560") : pc(p, "#1a1814", "#020308"); k.fillRect(-150 + i * 50, 1062, 50, 16); }
  k.fillStyle = pc(p, "#57524a", "#0a0d16"); k.fillRect(-150, 1078, 1380, 1000);
  k.fillStyle = pc(p, "#d8b440", "#3a3420"); k.fillRect(-150, 1088, 1380, 5);
  k.fillStyle = pc(p, "#2a2622", "#03050a"); for (let i = 0; i < 5; i++) k.fillRect(70 + i * 9, 1066, 5, 10); // drain grate
  k.fillStyle = pc(p, "rgba(236,226,200,0.7)", "rgba(80,90,110,0.5)"); for (let i = 0; i < 6; i++) k.fillRect(-120 + i * 240, 1540, 130, 10);
  k.fillStyle = pc(p, "rgba(30,26,22,0.25)", "rgba(0,0,0,0.25)"); for (let i = 0; i < 160; i++) k.fillRect(-150 + hash(i * 3.1) * 1380, 1100 + hash(i * 6.7) * 900, 2 + hash(i) * 5, 2); // asphalt grit
  k.fillStyle = pc(p, "#4a463e", "#06080e"); k.beginPath(); k.ellipse(180, 1700, 70, 18, 0, 0, TAU); k.fill(); // manhole
  k.fillStyle = pc(p, "rgba(236,228,206,0.55)", "rgba(70,80,100,0.45)"); for (let i = 0; i < 7; i++) { const yy = 1180 + i * 46; poly(k, [[-150, yy], [150 - i * 6, yy], [170 - i * 6, yy + 24], [-150, yy + 24]]); k.fill(); } // zebra crossing (roundabout approach)
  for (let i = 0; i < 9; i++) { k.fillStyle = pc(p, "rgba(20,16,12,0.22)", "rgba(0,0,0,0.3)"); k.beginPath(); k.ellipse(300 + hash(i * 7.7) * 800, 1180 + hash(i * 3.9) * 600, 40 + 50 * hash(i), 10 + 8 * hash(i * 2), 0, 0, TAU); k.fill(); } // oil stains
  k.strokeStyle = pc(p, "rgba(20,16,12,0.25)", "rgba(0,0,0,0.3)"); k.lineWidth = 16; k.beginPath(); k.moveTo(-150, 1300); k.quadraticCurveTo(540, 1250, 1230, 1330); k.moveTo(-150, 1420); k.quadraticCurveTo(540, 1370, 1230, 1450); k.stroke(); // tyre tracks
  k.fillStyle = pc(p, "#e8e0cc", "#2a3450"); rr(k, 130, 1046, 14, 16, 2); k.fill(); // paper cup on the pavement
  // the sodium lamp post
  k.strokeStyle = pc(p, "#3a3630", "#04060c"); k.lineWidth = 14; k.beginPath(); k.moveTo(900, 1050); k.lineTo(900, 470); k.quadraticCurveTo(900, 430, 850, 432); k.lineTo(LAMP_W[0] + 30, 432); k.stroke();
  k.fillStyle = pc(p, "#3a3630", "#04060c"); rr(k, LAMP_W[0] - 36, 426, 70, 16, 6); k.fill(); k.fillRect(884, 1030, 32, 24);
}
const PALMS_W: [number, number, number, number][] = [[60, 950, 430, 20], [250, 958, 500, -26], [420, 946, 360, 30]];
/** the rear door of the kereta() body (same local coords): open amount dr; interior behind it is plain ink: nobody */
function rearDoor(c: C2, p: Pal, x: number, y: number, L: number, d: 1 | -1, dr: number, fill: string) {
  if (dr <= 0.005) return;
  c.save(); c.translate(x, y); c.scale(d * L, L);
  c.fillStyle = "#000"; poly(c, [[-0.3, -0.075], [-0.3, -0.395], [-0.068, -0.398], [-0.068, -0.075]]); c.fill();
  c.fillStyle = pc(p, "#1a1814", "#020308"); c.beginPath(); c.roundRect(-0.27, -0.25, 0.17, 0.12, 0.02); c.fill(); // empty seat edge, dark
  c.save(); c.translate(-0.068, 0); c.scale(1 + 0.25 * dr, 1); c.translate(0.068, 0); // opens toward the camera, hinged at its front edge
  const pts: P2[] = [[-0.3 - 0.06 * dr, -0.075], [-0.3 - 0.06 * dr, -0.4], [-0.068, -0.4], [-0.068, -0.075]];
  c.restore();
  c.save(); c.translate(-0.068, 0); c.scale(1 - 0.85 * dr, 1); c.translate(0.068, 0.004 * dr);
  poly(c, pts); c.fillStyle = fill; c.fill(); c.strokeStyle = LINE(p, 0.9); c.lineWidth = 0.004 / (1 - 0.85 * dr); c.stroke();
  poly(c, [[-0.29, -0.29], [-0.29, -0.392], [-0.08, -0.395], [-0.08, -0.29]]); c.fillStyle = pc(p, "#2e2a26", "#0d1424"); c.fill();
  c.beginPath(); c.moveTo(-0.27, -0.245); c.lineTo(-0.23, -0.245); c.stroke();
  c.restore(); c.restore();
}
function exhaust(c: C2, p: Pal, x: number, y: number, t: number, dir: 1 | -1, amt: number, s = 1) {
  for (let i = 0; i < 7; i++) { const q = fmod(t * 0.7 + i / 7, 1), px = x + dir * q * 90 * s + 10 * Math.sin(t * 1.3 + i), py = y - q * 50 * s - 6 * Math.sin(t + i * 2), r = (10 + 40 * q) * s; c.fillStyle = pc(p, `rgba(230,224,212,${0.16 * (1 - q) * amt})`, `rgba(110,124,150,${0.18 * (1 - q) * amt})`); c.beginPath(); c.arc(px, py, r, 0, TAU); c.fill(); }
}
function wmWide(c: C2, p: Pal, L: (d: number) => void, t: number) {
  L(0.5); cached(c, p, "h15_wm_back", -150, -150, 1380, 2220, 0.5, (k) => wmBack(k, p));
  // live background: elevator light in the atrium, roof beacon, windows fading, clouds, bats, far traffic, palm fronds
  const elev = 470 + 300 * (0.5 + 0.5 * Math.sin(t * 0.35)); if (DK(p)) { glowDot(c, 530, elev, 26, 0.6, "255,240,200"); c.fillStyle = "rgba(255,240,210,0.8)"; c.fillRect(522, elev - 12, 16, 22); glowDot(c, 530, 462, 18, 0.5 + 0.5 * Math.pow(pos(Math.sin(t * 1.7)), 8), "255,60,40"); }
  if (DK(p)) for (let i = 0; i < 6; i++) { const hx = 100 + i * 150, hy = 600 + (i % 3) * 68, a = 0.5 + 0.5 * Math.sin(t * 0.4 + i * 1.9); c.fillStyle = `rgba(230,236,245,${0.6 * a})`; c.fillRect(hx, hy, 15, 20); }
  for (let i = 0; i < 3; i++) { const x = fmod(t * (6 + 2 * i) + i * 520, 1700) - 300, y = 150 + i * 90; c.fillStyle = pc(p, "rgba(90,96,120,0.3)", "rgba(16,22,44,0.5)"); c.beginPath(); c.ellipse(x, y, 180 + 40 * i, 12 + 3 * i, 0, 0, TAU); c.fill(); }
  { const q = fmod((t + 1) / 5.5, 1); bat(c, lerp(-80, 1160, q), 380 - 80 * Math.sin(q * 3), 13, 0.5 + 0.5 * Math.sin(t * 10), pc(p, "#141420", "#020308")); }
  if (DK(p)) { const q = fmod((t + 2) / 4, 1), mx = lerp(1250, -170, q); glowDot(c, mx, 878, 30, 0.8, "245,248,255"); glowDot(c, mx + 30, 882, 16, 0.6, "255,60,40");
    const q2 = fmod((t + 0.4) / 6.2, 1), cx2 = lerp(-160, 1250, q2); glowDot(c, cx2, 892, 18, 0.6, "255,60,40"); glowDot(c, cx2 + 40, 892, 18, 0.6, "255,60,40");
    for (let i = 0; i < 12; i++) glowDot(c, 384 + i * 26, 858, 10, 0.35 + 0.2 * Math.sin(t * 2 + i), "255,226,170"); // canopy downlights
  }
  for (const [x, y, h, l] of PALMS_W) palmFronds(c, p, x + l, y - h, 110, t, x, pc(p, "#4e5a38", "#04080f"));
  // midground: the lamp head + moths, the car, the rear door, hazards, exhaust, headlight glow
  L(1);
  if (DK(p)) { glowDot(c, LAMP_W[0], LAMP_W[1] + 14, 190, 0.6 * flick(t), "255,176,96"); c.fillStyle = "rgba(255,228,170,0.95)"; c.beginPath(); c.ellipse(LAMP_W[0], LAMP_W[1] + 12, 30, 6, 0, 0, TAU); c.fill(); }
  lampMoths(c, p, LAMP_W[0], LAMP_W[1] + 40, 60, 6, t, 4);
  const cx = t < W_OFF ? CAR.x : carXW(t), cy = CAR.y + (t < W_OFF ? rockAt(t) * 0.5 : 0), dr = t < W_OFF ? doorAt(t) : 0;
  c.fillStyle = pc(p, "rgba(26,16,10,0.4)", "rgba(0,0,0,0.5)"); c.beginPath(); c.ellipse(cx, CAR.y + 4, CAR.L * 0.52, 14, 0, 0, TAU); c.fill();
  const body = pc(p, "#8a8e92", "#0d1220");
  kereta(c, p, cx, cy, CAR.L, body, { t, dir: -1, headlight: 1, door: 0 });
  rearDoor(c, p, cx, cy, CAR.L, -1, dr, body);
  const hz = hazard(t);
  if (DK(p)) {
    if (hz > 0) { glowDot(c, cx - CAR.L * 0.49, cy - CAR.L * 0.2, 46, 0.8 * hz, "255,170,60"); glowDot(c, cx + CAR.L * 0.495, cy - CAR.L * 0.25, 46, 0.8 * hz, "255,170,60"); }
    glowDot(c, cx + CAR.L * 0.49, cy - CAR.L * 0.28, 30, 0.55, "255,50,40"); // tail lamp
    glowDot(c, cx - CAR.L * 0.48, cy - CAR.L * 0.21, 70, 0.7, "255,246,226"); // headlamp
  }
  exhaust(c, p, cx + CAR.L * 0.5, cy - 22, t, 1, t < W_OFF ? 1 : 1.6);
  if (DK(p)) for (let i = 0; i < 6; i++) glowDot(c, -55 + i * 240, 1545, 14, 0.4, "255,240,210"); // road studs
  // near life: leaves skittering across the road, a moth near the camera, grit glints
  for (let i = 0; i < 6; i++) { const q = fmod(t * 0.05 + hash(i * 2.2), 1), lx = lerp(-100, 1200, q), ly = 1240 + hash(i * 4.7) * 180 + 6 * Math.sin(t * 2 + i); c.save(); c.translate(lx, ly); c.rotate(t * (1 + hash(i)) + i); c.fillStyle = pc(p, "#7a6040", "#0a0c14"); c.beginPath(); c.ellipse(0, 0, 9, 4, 0, 0, TAU); c.fill(); c.restore(); }
  fogBand(c, p, 1000, 50, lit(p) ? 0.12 : 0.18, t, 2);
  fg(c, p, L, () => { c.beginPath(); c.ellipse(-60, 1820, 200, 120, 0.2, 0, TAU); c.fill(); c.beginPath(); c.ellipse(1150, 1880, 220, 140, -0.2, 0, TAU); c.fill(); }, 10);
}
function wmWideLights(t: number): Light[] {
  const cx = t < W_OFF ? CAR.x : carXW(t), cy = CAR.y, hz = hazard(t), fl = flick(t);
  return [
    spot(LAMP_W[0], LAMP_W[1] + 30, 760, 0.75 * fl, SODIUM), cone(LAMP_W[0], LAMP_W[1] + 20, cx + 40, cy - 60, 300, 0.55 * fl, SODIUM, 0.55),
    spot(530, 690, 650, 0.3, COOL), spot(530, 860, 260, 0.35, WARM),
    cone(cx - CAR.L * 0.48, cy - CAR.L * 0.21, cx - CAR.L * 0.48 - 520, cy + 60, 170, 0.75, HEADLAMP, 0.45),
    spot(cx - CAR.L * 0.49, cy - CAR.L * 0.2, 180, 0.45 * hz, AMBER), spot(cx + CAR.L * 0.495, cy - CAR.L * 0.25, 180, 0.45 * hz, AMBER),
    spot(190, 905, 220, 0.4, WARM), spot(540, 300, 1100, 0.1, MOON),
  ];
}
/** close on the driver's eyes (side view, facing left), lifting to the rear-view mirror whose BACK we see (it is turned away from us) */
const EYE_HEAD = { x: 905, y: 980, s: 1080 };
function wmEyes(c: C2, p: Pal, L: (d: number) => void, t: number) {
  // driver's window behind him: out-of-focus hospital windows + the sodium lamp, hazards blinking on everything
  L(0.6); c.fillStyle = pc(p, "#3e3a36", "#04060d"); c.fillRect(-150, -150, 1380, 2220);
  c.fillStyle = pc(p, "#6a6460", "#0b1428"); poly(c, [[180, 200], [1230, 150], [1230, 1060], [260, 1100]]); c.fill();
  if (DK(p)) { for (let i = 0; i < 26; i++) { const x = 260 + hash(i * 3.3) * 980, y = 240 + hash(i * 6.1) * 700, r = 30 + 40 * hash(i * 2.1); c.fillStyle = i % 4 ? `rgba(220,232,250,${0.1 + 0.05 * Math.sin(t * 0.6 + i)})` : "rgba(255,190,120,0.14)"; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
    glowDot(c, 360, 470, 300, 0.45 * flick(t), "255,170,90"); }
  c.strokeStyle = pc(p, "#24221f", "#020409"); c.lineWidth = 26; poly(c, [[180, 200], [1230, 150], [1230, 1060], [260, 1100]]); c.stroke(); // window frame
  c.fillStyle = pc(p, "#2e2b28", "#03050b"); poly(c, [[-150, 1110], [1230, 1060], [1230, 2070], [-150, 2070]]); c.fill(); // door top
  c.strokeStyle = LINE(p, 0.45); c.lineWidth = 3; c.beginPath(); c.moveTo(-150, 1150); c.lineTo(1230, 1100); c.stroke();
  c.fillStyle = pc(p, "#4a4640", "#070a14"); poly(c, [[-150, -150], [1230, -150], [1230, 130], [-150, 190]]); c.fill(); // roof liner
  // the driver: big side-view head (silhouette + carved features), cap; the eyes lift to the mirror at [baju]→[bertudung]
  L(1);
  const up = sst(W_EYE + 0.25, W_EYE + 0.9, t) * (1 - 0.35 * sst(BERTUDUNG + 0.4, BERTUDUNG + 1.1, t)) + 0.25 * sst(BERTUDUNG - 0.1, BERTUDUNG + 0.3, t) * (1 - sst(BERTUDUNG + 0.9, BERTUDUNG + 1.4, t));
  const bl = Math.max(gs(t - (W_EYE + 1.5), 0.06), gs(t - (BERTUDUNG + 0.95), 0.06));
  const pitch = -0.08 * up + 0.01 * Math.sin(t * 0.8);
  c.fillStyle = p.fig; c.beginPath(); c.moveTo(EYE_HEAD.x - 160, EYE_HEAD.y + 380); c.quadraticCurveTo(EYE_HEAD.x - 40, EYE_HEAD.y + 700, EYE_HEAD.x - 120, 2070); c.lineTo(1230, 2070); c.lineTo(1230, EYE_HEAD.y + 300); c.fill(); // neck + collar
  drawHead(c, EYE_HEAD.x, EYE_HEAD.y, EYE_HEAD.s, p.fig, lookFor(p), { dir: -1, pitch, gaze: 0.2 + 0.8 * up, blink: bl, sway: 0 });
  c.strokeStyle = LINE(p, 0.6); c.lineWidth = 6; c.beginPath(); c.moveTo(EYE_HEAD.x - 120, EYE_HEAD.y + 560); c.quadraticCurveTo(EYE_HEAD.x + 20, EYE_HEAD.y + 640, EYE_HEAD.x + 200, EYE_HEAD.y + 600); c.stroke(); // shirt collar line
  // catchlight in the eye (sodium), hazard rim on the cheek
  const ex = EYE_HEAD.x - 0.37 * (EYE_HEAD.s / 1.115), ey = EYE_HEAD.y - 0.06 * (EYE_HEAD.s / 1.115) - 6 * up;
  if (DK(p)) { glowDot(c, ex - 10, ey - 4, 26 * (1 - bl), 0.8 * (1 - bl), "255,226,180"); c.fillStyle = `rgba(255,240,220,${0.9 * (1 - bl)})`; c.beginPath(); c.arc(ex - 10, ey - 4 - 4 * up, 4.5, 0, TAU); c.fill(); }
  // the rear-view mirror, its BACK to us (turned toward him), out of focus at the top left
  fg(c, p, L, () => { c.fillRect(-40, -150, 26, 320); c.beginPath(); c.roundRect(-150, 150, 520, 170, 60); c.fill(); }, 9);
  c.save(); L(1.6); c.strokeStyle = pc(p, "rgba(228,212,178,0.25)", "rgba(84,104,142,0.25)"); c.lineWidth = 6; c.filter = "blur(4px)"; c.beginPath(); c.roundRect(-150, 150, 520, 170, 60); c.stroke(); c.restore(); c.filter = "none";
  airTree(c, p, 300, 320, 60, t);
}
function wmEyesLights(t: number): Light[] {
  const hz = hazard(t);
  return [spot(360, 470, 900, 0.5 * flick(t), SODIUM), spot(620, 900, 420, 0.32 * hz, AMBER), spot(780, 700, 600, 0.12, COOL), spot(500, 1500, 600, 0.08, SCREEN)];
}
function womanShot(): Shot {
  return {
    name: "woman", a: WA, b: WB, dust: 0.3,
    draw: (c, p, _u, t, L) => (t >= W_EYE && t < W_OFF ? wmEyes(c, p, L, t) : wmWide(c, p, L, t)),
    lights: (_u, t) => (t >= W_EYE && t < W_OFF ? wmEyesLights(t) : wmWideLights(t)),
    amb: (_u, t) => (t >= W_EYE && t < W_OFF ? 0.1 : 0.13),
    cam: (_u, t) => {
      if (t < W_EYE) return { z: move(t, WA, W_EYE, 1.06, 1.14) + 0.002 * rockAt(t), cx: move(t, WA, W_EYE, 600, 640), cy: move(t, WA, W_EYE, 1010, 1000), rot: 0 };
      if (t < W_OFF) return { z: move(t, W_EYE, W_OFF, 1.12, 1.26), cx: move(t, W_EYE, W_OFF, 560, 520), cy: move(t, W_EYE, W_OFF, 940, 900), rot: 0 };
      return { z: move(t, W_OFF, WB, 1.1, 1.06), cx: move(t, W_OFF, WB, 560, 520), cy: 1000, rot: 0 };
    },
  };
}

// ================================================================== 3 DRIVER: over the driver's shoulder from the back (silhouette), the highway lamps sweeping the cabin
// → [ahsan] side view of Ahsan driving (seated rig v4) → [tertidur] the rear-view mirror shows only the dark empty back seat.
const [DA, DB] = SHOT_RANGE("driver"), AHSAN = CUE("ahsan"), TERTIDUR = CUE("tertidur");
const D_SIDE = snap(AHSAN), D_MIR = snap(TERTIDUR);
const DR_SPEED = 17, DR_PER = 33 / DR_SPEED;
const OS: Road = { vx: 470, vy: 700, f: 520, eye: 1.25 };
const OS_WS: P2[] = [[-150, 980], [-60, 380], [1100, 360], [1230, 960]];
function osCabin(k: C2, p: Pal) {
  // roof, pillars, dashboard, wheel top, the empty front passenger seat back (left foreground, headrest with visible posts)
  k.fillStyle = pc(p, "#4e4a44", "#060911"); k.beginPath(); k.moveTo(-150, -150); k.lineTo(1230, -150); k.lineTo(1230, 960); k.lineTo(1100, 360); k.lineTo(-60, 380); k.lineTo(-150, 980); k.closePath(); k.fill();
  k.strokeStyle = LINE(p, 0.4); k.lineWidth = 2; k.beginPath(); k.moveTo(-150, 250); k.quadraticCurveTo(540, 170, 1230, 240); k.stroke();
  k.fillStyle = pc(p, "#625c52", "#090d18"); rr(k, 120, 320, 280, 56, 14); k.fill(); rr(k, 640, 314, 300, 56, 14); k.fill();
  k.fillStyle = pc(p, "#2e2b28", "#03050b"); k.beginPath(); k.moveTo(-150, 1010); k.quadraticCurveTo(540, 900, 1230, 990); k.lineTo(1230, 2070); k.lineTo(-150, 2070); k.fill();
  k.strokeStyle = LINE(p, 0.35); k.beginPath(); k.moveTo(-150, 1060); k.quadraticCurveTo(540, 960, 1230, 1040); k.stroke();
  // passenger seat back (empty): tall rounded shape, stitching, headrest as a clear rectangle on two metal posts
  k.fillStyle = pc(p, "#3e3a34", "#05080f"); k.beginPath(); k.moveTo(-150, 2070); k.lineTo(-150, 1060); k.quadraticCurveTo(-120, 980, 60, 975); k.quadraticCurveTo(250, 975, 290, 1060); k.lineTo(330, 2070); k.fill();
  k.strokeStyle = LINE(p, 0.45); k.lineWidth = 2.5; k.setLineDash([8, 6]); k.beginPath(); k.moveTo(-100, 1100); k.quadraticCurveTo(80, 1060, 250, 1100); k.moveTo(60, 1000); k.lineTo(90, 2070); k.stroke(); k.setLineDash([]);
  k.strokeStyle = pc(p, "#9a9488", "#2a3450"); k.lineWidth = 7; k.beginPath(); k.moveTo(0, 975); k.lineTo(0, 925); k.moveTo(130, 975); k.lineTo(130, 925); k.stroke();
  k.fillStyle = pc(p, "#3e3a34", "#05080f"); rr(k, -60, 830, 250, 100, 22); k.fill(); k.strokeStyle = LINE(p, 0.4); k.lineWidth = 2; k.setLineDash([6, 5]); rr(k, -50, 840, 230, 80, 16); k.stroke(); k.setLineDash([]);
  // rear seat cushion edge (bottom, where the camera sits): empty, stitched, a buckle
  k.fillStyle = pc(p, "#36322e", "#04060d"); k.beginPath(); k.moveTo(-150, 1700); k.quadraticCurveTo(540, 1640, 1230, 1700); k.lineTo(1230, 2070); k.lineTo(-150, 2070); k.fill();
  k.strokeStyle = LINE(p, 0.4); k.setLineDash([8, 6]); k.beginPath(); k.moveTo(-150, 1760); k.quadraticCurveTo(540, 1700, 1230, 1760); k.stroke(); k.setLineDash([]);
  k.fillStyle = pc(p, "#8a8478", "#1a2236"); rr(k, 520, 1660, 40, 70, 8); k.fill();
}
/** the driver from behind (3/4 back): cap, ears, neck, shoulders: a dark silhouette against the windscreen */
function driverBack(c: C2, p: Pal, x: number, y: number, s: number, t: number) {
  const tilt = 0.02 * Math.sin(t * 0.5), br = 3 * Math.sin((t * TAU) / 3.8);
  c.save(); c.translate(x, y); c.rotate(tilt); c.fillStyle = p.fig;
  c.beginPath(); c.moveTo(-1.6 * s, 1.9 * s + br); c.quadraticCurveTo(-1.4 * s, 0.9 * s + br, -0.45 * s, 0.75 * s); c.lineTo(-0.3 * s, 0.35 * s); c.lineTo(0.32 * s, 0.35 * s); c.lineTo(0.48 * s, 0.75 * s); c.quadraticCurveTo(1.5 * s, 0.85 * s + br, 1.7 * s, 1.9 * s + br); c.closePath(); c.fill(); // shoulders + neck
  c.beginPath(); c.ellipse(0, -0.05 * s, 0.44 * s, 0.52 * s, 0, 0, TAU); c.fill(); // head
  c.beginPath(); c.ellipse(-0.43 * s, 0.02 * s, 0.07 * s, 0.14 * s, 0.2, 0, TAU); c.ellipse(0.43 * s, 0.02 * s, 0.07 * s, 0.14 * s, -0.2, 0, TAU); c.fill(); // ears
  c.beginPath(); c.ellipse(0, -0.3 * s, 0.48 * s, 0.34 * s, 0, Math.PI, 0); c.fill(); c.beginPath(); c.ellipse(0.12 * s, -0.25 * s, 0.6 * s, 0.1 * s, -0.12, 0, TAU); c.fill(); // cap + brim seen from behind
  c.strokeStyle = LINE(p, 0.55); c.lineWidth = Math.max(1.5, s * 0.02); c.beginPath(); c.ellipse(0, -0.3 * s, 0.44 * s, 0.3 * s, 0, Math.PI * 1.1, Math.PI * 1.9); c.moveTo(-0.14 * s, -0.12 * s); c.quadraticCurveTo(0, -0.07 * s, 0.14 * s, -0.12 * s); // cap seam + strap
  c.moveTo(-0.25 * s, 0.75 * s); c.quadraticCurveTo(0, 0.85 * s, 0.25 * s, 0.75 * s); c.stroke(); // collar
  c.restore();
}
function drOver(c: C2, p: Pal, L: (d: number) => void, t: number) {
  const sw = Math.pow(pos(Math.sin((TAU * t) / DR_PER)), 5);
  L(0.4); c.save(); poly(c, OS_WS); c.clip();
  c.save(); c.translate(OS.vx - HR.vx, OS.vy - HR.vy); cachedBlur(c, p, "h15_hk_out", -150, 100, 1380, 980, 0.5, 3, (k) => hkOutside(k, p)); c.restore();
  flowLane(c, p, OS, t, DR_SPEED, 1.6); flowLamps(c, p, OS, t, DR_SPEED, [[-3.3, 4, 1.7], [6.25, 20, -1.6]]);
  if (DK(p)) { for (const s of [-0.72, 0.72]) { const q = prj(OS, 0.2 + s, 0.85, 40); glowDot(c, q[0], q[1], 18, 0.6, "255,60,46"); } }
  c.restore();
  L(1); cached(c, p, "h15_dr_os", -150, -150, 1380, 2220, 0.5, (k) => osCabin(k, p));
  if (DK(p)) { glowDot(c, 700, 1020, 90, 0.35, "150,200,255"); glowDot(c, 830, 1020, 90, 0.35, "150,200,255"); }
  // the driver's seat headrest + the driver himself (right), seat belt over his near shoulder
  driverBack(c, p, 760, 720, 150, t);
  c.fillStyle = pc(p, "#3a3630", "#05080f"); rr(c, 650, 780, 220, 96, 24); c.fill(); c.strokeStyle = LINE(p, 0.35); c.lineWidth = 2; c.setLineDash([6, 5]); rr(c, 660, 790, 200, 76, 18); c.stroke(); c.setLineDash([]);
  c.strokeStyle = pc(p, "#9a9488", "#2a3450"); c.lineWidth = 7; c.beginPath(); c.moveTo(705, 876); c.lineTo(705, 925); c.moveTo(815, 876); c.lineTo(815, 925); c.stroke();
  c.fillStyle = pc(p, "#3a3630", "#05080f"); c.beginPath(); c.moveTo(570, 2070); c.lineTo(590, 970); c.quadraticCurveTo(600, 920, 670, 920); c.lineTo(860, 920); c.quadraticCurveTo(930, 920, 940, 970); c.lineTo(980, 2070); c.fill();
  c.strokeStyle = LINE(p, 0.45); c.lineWidth = 2.5; c.setLineDash([8, 6]); c.beginPath(); c.moveTo(610, 990); c.quadraticCurveTo(765, 960, 920, 990); c.moveTo(765, 940); c.lineTo(770, 2070); c.stroke(); c.setLineDash([]);
  c.strokeStyle = pc(p, "#4a4640", "#0a0f1c"); c.lineWidth = 20; c.beginPath(); c.moveTo(1020, 760); c.lineTo(980, 1080); c.stroke(); // B-pillar belt
  // lamp sweeps travelling over the cabin (rhythmic light), dust, air freshener
  if (DK(p) && sw > 0.01) { glowDot(c, lerp(1200, -120, fmod(t / DR_PER, 1)), 520, 520, 0.12 * sw, "255,170,90"); }
  airTree(c, p, 470, 470, 40, t);
  c.fillStyle = pc(p, "#2a2826", "#03050a"); c.fillRect(462, 380, 16, 34); rr(c, 330, 410, 280, 70, 24); c.fill();
  mirrorGlass(c, p, 340, 418, 260, 54, t, DR_SPEED, sw);
  fg(c, p, L, () => { c.beginPath(); c.ellipse(1180, 300, 120, 500, 0.1, 0, TAU); c.fill(); }, 8);
}
function drOverLights(t: number): Light[] {
  const sw = Math.pow(pos(Math.sin((TAU * t) / DR_PER)), 5), q = fmod(t / DR_PER, 1);
  return [spot(470, 660, 760, 0.3, SODIUM), spot(lerp(1200, -120, q), 600, 700, 0.55 * sw, SODIUM), spot(760, 1030, 300, 0.2, COOL), spot(470, 445, 200, 0.15, SODIUM), spot(540, 1800, 600, 0.06, MOON)];
}
// side view of Ahsan (camera on the passenger side, he faces left = forward)
const SIDE_H = 1152, SIDE = { x: 690, y: 1530 };
const WHEEL: P2 = [300, 900];
function sdCabin(k: C2, p: Pal) {
  k.fillStyle = pc(p, "#4a4640", "#060911"); k.beginPath(); k.rect(-150, -150, 1380, 2220); k.moveTo(60, 430); k.lineTo(230, 1040); k.lineTo(1030, 990); k.lineTo(1030, 400); k.closePath(); k.fill("evenodd");
  k.strokeStyle = pc(p, "#24221f", "#020409"); k.lineWidth = 22; poly(k, [[60, 430], [1030, 400], [1030, 990], [230, 1040]]); k.stroke(); // window frame + seal
  k.fillStyle = pc(p, "#57524a", "#070a13"); poly(k, [[-150, -150], [1230, -150], [1230, 420], [-150, 470]]); k.fill(); // roof liner
  k.fillStyle = pc(p, "#3a3630", "#04060d"); k.fillRect(1030, 380, 200, 1700); // B-pillar
  k.strokeStyle = LINE(p, 0.4); k.lineWidth = 2; k.beginPath(); k.moveTo(1030, 380); k.lineTo(1030, 2070); k.stroke();
  k.fillStyle = pc(p, "#625c52", "#090d18"); rr(k, 1060, 520, 60, 160, 12); k.fill(); // belt anchor
  k.fillStyle = pc(p, "#2e2b28", "#03050b"); poly(k, [[-150, 1050], [1030, 990], [1030, 2070], [-150, 2070]]); k.fill(); // door panel
  k.strokeStyle = LINE(p, 0.45); k.lineWidth = 3; k.beginPath(); k.moveTo(-150, 1090); k.lineTo(1030, 1035); k.moveTo(300, 1240); k.quadraticCurveTo(650, 1200, 1000, 1225); k.stroke();
  k.fillStyle = pc(p, "#3a3630", "#05070e"); rr(k, 380, 1210, 600, 70, 30); k.fill(); // armrest
  k.fillStyle = pc(p, "#24221f", "#020409"); for (let i = 0; i < 40; i++) { k.beginPath(); k.arc(150 + (i % 8) * 18, 1460 + Math.floor(i / 8) * 18, 4, 0, TAU); k.fill(); } // speaker grille
  k.fillStyle = pc(p, "#625c52", "#0b1020"); rr(k, 760, 1120, 120, 30, 8); k.fill(); // door handle
  // dashboard edge + A-pillar at the far left, windscreen glimpse
  k.fillStyle = pc(p, "#2e2b28", "#03050b"); poly(k, [[-150, 820], [200, 760], [260, 1000], [-150, 1060]]); k.fill();
  k.fillStyle = pc(p, "#3a3630", "#04060d"); poly(k, [[-150, 440], [60, 430], [190, 770], [-150, 830]]); k.fill();
  // driver seat (behind him): back + headrest on posts
  k.fillStyle = pc(p, "#3a3630", "#05080f"); k.beginPath(); k.moveTo(700, 1560); k.lineTo(820, 1560); k.quadraticCurveTo(900, 1200, 860, 760); k.quadraticCurveTo(840, 700, 790, 700); k.lineTo(760, 700); k.quadraticCurveTo(720, 720, 730, 800); k.quadraticCurveTo(760, 1150, 700, 1560); k.fill();
  k.strokeStyle = pc(p, "#9a9488", "#2a3450"); k.lineWidth = 7; k.beginPath(); k.moveTo(790, 700); k.lineTo(794, 650); k.moveTo(830, 708); k.lineTo(836, 660); k.stroke();
  k.fillStyle = pc(p, "#3a3630", "#05080f"); rr(k, 760, 540, 110, 120, 26); k.fill();
  k.fillStyle = pc(p, "#36322e", "#04070e"); rr(k, 140, 1500, 900, 120, 30); k.fill(); // seat cushion front edge
}
function drSide(c: C2, p: Pal, L: (d: number) => void, t: number) {
  const q = fmod(t / DR_PER, 1), sw = Math.pow(pos(Math.sin((TAU * t) / DR_PER)), 5);
  L(0.5); c.fillStyle = pc(p, "#5a5650", "#0a1226"); poly(c, [[60, 430], [1030, 400], [1030, 990], [230, 1040]]); c.fill();
  c.save(); poly(c, [[60, 430], [1030, 400], [1030, 990], [230, 1040]]); c.clip();
  // outside streams past (left → right): tree line, guard rail, lamp posts, far lights
  for (let i = 0; i < 14; i++) { const x = fmod(i * 140 + t * 260, 1960) - 300, r = 80 + 40 * hash(i); c.fillStyle = pc(p, "#3a4034", "#04070e"); c.beginPath(); c.ellipse(x, 760, r, r * 0.6, 0, 0, TAU); c.fill(); }
  c.fillStyle = pc(p, "#8a8478", "#141c30"); c.fillRect(0, 880, 1100, 12); c.strokeStyle = pc(p, "#6a6458", "#0e1424"); c.lineWidth = 6; c.beginPath(); for (let i = 0; i < 20; i++) { const x = fmod(i * 70 + t * 1500, 1400) - 150; c.moveTo(x, 892); c.lineTo(x, 960); } c.stroke();
  for (let i = 0; i < 2; i++) { const x = fmod(i * 560 + t * 1500 / DR_PER * 0.37, 1120) - 50; c.strokeStyle = pc(p, "#2a2622", "#03050a"); c.lineWidth = 22; c.beginPath(); c.moveTo(x, 1040); c.lineTo(x - 30, 380); c.stroke(); }
  if (DK(p)) { for (let i = 0; i < 18; i++) glowDot(c, fmod(i * 77 + t * 60, 1300) - 100, 800 + hash(i) * 40, 10, 0.5, i % 3 ? "255,210,150" : "235,240,255"); glowDot(c, lerp(-200, 1250, q), 470, 260, 0.6 * sw, "255,170,90"); }
  c.restore();
  L(1); cached(c, p, "h15_dr_side", -150, -150, 1380, 2220, 0.5, (k) => sdCabin(k, p));
  if (DK(p)) { for (let i = 0; i < 3; i++) { c.fillStyle = "rgba(255,200,120,0.7)"; c.fillRect(820 + i * 22, 1130, 12, 6); } }
  // steering wheel (edge-on ellipse) behind his near arm, then Ahsan seated (rig v4), seat belt across him
  c.strokeStyle = pc(p, "#141210", "#010205"); c.lineWidth = 30; c.beginPath(); c.ellipse(WHEEL[0], WHEEL[1], 56, 200, 0.32, 0, TAU); c.stroke();
  c.fillStyle = pc(p, "#141210", "#010205"); c.beginPath(); c.moveTo(WHEEL[0] + 10, WHEEL[1]); c.lineTo(160, 1020); c.lineTo(110, 990); c.closePath(); c.fill(); // column
  const glance = sst(13.35, 13.75, t) * (1 - sst(14.35, 14.65, t)), breath = (t * TAU) / 3.8;
  const J = sideFigure(c, SIDE.x, SIDE.y, SIDE_H, p.fig, lookFor(p), {
    dir: -1, posture: "chair", sit: 0.29 * SIDE_H, lean: 0.04, head: -0.02 - 0.05 * glance, breath,
    reachF: [WHEEL[0] + 40, WHEEL[1] - 150], reachB: [WHEEL[0] + 30, WHEEL[1] - 110], gripF: "fist", gripB: "fist",
    idle: { t, seed: 5, amount: 0.25 }, gaze: 0.1 + 0.85 * glance, eye: Math.max(gs(t - 12.6, 0.06), gs(t - 14.1, 0.06)),
  });
  void J;
  c.strokeStyle = pc(p, "#6a6458", "#1a2236"); c.lineWidth = 18; c.beginPath(); c.moveTo(SIDE.x + 20, 830); c.quadraticCurveTo(SIDE.x - 60, 1000, SIDE.x - 150, 1180); c.stroke(); // belt over his chest
  c.strokeStyle = LINE(p, 0.5); c.lineWidth = 2; c.beginPath(); c.moveTo(SIDE.x + 10, 832); c.quadraticCurveTo(SIDE.x - 70, 1000, SIDE.x - 160, 1176); c.stroke();
  fg(c, p, L, () => { c.beginPath(); c.ellipse(1240, 900, 90, 700, 0, 0, TAU); c.fill(); }, 8);
}
function drSideLights(t: number): Light[] {
  const q = fmod(t / DR_PER, 1), sw = Math.pow(pos(Math.sin((TAU * t) / DR_PER)), 5);
  return [spot(lerp(-150, 1200, q), 700, 600, 0.6 * sw, SODIUM), spot(400, 760, 420, 0.28, COOL), spot(600, 700, 900, 0.14, SODIUM), spot(850, 1140, 200, 0.2, WARM)];
}
// mirror close-up: only the dark empty back seat
const MIR = { x: 130, y: 760, w: 820, h: 250 };
function drMirror(c: C2, p: Pal, L: (d: number) => void, t: number) {
  const sw = Math.pow(pos(Math.sin((TAU * t) / DR_PER)), 5);
  L(0.4); c.save(); c.translate(0, 300); c.scale(1, 1); cachedBlur(c, p, "h15_dr_mir_out", -150, -150, 1380, 1400, 0.4, 10, (k) => hkOutside(k, p)); c.restore();
  if (DK(p)) for (let i = 0; i < 10; i++) { const z = 3 + fmod(i * 11 - t * DR_SPEED, 110), sx = i % 2 ? -1 : 1, x = 540 + sx * (2600 / z), y = 940 - 4000 / z; glowDot(c, x, y, clamp(3000 / z, 20, 260), 0.35 * clamp(1.2 - z / 110), "255,170,90"); }
  c.fillStyle = pc(p, "rgba(40,36,32,0.55)", "rgba(2,4,10,0.55)"); c.fillRect(-150, -150, 1380, 2220);
  L(1);
  c.fillStyle = pc(p, "#57524a", "#070a13"); c.fillRect(-150, -150, 1380, 330); c.fillStyle = pc(p, "#2a2826", "#03050a"); c.fillRect(515, 170, 50, 600); // roof + stem
  c.fillStyle = pc(p, "#2a2826", "#03050a"); rr(c, MIR.x - 26, MIR.y - 26, MIR.w + 52, MIR.h + 52, 90); c.fill(); c.strokeStyle = LINE(p, 0.4); c.lineWidth = 3; c.stroke();
  mirrorGlass(c, p, MIR.x, MIR.y, MIR.w, MIR.h, t, DR_SPEED, sw);
  airTree(c, p, 540, MIR.y + MIR.h + 26, 110, t);
  fogBand(c, p, 1500, 80, lit(p) ? 0.06 : 0.12, t, 7);
}
function drMirrorLights(t: number): Light[] {
  const sw = Math.pow(pos(Math.sin((TAU * t) / DR_PER)), 5), q = fmod(t / DR_PER, 1);
  return [spot(540, 885, 640, 0.22, SODIUM), spot(lerp(1100, 0, q), 860, 520, 0.5 * sw, SODIUM), spot(540, 1500, 700, 0.1, COOL)];
}
function driverShot(): Shot {
  return {
    name: "driver", a: DA, b: DB, dust: 0.25,
    draw: (c, p, _u, t, L) => (t < D_SIDE ? drOver(c, p, L, t) : t < D_MIR ? drSide(c, p, L, t) : drMirror(c, p, L, t)),
    lights: (_u, t) => (t < D_SIDE ? drOverLights(t) : t < D_MIR ? drSideLights(t) : drMirrorLights(t)),
    amb: (_u, t) => (t < D_SIDE ? 0.1 : t < D_MIR ? 0.11 : 0.09),
    cam: (_u, t) => {
      if (t < D_SIDE) return { z: move(t, DA, D_SIDE, 1.08, 1.15), cx: move(t, DA, D_SIDE, 560, 600), cy: move(t, DA, D_SIDE, 940, 900), rot: 0 };
      if (t < D_MIR) return { z: move(t, D_SIDE, D_MIR, 1.06, 1.16), cx: move(t, D_SIDE, D_MIR, 540, 500), cy: move(t, D_SIDE, D_MIR, 960, 900), rot: 0 };
      return { z: move(t, D_MIR, DB, 1.12, 1.24), cx: 540, cy: move(t, D_MIR, DB, 900, 890), rot: 0 };
    },
  };
}

// ================================================================== 4 CEMETERY: the car creeps along the lane to the Pending cemetery gate (nisan rows, kemboja, a lone lamp, low mist,
// crickets) → [sunyi] the engine idles at the gate → [gelap] through the windscreen the headlights fall on the gravestones.
const [CA, CB] = SHOT_RANGE("cemetery"), SUNYI = CUE("sunyi");
/** the cemetery "Gelap." word: timeline cue "gelap" points at the earlier "kurung gelap" (woman shot); use the cue only if it lies in this
 *  shot, else the narration word inside this shot (from words.ts, the same source as the timeline), never a typed time */
const GELAP = (() => { const g = CUE("gelap"); if (g >= CA && g < CB) return g; const w = WORDS.find((x) => /^gelap/i.test(x[1]) && x[2] >= CA && x[2] < CB); return w ? w[2] : (SUNYI + CB) / 2; })();
const C_POV = snap(GELAP);
const C_CAR = { y: 1150, L: 440 }, GATE = { x0: 190, x1: 450, base: 1105, apex: 690 }, C_LAMP: P2 = [520, 880];
const STOP_T = SUNYI - 0.3;
const cCarX = (t: number) => move(t, CA - 0.6, STOP_T, 1300, 700);
function kemboja(k: C2, p: Pal, x: number, y: number, s: number, seed: number) {
  const bark = pc(p, "#7a6a56", "#0a0e1a"), leaf = pc(p, "#56603e", "#06101a"), fl = pc(p, "#f6f0dc", "#8a96b4"), fc = pc(p, "#e8c050", "#6a6a50");
  const tips: [number, number, number][] = [];
  const br = (x0: number, y0: number, a: number, len: number, w: number, d: number) => {
    const x1 = x0 + Math.sin(a) * len, y1 = y0 - Math.cos(a) * len, mx = (x0 + x1) / 2 + Math.cos(a) * len * 0.12 * (hash(seed + d + x0) - 0.5), my = (y0 + y1) / 2;
    k.strokeStyle = bark; k.lineWidth = w; k.beginPath(); k.moveTo(x0, y0); k.quadraticCurveTo(mx, my, x1, y1); k.stroke();
    k.fillStyle = bark; k.beginPath(); k.arc(x1, y1, w * 0.55, 0, TAU); k.fill(); // blunt kemboja tips
    if (d >= 3) { tips.push([x1, y1, a]); return; }
    const n = 2 + (hash(seed + d * 3.1 + x1) > 0.6 ? 1 : 0);
    for (let i = 0; i < n; i++) br(x1, y1, a + (i - (n - 1) / 2) * 0.75 + (hash(seed + i + d * 7 + y1) - 0.5) * 0.3, len * (0.62 + 0.15 * hash(seed + i * 2 + d)), w * 0.62, d + 1);
  };
  br(x, y, (hash(seed) - 0.5) * 0.3, s * 0.42, s * 0.11, 0);
  for (const [tx, ty, a] of tips) {
    for (let j = 0; j < 7; j++) { const la = a - 1.3 + (j / 6) * 2.6, ll = s * (0.16 + 0.06 * hash(seed + j + tx)); k.save(); k.translate(tx, ty); k.rotate(la); k.fillStyle = leaf; k.beginPath(); k.ellipse(0, -ll * 0.55, ll * 0.2, ll * 0.55, 0, 0, TAU); k.fill(); if (lit(p)) { k.strokeStyle = "rgba(30,36,20,0.6)"; k.lineWidth = 1; k.beginPath(); k.moveTo(0, 0); k.lineTo(0, -ll); k.stroke(); } k.restore(); }
    for (let j = 0; j < 5; j++) { const fx = tx + (hash(seed + j * 3.3 + ty) - 0.5) * s * 0.12, fy = ty - s * 0.04 - hash(seed + j * 5.1 + tx) * s * 0.06, r = s * 0.022;
      k.fillStyle = fl; for (let q = 0; q < 5; q++) { const qa = (q / 5) * TAU + j; k.beginPath(); k.ellipse(fx + Math.cos(qa) * r, fy + Math.sin(qa) * r, r * 0.9, r * 0.5, qa, 0, TAU); k.fill(); }
      k.fillStyle = fc; k.beginPath(); k.arc(fx, fy, r * 0.4, 0, TAU); k.fill(); }
  }
}
/** one grave: low tiled border + head and foot nisan (white). (x, y) = centre of the border; s = scale; dir: head at left (-1) or right (1) */
function grave(k: C2, p: Pal, x: number, y: number, s: number, seed: number, head = -1) {
  const stone = pc(p, "#eeeadc", "#3a4664"), stone2 = pc(p, "#c8c2b0", "#26304a"), w = 96 * s, h = 18 * s;
  k.fillStyle = pc(p, "#9a9282", "#141c30"); poly(k, [[x - w / 2, y], [x + w / 2 - 8 * s, y - h], [x + w / 2 + 6 * s, y - h * 0.4], [x - w / 2 + 12 * s, y + h * 0.6]]); k.fill();
  k.fillStyle = pc(p, "#6a6a4a", "#0a1018"); poly(k, [[x - w / 2 + 6 * s, y - 1], [x + w / 2 - 8 * s, y - h + 3 * s], [x + w / 2 - 2 * s, y - h * 0.4], [x - w / 2 + 12 * s, y + h * 0.35]]); k.fill(); // grass inside
  const ns = (nx: number, ny: number, nh: number, nw: number, kind: number) => {
    k.fillStyle = stone; k.beginPath();
    if (kind === 0) { k.moveTo(nx - nw / 2, ny); k.lineTo(nx - nw / 2, ny - nh * 0.75); k.quadraticCurveTo(nx, ny - nh * 1.15, nx + nw / 2, ny - nh * 0.75); k.lineTo(nx + nw / 2, ny); }
    else if (kind === 1) { k.moveTo(nx - nw / 2, ny); k.lineTo(nx - nw / 2, ny - nh * 0.8); k.lineTo(nx, ny - nh); k.lineTo(nx + nw / 2, ny - nh * 0.8); k.lineTo(nx + nw / 2, ny); }
    else { k.ellipse(nx, ny - nh * 0.5, nw * 0.45, nh * 0.55, 0, 0, TAU); }
    k.closePath(); k.fill(); k.fillStyle = stone2; k.fillRect(nx + nw * 0.15, ny - nh * 0.7, nw * 0.35, nh * 0.7);
    if (lit(p)) { k.strokeStyle = "rgba(30,24,16,0.7)"; k.lineWidth = Math.max(0.8, s * 1.4); k.stroke(); }
  };
  const kind = Math.floor(hash(seed) * 3), hx = x + head * w * 0.42, fx = x - head * w * 0.42;
  ns(hx, y + head * h * -0.5 + h * 0.1, 44 * s * (0.85 + 0.3 * hash(seed + 1)), 15 * s, kind); ns(fx, y - head * h * -0.5 + h * 0.1, 30 * s, 13 * s, kind);
}
function cmBack(k: C2, p: Pal) {
  const g = k.createLinearGradient(0, -150, 0, 1000); g.addColorStop(0, pc(p, "#54566a", "#02040b")); g.addColorStop(0.75, pc(p, "#7a7880", "#0b1226")); g.addColorStop(1, pc(p, "#8a847a", "#141a2c")); k.fillStyle = g; k.fillRect(-150, -150, 1380, 1200);
  for (let i = 0; i < 120; i++) { k.fillStyle = pc(p, "rgba(250,246,236,0.4)", "rgba(200,212,240,0.6)"); const s2 = hash(i * 9.3) > 0.92 ? 2.4 : 1.4; k.fillRect(-150 + hash(i * 5.1) * 1380, -150 + hash(i * 2.9) * 700, s2, s2); }
  // far kampung (Bintawa) + a mosque dome silhouette, tall trees
  k.fillStyle = pc(p, "#4a4c50", "#050913"); k.beginPath(); k.moveTo(-150, 900); for (let x = -150; x <= 1230; x += 20) k.lineTo(x, 860 - 40 * Math.sin(x * 0.01 + 1) - 30 * Math.sin(x * 0.027)); k.lineTo(1230, 1000); k.lineTo(-150, 1000); k.fill();
  k.fillStyle = pc(p, "#3e4044", "#04070f"); k.beginPath(); k.arc(860, 830, 46, Math.PI, 0); k.fill(); k.fillRect(814, 828, 92, 40); k.fillRect(950, 740, 14, 128); k.beginPath(); k.moveTo(946, 742); k.lineTo(957, 712); k.lineTo(968, 742); k.fill();
  for (let i = 0; i < 16; i++) { const x = -150 + i * 92 + hash(i) * 40, h = 180 + 160 * hash(i * 2.3), r = 60 + 40 * hash(i * 3.7); k.fillStyle = pc(p, "#33382e", "#03060d"); k.fillRect(x - 5, 960 - h, 10, h); k.beginPath(); k.ellipse(x, 960 - h, r, r * 0.75, 0, 0, TAU); k.fill(); k.beginPath(); k.ellipse(x + r * 0.5, 960 - h + 40, r * 0.7, r * 0.5, 0, 0, TAU); k.fill(); }
  // the cemetery ground with nisan rows behind the fence
  k.fillStyle = pc(p, "#7e7c5a", "#080e18"); k.fillRect(-150, 930, 1380, 200);
  for (let r = 0; r < 6; r++) { const y = 950 + r * 26, s = 0.35 + r * 0.11; for (let i = 0; i < 16; i++) { const x = -160 + i * (110 * s + 50) + (r % 2) * 40 + hash(r * 31 + i) * 20; if (x > 150 && x < 490 && r > 2) continue; grave(k, p, x, y, s, r * 31 + i, i % 2 ? -1 : 1); } }
  kemboja(k, p, 680, 1010, 300, 11); kemboja(k, p, 980, 1000, 260, 23); kemboja(k, p, 40, 1000, 280, 37);
  // low fence wall + railing, the gate arch (generic, no text), iron gate leaves open inward
  k.fillStyle = pc(p, "#d8d0bc", "#141c30"); k.fillRect(-150, 1060, GATE.x0 + 150, 40); k.fillRect(GATE.x1, 1060, 1380, 40);
  k.strokeStyle = pc(p, "#2a2622", "#03050a"); k.lineWidth = 4; k.beginPath(); for (let x = -150; x < 1230; x += 22) { if (x > GATE.x0 - 10 && x < GATE.x1 + 10) continue; k.moveTo(x, 1060); k.lineTo(x, 1010); } k.moveTo(-150, 1012); k.lineTo(GATE.x0, 1012); k.moveTo(GATE.x1, 1012); k.lineTo(1230, 1012); k.stroke();
  for (let i = 0; i < 26; i++) { const x = -150 + hash(i * 2.2) * 1380, r = 24 + 16 * hash(i); if (x > GATE.x0 - 20 && x < GATE.x1 + 20) continue; k.fillStyle = pc(p, "#4e5a3a", "#050a12"); k.beginPath(); k.ellipse(x, 1062, r, r * 0.55, 0, 0, TAU); k.fill(); } // low hedges
  const pil = (x: number) => { k.fillStyle = pc(p, "#e6dfcc", "#18203a"); k.fillRect(x - 26, GATE.apex + 120, 52, GATE.base - GATE.apex - 120); k.fillStyle = pc(p, "#cfc6b0", "#121a30"); k.fillRect(x - 32, GATE.apex + 110, 64, 16); k.fillRect(x - 32, GATE.base - 16, 64, 16); k.beginPath(); k.arc(x, GATE.apex + 96, 20, Math.PI, 0); k.fill(); k.fillRect(x - 2, GATE.apex + 60, 4, 18); k.strokeStyle = p.ink; k.lineWidth = 2; k.strokeRect(x - 26, GATE.apex + 120, 52, GATE.base - GATE.apex - 120); };
  pil(GATE.x0); pil(GATE.x1);
  const mx = (GATE.x0 + GATE.x1) / 2;
  k.strokeStyle = pc(p, "#e6dfcc", "#18203a"); k.lineWidth = 24; k.beginPath(); k.moveTo(GATE.x0 + 10, GATE.apex + 150); k.quadraticCurveTo(GATE.x0 + 20, GATE.apex + 40, mx, GATE.apex + 10); k.quadraticCurveTo(GATE.x1 - 20, GATE.apex + 40, GATE.x1 - 10, GATE.apex + 150); k.stroke();
  k.strokeStyle = p.ink; k.lineWidth = 2; k.beginPath(); k.moveTo(GATE.x0 + 22, GATE.apex + 150); k.quadraticCurveTo(GATE.x0 + 32, GATE.apex + 54, mx, GATE.apex + 24); k.quadraticCurveTo(GATE.x1 - 32, GATE.apex + 54, GATE.x1 - 22, GATE.apex + 150); k.stroke();
  k.strokeStyle = pc(p, "#2a2622", "#03050a"); k.lineWidth = 3; for (const [x0, dx] of [[GATE.x0 + 26, 60], [GATE.x1 - 26, -60]] as [number, number][]) { k.beginPath(); for (let i = 0; i <= 6; i++) { k.moveTo(x0 + dx * (i / 6), 1100 - 8 * (i / 6)); k.lineTo(x0 + dx * (i / 6), 960 - 8 * (i / 6)); } k.moveTo(x0, 962); k.lineTo(x0 + dx, 954); k.moveTo(x0, 1030); k.lineTo(x0 + dx, 1024); k.stroke(); }
  // the lamp post by the gate
  k.strokeStyle = pc(p, "#3a3630", "#04060c"); k.lineWidth = 9; k.beginPath(); k.moveTo(C_LAMP[0], 1100); k.lineTo(C_LAMP[0], C_LAMP[1] + 8); k.stroke(); k.fillStyle = pc(p, "#3a3630", "#04060c"); k.beginPath(); k.moveTo(C_LAMP[0] - 18, C_LAMP[1] - 4); k.lineTo(C_LAMP[0] + 18, C_LAMP[1] - 4); k.lineTo(C_LAMP[0] + 10, C_LAMP[1] - 18); k.lineTo(C_LAMP[0] - 10, C_LAMP[1] - 18); k.fill();
  // the lane (tarmac, cracked edges) + verge
  k.fillStyle = pc(p, "#6a665c", "#0b0e17"); k.beginPath(); k.moveTo(GATE.x0 + 20, 1100); k.lineTo(GATE.x1 - 20, 1100); k.lineTo(1230, 1120); k.lineTo(1230, 1200); k.lineTo(GATE.x0 - 40, 1180); k.closePath(); k.fill();
  k.strokeStyle = pc(p, "rgba(40,34,26,0.5)", "rgba(0,0,0,0.5)"); k.lineWidth = 1.5; k.beginPath(); for (let i = 0; i < 18; i++) { const x = 200 + hash(i * 3.1) * 1000, y = 1110 + hash(i * 5.3) * 80; k.moveTo(x, y); k.lineTo(x + 20 * (hash(i) - 0.5), y + 10); k.lineTo(x + 30 * (hash(i * 2) - 0.5), y + 20); } k.stroke();
  k.fillStyle = pc(p, "#6e7050", "#070c16"); k.fillRect(-150, 1185, 1380, 900);
  // near graves outside the lane (bigger, below the action) + grass
  for (let i = 0; i < 7; i++) grave(k, p, -60 + i * 190 + hash(i * 3.3) * 40, 1290 + (i % 2) * 40, 1.25, 400 + i, i % 2 ? 1 : -1);
  for (let i = 0; i < 140; i++) { const x = -150 + hash(i * 2.71) * 1380, y = 1190 + hash(i * 1.37) * 500; grassTuft(k, x, y, 14 + (y - 1190) * 0.06, (hash(i * 4.4) - 0.5) * 0.5, i, i % 2 ? pc(p, "#5e6640", "#060c16") : pc(p, "#7a7a4e", "#09101c"), 1.4); }
}
function cmWide(c: C2, p: Pal, L: (d: number) => void, t: number) {
  const cr = cricketsOn(Math.max(0, t)), ms = mist(t);
  L(0.45); cached(c, p, "h15_cm_back", -150, -150, 1380, 2220, 0.5, (k) => cmBack(k, p));
  // sky life: moon behind a thin cloud, a bat, kampung lights, the far city glow
  if (DK(p)) { glowDot(c, 840, 230, 160, 0.3, "220,230,255"); c.fillStyle = "#c8d6f4"; c.beginPath(); c.arc(840, 230, 26, 0, TAU); c.fill(); c.fillStyle = "#02040b"; c.beginPath(); c.arc(852, 222, 24, 0, TAU); c.fill(); for (let i = 0; i < 14; i++) glowDot(c, 600 + hash(i * 2.7) * 600, 870 + hash(i * 4.1) * 30, 8, 0.4 + 0.3 * Math.sin(t + i), "255,214,150"); }
  for (let i = 0; i < 3; i++) { const x = fmod(t * (5 + 2 * i) + i * 470, 1700) - 300, y = 200 + i * 60; c.fillStyle = pc(p, "rgba(90,96,120,0.35)", "rgba(16,22,44,0.55)"); c.beginPath(); c.ellipse(x, y, 160 + 40 * i, 10 + 3 * i, 0, 0, TAU); c.fill(); }
  { const q = fmod((t + 0.7) / 6, 1); bat(c, lerp(1160, -80, q), 480 - 90 * Math.sin(q * 3), 14, 0.5 + 0.5 * Math.sin(t * 9), pc(p, "#141420", "#020308")); }
  // mist in the cemetery, fireflies over the graves, petals falling from the kemboja
  fogBand(c, p, 1010, 60, (lit(p) ? 0.35 : 0.42) * (0.4 + ms), t, 3); fogBand(c, p, 1060, 50, (lit(p) ? 0.3 : 0.38) * (0.4 + ms), t * 1.2, 9);
  fireflies(c, t, 14, 0, 1080, 940, 1060, 31, 0.3 + 0.7 * cr, 10);
  for (let i = 0; i < 8; i++) { const tx = [680, 980, 40][i % 3], q = fmod(t * 0.12 + hash(i * 3.1), 1), px = tx + (hash(i * 5.3) - 0.5) * 200 + 30 * Math.sin(t * 0.9 + i), py = 900 + q * 180; c.fillStyle = pc(p, `rgba(250,246,230,${0.9 * (1 - q)})`, `rgba(150,160,190,${0.7 * (1 - q)})`); c.beginPath(); c.ellipse(px, py, 4, 2.2, t + i, 0, TAU); c.fill(); }
  // gate lamp + moths
  L(1);
  if (DK(p)) { glowDot(c, C_LAMP[0], C_LAMP[1] + 4, 150, 0.55 * flick(t), "255,210,150"); c.fillStyle = "rgba(255,236,190,0.95)"; c.beginPath(); c.arc(C_LAMP[0], C_LAMP[1] + 2, 7, 0, TAU); c.fill(); }
  lampMoths(c, p, C_LAMP[0], C_LAMP[1] + 10, 40, 5, t, 3, 7);
  // the car creeping along the lane, headlights on, then idling (exhaust, a slight shiver)
  const cx = cCarX(t), idle = sst(STOP_T, SUNYI + 0.1, t), cy = C_CAR.y + 0.8 * idle * Math.sin(t * 38);
  c.fillStyle = pc(p, "rgba(26,16,10,0.4)", "rgba(0,0,0,0.5)"); c.beginPath(); c.ellipse(cx, C_CAR.y + 3, C_CAR.L * 0.52, 10, 0, 0, TAU); c.fill();
  kereta(c, p, cx, cy, C_CAR.L, pc(p, "#8a8e92", "#0d1220"), { t, dir: -1, headlight: 1, dusty: 0.3 });
  if (DK(p)) { glowDot(c, cx - C_CAR.L * 0.48, cy - C_CAR.L * 0.21, 60, 0.75, "255,246,226"); glowDot(c, cx + C_CAR.L * 0.49, cy - C_CAR.L * 0.28, 26, 0.6, "255,50,40"); }
  exhaust(c, p, cx + C_CAR.L * 0.5, cy - 16, t, 1, 0.5 + idle, 0.8);
  fogBand(c, p, 1170, 50, (lit(p) ? 0.2 : 0.26) * (0.4 + ms), t * 0.8, 5);
  // crickets on the near grass, grass swaying in front
  L(1.2);
  cricket(c, p, 190, 1420, 22, cr * Math.pow(pos(Math.sin(t * 9)), 2), -0.2); cricket(c, p, 860, 1470, 20, cr * Math.pow(pos(Math.sin(t * 8.3 + 1)), 2), 0.3);
  for (let i = 0; i < 16; i++) grassTuft(c, -100 + i * 85 + hash(i) * 30, 1500 + hash(i * 3) * 300, 90 + 60 * hash(i * 2), 0.12 * Math.sin(t * 0.9 + i) * breeze(t), 900 + i, pc(p, "#4e5230", "#05091a"), 3);
  fg(c, p, L, () => { grassTuft(c, -40, 1900, 520, 0.1 * Math.sin(t * 0.7), 41, p.fig, 10); grassTuft(c, 1130, 1880, 480, -0.1 + 0.1 * Math.sin(t * 0.8), 47, p.fig, 10); }, 7);
}
function cmWideLights(t: number): Light[] {
  const cx = cCarX(t);
  return [
    spot(840, 230, 1000, 0.18, MOON), spot(C_LAMP[0], C_LAMP[1] + 10, 380, 0.6 * flick(t), WARM),
    cone(cx - C_CAR.L * 0.48, C_CAR.y - C_CAR.L * 0.21, cx - C_CAR.L * 0.48 - 520, C_CAR.y - 10, 150, 0.8, HEADLAMP, 0.7),
    spot(cx + C_CAR.L * 0.5, C_CAR.y - C_CAR.L * 0.27, 120, 0.3, [255, 50, 40]), spot(540, 1500, 900, 0.08, MOON),
  ];
}
// POV through the windscreen at the gate: the headlights fall on the gravestones
const PV: Road = { vx: 540, vy: 880, f: 640, eye: 1.2 };
const PV_WS: P2[] = [[-150, 1240], [-40, 300], [1120, 300], [1230, 1240]];
function pvGraves(k: C2, p: Pal) {
  const g = k.createLinearGradient(0, 300, 0, 1300); g.addColorStop(0, pc(p, "#54566a", "#02040b")); g.addColorStop(0.55, pc(p, "#7a7880", "#0b1226")); g.addColorStop(0.58, pc(p, "#6a6a50", "#070c16")); g.addColorStop(1, pc(p, "#7a7a58", "#09101c")); k.fillStyle = g; k.fillRect(-150, 300, 1380, 1000);
  for (let i = 0; i < 14; i++) { const x = -150 + i * 110 + hash(i) * 50, h = 200 + 140 * hash(i * 2.3), r = 70 + 40 * hash(i * 3.7); k.fillStyle = pc(p, "#33382e", "#03060d"); k.beginPath(); k.ellipse(x, PV.vy - h * 0.5, r, r * 0.8, 0, 0, TAU); k.fill(); }
  const items: [number, number, number][] = [];
  for (let r = 0; r < 14; r++) for (let i = -5; i <= 5; i++) { const z = 4.5 + r * 2.4, X = i * 1.7 + (r % 2) * 0.6 + (hash(r * 7 + i) - 0.5) * 0.3; if (Math.abs(X) < 1.1 && r < 6) continue; items.push([X, z, r * 31 + i]); }
  items.sort((a, b) => b[1] - a[1]);
  for (const [X, z, sd] of items) { const b = prj(PV, X, 0, z), s = PV.f / z / 95; grave(k, p, b[0], b[1], s * 1.4, sd, X < 0 ? -1 : 1); }
  kemboja(k, p, 980, PV.vy + 120, 420, 51); kemboja(k, p, 90, PV.vy + 80, 340, 63);
  // the gate pillars at the frame edges
  k.fillStyle = pc(p, "#e6dfcc", "#18203a"); k.fillRect(-150, 380, 140, 900); k.fillRect(1090, 380, 140, 900);
}
function cmPov(c: C2, p: Pal, L: (d: number) => void, t: number) {
  const ms = mist(t), on = 0.45 + 0.55 * sst(GELAP - 0.05, GELAP + 0.3, t), cr = cricketsOn(t);
  L(0.6); c.save(); poly(c, PV_WS); c.clip();
  cached(c, p, "h15_cm_pov", -150, 300, 1380, 1000, 0.5, (k) => pvGraves(k, p));
  fogBand(c, p, PV.vy + 40, 70, (lit(p) ? 0.35 : 0.45) * (0.4 + ms), t, 13); fogBand(c, p, PV.vy + 160, 90, (lit(p) ? 0.3 : 0.4) * (0.4 + ms), t * 1.3, 17);
  fireflies(c, t, 12, 100, 1000, PV.vy - 40, PV.vy + 150, 71, 0.3 + 0.6 * cr, 9);
  for (let m = 0; m < 7; m++) { const a = t * (1 + 0.2 * m) + m * 1.9; moth(c, p, 540 + Math.cos(a) * (150 + m * 30), 1060 + Math.sin(a * 1.3) * 60, 4.5, 0.5 + 0.5 * Math.sin(t * 22 + m), Math.sin(a) * 0.5); }
  if (DK(p)) for (const sx of [-1, 1]) glowDot(c, 540 + sx * 250, 1220, 220 * on, 0.25 * on, "240,246,255");
  c.restore();
  // windscreen dust + bonnet + dashboard + mirror (the empty dark back again)
  L(1);
  c.fillStyle = pc(p, "#6a6e72", "#0b111e"); c.beginPath(); c.moveTo(-150, 1250); c.quadraticCurveTo(540, 1170, 1230, 1250); c.lineTo(1230, 1320); c.lineTo(-150, 1320); c.fill(); // bonnet
  c.fillStyle = pc(p, "#33302c", "#04060c"); c.beginPath(); c.moveTo(-150, 1330); c.quadraticCurveTo(540, 1250, 1230, 1330); c.lineTo(1230, 2070); c.lineTo(-150, 2070); c.fill();
  c.strokeStyle = LINE(p, 0.4); c.lineWidth = 2; c.beginPath(); c.moveTo(-150, 1400); c.quadraticCurveTo(540, 1320, 1230, 1400); c.stroke();
  c.fillStyle = pc(p, "#57524a", "#070a13"); c.beginPath(); c.moveTo(-150, -150); c.lineTo(1230, -150); c.lineTo(1230, 1240); c.lineTo(1120, 300); c.lineTo(-40, 300); c.lineTo(-150, 1240); c.fill();
  // (no mirror here: it would sit in the place label zone)
  if (DK(p)) { glowDot(c, 900, 1500, 70, 0.3, "150,200,255"); glowDot(c, 1060, 1500, 70, 0.3, "150,200,255"); }
  fg(c, p, L, () => { c.lineWidth = 60; c.beginPath(); c.arc(1000, 1900, 380, Math.PI * 1.05, Math.PI * 1.95); c.stroke(); }, 8);
}
function cmPovLights(t: number): Light[] {
  const on = 0.45 + 0.55 * sst(GELAP - 0.05, GELAP + 0.3, t);
  return [
    cone(380, 1240, 330, 960, 330, 0.95 * on, HEADLAMP, 0.9), cone(700, 1240, 760, 960, 330, 0.95 * on, HEADLAMP, 0.9),
    spot(540, 990, 560, 0.5 * on, HEADLAMP), spot(540, 400, 900, 0.1, MOON), spot(980, 1500, 260, 0.15, COOL),
  ];
}
function cemeteryShot(): Shot {
  return {
    name: "cemetery", a: CA, b: CB, dust: 0.4,
    draw: (c, p, _u, t, L) => (t < C_POV ? cmWide(c, p, L, t) : cmPov(c, p, L, t)),
    lights: (_u, t) => (t < C_POV ? cmWideLights(t) : cmPovLights(t)),
    amb: (_u, t) => (t < C_POV ? 0.12 : 0.08),
    cam: (_u, t) => {
      if (t < C_POV) return { z: move(t, CA, STOP_T, 1.06, 1.12) + move(t, STOP_T, C_POV, 0, 0.08), cx: move(t, CA, C_POV, 640, 560), cy: move(t, CA, C_POV, 1000, 1030), rot: 0 };
      return { z: move(t, C_POV, CB, 1.08, 1.16), cx: 540, cy: move(t, C_POV, CB, 960, 940), rot: 0 };
    },
  };
}

export const SHOTS_A: Shot[] = [hookShot(), womanShot(), driverShot(), cemeteryShot()];
