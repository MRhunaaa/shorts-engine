// Horror7 "Beli Telur Waktu Maghrib" shots B: azan, empty, nights, found, regret, maghrib, end (true story, documentary; calm, smooth, synced).
// Two passes (dark navy / lit woodcut paper) x light map. Static scenery is painted ONCE per pass (and per resolution) into module-level
// offscreen canvases; only living details are drawn per frame. Deterministic: hash() seeds only. Times only via CUE / SHOT_RANGE /
// walkPhase / breathPhase / heartPulse / cricketsOn / mist. People + props come from ./cast (RIG v4; sizes via sizeFor).
// The hidden part of the story is shown only as ABSENCE (an empty motorbike, swaying bamboo). Never a creature.
import { C2, Pal } from "../horror1/paint";
import { Shot, Light, RGB, SHOT_RANGE, CUE, W, H, MOON, TORCH, WARM, DUSK, DAWN, NOON, move, settle, walkPhase, breathPhase, heartPulse, cricketsOn, breeze, flick, mist } from "./types";
import { lit, fogBand, hash, clamp, lerp } from "./kit";
import { mak, adik, kakak, orang, ustaz, polis, kapcai, buluh, sizeFor, walkDistance, strideLength, handAnchor, SidePose, Joints } from "./cast";
import { sideJoints, Look } from "../shared/rig4";

const TAU = Math.PI * 2;
type P2 = [number, number];
type LayerFn = (d: number) => void;
const K = (p: Pal, l: string, d: string) => (lit(p) ? l : d);
const ink = (p: Pal) => (lit(p) ? p.ink : "#04070d");
const hs = (i: number, s = 0) => hash(i * 12.9898 + s * 78.233);
const lerp2 = (a: P2, b: P2, f: number): P2 => [lerp(a[0], b[0], f), lerp(a[1], b[1], f)];
const PAD = 160;
const ADULT = sizeFor("adult", "wide"), TEEN = sizeFor("teen", "wide"), MED = sizeFor("adult", "medium");
const COOL: RGB = [215, 228, 255], EMBER: RGB = [255, 90, 60];
const LK_MAN: Look = { age: "adult", hairStyle: "kopiah" }, LK_FEM: Look = { age: "adult", hairStyle: "tudung", fem: true };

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
function fogSheet(c: C2, p: Pal, y0: number, y1: number, a: number, litCol = "214,206,188", darkCol = "64,80,108", x0 = -PAD - 400, x1 = W + PAD + 400) {
  const col = lit(p) ? litCol : darkCol;
  const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, `rgba(${col},0)`); g.addColorStop(0.5, `rgba(${col},${clamp(a)})`); g.addColorStop(1, `rgba(${col},0)`);
  c.fillStyle = g; c.fillRect(x0, y0, x1 - x0, y1 - y0);
}
const DF = (p: Pal, k: number) => lit(p) ? ["#1c140e", "#3a3024", "#5e5242", "#857a66", "#aaa08a"][k] : ["#03050a", "#060a13", "#0a101d", "#0e1628", "#131d33"][k];
const JC = new Map<string, { t: number; J: Joints }>();
const jget = (id: string, t: number) => { const e = JC.get(id); return e && Math.abs(e.t - t) < 0.02 ? e.J : null; };
const shadowAt = (c: C2, p: Pal, x: number, y: number, w: number, h = w * 0.14) => { c.fillStyle = K(p, "rgba(40,24,12,0.32)", "rgba(0,0,0,0.45)"); c.beginPath(); c.ellipse(x, y + 1, w, h, 0, 0, TAU); c.fill(); };

