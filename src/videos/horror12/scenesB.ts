// Horror12 "Kari Ayam" shots B: emerge, near, invite, fear, question, end (true story, documentary; calm, smooth, synced).
// Two passes (dark navy / lit woodcut paper) x light map. Static scenery is painted ONCE per pass (and per resolution) into module-level
// offscreen canvases (2 most recent shot groups kept); only living details are drawn per frame. Deterministic: hash() seeds only.
// Times only via CUE / SHOT_RANGE / breathPhase / heartPulse / cricketsOn / mist. People from ./cast (sizes via sizeFor).
// The "man and woman" Mak Yah described are NEVER drawn (no figure, no shadow): the eerie device is the EMPTY room: two empty chairs
// pulled back, two plates of kari ayam steaming, a folded mattress "like a hotel bed", nobody there.
import { C2, Pal } from "../horror1/paint";
import {
  Shot, Light, RGB, SHOT_RANGE, CUE, W, H, TORCH, DAWN, BEACON, WARM, MOON, NOON,
  move, settle, breathPhase, heartPulse, cricketsOn, breeze, flick, mist, win,
} from "./types";
import { lit, fogBand, hash, clamp, lerp, cuts } from "./kit";
import { makcik, penduduk, penyelamat, sizeFor, kariTable, enamelPlate, frameFingers, MAKCIK_FRAME, walkDistance } from "./cast";
import { FONTS } from "../shared/typography";
import * as SA from "./scenesA";

const TAU = Math.PI * 2;
type P2 = [number, number];
type LayerFn = (d: number) => void;
const K = (p: Pal, l: string, d: string) => (lit(p) ? l : d);
const ink = (p: Pal) => (lit(p) ? p.ink : "#04070d");
const hs = (i: number, s = 0) => hash(i * 12.9898 + s * 78.233);
const PAD = 160;
const ELDER = sizeFor("elder", "wide"), ADULT = sizeFor("adult", "wide");
const LAMP: RGB = [255, 190, 120], FEST: RGB = [255, 196, 120];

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
const DF = (p: Pal, k: number) => lit(p) ? ["#1c160e", "#3a3324", "#5e5644", "#837c68", "#a9a28c"][k] : ["#03050a", "#060a13", "#0a101d", "#0e1628", "#131d33"][k];
const LEAF = (p: Pal, k = 0) => K(p, ["#3e4628", "#4e5832", "#2e361e", "#5a6038"][k % 4], ["#050a13", "#07101c", "#040810", "#091222"][k % 4]);
const shadowAt = (c: C2, p: Pal, x: number, y: number, w: number, h = w * 0.14) => { c.fillStyle = K(p, "rgba(40,24,12,0.32)", "rgba(0,0,0,0.45)"); c.beginPath(); c.ellipse(x, y + 1, w, h, 0, 0, TAU); c.fill(); };
const cone = (o: P2, aim: P2, w: number, i: number, col: RGB = TORCH, beam = 0.7): Light => ({ k: "cone", ox: o[0], oy: o[1], tx: aim[0], ty: aim[1], w, r: w * 1.3, i, col, beam });
const spot = (x: number, y: number, r: number, i: number, col: RGB): Light => ({ k: "spot", x, y, r, i, col });

// ================================================================= plants + small life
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
/** oil palm: thick trunk covered in old frond-base "boots" (diamond stubs) with ferns in them, a crown of long arching fronds,
 *  a dark fruit bunch tucked under the crown. sway = live wind offset (rad) */
function oilPalm(g: C2, p: Pal, x: number, yb: number, h: number, seed: number, col: string, o: { sway?: number; fruit?: boolean; detail?: boolean } = {}) {
  const lean = (hs(seed, 1) - 0.5) * 0.08, tx = x + lean * h, ty = yb - h, tw = Math.max(6, h * 0.075);
  g.fillStyle = col; g.beginPath(); g.moveTo(x - tw * 0.62, yb); g.quadraticCurveTo(x - tw * 0.5 + lean * h * 0.4, yb - h * 0.5, tx - tw * 0.45, ty); g.lineTo(tx + tw * 0.45, ty); g.quadraticCurveTo(x + tw * 0.5 + lean * h * 0.4, yb - h * 0.5, x + tw * 0.62, yb); g.closePath(); g.fill();
  if (o.detail !== false) { // frond-base boots: short upward stubs in a lattice
    g.strokeStyle = K(p, "rgba(30,24,14,0.6)", "rgba(0,0,0,0.5)"); g.lineWidth = Math.max(1, tw * 0.09);
    for (let k = 0; k < 14; k++) { const f = (k + 0.5) / 14, yy = lerp(yb - h * 0.04, ty, f), xx = lerp(x, tx, f), sd = k % 2 ? 1 : -1; g.beginPath(); g.moveTo(xx - sd * tw * 0.4, yy + tw * 0.3); g.lineTo(xx + sd * tw * 0.55, yy - tw * 0.25); g.stroke(); }
    if (lit(p)) { g.strokeStyle = "rgba(240,232,206,0.25)"; g.lineWidth = 1; for (let k = 0; k < 12; k++) { const f = (k + 0.3) / 12; g.beginPath(); g.moveTo(lerp(x, tx, f) - tw * 0.3, lerp(yb, ty, f)); g.lineTo(lerp(x, tx, f) + tw * 0.1, lerp(yb, ty, f) - tw * 0.3); g.stroke(); } }
    for (let k = 0; k < 3; k++) { const f = 0.25 + 0.22 * k + 0.1 * hs(k, seed + 3); fern(g, lerp(x, tx, f) + (k % 2 ? tw * 0.4 : -tw * 0.4), lerp(yb, ty, f), h * 0.08, 0, seed + 30 + k, K(p, "#4e5a30", "#08101c")); }
  }
  const sw = o.sway ?? 0;
  for (let k = 0; k < 16; k++) { const a = -Math.PI / 2 + (k / 15 - 0.5) * 3.9 + 0.05 * sw * Math.sin(seed + k * 1.7) + (hs(k, seed + 5) - 0.5) * 0.15; frond(g, tx, ty, h * (0.5 + 0.14 * hs(k, seed)), a, 0.85, seed * 17 + k, col, { lf: 0.17, lw: Math.max(1, h * 0.01) }); }
  if (o.fruit !== false) { g.fillStyle = K(p, "#6a2a18", "#0a0d18"); g.beginPath(); g.ellipse(tx + tw * 0.4, ty + h * 0.04, h * 0.045, h * 0.035, 0, 0, TAU); g.fill(); if (lit(p)) { g.fillStyle = "rgba(200,90,40,0.6)"; for (let k = 0; k < 9; k++) { g.beginPath(); g.arc(tx + tw * 0.4 + (hs(k, seed + 9) - 0.5) * h * 0.07, ty + h * 0.04 + (hs(k, seed + 10) - 0.5) * h * 0.05, Math.max(1, h * 0.007), 0, TAU); g.fill(); } } }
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
function rings(c: C2, p: Pal, x: number, y: number, t: number, per: number, seed: number, s = 1) {
  const q = ((t + seed * 1.3) % per) / per; c.strokeStyle = K(p, `rgba(250,246,232,${0.6 * (1 - q)})`, `rgba(140,160,200,${0.45 * (1 - q)})`); c.lineWidth = 1;
  c.beginPath(); c.ellipse(x, y, (3 + q * 26) * s, (1 + q * 5) * s, 0, 0, TAU); c.stroke();
}
function web(c: C2, p: Pal, x: number, y: number, r: number, t: number, glint: number, a0 = 0) {
  c.strokeStyle = K(p, `rgba(250,246,232,${0.5 * glint})`, `rgba(150,170,205,${0.3 * glint})`); c.lineWidth = 0.9;
  const sw = 0.02 * Math.sin(t * 0.9);
  c.beginPath(); for (let k = 0; k < 7; k++) { const a = a0 + (k / 6) * Math.PI * 0.5 + sw; c.moveTo(x, y); c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); }
  for (let ring = 1; ring < 6; ring++) { const rr = (ring / 6) * r; for (let k = 0; k <= 6; k++) { const a = a0 + (k / 6) * Math.PI * 0.5 + sw, px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr + 2 * Math.sin(k + ring); k ? c.lineTo(px, py) : c.moveTo(px, py); } }
  c.stroke();
}
function gecko(c: C2, p: Pal, x: number, y: number, s: number, ang: number, t: number) {
  c.save(); c.translate(x, y); c.rotate(ang); c.fillStyle = K(p, "#8a8266", "#141c2e"); c.strokeStyle = c.fillStyle; c.lineWidth = 2.4 * s;
  c.beginPath(); c.ellipse(0, 0, 14 * s, 4 * s, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(15 * s, 0, 5 * s, 3.5 * s, 0, 0, TAU); c.fill();
  const tw = Math.sin(t * 2.1) * 3 * s; c.beginPath(); c.moveTo(-12 * s, 0); c.quadraticCurveTo(-22 * s, tw, -30 * s, tw * 1.6); c.stroke();
  c.lineWidth = 1.6 * s; for (const [lx, sd] of [[8, 1], [8, -1], [-8, 1], [-8, -1]] as const) { c.beginPath(); c.moveTo(lx * s, 0); c.lineTo((lx + 4) * s, sd * 8 * s); c.stroke(); }
  c.restore();
}
function moth(c: C2, p: Pal, x: number, y: number, s: number, flap: number) {
  const f = 0.5 + 0.5 * Math.sin(flap); c.fillStyle = K(p, "#b8ac8c", "#1a2236");
  for (const sd of [-1, 1]) { c.beginPath(); c.ellipse(x + sd * 6 * s, y, 7 * s, (3 + 4 * f) * s, sd * 0.4, 0, TAU); c.fill(); }
  c.fillStyle = ink(p); c.fillRect(x - 1.2 * s, y - 4 * s, 2.4 * s, 9 * s);
}
function ant(c: C2, p: Pal, x0: number, y0: number, x1: number, y1: number, n: number, t: number, seed: number) {
  c.fillStyle = ink(p); for (let k = 0; k < n; k++) { const f = ((t * 0.06 + k / n + hs(k, seed) * 0.03) % 1), x = lerp(x0, x1, f), y = lerp(y0, y1, f) + Math.sin(f * 30) * 2; c.fillRect(x - 1.5, y - 1, 3, 2); }
}
/** rising steam: soft sinuous wisps, deterministic in t (a = strength) */
function steam(c: C2, p: Pal, x: number, y: number, w: number, h: number, t: number, seed: number, a = 1) {
  c.lineCap = "round";
  for (let k = 0; k < 4; k++) {
    const ph = (t * 0.32 + k / 4 + hs(k, seed) * 0.2) % 1, ox = x + (hs(k, seed + 1) - 0.5) * w;
    const y0 = y - ph * h * 0.35, al = a * Math.sin(Math.PI * Math.min(1, ph * 1.4)) * 0.5;
    if (al < 0.02) continue;
    c.strokeStyle = K(p, `rgba(252,248,238,${al})`, `rgba(190,200,225,${al * 0.7})`); c.lineWidth = w * (0.12 + 0.18 * ph);
    c.beginPath();
    for (let j = 0; j <= 14; j++) { const q = j / 14, yy = y0 - q * h * 0.7, xx = ox + Math.sin(q * 5 + t * 1.3 + k * 2 + seed) * w * 0.25 * (0.3 + q); j ? c.lineTo(xx, yy) : c.moveTo(xx, yy); }
    c.stroke();
  }
}
function label(c: C2, txt: string, x: number, y: number, a: number, size = 28, col = "#f4ecda", bg = "rgba(10,8,6,0.78)") {
  if (a <= 0.01) return;
  c.save(); c.globalAlpha *= clamp(a); c.font = `600 ${size}px "${FONTS.LABEL}", monospace`; c.textAlign = "center"; c.textBaseline = "middle";
  const w = c.measureText(txt).width + size * 0.9; c.fillStyle = bg; c.fillRect(x - w / 2, y - size * 0.8, w, size * 1.6);
  c.fillStyle = "#c4121a"; c.fillRect(x - w / 2, y - size * 0.8, 6, size * 1.6);
  c.fillStyle = col; c.fillText(txt, x + 3, y + 1); c.restore();
}

// ================================================================= office lama kit
const PLAST = (p: Pal, k = 0) => K(p, ["#cfc6a4", "#bdb594", "#d8d0b2"][k % 3], ["#101726", "#0e1422", "#121a2a"][k % 3]);
function cracks(g: C2, p: Pal, x0: number, y0: number, w: number, h: number, n: number, seed: number, lw = 1.4) {
  g.strokeStyle = K(p, "rgba(40,30,20,0.6)", "rgba(0,0,0,0.6)"); g.lineWidth = lw;
  for (let k = 0; k < n; k++) { let cx = x0 + hs(k, seed) * w, cy = y0 + hs(k, seed + 1) * h; g.beginPath(); g.moveTo(cx, cy); for (let j = 0; j < 6; j++) { cx += (hs(j + k * 7, seed + 2) - 0.5) * 30; cy += 8 + 12 * hs(j + k, seed + 3); g.lineTo(cx, cy); } g.stroke(); }
}
/** peeling paint patches (exposed brick lines) + damp stains */
function peel(g: C2, p: Pal, x0: number, y0: number, w: number, h: number, n: number, seed: number, s = 1) {
  for (let k = 0; k < n; k++) {
    const px = x0 + hs(k, seed) * w, py = y0 + hs(k, seed + 1) * h, rw = (24 + 50 * hs(k, seed + 2)) * s, rh = (14 + 30 * hs(k, seed + 3)) * s;
    g.fillStyle = K(p, "#a8784e", "#0b0f1a"); g.beginPath();
    for (let j = 0; j <= 9; j++) { const a = (j / 9) * TAU, rr = 0.75 + 0.35 * hs(j, seed + k); j ? g.lineTo(px + Math.cos(a) * rw * rr, py + Math.sin(a) * rh * rr) : g.moveTo(px + Math.cos(a) * rw * rr, py + Math.sin(a) * rh * rr); }
    g.closePath(); g.fill(); g.strokeStyle = ink(p); g.lineWidth = 1; g.stroke();
    if (lit(p)) { g.save(); g.clip(); g.strokeStyle = "rgba(90,50,30,0.6)"; for (let yy = py - rh; yy < py + rh; yy += 9 * s) { g.beginPath(); g.moveTo(px - rw, yy); g.lineTo(px + rw, yy); g.stroke(); } g.restore(); }
  }
  for (let k = 0; k < n; k++) { const sx = x0 + hs(k, seed + 7) * w, gr = g.createLinearGradient(0, y0, 0, y0 + h * 0.6); gr.addColorStop(0, K(p, "rgba(90,80,50,0.35)", "rgba(0,0,0,0.3)")); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(sx, y0, 20 + 40 * hs(k, seed + 8), h * 0.6); }
}
function louvre(g: C2, p: Pal, x: number, y: number, w: number, h: number, seed: number, outside?: (g: C2) => void) {
  g.fillStyle = K(p, "#2a2418", "#020409"); g.fillRect(x, y, w, h);
  if (outside) { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); outside(g); g.restore(); }
  g.strokeStyle = K(p, "#6a5838", "#0b1120"); g.lineWidth = Math.max(4, w * 0.03); g.strokeRect(x, y, w, h);
  g.beginPath(); g.moveTo(x + w / 2, y); g.lineTo(x + w / 2, y + h); g.stroke();
  // broken glass louvres: some missing, some cracked, tilted
  const n = Math.max(5, Math.round(h / 34));
  for (let k = 1; k < n; k++) for (const sd of [0, 1]) {
    if (hs(k * 2 + sd, seed) < 0.38) continue; // missing
    const yy = y + (k / n) * h, x0 = x + sd * w / 2 + 6, x1 = x + (sd + 1) * w / 2 - 6, tilt = (hs(k, seed + sd + 3) - 0.3) * 10;
    g.fillStyle = K(p, "rgba(200,206,190,0.55)", "rgba(40,60,90,0.5)"); g.beginPath(); g.moveTo(x0, yy); g.lineTo(x1, yy - tilt); g.lineTo(x1, yy - tilt - 10); g.lineTo(x0, yy - 10); g.closePath(); g.fill();
    g.strokeStyle = ink(p); g.lineWidth = 1; g.stroke();
    if (hs(k, seed + 9) > 0.6) { g.beginPath(); g.moveTo(lerp(x0, x1, 0.3), yy - 10); g.lineTo(lerp(x0, x1, 0.5), yy - 2); g.lineTo(lerp(x0, x1, 0.62), yy - 9); g.stroke(); }
  }
}
function creeper(g: C2, p: Pal, x: number, y: number, len: number, seed: number, dir = 1) {
  const col = K(p, "#4a5a2a", "#07101c"); g.strokeStyle = col; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y);
  let cx = x, cy = y; const pts: P2[] = [];
  for (let k = 0; k < 10; k++) { cx += (hs(k, seed) - 0.5) * 24 + dir * 3; cy += len / 10; g.lineTo(cx, cy); pts.push([cx, cy]); }
  g.stroke(); g.fillStyle = col;
  for (const [i, q] of pts.entries()) for (const sd of [-1, 1]) { const a = sd * 0.9 + (hs(i, seed + sd) - 0.5); g.beginPath(); g.ellipse(q[0] + Math.cos(a) * 9, q[1] + Math.sin(a) * 5, 9, 5, a, 0, TAU); g.fill(); }
}
function drum(g: C2, p: Pal, x: number, yb: number, s: number) {
  g.fillStyle = K(p, "#7a4a2a", "#0c1120"); g.fillRect(x - 26 * s, yb - 80 * s, 52 * s, 80 * s);
  g.strokeStyle = ink(p); g.lineWidth = 1.5; g.strokeRect(x - 26 * s, yb - 80 * s, 52 * s, 80 * s);
  g.beginPath(); g.moveTo(x - 26 * s, yb - 54 * s); g.lineTo(x + 26 * s, yb - 54 * s); g.moveTo(x - 26 * s, yb - 26 * s); g.lineTo(x + 26 * s, yb - 26 * s); g.stroke();
  g.fillStyle = K(p, "rgba(150,70,30,0.6)", "rgba(20,10,10,0.5)"); for (let k = 0; k < 6; k++) g.fillRect(x - 24 * s + hs(k, 51) * 44 * s, yb - 78 * s + hs(k, 52) * 60 * s, 8 * s, 14 * s);
}
function bicycle(g: C2, p: Pal, x: number, yb: number, s: number) {
  g.strokeStyle = K(p, "#4a3a2a", "#070b15"); g.lineWidth = 2.5 * s;
  for (const wx of [-34, 34]) { g.beginPath(); g.arc(x + wx * s, yb - 24 * s, 24 * s, 0, TAU); g.stroke(); }
  g.beginPath(); g.moveTo(x - 34 * s, yb - 24 * s); g.lineTo(x - 6 * s, yb - 52 * s); g.lineTo(x + 22 * s, yb - 52 * s); g.lineTo(x + 34 * s, yb - 24 * s); g.moveTo(x - 6 * s, yb - 52 * s); g.lineTo(x, yb - 24 * s); g.lineTo(x - 34 * s, yb - 24 * s);
  g.moveTo(x + 22 * s, yb - 52 * s); g.lineTo(x + 26 * s, yb - 66 * s); g.lineTo(x + 38 * s, yb - 68 * s); g.moveTo(x - 6 * s, yb - 52 * s); g.lineTo(x - 10 * s, yb - 62 * s); g.stroke();
  g.fillStyle = g.strokeStyle; g.fillRect(x - 18 * s, yb - 66 * s, 16 * s, 5 * s);
}

