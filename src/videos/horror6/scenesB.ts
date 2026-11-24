// Horror6 "Suara dari Gaung" shots B: bomba, silence, rope, found, haul, trail, end (true story, documentary; calm, smooth, synced).
// Static scenery is painted ONCE per pass into cached offscreen canvases; only living details are drawn per frame.
// People come from ./cast (hiker, bomba, torchConeOf, headlampCone). Props (FRT truck, rope system, anchor, harness) live here.
// All times from timeline.json (SHOT_RANGE / CUE / breathPhase / cricketsOn / mist).
import { C2, Pal } from "../horror1/paint";
import { Shot, Light, SHOT_RANGE, CUE, move, settle, breathPhase, breeze, flick, cricketsOn, mist, W, H, SIZE, DUSK, HEADLAMP, MOON, TORCH, BEACON } from "./types";
import { lit, fogBand, fg, hash, clamp, lerp, rcut } from "./kit";
import { hiker, bomba, torchConeOf, headlampCone, SidePose, Joints } from "./cast";
import { sideJoints } from "../horror2/rig";

const TAU = Math.PI * 2;
type P2 = [number, number];
const K = (p: Pal, l: string, d: string) => (lit(p) ? l : d);
const ink = (p: Pal) => (lit(p) ? p.ink : "#04070d");
const sm = (x: number) => { const v = clamp(x); return v * v * (3 - 2 * v); };

