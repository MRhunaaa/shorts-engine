// Horror10 "Batu Putih" shots B: search, found, survive, voices, question, end (true story, documentary; calm, smooth, synced).
// Two passes (dark navy / lit woodcut paper) x light map. Static scenery is painted ONCE per pass (and per resolution) into module-level
// offscreen canvases (2 most recent shot groups kept); only living details are drawn per frame. Deterministic: hash() seeds only.
// Times only via CUE / SHOT_RANGE / walkPhase / breathPhase / heartPulse / cricketsOn / mist. People + props from ./cast (sizes via sizeFor).
// voices + question: NO figure or creature other than Jaslinda herself (she said there was no mystical disturbance); the fear is the empty fog.
import { C2, Pal } from "../horror1/paint";
import {
  Shot, Light, RGB, SHOT_RANGE, CUE, W, H, MOON, TORCH, WARM, DUSK, HEADLAMP, CLOUD, HELI, NOON,
  move, settle, walkPhase, breathPhase, heartPulse, cricketsOn, breeze, flick, mist, win,
} from "./types";
import { lit, fogBand, hash, clamp, lerp, cuts } from "./kit";
import { jaslinda, plasticBag, periukKera, penyelamat, penduduk, sizeFor, walkDistance, headlampOf, SidePose, Joints } from "./cast";

const TAU = Math.PI * 2;
type P2 = [number, number];
type LayerFn = (d: number) => void;
const K = (p: Pal, l: string, d: string) => (lit(p) ? l : d);
const ink = (p: Pal) => (lit(p) ? p.ink : "#04070d");
const hs = (i: number, s = 0) => hash(i * 12.9898 + s * 78.233);
const lerp2 = (a: P2, b: P2, f: number): P2 => [lerp(a[0], b[0], f), lerp(a[1], b[1], f)];
const PAD = 160;
const ADULT = sizeFor("adult", "wide"), MED = sizeFor("adult", "medium");
const COOL: RGB = [205, 220, 255], LAMP: RGB = [255, 200, 140], TARP: RGB = [255, 150, 90];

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
/** glow only in the dark pass (the lit pass gets its glow from the light map) */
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
/** depth foliage colours 0 (near, darkest) .. 4 (far, palest) */
const DF = (p: Pal, k: number) => lit(p) ? ["#1c160e", "#3a3324", "#5e5644", "#837c68", "#a9a28c"][k] : ["#03050a", "#060a13", "#0a101d", "#0e1628", "#131d33"][k];
const LEAF = (p: Pal, k = 0) => K(p, ["#3e4628", "#4e5832", "#2e361e", "#5a6038"][k % 4], ["#050a13", "#07101c", "#040810", "#091222"][k % 4]);
const JC = new Map<string, { t: number; J: Joints }>();
const jset = (id: string, t: number, J: Joints) => JC.set(id, { t, J });
const jget = (id: string, t: number) => { const e = JC.get(id); return e && Math.abs(e.t - t) < 0.02 ? e.J : null; };
const shadowAt = (c: C2, p: Pal, x: number, y: number, w: number, h = w * 0.14) => { c.fillStyle = K(p, "rgba(40,24,12,0.32)", "rgba(0,0,0,0.45)"); c.beginPath(); c.ellipse(x, y + 1, w, h, 0, 0, TAU); c.fill(); };
const persp = (hz: number, y0: number, h0: number) => (y: number) => (h0 * (y - hz)) / (y0 - hz);

