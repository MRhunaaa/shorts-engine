// Horror4 "Ikut Budak", shots C: water, memory, route, doubt, dusk, end. Times only from timeline.json (SHOT_RANGE / CUE / walkPhase / breathPhase / heartPulse / cricketsOn).
// Two passes (dark navy / lit woodcut paper) x light map. Static scenery is painted ONCE per pass into module-level offscreen canvases
// (cached / tile caches) and blitted; only living details are drawn per frame. Deterministic: hash() seeds only.
import { C2, Pal } from "../horror1/paint";
import { Shot, Light, RGB, SHOT_RANGE, CUE, W, H, MOON, TORCH, DUSK, NOON, WARM, move, settle, SIZE, heartPulse, walkPhase, breathPhase, cricketsOn, breeze, flick } from "./types";
import { lit, fg, fogBand, hash, clamp, lerp, ss } from "./kit";
import { nenek, budak, pekerja, sawit, botol, SidePose, Joints } from "./cast";
import { sideJoints } from "../horror2/rig";

const TAU = Math.PI * 2;
type P2 = [number, number];
const pick = (p: Pal, l: string, d: string) => (lit(p) ? l : d);
const hs = (i: number, s = 0) => hash(i * 12.9898 + s * 78.233);
const TYPE = "'Courier New', Courier, monospace";

// ---------------------------------------------------------------- offscreen caches (per key + pass)
const PAD = 160;
const CV = new Map<string, HTMLCanvasElement>();
function canvasFor(p: Pal, key: string, w: number, h: number, paint: (g: C2) => void, ox = 0, oy = 0) {
  const k = key + ":" + p.mode; let cv = CV.get(k);
  if (!cv) {
    cv = document.createElement("canvas"); cv.width = Math.ceil(w); cv.height = Math.ceil(h);
    const g = cv.getContext("2d")!; g.translate(-ox, -oy); g.lineCap = "round"; g.lineJoin = "round"; paint(g); CV.set(k, cv);
  }
  return cv;
}
function cached(c: C2, p: Pal, key: string, paint: (g: C2) => void) { c.drawImage(canvasFor(p, key, W + 2 * PAD, H + 2 * PAD, paint, -PAD, -PAD), -PAD, -PAD); }
/** horizontally tiling strip of period P (world y -PAD..H+PAD); the painter's content is wrapped so the seam is invisible */
function tileCV(p: Pal, key: string, P: number, paint: (g: C2) => void) {
  return canvasFor(p, key, P, H + 2 * PAD, (g) => { for (const o of [-P, 0, P]) { g.save(); g.translate(o, 0); paint(g); g.restore(); } }, 0, -PAD);
}
function drawTile(c: C2, cv: HTMLCanvasElement, off: number) {
  const P = cv.width; let x = -(((off % P) + P) % P); while (x > -PAD) x -= P;
  for (; x < W + PAD; x += P) c.drawImage(cv, x, -PAD);
}
/** draw a group into a scratch canvas, then composite it with one alpha (no seams between overlapping limbs) */
let GH: HTMLCanvasElement | null = null;
function ghostly(c: C2, alpha: number, fn: (g: C2) => void) {
  if (alpha <= 0.004) return;
  if (!GH) { GH = document.createElement("canvas"); GH.width = W; GH.height = H; }
  const g = GH.getContext("2d")!; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; g.filter = "none"; g.clearRect(0, 0, W, H);
  g.setTransform(c.getTransform()); fn(g);
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = alpha; c.drawImage(GH, 0, 0); c.restore();
}