// ================= static cache (per key + pass) =================
const CACHE = new Map<string, HTMLCanvasElement>();
function cached(c: C2, p: Pal, key: string, x: number, y: number, w: number, h: number, paint: (g: C2) => void, alpha = 1) {
  const k = key + ":" + p.mode; let cv = CACHE.get(k);
  if (!cv) { cv = document.createElement("canvas"); cv.width = Math.ceil(w); cv.height = Math.ceil(h); const g = cv.getContext("2d")!; g.translate(-x, -y); g.lineCap = "round"; g.lineJoin = "round"; paint(g); CACHE.set(k, cv); }
  if (alpha <= 0.003) return;
  const a0 = c.globalAlpha; c.globalAlpha = a0 * alpha; c.drawImage(cv, x, y); c.globalAlpha = a0;
}
function glow(c: C2, p: Pal, x: number, y: number, r: number, rgb: string, a: number) {
  if (lit(p) || a <= 0.003) return;
  const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${rgb},${clamp(a)})`); g.addColorStop(1, `rgba(${rgb},0)`);
  c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r);
}
function fogSheet(c: C2, p: Pal, y0: number, y1: number, a: number, x0 = -400, x1 = W + 400) {
  const col = lit(p) ? "214,206,188" : "64,80,108";
  const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, `rgba(${col},0)`); g.addColorStop(0.5, `rgba(${col},${clamp(a)})`); g.addColorStop(1, `rgba(${col},0)`);
  c.fillStyle = g; c.fillRect(x0, y0, x1 - x0, y1 - y0);
}
const DF = (p: Pal, k: number) => lit(p) ? ["#1c140e", "#3a3024", "#5e5242", "#857a66", "#aaa08a"][k] : ["#03050a", "#060a13", "#0a101d", "#0e1628", "#131d33"][k];

// ================= nature helpers =================
function fern(c: C2, x: number, y: number, len: number, ang: number, bend: number, col: string, seed = 0, lw = 0) {
  c.save(); c.translate(x, y); c.rotate(ang); c.fillStyle = col; c.strokeStyle = col; c.lineCap = "round";
  const pt = (f: number): P2 => [bend * len * f * f, -len * f];
  c.lineWidth = lw || Math.max(1.2, len * 0.02);
  c.beginPath(); c.moveTo(0, 0); for (let i = 1; i <= 12; i++) { const q = pt(i / 12); c.lineTo(q[0], q[1]); } c.stroke();
  for (let i = 1; i < 11; i++) {
    const f = i / 11, q = pt(f), a = Math.atan2(-len, 2 * bend * len * f), lf = len * 0.2 * (1 - f * 0.75) * (0.85 + 0.3 * hash(seed + i));
    for (const s of [-1, 1]) { c.save(); c.translate(q[0], q[1]); c.rotate(a + s * 1.15); c.beginPath(); c.ellipse(lf * 0.5, 0, lf * 0.5, Math.max(1, lf * 0.17), 0, 0, TAU); c.fill(); c.restore(); }
  }
  c.restore();
}
function tuft(c: C2, x: number, y: number, h: number, n: number, sway: number, col: string, seed = 0, lw = 2) {
  c.strokeStyle = col; c.lineCap = "round";
  for (let i = 0; i < n; i++) {
    const hh = h * (0.55 + 0.45 * hash(seed + i * 1.3)), sp = (hash(seed + i * 2.7) - 0.5) * 1.1, bx = x + (i - n / 2) * 1.8;
    c.lineWidth = lw * (0.7 + 0.5 * hash(seed + i)); c.beginPath(); c.moveTo(bx, y);
    c.quadraticCurveTo(bx + sp * hh * 0.3, y - hh * 0.6, bx + sp * hh * 0.7 + sway * hh, y - hh); c.stroke();
  }
}
function moss(c: C2, p: Pal, x: number, y: number, r: number, seed: number, squash = 0.5) {
  c.fillStyle = K(p, "#6f7a4c", "#0a1220"); c.beginPath(); c.ellipse(x, y, r, r * squash, 0, 0, TAU); c.fill();
  c.fillStyle = K(p, "#8e9a62", "#0e1828");
  for (let i = 0; i < 7; i++) { const a = hash(seed + i) * TAU, d = Math.sqrt(hash(seed + i * 3.3)) * r * 0.8; c.beginPath(); c.arc(x + Math.cos(a) * d, y + Math.sin(a) * d * squash, r * (0.16 + 0.14 * hash(seed + i * 5.1)), 0, TAU); c.fill(); }
  if (lit(p)) { c.fillStyle = "rgba(244,240,205,0.6)"; for (let i = 0; i < 5; i++) { const a = hash(seed + i * 7) * TAU, d = hash(seed + i * 9) * r * 0.75; c.fillRect(x + Math.cos(a) * d, y + Math.sin(a) * d * squash, 1.8, 1.8); } }
}
function lichen(c: C2, p: Pal, x: number, y: number, r: number, seed: number) {
  c.fillStyle = K(p, "rgba(226,226,196,0.75)", "rgba(40,54,78,0.6)");
  for (let i = 0; i < 6; i++) { const a = hash(seed + i) * TAU, d = hash(seed + i * 2.1) * r; c.beginPath(); c.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, r * (0.18 + 0.2 * hash(seed + i * 4.3)), 0, TAU); c.fill(); }
}
function litter(c: C2, p: Pal, x0: number, y0: number, w: number, h: number, n: number, seed: number, s = 1, persp = 0) {
  const cols = lit(p) ? ["#8e7150", "#a48a5e", "#6f5a3c", "#b9a070", "#7a6a48"] : ["#0a0f1b", "#0c1220", "#080c16", "#0e1424", "#0b101c"];
  for (let i = 0; i < n; i++) {
    const fx = hash(seed + i * 1.17), fy = hash(seed + i * 2.31), x = x0 + fx * w, y = y0 + fy * h;
    const sc = s * (persp ? 0.45 + persp * fy : 1) * (0.7 + 0.6 * hash(seed + i * 3.7)), a = hash(seed + i * 4.9) * TAU;
    c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = cols[i % 5];
    c.beginPath(); c.moveTo(-9 * sc, 0); c.quadraticCurveTo(0, -4 * sc, 9 * sc, 0); c.quadraticCurveTo(0, 4 * sc, -9 * sc, 0); c.fill(); c.restore();
  }
}
/** pine needles (fallen, short dark strokes in pairs) */
function needles(c: C2, p: Pal, x0: number, y0: number, w: number, h: number, n: number, seed: number, s = 1) {
  c.strokeStyle = K(p, "rgba(96,70,44,0.7)", "rgba(8,12,22,0.8)"); c.lineWidth = Math.max(0.8, s); c.beginPath();
  for (let i = 0; i < n; i++) { const x = x0 + hash(seed + i * 1.9) * w, y = y0 + hash(seed + i * 2.7) * h, a = hash(seed + i * 3.3) * TAU, L = 7 * s * (0.6 + 0.6 * hash(i)); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L * 0.5); c.moveTo(x, y); c.lineTo(x + Math.cos(a + 0.3) * L, y + Math.sin(a + 0.3) * L * 0.5); }
  c.stroke();
}
function pebble(c: C2, p: Pal, x: number, y: number, r: number, seed: number) {
  c.fillStyle = K(p, "#a39a88", "#0e1422"); c.beginPath(); c.ellipse(x, y, r, r * 0.62, hash(seed) * 0.6 - 0.3, 0, TAU); c.fill();
  c.strokeStyle = ink(p); c.lineWidth = 1.2; c.stroke();
  if (lit(p)) { c.fillStyle = "rgba(255,250,235,0.5)"; c.beginPath(); c.ellipse(x - r * 0.3, y - r * 0.22, r * 0.3, r * 0.14, -0.3, 0, TAU); c.fill(); }
}
function pineCone(c: C2, p: Pal, x: number, y: number, s: number, a: number) {
  c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = K(p, "#6a4a2c", "#070b15"); c.beginPath(); c.ellipse(0, 0, s, s * 0.55, 0, 0, TAU); c.fill();
  c.strokeStyle = ink(p); c.lineWidth = 1; c.beginPath(); for (let k = -2; k <= 2; k++) { c.moveTo(k * s * 0.35, -s * 0.5); c.lineTo(k * s * 0.35 + s * 0.2, s * 0.5); } c.stroke(); c.restore();
}
function twig(c: C2, p: Pal, x: number, y: number, len: number, ang: number, seed: number, w = 3) {
  c.strokeStyle = K(p, "#5a4630", "#060a12"); c.lineCap = "round"; c.lineWidth = w;
  const ex = x + Math.cos(ang) * len, ey = y + Math.sin(ang) * len;
  c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo((x + ex) / 2 + (hash(seed) - 0.5) * len * 0.2, (y + ey) / 2 + (hash(seed + 1) - 0.5) * len * 0.2, ex, ey); c.stroke();
  c.lineWidth = w * 0.6;
  for (let k = 0; k < 2; k++) { const f = 0.3 + 0.35 * k, bx = lerp(x, ex, f), by = lerp(y, ey, f), ba = ang + (k ? -0.7 : 0.6); c.beginPath(); c.moveTo(bx, by); c.lineTo(bx + Math.cos(ba) * len * 0.25, by + Math.sin(ba) * len * 0.25); c.stroke(); }
}
function mushroom(c: C2, p: Pal, x: number, y: number, s: number, seed: number, tilt = 0) {
  c.save(); c.translate(x, y); c.rotate(tilt);
  c.fillStyle = K(p, "#e9dcc0", "#141c2e"); c.fillRect(-s * 0.09, -s * 0.7, s * 0.18, s * 0.7);
  c.fillStyle = K(p, "#c9a878", "#121a2c"); c.beginPath(); c.ellipse(0, -s * 0.68, s * 0.45, s * 0.3, 0, Math.PI, 0); c.closePath(); c.fill();
  c.strokeStyle = ink(p); c.lineWidth = 1.2; c.stroke();
  if (lit(p)) { c.fillStyle = "rgba(250,244,226,0.8)"; for (let k = 0; k < 3; k++) { c.beginPath(); c.arc((hash(seed + k) - 0.5) * s * 0.5, -s * 0.8, s * 0.045, 0, TAU); c.fill(); } }
  c.restore();
}
function beetle(c: C2, p: Pal, x: number, y: number, ang: number, s: number, t: number, moving = 1) {
  c.save(); c.translate(x, y); c.rotate(ang); c.fillStyle = ink(p); c.strokeStyle = ink(p); c.lineWidth = Math.max(1, s * 0.09);
  for (let k = -1; k <= 1; k++) for (const sd of [-1, 1]) { const ph = moving * Math.sin(t * 7 + k * 2 + (sd > 0 ? Math.PI : 0)) * s * 0.12; c.beginPath(); c.moveTo(k * s * 0.3, 0); c.lineTo(k * s * 0.3 + ph + k * s * 0.1, sd * s * 0.55); c.stroke(); }
  c.beginPath(); c.ellipse(0, 0, s * 0.5, s * 0.32, 0, 0, TAU); c.fill(); c.beginPath(); c.arc(s * 0.55, 0, s * 0.16, 0, TAU); c.fill();
  if (lit(p)) { c.strokeStyle = "rgba(255,250,230,0.6)"; c.lineWidth = 1; c.beginPath(); c.moveTo(-s * 0.45, 0); c.lineTo(s * 0.4, 0); c.stroke(); }
  c.restore();
}
function web(c: C2, p: Pal, cx: number, cy: number, r: number, t: number, seed: number, sway = 0) {
  c.save(); c.translate(cx, cy); c.strokeStyle = K(p, "rgba(250,246,230,0.6)", "rgba(90,110,150,0.28)"); c.lineWidth = 0.9;
  for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU + hash(seed + i) * 0.2; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * r, Math.sin(a) * r + sway); c.stroke(); }
  c.beginPath(); for (let k = 0; k < 80; k++) { const f = k / 80, a = f * TAU * 6, rr = r * (0.12 + 0.85 * f); const xx = Math.cos(a) * rr, yy = Math.sin(a) * rr + sway * f; k ? c.lineTo(xx, yy) : c.moveTo(xx, yy); } c.stroke();
  c.fillStyle = ink(p); c.beginPath(); c.arc(0, 0, r * 0.06, 0, TAU); c.fill(); c.beginPath(); c.arc(0, r * 0.08, r * 0.045, 0, TAU); c.fill();
  if (lit(p)) for (let k = 0; k < 14; k++) {
    const a = hash(seed + k * 3.1) * TAU, rr = r * (0.2 + 0.75 * hash(seed + k * 1.7)), tw = 0.4 + 0.6 * Math.max(0, Math.sin(t * 1.4 + k * 2.3));
    c.fillStyle = `rgba(255,255,250,${0.85 * tw})`; c.beginPath(); c.arc(Math.cos(a) * rr, Math.sin(a) * rr + (sway * rr) / r, 1.2 + 1.2 * tw, 0, TAU); c.fill();
  }
  c.restore();
}
function drip(c: C2, p: Pal, x: number, y0: number, y1: number, t: number, period: number, seed: number, s = 1) {
  const ph = ((((t + hash(seed) * period) % period) + period) % period) / period;
  c.fillStyle = K(p, "rgba(236,242,246,0.9)", "rgba(120,140,180,0.55)");
  if (ph < 0.78) { const g = ph / 0.78; c.beginPath(); c.ellipse(x, y0 + 2 * s * g, 1.5 * s * (0.5 + g * 0.6), 2.3 * s * (0.5 + g * 0.7), 0, 0, TAU); c.fill(); }
  else { const f = (ph - 0.78) / 0.22, yy = y0 + (y1 - y0) * f * f; c.beginPath(); c.ellipse(x, yy, 1.3 * s, 3.4 * s, 0, 0, TAU); c.fill(); }
}
function moth(c: C2, p: Pal, x: number, y: number, s: number, flap: number) {
  c.fillStyle = K(p, "#5a4a38", "#1a2236");
  for (const sd of [-1, 1]) { c.beginPath(); c.ellipse(x + sd * s * 0.5, y, s * 0.55, s * (0.25 + 0.3 * Math.abs(flap)), sd * 0.4, 0, TAU); c.fill(); }
  c.fillStyle = ink(p); c.beginPath(); c.ellipse(x, y, s * 0.12, s * 0.35, 0, 0, TAU); c.fill();
}
function firefly(c: C2, p: Pal, x: number, y: number, on: number) {
  if (on <= 0.02) return;
  c.fillStyle = K(p, `rgba(255,246,190,${on})`, `rgba(230,255,170,${0.85 * on})`); c.beginPath(); c.arc(x, y, 2.2, 0, TAU); c.fill();
  glow(c, p, x, y, 14, "200,255,150", 0.35 * on);
}
function bird(c: C2, p: Pal, x: number, y: number, s: number, flap: number, col?: string) {
  const f = Math.sin(flap); c.strokeStyle = col ?? ink(p); c.lineWidth = Math.max(1.2, s * 0.14); c.lineCap = "round";
  c.beginPath(); c.moveTo(x - s, y - s * 0.5 * f); c.quadraticCurveTo(x - s * 0.45, y - s * 0.35 - s * 0.2 * f, x, y); c.quadraticCurveTo(x + s * 0.45, y - s * 0.35 - s * 0.2 * f, x + s, y - s * 0.5 * f); c.stroke();
}
function bat(c: C2, p: Pal, x: number, y: number, s: number, flap: number) {
  const f = Math.sin(flap); c.fillStyle = ink(p);
  c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x - s * 0.5, y - s * 0.6 * f, x - s, y - s * 0.15 * f); c.lineTo(x - s * 0.7, y + s * 0.1); c.lineTo(x - s * 0.45, y + s * 0.02); c.lineTo(x - s * 0.25, y + s * 0.15);
  c.lineTo(x, y + s * 0.12); c.lineTo(x + s * 0.25, y + s * 0.15); c.lineTo(x + s * 0.45, y + s * 0.02); c.lineTo(x + s * 0.7, y + s * 0.1); c.lineTo(x + s, y - s * 0.15 * f); c.quadraticCurveTo(x + s * 0.5, y - s * 0.6 * f, x, y); c.fill();
}
function frog(c: C2, p: Pal, x: number, y: number, s: number, t: number, seed: number) {
  c.fillStyle = ink(p); c.beginPath(); c.ellipse(x, y, s, s * 0.55, 0, 0, TAU); c.fill(); c.beginPath(); c.arc(x + s * 0.75, y - s * 0.3, s * 0.38, 0, TAU); c.fill();
  c.beginPath(); c.arc(x + s * 0.85, y - s * 0.62, s * 0.14, 0, TAU); c.fill();
  const th = cricketsOn(t) * Math.max(0, Math.sin(t * 5 + seed)); if (th > 0.05) { c.fillStyle = K(p, "rgba(236,226,196,0.8)", "rgba(60,74,100,0.7)"); c.beginPath(); c.arc(x + s * 0.9, y - s * 0.05, s * 0.32 * th, 0, TAU); c.fill(); }
}
function snail(c: C2, p: Pal, x: number, y: number, s: number, ang: number) {
  c.save(); c.translate(x, y); c.rotate(ang);
  c.fillStyle = K(p, "#9a9070", "#0e1422"); c.beginPath(); c.ellipse(0, s * 0.25, s * 0.9, s * 0.18, 0, 0, TAU); c.fill();
  c.fillStyle = K(p, "#8a6a42", "#0c1220"); c.beginPath(); c.arc(-s * 0.1, -s * 0.05, s * 0.45, 0, TAU); c.fill(); c.strokeStyle = ink(p); c.lineWidth = 1.1; c.stroke();
  c.beginPath(); for (let k = 0; k < 26; k++) { const a = k * 0.5, r = s * 0.4 * (1 - k / 28); const xx = -s * 0.1 + Math.cos(a) * r, yy = -s * 0.05 + Math.sin(a) * r; k ? c.lineTo(xx, yy) : c.moveTo(xx, yy); } c.stroke();
  c.beginPath(); c.moveTo(s * 0.75, s * 0.15); c.lineTo(s * 1.0, -s * 0.25); c.stroke(); c.restore();
}
function rootLine(c: C2, pts: P2[], w0: number, w1: number, col: string) {
  c.strokeStyle = col; c.lineCap = "round";
  for (let i = 0; i < pts.length - 1; i++) { c.lineWidth = lerp(w0, w1, i / (pts.length - 1)); c.beginPath(); c.moveTo(pts[i][0], pts[i][1]); c.lineTo(pts[i + 1][0], pts[i + 1][1]); c.stroke(); }
}
/** hanging roots / vines from an edge */
function hangRoots(c: C2, p: Pal, x0: number, x1: number, yAt: (x: number) => number, n: number, len: number, seed: number, sway = 0) {
  c.strokeStyle = K(p, "#5a4630", "#060a12"); c.lineCap = "round";
  for (let k = 0; k < n; k++) { const x = lerp(x0, x1, hash(seed + k * 1.3)), y = yAt(x), L = len * (0.4 + 0.6 * hash(seed + k * 2.1)); c.lineWidth = 1.2 + 1.8 * hash(seed + k);
    c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 10 + sway * 6, y + L * 0.5, x + (hash(seed + k * 3) - 0.5) * 30 + sway * 12, y + L); c.stroke(); }
}
/** montane pine (planted pines at Padang Tok Sheikh): tapered trunk, tiered drooping branches with needle clumps */
function pine(g: C2, p: Pal, x: number, y: number, h: number, fill: string, seed: number, sway = 0, hi = 0) {
  const lean = (hash(seed * 1.3) - 0.5) * 0.08;
  const at = (f: number): P2 => [x + lean * h * f + sway * h * 0.025 * f * f, y - h * f];
  g.fillStyle = fill; g.strokeStyle = fill; g.lineCap = "round";
  const w0 = Math.max(1.5, h * 0.022), top = at(1), mid = at(0.5);
  g.beginPath(); g.moveTo(x - w0, y); g.quadraticCurveTo(mid[0] - w0 * 0.6, mid[1], top[0], top[1]); g.quadraticCurveTo(mid[0] + w0 * 0.6, mid[1], x + w0, y); g.closePath(); g.fill();
  const n = h > 220 ? 11 : 7;
  for (let i = 0; i < n; i++) {
    const f = 0.38 + 0.6 * (i / (n - 1)), [bx, by] = at(f), span = h * (0.06 + 0.17 * (1 - f)) * (0.75 + 0.5 * hash(seed + i * 1.7));
    for (const s of [-1, 1]) {
      if (hash(seed + i * 2.9 + s * 0.7) < 0.22) continue;
      const ex = bx + s * span, ey = by + span * (0.18 + 0.2 * hash(seed + i + s)) + sway * span * 0.05 * s;
      g.lineWidth = Math.max(1, h * 0.005); g.beginPath(); g.moveTo(bx, by); g.quadraticCurveTo(bx + s * span * 0.5, by - span * 0.08, ex, ey); g.stroke();
      for (let k = 0; k < 3; k++) {
        const q = 0.45 + 0.27 * k, px = lerp(bx, ex, q), py = lerp(by, ey, q) - span * 0.05;
        g.beginPath(); g.ellipse(px, py, span * (0.16 + 0.06 * k), span * 0.09 + h * 0.006, s * 0.15, 0, TAU); g.fill();
      }
      if (hi > 0 && lit(p) && h > 120) { g.strokeStyle = `rgba(240,232,210,${0.35 * hi})`; g.lineWidth = 1; g.beginPath(); for (let k = 0; k < 6; k++) { const q = 0.5 + 0.08 * k, px = lerp(bx, ex, q), py = lerp(by, ey, q) - span * 0.12; g.moveTo(px, py); g.lineTo(px + s * 4, py - 5); } g.stroke(); g.strokeStyle = fill; }
    }
  }
  g.beginPath(); g.ellipse(top[0], top[1] + h * 0.02, h * 0.025, h * 0.05, 0, 0, TAU); g.fill();
}
/** low montane shrub / bracken mass */
function shrub(g: C2, x: number, y: number, w: number, h: number, fill: string, seed: number) {
  g.fillStyle = fill;
  for (let k = 0; k < 9; k++) { const fx = (hash(seed + k) - 0.5) * w, r = h * (0.35 + 0.3 * hash(seed + k * 2)); g.beginPath(); g.ellipse(x + fx, y - r * 0.8, r * 1.1, r, 0, 0, TAU); g.fill(); }
}
function boulder(g: C2, p: Pal, x: number, y: number, w: number, h: number, seed: number, fill?: string) {
  const pts: P2[] = []; for (let k = 0; k < 12; k++) { const a = Math.PI + (k / 11) * Math.PI, r = 0.85 + 0.22 * hash(seed + k); pts.push([x + Math.cos(a) * w * r, y + Math.sin(a) * h * r]); }
  pts.push([x + w, y + 8], [x - w, y + 8]);
  rcut(g, p, pts, 4, seed, fill ?? K(p, "#948a78", "#0d1320"), { edge: 2.5, hatch: 0.55, dir: 0.6, seed, bbox: [x - w, y - h * 1.1, 2 * w, h * 1.2] });
  for (let k = 0; k < 5; k++) lichen(g, p, x + (hash(seed + k) - 0.5) * w * 1.2, y - hash(seed + k * 2) * h * 0.8, 5 + 7 * hash(k), seed + k);
  moss(g, p, x - w * 0.2, y - h * 0.88, w * 0.3, seed + 5, 0.3);
}
/** rock wall texture inside a clip: strata, cracks, moss, lichen, ferns in cracks */
function rockTexture(g: C2, p: Pal, x0: number, y0: number, w: number, h: number, seed: number, slope = 0.1) {
  g.strokeStyle = K(p, "rgba(22,14,10,0.3)", "rgba(0,0,0,0.4)");
  for (let k = 0; k < h / 46; k++) { const yy = y0 + k * 46 + 10 * hash(seed + k); g.lineWidth = 1 + 2 * hash(k + seed); g.beginPath(); for (let x = x0; x <= x0 + w; x += 30) { const v = yy + (x - x0) * slope + 7 * Math.sin(x * 0.03 + k); x === x0 ? g.moveTo(x, v) : g.lineTo(x, v); } g.stroke(); }
  g.lineWidth = 1.5; for (let k = 0; k < h / 70; k++) { const x = x0 + hash(seed + k * 1.1) * w, y = y0 + hash(seed + k * 2.3) * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 8, y + 30); g.lineTo(x + 3, y + 62); g.lineTo(x + 14, y + 96); g.stroke(); }
  for (let k = 0; k < h / 60; k++) moss(g, p, x0 + hash(seed + k * 5) * w, y0 + hash(seed + k * 7) * h, 8 + 12 * hash(k + seed), seed + k * 17, 0.4);
  for (let k = 0; k < h / 50; k++) lichen(g, p, x0 + hash(seed + k * 9) * w, y0 + hash(seed + k * 11) * h, 5 + 6 * hash(k), seed + k * 3);
}

// ================= props (mine) =================
/** FRT (fire rescue tender) of BBP Guar Chempedak, side view. X = rear world x, dir -1 = cab on the left. hh = total height (≈ 3.1 m) */
const frtGeom = (X: number, y: number, hh: number, dir: 1 | -1) => {
  const s = hh / 3.1, len = 8 * s, xc = len - 2.6 * s, wx = (lx: number) => X + dir * lx;
  return { s, len, front: wx(len), beacon: [wx(xc + 1.25 * s), y - 3.0 * s] as P2, lamp: [wx(len + 0.02 * s), y - 1.34 * s] as P2, exhaust: [wx(2.3 * s), y - 0.9 * s] as P2, domes: [wx(xc + 0.75 * s), wx(xc + 1.75 * s)], domeY: y - 2.85 * s - 0.2 * s, wx };
};
function frt(g: C2, p: Pal, X: number, y: number, hh: number, dir: 1 | -1) {
  const s = hh / 3.1, len = 8 * s, xf = len, xc = xf - 2.6 * s;
  const red = K(p, "#b23a2c", "#170c14"), red2 = K(p, "#7e261e", "#10080f"), wht = K(p, "#ece3cc", "#222b40"), chrome = K(p, "#d8d2c2", "#2a3550"), tyre = K(p, "#1c1612", "#020306"), glass = K(p, "#b7a49a", "#16223a");
  const txt = (str: string, x: number, yy: number, px: number, font: string) => { g.save(); g.translate(x, yy); g.scale(dir, 1); g.font = `bold ${Math.round(px)}px ${font}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = wht; g.fillText(str, 0, 0); g.restore(); };
  g.save(); g.translate(X, 0); g.scale(dir, 1);
  g.fillStyle = K(p, "rgba(40,20,10,0.35)", "rgba(0,0,0,0.5)"); g.beginPath(); g.ellipse(len / 2, y + 2, len * 0.55, 0.22 * s, 0, 0, TAU); g.fill();
  g.fillStyle = K(p, "#2a221c", "#04060c"); g.fillRect(0.2 * s, y - 1.12 * s, len - 0.4 * s, 0.26 * s);
  g.fillStyle = K(p, "#3a3a34", "#05070d"); g.fillRect(0.5 * s, y - 1.38 * s, 4.2 * s, 0.2 * s);
  // body + lettering band
  g.fillStyle = red; g.fillRect(0, y - 3.0 * s, xc, 1.75 * s); g.strokeStyle = ink(p); g.lineWidth = 2; g.strokeRect(0, y - 3.0 * s, xc, 1.75 * s);
  g.fillStyle = red2; g.fillRect(0.1 * s, y - 2.95 * s, xc - 0.2 * s, 0.55 * s);
  txt("B O M B A", xc * 0.5, y - 2.66 * s, 0.44 * s, "Impact, 'Arial Black', sans-serif");
  txt("BBP GUAR CHEMPEDAK", xc * 0.5, y - 2.31 * s, 0.16 * s, "'Courier New', monospace");
  for (const bx of [0.25 * s, 1.95 * s, 3.65 * s]) {
    const bw = 1.55 * s; g.fillStyle = K(p, "#c9c2b0", "#1a2236"); g.fillRect(bx, y - 2.2 * s, bw, 0.95 * s);
    g.strokeStyle = K(p, "rgba(30,20,14,0.55)", "rgba(0,0,0,0.5)"); g.lineWidth = 1; g.beginPath(); for (let k = 1; k < 12; k++) { const yy = y - 2.2 * s + k * 0.08 * s; g.moveTo(bx, yy); g.lineTo(bx + bw, yy); } g.stroke();
    g.strokeStyle = ink(p); g.lineWidth = 1.5; g.strokeRect(bx, y - 2.2 * s, bw, 0.95 * s);
  }
  for (let k = 0; k < 18; k++) { g.fillStyle = k % 2 ? K(p, "#e0b640", "#2c2a2a") : K(p, "#c0392b", "#1a0c14"); g.fillRect(k * (xc / 18), y - 1.24 * s, xc / 18 + 0.5, 0.2 * s); }
  // roof ladder + hose reel
  g.strokeStyle = K(p, "#c8c0ae", "#26304a"); g.lineWidth = Math.max(1.5, 0.05 * s); const ly = y - 3.0 * s;
  g.beginPath(); g.moveTo(-0.2 * s, ly - 0.16 * s); g.lineTo(xc + 0.5 * s, ly - 0.16 * s); g.moveTo(-0.2 * s, ly - 0.34 * s); g.lineTo(xc + 0.5 * s, ly - 0.34 * s); for (let k = 0; k < 20; k++) { const xx = -0.1 * s + k * 0.27 * s; g.moveTo(xx, ly - 0.16 * s); g.lineTo(xx, ly - 0.34 * s); } g.stroke();
  // cab
  const ct = y - 2.85 * s; g.fillStyle = red; g.beginPath(); g.moveTo(xc + 0.06 * s, y - 0.95 * s); g.lineTo(xc + 0.06 * s, ct); g.lineTo(xf - 0.55 * s, ct); g.lineTo(xf - 0.08 * s, y - 1.95 * s); g.lineTo(xf, y - 0.95 * s); g.closePath(); g.fill(); g.strokeStyle = ink(p); g.lineWidth = 2; g.stroke();
  g.fillStyle = glass; g.fillRect(xc + 0.25 * s, ct + 0.2 * s, 0.85 * s, 0.62 * s); g.beginPath(); g.moveTo(xc + 1.25 * s, ct + 0.2 * s); g.lineTo(xf - 0.62 * s, ct + 0.2 * s); g.lineTo(xf - 0.3 * s, ct + 0.82 * s); g.lineTo(xc + 1.25 * s, ct + 0.82 * s); g.closePath(); g.fill();
  if (lit(p)) { g.strokeStyle = "rgba(255,246,230,0.6)"; g.lineWidth = 2; g.beginPath(); g.moveTo(xc + 0.35 * s, ct + 0.75 * s); g.lineTo(xc + 0.7 * s, ct + 0.28 * s); g.stroke(); }
  g.strokeStyle = ink(p); g.lineWidth = 1.5; g.beginPath(); g.moveTo(xc + 1.18 * s, ct + 0.1 * s); g.lineTo(xc + 1.18 * s, y - 1.0 * s); g.stroke();
  g.fillStyle = K(p, "#e0b640", "#2c2a2a"); g.beginPath(); g.arc(xc + 1.75 * s, y - 1.55 * s, 0.2 * s, 0, TAU); g.fill();
  for (let k = 0; k < 7; k++) { g.fillStyle = k % 2 ? K(p, "#e0b640", "#2c2a2a") : K(p, "#c0392b", "#1a0c14"); g.fillRect(xc + 0.06 * s + k * ((xf - xc - 0.1 * s) / 7), y - 1.24 * s, (xf - xc - 0.1 * s) / 7 + 0.5, 0.2 * s); }
  g.fillStyle = ink(p); g.fillRect(xf + 0.02 * s, ct + 0.26 * s, 0.07 * s, 0.32 * s); g.fillRect(xc + 0.5 * s, ct - 0.1 * s, 1.5 * s, 0.1 * s);
  g.fillStyle = K(p, "#8a8478", "#0d1424"); g.fillRect(xf - 0.1 * s, y - 1.05 * s, 0.25 * s, 0.35 * s);
  g.fillStyle = K(p, "#f4ecd8", "#2a3550"); g.fillRect(xf - 0.05 * s, y - 1.45 * s, 0.1 * s, 0.22 * s);
  for (const ax of [1.55 * s, 2.9 * s, xf - 1.3 * s]) {
    g.fillStyle = K(p, "#2a1c16", "#03050a"); g.beginPath(); g.arc(ax, y - 0.5 * s, 0.62 * s, Math.PI, 0); g.fill();
    g.fillStyle = tyre; g.beginPath(); g.arc(ax, y - 0.5 * s, 0.5 * s, 0, TAU); g.fill();
    g.fillStyle = chrome; g.beginPath(); g.arc(ax, y - 0.5 * s, 0.24 * s, 0, TAU); g.fill();
  }
  g.restore();
}
/** body/sit harness over a rig figure: waist belt, leg loop, (chest straps), belay device + carabiner. Returns the attachment points */
function harness(c: C2, p: Pal, J: Joints, chest: boolean, device: boolean) {
  const u = J.u, d = J.d, hip = J.hip, sh = J.sh, ax = [sh[0] - hip[0], sh[1] - hip[1]], L = Math.hypot(ax[0], ax[1]) || 1, ux = ax[0] / L, uy = ax[1] / L, nx = -uy, ny = ux;
  const web = K(p, "#d8c040", "#1c1a24"), web2 = K(p, "#2a2a2a", "#05070c");
  const band = (cx: number, cy: number, half: number, w: number, col: string) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = "butt"; c.beginPath(); c.moveTo(cx - nx * half, cy - ny * half); c.lineTo(cx + nx * half, cy + ny * half); c.stroke(); c.lineCap = "round"; };
  const bc: P2 = [hip[0] + ux * 0.05 * u, hip[1] + uy * 0.05 * u];
  band(bc[0], bc[1], 0.075 * u, 0.026 * u, web);
  if (lit(p)) band(bc[0], bc[1], 0.075 * u, 0.006 * u, "rgba(40,30,10,0.6)");
  // leg loop around the near thigh
  const kn = J.LB.k, tq: P2 = [lerp(hip[0], kn[0], 0.22), lerp(hip[1], kn[1], 0.22)], tl = Math.hypot(kn[0] - hip[0], kn[1] - hip[1]) || 1, tnx = -(kn[1] - hip[1]) / tl, tny = (kn[0] - hip[0]) / tl;
  c.strokeStyle = web; c.lineWidth = 0.02 * u; c.beginPath(); c.moveTo(tq[0] - tnx * 0.065 * u, tq[1] - tny * 0.065 * u); c.lineTo(tq[0] + tnx * 0.065 * u, tq[1] + tny * 0.065 * u); c.stroke();
  // belay loop to the front
  const front: P2 = [bc[0] + d * 0.085 * u, bc[1] + 0.012 * u];
  c.strokeStyle = web2; c.lineWidth = 0.012 * u; c.beginPath(); c.moveTo(bc[0] + d * 0.06 * u, bc[1]); c.quadraticCurveTo(front[0], front[1] + 0.02 * u, front[0] - d * 0.01 * u, front[1]); c.stroke();
  let attach: P2 = front;
  if (chest) {
    const sc: P2 = [lerp(sh[0], hip[0], 0.28) + d * 0.075 * u, lerp(sh[1], hip[1], 0.28)];
    c.strokeStyle = web; c.lineWidth = 0.022 * u; c.beginPath(); c.moveTo(sh[0] - d * 0.02 * u, sh[1] - 0.02 * u); c.quadraticCurveTo(sh[0] + d * 0.07 * u, sh[1] + 0.02 * u, sc[0], sc[1]); c.lineTo(bc[0] + d * 0.06 * u, bc[1]); c.stroke();
    band(sc[0] - d * 0.035 * u, sc[1], 0.05 * u, 0.02 * u, web);
    attach = [sc[0] + d * 0.012 * u, sc[1] - 0.01 * u];
  }
  // carabiner + figure-8 descender
  c.strokeStyle = K(p, "#c8c4b8", "#2a3550"); c.lineWidth = Math.max(1.5, 0.006 * u);
  c.beginPath(); c.ellipse(attach[0], attach[1], 0.014 * u, 0.022 * u, 0.3 * d, 0, TAU); c.stroke();
  if (device) { c.lineWidth = Math.max(2, 0.009 * u); c.beginPath(); c.arc(attach[0] + d * 0.006 * u, attach[1] - 0.03 * u, 0.012 * u, 0, TAU); c.stroke(); c.beginPath(); c.arc(attach[0] + d * 0.006 * u, attach[1] - 0.058 * u, 0.019 * u, 0, TAU); c.stroke(); }
  return { attach, dev: [attach[0] + d * 0.006 * u, attach[1] - 0.058 * u] as P2 };
}
/** kernmantle rope along a polyline, with a woven lit pattern; sag = curve */
function rope(c: C2, p: Pal, pts: P2[], w: number, marks = 0) {
  c.strokeStyle = K(p, "#d8743a", "#1a1420"); c.lineWidth = w; c.lineCap = "round"; c.lineJoin = "round";
  c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke();
  if (lit(p)) { c.strokeStyle = "rgba(40,20,10,0.55)"; c.lineWidth = Math.max(0.8, w * 0.3); c.setLineDash([w * 1.2, w * 1.4]); c.lineDashOffset = -marks; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); c.setLineDash([]); c.lineDashOffset = 0; }
}
const bez = (a: P2, b: P2, cpt: P2, n = 14): P2[] => { const r: P2[] = []; for (let i = 0; i <= n; i++) { const f = i / n; r.push([(1 - f) * (1 - f) * a[0] + 2 * (1 - f) * f * cpt[0] + f * f * b[0], (1 - f) * (1 - f) * a[1] + 2 * (1 - f) * f * cpt[1] + f * f * b[1]]); } return r; };
/** small headlamp unit on a helmet at the cone origin */
function lampUnit(c: C2, p: Pal, x: number, y: number, u: number, on: number) {
  c.fillStyle = K(p, "#2a2a2a", "#05070c"); c.fillRect(x - 0.012 * u, y - 0.009 * u, 0.02 * u, 0.018 * u);
  c.fillStyle = K(p, "#fffbe8", `rgba(240,246,255,${0.4 + 0.5 * on})`); c.beginPath(); c.arc(x + 0.002 * u, y, 0.006 * u, 0, TAU); c.fill();
  glow(c, p, x, y, 0.05 * u, "240,246,255", 0.5 * on);
}
function ropeCoil(c: C2, p: Pal, x: number, y: number, rx: number, ry: number, n: number, tilt = 0) {
  c.strokeStyle = K(p, "#d8743a", "#1a1420"); c.lineWidth = Math.max(1.5, rx * 0.09);
  for (let k = 0; k < n; k++) { c.beginPath(); c.ellipse(x + k * rx * 0.05, y + k * ry * 0.03, rx * (1 - k * 0.04), ry, tilt, 0, TAU); c.stroke(); }
}
function ropeBag(g: C2, p: Pal, x: number, y: number, s: number) {
  g.fillStyle = K(p, "#b23a2c", "#140c14"); g.beginPath(); g.ellipse(x, y - s * 0.1, s * 0.38, s * 0.1, 0, 0, TAU); g.fill(); g.fillRect(x - s * 0.38, y - s * 0.75, s * 0.76, s * 0.65); g.beginPath(); g.ellipse(x, y - s * 0.75, s * 0.38, s * 0.1, 0, 0, TAU); g.fill();
  g.strokeStyle = ink(p); g.lineWidth = 1.5; g.strokeRect(x - s * 0.38, y - s * 0.75, s * 0.76, s * 0.65);
  g.fillStyle = K(p, "#e0d8c0", "#222b40"); g.fillRect(x - s * 0.38, y - s * 0.45, s * 0.76, s * 0.07);
  g.strokeStyle = K(p, "#d8743a", "#1a1420"); g.lineWidth = s * 0.05; g.beginPath(); g.moveTo(x, y - s * 0.8); g.quadraticCurveTo(x + s * 0.25, y - s * 1.05, x + s * 0.5, y - s * 0.2); g.stroke();
}
function stretcher(g: C2, p: Pal, x: number, y: number, L: number) {
  const hh = L * 0.12; g.strokeStyle = K(p, "#c9c2b0", "#26304a"); g.lineWidth = Math.max(1.5, L * 0.012);
  g.beginPath(); g.moveTo(x, y - hh); g.quadraticCurveTo(x - L * 0.04, y, x + L * 0.05, y); g.lineTo(x + L * 0.95, y); g.quadraticCurveTo(x + L * 1.04, y, x + L, y - hh); g.lineTo(x, y - hh); g.stroke();
  g.lineWidth = 1; g.beginPath(); for (let k = 1; k < 16; k++) { const xx = x + (k / 16) * L; g.moveTo(xx, y - hh); g.lineTo(xx, y); } g.stroke();
  g.fillStyle = K(p, "#d8c040", "#1c1a24"); for (let k = 0; k < 3; k++) g.fillRect(x + L * (0.2 + 0.3 * k), y - hh - 2, L * 0.03, hh + 4);
}
function aidBox(g: C2, p: Pal, x: number, y: number, s: number) {
  g.fillStyle = K(p, "#e8e0c8", "#1a2236"); g.fillRect(x - s / 2, y - s * 0.6, s, s * 0.6); g.strokeStyle = ink(p); g.lineWidth = 1.5; g.strokeRect(x - s / 2, y - s * 0.6, s, s * 0.6);
  g.fillStyle = K(p, "#c0392b", "#1a0c14"); g.fillRect(x - s * 0.06, y - s * 0.5, s * 0.12, s * 0.4); g.fillRect(x - s * 0.2, y - s * 0.36, s * 0.4, s * 0.12);
  g.fillStyle = ink(p); g.fillRect(x - s * 0.15, y - s * 0.66, s * 0.3, s * 0.06);
}
function owl(c: C2, p: Pal, x: number, y: number, s: number, turn: number, t: number) {
  c.fillStyle = ink(p); c.beginPath(); c.ellipse(x, y, s * 0.42, s * 0.6, 0, 0, TAU); c.fill();
  const hx = x + turn * s * 0.08; c.beginPath(); c.arc(hx, y - s * 0.62, s * 0.34, 0, TAU); c.fill();
  c.beginPath(); c.moveTo(hx - s * 0.28, y - s * 0.8); c.lineTo(hx - s * 0.2, y - s * 1.08); c.lineTo(hx - s * 0.08, y - s * 0.88); c.moveTo(hx + s * 0.28, y - s * 0.8); c.lineTo(hx + s * 0.2, y - s * 1.08); c.lineTo(hx + s * 0.08, y - s * 0.88); c.fill();
  const blink = Math.sin(t * 0.7) > 0.97 ? 0.2 : 1;
  c.fillStyle = K(p, "#e8c860", "rgba(220,200,120,0.75)"); for (const sd of [-1, 1]) { c.beginPath(); c.ellipse(hx + sd * s * 0.13 + turn * s * 0.08, y - s * 0.64, s * 0.07, s * 0.07 * blink, 0, 0, TAU); c.fill(); }
  c.strokeStyle = ink(p); c.lineWidth = Math.max(1, s * 0.06); c.beginPath(); c.moveTo(x - s * 0.15, y + s * 0.58); c.lineTo(x - s * 0.2, y + s * 0.72); c.moveTo(x + s * 0.15, y + s * 0.58); c.lineTo(x + s * 0.2, y + s * 0.72); c.stroke();
}
function nightSky(g: C2, p: Pal, y0: number, y1: number, seed: number) {
  const gr = g.createLinearGradient(0, y0, 0, y1);
  if (lit(p)) { gr.addColorStop(0, "#6e6a78"); gr.addColorStop(1, "#b8b0a0"); } else { gr.addColorStop(0, "#060914"); gr.addColorStop(1, "#18223a"); }
  g.fillStyle = gr; g.fillRect(-400, y0, W + 800, y1 - y0);
  g.fillStyle = K(p, "rgba(255,250,235,0.8)", "rgba(200,215,255,0.7)"); for (let k = 0; k < 90; k++) { const x = hash(seed + k * 1.7) * (W + 600) - 300, y = y0 + hash(seed + k * 2.9) * (y1 - y0) * 0.7; g.fillRect(x, y, 1.6, 1.6); }
}
function clouds(c: C2, p: Pal, t: number, y0: number, n: number, seed: number, a = 0.4) {
  for (let k = 0; k < n; k++) { const x = ((k * 260 + t * (5 + 2 * k) + seed * 31) % (W + 700)) - 350, y = y0 + k * 60 + 20 * hash(seed + k); c.fillStyle = K(p, `rgba(200,196,186,${a})`, `rgba(34,44,70,${a + 0.1})`); c.beginPath(); c.ellipse(x, y, 200 + 70 * hash(k + seed), 14 + 6 * hash(k * 2 + seed), -0.02, 0, TAU); c.fill(); }
}
const JC = new Map<string, Joints>();
/** headlamp lens position of a rig figure (origin of headlampCone) */
const lampAt = (J: Joints) => { const l = headlampCone(J, 10, 10, 1); return l.k === "cone" ? { ox: l.ox, oy: l.oy } : { ox: J.head[0], oy: J.head[1] }; };