// ================================================================= nature + kampung kit
function tuft(c: C2, x: number, y: number, h: number, n: number, sway: number, col: string, seed = 0, lw = 2) {
  c.strokeStyle = col; c.lineCap = "round";
  for (let i = 0; i < n; i++) {
    const hh = h * (0.55 + 0.45 * hs(i, seed)), sp = (hs(i, seed + 1) - 0.5) * 1.1, bx = x + (i - n / 2) * 1.8;
    c.lineWidth = lw * (0.7 + 0.5 * hs(i, seed + 2)); c.beginPath(); c.moveTo(bx, y);
    c.quadraticCurveTo(bx + sp * hh * 0.3, y - hh * 0.6, bx + sp * hh * 0.7 + sway * hh, y - hh); c.stroke();
  }
}
/** reeds with seed heads (water edge) */
function reed(c: C2, x: number, y: number, h: number, sway: number, col: string, seed: number) {
  tuft(c, x, y, h, 6, sway, col, seed, 1.6);
  c.fillStyle = col; for (let k = 0; k < 2; k++) { const hh = h * (1.05 + 0.15 * hs(k, seed + 4)), bx = x + (k - 0.5) * 4 + sway * hh; c.beginPath(); c.ellipse(bx, y - hh, 2.4, 9, 0.1 + sway, 0, TAU); c.fill(); c.strokeStyle = col; c.lineWidth = 1.2; c.beginPath(); c.moveTo(x + (k - 0.5) * 4, y); c.quadraticCurveTo(x, y - hh * 0.5, bx, y - hh + 8); c.stroke(); }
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
/** nipah palm clump at the water edge (stemless fronds) */
function nipah(c: C2, x: number, y: number, s: number, seed: number, col: string, sway = 0) {
  for (let k = 0; k < 7; k++) { const a = -Math.PI / 2 + (k / 6 - 0.5) * 2.2 + 0.04 * sway * Math.sin(seed + k); frond(c, x, y, s * (0.75 + 0.3 * hs(k, seed)), a, 0.35, seed * 5 + k, col, { lf: 0.16, lw: Math.max(1, s * 0.016) }); }
}
function bush(g: C2, p: Pal, x: number, y: number, w: number, h: number, seed: number, col: string, hi = 0.5) {
  g.fillStyle = col; g.beginPath(); g.ellipse(x, y, w * 0.48, h * 0.7, 0, Math.PI, 0); g.fill();
  const n = Math.min(420, Math.round((w * h) / 260));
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
/** fallen bamboo leaves: narrow lance shapes, pale when dry */
function bambooLitter(g: C2, p: Pal, x0: number, x1: number, y0: number, y1: number, n: number, s0: number, s1: number, seed: number) {
  for (let i = 0; i < n; i++) {
    const q = hs(i, seed + 1), x = x0 + hs(i, seed) * (x1 - x0), y = y0 + q * (y1 - y0), s = lerp(s0, s1, q), a = (hs(i, seed + 2) - 0.5) * 1.2;
    g.save(); g.translate(x, y); g.rotate(a); g.scale(1, 0.5);
    g.fillStyle = K(p, ["#b49e72", "#9a8458", "#c8b48a", "#7e6a46"][Math.floor(hs(i, seed + 3) * 4)], hs(i, seed + 3) > 0.5 ? "#0e1526" : "#0a101d");
    g.beginPath(); g.moveTo(-11 * s, 0); g.quadraticCurveTo(0, -2.6 * s, 11 * s, 0); g.quadraticCurveTo(0, 2.6 * s, -11 * s, 0); g.fill();
    if (lit(p) && s > 1.1) { g.strokeStyle = "rgba(60,40,20,0.45)"; g.lineWidth = 0.8; g.beginPath(); g.moveTo(-10 * s, 0); g.lineTo(10 * s, 0); g.stroke(); }
    g.restore();
  }
}
function mushrooms(g: C2, p: Pal, x: number, y: number, s: number, seed: number) {
  for (let k = 0; k < 4; k++) {
    const mx = x + (k - 1.5) * 9 * s + hs(k, seed) * 4 * s, hh = (6 + 7 * hs(k, seed + 1)) * s;
    g.fillStyle = K(p, "#e8e0cc", "#2c3854"); g.fillRect(mx - 1.2 * s, y - hh, 2.4 * s, hh); g.beginPath(); g.ellipse(mx, y - hh, 5.5 * s, 3 * s, 0, Math.PI, 0); g.fill();
    if (lit(p)) { g.strokeStyle = "rgba(30,20,10,0.6)"; g.lineWidth = 1; g.beginPath(); g.ellipse(mx, y - hh, 5.5 * s, 3 * s, 0, Math.PI, 0); g.stroke(); }
  }
}
function rock(g: C2, p: Pal, x: number, y: number, s: number, seed: number) {
  g.fillStyle = K(p, "#8e8676", "#111827"); g.beginPath(); g.moveTo(x - s, y);
  for (let k = 0; k <= 6; k++) { const a = Math.PI + (k / 6) * Math.PI; g.lineTo(x + Math.cos(a) * s * (0.85 + 0.3 * hs(k, seed)), y + Math.sin(a) * s * 0.6 * (0.8 + 0.4 * hs(k, seed + 1))); }
  g.closePath(); g.fill(); g.strokeStyle = ink(p); g.lineWidth = 1.2; g.stroke();
  if (lit(p)) { g.strokeStyle = "rgba(250,244,226,0.5)"; g.beginPath(); g.moveTo(x - s * 0.6, y - s * 0.35); g.lineTo(x, y - s * 0.55); g.stroke(); }
}
/** bamboo shoots (rebung) */
function rebung(g: C2, p: Pal, x: number, y: number, s: number, seed: number) {
  for (let k = 0; k < 3; k++) {
    const bx = x + (k - 1) * 16 * s, hh = (26 + 22 * hs(k, seed)) * s, w = (7 + 3 * hs(k, seed + 1)) * s;
    g.fillStyle = K(p, "#7a6a44", "#0c1322"); g.beginPath(); g.moveTo(bx - w, y); g.quadraticCurveTo(bx - w * 0.8, y - hh * 0.6, bx + w * 0.15, y - hh); g.quadraticCurveTo(bx + w * 0.7, y - hh * 0.5, bx + w, y); g.closePath(); g.fill();
    if (lit(p)) { g.strokeStyle = "rgba(40,26,12,0.6)"; g.lineWidth = 1; for (let j = 1; j < 4; j++) { const yy = y - hh * j * 0.24; g.beginPath(); g.moveTo(bx - w * (1 - j * 0.2), yy + 3); g.lineTo(bx + w * 0.5, yy - 4); g.stroke(); } }
  }
}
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
/** kampung stilt house, front facade. (x,y) = ground at the left stilt, s = px per metre. */
function rumahWins(x: number, y: number, s: number): [number, number, number, number][] {
  const wy = y - 1.5 * s - 2.0 * s; return [[x + 1.0 * s, wy, 1.0 * s, 1.1 * s], [x + 5.8 * s, wy, 1.0 * s, 1.1 * s], [x + 9.3 * s, wy + 0.1 * s, 0.8 * s, 0.9 * s]];
}
function rumah(g: C2, p: Pal, x: number, y: number, s: number, seed: number, o: { kitchen?: boolean } = {}) {
  const wall = K(p, "#c8b894", "#121a2c"), wall2 = K(p, "#a8946c", "#0e1526"), roof = K(p, "#8a8274", "#141c2e"), dk = K(p, "#2a2016", "#04070d");
  const fl = y - 1.5 * s, top = fl - 2.7 * s, wd = 8 * s;
  g.fillStyle = dk; for (let k = 0; k <= 4; k++) g.fillRect(x + k * 2 * s - 0.1 * s, fl, 0.2 * s, 1.5 * s);
  g.fillStyle = wall; g.fillRect(x, top, wd, 2.7 * s);
  if (lit(p)) { g.strokeStyle = "rgba(40,28,14,0.5)"; g.lineWidth = Math.max(0.8, s * 0.03); for (let yy = top + 0.22 * s; yy < fl; yy += 0.22 * s) { g.beginPath(); g.moveTo(x, yy); g.lineTo(x + wd, yy); g.stroke(); } }
  g.fillStyle = wall2; g.fillRect(x, fl - 0.25 * s, wd, 0.25 * s);
  for (const [wx, wy, ww, wh] of rumahWins(x, y, s).slice(0, 2)) { g.fillStyle = dk; g.fillRect(wx - 0.08 * s, wy - 0.08 * s, ww + 0.16 * s, wh + 0.16 * s); }
  g.fillStyle = K(p, "#6a5034", "#080c16"); g.fillRect(x + 3.4 * s, top + 0.5 * s, 1.0 * s, 2.0 * s);
  for (let k = 0; k < 5; k++) { g.fillStyle = K(p, k % 2 ? "#d8cfb8" : "#c4b89a", "#161e32"); g.fillRect(x + 3.2 * s - k * 0.1 * s, fl + k * 0.3 * s, 1.4 * s + k * 0.2 * s, 0.3 * s); }
  g.fillStyle = roof; g.beginPath(); g.moveTo(x - 0.6 * s, top + 0.1 * s); g.lineTo(x + wd * 0.5, top - 2.3 * s); g.lineTo(x + wd + 0.6 * s, top + 0.1 * s); g.closePath(); g.fill();
  g.strokeStyle = ink(p); g.lineWidth = Math.max(1, s * 0.06); g.stroke();
  if (lit(p)) {
    g.strokeStyle = "rgba(30,24,18,0.45)"; g.lineWidth = 1; for (let k = 1; k < 26; k++) { const xx = x - 0.6 * s + (k / 26) * (wd + 1.2 * s), yt = top - 2.3 * s + Math.abs(xx - (x + wd * 0.5)) / (wd * 0.5 + 0.6 * s) * 2.4 * s; g.beginPath(); g.moveTo(xx, yt); g.lineTo(xx, top + 0.1 * s); g.stroke(); }
    g.strokeStyle = "rgba(130,64,30,0.4)"; g.lineWidth = Math.max(1.5, s * 0.08); for (let k = 0; k < 9; k++) { const xx = x + hs(k, seed) * wd, yt = top - 2.3 * s + Math.abs(xx - (x + wd * 0.5)) / (wd * 0.5) * 2.3 * s; g.beginPath(); g.moveTo(xx, yt + 0.1 * s); g.lineTo(xx + 0.05 * s, top); g.stroke(); }
  }
  g.fillStyle = dk; g.beginPath(); g.moveTo(x + wd * 0.5, top - 1.6 * s); g.lineTo(x + wd * 0.5 - 0.6 * s, top - 0.9 * s); g.lineTo(x + wd * 0.5 + 0.6 * s, top - 0.9 * s); g.closePath(); g.fill();
  g.strokeStyle = dk; g.lineWidth = Math.max(1, s * 0.05); g.beginPath(); g.moveTo(x + wd * 0.7, top - 1.2 * s); g.lineTo(x + wd * 0.7, top - 3.6 * s); for (let k = 0; k < 4; k++) { g.moveTo(x + wd * 0.7 - (0.6 - k * 0.1) * s, top - (3.6 - k * 0.3) * s); g.lineTo(x + wd * 0.7 + (0.6 - k * 0.1) * s, top - (3.6 - k * 0.3) * s); } g.stroke();
  if (o.kitchen !== false) {
    g.fillStyle = wall2; g.fillRect(x + wd, fl - 2.2 * s, 2.4 * s, 2.2 * s);
    g.fillStyle = roof; g.beginPath(); g.moveTo(x + wd - 0.1 * s, fl - 2.5 * s); g.lineTo(x + wd + 2.8 * s, fl - 1.9 * s); g.lineTo(x + wd + 2.8 * s, fl - 1.7 * s); g.lineTo(x + wd - 0.1 * s, fl - 2.2 * s); g.closePath(); g.fill();
    g.fillStyle = dk; g.fillRect(x + 9.3 * s - 0.08 * s, fl - 1.9 * s, 0.96 * s, 1.06 * s); g.fillRect(x + wd + 2.2 * s, fl, 0.15 * s, 1.5 * s);
    g.fillStyle = K(p, "#5a6a7a", "#0c1424"); g.fillRect(x + wd + 1.2 * s, fl - 3.4 * s, 0.9 * s, 0.9 * s);
  }
}
function powerPole(g: C2, p: Pal, x: number, y: number, h: number) {
  g.fillStyle = K(p, "#3a3834", "#05070d"); g.fillRect(x - h * 0.012, y - h, h * 0.024, h); g.fillRect(x - h * 0.08, y - h * 0.94, h * 0.16, h * 0.015);
  for (const dx of [-0.07, 0, 0.07]) { g.fillStyle = K(p, "#d8d0c0", "#1a2236"); g.fillRect(x + dx * h - 2, y - h * 0.955, 4, 5); }
}
/** sagging wire between two points */
function wire(g: C2, a: P2, b: P2, sag: number) { g.beginPath(); g.moveTo(a[0], a[1]); g.quadraticCurveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + sag, b[0], b[1]); g.stroke(); }
/** point on a sagging wire */
const wireAt = (a: P2, b: P2, sag: number, f: number): P2 => { const m: P2 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + sag], q = 1 - f; return [q * q * a[0] + 2 * q * f * m[0] + f * f * b[0], q * q * a[1] + 2 * q * f * m[1] + f * f * b[1]]; };
function canopyBand(g: C2, y: number, h: number, seed: number, col: string, x0 = -PAD, x1 = W + PAD) {
  g.fillStyle = col; g.beginPath(); g.moveTo(x0, y + 4);
  for (let x = x0; x <= x1; x += 18) { const n = hs(Math.floor(x / 18), seed), m = hs(Math.floor(x / 90), seed + 3); g.lineTo(x, y - h * (0.35 + 0.4 * m + 0.25 * n)); }
  g.lineTo(x1, y + 4); g.closePath(); g.fill();
}
function stars(g: C2, p: Pal, n: number, y1: number, seed: number) {
  for (let i = 0; i < n; i++) { const s = hs(i, seed + 2) > 0.9 ? 2.4 : 1.4; g.fillStyle = K(p, "rgba(255,252,240,0.55)", "rgba(200,212,240,0.8)"); g.fillRect(hs(i, seed) * (W + 2 * PAD) - PAD, hs(i, seed + 1) * (y1 + PAD) - PAD, s, s); }
}
/** crescent moon with halo; `bg` = sky colour used to carve the crescent */
function crescent(g: C2, p: Pal, x: number, y: number, r: number, bg: string, halo = 1) {
  const mg = g.createRadialGradient(x, y, r * 0.4, x, y, r * 10); mg.addColorStop(0, K(p, `rgba(255,252,236,${0.7 * halo})`, `rgba(180,195,230,${0.35 * halo})`)); mg.addColorStop(1, "rgba(255,250,230,0)");
  g.fillStyle = mg; g.fillRect(x - r * 10, y - r * 10, r * 20, r * 20);
  g.fillStyle = K(p, "#fbf8ee", "#c8d4f0"); g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
  g.fillStyle = bg; g.beginPath(); g.arc(x + r * 0.42, y - r * 0.18, r * 0.92, 0, TAU); g.fill();
}
function cloudStreaks(g: C2, p: Pal, n: number, y0: number, dy: number, seed: number, litCol: string, darkCol: string) {
  g.strokeStyle = K(p, litCol, darkCol); for (let k = 0; k < n; k++) { const yy = y0 + k * dy + hs(k, seed) * 20, x0 = hs(k, seed + 1) * W - 250; g.lineWidth = 3 + 7 * hs(k, seed + 2); g.beginPath(); g.moveTo(x0, yy); g.quadraticCurveTo(x0 + 220, yy - 6, x0 + 260 + hs(k, seed + 3) * 380, yy + 4); g.stroke(); }
}
/** a thick bamboo culm (close range): quadratic spine, tapered, nodes with rings + sheaths, carved highlight in the lit pass */
function culm(c: C2, p: Pal, x0: number, y0: number, len: number, ang: number, bend: number, w: number, seed: number, col?: string) {
  const ex = x0 + Math.sin(ang + bend) * len, ey = y0 - Math.cos(ang + bend) * len, cx = x0 + Math.sin(ang) * len * 0.5, cy = y0 - Math.cos(ang) * len * 0.5;
  const P = (s: number): P2 => { const q = 1 - s; return [q * q * x0 + 2 * q * s * cx + s * s * ex, q * q * y0 + 2 * q * s * cy + s * s * ey]; };
  const T = (s: number): P2 => { const dx = 2 * (1 - s) * (cx - x0) + 2 * s * (ex - cx), dy = 2 * (1 - s) * (cy - y0) + 2 * s * (ey - cy), l = Math.hypot(dx, dy) || 1; return [dx / l, dy / l]; };
  const N = 24, Lp: P2[] = [], Rp: P2[] = [];
  for (let i = 0; i <= N; i++) { const s = i / N, q = P(s), tg = T(s), ww = w * (1 - 0.45 * s) * 0.5; Lp.push([q[0] - tg[1] * ww * -1, q[1] + tg[0] * ww * -1]); Rp.push([q[0] + tg[1] * ww * -1, q[1] - tg[0] * ww * -1]); }
  c.fillStyle = col ?? K(p, "#5a5a3c", "#060a14"); c.beginPath(); c.moveTo(Lp[0][0], Lp[0][1]); for (const q of Lp) c.lineTo(q[0], q[1]); for (let i = Rp.length - 1; i >= 0; i--) c.lineTo(Rp[i][0], Rp[i][1]); c.closePath(); c.fill();
  if (lit(p)) { c.strokeStyle = "rgba(236,228,196,0.5)"; c.lineWidth = Math.max(1, w * 0.08); c.beginPath(); for (let i = 1; i < N; i++) { const q = lerp2(Lp[i], Rp[i], 0.25); i === 1 ? c.moveTo(q[0], q[1]) : c.lineTo(q[0], q[1]); } c.stroke(); }
  // nodes
  const nn = Math.round(len / (w * 3.2));
  for (let k = 1; k < nn; k++) {
    const s = k / nn + (hs(k, seed) - 0.5) * 0.02, q = P(s), tg = T(s), ww = w * (1 - 0.45 * s) * 0.58;
    c.strokeStyle = ink(p); c.lineWidth = Math.max(1.2, w * 0.09); c.beginPath(); c.moveTo(q[0] + tg[1] * ww, q[1] - tg[0] * ww); c.lineTo(q[0] - tg[1] * ww, q[1] + tg[0] * ww); c.stroke();
    if (lit(p)) { c.strokeStyle = "rgba(240,232,206,0.45)"; c.lineWidth = 1; c.beginPath(); c.moveTo(q[0] + tg[1] * ww * 0.9 - tg[0] * 3, q[1] - tg[0] * ww * 0.9 - tg[1] * 3); c.lineTo(q[0] - tg[1] * ww * 0.9 - tg[0] * 3, q[1] + tg[0] * ww * 0.9 - tg[1] * 3); c.stroke(); }
    if (s < 0.35 && hs(k, seed + 3) > 0.45) { // papery sheath hanging from a low node
      c.fillStyle = K(p, "#9a8458", "#0c1322"); c.beginPath(); c.moveTo(q[0] + tg[1] * ww, q[1] - tg[0] * ww); c.lineTo(q[0] + tg[1] * ww * 1.6 - tg[0] * w * 1.1, q[1] - tg[0] * ww * 1.6 - tg[1] * w * 1.1 + w * 0.6); c.lineTo(q[0] + tg[1] * ww * 0.6 - tg[0] * w * 0.4, q[1] - tg[0] * ww * 0.6 - tg[1] * w * 0.4); c.closePath(); c.fill();
    }
  }
  return { P, T };
}
/** spray of narrow bamboo leaves hanging from a twig */
function bLeaves(c: C2, p: Pal, x: number, y: number, s: number, ang: number, sway: number, seed: number, col?: string) {
  c.fillStyle = col ?? K(p, "#4a5430", "#050912"); c.strokeStyle = c.fillStyle; c.lineWidth = Math.max(0.8, 1.2 * s);
  const tx = x + Math.cos(ang) * 30 * s, ty = y + Math.sin(ang) * 30 * s;
  c.beginPath(); c.moveTo(x, y); c.lineTo(tx, ty); c.stroke();
  for (let k = 0; k < 7; k++) {
    const f = 0.25 + k * 0.11, bx = lerp(x, tx, f), by = lerp(y, ty, f), a = ang + (k % 2 ? 0.9 : -0.6) + 0.5 + sway * (0.12 + 0.05 * Math.sin(seed + k)) + (hs(k, seed) - 0.5) * 0.5, L = (26 + 14 * hs(k, seed + 1)) * s;
    const ex = bx + Math.cos(a) * L, ey = by + Math.sin(a) * L, nx = -Math.sin(a) * 3.2 * s, ny = Math.cos(a) * 3.2 * s;
    c.beginPath(); c.moveTo(bx, by); c.quadraticCurveTo((bx + ex) / 2 + nx, (by + ey) / 2 + ny, ex, ey); c.quadraticCurveTo((bx + ex) / 2 - nx, (by + ey) / 2 - ny, bx, by); c.fill();
  }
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
  const f = Math.sin(t * 7 + seed); c.fillStyle = K(p, "#1a140e", "#03050a");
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
  c.fillStyle = K(p, "#c8b078", "#3a4a6a"); for (const sd of [-1, 1]) { c.beginPath(); c.arc(hx + sd * 4.5 * s + look * 1.5 * s, y - 23 * s, 1.8 * s, 0, TAU); c.fill(); }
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
function butterfly(c: C2, p: Pal, x: number, y: number, s: number, t: number, seed: number) {
  const f = 0.3 + 0.7 * Math.abs(Math.sin(t * 6 + seed)); c.fillStyle = K(p, ["#c8a040", "#e8e0c8", "#a85a30"][seed % 3], "#1a2236");
  for (const sd of [-1, 1]) { c.beginPath(); c.ellipse(x + sd * 6 * s * f, y - 3 * s, 7 * s * f, 6 * s, sd * 0.4, 0, TAU); c.fill(); c.beginPath(); c.ellipse(x + sd * 4 * s * f, y + 4 * s, 4 * s * f, 4 * s, sd * 0.3, 0, TAU); c.fill(); }
  c.fillStyle = ink(p); c.fillRect(x - 0.8 * s, y - 6 * s, 1.6 * s, 12 * s);
}
function ants(c: C2, p: Pal, x0: number, y0: number, x1: number, y1: number, n: number, t: number, sp: number) {
  c.fillStyle = ink(p); for (let k = 0; k < n; k++) { const f = (k / n + t * sp) % 1, x = lerp(x0, x1, f) + 3 * Math.sin(f * 40), y = lerp(y0, y1, f); c.fillRect(x - 1.2, y - 1.5, 2.4, 3); }
}
function gnats(c: C2, p: Pal, x: number, y: number, r: number, n: number, t: number, seed: number) {
  c.fillStyle = K(p, "rgba(30,20,10,0.8)", "rgba(120,140,180,0.5)"); for (let k = 0; k < n; k++) { const a = t * (0.9 + hs(k, seed)) + k * 2.3; c.fillRect(x + Math.cos(a * 1.3) * r * hs(k, seed + 1), y + Math.sin(a) * r * 0.6 * hs(k, seed + 2), 1.6, 1.6); }
}
function snail(c: C2, p: Pal, x: number, y: number, s: number) {
  c.fillStyle = K(p, "#8a7a5a", "#121a2c"); c.beginPath(); c.arc(x, y, 6 * s, 0, TAU); c.fill(); c.strokeStyle = ink(p); c.lineWidth = 1; c.beginPath(); c.arc(x, y, 3.5 * s, 0, 5); c.stroke();
  c.fillStyle = K(p, "#6a5e48", "#0c1322"); c.beginPath(); c.ellipse(x + 2 * s, y + 5 * s, 9 * s, 2.2 * s, 0, 0, TAU); c.fill();
}
function cicak(c: C2, p: Pal, x: number, y: number, s: number, ang: number, t: number) {
  c.save(); c.translate(x, y); c.rotate(ang); c.fillStyle = K(p, "#7a6a52", "#141c2e");
  c.beginPath(); c.ellipse(0, 0, 3 * s, 9 * s, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(0, -11 * s, 2.6 * s, 3.6 * s, 0, 0, TAU); c.fill();
  c.strokeStyle = c.fillStyle; c.lineWidth = 1.6 * s; c.beginPath(); c.moveTo(0, 8 * s); c.quadraticCurveTo(3 * s * Math.sin(t * 0.8), 16 * s, -2 * s, 22 * s);
  for (const [a, b] of [[-1, -5], [1, -5], [-1, 5], [1, 5]]) { c.moveTo(0, b * s); c.lineTo(a * 6 * s, b * s + (b < 0 ? -3 : 3) * s); } c.stroke(); c.restore();
}
/** water band with a soft gradient */
function water(g: C2, p: Pal, x0: number, x1: number, y0: number, y1: number, lt: [string, string], dk: [string, string]) {
  const wg = g.createLinearGradient(0, y0, 0, y1); wg.addColorStop(0, K(p, lt[0], dk[0])); wg.addColorStop(1, K(p, lt[1], dk[1])); g.fillStyle = wg; g.fillRect(x0, y0, x1 - x0, y1 - y0);
  g.strokeStyle = K(p, "rgba(255,250,236,0.25)", "rgba(110,130,170,0.25)"); g.lineWidth = 1;
  for (let k = 0; k < 60; k++) { const y = y0 + 6 + hs(k, 7) * (y1 - y0 - 10), x = x0 + hs(k, 8) * (x1 - x0), w = 20 + 60 * hs(k, 9) * (y - y0) / (y1 - y0); g.beginPath(); g.moveTo(x, y); g.lineTo(x + w, y); g.stroke(); }
}
/** shimmering moon / sky path on water (live) */
function shimmer(c: C2, p: Pal, x: number, y0: number, n: number, dy: number, w0: number, t: number, al: number, rgbL = "255,250,236", rgbD = "170,190,230") {
  for (let k = 0; k < n; k++) { const y = y0 + k * dy, w = w0 * (0.5 + 0.9 * hs(k, 3)) + 8 * Math.sin(t * 0.9 + k); c.fillStyle = K(p, `rgba(${rgbL},${al * (1 - k / n)})`, `rgba(${rgbD},${0.7 * al * (1 - k / n)})`); c.fillRect(x + 14 * Math.sin(t * 0.7 + k * 1.3) - w / 2, y, w, 1.8); }
}
function hyacinth(c: C2, p: Pal, x: number, y: number, s: number, seed: number) {
  c.fillStyle = K(p, "#4e5a30", "#08101c"); for (let k = 0; k < 7; k++) { const a = hs(k, seed) * TAU; c.beginPath(); c.ellipse(x + Math.cos(a) * 9 * s, y - 4 * s - hs(k, seed + 1) * 6 * s, 7 * s, 5 * s, a, 0, TAU); c.fill(); }
  c.fillStyle = K(p, "#b8a8d0", "#1a2238"); c.beginPath(); c.arc(x + 2 * s, y - 13 * s, 2.5 * s, 0, TAU); c.fill();
}
function fishRing(c: C2, p: Pal, x: number, y: number, t: number, per: number, seed: number, s = 1) {
  const q = ((t + seed * 1.7) % per) / per; if (q > 0.6) return; const f = q / 0.6;
  c.strokeStyle = K(p, `rgba(250,246,232,${0.55 * (1 - f)})`, `rgba(140,160,200,${0.4 * (1 - f)})`); c.lineWidth = 1.2; c.beginPath(); c.ellipse(x, y, (6 + f * 60) * s, (1.5 + f * 9) * s, 0, 0, TAU); c.stroke();
}
/** open-face helmet resting on a surface: (x,y) = bottom centre, r = shell radius, dir = peak side */
function helmet(c: C2, p: Pal, x: number, y: number, r: number, dir: number, t: number) {
  c.save(); c.translate(x, y); c.scale(dir, 1);
  c.fillStyle = K(p, "#d8d0bc", "#1c2640"); c.beginPath(); c.moveTo(-r, 0); c.bezierCurveTo(-r, -r * 1.25, r, -r * 1.25, r * 1.02, -r * 0.05); c.lineTo(r * 0.95, 0); c.closePath(); c.fill();
  c.strokeStyle = ink(p); c.lineWidth = Math.max(1.5, r * 0.05); c.stroke();
  c.fillStyle = K(p, "#2a2420", "#04070d"); c.beginPath(); c.moveTo(r * 0.55, -r * 0.62); c.quadraticCurveTo(r * 1.25, -r * 0.62, r * 1.32, -r * 0.44); c.lineTo(r * 0.7, -r * 0.48); c.closePath(); c.fill(); // peak
  c.fillStyle = K(p, "#7a2a22", "#100a14"); c.beginPath(); c.moveTo(-r * 0.95, -r * 0.18); c.bezierCurveTo(-r * 0.7, -r * 0.42, r * 0.3, -r * 0.4, r * 0.98, -r * 0.2); c.lineTo(r, -r * 0.1); c.bezierCurveTo(r * 0.3, -r * 0.28, -r * 0.7, -r * 0.3, -r * 0.98, -r * 0.06); c.closePath(); c.fill(); // stripe
  c.fillStyle = K(p, "#2a2420", "#04070d"); c.fillRect(-r * 1.0, -r * 0.08, r * 1.96, r * 0.1); // rim
  if (lit(p)) { c.strokeStyle = "rgba(255,252,240,0.7)"; c.lineWidth = Math.max(1.5, r * 0.06); c.beginPath(); c.arc(-r * 0.1, -r * 0.25, r * 0.72, -2.6, -1.6); c.stroke(); for (let k = 0; k < 3; k++) { c.strokeStyle = "rgba(40,30,20,0.6)"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-r * 0.2 + k * r * 0.18, -r * 0.92); c.lineTo(-r * 0.12 + k * r * 0.18, -r * 0.75); c.stroke(); } }
  // chin strap hanging down over the seat edge, swinging a little
  const sw = 0.12 * Math.sin(t * 0.9); c.strokeStyle = K(p, "#2a2420", "#04070d"); c.lineWidth = Math.max(1.5, r * 0.05);
  c.beginPath(); c.moveTo(-r * 0.6, -r * 0.05); c.quadraticCurveTo(-r * 0.75 + sw * r, r * 0.4, -r * 0.55 + sw * r * 1.5, r * 0.62); c.stroke(); c.fillStyle = K(p, "#8a8478", "#1a2236"); c.fillRect(-r * 0.62 + sw * r * 1.5, r * 0.6, r * 0.14, r * 0.1);
  c.restore();
}
/** key in the ignition with a ring, a second key and a plastic tag, swinging slowly */
function ignitionKey(c: C2, p: Pal, x: number, y: number, s: number, t: number, bz: number) {
  c.fillStyle = K(p, "#3a3630", "#04070d"); c.beginPath(); c.arc(x, y, 5 * s, 0, TAU); c.fill();
  c.fillStyle = K(p, "#c8c0a8", "#26304a"); c.fillRect(x - 1.5 * s, y - 10 * s, 3 * s, 10 * s); c.beginPath(); c.arc(x, y - 12 * s, 3.5 * s, 0, TAU); c.fill();
  const a = 0.28 * Math.sin(t * 1.1) * (0.6 + 0.4 * bz) + 0.06 * Math.sin(t * 2.3);
  c.save(); c.translate(x, y - 12 * s); c.rotate(a);
  c.strokeStyle = K(p, "#a8a090", "#2a344e"); c.lineWidth = 1.4 * s; c.beginPath(); c.arc(0, 8 * s, 6 * s, 0, TAU); c.stroke();
  c.fillStyle = K(p, "#c8c0a8", "#26304a"); c.fillRect(-1.2 * s, 14 * s, 2.4 * s, 12 * s); c.fillRect(-1.2 * s, 24 * s, 4 * s, 2 * s);
  c.rotate(-a * 0.4); c.fillStyle = K(p, "#b04030", "#140c16"); c.fillRect(2 * s, 13 * s, 8 * s, 13 * s); c.strokeStyle = ink(p); c.lineWidth = 1; c.strokeRect(2 * s, 13 * s, 8 * s, 13 * s);
  c.restore();
}
/** tasbih loop hanging from a hand anchor */
function tasbih(c: C2, p: Pal, x: number, y: number, s: number, t: number) {
  const r = 26 * s, sw = 0.12 * Math.sin(t * 0.8);
  c.fillStyle = K(p, "#5a3a22", "#0a0e1a");
  for (let k = 0; k < 33; k++) { const a = (k / 33) * TAU, bx = x + Math.sin(a) * r * 0.55 + sw * (1 - Math.cos(a)) * r * 0.5, by = y + (1 - Math.cos(a)) * r; c.beginPath(); c.arc(bx, by, 2.4 * s, 0, TAU); c.fill(); }
  c.fillRect(x + sw * 2 * r - 1.5 * s, y + 2 * r, 3 * s, 12 * s); c.beginPath(); c.moveTo(x + sw * 2 * r - 4 * s, y + 2 * r + 22 * s); c.lineTo(x + sw * 2 * r, y + 2 * r + 10 * s); c.lineTo(x + sw * 2 * r + 4 * s, y + 2 * r + 22 * s); c.fill();
}
/** stick (kayu / galah) between two points */
function stick(c: C2, p: Pal, a: P2, b: P2, w: number) {
  c.strokeStyle = K(p, "#5a4630", "#060a14"); c.lineCap = "round"; c.lineWidth = w; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke();
  if (lit(p)) { c.strokeStyle = "rgba(240,226,196,0.35)"; c.lineWidth = Math.max(1, w * 0.25); c.beginPath(); c.moveTo(a[0] - 1, a[1] - 1); c.lineTo(b[0] - 1, b[1] - 1); c.stroke(); }
}
/** torch pose: the front wrist on the line shoulder → aim, so the lens looks at the target */
function torchPose(x: number, y: number, h: number, d: 1 | -1, aim: P2, extra: SidePose = {}): SidePose {
  const sh: P2 = [x + d * 0.01 * h, y - 0.8 * h], dx = aim[0] - sh[0], dy = aim[1] - sh[1], L = Math.hypot(dx, dy) || 1;
  return { dir: d, torch: "F", torchOn: 1, gripF: "torch", reachF: [sh[0] + (dx / L) * 0.24 * h, sh[1] + (dy / L) * 0.24 * h + 0.03 * h], ...extra };
}
function coneFrom(J: Joints | null, fb: P2, aim: P2, w: number, i: number, col: RGB = TORCH, beam = 0.7): Light {
  const o = J?.lens ?? fb; return { k: "cone", ox: o[0], oy: o[1], tx: aim[0], ty: aim[1], w, r: w * 1.3, i, col, beam };
}

// =================================================================================================
// 1. AZAN (36.2-45.7): 1.30 am at the river. Searchers on the near bank with torches, the bamboo clump dark at the right, mist on the river.
//    [azan] the ustaz raises both hands to his ears and calls the azan (head up); the others hold their torches still.
//    [nampak] the father's torch swings to the base of the bamboo: the kapcai on its stand, key in the ignition, helmet on the seat.
//    [buluh] beam lifts to the bamboo; [sungai] back down to the water edge. Slow push toward the bike.
// =================================================================================================
const [AZA, AZB] = SHOT_RANGE("azan");
const A_AZ = CUE("azan"), A_NAM = CUE("nampak"), A_BUL = CUE("buluh"), A_SUN = CUE("sungai");
const AZ_HZ = 860, AZ_Y0 = 1150, azH = (y: number) => (ADULT * (y - AZ_HZ)) / (AZ_Y0 - AZ_HZ);
const AZ_BIKE = { x: 940, y: 1048 }, AZ_BL = 0.735 * azH(1048);
const AZ_BAM = { x: 930, y: 1014, h: 1650 };
const AZ_OY = 150; // the whole river set sits lower in frame (heads clear of the label zone)
const AZ_U = { x: 235, y: 1150, seed: 8 };
type Srch = { id: string; x: number; y: number; seed: number; ayah?: boolean };
const AZ_S: Srch[] = [{ id: "n2", x: 385, y: 1098, seed: 5 }, { id: "n1", x: 70, y: 1114, seed: 3 }, { id: "ay", x: 470, y: 1170, seed: 1, ayah: true }];
const AZ_BIKEPT: P2 = [AZ_BIKE.x - AZ_BL * 0.5, AZ_BIKE.y - AZ_BL * 0.42];
const azReveal = (t: number) => settle(t, A_NAM - 0.15, A_NAM + 0.95, 0, 1, 0.04);
function azAim(id: string, t: number): P2 {
  const s = t - AZA;
  if (id === "ay") {
    const r = azReveal(t), b = move(t, A_BUL, A_BUL + 1.4, 0, 1) * (1 - 0.7 * move(t, A_SUN, A_SUN + 1.2, 0, 1));
    const sweep: P2 = [400 + 190 * Math.sin(s * 0.42), 1030 + 10 * Math.sin(s * 0.7)];
    const tgt: P2 = [AZ_BIKEPT[0] + 60 * b + 6 * Math.sin(t * 0.5), AZ_BIKEPT[1] - 240 * b + 4 * Math.sin(t * 0.37) + 22 * move(t, A_SUN, A_SUN + 1.2, 0, 1)];
    return lerp2(sweep, tgt, r);
  }
  if (id === "n1") { const r = move(t, A_NAM + 0.5, A_NAM + 1.9, 0, 1); return lerp2([300 + 150 * Math.sin(s * 0.3 + 1), 978 + 8 * Math.sin(s * 0.5)], [AZ_BIKEPT[0] - 70, AZ_BIKEPT[1] + 46], r); }
  const r = move(t, A_NAM + 0.8, A_NAM + 2.3, 0, 1); return lerp2([770 + 80 * Math.sin(s * 0.26 + 2), 730 + 50 * Math.sin(s * 0.33)], [AZ_BIKEPT[0] + 50, AZ_BIKEPT[1] - 120], r);
}
function azUstaz(t: number): { pose: SidePose; act: "stand" | "azan" } {
  const U = AZ_U, h = ADULT, r = settle(t, A_AZ - 0.35, A_AZ + 0.8, 0, 1, 0.03), idle = { t, seed: U.seed, amount: 0.35 };
  const jaw = move(t, A_AZ, A_AZ + 0.6, 0, 1) * (0.32 + 0.12 * Math.sin((t - A_AZ) * 1.9) + 0.06 * Math.sin((t - A_AZ) * 4.3));
  if (r >= 0.985) return { act: "azan", pose: { dir: 1, head: -0.2, jaw, idle } };
  const ear = sideJoints(U.x, U.y, h, { dir: 1, gripF: "ear", gripB: "ear", head: -0.2, idle }, LK_MAN);
  const cF: P2 = [U.x + 0.085 * h, U.y - 0.58 * h], cB: P2 = [U.x + 0.07 * h, U.y - 0.6 * h];
  return { act: "stand", pose: { dir: 1, head: lerp(0.16, -0.2, r), jaw, reachF: lerp2(cF, ear.AF.ha, r), reachB: lerp2(cB, ear.AB.ha, r), gripF: r > 0.55 ? "open" : "fist", gripB: r > 0.55 ? "open" : "fist", idle } };
}
function azSky(g: C2, p: Pal) {
  const top = K(p, "#8c8a80", "#050914"), bot = K(p, "#b8b2a0", "#1a2644");
  const gr = g.createLinearGradient(0, -PAD, 0, 900); gr.addColorStop(0, top); gr.addColorStop(1, bot); g.fillStyle = gr; g.fillRect(-PAD, -PAD, W + 2 * PAD, 1100 + PAD);
  stars(g, p, 170, 760, 7);
  // milky haze band + thin clouds
  g.fillStyle = K(p, "rgba(255,250,235,0.08)", "rgba(120,140,190,0.07)"); g.beginPath(); g.ellipse(560, 300, 700, 90, -0.35, 0, TAU); g.fill();
  crescent(g, p, 880, 360, 22, K(p, "#949084", "#08101e"));
  cloudStreaks(g, p, 7, 470, 55, 13, "rgba(120,110,92,0.3)", "rgba(28,38,62,0.65)");
}
function azFar(g: C2, p: Pal) {
  canopyBand(g, 880, 170, 21, DF(p, 3)); canopyBand(g, 895, 90, 23, DF(p, 2));
  for (let k = 0; k < 7; k++) kelapa(g, -60 + k * 105 + 30 * hs(k, 3), 896, 190 + 60 * hs(k, 4), 40 + k, DF(p, 2), 0, 0.1);
  rumah(g, p, 120, 896, 7, 3); rumah(g, p, 420, 892, 5.5, 4, { kitchen: false });
  // surau on the far bank: small dome + crescent finial (lamp painted live)
  { const sx = 650, sy = 893; g.fillStyle = DF(p, 2); g.fillRect(sx, sy - 34, 70, 34); g.beginPath(); g.ellipse(sx + 35, sy - 34, 22, 20, 0, Math.PI, 0); g.fill(); g.fillRect(sx + 34, sy - 66, 2, 12); g.strokeStyle = DF(p, 2); g.lineWidth = 1.5; g.beginPath(); g.arc(sx + 35, sy - 70, 4, 0.6, 5.4); g.stroke(); g.fillRect(sx + 74, sy - 60, 8, 60); }
  g.strokeStyle = DF(p, 2); g.lineWidth = 1; for (let k = 0; k < 4; k++) powerPole(g, p, 60 + k * 300, 898, 70);
  for (let k = 0; k < 3; k++) wire(g, [60 + k * 300, 832], [360 + k * 300, 832], 9);
  for (let k = 0; k < 10; k++) nipah(g, -80 + k * 120 + 30 * hs(k, 5), 902, 60 + 20 * hs(k, 6), 70 + k, DF(p, 1));
}
function azRiver(g: C2, p: Pal) {
  water(g, p, -PAD, W + PAD, 898, 1040, ["#c9c2ae", "#a89c84"], ["#22304c", "#101828"]);
  // far mud edge + stakes + a tied sampan + nets on poles
  g.fillStyle = DF(p, 1); g.fillRect(-PAD, 896, W + 2 * PAD, 5);
  for (let k = 0; k < 9; k++) { const x = 30 + k * 115 + 20 * hs(k, 2), hh = 16 + 22 * hs(k, 3); g.fillStyle = DF(p, 1); g.fillRect(x, 910 - hh, 3, hh + 8); }
  { const x = 180, y = 922; g.fillStyle = DF(p, 0); g.beginPath(); g.moveTo(x - 60, y - 6); g.quadraticCurveTo(x, y + 6, x + 64, y - 8); g.lineTo(x + 58, y - 1); g.quadraticCurveTo(x, y + 12, x - 54, y); g.closePath(); g.fill(); g.strokeStyle = DF(p, 0); g.lineWidth = 1; g.beginPath(); g.moveTo(x - 58, y - 4); g.quadraticCurveTo(x - 90, y, x - 110, y - 12); g.stroke(); }
  { g.strokeStyle = DF(p, 1); g.lineWidth = 1; for (let k = 0; k < 14; k++) { g.beginPath(); g.moveTo(760 + k * 6, 884); g.lineTo(758 + k * 6, 906); g.stroke(); } g.beginPath(); g.moveTo(756, 884); g.lineTo(846, 884); g.stroke(); }
  // reflections of the far trees (vertical dark streaks)
  g.fillStyle = K(p, "rgba(40,36,28,0.22)", "rgba(4,7,14,0.45)"); for (let k = 0; k < 40; k++) { const x = hs(k, 5) * (W + 2 * PAD) - PAD; g.fillRect(x, 904, 6 + 20 * hs(k, 6), 20 + 40 * hs(k, 7)); }
}
function azBank(g: C2, p: Pal) {
  const gg = g.createLinearGradient(0, 1010, 0, 1460); gg.addColorStop(0, K(p, "#7e6a48", "#0b111e")); gg.addColorStop(1, K(p, "#5a4832", "#06090f")); g.fillStyle = gg;
  g.beginPath(); g.moveTo(-PAD, 1034); g.quadraticCurveTo(300, 1022, 640, 1030); g.quadraticCurveTo(900, 1010, W + PAD, 1018); g.lineTo(W + PAD, 1480); g.lineTo(-PAD, 1480); g.closePath(); g.fill();
  // wet mud lip at the water + crab holes
  g.strokeStyle = K(p, "rgba(230,224,206,0.5)", "rgba(60,76,106,0.6)"); g.lineWidth = 2; g.beginPath(); g.moveTo(-PAD, 1034); g.quadraticCurveTo(300, 1022, 640, 1030); g.quadraticCurveTo(900, 1010, W + PAD, 1018); g.stroke();
  g.fillStyle = ink(p); for (let k = 0; k < 14; k++) { g.beginPath(); g.ellipse(40 + k * 48 + 12 * hs(k, 1), 1042 + 10 * hs(k, 2), 3, 1.6, 0, 0, TAU); g.fill(); }
  litter(g, p, -PAD, W + PAD, 1040, 1460, 520, 0.5, 1.8, 5);
  bambooLitter(g, p, 560, W + PAD, 1030, 1200, 260, 0.6, 1.5, 9);
  // laterite path from the bottom-left to the bamboo, with the single motorbike tyre track curving into it
  g.strokeStyle = K(p, "rgba(196,160,120,0.55)", "rgba(24,32,52,0.6)"); g.lineWidth = 60; g.beginPath(); g.moveTo(140, 1480); g.quadraticCurveTo(420, 1180, AZ_BIKE.x - 180, 1050); g.stroke();
  g.strokeStyle = K(p, "rgba(60,40,24,0.55)", "rgba(2,4,9,0.7)"); g.lineWidth = 3; g.setLineDash([5, 4]); g.beginPath(); g.moveTo(170, 1480); g.quadraticCurveTo(440, 1176, AZ_BIKE.x - 160, 1048); g.stroke(); g.setLineDash([]);
  // reeds + grass along the water (left of the bamboo), rocks, a dead culm lying on the bank, shoots
  for (let k = 0; k < 26; k++) reed(g, -PAD + k * 30 + 10 * hs(k, 3), 1036 - 4 * hs(k, 4), 40 + 30 * hs(k, 5), 0.05, K(p, "#4e5a30", "#060d18"), k + 10);
  for (let k = 0; k < 70; k++) { const y = 1050 + hs(k, 31) * 400; tuft(g, hs(k, 32) * (W + 2 * PAD) - PAD, y, 10 + 18 * (y - 1040) / 400, 5, 0.05, K(p, "#56502e", "#070c18"), k + 40, 1.3); }
  for (let k = 0; k < 6; k++) rock(g, p, 80 + k * 150 + 40 * hs(k, 8), 1060 + 60 * hs(k, 9), 8 + 8 * hs(k, 10), k + 3);
  g.strokeStyle = K(p, "#8a7a52", "#0a1020"); g.lineWidth = 9; g.beginPath(); g.moveTo(780, 1100); g.lineTo(W + PAD, 1150); g.stroke();
  g.strokeStyle = ink(p); g.lineWidth = 2; for (let k = 0; k < 6; k++) { const x = 800 + k * 70; g.beginPath(); g.moveTo(x, 1098 + (x - 780) * 0.14); g.lineTo(x, 1108 + (x - 780) * 0.14); g.stroke(); }
  rebung(g, p, 1040, 1032, 1.0, 3); rebung(g, p, 760, 1030, 0.8, 7); mushrooms(g, p, 690, 1052, 0.9, 4);
  // banana clump at the far left + a leaning coconut over the river
  pisang(g, p, -20, 1040, 360, 6, DF(p, 1)); kelapa(g, 40, 1030, 560, 12, DF(p, 1), 0, 0.22);
  // dead tree stub (owl perch)
  g.strokeStyle = DF(p, 0); g.lineWidth = 14; g.beginPath(); g.moveTo(190, 1036); g.quadraticCurveTo(170, 880, 205, 760); g.stroke(); g.lineWidth = 6; g.beginPath(); g.moveTo(198, 800); g.quadraticCurveTo(240, 770, 286, 776); g.moveTo(188, 880); g.lineTo(140, 842); g.stroke();
}
function azNear(g: C2, p: Pal) {
  const gg = g.createLinearGradient(0, 1250, 0, 1980); gg.addColorStop(0, K(p, "rgba(100,84,60,0)", "rgba(8,12,22,0)")); gg.addColorStop(0.2, K(p, "#5e4e34", "#070b15")); gg.addColorStop(1, K(p, "#3e3424", "#03050b")); g.fillStyle = gg; g.fillRect(-PAD, 1250, W + 2 * PAD, 730);
  litter(g, p, -PAD, W + PAD, 1300, 1960, 380, 1.6, 3.2, 41);
  bambooLitter(g, p, 500, W + PAD, 1300, 1900, 90, 1.6, 2.6, 43);
  g.fillStyle = K(p, "#d8d2be", "#202c48"); g.beginPath(); g.ellipse(760, 1600, 150, 24, 0, 0, TAU); g.fill(); g.strokeStyle = ink(p); g.lineWidth = 2; g.stroke();
  g.fillStyle = K(p, "rgba(40,34,26,0.5)", "rgba(4,7,14,0.6)"); g.beginPath(); g.ellipse(800, 1600, 60, 10, 0, 0, TAU); g.fill();
  for (let k = 0; k < 5; k++) fern(g, 40 + k * 250 + 60 * hs(k, 5), 1490 + 120 * hs(k, 6), 120 + 60 * hs(k, 7), 0, 600 + k, K(p, "#3b4224", "#050a13"));
  g.fillStyle = K(p, "#4a3a28", "#04070d"); g.beginPath(); g.ellipse(980, 1440, 46, 16, 0, 0, TAU); g.fill(); g.fillRect(940, 1400, 80, 40); g.beginPath(); g.ellipse(980, 1400, 40, 12, 0, 0, TAU); g.fillStyle = K(p, "#b8a07a", "#0e1526"); g.fill();
  if (lit(p)) { g.strokeStyle = "rgba(60,40,20,0.6)"; g.lineWidth = 1; for (let k = 1; k < 4; k++) { g.beginPath(); g.ellipse(980, 1400, 10 * k, 3 * k, 0, 0, TAU); g.stroke(); } }
  mushrooms(g, p, 1010, 1440, 1.5, 9); rock(g, p, 200, 1520, 28, 5);
}
function drawAzan(c: C2, p: Pal, _u: number, t: number, L: LayerFn) {
  const LA = (d: number) => { L(d); c.translate(0, AZ_OY); };
  const cr = cricketsOn(t), mi = mist(t), bz = breeze(t), rv = azReveal(t);
  LA(0.45); full(c, p, "az-sky", (g) => azSky(g, p), 0.6);
  for (let k = 0; k < 3; k++) { const q = ((t - AZA) * 0.045 + k * 0.33) % 1; bat(c, p, lerp(-60, 1120, q), 560 + 60 * Math.sin(q * 6 + k) + k * 50, 0.8, t, k); }
  { const q = ((t - AZA) * 0.03) % 1; bat(c, p, lerp(1150, -80, q), 640 + 30 * Math.sin(q * 4), 1.7, t * 0.6, 9); } // flying fox, slow wingbeats
  LA(0.7); layer(c, p, "az-far", -PAD, 640, W + 2 * PAD, 280, 1, (g) => azFar(g, p));
  // far lights: one kampung window still lit, the surau lamp; fireflies along the far bank
  c.fillStyle = K(p, "rgba(255,220,150,0.9)", "rgba(255,196,110,0.8)"); c.fillRect(120 + 1.0 * 7, 896 - 3.5 * 7, 7, 7.7); glow(c, p, 124, 870, 26, "255,190,110", 0.4);
  c.fillRect(683, 852, 4, 5); glow(c, p, 685, 854, 22, "255,210,140", 0.5);
  for (let k = 0; k < 22; k++) firefly(c, p, -40 + hs(k, 3) * 1160 + 8 * Math.sin(t * 0.3 + k), 860 + hs(k, 4) * 36, t, k + 3, 0.5 + 0.5 * cr);
  fogBand(c, p, 905, 50, 0.55 * mi, t, 2);
  LA(0.85); layer(c, p, "az-river", -PAD, 860, W + 2 * PAD, 190, 1, (g) => azRiver(g, p));
  shimmer(c, p, 880, 912, 22, 5.5, 34, t, 0.5);
  for (let k = 0; k < 3; k++) { const x = ((t - AZA) * (5 + 2 * k) + k * 380) % 1300 - 120; hyacinth(c, p, x, 958 + k * 22, 0.9 + 0.3 * k, k); }
  fishRing(c, p, 430, 968, t, 3.7, 2); fishRing(c, p, 690, 990, t, 4.9, 5, 1.2);
  // torch light stripes on the water (beams hitting the river)
  for (const id of ["n1", "ay"]) { const a = azAim(id, t); if (a[1] > 900 && a[1] < 1040) shimmer(c, p, a[0], a[1] - 10, 7, 4, 40, t + 1, 0.4 * (id === "ay" ? 1 - rv : 1), "255,246,220", "255,236,200"); }
  fogBand(c, p, 1000, 70, 0.6 * mi, t, 4);
  LA(1); layer(c, p, "az-bank", -PAD, 700, W + 2 * PAD, 790, 1, (g) => azBank(g, p));
  // the bamboo clump (its tops leave the frame: 12 m), the motorbike under it
  buluh(c, p, AZ_BAM.x, AZ_BAM.y, AZ_BAM.h, DF(p, 0), { t, seed: 3, sway: bz });
  web(c, p, AZ_BAM.x - 140, AZ_BAM.y - 170, 34, t, 0.25 + 0.75 * rv);
  owl(c, p, 248, 770, 0.9, Math.sin((t - AZA) * 0.35) * 0.8);
  kapcai(c, p, AZ_BIKE.x, AZ_BIKE.y, AZ_BL, p.fig, { t, dir: -1, kick: true, headlight: 0, tail: 0 });
  helmet(c, p, AZ_BIKE.x - 0.27 * AZ_BL, AZ_BIKE.y - 0.64 * AZ_BL, 0.105 * AZ_BL, -1, t);
  ignitionKey(c, p, AZ_BIKE.x - 0.8 * AZ_BL, AZ_BIKE.y - 0.73 * AZ_BL, 0.55, t, bz);
  for (let k = 0; k < 9; k++) firefly(c, p, AZ_BAM.x - 260 + hs(k, 11) * 360 + 14 * Math.sin(t * 0.4 + k), AZ_BAM.y - 40 - hs(k, 12) * 300 + 10 * Math.sin(t * 0.6 + k * 2), t, k + 30, 0.4 + 0.6 * cr);
  gnats(c, p, AZ_BAM.x - 200, AZ_BAM.y - 240, 40, 14, t, 3);
  frog(c, p, 330, 1044, 0.5, t, 1, cr); frog(c, p, 610, 1040, 0.45, t, 2, cr);
  // searchers (by depth)
  const ppl: { y: number; f: () => void }[] = [];
  for (const S of AZ_S) ppl.push({ y: S.y, f: () => {
    const h = azH(S.y), aim = azAim(S.id, t); shadowAt(c, p, S.x, S.y, h * 0.12);
    const back: SidePose = S.id === "n1" ? (t < A_AZ - 0.3 ? { gripB: "cupMouth" } : { armB: [0.2, -0.5], gripB: "fist" }) : S.id === "ay" ? { armB: [0.18, -0.55], gripB: "phone", holdAngB: 2.9 } : { armB: [0.22, -0.9], gripB: "fist" };
    const pose = torchPose(S.x, S.y, h, 1, aim, { head: 0.06 + 0.12 * (aim[1] - S.y + 0.8 * h) / h, ...back, idle: { t, seed: S.seed, amount: 0.4 } });
    const J = orang(c, p, S.x, S.y, h, p.fig, pose, { t, seed: S.seed, torch: true, role: S.ayah ? "ayah" : "jiran" });
    JC.set("az-" + S.id, { t, J });
    if (S.id === "n2") { const a = handAnchor(J, "B"); stick(c, p, [a.x - 3, a.y - 0.3 * h], [a.x + 4, S.y - 2], Math.max(3, 0.01 * h)); }
    if (J.lens) for (let k = 0; k < 2; k++) { const an = t * (1.3 + 0.3 * k) + k * 3 + S.seed; moth(c, p, J.lens[0] + 20 + Math.cos(an) * 18, J.lens[1] - 6 + Math.sin(an * 1.3) * 10, 0.55, t, k + S.seed); }
  } });
  ppl.push({ y: AZ_U.y, f: () => {
    const { pose, act } = azUstaz(t); shadowAt(c, p, AZ_U.x, AZ_U.y, ADULT * 0.12);
    const J = ustaz(c, p, AZ_U.x, AZ_U.y, ADULT, p.fig, pose, { t, seed: AZ_U.seed, act });
    JC.set("az-u", { t, J }); const a = handAnchor(J, "F"); tasbih(c, p, a.x, a.y + 4, 0.55, t);
  } });
  ppl.sort((a, b) => a.y - b.y).forEach((q) => q.f());
  fogBand(c, p, 1150, 60, 0.25 * mi, t, 7);
  LA(1.3); layer(c, p, "az-near", -PAD, 1250, W + 2 * PAD, 730, 1, (g) => azNear(g, p));
  shimmer(c, p, 780, 1590, 4, 5, 60, t, 0.35);
  frog(c, p, 900, 1590, 0.85, t, 5, cr);
  for (let k = 0; k < 5; k++) firefly(c, p, 100 + hs(k, 91) * 880 + 20 * Math.sin(t * 0.4 + k), 1320 + hs(k, 92) * 200, t, k + 60, cr);
  LA(1.6); c.save(); c.filter = "blur(7px)"; const fcol = K(p, "#120b08", "#02040a");
  for (let k = 0; k < 8; k++) tuft(c, -20 + k * 16, 1990, 210 + 50 * hs(k, 1), 5, 0.05 * Math.sin(t * 0.7 + k) * bz, fcol, k + 900, 6);
  for (let k = 0; k < 5; k++) tuft(c, 1050 + k * 14, 1990, 170 + 50 * hs(k, 2), 5, 0.05 * Math.sin(t * 0.6 + k) * bz, fcol, k + 950, 6);
  for (let k = 0; k < 4; k++) bLeaves(c, p, 1150 - k * 30, 90 + k * 40, 2.4, 2.3 + 0.1 * k, Math.sin(t * 0.6 + k) * bz, k + 70, fcol);
  c.restore(); c.filter = "none";
}
function azanLights(t: number): Light[] {
  const rv = azReveal(t), ls: Light[] = [
    { k: "spot", x: 880, y: 360, r: 900, i: 0.24, col: MOON },
    { k: "spot", x: 860, y: 950, r: 420, i: 0.16, col: MOON },
    { k: "spot", x: 540, y: 1520, r: 760, i: 0.07, col: MOON },
  ];
  for (const S of AZ_S) {
    const h = azH(S.y), J = jget("az-" + S.id, t), aim = azAim(S.id, t), f = flick(t + S.seed * 1.7);
    ls.push(coneFrom(J, [S.x + 0.3 * h, S.y - 0.62 * h], aim, S.id === "ay" ? 95 : 75, (S.id === "ay" ? 0.95 : 0.75) * f, TORCH, 0.75));
    const o = J?.lens ?? [S.x + 0.3 * h, S.y - 0.62 * h]; ls.push({ k: "spot", x: o[0] - 20, y: o[1] + 30, r: 0.35 * h, i: 0.32 * f, col: TORCH });
  }
  ls.push({ k: "spot", x: AZ_BIKEPT[0], y: AZ_BIKEPT[1], r: 280, i: 0.55 * rv, col: TORCH });
  ls.push({ k: "spot", x: AZ_U.x + 60, y: AZ_U.y - 0.75 * ADULT, r: 260, i: 0.22 + 0.06 * move(t, A_AZ, A_AZ + 1, 0, 1), col: TORCH });
  for (const l of ls) { if (l.k === "spot") l.y += AZ_OY; else { l.oy += AZ_OY; l.ty += AZ_OY; } }
  return ls;
}

// =================================================================================================
// 2. EMPTY (45.7-48.2): close on the empty motorbike under the bamboo, held in a searcher's torch beam from the left. Key in the
//    ignition swinging on its ring, helmet on the seat, strap hanging. Culms creak in a slow breeze. Nobody. TAK ADA stamp above (y 470-620).
// =================================================================================================
const [EMA, EMB] = SHOT_RANGE("empty");
const EM_BL = 540, EM_BIKE = { x: 850, y: 1300 };
const EM_CULMS = [
  { x: 960, a: -0.32, b: -0.25, len: 1900, w: 54 }, { x: 1010, a: -0.18, b: -0.3, len: 2000, w: 48 }, { x: 1060, a: -0.06, b: -0.22, len: 2000, w: 58 },
  { x: 900, a: -0.5, b: -0.3, len: 1500, w: 40 }, { x: 1120, a: 0.05, b: -0.15, len: 1900, w: 50 }, { x: 1180, a: 0.12, b: -0.12, len: 1800, w: 44 },
  { x: 850, a: -0.75, b: -0.15, len: 1200, w: 30 }, { x: 40, a: 0.18, b: 0.1, len: 1500, w: 34 }, { x: -20, a: 0.3, b: 0.12, len: 1600, w: 42 },
];
function emBack(g: C2, p: Pal) {
  g.fillStyle = K(p, "#9a9484", "#04070e"); g.fillRect(-PAD, -PAD, W + 2 * PAD, H + 2 * PAD);
  const gr = g.createLinearGradient(0, 300, 0, 1000); gr.addColorStop(0, K(p, "#8c8a80", "#060a16")); gr.addColorStop(1, K(p, "#aaa492", "#121c34")); g.fillStyle = gr; g.fillRect(-PAD, -PAD, W + 2 * PAD, 1100);
  stars(g, p, 60, 700, 31);
  canopyBand(g, 960, 260, 51, DF(p, 2)); canopyBand(g, 990, 140, 53, DF(p, 1));
  water(g, p, -PAD, W + PAD, 990, 1100, ["#c9c2ae", "#a89c84"], ["#1c2844", "#0c1424"]);
  for (let k = 0; k < 8; k++) nipah(g, -60 + k * 110, 996, 70 + 20 * hs(k, 2), 90 + k, DF(p, 1));
  const gg = g.createLinearGradient(0, 1090, 0, 1980); gg.addColorStop(0, K(p, "#7e6a48", "#0a101d")); gg.addColorStop(1, K(p, "#4a3c28", "#03060c")); g.fillStyle = gg;
  g.beginPath(); g.moveTo(-PAD, 1110); g.quadraticCurveTo(500, 1090, W + PAD, 1120); g.lineTo(W + PAD, 1980); g.lineTo(-PAD, 1980); g.closePath(); g.fill();
  for (let k = 0; k < 30; k++) reed(g, -PAD + k * 26, 1110, 50 + 30 * hs(k, 3), 0.05, K(p, "#4e5a30", "#060d18"), k + 200);
  litter(g, p, -PAD, W + PAD, 1110, 1960, 600, 0.8, 3, 61);
  bambooLitter(g, p, -PAD, W + PAD, 1150, 1950, 340, 1.0, 3.2, 63);
  // the tyre track arriving from the left and stopping under the bike (only one track, no footprints)
  g.strokeStyle = K(p, "rgba(60,40,24,0.6)", "rgba(2,4,9,0.75)"); g.lineWidth = 7; g.setLineDash([9, 6]); g.beginPath(); g.moveTo(-PAD, 1330); g.quadraticCurveTo(200, 1280, EM_BIKE.x - EM_BL - 40, 1266); g.stroke(); g.setLineDash([]);
  g.fillStyle = K(p, "#cfc8b2", "#1a2440"); g.beginPath(); g.ellipse(250, 1420, 120, 16, 0, 0, TAU); g.fill(); g.strokeStyle = ink(p); g.lineWidth = 1.5; g.stroke();
  rebung(g, p, 1040, 1240, 1.6, 5); rebung(g, p, 160, 1236, 1.1, 8);
  // old cut culm stumps with hollow tops
  for (const [x, y, w] of [[600, 1206, 36], [700, 1196, 28], [1000, 1460, 52]] as [number, number, number][]) { g.fillStyle = K(p, "#8a7a52", "#0a1020"); g.fillRect(x - w / 2, y - w * 1.4, w, w * 1.4); g.fillStyle = K(p, "#3a2e1e", "#03050a"); g.beginPath(); g.ellipse(x, y - w * 1.4, w / 2, w / 6, 0, 0, TAU); g.fill(); g.strokeStyle = ink(p); g.lineWidth = 1.5; g.strokeRect(x - w / 2, y - w * 1.4, w, w * 1.4); }
  mushrooms(g, p, 640, 1214, 1.4, 6); rock(g, p, 140, 1530, 30, 2); rock(g, p, 980, 1620, 40, 4);
}
function drawEmpty(c: C2, p: Pal, _u: number, t: number, L: LayerFn) {
  const bz = breeze(t), cr = cricketsOn(t), mi = mist(t), s = t - EMA;
  L(0.7); full(c, p, "em-back", (g) => emBack(g, p), 0.75);
  shimmer(c, p, 330, 1000, 16, 5.5, 40, t, 0.45); fishRing(c, p, 520, 1050, t, 2.9, 1);
  for (let k = 0; k < 2; k++) { const x = ((s * (6 + 3 * k)) + k * 500) % 1300 - 100; hyacinth(c, p, x, 1040 + k * 26, 1.2 + 0.3 * k, k + 4); }
  for (let k = 0; k < 12; k++) firefly(c, p, -40 + hs(k, 3) * 1160, 960 + hs(k, 4) * 60, t, k + 3, 0.5 + 0.5 * cr);
  fogBand(c, p, 1050, 80, 0.6 * mi, t, 2);
  // culms (behind the bike): slow creaking sway
  L(0.95);
  EM_CULMS.forEach((Cm, i) => {
    const sw = (0.012 * Math.sin(t * 0.55 + i * 1.3) + 0.008 * Math.sin(t * 0.93 + i)) * bz;
    const g0 = culm(c, p, Cm.x, 1232 + (i % 3) * 8, Cm.len, Cm.a + sw, Cm.b + sw * 2, Cm.w, i + 7);
    for (let k = 0; k < 4; k++) { const q = g0.P(0.45 + k * 0.12); if (q[1] < 460 || q[1] > 1100 || (q[0] > 300 && q[0] < 780 && q[1] < 640)) continue; bLeaves(c, p, q[0], q[1], 1.6, Math.PI * 0.8 + (i % 2 ? 0.4 : -0.2), Math.sin(t * 0.7 + i + k) * bz, i * 10 + k); }
  });
  // hanging leaf sprays high up at the frame edges (clear of the stamp band)
  for (let k = 0; k < 7; k++) { const x = k < 4 ? 40 + k * 70 : 860 + (k - 4) * 80, y = 120 + 60 * hs(k, 5) + (k % 2) * 160; bLeaves(c, p, x, y, 2.2, 1.9 + 0.3 * hs(k, 6), Math.sin(t * 0.6 + k) * bz, k + 300); }
  web(c, p, 470, 760, 46, t, 0.9);
  snail(c, p, 1002, 1000, 1.4);
  { const q = (s / 2.6) % 1, lx = 520 + 80 * Math.sin(q * 7), ly = lerp(380, 1180, q); c.save(); c.translate(lx, ly); c.rotate(Math.sin(q * 9) * 1.1); c.fillStyle = K(p, "#9a8458", "#0e1526"); c.beginPath(); c.ellipse(0, 0, 14, 3.5, 0, 0, TAU); c.fill(); c.restore(); }
  // THE MOTORBIKE: empty, on its stand, key in, helmet on the seat
  L(1);
  shadowAt(c, p, EM_BIKE.x - EM_BL * 0.5, EM_BIKE.y, EM_BL * 0.62, 18);
  kapcai(c, p, EM_BIKE.x, EM_BIKE.y, EM_BL, p.fig, { t, dir: -1, kick: true, headlight: 0, tail: 0 });
  helmet(c, p, EM_BIKE.x - 0.27 * EM_BL, EM_BIKE.y - 0.64 * EM_BL, 0.105 * EM_BL, -1, t);
  ignitionKey(c, p, EM_BIKE.x - 0.8 * EM_BL, EM_BIKE.y - 0.73 * EM_BL, 1.3, t, bz);
  // dew beads on the seat + helmet glinting, a moth at the dead headlamp, gnats, ants along the tyre track, a frog under the front wheel
  if (lit(p)) { c.fillStyle = "rgba(255,252,240,0.85)"; for (let k = 0; k < 14; k++) { const x = EM_BIKE.x - 0.5 * EM_BL + hs(k, 3) * 0.45 * EM_BL, y = EM_BIKE.y - 0.62 * EM_BL + hs(k, 4) * 8; c.beginPath(); c.arc(x, y, 1.6 + hs(k, 5), 0, TAU); c.fill(); } }
  { const a = t * 1.2; moth(c, p, EM_BIKE.x - EM_BL * 1.02 + Math.cos(a) * 26, EM_BIKE.y - 0.72 * EM_BL + Math.sin(a * 1.3) * 16, 1.1, t, 3); }
  gnats(c, p, 640, 860, 60, 18, t, 7);
  ants(c, p, 80, 1300, 300, 1272, 16, t, 0.02);
  frog(c, p, EM_BIKE.x - EM_BL - 60, EM_BIKE.y + 30, 1.1, t, 3, cr);
  dragonfly(c, p, 300, 1150 + 4 * Math.sin(t * 0.8), 1.2, t);
  fogBand(c, p, 1300, 70, 0.3 * mi, t, 6);
  // a near culm at the right edge + blurred grass
  L(1.3); culm(c, p, 1100, 2000, 2300, -0.08 + 0.01 * Math.sin(t * 0.5) * bz, -0.05, 80, 99, K(p, "#3a3a28", "#03060c"));
  L(1.6); c.save(); c.filter = "blur(8px)"; const fcol = K(p, "#120b08", "#02040a");
  for (let k = 0; k < 8; k++) tuft(c, -20 + k * 18, 1990, 240 + 50 * hs(k, 1), 5, 0.05 * Math.sin(t * 0.7 + k) * bz, fcol, k + 900, 7);
  c.restore(); c.filter = "none";
}
function emptyLights(t: number): Light[] {
  const f = flick(t + 3), hp = heartPulse(t);
  return [
    { k: "spot", x: EM_BIKE.x - EM_BL * 0.5, y: EM_BIKE.y - EM_BL * 0.45, r: 560, i: 0.85 * f, col: TORCH }, { k: "spot", x: 120, y: 1000, r: 380, i: 0.3 * f, col: TORCH },
    { k: "spot", x: 300, y: 700, r: 900, i: 0.14 + 0.03 * hp, col: MOON },
    { k: "spot", x: 1000, y: 1500, r: 500, i: 0.08, col: MOON },
  ];
}

// =================================================================================================
// 3. NIGHTS (48.2-54.15): [setiap] the family at home reading Yasin on rehal stands (father in front, Mak + sister behind, seiza on
//    sejadah), [solat] hands raised in doa for solat hajat. Calm, warm, respectful. [orangKampung] cut to day: villagers + police
//    search the riverbank and the bamboo with sticks; two men on a sampan pole along the edge.
// =================================================================================================
const [NIA, NIB] = SHOT_RANGE("nights");
const N_SOL = CUE("solat"), N_OK = CUE("orangKampung");
const NI_FAM = [
  { id: "ay", x: 800, y: 1292, h: ADULT, seed: 1 },
  { id: "kk", x: 318, y: 1258, h: ADULT * 0.95, seed: 6 },
  { id: "mk", x: 500, y: 1316, h: ADULT * 1.02, seed: 4 },
];
function niRoom(g: C2, p: Pal) {
  // back wall: painted planks (papan) + skirting; floor in perspective (linoleum pattern)
  g.fillStyle = K(p, "#d8d4b8", "#0d1322"); g.fillRect(-PAD, -PAD, W + 2 * PAD, 1180 + PAD);
  g.strokeStyle = K(p, "rgba(60,50,30,0.35)", "rgba(0,0,0,0.5)"); g.lineWidth = 1.5; for (let y = 120; y < 1180; y += 34) { g.beginPath(); g.moveTo(-PAD, y); g.lineTo(W + PAD, y); g.stroke(); }
  if (lit(p)) { g.strokeStyle = "rgba(60,50,30,0.25)"; g.lineWidth = 1; for (let k = 0; k < 40; k++) { const x = hs(k, 2) * W, y = 120 + Math.floor(hs(k, 3) * 31) * 34; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 34); g.stroke(); } }
  g.fillStyle = K(p, "#8a6a48", "#080c16"); g.fillRect(-PAD, 1150, W + 2 * PAD, 30);
  const fl = g.createLinearGradient(0, 1180, 0, 1980); fl.addColorStop(0, K(p, "#b89c74", "#0b101c")); fl.addColorStop(1, K(p, "#8a6e4c", "#05080f")); g.fillStyle = fl; g.fillRect(-PAD, 1180, W + 2 * PAD, 800);
  g.strokeStyle = K(p, "rgba(80,50,26,0.35)", "rgba(0,0,0,0.4)"); g.lineWidth = 1.2;
  for (let k = -12; k <= 12; k++) { g.beginPath(); g.moveTo(540 + k * 60, 1180); g.lineTo(540 + k * 190, 1980); g.stroke(); }
  for (let k = 0; k < 9; k++) { const y = 1180 + Math.pow(k / 9, 1.6) * 800; g.beginPath(); g.moveTo(-PAD, y); g.lineTo(W + PAD, y); g.stroke(); }
  // louvre window (night outside), mosquito net, grille, curtain
  const wx = 620, wy = 470, ww = 280, wh = 380;
  g.fillStyle = K(p, "#4a5470", "#04070f"); g.fillRect(wx, wy, ww, wh);
  stars(g, p, 0, 0, 1); g.fillStyle = K(p, "rgba(255,252,240,0.7)", "rgba(200,212,240,0.8)"); for (let k = 0; k < 14; k++) g.fillRect(wx + hs(k, 7) * ww, wy + hs(k, 8) * wh * 0.6, 1.6, 1.6);
  crescent(g, p, wx + 210, wy + 80, 13, K(p, "#4a5470", "#04070f"), 0.5);
  g.fillStyle = K(p, "#1e2232", "#03050a"); for (let k = 0; k < 3; k++) kelapa(g, wx + 40 + k * 110, wy + wh + 10, 250 + 40 * k, 80 + k, K(p, "#1e2232", "#03050a"));
  g.strokeStyle = K(p, "rgba(220,226,236,0.55)", "rgba(80,96,130,0.5)"); g.lineWidth = 2; for (let k = 1; k < 9; k++) { const y = wy + (k * wh) / 9; g.beginPath(); g.moveTo(wx, y); g.lineTo(wx + ww, y - 6); g.stroke(); }
  g.strokeStyle = K(p, "rgba(40,40,40,0.18)", "rgba(0,0,0,0.3)"); g.lineWidth = 0.6; for (let x = wx; x < wx + ww; x += 5) { g.beginPath(); g.moveTo(x, wy); g.lineTo(x, wy + wh); g.stroke(); }
  g.strokeStyle = K(p, "#2a2420", "#04070d"); g.lineWidth = 4; for (let k = 1; k < 5; k++) { g.beginPath(); g.moveTo(wx + (k * ww) / 5, wy); g.lineTo(wx + (k * ww) / 5, wy + wh); g.stroke(); }
  g.fillStyle = K(p, "#7a5a3a", "#0a0f1b"); g.fillRect(wx - 14, wy - 14, ww + 28, 14); g.fillRect(wx - 14, wy + wh, ww + 28, 18); g.fillRect(wx - 14, wy, 14, wh); g.fillRect(wx + ww, wy, 14, wh);
  // wall clock, calligraphy frame (abstract strokes), Ka'bah picture, calendar, photo frames, switch, shelf with Yasin books
  { const cx = 330, cy = 540; g.fillStyle = K(p, "#f2ecdc", "#141c30"); g.beginPath(); g.arc(cx, cy, 44, 0, TAU); g.fill(); g.strokeStyle = ink(p); g.lineWidth = 5; g.stroke(); g.lineWidth = 2; for (let k = 0; k < 12; k++) { const a = (k / 12) * TAU; g.beginPath(); g.moveTo(cx + Math.cos(a) * 36, cy + Math.sin(a) * 36); g.lineTo(cx + Math.cos(a) * 40, cy + Math.sin(a) * 40); g.stroke(); } }
  { const x = 70, y = 600; g.fillStyle = K(p, "#6a4a2a", "#080c16"); g.fillRect(x, y, 180, 120); g.fillStyle = K(p, "#e8dcc0", "#121a2c"); g.fillRect(x + 12, y + 12, 156, 96); g.strokeStyle = K(p, "rgba(30,24,16,0.8)", "rgba(60,76,110,0.6)"); g.lineWidth = 3; for (let k = 0; k < 5; k++) { g.beginPath(); g.moveTo(x + 30 + k * 26, y + 70); g.quadraticCurveTo(x + 40 + k * 26, y + 30 - 10 * hs(k, 3), x + 52 + k * 26, y + 66); g.stroke(); } g.beginPath(); g.moveTo(x + 24, y + 84); g.quadraticCurveTo(x + 90, y + 96, x + 156, y + 80); g.stroke(); }
  { const x = 400, y = 640; g.fillStyle = K(p, "#5a4028", "#080c16"); g.fillRect(x, y, 150, 104); g.fillStyle = K(p, "#a8b4c0", "#141c2e"); g.fillRect(x + 8, y + 8, 134, 88); g.fillStyle = K(p, "#1a1612", "#04060c"); g.fillRect(x + 54, y + 34, 42, 46); g.fillStyle = K(p, "#c8a040", "#2a2a3a"); g.fillRect(x + 54, y + 44, 42, 5); }
  { const x = 960, y = 560; g.fillStyle = K(p, "#efe8d6", "#121a2c"); g.fillRect(x, y, 90, 120); g.fillStyle = K(p, "#a84030", "#120a14"); g.fillRect(x, y, 90, 26); g.strokeStyle = K(p, "rgba(30,24,16,0.5)", "rgba(60,76,110,0.4)"); g.lineWidth = 1; for (let r = 0; r < 5; r++) for (let q = 0; q < 7; q++) g.strokeRect(x + 4 + q * 12, y + 34 + r * 16, 10, 13); }
  for (let k = 0; k < 3; k++) { const x = 140 + k * 60, y = 800 + (k % 2) * 14; g.fillStyle = K(p, "#5a4028", "#080c16"); g.fillRect(x, y, 46, 58); g.fillStyle = K(p, "#c8bea8", "#141c2e"); g.fillRect(x + 5, y + 5, 36, 48); g.fillStyle = K(p, "#4a4036", "#080c16"); g.beginPath(); g.arc(x + 23, y + 22, 8, 0, TAU); g.fill(); g.fillRect(x + 12, y + 32, 22, 21); }
  g.fillStyle = K(p, "#efe8d6", "#141c2e"); g.fillRect(580, 900, 22, 34); g.fillStyle = ink(p); g.fillRect(588, 908, 6, 10);
  // glass cabinet (almari) at the left with plates and cups
  { const x = -40, y = 760, w = 170, h = 400; g.fillStyle = K(p, "#7a5636", "#070b15"); g.fillRect(x, y, w, h); g.fillStyle = K(p, "#9aa4ac", "#0e1628"); g.fillRect(x + 12, y + 14, w - 24, 230); g.strokeStyle = ink(p); g.lineWidth = 2; g.strokeRect(x + 12, y + 14, w - 24, 230); g.beginPath(); g.moveTo(x + w / 2, y + 14); g.lineTo(x + w / 2, y + 244); for (const yy of [90, 168]) { g.moveTo(x + 12, y + yy); g.lineTo(x + w - 12, y + yy); } g.stroke();
    g.fillStyle = K(p, "#f0ead8", "#1c2640"); for (let k = 0; k < 5; k++) { g.beginPath(); g.ellipse(x + 30 + k * 26, y + 60, 11, 26, 0, 0, TAU); g.fill(); } for (let k = 0; k < 6; k++) g.fillRect(x + 24 + k * 22, y + 130, 14, 30);
    g.fillStyle = K(p, "#5a3c22", "#05080f"); g.fillRect(x + 12, y + 260, w - 24, 120); g.strokeStyle = ink(p); g.strokeRect(x + 12, y + 260, (w - 24) / 2, 120); g.strokeRect(x + 12 + (w - 24) / 2, y + 260, (w - 24) / 2, 120); }
  // TV (switched off) on a low cabinet with a crocheted cloth over it, a vase of plastic flowers
  { const x = 900, y = 960; g.fillStyle = K(p, "#6a4a2c", "#070b15"); g.fillRect(x, y + 70, 200, 120); g.fillStyle = K(p, "#2a2a2a", "#04060c"); g.fillRect(x + 20, y - 40, 150, 110); g.fillStyle = K(p, "#efe8d8", "#18203a"); g.beginPath(); g.moveTo(x + 14, y - 44); g.lineTo(x + 176, y - 44); g.lineTo(x + 168, y + 8); g.lineTo(x + 22, y + 8); g.closePath(); g.fill(); if (lit(p)) { g.strokeStyle = "rgba(120,100,70,0.5)"; g.lineWidth = 1; for (let k = 0; k < 10; k++) { g.beginPath(); g.arc(x + 26 + k * 15, y + 8, 6, 0, Math.PI); g.stroke(); } }
    g.fillStyle = K(p, "#6a7a8a", "#0c1424"); g.fillRect(x + 120, y - 90, 20, 46); for (let k = 0; k < 5; k++) { g.fillStyle = K(p, ["#b84030", "#e8c040", "#e8e0d0"][k % 3], "#1a1a2a"); g.beginPath(); g.arc(x + 116 + k * 7, y - 104 - 10 * hs(k, 3), 7, 0, TAU); g.fill(); } }
  // sejadah under each person (perspective quads with border + arch)
  for (const F of NI_FAM) { const x0 = F.x - 0.18 * F.h, x1 = F.x + 0.42 * F.h, y0 = F.y - 0.05 * F.h, y1 = F.y + 0.06 * F.h, col = F.id === "ay" ? "#8a2a2a" : F.id === "mk" ? "#2a5a4a" : "#3a3a6a";
    g.fillStyle = K(p, col, "#0e1426"); g.beginPath(); g.moveTo(x0 + 16, y0); g.lineTo(x1 - 4, y0); g.lineTo(x1 + 8, y1); g.lineTo(x0, y1); g.closePath(); g.fill();
    if (lit(p)) { g.strokeStyle = "rgba(240,220,170,0.6)"; g.lineWidth = 2; g.beginPath(); g.moveTo(x0 + 24, y0 + 6); g.lineTo(x1 - 10, y0 + 6); g.lineTo(x1, y1 - 6); g.lineTo(x0 + 8, y1 - 6); g.closePath(); g.stroke(); g.beginPath(); g.moveTo(x1 - 60, y1 - 8); g.quadraticCurveTo(x1 - 30, y0 - 4, x1 - 8, y1 - 8); g.stroke(); for (let k = 0; k < 14; k++) { g.beginPath(); g.moveTo(x0 + k * (x1 - x0) / 14, y1); g.lineTo(x0 + k * (x1 - x0) / 14, y1 + 6); g.stroke(); } } }
  // rehal (X stands) with an open Yasin each
  for (const F of NI_FAM) { const rx = F.x + 0.31 * F.h, ry = F.y + 2, s = F.h / 672; rehal(g, p, rx, ry, s); }
  // floor things: tray with a jug of water (air Yasin) + glasses, stack of Yasin books + tasbih, mosquito coil holder, a folded telekung, cushions
  { const x = 960, y = 1370; g.fillStyle = K(p, "#b8a888", "#121a2c"); g.beginPath(); g.ellipse(x, y, 90, 18, 0, 0, TAU); g.fill(); g.strokeStyle = ink(p); g.lineWidth = 2; g.stroke();
    g.fillStyle = K(p, "rgba(220,230,236,0.85)", "#1a2640"); g.fillRect(x - 60, y - 70, 40, 66); g.strokeRect(x - 60, y - 70, 40, 66); g.beginPath(); g.moveTo(x - 20, y - 60); g.quadraticCurveTo(x - 4, y - 50, x - 20, y - 26); g.stroke();
    for (let k = 0; k < 3; k++) { g.fillStyle = K(p, "rgba(230,236,240,0.85)", "#1a2640"); g.fillRect(x - 6 + k * 24, y - 32, 18, 28); g.strokeRect(x - 6 + k * 24, y - 32, 18, 28); } }
  { const x = 160, y = 1430; for (let k = 0; k < 4; k++) { g.fillStyle = K(p, ["#2a5a3a", "#7a2a2a", "#2a3a6a", "#c8a040"][k], "#0c1222"); g.fillRect(x - 40 + k * 2, y - 14 - k * 12, 80, 12); g.strokeStyle = ink(p); g.lineWidth = 1; g.strokeRect(x - 40 + k * 2, y - 14 - k * 12, 80, 12); } }
  { const x = 70, y = 1350; g.fillStyle = K(p, "#8a8070", "#121a2c"); g.beginPath(); g.ellipse(x, y, 30, 8, 0, 0, TAU); g.fill(); g.strokeStyle = K(p, "#5a8a4a", "#1a2a3a"); g.lineWidth = 3; g.beginPath(); for (let a = 0; a < 14; a += 0.3) { const r = 2 + a * 1.6; g.lineTo(x + Math.cos(a) * r, y - 3 + Math.sin(a) * r * 0.25); } g.stroke(); }
  { g.fillStyle = K(p, "#f2ecdc", "#1a2238"); g.beginPath(); g.ellipse(620, 1420, 70, 20, 0.05, 0, TAU); g.fill(); if (lit(p)) { g.strokeStyle = "rgba(120,100,80,0.4)"; g.lineWidth = 1; for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(560 + k * 14, 1410); g.quadraticCurveTo(620, 1424 + k * 2, 680 - k * 10, 1408); g.stroke(); } } }
  for (const [x, y, c2] of [[-30, 1210, "#a84a3a"], [40, 1196, "#c8a040"]] as [number, number, string][]) { g.fillStyle = K(p, c2, "#0e1528"); g.beginPath(); g.ellipse(x, y, 70, 34, 0, 0, TAU); g.fill(); g.strokeStyle = ink(p); g.lineWidth = 2; g.stroke(); }
}
function rehal(g: C2, p: Pal, x: number, y: number, s: number) {
  const wdk = K(p, "#7a5232", "#0a0f1b"), h = 100 * s, w = 46 * s;
  g.fillStyle = wdk; g.strokeStyle = ink(p); g.lineWidth = 1.5;
  for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(x - sd * w, y); g.lineTo(x - sd * w + sd * 10 * s, y); g.lineTo(x + sd * w * 0.9, y - h); g.lineTo(x + sd * w * 0.9 - sd * 10 * s, y - h); g.closePath(); g.fill(); g.stroke(); }
  if (lit(p)) { g.strokeStyle = "rgba(60,30,10,0.6)"; g.lineWidth = 1; g.beginPath(); g.arc(x, y - h * 0.5, 6 * s, 0, TAU); g.stroke(); }
  // open book resting in the V
  const by = y - h * 0.5;
  for (const sd of [-1, 1]) { g.fillStyle = K(p, "#f4eedc", "#1c2640"); g.beginPath(); g.moveTo(x, by + 4 * s); g.lineTo(x + sd * w * 0.95, by - h * 0.42); g.lineTo(x + sd * w * 0.95, by - h * 0.42 - 6 * s); g.lineTo(x, by - 2 * s); g.closePath(); g.fill(); g.strokeStyle = ink(p); g.lineWidth = 1; g.stroke();
    if (lit(p)) { g.strokeStyle = "rgba(40,30,20,0.45)"; for (let k = 1; k < 6; k++) { const f = k / 6; g.beginPath(); g.moveTo(x + sd * w * 0.12, by - 1 - h * 0.42 * f * 0.1 - 2 * s); g.lineTo(x + sd * w * 0.88, by - h * 0.42 * 0.93 - 2 * s + 0 * f); g.stroke(); break; } for (let k = 0; k < 5; k++) { const yy = by - 4 * s - (k + 1) * h * 0.06; g.beginPath(); g.moveTo(x + sd * w * 0.12, yy + k * 0); g.lineTo(x + sd * w * 0.8, yy - h * 0.3 + k * 0); g.stroke(); } } }
  g.fillStyle = K(p, "#2a5a3a", "#0c1424"); g.beginPath(); g.moveTo(x - w, by - h * 0.42 + 2); g.lineTo(x - w - 4 * s, by - h * 0.42 + 10 * s); g.lineTo(x - w + 4 * s, by - h * 0.42 + 8 * s); g.fill();
}
function niPray(F: typeof NI_FAM[number], t: number, look: Look): { pose: SidePose; doa: boolean } {
  const i = NI_FAM.indexOf(F), r = settle(t, N_SOL - 0.25 + 0.3 * i, N_SOL + 1.0 + 0.3 * i, 0, 1, 0.03), idle = { t, seed: F.seed, amount: 0.3 };
  const base: SidePose = { dir: 1, posture: "seiza", idle };
  const read = 0.42 + 0.03 * Math.sin((t - NIA) * 1.4 + i * 1.7), pray = 0.2;
  if (r >= 0.985) return { doa: true, pose: { ...base, gripF: "pray", gripB: "pray", head: pray, lean: 0.05 } };
  const A = sideJoints(F.x, F.y, F.h, { ...base, lean: 0.22 }, look), B = sideJoints(F.x, F.y, F.h, { ...base, gripF: "pray", gripB: "pray", head: pray, lean: 0.05 }, look);
  const book: P2 = [F.x + 0.27 * F.h, F.y - 0.165 * F.h];
  return { doa: false, pose: { ...base, lean: lerp(0.22, 0.05, r), head: lerp(read, pray, r), reachF: lerp2(book, B.AF.ha, r), reachB: lerp2(A.AB.ha, B.AB.ha, r), gripF: "open", gripB: "relaxed", curlF: 0.25 } };
}
function drawNightsHome(c: C2, p: Pal, t: number, L: LayerFn) {
  const s = t - NIA, cr = cricketsOn(t);
  L(0.9); full(c, p, "ni-room", (g) => niRoom(g, p), 0.75);
  // fluorescent tube + moths + cicak hunting; curtain breathing; clock hands; ceiling-fan shadow; mosquito coil smoke; phone screen
  c.fillStyle = K(p, "#fffdf4", "rgba(220,232,255,0.95)"); c.fillRect(720, 330, 260, 12); c.fillStyle = K(p, "#8a8478", "#141c2e"); c.fillRect(710, 296, 280, 6);
  glow(c, p, 850, 336, 160, "200,215,255", 0.35);
  for (let k = 0; k < 4; k++) { const a = t * (1.2 + 0.25 * k) + k * 1.6; moth(c, p, 850 + Math.cos(a) * (90 + 20 * k), 322 + Math.sin(a * 1.4) * 24, 0.7, t, k); }
  cicak(c, p, 700 + 12 * Math.sin(s * 0.25), 360, 1.4, 1.2, t); cicak(c, p, 230, 960, 1.2, -0.4, t + 2);
  { const cx = 330, cy = 540; c.strokeStyle = ink(p); c.lineCap = "round"; c.lineWidth = 4; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(-Math.PI / 2 + TAU * (9.6 / 12)) * 22, cy + Math.sin(-Math.PI / 2 + TAU * (9.6 / 12)) * 22); c.stroke(); c.lineWidth = 3; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(-Math.PI / 2 + TAU * 0.6) * 32, cy + Math.sin(-Math.PI / 2 + TAU * 0.6) * 32); c.stroke();
    const sa = -Math.PI / 2 + TAU * (Math.floor(t) / 60); c.strokeStyle = K(p, "#a82a1a", "#5a2a3a"); c.lineWidth = 1.5; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(sa) * 36, cy + Math.sin(sa) * 36); c.stroke(); }
  { const bz = 0.5 + 0.5 * Math.sin(t * 0.5); c.fillStyle = K(p, "#c8a070", "#0e1526"); c.beginPath(); c.moveTo(898, 450); c.lineTo(960, 450); c.quadraticCurveTo(950 + 10 * bz, 700, 970 + 14 * bz, 880); c.lineTo(900 + 6 * bz, 880); c.quadraticCurveTo(905, 660, 898, 450); c.fill(); if (lit(p)) { c.strokeStyle = "rgba(80,50,20,0.4)"; c.lineWidth = 1.5; for (let k = 0; k < 4; k++) { c.beginPath(); c.moveTo(908 + k * 14, 456); c.quadraticCurveTo(910 + k * 14 + 6 * bz, 700, 912 + k * 15 + 12 * bz, 876); c.stroke(); } } }
  for (let k = 0; k < 6; k++) { const q = ((s * 0.12 + k / 6) % 1); c.strokeStyle = K(p, `rgba(120,116,106,${0.35 * (1 - q)})`, `rgba(110,124,156,${0.3 * (1 - q)})`); c.lineWidth = 2; c.beginPath(); c.moveTo(70 + 10 * Math.sin(q * 7 + k), 1340 - q * 260); c.quadraticCurveTo(80 + 14 * Math.sin(q * 5 + k), 1330 - q * 260 - 20, 66 + 8 * Math.sin(q * 9), 1320 - q * 260 - 30); c.stroke(); }
  { const x = 640, y = 1330; c.fillStyle = K(p, "#1a1a1a", "#03050a"); c.save(); c.translate(x, y); c.rotate(0.15); c.fillRect(-26, -12, 52, 24); c.fillStyle = K(p, "rgba(190,216,255,0.8)", `rgba(150,190,255,${0.55 + 0.1 * Math.sin(t * 0.7)})`); c.fillRect(-22, -9, 44, 18); c.restore(); glow(c, p, x, y, 50, "150,190,255", 0.25); }
  // the family (back to front)
  L(1);
  for (const F of [NI_FAM[1], NI_FAM[2], NI_FAM[0]]) {
    const look = F.id === "ay" ? LK_MAN : LK_FEM, { pose, doa } = niPray(F, t, look);
    shadowAt(c, p, F.x + 0.1 * F.h, F.y, F.h * 0.22, F.h * 0.025);
    if (F.id === "ay") orang(c, p, F.x, F.y, F.h, p.fig, pose, { t, seed: F.seed, role: "ayah" });
    else if (F.id === "mk") mak(c, p, F.x, F.y, F.h, p.fig, pose, { t, seed: F.seed, act: doa ? "pray" : "stand" });
    else kakak(c, p, F.x, F.y, F.h, p.fig, pose, { t, seed: F.seed, act: doa ? "pray" : "stand" });
  }
  // tasbih on the father's sejadah, a moth on the window, gnats; crickets outside = tiny dark specks on the glass
  tasbih(c, p, 760 + 0.42 * ADULT, 1312, 0.5, 0);
  moth(c, p, 700 + 4 * Math.sin(t * 0.3), 600, 0.9, t * 0.2, 5);
  c.fillStyle = ink(p); for (let k = 0; k < 8; k++) c.fillRect(640 + hs(k, 21) * 240, 500 + hs(k, 22) * 300 + 2 * Math.sin(t + k) * cr, 2, 2);
  // near: the edge of a cushion + the Yasin stack in the foreground (blurred)
  L(1.5); c.save(); c.filter = "blur(6px)"; c.fillStyle = K(p, "#5a3a2a", "#04070d"); c.beginPath(); c.ellipse(1040, 1900, 260, 90, -0.2, 0, TAU); c.fill(); c.beginPath(); c.ellipse(20, 1930, 220, 70, 0.1, 0, TAU); c.fill(); c.restore(); c.filter = "none";
}
// ---- day search
const NS_HZ = 860, NS_Y0 = 1400, nsH = (y: number) => (ADULT * (y - NS_HZ)) / (NS_Y0 - NS_HZ);
const NS_BAM = { x: 1010, y: 1080, h: 1500 };
function nsBack(g: C2, p: Pal) {
  const gr = g.createLinearGradient(0, -PAD, 0, 900); gr.addColorStop(0, K(p, "#d8d0bc", "#1c2440")); gr.addColorStop(1, K(p, "#ece4d0", "#3a4460")); g.fillStyle = gr; g.fillRect(-PAD, -PAD, W + 2 * PAD, 1100 + PAD);
  cloudStreaks(g, p, 8, 140, 70, 23, "rgba(200,190,170,0.6)", "rgba(80,90,120,0.6)");
  g.fillStyle = K(p, "#a8a08a", "#283048"); g.beginPath(); g.moveTo(-PAD, 860); for (let x = -PAD; x <= W + PAD; x += 40) g.lineTo(x, 790 - 40 * Math.sin(x * 0.004 + 1) - 15 * hs(Math.floor(x / 40), 2)); g.lineTo(W + PAD, 860); g.closePath(); g.fill();
  canopyBand(g, 870, 120, 31, K(p, "#7a7462", "#1a2236"));
  for (let k = 0; k < 6; k++) kelapa(g, -40 + k * 150 + 40 * hs(k, 3), 880, 200 + 60 * hs(k, 4), 60 + k, K(p, "#5e5848", "#141c2e"), 0, 0.1);
  rumah(g, p, 60, 880, 8, 5); rumah(g, p, 430, 876, 6, 6, { kitchen: false });
  // police vehicle parked on the far road (light bar), a few far villagers (tiny) watching
  { const x = 640, y = 880; g.fillStyle = K(p, "#e8e4da", "#1c2440"); g.fillRect(x, y - 26, 90, 18); g.fillRect(x + 8, y - 42, 50, 18); g.fillStyle = K(p, "#2a3a6a", "#0c1424"); g.fillRect(x, y - 16, 90, 5); g.fillStyle = K(p, "#a83a2a", "#2a1a2a"); g.fillRect(x + 18, y - 46, 14, 4); g.fillStyle = K(p, "#3a5a9a", "#1a2a4a"); g.fillRect(x + 32, y - 46, 14, 4); g.fillStyle = K(p, "#1a1a1a", "#04060c"); for (const wx of [x + 18, x + 72]) { g.beginPath(); g.arc(wx, y - 6, 8, 0, TAU); g.fill(); } }
  for (let k = 0; k < 4; k++) { const x = 770 + k * 22, hh = 60 + 6 * hs(k, 8); g.fillStyle = K(p, "#3a342a", "#0a0f1b"); g.fillRect(x - 4, 880 - hh * 0.85, 8, hh * 0.6); g.beginPath(); g.arc(x, 880 - hh * 0.9, 5, 0, TAU); g.fill(); g.fillRect(x - 3, 880 - hh * 0.3, 2.5, hh * 0.3); g.fillRect(x + 1, 880 - hh * 0.3, 2.5, hh * 0.3); }
  water(g, p, -PAD, W + PAD, 882, 1070, ["#e2dccc", "#c8bea6"], ["#3a4866", "#222c44"]);
  for (let k = 0; k < 10; k++) nipah(g, -60 + k * 112, 888, 50 + 16 * hs(k, 4), 120 + k, K(p, "#6a6a48", "#18223a"));
  const gg = g.createLinearGradient(0, 1060, 0, 1980); gg.addColorStop(0, K(p, "#a89070", "#1a2236")); gg.addColorStop(1, K(p, "#7a6448", "#0c1220")); g.fillStyle = gg;
  g.beginPath(); g.moveTo(-PAD, 1080); g.quadraticCurveTo(500, 1060, W + PAD, 1070); g.lineTo(W + PAD, 1980); g.lineTo(-PAD, 1980); g.closePath(); g.fill();
  litter(g, p, -PAD, W + PAD, 1080, 1960, 700, 0.6, 3, 71); bambooLitter(g, p, 500, W + PAD, 1080, 1900, 240, 0.8, 2.6, 73);
  for (let k = 0; k < 34; k++) reed(g, -PAD + k * 30 + 10 * hs(k, 3), 1078, 50 + 34 * hs(k, 5), 0.05, K(p, "#5a6436", "#0c1424"), k + 400);
  for (let k = 0; k < 60; k++) { const y = 1100 + hs(k, 31) * 800; tuft(g, hs(k, 32) * (W + 2 * PAD) - PAD, y, 12 + 26 * (y - 1080) / 800, 5, 0.05, K(p, "#6a6438", "#0c1424"), k + 500, 1.5); }
  // trampled path + many footprints in the mud (days of searching), a sack, a coil of rope, a parked bicycle
  g.fillStyle = K(p, "rgba(80,60,36,0.45)", "rgba(4,6,12,0.5)"); for (let k = 0; k < 60; k++) { const x = 60 + hs(k, 41) * 900, y = 1110 + hs(k, 42) * 520; g.beginPath(); g.ellipse(x, y, 5 + 4 * (y - 1100) / 520, 2.5 + 2 * (y - 1100) / 520, 0.2, 0, TAU); g.fill(); }
  { const x = 120, y = 1160; g.strokeStyle = K(p, "#3a342a", "#04070d"); g.lineWidth = 4; for (const wx of [x, x + 110]) { g.beginPath(); g.arc(wx, y - 34, 34, 0, TAU); g.stroke(); } g.beginPath(); g.moveTo(x, y - 34); g.lineTo(x + 40, y - 80); g.lineTo(x + 100, y - 80); g.lineTo(x + 110, y - 34); g.moveTo(x + 40, y - 80); g.lineTo(x + 55, y - 34); g.lineTo(x + 100, y - 80); g.moveTo(x + 36, y - 92); g.lineTo(x + 50, y - 92); g.moveTo(x + 100, y - 80); g.lineTo(x + 96, y - 100); g.lineTo(x + 112, y - 104); g.stroke(); }
  { g.strokeStyle = K(p, "#a89060", "#121a2c"); g.lineWidth = 3; for (let k = 0; k < 4; k++) { g.beginPath(); g.ellipse(310, 1520 - k * 3, 40 - k * 2, 12, 0, 0, TAU); g.stroke(); } }
  rebung(g, p, 1040, 1080, 1.2, 9); rock(g, p, 600, 1560, 34, 6); rock(g, p, 820, 1700, 46, 8); mushrooms(g, p, 860, 1104, 1, 3);
}
type NsP = { id: string; kind: "polis" | "orang"; x: number; y: number; seed: number; dir: 1 | -1; act: "point" | "radio" | "poke" | "pokeB" };
const NS_P: NsP[] = [
  { id: "p2", kind: "polis", x: 820, y: 1150, seed: 12, dir: 1, act: "radio" },
  { id: "v2", kind: "orang", x: 600, y: 1185, seed: 14, dir: 1, act: "pokeB" },
  { id: "v1", kind: "orang", x: 360, y: 1255, seed: 11, dir: 1, act: "poke" },
  { id: "p1", kind: "polis", x: 110, y: 1335, seed: 13, dir: 1, act: "point" },
];
function nsPose(P: NsP, h: number, t: number): { pose: SidePose; stk?: [P2, P2] } {
  const idle = { t, seed: P.seed, amount: 0.45 };
  if (P.act === "point") return { pose: { dir: P.dir, gripF: "point", reachF: [P.x + 0.3 * h, P.y - 0.84 * h + 0.02 * h * Math.sin(t * 0.4)], gripB: "phone", head: -0.02, idle } };
  if (P.act === "radio") return { pose: { dir: P.dir, gripB: "phone", armF: [0.25, -1.3], gripF: "fist", head: 0.05, idle } };
  // poking the reeds with a long stick: both fists on the stick, an eased poke along the stick axis
  const k = P.act === "poke" ? 0 : 1, pk = 0.5 - 0.5 * Math.cos((t - N_OK) * (1.1 + 0.2 * k) + k), lean = 0.28 + 0.05 * pk;
  const tip: P2 = [P.x + (0.62 + 0.08 * pk) * h, P.y - 0.02 * h + 0.03 * h * pk], top: P2 = [P.x + 0.02 * h, P.y - 0.78 * h + 0.06 * h * pk];
  const hb = lerp2(top, tip, 0.2), hf = lerp2(top, tip, 0.45);
  return { pose: { dir: P.dir, lean, head: 0.35, reachB: hb, reachF: hf, gripB: "fist", gripF: "fist", idle }, stk: [lerp2(top, tip, -0.05), tip] };
}
function drawNightsDay(c: C2, p: Pal, t: number, L: LayerFn) {
  const s = t - N_OK, bz = breeze(t);
  L(0.8); full(c, p, "ns-back", (g) => nsBack(g, p), 0.75);
  for (let k = 0; k < 4; k++) { const q = (s * 0.05 + k * 0.25) % 1; bird(c, p, lerp(-40, 1100, q), 300 + 40 * k + 10 * Math.sin(t + k), 9, t * 6 + k, K(p, "#3a3428", "#0a1020")); }
  shimmer(c, p, 520, 900, 30, 5.5, 60, t, 0.35, "255,255,250", "120,140,180");
  // sampan with two men poling along the edge (smaller + higher = farther)
  { const by = 1008, bh = nsH(by), bx = 400 + 10 * Math.sin(s * 0.3);
    c.fillStyle = K(p, "#5a4630", "#060a14"); c.beginPath(); c.moveTo(bx - 1.3 * bh * 0.85, by - 0.1 * bh); c.quadraticCurveTo(bx, by + 0.06 * bh, bx + 1.3 * bh * 0.85, by - 0.12 * bh); c.lineTo(bx + 1.2 * bh * 0.85, by - 0.02 * bh); c.quadraticCurveTo(bx, by + 0.12 * bh, bx - 1.2 * bh * 0.85, by - 0.02 * bh); c.closePath(); c.fill();
    const ph = 0.5 - 0.5 * Math.cos(s * 0.9), top: P2 = [bx + 0.9 * bh - 0.15 * bh * ph, by - 1.1 * bh], tip: P2 = [bx + 0.5 * bh + 0.2 * bh * ph, by + 0.25 * bh];
    orang(c, p, bx + 0.62 * bh, by - 0.05 * bh, bh, p.fig, { dir: -1, lean: 0.2, reachF: lerp2(top, tip, 0.35), reachB: lerp2(top, tip, 0.15), gripF: "fist", gripB: "fist", idle: { t, seed: 21, amount: 0.4 } }, { t, seed: 21 });
    stick(c, p, top, tip, 3);
    orang(c, p, bx - 0.6 * bh, by - 0.05 * bh, bh, p.fig, { dir: -1, posture: "kneel", head: 0.3, reachF: [bx - 0.95 * bh, by - 0.25 * bh], gripF: "fist", idle: { t, seed: 22, amount: 0.4 } }, { t, seed: 22 });
    stick(c, p, [bx - 0.85 * bh, by - 0.4 * bh], [bx - 1.25 * bh, by + 0.15 * bh], 2.5);
    c.strokeStyle = K(p, "rgba(250,246,232,0.5)", "rgba(140,160,200,0.4)"); c.lineWidth = 1.2; for (let k = 0; k < 3; k++) { const q = ((s * 0.5 + k / 3) % 1); c.beginPath(); c.ellipse(tip[0], by + 0.12 * bh, 6 + q * 40, 1.5 + q * 5, 0, 0, TAU); c.stroke(); } }
  fogBand(c, p, 1060, 50, 0.18, t, 3);
  L(1);
  buluh(c, p, NS_BAM.x, NS_BAM.y, NS_BAM.h, DF(p, 0), { t, seed: 3, sway: bz });
  for (const P of NS_P) {
    const h = nsH(P.y), { pose, stk } = nsPose(P, h, t); shadowAt(c, p, P.x, P.y, h * 0.13);
    const J = P.kind === "polis" ? polis(c, p, P.x, P.y, h, p.fig, pose, { t, seed: P.seed }) : orang(c, p, P.x, P.y, h, p.fig, pose, { t, seed: P.seed, role: "jiran" });
    if (stk) stick(c, p, stk[0], stk[1], Math.max(3, 0.012 * h));
    if (P.kind === "polis") { const a = handAnchor(J, "B"); c.fillStyle = ink(p); c.fillRect(a.x - 2, a.y - 0.07 * h, 3, 0.05 * h); }
    if (P.act === "poke") { c.strokeStyle = K(p, "rgba(60,40,20,0.4)", "rgba(0,0,0,0.4)"); c.lineWidth = 1.5; const tp = stk![1]; for (let k = 0; k < 4; k++) { c.beginPath(); c.moveTo(tp[0] + (k - 1.5) * 6, tp[1]); c.lineTo(tp[0] + (k - 1.5) * 9, tp[1] - 26 - 8 * Math.sin(t * 2 + k)); c.stroke(); } }
  }
  // dragonflies over the reeds, a butterfly, a kingfisher on a stake, a monitor lizard sliding into the water at the far edge
  dragonfly(c, p, 300 + 40 * Math.sin(s * 0.7), 1040 + 10 * Math.sin(s * 1.3), 0.9, t); dragonfly(c, p, 700 + 30 * Math.sin(s * 0.5 + 2), 1010, 0.8, t + 1);
  butterfly(c, p, 520 + 30 * Math.sin(s * 0.9), 1260 + 14 * Math.sin(s * 1.7), 1.2, t, 1);
  c.fillStyle = K(p, "#5a4630", "#060a14"); c.fillRect(860, 1000, 5, 70); perched(c, p, 862, 1000, 0.9, t, 4, -1);
  { const x = 120 + 6 * s, y = 1066; c.fillStyle = K(p, "#4a4630", "#0a1020"); c.beginPath(); c.ellipse(x, y, 34, 7, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(x + 38, y - 2, 10, 5, 0, 0, TAU); c.fill(); c.strokeStyle = c.fillStyle; c.lineWidth = 4; c.beginPath(); c.moveTo(x - 30, y); c.quadraticCurveTo(x - 60, y + 4, x - 84, y - 2 + 3 * Math.sin(t * 2)); c.stroke(); }
  L(1.5); c.save(); c.filter = "blur(7px)"; const fcol = K(p, "#3a3020", "#02040a");
  for (let k = 0; k < 7; k++) tuft(c, -20 + k * 16, 1990, 230 + 50 * hs(k, 1), 5, 0.05 * Math.sin(t * 0.7 + k) * bz, fcol, k + 900, 6);
  for (let k = 0; k < 5; k++) tuft(c, 1050 + k * 14, 1990, 190 + 50 * hs(k, 2), 5, 0.05 * Math.sin(t * 0.6 + k) * bz, fcol, k + 950, 6);
  c.restore(); c.filter = "none";
}
function drawNights(c: C2, p: Pal, _u: number, t: number, L: LayerFn) { if (t < N_OK) drawNightsHome(c, p, t, L); else drawNightsDay(c, p, t, L); }
function nightsLights(t: number): Light[] {
  if (t < N_OK) return [
    { k: "spot", x: 760, y: 400, r: 1000, i: 0.62, col: COOL },
    { k: "spot", x: 560, y: 1150, r: 560, i: 0.3, col: WARM },
    { k: "spot", x: 760, y: 650, r: 260, i: 0.12, col: MOON },
    { k: "spot", x: 640, y: 1330, r: 120, i: 0.25, col: [150, 190, 255] },
  ];
  return [{ k: "spot", x: 860, y: 200, r: 1500, i: 0.55, col: NOON }, { k: "spot", x: 400, y: 1200, r: 900, i: 0.3, col: NOON }];
}

// =================================================================================================
// 4. FOUND (54.15-63.3): day 11, early morning, mist, light shafts through the bamboo. The teen sits slumped at the clump base (weak,
//    breathing with the breath SFX); [dijumpai] a villager points, another crouches and touches his knee. [takJauh] cut: two men help
//    him up and walk him out toward the kampung (he staggers; foot-locked, synced with walkPhase; the camera tracks so the ground
//    scrolls with the same distance). Stamps LEMAH / LAPAR / TAK INGAT at y 470-620: every head stays below 640.
// =================================================================================================
const [FOA, FOB] = SHOT_RANGE("found");
const F_DJ = CUE("dijumpai"), F_TJ = CUE("takJauh");
const FO_GY = 1360, FO_HZ = 900, foH = (y: number) => (ADULT * (y - FO_HZ)) / (FO_GY - FO_HZ);
const FO_TX = 700, TRACK = 0.75, FO_BAM = { x: 1030, y: 1262, h: 2300 };
const STAG = { gait: "stagger" as const, age: "teen" as const };
const HELP_STRIDE = strideLength(TEEN, STAG) / strideLength(ADULT, { gait: "walk" });
function foWalk(t: number) { const ph = walkPhase(t); const q = t < F_TJ || ph === null ? (t >= FOB - 0.6 ? 2 * Math.PI * 3.87 : 0) : Math.max(0, ph); return { ph: q, d: walkDistance(q, TEEN, STAG) }; }
function foSky(g: C2, p: Pal) {
  const gr = g.createLinearGradient(0, -PAD, 0, 1000); gr.addColorStop(0, K(p, "#c8c2b0", "#1a2238")); gr.addColorStop(1, K(p, "#eee6d2", "#4a5068")); g.fillStyle = gr; g.fillRect(-PAD - 300, -PAD, W + 2 * PAD + 300, 1200);
  const sg = g.createRadialGradient(900, 760, 10, 900, 760, 420); sg.addColorStop(0, K(p, "rgba(255,250,230,0.95)", "rgba(200,180,170,0.5)")); sg.addColorStop(1, "rgba(255,240,210,0)"); g.fillStyle = sg; g.fillRect(480, 340, 840, 840);
  cloudStreaks(g, p, 7, 200, 80, 41, "rgba(200,186,160,0.5)", "rgba(70,80,110,0.6)");
}
function foFar(g: C2, p: Pal) {
  const x0 = -500;
  g.fillStyle = K(p, "#b4ac96", "#2a3250"); g.beginPath(); g.moveTo(x0, 930); for (let x = x0; x <= W + PAD; x += 40) g.lineTo(x, 860 - 40 * Math.sin(x * 0.004 + 2) - 16 * hs(Math.floor((x + 1000) / 40), 4)); g.lineTo(W + PAD, 930); g.closePath(); g.fill();
  canopyBand(g, 936, 110, 61, K(p, "#8e8672", "#1e2640"), x0);
  for (let k = 0; k < 9; k++) kelapa(g, x0 + 40 + k * 160 + 40 * hs(k, 3), 940, 190 + 60 * hs(k, 4), 90 + k, K(p, "#7a7262", "#182038"), 0, 0.1);
  rumah(g, p, x0 + 120, 942, 7, 7); rumah(g, p, 100, 940, 6, 8, { kitchen: false });
  { const sx = 330, sy = 940; g.fillStyle = K(p, "#8e8672", "#1e2640"); g.fillRect(sx, sy - 40, 84, 40); g.beginPath(); g.ellipse(sx + 42, sy - 40, 26, 24, 0, Math.PI, 0); g.fill(); g.fillRect(sx + 41, sy - 78, 2, 14); g.fillRect(sx + 92, sy - 74, 10, 74); g.beginPath(); g.ellipse(sx + 97, sy - 76, 7, 6, 0, Math.PI, 0); g.fill(); }
  for (let k = 0; k < 6; k++) powerPole(g, p, x0 + k * 300, 944, 80);
  g.strokeStyle = K(p, "#8e8672", "#1e2640"); g.lineWidth = 1; for (let k = 0; k < 5; k++) wire(g, [x0 + k * 300, 869], [x0 + 300 + k * 300, 869], 8);
  water(g, p, x0, W + PAD, 944, 1062, ["#e8e2d2", "#cfc6b0"], ["#3e4a68", "#26304a"]);
  for (let k = 0; k < 14; k++) nipah(g, x0 + k * 110 + 30 * hs(k, 5), 950, 50 + 20 * hs(k, 6), 160 + k, K(p, "#7a7a58", "#1a2440"));
  { g.strokeStyle = K(p, "#6a5a3e", "#121a2c"); g.lineWidth = 2; for (let k = 0; k < 6; k++) { g.beginPath(); g.moveTo(120 + k * 30, 990); g.lineTo(120 + k * 30, 1040); g.stroke(); } g.lineWidth = 0.8; for (let k = 0; k < 16; k++) { g.beginPath(); g.moveTo(120 + k * 9.4, 994); g.lineTo(118 + k * 9.4, 1030); g.stroke(); } }
}
function foGround(g: C2, p: Pal) {
  const x0 = -800;
  const gg = g.createLinearGradient(0, 1050, 0, 1980); gg.addColorStop(0, K(p, "#a88e6a", "#141c30")); gg.addColorStop(1, K(p, "#6e5a40", "#070b14")); g.fillStyle = gg;
  g.beginPath(); g.moveTo(x0, 1066); g.quadraticCurveTo(300, 1050, W + PAD, 1062); g.lineTo(W + PAD, 1980); g.lineTo(x0, 1980); g.closePath(); g.fill();
  g.strokeStyle = K(p, "rgba(255,250,236,0.6)", "rgba(80,96,130,0.6)"); g.lineWidth = 2; g.beginPath(); g.moveTo(x0, 1066); g.quadraticCurveTo(300, 1050, W + PAD, 1062); g.stroke();
  litter(g, p, x0, W + PAD, 1070, 1960, 1100, 0.6, 3, 81);
  bambooLitter(g, p, 300, W + PAD, 1100, 1960, 420, 0.8, 3, 83);
  // the footpath toward the kampung (left), worn grass edges
  g.fillStyle = K(p, "rgba(200,176,136,0.55)", "rgba(26,34,54,0.55)"); g.beginPath(); g.moveTo(x0, 1250); g.quadraticCurveTo(200, 1280, 1000, 1330); g.lineTo(1000, 1400); g.quadraticCurveTo(200, 1380, x0, 1400); g.closePath(); g.fill();
  for (let k = 0; k < 40; k++) reed(g, x0 + k * 50 + 14 * hs(k, 3), 1068, 46 + 30 * hs(k, 5), 0.05, K(p, "#6a6e40", "#0c1424"), k + 600);
  for (let k = 0; k < 120; k++) { const y = 1090 + hs(k, 31) * 860; tuft(g, x0 + hs(k, 32) * (W + PAD - x0), y, 12 + 30 * (y - 1080) / 860, 5, 0.05, K(p, "#6e6a3c", "#0c1424"), k + 700, 1.5); }
  // dew drops on grass (glint in the lit pass)
  if (lit(p)) { g.fillStyle = "rgba(255,255,248,0.9)"; for (let k = 0; k < 220; k++) { const x = x0 + hs(k, 51) * (W + PAD - x0), y = 1080 + hs(k, 52) * 880; g.beginPath(); g.arc(x, y - 6 - 10 * hs(k, 53), 1.2 + 1.2 * hs(k, 54), 0, TAU); g.fill(); } }
  // a sampan pulled up on the bank, a coconut husk, a broken culm, cut stumps, shoots, mushrooms, rocks
  { const x = -300, y = 1120; g.fillStyle = K(p, "#5a4630", "#060a14"); g.beginPath(); g.moveTo(x - 180, y - 30); g.quadraticCurveTo(x, y + 10, x + 190, y - 34); g.lineTo(x + 176, y - 8); g.quadraticCurveTo(x, y + 26, x - 170, y - 6); g.closePath(); g.fill(); g.strokeStyle = ink(p); g.lineWidth = 2; g.stroke(); stick(g, p, [x - 100, y - 20], [x + 140, y - 46], 5); }
  g.fillStyle = K(p, "#8a6a40", "#0c1222"); g.beginPath(); g.ellipse(-100, 1500, 30, 20, 0.3, 0, TAU); g.fill();
  g.strokeStyle = K(p, "#9a8a5a", "#0a1020"); g.lineWidth = 12; g.beginPath(); g.moveTo(300, 1180); g.lineTo(640, 1150); g.stroke();
  for (const [x, y, w] of [[820, 1250, 40], [560, 1170, 28], [-500, 1300, 34]] as [number, number, number][]) { g.fillStyle = K(p, "#9a8a5a", "#0a1020"); g.fillRect(x - w / 2, y - w * 1.3, w, w * 1.3); g.fillStyle = K(p, "#3a2e1e", "#03050a"); g.beginPath(); g.ellipse(x, y - w * 1.3, w / 2, w / 6, 0, 0, TAU); g.fill(); }
  rebung(g, p, 900, 1270, 1.5, 3); rebung(g, p, 440, 1130, 1, 5); mushrooms(g, p, 520, 1180, 1.3, 7); rock(g, p, -200, 1600, 40, 2); rock(g, p, 300, 1700, 30, 3);
  for (let k = 0; k < 6; k++) fern(g, x0 + 200 + k * 330, 1560 + 140 * hs(k, 7), 120 + 50 * hs(k, 8), 0, 820 + k, K(p, "#5a6236", "#0a1220"));
}
function drawFound(c: C2, p: Pal, _u: number, t: number, L: LayerFn) {
  const { ph, d } = foWalk(t), ox = TRACK * d, mi = mist(t), bz = breeze(t), s = t - FOA, br = breathPhase(t);
  const at = (depth: number, f: number) => { L(depth); c.translate(ox * f, 0); };
  at(0.4, 0.1); full(c, p, "fo-sky", (g) => foSky(g, p), 0.6);
  for (let k = 0; k < 5; k++) { const q = (s * 0.05 + k * 0.2) % 1; bird(c, p, lerp(1100, -60, q), 380 + 50 * k + 14 * Math.sin(t * 0.8 + k), 8, t * 6 + k, K(p, "#6a6252", "#1a2238")); }
  at(0.7, 0.3); layer(c, p, "fo-far", -560, 700, W + PAD + 560, 380, 1, (g) => foFar(g, p));
  shimmer(c, p, 860, 950, 24, 4.5, 70, t, 0.5, "255,252,240", "190,190,210");
  // kampung ducks drifting on the river, a heron on the far bank
  for (let k = 0; k < 4; k++) { const x = 60 + k * 46 + 12 * s, y = 1010 + (k % 2) * 8; c.fillStyle = K(p, "#efe8d8", "#2a3452"); c.beginPath(); c.ellipse(x, y, 13, 6, 0, 0, TAU); c.fill(); c.beginPath(); c.arc(x + 10, y - 8, 4.5, 0, TAU); c.fill(); c.fillStyle = K(p, "#c88a30", "#3a3a4a"); c.fillRect(x + 13, y - 9, 5, 2.4); }
  { const x = 600, y = 948; c.strokeStyle = K(p, "#efe8d8", "#2a3452"); c.lineWidth = 2; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - 22); c.moveTo(x + 4, y); c.lineTo(x + 4, y - 22); c.stroke(); c.fillStyle = c.strokeStyle; c.beginPath(); c.ellipse(x + 2, y - 30, 9, 6, -0.3, 0, TAU); c.fill(); c.lineWidth = 2.5; c.beginPath(); c.moveTo(x + 8, y - 34); c.quadraticCurveTo(x + 14 + 2 * Math.sin(t * 0.4), y - 46, x + 10, y - 52); c.stroke(); }
  fogBand(c, p, 1000, 70, 0.75 * mi, t, 3, -500);
  at(1, 1); layer(c, p, "fo-ground", -800, 1040, W + PAD + 800, 940, 1, (g) => foGround(g, p));
  fogSheet(c, p, 1060, 1200, 0.35 * mi, "236,230,214", "70,84,110");
  // THE BAMBOO CLUMP (where he was found); bulbuls on a low culm, a web full of dew, a snail
  buluh(c, p, FO_BAM.x, FO_BAM.y, FO_BAM.h, DF(p, 0), { t, seed: 5, sway: bz * 0.8 });
  web(c, p, FO_BAM.x - 170, FO_BAM.y - 330, 44, t, 1);
  perched(c, p, FO_BAM.x - 200, FO_BAM.y - 520, 1.1, t, 2, -1); perched(c, p, FO_BAM.x - 140, FO_BAM.y - 560, 1, t + 1, 5, 1);
  snail(c, p, FO_BAM.x - 110, FO_BAM.y - 120, 1.2);
  // people
  if (t < F_TJ) {
    const dj = settle(t, F_DJ - 0.1, F_DJ + 0.8, 0, 1, 0.05), touch = settle(t, F_DJ + 0.4, F_DJ + 1.5, 0, 1, 0.03);
    // a far villager calling the others (hands at the mouth)
    { const y = 1170, h = foH(y); shadowAt(c, p, 120, y, h * 0.12); orang(c, p, 120, y, h, p.fig, { dir: -1, gripF: "cupMouth", gripB: "cupMouth", head: -0.05, idle: { t, seed: 17, amount: 0.4 } }, { t, seed: 17, role: "jiran" }); }
    // the teen sitting slumped against the bamboo, knees up, head down, breathing heavily
    shadowAt(c, p, FO_TX - 80, FO_GY, 0.2 * TEEN, 0.025 * TEEN);
    const JT = adik(c, p, FO_TX, FO_GY, TEEN, p.fig, { dir: -1, posture: "kneesUp", head: 0.55 + 0.04 * Math.sin(br), breath: br, eye: 0.6, idle: { t, seed: 2, amount: 0.15 } }, { t, helmet: "none", weak: 1, dazed: 1 });
    JC.set("fo-teen", { t, J: JT });
    // the finder: walking stick in the back hand; at [dijumpai] he points at him
    { const x = 230, h = ADULT; shadowAt(c, p, x, FO_GY, h * 0.12);
      const J = orang(c, p, x, FO_GY, h, p.fig, { dir: 1, head: 0.12 * dj, gripF: dj > 0.3 ? "point" : "relaxed", reachF: lerp2([x + 0.06 * h, FO_GY - 0.47 * h], [x + 0.3 * h, FO_GY - 0.72 * h], dj), gripB: "fist", armB: [0.12, -0.5], idle: { t, seed: 7, amount: 0.4 } }, { t, seed: 7, role: "jiran" });
      const a = handAnchor(J, "B"); stick(c, p, [a.x - 4, a.y - 0.25 * h], [a.x + 10, FO_GY - 2], 5); }
    // the second man crouching beside him, a hand reaching to the boy's knee
    { const x = 400, h = ADULT, kn: P2 = JT.LF.k; shadowAt(c, p, x, FO_GY, h * 0.14);
      orang(c, p, x, FO_GY, h, p.fig, { dir: 1, posture: "crouch", head: 0.25, reachF: lerp2([x + 0.15 * h, FO_GY - 0.25 * h], [kn[0] + 4, kn[1] + 6], touch), gripF: "open", idle: { t, seed: 9, amount: 0.35 } }, { t, seed: 9, role: "jiran" }); }
  } else {
    const Tx = FO_TX - d, idle = (sd: number) => ({ t, seed: sd, amount: 0.25 });
    const M: P2 = [Tx - 100, FO_GY - 0.56 * TEEN];
    // far villager beckoning them toward the kampung
    { const x = -420, y = 1170, h = foH(y); shadowAt(c, p, x, y, h * 0.12); orang(c, p, x, y, h, p.fig, { dir: 1, gripF: "beckon", gripB: "relaxed", idle: { t, seed: 17, amount: 0.4 } }, { t, seed: 17, role: "jiran" }); }
    // rear helper (one hand on his shoulder, one under his elbow)
    const Rx = Tx + 165;
    shadowAt(c, p, Rx, FO_GY, ADULT * 0.12); shadowAt(c, p, Tx, FO_GY, TEEN * 0.12); shadowAt(c, p, Tx - 175, FO_GY, ADULT * 0.12);
    const JT0 = jget("fo-teen", t);
    const shT: P2 = JT0 ? JT0.sh : [Tx - 0.03 * TEEN, FO_GY - 0.8 * TEEN], elT: P2 = JT0 ? JT0.AB.el : [Tx + 0.02 * TEEN, FO_GY - 0.6 * TEEN];
    orang(c, p, Rx, FO_GY, ADULT, p.fig, { dir: -1, walk: ph, stride: HELP_STRIDE, lean: 0.08, head: 0.12, reachF: [shT[0] + 0.035 * TEEN, shT[1] + 0.01 * TEEN], gripF: "open", reachB: [elT[0] + 0.01 * TEEN, elT[1] + 0.03 * TEEN], gripB: "open", idle: idle(9) }, { t, seed: 9, role: "jiran" });
    // the teen: staggering, his far hand held by the front helper, his near hand pressed to his stomach
    const JT = adik(c, p, Tx, FO_GY, TEEN, p.fig, { dir: -1, walk: ph, gait: "stagger", breath: br, eye: 0.5, reachF: M, gripF: "fist", reachB: [Tx - 0.07 * TEEN, FO_GY - 0.5 * TEEN], gripB: "fist", idle: idle(2) }, { t, helmet: "none", weak: 1, dazed: 1 });
    JC.set("fo-teen", { t, J: JT });
    // front helper: leads, reaching back to hold his hand; stick in the front hand
    const Fx = Tx - 175;
    const JF = orang(c, p, Fx, FO_GY, ADULT, p.fig, { dir: -1, walk: ph, stride: HELP_STRIDE, lean: 0.06, head: 0.1, reachB: [M[0] - 6, M[1] + 4], gripB: "fist", armF: [0.5, 0.25], gripF: "fist", idle: idle(7) }, { t, seed: 7, role: "jiran" });
    const a = handAnchor(JF, "F"); stick(c, p, [a.x + 0.06 * ADULT, a.y - 0.08 * ADULT], [a.x - 0.32 * ADULT, a.y + 0.36 * ADULT], 5);
  }
  // dragonflies + a butterfly in the shafts, gnats in the light, ants on the stump
  dragonfly(c, p, 560 + 50 * Math.sin(s * 0.5), 1030 + 12 * Math.sin(s * 1.1), 0.9, t);
  butterfly(c, p, 860 + 40 * Math.sin(s * 0.7 + 1), 1140 + 20 * Math.sin(s * 1.4), 1.1, t, 2);
  gnats(c, p, 760, 900, 70, 20, t, 5); ants(c, p, 800, 1250, 860, 1230, 10, t, 0.03);
  fogBand(c, p, 1240, 60, 0.3 * mi, t, 6, -800);
  at(1.5, 1.35); c.save(); c.filter = "blur(8px)"; const fcol = K(p, "#2a2418", "#02040a");
  for (let k = 0; k < 9; k++) tuft(c, -600 + k * 150 + 30 * hs(k, 3), 1990, 220 + 60 * hs(k, 1), 6, 0.05 * Math.sin(t * 0.7 + k) * bz, fcol, k + 900, 7);
  for (let k = 0; k < 4; k++) bLeaves(c, p, 1150 - k * 34, 80 + k * 46, 2.6, 2.2 + 0.1 * k, Math.sin(t * 0.6 + k) * bz, k + 80, fcol);
  c.restore(); c.filter = "none";
}
function foundLights(t: number): Light[] {
  const { d } = foWalk(t), ox = TRACK * d, mi = mist(t);
  const ls: Light[] = [
    { k: "spot", x: 900 + 0.3 * ox, y: 760, r: 900, i: 0.6, col: DAWN },
    { k: "spot", x: 540, y: 1300, r: 900, i: 0.28, col: DAWN },
  ];
  for (let k = 0; k < 3; k++) { const sx = 980 + ox - k * 70, tx = 760 + ox - k * 170 + 20 * Math.sin(t * 0.2 + k); ls.push({ k: "cone", ox: sx, oy: 420 + k * 50, tx, ty: 1300, w: 70 + 20 * k, r: 110, i: 0.4 + 0.1 * mi, col: DAWN, beam: 0.55 }); }
  return ls;
}