// ================================================================= shared painters (palm estate kit)
/** a palm frond: curved rachis + leaflets drooping on both sides. ang = direction (rad, 0 = +x), droop bends the tip down */
function frond(c: C2, x: number, y: number, len: number, ang: number, droop: number, seed: number, col: string, o: { lw?: number; dry?: number; lf?: number; n?: number } = {}) {
  const dx = Math.cos(ang), dy = Math.sin(ang);
  const x1 = x + dx * len * 0.55, y1 = y + dy * len * 0.55 - len * 0.12 * (1 - droop), x2 = x + dx * len, y2 = y + dy * len + droop * len * 0.55;
  const lw = o.lw ?? Math.max(1.2, len * 0.012), dry = o.dry ?? 0, LF = o.lf ?? 0.2, n = o.n ?? Math.max(8, Math.round(len / 13));
  c.strokeStyle = col; c.lineCap = "round"; c.lineWidth = lw;
  c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x1, y1, x2, y2); c.stroke();
  c.lineWidth = Math.max(0.7, lw * 0.55); c.beginPath();
  for (let i = 2; i < n; i++) {
    const q = i / n, a = 1 - q, px = a * a * x + 2 * a * q * x1 + q * q * x2, py = a * a * y + 2 * a * q * y1 + q * q * y2;
    const tx = 2 * a * (x1 - x) + 2 * q * (x2 - x1), ty = 2 * a * (y1 - y) + 2 * q * (y2 - y1), tl = Math.hypot(tx, ty) || 1, ux = tx / tl, uy = ty / tl;
    const L = len * LF * Math.pow(Math.sin(Math.PI * (0.12 + 0.85 * q)), 0.7) * (0.8 + 0.4 * hs(i, seed));
    for (const sd of [-1, 1]) {
      if (dry > 0 && hs(i * 2 + sd, seed + 7) < dry * 0.45) continue;
      const la = 0.95 * sd, cx = ux * Math.cos(la) - uy * Math.sin(la), cy = ux * Math.sin(la) + uy * Math.cos(la);
      c.moveTo(px, py); c.quadraticCurveTo(px + cx * L * 0.6, py + cy * L * 0.6, px + cx * L, py + cy * L + L * 0.35 * (1 + dry));
    }
  }
  c.stroke();
}
/** small fern clump (in frond boots / at the ground) */
function fern(c: C2, x: number, y: number, s: number, sway: number, seed: number, col: string) {
  for (let k = 0; k < 6; k++) {
    const a = -Math.PI / 2 + (k / 5 - 0.5) * 2.3 + sway * 0.12 * Math.sin(seed + k), L = s * (0.6 + 0.4 * hs(k, seed));
    frond(c, x, y, L, a, 0.5, seed * 7 + k, col, { lf: 0.24, lw: Math.max(0.8, s * 0.02) });
  }
}
/** oil-palm trunk close up: tapered column covered in old frond bases ("boots") with dark hollows, ferns, moss; smooth ringed foot */
function trunkCol(g: C2, p: Pal, x: number, y: number, h: number, w: number, seed: number, o: { mark?: string; ferns?: number; smooth?: number; tone?: number } = {}) {
  const tone = o.tone ?? 0;
  const bark = pick(p, tone ? "#9a8d72" : "#7b6b50", tone ? "#16203a" : "#0c1322"), deep = pick(p, "#251c12", "#03060b"), edge = pick(p, "#19130b", "#04070d");
  const sm = o.smooth ?? 0.1;
  g.fillStyle = bark; g.beginPath(); g.moveTo(x - w * 0.5, y); g.lineTo(x - w * 0.4, y - h); g.lineTo(x + w * 0.4, y - h); g.lineTo(x + w * 0.5, y); g.closePath(); g.fill();
  // root plate: short roots radiating at the foot
  g.strokeStyle = pick(p, "#4a3d2a", "#070b15"); g.lineCap = "round";
  for (let k = 0; k < 22; k++) { const a = Math.PI * (0.05 + 0.9 * hs(k, seed + 3)), L = w * (0.35 + 0.5 * hs(k, seed + 4)); g.lineWidth = Math.max(1.5, w * 0.03 * (1 - 0.5 * hs(k, seed))); g.beginPath(); g.moveTo(x + Math.cos(a) * w * 0.4, y - 4); g.quadraticCurveTo(x + Math.cos(a) * (w * 0.45 + L * 0.5), y + 2, x + Math.cos(a) * (w * 0.45 + L), y + 6 + 8 * hs(k, seed + 5)); g.stroke(); }
  if (lit(p)) { g.strokeStyle = "rgba(28,20,10,0.5)"; g.lineWidth = 1.4; for (let k = 0; k < 9; k++) { const yy = y - h * sm * (k / 9) - 4; g.beginPath(); g.moveTo(x - w * 0.47, yy); g.quadraticCurveTo(x, yy + w * 0.07, x + w * 0.47, yy); g.stroke(); } }
  // core between the boots is darker (depth), then layered boots: top rows first, outer ones first, each a curved stub with a cut face
  g.fillStyle = pick(p, "#3e3222", "#060a14"); g.beginPath(); g.moveTo(x - w * 0.42, y - h * sm); g.lineTo(x - w * 0.36, y - h); g.lineTo(x + w * 0.36, y - h); g.lineTo(x + w * 0.42, y - h * sm); g.closePath(); g.fill();
  const rowH = w * 0.16, rows: number[] = []; for (let yy = y - h * sm; yy > y - h - rowH; yy -= rowH) rows.push(yy);
  const face = pick(p, tone ? "#a8946c" : "#8c7652", "#070b16");
  for (let j = rows.length - 1; j >= 0; j--) {
    const yy = rows[j], ww = w * (0.5 - 0.08 * (y - yy) / h);
    const us = [-1, -0.5, 0, 0.5, 1].map((u) => u + (j % 2 ? 0.25 : 0)).filter((u) => Math.abs(u) <= 1.05).sort((a2, b2) => Math.abs(b2) - Math.abs(a2));
    for (const uu of us) {
      const r1 = hs(j * 7 + uu * 10, seed), bx = x + uu * ww * 0.9 + (r1 - 0.5) * ww * 0.08, bw = ww * 0.36 * (0.85 + 0.3 * r1), bh = rowH * (1.8 + 0.5 * hs(j * 5 + uu * 10, seed + 1)), ln = uu * 0.8;
      const tx = bx + ln * bw * 0.9, ty = yy - bh * 0.62, tt = -ln * bw * 0.15;
      g.fillStyle = bark; g.beginPath(); g.moveTo(bx - bw * 0.2, yy + bh * 0.3); g.quadraticCurveTo(bx - bw * 0.55, yy - bh * 0.05, tx - bw * 0.5, ty - tt); g.lineTo(tx + bw * 0.5, ty + tt); g.quadraticCurveTo(bx + bw * 0.55, yy - bh * 0.05, bx + bw * 0.2, yy + bh * 0.3); g.closePath(); g.fill();
      g.strokeStyle = edge; g.lineWidth = Math.max(0.8, w * 0.007); g.stroke();
      g.fillStyle = face; g.beginPath(); g.ellipse(tx, ty, bw * 0.5, bw * 0.12, Math.atan2(2 * tt, bw), 0, TAU); g.fill(); g.stroke();
      if (lit(p)) { // carved fibres + a pale rim on the lit side
        g.strokeStyle = "rgba(30,22,12,0.55)"; g.lineWidth = Math.max(0.6, w * 0.004);
        for (let f2 = 0; f2 < 4; f2++) { const fx = tx + (f2 / 3 - 0.5) * bw * 0.7; g.beginPath(); g.moveTo(fx, ty + bw * 0.1); g.quadraticCurveTo((fx + bx) / 2, yy, bx + (fx - tx) * 0.25, yy + bh * 0.25); g.stroke(); }
        g.strokeStyle = "rgba(255,248,226,0.5)"; g.lineWidth = Math.max(0.8, w * 0.006); g.beginPath(); g.moveTo(tx - bw * 0.48, ty + 2); g.quadraticCurveTo(bx - bw * 0.5, yy - bh * 0.05, bx - bw * 0.18, yy + bh * 0.25); g.stroke();
      }
      if (hs(j * 7 + uu * 10, seed + 9) < (o.ferns ?? 0.08) * 0.6) fern(g, tx, ty, w * (0.25 + 0.2 * r1), 0, seed + j * 3 + Math.round(uu * 4), pick(p, "#3b4224", "#060b14"));
      if (lit(p) && hs(j * 11 + uu * 10, seed + 2) < 0.25) { g.fillStyle = "rgba(70,80,40,0.35)"; for (let m = 0; m < 8; m++) { g.beginPath(); g.arc(bx + (hs(m, j) - 0.5) * bw, yy + (hs(m + 3, j) - 0.3) * bh * 0.4, 1 + 1.5 * hs(m, j + 5), 0, TAU); g.fill(); } }
    }
  }
  if (o.mark) { // small painted census ring + row number (white estate paint), ~40 px digits
    const my = y - h * 0.08 - 60, fs = Math.min(40, w * 0.25); g.fillStyle = pick(p, "#ece6d6", "#4e5a7a"); g.fillRect(x - w * 0.3, my, w * 0.6, fs * 0.25);
    g.font = `bold ${Math.round(fs)}px ${TYPE}`; g.textAlign = "center"; g.fillText(o.mark, x, my - fs * 0.3);
  }
}
function fallenFrond(g: C2, p: Pal, x: number, y: number, len: number, ang: number, seed: number) {
  g.save(); g.translate(x, y); g.scale(1, 0.32); frond(g, 0, 0, len, ang, 0.08, seed, pick(p, "#5b4a30", "#0a1020"), { dry: 0.6, lf: 0.17, lw: Math.max(1.5, len * 0.016) }); g.restore();
}
/** fruit bunch (tandan) lying on the ground + loose fruitlets */
function bunch(g: C2, p: Pal, x: number, y: number, s: number, seed: number) {
  g.fillStyle = pick(p, "#2a1a10", "#04070d"); g.beginPath(); g.ellipse(x, y - 14 * s, 26 * s, 18 * s, 0, 0, TAU); g.fill();
  for (let i = 0; i < 26; i++) { const a = hs(i, seed) * TAU, r = Math.sqrt(hs(i, seed + 1)) * 22 * s; g.fillStyle = pick(p, hs(i, seed + 2) > 0.5 ? "#6a3a1c" : "#3a2012", "#080d18"); g.beginPath(); g.ellipse(x + Math.cos(a) * r, y - 14 * s + Math.sin(a) * r * 0.7, 4.5 * s, 3.6 * s, a, 0, TAU); g.fill(); }
  g.strokeStyle = pick(p, "#1d140c", "#03060c"); g.lineWidth = 1.2 * s; for (let i = 0; i < 10; i++) { const a = hs(i, seed + 4) * TAU; g.beginPath(); g.moveTo(x + Math.cos(a) * 20 * s, y - 14 * s + Math.sin(a) * 14 * s); g.lineTo(x + Math.cos(a) * 30 * s, y - 14 * s + Math.sin(a) * 20 * s); g.stroke(); }
  for (let i = 0; i < 9; i++) { g.fillStyle = pick(p, "#5a3018", "#070c16"); g.beginPath(); g.ellipse(x + (hs(i, seed + 6) - 0.5) * 140 * s, y + (hs(i, seed + 7) - 0.3) * 16 * s, 4 * s, 3 * s, 0, 0, TAU); g.fill(); }
}
function litter(g: C2, p: Pal, x0: number, x1: number, y0: number, y1: number, n: number, s0: number, s1: number, seed: number) {
  for (let i = 0; i < n; i++) {
    const q = hs(i, seed + 1), x = x0 + hs(i, seed) * (x1 - x0), y = y0 + q * (y1 - y0), s = lerp(s0, s1, q), a = hs(i, seed + 2) * TAU;
    g.strokeStyle = pick(p, hs(i, seed + 3) > 0.5 ? "#6a5a3c" : "#3e3322", hs(i, seed + 3) > 0.6 ? "#121a2a" : "#0a101d"); g.lineWidth = Math.max(0.8, 1.6 * s);
    g.beginPath(); g.moveTo(x - Math.cos(a) * 7 * s, y - Math.sin(a) * 2.5 * s); g.quadraticCurveTo(x, y - 2 * s, x + Math.cos(a) * 7 * s, y + Math.sin(a) * 2.5 * s); g.stroke();
  }
}
function mushrooms(g: C2, p: Pal, x: number, y: number, s: number, seed: number) {
  for (let k = 0; k < 4; k++) { const mx = x + (k - 1.5) * 9 * s + hs(k, seed) * 4 * s, hh = (6 + 7 * hs(k, seed + 1)) * s;
    g.fillStyle = pick(p, "#e8e0cc", "#2c3854"); g.fillRect(mx - 1.2 * s, y - hh, 2.4 * s, hh); g.beginPath(); g.ellipse(mx, y - hh, 5.5 * s, 3 * s, 0, Math.PI, 0); g.fill();
    if (lit(p)) { g.strokeStyle = "rgba(30,20,10,0.6)"; g.lineWidth = 1; g.beginPath(); g.ellipse(mx, y - hh, 5.5 * s, 3 * s, 0, Math.PI, 0); g.stroke(); } }
}
function termite(g: C2, p: Pal, x: number, y: number, s: number) {
  g.fillStyle = pick(p, "#9a7a52", "#121a2b"); g.beginPath(); g.moveTo(x - 40 * s, y); g.quadraticCurveTo(x - 30 * s, y - 50 * s, x - 6 * s, y - 92 * s); g.quadraticCurveTo(x + 4 * s, y - 100 * s, x + 12 * s, y - 70 * s); g.quadraticCurveTo(x + 30 * s, y - 40 * s, x + 44 * s, y); g.closePath(); g.fill();
  if (lit(p)) { g.strokeStyle = "rgba(40,26,12,0.6)"; g.lineWidth = 1.3; for (let k = 0; k < 9; k++) { const yy = y - k * 10 * s; g.beginPath(); g.moveTo(x - 30 * s + k * 3 * s, yy); g.lineTo(x - 18 * s + k * 3 * s, yy - 8 * s); g.stroke(); } g.stroke(); }
}
function spiderWeb(c: C2, p: Pal, x: number, y: number, r: number, t: number, glint: number) {
  if (!lit(p) && glint < 0.5) return;
  c.strokeStyle = pick(p, `rgba(250,246,232,${0.55 * glint})`, `rgba(150,170,205,${0.25 * glint})`); c.lineWidth = 0.9;
  const sway = 0.02 * Math.sin(t * 0.9);
  c.beginPath(); for (let k = 0; k < 9; k++) { const a = (k / 9) * TAU + sway; c.moveTo(x, y); c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); }
  for (let ring = 1; ring < 6; ring++) { const rr = (ring / 6) * r; for (let k = 0; k <= 9; k++) { const a = (k / 9) * TAU + sway, px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr + 2 * Math.sin(k); k ? c.lineTo(px, py) : c.moveTo(px, py); } }
  c.stroke();
  c.fillStyle = pick(p, "rgba(255,252,240,0.9)", "rgba(170,190,220,0.4)"); for (let k = 0; k < 6; k++) { const a = hs(k, 3) * TAU, rr = hs(k, 4) * r; c.beginPath(); c.arc(x + Math.cos(a) * rr, y + Math.sin(a) * rr, 1.4, 0, TAU); c.fill(); } // dew
  c.fillStyle = pick(p, "#1a120a", "#04060c"); c.beginPath(); c.arc(x + 2, y + 1 + Math.sin(t * 0.5) * 1.5, 3, 0, TAU); c.fill();
}
// ---------------------------------------------------------------- small living things (live, cheap)
function firefly(c: C2, p: Pal, x: number, y: number, t: number, seed: number, a = 1) {
  const pulse = Math.pow(0.5 + 0.5 * Math.sin(t * (1.2 + 0.7 * hs(seed, 1)) + seed * 5), 3) * a;
  if (pulse < 0.02) return;
  if (lit(p)) { c.fillStyle = `rgba(255,250,210,${0.6 * pulse})`; c.beginPath(); c.arc(x, y, 2.2, 0, TAU); c.fill(); return; }
  const g = c.createRadialGradient(x, y, 0, x, y, 13); g.addColorStop(0, `rgba(215,255,160,${0.9 * pulse})`); g.addColorStop(1, "rgba(215,255,160,0)"); c.fillStyle = g; c.fillRect(x - 13, y - 13, 26, 26);
}
function moth(c: C2, p: Pal, x: number, y: number, s: number, t: number, seed: number) {
  const f = 0.35 + 0.65 * Math.abs(Math.sin(t * 13 + seed * 3)); c.fillStyle = pick(p, "#4a4032", "#141c2e");
  for (const sd of [-1, 1]) { c.beginPath(); c.moveTo(x, y); c.lineTo(x + sd * 9 * s * f, y - 6 * s); c.lineTo(x + sd * 7 * s * f, y + 4 * s); c.closePath(); c.fill(); }
  c.fillRect(x - 0.8 * s, y - 4 * s, 1.6 * s, 8 * s);
}
function bat(c: C2, p: Pal, x: number, y: number, s: number, t: number, seed: number) {
  const f = Math.sin(t * 10 + seed), col = pick(p, "#1a140e", "#03050a"); c.fillStyle = col;
  c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x - 9 * s, y - 8 * s * f, x - 18 * s, y - 2 * s - 6 * s * f); c.lineTo(x - 12 * s, y + 2 * s); c.lineTo(x - 6 * s, y + 1 * s);
  c.lineTo(x, y + 4 * s); c.lineTo(x + 6 * s, y + 1 * s); c.lineTo(x + 12 * s, y + 2 * s); c.lineTo(x + 18 * s, y - 2 * s - 6 * s * f); c.quadraticCurveTo(x + 9 * s, y - 8 * s * f, x, y); c.fill();
}
function perched(c: C2, p: Pal, x: number, y: number, s: number, t: number, seed: number, dir = 1) {
  const tilt = 0.25 * Math.sin(t * 0.9 + seed) + 0.2 * Math.pow(Math.max(0, Math.sin(t * 0.55 + seed * 2)), 8), col = pick(p, "#2a2218", "#04070d");
  c.save(); c.translate(x, y); c.scale(dir * s, s); c.fillStyle = col;
  c.beginPath(); c.ellipse(0, -7, 8, 5.5, -0.35, 0, TAU); c.fill();
  c.beginPath(); c.moveTo(-6, -5); c.lineTo(-15, -1 + 2 * Math.sin(t * 1.3 + seed)); c.lineTo(-13, -5); c.fill();
  c.save(); c.translate(6, -12); c.rotate(tilt); c.beginPath(); c.arc(0, 0, 4.3, 0, TAU); c.fill(); c.beginPath(); c.moveTo(3, -1); c.lineTo(8, 0.5); c.lineTo(3, 1.5); c.fill(); c.restore();
  c.strokeStyle = col; c.lineWidth = 1; c.beginPath(); c.moveTo(0, -2); c.lineTo(-1, 1); c.moveTo(2, -2); c.lineTo(3, 1); c.stroke();
  c.restore();
}
function owl(c: C2, p: Pal, x: number, y: number, s: number, t: number, look: number) {
  const col = pick(p, "#1c150d", "#03050a"); c.fillStyle = col;
  c.beginPath(); c.ellipse(x, y, 13 * s, 19 * s, 0, 0, TAU); c.fill();
  const hx = x + look * 3 * s; c.beginPath(); c.ellipse(hx, y - 22 * s, 11 * s, 10 * s, 0, 0, TAU); c.fill();
  for (const sd of [-1, 1]) { c.beginPath(); c.moveTo(hx + sd * 8 * s, y - 28 * s); c.lineTo(hx + sd * (9 + 2 * look * sd) * s, y - 37 * s); c.lineTo(hx + sd * 3 * s, y - 30 * s); c.fill(); }
  if (lit(p)) { c.strokeStyle = "rgba(240,230,205,0.35)"; c.lineWidth = 1; for (let k = 0; k < 5; k++) { c.beginPath(); c.moveTo(x - 6 * s, y - 8 * s + k * 5 * s); c.lineTo(x, y - 5 * s + k * 5 * s); c.lineTo(x + 6 * s, y - 8 * s + k * 5 * s); c.stroke(); } }
  c.beginPath(); c.moveTo(x - 4 * s, y + 18 * s); c.lineTo(x - 2 * s, y + 26 * s); c.lineTo(x + 4 * s, y + 18 * s); c.fill();
}
function frog(c: C2, p: Pal, x: number, y: number, s: number, t: number, seed: number, call: number) {
  const th = call * (0.5 + 0.5 * Math.sin(t * 5 + seed));
  c.fillStyle = pick(p, "#4f4c2c", "#0a111f"); c.beginPath(); c.ellipse(x, y, 16 * s, 10 * s, -0.2, 0, TAU); c.fill();
  c.beginPath(); c.ellipse(x + 12 * s, y - 5 * s, 8 * s, 6 * s, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(x - 12 * s, y + 6 * s, 9 * s, 4 * s, 0.3, 0, TAU); c.fill();
  c.fillStyle = pick(p, "#d9cfa8", "#28344e"); c.beginPath(); c.ellipse(x + 13 * s, y + 1 * s, (3 + 3 * th) * s, (2 + 2.5 * th) * s, 0, 0, TAU); c.fill();
  c.fillStyle = pick(p, "#d8c890", "#3c4a68"); c.beginPath(); c.arc(x + 15 * s, y - 9 * s, 2.2 * s, 0, TAU); c.fill();
}
function butterfly(c: C2, p: Pal, x: number, y: number, s: number, t: number, seed: number) {
  const f = 0.25 + 0.75 * Math.abs(Math.sin(t * 7 + seed)); c.fillStyle = pick(p, "#3a3022", "#121a2c");
  for (const sd of [-1, 1]) { c.beginPath(); c.ellipse(x + sd * 6 * s * f, y - 3 * s, 7 * s * f, 6 * s, sd * 0.4, 0, TAU); c.fill(); c.beginPath(); c.ellipse(x + sd * 4 * s * f, y + 4 * s, 4.5 * s * f, 4 * s, -sd * 0.3, 0, TAU); c.fill(); }
  if (lit(p)) { c.fillStyle = "rgba(245,236,210,0.8)"; for (const sd of [-1, 1]) { c.beginPath(); c.arc(x + sd * 7 * s * f, y - 4 * s, 1.6 * s * f, 0, TAU); c.fill(); } }
}

// ================================================================= WATER (41.6-45.2): close-medium, the pekerja holds the bottle, she drinks
const [WA, WB] = SHOT_RANGE("water");
const AIR = CUE("air"), BERI = CUE("beritahu");
const HMW = SIZE.medium, HNW = SIZE.nenek * HMW, GYW = 1470, NWX = 712, PKX = 150, VPW: P2 = [520, 745];
const STACK_TOP = GYW - 0.2 * HMW;
const prW = (X: number, Z: number, Y = 0): P2 => [VPW[0] + (X * 700) / Z, VPW[1] + ((1.6 - Y) * 700) / Z];
function waterFar(g: C2, p: Pal) {
  // hazy under-canopy air, brighter at the vanishing gap
  const gr = g.createLinearGradient(0, -PAD, 0, VPW[1] + 40); gr.addColorStop(0, pick(p, "#a99f84", "#121a2c")); gr.addColorStop(0.7, pick(p, "#d9d0b4", "#26314a")); gr.addColorStop(1, pick(p, "#e8dfc4", "#34405a"));
  g.fillStyle = gr; g.fillRect(-PAD, -PAD, W + 2 * PAD, VPW[1] + 40 + PAD);
  const rg = g.createRadialGradient(VPW[0], VPW[1] - 40, 10, VPW[0], VPW[1] - 40, 420); rg.addColorStop(0, pick(p, "rgba(255,250,232,0.95)", "rgba(110,125,150,0.5)")); rg.addColorStop(1, "rgba(255,250,232,0)"); g.fillStyle = rg; g.fillRect(VPW[0] - 420, VPW[1] - 460, 840, 840);
  // ground plane: path converging to the gap + inter-row frond stacks
  const gg = g.createLinearGradient(0, VPW[1], 0, H + PAD); gg.addColorStop(0, pick(p, "#cfc19c", "#2a3550")); gg.addColorStop(1, pick(p, "#9c8a64", "#0e1525")); g.fillStyle = gg; g.fillRect(-PAD, VPW[1], W + 2 * PAD, H);
  g.fillStyle = pick(p, "#d8c9a2", "#303c58"); g.beginPath(); const a = prW(-1.2, 1.2), b = prW(1.2, 1.2); g.moveTo(VPW[0] - 2, VPW[1]); g.lineTo(VPW[0] + 2, VPW[1]); g.lineTo(b[0], b[1]); g.lineTo(a[0], a[1]); g.closePath(); g.fill();
  for (const X of [-5, 5, -11, 11]) { g.fillStyle = pick(p, "rgba(70,58,36,0.6)", "rgba(6,10,20,0.6)"); g.beginPath(); const p1 = prW(X - 0.9, 1.5), p2 = prW(X + 0.9, 1.5), p3 = prW(X + 0.9, 60, 0.4), p4 = prW(X - 0.9, 60, 0.4); g.moveTo(p1[0], p1[1]); g.lineTo(p2[0], p2[1]); g.lineTo(p3[0], p3[1]); g.lineTo(p4[0], p4[1]); g.closePath(); g.fill(); }
  // tyre ruts on the path
  g.strokeStyle = pick(p, "rgba(80,64,40,0.5)", "rgba(8,12,22,0.6)"); g.lineWidth = 3; for (const X of [-0.6, 0.6]) { const q0 = prW(X, 1.3), q1 = prW(X, 70); g.beginPath(); g.moveTo(q0[0], q0[1]); g.lineTo(q1[0], q1[1]); g.stroke(); }
  // palms in rows, far to near (crowns make the canopy), fading into the morning haze
  const palms: [number, number, number][] = [];
  for (let k = 0; k < 11; k++) for (const X of [-3.2, 3.2, -9, 9]) { const Z = 5 + k * 4.2 + (Math.abs(X) > 5 ? 2.1 : 0); palms.push([X, Z, k * 4 + (X > 0 ? 1 : 0) + (Math.abs(X) > 5 ? 2 : 0)]); }
  palms.sort((u, v) => v[1] - u[1]);
  for (const [X, Z, sd] of palms) {
    const [x, y] = prW(X, Z), hh = (6.2 * 700) / Z, f = clamp((Z - 5) / 45);
    if (x < -400 || x > W + 400) continue;
    const col = lit(p) ? `rgb(${Math.round(lerp(62, 196, f))},${Math.round(lerp(54, 188, f))},${Math.round(lerp(40, 166, f))})` : `rgb(${Math.round(lerp(6, 40, f))},${Math.round(lerp(10, 52, f))},${Math.round(lerp(20, 78, f))})`;
    sawit(g, p, x, y, hh, col, { t: 0, seed: 40 + sd, sway: 0.5, fruit: Z < 20 });
  }
  // wheelbarrow + fruit pile at the collection point, mid distance on the path
  { const [x, y] = prW(1.3, 13), s = 700 / 13 / 120; g.fillStyle = pick(p, "#4a4030", "#0c1222"); g.beginPath(); g.moveTo(x - 50 * s, y - 40 * s); g.lineTo(x + 30 * s, y - 40 * s); g.lineTo(x + 18 * s, y - 14 * s); g.lineTo(x - 40 * s, y - 14 * s); g.closePath(); g.fill();
    g.strokeStyle = g.fillStyle; g.lineWidth = 4 * s; g.beginPath(); g.arc(x + 20 * s, y - 8 * s, 8 * s, 0, TAU); g.moveTo(x - 50 * s, y - 40 * s); g.lineTo(x - 80 * s, y - 52 * s); g.moveTo(x - 36 * s, y - 14 * s); g.lineTo(x - 38 * s, y); g.stroke();
    for (let i = 0; i < 4; i++) bunch(g, p, x - 30 * s + i * 22 * s, y - 36 * s - (i % 2) * 6 * s, s * 0.8, 70 + i); }
  for (let i = 0; i < 5; i++) { const [x, y] = prW(-1.8 + i * 0.12, 20 + i * 3); bunch(g, p, x, y, 0.35, 80 + i); }
}
function waterNear(g: C2, p: Pal) {
  // a second trunk at the left edge behind the pekerja
  trunkCol(g, p, 30, 1300, 1700, 230, 11, { ferns: 0.2 });
  // ground at the people: litter, fallen fronds, fruitlets, a puddle, mushrooms on a rotting frond base, termite mound
  const gg = g.createLinearGradient(0, 1150, 0, H + PAD); gg.addColorStop(0, pick(p, "rgba(150,132,96,0)", "rgba(12,18,30,0)")); gg.addColorStop(0.3, pick(p, "#a48e66", "#111a2a")); gg.addColorStop(1, pick(p, "#7e6a4a", "#0a0f1b"));
  g.fillStyle = gg; g.fillRect(-PAD, 1150, W + 2 * PAD, H + PAD - 1150);
  fallenFrond(g, p, 380, 1420, 520, -0.15, 5); fallenFrond(g, p, -60, 1520, 640, 0.05, 6); fallenFrond(g, p, 560, 1560, 560, -0.05, 7);
  litter(g, p, -100, W + 100, 1300, 1700, 520, 0.8, 2.0, 1);
  bunch(g, p, 470, 1395, 1.0, 9);
  termite(g, p, 930, 1240, 0.55);
  mushrooms(g, p, 860, 1450, 1.6, 3); mushrooms(g, p, 300, 1470, 1.3, 4);
  // puddle in a rut by her feet (sky glints)
  g.fillStyle = pick(p, "#d6cfba", "#2b3954"); g.beginPath(); g.ellipse(560, 1505, 90, 16, 0, 0, TAU); g.fill();
  if (lit(p)) { g.strokeStyle = "rgba(40,30,18,0.6)"; g.lineWidth = 2; g.stroke(); }
  // the pruned-frond stack the pekerja sits on
  for (let k = 0; k < 9; k++) { const yy = GYW - k * ((GYW - STACK_TOP) / 9) - 6; g.save(); g.translate(-40 + hs(k, 21) * 30, yy); g.scale(1, 0.45); frond(g, 0, 0, 420 + 60 * hs(k, 22), -0.05 + 0.1 * hs(k, 23), 0.05, 30 + k, pick(p, k % 2 ? "#5d4b2f" : "#4a3b24", "#0b1120"), { dry: 0.4, lf: 0.15, lw: 7 }); g.restore(); }
  // her trunk: the big boot-covered palm she slumps against, root mound under her
  g.fillStyle = pick(p, "#5e4e36", "#0a1020"); g.beginPath(); g.ellipse(790, GYW - 30, 300, 210, 0, Math.PI, 0); g.fill();
  if (lit(p)) { g.strokeStyle = "rgba(28,20,10,0.55)"; g.lineWidth = 2; for (let k = 0; k < 26; k++) { const a = Math.PI + (k / 25) * Math.PI; g.beginPath(); g.moveTo(790 + Math.cos(a) * 80, GYW - 30 + Math.sin(a) * 50); g.lineTo(790 + Math.cos(a) * 300, GYW - 30 + Math.sin(a) * 200); g.stroke(); } }
  trunkCol(g, p, 1020, GYW - 40, 2000, 520, 13, { ferns: 0.25, smooth: 0.06 });
  // the egrek laid down on the ground in front of them (long pole + sickle blade)
  g.strokeStyle = pick(p, "#8a8a86", "#1a2438"); g.lineWidth = 9; g.beginPath(); g.moveTo(-200, 1532); g.lineTo(980, 1498); g.stroke();
  if (lit(p)) { g.strokeStyle = "rgba(20,16,10,0.7)"; g.lineWidth = 2; g.beginPath(); g.moveTo(-200, 1537); g.lineTo(980, 1503); g.stroke(); }
  g.fillStyle = pick(p, "#3a3a38", "#05080f"); g.beginPath(); g.moveTo(975, 1492); g.quadraticCurveTo(1050, 1470, 1065, 1520); g.quadraticCurveTo(1040, 1494, 985, 1506); g.closePath(); g.fill();
  g.fillStyle = pick(p, "#2a2622", "#04060c"); g.fillRect(960, 1490, 22, 16);
}
type WState = { pose: SidePose; pk: SidePose; cap: P2; ang: number; level: number; drink: number; up: number; hand: number; mouth: P2 };
function waterState(t: number): WState {
  const drink = settle(t, AIR - 0.1, AIR + 0.6, 0, 1, 0.04) * (1 - move(t, AIR + 1.2, AIR + 1.85, 0, 1));
  const up = settle(t, BERI, BERI + 1.0, 0, 1, 0.05);
  const base: SidePose = { dir: -1, sit: 0.17 * HNW, lean: 0.03 + 0.1 * drink - 0.05 * up, head: lerp(0.34 - 0.44 * drink, -0.18, up), breath: breathPhase(t), idle: { t, seed: 3, amount: 0.3 } };
  const J0 = sideJoints(NWX, GYW, HNW, base), mouth = mouthOf(J0);
  const near = settle(t, WA - 0.4, AIR + 0.25, 0, 1, 0.02), lower = move(t, AIR + 1.2, AIR + 1.95, 0, 1);
  const cap: P2 = [mouth[0] - 6 - 70 * (1 - near) - 120 * lower, mouth[1] + 4 + 60 * (1 - near) + 210 * lower];
  const phi = lerp(Math.PI - 0.6, Math.PI + 0.42, drink) - 0.5 * lower, v: P2 = [Math.cos(phi), Math.sin(phi)], bh = 0.11 * HMW;
  const hand = settle(t, WA - 0.2, AIR + 0.35, 0, 1, 0.03) * (1 - move(t, AIR + 1.1, AIR + 1.75, 0, 1));
  const trem = 3.2 * hand * (Math.sin(t * 8.7) + 0.6 * Math.sin(t * 13.3 + 1.1)), tremY = 2.6 * hand * Math.sin(t * 10.9 + 0.4);
  const lap: P2 = [J0.LF.k[0] + 30, J0.LF.k[1] + 20];
  const hp: P2 = [lerp(lap[0], cap[0] + v[0] * bh * 0.45, hand) + trem, lerp(lap[1], cap[1] + v[1] * bh * 0.45 + 6, hand) + tremY];
  const pose: SidePose = { ...base, reachB: hp, gripB: "open" };
  const grip: P2 = [cap[0] + v[0] * bh * 0.78, cap[1] + v[1] * bh * 0.78 + 4];
  const pk: SidePose = { dir: 1, sit: 0.2 * HMW, lean: 0.3 + 0.05 * drink - 0.06 * up, head: 0.16 + 0.06 * drink - 0.16 * up, reachF: grip, gripF: "fist", idle: { t, seed: 5, amount: 0.35 } };
  return { pose, pk, cap, ang: Math.atan2(-v[0], v[1]), level: 0.86 - 0.3 * move(t, AIR + 0.3, AIR + 1.15, 0, 1), drink, up, hand, mouth };
}
function mouthOf(J: Joints): P2 { const s = 0.118 * J.u, th = J.local.headPitch, mx = 0.5 * s * Math.cos(th) - 0.24 * s * Math.sin(th), my = 0.5 * s * Math.sin(th) + 0.24 * s * Math.cos(th); return [J.head[0] + J.d * mx, J.head[1] + my]; }
function drawWater(c: C2, p: Pal, t: number, L: (d: number) => void) {
  const bz = breeze(t);
  L(0.6); cached(c, p, "w_far", (g) => waterFar(g, p));
  // living background: two butterflies in the bright gap, a bulbul on a frond stack, a squirrel on a far trunk, birds crossing
  butterfly(c, p, 600 + 60 * Math.sin(t * 0.7), 820 + 30 * Math.sin(t * 1.1), 1.2, t, 1); butterfly(c, p, 420 + 40 * Math.sin(t * 0.5 + 2), 900 + 25 * Math.sin(t * 0.9 + 1), 1.0, t, 4);
  perched(c, p, 650, 905, 1.3, t, 2, -1);
  { const sq = 740 + 6 * Math.sin(t * 0.4), sy = 610 + 16 * Math.sin(t * 0.3); c.fillStyle = pick(p, "#3a3024", "#0a1020"); c.beginPath(); c.ellipse(sq, sy, 7, 13, 0.2, 0, TAU); c.fill(); c.beginPath(); c.moveTo(sq - 4, sy + 8); c.quadraticCurveTo(sq - 22, sy + 4 + 8 * Math.sin(t * 2.2), sq - 14, sy - 16); c.lineWidth = 5; c.strokeStyle = c.fillStyle; c.stroke(); }
  for (let k = 0; k < 3; k++) { const bx = ((t - WA) * 40 + k * 90 + 200) % 1300 - 100, by = 360 + k * 18 + 6 * Math.sin(t * 1.4 + k), fl = 5 * Math.sin(t * 8 + k * 2); c.strokeStyle = pick(p, "#3a3226", "#0a0f1a"); c.lineWidth = 2; c.beginPath(); c.moveTo(bx - 8, by - fl); c.lineTo(bx, by); c.lineTo(bx + 8, by - fl); c.stroke(); }
  fogBand(c, p, 830, 110, lit(p) ? 0.28 : 0.24, t, 3);
  // a falling dry leaflet spiralling down through a sun shaft
  { const q = ((t - WA) * 0.18) % 1, lx = 380 + 50 * Math.sin(q * 9), ly = 200 + q * 900; c.save(); c.translate(lx, ly); c.rotate(Math.sin(q * 12) * 0.9); c.fillStyle = pick(p, "#6a5636", "#0c1222"); c.beginPath(); c.ellipse(0, 0, 14, 3, 0, 0, TAU); c.fill(); c.restore(); }
  L(1); cached(c, p, "w_near", (g) => waterNear(g, p));
  // ferns in the boots and on the stack sway; ants climb her trunk; a beetle on the roots; spider web between boots
  fern(c, 845, 960, 70, bz, 5, pick(p, "#3b4224", "#060b14")); fern(c, 1060, 770, 90, bz, 6, pick(p, "#3b4224", "#060b14")); fern(c, 60, 1080, 80, bz, 8, pick(p, "#3b4224", "#060b14"));
  c.fillStyle = pick(p, "#1a120a", "#04060c");
  for (let k = 0; k < 16; k++) { const q = ((t * 0.05 + k / 16) % 1), ax = 800 + 22 * Math.sin(q * 14 + 1), ay = 1450 - q * 900; c.beginPath(); c.arc(ax, ay, 2.6, 0, TAU); c.arc(ax + 1, ay - 4, 2, 0, TAU); c.fill(); }
  { const bq = move(t, WA, WB, 0, 1), bx = 900 + 60 * bq, by = 1400 - 18 * bq; c.beginPath(); c.ellipse(bx, by, 9, 6, -0.3, 0, TAU); c.fill(); c.strokeStyle = c.fillStyle as string; c.lineWidth = 1; for (let k = -1; k <= 1; k++) { c.beginPath(); c.moveTo(bx + k * 4, by + 4); c.lineTo(bx + k * 6, by + 9 + Math.sin(t * 9 + k) * 1.5); c.stroke(); } }
  spiderWeb(c, p, 905, 1100, 55, t, 1);
  // the people: pekerja on the frond stack holding the bottle to her lips; she drinks with a trembling hand
  const S = waterState(t);
  pekerja(c, p, PKX, GYW, HMW, p.fig, S.pk, { t, tool: "none", seed: 5 });
  nenek(c, p, NWX, GYW, HNW, p.fig, S.pose, { t, weak: 1, seed: 3 });
  botol(c, p, S.cap[0], S.cap[1], 0.11 * HMW, S.ang, S.level);
  // drops: a thin trickle from the chin while drinking, then single drops that fall into the puddle (rings)
  const dr = S.drink;
  for (let k = 0; k < 4; k++) { const q = ((t - WA) * 1.3 + k / 4) % 1, a = dr * (1 - q); if (a < 0.03) continue; c.fillStyle = pick(p, `rgba(240,246,250,${0.9 * a})`, `rgba(140,165,205,${0.7 * a})`); c.beginPath(); c.ellipse(S.mouth[0] + 8, S.mouth[1] + 30 + q * q * 480, 2.4, 4, 0, 0, TAU); c.fill(); }
  c.strokeStyle = pick(p, "rgba(255,252,240,0.7)", "rgba(140,160,200,0.4)"); c.lineWidth = 1.5;
  for (let k = 0; k < 3; k++) { const q = ((t - WA) * 0.7 + k / 3) % 1; c.globalAlpha = (1 - q) * (0.3 + dr); c.beginPath(); c.ellipse(560 + (k - 1) * 34, 1505, 8 + 40 * q, 2 + 7 * q, 0, 0, TAU); c.stroke(); }
  c.globalAlpha = 1;
  // midges dancing in the sun shaft
  c.fillStyle = pick(p, "rgba(40,30,20,0.8)", "rgba(120,140,180,0.4)"); for (let k = 0; k < 14; k++) { const mx = 470 + 50 * Math.sin(t * (0.8 + hs(k, 2)) + k * 2.1), my = 560 + 60 * Math.sin(t * (0.6 + hs(k, 3)) + k); c.fillRect(mx, my, 2, 2); }
  // foreground: blurred frond tips hanging in from the top-left, grass blades bottom-right
  fg(c, p, L, () => { for (let k = 0; k < 2; k++) frond(c, -80 + k * 120, -220, 640, 0.9 + k * 0.25 + 0.05 * Math.sin(t * 0.8 + k) * bz, 0.7, 90 + k, pick(p, "#1d170e", "#03050a"), { lw: 6, lf: 0.18 }); }, 7);
  fg(c, p, L, () => { c.lineWidth = 8; for (let k = 0; k < 6; k++) { const x = W - 40 + k * 16; c.beginPath(); c.moveTo(x, H + 40); c.quadraticCurveTo(x - 20, H - 160, x - 50 - 30 * Math.sin(t * 0.9 + k) * 0.3, H - 300 - k * 20); c.stroke(); } }, 6);
}

// ================================================================= MEMORY (45.2-50.95): her account, red-tinted; she walks into depth, the child far ahead never turns
const [MA, MB] = SHOT_RANGE("memory");
const TH = CUE("tanpaHenti"), LETIH = CUE("letih"), TIDUR = CUE("tertidur");
/** perspective along the harvesting path: the path runs away to the upper right. KN = px per metre at Nathiah (distance D_N). */
const KN = 380, D_N = 3.5, MF = KN * D_N, YH = 640, XVP = 900, NFX = 360;
const HNM = SIZE.nenek * 0.33 * H, HCH = SIZE.budak * 0.33 * H, GYM = YH + 1.6 * KN;
const prM = (d: number, v: number): [number, number, number] => { const k = MF / d; return [XVP + k * ((NFX - XVP) / KN + v), YH + 1.6 * k, k]; };
const MCUT = TIDUR - 0.25; // soft internal cut: she has stopped; next setup she sinks against a trunk
const WALK_P = 1.4;
const strideM = (t: number) => 0.72 * (1 - 0.45 * ss(LETIH - 0.2, LETIH + 1.0, t)) * (1 - ss(TIDUR - 0.95, TIDUR - 0.28, t));
const SC_DT = 1 / 120, SC0 = MA - 0.6, SC: number[] = [];
{ let s = 0; const n = Math.ceil((MB - SC0 + 0.6) / SC_DT); for (let k = 0; k <= n; k++) { SC.push(s); s += ((0.69 * HNM * strideM(SC0 + k * SC_DT)) / WALK_P / KN) * SC_DT; } }
/** metres walked (synced with the walk phase: stride x cadence) */
const scrollM = (t0: number) => { const t = Math.min(t0, MCUT), q = (t - SC0) / SC_DT, i = Math.max(0, Math.min(SC.length - 2, Math.floor(q))); return lerp(SC[i], SC[i + 1], clamp(q - i)); };
const U_B = scrollM(TH) + 7.6; // beyond this the near-left row is the same marked trunk "17" again and again (revealed when the mist thins at the cue)
type MTree = { u: number; v: number; seed: number; loop: boolean };
const MTREES: MTree[] = [];
for (const [v, off] of [[-2.6, 0], [2.6, 1.5], [-6.6, 1.5], [6.6, 0], [-10.6, 0.7]] as [number, number][]) for (let k = 0; k < 18; k++) { const u = -3 + off + k * 3.0; MTREES.push({ u, v, seed: 200 + k * 5 + Math.round(v * 3), loop: v === -2.6 && u > U_B }); }
const STEPS: number[] = []; for (let k = 0; MA + (k * WALK_P) / 2 < MCUT; k++) STEPS.push(MA + (k * WALK_P) / 2);
const SAW_PX = 133;
function memSky(g: C2, p: Pal, night: boolean) {
  const gr = g.createLinearGradient(0, -PAD, 0, YH + 60);
  if (night) { gr.addColorStop(0, pick(p, "#8c8a80", "#060a16")); gr.addColorStop(1, pick(p, "#c4bead", "#1e2846")); }
  else { gr.addColorStop(0, pick(p, "#a59a86", "#141a30")); gr.addColorStop(0.7, pick(p, "#d8c6a6", "#3a3c58")); gr.addColorStop(1, pick(p, "#e6d2ae", "#4c4862")); }
  g.fillStyle = gr; g.fillRect(-PAD, -PAD, W + 2 * PAD, YH + 60 + PAD);
  const mx = 780, my = night ? 250 : 320, mg = g.createRadialGradient(mx, my, 10, mx, my, 380);
  mg.addColorStop(0, pick(p, "rgba(255,252,236,0.9)", "rgba(180,195,230,0.45)")); mg.addColorStop(1, "rgba(255,250,230,0)"); g.fillStyle = mg; g.fillRect(mx - 380, my - 380, 760, 760);
  g.fillStyle = pick(p, "#fbf8ee", night ? "#c8d4f0" : "#8c94b0"); g.beginPath(); g.arc(mx, my, 26, 0, TAU); g.fill();
  g.fillStyle = pick(p, "rgba(150,140,120,0.35)", "rgba(40,50,80,0.5)"); g.beginPath(); g.arc(mx - 7, my - 5, 5, 0, TAU); g.arc(mx + 8, my + 7, 3.5, 0, TAU); g.fill();
  if (night) for (let i = 0; i < 90; i++) { g.fillStyle = pick(p, "rgba(255,252,240,0.7)", "rgba(200,212,240,0.8)"); g.fillRect(hs(i, 3) * (W + 300) - 150, hs(i, 4) * 600 - 150, 1.6, 1.6); }
  g.strokeStyle = pick(p, "rgba(120,110,92,0.35)", "rgba(30,40,64,0.6)"); for (let k = 0; k < 9; k++) { const yy = 40 + k * 60 + hs(k, 7) * 30, x0 = hs(k, 8) * W - 200; g.lineWidth = 4 + 6 * hs(k, 9); g.beginPath(); g.moveTo(x0, yy); g.quadraticCurveTo(x0 + 200, yy - 8, x0 + 260 + hs(k, 2) * 300, yy + 4); g.stroke(); }
}
/** the ground plane + path in perspective (screen-static: the path does not move on screen, only what lies on it) */
function memPlane(g: C2, p: Pal) {
  const gg = g.createLinearGradient(0, YH, 0, H + PAD); gg.addColorStop(0, pick(p, "#b8aa8a", "#2a3150")); gg.addColorStop(0.25, pick(p, "#8e7c58", "#141b2e")); gg.addColorStop(1, pick(p, "#6a5a3e", "#0a0f1c")); g.fillStyle = gg; g.fillRect(-PAD, YH, W + 2 * PAD, H + PAD - YH);
  const P = (d: number, v: number): P2 => { const q = prM(d, v); return [q[0], q[1]]; };
  const quadP = (a: P2, b: P2, c2: P2, d: P2) => { g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.lineTo(c2[0], c2[1]); g.lineTo(d[0], d[1]); g.closePath(); };
  g.fillStyle = pick(p, "#b4a07a", "#1c2438"); quadP(P(0.9, -1.05), P(0.9, 1.05), P(300, 1.05), P(300, -1.05)); g.fill();
  for (const v of [-0.48, 0.48]) { g.fillStyle = pick(p, "#7e6a46", "#0d1324"); quadP(P(0.9, v - 0.12), P(0.9, v + 0.12), P(300, v + 0.12), P(300, v - 0.12)); g.fill(); }
  for (const v of [-4.6, 4.6, -8.6]) { g.fillStyle = pick(p, "rgba(66,52,32,0.55)", "rgba(5,8,16,0.6)"); quadP(P(0.9, v - 0.8), P(0.9, v + 0.8), P(300, v + 0.8), P(300, v - 0.8)); g.fill(); } // frond stacks between the rows
  g.lineWidth = 1.3; for (let i = 0; i < 500; i++) { const d = 1 + Math.pow(hs(i, 11), 2) * 40, v = (hs(i, 12) - 0.5) * 0.5, [x, y, k] = prM(d, v), gh = 0.12 * k; g.strokeStyle = pick(p, "#4a4428", "#0a1020"); g.beginPath(); g.moveTo(x, y); g.lineTo(x + (hs(i, 13) - 0.5) * gh, y - gh); g.stroke(); }
}
function memTrunk(p: Pal, seed: number, mark: boolean) {
  return canvasFor(p, "m_tr" + seed + (mark ? "m" : ""), 420, 1480, (g) => {
    trunkCol(g, p, 210, 1400, 1520, 190, seed, { ferns: 0.08, tone: 1, mark: mark ? "17" : undefined, smooth: 0.08 });
  }, 0, 0);
}
const sawSprite = (p: Pal, v: number) => canvasFor(p, "m_saw" + v, 1800, 1700, (g) => sawit(g, p, 900, 1640, 6 * SAW_PX, pick(p, "#5e5848", "#0e1628"), { t: 0, seed: 300 + v, sway: 0.5, fruit: true }), 0, 0);
type MState = { s: number; sit: boolean; nPose: SidePose; cPose: SidePose; cd: number; cAlpha: number; sleep: number; weak: number };
function memState(t: number): MState {
  const s = scrollM(t), st = strideM(t), let1 = ss(LETIH - 0.2, LETIH + 1.0, t);
  if (t < MCUT) {
    const ph = walkPhase(t) ?? (2 * Math.PI * (t - MA)) / WALK_P, ck = MF / (D_N + 2.9), hc = (HCH * ck) / KN;
    const cph = ((s * ck) / (0.69 * hc * 0.95)) * TAU + 1.2;
    return { s, sit: false, nPose: { dir: 1, walk: ph, stride: st, lean: 0.14 + 0.12 * let1, head: -0.02 + 0.14 * let1, idle: { t, seed: 3, amount: 0.4 } }, cPose: { dir: 1, walk: cph, stride: 0.95 * (st / 0.72), head: 0.04 },
      cd: D_N + 2.9, cAlpha: 1, sleep: 0, weak: 0.25 + 0.5 * let1 };
  }
  const sink = settle(t, MCUT, TIDUR + 0.75, 0, 1, 0.03), sleep = move(t, TIDUR, TIDUR + 0.7, 0, 1);
  return { s, sit: true, nPose: { dir: 1, sit: lerp(0.3, 0.19, sink) * HNM, lean: lerp(0.32, 0.12, sink), head: lerp(0.25, 0.55, sleep), breath: ((t - MCUT) * TAU) / 3.2, idle: { t, seed: 3, amount: 0.2 * (1 - sleep) } },
    cPose: { dir: 1, head: 0.02, idle: { t, seed: 9, amount: 0.15 } }, cd: D_N + 4.4, cAlpha: 1 - move(t, TIDUR + 0.2, TIDUR + 0.75, 0, 1), sleep, weak: 0.8 };
}
function drawMemory(c: C2, p: Pal, t: number, L: (d: number) => void) {
  const S = memState(t), bz = breeze(t), night = move(t, MA, LETIH + 0.6, 0, 1), reveal = ss(TH - 0.4, TH + 0.8, t), cr = cricketsOn(t);
  L(0.6); cached(c, p, "m_sky_d", (g) => memSky(g, p, false));
  if (night > 0.01) { c.globalAlpha = night; cached(c, p, "m_sky_n", (g) => memSky(g, p, true)); c.globalAlpha = 1; }
  for (let k = 0; k < 2; k++) { const bx = ((t - MA) * 55 + k * 520) % 1400 - 160, by = 200 + k * 90 + 30 * Math.sin(t * 0.6 + k); bat(c, p, bx, by, 1.1, t, k * 3); }
  L(1); cached(c, p, "m_plane", (g) => memPlane(g, p));
  // what lies on the path scrolls toward us: leaf litter, fruitlets, puddles in the ruts, dry fallen fronds
  const wrap = (u: number, P: number) => D_N - 2.4 + ((((u - S.s) % P) + P) % P);
  for (let i = 0; i < 170; i++) { const d = wrap(hs(i, 1) * 36, 36), v = (hs(i, 2) - 0.5) * 7; if (d < 0.9) continue; const [x, y, k] = prM(d, v), s = k / 90, a = hs(i, 3) * TAU;
    c.strokeStyle = pick(p, hs(i, 4) > 0.5 ? "#6a5a3c" : "#3e3322", "#0b111e"); c.lineWidth = Math.max(0.7, 1.4 * s); c.beginPath(); c.moveTo(x - Math.cos(a) * 7 * s, y - Math.sin(a) * 2 * s); c.quadraticCurveTo(x, y - 2 * s, x + Math.cos(a) * 7 * s, y + Math.sin(a) * 2 * s); c.stroke(); }
  for (let i = 0; i < 40; i++) { const d = wrap(hs(i, 21) * 30, 30), v = (hs(i, 22) - 0.5) * 2.6; if (d < 0.9) continue; const [x, y, k] = prM(d, v); c.fillStyle = pick(p, "#4a2a16", "#070c16"); c.beginPath(); c.ellipse(x, y, 0.025 * k, 0.018 * k, 0, 0, TAU); c.fill(); }
  for (let i = 0; i < 5; i++) { const d = wrap(i * 6.3 + 2, 32), v = i % 2 ? 0.48 : -0.48; if (d < 0.9) continue; const [x, y, k] = prM(d, v); c.fillStyle = pick(p, "#ddd4bc", "#3a4462"); c.beginPath(); c.ellipse(x, y, 0.3 * k, 0.045 * k, 0, 0, TAU); c.fill(); }
  for (let i = 0; i < 4; i++) { const d = wrap(i * 8 + 3, 32), v = i % 2 ? 1.6 : -1.7; if (d < 1.2) continue; const [x, y, k] = prM(d, v); fallenFrond(c, p, x - 0.9 * k, y, 1.8 * k, -0.08, 40 + i); }
  // her selipar prints on the path behind her (none from the child)
  c.fillStyle = pick(p, "rgba(60,44,26,0.6)", "rgba(4,6,12,0.6)");
  STEPS.forEach((ts, k) => { if (ts > t) return; const d = D_N + scrollM(ts) + 0.25 - S.s; if (d < D_N - 1.0) return; const [x, y, kk] = prM(d, k % 2 ? 0.1 : -0.1); c.globalAlpha = 0.55; c.beginPath(); c.ellipse(x, y, 0.08 * kk, 0.025 * kk, 0, 0, TAU); c.fill(); c.globalAlpha = 1; });
  // depth-sorted: palms, the child, Nathiah; mist between the depths (it thins at "tanpa henti" and shows the same trunk repeating)
  type It = { d: number; f: () => void };
  const its: It[] = [];
  for (const r of MTREES) {
    const d = D_N + r.u - S.s; if (d < 0.8 || d > 60) continue; const [x, y, k] = prM(d, r.v); if (x < -700 || x > W + 700) continue;
    its.push({ d, f: () => {
      const sc = k / SAW_PX, cs = sawSprite(p, r.seed % 2); c.drawImage(cs, x - 900 * sc, y - 1640 * sc, 1800 * sc, 1700 * sc);
      if (k > 60) { const s2 = k / 317; c.drawImage(memTrunk(p, r.loop ? 777 : 200 + (r.seed % 4), r.loop), x - 210 * s2, y - 1400 * s2, 420 * s2, 1480 * s2); }
      else if (r.loop) { c.fillStyle = pick(p, "#f2ede0", "#5a6788"); c.fillRect(x - 0.28 * k, y - 0.75 * k, 0.56 * k, 0.05 * k); }
      if (r.loop) owl(c, p, x + 0.2 * k, y - 2.2 * k, k / 260, t, Math.sin(t * 0.5) * 0.8);
    } });
  }
  const ck = MF / S.cd, [chx, chy] = prM(S.cd, 0), hc = (HCH * ck) / KN;
  its.push({ d: S.cd, f: () => {
    const gr = c.createRadialGradient(chx, chy - hc * 0.5, 10, chx, chy - hc * 0.5, 260); gr.addColorStop(0, pick(p, "rgba(246,238,216,0.5)", "rgba(110,124,160,0.32)")); gr.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = gr; c.fillRect(chx - 260, chy - hc * 0.5 - 260, 520, 520);
    ghostly(c, S.cAlpha, (g) => { budak(g, p, chx, chy, hc, p.fig, S.cPose, { t, ghost: 0.5, seed: 9 }); });
  } });
  its.push({ d: D_N, f: () => {
    if (S.sit) { const [tx] = prM(D_N + 0.02, -0.3); trunkCol(c, p, tx, GYM + 4, 1500, 0.6 * KN, 901, { ferns: 0.06, tone: 1, smooth: 0.08 }); }
    nenek(c, p, NFX, GYM, HNM, p.fig, S.nPose, { t, weak: S.weak, sleep: S.sleep, seed: 3 });
  } });
  its.sort((a, b) => b.d - a.d);
  let fog1 = false, fog2 = false;
  for (const it of its) {
    if (!fog1 && it.d < 16) { fog1 = true; fogBand(c, p, YH + 1.6 * (MF / 16), 140, (lit(p) ? 0.75 : 0.62) * (1 - 0.5 * reveal), t, 5); }
    if (!fog2 && it.d < 8) { fog2 = true; fogBand(c, p, YH + 1.6 * (MF / 8), 110, (lit(p) ? 0.45 : 0.38) * (1 - 0.4 * reveal), t, 7); }
    it.f();
  }
  // fireflies over the path, moths in the moonlight, a frog at the path edge (alive while the crickets are)
  for (let k = 0; k < 12; k++) { const x = ((hs(k, 101) * 1500 - S.s * 60) % 1500 + 1500) % 1500 - 200 + 30 * Math.sin(t * 0.5 + k), y = 820 + hs(k, 102) * 420 + 24 * Math.sin(t * 0.7 + k * 2); firefly(c, p, x, y, t, k, cr); }
  for (let k = 0; k < 3; k++) moth(c, p, 520 + 80 * Math.sin(t * 0.7 + k * 2), 820 + 50 * Math.sin(t * 0.9 + k), 1.1, t, k);
  { const d = wrap(5, 18); if (d > 1.2) { const [x, y, k] = prM(d, 1.3); frog(c, p, x, y, k / 300, t, 3, cr); } }
  fogBand(c, p, 1330, 70, lit(p) ? 0.2 : 0.18, t, 11);
  fg(c, p, L, () => { for (let k = 0; k < 3; k++) frond(c, -60 + k * 90, -260, 680, 0.95 + k * 0.22 + 0.05 * Math.sin(t * 0.8 + k) * bz, 0.75, 700 + k, pick(p, "#17120a", "#020409"), { lw: 7, lf: 0.2 }); }, 8);
  fg(c, p, L, () => { c.lineWidth = 10; for (let q = 0; q < 6; q++) { const x = W - 60 + q * 18; c.beginPath(); c.moveTo(x, H + 60); c.quadraticCurveTo(x - 30, H - 120, x - 70 - 10 * Math.sin(t * 0.8 + q), H - 260 - q * 14); c.stroke(); } }, 8);
}

// ================================================================= ROUTE (50.95-54.65): ink map, the dotted path draws itself across three estates
const [RA, RB] = SHOT_RANGE("route");
const LALUAN = CUE("laluan"), TIGA = CUE("tigaKebun");
const BLOCKS: { pts: P2[]; name: string[]; num: string; lab: P2 }[] = [
  { pts: [[92, 688], [398, 668], [408, 1046], [108, 1062]], name: ["KG MEDAN SARI"], num: "1", lab: [248, 722] },
  { pts: [[420, 700], [690, 682], [702, 1060], [426, 1046]], name: ["KG SERI BUNIAN"], num: "2", lab: [560, 734] },
  { pts: [[724, 662], [1000, 690], [986, 1040], [716, 1060]], name: ["PARIT WAKAF,", "TENGGAYON"], num: "3", lab: [858, 712] },
];
const WAY: P2[] = [[175, 960], [222, 912], [292, 948], [344, 872], [300, 806], [372, 778], [450, 826], [512, 902], [478, 972], [552, 1004], [618, 930], [598, 836], [676, 790], [752, 830], [796, 930], [866, 968], [905, 892]];
const PATH: P2[] = []; const ARC: number[] = [];
{ for (let i = 0; i < WAY.length - 1; i++) { const p0 = WAY[Math.max(0, i - 1)], p1 = WAY[i], p2 = WAY[i + 1], p3 = WAY[Math.min(WAY.length - 1, i + 2)];
    for (let k = 0; k < 16; k++) { const s = k / 16, s2 = s * s, s3 = s2 * s; PATH.push([0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * s + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * s2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * s3), 0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * s + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * s2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * s3)]); } }
  PATH.push(WAY[WAY.length - 1]); let a = 0; ARC.push(0); for (let i = 1; i < PATH.length; i++) { a += Math.hypot(PATH[i][0] - PATH[i - 1][0], PATH[i][1] - PATH[i - 1][1]); ARC.push(a); } }
