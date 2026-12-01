// Horror16 "Nampak Mereka, Mereka Tak Nampak" (Tinta Suluh 13), shots A: hook, intro, missing, search. QUALITY v2 + analytics rules.
// Every time comes from timeline.json via types.ts (CUE / SHOT_RANGE / walkPhase / cricketsOn / mist); in-shot hard cuts land on half
// frames (snap()), and the frame that straddles a hard shot boundary (hook->intro, missing->search) is drawn by the earlier shot (chain()).
// Two passes (dark navy / lit woodcut paper) multiplied by the light map; parallax L(depth); static detail cached ONCE per pass (p.mode)
// in offscreen canvases, only living details drawn per frame. Emissive things (pelita flames, phone screen, LEDs, windows) glow in the
// DARK pass only. People from ./cast (rig v4) sized with sizeFor / SIZE. Scenery = Bukit Kemunting-Sepadok bamboo forest, Bintulu, and a
// Sarawak Malay kampung house on Raya eve.
// NEVER DRAWN: ghosts, creatures, hands from bushes, faces in leaves. The only uncanny device (B's shots) is that searchers look past Ajib;
// in the hook the camera itself is the hiding place and a torch beam crosses it without anyone reacting. Raya details stay warm and real.
//
// LOOP HELPER (B agent's "question" shot must end on hook frame 0):
//   import * as A from "./scenesA";
//   A.drawBambooNight(c: C2, p: Pal, L: (depth: number) => void, t: number, u?: number): void
//       t = the HOOK clock in seconds. Pass (t - QUESTION_END) so the last question frame draws exactly t = 0 = hook frame 0.
//       Negative t is safe (all motion is sin/fmod based; cue events — the beam crossing the camera at CUE("nampak2") — are 0 for t < 2).
//   A.hookLights(t: number): Light[]          same t (torch cones, moon, the lens flare at [nampak2])
//   A.hookCam(t: number): Cam                 the hook camera at hook time t (hookCam(0) === HOOK_CAM0)
//   A.HOOK_CAM0: Cam = { z: 1.05, cx: 540, cy: 960, rot: 0 }   the hook's frame-0 camera
//   A.HOOK_AMB: number                        the hook's ambient (A.hookAmb(t) adds the flare lift; = HOOK_AMB for t < 3)
import { C2, Pal } from "../horror1/paint";
import { Shot, Light, Cam, RGB, SHOT_RANGE, CUE, MOON, TORCH, WARM, DUSK, NOON, PHONE, move, settle, walkPhase, cricketsOn, mist, flick, breeze, W, H } from "./types";
import { lit, fg, fogBand, hash, clamp, lerp, gust } from "./kit";
import { penduduk, penyelamat, kawan, mak, sizeFor, walkDistance, handAnchor } from "./cast";
import type { Joints, SidePose } from "./cast";
import { sideJoints, drawGripFingers } from "../shared/rig4";
import type { Look } from "../shared/rig4";

const TAU = Math.PI * 2;
type P2 = [number, number];
const pc = (p: Pal, l: string, d: string) => (lit(p) ? l : d);
const DK = (p: Pal) => !lit(p);
const sst = (a: number, b: number, x: number) => { const q = clamp((x - a) / (b - a)); return q * q * (3 - 2 * q); };
const pos = (x: number) => Math.max(0, x);
const fmod = (a: number, m: number) => ((a % m) + m) % m;
const gs = (x: number, w: number) => Math.exp(-(x / w) * (x / w));
/** internal hard cuts land between two frames so the 5-sub-frame motion blur never mixes two setups */
const snap = (s: number) => (Math.round(s * 30 - 0.5) + 0.5) / 30;
const spot = (x: number, y: number, r: number, i: number, col: RGB): Light => ({ k: "spot", x, y, r, i, col });
const cone = (o: P2, aim: P2, w: number, i: number, col: RGB = TORCH, beam = 0.8): Light => ({ k: "cone", ox: o[0], oy: o[1], tx: aim[0], ty: aim[1], w, r: w * 1.3, i, col, beam });
const FONT = (px: number, wt = 800) => `${wt} ${Math.round(px * 10) / 10}px "DejaVu Sans", Arial, sans-serif`;
const PELITA: RGB = [255, 190, 110], FIRE: RGB = [255, 150, 70], TUBE: RGB = [225, 240, 255], LED: RGB = [120, 255, 150];

