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
import { lit, fogBand, hash, clamp, lerp, cuts, gust } from "./kit";
import { jaslinda, plasticBag, periukKera, penyelamat, penduduk, sizeFor, walkDistance, handAnchor, headlampOf, SidePose, Joints } from "./cast";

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


// ================================================================= montane mossy-forest kit (Gunung Batu Putih, 1,800-2,000 m)
const MOSS = (p: Pal, k = 0) => K(p, ["#6e7a44", "#5a6638", "#808a52", "#4c5630"][k % 4], ["#0a1322", "#081020", "#0c1628", "#070d1a"][k % 4]);
const qpt = (a: P2, m: P2, b: P2, f: number): P2 => { const q = 1 - f; return [q * q * a[0] + 2 * q * f * m[0] + f * f * b[0], q * q * a[1] + 2 * q * f * m[1] + f * f * b[1]]; };
/** one gnarled branch segment (recursive): tapered, kinked, moss cushions on top, beard moss hanging, leaf tips collected */
function mossBranch(g: C2, p: Pal, x: number, y: number, ang: number, len: number, w: number, d: number, dmax: number, seed: number, col: string, mcol: string, tips: P2[]) {
  const s = seed * 1.7 + d * 13.3, ex = x + Math.sin(ang) * len, ey = y - Math.cos(ang) * len, bend = (hs(s, 1) - 0.5) * len * 0.4;
  const nx = Math.cos(ang), ny = Math.sin(ang), mx = (x + ex) / 2 + nx * bend, my = (y + ey) / 2 + ny * bend, w1 = w * 0.62;
  g.fillStyle = col; g.beginPath();
  g.moveTo(x - nx * w / 2, y - ny * w / 2); g.quadraticCurveTo(mx - nx * (w + w1) / 4, my - ny * (w + w1) / 4, ex - nx * w1 / 2, ey - ny * w1 / 2);
  g.lineTo(ex + nx * w1 / 2, ey + ny * w1 / 2); g.quadraticCurveTo(mx + nx * (w + w1) / 4, my + ny * (w + w1) / 4, x + nx * w / 2, y + ny * w / 2); g.closePath(); g.fill();
  g.beginPath(); g.arc(ex, ey, w1 / 2, 0, TAU); g.fill();
  if (lit(p) && w > 7) { g.strokeStyle = "rgba(250,240,214,0.32)"; g.lineWidth = Math.max(1, w * 0.08); g.beginPath(); g.moveTo(x - nx * w * 0.3, y - ny * w * 0.3); g.quadraticCurveTo(mx - nx * w * 0.25, my - ny * w * 0.25, ex - nx * w1 * 0.3, ey - ny * w1 * 0.3); g.stroke(); }
  g.fillStyle = mcol;
  for (let k = 0; k < 3; k++) { const f = 0.2 + k * 0.3, [px, py] = qpt([x, y], [mx, my], [ex, ey], f), ww = lerp(w, w1, f); if (hs(k, s + 2) < 0.8) { g.beginPath(); g.ellipse(px, py - ww * 0.3, ww * 0.8, ww * 0.55, ang, 0, TAU); g.fill(); } }
  if (d >= 1) {
    g.strokeStyle = mcol;
    for (let k = 0; k < 5; k++) { const [px, py] = qpt([x, y], [mx, my], [ex, ey], hs(k, s + 3)), L = (0.15 + 0.4 * hs(k, s + 4)) * len; g.lineWidth = Math.max(0.8, w * 0.14); g.beginPath(); g.moveTo(px, py); g.quadraticCurveTo(px + (hs(k, s + 5) - 0.5) * 8, py + L * 0.5, px + (hs(k, s + 6) - 0.5) * 12, py + L); g.stroke(); }
  }
  if (d >= dmax) { tips.push([ex, ey]); return; }
  const n = 2 + (hs(s, 7) > 0.55 ? 1 : 0);
  for (let i = 0; i < n; i++) { const a = ang + (i - (n - 1) / 2) * (0.6 + 0.3 * hs(i, s + 8)) + (hs(i, s + 9) - 0.5) * 0.4; mossBranch(g, p, ex, ey, a, len * (0.6 + 0.15 * hs(i, s + 10)), w1 * 0.88, d + 1, dmax, seed + (i + 1) * 17 + d * 5, col, mcol, tips); }
}
/** stunted gnarled montane tree, thick with moss + beard moss, small leathery leaf clusters */
function mossTree(g: C2, p: Pal, x: number, yb: number, h: number, seed: number, o: { col?: string; mcol?: string; lean?: number; dmax?: number; leaf?: string } = {}) {
  const col = o.col ?? K(p, "#4e4232", "#060a14"), mcol = o.mcol ?? MOSS(p, seed), tips: P2[] = [];
  g.fillStyle = col; g.beginPath(); g.moveTo(x - h * 0.12, yb + 2); g.quadraticCurveTo(x - h * 0.04, yb - h * 0.02, x - h * 0.035, yb - h * 0.12); g.lineTo(x + h * 0.035, yb - h * 0.12); g.quadraticCurveTo(x + h * 0.05, yb - h * 0.02, x + h * 0.13, yb + 2); g.closePath(); g.fill();
  mossBranch(g, p, x, yb, o.lean ?? 0, h * 0.4, h * 0.075, 0, o.dmax ?? 3, seed, col, mcol, tips);
  g.fillStyle = o.leaf ?? col;
  for (let i = 0; i < tips.length; i++) { const [tx, ty] = tips[i]; for (let k = 0; k < 7; k++) { const a = hs(k, seed + i) * TAU, r = h * 0.05 * Math.sqrt(hs(k, seed + i + 3)); g.beginPath(); g.ellipse(tx + Math.cos(a) * r * 1.4, ty + Math.sin(a) * r * 0.8, h * 0.028, h * 0.011, a, 0, TAU); g.fill(); } }
  g.fillStyle = mcol; g.beginPath(); g.ellipse(x, yb - h * 0.02, h * 0.1, h * 0.03, 0, Math.PI, TAU); g.fill();
}
/** rhododendron shrub: leaf whorls + pale bell flowers */
function rhodo(g: C2, p: Pal, x: number, y: number, s: number, seed: number) {
  const col = LEAF(p, seed);
  for (let k = 0; k < 4; k++) {
    const a = -0.6 + k * 0.4 + (hs(k, seed) - 0.5) * 0.2, L = s * (0.7 + 0.3 * hs(k, seed + 1)), ex = x + Math.sin(a) * L, ey = y - Math.cos(a) * L;
    g.strokeStyle = K(p, "#4a3c2a", "#060a14"); g.lineWidth = Math.max(1, s * 0.03); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.sin(a) * L * 0.4, y - L * 0.6, ex, ey); g.stroke();
    g.fillStyle = col; for (let j = 0; j < 6; j++) { const b = (j / 6) * TAU; g.beginPath(); g.ellipse(ex + Math.cos(b) * s * 0.12, ey + Math.sin(b) * s * 0.05, s * 0.13, s * 0.04, b, 0, TAU); g.fill(); }
    if (hs(k, seed + 2) < 0.6) { g.fillStyle = K(p, "#d8b0a0", "#1e1c30"); for (let j = 0; j < 4; j++) { const b = -Math.PI / 2 + (j - 1.5) * 0.5, fx = ex + Math.cos(b) * s * 0.07, fy = ey - s * 0.06 + Math.sin(b) * s * 0.03; g.beginPath(); g.moveTo(fx, fy); g.lineTo(fx - s * 0.03, fy + s * 0.08); g.quadraticCurveTo(fx, fy + s * 0.1, fx + s * 0.03, fy + s * 0.08); g.closePath(); g.fill(); } }
  }
}
/** cushion moss carpet with spore capsules */
function mossCarpet(g: C2, p: Pal, x0: number, x1: number, y: number, h: number, seed: number, n = 60) {
  for (let i = 0; i < n; i++) { const x = x0 + hs(i, seed) * (x1 - x0), r = h * (0.3 + 0.7 * hs(i, seed + 1)), yy = y + hs(i, seed + 2) * h * 0.5; g.fillStyle = MOSS(p, i); g.beginPath(); g.ellipse(x, yy, r * 1.3, r * 0.7, 0, Math.PI, TAU); g.fill(); }
  g.strokeStyle = K(p, "#8a6a40", "#0c1424"); g.lineWidth = 1;
  for (let i = 0; i < n / 2; i++) { const x = x0 + hs(i, seed + 5) * (x1 - x0), yy = y + hs(i, seed + 6) * h * 0.4 - h * 0.3; g.beginPath(); g.moveTo(x, yy); g.lineTo(x + 2, yy - h * 0.35); g.stroke(); g.fillStyle = g.strokeStyle; g.fillRect(x + 1, yy - h * 0.35 - 2, 2, 3); }
  if (lit(p)) { g.fillStyle = "rgba(240,236,200,0.35)"; for (let i = 0; i < n * 2; i++) g.fillRect(x0 + hs(i, seed + 3) * (x1 - x0), y - h * 0.5 * hs(i, seed + 4) + h * 0.2, 1.5, 1.5); }
}
/** bamboo thicket: slim culms with nodes and leaf sprays */
function bamboo(g: C2, p: Pal, x: number, yb: number, h: number, n: number, seed: number, col: string) {
  for (let k = 0; k < n; k++) {
    const bx = x + (k - n / 2) * h * 0.03, lean = (hs(k, seed) - 0.5) * 0.5 + (k - n / 2) * 0.04, hh = h * (0.7 + 0.3 * hs(k, seed + 1)), tx = bx + lean * hh;
    g.strokeStyle = col; g.lineWidth = Math.max(1.5, h * 0.012); g.beginPath(); g.moveTo(bx, yb); g.quadraticCurveTo(bx + lean * hh * 0.3, yb - hh * 0.6, tx, yb - hh); g.stroke();
    for (let j = 1; j < 8; j++) { const f = j / 8, px = lerp(bx, tx, f * f * 0.7 + f * 0.3), py = yb - hh * f; g.lineWidth = Math.max(1, h * 0.006); g.beginPath(); g.moveTo(px - h * 0.009, py); g.lineTo(px + h * 0.009, py); g.stroke();
      if (j > 3) { g.fillStyle = col; for (let q = 0; q < 3; q++) { const a = (q - 1) * 0.6 + (j % 2 ? 0.8 : -0.8); g.beginPath(); g.ellipse(px + Math.sin(a) * h * 0.04, py + h * 0.012, h * 0.04, h * 0.006, a + Math.PI / 2, 0, TAU); g.fill(); } } }
  }
}
/** small ground orchid: arching stem with 3 pale flowers */
function orchid(g: C2, p: Pal, x: number, y: number, s: number, seed: number) {
  g.strokeStyle = LEAF(p, seed); g.lineWidth = Math.max(1, s * 0.05); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + s * 0.2, y - s, x + s * 0.6, y - s * 0.8); g.stroke();
  g.fillStyle = LEAF(p, seed + 1); for (const sd of [-1, 1]) { g.beginPath(); g.ellipse(x + sd * s * 0.2, y - s * 0.05, s * 0.25, s * 0.06, sd * 0.3, 0, TAU); g.fill(); }
  g.fillStyle = K(p, "#efe6d0", "#28304a"); for (let k = 0; k < 3; k++) { const f = 0.45 + k * 0.2, [fx, fy] = qpt([x, y], [x + s * 0.2, y - s], [x + s * 0.6, y - s * 0.8], f); for (let j = 0; j < 5; j++) { const a = (j / 5) * TAU; g.beginPath(); g.ellipse(fx + Math.cos(a) * s * 0.06, fy + 4 + Math.sin(a) * s * 0.06, s * 0.06, s * 0.025, a, 0, TAU); g.fill(); } }
}
/** far mossy forest backdrop: sky + two rows of stunted tree silhouettes + floor fill */
function mBack(g: C2, p: Pal, seed: number, hz: number, night: boolean) {
  const sky = g.createLinearGradient(0, -PAD, 0, hz + 200); sky.addColorStop(0, K(p, night ? "#77736a" : "#b4ae9c", "#050913")); sky.addColorStop(1, K(p, night ? "#999384" : "#d2ccba", "#0c1424"));
  g.fillStyle = sky; g.fillRect(-PAD, -PAD, W + 2 * PAD, H + 2 * PAD);
  for (let k = 0; k < 9; k++) mossTree(g, p, -PAD + (k + hs(k, seed)) * (W + 2 * PAD) / 9, hz + 40 * hs(k, seed + 1), 340 + 160 * hs(k, seed + 2), seed + k * 3, { col: DF(p, 4), mcol: DF(p, 4), lean: (hs(k, seed + 3) - 0.5) * 0.5, dmax: 2 });
  g.fillStyle = DF(p, 4); g.fillRect(-PAD, hz + 30, W + 2 * PAD, H + PAD - hz);
  for (let k = 0; k < 7; k++) mossTree(g, p, -PAD + (k + hs(k, seed + 5)) * (W + 2 * PAD) / 7, hz + 110 + 50 * hs(k, seed + 6), 500 + 200 * hs(k, seed + 7), seed + 50 + k * 3, { col: DF(p, 3), mcol: DF(p, 3), lean: (hs(k, seed + 8) - 0.5) * 0.6, dmax: 3 });
  for (let k = 0; k < 4; k++) bamboo(g, p, -60 + k * 330 + 80 * hs(k, seed + 9), hz + 150, 420, 7, seed + 60 + k, DF(p, 3));
  g.fillStyle = DF(p, 3); g.fillRect(-PAD, hz + 150, W + 2 * PAD, H + PAD - hz - 150);
}
/** midground: big mossy trees (given), rhododendron, tree ferns */
function mMid(g: C2, p: Pal, seed: number, trees: [number, number, number, number][]) {
  for (let k = 0; k < trees.length; k++) { const [x, yb, h, lean] = trees[k]; mossTree(g, p, x, yb, h, seed + k * 11, { col: DF(p, 2), mcol: K(p, "#5e6a3c", "#0a1424"), lean, dmax: 3 }); }
  for (let k = 0; k < 3; k++) treeFern(g, p, 100 + k * 380 + 90 * hs(k, seed + 1), trees[0][1] + 20, 280 + 80 * hs(k, seed + 2), seed + 30 + k, DF(p, 2));
  for (let k = 0; k < 4; k++) rhodo(g, p, 40 + k * 300 + 70 * hs(k, seed + 3), trees[0][1] + 40, 120, seed + 40 + k);
}
/** near floor: earth, moss carpets, roots, litter, ferns, ground pitchers, fungi, orchids, tufts */
function mGround(g: C2, p: Pal, y0: number, seed: number, o: { path?: boolean } = {}) {
  const gg = g.createLinearGradient(0, y0, 0, H + PAD); gg.addColorStop(0, K(p, "#6a5c40", "#090d18")); gg.addColorStop(1, K(p, "#3e3424", "#03050b")); g.fillStyle = gg; g.fillRect(-PAD, y0, W + 2 * PAD, H + PAD - y0);
  litter(g, p, -PAD, W + PAD, y0 + 10, H + PAD, 520, 0.7, 2.6, seed);
  if (o.path) { g.strokeStyle = K(p, "rgba(140,112,80,0.55)", "rgba(20,28,46,0.6)"); g.lineWidth = 90; g.beginPath(); g.moveTo(-PAD, y0 + 120); g.quadraticCurveTo(540, y0 + 200, W + PAD, y0 + 260); g.stroke(); }
  for (let k = 0; k < 5; k++) mossCarpet(g, p, -PAD + k * 280, -PAD + k * 280 + 260, y0 + 40 + 200 * hs(k, seed + 1), 22 + 16 * hs(k, seed + 2), seed + 10 + k, 26);
  rootSteps(g, p, [[60, y0 + 110], [300, y0 + 150], [560, y0 + 190], [820, y0 + 230], [1030, y0 + 270]], 150, seed + 20);
  for (let k = 0; k < 6; k++) fern(g, -40 + k * 220 + 50 * hs(k, seed + 3), y0 + 60 + 60 * hs(k, seed + 4), 90 + 50 * hs(k, seed + 5), 0, seed + 30 + k, LEAF(p, k));
  pitcher(g, p, 900, y0 + 140, 1.4, seed + 40); pitcher(g, p, 180, y0 + 220, 1.2, seed + 41); mushrooms(g, p, 640, y0 + 120, 1.2, seed + 42); mushrooms(g, p, 80, y0 + 300, 1.5, seed + 43);
  orchid(g, p, 420, y0 + 90, 40, seed + 44); orchid(g, p, 980, y0 + 260, 46, seed + 45); rock(g, p, 760, y0 + 300, 30, seed + 46); rock(g, p, 300, y0 + 360, 22, seed + 47);
  for (let k = 0; k < 36; k++) tuft(g, hs(k, seed + 50) * (W + 2 * PAD) - PAD, y0 + 50 + hs(k, seed + 51) * (H - y0), 14 + 22 * hs(k, seed + 52), 5, 0.05, LEAF(p, k), seed + k, 1.3);
}
/** live beard moss strand(s) hanging from a point, swaying with the gust */
function beardLive(c: C2, p: Pal, x: number, y: number, len: number, t: number, seed: number, wind = 1, col?: string) {
  c.strokeStyle = col ?? MOSS(p, seed); c.lineCap = "round";
  for (let k = 0; k < 5; k++) { const L = len * (0.5 + 0.5 * hs(k, seed)), sw = wind * (6 + 10 * hs(k, seed + 1)) * Math.sin(t * (0.7 + 0.2 * hs(k, seed + 2)) + seed + k), bx = x + (k - 2) * 3;
    c.lineWidth = 1 + 1.4 * hs(k, seed + 3); c.beginPath(); c.moveTo(bx, y); c.quadraticCurveTo(bx + sw * 0.3, y + L * 0.5, bx + sw, y + L); c.stroke(); }
}
/** dew drop glint on a leaf tip */
function dew(c: C2, p: Pal, x: number, y: number, t: number, seed: number) {
  const g0 = 0.4 + 0.6 * Math.pow(0.5 + 0.5 * Math.sin(t * 0.9 + seed * 2.1), 4);
  c.fillStyle = K(p, `rgba(255,252,240,${0.85 * g0})`, `rgba(170,190,230,${0.6 * g0})`); c.beginPath(); c.arc(x, y, 2.3, 0, TAU); c.fill();
}
function dragonfly(c: C2, p: Pal, x: number, y: number, s: number, t: number, seed: number) {
  const f = 0.35 + 0.35 * Math.abs(Math.sin(t * 30 + seed)); c.strokeStyle = K(p, "#2a2218", "#05080f"); c.lineWidth = 2 * s; c.beginPath(); c.moveTo(x - 16 * s, y); c.lineTo(x + 10 * s, y); c.stroke();
  c.fillStyle = K(p, `rgba(250,246,232,${f})`, `rgba(150,170,210,${f * 0.6})`); for (const sd of [-1, 1]) for (const ox of [2, 7]) { c.beginPath(); c.ellipse(x + ox * s, y + sd * 6 * s, 3 * s, 9 * s, sd * 0.3, 0, TAU); c.fill(); }
}
function kingfisher(c: C2, p: Pal, x: number, y: number, s: number, t: number) {
  const bob = Math.pow(Math.max(0, Math.sin(t * 1.3)), 8) * 3 * s; c.save(); c.translate(x, y - bob); c.scale(s, s);
  c.fillStyle = K(p, "#3a5060", "#060a14"); c.beginPath(); c.ellipse(0, 0, 7, 10, 0.3, 0, TAU); c.fill(); c.beginPath(); c.arc(-3, -11, 6, 0, TAU); c.fill();
  c.beginPath(); c.moveTo(-8, -12); c.lineTo(-22, -9); c.lineTo(-8, -9); c.fill(); c.beginPath(); c.moveTo(3, 6); c.lineTo(8, 16); c.lineTo(4, 16); c.fill();
  c.fillStyle = K(p, "#c88a50", "#141c2e"); c.beginPath(); c.ellipse(-1, 3, 4, 6, 0.3, 0, TAU); c.fill(); c.restore();
}
/** crisp hiking-shoe print in mud: sole outline + lugs, wet rim */
function bootPrint(g: C2, p: Pal, x: number, y: number, s: number, ang: number) {
  g.save(); g.translate(x, y); g.rotate(ang); g.scale(s, s * 0.55);
  g.fillStyle = K(p, "#4a3a26", "#04070d"); g.beginPath(); g.ellipse(0, -14, 11, 16, 0, 0, TAU); g.fill(); g.beginPath(); g.ellipse(0, 16, 8.5, 11, 0, 0, TAU); g.fill(); g.fillRect(-7, -4, 14, 14);
  g.fillStyle = K(p, "#7a6648", "#0e1626"); for (let r = 0; r < 6; r++) for (let q = -1; q <= 1; q++) { const yy = -26 + r * 6.5, ww = r < 4 ? 4 : 3; g.fillRect(q * 5.5 - ww / 2, yy, ww, 3); }
  for (let r = 0; r < 3; r++) for (let q = -1; q <= 1; q += 2) g.fillRect(q * 3.6 - 1.5, 10 + r * 6, 3, 3);
  if (lit(p)) { g.strokeStyle = "rgba(250,240,214,0.55)"; g.lineWidth = 1.2; g.beginPath(); g.ellipse(0, -14, 12, 17, 0, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); }
  g.restore();
}
/** crushed clear water bottle lying on its side */
function bottleLie(c: C2, p: Pal, x: number, y: number, s: number, ang: number) {
  c.save(); c.translate(x, y); c.rotate(ang);
  c.fillStyle = K(p, "rgba(220,226,222,0.75)", "rgba(60,80,120,0.6)"); c.beginPath(); c.moveTo(-60 * s, -14 * s); c.lineTo(20 * s, -16 * s); c.quadraticCurveTo(34 * s, -16 * s, 40 * s, -8 * s); c.lineTo(52 * s, -6 * s); c.lineTo(52 * s, 6 * s); c.lineTo(40 * s, 8 * s); c.quadraticCurveTo(34 * s, 15 * s, 20 * s, 15 * s); c.lineTo(-60 * s, 14 * s); c.quadraticCurveTo(-66 * s, 0, -60 * s, -14 * s); c.fill();
  c.strokeStyle = ink(p); c.lineWidth = 1.4; c.stroke();
  c.fillStyle = K(p, "#2e4a5a", "#0e1828"); c.fillRect(52 * s, -8 * s, 10 * s, 16 * s);
  c.strokeStyle = K(p, "rgba(40,30,20,0.55)", "rgba(150,170,210,0.4)"); c.lineWidth = 1;
  for (let k = 0; k < 5; k++) { c.beginPath(); c.moveTo(-50 * s + k * 15 * s, -13 * s); c.lineTo(-44 * s + k * 15 * s + (k % 2 ? 5 : -5) * s, 0); c.lineTo(-50 * s + k * 15 * s, 13 * s); c.stroke(); }
  c.fillStyle = K(p, "rgba(255,252,240,0.8)", "rgba(170,190,230,0.5)"); c.fillRect(-40 * s, -10 * s, 50 * s, 2.5 * s);
  c.fillStyle = K(p, "#c8b890", "#1a2236"); c.fillRect(-30 * s, -12 * s, 34 * s, 24 * s);
  c.restore();
}
/** twisted sweet wrapper (empty), crinkled, striped */
function wrapper(c: C2, p: Pal, x: number, y: number, s: number, ang: number, seed: number) {
  c.save(); c.translate(x, y); c.rotate(ang); const f = K(p, ["#d8c49a", "#c8a07a", "#e0d6bc"][seed % 3], "#232c46");
  c.fillStyle = f; c.beginPath(); c.moveTo(-10 * s, -7 * s); c.quadraticCurveTo(0, -10 * s, 10 * s, -7 * s); c.lineTo(12 * s, 6 * s); c.quadraticCurveTo(0, 9 * s, -11 * s, 7 * s); c.closePath(); c.fill();
  for (const sd of [-1, 1]) { c.beginPath(); c.moveTo(sd * 10 * s, -3 * s); c.lineTo(sd * 22 * s, -9 * s - hs(seed, sd) * 3 * s); c.lineTo(sd * 20 * s, 0); c.lineTo(sd * 23 * s, 8 * s); c.lineTo(sd * 10 * s, 3 * s); c.closePath(); c.fill(); }
  c.strokeStyle = ink(p); c.lineWidth = 1; c.stroke();
  c.strokeStyle = K(p, "rgba(60,30,20,0.6)", "rgba(150,170,210,0.35)"); for (let k = -2; k <= 2; k++) { c.beginPath(); c.moveTo(k * 4 * s, -8 * s); c.lineTo(k * 4 * s + 2 * s, 7 * s); c.stroke(); }
  c.restore();
}

