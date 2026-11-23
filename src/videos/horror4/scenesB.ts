// Horror4 "Ikut Budak" shots B: search, nights, sound, found (true story, documentary; calm, smooth, synced).
// Static scenery is painted ONCE per pass into cached offscreen canvases; only living details are drawn per frame.
// People come from cast.ts (bomba, orangKampung, pekerja, nenek, sawit). All times from timeline.json (SHOT_RANGE / CUE / breathPhase / cricketsOn).
import { C2, Pal } from "../horror1/paint";
import { Shot, Light, RGB, SHOT_RANGE, CUE, move, settle, breathPhase, breeze, flick, cricketsOn, mist, W, H, SIZE, DUSK, DAWN, NOON, BEACON, HEADLAMP, MOON, TORCH } from "./types";
import { box, lit, fogBand, fg, hash, clamp, lerp } from "./kit";
import { bomba, orangKampung, pekerja, nenek, sawit, torchConeOf, SidePose, Joints } from "./cast";
import { sideJoints } from "../horror2/rig";

const TAU = Math.PI * 2;
type P2 = [number, number];
const sq = (x: number) => x * x;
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
/** glow that only exists in the dark pass (the lit pass gets its glow from the light map) */
function glow(c: C2, p: Pal, x: number, y: number, r: number, rgb: string, a: number) {
  if (lit(p) || a <= 0.003) return;
  const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${rgb},${clamp(a)})`); g.addColorStop(1, `rgba(${rgb},0)`);
  c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r);
}
/** vertical fog gradient sheet (both passes) */
function fogSheet(c: C2, p: Pal, y0: number, y1: number, a: number, x0 = -400, x1 = W + 400, litCol = "214,206,188", darkCol = "64,80,108") {
  const col = lit(p) ? litCol : darkCol;
  const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, `rgba(${col},0)`); g.addColorStop(0.5, `rgba(${col},${clamp(a)})`); g.addColorStop(1, `rgba(${col},0)`);
  c.fillStyle = g; c.fillRect(x0, y0, x1 - x0, y1 - y0);
}
/** per-depth silhouette fills (near → far): lit pass = ink fading into paper haze, dark pass = navy fading into moon fog */
const DEPTH_FILL = (p: Pal, k: number) => lit(p) ? ["#1c140e", "#3a3024", "#5e5242", "#857a66", "#aaa08a"][k] : ["#03050a", "#060a13", "#0a101d", "#0e1628", "#131d33"][k];

// ================= nature helpers =================
function fern(c: C2, x: number, y: number, len: number, ang: number, bend: number, col: string, seed = 0, lw = 0) {
  c.save(); c.translate(x, y); c.rotate(ang); c.fillStyle = col; c.strokeStyle = col; c.lineCap = "round";
  const pt = (f: number): P2 => [bend * len * f * f, -len * f];
  c.lineWidth = lw || Math.max(1.2, len * 0.02);
  c.beginPath(); c.moveTo(0, 0); for (let i = 1; i <= 12; i++) { const q = pt(i / 12); c.lineTo(q[0], q[1]); } c.stroke();
  const n = 11;
  for (let i = 1; i < n; i++) {
    const f = i / n, q = pt(f), a = Math.atan2(-len, 2 * bend * len * f);
    const lf = len * 0.2 * (1 - f * 0.75) * (0.85 + 0.3 * hash(seed + i));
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
function litter(c: C2, p: Pal, x0: number, y0: number, w: number, h: number, n: number, seed: number, s = 1, persp = 0) {
  const cols = lit(p) ? ["#8e7150", "#a48a5e", "#6f5a3c", "#b9a070", "#7a6a48"] : ["#0a0f1b", "#0c1220", "#080c16", "#0e1424", "#0b101c"];
  for (let i = 0; i < n; i++) {
    const fx = hash(seed + i * 1.17), fy = hash(seed + i * 2.31), x = x0 + fx * w, y = y0 + fy * h;
    const sc = s * (persp ? 0.45 + persp * fy : 1) * (0.7 + 0.6 * hash(seed + i * 3.7)), a = hash(seed + i * 4.9) * TAU;
    c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = cols[i % 5];
    c.beginPath(); c.moveTo(-9 * sc, 0); c.quadraticCurveTo(0, -4 * sc, 9 * sc, 0); c.quadraticCurveTo(0, 4 * sc, -9 * sc, 0); c.fill();
    if (lit(p) && i % 2 === 0) { c.strokeStyle = "rgba(22,14,10,0.45)"; c.lineWidth = 0.8; c.beginPath(); c.moveTo(-8 * sc, 0); c.lineTo(8 * sc, 0); c.stroke(); }
    c.restore();
  }
}
function mushroom(c: C2, p: Pal, x: number, y: number, s: number, seed: number, tilt = 0) {
  c.save(); c.translate(x, y); c.rotate(tilt);
  c.fillStyle = K(p, "#e9dcc0", "#141c2e"); c.fillRect(-s * 0.09, -s * 0.7, s * 0.18, s * 0.7);
  c.fillStyle = K(p, "#c9a878", "#121a2c"); c.beginPath(); c.ellipse(0, -s * 0.68, s * 0.45, s * 0.3, 0, Math.PI, 0); c.closePath(); c.fill();
  c.strokeStyle = ink(p); c.lineWidth = 1.2; c.stroke();
  if (lit(p)) { c.fillStyle = "rgba(250,244,226,0.8)"; for (let k = 0; k < 3; k++) { c.beginPath(); c.arc((hash(seed + k) - 0.5) * s * 0.5, -s * 0.8 - hash(seed + k * 2) * s * 0.08, s * 0.045, 0, TAU); c.fill(); } }
  c.restore();
}
function beetle(c: C2, p: Pal, x: number, y: number, ang: number, s: number, t: number, moving = 1) {
  c.save(); c.translate(x, y); c.rotate(ang); c.fillStyle = ink(p); c.strokeStyle = ink(p); c.lineWidth = Math.max(1, s * 0.09);
  for (let k = -1; k <= 1; k++) for (const sd of [-1, 1]) { const ph = moving * Math.sin(t * 7 + k * 2 + (sd > 0 ? Math.PI : 0)) * s * 0.12; c.beginPath(); c.moveTo(k * s * 0.3, 0); c.lineTo(k * s * 0.3 + ph + k * s * 0.1, sd * s * 0.55); c.stroke(); }
  c.beginPath(); c.ellipse(0, 0, s * 0.5, s * 0.32, 0, 0, TAU); c.fill(); c.beginPath(); c.arc(s * 0.55, 0, s * 0.16, 0, TAU); c.fill();
  if (lit(p)) { c.strokeStyle = "rgba(255,250,230,0.6)"; c.lineWidth = 1; c.beginPath(); c.moveTo(-s * 0.45, 0); c.lineTo(s * 0.4, 0); c.stroke(); }
  c.restore();
}
function web(c: C2, p: Pal, cx: number, cy: number, r: number, t: number, seed: number, sway = 0, dew = true) {
  c.save(); c.translate(cx, cy); c.strokeStyle = K(p, "rgba(250,246,230,0.6)", "rgba(90,110,150,0.28)"); c.lineWidth = 0.9;
  const n = 9;
  for (let i = 0; i < n; i++) { const a = (i / n) * TAU + hash(seed + i) * 0.2; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * r, Math.sin(a) * r + sway); c.stroke(); }
  c.beginPath(); for (let k = 0; k < 80; k++) { const f = k / 80, a = f * TAU * 6, rr = r * (0.12 + 0.85 * f); const xx = Math.cos(a) * rr, yy = Math.sin(a) * rr + sway * f; k ? c.lineTo(xx, yy) : c.moveTo(xx, yy); } c.stroke();
  c.fillStyle = ink(p); c.beginPath(); c.arc(0, 0, r * 0.06, 0, TAU); c.fill(); c.beginPath(); c.arc(0, r * 0.08, r * 0.045, 0, TAU); c.fill();
  if (dew && lit(p)) for (let k = 0; k < 16; k++) {
    const a = hash(seed + k * 3.1) * TAU, rr = r * (0.2 + 0.75 * hash(seed + k * 1.7)), tw = 0.4 + 0.6 * Math.max(0, Math.sin(t * 1.4 + k * 2.3));
    c.fillStyle = `rgba(255,255,250,${0.85 * tw})`; c.beginPath(); c.arc(Math.cos(a) * rr, Math.sin(a) * rr + (sway * rr) / r, 1.2 + 1.2 * tw, 0, TAU); c.fill();
  }
  c.restore();
}
/** one water drop cycle: hangs + swells, falls, small ring where it lands */
function drip(c: C2, p: Pal, x: number, y0: number, y1: number, t: number, period: number, seed: number, s = 1) {
  const ph = (((t + hash(seed) * period) % period) + period) % period / period;
  c.fillStyle = K(p, "rgba(236,242,246,0.9)", "rgba(120,140,180,0.55)");
  if (ph < 0.78) { const g = ph / 0.78; c.beginPath(); c.ellipse(x, y0 + 2 * s * g, 1.5 * s * (0.5 + g * 0.6), 2.3 * s * (0.5 + g * 0.7), 0, 0, TAU); c.fill(); }
  else { const f = (ph - 0.78) / 0.22, yy = y0 + (y1 - y0) * f * f; c.beginPath(); c.ellipse(x, yy, 1.3 * s, 3.4 * s, 0, 0, TAU); c.fill(); }
  if (ph < 0.3) { const r = 3 + ph * 40 * s; c.strokeStyle = K(p, `rgba(240,244,248,${0.6 * (1 - ph / 0.3)})`, `rgba(110,130,170,${0.35 * (1 - ph / 0.3)})`); c.lineWidth = 1.2; c.beginPath(); c.ellipse(x, y1, r, r * 0.3, 0, 0, TAU); c.stroke(); }
}
function moth(c: C2, p: Pal, x: number, y: number, s: number, flap: number) {
  c.fillStyle = K(p, "#5a4a38", "#1a2236");
  for (const sd of [-1, 1]) { c.beginPath(); c.ellipse(x + sd * s * 0.5, y, s * 0.55, s * (0.25 + 0.3 * Math.abs(flap)), sd * 0.4, 0, TAU); c.fill(); }
  c.fillStyle = ink(p); c.beginPath(); c.ellipse(x, y, s * 0.12, s * 0.35, 0, 0, TAU); c.fill();
}
/** firefly: soft blink (smooth) */
function firefly(c: C2, p: Pal, x: number, y: number, on: number) {
  if (on <= 0.02) return;
  c.fillStyle = K(p, `rgba(255,246,190,${on})`, `rgba(230,255,170,${0.85 * on})`); c.beginPath(); c.arc(x, y, 2.2, 0, TAU); c.fill();
  glow(c, p, x, y, 14, "200,255,150", 0.35 * on);
}
/** flying bird silhouette (wings flap with phase) */
function bird(c: C2, p: Pal, x: number, y: number, s: number, flap: number, col?: string) {
  const f = Math.sin(flap);
  c.strokeStyle = col ?? ink(p); c.lineWidth = Math.max(1.2, s * 0.14); c.lineCap = "round";
  c.beginPath(); c.moveTo(x - s, y - s * 0.5 * f); c.quadraticCurveTo(x - s * 0.45, y - s * 0.35 - s * 0.2 * f, x, y); c.quadraticCurveTo(x + s * 0.45, y - s * 0.35 - s * 0.2 * f, x + s, y - s * 0.5 * f); c.stroke();
  c.fillStyle = col ?? ink(p); c.beginPath(); c.ellipse(x, y + s * 0.05, s * 0.22, s * 0.1, 0, 0, TAU); c.fill();
}
function bat(c: C2, p: Pal, x: number, y: number, s: number, flap: number) {
  const f = Math.sin(flap); c.fillStyle = ink(p);
  c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x - s * 0.5, y - s * 0.6 * f, x - s, y - s * 0.15 * f); c.lineTo(x - s * 0.7, y + s * 0.1); c.lineTo(x - s * 0.45, y + s * 0.02); c.lineTo(x - s * 0.25, y + s * 0.15);
  c.lineTo(x, y + s * 0.12); c.lineTo(x + s * 0.25, y + s * 0.15); c.lineTo(x + s * 0.45, y + s * 0.02); c.lineTo(x + s * 0.7, y + s * 0.1); c.lineTo(x + s, y - s * 0.15 * f); c.quadraticCurveTo(x + s * 0.5, y - s * 0.6 * f, x, y); c.fill();
}
/** loose oil-palm fruitlet (ripe: orange-red with dark cap) */
function fruitlet(c: C2, p: Pal, x: number, y: number, r: number, seed: number) {
  c.fillStyle = K(p, ["#c8502a", "#a8361e", "#d8702e"][Math.floor(hash(seed) * 3)], "#120c14"); c.beginPath(); c.ellipse(x, y, r, r * 0.78, hash(seed + 1) * 3, 0, TAU); c.fill();
  c.fillStyle = K(p, "#2a1610", "#05060b"); c.beginPath(); c.ellipse(x - r * 0.3, y - r * 0.2, r * 0.5, r * 0.4, 0, 0, TAU); c.fill();
  if (lit(p)) { c.fillStyle = "rgba(255,236,200,0.6)"; c.beginPath(); c.arc(x + r * 0.35, y - r * 0.3, r * 0.22, 0, TAU); c.fill(); }
}
/** fresh fruit bunch (tandan): spiky oval cluster of fruitlets. (x,y) = bottom centre; s = bunch width */
function tandan(c: C2, p: Pal, x: number, y: number, s: number, seed: number) {
  const cy = y - s * 0.38;
  c.fillStyle = K(p, "#3a1c12", "#06070d"); c.beginPath(); c.ellipse(x, cy, s * 0.5, s * 0.4, 0, 0, TAU); c.fill();
  c.strokeStyle = K(p, "#2a1a10", "#04060b"); c.lineWidth = Math.max(1, s * 0.025);
  for (let k = 0; k < 16; k++) { const a = hash(seed + k) * TAU, r0 = s * 0.42; c.beginPath(); c.moveTo(x + Math.cos(a) * r0 * 0.8, cy + Math.sin(a) * r0 * 0.64); c.lineTo(x + Math.cos(a) * r0 * 1.25, cy + Math.sin(a) * r0 * 1.0); c.stroke(); }
  const n = Math.min(26, Math.max(6, Math.round(s / 4)));
  for (let k = 0; k < n; k++) { const a = hash(seed * 3 + k) * TAU, d = Math.sqrt(hash(seed * 5 + k * 1.3)) * 0.38 * s; fruitlet(c, p, x + Math.cos(a) * d, cy + Math.sin(a) * d * 0.8, s * 0.075, seed * 7 + k); }
}
/** fallen frond lying on the ground: rachis + leaflets both sides (side/three-quarter view). dry 0..1 */
function frondGround(c: C2, p: Pal, x: number, y: number, len: number, ang: number, seed: number, dry = 1, squash = 0.35) {
  c.save(); c.translate(x, y); c.scale(1, squash > 0 ? 1 : 1); c.rotate(ang);
  const col = K(p, dry > 0.5 ? "#7e6440" : "#4a5230", "#070b15"), leaf = K(p, dry > 0.5 ? "#9a7c50" : "#5e6a3a", "#0a0f1c");
  c.strokeStyle = col; c.lineCap = "round"; c.lineWidth = Math.max(1.5, len * 0.025);
  c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(len * 0.5, -len * 0.06, len, len * 0.02); c.stroke();
  c.strokeStyle = leaf; c.lineWidth = Math.max(1, len * 0.008);
  c.beginPath();
  const n = Math.max(8, Math.round(len / 14));
  for (let i = 1; i < n; i++) {
    const f = i / n, bx = len * f, by = -len * 0.06 * 4 * f * (1 - f) + len * 0.02 * f, L = len * 0.16 * (1 - 0.6 * Math.abs(f - 0.45)) * (0.7 + 0.5 * hash(seed + i));
    for (const sd of [-1, 1]) { const a = sd * (0.9 + 0.5 * hash(seed + i * 3 + sd)) + 0.3; c.moveTo(bx, by); c.lineTo(bx + Math.cos(a) * L * 0.6, by + Math.sin(a) * L * squash * 2); }
  }
  c.stroke(); c.restore();
}
/** termite mound (busut) */
function busut(c: C2, p: Pal, x: number, y: number, s: number, seed: number) {
  const pts: P2[] = [];
  for (let k = 0; k <= 12; k++) { const f = k / 12, a = Math.PI * f; const r = s * (0.5 + 0.12 * hash(seed + k)); pts.push([x - Math.cos(a) * r * 0.9, y - Math.sin(a) * r * (1.2 + 0.3 * Math.sin(f * 9 + seed))]); }
  c.fillStyle = K(p, "#9a6a44", "#0b101c"); c.beginPath(); pts.forEach(([a, b], i) => (i ? c.lineTo(a, b) : c.moveTo(a, b))); c.closePath(); c.fill();
  c.strokeStyle = ink(p); c.lineWidth = 1.4; c.stroke();
  if (lit(p)) { c.strokeStyle = "rgba(40,24,14,0.5)"; c.lineWidth = 1; for (let k = 0; k < 7; k++) { const yy = y - s * (0.1 + 0.13 * k); c.beginPath(); c.moveTo(x - s * 0.4 * (1 - k * 0.1), yy); c.quadraticCurveTo(x, yy - 4, x + s * 0.4 * (1 - k * 0.1), yy + 2); c.stroke(); } }
}
/** trunk-base adventitious roots of an oil palm (mass of short roots fanning out) */
function palmRoots(c: C2, p: Pal, x: number, y: number, w: number, seed: number) {
  c.strokeStyle = K(p, "#5a3e28", "#05080f"); c.lineCap = "round";
  for (let k = 0; k < 26; k++) {
    const f = (k / 25) * 2 - 1, sx = x + f * w * 0.45, ex = x + f * w * (0.62 + 0.25 * hash(seed + k)), ey = y + 4 + 10 * hash(seed + k * 2);
    c.lineWidth = 2 + 3 * hash(seed + k * 3); c.beginPath(); c.moveTo(sx, y - w * 0.12 * (1 - Math.abs(f))); c.quadraticCurveTo((sx + ex) / 2, ey - 6, ex, ey); c.stroke();
  }
}
/** trunk section covered in old frond bases ("boots") with ferns & moss inside. (x0,y0)-(x1,y1): left/right edge at bottom, top y */
function bootTrunk(c: C2, p: Pal, xc: number, yTop: number, yBot: number, w: number, seed: number, detail = 1) {
  // core
  c.fillStyle = K(p, "#4a3a28", "#04070d"); c.fillRect(xc - w * 0.5, yTop, w, yBot - yTop);
  // boots: overlapping upward-cut stumps in a spiral pattern
  const rows = Math.max(3, Math.round((yBot - yTop) / (w * 0.32)));
  for (let r = 0; r < rows; r++) {
    const y = yBot - (r + 0.5) * ((yBot - yTop) / rows) + (hash(seed + r * 5.3) - 0.5) * w * 0.12, off = (r % 2) * 0.5 + (hash(seed + r * 2.9) - 0.5) * 0.3;
    for (let k = -1; k <= 2; k++) {
      const s = seed + r * 7 + k, bx = xc + (k - 0.5 + off + (hash(s * 1.9) - 0.5) * 0.35) * w * 0.42, bw = w * (0.3 + 0.14 * hash(s * 2.3)), bh = w * (0.24 + 0.12 * hash(s * 3.7));
      if (bx < xc - w * 0.62 || bx > xc + w * 0.62) continue;
      c.fillStyle = K(p, ["#6a5034", "#5a4430", "#7a5e3c"][Math.floor(hash(s) * 3)], ["#070b15", "#060a12", "#080c17"][Math.floor(hash(s) * 3)]);
      c.beginPath(); c.moveTo(bx - bw * 0.5, y + bh * 0.4); c.lineTo(bx - bw * 0.35, y - bh * 0.5); c.lineTo(bx + bw * 0.35, y - bh * 0.65 - bh * 0.2 * hash(s * 2)); c.lineTo(bx + bw * 0.5, y + bh * 0.4); c.closePath(); c.fill();
      c.strokeStyle = ink(p); c.lineWidth = Math.max(1, w * 0.012); c.stroke();
      if (lit(p) && detail > 0) { c.strokeStyle = "rgba(244,234,210,0.4)"; c.lineWidth = Math.max(0.8, w * 0.006); c.beginPath(); c.moveTo(bx - bw * 0.3, y - bh * 0.4); c.lineTo(bx + bw * 0.3, y - bh * 0.55); c.stroke(); }
      // the dark pocket inside the boot where debris + ferns sit
      c.fillStyle = K(p, "#20160e", "#020308"); c.beginPath(); c.ellipse(bx, y - bh * 0.42, bw * 0.3, bh * 0.12, -0.1, 0, TAU); c.fill();
      if (detail > 0 && hash(s * 4.1) > 0.72) fern(c, bx, y - bh * 0.45, w * (0.35 + 0.3 * hash(s)), (hash(s * 5) - 0.5) * 1.6, (hash(s * 6) - 0.5) * 0.6, K(p, "#4e5a30", "#07101a"), s, Math.max(1, w * 0.01));
      if (detail > 0 && hash(s * 6.3) > 0.8) { c.fillStyle = K(p, "rgba(104,116,70,0.85)", "rgba(9,16,28,0.9)"); c.beginPath(); c.ellipse(bx - bw * 0.2, y + bh * 0.1, bw * 0.22, bh * 0.15, 0.3, 0, TAU); c.fill(); }
    }
  }
}
/** painted block / tree number on a trunk (estate census mark) */
function trunkMark(c: C2, p: Pal, x: number, y: number, s: number, txt: string) {
  c.fillStyle = K(p, "#ece3cc", "#1a2236"); c.fillRect(x - s * 0.9, y - s * 0.55, s * 1.8, s * 1.1);
  c.fillStyle = K(p, "#a8301e", "#0c1020"); c.font = `bold ${Math.round(s * 0.8)}px 'Courier New', monospace`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(txt, x, y + s * 0.05);
}
function puddle(c: C2, p: Pal, x: number, y: number, rx: number, ry: number, skyLit: string, skyDark: string) {
  c.fillStyle = K(p, skyLit, skyDark); c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fill();
  c.strokeStyle = K(p, "rgba(60,36,20,0.6)", "rgba(2,3,8,0.7)"); c.lineWidth = 1.5; c.stroke();
  if (lit(p)) { c.strokeStyle = "rgba(255,250,236,0.55)"; c.lineWidth = 1.2; c.beginPath(); c.moveTo(x - rx * 0.5, y - ry * 0.2); c.lineTo(x + rx * 0.2, y - ry * 0.3); c.stroke(); }
}
/** wheelbarrow (kereta sorong) with a load of fruit bunches. (x,y) = wheel contact; s = length; dir = +1 handles to the left */
function wheelbarrow(c: C2, p: Pal, x: number, y: number, s: number, dir: 1 | -1, load: number, seed: number) {
  c.save(); c.translate(x, y); c.scale(dir, 1);
  const r = s * 0.17;
  c.strokeStyle = ink(p); c.lineWidth = Math.max(1.5, s * 0.022); c.lineCap = "round";
  c.beginPath(); c.moveTo(0, -r); c.lineTo(-s * 0.95, -s * 0.42); c.moveTo(-s * 0.3, -r * 1.6); c.lineTo(-s * 0.55, 0); c.stroke(); // handles + leg
  c.fillStyle = K(p, "#8a8a7a", "#0d1424");
  c.beginPath(); c.moveTo(-s * 0.08, -r * 1.2); c.lineTo(-s * 0.62, -s * 0.36); c.lineTo(-s * 0.68, -s * 0.62); c.lineTo(s * 0.12, -s * 0.6); c.closePath(); c.fill(); c.stroke();
  if (lit(p)) { c.strokeStyle = "rgba(120,60,30,0.5)"; c.lineWidth = 2; for (let k = 0; k < 4; k++) { c.beginPath(); c.moveTo(-s * (0.1 + 0.14 * k), -s * 0.58); c.lineTo(-s * (0.12 + 0.13 * k), -s * 0.45 - 6 * hash(seed + k)); c.stroke(); } }
  if (load > 0) for (let k = 0; k < 3; k++) tandan(c, p, -s * (0.12 + 0.2 * k), -s * 0.56 - (k === 1 ? s * 0.07 : 0), s * 0.3, seed + k * 5);
  c.fillStyle = K(p, "#1c1612", "#020306"); c.beginPath(); c.arc(0, -r, r, 0, TAU); c.fill();
  c.fillStyle = K(p, "#8a8478", "#1a2236"); c.beginPath(); c.arc(0, -r, r * 0.35, 0, TAU); c.fill();
  c.restore();
}
/** fruit collection platform (simple timber platform where bunches are piled) */
function platform(c: C2, p: Pal, x: number, y: number, w: number, seed: number) {
  const h = w * 0.12;
  c.fillStyle = K(p, "#8e7150", "#0a0f1b"); c.fillRect(x - w / 2, y - h, w, h * 0.35);
  c.strokeStyle = ink(p); c.lineWidth = 1.4; c.strokeRect(x - w / 2, y - h, w, h * 0.35);
  for (const lx of [-0.45, 0, 0.45]) { c.fillStyle = K(p, "#6f5a3c", "#080c16"); c.fillRect(x + lx * w - 3, y - h * 0.65, 6, h * 0.65); }
  for (let k = 0; k < 5; k++) tandan(c, p, x - w * 0.32 + k * w * 0.16 + (hash(seed + k) - 0.5) * 6, y - h, w * 0.17, seed + k * 3);
  for (let k = 0; k < 3; k++) tandan(c, p, x - w * 0.2 + k * w * 0.18, y - h - w * 0.1, w * 0.16, seed + 40 + k);
}

// ================= vehicles + props (mine) =================
/** BOMBA fire lorry, side view facing +x. x0 = rear, y = ground, hh = total height (≈ 3.1 m) */
function lorry(g: C2, p: Pal, x0: number, y: number, hh: number) {
  const s = hh / 3.1, len = 8.0 * s, xf = x0 + len, xc = xf - 2.6 * s;
  const red = K(p, "#b23a2c", "#170c14"), red2 = K(p, "#7e261e", "#10080f"), wht = K(p, "#ece3cc", "#222b40"), chrome = K(p, "#d8d2c2", "#2a3550"), tyre = K(p, "#1c1612", "#020306"), glass = K(p, "#b7a49a", "#16223a");
  // under-body shadow
  g.fillStyle = K(p, "rgba(40,20,10,0.35)", "rgba(0,0,0,0.5)"); g.beginPath(); g.ellipse(x0 + len / 2, y + 2, len * 0.55, 0.22 * s, 0, 0, TAU); g.fill();
  // chassis rail + fuel tank + suction hose tube
  g.fillStyle = K(p, "#2a221c", "#04060c"); g.fillRect(x0 + 0.2 * s, y - 1.12 * s, len - 0.4 * s, 0.26 * s);
  box(g, p, x0 + 3.3 * s, y - 1.0 * s, 0.9 * s, 0.42 * s, K(p, "#6a6a60", "#0b1120"), 0.5, 3, 0.8, 1.5);
  g.fillStyle = K(p, "#3a3a34", "#05070d"); g.fillRect(x0 + 0.5 * s, y - 1.38 * s, 4.2 * s, 0.2 * s);
  if (lit(p)) { g.strokeStyle = "rgba(240,230,210,0.5)"; g.lineWidth = 1; for (let k = 0; k < 40; k++) { const xx = x0 + 0.55 * s + k * 0.105 * s; g.beginPath(); g.moveTo(xx, y - 1.37 * s); g.lineTo(xx, y - 1.19 * s); g.stroke(); } }
  // body
  box(g, p, x0, y - 3.0 * s, xc - x0, 1.75 * s, red, 0.35, 11, 1.2, 2.5);
  // upper lettering band
  g.fillStyle = red2; g.fillRect(x0 + 0.1 * s, y - 2.95 * s, xc - x0 - 0.2 * s, 0.55 * s);
  g.fillStyle = wht; g.font = `bold ${Math.round(0.46 * s)}px Impact, 'Arial Black', sans-serif`; g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText("B O M B A", x0 + (xc - x0) * 0.5, y - 2.66 * s);
  g.font = `bold ${Math.round(0.16 * s)}px 'Courier New', monospace`; g.fillText("BBP PONTIAN BARU", x0 + (xc - x0) * 0.5, y - 2.31 * s);
  // roller-shutter lockers (3 bays) with slats + lift bars
  const bays = [[x0 + 0.25 * s, 1.55 * s], [x0 + 1.95 * s, 1.55 * s], [x0 + 3.65 * s, 1.6 * s]] as [number, number][];
  for (const [bx, bw] of bays) {
    g.fillStyle = K(p, "#c9c2b0", "#1a2236"); g.fillRect(bx, y - 2.2 * s, bw, 0.95 * s);
    g.strokeStyle = K(p, "rgba(30,20,14,0.55)", "rgba(0,0,0,0.5)"); g.lineWidth = 1;
    for (let k = 1; k < 14; k++) { const yy = y - 2.2 * s + k * 0.068 * s; g.beginPath(); g.moveTo(bx, yy); g.lineTo(bx + bw, yy); g.stroke(); }
    g.strokeStyle = ink(p); g.lineWidth = 2; g.strokeRect(bx, y - 2.2 * s, bw, 0.95 * s);
    g.fillStyle = chrome; g.fillRect(bx + bw * 0.25, y - 1.33 * s, bw * 0.5, 0.05 * s);
  }
  // battenburg reflective band (red / yellow blocks)
  for (let k = 0; k < 18; k++) { g.fillStyle = k % 2 ? K(p, "#e0b640", "#2c2a2a") : K(p, "#c0392b", "#1a0c14"); g.fillRect(x0 + k * ((xc - x0) / 18), y - 1.24 * s, (xc - x0) / 18 + 0.5, 0.2 * s); }
  // roof ladder (on its side) with brackets
  const ly = y - 3.0 * s;
  g.strokeStyle = K(p, "#c8c0ae", "#26304a"); g.lineWidth = Math.max(2, 0.06 * s);
  g.beginPath(); g.moveTo(x0 - 0.3 * s, ly - 0.16 * s); g.lineTo(xc + 0.6 * s, ly - 0.16 * s); g.moveTo(x0 - 0.3 * s, ly - 0.36 * s); g.lineTo(xc + 0.6 * s, ly - 0.36 * s); g.stroke();
  g.lineWidth = Math.max(1.2, 0.035 * s); g.beginPath(); for (let k = 0; k < 22; k++) { const xx = x0 - 0.2 * s + k * 0.27 * s; g.moveTo(xx, ly - 0.16 * s); g.lineTo(xx, ly - 0.36 * s); } g.stroke();
  g.fillStyle = ink(p); for (const bx of [x0 + 0.6 * s, x0 + 2.6 * s, x0 + 4.6 * s]) g.fillRect(bx, ly - 0.16 * s, 0.08 * s, 0.16 * s);
  // tail light + reflector
  g.fillStyle = K(p, "#d83020", "#2a0a10"); g.fillRect(x0 + 0.02 * s, y - 1.5 * s, 0.12 * s, 0.3 * s);
  // cab
  const ct = y - 2.85 * s;
  const cab: P2[] = [[xc + 0.06 * s, y - 0.95 * s], [xc + 0.06 * s, ct], [xf - 0.55 * s, ct], [xf - 0.08 * s, y - 1.95 * s], [xf, y - 0.95 * s]];
  g.fillStyle = red; g.beginPath(); cab.forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b))); g.closePath(); g.fill(); g.strokeStyle = ink(p); g.lineWidth = 2.5; g.stroke();
  // windows (crew cab: two) + windscreen sliver reflecting the dusk sky
  g.fillStyle = glass;
  g.fillRect(xc + 0.25 * s, ct + 0.2 * s, 0.85 * s, 0.62 * s); g.beginPath(); g.moveTo(xc + 1.25 * s, ct + 0.2 * s); g.lineTo(xf - 0.62 * s, ct + 0.2 * s); g.lineTo(xf - 0.3 * s, ct + 0.82 * s); g.lineTo(xc + 1.25 * s, ct + 0.82 * s); g.closePath(); g.fill();
  g.beginPath(); g.moveTo(xf - 0.5 * s, ct + 0.08 * s); g.lineTo(xf - 0.12 * s, y - 1.98 * s); g.lineTo(xf - 0.2 * s, y - 1.98 * s); g.lineTo(xf - 0.58 * s, ct + 0.08 * s); g.closePath(); g.fill();
  if (lit(p)) { g.strokeStyle = "rgba(255,246,230,0.6)"; g.lineWidth = 2; g.beginPath(); g.moveTo(xc + 0.35 * s, ct + 0.75 * s); g.lineTo(xc + 0.7 * s, ct + 0.28 * s); g.moveTo(xc + 1.4 * s, ct + 0.75 * s); g.lineTo(xc + 1.75 * s, ct + 0.28 * s); g.stroke(); }
  g.strokeStyle = ink(p); g.lineWidth = 2; g.strokeRect(xc + 0.25 * s, ct + 0.2 * s, 0.85 * s, 0.62 * s);
  // door seams, handles, crest + small lettering
  g.beginPath(); g.moveTo(xc + 1.18 * s, ct + 0.1 * s); g.lineTo(xc + 1.18 * s, y - 1.0 * s); g.moveTo(xf - 0.35 * s, ct + 0.9 * s); g.lineTo(xf - 0.35 * s, y - 1.0 * s); g.stroke();
  g.fillStyle = chrome; g.fillRect(xc + 0.95 * s, ct + 0.95 * s, 0.16 * s, 0.05 * s); g.fillRect(xf - 0.6 * s, ct + 0.95 * s, 0.16 * s, 0.05 * s);
  g.fillStyle = K(p, "#e0b640", "#2c2a2a"); g.beginPath(); g.arc(xc + 1.75 * s, y - 1.55 * s, 0.2 * s, 0, TAU); g.fill(); g.strokeStyle = ink(p); g.lineWidth = 1.2; g.stroke();
  g.fillStyle = wht; g.font = `bold ${Math.round(0.17 * s)}px Impact, 'Arial Black', sans-serif`; g.textAlign = "center"; g.fillText("BOMBA", xc + 0.7 * s, y - 1.55 * s);
  // battenburg band on cab too
  for (let k = 0; k < 7; k++) { g.fillStyle = k % 2 ? K(p, "#e0b640", "#2c2a2a") : K(p, "#c0392b", "#1a0c14"); g.fillRect(xc + 0.06 * s + k * ((xf - xc - 0.1 * s) / 7), y - 1.24 * s, (xf - xc - 0.1 * s) / 7 + 0.5, 0.2 * s); }
  // mirror arm + mirror, step, bumper, headlamp housing
  g.strokeStyle = ink(p); g.lineWidth = 2; g.beginPath(); g.moveTo(xf - 0.5 * s, ct + 0.3 * s); g.lineTo(xf - 0.05 * s, ct + 0.15 * s); g.lineTo(xf + 0.05 * s, ct + 0.3 * s); g.stroke();
  g.fillStyle = ink(p); g.fillRect(xf + 0.02 * s, ct + 0.26 * s, 0.07 * s, 0.32 * s);
  g.fillStyle = K(p, "#8a8478", "#0d1424"); g.fillRect(xc + 0.3 * s, y - 0.92 * s, 1.0 * s, 0.1 * s); g.fillRect(xf - 0.1 * s, y - 1.05 * s, 0.25 * s, 0.35 * s);
  g.fillStyle = K(p, "#f4ecd8", "#2a3550"); g.fillRect(xf - 0.05 * s, y - 1.45 * s, 0.1 * s, 0.22 * s);
  // lightbar base on the roof (domes are live)
  g.fillStyle = ink(p); g.fillRect(xc + 0.5 * s, ct - 0.1 * s, 1.5 * s, 0.1 * s);
  // wheel arches + wheels with hubs + nuts
  for (const ax of [x0 + 1.55 * s, x0 + 2.9 * s, xf - 1.3 * s]) {
    g.fillStyle = K(p, "#2a1c16", "#03050a"); g.beginPath(); g.arc(ax, y - 0.5 * s, 0.62 * s, Math.PI, 0); g.fill();
    g.fillStyle = tyre; g.beginPath(); g.arc(ax, y - 0.5 * s, 0.5 * s, 0, TAU); g.fill();
    g.fillStyle = chrome; g.beginPath(); g.arc(ax, y - 0.5 * s, 0.25 * s, 0, TAU); g.fill(); g.strokeStyle = ink(p); g.lineWidth = 1.5; g.stroke();
    g.fillStyle = ink(p); for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU; g.beginPath(); g.arc(ax + Math.cos(a) * 0.15 * s, y - 0.5 * s + Math.sin(a) * 0.15 * s, 0.025 * s, 0, TAU); g.fill(); }
    if (lit(p)) { g.strokeStyle = "rgba(200,190,170,0.35)"; g.lineWidth = 1; g.beginPath(); g.arc(ax, y - 0.5 * s, 0.42 * s, 3.6, 5.2); g.stroke(); }
  }
  // mud flap
  g.fillStyle = ink(p); g.fillRect(x0 + 3.5 * s, y - 0.75 * s, 0.08 * s, 0.6 * s);
}
const lorryGeom = (x0: number, y: number, hh: number) => { const s = hh / 3.1, len = 8 * s, xf = x0 + len, xc = xf - 2.6 * s; return { s, xf, xc, ct: y - 2.85 * s, beacon: [xc + 1.25 * s, y - 3.0 * s] as P2, lamp: [xf + 0.02 * s, y - 1.34 * s] as P2, exhaust: [x0 + 2.3 * s, y - 0.9 * s] as P2 }; };

/** kapcai (underbone motorbike), side view facing dir. (x,y) = rear-wheel ground contact; hp = rider standing height (scale) */
function kapcai(c: C2, p: Pal, x: number, y: number, hp: number, dir: 1 | -1, rot: number, lampOn: number) {
  const m = hp / 1.7, r = 0.29 * m, wb = 1.24 * m;
  c.save(); c.translate(x, y); c.scale(dir, 1);
  const body = K(p, "#2e4a6a", "#0a1020"), dk = K(p, "#1c1612", "#020306"), chrome = K(p, "#cfc8b8", "#26304a");
  for (const wx of [0, wb]) {
    c.fillStyle = dk; c.beginPath(); c.arc(wx, -r, r, 0, TAU); c.fill();
    c.fillStyle = K(p, "#8a8478", "#121a2c"); c.beginPath(); c.arc(wx, -r, r * 0.68, 0, TAU); c.fill();
    c.fillStyle = dk; c.beginPath(); c.arc(wx, -r, r * 0.6, 0, TAU); c.fill();
    c.strokeStyle = chrome; c.lineWidth = Math.max(1, m * 0.012); c.beginPath(); for (let k = 0; k < 5; k++) { const a = rot + (k / 5) * TAU; c.moveTo(wx, -r); c.lineTo(wx + Math.cos(a) * r * 0.62, -r + Math.sin(a) * r * 0.62); } c.stroke();
    c.fillStyle = chrome; c.beginPath(); c.arc(wx, -r, r * 0.12, 0, TAU); c.fill();
  }
  // swingarm + rear shock + chain guard + exhaust
  c.strokeStyle = dk; c.lineWidth = m * 0.04; c.beginPath(); c.moveTo(0, -r); c.lineTo(wb * 0.38, -r * 1.35); c.moveTo(0, -r); c.lineTo(wb * 0.05, -r * 2.5); c.stroke();
  c.strokeStyle = chrome; c.lineWidth = m * 0.035; c.beginPath(); c.moveTo(-r * 0.4, -r * 0.75); c.quadraticCurveTo(wb * 0.2, -r * 0.6, wb * 0.45, -r * 1.05); c.stroke();
  // underbone frame + leg shield + front fork
  c.strokeStyle = body; c.lineWidth = m * 0.06; c.beginPath(); c.moveTo(wb * 0.3, -r * 1.5); c.quadraticCurveTo(wb * 0.55, -r * 1.2, wb * 0.82, -r * 3.0); c.stroke();
  c.fillStyle = body; c.beginPath(); c.moveTo(wb * 0.7, -r * 1.4); c.quadraticCurveTo(wb * 0.66, -r * 2.6, wb * 0.82, -r * 3.3); c.lineTo(wb * 0.9, -r * 3.2); c.quadraticCurveTo(wb * 0.78, -r * 2.2, wb * 0.82, -r * 1.3); c.closePath(); c.fill();
  c.strokeStyle = chrome; c.lineWidth = m * 0.035; c.beginPath(); c.moveTo(wb, -r); c.lineTo(wb * 0.86, -r * 3.4); c.stroke();
  // rear body cowl + seat + rack + tail light
  c.fillStyle = body; c.beginPath(); c.moveTo(-r * 0.6, -r * 2.15); c.quadraticCurveTo(wb * 0.2, -r * 2.5, wb * 0.5, -r * 2.2); c.lineTo(wb * 0.45, -r * 1.55); c.quadraticCurveTo(wb * 0.1, -r * 1.4, -r * 0.5, -r * 1.7); c.closePath(); c.fill();
  c.fillStyle = dk; c.beginPath(); c.moveTo(-r * 0.3, -r * 2.25); c.quadraticCurveTo(wb * 0.15, -r * 2.7, wb * 0.52, -r * 2.35); c.lineTo(wb * 0.5, -r * 2.15); c.lineTo(-r * 0.3, -r * 2.1); c.closePath(); c.fill();
  c.strokeStyle = chrome; c.lineWidth = m * 0.02; c.beginPath(); c.moveTo(-r * 0.75, -r * 2.25); c.lineTo(-r * 0.05, -r * 2.25); c.stroke();
  c.fillStyle = K(p, "#d83020", `rgba(255,60,40,${0.5 + 0.4 * lampOn})`); c.fillRect(-r * 0.75, -r * 2.15, r * 0.25, r * 0.16);
  // handlebar + headlamp cowl + front basket
  c.strokeStyle = dk; c.lineWidth = m * 0.035; c.beginPath(); c.moveTo(wb * 0.86, -r * 3.4); c.lineTo(wb * 0.74, -r * 3.62); c.stroke();
  c.fillStyle = body; c.beginPath(); c.ellipse(wb * 0.9, -r * 3.35, r * 0.28, r * 0.2, 0.3, 0, TAU); c.fill();
  c.fillStyle = K(p, "#f4ecd8", `rgba(240,246,255,${0.35 + 0.6 * lampOn})`); c.beginPath(); c.ellipse(wb * 0.98, -r * 3.32, r * 0.08, r * 0.13, 0, 0, TAU); c.fill();
  c.strokeStyle = K(p, "#5a5a50", "#0d1424"); c.lineWidth = Math.max(1, m * 0.012); c.strokeRect(wb * 0.95, -r * 3.15, r * 0.7, r * 0.5);
  c.beginPath(); for (let k = 1; k < 4; k++) { c.moveTo(wb * 0.95 + (k * r * 0.7) / 4, -r * 3.15); c.lineTo(wb * 0.95 + (k * r * 0.7) / 4, -r * 2.65); } c.stroke();
  // footpeg + side stand
  c.fillStyle = dk; c.fillRect(wb * 0.38, -r * 1.05, r * 0.3, r * 0.08);
  c.restore();
  return { seat: [x + dir * wb * 0.18, y - r * 2.35] as P2, bar: [x + dir * wb * 0.74, y - r * 3.62] as P2, peg: [x + dir * wb * 0.45, y - r * 1.0] as P2, lamp: [x + dir * wb * 0.99, y - r * 3.32] as P2, tail: [x - dir * r * 0.6, y - r * 2.1] as P2, exhaust: [x - dir * r * 0.4, y - r * 0.75] as P2 };
}

/** horizontal mirror-flip of everything drawn in fn around x (2D "turn"); k in [-1,1] */
function flipAt(c: C2, x: number, k: number, fn: () => void) { c.save(); c.translate(x, 0); c.scale(k, 1); c.translate(-x, 0); fn(); c.restore(); }
/** integral of an eased 0→1 speed ramp of duration R (smoothstep), from time 0 to tau */
const rampInt = (tau: number, R: number) => { if (tau <= 0) return 0; if (tau >= R) return tau - R / 2; const x = tau / R; return R * (x * x * x - (x * x * x * x) / 2); };

// joints of the last drawn figures (lights() runs right after draw() in the engine; fallback = recompute)
const JC = new Map<string, { t: number; J: Joints; flipX?: number; k?: number }>();

/** a row of palms (cast sawit) at one depth: ground y, person scale hp (px), parallax-free (drawn inside a cached layer) */
function palmRow(g: C2, p: Pal, y: number, hp: number, x0: number, x1: number, off: number, seed: number, fill: string, t = 0, sway = 1) {
  const sp = (9 / 1.7) * hp, th = 2.5 * hp;
  for (let x = x0 + off * sp, k = 0; x < x1 + sp; x += sp, k++) {
    const jx = x + (hash(seed + k * 3.3) - 0.5) * sp * 0.18, hh = th * (0.85 + 0.3 * hash(seed + k * 1.7));
    sawit(g, p, jx, y, hh, fill, { t, seed: seed + k, sway, fruit: hash(seed + k * 2.9) > 0.4 });
  }
}

// ======================================================================
// 1. SEARCH: 26 May, 6 pm. The BOMBA lorry at the estate edge (slow rotating beacon), firefighters + villagers with torches.
//    [sektor] they split into two groups (beams diverge), [orangKampung] more villagers + motorbikes with headlamps arrive.
// ======================================================================
const [seA, seB] = SHOT_RANGE("search");
const KEB = CUE("kebun"), SEK = CUE("sektor"), OKG = CUE("orangKampung"), MEN = CUE("mencari");
const SE_YH = 800;
const seH = (y: number) => (y - SE_YH) * 1.3;            // standing adult height at ground y (farther = smaller AND higher)
const LO = { x0: -60, y: 925 }; const LO_H = 370;
const LG = lorryGeom(LO.x0, LO.y, LO_H);
const SE_LINES: [number, number, number][] = [[812, 0.55, 4], [826, 0.65, 3], [845, 0.75, 2], [866, 0.85, 1]]; // ground y, depth, fill index
type SP = { id: string; kind: "b" | "k"; x0: number; y0: number; d0: 1 | -1; seed: number; g: 0 | 1 | 2 | 3; ws: number; D?: number };
const SE_PEOPLE: SP[] = [
  { id: "L", kind: "b", x0: 560, y0: 1052, d0: -1, seed: 1, g: 0, ws: 0 },
  { id: "g1a", kind: "b", x0: 430, y0: 1082, d0: -1, seed: 2, g: 1, ws: SEK + 0.05 },
  { id: "g1b", kind: "k", x0: 310, y0: 1012, d0: -1, seed: 3, g: 1, ws: SEK + 0.3 },
  { id: "g1c", kind: "b", x0: 175, y0: 1048, d0: -1, seed: 4, g: 1, ws: SEK + 0.5 },
  { id: "g2a", kind: "b", x0: 690, y0: 1030, d0: 1, seed: 5, g: 2, ws: SEK + 0.15 },
  { id: "g2b", kind: "k", x0: 800, y0: 1078, d0: 1, seed: 6, g: 2, ws: SEK + 0.4 },
  { id: "g2c", kind: "b", x0: 885, y0: 1012, d0: 1, seed: 7, g: 2, ws: SEK + 0.6 },
  { id: "g3a", kind: "k", x0: -140, y0: 1092, d0: 1, seed: 8, g: 3, ws: OKG + 0.1, D: 300 },
  { id: "g3b", kind: "k", x0: -260, y0: 1080, d0: 1, seed: 9, g: 3, ws: OKG + 0.5, D: 290 },
];
const SE_P = 1.2, SE_ST = 0.72;
function sePerson(sp: SP, t: number) {
  let x = sp.x0, y = sp.y0, dir: 1 | -1 = sp.d0, walk: number | undefined, k = 1, stride = SE_ST;
  const h0 = seH(sp.y0), stepLen = 0.69 * h0 * SE_ST, v = stepLen / SE_P;
  if (sp.g === 1 || sp.g === 2) {
    const sgn = sp.g === 1 ? -1 : 1, disp = v * rampInt(t - sp.ws - 0.35, 0.8);
    x = sp.x0 + sgn * disp; y = sp.y0 - disp * (sp.g === 1 ? 0.2 : 0.16);
    // already facing their sector (no turn: a 2D flip reads as a sliver)
    if (disp > 0.5) walk = (TAU * disp) / stepLen + Math.PI / 2;
  } else if (sp.g === 3) {
    const D = sp.D ?? 300, f = move(t, sp.ws, sp.ws + 2.6, 0, 1), disp = D * f;
    x = sp.x0 + disp; y = sp.y0;
    const spd = sm(Math.min((t - sp.ws) / 0.6, (sp.ws + 2.6 - t) / 0.9));
    stride = SE_ST * (0.3 + 0.7 * spd);
    const nCyc = Math.round(D / stepLen) + 0.25; // end on legs-apart, knees straight, then stand
    if (f > 0.001 && f < 0.999) walk = (TAU * nCyc * disp) / D;
  }
  return { x, y, h: seH(y), dir, walk, k, stride };
}
function sePose(sp: SP, t: number, walk: number | undefined, stride: number): SidePose {
  if (sp.id === "L") {
    const pt = settle(t, KEB - 0.2, KEB + 0.8, 0, 1, 0.06) * (1 - move(t, SEK + 1.4, SEK + 2.4, 0, 1));
    return { dir: -1, head: 0.04 - 0.1 * pt, armF: [lerp(0.12, 1.55, pt), lerp(-0.25, 0.05, pt)], gripF: pt > 0.4 ? "point" : "open", armB: [0.25, 1.9], gripB: "fist", idle: { t, seed: sp.seed, amount: 0.6 } };
  }
  const raise = sp.g === 1 || sp.g === 2 ? move(t, sp.ws - 0.2, sp.ws + 0.8, 0, 1) : sp.g === 3 ? 1 : 0;
  const aim: [number, number] = [lerp(0.32, 0.86, raise), lerp(-0.42, -0.58, raise)];
  return { dir: 1, walk, stride, armF: aim, head: lerp(0.1, -0.02, raise), idle: { t, seed: sp.seed, amount: walk === undefined ? 0.7 : 0.3 } };
}
function seDrawPerson(c: C2, p: Pal, sp: SP, t: number, fill: string) {
  const S = sePerson(sp, t), pose = sePose(sp, t, S.walk, S.stride);
  const torch = sp.id !== "L";
  const kk = sp.d0 * S.k, kAbs = Math.max(0.18, Math.abs(kk)), kS = (kk < 0 ? -1 : 1) * kAbs;
  let J: Joints | null = null;
  flipAt(c, S.x, kS, () => {
    J = sp.kind === "b" ? bomba(c, p, S.x, S.y, S.h, fill, pose, { t, seed: sp.seed, torch }) : orangKampung(c, p, S.x, S.y, S.h, fill, pose, { t, seed: sp.seed, torch });
  });
  if (J) JC.set("se" + sp.id, { t, J, flipX: S.x, k: kS });
  return S;
}
const BIKES = [{ id: "m1", xe: 790, y: 978, D: 520, ws: OKG + 0.15, seed: 21 }, { id: "m2", xe: 985, y: 994, D: 480, ws: OKG + 0.75, seed: 22 }];
const bikeX = (b: typeof BIKES[number], t: number) => b.xe + b.D * (1 - move(t, b.ws, b.ws + 2.3, 0, 1));
const beaconAng = (t: number) => ((t - seA) * TAU) / 2.6;   // slow, constant, smooth rotation
function seSky(c: C2, p: Pal, u: number) {
  const g = c.createLinearGradient(0, -200, 0, 880);
  if (lit(p)) { g.addColorStop(0, "#6a5878"); g.addColorStop(0.4, "#b4777a"); g.addColorStop(0.75, "#e3a07a"); g.addColorStop(1, "#f0c08e"); }
  else { g.addColorStop(0, "#0c0e22"); g.addColorStop(0.5, "#1c1a34"); g.addColorStop(1, lerp(0, 1, u) > 2 ? "#000" : "#2e2840"); }
  c.fillStyle = g; c.fillRect(-300, -300, W + 600, 1200);
}
function seFar(g: C2, p: Pal) {
  // distant kampung: zinc roofs, surau dome, coconut palms, power poles with sagging lines
  const f = DEPTH_FILL(p, 4);
  g.fillStyle = f; g.fillRect(-300, 792, W + 600, 30);
  for (let k = 0; k < 9; k++) { const x = -200 + k * 70 + 30 * hash(k), w = 30 + 20 * hash(k * 2); g.beginPath(); g.moveTo(x, 796); g.lineTo(x + w * 0.5, 782 - 4 * hash(k * 3)); g.lineTo(x + w, 796); g.closePath(); g.fill(); g.fillRect(x + 3, 796, w - 6, 6); }
  g.beginPath(); g.arc(300, 786, 9, Math.PI, 0); g.fill(); g.fillRect(298, 770, 3, 8); g.fillRect(288, 786, 24, 10);
  g.strokeStyle = f; g.lineWidth = 2; for (let k = 0; k < 6; k++) { const x = -150 + k * 260; g.beginPath(); g.moveTo(x, 800); g.lineTo(x, 760); g.moveTo(x - 6, 764); g.lineTo(x + 6, 764); g.stroke(); if (k < 5) { g.lineWidth = 0.8; g.beginPath(); g.moveTo(x, 764); g.quadraticCurveTo(x + 130, 774, x + 260, 764); g.stroke(); g.lineWidth = 2; } }
  for (let k = 0; k < 7; k++) { const x = -120 + k * 95 + 20 * hash(k * 5); g.lineWidth = 2; g.beginPath(); g.moveTo(x, 800); g.quadraticCurveTo(x + 4, 770, x + 2 + 6 * hash(k), 744); g.stroke(); for (let j = 0; j < 7; j++) { const a = -Math.PI / 2 + (j / 6 - 0.5) * 3; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x + 2, 744); g.quadraticCurveTo(x + 2 + Math.cos(a) * 10, 744 + Math.sin(a) * 10 - 3, x + 2 + Math.cos(a) * 18, 746 + Math.sin(a) * 12 + 6); g.stroke(); } }
  // far estate crown line on the right (the estate goes on and on)
  for (let k = 0; k < 40; k++) { const x = 420 + k * 22 + 8 * hash(k), y = 806, h = 18 + 10 * hash(k * 3); sawit(g, p, x, y, h, f, { t: 0, seed: 300 + k, sway: 0 }); }
}
function seRow(g: C2, p: Pal, i: number) {
  const [y, , fi] = SE_LINES[i]; const hp = seH(y);
  palmRow(g, p, y, hp, -300, W + 300, (i % 2) * 0.5 + 0.13 * i, 100 + i * 40, DEPTH_FILL(p, fi));
  // estate floor strip under that row: stacked fronds, harvesting path
  g.fillStyle = DEPTH_FILL(p, fi); g.fillRect(-300, y - 2, W + 600, 4 + i);
}
function seGround(g: C2, p: Pal) {
  // estate floor right behind the ditch
  g.fillStyle = K(p, "#5a4a36", "#070b15"); g.fillRect(-300, 870, W + 600, 30);
  litter(g, p, -200, 872, W + 400, 26, 180, 5, 0.6, 0.5);
  for (let k = 0; k < 18; k++) frondGround(g, p, -150 + k * 75 + 20 * hash(k), 880 + 14 * hash(k * 2), 90 + 40 * hash(k * 3), (hash(k * 4) - 0.5) * 0.4 + (k % 2 ? 0 : Math.PI), k + 3, 1, 0.3);
  // ditch (parit) with water: reflections painted live
  g.fillStyle = K(p, "#3a2c20", "#04060c"); g.fillRect(-300, 898, W + 600, 6);
  g.fillStyle = K(p, "#9a8070", "#141a30"); g.fillRect(-300, 904, W + 600, 10);
  g.fillStyle = K(p, "#4a3a28", "#05080f"); g.fillRect(-300, 914, W + 600, 4);
  for (let k = 0; k < 30; k++) tuft(g, -200 + k * 50 + 20 * hash(k), 902, 14 + 8 * hash(k), 6, 0, K(p, "#5e6a3a", "#08101c"), k, 1.3);
  // laterite clearing
  const gr = g.createLinearGradient(0, 915, 0, H + 200); gr.addColorStop(0, K(p, "#b07850", "#0f1220")); gr.addColorStop(1, K(p, "#8a5a3a", "#080a14"));
  g.fillStyle = gr; g.fillRect(-300, 916, W + 600, H - 700);
  // tyre ruts sweeping in from the road (perspective)
  g.strokeStyle = K(p, "rgba(70,40,24,0.55)", "rgba(2,3,8,0.6)"); g.lineCap = "round";
  for (const [a, b, w] of [[-200, 1000, 10], [-260, 1090, 14], [1300, 1010, 11], [1350, 1110, 16]] as [number, number, number][]) { g.lineWidth = w; g.beginPath(); g.moveTo(a, b + 500); g.quadraticCurveTo(540, b - 40, a < 0 ? 1300 : -200, b - 60); g.stroke(); }
  for (let k = 0; k < 220; k++) { const x = hash(k * 3.7) * (W + 400) - 200, y = 930 + Math.pow(hash(k * 5.1), 1.4) * 1000, s = 0.4 + (y - 920) / 500; g.fillStyle = K(p, ["#8a5034", "#c08860", "#6a4028"][k % 3], "#0b0e1a"); g.beginPath(); g.ellipse(x, y, 3 * s, 2 * s, hash(k) * 3, 0, TAU); g.fill(); }
  for (let k = 0; k < 40; k++) { const x = hash(k * 2.3) * (W + 300) - 150, y = 930 + Math.pow(hash(k * 7.1), 1.2) * 900, s = 0.5 + (y - 920) / 400; tuft(g, x, y, 16 * s, 7, 0.05, K(p, "#6a6a3a", "#090f1c"), k + 40, 1.4 * s); }
  for (let k = 0; k < 26; k++) { const y = 940 + hash(k * 6.1) * 500; fruitlet(g, p, hash(k * 4.4) * W, y, 3 + 5 * ((y - 920) / 500), k + 70); }
  frondGround(g, p, 40, 1180, 380, -0.12, 9, 1, 0.3); frondGround(g, p, 1080, 1260, 420, Math.PI + 0.1, 19, 1, 0.3);
  // puddles (sky reflection; beacon red is added live)
  puddle(g, p, 300, 1150, 70, 11, "#d9a888", "#1c2036"); puddle(g, p, 760, 1205, 95, 13, "#d9a888", "#1c2036"); puddle(g, p, 130, 980, 40, 6, "#d9a888", "#1c2036");
  // estate marker post "BLOK 7" + wheelbarrow + collection platform on the right edge of the clearing
  g.fillStyle = K(p, "#ece3cc", "#1a2236"); g.fillRect(968, 870, 8, 50); g.fillRect(950, 862, 44, 20); g.fillStyle = K(p, "#a8301e", "#0c1020"); g.font = "bold 13px 'Courier New', monospace"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("BLOK 7", 972, 873);
  platform(g, p, 1015, 918, 120, 31);
  wheelbarrow(g, p, 920, 940, 80, 1, 1, 41);
  busut(g, p, 60, 905, 46, 3);
  // traffic cone by the lorry
  g.fillStyle = K(p, "#d8602a", "#1a0c14"); g.beginPath(); g.moveTo(912, 1000); g.lineTo(922, 960); g.lineTo(932, 1000); g.closePath(); g.fill(); g.fillStyle = K(p, "#ece3cc", "#222b40"); g.fillRect(916, 976, 12, 5); g.fillStyle = ink(p); g.fillRect(906, 999, 32, 4);
}
const searchShot: Shot = {
  name: "search", a: seA, b: seB, dust: 0.35,
  draw: (c, p, u, t, L) => {
    const br = breeze(t);
    L(0.4); seSky(c, p, u);
    // low dusk sun sinking behind the kampung + cloud streaks drifting
    const sunY = 770 + 30 * u;
    glow(c, p, 170, sunY, 300, "255,150,100", 0.25);
    if (lit(p)) { const sg = c.createRadialGradient(170, sunY, 0, 170, sunY, 70); sg.addColorStop(0, "rgba(255,236,200,0.95)"); sg.addColorStop(1, "rgba(255,220,170,0)"); c.fillStyle = sg; c.fillRect(100, sunY - 70, 140, 140); }
    for (let k = 0; k < 6; k++) { const x = ((k * 230 + (t - seA) * (5 + k)) % (W + 600)) - 300, y = 120 + k * 70; c.fillStyle = K(p, `rgba(240,190,150,${0.45 - k * 0.04})`, `rgba(40,36,62,${0.5})`); c.beginPath(); c.ellipse(x, y, 180 + 60 * hash(k), 9 + 4 * hash(k * 2), -0.03, 0, TAU); c.fill(); }
    // egrets flying home (V), then bats as the light goes
    for (let k = 0; k < 7; k++) { const ph = (t - seA) * 0.075 + 0.05, bx = lerp(-80, W + 120, ph) - Math.abs(k - 3) * 26, by = 170 + Math.abs(k - 3) * 14 + 8 * Math.sin(t * 0.9 + k); bird(c, p, bx, by, 11, t * 5.5 + k * 0.7, K(p, "#f4ecd8", "#26304a")); }
    const batA = move(t, OKG - 1, OKG + 1, 0, 1);
    if (batA > 0.01) { c.globalAlpha = batA; for (let k = 0; k < 4; k++) { const ph = ((t - seA) * 0.11 + k * 0.27) % 1; bat(c, p, lerp(W + 40, -40, ph), 300 + 70 * k + 30 * Math.sin(ph * 11 + k), 12, t * 12 + k * 2); } c.globalAlpha = 1; }
    L(0.55); cached(c, p, "se-far", -300, 720, W + 600, 110, (g) => seFar(g, p));
    // kitchen smoke from the far kampung
    for (let k = 0; k < 6; k++) { const ph = ((t - seA) * 0.12 + k / 6) % 1; c.fillStyle = K(p, `rgba(200,190,180,${0.25 * (1 - ph)})`, `rgba(60,70,95,${0.25 * (1 - ph)})`); c.beginPath(); c.arc(120 + 14 * Math.sin(ph * 4) + ph * 30, 786 - ph * 110, 5 + ph * 16, 0, TAU); c.fill(); }
    fogBand(c, p, 808, 40, 0.35, t, 1);
    SE_LINES.forEach(([y, d], i) => { L(d); cached(c, p, "se-row" + i, -300, y - 3.2 * seH(y) * 2.2, W + 600, 3.2 * seH(y) * 2.2 + 12, (g) => seRow(g, p, i)); fogBand(c, p, y + 6, 26 + i * 8, 0.3 + 0.04 * i, t, 3 + i); });
    // nearest estate row: live (fronds sway), trunk numbers, ferns in the boots
    L(0.93);
    const r1 = 890, hp1 = seH(r1);
    for (const [x, sd] of [[130, 501], [820, 502]] as [number, number][]) sawit(c, p, x, r1, 2.45 * hp1 * (0.95 + 0.1 * hash(sd)), DEPTH_FILL(p, 0), { t, seed: sd, sway: br, fruit: true });
    trunkMark(c, p, 130, r1 - 60, 9, "71"); trunkMark(c, p, 820, r1 - 66, 9, "72");
    // fireflies starting to rise at the estate edge as it gets dark
    const ffA = move(t, KEB, MEN, 0.2, 1);
    for (let k = 0; k < 12; k++) { const fx = (hash(k * 3.1) * W + (t - seA) * (4 + 5 * hash(k))) % W, fy = 830 + hash(k * 5.3) * 60 + 10 * Math.sin(t * 0.7 + k); firefly(c, p, fx, fy, ffA * Math.max(0, Math.sin(t * 1.3 + k * 2.2))); }
    L(1);
    cached(c, p, "se-ground", -300, 860, W + 600, H - 640, (g) => seGround(g, p));
    // ditch water: dusk sky + rotating beacon red, slow ripples
    const ba = beaconAng(t), bFace = 0.5 + 0.5 * Math.sin(ba);
    for (let k = 0; k < 14; k++) { const x = -100 + k * 90 + 10 * Math.sin(t * 0.6 + k), w = 30 + 20 * hash(k); c.strokeStyle = K(p, `rgba(255,240,220,${0.35 + 0.2 * Math.sin(t * 0.9 + k)})`, `rgba(120,130,170,0.3)`); c.lineWidth = 1.2; c.beginPath(); c.moveTo(x, 908 + (k % 3) * 2); c.lineTo(x + w, 908 + (k % 3) * 2); c.stroke(); }
    glow(c, p, LG.beacon[0], 910, 160, "255,60,40", 0.18 * bFace);
    for (const [px, py, rx] of [[300, 1150, 70], [760, 1205, 95]] as [number, number, number][]) glow(c, p, px, py, rx, "255,60,40", 0.2 * bFace);
    // frogs on the ditch bank (crickets are off here: just breathing)
    for (const [fx, fy, s] of [[420, 903, 7], [640, 901, 6], [1000, 904, 7]] as [number, number, number][]) { c.fillStyle = ink(p); c.beginPath(); c.ellipse(fx, fy, s, s * 0.55 * (1 + 0.04 * Math.sin(t * 2 + fx)), 0, 0, TAU); c.fill(); c.beginPath(); c.arc(fx + s * 0.7, fy - s * 0.35, s * 0.35, 0, TAU); c.fill(); }
    // THE LORRY
    cached(c, p, "se-lorry", LO.x0 - 80, LO.y - LO_H - 40, LG.xf - LO.x0 + 160, LO_H + 60, (g) => lorry(g, p, LO.x0, LO.y, LO_H));
    // lightbar domes: two rotating reflectors (smooth cosine, never flicker)
    const s = LG.s, by = LG.ct - 0.2 * s;
    for (const [dx, ph] of [[LG.xc + 0.75 * s, 0], [LG.xc + 1.75 * s, Math.PI]] as [number, number][]) {
      const on = 0.5 + 0.5 * Math.cos(ba + ph);
      c.fillStyle = K(p, "#e8b0a0", `rgba(255,${60 + 60 * on},${40 + 40 * on},${0.5 + 0.5 * on})`); c.beginPath(); c.ellipse(dx, by, 0.24 * s, 0.17 * s, 0, Math.PI, 0); c.closePath(); c.fill();
      c.strokeStyle = ink(p); c.lineWidth = 1.2; c.stroke();
      glow(c, p, dx, by, 60 + 40 * on, "255,50,30", 0.35 + 0.4 * on);
    }
    c.fillStyle = K(p, "#efe6cf", "rgba(220,230,255,0.6)"); c.fillRect(LG.xc + 1.15 * s, by - 0.1 * s, 0.2 * s, 0.1 * s);
    // lorry headlamp glow + idle exhaust puffs
    glow(c, p, LG.lamp[0], LG.lamp[1], 70, "240,246,255", 0.6);
    for (let k = 0; k < 5; k++) { const ph = ((t - seA) * 0.35 + k / 5) % 1; c.fillStyle = K(p, `rgba(210,200,190,${0.35 * (1 - ph)})`, `rgba(70,80,105,${0.3 * (1 - ph)})`); c.beginPath(); c.arc(LG.exhaust[0] - ph * 60, LG.exhaust[1] + 10 - ph * 50, 6 + ph * 22, 0, TAU); c.fill(); }
    // moth circling the beacon
    for (let k = 0; k < 2; k++) { const a = t * (1.1 + 0.3 * k) + k * 3; moth(c, p, LG.beacon[0] + Math.cos(a) * (30 + 10 * k), by - 20 + Math.sin(a * 1.3) * 16, 4, Math.sin(t * 20 + k)); }
    // motorbikes (orangKampung riders) with headlamps, from the kampung road on the right
    const fillB = K(p, "#2a2018", "#04060c");
    for (const b of BIKES) {
      const bx = bikeX(b, t); if (t < b.ws - 0.05) continue;
      const hp = seH(b.y), rot = -(b.D * move(t, b.ws, b.ws + 2.3, 0, 1)) / (0.29 * hp / 1.7);
      const lampOn = move(t, b.ws - 0.1, b.ws + 0.2, 0, 1);
      const G = kapcai(c, p, bx, b.y, hp, -1, rot, lampOn);
      const J = orangKampung(c, p, G.seat[0] + 0.03 * hp, G.peg[1] + 0.02 * hp, hp, fillB, { dir: -1, sit: G.peg[1] - G.seat[1], reachF: G.bar, reachB: [G.bar[0] + 0.03 * hp, G.bar[1] + 0.02 * hp], gripF: "fist", gripB: "fist", lean: 0.12, head: 0.02 }, { t, seed: b.seed });
      void J; JC.set("se" + b.id, { t, J: { lens: G.lamp } as unknown as Joints });
      glow(c, p, G.lamp[0], G.lamp[1], 60, "240,246,255", 0.6 * lampOn); glow(c, p, G.tail[0], G.tail[1], 26, "255,60,40", 0.5 * lampOn);
      // exhaust + dust kicked up while rolling
      const roll = 1 - move(t, b.ws + 1.6, b.ws + 2.3, 0, 1);
      for (let k = 0; k < 4; k++) { const ph = ((t - b.ws) * 0.6 + k / 4) % 1; c.fillStyle = K(p, `rgba(196,150,110,${0.3 * (1 - ph) * (0.3 + 0.7 * roll)})`, `rgba(60,64,90,${0.25 * (1 - ph)})`); c.beginPath(); c.arc(G.exhaust[0] + ph * 70, G.exhaust[1] - ph * 30, 6 + ph * 20, 0, TAU); c.fill(); }
    }
    // people: farther first
    const order = [...SE_PEOPLE].sort((a, b) => sePerson(a, t).y - sePerson(b, t).y);
    for (const sp of order) {
      if (sp.g === 3 && t < sp.ws - 0.05) continue;
      const S = sePerson(sp, t);
      if (S.x < -260 || S.x > W + 260) continue;
      // contact shadow on the laterite
      c.fillStyle = K(p, "rgba(60,30,16,0.35)", "rgba(0,0,0,0.45)"); c.beginPath(); c.ellipse(S.x, S.y + 2, S.h * 0.12, S.h * 0.018, 0, 0, TAU); c.fill();
      seDrawPerson(c, p, sp, t, sp.kind === "b" ? p.fig : K(p, "#241a12", "#03050a"));
    }
    // moths at the torches (slow orbits)
    for (const sp of SE_PEOPLE) { const e = JC.get("se" + sp.id); if (!e || !e.J.lens || sp.id === "L") continue; const lx = e.flipX! + (e.k ?? 1) * (e.J.lens[0] - e.flipX!), ly = e.J.lens[1]; const a = t * 1.7 + sp.seed; moth(c, p, lx + Math.cos(a) * 26, ly - 16 + Math.sin(a * 1.4) * 12, 3, Math.sin(t * 22 + sp.seed)); }
    // mosquito swarm over the puddle
    c.fillStyle = ink(p); for (let k = 0; k < 14; k++) { const a = t * (0.8 + hash(k)) + k; c.fillRect(300 + Math.cos(a * 1.3) * 30 + 10 * Math.sin(a * 3.1), 1090 + Math.sin(a) * 18, 1.6, 1.6); }
    // foreground (depth 1.6): blurred grass blades at the bottom corners + a frond tip hanging top-right
    fg(c, p, L, () => {
      for (let k = 0; k < 9; k++) tuft(c, -20 + k * 14, 1960, 160 + 40 * hash(k), 5, 0.05 * Math.sin(t * 0.7 + k) * br, c.fillStyle as string, k + 900, 5);
      for (let k = 0; k < 6; k++) tuft(c, 1040 + k * 12, 1960, 140 + 50 * hash(k * 2), 5, 0.05 * Math.sin(t * 0.6 + k) * br, c.fillStyle as string, k + 950, 5);
      c.lineWidth = 7; c.beginPath(); c.moveTo(1120, -60); c.quadraticCurveTo(1020, 20 + 6 * Math.sin(t * 0.8) * br, 930, 120 + 8 * Math.sin(t * 0.8) * br); c.stroke();
      for (let k = 1; k < 10; k++) { const f = k / 10, x = lerp(1120, 930, f), y = lerp(-60, 120, f * f) + 6 * Math.sin(t * 0.8) * br * f; c.lineWidth = 4; c.beginPath(); c.moveTo(x, y); c.lineTo(x - 30, y + 50); c.moveTo(x, y); c.lineTo(x + 18, y + 55); c.stroke(); }
    }, 7);
  },
  lights: (u, t) => {
    const ls: Light[] = [
      { k: "spot", x: 170, y: 780 + 30 * u, r: 1500, i: 0.62 - 0.32 * u, col: DUSK },
      { k: "spot", x: 620, y: 300, r: 900, i: 0.22 - 0.1 * u, col: DUSK },  // sky wash
    ];
    // rotating beacon: a slow sweep around the lorry (cone + soft red pool)
    const ba = beaconAng(t), [bx, by] = LG.beacon, face = 0.5 + 0.5 * Math.sin(ba);
    ls.push({ k: "cone", ox: bx, oy: by, tx: bx + 560 * Math.cos(ba), ty: 960 + 150 * Math.sin(ba), w: 150, r: 190, i: 0.42 + 0.2 * face, col: BEACON, beam: 0.35 });
    ls.push({ k: "spot", x: bx, y: by, r: 300, i: 0.22 + 0.2 * face, col: BEACON });
    ls.push({ k: "cone", ox: LG.lamp[0], oy: LG.lamp[1], tx: LG.lamp[0] + 420, ty: LG.lamp[1] + 120, w: 130, r: 150, i: 0.55, col: HEADLAMP, beam: 0.3 });
    for (const sp of SE_PEOPLE) {
      if (sp.id === "L" || (sp.g === 3 && t < sp.ws)) continue;
      let e = JC.get("se" + sp.id);
      if (!e || Math.abs(e.t - t) > 0.05) { const S = sePerson(sp, t); const kk = sp.d0 * S.k; const J = sideJoints(S.x, S.y, S.h, { idle: { t, seed: sp.seed }, torch: "F", torchOn: 1, ...sePose(sp, t, S.walk, S.stride) }); e = { t, J, flipX: S.x, k: (kk < 0 ? -1 : 1) * Math.max(0.18, Math.abs(kk)) }; }
      const h = sePerson(sp, t).h, cone = torchConeOf(e.J, h * 1.0, h * 0.24, 0.62 * flick(t + sp.seed * 1.7), TORCH, 0.6);
      if (!cone || cone.k !== "cone") continue;
      const fx = e.flipX ?? 0, k = e.k ?? 1, mx = (x: number) => fx + k * (x - fx);
      ls.push({ ...cone, ox: mx(cone.ox), tx: mx(cone.tx) });
    }
    for (const b of BIKES) {
      if (t < b.ws - 0.05) continue;
      const on = move(t, b.ws - 0.1, b.ws + 0.2, 0, 1), e = JC.get("se" + b.id);
      const lamp = e?.J.lens ?? [bikeX(b, t) - 0.95 * seH(b.y) * 0.73, b.y - 0.29 * seH(b.y) / 1.7 * 3.3];
      ls.push({ k: "cone", ox: lamp[0], oy: lamp[1], tx: lamp[0] - 460, ty: lamp[1] + 150, w: 150, r: 170, i: 0.6 * on, col: HEADLAMP, beam: 0.45 });
    }
    return ls;
  },
  amb: (u) => 0.27 - 0.11 * u,
  cam: (u, t) => ({ z: move(t, seA, seB, 1.05, 1.1), cx: move(t, seA, seB, 540, 548), cy: move(t, seA, seB, 905, 900), rot: 0 }),
};

// ======================================================================
// 2. NIGHTS: high angle over the moonlit rows. Distant torch beams sweep between the trunks; frogs in the ditch.
//    [malam1]/[malam2] slow time-pass (moon moves, mist thickens, fewer beams). [jejak] a beam sweeps an empty row: nothing.
// ======================================================================
const [niA, niB] = SHOT_RANGE("nights");
const M1 = CUE("malam1"), M2 = CUE("malam2"), JEJ = CUE("jejak");
const NI = { th: (24 * Math.PI) / 180, Hc: 18, F: 1150, X0: 4.5 };
const nS = Math.sin(NI.th), nC = Math.cos(NI.th);
/** pinhole projection of a world point (metres; X lateral, Y up, Z forward) → [screen x, screen y, px per metre] */
const prj = (X: number, Y: number, Z: number): [number, number, number] => {
  const dy = Y - NI.Hc, x = X - NI.X0, zc = -dy * nS + Z * nC, yc = dy * nC + Z * nS;
  return [540 + (NI.F * x) / zc, 960 - (NI.F * yc) / zc, NI.F / zc];
};
const NI_HOR = 960 - NI.F * Math.tan(NI.th);
const NI_ROWS = Array.from({ length: 24 }, (_, r) => 12 + 8.5 * r);
const niCrownY = (X: number, Z: number) => 6.4 + 1.6 * hash(X * 0.37 + Z * 1.13);
/** top-ish view crown: fronds radiating from the spear, tips drooping. LOD by size. */
function crownTop(c: C2, p: Pal, x: number, y: number, R: number, squash: number, seed: number, sway: number, fill: string, hi: string) {
  const n = R < 30 ? 12 : 20;
  c.strokeStyle = fill; c.fillStyle = fill; c.lineCap = "round";
  if (R < 14) { c.beginPath(); c.ellipse(x, y, R, R * squash, 0, 0, TAU); c.fill(); return; }
  const tips: [number, number, number, number, number][] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + hash(seed + i) * 0.3 + sway * 0.05 * Math.sin(i * 1.7 + seed), L = R * (0.78 + 0.28 * hash(seed + i * 2.1));
    const ex = x + Math.cos(a) * L, ey = y + Math.sin(a) * L * squash + L * 0.22 * (1 - squash), mx = x + Math.cos(a) * L * 0.55, my = y + Math.sin(a) * L * 0.55 * squash - L * 0.08;
    tips.push([mx, my, ex, ey, a]);
  }
  // back fronds (upper half) first, then front
  tips.sort((A, B) => Math.sin(A[4]) - Math.sin(B[4]));
  for (const [mx, my, ex, ey, a] of tips) {
    c.lineWidth = Math.max(1.2, R * 0.035); c.strokeStyle = fill; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(mx, my, ex, ey); c.stroke();
    if (R > 40) {
      c.lineWidth = Math.max(1, R * 0.012); c.beginPath();
      const nl = Math.round(R / 9);
      for (let k = 2; k < nl; k++) { const f = k / nl, bx = (1 - f) * (1 - f) * x + 2 * (1 - f) * f * mx + f * f * ex, byy = (1 - f) * (1 - f) * y + 2 * (1 - f) * f * my + f * f * ey, ll = R * 0.16 * Math.sin(Math.PI * Math.min(1, f * 1.1)); for (const sd of [-1, 1]) { const aa = a + sd * 1.0 + 0.35; c.moveTo(bx, byy); c.lineTo(bx + Math.cos(aa) * ll, byy + Math.sin(aa) * ll * squash + ll * 0.35); } }
      c.stroke();
    } else { c.lineWidth = Math.max(2, R * 0.12); c.globalAlpha = 0.6; c.beginPath(); c.moveTo(mx, my); c.lineTo(ex, ey); c.stroke(); c.globalAlpha = 1; }
  }
  // moonlit upper edges (carved highlight)
  if (R > 30) { c.strokeStyle = hi; c.lineWidth = Math.max(1, R * 0.012); c.beginPath(); for (const [mx, my, ex, ey, a] of tips) if (Math.sin(a) < 0.2 && Math.cos(a) > -0.4) { c.moveTo(x + (mx - x) * 0.3, y + (my - y) * 0.3); c.quadraticCurveTo(mx, my - 2, ex, ey - 2); } c.stroke(); }
  // spear + fruit bunch tucked under
  c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, R * 0.12, R * 0.08, 0, 0, TAU); c.fill();
}
function niPalm(c: C2, p: Pal, X: number, Z: number, sway: number, fog: number) {
  const Yc = niCrownY(X, Z), [gx, gy, sc] = prj(X, 0, Z), [cx, cy] = prj(X, Yc, Z);
  if (cx < -400 || cx > W + 400) return;
  const fill = lit(p) ? `rgb(${lerp(30, 150, fog)},${lerp(28, 146, fog)},${lerp(22, 132, fog)})` : `rgb(${lerp(3, 20, fog)},${lerp(5, 28, fog)},${lerp(10, 46, fog)})`;
  const hi = lit(p) ? `rgba(240,234,214,${0.55 * (1 - fog)})` : `rgba(120,150,200,${0.25 * (1 - fog)})`;
  // trunk
  const tw = Math.max(1.5, 0.55 * sc);
  c.fillStyle = fill; c.beginPath(); c.moveTo(gx - tw * 0.5, gy); c.lineTo(cx - tw * 0.4, cy); c.lineTo(cx + tw * 0.4, cy); c.lineTo(gx + tw * 0.5, gy); c.closePath(); c.fill();
  if (sc > 30 && lit(p)) { c.strokeStyle = `rgba(240,230,210,${0.3 * (1 - fog)})`; c.lineWidth = 1; c.beginPath(); for (let k = 0; k < 10; k++) { const f = (k + 0.5) / 10, yy = lerp(gy, cy, f), xx = lerp(gx, cx, f); c.moveTo(xx - tw * 0.45, yy); c.lineTo(xx + tw * 0.3, yy - tw * 0.3); } c.stroke(); }
  const dist = Math.hypot(Z, NI.Hc - Yc), squash = clamp((NI.Hc - Yc) / dist + 0.22, 0.2, 0.95);
  crownTop(c, p, cx, cy, 3.6 * sc, squash, Math.round(X * 7 + Z * 3), sway, fill, hi);
  // hanging fruit bunches under near crowns
  if (sc > 40) { c.fillStyle = lit(p) ? "#5a2414" : "#06070d"; for (let k = 0; k < 2; k++) { c.beginPath(); c.ellipse(cx + (k ? 0.5 : -0.45) * sc, cy + 0.35 * sc, 0.28 * sc, 0.22 * sc, 0, 0, TAU); c.fill(); } }
}
function niBand(g: C2, p: Pal, z0: number, z1: number) {
  const rows = NI_ROWS.filter((z) => z >= z0 && z < z1).sort((a, b) => b - a);
  for (const Z of rows) {
    const fog = clamp((Z - 20) / 160) * 0.85;
    const cols: number[] = []; for (let k = -16; k <= 16; k++) cols.push(k * 9);
    cols.sort((a, b) => Math.abs(b - NI.X0) - Math.abs(a - NI.X0));
    for (const X of cols) niPalm(g, p, X + (Math.floor(Z) % 2 ? 0 : 0), Z, 0, fog);
  }
}
function niFloor(g: C2, p: Pal) {
  const gr = g.createLinearGradient(0, NI_HOR, 0, H + 100); gr.addColorStop(0, K(p, "#9a9282", "#111a2c")); gr.addColorStop(0.3, K(p, "#6e604a", "#0a0f1c")); gr.addColorStop(1, K(p, "#4a3c2a", "#05080f"));
  g.fillStyle = gr; g.fillRect(-300, NI_HOR - 4, W + 600, H - NI_HOR + 400);
  // avenues: alternate harvesting path (pale strip) and stacked-frond windrow (dark textured)
  for (let k = -14; k <= 14; k++) {
    const Xa = k * 9 + 4.5, pathAv = k % 2 === 0;
    const quad = (x0: number, x1: number, z0: number, z1: number) => { const a = prj(x0, 0, z0), b = prj(x1, 0, z0), c2 = prj(x1, 0, z1), d = prj(x0, 0, z1); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.lineTo(c2[0], c2[1]); g.lineTo(d[0], d[1]); g.closePath(); };
    if (pathAv) { quad(Xa - 0.9, Xa + 0.9, 8, 260); g.fillStyle = K(p, "rgba(196,180,150,0.45)", "rgba(26,34,54,0.55)"); g.fill(); }
    else {
      quad(Xa - 1.3, Xa + 1.3, 8, 260); g.fillStyle = K(p, "rgba(70,56,36,0.7)", "rgba(3,5,10,0.6)"); g.fill();
      // frond windrow texture (leaflet strokes, perspective LOD)
      g.strokeStyle = K(p, "rgba(120,100,64,0.6)", "rgba(16,22,36,0.6)"); g.lineWidth = 1;
      for (let z = 8.5; z < 120; z += z < 30 ? 0.45 : 1.6) { const [x0, y0, sc] = prj(Xa - 1.1, 0, z), [x1] = prj(Xa + 1.1, 0, z); if (sc < 4) break; g.beginPath(); for (let j = 0; j < 6; j++) { const xx = lerp(x0, x1, hash(z * 3 + j + k)); g.moveTo(xx, y0); g.lineTo(xx + (hash(z + j) - 0.5) * sc * 0.6, y0 - sc * 0.12); } g.stroke(); }
    }
  }
  // fruitlets + loose leaves near the camera
  for (let k = 0; k < 160; k++) { const X = -14 + hash(k * 1.3) * 34, Z = 8.6 + Math.pow(hash(k * 2.7), 2) * 30, [x, y, sc] = prj(X, 0, Z); if (k % 3) fruitlet(g, p, x, y, Math.max(1.2, 0.035 * sc), k); else { g.fillStyle = K(p, "#8e7150", "#0b101c"); g.beginPath(); g.ellipse(x, y, 0.12 * sc, 0.04 * sc, hash(k) * 3, 0, TAU); g.fill(); } }
  // ditch across the near rows (Z 10.0..11.1): water + banks + reeds + lily leaves
  const dA = prj(-40, 0, 10.0), dB = prj(-40, 0, 11.1);
  g.fillStyle = K(p, "#3a2c20", "#03050a"); g.fillRect(-300, dB[1] - 10, W + 600, dA[1] - dB[1] + 20);
  g.fillStyle = K(p, "#a49a8c", "#0f1830"); g.fillRect(-300, dB[1] - 2, W + 600, dA[1] - dB[1] + 2);
  for (let k = 0; k < 9; k++) { const [x, y, sc] = prj(-8 + k * 2.6 + hash(k) * 1.5, 0, 10.4 + 0.4 * hash(k * 2)); g.fillStyle = K(p, "#4e6a3a", "#07101a"); g.beginPath(); g.ellipse(x, y, 0.22 * sc, 0.08 * sc, 0, 0.3, TAU - 0.3); g.lineTo(x, y); g.fill(); }
  for (let k = 0; k < 30; k++) { const [x, y, sc] = prj(-10 + k * 0.9 + hash(k) * 0.5, 0, 11.15); tuft(g, x, y, 0.5 * sc, 5, 0.1, K(p, "#4e5a30", "#06101a"), k + 10, 1.4); }
  // termite mound + rotting trunk with mushrooms + abandoned wheelbarrow in the near avenue
  { const [x, y, sc] = prj(-1.4, 0, 15); busut(g, p, x, y, 0.9 * sc, 7); }
  { const [x0, y0, sc] = prj(7.5, 0, 13.5), [x1, y1] = prj(9.5, 0, 16.5); g.strokeStyle = K(p, "#5a4630", "#05080f"); g.lineWidth = 0.4 * sc; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); for (let k = 0; k < 4; k++) mushroom(g, p, lerp(x0, x1, 0.2 + 0.2 * k), lerp(y0, y1, 0.2 + 0.2 * k) - 0.15 * sc, 0.16 * sc, k + 3); }
  { const [x, y, sc] = prj(6.2, 0, 26); wheelbarrow(g, p, x, y, 1.4 * sc, -1, 1, 13); }
  // collection platform with bunches at the end of the central avenue
  { const [x, y, sc] = prj(4.5, 0, 48); platform(g, p, x, y, 2.2 * sc, 61); }
}
type NiS = { X: number; Z: number; ph: number; out: number; band: number };
const NI_SEARCH: NiS[] = [
  { X: -13.5, Z: 48, ph: 0.3, out: 1e9, band: 2 }, { X: 13.5, Z: 52, ph: 2.1, out: M2, band: 2 },
  { X: 22.5, Z: 76, ph: 4.0, out: M2 + 0.3, band: 1 }, { X: -22.5, Z: 73, ph: 1.2, out: 1e9, band: 1 }, { X: 4.5, Z: 110, ph: 5.1, out: 1e9, band: 0 },
];
const niAlive = (s: NiS, t: number) => 1 - move(t, s.out - 0.2, s.out + 0.9, 0, 1);
const niSweep = (s: NiS, t: number) => 3.0 * Math.sin(t * 0.55 + s.ph) + 1.2 * Math.sin(t * 0.23 + s.ph * 2);
function niSearcher(c: C2, p: Pal, s: NiS, t: number) {
  const a = niAlive(s, t); if (a < 0.01) return;
  const [x, y, sc] = prj(s.X, 0, s.Z), h = 1.7 * sc;
  c.save(); c.globalAlpha = a;
  bomba(c, p, x, y, h, K(p, "#1c140e", "#03050a"), { dir: s.X < 4.5 ? 1 : -1, armF: [0.9, -0.5], head: 0.1 }, { t, seed: 30 + Math.round(s.Z), torch: true });
  c.restore();
  glow(c, p, x, y - h * 0.6, 10, "255,236,200", 0.6 * a);
}
const NI_NEAR = { X: 0.6, Y: 1.3, Z: 15.5 };
const niJejak = (t: number) => move(t, JEJ - 0.15, JEJ + 1.05, -1, 1);
const niMoon = (t: number): P2 => [move(t, M2 - 0.7, M2 + 0.9, 760, 870), move(t, M2 - 0.7, M2 + 0.9, 300, 238)];
const nightsShot: Shot = {
  name: "nights", a: niA, b: niB, dust: 0.3,
  draw: (c, p, u, t, L) => {
    const br = breeze(t), tp = move(t, M2 - 0.7, M2 + 0.9, 0, 1), mi = mist(t) + 0.25 * tp;
    // sky: stars + moon + thin clouds
    L(0.3);
    const sk = c.createLinearGradient(0, -200, 0, NI_HOR + 40); sk.addColorStop(0, K(p, "#8e94a0", "#050914")); sk.addColorStop(1, K(p, "#c8c6ba", "#16223a"));
    c.fillStyle = sk; c.fillRect(-300, -300, W + 600, NI_HOR + 360);
    const rotS = 0.03 * tp;
    for (let k = 0; k < 110; k++) { const a0 = hash(k * 1.9) * TAU, r0 = 300 + hash(k * 3.3) * 900, a = a0 + rotS, x = 900 + Math.cos(a) * r0 - 300, y = -500 + Math.sin(a) * r0 * 0.6 + 500 * hash(k * 7.7); if (y > NI_HOR - 10 || y < -60) continue; const tw = 0.5 + 0.5 * Math.sin(t * (0.8 + hash(k)) + k); c.fillStyle = K(p, `rgba(60,60,70,${0.25 * tw})`, `rgba(210,222,255,${0.25 + 0.5 * tw})`); c.fillRect(x, y, 1.6 + hash(k) * 1.4, 1.6 + hash(k) * 1.4); }
    const [mx, my] = niMoon(t);
    glow(c, p, mx, my, 230, "170,195,255", 0.32);
    c.fillStyle = K(p, "#f6f2e4", "#c8d4f0"); c.beginPath(); c.arc(mx, my, 34, 0, TAU); c.fill();
    c.fillStyle = K(p, "rgba(150,150,140,0.45)", "rgba(120,135,170,0.6)"); for (const [dx, dy, r] of [[-10, -8, 8], [9, 6, 6], [-4, 13, 5], [13, -12, 4]] as [number, number, number][]) { c.beginPath(); c.arc(mx + dx, my + dy, r, 0, TAU); c.fill(); }
    for (let k = 0; k < 4; k++) { const x = ((k * 330 + (t - niA) * (14 + 4 * k)) % (W + 700)) - 350, y = 180 + k * 55 + 40 * tp; c.fillStyle = K(p, `rgba(150,150,150,${0.35})`, `rgba(26,36,60,${0.55 + 0.2 * tp})`); c.beginPath(); c.ellipse(x, y, 220, 12 + 6 * k, 0, 0, TAU); c.fill(); }
    // bats crossing the moon
    for (let k = 0; k < 3; k++) { const ph = ((t - niA) * 0.16 + k * 0.33) % 1; bat(c, p, lerp(-60, W + 60, ph), my - 30 + 90 * k + 40 * Math.sin(ph * 9 + k), 10 + 2 * k, t * 12 + k); }
    // the estate from above: floor + crown bands far → near, searchers between the bands
    L(0.75); cached(c, p, "ni-floor", -300, NI_HOR - 10, W + 600, H - NI_HOR + 400, (g) => niFloor(g, p));
    // moonlight on the ditch: shimmer
    const dA = prj(-40, 0, 10.0), dB = prj(-40, 0, 11.1);
    for (let k = 0; k < 10; k++) { const x = mx - 260 + k * 30 + 6 * Math.sin(t * 1.2 + k), y = lerp(dB[1], dA[1], 0.3 + 0.4 * hash(k)); c.fillStyle = K(p, `rgba(255,255,246,${0.5 + 0.3 * Math.sin(t * 1.7 + k)})`, `rgba(190,210,255,${0.35 + 0.25 * Math.sin(t * 1.7 + k)})`); c.fillRect(x, y, 14 + 10 * hash(k), 1.6); }
    L(0.8); cached(c, p, "ni-b0", -300, NI_HOR - 60, W + 600, 420, (g) => niBand(g, p, 114, 999));
    fogBand(c, p, NI_HOR + 30, 70, 0.4 * mi + 0.1, t, 2);
    for (const s of NI_SEARCH) if (s.band === 0) niSearcher(c, p, s, t);
    L(0.85); cached(c, p, "ni-b1", -300, NI_HOR - 80, W + 600, 520, (g) => niBand(g, p, 80, 114));
    for (const s of NI_SEARCH) if (s.band === 1) niSearcher(c, p, s, t);
    fogBand(c, p, NI_HOR + 100, 90, 0.38 * mi + 0.05, t, 4);
    L(0.9); cached(c, p, "ni-b2", -300, NI_HOR - 140, W + 600, 820, (g) => niBand(g, p, 54.5, 80));
    for (const s of NI_SEARCH) if (s.band === 2) niSearcher(c, p, s, t);
    L(0.95); cached(c, p, "ni-b3", -400, NI_HOR - 260, W + 800, 1300, (g) => niBand(g, p, 20, 54.5));
    fogBand(c, p, NI_HOR + 330, 130, 0.3 * mi, t, 6);
    // near searcher's torch for [jejak]: only the lens glow + a hand is visible at the edge of the near crown's shadow
    L(1);
    const jA = win(t, JEJ - 0.3, niB + 1, 0.3);
    if (jA > 0.01) { const [x, y] = prj(NI_NEAR.X, NI_NEAR.Y, NI_NEAR.Z); glow(c, p, x, y, 26, "255,236,200", 0.8 * jA); c.fillStyle = K(p, "#fff4d8", `rgba(255,240,210,${jA})`); c.beginPath(); c.arc(x, y, 3, 0, TAU); c.fill(); }
    // fireflies drifting in the central avenue
    for (let k = 0; k < 10; k++) { const Z = 14 + hash(k * 2.1) * 22 + 1.5 * Math.sin(t * 0.3 + k), X = 4.5 + (hash(k * 3.7) - 0.5) * 3 + 0.6 * Math.sin(t * 0.5 + k * 2), [x, y] = prj(X, 1 + 0.6 * Math.sin(t * 0.7 + k), Z); firefly(c, p, x, y, Math.max(0, Math.sin(t * 1.2 + k * 2.7))); }
    // near row (live: fronds sway) + owl on the left crown
    for (const X of [-4.5, 13.5, -13.5, 4.5 + 9].filter((v, i, a) => a.indexOf(v) === i).sort((a, b) => Math.abs(b - 4.5) - Math.abs(a - 4.5))) niPalm(c, p, X, 12, br, 0);
    { const [ox, oy, sc] = prj(-4.5 + 1.6, niCrownY(-4.5, 12) + 0.2, 12); const hd = settle(t, M2 + 0.2, M2 + 1.2, -0.25, 0.3, 0.06); c.fillStyle = ink(p); c.beginPath(); c.ellipse(ox, oy - 0.25 * sc, 0.13 * sc, 0.22 * sc, 0, 0, TAU); c.fill(); c.beginPath(); c.arc(ox + hd * 0.05 * sc, oy - 0.5 * sc, 0.11 * sc, 0, TAU); c.fill(); c.beginPath(); c.moveTo(ox - 0.08 * sc + hd * 0.05 * sc, oy - 0.58 * sc); c.lineTo(ox - 0.06 * sc, oy - 0.68 * sc); c.lineTo(ox - 0.02 * sc + hd * 0.05 * sc, oy - 0.6 * sc); c.moveTo(ox + 0.08 * sc + hd * 0.05 * sc, oy - 0.58 * sc); c.lineTo(ox + 0.1 * sc, oy - 0.68 * sc); c.lineTo(ox + 0.04 * sc + hd * 0.05 * sc, oy - 0.6 * sc); c.fill(); if (!lit(p)) { c.fillStyle = "rgba(200,220,140,0.7)"; c.fillRect(ox - 0.06 * sc + hd * 0.08 * sc, oy - 0.53 * sc, 2, 2); c.fillRect(ox + 0.03 * sc + hd * 0.08 * sc, oy - 0.53 * sc, 2, 2); } }
    // frogs on the ditch bank: throats pulse while the crickets sing
    const cr = cricketsOn(t);
    for (let k = 0; k < 6; k++) { const [x, y, sc] = prj(-6 + k * 2.9 + hash(k * 4) * 1.2, 0, 11.15 + 0.1 * hash(k)); const s = 0.12 * sc, th = cr * Math.max(0, Math.sin(t * (5 + k) + k * 2)); c.fillStyle = ink(p); c.beginPath(); c.ellipse(x, y, s, s * 0.6, 0, 0, TAU); c.fill(); c.beginPath(); c.arc(x + s * 0.7 * (k % 2 ? 1 : -1), y - s * 0.3, s * 0.42, 0, TAU); c.fill(); c.fillStyle = K(p, "#d8d0b4", "#3a4a6a"); c.beginPath(); c.arc(x + s * 0.8 * (k % 2 ? 1 : -1), y, s * (0.15 + 0.3 * th), 0, TAU); c.fill(); }
    // spider web glinting between two near fronds
    web(c, p, 470, 1520, 38, t, 11, 2 * Math.sin(t * 0.8) * br);
    // drifting mist sheets over the canopy (thicker on night 2)
    fogSheet(c, p, NI_HOR + 120, NI_HOR + 520, 0.22 * mi, -300, W + 300, "200,204,206", "52,66,96");
    fogBand(c, p, 1250, 160, 0.16 * mi, t, 9);
    // foreground: a blurred frond tip at the top-left + leaf tips at the bottom-right
    fg(c, p, L, () => {
      c.lineWidth = 8; c.beginPath(); c.moveTo(-80, 60); c.quadraticCurveTo(80, 120 + 6 * Math.sin(t * 0.7) * br, 200, 260 + 8 * Math.sin(t * 0.7) * br); c.stroke();
      for (let k = 1; k < 10; k++) { const f = k / 10, x = lerp(-80, 200, f), y = lerp(60, 260, f * f) + 8 * Math.sin(t * 0.7) * br * f; c.lineWidth = 4; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 10, y + 55); c.moveTo(x, y); c.lineTo(x + 40, y - 30); c.stroke(); }
      for (let k = 0; k < 5; k++) { c.lineWidth = 6; c.beginPath(); c.moveTo(1100, 1980); c.quadraticCurveTo(1060 - k * 20, 1860, 1000 - k * 30, 1780 + k * 30 + 5 * Math.sin(t * 0.6 + k) * br); c.stroke(); }
    }, 8);
  },
  lights: (u, t) => {
    const [mx, my] = niMoon(t), tp = move(t, M2 - 0.7, M2 + 0.9, 0, 1);
    const ls: Light[] = [
      { k: "spot", x: mx, y: my, r: 600, i: 0.5, col: MOON },
      { k: "spot", x: lerp(700, 760, tp), y: 700, r: 1500, i: 0.3 - 0.06 * tp, col: MOON },
    ];
    for (const s of NI_SEARCH) {
      const a = niAlive(s, t); if (a < 0.01) continue;
      const [ox, oy] = prj(s.X, 1.2, s.Z), [tx, ty, sc] = prj(s.X + niSweep(s, t), 0, s.Z + 11);
      ls.push({ k: "cone", ox, oy, tx, ty, w: 2.4 * sc, r: 2.8 * sc, i: 0.6 * a * flick(t + s.ph), col: TORCH, beam: 0.75 });
    }
    const jA = win(t, JEJ - 0.3, niB + 1, 0.3);
    if (jA > 0.01) { const [ox, oy] = prj(NI_NEAR.X, NI_NEAR.Y, NI_NEAR.Z), [tx, ty, sc] = prj(4.5 + 3.4 * niJejak(t), 0, 25); ls.push({ k: "cone", ox, oy, tx, ty, w: 2.2 * sc, r: 2.8 * sc, i: 0.85 * jA, col: TORCH, beam: 0.95 }); }
    return ls;
  },
  amb: (u, t) => 0.14 - 0.03 * move(t, M2 - 0.7, M2 + 0.9, 0, 1),
  cam: (u, t) => ({ z: move(t, niA, niB, 1.06, 1.13), cx: move(t, niA, niB, 540, 545), cy: move(t, niA, niB, 960, 990), rot: 0 }),
};
function win(t: number, a: number, b: number, r = 0.35) { return Math.max(0, Math.min(1, (t - a) / r)) * Math.max(0, Math.min(1, (b - t) / r)); }

// ======================================================================
// 3. SOUND: 28 May, dawn mist at Parit Wakaf. The worker walks the harvesting path, egrek on his shoulder; birds.
//    [terdengar] he slows; [bunyi] he stops (crickets cut) and turns toward the rows on the left (≥ 0.8 s, eased).
// ======================================================================
const [soA, soB] = SHOT_RANGE("sound");
const TER = CUE("terdengar"), BUN = CUE("bunyi"), ANEH = CUE("aneh");
const SO_GY = 1100, SO_H = SIZE.wide, SO_DY = 50; // SO_DY: whole set lowered (camera cy is clamped) so his head clears the labels                       // he is a standing adult at WIDE size
const soH = (y: number) => (y - 850) * (SO_H / 250);         // person height at ground y (same perspective)
const SO_X0 = 300;
/** speed profile: full walk, eases to a hesitant pace at [terdengar], stops exactly at [bunyi] */
const soSpeed = (t: number) => t >= BUN ? 0 : 1 - 0.58 * move(t, TER - 0.1, TER + 0.6, 0, 1) - 0.42 * move(t, BUN - 0.75, BUN, 0, 1);
const SO_INT: number[] = []; const SO_DT = 1 / 120;
{ let acc = 0; for (let k = 0; soA + k * SO_DT <= soB + 1; k++) { SO_INT.push(acc); acc += soSpeed(soA + (k + 0.5) * SO_DT) * SO_DT; } }
const soI = (t: number) => { const f = (t - soA) / SO_DT; if (f <= 0) return 0; const i = Math.min(SO_INT.length - 2, Math.floor(f)); return lerp(SO_INT[i], SO_INT[i + 1], f - i); };
const SO_ST = 0.72, SO_STEP = 0.69 * SO_H * SO_ST;
const SO_V = SO_STEP / 1.35;
// choose the cycle count so that the walk ends with both knees straight (phase = π/2 + kπ), then he simply stands
const SO_ITOT = soI(BUN), SO_K = Math.round((TAU * SO_V * SO_ITOT) / SO_STEP / Math.PI - 0.5), SO_PHK = (Math.PI / 2 + SO_K * Math.PI) / SO_ITOT;
// he walks LEFT (egrek trailing up-right, clear of the labels); the camera eases with him and comes to rest at pan 0
const SO_XS = 720 + 0.86 * SO_V * SO_ITOT;
const soX = (t: number) => SO_XS - SO_V * soI(t);
const soPan = (t: number) => 0.86 * SO_V * (SO_ITOT - Math.min(SO_ITOT, soI(t)));
const soTurn = (_t: number) => 1;
void SO_X0;
function soPose(t: number): SidePose {
  const sp = soSpeed(t), moving = t < BUN - 0.02;
  const look = settle(t, BUN + 0.25, BUN + 1.25, 0, -0.12, 0.1) + 0.06 * move(t, TER, TER + 0.8, 0, 1) * (1 - move(t, BUN, BUN + 0.6, 0, 1));
  return { dir: -1, walk: moving ? SO_PHK * soI(t) : undefined, stride: SO_ST * (0.25 + 0.75 * sp), lean: 0.05 * sp, head: 0.04 + look, idle: { t, seed: 5, amount: moving ? 0.3 : 0.55 } };
}
const SO_LINES: [number, number, number, number][] = [[880, 0.42, 4, 0], [910, 0.58, 3, 0.4], [960, 0.74, 2, 0.15], [1022, 0.88, 1, 0.6]]; // ground y, depth, fill idx, offset
function soRow(g: C2, p: Pal, i: number) {
  const [y, d, fi, off] = SO_LINES[i], hp = soH(y), span = W + 1500 * d + 600;
  g.fillStyle = DEPTH_FILL(p, fi); g.fillRect(-300, y - 3, span, 6 + 2 * i);
  palmRow(g, p, y, hp, -300, span - 300, off, 200 + i * 31, DEPTH_FILL(p, fi));
  if (i === 3) {
    // the row beside the path: trunk numbers + frond stacks + ferns
    const sp = (9 / 1.7) * hp;
    for (let x = -300 + off * sp, k = 0; x < span; x += sp, k++) { trunkMark(g, p, x + (hash(200 + i * 31 + k * 3.3) - 0.5) * sp * 0.18, y - hp * 0.55, 13, "P" + (12 + k)); }
    for (let k = 0; k < 22; k++) frondGround(g, p, -250 + k * 140 + 40 * hash(k), y + 6 + 8 * hash(k * 2), 160 + 60 * hash(k * 3), (k % 2 ? 0 : Math.PI) + (hash(k) - 0.5) * 0.3, k + 300, 1, 0.3);
  }
}
function soGround(g: C2, p: Pal) {
  const x0 = -300, x1 = W + 2000;
  const gr = g.createLinearGradient(0, 1020, 0, H + 100); gr.addColorStop(0, K(p, "#8a7a5e", "#0c1220")); gr.addColorStop(1, K(p, "#5e4e38", "#060a14"));
  g.fillStyle = gr; g.fillRect(x0, 1025, x1 - x0, H - 900);
  litter(g, p, x0, 1028, x1 - x0, 50, 520, 9, 0.8, 0.6);
  // harvesting path: packed earth with wheelbarrow ruts + puddles reflecting the pale sky
  g.fillStyle = K(p, "#b8a682", "#16203a"); g.fillRect(x0, 1078, x1 - x0, 40);
  g.strokeStyle = K(p, "rgba(80,60,36,0.5)", "rgba(2,4,10,0.6)"); g.lineWidth = 4; g.beginPath(); g.moveTo(x0, 1092); for (let x = x0; x < x1; x += 40) g.lineTo(x, 1092 + 2 * Math.sin(x * 0.01)); g.stroke();
  g.beginPath(); g.moveTo(x0, 1104); for (let x = x0; x < x1; x += 40) g.lineTo(x, 1104 + 2 * Math.sin(x * 0.013 + 1)); g.stroke();
  for (const px of [180, 820, 1500, 2150]) puddle(g, p, px, 1098, 60, 7, "#e4ddcc", "#24304a");
  for (let k = 0; k < 120; k++) { const x = x0 + hash(k * 3.9) * (x1 - x0), y = 1080 + hash(k * 2.2) * 36; g.fillStyle = K(p, "#8a7a5a", "#0c1222"); g.fillRect(x, y, 2 + 2 * hash(k), 1.5); }
  for (let k = 0; k < 18; k++) fruitlet(g, p, x0 + hash(k * 7.7) * (x1 - x0), 1084 + hash(k * 1.1) * 30, 4, k + 7);
  // the ditch (parit) in front of the path: still water, reed edge, lily leaves
  g.fillStyle = K(p, "#4a3a28", "#04060c"); g.fillRect(x0, 1120, x1 - x0, 12);
  g.fillStyle = K(p, "#c8c2b0", "#1a2440"); g.fillRect(x0, 1132, x1 - x0, 70);
  g.fillStyle = K(p, "#4a3a28", "#04060c"); g.fillRect(x0, 1202, x1 - x0, 10);
  for (let k = 0; k < 26; k++) { const x = x0 + hash(k * 5.3) * (x1 - x0), y = 1150 + hash(k * 1.9) * 40; g.fillStyle = K(p, "#5e7a46", "#08121e"); g.beginPath(); g.ellipse(x, y, 16, 5, 0, 0.3, TAU - 0.3); g.lineTo(x, y); g.fill(); }
  for (let k = 0; k < 70; k++) tuft(g, x0 + k * 38 + 20 * hash(k), 1128, 26 + 14 * hash(k * 2), 7, 0.04, K(p, "#5e6a3a", "#08101c"), k, 1.6);
  // near bank: grass, ferns, fallen fronds (calm, under the captions)
  const gr2 = g.createLinearGradient(0, 1210, 0, H + 100); gr2.addColorStop(0, K(p, "#6e6244", "#0a0f1c")); gr2.addColorStop(1, K(p, "#4e4430", "#05080f"));
  g.fillStyle = gr2; g.fillRect(x0, 1210, x1 - x0, H - 1000);
  for (let k = 0; k < 140; k++) { const x = x0 + hash(k * 2.3) * (x1 - x0), y = 1230 + Math.pow(hash(k * 7.1), 1.2) * 650, s = 0.6 + (y - 1210) / 500; tuft(g, x, y, 22 * s, 7, 0.03, K(p, "#5a5a36", "#080e1a"), k + 40, 1.6 * s); }
  for (let k = 0; k < 10; k++) frondGround(g, p, x0 + k * 260 + 80 * hash(k), 1300 + 200 * hash(k * 2), 300 + 80 * hash(k), (k % 2 ? 0 : Math.PI) + 0.1, k + 70, 1, 0.3);
  // fruit collection spot + parked wheelbarrow of bunches + his kapcai parked where he started
  platform(g, p, 1950, 1076, 200, 71);
  for (let k = 0; k < 4; k++) tandan(g, p, 2120 + k * 36, 1082 + 4 * (k % 2), 46, 80 + k);
  wheelbarrow(g, p, 1830, 1084, 150, 1, 1, 91);
  kapcai(g, p, 2240, 1074, soH(1074), 1, 0.4, 0);
  g.fillStyle = K(p, "#c8b880", "#1a2236"); g.beginPath(); g.arc(2360, 1074 - 0.29 * soH(1074) / 1.7 * 2.45 - 10, 16, Math.PI, 0); g.fill(); // helmet on the seat
  busut(g, p, 2600, 1060, 80, 5);
  // rotting frond stump with mushrooms by the path
  g.fillStyle = K(p, "#5a4630", "#05080f"); g.fillRect(1180, 1052, 70, 26); for (let k = 0; k < 4; k++) mushroom(g, p, 1190 + k * 16, 1054, 14 + 4 * hash(k), k + 40);
}
const soundShot: Shot = {
  name: "sound", a: soA, b: soB, dust: 0.5,
  draw: (c, p, u, t, L) => {
    const br = breeze(t), pan = soPan(t), mi = mist(t), cr = cricketsOn(t), still = 1 - move(t, BUN, BUN + 0.5, 0, 1);
    const PL = (d: number) => { L(d); c.translate(-pan * d, SO_DY); };
    // dawn sky + sun disc in the mist
    PL(0.15);
    const sk = c.createLinearGradient(0, -200, 0, 900); sk.addColorStop(0, K(p, "#a9aaa2", "#141c30")); sk.addColorStop(0.6, K(p, "#e2d8c2", "#2a3450")); sk.addColorStop(1, K(p, "#f2e6cc", "#3c4660"));
    c.fillStyle = sk; c.fillRect(-300, -300, W + 1200, 1300);
    glow(c, p, 900, 640, 360, "240,220,190", 0.3);
    if (lit(p)) { const sg = c.createRadialGradient(900, 640, 0, 900, 640, 90); sg.addColorStop(0, "rgba(255,250,236,0.95)"); sg.addColorStop(1, "rgba(255,244,220,0)"); c.fillStyle = sg; c.fillRect(800, 540, 200, 200); }
    // birds crossing the pale sky (a pair of bulbuls / swiftlets); they wheel away after the sound
    for (let k = 0; k < 6; k++) { const ph = ((t - soA) * (0.07 + 0.01 * k) + k * 0.17) % 1, bx = lerp(-100, W + 300, ph), by = 160 + 50 * k + 40 * Math.sin(ph * 7 + k) - 60 * move(t, BUN, BUN + 1.5, 0, 1) * (k % 2); bird(c, p, bx, by, 9 + 2 * (k % 3), t * (6 + k) + k, K(p, "#3a3428", "#0a1020")); }
    SO_LINES.forEach(([y, d], i) => {
      PL(d); const hp = soH(y), top = Math.max(-420, y - hp * 2.5 * 1.3 * 2.0);
      cached(c, p, "so-row" + i, -300, top, W + 1500 * d + 900, y - top + 20, (g) => soRow(g, p, i));
      fogBand(c, p, y - hp * 0.6, 60 + 30 * i, (0.42 - 0.06 * i) * mi, t, 11 + i, -300, W + 1600);
      fogSheet(c, p, y - hp * 2.2, y + 20, 0.3 * mi * (1 - i * 0.18), -300, W + 1700, "232,226,210", "70,84,110");
    });
    // ferns in the near row's boots + dew drops from frond tips (live)
    PL(0.88);
    for (let k = 0; k < 6; k++) { const x = 200 + k * 420 + 60 * hash(k), y = 860 + 60 * hash(k * 2); fern(c, x, y, 70 + 30 * hash(k * 3), -0.4 + 0.8 * hash(k * 4) + 0.06 * Math.sin(t * 0.8 + k) * br, 0.2, K(p, "#4e5a30", "#07101a"), k + 500, 2); drip(c, p, x + 20, y - 40, 1076, t, 2.4 + hash(k), k + 600, 1.2); }
    PL(1);
    cached(c, p, "so-ground", -300, 1010, W + 2300, H - 900, (g) => soGround(g, p));
    // water: sky reflection + slow ripples; dragonfly over it; a water skater
    for (let k = 0; k < 28; k++) { const x = -200 + k * 95 + 10 * Math.sin(t * 0.6 + k), y = 1140 + (k % 5) * 12; c.strokeStyle = K(p, `rgba(255,252,240,${0.45 + 0.2 * Math.sin(t * 0.9 + k)})`, "rgba(130,146,180,0.3)"); c.lineWidth = 1.3; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 30 + 20 * hash(k), y); c.stroke(); }
    { const x = 1250 + 120 * Math.sin(t * 0.4), y = 1120 + 20 * Math.sin(t * 0.9); c.strokeStyle = ink(p); c.lineWidth = 2; c.beginPath(); c.moveTo(x - 14, y); c.lineTo(x + 14, y); c.stroke(); c.strokeStyle = K(p, "rgba(255,255,250,0.6)", "rgba(150,170,210,0.4)"); c.lineWidth = 1; c.beginPath(); c.ellipse(x - 2, y - 3, 10, 2.5 + 2 * Math.abs(Math.sin(t * 30)), -0.2, 0, TAU); c.ellipse(x + 3, y - 3, 10, 2.5 + 2 * Math.abs(Math.sin(t * 30 + 1)), 0.2, 0, TAU); c.stroke(); }
    { const x = 600 + 30 * Math.sin(t * 0.35), y = 1170; c.strokeStyle = ink(p); c.lineWidth = 1; c.beginPath(); c.moveTo(x - 8, y - 3); c.lineTo(x + 8, y + 3); c.moveTo(x - 8, y + 3); c.lineTo(x + 8, y - 3); c.stroke(); c.strokeStyle = K(p, "rgba(255,255,250,0.5)", "rgba(150,170,210,0.3)"); c.beginPath(); c.ellipse(x, y + 2, 14 + 4 * Math.sin(t * 2), 3, 0, 0, TAU); c.stroke(); }
    // white egret wading in the ditch (slow step; freezes when the sound comes)
    { const ex = 1420 + 40 * move(t, soA, BUN, 0, 1), ey = 1180, nk = 0.15 * Math.sin(t * 0.9) * still; c.fillStyle = K(p, "#f4f0e4", "#2a3550"); c.beginPath(); c.ellipse(ex, ey - 46, 26, 13, -0.2, 0, TAU); c.fill(); c.strokeStyle = K(p, "#f4f0e4", "#2a3550"); c.lineWidth = 5; c.beginPath(); c.moveTo(ex + 18, ey - 52); c.quadraticCurveTo(ex + 30, ey - 80 + nk * 20, ex + 24 + nk * 10, ey - 96); c.stroke(); c.fillStyle = K(p, "#f4f0e4", "#2a3550"); c.beginPath(); c.arc(ex + 26 + nk * 10, ey - 98, 6, 0, TAU); c.fill(); c.strokeStyle = K(p, "#c8a030", "#1a2236"); c.lineWidth = 2.5; c.beginPath(); c.moveTo(ex + 31 + nk * 10, ey - 98); c.lineTo(ex + 48 + nk * 10, ey - 95); c.stroke(); c.strokeStyle = ink(p); c.lineWidth = 2; c.beginPath(); c.moveTo(ex - 4, ey - 36); c.lineTo(ex - 6, ey); c.moveTo(ex + 6, ey - 36); c.lineTo(ex + 8 + 4 * Math.sin(t * 0.8) * still, ey); c.stroke(); }
    // biawak (monitor lizard) easing along the far bank of the ditch
    { const bx = 2300 - 60 * move(t, soA, soB, 0, 1), by = 1124, wv = Math.sin(t * 2.2) * still; c.fillStyle = ink(p); c.beginPath(); c.moveTo(bx - 120, by + 2); c.quadraticCurveTo(bx - 60, by - 4 + 4 * wv, bx - 20, by - 6); c.quadraticCurveTo(bx + 30, by - 14, bx + 60, by - 8); c.quadraticCurveTo(bx + 78, by - 6, bx + 84, by - 2); c.quadraticCurveTo(bx + 60, by + 2, bx + 30, by); c.quadraticCurveTo(bx - 40, by + 4, bx - 120, by + 2); c.fill(); for (const [lx, ph] of [[bx - 8, 0], [bx + 40, Math.PI]] as [number, number][]) { c.strokeStyle = ink(p); c.lineWidth = 4; c.beginPath(); c.moveTo(lx, by - 4); c.lineTo(lx + 10 * Math.sin(t * 2.2 + ph) * still, by + 6); c.stroke(); } }
    // spider web with dew between two fronds on the near bank
    web(c, p, 900, 1265, 44, t, 21, 2 * Math.sin(t * 0.7) * br);
    // THE WORKER
    const x = soX(t), k = soTurn(t), pose = soPose(t), fill = p.fig;
    c.fillStyle = K(p, "rgba(60,40,20,0.3)", "rgba(0,0,0,0.4)"); c.beginPath(); c.ellipse(x, SO_GY + 3, SO_H * 0.13, SO_H * 0.018, 0, 0, TAU); c.fill();
    const drawW = (kk: number, a: number) => { c.save(); c.globalAlpha *= a; flipAt(c, x, kk, () => { pekerja(c, p, x, SO_GY, SO_H, fill, pose, { t, tool: "egrek", seed: 5 }); }); c.restore(); };
    if (Math.abs(k) >= 0.35) drawW(k, 1);
    else { const f = (k + 0.35) / 0.7; drawW(0.35, f); drawW(-0.35, 1 - f); }
    // his faint reflection in the ditch water
    c.save(); c.beginPath(); c.rect(-400, 1133, W + 3000, 70); c.clip(); c.globalAlpha = lit(p) ? 0.18 : 0.25; c.translate(0, 1.5 * 1134); c.scale(1, -0.5); flipAt(c, x, Math.abs(k) >= 0.35 ? k : (k < 0 ? -0.35 : 0.35), () => { pekerja(c, p, x, SO_GY + 1134 * 0, SO_H, fill, pose, { t, tool: "egrek", seed: 5 }); }); c.restore();
    // cicada on the nearest trunk + ants on the path; insects stop at the sound
    for (let k2 = 0; k2 < 12; k2++) { const ax = 1000 + ((k2 * 23 + (t - soA) * 14 * still) % 260), ay = 1110 + 2 * Math.sin(k2); c.fillStyle = ink(p); c.fillRect(ax, ay, 3, 2); }
    beetle(c, p, 1320 + 20 * move(t, soA, BUN, 0, 1), 1300, 0.2, 9, t, still);
    // gnats dancing in the light (stop moving after the sound)
    c.fillStyle = K(p, "#2a2018", "rgba(200,210,230,0.6)"); for (let k2 = 0; k2 < 16; k2++) { const a = (t * still + (BUN - soA) * (1 - still)) * (0.9 + hash(k2)) + k2; c.fillRect(1600 + Math.cos(a * 1.3) * 40 + 12 * Math.sin(a * 2.9), 900 + Math.sin(a) * 30, 1.6, 1.6); }
    // cicada body on the near trunk: wings shiver while the insects sing
    { const cx = 1640, cy = 880, vib = cr * Math.sin(t * 40) * 0.6; c.fillStyle = ink(p); c.beginPath(); c.ellipse(cx, cy, 5, 11, 0, 0, TAU); c.fill(); c.strokeStyle = K(p, "rgba(255,255,250,0.6)", "rgba(150,170,210,0.4)"); c.lineWidth = 1; c.beginPath(); c.ellipse(cx - 4, cy + 4, 4, 13 + vib, 0.25, 0, TAU); c.ellipse(cx + 4, cy + 4, 4, 13 - vib, -0.25, 0, TAU); c.stroke(); }
    // foreground (1.6): hanging frond across the top, ferns in the bottom corners
    L(1.6); c.translate(-pan * 1.6, SO_DY);
    c.save(); c.filter = "blur(7px)"; c.fillStyle = p.fig; c.strokeStyle = p.fig;
    for (let k2 = 0; k2 < 4; k2++) { const bx = 200 + k2 * 900; c.lineWidth = 9; c.beginPath(); c.moveTo(bx - 260, -80); c.quadraticCurveTo(bx, 40 + 8 * Math.sin(t * 0.7 + k2) * br, bx + 200, 150 + 10 * Math.sin(t * 0.7 + k2) * br); c.stroke(); for (let j = 1; j < 12; j++) { const f = j / 12, xx = lerp(bx - 260, bx + 200, f), yy = lerp(-80, 150, f * f) + 8 * Math.sin(t * 0.7 + k2) * br * f; c.lineWidth = 4; c.beginPath(); c.moveTo(xx, yy); c.lineTo(xx + 12, yy + 70); c.moveTo(xx, yy); c.lineTo(xx + 40, yy - 34); c.stroke(); } }
    for (let k2 = 0; k2 < 4; k2++) fern(c, -40 + k2 * 1300, 1990, 300, 0.4 - (k2 % 2) * 0.8 + 0.03 * Math.sin(t * 0.6 + k2) * br, 0.25, p.fig, k2 + 700, 6);
    c.restore(); c.filter = "none";
    // morning mist drifting low over everything
    L(1); c.translate(0, SO_DY); fogBand(c, p, 1000, 120, 0.18 * mi, t, 17);
  },
  lights: (u, t) => {
    const pan = soPan(t);
    const ls: Light[] = [
      { k: "spot", x: 900 - pan * 0.15, y: 640 + SO_DY, r: 1700, i: 0.62, col: DAWN },
      { k: "spot", x: 540, y: 1300 + SO_DY, r: 1100, i: 0.22, col: DAWN },
    ];
    // shafts of dawn light slanting down through the canopy (move with the world at depth ≈ 0.8)
    for (const [ox, tx, w] of [[1250, 760, 200], [1900, 1420, 170], [2600, 2080, 220], [3300, 2800, 190]] as [number, number, number][]) {
      ls.push({ k: "cone", ox: ox - pan * 0.8, oy: -120, tx: tx - pan * 0.8, ty: 1060 + SO_DY, w, r: w * 1.2, i: 0.34, col: DAWN, beam: 0.55 });
    }
    return ls;
  },
  amb: (u, t) => 0.44 - 0.04 * move(t, BUN, ANEH + 0.4, 0, 1),
  cam: (u, t) => ({ z: move(t, soA, BUN, 1.05, 1.07) + 0.03 * move(t, BUN, soB, 0, 1), cx: 540, cy: move(t, soA, soB, 860, 850), rot: 0 }),
};

// ======================================================================
// 4. FOUND: 10.50 am. Nathiah slumped against the base of a palm among fallen fronds, breathing (breathPhase);
//    the worker crouches beside her, egrek laid on the ground. Soft morning light through the canopy. MEDIUM size.
// ======================================================================
const [foA, foB] = SHOT_RANGE("found");
const JUM = CUE("jumpa"), LEM = CUE("lemah"), BIN = CUE("bingung"), KM = CUE("km");
const FO_GY = 1270;                                         // ground under her hip (world). Head stays below the stamp band.
const FO_NH = SIZE.medium * SIZE.nenek, FO_PH = SIZE.medium;
const FO_NX = 690, FO_PX = 30;
const FO_TR = { x: 900, w: 330 };                           // the trunk she leans on
function foPoseN(t: number): SidePose {
  const lift = settle(t, BIN - 0.1, BIN + 0.9, 0, 1, 0.05) * (1 - move(t, KM + 0.2, KM + 1.6, 0, 1));
  const glance = 0.05 * Math.sin((t - BIN) * 1.3) * lift;
  return { dir: -1, sit: 0.06 * FO_NH, lean: -0.06 - 0.03 * lift, head: 0.42 - 0.3 * lift + glance, breath: breathPhase(t), armF: [0.55, 0.9], armB: [0.35, 1.3], idle: { t, seed: 3, amount: 0.25 } };
}
function foPoseP(t: number, NJ: Joints | null): SidePose {
  const inK = settle(t, foA - 0.2, JUM + 0.9, 0, 1, 0.04);
  const reach: P2 | undefined = NJ ? [lerp(NJ.AF.el[0], NJ.AF.ha[0], 0.5) - 10, lerp(NJ.AF.el[1], NJ.AF.ha[1], 0.5) - 6] : undefined;
  const r = move(t, JUM + 0.2, LEM - 0.2, 0, 1);
  return { dir: 1, sit: lerp(0.16, 0.08, inK) * FO_PH, lean: lerp(0.36, 0.6, inK), head: 0.25 + 0.05 * Math.sin(t * 0.5), reachF: r > 0.5 && reach ? reach : undefined, armF: [lerp(0.3, 1.1, r), lerp(0.4, 0.5, r)], gripF: "open", armB: [0.7, 1.6], gripB: "open", idle: { t, seed: 5, amount: 0.35 } };
}
function foBack(g: C2, p: Pal) {
  // canopy-shaded estate behind them: rows of trunks in mist at three depths, fronds overhead
  const sk = g.createLinearGradient(0, -200, 0, 1100); sk.addColorStop(0, K(p, "#c9c6b0", "#121a2c")); sk.addColorStop(1, K(p, "#e6dcc4", "#24304a"));
  g.fillStyle = sk; g.fillRect(-300, -300, W + 600, 1400);
  for (const [y, hp, fi, sd] of [[900, 90, 4, 1], [960, 170, 3, 2], [1040, 300, 2, 3]] as [number, number, number, number][]) {
    palmRow(g, p, y, hp, -300, W + 300, sd * 0.3, 400 + sd * 17, DEPTH_FILL(p, fi));
    g.fillStyle = lit(p) ? "rgba(226,220,204,0.5)" : "rgba(50,64,92,0.35)"; g.fillRect(-300, y - hp * 2.6, W + 600, hp * 2.6 + 10);
    g.fillStyle = DEPTH_FILL(p, fi); g.fillRect(-300, y - 2, W + 600, 8);
    for (let k = 0; k < 10; k++) frondGround(g, p, -200 + k * 150 + 50 * hash(k + sd), y + 4, hp * 0.9, (k % 2 ? 0 : Math.PI), k + sd * 20, 1, 0.3);
  }
  // wheelbarrow + collection pile far back in the mist; termite mound mid
  wheelbarrow(g, p, 300, 1046, 80, -1, 1, 5); busut(g, p, 860, 1046, 60, 9);
}
function foGround(g: C2, p: Pal) {
  const gr = g.createLinearGradient(0, 1040, 0, H + 100); gr.addColorStop(0, K(p, "#8e7a58", "#0b111e")); gr.addColorStop(1, K(p, "#5a4832", "#05080f"));
  g.fillStyle = gr; g.fillRect(-300, 1044, W + 600, H - 900);
  litter(g, p, -300, 1050, W + 600, 700, 900, 31, 1.4, 1.3);
  for (let k = 0; k < 60; k++) { const y = 1060 + Math.pow(hash(k * 3.3), 1.3) * 650; fruitlet(g, p, hash(k * 5.9) * W, y, 3 + 9 * ((y - 1050) / 650), k + 120); }
  // fallen dry fronds all around (big, near)
  for (const [x, y, l, a, sd] of [[-120, 1120, 560, 0.1, 1], [1180, 1150, 600, Math.PI - 0.05, 2], [-80, 1360, 700, -0.05, 3], [700, 1420, 620, Math.PI + 0.12, 4], [400, 1090, 420, 0.25, 5], [1150, 1300, 500, Math.PI + 0.2, 6]] as [number, number, number, number, number][]) frondGround(g, p, x, y, l, a, sd + 40, 1, 0.32);
  // the egrek laid on the ground (long aluminium pole + curved sickle blade), behind them
  const e0: P2 = [-140, 1215], e1: P2 = [820, 1118];
  g.strokeStyle = K(p, "#b8b4a8", "#1e2a44"); g.lineWidth = 9; g.lineCap = "round"; g.beginPath(); g.moveTo(e0[0], e0[1]); g.lineTo(e1[0], e1[1]); g.stroke();
  g.strokeStyle = ink(p); g.lineWidth = 1.5; g.beginPath(); g.moveTo(e0[0], e0[1] + 4); g.lineTo(e1[0], e1[1] + 4); g.stroke();
  for (const f of [0.33, 0.66]) { const x = lerp(e0[0], e1[0], f), y = lerp(e0[1], e1[1], f); g.fillStyle = ink(p); g.fillRect(x - 6, y - 7, 12, 14); } // telescopic joints
  g.fillStyle = K(p, "#8a8478", "#2a3550"); g.beginPath(); g.moveTo(e1[0], e1[1] - 3); g.quadraticCurveTo(e1[0] + 60, e1[1] - 40, e1[0] + 120, e1[1] - 6); g.quadraticCurveTo(e1[0] + 70, e1[1] - 22, e1[0] + 6, e1[1] + 5); g.closePath(); g.fill(); g.strokeStyle = ink(p); g.lineWidth = 2; g.stroke();
  // puddle with sky reflection, mushrooms on a rotting frond butt, tandan on the ground
  puddle(g, p, 420, 1500, 110, 16, "#e8e0cc", "#22304c");
  g.fillStyle = K(p, "#5a4630", "#05080f"); g.fillRect(60, 1440, 120, 34); for (let k = 0; k < 5; k++) mushroom(g, p, 74 + k * 22, 1442, 18 + 6 * hash(k), k + 90);
  tandan(g, p, 980, 1180, 90, 77); tandan(g, p, 160, 1100, 60, 78);
}
function foTrunk(g: C2, p: Pal) {
  const { x, w } = FO_TR;
  bootTrunk(g, p, x, -200, FO_GY - 20, w, 51, 1);
  palmRoots(g, p, x, FO_GY - 10, w * 1.3, 61);
  // moss collar + epiphytic fern clumps + a paint census mark
  for (let k = 0; k < 4; k++) fern(g, x - w * 0.4 + k * w * 0.27, 540 + 260 * hash(k), 120 + 60 * hash(k * 3), -0.6 + 0.4 * k, 0.25, K(p, "#4e5a30", "#07101a"), k + 800, 2.5);
  trunkMark(g, p, x - w * 0.2, 760, 16, "D-14");
}
const foundShot: Shot = {
  name: "found", a: foA, b: foB, dust: 0.6,
  draw: (c, p, u, t, L) => {
    const br = breeze(t), mi = mist(t);
    L(0.6); cached(c, p, "fo-back", -300, -300, W + 600, 1400, (g) => foBack(g, p));
    fogBand(c, p, 940, 120, 0.45 * mi, t, 3); fogSheet(c, p, 700, 1080, 0.35 * mi, -300, W + 300, "236,230,214", "64,78,104");
    // birds crossing the bright gap high in the canopy; a squirrel hopping on a far trunk
    for (let k = 0; k < 3; k++) { const ph = ((t - foA) * 0.08 + k * 0.33) % 1; bird(c, p, lerp(-60, W + 60, ph), 170 + 60 * k + 20 * Math.sin(ph * 8), 8, t * 7 + k, K(p, "#3a3428", "#0a1020")); }
    { const hop = Math.max(0, Math.sin((t - foA) * 2.2)), sx = 150 + 6 * Math.floor((t - foA) * 0.7), sy = 820 - 40 * move(t, foA, foB, 0, 1) - 6 * hop; c.fillStyle = ink(p); c.beginPath(); c.ellipse(sx, sy, 5, 9, 0.2, 0, TAU); c.fill(); c.beginPath(); c.ellipse(sx + 2, sy + 12, 4, 9, -0.6 + 0.2 * hop, 0, TAU); c.fill(); }
    L(0.85);
    // middle trunks (live sway for the fronds near the top)
    for (const [x, sd] of [[-60, 811], [420, 812]] as [number, number][]) sawit(c, p, x, 1080, 480, DEPTH_FILL(p, 1), { t, seed: sd, sway: br, fruit: true });
    fogBand(c, p, 1060, 90, 0.3 * mi, t, 5);
    L(1);
    cached(c, p, "fo-ground", -300, 1030, W + 600, H - 900, (g) => foGround(g, p));
    cached(c, p, "fo-trunk", FO_TR.x - FO_TR.w * 1.2, -220, FO_TR.w * 2.4, FO_GY + 240, (g) => foTrunk(g, p));
    // ants climbing the trunk in a line + a snail on a boot + ferns in the boots swaying (live)
    for (let k = 0; k < 16; k++) { const f = ((k * 0.061 + (t - foA) * 0.02) % 1), ax = FO_TR.x - FO_TR.w * 0.42 + 6 * Math.sin(f * 30), ay = FO_GY - 40 - f * 700; c.fillStyle = ink(p); c.fillRect(ax, ay, 2.5, 4); }
    { const sx = FO_TR.x - FO_TR.w * 0.05 - 8 * move(t, foA, foB, 0, 1), sy = 640; c.fillStyle = K(p, "#a88a60", "#141c2e"); c.beginPath(); c.arc(sx, sy, 10, 0, TAU); c.fill(); c.strokeStyle = ink(p); c.lineWidth = 1.5; c.beginPath(); c.arc(sx, sy, 6, 0, 5); c.stroke(); c.fillStyle = ink(p); c.beginPath(); c.ellipse(sx - 12, sy + 8, 10, 3, 0, 0, TAU); c.fill(); }
    for (let k = 0; k < 3; k++) fern(c, FO_TR.x - FO_TR.w * 0.45 + k * 70, 440 + k * 120, 110, -0.9 + 0.3 * k + 0.07 * Math.sin(t * 0.8 + k) * br, 0.3, K(p, "#4e5a30", "#07101a"), k + 850, 2.4);
    // spider web between two fronds by the trunk (dew glints in the light)
    web(c, p, FO_TR.x - FO_TR.w * 0.62, 1000, 54, t, 41, 2 * Math.sin(t * 0.6) * br);
    // dew dripping from a frond tip above
    drip(c, p, 560, 140, 1100, t, 2.9, 3, 1.4);
    // NATHIAH: slumped against the trunk, breathing (breathPhase)
    c.fillStyle = K(p, "rgba(50,30,16,0.35)", "rgba(0,0,0,0.45)"); c.beginPath(); c.ellipse(FO_NX - 120, FO_GY + 4, 300, 22, 0, 0, TAU); c.fill();
    const NJ = nenek(c, p, FO_NX, FO_GY, FO_NH, p.fig, foPoseN(t), { t, weak: 1, seed: 3 });
    // THE WORKER: crouching beside her, reaching to her arm
    c.fillStyle = K(p, "rgba(50,30,16,0.35)", "rgba(0,0,0,0.45)"); c.beginPath(); c.ellipse(FO_PX + 60, FO_GY + 6, 220, 18, 0, 0, TAU); c.fill();
    pekerja(c, p, FO_PX, FO_GY, FO_PH, K(p, "#1a120c", "#03050a"), foPoseP(t, NJ), { t, tool: "none", seed: 5 });
    // butterfly fluttering across the light; beetle crossing a frond; dragonfly hovering
    { const ph = ((t - foA) * 0.09) % 1, bx = lerp(980, 380, ph), by = 980 - 80 * Math.sin(ph * 5) + 10 * Math.sin(t * 3), fl = Math.abs(Math.sin(t * 9)); c.fillStyle = K(p, "#e0b040", "#2a3550"); c.beginPath(); c.ellipse(bx - 6 * fl, by - 4, 9 * fl + 2, 6, -0.4, 0, TAU); c.ellipse(bx + 6 * fl, by - 4, 9 * fl + 2, 6, 0.4, 0, TAU); c.fill(); c.fillStyle = ink(p); c.fillRect(bx - 1, by - 8, 2, 10); }
    beetle(c, p, 300 + 40 * move(t, foA, foB, 0, 1), 1560, 0.1, 12, t);
    { const dx = 980 + 30 * Math.sin(t * 0.5), dy = 1280 + 12 * Math.sin(t * 1.1); c.strokeStyle = ink(p); c.lineWidth = 2.5; c.beginPath(); c.moveTo(dx - 18, dy); c.lineTo(dx + 18, dy); c.stroke(); c.strokeStyle = K(p, "rgba(255,255,250,0.7)", "rgba(150,170,210,0.4)"); c.lineWidth = 1; c.beginPath(); c.ellipse(dx - 3, dy - 3, 12, 3 + 2 * Math.abs(Math.sin(t * 30)), -0.2, 0, TAU); c.ellipse(dx + 4, dy - 3, 12, 3 + 2 * Math.abs(Math.sin(t * 30 + 1)), 0.2, 0, TAU); c.stroke(); }
    // gnats in the light shaft over her
    c.fillStyle = K(p, "#2a2018", "rgba(220,226,240,0.7)"); for (let k = 0; k < 18; k++) { const a = t * (0.6 + hash(k) * 0.6) + k; c.fillRect(640 + Math.cos(a * 1.3) * 70 + 20 * Math.sin(a * 2.7), 560 + Math.sin(a) * 50, 1.8, 1.8); }
    // foreground (1.6): blurred leaflets of a frond across the bottom corners + top edge
    fg(c, p, L, () => {
      for (let k = 0; k < 3; k++) { c.lineWidth = 10; c.beginPath(); c.moveTo(-60, 1880 - k * 34); c.quadraticCurveTo(80 + k * 20, 1820 - k * 40 + 5 * Math.sin(t * 0.6 + k) * br, 180 + k * 30, 1900 - k * 20); c.stroke(); }
      for (let k = 0; k < 3; k++) { c.lineWidth = 9; c.beginPath(); c.moveTo(1140, 1700 + k * 40); c.quadraticCurveTo(1020 - k * 15, 1660 + k * 40 + 5 * Math.sin(t * 0.5 + k) * br, 960 - k * 20, 1760 + k * 36); c.stroke(); }
      c.lineWidth = 8; c.beginPath(); c.moveTo(-80, 40); c.quadraticCurveTo(200, 70 + 6 * Math.sin(t * 0.7) * br, 420, 170 + 8 * Math.sin(t * 0.7) * br); c.stroke();
      for (let k = 1; k < 12; k++) { const f = k / 12, x = lerp(-80, 420, f), y = lerp(40, 170, f * f) + 8 * Math.sin(t * 0.7) * br * f; c.lineWidth = 4; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 14, y + 70); c.moveTo(x, y); c.lineTo(x + 40, y - 30); c.stroke(); }
    }, 8);
    fogBand(c, p, 1180, 70, 0.08 * mi, t, 7);
  },
  lights: (u, t) => {
    const br = breeze(t);
    const ls: Light[] = [
      { k: "spot", x: 620, y: 380, r: 1500, i: 0.4, col: NOON },
      // shafts of soft morning light through the canopy: the main one finds her
      { k: "cone", ox: 980, oy: -160, tx: 640, ty: 900, w: 300, r: 380, i: 0.5, col: DAWN, beam: 0.7 },
      { k: "cone", ox: 380, oy: -160, tx: 160, ty: 1150, w: 220, r: 260, i: 0.3, col: DAWN, beam: 0.5 },
      { k: "cone", ox: 1300, oy: -100, tx: 1040, ty: 1350, w: 200, r: 240, i: 0.22, col: DAWN, beam: 0.4 },
    ];
    // dappled sun flecks on the ground, drifting with the fronds in the breeze
    for (let k = 0; k < 7; k++) { const x = 120 + k * 150 + 18 * Math.sin(t * 0.7 + k * 1.9) * br, y = 1250 + 160 * hash(k * 3.1) + 8 * Math.cos(t * 0.6 + k); ls.push({ k: "spot", x, y, r: 60 + 40 * hash(k), i: 0.25 + 0.1 * Math.sin(t * 0.9 + k), col: NOON }); }
    return ls;
  },
  amb: () => 0.42,
  cam: (u, t) => ({ z: move(t, foA, foB, 1.05, 1.1), cx: move(t, foA, foB, 560, 575), cy: move(t, foA, foB, 1000, 1010), rot: 0 }),
};

export const SHOTS_B: Shot[] = [searchShot, nightsShot, soundShot, foundShot];
void RGB_DUMMY();
function RGB_DUMMY() { const r: RGB = [0, 0, 0]; return r; }