// ======================================================================
// 1. BOMBA: night. The FRT truck parked behind the pines (beacon, headlights through the trunks); the team walks to the rim;
//    [memanggil] the caller cups his hands into the black ravine; beams probe the dark.
// ======================================================================
const [boA, boB] = SHOT_RANGE("bomba");
const BOMC = CUE("bomba"), SAM = CUE("sampai"), MEM = CUE("memanggil");
const BO_HZ = 690;
const boH = (y: number) => (0.8 * SIZE.wide * (y - BO_HZ)) / (1100 - BO_HZ); // team stands a few metres back: heads stay below y 560
const BO_EDGE: P2[] = [[560, 846], [528, 880], [500, 930], [486, 975], [462, 1025], [446, 1080], [420, 1150], [396, 1240], [362, 1360], [326, 1500], [290, 1650], [250, 1800], [214, 1990]];
const boEdgeX = (y: number) => { for (let i = 0; i < BO_EDGE.length - 1; i++) { const [x0, y0] = BO_EDGE[i], [x1, y1] = BO_EDGE[i + 1]; if (y <= y1) return lerp(x0, x1, clamp((y - y0) / (y1 - y0))); } return 214; };
const BO_TR = { X: 1250, y: 878, hh: 232, dir: -1 as const }, BG = frtGeom(BO_TR.X, BO_TR.y, BO_TR.hh, BO_TR.dir);
type BW = { id: string; x0: number; y0: number; x1: number; y1: number; a: number; b: number; seed: number };
const BO_W: BW[] = [
  { id: "t2", x0: 1050, y0: 892, x1: 850, y1: 950, a: BOMC + 0.75, b: SAM + 1.3, seed: 33 },
  { id: "t1", x0: 905, y0: 896, x1: 545, y1: 1010, a: BOMC + 0.35, b: SAM + 1.25, seed: 31 },
  { id: "c", x0: 985, y0: 902, x1: 680, y1: 1078, a: BOMC + 0.1, b: SAM + 1.05, seed: 32 },
  { id: "t3", x0: 1270, y0: 1128, x1: 930, y1: 1128, a: SAM, b: SAM + 2.4, seed: 34 },
];
function boState(w: BW, t: number) {
  const f = move(t, w.a, w.b, 0, 1), x = lerp(w.x0, w.x1, f), y = lerp(w.y0, w.y1, f), h = boH(y);
  const D = Math.hypot(w.x1 - w.x0, w.y1 - w.y0), hm = boH((w.y0 + w.y1) / 2), nC = Math.round(D / (0.69 * hm * 0.8)) + 0.25;
  const walking = f > 0.001 && f < 0.999, spd = sm(Math.min((t - w.a) / 0.6, (w.b - t) / 0.9));
  return { x, y, h, walk: walking ? TAU * nC * f : undefined, stride: 0.8 * (0.35 + 0.65 * spd) };
}
const boCall = (t: number) => settle(t, MEM - 0.45, MEM + 0.1, 0, 1, 0.05) * (1 - move(t, MEM + 2.1, MEM + 2.8, 0, 1));
function boPose(w: BW, S: ReturnType<typeof boState>, t: number): SidePose {
  const arr = move(t, w.b - 0.3, w.b + 0.9, 0, 1), sw = Math.sin((t - boA) * 0.42 + w.seed);
  const base: SidePose = { dir: -1, walk: S.walk, stride: S.stride, idle: { t, seed: w.seed, amount: S.walk === undefined ? 0.6 : 0.3 } };
  if (w.id === "c") {
    const kc = boCall(t), listen = move(t, MEM + 2.2, MEM + 3.0, 0, 1);
    const pose: SidePose = { ...base, head: lerp(0.1, 0.32, arr) - 0.08 * kc + 0.06 * listen, lean: 0.04 + 0.12 * kc + 0.05 * listen,
      jaw: 0.75 * (clamp((t - MEM) / 0.12) * clamp((MEM + 0.7 - t) / 0.15) + clamp((t - MEM - 1.05) / 0.12) * clamp((MEM + 1.8 - t) / 0.15)) };
    if (kc > 0.001) {
      const J0 = sideJoints(S.x, S.y + 0.02 * S.h, S.h, pose), h = S.h, mx = J0.head[0] - 0.075 * h, my = J0.head[1] + 0.045 * h;
      pose.reachF = [lerp(J0.AF.ha[0], mx - 0.035 * h, kc), lerp(J0.AF.ha[1], my - 0.005 * h, kc)];
      pose.reachB = [lerp(J0.AB.ha[0], mx - 0.03 * h, kc), lerp(J0.AB.ha[1], my + 0.03 * h, kc)]; pose.gripF = "open"; pose.gripB = "open";
    }
    return pose;
  }
  const aim: P2 = w.id === "t1" ? [1.02 + 0.1 * sw, 0.12] : w.id === "t2" ? [0.92 + 0.1 * sw, 0.16] : [0.8 + 0.08 * sw, 0.22];
  return { ...base, armF: [lerp(0.45, aim[0], arr), lerp(0.35, aim[1], arr)], head: lerp(0.08, 0.28, arr), lean: 0.03 + 0.04 * arr };
}
function boSky(g: C2, p: Pal) {
  nightSky(g, p, -300, 900, 11);
  // far ridge across the ravine (the opposite slope of Gunung Jerai) with pine tops
  const f4 = DF(p, 4), f3 = DF(p, 3);
  g.fillStyle = f4; g.beginPath(); g.moveTo(-400, 760); for (let x = -400; x <= W + 400; x += 40) g.lineTo(x, 735 - 60 * Math.sin((x + 300) * 0.0032) + 10 * Math.sin(x * 0.02)); g.lineTo(W + 400, 2000); g.lineTo(-400, 2000); g.closePath(); g.fill();
  for (let k = 0; k < 46; k++) { const x = -350 + k * 34 + 12 * hash(k), y = 742 - 60 * Math.sin((x + 300) * 0.0032) + 8; pine(g, p, x, y, 40 + 24 * hash(k * 3), f4, 400 + k); }
  // the far cliff face below the opposite rim (navy, strata), fading into the black ravine
  g.save(); g.beginPath(); g.rect(-400, 770, 1000, 1300); g.clip();
  g.fillStyle = f3; g.fillRect(-400, 770, 1000, 1300); rockTexture(g, p, -400, 800, 1000, 1200, 21, -0.05);
  const fade = g.createLinearGradient(0, 900, 0, 1900); fade.addColorStop(0, "rgba(0,0,0,0)"); fade.addColorStop(1, K(p, "rgba(40,30,20,0.85)", "rgba(0,0,0,0.9)")); g.fillStyle = fade; g.fillRect(-400, 900, 1000, 1100);
  for (let k = 0; k < 10; k++) fern(g, -300 + k * 95, 830 + 90 * hash(k * 3), 50 + 30 * hash(k), (hash(k) - 0.5) * 1.6, 0.3, f4, k * 7);
  g.restore();
}
function boForest(g: C2, p: Pal, front: boolean) {
  const f1 = DF(p, 1), f2 = DF(p, 2);
  if (!front) {
    for (let k = 0; k < 18; k++) { const x = 560 + k * 52 + 20 * hash(k * 7), y = 868 + 10 * hash(k); pine(g, p, x, y, 300 + 160 * hash(k * 2), f2, 500 + k, 0, 0.5); }
    for (let k = 0; k < 14; k++) shrub(g, 560 + k * 64, 884, 60, 30, f2, k * 9);
    frt(g, p, BO_TR.X, BO_TR.y, BO_TR.hh, BO_TR.dir);
    // 4x4 behind the truck's tail (only the bonnet shows) + traffic cone
    g.fillStyle = K(p, "#e8e0cc", "#141c2e"); g.fillRect(1235, 822, 160, 46); g.fillStyle = ink(p); g.beginPath(); g.arc(1270, 870, 14, 0, TAU); g.fill();
    g.fillStyle = K(p, "#d8602a", "#1a0c14"); g.beginPath(); g.moveTo(590, 884); g.lineTo(597, 856); g.lineTo(604, 884); g.closePath(); g.fill();
  } else {
    // nearer trunks in front of the truck (the lights come THROUGH the trees)
    for (const [x, h, sd] of [[600, 560, 1], [742, 620, 2], [905, 590, 3], [1030, 640, 4], [1160, 600, 5]] as [number, number, number][]) pine(g, p, x, 890, h, f1, 600 + sd, 0, 1);
    for (let k = 0; k < 10; k++) tuft(g, 560 + k * 60, 892, 26 + 16 * hash(k), 7, 0.05, f1, k + 70, 1.6);
  }
}
function boGround(g: C2, p: Pal) {
  const poly: P2[] = [...BO_EDGE, [1400, 1990], [1400, 842], [560, 842]];
  const gr = g.createLinearGradient(0, 840, 0, 1990); gr.addColorStop(0, K(p, "#5e5a40", "#070b15")); gr.addColorStop(1, K(p, "#7a6a4a", "#05080f"));
  g.save(); g.beginPath(); poly.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fillStyle = gr; g.fill(); g.clip();
  // trodden path from the truck to the rim
  g.fillStyle = K(p, "rgba(150,126,90,0.5)", "rgba(20,26,40,0.55)"); g.beginPath(); g.moveTo(1010, 880); g.quadraticCurveTo(820, 980, 560, 1160); g.lineTo(700, 1180); g.quadraticCurveTo(900, 990, 1080, 885); g.closePath(); g.fill();
  litter(g, p, 450, 850, 950, 1100, 320, 3, 1.1, 1.2); needles(g, p, 450, 850, 950, 1100, 500, 7, 1.2);
  for (let k = 0; k < 120; k++) { const y = 860 + Math.pow(hash(k * 3.1), 1.3) * 1100, x = boEdgeX(y) + 10 + hash(k * 5.7) * (1300 - boEdgeX(y)), s = 0.4 + (y - 840) / 600; tuft(g, x, y, 22 * s, 7, 0.06, K(p, hash(k) > 0.5 ? "#6a6a3a" : "#4f5430", "#090f1c"), k, 1.5 * s); }
  for (let k = 0; k < 40; k++) { const y = 880 + hash(k * 6.1) * 1000; pebble(g, p, boEdgeX(y) + 20 + hash(k * 2.2) * 700, y, 3 + 6 * ((y - 840) / 600), k + 50); }
  for (let k = 0; k < 9; k++) { const y = 900 + hash(k * 8.1) * 900; pineCone(g, p, boEdgeX(y) + 80 + hash(k * 4.4) * 600, y, 5 + 6 * ((y - 840) / 600), hash(k) * 3); }
  // rocky outcrop along the edge with moss + lichen
  for (let k = 0; k < 10; k++) { const y = 900 + k * 100, x = boEdgeX(y) + 30; boulder(g, p, x, y, 30 + 3 * k, 18 + 2 * k, 700 + k); }
  // props: rope bag, basket stretcher, first-aid box (EMRS)
  ropeBag(g, p, 1000, 1010, 70); stretcher(g, p, 1040, 975, 260); aidBox(g, p, 920, 990, 46);
  for (let k = 0; k < 4; k++) mushroom(g, p, 1120 + k * 16, 1180 + 4 * hash(k), 16 + 6 * hash(k), k + 90, (hash(k) - 0.5) * 0.4);
  g.restore();
  // ferns + roots hanging over the edge into the void
  hangRoots(g, p, 220, 560, (x) => { for (let i = 0; i < BO_EDGE.length - 1; i++) if (x >= BO_EDGE[i + 1][0]) return lerp(BO_EDGE[i][1], BO_EDGE[i + 1][1], (BO_EDGE[i][0] - x) / (BO_EDGE[i][0] - BO_EDGE[i + 1][0])); return 1990; }, 22, 90, 41);
  for (let k = 0; k < 9; k++) { const y = 880 + k * 120, x = boEdgeX(y); for (let j = 0; j < 3; j++) fern(g, x + 6, y + 4, 60 + 30 * hash(k + j), -1.6 + j * 0.5, -0.2, K(p, "#4e5a30", "#07101a"), k * 5 + j); }
}
const boShot: Shot = {
  name: "bomba", a: boA, b: boB, dust: 0.3,
  draw: (c, p, u, t, L) => {
    const br = breeze(t), cr = cricketsOn(t), mi = mist(t);
    L(0.4); cached(c, p, "bo-sky", -400, -300, W + 800, 2300, (g) => boSky(g, p));
    // moon behind thin cloud, drifting cloud streaks, twinkling stars
    glow(c, p, 860, 230, 260, "170,190,240", 0.22); c.fillStyle = K(p, "rgba(255,250,235,0.9)", "rgba(220,230,255,0.85)"); c.beginPath(); c.arc(860, 230, 30, 0, TAU); c.fill();
    clouds(c, p, t, 160, 5, 3, 0.32);
    for (let k = 0; k < 12; k++) { const tw = 0.5 + 0.5 * Math.sin(t * 1.3 + k * 2.1); c.fillStyle = K(p, `rgba(255,250,235,${tw})`, `rgba(210,225,255,${0.8 * tw})`); c.fillRect(hash(k * 9.1) * W, 40 + hash(k * 4.3) * 420, 2.2, 2.2); }
    for (let k = 0; k < 3; k++) { const ph = ((t - boA) * 0.09 + k * 0.33) % 1; bat(c, p, lerp(-60, W + 60, ph), 420 + 60 * k + 30 * Math.sin(ph * 12 + k), 10, t * 13 + k * 2); }
    fogBand(c, p, 790, 60, 0.3 + 0.2 * mi, t, 1);
    // ravine mist (beams catch it), fireflies over the void
    L(0.6); fogBand(c, p, 1180, 120, 0.25 + 0.25 * mi, t * 0.5, 4, -300, 560); fogBand(c, p, 1520, 160, 0.3 + 0.2 * mi, t * 0.4, 6, -300, 500);
    for (let k = 0; k < 10; k++) { const fx = 60 + hash(k * 3.1) * 360 + 30 * Math.sin(t * 0.3 + k), fy = 980 + hash(k * 5.3) * 420 + 12 * Math.sin(t * 0.5 + k * 2); firefly(c, p, fx, fy, cr * Math.max(0, Math.sin(t * 1.1 + k * 2.2))); }
    L(0.8); cached(c, p, "bo-forestB", -300, 200, W + 700, 720, (g) => boForest(g, p, false));
    // truck life: rotating beacon domes, headlamp glow, exhaust, a moth at the beacon
    const ba = (t - boA) * TAU / 2.6;
    BG.domes.forEach((dx, i) => { const on = 0.5 + 0.5 * Math.cos(ba + i * Math.PI); c.fillStyle = K(p, "#e8b0a0", `rgba(255,${60 + 60 * on},${40 + 40 * on},${0.5 + 0.5 * on})`); c.beginPath(); c.ellipse(dx, BG.domeY, 0.24 * BG.s, 0.17 * BG.s, 0, Math.PI, 0); c.closePath(); c.fill(); glow(c, p, dx, BG.domeY, 50 + 40 * on, "255,50,30", 0.3 + 0.4 * on); });
    glow(c, p, BG.lamp[0], BG.lamp[1], 70, "240,246,255", 0.65);
    for (let k = 0; k < 5; k++) { const ph = ((t - boA) * 0.35 + k / 5) % 1; c.fillStyle = K(p, `rgba(210,200,190,${0.3 * (1 - ph)})`, `rgba(70,80,105,${0.28 * (1 - ph)})`); c.beginPath(); c.arc(BG.exhaust[0] + ph * 50, BG.exhaust[1] + 8 - ph * 50, 5 + ph * 20, 0, TAU); c.fill(); }
    for (let k = 0; k < 2; k++) { const a = t * (1.2 + 0.3 * k) + k * 3; moth(c, p, BG.beacon[0] + Math.cos(a) * 26, BG.domeY - 18 + Math.sin(a * 1.3) * 12, 3.5, Math.sin(t * 20 + k)); }
    cached(c, p, "bo-forestF", -300, 200, W + 700, 720, (g) => boForest(g, p, true));
    // owl on a low pine branch: turns its head toward the call
    owl(c, p, 760, 540, 26, -1 + 2 * move(t, MEM + 0.2, MEM + 1.2, 0, 1), t);
    fogBand(c, p, 880, 50, 0.25 + 0.25 * mi, t, 2, 480, 1400);
    L(1);
    cached(c, p, "bo-ground", -300, 830, W + 720, 1170, (g) => boGround(g, p));
    // live: edge ferns + grass sway, spider web on the edge roots, beetle on a rock, frog, pebbles off the edge
    for (let k = 0; k < 5; k++) { const y = 950 + k * 140, x = boEdgeX(y); fern(c, x + 4, y + 2, 70, -1.9 + 0.06 * Math.sin(t * 0.8 + k) * br, -0.25, K(p, "#4e5a30", "#07101a"), 300 + k); }
    for (let k = 0; k < 8; k++) { const x = 600 + k * 85, y = 1220 + 40 * hash(k); tuft(c, x, y, 40, 7, 0.06 * Math.sin(t * 0.7 + k) * br, K(p, "#6a6a3a", "#090f1c"), 200 + k, 2); }
    web(c, p, 410, 1200, 32, t, 5, 2 * Math.sin(t * 0.6));
    beetle(c, p, 520 + 18 * Math.sin((t - boA) * 0.12), 1302, 0.1, 12, t);
    frog(c, p, 1120, 1250, 12, t, 1);
    for (let k = 0; k < 3; k++) { const ft = t - (SAM + 1.4 + k * 0.25); if (ft > 0 && ft < 1.6) { const x = 470 - ft * 30 - k * 8, y = 1012 + 120 * ft * ft; c.globalAlpha = clamp(1 - ft / 1.6); pebble(c, p, x, y, 4 - k, 900 + k); c.globalAlpha = 1; } }
    // the team: farther first
    const order = [...BO_W].sort((a, b) => boState(a, t).y - boState(b, t).y);
    for (const w of order) {
      const S = boState(w, t); if (S.x > W + 220) continue;
      c.fillStyle = K(p, "rgba(40,30,16,0.35)", "rgba(0,0,0,0.45)"); c.beginPath(); c.ellipse(S.x, S.y + 2, S.h * 0.12, S.h * 0.018, 0, 0, TAU); c.fill();
      const pose = boPose(w, S, t), J = bomba(c, p, S.x, S.y, S.h, p.fig, pose, { t, seed: w.seed, torch: w.id !== "c" });
      JC.set("bo" + w.id, J);
      if (w.id === "c") { const cn = lampAt(J); lampUnit(c, p, cn.ox, cn.oy, S.h, 1); }
      if (w.id === "t3") { const sh = J.sh; ropeCoil(c, p, sh[0] + 0.015 * S.h, sh[1] + 0.1 * S.h, 0.05 * S.h, 0.085 * S.h, 4, -0.4); }
      if (J.lens) { const a = t * 1.6 + w.seed; moth(c, p, J.lens[0] - 30 + Math.cos(a) * 22, J.lens[1] + 12 + Math.sin(a * 1.4) * 10, 3, Math.sin(t * 22 + w.seed)); }
    }
    // mosquitoes over the grass
    c.fillStyle = ink(p); for (let k = 0; k < 10; k++) { const a = t * (0.8 + hash(k)) + k; c.fillRect(760 + Math.cos(a * 1.3) * 26 + 8 * Math.sin(a * 3.1), 1150 + Math.sin(a) * 16, 1.6, 1.6); }
    fg(c, p, L, () => {
      c.lineWidth = 7; c.beginPath(); c.moveTo(-60, 120); c.quadraticCurveTo(80, 90 + 6 * Math.sin(t * 0.7) * br, 200, 150 + 8 * Math.sin(t * 0.7) * br); c.stroke();
      for (let k = 1; k < 10; k++) { const f = k / 10, x = lerp(-60, 200, f), y = lerp(120, 150, f * f) + 6 * Math.sin(t * 0.7) * br * f; c.lineWidth = 4; c.beginPath(); c.moveTo(x, y); c.lineTo(x - 18, y + 40); c.moveTo(x, y); c.lineTo(x + 14, y + 42); c.stroke(); }
      for (let k = 0; k < 6; k++) tuft(c, 1030 + k * 12, 1960, 150 + 50 * hash(k * 2), 5, 0.05 * Math.sin(t * 0.6 + k) * br, c.fillStyle as string, k + 950, 5);
    }, 7);
  },
  lights: (u, t) => {
    const ba = (t - boA) * TAU / 2.6, [bx, by] = BG.beacon, face = 0.5 + 0.5 * Math.sin(ba);
    const ls: Light[] = [
      { k: "spot", x: 860, y: 230, r: 1100, i: 0.16, col: MOON },
      { k: "cone", ox: BG.lamp[0], oy: BG.lamp[1], tx: BG.lamp[0] - 720, ty: BG.lamp[1] + 90, w: 190, r: 220, i: 0.5, col: HEADLAMP, beam: 0.5 },
      { k: "cone", ox: bx, oy: by, tx: bx + 520 * Math.cos(ba), ty: 940 + 120 * Math.sin(ba), w: 140, r: 170, i: 0.32 + 0.18 * face, col: BEACON, beam: 0.3 },
      { k: "spot", x: bx, y: by, r: 260, i: 0.18 + 0.18 * face, col: BEACON },
    ];
    for (const w of BO_W) {
      const J = JC.get("bo" + w.id); if (!J) continue; const S = boState(w, t);
      if (w.id === "c") { ls.push(headlampCone(J, 0.95 * S.h + 300, 0.2 * S.h, 0.5)); continue; }
      const cone = torchConeOf(J, S.h * 1.5, S.h * 0.3, 0.62 * flick(t + w.seed * 1.7), TORCH, 0.8); if (cone) ls.push(cone);
    }
    return ls;
  },
  amb: () => 0.13,
  cam: (u, t) => ({ z: move(t, boA, boB, 1.05, 1.12), cx: move(t, boA, boB, 560, 575), cy: move(t, boA, boB, 960, 940), rot: 0 }),
};