// =================================================================================================
// 1. SEARCH (27.8-33.31): [dron] drone over the mossy canopy with its lamp, [heli] AW139-like rescue helicopter hovering over the
//    ridge in cloud, [asli] Semai Orang Asli volunteers + Bomba walking the mossy forest in a line (walkPhase), [duaMinggu] found
//    off the trail: boot prints, a water bottle, sweet wrappers, a marker stick.
// =================================================================================================
const [SEA, SEB] = SHOT_RANGE("search");
const S_HE = CUE("heli"), S_AS = CUE("asli"), S_DM = CUE("duaMinggu");
const seSec = (t: number) => (t < S_HE ? 0 : t < S_AS ? 1 : t < S_DM ? 2 : 3);
const GREY: RGB = [222, 226, 228];
// ---- a) drone over the canopy
/** rounded montane crowns seen from above, rows back (small, pale) to front (big, dark) */
function crowns(g: C2, p: Pal, y0: number, y1: number, rows: number, seed: number) {
  for (let r = 0; r < rows; r++) {
    const f = r / (rows - 1), y = lerp(y0, y1, f * (0.6 + 0.4 * f)), s = lerp(30, 150, f * f), col = DF(p, Math.max(0, Math.min(4, Math.round(4.4 - f * 4.4)))), n = Math.ceil((W + 2 * PAD) / (s * 0.95)) + 1;
    for (let i = 0; i < n; i++) {
      const cx = -PAD + (i + (hs(i, seed + r) - 0.5) * 0.7) * s * 0.95, cy = y + (hs(i, seed + r + 50) - 0.5) * s * 0.8, sz = 0.8 + 0.45 * hs(i, seed + r + 70);
      g.fillStyle = col; for (let k = 0; k < 7; k++) { const a = (k / 7) * TAU + r + i; g.beginPath(); g.arc(cx + Math.cos(a) * s * 0.42 * sz, cy + Math.sin(a) * s * 0.26 * sz, s * sz * (0.3 + 0.16 * hs(k, seed + i)), 0, TAU); g.fill(); }
      g.beginPath(); g.arc(cx, cy - s * 0.2 * sz, s * 0.42 * sz, 0, TAU); g.fill();
      if (lit(p)) { g.strokeStyle = `rgba(250,244,226,${0.15 + 0.3 * f})`; g.lineWidth = Math.max(1, s * 0.03); g.beginPath(); g.arc(cx - s * 0.1, cy - s * 0.2, s * 0.4, Math.PI * 1.1, Math.PI * 1.6); g.stroke(); }
      if (f > 0.4 && hs(i, seed + r + 9) < 0.3) { g.strokeStyle = MOSS(p, i); g.lineWidth = Math.max(1, s * 0.02); for (let k = 0; k < 4; k++) { const bx = cx - s * 0.3 + k * s * 0.2; g.beginPath(); g.moveTo(bx, cy + s * 0.2); g.lineTo(bx + 2, cy + s * (0.45 + 0.2 * hs(k, i))); g.stroke(); } }
      if (f > 0.3 && hs(i, seed + r + 11) < 0.07) { g.strokeStyle = K(p, "#8a8270", "#0e1628"); g.lineWidth = Math.max(1.5, s * 0.04); g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + s * 0.1, cy - s * 0.9); g.lineTo(cx + s * 0.3, cy - s * 1.1); g.moveTo(cx + s * 0.06, cy - s * 0.6); g.lineTo(cx - s * 0.2, cy - s * 0.8); g.stroke(); } // dead snag
    }
  }
}
function saBack(g: C2, p: Pal) {
  const sky = g.createLinearGradient(0, -PAD, 0, 900); sky.addColorStop(0, K(p, "#a8a496", "#060a14")); sky.addColorStop(1, K(p, "#d6d0be", "#101a2e")); g.fillStyle = sky; g.fillRect(-PAD, -PAD, W + 2 * PAD, H + 2 * PAD);
  for (let r = 0; r < 3; r++) { const y = 560 + r * 110, col = DF(p, 4 - r); g.fillStyle = col; g.beginPath(); g.moveTo(-PAD, H); for (let x = -PAD; x <= W + PAD; x += 20) g.lineTo(x, y - 160 * Math.pow(Math.sin((x + r * 300) / 520 + r), 2) - 40 * hs(Math.floor(x / 20), r + 3)); g.lineTo(W + PAD, H); g.fill(); }
  crowns(g, p, 860, 2000, 16, 71);
}
const droneAt = (t: number): P2 => [move(t, SEA, S_HE, 330, 640), 700 + 14 * Math.sin(t * 1.1)];
function drone(c: C2, p: Pal, x: number, y: number, s: number, t: number) {
  c.save(); c.translate(x, y); c.rotate(0.05 + 0.03 * Math.sin(t * 0.7)); const body = K(p, "#2a2622", "#05080f");
  c.strokeStyle = body; c.lineWidth = 6 * s; c.lineCap = "round"; c.beginPath(); c.moveTo(-60 * s, -6 * s); c.lineTo(60 * s, -6 * s); c.moveTo(-38 * s, -14 * s); c.lineTo(38 * s, -14 * s); c.stroke();
  c.fillStyle = body; c.beginPath(); c.roundRect(-26 * s, -18 * s, 52 * s, 22 * s, 8 * s); c.fill();
  const rot: [number, number, number][] = [[-60, -14, 0.55], [60, -14, 0.55], [-38, -22, 0.3], [38, -22, 0.3]];
  for (const [rx, ry, a] of rot) {
    c.fillStyle = K(p, `rgba(40,36,30,${a * 0.45})`, `rgba(120,140,180,${a * 0.3})`); c.beginPath(); c.ellipse(rx * s, ry * s, 30 * s, 4 * s, 0, 0, TAU); c.fill(); c.fillStyle = body; c.fillRect(rx * s - 2 * s, ry * s, 4 * s, 9 * s);
    const ph = t * 47 + rx; c.strokeStyle = K(p, "rgba(30,26,20,0.55)", "rgba(150,170,210,0.35)"); c.lineWidth = 1.5 * s; c.beginPath(); c.moveTo(rx * s - Math.cos(ph) * 30 * s, ry * s - Math.sin(ph) * 3 * s); c.lineTo(rx * s + Math.cos(ph) * 30 * s, ry * s + Math.sin(ph) * 3 * s); c.stroke();
  }
  c.strokeStyle = body; c.lineWidth = 3 * s; c.beginPath(); c.moveTo(-18 * s, 4 * s); c.lineTo(-24 * s, 22 * s); c.lineTo(-34 * s, 22 * s); c.moveTo(18 * s, 4 * s); c.lineTo(24 * s, 22 * s); c.lineTo(34 * s, 22 * s); c.stroke();
  c.fillStyle = body; c.beginPath(); c.arc(0, 10 * s, 8 * s, 0, TAU); c.fill(); c.fillRect(8 * s, 2 * s, 14 * s, 8 * s);
  c.fillStyle = K(p, "#e8e0c8", "#c8d4f0"); c.beginPath(); c.arc(3 * s, 11 * s, 3 * s, 0, TAU); c.fill(); c.fillRect(14 * s, 8 * s, 8 * s, 3 * s);
  const bl = Math.pow(Math.max(0, Math.sin(t * 3)), 8); c.fillStyle = `rgba(255,140,110,${0.3 + 0.5 * bl})`; c.beginPath(); c.arc(-60 * s, -6 * s, 3 * s, 0, TAU); c.fill(); c.fillStyle = `rgba(150,240,170,${0.3 + 0.5 * bl})`; c.beginPath(); c.arc(60 * s, -6 * s, 3 * s, 0, TAU); c.fill();
  if (lit(p)) { c.fillStyle = "rgba(250,244,226,0.5)"; c.fillRect(-20 * s, -16 * s, 30 * s, 2.5 * s); }
  c.restore();
}
function drawSearchA(c: C2, p: Pal, t: number, L: LayerFn) {
  const mi = mist(t), [dx, dy] = droneAt(t), gs = gust(t);
  L(0.6); full(c, p, "se:a-back", (g) => saBack(g, p), 0.7);
  for (let k = 0; k < 3; k++) bird(c, p, 120 + ((t * (40 + 10 * k) + k * 300) % 1000), 520 + k * 50 + 8 * Math.sin(t * 2 + k), 9, t * 9 + k, DF(p, 1));
  fogBand(c, p, 860, 150, 0.7 * mi, t, 3); fogBand(c, p, 1150, 120, 0.5 * mi, t, 6);
  L(1);
  drone(c, p, dx, dy, 1.4, t);
  // downwash: crowns under the drone shiver, a ring of disturbed mist
  const wx = dx + 60, wy = 1240;
  c.fillStyle = DF(p, 1); for (let k = 0; k < 14; k++) { const a = (k / 14) * TAU, r = 90 + 50 * hs(k, 77), j = 4 * Math.sin(t * 11 + k * 1.7); c.beginPath(); c.ellipse(wx + Math.cos(a) * r * 1.6 + j, wy + Math.sin(a) * r * 0.35, 9, 3.5, a + j * 0.1, 0, TAU); c.fill(); }
  c.strokeStyle = K(p, "rgba(240,236,224,0.35)", "rgba(110,130,170,0.25)"); c.lineWidth = 2; for (let k = 0; k < 2; k++) { const q = ((t * 0.8 + k * 0.5) % 1); c.beginPath(); c.ellipse(wx, wy, 60 + q * 220, 14 + q * 40, 0, 0, TAU); c.globalAlpha = 1 - q; c.stroke(); c.globalAlpha = 1; }
  for (let k = 0; k < 5; k++) dew(c, p, 140 + k * 200 + 30 * hs(k, 3), 1380 + 120 * hs(k, 4), t, k);
  fogBand(c, p, 1500, 140, 0.45 * mi, t, 9);
  L(1.6); c.save(); c.filter = "blur(8px)"; const fc = K(p, "#120b08", "#02040a");
  leafSpray(c, -30, 1760, 3.2, -0.5, Math.sin(t * 0.7) * (0.6 + gs), 1, fc); leafSpray(c, 1110, 1700, 3, -2.6, Math.sin(t * 0.6 + 1) * (0.6 + gs), 2, fc);
  c.restore(); c.filter = "none";
}
function searchALights(t: number): Light[] { const [dx, dy] = droneAt(t); return [{ k: "spot", x: 540, y: 300, r: 1300, i: 0.3, col: GREY }, cone([dx + 30, dy + 16], [dx + 60, 1240], 120, 0.75, HEADLAMP, 0.7), { k: "spot", x: dx + 60, y: 1240, r: 240, i: 0.35, col: HEADLAMP }, { k: "spot", x: 540, y: 1500, r: 700, i: 0.15, col: GREY }]; }
// ---- b) helicopter over the ridge in cloud
const HE = { x: 560, y: 720, s: 0.95 };
function sbBack(g: C2, p: Pal) {
  const sky = g.createLinearGradient(0, -PAD, 0, 1200); sky.addColorStop(0, K(p, "#9e9a8c", "#050912")); sky.addColorStop(1, K(p, "#d4cebc", "#0f182b")); g.fillStyle = sky; g.fillRect(-PAD, -PAD, W + 2 * PAD, H + 2 * PAD);
  g.fillStyle = DF(p, 4); g.beginPath(); g.moveTo(-PAD, H); for (let x = -PAD; x <= W + PAD; x += 16) g.lineTo(x, 1000 - 220 * Math.exp(-Math.pow((x - 860) / 260, 2)) - 30 * hs(Math.floor(x / 16), 2)); g.lineTo(W + PAD, H); g.fill();
}
const RIDGE = (x: number) => 1180 - 0.18 * (x - 540) + 26 * Math.sin(x / 90);
function sbRidge(g: C2, p: Pal) {
  g.fillStyle = DF(p, 2); g.beginPath(); g.moveTo(-PAD, H + PAD); for (let x = -PAD; x <= W + PAD; x += 12) g.lineTo(x, RIDGE(x)); g.lineTo(W + PAD, H + PAD); g.fill();
  for (let k = 0; k < 11; k++) { const x = -PAD + k * 128 + 40 * hs(k, 3); mossTree(g, p, x, RIDGE(x) + 10, 240 + 140 * hs(k, 4), 200 + k * 7, { col: DF(p, 2), mcol: K(p, "#5e6a3c", "#0a1424"), lean: (hs(k, 5) - 0.5) * 0.7 + 0.15, dmax: 3 }); }
  for (let k = 0; k < 8; k++) { const x = -PAD + k * 180 + 60 * hs(k, 6); rhodo(g, p, x, RIDGE(x) + 30, 90, 220 + k); }
  g.fillStyle = DF(p, 1); g.fillRect(-PAD, 1520, W + 2 * PAD, H + PAD - 1520); mossCarpet(g, p, -PAD, W + PAD, 1525, 40, 230, 70);
  for (let k = 0; k < 8; k++) fern(g, -40 + k * 160, 1560 + 60 * hs(k, 7), 140 + 40 * hs(k, 8), 0, 240 + k, LEAF(p, k));
}
function heli(c: C2, p: Pal, x: number, y: number, s: number, t: number) {
  c.save(); c.translate(x, y + 6 * Math.sin(t * 0.8)); c.rotate(-0.04 + 0.015 * Math.sin(t * 0.6)); c.scale(s, s);
  const body = K(p, "#2e2a26", "#05080f"), pale = K(p, "#d8d2c0", "#26365a");
  // tail boom, fin, stabiliser
  c.fillStyle = body; c.beginPath(); c.moveTo(150, -70); c.lineTo(440, -52); c.lineTo(440, -34); c.lineTo(150, -10); c.closePath(); c.fill();
  c.beginPath(); c.moveTo(410, -50); c.lineTo(452, -138); c.lineTo(474, -138); c.lineTo(452, -36); c.closePath(); c.fill(); c.fillRect(372, -44, 50, 8);
  // fuselage
  c.beginPath(); c.moveTo(-300, 14); c.quadraticCurveTo(-298, -40, -240, -62); c.lineTo(-70, -84); c.quadraticCurveTo(-30, -122, 40, -118); c.lineTo(130, -104); c.quadraticCurveTo(170, -90, 175, -56); c.lineTo(160, -8); c.quadraticCurveTo(100, 44, 40, 46); c.lineTo(-210, 44); c.quadraticCurveTo(-292, 40, -300, 14); c.closePath(); c.fill();
  // windows + open cabin door
  c.fillStyle = pale; c.beginPath(); c.moveTo(-292, 6); c.quadraticCurveTo(-284, -36, -236, -54); c.lineTo(-176, -60); c.lineTo(-184, 2); c.closePath(); c.fill();
  for (let k = 0; k < 3; k++) { c.beginPath(); c.roundRect(-150 + k * 58, -50, 42, 30, 6); c.fill(); }
  c.fillStyle = K(p, "#0e0a08", "#020409"); c.fillRect(20, -62, 92, 92);
  c.strokeStyle = pale; c.lineWidth = 3; c.beginPath(); c.moveTo(-292, 18); c.lineTo(160, 16); c.stroke(); // stripe
  if (lit(p)) { c.strokeStyle = "rgba(250,244,226,0.55)"; c.lineWidth = 4; c.beginPath(); c.moveTo(-232, -58); c.lineTo(-70, -80); c.quadraticCurveTo(-30, -116, 40, -112); c.stroke(); c.font = "bold 26px sans-serif"; c.fillStyle = "rgba(250,244,226,0.85)"; c.fillText("BOMBA", 230, -40); }
  // winch arm + cable swaying, wheels, searchlight, exhaust, antenna
  c.strokeStyle = body; c.lineWidth = 6; c.beginPath(); c.moveTo(30, -70); c.lineTo(126, -76); c.lineTo(132, -60); c.stroke();
  const sw = 10 * Math.sin(t * 0.9); c.lineWidth = 1.6; c.strokeStyle = K(p, "#4a443c", "#0c1220"); c.beginPath(); c.moveTo(130, -60); c.quadraticCurveTo(132 + sw * 0.4, 60, 128 + sw, 170); c.stroke(); c.fillStyle = body; c.beginPath(); c.arc(128 + sw, 174, 6, 0, TAU); c.fill();
  c.fillStyle = body; for (const wx of [-200, 70]) { c.fillRect(wx - 3, 40, 6, 18); c.beginPath(); c.arc(wx, 62, 10, 0, TAU); c.fill(); }
  c.beginPath(); c.arc(-236, 46, 9, 0, TAU); c.fill(); c.fillStyle = K(p, "#f0ead8", "#c8d4f0"); c.beginPath(); c.arc(-238, 50, 5, 0, TAU); c.fill();
  c.fillStyle = body; c.fillRect(-60, 40, 3, 22); c.beginPath(); c.ellipse(120, -104, 20, 10, 0, 0, TAU); c.fill();
  // mast + main rotor disc with blade streaks
  c.fillRect(34, -138, 12, 22); c.fillStyle = K(p, "rgba(40,36,30,0.18)", "rgba(110,130,170,0.16)"); c.beginPath(); c.ellipse(40, -140, 400, 13, 0, 0, TAU); c.fill();
  c.strokeStyle = K(p, "rgba(30,26,20,0.35)", "rgba(150,170,210,0.3)"); c.lineWidth = 4;
  for (let k = 0; k < 5; k++) { const ph = t * 20 + k * TAU / 5, ex = Math.cos(ph) * 400, ey = Math.sin(ph) * 13; c.beginPath(); c.moveTo(40, -140); c.lineTo(40 + ex, -140 + ey); c.stroke(); }
  // tail rotor
  c.fillStyle = K(p, "rgba(40,36,30,0.2)", "rgba(110,130,170,0.18)"); c.beginPath(); c.arc(462, -112, 42, 0, TAU); c.fill();
  c.lineWidth = 2.5; for (let k = 0; k < 4; k++) { const ph = t * 31 + k * Math.PI / 2; c.beginPath(); c.moveTo(462, -112); c.lineTo(462 + Math.cos(ph) * 42, -112 + Math.sin(ph) * 42); c.stroke(); }
  // anti-collision beacon (slow, soft)
  const bl = Math.pow(Math.max(0, Math.sin(t * 2.2)), 10); c.fillStyle = `rgba(255,110,90,${0.25 + 0.55 * bl})`; c.beginPath(); c.arc(70, -120, 5, 0, TAU); c.fill(); c.beginPath(); c.arc(464, -140, 4, 0, TAU); c.fill();
  c.restore();
}
function drawSearchB(c: C2, p: Pal, t: number, L: LayerFn) {
  const mi = mist(t), gs = gust(t);
  L(0.6); full(c, p, "se:b-back", (g) => sbBack(g, p), 0.7);
  fogBand(c, p, 960, 170, 0.75 * mi, t, 2);
  for (let k = 0; k < 4; k++) bird(c, p, 80 + k * 70 + 20 * Math.sin(t + k), 1060 + k * 18, 7, t * 8 + k, DF(p, 2));
  L(0.85); heli(c, p, HE.x, HE.y, HE.s, t);
  fogBand(c, p, 830, 110, 0.35 * mi, t, 4, -200, 500);
  L(1); full(c, p, "se:b-ridge", (g) => sbRidge(g, p));
  // downwash: ridge treetops under the rotor bend, beard moss streams, leaves torn loose
  for (let k = 0; k < 7; k++) { const x = 280 + k * 80, y = RIDGE(x) - 200 - 60 * hs(k, 5); leafSpray(c, x, y, 1.3, -1.57 + 0.5 * Math.sin(t * 6 + k), Math.sin(t * 7 + k) * 1.5, 80 + k, DF(p, 2)); beardLive(c, p, x + 20, y + 20, 60, t * 4, 90 + k, 1.6, DF(p, 2)); }
  for (let k = 0; k < 10; k++) { const q = ((t * 0.6 + hs(k, 7)) % 1), lx = 300 + hs(k, 8) * 520 + Math.sin(t * 3 + k) * 60 * q, ly = RIDGE(lx) - 300 * q - 100; c.fillStyle = LEAF(p, k); c.beginPath(); c.ellipse(lx, ly, 6, 2.5, t * 5 + k, 0, TAU); c.fill(); }
  fogBand(c, p, 1300, 120, 0.5 * mi, t, 7);
  L(1.6); c.save(); c.filter = "blur(8px)"; const fc = K(p, "#120b08", "#02040a");
  leafSpray(c, -30, 1740, 3.2, -0.45, Math.sin(t * 0.8) * (0.8 + gs), 5, fc); leafSpray(c, 1110, 1640, 3.2, -2.6, Math.sin(t * 0.7) * (0.8 + gs), 6, fc);
  c.restore(); c.filter = "none";
}
function searchBLights(t: number): Light[] { const ly = HE.y + 6 * Math.sin(t * 0.8) + 46 * HE.s, lx = HE.x - 238 * HE.s; return [{ k: "spot", x: 700, y: 200, r: 1300, i: 0.3, col: GREY }, cone([lx, ly], [lx - 120, 1250], 130, 0.8, HELI, 0.8), { k: "spot", x: lx - 120, y: 1250, r: 260, i: 0.35, col: HELI }, { k: "spot", x: 540, y: 1650, r: 700, i: 0.12, col: GREY }]; }
// ---- c) the search line through the mossy forest (walkPhase, feet locked)
const SC_H = persp(760, 1300, ADULT);
const SC_P = [
  { id: "c0", x: 60, y: 1190, seed: 81, kind: 1, off: 0.4 }, { id: "c1", x: 300, y: 1225, seed: 82, kind: 0, off: 2.1 },
  { id: "c2", x: 560, y: 1262, seed: 83, kind: 1, off: 3.7 }, { id: "c3", x: 820, y: 1300, seed: 84, kind: 0, off: 5.0 },
];
const SC_MID = (S_AS + S_DM) / 2;
const scPos = (S: typeof SC_P[number], t: number) => { const h = SC_H(S.y), ph = (walkPhase(t) ?? 0) + S.off, ph0 = (walkPhase(SC_MID) ?? 0) + S.off; return { x: S.x + walkDistance(ph - ph0, h), ph, h }; };
const SC_TREES: [number, number, number, number][] = [[120, 1020, 760, -0.1], [520, 990, 640, 0.12], [930, 1040, 820, -0.05]];
function drawSearchC(c: C2, p: Pal, t: number, L: LayerFn) {
  const mi = mist(t), gs = gust(t), cr = cricketsOn(t);
  L(0.6); full(c, p, "se:c-back", (g) => mBack(g, p, 301, 760, false), 0.7);
  fogBand(c, p, 880, 160, 0.75 * mi, t, 2);
  L(0.85); full(c, p, "se:c-mid", (g) => mMid(g, p, 311, SC_TREES));
  for (let k = 0; k < 6; k++) beardLive(c, p, 60 + k * 190, 300 + 90 * hs(k, 3), 90 + 40 * hs(k, 4), t, 120 + k, 0.5 + gs, DF(p, 2));
  web(c, p, 700, 760, 40, t, 0.7); squirrel(c, p, 540, 640, 1, t, 4); bird(c, p, 300 + 40 * Math.sin(t * 0.5), 560, 8, t * 7, DF(p, 2));
  fogBand(c, p, 1080, 90, 0.5 * mi, t, 5);
  L(1); full(c, p, "se:c-ground", (g) => mGround(g, p, 1110, 321, { path: true }));
  twig(c, p, [880, 870], [960, 850], 3); ribbon(c, p, 930, 858, 70, t, 2, 0.5 + 0.5 * gs);
  const ppl = [...SC_P].sort((a, b) => a.y - b.y);
  for (const S of ppl) {
    const { x, ph, h } = scPos(S, t); shadowAt(c, p, x, S.y, h * 0.12);
    const pose: SidePose = { dir: 1, walk: ph, head: 0.18 + 0.05 * Math.sin(t * 0.7 + S.seed), idle: { t, seed: S.seed, amount: 0.3 } };
    if (S.kind === 0) penyelamat(c, p, x, S.y, h, p.fig, pose, { t, seed: S.seed, act: "stand" }); else penduduk(c, p, x, S.y, h, p.fig, pose, { t, seed: S.seed, act: "stand" });
  }
  for (let k = 0; k < 3; k++) { const a = t * (0.9 + 0.2 * k) + k * 2; butterfly(c, p, 200 + k * 300 + Math.cos(a) * 40, 960 + Math.sin(a * 1.3) * 30, 0.8, t, k); }
  frog(c, p, 980, 1330, 0.6, t, 2, cr); leech(c, p, 140, 1290, 1, t, 2);
  fogBand(c, p, 1320, 60, 0.3 * mi, t, 8);
  L(1.3); full(c, p, "se:c-near", (g) => nearGround(g, p, 1420, 331));
  for (let k = 0; k < 5; k++) dew(c, p, 120 + k * 210, 1500 + 60 * hs(k, 9), t, k + 4);
  L(1.6); c.save(); c.filter = "blur(8px)"; const fc = K(p, "#120b08", "#02040a");
  leafSpray(c, -30, 1720, 3.2, -0.5, Math.sin(t * 0.7) * (0.6 + gs), 7, fc); leafSpray(c, 1110, 1690, 3, -2.6, Math.sin(t * 0.6 + 1) * (0.6 + gs), 8, fc); leafSpray(c, 1120, 150, 2.6, 2.4, Math.sin(t * 0.5) * (0.6 + gs), 9, fc);
  c.restore(); c.filter = "none";
}
function searchCLights(_t: number): Light[] { return [{ k: "spot", x: 600, y: 300, r: 1100, i: 0.32, col: GREY }, cone([760, -160], [520, 1100], 220, 0.35, NOON, 0.6), { k: "spot", x: 540, y: 1100, r: 600, i: 0.25, col: GREY }]; }
// ---- d) the finds: boot prints leading off-trail, a bottle, sweet wrappers, a marker stick
function sdGround(g: C2, p: Pal) {
  g.fillStyle = K(p, "#7a6a4c", "#070b15"); g.fillRect(-PAD, -PAD, W + 2 * PAD, H + 2 * PAD);
  const mud = g.createRadialGradient(560, 960, 60, 560, 960, 620); mud.addColorStop(0, K(p, "#8c7a58", "#0d1424")); mud.addColorStop(1, K(p, "#5a4a32", "#05080f")); g.fillStyle = mud; g.fillRect(-PAD, -PAD, W + 2 * PAD, H + 2 * PAD);
  litter(g, p, -PAD, W + PAD, -PAD, H + PAD, 700, 2, 4, 401);
  for (let k = 0; k < 4; k++) mossCarpet(g, p, -PAD + k * 340, -PAD + k * 340 + 300, 380 + 1100 * hs(k, 2), 50, 410 + k, 30);
  mossCarpet(g, p, -PAD, 260, 1300, 70, 420, 40); mossCarpet(g, p, 780, W + PAD, 640, 60, 421, 40);
  for (let k = 0; k < 5; k++) bootPrint(g, p, 300 + k * 120 + 10 * Math.sin(k * 2), 1260 - k * 120, 2.4 - k * 0.15, 0.6 + 0.05 * k + (k % 2 ? 0.25 : -0.1));
  g.strokeStyle = K(p, "#5a4a32", "#060a14"); g.lineWidth = 22; g.beginPath(); g.moveTo(-PAD, 560); g.quadraticCurveTo(400, 520, W + PAD, 420); g.stroke();
  if (lit(p)) { g.strokeStyle = "rgba(250,240,214,0.45)"; g.lineWidth = 3; g.beginPath(); g.moveTo(-PAD, 550); g.quadraticCurveTo(400, 510, W + PAD, 410); g.stroke(); }
  for (let k = 0; k < 5; k++) fern(g, -60 + k * 300, 1700 + 80 * hs(k, 3), 220, 0, 430 + k, LEAF(p, k));
  pitcher(g, p, 880, 1240, 2.6, 440); mushrooms(g, p, 180, 760, 2.4, 441); orchid(g, p, 960, 900, 70, 442);
  g.fillStyle = K(p, "#b8b0a0", "#18223a"); g.beginPath(); g.ellipse(640, 1420, 120, 22, 0.1, 0, TAU); g.fill(); // puddle in a print
}
function drawSearchD(c: C2, p: Pal, t: number, L: LayerFn) {
  const mi = mist(t), gs = gust(t);
  L(1); full(c, p, "se:d-ground", (g) => sdGround(g, p));
  rings(c, p, 640, 1420, t, 1.6, 1, 1.4); rings(c, p, 600, 1416, t, 2.1, 3, 1);
  bottleLie(c, p, 620, 960, 2.2, -0.35);
  wrapper(c, p, 420, 1080, 2.2, 0.4, 0); wrapper(c, p, 790, 1110, 2, -0.7, 1); wrapper(c, p, 560, 1170, 1.8, 1.2, 2);
  // marker stick with flagging tape planted by the finds
  c.strokeStyle = K(p, "#5a4630", "#060a14"); c.lineWidth = 7; c.beginPath(); c.moveTo(880, 1060); c.lineTo(900, 700); c.stroke(); ribbon(c, p, 898, 716, 110, t, 4, 0.5 + 0.5 * gs);
  gnats(c, p, 640 + 20 * Math.cos(t * 1.2), 840, 40, 8, t, 5);
  leech(c, p, 300, 1350, 1.6, t, 3); for (let k = 0; k < 4; k++) dew(c, p, 820 + k * 30, 1150 + 8 * k, t, k);
  fogBand(c, p, 300, 160, 0.35 * mi, t, 3);
  L(1.6); c.save(); c.filter = "blur(10px)"; const fc = K(p, "#120b08", "#02040a");
  leafSpray(c, -30, 1650, 3.6, -0.4, Math.sin(t * 0.7) * (0.6 + gs), 11, fc); leafSpray(c, 1110, 260, 3.2, 2.5, Math.sin(t * 0.6) * (0.6 + gs), 12, fc);
  c.restore(); c.filter = "none";
}
function searchDLights(t: number): Light[] { return [{ k: "spot", x: 600, y: 1000, r: 650, i: 0.55, col: NOON }, cone([200, -100], [620, 1000], 200, 0.4 + 0.05 * Math.sin(t), NOON, 0.5), { k: "spot", x: 540, y: 1600, r: 600, i: 0.15, col: GREY }]; }
function drawSearch(c: C2, p: Pal, _u: number, t: number, L: LayerFn) { const s = seSec(t); if (s === 0) drawSearchA(c, p, t, L); else if (s === 1) drawSearchB(c, p, t, L); else if (s === 2) drawSearchC(c, p, t, L); else drawSearchD(c, p, t, L); }
const searchLights = (_u: number, t: number) => { const s = seSec(t); return s === 0 ? searchALights(t) : s === 1 ? searchBLights(t) : s === 2 ? searchCLights(t) : searchDLights(t); };

