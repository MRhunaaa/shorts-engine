// Horror8 "Puteri Gunung Singai" shots B: days, cry, found, rumour, deny, question, end (true story, documentary; calm, smooth, synced).
// Two passes (dark navy / lit woodcut paper) x light map. Static scenery is painted ONCE per pass (and per resolution) into module-level
// offscreen canvases (kept for the two most recent shot groups only, to bound memory); only living details are drawn per frame.
// Deterministic: hash() seeds only. Times only via CUE / SHOT_RANGE / walkPhase / breathPhase / heartPulse / cricketsOn / mist.
// People + props come from ./cast (RIG v4; sizes via sizeFor). The rumour girl exists ONLY in the rumour shot, as ink smoke (hearsay).
import { C2, Pal } from "../horror1/paint";
import {
  Shot, Light, RGB, SHOT_RANGE, CUE, W, H, MOON, TORCH, WARM, DUSK, DAWN, BEACON, HEADLAMP, PHONE, HOSPITAL, RUMOUR, JUNGLE,
  move, settle, walkPhase, breathPhase, heartPulse, cricketsOn, breeze, flick, mist,
} from "./types";
import { lit, fogBand, hash, clamp, lerp, cuts } from "./kit";
import { stanley, penyelamat, penduduk, keluarga, puteriKatanya, bunga, phoneHands, sizeFor, walkDistance, headlampOf, clingHolds, SidePose, Joints } from "./cast";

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