// ======================================================================
// 2. SILENCE: looking down over the rim into the ravine. Three beams into the black. Nothing answers. Total stillness.
// ======================================================================
const [siA, siB] = SHOT_RANGE("silence");
const SI_BEAMS: [P2, P2, number][] = [[[250, -90], [360, 1290], 0.66], [[560, -140], [540, 1520], 0.6], [[860, -80], [745, 1200], 0.62]];
function siDeep(g: C2, p: Pal) {
  const gr = g.createLinearGradient(0, 200, 0, 2000); gr.addColorStop(0, K(p, "#4a4438", "#0c1424")); gr.addColorStop(1, K(p, "#120e0a", "#000000")); g.fillStyle = gr; g.fillRect(-300, 0, W + 600, 2100);
  // far walls deep down, converging
  const f3 = DF(p, 3);
  g.fillStyle = f3; g.beginPath(); g.moveTo(-300, 300); g.lineTo(330, 500); g.lineTo(420, 1100); g.lineTo(470, 1700); g.lineTo(480, 2100); g.lineTo(-300, 2100); g.closePath(); g.fill();
  g.beginPath(); g.moveTo(W + 300, 300); g.lineTo(760, 520); g.lineTo(680, 1100); g.lineTo(620, 1700); g.lineTo(600, 2100); g.lineTo(W + 300, 2100); g.closePath(); g.fill();
  g.save(); g.clip(); rockTexture(g, p, -300, 300, W + 600, 1800, 31, 0.2); g.restore();
  for (let k = 0; k < 12; k++) fern(g, 360 + (k % 2) * 300 + 40 * hash(k), 650 + k * 80, 40 + 20 * hash(k), (k % 2 ? -0.9 : 0.9), 0.3, DF(p, 2), k);
  const fade = g.createLinearGradient(0, 900, 0, 2000); fade.addColorStop(0, "rgba(0,0,0,0)"); fade.addColorStop(1, K(p, "rgba(10,8,6,0.95)", "rgba(0,0,0,0.97)")); g.fillStyle = fade; g.fillRect(-300, 900, W + 600, 1200);
}
function siWalls(g: C2, p: Pal) {
  const rock = K(p, "#8a8070", "#0b111d"), rock2 = K(p, "#6e6658", "#080d18");
  const Lw: P2[] = [[-300, 240], [80, 300], [200, 420], [250, 600], [222, 800], [270, 1000], [246, 1200], [300, 1450], [330, 1700], [360, 2100], [-300, 2100]];
  const Rw: P2[] = [[W + 300, 240], [950, 300], [860, 450], [830, 650], [870, 850], [810, 1050], [840, 1250], [770, 1500], [730, 1750], [700, 2100], [W + 300, 2100]];
  rcut(g, p, Lw, 5, 51, rock, { edge: 3, hatch: 0.45, dir: 0.5, seed: 51, bbox: [-300, 240, 660, 1860] });
  rcut(g, p, Rw, 5, 52, rock2, { edge: 3, hatch: 0.45, dir: 2.5, seed: 52, bbox: [700, 240, 680, 1860] });
  for (const [pts, sd] of [[Lw, 1], [Rw, 2]] as [P2[], number][]) { g.save(); g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.clip(); rockTexture(g, p, sd === 1 ? -300 : 700, 260, 680, 1800, 60 + sd, sd === 1 ? 0.12 : -0.1); g.restore(); }
  // ledges with ferns, a pale dead branch sticking out, hanging roots
  const fc = K(p, "#5f6e40", "#08101c");
  for (const [x, y, a] of [[240, 610, 0.7], [262, 1010, 0.6], [835, 660, -0.6], [820, 1060, -0.7], [300, 1440, 0.5]] as [number, number, number][]) for (let k = 0; k < 4; k++) fern(g, x, y, 70, a - 0.6 + k * 0.4, 0.3, fc, x + k);
  twig(g, p, 805, 900, 160, Math.PI + 0.35, 7, 7);
  rootLine(g, [[215, 700], [300, 740], [350, 820]], 9, 3, K(p, "#5a4630", "#060a12"));
  // the near lip (we look over it): rock band across the top, grass overhanging its edge
  const lip: P2[] = [[-300, -200], [W + 300, -200], [W + 300, 250]]; for (let k = 0; k <= 22; k++) { const x = W + 260 - k * ((W + 560) / 22); lip.push([x, 250 + 30 * Math.sin(k * 1.3) + 16 * hash(k)]); } lip.push([-300, 250]);
  rcut(g, p, lip, 4, 53, K(p, "#7a7060", "#070b15"), { edge: 3, hatch: 0.5, dir: 1.2, seed: 53, bbox: [-300, -200, W + 600, 480] });
  g.save(); g.beginPath(); lip.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.clip(); litter(g, p, -300, 0, W + 600, 280, 200, 9, 1.2); needles(g, p, -300, 0, W + 600, 280, 300, 11, 1.4); g.restore();
  for (let k = 0; k < 60; k++) { const x = -260 + k * 24, y = 262 + 30 * Math.sin(k * 0.55 * 1.3) * 0.5; tuft(g, x, y - 6, -30 - 30 * hash(k), 6, 0.1, K(p, "#6a6a3a", "#090f1c"), k, 1.8); }
  hangRoots(g, p, -100, W + 100, (x) => 262 + 10 * Math.sin(x * 0.02), 30, 160, 77);
  for (let k = 0; k < 8; k++) moss(g, p, hash(k * 3) * W, 150 + 90 * hash(k * 5), 18 + 10 * hash(k), k * 7, 0.4);
  for (let k = 0; k < 6; k++) pebble(g, p, 80 + k * 170, 200 + 40 * hash(k), 6 + 4 * hash(k * 2), k + 70);
}
const siShot: Shot = {
  name: "silence", a: siA, b: siB, dust: 0.2,
  draw: (c, p, u, t, L) => {
    const mi = mist(t);
    L(0.55); cached(c, p, "si-deep", -300, 0, W + 600, 2100, (g) => siDeep(g, p));
    fogBand(c, p, 1460, 160, 0.3 + 0.2 * mi, t * 0.15, 3); fogBand(c, p, 1180, 120, 0.25 + 0.2 * mi, t * 0.12, 5);
    L(0.8); fogBand(c, p, 880, 90, 0.2 + 0.15 * mi, t * 0.1, 7);
    L(1); cached(c, p, "si-walls", -300, -200, W + 600, 2300, (g) => siWalls(g, p));
    // stillness: one drip falling from a root, a moth resting on the rock (wings slowly breathing), dew on a web, a leaf hanging on a thread
    drip(c, p, 352, 822, 1500, t, 3.2, 4, 1.3);
    moth(c, p, 840, 760, 7, 0.4 + 0.2 * Math.sin(t * 0.8));
    web(c, p, 236, 520, 40, t, 9, 0);
    c.strokeStyle = K(p, "rgba(250,246,230,0.5)", "rgba(90,110,150,0.25)"); c.lineWidth = 0.8; c.beginPath(); c.moveTo(700, 262); c.lineTo(700 + 2 * Math.sin(t * 0.5), 430); c.stroke();
    c.save(); c.translate(700 + 2 * Math.sin(t * 0.5), 438); c.rotate(0.3 * Math.sin(t * 0.4)); c.fillStyle = K(p, "#8e7150", "#0c1222"); c.beginPath(); c.moveTo(0, -10); c.quadraticCurveTo(7, 0, 0, 12); c.quadraticCurveTo(-7, 0, 0, -10); c.fill(); c.restore();
    snail(c, p, 205, 905, 12, -1.3);
    fg(c, p, L, () => { for (let k = 0; k < 7; k++) { c.beginPath(); c.ellipse(-30 + k * 22, 40, 16, 170, 0.5 - k * 0.12, 0, TAU); c.fill(); } for (let k = 0; k < 5; k++) { c.beginPath(); c.ellipse(W + 20 - k * 20, 60, 16, 150, -0.4 + k * 0.1, 0, TAU); c.fill(); } }, 8);
  },
  lights: (u, t) => SI_BEAMS.map(([o, tg, i], k) => ({ k: "cone" as const, ox: o[0], oy: o[1], tx: tg[0] + 5 * Math.sin(t * 0.4 + k), ty: tg[1], w: 150, r: 180, i: i * flick(t + k * 2.3), col: TORCH, beam: 0.95 })),
  amb: () => 0.06,
  cam: (u, t) => ({ z: move(t, siA, siB, 1.08, 1.1), cx: 540, cy: 960, rot: 0 }),
};