// =================================================================================================
// 2. FOUND (33.31-39.71): late afternoon, a jungle river near Kampung Lubuk Gaharu (Pos Musoh). Two Orang Asli men with a rod and a
//    cast net walk the gravel bar; [jumpa] they stop, one points across the shallows: far away a small weak figure on the other bank;
//    [lemah] medium: she staggers in the shallows with the plastic bag of plants; [menangis] she cries, hands at her face, the bag
//    dropped; a man wades in to help. Faces only at medium distance.
// =================================================================================================
const [FOA, FOB] = SHOT_RANGE("found");
const F_JU = CUE("jumpa"), F_LE = CUE("lemah"), F_ME = CUE("menangis");
const foSec = (t: number) => (t < F_JU ? 0 : t < F_LE ? 1 : 2);
const SUNL: RGB = [255, 196, 140];
const FBANK = 935, FBAR = (x: number) => 1150 + 0.03 * x;
function foBack(g: C2, p: Pal) {
  const sky = g.createLinearGradient(0, -PAD, 0, 900); sky.addColorStop(0, K(p, "#b4a688", "#060a14")); sky.addColorStop(1, K(p, "#e2d2b2", "#121a2e")); g.fillStyle = sky; g.fillRect(-PAD, -PAD, W + 2 * PAD, H + 2 * PAD);
  for (let r = 0; r < 2; r++) { g.fillStyle = DF(p, 4 - r); g.beginPath(); g.moveTo(-PAD, H); for (let x = -PAD; x <= W + PAD; x += 18) g.lineTo(x, 640 + r * 90 - 150 * Math.pow(Math.sin((x + r * 400) / 600 + 0.5), 2) - 25 * hs(Math.floor(x / 18), r + 5)); g.lineTo(W + PAD, H); g.fill(); }
  canopyBand(g, FBANK - 20, 120, 501, DF(p, 3)); g.fillStyle = DF(p, 3); g.fillRect(-PAD, FBANK - 30, W + 2 * PAD, 40);
  // Orang Asli stilt huts far on the right bank: bamboo walls, attap roofs, a ladder
  for (let k = 0; k < 2; k++) { const hx = 820 + k * 150, hy = FBANK - 40 - k * 6, s = 0.9 - k * 0.15; g.fillStyle = DF(p, 2);
    for (let q = 0; q < 4; q++) g.fillRect(hx - 40 * s + q * 26 * s, hy - 26 * s, 3 * s, 26 * s);
    g.fillRect(hx - 44 * s, hy - 62 * s, 90 * s, 36 * s); g.beginPath(); g.moveTo(hx - 58 * s, hy - 60 * s); g.lineTo(hx, hy - 100 * s); g.lineTo(hx + 60 * s, hy - 60 * s); g.closePath(); g.fill();
    if (lit(p)) { g.strokeStyle = "rgba(240,230,200,0.4)"; g.lineWidth = 1; for (let q = 0; q < 8; q++) { g.beginPath(); g.moveTo(hx - 40 * s + q * 11 * s, hy - 60 * s); g.lineTo(hx - 40 * s + q * 11 * s, hy - 28 * s); g.stroke(); } }
    g.strokeStyle = DF(p, 2); g.lineWidth = 2; g.beginPath(); g.moveTo(hx + 50 * s, hy - 28 * s); g.lineTo(hx + 66 * s, hy + 2); g.stroke(); }
  for (const [bx, n] of [[60, 9], [380, 7], [640, 8]] as const) bamboo(g, p, bx, FBANK + 4, 460, n, 510 + bx, DF(p, 2));
  for (let k = 0; k < 3; k++) mossTree(g, p, 200 + k * 260, FBANK + 6, 380 + 80 * hs(k, 3), 520 + k * 9, { col: DF(p, 2), mcol: DF(p, 2), lean: (hs(k, 4) - 0.5) * 0.4, dmax: 3 });
}
function foRiver(g: C2, p: Pal) {
  const wg = g.createLinearGradient(0, FBANK, 0, 1300); wg.addColorStop(0, K(p, "#8e8672", "#0a1222")); wg.addColorStop(0.15, K(p, "#c8bea2", "#132036")); wg.addColorStop(1, K(p, "#a49a80", "#0c1626")); g.fillStyle = wg; g.fillRect(-PAD, FBANK, W + 2 * PAD, 420);
  g.fillStyle = K(p, "rgba(60,52,36,0.35)", "rgba(2,4,9,0.5)"); g.fillRect(-PAD, FBANK, W + 2 * PAD, 40); // bank reflection
  if (lit(p)) { g.strokeStyle = "rgba(255,250,236,0.5)"; g.lineWidth = 1.5; for (let k = 0; k < 60; k++) { const x = hs(k, 3) * (W + 2 * PAD) - PAD, y = FBANK + 50 + hs(k, 4) * 200, l = 20 + 60 * hs(k, 5); g.beginPath(); g.moveTo(x, y); g.lineTo(x + l, y); g.stroke(); } }
  // far gravel spit (where she comes out), boulders in the stream
  g.fillStyle = K(p, "#b0a68c", "#141c30"); g.beginPath(); g.ellipse(820, FBANK + 30, 260, 22, 0, 0, TAU); g.fill();
  for (let k = 0; k < 30; k++) { g.fillStyle = K(p, hs(k, 8) > 0.5 ? "#8a8270" : "#c4bca4", "#0e1628"); g.beginPath(); g.ellipse(600 + hs(k, 6) * 440, FBANK + 20 + hs(k, 7) * 26, 4, 2, 0, 0, TAU); g.fill(); }
  for (let k = 0; k < 9; k++) { const bx = hs(k, 11) * W, by = FBANK + 60 + hs(k, 12) * 170; rock(g, p, bx, by, 14 + 26 * hs(k, 13) * (by - FBANK) / 200, 530 + k); }
  // near gravel bar + pebbles
  g.fillStyle = K(p, "#a89c80", "#0f1729"); g.beginPath(); g.moveTo(-PAD, FBAR(-PAD) - 10); for (let x = -PAD; x <= W + PAD; x += 30) g.lineTo(x, FBAR(x) - 14 - 8 * Math.sin(x / 70)); g.lineTo(W + PAD, H + PAD); g.lineTo(-PAD, H + PAD); g.fill();
  for (let k = 0; k < 420; k++) { const x = hs(k, 21) * (W + 2 * PAD) - PAD, q = hs(k, 22), y = FBAR(x) - 6 + q * 260, s = 2 + 6 * q; g.fillStyle = K(p, ["#8a8270", "#c4bca4", "#6e6656", "#b0a690"][k % 4], k % 3 ? "#0c1424" : "#121b30"); g.beginPath(); g.ellipse(x, y, s, s * 0.55, hs(k, 23), 0, TAU); g.fill(); }
  // near bank: dark earth, boulders, ferns, a beached bamboo raft, a fish trap
  g.fillStyle = K(p, "#5a4c36", "#05080f"); g.beginPath(); g.moveTo(-PAD, 1420); g.quadraticCurveTo(540, 1360, W + PAD, 1440); g.lineTo(W + PAD, H + PAD); g.lineTo(-PAD, H + PAD); g.fill();
  litter(g, p, -PAD, W + PAD, 1400, H + PAD, 300, 2, 3.4, 541);
  for (let k = 0; k < 6; k++) rock(g, p, 60 + k * 200 + 60 * hs(k, 3), 1420 + 80 * hs(k, 4), 40 + 30 * hs(k, 5), 550 + k);
  g.save(); g.translate(170, 1370); g.rotate(-0.06); for (let k = 0; k < 7; k++) { g.fillStyle = K(p, k % 2 ? "#a08a58" : "#8a7448", "#0a101e"); g.beginPath(); g.roundRect(-220, k * 11, 440, 10, 5); g.fill(); if (lit(p)) { g.strokeStyle = "rgba(40,30,16,0.6)"; g.lineWidth = 1; for (let n = 0; n < 4; n++) { g.beginPath(); g.moveTo(-200 + n * 120, k * 11); g.lineTo(-200 + n * 120, k * 11 + 10); g.stroke(); } } }
  g.strokeStyle = K(p, "#4a3a26", "#04070d"); g.lineWidth = 4; for (const xx of [-180, 0, 180]) { g.beginPath(); g.moveTo(xx, -3); g.lineTo(xx + 6, 80); g.stroke(); } g.restore();
  g.fillStyle = K(p, "#7a6440", "#0a101e"); g.beginPath(); g.ellipse(900, 1400, 34, 22, 0.3, 0, TAU); g.fill(); g.strokeStyle = ink(p); g.lineWidth = 1; for (let k = 0; k < 6; k++) { g.beginPath(); g.moveTo(870 + k * 10, 1384); g.lineTo(872 + k * 10, 1418); g.stroke(); } // bubu trap
  for (let k = 0; k < 6; k++) fern(g, -60 + k * 230, 1560 + 60 * hs(k, 3), 220 + 60 * hs(k, 4), 0, 560 + k, LEAF(p, k));
  for (let k = 0; k < 30; k++) tuft(g, hs(k, 571) * (W + 2 * PAD) - PAD, 1440 + hs(k, 572) * 400, 20 + 30 * hs(k, 573), 5, 0.05, LEAF(p, k), 580 + k, 1.6);
}
/** live water: drifting highlight dashes, rapids around boulders, sun glints, drifting leaves */
function waterLive(c: C2, p: Pal, t: number, y0: number, y1: number, seed: number, glints: number) {
  c.strokeStyle = K(p, "rgba(255,252,240,0.55)", "rgba(150,170,210,0.35)"); c.lineWidth = 1.6; c.beginPath();
  for (let k = 0; k < 50; k++) { const y = y0 + hs(k, seed) * (y1 - y0), sp = 20 + 30 * hs(k, seed + 1), x = ((hs(k, seed + 2) * 1400 + t * sp) % 1400) - 160, l = 12 + 40 * (y - y0) / (y1 - y0); c.moveTo(x, y); c.lineTo(x + l, y + 1); }
  c.stroke();
  for (let k = 0; k < glints; k++) { const x = hs(k, seed + 5) * W, y = y0 + 20 + hs(k, seed + 6) * (y1 - y0 - 40), a = Math.pow(Math.max(0, Math.sin(t * (1.1 + hs(k, seed + 7)) + k * 2.3)), 6); if (a < 0.05) continue; c.fillStyle = K(p, `rgba(255,252,236,${0.9 * a})`, `rgba(255,214,170,${0.55 * a})`); c.beginPath(); c.ellipse(x, y, 7, 1.8, 0, 0, TAU); c.fill(); }
  for (let k = 0; k < 4; k++) { const x = ((hs(k, seed + 8) * 1300 + t * 26) % 1300) - 110, y = y0 + 40 + hs(k, seed + 9) * (y1 - y0 - 60); c.fillStyle = K(p, "#8a6a3e", "#0e1626"); c.beginPath(); c.ellipse(x, y + 2 * Math.sin(t * 2 + k), 8, 3, 0.2 + 0.3 * Math.sin(t + k), 0, TAU); c.fill(); }
}
const FO_M = [{ seed: 91, x0: 0, y: FBAR(300) - 2, net: false }, { seed: 92, x0: -210, y: FBAR(100) + 8, net: true }];
const FO_STR = 0.75;
function foMan(c: C2, p: Pal, x: number, y: number, h: number, t: number, seed: number, pose: SidePose, net: boolean, act: "stand" | "point" = "stand") {
  const J = penduduk(c, p, x, y, h, p.fig, pose, { t, seed, act });
  const an = handAnchor(J, net ? "F" : "B"), d = pose.dir ?? 1;
  c.strokeStyle = K(p, "#3a2e1e", "#04070d"); c.lineCap = "round";
  if (!net) { // bamboo rod over the shoulder, line dangling from the tip
    const tip: P2 = [an.x + d * 0.55 * h, an.y - 0.62 * h]; c.lineWidth = Math.max(2, 0.008 * h); c.beginPath(); c.moveTo(an.x - d * 0.12 * h, an.y + 0.14 * h); c.lineTo(tip[0], tip[1]); c.stroke();
    c.strokeStyle = K(p, "rgba(40,30,20,0.6)", "rgba(150,170,210,0.4)"); c.lineWidth = 1; const sw = 0.03 * h * Math.sin(t * 1.4 + seed); c.beginPath(); c.moveTo(tip[0], tip[1]); c.quadraticCurveTo(tip[0] + sw, tip[1] + 0.15 * h, tip[0] + sw * 1.6, tip[1] + 0.28 * h); c.stroke();
  } else { // folded cast net (jala) hanging over the forearm: lead weights at the hem
    c.fillStyle = K(p, "rgba(70,60,44,0.8)", "rgba(10,16,30,0.9)"); c.beginPath(); c.moveTo(an.x - 0.03 * h, an.y - 0.01 * h); c.quadraticCurveTo(an.x - 0.07 * h, an.y + 0.14 * h, an.x - 0.02 * h, an.y + 0.24 * h); c.lineTo(an.x + 0.06 * h, an.y + 0.24 * h); c.quadraticCurveTo(an.x + 0.07 * h, an.y + 0.1 * h, an.x + 0.03 * h, an.y - 0.01 * h); c.closePath(); c.fill();
    c.strokeStyle = K(p, "rgba(240,232,206,0.45)", "rgba(110,130,170,0.3)"); c.lineWidth = 1; for (let k = 0; k < 6; k++) { c.beginPath(); c.moveTo(an.x - 0.04 * h + k * 0.016 * h, an.y); c.lineTo(an.x - 0.03 * h + k * 0.016 * h, an.y + 0.23 * h); c.stroke(); }
    c.fillStyle = K(p, "#2a2218", "#03050a"); for (let k = 0; k < 6; k++) { c.beginPath(); c.arc(an.x - 0.02 * h + k * 0.015 * h, an.y + 0.245 * h, 0.006 * h, 0, TAU); c.fill(); }
  }
  return J;
}
function drawFoundA(c: C2, p: Pal, t: number, L: LayerFn) {
  const mi = mist(t), bz = breeze(t);
  L(0.6); full(c, p, "fo:back", (g) => foBack(g, p), 0.7);
  c.strokeStyle = K(p, "rgba(230,224,210,0.5)", "rgba(110,130,170,0.35)"); c.lineWidth = 3; for (let k = 0; k < 6; k++) { const q = ((t * 0.1 + k / 6) % 1); c.beginPath(); c.arc(880 + 8 * Math.sin(q * 6 + t), FBANK - 100 - q * 200, 6 + q * 18, 0, TAU); c.globalAlpha = 1 - q; c.stroke(); c.globalAlpha = 1; } // hut smoke
  for (let k = 0; k < 3; k++) bird(c, p, 200 + ((t * 30 + k * 260) % 900), 420 + k * 40, 8, t * 8 + k, DF(p, 2));
  fogBand(c, p, FBANK - 60, 70, 0.25 * mi, t, 3);
  L(1); full(c, p, "fo:river", (g) => foRiver(g, p));
  waterLive(c, p, t, FBANK + 40, FBAR(540) - 30, 600, 12);
  kingfisher(c, p, 990, FBANK + 10, 1.2, t); c.strokeStyle = K(p, "#4a3a26", "#04070d"); c.lineWidth = 4; c.beginPath(); c.moveTo(1060, FBANK + 60); c.lineTo(980, FBANK + 26); c.stroke();
  for (let k = 0; k < 3; k++) { const a = t * (0.7 + 0.2 * k) + k * 2; dragonfly(c, p, 300 + k * 260 + Math.cos(a) * 60, 1030 + Math.sin(a * 1.6) * 30, 1, t, k); }
  const ph0 = TAU * (t - FOA) / 1.4;
  for (const M of [...FO_M].sort((a, b) => a.y - b.y)) {
    const h = Math.round(ADULT * 0.84 * (M.y / FBAR(300))), ph = ph0 + M.seed, x = M.x0 + walkDistance(ph0, h, { stride: FO_STR });
    shadowAt(c, p, x, M.y, h * 0.12);
    foMan(c, p, x, M.y, h, t, M.seed, { dir: 1, walk: ph, stride: FO_STR, head: 0.05, idle: { t, seed: M.seed, amount: 0.4 }, ...(M.net ? { gripF: "fist" as const, reachF: [x + 0.16 * h, M.y - 0.55 * h] as P2 } : { gripB: "fist" as const, reachB: [x + 0.08 * h, M.y - 0.74 * h] as P2 }) }, M.net);
  }
  L(1.6); c.save(); c.filter = "blur(8px)"; const fc = K(p, "#120b08", "#02040a");
  leafSpray(c, -30, 1700, 3.2, -0.5, Math.sin(t * 0.7) * bz, 21, fc); leafSpray(c, 1110, 1640, 3, -2.6, Math.sin(t * 0.6 + 1) * bz, 22, fc); leafSpray(c, 1120, 140, 2.6, 2.4, Math.sin(t * 0.5) * bz, 23, fc);
  c.restore(); c.filter = "none";
}
// ---- b) [jumpa]: they stop; one points; far away across the shallows a small staggering figure with a bag
const FB_HER = { x: 870, y: FBANK + 30 };
function drawFoundB(c: C2, p: Pal, t: number, L: LayerFn) {
  const mi = mist(t), bz = breeze(t);
  L(0.6); full(c, p, "fo:back", (g) => foBack(g, p), 0.7);
  fogBand(c, p, FBANK - 60, 70, 0.25 * mi, t, 3);
  L(1); full(c, p, "fo:river", (g) => foRiver(g, p));
  waterLive(c, p, t, FBANK + 40, FBAR(540) - 30, 600, 12);
  kingfisher(c, p, 990, FBANK + 10, 1.2, t);
  // her: tiny, weak, stepping slowly toward the water (stagger, bag in the fist)
  const hh = 250, sph = TAU * (t - F_JU) / 1.8, hx = FB_HER.x - walkDistance(sph, hh, { gait: "stagger" });
  shadowAt(c, p, hx, FB_HER.y, hh * 0.12);
  jaslinda(c, p, hx, FB_HER.y, hh, p.fig, { dir: -1, walk: sph }, { t, act: "stagger", weak: 0.9, pack: true, seed: 11 });
  for (let k = 0; k < 2; k++) rings(c, p, hx - 10 + k * 20, FB_HER.y + 6, t, 1.4, k + 2, 0.7);
  for (let k = 0; k < 2; k++) { const a = t * 0.8 + k * 3; dragonfly(c, p, 520 + k * 200 + Math.cos(a) * 50, 1050 + Math.sin(a * 1.5) * 25, 1, t, k + 4); }
  // the two men, stopped at the water's edge; the front one points across
  const M0 = FO_M[0], M1 = FO_M[1], h0 = Math.round(ADULT * 0.84), h1 = Math.round(ADULT * 0.84 * (M1.y / FBAR(300)));
  const pt = settle(t, F_JU, F_JU + 0.6, 0, 1, 0.06);
  shadowAt(c, p, 280, M1.y, h1 * 0.12); foMan(c, p, 280, M1.y, h1, t, M1.seed, { dir: 1, head: -0.08 * pt, gripF: "fist", reachF: [280 + 0.16 * h1, M1.y - 0.55 * h1], idle: { t, seed: M1.seed, amount: 0.3 } }, true);
  shadowAt(c, p, 470, M0.y, h0 * 0.12);
  foMan(c, p, 470, M0.y, h0, t, M0.seed, { dir: 1, head: -0.1 * pt, gripB: "fist", reachB: [470 + 0.08 * h0, M0.y - 0.74 * h0], ...(pt > 0.05 ? { gripF: "point" as const, reachF: [470 + (0.1 + 0.22 * pt) * h0, M0.y - (0.62 + 0.26 * pt) * h0] as P2 } : {}), idle: { t, seed: M0.seed, amount: 0.3 } }, false);
  L(1.6); c.save(); c.filter = "blur(8px)"; const fc = K(p, "#120b08", "#02040a");
  leafSpray(c, -30, 1700, 3.2, -0.5, Math.sin(t * 0.7) * bz, 21, fc); leafSpray(c, 1110, 1640, 3, -2.6, Math.sin(t * 0.6 + 1) * bz, 22, fc);
  c.restore(); c.filter = "none";
}
function foundABLights(_t: number): Light[] { return [{ k: "spot", x: 980, y: 420, r: 1300, i: 0.5, col: SUNL }, cone([1300, 200], [500, 1150], 360, 0.35, DUSK, 0.6), { k: "spot", x: FB_HER.x, y: FB_HER.y - 120, r: 220, i: 0.3, col: SUNL }, { k: "spot", x: 400, y: 1600, r: 700, i: 0.15, col: DUSK }]; }
// ---- c) medium: she staggers in the shallows [lemah], then cries [menangis]; a man wades in from the left
const FC = { x: 640, y: 1640, h: 760 }, FCW = 1600;
function fcBack(g: C2, p: Pal) {
  const sky = g.createLinearGradient(0, -PAD, 0, 1200); sky.addColorStop(0, K(p, "#a89a7c", "#060a14")); sky.addColorStop(1, K(p, "#cfc0a0", "#0f172a")); g.fillStyle = sky; g.fillRect(-PAD, -PAD, W + 2 * PAD, H + 2 * PAD);
  canopyBand(g, 1100, 700, 611, DF(p, 3)); g.fillStyle = DF(p, 3); g.fillRect(-PAD, 1090, W + 2 * PAD, H);
  for (const [bx, n] of [[120, 11], [960, 9]] as const) bamboo(g, p, bx, 1560, 1200, n, 620 + bx, DF(p, 2));
  mossTree(g, p, 470, 1560, 900, 631, { col: DF(p, 2), mcol: DF(p, 2), lean: 0.08, dmax: 3 });
  g.fillStyle = DF(p, 2); g.fillRect(-PAD, 1500, W + 2 * PAD, 120);
  for (let k = 0; k < 7; k++) fern(g, -40 + k * 190, 1560 + 20 * hs(k, 3), 160 + 60 * hs(k, 4), 0, 640 + k, DF(p, 1));
  for (let k = 0; k < 3; k++) ginger(g, p, 250 + k * 330, 1560, 160, 650 + k);
  // gravel edge + water
  g.fillStyle = K(p, "#a89c80", "#0f1729"); g.fillRect(-PAD, 1570, W + 2 * PAD, 40);
  for (let k = 0; k < 140; k++) { g.fillStyle = K(p, ["#8a8270", "#c4bca4", "#6e6656"][k % 3], "#0c1424"); g.beginPath(); g.ellipse(hs(k, 661) * (W + 2 * PAD) - PAD, 1574 + hs(k, 662) * 30, 5, 2.5, 0, 0, TAU); g.fill(); }
}
function fcWater(c: C2, p: Pal, t: number) {
  const wg = c.createLinearGradient(0, FCW, 0, H + PAD); wg.addColorStop(0, K(p, "rgba(170,160,136,0.92)", "rgba(14,24,42,0.94)")); wg.addColorStop(1, K(p, "rgba(130,120,98,0.96)", "rgba(8,14,26,0.96)"));
  c.fillStyle = wg; c.beginPath(); c.moveTo(-PAD, FCW); for (let x = -PAD; x <= W + PAD; x += 20) c.lineTo(x, FCW + 3 * Math.sin(x / 40 + t * 2)); c.lineTo(W + PAD, H + PAD); c.lineTo(-PAD, H + PAD); c.fill();
  waterLive(c, p, t, FCW + 10, H, 700, 10);
}
function drawFoundC(c: C2, p: Pal, t: number, L: LayerFn) {
  const bz = breeze(t), cry = t >= F_ME;
  L(0.7); full(c, p, "fo:c-back", (g) => fcBack(g, p), 0.8);
  for (let k = 0; k < 4; k++) beardLive(c, p, 200 + k * 220, 760 + 60 * hs(k, 3), 80, t, 140 + k, 0.4 * bz, DF(p, 2));
  dragonfly(c, p, 860 + 40 * Math.cos(t), 1200 + 20 * Math.sin(t * 1.5), 1.3, t, 7);
  L(1);
  // she staggers a step (stagger) then stops and cries; the bag drops to the gravel when she cries
  const sph = TAU * (t - F_LE) / 1.8, x = FC.x - (cry ? walkDistance(TAU * (F_ME - F_LE) / 1.8, FC.h, { gait: "stagger" }) : walkDistance(sph, FC.h, { gait: "stagger" }));
  if (cry) plasticBag(c, p, x + 90, FCW - 0.95 * 0.24 * FC.h, 0.24 * FC.h, p.fig, { t, sway: -0.25, seed: 3 });
  jaslinda(c, p, x, FC.y, FC.h, p.fig, cry ? { dir: -1, breath: breathPhase(t) } : { dir: -1, walk: sph }, { t, act: cry ? "cry" : "stagger", weak: 0.9, pack: true, seed: 11 });
  // the helper wading in from the left (cropped, medium; neutral face, reaching out)
  const mh = 820, mx = move(t, F_LE, FOB, -10, 150), mph = TAU * (t - F_LE) / 1.3;
  penduduk(c, p, mx, 1780, mh, p.fig, { dir: 1, walk: mph, stride: 0.5, lean: 0.1, gripF: "open", reachF: [mx + 0.42 * mh, 1780 - 0.62 * mh], idle: { t, seed: 91, amount: 0.3 } }, { t, seed: 91, act: "stand" });
  fcWater(c, p, t);
  for (let k = 0; k < 3; k++) rings(c, p, x - 30 + k * 40, FCW + 8, t, 1.3, k + 7, 2.2); rings(c, p, mx + 40, FCW + 30, t, 1, 3, 2.6);
  L(1.6); c.save(); c.filter = "blur(9px)"; const fc = K(p, "#120b08", "#02040a");
  leafSpray(c, 1110, 1300, 3.2, -2.7, Math.sin(t * 0.6 + 1) * bz, 24, fc); leafSpray(c, 1120, 160, 2.8, 2.4, Math.sin(t * 0.5) * bz, 25, fc);
  c.restore(); c.filter = "none";
}
function foundCLights(_t: number): Light[] { return [{ k: "spot", x: 900, y: 600, r: 1200, i: 0.45, col: SUNL }, { k: "spot", x: FC.x - 40, y: FC.y - 0.8 * FC.h, r: 420, i: 0.4, col: SUNL }, { k: "spot", x: 300, y: 1700, r: 600, i: 0.15, col: DUSK }]; }
function drawFound(c: C2, p: Pal, _u: number, t: number, L: LayerFn) { const s = foSec(t); if (s === 0) drawFoundA(c, p, t, L); else if (s === 1) drawFoundB(c, p, t, L); else drawFoundC(c, p, t, L); }
const foundLights = (_u: number, t: number) => (foSec(t) < 2 ? foundABLights(t) : foundCLights(t));