// =================================================================================================
// 5. REGRET (63.3-66.05): Mak (medium) at the kitchen window at maghrib, one hand on the sill, the other at her chest, looking out at the
//    road and the dark bamboo. On the counter at the left: the empty egg tray.
// =================================================================================================
const [RGA, RGB_] = SHOT_RANGE("regret");
const RG_MAK = { x: 410, y: 1730 }, RG_WIN = { x: 600, y: 520, w: 420, h: 580 };
function rgOutside(g: C2, p: Pal) {
  const { x, y, w, h } = RG_WIN;
  const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, K(p, "#b8a0b8", "#1a1838")); gr.addColorStop(0.55, K(p, "#f0a070", "#4a2a40")); gr.addColorStop(1, K(p, "#ffc880", "#6a3a3a")); g.fillStyle = gr; g.fillRect(x, y, w, h);
  crescent(g, p, x + 320, y + 110, 12, K(p, "#c4a4b0", "#22203e"), 0.6);
  cloudStreaks(g, p, 3, y + 180, 40, 61, "rgba(200,110,90,0.5)", "rgba(90,40,60,0.6)");
  const dk = K(p, "#2a1e1a", "#05060c");
  // road + bamboo clump far, coconut palms, power line, neighbour house
  g.fillStyle = dk; g.beginPath(); g.moveTo(x, y + h - 120); for (let k = 0; k <= 20; k++) g.lineTo(x + (k / 20) * w, y + h - 120 - 30 * hs(k, 5)); g.lineTo(x + w, y + h); g.lineTo(x, y + h); g.closePath(); g.fill();
  for (let k = 0; k < 9; k++) { const bx = x + 250 + k * 10, a = (k / 8 - 0.5) * 0.9; g.strokeStyle = dk; g.lineWidth = 3; g.beginPath(); g.moveTo(x + 290, y + h - 120); g.quadraticCurveTo(bx + Math.sin(a) * 60, y + h - 260, x + 290 + Math.sin(a) * 140, y + h - 120 - Math.cos(a) * 250); g.stroke(); }
  bush(g, p, x + 290, y + h - 118, 260, 200, 71, dk, 0);
  kelapa(g, x + 70, y + h - 110, 300, 93, dk, 0, 0.12); kelapa(g, x + 400, y + h - 100, 260, 94, dk, 0, 0.1);
  g.strokeStyle = dk; g.lineWidth = 1.5; wire(g, [x - 10, y + 230], [x + w + 10, y + 210], 30); wire(g, [x - 10, y + 250], [x + w + 10, y + 232], 30);
  g.fillStyle = dk; g.fillRect(x + 140, y + h - 190, 110, 70); g.beginPath(); g.moveTo(x + 130, y + h - 190); g.lineTo(x + 195, y + h - 240); g.lineTo(x + 260, y + h - 190); g.fill();
}
function rgRoom(g: C2, p: Pal) {
  const { x, y, w, h } = RG_WIN;
  // wall: cement half wall with tiles below, plank above
  g.fillStyle = K(p, "#c8bc9c", "#0b1120"); g.fillRect(-PAD, -PAD, W + 2 * PAD, H + 2 * PAD);
  g.strokeStyle = K(p, "rgba(60,50,30,0.3)", "rgba(0,0,0,0.5)"); g.lineWidth = 1.5; for (let yy = 0; yy < 1100; yy += 36) { g.beginPath(); g.moveTo(-PAD, yy); g.lineTo(W + PAD, yy); g.stroke(); }
  g.fillStyle = K(p, "#d8d4c4", "#0e1424"); g.fillRect(-PAD, 1100, W + 2 * PAD, 560);
  g.strokeStyle = K(p, "rgba(60,60,50,0.3)", "rgba(0,0,0,0.45)"); g.lineWidth = 1; for (let yy = 1100; yy < 1660; yy += 46) { g.beginPath(); g.moveTo(-PAD, yy); g.lineTo(W + PAD, yy); g.stroke(); } for (let xx = -PAD; xx < W + PAD; xx += 46) { g.beginPath(); g.moveTo(xx, 1100); g.lineTo(xx, 1660); g.stroke(); }
  // floor
  const fl = g.createLinearGradient(0, 1650, 0, 1980); fl.addColorStop(0, K(p, "#9a8a70", "#090d18")); fl.addColorStop(1, K(p, "#7a6a52", "#04070d")); g.fillStyle = fl; g.fillRect(-PAD, 1650, W + 2 * PAD, 330);
  g.strokeStyle = K(p, "rgba(40,30,20,0.35)", "rgba(0,0,0,0.4)"); for (let k = -10; k <= 10; k++) { g.beginPath(); g.moveTo(540 + k * 90, 1650); g.lineTo(540 + k * 160, 1980); g.stroke(); } for (const yy of [1700, 1770, 1860]) { g.beginPath(); g.moveTo(-PAD, yy); g.lineTo(W + PAD, yy); g.stroke(); }
  // window opening + outside view
  rgOutside(g, p);
  // louvre glass slats (open, seen edge-on), frame, grille, mosquito net
  g.strokeStyle = K(p, "rgba(250,236,210,0.6)", "rgba(140,110,120,0.45)"); g.lineWidth = 5; for (let k = 1; k < 10; k++) { const yy = y + (k * h) / 10; g.beginPath(); g.moveTo(x + 8, yy); g.lineTo(x + w * 0.48, yy - 10); g.stroke(); }
  g.fillStyle = K(p, "#6a5034", "#0a0f1b"); g.fillRect(x + w * 0.48, y, 10, h);
  g.strokeStyle = K(p, "#2a2420", "#04070d"); g.lineWidth = 4; for (let k = 1; k < 6; k++) { g.beginPath(); g.moveTo(x + (k * w) / 6, y); g.lineTo(x + (k * w) / 6, y + h); g.stroke(); } g.beginPath(); g.moveTo(x, y + h * 0.5); g.lineTo(x + w, y + h * 0.5); g.stroke();
  g.strokeStyle = K(p, "rgba(30,30,30,0.12)", "rgba(0,0,0,0.25)"); g.lineWidth = 0.6; for (let xx = x + w * 0.5; xx < x + w; xx += 5) { g.beginPath(); g.moveTo(xx, y); g.lineTo(xx, y + h); g.stroke(); }
  g.fillStyle = K(p, "#7a5a3a", "#0a0f1b"); g.fillRect(x - 18, y - 18, w + 36, 18); g.fillRect(x - 18, y, 18, h); g.fillRect(x + w, y, 18, h);
  // sill (deep, cement) with a pandan pot + a small tin of salt
  g.fillStyle = K(p, "#b8ac94", "#121a2c"); g.fillRect(x - 30, y + h, w + 60, 22); g.strokeStyle = ink(p); g.lineWidth = 2; g.strokeRect(x - 30, y + h, w + 60, 22);
  { const px = x + w - 70, py = y + h; g.fillStyle = K(p, "#9a5a3a", "#0e1424"); g.beginPath(); g.moveTo(px - 26, py); g.lineTo(px - 32, py - 40); g.lineTo(px + 32, py - 40); g.lineTo(px + 26, py); g.closePath(); g.fill(); for (let k = 0; k < 9; k++) { g.strokeStyle = K(p, "#4e6a30", "#06101a"); g.lineWidth = 5; const a = -Math.PI / 2 + (k / 8 - 0.5) * 1.8; g.beginPath(); g.moveTo(px, py - 40); g.quadraticCurveTo(px + Math.cos(a) * 40, py - 40 + Math.sin(a) * 80, px + Math.cos(a) * 70, py - 40 + Math.sin(a) * 110 + 30); g.stroke(); } }
  // calendar, clock, utensils on hooks, light switch, shelf with jars
  { const cx = 260, cy = 330; g.fillStyle = K(p, "#f2ecdc", "#141c30"); g.beginPath(); g.arc(cx, cy, 52, 0, TAU); g.fill(); g.strokeStyle = ink(p); g.lineWidth = 6; g.stroke(); g.lineWidth = 2; for (let k = 0; k < 12; k++) { const a = (k / 12) * TAU; g.beginPath(); g.moveTo(cx + Math.cos(a) * 42, cy + Math.sin(a) * 42); g.lineTo(cx + Math.cos(a) * 47, cy + Math.sin(a) * 47); g.stroke(); } g.lineWidth = 5; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(-Math.PI / 2 + TAU * (7.2 / 12)) * 26, cy + Math.sin(-Math.PI / 2 + TAU * (7.2 / 12)) * 26); g.stroke(); g.lineWidth = 3.5; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(-Math.PI / 2 + TAU * 0.25) * 38, cy + Math.sin(-Math.PI / 2 + TAU * 0.25) * 38); g.stroke(); }
  { const x2 = 60, y2 = 470; g.fillStyle = K(p, "#efe8d6", "#121a2c"); g.fillRect(x2, y2, 110, 150); g.fillStyle = K(p, "#a84030", "#120a14"); g.fillRect(x2, y2, 110, 34); g.strokeStyle = K(p, "rgba(30,24,16,0.5)", "rgba(60,76,110,0.4)"); g.lineWidth = 1; for (let r = 0; r < 5; r++) for (let q = 0; q < 7; q++) g.strokeRect(x2 + 5 + q * 14.5, y2 + 42 + r * 20, 12, 16); }
  { g.fillStyle = K(p, "#6a4a2c", "#070b15"); g.fillRect(-PAD, 760, 520, 14); for (let k = 0; k < 6; k++) { g.fillStyle = K(p, ["#c8b890", "#a84030", "#e8e0d0", "#6a8a5a"][k % 4], "#121a2c"); g.fillRect(-40 + k * 70, 700, 44, 60); g.fillStyle = K(p, "#4a3a2a", "#05080f"); g.fillRect(-40 + k * 70, 694, 44, 10); } }
  g.strokeStyle = K(p, "#3a3630", "#04070d"); g.lineWidth = 3; for (let k = 0; k < 4; k++) { const hx = 210 + k * 50; g.beginPath(); g.moveTo(hx, 820); g.lineTo(hx, 836); g.stroke(); g.lineWidth = 5; g.beginPath(); g.moveTo(hx, 836); g.lineTo(hx, 920 + 10 * k); g.stroke(); g.lineWidth = 3; g.beginPath(); g.ellipse(hx, 930 + 10 * k, 12, 7, 0, 0, TAU); g.stroke(); }
  g.fillStyle = K(p, "#efe8d6", "#141c2e"); g.fillRect(540, 900, 22, 34); g.fillStyle = ink(p); g.fillRect(548, 908, 6, 10);
  // counter at the left: gas stove with a cold wok + sudip, cutting board with shallots + chilli + knife, rice cooker, Milo tin, THE EMPTY EGG TRAY
  { const top = 1080; g.fillStyle = K(p, "#a8a090", "#0e1526"); g.fillRect(-PAD, top, 520 + PAD, 22); g.fillStyle = K(p, "#7a5a3a", "#070b15"); g.fillRect(-PAD, top + 22, 500 + PAD, 600); g.strokeStyle = ink(p); g.lineWidth = 2; for (let k = 0; k < 3; k++) g.strokeRect(-40 + k * 170, top + 50, 150, 500); g.fillStyle = K(p, "#c8b890", "#141c2e"); for (let k = 0; k < 3; k++) g.fillRect(60 + k * 170, top + 280, 10, 40);
    g.fillStyle = K(p, "#3a3a3a", "#05070d"); g.fillRect(-PAD, top - 26, 200, 26); g.fillStyle = K(p, "#1a1a1a", "#03050a"); g.beginPath(); g.ellipse(-60, top - 30, 70, 12, 0, 0, TAU); g.fill(); g.beginPath(); g.ellipse(-60, top - 40, 90, 34, 0, 0, Math.PI); g.fill(); g.strokeStyle = K(p, "#5a4a3a", "#05080f"); g.lineWidth = 5; g.beginPath(); g.moveTo(-20, top - 48); g.lineTo(60, top - 140); g.stroke();
    g.fillStyle = K(p, "#c8a878", "#121a2c"); g.fillRect(270, top - 10, 180, 10); for (let k = 0; k < 6; k++) { g.fillStyle = K(p, "#a84a6a", "#140c1a"); g.beginPath(); g.ellipse(300 + k * 16, top - 16, 7, 6, 0, 0, TAU); g.fill(); } for (let k = 0; k < 3; k++) { g.strokeStyle = K(p, "#b02a1a", "#1a0c14"); g.lineWidth = 5; g.beginPath(); g.moveTo(400 + k * 10, top - 14); g.quadraticCurveTo(410 + k * 10, top - 22, 430 + k * 8, top - 18); g.stroke(); } g.fillStyle = K(p, "#c8c0b0", "#1a2238"); g.fillRect(380, top - 14, 60, 4);
    g.fillStyle = K(p, "#e8e4da", "#141c30"); g.beginPath(); g.ellipse(-110, top - 140, 0, 0, 0, 0, TAU); g.fill(); }
  { const tx = 110, ty = 1080; // the egg tray: 30 cups, all empty, seen at an angle
    g.fillStyle = K(p, "#c8b8a0", "#18203a"); g.beginPath(); g.moveTo(tx - 110, ty); g.lineTo(tx + 90, ty); g.lineTo(tx + 130, ty - 46); g.lineTo(tx - 70, ty - 46); g.closePath(); g.fill(); g.strokeStyle = ink(p); g.lineWidth = 2; g.stroke();
    for (let r = 0; r < 5; r++) for (let q = 0; q < 6; q++) { const f = r / 5, cx = lerp(tx - 92, tx - 56, f) + q * 32, cy = ty - 6 - r * 9; g.fillStyle = K(p, "#9a8a72", "#0c1222"); g.beginPath(); g.ellipse(cx, cy, 12, 4, 0, 0, TAU); g.fill(); if (lit(p)) { g.strokeStyle = "rgba(255,250,236,0.5)"; g.lineWidth = 1; g.beginPath(); g.ellipse(cx, cy - 1, 12, 4, 0, Math.PI, 0); g.stroke(); } } }
  { const rx = -120, ry = 1080; g.fillStyle = K(p, "#efe8da", "#141c30"); g.fillRect(rx + 140, ry - 90, 0, 0); }
  { const mx = 230, my = 1080; g.fillStyle = K(p, "#3a6a3a", "#0a1420"); g.fillRect(mx + 60, my - 70, 40, 70); g.fillStyle = K(p, "#e8e0c8", "#18203a"); g.fillRect(mx + 60, my - 52, 40, 18); g.fillStyle = K(p, "#2a2a2a", "#04060c"); g.fillRect(mx + 58, my - 76, 44, 8); }
}
function drawRegret(c: C2, p: Pal, _u: number, t: number, L: LayerFn) {
  const s = t - RGA, bz = breeze(t), cr = cricketsOn(t);
  L(0.95); full(c, p, "rg-room", (g) => rgRoom(g, p), 0.75);
  // outside life through the window: flying foxes, birds to roost, the street lamp coming on far away
  c.save(); c.beginPath(); c.rect(RG_WIN.x, RG_WIN.y, RG_WIN.w, RG_WIN.h); c.clip();
  for (let k = 0; k < 3; k++) { const q = (s * 0.06 + k * 0.33) % 1; bat(c, p, lerp(RG_WIN.x - 40, RG_WIN.x + RG_WIN.w + 40, q), RG_WIN.y + 160 + 30 * k + 8 * Math.sin(q * 6), 0.9, t, k); }
  for (let k = 0; k < 5; k++) perched(c, p, RG_WIN.x + 80 + k * 60, RG_WIN.y + 234 + 10 * Math.sin(k), 0.6, t, k + 3);
  { const lx = RG_WIN.x + 360, ly = RG_WIN.y + RG_WIN.h - 200, on = move(t, RGA + 0.8, RGA + 2.2, 0, 1); c.fillStyle = K(p, "#2a1e1a", "#05060c"); c.fillRect(lx, ly, 3, 90); c.fillRect(lx - 14, ly, 18, 3); c.fillStyle = `rgba(255,220,150,${0.3 + 0.7 * on})`; c.fillRect(lx - 16, ly + 2, 8, 4); glow(c, p, lx - 12, ly + 6, 40, "255,200,120", 0.5 * on); }
  c.restore();
  // curtain breathing in the breeze at the window's left
  { const b = 0.5 + 0.5 * Math.sin(t * 0.6); c.fillStyle = K(p, "#d8a878", "#141a2c"); c.beginPath(); c.moveTo(RG_WIN.x - 10, RG_WIN.y - 10); c.lineTo(RG_WIN.x + 70, RG_WIN.y - 10); c.quadraticCurveTo(RG_WIN.x + 70 + 20 * b * bz, RG_WIN.y + 300, RG_WIN.x + 60 + 30 * b * bz, RG_WIN.y + 520); c.lineTo(RG_WIN.x - 6, RG_WIN.y + 520); c.closePath(); c.fill(); if (lit(p)) { c.strokeStyle = "rgba(90,50,20,0.4)"; c.lineWidth = 2; for (let k = 0; k < 4; k++) { c.beginPath(); c.moveTo(RG_WIN.x + 4 + k * 16, RG_WIN.y - 6); c.quadraticCurveTo(RG_WIN.x + 8 + k * 16 + 10 * b, RG_WIN.y + 300, RG_WIN.x + 6 + k * 15 + 22 * b * bz, RG_WIN.y + 516); c.stroke(); } } }
  // rice cooker with its red "warm" light, a moth on the glass, a cicak on the frame, ants on the counter edge
  { const x = 450, y = 1080; c.fillStyle = K(p, "#e8e4da", "#141c30"); c.beginPath(); c.ellipse(x, y - 44, 44, 40, 0, Math.PI, 0); c.fill(); c.fillRect(x - 44, y - 44, 88, 44); c.strokeStyle = ink(p); c.lineWidth = 2; c.strokeRect(x - 44, y - 44, 88, 44); c.fillStyle = `rgba(255,60,40,${0.75 + 0.2 * Math.sin(t * 0.8)})`; c.beginPath(); c.arc(x + 20, y - 22, 3.5, 0, TAU); c.fill(); glow(c, p, x + 20, y - 22, 16, "255,60,40", 0.6); }
  moth(c, p, RG_WIN.x + 300 + 3 * Math.sin(t * 0.4), RG_WIN.y + 420, 1.1, t * 0.15, 3);
  cicak(c, p, RG_WIN.x + RG_WIN.w + 10, RG_WIN.y + 200 + 6 * Math.sin(s * 0.4), 1.6, 0.05, t);
  ants(c, p, 260, 1078, 20, 1078, 14, t, 0.02);
  c.fillStyle = ink(p); for (let k = 0; k < 6; k++) c.fillRect(RG_WIN.x + 520 * hs(k, 2) * 0.8, RG_WIN.y + hs(k, 3) * 500, 2, 2 + cr);
  // MAK: medium, at the window, hand on the sill, the other hand at her chest, looking out
  L(1);
  const h = MED, look = 0.06 * Math.sin(s * 0.5);
  mak(c, p, RG_MAK.x, RG_MAK.y, h, p.fig, { dir: 1, head: -0.06 + look * 0.3, gaze: 0.2, reachF: [RG_WIN.x + 18, RG_WIN.y + RG_WIN.h - 16], gripF: "open", curlF: 0.35, reachB: [RG_MAK.x + 0.12 * h, RG_MAK.y - 0.69 * h], gripB: "fist", idle: { t, seed: 4, amount: 0.25 } }, { t, act: "window", seed: 4 });
  // near: a hanging kain lap and the corner of the dish rack, blurred
  L(1.5); c.save(); c.filter = "blur(7px)"; c.fillStyle = K(p, "#3a2e22", "#02040a"); c.fillRect(960, 1300, 200, 700); c.strokeStyle = c.fillStyle; c.lineWidth = 10; for (let k = 0; k < 5; k++) { c.beginPath(); c.moveTo(980 + k * 30, 1300); c.lineTo(980 + k * 30, 1200); c.stroke(); } c.restore(); c.filter = "none";
}
function regretLights(t: number): Light[] {
  const s = t - RGA;
  return [
    { k: "spot", x: RG_WIN.x + RG_WIN.w * 0.55, y: RG_WIN.y + RG_WIN.h * 0.6, r: 760, i: 0.8, col: DUSK },
    { k: "spot", x: RG_MAK.x + 0.1 * MED, y: RG_MAK.y - 0.88 * MED, r: 300, i: 0.35, col: DUSK },
    { k: "spot", x: 120, y: 1060, r: 260, i: 0.35 + 0.03 * Math.sin(s), col: DUSK },
    { k: "spot", x: 470, y: 1058, r: 50, i: 0.4, col: EMBER },
  ];
}