// =================================================================================================
// 1. DAYS (21.59-24.94): three fast internal cuts on [day1] [day3] [day6] (engine stamps HARI 1/3/6).
//    a) night: a search line with torches walking through dense rainforest (walkPhase), beams crossing between buttress trunks.
//    b) day 3: rescuers in rain on limestone boulders (rope, helmets), runnels and splashes.
//    c) day 6 dusk: tired searchers at the SAR tent, the map board with crossed-out sectors, lantern, slow beacon on the truck.
// =================================================================================================
const [DYA, DYB] = SHOT_RANGE("days");
const D3 = CUE("day3"), D6 = CUE("day6");
const dSec = (t: number) => (t < D3 ? 0 : t < D6 ? 1 : 2);
// ---- a) night search line
const DA_H = persp(740, 1265, ADULT);
const DA_P = [
  { id: "a0", x: -60, y: 1140, seed: 11, kind: 0 }, { id: "a1", x: 180, y: 1185, seed: 12, kind: 1 },
  { id: "a2", x: 430, y: 1225, seed: 13, kind: 0 }, { id: "a3", x: 690, y: 1265, seed: 14, kind: 1 },
];
const DA_PH0 = walkPhase(DYA) ?? 0;
const daPos = (S: typeof DA_P[number], t: number) => { const ph = (walkPhase(t) ?? DA_PH0) - DA_PH0, h = DA_H(S.y), ph2 = ph * (0.96 + 0.08 * hs(S.seed, 1)) + S.seed; return { x: S.x + walkDistance(ph * (0.96 + 0.08 * hs(S.seed, 1)), h), ph: ph2, h }; };
const daAim = (S: typeof DA_P[number], x: number, h: number, t: number): P2 => [x + 1.1 * h + 70 * Math.sin(t * 0.8 + S.seed), S.y - 0.15 * h + 40 * Math.sin(t * 0.55 + S.seed * 2)];
function daFar(g: C2, p: Pal) {
  g.fillStyle = K(p, "#8c8878", "#050811"); g.fillRect(-PAD, -PAD, W + 2 * PAD, H + 2 * PAD);
  trunkRow(g, p, 900, 16, 22, 3, DF(p, 4)); canopyBand(g, 260, 200, 5, DF(p, 4));
  trunkRow(g, p, 960, 12, 34, 7, DF(p, 3)); hangers(g, p, -PAD, W + PAD, -PAD, 40, 520, 9, DF(p, 3));
  for (let k = 0; k < 6; k++) treeFern(g, p, -40 + k * 220 + 60 * hs(k, 3), 980, 260 + 80 * hs(k, 4), 20 + k, DF(p, 3));
}
function daMid(g: C2, p: Pal) {
  trunk(g, p, 120, 1080, 70, 31, { butt: 4, fig: true, col: DF(p, 2), epi: true }); trunk(g, p, 560, 1050, 54, 32, { butt: 3, col: DF(p, 2), moss: 0.8 });
  trunk(g, p, 860, 1100, 90, 33, { butt: 5, col: DF(p, 2), epi: true }); trunk(g, p, 360, 1020, 34, 34, { butt: 2, col: DF(p, 2) });
  liana(g, p, [120, 200], [560, 320], 260, 4, 35, DF(p, 2)); liana(g, p, [560, 120], [860, 260], 180, 3, 36, DF(p, 2)); liana(g, p, [860, 380], [1180, 300], 120, 5, 37, DF(p, 2));
  for (let k = 0; k < 5; k++) rattan(g, p, 220 + k * 190, 1060, 200 + 60 * hs(k, 5), -2.2 + 0.3 * k, 40 + k, DF(p, 2));
  for (let k = 0; k < 4; k++) pandan(g, p, 30 + k * 300 + 40 * hs(k, 7), 1090, 140, 50 + k, DF(p, 2));
}
function daGround(g: C2, p: Pal) {
  const gg = g.createLinearGradient(0, 1040, 0, H + PAD); gg.addColorStop(0, K(p, "#6e5e42", "#090d18")); gg.addColorStop(1, K(p, "#4a3e2a", "#04060c")); g.fillStyle = gg; g.fillRect(-PAD, 1060, W + 2 * PAD, H + PAD - 1060);
  broadLeaves(g, p, -PAD, W + PAD, 1070, 1500, 700, 0.6, 1.8, 3); litter(g, p, -PAD, W + PAD, 1080, 1700, 500, 0.6, 2.4, 5);
  // a trodden path along the line + exposed roots crossing it
  g.strokeStyle = K(p, "rgba(150,124,90,0.5)", "rgba(20,28,46,0.6)"); g.lineWidth = 70; g.beginPath(); g.moveTo(-PAD, 1150); g.quadraticCurveTo(500, 1230, W + PAD, 1300); g.stroke();
  rootSteps(g, p, [[60, 1158], [300, 1190], [520, 1220], [760, 1255], [980, 1290]], 140, 7);
  log(g, p, 640, 1105, 300, 22, 9); for (let k = 0; k < 6; k++) fern(g, -40 + k * 220 + 50 * hs(k, 3), 1110 + 40 * hs(k, 4), 90 + 40 * hs(k, 5), 0, 60 + k, LEAF(p, k));
  ginger(g, p, 990, 1150, 150, 3); ginger(g, p, 300, 1100, 110, 4); pitcher(g, p, 930, 1180, 1.2, 5); rock(g, p, 860, 1230, 26, 6); mushrooms(g, p, 150, 1130, 1.1, 7);
  for (let k = 0; k < 40; k++) tuft(g, hs(k, 31) * (W + 2 * PAD) - PAD, 1110 + hs(k, 32) * 420, 14 + 20 * hs(k, 33), 5, 0.05, LEAF(p, k), k + 40, 1.3);
}
function drawDaysA(c: C2, p: Pal, t: number, L: LayerFn) {
  const cr = cricketsOn(t), mi = mist(t), bz = breeze(t);
  L(0.6); full(c, p, "dy:a-far", (g) => daFar(g, p), 0.7);
  for (let k = 0; k < 14; k++) firefly(c, p, hs(k, 3) * 1080 + 10 * Math.sin(t * 0.4 + k), 600 + hs(k, 4) * 400, t, k + 3, 0.4 + 0.6 * cr);
  fogBand(c, p, 900, 120, 0.55 * mi, t, 2);
  L(0.85); full(c, p, "dy:a-mid", (g) => daMid(g, p));
  cicada(c, p, 140, 760, 1.2, t, cr); web(c, p, 470, 830, 40, t, 0.6); squirrel(c, p, 868, 640, 1.1, t, 2);
  fogBand(c, p, 1070, 70, 0.4 * mi, t, 5);
  L(1); full(c, p, "dy:a-ground", (g) => daGround(g, p));
  for (let k = 0; k < 3; k++) { twig(c, p, [70 + k * 380, 900 + k * 30], [150 + k * 380, 880 + k * 30], 3); ribbon(c, p, 120 + k * 380, 886 + k * 30, 70, t, k, 0.6 + 0.4 * bz); }
  leech(c, p, 210, 1100, 1, t, 1); frog(c, p, 900, 1295, 0.7, t, 3, cr);
  const ppl = [...DA_P].sort((a, b) => a.y - b.y);
  for (const S of ppl) {
    const { x, ph, h } = daPos(S, t), aim = daAim(S, x, h, t); shadowAt(c, p, x, S.y, h * 0.12);
    const pose = torchPose(x, S.y, h, 1, aim, { walk: ph, head: 0.12, armB: [0.25, -0.6], idle: { t, seed: S.seed, amount: 0.3 } });
    const J = S.kind === 0 ? penyelamat(c, p, x, S.y, h, p.fig, pose, { t, seed: S.seed, act: "torch" }) : penduduk(c, p, x, S.y, h, p.fig, pose, { t, seed: S.seed, act: "stand" });
    jset("dy-" + S.id, t, J);
    const o = lensOf(J, [x + 0.3 * h, S.y - 0.62 * h]); for (let k = 0; k < 2; k++) { const an = t * (1.3 + 0.3 * k) + k * 3 + S.seed; moth(c, p, o[0] + 26 + Math.cos(an) * 18, o[1] - 6 + Math.sin(an * 1.3) * 10, 0.55, t, k + S.seed); }
  }
  fogBand(c, p, 1300, 60, 0.25 * mi, t, 7);
  L(1.3); full(c, p, "dy:a-near", (g) => nearGround(g, p, 1380, 701));
  for (let k = 0; k < 6; k++) firefly(c, p, 80 + hs(k, 51) * 900 + 20 * Math.sin(t * 0.4 + k), 1420 + hs(k, 52) * 260, t, k + 80, cr);
  rain(c, p, t, 60, -PAD, W + PAD, -PAD, H + PAD, 0.18, 30, 0.1);
  L(1.6); c.save(); c.filter = "blur(7px)"; const fc = K(p, "#120b08", "#02040a");
  leafSpray(c, -30, 1720, 3, -0.5, Math.sin(t * 0.7) * bz, 1, fc); leafSpray(c, 1110, 1680, 3, -2.6, Math.sin(t * 0.6 + 1) * bz, 2, fc); leafSpray(c, 1120, 140, 2.6, 2.4, Math.sin(t * 0.5) * bz, 3, fc);
  c.restore(); c.filter = "none";
}
function daysALights(t: number): Light[] {
  const ls: Light[] = [{ k: "spot", x: 700, y: 200, r: 900, i: 0.1, col: MOON }, { k: "spot", x: 540, y: 1500, r: 800, i: 0.12, col: MOON }];
  for (const S of DA_P) {
    const { x, h } = daPos(S, t), aim = daAim(S, x, h, t), J = jget("dy-" + S.id, t), f = flick(t + S.seed);
    const o = lensOf(J, [x + 0.3 * h, S.y - 0.62 * h]); ls.push(cone(o, aim, 70 + 0.06 * h, 0.85 * f, TORCH, 0.8));
    ls.push({ k: "spot", x: o[0] + 10, y: o[1] + 30, r: 0.4 * h, i: 0.3 * f, col: TORCH });
    if (S.kind === 0) { const lp = lampOf(J, [x + 0.05 * h, S.y - 0.93 * h], 1, h); ls.push(cone(lp, [lp[0] + 0.7 * h, lp[1] + 0.35 * h], 40, 0.4, HEADLAMP, 0.5)); }
  }
  return ls;
}
// ---- b) day 3: rain on limestone
const DB_R1 = { x: 170, y: 1170, h: Math.round(ADULT * 0.8), seed: 21 }, DB_R2 = { x: 760, y: 1250, h: ADULT, seed: 22 };
function dbBack(g: C2, p: Pal) {
  const gr = g.createLinearGradient(0, -PAD, 0, 1100); gr.addColorStop(0, K(p, "#a8a69c", "#0c1220")); gr.addColorStop(1, K(p, "#8e8a7c", "#0a0f1c")); g.fillStyle = gr; g.fillRect(-PAD, -PAD, W + 2 * PAD, H + 2 * PAD);
  trunkRow(g, p, 950, 14, 26, 41, DF(p, 4)); canopyBand(g, 220, 160, 43, DF(p, 4));
  limestone(g, p, 860, 980, 560, 640, 44, { tone: 2, moss: 0.4 }); // tall karst wall behind (misty)
  trunkRow(g, p, 1000, 9, 40, 45, DF(p, 3));
  for (let k = 0; k < 5; k++) treeFern(g, p, 40 + k * 260, 1010, 300, 46 + k, DF(p, 3));
}
function dbMid(g: C2, p: Pal) {
  limestone(g, p, 210, 1110, 520, 300, 51, { moss: 0.7 }); limestone(g, p, 640, 1180, 360, 200, 52, { tone: 1 }); limestone(g, p, 1000, 1260, 420, 330, 53, { moss: 0.8, tone: 2 });
  for (let k = 0; k < 4; k++) pitcher(g, p, 80 + k * 110, 830 + 15 * hs(k, 3), 1.4, 54 + k);
  for (let k = 0; k < 5; k++) fern(g, 420 + k * 120, 1140 + 20 * hs(k, 5), 80 + 30 * hs(k, 6), 0, 70 + k, LEAF(p, k));
  trunk(g, p, 470, 1120, 60, 55, { butt: 3, col: DF(p, 1), moss: 0.9, epi: true });
  liana(g, p, [470, 300], [1100, 520], 200, 4, 56); liana(g, p, [-PAD, 420], [470, 360], 160, 3, 57);
  // fixed rope over the boulder with an anchor sling round the trunk
  g.strokeStyle = K(p, "#c8a44a", "#2a2a3a"); g.lineWidth = 4; g.beginPath(); g.moveTo(470, 880); g.quadraticCurveTo(620, 1000, 760, 1130); g.stroke();
  g.strokeStyle = K(p, "#a0402e", "#1a1020"); g.lineWidth = 6; g.beginPath(); g.ellipse(470, 880, 34, 10, 0, 0, TAU); g.stroke();
}
function dbGround(g: C2, p: Pal) {
  const gg = g.createLinearGradient(0, 1200, 0, H + PAD); gg.addColorStop(0, K(p, "#6a5e48", "#080c16")); gg.addColorStop(1, K(p, "#4a4030", "#04060c")); g.fillStyle = gg;
  g.beginPath(); g.moveTo(-PAD, 1250); g.quadraticCurveTo(400, 1220, 700, 1250); g.quadraticCurveTo(900, 1265, W + PAD, 1290); g.lineTo(W + PAD, H + PAD); g.lineTo(-PAD, H + PAD); g.closePath(); g.fill();
  // rain puddle
  g.fillStyle = K(p, "#c4beac", "#18223a"); g.beginPath(); g.ellipse(420, 1330, 220, 30, 0, 0, TAU); g.fill(); g.strokeStyle = ink(p); g.lineWidth = 1.5; g.stroke();
  broadLeaves(g, p, -PAD, W + PAD, 1260, 1800, 380, 1, 2.4, 61); litter(g, p, -PAD, W + PAD, 1270, 1900, 300, 1, 2.6, 62);
  for (let k = 0; k < 6; k++) rock(g, p, 60 + k * 190 + 30 * hs(k, 3), 1300 + 60 * hs(k, 4), 14 + 12 * hs(k, 5), k + 63);
  for (let k = 0; k < 30; k++) tuft(g, hs(k, 71) * (W + 2 * PAD) - PAD, 1270 + hs(k, 72) * 380, 16 + 20 * hs(k, 73), 5, 0.06, LEAF(p, k), k + 90, 1.4);
  ginger(g, p, 90, 1290, 160, 64);
}
function drawDaysB(c: C2, p: Pal, t: number, L: LayerFn) {
  const mi = mist(t), bz = breeze(t);
  L(0.6); full(c, p, "dy:b-back", (g) => dbBack(g, p), 0.7);
  for (let k = 0; k < 3; k++) bird(c, p, 200 + k * 60 + (t - D3) * 40, 340 + k * 20, 9, t * 6 + k, K(p, "#6a6658", "#0e1626"));
  fogBand(c, p, 880, 160, 0.6 * mi, t, 3);
  L(0.85); full(c, p, "dy:b-mid", (g) => dbMid(g, p));
  // runnels sliding down the boulder faces (moving sheen) + drips under the overhang
  for (let k = 0; k < 7; k++) { const x = 40 + k * 64, q = ((t * 0.7 + k * 0.37) % 1); c.strokeStyle = K(p, `rgba(255,252,240,${0.5 * (1 - q)})`, `rgba(150,170,210,${0.4 * (1 - q)})`); c.lineWidth = 2; c.beginPath(); c.moveTo(x, 880 + q * 200); c.lineTo(x + 2, 920 + q * 200); c.stroke(); }
  for (let k = 0; k < 6; k++) drip(c, p, 820 + k * 50, 936 + 10 * hs(k, 3), 280, t, 0.9 + 0.4 * hs(k, 4), k);
  L(1); full(c, p, "dy:b-ground", (g) => dbGround(g, p));
  for (let k = 0; k < 4; k++) rings(c, p, 300 + k * 70, 1325 + 6 * hs(k, 2), t, 0.6 + 0.3 * hs(k, 3), k);
  splashes(c, p, t, 26, 0, W, 1270, 400, 3);
  // R1 on top of the boulder with a radio, R2 hauling on the fixed rope, looking up
  { const S = DB_R1; shadowAt(c, p, S.x, S.y, S.h * 0.1); const J = penyelamat(c, p, S.x, S.y, S.h, p.fig, { dir: 1, head: 0.1, idle: { t, seed: S.seed, amount: 0.4 } }, { t, seed: S.seed, act: "radio" }); jset("db-r1", t, J); }
  { const S = DB_R2, a: P2 = [S.x - 0.25 * S.h, S.y - 0.95 * S.h], b: P2 = [S.x - 0.12 * S.h, S.y - 0.72 * S.h]; shadowAt(c, p, S.x, S.y, S.h * 0.12);
    const J = penyelamat(c, p, S.x, S.y, S.h, p.fig, { dir: -1, head: -0.3, lean: 0.15, reachF: a, reachB: b, gripF: "rope", gripB: "rope", idle: { t, seed: S.seed, amount: 0.4 } }, { t, seed: S.seed, act: "rope" }); jset("db-r2", t, J); }
  L(1.3); full(c, p, "dy:b-near", (g) => nearGround(g, p, 1420, 711, { wet: true }));
  for (let k = 0; k < 3; k++) rings(c, p, 640 + k * 50, 1720 + 6 * hs(k, 5), t, 0.5 + 0.3 * hs(k, 6), k + 4, 1.6);
  rain(c, p, t, 260, -PAD, W + PAD, -PAD, H + PAD, 0.42, 54, 0.2);
  L(1.6); c.save(); c.filter = "blur(8px)"; const fc = K(p, "#120b08", "#02040a");
  leafSpray(c, -20, 1760, 3.2, -0.4, Math.sin(t * 0.9) * bz, 5, fc); leafSpray(c, 1100, 1800, 3, -2.7, Math.sin(t * 0.8) * bz, 6, fc);
  c.restore(); c.filter = "none";
  rain(c, p, t + 0.3, 30, -PAD, W + PAD, -PAD, H + PAD, 0.25, 140, 0.2);
}
function daysBLights(t: number): Light[] {
  const J1 = jget("db-r1", t), J2 = jget("db-r2", t);
  const l1 = lampOf(J1, [DB_R1.x + 30, DB_R1.y - 0.93 * DB_R1.h], 1, DB_R1.h), l2 = lampOf(J2, [DB_R2.x - 40, DB_R2.y - 0.93 * DB_R2.h], -1, DB_R2.h);
  return [
    { k: "spot", x: 540, y: 300, r: 1300, i: 0.5, col: NOONGREY }, { k: "spot", x: 300, y: 1000, r: 600, i: 0.25, col: NOONGREY }, { k: "spot", x: 540, y: 1650, r: 800, i: 0.22, col: NOONGREY },
    cone(l1, [l1[0] + 260, l1[1] + 160], 50, 0.35, HEADLAMP, 0.45), cone(l2, [l2[0] - 220, l2[1] - 260], 50, 0.35, HEADLAMP, 0.45),
  ];
}
const NOONGREY: RGB = [215, 220, 225];
// ---- c) day 6 dusk at the SAR tent
const DC_H = persp(760, 1300, ADULT);
const DC_SIT = { x: 290, y: 1300, seed: 31 }, DC_MAP = { x: 560, y: 1250, seed: 32 }, DC_RAD = { x: 140, y: 1200, seed: 33 };
const BOARD = { x: 640, y: 690, w: 300, h: 250 };
function dcBack(g: C2, p: Pal) {
  const gr = g.createLinearGradient(0, -PAD, 0, 1000); gr.addColorStop(0, K(p, "#8a8070", "#0a0e1c")); gr.addColorStop(0.7, K(p, "#c8b090", "#2a2238")); gr.addColorStop(1, K(p, "#b09878", "#141626")); g.fillStyle = gr; g.fillRect(-PAD, -PAD, W + 2 * PAD, H + 2 * PAD);
  for (let k = 0; k < 6; k++) { g.strokeStyle = K(p, "rgba(255,236,200,0.35)", "rgba(80,60,90,0.4)"); g.lineWidth = 4 + 6 * hs(k, 3); const yy = 180 + k * 60; g.beginPath(); g.moveTo(-PAD + hs(k, 4) * 300, yy); g.quadraticCurveTo(500, yy - 10, 700 + hs(k, 5) * 400, yy + 6); g.stroke(); }
  // the mountain shoulder in silhouette + forest edge
  g.fillStyle = DF(p, 3); g.beginPath(); g.moveTo(-PAD, 760); g.quadraticCurveTo(200, 420, 520, 520); g.quadraticCurveTo(800, 600, W + PAD, 700); g.lineTo(W + PAD, 1000); g.lineTo(-PAD, 1000); g.closePath(); g.fill();
  canopyBand(g, 860, 200, 81, DF(p, 2)); trunkRow(g, p, 1000, 10, 30, 82, DF(p, 2), 640);
}
function dcCamp(g: C2, p: Pal) {
  // ground (gravel + grass) and the Bomba truck at the right, side on, half hidden
  const gg = g.createLinearGradient(0, 960, 0, H + PAD); gg.addColorStop(0, K(p, "#8a7a5e", "#0a0e1a")); gg.addColorStop(1, K(p, "#5a4c38", "#04060c")); g.fillStyle = gg; g.fillRect(-PAD, 980, W + 2 * PAD, H + PAD - 980);
  for (let i = 0; i < 900; i++) { const x = hs(i, 3) * (W + 2 * PAD) - PAD, y = 990 + hs(i, 4) * 900; g.fillStyle = K(p, hs(i, 5) > 0.5 ? "#b8aa8c" : "#5a4e3a", "#0e1424"); g.fillRect(x, y, 2 + 2 * hs(i, 6), 1.5 + hs(i, 7)); }
  { const tx = 900, ty = 1060; g.fillStyle = K(p, "#8a3a2c", "#140c18"); g.fillRect(tx, ty - 260, 420, 220); g.fillStyle = K(p, "#2a2420", "#04070d"); g.fillRect(tx - 10, ty - 50, 440, 22);
    for (const wx of [tx + 80, tx + 330]) { g.beginPath(); g.arc(wx, ty - 20, 40, 0, TAU); g.fill(); g.fillStyle = K(p, "#8a8478", "#1a2236"); g.beginPath(); g.arc(wx, ty - 20, 16, 0, TAU); g.fill(); g.fillStyle = K(p, "#2a2420", "#04070d"); }
    g.fillStyle = K(p, "#e8e0c8", "#26304a"); g.fillRect(tx, ty - 150, 420, 12); g.fillStyle = K(p, "#d8c838", "#2a2a24"); for (let k = 0; k < 8; k++) g.fillRect(tx + k * 52, ty - 150, 26, 12); // reflective stripe
    g.fillStyle = K(p, "#3a3430", "#060a14"); g.fillRect(tx + 30, ty - 280, 120, 20); // light bar base
    g.strokeStyle = ink(p); g.lineWidth = 3; g.strokeRect(tx + 20, ty - 240, 120, 140); g.strokeRect(tx + 160, ty - 240, 120, 140);
    g.fillStyle = K(p, "#c8c0b0", "#202a44"); g.font = "700 26px sans-serif"; g.fillText("BOMBA", tx + 175, ty - 175); }
  // tent canopy (gazebo with valance), poles, guy lines
  const L0 = 60, R0 = 900, T0 = 730;
  g.strokeStyle = K(p, "#3a3630", "#05080f"); g.lineWidth = 7; for (const x of [L0 + 10, R0 - 10, 360, 620]) { g.beginPath(); g.moveTo(x, T0 + 40); g.lineTo(x, x < 300 || x > 800 ? 1260 : 1180); g.stroke(); }
  g.fillStyle = K(p, "#4a6a8a", "#0c1830"); g.beginPath(); g.moveTo(L0 - 30, T0 + 40); g.lineTo((L0 + R0) / 2, T0 - 90); g.lineTo(R0 + 30, T0 + 40); g.closePath(); g.fill();
  g.strokeStyle = ink(p); g.lineWidth = 3; g.stroke();
  g.fillStyle = K(p, "#3a5a7a", "#0a1428"); for (let k = 0; k < 14; k++) { const x = L0 - 30 + k * (R0 - L0 + 60) / 14; g.beginPath(); g.moveTo(x, T0 + 40); g.lineTo(x + (R0 - L0 + 60) / 14, T0 + 40); g.lineTo(x + (R0 - L0 + 60) / 28, T0 + 72); g.closePath(); g.fill(); }
  if (lit(p)) { g.strokeStyle = "rgba(240,236,220,0.4)"; g.lineWidth = 1.5; for (let k = 1; k < 8; k++) { g.beginPath(); g.moveTo((L0 + R0) / 2, T0 - 90); g.lineTo(L0 - 30 + k * (R0 - L0 + 60) / 8, T0 + 40); g.stroke(); } }
  g.fillStyle = K(p, "#e8e0c8", "#26304a"); g.font = "800 30px sans-serif"; g.textAlign = "center"; g.fillText("PUSAT KAWALAN", 312, T0 + 30); g.textAlign = "left";
  g.strokeStyle = K(p, "rgba(40,30,20,0.6)", "rgba(80,90,120,0.4)"); g.lineWidth = 1; g.beginPath(); g.moveTo(L0 - 30, T0 + 40); g.lineTo(-PAD, 1150); g.moveTo(R0 + 30, T0 + 40); g.lineTo(R0 + 140, 1100); g.stroke();
  // folding table with radios, helmets, bottles, rope coil, first-aid box
  const ty0 = 1040; g.fillStyle = K(p, "#d8d0bc", "#1c2640"); g.fillRect(380, ty0, 380, 16); g.strokeStyle = ink(p); g.lineWidth = 3; g.strokeRect(380, ty0, 380, 16);
  g.strokeStyle = K(p, "#3a3630", "#05080f"); g.lineWidth = 4; g.beginPath(); g.moveTo(400, ty0 + 16); g.lineTo(440, 1180); g.moveTo(440, ty0 + 16); g.lineTo(400, 1180); g.moveTo(740, ty0 + 16); g.lineTo(700, 1180); g.moveTo(700, ty0 + 16); g.lineTo(740, 1180); g.stroke();
  for (let k = 0; k < 2; k++) { const x = 420 + k * 50; g.fillStyle = K(p, "#2a2622", "#04070d"); g.fillRect(x, ty0 - 46, 22, 46); g.fillRect(x + 6, ty0 - 70, 4, 26); }
  for (let k = 0; k < 3; k++) { const x = 640 + k * 24; g.fillStyle = K(p, "rgba(220,230,235,0.8)", "#22304c"); g.fillRect(x, ty0 - 44, 16, 44); g.fillStyle = K(p, "#4a6a8a", "#0c1830"); g.fillRect(x + 3, ty0 - 52, 10, 8); }
  g.fillStyle = K(p, "#d8d0bc", "#1c2640"); g.beginPath(); g.ellipse(540, ty0 - 2, 42, 14, 0, 0, TAU); g.fill(); g.beginPath(); g.ellipse(540, ty0 - 16, 38, 28, 0, Math.PI, 0); g.fill(); g.strokeStyle = ink(p); g.lineWidth = 2; g.stroke();
  g.strokeStyle = K(p, "#c8a44a", "#2a2a3a"); g.lineWidth = 5; for (let k = 0; k < 4; k++) { g.beginPath(); g.ellipse(170, 1268 - k * 7, 60 - k * 3, 16, 0, 0, TAU); g.stroke(); }
  g.fillStyle = K(p, "#e8e0c8", "#26304a"); g.fillRect(800, 1180, 80, 54); g.fillStyle = K(p, "#8a3a2c", "#140c18"); g.fillRect(832, 1192, 16, 30); g.fillRect(825, 1199, 30, 16);
  // stretcher leaning on a pole
  g.save(); g.translate(880, 1240); g.rotate(-1.35); g.fillStyle = K(p, "#c86a3c", "#1c1424"); g.fillRect(0, -26, 420, 52); g.strokeStyle = ink(p); g.lineWidth = 4; g.strokeRect(0, -26, 420, 52); for (let k = 1; k < 6; k++) { g.beginPath(); g.moveTo(k * 70, -26); g.lineTo(k * 70, 26); g.stroke(); } g.restore();
  // map board on an easel (contours, grid, crossed-out sectors in red ink)
  const B = BOARD; g.strokeStyle = K(p, "#3a3630", "#05080f"); g.lineWidth = 6; g.beginPath(); g.moveTo(B.x + 30, B.y + B.h); g.lineTo(B.x + 10, 1180); g.moveTo(B.x + B.w - 30, B.y + B.h); g.lineTo(B.x + B.w - 10, 1180); g.moveTo(B.x + B.w / 2, B.y + B.h); g.lineTo(B.x + B.w / 2 + 40, 1170); g.stroke();
  g.fillStyle = K(p, "#ece4ce", "#1e2a46"); g.fillRect(B.x, B.y, B.w, B.h); g.strokeStyle = ink(p); g.lineWidth = 4; g.strokeRect(B.x, B.y, B.w, B.h);
  g.save(); g.beginPath(); g.rect(B.x + 6, B.y + 6, B.w - 12, B.h - 12); g.clip();
  g.strokeStyle = K(p, "rgba(120,90,50,0.7)", "rgba(90,110,150,0.6)"); g.lineWidth = 1.4;
  for (let k = 1; k < 9; k++) { g.beginPath(); for (let a = 0; a <= 40; a++) { const an = (a / 40) * TAU, r = k * 15 * (1 + 0.18 * Math.sin(an * 3 + k)), x = B.x + 130 + Math.cos(an) * r * 1.3, y = B.y + 120 + Math.sin(an) * r; a ? g.lineTo(x, y) : g.moveTo(x, y); } g.closePath(); g.stroke(); }
  g.strokeStyle = K(p, "rgba(40,60,90,0.7)", "rgba(90,110,150,0.6)"); g.lineWidth = 2; g.beginPath(); g.moveTo(B.x, B.y + 200); g.quadraticCurveTo(B.x + 140, B.y + 170, B.x + B.w, B.y + 230); g.stroke(); // stream
  g.strokeStyle = ink(p); g.lineWidth = 1; for (let k = 1; k < 5; k++) { g.beginPath(); g.moveTo(B.x + k * B.w / 5, B.y); g.lineTo(B.x + k * B.w / 5, B.y + B.h); g.stroke(); } for (let k = 1; k < 4; k++) { g.beginPath(); g.moveTo(B.x, B.y + k * B.h / 4); g.lineTo(B.x + B.w, B.y + k * B.h / 4); g.stroke(); }
  g.strokeStyle = K(p, "rgba(170,30,25,0.85)", "rgba(120,40,50,0.7)"); g.lineWidth = 4;
  for (const [i, j] of [[0, 0], [1, 0], [0, 1], [2, 1], [3, 0], [4, 2], [1, 2], [3, 3], [0, 3]] as P2[]) { const x = B.x + i * B.w / 5, y = B.y + j * B.h / 4; g.beginPath(); g.moveTo(x + 10, y + 10); g.lineTo(x + B.w / 5 - 10, y + B.h / 4 - 10); g.moveTo(x + B.w / 5 - 10, y + 10); g.lineTo(x + 10, y + B.h / 4 - 10); g.stroke(); }
  g.restore();
  g.fillStyle = ink(p); g.font = "700 16px sans-serif"; for (let k = 0; k < 5; k++) g.fillText("ABCDE"[k], B.x + k * B.w / 5 + 24, B.y - 6);
  for (const [px, py] of [[B.x + 70, B.y + 90], [B.x + 210, B.y + 150], [B.x + 160, B.y + 60]] as P2[]) { g.fillStyle = K(p, "#2a4a8a", "#20304c"); g.beginPath(); g.arc(px, py, 5, 0, TAU); g.fill(); }
  // red-and-white tape on the poles
  for (let k = 0; k < 8; k++) { g.fillStyle = k % 2 ? K(p, "#f0ead8", "#26304a") : K(p, "#b84030", "#1a1020"); g.fillRect(60 + k * 20, 1150, 20, 8); }
  litter(g, p, -PAD, W + PAD, 1200, 1900, 300, 1, 2.6, 85);
  // gear on the ground: backpacks, rubber boots, a jerry can, a second helmet, a coiled hose of rope
  for (let k = 0; k < 3; k++) { const x = 420 + k * 110, y = 1330 + 20 * hs(k, 3); g.fillStyle = K(p, ["#5a6a4a", "#7a4a34", "#3a4a6a"][k], "#0a101e"); g.beginPath(); g.ellipse(x, y - 40, 42, 52, 0.1 * k, 0, TAU); g.fill(); g.fillRect(x - 40, y - 40, 80, 40); g.strokeStyle = ink(p); g.lineWidth = 2; g.stroke(); g.strokeStyle = K(p, "#2a2420", "#04070d"); g.lineWidth = 4; g.beginPath(); g.arc(x, y - 92, 14, Math.PI, TAU); g.stroke(); }
  for (let k = 0; k < 4; k++) { const x = 790 + k * 34; g.fillStyle = K(p, "#2a2420", "#04070d"); g.fillRect(x, 1270, 22, 60); g.fillRect(x, 1318, 34, 12); }
  g.fillStyle = K(p, "#a8402e", "#160c18"); g.fillRect(940, 1260, 70, 90); g.fillStyle = K(p, "#2a2420", "#04070d"); g.fillRect(955, 1248, 30, 12);
  for (let k = 0; k < 30; k++) { const x = hs(k, 7) * W, y = 1400 + hs(k, 8) * 450; g.fillStyle = K(p, "#5a4a30", "#0a1020"); g.beginPath(); g.ellipse(x, y, 12 + 10 * hs(k, 9), 4, 0, 0, TAU); g.fill(); } // boot prints in the mud
  for (let k = 0; k < 24; k++) tuft(g, hs(k, 91) * (W + 2 * PAD) - PAD, 1240 + hs(k, 92) * 500, 18 + 22 * hs(k, 93), 5, 0.05, LEAF(p, k), k + 120, 1.4);
}
function drawDaysC(c: C2, p: Pal, t: number, L: LayerFn) {
  const mi = mist(t), bz = breeze(t);
  L(0.6); full(c, p, "dy:c-back", (g) => dcBack(g, p), 0.7);
  for (let k = 0; k < 4; k++) bird(c, p, 900 - (t - D6) * 50 - k * 40, 300 + k * 18 + 6 * Math.sin(t + k), 8, t * 5 + k, K(p, "#5a5040", "#0e1626"));
  fogBand(c, p, 930, 90, 0.45 * mi, t, 4);
  L(1); full(c, p, "dy:c-camp", (g) => dcCamp(g, p));
  // the hanging lantern swinging a little, moths + gnats around it, tape flutter
  const lx = 480 + 6 * Math.sin(t * 0.9), ly = 850;
  c.strokeStyle = ink(p); c.lineWidth = 1.5; c.beginPath(); c.moveTo(480, 770); c.lineTo(lx, ly - 18); c.stroke();
  c.fillStyle = K(p, "#fff4d8", "#ffd590"); c.fillRect(lx - 9, ly - 18, 18, 30); c.strokeStyle = ink(p); c.lineWidth = 2; c.strokeRect(lx - 9, ly - 18, 18, 30); glow(c, p, lx, ly, 90, "255,200,130", 0.55);
  for (let k = 0; k < 3; k++) { const an = t * (1.4 + 0.3 * k) + k * 2; moth(c, p, lx + Math.cos(an) * 30, ly + Math.sin(an * 1.2) * 18, 0.6, t, k + 7); }
  gnats(c, p, lx, ly + 10, 50, 18, t, 4);
  for (let k = 0; k < 3; k++) { c.fillStyle = k % 2 ? K(p, "#f0ead8", "#26304a") : K(p, "#b84030", "#1a1020"); const sw = Math.sin(t * 2 + k) * 6 * bz; c.beginPath(); c.moveTo(220 + k * 20, 1150); c.lineTo(222 + k * 20 + sw, 1190); c.lineTo(232 + k * 20 + sw, 1190); c.lineTo(240 + k * 20, 1158); c.fill(); }
  // beacon on the truck (slow), radio LED blinking slowly
  const bc = 0.5 + 0.5 * Math.sin((t - D6) * 2.6); c.fillStyle = K(p, `rgba(255,120,90,${0.5 + 0.5 * bc})`, `rgba(255,70,40,${0.4 + 0.6 * bc})`); c.fillRect(940, 760, 100, 20); glow(c, p, 990, 770, 120, "255,70,40", 0.5 * bc);
  if (Math.sin(t * 3) > 0.6) { c.fillStyle = K(p, "#e04030", "#ff5040"); c.fillRect(436, 994, 5, 5); }
  // people: one slumped on a plastic chair, one bent over the map board, one on the radio
  const ppl: { y: number; f: () => void }[] = [];
  ppl.push({ y: DC_SIT.y, f: () => { const S = DC_SIT, h = DC_H(S.y); shadowAt(c, p, S.x, S.y, h * 0.12);
    c.fillStyle = K(p, "#d0c8b4", "#1a2238"); c.fillRect(S.x - 0.16 * h, S.y - 0.27 * h, 0.22 * h, 0.03 * h); c.strokeStyle = K(p, "#2a2622", "#04070d"); c.lineWidth = 4; c.beginPath(); c.moveTo(S.x - 0.15 * h, S.y - 0.25 * h); c.lineTo(S.x - 0.15 * h, S.y); c.moveTo(S.x + 0.04 * h, S.y - 0.25 * h); c.lineTo(S.x + 0.04 * h, S.y); c.moveTo(S.x - 0.16 * h, S.y - 0.27 * h); c.lineTo(S.x - 0.2 * h, S.y - 0.55 * h); c.stroke();
    const J = penyelamat(c, p, S.x, S.y, h, p.fig, { dir: 1, sit: 0.27 * h, head: 0.55, lean: 0.35, armF: [0.5, -1.2], armB: [0.45, -1.3], idle: { t, seed: S.seed, amount: 0.25 } }, { t, seed: S.seed, act: "stand" }); jset("dc-sit", t, J); } });
  ppl.push({ y: DC_MAP.y, f: () => { const S = DC_MAP, h = DC_H(S.y); shadowAt(c, p, S.x, S.y, h * 0.12);
    const J = penyelamat(c, p, S.x, S.y, h, p.fig, { dir: 1, head: 0.2, lean: 0.12, reachF: [BOARD.x + 120, BOARD.y + 150 + 4 * Math.sin(t * 0.7)], gripF: "point", armB: [0.1, -0.3], idle: { t, seed: S.seed, amount: 0.3 } }, { t, seed: S.seed, act: "point" }); jset("dc-map", t, J); } });
  ppl.push({ y: DC_RAD.y, f: () => { const S = DC_RAD, h = DC_H(S.y); shadowAt(c, p, S.x, S.y, h * 0.12);
    const J = penduduk(c, p, S.x, S.y, h, p.fig, { dir: 1, head: 0.25, idle: { t, seed: S.seed, amount: 0.4 } }, { t, seed: S.seed, act: "stand" }); jset("dc-rad", t, J); } });
  ppl.sort((a, b) => a.y - b.y).forEach((q) => q.f());
  fogBand(c, p, 1240, 50, 0.2 * mi, t, 6);
  L(1.3); full(c, p, "dy:c-near", (g) => nearGround(g, p, 1460, 721));
  L(1.6); c.save(); c.filter = "blur(8px)"; const fc = K(p, "#120b08", "#02040a");
  for (let k = 0; k < 6; k++) tuft(c, -20 + k * 18, 1960, 200 + 40 * hs(k, 1), 5, 0.05 * Math.sin(t * 0.7 + k) * bz, fc, k + 900, 6);
  for (let k = 0; k < 5; k++) tuft(c, 1060 + k * 16, 1960, 170 + 40 * hs(k, 2), 5, 0.05 * Math.sin(t * 0.6 + k) * bz, fc, k + 950, 6);
  c.restore(); c.filter = "none";
}
function daysCLights(t: number): Light[] {
  const lx = 480 + 6 * Math.sin(t * 0.9) + 0 * 850, bc = 0.5 + 0.5 * Math.sin((t - D6) * 2.6);
  return [
    { k: "spot", x: 300, y: 700, r: 1100, i: 0.42, col: DUSK }, { k: "spot", x: lx, y: 870, r: 520, i: 0.75 * flick(t), col: LAMP },
    { k: "spot", x: BOARD.x + BOARD.w / 2, y: BOARD.y + BOARD.h / 2, r: 260, i: 0.35, col: LAMP },
    { k: "spot", x: 990, y: 780, r: 300, i: 0.4 * bc, col: BEACON }, { k: "spot", x: 540, y: 1450, r: 700, i: 0.3, col: DUSK },
  ];
}
function drawDays(c: C2, p: Pal, _u: number, t: number, L: LayerFn) { const s = dSec(t); if (s === 0) drawDaysA(c, p, t, L); else if (s === 1) drawDaysB(c, p, t, L); else drawDaysC(c, p, t, L); }
const daysLights = (_u: number, t: number) => { const s = dSec(t); return s === 0 ? daysALights(t) : s === 1 ? daysBLights(t) : daysCLights(t); };