// =================================================================================================
// 3. SURVIVE (39.71-44.2): memory cuts. a) she sits slumped against a mossy trunk, breathing (breathPhase); [takMakan] CLOSE: her open
//    hand with empty sweet wrappers; [airHutan] she kneels at a trickle and cups water (act drink); [periuk] CLOSE: a pitcher-plant cup
//    tipped at her lips (act drink, seed >= 100), Nepenthes hanging crisp behind.
// =================================================================================================
const [SUA, SUB] = SHOT_RANGE("survive");
const U_TM = CUE("takMakan"), U_AH = CUE("airHutan"), U_PE = CUE("periuk");
const suSec = (t: number) => (t < U_TM ? 0 : t < U_AH ? 1 : t < U_PE ? 2 : 3);
const SU_TREES: [number, number, number, number][] = [[300, 1060, 900, 0.06], [760, 1020, 700, -0.12], [1040, 1060, 760, 0.05]];
const SUA_P = { x: 500, y: 1270 }, SUC_P = { x: 430, y: 1300 }, STREAM = { x: 720, y: 1300 };
function suGround(g: C2, p: Pal) {
  mGround(g, p, 1120, 701);
  mossTree(g, p, 400, 1280, 980, 711, { col: K(p, "#4a3e2e", "#05080f"), mcol: MOSS(p, 1), lean: -0.05, dmax: 3 }); // her trunk
  // trickle down mossy rocks into a small pool
  for (let k = 0; k < 4; k++) rock(g, p, STREAM.x + 30 - k * 10, 960 + k * 90, 70 - k * 8, 720 + k);
  mossCarpet(g, p, STREAM.x - 80, STREAM.x + 140, 940, 30, 730, 20);
  g.fillStyle = K(p, "#b8b2a0", "#16203a"); g.beginPath(); g.ellipse(STREAM.x, STREAM.y, 130, 24, 0, 0, TAU); g.fill(); g.strokeStyle = ink(p); g.lineWidth = 1.5; g.stroke();
  pitcher(g, p, STREAM.x + 170, 1250, 1.8, 731); pitcher(g, p, 160, 1180, 1.5, 732);
}
function streamLive(c: C2, p: Pal, t: number) {
  c.strokeStyle = K(p, "rgba(255,252,240,0.7)", "rgba(150,175,215,0.5)"); c.lineWidth = 2;
  for (let k = 0; k < 4; k++) { const x0 = STREAM.x + 34 - k * 10, y0 = 920 + k * 90; c.beginPath(); for (let j = 0; j <= 8; j++) { const yy = y0 + j * 11, xx = x0 + 3 * Math.sin(yy * 0.1 - t * 9 + k); j ? c.lineTo(xx, yy) : c.moveTo(xx, yy); } c.stroke(); }
  for (let k = 0; k < 5; k++) drip(c, p, STREAM.x - 20 + k * 12, 900 + k * 80, 60, t, 0.9 + 0.2 * k, k);
  rings(c, p, STREAM.x + 10, STREAM.y, t, 0.9, 1, 1.4); rings(c, p, STREAM.x - 40, STREAM.y + 4, t, 1.3, 2, 1.1);
}
function drawSurviveForest(c: C2, p: Pal, t: number, L: LayerFn, who: (c: C2) => void) {
  const mi = mist(t), gs = gust(t);
  L(0.6); full(c, p, "su:back", (g) => mBack(g, p, 741, 780, false), 0.7);
  fogBand(c, p, 900, 160, 0.7 * mi, t, 2);
  L(0.85); full(c, p, "su:mid", (g) => mMid(g, p, 751, SU_TREES));
  for (let k = 0; k < 6; k++) beardLive(c, p, 80 + k * 180, 360 + 70 * hs(k, 3), 100, t, 160 + k, 0.5 + gs, DF(p, 2));
  bird(c, p, 700 + 30 * Math.sin(t * 0.6), 520, 8, t * 7, DF(p, 2)); web(c, p, 880, 820, 44, t, 0.8);
  fogBand(c, p, 1090, 90, 0.5 * mi, t, 5);
  L(1); full(c, p, "su:ground", (g) => suGround(g, p));
  streamLive(c, p, t);
  for (let k = 0; k < 4; k++) beardLive(c, p, 330 + k * 40, 520 + 30 * k, 90, t, 170 + k, 0.4 + gs);
  who(c);
  for (let k = 0; k < 2; k++) { const a = t * 1.1 + k * 2; moth(c, p, 820 + Math.cos(a) * 40, 780 + Math.sin(a * 1.4) * 30, 0.7, t, k); }
  for (let k = 0; k < 6; k++) dew(c, p, 100 + k * 170, 1180 + 40 * hs(k, 5), t, k + 9);
  leech(c, p, 920, 1240, 1, t, 5); frog(c, p, STREAM.x + 120, STREAM.y + 10, 0.6, t, 4, 0.4);
  L(1.3); full(c, p, "su:near", (g) => nearGround(g, p, 1440, 761));
  L(1.6); c.save(); c.filter = "blur(8px)"; const fc = K(p, "#120b08", "#02040a");
  leafSpray(c, -30, 1720, 3.2, -0.5, Math.sin(t * 0.7) * (0.6 + gs), 31, fc); leafSpray(c, 1110, 1680, 3, -2.6, Math.sin(t * 0.6 + 1) * (0.6 + gs), 32, fc);
  c.restore(); c.filter = "none";
}
function drawSurviveA(c: C2, p: Pal, t: number, L: LayerFn) {
  drawSurviveForest(c, p, t, L, (c) => { shadowAt(c, p, SUA_P.x + 60, SUA_P.y, 120); jaslinda(c, p, SUA_P.x, SUA_P.y, ADULT, p.fig, { dir: 1, breath: breathPhase(t) }, { t, act: "sit", weak: 0.85, seed: 11 }); });
}
function drawSurviveC(c: C2, p: Pal, t: number, L: LayerFn) {
  const h = Math.round(ADULT * 1.1);
  drawSurviveForest(c, p, t, L, (c) => { shadowAt(c, p, SUC_P.x + 80, SUC_P.y, 140); jaslinda(c, p, SUC_P.x + 110, SUC_P.y, h, p.fig, { dir: 1, breath: breathPhase(t) }, { t, act: "drink", weak: 0.8, seed: 11 }); });
}
// ---- b) CLOSE: an open hand (fleece cuff, muddy, scratched) holding empty sweet wrappers, over moss
function hcBack(g: C2, p: Pal) {
  g.fillStyle = K(p, "#5a5038", "#05080f"); g.fillRect(-PAD, -PAD, W + 2 * PAD, H + 2 * PAD);
  for (let r = 0; r < 6; r++) mossCarpet(g, p, -PAD, W + PAD, 300 + r * 280, 60 + r * 6, 801 + r, 50);
  litter(g, p, -PAD, W + PAD, -PAD, H + PAD, 300, 3, 5, 811);
  for (let k = 0; k < 4; k++) fern(g, -40 + k * 380, 1800, 320, 0, 820 + k, LEAF(p, k));
  mushrooms(g, p, 880, 640, 3, 830); orchid(g, p, 120, 700, 90, 831);
}
function openHand(c: C2, p: Pal, x: number, y: number, s: number, t: number) {
  const f = p.fig, carve = K(p, "rgba(228,212,178,0.6)", "rgba(84,104,142,0.3)"), tr = 0.6 * Math.sin(t * 7.3) + 0.4 * Math.sin(t * 11.1); // a faint tremor
  c.save(); c.translate(x, y + tr); c.rotate(-0.08);
  c.fillStyle = f; c.beginPath(); c.moveTo(-760 * s, 40 * s); c.lineTo(-150 * s, -70 * s); c.lineTo(-120 * s, 70 * s); c.lineTo(-760 * s, 260 * s); c.closePath(); c.fill(); // sleeve (fleece)
  c.strokeStyle = carve; c.lineWidth = 2; for (let k = 0; k < 9; k++) { c.beginPath(); c.moveTo((-210 + k * 7) * s, (-60 + k * 2) * s); c.lineTo((-180 + k * 7) * s, (64 - k * 1) * s); c.stroke(); } // ribbed cuff
  for (let k = 0; k < 6; k++) { c.beginPath(); c.moveTo((-700 + k * 90) * s, (60 + k * 6) * s); c.quadraticCurveTo((-660 + k * 90) * s, 120 * s, (-690 + k * 90) * s, (220 - k * 20) * s); c.stroke(); } // fleece folds
  c.fillStyle = f; c.beginPath(); c.ellipse(-20 * s, 0, 150 * s, 82 * s, -0.05, 0, TAU); c.fill(); // palm
  const fing: [number, number, number][] = [[110, -52, -0.15], [130, -10, 0.0], [120, 30, 0.14], [96, 62, 0.3]];
  for (const [fx, fy, a] of fing) { c.save(); c.translate(fx * s, fy * s); c.rotate(a); c.beginPath(); c.roundRect(-10 * s, -16 * s, 130 * s, 32 * s, 15 * s); c.fill(); c.strokeStyle = carve; c.lineWidth = 2; for (const kx of [40, 82]) { c.beginPath(); c.moveTo(kx * s, -12 * s); c.quadraticCurveTo((kx + 4) * s, 0, kx * s, 12 * s); c.stroke(); } c.beginPath(); c.ellipse(108 * s, 0, 9 * s, 10 * s, 0, -1.2, 1.2); c.stroke(); c.restore(); }
  c.save(); c.translate(-30 * s, -78 * s); c.rotate(-0.7); c.beginPath(); c.roundRect(0, -18 * s, 130 * s, 36 * s, 17 * s); c.fill(); c.restore(); // thumb
  c.strokeStyle = carve; c.lineWidth = 2.2; c.beginPath(); c.moveTo(-110 * s, -30 * s); c.quadraticCurveTo(-20 * s, 10 * s, 90 * s, -40 * s); c.moveTo(-120 * s, 20 * s); c.quadraticCurveTo(-10 * s, 40 * s, 80 * s, 50 * s); c.stroke(); // palm creases
  c.lineWidth = 1.4; for (let k = 0; k < 4; k++) { c.beginPath(); c.moveTo((-80 + k * 40) * s, (-50 + k * 25) * s); c.lineTo((-50 + k * 40) * s, (-30 + k * 25) * s); c.stroke(); } // scratches
  c.fillStyle = carve; for (let k = 0; k < 18; k++) { c.beginPath(); c.arc((hs(k, 3) - 0.5) * 260 * s, (hs(k, 4) - 0.5) * 130 * s, 1.8, 0, TAU); c.fill(); } // mud specks
  c.restore();
}
function sbBack2(g: C2, p: Pal) {
  pcBack(g, p);
  const gg = g.createLinearGradient(0, 1460, 0, H + PAD); gg.addColorStop(0, K(p, "#5e5238", "#070b15")); gg.addColorStop(1, K(p, "#3e3424", "#03050b")); g.fillStyle = gg; g.fillRect(-PAD, 1460, W + 2 * PAD, H + PAD - 1460);
  litter(g, p, -PAD, W + PAD, 1480, H + PAD, 300, 1.6, 3.4, 851); mossCarpet(g, p, -PAD, W + PAD, 1500, 46, 852, 70); mossCarpet(g, p, -PAD, W + PAD, 1720, 60, 853, 50);
  pitcher(g, p, 1000, 1600, 2, 854); mushrooms(g, p, 120, 1640, 2.2, 855); orchid(g, p, 60, 1560, 70, 856);
}
/** medium-close: she sits slumped (sit, weak 0.9), one wrapper crumpled in her loose fist, the empty wrappers on the moss by her boot */
function drawSurviveB(c: C2, p: Pal, t: number, L: LayerFn) {
  const mi = mist(t), gs = gust(t);
  L(0.7); full(c, p, "su:b-back2", (g) => sbBack2(g, p), 0.8);
  fogBand(c, p, 900, 200, 0.5 * mi, t, 3);
  for (let k = 0; k < 5; k++) beardLive(c, p, 140 + k * 200, 380 + 60 * hs(k, 3), 120, t, 210 + k, 0.4 + gs, DF(p, 2));
  L(1);
  const x = 330, y = 1560, h = 1300;
  shadowAt(c, p, x + 200, y, 300);
  const J = jaslinda(c, p, x, y, h, p.fig, { dir: 1, breath: breathPhase(t), gripB: "fist" }, { t, act: "sit", weak: 0.9, seed: 11 });
  const an = handAnchor(J, "B"); wrapper(c, p, an.x + 6, an.y + 10, 2.2, 0.9 + 0.04 * Math.sin(t * 0.7), 1);
  wrapper(c, p, 860, 1590, 2.6, 0.4, 0); wrapper(c, p, 960, 1630, 2.3, -0.8 + 0.06 * gs * Math.sin(t * 2), 2); wrapper(c, p, 780, 1645, 2, 1.3, 1); wrapper(c, p, 180, 1620, 2.2, 2.2, 0);
  for (let k = 0; k < 5; k++) dew(c, p, 80 + k * 230, 1620 + 40 * hs(k, 7), t, k);
  leech(c, p, 1010, 1650, 1.6, t, 7); gnats(c, p, 760, 900, 60, 8, t, 3);
  L(1.6); c.save(); c.filter = "blur(10px)"; const fc = K(p, "#120b08", "#02040a");
  leafSpray(c, 1110, 300, 3.4, 2.5, Math.sin(t * 0.6) * (0.6 + gs), 33, fc); leafSpray(c, -30, 1800, 3.4, -0.4, Math.sin(t * 0.7) * (0.6 + gs), 34, fc);
  c.restore(); c.filter = "none";
}
// ---- d) CLOSE: pitcher cup at her lips
function pcBack(g: C2, p: Pal) {
  g.fillStyle = DF(p, 3); g.fillRect(-PAD, -PAD, W + 2 * PAD, H + 2 * PAD);
  for (let k = 0; k < 4; k++) mossTree(g, p, -60 + k * 380, 1500, 1300, 901 + k * 5, { col: DF(p, 2), mcol: DF(p, 2), lean: (hs(k, 3) - 0.5) * 0.5, dmax: 3 });
  mossCarpet(g, p, -PAD, W + PAD, 1480, 70, 911, 60);
}
function drawSurviveD(c: C2, p: Pal, t: number, L: LayerFn) {
  const mi = mist(t), gs = gust(t);
  L(0.7); full(c, p, "su:d-back", (g) => pcBack(g, p), 0.8);
  fogBand(c, p, 700, 200, 0.5 * mi, t, 3);
  // Nepenthes hanging crisp on the right (tendrils from a vine), one dripping
  c.strokeStyle = LEAF(p, 1); c.lineWidth = 3; c.beginPath(); c.moveTo(1240, 300); c.quadraticCurveTo(900, 420, 820, 360); c.stroke();
  for (let k = 0; k < 3; k++) { const px = 860 + k * 100, py = 560 + k * 60 + 6 * Math.sin(t * 0.8 + k); c.beginPath(); c.moveTo(px - 30, 380 + k * 10); c.quadraticCurveTo(px - 40, py - 120, px, py - 90); c.stroke(); periukKera(c, p, px, py, 150 - k * 20, 0.08 * Math.sin(t * 0.7 + k) * (0.6 + gs), p.fig, { t, seed: k + 3 }); }
  drip(c, p, 1060, 715, 160, t, 1.3, 2);
  L(1);
  jaslinda(c, p, 300, 2290, 1900, p.fig, { dir: 1, breath: breathPhase(t) }, { t, act: "drink", weak: 0.8, seed: 111 });
  for (let k = 0; k < 4; k++) dew(c, p, 120 + k * 260, 1560 + 50 * hs(k, 3), t, k + 20);
  L(1.6); c.save(); c.filter = "blur(10px)"; const fc = K(p, "#120b08", "#02040a");
  leafSpray(c, -30, 300, 3.2, 0.5, Math.sin(t * 0.6) * (0.6 + gs), 35, fc); leafSpray(c, 1110, 1700, 3.2, -2.6, Math.sin(t * 0.7) * (0.6 + gs), 36, fc);
  c.restore(); c.filter = "none";
}
function drawSurvive(c: C2, p: Pal, _u: number, t: number, L: LayerFn) { const s = suSec(t); if (s === 0) drawSurviveA(c, p, t, L); else if (s === 1) drawSurviveB(c, p, t, L); else if (s === 2) drawSurviveC(c, p, t, L); else drawSurviveD(c, p, t, L); }
function surviveLights(_u: number, t: number): Light[] {
  const s = suSec(t), base: Light[] = [{ k: "spot", x: 600, y: 300, r: 1200, i: 0.3, col: GREY }];
  if (s === 0) return [...base, cone([800, -160], [SUA_P.x + 60, 1000], 220, 0.4, NOON, 0.6), { k: "spot", x: SUA_P.x + 60, y: 1050, r: 360, i: 0.3, col: NOON }];
  if (s === 1) return [{ k: "spot", x: 600, y: 1300, r: 650, i: 0.5, col: NOON }, cone([900, -100], [620, 1250], 260, 0.35, NOON, 0.5), { k: "spot", x: 880, y: 1700, r: 260, i: 0.3, col: NOON }];
  if (s === 2) return [...base, cone([900, -160], [STREAM.x - 60, 1150], 240, 0.45, NOON, 0.7), { k: "spot", x: STREAM.x - 80, y: 1150, r: 380, i: 0.35, col: NOON }];
  return [{ k: "spot", x: 620, y: 760, r: 620, i: 0.5, col: NOON }, cone([1000, -100], [900, 600], 200, 0.35, NOON, 0.5), { k: "spot", x: 400, y: 1500, r: 600, i: 0.15, col: GREY }];
}

