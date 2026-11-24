// Horror5 "Pokok Terap" shots B: tree, prayer, bridge, memory, leave, night, end (true story, documentary; calm, smooth, synced).
// Two passes (dark navy / lit woodcut paper) x light map. Static scenery is painted ONCE per pass (and per resolution) into module-level
// offscreen canvases; only living details are drawn per frame. Deterministic: hash() seeds only. Times only via CUE / SHOT_RANGE /
// breathPhase / heartPulse / cricketsOn / mist. People come from ./cast (remaja, ustaz, orangKampung, terap, sawit).
import { C2, Pal } from "../horror1/paint";
import { Shot, Light, RGB, SHOT_RANGE, CUE, W, H, SIZE, MOON, TORCH, WARM, DUSK, NOON, move, settle, breathPhase, heartPulse, cricketsOn, breeze, flick, mist } from "./types";
import { lit, fg, fogBand, hash, clamp, lerp } from "./kit";
import { remaja, ustaz, orangKampung, terap, sawit, SidePose, Joints } from "./cast";
import { handAnchor } from "../horror2/rig";

const TAU = Math.PI * 2;
type P2 = [number, number];
type LayerFn = (d: number) => void;
const K = (p: Pal, l: string, d: string) => (lit(p) ? l : d);
const ink = (p: Pal) => (lit(p) ? p.ink : "#04070d");
const hs = (i: number, s = 0) => hash(i * 12.9898 + s * 78.233);
const PAD = 160;
const mixRGB = (a: RGB, b: RGB, f: number): RGB => [lerp(a[0], b[0], f), lerp(a[1], b[1], f), lerp(a[2], b[2], f)];
/** integral of an eased 0→1 speed ramp of duration R, from 0 to tau (distance at unit top speed) */
const rampInt = (tau: number, R: number) => { if (tau <= 0) return 0; if (tau >= R) return tau - R / 2; const x = tau / R; return R * (x * x * x - (x * x * x * x) / 2); };