// =================================================================================================
// 2. CRY (24.94-28.26): Sunday dawn, day 7. Villagers at the forest edge in misty light, a steep wall of roots and rock at the right.
//    [suara] cut to a medium: one villager turns his head up and cups his ear, the man behind him freezes.
//    [tolong] back to the wide: everyone looks up-slope toward the wall; one points. The camera tilts up a little.
// =================================================================================================
const [CRA, CRB] = SHOT_RANGE("cry");
const C_SU = CUE("suara"), C_TO = CUE("tolong"), C_MED = C_SU - 0.3;
const CR_H = persp(720, 1260, ADULT);
const CR_V = [
  { id: "v0", x: 90, y: 1175, seed: 41, act: "call" as const }, { id: "v1", x: 250, y: 1265, seed: 42, act: "stand" as const },
  { id: "v2", x: 450, y: 1205, seed: 43, act: "cupEar" as const }, { id: "v3", x: 590, y: 1285, seed: 44, act: "stand" as const },
];
const WALL = (y: number) => 730 - (y - 1240) * 0.12; // the foot of the slope wall (x) at height y
function crBack(g: C2, p: Pal) {
  const gr = g.createLinearGradient(0, -PAD, 0, 1100); gr.addColorStop(0, K(p, "#9a988c", "#0a101e")); gr.addColorStop(1, K(p, "#c8c2ae", "#1a2440")); g.fillStyle = gr; g.fillRect(-PAD, -PAD, W + 2 * PAD, H + 2 * PAD);
  trunkRow(g, p, 980, 18, 18, 101, DF(p, 4)); canopyBand(g, 300, 220, 103, DF(p, 4));
  trunkRow(g, p, 1020, 12, 30, 105, DF(p, 3)); hangers(g, p, -PAD, 700, -PAD, 30, 600, 107, DF(p, 3));
  for (let k = 0; k < 5; k++) treeFern(g, p, -60 + k * 200, 1060, 280 + 60 * hs(k, 3), 110 + k, DF(p, 3));
}
function crWall(g: C2, p: Pal) {
  // the steep wall (≈80°) of soil, limestone and roots rising at the right, out of frame
  const pts: P2[] = [[W + PAD, H + PAD], [WALL(1400) - 40, 1400], [WALL(1240), 1240]];
  for (let y = 1200; y >= -PAD; y -= 60) pts.push([WALL(y) + (hs(y, 3) - 0.5) * 40, y]);
  pts.push([W + PAD, -PAD]);
  g.fillStyle = K(p, "#6a5a42", "#070b16"); g.beginPath(); pts.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]))); g.closePath(); g.fill();
  g.save(); g.clip();
  limestone(g, p, 1000, 1000, 420, 380, 121, { moss: 0.8 }); limestone(g, p, 1050, 520, 300, 260, 122, { tone: 2 }); limestone(g, p, 980, 160, 360, 200, 123, { tone: 1 });
  // roots netting the face
  for (let k = 0; k < 16; k++) { const y0 = 1240 - k * 90, x0 = WALL(y0); g.strokeStyle = K(p, "#4a3c2a", "#04070d"); g.lineWidth = 4 + 6 * hs(k, 4); g.beginPath(); g.moveTo(x0 - 10, y0); g.quadraticCurveTo(x0 + 60, y0 - 50, x0 + 200 + 100 * hs(k, 5), y0 - 120 * hs(k, 6)); g.stroke();
    if (lit(p)) { g.strokeStyle = "rgba(245,236,210,0.4)"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x0 - 6, y0 - 3); g.quadraticCurveTo(x0 + 60, y0 - 54, x0 + 190, y0 - 5 - 120 * hs(k, 6)); g.stroke(); } }
  for (let k = 0; k < 10; k++) fern(g, WALL(1200 - k * 120) + 30, 1200 - k * 120, 70 + 40 * hs(k, 7), 0, 130 + k, LEAF(p, k));
  for (let k = 0; k < 5; k++) pitcher(g, p, WALL(900 - k * 170) + 60, 900 - k * 170, 1.2, 140 + k);
  for (let k = 0; k < 6; k++) bracket(g, p, WALL(1100 - k * 150) + 90, 1100 - k * 150, 1.1, 150 + k, 1);
  g.restore();
  g.strokeStyle = ink(p); g.lineWidth = 3; g.beginPath(); for (let i = 1; i < pts.length - 1; i++) (i === 1 ? g.moveTo(pts[i][0], pts[i][1]) : g.lineTo(pts[i][0], pts[i][1])); g.stroke();
  // big buttress trunk at the wall foot
  trunk(g, p, 860, 1250, 110, 160, { butt: 5, fig: true, moss: 0.8, epi: true });
}
function crGround(g: C2, p: Pal) {
  const gg = g.createLinearGradient(0, 1120, 0, H + PAD); gg.addColorStop(0, K(p, "#7a6a4c", "#0a0e1a")); gg.addColorStop(1, K(p, "#4e4230", "#04060c")); g.fillStyle = gg;
  g.beginPath(); g.moveTo(-PAD, 1150); g.quadraticCurveTo(400, 1140, 820, 1230); g.lineTo(W + PAD, 1300); g.lineTo(W + PAD, H + PAD); g.lineTo(-PAD, H + PAD); g.closePath(); g.fill();
  broadLeaves(g, p, -PAD, W + PAD, 1150, 1700, 600, 0.8, 2.2, 171); litter(g, p, -PAD, W + PAD, 1160, 1900, 400, 0.8, 2.6, 172);
  for (let k = 0; k < 5; k++) fern(g, -40 + k * 230, 1170 + 20 * hs(k, 3), 100 + 40 * hs(k, 4), 0, 180 + k, LEAF(p, k));
  ginger(g, p, 40, 1210, 170, 181); pandan(g, p, 620, 1180, 130, 182, LEAF(p, 2)); log(g, p, 180, 1330, 260, 20, 183); mushrooms(g, p, 380, 1290, 1.3, 184); rock(g, p, 760, 1320, 30, 185);
  // kampung hint: a rubber-tapping cup on a tree at the far left + a parang sheath left on the log
  g.fillStyle = K(p, "#5a4630", "#070b15"); g.fillRect(300, 1310, 70, 10); g.fillStyle = K(p, "#2a2420", "#04070d"); g.fillRect(370, 1312, 40, 6);
  for (let k = 0; k < 30; k++) tuft(g, hs(k, 191) * (W + 2 * PAD) - PAD, 1180 + hs(k, 192) * 450, 16 + 20 * hs(k, 193), 5, 0.05, LEAF(p, k), k + 200, 1.4);
}
const crLook = (t: number, id: string) => { // head pitch: + down, - up
  const up = move(t, C_TO - 0.05 + (id === "v0" ? 0.15 : id === "v3" ? 0.3 : 0), C_TO + 0.9, 0, 1);
  return lerp(id === "v2" ? -0.05 : 0.12, -0.45, up);
};
function drawCryWide(c: C2, p: Pal, t: number, L: LayerFn) {
  const mi = mist(t), bz = breeze(t);
  L(0.6); full(c, p, "cr:back", (g) => crBack(g, p), 0.7);
  hornbill(c, p, lerp(-120, 1200, clamp((t - CRA) / 3.6)), 380 + 30 * Math.sin(t * 0.6), 1.2, t, 1);
  for (let k = 0; k < 3; k++) bird(c, p, 300 + k * 90 + (t - CRA) * 30, 230 + k * 20, 8, t * 6 + k, K(p, "#6a6658", "#0e1626"));
  fogBand(c, p, 980, 140, 0.6 * mi, t, 2);
  L(0.9); full(c, p, "cr:wall", (g) => crWall(g, p));
  for (let k = 0; k < 4; k++) drip(c, p, WALL(800 - k * 160) + 40, 800 - k * 160, 140, t, 1.1 + 0.3 * hs(k, 3), k);
  web(c, p, WALL(1000) + 20, 960, 36, t, 0.7);
  L(1); full(c, p, "cr:ground", (g) => crGround(g, p));
  butterfly(c, p, 420 + 60 * Math.sin(t * 0.5), 1100 + 30 * Math.sin(t * 0.8), 1, t, 1);
  for (const S of [...CR_V].sort((a, b) => a.y - b.y)) {
    const h = CR_H(S.y), ear = S.act === "cupEar" && t > C_SU - 0.1, pointing = S.id === "v3" && t > C_TO + 0.35, calling = S.act === "call" && t < C_SU - 0.4;
    const still = t > C_SU ? 0.12 : 0.5; shadowAt(c, p, S.x, S.y, h * 0.12);
    const act = ear ? "cupEar" : pointing ? "point" : calling ? "call" : "stand";
    const pose: SidePose = { dir: 1, head: crLook(t, S.id), idle: { t, seed: S.seed, amount: still } };
    if (pointing) { pose.reachF = [S.x + 0.32 * h, S.y - 1.08 * h]; pose.gripF = "point"; }
    const J = penduduk(c, p, S.x, S.y, h, p.fig, pose, { t, seed: S.seed, act, old: S.id === "v1" }); jset("cr-" + S.id, t, J);
  }
  fogBand(c, p, 1260, 70, 0.3 * mi, t, 6);
  L(1.3); full(c, p, "cr:near", (g) => nearGround(g, p, 1400, 731));
  L(1.6); c.save(); c.filter = "blur(8px)"; const fc = K(p, "#120b08", "#02040a");
  leafSpray(c, -30, 1700, 3.2, -0.45, Math.sin(t * 0.7) * bz, 7, fc); leafSpray(c, -40, 160, 2.8, 0.5, Math.sin(t * 0.5) * bz, 8, fc);
  c.restore(); c.filter = "none";
}
// medium: villager v2 big, cupping his ear; v1 behind (soft)
const CRM = { x: 470, y: 1900 };
function crMedBack(g: C2, p: Pal) {
  const gr = g.createLinearGradient(0, -PAD, 0, H); gr.addColorStop(0, K(p, "#a8a496", "#0a101e")); gr.addColorStop(1, K(p, "#8a8270", "#101828")); g.fillStyle = gr; g.fillRect(-PAD, -PAD, W + 2 * PAD, H + 2 * PAD);
  trunkRow(g, p, 1700, 8, 60, 211, DF(p, 4)); hangers(g, p, -PAD, W + PAD, -PAD, 24, 900, 212, DF(p, 3));
  trunk(g, p, 940, 1800, 220, 213, { butt: 4, col: DF(p, 2), moss: 0.9, epi: true, fig: true }); trunk(g, p, 60, 1700, 120, 214, { butt: 2, col: DF(p, 3) });
  for (let k = 0; k < 4; k++) treeFern(g, p, 100 + k * 260, 1500, 500, 215 + k, DF(p, 3));
  liana(g, p, [60, 300], [940, 500], 300, 6, 219, DF(p, 2));
}
function drawCryMed(c: C2, p: Pal, t: number, L: LayerFn) {
  const mi = mist(t), bz = breeze(t);
  L(0.7); full(c, p, "cr:med", (g) => crMedBack(g, p), 0.7);
  fogBand(c, p, 1300, 260, 0.5 * mi, t, 3);
  c.save(); c.filter = "blur(5px)"; penduduk(c, p, 150, 1760, Math.round(MED * 0.82), p.fig, { dir: 1, head: 0.05, idle: { t, seed: 42, amount: 0.08 } }, { t, seed: 42, act: "listen", old: true }); c.restore(); c.filter = "none";
  L(1);
  const ear = settle(t, C_SU - 0.05, C_SU + 0.85, 0, 1, 0.05);
  const J = penduduk(c, p, CRM.x, CRM.y, MED, p.fig, { dir: 1, head: lerp(0.1, -0.22, ear), idle: { t, seed: 43, amount: 0.15 } }, { t, seed: 43, act: ear > 0.3 ? "cupEar" : "stand" }); jset("cr-med", t, J);
  for (let k = 0; k < 3; k++) gnats(c, p, 760 + k * 60, 820 + k * 40, 40, 8, t, k);
  L(1.6); c.save(); c.filter = "blur(9px)"; const fc = K(p, "#120b08", "#02040a");
  leafSpray(c, 1120, 900, 3.6, 2.9, Math.sin(t * 0.6) * bz, 9, fc); leafSpray(c, -30, 300, 3, 0.4, Math.sin(t * 0.5) * bz, 10, fc);
  c.restore(); c.filter = "none";
}
function drawCry(c: C2, p: Pal, _u: number, t: number, L: LayerFn) { if (t >= C_MED && t < C_TO) drawCryMed(c, p, t, L); else drawCryWide(c, p, t, L); }
function cryLights(_u: number, t: number): Light[] {
  if (t >= C_MED && t < C_TO) return [{ k: "spot", x: 300, y: 300, r: 1300, i: 0.45, col: DAWN }, { k: "spot", x: 520, y: 880, r: 500, i: 0.3, col: DAWN }, cone([150, -100], [620, 1300], 160, 0.3, DAWN, 0.6)];
  return [
    { k: "spot", x: 250, y: 250, r: 1200, i: 0.42, col: DAWN }, { k: "spot", x: 450, y: 1150, r: 650, i: 0.25, col: JUNGLE },
    cone([100, -120], [380, 1200], 120, 0.32, DAWN, 0.7), cone([420, -140], [700, 1180], 90, 0.22, DAWN, 0.6),
    { k: "spot", x: 900, y: 700, r: 520, i: 0.22 + 0.18 * move(t, C_TO, C_TO + 1, 0, 1), col: DAWN }, { k: "spot", x: 400, y: 1550, r: 700, i: 0.2, col: JUNGLE },
  ];
}