// =================================================================================================
// 1. EMERGE (22.3-29.05): a) [esok] morning mist: the abandoned single-storey "office lama" deep in the oil palms, a pond with lotus
//    and still water, an egret; b) [bangunan] closer: the doorway: Mak Yah steps out of the dark into daylight (emerge act, squinting);
//    c) [office] over a villager's shoulder: he stops and points: the small figure at the doorway far ahead.
const [EMA, EMB] = SHOT_RANGE("emerge");
const E_BA = CUE("bangunan"), E_OF = CUE("office");
const OF = { x: 560, yb: 1010, w: 700, h: 210 }, DOOR = { x: 640, w: 64, h: 150 };
function emBack(g: C2, p: Pal) {
  const sky = g.createLinearGradient(0, -PAD, 0, 1000); sky.addColorStop(0, K(p, "#c8c2b0", "#0e1526")); sky.addColorStop(1, K(p, "#e6decb", "#1c2438"));
  g.fillStyle = sky; g.fillRect(-PAD, -PAD, W + 2 * PAD, H + 2 * PAD);
  g.fillStyle = K(p, "rgba(255,250,236,0.6)", "rgba(60,70,100,0.25)"); g.beginPath(); g.arc(860, 420, 60, 0, TAU); g.fill(); // pale sun in mist
  for (let k = 0; k < 14; k++) oilPalm(g, p, -100 + k * 95 + 30 * hs(k, 101), 900, 300 + 80 * hs(k, 102), 103 + k, DF(p, 4), { detail: false, fruit: false });
  g.fillStyle = DF(p, 4); g.fillRect(-PAD, 895, W + 2 * PAD, 200);
  for (let k = 0; k < 10; k++) oilPalm(g, p, -80 + k * 130 + 40 * hs(k, 111), 960, 420 + 90 * hs(k, 112), 113 + k, DF(p, 3), { fruit: false });
}
function office(g: C2, p: Pal) {
  const { x, yb, w, h } = OF, x0 = x - w / 2, x1 = x + w / 2, top = yb - h;
  // ground: laterite clearing + grass
  g.fillStyle = K(p, "#8a7650", "#0a0f1b"); g.fillRect(-PAD, yb - 6, W + 2 * PAD, H);
  g.fillStyle = K(p, "#6a6a3c", "#08101a"); for (let k = 0; k < 40; k++) { g.beginPath(); g.ellipse(hs(k, 121) * (W + 2 * PAD) - PAD, yb + 10 + hs(k, 122) * 200, 40 + 50 * hs(k, 123), 8 + 6 * hs(k, 124), 0, 0, TAU); g.fill(); }
  // walls
  g.fillStyle = PLAST(p); g.fillRect(x0, top, w, h); g.strokeStyle = ink(p); g.lineWidth = 2.5; g.strokeRect(x0, top, w, h);
  g.fillStyle = K(p, "#8e7a5a", "#0a0e19"); g.fillRect(x0, yb - 26, w, 26); // dado / plinth
  peel(g, p, x0 + 10, top + 20, w - 20, h - 60, 9, 131, 0.7); cracks(g, p, x0, top, w, h - 30, 7, 132, 1.2);
  // door (dark) + louvre windows
  g.fillStyle = K(p, "#1a140c", "#010204"); g.fillRect(DOOR.x - DOOR.w / 2, yb - DOOR.h, DOOR.w, DOOR.h);
  g.save(); g.fillStyle = K(p, "#5a4630", "#070b15"); g.translate(DOOR.x - DOOR.w / 2, yb - DOOR.h); g.transform(1, 0.12, 0, 1, 0, 0); g.fillRect(-26, 0, 26, DOOR.h - 6); g.restore(); // door leaf hanging open
  g.strokeStyle = ink(p); g.lineWidth = 2; g.strokeRect(DOOR.x - DOOR.w / 2, yb - DOOR.h, DOOR.w, DOOR.h);
  for (const wx of [x0 + 60, x0 + 200, x0 + 340, x1 - 140]) louvre(g, p, wx, top + 50, 80, 90, 133 + wx);
  // faded blank notice board
  g.fillStyle = K(p, "#a89a78", "#141c2c"); g.fillRect(DOOR.x + 50, top + 60, 60, 40); g.strokeStyle = ink(p); g.lineWidth = 1.2; g.strokeRect(DOOR.x + 50, top + 60, 60, 40);
  // roof: low-pitched zinc, rusty, sagging, one sheet lifted
  g.fillStyle = K(p, "#8a8678", "#121a2a"); g.beginPath(); g.moveTo(x0 - 40, top + 8); g.lineTo(x0 + 30, top - 90); g.lineTo(x1 - 30, top - 96); g.lineTo(x1 + 40, top + 6); g.closePath(); g.fill(); g.strokeStyle = ink(p); g.lineWidth = 2.5; g.stroke();
  g.save(); g.clip();
  if (lit(p)) { g.strokeStyle = "rgba(40,36,30,0.35)"; g.lineWidth = 1; for (let k = 0; k < 70; k++) { const f = k / 70; g.beginPath(); g.moveTo(lerp(x0 - 40, x1 + 40, f), top + 8); g.lineTo(lerp(x0 + 30, x1 - 30, f), top - 94); g.stroke(); } }
  g.fillStyle = K(p, "rgba(140,70,34,0.4)", "rgba(30,14,10,0.5)"); for (let k = 0; k < 34; k++) g.fillRect(x0 - 30 + hs(k, 141) * (w + 60), top - 92 + hs(k, 142) * 40, 3 + 6 * hs(k, 143), 30 + 60 * hs(k, 144));
  g.restore();
  g.fillStyle = K(p, "#9a968a", "#161e30"); g.beginPath(); g.moveTo(x1 - 160, top - 92); g.lineTo(x1 - 60, top - 112); g.lineTo(x1 - 50, top - 84); g.lineTo(x1 - 150, top - 72); g.closePath(); g.fill(); g.strokeStyle = ink(p); g.lineWidth = 1.5; g.stroke();
  // fallen gutter, creepers over the wall, a fern on the roof, moss line
  g.strokeStyle = K(p, "#5a5448", "#0a0f1b"); g.lineWidth = 5; g.beginPath(); g.moveTo(x0 - 30, top + 10); g.lineTo(x0 + 200, top + 4); g.lineTo(x0 + 260, top + 60); g.stroke();
  for (let k = 0; k < 7; k++) creeper(g, p, x0 + 20 + k * 100 + 40 * hs(k, 151), top + 4, 60 + 120 * hs(k, 152), 153 + k, k % 2 ? 1 : -1);
  fern(g, x0 + 120, top - 60, 50, 0, 155, K(p, "#4e5a30", "#08101c")); fern(g, x1 - 220, top - 80, 40, 0, 156, K(p, "#4e5a30", "#08101c"));
  for (let k = 0; k < 30; k++) tuft(g, x0 - 60 + hs(k, 157) * (w + 120), yb + 2, 30 + 40 * hs(k, 158), 6, 0.05, LEAF(p, k), 159 + k, 2);
  drum(g, p, x0 + 40, yb + 6, 0.8); bicycle(g, p, x1 - 60, yb + 8, 0.9);
  // concrete step at the door
  g.fillStyle = K(p, "#a8a290", "#141c2c"); g.fillRect(DOOR.x - 50, yb - 4, 100, 12); g.strokeStyle = ink(p); g.lineWidth = 1.2; g.strokeRect(DOOR.x - 50, yb - 4, 100, 12);
}
const POND = { x: 260, y: 1320, w: 330, h: 90 };
function emNear(g: C2, p: Pal) {
  // harvesting path to the door, loose fruitlets, mid palms at the sides
  g.fillStyle = K(p, "#a08458", "#0c1220"); g.beginPath(); g.moveTo(DOOR.x - 40, OF.yb + 6); g.lineTo(DOOR.x + 40, OF.yb + 6); g.lineTo(DOOR.x + 260, H + PAD); g.lineTo(DOOR.x - 120, H + PAD); g.closePath(); g.fill();
  for (let k = 0; k < 60; k++) { g.fillStyle = K(p, hs(k, 161) > 0.5 ? "#8a3a1a" : "#5a2a14", "#0a0d18"); g.beginPath(); g.arc(DOOR.x - 60 + hs(k, 162) * 300 * (1 + hs(k, 163)), OF.yb + 30 + hs(k, 163) * 800, 2 + 5 * hs(k, 163), 0, TAU); g.fill(); }
  // pond: still water reflecting the building, lotus pads
  const { x, y, w, h } = POND;
  g.fillStyle = K(p, "#9aa496", "#0c1424"); g.beginPath(); g.ellipse(x, y, w, h, 0, 0, TAU); g.fill(); g.strokeStyle = ink(p); g.lineWidth = 2; g.stroke();
  g.save(); g.beginPath(); g.ellipse(x, y, w - 6, h - 6, 0, 0, TAU); g.clip();
  g.fillStyle = K(p, "rgba(200,194,170,0.6)", "rgba(20,28,46,0.6)"); g.fillRect(OF.x - OF.w / 2 - 20, y - h, OF.w, 50); // wall reflection
  g.fillStyle = K(p, "rgba(60,60,40,0.45)", "rgba(0,0,0,0.4)"); for (let k = 0; k < 8; k++) g.fillRect(-60 + k * 90, y - h, 8, h * 1.2); // palm trunk reflections
  g.restore();
  for (let k = 0; k < 16; k++) { const lx = x - w * 0.8 + hs(k, 171) * w * 1.6, ly = y - h * 0.6 + hs(k, 172) * h * 1.2; if (((lx - x) / w) ** 2 + ((ly - y) / h) ** 2 > 0.8) continue; const r = 14 + 14 * hs(k, 173); g.fillStyle = K(p, "#5e6e38", "#0a1220"); g.beginPath(); g.ellipse(lx, ly, r, r * 0.38, 0, 0.3, TAU); g.lineTo(lx, ly); g.fill(); g.strokeStyle = ink(p); g.lineWidth = 1; g.stroke(); }
  for (let k = 0; k < 18; k++) tuft(g, x - w - 20 + k * (2 * w + 40) / 17, y - h * 0.8 + Math.abs(k - 8.5) * 4 + (k % 2 ? h * 1.4 : 0), 40 + 30 * hs(k, 174), 7, 0.04, LEAF(p, k), 175 + k, 2);
  // mid palms + near ferns
  oilPalm(g, p, -40, 1230, 820, 181, DF(p, 1)); oilPalm(g, p, 1130, 1260, 880, 182, DF(p, 1));
  for (let k = 0; k < 9; k++) fern(g, -60 + k * 150, 1700 + 50 * hs(k, 183), 220 + 80 * hs(k, 184), 0, 185 + k, LEAF(p, k));
  for (let k = 0; k < 40; k++) tuft(g, hs(k, 186) * (W + 2 * PAD) - PAD, 1450 + hs(k, 187) * 500, 30 + 40 * hs(k, 188), 7, 0.05, LEAF(p, k), 189 + k, 2.2);
}
function lotusLive(c: C2, p: Pal, t: number) {
  const { x, y, h } = POND;
  for (let k = 0; k < 4; k++) { const fx = x - 200 + k * 130, fy = y - h * 0.3 + 30 * hs(k, 191), bob = 1.5 * Math.sin(t * 0.8 + k); c.fillStyle = K(p, "#e8b4b8", "#2a2238"); for (let j = 0; j < 6; j++) { const a = -Math.PI / 2 + (j / 5 - 0.5) * 1.8; c.beginPath(); c.ellipse(fx + Math.cos(a) * 7, fy - 12 + bob + Math.sin(a) * 8, 4, 9, a + Math.PI / 2, 0, TAU); c.fill(); } c.strokeStyle = K(p, "#4e5a30", "#08101c"); c.lineWidth = 2; c.beginPath(); c.moveTo(fx, fy - 6 + bob); c.lineTo(fx, fy + 6); c.stroke(); }
  for (let k = 0; k < 3; k++) rings(c, p, x - 120 + k * 120, y + 20 - k * 14, t, 2.2 + 0.6 * k, k + 3, 1.3);
  // dragonfly hovering + darting
  const dx = x + 80 + 60 * Math.sin(t * 0.7) + 30 * Math.sin(t * 2.1), dy = y - 90 + 20 * Math.sin(t * 1.3);
  c.strokeStyle = ink(p); c.lineWidth = 2; c.beginPath(); c.moveTo(dx - 14, dy); c.lineTo(dx + 10, dy); c.stroke();
  c.fillStyle = K(p, "rgba(240,236,220,0.6)", "rgba(120,140,180,0.4)"); const fl = Math.sin(t * 40) * 3; c.beginPath(); c.ellipse(dx, dy - 5 - fl, 12, 3, -0.3, 0, TAU); c.ellipse(dx, dy + 5 + fl, 12, 3, 0.3, 0, TAU); c.fill();
  // egret standing at the pond edge, slow head dip
  const ex = x + 260, ey = y + 30, dip = Math.pow(Math.max(0, Math.sin(t * 0.5)), 6);
  c.fillStyle = K(p, "#f2ece0", "#28324a"); c.beginPath(); c.ellipse(ex, ey - 46, 20, 11, -0.2, 0, TAU); c.fill();
  c.strokeStyle = c.fillStyle; c.lineWidth = 4; c.beginPath(); c.moveTo(ex + 14, ey - 52); c.quadraticCurveTo(ex + 26, ey - 70 + dip * 20, ex + 20 + dip * 14, ey - 86 + dip * 34); c.stroke();
  c.beginPath(); c.arc(ex + 20 + dip * 14, ey - 88 + dip * 34, 5, 0, TAU); c.fill();
  c.strokeStyle = K(p, "#c8a040", "#3a3424"); c.lineWidth = 2.5; c.beginPath(); c.moveTo(ex + 24 + dip * 14, ey - 88 + dip * 34); c.lineTo(ex + 40 + dip * 18, ey - 84 + dip * 38); c.stroke();
  c.strokeStyle = ink(p); c.lineWidth = 2; c.beginPath(); c.moveTo(ex - 2, ey - 36); c.lineTo(ex - 4, ey); c.moveTo(ex + 6, ey - 36); c.lineTo(ex + 8, ey); c.stroke();
}
// close setup (b): the doorway, big. World coords of this separate composition:
const DC = { x0: 330, x1: 640, top: 520, yb: 1250 }; // door opening
function doorClose(g: C2, p: Pal) {
  const sky = g.createLinearGradient(0, -PAD, 0, 600); sky.addColorStop(0, K(p, "#d0cab8", "#121a2c")); sky.addColorStop(1, K(p, "#e6decb", "#1c2438")); g.fillStyle = sky; g.fillRect(-PAD, -PAD, W + 2 * PAD, 600);
  for (let k = 0; k < 5; k++) oilPalm(g, p, -60 + k * 300, 420, 520, 201 + k, DF(p, 3), { fruit: false });
  // eave + zinc edge
  g.fillStyle = K(p, "#8a8678", "#121a2a"); g.beginPath(); g.moveTo(-PAD, 330); g.lineTo(W + PAD, 300); g.lineTo(W + PAD, 400); g.lineTo(-PAD, 420); g.closePath(); g.fill(); g.strokeStyle = ink(p); g.lineWidth = 3; g.stroke();
  g.fillStyle = K(p, "rgba(150,70,30,0.6)", "rgba(30,14,10,0.6)"); for (let k = 0; k < 18; k++) g.fillRect(-PAD + hs(k, 211) * (W + 2 * PAD), 320 + hs(k, 212) * 60, 14 + 30 * hs(k, 213), 30 + 40 * hs(k, 214));
  g.fillStyle = K(p, "#5a4a34", "#070b15"); g.fillRect(-PAD, 400, W + 2 * PAD, 30);
  // wall
  g.fillStyle = PLAST(p, 1); g.fillRect(-PAD, 430, W + 2 * PAD, DC.yb - 430);
  peel(g, p, -PAD, 470, W + 2 * PAD, 700, 16, 221, 1.4); cracks(g, p, -PAD, 440, W + 2 * PAD, 760, 14, 222, 2);
  g.fillStyle = K(p, "#8e7a5a", "#0a0e19"); g.fillRect(-PAD, DC.yb - 70, W + 2 * PAD, 70);
  // door opening: deep darkness, a faint folded mat inside
  g.fillStyle = K(p, "#140f08", "#010204"); g.fillRect(DC.x0, DC.top, DC.x1 - DC.x0, DC.yb - DC.top);
  g.fillStyle = K(p, "#2a2216", "#03050a"); g.fillRect(DC.x0 + 30, DC.yb - 70, 180, 40);
  g.strokeStyle = K(p, "#5a4630", "#0a0f1b"); g.lineWidth = 18; g.strokeRect(DC.x0, DC.top, DC.x1 - DC.x0, DC.yb - DC.top + 20);
  // door leaf hanging open inward-left, planks, one hinge broken
  g.save(); g.translate(DC.x0, DC.top + 10); g.transform(0.42, 0.1, 0, 1, 0, 0); g.fillStyle = K(p, "#6a5236", "#0a0f1b"); g.fillRect(0, 0, 300, DC.yb - DC.top - 30);
  g.strokeStyle = K(p, "rgba(40,28,14,0.6)", "rgba(0,0,0,0.6)"); g.lineWidth = 2; for (let k = 1; k < 6; k++) { g.beginPath(); g.moveTo(k * 50, 0); g.lineTo(k * 50, DC.yb - DC.top - 30); g.stroke(); } g.restore();
  // window right with louvres, notice board left, termite trail
  louvre(g, p, 760, 560, 300, 330, 231);
  g.fillStyle = K(p, "#a89a78", "#141c2c"); g.fillRect(40, 640, 200, 140); g.strokeStyle = ink(p); g.lineWidth = 2; g.strokeRect(40, 640, 200, 140);
  g.fillStyle = K(p, "#d8d0b8", "#1a2236"); g.save(); g.translate(70, 660); g.rotate(-0.08); g.fillRect(0, 0, 70, 90); g.restore(); g.fillStyle = K(p, "#c0b498", "#161e30"); g.fillRect(150, 670, 60, 50);
  g.strokeStyle = K(p, "#6a5034", "#0c1220"); g.lineWidth = 6; g.beginPath(); g.moveTo(700, DC.yb - 70); for (let k = 0; k < 8; k++) g.lineTo(700 + 12 * Math.sin(k * 1.7), DC.yb - 70 - k * 60); g.stroke();
  // step + ground + creepers
  g.fillStyle = K(p, "#a8a290", "#141c2c"); g.fillRect(DC.x0 - 80, DC.yb, DC.x1 - DC.x0 + 160, 50); g.strokeStyle = ink(p); g.lineWidth = 2; g.strokeRect(DC.x0 - 80, DC.yb, DC.x1 - DC.x0 + 160, 50);
  g.fillStyle = K(p, "#5e6838", "#08101c"); for (let k = 0; k < 8; k++) { g.beginPath(); g.ellipse(DC.x0 - 60 + hs(k, 241) * 420, DC.yb + 46, 20 + 20 * hs(k, 242), 6, 0, 0, TAU); g.fill(); }
  g.fillStyle = K(p, "#8a7650", "#0a0f1b"); g.fillRect(-PAD, DC.yb, DC.x0 - 80 + PAD, 50); g.fillRect(DC.x1 + 80, DC.yb, W, 50); g.fillRect(-PAD, DC.yb + 50, W + 2 * PAD, H);
  g.fillStyle = K(p, "#9aa496", "#0c1424"); g.beginPath(); g.ellipse(820, 1520, 200, 40, 0, 0, TAU); g.fill(); g.strokeStyle = ink(p); g.lineWidth = 2; g.stroke(); // puddle
  g.fillStyle = K(p, "rgba(200,194,170,0.6)", "rgba(20,28,46,0.6)"); g.fillRect(700, 1490, 240, 14);
  for (let k = 0; k < 70; k++) { g.fillStyle = K(p, hs(k, 251) > 0.5 ? "#8a3a1a" : "#5a2a14", "#0a0d18"); g.beginPath(); g.arc(hs(k, 252) * W, DC.yb + 70 + hs(k, 253) * 600, 3 + 6 * hs(k, 253), 0, TAU); g.fill(); } // loose palm fruitlets
  drum(g, p, 120, 1420, 1.8); bicycle(g, p, 960, 1330, 1.6);
  for (let k = 0; k < 9; k++) creeper(g, p, -100 + k * 150, 420, 160 + 260 * hs(k, 243), 244 + k, k % 2 ? 1 : -1);
  for (let k = 0; k < 50; k++) tuft(g, hs(k, 245) * (W + 2 * PAD) - PAD, DC.yb + 60 + hs(k, 246) * 600, 40 + 60 * hs(k, 247), 7, 0.05, LEAF(p, k), 248 + k, 2.4);
  for (let k = 0; k < 6; k++) fern(g, -80 + k * 230, 1820 + 30 * hs(k, 249), 300, 0, 250 + k, LEAF(p, k));
}
function drawEmerge(c: C2, p: Pal, _u: number, t: number, L: LayerFn) {
  const mi = mist(t), bz = breeze(t);
  if (t >= E_BA && t < E_OF) { // (b) doorway close
    L(1); full(c, p, "em:door", (g) => doorClose(g, p));
    for (let k = 0; k < 3; k++) bird(c, p, 100 + ((t * 30 + k * 300) % 900), 200 + k * 40, 9, t * 7 + k, DF(p, 3));
    web(c, p, DC.x1 - 8, DC.top + 8, 70, t, 0.9, Math.PI * 0.5); web(c, p, 1060, 560, 60, t, 0.7, Math.PI * 0.5);
    gecko(c, p, 880 + 30 * move(t, E_BA + 1, E_BA + 2.2, 0, 1), 1000, 1.4, -1.3, t);
    ant(c, p, 700, DC.yb - 70, 712, 800, 10, t, 7);
    const J = ELDER * 1.08, xEnd = DC.x1 + 9 - MAKCIK_FRAME.emerge[0] * J, xStart = DC.x0 + 120, wo = { age: "elder" as const, stride: 0.6 };
    const phEnd = (2 * Math.PI * (xEnd - xStart)) / (walkDistance(2 * Math.PI, J, wo) || 1), ph = move(t, E_BA, E_BA + 2.4, 0, phEnd), ex = xStart + walkDistance(ph, J, wo), pr = (ex - xStart) / (xEnd - xStart);
    if (pr > 0.4) shadowAt(c, p, ex + 20, DC.yb + 10, J * 0.12);
    makcik(c, p, ex, DC.yb + 12, J, p.fig, { dir: 1, walk: ph, idle: { t, seed: 301, amount: 0.25 }, eye: 0.35 * win(t, E_BA + 1.2, E_OF, 0.6) }, { t, act: "emerge", dazed: 0.55, basket: false, seed: 1 });
    // the dark of the doorway still swallows her until she steps into the light
    c.save(); c.beginPath(); c.rect(DC.x0 + 9, DC.top + 9, DC.x1 - DC.x0 - 18, DC.yb - DC.top); c.clip();
    const gr = c.createLinearGradient(DC.x0, 0, DC.x1, 0), dk = K(p, "20,15,8", "1,2,4"); gr.addColorStop(0, `rgba(${dk},${0.95 * (1 - pr * 0.7)})`); gr.addColorStop(0.6, `rgba(${dk},${0.85 * (1 - pr)})`); gr.addColorStop(1, `rgba(${dk},0)`);
    c.fillStyle = gr; c.fillRect(DC.x0, DC.top, DC.x1 - DC.x0, DC.yb - DC.top + 10); c.restore();
    fogBand(c, p, 1320, 80, 0.3 * mi, t, 21); fogBand(c, p, 600, 120, 0.2 * mi, t, 22);
    L(1.6); c.save(); c.filter = "blur(8px)"; c.fillStyle = K(p, "#2a2a18", "#02040a"); for (let k = 0; k < 3; k++) frond(c, 1140, 1500 + k * 90, 380, -2.7 + k * 0.15 + 0.03 * Math.sin(t * 0.7 + k) * bz, 0.4, 260 + k, K(p, "#2a2a18", "#02040a"), { lw: 6, lf: 0.25 }); c.restore(); c.filter = "none";
    return;
  }
  L(0.6); full(c, p, "em:back", (g) => emBack(g, p), 0.7);
  for (let k = 0; k < 4; k++) bird(c, p, -60 + ((t * 26 + k * 260) % 1200), 360 + k * 50 + 10 * Math.sin(t + k), 10, t * 6 + k, DF(p, 3));
  fogBand(c, p, 880, 120, 0.7 * mi, t, 11); fogBand(c, p, 980, 80, 0.5 * mi, t, 12);
  L(1); full(c, p, "em:office", (g) => office(g, p));
  // living: creeper tips sway, a lifted roof sheet rattles slightly, swallows near the eave, dew on the grass
  c.strokeStyle = K(p, "#4a5a2a", "#07101c"); c.lineWidth = 2; for (let k = 0; k < 5; k++) { const cx = OF.x - 300 + k * 140, cy = OF.yb - OF.h + 120; c.beginPath(); c.moveTo(cx, cy); c.quadraticCurveTo(cx + 6 * Math.sin(t * 0.9 + k) * bz, cy + 20, cx + 10 * Math.sin(t * 0.9 + k) * bz, cy + 44); c.stroke(); }
  for (let k = 0; k < 3; k++) bird(c, p, OF.x - 200 + 300 * Math.sin(t * 0.6 + k * 2.1), OF.yb - OF.h - 120 + 40 * Math.cos(t * 0.8 + k), 7, t * 9 + k * 2);
  const late = t >= E_OF;
  if (late) { // the small figure at the doorway, seen far away
    const fh = 150;
    makcik(c, p, DOOR.x + 4, OF.yb + 4, fh, p.fig, { dir: 1, idle: { t, seed: 302, amount: 0.2 } }, { t, act: "stand", dazed: 0.5, seed: 1 });
  }
  L(1); full(c, p, "em:near", (g) => emNear(g, p));
  lotusLive(c, p, t);
  for (let k = 0; k < 4; k++) { const bx = 200 + k * 220 + 40 * Math.sin(t * 0.5 + k), by = 1200 - 50 * Math.sin(t * 0.7 + k * 1.3); c.fillStyle = K(p, "#e8d890", "#2a2a3a"); const f = Math.abs(Math.sin(t * 9 + k)); c.beginPath(); c.ellipse(bx - 5, by, 6, 3 + 4 * f, -0.5, 0, TAU); c.ellipse(bx + 5, by, 6, 3 + 4 * f, 0.5, 0, TAU); c.fill(); } // butterflies
  fogBand(c, p, 1180, 90, 0.35 * mi, t, 13);
  if (late) { // (c) villager over-the-shoulder, large at the right edge, turning to point
    const vh = Math.round(ADULT * 1.5), vx = 930, vy = 1960, pt = settle(t, E_OF, E_OF + 0.6, 0, 1, 0.06);
    penduduk(c, p, vx, vy, vh, p.fig, { dir: -1, head: 0.05, idle: { t, seed: 311, amount: 0.25 }, gripF: "point", reachF: [lerp(vx - 0.1 * vh, vx - 0.45 * vh, pt), lerp(vy - 0.5 * vh, vy - 0.78 * vh, pt)] }, { t, seed: 311, act: "point", old: true });
  }
  L(1.6); c.save(); c.filter = "blur(8px)"; for (let k = 0; k < 3; k++) frond(c, -80, 1580 + k * 80, 360, -0.35 - k * 0.12 + 0.03 * Math.sin(t * 0.6 + k) * bz, 0.4, 270 + k, K(p, "#2a2a18", "#02040a"), { lw: 6, lf: 0.25 }); c.restore(); c.filter = "none";
}
const emergeLights = (_u: number, t: number): Light[] => {
  if (t >= E_BA && t < E_OF) return [cone([1200, 200], [520, 1150], 380, 0.55, DAWN, 0.5), spot(900, 500, 900, 0.3, DAWN), spot(DC.x0 + 200, 1000, 420, 0.2 * move(t, E_BA, E_BA + 1.6, 0, 1), DAWN)];
  return [spot(860, 420, 1100, 0.4, DAWN), spot(DOOR.x, OF.yb - 80, 380, 0.25, DAWN), cone([1100, 200], [POND.x, POND.y], 300, 0.3, DAWN, 0.4)];
};