// ======================================================================
// 3. ROPE: a firefighter in harness abseils down the wet rock face; rope anchored to a tree at the rim; headlamp on the rock.
// ======================================================================
const [roA, roB] = SHOT_RANGE("rope");
const TUR = CUE("turun");
const RO_LIP = 372, RO_HF = 560, RO_TREE = 860;
const roWallX = (y: number) => 762 + 20 * Math.sin(y * 0.0105 + 0.6) + 11 * Math.sin(y * 0.031 + 2.1) + 5 * Math.sin(y * 0.077);
const roHy = (t: number) => move(t, roA - 0.2, roB + 0.25, 690, 1330) + 5 * Math.sin((t - TUR) * 3.4) * move(t, TUR, TUR + 0.6, 0, 1);
const roLip: P2 = [roWallX(RO_LIP) + 4, RO_LIP - 4];
function roPose(t: number) {
  const u = RO_HF, sit = 0.06 * u, Hy = roHy(t), yF = Hy + sit;
  const base: SidePose = { dir: 1, sit, lean: -0.34 + 0.03 * Math.sin(t * 0.9), head: 0.55 + 0.06 * Math.sin(t * 0.5), idle: { t, seed: 41, amount: 0.4 } };
  const J0 = sideJoints(0, yF, u, base), footX = J0.LF.a[0], x = roWallX(yF - 0.02 * u) - footX - 0.03 * u;
  const J1 = sideJoints(x, yF, u, base), bc: P2 = [J1.hip[0] + 0.085 * u, J1.hip[1] + 0.012 * u - 0.058 * u];
  const dv = [roLip[0] - bc[0], roLip[1] - bc[1]], dl = Math.hypot(dv[0], dv[1]);
  const feed = Math.sin((t - TUR) * 3.4);
  const pose: SidePose = { ...base, reachF: [bc[0] + (dv[0] / dl) * 0.3 * u, bc[1] + (dv[1] / dl) * 0.3 * u], gripF: "fist", reachB: [J1.hip[0] - 0.08 * u, J1.hip[1] + 0.1 * u + 0.015 * u * feed], gripB: "fist" };
  return { x, yF, pose, u };
}
function roBack(g: C2, p: Pal) {
  nightSky(g, p, -500, 700, 5);
  const f3 = DF(p, 3), f4 = DF(p, 4);
  // opposite wall of the ravine, far and dark, with pine tops on its rim
  g.fillStyle = f4; g.beginPath(); g.moveTo(-300, 260); for (let x = -300; x <= 900; x += 40) g.lineTo(x, 250 + 30 * Math.sin(x * 0.01) + 10 * hash(x)); g.lineTo(900, 2300); g.lineTo(-300, 2300); g.closePath(); g.fill();
  for (let k = 0; k < 30; k++) pine(g, p, -280 + k * 40, 262 + 30 * Math.sin((-280 + k * 40) * 0.01), 50 + 30 * hash(k), f4, 800 + k);
  g.save(); g.beginPath(); g.rect(-300, 280, 1200, 2000); g.clip(); g.fillStyle = f3; g.globalAlpha = 0.5; rockTexture(g, p, -300, 300, 1200, 2000, 81, 0.1); g.restore(); g.globalAlpha = 1;
  const fade = g.createLinearGradient(0, 400, 0, 2300); fade.addColorStop(0, "rgba(0,0,0,0)"); fade.addColorStop(1, K(p, "rgba(30,24,18,0.9)", "rgba(0,0,0,0.92)")); g.fillStyle = fade; g.fillRect(-300, 400, 1200, 1900);
}
function roWall(g: C2, p: Pal) {
  const pts: P2[] = [[roWallX(RO_LIP) - 6, RO_LIP]]; for (let y = RO_LIP; y <= 2300; y += 20) pts.push([roWallX(y), y]); pts.push([1500, 2300], [1500, RO_LIP - 10], [roWallX(RO_LIP) + 20, RO_LIP - 14]);
  rcut(g, p, pts, 3, 91, K(p, "#857b6a", "#0a101c"), { edge: 3, hatch: 0.5, dir: 2.2, seed: 91, bbox: [700, RO_LIP, 800, 1930] });
  g.save(); g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.clip();
  rockTexture(g, p, 700, RO_LIP, 800, 1930, 93, -0.15);
  // wet streaks (dark seep lines) down the face
  for (let k = 0; k < 14; k++) { const x0 = 760 + hash(k * 3.3) * 300, y0 = RO_LIP + 40 + hash(k * 1.7) * 600; g.strokeStyle = K(p, "rgba(40,34,28,0.45)", "rgba(0,0,0,0.45)"); g.lineWidth = 6 + 10 * hash(k); g.beginPath(); g.moveTo(x0, y0); g.bezierCurveTo(x0 + 10, y0 + 300, x0 - 14, y0 + 700, x0 + 6, y0 + 1300); g.stroke(); }
  g.restore();
  // ledges with ferns + moss, a small fig sprouting from a crack, roots
  const fc = K(p, "#5f6e40", "#08101c");
  for (const y of [620, 980, 1340, 1700, 2040]) { const x = roWallX(y); for (let k = 0; k < 4; k++) fern(g, x + 4, y, 70 + 20 * hash(y + k), -1.9 + k * 0.35, -0.3, fc, y + k); moss(g, p, x + 26, y + 8, 24, y, 0.4); }
  { const x = roWallX(1180); rootLine(g, [[x + 6, 1180], [x - 30, 1150], [x - 60, 1100]], 8, 3, K(p, "#5a4630", "#060a12")); for (let k = 0; k < 6; k++) { g.fillStyle = fc; g.beginPath(); g.ellipse(x - 50 + 14 * Math.cos(k * 1.1), 1100 + 14 * Math.sin(k * 1.1), 14, 8, k, 0, TAU); g.fill(); } }
  hangRoots(g, p, roWallX(RO_LIP), roWallX(RO_LIP) + 160, () => RO_LIP + 2, 12, 120, 99);
  // the rim: ground top, grass, the ANCHOR TREE (sling + carabiner + edge protector)
  g.fillStyle = K(p, "#5e5a40", "#070b15"); g.fillRect(roWallX(RO_LIP) - 4, RO_LIP - 22, 900, 26);
  for (let k = 0; k < 30; k++) tuft(g, roWallX(RO_LIP) + k * 22, RO_LIP - 18, 26 + 14 * hash(k), 6, 0.05, K(p, "#6a6a3a", "#090f1c"), k + 40, 1.6);
  pine(g, p, RO_TREE + 140, RO_LIP - 18, 760, DF(p, 1), 33, 0, 1);
  const tw = 36; g.fillStyle = K(p, "#4a3a28", "#05080f"); g.beginPath(); g.moveTo(RO_TREE - tw, RO_LIP - 14); g.lineTo(RO_TREE - tw * 0.7, -500); g.lineTo(RO_TREE + tw * 0.7, -500); g.lineTo(RO_TREE + tw, RO_LIP - 14); g.closePath(); g.fill();
  g.strokeStyle = ink(p); g.lineWidth = 2; g.stroke();
  if (lit(p)) { g.strokeStyle = "rgba(30,20,12,0.5)"; g.lineWidth = 1.5; for (let k = 0; k < 26; k++) { const y = RO_LIP - 30 - k * 32; g.beginPath(); g.moveTo(RO_TREE - tw * 0.8, y); g.quadraticCurveTo(RO_TREE, y - 8, RO_TREE + tw * 0.7, y + 4); g.stroke(); } }
  rootLine(g, [[RO_TREE - tw, RO_LIP - 14], [RO_TREE - 70, RO_LIP - 4], [roWallX(RO_LIP) + 10, RO_LIP + 6]], 14, 5, K(p, "#4a3a28", "#05080f"));
  barkMossPatch(g, p, RO_TREE - 10, RO_LIP - 160);
  // sling around the trunk + carabiner
  g.strokeStyle = K(p, "#2f6fb0", "#141c30"); g.lineWidth = 9; g.beginPath(); g.ellipse(RO_TREE, RO_LIP - 66, tw * 0.95, 9, 0, 0, TAU); g.stroke();
  g.beginPath(); g.moveTo(RO_TREE - tw * 0.9, RO_LIP - 62); g.lineTo(RO_TREE - 70, RO_LIP - 50); g.stroke();
  g.strokeStyle = K(p, "#c8c4b8", "#2a3550"); g.lineWidth = 3; g.beginPath(); g.ellipse(RO_TREE - 74, RO_LIP - 46, 7, 12, 0.6, 0, TAU); g.stroke();
  // edge protector on the lip
  g.fillStyle = K(p, "#c03828", "#1a0c14"); g.save(); g.translate(roLip[0], roLip[1]); g.rotate(0.7); g.fillRect(-26, -9, 52, 18); g.strokeStyle = ink(p); g.lineWidth = 1.5; g.strokeRect(-26, -9, 52, 18); g.restore();
  ropeBag(g, p, RO_TREE + 90, RO_LIP - 18, 60);
}
function barkMossPatch(g: C2, p: Pal, x: number, y: number) { g.fillStyle = K(p, "rgba(104,116,70,0.8)", "rgba(9,16,28,0.9)"); g.beginPath(); g.ellipse(x, y, 16, 40, 0.1, 0, TAU); g.fill(); }
const roShot: Shot = {
  name: "rope", a: roA, b: roB, dust: 0.35,
  draw: (c, p, u, t, L) => {
    const br = breeze(t), cr = cricketsOn(t), mi = mist(t);
    L(0.55); cached(c, p, "ro-back", -300, -500, 1200, 2800, (g) => roBack(g, p));
    for (let k = 0; k < 2; k++) { const ph = ((t - roA) * 0.1 + k * 0.5) % 1; bat(c, p, lerp(-40, 760, ph), 900 + 300 * k + 40 * Math.sin(ph * 10), 9, t * 13 + k); }
    for (let k = 0; k < 8; k++) firefly(c, p, 260 + hash(k * 3.1) * 380, 800 + hash(k * 5.3) * 1000 + 14 * Math.sin(t * 0.5 + k), cr * Math.max(0, Math.sin(t * 1.1 + k * 2.2)));
    L(0.8); fogBand(c, p, 1100, 140, 0.25 + 0.25 * mi, t * 0.4, 2, -300, 760); fogBand(c, p, 1650, 160, 0.3 + 0.2 * mi, t * 0.35, 5, -300, 760);
    L(1); cached(c, p, "ro-wall", 300, -500, 1300, 2900, (g) => roWall(g, p));
    // wet glints sliding slowly down the seep lines + drips off the ledges
    if (lit(p)) for (let k = 0; k < 16; k++) { const x = 770 + hash(k * 3.3) * 280, y = RO_LIP + 80 + ((hash(k * 1.1) * 1700 + (t - roA) * 22) % 1700); const tw = 0.4 + 0.6 * Math.max(0, Math.sin(t * 1.6 + k * 2.1)); c.fillStyle = `rgba(255,255,250,${0.7 * tw})`; c.beginPath(); c.ellipse(x, y, 1.6, 4 + 3 * tw, 0, 0, TAU); c.fill(); }
    for (const [y, k] of [[620, 0], [980, 1], [1340, 2], [1700, 3]] as [number, number][]) drip(c, p, roWallX(y) - 6, y + 6, y + 260, t, 1.8 + 0.4 * k, 20 + k, 1.3);
    snail(c, p, roWallX(1500) + 30, 1500, 11, -1.4); web(c, p, roWallX(860) + 40, 860, 34, t, 6, 2 * Math.sin(t * 0.6));
    beetle(c, p, roWallX(1120) + 50, 1120 - 14 * (t - roA), -1.5, 10, t);
    // anchor rope + backup line from the carabiner over the edge protector to him
    const S = roPose(t), J = sideJoints(S.x, S.yF, S.u, S.pose);
    const hj = J; const bc: P2 = [hj.hip[0] + 0.085 * S.u, hj.hip[1] + 0.012 * S.u - 0.058 * S.u];
    rope(c, p, [[RO_TREE - 74, RO_LIP - 46], [roLip[0] + 8, roLip[1] - 6], roLip], 5);
    const sag = 10 * Math.sin(t * 0.7);
    rope(c, p, bez(roLip, bc, [lerp(roLip[0], bc[0], 0.5) + sag, lerp(roLip[1], bc[1], 0.5)]), 5, (t - roA) * 30);
    c.strokeStyle = K(p, "#e8e0c8", "#1c2236"); c.lineWidth = 3; c.beginPath(); c.moveTo(roLip[0] + 6, roLip[1]); c.quadraticCurveTo(lerp(roLip[0], bc[0], 0.5) + sag + 14, lerp(roLip[1], bc[1], 0.5), bc[0] + 4, bc[1] + 20); c.stroke();
    // pebbles knocked loose by his boots, falling into the dark
    for (let k = 0; k < 3; k++) { const per = 1.3, ph = ((t - roA + k * 0.43) % per) / per, x0 = roWallX(S.yF) - 4; c.globalAlpha = clamp(1 - ph); pebble(c, p, x0 - 40 * ph - 6 * k, S.yF + 520 * ph * ph, 3 + k, 300 + k); c.globalAlpha = 1; }
    const JB = bomba(c, p, S.x, S.yF, S.u, p.fig, S.pose, { t, seed: 41 });
    JC.set("ro", JB);
    const hs = harness(c, p, JB, false, true);
    const cn = lampAt(JB); lampUnit(c, p, cn.ox, cn.oy, S.u, 1);
    // brake strand: device → brake hand → hanging down past him
    const hb = JB.AB.ha;
    rope(c, p, [hs.dev, [lerp(hs.dev[0], hb[0], 0.5), lerp(hs.dev[1], hb[1], 0.5) + 10], hb], 5);
    rope(c, p, bez(hb, [hb[0] + 30 + 8 * Math.sin(t * 0.8), hb[1] + 900], [hb[0] - 50, hb[1] + 400]), 5);
    // moths in the headlamp beam
    for (let k = 0; k < 3; k++) { const a = t * (1.4 + 0.3 * k) + k * 2; moth(c, p, cn.ox + 60 + 40 * k + Math.cos(a) * 18, cn.oy + 30 + 30 * k + Math.sin(a * 1.3) * 12, 3, Math.sin(t * 22 + k)); }
    fg(c, p, L, () => { c.lineWidth = 6; for (let k = 0; k < 4; k++) fern(c, 1150, 300 + k * 700, 220, -1.9 + 0.04 * Math.sin(t * 0.7 + k) * br, -0.3, c.fillStyle as string, k, 6); }, 8);
  },
  lights: (u, t) => {
    const J = JC.get("ro"), ls: Light[] = [{ k: "spot", x: 300, y: -100, r: 900, i: 0.12, col: MOON }];
    const S = roPose(t);
    ls.push({ k: "cone", ox: 980, oy: -120, tx: S.x + 40, ty: S.yF - 0.3 * S.u, w: 220, r: 260, i: 0.34 * flick(t + 3), col: TORCH, beam: 0.6 });
    if (J) ls.push(headlampCone(J, 0.75 * S.u, 0.24 * S.u, 0.85));
    return ls;
  },
  amb: () => 0.1,
  cam: (u, t) => { const Hy = move(t, roA - 0.2, roB + 0.25, 690, 1330); return { z: 1.5, cx: 560, cy: clamp(Hy - 40, 660, 1262), rot: 0 }; },
};