// =================================================================================================
// 4. VOICES (44.2-52.72): a) night at Pos Musoh: the Tok Batin's stilt house, lamp glow through the bamboo, smoke (no people shown);
//    b) the mossy forest at night in fog: she sits against a root (sit), [nama] she lifts her head (listen), the trees seem to lean;
//    c) [wisel] closer: she turns sharply, a faint ripple of light in the fog; d) [tengok] what she sees: empty fog between the trees.
//    NO figure, NO creature anywhere in this shot except Jaslinda.
// =================================================================================================
const [VOA, VOB] = SHOT_RANGE("voices");
const V_NA = CUE("nama"), V_WI = CUE("wisel"), V_TE = CUE("tengok"), V_FO = CUE("tokBatin") + 1.9;
const voSec = (t: number) => (t < V_FO ? 0 : t < V_WI ? 1 : t < V_TE ? 2 : 3);
const HUT = { x: 560, y: 1180 };
function vaBack(g: C2, p: Pal) {
  const sky = g.createLinearGradient(0, -PAD, 0, 1100); sky.addColorStop(0, K(p, "#6e6a5e", "#03060d")); sky.addColorStop(1, K(p, "#8e887a", "#0b1324")); g.fillStyle = sky; g.fillRect(-PAD, -PAD, W + 2 * PAD, H + 2 * PAD);
  stars(g, p, 70, 420, 921);
  g.fillStyle = DF(p, 4); g.beginPath(); g.moveTo(-PAD, H); for (let x = -PAD; x <= W + PAD; x += 18) g.lineTo(x, 820 - 200 * Math.pow(Math.sin(x / 500 + 0.3), 2) - 20 * hs(Math.floor(x / 18), 3)); g.lineTo(W + PAD, H); g.fill();
  canopyBand(g, 1000, 160, 923, DF(p, 3)); g.fillStyle = DF(p, 3); g.fillRect(-PAD, 990, W + 2 * PAD, H);
  for (const bx of [80, 980]) bamboo(g, p, bx, 1150, 700, 9, 930 + bx, DF(p, 2));
}
function vaHut(g: C2, p: Pal) {
  const { x, y } = HUT, fl = y - 150, wl = x - 260, wr = x + 260, wt = fl - 230, wood = K(p, "#5a4a32", "#060a14"), bam = K(p, "#8a7650", "#0a101e");
  // ground: packed earth, banana plants, tapioca, firewood
  g.fillStyle = K(p, "#5e5038", "#05080f"); g.fillRect(-PAD, y - 10, W + 2 * PAD, H + PAD - y); litter(g, p, -PAD, W + PAD, y, H + PAD, 300, 1.4, 3, 941);
  for (const [bx, s] of [[120, 1], [960, 0.9]] as const) { g.strokeStyle = LEAF(p, 0); g.lineWidth = 18 * s; g.beginPath(); g.moveTo(bx, y + 20); g.lineTo(bx + 10, y - 260 * s); g.stroke(); for (let k = 0; k < 6; k++) { const a = -Math.PI / 2 + (k - 2.5) * 0.5; frond(g, bx + 10, y - 260 * s, 220 * s, a, 0.5, 950 + k + bx, LEAF(p, k), { lf: 0.32, lw: 4 * s, dry: 0.3 }); } }
  for (let k = 0; k < 5; k++) { const sx = 280 + k * 30; g.strokeStyle = K(p, "#4a3e2c", "#060a14"); g.lineWidth = 3; g.beginPath(); g.moveTo(sx, y + 40); g.lineTo(sx + 6, y - 60); g.stroke(); g.fillStyle = LEAF(p, k); for (let j = 0; j < 5; j++) { g.beginPath(); g.ellipse(sx + 6 + Math.cos(j * 1.3) * 18, y - 60 + Math.sin(j * 1.3) * 10, 16, 4, j * 1.3, 0, TAU); g.fill(); } } // tapioca
  // stilts, floor, bamboo walls, door, window flap, attap roof
  g.fillStyle = wood; for (let k = 0; k < 6; k++) g.fillRect(wl + 10 + k * 96, fl, 12, y - fl + 4);
  g.fillStyle = K(p, "#6a5638", "#070b15"); g.fillRect(wl - 30, fl - 14, wr - wl + 60, 18);
  for (let k = 0; k < 4; k++) { g.fillStyle = K(p, "#6e5a3a", "#080c18"); g.beginPath(); g.roundRect(wl + 40 + k * 22, y - 40 - k * 6, 300, 12, 6); g.fill(); } // firewood under the floor
  g.fillStyle = bam; g.fillRect(wl, wt, wr - wl, fl - wt);
  g.strokeStyle = K(p, "rgba(40,30,16,0.65)", "rgba(2,4,9,0.7)"); g.lineWidth = 2; for (let xx = wl + 8; xx < wr; xx += 12) { g.beginPath(); g.moveTo(xx, wt); g.lineTo(xx, fl); g.stroke(); }
  g.strokeStyle = wood; g.lineWidth = 6; for (const yy of [wt + 10, (wt + fl) / 2, fl - 10]) { g.beginPath(); g.moveTo(wl, yy); g.lineTo(wr, yy); g.stroke(); }
  g.fillStyle = K(p, "#2a2016", "#020409"); g.fillRect(x - 40, wt + 40, 90, fl - wt - 40); g.fillRect(x + 120, wt + 60, 80, 60); // door + window
  g.fillStyle = wood; g.save(); g.translate(x + 120, wt + 60); g.rotate(-0.5); g.fillRect(0, -6, 80, 10); g.restore();
  g.strokeStyle = wood; g.lineWidth = 6; g.beginPath(); g.moveTo(x - 30, fl); g.lineTo(x - 90, y); g.moveTo(x + 40, fl); g.lineTo(x - 20, y); g.stroke(); g.lineWidth = 4; for (let k = 1; k < 5; k++) { const f = k / 5; g.beginPath(); g.moveTo(lerp(x - 30, x - 90, f), lerp(fl, y, f)); g.lineTo(lerp(x + 40, x - 20, f), lerp(fl, y, f)); g.stroke(); } // ladder
  const roof = K(p, "#7a6a48", "#080d1a"); g.fillStyle = roof; g.beginPath(); g.moveTo(wl - 90, wt + 30); g.lineTo(x - 60, wt - 220); g.lineTo(x + 60, wt - 220); g.lineTo(wr + 90, wt + 30); g.closePath(); g.fill();
  g.strokeStyle = K(p, "rgba(40,30,16,0.6)", "rgba(2,4,9,0.6)"); g.lineWidth = 1.5; for (let k = 0; k < 70; k++) { const f = k / 70, bx = lerp(wl - 90, wr + 90, f), tx = lerp(x - 60, x + 60, f); g.beginPath(); g.moveTo(tx, wt - 220); g.lineTo(bx + (hs(k, 3) - 0.5) * 10, wt + 30 + 8 * hs(k, 4)); g.stroke(); } // thatch
  for (let r = 1; r < 5; r++) { const f = r / 5; g.beginPath(); g.moveTo(lerp(x - 60, wl - 90, f), lerp(wt - 220, wt + 30, f)); g.lineTo(lerp(x + 60, wr + 90, f), lerp(wt - 220, wt + 30, f)); g.stroke(); }
  g.strokeStyle = wood; g.lineWidth = 3; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(wl + 20 + k * 30, fl + 10); g.lineTo(wl + 20 + k * 30, fl + 60); g.stroke(); g.fillStyle = K(p, "#3a2e20", "#04070d"); g.beginPath(); g.ellipse(wl + 20 + k * 30, fl + 70, 12, 10, 0, 0, TAU); g.fill(); } // gourds hanging
}
function drawVoicesA(c: C2, p: Pal, t: number, L: LayerFn) {
  const mi = mist(t), cr = cricketsOn(t), bz = breeze(t);
  L(0.6); full(c, p, "vo:a-back", (g) => vaBack(g, p), 0.7);
  fogBand(c, p, 980, 140, 0.6 * mi, t, 2);
  L(1); full(c, p, "vo:a-hut", (g) => vaHut(g, p));
  const fl = HUT.y - 150, wt = fl - 230;
  glow(c, p, HUT.x + 5, wt + 140, 160, "255,190,120", 0.35 * flick(t)); glow(c, p, HUT.x + 160, wt + 90, 90, "255,190,120", 0.3 * flick(t + 1));
  c.strokeStyle = K(p, "rgba(230,224,210,0.45)", "rgba(110,130,170,0.32)"); c.lineWidth = 4; for (let k = 0; k < 8; k++) { const q = ((t * 0.12 + k / 8) % 1); c.beginPath(); c.arc(HUT.x + 30 + 30 * Math.sin(q * 5 + t * 0.4) + q * 60, wt - 200 - q * 320, 10 + q * 30, 0, TAU); c.globalAlpha = 1 - q; c.stroke(); c.globalAlpha = 1; } // smoke through the thatch
  for (let k = 0; k < 10; k++) firefly(c, p, 100 + hs(k, 31) * 880 + 14 * Math.sin(t * 0.4 + k), 900 + hs(k, 32) * 300, t, k + 40, cr);
  for (let k = 0; k < 2; k++) { const a = t * 1.4 + k * 3; moth(c, p, HUT.x + 160 + Math.cos(a) * 30, wt + 60 + Math.sin(a * 1.3) * 20, 0.8, t, k); }
  frog(c, p, 860, HUT.y + 120, 0.7, t, 3, cr);
  fogBand(c, p, HUT.y + 60, 80, 0.4 * mi, t, 6);
  L(1.6); c.save(); c.filter = "blur(8px)"; const fc = K(p, "#120b08", "#02040a");
  leafSpray(c, -30, 1720, 3.2, -0.5, Math.sin(t * 0.7) * bz, 41, fc); leafSpray(c, 1110, 1680, 3, -2.6, Math.sin(t * 0.6 + 1) * bz, 42, fc);
  c.restore(); c.filter = "none";
}
// ---- b/c) she sits against the root in fog; [nama] head up; [wisel] turns sharply; the trees seem to lean
const VB_P = { x: 380, y: 1250 }, VO_TREES: [number, number, number, number][] = [[60, 1030, 860, 0.1], [640, 1000, 640, -0.08], [1010, 1040, 900, -0.12]];
const RIP = { x: 640, y: 760 };
function vbGround(g: C2, p: Pal) { mGround(g, p, 1120, 961); mossTree(g, p, 250, 1262, 1000, 971, { col: K(p, "#4a3e2e", "#05080f"), mcol: MOSS(p, 2), lean: 0.04, dmax: 3 }); }
function drawVoicesB(c: C2, p: Pal, t: number, L: LayerFn) {
  const mi = mist(t), cr = cricketsOn(t), gs = gust(t), lean = move(t, V_NA - 0.2, VOB, 0, 0.028), turn = t >= V_WI;
  L(0.6); full(c, p, "vo:b-back", (g) => mBack(g, p, 951, 800, true), 0.7);
  fogBand(c, p, 930, 180, 0.8 * mi, t, 2);
  c.save(); L(0.85); c.translate(540, 1100); c.rotate(-lean); c.translate(-540, -1100); full(c, p, "vo:b-mid", (g) => mMid(g, p, 981, VO_TREES)); c.restore();
  L(0.85); for (let k = 0; k < 6; k++) beardLive(c, p, 90 + k * 180, 380 + 80 * hs(k, 3), 110, t, 180 + k, 0.4 + gs, DF(p, 2));
  // faint ripple of light in the fog at [wisel]
  const ra = win(t, V_WI, V_WI + 1.1, 0.25), rq = clamp((t - V_WI) / 1.1);
  if (ra > 0) { c.strokeStyle = K(p, `rgba(255,252,240,${0.35 * ra * (1 - rq)})`, `rgba(170,195,240,${0.4 * ra * (1 - rq)})`); for (let k = 0; k < 3; k++) { c.lineWidth = 3 - k; c.beginPath(); c.ellipse(RIP.x, RIP.y, 30 + rq * (180 + k * 60), 12 + rq * (60 + k * 20), 0, 0, TAU); c.stroke(); } }
  fogBand(c, p, 1080, 100, 0.6 * mi, t, 5);
  L(1); full(c, p, "vo:b-ground", (g) => vbGround(g, p));
  for (let k = 0; k < 3; k++) beardLive(c, p, 210 + k * 40, 560 + 30 * k, 110, t, 190 + k, 0.3 + gs);
  const act = t < V_NA ? "sit" : "listen";
  shadowAt(c, p, VB_P.x + 60, VB_P.y, 120);
  jaslinda(c, p, VB_P.x, VB_P.y, ADULT, p.fig, { dir: turn ? -1 : 1, breath: breathPhase(t) * 1.3 }, { t, act, weak: 0.8, seed: 11 });
  for (let k = 0; k < 2; k++) { const a = t * 1.1 + k * 3; moth(c, p, 760 + Math.cos(a) * 40, 980 + Math.sin(a * 1.3) * 30, 0.7, t, k); }
  for (let k = 0; k < 6; k++) dew(c, p, 120 + k * 170, 1200 + 40 * hs(k, 7), t, k + 30);
  frog(c, p, 920, 1290, 0.6, t, 6, cr);
  fogBand(c, p, 1280, 70, 0.45 * mi, t, 8);
  L(1.3); full(c, p, "vo:b-near", (g) => nearGround(g, p, 1440, 991));
  L(1.6); c.save(); c.filter = "blur(8px)"; const fc = K(p, "#120b08", "#02040a");
  leafSpray(c, -30, 1720, 3.2, -0.5, Math.sin(t * 0.7) * (0.5 + gs), 43, fc); leafSpray(c, 1110, 1660, 3, -2.6, Math.sin(t * 0.6 + 1) * (0.5 + gs), 44, fc); leafSpray(c, 1120, 140, 2.6, 2.4, Math.sin(t * 0.5) * (0.5 + gs), 45, fc);
  c.restore(); c.filter = "none";
}
// ---- d) [tengok] empty fog: a gap between mossy trunks, nothing there
const GAP = { x: 560, y: 900 };
function fogGapMid(g: C2, p: Pal, seed: number) {
  mossTree(g, p, 150, 1180, 1300, seed, { col: DF(p, 1), mcol: K(p, "#56603a", "#0a1424"), lean: 0.12, dmax: 3 });
  mossTree(g, p, 980, 1200, 1350, seed + 7, { col: DF(p, 1), mcol: K(p, "#56603a", "#0a1424"), lean: -0.14, dmax: 3 });
  for (let k = 0; k < 3; k++) rhodo(g, p, 300 + k * 220, 1190, 110, seed + 20 + k);
  treeFern(g, p, 820, 1190, 340, seed + 30, DF(p, 2));
}
function drawFogGap(c: C2, p: Pal, t: number, L: LayerFn, gk: string, seed: number, ribbonOn: boolean) {
  const mi = mist(t), cr = cricketsOn(t), gs = gust(t);
  L(0.6); full(c, p, gk + ":back", (g) => mBack(g, p, seed, 820, true), 0.65);
  fogBand(c, p, GAP.y, 260, 0.9 * mi, t, 2); fogBand(c, p, GAP.y + 160, 180, 0.7 * mi, t, 4);
  L(0.85); full(c, p, gk + ":mid", (g) => fogGapMid(g, p, seed + 100));
  for (let k = 0; k < 8; k++) beardLive(c, p, (k < 4 ? 140 : 820) + (k % 4) * 60, 420 + 60 * hs(k, seed), 130, t, 200 + k, 0.5 + 1.2 * gs, DF(p, 1));
  fogBand(c, p, 1100, 120, 0.6 * mi, t, 6);
  L(1); full(c, p, gk + ":ground", (g) => mGround(g, p, 1180, seed + 200, { path: true }));
  if (ribbonOn) { c.save(); c.translate(GAP.x - 40, 1250); c.rotate(-0.1); ribbon(c, p, 0, 0, 140, t * 0.5, 9, 0.25 + 0.4 * gs); c.restore(); } // a dropped trail ribbon on the root
  for (let k = 0; k < 6; k++) dew(c, p, 140 + k * 160, 1260 + 50 * hs(k, seed + 1), t, k + 50);
  { const a = t * 0.9; moth(c, p, 300 + Math.cos(a) * 50, 760 + Math.sin(a * 1.3) * 40, 0.7, t, 3); }
  web(c, p, 860, 700, 50, t, 0.7); frog(c, p, 960, 1330, 0.6, t, 7, cr);
  fogBand(c, p, 1320, 80, 0.45 * mi, t, 8);
  L(1.3); full(c, p, gk + ":near", (g) => nearGround(g, p, 1460, seed + 300));
  L(1.6); c.save(); c.filter = "blur(8px)"; const fc = K(p, "#120b08", "#02040a");
  leafSpray(c, -30, 1720, 3.2, -0.5, Math.sin(t * 0.7) * (0.5 + gs), 46, fc); leafSpray(c, 1110, 1680, 3, -2.6, Math.sin(t * 0.6 + 1) * (0.5 + gs), 47, fc); leafSpray(c, 1120, 120, 2.8, 2.4, Math.sin(t * 0.5) * (0.5 + gs), 48, fc);
  c.restore(); c.filter = "none";
}
function drawVoices(c: C2, p: Pal, _u: number, t: number, L: LayerFn) { const s = voSec(t); if (s === 0) drawVoicesA(c, p, t, L); else if (s < 3) drawVoicesB(c, p, t, L); else drawFogGap(c, p, t, L, "vo", 1001, false); }
function voicesLights(_u: number, t: number): Light[] {
  const s = voSec(t);
  if (s === 0) { const f = flick(t), wt = HUT.y - 380; return [{ k: "spot", x: 700, y: 100, r: 1100, i: 0.14, col: MOON }, { k: "spot", x: HUT.x + 5, y: wt + 140, r: 260, i: 0.75 * f, col: WARM }, { k: "spot", x: HUT.x + 160, y: wt + 90, r: 180, i: 0.55 * f, col: WARM }, cone([HUT.x, wt + 200], [HUT.x - 80, HUT.y + 60], 140, 0.35 * f, WARM, 0.4)]; }
  if (s < 3) { const ra = win(t, V_WI, V_WI + 1.1, 0.25); return [{ k: "spot", x: 760, y: 100, r: 1100, i: 0.16, col: MOON }, cone([900, -160], [VB_P.x + 60, 1000], 200, 0.4, MOON, 0.6), { k: "spot", x: VB_P.x + 60, y: 1050, r: 300, i: 0.3, col: MOON }, { k: "spot", x: RIP.x, y: RIP.y, r: 260, i: 0.25 * ra, col: CLOUD }]; }
  return [{ k: "spot", x: GAP.x, y: GAP.y, r: 520, i: 0.32, col: MOON }, cone([760, -160], [GAP.x, 1000], 180, 0.3, MOON, 0.6), { k: "spot", x: 540, y: 1500, r: 700, i: 0.1, col: MOON }];
}