// =================================================================================================
// 6. MAGHRIB (66.05-69.25): from the house verandah: the kampung road running to the river, the bamboo clump dark against the orange sky.
//    Nobody on the road. A street lamp comes on at [waktuMaghrib]. Slow push toward the bamboo; the engine smashes at [smash].
// =================================================================================================
const [MGA, MGB] = SHOT_RANGE("maghrib");
const M_WM = CUE("waktuMaghrib");
const MG_VP: P2 = [560, 1010];
const MG_POLES: [number, number, number][] = [[960, 1420, 900], [800, 1170, 430], [710, 1080, 230], [660, 1042, 140], [628, 1026, 90]];
function mgSky(g: C2, p: Pal) {
  const gr = g.createLinearGradient(0, -PAD, 0, 1040); gr.addColorStop(0, K(p, "#8a7aa0", "#0c0c24")); gr.addColorStop(0.45, K(p, "#d88aa0", "#2a1a3a")); gr.addColorStop(0.75, K(p, "#f8a06a", "#5a2a3a")); gr.addColorStop(1, K(p, "#ffd08a", "#8a4a3a"));
  g.fillStyle = gr; g.fillRect(-PAD, -PAD, W + 2 * PAD, 1200 + PAD);
  crescent(g, p, 820, 560, 16, K(p, "#c88aa0", "#2a1a38"), 0.8);
  stars(g, p, 30, 420, 91);
  cloudStreaks(g, p, 8, 640, 40, 77, "rgba(220,110,80,0.5)", "rgba(110,40,60,0.6)");
}
function mgFar(g: C2, p: Pal) {
  const dk = K(p, "#2a1e1a", "#05060c"), dk2 = K(p, "#4a3028", "#0a0a16");
  canopyBand(g, 1016, 60, 81, dk2);
  // the bamboo clump at the end of the road by the river: a fan of thin arching culms + leaf sprays, dark against the sky (no solid mass)
  for (let k = 0; k < 44; k++) {
    const a = (k / 43 - 0.5) * 1.5 + (hs(k, 1) - 0.5) * 0.12, L2 = 200 + 190 * hs(k, 2) * (1 - 0.4 * Math.abs(a)), bx = 640 + (hs(k, 6) - 0.5) * 50;
    const ex = bx + Math.sin(a) * L2 * 0.95 + Math.sign(a) * 30 * hs(k, 7), ey = 1012 - Math.cos(a) * L2 + 40 * Math.abs(a);
    g.strokeStyle = dk; g.lineWidth = 1.5 + 2.5 * hs(k, 3); g.beginPath(); g.moveTo(bx, 1012); g.quadraticCurveTo(bx + Math.sin(a) * L2 * 0.35, 1012 - L2 * 0.65, ex, ey); g.stroke();
    for (let j = 0; j < 3; j++) bLeaves(g, p, lerp(bx, ex, 0.6 + 0.2 * j), lerp(1012, ey, 0.6 + 0.2 * j) - 10, 0.75, 1.2 + a + 0.4 * (j - 1), 0, k * 5 + j + 500, dk);
  }
  g.fillStyle = dk; g.beginPath(); g.ellipse(640, 1010, 70, 14, 0, Math.PI, 0); g.fill();
  for (let k = 0; k < 6; k++) kelapa(g, 80 + k * 170 + 30 * hs(k, 4), 1016, 180 + 60 * hs(k, 5), 200 + k, dk2, 0, 0.12);
  g.fillStyle = K(p, "#ffd8a0", "#8a5040"); g.fillRect(590, 1008, 120, 5); // river glint behind the clump
}
function mgRoad(g: C2, p: Pal) {
  const dk = K(p, "#2a1e1a", "#05060c");
  const gg = g.createLinearGradient(0, 1010, 0, 1980); gg.addColorStop(0, K(p, "#6a5040", "#120c18")); gg.addColorStop(1, K(p, "#3a2a20", "#05060c")); g.fillStyle = gg; g.fillRect(-PAD, 1010, W + 2 * PAD, 980);
  // road (tar, patched) to the vanishing point, longkang drains both sides reflecting the sky
  g.fillStyle = K(p, "#5a4a42", "#0c0a16"); g.beginPath(); g.moveTo(MG_VP[0] - 14, MG_VP[1]); g.lineTo(MG_VP[0] + 14, MG_VP[1]); g.lineTo(1000, 1980); g.lineTo(60, 1980); g.closePath(); g.fill();
  g.strokeStyle = K(p, "rgba(255,220,170,0.4)", "rgba(140,80,80,0.35)"); g.lineWidth = 2; g.beginPath(); g.moveTo(MG_VP[0] - 14, MG_VP[1]); g.lineTo(60, 1980); g.moveTo(MG_VP[0] + 14, MG_VP[1]); g.lineTo(1000, 1980); g.stroke();
  for (let k = 0; k < 14; k++) { const f = Math.pow(hs(k, 3), 1.4), y = lerp(MG_VP[1], 1900, f), half = lerp(14, 470, f), x = MG_VP[0] + (hs(k, 4) - 0.5) * half * 1.4; g.fillStyle = K(p, "rgba(40,30,26,0.4)", "rgba(0,0,0,0.3)"); g.beginPath(); g.ellipse(x, y, 10 + 60 * f, 3 + 14 * f, 0, 0, TAU); g.fill(); }
  for (const sd of [-1, 1]) { g.fillStyle = K(p, "#f0a870", "#4a2a34"); g.beginPath(); g.moveTo(MG_VP[0] + sd * 18, MG_VP[1]); g.lineTo(MG_VP[0] + sd * 22, MG_VP[1]); g.lineTo(540 + sd * 560, 1980); g.lineTo(540 + sd * 500, 1980); g.closePath(); g.fill(); }
  // left: stilt houses receding (warm windows painted live), fences; right: banana, bougainvillea hedge
  rumah(g, p, -40, 1250, 34, 11); rumah(g, p, 250, 1080, 12, 12, { kitchen: false }); rumah(g, p, 420, 1036, 5, 13, { kitchen: false });
  pisang(g, p, 900, 1300, 360, 14, dk); pisang(g, p, 760, 1120, 160, 15, dk);
  bush(g, p, 920, 1460, 360, 180, 85, dk, 0.2); g.fillStyle = K(p, "#c83a6a", "#2a0c22"); for (let k = 0; k < 40; k++) { g.beginPath(); g.arc(780 + hs(k, 5) * 300, 1350 + hs(k, 6) * 100, 4, 0, TAU); g.fill(); }
  kelapa(g, 1040, 1440, 900, 16, dk, 0, 0.12); kelapa(g, 160, 1110, 420, 17, dk, 0, 0.1);
  for (const [x, y, h] of MG_POLES) powerPole(g, p, x, y, h);
  g.strokeStyle = dk; g.lineWidth = 1.6; for (let k = 0; k < MG_POLES.length - 1; k++) { const [x0, y0, h0] = MG_POLES[k], [x1, y1, h1] = MG_POLES[k + 1]; for (const dx of [-0.07, 0, 0.07]) wire(g, [x0 + dx * h0, y0 - 0.955 * h0], [x1 + dx * h1, y1 - 0.955 * h1], 20 * (h0 / 900)); }
  // street lamp arm on the second pole (bulb painted live)
  { const [x, y, h] = MG_POLES[1]; g.strokeStyle = dk; g.lineWidth = 4; g.beginPath(); g.moveTo(x, y - 0.8 * h); g.quadraticCurveTo(x - 30, y - 0.86 * h, x - 60, y - 0.84 * h); g.stroke(); }
  // signboard at the junction (kedai runcit, crisp + correctly spelled)
  { const x = 330, y = 1130; g.fillStyle = dk; g.fillRect(x + 6, y - 60, 4, 60); g.fillRect(x + 70, y - 60, 4, 60); g.fillStyle = K(p, "#e8e0c8", "#1a1424"); g.fillRect(x - 10, y - 92, 100, 36); g.strokeStyle = dk; g.lineWidth = 2; g.strokeRect(x - 10, y - 92, 100, 36); g.fillStyle = K(p, "#2a2420", "#06060c"); g.font = "bold 14px sans-serif"; g.textAlign = "center"; g.fillText("KEDAI RUNCIT", x + 40, y - 70); g.font = "10px sans-serif"; g.fillText("100 M", x + 40, y - 59); }
}
function mgNear(g: C2, p: Pal) {
  // verandah floor planks + the top of the concrete stairs + a pair of selipar, a potted plant at the post
  const dk = K(p, "#2a1e16", "#03040a");
  g.fillStyle = K(p, "#6a4a30", "#07080f"); g.fillRect(-PAD, 1760, W + 2 * PAD, 260);
  g.strokeStyle = K(p, "rgba(30,20,10,0.6)", "rgba(0,0,0,0.6)"); g.lineWidth = 2; for (let k = 0; k < 6; k++) { g.beginPath(); g.moveTo(-PAD, 1770 + k * 34); g.lineTo(W + PAD, 1770 + k * 34); g.stroke(); }
  g.fillStyle = K(p, "#a89a88", "#120e18"); g.fillRect(380, 1762, 320, 20);
  for (const dx of [-24, 24]) { g.fillStyle = K(p, "#3a5a8a", "#0a0c18"); g.beginPath(); g.ellipse(540 + dx, 1840, 18, 44, 0.05 * dx, 0, TAU); g.fill(); g.strokeStyle = K(p, "#e8e0d0", "#2a2434"); g.lineWidth = 3; g.beginPath(); g.moveTo(540 + dx - 12, 1830); g.lineTo(540 + dx, 1816); g.lineTo(540 + dx + 12, 1830); g.stroke(); }
  g.fillStyle = dk; g.fillRect(-PAD, 1200, 60 + PAD, 800); g.fillRect(1030, 1200, 60 + PAD, 800); g.fillRect(-PAD, 1700, W + 2 * PAD, 18);
  g.fillStyle = K(p, "#8a4a30", "#0c0810"); g.beginPath(); g.moveTo(870, 1760); g.lineTo(860, 1690); g.lineTo(960, 1690); g.lineTo(950, 1760); g.closePath(); g.fill();
  for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + (k / 9 - 0.5) * 2.2; g.strokeStyle = dk; g.lineWidth = 6; g.beginPath(); g.moveTo(910, 1690); g.quadraticCurveTo(910 + Math.cos(a) * 60, 1690 + Math.sin(a) * 90, 910 + Math.cos(a) * 110, 1690 + Math.sin(a) * 110 + 40); g.stroke(); }
}
function mgView(t: number) { return { z: move(t, MGA, MGB, 1.0, 1.12) }; }
function drawMaghrib(c: C2, p: Pal, _u: number, t: number, L: LayerFn) {
  const s = t - MGA, cr = cricketsOn(t), mi = mist(t), lamp = move(t, M_WM + 0.1, M_WM + 1.0, 0, 1), V = mgView(t);
  const LZ = (d: number, f: number) => { L(d); const k = 1 + (V.z - 1) * f; c.translate(MG_VP[0], MG_VP[1]); c.scale(k, k); c.translate(-MG_VP[0], -MG_VP[1]); };
  LZ(0.4, 0.3); full(c, p, "mg-sky", (g) => mgSky(g, p), 0.6);
  for (let k = 0; k < 4; k++) { const q = (s * 0.05 + k * 0.25) % 1; bat(c, p, lerp(1140, -80, q), 380 + 80 * k + 30 * Math.sin(q * 5 + k), 1.4 - 0.2 * k, t * 0.6, k); }
  for (let k = 0; k < 7; k++) { const q = (s * 0.04 + 0.1) % 1; bird(c, p, lerp(-60, 900, q) + (k % 3) * 22 - k * 8, 300 + Math.abs(k - 3) * 14 + 6 * Math.sin(t + k), 8, t * 5 + k, K(p, "#3a2228", "#05060c")); }
  LZ(0.75, 0.75); layer(c, p, "mg-far", -PAD, 560, W + 2 * PAD, 480, 1, (g) => mgFar(g, p));
  fogBand(c, p, 1010, 40, 0.6 * mi, t, 5);
  LZ(1, 1); layer(c, p, "mg-road", -PAD, 760, W + 2 * PAD, 1240, 1, (g) => mgRoad(g, p));
  // warm windows (houses still lit for maghrib), the street lamp eases on, birds on the wires, chickens heading under a house, a cat on the road edge
  for (const [x, y, sc] of [[-40, 1250, 34], [250, 1080, 12]] as [number, number, number][]) for (const [wx, wy, ww, wh] of rumahWins(x, y, sc).slice(0, 2)) { c.fillStyle = K(p, "rgba(255,226,160,0.95)", "rgba(255,190,110,0.85)"); c.fillRect(wx, wy, ww, wh); c.fillStyle = K(p, "#2a2016", "#05070c"); for (let k = 1; k < 4; k++) c.fillRect(wx, wy + (k * wh) / 4, ww, 1.5); glow(c, p, wx + ww / 2, wy + wh / 2, ww * 1.4, "255,190,110", 0.4); }
  { const [x, y, h] = MG_POLES[1], bx = x - 60, by = y - 0.84 * h + 6; c.fillStyle = `rgba(255,${200 + 40 * lamp},${140 + 60 * lamp},${0.25 + 0.75 * lamp})`; c.beginPath(); c.ellipse(bx, by, 10, 5, 0, 0, TAU); c.fill(); glow(c, p, bx, by + 10, 90, "255,210,150", 0.55 * lamp); }
  { const [x0, y0, h0] = MG_POLES[0], [x1, y1, h1] = MG_POLES[1]; for (let k = 0; k < 6; k++) { const q = wireAt([x0, y0 - 0.955 * h0], [x1, y1 - 0.955 * h1], 20, 0.25 + k * 0.1); perched(c, p, q[0], q[1], 0.9, t, k + 11, k % 2 ? 1 : -1); } }
  for (let k = 0; k < 3; k++) { const x = 300 + k * 34 - 3 * s, y = 1290 + k * 6, pk = Math.max(0, Math.sin(t * 1.6 + k * 2)); c.fillStyle = K(p, ["#e8e0d0", "#a85a30", "#2a2420"][k], "#0a0810"); c.beginPath(); c.ellipse(x, y - 14, 15, 11, 0, 0, TAU); c.fill(); c.beginPath(); c.arc(x - 13, y - 22 + 8 * pk, 6, 0, TAU); c.fill(); c.fillStyle = K(p, "#c83a2a", "#2a0c14"); c.fillRect(x - 15, y - 31 + 8 * pk, 5, 4); c.strokeStyle = ink(p); c.lineWidth = 2; c.beginPath(); c.moveTo(x - 3, y - 4); c.lineTo(x - 4, y + 4); c.moveTo(x + 3, y - 4); c.lineTo(x + 4, y + 4); c.stroke(); }
  { const x = 720, y = 1330; c.fillStyle = K(p, "#2a2420", "#04050a"); c.beginPath(); c.ellipse(x, y - 16, 14, 18, 0, 0, TAU); c.fill(); c.beginPath(); c.arc(x + 2, y - 40, 10, 0, TAU); c.fill(); c.beginPath(); c.moveTo(x - 6, y - 46); c.lineTo(x - 4, y - 56); c.lineTo(x + 2, y - 48); c.moveTo(x + 6, y - 48); c.lineTo(x + 10, y - 56); c.lineTo(x + 11, y - 44); c.fill(); c.strokeStyle = c.fillStyle; c.lineWidth = 4; c.beginPath(); c.moveTo(x + 12, y - 4); c.quadraticCurveTo(x + 32, y - 2, x + 30 + 6 * Math.sin(t * 0.9), y - 22); c.stroke(); }
  // fireflies starting in the hedge, gnats over the drain, moths at the lamp
  for (let k = 0; k < 10; k++) firefly(c, p, 780 + hs(k, 7) * 280, 1300 + hs(k, 8) * 160, t, k + 40, 0.4 + 0.6 * cr);
  gnats(c, p, 260, 1520, 40, 14, t, 9);
  for (let k = 0; k < 2; k++) { const a = t * 1.5 + k * 3, [x, y, h] = MG_POLES[1]; moth(c, p, x - 60 + Math.cos(a) * 20, y - 0.84 * h + 14 + Math.sin(a * 1.3) * 10, 0.6 * lamp + 0.01, t, k); }
  fogBand(c, p, 1120, 50, 0.45 * mi, t, 9);
  LZ(1.4, 1.2); layer(c, p, "mg-near", -PAD, 1180, W + 2 * PAD, 840, 1, (g) => mgNear(g, p));
}
function maghribLights(t: number): Light[] {
  const lamp = move(t, M_WM + 0.1, M_WM + 1.0, 0, 1), [x, y, h] = MG_POLES[1];
  return [
    { k: "spot", x: 600, y: 960, r: 1150, i: 0.78, col: DUSK },
    { k: "spot", x: 540, y: 200, r: 900, i: 0.3, col: [255, 140, 150] },
    { k: "spot", x: x - 60, y: y - 0.84 * h + 60, r: 260, i: 0.45 * lamp, col: WARM },
    { k: "spot", x: 120, y: 1180, r: 240, i: 0.35, col: WARM },
  ];
}