// =================================================================================================
// 3. FOUND (28.26-33.99): the steep ≈80° slope.
//    A) rescuers on a rope scan the face with headlamps; at [lereng] the beams find Stanley clinging to roots (cling, weak, breathPhase).
//    B) [tigaRatus] pull out: the slope at the left, the SAR tent canopy glows only ~300 m away through the trees.
//    C) [lemah] close on his face and his hand on a root; an EMPTY water bottle hangs from his wrist strap ([air]).
// =================================================================================================
const [FOA, FOB] = SHOT_RANGE("found");
const F_LE = CUE("lereng"), F_TR = CUE("tigaRatus"), F_LM = CUE("lemah");
const SL_H = Math.round(ADULT * 0.6);
const SX = (y: number) => 700 + (960 - y) * 0.176; // slope face x at height y
const ST = { x: SX(1180 - 0.9 * SL_H) - 0.26 * SL_H - 4, y: 1180 };
const R1 = { x: SX(1180 - 1.28 * SL_H) - 30, y: Math.round(1180 - 1.28 * SL_H), h: Math.round(SL_H * 0.85), seed: 51 }, VB = { x: SX(1600) - 30, y: 1600, seed: 53 }, R2 = { x: SX(-200) - 28, y: -200, h: Math.round(SL_H * 0.9), seed: 52 };
const ANCH: P2 = [930, -PAD];
const fReveal = (t: number) => settle(t, F_LE - 0.2, F_LE + 1.0, 0, 1, 0.03);
function faceRoots(g: C2, p: Pal, y0: number, y1: number, sx: (y: number) => number, scale: number, seed: number) {
  for (let k = 0; k < 40; k++) {
    const y = y0 + hs(k, seed) * (y1 - y0), x = sx(y), L = (40 + 140 * hs(k, seed + 1)) * scale, a = -0.3 - hs(k, seed + 2) * 1.6;
    g.strokeStyle = K(p, "#4a3c2a", "#04070d"); g.lineWidth = (3 + 7 * hs(k, seed + 3)) * scale; g.beginPath(); g.moveTo(x + 8, y); g.quadraticCurveTo(x - L * 0.3, y + 10 * scale, x + Math.cos(Math.PI + a) * L, y + Math.sin(Math.PI + a) * L * 0.4 + 30 * scale); g.stroke();
    if (lit(p)) { g.strokeStyle = "rgba(245,236,210,0.45)"; g.lineWidth = 1.2 * scale; g.beginPath(); g.moveTo(x + 6, y - 2); g.quadraticCurveTo(x - L * 0.3, y + 7 * scale, x + Math.cos(Math.PI + a) * L, y + Math.sin(Math.PI + a) * L * 0.4 + 27 * scale); g.stroke(); }
  }
}
function foASky(g: C2, p: Pal) {
  const gr = g.createLinearGradient(0, -PAD, 0, H); gr.addColorStop(0, K(p, "#a8a496", "#0a101e")); gr.addColorStop(1, K(p, "#7a7464", "#080c18")); g.fillStyle = gr; g.fillRect(-PAD, -PAD, W + 2 * PAD, H + 2 * PAD);
  // we are high on the slope: crowns of trees below, trunks rising from far down, mist between
  canopyBand(g, 1700, 300, 221, DF(p, 4)); canopyBand(g, 1900, 260, 222, DF(p, 3));
  trunkRow(g, p, 2100, 9, 40, 223, DF(p, 3)); hangers(g, p, -PAD, 600, -PAD, 26, 700, 224, DF(p, 3));
  trunk(g, p, 120, 2200, 70, 225, { col: DF(p, 2), butt: 0, moss: 0.8, fig: true }); trunk(g, p, 360, 2200, 44, 226, { col: DF(p, 3), butt: 0 });
  liana(g, p, [120, 200], [700, 140], 300, 4, 227, DF(p, 2));
}
function foAFace(g: C2, p: Pal) {
  const pts: P2[] = [[SX(H + PAD) - 20, H + PAD]]; for (let y = H + PAD; y >= -PAD; y -= 40) pts.push([SX(y) + (hs(y, 5) - 0.5) * 22, y]); pts.push([W + PAD, -PAD], [W + PAD, H + PAD]);
  g.fillStyle = K(p, "#6a5a42", "#070b16"); g.beginPath(); pts.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]))); g.closePath(); g.fill();
  g.save(); g.clip();
  limestone(g, p, 960, 1500, 380, 300, 231, { moss: 0.9 }); limestone(g, p, 1000, 880, 300, 220, 232, { tone: 2 }); limestone(g, p, 1010, 320, 320, 260, 233, { tone: 1 });
  g.strokeStyle = K(p, "rgba(40,30,20,0.35)", "rgba(0,0,0,0.4)"); g.lineWidth = 2; for (let k = 0; k < 50; k++) { const y = hs(k, 7) * H, x = SX(y) + 20 + hs(k, 8) * 300; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 30, y + 18); g.stroke(); }
  for (let k = 0; k < 12; k++) { g.fillStyle = K(p, "rgba(110,120,70,0.6)", "rgba(14,24,40,0.8)"); const y = hs(k, 9) * H; g.beginPath(); g.ellipse(SX(y) + 16, y, 26, 60, 0.18, 0, TAU); g.fill(); }
  g.restore();
  g.strokeStyle = ink(p); g.lineWidth = 3; g.beginPath(); for (let i = 0; i < pts.length - 2; i++) (i ? g.lineTo(pts[i][0], pts[i][1]) : g.moveTo(pts[i][0], pts[i][1])); g.stroke();
  faceRoots(g, p, -PAD, H + PAD, SX, 1, 241);
  for (let k = 0; k < 9; k++) fern(g, SX(200 + k * 190) + 4, 200 + k * 190, 60 + 40 * hs(k, 3), 0, 250 + k, LEAF(p, k));
  for (let k = 0; k < 4; k++) pitcher(g, p, SX(450 + k * 380) - 10, 450 + k * 380, 1.3, 260 + k);
  for (let k = 0; k < 5; k++) bracket(g, p, SX(300 + k * 330) + 2, 300 + k * 330, 1.2, 270 + k, -1);
  // the root steps and holds he's on
  { const hh = clingHolds(ST.x, ST.y, SL_H, 1); rootSteps(g, p, [[ST.x + 30, ST.y + 4], [ST.x + 60, ST.y - 0.36 * SL_H], [hh.far[0], hh.far[1] + 6], [hh.near[0], hh.near[1] + 6]], 90, 281); }
  // the trunk the rope is anchored to (at the top right)
  trunk(g, p, 980, 520, 80, 282, { top: -PAD - 10, butt: 3, moss: 0.9 });
}
const stHands = (_t: number): [P2, P2] => { const h = clingHolds(ST.x, ST.y, SL_H, 1); return [h.far, h.near]; };
function drawFoundA(c: C2, p: Pal, t: number, L: LayerFn) {
  const mi = mist(t), bz = breeze(t), rv = fReveal(t);
  L(0.6); full(c, p, "fo:a-sky", (g) => foASky(g, p), 0.7);
  for (let k = 0; k < 3; k++) bird(c, p, 120 + k * 70 + (t - FOA) * 25, 420 + k * 26, 9, t * 6 + k, K(p, "#6a6658", "#0e1626"));
  fogBand(c, p, 1500, 220, 0.65 * mi, t, 3); fogBand(c, p, 800, 160, 0.35 * mi, t, 5);
  L(1); full(c, p, "fo:a-face", (g) => foAFace(g, p));
  for (let k = 0; k < 4; k++) drip(c, p, SX(600 + k * 300) + 6, 600 + k * 300, 120, t, 1 + 0.3 * hs(k, 2), k + 3);
  leech(c, p, SX(1180) - 40, 1180, 1, t, 2); web(c, p, SX(1500) - 30, 1500, 34, t, 0.4 + 0.6 * rv);
  // ropes: anchor → R2's hands → R1's harness; a sling from R1 to Stanley's chest
  const J2p = jget("fo-r2", t), J1p = jget("fo-r1", t);
  const r2a: P2 = J2p ? [J2p.anchF.c[0], J2p.anchF.c[1]] : [R2.x + 20, R2.y - 0.6 * R2.h], r1h: P2 = J1p ? [J1p.hip[0], J1p.hip[1]] : [R1.x, R1.y - 0.5 * R1.h];
  rope(c, p, [ANCH, r2a, [R2.x + 10, R2.y - 0.45 * R2.h], r1h], 3, 14);
  // people: R2 high anchoring the rope, R1 lowered beside Stanley (behind him), Stanley clinging in front
  if (R2.y > 0) { const h = R2.h, a: P2 = [R2.x + 0.18 * h, R2.y - 0.95 * h], b: P2 = [R2.x + 0.1 * h, R2.y - 0.7 * h];
    const J = penyelamat(c, p, R2.x, R2.y, h, p.fig, { dir: 1, lean: -0.22, head: 0.35 + 0.1 * Math.sin(t * 0.7), reachF: a, reachB: b, gripF: "rope", gripB: "rope", idle: { t, seed: R2.seed, amount: 0.35 } }, { t, seed: R2.seed, act: "rope" }); jset("fo-r2", t, J); }
  const [hF, hB] = stHands(t);
  { const h = R1.h, reach = lerp2([R1.x + 0.2 * h, R1.y - 0.55 * h], [R1.x - 0.12 * h, R1.y - 0.32 * h], rv), up: P2 = [R1.x + 0.08 * h, R1.y - 1.0 * h];
    const J = penyelamat(c, p, R1.x, R1.y, h, p.fig, { dir: 1, lean: -0.12 + 0.25 * rv, head: lerp(-0.1, 0.75, rv), reachF: up, gripF: "rope", reachB: reach, gripB: rv > 0.6 ? "open" : "relaxed", idle: { t, seed: R1.seed, amount: 0.3 } }, { t, seed: R1.seed, act: "rope" }); jset("fo-r1", t, J); }
  { const h = SL_H, aim: P2 = [ST.x + 30, ST.y - 0.6 * SL_H]; const J = penduduk(c, p, VB.x, VB.y, h, p.fig, torchPose(VB.x, VB.y, h, 1, aim, { head: -0.45, idle: { t, seed: VB.seed, amount: 0.3 } }), { t, seed: VB.seed, act: "stand" }); jset("fo-vb", t, J); }
  { void hB; const J = stanley(c, p, ST.x, ST.y, SL_H, p.fig, { dir: 1, head: lerp(0.2, -0.15, rv), breath: breathPhase(t), idle: { t, seed: 3, amount: 0.15 } }, { t, act: "cling", weak: 0.8, pack: true }); jset("fo-st", t, J);
    if (rv > 0.3) { const J1 = jget("fo-r1", t); if (J1) { c.globalAlpha = clamp((rv - 0.3) * 2); rope(c, p, [[J1.hip[0], J1.hip[1]], [J.sh[0] + 6, J.sh[1] + 20]], 2.5, 10); c.globalAlpha = 1; } } }
  // dirt crumbs trickling down under his feet
  for (let k = 0; k < 5; k++) { const q = ((t * 0.8 + k * 0.23) % 1); c.fillStyle = K(p, "#5a4630", "#0a1020"); c.fillRect(ST.x + 20 + 4 * k - q * 18, ST.y + 6 + q * 260, 3, 3); }
  L(1.6); c.save(); c.filter = "blur(8px)"; const fc = K(p, "#120b08", "#02040a");
  leafSpray(c, -40, 900, 3.4, 0.2, Math.sin(t * 0.6) * bz, 11, fc); leafSpray(c, -30, 1760, 3, -0.4, Math.sin(t * 0.8) * bz, 12, fc);
  c.restore(); c.filter = "none";
}
function foundALights(t: number): Light[] {
  const rv = fReveal(t), J1 = jget("fo-r1", t), J2 = jget("fo-r2", t), JS = jget("fo-st", t);
  const tgt: P2 = JS ? [JS.head[0], JS.head[1] + 40] : [ST.x, ST.y - 0.7 * SL_H];
  const l1 = lampOf(J1, [R1.x + 30, R1.y - 0.93 * R1.h], 1, R1.h), l2 = lampOf(J2, [SX(-40) - 60, -60], 1, R2.h);
  const scan1: P2 = [SX(1300) - 120 + 140 * Math.sin((t - FOA) * 1.3), 1400 + 80 * Math.sin((t - FOA) * 0.9)], scan2: P2 = [SX(1000) - 200 + 120 * Math.sin((t - FOA) * 1.1 + 1), 1150];
  return [
    { k: "spot", x: 200, y: 200, r: 1300, i: 0.3, col: DAWN }, { k: "spot", x: 300, y: 1500, r: 700, i: 0.15, col: DAWN },
    cone(l1, lerp2(scan1, tgt, rv), 90, 0.75 * flick(t + 1), HEADLAMP, 0.8), cone(l2, lerp2(scan2, tgt, move(t, F_LE + 0.3, F_LE + 1.4, 0, 1)), 110, 0.7 * flick(t + 2), HEADLAMP, 0.7),
    { k: "spot", x: tgt[0], y: tgt[1] + 120, r: 300, i: 0.45 * rv, col: HEADLAMP },
    cone(lensOf(jget("fo-vb", t), [VB.x + 0.3 * SL_H, VB.y - 0.62 * SL_H]), [ST.x + 30, ST.y - 0.6 * SL_H], 80, 0.7 * flick(t + 4), TORCH, 0.7), { k: "spot", x: VB.x, y: VB.y - 200, r: 420, i: 0.25, col: TORCH },
  ];
}
// ---- B) pull-out: tent 300 m away
const FB_SX = (y: number) => 300 + (960 - y) * 0.2;
const FB_H = Math.round(ADULT * 0.3), TENT = { x: 780, y: 1060 };
function foBSky(g: C2, p: Pal) {
  const gr = g.createLinearGradient(0, -PAD, 0, 1200); gr.addColorStop(0, K(p, "#9a988c", "#0a101e")); gr.addColorStop(1, K(p, "#d0c8b0", "#1e2846")); g.fillStyle = gr; g.fillRect(-PAD, -PAD, W + 2 * PAD, H + 2 * PAD);
  // the valley below: layers of canopy, a clearing with the camp, a winding trail
  canopyBand(g, 760, 160, 301, DF(p, 4)); canopyBand(g, 900, 180, 302, DF(p, 4));
  g.fillStyle = K(p, "#a89a7a", "#121a2e"); g.beginPath(); g.ellipse(TENT.x, TENT.y + 10, 170, 36, 0, 0, TAU); g.fill();
  // the tent canopy (tiny), truck, vehicles, poles
  g.fillStyle = K(p, "#c87a4a", "#1c1424"); g.beginPath(); g.moveTo(TENT.x - 70, TENT.y - 8); g.lineTo(TENT.x, TENT.y - 44); g.lineTo(TENT.x + 70, TENT.y - 8); g.closePath(); g.fill(); g.strokeStyle = ink(p); g.lineWidth = 1.5; g.stroke();
  g.strokeStyle = DF(p, 1); g.lineWidth = 2; for (const dx of [-46, 46]) { g.beginPath(); g.moveTo(TENT.x + dx, TENT.y - 8); g.lineTo(TENT.x + dx, TENT.y + 12); g.stroke(); }
  g.fillStyle = K(p, "#8a3a2c", "#140c18"); g.fillRect(TENT.x + 70, TENT.y - 18, 56, 26); g.fillStyle = DF(p, 1); g.fillRect(TENT.x - 130, TENT.y - 10, 40, 18);
  for (let k = 0; k < 5; k++) { g.fillStyle = DF(p, 1); g.fillRect(TENT.x - 30 + k * 16, TENT.y - 2, 3, 12); g.beginPath(); g.arc(TENT.x - 29 + k * 16, TENT.y - 5, 2.4, 0, TAU); g.fill(); }
  canopyBand(g, 1120, 140, 303, DF(p, 3)); canopyBand(g, 1300, 200, 304, DF(p, 3));
  g.strokeStyle = K(p, "rgba(196,170,130,0.55)", "rgba(30,40,64,0.6)"); g.lineWidth = 6; g.setLineDash([10, 9]); g.beginPath(); g.moveTo(TENT.x - 80, TENT.y + 20); g.quadraticCurveTo(560, 1180, 420, 1290); g.stroke(); g.setLineDash([]);
  trunkRow(g, p, 1700, 7, 30, 305, DF(p, 2), 1150);
  for (let k = 0; k < 5; k++) treeFern(g, p, 420 + k * 150, 1560, 300, 306 + k, DF(p, 2));
}
function foBNear(g: C2, p: Pal) {
  // the slope at the left and big trunks framing the gap
  const pts: P2[] = [[-PAD, H + PAD]]; for (let y = H + PAD; y >= -PAD; y -= 40) pts.push([FB_SX(y) + (hs(y, 3) - 0.5) * 20, y]); pts.push([-PAD, -PAD]);
  g.fillStyle = K(p, "#5e503a", "#060a14"); g.beginPath(); pts.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]))); g.closePath(); g.fill();
  faceRoots(g, p, -PAD, H + PAD, (y) => FB_SX(y) - 10, 0.6, 311);
  g.save(); g.scale(-1, 1); for (let k = 0; k < 10; k++) fern(g, -FB_SX(100 + k * 180) + 8, 100 + k * 180, 50 + 30 * hs(k, 3), 0, 320 + k, LEAF(p, k)); g.restore();
  limestone(g, p, 80, 1500, 300, 260, 331, { moss: 0.8 }); limestone(g, p, 120, 600, 240, 200, 332, { tone: 2 });
  trunk(g, p, 1000, 1800, 120, 333, { butt: 4, fig: true, moss: 0.8, epi: true, col: DF(p, 1) }); 
  liana(g, p, [560, 200], [1000, 340], 240, 5, 335, DF(p, 1)); liana(g, p, [FB_SX(400), 400], [560, 600], 200, 4, 336, DF(p, 1));
  for (let k = 0; k < 3; k++) rattan(g, p, 700 + k * 120, 1880, 260, -2.0 + 0.4 * k, 340 + k, DF(p, 1));
}
function drawFoundB(c: C2, p: Pal, t: number, L: LayerFn) {
  const mi = mist(t), bz = breeze(t);
  L(0.6); full(c, p, "fo:b-sky", (g) => foBSky(g, p), 0.8);
  // camp lights: lamp glow + slow beacon + tiny torches moving at the camp
  const bc = 0.5 + 0.5 * Math.sin((t - F_TR) * 2.6);
  c.fillStyle = K(p, "#fff0d0", "#ffd590"); c.fillRect(TENT.x - 3, TENT.y - 12, 6, 6); glow(c, p, TENT.x, TENT.y - 8, 60, "255,200,130", 0.6);
  c.fillStyle = K(p, `rgba(255,120,90,${0.5 + 0.5 * bc})`, `rgba(255,70,40,${0.5 + 0.5 * bc})`); c.fillRect(TENT.x + 86, TENT.y - 24, 18, 6); glow(c, p, TENT.x + 95, TENT.y - 20, 50, "255,70,40", 0.5 * bc);
  for (let k = 0; k < 3; k++) { const x = TENT.x - 70 + k * 50 + 12 * Math.sin(t * 0.5 + k), y = TENT.y + 6; c.fillStyle = K(p, "#fff4e0", "#fff0c0"); c.fillRect(x, y, 3, 3); glow(c, p, x, y, 18, "255,236,200", 0.5); }
  hornbill(c, p, lerp(1150, 300, clamp((t - F_TR) / 2.3)), 520 + 20 * Math.sin(t), 0.8, t, -1);
  fogBand(c, p, 900, 110, 0.6 * mi, t, 4); fogBand(c, p, 1180, 130, 0.5 * mi, t, 6);
  L(1); full(c, p, "fo:b-near", (g) => foBNear(g, p));
  // tiny figures on the slope (same three people, far)
  const sx = FB_SX(1100) - 12;
  penyelamat(c, p, FB_SX(760) - 8, 760, Math.round(FB_H * 0.95), p.fig, { dir: -1, lean: -0.2, head: 0.4, gripF: "rope", gripB: "rope", idle: { t, seed: 52, amount: 0.3 } }, { t, seed: 52, act: "rope" });
  penyelamat(c, p, FB_SX(1010) - 10, 1010, FB_H, p.fig, { dir: -1, lean: -0.1, head: 0.5, idle: { t, seed: 51, amount: 0.3 } }, { t, seed: 51, act: "rope" });
  stanley(c, p, sx, 1100, FB_H, p.fig, { dir: -1, head: -0.2, breath: breathPhase(t), idle: { t, seed: 3, amount: 0.15 } }, { t, act: "cling", weak: 0.8, pack: true });
  rope(c, p, [[FB_SX(400), 400], [FB_SX(760) + 4, 700], [FB_SX(1010) + 2, 960]], 1.5, 6);
  for (let k = 0; k < 4; k++) butterfly(c, p, 600 + 140 * Math.sin(t * 0.3 + k * 1.7), 1300 + 120 * Math.sin(t * 0.4 + k), 0.7, t, k);
  fogBand(c, p, 1500, 120, 0.35 * mi, t, 8);
  L(1.6); c.save(); c.filter = "blur(8px)"; const fc = K(p, "#120b08", "#02040a");
  leafSpray(c, 1120, 200, 3.4, 2.5, Math.sin(t * 0.5) * bz, 13, fc); leafSpray(c, 1120, 1760, 3, -2.6, Math.sin(t * 0.7) * bz, 14, fc);
  c.restore(); c.filter = "none";
}
function foundBLights(t: number): Light[] {
  const bc = 0.5 + 0.5 * Math.sin((t - F_TR) * 2.6);
  return [
    { k: "spot", x: 700, y: 400, r: 1300, i: 0.4, col: DAWN }, { k: "spot", x: TENT.x, y: TENT.y, r: 200, i: 0.6, col: LAMP }, { k: "spot", x: TENT.x + 95, y: TENT.y - 20, r: 150, i: 0.45 * bc, col: BEACON },
    { k: "spot", x: FB_SX(1000), y: 1000, r: 260, i: 0.4, col: HEADLAMP }, cone([800, -150], [700, 1100], 120, 0.25, DAWN, 0.6),
  ];
}
// ---- C) close on face + hand, the empty bottle
const CL_H = Math.round(sizeFor("adult", "close") * 0.42);
const CL = { x: 360, y: 660 + CL_H };
const CSX = (y: number) => 860 + (960 - y) * 0.176;
const clHands = (t: number): [P2, P2] => [[760, 760 + 4 * Math.sin(t * 0.6)], [CSX(1050) - 60, 1050]];
function foCBack(g: C2, p: Pal) {
  const gr = g.createLinearGradient(0, -PAD, 0, H); gr.addColorStop(0, K(p, "#9a968a", "#0a101e")); gr.addColorStop(1, K(p, "#6e6a5c", "#070b16")); g.fillStyle = gr; g.fillRect(-PAD, -PAD, W + 2 * PAD, H + 2 * PAD);
  trunkRow(g, p, 2000, 6, 90, 401, DF(p, 4)); hangers(g, p, -PAD, 500, -PAD, 18, 1200, 402, DF(p, 3));
  const pts: P2[] = [[CSX(H + PAD), H + PAD]]; for (let y = H + PAD; y >= -PAD; y -= 30) pts.push([CSX(y) + (hs(y, 9) - 0.5) * 26, y]); pts.push([W + PAD, -PAD], [W + PAD, H + PAD]);
  g.fillStyle = K(p, "#6a5a42", "#070b16"); g.beginPath(); pts.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]))); g.closePath(); g.fill();
  g.save(); g.clip(); limestone(g, p, 1050, 1500, 420, 560, 411, { moss: 0.9 }); limestone(g, p, 1080, 500, 360, 380, 412, { tone: 2 });
  for (let k = 0; k < 60; k++) { const y = hs(k, 13) * H, x = CSX(y) + 10 + hs(k, 14) * 200; g.fillStyle = K(p, hs(k, 15) > 0.5 ? "#8a7a5a" : "#4a3c2a", "#0a101e"); g.beginPath(); g.ellipse(x, y, 3 + 5 * hs(k, 16), 2 + 3 * hs(k, 17), 0, 0, TAU); g.fill(); }
  for (let k = 0; k < 8; k++) { g.fillStyle = K(p, "rgba(110,120,70,0.65)", "rgba(14,24,40,0.85)"); const y = hs(k, 18) * H; g.beginPath(); g.ellipse(CSX(y) + 30, y, 50, 110, 0.18, 0, TAU); g.fill(); }
  g.restore();
  g.strokeStyle = ink(p); g.lineWidth = 4; g.beginPath(); for (let i = 0; i < pts.length - 2; i++) (i ? g.lineTo(pts[i][0], pts[i][1]) : g.moveTo(pts[i][0], pts[i][1])); g.stroke();
  faceRoots(g, p, -PAD, H + PAD, CSX, 2.2, 421);
  // the root his hand grips (thick, out of the face)
  g.strokeStyle = K(p, "#4a3c2a", "#04070d"); g.lineWidth = 34; g.beginPath(); g.moveTo(CSX(700) + 20, 700); g.quadraticCurveTo(760, 720, 640, 800); g.stroke();
  if (lit(p)) { g.strokeStyle = "rgba(245,236,210,0.5)"; g.lineWidth = 4; g.beginPath(); g.moveTo(CSX(700) + 20, 688); g.quadraticCurveTo(760, 708, 646, 786); g.stroke(); }
  g.strokeStyle = K(p, "#4a3c2a", "#04070d"); g.lineWidth = 26; g.beginPath(); g.moveTo(CSX(1040) + 20, 1040); g.quadraticCurveTo(CSX(1050) - 60, 1060, CSX(1060) - 140, 1120); g.stroke();
  for (let k = 0; k < 5; k++) fern(g, CSX(300 + k * 300) + 10, 300 + k * 300, 120 + 40 * hs(k, 3), 0, 430 + k, LEAF(p, k));
  pitcher(g, p, CSX(1400) - 20, 1400, 3, 440); bracket(g, p, CSX(380) + 4, 380, 3, 441, -1);
}
function bottle(c: C2, p: Pal, x: number, y: number, s: number, ang: number) {
  c.save(); c.translate(x, y); c.rotate(ang);
  c.strokeStyle = K(p, "#2a2620", "#04070d"); c.lineWidth = 3 * s; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(6 * s, 20 * s, 0, 40 * s); c.stroke(); // cord loop
  c.fillStyle = K(p, "rgba(226,232,236,0.55)", "rgba(40,56,90,0.55)"); c.beginPath(); c.moveTo(-14 * s, 60 * s); c.lineTo(14 * s, 60 * s); c.lineTo(22 * s, 80 * s); c.lineTo(22 * s, 190 * s); c.quadraticCurveTo(22 * s, 200 * s, 12 * s, 200 * s); c.lineTo(-12 * s, 200 * s); c.quadraticCurveTo(-22 * s, 200 * s, -22 * s, 190 * s); c.lineTo(-22 * s, 80 * s); c.closePath(); c.fill();
  c.strokeStyle = ink(p); c.lineWidth = 2 * s; c.stroke();
  c.fillStyle = K(p, "#4a6a8a", "#0c1830"); c.fillRect(-12 * s, 42 * s, 24 * s, 18 * s); c.strokeRect(-12 * s, 42 * s, 24 * s, 18 * s); // cap (open: no water line inside)
  c.strokeStyle = K(p, "rgba(255,255,255,0.75)", "rgba(150,170,210,0.5)"); c.lineWidth = 3 * s; c.beginPath(); c.moveTo(-14 * s, 90 * s); c.lineTo(-14 * s, 180 * s); c.stroke();
  c.strokeStyle = K(p, "rgba(40,40,40,0.4)", "rgba(0,0,0,0.4)"); c.lineWidth = 1.5 * s; for (let k = 0; k < 4; k++) { c.beginPath(); c.moveTo(-22 * s, (100 + k * 24) * s); c.quadraticCurveTo(0, (96 + k * 24) * s, 22 * s, (100 + k * 24) * s); c.stroke(); } // crinkles of a squeezed, empty bottle
  c.restore();
}
function drawFoundC(c: C2, p: Pal, t: number, L: LayerFn) {
  const mi = mist(t), bz = breeze(t);
  L(0.8); full(c, p, "fo:c-back", (g) => foCBack(g, p));
  fogBand(c, p, 900, 200, 0.3 * mi, t, 3);
  for (let k = 0; k < 3; k++) drip(c, p, CSX(500 + k * 240) + 10, 500 + k * 240, 200, t, 1.2 + 0.4 * hs(k, 3), k + 9);
  L(1);
  const [hF, hB] = clHands(t);
  const J = stanley(c, p, CL.x, CL.y, CL_H, p.fig, { dir: 1, lean: 0.06, roll: 0, head: -0.12, reachF: hF, reachB: hB, gripF: "rope", gripB: "rope", breath: breathPhase(t), eye: 0.35 + 0.15 * Math.sin(t * 0.4), idle: { t, seed: 3, amount: 0.12 } }, { t, act: "cling", weak: 0.9, pack: true });
  jset("fo-cl", t, J);
  const wr = J.AF.ha, sw = 0.18 * Math.sin((t - F_LM) * 1.6) + 0.06 * Math.sin(t * 2.7);
  bottle(c, p, wr[0] + 10, wr[1] + 20, 1.05, sw);
  // dust motes / a fly near his face, ants on the root
  for (let k = 0; k < 6; k++) { c.fillStyle = ink(p); const f = (k / 6 + t * 0.05) % 1; c.fillRect(lerp(CSX(700) + 10, 650, f) + 3 * Math.sin(f * 40), lerp(696, 790, f) - 14, 3, 4); }
  { const a = t * 1.7; c.fillStyle = K(p, "#1a140e", "#03050a"); c.beginPath(); c.ellipse(560 + Math.cos(a) * 60, 600 + Math.sin(a * 1.3) * 30, 3, 2, 0, 0, TAU); c.fill(); }
  L(1.6); c.save(); c.filter = "blur(10px)"; const fc = K(p, "#120b08", "#02040a");
  leafSpray(c, -40, 1500, 4, -0.2, Math.sin(t * 0.6) * bz, 15, fc); leafSpray(c, -40, 260, 3.6, 0.3, Math.sin(t * 0.5) * bz, 16, fc);
  c.restore(); c.filter = "none";
}
function foundCLights(t: number): Light[] {
  const J = jget("fo-cl", t), hd: P2 = J ? [J.head[0], J.head[1]] : [560, 850];
  return [
    { k: "spot", x: 200, y: 300, r: 1300, i: 0.3, col: DAWN }, cone([60, 40], [hd[0], hd[1] + 40], 230, 0.65 * flick(t + 3), HEADLAMP, 0.6),
    { k: "spot", x: 820, y: 900, r: 380, i: 0.4, col: HEADLAMP },
  ];
}
function drawFound(c: C2, p: Pal, _u: number, t: number, L: LayerFn) { if (t < F_TR) drawFoundA(c, p, t, L); else if (t < F_LM) drawFoundB(c, p, t, L); else drawFoundC(c, p, t, L); }
const foundLights = (_u: number, t: number) => (t < F_TR ? foundALights(t) : t < F_LM ? foundBLights(t) : foundCLights(t));