// ================================================================= caches (per key + pass + resolution)
const CV = new Map<string, HTMLCanvasElement>();
function layer(c: C2, p: Pal, key: string, x: number, y: number, w: number, h: number, res: number, paint: (g: C2) => void, alpha = 1) {
  if (alpha <= 0.003) return;
  const k = key + ":" + p.mode + ":" + res; let cv = CV.get(k);
  if (!cv) {
    cv = document.createElement("canvas"); cv.width = Math.ceil(w * res); cv.height = Math.ceil(h * res);
    const g = cv.getContext("2d")!; g.scale(res, res); g.translate(-x, -y); g.lineCap = "round"; g.lineJoin = "round"; paint(g); CV.set(k, cv);
  }
  const a0 = c.globalAlpha; c.globalAlpha = a0 * alpha; c.drawImage(cv, x, y, w, h); c.globalAlpha = a0;
}
const full = (c: C2, p: Pal, key: string, paint: (g: C2) => void, res = 1, alpha = 1) => layer(c, p, key, -PAD, -PAD, W + 2 * PAD, H + 2 * PAD, res, paint, alpha);
/** glow only in the dark pass (the lit pass gets its glow from the light map) */
function glow(c: C2, p: Pal, x: number, y: number, r: number, rgb: string, a: number) {
  if (lit(p) || a <= 0.003) return;
  const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${rgb},${clamp(a)})`); g.addColorStop(1, `rgba(${rgb},0)`);
  c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r);
}
function fogSheet(c: C2, p: Pal, y0: number, y1: number, a: number, litCol = "214,206,188", darkCol = "64,80,108") {
  const col = lit(p) ? litCol : darkCol;
  const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, `rgba(${col},0)`); g.addColorStop(0.5, `rgba(${col},${clamp(a)})`); g.addColorStop(1, `rgba(${col},0)`);
  c.fillStyle = g; c.fillRect(-PAD - 200, y0, W + 2 * PAD + 400, y1 - y0);
}
/** world view (own crane/tilt): layer depth d at parallax factor f */
type View = { k: number; fx: number; fy: number };
function LV(c: C2, L: LayerFn, d: number, V: View, f: number) {
  L(d); const kd = 1 + (V.k - 1) * f; c.translate(540, 960); c.scale(kd, kd); c.translate(-(540 + (V.fx - 540) * f), -(960 + (V.fy - 960) * f));
}
const toV = (V: View, x: number, y: number): P2 => [540 + (x - V.fx) * V.k, 960 + (y - V.fy) * V.k];

// ================================================================= nature + kampung kit
function tuft(c: C2, x: number, y: number, h: number, n: number, sway: number, col: string, seed = 0, lw = 2) {
  c.strokeStyle = col; c.lineCap = "round";
  for (let i = 0; i < n; i++) {
    const hh = h * (0.55 + 0.45 * hs(i, seed)), sp = (hs(i, seed + 1) - 0.5) * 1.1, bx = x + (i - n / 2) * 1.8;
    c.lineWidth = lw * (0.7 + 0.5 * hs(i, seed + 2)); c.beginPath(); c.moveTo(bx, y);
    c.quadraticCurveTo(bx + sp * hh * 0.3, y - hh * 0.6, bx + sp * hh * 0.7 + sway * hh, y - hh); c.stroke();
  }
}
function frond(c: C2, x: number, y: number, len: number, ang: number, droop: number, seed: number, col: string, o: { lw?: number; dry?: number; lf?: number } = {}) {
  const dx = Math.cos(ang), dy = Math.sin(ang);
  const x1 = x + dx * len * 0.55, y1 = y + dy * len * 0.55 - len * 0.12 * (1 - droop), x2 = x + dx * len, y2 = y + dy * len + droop * len * 0.55;
  const lw = o.lw ?? Math.max(1.2, len * 0.012), dry = o.dry ?? 0, LF = o.lf ?? 0.2, n = Math.max(8, Math.round(len / 13));
  c.strokeStyle = col; c.lineCap = "round"; c.lineWidth = lw;
  c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x1, y1, x2, y2); c.stroke();
  c.lineWidth = Math.max(0.7, lw * 0.55); c.beginPath();
  for (let i = 2; i < n; i++) {
    const q = i / n, a = 1 - q, px = a * a * x + 2 * a * q * x1 + q * q * x2, py = a * a * y + 2 * a * q * y1 + q * q * y2;
    const tx = 2 * a * (x1 - x) + 2 * q * (x2 - x1), ty = 2 * a * (y1 - y) + 2 * q * (y2 - y1), tl = Math.hypot(tx, ty) || 1, ux = tx / tl, uy = ty / tl;
    const Lf = len * LF * Math.pow(Math.sin(Math.PI * (0.12 + 0.85 * q)), 0.7) * (0.8 + 0.4 * hs(i, seed));
    for (const sd of [-1, 1]) {
      if (dry > 0 && hs(i * 2 + sd, seed + 7) < dry * 0.45) continue;
      const la = 0.95 * sd, cx = ux * Math.cos(la) - uy * Math.sin(la), cy = ux * Math.sin(la) + uy * Math.cos(la);
      c.moveTo(px, py); c.quadraticCurveTo(px + cx * Lf * 0.6, py + cy * Lf * 0.6, px + cx * Lf, py + cy * Lf + Lf * 0.35 * (1 + dry));
    }
  }
  c.stroke();
}
function fern(c: C2, x: number, y: number, s: number, sway: number, seed: number, col: string) {
  for (let k = 0; k < 6; k++) { const a = -Math.PI / 2 + (k / 5 - 0.5) * 2.3 + sway * 0.12 * Math.sin(seed + k); frond(c, x, y, s * (0.6 + 0.4 * hs(k, seed)), a, 0.5, seed * 7 + k, col, { lf: 0.24, lw: Math.max(0.8, s * 0.02) }); }
}
/** leafy bush / undergrowth mass: many leaves in a dome, carved highlights in the lit pass */
function bush(g: C2, p: Pal, x: number, y: number, w: number, h: number, seed: number, col: string, hi = 0.5) {
  g.fillStyle = col; g.beginPath(); g.ellipse(x, y, w * 0.48, h * 0.7, 0, Math.PI, 0); g.fill();
  const n = Math.min(500, Math.round((w * h) / 260));
  for (let i = 0; i < n; i++) {
    const a = Math.PI + hs(i, seed) * Math.PI, r = Math.sqrt(hs(i, seed + 1)), lx = x + Math.cos(a) * r * w * 0.52, ly = y + Math.sin(a) * r * h * 0.95, s = (6 + 9 * hs(i, seed + 2)) * Math.max(0.6, w / 300);
    const an = hs(i, seed + 3) * TAU; g.fillStyle = col; g.beginPath(); g.ellipse(lx, ly, s, s * 0.42, an, 0, TAU); g.fill();
    if (lit(p) && hs(i, seed + 4) < hi * (1 - r * 0.3) && ly < y - h * 0.2) { g.strokeStyle = "rgba(240,232,206,0.5)"; g.lineWidth = 1; g.beginPath(); g.moveTo(lx - Math.cos(an) * s * 0.8, ly - Math.sin(an) * s * 0.8); g.lineTo(lx + Math.cos(an) * s * 0.8, ly + Math.sin(an) * s * 0.8); g.stroke(); }
  }
}
function litter(g: C2, p: Pal, x0: number, x1: number, y0: number, y1: number, n: number, s0: number, s1: number, seed: number) {
  for (let i = 0; i < n; i++) {
    const q = hs(i, seed + 1), x = x0 + hs(i, seed) * (x1 - x0), y = y0 + q * (y1 - y0), s = lerp(s0, s1, q), a = hs(i, seed + 2) * TAU;
    g.strokeStyle = K(p, hs(i, seed + 3) > 0.5 ? "#6a5a3c" : "#3e3322", hs(i, seed + 3) > 0.6 ? "#121a2a" : "#0a101d"); g.lineWidth = Math.max(0.8, 1.6 * s);
    g.beginPath(); g.moveTo(x - Math.cos(a) * 7 * s, y - Math.sin(a) * 2.5 * s); g.quadraticCurveTo(x, y - 2 * s, x + Math.cos(a) * 7 * s, y + Math.sin(a) * 2.5 * s); g.stroke();
  }
}
/** big leathery terap leaf lying on the ground (ellipse + midrib) */
function terapLeaf(g: C2, p: Pal, x: number, y: number, s: number, a: number, seed: number) {
  g.save(); g.translate(x, y); g.rotate(a); g.scale(1, 0.45);
  g.fillStyle = K(p, ["#7a6440", "#5e4a2e", "#8e7448"][Math.floor(hs(seed, 1) * 3)], "#0a0f1b"); g.beginPath(); g.ellipse(0, 0, 16 * s, 9 * s, 0, 0, TAU); g.fill();
  if (lit(p)) { g.strokeStyle = "rgba(30,20,10,0.55)"; g.lineWidth = 1; g.beginPath(); g.moveTo(-15 * s, 0); g.lineTo(15 * s, 0); for (let k = -2; k <= 2; k++) { g.moveTo(k * 5 * s, 0); g.lineTo(k * 5 * s + 4 * s, -7 * s); g.moveTo(k * 5 * s, 0); g.lineTo(k * 5 * s + 4 * s, 7 * s); } g.stroke(); }
  g.restore();
}
/** fallen terap fruit (round, knobbly) */
function terapFruit(g: C2, p: Pal, x: number, y: number, r: number, seed: number) {
  g.fillStyle = K(p, "#8a7a3a", "#0c1220"); g.beginPath(); g.ellipse(x, y - r * 0.8, r, r * 0.85, 0, 0, TAU); g.fill();
  if (lit(p)) { g.fillStyle = "rgba(40,30,10,0.45)"; for (let k = 0; k < 9; k++) { const a = hs(k, seed) * TAU, d = hs(k, seed + 1) * r * 0.8; g.beginPath(); g.arc(x + Math.cos(a) * d, y - r * 0.8 + Math.sin(a) * d * 0.8, r * 0.1, 0, TAU); g.fill(); } }
}
function mushrooms(g: C2, p: Pal, x: number, y: number, s: number, seed: number) {
  for (let k = 0; k < 4; k++) {
    const mx = x + (k - 1.5) * 9 * s + hs(k, seed) * 4 * s, hh = (6 + 7 * hs(k, seed + 1)) * s;
    g.fillStyle = K(p, "#e8e0cc", "#2c3854"); g.fillRect(mx - 1.2 * s, y - hh, 2.4 * s, hh); g.beginPath(); g.ellipse(mx, y - hh, 5.5 * s, 3 * s, 0, Math.PI, 0); g.fill();
    if (lit(p)) { g.strokeStyle = "rgba(30,20,10,0.6)"; g.lineWidth = 1; g.beginPath(); g.ellipse(mx, y - hh, 5.5 * s, 3 * s, 0, Math.PI, 0); g.stroke(); }
  }
}
function busut(g: C2, p: Pal, x: number, y: number, s: number) {
  g.fillStyle = K(p, "#9a7a52", "#121a2b"); g.beginPath(); g.moveTo(x - 40 * s, y); g.quadraticCurveTo(x - 30 * s, y - 50 * s, x - 6 * s, y - 92 * s); g.quadraticCurveTo(x + 4 * s, y - 100 * s, x + 12 * s, y - 70 * s); g.quadraticCurveTo(x + 30 * s, y - 40 * s, x + 44 * s, y); g.closePath(); g.fill();
  if (lit(p)) { g.strokeStyle = "rgba(40,26,12,0.6)"; g.lineWidth = 1.3; for (let k = 0; k < 9; k++) { const yy = y - k * 10 * s; g.beginPath(); g.moveTo(x - 30 * s + k * 3 * s, yy); g.lineTo(x - 18 * s + k * 3 * s, yy - 8 * s); g.stroke(); } }
}
function rock(g: C2, p: Pal, x: number, y: number, s: number, seed: number) {
  g.fillStyle = K(p, "#8e8676", "#111827"); g.beginPath(); g.moveTo(x - s, y);
  for (let k = 0; k <= 6; k++) { const a = Math.PI + (k / 6) * Math.PI; g.lineTo(x + Math.cos(a) * s * (0.85 + 0.3 * hs(k, seed)), y + Math.sin(a) * s * 0.6 * (0.8 + 0.4 * hs(k, seed + 1))); }
  g.closePath(); g.fill(); g.strokeStyle = ink(p); g.lineWidth = 1.2; g.stroke();
  if (lit(p)) { g.strokeStyle = "rgba(250,244,226,0.5)"; g.beginPath(); g.moveTo(x - s * 0.6, y - s * 0.35); g.lineTo(x, y - s * 0.55); g.stroke(); }
}
/** coconut palm: leaning ringed trunk + drooping fronds + nuts */
function kelapa(g: C2, x: number, y: number, h: number, seed: number, col: string, sway = 0, lean = 0.12) {
  const tx = x + lean * h * (hs(seed, 1) > 0.5 ? 1 : -1), ty = y - h;
  g.strokeStyle = col; g.lineCap = "round"; g.lineWidth = Math.max(2, h * 0.035);
  g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + (tx - x) * 0.2, y - h * 0.55, tx, ty); g.stroke();
  for (let i = 0; i < 11; i++) { const a = -Math.PI / 2 + (i / 10 - 0.5) * 3.6 + 0.05 * Math.sin(seed + i) * sway; frond(g, tx, ty, h * (0.32 + 0.1 * hs(i, seed)), a, 0.85, seed * 3 + i, col, { lw: Math.max(1, h * 0.012), lf: 0.18 }); }
  g.fillStyle = col; for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(tx + (k - 1.5) * h * 0.018, ty + h * 0.025, h * 0.016, 0, TAU); g.fill(); }
}
function pisang(g: C2, p: Pal, x: number, y: number, h: number, seed: number, col: string, sway = 0) {
  g.fillStyle = col; g.fillRect(x - h * 0.03, y - h * 0.55, h * 0.06, h * 0.55);
  for (let i = 0; i < 7; i++) {
    const a = -Math.PI / 2 + (i / 6 - 0.5) * 2.8 + 0.06 * Math.sin(seed + i) * sway, L = h * (0.45 + 0.15 * hs(i, seed)), bx = x, by = y - h * 0.55;
    const ex = bx + Math.cos(a) * L, ey = by + Math.sin(a) * L + L * 0.35;
    g.strokeStyle = col; g.lineWidth = Math.max(1, h * 0.015); g.beginPath(); g.moveTo(bx, by); g.quadraticCurveTo(bx + Math.cos(a) * L * 0.6, by + Math.sin(a) * L * 0.6 - L * 0.1, ex, ey); g.stroke();
    g.fillStyle = col; g.beginPath(); g.moveTo(bx, by); g.quadraticCurveTo(bx + Math.cos(a) * L * 0.6 - Math.sin(a) * h * 0.08, by + Math.sin(a) * L * 0.6 - L * 0.1 + Math.cos(a) * h * 0.08, ex, ey);
    g.quadraticCurveTo(bx + Math.cos(a) * L * 0.6, by + Math.sin(a) * L * 0.6 - L * 0.1, bx, by); g.fill();
    if (lit(p)) { g.strokeStyle = "rgba(240,232,206,0.4)"; g.lineWidth = 1; for (let k = 1; k < 5; k++) { const f = k / 5, px = lerp(bx, ex, f), py = lerp(by, ey, f) - L * 0.1 * Math.sin(Math.PI * f); g.beginPath(); g.moveTo(px, py); g.lineTo(px - Math.sin(a) * h * 0.05, py + Math.cos(a) * h * 0.05); g.stroke(); } }
  }
}
/** kampung stilt house, front facade. (x,y) = ground at the left stilt, s = px per metre. Returns the window rects (live glow). */
function rumahWins(x: number, y: number, s: number): [number, number, number, number][] {
  const wy = y - 1.5 * s - 2.0 * s; return [[x + 1.0 * s, wy, 1.0 * s, 1.1 * s], [x + 5.8 * s, wy, 1.0 * s, 1.1 * s], [x + 9.3 * s, wy + 0.1 * s, 0.8 * s, 0.9 * s]];
}
function rumah(g: C2, p: Pal, x: number, y: number, s: number, seed: number, o: { door?: boolean; kitchen?: boolean } = {}) {
  const wall = K(p, "#c8b894", "#121a2c"), wall2 = K(p, "#a8946c", "#0e1526"), roof = K(p, "#8a8274", "#141c2e"), dk = K(p, "#2a2016", "#04070d");
  const fl = y - 1.5 * s, top = fl - 2.7 * s, wd = 8 * s;
  g.fillStyle = K(p, "rgba(40,24,12,0.35)", "rgba(0,0,0,0.5)"); g.fillRect(x - 0.3 * s, y - 0.1 * s, wd + 0.6 * s, 0.2 * s);
  g.fillStyle = dk; for (let k = 0; k <= 4; k++) g.fillRect(x + k * 2 * s - 0.1 * s, fl, 0.2 * s, 1.5 * s);           // stilts on concrete pads
  g.fillStyle = K(p, "#b8b0a0", "#1a2236"); for (let k = 0; k <= 4; k++) g.fillRect(x + k * 2 * s - 0.2 * s, y - 0.2 * s, 0.4 * s, 0.2 * s);
  g.fillStyle = wall; g.fillRect(x, top, wd, 2.7 * s);
  if (lit(p)) { g.strokeStyle = "rgba(40,28,14,0.5)"; g.lineWidth = Math.max(0.8, s * 0.03); for (let yy = top + 0.22 * s; yy < fl; yy += 0.22 * s) { g.beginPath(); g.moveTo(x, yy); g.lineTo(x + wd, yy); g.stroke(); } }
  g.fillStyle = wall2; g.fillRect(x, fl - 0.25 * s, wd, 0.25 * s);
  // windows (frames; glass drawn live) + door
  for (const [wx, wy, ww, wh] of rumahWins(x, y, s).slice(0, 2)) { g.fillStyle = dk; g.fillRect(wx - 0.08 * s, wy - 0.08 * s, ww + 0.16 * s, wh + 0.16 * s); }
  if (o.door !== false) { g.fillStyle = K(p, "#6a5034", "#080c16"); g.fillRect(x + 3.4 * s, top + 0.5 * s, 1.0 * s, 2.0 * s); g.strokeStyle = ink(p); g.lineWidth = 1.5; g.strokeRect(x + 3.4 * s, top + 0.5 * s, 1.0 * s, 2.0 * s); }
  // concrete front stairs (Kelantan style) with tiled risers
  for (let k = 0; k < 5; k++) { g.fillStyle = K(p, k % 2 ? "#d8cfb8" : "#c4b89a", "#161e32"); g.fillRect(x + 3.2 * s - k * 0.1 * s, fl + k * 0.3 * s, 1.4 * s + k * 0.2 * s, 0.3 * s); }
  // zinc roof: gable, corrugations + rust streaks
  g.fillStyle = roof; g.beginPath(); g.moveTo(x - 0.6 * s, top + 0.1 * s); g.lineTo(x + wd * 0.5, top - 2.3 * s); g.lineTo(x + wd + 0.6 * s, top + 0.1 * s); g.closePath(); g.fill();
  g.strokeStyle = ink(p); g.lineWidth = 2; g.stroke();
  if (lit(p)) {
    g.strokeStyle = "rgba(30,24,18,0.45)"; g.lineWidth = 1; for (let k = 1; k < 26; k++) { const xx = x - 0.6 * s + (k / 26) * (wd + 1.2 * s), yt = top - 2.3 * s + Math.abs(xx - (x + wd * 0.5)) / (wd * 0.5 + 0.6 * s) * 2.4 * s; g.beginPath(); g.moveTo(xx, yt); g.lineTo(xx, top + 0.1 * s); g.stroke(); }
    g.strokeStyle = "rgba(130,64,30,0.4)"; g.lineWidth = Math.max(1.5, s * 0.08); for (let k = 0; k < 9; k++) { const xx = x + hs(k, seed) * wd, yt = top - 2.3 * s + Math.abs(xx - (x + wd * 0.5)) / (wd * 0.5) * 2.3 * s; g.beginPath(); g.moveTo(xx, yt + 0.1 * s); g.lineTo(xx + 0.05 * s, top); g.stroke(); }
  }
  // gable vent (ukiran) + TV antenna
  g.fillStyle = dk; g.beginPath(); g.moveTo(x + wd * 0.5, top - 1.6 * s); g.lineTo(x + wd * 0.5 - 0.6 * s, top - 0.9 * s); g.lineTo(x + wd * 0.5 + 0.6 * s, top - 0.9 * s); g.closePath(); g.fill();
  g.strokeStyle = dk; g.lineWidth = Math.max(1, s * 0.05); g.beginPath(); g.moveTo(x + wd * 0.7, top - 1.2 * s); g.lineTo(x + wd * 0.7, top - 3.6 * s); for (let k = 0; k < 4; k++) { g.moveTo(x + wd * 0.7 - (0.6 - k * 0.1) * s, top - (3.6 - k * 0.3) * s); g.lineTo(x + wd * 0.7 + (0.6 - k * 0.1) * s, top - (3.6 - k * 0.3) * s); } g.stroke();
  if (o.kitchen !== false) { // lean-to kitchen at the right, lower, with its own window (live glow)
    g.fillStyle = wall2; g.fillRect(x + wd, fl - 2.2 * s, 2.4 * s, 2.2 * s);
    g.fillStyle = roof; g.beginPath(); g.moveTo(x + wd - 0.1 * s, fl - 2.5 * s); g.lineTo(x + wd + 2.8 * s, fl - 1.9 * s); g.lineTo(x + wd + 2.8 * s, fl - 1.7 * s); g.lineTo(x + wd - 0.1 * s, fl - 2.2 * s); g.closePath(); g.fill();
    g.fillStyle = dk; g.fillRect(x + 9.3 * s - 0.08 * s, fl - 1.9 * s, 0.96 * s, 1.06 * s); g.fillRect(x + wd + 2.2 * s, fl, 0.15 * s, 1.5 * s);
    g.fillStyle = K(p, "#5a6a7a", "#0c1424"); g.fillRect(x + wd + 1.2 * s, fl - 3.4 * s, 0.9 * s, 0.9 * s); g.fillRect(x + wd + 1.3 * s, fl - 2.5 * s, 0.1 * s, 0.5 * s); g.fillRect(x + wd + 1.9 * s, fl - 2.5 * s, 0.1 * s, 0.5 * s); // water tank
  }
}
function powerPole(g: C2, p: Pal, x: number, y: number, h: number) {
  g.fillStyle = K(p, "#3a3834", "#05070d"); g.fillRect(x - h * 0.012, y - h, h * 0.024, h); g.fillRect(x - h * 0.08, y - h * 0.94, h * 0.16, h * 0.015);
  for (const dx of [-0.07, 0, 0.07]) { g.fillStyle = K(p, "#d8d0c0", "#1a2236"); g.fillRect(x + dx * h - 2, y - h * 0.955, 4, 5); }
}
/** hurricane lantern (pelita minyak tanah): base, glass globe (live glow), wire handle */
function lantern(c: C2, p: Pal, x: number, y: number, s: number, on: number) {
  c.fillStyle = K(p, "#5a4a38", "#0a0f1b"); c.fillRect(x - 9 * s, y - 7 * s, 18 * s, 7 * s);
  c.fillStyle = K(p, `rgba(255,236,190,${0.6 + 0.4 * on})`, `rgba(255,200,120,${0.35 + 0.6 * on})`); c.beginPath(); c.ellipse(x, y - 17 * s, 8 * s, 11 * s, 0, 0, TAU); c.fill();
  c.strokeStyle = ink(p); c.lineWidth = Math.max(1, 1.3 * s); c.beginPath(); c.moveTo(x - 9 * s, y - 7 * s); c.lineTo(x - 9 * s, y - 28 * s); c.moveTo(x + 9 * s, y - 7 * s); c.lineTo(x + 9 * s, y - 28 * s); c.stroke();
  c.fillStyle = K(p, "#5a4a38", "#0a0f1b"); c.fillRect(x - 7 * s, y - 31 * s, 14 * s, 4 * s);
  c.beginPath(); c.arc(x, y - 33 * s, 8 * s, Math.PI, 0); c.stroke();
  c.fillStyle = K(p, "#fff6dc", "rgba(255,236,190,0.95)"); c.beginPath(); c.ellipse(x, y - 15 * s, 1.6 * s, 3.2 * s * (0.9 + 0.1 * on), 0, 0, TAU); c.fill();
  glow(c, p, x, y - 16 * s, 60 * s, "255,200,130", 0.45 * on);
}
// ---------------------------------------------------------------- small living things
function firefly(c: C2, p: Pal, x: number, y: number, t: number, seed: number, a = 1) {
  const pulse = Math.pow(0.5 + 0.5 * Math.sin(t * (1.2 + 0.7 * hs(seed, 1)) + seed * 5), 3) * a;
  if (pulse < 0.02) return;
  if (lit(p)) { c.fillStyle = `rgba(255,250,210,${0.6 * pulse})`; c.beginPath(); c.arc(x, y, 2.2, 0, TAU); c.fill(); return; }
  const g = c.createRadialGradient(x, y, 0, x, y, 13); g.addColorStop(0, `rgba(215,255,160,${0.9 * pulse})`); g.addColorStop(1, "rgba(215,255,160,0)"); c.fillStyle = g; c.fillRect(x - 13, y - 13, 26, 26);
}
function moth(c: C2, p: Pal, x: number, y: number, s: number, t: number, seed: number) {
  const f = 0.35 + 0.65 * Math.abs(Math.sin(t * 13 + seed * 3)); c.fillStyle = K(p, "#4a4032", "#141c2e");
  for (const sd of [-1, 1]) { c.beginPath(); c.moveTo(x, y); c.lineTo(x + sd * 9 * s * f, y - 6 * s); c.lineTo(x + sd * 7 * s * f, y + 4 * s); c.closePath(); c.fill(); }
  c.fillRect(x - 0.8 * s, y - 4 * s, 1.6 * s, 8 * s);
}
function bat(c: C2, p: Pal, x: number, y: number, s: number, t: number, seed: number) {
  const f = Math.sin(t * 10 + seed); c.fillStyle = K(p, "#1a140e", "#03050a");
  c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x - 9 * s, y - 8 * s * f, x - 18 * s, y - 2 * s - 6 * s * f); c.lineTo(x - 12 * s, y + 2 * s); c.lineTo(x - 6 * s, y + 1 * s);
  c.lineTo(x, y + 4 * s); c.lineTo(x + 6 * s, y + 1 * s); c.lineTo(x + 12 * s, y + 2 * s); c.lineTo(x + 18 * s, y - 2 * s - 6 * s * f); c.quadraticCurveTo(x + 9 * s, y - 8 * s * f, x, y); c.fill();
}
function bird(c: C2, p: Pal, x: number, y: number, s: number, flap: number, col?: string) {
  const f = Math.sin(flap); c.strokeStyle = col ?? ink(p); c.lineWidth = Math.max(1.2, s * 0.14); c.lineCap = "round";
  c.beginPath(); c.moveTo(x - s, y - s * 0.5 * f); c.quadraticCurveTo(x - s * 0.45, y - s * 0.35 - s * 0.2 * f, x, y); c.quadraticCurveTo(x + s * 0.45, y - s * 0.35 - s * 0.2 * f, x + s, y - s * 0.5 * f); c.stroke();
}
function perched(c: C2, p: Pal, x: number, y: number, s: number, t: number, seed: number, dir = 1) {
  const tilt = 0.25 * Math.sin(t * 0.9 + seed) + 0.2 * Math.pow(Math.max(0, Math.sin(t * 0.55 + seed * 2)), 8), col = K(p, "#2a2218", "#04070d");
  c.save(); c.translate(x, y); c.scale(dir * s, s); c.fillStyle = col;
  c.beginPath(); c.ellipse(0, -7, 8, 5.5, -0.35, 0, TAU); c.fill();
  c.beginPath(); c.moveTo(-6, -5); c.lineTo(-15, -1 + 2 * Math.sin(t * 1.3 + seed)); c.lineTo(-13, -5); c.fill();
  c.save(); c.translate(6, -12); c.rotate(tilt); c.beginPath(); c.arc(0, 0, 4.3, 0, TAU); c.fill(); c.beginPath(); c.moveTo(3, -1); c.lineTo(8, 0.5); c.lineTo(3, 1.5); c.fill(); c.restore();
  c.restore();
}
function owl(c: C2, p: Pal, x: number, y: number, s: number, look: number) {
  const col = K(p, "#1c150d", "#03050a"); c.fillStyle = col;
  c.beginPath(); c.ellipse(x, y, 13 * s, 19 * s, 0, 0, TAU); c.fill();
  const hx = x + look * 3 * s; c.beginPath(); c.ellipse(hx, y - 22 * s, 11 * s, 10 * s, 0, 0, TAU); c.fill();
  for (const sd of [-1, 1]) { c.beginPath(); c.moveTo(hx + sd * 8 * s, y - 28 * s); c.lineTo(hx + sd * 9 * s, y - 37 * s); c.lineTo(hx + sd * 3 * s, y - 30 * s); c.fill(); }
  if (lit(p)) { c.strokeStyle = "rgba(240,230,205,0.35)"; c.lineWidth = 1; for (let k = 0; k < 5; k++) { c.beginPath(); c.moveTo(x - 6 * s, y - 8 * s + k * 5 * s); c.lineTo(x, y - 5 * s + k * 5 * s); c.lineTo(x + 6 * s, y - 8 * s + k * 5 * s); c.stroke(); } }
}
function frog(c: C2, p: Pal, x: number, y: number, s: number, t: number, seed: number, call: number) {
  const th = call * (0.5 + 0.5 * Math.sin(t * 5 + seed));
  c.fillStyle = K(p, "#4f4c2c", "#0a111f"); c.beginPath(); c.ellipse(x, y, 16 * s, 10 * s, -0.2, 0, TAU); c.fill();
  c.beginPath(); c.ellipse(x + 12 * s, y - 5 * s, 8 * s, 6 * s, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(x - 12 * s, y + 6 * s, 9 * s, 4 * s, 0.3, 0, TAU); c.fill();
  c.fillStyle = K(p, "#d9cfa8", "#28344e"); c.beginPath(); c.ellipse(x + 13 * s, y + 1 * s, (3 + 3 * th) * s, (2 + 2.5 * th) * s, 0, 0, TAU); c.fill();
  c.fillStyle = K(p, "#d8c890", "#3c4a68"); c.beginPath(); c.arc(x + 15 * s, y - 9 * s, 2.2 * s, 0, TAU); c.fill();
}
function web(c: C2, p: Pal, x: number, y: number, r: number, t: number, glint: number) {
  if (!lit(p) && glint < 0.3) return;
  c.strokeStyle = K(p, `rgba(250,246,232,${0.55 * glint})`, `rgba(150,170,205,${0.25 * glint})`); c.lineWidth = 0.9;
  const sw = 0.02 * Math.sin(t * 0.9);
  c.beginPath(); for (let k = 0; k < 9; k++) { const a = (k / 9) * TAU + sw; c.moveTo(x, y); c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); }
  for (let ring = 1; ring < 6; ring++) { const rr = (ring / 6) * r; for (let k = 0; k <= 9; k++) { const a = (k / 9) * TAU + sw, px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr + 2 * Math.sin(k); k ? c.lineTo(px, py) : c.moveTo(px, py); } }
  c.stroke();
  c.fillStyle = K(p, "#1a120a", "#04060c"); c.beginPath(); c.arc(x + 2, y + 1 + Math.sin(t * 0.5) * 1.5, 3, 0, TAU); c.fill();
}
function dragonfly(c: C2, p: Pal, x: number, y: number, s: number, t: number) {
  c.strokeStyle = ink(p); c.lineWidth = 2.2 * s; c.beginPath(); c.moveTo(x - 16 * s, y); c.lineTo(x + 16 * s, y); c.stroke();
  c.strokeStyle = K(p, "rgba(255,255,250,0.7)", "rgba(150,170,210,0.4)"); c.lineWidth = 1;
  c.beginPath(); c.ellipse(x - 2 * s, y - 3 * s, 11 * s, (3 + 2 * Math.abs(Math.sin(t * 30))) * s, -0.2, 0, TAU); c.ellipse(x + 4 * s, y - 3 * s, 11 * s, (3 + 2 * Math.abs(Math.sin(t * 30 + 1))) * s, 0.2, 0, TAU); c.stroke();
}
function ants(c: C2, p: Pal, x0: number, y0: number, x1: number, y1: number, n: number, t: number, sp: number) {
  c.fillStyle = ink(p); for (let k = 0; k < n; k++) { const f = (k / n + t * sp) % 1, x = lerp(x0, x1, f) + 3 * Math.sin(f * 40), y = lerp(y0, y1, f); c.fillRect(x - 1.2, y - 1.5, 2.4, 3); }
}
function stars(g: C2, p: Pal, n: number, y1: number, seed: number) {
  for (let i = 0; i < n; i++) { const s = hs(i, seed + 2) > 0.9 ? 2.4 : 1.4; g.fillStyle = K(p, "rgba(255,252,240,0.55)", "rgba(200,212,240,0.8)"); g.fillRect(hs(i, seed) * (W + 2 * PAD) - PAD, hs(i, seed + 1) * (y1 + PAD) - PAD, s, s); }
}
function moonDisc(g: C2, p: Pal, x: number, y: number, r: number) {
  const mg = g.createRadialGradient(x, y, r * 0.4, x, y, r * 12); mg.addColorStop(0, K(p, "rgba(255,252,236,0.85)", "rgba(180,195,230,0.4)")); mg.addColorStop(1, "rgba(255,250,230,0)");
  g.fillStyle = mg; g.fillRect(x - r * 12, y - r * 12, r * 24, r * 24);
  g.fillStyle = K(p, "#fbf8ee", "#c8d4f0"); g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
  g.fillStyle = K(p, "rgba(150,140,120,0.35)", "rgba(40,50,80,0.5)"); g.beginPath(); g.arc(x - r * 0.3, y - r * 0.2, r * 0.2, 0, TAU); g.arc(x + r * 0.3, y + r * 0.25, r * 0.14, 0, TAU); g.fill();
}
function cloudStreaks(g: C2, p: Pal, n: number, y0: number, dy: number, seed: number, litCol: string, darkCol: string) {
  g.strokeStyle = K(p, litCol, darkCol); for (let k = 0; k < n; k++) { const yy = y0 + k * dy + hs(k, seed) * 20, x0 = hs(k, seed + 1) * W - 250; g.lineWidth = 3 + 7 * hs(k, seed + 2); g.beginPath(); g.moveTo(x0, yy); g.quadraticCurveTo(x0 + 220, yy - 6, x0 + 260 + hs(k, seed + 3) * 380, yy + 4); g.stroke(); }
}
/** jungle canopy silhouette band (bumpy crowns) */
function canopyBand(g: C2, y: number, h: number, seed: number, col: string, x0 = -PAD, x1 = W + PAD) {
  g.fillStyle = col; g.beginPath(); g.moveTo(x0, y + 4);
  for (let x = x0; x <= x1; x += 18) { const n = hs(Math.floor(x / 18), seed), m = hs(Math.floor(x / 90), seed + 3); g.lineTo(x, y - h * (0.35 + 0.4 * m + 0.25 * n)); }
  g.lineTo(x1, y + 4); g.closePath(); g.fill();
}
const DF = (p: Pal, k: number) => lit(p) ? ["#1c140e", "#3a3024", "#5e5242", "#857a66", "#aaa08a"][k] : ["#03050a", "#060a13", "#0a101d", "#0e1628", "#131d33"][k];
const JC = new Map<string, { t: number; J: Joints }>();

// =================================================================================================
// 1. TREE (23.6-33.9): crane from the buttress roots up the trunk to the crown, then pull back wide (9 m; searchers ≈ 0.18 of it).
//    [empatPuluh] the house lights far left (40 m); [sebelum] "it was there before the family came": house, people, torches fade,
//    moss + hanging vines + undergrowth take the clearing.
// =================================================================================================
const [TRA, TRB] = SHOT_RANGE("tree");
const T_40 = CUE("empatPuluh"), T_TING = CUE("tinggi"), T_SEB = CUE("sebelum"), T_KM = CUE("kataMereka");
const TR = { x: 760, y: 1110, h: 960 }, TR_P = 0.18 * TR.h;
const TR_HOUSE = { x: -60, y: 1078, s: 24 };
function trView(t: number): View {
  const tilt = move(t, TRA + 0.25, T_40 - 0.05, 0, 1), pull = move(t, T_40 - 0.2, T_TING + 0.3, 0, 1), push = move(t, T_TING + 0.3, TRB, 0, 1);
  return { k: lerp(1.75, 1.0, pull) + 0.05 * push, fx: lerp(690, 548, pull), fy: lerp(lerp(1005, 640, tilt), 960, pull) - 20 * push };
}
const trOld = (t: number) => move(t, T_SEB - 0.2, T_SEB + 1.5, 0, 1);
const TR_PPL = [
  { kind: "k", x: 452, y: 1113, dir: 1 as const, seed: 4, aim: [670, 960] as P2 },
  { kind: "k", x: 580, y: 1119, dir: 1 as const, seed: 7, aim: [700, 760] as P2 },
  { kind: "u", x: 902, y: 1106, dir: -1 as const, seed: 3, aim: [0, 0] as P2 },
];
function trSky(g: C2, p: Pal) {
  const gr = g.createLinearGradient(0, -PAD, 0, 1080); gr.addColorStop(0, K(p, "#8c8a80", "#060a16")); gr.addColorStop(0.7, K(p, "#b8b2a0", "#152040")); gr.addColorStop(1, K(p, "#cfc6ae", "#24304e"));
  g.fillStyle = gr; g.fillRect(-PAD, -PAD, W + 2 * PAD, 1240 + PAD);
  stars(g, p, 120, 760, 5); moonDisc(g, p, 255, 560, 24);
  cloudStreaks(g, p, 8, 120, 70, 9, "rgba(120,110,92,0.35)", "rgba(30,40,64,0.6)");
}
function trFar(g: C2, p: Pal) {
  // hills, jungle ridge, far oil-palm estate across the river, coconut palms of the next kampung
  g.fillStyle = DF(p, 4); g.beginPath(); g.moveTo(-PAD, 900); for (let x = -PAD; x <= W + PAD; x += 40) g.lineTo(x, 820 - 60 * Math.sin(x * 0.004 + 1) - 25 * hs(Math.floor(x / 40), 2)); g.lineTo(W + PAD, 900); g.closePath(); g.fill();
  canopyBand(g, 960, 90, 11, DF(p, 3));
  for (let k = 0; k < 26; k++) sawit(g, p, -120 + k * 52 + 14 * hs(k, 3), 985, 70 + 16 * hs(k, 4), DF(p, 3), { t: 0, seed: 500 + k, sway: 0 });
  for (let k = 0; k < 6; k++) kelapa(g, 860 + k * 70 + 20 * hs(k, 5), 990, 140 + 40 * hs(k, 6), 30 + k, DF(p, 2));
  // river: far bank line, water (moon path painted live), near bank with reeds + rocks
  g.fillStyle = DF(p, 2); g.fillRect(-PAD, 984, W + 2 * PAD, 10);
  const wg = g.createLinearGradient(0, 994, 0, 1062); wg.addColorStop(0, K(p, "#c9c2ae", "#24304c")); wg.addColorStop(1, K(p, "#a89c84", "#121a2e")); g.fillStyle = wg; g.fillRect(-PAD, 994, W + 2 * PAD, 68);
  g.fillStyle = K(p, "#6a5a3e", "#080c16"); g.fillRect(-PAD, 1060, W + 2 * PAD, 30);
  for (let k = 0; k < 40; k++) tuft(g, -PAD + k * 36 + 12 * hs(k, 7), 1064, 26 + 16 * hs(k, 8), 7, 0.1, K(p, "#4e5a30", "#06101a"), k + 20, 1.4);
  for (let k = 0; k < 7; k++) rock(g, p, 60 + k * 170 + 40 * hs(k, 9), 1066, 10 + 8 * hs(k, 10), k);
  // field between house and tree (grass)
  const fg2 = g.createLinearGradient(0, 1075, 0, 1300); fg2.addColorStop(0, K(p, "#8e7c58", "#0d1324")); fg2.addColorStop(1, K(p, "#6e5c3e", "#080c16")); g.fillStyle = fg2; g.fillRect(-PAD, 1076, W + 2 * PAD, 400);
  for (let i = 0; i < 260; i++) { const x = hs(i, 41) * (W + 2 * PAD) - PAD, y = 1080 + hs(i, 42) * 220; tuft(g, x, y, 8 + 14 * hs(i, 43) * (y - 1060) / 200, 4, 0.05, K(p, "#56502e", "#070c18"), i, 1.1); }
}
function trHouse(g: C2, p: Pal) {
  const { x, y, s } = TR_HOUSE;
  kelapa(g, x + 300, y + 2, 300, 77, DF(p, 1), 0, 0.16); pisang(g, p, x + 280, y + 4, 90, 8, DF(p, 1));
  rumah(g, p, x, y, s, 5);
  // clothesline (live clothes), kapcai under the house, bougainvillea at the stair, path to the tree
  g.fillStyle = DF(p, 1); g.fillRect(x + 12.4 * s, y - 1.9 * s, 3, 1.9 * s); g.fillRect(x + 17.5 * s, y - 1.9 * s, 3, 1.9 * s);
  g.strokeStyle = DF(p, 1); g.lineWidth = 1; g.beginPath(); g.moveTo(x + 12.4 * s, y - 1.85 * s); g.quadraticCurveTo(x + 15 * s, y - 1.7 * s, x + 17.5 * s, y - 1.85 * s); g.stroke();
  g.fillStyle = DF(p, 0); g.beginPath(); g.arc(x + 1.2 * s, y - 0.3 * s, 0.3 * s, 0, TAU); g.arc(x + 2.4 * s, y - 0.3 * s, 0.3 * s, 0, TAU); g.fill(); g.fillRect(x + 1.2 * s, y - 0.9 * s, 1.2 * s, 0.4 * s);
  bush(g, p, x + 2.8 * s, y, 2.2 * s, 1.2 * s, 31, DF(p, 1), 0.2);
  g.strokeStyle = K(p, "rgba(196,180,150,0.5)", "rgba(26,34,54,0.5)"); g.lineWidth = 10; g.beginPath(); g.moveTo(x + 4 * s, y + 4); g.quadraticCurveTo(x + 300, y + 30, TR.x - 120, TR.y - 4); g.stroke();
}
function trGround(g: C2, p: Pal) {
  // the clearing under the tree: leaf litter, big fallen leaves, fruits, surface roots, mushrooms, termite mound, puddle
  const gg = g.createLinearGradient(0, 1100, 0, 1700); gg.addColorStop(0, K(p, "#7e6a48", "#0b111e")); gg.addColorStop(1, K(p, "#5a4832", "#05080f")); g.fillStyle = gg;
  g.beginPath(); g.moveTo(-PAD, 1150); g.quadraticCurveTo(400, 1088, TR.x, 1096); g.quadraticCurveTo(1100, 1090, W + PAD, 1130); g.lineTo(W + PAD, 1800); g.lineTo(-PAD, 1800); g.closePath(); g.fill();
  litter(g, p, -PAD, W + PAD, 1100, 1700, 900, 0.5, 2.0, 3);
  for (let i = 0; i < 70; i++) { const y = 1104 + Math.pow(hs(i, 51), 1.3) * 500; terapLeaf(g, p, hs(i, 52) * (W + 200) - 100, y, 0.4 + 0.9 * (y - 1100) / 500, hs(i, 53) * TAU, i); }
  for (let i = 0; i < 9; i++) terapFruit(g, p, 380 + hs(i, 61) * 700, 1120 + hs(i, 62) * 120, 7 + 5 * hs(i, 63), i);
  g.strokeStyle = K(p, "#4a3a28", "#05080f"); g.lineCap = "round";
  for (let k = 0; k < 12; k++) { const a = (k / 11) * Math.PI, L = 160 + 220 * hs(k, 71); g.lineWidth = 3 + 6 * hs(k, 72); g.beginPath(); g.moveTo(TR.x + Math.cos(a) * 60, TR.y - 2); g.quadraticCurveTo(TR.x + Math.cos(a) * L * 0.6, TR.y + 10 + 8 * hs(k, 73), TR.x + Math.cos(a) * L, TR.y + 16 + 30 * Math.sin(a) * hs(k, 74)); g.stroke(); }
  mushrooms(g, p, 600, 1124, 1.1, 5); mushrooms(g, p, 880, 1130, 0.9, 7); busut(g, p, 1010, 1112, 0.7);
  g.fillStyle = K(p, "#c9c2ae", "#1c2640"); g.beginPath(); g.ellipse(300, 1180, 60, 9, 0, 0, TAU); g.fill();
  for (let k = 0; k < 30; k++) tuft(g, hs(k, 81) * (W + 200) - 100, 1150 + hs(k, 82) * 400, 20 + 20 * hs(k, 83), 6, 0.05, K(p, "#56502e", "#070c18"), k + 90, 1.5);
}
function trOldGround(g: C2, p: Pal) { // "before": jungle undergrowth, ferns, tall grass, a fallen log with moss
  for (let k = 0; k < 14; k++) bush(g, p, -100 + k * 95 + 30 * hs(k, 1), 1090 + 20 * hs(k, 2), 120 + 80 * hs(k, 3), 70 + 50 * hs(k, 4), 200 + k, DF(p, 1), 0.3);
  for (let k = 0; k < 16; k++) fern(g, hs(k, 5) * (W + 200) - 100, 1130 + hs(k, 6) * 260, 60 + 60 * hs(k, 7), 0, 300 + k, K(p, "#3b4224", "#060b14"));
  g.fillStyle = K(p, "#4a3a28", "#05080f"); g.beginPath(); g.ellipse(250, 1200, 170, 22, -0.05, 0, TAU); g.fill();
  g.fillStyle = K(p, "rgba(96,112,60,0.85)", "rgba(9,16,28,0.9)"); for (let k = 0; k < 16; k++) { g.beginPath(); g.arc(110 + k * 18, 1184 + 4 * hs(k, 8), 6 + 4 * hs(k, 9), 0, TAU); g.fill(); }
  mushrooms(g, p, 210, 1182, 1.3, 11);
}
function trNear(g: C2, p: Pal) {
  const gg = g.createLinearGradient(0, 1250, 0, 1970); gg.addColorStop(0, K(p, "rgba(110,92,64,0)", "rgba(10,14,26,0)")); gg.addColorStop(0.2, K(p, "#6a5838", "#080c18")); gg.addColorStop(1, K(p, "#4a3c28", "#04070d")); g.fillStyle = gg; g.fillRect(-PAD, 1250, W + 2 * PAD, 720);
  litter(g, p, -PAD, W + PAD, 1320, 1960, 500, 1.6, 3.2, 41);
  for (let i = 0; i < 26; i++) terapLeaf(g, p, hs(i, 1) * (W + 200) - 100, 1340 + hs(i, 2) * 560, 2 + 1.4 * hs(i, 3), hs(i, 4) * TAU, i + 500);
  // moonlit puddle (sky + the crown's dark reflection)
  g.fillStyle = K(p, "#d8d2be", "#26324e"); g.beginPath(); g.ellipse(700, 1560, 150, 26, 0, 0, TAU); g.fill();
  g.fillStyle = K(p, "#3a3024", "#060a14"); g.beginPath(); g.ellipse(740, 1560, 60, 12, 0, 0, TAU); g.fill(); g.strokeStyle = ink(p); g.lineWidth = 2; g.beginPath(); g.ellipse(700, 1560, 150, 26, 0, 0, TAU); g.stroke();
  // a surface root of the terap snaking toward us, a fallen branch with lichen, ferns, a rock
  g.strokeStyle = K(p, "#5a4a36", "#05080f"); g.lineCap = "round"; g.lineWidth = 34; g.beginPath(); g.moveTo(560, 1280); g.quadraticCurveTo(420, 1470, 160, 1560); g.quadraticCurveTo(0, 1600, -PAD, 1700); g.stroke();
  if (lit(p)) { g.strokeStyle = "rgba(240,230,206,0.45)"; g.lineWidth = 3; g.beginPath(); g.moveTo(560, 1268); g.quadraticCurveTo(420, 1456, 160, 1545); g.stroke(); }
  g.strokeStyle = K(p, "#4a3a28", "#05080f"); g.lineWidth = 16; g.beginPath(); g.moveTo(820, 1700); g.lineTo(1180, 1640); g.moveTo(960, 1676); g.lineTo(1010, 1610); g.stroke();
  g.fillStyle = K(p, "rgba(210,206,170,0.6)", "rgba(30,40,60,0.6)"); for (let k = 0; k < 10; k++) { g.beginPath(); g.ellipse(840 + k * 32, 1695 - k * 5, 6, 4, 0, 0, TAU); g.fill(); }
  for (let k = 0; k < 5; k++) fern(g, 60 + k * 230 + 60 * hs(k, 5), 1460 + 120 * hs(k, 6), 120 + 60 * hs(k, 7), 0, 600 + k, K(p, "#3b4224", "#060b14"));
  rock(g, p, 980, 1470, 30, 3); mushrooms(g, p, 330, 1530, 2, 21);
}
/** vines hanging from the crown (old look, live sway) */
function trVines(c: C2, p: Pal, t: number, a: number) {
  if (a <= 0.01) return;
  c.globalAlpha = a; c.strokeStyle = K(p, "#3a3420", "#04070d"); c.fillStyle = K(p, "#4a5a2c", "#06101a");
  for (let k = 0; k < 13; k++) {
    const x0 = TR.x - 260 + k * 42 + 10 * hs(k, 1), y0 = TR.y - TR.h * (0.5 + 0.08 * hs(k, 2)), Lv = (120 + 260 * hs(k, 3)) * a, sw = 6 * Math.sin(t * 0.6 + k) * breeze(t);
    c.lineWidth = 1.6; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(x0 + sw * 0.5, y0 + Lv * 0.5, x0 + sw, y0 + Lv); c.stroke();
    for (let j = 1; j < 7; j++) { const f = j / 7; c.beginPath(); c.ellipse(x0 + sw * f + (j % 2 ? 4 : -4), y0 + Lv * f, 4, 2, j % 2 ? 0.6 : -0.6, 0, TAU); c.fill(); }
  }
  c.globalAlpha = 1;
}
function trPose(i: number, t: number): SidePose {
  const P = TR_PPL[i], look = move(t, T_KM + 0.3 * i, T_KM + 1.6 + 0.3 * i, 0, 1) * (1 - 0.5 * move(t, T_TING, T_TING + 2, 0, 1));
  if (P.kind === "u") return { dir: P.dir, head: 0.15 - 0.3 * look, armF: [0.5, 0.9], gripF: "fist", idle: { t, seed: P.seed, amount: 0.7 } };
  return { dir: P.dir, head: -0.1 - 0.25 * look, armF: [lerp(1.2, 1.55, look) + 0.04 * Math.sin(t * 0.5 + i), -0.25], idle: { t, seed: P.seed, amount: 0.6 } };
}
function drawTree(c: C2, p: Pal, t: number, L: LayerFn) {
  const V = trView(t), old = trOld(t), now = 1 - old, cr = cricketsOn(t), mi = mist(t), bz = breeze(t);
  LV(c, L, 0.4, V, 0.35); full(c, p, "tr-sky", (g) => trSky(g, p));
  for (let k = 0; k < 3; k++) { const q = ((t - TRA) * 0.05 + k * 0.33) % 1; bat(c, p, lerp(-60, 700, q), 500 + 80 * Math.sin(q * 7 + k) + k * 40, 0.9, t, k); }
  LV(c, L, 0.7, V, 0.7); layer(c, p, "tr-far", -PAD, 700, W + 2 * PAD, 900, 1.25, (g) => trFar(g, p));
  // moon path on the river + slow ripples + a leaf floating downstream
  for (let k = 0; k < 16; k++) { const y = 1000 + k * 4, w = 20 + 30 * hs(k, 3) + 8 * Math.sin(t * 0.9 + k); c.fillStyle = K(p, `rgba(255,250,236,${0.5 - k * 0.02})`, `rgba(170,190,230,${0.35 - k * 0.015})`); c.fillRect(255 + 10 * Math.sin(t * 0.7 + k * 1.3) - w / 2, y, w, 1.6); }
  { const lx = 1100 - ((t - TRA) * 22) % 1300; c.fillStyle = K(p, "#5e4a2e", "#0a0f1b"); c.beginPath(); c.ellipse(lx, 1030 + 2 * Math.sin(t), 7, 2.5, 0.2, 0, TAU); c.fill(); }
  for (let k = 0; k < 4; k++) frog(c, p, 140 + k * 260, 1068, 0.45, t, k, cr);
  fogBand(c, p, 1000, 70, 0.55 * mi, t, 3);
  layer(c, p, "tr-house", -PAD, 900, 700, 220, 1.25, (g) => trHouse(g, p), now);
  // house windows: lit, and brighter at "40 meter"; clothes on the line breathe in the breeze
  const hon = (0.55 + 0.45 * move(t, T_40 - 0.2, T_40 + 0.9, 0, 1)) * now;
  for (const [wx, wy, ww, wh] of rumahWins(TR_HOUSE.x, TR_HOUSE.y, TR_HOUSE.s)) {
    c.fillStyle = K(p, `rgba(255,224,160,${0.5 + 0.5 * hon})`, `rgba(255,196,110,${0.85 * hon})`); c.globalAlpha = now; c.fillRect(wx, wy, ww, wh);
    c.fillStyle = K(p, "#2a2016", "#05070c"); for (let k = 1; k < 4; k++) c.fillRect(wx, wy + (k * wh) / 4, ww, 1.5); c.globalAlpha = 1;
    glow(c, p, wx + ww / 2, wy + wh / 2, 50, "255,190,110", 0.4 * hon);
  }
  { const s = TR_HOUSE.s; c.globalAlpha = now; for (let k = 0; k < 4; k++) { const x = TR_HOUSE.x + (12.9 + k * 1.1) * s, sw = 3 * Math.sin(t * 0.9 + k) * bz; c.fillStyle = K(p, ["#c8b894", "#8e6a50", "#a8a08a", "#6a7a8a"][k], "#0d1424"); c.beginPath(); c.moveTo(x, TR_HOUSE.y - 1.78 * s); c.lineTo(x + 0.8 * s, TR_HOUSE.y - 1.78 * s); c.lineTo(x + 0.8 * s + sw, TR_HOUSE.y - 1.1 * s); c.lineTo(x + sw, TR_HOUSE.y - 1.1 * s); c.closePath(); c.fill(); } c.globalAlpha = 1; }
  fogBand(c, p, 1080, 60, 0.4 * mi, t, 5);
  // midground: the clearing + THE TREE
  LV(c, L, 1, V, 1);
  layer(c, p, "tr-ground", -PAD, 1040, W + 2 * PAD, 760, 1.6, (g) => trGround(g, p));
  layer(c, p, "tr-old", -PAD, 1000, W + 2 * PAD, 500, 1.6, (g) => trOldGround(g, p), old);
  terap(c, p, TR.x, TR.y, TR.h, DF(p, 0), { t, seed: 5, sway: bz });
  trVines(c, p, t, old);
  // moss creeping up the buttresses (old)
  if (old > 0.01) { c.globalAlpha = old; c.fillStyle = K(p, "rgba(96,112,60,0.8)", "rgba(9,16,28,0.9)"); for (let k = 0; k < 40; k++) { const s = hs(k, 9) > 0.5 ? 1 : -1, f = hs(k, 10); c.beginPath(); c.arc(TR.x + s * (30 + f * 120), TR.y - 10 - (1 - f) * 120 * hs(k, 11), 4 + 6 * hs(k, 12), 0, TAU); c.fill(); } c.globalAlpha = 1; }
  // owl in the lowest fork, a cicada on the trunk (pulses with the crickets), web between two buttresses, ants on a root
  owl(c, p, TR.x - 150, TR.y - TR.h * 0.53, 0.9, Math.sin((t - TRA) * 0.3) * 0.8);
  { const cx = TR.x + 18, cy = TR.y - 330, v = 0.5 + 0.5 * cr * Math.sin(t * 40); c.fillStyle = ink(p); c.beginPath(); c.ellipse(cx, cy, 3, 7, 0, 0, TAU); c.fill(); c.fillStyle = K(p, `rgba(240,236,220,${0.3 + 0.3 * v})`, "rgba(120,140,180,0.3)"); c.beginPath(); c.ellipse(cx + 3, cy + 2, 2.5, 7, 0.3, 0, TAU); c.fill(); }
  web(c, p, TR.x + 95, TR.y - 70, 26, t, 0.4 + 0.6 * now);
  ants(c, p, TR.x - 220, TR.y + 14, TR.x - 60, TR.y - 4, 18, t, 0.02);
  // a terap leaf drifting down slowly from the crown
  { const q = ((t - TRA) / 6) % 1, lx = TR.x + 140 + 40 * Math.sin(q * 9), ly = lerp(TR.y - TR.h * 0.55, TR.y - 6, q); c.save(); c.translate(lx, ly); c.rotate(Math.sin(q * 11) * 0.9); c.fillStyle = K(p, "#7a6440", "#0a0f1b"); c.beginPath(); c.ellipse(0, 0, 9, 4, 0, 0, TAU); c.fill(); c.restore(); }
  // the searchers (present): two villagers with torches + one healer, faded out for "before"
  if (now > 0.01) {
    c.save(); c.globalAlpha = now;
    TR_PPL.forEach((P, i) => {
      const hh = P.kind === "u" ? TR_P * 1.0 : TR_P * (0.96 + 0.06 * hs(i, 3));
      c.fillStyle = K(p, "rgba(40,24,12,0.35)", "rgba(0,0,0,0.45)"); c.beginPath(); c.ellipse(P.x, P.y + 1, hh * 0.13, hh * 0.02, 0, 0, TAU); c.fill();
      const J = P.kind === "u" ? ustaz(c, p, P.x, P.y, hh, p.fig, trPose(i, t), { t, seed: P.seed, act: "stand" }) : orangKampung(c, p, P.x, P.y, hh, p.fig, trPose(i, t), { t, seed: P.seed, torch: true });
      JC.set("tr" + i, { t, J });
      if (P.kind === "u") { const a = handAnchor(J, "F"); lantern(c, p, a.x, a.y + 30, 0.7, flick(t + 2) * now); }
    });
    for (let k = 0; k < 4; k++) { const e = JC.get("tr" + (k % 2)); if (!e) continue; const lx = e.J.lens ? e.J.lens[0] : TR_PPL[k % 2].x, ly = e.J.lens ? e.J.lens[1] : TR_PPL[k % 2].y - 100, a = t * 1.6 + k * 2; moth(c, p, lx + 18 + Math.cos(a) * 16, ly - 8 + Math.sin(a * 1.3) * 10, 0.6, t, k); }
    c.restore();
  }
  // fireflies around the roots, mosquitoes over the puddle
  for (let k = 0; k < 14; k++) firefly(c, p, TR.x - 300 + hs(k, 21) * 620 + 20 * Math.sin(t * 0.4 + k), TR.y - 40 - hs(k, 22) * 260 + 14 * Math.sin(t * 0.6 + k * 2), t, k + 7, 0.4 + 0.6 * cr);
  c.fillStyle = ink(p); for (let k = 0; k < 10; k++) { const a = t * (0.8 + hs(k, 1)) + k; c.fillRect(300 + Math.cos(a * 1.3) * 26, 1160 + Math.sin(a) * 14, 1.5, 1.5); }
  fogBand(c, p, 1150, 70, 0.3 * mi + 0.1 * old, t, 7);
  // near ground (1.3): a surface root running to us, ferns, big leaves, a moonlit puddle with the crown reflected, a fallen branch
  LV(c, L, 1.25, V, 1.12); layer(c, p, "tr-near", -PAD, 1250, W + 2 * PAD, 720, 1.4, (g) => trNear(g, p));
  { const q = (t * 0.4) % 1; c.strokeStyle = K(p, `rgba(250,246,232,${0.5 * (1 - q)})`, `rgba(140,160,200,${0.3 * (1 - q)})`); c.lineWidth = 1.2; c.beginPath(); c.ellipse(700, 1560, 20 + q * 90, 3 + q * 12, 0, 0, TAU); c.stroke(); }
  frog(c, p, 860, 1548, 0.9, t, 9, cr);
  for (let k = 0; k < 6; k++) firefly(c, p, 120 + hs(k, 91) * 840 + 20 * Math.sin(t * 0.4 + k), 1300 + hs(k, 92) * 220, t, k + 30, cr);
  // foreground (1.6): blurred tall grass at the bottom corners, a leafy branch tip top-right
  LV(c, L, 1.6, V, 1.25);
  c.save(); c.filter = "blur(7px)"; const fcol = K(p, "#120b08", "#03050a");
  for (let k = 0; k < 8; k++) tuft(c, -20 + k * 16, 1980, 200 + 50 * hs(k, 1), 5, 0.05 * Math.sin(t * 0.7 + k) * bz, fcol, k + 900, 6);
  for (let k = 0; k < 5; k++) tuft(c, 1050 + k * 14, 1980, 170 + 50 * hs(k, 2), 5, 0.05 * Math.sin(t * 0.6 + k) * bz, fcol, k + 950, 6);
  c.restore(); c.filter = "none";
}
function treeLights(t: number): Light[] {
  const V = trView(t), old = trOld(t), now = 1 - old, k = V.k;
  const [mx, my] = toV(V, 255, 560), [tx, ty] = toV(V, TR.x, TR.y - TR.h * 0.6), [bx, by] = toV(V, TR.x, TR.y - 60);
  const ls: Light[] = [
    { k: "spot", x: mx, y: my, r: 700 * k, i: 0.3 + 0.08 * old, col: MOON },
    { k: "spot", x: tx, y: ty, r: 520 * k, i: 0.2 + 0.12 * old, col: MOON },
    { k: "spot", x: 540, y: 1500, r: 700, i: 0.12, col: MOON },
    { ...(() => { const [x, y] = toV(V, 700, 1520); return { x, y }; })(), k: "spot", r: 520 * k, i: 0.28, col: MOON },
  ];
  const hon = (0.55 + 0.45 * move(t, T_40 - 0.2, T_40 + 0.9, 0, 1)) * now, [hx, hy] = toV(V, TR_HOUSE.x + 4 * TR_HOUSE.s, TR_HOUSE.y - 3.5 * TR_HOUSE.s);
  ls.push({ k: "spot", x: hx, y: hy, r: 260 * k, i: 0.45 * hon, col: WARM });
  TR_PPL.forEach((P, i) => {
    const e = JC.get("tr" + i);
    if (P.kind === "u") { const a = e ? handAnchor(e.J, "F") : { x: P.x - 30, y: P.y - 80 }, [lx, ly] = toV(V, a.x, a.y + 10); ls.push({ k: "spot", x: lx, y: ly, r: 170 * k, i: 0.5 * now * flick(t + 2), col: WARM }); return; }
    const o = e?.J.lens ?? [P.x + 0.3 * TR_P, P.y - 0.62 * TR_P], [ox, oy] = toV(V, o[0], o[1]), [ax, ay] = toV(V, P.aim[0] + 30 * Math.sin(t * 0.35 + i * 2), P.aim[1] + 20 * Math.sin(t * 0.27 + i));
    ls.push({ k: "cone", ox, oy, tx: ax, ty: ay, w: 70 * k, r: 110 * k, i: 0.75 * now * flick(t + i * 1.7), col: TORCH, beam: 0.7 });
  });
  void bx; void by;
  return ls;
}

// =================================================================================================
// 2. PRAYER (33.9-36.75): healers on mats at the roots, reading the Quran by lantern light; at [azan] one standing healer raises his
//    hands to his ears and calls the azan. Calm and reverent: warm, still light, nothing strange.
// =================================================================================================
const [PRA, PRB] = SHOT_RANGE("prayer");
const P_AZ = CUE("azan"), P_QR = CUE("quran");
const PR_H = SIZE.wide, PR_GY = 1240;
const PR_READ = [{ x: 100, y: 1220, dir: 1 as const, seed: 11 }, { x: 285, y: 1250, dir: 1 as const, seed: 12 }, { x: 625, y: 1250, dir: -1 as const, seed: 13 }, { x: 790, y: 1222, dir: -1 as const, seed: 14 }];
const PR_BACK = [{ x: 175, seed: 21 }, { x: 455, seed: 22 }, { x: 640, seed: 23 }];
const PR_CALL = { x: 880, y: 1190, seed: 15 };
const PR_LANT: P2[] = [[455, 1266], [20, 1236], [960, 1214]];
function prBack(g: C2, p: Pal) {
  const sk = g.createLinearGradient(0, -PAD, 0, 1000); sk.addColorStop(0, K(p, "#8c8a80", "#060a16")); sk.addColorStop(1, K(p, "#b8b2a0", "#18223e"));
  g.fillStyle = sk; g.fillRect(-PAD, -PAD, W + 2 * PAD, 1200);
  stars(g, p, 60, 500, 31);
  canopyBand(g, 980, 260, 41, DF(p, 3)); canopyBand(g, 1010, 160, 43, DF(p, 2));
  for (let k = 0; k < 4; k++) kelapa(g, -80 + k * 90, 1010, 260 + 60 * hs(k, 1), 60 + k, DF(p, 2));
  // river glint on the left behind the roots
  g.fillStyle = K(p, "#c9c2ae", "#22304c"); g.fillRect(-PAD, 996, 420, 18);
  const gg = g.createLinearGradient(0, 1000, 0, 1600); gg.addColorStop(0, K(p, "#7e6a48", "#0b111e")); gg.addColorStop(1, K(p, "#5a4832", "#05080f")); g.fillStyle = gg; g.fillRect(-PAD, 1012, W + 2 * PAD, 900);
  litter(g, p, -PAD, W + PAD, 1012, 1700, 700, 0.6, 2.2, 33);
  for (let i = 0; i < 50; i++) { const y = 1015 + Math.pow(hs(i, 3), 1.2) * 600; terapLeaf(g, p, hs(i, 4) * (W + 200) - 100, y, 0.6 + 1.0 * (y - 1010) / 600, hs(i, 5) * TAU, i + 100); }
}
function prMats(g: C2, p: Pal) {
  // two tikar mengkuang (woven pandan mats), overlapping, in perspective
  for (const [x0, x1, y0, y1, sd] of [[-60, 470, 1195, 1305, 1], [410, 940, 1198, 1310, 2]] as [number, number, number, number, number][]) {
    g.fillStyle = K(p, sd === 1 ? "#d6c59a" : "#cdb88a", "#141c30"); g.beginPath(); g.moveTo(x0 + 30, y0); g.lineTo(x1 - 30, y0); g.lineTo(x1, y1); g.lineTo(x0, y1); g.closePath(); g.fill();
    if (lit(p)) {
      g.strokeStyle = "rgba(120,80,40,0.35)"; g.lineWidth = 1; for (let k = 0; k < 24; k++) { const f = k / 24; g.beginPath(); g.moveTo(lerp(x0 + 30, x1 - 30, f), y0); g.lineTo(lerp(x0, x1, f), y1); g.stroke(); }
      g.strokeStyle = "rgba(150,40,40,0.35)"; g.lineWidth = 3; for (const f of [0.15, 0.85]) { g.beginPath(); g.moveTo(lerp(x0 + 30, x0, f) + 4, lerp(y0, y1, f)); g.lineTo(lerp(x1 - 30, x1, f) - 4, lerp(y0, y1, f)); g.stroke(); }
    }
    g.strokeStyle = ink(p); g.lineWidth = 1.5; g.beginPath(); g.moveTo(x0 + 30, y0); g.lineTo(x1 - 30, y0); g.lineTo(x1, y1); g.lineTo(x0, y1); g.closePath(); g.stroke();
  }
  // slippers left neatly at the mat edge, a kettle + cups, a cloth bag, a folded sejadah, a torch lying down
  for (let k = 0; k < 6; k++) { const x = 60 + k * 150 + 20 * hs(k, 1), y = 1336 + 6 * hs(k, 2); for (const d of [-9, 9]) { g.fillStyle = K(p, ["#3a5a7a", "#2a2a2a", "#7a3a2a"][k % 3], "#0a0f1b"); g.beginPath(); g.ellipse(x + d, y, 8, 20, 0, 0, TAU); g.fill(); g.strokeStyle = K(p, "#d8d0c0", "#1a2236"); g.lineWidth = 1.5; g.beginPath(); g.moveTo(x + d - 6, y - 6); g.lineTo(x + d, y - 12); g.lineTo(x + d + 6, y - 6); g.stroke(); } }
  { const kx = 395, ky = 1298; g.fillStyle = K(p, "#b8b0a0", "#1a2236"); g.beginPath(); g.ellipse(kx, ky - 22, 24, 22, 0, 0, TAU); g.fill(); g.fillRect(kx - 20, ky - 22, 40, 22); g.strokeStyle = ink(p); g.lineWidth = 1.5; g.stroke(); g.beginPath(); g.moveTo(kx + 20, ky - 24); g.quadraticCurveTo(kx + 40, ky - 30, kx + 46, ky - 44); g.moveTo(kx - 14, ky - 40); g.quadraticCurveTo(kx, ky - 64, kx + 14, ky - 40); g.stroke();
    for (let k = 0; k < 3; k++) { g.fillStyle = K(p, "#e8e2d0", "#222b40"); g.fillRect(kx + 56 + k * 20, ky - 18, 13, 18); g.strokeStyle = ink(p); g.lineWidth = 1; g.strokeRect(kx + 56 + k * 20, ky - 18, 13, 18); } }
  g.fillStyle = K(p, "#6a5a7a", "#0d1424"); g.beginPath(); g.ellipse(200, 1296, 34, 16, 0, 0, TAU); g.fill();
  g.fillStyle = K(p, "#7a2a2a", "#120a14"); g.fillRect(700, 1292, 70, 14); g.fillStyle = K(p, "#2a2a2a", "#04060c"); g.fillRect(560, 1296, 46, 9);
}
function prNear(g: C2, p: Pal) {
  const gg = g.createLinearGradient(0, 1300, 0, 2000); gg.addColorStop(0, K(p, "rgba(110,92,64,0)", "rgba(10,14,26,0)")); gg.addColorStop(0.15, K(p, "#6a5838", "#080c18")); gg.addColorStop(1, K(p, "#4a3c28", "#04070d")); g.fillStyle = gg; g.fillRect(-PAD, 1300, W + 2 * PAD, 700);
  litter(g, p, -PAD, W + PAD, 1340, 1980, 420, 1.6, 3, 61);
  for (let i = 0; i < 24; i++) terapLeaf(g, p, hs(i, 1) * (W + 200) - 100, 1360 + hs(i, 2) * 560, 2 + 1.4 * hs(i, 3), hs(i, 4) * TAU, i + 700);
  const col = K(p, "#5e5040", "#05080f");
  g.fillStyle = col; g.beginPath(); g.moveTo(-PAD, 1560); g.quadraticCurveTo(300, 1500, 640, 1640); g.quadraticCurveTo(900, 1740, W + PAD, 1700); g.lineTo(W + PAD, 1780); g.quadraticCurveTo(700, 1800, -PAD, 1700); g.closePath(); g.fill();
  g.strokeStyle = ink(p); g.lineWidth = 3; g.stroke();
  if (lit(p)) { g.strokeStyle = "rgba(240,230,206,0.45)"; g.lineWidth = 2.5; g.beginPath(); g.moveTo(-PAD, 1572); g.quadraticCurveTo(300, 1514, 640, 1652); g.quadraticCurveTo(900, 1752, W + PAD, 1712); g.stroke(); }
  g.fillStyle = K(p, "rgba(96,112,60,0.8)", "rgba(9,16,28,0.9)"); for (let k = 0; k < 30; k++) { const x = hs(k, 5) * W, y = 1560 + (x / W) * 140 + 20 * hs(k, 6); g.beginPath(); g.arc(x, y, 5 + 6 * hs(k, 7), 0, TAU); g.fill(); }
  for (let k = 0; k < 4; k++) fern(g, 100 + k * 280, 1590 + k * 30, 110 + 40 * hs(k, 8), 0, 800 + k, K(p, "#3b4224", "#060b14"));
  mushrooms(g, p, 780, 1676, 2, 31);
}
function prPoseCall(t: number): { pose: SidePose; act: "stand" | "azan" } {
  const r = settle(t, P_AZ - 0.15, P_AZ + 0.85, 0, 1, 0.04), x = PR_CALL.x, y = PR_CALL.y, h = PR_H * 0.97;
  const rest = (dx: number): P2 => [x - dx * h, y - 0.47 * h], ear = (dx: number): P2 => [x - dx * h, y - 0.86 * h];
  const fF = rest(0.07), eF = ear(0.075), fB = rest(0.02), eB = ear(0.0);
  return { act: r > 0.97 ? "azan" : "stand", pose: { dir: -1, head: 0.18 - 0.28 * r, reachF: [lerp(fF[0], eF[0], r), lerp(fF[1], eF[1], r)], reachB: [lerp(fB[0], eB[0], r), lerp(fB[1], eB[1], r)], gripF: "open", gripB: "open", jaw: r * (0.25 + 0.08 * Math.sin(t * 2.1)), idle: { t, seed: PR_CALL.seed, amount: 0.35 } } };
}
function drawPrayer(c: C2, p: Pal, t: number, L: LayerFn) {
  const mi = mist(t), bz = breeze(t), lf = (k: number) => 0.96 + 0.04 * Math.sin(t * 1.1 + k * 2);
  L(0.6); full(c, p, "pr-back", (g) => prBack(g, p));
  for (let k = 0; k < 2; k++) { const q = ((t - PRA) * 0.06 + k * 0.5) % 1; bird(c, p, lerp(-40, 500, q), 300 + 60 * k + 10 * Math.sin(t + k), 7, t * 5 + k, K(p, "#3a3428", "#0a1020")); }
  fogBand(c, p, 1000, 90, 0.45 * mi, t, 3);
  // THE TREE base behind them: the buttresses as dark walls (9 m tree; an adult ≈ 0.18 of it)
  L(0.85); terap(c, p, 470, 1150, PR_H / 0.18, DF(p, 1), { t, seed: 5, sway: bz * 0.3 });
  fogBand(c, p, 1040, 60, 0.3 * mi, t, 5);
  // healers standing at the back with lanterns, heads bowed (smaller + higher = farther)
  PR_BACK.forEach((B, i) => {
    const hb = PR_H * 0.88, J = ustaz(c, p, B.x, 1150, hb, DF(p, 0), { dir: i === 1 ? -1 : 1, head: 0.32, armF: [0.35, 0.7], gripF: "fist", idle: { t, seed: B.seed, amount: 0.4 } }, { t, seed: B.seed, act: "stand" });
    const a = handAnchor(J, "F"); lantern(c, p, a.x, a.y + 26, 0.75, lf(i + 5));
  });
  L(1);
  layer(c, p, "pr-mats", -PAD, 1000, W + 2 * PAD, 300, 1.25, (g) => prMats(g, p));
  // the caller (standing at the left, behind the circle)
  { const { pose, act } = prPoseCall(t); c.fillStyle = K(p, "rgba(40,24,12,0.3)", "rgba(0,0,0,0.4)"); c.beginPath(); c.ellipse(PR_CALL.x, PR_CALL.y + 2, 60, 9, 0, 0, TAU); c.fill(); ustaz(c, p, PR_CALL.x, PR_CALL.y, PR_H * 0.97, p.fig, pose, { t, seed: PR_CALL.seed, act }); }
  // readers in a circle around the lanterns (head nods gently with the recitation, staggered)
  PR_READ.forEach((R, i) => {
    c.fillStyle = K(p, "rgba(40,24,12,0.3)", "rgba(0,0,0,0.4)"); c.beginPath(); c.ellipse(R.x + R.dir * 30, R.y + 2, 80, 10, 0, 0, TAU); c.fill();
    ustaz(c, p, R.x, R.y, PR_H * (0.96 + 0.06 * hs(i, 7)), p.fig, { dir: R.dir, head: 0.32 + 0.035 * Math.sin((t - P_QR) * 1.6 + i * 1.3), idle: { t, seed: R.seed, amount: 0.3 } }, { t, seed: R.seed, act: "read" });
  });
  PR_LANT.forEach(([x, y], i) => lantern(c, p, x, y, 1.15, lf(i)));
  // moths circling the lanterns, gnats; steam from the kettle; a gecko (cicak) on a buttress; fireflies resting in the roots
  PR_LANT.forEach(([x, y], i) => { for (let k = 0; k < 2; k++) { const a = t * (1.1 + 0.2 * k) + i * 2 + k * 3; moth(c, p, x + Math.cos(a) * (40 + 10 * k), y - 70 + Math.sin(a * 1.3) * 22, 0.8, t, i * 3 + k); } });
  for (let k = 0; k < 4; k++) { const q = ((t - PRA) * 0.3 + k / 4) % 1; c.fillStyle = K(p, `rgba(240,236,226,${0.3 * (1 - q)})`, `rgba(90,100,130,${0.25 * (1 - q)})`); c.beginPath(); c.arc(441 + 8 * Math.sin(q * 5 + k) + q * 10, 1234 - q * 90, 4 + q * 14, 0, TAU); c.fill(); }
  { const gx = 980, gy = 860 + 4 * Math.sin((t - PRA) * 0.8); c.fillStyle = ink(p); c.beginPath(); c.ellipse(gx, gy, 4, 13, 0.2, 0, TAU); c.fill(); c.beginPath(); c.arc(gx + 3, gy - 14, 4, 0, TAU); c.fill(); c.lineWidth = 2; c.strokeStyle = ink(p); c.beginPath(); c.moveTo(gx - 2, gy + 12); c.quadraticCurveTo(gx - 8, gy + 24, gx - 3 + 3 * Math.sin(t), gy + 32); c.stroke(); }
  for (let k = 0; k < 6; k++) firefly(c, p, 600 + hs(k, 31) * 380, 980 + hs(k, 32) * 60, t, k + 50, 0.5);
  fogBand(c, p, 1300, 60, 0.15 * mi, t, 7);
  // near (1.3): a great buttress root sweeping across the bottom, moss + ferns, leaves lit by the lanterns
  L(1.3); layer(c, p, "pr-near", -PAD, 1300, W + 2 * PAD, 700, 1.3, (g) => prNear(g, p));
  fg(c, p, L, () => { for (let k = 0; k < 7; k++) tuft(c, -20 + k * 16, 1990, 220 + 40 * hs(k, 3), 5, 0.04 * Math.sin(t * 0.6 + k) * bz, c.fillStyle as string, k + 700, 6); for (let k = 0; k < 4; k++) tuft(c, 1060 + k * 14, 1990, 180, 5, 0.04 * Math.sin(t * 0.5 + k) * bz, c.fillStyle as string, k + 760, 6); }, 7);
}
function prayerLights(t: number): Light[] {
  const ls: Light[] = [
    { k: "spot", x: 300, y: 300, r: 1100, i: 0.22, col: MOON },
    { k: "spot", x: 540, y: 1000, r: 700, i: 0.15, col: MOON },
  ];
  PR_LANT.forEach(([x, y], i) => ls.push({ k: "spot", x, y: y - 20, r: 330, i: 0.62 * (0.97 + 0.03 * Math.sin(t * 1.1 + i * 2)), col: WARM }));
  PR_BACK.forEach((B, i) => ls.push({ k: "spot", x: B.x + 40, y: 980, r: 220, i: 0.35, col: WARM }));
  ls.push({ k: "spot", x: PR_CALL.x + 30, y: PR_CALL.y - 0.8 * PR_H, r: 300, i: 0.18 + 0.12 * move(t, P_AZ - 0.2, P_AZ + 1, 0, 1), col: WARM });
  return ls;
}

// =================================================================================================
// 3. BRIDGE (36.75-43.95): 5.30 pm golden light. Wide: a small concrete kampung bridge over a stream, the teen sitting weak against the
//    rail post; [penduduk] a villager walks onto the bridge. Internal cut at [jambatan] to a closer setup: he crouches by the teen,
//    a hand on his knee. The teen breathes (breathPhase). LEMAH / BINGUNG stamps at y 470-620: all heads stay below 640.
// =================================================================================================
const [BRA, BRB] = SHOT_RANGE("bridge");
const B_PEN = CUE("penduduk"), B_JAM = CUE("jambatan"), B_LEM = CUE("lemah"), B_BIN = CUE("bingung");
const BR_GY = 1000, BR_H = SIZE.wide, BR_TH = SIZE.remaja * SIZE.wide;
const BR_TEEN = { x: 400 }, BR_VILL = { xs: 1230, xe: 800, seed: 6 };
const BR_STEP = 0.69 * BR_H * 0.85;
const brView = (t: number): View => t < B_JAM ? { k: move(t, BRA, B_JAM, 1.0, 1.035), fx: 540, fy: 960 } : { k: move(t, B_JAM, BRB, 1.3, 1.36), fx: move(t, B_JAM, BRB, 600, 592), fy: 815 };
function brVillager(t: number): { x: number; walk?: number; pose: SidePose } {
  if (t >= B_JAM) return { x: BR_VILL.xe - 10, pose: { dir: -1, sit: 0.2 * BR_H, lean: 0.42, head: 0.3 + 0.04 * Math.sin(t * 0.6), reachF: [BR_TEEN.x + 190, BR_GY - 0.2 * BR_H], gripF: "open", armB: [0.5, 1.4], idle: { t, seed: BR_VILL.seed, amount: 0.3 } } };
  const T = 1.5, D = BR_VILL.xs - BR_VILL.xe, dist = Math.min(D, (D / (B_JAM - 0.25 - B_PEN - T / 2)) * rampInt(t - B_PEN, T));
  const v = D / (B_JAM - 0.25 - B_PEN - T / 2), slow = 1 - move(t, B_JAM - 0.9, B_JAM - 0.25, 0, 1);
  const x = BR_VILL.xs - Math.min(D, v * rampInt(t - B_PEN, T)) * 1;
  const moving = dist > 1 && dist < D - 1;
  return { x, walk: moving ? (TAU * dist) / BR_STEP : undefined, pose: { dir: -1, stride: 0.85 * (0.4 + 0.6 * slow), head: 0.08, idle: { t, seed: BR_VILL.seed, amount: moving ? 0.3 : 0.7 } } };
}
function brTeenPose(t: number): SidePose {
  const lift = settle(t, B_BIN - 0.3, B_BIN + 0.8, 0, 1, 0.05);
  return { dir: 1, sit: 0.03 * BR_TH, lean: -0.08, head: 0.5 - 0.28 * lift + 0.03 * Math.sin(t * 0.7), breath: breathPhase(t), armF: [0.25, 0.4], armB: [0.15, 0.3], idle: { t, seed: 2, amount: 0.2 } };
}
function brSky(g: C2, p: Pal) {
  const gr = g.createLinearGradient(0, -PAD, 0, 1000); gr.addColorStop(0, K(p, "#b8b4a4", "#1a1c34")); gr.addColorStop(0.6, K(p, "#e6d2a8", "#3a3450")); gr.addColorStop(1, K(p, "#f2dcac", "#5a4658"));
  g.fillStyle = gr; g.fillRect(-PAD, -PAD, W + 2 * PAD, 1200);
  const sg = g.createRadialGradient(240, 600, 10, 240, 600, 420); sg.addColorStop(0, K(p, "rgba(255,246,214,0.95)", "rgba(220,170,140,0.5)")); sg.addColorStop(1, "rgba(255,230,190,0)"); g.fillStyle = sg; g.fillRect(-200, 180, 880, 840);
  g.fillStyle = K(p, "#fffaf0", "#e8c8a8"); g.beginPath(); g.arc(240, 600, 34, 0, TAU); g.fill();
  cloudStreaks(g, p, 9, 90, 60, 17, "rgba(190,150,110,0.4)", "rgba(80,60,80,0.6)");
}
function brFar(g: C2, p: Pal) {
  g.fillStyle = DF(p, 4); g.beginPath(); g.moveTo(-PAD, 860); for (let x = -PAD; x <= W + PAD; x += 40) g.lineTo(x, 780 - 50 * Math.sin(x * 0.003 + 2) - 20 * hs(Math.floor(x / 40), 7)); g.lineTo(W + PAD, 860); g.closePath(); g.fill();
  for (let k = 0; k < 22; k++) sawit(g, p, 420 + k * 42 + 10 * hs(k, 1), 880, 110 + 20 * hs(k, 2), DF(p, 3), { t: 0, seed: 600 + k, sway: 0 });
  canopyBand(g, 900, 80, 21, DF(p, 3), -PAD, 520);
  // a far surau with its small dome, power poles + sagging lines along the road, coconut palms
  g.fillStyle = DF(p, 3); g.fillRect(90, 846, 70, 40); g.beginPath(); g.arc(125, 846, 22, Math.PI, 0); g.fill(); g.fillRect(124, 812, 2, 14);
  for (let k = 0; k < 5; k++) { powerPole(g, p, -60 + k * 300, 900, 160); if (k < 4) { g.strokeStyle = DF(p, 2); g.lineWidth = 1; g.beginPath(); g.moveTo(-60 + k * 300, 748); g.quadraticCurveTo(90 + k * 300, 770, 240 + k * 300, 748); g.stroke(); } }
  for (let k = 0; k < 5; k++) kelapa(g, 40 + k * 230 + 40 * hs(k, 3), 905, 250 + 60 * hs(k, 4), 70 + k, DF(p, 2));
  // far bank of the stream: bushes, banana, the kampung road
  g.fillStyle = K(p, "#9a8462", "#10162a"); g.fillRect(-PAD, 900, W + 2 * PAD, 100);
  for (let k = 0; k < 10; k++) bush(g, p, -80 + k * 140, 930, 160, 60, 120 + k, DF(p, 2), 0.3);
  pisang(g, p, 880, 940, 220, 4, DF(p, 2)); pisang(g, p, 160, 935, 200, 6, DF(p, 2));
}
function brDeck(g: C2, p: Pal) {
  const conc = K(p, "#cdc4ae", "#1a2236"), conc2 = K(p, "#a89c84", "#121a2c"), dk = K(p, "#2a2016", "#04070d");
  // far railing: concrete posts + two galvanised pipes (the teen leans on a post)
  for (let k = -1; k < 6; k++) { const x = 380 + k * 330; g.fillStyle = conc; g.fillRect(x - 16, BR_GY - 0.6 * BR_H, 32, 0.6 * BR_H - 12); g.strokeStyle = ink(p); g.lineWidth = 2; g.strokeRect(x - 16, BR_GY - 0.6 * BR_H, 32, 0.6 * BR_H - 12);
    if (lit(p)) { g.strokeStyle = "rgba(60,50,40,0.4)"; g.lineWidth = 1; for (let j = 0; j < 5; j++) { g.beginPath(); g.moveTo(x - 14, BR_GY - 0.5 * BR_H + j * 50 + 10 * hs(j, k)); g.lineTo(x - 4, BR_GY - 0.5 * BR_H + j * 50 + 18); g.stroke(); } } }
  for (const yy of [BR_GY - 0.56 * BR_H, BR_GY - 0.3 * BR_H]) { g.fillStyle = K(p, "#d8d4c8", "#2a3550"); g.fillRect(-PAD, yy, W + 2 * PAD, 10); g.strokeStyle = ink(p); g.lineWidth = 1.5; g.strokeRect(-PAD, yy, W + 2 * PAD, 10); }
  // deck surface (thin strip), kerb, slab edge with drain spouts + rust stains, beams
  g.fillStyle = K(p, "#b4ab96", "#151d30"); g.fillRect(-PAD, BR_GY - 14, W + 2 * PAD, 22);
  if (lit(p)) { g.strokeStyle = "rgba(60,50,36,0.35)"; g.lineWidth = 1.2; for (let k = 0; k < 30; k++) { const x = hs(k, 3) * W; g.beginPath(); g.moveTo(x, BR_GY - 10); g.lineTo(x + 30 + 30 * hs(k, 4), BR_GY - 4); g.stroke(); } }
  g.fillStyle = conc; g.fillRect(-PAD, BR_GY + 8, W + 2 * PAD, 40); g.strokeStyle = ink(p); g.lineWidth = 2.5; g.strokeRect(-PAD, BR_GY + 8, W + 2 * PAD, 40);
  g.fillStyle = conc2; g.fillRect(-PAD, BR_GY + 48, W + 2 * PAD, 34);
  for (let k = 0; k < 6; k++) { const x = 60 + k * 200; g.fillStyle = dk; g.fillRect(x, BR_GY + 44, 10, 18); if (lit(p)) { g.fillStyle = "rgba(130,70,30,0.35)"; g.fillRect(x - 2, BR_GY + 60, 14, 26); } }
  // under the deck: deep shadow, two piers into the water, swallow mud nests
  g.fillStyle = K(p, "#6a5a46", "#05080f"); g.fillRect(-PAD, BR_GY + 82, W + 2 * PAD, 24);
  for (const px of [170, 910]) { g.fillStyle = conc2; g.fillRect(px - 34, BR_GY + 82, 68, 200); g.strokeStyle = ink(p); g.lineWidth = 2; g.strokeRect(px - 34, BR_GY + 82, 68, 200); if (lit(p)) { g.fillStyle = "rgba(70,90,50,0.45)"; g.fillRect(px - 34, BR_GY + 230, 68, 52); } }
  for (let k = 0; k < 4; k++) { g.fillStyle = K(p, "#7a6448", "#0a0f1b"); g.beginPath(); g.ellipse(330 + k * 110, BR_GY + 92, 14, 9, 0, 0, Math.PI); g.fill(); }
  // banks + water (water painted here; glints live)
  g.fillStyle = K(p, "#8e7c58", "#0d1324"); g.beginPath(); g.moveTo(-PAD, BR_GY + 120); g.quadraticCurveTo(80, BR_GY + 180, 200, BR_GY + 260); g.lineTo(-PAD, BR_GY + 300); g.closePath(); g.fill();
  g.beginPath(); g.moveTo(W + PAD, BR_GY + 120); g.quadraticCurveTo(1000, BR_GY + 190, 880, BR_GY + 270); g.lineTo(W + PAD, BR_GY + 300); g.closePath(); g.fill();
  const wg = g.createLinearGradient(0, BR_GY + 250, 0, 1700); wg.addColorStop(0, K(p, "#e6cfa0", "#3a3450")); wg.addColorStop(1, K(p, "#a89070", "#141a2c")); g.fillStyle = wg; g.fillRect(-PAD, BR_GY + 260, W + 2 * PAD, 600);
  g.fillStyle = K(p, "rgba(60,44,30,0.22)", "rgba(2,3,8,0.35)"); g.fillRect(-PAD, BR_GY + 260, W + 2 * PAD, 50); // the bridge's reflection/shadow on the water
  for (let k = 0; k < 9; k++) rock(g, p, 20 + k * 130 + 30 * hs(k, 5), BR_GY + 285 + 30 * hs(k, 6), 10 + 14 * hs(k, 7), k + 40);
  for (let k = 0; k < 30; k++) tuft(g, -PAD + k * 22, BR_GY + 150 + k * 4, 30 + 20 * hs(k, 8), 6, 0.08, K(p, "#4e5a30", "#06101a"), k + 60, 1.6);
  for (let k = 0; k < 22; k++) tuft(g, W + PAD - k * 20, BR_GY + 150 + k * 5, 30 + 20 * hs(k, 9), 6, -0.08, K(p, "#4e5a30", "#06101a"), k + 90, 1.6);
  // near bank (bottom): grass, a rubbish-free shore with reeds
  g.fillStyle = K(p, "#7a6a48", "#0a0f1c"); g.beginPath(); g.moveTo(-PAD, 1620); g.quadraticCurveTo(540, 1580, W + PAD, 1630); g.lineTo(W + PAD, H + PAD); g.lineTo(-PAD, H + PAD); g.closePath(); g.fill();
  for (let k = 0; k < 60; k++) tuft(g, hs(k, 11) * (W + 2 * PAD) - PAD, 1610 + hs(k, 12) * 300, 40 + 40 * hs(k, 13), 7, 0.05, K(p, "#56502e", "#070c18"), k + 130, 2);
  // the villager's bicycle leaned on the far rail at the right end, a chevron sign at the end of the bridge
  { const bx = 40, by = BR_GY - 8, r = 0.17 * BR_H; g.strokeStyle = dk; g.lineWidth = 4; for (const wx of [bx - 0.5 * BR_H * 0.5, bx + 0.5 * BR_H * 0.5]) { g.beginPath(); g.arc(wx, by - r, r, 0, TAU); g.stroke(); }
    g.lineWidth = 5; g.beginPath(); g.moveTo(bx - 0.125 * BR_H, by - r); g.lineTo(bx, by - r - 0.15 * BR_H); g.lineTo(bx + 0.125 * BR_H, by - r); g.moveTo(bx, by - r - 0.15 * BR_H); g.lineTo(bx - 0.03 * BR_H, by - r - 0.24 * BR_H); g.moveTo(bx + 0.1 * BR_H, by - r - 0.27 * BR_H); g.lineTo(bx + 0.125 * BR_H, by - r); g.stroke();
    g.fillStyle = dk; g.fillRect(bx - 0.06 * BR_H, by - r - 0.25 * BR_H, 0.07 * BR_H, 10); g.fillRect(bx + 0.08 * BR_H, by - r - 0.28 * BR_H, 0.07 * BR_H, 6);
    g.strokeStyle = K(p, "#6a5a3c", "#0a0f1b"); g.lineWidth = 2; g.strokeRect(bx + 0.13 * BR_H, by - r - 0.3 * BR_H, 0.08 * BR_H, 0.06 * BR_H); }
  g.fillStyle = K(p, "#3a3834", "#05070d"); g.fillRect(-80, BR_GY - 0.75 * BR_H, 8, 0.75 * BR_H); g.fillStyle = K(p, "#e0b640", "#2c2a2a"); g.fillRect(-110, BR_GY - 0.75 * BR_H, 68, 50);
  g.fillStyle = ink(p); for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(-104 + k * 22, BR_GY - 0.75 * BR_H + 6); g.lineTo(-92 + k * 22, BR_GY - 0.75 * BR_H + 25); g.lineTo(-104 + k * 22, BR_GY - 0.75 * BR_H + 44); g.lineTo(-98 + k * 22, BR_GY - 0.75 * BR_H + 25); g.closePath(); g.fill(); }
}
function drawBridge(c: C2, p: Pal, t: number, L: LayerFn) {
  const V = brView(t), bz = breeze(t);
  LV(c, L, 0.4, V, 0.3); full(c, p, "br-sky", (g) => brSky(g, p));
  for (let k = 0; k < 6; k++) { const q = ((t - BRA) * 0.045 + 0.1) % 1, bx = lerp(-80, W + 100, q) - Math.abs(k - 2.5) * 26, by = 300 + Math.abs(k - 2.5) * 14 + 6 * Math.sin(t * 0.9 + k); bird(c, p, bx, by + 120, 10, t * 5.5 + k * 0.7, K(p, "#f4ecd8", "#26304a")); }
  LV(c, L, 0.7, V, 0.65); layer(c, p, "br-far", -PAD, 600, W + 2 * PAD, 420, 1.3, (g) => brFar(g, p));
  for (let k = 0; k < 5; k++) { const x = 60 + k * 300 + 40 * hs(k, 3); perched(c, p, x, 755 + 0.0001 * (x - 300) ** 2 * 0.05, 0.9, t, k + 1, k % 2 ? 1 : -1); }
  { for (let k = 0; k < 5; k++) { const q = ((t - BRA) * 0.1 + k / 5) % 1; c.fillStyle = K(p, `rgba(220,210,196,${0.3 * (1 - q)})`, `rgba(70,70,95,${0.25 * (1 - q)})`); c.beginPath(); c.arc(140 + q * 30 + 10 * Math.sin(q * 4 + k), 830 - q * 110, 4 + q * 16, 0, TAU); c.fill(); } } // kitchen smoke from the surau side
  fogBand(c, p, 900, 50, 0.25, t, 4);
  LV(c, L, 1, V, 1);
  layer(c, p, "br-deck", -PAD, 560, W + 2 * PAD, H + PAD - 560, 1.36, (g) => brDeck(g, p));
  // water: golden glints drifting downstream (left), ripples at the piers, a fish ring, floating water hyacinth
  for (let k = 0; k < 26; k++) { const y = BR_GY + 340 + (k % 13) * 22, x = ((hs(k, 5) * 1400 - (t - BRA) * (14 + 8 * hs(k, 6))) % 1400 + 1400) % 1400 - 160, w = 26 + 34 * hs(k, 7); c.fillStyle = K(p, `rgba(255,250,232,${0.45 + 0.25 * Math.sin(t * 1.1 + k)})`, `rgba(200,160,130,${0.25})`); c.fillRect(x, y, w, 2); }
  for (const px of [170, 910]) for (let k = 0; k < 3; k++) { const q = ((t * 0.5 + k / 3) % 1); c.strokeStyle = K(p, `rgba(250,244,226,${0.5 * (1 - q)})`, `rgba(120,130,170,${0.3 * (1 - q)})`); c.lineWidth = 1.2; c.beginPath(); c.ellipse(px, BR_GY + 285, 40 + q * 50, 6 + q * 6, 0, 0, TAU); c.stroke(); }
  { const q = ((t - BRA) / 2.6) % 1; if (q < 0.6) { c.strokeStyle = K(p, `rgba(250,244,226,${0.6 * (1 - q / 0.6)})`, `rgba(120,130,170,${0.35 * (1 - q / 0.6)})`); c.lineWidth = 1.2; c.beginPath(); c.ellipse(640, 1460, 6 + q * 70, 2 + q * 10, 0, 0, TAU); c.stroke(); } }
  for (let k = 0; k < 2; k++) { const x = 1150 - (((t - BRA) * 16 + k * 600) % 1400); c.fillStyle = K(p, "#4e6a3a", "#07101a"); c.beginPath(); c.ellipse(x, BR_GY + 400 + k * 140, 26, 8, 0, 0, TAU); c.fill(); c.fillStyle = K(p, "#b8a0d0", "#141c30"); c.beginPath(); c.arc(x + 4, BR_GY + 392 + k * 140, 5, 0, TAU); c.fill(); }
  // a heron standing in the shallows (slowly lifts a foot), a kingfisher on the left pier, swallows to their nests, a monitor lizard on the bank
  { const hx = 760, hy = BR_GY + 470, lift = Math.max(0, Math.sin((t - BRA) * 0.5)) * 10; c.strokeStyle = ink(p); c.lineWidth = 2.4; c.beginPath(); c.moveTo(hx - 4, hy); c.lineTo(hx - 4, hy - 46); c.moveTo(hx + 6, hy - lift); c.lineTo(hx + 4, hy - 46); c.stroke();
    c.fillStyle = K(p, "#f2ede0", "#2a3550"); c.beginPath(); c.ellipse(hx, hy - 62, 22, 14, -0.3, 0, TAU); c.fill(); c.strokeStyle = K(p, "#f2ede0", "#2a3550"); c.lineWidth = 6; c.beginPath(); c.moveTo(hx + 14, hy - 70); c.quadraticCurveTo(hx + 26, hy - 96, hx + 18, hy - 110); c.stroke();
    c.fillStyle = K(p, "#e0b040", "#1a2236"); c.beginPath(); c.moveTo(hx + 22, hy - 112); c.lineTo(hx + 44, hy - 108); c.lineTo(hx + 22, hy - 106); c.fill(); c.strokeStyle = ink(p); c.lineWidth = 1; c.beginPath(); c.ellipse(hx, hy - 62, 22, 14, -0.3, 0, TAU); c.stroke();
    c.strokeStyle = K(p, "rgba(250,244,226,0.5)", "rgba(120,130,170,0.3)"); c.beginPath(); c.ellipse(hx, hy + 2, 22, 4, 0, 0, TAU); c.stroke(); }
  { const kx = 150, ky = BR_GY + 78, bob = Math.sin(t * 1.7) * 1.5; c.fillStyle = K(p, "#2e6a8a", "#0c1424"); c.beginPath(); c.ellipse(kx, ky - 10 + bob, 8, 10, 0.3, 0, TAU); c.fill(); c.beginPath(); c.arc(kx + 5, ky - 20 + bob, 6, 0, TAU); c.fill(); c.fillStyle = ink(p); c.beginPath(); c.moveTo(kx + 9, ky - 21 + bob); c.lineTo(kx + 22, ky - 19 + bob); c.lineTo(kx + 9, ky - 17 + bob); c.fill(); c.fillStyle = K(p, "#d8702e", "#120c14"); c.beginPath(); c.ellipse(kx + 2, ky - 6 + bob, 5, 5, 0, 0, TAU); c.fill(); }
  for (let k = 0; k < 3; k++) { const q = ((t - BRA) * 0.18 + k / 3) % 1, a = q * TAU; bird(c, p, 420 + Math.cos(a) * (180 + 40 * k), BR_GY + 160 + Math.sin(a * 2) * 50, 7, t * 9 + k, ink(p)); }
  { const lx = 60 + 14 * move(t, BRA, BRB, 0, 1), ly = BR_GY + 230; c.fillStyle = K(p, "#4a4430", "#070c16"); c.beginPath(); c.ellipse(lx, ly, 40, 9, 0.35, 0, TAU); c.fill(); c.beginPath(); c.ellipse(lx + 44, ly + 14, 14, 6, 0.4, 0, TAU); c.fill(); c.lineWidth = 5; c.strokeStyle = K(p, "#4a4430", "#070c16"); c.beginPath(); c.moveTo(lx - 36, ly - 12); c.quadraticCurveTo(lx - 80, ly - 30 + 6 * Math.sin(t * 0.8), lx - 120, ly - 30); c.stroke(); }
  for (let k = 0; k < 2; k++) dragonfly(c, p, 380 + k * 330 + 40 * Math.sin(t * 0.5 + k * 2), BR_GY + 200 + 18 * Math.sin(t * 1.1 + k), 0.9, t);
  // gnats in the low sun over the deck
  c.fillStyle = K(p, "#2a2018", "rgba(240,220,190,0.7)"); for (let k = 0; k < 14; k++) { const a = t * (0.6 + hs(k, 1) * 0.6) + k; c.fillRect(260 + Math.cos(a * 1.3) * 60 + 18 * Math.sin(a * 2.7), 700 + Math.sin(a) * 40, 1.8, 1.8); }
  // PEOPLE: the teen against the post, the villager (walking in, then crouched after the cut)
  const vs = brVillager(t);
  c.fillStyle = K(p, "rgba(60,30,16,0.3)", "rgba(0,0,0,0.45)"); c.beginPath(); c.ellipse(BR_TEEN.x + 80, BR_GY + 2, 170, 12, 0, 0, TAU); c.fill();
  const TJ = remaja(c, p, BR_TEEN.x, BR_GY, BR_TH, p.fig, brTeenPose(t), { t, weak: 1, seed: 2 }); void TJ;
  if (t >= B_PEN - 0.05 && vs.x < W + 260) {
    c.fillStyle = K(p, "rgba(60,30,16,0.3)", "rgba(0,0,0,0.45)"); c.beginPath(); c.ellipse(vs.x, BR_GY + 2, 90, 10, 0, 0, TAU); c.fill();
    orangKampung(c, p, vs.x, BR_GY, BR_H, K(p, "#1e150e", "#03050a"), { ...vs.pose, walk: vs.walk }, { t, seed: BR_VILL.seed });
  }
  // his water bottle lying beside him? (not in the reports: nothing added). Foreground reeds (1.6), blurred, at the bottom corners
  LV(c, L, 1.6, V, 1.3);
  c.save(); c.filter = "blur(7px)"; const fcol = K(p, "#120b08", "#03050a");
  for (let k = 0; k < 8; k++) tuft(c, -30 + k * 16, 1990, 260 + 40 * hs(k, 3), 5, 0.05 * Math.sin(t * 0.7 + k) * bz, fcol, k + 1900, 6);
  for (let k = 0; k < 5; k++) tuft(c, 1060 + k * 14, 1990, 220, 5, 0.05 * Math.sin(t * 0.6 + k) * bz, fcol, k + 1950, 6);
  c.restore(); c.filter = "none";
}
function bridgeLights(t: number): Light[] {
  const V = brView(t), k = V.k, [sx, sy] = toV(V, 240, 600), [tx, ty] = toV(V, BR_TEEN.x + 40, BR_GY - 0.3 * BR_TH);
  return [
    { k: "spot", x: sx, y: sy, r: 1500, i: 0.6, col: DUSK },
    { k: "spot", x: 620, y: 300, r: 1000, i: 0.25, col: NOON },
    { k: "cone", ox: sx, oy: sy - 200, tx, ty, w: 360 * k, r: 420 * k, i: 0.35, col: DUSK, beam: 0.6 },
    { k: "spot", x: 540, y: 1450, r: 700, i: 0.35, col: DUSK },
  ];
}

// =================================================================================================
// 4. MEMORY (43.95-48.95, red tint): dreamlike. The teen asleep, curled in the hollow between two buttress roots (dark walls); above,
//    the sky passes night → day → dusk, slowly. He stays asleep. [disorok] the light narrows to the hollow (no creature, ever).
// =================================================================================================
const [MEA, MEB] = SHOT_RANGE("memory");
const M_DIS = CUE("disorok");
const ME_GY = 1085, ME_TH = SIZE.remaja * 0.5 * H, ME_X = 470;
const meDay = (t: number) => move(t, MEA + 0.5, MEA + 2.1, 0, 1), meDusk = (t: number) => move(t, MEA + 2.7, MEB - 0.7, 0, 1), meHide = (t: number) => move(t, M_DIS - 0.6, M_DIS + 0.6, 0, 1);
function meSky(g: C2, p: Pal, kind: 0 | 1 | 2) {
  const gr = g.createLinearGradient(0, -PAD, 0, 900);
  const cols = [[K(p, "#8c8a80", "#05091a"), K(p, "#b4ae9c", "#16203e")], [K(p, "#d8d4c4", "#3a4a6a"), K(p, "#f2ecd8", "#6a7a96")], [K(p, "#b49a80", "#2a2240"), K(p, "#f0c890", "#8a5a58")]][kind];
  gr.addColorStop(0, cols[0]); gr.addColorStop(1, cols[1]); g.fillStyle = gr; g.fillRect(-PAD, -PAD, W + 2 * PAD, 1100 + PAD);
  if (kind === 0) { stars(g, p, 110, 700, 61); moonDisc(g, p, 860, 260, 20); }
  cloudStreaks(g, p, 7, 80, 80, 70 + kind, kind === 2 ? "rgba(180,110,80,0.45)" : "rgba(150,140,120,0.35)", kind === 2 ? "rgba(90,50,70,0.6)" : "rgba(30,40,64,0.6)");
}
function meCanopy(g: C2, p: Pal) {
  // the trunk rising behind the hollow + leathery leaves overhead with sky gaps
  const bark = K(p, "#8e8068", "#0c1322");
  g.fillStyle = bark; g.beginPath(); g.moveTo(330, 1100); g.quadraticCurveTo(380, 600, 420, -PAD); g.lineTo(700, -PAD); g.quadraticCurveTo(720, 600, 780, 1100); g.closePath(); g.fill();
  if (lit(p)) { g.strokeStyle = "rgba(40,30,18,0.4)"; g.lineWidth = 1.5; for (let k = 0; k < 40; k++) { const x = 380 + hs(k, 1) * 340, y = hs(k, 2) * 1100; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 4, y + 30, x - 2, y + 60 + 40 * hs(k, 3)); g.stroke(); } g.fillStyle = "rgba(230,226,206,0.35)"; for (let k = 0; k < 30; k++) { g.beginPath(); g.ellipse(390 + hs(k, 4) * 320, hs(k, 5) * 1000, 10 + 14 * hs(k, 6), 6 + 8 * hs(k, 7), 0, 0, TAU); g.fill(); } }
  for (let i = 0; i < 260; i++) { const x = hs(i, 11) * (W + 2 * PAD) - PAD, y = -PAD + Math.pow(hs(i, 12), 1.6) * 520; const s = 1 + hs(i, 13); g.fillStyle = DF(p, 1); g.beginPath(); g.ellipse(x, y, 26 * s, 12 * s, hs(i, 14) * TAU, 0, TAU); g.fill(); }
}
function meWall(g: C2, p: Pal, side: -1 | 1) {
  // a buttress root plank seen close: a thick curving wall from the ground up to the trunk, ridged bark, moss, lichen, a fern
  const x0 = side < 0 ? -PAD : W + PAD, xi = side < 0 ? 360 : 740, col = K(p, "#5e5040", "#05080f");
  g.fillStyle = col; g.beginPath(); g.moveTo(x0, H + PAD); g.lineTo(x0, 260); g.quadraticCurveTo(x0 + side * -200, 420, xi + side * 40, 640); g.quadraticCurveTo(xi, 900, xi - side * 30, 1110); g.quadraticCurveTo(xi + side * 120, 1500, x0, H + PAD); g.closePath(); g.fill();
  g.strokeStyle = ink(p); g.lineWidth = 3; g.stroke();
  if (lit(p)) {
    g.strokeStyle = "rgba(240,230,206,0.4)"; g.lineWidth = 2; g.beginPath(); g.moveTo(x0 + side * -260, 360); g.quadraticCurveTo(xi + side * 30, 640, xi - side * 22, 1100); g.stroke();
    g.strokeStyle = "rgba(30,20,10,0.5)"; g.lineWidth = 1.4; for (let k = 0; k < 36; k++) { const f = k / 36, yy = 300 + f * 1500, xx = lerp(x0, xi, 0.3 + 0.6 * hs(k, side + 3)); g.beginPath(); g.moveTo(xx, yy); g.quadraticCurveTo(xx + side * 30, yy + 40, xx + side * 10, yy + 90); g.stroke(); }
  }
  g.fillStyle = K(p, "rgba(96,112,60,0.8)", "rgba(9,16,28,0.9)"); for (let k = 0; k < 40; k++) { g.beginPath(); g.arc(lerp(x0, xi, 0.5 + 0.5 * hs(k, 7 + side)) , 900 + hs(k, 8 + side) * 700, 5 + 8 * hs(k, 9), 0, TAU); g.fill(); }
  g.fillStyle = K(p, "rgba(220,214,180,0.5)", "rgba(40,50,70,0.4)"); for (let k = 0; k < 14; k++) { g.beginPath(); g.ellipse(lerp(x0, xi, 0.4 + 0.5 * hs(k, 12 + side)), 500 + hs(k, 13 + side) * 900, 14 + 10 * hs(k, 14), 8, 0, 0, TAU); g.fill(); }
  fern(g, xi - side * 10, 1110, 120, 0, 40 + side, K(p, "#3b4224", "#060b14")); mushrooms(g, p, xi + side * 60, 1180, 1.6, 50 + side);
}
function meGround(g: C2, p: Pal) {
  const gg = g.createLinearGradient(0, 1000, 0, H + PAD); gg.addColorStop(0, K(p, "#6e5c40", "#0a0f1c")); gg.addColorStop(1, K(p, "#4a3c2a", "#05080f")); g.fillStyle = gg; g.fillRect(-PAD, 1040, W + 2 * PAD, 1100);
  litter(g, p, 200, 900, 1050, 1500, 600, 0.8, 2.6, 81);
  for (let i = 0; i < 40; i++) terapLeaf(g, p, 250 + hs(i, 1) * 600, 1060 + hs(i, 2) * 420, 1 + 1.2 * hs(i, 3), hs(i, 4) * TAU, i + 300);
  for (let k = 0; k < 3; k++) terapFruit(g, p, 700 + k * 40, 1110 + 30 * k, 14, k + 3);
  web(g, p, 540, 700, 60, 0, 0.6);
}
function drawMemory(c: C2, p: Pal, t: number, L: LayerFn) {
  const d1 = meDay(t), d2 = meDusk(t), hide = meHide(t), mi = mist(t), bz = breeze(t);
  L(0.5); full(c, p, "me-sky0", (g) => meSky(g, p, 0)); full(c, p, "me-sky1", (g) => meSky(g, p, 1), 1, d1); full(c, p, "me-sky2", (g) => meSky(g, p, 2), 1, d2);
  // time-lapse sky life: stars wheel away, the sun arcs across (day), birds by day, bats at dusk, clouds drift faster than real
  { const sx = lerp(900, 150, move(t, MEA + 1.2, MEB - 0.8, 0, 1)), sy = 160 + 120 * Math.abs(Math.sin(move(t, MEA + 1.2, MEB - 0.8, 0, 1) * Math.PI - Math.PI / 2)), a = d1 * (1 - 0.6 * d2); if (a > 0.01) { const sg = c.createRadialGradient(sx, sy, 6, sx, sy, 200); sg.addColorStop(0, K(p, `rgba(255,250,230,${a})`, `rgba(255,220,170,${0.6 * a})`)); sg.addColorStop(1, "rgba(255,240,200,0)"); c.fillStyle = sg; c.fillRect(sx - 200, sy - 200, 400, 400); } }
  for (let k = 0; k < 5; k++) { const q = ((t - MEA) * 0.25 + k / 5) % 1; c.fillStyle = K(p, "rgba(240,236,222,0.35)", "rgba(80,90,120,0.4)"); c.beginPath(); c.ellipse(lerp(-200, W + 200, q), 140 + k * 50, 140, 10, 0, 0, TAU); c.fill(); }
  for (let k = 0; k < 3; k++) { const q = ((t - MEA) * 0.12 + k / 3) % 1; c.globalAlpha = d1 * (1 - d2); bird(c, p, lerp(W + 40, -40, q), 260 + 40 * k, 8, t * 6 + k); c.globalAlpha = d2 + (1 - d1); bat(c, p, lerp(-40, W + 40, q), 330 + 50 * k, 0.8, t, k); c.globalAlpha = 1; }
  L(0.75); full(c, p, "me-canopy", (g) => meCanopy(g, p), 1.1);
  fogBand(c, p, 900, 120, 0.5 * mi, t, 5);
  L(1); full(c, p, "me-ground", (g) => meGround(g, p), 1.2);
  // the walls' shadow sweeps across the hollow with the sun
  { const ang = lerp(-0.5, 0.6, move(t, MEA + 1.2, MEB - 0.8, 0, 1)), a = (0.35 + 0.25 * (1 - d1) + 0.3 * hide) * (lit(p) ? 1 : 0.6); c.fillStyle = `rgba(10,8,6,${a})`; c.save(); c.translate(540, 1100); c.rotate(ang); c.fillRect(-1400, -60, 1000, 1400); c.fillRect(400, -60, 1000, 1400); c.restore(); }
  // ants on the leaves, a millipede crossing slowly, a snail on the root, fireflies at night, a butterfly by day, falling leaves
  ants(c, p, 250, 1200, 820, 1150, 22, t, 0.03);
  { const mx = lerp(780, 640, move(t, MEA, MEB, 0, 1)), my = 1250; c.strokeStyle = ink(p); c.lineWidth = 6; c.beginPath(); for (let k = 0; k < 14; k++) { const x = mx + k * 6, y = my + 3 * Math.sin(k * 0.8 + t * 3); k ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); }
  { const sx = 760 - 6 * move(t, MEA, MEB, 0, 1), sy = 980; c.fillStyle = K(p, "#a88a60", "#141c2e"); c.beginPath(); c.arc(sx, sy, 9, 0, TAU); c.fill(); c.strokeStyle = ink(p); c.lineWidth = 1.4; c.beginPath(); c.arc(sx, sy, 5, 0, 5); c.stroke(); }
  for (let k = 0; k < 8; k++) firefly(c, p, 260 + hs(k, 3) * 560 + 16 * Math.sin(t * 0.5 + k), 900 + hs(k, 4) * 260, t, k + 70, (1 - d1) * 0.9 + d2 * 0.5);
  if (d1 * (1 - d2) > 0.02) { const ph = (t - MEA) * 0.3, bx = 300 + 400 * ((ph % 1)), by = 820 + 60 * Math.sin(ph * 6), f = 0.3 + 0.7 * Math.abs(Math.sin(t * 8)); c.globalAlpha = d1 * (1 - d2); c.fillStyle = K(p, "#e0b040", "#2a3550"); c.beginPath(); c.ellipse(bx - 6 * f, by, 8 * f + 2, 6, -0.4, 0, TAU); c.ellipse(bx + 6 * f, by, 8 * f + 2, 6, 0.4, 0, TAU); c.fill(); c.globalAlpha = 1; }
  for (let k = 0; k < 3; k++) { const q = ((t - MEA) / 3.2 + k / 3) % 1, lx = 380 + k * 140 + 40 * Math.sin(q * 8 + k), ly = lerp(300, 1080, q); c.save(); c.translate(lx, ly); c.rotate(Math.sin(q * 10 + k) * 0.9); c.fillStyle = K(p, "#7a6440", "#0a0f1b"); c.beginPath(); c.ellipse(0, 0, 12, 5, 0, 0, TAU); c.fill(); c.restore(); }
  // HIM: asleep, curled against the left wall (knees up, head down), slow sleeping breath
  c.fillStyle = K(p, "rgba(40,24,12,0.35)", "rgba(0,0,0,0.5)"); c.beginPath(); c.ellipse(ME_X + 60, ME_GY + 3, 150, 14, 0, 0, TAU); c.fill();
  remaja(c, p, ME_X, ME_GY, ME_TH, p.fig, { dir: 1, sit: 0.04 * ME_TH, lean: 0.45, head: 0.6, armF: [0.9, 1.2], armB: [0.8, 1.3], breath: ((t - MEA) * TAU) / 3.8, idle: { t, seed: 2, amount: 0.12 } }, { t, sleep: 1, seed: 2 });
  // the walls (nearest, slight parallax), then a soft vignette that closes in at "disorok"
  L(1.15); full(c, p, "me-wallL", (g) => meWall(g, p, -1), 1.15); full(c, p, "me-wallR", (g) => meWall(g, p, 1), 1.15);
  fogBand(c, p, 1300, 90, 0.25 * mi, t, 9);
  { const vr = lerp(900, 560, hide), vg = c.createRadialGradient(ME_X + 60, 950, vr * 0.4, ME_X + 60, 950, vr); vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, `rgba(0,0,0,${0.55 * hide})`); c.fillStyle = vg; c.fillRect(-PAD, -PAD, W + 2 * PAD, H + 2 * PAD); }
  fg(c, p, L, () => { for (let k = 0; k < 6; k++) { c.lineWidth = 9; c.beginPath(); c.moveTo(-40 + k * 18, H + 40); c.quadraticCurveTo(-20 + k * 18, H - 200, 20 + k * 20 + 10 * Math.sin(t * 0.7 + k) * bz, H - 340 - k * 12); c.stroke(); } }, 8);
}
function memoryLights(t: number): Light[] {
  const d1 = meDay(t), d2 = meDusk(t), hide = meHide(t), col = mixRGB(mixRGB(MOON, NOON, d1), DUSK, d2), q = move(t, MEA + 1.2, MEB - 0.8, 0, 1);
  const ls: Light[] = [
    { k: "spot", x: 540, y: 300, r: 1000, i: (0.25 + 0.3 * d1 - 0.1 * d2) * (1 - 0.5 * hide), col },
    { k: "spot", x: ME_X + 60, y: 950, r: lerp(420, 260, hide), i: 0.4 + 0.2 * d1, col },
    { k: "cone", ox: lerp(900, 150, q), oy: -100, tx: ME_X + 60 + lerp(160, -160, q), ty: 1050, w: 200, r: 260, i: (0.5 * d1 * (1 - 0.4 * d2)) * (1 - 0.6 * hide), col, beam: 0.6 },
  ];
  for (let k = 0; k < 5; k++) ls.push({ k: "spot", x: 300 + k * 120 + 40 * Math.sin(t * 0.6 + k), y: 1150 + 60 * hs(k, 3), r: 60 + 30 * hs(k, 4), i: 0.25 * d1 * (1 - d2) * (1 - hide), col: NOON });
  return ls;
}

// =================================================================================================
// 5. LEAVE (48.95-53.0): dusk. The family house shuttered and dark; a loaded car drives away down the kampung road (left lane) toward
//    Machang; the terap crown dark on the horizon. Cat on the stairs watches it go.
// =================================================================================================
const [LVA, LVB] = SHOT_RANGE("leave");
const L_SEK = CUE("sekarang");
const VPL: P2 = [560, 800], FL = 1867, HCL = 1.5;
const prL = (X: number, Z: number, Y = 0): P2 => [VPL[0] + (X * FL) / Z, VPL[1] + ((HCL - Y) * FL) / Z];
const LV_HOUSE = { X: -12.5, Z: 26 }, LV_TREE = { X: 8, Z: 66 };
const carZ = (t: number) => 7.6 + 9.5 * rampInt(t - (L_SEK + 0.15), 1.8);
function lvSky(g: C2, p: Pal) {
  const sk = g.createLinearGradient(0, -PAD, 0, 900); sk.addColorStop(0, K(p, "#7e7e88", "#0c1020")); sk.addColorStop(0.55, K(p, "#c0a488", "#3c3450")); sk.addColorStop(0.9, K(p, "#ecc690", "#7a5058")); sk.addColorStop(1, K(p, "#f4d8a6", "#8a6062"));
  g.fillStyle = sk; g.fillRect(-PAD, -PAD, W + 2 * PAD, 1000 + PAD);
  cloudStreaks(g, p, 12, 120, 44, 23, "rgba(150,110,80,0.45)", "rgba(60,40,70,0.6)");
  stars(g, p, 30, 260, 71);
}
function lvFar(g: C2, p: Pal) {
  g.fillStyle = DF(p, 4); g.beginPath(); g.moveTo(-PAD, 820); for (let x = -PAD; x <= W + PAD; x += 40) g.lineTo(x, 770 - 40 * Math.sin(x * 0.004) - 20 * hs(Math.floor(x / 40), 3)); g.lineTo(W + PAD, 820); g.closePath(); g.fill();
  canopyBand(g, 830, 60, 51, DF(p, 3));
  for (let k = 0; k < 30; k++) { const X = 4 + k * 3.2, Z = 70 + 30 * hs(k, 1), [x, y] = prL(X, Z); sawit(g, p, x, y, (4.5 * FL) / Z, DF(p, 3), { t: 0, seed: 700 + k, sway: 0 }); }
  for (let k = 0; k < 8; k++) { const [x, y] = prL(-30 + k * 5 + 2 * hs(k, 2), 60 + 20 * hs(k, 3)); kelapa(g, x, y, (12 * FL) / 70, 90 + k, DF(p, 3)); }
}
function lvMid(g: C2, p: Pal) {
  // ground plane, road with crumbling edges + patches, drains, verges, house compound, poles, banana + coconut
  const gg = g.createLinearGradient(0, VPL[1], 0, H + PAD); gg.addColorStop(0, K(p, "#9a8462", "#20263c")); gg.addColorStop(0.3, K(p, "#7a6a48", "#0d1324")); gg.addColorStop(1, K(p, "#5a4a32", "#070b15")); g.fillStyle = gg; g.fillRect(-PAD, VPL[1] - 2, W + 2 * PAD, H);
  const quad = (a: P2, b: P2, c2: P2, d: P2) => { g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.lineTo(c2[0], c2[1]); g.lineTo(d[0], d[1]); g.closePath(); };
  g.fillStyle = K(p, "#5c5852", "#0a0d16"); quad(prL(-2.8, 3), prL(2.8, 3), prL(2.8, 400), prL(-2.8, 400)); g.fill();
  for (let k = 0; k < 14; k++) { const Z = 5 + k * k * 0.6, X = (hs(k, 1) - 0.5) * 4, [x, y] = prL(X, Z), s = FL / Z; g.fillStyle = K(p, "#4a4640", "#080a12"); g.beginPath(); g.ellipse(x, y, 0.6 * s, 0.08 * s, 0, 0, TAU); g.fill(); }
  for (const X of [-3.3, 3.3]) { g.fillStyle = K(p, "#b8b0a0", "#1c2438"); quad(prL(X - 0.25, 3), prL(X + 0.25, 3), prL(X + 0.25, 400), prL(X - 0.25, 400)); g.fill(); g.fillStyle = K(p, "#d0b890", "#3a3450"); quad(prL(X - 0.15, 3), prL(X + 0.15, 3), prL(X + 0.15, 400), prL(X - 0.15, 400)); g.fill(); }
  for (let i = 0; i < 500; i++) { const Z = 3.5 + Math.pow(hs(i, 3), 2) * 60, side = hs(i, 4) > 0.5 ? 1 : -1, X = side * (3.7 + hs(i, 5) * 8), [x, y] = prL(X, Z), gh = (0.25 * FL) / Z; if (Math.abs(X - LV_HOUSE.X) < 6 && Z > 18 && Z < 30) continue; g.strokeStyle = K(p, hs(i, 6) > 0.5 ? "#4a4428" : "#5e5832", "#080e1a"); g.lineWidth = Math.max(1, gh * 0.06); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 2, y - gh * 0.6, x + (hs(i, 7) - 0.5) * gh * 0.5, y - gh); g.stroke(); }
  // power poles along the right verge + wires
  const poles: P2[] = []; for (let k = 0; k < 6; k++) { const Z = 9 + k * 12, [x, y] = prL(4.6, Z); powerPole(g, p, x, y, (8.5 * FL) / Z); poles.push([x, y - (8.1 * FL) / Z]); }
  g.strokeStyle = K(p, "#1d1a16", "#03050a"); g.lineWidth = 1.5; for (let k = 0; k < poles.length - 1; k++) for (const dy of [0, 8]) { g.beginPath(); g.moveTo(poles[k][0], poles[k][1] + dy); g.quadraticCurveTo((poles[k][0] + poles[k + 1][0]) / 2, (poles[k][1] + poles[k + 1][1]) / 2 + 30, poles[k + 1][0], poles[k + 1][1] + dy); g.stroke(); }
  { const [x, y] = poles[0]; g.beginPath(); g.moveTo(x, y + 4); g.quadraticCurveTo(x + 200, y + 60, W + PAD, y + 30); g.stroke(); }
  // the house compound: fence + gate, mailbox, bougainvillea, coconut, banana, the house itself (shuttered), clothesline (empty)
  const [hx, hy] = prL(LV_HOUSE.X, LV_HOUSE.Z), s = FL / LV_HOUSE.Z;
  kelapa(g, hx + 13.2 * s, hy - 0.2 * s, 9 * s, 120, DF(p, 1), 0, 0.1); kelapa(g, hx - 1.5 * s, hy + 0.2 * s, 10 * s, 121, DF(p, 1), 0, 0.12);
  rumah(g, p, hx, hy, s, 9);
  pisang(g, p, hx + 12.0 * s, hy + 0.6 * s, 3.4 * s, 12, DF(p, 1));
  bush(g, p, hx + 2.6 * s, hy + 0.4 * s, 2.4 * s, 1.5 * s, 130, K(p, "#7a3a4a", "#0a0f1b"), 0.4);
  for (let k = 0; k < 6; k++) { g.fillStyle = K(p, "#8a4a2a", "#0a0f1b"); g.beginPath(); g.moveTo(hx + (4.8 + k * 0.45) * s, hy + 0.3 * s); g.lineTo(hx + (4.95 + k * 0.45) * s, hy - 0.05 * s); g.lineTo(hx + (5.1 + k * 0.45) * s, hy + 0.3 * s); g.fill(); bush(g, p, hx + (4.95 + k * 0.45) * s, hy, 0.4 * s, 0.4 * s, 140 + k, DF(p, 1), 0.3); }
  g.strokeStyle = K(p, "#3a3226", "#05080f"); g.lineWidth = Math.max(1, 0.05 * s); for (let k = 0; k <= 16; k++) { const x = hx - 1 * s + k * 0.75 * s; g.beginPath(); g.moveTo(x, hy + 1.2 * s); g.lineTo(x, hy + 0.2 * s); g.stroke(); } g.beginPath(); g.moveTo(hx - 1 * s, hy + 0.5 * s); g.lineTo(hx + 11 * s, hy + 0.5 * s); g.stroke();
  g.fillStyle = K(p, "#c8302a", "#10080f"); g.fillRect(hx + 11.2 * s, hy - 0.1 * s, 0.45 * s, 0.35 * s); g.fillRect(hx + 11.38 * s, hy + 0.25 * s, 0.08 * s, 0.9 * s);
  // shutters: closed louvres on the house windows + a padlock on the door
  for (const [wx, wy, ww, wh] of rumahWins(hx, hy, s)) { g.fillStyle = K(p, "#7a6a50", "#080c16"); g.fillRect(wx, wy, ww, wh); g.strokeStyle = ink(p); g.lineWidth = 1; for (let k = 1; k < 6; k++) { g.beginPath(); g.moveTo(wx, wy + (k * wh) / 6); g.lineTo(wx + ww, wy + (k * wh) / 6); g.stroke(); } g.beginPath(); g.moveTo(wx + ww / 2, wy); g.lineTo(wx + ww / 2, wy + wh); g.stroke(); }
  g.fillStyle = K(p, "#c8b070", "#2a3550"); g.fillRect(hx + 4.25 * s, hy - 3.0 * s, 0.12 * s, 0.14 * s);
  // one pair of rubber slippers left on the stairs
  g.fillStyle = K(p, "#3a5a7a", "#0a0f1b"); g.fillRect(hx + 3.6 * s, hy - 1.53 * s, 0.25 * s, 0.05 * s); g.fillRect(hx + 3.95 * s, hy - 1.53 * s, 0.25 * s, 0.05 * s);
  // the empty clothesline in the yard (pegs only)
  g.fillStyle = DF(p, 1); g.fillRect(hx + 13.5 * s, hy - 1.9 * s, 0.07 * s, 2.2 * s); g.fillRect(hx + 17 * s, hy - 1.8 * s, 0.07 * s, 2.1 * s);
  g.strokeStyle = DF(p, 1); g.lineWidth = 1; g.beginPath(); g.moveTo(hx + 13.5 * s, hy - 1.85 * s); g.quadraticCurveTo(hx + 15.2 * s, hy - 1.65 * s, hx + 17 * s, hy - 1.75 * s); g.stroke();
  g.fillStyle = K(p, "#c8302a", "#10080f"); for (let k = 0; k < 6; k++) g.fillRect(hx + (13.9 + k * 0.5) * s, hy - (1.8 - 0.07 * Math.sin(k)) * s, 0.06 * s, 0.14 * s);
  // right verge: estate edge bushes + a banana clump, an empty fruit-collection platform
  for (let k = 0; k < 7; k++) { const [x, y] = prL(7 + 2.5 * k, 14 + k * 5); bush(g, p, x, y, (3.2 * FL) / (14 + k * 5), (1.8 * FL) / (14 + k * 5), 150 + k, DF(p, 2), 0.3); }
  { const [x, y] = prL(6, 11); pisang(g, p, x, y, (3.6 * FL) / 11, 21, DF(p, 1)); }
  // the terap crown on the horizon (behind the estate, across the road)
  { const [x, y] = prL(LV_TREE.X, LV_TREE.Z); terap(g, p, x, y, (9 * FL) / LV_TREE.Z, DF(p, 2), { t: 0, seed: 5, sway: 0 }); }
}
/** car seen from behind, loaded for the move. (x,y) = ground centre, s = px per metre */
function carRear(c: C2, p: Pal, x: number, y: number, s: number, brake: number, t: number) {
  const body = K(p, "#8a8e92", "#141c2e"), dk = K(p, "#1c1612", "#020306"), glass = K(p, "#5a5048", "#0a1222");
  c.fillStyle = K(p, "rgba(30,20,10,0.4)", "rgba(0,0,0,0.55)"); c.beginPath(); c.ellipse(x, y, 1.0 * s, 0.1 * s, 0, 0, TAU); c.fill();
  c.fillStyle = dk; c.fillRect(x - 0.82 * s, y - 0.6 * s, 0.24 * s, 0.6 * s); c.fillRect(x + 0.58 * s, y - 0.6 * s, 0.24 * s, 0.6 * s);
  c.fillStyle = body; c.beginPath(); c.moveTo(x - 0.86 * s, y - 0.3 * s); c.lineTo(x - 0.86 * s, y - 0.95 * s); c.lineTo(x - 0.72 * s, y - 1.45 * s); c.lineTo(x + 0.72 * s, y - 1.45 * s); c.lineTo(x + 0.86 * s, y - 0.95 * s); c.lineTo(x + 0.86 * s, y - 0.3 * s); c.closePath(); c.fill();
  c.strokeStyle = ink(p); c.lineWidth = Math.max(1, 0.02 * s); c.stroke();
  c.fillStyle = glass; c.beginPath(); c.moveTo(x - 0.7 * s, y - 1.0 * s); c.lineTo(x - 0.62 * s, y - 1.38 * s); c.lineTo(x + 0.62 * s, y - 1.38 * s); c.lineTo(x + 0.7 * s, y - 1.0 * s); c.closePath(); c.fill();
  // boxes + a pillow stacked inside, two heads (father + son) seen from behind, no faces
  c.fillStyle = K(p, "#b89a6a", "#121a2c"); c.fillRect(x - 0.6 * s, y - 1.12 * s, 0.4 * s, 0.12 * s); c.fillRect(x + 0.25 * s, y - 1.16 * s, 0.35 * s, 0.16 * s);
  c.fillStyle = K(p, "#1a120c", "#03050a"); for (const hx of [-0.28, 0.3]) { c.beginPath(); c.ellipse(x + hx * s, y - 1.2 * s, 0.11 * s, 0.13 * s, 0, 0, TAU); c.fill(); }
  if (lit(p)) { c.strokeStyle = "rgba(255,246,230,0.45)"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x - 0.5 * s, y - 1.05 * s); c.lineTo(x - 0.3 * s, y - 1.35 * s); c.stroke(); }
  c.strokeStyle = dk; c.lineWidth = Math.max(1, 0.025 * s); c.beginPath(); c.moveTo(x, y - 1.02 * s); c.lineTo(x - 0.4 * s, y - 1.18 * s); c.stroke(); // rear wiper
  // tail lights (brake brighter), bumper, plate (unreadable), exhaust
  for (const sd of [-1, 1]) { c.fillStyle = K(p, `rgb(${200 + 40 * brake},${50},${40})`, `rgba(255,60,40,${0.55 + 0.45 * brake})`); c.fillRect(x + sd * 0.86 * s - (sd > 0 ? 0.2 * s : 0), y - 0.92 * s, 0.2 * s, 0.22 * s); glow(c, p, x + sd * 0.76 * s, y - 0.8 * s, 0.6 * s, "255,60,40", 0.3 + 0.4 * brake); }
  c.fillStyle = K(p, "#4a4a48", "#080a12"); c.fillRect(x - 0.88 * s, y - 0.45 * s, 1.76 * s, 0.16 * s);
  c.fillStyle = K(p, "#1a1a1a", "#05070d"); c.fillRect(x - 0.26 * s, y - 0.66 * s, 0.52 * s, 0.13 * s); c.fillStyle = K(p, "#e8e2d0", "#3a4258"); for (let k = 0; k < 5; k++) c.fillRect(x - 0.2 * s + k * 0.085 * s, y - 0.62 * s, 0.05 * s, 0.05 * s);
  // roof load: a rolled mattress, bags, a plastic chair upside down, rope
  c.fillStyle = K(p, "#d8c8a8", "#1a2236"); c.beginPath(); c.ellipse(x - 0.25 * s, y - 1.6 * s, 0.5 * s, 0.16 * s, 0, 0, TAU); c.fill(); c.strokeStyle = ink(p); c.lineWidth = Math.max(1, 0.015 * s); c.stroke();
  c.fillStyle = K(p, "#4a6a8a", "#0d1424"); c.fillRect(x + 0.2 * s, y - 1.82 * s, 0.45 * s, 0.36 * s); c.strokeRect(x + 0.2 * s, y - 1.82 * s, 0.45 * s, 0.36 * s);
  c.strokeStyle = K(p, "#c8302a", "#1a0c14"); c.lineWidth = Math.max(1, 0.03 * s); c.beginPath(); c.moveTo(x - 0.6 * s, y - 1.76 * s); c.lineTo(x - 0.1 * s, y - 1.76 * s); for (const lx of [-0.55, -0.15]) { c.moveTo(x + lx * s, y - 1.76 * s); c.lineTo(x + lx * s, y - 2.0 * s); } c.stroke();
  c.strokeStyle = K(p, "#e8e0c8", "#2a3550"); c.lineWidth = Math.max(1, 0.012 * s); c.beginPath(); c.moveTo(x - 0.8 * s, y - 1.46 * s); c.lineTo(x - 0.25 * s, y - 1.78 * s); c.lineTo(x + 0.8 * s, y - 1.46 * s); c.stroke();
  void t;
}
function drawLeave(c: C2, p: Pal, t: number, L: LayerFn) {
  const bz = breeze(t), on = move(t, LVA + 0.5, LVB, 0, 1), Z = carZ(t), brake = 1 - move(t, L_SEK + 0.05, L_SEK + 0.5, 0, 1);
  L(0.4); full(c, p, "lv-sky", (g) => lvSky(g, p));
  { const sg = c.createRadialGradient(VPL[0] - 80, 790, 6, VPL[0] - 80, 790, 300); sg.addColorStop(0, K(p, "rgba(255,240,210,0.9)", "rgba(200,140,120,0.6)")); sg.addColorStop(1, "rgba(255,220,180,0)"); c.fillStyle = sg; c.fillRect(VPL[0] - 380, 490, 600, 600); }
  for (let k = 0; k < 3; k++) { const q = ((t - LVA) * 0.07 + k * 0.33) % 1; bat(c, p, lerp(W + 40, -40, q), 520 + 60 * k + 30 * Math.sin(q * 9), 0.8, t, k); }
  for (let k = 0; k < 6; k++) { const q = ((t - LVA) * 0.05 + 0.2) % 1, bx = lerp(-60, 800, q) - Math.abs(k - 2.5) * 20, by = 470 + Math.abs(k - 2.5) * 10; bird(c, p, bx, by, 8, t * 5 + k, K(p, "#3a3428", "#0a1020")); }
  L(0.65); full(c, p, "lv-far", (g) => lvFar(g, p));
  for (let k = 0; k < 6; k++) { const q = ((t - LVA) * 0.12 + k / 6) % 1, [sx, sy] = prL(-26, 58); c.fillStyle = K(p, `rgba(220,210,196,${0.3 * (1 - q)})`, `rgba(70,70,95,${0.25 * (1 - q)})`); c.beginPath(); c.arc(sx + q * 30 + 8 * Math.sin(q * 4 + k), sy - 40 - q * 120, 3 + q * 12, 0, TAU); c.fill(); }
  fogBand(c, p, 830, 40, 0.35, t, 2);
  L(1); full(c, p, "lv-mid", (g) => lvMid(g, p), 1.2);
  // birds settling on the far crown, swallows on the wires, street-lamp-like house porch stays dark (the family has gone)
  { const [x, y] = prL(LV_TREE.X, LV_TREE.Z), hh = (9 * FL) / LV_TREE.Z; for (let k = 0; k < 4; k++) { const a = t * 0.6 + k * 1.6; bird(c, p, x + Math.cos(a) * hh * 0.4, y - hh * 0.9 + Math.sin(a * 1.3) * 12, 4, t * 7 + k); } }
  for (let k = 0; k < 5; k++) { const Z = 21 + k * 0.9, [x, y] = prL(4.6 - k * 0.0, Z); perched(c, p, x - 30 - k * 18, y - (8.1 * FL) / Z + 6 + k * 1.5, 0.7, t, k + 20, k % 2 ? 1 : -1); }
  // chicken pecking in the yard, cat on the stairs following the car with its head
  { const [hx, hy] = prL(LV_HOUSE.X, LV_HOUSE.Z), s = FL / LV_HOUSE.Z, peck = Math.max(0, Math.sin((t - LVA) * 2.4)) ** 3;
    const cx = hx + 7.5 * s, cy = hy + 0.3 * s; c.fillStyle = K(p, "#8a5a3a", "#0a0f1b"); c.beginPath(); c.ellipse(cx, cy - 0.25 * s, 0.22 * s, 0.15 * s, 0, 0, TAU); c.fill(); c.beginPath(); c.arc(cx + 0.2 * s, cy - 0.38 * s + peck * 0.2 * s, 0.07 * s, 0, TAU); c.fill(); c.fillStyle = K(p, "#c8302a", "#10080f"); c.fillRect(cx + 0.18 * s, cy - 0.47 * s + peck * 0.2 * s, 0.05 * s, 0.05 * s); c.strokeStyle = ink(p); c.lineWidth = 1; c.beginPath(); c.moveTo(cx - 0.05 * s, cy - 0.1 * s); c.lineTo(cx - 0.05 * s, cy); c.moveTo(cx + 0.05 * s, cy - 0.1 * s); c.lineTo(cx + 0.05 * s, cy); c.stroke();
    const kx = hx + 4.3 * s, ky = hy - 0.9 * s, look = move(t, L_SEK, LVB, 0, 1); c.fillStyle = K(p, "#2a2018", "#04070d"); c.beginPath(); c.ellipse(kx, ky, 0.17 * s, 0.2 * s, 0, 0, TAU); c.fill(); c.beginPath(); c.arc(kx + (0.05 + 0.04 * look) * s, ky - 0.24 * s, 0.09 * s, 0, TAU); c.fill(); for (const d of [-0.05, 0.07]) { c.beginPath(); c.moveTo(kx + (d + 0.04 * look) * s, ky - 0.3 * s); c.lineTo(kx + (d + 0.02 + 0.04 * look) * s, ky - 0.4 * s); c.lineTo(kx + (d + 0.06 + 0.04 * look) * s, ky - 0.3 * s); c.fill(); } c.lineWidth = 0.04 * s; c.strokeStyle = K(p, "#2a2018", "#04070d"); c.beginPath(); c.moveTo(kx - 0.12 * s, ky + 0.15 * s); c.quadraticCurveTo(kx - 0.35 * s, ky + 0.1 * s + 0.05 * s * Math.sin(t * 1.3), kx - 0.3 * s, ky - 0.1 * s); c.stroke(); }
  // THE CAR, driving away in the left lane; dust + exhaust behind it
  { const [x, y] = prL(-1.2, Z), s = FL / Z, moving = clamp((Z - 7.7) * 2);
    for (let k = 0; k < 6; k++) { const q = ((t - L_SEK) * 0.7 + k / 6) % 1; c.fillStyle = K(p, `rgba(196,170,140,${0.32 * (1 - q) * moving})`, `rgba(70,64,90,${0.25 * (1 - q) * moving})`); c.beginPath(); c.arc(x + (k % 2 ? 0.6 : -0.6) * s + (hs(k, 1) - 0.5) * q * s, y - 0.1 * s - q * 0.5 * s + q * 0.6 * s * (FL / (Z - 2 * q) - FL / Z) / s, (0.15 + 0.6 * q) * s, 0, TAU); c.fill(); }
    carRear(c, p, x, y, s, brake, t); }
  // mosquitoes, moths, first fireflies over the verge
  for (let k = 0; k < 8; k++) firefly(c, p, 700 + hs(k, 3) * 340, 860 + hs(k, 4) * 160 + 10 * Math.sin(t * 0.6 + k), t, k + 90, 0.3 + 0.7 * on);
  c.fillStyle = ink(p); for (let k = 0; k < 10; k++) { const a = t * (0.8 + hs(k, 1)) + k; c.fillRect(250 + Math.cos(a * 1.3) * 26, 1010 + Math.sin(a) * 14, 1.5, 1.5); }
  fogBand(c, p, 900, 60, 0.3, t, 6);
  fg(c, p, L, () => { for (let k = 0; k < 8; k++) tuft(c, -20 + k * 16, 1990, 240 + 40 * hs(k, 3), 5, 0.05 * Math.sin(t * 0.7 + k) * bz, c.fillStyle as string, k + 1700, 6); for (let k = 0; k < 5; k++) tuft(c, 1050 + k * 14, 1990, 200, 5, 0.05 * Math.sin(t * 0.6 + k) * bz, c.fillStyle as string, k + 1760, 6); }, 7);
}
function leaveLights(t: number): Light[] {
  const Z = carZ(t), [x, y] = prL(-1.2, Z), s = FL / Z, [fx, fy] = prL(-1.2, Z + 30);
  return [
    { k: "spot", x: VPL[0] - 80, y: 780, r: 900, i: move(t, LVA, LVB, 0.55, 0.4), col: DUSK },
    { k: "spot", x: 540, y: 300, r: 900, i: 0.2, col: DUSK },
    { k: "spot", x: 540, y: 1500, r: 700, i: 0.18, col: DUSK },
    { k: "spot", x, y: y - 0.8 * s, r: 1.6 * s, i: 0.35, col: [255, 70, 50] },
    { k: "cone", ox: x, oy: y - 0.6 * s, tx: fx, ty: fy, w: 1.2 * s, r: 2 * s, i: 0.3, col: [240, 246, 255], beam: 0.2 },
  ];
}

// =================================================================================================
// 6. NIGHT (53.0-57.5): POV from the back yard at night, facing the dark bushes, the terap black against the moon behind them.
//    A torch held low sweeps slowly and settles; heartPulse zoom; the crickets/frogs/fireflies stop at [tumpang]. Nothing appears.
// =================================================================================================
const [NIA, NIB] = SHOT_RANGE("night");
const N_KAL = CUE("kalau"), N_SEM = CUE("semak2"), N_TUM = CUE("tumpang");
const NI_TREE = { x: 640, y: 872, h: 675 };
function niSky(g: C2, p: Pal) {
  const gr = g.createLinearGradient(0, -PAD, 0, 900); gr.addColorStop(0, K(p, "#8c8a80", "#05091a")); gr.addColorStop(1, K(p, "#bcb6a2", "#1c2848")); g.fillStyle = gr; g.fillRect(-PAD, -PAD, W + 2 * PAD, 1100 + PAD);
  stars(g, p, 140, 700, 91); moonDisc(g, p, 820, 380, 26);
  cloudStreaks(g, p, 7, 150, 70, 33, "rgba(120,110,92,0.35)", "rgba(30,40,64,0.6)");
}
function niFar(g: C2, p: Pal) {
  g.fillStyle = DF(p, 4); g.beginPath(); g.moveTo(-PAD, 880); for (let x = -PAD; x <= W + PAD; x += 40) g.lineTo(x, 800 - 40 * Math.sin(x * 0.004 + 3) - 20 * hs(Math.floor(x / 40), 9)); g.lineTo(W + PAD, 880); g.closePath(); g.fill();
  canopyBand(g, 880, 110, 61, DF(p, 3));
  for (let k = 0; k < 4; k++) kelapa(g, 60 + k * 120, 880, 220 + 40 * hs(k, 1), 160 + k, DF(p, 3));
  terap(g, p, NI_TREE.x, NI_TREE.y, NI_TREE.h, DF(p, 2), { t: 0, seed: 5, sway: 0 });
}
function niBush(g: C2, p: Pal, which: 0 | 1 | 2) {
  if (which === 0) { // back bush line: rubber/undergrowth, a dark gap (the path the boy took)
    for (let k = 0; k < 9; k++) { const x = -100 + k * 150 + 30 * hs(k, 1); if (x > 470 && x < 640) continue; bush(g, p, x, 1100, 260 + 80 * hs(k, 2), 300 + 80 * hs(k, 3), 400 + k, DF(p, 1), 0.35); }
    g.fillStyle = K(p, "#2a2016", "#020308"); g.beginPath(); g.moveTo(500, 1110); g.quadraticCurveTo(555, 900, 610, 1110); g.closePath(); g.fill();
    for (let k = 0; k < 6; k++) fern(g, 120 + k * 170, 1110, 90 + 40 * hs(k, 4), 0, 420 + k, DF(p, 0));
  } else { // front clumps at the left / right (the near edges of the semak)
    const xs = which === 1 ? [-60, 120, 280] : [800, 960, 1140];
    for (let k = 0; k < xs.length; k++) bush(g, p, xs[k], 1215, 300 + 60 * hs(k, which), 320 + 60 * hs(k, which + 3), 450 + which * 10 + k, DF(p, 0), 0.45);
    for (let k = 0; k < 4; k++) tuft(g, (which === 1 ? 0 : 820) + k * 70, 1220, 140 + 40 * hs(k, which + 6), 9, 0.08, DF(p, 0), 470 + k + which * 10, 2.2);
  }
}
function niYard(g: C2, p: Pal) {
  const gg = g.createLinearGradient(0, 1150, 0, H + PAD); gg.addColorStop(0, K(p, "#6e6048", "#0a0f1c")); gg.addColorStop(1, K(p, "#4a3e2c", "#05080f")); g.fillStyle = gg; g.fillRect(-PAD, 1190, W + 2 * PAD, 900);
  for (let i = 0; i < 420; i++) { const x = hs(i, 1) * (W + 2 * PAD) - PAD, y = 1200 + Math.pow(hs(i, 2), 1.2) * 700, gh = 10 + 30 * hs(i, 3) * (y - 1150) / 500; g.strokeStyle = K(p, hs(i, 4) > 0.5 ? "#3c3a20" : "#56502e", "#060b16"); g.lineWidth = 1.6; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 3, y - gh * 0.6, x + (hs(i, 5) - 0.5) * 16, y - gh); g.stroke(); }
  litter(g, p, -PAD, W + PAD, 1220, 1800, 300, 0.8, 2.4, 95);
  // a besen (basin) under a garden tap with a hose coiled, an old bucket, the clothesline post at the left edge
  g.fillStyle = K(p, "#3a6a8a", "#0d1424"); g.beginPath(); g.ellipse(250, 1400, 70, 18, 0, 0, TAU); g.fill(); g.fillStyle = K(p, "#b8c0c8", "#1c2840"); g.beginPath(); g.ellipse(250, 1396, 58, 12, 0, 0, TAU); g.fill();
  g.fillStyle = K(p, "#6a6a60", "#0b1120"); g.fillRect(300, 1260, 10, 120); g.fillRect(286, 1262, 30, 10);
  g.strokeStyle = K(p, "#3a7a4a", "#07101a"); g.lineWidth = 6; g.beginPath(); g.ellipse(360, 1410, 40, 12, 0, 0, TAU); g.stroke(); g.beginPath(); g.ellipse(360, 1404, 34, 10, 0, 0, TAU); g.stroke();
  g.fillStyle = K(p, "#7a7468", "#0b1120"); g.beginPath(); g.moveTo(880, 1330); g.lineTo(940, 1330); g.lineTo(932, 1390); g.lineTo(888, 1390); g.closePath(); g.fill(); g.strokeStyle = ink(p); g.lineWidth = 2; g.stroke();
  g.fillStyle = DF(p, 0); g.fillRect(30, 700, 16, 760); g.strokeStyle = DF(p, 0); g.lineWidth = 2; g.beginPath(); g.moveTo(38, 720); g.quadraticCurveTo(300, 760, W + PAD, 700); g.stroke();
}
function drawNight(c: C2, p: Pal, t: number, L: LayerFn) {
  const cr = cricketsOn(t), mi = mist(t), still = 1 - move(t, N_TUM - 0.3, N_TUM + 0.8, 0, 1), bz = breeze(t) * (0.25 + 0.75 * still);
  L(0.4); full(c, p, "ni-sky", (g) => niSky(g, p));
  for (let k = 0; k < 2; k++) { const q = ((t - NIA) * 0.05 + k * 0.5) % 1; c.globalAlpha = still; bat(c, p, lerp(-40, W + 40, q), 420 + 80 * k + 40 * Math.sin(q * 7), 0.8, t, k); c.globalAlpha = 1; }
  L(0.6); full(c, p, "ni-far", (g) => niFar(g, p), 1.2);
  fogBand(c, p, 880, 90, 0.6 * mi, t, 3); fogSheet(c, p, 760, 1000, 0.3 * mi);
  L(0.85);
  // bush clumps sway as one mass (skew from the ground); the sway dies at "tumpang"
  const sway = (x0: number, y0: number, k: number, fn: () => void) => { c.save(); c.translate(x0, y0); c.transform(1, 0, 0.012 * Math.sin(t * 0.7 + k) * bz, 1, 0, 0); c.translate(-x0, -y0); fn(); c.restore(); };
  sway(540, 1110, 0, () => full(c, p, "ni-b0", (g) => niBush(g, p, 0), 1.2));
  for (let k = 0; k < 10; k++) firefly(c, p, 80 + hs(k, 3) * 900 + 20 * Math.sin(t * 0.4 + k), 900 + hs(k, 4) * 220 + 14 * Math.sin(t * 0.55 + k * 2), t, k + 120, cr);
  fogBand(c, p, 1120, 70, 0.4 * mi, t, 5);
  L(1);
  full(c, p, "ni-yard", (g) => niYard(g, p), 1.2);
  sway(150, 1215, 1, () => full(c, p, "ni-b1", (g) => niBush(g, p, 1), 1.2));
  sway(950, 1215, 2, () => full(c, p, "ni-b2", (g) => niBush(g, p, 2), 1.2));
  // frogs at the basin (throats pulse while the crickets sing), drip from the tap into the basin, moths in the beam, a web by the post
  frog(c, p, 180, 1388, 0.8, t, 1, cr); frog(c, p, 960, 1395, 0.7, t, 2, cr);
  { const ph = ((t - NIA) % 1.7) / 1.7; c.fillStyle = K(p, "rgba(236,242,246,0.9)", "rgba(120,140,180,0.55)"); if (ph < 0.75) { c.beginPath(); c.ellipse(306, 1384 + 2 * ph, 2.4, 3.2, 0, 0, TAU); c.fill(); } else { c.beginPath(); c.ellipse(306, lerp(1386, 1396, (ph - 0.75) / 0.25), 1.8, 4, 0, 0, TAU); c.fill(); }
    if (ph < 0.3) { c.strokeStyle = K(p, `rgba(240,244,248,${0.6 * (1 - ph / 0.3)})`, `rgba(110,130,170,${0.35 * (1 - ph / 0.3)})`); c.lineWidth = 1.2; c.beginPath(); c.ellipse(290, 1398, 6 + ph * 60, 2 + ph * 12, 0, 0, TAU); c.stroke(); } }
  const T = niTorch(t);
  for (let k = 0; k < 3; k++) moth(c, p, T[0] + 60 * Math.sin(t * 0.8 + k * 1.7), T[1] - 120 + 50 * Math.sin(t * 1.1 + k), 0.9, t, k + 5);
  web(c, p, 62, 980, 40, t, clamp(1 - Math.hypot(T[0] - 62, T[1] - 980) / 400) * 0.8 + 0.2);
  c.fillStyle = ink(p); for (let k = 0; k < 10; k++) { const a = t * (0.8 + hs(k, 1)) + k; c.fillRect(250 + Math.cos(a * 1.3) * 30, 1330 + Math.sin(a) * 18, 1.5, 1.5); }
  fogBand(c, p, 1300, 60, 0.15 * mi, t, 9);
  fg(c, p, L, () => { for (let k = 0; k < 7; k++) tuft(c, -20 + k * 16, 1990, 280 + 40 * hs(k, 3), 5, 0.05 * Math.sin(t * 0.7 + k) * bz, c.fillStyle as string, k + 1800, 6); for (let k = 0; k < 5; k++) tuft(c, 1060 + k * 14, 1990, 240, 5, 0.05 * Math.sin(t * 0.6 + k) * bz, c.fillStyle as string, k + 1860, 6); }, 8);
}
/** the low POV torch target: slow search along the bushes, then settles on the dark gap (the path) */
function niTorch(t: number): P2 {
  const a: P2 = [300, 1180], b: P2 = [820, 1120], d: P2 = [555, 1060];
  const k1 = move(t, NIA, N_SEM, 0, 1), k2 = settle(t, N_SEM, N_TUM + 0.2, 0, 1, 0.03);
  const x = lerp(lerp(a[0], b[0], k1), d[0], k2), y = lerp(lerp(a[1], b[1], k1), d[1], k2), hold = move(t, N_TUM - 0.2, N_TUM + 0.6, 0, 1);
  return [x + (1 - 0.8 * hold) * 6 * Math.sin(t * 0.9), y + (1 - 0.8 * hold) * 4 * Math.sin(t * 0.7 + 1)];
}

// ================================================================= shots
export const SHOTS_B: Shot[] = [
  {
    name: "tree", a: TRA, b: TRB, dust: 0.35,
    draw: (c, p, _u, t, L) => drawTree(c, p, t, L),
    lights: (_u, t) => treeLights(t),
    amb: (_u, t) => 0.2 + 0.04 * trOld(t),
    cam: (_u, t) => ({ z: 1.05, cx: 540, cy: 960, rot: 0 }),
  },
  {
    name: "prayer", a: PRA, b: PRB, dust: 0.3,
    draw: (c, p, _u, t, L) => drawPrayer(c, p, t, L),
    lights: (_u, t) => prayerLights(t),
    amb: () => 0.22,
    cam: (_u, t) => ({ z: move(t, PRA, PRB, 1.05, 1.08), cx: move(t, PRA, PRB, 535, 545), cy: move(t, PRA, PRB, 965, 955), rot: 0 }),
  },
  {
    name: "bridge", a: BRA, b: BRB, dust: 0.45,
    draw: (c, p, _u, t, L) => drawBridge(c, p, t, L),
    lights: (_u, t) => bridgeLights(t),
    amb: () => 0.4,
    cam: () => ({ z: 1.05, cx: 540, cy: 960, rot: 0 }),
  },
  {
    name: "memory", a: MEA, b: MEB, tint: "red", dust: 0.35,
    draw: (c, p, _u, t, L) => drawMemory(c, p, t, L),
    lights: (_u, t) => memoryLights(t),
    amb: (_u, t) => (0.18 + 0.14 * meDay(t) - 0.04 * meDusk(t)) * (1 - 0.45 * meHide(t)),
    cam: (_u, t) => ({ z: move(t, MEA, MEB, 1.05, 1.12), cx: move(t, MEA, MEB, 540, 528), cy: move(t, MEA, MEB, 950, 975), rot: 0 }),
  },
  {
    name: "leave", a: LVA, b: LVB, dust: 0.2,
    draw: (c, p, _u, t, L) => drawLeave(c, p, t, L),
    lights: (_u, t) => leaveLights(t),
    amb: (_u, t) => move(t, LVA, LVB, 0.32, 0.22),
    cam: (_u, t) => ({ z: move(t, LVA, LVB, 1.05, 1.09), cx: move(t, LVA, LVB, 545, 560), cy: move(t, LVA, LVB, 950, 930), rot: 0 }),
  },
  {
    name: "night", a: NIA, b: NIB, dust: 0.3,
    draw: (c, p, _u, t, L) => drawNight(c, p, t, L),
    lights: (_u, t): Light[] => { const T = niTorch(t); return [
      { k: "spot", x: 820, y: 380, r: 700, i: 0.3, col: MOON },
      { k: "spot", x: NI_TREE.x, y: 700, r: 500, i: 0.16, col: MOON },
      { k: "spot", x: 120, y: 1900, r: 520, i: 0.2, col: WARM },   // kitchen light spilling from the house behind us
      { k: "cone", ox: 760, oy: 2080, tx: T[0], ty: T[1], w: 140, r: 210, i: 0.9 * flick(t), col: TORCH, beam: 0.85 },
    ]; },
    amb: () => 0.14,
    cam: (_u, t) => ({ z: move(t, NIA, NIB, 1.05, 1.14) + 0.014 * heartPulse(t), cx: move(t, NIA, NIB, 548, 552), cy: move(t, NIA, NIB, 960, 930), rot: 0 }),
  },
  {
    name: "end", a: SHOT_RANGE("end")[0], b: SHOT_RANGE("end")[1],
    draw: (c) => { c.fillStyle = "#000"; c.fillRect(-PAD, -PAD, W + 2 * PAD, H + 2 * PAD); },
    lights: () => [], amb: () => 0, cam: () => ({ z: 1.04, cx: 540, cy: 960, rot: 0 }),
  },
];
void N_KAL;