// ======================================================================
// 4. FOUND: the headlamp beam sweeps the ravine floor and finds him against a boulder; [diaAda] he lifts his head + a hand. SELAMAT.
// ======================================================================
const [foA, foB] = SHOT_RANGE("found");
const DSI = CUE("diSitu"), DAD = CUE("diaAda"), SEL = CUE("selamat");
const FO_HX = 520, FO_GY = 1118, FO_U = 0.36 * H;
type RotSit = { base: SidePose; toWorld: (q: P2) => P2; toLocal: (q: P2) => P2; X0: number; Y0: number; hx: number; hy: number; rot: number };
function rotSit(hx: number, gy: number, u: number, d: 1 | -1, phi: number, torso: number, headW: number, extra: SidePose): RotSit {
  const sit = 0.3 * u, hy = gy - 0.03 * u, rot = -phi * d, lean = torso + phi - 0.09;
  const base: SidePose = { ...extra, dir: d, sit, lean, head: headW + phi - lean * 0.3 + 0.05 };
  const rp = (q: P2, a: number): P2 => { const dx = q[0] - hx, dy = q[1] - hy, cs = Math.cos(a), sn = Math.sin(a); return [hx + dx * cs - dy * sn, hy + dx * sn + dy * cs]; };
  return { base, toWorld: (q) => rp(q, rot), toLocal: (q) => rp(q, -rot), X0: hx, Y0: hy + sit, hx, hy, rot };
}
function foPose(t: number) {
  const u = FO_U, look = 0.42 - 0.6 * settle(t, DAD - 0.1, DAD + 1.0, 0, 1, 0.05);
  const R = rotSit(FO_HX, FO_GY, u, 1, 0.72, -0.36, look, { breath: breathPhase(t), idle: { t, seed: 61, amount: 0.25 } });
  const J0 = sideJoints(R.X0, R.Y0, u, R.base), sh = R.toWorld(J0.sh), rest = R.toWorld(J0.AB.ha);
  const kUp = settle(t, DAD + 0.35, DAD + 1.4, 0, 1, 0.06), wave = 0.012 * u * Math.sin((t - DAD) * 2.2) * kUp;
  const raised: P2 = [sh[0] + 0.15 * u + wave, sh[1] - 0.19 * u];
  return { R, pose: { ...R.base, reachB: R.toLocal([lerp(rest[0], raised[0], kUp), lerp(rest[1], raised[1], kUp)]), gripB: "open" } as SidePose };
}
const foBeamT = (t: number): P2 => { const k = settle(t, DSI - 0.1, DSI + 1.1, 0, 1, 0.04); return [lerp(870, 590, k) + 6 * Math.sin(t * 0.9), lerp(1290, 800, k) + 5 * Math.sin(t * 0.7 + 1)]; };
function foBack(g: C2, p: Pal) {
  const gr = g.createLinearGradient(0, -200, 0, 1300); gr.addColorStop(0, K(p, "#4e4a40", "#0c1424")); gr.addColorStop(1, K(p, "#2a241c", "#03050a")); g.fillStyle = gr; g.fillRect(-300, -300, W + 600, 1700);
  // far end of the ravine: hazy walls converging, a sliver of sky at the top
  g.fillStyle = K(p, "#8a8476", "#141e34"); g.beginPath(); g.moveTo(330, -300); g.lineTo(760, -300); g.lineTo(700, 400); g.lineTo(640, 900); g.lineTo(440, 900); g.lineTo(390, 400); g.closePath(); g.fill();
  const f3 = DF(p, 3); g.fillStyle = f3; g.beginPath(); g.moveTo(-300, -300); g.lineTo(380, -300); g.lineTo(430, 500); g.lineTo(460, 1100); g.lineTo(-300, 1100); g.closePath(); g.fill();
  g.beginPath(); g.moveTo(W + 300, -300); g.lineTo(720, -300); g.lineTo(660, 500); g.lineTo(620, 1100); g.lineTo(W + 300, 1100); g.closePath(); g.fill();
  g.save(); g.clip(); rockTexture(g, p, -300, -300, W + 600, 1400, 71, 0.1); g.restore();
  for (let k = 0; k < 8; k++) fern(g, 400 + (k % 2) * 240, 100 + k * 110, 50, (k % 2 ? -0.8 : 0.8), 0.3, DF(p, 2), k);
}
function foNear(g: C2, p: Pal) {
  const rock = K(p, "#7e7666", "#0a101c");
  const Lw: P2[] = [[-300, -300], [150, -300], [190, 200], [130, 500], [180, 800], [120, 1100], [60, 1300], [-300, 1300]];
  const Rw: P2[] = [[W + 300, -300], [960, -300], [930, 200], [990, 500], [940, 800], [1000, 1060], [1060, 1250], [W + 300, 1300]];
  rcut(g, p, Lw, 5, 61, rock, { edge: 3, hatch: 0.45, dir: 0.5, seed: 61, bbox: [-300, -300, 500, 1600] });
  rcut(g, p, Rw, 5, 62, rock, { edge: 3, hatch: 0.45, dir: 2.4, seed: 62, bbox: [920, -300, 460, 1600] });
  for (const [pts, sd] of [[Lw, 1], [Rw, 2]] as [P2[], number][]) { g.save(); g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.clip(); rockTexture(g, p, sd === 1 ? -300 : 900, -300, 500, 1600, 64 + sd, 0.1); g.restore(); }
  // floor
  const gr = g.createLinearGradient(0, 1060, 0, 2000); gr.addColorStop(0, K(p, "#7e7666", "#0c121e")); gr.addColorStop(1, K(p, "#5e5646", "#05080f"));
  g.fillStyle = gr; g.beginPath(); g.moveTo(-300, 1080); for (let x = -300; x <= W + 300; x += 40) g.lineTo(x, 1070 + 14 * Math.sin(x * 0.012)); g.lineTo(W + 300, 2000); g.lineTo(-300, 2000); g.closePath(); g.fill();
  // trickle of a stream along the right
  g.fillStyle = K(p, "#8a989a", "#101a30"); g.beginPath(); g.moveTo(860, 1080); g.bezierCurveTo(900, 1300, 820, 1500, 880, 2000); g.lineTo(990, 2000); g.bezierCurveTo(930, 1500, 1000, 1300, 920, 1080); g.closePath(); g.fill(); g.strokeStyle = ink(p); g.lineWidth = 2; g.stroke();
  litter(g, p, -200, 1090, W + 400, 900, 380, 41, 1.1, 1.2);
  for (let k = 0; k < 70; k++) pebble(g, p, hash(k * 8.1) * W, 1100 + hash(k * 3.9) * 850, 3 + 8 * hash(k * 2), k + 500);
  boulder(g, p, 330, FO_GY + 8, 230, 300, 1001);
  boulder(g, p, 960, 1180, 120, 110, 1002); boulder(g, p, 90, 1520, 170, 130, 1003); boulder(g, p, 1010, 1760, 160, 140, 1004);
  rootLine(g, [[-60, 1320], [120, 1290], [330, 1310], [450, 1270]], 20, 8, K(p, "#6e5a40", "#070b14")); twig(g, p, 120, 1290, 80, -1.2, 5, 4);
  const fc = K(p, "#5f6e40", "#08101c");
  for (const [x, y, s] of [[40, 1180, 1.1], [1040, 1260, 1], [420, 1720, 1.2], [760, 1600, 0.9], [150, 900, 0.8], [950, 700, 0.8]] as [number, number, number][]) for (let k = 0; k < 5; k++) fern(g, x, y, 100 * s, -1.2 + k * 0.6, 0.2, fc, x + k);
  for (let k = 0; k < 5; k++) mushroom(g, p, 470 + k * 14, 1316 - 4 * hash(k), 14 + 6 * hash(k), k + 30, (hash(k) - 0.5) * 0.4);
  hangRoots(g, p, 130, 200, (x) => 200 + (x - 130) * 2, 6, 200, 81); hangRoots(g, p, 930, 1000, () => 220, 6, 220, 82);
}
const foShot: Shot = {
  name: "found", a: foA, b: foB, dust: 0.45,
  draw: (c, p, u, t, L) => {
    const cr = cricketsOn(t), mi = mist(t);
    L(0.6); cached(c, p, "fo-back", -300, -300, W + 600, 1700, (g) => foBack(g, p));
    fogBand(c, p, 820, 120, 0.3 + 0.25 * mi, t * 0.3, 4);
    L(1); cached(c, p, "fo-near", -300, -300, W + 600, 2300, (g) => foNear(g, p));
    // the stream: ripples + glints; drips off the left wall; frog; beetle; web; fireflies
    for (let k = 0; k < 12; k++) { const f = ((k / 12 + (t - foA) * 0.05) % 1), y = 1090 + f * 880, x = 905 + 30 * Math.sin(y * 0.006) + (hash(k) - 0.5) * 40; c.strokeStyle = K(p, "rgba(245,248,250,0.7)", "rgba(110,130,170,0.4)"); c.lineWidth = 1.5; c.beginPath(); c.ellipse(x, y, 12 + 8 * f, 3, 0, 0.2, Math.PI - 0.2); c.stroke(); }
    drip(c, p, 160, 820, 1100, t, 2.3, 7, 1.3); drip(c, p, 950, 760, 1090, t, 2.9, 8, 1.3);
    frog(c, p, 840, 1150, 12, t, 2); beetle(c, p, 300 + 14 * (t - foA), 1400, 0.05, 12, t); web(c, p, 175, 1010, 36, t, 3, 2 * Math.sin(t * 0.6));
    for (let k = 0; k < 8; k++) firefly(c, p, 120 + hash(k * 3.1) * 820, 700 + hash(k * 5.3) * 400 + 14 * Math.sin(t * 0.5 + k), cr * Math.max(0, Math.sin(t * 1.1 + k * 2.2)));
    // the rescuer's rope hanging into the ravine from above (its tail coiled on the floor)
    const sw = 8 * Math.sin(t * 0.6);
    rope(c, p, bez([1000, -300], [930, 1160], [990 + sw, 500]), 5); ropeCoil(c, p, 935, 1170, 34, 9, 3);
    // him: half-sitting against the boulder, alive, breathing; lifts his head and a hand into the beam
    const { R, pose } = foPose(t);
    c.save(); c.translate(R.hx, R.hy); c.rotate(R.rot); c.translate(-R.hx, -R.hy);
    hiker(c, p, R.X0, R.Y0, FO_U, p.fig, pose, { t, lamp: 0, pack: false, pole: false, weak: 1, breathFog: 0 });
    c.restore();
    // moths drawn to the beam
    const bt = foBeamT(t); for (let k = 0; k < 3; k++) { const a = t * (1.3 + 0.3 * k) + k * 2; moth(c, p, lerp(1150, bt[0], 0.75) + Math.cos(a) * 20 + 30 * k, lerp(60, bt[1], 0.75) + Math.sin(a * 1.3) * 14, 3, Math.sin(t * 22 + k)); }
    fg(c, p, L, () => { c.beginPath(); c.ellipse(-40, 1960, 240, 120, 0.2, 0, TAU); c.fill(); fern(c, 1090, 1900, 280, -0.6 + 0.03 * Math.sin(t * 0.7), -0.3, c.fillStyle as string, 3, 6); }, 8);
  },
  lights: (u, t) => {
    const bt = foBeamT(t), s2 = move(t, SEL - 0.1, SEL + 0.6, 0, 1);
    return [
      { k: "spot", x: 540, y: -100, r: 900, i: 0.1, col: MOON },
      { k: "cone", ox: 1150, oy: 60, tx: bt[0], ty: bt[1], w: 200, r: 250, i: 0.85 * flick(t + 1), col: HEADLAMP, beam: 0.9 },
      { k: "cone", ox: 640, oy: -260, tx: 560, ty: 960, w: 170, r: 220, i: 0.45 * s2 * flick(t + 4), col: TORCH, beam: 0.7 },
    ];
  },
  amb: () => 0.06,
  cam: (u, t) => ({ z: move(t, foA, foB, 1.1, 1.16), cx: move(t, foA, foB, 560, 570), cy: move(t, foA, foB, 900, 880), rot: 0 }),
};