// =================================================================================================
// 4. RUMOUR (33.99-41.91), tint red: one phone lights up; at [tular] more phones slide in (counters climbing, notification glows),
//    a sea of screens behind. At [katanya] ink smoke swirls in and swallows the phones; inside it the "puteri" (puteriKatanya, smoke
//    only, vis rising slowly from [gadis]) offers a flower at [bunga] to a faint hiker silhouette. It starts dissolving near the end.
// =================================================================================================
const [RUA, RUB] = SHOT_RANGE("rumour");
const R_TU = CUE("tular"), R_KA = CUE("katanya"), R_GA = CUE("gadis"), R_PU = CUE("puteri"), R_BU = CUE("bunga");
const PHONES = [
  { x: 540, y: 905, s: 470, tilt: 0, d: 0, seed: 1 }, { x: 220, y: 720, s: 380, tilt: -0.14, d: 0.05, seed: 2 }, { x: 860, y: 700, s: 400, tilt: 0.12, d: 0.15, seed: 3 },
  { x: 250, y: 1060, s: 360, tilt: 0.1, d: 0.25, seed: 4 }, { x: 840, y: 1050, s: 370, tilt: -0.1, d: 0.32, seed: 5 },
];
const smokeIn = (t: number) => move(t, R_KA, R_KA + 1.8, 0, 1);
const ruDiss = (t: number) => move(t, RUB - 0.8, RUB - 0.05, 0, 1);
const PU = { x: 360, y: 1450, h: 800 }, HK2 = { x: 800, y: 1450, h: 780 };
const puHand = (off: number): P2 => [PU.x + (0.06 + 0.26 * off) * PU.h, PU.y - (0.5 + 0.16 * off) * PU.h];
function ruCrowd(g: C2, p: Pal) {
  g.fillStyle = K(p, "#4a4238", "#03050a"); g.fillRect(-PAD, -PAD, W + 2 * PAD, H + 2 * PAD);
  // bokeh of far screens + rows of heads and shoulders each lit by a phone (a sea of screens)
  for (let i = 0; i < 90; i++) { const x = hs(i, 3) * (W + 2 * PAD) - PAD, y = hs(i, 4) * 900 + 100, r = 8 + 26 * hs(i, 5); const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, K(p, "rgba(250,240,220,0.35)", "rgba(120,150,210,0.25)")); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
  for (let row = 0; row < 5; row++) {
    const y = 1200 + row * 150, s = 0.7 + row * 0.25;
    for (let k = 0; k < 9 - row; k++) {
      const x = -PAD + (k + 0.5 + (row % 2) * 0.5) * (W + 2 * PAD) / (9 - row) + (hs(k, row + 9) - 0.5) * 60;
      g.fillStyle = K(p, "#2a241e", "#020308"); g.beginPath(); g.arc(x, y - 70 * s, 26 * s, 0, TAU); g.fill(); g.beginPath(); g.ellipse(x, y + 20 * s, 64 * s, 60 * s, 0, Math.PI, TAU); g.fill(); g.fillRect(x - 64 * s, y + 20 * s, 128 * s, 200);
      g.fillStyle = K(p, "#efe6cf", "#9ab4e4"); g.fillRect(x + 22 * s, y - 30 * s, 16 * s, 26 * s);
      g.fillStyle = K(p, "rgba(240,230,210,0.2)", "rgba(120,150,210,0.25)"); g.beginPath(); g.ellipse(x + 10 * s, y - 64 * s, 18 * s, 22 * s, 0, 0, TAU); g.fill();
    }
  }
}
/** soft ink-smoke swirl (live): many drifting soft blobs around a centre */
function smoke(c: C2, p: Pal, cx: number, cy: number, R: number, t: number, a: number, thin: number) {
  if (a <= 0.01) return;
  const col = lit(p) ? "40,24,18" : "2,3,8", hi = lit(p) ? "120,70,60" : "40,50,80";
  for (let i = 0; i < 46; i++) {
    const r0 = R * (0.55 + 0.6 * hs(i, 3)), an = hs(i, 4) * TAU + t * (0.12 + 0.1 * hs(i, 5)) * (i % 2 ? 1 : -1), rad = r0 * (1 + 0.08 * Math.sin(t * 0.6 + i)) * (1 + 0.5 * thin);
    const x = cx + Math.cos(an) * rad, y = cy + Math.sin(an) * rad * 1.25, s = (110 + 120 * hs(i, 6)) * (1 + thin * 0.6);
    const gr = c.createRadialGradient(x, y, 0, x, y, s); gr.addColorStop(0, `rgba(${i % 5 ? col : hi},${clamp(0.42 * a * (1 - thin * 0.8))})`); gr.addColorStop(1, `rgba(${col},0)`); c.fillStyle = gr; c.fillRect(x - s, y - s, 2 * s, 2 * s);
  }
  // curling ink strands
  c.strokeStyle = lit(p) ? `rgba(40,20,16,${0.5 * a * (1 - thin)})` : `rgba(60,70,110,${0.35 * a * (1 - thin)})`; c.lineWidth = 2;
  for (let k = 0; k < 9; k++) { const a0 = k * 0.7 + t * 0.2, r = R * (0.5 + 0.08 * k); c.beginPath(); for (let j = 0; j <= 30; j++) { const an = a0 + j * 0.08, rr = r * (1 + j * 0.01); const x = cx + Math.cos(an) * rr, y = cy + Math.sin(an) * rr * 1.25; j ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); }
}
// faint hiker silhouette drawn once into an offscreen canvas per pass, then blurred onto the frame (one blur per frame, cheap)
const HK = new Map<string, HTMLCanvasElement>();
function hikerSmoke(c: C2, p: Pal, x: number, y: number, h: number, t: number, a: number) {
  if (a <= 0.01) return;
  const key = p.mode + Math.round(t * 4); let cv = HK.get(key);
  if (!cv) { if (HK.size > 8) HK.clear(); cv = document.createElement("canvas"); cv.width = Math.ceil(h * 0.7); cv.height = Math.ceil(h * 1.15); const g = cv.getContext("2d")!; stanley(g, p, h * 0.35, h * 1.1, h, K(p, "#2a1a14", "#06070e"), { dir: -1, head: 0.1, idle: { t: Math.round(t * 4) / 4, seed: 3, amount: 0.5 } }, { t: Math.round(t * 4) / 4, act: "listen", pack: true }); HK.set(key, cv); }
  c.save(); c.globalAlpha = a; c.filter = "blur(6px)"; c.drawImage(cv, x - h * 0.35, y - h * 1.1); c.restore(); c.filter = "none";
}
function drawRumour(c: C2, p: Pal, _u: number, t: number, L: LayerFn) {
  const si = smokeIn(t), ds = ruDiss(t);
  L(0.6); full(c, p, "ru:crowd", (g) => ruCrowd(g, p), 0.7, 1 - 0.7 * si);
  // live: the crowd's screens pulse, notification bubbles + hearts/shares rising
  for (let i = 0; i < 26; i++) { const q = ((t - RUA) * (0.18 + 0.1 * hs(i, 2)) + hs(i, 3)) % 1, x = hs(i, 4) * 1080 + 20 * Math.sin(t + i), y = 1500 - q * 1100;
    const a = Math.sin(Math.PI * q) * (t > R_TU ? 1 : 0.35) * (1 - si); if (a < 0.02) continue;
    c.globalAlpha = a; c.fillStyle = K(p, "#f4ecda", "#b8ccf0");
    if (i % 3 === 0) { c.beginPath(); c.moveTo(x, y + 8); c.bezierCurveTo(x - 14, y - 4, x - 6, y - 14, x, y - 6); c.bezierCurveTo(x + 6, y - 14, x + 14, y - 4, x, y + 8); c.fill(); }
    else if (i % 3 === 1) { c.beginPath(); c.moveTo(x - 10, y + 6); c.lineTo(x + 2, y - 6); c.lineTo(x + 2, y - 1); c.quadraticCurveTo(x + 12, y - 1, x + 12, y + 8); c.quadraticCurveTo(x + 6, y + 2, x + 2, y + 2); c.lineTo(x + 2, y + 8); c.closePath(); c.fill(); }
    else { c.fillRect(x - 18, y - 8, 36, 16); c.fillStyle = K(p, "#2a221a", "#04070d"); c.fillRect(x - 12, y - 3, 24, 2); c.fillRect(x - 12, y + 2, 14, 2); }
    c.globalAlpha = 1; }
  // phones: the first lights up at the start, the rest slide in at [tular]
  L(1);
  const order = [3, 4, 1, 2, 0];
  for (const i of order) {
    const P = PHONES[i], inT = i === 0 ? RUA : R_TU + P.d, k = i === 0 ? move(t, RUA, RUA + 0.6, 0, 1) : settle(t, inT, inT + 0.75, 0, 1, 0.05); if (k <= 0.01) continue;
    const fade = 1 - si; if (fade <= 0.01) continue;
    const dx = (P.x < 540 ? -1 : 1) * (1 - k) * 420, glowAmt = (i === 0 ? move(t, RUA + 0.2, RUA + 0.9, 0, 1) : k) * (0.85 + 0.15 * Math.sin(t * 2 + i));
    c.save(); c.globalAlpha = fade * Math.min(1, k * 1.4);
    if (!lit(p)) glow(c, p, P.x + dx, P.y, P.s * 0.8, "150,190,255", 0.35 * glowAmt);
    phoneHands(c, p, P.x + dx, P.y + 6 * Math.sin(t * 0.7 + i), P.s, { t, screen: "viral", glow: glowAmt, tilt: P.tilt + 0.02 * Math.sin(t * 0.5 + i), seed: P.seed, taps: [R_TU + 0.3 + i * 0.2, R_TU + 1.1 + i * 0.15] });
    c.restore();
  }
  // the hearsay vision inside the smoke
  if (si > 0.01) {
    const cx = 560, cy = 1000, vis = move(t, R_GA - 0.2, R_PU, 0, 0.85);
    // smoke-forest: trunks drawn as wavering ink columns
    c.save(); c.globalAlpha = si * (1 - ds) * 0.55;
    for (let k = 0; k < 7; k++) { const x = 120 + k * 140 + 20 * Math.sin(t * 0.3 + k), w = 26 + 20 * hs(k, 3); c.fillStyle = K(p, "#3a2018", "#05060c"); c.beginPath(); c.moveTo(x - w / 2, 1500); for (let j = 0; j <= 12; j++) { const y = 1500 - j * 100; c.lineTo(x - w / 2 + 10 * Math.sin(t * 0.8 + j + k), y); } for (let j = 12; j >= 0; j--) { const y = 1500 - j * 100; c.lineTo(x + w / 2 + 10 * Math.sin(t * 0.8 + j + k + 0.5), y); } c.closePath(); c.fill(); }
    c.restore();
    smoke(c, p, cx, cy, 440, t, 1.3 * si * (1 - 0.4 * ds), ds);
    // pale backlit haze inside the swirl so the smoke silhouettes read (hearsay seen as a vision, never solid)
    { const ha = si * (1 - 0.7 * ds) * (0.8 + 0.1 * Math.sin(t * 0.7)); for (const [hx, hy, hr] of [[PU.x + 30, 1020, 520], [HK2.x, 1040, 430]] as [number, number, number][]) { const gr = c.createRadialGradient(hx, hy, 0, hx, hy, hr); gr.addColorStop(0, K(p, `rgba(250,232,212,${0.95 * ha})`, `rgba(170,90,85,${0.6 * ha})`)); gr.addColorStop(0.55, K(p, `rgba(246,226,206,${0.5 * ha})`, `rgba(150,80,80,${0.3 * ha})`)); gr.addColorStop(1, K(p, "rgba(246,226,206,0)", "rgba(150,80,80,0)")); c.fillStyle = gr; c.fillRect(hx - hr, hy - hr, 2 * hr, 2 * hr); } }
    hikerSmoke(c, p, HK2.x, HK2.y, HK2.h, t, si * 0.6 * (1 - ds));
    const offer = move(t, R_BU - 0.2, R_BU + 0.8, 0, 1);
    puteriKatanya(c, p, PU.x, PU.y, PU.h, { t, vis: vis * si, offer, dissolve: ds, dir: 1 });
    // the offered flower, pale and crisp in front of the smoke
    { const fa = clamp(offer * 1.4) * (1 - ds) * si; if (fa > 0.01) { const hd = puHand(offer); glow(c, p, hd[0] + 30, hd[1] - 60, 120, "255,220,210", 0.5 * fa); c.save(); c.globalAlpha = fa; bunga(c, p, hd[0] + 14, hd[1] + 4, 110, { t, seed: 7, open: offer }); c.restore(); } }
    // drifting pale petals after the offer
    for (let k = 0; k < 8; k++) { const q = clamp((t - R_BU - k * 0.1) / 1.6); if (q <= 0) continue; const x = puHand(1)[0] + 40 + q * 160 + 30 * Math.sin(t * 1.2 + k), y = puHand(1)[1] - 80 - q * 120 + 40 * Math.sin(q * 6 + k); c.globalAlpha = Math.sin(Math.PI * q) * 0.8 * (1 - ds); c.fillStyle = K(p, "#f4e8dc", "#c8a0b0"); c.beginPath(); c.ellipse(x, y, 5, 2.5, t + k, 0, TAU); c.fill(); c.globalAlpha = 1; }
    // ink tendrils curling in from the frame edges
    c.strokeStyle = K(p, `rgba(30,14,10,${0.6 * si * (1 - ds)})`, `rgba(2,3,8,${0.7 * si * (1 - ds)})`); c.lineWidth = 6;
    for (let k = 0; k < 6; k++) { const sx = k % 2 ? W + 40 : -40, sy = 300 + k * 260, dir = k % 2 ? -1 : 1, len = si * 380; c.beginPath(); c.moveTo(sx, sy); for (let j = 1; j <= 20; j++) { const f = j / 20; c.lineTo(sx + dir * f * len, sy + Math.sin(f * 7 + t + k) * 40 * f); } c.stroke(); }
  }
  L(1.6); c.save(); c.filter = "blur(10px)"; c.fillStyle = K(p, "#1a0e0a", "#02030a");
  for (let k = 0; k < 3; k++) { c.beginPath(); c.ellipse(-60 + 30 * Math.sin(t * 0.3 + k), 300 + k * 600, 90, 220, 0.3, 0, TAU); c.fill(); c.beginPath(); c.ellipse(W + 60 - 30 * Math.sin(t * 0.25 + k), 500 + k * 560, 90, 240, -0.3, 0, TAU); c.fill(); }
  c.restore(); c.filter = "none";
}
function rumourLights(_u: number, t: number): Light[] {
  const si = smokeIn(t), ds = ruDiss(t), ls: Light[] = [{ k: "spot", x: 540, y: 1500, r: 900, i: 0.12, col: PHONE }];
  for (let i = 0; i < PHONES.length; i++) { const P = PHONES[i], inT = i === 0 ? RUA : R_TU + P.d, k = i === 0 ? move(t, RUA + 0.2, RUA + 0.9, 0, 1) : move(t, inT, inT + 0.6, 0, 1); ls.push({ k: "spot", x: P.x, y: P.y, r: P.s * 1.1, i: 0.55 * k * (1 - si), col: PHONE }); }
  ls.push({ k: "spot", x: 560, y: 1000, r: 760, i: 0.55 * si * (1 - 0.6 * ds), col: RUMOUR }, { k: "spot", x: PU.x, y: 1000, r: 480, i: 0.5 * si * (1 - ds), col: WARM },
    { k: "spot", x: HK2.x, y: 1050, r: 400, i: 0.4 * si * (1 - ds), col: WARM }, { k: "spot", x: puHand(1)[0] + 30, y: puHand(1)[1] - 60, r: 180, i: 0.7 * move(t, R_BU - 0.2, R_BU + 0.6, 0, 1) * (1 - ds), col: TORCH });
  return ls;
}

