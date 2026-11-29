// Horror11 "Kakak" shots B: search, found, rock, asked, kakak, question, end (true story, documentary; calm, smooth, synced).
// Two passes (dark navy / lit woodcut paper) x light map. Static scenery is painted ONCE per pass (and per resolution) into module-level
// offscreen canvases (2 most recent shot groups kept); only living details are drawn per frame. Deterministic: hash() seeds only.
// Times only via CUE / SHOT_RANGE / walkPhase / breathPhase / heartPulse / cricketsOn / mist. People from ./cast (sizes via sizeFor).
// MINORS: the girls are small, side/behind, calm; heads mostly under a sarong / towel. The "kakak" is NEVER drawn (no figure, no
// shadow, no creature): the eerie device is ABSENCE (a raised hand holding nothing, two pairs of small footprints only, an empty gap).
import { C2, Pal } from "../horror1/paint";
import {
  Shot, Light, RGB, SHOT_RANGE, CUE, W, H, TORCH, DUSK, DAWN, BEACON, HEADLAMP, WARM, MOON,
  move, settle, walkPhase, breathPhase, heartPulse, cricketsOn, breeze, flick, mist, win,
} from "./types";
import { lit, fogBand, hash, clamp, lerp, cuts } from "./kit";
import { kanak, kanakPair, selipar, mak, kawan, penduduk, penyelamat, sizeFor, walkDistance, footPlant, strideLength, SidePose, Joints } from "./cast";
import * as SA from "./scenesA";

const TAU = Math.PI * 2;
type P2 = [number, number];
type LayerFn = (d: number) => void;
const K = (p: Pal, l: string, d: string) => (lit(p) ? l : d);
const ink = (p: Pal) => (lit(p) ? p.ink : "#04070d");
const hs = (i: number, s = 0) => hash(i * 12.9898 + s * 78.233);
const PAD = 160;
const ADULT = sizeFor("adult", "wide"), CHILD = sizeFor("child", "wide");
const POLICE: RGB = [120, 160, 255], LAMP: RGB = [255, 200, 140];