// ======================================================================
// 5. HAUL: 9.37 pm. In a body harness he is hauled up to the rim by the team (hand over hand), torches, the truck's lights.
// ======================================================================
const [haA, haB] = SHOT_RANGE("haul");
const DIT = CUE("ditarik");
const HA_HZ = 520, HA_LIP = 900;
const haH = (y: number) => (0.88 * SIZE.wide * (y - HA_HZ)) / (1000 - HA_HZ);
const haCliffX = (y: number) => 372 - 0.05 * (y - HA_LIP) + 8 * Math.sin(y * 0.02) + 5 * Math.sin(y * 0.05);
const HA_TR = { X: 1420, y: 862, hh: 220, dir: -1 as const }, HG = frtGeom(HA_TR.X, HA_TR.y, HA_TR.hh, HA_TR.dir);
const HA_MH = 545;
const haMY = (t: number) => move(t, haA, haB - 0.1, HA_LIP + 0.74 * HA_MH + 380, HA_LIP + 0.74 * HA_MH);
const HA_ROLL: P2 = [haCliffX(HA_LIP) + 4, HA_LIP - 6];
const HA_PULL = [{ x: 640, y: 915, seed: 51 }, { x: 790, y: 935, seed: 52 }, { x: 935, y: 955, seed: 53 }];
const HA_ANCH: P2 = [1150, 600];
function haRopeY(x: number) { const p1x = 640 - 0.2 * haH(915), p1y = 915 - 0.55 * haH(915); if (x <= p1x) return lerp(HA_ROLL[1], p1y, (x - HA_ROLL[0]) / (p1x - HA_ROLL[0])); return lerp(p1y, HA_ANCH[1], (x - p1x) / (HA_ANCH[0] - p1x)); }
function haBack(g: C2, p: Pal) {
  nightSky(g, p, -300, 900, 17);
  const f3 = DF(p, 3), f4 = DF(p, 4);
  g.fillStyle = f4; g.beginPath(); g.moveTo(-300, 720); for (let x = -300; x <= W + 300; x += 40) g.lineTo(x, 700 - 40 * Math.sin((x + 200) * 0.004)); g.lineTo(W + 300, 2100); g.lineTo(-300, 2100); g.closePath(); g.fill();
  for (let k = 0; k < 30; k++) pine(g, p, -280 + k * 52, 706 - 40 * Math.sin((-80 + k * 52) * 0.004), 50 + 30 * hash(k), f4, 900 + k);
  g.save(); g.beginPath(); g.rect(-300, 720, 760, 1400); g.clip(); g.fillStyle = f3; g.fillRect(-300, 720, 760, 1400); rockTexture(g, p, -300, 740, 760, 1300, 111, -0.08);
  const fade = g.createLinearGradient(0, 900, 0, 2000); fade.addColorStop(0, "rgba(0,0,0,0)"); fade.addColorStop(1, K(p, "rgba(30,24,18,0.9)", "rgba(0,0,0,0.92)")); g.fillStyle = fade; g.fillRect(-300, 900, 760, 1200); g.restore();
}
function haForest(g: C2, p: Pal) {
  const f1 = DF(p, 1), f2 = DF(p, 2);
  for (let k = 0; k < 16; k++) pine(g, p, 420 + k * 64 + 20 * hash(k * 3), 866, 320 + 160 * hash(k * 5), f2, 950 + k, 0, 0.5);
  for (let k = 0; k < 12; k++) shrub(g, 420 + k * 80, 874, 70, 32, f2, k * 13);
  frt(g, p, HA_TR.X, HA_TR.y, HA_TR.hh, HA_TR.dir);
  // EMRS ambulance (4x4) parked on the left of the truck
  g.fillStyle = K(p, "#ece6d6", "#141c2e"); g.fillRect(470, 800, 200, 64); g.fillRect(620, 776, 80, 40); g.fillStyle = K(p, "#c0392b", "#1a0c14"); g.fillRect(470, 830, 200, 10);
  g.fillStyle = K(p, "#2a5a9a", "#0c1424"); g.fillRect(560, 790, 30, 10); g.fillStyle = ink(p); for (const wx of [510, 650]) { g.beginPath(); g.arc(wx, 866, 16, 0, TAU); g.fill(); }
  g.fillStyle = K(p, "#c0392b", "#1a0c14"); g.font = "bold 14px Impact, 'Arial Black', sans-serif"; g.textAlign = "center"; g.fillText("EMRS", 520, 822);
  for (const [x, h, sd] of [[455, 560, 1], [720, 600, 2], [1010, 640, 3]] as [number, number, number][]) pine(g, p, x, 880, h, f1, 960 + sd, 0, 1);
}
function haGround(g: C2, p: Pal) {
  const pts: P2[] = [[haCliffX(HA_LIP) - 8, HA_LIP]]; for (let y = HA_LIP; y <= 2100; y += 25) pts.push([haCliffX(y), y]); pts.push([W + 300, 2100], [W + 300, 860]); for (let x = W + 300; x >= haCliffX(HA_LIP); x -= 40) pts.push([x, 880 + 20 * (1 - (x - 360) / 1000) * 0 + 6 * Math.sin(x * 0.03)]);
  const gr = g.createLinearGradient(0, 860, 0, 2100); gr.addColorStop(0, K(p, "#5e5a40", "#070b15")); gr.addColorStop(1, K(p, "#4e4634", "#04070d"));
  g.save(); g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fillStyle = gr; g.fill(); g.clip();
  // cliff face texture below the lip (left part), ground texture right
  rockTexture(g, p, 280, HA_LIP + 30, 300, 1200, 121, 0.1);
  litter(g, p, 360, 870, 1100, 1100, 300, 13, 1.1, 1.1); needles(g, p, 360, 870, 1100, 1100, 500, 17, 1.2);
  for (let k = 0; k < 90; k++) { const x = 400 + hash(k * 3.1) * 950, y = 880 + Math.pow(hash(k * 5.7), 1.2) * 1050, s = 0.4 + (y - 860) / 600; tuft(g, x, y, 22 * s, 7, 0.06, K(p, hash(k) > 0.5 ? "#6a6a3a" : "#4f5430", "#090f1c"), k + 300, 1.5 * s); }
  for (let k = 0; k < 30; k++) pebble(g, p, 420 + hash(k * 4.1) * 900, 900 + hash(k * 6.3) * 900, 3 + 6 * hash(k), k + 600);
  for (let k = 0; k < 8; k++) pineCone(g, p, 450 + hash(k * 2.2) * 800, 950 + hash(k * 7.7) * 700, 7, k);
  g.restore();
  // edge stones, ferns, roots over the lip
  for (let k = 0; k < 5; k++) boulder(g, p, 400 + k * 30, HA_LIP + 6 + 4 * k, 24, 14, 1100 + k);
  hangRoots(g, p, 330, 380, () => HA_LIP + 4, 10, 140, 131);
  for (let k = 0; k < 6; k++) fern(g, haCliffX(HA_LIP + 60 + k * 160), HA_LIP + 60 + k * 160, 60 + 20 * hash(k), -1.4, -0.2, K(p, "#4e5a30", "#07101a"), k + 140);
  // gear on the rim: rope bag, stretcher waiting, the second rope coil, aid box, a helmet
  ropeBag(g, p, 1040, 1040, 70); stretcher(g, p, 600, 1010, 240); aidBox(g, p, 860, 1090, 50); ropeCoil(g, p, 700, 1060, 46, 12, 4);
}
function haManPose(t: number): SidePose {
  const My = haMY(t), x = haCliffX(My - 0.4 * HA_MH) - 0.13 * HA_MH; void x;
  return { dir: 1, walk: 0.55 + 0.1 * Math.sin(t * 0.8), stride: 0.45, lean: 0.12, head: -0.25 + 0.05 * Math.sin(t * 0.6), armF: [2.5, 0.4], armB: [2.35, 0.55], gripF: "fist", gripB: "fist", breath: breathPhase(t), idle: { t, seed: 71, amount: 0.25 } };
}
const haManX = (t: number) => haCliffX(haMY(t) - 0.4 * HA_MH) - 0.14 * HA_MH;
const haPullPh = (t: number) => ((t - haA) * TAU) / 1.7;
const haShot: Shot = {
  name: "haul", a: haA, b: haB, dust: 0.3,
  draw: (c, p, u, t, L) => {
    const br = breeze(t), cr = cricketsOn(t), mi = mist(t);
    L(0.45); cached(c, p, "ha-back", -300, -300, W + 600, 2400, (g) => haBack(g, p));
    clouds(c, p, t, 160, 4, 7, 0.28);
    for (let k = 0; k < 2; k++) { const ph = ((t - haA) * 0.1 + k * 0.5) % 1; bat(c, p, lerp(W + 60, -60, ph), 380 + 80 * k + 30 * Math.sin(ph * 11), 10, t * 13 + k); }
    L(0.6); fogBand(c, p, 1300, 150, 0.3 + 0.2 * mi, t * 0.4, 3, -300, 420);
    for (let k = 0; k < 8; k++) firefly(c, p, 40 + hash(k * 3.1) * 300, 1000 + hash(k * 5.3) * 500 + 14 * Math.sin(t * 0.5 + k), cr * Math.max(0, Math.sin(t * 1.1 + k * 2.2)));
    L(0.8); cached(c, p, "ha-forest", -300, 200, W + 900, 700, (g) => haForest(g, p));
    const ba = (t - haA) * TAU / 2.6;
    HG.domes.forEach((dx, i) => { const on = 0.5 + 0.5 * Math.cos(ba + i * Math.PI); glow(c, p, dx, HG.domeY, 50 + 40 * on, "255,50,30", 0.3 + 0.4 * on); c.fillStyle = K(p, "#e8b0a0", `rgba(255,${60 + 60 * on},${40 + 40 * on},${0.5 + 0.5 * on})`); c.beginPath(); c.ellipse(dx, HG.domeY, 0.24 * HG.s, 0.17 * HG.s, 0, Math.PI, 0); c.fill(); });
    { const on = 0.5 + 0.5 * Math.cos(ba * 1.3); glow(c, p, 575, 788, 40, "80,120,255", 0.25 + 0.3 * on); }
    glow(c, p, HG.lamp[0], HG.lamp[1], 70, "240,246,255", 0.6);
    fogBand(c, p, 880, 50, 0.25 + 0.2 * mi, t, 2, 380, 1400);
    L(1); cached(c, p, "ha-ground", -300, 840, W + 700, 1300, (g) => haGround(g, p));
    // haul rope: roller at the lip → P1/P2/P3 hands → anchor tree; marks travel with the haul
    const My = haMY(t), mx = haManX(t), Jm = sideJoints(mx, My, HA_MH, haManPose(t));
    const travel = (haMY(haA) - My);
    c.fillStyle = K(p, "#c03828", "#1a0c14"); c.save(); c.translate(HA_ROLL[0], HA_ROLL[1]); c.rotate(0.3); c.fillRect(-24, -8, 48, 16); c.restore();
    const ropePts: P2[] = []; for (let x = HA_ROLL[0]; x <= HA_ANCH[0]; x += 30) ropePts.push([x, haRopeY(x)]);
    rope(c, p, ropePts, 5, travel);
    pine(c, p, HA_ANCH[0] + 40, 980, 700, DF(p, 1), 77, 0.4 * Math.sin(t * 0.5) * br, 1);
    c.strokeStyle = K(p, "#2f6fb0", "#141c30"); c.lineWidth = 8; c.beginPath(); c.ellipse(HA_ANCH[0] + 40, HA_ANCH[1], 22, 7, 0, 0, TAU); c.stroke();
    // the pullers: lean back, hand over hand on the rope
    HA_PULL.forEach((q, i) => {
      const h = haH(q.y), ph = haPullPh(t) + i * 1.1, pull = move(t, haA, haA + 0.6, 0, 1) * (1 - move(t, haB - 0.5, haB, 0, 0.7));
      const r1 = q.x - 0.22 * h + 0.05 * h * Math.sin(ph) * pull, r2 = q.x - 0.1 * h + 0.05 * h * Math.sin(ph + Math.PI) * pull;
      c.fillStyle = K(p, "rgba(40,30,16,0.35)", "rgba(0,0,0,0.45)"); c.beginPath(); c.ellipse(q.x, q.y + 2, h * 0.12, h * 0.018, 0, 0, TAU); c.fill();
      bomba(c, p, q.x, q.y, h, p.fig, { dir: -1, lean: -0.2 - 0.04 * Math.sin(ph) * pull, head: 0.12, walk: 0.5, stride: 0.6, reachF: [r1, haRopeY(r1)], reachB: [r2, haRopeY(r2)], gripF: "fist", gripB: "fist", idle: { t, seed: q.seed, amount: 0.3 } }, { t, seed: q.seed });
    });
    // the spotter with a torch over the edge + the crouching one who reaches for him after [ditarik]
    const sx = 520, sy = 910, shh = haH(sy);
    const JS = bomba(c, p, sx, sy, shh, p.fig, { dir: -1, armF: [0.62 + 0.05 * Math.sin(t * 0.4), -0.05], head: 0.35, lean: 0.1, idle: { t, seed: 54 } }, { t, seed: 54, torch: true }); JC.set("haS", JS);
    // him: rising in a body harness, hands on his rope, looking up
    const att0 = harnessPoint(Jm);
    rope(c, p, bez(att0, HA_ROLL, [lerp(att0[0], HA_ROLL[0], 0.5) + 6, lerp(att0[1], HA_ROLL[1], 0.5)]), 5, travel);
    const pose = haManPose(t); const grabY = Math.max(HA_ROLL[1] + 20, Jm.sh[1] - 0.2 * HA_MH);
    pose.reachF = [lerp(att0[0], HA_ROLL[0], clamp((att0[1] - grabY) / Math.max(1, att0[1] - HA_ROLL[1]))) - 2, grabY]; pose.reachB = [pose.reachF[0] - 6, grabY + 0.07 * HA_MH];
    const JM = hiker(c, p, mx, My, HA_MH, p.fig, pose, { t, lamp: 0, pack: false, pole: false, weak: 0.55, breathFog: 0 });
    harness(c, p, JM, true, false);
    const kx = 468, ky = 914, kh = haH(ky), kk = settle(t, DIT + 0.2, DIT + 1.2, 0, 1, 0.05);
    const tgt: P2 = [lerp(kx - 0.3 * kh, JM.sh[0] + 10, kk), lerp(ky - 0.35 * kh, JM.sh[1] + 10, kk)];
    const JK = bomba(c, p, kx, ky, kh, p.fig, { dir: -1, sit: 0.24 * kh, lean: 0.32, head: 0.4, reachF: tgt, reachB: [tgt[0] + 12, tgt[1] + 26], gripF: "fist", gripB: "open", idle: { t, seed: 55, amount: 0.3 } }, { t, seed: 55 });
    JC.set("haK", JK); const cn = lampAt(JK); lampUnit(c, p, cn.ox, cn.oy, kh, 1);
    // pebbles and soil trickling off the lip as he comes up
    for (let k = 0; k < 4; k++) { const per = 1.1, ph = ((t - haA + k * 0.31) % per) / per; c.globalAlpha = clamp(1 - ph); pebble(c, p, HA_ROLL[0] - 6 - 20 * ph - 5 * k, HA_LIP + 8 + 400 * ph * ph, 2.5 + k * 0.6, 700 + k); c.globalAlpha = 1; }
    for (let k = 0; k < 2; k++) { const a = t * (1.5 + 0.3 * k) + k * 3; if (JS.lens) moth(c, p, JS.lens[0] - 30 + Math.cos(a) * 18, JS.lens[1] + 20 + Math.sin(a * 1.3) * 10, 3, Math.sin(t * 22 + k)); }
    for (let k = 0; k < 6; k++) tuft(c, 700 + k * 90, 1240 + 30 * hash(k), 36, 7, 0.06 * Math.sin(t * 0.7 + k) * br, K(p, "#6a6a3a", "#090f1c"), 400 + k, 2);
    frog(c, p, 1000, 1300, 12, t, 4);
    fg(c, p, L, () => { for (let k = 0; k < 6; k++) { c.beginPath(); c.ellipse(-20 + k * 20, H - 60, 18, 230, 0.4 - k * 0.12 + 0.04 * Math.sin(t * 0.8 + k), 0, TAU); c.fill(); } }, 8);
  },
  lights: (u, t) => {
    const ba = (t - haA) * TAU / 2.6, [bx, by] = HG.beacon, face = 0.5 + 0.5 * Math.sin(ba);
    const ls: Light[] = [
      { k: "spot", x: 300, y: 200, r: 1000, i: 0.14, col: MOON },
      { k: "cone", ox: HG.lamp[0], oy: HG.lamp[1], tx: HG.lamp[0] - 700, ty: HG.lamp[1] + 140, w: 200, r: 230, i: 0.5, col: HEADLAMP, beam: 0.45 },
      { k: "cone", ox: bx, oy: by, tx: bx + 520 * Math.cos(ba), ty: 940 + 120 * Math.sin(ba), w: 140, r: 170, i: 0.3 + 0.18 * face, col: BEACON, beam: 0.3 },
      { k: "spot", x: haManX(t) + 60, y: haMY(t) - 0.6 * HA_MH, r: 320, i: 0.25, col: TORCH },
    ];
    const S = JC.get("haS"); if (S) { const cn = torchConeOf(S, 700, 170, 0.66 * flick(t + 2), TORCH, 0.8); if (cn) ls.push(cn); }
    const Kj = JC.get("haK"); if (Kj) ls.push(headlampCone(Kj, 420, 120, 0.6));
    return ls;
  },
  amb: () => 0.13,
  cam: (u, t) => ({ z: move(t, haA, haB, 1.06, 1.1), cx: move(t, haA, haB, 540, 548), cy: move(t, haA, haB, 960, 935), rot: 0 }),
};
function harnessPoint(J: Joints): P2 { const u = J.u, d = J.d; return [lerp(J.sh[0], J.hip[0], 0.28) + d * 0.087 * u, lerp(J.sh[1], J.hip[1], 0.28) - 0.01 * u]; }