// palette (lit paper woodcut / dark navy)
const BAM = (p: Pal, k = 0) => pc(p, ["#6f7d3e", "#5a672f", "#84904c", "#4c5627"][k & 3], ["#0a1424", "#08111f", "#0c182a", "#060d19"][k & 3]);
const BAMY = (p: Pal) => pc(p, "#aa9c5e", "#121a2a"), SHEATH = (p: Pal) => pc(p, "#b09a6c", "#121626");
const LEAF = (p: Pal, k = 0) => pc(p, ["#5e7038", "#4a5c2a", "#7a8a46", "#3e4c22"][k & 3], ["#07101c", "#091424", "#050c16", "#0b1626"][k & 3]);
const LIT_ = (p: Pal, k = 0) => pc(p, ["#a07a48", "#8a6438", "#b8945a", "#6e5030"][k & 3], ["#0c0e18", "#0a0c16", "#10121e", "#080a12"][k & 3]);
const SOIL = (p: Pal) => pc(p, "#7a5a3c", "#07090f"), MUD = (p: Pal) => pc(p, "#5e4630", "#05070d"), LAT = (p: Pal) => pc(p, "#b0643e", "#1a1424");
const WOOD = (p: Pal) => pc(p, "#9a7a54", "#0f1626"), WOOD2 = (p: Pal) => pc(p, "#76593a", "#0b111f"), ZINC = (p: Pal) => pc(p, "#a8a69a", "#18223a"), RUST = (p: Pal) => pc(p, "#9a5a34", "#1a1426");
const INKL = (p: Pal, a = 1) => pc(p, `rgba(22,14,10,${0.55 * a})`, `rgba(0,0,0,${0.45 * a})`);
const shade = (p: Pal, a = 0.42) => (lit(p) ? `rgba(26,16,10,${a})` : `rgba(0,0,0,${a * 0.9})`);
const hi = (p: Pal, a = 1) => (lit(p) ? `rgba(255,248,222,${0.3 * a})` : `rgba(70,92,132,${0.22 * a})`);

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
/** soft smoke / steam puff (radial gradient, no hard edge) */
function puff(c: C2, p: Pal, x: number, y: number, r: number, a: number, lcol = "226,220,206", dcol = "96,104,124") {
  if (a <= 0.003) return; const col = lit(p) ? lcol : dcol, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${col},${clamp(a)})`); g.addColorStop(0.6, `rgba(${col},${clamp(a * 0.5)})`); g.addColorStop(1, `rgba(${col},0)`);
  c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r);
}
function moth(c: C2, p: Pal, x: number, y: number, s: number, flap: number, rot = 0) {
  c.save(); c.translate(x, y); c.rotate(rot); c.fillStyle = pc(p, "#4a3a28", "#c8c6b0"); const wv = s * (0.3 + 0.7 * flap);
  c.beginPath(); c.ellipse(-wv * 0.55, 0, wv * 0.6, s * 0.42, 0.5, 0, TAU); c.ellipse(wv * 0.55, 0, wv * 0.6, s * 0.42, -0.5, 0, TAU); c.fill(); c.restore();
}
function fireflies(c: C2, t: number, n: number, x0: number, x1: number, y0: number, y1: number, seed: number, amt = 1, r = 12) {
  for (let i = 0; i < n; i++) {
    const fx = x0 + hash(i * 3.1 + seed) * (x1 - x0) + 30 * Math.sin(t * 0.3 + i * 1.7), fy = y0 + hash(i * 5.3 + seed) * (y1 - y0) + 16 * Math.sin(t * 0.45 + i);
    const fa = amt * (0.15 + 0.85 * Math.pow(pos(Math.sin(t * 1.1 + i * 2.2 + seed)), 2)); glowDot(c, fx, fy, r, fa * 0.7, "214,255,160"); c.fillStyle = `rgba(235,255,190,${clamp(fa)})`; c.beginPath(); c.arc(fx, fy, 1.6, 0, TAU); c.fill();
  }
}
/** bird in flight (s = half wingspan) */
function flyer(c: C2, x: number, y: number, s: number, flap: number, fill: string) {
  const up = (flap - 0.5) * s * 0.8; c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, s * 0.25, s * 0.09, 0, 0, TAU); c.fill();
  c.strokeStyle = fill; c.lineWidth = Math.max(1.2, s * 0.12); c.beginPath(); c.moveTo(x - s, y - up); c.quadraticCurveTo(x - s * 0.4, y - up * 0.3 - s * 0.15, x, y); c.quadraticCurveTo(x + s * 0.4, y - up * 0.3 - s * 0.15, x + s, y - up); c.stroke();
}
/** rhinoceros hornbill silhouette (big casque bill, white tail band in lit pass), gliding */
function hornbill(c: C2, p: Pal, x: number, y: number, s: number, flap: number) {
  const f = pc(p, "#1e1a16", "#03050b"), up = (flap - 0.5) * s * 0.5; c.fillStyle = f;
  c.beginPath(); c.ellipse(x, y, s * 0.5, s * 0.14, 0, 0, TAU); c.fill();
  c.beginPath(); c.moveTo(x + s * 0.45, y - s * 0.06); c.quadraticCurveTo(x + s * 0.85, y - s * 0.02, x + s * 0.98, y + s * 0.1); c.lineTo(x + s * 0.5, y + s * 0.06); c.fill(); // bill
  c.fillStyle = pc(p, "#c8682a", "#0a0c14"); c.beginPath(); c.ellipse(x + s * 0.64, y - s * 0.08, s * 0.16, s * 0.05, 0.2, 0, TAU); c.fill(); // casque
  c.fillStyle = f; c.beginPath(); c.moveTo(x - s * 0.25, y); c.quadraticCurveTo(x - s * 0.1, y - up - s * 0.5, x + s * 0.05, y - up - s * 0.8); c.quadraticCurveTo(x + s * 0.15, y - up * 0.4 - s * 0.3, x + s * 0.2, y); c.fill(); // wing
  c.fillStyle = pc(p, "#f0ebe0", "#2a3450"); c.fillRect(x - s * 0.78, y - s * 0.07, s * 0.16, s * 0.12); c.fillStyle = f; c.fillRect(x - s * 0.95, y - s * 0.06, s * 0.17, s * 0.1);
}
function cricket(c: C2, p: Pal, x: number, y: number, s: number, chirp: number, rot = 0) {
  c.save(); c.translate(x, y); c.rotate(rot); c.fillStyle = pc(p, "#5a6a2a", "#060a14"); c.strokeStyle = c.fillStyle as string; c.lineWidth = Math.max(1, s * 0.06);
  c.beginPath(); c.ellipse(0, 0, s * 0.5, s * 0.14, 0, 0, TAU); c.fill(); c.beginPath(); c.arc(s * 0.5, -s * 0.04, s * 0.13, 0, TAU); c.fill();
  c.beginPath(); c.moveTo(-s * 0.1, 0); c.lineTo(-s * 0.35, -s * (0.35 + 0.08 * chirp)); c.lineTo(-s * 0.6, s * 0.18); c.moveTo(s * 0.2, s * 0.08); c.lineTo(s * 0.25, s * 0.3); c.moveTo(s * 0.6, -s * 0.1); c.quadraticCurveTo(s * 0.9, -s * 0.6, s * 1.2, -s * 0.5); c.stroke();
  c.restore();
}
/** cicada on a culm (wings folded), body throbbing with the cricket bed */
function cicada(c: C2, p: Pal, x: number, y: number, s: number, buzz: number) {
  c.fillStyle = pc(p, "#3a3424", "#04060c"); c.beginPath(); c.ellipse(x, y, s * 0.18, s * 0.5 * (1 + 0.04 * buzz), 0, 0, TAU); c.fill();
  c.fillStyle = pc(p, "rgba(220,226,214,0.55)", "rgba(80,100,140,0.35)"); c.beginPath(); c.ellipse(x - s * 0.1, y + s * 0.2, s * 0.14, s * 0.55, 0.12, 0, TAU); c.ellipse(x + s * 0.1, y + s * 0.2, s * 0.14, s * 0.55, -0.12, 0, TAU); c.fill();
}
function web(c: C2, p: Pal, x: number, y: number, r: number, t: number, a = 1) {
  const b = 1 + 0.03 * Math.sin(t * 0.9); c.strokeStyle = pc(p, `rgba(250,248,240,${0.5 * a})`, `rgba(150,170,210,${0.35 * a})`); c.lineWidth = 0.9; c.beginPath();
  for (let i = 0; i < 9; i++) { const an = (i / 9) * TAU; c.moveTo(x, y); c.lineTo(x + Math.cos(an) * r * b, y + Math.sin(an) * r); }
  for (let k = 1; k < 6; k++) { const rr = (k / 6) * r; for (let i = 0; i <= 9; i++) { const an = (i / 9) * TAU, px = x + Math.cos(an) * rr * b, py = y + Math.sin(an) * rr + 2 * Math.sin(i + k); i ? c.lineTo(px, py) : c.moveTo(px, py); } }
  c.stroke();
}
function ant(c: C2, x: number, y: number, s: number, a: number, col: string) {
  c.fillStyle = col; const ca = Math.cos(a), sa = Math.sin(a); for (let k = -1; k <= 1; k++) { c.beginPath(); c.arc(x + ca * k * s * 0.7, y + sa * k * s * 0.7, s * (k === 1 ? 0.42 : 0.32), 0, TAU); c.fill(); }
}
/** falling bamboo leaf: spins and rocks down through [y0, y1] with period per; i = index */
function fallLeaf(c: C2, p: Pal, t: number, i: number, x0: number, x1: number, y0: number, y1: number, per: number, s: number) {
  const q = fmod(t / per + hash(i * 3.7), 1), x = x0 + hash(i * 1.3) * (x1 - x0) + 40 * Math.sin(q * 9 + i), y = lerp(y0, y1, q), a = 1.2 * Math.sin(q * 11 + i) + 0.4;
  const al = clamp(Math.min(q * 6, (1 - q) * 6)); if (al <= 0) return;
  c.globalAlpha = al; leafS(c, x, y, s, a, s * 0.16 * (0.4 + 0.6 * Math.abs(Math.cos(q * 13 + i))), LIT_(p, i)); c.globalAlpha = 1;
}
/** expanding drip rings on a puddle (calm cadence) */
function rings(c: C2, p: Pal, x: number, y: number, t: number, per: number, seed: number, s = 1) {
  const q = fmod(t / per + hash(seed), 1); c.strokeStyle = pc(p, `rgba(250,246,236,${0.6 * (1 - q)})`, `rgba(140,160,200,${0.45 * (1 - q)})`); c.lineWidth = 1.4;
  for (let k = 0; k < 2; k++) { const r = (q * 34 - k * 10) * s; if (r > 0) { c.beginPath(); c.ellipse(x, y, r, r * 0.28, 0, 0, TAU); c.stroke(); } }
}
function groundShadow(c: C2, p: Pal, x: number, y: number, rx: number, ry: number, a = 0.4) { c.fillStyle = shade(p, a); c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fill(); }

// ------------------------------------------------------------------ bamboo + forest kit
/** lanceolate leaf (bamboo): base (x, y), length L, angle a, half-width w */
function leafS(c: C2, x: number, y: number, L: number, a: number, w: number, fill: string) {
  const ca = Math.cos(a), sa = Math.sin(a), nx = -sa, ny = ca; c.fillStyle = fill; c.beginPath(); c.moveTo(x, y);
  c.quadraticCurveTo(x + ca * L * 0.4 + nx * w, y + sa * L * 0.4 + ny * w, x + ca * L, y + sa * L); c.quadraticCurveTo(x + ca * L * 0.4 - nx * w, y + sa * L * 0.4 - ny * w, x, y); c.fill();
}
/** a bamboo twig with drooping leaves from (x, y), heading ang (0 = right, + = down), sway rad */
function spray(c: C2, p: Pal, x: number, y: number, len: number, ang: number, sway: number, seed: number, col: string, lw = 1.4) {
  const a = ang + sway * 0.4, ex = x + Math.cos(a) * len, ey = y + Math.sin(a) * len + len * 0.22, mx = x + Math.cos(a) * len * 0.5, my = y + Math.sin(a) * len * 0.5;
  c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(mx, my, ex, ey); c.stroke();
  const n = 5 + Math.floor(hash(seed) * 4);
  for (let j = 0; j < n; j++) {
    const q = 0.3 + (0.7 * j) / n, qx = (1 - q) * (1 - q) * x + 2 * (1 - q) * q * mx + q * q * ex, qy = (1 - q) * (1 - q) * y + 2 * (1 - q) * q * my + q * q * ey, sd = j % 2 ? 1 : -1;
    const la = Math.PI / 2 + (Math.cos(a) >= 0 ? -1 : 1) * (0.55 + 0.35 * hash(seed + j * 1.7)) + sd * 0.3 + sway * (0.6 + q), L = len * (0.3 + 0.16 * hash(seed + j * 2.3));
    leafS(c, qx, qy, L, la, L * 0.13, col);
  }
  leafS(c, ex, ey, len * 0.34, a + 0.5 + sway, len * 0.045, col);
}
type CulmO = { sway?: number; sheath?: number; detail?: number; rim?: number };
/** one bamboo culm from ground (x, yb) up to yt; w = base width; lean = dx per px of height; tapered, slightly bowed, with nodes (ridge +
 *  wax band), light + shade sides, woodcut ticks, papery sheaths peeling at the lower nodes, buds/branch stubs higher up. */
function culm(k: C2, p: Pal, x: number, yb: number, yt: number, w: number, lean: number, seed: number, col: string, o: CulmO = {}) {
  const hg = yb - yt, sw = o.sway ?? 0, n = 16, det = o.detail ?? 1;
  const cx = (q: number) => x + lean * hg * q + sw * q * q + w * 0.3 * Math.sin(q * 2.1 + seed), wd = (q: number) => w * (1 - 0.32 * q), yq = (q: number) => yb - hg * q;
  const band = (f0: number, f1: number, fill: string) => { k.fillStyle = fill; k.beginPath(); for (let i = 0; i <= n; i++) { const q = i / n; k.lineTo(cx(q) - wd(q) / 2 + wd(q) * f0, yq(q)); } for (let i = n; i >= 0; i--) { const q = i / n; k.lineTo(cx(q) - wd(q) / 2 + wd(q) * f1, yq(q)); } k.closePath(); k.fill(); };
  band(0, 1, col); band(0.14, 0.34, hi(p, o.rim ?? 1)); band(0.68, 1, shade(p, 0.32));
  if (det <= 0) return;
  // nodes: internodes lengthen up the culm
  let q = (w * (0.8 + hash(seed) * 1.6)) / hg, i = 0;
  while (q < 1) {
    const yy = yq(q), xx = cx(q), ww = wd(q);
    k.strokeStyle = INKL(p, 0.9); k.lineWidth = Math.max(1, w * 0.05); k.beginPath(); k.moveTo(xx - ww / 2, yy); k.quadraticCurveTo(xx, yy + w * 0.08, xx + ww / 2, yy); k.stroke();
    k.strokeStyle = hi(p, 1.4); k.lineWidth = Math.max(1, w * 0.04); k.beginPath(); k.moveTo(xx - ww / 2 + 1, yy - w * 0.07); k.quadraticCurveTo(xx, yy + w * 0.01, xx + ww / 2 - 1, yy - w * 0.07); k.stroke();
    if (lit(p) && det > 0.5) { k.fillStyle = "rgba(240,236,220,0.28)"; k.fillRect(xx - ww / 2, yy + w * 0.06, ww, w * 0.18); } // wax band under the node
    if (o.sheath && q < o.sheath && hash(seed + i * 3.1) > 0.62) { // papery sheath clinging / peeling at the node
      const sd = hash(seed + i * 5.3) > 0.5 ? 1 : -1, peel = 0.1 + 0.5 * hash(seed + i * 7.7), sl = w * (1.1 + 0.9 * hash(seed + i));
      k.fillStyle = SHEATH(p); k.beginPath(); k.moveTo(xx - ww / 2, yy + 2); k.lineTo(xx + ww / 2, yy + 2); k.lineTo(xx + sd * (ww * 0.5 + peel * sl * 0.5), yy + sl); k.lineTo(xx - sd * ww * 0.2, yy + sl * 0.7); k.closePath(); k.fill();
      if (lit(p)) { k.strokeStyle = "rgba(60,36,16,0.5)"; k.lineWidth = 1; k.beginPath(); for (let j = 0; j < 4; j++) { k.moveTo(xx - ww / 2 + (j * ww) / 4, yy + 3); k.lineTo(xx + sd * peel * sl * 0.4 + (j - 2) * 3, yy + sl * 0.9); } k.stroke(); }
    } else if (q > 0.35 && hash(seed + i * 9.1) > 0.55) { const sd = i % 2 ? 1 : -1; k.strokeStyle = col; k.lineWidth = Math.max(1, w * 0.07); k.beginPath(); k.moveTo(xx + sd * ww * 0.4, yy - 2); k.lineTo(xx + sd * (ww * 0.4 + w * 0.6), yy - w * 0.8); k.stroke(); } // branch stub
    i++; q += (w * (4.2 + 2.4 * q + 1.2 * hash(seed + i * 2.9))) / hg;
  }
  if (lit(p) && det > 0.5) { // woodcut ticks on the shade side + edge lines
    k.strokeStyle = "rgba(22,14,10,0.35)"; k.lineWidth = 1; k.beginPath(); const nt = Math.floor(hg / 14);
    for (let j = 0; j < nt; j++) { const qq = (j + hash(seed + j)) / nt, xx = cx(qq) + wd(qq) * (0.25 + 0.2 * hash(j * 1.3 + seed)), yy = yq(qq); k.moveTo(xx, yy); k.lineTo(xx + wd(qq) * 0.18, yy - 2); } k.stroke();
    k.strokeStyle = "rgba(22,14,10,0.6)"; k.lineWidth = 1.3; k.beginPath(); for (let j = 0; j <= n; j++) { const qq = j / n; k.lineTo(cx(qq) + wd(qq) / 2, yq(qq)); } k.stroke();
  }
}
/** a clump of culms fanning out of one base mound; leaf sprays on the upper nodes; sheaths + litter piled at the base */
function clump(k: C2, p: Pal, x: number, yb: number, yt: number, n: number, spread: number, w: number, seed: number, o: { yellow?: number; sprays?: number; ycut?: number } = {}) {
  const sprays: [number, number, number, number][] = [];
  for (let i = 0; i < n; i++) {
    const s = n === 1 ? 0 : i / (n - 1) - 0.5, bx = x + s * spread + (hash(seed + i) - 0.5) * spread * 0.3, ww = w * (0.65 + 0.5 * hash(seed + i * 2.2)), ln = s * 0.16 + (hash(seed + i * 3.3) - 0.5) * 0.06;
    const yel = (o.yellow ?? 0) > hash(seed + i * 4.4), col = yel ? BAMY(p) : BAM(p, i);
    culm(k, p, bx, yb + hash(seed + i * 5.5) * 12, yt + hash(seed + i * 6.6) * 120, ww, ln, seed + i * 11, col, { sheath: 0.35 });
    const hg = yb - yt; for (let j = 0; j < (o.sprays ?? 4); j++) { const q = 0.35 + 0.6 * hash(seed + i * 7 + j * 1.9), yy = yb - hg * q; if (o.ycut !== undefined && yy > o.ycut) continue; sprays.push([bx + ln * hg * q + ww * 0.3 * Math.sin(q * 2.1 + seed + i * 11), yy, s >= 0 ? 1 : -1, i * 13 + j]); }
  }
  for (const [sx, sy, sd, j] of sprays) spray(k, p, sx, sy, 60 + 70 * hash(seed + j), sd > 0 ? -0.25 + 0.4 * hash(j) : Math.PI + 0.25 - 0.4 * hash(j), 0, seed + j * 3, LEAF(p, j), 1.6);
  // base mound: old sheaths, litter, root fibres
  for (let i = 0; i < 26; i++) { const xx = x + (hash(seed + i * 8.1) - 0.5) * (spread + w * 2), yy = yb + 4 + hash(seed + i * 2.7) * 18; leafS(k, xx, yy, 18 + 24 * hash(i + seed), Math.PI + (hash(i * 3 + seed) - 0.5) * 0.8, 4, i % 3 ? LIT_(p, i) : SHEATH(p)); }
  k.strokeStyle = INKL(p, 0.7); k.lineWidth = 1.2; k.beginPath(); for (let i = 0; i < 14; i++) { const xx = x + (hash(seed + i * 4.9) - 0.5) * spread; k.moveTo(xx, yb); k.quadraticCurveTo(xx + (hash(i) - 0.5) * 30, yb + 10, xx + (hash(i * 2) - 0.5) * 50, yb + 18); } k.stroke();
}
/** fallen leaf litter field */
function litter(k: C2, p: Pal, x0: number, x1: number, y0: number, y1: number, n: number, seed: number, s = 1) {
  for (let i = 0; i < n; i++) { const x = x0 + hash(i * 2.3 + seed) * (x1 - x0), y = y0 + hash(i * 4.1 + seed) * (y1 - y0), L = (12 + 22 * hash(i * 6.7 + seed)) * s * (0.6 + 0.6 * (y - y0) / Math.max(1, y1 - y0));
    leafS(k, x, y, L, hash(i * 1.9 + seed) * TAU, L * 0.15, LIT_(p, i)); if (lit(p) && i % 3 === 0) { k.strokeStyle = "rgba(40,24,12,0.4)"; k.lineWidth = 0.8; const a = hash(i * 1.9 + seed) * TAU; k.beginPath(); k.moveTo(x, y); k.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L); k.stroke(); } }
}
function fern(c: C2, p: Pal, x: number, y: number, L: number, a: number, sway: number, col: string, lw = 1.6) {
  const aa = a + sway, ex = x + Math.cos(aa) * L, ey = y + Math.sin(aa) * L + L * 0.25, mx = x + Math.cos(aa) * L * 0.5, my = y + Math.sin(aa) * L * 0.5 - L * 0.05;
  c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(mx, my, ex, ey);
  for (let k = 1; k < 12; k++) { const q = k / 12, qx = (1 - q) * (1 - q) * x + 2 * (1 - q) * q * mx + q * q * ex, qy = (1 - q) * (1 - q) * y + 2 * (1 - q) * q * my + q * q * ey, ll = L * 0.17 * Math.sin(q * Math.PI * 0.9 + 0.2);
    c.moveTo(qx, qy); c.lineTo(qx + Math.cos(aa - 1.2) * ll, qy + Math.sin(aa - 1.2) * ll + ll * 0.3); c.moveTo(qx, qy); c.lineTo(qx + Math.cos(aa + 1.2) * ll, qy + Math.sin(aa + 1.2) * ll + ll * 0.3); }
  c.stroke();
}
function fernClump(c: C2, p: Pal, x: number, y: number, L: number, sway: number, seed: number, col: string, lw = 1.6) {
  for (let j = 0; j < 7; j++) { const a = -Math.PI / 2 + (j / 6 - 0.5) * 2.6 + (hash(seed + j) - 0.5) * 0.2; fern(c, p, x, y, L * (0.7 + 0.4 * hash(seed + j * 2)), a, sway * (0.5 + hash(j + seed)), col, lw); }
}
function lalang(c: C2, x: number, y: number, h: number, sway: number, seed: number, col: string, lw = 1.5) {
  c.strokeStyle = col; c.lineWidth = lw; c.beginPath();
  for (let j = 0; j < 7; j++) { const s = (j - 3) / 3, hh = h * (0.55 + 0.45 * hash(seed + j)), sw = s * 0.5 + sway; c.moveTo(x + s * 5, y); c.quadraticCurveTo(x + s * 5 + sw * hh * 0.2, y - hh * 0.6, x + s * 5 + sw * hh * 0.6, y - hh); }
  c.stroke();
}
function root(k: C2, p: Pal, x0: number, y0: number, x1: number, y1: number, w: number, seed: number) {
  k.strokeStyle = pc(p, "#5a4630", "#060810"); k.lineWidth = w; k.beginPath(); k.moveTo(x0, y0); k.bezierCurveTo(lerp(x0, x1, 0.3), y0 - 20 + 30 * hash(seed), lerp(x0, x1, 0.7), y1 + 20 - 30 * hash(seed + 1), x1, y1); k.stroke();
  if (lit(p)) { k.strokeStyle = "rgba(255,240,210,0.25)"; k.lineWidth = Math.max(1, w * 0.25); k.stroke(); }
}

// ------------------------------------------------------------------ props: kapcai, parang, pelita, ketupat
/** kapcai (underbone motorbike), side view facing dir. (x,y) = rear-wheel ground contact; hp = rider standing height (scale). Returns key points. */
function kapcai(c: C2, p: Pal, x: number, y: number, hp: number, dir: 1 | -1, o: { helmet?: boolean } = {}) {
  const m = hp / 1.7, r = 0.29 * m, wb = 1.24 * m;
  c.save(); c.translate(x, y); c.scale(dir, 1);
  const body = pc(p, "#8a2a24", "#0c0e1a"), dk = pc(p, "#1c1612", "#020306"), chrome = pc(p, "#cfc8b8", "#26304a");
  c.fillStyle = shade(p, 0.4); c.beginPath(); c.ellipse(wb * 0.5, 2, wb * 0.75, r * 0.2, 0, 0, TAU); c.fill();
  for (const wx of [0, wb]) {
    c.fillStyle = dk; c.beginPath(); c.arc(wx, -r, r, 0, TAU); c.fill();
    c.fillStyle = pc(p, "#8a8478", "#121a2c"); c.beginPath(); c.arc(wx, -r, r * 0.68, 0, TAU); c.fill();
    c.fillStyle = dk; c.beginPath(); c.arc(wx, -r, r * 0.6, 0, TAU); c.fill();
    c.strokeStyle = chrome; c.lineWidth = Math.max(1, m * 0.012); c.beginPath(); for (let k = 0; k < 5; k++) { const a = 0.4 + (k / 5) * TAU; c.moveTo(wx, -r); c.lineTo(wx + Math.cos(a) * r * 0.62, -r + Math.sin(a) * r * 0.62); } c.stroke();
    c.fillStyle = chrome; c.beginPath(); c.arc(wx, -r, r * 0.12, 0, TAU); c.fill();
    if (lit(p)) { c.strokeStyle = "rgba(40,30,20,0.6)"; c.lineWidth = 1; c.beginPath(); for (let k = 0; k < 24; k++) { const a = (k / 24) * TAU; c.moveTo(wx + Math.cos(a) * r * 0.86, -r + Math.sin(a) * r * 0.86); c.lineTo(wx + Math.cos(a) * r * 0.98, -r + Math.sin(a) * r * 0.98); } c.stroke(); } // tread
  }
  c.strokeStyle = dk; c.lineWidth = m * 0.04; c.beginPath(); c.moveTo(0, -r); c.lineTo(wb * 0.38, -r * 1.35); c.moveTo(0, -r); c.lineTo(wb * 0.05, -r * 2.5); c.stroke();
  c.strokeStyle = chrome; c.lineWidth = m * 0.035; c.beginPath(); c.moveTo(-r * 0.4, -r * 0.75); c.quadraticCurveTo(wb * 0.2, -r * 0.6, wb * 0.45, -r * 1.05); c.stroke(); // exhaust
  c.strokeStyle = body; c.lineWidth = m * 0.06; c.beginPath(); c.moveTo(wb * 0.3, -r * 1.5); c.quadraticCurveTo(wb * 0.55, -r * 1.2, wb * 0.82, -r * 3.0); c.stroke();
  c.fillStyle = body; c.beginPath(); c.moveTo(wb * 0.7, -r * 1.4); c.quadraticCurveTo(wb * 0.66, -r * 2.6, wb * 0.82, -r * 3.3); c.lineTo(wb * 0.9, -r * 3.2); c.quadraticCurveTo(wb * 0.78, -r * 2.2, wb * 0.82, -r * 1.3); c.closePath(); c.fill(); // leg shield
  c.strokeStyle = chrome; c.lineWidth = m * 0.035; c.beginPath(); c.moveTo(wb, -r); c.lineTo(wb * 0.86, -r * 3.4); c.stroke(); // fork
  c.fillStyle = body; c.beginPath(); c.moveTo(-r * 0.6, -r * 2.15); c.quadraticCurveTo(wb * 0.2, -r * 2.5, wb * 0.5, -r * 2.2); c.lineTo(wb * 0.45, -r * 1.55); c.quadraticCurveTo(wb * 0.1, -r * 1.4, -r * 0.5, -r * 1.7); c.closePath(); c.fill(); // rear cowl
  c.fillStyle = dk; c.beginPath(); c.moveTo(-r * 0.3, -r * 2.25); c.quadraticCurveTo(wb * 0.15, -r * 2.7, wb * 0.52, -r * 2.35); c.lineTo(wb * 0.5, -r * 2.15); c.lineTo(-r * 0.3, -r * 2.1); c.closePath(); c.fill(); // seat
  c.strokeStyle = chrome; c.lineWidth = m * 0.02; c.beginPath(); c.moveTo(-r * 0.75, -r * 2.25); c.lineTo(-r * 0.05, -r * 2.25); c.stroke(); // rack
  c.fillStyle = pc(p, "#d83020", "#2a0a10"); c.fillRect(-r * 0.75, -r * 2.15, r * 0.25, r * 0.16); // tail light (glow added live)
  c.strokeStyle = dk; c.lineWidth = m * 0.035; c.beginPath(); c.moveTo(wb * 0.86, -r * 3.4); c.lineTo(wb * 0.74, -r * 3.62); c.moveTo(wb * 0.8, -r * 3.5); c.lineTo(wb * 0.72, -r * 4.05); c.stroke(); // bar + mirror stalk
  c.fillStyle = dk; c.beginPath(); c.ellipse(wb * 0.71, -r * 4.12, r * 0.13, r * 0.08, 0.3, 0, TAU); c.fill(); // mirror
  c.fillStyle = body; c.beginPath(); c.ellipse(wb * 0.9, -r * 3.35, r * 0.28, r * 0.2, 0.3, 0, TAU); c.fill();
  c.fillStyle = pc(p, "#f4ecd8", "#1a2236"); c.beginPath(); c.ellipse(wb * 0.98, -r * 3.32, r * 0.08, r * 0.13, 0, 0, TAU); c.fill();
  c.strokeStyle = pc(p, "#5a5a50", "#0d1424"); c.lineWidth = Math.max(1, m * 0.012); c.strokeRect(wb * 0.95, -r * 3.15, r * 0.7, r * 0.5); c.beginPath(); for (let k = 1; k < 4; k++) { c.moveTo(wb * 0.95 + (k * r * 0.7) / 4, -r * 3.15); c.lineTo(wb * 0.95 + (k * r * 0.7) / 4, -r * 2.65); } c.stroke(); // basket
  c.fillStyle = dk; c.fillRect(wb * 0.38, -r * 1.05, r * 0.3, r * 0.08); // footpeg
  c.strokeStyle = dk; c.lineWidth = m * 0.025; c.beginPath(); c.moveTo(wb * 0.3, -r * 1.2); c.lineTo(wb * 0.22, -r * 0.02); c.stroke(); // side stand
  if (lit(p)) { c.strokeStyle = "rgba(255,240,220,0.45)"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-r * 0.4, -r * 2.1); c.quadraticCurveTo(wb * 0.2, -r * 2.42, wb * 0.45, -r * 2.15); c.moveTo(wb * 0.72, -r * 1.6); c.quadraticCurveTo(wb * 0.7, -r * 2.5, wb * 0.82, -r * 3.15); c.stroke(); }
  if (o.helmet) { c.fillStyle = pc(p, "#e8e0cc", "#1a2238"); c.beginPath(); c.arc(wb * 0.72, -r * 3.95, r * 0.34, Math.PI * 0.95, Math.PI * 2.05); c.closePath(); c.fill(); c.fillStyle = dk; c.fillRect(wb * 0.62, -r * 3.97, r * 0.4, r * 0.08); } // helmet hung on the mirror
  c.restore();
  return { tail: [x - dir * r * 0.62, y - r * 2.07] as P2, lamp: [x + dir * wb * 0.98, y - r * 3.32] as P2, mirror: [x + dir * wb * 0.71, y - r * 4.12] as P2, exhaust: [x - dir * r * 0.4, y - r * 0.75] as P2, r, wb };
}
/** parang in the near fist: wooden handle + rattan binding, broad blade widening to a clipped tip (fingers drawn over the handle) */
function parang(c: C2, p: Pal, J: Joints, fill: string) {
  const a = handAnchor(J, "B"), u = J.u, vx = Math.sin(a.ang), vy = Math.cos(a.ang), nx = -vy, ny = vx, d = J.d, o: P2 = [a.x, a.y];
  const P = (s: number, n: number): P2 => [o[0] + vx * s * u + nx * n * u * d, o[1] + vy * s * u + ny * n * u * d];
  c.fillStyle = pc(p, "#6a4a2a", fill); c.beginPath(); const h0 = P(-0.035, 0), h1 = P(0.03, 0); c.moveTo(h0[0] + nx * 0.012 * u, h0[1] + ny * 0.012 * u); c.lineTo(h1[0] + nx * 0.011 * u, h1[1] + ny * 0.011 * u); c.lineTo(h1[0] - nx * 0.011 * u, h1[1] - ny * 0.011 * u); c.lineTo(h0[0] - nx * 0.012 * u, h0[1] - ny * 0.012 * u); c.fill();
  c.fillStyle = pc(p, "#c8ccc4", "#1c2640"); c.beginPath(); const b: P2[] = [P(0.03, -0.008), P(0.2, -0.012), P(0.235, 0.0), P(0.225, 0.03), P(0.12, 0.022), P(0.03, 0.01)]; b.forEach((q, i) => (i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]))); c.closePath(); c.fill();
  c.strokeStyle = pc(p, "rgba(255,255,250,0.8)", "rgba(110,130,170,0.6)"); c.lineWidth = Math.max(1, u * 0.003); c.beginPath(); const e0 = P(0.04, 0.009), e1 = P(0.22, 0.027); c.moveTo(e0[0], e0[1]); c.lineTo(e1[0], e1[1]); c.stroke(); // clean edge
  c.strokeStyle = INKL(p, 0.8); c.lineWidth = Math.max(1, u * 0.002); c.beginPath(); b.forEach((q, i) => (i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]))); c.closePath(); c.stroke();
  c.strokeStyle = pc(p, "#c8a870", "#1a2238"); c.lineWidth = Math.max(1, u * 0.003); c.beginPath(); for (let i = 0; i < 3; i++) { const q = P(-0.02 + i * 0.012, 0); c.moveTo(q[0] + nx * 0.012 * u, q[1] + ny * 0.012 * u); c.lineTo(q[0] - nx * 0.012 * u, q[1] - ny * 0.012 * u); } c.stroke();
  drawGripFingers(c, J, "B", fill);
}
/** pelita: bamboo pole with a small tin oil lamp on top; flame (lit = 0..1) breathes; glow in the dark pass. (x, y) = foot of the pole */
function pelita(c: C2, p: Pal, x: number, y: number, h: number, t: number, on: number, seed: number) {
  const top = y - h, w = Math.max(2, h * 0.05);
  c.strokeStyle = pc(p, "#8a7a48", "#0c1222"); c.lineWidth = w; c.beginPath(); c.moveTo(x, y); c.lineTo(x + h * 0.02, top); c.stroke();
  c.strokeStyle = INKL(p, 0.8); c.lineWidth = Math.max(1, w * 0.3); c.beginPath(); for (let i = 1; i < 4; i++) { const yy = y - (h * i) / 4; c.moveTo(x - w / 2, yy); c.lineTo(x + w / 2, yy); } c.stroke();
  c.fillStyle = pc(p, "#7a7468", "#141c30"); c.fillRect(x + h * 0.02 - w * 1.1, top - h * 0.11, w * 2.2, h * 0.11); // tin
  c.strokeStyle = pc(p, "#3a342c", "#05070d"); c.lineWidth = Math.max(1, w * 0.3); c.beginPath(); c.moveTo(x + h * 0.02, top - h * 0.11); c.lineTo(x + h * 0.02, top - h * 0.14); c.stroke(); // wick
  if (on <= 0.01) return;
  const fx = x + h * 0.02 + Math.sin(t * 3.1 + seed) * w * 0.3, fy = top - h * 0.15, fh = h * 0.13 * on * (0.85 + 0.1 * Math.sin(t * 7.3 + seed) + 0.05 * Math.sin(t * 13.1 + seed * 2)), fw = w * 0.9 * on;
  if (DK(p)) { glowDot(c, fx, fy - fh * 0.3, h * 0.9 * on, 0.5 * on, "255,180,100"); glowDot(c, fx, fy - fh * 0.3, h * 0.25, 0.8 * on, "255,220,150"); }
  c.fillStyle = pc(p, "#fff2c0", "rgba(255,226,150,0.95)"); c.beginPath(); c.moveTo(fx - fw, fy); c.quadraticCurveTo(fx - fw * 0.9, fy - fh * 0.6, fx + Math.sin(t * 5 + seed) * fw * 0.5, fy - fh); c.quadraticCurveTo(fx + fw * 0.9, fy - fh * 0.6, fx + fw, fy); c.closePath(); c.fill();
  c.fillStyle = pc(p, "rgba(40,30,20,0.35)", "rgba(60,40,30,0.25)"); for (let i = 0; i < 3; i++) { const q = fmod(t * 0.4 + i / 3 + seed, 1); c.beginPath(); c.arc(fx + Math.sin(q * 6 + i) * w * 1.5, fy - fh - q * h * 0.5, w * (0.4 + q), 0, TAU); c.fill(); } // thin soot smoke
}
/** ketupat bunch hanging from (x, y) on a string: woven diamonds with palm-leaf tails, swaying */
function ketupat(c: C2, p: Pal, x: number, y: number, s: number, n: number, t: number, seed: number) {
  const sw = 0.06 * Math.sin(t * 1.1 + seed) + 0.03 * Math.sin(t * 2.3 + seed * 2);
  for (let i = 0; i < n; i++) {
    const L = s * (1.2 + 0.9 * i + 0.4 * hash(seed + i)), a = sw + (i - (n - 1) / 2) * 0.12, kx = x + Math.sin(a) * L, ky = y + Math.cos(a) * L;
    c.strokeStyle = pc(p, "#6a7a3a", "#0a1220"); c.lineWidth = Math.max(1, s * 0.05); c.beginPath(); c.moveTo(x, y); c.lineTo(kx, ky - s * 0.5); c.stroke();
    c.save(); c.translate(kx, ky); c.rotate(Math.PI / 4 + a * 0.5);
    c.fillStyle = pc(p, i % 2 ? "#b8b05a" : "#a8a24e", "#141c2a"); c.fillRect(-s * 0.36, -s * 0.36, s * 0.72, s * 0.72);
    c.strokeStyle = pc(p, "rgba(70,60,20,0.65)", "rgba(0,0,0,0.5)"); c.lineWidth = Math.max(0.8, s * 0.035); c.beginPath(); for (let k = -2; k <= 2; k++) { c.moveTo(-s * 0.36, k * s * 0.14); c.lineTo(s * 0.36, k * s * 0.14); c.moveTo(k * s * 0.14, -s * 0.36); c.lineTo(k * s * 0.14, s * 0.36); } c.stroke();
    c.strokeStyle = pc(p, "#8a8a3a", "#0c1422"); c.lineWidth = Math.max(1, s * 0.06); c.beginPath(); c.moveTo(s * 0.36, s * 0.36); c.lineTo(s * 0.62, s * 0.7); c.moveTo(s * 0.3, s * 0.36); c.lineTo(s * 0.4, s * 0.8); c.stroke();
    c.restore();
  }
}
/** sideJoints for Ajib before he is drawn (same look/pose as penduduk seed 4) so the rolled gunny sack can go BEHIND his back */
const AJIB_SEED = 4;
const ajibLook: Look = { age: "adult", hairStyle: "cap", thin: hash(AJIB_SEED * 13.7 + 6 * 3.31) < 0.5 };
function ajib(c: C2, p: Pal, x: number, y: number, Hh: number, pose0: SidePose, t: number, o: { sack?: boolean; parang?: boolean; act?: "stand" | "listen" | "cupEar" | "point" | "call" } = {}) {
  const pose: SidePose = { idle: { t, seed: AJIB_SEED, amount: 0.85 }, gripB: o.parang === false ? undefined : "fist", ...pose0 };
  if (o.sack !== false) { // rolled guni (gunny sack) tied across the back with raffia; drawn behind the body
    const J0 = sideJoints(x, y, Hh, pose, ajibLook), d = J0.d, sh = J0.sh, hp = J0.hip, u = Hh;
    const bx = lerp(sh[0], hp[0], 0.4) - d * 0.085 * u, by = lerp(sh[1], hp[1], 0.4);
    c.save(); c.translate(bx, by); c.rotate(-d * 0.18); c.fillStyle = pc(p, "#b49a6a", p.fig); c.beginPath(); c.roundRect(-0.045 * u, -0.17 * u, 0.09 * u, 0.3 * u, 0.04 * u); c.fill();
    c.strokeStyle = pc(p, "rgba(70,50,24,0.6)", "rgba(80,100,140,0.35)"); c.lineWidth = Math.max(1, u * 0.002); c.beginPath(); for (let i = 0; i < 9; i++) { const yy = -0.15 * u + i * 0.034 * u; c.moveTo(-0.04 * u, yy); c.lineTo(0.04 * u, yy + 0.008 * u); } c.stroke();
    c.strokeStyle = pc(p, "#d8c070", "#2a3450"); c.lineWidth = Math.max(1, u * 0.004); c.beginPath(); c.moveTo(-0.05 * u, -0.08 * u); c.lineTo(0.05 * u, -0.08 * u); c.moveTo(-0.05 * u, 0.06 * u); c.lineTo(0.05 * u, 0.06 * u); c.stroke();
    c.restore();
  }
  const J = penduduk(c, p, x, y, Hh, p.fig, pose, { t, seed: AJIB_SEED, act: o.act ?? "stand" });
  if (o.sack !== false) { c.strokeStyle = pc(p, "#d8c070", "rgba(80,100,140,0.6)"); c.lineWidth = Math.max(1, Hh * 0.004); c.beginPath(); c.moveTo(J.sh[0] + J.d * 0.03 * Hh, J.sh[1] - 0.01 * Hh); c.quadraticCurveTo(J.sh[0] + J.d * 0.05 * Hh, lerp(J.sh[1], J.hip[1], 0.5), J.hip[0] - J.d * 0.02 * Hh, J.hip[1] - 0.04 * Hh); c.stroke(); } // raffia strap across the chest
  if (o.parang !== false) parang(c, p, J, p.fig);
  return J;
}
function torchPose(x: number, y: number, h: number, d: 1 | -1, aim: P2, extra: SidePose = {}): SidePose {
  const sh: P2 = [x + d * 0.01 * h, y - 0.8 * h], dx = aim[0] - sh[0], dy = aim[1] - sh[1], L = Math.hypot(dx, dy) || 1;
  return { dir: d, torch: "F", torchOn: 1, gripF: "torch", reachF: [sh[0] + (dx / L) * 0.24 * h, sh[1] + (dy / L) * 0.24 * h + 0.03 * h], ...extra };
}
const torchLens = (x: number, y: number, h: number, d: 1 | -1, aim: P2): P2 => {
  const sh: P2 = [x + d * 0.01 * h, y - 0.8 * h], dx = aim[0] - sh[0], dy = aim[1] - sh[1], L = Math.hypot(dx, dy) || 1;
  return [sh[0] + (dx / L) * 0.32 * h, sh[1] + (dy / L) * 0.32 * h + 0.03 * h];
};

// ================================================================== 1 HOOK: night, hiding among the bamboo; torch beams sweep between the culms from both sides,
// Ajib's kapcai parked at the forest edge behind; at [nampak2] the right searcher's beam crosses the camera (flare) and moves on — nobody reacts.
const [HA, HB] = SHOT_RANGE("hook"), NAMPAK2 = CUE("nampak2");
export const HOOK_CAM0: Cam = { z: 1.05, cx: 540, cy: 960, rot: 0 };
export const HOOK_AMB = 0.075;
const BIKE: P2 = [455, 1070], BIKE_HP = 360;
const LS = { x: 292, y: 1188, h: 470, d: 1 as const }, RS = { x: 842, y: 1168, h: 432, d: -1 as const };
const SWP0 = NAMPAK2 - 0.75, SWP1 = NAMPAK2 + 0.75;
const aimL = (t: number): P2 => [610 + 230 * Math.sin(0.62 * t + 0.2), 1075 + 80 * Math.sin(0.47 * t + 1.3)];
const sweepS = (t: number) => move(t, SWP0, SWP1, 0, 1);
/** beam-at-lens amount 0..1 (peaks at [nampak2]) */
const flareAt = (t: number) => (t < SWP0 - 0.2 || t > SWP1 + 0.2 ? 0 : gs(sweepS(t) - 0.5, 0.16));
const aimR = (t: number): P2 => {
  const scan: P2 = [640 + 110 * Math.sin(0.5 * t + 2.2), 1110 + 40 * Math.sin(0.7 * t)];
  if (t < SWP0 - 0.6) return scan;
  const s = sweepS(t), f = gs(s - 0.5, 0.2), path: P2 = [lerp(820, 260, s), 1170 + 470 * f];
  if (t < SWP0) { const b = move(t, SWP0 - 0.6, SWP0, 0, 1); return [lerp(scan[0], path[0], b), lerp(scan[1], path[1], b)]; }
  if (t > SWP1) return [260 + 50 * Math.sin(0.4 * (t - SWP1)), 1170 - 50 * sst(SWP1, SWP1 + 1.5, t)];
  return path;
};
const beamW = (t: number) => 120 + 230 * flareAt(t);
function hkFar(k: C2, p: Pal) {
  const g = k.createLinearGradient(0, -200, 0, 2120);
  g.addColorStop(0, pc(p, "#262c20", "#02040a")); g.addColorStop(0.32, pc(p, "#3a4232", "#050a14")); g.addColorStop(0.47, pc(p, "#6a6e5a", "#0e1a2e")); g.addColorStop(0.56, pc(p, "#4a4c3c", "#0a121f")); g.addColorStop(1, pc(p, "#26241c", "#03050b"));
  k.fillStyle = g; k.fillRect(-200, -200, 1480, 2320);
  const og = k.createRadialGradient(600, 900, 0, 600, 900, 460); og.addColorStop(0, pc(p, "rgba(214,210,186,0.85)", "rgba(46,66,104,0.85)")); og.addColorStop(1, pc(p, "rgba(214,210,186,0)", "rgba(46,66,104,0)")); k.fillStyle = og; k.fillRect(100, 400, 1000, 1000);
  for (let i = 0; i < 60; i++) { k.fillStyle = pc(p, "rgba(250,246,236,0.5)", "rgba(200,212,240,0.55)"); k.fillRect(380 + hash(i * 7.7) * 460, 640 + hash(i * 3.1) * 200, 1.6, 1.6); } // stars in the gap
  // treeline beyond the edge (Bukit Kemunting), kampung roofs far right
  k.fillStyle = pc(p, "#38402e", "#060c18"); k.beginPath(); k.moveTo(260, 1040); for (let x = 260; x <= 960; x += 14) k.lineTo(x, 900 - 50 * Math.exp(-Math.pow((x - 520) / 160, 2)) + 18 * Math.sin(x * 0.07) + 10 * hash(x)); k.lineTo(960, 1040); k.fill();
  for (let i = 0; i < 4; i++) { const x = 760 + i * 46; k.fillStyle = pc(p, "#4a4a40", "#070b16"); k.beginPath(); k.moveTo(x, 1000); k.lineTo(x + 18, 984); k.lineTo(x + 36, 1000); k.fill(); k.fillRect(x + 4, 1000, 28, 14); }
  // far culms (thin, leaning), sparse in the gap
  for (let i = 0; i < 80; i++) { const x = -200 + hash(i * 2.7) * 1480; if (Math.abs(x - 600) < 230 && hash(i * 5.1) < 0.8) continue; culm(k, p, x, 1050 + hash(i) * 50, -200, 8 + 16 * hash(i * 3.3), (hash(i * 4.4) - 0.5) * 0.1, i * 7, pc(p, "#2e3626", "#050b16"), { detail: 0.3, rim: 0.4 }); }
  for (let i = 0; i < 260; i++) { const x = -200 + hash(i * 1.9) * 1480, y = -200 + Math.pow(hash(i * 2.3), 1.4) * 760; spray(k, p, x, y, 40 + 50 * hash(i), hash(i * 3) > 0.5 ? 0.2 : Math.PI - 0.2, 0, i, pc(p, "#2a3220", "#040810"), 1.2); }
  k.fillStyle = pc(p, "#8a8068", "#121a2c"); k.fillRect(240, 1040, 760, 40); // the track at the edge
  for (let i = 0; i < 40; i++) lalang(k, 240 + hash(i * 3.3) * 760, 1046, 30 + 30 * hash(i), (hash(i) - 0.5) * 0.4, i, pc(p, "#4a4c34", "#081020"), 1.4);
}
function hkEdge(k: C2, p: Pal) {
  for (const [x, w, s] of [[300, 26, 1], [345, 18, 2], [880, 30, 3], [930, 20, 4], [212, 22, 5]] as [number, number, number][]) culm(k, p, x, 1080, -300, w, (hash(s) - 0.5) * 0.06, s * 31, BAM(p, s), { sheath: 0.3, detail: 0.7 });
  litter(k, p, 200, 1000, 1060, 1110, 120, 41, 0.8);
  for (let i = 0; i < 8; i++) fernClump(k, p, 220 + i * 105 + 30 * hash(i), 1082, 50 + 30 * hash(i * 2), 0, i * 5, LEAF(p, i), 1.4);
  kapcai(k, p, BIKE[0], BIKE[1], BIKE_HP, 1, { helmet: true });
  k.strokeStyle = pc(p, "#d8d0b0", "#1a2238"); k.lineWidth = 1.5; k.beginPath(); k.moveTo(BIKE[0] + 250, BIKE[1] - 196); k.quadraticCurveTo(BIKE[0] + 262, BIKE[1] - 160, BIKE[0] + 256, BIKE[1] - 130); k.stroke(); // plastic bag hook string
}
function hkMid(k: C2, p: Pal) {
  litter(k, p, -200, 1280, 1150, 1330, 380, 61, 1);
  clump(k, p, 70, 1270, -350, 9, 380, 52, 101, { sprays: 3, ycut: 760 });
  clump(k, p, 1010, 1250, -350, 8, 360, 50, 131, { sprays: 3, yellow: 0.2, ycut: 760 });
  culm(k, p, 1170, 1210, 160, 30, -0.42, 177, BAMY(p), { sheath: 0.2 }); // dead culm leaning across the top right
  for (let i = 0; i < 6; i++) spray(k, p, 1170 - 0.42 * 1050 * (0.4 + i * 0.1), 1210 - 1050 * (0.4 + i * 0.1), 50 + 20 * hash(i), 1.9, 0, 300 + i, pc(p, "#8a7a48", "#0c1220"), 1.2); // its dry leaves
  for (let i = 0; i < 70; i++) { const x = -150 + hash(i * 4.7) * 1380; spray(k, p, x, -120 + hash(i * 2.1) * 520, 60 + 70 * hash(i), hash(i) > 0.5 ? 0.3 : Math.PI - 0.3, 0, 400 + i, LEAF(p, i), 1.5); } // canopy sprays hanging
}
function hkGround(k: C2, p: Pal) {
  const g = k.createLinearGradient(0, 1180, 0, 2100); g.addColorStop(0, pc(p, "rgba(90,74,52,0)", "rgba(5,7,13,0)")); g.addColorStop(0.16, pc(p, "rgba(90,74,52,0.85)", "rgba(5,7,13,0.85)")); g.addColorStop(1, pc(p, "#3a2e22", "#020308")); k.fillStyle = g; k.fillRect(-200, 1180, 1480, 940);
  litter(k, p, -200, 1280, 1250, 2100, 900, 81, 1.4);
  for (let i = 0; i < 9; i++) root(k, p, -100 + hash(i * 3.1) * 1300, 1260 + hash(i * 1.7) * 500, -100 + hash(i * 5.3) * 1300, 1300 + hash(i * 2.9) * 600, 3 + 6 * hash(i), i);
  // puddle with sky reflection
  k.fillStyle = pc(p, "#6a6a5e", "#0c1628"); k.beginPath(); for (let i = 0; i <= 24; i++) { const a = (i / 24) * TAU, r = 1 + 0.18 * Math.sin(a * 3 + 1) + 0.1 * Math.sin(a * 5); k.lineTo(560 + Math.cos(a) * 130 * r, 1352 + Math.sin(a) * 22 * r); } k.fill();
  const pg = k.createLinearGradient(0, 1332, 0, 1376); pg.addColorStop(0, pc(p, "rgba(200,206,200,0.5)", "rgba(40,60,96,0.6)")); pg.addColorStop(1, "rgba(0,0,0,0)"); k.fillStyle = pg; k.beginPath(); k.ellipse(560, 1350, 110, 16, 0, 0, TAU); k.fill(); // sky sheen
  for (let i = 0; i < 6; i++) leafS(k, 470 + i * 34, 1348 + 6 * Math.sin(i), 16, hash(i) * TAU, 3, LIT_(p, i)); // floating leaves
  // a fallen dead culm across the ground
  k.save(); k.translate(-120, 1460); k.rotate(-0.08); k.fillStyle = pc(p, "#7a7046", "#0a0f1c"); k.beginPath(); k.moveTo(0, -24); k.lineTo(720, -15); k.lineTo(720, 13); k.lineTo(0, 18); k.closePath(); k.fill();
  k.fillStyle = hi(p, 0.8); k.fillRect(0, -18, 720, 6); k.fillStyle = shade(p, 0.45); k.fillRect(0, 4, 720, 12);
  k.strokeStyle = INKL(p, 1); k.lineWidth = 3; k.beginPath(); for (let i = 1; i < 6; i++) { k.moveTo(i * 128, -22 + i * 1.2); k.quadraticCurveTo(i * 128 + 5, -2, i * 128, 17); } k.stroke();
  for (let i = 0; i < 4; i++) { k.fillStyle = pc(p, "#6a7a40", "#0a1424"); k.beginPath(); k.ellipse(80 + i * 170 + 40 * hash(i), -14, 26, 7, 0, 0, TAU); k.fill(); } // moss
  k.fillStyle = SHEATH(p); k.beginPath(); k.moveTo(260, -20); k.lineTo(330, -40); k.lineTo(300, -12); k.fill(); k.restore();
  for (let i = 0; i < 6; i++) fernClump(k, p, [40, 230, 860, 1020, 700, 140][i], [1300, 1250, 1270, 1340, 1240, 1600][i], 90 + 40 * hash(i), 0, 600 + i, LEAF(p, i), 2);
}
function hkNear(k: C2, p: Pal) {
  culm(k, p, 70, 2100, -420, 80, 0.012, 701, BAM(p, 1), { sheath: 0.3 });
  culm(k, p, 1010, 2100, -420, 72, -0.01, 733, BAM(p, 3), { sheath: 0.3 });
  const g = k.createLinearGradient(0, 1620, 0, 2100); g.addColorStop(0, pc(p, "rgba(40,30,20,0)", "rgba(1,2,6,0)")); g.addColorStop(0.4, pc(p, "#2e2418", "#010206")); k.fillStyle = g; k.fillRect(-200, 1620, 1480, 500);
  litter(k, p, -200, 1280, 1680, 2100, 260, 91, 2.4);
}
/** THE LOOP FRAME: the bamboo grove at night seen from a hiding place among the culms. Pure function of t (any sign). */
export function drawBambooNight(c: C2, p: Pal, L: (d: number) => void, t: number, u = 0) {
  void u; const cr = cricketsOn(Math.max(0, t)), ms = mist(Math.max(0, t)), g0 = gust(t), fl = flareAt(t);
  // far grove + forest edge (blurred cache) + live: kampung lights twinkling far right, a bat, moon glow
  L(0.35); cachedBlur(c, p, "h16_hk_far", -200, -200, 1480, 2320, 0.4, 2.5, (k) => hkFar(k, p));
  if (DK(p)) { for (let i = 0; i < 5; i++) glowDot(c, 776 + i * 46, 1006, 10, 0.5 + 0.3 * Math.sin(t * 0.8 + i * 1.9), "255,200,130"); glowDot(c, 960, 140, 240, 0.12, "180,200,255"); }
  { const q = fmod((t + 2.5) / 7, 1); flyer(c, lerp(300, 900, q), 760 - 60 * Math.sin(q * 6), 9, 0.5 + 0.5 * Math.sin(t * 11), pc(p, "#1a1c16", "#020308")); }
  fogBand(c, p, 1010, 60, (lit(p) ? 0.35 : 0.42) * (0.6 + ms), t, 3, -200, 1280);
  // forest edge with the kapcai (cache) + live: tail-light reflector and mirror glints when a beam passes, lalang swaying, fireflies
  L(0.6); cached(c, p, "h16_hk_edge", 150, -320, 900, 1460, 0.6, (k) => hkEdge(k, p));
  { const aL = aimL(t), aR = aimR(t), hitL = gs(Math.hypot(aL[0] - 470, aL[1] - 1010) / 260, 1), hitR = gs(Math.hypot(aR[0] - 470, aR[1] - 1010) / 260, 1), hit = clamp(hitL + hitR);
    if (DK(p)) { const r = BIKE_HP / 1.7 * 0.29, tl: P2 = [BIKE[0] - r * 0.62, BIKE[1] - r * 2.07]; glowDot(c, tl[0], tl[1], 26 + 30 * hit, 0.25 + 0.6 * hit, "255,60,40"); glowDot(c, BIKE[0] + 1.24 * BIKE_HP / 1.7 * 0.98, BIKE[1] - r * 3.32, 18 + 30 * hit, 0.15 + 0.6 * hit, "240,246,255"); glowDot(c, BIKE[0] + 1.24 * BIKE_HP / 1.7 * 0.71, BIKE[1] - r * 4.12, 10, 0.5 * hit, "255,255,255"); } }
  for (let i = 0; i < 9; i++) lalang(c, 250 + i * 80 + 20 * hash(i), 1090, 44 + 20 * hash(i * 2), 0.15 * Math.sin(t * 1.2 + i) * (0.5 + g0), 900 + i, LEAF(p, i + 1), 1.5);
  fireflies(c, t, 8, 260, 960, 900, 1060, 7, 0.3 + 0.6 * cr, 10);
  fogBand(c, p, 1100, 50, (lit(p) ? 0.2 : 0.28) * (0.6 + ms), t * 1.2, 7, -200, 1280);
  // mid clumps (cache) + live: swaying sprays in the canopy, a cicada, a web glinting in the beams
  L(0.85); cached(c, p, "h16_hk_mid", -200, -420, 1480, 1800, 0.5, (k) => hkMid(k, p));
  for (let i = 0; i < 9; i++) { const x = [120, 260, 380, 700, 820, 960, 60, 900, 520][i], y = [680, 560, 760, 720, 600, 780, 420, 380, 260][i]; spray(c, p, x, y, 70 + 30 * hash(i), i % 2 ? 0.4 : Math.PI - 0.4, 0.18 * Math.sin(t * 0.9 + i * 1.3) * (0.5 + g0), 950 + i, LEAF(p, i), 1.6); }
  cicada(c, p, 196, 980, 26, cr * Math.pow(pos(Math.sin(t * 14)), 2));
  web(c, p, 885, 1000, 46, t, 0.6 + 0.4 * gs(Math.hypot(aimR(t)[0] - 885, aimR(t)[1] - 1000) / 200, 1));
  // the searchers between the culms (torches); occluding live culms in front of each
  L(0.95);
  const aL = aimL(t), aR = aimR(t);
  groundShadow(c, p, LS.x, LS.y + 3, 0.16 * LS.h, 0.02 * LS.h, 0.35); groundShadow(c, p, RS.x, RS.y + 3, 0.16 * RS.h, 0.02 * RS.h, 0.35);
  penyelamat(c, p, LS.x, LS.y, LS.h, p.fig, torchPose(LS.x, LS.y, LS.h, LS.d, aL, { head: 0.08 + 0.1 * Math.sin(t * 0.6), idle: { t, seed: 31, amount: 0.5 } }), { t, seed: 31, act: "torch" });
  penduduk(c, p, RS.x, RS.y, RS.h, p.fig, torchPose(RS.x, RS.y, RS.h, RS.d, aR, { head: 0.1 + 0.08 * Math.sin(t * 0.5 + 1), idle: { t, seed: 22, amount: 0.5 } }), { t, seed: 22, act: "stand" });
  culm(c, p, 205, 1300, -420, 44, 0.015, 811, BAM(p, 2), { sheath: 0.3, sway: 6 * Math.sin(t * 0.7) * (0.5 + g0) });
  culm(c, p, 930, 1290, -420, 40, -0.02, 833, BAM(p, 0), { sheath: 0.3, sway: 6 * Math.sin(t * 0.6 + 1) * (0.5 + g0) });
  culm(c, p, 470, 1240, -420, 22, 0.03, 855, BAM(p, 1), { detail: 0.6, sway: 9 * Math.sin(t * 0.8 + 2) * (0.5 + g0) });
  // moths in both beams, drifting leaves, fireflies at mid depth
  for (const [ob, aim, sd] of [[torchLens(LS.x, LS.y, LS.h, LS.d, aL), aL, 1], [torchLens(RS.x, RS.y, RS.h, RS.d, aR), aR, 5]] as [P2, P2, number][]) for (let m = 0; m < 4; m++) { const q = 0.3 + m * 0.17, a = t * (1.1 + 0.2 * m) + m * 2 + sd; moth(c, p, lerp(ob[0], aim[0], q) + Math.cos(a) * 26, lerp(ob[1], aim[1], q) + Math.sin(a * 1.3) * 22, 4.5, 0.5 + 0.5 * Math.sin(t * 22 + m), Math.sin(a) * 0.6); }
  for (let i = 0; i < 6; i++) fallLeaf(c, p, t, i, 0, 1080, 200, 1300, 7 + 2 * hash(i), 22);
  fireflies(c, t, 8, 100, 1000, 1000, 1250, 13, 0.3 + 0.6 * cr, 12);
  // ground (cache) + live: drip rings in the puddle, a millipede on the fallen culm, ants up the near culm, a frog at the puddle
  L(1); cached(c, p, "h16_hk_gnd", -200, 1180, 1480, 940, 0.5, (k) => hkGround(k, p));
  rings(c, p, 520, 1352, t, 2.3, 1); rings(c, p, 610, 1356, t, 3.1, 2, 0.8);
  if (DK(p)) { const sh = gs(Math.hypot(aR[0] - 560, aR[1] - 1350) / 220, 1) + gs(Math.hypot(aL[0] - 560, aL[1] - 1350) / 220, 1); glowDot(c, 560 + 40 * Math.sin(t * 0.5), 1350, 90, 0.25 * clamp(sh), "235,240,255"); }
  { const q = fmod(t * 0.025 + 0.3, 1), mx = lerp(40, 560, q), my = 1460 - 0.08 * (mx + 120) - 26; c.strokeStyle = pc(p, "#3a2214", "#04050a"); c.lineWidth = 4; c.beginPath(); for (let j = 0; j < 12; j++) { const xx = mx - j * 5, yy = my + 1.5 * Math.sin(j * 1.3 - t * 6); j ? c.lineTo(xx, yy) : c.moveTo(xx, yy); } c.stroke(); c.lineWidth = 1; c.beginPath(); for (let j = 0; j < 12; j++) { const xx = mx - j * 5, w2 = 3 * Math.sin(j * 1.7 - t * 9); c.moveTo(xx, my + 2); c.lineTo(xx + w2, my + 6); } c.stroke(); } // millipede
  for (let i = 0; i < 9; i++) { const q = fmod(t * 0.06 + i / 9, 1); ant(c, 1010 - 30 + q * 6, 1620 - q * 700, 2.6, -Math.PI / 2, pc(p, "#2a1810", "#03040a")); }
  { const th = 1 + 0.15 * Math.pow(pos(Math.sin(t * 5)), 2) * cr; c.fillStyle = pc(p, "#4a5030", "#04060c"); c.beginPath(); c.ellipse(700, 1340, 15, 10, -0.2, 0, TAU); c.fill(); c.beginPath(); c.ellipse(690, 1346, 8 * th, 5 * th, 0, 0, TAU); c.fill(); c.fillStyle = pc(p, "#f0e8c0", "#3a4a6a"); c.beginPath(); c.arc(694, 1333, 2.2, 0, TAU); c.fill(); }
  cricket(c, p, 300, 1520, 22, cr * Math.pow(pos(Math.sin(t * 9)), 2), -0.15);
  fogBand(c, p, 1300, 70, (lit(p) ? 0.16 : 0.22) * (0.6 + ms), t * 0.7, 11, -200, 1280);
  // near culms + dark litter (cache) under the captions
  L(1.25); cached(c, p, "h16_hk_near", -200, -440, 1480, 2560, 0.45, (k) => hkNear(k, p));
  for (let i = 0; i < 4; i++) spray(c, p, i < 2 ? 100 : 980, 380 + i * 160, 90, i < 2 ? 0.3 : Math.PI - 0.3, 0.15 * Math.sin(t * 0.8 + i) * (0.5 + g0), 990 + i, LEAF(p, i + 2), 2);
  // the beam crossing the lens at [nampak2]: soft flare + horizontal streak (dark pass emissive), nobody reacts
  if (fl > 0.01 && DK(p)) { const o = torchLens(RS.x, RS.y, RS.h, RS.d, aR); glowDot(c, o[0], o[1], 520, 0.55 * fl, "255,240,210"); glowDot(c, 540, 1300, 1100, 0.22 * fl, "255,236,200");
    c.save(); c.translate(o[0], o[1]); c.scale(7, 0.35); glowDot(c, 0, 0, 160, 0.4 * fl, "255,240,215"); c.restore(); }
  fg(c, p, L, () => { c.fillRect(-30, -500, 58, 2600); c.fillRect(1062, -500, 50, 2600); spray(c, p, -20, 120, 220, 0.5, 0.1 * Math.sin(t * 0.6), 1001, p.fig, 3); spray(c, p, 1100, 1700, 200, Math.PI + 0.6, 0.1 * Math.sin(t * 0.7), 1003, p.fig, 3); }, 8);
}
export function hookLights(t: number): Light[] {
  const aL = aimL(t), aR = aimR(t), fl = flareAt(t), oL = torchLens(LS.x, LS.y, LS.h, LS.d, aL), oR = torchLens(RS.x, RS.y, RS.h, RS.d, aR);
  return [
    spot(960, 140, 900, 0.12, MOON), spot(600, 900, 520, 0.34, MOON), spot(540, 1700, 800, 0.06, MOON),
    cone(oL, aL, 130, 0.85 * flick(t), TORCH, 0.85), spot(oL[0], oL[1], 60, 0.45, TORCH),
    cone(oR, aR, beamW(t), (0.8 + 0.2 * fl) * flick(t + 3), TORCH, 0.85), spot(oR[0], oR[1], 60, 0.45, TORCH),
    spot(540, 1450, 1000, 0.5 * fl, TORCH),
  ];
}
export const hookAmb = (t: number) => HOOK_AMB + 0.08 * flareAt(t);
export const hookCam = (t: number): Cam => ({ z: move(t, 0, NAMPAK2 - 0.3, HOOK_CAM0.z, 1.1) + 0.012 * sst(NAMPAK2, HB, t), cx: move(t, 0, NAMPAK2 - 0.3, HOOK_CAM0.cx, 556), cy: move(t, 0, NAMPAK2 - 0.3, HOOK_CAM0.cy, 985), rot: 0 });
function hookShot(): Shot {
  return { name: "hook", a: HA, b: HB, dust: 0.35, draw: (c, p, u, t, L) => drawBambooNight(c, p, L, t, u), lights: (_u, t) => hookLights(t), amb: (_u, t) => hookAmb(t), cam: (_u, t) => hookCam(t) };
}

// ================================================================== 2 INTRO: day, the forest edge: Ajib leaves his parked kapcai and walks in with a parang + rolled guni
// (walkPhase) → [buluh] the view tilts up to the giant bamboo clumps → [lemang] warm insert: lemang tubes over a fire at a kampung house →
// [raya] the same kampung house at dusk: ketupat hung on the verandah, pelita being lit (dissolves into the night "missing" house).
const [IA, IB] = SHOT_RANGE("intro"), HUTAN = CUE("hutan"), BULUH = CUE("buluh"), I_LE = snap(CUE("lemang")), I_RA = snap(CUE("raya"));
const AH = sizeFor("adult", "wide"), A_STR = 0.8, I_GY = 1165, I_X0 = 300;
const iPh = (t: number) => walkPhase(t) ?? 0;
const iDist = (t: number) => walkDistance(iPh(Math.min(t, I_LE)), AH, { stride: A_STR });
const iPanX = (t: number) => iDist(t) - move(t, IA, I_LE, 0, 150);
const iPanY = (t: number) => move(t, BULUH - 0.5, I_LE - 0.05, 0, 720);
const D_BULUH = walkDistance(walkPhase(BULUH) ?? 0, AH, { stride: A_STR });
const GROVE_X = I_X0 + walkDistance(walkPhase(HUTAN) ?? 0, AH, { stride: A_STR }) + 120; // the grove's edge is where he is at [hutan]
function edgeSky(k: C2, p: Pal) {
  const g = k.createLinearGradient(0, -400, 0, 1000); g.addColorStop(0, pc(p, "#6f8eaa", "#0a1630")); g.addColorStop(0.55, pc(p, "#b8c8cc", "#132644")); g.addColorStop(1, pc(p, "#efe6cc", "#24365a")); k.fillStyle = g; k.fillRect(-300, -400, 1800, 1500);
  for (let i = 0; i < 8; i++) { const cx = -300 + hash(i * 3.3) * 1800, cy = -300 + hash(i * 1.9) * 600; k.fillStyle = pc(p, "rgba(252,248,238,0.8)", "rgba(60,80,120,0.35)"); for (let j = 0; j < 5; j++) { k.beginPath(); k.ellipse(cx + (j - 2) * 50, cy - 16 * (j % 2), 80 + 20 * hash(i + j), 26 + 8 * hash(j + i * 2), 0, 0, TAU); k.fill(); } }
}
function edgeFar(k: C2, p: Pal) {
  const ridge = (x: number) => 800 - 260 * Math.exp(-Math.pow((x - 700) / 420, 2)) - 120 * Math.exp(-Math.pow((x - 1500) / 300, 2)) + 14 * Math.sin(x * 0.02);
  k.fillStyle = pc(p, "#8a9a90", "#0e1a32"); k.beginPath(); k.moveTo(-400, 1300); for (let x = -400; x <= 2200; x += 10) k.lineTo(x, ridge(x) - 6 * hash(x)); k.lineTo(2200, 1300); k.fill();
  for (let i = 0; i < 160; i++) { const x = -400 + hash(i * 2.1) * 2600, y = ridge(x) + 10 + hash(i * 3.7) * 120; k.fillStyle = pc(p, i % 2 ? "#6e8270" : "#7a8e78", "#0c1830"); k.beginPath(); k.arc(x, y, 14 + 16 * hash(i), 0, TAU); k.fill(); }
  const hz = k.createLinearGradient(0, 700, 0, 1050); hz.addColorStop(0, pc(p, "rgba(236,230,214,0)", "rgba(40,54,84,0)")); hz.addColorStop(1, pc(p, "rgba(236,230,214,0.7)", "rgba(40,54,84,0.6)")); k.fillStyle = hz; k.fillRect(-400, 700, 2600, 400);
}
function edgeMid(k: C2, p: Pal) {
  const gx = GROVE_X * 0.62;
  k.fillStyle = pc(p, "#6a7a44", "#0a1426"); k.fillRect(-400, 980, 3200, 400);
  for (let i = 0; i < 14; i++) { const x = gx - 300 + i * 150 + 60 * hash(i), y = 1000; k.strokeStyle = pc(p, "#6a5a44", "#0a1020"); k.lineWidth = 16 + 10 * hash(i); k.beginPath(); k.moveTo(x, y); k.lineTo(x + 10, y - 400 - 200 * hash(i * 2)); k.stroke(); k.fillStyle = LEAF(p, i); for (let j = 0; j < 7; j++) { k.beginPath(); k.ellipse(x + (hash(i + j) - 0.5) * 220, y - 480 - 200 * hash(i * 2) + (hash(i * 3 + j) - 0.5) * 140, 90, 60, 0, 0, TAU); k.fill(); } }
  for (let i = 0; i < 6; i++) clump(k, p, gx + i * 260 + 80 * hash(i), 1010, -500, 7, 200, 26, 2000 + i * 31, { sprays: 3 });
  for (let i = 0; i < 60; i++) lalang(k, -400 + hash(i * 1.7) * (gx + 400), 1000 + hash(i) * 20, 40 + 30 * hash(i * 2), (hash(i * 3) - 0.5) * 0.4, i + 50, LEAF(p, i + 2), 1.5);
}
function edgeGround(k: C2, p: Pal) {
  const gx = GROVE_X;
  k.fillStyle = pc(p, "#86965a", "#0b1526"); k.fillRect(-400, 1080, 3600, 1100);
  // laterite track to the grove, narrowing into a footpath
  k.fillStyle = LAT(p); k.beginPath(); k.moveTo(-400, 1120); k.lineTo(gx - 100, 1135); k.quadraticCurveTo(gx + 200, 1150, gx + 600, 1160); k.lineTo(gx + 600, 1176); k.quadraticCurveTo(gx + 200, 1200, gx - 100, 1230); k.lineTo(-400, 1260); k.fill();
  if (lit(p)) { k.strokeStyle = "rgba(120,50,26,0.5)"; k.lineWidth = 6; k.beginPath(); k.moveTo(-400, 1165); k.lineTo(gx, 1170); k.moveTo(-400, 1215); k.lineTo(gx, 1200); k.stroke(); for (let i = 0; i < 200; i++) { k.fillStyle = "rgba(90,40,20,0.35)"; k.fillRect(-400 + hash(i * 3.3) * (gx + 400), 1125 + hash(i * 1.1) * 120, 3, 2); } }
  for (let i = 0; i < 3; i++) { k.fillStyle = pc(p, "#8e9a9c", "#122038"); k.beginPath(); k.ellipse(100 + i * 420, 1200 + 10 * i, 50 + 20 * hash(i), 9, 0, 0, TAU); k.fill(); } // puddles in ruts
  for (let i = 0; i < 160; i++) lalang(k, -400 + hash(i * 2.9) * (gx + 500), 1100 + hash(i * 4.3) * 26, 50 + 40 * hash(i), (hash(i * 5) - 0.5) * 0.4, 100 + i, LEAF(p, i), 1.6);
  { const sg = k.createLinearGradient(0, 1240, 0, 2100); sg.addColorStop(0, pc(p, "rgba(60,70,30,0)", "rgba(0,0,0,0)")); sg.addColorStop(1, pc(p, "rgba(50,60,24,0.55)", "rgba(0,0,0,0.5)")); k.fillStyle = sg; k.fillRect(-400, 1240, 3600, 900); }
  for (let i = 0; i < 40; i++) { k.fillStyle = pc(p, i % 2 ? "rgba(70,84,36,0.35)" : "rgba(170,180,110,0.3)", i % 2 ? "rgba(0,0,0,0.25)" : "rgba(30,44,70,0.25)"); k.beginPath(); k.ellipse(-400 + hash(i * 3.9) * 3600, 1300 + hash(i * 2.1) * 760, 120 + 160 * hash(i), 20 + 26 * hash(i * 5), 0, 0, TAU); k.fill(); } // turf patches
  if (lit(p)) { k.strokeStyle = "rgba(60,74,30,0.45)"; k.lineWidth = 1.4; k.beginPath(); for (let i = 0; i < 2600; i++) { const x = -400 + hash(i * 1.37) * 3600, y = 1250 + hash(i * 2.71) * 850, h = 6 + 10 * (y - 1250) / 850; k.moveTo(x, y); k.lineTo(x + (hash(i) - 0.5) * 4, y - h); } k.stroke(); } // grass hatch
  for (let i = 0; i < 140; i++) { const y = 1240 + hash(i * 1.3) * 760; lalang(k, -400 + hash(i * 6.1) * 3600, y, 60 + 120 * hash(i) + (y - 1240) * 0.15, (hash(i * 7) - 0.5) * 0.4, 300 + i, LEAF(p, i + 1), 2.2); }
  for (let i = 0; i < 46; i++) { const y = 1260 + hash(i * 4.7) * 700; fernClump(k, p, -400 + hash(i * 8.3) * 3600, y, 50 + 90 * (y - 1260) / 700 + 30 * hash(i), 0, 3700 + i, LEAF(p, i + 3), 1.8 + 1.5 * (y - 1260) / 700); }
  for (let i = 0; i < 260; i++) { const x = -400 + hash(i * 5.9) * 3600, y = 1240 + hash(i * 3.1) * 800, r = 2 + 3 * (y - 1240) / 800; k.fillStyle = pc(p, i % 3 ? "#f4f0e0" : "#e8c840", "#1c2640"); k.beginPath(); k.arc(x, y - 8, r, 0, TAU); k.fill(); } // wild flowers (kemunting pink + white)
  for (let i = 0; i < 70; i++) { const x = -400 + hash(i * 9.1) * 3600, y = 1260 + hash(i * 6.3) * 760; k.fillStyle = pc(p, "#d07aa0", "#241a34"); k.beginPath(); k.arc(x, y - 12, 3 + 3 * (y - 1260) / 760, 0, TAU); k.fill(); }
  for (let i = 0; i < 18; i++) { const x = -400 + hash(i * 7.3) * 3600, y = 1280 + hash(i * 2.9) * 700, r = 12 + 26 * (y - 1280) / 700; k.fillStyle = pc(p, "#9a9284", "#141c2c"); k.beginPath(); k.ellipse(x, y, r, r * 0.55, 0, 0, TAU); k.fill(); k.fillStyle = hi(p, 1.2); k.beginPath(); k.ellipse(x - r * 0.2, y - r * 0.2, r * 0.5, r * 0.2, 0, 0, TAU); k.fill(); } // stones
  // the giant bamboo clumps at the edge (towering far above the frame top)
  for (let i = 0; i < 5; i++) clump(k, p, gx + 180 + i * 330 + 60 * hash(i), 1150 - 10 * hash(i), -1000, 9, 260, 50, 3000 + i * 37, { sprays: 5, yellow: 0.12 });
  litter(k, p, gx - 100, gx + 1900, 1130, 1260, 500, 3100, 1.1);
  for (let i = 0; i < 10; i++) fernClump(k, p, gx - 200 + i * 220, 1120 + 40 * hash(i), 60 + 40 * hash(i * 2), 0, 3200 + i, LEAF(p, i), 1.6);
}
function edgeNear(k: C2, p: Pal) {
  for (let i = 0; i < 60; i++) { const x = -400 + hash(i * 3.7) * 4200, y = 1700 + hash(i * 2.1) * 400; lalang(k, x, y, 260 + 200 * hash(i), (hash(i * 4) - 0.5) * 0.3, 700 + i, pc(p, "#4e5a30", "#05091a"), 4); }
  for (let i = 0; i < 9; i++) fernClump(k, p, -200 + i * 480, 1760, 200, 0, 800 + i, pc(p, "#3e4c22", "#040812"), 3.5);
}
function drawEdge(c: C2, p: Pal, t: number, L: (d: number) => void) {
  const px = iPanX(t), py = iPanY(t), g0 = gust(t), b = breeze(t);
  const lay = (d: number, f: number, fy: number) => { L(d); c.translate(-px * f, py * fy); };
  lay(0.2, 0.05, 0.2); cached(c, p, "h16_in_sky", -300, -400, 1800, 1500, 0.4, (k) => edgeSky(k, p));
  { const q = fmod((t - IA) / 9 + 0.2, 1); hornbill(c, p, lerp(1250, -200, q) + px * 0.05, 300 + 40 * Math.sin(q * 5), 46, 0.5 + 0.5 * Math.sin(t * 3)); }
  for (let i = 0; i < 3; i++) { const q = fmod((t - IA) * 0.1 + i * 0.33, 1); flyer(c, lerp(-100, 1300, q) + px * 0.05, 480 + 50 * i + 20 * Math.sin(q * 9), 9, 0.5 + 0.5 * Math.sin(t * 9 + i), pc(p, "#3a3028", "#04060e")); } // swiftlets
  lay(0.35, 0.25, 0.35); cached(c, p, "h16_in_far", -400, 400, 2600, 900, 0.4, (k) => edgeFar(k, p));
  fogBand(c, p, 960, 70, lit(p) ? 0.25 : 0.3, t, 4, -400, 2400);
  lay(0.6, 0.62, 0.62); cached(c, p, "h16_in_mid", -400, -560, 3200, 1960, 0.4, (k) => edgeMid(k, p));
  lay(1, 1, 1); cached(c, p, "h16_in_gnd", -400, -1060, 3600, 3220, 0.42, (k) => edgeGround(k, p));
  // live on the ground: bamboo sprays swaying high up (seen during the tilt), falling leaves, lalang heads, butterflies, dragonfly, the bike
  for (let i = 0; i < 12; i++) { const x = GROVE_X + 120 + i * 140, y = -700 + hash(i * 2.2) * 900; spray(c, p, x, y, 90 + 40 * hash(i), i % 2 ? 0.3 : Math.PI - 0.3, 0.2 * Math.sin(t * 0.9 + i) * (0.5 + g0), 3300 + i, LEAF(p, i), 1.8); }
  for (let i = 0; i < 7; i++) fallLeaf(c, p, t, i + 20, GROVE_X, GROVE_X + 1500, -600, 1150, 8, 26);
  for (let i = 0; i < 16; i++) { const x = -200 + i * 150 + 40 * hash(i); lalang(c, x, 1112, 70 + 30 * hash(i * 2), 0.18 * Math.sin(t * 1.3 + i) * (0.5 + g0), 3400 + i, LEAF(p, i + 2), 1.8); }
  { const bx = 520 + px * 0.5 + 60 * Math.sin(t * 0.7), by = 900 + 30 * Math.sin(t * 1.2), f = Math.abs(Math.sin(t * 9)); c.fillStyle = pc(p, "#e8c050", "#1a2440"); c.beginPath(); c.ellipse(bx - 6 * f, by, 9 * f + 2, 7, 0.3, 0, TAU); c.ellipse(bx + 6 * f, by, 9 * f + 2, 7, -0.3, 0, TAU); c.fill(); }
  { const bx = 900 + px * 0.7 + 40 * Math.sin(t * 0.9 + 1), by = 1020 + 20 * Math.sin(t * 1.4), f = Math.abs(Math.sin(t * 10 + 1)); c.fillStyle = pc(p, "#f4ece0", "#1a2440"); c.beginPath(); c.ellipse(bx - 5 * f, by, 7 * f + 2, 6, 0.3, 0, TAU); c.ellipse(bx + 5 * f, by, 7 * f + 2, 6, -0.3, 0, TAU); c.fill(); }
  { const dx = GROVE_X - 200 + 20 * Math.sin(t * 0.8), dy = 860 + 10 * Math.sin(t * 1.9); c.strokeStyle = pc(p, "#2a5a8a", "#0a1020"); c.lineWidth = 3; c.beginPath(); c.moveTo(dx - 22, dy); c.lineTo(dx + 14, dy); c.stroke(); c.fillStyle = pc(p, "rgba(230,236,240,0.55)", "rgba(90,110,150,0.4)"); const f = Math.abs(Math.sin(t * 40)); c.beginPath(); c.ellipse(dx, dy - 6 * f, 16, 4, -0.2, 0, TAU); c.ellipse(dx + 4, dy + 5 * f, 14, 3.5, 0.2, 0, TAU); c.fill(); }
  cricket(c, p, GROVE_X - 380, 1290, 24, Math.pow(pos(Math.sin(t * 6)), 2), 0.1);
  // the parked kapcai (helmet on the mirror) with a last exhaust wisp; Ajib walking away from it into the grove
  L(0.97); c.translate(-px, py); const kb = kapcai(c, p, 40, I_GY - 40, AH * 0.92, 1, { helmet: true });
  for (let i = 0; i < 4; i++) { const q = fmod((t - IA) * 0.35 + i / 4, 1), a = clamp(1.2 - (t - IA) * 0.4) * (1 - q); c.fillStyle = pc(p, `rgba(230,226,214,${0.3 * a})`, `rgba(90,104,130,${0.25 * a})`); c.beginPath(); c.arc(kb.exhaust[0] - 30 - q * 120, kb.exhaust[1] - q * 160 + 20 * Math.sin(q * 6 + i), 10 + q * 40, 0, TAU); c.fill(); }
  L(1); c.translate(-px, py);
  const ax = I_X0 + iDist(t); groundShadow(c, p, ax + 0.04 * AH, I_GY + 4, 0.17 * AH, 0.022 * AH, 0.4);
  ajib(c, p, ax, I_GY, AH, { dir: 1, walk: iPh(t), stride: A_STR, lean: 0.06, head: lerp(0.04, -0.22, sst(BULUH - 0.6, BULUH + 0.3, t)) }, t);
  lay(1.35, 1.35, 1.35); cached(c, p, "h16_in_near", -400, 1500, 4600, 700, 0.35, (k) => edgeNear(k, p));
  for (let i = 0; i < 8; i++) lalang(c, -100 + i * 260 + px * 1.35 * 0 + 60 * hash(i), 1880, 300 + 80 * hash(i), 0.12 * Math.sin(t * 0.9 + i) * (0.5 + g0) * b, 3500 + i, pc(p, "#4e5a30", "#05091a"), 4);
  fg(c, p, L, () => { fernClump(c, p, -40, 2050, 380, 0.06 * Math.sin(t * 0.7), 3601, p.fig, 7); }, 9);
}
// lemang insert
const LEM_TUBES = Array.from({ length: 10 }, (_, i) => 300 + i * 56);
function lemBack(k: C2, p: Pal) {
  const g = k.createLinearGradient(0, -150, 0, 1200); g.addColorStop(0, pc(p, "#c8a888", "#1a1428")); g.addColorStop(0.6, pc(p, "#e8c8a0", "#2a2030")); g.addColorStop(1, pc(p, "#f0d8b0", "#3a2a34")); k.fillStyle = g; k.fillRect(-150, -150, 1380, 1400);
  // kampung house kitchen wall (planks, window, zinc eave), a coconut palm, a banana plant, a fence
  k.fillStyle = WOOD(p); k.fillRect(560, 320, 720, 640); if (lit(p)) { k.strokeStyle = "rgba(50,30,14,0.45)"; k.lineWidth = 1.2; k.beginPath(); for (let y = 330; y < 960; y += 12) { k.moveTo(560, y); k.lineTo(1280, y); } k.stroke(); }
  k.fillStyle = ZINC(p); k.beginPath(); k.moveTo(520, 340); k.lineTo(1280, 250); k.lineTo(1280, 300); k.lineTo(520, 370); k.fill();
  k.fillStyle = pc(p, "#3a2a1a", "#05080f"); k.fillRect(700, 480, 150, 190); k.strokeStyle = WOOD2(p); k.lineWidth = 5; k.strokeRect(700, 480, 150, 190); k.beginPath(); k.moveTo(775, 480); k.lineTo(775, 670); k.stroke();
  k.strokeStyle = pc(p, "#c8b088", "#1c2640"); k.lineWidth = 2; k.beginPath(); for (let j = 1; j < 9; j++) { k.moveTo(704, 480 + j * 21); k.lineTo(846, 478 + j * 21); } k.stroke();
  k.fillStyle = WOOD2(p); for (let i = 0; i < 7; i++) k.fillRect(560 + i * 110, 960, 12, 240);
  k.strokeStyle = pc(p, "#8a7a5a", "#0c1222"); k.lineWidth = 4; k.beginPath(); k.moveTo(-150, 1080); k.lineTo(560, 1060); k.moveTo(-150, 1120); k.lineTo(560, 1100); k.stroke(); for (let i = 0; i < 16; i++) { k.fillStyle = WOOD2(p); k.fillRect(-140 + i * 46, 1040, 8, 110); } // fence
  k.strokeStyle = pc(p, "#8a7e6a", "#0a0f1c"); k.lineWidth = 18; k.beginPath(); k.moveTo(100, 1190); k.quadraticCurveTo(70, 700, 150, 180); k.stroke();
  k.fillStyle = pc(p, "#e8d4b0", "#3a2a34"); k.fillRect(-150, 1180, 1380, 800);
  const g2 = k.createLinearGradient(0, 1180, 0, 1980); g2.addColorStop(0, pc(p, "#c8a878", "#14101a")); g2.addColorStop(1, pc(p, "#a88858", "#0a0810")); k.fillStyle = g2; k.fillRect(-150, 1180, 1380, 800);
  for (let i = 0; i < 300; i++) { k.fillStyle = pc(p, "rgba(90,60,30,0.3)", "rgba(0,0,0,0.3)"); k.fillRect(-150 + hash(i * 3.3) * 1380, 1190 + hash(i * 1.7) * 790, 3, 2); }
  // rack: two forked posts + crossbar; firewood stack; coconut husks; a kettle on a stone
  k.strokeStyle = WOOD2(p); k.lineWidth = 16; k.beginPath(); k.moveTo(255, 1215); k.lineTo(262, 880); k.moveTo(880, 1215); k.lineTo(872, 880); k.stroke();
  k.lineWidth = 7; k.beginPath(); k.moveTo(262, 885); k.lineTo(240, 850); k.moveTo(262, 885); k.lineTo(284, 852); k.moveTo(872, 885); k.lineTo(850, 852); k.moveTo(872, 885); k.lineTo(894, 850); k.stroke();
  k.strokeStyle = WOOD(p); k.lineWidth = 12; k.beginPath(); k.moveTo(230, 872); k.lineTo(905, 872); k.stroke();
  for (let i = 0; i < 9; i++) { k.fillStyle = i % 2 ? WOOD(p) : WOOD2(p); k.beginPath(); k.ellipse(960 + (i % 3) * 52, 1230 - Math.floor(i / 3) * 34, 26, 16, 0, 0, TAU); k.fill(); k.fillStyle = pc(p, "#d8b888", "#1a1626"); k.beginPath(); k.ellipse(960 + (i % 3) * 52, 1230 - Math.floor(i / 3) * 34, 14, 9, 0, 0, TAU); k.fill(); }
  for (let i = 0; i < 5; i++) { k.fillStyle = pc(p, "#8a6a40", "#100e18"); k.beginPath(); k.ellipse(120 + i * 40, 1290 + (i % 2) * 14, 24, 14, i, 0, TAU); k.fill(); }
  // two long logs under the tubes + ash bed
  k.fillStyle = pc(p, "#6a6460", "#0a0a12"); k.fillRect(270, 1190, 590, 30); k.fillStyle = WOOD2(p); k.beginPath(); k.roundRect(260, 1200, 610, 22, 10); k.fill(); k.beginPath(); k.roundRect(280, 1222, 590, 20, 10); k.fill();
}
function lemTubes(k: C2, p: Pal) {
  for (let i = 0; i < LEM_TUBES.length; i++) {
    const xb = LEM_TUBES[i], yb = 1196, xt = xb + 78 + 14 * hash(i * 5), yt = 846 - 14 * hash(i), w = 38 + 6 * hash(i * 2);
    const char = clamp(0.4 + 0.6 * hash(i * 3)); k.fillStyle = BAM(p, i); k.beginPath(); k.moveTo(xb - w / 2, yb); k.lineTo(xt - w / 2, yt); k.lineTo(xt + w / 2, yt); k.lineTo(xb + w / 2, yb); k.closePath(); k.fill();
    const cg = k.createLinearGradient(0, yb, 0, yb - 200); cg.addColorStop(0, pc(p, `rgba(30,20,10,${0.75 * char})`, `rgba(0,0,0,${0.6 * char})`)); cg.addColorStop(1, "rgba(0,0,0,0)"); k.fillStyle = cg; k.fill(); // charred bottoms
    k.fillStyle = hi(p, 1.2); k.beginPath(); k.moveTo(xb - w * 0.3, yb); k.lineTo(xt - w * 0.3, yt); k.lineTo(xt - w * 0.12, yt); k.lineTo(xb - w * 0.12, yb); k.fill();
    k.strokeStyle = INKL(p, 0.9); k.lineWidth = 3; for (const q of [0.38, 0.8]) { const x = lerp(xb, xt, q), y = lerp(yb, yt, q); k.beginPath(); k.moveTo(x - w / 2, y); k.lineTo(x + w / 2, y - 3); k.stroke(); }
    k.fillStyle = pc(p, "#7a9a4a", "#0c1a20"); k.beginPath(); k.moveTo(xt - w / 2, yt); k.quadraticCurveTo(xt - 10, yt - 46, xt - 26 + 10 * hash(i), yt - 64); k.quadraticCurveTo(xt + 4, yt - 40, xt + w / 2, yt); k.fill(); // banana leaf liner
    k.fillStyle = pc(p, "#f4ecd8", "#2a3040"); k.beginPath(); k.ellipse(xt, yt + 2, w * 0.4, 5, 0, 0, TAU); k.fill(); // glutinous rice top
    if (lit(p)) { k.strokeStyle = "rgba(22,14,10,0.6)"; k.lineWidth = 1.4; k.beginPath(); k.moveTo(xb + w / 2, yb); k.lineTo(xt + w / 2, yt); k.moveTo(xb - w / 2, yb); k.lineTo(xt - w / 2, yt); k.stroke(); }
  }
}
function lemFront(k: C2, p: Pal) {
  const g = k.createLinearGradient(0, 1380, 0, 2140); g.addColorStop(0, pc(p, "rgba(120,90,60,0)", "rgba(8,6,12,0)")); g.addColorStop(0.3, pc(p, "rgba(110,80,50,0.6)", "rgba(8,6,12,0.6)")); g.addColorStop(1, pc(p, "#5a4028", "#040308")); k.fillStyle = g; k.fillRect(-200, 1380, 1480, 760);
  k.fillStyle = pc(p, "#c8a868", "#1a1622"); k.beginPath(); k.moveTo(140, 1560); k.lineTo(760, 1540); k.lineTo(820, 1700); k.lineTo(90, 1730); k.closePath(); k.fill(); // tikar
  if (lit(p)) { k.strokeStyle = "rgba(110,80,40,0.55)"; k.lineWidth = 1.5; k.beginPath(); for (let i = 0; i < 30; i++) { k.moveTo(140 + i * 21, 1560 - i * 0.7); k.lineTo(90 + i * 24.5, 1730 - i * 1); } for (let j = 0; j < 8; j++) { k.moveTo(140 - j * 6, 1560 + j * 21); k.lineTo(760 + j * 7.5, 1540 + j * 20); } k.stroke(); }
  k.fillStyle = pc(p, "#d8d0c0", "#1c2236"); k.beginPath(); k.ellipse(300, 1600, 110, 34, 0, 0, TAU); k.fill(); k.fillStyle = pc(p, "#f8f4e8", "#2a3248"); k.beginPath(); k.ellipse(300, 1592, 92, 22, 0, 0, TAU); k.fill(); // basin of soaked pulut
  if (lit(p)) for (let i = 0; i < 60; i++) { k.fillStyle = "rgba(200,190,170,0.6)"; k.fillRect(220 + hash(i * 2.2) * 160, 1580 + hash(i * 3.3) * 22, 2, 2); }
  for (let i = 0; i < 5; i++) { k.fillStyle = pc(p, i % 2 ? "#6a8a3a" : "#7a9a4a", "#0c1a20"); k.beginPath(); k.ellipse(500 + i * 40, 1620 - i * 4, 16, 50, 1.3, 0, TAU); k.fill(); } // rolled banana leaves
  for (let i = 0; i < 4; i++) { const y = 1760 + i * 30; k.fillStyle = BAM(p, i); k.beginPath(); k.roundRect(-150 + i * 20, y, 560, 28, 12); k.fill(); k.strokeStyle = INKL(p, 0.9); k.lineWidth = 2.5; k.beginPath(); k.moveTo(120 + i * 20, y + 2); k.lineTo(124 + i * 20, y + 26); k.stroke(); k.fillStyle = pc(p, "#e8dcc0", "#1a2030"); k.beginPath(); k.ellipse(410 + i * 20, y + 14, 6, 13, 0, 0, TAU); k.fill(); } // raw tubes waiting
  for (let i = 0; i < 7; i++) { k.strokeStyle = i % 2 ? WOOD(p) : WOOD2(p); k.lineWidth = 22; k.beginPath(); k.moveTo(700 + i * 8, 1840 + i * 10); k.lineTo(1150 + i * 6, 1800 + i * 12); k.stroke(); } k.strokeStyle = pc(p, "#c8a868", "#1a1622"); k.lineWidth = 4; k.beginPath(); k.moveTo(850, 1800); k.lineTo(870, 1930); k.moveTo(1000, 1790); k.lineTo(1020, 1920); k.stroke(); // firewood bundle
  for (let i = 0; i < 6; i++) { k.fillStyle = pc(p, "#7a5a34", "#0c0a14"); k.beginPath(); k.ellipse(880 + i * 46, 1520 + (i % 2) * 20, 30, 18, i, 0, TAU); k.fill(); k.strokeStyle = pc(p, "rgba(60,40,20,0.6)", "rgba(0,0,0,0.5)"); k.lineWidth = 1; k.beginPath(); for (let j = 0; j < 5; j++) { k.moveTo(860 + i * 46, 1510 + j * 5 + (i % 2) * 20); k.lineTo(900 + i * 46, 1514 + j * 5 + (i % 2) * 20); } k.stroke(); } // coconut husks
}
function drawLemang(c: C2, p: Pal, t: number, L: (d: number) => void) {
  const b = breeze(t);
  L(0.5); cached(c, p, "h16_lm_back", -150, -150, 1380, 2130, 0.5, (k) => lemBack(k, p));
  // coconut palm fronds (live), banana leaf, a chicken pecking, a cat sitting watching
  { const x = 150, y = 180; c.strokeStyle = LEAF(p, 2); c.lineWidth = 4; for (let i = 0; i < 9; i++) { const a0 = -Math.PI / 2 + (i / 8 - 0.5) * 3.4, a = a0 + 0.07 * Math.sin(t * 0.9 + i) * b, Lf = 230 + 40 * hash(i), ex = x + Math.cos(a) * Lf, ey = y + Math.sin(a) * Lf * 0.5 + Lf * 0.35 * Math.abs(Math.cos(a0)); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(a) * Lf * 0.5, y + Math.sin(a) * Lf * 0.5 - 30, ex, ey); c.stroke(); c.lineWidth = 1.5; c.beginPath(); for (let k = 1; k < 10; k++) { const q = k / 10, qx = lerp(x, ex, q), qy = lerp(y, ey, q) - 30 * Math.sin(q * Math.PI); c.moveTo(qx, qy); c.lineTo(qx + 8, qy + 30 * Math.sin(q * Math.PI) + 6); c.moveTo(qx, qy); c.lineTo(qx - 8, qy + 30 * Math.sin(q * Math.PI) + 6); } c.stroke(); c.lineWidth = 4; } }
  { const hx = 1010, hy = 1300, pk = Math.pow(pos(Math.sin(t * 2.4)), 4); c.fillStyle = pc(p, "#b07040", "#0c0a14"); c.beginPath(); c.ellipse(hx, hy - 22, 24, 16, 0, 0, TAU); c.fill(); c.beginPath(); c.arc(hx - 22, hy - 32 + pk * 22, 8, 0, TAU); c.fill(); c.fillStyle = pc(p, "#c83020", "#1a0a10"); c.beginPath(); c.arc(hx - 23, hy - 41 + pk * 22, 4, 0, TAU); c.fill(); c.strokeStyle = pc(p, "#c89040", "#0c0a14"); c.lineWidth = 2; c.beginPath(); c.moveTo(hx - 4, hy - 8); c.lineTo(hx - 6, hy + 2); c.moveTo(hx + 6, hy - 8); c.lineTo(hx + 6, hy + 2); c.stroke(); c.fillStyle = pc(p, "#3a2a1a", "#05060c"); c.beginPath(); c.moveTo(hx + 20, hy - 30); c.lineTo(hx + 40, hy - 46); c.lineTo(hx + 30, hy - 20); c.fill(); }
  { const x = 640, y = 1265, tl = Math.sin(t * 1.3); c.fillStyle = pc(p, "#d8a050", "#0a0c16"); c.beginPath(); c.ellipse(x, y - 24, 22, 28, 0, 0, TAU); c.fill(); c.beginPath(); c.arc(x - 6, y - 58, 14, 0, TAU); c.fill(); c.beginPath(); c.moveTo(x - 16, y - 66); c.lineTo(x - 14, y - 80); c.lineTo(x - 6, y - 70); c.moveTo(x, y - 70); c.lineTo(x + 4, y - 82); c.lineTo(x + 8, y - 66); c.fill(); c.strokeStyle = c.fillStyle as string; c.lineWidth = 5; c.beginPath(); c.moveTo(x + 18, y - 6); c.quadraticCurveTo(x + 44, y - 6 + tl * 6, x + 40, y - 34 + tl * 8); c.stroke(); }
  // the tubes (cache) + fire: flames along the logs, embers breathing, sparks rising, smoke, steam from the tube tops
  L(1); cached(c, p, "h16_lm_tubes", 240, 740, 760, 480, 0.7, (k) => lemTubes(k, p));
  const fi = flick(t * 0.8);
  if (DK(p)) { glowDot(c, 565, 1205, 460, 0.45 * fi, "255,140,60"); for (let i = 0; i < 14; i++) glowDot(c, 280 + i * 42, 1212, 26, 0.5 + 0.4 * Math.sin(t * 1.7 + i * 2.1), "255,90,30"); }
  c.fillStyle = pc(p, "#8a2a10", "rgba(200,60,20,0.8)"); c.beginPath(); c.moveTo(262, 1214); for (let x = 262; x <= 872; x += 16) c.lineTo(x, 1204 - 6 * Math.abs(Math.sin(x * 0.05 + t * 0.6))); c.lineTo(872, 1218); c.closePath(); c.fill(); // ember bed
  for (let layer = 0; layer < 2; layer++) for (let i = 0; i < 13; i++) {
    const x = 282 + i * 46 + 14 * Math.sin(t * 1.7 + i * 2.3) + layer * 18, base = 1208, h = (layer ? 58 : 96) * (0.6 + 0.5 * hash(i * 3.1 + layer)) * (0.82 + 0.16 * Math.sin(t * 3.7 + i * 1.9) + 0.08 * Math.sin(t * 8.9 + i)), w = layer ? 13 : 22, lean = 9 * Math.sin(t * 2.3 + i);
    c.fillStyle = layer ? pc(p, "#fff0b0", "rgba(255,236,160,0.95)") : pc(p, "#ffb050", "rgba(255,140,50,0.85)");
    c.beginPath(); c.moveTo(x - w, base); c.bezierCurveTo(x - w * 1.1, base - h * 0.45, x - w * 0.2 + lean * 0.5, base - h * 0.7, x + lean, base - h); c.bezierCurveTo(x + w * 0.4 + lean * 0.5, base - h * 0.62, x + w * 1.1, base - h * 0.4, x + w, base); c.closePath(); c.fill();
  }
  for (let i = 0; i < 14; i++) { const q = fmod(t * 0.45 + hash(i * 2.2), 1), x = 300 + hash(i * 3.3) * 540 + 30 * Math.sin(q * 7 + i), y = 1180 - q * 440; c.fillStyle = `rgba(255,${Math.round(200 - 90 * q)},90,${clamp(1 - q) * (DK(p) ? 0.95 : 0.75)})`; c.beginPath(); c.arc(x, y, 2.2, 0, TAU); c.fill(); }
  for (let i = 0; i < 8; i++) { const q = fmod(t * 0.1 + i / 8, 1), x = 380 + i * 64 + 60 * Math.sin(q * 4 + i) + q * 90, y = 1120 - q * 760; puff(c, p, x, y, 60 + q * 140, 0.28 * Math.sin(q * Math.PI)); }
  for (let i = 0; i < LEM_TUBES.length; i++) { const xt = LEM_TUBES[i] + 84, yt = 830; for (let j = 0; j < 2; j++) { const q = fmod(t * 0.45 + i * 0.37 + j * 0.5, 1); puff(c, p, xt + 14 * Math.sin(q * 5 + i), yt - q * 150, 14 + q * 34, 0.3 * Math.sin(q * Math.PI), "250,248,240", "140,150,170"); } }
  // foreground: a mat with a basin of pulut, rolled banana leaves, raw tubes waiting, a firewood bundle
  L(1.2); cached(c, p, "h16_lm_front", -200, 1380, 1480, 760, 0.55, (k) => lemFront(k, p));
  // the old man turning the tubes with a stick
  const OX = 160, OY = 1300, OH = 760, stir = 0.5 + 0.5 * Math.sin(t * 1.4);
  groundShadow(c, p, OX, OY + 4, 0.16 * OH, 0.02 * OH, 0.4);
  const J = penduduk(c, p, OX, OY, OH, p.fig, { dir: 1, lean: 0.12, head: 0.22, gripF: "fist", reachF: [OX + 0.3 * OH + 10 * stir, OY - 0.6 * OH + 8 * stir], idle: { t, seed: 3, amount: 0.5 } }, { t, seed: 3, act: "stand", old: true });
  { const a = handAnchor(J, "F"); c.strokeStyle = pc(p, "#6a4a2a", p.fig); c.lineWidth = 7; c.beginPath(); c.moveTo(a.x - 30, a.y + 24); c.lineTo(LEM_TUBES[0] + 70 + 6 * stir, 930); c.stroke(); }
  fg(c, p, L, () => { for (let i = 0; i < 5; i++) leafS(c, 1120, 1500 + i * 70, 260, Math.PI + 0.4 + i * 0.16 + 0.04 * Math.sin(t * 0.8 + i), 34, p.fig); }, 8);
}
// the kampung house (shared by the [raya] dusk insert and the night "missing" shot)
const R_GY = 1205, R_FY = 1010, PEL: [number, number, number][] = [[262, 1252, 150], [352, 1318, 160], [458, 1398, 172], [580, 1488, 186], [118, 1288, 156], [176, 1378, 168], [430, 1218, 120], [560, 1214, 116], [690, 1212, 112], [820, 1210, 108]];
function rumah(k: C2, p: Pal, night: boolean) {
  // sky
  const g = k.createLinearGradient(0, -150, 0, 1100);
  if (night) { g.addColorStop(0, pc(p, "#3a3c4a", "#01030a")); g.addColorStop(1, pc(p, "#5e5a5c", "#0c1426")); } else { g.addColorStop(0, pc(p, "#6a6a88", "#0e1430")); g.addColorStop(0.6, pc(p, "#d89a7a", "#2a1c34")); g.addColorStop(1, pc(p, "#f0c890", "#3a2834")); }
  k.fillStyle = g; k.fillRect(-150, -150, 1380, 1300);
  if (night) for (let i = 0; i < 90; i++) { k.fillStyle = pc(p, "rgba(250,246,236,0.4)", "rgba(200,212,240,0.55)"); k.fillRect(-150 + hash(i * 5.7) * 1380, -150 + hash(i * 2.3) * 700, 1.6, 1.6); }
  // far kampung: coconut palms, roofs, a surau dome silhouette
  for (let i = 0; i < 9; i++) { const x = -100 + i * 160 + 50 * hash(i), y = 960; k.fillStyle = pc(p, night ? "#3a3a3a" : "#7a6060", "#060a14"); k.beginPath(); k.moveTo(x - 60, y); k.lineTo(x, y - 46); k.lineTo(x + 60, y); k.fill(); k.fillRect(x - 50, y, 100, 50); }
  k.fillStyle = pc(p, night ? "#3a3a3a" : "#7a6060", "#060a14"); k.beginPath(); k.arc(980, 900, 50, Math.PI, 0); k.fill(); k.fillRect(926, 900, 108, 110); k.fillRect(1052, 820, 16, 190);
  for (let i = 0; i < 6; i++) { const x = -80 + i * 260, h = 380 + 120 * hash(i); k.strokeStyle = pc(p, "#5a5048", "#05080f"); k.lineWidth = 9; k.beginPath(); k.moveTo(x, 1010); k.quadraticCurveTo(x + 20, 1010 - h * 0.5, x + 30, 1010 - h); k.stroke(); k.fillStyle = pc(p, "#4a5038", "#04070e"); for (let j = 0; j < 8; j++) { const a = (j / 8) * TAU; k.beginPath(); k.ellipse(x + 30 + Math.cos(a) * 50, 1010 - h + Math.sin(a) * 20 + 14, 56, 9, a, 0, TAU); k.fill(); } }
  k.fillStyle = pc(p, night ? "#4a4438" : "#a08060", "#070a12"); k.fillRect(-150, 1005, 1380, 1000); // yard
  // the house: stilts, plank walls, louvre windows, door, zinc gable roof; verandah on the left with lean-to roof, railing, front stairs
  k.fillStyle = shade(p, 0.55); k.fillRect(30, R_FY, 840, R_GY - R_FY);
  k.strokeStyle = WOOD2(p); k.lineWidth = 12; k.beginPath(); for (const x of [40, 190, 330, 480, 630, 780, 860]) { k.moveTo(x, R_FY); k.lineTo(x, R_GY); } k.stroke();
  k.lineWidth = 4; k.beginPath(); for (let i = 0; i < 5; i++) { const x0 = [40, 330, 480, 630, 780][i], x1 = [190, 480, 630, 780, 860][i]; k.moveTo(x0, R_FY + 30); k.lineTo(x1, R_GY - 30); } k.stroke();
  k.fillStyle = WOOD2(p); k.fillRect(20, R_FY - 12, 860, 16);
  k.fillStyle = WOOD(p); k.fillRect(330, 770, 540, R_FY - 770); if (lit(p)) { k.strokeStyle = "rgba(50,30,14,0.45)"; k.lineWidth = 1; k.beginPath(); for (let y = 780; y < R_FY; y += 10) { k.moveTo(330, y); k.lineTo(870, y); } k.stroke(); k.strokeStyle = p.ink; k.lineWidth = 2; k.strokeRect(330, 770, 540, R_FY - 770); }
  for (const wx of [520, 700]) { k.fillStyle = pc(p, "#3a2a1a", "#05080f"); k.fillRect(wx, 820, 110, 130); k.strokeStyle = pc(p, "#c8b088", "#1c2640"); k.lineWidth = 2; k.beginPath(); for (let j = 1; j < 8; j++) { k.moveTo(wx + 3, 820 + j * 16); k.lineTo(wx + 107, 818 + j * 16); } k.stroke(); k.strokeStyle = WOOD2(p); k.lineWidth = 4; k.strokeRect(wx, 820, 110, 130); }
  k.fillStyle = pc(p, "#5a4028", "#070b16"); k.fillRect(345, 800, 90, R_FY - 800); k.strokeStyle = WOOD2(p); k.lineWidth = 4; k.strokeRect(345, 800, 90, R_FY - 800);
  k.fillStyle = ZINC(p); k.beginPath(); k.moveTo(300, 790); k.lineTo(420, 600); k.lineTo(800, 600); k.lineTo(920, 790); k.closePath(); k.fill();
  k.save(); k.clip(); k.strokeStyle = pc(p, "rgba(60,58,50,0.45)", "rgba(0,0,0,0.35)"); k.lineWidth = 1.2; k.beginPath(); for (let x = 300; x < 920; x += 8) { k.moveTo(x, 792); k.lineTo(x + (x - 610) * 0.05, 600); } k.stroke(); k.fillStyle = RUST(p); k.globalAlpha = 0.45; for (let i = 0; i < 9; i++) k.fillRect(300 + hash(i * 2.2) * 620, 600 + 190 * hash(i), 8 + 14 * hash(i * 3), 40 + 80 * hash(i * 4)); k.globalAlpha = 1; k.restore();
  k.strokeStyle = pc(p, "#6e6a5c", "#0c1426"); k.lineWidth = 6; k.beginPath(); k.moveTo(420, 600); k.lineTo(800, 600); k.stroke(); k.strokeStyle = WOOD2(p); k.lineWidth = 5; k.beginPath(); k.moveTo(300, 792); k.lineTo(920, 792); k.stroke();
  // verandah
  k.fillStyle = WOOD(p); k.fillRect(20, R_FY - 14, 320, 14);
  k.fillStyle = ZINC(p); k.beginPath(); k.moveTo(332, 800); k.lineTo(0, 850); k.lineTo(0, 866); k.lineTo(332, 818); k.fill();
  k.strokeStyle = WOOD2(p); k.lineWidth = 8; k.beginPath(); for (const x of [30, 180, 326]) { k.moveTo(x, R_FY - 14); k.lineTo(x, 850 - (x / 332) * 40); } k.stroke();
  k.lineWidth = 5; k.beginPath(); k.moveTo(20, 930); k.lineTo(140, 930); k.moveTo(230, 930); k.lineTo(330, 930); k.stroke(); k.lineWidth = 3; k.beginPath(); for (let x = 30; x < 330; x += 13) { if (x > 140 && x < 230) continue; k.moveTo(x, 930); k.lineTo(x, R_FY - 14); } k.stroke();
  // front stairs (toward the camera) from the verandah gap
  for (let i = 0; i < 6; i++) { const q = i / 5, y = lerp(R_FY, R_GY - 10, q), w = lerp(84, 116, q); k.fillStyle = WOOD(p); k.fillRect(185 - w / 2, y, w, 9); if (lit(p)) { k.strokeStyle = p.ink; k.lineWidth = 1.2; k.strokeRect(185 - w / 2, y, w, 9); } }
  k.strokeStyle = WOOD2(p); k.lineWidth = 6; k.beginPath(); k.moveTo(143, R_FY); k.lineTo(127, R_GY); k.moveTo(227, R_FY); k.lineTo(243, R_GY); k.stroke();
  // yard: tempayan water jars, selipar on the step, a banana plant, path of sand to the camera
  for (const [x, s] of [[60, 1] , [270, 0.8]] as [number, number][]) { k.fillStyle = pc(p, "#6a4a30", "#0a0c16"); k.beginPath(); k.ellipse(x, R_GY - 34 * s, 30 * s, 36 * s, 0, 0, TAU); k.fill(); k.fillStyle = pc(p, "#4a3220", "#05070d"); k.fillRect(x - 18 * s, R_GY - 72 * s, 36 * s, 8 * s); if (lit(p)) { k.strokeStyle = "rgba(255,230,190,0.4)"; k.lineWidth = 2; k.beginPath(); k.arc(x - 8 * s, R_GY - 40 * s, 20 * s, 3.4, 4.4); k.stroke(); } }
  k.fillStyle = pc(p, "#2a4a8a", "#0a1020"); k.beginPath(); k.ellipse(170, R_GY - 14, 14, 5, 0.1, 0, TAU); k.ellipse(200, R_GY - 12, 14, 5, -0.1, 0, TAU); k.fill();
  k.fillStyle = pc(p, night ? "#7a6a50" : "#c8a878", "#0e1220"); k.beginPath(); k.moveTo(130, R_GY); k.lineTo(240, R_GY); k.quadraticCurveTo(420, 1500, 760, 2000); k.lineTo(140, 2000); k.quadraticCurveTo(160, 1500, 130, R_GY); k.fill();
  for (let i = 0; i < 260; i++) { k.fillStyle = pc(p, "rgba(60,40,20,0.3)", "rgba(0,0,0,0.3)"); k.fillRect(-150 + hash(i * 3.3) * 1380, R_GY + hash(i * 1.7) * 800, 3, 2); }
  { const x = 960, y = R_GY + 30; k.strokeStyle = pc(p, "#6a7a3a", "#060c16"); k.lineWidth = 16; k.beginPath(); k.moveTo(x, y); k.lineTo(x - 6, y - 260); k.stroke(); k.fillStyle = LEAF(p, 2); for (let j = 0; j < 6; j++) leafS(k, x - 6, y - 250 + j * 12, 200 + 40 * hash(j), -Math.PI / 2 + (j - 2.5) * 0.5, 40, LEAF(p, j)); }
  for (let i = 0; i < 40; i++) lalang(k, -150 + hash(i * 2.9) * 1380, R_GY + 20 + hash(i * 1.3) * 700, 40 + 60 * hash(i), (hash(i * 3) - 0.5) * 0.4, 4000 + i, LEAF(p, i), 1.8);
  // pelita poles (static parts; flames live)
  for (const [x, y, h] of PEL) pelita(k, p, x, y, h, 0, 0, x);
}
const RAYA_WIN = [[575, 885], [755, 885]] as P2[];
function drawRumah(c: C2, p: Pal, t: number, L: (d: number) => void, night: boolean, lit0: number) {
  L(0.9); cached(c, p, night ? "h16_rm_night" : "h16_rm_dusk", -150, -150, 1380, 2150, 0.5, (k) => rumah(k, p, night));
  if (night) { if (DK(p)) for (let i = 0; i < 8; i++) glowDot(c, -60 + i * 160 + 50 * hash(i), 990, 12, 0.6 + 0.3 * Math.sin(t * 0.7 + i), "255,200,130"); c.fillStyle = pc(p, "#fbf6e8", "#c8d6f4"); c.beginPath(); c.arc(905, 300, 15, 0.6, Math.PI + 0.9); c.arc(898, 296, 13, Math.PI + 0.9, 0.6, true); c.fill(); }
  else { const q = fmod(t * 0.08, 1); flyer(c, lerp(1100, -100, q), 260 + 30 * Math.sin(q * 7), 12, 0.5 + 0.5 * Math.sin(t * 7), pc(p, "#3a3028", "#04060e")); }
  if (DK(p)) for (const [x, y] of RAYA_WIN) { glowDot(c, x, y, 120, night ? 0.55 : 0.3, "255,200,130"); c.fillStyle = `rgba(255,214,150,${night ? 0.5 : 0.3})`; c.fillRect(x - 52, y - 62, 104, 126); }
  // ketupat bunches on the verandah eave, pelita flames
  ketupat(c, p, 70, 846, 22, 3, t, 1); ketupat(c, p, 130, 838, 20, 2, t, 2); ketupat(c, p, 260, 820, 22, 3, t, 3); ketupat(c, p, 312, 812, 18, 2, t, 4);
  PEL.forEach(([x, y, h], i) => { const on = night ? 1 : sst(0, 0.3, lit0 - i * 0.12); pelita(c, p, x, y, h, t, on, x); });
  for (let i = 0; i < 6; i++) { const [x, y, h] = PEL[i % 4]; const a = t * (1.2 + 0.3 * i) + i * 2; if (night) moth(c, p, x + Math.cos(a) * 30, y - h - 30 + Math.sin(a * 1.4) * 18, 4, 0.5 + 0.5 * Math.sin(t * 24 + i), Math.sin(a) * 0.6); }
  // a cat on the bottom step, the tail curling
  { const x = 238, y = R_GY - 12, tl = Math.sin(t * 1.1); c.fillStyle = pc(p, "#3a3028", "#04060c"); c.beginPath(); c.ellipse(x, y - 14, 16, 12, 0, 0, TAU); c.fill(); c.beginPath(); c.arc(x - 12, y - 28, 9, 0, TAU); c.fill(); c.beginPath(); c.moveTo(x - 19, y - 33); c.lineTo(x - 18, y - 44); c.lineTo(x - 13, y - 36); c.moveTo(x - 9, y - 36); c.lineTo(x - 6, y - 46); c.lineTo(x - 3, y - 33); c.fill(); c.strokeStyle = c.fillStyle as string; c.lineWidth = 4; c.beginPath(); c.moveTo(x + 14, y - 6); c.quadraticCurveTo(x + 32, y - 6 + 4 * tl, x + 30, y - 24 + 6 * tl); c.stroke(); if (DK(p)) { c.fillStyle = "rgba(200,255,160,0.7)"; c.fillRect(x - 16, y - 30, 2, 2); } }
  fireflies(c, t, night ? 10 : 3, 600, 1080, 1000, 1300, 31, night ? 0.8 : 0.3, 10);
}
function rumahLights(t: number, night: boolean, lit0: number): Light[] {
  const ls: Light[] = night ? [spot(900, 300, 800, 0.1, MOON), spot(640, 900, 300, 0.5, WARM)] : [spot(900, 500, 1500, 0.45, DUSK), spot(500, 1500, 900, 0.2, DUSK)];
  PEL.forEach(([x, y, h], i) => { const on = night ? 1 : sst(0, 0.3, lit0 - i * 0.12); if (on > 0.02) ls.push(spot(x, y - h - 10, 150 + h * 0.6, 0.55 * on * (0.94 + 0.05 * Math.sin(t * 7 + i)), PELITA)); });
  return ls;
}
const RAYA_LIT0 = (t: number) => (t - I_RA) * 3 + 0.6;
function drawRaya(c: C2, p: Pal, t: number, L: (d: number) => void) {
  drawRumah(c, p, t, L, false, RAYA_LIT0(t));
  // Mak hanging one more ketupat on the eave nail (verandah), calm
  L(0.9); const MX = 250, MY = R_FY - 14, MH = 430, r = settle(t, I_RA - 0.1, I_RA + 0.6, 0, 1, 0.05);
  mak(c, p, MX, MY, MH, p.fig, { dir: -1, head: -0.22 - 0.05 * r, gripB: "fist", reachB: [MX - 0.14 * MH, MY - 0.98 * MH - 8 * r], idle: { t, seed: 6, amount: 0.4 } }, { t, act: "stand", seed: 6 });
  ketupat(c, p, MX - 0.14 * MH, MY - 0.98 * MH - 8 * r + 6, 18, 1, t * 2, 9);
}

// ================================================================== 3 MISSING: night, Raya eve: pelita lit along the path, the family waiting at the foot of the stairs, a call
// that rings out → [pulang] phone close: "Tiada jawapan" → [laporan] the police counter: the report form, the radio set, the wall clock at 11.17
// (push to the clock on [sebelas]).
const [MA, MB] = SHOT_RANGE("missing"), M_PH = snap(CUE("pulang")), M_PO = snap(CUE("laporan")), SEBELAS = CUE("sebelas");
const mSeg = (t: number) => (t < M_PH ? 0 : t < M_PO ? 1 : 2);
const FAM_H = 500;
function drawFamily(c: C2, p: Pal, t: number, L: (d: number) => void) {
  drawRumah(c, p, t, L, true, 9);
  L(1);
  const look = settle(t, MA + 0.6, MA + 1.6, 0, 1, 0.05);
  groundShadow(c, p, 330, R_GY + 6, 0.15 * FAM_H, 0.02 * FAM_H, 0.4); mak(c, p, 330, R_GY + 4, FAM_H * 0.95, p.fig, { dir: 1, head: 0.12 - 0.12 * look, idle: { t, seed: 6, amount: 0.6 } }, { t, act: "worry", seed: 6 });
  groundShadow(c, p, 560, R_GY + 26, 0.15 * FAM_H, 0.02 * FAM_H, 0.4); penduduk(c, p, 560, R_GY + 24, FAM_H * 1.04, p.fig, { dir: 1, head: -0.04, idle: { t, seed: 16, amount: 0.5 } }, { t, seed: 16, act: "listen", old: true });
  groundShadow(c, p, 92, R_GY + 30, 0.15 * FAM_H, 0.02 * FAM_H, 0.4);
  const J = kawan(c, p, 92, R_GY + 28, FAM_H * 1.0, p.fig, { dir: 1, head: 0.06, torchOn: 0.8, idle: { t, seed: 12, amount: 0.5 } }, { t, seed: 12, act: "phone" });
  if (DK(p)) { const a = handAnchor(J, "B"); glowDot(c, a.x, a.y, 40, 0.5 + 0.1 * Math.sin(t * 3), "170,205,255"); }
  L(1.3); pelita(c, p, 40, 1960, 420, t, 1, 7); pelita(c, p, 760, 2000, 400, t, 1, 9);
  for (let i = 0; i < 30; i++) lalang(c, -100 + i * 45, 1980 + 30 * hash(i), 160 + 80 * hash(i * 2), 0.08 * Math.sin(t * 0.8 + i), 4100 + i, pc(p, "#3a3424", "#030509"), 3);
}
/** phone close: one hand, the call screen "AJIB · Tiada jawapan", missed calls listed, a sent message with a single grey tick. */
function drawPhone(c: C2, p: Pal, t: number, L: (d: number) => void) {
  L(0.6); c.fillStyle = pc(p, "#3a3020", "#03050a"); c.fillRect(-200, -200, 1480, 2320);
  if (DK(p)) for (let i = 0; i < 7; i++) glowDot(c, 80 + i * 160, 300 + 600 * hash(i), 90 + 60 * hash(i * 2), 0.18, "255,190,110"); // bokeh: pelita behind
  L(1); const cx = 540, cy = 900 + 4 * Math.sin(t * 1.4), PW = 300, PHh = 600, rot = 0.03 * Math.sin(t * 0.6) - 0.05;
  c.save(); c.translate(cx, cy); c.rotate(rot);
  c.fillStyle = p.fig; c.beginPath(); c.moveTo(-PW * 0.58, PHh * 0.9); c.quadraticCurveTo(-PW * 0.7, PHh * 0.3, -PW * 0.52, PHh * 0.1); c.lineTo(-PW * 0.4, PHh * 0.42); c.quadraticCurveTo(PW * 0.2, PHh * 0.6, PW * 0.52, PHh * 0.36); c.lineTo(PW * 0.6, PHh * 0.9); c.closePath(); c.fill(); // palm under the phone
  c.fillStyle = "#07080b"; c.beginPath(); c.roundRect(-PW / 2, -PHh / 2, PW, PHh, 34); c.fill(); c.strokeStyle = pc(p, "#8a8070", "#2a3450"); c.lineWidth = 2.5; c.stroke();
  if (DK(p)) {
    const X0 = -PW / 2 + 12, Y0 = -PHh / 2 + 12, SW = PW - 24, SH = PHh - 24, A = (a: number) => `rgba(235,242,250,${a})`;
    c.save(); c.beginPath(); c.roundRect(X0, Y0, SW, SH, 26); c.clip(); c.fillStyle = "#0d141d"; c.fillRect(X0, Y0, SW, SH);
    c.font = FONT(13, 700); c.textBaseline = "middle"; c.textAlign = "left"; c.fillStyle = A(0.9); c.fillText("22:48", X0 + 18, Y0 + 18); c.textAlign = "right"; c.fillText("Raya Eve", X0 + SW - 16, Y0 + 18);
    c.textAlign = "center"; c.fillStyle = "#2a3a50"; c.beginPath(); c.arc(0, Y0 + 98, 44, 0, TAU); c.fill(); c.font = FONT(40, 800); c.fillStyle = A(0.95); c.fillText("A", 0, Y0 + 100);
    c.font = FONT(30, 800); c.fillText("Ajib", 0, Y0 + 170); const tj = clamp((t - M_PH - 0.08) / 0.15);
    c.font = FONT(17, 700); c.fillStyle = `rgba(160,175,190,${1 - tj})`; c.fillText("Memanggil...", 0, Y0 + 204); c.fillStyle = `rgba(255,90,80,${tj})`; c.fillText("Tiada jawapan", 0, Y0 + 204);
    c.fillStyle = "rgba(60,70,84,1)"; c.fillRect(X0 + 14, Y0 + 230, SW - 28, 1);
    c.textAlign = "left"; c.font = FONT(14, 700); for (let i = 0; i < 4; i++) { const yy = Y0 + 258 + i * 34; c.fillStyle = "rgba(255,90,80,0.9)"; c.fillText("↙", X0 + 18, yy); c.fillStyle = A(0.85); c.fillText("Ajib", X0 + 42, yy); c.fillStyle = "rgba(150,160,175,0.9)"; c.textAlign = "right"; c.fillText(["22:41", "22:30", "21:58", "21:15"][i], X0 + SW - 18, yy); c.textAlign = "left"; }
    c.fillStyle = "#1f5a4a"; c.beginPath(); c.roundRect(X0 + 40, Y0 + 410, SW - 56, 64, 14); c.fill(); c.fillStyle = A(0.95); c.font = FONT(14, 600); c.fillText("Jib, kat mana? Esok raya.", X0 + 52, Y0 + 432); c.fillText("Balik la...", X0 + 52, Y0 + 454);
    c.fillStyle = "rgba(170,180,190,0.8)"; c.font = FONT(12, 700); c.textAlign = "right"; c.fillText("20:52 ✓", X0 + SW - 26, Y0 + 488);
    const rp = 0.5 + 0.5 * Math.sin(t * 5); c.fillStyle = `rgba(226,56,48,${0.85 + 0.15 * rp})`; c.beginPath(); c.arc(0, Y0 + SH - 50, 30, 0, TAU); c.fill(); c.fillStyle = A(1); c.fillRect(-14, Y0 + SH - 54, 28, 8);
    const gg = c.createLinearGradient(X0, Y0, X0 + SW, Y0 + SH); gg.addColorStop(0, "rgba(255,255,255,0.07)"); gg.addColorStop(0.45, "rgba(255,255,255,0)"); c.fillStyle = gg; c.fillRect(X0, Y0, SW, SH);
    c.restore(); glowDot(c, 0, 0, 520, 0.12, "160,205,240");
  }
  c.fillStyle = p.fig; for (let i = 0; i < 3; i++) { c.beginPath(); c.roundRect(PW / 2 - 18, -PHh * 0.05 + i * 66, 46, 52, 22); c.fill(); } // fingers over the right edge
  c.beginPath(); c.moveTo(-PW * 0.52, PHh * 0.15); c.quadraticCurveTo(-PW * 0.68, -PHh * 0.05, -PW * 0.5, -PHh * 0.16); c.lineTo(-PW * 0.42, -PHh * 0.1); c.quadraticCurveTo(-PW * 0.5, 0, -PW * 0.4, PHh * 0.2); c.fill(); // thumb on the left edge
  if (lit(p)) { c.strokeStyle = "rgba(228,212,178,0.6)"; c.lineWidth = 1.5; c.beginPath(); for (let i = 0; i < 3; i++) { c.moveTo(PW / 2 + 4, -PHh * 0.02 + i * 66); c.quadraticCurveTo(PW / 2 + 16, -PHh * 0.02 + i * 66 + 4, PW / 2 + 24, -PHh * 0.02 + i * 66 + 2); } c.stroke(); }
  c.restore();
}
function policeRoom(k: C2, p: Pal) {
  k.fillStyle = pc(p, "#e4dcc4", "#0e1424"); k.fillRect(-150, -150, 1380, 1250); k.fillStyle = pc(p, "#7a8ea0", "#0a1222"); k.fillRect(-150, 1000, 1380, 300); k.fillStyle = WOOD2(p); k.fillRect(-150, 995, 1380, 10);
  if (lit(p)) { k.strokeStyle = "rgba(60,50,30,0.12)"; k.lineWidth = 1; for (let i = 0; i < 40; i++) { k.beginPath(); k.moveTo(-150 + hash(i) * 1380, 0); k.lineTo(-150 + hash(i) * 1380 + 6, 990); k.stroke(); } }
  // fluorescent tube fitting, ceiling line
  k.fillStyle = pc(p, "#cfc8b4", "#141c2e"); k.fillRect(280, 120, 520, 30); k.fillStyle = pc(p, "#fffaf0", "#2a3550"); k.fillRect(296, 150, 488, 14);
  // notice board: pinned papers (no logos), a calendar with the 20th circled
  k.fillStyle = pc(p, "#9a7a54", "#10141f"); k.fillRect(60, 470, 360, 330); k.strokeStyle = WOOD2(p); k.lineWidth = 8; k.strokeRect(60, 470, 360, 330);
  for (let i = 0; i < 5; i++) { const x = 80 + (i % 3) * 110 + 10 * hash(i), y = 490 + Math.floor(i / 3) * 150, w = 90, h = 120; k.save(); k.translate(x + w / 2, y + h / 2); k.rotate((hash(i * 3) - 0.5) * 0.1); k.fillStyle = pc(p, i === 1 ? "#f0e4b0" : "#f4f0e4", "#1a2238"); k.fillRect(-w / 2, -h / 2, w, h); k.fillStyle = pc(p, "#6a6050", "#0c1220"); for (let j = 0; j < 7; j++) k.fillRect(-w / 2 + 8, -h / 2 + 14 + j * 13, (w - 16) * (0.5 + 0.5 * hash(i + j)), 3); k.fillStyle = pc(p, "#c83020", "#2a0a10"); k.beginPath(); k.arc(0, -h / 2 + 4, 4, 0, TAU); k.fill(); k.restore(); }
  { const x = 860, y = 470; k.fillStyle = pc(p, "#f4f0e4", "#1a2238"); k.fillRect(x, y, 150, 190); k.fillStyle = pc(p, "#c83020", "#3a1418"); k.fillRect(x, y, 150, 36); k.font = FONT(16, 900); k.textAlign = "center"; k.textBaseline = "middle"; k.fillStyle = pc(p, "#fff", "#c8b8b8"); k.fillText("APRIL 2023", x + 75, y + 18);
    k.fillStyle = pc(p, "#3a3428", "#5a6680"); k.font = FONT(11, 700); for (let d = 1; d <= 30; d++) { const col = (d + 5) % 7, row = Math.floor((d + 5) / 7); k.fillText(String(d), x + 14 + col * 20, y + 52 + row * 26); }
    k.strokeStyle = pc(p, "#c83020", "#a04040"); k.lineWidth = 2.5; k.beginPath(); k.arc(x + 14 + (25 % 7) * 20, y + 52 + Math.floor(25 / 7) * 26, 10, 0, TAU); k.stroke(); } // 20 Apr circled
  // wall clock (hands live)
  k.fillStyle = pc(p, "#2a2622", "#04060c"); k.beginPath(); k.arc(640, 640, 112, 0, TAU); k.fill(); k.fillStyle = pc(p, "#fbf8ee", "#1e2840"); k.beginPath(); k.arc(640, 640, 100, 0, TAU); k.fill();
  k.fillStyle = pc(p, "#1a1612", "#8090b0"); k.font = FONT(20, 800); k.textAlign = "center"; k.textBaseline = "middle"; for (let h = 1; h <= 12; h++) { const a = (h / 12) * TAU - Math.PI / 2; k.fillText(String(h), 640 + Math.cos(a) * 78, 641 + Math.sin(a) * 78); }
  k.strokeStyle = pc(p, "#1a1612", "#6070a0"); k.lineWidth = 2; k.beginPath(); for (let m = 0; m < 60; m++) { const a = (m / 60) * TAU; k.moveTo(640 + Math.cos(a) * 94, 640 + Math.sin(a) * 94); k.lineTo(640 + Math.cos(a) * (m % 5 ? 90 : 86), 640 + Math.sin(a) * (m % 5 ? 90 : 86)); } k.stroke();
  // sign plate above the counter
  k.fillStyle = pc(p, "#1e3a6a", "#0a1430"); k.fillRect(370, 840, 340, 64); k.fillStyle = pc(p, "#f4ecd8", "#c8d4f0"); k.font = FONT(24, 900); k.fillText("KAUNTER PERTANYAAN", 540, 873);
  // counter: front panel, top, logbook, report form, pen, desk phone, base-station radio with a coiled mic cord, stamp
  k.fillStyle = pc(p, "#8a6a44", "#0c111f"); k.fillRect(-150, 1150, 1380, 900); if (lit(p)) { k.strokeStyle = "rgba(40,24,10,0.5)"; k.lineWidth = 2; for (let x = -150; x < 1230; x += 120) { k.beginPath(); k.moveTo(x, 1170); k.lineTo(x, 2050); k.stroke(); } }
  k.fillStyle = pc(p, "#b89a6c", "#121a2c"); k.fillRect(-150, 1110, 1380, 44); k.fillStyle = WOOD2(p); k.fillRect(-150, 1150, 1380, 8);
  k.fillStyle = pc(p, "#f4f0e4", "#1a2238"); k.beginPath(); k.moveTo(420, 1116); k.lineTo(700, 1112); k.lineTo(720, 1140); k.lineTo(400, 1144); k.fill(); k.strokeStyle = pc(p, "#6a6050", "#3a4660"); k.lineWidth = 1; k.beginPath(); for (let j = 0; j < 4; j++) { k.moveTo(430, 1122 + j * 5); k.lineTo(560, 1121 + j * 5); k.moveTo(580, 1121 + j * 5); k.lineTo(700, 1120 + j * 5); } k.stroke();
  k.strokeStyle = pc(p, "#2a3a8a", "#2a3460"); k.lineWidth = 4; k.beginPath(); k.moveTo(600, 1134); k.lineTo(680, 1124); k.stroke();
  k.fillStyle = pc(p, "#3a3836", "#05070d"); k.beginPath(); k.roundRect(760, 1060, 210, 70, 10); k.fill(); k.fillStyle = pc(p, "#24221f", "#020409"); k.beginPath(); k.roundRect(775, 1072, 90, 44, 6); k.fill();
  k.strokeStyle = pc(p, "#5a554c", "#18223a"); k.lineWidth = 2; k.beginPath(); for (let i = 0; i < 6; i++) { k.moveTo(880 + i * 12, 1074); k.lineTo(880 + i * 12, 1116); } k.stroke(); k.fillStyle = pc(p, "#24221f", "#020409"); k.fillRect(930, 1020, 6, 44);
  k.beginPath(); k.roundRect(980, 1080, 46, 30, 8); k.fill(); k.strokeStyle = pc(p, "#24221f", "#020409"); k.lineWidth = 3; k.beginPath(); for (let i = 0; i < 9; i++) { const x = 980 - i * 6, y = 1100 + 10 * Math.sin(i * 1.6); i ? k.lineTo(x, y) : k.moveTo(x, y); } k.stroke(); // mic + coiled cord
  k.fillStyle = pc(p, "#24221f", "#020409"); k.beginPath(); k.roundRect(150, 1070, 140, 56, 10); k.fill(); k.beginPath(); k.roundRect(140, 1050, 160, 26, 13); k.fill(); // desk phone
  k.fillStyle = pc(p, "#c83020", "#2a0a10"); k.fillRect(330, 1104, 40, 14); // stamp pad
  // bench + floor under it (bottom), a plastic chair leg
  k.fillStyle = pc(p, "#6a5a48", "#070a14"); k.fillRect(-150, 1400, 1380, 700);
}
const POL_CLOCK: P2 = [640, 640];
function drawPolice(c: C2, p: Pal, t: number, L: (d: number) => void) {
  L(1); cached(c, p, "h16_pl_room", -150, -150, 1380, 2250, 0.5, (k) => policeRoom(k, p));
  // clock hands: 11.17 → 11.18 creeping, seconds ticking (eased steps)
  const sx = (t - M_PO) + 31, sec = Math.floor(sx) + sst(0, 0.12, sx - Math.floor(sx)), mins = 17 + sec / 60, hrs = 11 + mins / 60;
  const hand = (a: number, len: number, w: number, col: string) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(POL_CLOCK[0] - Math.cos(a) * len * 0.15, POL_CLOCK[1] - Math.sin(a) * len * 0.15); c.lineTo(POL_CLOCK[0] + Math.cos(a) * len, POL_CLOCK[1] + Math.sin(a) * len); c.stroke(); };
  hand((hrs / 12) * TAU - Math.PI / 2, 52, 8, pc(p, "#1a1612", "#a8b8d8")); hand((mins / 60) * TAU - Math.PI / 2, 80, 5, pc(p, "#1a1612", "#a8b8d8")); hand((sec / 60) * TAU - Math.PI / 2, 86, 2, pc(p, "#c83020", "#d06060"));
  c.fillStyle = pc(p, "#1a1612", "#a8b8d8"); c.beginPath(); c.arc(POL_CLOCK[0], POL_CLOCK[1], 7, 0, TAU); c.fill();
  // tube light glow + moths at it, a cicak on the wall stalking, ceiling fan shadow sweeping, radio LED + speaker pulse
  if (DK(p)) { const g = 0.92 + 0.04 * Math.sin(t * 2.1); glowDot(c, 540, 158, 420, 0.35 * g, "225,240,255"); c.fillStyle = `rgba(235,245,255,${0.9 * g})`; c.fillRect(296, 150, 488, 14); }
  for (let m = 0; m < 4; m++) { const a = t * (1.3 + 0.2 * m) + m * 2.1; moth(c, p, 540 + Math.cos(a) * (120 + 60 * m), 190 + Math.sin(a * 1.5) * 26, 4.5, 0.5 + 0.5 * Math.sin(t * 24 + m), Math.sin(a) * 0.6); }
  { const q = move(t, M_PO, MB, 0, 1), x = 830 - 60 * q, y = 380 + 10 * Math.sin(t); c.fillStyle = pc(p, "#c8b890", "#141c30"); c.beginPath(); c.ellipse(x, y, 22, 6, -0.1, 0, TAU); c.fill(); c.beginPath(); c.arc(x - 24, y - 1, 6, 0, TAU); c.fill(); c.strokeStyle = c.fillStyle as string; c.lineWidth = 3; c.beginPath(); c.moveTo(x + 20, y); c.quadraticCurveTo(x + 40, y + 6 * Math.sin(t * 2), x + 48, y - 4); for (const s of [-1, 1]) { c.moveTo(x - 12, y); c.lineTo(x - 16, y + s * 12); c.moveTo(x + 10, y); c.lineTo(x + 14, y + s * 12); } c.stroke(); }
  { const a = t * 2.2; c.fillStyle = shade(p, 0.12); for (let i = 0; i < 3; i++) { const b = a + (i * TAU) / 3; c.beginPath(); c.ellipse(540 + Math.cos(b) * 260, 60 + Math.sin(b) * 30, 160, 24, b, 0, TAU); c.fill(); } }
  if (DK(p)) { glowDot(c, 790, 1086, 18, 0.7 + 0.3 * Math.pow(pos(Math.sin(t * 3)), 4), "120,255,150"); c.fillStyle = "rgba(140,255,170,0.9)"; c.fillRect(786, 1082, 8, 8); c.font = FONT(14, 700); c.textAlign = "center"; c.fillStyle = "rgba(140,255,170,0.85)"; c.fillText("CH 3", 830, 1100); }
  // the father at the counter, a hand on it, head bowed
  const BX = 230, BY = 1520, BH = 1000; groundShadow(c, p, BX, BY + 4, 0.15 * BH, 0.02 * BH, 0.4);
  penduduk(c, p, BX, BY, BH, p.fig, { dir: 1, lean: 0.05, head: 0.18 + 0.03 * Math.sin(t * 0.6), gripF: "open", curlF: 0.4, reachF: [BX + 0.28 * BH, 1118], idle: { t, seed: 16, amount: 0.5 } }, { t, seed: 16, act: "stand", old: true });
  fg(c, p, L, () => { c.fillRect(1030, 300, 40, 1500); }, 10);
}
function missingShot(): Shot {
  return {
    name: "missing", a: MA, b: MB, dust: 0.3,
    draw: (c, p, _u, t, L) => { const s = mSeg(t); if (s === 0) drawFamily(c, p, t, L); else if (s === 1) drawPhone(c, p, t, L); else drawPolice(c, p, t, L); },
    lights: (_u, t) => {
      const s = mSeg(t);
      if (s === 0) return [...rumahLights(t, true, 9), spot(92 + 0.2 * FAM_H, R_GY - 0.85 * FAM_H, 110, 0.35, PHONE)];
      if (s === 1) return [spot(540, 900, 560, 0.55, PHONE), spot(300, 600, 600, 0.12, PELITA)];
      return [spot(540, 200, 900, 0.75 * (0.94 + 0.04 * Math.sin(t * 2.1)), TUBE), spot(640, 640, 260, 0.25, TUBE), spot(790, 1086, 80, 0.3, LED), spot(540, 1300, 900, 0.15, TUBE)];
    },
    amb: (_u, t) => [0.1, 0.06, 0.18][mSeg(t)],
    cam: (_u, t) => {
      const s = mSeg(t);
      if (s === 0) return { z: move(t, MA, M_PH, 1.05, 1.1), cx: move(t, MA, M_PH, 520, 430), cy: move(t, MA, M_PH, 980, 1000), rot: 0 };
      if (s === 1) return { z: move(t, M_PH, M_PO, 1.08, 1.12), cx: 540, cy: 930, rot: 0 };
      return { z: move(t, M_PO, SEBELAS + 0.3, 1.05, 1.1) + move(t, SEBELAS - 0.2, MB, 0, 0.18), cx: move(t, SEBELAS - 0.2, MB, 560, 620), cy: move(t, M_PO, MB, 960, 820), rot: 0 };
    },
  };
}

// ================================================================== 4 SEARCH: day, the search line through the bamboo (Bomba, APM, polis, villagers calling; walkPhase)
// → [tiada] close on whole, uncut culms at a clump base (no fresh stumps) → [jejak] wet mud with no footprints.
const [SA, SB] = SHOT_RANGE("search"), S_TI = snap(CUE("tiada")), S_JE = snap(CUE("jejak"));
const sSeg = (t: number) => (t < S_TI ? 0 : t < S_JE ? 1 : 2);
const S_HREF = sizeFor("adult", "wide") * 0.9, S_STR = 0.75;
const sPh = (t: number) => walkPhase(Math.min(t, S_TI)) ?? 0;
const sPan = (t: number) => walkDistance(sPh(t), S_HREF, { stride: S_STR });
type Searcher = { x0: number; y: number; h: number; kind: "b" | "v"; seed: number; act: string; off: number };
const SEARCHERS: Searcher[] = [
  { x0: 470, y: 1040, h: 320, kind: "v", seed: 27, act: "call", off: 2.7 },
  { x0: 800, y: 1065, h: 380, kind: "b", seed: 64, act: "stand", off: 2.1 },
  { x0: 600, y: 1100, h: 460, kind: "b", seed: 61, act: "radio", off: 1.3 },
  { x0: 300, y: 1130, h: 520, kind: "v", seed: 8, act: "call", off: 0.6 },
  { x0: 70, y: 1190, h: S_HREF, kind: "b", seed: 66, act: "stand", off: 0 },
];
function srFar(k: C2, p: Pal) {
  const g = k.createLinearGradient(0, -200, 0, 1200); g.addColorStop(0, pc(p, "#8a9a7a", "#0a1426")); g.addColorStop(1, pc(p, "#c8ccb4", "#16243c")); k.fillStyle = g; k.fillRect(-400, -200, 2800, 1400);
  for (let i = 0; i < 120; i++) culm(k, p, -400 + hash(i * 2.3) * 2800, 1060 + hash(i) * 30, -200, 10 + 14 * hash(i * 3), (hash(i * 4) - 0.5) * 0.08, i * 13, pc(p, "#9aa486", "#122038"), { detail: 0.3, rim: 0.5 });
  for (let i = 0; i < 200; i++) spray(k, p, -400 + hash(i * 1.7) * 2800, -200 + hash(i * 2.9) * 700, 50 + 40 * hash(i), hash(i) > 0.5 ? 0.3 : Math.PI - 0.3, 0, i + 5000, pc(p, "#8a9a70", "#0e1a30"), 1.2);
}
function srMid(k: C2, p: Pal) {
  k.fillStyle = pc(p, "#7a7048", "#0b1424"); k.fillRect(-400, 1030, 3600, 400);
  for (let i = 0; i < 9; i++) clump(k, p, -300 + i * 380 + 100 * hash(i), 1045, -400, 6, 170, 26, 5100 + i * 17, { sprays: 3, yellow: 0.15 });
  litter(k, p, -400, 3200, 1030, 1120, 500, 5200, 0.8);
}
function srGround(k: C2, p: Pal) {
  const g = k.createLinearGradient(0, 1060, 0, 2100); g.addColorStop(0, pc(p, "rgba(150,118,76,0)", "rgba(10,14,24,0)")); g.addColorStop(0.1, pc(p, "rgba(150,118,76,0.9)", "rgba(10,14,24,0.9)")); g.addColorStop(1, pc(p, "#6a5034", "#04060c")); k.fillStyle = g; k.fillRect(-400, 1060, 4000, 1060);
  for (let i = 0; i < 50; i++) { k.fillStyle = pc(p, i % 2 ? "rgba(90,66,40,0.35)" : "rgba(200,170,120,0.3)", i % 2 ? "rgba(0,0,0,0.3)" : "rgba(30,40,64,0.3)"); k.beginPath(); k.ellipse(-400 + hash(i * 3.9) * 4000, 1150 + hash(i * 2.1) * 900, 140 + 200 * hash(i), 18 + 30 * hash(i * 5), 0, 0, TAU); k.fill(); }
  litter(k, p, -400, 3600, 1110, 2100, 3200, 5300, 1.6);
  for (let i = 0; i < 16; i++) root(k, p, -400 + hash(i * 3.1) * 4000, 1180 + hash(i * 1.7) * 600, -400 + hash(i * 5.3) * 4000, 1220 + hash(i * 2.9) * 700, 3 + 6 * hash(i), i + 50);
  for (let i = 0; i < 6; i++) clump(k, p, 260 + i * 620 + 150 * hash(i * 3), 1180 + 30 * hash(i), -600, 7, 210, 44, 5400 + i * 23, { sprays: 4 });
  for (let i = 0; i < 18; i++) fernClump(k, p, -300 + i * 230 + 60 * hash(i), 1200 + 200 * hash(i * 2), 70 + 50 * hash(i * 3), 0, 5500 + i, LEAF(p, i), 1.8);
  for (let i = 0; i < 5; i++) { k.fillStyle = pc(p, "#8e9a9c", "#122038"); k.beginPath(); k.ellipse(i * 700 + 200, 1500 + 120 * hash(i), 70, 12, 0, 0, TAU); k.fill(); }
}
function srNear(k: C2, p: Pal) {
  for (let i = 0; i < 9; i++) culm(k, p, -300 + i * 560 + 120 * hash(i), 2100, -500, 70 + 20 * hash(i), (hash(i * 2) - 0.5) * 0.04, 5600 + i * 7, BAM(p, i), { sheath: 0.3 });
  for (let i = 0; i < 50; i++) fernClump(k, p, -400 + hash(i * 3.7) * 5200, 1900 + hash(i) * 200, 160 + 80 * hash(i * 2), 0, 5700 + i, pc(p, "#3e4c22", "#040812"), 3);
}
const sunShafts = (px: number): [number, number, number][] => [[220, 1150, 160], [760, 1120, 130], [1300, 1180, 170], [1900, 1140, 150], [2500, 1170, 160]].map(([x, y, w]) => [x - px, y, w] as [number, number, number]);
function drawSearchLine(c: C2, p: Pal, t: number, L: (d: number) => void) {
  const px = sPan(t), ph = sPh(t), g0 = gust(t), ms = mist(t);
  const lay = (d: number, f: number) => { L(d); c.translate(-px * f, 0); };
  lay(0.3, 0.3); cachedBlur(c, p, "h16_sr_far", -400, -200, 2800, 1400, 0.35, 3, (k) => srFar(k, p));
  { const q = fmod((t - SA) / 6 + 0.3, 1); hornbill(c, p, lerp(-150, 1300, q) + px * 0.3, 180 + 40 * Math.sin(q * 4), 34, 0.5 + 0.5 * Math.sin(t * 3)); }
  fogBand(c, p, 960, 90, (lit(p) ? 0.4 : 0.45) * (0.5 + ms), t, 2, -400, 2400);
  lay(0.6, 0.6); cached(c, p, "h16_sr_mid", -400, -560, 3600, 2000, 0.38, (k) => srMid(k, p));
  fogBand(c, p, 1060, 70, (lit(p) ? 0.28 : 0.34) * (0.5 + ms), t * 1.2, 6, -400, 3200);
  // far searchers first (smaller = further), each on its own parallax layer so the feet never slide
  const drawS = (s: Searcher) => {
    const f = s.h / S_HREF; lay(lerp(0.6, 1, f), f);
    const x = s.x0 + walkDistance(ph + s.off, s.h, { stride: S_STR }), hd = 0.12 + 0.14 * Math.sin(t * 0.55 + s.seed);
    groundShadow(c, p, x + 0.04 * s.h, s.y + 3, 0.17 * s.h, 0.02 * s.h, 0.35);
    const pose: SidePose = { dir: 1, walk: ph + s.off, stride: S_STR, lean: 0.1, head: s.act === "call" ? undefined : hd, idle: { t, seed: s.seed, amount: 0.4 } };
    if (s.kind === "b") penyelamat(c, p, x, s.y, s.h, p.fig, pose, { t, seed: s.seed, act: s.act as "stand" | "radio" });
    else penduduk(c, p, x, s.y, s.h, p.fig, pose, { t, seed: s.seed, act: s.act as "call" });
  };
  drawS(SEARCHERS[0]); drawS(SEARCHERS[1]);
  lay(0.8, 0.8); for (let i = 0; i < 8; i++) { const x = -200 + i * 420 + 90 * hash(i * 7); culm(c, p, x, 1095, -500, 30 + 8 * hash(i), (hash(i) - 0.5) * 0.05, 5800 + i, BAM(p, i + 1), { detail: 0.7, sheath: 0.3, sway: 8 * Math.sin(t * 0.7 + i) * (0.5 + g0) }); }
  drawS(SEARCHERS[2]); drawS(SEARCHERS[3]);
  lay(1, 1); cached(c, p, "h16_sr_gnd", -400, -620, 4000, 2720, 0.38, (k) => srGround(k, p));
  // live on the ground: sprays swaying, falling leaves, a bulbul hopping on a low culm branch, butterflies, a leech, ants, a web with dew in a shaft
  for (let i = 0; i < 12; i++) { const x = 100 + i * 260, y = 300 + hash(i * 2.2) * 500; spray(c, p, x, y, 90 + 40 * hash(i), i % 2 ? 0.3 : Math.PI - 0.3, 0.2 * Math.sin(t * 0.9 + i) * (0.5 + g0), 5900 + i, LEAF(p, i), 1.8); }
  for (let i = 0; i < 8; i++) fallLeaf(c, p, t, i + 40, -200 + px, 1300 + px, 0, 1200, 7, 24);
  { const bx = 1180 + 6 * Math.sin(t * 0.6), hop = Math.pow(pos(Math.sin(t * 2.6)), 6) * 10, by = 760 - hop; c.fillStyle = pc(p, "#5a4a34", "#05070d"); c.beginPath(); c.ellipse(bx, by, 16, 10, -0.2, 0, TAU); c.fill(); c.beginPath(); c.arc(bx + 14, by - 8, 7, 0, TAU); c.fill(); c.beginPath(); c.moveTo(bx + 12, by - 18); c.lineTo(bx + 16, by - 24); c.lineTo(bx + 19, by - 13); c.fill(); c.beginPath(); c.moveTo(bx - 14, by); c.lineTo(bx - 32, by + 8); c.lineTo(bx - 14, by + 5); c.fill(); c.fillStyle = pc(p, "#e8d040", "#2a2a20"); c.beginPath(); c.arc(bx - 4, by + 9, 4, 0, TAU); c.fill(); c.strokeStyle = pc(p, "#5a4a34", "#05070d"); c.lineWidth = 2; c.beginPath(); c.moveTo(1150, 770); c.lineTo(1220, 760); c.stroke(); } // bulbul
  { const bx = 900 + 60 * Math.sin(t * 0.7) + px * 0.2, by = 880 + 30 * Math.sin(t * 1.2), f = Math.abs(Math.sin(t * 9)); c.fillStyle = pc(p, "#e8c050", "#1a2440"); c.beginPath(); c.ellipse(bx - 6 * f, by, 9 * f + 2, 7, 0.3, 0, TAU); c.ellipse(bx + 6 * f, by, 9 * f + 2, 7, -0.3, 0, TAU); c.fill(); }
  { const lx = 1640, ly = 1330, q = 0.5 + 0.5 * Math.sin(t * 2); leafS(c, lx - 40, ly + 10, 80, -0.2, 14, LEAF(p, 1)); c.strokeStyle = pc(p, "#2a1a10", "#020308"); c.lineWidth = 5; c.beginPath(); c.moveTo(lx, ly); c.quadraticCurveTo(lx + 8 + 6 * q, ly - 14 * q, lx + 18 + 6 * q, ly - 2 * (1 - q)); c.stroke(); } // leech looping on a leaf
  web(c, p, 760, 980, 50, t, 0.9);
  for (let i = 0; i < 10; i++) { const q = fmod(t * 0.07 + i / 10, 1); ant(c, 1240 + 30 * Math.sin(i), 1170 - q * 300, 2.6, -Math.PI / 2, pc(p, "#2a1810", "#03040a")); }
  fogBand(c, p, 1200, 80, (lit(p) ? 0.16 : 0.22) * (0.5 + ms), t * 0.7, 9, -400, 3600);
  drawS(SEARCHERS[4]);
  lay(1.3, 1.3); cached(c, p, "h16_sr_near", -400, -540, 5200, 2700, 0.32, (k) => srNear(k, p));
  fg(c, p, L, () => { c.translate(-px * 1.6, 0); for (let i = 0; i < 5; i++) { const x = 900 + i * 900; c.fillRect(x, -500, 44, 2700); } }, 9);
}
// tiada: close on whole culm bases (no cut, no stump)
const CL_CULMS: [number, number, number][] = [[80, 150, 1], [330, 172, 2], [575, 128, 3], [790, 160, 4], [1010, 124, 5]];
function clBack(k: C2, p: Pal) {
  const g = k.createLinearGradient(0, -200, 0, 1800); g.addColorStop(0, pc(p, "#9aa486", "#0c1628")); g.addColorStop(1, pc(p, "#c8c0a0", "#16243c")); k.fillStyle = g; k.fillRect(-200, -200, 1480, 2000);
  for (let i = 0; i < 40; i++) culm(k, p, -200 + hash(i * 2.3) * 1480, 1400, -200, 16 + 20 * hash(i), (hash(i * 4) - 0.5) * 0.05, i * 17 + 7000, pc(p, "#8a9476", "#122038"), { detail: 0.3, rim: 0.5 });
  k.fillStyle = pc(p, "#8a7a5a", "#0a0e18"); k.fillRect(-200, 1380, 1480, 600);
}
function clFront(k: C2, p: Pal) {
  const g = k.createLinearGradient(0, 1440, 0, 2100); g.addColorStop(0, pc(p, "#7a5e3c", "#090c16")); g.addColorStop(1, pc(p, "#5a4430", "#03050a")); k.fillStyle = g; k.fillRect(-200, 1440, 1480, 700);
  litter(k, p, -200, 1280, 1450, 2100, 1400, 7100, 1.9);
  for (const [x, w, s] of CL_CULMS) {
    culm(k, p, x, 1530, -400, w, (hash(s) - 0.5) * 0.02, 7200 + s * 13, BAM(p, s), { sheath: 0.45 });
    if (lit(p)) { k.save(); k.beginPath(); k.rect(x - w * 0.6, -400, w * 1.2, 1940); k.clip(); k.strokeStyle = "rgba(40,50,20,0.22)"; k.lineWidth = 1; for (let i = 0; i < 40; i++) { const xx = x - w / 2 + hash(i + s * 7) * w; k.beginPath(); k.moveTo(xx, -400); k.lineTo(xx + 4, 1530); k.stroke(); } k.restore(); } // striations
    for (let i = 0; i < 26; i++) { k.fillStyle = pc(p, "rgba(90,110,50,0.45)", "rgba(10,24,30,0.5)"); const mx = x - w * 0.45 + hash(i + s * 3) * w * 0.4, my = 1530 - Math.pow(hash(i * 3 + s), 1.6) * 300; k.beginPath(); k.arc(mx, my, 3 + 5 * hash(i * 2 + s), 0, TAU); k.fill(); } // moss creeping up the shade side
    for (let i = 0; i < 12; i++) { k.fillStyle = pc(p, "rgba(236,232,210,0.5)", "rgba(60,80,110,0.4)"); k.beginPath(); k.arc(x - w / 2 + hash(i * 1.3 + s) * w, 200 + hash(i * 2.9 + s) * 1100, 2 + 3 * hash(i), 0, TAU); k.fill(); } // lichen dots
    k.strokeStyle = INKL(p, 0.7); k.lineWidth = 2; k.beginPath(); for (let i = 0; i < 9; i++) { const xx = x - w / 2 + (i * w) / 8; k.moveTo(xx, 1520); k.quadraticCurveTo(xx + (hash(i + s) - 0.5) * 40, 1545, xx + (hash(i * 2 + s) - 0.5) * 90, 1570); } k.stroke(); // root flare
  }
  for (let i = 0; i < 8; i++) fernClump(k, p, -100 + i * 170, 1560 + 40 * hash(i), 90 + 60 * hash(i * 2), 0, 7300 + i, LEAF(p, i), 2.2);
}
function drawCulmsClose(c: C2, p: Pal, t: number, L: (d: number) => void) {
  const g0 = gust(t);
  L(0.4); cachedBlur(c, p, "h16_cl_back", -200, -200, 1480, 2000, 0.4, 4, (k) => clBack(k, p));
  // two searchers far through the gaps, still walking (small, misty)
  for (let i = 0; i < 2; i++) { const hh = 250 - i * 30, ph = (walkPhase(t) ?? 0) + i * 1.7, x = 200 + i * 420 + walkDistance(ph, hh, { stride: S_STR }) - walkDistance(walkPhase(S_TI) ?? 0, hh, { stride: S_STR }); penyelamat(c, p, x, 1390 - i * 20, hh, p.fig, { dir: 1, walk: ph, stride: S_STR, lean: 0.1, head: 0.2, idle: { t, seed: 70 + i, amount: 0.3 } }, { t, seed: 70 + i, act: "stand" }); }
  fogBand(c, p, 1250, 120, lit(p) ? 0.45 : 0.5, t, 5, -200, 1280);
  L(1); cached(c, p, "h16_cl_front", -200, -420, 1480, 2560, 0.5, (k) => clFront(k, p));
  // live: an ant trail up the middle culm, a snail, dew drops glinting, a web between two culms, mosquitoes, falling leaves, leaf sprays
  for (let i = 0; i < 16; i++) { const q = fmod(t * 0.05 + i / 16, 1), x = 330 + 30 * Math.sin(q * 9 + i * 0.3); ant(c, x, 1500 - q * 1300, 3.4, -Math.PI / 2 + 0.2 * Math.sin(q * 20), pc(p, "#2a1810", "#03040a")); }
  { const sx = 790 + 30, sy = 900 - (t - S_TI) * 6; c.fillStyle = pc(p, "#a08458", "#141626"); c.beginPath(); c.arc(sx, sy, 16, 0, TAU); c.fill(); c.strokeStyle = pc(p, "#5a4028", "#05060c"); c.lineWidth = 2; c.beginPath(); for (let a = 0; a < 9; a += 0.4) { const r = 2 + a * 1.5; c.lineTo(sx + Math.cos(a) * r, sy + Math.sin(a) * r); } c.stroke(); c.fillStyle = pc(p, "#8a7a60", "#0c0e18"); c.beginPath(); c.ellipse(sx - 4, sy + 22, 8, 14, 0.1, 0, TAU); c.fill(); }
  for (let i = 0; i < 10; i++) { const [x, w] = CL_CULMS[i % 5], dx = x - w * 0.3 + hash(i * 3.3) * w * 0.4, dy = 300 + hash(i * 1.7) * 1000, gl = Math.pow(pos(Math.sin(t * 1.3 + i * 2.1)), 6); c.fillStyle = pc(p, `rgba(255,255,250,${0.5 + 0.5 * gl})`, `rgba(170,190,230,${0.3 + 0.6 * gl})`); c.beginPath(); c.arc(dx, dy, 3 + 2 * gl, 0, TAU); c.fill(); }
  web(c, p, 690, 1180, 70, t, 0.8);
  for (let i = 0; i < 7; i++) { const a = t * (2 + 0.3 * i) + i, mx = 470 + Math.cos(a) * 60 + 20 * Math.sin(t * 0.3 + i), my = 980 + Math.sin(a * 1.3) * 40; c.fillStyle = pc(p, "#2a2018", "#020308"); c.beginPath(); c.arc(mx, my, 1.6, 0, TAU); c.fill(); c.strokeStyle = pc(p, "rgba(40,30,20,0.5)", "rgba(80,100,140,0.4)"); c.lineWidth = 0.8; c.beginPath(); c.moveTo(mx - 4, my - 2 * Math.sin(t * 60 + i)); c.lineTo(mx + 4, my + 2 * Math.sin(t * 60 + i)); c.stroke(); }
  for (let i = 0; i < 4; i++) fallLeaf(c, p, t, i + 60, 0, 1080, 0, 1500, 6, 30);
  for (let i = 0; i < 6; i++) spray(c, p, CL_CULMS[i % 5][0] + (i % 2 ? 50 : -50), 160 + i * 90, 120, i % 2 ? 0.2 : Math.PI - 0.2, 0.15 * Math.sin(t * 0.8 + i) * (0.5 + g0), 7400 + i, LEAF(p, i), 2);
  fg(c, p, L, () => { fernClump(c, p, 1100, 2000, 420, 0.05 * Math.sin(t * 0.7), 7501, p.fig, 8); }, 9);
}
// jejak: wet mud, no footprints
function mudGround(k: C2, p: Pal) {
  const g = k.createLinearGradient(0, 400, 0, 2100); g.addColorStop(0, pc(p, "#6a5a40", "#070a12")); g.addColorStop(1, pc(p, "#4a3a28", "#030409")); k.fillStyle = g; k.fillRect(-200, 300, 1480, 1900);
  const bg = k.createLinearGradient(0, -420, 0, 600); bg.addColorStop(0, pc(p, "#9aa486", "#0c1628")); bg.addColorStop(1, pc(p, "#7a8a4a", "#0a1424")); k.fillStyle = bg; k.fillRect(-200, -420, 1480, 1000);
  for (let i = 0; i < 30; i++) culm(k, p, -200 + hash(i * 2.3 + 9) * 1480, 590, -420, 10 + 10 * hash(i), (hash(i * 4) - 0.5) * 0.05, i * 17 + 8500, pc(p, "#8a9476", "#122038"), { detail: 0.3, rim: 0.5 });
  for (let i = 0; i < 12; i++) culm(k, p, -150 + i * 120 + 40 * hash(i), 600, -400, 24 + 16 * hash(i), (hash(i * 3) - 0.5) * 0.04, 8000 + i * 7, BAM(p, i), { detail: 0.6, sheath: 0.3 });
  { const eg = k.createLinearGradient(0, 540, 0, 760); eg.addColorStop(0, pc(p, "rgba(106,90,64,0)", "rgba(7,10,18,0)")); eg.addColorStop(1, pc(p, "#6a5a40", "#070a12")); k.fillStyle = eg; k.fillRect(-200, 540, 1480, 220); }
  litter(k, p, -200, 1280, 560, 760, 500, 8100, 0.9);
  for (let i = 0; i < 700; i++) { const x = -200 + hash(i * 1.91) * 1480, y = 720 + hash(i * 2.53) * 1380, r = 1.5 + 3 * (y - 720) / 1380; k.fillStyle = pc(p, i % 2 ? "rgba(40,28,16,0.35)" : "rgba(255,246,226,0.18)", i % 2 ? "rgba(0,0,0,0.35)" : "rgba(70,90,130,0.15)"); k.beginPath(); k.ellipse(x, y, r * 1.6, r * 0.6, 0, 0, TAU); k.fill(); } // wet dimples + glints
  // smooth mud with sheen bands, puddles mirroring the canopy (lighter), scattered leaves + one twig; NO prints anywhere
  for (let i = 0; i < 14; i++) { const x = -100 + hash(i * 2.2) * 1300, y = 760 + hash(i * 3.3) * 1200, rx = 160 + 140 * hash(i), ry = 10 + 14 * hash(i * 4), sg = k.createRadialGradient(x, y, 0, x, y, rx); sg.addColorStop(0, pc(p, "rgba(255,248,230,0.1)", "rgba(60,80,120,0.12)")); sg.addColorStop(1, "rgba(0,0,0,0)"); k.save(); k.translate(x, y); k.scale(1, ry / rx); k.translate(-x, -y); k.fillStyle = sg; k.fillRect(x - rx, y - rx, 2 * rx, 2 * rx); k.restore(); }
  for (const [x, y, rx, ry] of [[380, 1000, 230, 50], [780, 1300, 180, 40], [300, 1650, 260, 70]] as [number, number, number, number][]) {
    k.fillStyle = pc(p, "#a8b4b0", "#1a2a44"); k.beginPath(); k.ellipse(x, y, rx, ry, 0, 0, TAU); k.fill();
    k.save(); k.beginPath(); k.ellipse(x, y, rx, ry, 0, 0, TAU); k.clip(); const rg = k.createLinearGradient(0, y - ry, 0, y + ry); rg.addColorStop(0, pc(p, "rgba(90,104,70,0.55)", "rgba(6,12,24,0.6)")); rg.addColorStop(1, "rgba(0,0,0,0)"); k.fillStyle = rg; k.fillRect(x - rx, y - ry, 2 * rx, ry * 1.2); k.restore(); // canopy reflection (soft)
    k.strokeStyle = pc(p, "#3a2c1e", "#020308"); k.lineWidth = 3; k.beginPath(); k.ellipse(x, y, rx, ry, 0, 0, TAU); k.stroke();
  }
  for (let i = 0; i < 46; i++) { const x = -150 + hash(i * 4.1) * 1380, y = 720 + hash(i * 2.7) * 1300, L2 = 26 + 30 * hash(i) * (0.7 + (y - 700) / 1300); leafS(k, x, y, L2, hash(i * 1.9) * TAU, L2 * 0.15, LIT_(p, i)); }
  k.strokeStyle = WOOD2(p); k.lineWidth = 6; k.beginPath(); k.moveTo(620, 1560); k.lineTo(940, 1520); k.moveTo(800, 1540); k.lineTo(850, 1500); k.stroke();
  for (let i = 0; i < 6; i++) fernClump(k, p, -100 + i * 260, 600, 90, 0, 8200 + i, LEAF(p, i), 2);
}
function drawMud(c: C2, p: Pal, t: number, L: (d: number) => void) {
  const g0 = gust(t);
  L(1); cached(c, p, "h16_md_gnd", -200, -420, 1480, 2620, 0.5, (k) => mudGround(k, p));
  // drips from the leaves above: a falling streak then rings on the puddles (calm cadence)
  for (const [x, y, per, sd] of [[350, 1000, 1.6, 1], [440, 1012, 2.3, 2], [790, 1300, 1.9, 3], [260, 1660, 2.6, 4]] as [number, number, number, number][]) {
    const q = fmod(t / per + hash(sd), 1); if (q < 0.25) { const yy = lerp(-200, y, q / 0.25); c.fillStyle = pc(p, "rgba(250,250,245,0.8)", "rgba(170,190,230,0.6)"); c.beginPath(); c.ellipse(x, yy, 2.5, 7, 0, 0, TAU); c.fill(); }
    rings(c, p, x, y, t, per, sd + 0.75 * 0, 1.2);
  }
  // water strider skating, a frog at the puddle edge (throat pulse), a leech inching, mosquito wigglers' rings
  { const q = sst(0, 1, fmod((t - S_JE) * 0.25, 1)), x = lerp(300, 460, q), y = 1004 + 10 * Math.sin(q * 3); c.strokeStyle = pc(p, "#2a2018", "#020308"); c.lineWidth = 1.5; c.beginPath(); c.moveTo(x - 8, y); c.lineTo(x + 8, y); for (const s of [-1, 1]) { c.moveTo(x, y); c.lineTo(x + 18 * s, y - 6); c.moveTo(x, y); c.lineTo(x + 16 * s, y + 8); c.moveTo(x + 4, y); c.lineTo(x + 6 * s, y + 10); } c.stroke(); for (const s of [-1, 1]) { c.strokeStyle = pc(p, "rgba(250,246,236,0.4)", "rgba(140,160,200,0.3)"); c.beginPath(); c.ellipse(x + 18 * s, y - 6, 5, 1.5, 0, 0, TAU); c.stroke(); } }
  { const th = 1 + 0.18 * Math.pow(pos(Math.sin(t * 4.5)), 2); c.fillStyle = pc(p, "#5a6a34", "#04060c"); c.beginPath(); c.ellipse(940, 1290, 22, 14, -0.2, 0, TAU); c.fill(); c.beginPath(); c.ellipse(928, 1298, 11 * th, 7 * th, 0, 0, TAU); c.fill(); c.fillStyle = pc(p, "#f0e8c0", "#3a4a6a"); c.beginPath(); c.arc(930, 1281, 3, 0, TAU); c.fill(); c.strokeStyle = pc(p, "#5a6a34", "#04060c"); c.lineWidth = 4; c.beginPath(); c.moveTo(950, 1296); c.lineTo(968, 1306); c.lineTo(958, 1310); c.stroke(); }
  { const q = 0.5 + 0.5 * Math.sin(t * 1.8), lx = 160 + (t - S_JE) * 8; c.strokeStyle = pc(p, "#2a1a10", "#020308"); c.lineWidth = 5; c.beginPath(); c.moveTo(lx, 1240); c.quadraticCurveTo(lx + 8 + 8 * q, 1240 - 16 * q, lx + 22 + 6 * q, 1240 - 2 * (1 - q)); c.stroke(); }
  for (let i = 0; i < 5; i++) rings(c, p, 700 + hash(i) * 160, 1290 + hash(i * 2) * 20, t, 3 + i * 0.7, 20 + i, 0.4);
  for (let i = 0; i < 3; i++) fallLeaf(c, p, t, i + 80, 0, 1080, -100, 1400, 7, 30);
  // sheen sliding slowly over the wet mud (the canopy moving above)
  for (let i = 0; i < 4; i++) { const x = fmod(t * 14 + i * 330, 1500) - 200, y = 900 + i * 280; c.save(); c.translate(x, y); c.scale(1, 0.07); glowDot(c, 0, 0, 220, lit(p) ? 0.12 : 0.1, lit(p) ? "255,250,235" : "80,100,140"); c.restore(); }
  for (let i = 0; i < 6; i++) spray(c, p, -40 + i * 220, 360 + 60 * hash(i), 110, i % 2 ? 0.3 : Math.PI - 0.3, 0.15 * Math.sin(t * 0.9 + i) * (0.5 + g0), 8300 + i, LEAF(p, i), 2);
  fg(c, p, L, () => { for (let i = 0; i < 4; i++) leafS(c, -40, 1700 + i * 60, 300, -0.3 - i * 0.12 + 0.04 * Math.sin(t * 0.8 + i), 40, p.fig); }, 9);
}
function searchShot(): Shot {
  return {
    name: "search", a: SA, b: SB, dust: 0.45,
    draw: (c, p, _u, t, L) => { const s = sSeg(t); if (s === 0) drawSearchLine(c, p, t, L); else if (s === 1) drawCulmsClose(c, p, t, L); else drawMud(c, p, t, L); },
    lights: (_u, t) => {
      const s = sSeg(t);
      if (s === 0) { const px = sPan(t); return [spot(900, 200, 1500, 0.4, NOON), spot(540, 1650, 1000, 0.2, NOON), spot(fmod(700 - px, 1800) - 200, 1450, 360, 0.25, NOON), ...sunShafts(px).map(([x, y, w]) => ({ k: "cone" as const, ox: x + 260, oy: -200, tx: x, ty: y, w, r: w * 1.3, i: 0.45, col: NOON, beam: 0.9 }))]; }
      if (s === 1) return [spot(800, 200, 1400, 0.38, NOON), spot(500, 1680, 800, 0.22, NOON), spot(330 + 60 * Math.sin(t * 0.4), 900, 260, 0.35, NOON), spot(800 + 50 * Math.sin(t * 0.3 + 1), 1250, 220, 0.3, NOON), { k: "cone", ox: 900, oy: -200, tx: 600, ty: 1450, w: 140, r: 180, i: 0.35, col: NOON, beam: 0.8 }];
      return [spot(700, 300, 1500, 0.4, NOON), spot(380, 1000, 400, 0.35, NOON), spot(500 + 80 * Math.sin(t * 0.35), 1400, 340, 0.25, NOON)];
    },
    amb: (_u, t) => [0.42, 0.38, 0.36][sSeg(t)],
    cam: (_u, t) => {
      const s = sSeg(t);
      if (s === 0) return { z: move(t, SA, S_TI, 1.05, 1.08), cx: 560, cy: move(t, SA, S_TI, 960, 940), rot: 0 };
      if (s === 1) return { z: move(t, S_TI, S_JE, 1.06, 1.1), cx: move(t, S_TI, S_JE, 500, 590), cy: move(t, S_TI, S_JE, 1000, 960), rot: 0 };
      return { z: move(t, S_JE, SB + 0.4, 1.06, 1.12), cx: 540, cy: move(t, S_JE, SB + 0.4, 980, 1020), rot: 0 };
    },
  };
}

function introShot(): Shot {
  const seg = (t: number) => (t < I_LE ? 0 : t < I_RA ? 1 : 2);
  return {
    name: "intro", a: IA, b: IB, dust: 0.35,
    draw: (c, p, _u, t, L) => { const s = seg(t); if (s === 0) drawEdge(c, p, t, L); else if (s === 1) drawLemang(c, p, t, L); else drawRaya(c, p, t, L); },
    lights: (_u, t) => {
      const s = seg(t);
      if (s === 0) { const py = iPanY(t); return [spot(1000, 300 + py * 0.5, 1600, 0.6, NOON), spot(600, 1100 + py * 0.5, 900, 0.3, NOON), spot(GROVE_X - iPanX(t) + 500, 400 + py, 700, 0.12 + 0.2 * sst(BULUH - 0.4, I_LE, t), NOON)]; }
      if (s === 1) { const fi = flick(t * 0.8); return [spot(900, 400, 1400, 0.42, DUSK), spot(565, 1150, 620, 0.62 * fi, FIRE), spot(565, 900, 400, 0.25 * fi, FIRE)]; }
      return rumahLights(t, false, RAYA_LIT0(t));
    },
    amb: (_u, t) => [0.45, 0.3, 0.26][seg(t)],
    cam: (_u, t) => {
      const s = seg(t);
      if (s === 0) return { z: move(t, IA, I_LE, 1.05, 1.08), cx: 540, cy: 960, rot: 0 };
      if (s === 1) return { z: move(t, I_LE, I_RA, 1.06, 1.12), cx: move(t, I_LE, I_RA, 560, 540), cy: move(t, I_LE, I_RA, 1000, 980), rot: 0 };
      return { z: move(t, I_RA, IB + 0.5, 1.05, 1.08), cx: move(t, I_RA, IB + 0.5, 520, 500), cy: 980, rot: 0 };
    },
  };
}

/** hard cuts between shots: the sub-frames of the frame that straddles a boundary are all drawn by the earlier shot, so the motion blur
 *  never double-exposes two setups (hook -> intro, missing -> search). Dissolve boundaries are left alone. */
function chain(shots: Shot[], hard: string[]): Shot[] {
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
void D_BULUH; void W; void H;
export type { RGB };
export const SHOTS_A: Shot[] = chain([hookShot(), introShot(), missingShot(), searchShot()], ["intro", "search"]);