// =================================================================================================
// 5. QUESTION (52.72-57.65): the same foggy forest at night, slow push-in on the gap between the trees, wind in the moss, a single
//    dropped trail ribbon; nobody. [smash] -> end.
// =================================================================================================
const [QUA, QUB] = SHOT_RANGE("question");
const Q_ME = CUE("menyahut");
function drawQuestion(c: C2, p: Pal, _u: number, t: number, L: LayerFn) { drawFogGap(c, p, t, L, "qu", 1101, true); }
function questionLights(_u: number, t: number): Light[] {
  return [{ k: "spot", x: GAP.x, y: GAP.y, r: 480, i: 0.3 + 0.06 * heartPulse(t), col: MOON }, cone([780, -160], [GAP.x - 40, 1240], 170, 0.32, MOON, 0.6), { k: "spot", x: GAP.x - 40, y: 1250, r: 200, i: 0.3 + 0.1 * win(t, Q_ME, QUB, 0.6), col: MOON }, { k: "spot", x: 540, y: 1550, r: 700, i: 0.1, col: MOON }];
}

// ================================================================= assembly
const [ENA, ENB] = SHOT_RANGE("end");
export const SHOTS_B: Shot[] = [
  { name: "search", a: SEA, b: SEB, draw: drawSearch, lights: searchLights, dust: 0.35,
    amb: (_u, t) => [0.3, 0.32, 0.26, 0.24][seSec(t)],
    cam: cuts([{ a: SEA, z0: 1.06, z1: 1.12, cx0: 480, cy0: 940, cx1: 560, cy1: 930 }, { a: S_HE, z0: 1.08, z1: 1.14, cx0: 560, cy0: 900, cx1: 520 }, { a: S_AS, z0: 1.06, z1: 1.1, cx0: 500, cy0: 960, cx1: 600 }, { a: S_DM, z0: 1.12, z1: 1.2, cx0: 600, cy0: 1000, cx1: 620, cy1: 980 }], SEB) },
  { name: "found", a: FOA, b: FOB, draw: drawFound, lights: foundLights, dust: 0.45,
    amb: (_u, t) => (foSec(t) < 2 ? 0.3 : 0.26),
    cam: cuts([{ a: FOA, z0: 1.05, z1: 1.09, cx0: 480, cy0: 960, cx1: 560 }, { a: F_JU, z0: 1.1, z1: 1.14, cx0: 620, cy0: 960, cx1: 660, cy1: 950 }, { a: F_LE, z0: 1.06, z1: 1.1, cx0: 560, cy0: 1000, cy1: 980 }], FOB) },
  { name: "survive", a: SUA, b: SUB, draw: drawSurvive, lights: surviveLights, dust: 0.4,
    amb: (_u, t) => [0.22, 0.26, 0.24, 0.24][suSec(t)],
    cam: cuts([{ a: SUA, z0: 1.08, z1: 1.12, cx0: 540, cy0: 980 }, { a: U_TM, z0: 1.04, z1: 1.1, cx0: 560, cy0: 940 }, { a: U_AH, z0: 1.08, z1: 1.12, cx0: 560, cy0: 1000, cy1: 980 }, { a: U_PE, z0: 1.04, z1: 1.08, cx0: 540, cy0: 960 }], SUB) },
  { name: "voices", a: VOA, b: VOB, draw: drawVoices, lights: voicesLights, dust: 0.25,
    amb: (_u, t) => (voSec(t) === 0 ? 0.12 : 0.1),
    cam: cuts([{ a: VOA, z0: 1.04, z1: 1.1, cx0: 540, cy0: 900 }, { a: V_FO, z0: 1.06, z1: 1.12, cx0: 520, cy0: 980, cx1: 500 }, { a: V_WI, z0: 1.55, z1: 1.6, cx0: VB_P.x + 40, cy0: 950 }, { a: V_TE, z0: 1.08, z1: 1.2, cx0: 640, cy0: 920, cx1: GAP.x, cy1: 900 }], VOB) },
  { name: "question", a: QUA, b: QUB, draw: drawQuestion, lights: questionLights, dust: 0.3,
    amb: () => 0.1,
    cam: (_u, t) => ({ z: move(t, QUA, QUB, 1.04, 1.28) + 0.006 * heartPulse(t), cx: move(t, QUA, QUB, 540, GAP.x - 20), cy: move(t, QUA, QUB, 960, 1000), rot: 0 }) },
  { name: "end", a: ENA, b: ENB, draw: (c) => { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = "#000"; c.fillRect(0, 0, W, H); c.restore(); }, lights: () => [], amb: () => 0, cam: () => ({ z: 1.04, cx: 540, cy: 960, rot: 0 }) },
];
void TARP; void settle; void sizeFor; void headlampOf; void lerp2; void MED;