// =================================================================================================
// 7. END (69.25-72.0): black (the engine draws the stamp + credits).
// =================================================================================================
const [ENA, ENB] = SHOT_RANGE("end");

// ================================================================= export
const mk = (name: string, draw: Shot["draw"], lights: Shot["lights"], amb: Shot["amb"], camF: Shot["cam"], extra: Partial<Shot> = {}): Shot => { const [a, b] = SHOT_RANGE(name); return { name, a, b, draw, lights, amb, cam: camF, ...extra }; };
export const SHOTS_B: Shot[] = [
  mk("azan", drawAzan, azanLights, () => 0.1, (_u, t) => {
    const a = move(t, AZA, A_NAM, 0, 1), b = move(t, A_NAM + 0.3, AZB, 0, 1);
    return { z: lerp(1.05, 1.1, a) + 0.2 * b, cx: lerp(540, 520, a) + 120 * b, cy: lerp(960, 990, a) + 20 * b, rot: 0 };
  }, { dust: 0.4 }),
  mk("empty", drawEmpty, emptyLights, () => 0.08, (_u, t) => ({ z: move(t, EMA, EMB, 1.08, 1.17) + 0.006 * heartPulse(t), cx: move(t, EMA, EMB, 560, 590), cy: move(t, EMA, EMB, 1000, 1010), rot: 0 }), { dust: 0.5 }),
  mk("nights", drawNights, nightsLights, (_u, t) => (t < N_OK ? 0.2 : 0.55), (_u, t) => t < N_OK
    ? { z: move(t, NIA, N_OK, 1.06, 1.12), cx: 560, cy: move(t, NIA, N_OK, 1000, 1020), rot: 0 }
    : { z: move(t, N_OK, NIB, 1.06, 1.1), cx: move(t, N_OK, NIB, 520, 560), cy: 990, rot: 0 }, { dust: 0.3 }),
  mk("found", drawFound, foundLights, () => 0.42, (_u, t) => t < F_TJ
    ? { z: move(t, FOA, F_TJ, 1.06, 1.12), cx: move(t, FOA, F_TJ, 560, 590), cy: 1010, rot: 0 }
    : { z: 1.08, cx: 540, cy: 1000, rot: 0 }, { dust: 0.6 }),
  mk("regret", drawRegret, regretLights, () => 0.14, (_u, t) => ({ z: move(t, RGA, RGB_, 1.05, 1.1), cx: move(t, RGA, RGB_, 560, 580), cy: move(t, RGA, RGB_, 990, 960), rot: 0 }), { dust: 0.4 }),
  mk("maghrib", drawMaghrib, maghribLights, () => 0.3, () => ({ z: 1.05, cx: 540, cy: 960, rot: 0 })),
  mk("end", (c) => { c.fillStyle = "#000"; c.fillRect(-W, -H, 3 * W, 3 * H); }, () => [], () => 0, () => ({ z: 1.05, cx: W / 2, cy: H / 2, rot: 0 })),
];
void ENA; void ENB; void walkPhase; void NOON;