// ================================================================= rainforest kit (static, drawn into caches)
function tuft(c: C2, x: number, y: number, h: number, n: number, sway: number, col: string, seed = 0, lw = 2) {
  c.strokeStyle = col; c.lineCap = "round";
  for (let i = 0; i < n; i++) {
    const hh = h * (0.55 + 0.45 * hs(i, seed)), sp = (hs(i, seed + 1) - 0.5) * 1.1, bx = x + (i - n / 2) * 1.8;
    c.lineWidth = lw * (0.7 + 0.5 * hs(i, seed + 2)); c.beginPath(); c.moveTo(bx, y);
    c.quadraticCurveTo(bx + sp * hh * 0.3, y - hh * 0.6, bx + sp * hh * 0.7 + sway * hh, y - hh); c.stroke();
  }
}
function frond(c: C2, x: number, y: number, len: number, ang: number, droop: number, seed: number, col: string, o: { lw?: number; lf?: number; dry?: number } = {}) {
  const dx = Math.cos(ang), dy = Math.sin(ang);
  const x1 = x + dx * len * 0.55, y1 = y + dy * len * 0.55 - len * 0.12 * (1 - droop), x2 = x + dx * len, y2 = y + dy * len + droop * len * 0.55;
  const lw = o.lw ?? Math.max(1.2, len * 0.012), LF = o.lf ?? 0.2, n = Math.max(8, Math.round(len / 13)), dry = o.dry ?? 0;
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
      c.moveTo(px, py); c.quadraticCurveTo(px + cx * Lf * 0.6, py + cy * Lf * 0.6, px + cx * Lf, py + cy * Lf + Lf * 0.35);
    }
  }
  c.stroke();
}
function fern(c: C2, x: number, y: number, s: number, sway: number, seed: number, col: string) {
  for (let k = 0; k < 6; k++) { const a = -Math.PI / 2 + (k / 5 - 0.5) * 2.3 + sway * 0.12 * Math.sin(seed + k); frond(c, x, y, s * (0.6 + 0.4 * hs(k, seed)), a, 0.5, seed * 7 + k, col, { lf: 0.24, lw: Math.max(0.8, s * 0.02) }); }
}
/** tree fern: slim scaly trunk with a crown of long drooping fronds */
function treeFern(g: C2, p: Pal, x: number, y: number, h: number, seed: number, col: string, sway = 0) {
  const tx = x + (hs(seed, 2) - 0.5) * h * 0.15, ty = y - h;
  g.strokeStyle = col; g.lineWidth = Math.max(2, h * 0.035); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x, y - h * 0.5, tx, ty); g.stroke();
  if (lit(p)) { g.strokeStyle = "rgba(235,226,200,0.3)"; g.lineWidth = 1; for (let k = 1; k < 10; k++) { const yy = y - h * k / 10, xx = lerp(x, tx, k / 10); g.beginPath(); g.moveTo(xx - h * 0.015, yy); g.lineTo(xx + h * 0.015, yy - 3); g.stroke(); } }
  for (let k = 0; k < 9; k++) { const a = -Math.PI / 2 + (k / 8 - 0.5) * 3.4 + 0.05 * sway * Math.sin(seed + k); frond(g, tx, ty, h * (0.42 + 0.15 * hs(k, seed)), a, 0.75, seed * 11 + k, col, { lf: 0.17, lw: Math.max(1, h * 0.01) }); }
  g.fillStyle = col; g.beginPath(); g.arc(tx, ty, h * 0.025, 0, TAU); g.fill();
}
/** rattan: arching spiny frond with a hooked whip (cirrus) */
function rattan(g: C2, p: Pal, x: number, y: number, len: number, ang: number, seed: number, col: string) {
  frond(g, x, y, len, ang, 0.6, seed, col, { lf: 0.14, lw: Math.max(1, len * 0.01) });
  const ex = x + Math.cos(ang) * len, ey = y + Math.sin(ang) * len + 0.6 * len * 0.55;
  g.strokeStyle = col; g.lineWidth = 1.2; g.beginPath(); g.moveTo(ex, ey); g.quadraticCurveTo(ex + Math.cos(ang) * len * 0.3, ey + len * 0.1, ex + Math.cos(ang) * len * 0.45, ey + len * 0.3); g.stroke();
  for (let k = 1; k < 8; k++) { const f = k / 8, px = ex + Math.cos(ang) * len * 0.45 * f, py = ey + len * 0.3 * f * f; g.beginPath(); g.moveTo(px, py); g.lineTo(px - 3, py - 4); g.stroke(); }
  if (lit(p)) { g.strokeStyle = "rgba(40,30,16,0.6)"; for (let k = 1; k < 10; k++) { const f = k / 10, px = x + Math.cos(ang) * len * f, py = y + Math.sin(ang) * len * f + 0.6 * len * 0.55 * f * f; g.beginPath(); g.moveTo(px, py); g.lineTo(px + 2, py - 5); g.stroke(); } }
}
/** pandan / screw-pine: long strap leaves with drooping tips */
function pandan(g: C2, p: Pal, x: number, y: number, h: number, seed: number, col: string) {
  g.strokeStyle = col; g.lineCap = "round";
  for (let k = 0; k < 11; k++) {
    const a = -Math.PI / 2 + (k / 10 - 0.5) * 2.4, L = h * (0.6 + 0.4 * hs(k, seed)), ex = x + Math.cos(a) * L, ey = y + Math.sin(a) * L * 0.8;
    g.lineWidth = Math.max(2, h * 0.04); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * L * 0.6, y + Math.sin(a) * L * 0.75, ex, ey + L * 0.25 * Math.abs(Math.cos(a))); g.stroke();
    if (lit(p)) { g.strokeStyle = "rgba(240,232,206,0.35)"; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y - 2); g.quadraticCurveTo(x + Math.cos(a) * L * 0.6, y + Math.sin(a) * L * 0.75 - 2, ex, ey + L * 0.25 * Math.abs(Math.cos(a)) - 2); g.stroke(); g.strokeStyle = col; }
  }
}
/** wild ginger: leafy stems + low cone blooms (muted pink; red is reserved for beats) */
function ginger(g: C2, p: Pal, x: number, y: number, h: number, seed: number) {
  const col = LEAF(p, seed);
  for (let s = 0; s < 4; s++) {
    const bx = x + (s - 1.5) * h * 0.12, hh = h * (0.7 + 0.3 * hs(s, seed)), lean = (hs(s, seed + 1) - 0.5) * 0.3;
    g.strokeStyle = col; g.lineWidth = Math.max(1.4, h * 0.02); g.beginPath(); g.moveTo(bx, y); g.lineTo(bx + lean * hh, y - hh); g.stroke();
    for (let k = 1; k < 7; k++) { const f = k / 7, px = bx + lean * hh * f, py = y - hh * f, sd = k % 2 ? 1 : -1, L = h * 0.22 * (1 - f * 0.4); g.fillStyle = col; g.beginPath(); g.ellipse(px + sd * L * 0.5, py + L * 0.15, L * 0.5, L * 0.13, sd * 0.35, 0, TAU); g.fill(); }
  }
  for (let b = 0; b < 2; b++) {
    const bx = x + (b ? 0.25 : -0.3) * h, by = y - h * 0.08; g.fillStyle = K(p, "#a8706a", "#191424"); g.beginPath(); g.ellipse(bx, by, h * 0.035, h * 0.06, 0, 0, TAU); g.fill();
    for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU; g.beginPath(); g.ellipse(bx + Math.cos(a) * h * 0.04, by - h * 0.02 + Math.sin(a) * h * 0.02, h * 0.025, h * 0.012, a, 0, TAU); g.fill(); }
  }
}
/** Nepenthes pitcher cups with lids, hanging on tendrils */
function pitcher(g: C2, p: Pal, x: number, y: number, s: number, seed: number) {
  for (let k = 0; k < 3; k++) {
    const px = x + (k - 1) * 14 * s + hs(k, seed) * 6 * s, py = y - hs(k, seed + 1) * 8 * s, ph = (16 + 8 * hs(k, seed + 2)) * s;
    g.strokeStyle = LEAF(p, 1); g.lineWidth = Math.max(0.8, s); g.beginPath(); g.moveTo(px - 8 * s, py - ph - 10 * s); g.quadraticCurveTo(px - 10 * s, py - ph, px, py - ph); g.stroke();
    g.fillStyle = K(p, "#7a6a3e", "#0e1424"); g.beginPath(); g.moveTo(px - 4 * s, py - ph); g.quadraticCurveTo(px - 8 * s, py - ph * 0.3, px, py); g.quadraticCurveTo(px + 8 * s, py - ph * 0.3, px + 4 * s, py - ph); g.closePath(); g.fill();
    g.strokeStyle = K(p, "#5a3a28", "#04070d"); g.lineWidth = Math.max(1, 1.6 * s); g.beginPath(); g.ellipse(px, py - ph, 4.5 * s, 1.6 * s, 0, 0, TAU); g.stroke();
    g.fillStyle = K(p, "#6a5a34", "#0a101e"); g.beginPath(); g.ellipse(px + 2 * s, py - ph - 3 * s, 4 * s, 2 * s, -0.4, 0, TAU); g.fill();
    if (lit(p)) { g.strokeStyle = "rgba(70,30,20,0.5)"; g.lineWidth = 0.8; for (let j = 0; j < 3; j++) { g.beginPath(); g.moveTo(px - 3 * s + j * 3 * s, py - ph + 3 * s); g.lineTo(px - 3 * s + j * 3 * s, py - 3 * s); g.stroke(); } }
  }
}
function bracket(g: C2, p: Pal, x: number, y: number, s: number, seed: number, dir = 1) {
  for (let k = 0; k < 3; k++) {
    const yy = y + k * 9 * s, w = (14 - k * 2.5 + 4 * hs(k, seed)) * s;
    g.fillStyle = K(p, "#d0c4a4", "#1e2840"); g.beginPath(); g.ellipse(x + dir * w * 0.5, yy, w * 0.6, 3.6 * s, 0, Math.PI, TAU); g.lineTo(x, yy); g.fill();
    if (lit(p)) { g.strokeStyle = "rgba(60,40,20,0.55)"; g.lineWidth = 0.8; g.beginPath(); g.ellipse(x + dir * w * 0.5, yy, w * 0.45, 2.4 * s, 0, Math.PI, TAU); g.stroke(); }
  }
}
function mushrooms(g: C2, p: Pal, x: number, y: number, s: number, seed: number) {
  for (let k = 0; k < 4; k++) {
    const mx = x + (k - 1.5) * 9 * s + hs(k, seed) * 4 * s, hh = (6 + 7 * hs(k, seed + 1)) * s;
    g.fillStyle = K(p, "#e8e0cc", "#2c3854"); g.fillRect(mx - 1.2 * s, y - hh, 2.4 * s, hh); g.beginPath(); g.ellipse(mx, y - hh, 5.5 * s, 3 * s, 0, Math.PI, 0); g.fill();
    if (lit(p)) { g.strokeStyle = "rgba(30,20,10,0.6)"; g.lineWidth = 1; g.beginPath(); g.ellipse(mx, y - hh, 5.5 * s, 3 * s, 0, Math.PI, 0); g.stroke(); }
  }
}
function litter(g: C2, p: Pal, x0: number, x1: number, y0: number, y1: number, n: number, s0: number, s1: number, seed: number) {
  for (let i = 0; i < n; i++) {
    const q = hs(i, seed + 1), x = x0 + hs(i, seed) * (x1 - x0), y = y0 + q * (y1 - y0), s = lerp(s0, s1, q), a = hs(i, seed + 2) * TAU;
    g.strokeStyle = K(p, hs(i, seed + 3) > 0.5 ? "#6a5a3c" : "#3e3322", hs(i, seed + 3) > 0.6 ? "#121a2a" : "#0a101d"); g.lineWidth = Math.max(0.8, 1.6 * s);
    g.beginPath(); g.moveTo(x - Math.cos(a) * 7 * s, y - Math.sin(a) * 2.5 * s); g.quadraticCurveTo(x, y - 2 * s, x + Math.cos(a) * 7 * s, y + Math.sin(a) * 2.5 * s); g.stroke();
  }
}
/** broad fallen leaves (dipterocarp litter) */
function broadLeaves(g: C2, p: Pal, x0: number, x1: number, y0: number, y1: number, n: number, s0: number, s1: number, seed: number) {
  for (let i = 0; i < n; i++) {
    const q = hs(i, seed + 1), x = x0 + hs(i, seed) * (x1 - x0), y = y0 + q * (y1 - y0), s = lerp(s0, s1, q), a = hs(i, seed + 2) * TAU;
    g.save(); g.translate(x, y); g.rotate(a); g.scale(1, 0.45);
    g.fillStyle = K(p, ["#8a7448", "#6e5a38", "#a08a5a", "#5a4a30"][Math.floor(hs(i, seed + 3) * 4)], hs(i, seed + 3) > 0.5 ? "#0d1424" : "#090e1a");
    g.beginPath(); g.moveTo(-10 * s, 0); g.quadraticCurveTo(0, -6 * s, 10 * s, 0); g.quadraticCurveTo(0, 6 * s, -10 * s, 0); g.fill();
    if (lit(p) && s > 1) { g.strokeStyle = "rgba(50,34,18,0.5)"; g.lineWidth = 0.8; g.beginPath(); g.moveTo(-9 * s, 0); g.lineTo(9 * s, 0); g.stroke(); }
    g.restore();
  }
}
function rock(g: C2, p: Pal, x: number, y: number, s: number, seed: number) {
  g.fillStyle = K(p, "#8e8676", "#111827"); g.beginPath(); g.moveTo(x - s, y);
  for (let k = 0; k <= 6; k++) { const a = Math.PI + (k / 6) * Math.PI; g.lineTo(x + Math.cos(a) * s * (0.85 + 0.3 * hs(k, seed)), y + Math.sin(a) * s * 0.6 * (0.8 + 0.4 * hs(k, seed + 1))); }
  g.closePath(); g.fill(); g.strokeStyle = ink(p); g.lineWidth = 1.2; g.stroke();
  if (lit(p)) { g.strokeStyle = "rgba(250,244,226,0.5)"; g.beginPath(); g.moveTo(x - s * 0.6, y - s * 0.35); g.lineTo(x, y - s * 0.55); g.stroke(); }
}
/** pale limestone block / karst outcrop: jagged top, vertical solution flutes, cracks, moss cap, drip stains */
function limestone(g: C2, p: Pal, x: number, y: number, w: number, h: number, seed: number, o: { moss?: number; tone?: number } = {}) {
  const pts: P2[] = []; const n = 9;
  pts.push([x - w / 2, y]);
  for (let k = 0; k <= n; k++) { const f = k / n; pts.push([x - w / 2 + f * w + (hs(k, seed) - 0.5) * w * 0.06, y - h * (0.55 + 0.45 * Math.sin(Math.PI * (0.1 + 0.8 * f))) * (0.8 + 0.3 * hs(k, seed + 1))]); }
  pts.push([x + w / 2, y]);
  const tone = o.tone ?? 0;
  g.fillStyle = K(p, ["#b8b2a2", "#a49e8e", "#c8c2b0"][tone], ["#151d30", "#111827", "#18213a"][tone]);
  g.beginPath(); pts.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]))); g.closePath(); g.fill();
  g.strokeStyle = ink(p); g.lineWidth = Math.max(1.2, w * 0.006); g.stroke();
  g.save(); g.clip();
  // flutes (rillenkarren) + shading toward the base
  g.strokeStyle = K(p, "rgba(60,52,40,0.45)", "rgba(2,4,9,0.5)"); g.lineWidth = Math.max(1, w * 0.005);
  for (let k = 0; k < Math.round(w / 14); k++) { const fx = x - w / 2 + hs(k, seed + 3) * w, fl = h * (0.2 + 0.5 * hs(k, seed + 4)); g.beginPath(); g.moveTo(fx, y - h * 0.95); g.quadraticCurveTo(fx + 3, y - h + fl * 0.5, fx + 1, y - h + fl + h * 0.2); g.stroke(); }
  const sh = g.createLinearGradient(0, y - h, 0, y); sh.addColorStop(0, "rgba(0,0,0,0)"); sh.addColorStop(1, K(p, "rgba(40,30,20,0.4)", "rgba(0,0,0,0.45)")); g.fillStyle = sh; g.fillRect(x - w, y - h * 1.2, w * 2, h * 1.2);
  // cracks
  g.strokeStyle = ink(p); g.lineWidth = Math.max(1, w * 0.004);
  for (let k = 0; k < 3; k++) { let cx = x - w * 0.35 + hs(k, seed + 5) * w * 0.7, cy = y - h * (0.3 + 0.5 * hs(k, seed + 6)); g.beginPath(); g.moveTo(cx, cy); for (let j = 0; j < 5; j++) { cx += (hs(j + k * 7, seed + 7) - 0.5) * w * 0.08; cy += h * 0.07; g.lineTo(cx, cy); } g.stroke(); }
  // drip stains
  g.strokeStyle = K(p, "rgba(70,62,48,0.35)", "rgba(0,0,0,0.3)"); g.lineWidth = Math.max(2, w * 0.012);
  for (let k = 0; k < 5; k++) { const dx = x - w / 2 + hs(k, seed + 9) * w; g.beginPath(); g.moveTo(dx, y - h * 0.9); g.lineTo(dx + 2, y - h * (0.3 + 0.3 * hs(k, seed + 10))); g.stroke(); }
  if (lit(p)) { g.strokeStyle = "rgba(255,250,236,0.45)"; g.lineWidth = Math.max(1, w * 0.006); g.beginPath(); for (let i = 2; i < pts.length - 2; i++) { const q = pts[i]; i === 2 ? g.moveTo(q[0], q[1] + 3) : g.lineTo(q[0], q[1] + 3); } g.stroke(); }
  g.restore();
  // moss cap + tiny ferns on top
  const moss = o.moss ?? 0.6;
  g.fillStyle = K(p, "#5e6838", "#08101c");
  for (let i = 2; i < pts.length - 2; i++) if (hs(i, seed + 11) < moss) { const q = pts[i]; g.beginPath(); g.ellipse(q[0], q[1] + 2, w * 0.06, Math.max(3, h * 0.025), 0, 0, TAU); g.fill(); }
  for (let i = 3; i < pts.length - 3; i += 3) if (hs(i, seed + 12) < moss) tuft(g, pts[i][0], pts[i][1] + 2, Math.max(8, h * 0.08), 5, 0.05, LEAF(p, i), seed + i, 1.2);
}
/** rainforest trunk: tapered, buttress fins, bark lines, moss, optional strangler fig net and epiphytes */
function trunk(g: C2, p: Pal, x: number, yb: number, w: number, seed: number, o: { top?: number; butt?: number; col?: string; fig?: boolean; moss?: number; lean?: number; epi?: boolean } = {}) {
  const top = o.top ?? -PAD - 20, col = o.col ?? K(p, "#6e6450", "#070b15"), lean = o.lean ?? 0, hgt = yb - top, xt = x + lean * hgt;
  g.fillStyle = col;
  g.beginPath(); g.moveTo(x - w / 2, yb); g.quadraticCurveTo(x - w * 0.42, yb - hgt * 0.4, xt - w * 0.36, top); g.lineTo(xt + w * 0.36, top); g.quadraticCurveTo(x + w * 0.42, yb - hgt * 0.4, x + w / 2, yb); g.closePath(); g.fill();
  const nb = o.butt ?? 3;
  for (let k = 0; k < nb; k++) {
    const sd = k % 2 ? 1 : -1, reach = w * (0.7 + 1.1 * hs(k, seed)), hh = w * (1.3 + 1.5 * hs(k, seed + 1)), off = (hs(k, seed + 2) - 0.5) * w * 0.4;
    g.fillStyle = col; g.beginPath(); g.moveTo(x + off - sd * w * 0.1, yb - hh); g.quadraticCurveTo(x + off + sd * w * 0.3, yb - hh * 0.22, x + off + sd * (w * 0.45 + reach), yb + 3); g.lineTo(x + off - sd * w * 0.2, yb + 3); g.closePath(); g.fill();
    if (lit(p)) { g.strokeStyle = "rgba(245,236,210,0.4)"; g.lineWidth = Math.max(1, w * 0.03); g.beginPath(); g.moveTo(x + off, yb - hh * 0.9); g.quadraticCurveTo(x + off + sd * w * 0.32, yb - hh * 0.2, x + off + sd * (w * 0.4 + reach * 0.95), yb); g.stroke(); }
  }
  if (lit(p)) {
    g.strokeStyle = "rgba(30,22,14,0.45)"; g.lineWidth = Math.max(0.8, w * 0.025);
    for (let k = 0; k < Math.max(3, Math.round(w / 9)); k++) { const f = (k + 0.5) / Math.max(3, Math.round(w / 9)) - 0.5, y0 = yb - hgt * hs(k, seed + 4) * 0.9; g.beginPath(); g.moveTo(x + f * w * 0.85, y0); g.lineTo(x + f * w * 0.75 + lean * hgt * 0.3, y0 - hgt * (0.1 + 0.2 * hs(k, seed + 5))); g.stroke(); }
    g.strokeStyle = "rgba(250,244,226,0.3)"; g.lineWidth = Math.max(1, w * 0.06); g.beginPath(); g.moveTo(x - w * 0.28, yb - w); g.quadraticCurveTo(x - w * 0.3, yb - hgt * 0.5, xt - w * 0.22, top); g.stroke();
  }
  // moss / lichen patches
  const moss = o.moss ?? 0.5; g.fillStyle = K(p, "rgba(110,120,70,0.55)", "rgba(14,24,40,0.7)");
  for (let k = 0; k < 10; k++) if (hs(k, seed + 6) < moss) { const f = hs(k, seed + 7), yy = yb - hgt * f * 0.8, xx = lerp(x, xt, f) + (hs(k, seed + 8) - 0.5) * w * 0.6; g.beginPath(); g.ellipse(xx, yy, w * 0.14, w * 0.3, 0, 0, TAU); g.fill(); }
  if (o.fig) { // strangler fig: thin roots netting down the trunk
    g.strokeStyle = K(p, "#4e4636", "#05080f"); g.lineWidth = Math.max(1.5, w * 0.06);
    for (let k = 0; k < 7; k++) { let cx = xt + (hs(k, seed + 9) - 0.5) * w * 0.7, cy = top; g.beginPath(); g.moveTo(cx, cy); while (cy < yb) { cy += hgt * 0.08; cx = lerp(xt, x, (cy - top) / hgt) + Math.sin(cy * 0.02 + k * 2) * w * 0.4; g.lineTo(cx, cy); } g.stroke(); }
  }
  if (o.epi) { // bird's-nest fern + bracket fungi on the trunk
    const ey = yb - hgt * 0.55, ex = lerp(x, xt, 0.55);
    for (let k = 0; k < 9; k++) { const a = -Math.PI / 2 + (k / 8 - 0.5) * 2.6; g.strokeStyle = LEAF(p, k); g.lineWidth = Math.max(2, w * 0.08); g.beginPath(); g.moveTo(ex, ey); g.quadraticCurveTo(ex + Math.cos(a) * w * 0.8, ey + Math.sin(a) * w * 0.9, ex + Math.cos(a) * w * 1.3, ey + Math.sin(a) * w * 0.6 + w * 0.4); g.stroke(); }
    bracket(g, p, x + w * 0.4, yb - hgt * 0.25, Math.max(0.6, w / 40), seed, 1);
  }
}
/** hanging liana between two points, with a loop and leaves */
function liana(g: C2, p: Pal, a: P2, b: P2, sag: number, w: number, seed: number, col?: string) {
  g.strokeStyle = col ?? K(p, "#4a4232", "#05080f"); g.lineWidth = w; g.lineCap = "round";
  const m: P2 = [(a[0] + b[0]) / 2 + (hs(seed, 1) - 0.5) * 40, (a[1] + b[1]) / 2 + sag];
  g.beginPath(); g.moveTo(a[0], a[1]); g.quadraticCurveTo(m[0], m[1], b[0], b[1]); g.stroke();
  g.fillStyle = col ?? LEAF(p, seed);
  for (let k = 1; k < 7; k++) { const f = k / 7, q = 1 - f, px = q * q * a[0] + 2 * q * f * m[0] + f * f * b[0], py = q * q * a[1] + 2 * q * f * m[1] + f * f * b[1]; if (hs(k, seed) < 0.6) { g.beginPath(); g.ellipse(px + 5, py + 6, 6 + w, 2.5 + w * 0.4, 0.6 + hs(k, seed + 1), 0, TAU); g.fill(); } }
}
/** vertical hanging aerial roots / vines from the top */
function hangers(g: C2, p: Pal, x0: number, x1: number, y0: number, n: number, len: number, seed: number, col?: string) {
  g.strokeStyle = col ?? K(p, "#4a4232", "#05080f");
  for (let k = 0; k < n; k++) { const x = x0 + hs(k, seed) * (x1 - x0), L = len * (0.4 + 0.6 * hs(k, seed + 1)); g.lineWidth = 1 + 2 * hs(k, seed + 2); g.beginPath(); g.moveTo(x, y0); g.quadraticCurveTo(x + 12 * (hs(k, seed + 3) - 0.5), y0 + L * 0.5, x + 6 * (hs(k, seed + 4) - 0.5), y0 + L); g.stroke(); }
}
function canopyBand(g: C2, y: number, h: number, seed: number, col: string, x0 = -PAD, x1 = W + PAD) {
  g.fillStyle = col; g.beginPath(); g.moveTo(x0, y + 4);
  for (let x = x0; x <= x1; x += 16) { const n = hs(Math.floor(x / 16), seed), m = hs(Math.floor(x / 80), seed + 3); g.lineTo(x, y - h * (0.35 + 0.4 * m + 0.25 * n)); }
  g.lineTo(x1, y + 4); g.closePath(); g.fill();
}
/** a row of far, thin trunk silhouettes with crowns (depth band) */
function trunkRow(g: C2, p: Pal, y: number, n: number, w0: number, seed: number, col: string, top = -PAD) {
  for (let k = 0; k < n; k++) { const x = -PAD + (k + hs(k, seed)) * (W + 2 * PAD) / n, w = w0 * (0.6 + 0.8 * hs(k, seed + 1)); g.fillStyle = col; g.beginPath(); g.moveTo(x - w / 2, y); g.lineTo(x - w * 0.35, top); g.lineTo(x + w * 0.35, top); g.lineTo(x + w / 2, y); g.fill(); g.beginPath(); g.moveTo(x, y - w * 2); g.lineTo(x - w * 1.6, y + 2); g.lineTo(x + w * 1.6, y + 2); g.fill(); }
}
/** exposed roots stepping down a trail */
function rootSteps(g: C2, p: Pal, pts: P2[], w: number, seed: number) {
  for (let i = 0; i < pts.length; i++) {
    const [x, y] = pts[i], L = w * (0.8 + 0.5 * hs(i, seed));
    g.strokeStyle = K(p, "#5e4e36", "#060a14"); g.lineWidth = Math.max(4, w * 0.09); g.lineCap = "round";
    g.beginPath(); g.moveTo(x - L * 0.6, y + 4); g.quadraticCurveTo(x, y - w * 0.08, x + L * 0.6, y + 6); g.stroke();
    if (lit(p)) { g.strokeStyle = "rgba(250,240,214,0.45)"; g.lineWidth = Math.max(1, w * 0.025); g.beginPath(); g.moveTo(x - L * 0.5, y); g.quadraticCurveTo(x, y - w * 0.1, x + L * 0.5, y + 2); g.stroke(); }
  }
}
function log(g: C2, p: Pal, x: number, y: number, len: number, r: number, seed: number) {
  g.fillStyle = K(p, "#5a4a34", "#070b15"); g.beginPath(); g.moveTo(x, y - r); g.lineTo(x + len, y - r * 0.8); g.lineTo(x + len, y + r * 0.8); g.lineTo(x, y + r); g.closePath(); g.fill();
  g.fillStyle = K(p, "#a8946c", "#121a2c"); g.beginPath(); g.ellipse(x, y, r * 0.35, r, 0, 0, TAU); g.fill();
  if (lit(p)) { g.strokeStyle = "rgba(60,40,20,0.6)"; g.lineWidth = 1; for (let k = 1; k < 4; k++) { g.beginPath(); g.ellipse(x, y, r * 0.35 * k / 4, r * k / 4, 0, 0, TAU); g.stroke(); } for (let k = 0; k < 8; k++) { const yy = y - r * 0.7 + k * r * 0.2; g.beginPath(); g.moveTo(x + 10, yy); g.lineTo(x + len - 10, yy + (hs(k, seed) - 0.5) * 6); g.stroke(); } }
  g.fillStyle = K(p, "rgba(110,120,70,0.6)", "rgba(14,24,40,0.8)"); for (let k = 0; k < 6; k++) { g.beginPath(); g.ellipse(x + len * hs(k, seed + 1), y - r * 0.85, len * 0.06, r * 0.18, 0, 0, TAU); g.fill(); }
  mushrooms(g, p, x + len * 0.6, y - r * 0.8, Math.max(0.6, r / 22), seed + 3); bracket(g, p, x + len * 0.3, y - r * 0.1, Math.max(0.5, r / 30), seed, 1);
}
/** near foreground floor (parallax 1.3): big litter, snaking roots with highlights, mossy stones, large ferns at the edges */
function nearGround(g: C2, p: Pal, y0: number, seed: number, o: { ferns?: boolean; wet?: boolean } = {}) {
  const gg = g.createLinearGradient(0, y0, 0, H + PAD); gg.addColorStop(0, K(p, "rgba(110,94,66,0)", "rgba(8,12,22,0)")); gg.addColorStop(0.15, K(p, "#6a5a40", "#070b15")); gg.addColorStop(1, K(p, "#4a3e2c", "#03050b")); g.fillStyle = gg; g.fillRect(-PAD, y0, W + 2 * PAD, H + PAD - y0);
  broadLeaves(g, p, -PAD, W + PAD, y0 + 40, H + PAD, 260, 2.2, 3.8, seed); litter(g, p, -PAD, W + PAD, y0 + 40, H + PAD, 220, 2, 3.6, seed + 1);
  for (let k = 0; k < 3; k++) { const yy = y0 + 160 + k * 170, a: P2 = [-PAD, yy + 40 * hs(k, seed + 2)], b: P2 = [W + PAD, yy + 60 * hs(k, seed + 3)], m: P2 = [300 + 500 * hs(k, seed + 4), yy - 60];
    g.strokeStyle = K(p, "#5a4a32", "#060a14"); g.lineWidth = 16 + 10 * hs(k, seed + 5); g.beginPath(); g.moveTo(a[0], a[1]); g.quadraticCurveTo(m[0], m[1], b[0], b[1]); g.stroke();
    if (lit(p)) { g.strokeStyle = "rgba(250,240,214,0.45)"; g.lineWidth = 3; g.beginPath(); g.moveTo(a[0], a[1] - 7); g.quadraticCurveTo(m[0], m[1] - 8, b[0], b[1] - 7); g.stroke(); }
    g.fillStyle = K(p, "rgba(110,120,70,0.6)", "rgba(14,24,40,0.8)"); for (let j = 0; j < 4; j++) { const f = 0.15 + j * 0.22, q = 1 - f, x = q * q * a[0] + 2 * q * f * m[0] + f * f * b[0], y = q * q * a[1] + 2 * q * f * m[1] + f * f * b[1]; g.beginPath(); g.ellipse(x, y - 8, 30, 8, 0, 0, TAU); g.fill(); } }
  for (let k = 0; k < 5; k++) rock(g, p, 80 + k * 230 + 60 * hs(k, seed + 6), y0 + 200 + 300 * hs(k, seed + 7), 24 + 20 * hs(k, seed + 8), seed + k);
  if (o.wet) { g.fillStyle = K(p, "#c4beac", "#18223a"); g.beginPath(); g.ellipse(700, y0 + 300, 160, 22, 0, 0, TAU); g.fill(); }
  mushrooms(g, p, 760, y0 + 230, 2, seed + 9); pitcher(g, p, 200, y0 + 260, 2.2, seed + 10);
  if (o.ferns !== false) { fern(g, -20, H + 40, 380, 0, seed + 11, LEAF(p, 0)); fern(g, W + 20, H + 60, 360, 0, seed + 12, LEAF(p, 2)); fern(g, 520, H + 120, 260, 0, seed + 13, LEAF(p, 1)); }
  for (let k = 0; k < 26; k++) tuft(g, hs(k, seed + 14) * (W + 2 * PAD) - PAD, y0 + 80 + hs(k, seed + 15) * (H - y0), 30 + 30 * hs(k, seed + 16), 6, 0.06, LEAF(p, k), seed + k, 2.2);
}
function stars(g: C2, p: Pal, n: number, y1: number, seed: number) {
  for (let i = 0; i < n; i++) { const s = hs(i, seed + 2) > 0.9 ? 2.4 : 1.4; g.fillStyle = K(p, "rgba(255,252,240,0.55)", "rgba(200,212,240,0.8)"); g.fillRect(hs(i, seed) * (W + 2 * PAD) - PAD, hs(i, seed + 1) * (y1 + PAD) - PAD, s, s); }
}