// ======================================================================
// 6. TRAIL: dusk at Padang Tok Sheikh. The empty trail, the signboard, the mist. Nobody. Smash at [smash].
// ======================================================================
const [trA, trB] = SHOT_RANGE("trail");
const trPath = (y: number) => 560 + 120 * Math.sin((y - 760) * 0.004) - 40 * Math.sin((y - 760) * 0.011);
const trHalf = (y: number) => 14 + (y - 760) * 0.17;
function trSky(g: C2, p: Pal) {
  const gr = g.createLinearGradient(0, -300, 0, 820);
  if (lit(p)) { gr.addColorStop(0, "#6a5878"); gr.addColorStop(0.5, "#b4777a"); gr.addColorStop(0.85, "#e3a07a"); gr.addColorStop(1, "#f0c08e"); } else { gr.addColorStop(0, "#0c0e22"); gr.addColorStop(0.6, "#1c1a34"); gr.addColorStop(1, "#2e2840"); }
  g.fillStyle = gr; g.fillRect(-300, -300, W + 600, 1200);
  // the Kedah plains far below on the right, first kampung lights
  g.fillStyle = K(p, "#8a7a78", "#1a1a30"); g.fillRect(560, 730, 900, 60);
  g.strokeStyle = K(p, "rgba(255,230,190,0.5)", "rgba(80,90,120,0.5)"); g.lineWidth = 1; for (let k = 0; k < 8; k++) { g.beginPath(); g.moveTo(560, 740 + k * 6); g.lineTo(1460, 742 + k * 6); g.stroke(); }
  // ridges
  for (const [y, a, col] of [[700, 50, DF(p, 4)], [745, 30, DF(p, 3)]] as [number, number, string][]) { g.fillStyle = col; g.beginPath(); g.moveTo(-300, 900); for (let x = -300; x <= 620; x += 30) g.lineTo(x, y - a * Math.sin((x + 300) * 0.006) + 6 * hash(x)); g.lineTo(620, 900); g.closePath(); g.fill(); }
}
function trRow(g: C2, p: Pal, k: number) {
  const col = DF(p, [3, 2, 1][k]), y0 = [770, 820, 900][k], hh = [150, 260, 520][k], n = [26, 16, 7][k];
  for (let i = 0; i < n; i++) { const xs = i / (n - 1), x = -200 + xs * (W + 400) + 30 * hash(i + k * 10), yy = y0 + 20 * hash(i * 3 + k); if (Math.abs(x - trPath(yy)) < trHalf(yy) + hh * 0.15) continue; pine(g, p, x, yy, hh * (0.8 + 0.4 * hash(i * 7 + k)), col, 1200 + k * 50 + i, 0, k === 2 ? 1 : 0.4); }
  for (let i = 0; i < n * 2; i++) { const x = -200 + hash(i * 5 + k) * (W + 400), yy = y0 + 8; if (Math.abs(x - trPath(yy)) < trHalf(yy) + 10) continue; shrub(g, x, yy + 4, hh * 0.2, hh * 0.08, col, i + k * 30); }
}
function trGround(g: C2, p: Pal) {
  const gr = g.createLinearGradient(0, 760, 0, 2000); gr.addColorStop(0, K(p, "#8e8a62", "#0e1424")); gr.addColorStop(1, K(p, "#5e5a3a", "#05080f"));
  g.fillStyle = gr; g.fillRect(-300, 780, W + 600, 1300);
  // grassland patches (padang) + ferns
  for (let k = 0; k < 260; k++) { const y = 790 + Math.pow(hash(k * 3.1), 1.4) * 1200, x = hash(k * 5.7) * (W + 300) - 150, s = 0.3 + (y - 780) / 500; if (Math.abs(x - trPath(y)) < trHalf(y) + 8) continue; tuft(g, x, y, 22 * s, 8, 0.08, K(p, hash(k) > 0.5 ? "#a49a5e" : "#7a7a44", "#090f1c"), k, 1.4 * s); }
  // the path: worn earth, root steps, puddle, old boot marks
  g.fillStyle = K(p, "#a88a62", "#141c2e"); g.beginPath(); for (let y = 760; y <= 2000; y += 20) g.lineTo(trPath(y) - trHalf(y), y); for (let y = 2000; y >= 760; y -= 20) g.lineTo(trPath(y) + trHalf(y), y); g.closePath(); g.fill();
  g.strokeStyle = K(p, "#5a4630", "#060a12"); g.lineCap = "round";
  for (const y of [900, 1000, 1120, 1260, 1430, 1630, 1850]) { const s = 0.3 + (y - 780) / 500; g.lineWidth = 5 * s; g.beginPath(); g.moveTo(trPath(y) - trHalf(y) - 10, y + 4); g.quadraticCurveTo(trPath(y), y - 6 * s, trPath(y) + trHalf(y) + 10, y + 2); g.stroke(); }
  litter(g, p, 300, 820, 500, 1100, 140, 5, 1.2, 1.2); needles(g, p, -200, 800, W + 400, 1200, 700, 9, 1.4);
  for (let k = 0; k < 30; k++) { const y = 820 + hash(k * 2.9) * 1100; pebble(g, p, trPath(y) + (hash(k * 4.4) - 0.5) * trHalf(y) * 1.6, y, 2 + 6 * (y - 780) / 600, k + 30); }
  for (let k = 0; k < 10; k++) { const y = 900 + hash(k * 7.1) * 900; pineCone(g, p, hash(k * 3.3) * W, y, 4 + 6 * (y - 780) / 600, k); }
  // puddle reflecting the dusk sky
  g.fillStyle = K(p, "#e8b890", "#2a2a44"); g.beginPath(); g.ellipse(trPath(1360) + 20, 1360, 70, 12, 0, 0, TAU); g.fill(); g.strokeStyle = ink(p); g.lineWidth = 1.5; g.stroke();
  // ferns along the path edges
  const fc = K(p, "#5f6e40", "#08101c");
  for (const [y, sd] of [[980, -1], [1080, 1], [1300, -1], [1500, 1], [1720, -1]] as [number, number][]) { const x = trPath(y) + sd * (trHalf(y) + 30); for (let k = 0; k < 4; k++) fern(g, x, y, 60 + (y - 900) * 0.12, -1.2 + k * 0.6, 0.2, fc, y + k); }
  // the signboard (left): two timber posts, routed letters, an arrow to the summit
  const bx = 120, by = 790; g.fillStyle = K(p, "#6a4a2c", "#070b15"); g.fillRect(bx + 20, by, 14, 230); g.fillRect(bx + 250, by, 14, 230);
  box(g, p, bx, by - 10, 290, 110, K(p, "#8a6a42", "#0c1222"), 0.3, 141, 0.3, 3);
  g.fillStyle = K(p, "#f0e6cc", "#2a3550"); g.textAlign = "center"; g.textBaseline = "middle"; g.font = "bold 30px 'Courier New', monospace"; g.fillText("PADANG", bx + 145, by + 18); g.fillText("TOK SHEIKH", bx + 145, by + 52);
  g.font = "bold 16px 'Courier New', monospace"; g.fillText("GUNUNG JERAI", bx + 145, by + 82);
  box(g, p, bx + 30, by + 110, 220, 36, K(p, "#7a5a36", "#0b111e"), 0.2, 142, 0.3, 2); g.fillStyle = K(p, "#f0e6cc", "#2a3550"); g.font = "bold 18px 'Courier New', monospace"; g.fillText("PUNCAK  →", bx + 140, by + 128);
  moss(g, p, bx + 40, by + 225, 18, 3, 0.5); for (let k = 0; k < 3; k++) mushroom(g, p, bx + 262 + k * 9, by + 230, 12, k, 0.1);
}
function box(g: C2, p: Pal, x: number, y: number, w: number, h: number, fill: string, _hatch: number, _seed: number, _dir: number, edge: number) {
  g.fillStyle = fill; g.fillRect(x, y, w, h); g.strokeStyle = ink(p); g.lineWidth = edge; g.strokeRect(x, y, w, h);
  if (lit(p)) { g.strokeStyle = "rgba(40,24,12,0.35)"; g.lineWidth = 1; for (let k = 1; k < h / 10; k++) { g.beginPath(); g.moveTo(x + 4, y + k * 10 + 2 * Math.sin(k)); g.lineTo(x + w - 4, y + k * 10); g.stroke(); } }
}
const trShot: Shot = {
  name: "trail", a: trA, b: trB, dust: 0.25,
  draw: (c, p, u, t, L) => {
    const br = breeze(t), cr = cricketsOn(t), mi = mist(t), dk = clamp((t - trA) / (trB - trA));
    L(0.35); cached(c, p, "tr-sky", -300, -300, W + 600, 1200, (g) => trSky(g, p));
    glow(c, p, 900, 700, 320, "255,150,100", 0.22 * (1 - dk)); clouds(c, p, t, 220, 5, 9, 0.35);
    for (let k = 0; k < 10; k++) { const tw = 0.5 + 0.5 * Math.sin(t * 0.9 + k * 2.7); glow(c, p, 640 + hash(k * 3.3) * 420, 735 + hash(k * 5.1) * 45, 8, "255,210,140", 0.6 * tw * dk + 0.2); c.fillStyle = K(p, `rgba(255,236,190,${0.7 * tw})`, `rgba(255,210,150,${0.5 + 0.4 * tw})`); c.fillRect(640 + hash(k * 3.3) * 420, 735 + hash(k * 5.1) * 45, 2, 2); }
    for (let k = 0; k < 5; k++) { const ph = (t - trA) * 0.06 + 0.1, bx2 = lerp(W + 80, -100, ph) + Math.abs(k - 2) * 24, by2 = 300 + Math.abs(k - 2) * 12 + 6 * Math.sin(t + k); bird(c, p, bx2, by2, 9, t * 5.5 + k * 0.7); }
    { const ba = move(t, trA + 1.5, trB, 0, 1); if (ba > 0.01) { c.globalAlpha = ba; for (let k = 0; k < 2; k++) { const ph = ((t - trA) * 0.1 + k * 0.5) % 1; bat(c, p, lerp(-40, W + 40, ph), 460 + 60 * k + 20 * Math.sin(ph * 12), 10, t * 13 + k); } c.globalAlpha = 1; } }
    for (let k = 0; k < 3; k++) { L([0.5, 0.7, 0.88][k]); cached(c, p, "tr-row" + k, -300, 100, W + 600, 1000, (g) => trRow(g, p, k)); fogBand(c, p, [780, 840, 920][k], [50, 60, 80][k], 0.3 + 0.35 * mi, t * (0.6 + 0.2 * k), k + 2); }
    L(1); cached(c, p, "tr-ground", -300, 680, W + 600, 1400, (g) => trGround(g, p));
    // live: near pines sway, a marker ribbon on a branch fluttering, grass sway, fireflies, a moth, a frog, mist creeping over the path
    pine(c, p, 960, 1180, 820, DF(p, 0), 1301, 0.5 * Math.sin(t * 0.5) * br, 1);
    { const rx = 880, ry = 640; c.strokeStyle = K(p, "#c0392b", "#1a0c14"); c.lineWidth = 4; for (let k = 0; k < 2; k++) { c.beginPath(); c.moveTo(rx, ry); c.quadraticCurveTo(rx - 14, ry + 16 + 4 * Math.sin(t * 2 + k), rx - 24 - 6 * Math.sin(t * 1.7 + k) * br, ry + 34 + k * 8); c.stroke(); } }
    for (let k = 0; k < 10; k++) { const y = 1100 + k * 40, x = (k % 2 ? 140 : 860) + 40 * hash(k); tuft(c, x, y, 46, 8, 0.07 * Math.sin(t * 0.7 + k) * br, K(p, "#a49a5e", "#090f1c"), 500 + k, 2); }
    for (let k = 0; k < 10; k++) firefly(c, p, 100 + hash(k * 3.1) * 880, 860 + hash(k * 5.3) * 300 + 10 * Math.sin(t * 0.5 + k), dk * cr * Math.max(0, Math.sin(t * 1.1 + k * 2.2)));
    { const a = t * 1.2; moth(c, p, 300 + Math.cos(a) * 30, 760 + Math.sin(a * 1.4) * 14, 4, Math.sin(t * 20)); }
    frog(c, p, trPath(1360) + 100, 1370, 11, t, 6);
    fogBand(c, p, 1000, 90, 0.25 + 0.3 * mi, t * 0.8, 9); fogSheet(c, p, 860, 1120, 0.2 + 0.25 * mi);
    fg(c, p, L, () => { c.lineWidth = 7; c.beginPath(); c.moveTo(W + 60, 60); c.quadraticCurveTo(950, 90 + 6 * Math.sin(t * 0.7) * br, 860, 170); c.stroke(); for (let k = 1; k < 10; k++) { const f = k / 10, x = lerp(W + 60, 860, f), y = lerp(60, 170, f * f) + 6 * Math.sin(t * 0.7) * br * f; c.lineWidth = 4; c.beginPath(); c.moveTo(x, y); c.lineTo(x - 16, y + 44); c.moveTo(x, y); c.lineTo(x + 14, y + 46); c.stroke(); } for (let k = 0; k < 8; k++) tuft(c, -20 + k * 14, 1960, 170 + 40 * hash(k), 5, 0.05 * Math.sin(t * 0.7 + k) * br, c.fillStyle as string, k + 990, 5); }, 7);
  },
  lights: (u, t) => [
    { k: "spot", x: 900, y: 700, r: 1500, i: 0.6 - 0.32 * u, col: DUSK },
    { k: "spot", x: 540, y: 250, r: 900, i: 0.22 - 0.1 * u, col: DUSK },
    { k: "spot", x: 280, y: 860, r: 360, i: 0.12, col: DUSK },
  ],
  amb: (u) => 0.28 - 0.1 * u,
  cam: (u, t) => ({ z: move(t, trA, trB, 1.05, 1.13), cx: move(t, trA, trB, 540, 530), cy: move(t, trA, trB, 960, 930), rot: 0 }),
};

// ======================================================================
// 7. END: black (the end card is the engine's).
// ======================================================================
const [enA, enB] = SHOT_RANGE("end");
const enShot: Shot = { name: "end", a: enA, b: enB, draw: (c) => { c.fillStyle = "#000"; c.fillRect(-W, -H, 3 * W, 3 * H); }, lights: () => [], amb: () => 0, cam: () => ({ z: 1.05, cx: W / 2, cy: H / 2, rot: 0 }) };

export const SHOTS_B: Shot[] = [boShot, siShot, roShot, foShot, haShot, trShot, enShot];