// =================================================================================================
// 5. DENY (41.91-45.95): hospital corridor (fluorescent tubes, linked chairs, vending machine, notice board, a drip stand through a
//    ward door, clock). His parents, medium: at [nafikan] the father raises a palm (deny); the mother holds a phone with his photo.
//    Recorders (phones + a mic) reach in from the right. Calm, real. At [takPernah] a closer framing on the father.
// =================================================================================================
const [DNA, DNB] = SHOT_RANGE("deny");
const N_NA = CUE("nafikan"), N_TP = CUE("takPernah");
const VP: P2 = [700, 880];
const BAPA = { x: 560, y: 1840, seed: 61 }, IBU = { x: 300, y: 1800, seed: 62 };
function corr(g: C2, p: Pal) {
  const wall = K(p, "#d8d4c4", "#101828"), wall2 = K(p, "#c4c0ae", "#0c1322"), floor = K(p, "#b8b4a4", "#0a101c"), ceil = K(p, "#e4e0d2", "#121a2c");
  g.fillStyle = wall; g.fillRect(-PAD, -PAD, W + 2 * PAD, H + 2 * PAD);
  const bx0 = 560, bx1 = 840, by0 = 760, by1 = 1000; // far end wall rectangle
  g.fillStyle = ceil; g.beginPath(); g.moveTo(-PAD, -PAD); g.lineTo(W + PAD, -PAD); g.lineTo(bx1, by0); g.lineTo(bx0, by0); g.closePath(); g.fill();
  g.fillStyle = floor; g.beginPath(); g.moveTo(-PAD, H + PAD); g.lineTo(W + PAD, H + PAD); g.lineTo(bx1, by1); g.lineTo(bx0, by1); g.closePath(); g.fill();
  g.fillStyle = wall2; g.beginPath(); g.moveTo(W + PAD, -PAD); g.lineTo(W + PAD, H + PAD); g.lineTo(bx1, by1); g.lineTo(bx1, by0); g.closePath(); g.fill();
  g.fillStyle = K(p, "#ccc8b8", "#0e1526"); g.fillRect(bx0, by0, bx1 - bx0, by1 - by0);
  // floor tiles in perspective + a long reflection streak under the lights
  g.strokeStyle = K(p, "rgba(60,56,48,0.35)", "rgba(40,56,90,0.35)"); g.lineWidth = 1.2;
  for (let k = -8; k <= 14; k++) { const fx = bx0 + (k / 6) * (bx1 - bx0); g.beginPath(); g.moveTo(fx, by1); g.lineTo(VP[0] + (fx - VP[0]) * 9, by1 + (by1 - VP[1]) * 8); g.stroke(); }
  for (let k = 1; k < 14; k++) { const y = by1 + Math.pow(k / 14, 2.2) * (H + PAD - by1); g.beginPath(); g.moveTo(-PAD, y); g.lineTo(W + PAD, y); g.stroke(); }
  g.fillStyle = K(p, "rgba(255,255,250,0.35)", "rgba(120,150,170,0.18)"); g.beginPath(); g.moveTo(VP[0] - 10, by1); g.lineTo(VP[0] + 10, by1); g.lineTo(VP[0] + 120, H + PAD); g.lineTo(VP[0] - 120, H + PAD); g.closePath(); g.fill();
  // skirting + handrail on both walls, a green stripe band
  const wl = (x: number, y: number): P2 => [x, y];
  g.strokeStyle = K(p, "#7a8a78", "#18243a"); g.lineWidth = 14; g.beginPath(); g.moveTo(-PAD, 1260); g.lineTo(bx0, by1 - 60); g.moveTo(W + PAD, 1300); g.lineTo(bx1, by1 - 60); g.stroke();
  g.strokeStyle = K(p, "#8a8070", "#1a2236"); g.lineWidth = 6; g.beginPath(); g.moveTo(-PAD, 1110); g.lineTo(bx0, by0 + 150); g.moveTo(W + PAD, 1140); g.lineTo(bx1, by0 + 150); g.stroke();
  g.strokeStyle = K(p, "#4a4640", "#04070d"); g.lineWidth = 3; g.beginPath(); g.moveTo(-PAD, 1500); g.lineTo(bx0, by1); g.moveTo(W + PAD, 1540); g.lineTo(bx1, by1); g.stroke();
  void wl;
  // ceiling: fluorescent tube housings receding
  for (let k = 0; k < 6; k++) { const f = Math.pow(0.62, k), y = by0 - (by0 + PAD) * f * 0.92, w = 360 * f, x = VP[0] - w / 2 - 60 * f; g.fillStyle = K(p, "#bab6a8", "#0a101e"); g.fillRect(x - 6 * f, y - 4 * f, w + 12 * f, 34 * f); g.fillStyle = K(p, "#fffef6", "#cfe4e0"); g.fillRect(x, y, w, 22 * f); }
  // ceiling vents + a smoke detector
  for (let k = 0; k < 3; k++) { const f = Math.pow(0.6, k + 0.5), y = by0 - (by0 + PAD) * f * 0.9, x = 120 + 400 * (1 - f); g.fillStyle = K(p, "#a8a496", "#0c1220"); g.fillRect(x, y, 90 * f, 26 * f); }
  g.fillStyle = K(p, "#f0ece0", "#1a2238"); g.beginPath(); g.ellipse(880, 120, 22, 8, 0, 0, TAU); g.fill();
  // left wall: notice board, ward sign, hand sanitiser, fire extinguisher, linked chairs
  g.fillStyle = K(p, "#a88a5a", "#141c2c"); g.beginPath(); g.moveTo(-40, 760); g.lineTo(300, 860); g.lineTo(300, 1060); g.lineTo(-40, 1020); g.closePath(); g.fill(); g.strokeStyle = K(p, "#6a5034", "#04070d"); g.lineWidth = 6; g.stroke();
  for (let k = 0; k < 9; k++) { const x = -20 + (k % 3) * 100, y = 790 + Math.floor(k / 3) * 70 + x * 0.27; g.fillStyle = K(p, ["#f4f0e4", "#e8dcc0", "#dce4ec"][k % 3], "#1a2238"); g.beginPath(); g.moveTo(x, y); g.lineTo(x + 80, y + 22); g.lineTo(x + 80, y + 76); g.lineTo(x, y + 54); g.closePath(); g.fill(); g.fillStyle = K(p, "#b04030", "#201828"); g.beginPath(); g.arc(x + 40, y + 14, 3, 0, TAU); g.fill();
    g.strokeStyle = K(p, "rgba(40,30,20,0.5)", "rgba(80,90,120,0.4)"); g.lineWidth = 1; for (let j = 0; j < 3; j++) { g.beginPath(); g.moveTo(x + 8, y + 26 + j * 10); g.lineTo(x + 70, y + 44 + j * 10); g.stroke(); } }
  g.fillStyle = K(p, "#2a5a7a", "#0c1830"); g.beginPath(); g.moveTo(330, 620); g.lineTo(520, 690); g.lineTo(520, 740); g.lineTo(330, 680); g.closePath(); g.fill();
  g.save(); g.setTransform(g.getTransform().multiply(new DOMMatrix([1, 0.36, 0, 1, 0, 0]))); g.fillStyle = K(p, "#f4f0e4", "#c8d8e8"); g.font = "800 30px sans-serif"; g.fillText("WAD 7", 380, 547); g.restore();
  g.fillStyle = K(p, "#e8e4d8", "#1a2238"); g.fillRect(330, 900, 26, 50); g.fillStyle = K(p, "#8a3a2c", "#140c18"); g.beginPath(); g.ellipse(410, 1150, 18, 46, 0, 0, TAU); g.fill(); g.fillStyle = K(p, "#2a2420", "#04070d"); g.fillRect(400, 1092, 20, 14);
  for (let k = 0; k < 4; k++) { const x = 30 + k * 105, y = 1200 + x * 0.12; g.fillStyle = K(p, "#5a7aa0", "#0e1a34"); g.beginPath(); g.moveTo(x, y); g.lineTo(x + 90, y + 14); g.lineTo(x + 86, y + 90); g.lineTo(x + 4, y + 80); g.closePath(); g.fill(); g.fillRect(x + 4, y + 90, 88, 18); g.strokeStyle = ink(p); g.lineWidth = 2; g.stroke(); g.strokeStyle = K(p, "#3a3630", "#04070d"); g.lineWidth = 4; g.beginPath(); g.moveTo(x + 10, y + 108); g.lineTo(x + 10, y + 180); g.moveTo(x + 84, y + 120); g.lineTo(x + 84, y + 190); g.stroke(); }
  // right wall: vending machine, a ward door ajar with a drip stand + bed corner, a wheelchair, the wall clock (hands drawn live)
  { g.fillStyle = K(p, "#8a2c24", "#160c18"); g.beginPath(); g.moveTo(1010, 640); g.lineTo(W + PAD, 560); g.lineTo(W + PAD, 1460); g.lineTo(1010, 1330); g.closePath(); g.fill();
    g.fillStyle = K(p, "#e8f0ee", "#22344c"); g.beginPath(); g.moveTo(1030, 700); g.lineTo(1100, 690); g.lineTo(1100, 1120); g.lineTo(1030, 1110); g.closePath(); g.fill();
    for (let k = 0; k < 5; k++) { g.fillStyle = K(p, ["#c84a30", "#3a6aa0", "#e8c040", "#4a8a50", "#d0d0d0"][k], "#1a2238"); for (let j = 0; j < 3; j++) g.fillRect(1038 + j * 20, 720 + k * 76, 14, 40); } }
  { const dx0 = 880, dx1 = 960; g.fillStyle = K(p, "#5a4a34", "#070b15"); g.beginPath(); g.moveTo(dx0, 800); g.lineTo(dx1, 760); g.lineTo(dx1, 1180); g.lineTo(dx0, 1110); g.closePath(); g.fill();
    g.fillStyle = K(p, "#4a5a5a", "#0a1220"); g.beginPath(); g.moveTo(dx0 + 6, 810); g.lineTo(dx1 - 6, 774); g.lineTo(dx1 - 6, 1168); g.lineTo(dx0 + 6, 1104); g.closePath(); g.fill();
    g.strokeStyle = K(p, "#c8ccd0", "#2a3450"); g.lineWidth = 3; g.beginPath(); g.moveTo(920, 1150); g.lineTo(920, 840); g.moveTo(906, 846); g.lineTo(934, 840); g.stroke(); g.fillStyle = K(p, "rgba(230,236,240,0.8)", "#22304c"); g.fillRect(912, 850, 18, 30);
    g.strokeStyle = K(p, "#c8ccd0", "#2a3450"); g.lineWidth = 1; g.beginPath(); g.moveTo(921, 880); g.quadraticCurveTo(940, 980, 952, 1000); g.stroke();
    g.fillStyle = K(p, "#ece8de", "#1c2640"); g.fillRect(930, 1030, 30, 40); g.fillStyle = K(p, "#3a3630", "#04070d"); g.fillRect(dx0 - 30, 1110, 30, 8); }
  { const x = 760, y = 1080; g.strokeStyle = K(p, "#3a3630", "#05080f"); g.lineWidth = 4; g.beginPath(); g.arc(x, y + 60, 40, 0, TAU); g.moveTo(x - 30, y); g.lineTo(x + 30, y); g.lineTo(x + 30, y + 40); g.moveTo(x - 30, y - 60); g.lineTo(x - 30, y + 40); g.lineTo(x + 34, y + 40); g.stroke(); g.beginPath(); g.arc(x + 40, y + 96, 8, 0, TAU); g.stroke(); }
  g.fillStyle = K(p, "#f4f0e4", "#1a2238"); g.beginPath(); g.ellipse(980, 480, 40, 44, 0, 0, TAU); g.fill(); g.strokeStyle = ink(p); g.lineWidth = 4; g.stroke();
  for (let k = 0; k < 12; k++) { const a = (k / 12) * TAU; g.beginPath(); g.moveTo(980 + Math.cos(a) * 32, 480 + Math.sin(a) * 35); g.lineTo(980 + Math.cos(a) * 38, 480 + Math.sin(a) * 41); g.lineWidth = 2; g.stroke(); }
  // far end: double doors with round windows + an exit sign
  g.fillStyle = K(p, "#9aa49a", "#121c2e"); g.fillRect(620, 830, 160, 170); g.strokeStyle = ink(p); g.lineWidth = 2; g.strokeRect(620, 830, 160, 170); g.beginPath(); g.moveTo(700, 830); g.lineTo(700, 1000); g.stroke();
  for (const x of [660, 740]) { g.fillStyle = K(p, "#e8f0ee", "#22344c"); g.beginPath(); g.arc(x, 870, 14, 0, TAU); g.fill(); }
  g.fillStyle = K(p, "#3a8a50", "#0e2418"); g.fillRect(660, 800, 80, 22); g.fillStyle = K(p, "#f4f0e4", "#a8d0b0"); g.font = "700 15px sans-serif"; g.fillText("KELUAR", 672, 817);
  // a mop bucket + yellow wet-floor sign far down, a dustbin
  g.fillStyle = K(p, "#d8b830", "#2a2818"); g.beginPath(); g.moveTo(820, 1060); g.lineTo(840, 1000); g.lineTo(860, 1060); g.closePath(); g.fill(); g.fillStyle = K(p, "#5a7aa0", "#0e1a34"); g.fillRect(500, 1010, 40, 34); g.fillStyle = K(p, "#4a4640", "#060a14"); g.fillRect(320, 1270, 54, 80);
}
function drawDeny(c: C2, p: Pal, _u: number, t: number, L: LayerFn) {
  L(0.85); full(c, p, "dn:corr", (g) => corr(g, p), 1.3);
  // live: clock hands, a faint tube that hums (gentle, no flash), the drip falling in the IV chamber, a moth at the far tube
  { const s = (t * 6) % 360, a = (s / 360) * TAU - Math.PI / 2; c.strokeStyle = ink(p); c.lineWidth = 2; c.beginPath(); c.moveTo(980, 480); c.lineTo(980 + Math.cos(a) * 32, 480 + Math.sin(a) * 34); c.stroke(); c.lineWidth = 4; c.beginPath(); c.moveTo(980, 480); c.lineTo(980 + 20 * Math.cos(-1.1), 480 + 22 * Math.sin(-1.1)); c.moveTo(980, 480); c.lineTo(980 + 26 * Math.cos(0.9), 480 + 28 * Math.sin(0.9)); c.stroke(); }
  { const q = ((t * 0.9) % 1); c.fillStyle = K(p, "rgba(200,220,230,0.9)", "rgba(140,170,210,0.8)"); c.beginPath(); c.arc(921, 884 + q * 12, 1.8, 0, TAU); c.fill(); }
  { const a = t * 1.5; c.fillStyle = K(p, "#4a4032", "#141c2e"); c.beginPath(); c.ellipse(700 + Math.cos(a) * 30, 690 + Math.sin(a * 1.3) * 10, 4, 2.5, 0, 0, TAU); c.fill(); }
  L(1);
  const deny = settle(t, N_NA - 0.1, N_NA + 0.8, 0, 1, 0.05);
  shadowAt(c, p, IBU.x, IBU.y, 110); shadowAt(c, p, BAPA.x, BAPA.y, 120);
  const IH = Math.round(MED * 0.95);
  keluarga(c, p, IBU.x, IBU.y, IH, p.fig, { dir: 1, head: 0.42, gripF: "phone", gripB: "phone", holdAngF: 2.9, torchOn: 0.6, idle: { t, seed: IBU.seed, amount: 0.3 } }, { t, role: "ibu", act: "phone", seed: IBU.seed });
  const JB = keluarga(c, p, BAPA.x, BAPA.y, MED, p.fig, { dir: 1, head: lerp(0.15, 0.02, deny), idle: { t, seed: BAPA.seed, amount: 0.35 } }, { t, role: "bapa", act: deny > 0.25 ? "deny" : "stand", seed: BAPA.seed });
  jset("dn-bapa", t, JB);
  // recorders reaching in from the right edge: two phones (screens on) and a foam mic, gently unsteady
  const rs = [{ x: 1030, y: 830, a: -0.15 }, { x: 1060, y: 960, a: 0.1 }];
  rs.forEach((r, i) => { const dy = 6 * Math.sin(t * 0.8 + i * 2); c.save(); c.translate(r.x + 4 * Math.sin(t * 0.6 + i), r.y + dy); c.rotate(r.a);
    c.fillStyle = K(p, "#2a2420", "#04070d"); c.beginPath(); c.ellipse(60, 30, 80, 34, 0, 0, TAU); c.fill(); c.fillRect(60, 10, 200, 46);
    c.fillStyle = K(p, "#1a1612", "#030508"); c.fillRect(-40, -60, 64, 120); c.fillStyle = K(p, "#e8f0f4", "#9ab4e4"); c.fillRect(-35, -54, 54, 108);
    c.fillStyle = K(p, "#b04030", "#ff5040"); c.beginPath(); c.arc(-8, -40, 5, 0, TAU); c.fill(); c.restore(); });
  { const mx = 1000 + 5 * Math.sin(t * 0.7), my = 1080 + 4 * Math.sin(t * 0.9); c.fillStyle = K(p, "#2a2420", "#04070d"); c.fillRect(mx + 40, my - 10, 200, 20); c.beginPath(); c.ellipse(mx, my, 48, 34, 0, 0, TAU); c.fill(); if (lit(p)) { c.strokeStyle = "rgba(240,236,220,0.3)"; c.lineWidth = 1; for (let k = 0; k < 6; k++) { c.beginPath(); c.arc(mx, my, 10 + k * 6, 2.2, 4); c.stroke(); } } }
  L(1.4); c.save(); c.filter = "blur(9px)"; c.fillStyle = K(p, "#3a3630", "#04070d");
  c.fillRect(-60, 0, 40, H); c.beginPath(); c.ellipse(1060, 1780, 120, 60, 0, 0, TAU); c.fill(); // door frame edge, a passer-by's shoulder at the bottom right
  c.restore(); c.filter = "none";
}
function denyLights(_u: number, t: number): Light[] {
  const ls: Light[] = [];
  for (let k = 0; k < 5; k++) { const f = Math.pow(0.62, k), y = 760 - 920 * f * 0.92; ls.push({ k: "spot", x: VP[0] - 60 * f, y: y + 40, r: 900 * f + 150, i: (k === 2 ? 0.55 + 0.04 * Math.sin(t * 3) : 0.62), col: HOSPITAL }); }
  ls.push({ k: "spot", x: 1050, y: 900, r: 380, i: 0.35, col: COOL }, { k: "spot", x: 430, y: 1000, r: 600, i: 0.35, col: HOSPITAL }, { k: "spot", x: 1000, y: 880, r: 180, i: 0.3, col: PHONE });
  return ls;
}