// ================================================================= living details (per frame)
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
function web(c: C2, p: Pal, x: number, y: number, r: number, t: number, glint: number) {
  if (!lit(p) && glint < 0.3) return;
  c.strokeStyle = K(p, `rgba(250,246,232,${0.55 * glint})`, `rgba(150,170,205,${0.25 * glint})`); c.lineWidth = 0.9;
  const sw = 0.02 * Math.sin(t * 0.9);
  c.beginPath(); for (let k = 0; k < 9; k++) { const a = (k / 9) * TAU + sw; c.moveTo(x, y); c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); }
  for (let ring = 1; ring < 6; ring++) { const rr = (ring / 6) * r; for (let k = 0; k <= 9; k++) { const a = (k / 9) * TAU + sw, px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr + 2 * Math.sin(k); k ? c.lineTo(px, py) : c.moveTo(px, py); } }
  c.stroke(); c.fillStyle = K(p, "#1a120a", "#04060c"); c.beginPath(); c.arc(x + 2, y + 1 + Math.sin(t * 0.5) * 1.5, 3, 0, TAU); c.fill();
}
function butterfly(c: C2, p: Pal, x: number, y: number, s: number, t: number, seed: number) {
  const f = 0.3 + 0.7 * Math.abs(Math.sin(t * 6 + seed)); c.fillStyle = K(p, ["#c8a040", "#e8e0c8", "#a85a30"][seed % 3], "#1a2236");
  for (const sd of [-1, 1]) { c.beginPath(); c.ellipse(x + sd * 6 * s * f, y - 3 * s, 7 * s * f, 6 * s, sd * 0.4, 0, TAU); c.fill(); c.beginPath(); c.ellipse(x + sd * 4 * s * f, y + 4 * s, 4 * s * f, 4 * s, sd * 0.3, 0, TAU); c.fill(); }
  c.fillStyle = ink(p); c.fillRect(x - 0.8 * s, y - 6 * s, 1.6 * s, 12 * s);
}
function gnats(c: C2, p: Pal, x: number, y: number, r: number, n: number, t: number, seed: number) {
  c.fillStyle = K(p, "rgba(30,20,10,0.8)", "rgba(120,140,180,0.5)"); for (let k = 0; k < n; k++) { const a = t * (0.9 + hs(k, seed)) + k * 2.3; c.fillRect(x + Math.cos(a * 1.3) * r * hs(k, seed + 1), y + Math.sin(a) * r * 0.6 * hs(k, seed + 2), 1.6, 1.6); }
}
function bird(c: C2, p: Pal, x: number, y: number, s: number, flap: number, col?: string) {
  const f = Math.sin(flap); c.strokeStyle = col ?? ink(p); c.lineWidth = Math.max(1.2, s * 0.14); c.lineCap = "round";
  c.beginPath(); c.moveTo(x - s, y - s * 0.5 * f); c.quadraticCurveTo(x - s * 0.45, y - s * 0.35 - s * 0.2 * f, x, y); c.quadraticCurveTo(x + s * 0.45, y - s * 0.35 - s * 0.2 * f, x + s, y - s * 0.5 * f); c.stroke();
}
/** rhinoceros hornbill in slow flight (big casque bill, long tail), side view */
function hornbill(c: C2, p: Pal, x: number, y: number, s: number, t: number, dir = 1) {
  const f = Math.sin(t * 3.2); c.save(); c.translate(x, y); c.scale(dir * s, s); c.fillStyle = K(p, "#1e1810", "#03050a");
  c.beginPath(); c.ellipse(0, 0, 22, 8, 0, 0, TAU); c.fill(); c.beginPath(); c.moveTo(-18, -2); c.lineTo(-48, 2); c.lineTo(-46, 8); c.lineTo(-18, 5); c.fill();
  c.beginPath(); c.arc(22, -3, 7, 0, TAU); c.fill();
  c.fillStyle = K(p, "#d8c8a0", "#283450"); c.beginPath(); c.moveTo(27, -4); c.quadraticCurveTo(44, -4, 52, 6); c.quadraticCurveTo(40, 2, 27, 1); c.fill(); c.beginPath(); c.moveTo(26, -8); c.quadraticCurveTo(38, -14, 44, -6); c.lineTo(28, -5); c.fill();
  c.fillStyle = K(p, "#1e1810", "#03050a"); c.beginPath(); c.moveTo(-6, -4); c.quadraticCurveTo(-4, -30 * f - 6, 10, -44 * f - 4); c.lineTo(14, -4); c.fill();
  if (lit(p)) { c.strokeStyle = "rgba(240,232,210,0.6)"; c.lineWidth = 2; c.beginPath(); c.moveTo(-44, 5); c.lineTo(-30, 4); c.stroke(); }
  c.restore();
}
/** pink/orange flagging tape tied to a twig: knot + two fluttering tails */
function ribbon(c: C2, p: Pal, x: number, y: number, len: number, t: number, seed: number, wind = 1, col?: string) {
  const cl = col ?? K(p, "#d89a8a", "#2a2236");
  c.fillStyle = cl; c.beginPath(); c.arc(x, y, Math.max(2, len * 0.04), 0, TAU); c.fill();
  for (let tail = 0; tail < 2; tail++) {
    const L = len * (tail ? 0.8 : 1), wd = Math.max(2, len * 0.07), pts: P2[] = [];
    for (let k = 0; k <= 10; k++) { const f = k / 10, wv = Math.sin(t * (2.2 + tail * 0.4) * wind - f * 5 + seed + tail) * f * L * 0.12 * wind; pts.push([x + f * L * (0.55 + 0.35 * wind) * (tail ? 0.92 : 1), y + f * L * (0.75 - 0.4 * wind) + wv + tail * 4]); }
    c.strokeStyle = cl; c.lineWidth = wd; c.lineCap = "butt"; c.beginPath(); pts.forEach((q, i) => (i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]))); c.stroke();
    if (lit(p)) { c.strokeStyle = "rgba(255,246,236,0.5)"; c.lineWidth = 1; c.beginPath(); pts.forEach((q, i) => (i ? c.lineTo(q[0], q[1] - wd * 0.3) : c.moveTo(q[0], q[1] - wd * 0.3))); c.stroke(); }
  }
  c.lineCap = "round";
}
/** a twig with the ribbon tied to it */
function twig(c: C2, p: Pal, a: P2, b: P2, w: number) {
  c.strokeStyle = K(p, "#4e4030", "#05080f"); c.lineWidth = w; c.beginPath(); c.moveTo(a[0], a[1]); c.quadraticCurveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 8, b[0], b[1]); c.stroke();
  c.fillStyle = LEAF(p, 1); for (let k = 0; k < 4; k++) { const f = 0.3 + k * 0.2, px = lerp(a[0], b[0], f), py = lerp(a[1], b[1], f) - 6; c.beginPath(); c.ellipse(px, py - 6, 9, 3.5, -0.6 + k * 0.4, 0, TAU); c.fill(); }
}
/** rain streaks (deterministic, slanted), splash ticks at the floor y */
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
/** leech on a leaf tip: looping inchworm motion */
function leech(c: C2, p: Pal, x: number, y: number, s: number, t: number, seed: number) {
  const q = 0.5 + 0.5 * Math.sin(t * 2.2 + seed), up = 6 * s * Math.sin(Math.PI * q), sway = 4 * s * Math.sin(t * 1.6 + seed);
  c.strokeStyle = K(p, "#2a2018", "#04070d"); c.lineWidth = 3 * s; c.lineCap = "round";
  c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + sway * 0.5, y - 8 * s - up, x + sway, y - 14 * s - up * 0.5); c.stroke();
}
function cicada(c: C2, p: Pal, x: number, y: number, s: number, t: number, on: number) {
  c.fillStyle = K(p, "#3a3226", "#060a14"); c.beginPath(); c.ellipse(x, y, 4 * s, 9 * s, 0, 0, TAU); c.fill();
  const v = on * 0.6 * Math.abs(Math.sin(t * 40)); c.fillStyle = K(p, `rgba(240,236,220,${0.35 + 0.2 * v})`, `rgba(120,140,180,${0.25 + 0.2 * v})`);
  c.beginPath(); c.ellipse(x - 2 * s, y + 4 * s, 3 * s, 10 * s, 0.15, 0, TAU); c.ellipse(x + 2 * s, y + 4 * s, 3 * s, 10 * s, -0.15, 0, TAU); c.fill();
}
function squirrel(c: C2, p: Pal, x: number, y: number, s: number, t: number, seed: number) {
  const look = Math.pow(Math.max(0, Math.sin(t * 0.7 + seed)), 6), tail = 0.2 * Math.sin(t * 1.1 + seed);
  c.save(); c.translate(x, y); c.scale(s, s); c.fillStyle = K(p, "#4a3a28", "#05080f");
  c.beginPath(); c.ellipse(0, 0, 6, 12, 0, 0, TAU); c.fill(); c.beginPath(); c.arc(1 + look * 3, -13, 5, 0, TAU); c.fill();
  c.beginPath(); c.moveTo(-3, 10); c.quadraticCurveTo(-18 + tail * 20, 12, -14 + tail * 10, 30); c.quadraticCurveTo(-8, 22, -1, 12); c.fill();
  c.fillRect(1 + look * 3, -20, 2, 4); c.restore();
}
function frog(c: C2, p: Pal, x: number, y: number, s: number, t: number, seed: number, call: number) {
  const th = call * (0.5 + 0.5 * Math.sin(t * 5 + seed));
  c.fillStyle = K(p, "#4f4c2c", "#0a111f"); c.beginPath(); c.ellipse(x, y, 16 * s, 10 * s, -0.2, 0, TAU); c.fill();
  c.beginPath(); c.ellipse(x + 12 * s, y - 5 * s, 8 * s, 6 * s, 0, 0, TAU); c.fill();
  c.fillStyle = K(p, "#d9cfa8", "#28344e"); c.beginPath(); c.ellipse(x + 13 * s, y + 1 * s, (3 + 3 * th) * s, (2 + 2.5 * th) * s, 0, 0, TAU); c.fill();
}
/** swaying leaf spray (live, foreground) */
function leafSpray(c: C2, x: number, y: number, s: number, ang: number, sway: number, seed: number, col: string) {
  c.fillStyle = col; c.strokeStyle = col; c.lineWidth = Math.max(1, 1.5 * s);
  const tx = x + Math.cos(ang) * 60 * s, ty = y + Math.sin(ang) * 60 * s; c.beginPath(); c.moveTo(x, y); c.lineTo(tx, ty); c.stroke();
  for (let k = 0; k < 6; k++) { const f = 0.2 + k * 0.14, bx = lerp(x, tx, f), by = lerp(y, ty, f), a = ang + (k % 2 ? 1 : -1) * 0.8 + sway * 0.15 + (hs(k, seed) - 0.5) * 0.4, L = (34 + 18 * hs(k, seed + 1)) * s; c.beginPath(); c.ellipse(bx + Math.cos(a) * L * 0.5, by + Math.sin(a) * L * 0.5, L * 0.5, L * 0.18, a, 0, TAU); c.fill(); }
}
/** rope between points with a slight sag, highlight */
function rope(c: C2, p: Pal, pts: P2[], w: number, sag = 0) {
  c.strokeStyle = K(p, "#c8a44a", "#2a2a3a"); c.lineWidth = w; c.lineCap = "round"; c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i]; c.quadraticCurveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + sag, b[0], b[1]); }
  c.stroke();
  if (lit(p)) { c.strokeStyle = "rgba(60,40,10,0.6)"; c.lineWidth = 1; c.setLineDash([3, 4]); c.stroke(); c.setLineDash([]); }
}
/** the light source of a hand-held torch or headlamp */
function torchPose(x: number, y: number, h: number, d: 1 | -1, aim: P2, extra: SidePose = {}): SidePose {
  const sh: P2 = [x + d * 0.01 * h, y - 0.8 * h], dx = aim[0] - sh[0], dy = aim[1] - sh[1], L = Math.hypot(dx, dy) || 1;
  return { dir: d, torch: "F", torchOn: 1, gripF: "torch", reachF: [sh[0] + (dx / L) * 0.24 * h, sh[1] + (dy / L) * 0.24 * h + 0.03 * h], ...extra };
}
const cone = (o: P2, aim: P2, w: number, i: number, col: RGB = TORCH, beam = 0.7): Light => ({ k: "cone", ox: o[0], oy: o[1], tx: aim[0], ty: aim[1], w, r: w * 1.3, i, col, beam });
/** headlamp point on a figure (helmet front), from joints or a fallback */
const lampOf = (J: Joints | null, fb: P2, _d: number, _h: number): P2 => { if (!J) return fb; const q = headlampOf(J); return [q.x, q.y]; };
const lensOf = (J: Joints | null, fb: P2): P2 => (J?.lens ? [J.lens[0], J.lens[1]] : fb);