const ARC_T = ARC[ARC.length - 1];
const pathAt = (d: number): P2 => { let i = 1; while (i < ARC.length - 1 && ARC[i] < d) i++; const f = clamp((d - ARC[i - 1]) / (ARC[i] - ARC[i - 1] || 1)); return [lerp(PATH[i - 1][0], PATH[i][0], f), lerp(PATH[i - 1][1], PATH[i][1], f)]; };
const KM = Math.hypot(WAY[WAY.length - 1][0] - WAY[0][0], WAY[WAY.length - 1][1] - WAY[0][1]) / 2.4; // px per km (the 2.4 km is the straight distance)
const penQ = (t: number) => move(t, LALUAN, TIGA, 0, 1);
const inside = (pt: P2, poly: P2[]) => { let r = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > pt[1]) !== (yj > pt[1]) && pt[0] < ((xj - xi) * (pt[1] - yi)) / (yj - yi) + xi) r = !r; } return r; };
const ENTER = BLOCKS.map((b) => { for (let d = 0; d <= ARC_T; d += 4) if (inside(pathAt(d), b.pts)) return d / ARC_T; return 0; });
function mapPaper(g: C2, p: Pal) {
  if (!lit(p)) { g.fillStyle = "#020306"; g.fillRect(-PAD, -PAD, W + 2 * PAD, H + 2 * PAD); g.fillStyle = "#07090f"; g.fillRect(52, 372, 976, 728); return; }
  // the desk (dark wood grain) and the sheet
  g.fillStyle = "#4a3420"; g.fillRect(-PAD, -PAD, W + 2 * PAD, H + 2 * PAD);
  g.strokeStyle = "rgba(20,12,6,0.5)"; g.lineWidth = 2; for (let k = 0; k < 60; k++) { const y = -PAD + k * 40 + hs(k, 1) * 10; g.beginPath(); g.moveTo(-PAD, y); for (let x = -PAD; x < W + PAD; x += 60) g.lineTo(x, y + 6 * Math.sin(x * 0.01 + k)); g.stroke(); }
  g.save(); g.translate(540, 990); g.rotate(-0.012); g.translate(-540, -990);
  const sh = g.createLinearGradient(0, 1100, 0, 1500); sh.addColorStop(0, "rgba(0,0,0,0.6)"); sh.addColorStop(1, "rgba(0,0,0,0.3)"); g.fillStyle = sh; g.fillRect(-PAD, 1100, W + 2 * PAD, 420); // darker desk under the captions
  g.fillStyle = "rgba(0,0,0,0.45)"; g.fillRect(62, 386, 976, 728);
  const pg = g.createLinearGradient(0, 370, 0, 1100); pg.addColorStop(0, "#efe5cc"); pg.addColorStop(1, "#e4d6b6"); g.fillStyle = pg;
  g.beginPath(); g.moveTo(52, 372); for (let x = 52; x <= 1028; x += 24) g.lineTo(x, 372 + (hs(x, 3) - 0.5) * 3); g.lineTo(1028, 1100); for (let x = 1028; x >= 52; x -= 18) g.lineTo(x, 1100 + (hs(x, 4) - 0.5) * 6); g.closePath(); g.fill(); g.save(); g.clip();
  for (let i = 0; i < 18; i++) { const sx = 60 + hs(i, 5) * 960, sy = 380 + hs(i, 6) * 720, r = 40 + hs(i, 7) * 150, gr = g.createRadialGradient(sx, sy, 0, sx, sy, r); gr.addColorStop(0, "rgba(150,110,60,0.14)"); gr.addColorStop(1, "rgba(150,110,60,0)"); g.fillStyle = gr; g.fillRect(sx - r, sy - r, 2 * r, 2 * r); } // foxing stains
  g.strokeStyle = "rgba(120,80,40,0.35)"; g.lineWidth = 6; g.beginPath(); g.arc(560, 560, 46, 0.3, 5.9); g.stroke(); g.lineWidth = 2; g.beginPath(); g.arc(564, 557, 42, 0, TAU); g.stroke(); // coffee ring
  g.strokeStyle = "rgba(90,70,40,0.25)"; g.lineWidth = 3; g.beginPath(); g.moveTo(540, 372); g.lineTo(540, 1100); g.moveTo(52, 990); g.lineTo(1028, 990); g.stroke(); // fold creases
  g.strokeStyle = "rgba(255,255,255,0.35)"; g.lineWidth = 2; g.beginPath(); g.moveTo(544, 372); g.lineTo(544, 1100); g.moveTo(52, 994); g.lineTo(1028, 994); g.stroke();
  g.strokeStyle = "rgba(40,60,80,0.12)"; g.lineWidth = 1; for (let x = 80; x < 1028; x += 52) { g.beginPath(); g.moveTo(x, 380); g.lineTo(x, 1100); g.stroke(); } for (let y = 400; y < 1100; y += 52) { g.beginPath(); g.moveTo(56, y); g.lineTo(1024, y); g.stroke(); }
  const ink = "#1b130c";
  // kampung road along the top with houses + surau, field drains (parit) between and inside blocks
  g.strokeStyle = ink; g.lineWidth = 2.4; for (const dy of [0, 16]) { g.beginPath(); for (let x = 60; x <= 1020; x += 20) g.lineTo(x, 624 + dy + 6 * Math.sin(x * 0.006)); g.stroke(); }
  g.fillStyle = ink; g.font = `bold 15px ${TYPE}`; g.textAlign = "left"; g.fillText("JALAN KAMPUNG", 80, 612);
  for (let i = 0; i < 16; i++) { const x = 250 + i * 46 + hs(i, 9) * 14, y = 584 + hs(i, 10) * 14; g.strokeStyle = ink; g.lineWidth = 1.6; g.strokeRect(x, y, 14, 11); g.beginPath(); g.moveTo(x - 2, y); g.lineTo(x + 7, y - 7); g.lineTo(x + 16, y); g.stroke(); }
  g.beginPath(); g.arc(640, 582, 10, Math.PI, 0); g.stroke(); g.strokeRect(628, 582, 24, 12); g.beginPath(); g.moveTo(640, 572); g.lineTo(640, 564); g.stroke(); g.font = `12px ${TYPE}`; g.fillText("SURAU", 618, 610);
  BLOCKS.forEach((b, bi) => {
    g.beginPath(); b.pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fillStyle = "rgba(120,110,70,0.08)"; g.fill(); g.strokeStyle = ink; g.lineWidth = 2.2; g.setLineDash([10, 6]); g.stroke(); g.setLineDash([]);
    g.save(); g.clip();
    const [x0, y0] = b.pts[0];
    for (let r = 0; r < 26; r++) for (let q = 0; q < 24; q++) { // palm dots, triangular planting, tiny 6-frond stars
      const px = x0 - 10 + q * 15 + (r % 2) * 7.5 + (hs(r * 31 + q, bi) - 0.5) * 2, py = y0 + 10 + r * 14 + (hs(r * 17 + q, bi + 3) - 0.5) * 2;
      if (hs(r * 13 + q, bi + 7) < 0.04) continue; // gaps (dead palms)
      g.strokeStyle = "rgba(40,48,24,0.85)"; g.lineWidth = 1.1; g.beginPath(); for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU + hs(r + q, 2); g.moveTo(px, py); g.lineTo(px + Math.cos(a) * 4.2, py + Math.sin(a) * 4.2); } g.stroke();
      g.fillStyle = ink; g.fillRect(px - 0.8, py - 0.8, 1.6, 1.6);
    }
    g.strokeStyle = "rgba(40,70,90,0.6)"; g.lineWidth = 1.5; for (let k = 1; k < 4; k++) { const yy = y0 + k * 92; g.beginPath(); g.moveTo(x0 - 20, yy); g.lineTo(x0 + 340, yy - 10); g.stroke(); } // field drains
    g.restore();
    // label tag
    const [lx, ly] = b.lab; g.font = `bold 21px ${TYPE}`; g.textAlign = "center"; const wmax = Math.max(...b.name.map((n) => g.measureText(n).width));
    g.fillStyle = "#efe6ce"; g.fillRect(lx - wmax / 2 - 10, ly - 22, wmax + 20, 26 * b.name.length + 8); g.strokeStyle = ink; g.lineWidth = 1.6; g.strokeRect(lx - wmax / 2 - 10, ly - 22, wmax + 20, 26 * b.name.length + 8);
    g.fillStyle = ink; b.name.forEach((n, i) => g.fillText(n, lx, ly + i * 26));
  });
  // main drains between estates (double line + water hatch) and the Parit Wakaf canal name
  for (const xs of [[409, 418, 676, 1056], [705, 716, 670, 1066]]) { g.strokeStyle = ink; g.lineWidth = 1.8; for (const x of [xs[0], xs[1]]) { g.beginPath(); g.moveTo(x, xs[2]); g.lineTo(x + 4, xs[3]); g.stroke(); } g.strokeStyle = "rgba(40,70,100,0.55)"; g.lineWidth = 1; for (let y = xs[2] + 6; y < xs[3]; y += 9) { g.beginPath(); g.moveTo(xs[0] + 2, y); g.lineTo(xs[1] - 1, y + 3); g.stroke(); } }
  g.save(); g.translate(728, 1000); g.rotate(-Math.PI / 2); g.fillStyle = "rgba(30,60,90,0.8)"; g.font = `bold 12px ${TYPE}`; g.textAlign = "left"; g.fillText("PARIT", 0, 0); g.restore();
  // swamp/scrub hatching below the estates (calm under the captions), legend + scale bar + compass base + title
  g.strokeStyle = "rgba(40,48,24,0.35)"; g.lineWidth = 1.2; for (let i = 0; i < 0; i++) { const x = 80 + hs(i, 11) * 920, y = 1110 + hs(i, 12) * 380; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 10, y); g.moveTo(x + 3, y); g.lineTo(x + 1, y - 6); g.moveTo(x + 6, y); g.lineTo(x + 8, y - 7); g.stroke(); }
  g.strokeStyle = ink; g.lineWidth = 2; g.beginPath(); g.moveTo(110, 1088); g.lineTo(110 + KM, 1088); g.stroke(); for (let k = 0; k <= 4; k++) { g.beginPath(); g.moveTo(110 + (k * KM) / 4, 1080); g.lineTo(110 + (k * KM) / 4, 1096); g.stroke(); }
  g.fillStyle = ink; g.fillRect(110, 1085, KM / 4, 6); g.fillRect(110 + KM / 2, 1085, KM / 4, 6);
  g.font = `bold 14px ${TYPE}`; g.textAlign = "center"; g.fillText("0", 110, 1076); g.fillText("1 KM", 110 + KM, 1076);
  g.textAlign = "right"; g.font = `bold 26px ${TYPE}`; g.fillText("PONTIAN, JOHOR", 1004, 452); g.font = `bold 17px ${TYPE}`; g.fillText("26 - 28 MEI 2026", 1004, 478);
  g.strokeStyle = ink; g.lineWidth = 1.5; g.beginPath(); g.moveTo(700, 490); g.lineTo(1004, 490); g.stroke();
  g.textAlign = "left"; g.font = `bold 13px ${TYPE}`; g.fillText("- - -  LALUAN ANGGARAN", 712, 512); g.fillText("  *    KEBUN SAWIT", 712, 532);
  // compass rose ring (needle drawn live)
  g.strokeStyle = ink; g.lineWidth = 2; g.beginPath(); g.arc(150, 500, 52, 0, TAU); g.stroke(); g.lineWidth = 1; g.beginPath(); g.arc(150, 500, 44, 0, TAU); g.stroke();
  for (let k = 0; k < 16; k++) { const a = (k / 16) * TAU, r0 = k % 4 ? 44 : 36; g.beginPath(); g.moveTo(150 + Math.cos(a) * r0, 500 + Math.sin(a) * r0); g.lineTo(150 + Math.cos(a) * 52, 500 + Math.sin(a) * 52); g.stroke(); }
  g.font = `bold 18px ${TYPE}`; g.textAlign = "center"; g.fillText("U", 150, 438);
  // start marker
  const [sx, sy] = WAY[0]; g.strokeStyle = ink; g.lineWidth = 3; g.beginPath(); g.arc(sx, sy, 13, 0, TAU); g.stroke(); g.beginPath(); g.arc(sx, sy, 4, 0, TAU); g.fillStyle = ink; g.fill();
  g.font = `bold 15px ${TYPE}`; g.textAlign = "center"; g.fillText("HILANG", sx, sy + 36); g.font = `13px ${TYPE}`; g.fillText("26/5 · 11 PG", sx, sy + 54);
  // tape strips + a pushpin, a pencil lying on the sheet
  g.fillStyle = "rgba(230,220,180,0.7)"; for (const [x, y, r] of [[70, 380, -0.6], [1010, 384, 0.6]] as [number, number, number][]) { g.save(); g.translate(x, y); g.rotate(r); g.fillRect(-40, -12, 80, 24); g.restore(); }
  g.restore(); g.restore();
  g.save(); g.translate(560, 1560); g.rotate(-0.12); g.fillStyle = "#b8862e"; g.fillRect(0, -9, 300, 18); g.fillStyle = "#e8cfa0"; g.beginPath(); g.moveTo(300, -9); g.lineTo(340, 0); g.lineTo(300, 9); g.fill(); g.fillStyle = "#222"; g.beginPath(); g.moveTo(330, -2.5); g.lineTo(340, 0); g.lineTo(330, 2.5); g.fill(); g.fillStyle = "#c06060"; g.fillRect(-26, -9, 26, 18); g.fillStyle = "#999"; g.fillRect(-4, -9, 8, 18); g.restore();
  g.fillStyle = "rgba(0,0,0,0.25)"; g.save(); g.translate(566, 1570); g.rotate(-0.12); g.fillRect(0, -6, 320, 12); g.restore();
}
function drawRoute(c: C2, p: Pal, t: number, L: (d: number) => void) {
  L(1); cached(c, p, "r_map", (g) => mapPaper(g, p));
  if (!lit(p)) return;
  c.save(); c.translate(540, 990); c.rotate(-0.012); c.translate(-540, -990);
  const q = penQ(t), d = q * ARC_T, ink = "#1b130c";
  // block highlights as the pen enters each estate: heavier outline + stamped number
  BLOCKS.forEach((b, i) => {
    const k = ss(ENTER[i], ENTER[i] + 0.12, q) * (t >= LALUAN ? 1 : 0); if (k <= 0.01) return;
    c.globalAlpha = k; c.beginPath(); b.pts.forEach(([x, y], j) => (j ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.strokeStyle = ink; c.lineWidth = 4; c.stroke();
    const [nx, ny] = [b.pts[3][0] + 34, b.pts[3][1] - 34]; c.beginPath(); c.arc(nx, ny, 20, 0, TAU); c.fillStyle = "#efe6ce"; c.fill(); c.lineWidth = 3; c.stroke();
    c.fillStyle = ink; c.font = `bold 24px ${TYPE}`; c.textAlign = "center"; c.fillText(b.num, nx, ny + 8); c.globalAlpha = 1;
  });
  // the dotted path (wet ink near the nib)
  for (let s = 0; s < d; s += 13) { const [x, y] = pathAt(s), wet = clamp(1 - (d - s) / 90); c.fillStyle = wet > 0 ? `rgba(${Math.round(27 + 30 * wet)},${Math.round(19 + 10 * wet)},12,1)` : ink; c.beginPath(); c.ellipse(x, y, 3.6 + 0.8 * wet, 3.2 + 0.8 * wet, 0, 0, TAU); c.fill(); if (wet > 0.2) { c.fillStyle = `rgba(255,255,240,${0.5 * wet})`; c.beginPath(); c.arc(x - 1.2, y - 1.2, 1, 0, TAU); c.fill(); } }
  // the nib: dip pen at the head of the line (shadow first)
  if (t < TIGA + 0.6) {
    const [px, py] = pathAt(d), lift = 1 - ss(TIGA, TIGA + 0.6, t), wob = 2 * Math.sin(t * 3.1);
    c.globalAlpha = lift; c.save(); c.translate(px + 14, py + 10); c.rotate(-2.3 + 0.05 * Math.sin(t * 1.7)); c.fillStyle = "rgba(0,0,0,0.25)"; c.fillRect(0, -5, 260, 10); c.restore();
    c.save(); c.translate(px, py - 2 + wob * 0.2 - 20 * (1 - lift)); c.rotate(-2.3 + 0.05 * Math.sin(t * 1.7));
    c.fillStyle = "#2a2218"; c.fillRect(34, -5, 230, 10); c.fillStyle = "#8a7a5a"; c.fillRect(22, -6, 16, 12);
    c.fillStyle = "#6e6a60"; c.beginPath(); c.moveTo(0, 0); c.lineTo(24, -6); c.lineTo(24, 6); c.closePath(); c.fill(); c.strokeStyle = "#1b130c"; c.lineWidth = 1; c.beginPath(); c.moveTo(2, 0); c.lineTo(20, 0); c.stroke();
    c.restore(); c.globalAlpha = 1;
    c.fillStyle = ink; c.beginPath(); c.arc(px, py, 4.5 + 1.2 * Math.sin(t * 2), 0, TAU); c.fill();
  }
  // the X where she was found + labels
  const [ex, ey] = WAY[WAY.length - 1], x1 = move(t, TIGA, TIGA + 0.35, 0, 1), x2 = move(t, TIGA + 0.3, TIGA + 0.65, 0, 1);
  c.strokeStyle = ink; c.lineWidth = 6; c.lineCap = "round";
  if (x1 > 0) { c.beginPath(); c.moveTo(ex - 20, ey - 20); c.lineTo(ex - 20 + 40 * x1, ey - 20 + 40 * x1); c.stroke(); }
  if (x2 > 0) { c.beginPath(); c.moveTo(ex + 20, ey - 20); c.lineTo(ex + 20 - 40 * x2, ey - 20 + 40 * x2); c.stroke(); }
  const typed = (txt: string, x: number, y: number, t0: number, font: string) => { const n = Math.ceil(txt.length * clamp((t - t0) / 0.6)); if (n <= 0) return; c.font = font; c.textAlign = "center"; c.fillStyle = ink; c.fillText(txt.slice(0, n), x, y); };
  if (t > TIGA + 0.4) { c.fillStyle = "#efe6ce"; c.globalAlpha = clamp((t - TIGA - 0.4) / 0.3); c.fillRect(ex - 72, ey - 92, 144, 40); c.strokeStyle = ink; c.lineWidth = 2; c.strokeRect(ex - 72, ey - 92, 144, 40); c.globalAlpha = 1; }
  typed("2.4 KM", ex, ey - 62, TIGA + 0.45, `bold 30px ${TYPE}`);
  typed("DITEMUI", ex, ey + 50, TIGA + 0.9, `bold 15px ${TYPE}`); typed("28/5 · 10.50 PG", ex, ey + 68, TIGA + 1.1, `13px ${TYPE}`);
  // straight-line measure (thin dash) from start to X after the reveal
  const m = move(t, TIGA + 0.7, TIGA + 1.5, 0, 1); if (m > 0) { c.strokeStyle = "rgba(27,19,12,0.45)"; c.lineWidth = 1.5; c.setLineDash([4, 6]); c.beginPath(); c.moveTo(WAY[0][0], WAY[0][1]); c.lineTo(lerp(WAY[0][0], ex, m), lerp(WAY[0][1], ey, m)); c.stroke(); c.setLineDash([]); }
  // compass needle settling, a tiny moth walking across the sheet, a corner of the paper lifting in the draught
  const na = 0.18 * Math.exp(-(t - RA) * 0.6) * Math.sin((t - RA) * 2.4) + 0.02 * Math.sin(t * 0.8);
  c.save(); c.translate(150, 500); c.rotate(na); c.fillStyle = ink; c.beginPath(); c.moveTo(0, -40); c.lineTo(7, 0); c.lineTo(-7, 0); c.closePath(); c.fill(); c.fillStyle = "#8a7e66"; c.beginPath(); c.moveTo(0, 40); c.lineTo(7, 0); c.lineTo(-7, 0); c.closePath(); c.fill(); c.fillStyle = "#efe6ce"; c.beginPath(); c.arc(0, 0, 3.5, 0, TAU); c.fill(); c.restore();
  { const mq = move(t, RA, RB, 0, 1), mx = 880 - 160 * mq, my = 1060 + 12 * Math.sin(mq * 3); c.save(); c.translate(mx, my); c.rotate(-2.6 + 0.2 * Math.sin(t)); moth(c, p, 0, 0, 1.4, t * 0.15, 3); c.restore(); }
  const lift = 0.5 + 0.5 * Math.sin(t * 0.9); c.fillStyle = "rgba(0,0,0,0.2)"; c.beginPath(); c.moveTo(1028, 1052); c.lineTo(1028, 1100); c.lineTo(980, 1100); c.closePath(); c.fill();
  c.fillStyle = "#d8c8a4"; c.beginPath(); c.moveTo(1028, 1064 + 6 * lift); c.lineTo(1022 - 10 * lift, 1098); c.lineTo(992, 1100); c.closePath(); c.fill();
  c.restore();
}

// ================================================================= DOUBT (54.65-61.9): an empty row at dusk, a single torch beam (POV); nobody there
const [DA, DB] = SHOT_RANGE("doubt");
const ARAH = CUE("arah"), KATA = CUE("kataNathiah"), NAMPAK = CUE("nampakBudak");
const VPD: P2 = [540, 800], FD = 340, HCD = 1.5;
const prD = (X: number, Z: number, Y = 0): P2 => [VPD[0] + (X * FD) / Z, VPD[1] + ((HCD - Y) * FD) / Z];
const GAP: P2 = [424, 812];
type DPalm = { X: number; Z: number; seed: number };
const DPALMS: DPalm[] = [];
for (let k = 0; k < 13; k++) for (const X of [-2.7, 2.7]) DPALMS.push({ X, Z: 1.7 + 4.6 * k, seed: 600 + k * 2 + (X > 0 ? 1 : 0) });
for (let k = 0; k < 12; k++) for (const X of [-7.6, 7.6]) DPALMS.push({ X, Z: 4.0 + 4.6 * k, seed: 650 + k * 2 + (X > 0 ? 1 : 0) });
for (let k = 0; k < 10; k++) for (const X of [-12.5, 12.5]) DPALMS.push({ X, Z: 6.3 + 4.6 * k, seed: 680 + k * 2 + (X > 0 ? 1 : 0) });
DPALMS.sort((a, b) => b.Z - a.Z);
const dCol = (p: Pal, Z: number) => { const f = clamp((Z - 2) / 40); return lit(p) ? `rgb(${Math.round(lerp(30, 150, f))},${Math.round(lerp(26, 140, f))},${Math.round(lerp(18, 120, f))})` : `rgb(${Math.round(lerp(4, 30, f))},${Math.round(lerp(6, 40, f))},${Math.round(lerp(12, 64, f))})`; };
function quad(g: C2, a: P2, b: P2, c2: P2, d: P2) { g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.lineTo(c2[0], c2[1]); g.lineTo(d[0], d[1]); g.closePath(); }
function doubtScene(g: C2, p: Pal) {
  // dusk sky at the end of the row: last orange band, violet above
  const sk = g.createLinearGradient(0, -PAD, 0, VPD[1] + 20); sk.addColorStop(0, pick(p, "#8a8478", "#0a0f1e")); sk.addColorStop(0.75, pick(p, "#c9b08a", "#3a3450")); sk.addColorStop(1, pick(p, "#e6c896", "#5a4658"));
  g.fillStyle = sk; g.fillRect(-PAD, -PAD, W + 2 * PAD, VPD[1] + 20 + PAD);
  // ground plane
  const gg = g.createLinearGradient(0, VPD[1], 0, H + PAD); gg.addColorStop(0, pick(p, "#a89878", "#2a3048")); gg.addColorStop(0.2, pick(p, "#8e7c58", "#141b2e")); gg.addColorStop(1, pick(p, "#6e5c3e", "#0a0f1c")); g.fillStyle = gg; g.fillRect(-PAD, VPD[1], W + 2 * PAD, H);
  // harvesting path (laterite), tyre ruts with puddles, weeds on the crown of the path
  g.fillStyle = pick(p, "#b09a70", "#1a2236"); quad(g, prD(-1.9, 0.5), prD(1.9, 0.5), prD(1.9, 90), prD(-1.9, 90)); g.fill();
  for (const X of [-0.85, 0.85]) { g.fillStyle = pick(p, "#7a6644", "#0c1222"); quad(g, prD(X - 0.22, 0.5), prD(X + 0.22, 0.5), prD(X + 0.22, 90), prD(X - 0.22, 90)); g.fill(); }
  for (let i = 0; i < 9; i++) { const Z = 2.2 + i * i * 0.9, X = i % 2 ? 0.85 : -0.85, [x, y] = prD(X, Z), w = (0.4 * FD) / Z, h = (0.6 * FD) / Z * 0.18; g.fillStyle = pick(p, "#e2d8bc", "#3c4462"); g.beginPath(); g.ellipse(x, y, w, h, 0, 0, TAU); g.fill(); if (lit(p)) { g.strokeStyle = "rgba(40,30,18,0.6)"; g.lineWidth = 1.5; g.stroke(); } }
  g.lineWidth = 1.4; for (let i = 0; i < 600; i++) { const Z = 1 + Math.pow(hs(i, 11), 2) * 50, X = (hs(i, 12) - 0.5) * 0.9, [x, y] = prD(X, Z), gh = (0.14 * FD) / Z; g.strokeStyle = pick(p, "#4a4428", "#0a1020"); g.beginPath(); g.moveTo(x, y); g.lineTo(x + (hs(i, 13) - 0.5) * gh, y - gh); g.stroke(); }
  // frond stacks between the rows, fallen bunches, litter, a termite mound, mushrooms
  for (const X of [-5.1, 5.1]) for (let k = 0; k < 18; k++) { const Z = 1.2 + k * 2.6, [x, y] = prD(X, Z), s = FD / Z; g.save(); g.translate(x, y); g.scale(1, 0.4); frond(g, -s * 1.1 * Math.sign(X), 0, s * 2.2, X < 0 ? 0.1 : Math.PI - 0.1, 0.05, 70 + k + (X > 0 ? 40 : 0), pick(p, "#4e3e26", "#0a0f1c"), { dry: 0.5, lf: 0.14, lw: Math.max(1.5, s * 0.03) }); g.restore(); }
  litter(g, p, -100, W + 100, VPD[1] + 40, H + 100, 700, 0.3, 3.0, 21);
  for (let i = 0; i < 6; i++) { const Z = 2 + i * 3.1, X = (i % 2 ? 1 : -1) * (2.1 + 0.3 * hs(i, 3)), [x, y] = prD(X, Z); bunch(g, p, x, y, (0.9 * FD) / Z / 60, 90 + i); }
  { const [x, y] = prD(-4.2, 5.2); termite(g, p, x, y, FD / 5.2 / 80); }
  { const [x, y] = prD(2.2, 2.6); mushrooms(g, p, x, y, FD / 2.6 / 70, 5); }
  // ditch on the right beyond the outer row: water with sky reflection
  g.fillStyle = pick(p, "#d0c2a0", "#38405c"); quad(g, prD(9.6, 1.2), prD(10.6, 1.2), prD(10.6, 90), prD(9.6, 90)); g.fill();
  // palms, far to near (the two nearest are drawn live so their fronds sway)
  for (const P of DPALMS) { if (P.Z < 2 && Math.abs(P.X) < 3) continue; const [x, y] = prD(P.X, P.Z); if (x < -600 || x > W + 600) continue; sawit(g, p, x, y, (5.5 * FD) / P.Z, dCol(p, P.Z), { t: 0, seed: P.seed, sway: 0.5, fruit: P.Z < 25 }); }
  // painted row number on a nearer trunk
  { const [x, y] = prD(2.7, 6.3), s = FD / 6.3; g.fillStyle = pick(p, "#efe8d6", "#56607e"); g.fillRect(x - 0.3 * s, y - 1.0 * s, 0.6 * s, 0.07 * s); g.font = `bold ${Math.round(0.18 * s)}px ${TYPE}`; g.textAlign = "center"; g.fillText("31", x, y - 1.1 * s); }
}
function torchTarget(t: number): P2 {
  const a: P2 = [650, 880], b: P2 = [830, 760], c2: P2 = [600, 760], d: P2 = GAP;
  const k1 = move(t, DA, ARAH, 0, 1), k2 = move(t, ARAH, KATA - 0.4, 0, 1), k3 = settle(t, KATA - 0.4, KATA + 0.9, 0, 1, 0.04);
  let x = lerp(a[0], b[0], k1), y = lerp(a[1], b[1], k1); x = lerp(x, c2[0], k2); y = lerp(y, c2[1], k2); x = lerp(x, d[0], k3); y = lerp(y, d[1], k3);
  const hold = settle(t, NAMPAK - 0.2, NAMPAK + 0.8, 0, 1);
  return [x + (1 - hold * 0.7) * 4 * Math.sin(t * 0.9), y + (1 - hold * 0.7) * 3 * Math.sin(t * 0.7 + 1)];
}
function drawDoubt(c: C2, p: Pal, t: number, L: (d: number) => void) {
  const bz = breeze(t);
  L(0.8); cached(c, p, "d_scene", (g) => doubtScene(g, p));
  // bats crossing the last light at the end of the row
  for (let k = 0; k < 2; k++) { const q = ((t - DA) * 0.11 + k * 0.5) % 1; bat(c, p, 300 + q * 520, 600 + 60 * Math.sin(q * 6 + k), 0.9, t, k); }
  fogBand(c, p, 830, 90, lit(p) ? 0.5 : 0.42, t, 13, 0, 1080);
  fogBand(c, p, 900, 70, lit(p) ? 0.32 : 0.28, t, 15);
  // the darkest gap: a pocket of shadow the mist does not reach
  { const gr = c.createRadialGradient(GAP[0], GAP[1], 4, GAP[0], GAP[1], 70); gr.addColorStop(0, pick(p, "rgba(20,14,8,0.55)", "rgba(0,0,0,0.6)")); gr.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = gr; c.fillRect(GAP[0] - 70, GAP[1] - 70, 140, 140); }
  L(1);
  // nearest pair of palms, live (fronds sway), arching over the row
  for (const X of [-2.7, 2.7]) { const [x, y] = prD(X, 1.7); sawit(c, p, x, y, (5.5 * FD) / 1.7, dCol(p, 1.7), { t, seed: X < 0 ? 600 : 601, sway: bz, fruit: true }); }
  // hanging fronds in the top corners (live), an owl in the boots of the near left trunk, a web between boots that only the beam finds
  for (let k = 0; k < 4; k++) frond(c, k < 2 ? 40 : 1040, -200, 700, (k < 2 ? 0.7 : Math.PI - 0.7) + (k % 2) * 0.35 * (k < 2 ? 1 : -1) + 0.05 * Math.sin(t * 0.7 + k) * bz, 0.75, 610 + k, pick(p, "#1c160e", "#03060b"), { lw: 6, lf: 0.2 });
  owl(c, p, 96, 640, 1.4, t, Math.sin((t - DA) * 0.35) * 0.9);
  const T = torchTarget(t);
  spiderWeb(c, p, 300, 905, 46, t, clamp(1 - Math.hypot(T[0] - 300, T[1] - 905) / 260));
  // moths drawn to the beam, fireflies in the dark rows, a frog sitting silent at the ditch (no crickets here)
  for (let k = 0; k < 4; k++) moth(c, p, T[0] + 70 * Math.sin(t * 0.8 + k * 1.7), T[1] + 60 * Math.sin(t * 1.1 + k), 1.0, t, k + 5);
  for (let k = 0; k < 9; k++) firefly(c, p, 120 + hs(k, 31) * 840 + 20 * Math.sin(t * 0.4 + k), 860 + hs(k, 32) * 260 + 14 * Math.sin(t * 0.6 + k), t, k + 20, 0.8);
  frog(c, p, 960, 1010, 1.0, t, 4, 0);
  fogBand(c, p, 1240, 120, lit(p) ? 0.25 : 0.22, t, 17);
  fg(c, p, L, () => { c.lineWidth = 9; for (let k = 0; k < 7; k++) { const x = -20 + k * 18; c.beginPath(); c.moveTo(x, H + 40); c.quadraticCurveTo(x + 20, H - 160, x + 60 + 10 * Math.sin(t * 0.7 + k), H - 330 - k * 16); c.stroke(); } }, 8);
}

// ================================================================= DUSK (61.9-67.45): POV from the kampung road; far between two palms a child stands still
const [KA, KB] = SHOT_RANGE("dusk");
const SENJA = CUE("senja"), JANGAN = CUE("jangan");
const VPK: P2 = [560, 625], FK = 2800, HCK = 1.6;
const prK = (X: number, Z: number, Y = 0): P2 => [VPK[0] + (X * FK) / Z, VPK[1] + ((HCK - Y) * FK) / Z];
const CHILD_Z = 11, CHILD: P2 = prK(0, CHILD_Z), HBK = 0.12 * H;
type KPalm = { X: number; Z: number; seed: number };
const KPALMS: KPalm[] = [{ X: -0.66, Z: 10.2, seed: 801 }, { X: 0.74, Z: 12.6, seed: 802 }];
for (let r = -6; r <= 6; r++) for (let k = 0; k < 16; k++) {
  const X = r * 1.9 + (k % 2) * 0.95 + (hs(r * 31 + k, 1) - 0.5) * 0.3, Z = 8 + k * 3.4 + (r % 2) * 1.7;
  const [x] = prK(X, Z); if (x < -260 || x > W + 260) continue;
  const half = (0.36 * FK) / Z; // trunk half-width incl. boots
  if (Z < 40 && Math.abs(x - CHILD[0]) < 150 + half) continue; // the clear aisle to the child and the light behind (nothing in front of it either)
  if (Z < 9.5 && x > 150 && x < 930) continue; // very near trunks only at the frame edges
  if (Math.abs(X + 0.66) < 0.3 && Math.abs(Z - 10.2) < 1) continue;
  KPALMS.push({ X, Z, seed: 820 + (r + 6) * 20 + k });
}
KPALMS.sort((a, b) => b.Z - a.Z);
const kCol = (p: Pal, Z: number) => { const f = clamp((Z - 8) / 50); return lit(p) ? `rgb(${Math.round(lerp(28, 120, f))},${Math.round(lerp(22, 104, f))},${Math.round(lerp(16, 92, f))})` : `rgb(${Math.round(lerp(4, 34, f))},${Math.round(lerp(6, 36, f))},${Math.round(lerp(12, 58, f))})`; };
function duskSky(g: C2, p: Pal) {
  const sk = g.createLinearGradient(0, -PAD, 0, VPK[1] + 300);
  sk.addColorStop(0, pick(p, "#7e7e88", "#0c1020")); sk.addColorStop(0.5, pick(p, "#c0a488", "#3c3450")); sk.addColorStop(0.85, pick(p, "#ecc690", "#7a5058")); sk.addColorStop(1, pick(p, "#f4d8a6", "#8a6062"));
  g.fillStyle = sk; g.fillRect(-PAD, -PAD, W + 2 * PAD, VPK[1] + 300 + PAD);
  g.strokeStyle = pick(p, "rgba(150,110,80,0.45)", "rgba(60,40,70,0.6)"); for (let k = 0; k < 14; k++) { const yy = 120 + k * 36 + hs(k, 1) * 16, x0 = hs(k, 2) * W - 300; g.lineWidth = 3 + 7 * hs(k, 3); g.beginPath(); g.moveTo(x0, yy); g.quadraticCurveTo(x0 + 260, yy - 6, x0 + 300 + hs(k, 4) * 420, yy + 5); g.stroke(); }
}
function duskBack(g: C2, p: Pal) { // palms deeper than the child (Z > CHILD_Z) + far estate floor + the light at the end of the aisle
  const gg = g.createLinearGradient(0, VPK[1], 0, 1200); gg.addColorStop(0, pick(p, "#cdb48c", "#4a4058")); gg.addColorStop(0.3, pick(p, "#8a7656", "#1c2236")); gg.addColorStop(1, pick(p, "#5e4e36", "#0c1220"));
  g.fillStyle = gg; g.fillRect(-PAD, VPK[1], W + 2 * PAD, H);
  const lg = g.createRadialGradient(CHILD[0], 820, 10, CHILD[0], 820, 330); lg.addColorStop(0, pick(p, "rgba(255,236,196,0.95)", "rgba(150,120,130,0.7)")); lg.addColorStop(1, "rgba(255,230,190,0)"); g.fillStyle = lg; g.fillRect(CHILD[0] - 330, 490, 660, 660);
  for (const P of KPALMS) if (P.Z > CHILD_Z) { const [x, y] = prK(P.X, P.Z); sawit(g, p, x, y, (5.6 * FK) / P.Z, kCol(p, P.Z), { t: 0, seed: P.seed, sway: 0.5, fruit: P.Z < 30 }); }
  for (let k = 0; k < 30; k++) { const Z = 12 + k * 1.6, X = (hs(k, 5) - 0.5) * 6, [x, y] = prK(X, Z), s = FK / Z; g.save(); g.translate(x, y); g.scale(1, 0.3); frond(g, -s, 0, s * 2, 0.05, 0.05, 900 + k, pick(p, "#4e3e26", "#0a0f1c"), { dry: 0.5, lf: 0.14, lw: Math.max(1, s * 0.02) }); g.restore(); }
  litter(g, p, -100, W + 100, VPK[1] + 200, 1040, 400, 0.4, 1.2, 31);
}
function duskFront(g: C2, p: Pal) { // palms nearer than the child, estate edge undergrowth, verge, longkang, road edge
  for (const P of KPALMS) if (P.Z <= CHILD_Z) { const [x, y] = prK(P.X, P.Z); if (P.Z < 9.5) trunkCol(g, p, x, y, 2200, (0.72 * FK) / P.Z, P.seed, { ferns: 0.2 }); else sawit(g, p, x, y, (5.6 * FK) / P.Z, kCol(p, P.Z), { t: 0, seed: P.seed, sway: 0.5, fruit: true }); }
  const gg = g.createLinearGradient(0, 1080, 0, 1540); gg.addColorStop(0, pick(p, "rgba(110,92,62,0)", "rgba(12,18,30,0)")); gg.addColorStop(0.25, pick(p, "#6a5a3c", "#0e1424")); gg.addColorStop(1, pick(p, "#5a4e34", "#0a0f1b")); g.fillStyle = gg; g.fillRect(-PAD, 1080, W + 2 * PAD, 470);
  for (let i = 0; i < 9; i++) fern(g, hs(i, 41) * (W + 200) - 100, 1200 + hs(i, 42) * 260, 90 + 70 * hs(i, 43), 0, 950 + i, pick(p, "#33391e", "#050a14"));
  g.lineWidth = 2.2; for (let i = 0; i < 420; i++) { const x = hs(i, 44) * (W + 300) - 150, y = 1180 + hs(i, 45) * 360, gh = 20 + 40 * hs(i, 46) * (y - 1100) / 400; g.strokeStyle = pick(p, hs(i, 47) > 0.5 ? "#3c3a20" : "#56502e", "#060b16"); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 3, y - gh * 0.6, x + (hs(i, 48) - 0.5) * 20, y - gh); g.stroke(); }
  // the longkang: concrete U-drain with dark water mirroring the sky
  g.fillStyle = pick(p, "#b8b0a0", "#1c2438"); g.fillRect(-PAD, 1540, W + 2 * PAD, 18); g.fillRect(-PAD, 1612, W + 2 * PAD, 16);
  const wg = g.createLinearGradient(0, 1558, 0, 1612); wg.addColorStop(0, pick(p, "#e8cfa0", "#5a4a5a")); wg.addColorStop(1, pick(p, "#8a7a66", "#141a2c")); g.fillStyle = wg; g.fillRect(-PAD, 1558, W + 2 * PAD, 54);
  if (lit(p)) { g.strokeStyle = "rgba(40,30,20,0.5)"; g.lineWidth = 1.5; for (let x = -PAD; x < W + PAD; x += 120) { g.beginPath(); g.moveTo(x, 1540); g.lineTo(x, 1558); g.moveTo(x + 60, 1612); g.lineTo(x + 60, 1628); g.stroke(); } }
  g.fillStyle = pick(p, "#a07850", "#141a2a"); g.fillRect(-PAD, 1628, W + 2 * PAD, 40); // laterite shoulder
  g.fillStyle = pick(p, "#4c4844", "#0a0d16"); g.fillRect(-PAD, 1668, W + 2 * PAD, H); // asphalt
  g.fillStyle = pick(p, "#e8e2d0", "#3a4258"); g.fillRect(-PAD, 1690, W + 2 * PAD, 8);
  g.fillStyle = pick(p, "#d6b890", "#3a3a50"); g.beginPath(); g.ellipse(380, 1790, 120, 22, 0, 0, TAU); g.fill(); // pothole puddle (sky)
}
function duskEdge(g: C2, p: Pal) { // kampung house corner at the left edge, banana tree, street-lamp pole + wires on the right
  const roof = pick(p, "#8a8274", "#141c2e"), wall = pick(p, "#c8b894", "#121a2c");
  g.fillStyle = pick(p, "#3a2e20", "#05080f"); for (const sx of [-40, 60, 150]) g.fillRect(sx, 1250, 14, 180);
  g.fillStyle = wall; g.fillRect(-PAD, 900, 330, 350);
  if (lit(p)) { g.strokeStyle = "rgba(40,28,14,0.5)"; g.lineWidth = 2; for (let y = 910; y < 1250; y += 22) { g.beginPath(); g.moveTo(-PAD, y); g.lineTo(170, y); g.stroke(); } }
  g.fillStyle = roof; g.beginPath(); g.moveTo(-PAD, 760); g.lineTo(230, 900); g.lineTo(-PAD, 920); g.closePath(); g.fill();
  if (lit(p)) { g.strokeStyle = "rgba(30,24,18,0.55)"; g.lineWidth = 2; for (let k = 0; k < 12; k++) { const x = -PAD + k * 32; g.beginPath(); g.moveTo(x, 760 + k * 11.6); g.lineTo(x + 20, 918); g.stroke(); } g.strokeStyle = "rgba(120,60,30,0.4)"; g.lineWidth = 5; for (let k = 0; k < 6; k++) { const x = -100 + k * 50; g.beginPath(); g.moveTo(x, 800 + k * 14); g.lineTo(x + 8, 900); g.stroke(); } }
  g.fillStyle = pick(p, "#2a2016", "#05070c"); g.fillRect(20, 990, 120, 150); // window frame (glass live)
  // street lamp pole on the right edge + arm; power lines across the top
  g.fillStyle = pick(p, "#3a3834", "#05070d"); g.fillRect(1010, 300, 18, 1400); g.beginPath(); g.moveTo(1019, 330); g.quadraticCurveTo(960, 300, 905, 330); g.lineTo(905, 342); g.quadraticCurveTo(960, 314, 1019, 346); g.fill();
  g.fillRect(880, 330, 56, 14);
  g.strokeStyle = pick(p, "#1d1a16", "#03050a"); g.lineWidth = 2.5; for (const [y0, y1, sag] of [[300, 210, 70], [320, 250, 80], [340, 290, 60]] as [number, number, number][]) { g.beginPath(); g.moveTo(1019, y0); g.quadraticCurveTo(500, (y0 + y1) / 2 + sag, -PAD, y1); g.stroke(); }
  g.fillRect(990, 296, 58, 8);
}
const wireY = (x: number, i: number) => { const [y0, y1, sag] = ([[300, 210, 70], [320, 250, 80], [340, 290, 60]] as [number, number, number][])[i]; const q = (1019 - x) / (1019 + PAD), a = 1 - q; return a * a * y0 + 2 * a * q * ((y0 + y1) / 2 + sag) + q * q * y1; };
function drawDusk(c: C2, p: Pal, t: number, L: (d: number) => void) {
  const bz = breeze(t), on = move(t, SENJA - 0.4, SENJA + 1.4, 0, 1), cr = cricketsOn(t);
  L(0.5); cached(c, p, "k_sky", (g) => duskSky(g, p));
  { const sy = move(t, KA, KB, 600, 660), sg = c.createRadialGradient(CHILD[0] + 40, sy, 4, CHILD[0] + 40, sy, 160); sg.addColorStop(0, pick(p, "rgba(255,246,220,0.95)", "rgba(200,150,140,0.7)")); sg.addColorStop(1, "rgba(255,230,190,0)"); c.fillStyle = sg; c.fillRect(CHILD[0] - 160, sy - 160, 400, 320); }
  for (let k = 0; k < 3; k++) { const bx = 120 + ((t - KA) * (18 + 6 * k) + k * 300) % 900, by = 150 + k * 60 + 20 * Math.sin(t * 0.5 + k); bat(c, p, bx, by, 0.9 * on + 0.2, t, k + 7); }
  L(0.7); cached(c, p, "k_back", (g) => duskBack(g, p));
  fogBand(c, p, 960, 110, (lit(p) ? 0.5 : 0.42) * 0.9, t, 19);
  // THE CHILD: still, small, between two palms; at "jangan" it slowly raises one hand
  const beck = settle(t, JANGAN, JANGAN + 1.2, 0, 1, 0.03);
  ghostly(c, 1, (g) => { budak(g, p, CHILD[0], CHILD[1], HBK, p.fig, { dir: -1, idle: { t, seed: 9, amount: 0.05 } }, { t, ghost: 0.7, look: 1, beckon: beck, seed: 9 }); });
  fogBand(c, p, 1050, 60, lit(p) ? 0.3 : 0.26, t, 21);
  L(0.85); cached(c, p, "k_front", (g) => duskFront(g, p));
  // live: fronds drooping from the near crowns at the top, fireflies over the verge, frog at the drain (falls silent with the crickets)
  for (let k = 0; k < 5; k++) frond(c, 100 + k * 220, -240, 520 + 60 * hs(k, 3), Math.PI / 2 + (hs(k, 4) - 0.5) * 1.4 + 0.06 * Math.sin(t * 0.7 + k) * bz, 0.8, 960 + k, pick(p, "#1f190f", "#03060b"), { lw: 5, lf: 0.2 });
  for (let k = 0; k < 10; k++) firefly(c, p, 120 + hs(k, 51) * 860 + 25 * Math.sin(t * 0.4 + k), 1150 + hs(k, 52) * 360 + 18 * Math.sin(t * 0.55 + k * 2), t, k + 40, 0.3 + 0.7 * on);
  frog(c, p, 700, 1548, 1.2, t, 6, cr);
  L(1.1); cached(c, p, "k_edge", (g) => duskEdge(g, p));
  // window light coming on, a curtain breathing in it; swallows on the wires; moths at the street lamp once it is on
  { const gl = c.createLinearGradient(0, 990, 0, 1140); gl.addColorStop(0, pick(p, `rgba(255,214,150,${0.2 + 0.7 * on})`, `rgba(120,100,80,${0.2 + 0.5 * on})`)); gl.addColorStop(1, pick(p, `rgba(230,170,100,${0.2 + 0.6 * on})`, `rgba(90,70,60,${0.2 + 0.4 * on})`)); c.fillStyle = gl; c.fillRect(28, 998, 104, 134);
    c.fillStyle = pick(p, "#2a2016", "#05070c"); for (let k = 0; k < 6; k++) c.fillRect(28, 1006 + k * 22, 104, 6); // louvre blades
    c.fillStyle = pick(p, "rgba(120,60,50,0.75)", "rgba(30,20,30,0.8)"); c.beginPath(); c.moveTo(80, 998); c.quadraticCurveTo(96 + 8 * Math.sin(t * 0.8), 1060, 88 + 10 * Math.sin(t * 0.6), 1132); c.lineTo(132, 1132); c.lineTo(132, 998); c.closePath(); c.fill(); }
  for (let k = 0; k < 5; k++) { const x = 180 + k * 120 + 30 * hs(k, 61), wi = k % 3; perched(c, p, x, wireY(x, wi), 1.1, t, k + 3, k % 2 ? 1 : -1); }
  { const lx = 908, ly = 350, gl = c.createRadialGradient(lx, ly, 2, lx, ly, 60); gl.addColorStop(0, `rgba(255,236,190,${0.9 * on})`); gl.addColorStop(1, "rgba(255,220,170,0)"); c.fillStyle = gl; c.fillRect(lx - 60, ly - 60, 120, 120); c.fillStyle = `rgba(255,246,220,${on})`; c.fillRect(886, 344, 44, 6); }
  for (let k = 0; k < 4; k++) moth(c, p, 908 + 40 * Math.sin(t * 1.2 + k * 1.6), 380 + 30 * Math.sin(t * 1.5 + k), 0.9, t, k + 11);
  fg(c, p, L, () => { c.lineWidth = 10; for (let k = 0; k < 7; k++) { const x = -30 + k * 20; c.beginPath(); c.moveTo(x, H + 40); c.quadraticCurveTo(x + 10, H - 200, x + 50 + 10 * Math.sin(t * 0.8 + k), H - 380 - k * 14); c.stroke(); } }, 8);
}

// ================================================================= shots
const NIGHT_W: RGB = [235, 240, 230];
export const SHOTS_C: Shot[] = [
  {
    name: "water", a: WA, b: WB, dust: 0.45,
    draw: (c, p, _u, t, L) => drawWater(c, p, t, L),
    lights: (_u, t): Light[] => { const bz = breeze(t); return [
      { k: "spot", x: VPW[0], y: VPW[1] - 40, r: 900, i: 0.42, col: NOON },
      { k: "spot", x: 560 + 30 * Math.sin(t * 0.5), y: 820, r: 520, i: 0.3, col: NOON },
      { k: "cone", ox: 300, oy: -220, tx: 430 + 20 * Math.sin(t * 0.3), ty: 1250, w: 110, r: 150, i: 0.24, col: NOON, beam: 0.55 },
      { k: "cone", ox: 860, oy: -220, tx: 760, ty: 1350, w: 90, r: 130, i: 0.2, col: NOON, beam: 0.45 },
      ...[0, 1, 2, 3, 4, 5].map((k): Light => ({ k: "spot", x: [880, 980, 300, 640, 120, 760][k] + 14 * Math.sin(t * 0.7 * bz + k), y: [820, 1120, 1450, 1520, 1180, 600][k] + 8 * Math.sin(t * 0.5 + k), r: [110, 140, 130, 120, 100, 90][k], i: 0.16 + 0.08 * Math.sin(t * 0.9 + k * 2), col: NOON })),
    ]; },
    amb: () => 0.34,
    cam: (_u, t) => ({ z: move(t, WA, WB, 1.06, 1.1) + 0.015 * settle(t, BERI, BERI + 1.2, 0, 1), cx: move(t, WA, WB, 530, 548), cy: move(t, WA, WB, 935, 905), rot: 0 }),
  },
  {
    name: "memory", a: MA, b: MB, tint: "red", dust: 0.3,
    draw: (c, p, _u, t, L) => drawMemory(c, p, t, L),
    lights: (_u, t): Light[] => [
      { k: "spot", x: 780, y: 280, r: 520, i: 0.32, col: MOON },
      { k: "spot", x: 330, y: 1000, r: 560, i: 0.55 * (t < MCUT ? 1 : 0.9), col: MOON },
      { k: "spot", x: prM(memState(t).cd, 0)[0], y: 900, r: 220, i: 0.12, col: MOON },
      { k: "spot", x: 540, y: 1420, r: 520, i: 0.12, col: MOON },
    ],
    amb: (_u, t) => move(t, MA, MB, 0.3, 0.14),
    cam: (_u, t) => t < MCUT ? { z: move(t, MA, MCUT, 1.06, 1.09) + 0.01 * settle(t, TH - 0.2, TH + 0.8, 0, 1), cx: 540, cy: 950, rot: 0 }
      : { z: move(t, MCUT, MB, 1.12, 1.15), cx: move(t, MCUT, MB, 520, 512), cy: move(t, MCUT, MB, 975, 985), rot: 0 },
  },
  {
    name: "route", a: RA, b: RB, dust: 0.35,
    draw: (c, p, _u, t, L) => drawRoute(c, p, t, L),
    lights: (_u, t): Light[] => { const [px, py] = pathAt(penQ(t) * ARC_T); return [
      { k: "spot", x: 540, y: 900, r: 1200, i: 0.22, col: WARM },
      { k: "spot", x: px, y: py, r: 420, i: 0.18 * (1 - ss(TIGA, TIGA + 0.8, t)), col: WARM },
    ]; },
    amb: () => 0.8,
    cam: (_u, t) => ({ z: move(t, RA, TIGA, 1.12, 1.08) - 0.03 * move(t, TIGA, RB, 0, 1), cx: move(t, LALUAN, TIGA, 500, 580) - 40 * move(t, TIGA, RB, 0, 1), cy: move(t, RA, RB, 880, 900), rot: 0 }),
  },
  {
    name: "doubt", a: DA, b: DB, dust: 0.2,
    draw: (c, p, _u, t, L) => drawDoubt(c, p, t, L),
    lights: (_u, t): Light[] => { const T = torchTarget(t); return [
      { k: "spot", x: VPD[0], y: VPD[1] - 20, r: 620, i: move(t, DA, DB, 0.34, 0.2), col: DUSK },
      { k: "cone", ox: 760, oy: 2080, tx: T[0], ty: T[1], w: 150, r: 230, i: 0.95 * flick(t), col: TORCH, beam: 0.9 },
    ]; },
    amb: (_u, t) => move(t, DA, DB, 0.18, 0.1),
    cam: (_u, t) => ({ z: move(t, DA, DB, 1.05, 1.1) + 0.02 * settle(t, KATA, KATA + 1.4, 0, 1), cx: move(t, DA, DB, 560, 520) - 10 * settle(t, KATA, KATA + 1.4, 0, 1), cy: move(t, DA, DB, 930, 900), rot: 0 }),
  },
  {
    name: "dusk", a: KA, b: KB, dust: 0.2,
    draw: (c, p, _u, t, L) => drawDusk(c, p, t, L),
    lights: (_u, t): Light[] => { const on = move(t, SENJA - 0.4, SENJA + 1.4, 0, 1); return [
      { k: "spot", x: CHILD[0], y: 840, r: 720, i: move(t, KA, KB, 0.6, 0.42), col: DUSK },
      { k: "spot", x: 540, y: 300, r: 900, i: 0.2, col: DUSK },
      { k: "spot", x: 908, y: 420, r: 520, i: 0.45 * on, col: WARM },
      { k: "spot", x: 80, y: 1070, r: 220, i: 0.4 * on, col: WARM },
      { k: "spot", x: 560, y: 1600, r: 600, i: 0.12, col: NIGHT_W },
    ]; },
    amb: (_u, t) => move(t, KA, KB, 0.3, 0.17),
    cam: (_u, t) => ({ z: move(t, KA, KB, 1.05, 1.15) + 0.014 * heartPulse(t), cx: move(t, KA, KB, 548, 556), cy: move(t, KA, KB, 930, 880), rot: 0 }),
  },
  {
    name: "end", a: SHOT_RANGE("end")[0], b: SHOT_RANGE("end")[1],
    draw: (c) => { c.fillStyle = "#000"; c.fillRect(-PAD, -PAD, W + 2 * PAD, H + 2 * PAD); },
    lights: () => [], amb: () => 0, cam: () => ({ z: 1.04, cx: 540, cy: 960, rot: 0 }),
  },
];