// =================================================================================================
// 6. QUESTION (45.95-49.35): back on the mountain at night. The same pale flower on the mossy rock, the trail ribbon fluttering,
//    mist, fireflies, crickets. Slow push-in to the flower with a tiny pulse on each heartbeat. Nobody.
// =================================================================================================
const [QUA, QUB] = SHOT_RANGE("question");
const FL = { x: 560, y: 1010, s: 300 };
function quBack(g: C2, p: Pal) {
  g.fillStyle = K(p, "#6e6a60", "#03060d"); g.fillRect(-PAD, -PAD, W + 2 * PAD, H + 2 * PAD);
  stars(g, p, 60, 260, 7);
  trunkRow(g, p, 1000, 16, 22, 501, DF(p, 4)); canopyBand(g, 240, 200, 503, DF(p, 4));
  trunkRow(g, p, 1040, 10, 40, 505, DF(p, 3)); hangers(g, p, -PAD, W + PAD, -PAD, 34, 640, 507, DF(p, 3));
  for (let k = 0; k < 5; k++) treeFern(g, p, -40 + k * 260, 1060, 300 + 80 * hs(k, 3), 510 + k, DF(p, 3));
}
function quMid(g: C2, p: Pal) {
  trunk(g, p, 140, 1100, 120, 521, { butt: 5, fig: true, col: DF(p, 2), epi: true }); trunk(g, p, 960, 1080, 90, 522, { butt: 4, col: DF(p, 2), moss: 0.9 });
  liana(g, p, [140, 260], [960, 380], 280, 5, 523, DF(p, 2)); liana(g, p, [-PAD, 500], [140, 420], 120, 3, 524, DF(p, 2));
  for (let k = 0; k < 4; k++) rattan(g, p, 260 + k * 170, 1080, 220, -2.1 + 0.35 * k, 530 + k, DF(p, 2));
}
function quFore(g: C2, p: Pal) {
  const gg = g.createLinearGradient(0, 1000, 0, H + PAD); gg.addColorStop(0, K(p, "#6e5e42", "#090d18")); gg.addColorStop(1, K(p, "#3e3424", "#03050b")); g.fillStyle = gg; g.fillRect(-PAD, 1060, W + 2 * PAD, H + PAD - 1060);
  broadLeaves(g, p, -PAD, W + PAD, 1070, 1700, 600, 0.8, 2.4, 541); litter(g, p, -PAD, W + PAD, 1080, 1900, 500, 0.8, 2.8, 542);
  rootSteps(g, p, [[120, 1260], [340, 1320], [700, 1360], [920, 1300]], 180, 543);
  // the mossy rock with the flower (same as the hook), pitcher plants and a little moss carpet
  limestone(g, p, FL.x, 1080, 380, 150, 551, { moss: 1 });
  g.fillStyle = K(p, "#6a7440", "#0a1420"); g.beginPath(); g.ellipse(FL.x, 950, 180, 36, 0, Math.PI, TAU); g.fill();
  for (let k = 0; k < 60; k++) { const a = Math.PI + hs(k, 3) * Math.PI, r = Math.sqrt(hs(k, 4)); g.fillStyle = K(p, hs(k, 5) > 0.5 ? "#7e8a50" : "#4e5a30", "#0c1626"); g.beginPath(); g.arc(FL.x + Math.cos(a) * r * 170, 950 + Math.sin(a) * r * 34, 3 + 3 * hs(k, 6), 0, TAU); g.fill(); }
  pitcher(g, p, FL.x + 150, 1000, 1.6, 552); pitcher(g, p, FL.x - 170, 1010, 1.3, 553);
  for (let k = 0; k < 6; k++) fern(g, -40 + k * 230 + 50 * hs(k, 3), 1150 + 60 * hs(k, 4), 120 + 50 * hs(k, 5), 0, 560 + k, LEAF(p, k));
  ginger(g, p, 960, 1180, 170, 571); pandan(g, p, 80, 1160, 160, 572, LEAF(p, 2)); log(g, p, 640, 1290, 340, 24, 573); mushrooms(g, p, 300, 1200, 1.4, 574);
  for (let k = 0; k < 40; k++) tuft(g, hs(k, 581) * (W + 2 * PAD) - PAD, 1110 + hs(k, 582) * 600, 16 + 24 * hs(k, 583), 5, 0.05, LEAF(p, k), k + 600, 1.4);
}
function drawQuestion(c: C2, p: Pal, _u: number, t: number, L: LayerFn) {
  const cr = cricketsOn(t), mi = mist(t), bz = breeze(t);
  L(0.6); full(c, p, "qu:back", (g) => quBack(g, p), 0.7);
  for (let k = 0; k < 18; k++) firefly(c, p, hs(k, 13) * 1080 + 12 * Math.sin(t * 0.4 + k), 640 + hs(k, 14) * 420, t, k + 40, 0.4 + 0.6 * cr);
  fogBand(c, p, 960, 150, 0.6 * mi, t, 2);
  L(0.85); full(c, p, "qu:mid", (g) => quMid(g, p));
  cicada(c, p, 160, 820, 1.3, t, cr); web(c, p, 860, 760, 46, t, 0.8);
  fogBand(c, p, 1080, 80, 0.45 * mi, t, 5);
  L(1); full(c, p, "qu:fore", (g) => quFore(g, p));
  // the ribbon on a twig at the left, the flower, dew drops, a moth, fireflies near the rock
  twig(c, p, [130, 780], [290, 760], 4); ribbon(c, p, 250, 766, 120, t, 3, 0.5 + 0.5 * bz);
  bunga(c, p, FL.x, 950, FL.s, { t, seed: 7, open: 1 });
  for (let k = 0; k < 4; k++) { const q = ((t * 0.25 + k * 0.31) % 1); c.fillStyle = K(p, `rgba(255,252,240,${0.8 * (1 - q)})`, `rgba(170,190,230,${0.7 * (1 - q)})`); c.beginPath(); c.arc(FL.x - 120 + k * 80, 952 + 2 * Math.sin(k), 2.2, 0, TAU); c.fill(); }
  { const a = t * 1.1; moth(c, p, FL.x + 90 + Math.cos(a) * 50, 700 + Math.sin(a * 1.4) * 30, 0.7, t, 4); }
  for (let k = 0; k < 6; k++) firefly(c, p, FL.x - 260 + hs(k, 21) * 520 + 14 * Math.sin(t * 0.5 + k), 860 + hs(k, 22) * 160, t, k + 70, cr);
  frog(c, p, 860, 1300, 0.8, t, 5, cr); leech(c, p, 230, 1150, 1.1, t, 4);
  fogBand(c, p, 1250, 70, 0.35 * mi, t, 7);
  L(1.3); full(c, p, "qu:near", (g) => nearGround(g, p, 1420, 741));
  for (let k = 0; k < 5; k++) firefly(c, p, 100 + hs(k, 61) * 880 + 20 * Math.sin(t * 0.4 + k), 1460 + hs(k, 62) * 240, t, k + 90, cr);
  L(1.6); c.save(); c.filter = "blur(8px)"; const fc = K(p, "#120b08", "#02040a");
  leafSpray(c, -30, 1720, 3.2, -0.45, Math.sin(t * 0.7) * bz, 17, fc); leafSpray(c, 1110, 1660, 3.2, -2.6, Math.sin(t * 0.6) * bz, 18, fc); leafSpray(c, 1120, 120, 2.8, 2.4, Math.sin(t * 0.5) * bz, 19, fc);
  c.restore(); c.filter = "none";
}
function questionLights(_u: number, t: number): Light[] {
  return [
    { k: "spot", x: 760, y: 120, r: 1100, i: 0.18, col: MOON }, { k: "spot", x: FL.x, y: 820, r: 360, i: 0.42 + 0.08 * heartPulse(t), col: MOON },
    cone([820, -160], [FL.x, 900], 140, 0.28, MOON, 0.6), { k: "spot", x: 250, y: 800, r: 200, i: 0.15, col: MOON }, { k: "spot", x: 540, y: 1550, r: 700, i: 0.12, col: MOON },
  ];
}