// ================================================================= caches (per key + pass + resolution; 2 most recent groups kept)
const CV = new Map<string, HTMLCanvasElement>();
const GROUPS: string[] = [];
function touchGroup(gk: string) {
  const i = GROUPS.indexOf(gk); if (i === 0) return; if (i > 0) GROUPS.splice(i, 1); GROUPS.unshift(gk);
  while (GROUPS.length > 2) { const old = GROUPS.pop()!; for (const k of [...CV.keys()]) if (k.startsWith(old + ":")) CV.delete(k); }
}
function layer(c: C2, p: Pal, key: string, x: number, y: number, w: number, h: number, res: number, paint: (g: C2) => void, alpha = 1) {
  if (alpha <= 0.003) return;
  touchGroup(key.split(":")[0]);
  const k = key + ":" + p.mode + ":" + res; let cv = CV.get(k);
  if (!cv) {
    cv = document.createElement("canvas"); cv.width = Math.ceil(w * res); cv.height = Math.ceil(h * res);
    const g = cv.getContext("2d")!; g.scale(res, res); g.translate(-x, -y); g.lineCap = "round"; g.lineJoin = "round"; paint(g); CV.set(k, cv);
  }
  const a0 = c.globalAlpha; c.globalAlpha = a0 * alpha; c.drawImage(cv, x, y, w, h); c.globalAlpha = a0;
}
const full = (c: C2, p: Pal, key: string, paint: (g: C2) => void, res = 1, alpha = 1) => layer(c, p, key, -PAD, -PAD, W + 2 * PAD, H + 2 * PAD, res, paint, alpha);
function glow(c: C2, p: Pal, x: number, y: number, r: number, rgb: string, a: number) {
  if (lit(p) || a <= 0.003) return;
  const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${rgb},${clamp(a)})`); g.addColorStop(1, `rgba(${rgb},0)`);
  c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r);
}
function fogSheet(c: C2, p: Pal, y0: number, y1: number, a: number, litCol = "214,206,188", darkCol = "64,80,108") {
  const col = lit(p) ? litCol : darkCol;
  const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, `rgba(${col},0)`); g.addColorStop(0.5, `rgba(${col},${clamp(a)})`); g.addColorStop(1, `rgba(${col},0)`);
  c.fillStyle = g; c.fillRect(-PAD - 300, y0, W + 2 * PAD + 600, y1 - y0);
}
const DF = (p: Pal, k: number) => lit(p) ? ["#1c160e", "#3a3324", "#5e5644", "#837c68", "#a9a28c"][k] : ["#03050a", "#060a13", "#0a101d", "#0e1628", "#131d33"][k];
const LEAF = (p: Pal, k = 0) => K(p, ["#3e4628", "#4e5832", "#2e361e", "#5a6038"][k % 4], ["#050a13", "#07101c", "#040810", "#091222"][k % 4]);
const shadowAt = (c: C2, p: Pal, x: number, y: number, w: number, h = w * 0.14) => { c.fillStyle = K(p, "rgba(40,24,12,0.32)", "rgba(0,0,0,0.45)"); c.beginPath(); c.ellipse(x, y + 1, w, h, 0, 0, TAU); c.fill(); };
const cone = (o: P2, aim: P2, w: number, i: number, col: RGB = TORCH, beam = 0.7): Light => ({ k: "cone", ox: o[0], oy: o[1], tx: aim[0], ty: aim[1], w, r: w * 1.3, i, col, beam });
const spot = (x: number, y: number, r: number, i: number, col: RGB): Light => ({ k: "spot", x, y, r, i, col });
function torchPose(x: number, y: number, h: number, d: 1 | -1, aim: P2, extra: SidePose = {}): SidePose {
  const sh: P2 = [x + d * 0.01 * h, y - 0.8 * h], dx = aim[0] - sh[0], dy = aim[1] - sh[1], L = Math.hypot(dx, dy) || 1;
  return { dir: d, torch: "F", torchOn: 1, gripF: "torch", reachF: [sh[0] + (dx / L) * 0.24 * h, sh[1] + (dy / L) * 0.24 * h + 0.03 * h], ...extra };
}
const torchLens = (x: number, y: number, h: number, d: 1 | -1, aim: P2): P2 => {
  const sh: P2 = [x + d * 0.01 * h, y - 0.8 * h], dx = aim[0] - sh[0], dy = aim[1] - sh[1], L = Math.hypot(dx, dy) || 1;
  return [sh[0] + (dx / L) * 0.32 * h, sh[1] + (dy / L) * 0.32 * h + 0.03 * h];
};

// ================================================================= plants + ground kit
function tuft(c: C2, x: number, y: number, h: number, n: number, sway: number, col: string, seed = 0, lw = 2) {
  c.strokeStyle = col; c.lineCap = "round";
  for (let i = 0; i < n; i++) {
    const hh = h * (0.55 + 0.45 * hs(i, seed)), sp = (hs(i, seed + 1) - 0.5) * 1.1, bx = x + (i - n / 2) * 1.8;
    c.lineWidth = lw * (0.7 + 0.5 * hs(i, seed + 2)); c.beginPath(); c.moveTo(bx, y);
    c.quadraticCurveTo(bx + sp * hh * 0.3, y - hh * 0.6, bx + sp * hh * 0.7 + sway * hh, y - hh); c.stroke();
  }
}
function frond(c: C2, x: number, y: number, len: number, ang: number, droop: number, seed: number, col: string, o: { lw?: number; lf?: number } = {}) {
  const dx = Math.cos(ang), dy = Math.sin(ang);
  const x1 = x + dx * len * 0.55, y1 = y + dy * len * 0.55 - len * 0.12 * (1 - droop), x2 = x + dx * len, y2 = y + dy * len + droop * len * 0.55;
  const lw = o.lw ?? Math.max(1.2, len * 0.012), LF = o.lf ?? 0.2, n = Math.max(8, Math.round(len / 13));
  c.strokeStyle = col; c.lineCap = "round"; c.lineWidth = lw;
  c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x1, y1, x2, y2); c.stroke();
  c.lineWidth = Math.max(0.7, lw * 0.55); c.beginPath();
  for (let i = 2; i < n; i++) {
    const q = i / n, a = 1 - q, px = a * a * x + 2 * a * q * x1 + q * q * x2, py = a * a * y + 2 * a * q * y1 + q * q * y2;
    const tx = 2 * a * (x1 - x) + 2 * q * (x2 - x1), ty = 2 * a * (y1 - y) + 2 * q * (y2 - y1), tl = Math.hypot(tx, ty) || 1, ux = tx / tl, uy = ty / tl;
    const Lf = len * LF * Math.pow(Math.sin(Math.PI * (0.12 + 0.85 * q)), 0.7) * (0.8 + 0.4 * hs(i, seed));
    for (const sd of [-1, 1]) {
      const la = 0.95 * sd, cx = ux * Math.cos(la) - uy * Math.sin(la), cy = ux * Math.sin(la) + uy * Math.cos(la);
      c.moveTo(px, py); c.quadraticCurveTo(px + cx * Lf * 0.6, py + cy * Lf * 0.6, px + cx * Lf, py + cy * Lf + Lf * 0.35);
    }
  }
  c.stroke();
}
function fern(c: C2, x: number, y: number, s: number, sway: number, seed: number, col: string) {
  for (let k = 0; k < 6; k++) { const a = -Math.PI / 2 + (k / 5 - 0.5) * 2.3 + sway * 0.12 * Math.sin(seed + k); frond(c, x, y, s * (0.6 + 0.4 * hs(k, seed)), a, 0.5, seed * 7 + k, col, { lf: 0.24, lw: Math.max(0.8, s * 0.02) }); }
}
function litter(g: C2, p: Pal, x0: number, x1: number, y0: number, y1: number, n: number, s0: number, s1: number, seed: number) {
  for (let i = 0; i < n; i++) {
    const q = hs(i, seed + 1), x = x0 + hs(i, seed) * (x1 - x0), y = y0 + q * (y1 - y0), s = lerp(s0, s1, q), a = hs(i, seed + 2) * TAU;
    g.strokeStyle = K(p, hs(i, seed + 3) > 0.5 ? "#6a5a3c" : "#3e3322", hs(i, seed + 3) > 0.6 ? "#121a2a" : "#0a101d"); g.lineWidth = Math.max(0.8, 1.6 * s);
    g.beginPath(); g.moveTo(x - Math.cos(a) * 7 * s, y - Math.sin(a) * 2.5 * s); g.quadraticCurveTo(x, y - 2 * s, x + Math.cos(a) * 7 * s, y + Math.sin(a) * 2.5 * s); g.stroke();
  }
}
function broadLeaves(g: C2, p: Pal, x0: number, x1: number, y0: number, y1: number, n: number, s0: number, s1: number, seed: number) {
  for (let i = 0; i < n; i++) {
    const q = hs(i, seed + 1), x = x0 + hs(i, seed) * (x1 - x0), y = y0 + q * (y1 - y0), s = lerp(s0, s1, q), a = hs(i, seed + 2) * TAU;
    g.save(); g.translate(x, y); g.rotate(a); g.scale(1, 0.45);
    g.fillStyle = K(p, ["#8a7448", "#6e5a38", "#a08a5a", "#5a4a30"][Math.floor(hs(i, seed + 3) * 4)], hs(i, seed + 3) > 0.5 ? "#0d1424" : "#090e1a");
    g.beginPath(); g.moveTo(-10 * s, 0); g.quadraticCurveTo(0, -6 * s, 10 * s, 0); g.quadraticCurveTo(0, 6 * s, -10 * s, 0); g.fill();
    g.restore();
  }
}
function stone(g: C2, p: Pal, x: number, y: number, s: number, seed: number) {
  g.fillStyle = K(p, "#8e8676", "#111827"); g.beginPath(); g.moveTo(x - s, y);
  for (let k = 0; k <= 6; k++) { const a = Math.PI + (k / 6) * Math.PI; g.lineTo(x + Math.cos(a) * s * (0.85 + 0.3 * hs(k, seed)), y + Math.sin(a) * s * 0.6 * (0.8 + 0.4 * hs(k, seed + 1))); }
  g.closePath(); g.fill(); g.strokeStyle = ink(p); g.lineWidth = 1.2; g.stroke();
  if (lit(p)) { g.strokeStyle = "rgba(250,244,226,0.5)"; g.beginPath(); g.moveTo(x - s * 0.6, y - s * 0.35); g.lineTo(x, y - s * 0.55); g.stroke(); }
}
function canopyBand(g: C2, y: number, h: number, seed: number, col: string, x0 = -PAD, x1 = W + PAD) {
  g.fillStyle = col; g.beginPath(); g.moveTo(x0, y + 4);
  for (let x = x0; x <= x1; x += 16) { const n = hs(Math.floor(x / 16), seed), m = hs(Math.floor(x / 80), seed + 3); g.lineTo(x, y - h * (0.35 + 0.4 * m + 0.25 * n)); }
  g.lineTo(x1, y + 4); g.closePath(); g.fill();
}
/** rubber tree: slim leaning trunk with tapping scars + a cup, small crown */
function rubberTree(g: C2, p: Pal, x: number, yb: number, h: number, seed: number, col: string) {
  const lean = (hs(seed, 1) - 0.5) * 0.12, tx = x + lean * h;
  g.strokeStyle = col; g.lineWidth = Math.max(3, h * 0.03); g.beginPath(); g.moveTo(x, yb); g.quadraticCurveTo(x + lean * h * 0.3, yb - h * 0.5, tx, yb - h); g.stroke();
  if (lit(p)) { g.strokeStyle = "rgba(240,232,210,0.45)"; g.lineWidth = 1.2; for (let k = 0; k < 4; k++) { const yy = yb - h * 0.12 - k * h * 0.025; g.beginPath(); g.moveTo(x - h * 0.014, yy); g.lineTo(x + h * 0.014, yy + h * 0.015); g.stroke(); } }
  g.fillStyle = K(p, "#8a8070", "#121a2c"); g.fillRect(x + h * 0.012, yb - h * 0.09, h * 0.018, h * 0.016);
  g.fillStyle = col; for (let k = 0; k < 7; k++) { const a = -Math.PI / 2 + (k / 6 - 0.5) * 2.2; g.beginPath(); g.ellipse(tx + Math.cos(a) * h * 0.12, yb - h + Math.sin(a) * h * 0.08, h * 0.1, h * 0.05, a, 0, TAU); g.fill(); }
}
function coconut(g: C2, p: Pal, x: number, yb: number, h: number, lean: number, seed: number, col: string, sway = 0) {
  const tx = x + lean * h, ty = yb - h;
  g.strokeStyle = col; g.lineWidth = Math.max(3, h * 0.028); g.beginPath(); g.moveTo(x, yb); g.quadraticCurveTo(x + lean * h * 0.15, yb - h * 0.55, tx, ty); g.stroke();
  if (lit(p)) { g.strokeStyle = "rgba(240,232,210,0.35)"; g.lineWidth = 1; for (let k = 1; k < 14; k++) { const f = k / 14, xx = lerp(x, tx, f * f), yy = yb - h * f; g.beginPath(); g.moveTo(xx - h * 0.012, yy); g.lineTo(xx + h * 0.012, yy - 2); g.stroke(); } }
  for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + (k / 9 - 0.5) * 3.6 + 0.06 * sway * Math.sin(seed + k * 1.3); frond(g, tx, ty, h * (0.36 + 0.08 * hs(k, seed)), a, 0.8, seed * 13 + k, col, { lf: 0.16, lw: Math.max(1, h * 0.008) }); }
  g.fillStyle = col; for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(tx + (k - 1.5) * h * 0.016, ty + h * 0.02 + (k % 2) * h * 0.01, h * 0.013, 0, TAU); g.fill(); }
}
function banana(g: C2, p: Pal, x: number, yb: number, h: number, seed: number, col: string) {
  g.strokeStyle = col; g.lineWidth = Math.max(3, h * 0.05); g.beginPath(); g.moveTo(x, yb); g.lineTo(x + h * 0.02, yb - h * 0.6); g.stroke();
  for (let k = 0; k < 6; k++) {
    const a = -Math.PI / 2 + (k / 5 - 0.5) * 2.8, L = h * (0.4 + 0.15 * hs(k, seed)), bx = x + h * 0.02, by = yb - h * 0.6;
    const ex = bx + Math.cos(a) * L, ey = by + Math.sin(a) * L * 0.7 + L * 0.25;
    g.fillStyle = col; g.beginPath(); g.moveTo(bx, by); g.quadraticCurveTo((bx + ex) / 2 - Math.sin(a) * L * 0.18, (by + ey) / 2 - L * 0.12, ex, ey); g.quadraticCurveTo((bx + ex) / 2 + Math.sin(a) * L * 0.08, (by + ey) / 2 + L * 0.06, bx, by); g.fill();
    if (lit(p)) { g.strokeStyle = "rgba(240,232,206,0.3)"; g.lineWidth = 1; for (let j = 1; j < 6; j++) { const f = j / 6, px = lerp(bx, ex, f), py = lerp(by, ey, f) - L * 0.08 * Math.sin(Math.PI * f); g.beginPath(); g.moveTo(px, py); g.lineTo(px - Math.sin(a) * L * 0.08, py - L * 0.07); g.stroke(); } }
  }
}
function stars(g: C2, p: Pal, n: number, y1: number, seed: number) {
  for (let i = 0; i < n; i++) { const s = hs(i, seed + 2) > 0.9 ? 2.4 : 1.4; g.fillStyle = K(p, "rgba(255,252,240,0.55)", "rgba(200,212,240,0.8)"); g.fillRect(hs(i, seed) * (W + 2 * PAD) - PAD, hs(i, seed + 1) * (y1 + PAD) - PAD, s, s); }
}
/** Gunung Santubong silhouette (double peak, steep sides) */
function santubong(g: C2, x: number, yb: number, w: number, h: number, col: string, seed: number) {
  g.fillStyle = col; g.beginPath(); g.moveTo(x - w * 0.7, yb);
  const pts: P2[] = [[-0.6, 0.15], [-0.4, 0.35], [-0.22, 0.62], [-0.1, 0.9], [-0.03, 1], [0.04, 0.93], [0.1, 0.97], [0.2, 0.7], [0.35, 0.46], [0.55, 0.26], [0.75, 0.1]];
  for (const [fx, fy] of pts) g.lineTo(x + fx * w + (hs(fx * 100, seed) - 0.5) * w * 0.02, yb - fy * h);
  g.lineTo(x + w * 0.9, yb); g.closePath(); g.fill();
}

// ================================================================= kampung kit
/** wooden stilt house: posts, plank walls, louvre window, zinc roof with corrugation + rust, verandah railing, stairs */
function stilt(g: C2, p: Pal, x: number, yb: number, w: number, h: number, seed: number, o: { win?: number; dir?: 1 | -1 } = {}) {
  const wood = K(p, ["#7a6040", "#6a5236", "#86704c"][seed % 3], ["#0b111e", "#0a0f1b", "#0d1422"][seed % 3]), zinc = K(p, "#8e8c82", "#141c2c");
  const fl = yb - h * 0.28, wt = yb - h * 0.72, d = o.dir ?? 1;
  g.strokeStyle = K(p, "#4a3a26", "#05080f"); g.lineWidth = Math.max(2, w * 0.02);
  for (let k = 0; k < 6; k++) { const px = x - w / 2 + (k / 5) * w; g.beginPath(); g.moveTo(px, yb); g.lineTo(px, fl); g.stroke(); }
  g.lineWidth = Math.max(1, w * 0.008); g.beginPath(); g.moveTo(x - w / 2, yb - h * 0.04); g.lineTo(x - w * 0.1, fl); g.moveTo(x + w / 2, yb - h * 0.04); g.lineTo(x + w * 0.1, fl); g.stroke();
  g.fillStyle = wood; g.fillRect(x - w / 2, wt, w, fl - wt);
  g.fillStyle = K(p, "#5a4630", "#070b15"); g.fillRect(x - w / 2 - 4, fl - 3, w + 8, Math.max(4, h * 0.03));
  if (lit(p)) { g.strokeStyle = "rgba(40,28,14,0.45)"; g.lineWidth = 1; for (let px = x - w / 2 + 8; px < x + w / 2; px += Math.max(6, w * 0.035)) { g.beginPath(); g.moveTo(px, wt); g.lineTo(px, fl); g.stroke(); } }
  // louvre windows
  const nw = Math.max(1, Math.round(w / 140));
  for (let k = 0; k < nw; k++) {
    const wx = x - w / 2 + (k + 0.5) * (w / nw) - w * 0.08, wy = wt + (fl - wt) * 0.2, ww = w * 0.16, wh = (fl - wt) * 0.5;
    g.fillStyle = (o.win ?? 0) > 0 ? K(p, "#d8b880", "#2a2414") : K(p, "#2e2418", "#04070d"); g.fillRect(wx, wy, ww, wh);
    g.strokeStyle = K(p, "#5a4630", "#0d1424"); g.lineWidth = Math.max(1, wh * 0.06); for (let j = 1; j < 6; j++) { g.beginPath(); g.moveTo(wx, wy + (j / 6) * wh); g.lineTo(wx + ww, wy + (j / 6) * wh); g.stroke(); }
    g.strokeStyle = ink(p); g.lineWidth = 1.2; g.strokeRect(wx, wy, ww, wh);
  }
  // roof: gable trapezoid + zinc lines + rust
  g.fillStyle = zinc; g.beginPath(); g.moveTo(x - w / 2 - w * 0.08, wt + 4); g.lineTo(x - w * 0.18, yb - h); g.lineTo(x + w * 0.18, yb - h); g.lineTo(x + w / 2 + w * 0.08, wt + 4); g.closePath(); g.fill();
  g.strokeStyle = ink(p); g.lineWidth = 1.4; g.stroke();
  g.save(); g.clip();
  if (lit(p)) { g.strokeStyle = "rgba(40,36,30,0.35)"; g.lineWidth = 1; for (let k = 0; k < 40; k++) { const f = k / 40, bx = lerp(x - w / 2 - w * 0.08, x + w / 2 + w * 0.08, f), tx = lerp(x - w * 0.18, x + w * 0.18, f); g.beginPath(); g.moveTo(bx, wt + 4); g.lineTo(tx, yb - h); g.stroke(); } }
  g.fillStyle = K(p, "rgba(140,80,40,0.45)", "rgba(30,18,14,0.5)"); for (let k = 0; k < 6; k++) { const rx = x - w * 0.4 + hs(k, seed + 3) * w * 0.8; g.fillRect(rx, yb - h + (wt - yb + h) * hs(k, seed + 4) * 0.5, w * 0.02, (wt - yb + h) * 0.5); }
  g.restore();
  // verandah railing + stairs
  const vx = d > 0 ? x + w / 2 : x - w / 2;
  g.strokeStyle = K(p, "#5a4630", "#070b15"); g.lineWidth = Math.max(1.2, w * 0.008);
  g.beginPath(); g.moveTo(vx, fl - h * 0.12); g.lineTo(vx + d * w * 0.22, fl - h * 0.12); for (let k = 0; k <= 6; k++) { const rx = vx + d * k * w * 0.036; g.moveTo(rx, fl); g.lineTo(rx, fl - h * 0.12); } g.stroke();
  g.fillStyle = K(p, "#5a4630", "#070b15"); g.fillRect(Math.min(vx, vx + d * w * 0.22), fl - 3, w * 0.22, 5);
  g.beginPath(); g.moveTo(vx + d * w * 0.22, fl); g.lineTo(vx + d * w * 0.34, yb); g.stroke();
  for (let k = 1; k < 5; k++) { const f = k / 5; g.beginPath(); g.moveTo(vx + d * w * (0.2 + 0.12 * f), lerp(fl, yb, f)); g.lineTo(vx + d * w * (0.26 + 0.12 * f), lerp(fl, yb, f)); g.stroke(); }
  // potted bunga kertas on the verandah
  g.fillStyle = K(p, "#8a5a3a", "#0d1424"); g.fillRect(vx + d * w * 0.05 - 6, fl - 14, 12, 12);
  g.fillStyle = K(p, "#a86a78", "#141428"); for (let k = 0; k < 6; k++) { g.beginPath(); g.arc(vx + d * w * 0.05 + (hs(k, seed + 7) - 0.5) * 22, fl - 22 - hs(k, seed + 8) * 14, 4, 0, TAU); g.fill(); }
}
function motorbike(g: C2, p: Pal, x: number, y: number, s: number) {
  g.strokeStyle = ink(p); g.lineWidth = 3 * s; g.fillStyle = K(p, "#3a3a3e", "#060a14");
  for (const wx of [-30, 32]) { g.beginPath(); g.arc(x + wx * s, y - 12 * s, 12 * s, 0, TAU); g.stroke(); }
  g.beginPath(); g.moveTo(x - 30 * s, y - 12 * s); g.lineTo(x - 8 * s, y - 30 * s); g.lineTo(x + 20 * s, y - 30 * s); g.lineTo(x + 32 * s, y - 12 * s); g.stroke();
  g.beginPath(); g.ellipse(x - 2 * s, y - 34 * s, 18 * s, 5 * s, 0, 0, TAU); g.fill(); g.beginPath(); g.moveTo(x + 22 * s, y - 30 * s); g.lineTo(x + 26 * s, y - 50 * s); g.lineTo(x + 34 * s, y - 52 * s); g.stroke();
  g.fillStyle = K(p, "#8a8a7a", "#141c2c"); g.fillRect(x - 40 * s, y - 40 * s, 16 * s, 10 * s);
}
function chicken(c: C2, p: Pal, x: number, y: number, s: number, t: number, seed: number) {
  const peck = Math.pow(Math.max(0, Math.sin(t * 1.6 + seed)), 10);
  c.fillStyle = K(p, ["#8a5a30", "#d8ccb0", "#4a3020"][seed % 3], "#0a101e");
  c.beginPath(); c.ellipse(x, y - 9 * s, 10 * s, 7 * s, 0, 0, TAU); c.fill(); c.beginPath(); c.moveTo(x - 8 * s, y - 12 * s); c.lineTo(x - 15 * s, y - 20 * s); c.lineTo(x - 11 * s, y - 8 * s); c.fill();
  const hx = x + 9 * s, hy = y - 14 * s + peck * 10 * s; c.beginPath(); c.arc(hx, hy, 4 * s, 0, TAU); c.fill();
  c.fillStyle = K(p, "#a84a30", "#141024"); c.fillRect(hx - 1, hy - 7 * s, 3 * s, 3 * s);
  c.strokeStyle = ink(p); c.lineWidth = 1.2; c.beginPath(); c.moveTo(x - 2 * s, y - 3 * s); c.lineTo(x - 2 * s, y); c.moveTo(x + 3 * s, y - 3 * s); c.lineTo(x + 3 * s, y); c.stroke();
}
function bird(c: C2, p: Pal, x: number, y: number, s: number, flap: number, col?: string) {
  const f = Math.sin(flap); c.strokeStyle = col ?? ink(p); c.lineWidth = Math.max(1.2, s * 0.14); c.lineCap = "round";
  c.beginPath(); c.moveTo(x - s, y - s * 0.5 * f); c.quadraticCurveTo(x - s * 0.45, y - s * 0.35 - s * 0.2 * f, x, y); c.quadraticCurveTo(x + s * 0.45, y - s * 0.35 - s * 0.2 * f, x + s, y - s * 0.5 * f); c.stroke();
}
function firefly(c: C2, p: Pal, x: number, y: number, t: number, seed: number, a = 1) {
  const pulse = Math.pow(0.5 + 0.5 * Math.sin(t * (1.2 + 0.7 * hs(seed, 1)) + seed * 5), 3) * a;
  if (pulse < 0.02) return;
  if (lit(p)) { c.fillStyle = `rgba(255,250,210,${0.6 * pulse})`; c.beginPath(); c.arc(x, y, 2.2, 0, TAU); c.fill(); return; }
  const g = c.createRadialGradient(x, y, 0, x, y, 13); g.addColorStop(0, `rgba(215,255,160,${0.9 * pulse})`); g.addColorStop(1, "rgba(215,255,160,0)"); c.fillStyle = g; c.fillRect(x - 13, y - 13, 26, 26);
}
function rain(c: C2, p: Pal, t: number, n: number, x0: number, x1: number, y0: number, y1: number, a: number, len = 46, slant = 0.18) {
  c.strokeStyle = K(p, `rgba(250,248,240,${a})`, `rgba(150,170,210,${a * 0.8})`); c.lineWidth = 1.3; c.beginPath();
  for (let i = 0; i < n; i++) {
    const sp = 1300 + 500 * hs(i, 3), ph = hs(i, 5), yy = y0 + (((t * sp) / (y1 - y0) + ph) % 1) * (y1 - y0), xx = x0 + hs(i, 7) * (x1 - x0) + (yy - y0) * slant, l = len * (0.6 + 0.6 * hs(i, 9));
    c.moveTo(xx, yy); c.lineTo(xx - l * slant, yy - l);
  }
  c.stroke();
}
function splashes(c: C2, p: Pal, t: number, n: number, x0: number, x1: number, y: number, dy: number, seed: number) {
  c.strokeStyle = K(p, "rgba(250,248,240,0.55)", "rgba(150,170,210,0.45)"); c.lineWidth = 1;
  for (let i = 0; i < n; i++) { const per = 0.5 + 0.6 * hs(i, seed), q = ((t + hs(i, seed + 1) * per) % per) / per, x = x0 + hs(i, seed + 2) * (x1 - x0), yy = y + hs(i, seed + 3) * dy; if (q < 0.5) { const f = q / 0.5; c.beginPath(); c.ellipse(x, yy, 2 + f * 12, 0.6 + f * 2.5, 0, 0, TAU); c.globalAlpha = 1 - f; c.stroke(); c.globalAlpha = 1; } }
}
function drip(c: C2, p: Pal, x: number, y: number, fall: number, t: number, per: number, seed: number) {
  const q = ((t + seed * 0.77) % per) / per, gy = y + 3 + 2 * Math.min(1, q * 3);
  c.fillStyle = K(p, "rgba(250,248,240,0.75)", "rgba(150,170,210,0.6)");
  if (q < 0.7) { c.beginPath(); c.ellipse(x, gy, 2.2, 2.2 + 2 * q, 0, 0, TAU); c.fill(); }
  else { const f = (q - 0.7) / 0.3; c.beginPath(); c.ellipse(x, y + 6 + f * f * fall, 1.6, 4, 0, 0, TAU); c.fill(); }
}
function rings(c: C2, p: Pal, x: number, y: number, t: number, per: number, seed: number, s = 1) {
  const q = ((t + seed * 1.3) % per) / per; c.strokeStyle = K(p, `rgba(250,246,232,${0.6 * (1 - q)})`, `rgba(140,160,200,${0.45 * (1 - q)})`); c.lineWidth = 1;
  c.beginPath(); c.ellipse(x, y, (3 + q * 26) * s, (1 + q * 5) * s, 0, 0, TAU); c.stroke();
}
function frog(c: C2, p: Pal, x: number, y: number, s: number, t: number, seed: number, call: number) {
  const th = call * (0.5 + 0.5 * Math.sin(t * 5 + seed));
  c.fillStyle = K(p, "#4f4c2c", "#0a111f"); c.beginPath(); c.ellipse(x, y, 16 * s, 10 * s, -0.2, 0, TAU); c.fill();
  c.beginPath(); c.ellipse(x + 12 * s, y - 5 * s, 8 * s, 6 * s, 0, 0, TAU); c.fill();
  c.fillStyle = K(p, "#d9cfa8", "#28344e"); c.beginPath(); c.ellipse(x + 13 * s, y + 1 * s, (3 + 3 * th) * s, (2 + 2.5 * th) * s, 0, 0, TAU); c.fill();
}
function leafSpray(c: C2, x: number, y: number, s: number, ang: number, sway: number, seed: number, col: string) {
  c.fillStyle = col; c.strokeStyle = col; c.lineWidth = Math.max(1, 1.5 * s);
  const tx = x + Math.cos(ang) * 60 * s, ty = y + Math.sin(ang) * 60 * s; c.beginPath(); c.moveTo(x, y); c.lineTo(tx, ty); c.stroke();
  for (let k = 0; k < 6; k++) { const f = 0.2 + k * 0.14, bx = lerp(x, tx, f), by = lerp(y, ty, f), a = ang + (k % 2 ? 1 : -1) * 0.8 + sway * 0.15 + (hs(k, seed) - 0.5) * 0.4, L = (34 + 18 * hs(k, seed + 1)) * s; c.beginPath(); c.ellipse(bx + Math.cos(a) * L * 0.5, by + Math.sin(a) * L * 0.5, L * 0.5, L * 0.18, a, 0, TAU); c.fill(); }
}
function web(c: C2, p: Pal, x: number, y: number, r: number, t: number, glint: number) {
  if (!lit(p) && glint < 0.3) return;
  c.strokeStyle = K(p, `rgba(250,246,232,${0.55 * glint})`, `rgba(150,170,205,${0.25 * glint})`); c.lineWidth = 0.9;
  const sw = 0.02 * Math.sin(t * 0.9);
  c.beginPath(); for (let k = 0; k < 9; k++) { const a = (k / 9) * TAU + sw; c.moveTo(x, y); c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); }
  for (let ring = 1; ring < 6; ring++) { const rr = (ring / 6) * r; for (let k = 0; k <= 9; k++) { const a = (k / 9) * TAU + sw, px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr + 2 * Math.sin(k); k ? c.lineTo(px, py) : c.moveTo(px, py); } }
  c.stroke();
  c.fillStyle = K(p, "rgba(255,252,240,0.8)", "rgba(170,190,230,0.5)"); for (let k = 0; k < 7; k++) { const a = (k / 7) * TAU + 0.4, rr = r * (0.3 + 0.6 * hs(k, 3)); c.beginPath(); c.arc(x + Math.cos(a) * rr, y + Math.sin(a) * rr, 1.6, 0, TAU); c.fill(); }
}
function snail(c: C2, p: Pal, x: number, y: number, s: number, t: number) {
  const cr = 2 * s * Math.sin(t * 0.6); c.fillStyle = K(p, "#8a7a5a", "#121a2c"); c.beginPath(); c.ellipse(x + cr, y, 9 * s, 3 * s, 0, 0, TAU); c.fill();
  c.fillStyle = K(p, "#a08a5a", "#1a2236"); c.beginPath(); c.arc(x + cr - 2 * s, y - 5 * s, 6 * s, 0, TAU); c.fill();
  c.strokeStyle = ink(p); c.lineWidth = 1; c.beginPath(); c.arc(x + cr - 2 * s, y - 5 * s, 3 * s, 0, 5); c.stroke(); c.beginPath(); c.moveTo(x + cr + 7 * s, y - 1 * s); c.lineTo(x + cr + 10 * s, y - 7 * s); c.stroke();
}
function ant(c: C2, p: Pal, x0: number, y0: number, x1: number, y1: number, n: number, t: number, seed: number) {
  c.fillStyle = ink(p); for (let k = 0; k < n; k++) { const f = ((t * 0.08 + k / n + hs(k, seed) * 0.03) % 1), x = lerp(x0, x1, f), y = lerp(y0, y1, f) + Math.sin(f * 30) * 2; c.fillRect(x - 1.5, y - 1, 3, 2); }
}
/** batik sarong / kain fold pattern inside a path already set (clip) */
function batik(c: C2, p: Pal, x0: number, y0: number, x1: number, y1: number, seed: number) {
  c.strokeStyle = K(p, "rgba(60,30,20,0.55)", "rgba(40,50,80,0.5)"); c.lineWidth = 1.4;
  for (let y = y0; y < y1; y += 18) for (let x = x0 + ((y / 18) % 2) * 12; x < x1; x += 24) { c.beginPath(); c.ellipse(x, y, 6, 4, hs(x + y, seed), 0, TAU); c.stroke(); }
  c.fillStyle = K(p, "rgba(120,60,40,0.35)", "rgba(30,30,60,0.4)"); for (let k = 0; k < 6; k++) c.fillRect(x0, y0 + (k / 6) * (y1 - y0), x1 - x0, 3);
}

// ================================================================= Batu Merah + slippers
/** the big reddish laterite rock: rounded block, iron streaks, cracks, moss cap, wet sheen, small ferns at the foot */
function redRock(g: C2, p: Pal, x: number, yb: number, w: number, h: number, seed: number) {
  const pts: P2[] = []; const n = 14;
  for (let k = 0; k <= n; k++) { const a = Math.PI + (k / n) * Math.PI, rr = 0.9 + 0.12 * hs(k, seed); pts.push([x + Math.cos(a) * w * 0.5 * rr, yb + Math.sin(a) * h * (0.86 + 0.14 * Math.pow(Math.abs(Math.cos(a * 0.5)), 0.4)) * rr]); }
  g.fillStyle = K(p, "#9a5a40", "#1a1420"); g.beginPath(); pts.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]))); g.closePath(); g.fill();
  g.strokeStyle = ink(p); g.lineWidth = Math.max(1.4, w * 0.005); g.stroke();
  g.save(); g.clip();
  const sh = g.createLinearGradient(x - w / 2, yb - h, x + w / 2, yb); sh.addColorStop(0, K(p, "rgba(255,230,200,0.22)", "rgba(80,90,130,0.18)")); sh.addColorStop(1, K(p, "rgba(40,16,8,0.45)", "rgba(0,0,0,0.5)")); g.fillStyle = sh; g.fillRect(x - w, yb - h * 1.2, w * 2, h * 1.3);
  g.strokeStyle = K(p, "rgba(110,50,30,0.55)", "rgba(10,6,12,0.55)"); g.lineWidth = Math.max(1, w * 0.008);
  for (let k = 0; k < 18; k++) { const sx = x - w * 0.45 + hs(k, seed + 2) * w * 0.9, sy = yb - h * (0.4 + 0.55 * hs(k, seed + 3)); g.beginPath(); g.moveTo(sx, sy); g.quadraticCurveTo(sx + 4, sy + h * 0.15, sx + 2, sy + h * (0.2 + 0.3 * hs(k, seed + 4))); g.stroke(); }
  g.fillStyle = K(p, "rgba(70,30,18,0.4)", "rgba(0,0,0,0.35)"); for (let k = 0; k < 40; k++) { g.beginPath(); g.arc(x - w * 0.45 + hs(k, seed + 5) * w * 0.9, yb - hs(k, seed + 6) * h, 1.5 + 3 * hs(k, seed + 7), 0, TAU); g.fill(); }
  g.strokeStyle = ink(p); g.lineWidth = Math.max(1, w * 0.004);
  for (let k = 0; k < 4; k++) { let cx = x - w * 0.3 + hs(k, seed + 8) * w * 0.6, cy = yb - h * (0.5 + 0.4 * hs(k, seed + 9)); g.beginPath(); g.moveTo(cx, cy); for (let j = 0; j < 6; j++) { cx += (hs(j + k * 7, seed + 10) - 0.5) * w * 0.06; cy += h * 0.07; g.lineTo(cx, cy); } g.stroke(); }
  if (lit(p)) { g.strokeStyle = "rgba(255,246,230,0.5)"; g.lineWidth = Math.max(1.5, w * 0.008); g.beginPath(); for (let i = 3; i < pts.length - 3; i++) { const q = pts[i]; i === 3 ? g.moveTo(q[0], q[1] + 5) : g.lineTo(q[0], q[1] + 5); } g.stroke(); }
  g.restore();
  g.fillStyle = K(p, "#5e6838", "#08101c");
  for (let i = 2; i < pts.length - 2; i++) if (hs(i, seed + 11) < 0.35) { const q = pts[i]; g.beginPath(); g.ellipse(q[0], q[1] + 3, w * 0.05, Math.max(3, h * 0.03), 0, 0, TAU); g.fill(); }
  for (let k = 0; k < 7; k++) fern(g, x - w * 0.55 + k * w * 0.18, yb + 4, w * (0.07 + 0.05 * hs(k, seed + 12)), 0, seed + 20 + k, LEAF(p, k));
}
/** small rubber slipper (selipar) seen from above at an angle: sole, thong strap, toe post; strap swing (0..1) */
function slipper(c: C2, p: Pal, x: number, y: number, s: number, ang: number, col: string, colD: string, swing = 0, wet = 1) {
  c.save(); c.translate(x, y); c.rotate(ang); c.scale(s, s * 0.62);
  c.fillStyle = K(p, "rgba(40,20,10,0.35)", "rgba(0,0,0,0.5)"); c.beginPath(); c.ellipse(3, 4, 20, 44, 0, 0, TAU); c.fill();
  c.fillStyle = K(p, "#e8dcc4", "#2a3048"); c.beginPath(); c.moveTo(0, -42); c.bezierCurveTo(18, -42, 20, -10, 14, 6); c.bezierCurveTo(10, 24, 18, 40, 0, 42); c.bezierCurveTo(-16, 40, -12, 22, -14, 6); c.bezierCurveTo(-20, -10, -18, -42, 0, -42); c.fill();
  c.fillStyle = K(p, col, colD); c.beginPath(); c.moveTo(0, -38); c.bezierCurveTo(15, -38, 16, -10, 11, 6); c.bezierCurveTo(8, 22, 14, 36, 0, 38); c.bezierCurveTo(-13, 36, -9, 22, -11, 6); c.bezierCurveTo(-16, -10, -15, -38, 0, -38); c.fill();
  c.strokeStyle = ink(p); c.lineWidth = 1.3; c.stroke();
  if (lit(p)) { c.fillStyle = `rgba(255,252,240,${0.45 * wet})`; for (let k = 0; k < 6; k++) { c.beginPath(); c.arc(-8 + hs(k, 31) * 16, -30 + hs(k, 32) * 60, 1.4 + hs(k, 33), 0, TAU); c.fill(); } }
  // thong strap (Y): toe post at (0,-24), arms to the sides at y ~ -2; swinging slightly
  const sw = swing * 4;
  c.strokeStyle = K(p, col === "#d88a9a" ? "#b85a70" : "#c8a030", "#3a3050"); c.lineWidth = 4.5;
  c.beginPath(); c.moveTo(0, -24); c.quadraticCurveTo(-10 + sw, -14 - sw, -13, 0); c.moveTo(0, -24); c.quadraticCurveTo(10 + sw, -14 - sw, 13, 0); c.stroke();
  c.fillStyle = ink(p); c.beginPath(); c.arc(0, -24, 2.5, 0, TAU); c.fill();
  c.restore();
}
/** cast selipar wrapper: (x, y) contact, s scale (1 ≈ 90 px sole), ang tilt, colour pair (lit, dark), strap swing */
function SL(c: C2, p: Pal, x: number, y: number, s: number, ang: number, col: string, colD: string, swing = 0) { selipar(c, p, x, y, 90 * s, K(p, col, colD), { t: 0, ang: ang * 0.3, swing, wet: 0.8, seed: col === "#d88a9a" ? 1 : 2 }); }
const PINK = "#d88a9a", PINKD = "#2a2038", YEL = "#e2c060", YELD = "#2c2a30";

// =================================================================================================
// 1. SEARCH (17.26-22.5): a) [tujuhPuluh] dusk: a line of villagers with torches along the kampung edge and the forest;
//    b) [bomba] the Bomba truck (beacon) + rescuers, [polis] a police 4x4 (blue bar) and an officer on the radio;
//    c) [hujan] heavy rain at night, torch beams through rain, a rescuer raises a hand to stop; d) wristwatch close-up 11:40 in rain.
const [SEA, SEB] = SHOT_RANGE("search");
const S_BO = CUE("bomba"), S_PO = CUE("polis"), S_HU = CUE("hujan"), S_WA = S_HU + 0.75;
const seSec = (t: number) => (t < S_BO ? 0 : t < S_HU ? 1 : t < S_WA ? 2 : 3);
const SGY = 1120; // ground line of the near searchers
function seBack(g: C2, p: Pal) {
  const sky = g.createLinearGradient(0, -PAD, 0, 1100); sky.addColorStop(0, K(p, "#9a8a7a", "#070b16")); sky.addColorStop(0.6, K(p, "#c8a888", "#121a2e")); sky.addColorStop(1, K(p, "#d8b898", "#1a2136"));
  g.fillStyle = sky; g.fillRect(-PAD, -PAD, W + 2 * PAD, H + 2 * PAD);
  stars(g, p, 50, 500, 17);
  santubong(g, 760, 900, 900, 520, DF(p, 4), 3);
  canopyBand(g, 960, 130, 21, DF(p, 3)); g.fillStyle = DF(p, 3); g.fillRect(-PAD, 950, W + 2 * PAD, 200);
  for (let k = 0; k < 9; k++) coconut(g, p, -60 + k * 150 + 40 * hs(k, 4), 1000, 260 + 80 * hs(k, 5), (hs(k, 6) - 0.5) * 0.3, 30 + k, DF(p, 3));
  // far houses at the kampung edge (lit windows)
  for (let k = 0; k < 4; k++) stilt(g, p, 80 + k * 300 + 40 * hs(k, 8), 1030, 170, 130, 40 + k, { win: 1, dir: k % 2 ? 1 : -1 });
  // forest edge on the right (belukar + rubber trees)
  for (let k = 0; k < 10; k++) rubberTree(g, p, 620 + k * 52, 1060, 300 + 90 * hs(k, 9), 50 + k, DF(p, 2));
  canopyBand(g, 1060, 160, 51, DF(p, 2), 560, W + PAD);
  // ground: grass verge, path, longkang
  g.fillStyle = K(p, "#7a6c50", "#080d18"); g.fillRect(-PAD, 1040, W + 2 * PAD, H);
  g.fillStyle = K(p, "#a89878", "#0e1526"); g.beginPath(); g.moveTo(-PAD, SGY - 30); g.lineTo(W + PAD, SGY - 40); g.lineTo(W + PAD, SGY + 30); g.lineTo(-PAD, SGY + 40); g.fill();
  litter(g, p, -PAD, W + PAD, 1050, SGY + 40, 200, 1.2, 2.2, 61);
  for (let k = 0; k < 60; k++) tuft(g, hs(k, 62) * (W + 2 * PAD) - PAD, 1050 + hs(k, 63) * 40, 14 + 14 * hs(k, 64), 5, 0.04, LEAF(p, k), 65 + k, 1.4);
  g.fillStyle = K(p, "#5a5040", "#04070d"); g.fillRect(-PAD, SGY + 60, W + 2 * PAD, 26); // longkang
  g.strokeStyle = ink(p); g.lineWidth = 2; g.beginPath(); g.moveTo(-PAD, SGY + 60); g.lineTo(W + PAD, SGY + 60); g.stroke();
  g.fillStyle = K(p, "#6a5c44", "#070b15"); g.fillRect(-PAD, SGY + 86, W + 2 * PAD, H);
  broadLeaves(g, p, -PAD, W + PAD, SGY + 90, H + PAD, 200, 2.2, 3.6, 67);
  for (let k = 0; k < 40; k++) tuft(g, hs(k, 68) * (W + 2 * PAD) - PAD, SGY + 100 + hs(k, 69) * 600, 30 + 30 * hs(k, 70), 6, 0.05, LEAF(p, k), 71 + k, 2);
  motorbike(g, p, 120, 1036, 0.9); banana(g, p, 40, 1120, 260, 72, DF(p, 1)); banana(g, p, 1010, 1130, 300, 73, DF(p, 1));
}
const SE_LINE = [ // searchers: x0, y, h-scale, seed, back row?
  { x0: -60, y: 1050, k: 0.62, seed: 81 }, { x0: 140, y: 1052, k: 0.62, seed: 82 }, { x0: 330, y: 1048, k: 0.6, seed: 83 }, { x0: 520, y: 1050, k: 0.6, seed: 84 },
  { x0: 40, y: SGY, k: 0.78, seed: 85 }, { x0: 290, y: SGY + 4, k: 0.78, seed: 86 }, { x0: 540, y: SGY, k: 0.8, seed: 87 },
];
const SE_PER = 1.15;
function seWalker(i: number, t: number) {
  const M = SE_LINE[i], h = Math.round(ADULT * M.k), ph = walkPhase(t) ?? (TAU * (t - SEA)) / SE_PER, x = M.x0 + walkDistance(ph, h, { stride: 0.7 });
  const aim: P2 = [x + 0.9 * h, M.y + 0.05 * h];
  return { M, h, ph: ph + M.seed * 0.7, x, aim };
}
function drawSearchA(c: C2, p: Pal, t: number, L: LayerFn) {
  const bz = breeze(t);
  L(0.6); full(c, p, "se:back", (g) => seBack(g, p), 0.7);
  for (let k = 0; k < 4; k++) bird(c, p, 120 + ((t * 24 + k * 230) % 900), 380 + k * 34 + 6 * Math.sin(t + k), 9, t * 7 + k, DF(p, 3));
  for (let k = 0; k < 4; k++) glow(c, p, 80 + k * 300 + 40 * hs(k, 8) - 30, 960, 60, "255,200,140", 0.35);
  fogBand(c, p, 1000, 60, 0.18, t, 2);
  L(1);
  for (let k = 0; k < 16; k++) firefly(c, p, 620 + hs(k, 3) * 460, 900 + hs(k, 4) * 180 + 10 * Math.sin(t + k), t, k, cricketsOn(t));
  for (let k = 0; k < 3; k++) chicken(c, p, 860 + k * 40, SGY - 20 + k * 4, 1, t, k);
  const order = SE_LINE.map((_, i) => i).sort((a, b) => SE_LINE[a].y - SE_LINE[b].y);
  for (const i of order) {
    const w = seWalker(i, t);
    shadowAt(c, p, w.x, w.M.y, w.h * 0.12);
    const pose = torchPose(w.x, w.M.y, w.h, 1, w.aim, { walk: w.ph, stride: 0.7, head: 0.05, idle: { t, seed: w.M.seed, amount: 0.3 } });
    if (w.M.seed % 3 === 0) penyelamat(c, p, w.x, w.M.y, w.h, p.fig, pose, { t, seed: w.M.seed, act: "torch" });
    else penduduk(c, p, w.x, w.M.y, w.h, p.fig, pose, { t, seed: w.M.seed, act: "stand", old: w.M.seed === 83 });
    glow(c, p, ...torchLens(w.x, w.M.y, w.h, 1, w.aim), 26, "255,236,200", 0.7);
  }
  L(1.6); c.save(); c.filter = "blur(8px)"; const fc = K(p, "#120b08", "#02040a");
  leafSpray(c, -30, 1720, 3.2, -0.5, Math.sin(t * 0.7) * bz, 21, fc); leafSpray(c, 1110, 1660, 3, -2.6, Math.sin(t * 0.6 + 1) * bz, 22, fc);
  c.restore(); c.filter = "none";
}
function searchALights(t: number): Light[] {
  const L: Light[] = [spot(900, 700, 1100, 0.3, DUSK), spot(300, 980, 500, 0.18, WARM)];
  for (let i = 0; i < SE_LINE.length; i++) { const w = seWalker(i, t); L.push(cone(torchLens(w.x, w.M.y, w.h, 1, w.aim), w.aim, 120 * w.M.k + 40, 0.5 * flick(t + i), TORCH, 0.55)); }
  return L;
}
// ---- b) Bomba truck + rescuers, police 4x4 + officer
function bombaTruck(c: C2, p: Pal, x: number, y: number, s: number, t: number) {
  const red = K(p, "#a8342a", "#1a0e16");
  c.save(); c.translate(x, y); c.scale(s, s);
  c.fillStyle = K(p, "rgba(30,16,8,0.4)", "rgba(0,0,0,0.5)"); c.beginPath(); c.ellipse(0, 4, 760, 22, 0, 0, TAU); c.fill();
  c.fillStyle = red; c.beginPath(); c.moveTo(-760, -60); c.lineTo(-760, -420); c.lineTo(260, -420); c.lineTo(300, -560); c.lineTo(560, -560); c.lineTo(640, -360); c.lineTo(700, -340); c.lineTo(700, -60); c.closePath(); c.fill();
  c.strokeStyle = ink(p); c.lineWidth = 4; c.stroke();
  c.fillStyle = K(p, "#2a3240", "#060a14"); c.beginPath(); c.moveTo(320, -540); c.lineTo(540, -540); c.lineTo(600, -380); c.lineTo(320, -380); c.closePath(); c.fill(); // windscreen
  if (lit(p)) { c.strokeStyle = "rgba(255,252,240,0.4)"; c.lineWidth = 3; c.beginPath(); c.moveTo(360, -520); c.lineTo(420, -400); c.stroke(); }
  c.fillStyle = K(p, "#e8e0c8", "#3a4050"); c.fillRect(-760, -250, 1460, 26); // reflective stripe
  c.fillStyle = K(p, "#c8c0a8", "#20283a"); for (let k = 0; k < 6; k++) { c.fillRect(-720 + k * 160, -400, 140, 130); } // shutter lockers
  if (lit(p)) { c.strokeStyle = "rgba(60,30,20,0.5)"; c.lineWidth = 1.5; for (let k = 0; k < 6; k++) for (let j = 1; j < 9; j++) { c.beginPath(); c.moveTo(-720 + k * 160, -400 + j * 14); c.lineTo(-580 + k * 160, -400 + j * 14); c.stroke(); } }
  c.strokeStyle = K(p, "#9a9a90", "#2a3040"); c.lineWidth = 8; c.beginPath(); c.moveTo(-740, -440); c.lineTo(240, -440); c.moveTo(-740, -470); c.lineTo(240, -470); c.stroke(); // ladder
  c.lineWidth = 4; for (let k = 0; k < 24; k++) { c.beginPath(); c.moveTo(-730 + k * 40, -440); c.lineTo(-730 + k * 40, -470); c.stroke(); }
  c.font = "800 64px \"DejaVu Sans\", Arial, sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = K(p, "#f0e8d0", "#3a3a48"); c.fillText("BOMBA", 480, -200);
  for (const wx of [-560, -380, 460]) { c.fillStyle = K(p, "#1a1a1e", "#03050a"); c.beginPath(); c.arc(wx, -60, 76, 0, TAU); c.fill(); c.fillStyle = K(p, "#8a8a84", "#1a2030"); c.beginPath(); c.arc(wx, -60, 34, 0, TAU); c.fill(); }
  // light bar: two lamps alternating slowly
  const ph = Math.sin(t * 4.2);
  for (const [lx, on] of [[360, ph > 0 ? 1 : 0.25], [500, ph > 0 ? 0.25 : 1]] as const) { c.fillStyle = K(p, on > 0.5 ? "#ff8a70" : "#a84a3a", on > 0.5 ? "#ff5a3a" : "#3a1418"); c.fillRect(lx, -590, 90, 30); }
  c.restore();
}
function police4x4(c: C2, p: Pal, x: number, y: number, s: number, t: number) {
  c.save(); c.translate(x, y); c.scale(s, s);
  c.fillStyle = K(p, "#e8e4d8", "#1a2032"); c.beginPath(); c.moveTo(-300, -50); c.lineTo(-300, -200); c.lineTo(-180, -210); c.lineTo(-120, -320); c.lineTo(180, -320); c.lineTo(230, -200); c.lineTo(300, -190); c.lineTo(300, -50); c.closePath(); c.fill();
  c.strokeStyle = ink(p); c.lineWidth = 3; c.stroke();
  c.fillStyle = K(p, "#2a3a6a", "#0a1024"); c.fillRect(-300, -150, 600, 40);
  c.fillStyle = K(p, "#2a3240", "#060a14"); c.beginPath(); c.moveTo(-100, -305); c.lineTo(160, -305); c.lineTo(200, -215); c.lineTo(-150, -215); c.closePath(); c.fill();
  c.font = "800 34px \"DejaVu Sans\", Arial, sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = K(p, "#f0ece0", "#5a6890"); c.fillText("POLIS", 0, -130);
  for (const wx of [-190, 190]) { c.fillStyle = K(p, "#1a1a1e", "#03050a"); c.beginPath(); c.arc(wx, -50, 52, 0, TAU); c.fill(); }
  const ph = Math.sin(t * 3.6 + 1); c.fillStyle = K(p, ph > 0 ? "#8ab0ff" : "#3a4a8a", ph > 0 ? "#6a90ff" : "#141c3a"); c.fillRect(-60, -345, 120, 24);
  c.restore();
}
function drawSearchB(c: C2, p: Pal, t: number, L: LayerFn) {
  const bz = breeze(t), pol = t >= S_PO;
  L(0.6); full(c, p, "se:back", (g) => seBack(g, p), 0.7);
  fogBand(c, p, 1000, 60, 0.2, t, 4);
  L(1);
  police4x4(c, p, 860, 1090, 0.62, t); glow(c, p, 860, 1090 - 345 * 0.62, 160, "120,160,255", 0.45 * (0.5 + 0.5 * Math.sin(t * 3.6 + 1)));
  bombaTruck(c, p, 10, 1250, 0.62, t); const bp = Math.sin(t * 4.2);
  glow(c, p, 10 + 405 * 0.62, 1250 - 575 * 0.62, 220, "255,80,50", 0.5 * (bp > 0 ? 1 : 0.3)); glow(c, p, 10 + 545 * 0.62, 1250 - 575 * 0.62, 220, "255,80,50", 0.5 * (bp > 0 ? 0.3 : 1));
  // rescuers gearing up by the truck: one with a torch, one coiling a rope, one pointing toward the forest
  const h = Math.round(ADULT * 0.9);
  shadowAt(c, p, 560, 1250, h * 0.12); penyelamat(c, p, 560, 1250, h, p.fig, { dir: 1, idle: { t, seed: 91, amount: 0.4 } }, { t, seed: 91, act: "point" });
  shadowAt(c, p, 420, 1262, h * 0.12); penyelamat(c, p, 420, 1262, h, p.fig, torchPose(420, 1262, h, 1, [900, 1150], { idle: { t, seed: 92, amount: 0.4 } }), { t, seed: 92, act: "torch" });
  // police officer on the radio by the 4x4 (smaller, further)
  const hp = Math.round(ADULT * 0.7), px = 720;
  shadowAt(c, p, px, 1100, hp * 0.12); kawan(c, p, px, 1100, hp, p.fig, { dir: -1, head: pol ? 0.04 : 0, idle: { t, seed: 93, amount: 0.4 } }, { t, seed: 93, act: pol ? "phone" : "stand" });
  // villagers waiting in the background with torches
  for (let k = 0; k < 3; k++) { const vx = 650 + k * 90, vh = Math.round(ADULT * 0.5); penduduk(c, p, vx + 230, 1040, vh, p.fig, torchPose(vx + 230, 1040, vh, -1, [vx, 1080], { idle: { t, seed: 94 + k, amount: 0.4 } }), { t, seed: 94 + k, act: "stand" }); }
  splashes(c, p, t, 10, 0, W, 1270, 60, 3);
  L(1.6); c.save(); c.filter = "blur(8px)"; const fc = K(p, "#120b08", "#02040a");
  leafSpray(c, 1110, 1700, 3, -2.6, Math.sin(t * 0.6 + 1) * bz, 22, fc); leafSpray(c, -40, 160, 2.6, 0.6, Math.sin(t * 0.5) * bz, 23, fc);
  c.restore(); c.filter = "none";
}
function searchBLights(t: number): Light[] {
  const bp = Math.sin(t * 4.2), pp = Math.sin(t * 3.6 + 1);
  return [spot(700, 700, 900, 0.18, DUSK), spot(10 + 405 * 0.62, 1250 - 560 * 0.62, 600, 0.35 * (bp > 0 ? 1 : 0.35), BEACON), spot(10 + 545 * 0.62, 1250 - 560 * 0.62, 600, 0.35 * (bp > 0 ? 0.35 : 1), BEACON),
    spot(860, 870, 420, 0.3 * (pp > 0 ? 1 : 0.3), POLICE), cone(torchLens(420, 1262, Math.round(ADULT * 0.9), 1, [900, 1150]), [900, 1150], 140, 0.5 * flick(t), TORCH, 0.6), spot(540, 1150, 500, 0.15, WARM)];
}
// ---- c) heavy rain at night, forest edge; torch beams cut through the rain; a rescuer raises a flat hand: stop
function seRainBack(g: C2, p: Pal) {
  g.fillStyle = K(p, "#5a5a58", "#03060c"); g.fillRect(-PAD, -PAD, W + 2 * PAD, H + 2 * PAD);
  canopyBand(g, 900, 300, 101, DF(p, 3)); g.fillStyle = DF(p, 3); g.fillRect(-PAD, 890, W + 2 * PAD, 300);
  for (let k = 0; k < 12; k++) rubberTree(g, p, -80 + k * 110 + 30 * hs(k, 102), 1120, 560 + 160 * hs(k, 103), 104 + k, DF(p, 2));
  canopyBand(g, 1120, 200, 105, DF(p, 2));
  g.fillStyle = K(p, "#5a4c38", "#05080f"); g.fillRect(-PAD, 1110, W + 2 * PAD, H);
  g.fillStyle = K(p, "#8a8070", "#0e1526"); for (let k = 0; k < 9; k++) { g.beginPath(); g.ellipse(hs(k, 106) * W, 1200 + hs(k, 107) * 400, 80 + 90 * hs(k, 108), 10 + 8 * hs(k, 109), 0, 0, TAU); g.fill(); } // puddles
  broadLeaves(g, p, -PAD, W + PAD, 1120, H + PAD, 260, 2, 3.6, 110);
  for (let k = 0; k < 8; k++) fern(g, -40 + k * 160, 1180 + 50 * hs(k, 111), 160 + 60 * hs(k, 112), 0, 113 + k, LEAF(p, k));
}
function drawSearchC(c: C2, p: Pal, t: number, L: LayerFn) {
  L(0.7); full(c, p, "se:rain", (g) => seRainBack(g, p), 0.7);
  rain(c, p, t, 160, -200, W + 100, -PAD, 1150, 0.35, 40, 0.16);
  L(1);
  const h = Math.round(ADULT * 1.05), stop = settle(t, S_HU + 0.15, S_HU + 0.6, 0, 1, 0.06);
  // two searchers behind with torches, one rescuer front raising a flat palm (stop)
  for (let k = 0; k < 2; k++) { const x = 220 + k * 230, y = 1250 - k * 30, hh = Math.round(h * (0.78 - k * 0.08)); shadowAt(c, p, x, y, hh * 0.12); penduduk(c, p, x, y, hh, p.fig, torchPose(x, y, hh, 1, [x + 500, y - 0.1 * hh], { head: -0.06, idle: { t, seed: 120 + k, amount: 0.3 } }), { t, seed: 120 + k, act: "stand" }); }
  shadowAt(c, p, 760, 1300, h * 0.12);
  penyelamat(c, p, 760, 1300, h, p.fig, { dir: -1, head: -0.04, gripF: "open", curlF: 0.05, reachF: [760 - (0.12 + 0.12 * stop) * h, 1300 - (0.8 + 0.22 * stop) * h], idle: { t, seed: 123, amount: 0.3 } }, { t, seed: 123, act: "stand" });
  rain(c, p, t + 3, 200, -200, W + 100, -PAD, H + PAD, 0.5, 60, 0.16);
  splashes(c, p, t, 40, -40, W + 40, 1180, 500, 7);
  for (let k = 0; k < 9; k++) rings(c, p, hs(k, 106) * W, 1200 + hs(k, 107) * 400, t, 0.6 + 0.3 * hs(k, 3), k, 2);
}
function searchCLights(t: number): Light[] {
  const h = Math.round(ADULT * 1.05), L: Light[] = [spot(540, 600, 1000, 0.1, MOON)];
  for (let k = 0; k < 2; k++) { const x = 220 + k * 230, y = 1250 - k * 30, hh = Math.round(h * (0.78 - k * 0.08)), aim: P2 = [x + 500, y - 0.1 * hh]; L.push(cone(torchLens(x, y, hh, 1, aim), aim, 150, 0.6 * flick(t + k), TORCH, 0.85)); }
  L.push(spot(760, 1000, 380, 0.3, TORCH)); return L;
}
// ---- d) wristwatch close-up: 11:40, rain beading on the glass, a torch catches it
function drawSearchD(c: C2, p: Pal, t: number, L: LayerFn) {
  L(0.8); c.fillStyle = K(p, "#4a4a48", "#02040a"); c.fillRect(-PAD, -PAD, W + 2 * PAD, H + 2 * PAD);
  rain(c, p, t, 120, -200, W + 100, -PAD, H + PAD, 0.3, 50, 0.12);
  L(1);
  const cx = 560, cy = 900, R = 150, arm = K(p, "#7a5a40", "#0c0f1a");
  // forearm + sleeve (navy Bomba sleeve with reflective cuff) crossing the frame
  c.fillStyle = arm; c.beginPath(); c.moveTo(-PAD, 760); c.quadraticCurveTo(400, 800, 980, 840); c.lineTo(1200, 860); c.lineTo(1200, 1060); c.lineTo(980, 1010); c.quadraticCurveTo(400, 1010, -PAD, 1080); c.closePath(); c.fill();
  c.strokeStyle = ink(p); c.lineWidth = 3; c.stroke();
  c.fillStyle = K(p, "#2a3248", "#05070f"); c.beginPath(); c.moveTo(-PAD, 720); c.quadraticCurveTo(150, 740, 260, 760); c.lineTo(280, 1060); c.quadraticCurveTo(150, 1080, -PAD, 1120); c.fill();
  c.fillStyle = K(p, "#e8e0c8", "#3a4258"); c.fillRect(240, 760, 34, 300);
  if (lit(p)) { c.strokeStyle = "rgba(255,240,220,0.45)"; c.lineWidth = 2; for (let k = 0; k < 18; k++) { const x = 320 + k * 40; c.beginPath(); c.moveTo(x, 820 + k * 1.5); c.lineTo(x + 8, 822 + k * 1.5); c.stroke(); } }
  // strap
  c.fillStyle = K(p, "#2a2622", "#04060c"); c.fillRect(cx - 70, 790, 140, 240);
  // case + bezel + face
  c.fillStyle = K(p, "#9a9a94", "#202838"); c.beginPath(); c.arc(cx, cy, R + 18, 0, TAU); c.fill(); c.strokeStyle = ink(p); c.lineWidth = 3; c.stroke();
  c.fillStyle = K(p, "#ece6d4", "#1a2236"); c.beginPath(); c.arc(cx, cy, R, 0, TAU); c.fill();
  c.strokeStyle = K(p, "#2a2218", "#8090b0"); c.lineCap = "round";
  for (let k = 0; k < 60; k++) { const a = (k / 60) * TAU, r0 = k % 5 ? R * 0.9 : R * 0.8; c.lineWidth = k % 5 ? 2 : 6; c.beginPath(); c.moveTo(cx + Math.sin(a) * r0, cy - Math.cos(a) * r0); c.lineTo(cx + Math.sin(a) * R * 0.96, cy - Math.cos(a) * R * 0.96); c.stroke(); }
  c.fillStyle = K(p, "#2a2218", "#8090b0"); c.font = "700 30px \"DejaVu Sans\", Arial, sans-serif"; c.textAlign = "center"; c.textBaseline = "middle";
  for (const [n, a] of [["12", 0], ["3", 0.25], ["6", 0.5], ["9", 0.75]] as const) c.fillText(n, cx + Math.sin(a * TAU) * R * 0.66, cy - Math.cos(a * TAU) * R * 0.66);
  const sec = 40 * 60 + (t - S_WA) * 1; // 11:40 + seconds ticking
  const mA = ((40 + sec / 3600 * 0) / 60) * TAU, hA = ((11 + 40 / 60) / 12) * TAU, sA = (Math.floor((t - S_WA) * 1 + 12) / 60) * TAU;
  c.strokeStyle = K(p, "#1a140e", "#c8d4f0"); c.lineWidth = 9; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.sin(hA) * R * 0.5, cy - Math.cos(hA) * R * 0.5); c.stroke();
  c.lineWidth = 6; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.sin(mA) * R * 0.78, cy - Math.cos(mA) * R * 0.78); c.stroke();
  c.strokeStyle = K(p, "#a8342a", "#ff6a50"); c.lineWidth = 2; c.beginPath(); c.moveTo(cx - Math.sin(sA) * R * 0.15, cy + Math.cos(sA) * R * 0.15); c.lineTo(cx + Math.sin(sA) * R * 0.86, cy - Math.cos(sA) * R * 0.86); c.stroke();
  c.fillStyle = ink(p); c.beginPath(); c.arc(cx, cy, 8, 0, TAU); c.fill();
  // rain beads on the glass + a running drop
  for (let k = 0; k < 16; k++) { const a = hs(k, 131) * TAU, r = R * Math.sqrt(hs(k, 132)) * 0.92, bx = cx + Math.cos(a) * r, by = cy + Math.sin(a) * r, s = 3 + 6 * hs(k, 133);
    c.fillStyle = K(p, "rgba(255,252,240,0.5)", "rgba(150,170,210,0.35)"); c.beginPath(); c.ellipse(bx, by, s, s * 0.9, 0, 0, TAU); c.fill(); c.fillStyle = K(p, "rgba(255,255,255,0.9)", "rgba(200,215,240,0.6)"); c.beginPath(); c.arc(bx - s * 0.3, by - s * 0.3, s * 0.3, 0, TAU); c.fill(); }
  const rq = ((t - S_WA) / 0.65) % 1; c.fillStyle = K(p, "rgba(255,252,240,0.7)", "rgba(150,170,210,0.5)"); c.beginPath(); c.ellipse(cx + 60, cy - R * 0.7 + rq * R * 1.3, 6, 9, 0, 0, TAU); c.fill();
  if (lit(p)) { c.strokeStyle = "rgba(255,255,255,0.55)"; c.lineWidth = 5; c.beginPath(); c.arc(cx, cy, R * 0.85, -2.6, -1.9); c.stroke(); }
  // crown
  c.fillStyle = K(p, "#8a8a84", "#202838"); c.fillRect(cx + R + 16, cy - 14, 22, 28);
  splashes(c, p, t, 24, 0, W, 760, 300, 9);
  rain(c, p, t + 5, 90, -200, W + 100, -PAD, H + PAD, 0.45, 70, 0.12);
}
const searchDLights = (t: number): Light[] => [spot(560, 900, 380, 0.75 * flick(t), TORCH), spot(300, 600, 900, 0.12, MOON)];
function drawSearch(c: C2, p: Pal, _u: number, t: number, L: LayerFn) { const s = seSec(t); if (s === 0) drawSearchA(c, p, t, L); else if (s === 1) drawSearchB(c, p, t, L); else if (s === 2) drawSearchC(c, p, t, L); else drawSearchD(c, p, t, L); }
const searchLights = (_u: number, t: number) => [searchALights, searchBLights, searchCLights, searchDLights][seSec(t)](t);

// =================================================================================================
// 2. FOUND (22.5-27.91): a) dawn after rain, mist: villagers climb the hill path; b) [jumpa] they stop: far up, the two small girls
//    sitting on the big red rock; a villager turns and calls back down; c) [tigaKm] map cut: dotted line 3 km RUMAH NENEK -> BATU MERAH.
const [FOA, FOB] = SHOT_RANGE("found");
const F_JU = CUE("jumpa"), F_3K = CUE("tigaKm");
const foSec = (t: number) => (t < F_JU ? 0 : t < F_3K ? 1 : 2);
const FROCK = { x: 760, y: 700, w: 230, h: 130 };
const fPath = (x: number) => 1260 - (x + 100) * 0.34; // the climbing path line (rises to the right)
function foBack(g: C2, p: Pal) {
  const sky = g.createLinearGradient(0, -PAD, 0, 900); sky.addColorStop(0, K(p, "#b8b0a0", "#0c1222")); sky.addColorStop(1, K(p, "#e0d4bc", "#1c2438"));
  g.fillStyle = sky; g.fillRect(-PAD, -PAD, W + 2 * PAD, H + 2 * PAD);
  // far sea + shoreline at left, Santubong flank right
  g.fillStyle = K(p, "#c8c4b4", "#1a2238"); g.fillRect(-PAD, 520, 600, 60);
  santubong(g, 980, 620, 900, 520, DF(p, 4), 7);
  // the hill: a big slope rising to the right, forest above
  g.fillStyle = DF(p, 3); g.beginPath(); g.moveTo(-PAD, 900); g.quadraticCurveTo(400, 760, 760, 560); g.quadraticCurveTo(900, 480, W + PAD, 470); g.lineTo(W + PAD, H + PAD); g.lineTo(-PAD, H + PAD); g.fill();
  canopyBand(g, 640, 160, 201, DF(p, 3), 500, W + PAD);
  for (let k = 0; k < 16; k++) { const x = 480 + k * 45, yb = 700 - (x - 480) * 0.35; rubberTree(g, p, x, yb, 190 + 60 * hs(k, 202), 203 + k, DF(p, 2)); }
  // the slope ground (laterite, wet) with belukar
  g.fillStyle = K(p, "#8a7458", "#0a0f1c"); g.beginPath(); g.moveTo(-PAD, 1100); g.quadraticCurveTo(300, 960, 640, 760); g.quadraticCurveTo(800, 680, W + PAD, 640); g.lineTo(W + PAD, H + PAD); g.lineTo(-PAD, H + PAD); g.fill();
  for (let k = 0; k < 120; k++) { const x = hs(k, 211) * (W + 2 * PAD) - PAD, y0 = 1100 - (x + PAD) * 0.38, y = y0 + hs(k, 212) * 700; tuft(g, x, y, 14 + 26 * hs(k, 213) * (y / 1400), 5, 0.04, LEAF(p, k), 214 + k, 1.4); }
  for (let k = 0; k < 14; k++) { const x = hs(k, 215) * W, y = 1100 - (x + PAD) * 0.38 + 60 + hs(k, 216) * 500; fern(g, x, y, 60 + 100 * hs(k, 217) * (y / 1400), 0, 218 + k, LEAF(p, k)); }
  // the path (worn, muddy), puddles, stones
  g.strokeStyle = K(p, "#b09c7c", "#121a2c"); g.lineWidth = 46; g.lineCap = "round"; g.beginPath(); g.moveTo(-PAD, fPath(-PAD) + 10); for (let x = -PAD; x <= 900; x += 40) g.lineTo(x, fPath(x) + 14 * Math.sin(x / 120)); g.stroke();
  g.strokeStyle = K(p, "#8a7458", "#0a0f1c"); g.lineWidth = 2; for (let k = 0; k < 30; k++) { const x = -PAD + k * 36, y = fPath(x) + 14 * Math.sin(x / 120); g.beginPath(); g.moveTo(x - 10, y + 6); g.lineTo(x + 6, y + 8); g.stroke(); }
  for (let k = 0; k < 6; k++) { const x = 40 + k * 150, y = fPath(x) + 14 * Math.sin(x / 120) + 6; g.fillStyle = K(p, "#d0c8b4", "#1a2238"); g.beginPath(); g.ellipse(x, y, 22, 5, -0.3, 0, TAU); g.fill(); }
  for (let k = 0; k < 10; k++) { const x = hs(k, 221) * 900, y = fPath(x) + 30 + hs(k, 222) * 30; stone(g, p, x, y, 8 + 10 * hs(k, 223), 224 + k); }
  redRock(g, p, FROCK.x, FROCK.y, FROCK.w, FROCK.h, 230);
  // near foreground slope
  g.fillStyle = K(p, "#6a5a40", "#070b15"); g.beginPath(); g.moveTo(-PAD, 1500); g.quadraticCurveTo(540, 1400, W + PAD, 1300); g.lineTo(W + PAD, H + PAD); g.lineTo(-PAD, H + PAD); g.fill();
  broadLeaves(g, p, -PAD, W + PAD, 1400, H + PAD, 220, 2.2, 3.6, 240);
  for (let k = 0; k < 6; k++) fern(g, -40 + k * 220, 1600 + 60 * hs(k, 241), 220 + 80 * hs(k, 242), 0, 243 + k, LEAF(p, k));
}
const FO_C = [{ x0: 40, seed: 251 }, { x0: -110, seed: 252 }, { x0: -250, seed: 253 }, { x0: -390, seed: 254 }];
const FO_PER = 1.2, FO_H = Math.round(ADULT * 0.62);
function foClimber(i: number, t: number, stopT: number) {
  const C = FO_C[i], tt = Math.min(t, stopT), ph = (TAU * (tt - FOA)) / FO_PER + C.seed, x = C.x0 + walkDistance((TAU * (tt - FOA)) / FO_PER, FO_H, { stride: 0.6 });
  const y = fPath(x) + 14 * Math.sin(x / 120) + 6, h = Math.round(FO_H * (0.9 + 0.1 * (y / 1100)));
  return { x, y, h, ph, walking: t < stopT, seed: C.seed };
}
function girlsOnRock(c: C2, p: Pal, t: number, x: number, y: number, h: number) {
  const br = breathPhase(t);
  kanak(c, p, x - h * 0.16, y, h, p.fig, { dir: -1, breath: br, idle: { t, seed: 301, amount: 0.3 } }, { t, act: "cold", wet: 0.6, seed: 1 });
  kanak(c, p, x + h * 0.14, y + 2, h, p.fig, { dir: -1, breath: br + 0.8, idle: { t, seed: 302, amount: 0.3 } }, { t, act: "cold", wet: 0.6, seed: 2 });
}
function drawFoundA(c: C2, p: Pal, t: number, L: LayerFn, stopT = FOB) {
  const mi = mist(t), bz = breeze(t);
  L(0.7); full(c, p, "fo:back", (g) => foBack(g, p), 0.7);
  for (let k = 0; k < 3; k++) bird(c, p, 100 + ((t * 26 + k * 300) % 900), 340 + k * 40, 9, t * 7 + k, DF(p, 3));
  fogBand(c, p, 560, 90, 0.45 * mi, t, 5); fogBand(c, p, 780, 70, 0.3 * mi, t, 6);
  L(1);
  // the girls far up on the rock (tiny, side view, calm)
  const gh = Math.round(CHILD * 0.32);
  girlsOnRock(c, p, t, FROCK.x, FROCK.y - FROCK.h * 0.86, gh);
  SL(c, p, FROCK.x + 50, FROCK.y - FROCK.h * 0.8, 0.22, 0.3, PINK, PINKD); SL(c, p, FROCK.x + 62, FROCK.y - FROCK.h * 0.78, 0.22, 0.5, YEL, YELD);
  web(c, p, 230, 980, 40, t, 0.8); snail(c, p, 600, fPath(600) + 40, 1.2, t);
  const order = FO_C.map((_, i) => i).sort((a, b) => foClimber(a, t, stopT).y - foClimber(b, t, stopT).y);
  for (const i of order) {
    const m = foClimber(i, t, stopT), first = i === 0, call = !m.walking && first;
    shadowAt(c, p, m.x, m.y, m.h * 0.12);
    const pose: SidePose = m.walking ? { dir: 1, walk: m.ph, stride: 0.6, lean: 0.12, head: -0.04, idle: { t, seed: m.seed, amount: 0.3 } } : { dir: call ? -1 : 1, head: call ? -0.1 : -0.18, look: -0.05, idle: { t, seed: m.seed, amount: 0.3 } };
    if (m.seed === 253) penyelamat(c, p, m.x, m.y, m.h, p.fig, pose, { t, seed: m.seed, act: "stand" });
    else penduduk(c, p, m.x, m.y, m.h, p.fig, pose, { t, seed: m.seed, act: call && t > F_JU + 0.35 ? "call" : !m.walking && i === 1 ? "point" : "stand" });
  }
  fogBand(c, p, 1150, 80, 0.25 * mi, t, 8);
  for (let k = 0; k < 8; k++) drip(c, p, 120 + k * 120, 1380 + 20 * hs(k, 3), 60, t, 1.2 + 0.5 * hs(k, 4), k);
  L(1.6); c.save(); c.filter = "blur(8px)"; const fc = K(p, "#120b08", "#02040a");
  leafSpray(c, -30, 1700, 3.2, -0.5, Math.sin(t * 0.7) * bz, 31, fc); leafSpray(c, 1110, 1640, 3, -2.6, Math.sin(t * 0.6 + 1) * bz, 32, fc); leafSpray(c, 1120, 120, 2.6, 2.4, Math.sin(t * 0.5) * bz, 33, fc);
  c.restore(); c.filter = "none";
}
const foundABLights = (t: number): Light[] => [spot(900, 380, 1200, 0.45, DAWN), spot(FROCK.x, FROCK.y - 90, 260, 0.35 + 0.1 * win(t, F_JU, FOB, 0.6), DAWN), spot(300, 1100, 700, 0.2, DAWN)];
// ---- c) top-down map: kampung, river, coast, the hill contours, dotted 3 km line drawn from the grandmother's house to Batu Merah
const MAP_N: P2 = [250, 1010], MAP_B: P2 = [800, 700];
const mapPath = (f: number): P2 => { const q = 1 - f, m: P2 = [420, 640]; return [q * q * MAP_N[0] + 2 * q * f * m[0] + f * f * MAP_B[0], q * q * MAP_N[1] + 2 * q * f * m[1] + f * f * MAP_B[1] + 40 * Math.sin(f * 9) * f * (1 - f)]; };
function mapPaper(g: C2, p: Pal) {
  g.fillStyle = K(p, "#e4d8bc", "#1a2032"); g.fillRect(-PAD, -PAD, W + 2 * PAD, H + 2 * PAD);
  g.fillStyle = K(p, "rgba(120,100,70,0.08)", "rgba(0,0,0,0.12)"); for (let k = 0; k < 400; k++) g.fillRect(hs(k, 401) * (W + 2 * PAD) - PAD, hs(k, 402) * (H + 2 * PAD) - PAD, 3, 3);
  // sea + coastline (top-left)
  g.fillStyle = K(p, "#b8c0bc", "#141e34"); g.beginPath(); g.moveTo(-PAD, -PAD); g.lineTo(700, -PAD); for (let y = -PAD; y <= 1300; y += 30) g.lineTo(lerp(700, -PAD, (y + PAD) / 1460) + 30 * Math.sin(y / 70), y); g.lineTo(-PAD, 1300); g.fill();
  g.strokeStyle = K(p, "rgba(60,80,90,0.45)", "rgba(100,120,160,0.3)"); g.lineWidth = 1.5; for (let k = 1; k < 5; k++) { g.beginPath(); for (let y = -PAD; y <= 1300; y += 30) { const x = lerp(700, -PAD, (y + PAD) / 1460) + 30 * Math.sin(y / 70) - k * 26; y === -PAD ? g.moveTo(x, y) : g.lineTo(x, y); } g.stroke(); }
  // river mouth
  g.strokeStyle = K(p, "#a8b4b4", "#18233a"); g.lineWidth = 22; g.beginPath(); g.moveTo(-PAD, 1180); g.bezierCurveTo(200, 1220, 300, 1300, 600, 1500); g.stroke();
  // hill contours around the Batu Merah hill (right)
  g.strokeStyle = K(p, "rgba(110,80,50,0.55)", "rgba(110,120,150,0.35)"); g.lineWidth = 2;
  for (let k = 0; k < 8; k++) { g.beginPath(); for (let a = 0; a <= TAU + 0.01; a += 0.2) { const r = 60 + k * 46 + 10 * Math.sin(a * 3 + k), x = 830 + Math.cos(a) * r * 1.1, y = 620 + Math.sin(a) * r * 0.8; a === 0 ? g.moveTo(x, y) : g.lineTo(x, y); } g.closePath(); g.stroke(); }
  // forest stipple
  g.fillStyle = K(p, "rgba(70,80,50,0.5)", "rgba(40,60,80,0.5)"); for (let k = 0; k < 260; k++) { const a = hs(k, 410) * TAU, r = 40 + hs(k, 411) * 380; g.beginPath(); g.arc(830 + Math.cos(a) * r, 640 + Math.sin(a) * r * 0.8, 3, 0, TAU); g.fill(); }
  // kampung: houses squares + road
  g.strokeStyle = K(p, "#a89878", "#2a3248"); g.lineWidth = 8; g.beginPath(); g.moveTo(-PAD, 1080); g.quadraticCurveTo(300, 1060, 520, 1180); g.lineTo(900, 1420); g.stroke();
  g.fillStyle = K(p, "#5a4a36", "#3a4462"); for (let k = 0; k < 34; k++) { const x = 60 + hs(k, 420) * 480, y = 940 + hs(k, 421) * 260; if (Math.hypot(x - MAP_N[0], y - MAP_N[1]) < 40) continue; g.save(); g.translate(x, y); g.rotate(hs(k, 422) * 0.6); g.fillRect(-9, -7, 18, 14); g.restore(); }
  // compass
  g.save(); g.translate(930, 1000); g.strokeStyle = K(p, "#3a2e1e", "#8090b0"); g.fillStyle = K(p, "#3a2e1e", "#8090b0"); g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 34, 0, TAU); g.stroke();
  g.beginPath(); g.moveTo(0, -30); g.lineTo(8, 0); g.lineTo(-8, 0); g.closePath(); g.fill(); g.font = "700 24px \"DejaVu Sans\", Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("U", 0, -50); g.restore();
  // scale bar
  g.fillStyle = K(p, "#3a2e1e", "#8090b0"); g.fillRect(140, 1250, 160, 6); g.font = "600 22px \"DejaVu Sans\", Arial, sans-serif"; g.textAlign = "left"; g.fillText("1 KM", 140, 1280);
}
function mapLabel(c: C2, p: Pal, x: number, y: number, txt: string, a: number, size = 34, col?: string) {
  if (a <= 0.01) return;
  c.save(); c.globalAlpha *= a; c.font = `800 ${size}px "DejaVu Sans", Arial, sans-serif`; c.textAlign = "center"; c.textBaseline = "middle";
  const w = c.measureText(txt).width + 28;
  c.fillStyle = K(p, "rgba(244,236,218,0.94)", "rgba(20,26,44,0.92)"); c.fillRect(x - w / 2, y - size * 0.75, w, size * 1.5);
  c.strokeStyle = K(p, "#2a2016", "#8090b0"); c.lineWidth = 2.5; c.strokeRect(x - w / 2, y - size * 0.75, w, size * 1.5);
  c.fillStyle = col ?? K(p, "#1a140e", "#e8ecf6"); c.fillText(txt, x, y + 1); c.restore();
}
function drawFoundC(c: C2, p: Pal, t: number, L: LayerFn) {
  L(1); full(c, p, "fo:map", (g) => mapPaper(g, p));
  const dr = move(t, F_3K + 0.1, F_3K + 1.0, 0, 1);
  // dotted route
  c.fillStyle = K(p, "#8a2a1e", "#ff7a5a");
  const n = 46; for (let k = 0; k <= n * dr; k++) { const q = mapPath(k / n); c.beginPath(); c.arc(q[0], q[1], 5, 0, TAU); c.fill(); }
  const hd = mapPath(dr); c.strokeStyle = K(p, "#8a2a1e", "#ff7a5a"); c.lineWidth = 3; c.beginPath(); c.arc(hd[0], hd[1], 10 + 2 * Math.sin(t * 5), 0, TAU); c.stroke();
  // grandmother's house marker
  c.save(); c.translate(MAP_N[0], MAP_N[1]); c.fillStyle = K(p, "#2a2016", "#e8ecf6"); c.beginPath(); c.moveTo(-18, 0); c.lineTo(0, -20); c.lineTo(18, 0); c.lineTo(14, 0); c.lineTo(14, 18); c.lineTo(-14, 18); c.lineTo(-14, 0); c.closePath(); c.fill(); c.restore();
  // Batu Merah marker (laterite rock symbol)
  const ba = move(t, F_3K + 0.8, F_3K + 1.2, 0, 1);
  c.save(); c.translate(MAP_B[0], MAP_B[1]); c.globalAlpha *= 0.4 + 0.6 * ba; c.fillStyle = K(p, "#9a4a32", "#c86a4a"); c.beginPath(); c.ellipse(0, 0, 26, 18, 0, 0, TAU); c.fill(); c.strokeStyle = ink(p); c.lineWidth = 2.5; c.stroke(); c.restore();
  mapLabel(c, p, MAP_N[0] + 20, MAP_N[1] + 62, "RUMAH NENEK", move(t, F_3K - 0.1, F_3K + 0.3, 0, 1), 30);
  mapLabel(c, p, MAP_B[0] - 30, MAP_B[1] - 70, "BATU MERAH", ba, 30);
  const mid = mapPath(0.5); mapLabel(c, p, mid[0] + 10, mid[1] - 60, "3 KM", move(t, F_3K + 0.5, F_3K + 0.9, 0, 1), 52, K(p, "#8a2a1e", "#ff8a6a"));
}
const foundCLights = (_t: number): Light[] => [spot(540, 900, 1100, 0.6, DAWN)];
function drawFound(c: C2, p: Pal, _u: number, t: number, L: LayerFn) { const s = foSec(t); if (s < 2) drawFoundA(c, p, t, L, F_JU); else drawFoundC(c, p, t, L); }
const foundLights = (_u: number, t: number) => (foSec(t) < 2 ? foundABLights(t) : foundCLights(t));

// =================================================================================================
// 3. ROCK (27.91-31.71): medium-wide on Batu Merah: the two girls sitting close (cold, wet, breathing), a villager drapes a batik sarong
//    over them from behind (over their heads, faces hidden); [cedera] cut: a Bomba rescuer kneels and checks a small arm, calm.
const [ROA, ROB] = SHOT_RANGE("rock");
const R_BA = CUE("batu"), R_SE = CUE("sejuk"), R_CE = CUE("cedera");
const RK = { x: 600, y: 1290, w: 760, h: 250 }, RTOP = RK.y - RK.h * 0.97, RG = { x: 600, h: Math.round(CHILD * 0.92) };
function roBack(g: C2, p: Pal) {
  const sky = g.createLinearGradient(0, -PAD, 0, 1000); sky.addColorStop(0, K(p, "#b4ac9c", "#0c1222")); sky.addColorStop(1, K(p, "#dcd0b8", "#1c2438"));
  g.fillStyle = sky; g.fillRect(-PAD, -PAD, W + 2 * PAD, H + 2 * PAD);
  santubong(g, 300, 760, 800, 380, DF(p, 4), 11);
  canopyBand(g, 860, 220, 501, DF(p, 3)); g.fillStyle = DF(p, 3); g.fillRect(-PAD, 850, W + 2 * PAD, 400);
  for (let k = 0; k < 12; k++) rubberTree(g, p, -60 + k * 105 + 30 * hs(k, 502), 1060, 420 + 120 * hs(k, 503), 504 + k, DF(p, 2));
  canopyBand(g, 1080, 180, 505, DF(p, 2)); g.fillStyle = DF(p, 2); g.fillRect(-PAD, 1070, W + 2 * PAD, 300);
  for (let k = 0; k < 10; k++) fern(g, -40 + k * 130, 1120 + 30 * hs(k, 506), 120 + 50 * hs(k, 507), 0, 508 + k, DF(p, 1));
}
function roRock(g: C2, p: Pal) {
  g.fillStyle = K(p, "#6a5a40", "#070b15"); g.fillRect(-PAD, 1250, W + 2 * PAD, H);
  litter(g, p, -PAD, W + PAD, 1260, H + PAD, 260, 2, 3.4, 511);
  redRock(g, p, RK.x, RK.y, RK.w, RK.h, 520);
  for (let k = 0; k < 4; k++) { g.fillStyle = K(p, "rgba(220,214,196,0.7)", "rgba(40,54,80,0.7)"); g.beginPath(); g.ellipse(RK.x - 300 + k * 190, RTOP + 26 + 10 * hs(k, 521), 34, 5, 0, 0, TAU); g.fill(); } // rain pools on the rock top
  for (let k = 0; k < 5; k++) stone(g, p, 80 + k * 230, 1500 + 80 * hs(k, 522), 20 + 20 * hs(k, 523), 524 + k);
  for (let k = 0; k < 7; k++) fern(g, -60 + k * 200, 1700 + 40 * hs(k, 525), 260 + 60 * hs(k, 526), 0, 527 + k, LEAF(p, k));
  for (let k = 0; k < 30; k++) tuft(g, hs(k, 528) * (W + 2 * PAD) - PAD, 1450 + hs(k, 529) * 400, 24 + 30 * hs(k, 530), 6, 0.05, LEAF(p, k), 531 + k, 2);
}
/** a small blanket / towel around one seated child's SHOULDERS and back only (never the head: hair / tudung stays visible, the
 *  arms in front stay visible). f = drape progress 0..1 (settles down from above), pattern = batik sarong or striped towel */
function cape(c: C2, p: Pal, J: Joints | null, h: number, f: number, t: number, kind: "batik" | "towel", seed: number) {
  if (!J || f <= 0.01) return;
  const d = J.d, dy = -(1 - f) * 0.12 * h, sw = 0.005 * h * Math.sin(t * 0.9 + seed);
  const nk = J.neck, sh = J.sh, hip = J.hip, by = hip[1] - 0.01 * h, back = Math.min(sh[0] * d, hip[0] * d) * d - d * 0.075 * h;
  c.save(); c.globalAlpha *= clamp(f * 1.6); c.translate(0, dy);
  c.beginPath(); c.moveTo(sh[0] + d * 0.035 * h, nk[1] + 0.035 * h);          // front edge just ahead of the shoulder
  c.quadraticCurveTo(nk[0] - d * 0.01 * h, nk[1] + 0.005 * h, back + d * 0.02 * h, nk[1] + 0.03 * h); // over the shoulder, below the neck
  c.quadraticCurveTo(back - d * 0.025 * h + sw, (nk[1] + by) / 2, back - d * 0.01 * h + sw, by);      // down the back
  c.lineTo(hip[0] - d * 0.005 * h, by + 0.01 * h);
  c.quadraticCurveTo(sh[0] + d * 0.015 * h, (sh[1] + by) / 2, sh[0] + d * 0.035 * h, nk[1] + 0.035 * h); c.closePath();
  const col = kind === "batik" ? K(p, ["#7a5a3a", "#6a4a5a"][seed % 2], "#0e1220") : K(p, seed % 2 ? "#a8886a" : "#7e8c88", "#182036");
  c.fillStyle = col; c.fill(); c.strokeStyle = ink(p); c.lineWidth = 2; c.stroke();
  c.save(); c.clip();
  if (kind === "batik") batik(c, p, back - 0.2 * h, nk[1] - 10, sh[0] + 0.2 * h, by + 20, seed);
  else { c.strokeStyle = K(p, seed % 2 ? "rgba(160,90,70,0.6)" : "rgba(70,100,120,0.6)", "rgba(40,50,80,0.6)"); c.lineWidth = Math.max(3, 0.012 * h); for (let k = 0; k < 3; k++) { const y = by - 0.03 * h - k * 0.025 * h; c.beginPath(); c.moveTo(back - h, y); c.lineTo(back + h, y); c.stroke(); } }
  if (lit(p)) { c.strokeStyle = "rgba(40,24,12,0.45)"; c.lineWidth = 1.5; for (let k = 0; k < 3; k++) { const x = back + d * (0.015 + k * 0.022) * h; c.beginPath(); c.moveTo(x, nk[1] + 0.04 * h); c.quadraticCurveTo(x - d * 0.01 * h, (nk[1] + by) / 2, x - d * 0.015 * h, by); c.stroke(); } }
  c.restore(); c.restore();
}
function drawRock(c: C2, p: Pal, _u: number, t: number, L: LayerFn) {
  const mi = mist(t), bz = breeze(t), sec2 = t >= R_CE;
  L(0.6); full(c, p, "ro:back", (g) => roBack(g, p), 0.7);
  for (let k = 0; k < 3; k++) bird(c, p, 200 + ((t * 20 + k * 280) % 800), 420 + k * 36, 8, t * 6 + k, DF(p, 3));
  fogBand(c, p, 900, 90, 0.4 * mi, t, 11); fogBand(c, p, 1100, 70, 0.3 * mi, t, 12);
  L(1);
  const br = breathPhase(t), h = RG.h, drape = move(t, ROA + 0.3, R_SE - 0.1, 0, 1);
  if (!sec2) { // villager standing on the ground BEHIND the rock (legs hidden by it), lowering the sarong over the girls
    const vh = Math.round(ADULT * 0.95), vx = RG.x - 0.62 * h, vy = RTOP + 150, rx = RG.x - 0.02 * h, ry = RTOP - h * (0.5 + 0.3 * (1 - drape));
    penduduk(c, p, vx, vy, vh, p.fig, { dir: 1, lean: 0.12 * drape, head: 0.22, gripF: "fist", gripB: "fist", reachF: [rx + 0.2 * h, ry - 0.02 * h], reachB: [rx - 0.04 * h, ry + 0.02 * h], idle: { t, seed: 541, amount: 0.25 } }, { t, seed: 541, act: "stand" });
  }
  full(c, p, "ro:rock", (g) => roRock(g, p));
  for (let k = 0; k < 4; k++) rings(c, p, RK.x - 300 + k * 190, RTOP + 26 + 10 * hs(k, 521), t, 1.6 + 0.4 * k, k, 1.2);
  ant(c, p, RK.x + 200, RTOP + 60, RK.x + 380, RTOP + 160, 9, t, 3); snail(c, p, RK.x - 380, RTOP + 120, 1.3, t);
  // slippers left beside them on the rock, as at dawn
  SL(c, p, RG.x + 210, RTOP + 18, 0.75, 0.25, PINK, PINKD); SL(c, p, RG.x + 262, RTOP + 24, 0.75, 0.55, YEL, YELD);
  const J0 = kanak(c, p, RG.x - h * 0.12, RTOP + 14, h, p.fig, { dir: 1, breath: br, idle: { t, seed: 551, amount: 0.25 } }, { t, act: "cold", wet: 0.6, seed: 1 });
  const J1 = kanak(c, p, RG.x + h * 0.13, RTOP + 18, h, p.fig, { dir: 1, breath: br + 0.9, idle: { t, seed: 552, amount: 0.25 } }, { t, act: "cold", wet: 0.6, seed: 2 });
  cape(c, p, J0, h, sec2 ? 1 : drape, t, "batik", 1); cape(c, p, J1, h, sec2 ? 1 : move(t, ROA + 0.6, R_SE, 0, 1), t, "batik", 2);
  // breath vapour in the cool dawn (synced to the breath SFX)
  const ex = Math.max(0, -Math.sin(br)); if (ex > 0.05) for (const J of [J0, J1]) { c.fillStyle = K(p, `rgba(250,246,236,${0.25 * ex})`, `rgba(150,170,210,${0.18 * ex})`); c.beginPath(); c.ellipse(J.head[0] + 0.12 * h + 20 * ex, J.head[1] + 0.04 * h, 14 + 18 * ex, 8 + 6 * ex, 0, 0, TAU); c.fill(); }
  if (sec2) {
    const kh = Math.round(ADULT * 0.98), kx = RG.x + 0.85 * h, ky = RTOP + 22, reach = settle(t, R_CE, R_CE + 0.6, 0, 1, 0.05);
    shadowAt(c, p, kx, ky, kh * 0.14);
    penyelamat(c, p, kx, ky, kh, p.fig, { dir: -1, posture: "kneel", head: 0.22, gripF: "open", curlF: 0.4, reachF: [J1.sh[0] + 0.12 * h, lerp(J1.sh[1] + 0.3 * h, J1.sh[1] + 0.12 * h, reach)], gripB: "relaxed", reachB: [kx - 0.1 * kh, ky - 0.3 * kh], idle: { t, seed: 561, amount: 0.25 } }, { t, seed: 561, act: "stand" });
  }
  for (let k = 0; k < 6; k++) drip(c, p, 120 + k * 170, RTOP - 600 + 30 * hs(k, 3), 300, t, 1.3 + 0.4 * hs(k, 4), k + 3);
  fogBand(c, p, 1500, 90, 0.2 * mi, t, 13);
  L(1.6); c.save(); c.filter = "blur(9px)"; const fc = K(p, "#120b08", "#02040a");
  leafSpray(c, -30, 1720, 3.4, -0.5, Math.sin(t * 0.7) * bz, 41, fc); leafSpray(c, 1110, 1660, 3.2, -2.6, Math.sin(t * 0.6 + 1) * bz, 42, fc); leafSpray(c, 1120, 140, 2.6, 2.4, Math.sin(t * 0.5) * bz, 43, fc);
  c.restore(); c.filter = "none";
}
const rockLights = (_u: number, t: number): Light[] => [spot(900, 400, 1200, 0.42, DAWN), spot(RG.x, RTOP - 0.4 * RG.h, 420, 0.42 + 0.06 * win(t, R_SE, ROB, 0.5), DAWN), spot(300, 1500, 700, 0.18, DAWN)];

// =================================================================================================
// 4. ASKED (31.71-35.97): later, calm, at home: wooden room, louvre window with the misty hill, the girls wrapped in towels on a mat,
//    the father (kawan) and nenek (mak) kneeling to ask; [sama] cut: from behind the girls toward the window: both point the same way,
//    to the hill. Faces hidden under towels / turned away.
const [ASA, ASB] = SHOT_RANGE("asked");
const A_DI = CUE("ditanya"), A_SA = CUE("sama");
const AFL = 1090; // floor line
function roomBack(g: C2, p: Pal, wide: boolean) {
  const wood = K(p, "#8a6c48", "#0b101c");
  g.fillStyle = wood; g.fillRect(-PAD, -PAD, W + 2 * PAD, H + 2 * PAD);
  if (lit(p)) { g.strokeStyle = "rgba(40,28,14,0.45)"; g.lineWidth = 1.5; for (let x = -PAD; x < W + PAD; x += 34) { g.beginPath(); g.moveTo(x, -PAD); g.lineTo(x, AFL); g.stroke(); } g.strokeStyle = "rgba(255,246,226,0.18)"; for (let x = -PAD + 3; x < W + PAD; x += 34) { g.beginPath(); g.moveTo(x, -PAD); g.lineTo(x, AFL); g.stroke(); } }
  g.fillStyle = K(p, "#5a4630", "#070b15"); g.fillRect(-PAD, 420, W + 2 * PAD, 18); g.fillRect(-PAD, AFL - 30, W + 2 * PAD, 30);
  // window (louvres open) with the hill outside
  const wx = wide ? 80 : 60, wy = 540, ww = wide ? 360 : 640, wh = wide ? 440 : 500;
  const sky = g.createLinearGradient(0, wy, 0, wy + wh); sky.addColorStop(0, K(p, "#e4dcc8", "#1a2236")); sky.addColorStop(1, K(p, "#cfc4a8", "#141c30")); g.fillStyle = sky; g.fillRect(wx, wy, ww, wh);
  g.save(); g.beginPath(); g.rect(wx, wy, ww, wh); g.clip();
  g.fillStyle = K(p, "#a8a08a", "#121a2e"); g.beginPath(); g.moveTo(wx, wy + wh * 0.75); g.quadraticCurveTo(wx + ww * 0.4, wy + wh * 0.6, wx + ww * 0.7, wy + wh * 0.35); g.quadraticCurveTo(wx + ww * 0.85, wy + wh * 0.25, wx + ww, wy + wh * 0.3); g.lineTo(wx + ww, wy + wh); g.lineTo(wx, wy + wh); g.fill();
  g.fillStyle = K(p, "#8a7e66", "#0e1526"); g.beginPath(); g.moveTo(wx, wy + wh * 0.9); g.quadraticCurveTo(wx + ww * 0.5, wy + wh * 0.72, wx + ww, wy + wh * 0.6); g.lineTo(wx + ww, wy + wh); g.lineTo(wx, wy + wh); g.fill();
  for (let k = 0; k < 8; k++) coconut(g, p, wx + k * ww / 7, wy + wh + 10, wh * 0.45, (hs(k, 601) - 0.5) * 0.3, 602 + k, K(p, "#6a6450", "#0a1020"));
  g.fillStyle = K(p, "#9a5a40", "#1a1420"); g.beginPath(); g.ellipse(wx + ww * 0.72, wy + wh * 0.37, ww * 0.03, wh * 0.015, 0, 0, TAU); g.fill(); // the rock, tiny on the hill
  g.restore();
  g.strokeStyle = K(p, "#4a3a26", "#05080f"); g.lineWidth = 14; g.strokeRect(wx, wy, ww, wh); g.lineWidth = 8; g.beginPath(); g.moveTo(wx + ww / 2, wy); g.lineTo(wx + ww / 2, wy + wh); g.stroke();
  g.strokeStyle = K(p, "rgba(70,56,36,0.9)", "rgba(10,14,26,0.9)"); g.lineWidth = Math.max(3, wh * 0.012); for (let k = 1; k < 12; k++) { const y = wy + (k / 12) * wh; g.beginPath(); g.moveTo(wx + 6, y); g.lineTo(wx + ww / 2 - 4, y - 6); g.moveTo(wx + ww / 2 + 4, y); g.lineTo(wx + ww - 6, y - 6); g.stroke(); }
  // curtain, calendar, framed photo shape (blank), wall clock, shelf with a Quran stand + thermos
  g.fillStyle = K(p, "#b88a6a", "#141428"); g.beginPath(); g.moveTo(wx - 30, wy - 30); g.quadraticCurveTo(wx - 10, wy + wh * 0.5, wx - 40, wy + wh + 20); g.lineTo(wx - 70, wy + wh + 20); g.quadraticCurveTo(wx - 40, wy + wh * 0.5, wx - 70, wy - 30); g.fill();
  if (wide) {
    g.fillStyle = K(p, "#ece4d0", "#1a2236"); g.fillRect(560, 560, 110, 150); g.fillStyle = K(p, "#a84a3a", "#2a1a24"); g.fillRect(560, 560, 110, 30); g.strokeStyle = K(p, "rgba(40,30,20,0.5)", "rgba(80,90,120,0.5)"); g.lineWidth = 1; for (let r = 0; r < 5; r++) for (let q = 0; q < 7; q++) g.strokeRect(566 + q * 14, 600 + r * 20, 12, 16);
    g.fillStyle = K(p, "#ece4d0", "#1a2236"); g.beginPath(); g.arc(840, 560, 44, 0, TAU); g.fill(); g.strokeStyle = ink(p); g.lineWidth = 4; g.stroke(); g.lineWidth = 3; g.beginPath(); g.moveTo(840, 560); g.lineTo(840, 530); g.moveTo(840, 560); g.lineTo(862, 570); g.stroke();
    g.fillStyle = K(p, "#5a4630", "#070b15"); g.fillRect(720, 820, 260, 14); g.fillStyle = K(p, "#8a3a2e", "#1a1020"); g.fillRect(740, 760, 34, 60); g.fillStyle = K(p, "#c8c0a8", "#20283a"); g.fillRect(800, 780, 60, 40); g.fillRect(880, 790, 26, 30);
  }
  // floor planks + tikar mat
  g.fillStyle = K(p, "#7a5e3e", "#090e1a"); g.fillRect(-PAD, AFL, W + 2 * PAD, H);
  if (lit(p)) { g.strokeStyle = "rgba(40,28,14,0.4)"; g.lineWidth = 1.5; for (let k = 0; k < 14; k++) { const y = AFL + 10 + k * k * 4; g.beginPath(); g.moveTo(-PAD, y); g.lineTo(W + PAD, y); g.stroke(); } }
  g.fillStyle = K(p, "#c8b088", "#141c2e"); g.beginPath(); g.moveTo(60, AFL + 20); g.lineTo(1020, AFL + 20); g.lineTo(1140, AFL + 360); g.lineTo(-60, AFL + 360); g.closePath(); g.fill();
  g.strokeStyle = K(p, "rgba(110,80,40,0.45)", "rgba(30,40,64,0.6)"); g.lineWidth = 1.5; for (let k = 0; k < 40; k++) { const f = k / 40; g.beginPath(); g.moveTo(lerp(60, 1020, f), AFL + 20); g.lineTo(lerp(-60, 1140, f), AFL + 360); g.stroke(); }
  for (let k = 0; k < 8; k++) { const y = AFL + 20 + k * 45; g.beginPath(); g.moveTo(lerp(60, -60, k / 8), y); g.lineTo(lerp(1020, 1140, k / 8), y); g.stroke(); }
}
const towel = (c: C2, p: Pal, J: Joints, h: number, seed: number, t: number) => cape(c, p, J, h, 1, t, "towel", seed);
function drawAsked(c: C2, p: Pal, _u: number, t: number, L: LayerFn) {
  const wide = t < A_SA;
  L(0.85); full(c, p, wide ? "as:room" : "as:room2", (g) => roomBack(g, p, wide), 0.8);
  // outside the window: drifting mist, a bird, leaves sway
  const wx = wide ? 80 : 60, wy = 540, ww = wide ? 360 : 640, wh = wide ? 440 : 500;
  c.save(); c.beginPath(); c.rect(wx, wy, ww, wh); c.clip(); fogBand(c, p, wy + wh * 0.45, wh * 0.18, 0.35 * mist(t) + 0.15, t, 21, wx - 100, wx + ww + 100); bird(c, p, wx + ((t * 30) % ww), wy + wh * 0.2, 7, t * 6, DF(p, 2)); c.restore();
  L(1);
  const h = RG.h * (wide ? 1.05 : 1.45), br = breathPhase(t);
  if (wide) {
    // dust motes in the window light, cat asleep by the wall, a gecko (cicak) on the wall
    for (let k = 0; k < 14; k++) { const x = 160 + hs(k, 611) * 420 + 20 * Math.sin(t * 0.3 + k), y = 700 + hs(k, 612) * 500 + 14 * Math.sin(t * 0.4 + k * 2); c.fillStyle = K(p, "rgba(255,250,230,0.6)", "rgba(150,170,210,0.3)"); c.fillRect(x, y, 2, 2); }
    c.fillStyle = K(p, "#5a4a3a", "#070b15"); c.beginPath(); c.ellipse(990, AFL - 6, 50, 22, 0, 0, TAU); c.fill(); c.beginPath(); c.arc(1030, AFL - 18, 15, 0, TAU); c.fill(); c.beginPath(); c.moveTo(1022, AFL - 30); c.lineTo(1026, AFL - 44); c.lineTo(1034, AFL - 32); c.fill();
    const gk = ((t * 6) % 300); c.fillStyle = K(p, "#7a6a4a", "#0e1424"); c.beginPath(); c.ellipse(620 + gk * 0.2, 470, 16, 4, 0.1, 0, TAU); c.fill();
    const g0x = 330, gy = AFL + 70;
    const J0 = kanak(c, p, g0x, gy, h, p.fig, { dir: 1, breath: br, idle: { t, seed: 621, amount: 0.3 } }, { t, act: "sit", seed: 1 });
    const J1 = kanak(c, p, g0x + 0.42 * h, gy + 10, h, p.fig, { dir: 1, breath: br + 1, idle: { t, seed: 622, amount: 0.3 } }, { t, act: "sit", seed: 2 });
    towel(c, p, J0, h, 1, t); towel(c, p, J1, h, 2, t);
    const ah = Math.round(ADULT * 0.95), lean = settle(t, A_DI - 0.2, A_DI + 0.5, 0, 1, 0.05);
    kawan(c, p, 800, gy + 30, ah, p.fig, { dir: -1, posture: "kneel", lean: 0.12 * lean, head: 0.2, gripF: "open", curlF: 0.4, reachF: [800 - 0.3 * ah, gy - 0.2 * ah], idle: { t, seed: 631, amount: 0.3 } }, { t, seed: 631, act: "stand" });
    const mh = Math.round(ah * 0.94); mak(c, p, 960, gy - 20, mh, p.fig, { dir: -1, posture: "seiza", head: 0.16, gripF: "relaxed", gripB: "relaxed", reachF: [960 - 0.2 * mh, gy - 20 - 0.2 * mh], reachB: [960 - 0.15 * mh, gy - 20 - 0.19 * mh], idle: { t, seed: 641, amount: 0.4 } }, { t, act: "stand", seed: 641 });
    // a glass of warm Milo steaming on the mat
    c.fillStyle = K(p, "rgba(220,220,210,0.7)", "rgba(40,54,80,0.7)"); c.fillRect(640, gy + 40, 26, 36); c.fillStyle = K(p, "#6a4a2e", "#0e1220"); c.fillRect(642, gy + 48, 22, 26);
    c.strokeStyle = K(p, "rgba(250,246,236,0.5)", "rgba(150,170,210,0.3)"); c.lineWidth = 2; for (let k = 0; k < 3; k++) { const q = ((t * 0.4 + k / 3) % 1); c.globalAlpha = 1 - q; c.beginPath(); c.moveTo(648 + k * 6, gy + 36 - q * 60); c.quadraticCurveTo(656 + k * 6 + 8 * Math.sin(t + k), gy + 20 - q * 60, 650 + k * 6, gy - q * 60); c.stroke(); c.globalAlpha = 1; }
  } else {
    // [sama]: from behind the girls; both turn to the window and point the same way: the hill
    const pt = settle(t, A_SA, A_SA + 0.55, 0, 1, 0.06), gy = AFL + 120;
    for (let k = 0; k < 10; k++) { const x = 140 + hs(k, 651) * 520 + 20 * Math.sin(t * 0.3 + k), y = 640 + hs(k, 652) * 520; c.fillStyle = K(p, "rgba(255,250,230,0.6)", "rgba(150,170,210,0.3)"); c.fillRect(x, y, 2, 2); }
    const xs = [640, 860];
    xs.forEach((x, i) => {
      const J = kanak(c, p, x, gy + i * 14, h, p.fig, { dir: -1, breath: br + i, head: -0.12 * pt, gripF: pt > 0.05 ? "point" : "relaxed", reachF: [x - (0.18 + 0.3 * pt) * h, gy - (0.42 + (0.22 + 0.14 * i) * pt) * h], idle: { t, seed: 661 + i, amount: 0.2 } }, { t, act: "sit", seed: i + 1 });
      towel(c, p, J, h, i + 1, t);
    });
  }
  L(1.6); c.save(); c.filter = "blur(10px)"; c.fillStyle = K(p, "#3a2a1a", "#02040a"); c.fillRect(W - 40, -PAD, 200, H + 2 * PAD); c.restore(); c.filter = "none"; // door frame edge (thin, right)
}
const askedLights = (_u: number, t: number): Light[] => t < A_SA
  ? [spot(260, 760, 700, 0.55, DAWN), cone([260, 600], [520, AFL + 120], 300, 0.4, DAWN, 0.5), spot(800, 1100, 500, 0.25, WARM)]
  : [spot(380, 820, 800, 0.6, DAWN), cone([380, 700], [780, AFL + 260], 360, 0.4, DAWN, 0.55)];

// =================================================================================================
// 5. KAKAK (35.97-39.85, red tint): memory. Dusk, the hill path: the two girls walk hand in hand up the path, seen side/behind; the far
//    girl's other hand is raised up and forward (holdUp 1), as if held by someone taller who is NOT there. Only two pairs of small
//    footprints in the mud. Cut close on the prints; at [kenal] the camera stops on the empty space beside them.
const [KKA, KKB] = SHOT_RANGE("kakak");
const K_KA = CUE("kakak"), K_FP = (CUE("kakak") + CUE("kenal")) / 2 + 0.2, K_KE = CUE("kenal");
const KGY = 1240, KH = Math.round(CHILD * 0.9), KX0 = 170, KSLOPE = 0.16;
const kGround = (x: number) => KGY - (x - KX0) * KSLOPE;
function kkBack(g: C2, p: Pal) {
  const sky = g.createLinearGradient(0, -PAD, 0, 1000); sky.addColorStop(0, K(p, "#a89888", "#0a0e1c")); sky.addColorStop(1, K(p, "#d0b8a0", "#1a1c2e"));
  g.fillStyle = sky; g.fillRect(-PAD, -PAD, W + 2 * PAD, H + 2 * PAD);
  santubong(g, 820, 820, 800, 460, DF(p, 4), 13);
  canopyBand(g, 900, 200, 701, DF(p, 3)); g.fillStyle = DF(p, 3); g.fillRect(-PAD, 890, W + 2 * PAD, 500);
  for (let k = 0; k < 14; k++) rubberTree(g, p, -80 + k * 95 + 30 * hs(k, 702), 1080 - k * 12, 460 + 140 * hs(k, 703), 704 + k, DF(p, 2));
  canopyBand(g, 1110, 160, 705, DF(p, 2));
  // slope ground + the muddy path rising to the right
  g.fillStyle = K(p, "#7a6448", "#080c18"); g.beginPath(); g.moveTo(-PAD, kGround(-PAD) - 80); g.lineTo(W + PAD, kGround(W + PAD) - 80); g.lineTo(W + PAD, H + PAD); g.lineTo(-PAD, H + PAD); g.fill();
  g.fillStyle = K(p, "#a08868", "#10172a"); g.beginPath(); g.moveTo(-PAD, kGround(-PAD) - 34); g.lineTo(W + PAD, kGround(W + PAD) - 34); g.lineTo(W + PAD, kGround(W + PAD) + 40); g.lineTo(-PAD, kGround(-PAD) + 40); g.fill();
  g.strokeStyle = K(p, "rgba(70,50,30,0.4)", "rgba(0,0,0,0.3)"); g.lineWidth = 1.5; for (let k = 0; k < 50; k++) { const x = hs(k, 711) * (W + 2 * PAD) - PAD, y = kGround(x) - 30 + hs(k, 712) * 66; g.beginPath(); g.moveTo(x - 14, y); g.quadraticCurveTo(x, y - 3, x + 14, y + 1); g.stroke(); }
  for (let k = 0; k < 7; k++) { const x = hs(k, 713) * W, y = kGround(x) + 8 + hs(k, 714) * 24; g.fillStyle = K(p, "#c4b8a0", "#1a2236"); g.beginPath(); g.ellipse(x, y, 30, 6, -KSLOPE, 0, TAU); g.fill(); } // puddles
  for (let k = 0; k < 80; k++) { const x = hs(k, 715) * (W + 2 * PAD) - PAD, y = kGround(x) - 40 - hs(k, 716) * 40; tuft(g, x, y, 16 + 20 * hs(k, 717), 5, 0.04, LEAF(p, k), 718 + k, 1.4); }
  for (let k = 0; k < 10; k++) { const x = hs(k, 719) * W, y = kGround(x) - 50; fern(g, x, y, 70 + 50 * hs(k, 720), 0, 721 + k, LEAF(p, k)); }
  // near slope below the path
  g.fillStyle = K(p, "#5e4c36", "#060a14"); g.beginPath(); g.moveTo(-PAD, kGround(-PAD) + 60); g.lineTo(W + PAD, kGround(W + PAD) + 60); g.lineTo(W + PAD, H + PAD); g.lineTo(-PAD, H + PAD); g.fill();
  broadLeaves(g, p, -PAD, W + PAD, kGround(W) + 80, H + PAD, 240, 2, 3.6, 730);
  for (let k = 0; k < 7; k++) fern(g, -60 + k * 200, 1720 + 50 * hs(k, 731), 260 + 60 * hs(k, 732), 0, 733 + k, LEAF(p, k));
  for (let k = 0; k < 30; k++) tuft(g, hs(k, 734) * (W + 2 * PAD) - PAD, 1420 + hs(k, 735) * 420, 24 + 30 * hs(k, 736), 6, 0.05, LEAF(p, k), 737 + k, 2);
}
/** small bare child footprint (sole + 5 toes) pressed in mud */
function kidPrint(c: C2, p: Pal, x: number, y: number, s: number, side: 1 | -1, age: number) {
  const a = clamp(age * 3) * 0.9; if (a <= 0.01) return;
  c.save(); c.globalAlpha *= a; c.translate(x, y); c.rotate(-KSLOPE + 0.06 * side); c.scale(s, s * 0.5);
  c.fillStyle = K(p, "#5a4630", "#04070d"); c.beginPath(); c.ellipse(4, 0, 13, 6, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(-10, 0, 7, 5, 0, 0, TAU); c.fill();
  for (let k = 0; k < 5; k++) { c.beginPath(); c.arc(17 + k * 0.5, -6 + k * 3, 2.4 - k * 0.25, 0, TAU); c.fill(); }
  if (lit(p)) { c.strokeStyle = "rgba(250,240,214,0.55)"; c.lineWidth = 1; c.beginPath(); c.ellipse(4, 0, 14, 7, 0, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); }
  c.restore();
}
const KST = 0.7, KGAP = 0.2, KOFF = [0, 0.55]; // [near girl, far girl (a step behind, leg phase +0.55 as in kanakPair)]
function kkWalker(t: number) {
  const ph = walkPhase(t) ?? (TAU * (t - KKA)) / 0.85, x = KX0 + walkDistance(ph, KH, { age: "child", stride: KST });
  return { x, y: kGround(x), ph };
}
function drawKakak(c: C2, p: Pal, _u: number, t: number, L: LayerFn) {
  const mi = mist(t), bz = breeze(t);
  L(0.7); full(c, p, "kk:back", (g) => kkBack(g, p), 0.7);
  for (let k = 0; k < 3; k++) bird(c, p, 300 + ((t * 18 + k * 260) % 700), 380 + k * 34, 8, t * 5 + k, DF(p, 3));
  fogBand(c, p, 960, 90, 0.45 * mi, t, 31);
  L(1);
  for (let k = 0; k < 10; k++) firefly(c, p, 100 + hs(k, 741) * 900, 900 + hs(k, 742) * 200 + 10 * Math.sin(t + k), t, k + 40, 0.6);
  // footprints: only the two girls' (from the real foot plants: every landing since the walk started)
  const w = kkWalker(t), Ls = strideLength(KH, { age: "child", stride: KST });
  for (let i = 0; i < 2; i++) {
    const off = KOFF[i], Hh = i ? KH * 0.97 : KH, x0 = KX0 - (i ? KGAP * KH : 0), dz = i ? -0.012 * KH - 10 : 0;
    for (let n = -6; n < 40; n++) for (const leg of ["F", "B"] as const) {
      const lp = TAU * (n + (leg === "B" ? 0.5 : 0)), base = lp - off * 1; if (base > w.ph) continue;
      const fp = footPlant(lp + 1e-3, Hh, { age: "child", stride: KST }), q = leg === "F" ? fp.F : fp.B;
      const gx = x0 + q.ground - (Ls * off) / TAU + 0.04 * KH; if (gx < -PAD || gx > W + PAD) continue;
      kidPrint(c, p, gx, kGround(gx) + dz + (leg === "F" ? -3 : 3), KH * 0.0042, leg === "F" ? 1 : -1, (w.ph - base) / TAU + 0.4);
    }
  }
  // the girls hand in hand (side view, a step apart, heads small); holdUp = the near girl's free hand raised, held by no one
  kanakPair(c, p, w.x, w.y, KH, p.fig, { dir: 1, walk: w.ph, stride: KST, idle: { t, seed: 751, amount: 0.2 } }, { t, holdUp: 1, seeds: [1, 2], gap: KGAP });
  // the empty space where a taller hand would be: a faint mist curl, nothing else
  const hx = w.x + 0.42 * KH, hy = w.y - 0.95 * KH, still = win(t, K_KE, KKB + 0.5, 0.6);
  c.save(); c.globalAlpha *= 0.25 + 0.25 * still; fogBand(c, p, hy, 50, 0.3, t * 0.5, 33, hx - 120, hx + 260); c.restore();
  fogBand(c, p, kGround(600) + 30, 60, 0.3 * mi, t, 34);
  L(1.6); c.save(); c.filter = "blur(9px)"; const fc = K(p, "#120b08", "#02040a");
  leafSpray(c, -30, 1720, 3.4, -0.5, Math.sin(t * 0.7) * bz, 51, fc); leafSpray(c, 1120, 120, 2.6, 2.4, Math.sin(t * 0.5) * bz, 53, fc);
  c.restore(); c.filter = "none";
}
const kakakLights = (_u: number, t: number): Light[] => { const w = kkWalker(t); return [spot(900, 500, 1100, 0.38, DUSK), spot(w.x + 0.1 * KH, w.y - 0.5 * KH, 380, 0.35, DUSK), spot(w.x + 0.42 * KH, w.y - 0.95 * KH, 200, 0.12 + 0.08 * win(t, K_KE, KKB, 0.6), DAWN)]; };
const kakakCam = (u: number, t: number) => {
  void u; const w = kkWalker(Math.min(t, K_KE));
  if (t >= K_FP && t < K_KE) { const wk = kkWalker(K_FP), fx = wk.x - 1.05 * KH; return { z: 2.3, cx: fx, cy: kGround(fx) - 0.02 * KH, rot: 0 }; } // close on the prints only (the girls already out of frame ahead) // close on the footprints (feet only)
  if (t >= K_KE) { const w2 = kkWalker(K_KE); return { z: move(t, K_KE, KKB, 1.18, 1.2), cx: w2.x + 0.25 * KH, cy: w2.y - 0.55 * KH, rot: 0 }; }
  return { z: move(t, KKA, K_FP, 1.12, 1.16), cx: w.x + 0.2 * KH, cy: w.y - 0.5 * KH, rot: 0 };
};

// =================================================================================================
// 6. QUESTION (39.85-42.38): back to the hook composition: the two pairs of slippers on Batu Merah in dawn mist, slow push-in with the
//    heartbeat; it ENDS on the hook's frame-0 framing (loop). If scenesA exports drawSlippersRock(c, p, t, L) (+ optional HOOK_CAM0),
//    it is used so the composition is pixel-identical; otherwise the local stand-in below draws the same idea.
const [QUA, QUB] = SHOT_RANGE("question");
// LOOP: the A agent's hook frame-0 composition (drawSlippersRock + hookLights + HOOK_CAM0 + HOOK_AMB) is reused as is, so the last
// frame of "question" equals frame 0 of "hook" (u = 0, wide = 0 at the end).
const { drawSlippersRock, hookLights, HOOK_CAM0, HOOK_AMB } = SA;
const qz = (t: number) => move(t, QUA, QUB - 0.12, 0, 1); // 0 = wider at the shot start, 1 = hook frame-0 framing
const QS = { x: 540, y: 930 }; // slipper pairs centre (subject zone y 760-1100)
function qBack(g: C2, p: Pal) {
  const sky = g.createLinearGradient(0, -PAD, 0, 900); sky.addColorStop(0, K(p, "#b8b0a0", "#0c1222")); sky.addColorStop(1, K(p, "#ddd2bc", "#1c2438"));
  g.fillStyle = sky; g.fillRect(-PAD, -PAD, W + 2 * PAD, H + 2 * PAD);
  canopyBand(g, 640, 260, 801, DF(p, 3)); g.fillStyle = DF(p, 3); g.fillRect(-PAD, 630, W + 2 * PAD, 300);
  for (let k = 0; k < 10; k++) rubberTree(g, p, -60 + k * 130, 760, 480 + 120 * hs(k, 802), 803 + k, DF(p, 2));
  for (let k = 0; k < 8; k++) fern(g, -40 + k * 160, 780 + 20 * hs(k, 804), 120 + 40 * hs(k, 805), 0, 806 + k, DF(p, 1));
}
function qRock(g: C2, p: Pal) {
  // the rock top fills the lower half: a broad wet laterite surface, slightly curved
  g.fillStyle = K(p, "#9a5a40", "#1a1420"); g.beginPath(); g.moveTo(-PAD, 880); g.quadraticCurveTo(540, 760, W + PAD, 870); g.lineTo(W + PAD, H + PAD); g.lineTo(-PAD, H + PAD); g.fill();
  g.strokeStyle = ink(p); g.lineWidth = 3; g.beginPath(); g.moveTo(-PAD, 880); g.quadraticCurveTo(540, 760, W + PAD, 870); g.stroke();
  const sh = g.createLinearGradient(0, 800, 0, H); sh.addColorStop(0, K(p, "rgba(255,236,210,0.18)", "rgba(80,90,130,0.15)")); sh.addColorStop(1, K(p, "rgba(40,16,8,0.4)", "rgba(0,0,0,0.5)")); g.fillStyle = sh; g.fillRect(-PAD, 780, W + 2 * PAD, H);
  g.fillStyle = K(p, "rgba(70,30,18,0.35)", "rgba(0,0,0,0.3)"); for (let k = 0; k < 160; k++) { const x = hs(k, 811) * (W + 2 * PAD) - PAD, y = 840 + hs(k, 812) * 1100; g.beginPath(); g.ellipse(x, y, 2 + 6 * hs(k, 813) * (y / 1200), 1 + 2 * hs(k, 814), 0, 0, TAU); g.fill(); }
  g.strokeStyle = ink(p); g.lineWidth = 2; for (let k = 0; k < 6; k++) { let cx = hs(k, 815) * W, cy = 900 + hs(k, 816) * 600; g.beginPath(); g.moveTo(cx, cy); for (let j = 0; j < 7; j++) { cx += (hs(j + k * 9, 817) - 0.5) * 80; cy += 30; g.lineTo(cx, cy); } g.stroke(); }
  g.fillStyle = K(p, "#5e6838", "#08101c"); for (let k = 0; k < 9; k++) { g.beginPath(); g.ellipse(hs(k, 818) * W, 880 + hs(k, 819) * 700, 50 + 40 * hs(k, 820), 10 + 6 * hs(k, 821), 0, 0, TAU); g.fill(); } // moss patches
  for (let k = 0; k < 4; k++) { g.fillStyle = K(p, "rgba(220,214,196,0.75)", "rgba(40,54,80,0.7)"); g.beginPath(); g.ellipse(160 + k * 260, 1080 + 120 * hs(k, 822), 60, 9, 0, 0, TAU); g.fill(); } // rain pools
  for (let k = 0; k < 5; k++) fern(g, -80 + k * 300, 1820, 280 + 60 * hs(k, 823), 0, 824 + k, LEAF(p, k));
}
function drawSlippersLocal(c: C2, p: Pal, t: number, L: LayerFn) {
  const mi = mist(t), bz = breeze(t);
  L(0.7); full(c, p, "qu:back", (g) => qBack(g, p), 0.7);
  fogBand(c, p, 700, 110, 0.55 * mi, t, 41);
  L(1); full(c, p, "qu:rock", (g) => qRock(g, p));
  for (let k = 0; k < 4; k++) rings(c, p, 160 + k * 260, 1080 + 120 * hs(k, 822), t, 0.9 + 0.3 * k, k, 1.6);
  const sw = Math.sin(t * 1.7) * (0.6 + 0.4 * bz);
  SL(c, p, QS.x - 150, QS.y + 10, 1.5, -0.35, PINK, PINKD, sw); SL(c, p, QS.x - 60, QS.y + 24, 1.5, -0.12, PINK, PINKD, sw * 0.6);
  SL(c, p, QS.x + 70, QS.y + 18, 1.5, 0.18, YEL, YELD, -sw * 0.5); SL(c, p, QS.x + 165, QS.y + 4, 1.5, 0.42, YEL, YELD, -sw);
  snail(c, p, 860, 1180, 1.6, t); ant(c, p, 120, 1250, 360, 1150, 8, t, 5);
  rain(c, p, t, 40, -100, W + 100, -PAD, H + PAD, 0.3, 40, 0.1);
  splashes(c, p, t, 14, 40, W - 40, 900, 500, 11);
  fogBand(c, p, 1300, 90, 0.25 * mi, t, 42);
  L(1.6); c.save(); c.filter = "blur(9px)"; const fc = K(p, "#120b08", "#02040a");
  leafSpray(c, -30, 1720, 3.4, -0.5, Math.sin(t * 0.7) * bz, 61, fc); leafSpray(c, 1120, 140, 2.6, 2.4, Math.sin(t * 0.5) * bz, 63, fc);
  c.restore(); c.filter = "none";
}
function drawQuestion(c: C2, p: Pal, _u: number, t: number, L: LayerFn) { drawSlippersRock(c, p, L, t, 0); }
const questionLights = (_u: number, t: number): Light[] => hookLights(t, 1 - qz(t)).map((l) => (l.k === "spot" && l.i > 0.6 ? { ...l, i: l.i + 0.06 * heartPulse(t) } : l));
const questionCam = (_u: number, t: number) => { const e = HOOK_CAM0, q = qz(t); return { z: lerp(1.3, e.z, q * q) + 0.01 * heartPulse(t) * (1 - q), cx: lerp(550, e.cx, q), cy: lerp(980, e.cy, q), rot: 0 }; };
void drawSlippersLocal; void QS;

// ================================================================= assembly
const [ENA, ENB] = SHOT_RANGE("end");
export const SHOTS_B: Shot[] = [
  { name: "search", a: SEA, b: SEB, draw: drawSearch, lights: searchLights, dust: 0.35,
    amb: (_u, t) => [0.28, 0.2, 0.12, 0.1][seSec(t)],
    cam: cuts([{ a: SEA, z0: 1.05, z1: 1.1, cx0: 460, cy0: 900, cx1: 560 }, { a: S_BO, z0: 1.06, z1: 1.1, cx0: 520, cy0: 960, cx1: 580 }, { a: S_HU, z0: 1.08, z1: 1.12, cx0: 540, cy0: 980 }, { a: S_WA, z0: 1.12, z1: 1.2, cx0: 560, cy0: 920, cy1: 900 }], SEB) },
  { name: "found", a: FOA, b: FOB, draw: drawFound, lights: foundLights, dust: 0.4,
    amb: (_u, t) => (foSec(t) < 2 ? 0.34 : 0.55),
    cam: (u, t) => {
      if (t >= F_3K) return { z: move(t, F_3K, FOB, 1.0, 1.05), cx: 540, cy: 900, rot: 0 };
      if (t >= F_JU) return { z: move(t, F_JU, F_3K, 1.06, 1.12), cx: 640, cy: move(t, F_JU, F_3K, 860, 820), rot: 0 };
      const m = foClimber(0, t, F_JU); void u; return { z: move(t, FOA, F_JU, 1.06, 1.1), cx: move(t, FOA, F_JU, m.x + 120, m.x + 200), cy: m.y - 120, rot: 0 };
    } },
  { name: "rock", a: ROA, b: ROB, draw: drawRock, lights: rockLights, dust: 0.35,
    amb: () => 0.3,
    cam: cuts([{ a: ROA, z0: 1.06, z1: 1.12, cx0: 520, cy0: 980, cx1: 560, cy1: 960 }, { a: R_CE, z0: 1.24, z1: 1.28, cx0: 640, cy0: 980, cx1: 660 }], ROB) },
  { name: "asked", a: ASA, b: ASB, draw: drawAsked, lights: askedLights, dust: 0.45,
    amb: () => 0.32,
    cam: cuts([{ a: ASA, z0: 1.04, z1: 1.1, cx0: 540, cy0: 1000, cx1: 600, cy1: 1000 }, { a: A_SA, z0: 1.06, z1: 1.12, cx0: 560, cy0: 960, cx1: 500, cy1: 940 }], ASB) },
  { name: "kakak", a: KKA, b: KKB, draw: drawKakak, lights: kakakLights, dust: 0.3, tint: "red",
    amb: () => 0.26, cam: kakakCam },
  { name: "question", a: QUA, b: QUB, draw: drawQuestion, lights: questionLights, dust: 0.3,
    amb: (_u, t) => HOOK_AMB + 0.06 * (1 - qz(t)), cam: questionCam },
  { name: "end", a: ENA, b: ENB, draw: (c) => { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = "#000"; c.fillRect(0, 0, W, H); c.restore(); }, lights: () => [], amb: () => 0, cam: () => ({ z: 1.04, cx: 540, cy: 960, rot: 0 }) },
];
void HEADLAMP; void LAMP; void K_KA;
void slipper;