// =================================================================================================
// 2. NEAR (29.05-31.83): top-down map of the estate: palm crowns in rows, a laterite track; the "office lama" roof and its pond, and
//    [pusat] the pull-back reveals the Bomba operations post (tent + truck, beacon) just a short way off; a dashed line joins them.
const [NEA, NEB] = SHOT_RANGE("near");
const N_PU = CUE("pusat");
const MO = { x: 340, y: 690 }, MB = { x: 760, y: 920 }; // office lama, Bomba post
function crown(g: C2, p: Pal, x: number, y: number, r: number, seed: number, col: string) {
  g.strokeStyle = col; g.lineCap = "round";
  for (let k = 0; k < 14; k++) { const a = (k / 14) * TAU + hs(k, seed) * 0.3, L = r * (0.75 + 0.3 * hs(k, seed + 1)); g.lineWidth = Math.max(1.2, r * 0.07); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a + 0.15) * L * 0.6, y + Math.sin(a + 0.15) * L * 0.6, x + Math.cos(a) * L, y + Math.sin(a) * L); g.stroke();
    g.lineWidth = Math.max(0.7, r * 0.025); for (let j = 2; j < 7; j++) { const f = j / 7, px = x + Math.cos(a) * L * f, py = y + Math.sin(a) * L * f, ll = r * 0.16 * Math.sin(Math.PI * f); g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.cos(a + 0.9) * ll, py + Math.sin(a + 0.9) * ll); g.moveTo(px, py); g.lineTo(px + Math.cos(a - 0.9) * ll, py + Math.sin(a - 0.9) * ll); g.stroke(); } }
  g.fillStyle = K(p, "#6a2a18", "#0a0d18"); g.beginPath(); g.arc(x, y, r * 0.12, 0, TAU); g.fill();
}
const inClear = (x: number, y: number) => Math.hypot(x - MO.x, (y - MO.y) * 1.3) < 170 || Math.hypot(x - MB.x, (y - MB.y) * 1.3) < 140 || Math.abs((x - 200) - (y - 300) * 0.62) < 46;
function mapBase(g: C2, p: Pal) {
  g.fillStyle = K(p, "#9a8458", "#0c1220"); g.fillRect(-PAD, -PAD, W + 2 * PAD, H + 2 * PAD);
  // ground texture: leaf litter + harvesting paths between rows
  g.fillStyle = K(p, "rgba(70,60,30,0.35)", "rgba(0,0,0,0.3)"); for (let k = 0; k < 500; k++) g.fillRect(hs(k, 401) * (W + 2 * PAD) - PAD, hs(k, 402) * (H + 2 * PAD) - PAD, 3 + 6 * hs(k, 403), 2);
  // laterite track (diagonal) to the Bomba post
  g.strokeStyle = K(p, "#c08a5a", "#16202f"); g.lineWidth = 50; g.beginPath(); g.moveTo(200 - 0.62 * 460, -PAD); g.lineTo(200 + 0.62 * 1900, H + PAD); g.stroke();
  g.strokeStyle = K(p, "rgba(90,50,24,0.5)", "rgba(0,0,0,0.4)"); g.lineWidth = 3; for (const o of [-12, 12]) { g.beginPath(); g.moveTo(200 - 0.62 * 460 + o, -PAD); g.lineTo(200 + 0.62 * 1900 + o, H + PAD); g.stroke(); }
  // clearings
  g.fillStyle = K(p, "#8a7a4e", "#0a101c"); g.beginPath(); g.ellipse(MO.x, MO.y, 170, 130, 0, 0, TAU); g.fill(); g.beginPath(); g.ellipse(MB.x, MB.y, 140, 110, 0, 0, TAU); g.fill();
  // drains along the rows
  g.strokeStyle = K(p, "#6a7a70", "#0a1424"); g.lineWidth = 6; g.beginPath(); g.moveTo(-PAD, 1300); g.lineTo(W + PAD, 1180); g.stroke();
  // pond with lotus next to the office
  g.fillStyle = K(p, "#8a9a8e", "#0c1626"); g.beginPath(); g.ellipse(MO.x - 110, MO.y + 90, 70, 44, 0.3, 0, TAU); g.fill(); g.strokeStyle = ink(p); g.lineWidth = 2; g.stroke();
  g.fillStyle = K(p, "#5e6e38", "#0a1220"); for (let k = 0; k < 9; k++) { g.beginPath(); g.arc(MO.x - 150 + hs(k, 404) * 80, MO.y + 70 + hs(k, 405) * 40, 6 + 4 * hs(k, 406), 0, TAU); g.fill(); }
  // office lama roof from above: zinc, rust, a lifted sheet; shadow
  g.fillStyle = "rgba(0,0,0,0.35)"; g.fillRect(MO.x - 80 + 10, MO.y - 40 + 12, 170, 84);
  g.save(); g.translate(MO.x, MO.y); g.rotate(-0.08);
  g.fillStyle = K(p, "#8e8a7c", "#141c2c"); g.fillRect(-85, -42, 170, 84); g.strokeStyle = ink(p); g.lineWidth = 2.5; g.strokeRect(-85, -42, 170, 84);
  g.lineWidth = 1.5; g.beginPath(); g.moveTo(-85, 0); g.lineTo(85, 0); g.stroke();
  if (lit(p)) { g.strokeStyle = "rgba(40,36,30,0.35)"; g.lineWidth = 1; for (let k = -80; k < 85; k += 7) { g.beginPath(); g.moveTo(k, -42); g.lineTo(k, 42); g.stroke(); } }
  g.fillStyle = K(p, "rgba(150,70,30,0.6)", "rgba(30,14,10,0.6)"); for (let k = 0; k < 10; k++) g.fillRect(-80 + hs(k, 407) * 150, -40 + hs(k, 408) * 70, 8 + 18 * hs(k, 409), 6 + 14 * hs(k, 410));
  g.restore();
  // Bomba post: tent (ridge), truck (cab + ladder), cones, a table
  g.fillStyle = "rgba(0,0,0,0.35)"; g.fillRect(MB.x - 70 + 8, MB.y - 60 + 10, 80, 64);
  g.fillStyle = K(p, "#c8b890", "#1a2236"); g.fillRect(MB.x - 70, MB.y - 60, 80, 64); g.strokeStyle = ink(p); g.lineWidth = 2; g.strokeRect(MB.x - 70, MB.y - 60, 80, 64); g.beginPath(); g.moveTo(MB.x - 70, MB.y - 28); g.lineTo(MB.x + 10, MB.y - 28); g.stroke();
  g.save(); g.translate(MB.x + 50, MB.y + 30); g.rotate(-0.55);
  g.fillStyle = "rgba(0,0,0,0.35)"; g.fillRect(-46 + 6, -16 + 8, 92, 32);
  g.fillStyle = K(p, "#b83a2a", "#1e1220"); g.fillRect(-46, -16, 92, 32); g.strokeStyle = ink(p); g.lineWidth = 2; g.strokeRect(-46, -16, 92, 32);
  g.fillStyle = K(p, "#d8d0b8", "#20283a"); g.fillRect(24, -14, 20, 28); g.strokeStyle = K(p, "#ece4d0", "#28304a"); g.lineWidth = 2; g.beginPath(); g.moveTo(-40, -6); g.lineTo(18, -6); g.moveTo(-40, 6); g.lineTo(18, 6); for (let k = -36; k < 18; k += 8) { g.moveTo(k, -6); g.lineTo(k, 6); } g.stroke();
  g.restore();
  g.fillStyle = K(p, "#e07a30", "#2a1a14"); for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(MB.x - 90 + k * 22, MB.y + 50, 4, 0, TAU); g.fill(); }
  // palm crowns in diagonal rows (triangular planting), skipping clearings + the track
  for (let r = -2; r < 22; r++) for (let q = -2; q < 14; q++) {
    const x = q * 96 + (r % 2) * 48 - 40 + (hs(r * 31 + q, 411) - 0.5) * 10, y = r * 90 - 60 + (hs(r * 31 + q, 412) - 0.5) * 10;
    if (inClear(x, y)) continue;
    crown(g, p, x, y, 50 + 8 * hs(r * 31 + q, 413), 420 + r * 31 + q, LEAF(p, (r + q) & 3));
  }
}
function drawNear(c: C2, p: Pal, _u: number, t: number, L: LayerFn) {
  L(1); full(c, p, "ne:map", (g) => mapBase(g, p));
  // drifting morning mist patches + cloud shadows
  for (let k = 0; k < 6; k++) { const mx = ((t * 18 + k * 260) % 1500) - 300, my = 300 + k * 260; const g = c.createRadialGradient(mx, my, 0, mx, my, 220); const col = K(p, "236,230,214", "70,86,112"); g.addColorStop(0, `rgba(${col},${0.35})`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.fillRect(mx - 220, my - 220, 440, 440); }
  // bird shadows crossing, people dots at the post, a figure walking the track
  for (let k = 0; k < 3; k++) { const bx = ((t * 120 + k * 400) % 1600) - 260, by = 500 + k * 340 - bx * 0.2; bird(c, p, bx, by, 12, t * 8 + k, K(p, "rgba(30,24,14,0.5)", "rgba(0,0,0,0.5)")); }
  for (let k = 0; k < 6; k++) { const a = t * 0.3 + k * 1.1, px = MB.x - 60 + 40 * Math.cos(a + k) + k * 12, py = MB.y + 20 + 20 * Math.sin(a * 0.8 + k); c.fillStyle = K(p, k % 2 ? "#2a3a5a" : "#e07a30", "#28304a"); c.beginPath(); c.arc(px, py, 6, 0, TAU); c.fill(); c.fillStyle = ink(p); c.beginPath(); c.arc(px + 1, py - 1, 3.5, 0, TAU); c.fill(); }
  const wf = ((t - NEA) * 0.05) % 1, wx = lerp(560, 620, wf), wy = lerp(800, 900, wf); c.fillStyle = ink(p); c.beginPath(); c.arc(wx, wy, 6, 0, TAU); c.fill();
  // a few crowns swaying near the frame centre (live, over the cache)
  for (let k = 0; k < 4; k++) { const x = 140 + k * 260, y = 540 + (k % 2) * 620; c.save(); c.translate(x, y); c.rotate(0.03 * Math.sin(t * 0.8 + k)); crown(c, p, 0, 0, 56, 470 + k, LEAF(p, k + 1)); c.restore(); }
  // beacon on the truck
  const bl = Math.pow(Math.max(0, Math.sin(t * 6)), 2); glow(c, p, MB.x + 80, MB.y + 10, 70, "255,70,40", 0.8 * bl);
  c.fillStyle = K(p, `rgba(255,90,60,${0.4 + 0.6 * bl})`, `rgba(255,90,60,${0.3 + 0.7 * bl})`); c.beginPath(); c.arc(MB.x + 80, MB.y + 10, 5, 0, TAU); c.fill();
  // pins + labels + the dashed line (drawn from the post to the office after [pusat])
  const pinO = settle(t, NEA + 0.3, NEA + 0.8, 0, 1, 0.1), pinB = settle(t, N_PU, N_PU + 0.5, 0, 1, 0.1), dl = move(t, N_PU + 0.3, N_PU + 1.2, 0, 1);
  if (dl > 0) {
    c.save(); c.setLineDash([16, 12]); c.lineDashOffset = -t * 30; c.strokeStyle = "#f4ecda"; c.lineWidth = 6; c.shadowColor = "rgba(0,0,0,0.8)"; c.shadowBlur = 6;
    c.beginPath(); c.moveTo(MB.x, MB.y - 30); c.lineTo(lerp(MB.x, MO.x + 40, dl), lerp(MB.y - 30, MO.y + 30, dl)); c.stroke(); c.restore();
  }
  const pin = (x: number, y: number, s: number, col: string) => { if (s <= 0.01) return; c.save(); c.translate(x, y - 40 * (1 - Math.min(1, s))); c.scale(s, s); c.fillStyle = col; c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(-18, -24, -18, -44, 0, -46); c.bezierCurveTo(18, -44, 18, -24, 0, 0); c.fill(); c.strokeStyle = "#160e0a"; c.lineWidth = 2; c.stroke(); c.fillStyle = "#f4ecda"; c.beginPath(); c.arc(0, -32, 6, 0, TAU); c.fill(); c.restore(); };
  for (const [x, y, a0] of [[MO.x, MO.y, NEA + 0.3], [MB.x, MB.y - 20, N_PU]] as const) if (t > a0) { const q = ((t - a0) % 1.6) / 1.6; c.strokeStyle = `rgba(244,236,218,${0.7 * (1 - q)})`; c.lineWidth = 3; c.beginPath(); c.ellipse(x, y, 20 + q * 80, (20 + q * 80) * 0.6, 0, 0, TAU); c.stroke(); }
  pin(MO.x, MO.y, pinO, "#e6dcc4"); pin(MB.x, MB.y - 20, pinB, "#c4121a");
  label(c, "\"OFFICE LAMA\"", MO.x - 30, MO.y + 165, clamp((t - NEA - 0.6) / 0.4), 30);
  label(c, "PUSAT KAWALAN BOMBA", MB.x - 60, MB.y + 92, clamp((t - N_PU - 0.3) / 0.4), 26);
  // vignette edge haze
  fogBand(c, p, 300, 120, 0.25, t, 31); fogBand(c, p, 1500, 140, 0.25, t, 32);
}
const nearLights = (_u: number, t: number): Light[] => [spot(540, 900, 1300, 0.55, NOON), spot(MO.x, MO.y, 300, 0.2, DAWN), spot(MB.x, MB.y, 260, 0.2 * win(t, N_PU, NEB + 1, 0.4), DAWN), spot(MB.x + 80, MB.y + 10, 140, 0.4 * Math.pow(Math.max(0, Math.sin(t * 6)), 2), BEACON)];

// =================================================================================================
// 3. INVITE (31.83-40.76, red tint: her account): inside the office lama at night made "like a hotel": a folded mattress + pillow by
//    the curtained window, the old table with two enamel plates of kari ayam steaming, a small pot, a kerosene lamp; Mak Yah sits calm on
//    the floor (sit, dazed 0.6) facing the table; [lelaki] / [perempuan] the camera finds two EMPTY chairs pulled back from the table;
//    [berteduh] wide; [hotel] the folded bed; [kari2] close on the curry.
const [INA, INB] = SHOT_RANGE("invite");
const I_LE = CUE("lelaki"), I_PE = CUE("perempuan"), I_BE = CUE("berteduh"), I_HO = CUE("hotel"), I_KA = CUE("kari2");
const FL = 1180; // floor line (back wall foot)
const TB = { x: 705, yb: 1330, w: 360 }; // kariTable: floor point under the centre, width (top = yb - 0.6 w)
const TTOP = TB.yb - 0.6 * TB.w;
const CH1 = { x: 485, yb: 1350 }, CH2 = { x: 950, yb: 1345 }, MK = { x: 335, yb: 1405 }, LMP = { x: TB.x + 0.42 * TB.w, y: TTOP - 0.04 * TB.w };
/** inside wall + ceiling + floor of the office lama (shared by invite / fear / question stand-in) */
function roomShell(g: C2, p: Pal, win: { x: number; y: number; w: number; h: number }, outside: (g: C2) => void, door?: { x0: number; x1: number; top: number }) {
  g.fillStyle = PLAST(p, 2); g.fillRect(-PAD, -PAD, W + 2 * PAD, FL + PAD);
  // ceiling: broken asbestos boards, a hole showing zinc and sky
  g.fillStyle = K(p, "#b8b098", "#0e1422"); g.fillRect(-PAD, -PAD, W + 2 * PAD, 300 + PAD); g.strokeStyle = ink(p); g.lineWidth = 2; for (let x = -PAD; x < W + PAD; x += 180) { g.beginPath(); g.moveTo(x, -PAD); g.lineTo(x, 300); g.stroke(); }
  g.beginPath(); g.moveTo(-PAD, 300); g.lineTo(W + PAD, 300); g.stroke();
  g.fillStyle = K(p, "#2a2418", "#020409"); g.beginPath(); g.moveTo(620, 80); g.lineTo(780, 60); g.lineTo(820, 170); g.lineTo(700, 230); g.lineTo(600, 180); g.closePath(); g.fill();
  g.fillStyle = K(p, "#b8b098", "#0e1422"); g.save(); g.translate(700, 230); g.rotate(0.5); g.fillRect(0, 0, 170, 18); g.restore(); // hanging broken board
  g.fillStyle = K(p, "#5a4a34", "#070b15"); g.fillRect(-PAD, 300, W + 2 * PAD, 22);
  peel(g, p, -PAD, 340, W + 2 * PAD, FL - 420, 8, 501, 0.6); cracks(g, p, -PAD, 330, W + 2 * PAD, FL - 380, 16, 502, 1.8);
  g.fillStyle = K(p, "#7e6e50", "#0a0e19"); g.fillRect(-PAD, FL - 120, W + 2 * PAD, 120); // dado band
  g.strokeStyle = ink(p); g.lineWidth = 2; g.beginPath(); g.moveTo(-PAD, FL - 120); g.lineTo(W + PAD, FL - 120); g.stroke();
  louvre(g, p, win.x, win.y, win.w, win.h, 511, outside);
  if (door) { g.fillStyle = K(p, "#140f08", "#010204"); g.fillRect(door.x0, door.top, door.x1 - door.x0, FL - door.top); g.save(); g.beginPath(); g.rect(door.x0, door.top, door.x1 - door.x0, FL - door.top); g.clip(); outside(g); g.restore(); g.strokeStyle = K(p, "#5a4630", "#0a0f1b"); g.lineWidth = 22; g.strokeRect(door.x0, door.top, door.x1 - door.x0, FL - door.top + 30); }
  // floor: cracked terrazzo / cement with dust, leaves blown in
  g.fillStyle = K(p, "#9a8e72", "#0b101c"); g.fillRect(-PAD, FL, W + 2 * PAD, H);
  g.strokeStyle = K(p, "rgba(50,40,26,0.35)", "rgba(0,0,0,0.4)"); g.lineWidth = 1.5; for (let k = 0; k < 9; k++) { const y = FL + 8 + k * k * 9; g.beginPath(); g.moveTo(-PAD, y); g.lineTo(W + PAD, y); g.stroke(); }
  for (let k = -6; k < 14; k++) { g.beginPath(); g.moveTo(540 + k * 90, FL); g.lineTo(540 + k * 200, H + PAD); g.stroke(); }
  cracks(g, p, -PAD, FL + 20, W + 2 * PAD, 600, 8, 503, 1.5);
  for (let k = 0; k < 40; k++) { const x = hs(k, 504) * (W + 2 * PAD) - PAD, y = FL + 20 + hs(k, 505) * 700, a = hs(k, 506) * TAU; g.save(); g.translate(x, y); g.rotate(a); g.scale(1, 0.45); g.fillStyle = K(p, ["#8a7448", "#6e5a38", "#5a4a30"][k % 3], "#090e1a"); g.beginPath(); g.moveTo(-12, 0); g.quadraticCurveTo(0, -7, 12, 0); g.quadraticCurveTo(0, 7, -12, 0); g.fill(); g.restore(); }
  // set dressing: an old wall calendar (blank grid), a dead clock, a notice board, cobwebs in the corners, termite trail
  g.fillStyle = K(p, "#ddd4bc", "#182030"); g.fillRect(900, 470, 120, 160); g.fillStyle = K(p, "#9a4a3a", "#2a1a24"); g.fillRect(900, 470, 120, 34);
  g.strokeStyle = K(p, "rgba(40,30,20,0.45)", "rgba(80,90,120,0.4)"); g.lineWidth = 1; for (let r = 0; r < 5; r++) for (let q = 0; q < 7; q++) g.strokeRect(906 + q * 15.5, 512 + r * 22, 14, 19);
  g.save(); g.translate(1020, 630); g.rotate(0.25); g.fillStyle = K(p, "#c8bea4", "#141c2c"); g.fillRect(-60, -6, 60, 30); g.restore(); // curled torn page
  g.fillStyle = K(p, "#e0d8c0", "#1a2236"); g.beginPath(); g.arc(560, 440, 44, 0, TAU); g.fill(); g.strokeStyle = ink(p); g.lineWidth = 5; g.stroke(); g.lineWidth = 3; g.beginPath(); g.moveTo(560, 440); g.lineTo(560, 410); g.moveTo(560, 440); g.lineTo(536, 452); g.stroke();
  g.strokeStyle = K(p, "rgba(40,30,20,0.4)", "rgba(80,90,120,0.3)"); g.lineWidth = 1.5; g.beginPath(); g.moveTo(530, 420); g.lineTo(590, 470); g.stroke(); // cracked clock glass
  g.fillStyle = K(p, "#7a6448", "#0c1220"); g.fillRect(-60, 420, 150, 110); g.strokeStyle = ink(p); g.lineWidth = 2; g.strokeRect(-60, 420, 150, 110);
  g.fillStyle = K(p, "#d0c8ae", "#182030"); g.save(); g.translate(-40, 436); g.rotate(-0.1); g.fillRect(0, 0, 50, 64); g.restore(); g.fillRect(30, 450, 46, 40);
  g.strokeStyle = K(p, "#6a5034", "#0c1220"); g.lineWidth = 6; g.beginPath(); g.moveTo(1000, FL - 120); for (let k = 0; k < 9; k++) g.lineTo(1000 + 10 * Math.sin(k * 1.9), FL - 120 - k * 60); g.stroke();
}
function nightOutside(g: C2, p: Pal, x0: number, x1: number, y0: number, y1: number) {
  const sky = g.createLinearGradient(0, y0, 0, y1); sky.addColorStop(0, K(p, "#2e3446", "#03060c")); sky.addColorStop(1, K(p, "#3e4250", "#060a14")); g.fillStyle = sky; g.fillRect(x0 - 50, y0 - 50, x1 - x0 + 100, y1 - y0 + 100);
  for (let k = 0; k < 30; k++) { g.fillStyle = K(p, "rgba(255,252,240,0.6)", "rgba(200,212,240,0.7)"); g.fillRect(x0 + hs(k, 521) * (x1 - x0), y0 + hs(k, 522) * (y1 - y0) * 0.4, 2, 2); }
  for (let k = 0; k < 6; k++) oilPalm(g, p, x0 + k * (x1 - x0) / 5 + 20 * hs(k, 523), y1 + 40, (y1 - y0) * (0.8 + 0.3 * hs(k, 524)), 525 + k, K(p, "#14120e", "#010205"), { detail: false });
}
const IWIN = { x: 40, y: 560, w: 330, h: 380 };
function inRoom(g: C2, p: Pal) {
  roomShell(g, p, IWIN, (q) => nightOutside(q, p, IWIN.x, IWIN.x + IWIN.w, IWIN.y, IWIN.y + IWIN.h));
  // curtain hung on a string across the window (made "like a hotel")
  g.strokeStyle = ink(p); g.lineWidth = 2; g.beginPath(); g.moveTo(IWIN.x - 30, IWIN.y - 30); g.lineTo(IWIN.x + IWIN.w + 30, IWIN.y - 26); g.stroke();
  for (const [cx0, cx1] of [[IWIN.x - 30, IWIN.x + 110], [IWIN.x + IWIN.w - 80, IWIN.x + IWIN.w + 40]]) {
    g.fillStyle = K(p, "#b07a62", "#1a1426"); g.beginPath(); g.moveTo(cx0, IWIN.y - 28); g.lineTo(cx1, IWIN.y - 28);
    g.quadraticCurveTo(cx1 - 20, IWIN.y + IWIN.h * 0.5, cx1 - 10, IWIN.y + IWIN.h + 40); g.lineTo(cx0 + 10, IWIN.y + IWIN.h + 40); g.quadraticCurveTo(cx0 - 10, IWIN.y + IWIN.h * 0.5, cx0, IWIN.y - 28); g.fill();
    g.strokeStyle = K(p, "rgba(70,40,30,0.55)", "rgba(0,0,0,0.5)"); g.lineWidth = 2; for (let k = 1; k < 5; k++) { const x = lerp(cx0, cx1, k / 5); g.beginPath(); g.moveTo(x, IWIN.y - 26); g.quadraticCurveTo(x - 10, IWIN.y + IWIN.h * 0.5, x - 4, IWIN.y + IWIN.h + 38); g.stroke(); }
  }
  // folded mattress + pillow + folded batik blanket against the wall: neat, "like a hotel bed"
  const mx0 = -30, mx1 = 270, my = FL + 40;
  g.fillStyle = "rgba(0,0,0,0.35)"; g.beginPath(); g.ellipse((mx0 + mx1) / 2, my + 10, 220, 18, 0, 0, TAU); g.fill();
  for (let k = 0; k < 2; k++) { const yy = my - k * 44; g.fillStyle = K(p, k ? "#d8cfb4" : "#c8bc9c", "#182032"); g.beginPath(); g.moveTo(mx0 + k * 10, yy); g.lineTo(mx1 - k * 10, yy); g.quadraticCurveTo(mx1 + 12 - k * 10, yy - 22, mx1 - k * 10, yy - 44); g.lineTo(mx0 + k * 10, yy - 44); g.closePath(); g.fill(); g.strokeStyle = ink(p); g.lineWidth = 2; g.stroke();
    g.strokeStyle = K(p, "rgba(120,60,50,0.6)", "rgba(40,40,70,0.6)"); g.lineWidth = 3; for (let j = 1; j < 9; j++) { const x = lerp(mx0, mx1, j / 9); g.beginPath(); g.moveTo(x, yy - 3); g.lineTo(x, yy - 41); g.stroke(); } }
  g.fillStyle = K(p, "#7a5a3a", "#14101e"); g.fillRect(mx0 + 40, my - 104, 150, 16); g.strokeStyle = ink(p); g.lineWidth = 1.5; g.strokeRect(mx0 + 40, my - 104, 150, 16); // folded blanket
  g.fillStyle = K(p, "#ece4d0", "#20283c"); g.beginPath(); g.ellipse(mx1 - 70, my - 104, 70, 22, 0, 0, TAU); g.fill(); g.strokeStyle = ink(p); g.lineWidth = 2; g.stroke(); // pillow
  g.strokeStyle = K(p, "rgba(120,110,90,0.5)", "rgba(60,70,100,0.5)"); g.lineWidth = 1.5; g.beginPath(); g.moveTo(mx1 - 120, my - 104); g.quadraticCurveTo(mx1 - 70, my - 96, mx1 - 20, my - 106); g.stroke();
  // pair of plastic selipar neatly placed by the bed (hotel tidy) + a water jug and glass
  g.fillStyle = K(p, "#5a7a9a", "#141c30"); for (const dx of [0, 34]) { g.beginPath(); g.ellipse(mx1 + 30 + dx, my + 30, 13, 30, 0.1, 0, TAU); g.fill(); }
  g.fillStyle = K(p, "#c8c0a0", "#1c2436"); g.fillRect(mx0 + 210, my - 140, 34, 36); g.strokeStyle = ink(p); g.lineWidth = 1.5; g.strokeRect(mx0 + 210, my - 140, 34, 36);
  // a tikar spread on the floor where she sits, an old office file box with spilled papers, a cardboard carton
  g.fillStyle = K(p, "#c8b088", "#141c2e"); g.beginPath(); g.moveTo(40, FL + 150); g.lineTo(420, FL + 150); g.lineTo(470, FL + 330); g.lineTo(-20, FL + 330); g.closePath(); g.fill();
  g.strokeStyle = K(p, "rgba(110,80,40,0.45)", "rgba(30,40,64,0.6)"); g.lineWidth = 1.5; for (let k = 0; k < 16; k++) { const f = k / 16; g.beginPath(); g.moveTo(lerp(40, 420, f), FL + 150); g.lineTo(lerp(-20, 470, f), FL + 330); g.stroke(); }
  g.fillStyle = K(p, "#8a7a5a", "#0e1424"); g.fillRect(700, FL + 380, 170, 110); g.strokeStyle = ink(p); g.lineWidth = 2; g.strokeRect(700, FL + 380, 170, 110); g.beginPath(); g.moveTo(700, FL + 410); g.lineTo(870, FL + 410); g.stroke();
  for (let k = 0; k < 9; k++) { g.save(); g.translate(600 + hs(k, 507) * 380, FL + 520 + hs(k, 508) * 160); g.rotate((hs(k, 509) - 0.5) * 1.2); g.fillStyle = K(p, "#e4dcc4", "#1a2236"); g.fillRect(-30, -20, 60, 40); g.strokeStyle = K(p, "rgba(40,30,20,0.4)", "rgba(80,90,120,0.4)"); g.lineWidth = 1; for (let j = 0; j < 4; j++) { g.beginPath(); g.moveTo(-24, -12 + j * 8); g.lineTo(20, -12 + j * 8); g.stroke(); } g.restore(); }
  g.fillStyle = K(p, "#9a7a4e", "#10141f"); g.fillRect(-40, FL + 520, 200, 150); g.strokeStyle = ink(p); g.lineWidth = 2; g.strokeRect(-40, FL + 520, 200, 150); g.beginPath(); g.moveTo(-40, FL + 520); g.lineTo(20, FL + 480); g.lineTo(200, FL + 480); g.lineTo(160, FL + 520); g.stroke();
  // rusty tin and a broken chair leg in the corner, rat hole
  g.fillStyle = K(p, "#7a4a2a", "#0c1120"); g.fillRect(1010, FL + 10, 40, 50); g.fillStyle = K(p, "#2a2418", "#020409"); g.beginPath(); g.ellipse(980, FL - 8, 16, 10, 0, Math.PI, TAU); g.fill();
}
/** old wooden chair in 3/4 view, pulled back from the table and turned (s = scale, d = which way the seat faces, tilt = askew):
 *  four legs with a stretcher, a plank seat (parallelogram) with dust, a backrest of two posts + top rail + three slats. Always EMPTY. */
function chair(c: C2, p: Pal, x: number, yb: number, s: number, d: 1 | -1, tilt = 0) {
  c.save(); c.translate(x, yb); c.rotate(tilt); c.scale(d * s, s);
  const wood = K(p, "#7a5a38", "#0c1220"), wood2 = K(p, "#5a4028", "#080c18"), SH = 200, dx = -34, dy = -36; // seat height, depth offset (back of the seat)
  c.fillStyle = "rgba(0,0,0,0.3)"; c.beginPath(); c.ellipse(-10, 2, 90, 14, 0, 0, TAU); c.fill();
  c.strokeStyle = wood2; c.lineCap = "round";
  c.lineWidth = 8; c.beginPath(); c.moveTo(-50 + dx, dy - 4); c.lineTo(-50 + dx, -SH + dy); c.moveTo(50 + dx, dy - 4); c.lineTo(50 + dx, -SH + dy); c.stroke(); // back legs (lower)
  c.lineWidth = 10; c.beginPath(); c.moveTo(-54, 0); c.lineTo(-52, -SH); c.moveTo(54, 0); c.lineTo(52, -SH); c.stroke(); // front legs
  c.lineWidth = 5; c.beginPath(); c.moveTo(-52, -70); c.lineTo(52, -70); c.moveTo(52, -60); c.lineTo(50 + dx, -60 + dy); c.stroke(); // stretchers
  // seat
  c.fillStyle = wood; c.beginPath(); c.moveTo(-60, -SH); c.lineTo(60, -SH); c.lineTo(60 + dx, -SH + dy); c.lineTo(-60 + dx, -SH + dy); c.closePath(); c.fill(); c.strokeStyle = ink(p); c.lineWidth = 2; c.stroke();
  c.fillStyle = wood2; c.fillRect(-60, -SH, 120, 12); c.strokeRect(-60, -SH, 120, 12);
  if (lit(p)) { c.strokeStyle = "rgba(40,28,14,0.45)"; c.lineWidth = 1.2; for (let k = 1; k < 3; k++) { c.beginPath(); c.moveTo(-60 + (dx * k) / 3, -SH + (dy * k) / 3); c.lineTo(60 + (dx * k) / 3, -SH + (dy * k) / 3); c.stroke(); } c.fillStyle = "rgba(240,232,214,0.3)"; for (let k = 0; k < 14; k++) c.fillRect(-50 + hs(k, 701) * 90 + dx * 0.5, -SH - 4 - hs(k, 702) * 28, 3, 2); } // dust on the seat
  // backrest rising from the back edge
  const by = -SH + dy, bt = by - 200;
  c.strokeStyle = wood; c.lineWidth = 10; c.beginPath(); c.moveTo(-54 + dx, by); c.lineTo(-58 + dx, bt); c.moveTo(54 + dx, by); c.lineTo(58 + dx, bt); c.stroke();
  c.fillStyle = wood; c.beginPath(); c.moveTo(-66 + dx, bt - 4); c.lineTo(66 + dx, bt - 4); c.lineTo(62 + dx, bt + 36); c.lineTo(-62 + dx, bt + 36); c.closePath(); c.fill(); c.strokeStyle = ink(p); c.lineWidth = 2; c.stroke();
  c.strokeStyle = wood; c.lineWidth = 9; c.beginPath(); for (const sx of [-24, 0, 24]) { c.moveTo(sx + dx, bt + 36); c.lineTo(sx + dx, by - 20); } c.stroke();
  c.lineWidth = 6; c.beginPath(); c.moveTo(-56 + dx, by - 20); c.lineTo(56 + dx, by - 20); c.stroke();
  c.strokeStyle = ink(p); c.lineWidth = 1.5; c.beginPath(); c.moveTo(-59 + dx, bt); c.lineTo(-54 + dx, by); c.moveTo(59 + dx, bt); c.lineTo(54 + dx, by); c.stroke();
  c.restore();
}
function plate(c: C2, p: Pal, x: number, y: number, s: number, seed: number) {
  c.save(); c.translate(x, y); c.scale(s, s);
  c.fillStyle = "rgba(0,0,0,0.3)"; c.beginPath(); c.ellipse(4, 6, 56, 15, 0, 0, TAU); c.fill();
  c.fillStyle = K(p, "#f0ece0", "#2a3248"); c.beginPath(); c.ellipse(0, 0, 54, 15, 0, 0, TAU); c.fill();
  c.strokeStyle = K(p, "#3a5a8a", "#1a2848"); c.lineWidth = 3.5; c.stroke(); // enamel blue rim
  c.fillStyle = K(p, "#4a3a2a", "#0a0e18"); for (let k = 0; k < 3; k++) { const a = 0.7 + k * 2.1; c.beginPath(); c.arc(Math.cos(a) * 50, Math.sin(a) * 13, 2.5, 0, TAU); c.fill(); } // chipped enamel
  c.fillStyle = K(p, "#a8581e", "#2a1810"); c.beginPath(); c.ellipse(10, 1, 36, 9, 0, 0, TAU); c.fill(); // curry gravy
  c.fillStyle = K(p, "rgba(230,150,60,0.7)", "rgba(80,40,20,0.6)"); for (let k = 0; k < 7; k++) { c.beginPath(); c.ellipse(-8 + hs(k, seed) * 40, -3 + hs(k, seed + 1) * 7, 3, 1.5, 0, 0, TAU); c.fill(); } // oil beads
  c.fillStyle = K(p, "#f6f2e6", "#303a52"); c.beginPath(); c.ellipse(-18, -4, 26, 10, 0, Math.PI, TAU); c.ellipse(-18, -4, 26, 4, 0, 0, Math.PI); c.fill(); // rice mound
  if (lit(p)) { c.fillStyle = "rgba(200,190,160,0.6)"; for (let k = 0; k < 14; k++) c.fillRect(-38 + hs(k, seed + 2) * 40, -12 + hs(k, seed + 3) * 9, 3, 1.4); }
  // drumstick
  c.fillStyle = K(p, "#8a3a14", "#24140e"); c.beginPath(); c.ellipse(18, -6, 15, 9, -0.25, 0, TAU); c.fill(); c.strokeStyle = K(p, "#e8dcc0", "#2a3046"); c.lineWidth = 4; c.beginPath(); c.moveTo(30, -10); c.lineTo(42, -15); c.stroke();
  c.fillStyle = K(p, "#c8a050", "#2a2214"); c.beginPath(); c.ellipse(34, 4, 8, 5, 0, 0, TAU); c.fill(); // potato
  c.restore();
}
function pot(c: C2, p: Pal, x: number, y: number, s: number) {
  c.save(); c.translate(x, y); c.scale(s, s);
  c.fillStyle = "rgba(0,0,0,0.3)"; c.beginPath(); c.ellipse(4, 2, 40, 9, 0, 0, TAU); c.fill();
  c.fillStyle = K(p, "#a8a8a0", "#1c2438"); c.beginPath(); c.moveTo(-34, -40); c.lineTo(34, -40); c.quadraticCurveTo(36, -4, 26, 0); c.lineTo(-26, 0); c.quadraticCurveTo(-36, -4, -34, -40); c.fill(); c.strokeStyle = ink(p); c.lineWidth = 2; c.stroke();
  c.fillStyle = K(p, "#8e3e14", "#24140e"); c.beginPath(); c.ellipse(0, -40, 34, 8, 0, 0, TAU); c.fill(); c.strokeStyle = ink(p); c.lineWidth = 2; c.stroke();
  c.save(); c.translate(26, -48); c.rotate(0.35); c.fillStyle = K(p, "#b8b8b0", "#222a40"); c.beginPath(); c.ellipse(0, 0, 32, 7, 0, 0, TAU); c.fill(); c.strokeStyle = ink(p); c.stroke(); c.fillRect(-4, -9, 8, 5); c.restore(); // lid ajar
  for (const sd of [-1, 1]) { c.strokeStyle = ink(p); c.lineWidth = 3; c.beginPath(); c.moveTo(sd * 34, -32); c.lineTo(sd * 44, -32); c.stroke(); }
  if (lit(p)) { c.strokeStyle = "rgba(255,252,240,0.5)"; c.lineWidth = 3; c.beginPath(); c.moveTo(-24, -34); c.lineTo(-22, -8); c.stroke(); }
  c.restore();
}
function kerosene(c: C2, p: Pal, x: number, y: number, s: number, t: number, on: number) {
  c.save(); c.translate(x, y); c.scale(s, s);
  c.fillStyle = K(p, "#6a5a3a", "#0e1424"); c.beginPath(); c.ellipse(0, -10, 22, 12, 0, 0, TAU); c.fill(); c.fillRect(-22, -22, 44, 12); c.strokeStyle = ink(p); c.lineWidth = 1.5; c.strokeRect(-22, -22, 44, 12);
  c.fillStyle = K(p, "rgba(240,236,220,0.35)", "rgba(80,100,140,0.3)"); c.beginPath(); c.moveTo(-10, -26); c.quadraticCurveTo(-22, -50, -10, -76); c.lineTo(10, -76); c.quadraticCurveTo(22, -50, 10, -26); c.closePath(); c.fill(); c.strokeStyle = ink(p); c.lineWidth = 1.2; c.stroke();
  c.strokeStyle = ink(p); c.lineWidth = 2; c.beginPath(); c.moveTo(-16, -24); c.lineTo(-18, -80); c.lineTo(18, -80); c.lineTo(16, -24); c.stroke(); c.beginPath(); c.arc(0, -86, 12, Math.PI, TAU); c.stroke();
  if (on > 0.02) { const fl = flick(t) * on, fh = 16 + 3 * Math.sin(t * 6.1); c.fillStyle = `rgba(255,${200 + 30 * fl},120,${0.95 * fl})`; c.beginPath(); c.moveTo(-5, -34); c.quadraticCurveTo(-6, -34 - fh * 0.6, 0, -34 - fh); c.quadraticCurveTo(6, -34 - fh * 0.6, 5, -34); c.closePath(); c.fill(); }
  else { c.strokeStyle = K(p, "rgba(200,196,186,0.5)", "rgba(110,120,150,0.4)"); c.lineWidth = 2; c.beginPath(); c.moveTo(0, -36); for (let k = 1; k < 10; k++) c.lineTo(4 * Math.sin(k * 0.9 + t * 1.5), -36 - k * 12); c.stroke(); } // wick smoke
  c.restore();
  if (on > 0.02) glow(c, p, x, y - 40 * s, 120 * s, "255,190,110", 0.35 * on * flick(t));
}
/** the old table with the meal on it (cast kariTable: plates, pot, glass, steam) + the kerosene lamp at its right end. Live, crisp at any zoom. */
function table(c: C2, p: Pal, t: number, steamA: number, lampOn: number) {
  c.fillStyle = "rgba(0,0,0,0.35)"; c.beginPath(); c.ellipse(TB.x, TB.yb + 4, TB.w * 0.62, 18, 0, 0, TAU); c.fill();
  kariTable(c, p, TB.x, TB.yb, TB.w, p.fig, { t, steam: steamA, seed: 5 });
  kerosene(c, p, LMP.x, LMP.y, 0.9, t, lampOn);
}
function drawInvite(c: C2, p: Pal, _u: number, t: number, L: LayerFn) {
  L(0.95); full(c, p, "in:room", (g) => inRoom(g, p));
  // outside: fireflies past the louvres, palm fronds sway behind
  c.save(); c.beginPath(); c.rect(IWIN.x + 8, IWIN.y + 8, IWIN.w - 16, IWIN.h - 16); c.clip();
  for (let k = 0; k < 6; k++) firefly(c, p, IWIN.x + 30 + hs(k, 541) * (IWIN.w - 60) + 20 * Math.sin(t * 0.4 + k), IWIN.y + 120 + hs(k, 542) * 200 + 14 * Math.cos(t * 0.5 + k), t, k + 1, cricketsOn(t) * 0 + 1);
  c.restore();
  web(c, p, -PAD + 170, 322, 120, t, 0.8, 0); web(c, p, W + PAD - 170, 322, 110, t, 0.8, Math.PI * 0.5);
  gecko(c, p, 760 + 40 * move(t, INA + 2, INA + 4, 0, 1) - 30 * move(t, I_BE, I_HO, 0, 1), 640, 1.3, -1.6 + 0.4 * move(t, INA + 2, INA + 4, 0, 1), t);
  ant(c, p, 1000, FL - 130, 1010, 700, 9, t, 4);
  const mf = (t - INA) * 0.9; moth(c, p, LMP.x + 40 * Math.cos(mf), LMP.y - 130 + 26 * Math.sin(mf * 1.3), 1.1, t * 30); moth(c, p, LMP.x - 50 * Math.cos(mf * 0.8 + 1), LMP.y - 170 + 20 * Math.sin(mf + 2), 0.9, t * 34);
  L(1);
  // the two EMPTY chairs, pulled back from the table, askew
  chair(c, p, CH1.x, CH1.yb, 1, 1, -0.05); chair(c, p, CH2.x, CH2.yb, 1, -1, 0.06);
  table(c, p, t, 1, 1);
  // Mak Yah sitting on the floor by the bed, calm, dazed, facing the table
  const br = breathPhase(t);
  shadowAt(c, p, MK.x + 20, MK.yb, ELDER * 0.16);
  makcik(c, p, MK.x, MK.yb, ELDER, p.fig, { dir: 1, breath: br, head: 0.08, idle: { t, seed: 321, amount: 0.22 }, eye: 0.25 }, { t, act: "sit", dazed: 0.6, basket: true, seed: 1 });
  // dust motes near the lamp
  for (let k = 0; k < 14; k++) { const q = ((t * 0.04 + hs(k, 551)) % 1), x = LMP.x - 160 + hs(k, 552) * 320 + 20 * Math.sin(t * 0.3 + k), y = LMP.y - 40 - q * 360; c.fillStyle = K(p, `rgba(255,248,230,${0.5 * Math.sin(Math.PI * q)})`, `rgba(255,200,140,${0.4 * Math.sin(Math.PI * q)})`); c.fillRect(x, y, 2.2, 2.2); }
  L(1.6); c.save(); c.filter = "blur(10px)"; c.fillStyle = K(p, "#2a1e12", "#02040a"); c.fillRect(-PAD, 1780, 300, 400); c.beginPath(); c.moveTo(W + PAD, -PAD); c.lineTo(W - 40, -PAD); c.lineTo(W + 10, 600); c.lineTo(W + PAD, 600); c.fill(); c.restore(); c.filter = "none"; // door jamb + crate edge in the foreground
}
const inviteLights = (_u: number, t: number): Light[] => {
  const f = flick(t);
  return [spot(LMP.x, LMP.y - 70, 760, 0.62 * f, LAMP), spot(LMP.x - 200, LMP.y + 120, 520, 0.25 * f, LAMP), spot(IWIN.x + IWIN.w / 2, IWIN.y + 200, 360, 0.18, MOON), spot(MK.x + 40, MK.yb - 260, 380, 0.2 * f, LAMP)];
};

// =================================================================================================
// 4. FEAR (40.76-46.48): same room, darker, lamp out (wick smoke): torch beams from the search sweep through the broken louvres
//    ([nampak]); Mak Yah peeks from behind the door frame (peek act), breathing (breath SFX); [takut] close on her behind the jamb;
//    [kenduri] through the window: the torches and voices read like a festive kenduri: warm lights strung among the palms.
const [FEA, FEB] = SHOT_RANGE("fear");
const F_NA = CUE("nampak"), F_TA = CUE("takut"), F_KE = CUE("kenduri");
const FWIN = { x: 70, y: 540, w: 400, h: 420 }, FDOOR = { x0: 640, x1: 900, top: 400 }, MP = { x: 640 - 11 - MAKCIK_FRAME.peek[0] * ELDER, yb: 1250 };
function feRoom(g: C2, p: Pal) {
  roomShell(g, p, FWIN, (q) => nightOutside(q, p, -100, 1180, FWIN.y - 160, FL + 60), FDOOR);
  // the table edge with the plates in the left foreground (continuity), one chair
  g.fillStyle = K(p, "#5a4028", "#080c18"); g.beginPath(); g.moveTo(-PAD, 1420); g.lineTo(260, 1420); g.lineTo(230, 1470); g.lineTo(-PAD, 1470); g.closePath(); g.fill(); g.strokeStyle = ink(p); g.lineWidth = 2.5; g.stroke();
  g.fillStyle = K(p, "#7a5a38", "#0c1220"); g.beginPath(); g.moveTo(-PAD, 1380); g.lineTo(280, 1380); g.lineTo(260, 1420); g.lineTo(-PAD, 1420); g.closePath(); g.fill(); g.stroke();
  g.strokeStyle = K(p, "#5a4028", "#080c18"); g.lineWidth = 16; g.beginPath(); g.moveTo(220, 1470); g.lineTo(222, 1800); g.stroke();
  g.fillStyle = K(p, "#7e6e50", "#0a0e19"); for (let k = 0; k < 16; k++) { g.fillRect(hs(k, 561) * (W + 2 * PAD) - PAD, FL - 6 + hs(k, 562) * 8, 30, 4); }
  // the folded "hotel" mattress + pillow on the floor (right foreground), papers
  const bx0 = 600, bx1 = 1120, by = 1640;
  g.fillStyle = "rgba(0,0,0,0.35)"; g.beginPath(); g.ellipse((bx0 + bx1) / 2, by + 10, 300, 22, 0, 0, TAU); g.fill();
  for (let k = 0; k < 2; k++) { const yy = by - k * 60; g.fillStyle = K(p, k ? "#d8cfb4" : "#c8bc9c", "#182032"); g.beginPath(); g.moveTo(bx0 + k * 14, yy); g.lineTo(bx1, yy); g.lineTo(bx1, yy - 60); g.lineTo(bx0 + k * 14, yy - 60); g.quadraticCurveTo(bx0 - 16 + k * 14, yy - 30, bx0 + k * 14, yy); g.closePath(); g.fill(); g.strokeStyle = ink(p); g.lineWidth = 2; g.stroke();
    g.strokeStyle = K(p, "rgba(120,60,50,0.6)", "rgba(40,40,70,0.6)"); g.lineWidth = 4; for (let j = 1; j < 10; j++) { const x = lerp(bx0, bx1, j / 10); g.beginPath(); g.moveTo(x, yy - 4); g.lineTo(x, yy - 56); g.stroke(); } }
  g.fillStyle = K(p, "#ece4d0", "#20283c"); g.beginPath(); g.ellipse(bx0 + 140, by - 140, 100, 30, 0, 0, TAU); g.fill(); g.strokeStyle = ink(p); g.lineWidth = 2; g.stroke();
  for (let k = 0; k < 7; k++) { g.save(); g.translate(120 + hs(k, 563) * 420, 1560 + hs(k, 564) * 260); g.rotate((hs(k, 565) - 0.5) * 1.2); g.fillStyle = K(p, "#e4dcc4", "#1a2236"); g.fillRect(-34, -22, 68, 44); g.restore(); }
}
function torchesOutside(c: C2, p: Pal, t: number, a: number, fest: number) {
  // torch points moving among the palms; with fest they soften into warm round lights strung in a line (like kenduri lights)
  for (let k = 0; k < 9; k++) {
    const bx = -60 + k * 150 + 40 * Math.sin(t * 0.35 + k * 1.7), by = 860 + 60 * hs(k, 571) + 16 * Math.sin(t * 0.5 + k);
    const fx = -40 + k * 140, fy = 760 + 30 * Math.sin(k * 0.9);
    const x = lerp(bx, fx, fest), y = lerp(by, fy, fest), on = a * (0.5 + 0.5 * Math.pow(Math.max(0, Math.sin(t * (0.6 + 0.2 * hs(k, 572)) + k * 2)), 0.5));
    if (lit(p)) { c.fillStyle = `rgba(255,240,200,${0.5 * on})`; c.beginPath(); c.arc(x, y, 5 + 10 * fest, 0, TAU); c.fill(); continue; }
    glow(c, p, x, y, 26 + 30 * fest, fest > 0.5 ? "255,190,110" : "255,240,210", 0.75 * on);
  }
  if (fest > 0.05) { c.strokeStyle = K(p, `rgba(40,30,20,${0.6 * fest})`, `rgba(30,24,20,${0.6 * fest})`); c.lineWidth = 1.5; c.beginPath(); for (let k = 0; k < 9; k++) { const x = -40 + k * 140, y = 760 + 30 * Math.sin(k * 0.9); k ? c.quadraticCurveTo(x - 70, y + 24, x, y) : c.moveTo(x, y); } c.stroke(); }
}
function drawFear(c: C2, p: Pal, _u: number, t: number, L: LayerFn) {
  const fest = move(t, F_KE, F_KE + 0.8, 0, 1), seen = move(t, F_NA - 0.2, F_NA + 0.4, 0, 1);
  L(0.95); full(c, p, "fe:room", (g) => feRoom(g, p));
  // outside (window + door): torches, fireflies
  for (const clip of [[FWIN.x + 8, FWIN.y + 8, FWIN.w - 16, FWIN.h - 16], [FDOOR.x0 + 11, FDOOR.top + 11, FDOOR.x1 - FDOOR.x0 - 22, FL - FDOOR.top - 11]] as const) {
    c.save(); c.beginPath(); c.rect(clip[0], clip[1], clip[2], clip[3]); c.clip();
    torchesOutside(c, p, t, seen, fest);
    for (let k = 0; k < 5; k++) firefly(c, p, clip[0] + hs(k, 581) * clip[2], clip[1] + 100 + hs(k, 582) * 200 + 10 * Math.sin(t + k), t, k + 9, cricketsOn(t));
    c.restore();
  }
  web(c, p, -PAD + 170, 322, 120, t, 0.8, 0); gecko(c, p, 980, 760, 1.3, -1.4, t);
  ant(c, p, 1000, FL - 130, 1010, 700, 9, t, 4);
  L(1);
  // Mak Yah behind the door jamb, peeking out; breath in time with the SFX
  const br = breathPhase(t), ex = Math.max(0, Math.sin(br));
  makcik(c, p, MP.x, MP.yb, ELDER, p.fig, { dir: 1, breath: br, idle: { t, seed: 331, amount: 0.18 }, eye: 0.1 * (1 - seen) }, { t, act: "peek", dazed: 0.3, seed: 1 });
  // the near jamb drawn over her body edge so she is half hidden
  c.fillStyle = K(p, "#5a4630", "#0a0f1b"); c.fillRect(FDOOR.x0 - 11, FDOOR.top - 11, 22, FL - FDOOR.top + 40); c.strokeStyle = ink(p); c.lineWidth = 2; c.strokeRect(FDOOR.x0 - 11, FDOOR.top - 11, 22, FL - FDOOR.top + 40);
  frameFingers(c, p, FDOOR.x0 - 11, MP.yb - MAKCIK_FRAME.peek[1] * ELDER, ELDER, p.fig, -1);
  // the lamp out on the table edge (wick smoke) + the plates still there, cold
  enamelPlate(c, p, 80, 1372, 70, p.fig, { t, seed: 591 }); kerosene(c, p, 210, 1384, 0.9, t, 0);
  void ex;
  fogBand(c, p, FL + 40, 60, 0.18, t, 33);
  L(1.6); c.save(); c.filter = "blur(10px)"; c.fillStyle = K(p, "#2a1e12", "#02040a"); c.fillRect(W - 30, -PAD, 200, H + 2 * PAD); c.restore(); c.filter = "none";
}
const fearLights = (_u: number, t: number): Light[] => {
  const seen = move(t, F_NA - 0.2, F_NA + 0.4, 0, 1), fest = move(t, F_KE, F_KE + 0.8, 0, 1), ls: Light[] = [spot(FWIN.x + 200, FWIN.y + 200, 380, 0.12, MOON)];
  // two torch beams sweeping in through the louvres, one through the door
  for (let k = 0; k < 2; k++) { const sw = Math.sin(t * (0.55 + 0.2 * k) + k * 2.2); ls.push(cone([FWIN.x + 120 + k * 160, FWIN.y + 160 + 60 * k], [FWIN.x + 380 + 320 * sw, FL + 120 + 80 * k], 120, 0.5 * seen * (1 - 0.6 * fest) * flick(t + k), TORCH, 0.8)); }
  const sd = Math.sin(t * 0.42 + 1); ls.push(cone([FDOOR.x1 - 40, FDOOR.top + 320], [FDOOR.x0 - 120 + 140 * sd, FL + 60], 110, 0.45 * seen * (1 - 0.6 * fest), TORCH, 0.7));
  ls.push(spot(MP.x + 40, MP.yb - ELDER * 0.85, 220, 0.12 + 0.18 * seen, TORCH));
  if (fest > 0) ls.push(spot(FWIN.x + 200, FWIN.y + 220, 520, 0.35 * fest, FEST), spot((FDOOR.x0 + FDOOR.x1) / 2, 780, 420, 0.3 * fest, FEST));
  return ls;
};

// =================================================================================================
// 5. QUESTION (46.48-49.35): back to the hook composition: the table, two plates of curry, steam, a slow pull-back with the heartbeat
//    from the hook's pushed-in close; it ENDS on the hook's frame-0 framing (LOOP) using scenesA's drawCurryTable (no moth) + hookLights
//    (push 0 at the end) + HOOK_CAM0 + HOOK_AMB. The local stand-in below is only used if those exports disappear.
const [QUA, QUB] = SHOT_RANGE("question");
type HookDraw = (c: C2, p: Pal, L: LayerFn, t: number, mothT?: number) => void;
const SAX = SA as unknown as { drawCurryTable?: HookDraw; hookLights?: (t: number, push?: number) => Light[]; HOOK_CAM0?: { z: number; cx: number; cy: number }; HOOK_AMB?: number };
const qz = (t: number) => move(t, QUA, QUB - 0.12, 0, 1); // 0 = wider at the shot start, 1 = hook frame-0 framing
const QCAM0 = { z: 1.9, cx: TB.x, cy: TTOP - 60 }, QAMB = 0.3; // stand-in hook framing
function quRoom(g: C2, p: Pal) {
  const DW = { x: 470, y: 520, w: 400, h: 400 };
  roomShell(g, p, DW, (q) => { const sky = q.createLinearGradient(0, DW.y, 0, DW.y + DW.h); sky.addColorStop(0, K(p, "#c89878", "#1a1424")); sky.addColorStop(1, K(p, "#e0b080", "#2a1a1a")); q.fillStyle = sky; q.fillRect(DW.x, DW.y, DW.w, DW.h); for (let k = 0; k < 4; k++) oilPalm(q, p, DW.x - 40 + k * 150, DW.y + DW.h + 60, 360, 601 + k, K(p, "#3a2e22", "#04060c"), { detail: false }); });
  g.fillStyle = K(p, "rgba(240,230,210,0.25)", "rgba(80,90,120,0.2)"); for (let k = 0; k < 60; k++) g.fillRect(470 + hs(k, 611) * 400, 520 + hs(k, 612) * 400, 3, 3); // dusty glass
}
function drawQuestionLocal(c: C2, p: Pal, L: LayerFn, t: number) {
  L(0.95); full(c, p, "qu:room", (g) => quRoom(g, p));
  const mf = t * 0.9; moth(c, p, 760 + 50 * Math.cos(mf), 800 + 30 * Math.sin(mf * 1.3), 1.1, t * 30);
  L(1); table(c, p, t, 1, 0);
  fogBand(c, p, 1000, 80, 0.2 * mist(t), t, 41);
}
function drawQuestion(c: C2, p: Pal, _u: number, t: number, L: LayerFn) {
  if (SAX.drawCurryTable) SAX.drawCurryTable(c, p, L, t); // no moth: hook frame 0 has none else drawQuestionLocal(c, p, L, t);
}
const questionLights = (_u: number, t: number): Light[] => {
  const hp = heartPulse(t);
  if (SAX.hookLights) return SAX.hookLights(t, 1 - qz(t)).map((l) => (l.k === "spot" && l.i > 0.5 ? { ...l, i: l.i + 0.05 * hp } : l));
  return [spot(800, 700, 700, 0.45 + 0.05 * hp, [255, 168, 120]), spot(TB.x, TTOP, 420, 0.35, [255, 168, 120])];
};
const questionCam = (_u: number, t: number) => {
  const e = SAX.HOOK_CAM0 ?? QCAM0, q = qz(t);
  return { z: lerp(1.32, e.z, q) + 0.012 * heartPulse(t) * (1 - q), cx: lerp(e.cx + 10, e.cx, q), cy: lerp(e.cy + 30, e.cy, q), rot: 0 }; // from the hook's pushed-in close back out to its frame 0
};

// ================================================================= assembly
const [ENA, ENB] = SHOT_RANGE("end");
export const SHOTS_B: Shot[] = [
  { name: "emerge", a: EMA, b: EMB, draw: drawEmerge, lights: emergeLights, dust: 0.4,
    amb: (_u, t) => (t >= E_BA && t < E_OF ? 0.5 : 0.48),
    cam: cuts([{ a: EMA, z0: 1.04, z1: 1.12, cx0: 540, cy0: 960, cx1: 560, cy1: 940 }, { a: E_BA, z0: 1.1, z1: 1.18, cx0: 520, cy0: 900, cx1: 540, cy1: 880 }, { a: E_OF, z0: 1.12, z1: 1.18, cx0: 620, cy0: 980, cx1: 640, cy1: 970 }], EMB) },
  { name: "near", a: NEA, b: NEB, draw: drawNear, lights: nearLights, dust: 0.1,
    amb: () => 0.62,
    cam: (_u, t) => ({ z: move(t, NEA, N_PU + 0.7, 1.5, 1.05), cx: move(t, NEA, N_PU + 0.7, MO.x + 20, 560), cy: move(t, NEA, N_PU + 0.7, MO.y + 40, 900), rot: 0 }) },
  { name: "invite", a: INA, b: INB, draw: drawInvite, lights: inviteLights, dust: 0.5, tint: "red",
    amb: () => 0.24,
    cam: cuts([
      { a: INA, z0: 1.14, z1: 1.2, cx0: 520, cy0: 1110, cx1: 560, cy1: 1100 },
      { a: I_LE, z0: 1.6, z1: 1.66, cx0: CH1.x + 30, cy0: 1110, cx1: CH1.x + 10 },
      { a: I_PE, z0: 1.6, z1: 1.66, cx0: 760, cy0: 1110, cx1: 740 },
      { a: I_BE, z0: 1.12, z1: 1.18, cx0: 580, cy0: 1080, cx1: 530, cy1: 1090 },
      { a: I_HO, z0: 1.45, z1: 1.52, cx0: 380, cy0: 1130, cx1: 360 },
      { a: I_KA, z0: 2.0, z1: 2.15, cx0: TB.x, cy0: TTOP - 40, cy1: TTOP - 55 },
    ], INB) },
  { name: "fear", a: FEA, b: FEB, draw: drawFear, lights: fearLights, dust: 0.55,
    amb: (_u, t) => 0.14 + 0.06 * move(t, F_KE, F_KE + 0.8, 0, 1),
    cam: cuts([
      { a: FEA, z0: 1.12, z1: 1.18, cx0: 540, cy0: 1060, cx1: 560, cy1: 1050 },
      { a: F_TA, z0: 1.7, z1: 1.8, cx0: MP.x + 20, cy0: MP.yb - ELDER * 0.8, cx1: MP.x + 30 },
      { a: F_KE, z0: 1.55, z1: 1.62, cx0: FWIN.x + 260, cy0: FWIN.y + 260, cx1: FWIN.x + 240 },
    ], FEB) },
  { name: "question", a: QUA, b: QUB, draw: drawQuestion, lights: questionLights, dust: 0.35,
    amb: (_u, t) => (SAX.HOOK_AMB ?? QAMB) + 0.05 * (1 - qz(t)), cam: questionCam },
  { name: "end", a: ENA, b: ENB, draw: (c) => { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = "#000"; c.fillRect(0, 0, W, H); c.restore(); }, lights: () => [], amb: () => 0, cam: () => ({ z: 1.04, cx: 540, cy: 960, rot: 0 }) },
];
void penyelamat; void WARM; void BEACON;