// ================================================================= assembly
const [ENA, ENB] = SHOT_RANGE("end");
export const SHOTS_B: Shot[] = [
  { name: "days", a: DYA, b: DYB, draw: drawDays, lights: daysLights, dust: 0.4,
    amb: (_u, t) => [0.1, 0.24, 0.2][dSec(t)],
    cam: cuts([{ a: DYA, z0: 1.12, z1: 1.18, cx0: 520, cy0: 900, cx1: 580, cy1: 910 }, { a: D3, z0: 1.1, z1: 1.16, cx0: 520, cy0: 960, cy1: 940 }, { a: D6, z0: 1.12, z1: 1.16, cx0: 560, cy0: 900, cx1: 540 }], DYB) },
  { name: "cry", a: CRA, b: CRB, draw: drawCry, lights: cryLights, dust: 0.6,
    amb: () => 0.2,
    cam: cuts([{ a: CRA, z0: 1.08, z1: 1.14, cx0: 520, cy0: 900, cx1: 540, cy1: 890 }, { a: C_MED, z0: 1.1, z1: 1.14, cx0: 560, cy0: 980 }, { a: C_TO, z0: 1.12, z1: 1.16, cx0: 580, cy0: 900, cx1: 620, cy1: 820 }], CRB) },
  { name: "found", a: FOA, b: FOB, draw: drawFound, lights: foundLights, dust: 0.5,
    amb: (_u, t) => (t < F_TR ? 0.14 : t < F_LM ? 0.22 : 0.16),
    cam: cuts([{ a: FOA, z0: 1.18, z1: 1.12, cx0: 620, cy0: 900, cx1: 600, cy1: 950 }, { a: F_TR, z0: 1.3, z1: 1.05, cx0: 380, cy0: 1000, cx1: 540, cy1: 960 }, { a: F_LM, z0: 1.06, z1: 1.1, cx0: 560, cy0: 920 }], FOB) },
  { name: "rumour", a: RUA, b: RUB, draw: drawRumour, lights: rumourLights, tint: "red", dust: 0.2,
    amb: (_u, t) => 0.14 + 0.06 * smokeIn(t),
    cam: (_u, t) => ({ z: move(t, RUA, RUB, 1.06, 1.14), cx: 540, cy: move(t, RUA, RUB, 940, 920), rot: 0.004 * Math.sin(t * 0.3) * smokeIn(t) }) },
  { name: "deny", a: DNA, b: DNB, draw: drawDeny, lights: denyLights, dust: 0.15,
    amb: () => 0.26,
    cam: cuts([{ a: DNA, z0: 1.06, z1: 1.1, cx0: 520, cy0: 1000, cx1: 540, cy1: 990 }, { a: N_TP, z0: 1.3, z1: 1.36, cx0: 600, cy0: 1000, cy1: 980 }], DNB) },
  { name: "question", a: QUA, b: QUB, draw: drawQuestion, lights: questionLights, dust: 0.3,
    amb: () => 0.1,
    cam: (_u, t) => ({ z: move(t, QUA, QUB, 1.05, 1.2) + 0.008 * heartPulse(t), cx: move(t, QUA, QUB, 540, FL.x), cy: move(t, QUA, QUB, 960, 900), rot: 0 }) },
  { name: "end", a: ENA, b: ENB, draw: (c) => { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = "#000"; c.fillRect(0, 0, W, H); c.restore(); }, lights: () => [], amb: () => 0, cam: () => ({ z: 1.04, cx: 540, cy: 960, rot: 0 }) },
];
void TARP; void H;
