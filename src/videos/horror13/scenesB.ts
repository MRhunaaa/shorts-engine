// Horror13 "Ketukan Misteri" shots B: mesej, polis, mergong, jerantut, unknown, question, end (true story, documentary; calm, synced).
// Two passes (dark navy / lit woodcut paper) x light map. Static scenery is painted ONCE per pass into module-level offscreen canvases
// (2 most recent shot groups kept); only living details are drawn per frame. Deterministic: hash() seeds only.
// Times only via CUE / SHOT_RANGE / walkPhase / heartPulse / cricketsOn / mist. People from ./cast (sizes via sizeFor).
// THE KNOCKER IS NEVER DRAWN: no figure, no shadow, no hand at any door. Fear by absence: empty porches, a door that shakes, dust falling.
import { C2, Pal } from "../horror1/paint";
import {
  Shot, Light, Cam, RGB, SHOT_RANGE, CUE, W, H, TORCH, WARM, MOON, PHONE, HEADLAMP,
  TL, move, settle, heartPulse, cricketsOn, flick, mist, win,
} from "./types";
import { lit, fogBand, hash, clamp, lerp, cuts } from "./kit";
import { penduduk, kawan, mak, polis, phoneHands, sizeFor, walkDistance, SidePose } from "./cast";
import * as SA from "./scenesA";

const TAU = Math.PI * 2;
type P2 = [number, number];
type LayerFn = (d: number) => void;
const K = (p: Pal, l: string, d: string) => (lit(p) ? l : d);
const ink = (p: Pal) => (lit(p) ? p.ink : "#04070d");
const hs = (i: number, s = 0) => hash(i * 12.9898 + s * 78.233);
const PAD = 160;
const ADULT = sizeFor("adult", "wide");
const POLICE: RGB = [110, 150, 255], PORCH: RGB = [255, 196, 120], SODIUM: RGB = [255, 176, 96];
/** walk phase synced with the footstep SFX ranges (TL.walks); null outside them (local copy: types.ts has it commented out) */
const walkPhase = (t: number) => { for (const [a, b, per] of TL.walks) if (t >= a - 0.5 && t < b + 0.5) return (2 * Math.PI * (t - a)) / per; return null; };
const FONT = (px: number, wt = 700) => `${wt} ${Math.max(4, Math.round(px))}px "DejaVu Sans", Arial, sans-serif`;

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
function txt(c: C2, s: string, x: number, y: number, px: number, col: string, wt = 700, al: CanvasTextAlign = "left") {
  c.font = FONT(px, wt); c.textAlign = al; c.textBaseline = "middle"; c.fillStyle = col; c.fillText(s, x, y);
}
/** knock pulse: sharp attack, quick decay (0..1) for a knock at time k */
const knockK = (t: number, k: number) => (t < k ? 0 : Math.exp(-(t - k) / 0.12) * (t - k < 0.03 ? (t - k) / 0.03 : 1));
/** three-knock pattern (spacing 0.38 s) starting at k */
const knock3 = (t: number, k: number, n = 3) => { let m = 0; for (let i = 0; i < n; i++) m = Math.max(m, knockK(t, k + i * 0.38)); return m; };

// ================================================================= small living things
function moth(c: C2, p: Pal, x: number, y: number, t: number, seed: number, r = 34) {
  const a = t * (2.2 + hs(seed, 1)) + seed, px = x + Math.cos(a) * r * (0.6 + 0.4 * Math.sin(t * 0.7 + seed)), py = y + Math.sin(a * 1.3) * r * 0.6;
  const fl = Math.abs(Math.sin(t * 38 + seed));
  c.fillStyle = K(p, "#5a4a36", "#c8b490"); c.beginPath(); c.ellipse(px - 3 * fl, py, 4 * fl + 1, 2.4, -0.5, 0, TAU); c.ellipse(px + 3 * fl, py, 4 * fl + 1, 2.4, 0.5, 0, TAU); c.fill();
}
function cat(c: C2, p: Pal, x: number, y: number, s: number, t: number, walk = 0, dir: 1 | -1 = 1) {
  c.save(); c.translate(x, y); c.scale(s * dir, s); c.fillStyle = K(p, "#2a2218", "#03050a");
  c.beginPath(); c.ellipse(0, -14, 22, 9, 0, 0, TAU); c.fill(); c.beginPath(); c.arc(22, -22, 7.5, 0, TAU); c.fill();
  c.beginPath(); c.moveTo(18, -27); c.lineTo(20, -36); c.lineTo(24, -28); c.moveTo(24, -28); c.lineTo(28, -35); c.lineTo(29, -25); c.fill();
  c.strokeStyle = c.fillStyle as string; c.lineWidth = 3.2; c.lineCap = "round";
  const sw = walk ? Math.sin(t * 7) * 5 : 0;
  c.beginPath(); for (const [lx, ph] of [[-15, 0], [-9, 1], [12, 1], [17, 0]] as const) { c.moveTo(lx, -10); c.lineTo(lx + (ph ? sw : -sw), 0); } c.stroke();
  c.lineWidth = 2.6; c.beginPath(); c.moveTo(-20, -16); c.quadraticCurveTo(-36, -22 + 4 * Math.sin(t * 1.3), -34, -40 + 3 * Math.sin(t * 1.1)); c.stroke();
  if (!lit(p)) { c.fillStyle = "rgba(200,230,140,0.9)"; c.beginPath(); c.arc(25, -23, 1.4, 0, TAU); c.fill(); }
  c.restore();
}
function cicak(c: C2, p: Pal, x: number, y: number, s: number, ang: number, t: number) {
  c.save(); c.translate(x, y); c.rotate(ang); c.scale(s, s); c.fillStyle = K(p, "#8a7a5e", "#141c2c"); c.strokeStyle = c.fillStyle as string; c.lineCap = "round";
  c.beginPath(); c.ellipse(0, 0, 11, 3.6, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(13, 0, 4.5, 3, 0, 0, TAU); c.fill();
  c.lineWidth = 2.2; c.beginPath(); c.moveTo(-10, 0); c.quadraticCurveTo(-20, 3 * Math.sin(t * 2), -28, 1); c.stroke();
  c.lineWidth = 1.6; const lg = Math.sin(t * 6) * 2; c.beginPath(); for (const [lx, sg] of [[6, 1], [6, -1], [-6, 1], [-6, -1]] as const) { c.moveTo(lx, 0); c.lineTo(lx + 4 + lg * sg, sg * 7); } c.stroke();
  c.restore();
}
function coilSmoke(c: C2, p: Pal, x: number, y: number, t: number, h = 220) {
  c.strokeStyle = K(p, "rgba(230,224,210,0.35)", "rgba(120,130,150,0.22)"); c.lineWidth = 2;
  for (let k = 0; k < 2; k++) { c.beginPath(); for (let i = 0; i <= 24; i++) { const f = i / 24, yy = y - f * h, xx = x + Math.sin(f * 7 - t * 1.4 + k * 2) * 12 * f + Math.sin(f * 3 + t * 0.4) * 18 * f * f; i ? c.lineTo(xx, yy) : c.moveTo(xx, yy); } c.stroke(); }
}
function stars(g: C2, p: Pal, n: number, y1: number, seed: number) {
  g.fillStyle = K(p, "rgba(255,250,235,0.5)", "rgba(200,215,255,0.55)"); for (let k = 0; k < n; k++) { const r = hs(k, seed + 2) > 0.9 ? 1.8 : 1; g.fillRect(hs(k, seed) * (W + 2 * PAD) - PAD, hs(k, seed + 1) * (y1 + PAD) - PAD, r, r); }
}
function wires(g: C2, p: Pal, y: number, seed: number) {
  g.strokeStyle = K(p, "#2a2418", "#060a12"); g.lineWidth = 1.6;
  for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(-PAD, y + k * 16); g.quadraticCurveTo(W / 2, y + 60 + k * 18 + 20 * hs(k, seed), W + PAD, y + 10 + k * 14); g.stroke(); }
}
function streetLight(g: C2, p: Pal, x: number, yb: number, h: number, d: 1 | -1 = 1) {
  g.strokeStyle = K(p, "#4a4a48", "#0a0f1a"); g.lineWidth = Math.max(3, h * 0.018); g.beginPath(); g.moveTo(x, yb); g.lineTo(x, yb - h); g.quadraticCurveTo(x, yb - h - h * 0.06, x + d * h * 0.16, yb - h - h * 0.05); g.stroke();
  g.fillStyle = K(p, "#5a5a56", "#0d1320"); g.beginPath(); g.ellipse(x + d * h * 0.17, yb - h - h * 0.045, h * 0.05, h * 0.016, 0, 0, TAU); g.fill();
}
function coconut(g: C2, p: Pal, x: number, yb: number, h: number, lean: number, seed: number, col: string) {
  const tx = x + lean * h, ty = yb - h;
  g.strokeStyle = col; g.lineWidth = Math.max(3, h * 0.026); g.beginPath(); g.moveTo(x, yb); g.quadraticCurveTo(x + lean * h * 0.15, yb - h * 0.55, tx, ty); g.stroke();
  for (let k = 0; k < 10; k++) {
    const a = -Math.PI / 2 + (k / 9 - 0.5) * 3.6, len = h * (0.34 + 0.08 * hs(k, seed)), dx = Math.cos(a), dy = Math.sin(a);
    const x2 = tx + dx * len, y2 = ty + dy * len + 0.5 * len, x1 = tx + dx * len * 0.55, y1 = ty + dy * len * 0.55 - len * 0.1;
    g.lineWidth = Math.max(1, h * 0.007); g.beginPath(); g.moveTo(tx, ty); g.quadraticCurveTo(x1, y1, x2, y2); g.stroke();
    g.lineWidth = Math.max(0.7, h * 0.004); g.beginPath();
    for (let i = 2; i < 12; i++) { const q = i / 12, a1 = 1 - q, px = a1 * a1 * tx + 2 * a1 * q * x1 + q * q * x2, py = a1 * a1 * ty + 2 * a1 * q * y1 + q * q * y2, L = len * 0.16 * Math.sin(Math.PI * q); g.moveTo(px, py); g.lineTo(px - L * 0.4, py + L); g.moveTo(px, py); g.lineTo(px + L * 0.4, py + L); }
    g.stroke();
  }
}
function tuft(c: C2, x: number, y: number, h: number, n: number, sway: number, col: string, seed = 0, lw = 2) {
  c.strokeStyle = col; c.lineCap = "round";
  for (let i = 0; i < n; i++) { const hh = h * (0.55 + 0.45 * hs(i, seed)), sp = (hs(i, seed + 1) - 0.5) * 1.1, bx = x + (i - n / 2) * 1.8; c.lineWidth = lw; c.beginPath(); c.moveTo(bx, y); c.quadraticCurveTo(bx + sp * hh * 0.3, y - hh * 0.6, bx + sp * hh * 0.7 + sway * hh, y - hh); c.stroke(); }
}
function fogSheet(c: C2, p: Pal, y0: number, y1: number, a: number) {
  const col = lit(p) ? "214,206,188" : "64,80,108";
  const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, `rgba(${col},0)`); g.addColorStop(0.5, `rgba(${col},${clamp(a)})`); g.addColorStop(1, `rgba(${col},0)`);
  c.fillStyle = g; c.fillRect(-PAD - 300, y0, W + 2 * PAD + 600, y1 - y0);
}

// ================================================================= Kedah terrace kit (front elevation)
type Unit = { x: number; w: number; yb: number; s: number; seed: number };
const UNITS_A: Unit[] = [-420, 160, 740].map((x, i) => ({ x, w: 580, yb: 1040, s: 1, seed: 11 + i }));
const porchLamp = (u: Unit): P2 => [u.x + u.w * 0.47, u.yb - 300 * u.s];
/** one single-storey terrace unit: tiled roof + party walls, plaster wall, grille + wooden door, louvred window with grille, porch light,
 *  car porch columns, Astro dish, house number, shoe rack, potted plants, low fence wall + sliding gate (all static) */
function terraceUnit(g: C2, p: Pal, u: Unit, o: { car?: boolean; bike?: boolean; winLit?: boolean } = {}) {
  const { x, w, yb, s, seed } = u, wallTop = yb - 360 * s, ridge = yb - 560 * s;
  const plaster = K(p, ["#d8ccb0", "#cfc4a8", "#ddd2b8"][seed % 3], ["#121a2c", "#111829", "#141c2f"][seed % 3]);
  // roof
  g.fillStyle = K(p, "#8a4a34", "#0c1120"); g.beginPath(); g.moveTo(x - 10, wallTop + 10); g.lineTo(x + 30, ridge); g.lineTo(x + w - 30, ridge); g.lineTo(x + w + 10, wallTop + 10); g.closePath(); g.fill();
  g.strokeStyle = ink(p); g.lineWidth = 2.5; g.stroke();
  g.strokeStyle = K(p, "rgba(50,20,10,0.5)", "rgba(0,0,0,0.5)"); g.lineWidth = 1.5;
  for (let k = 1; k < 9; k++) { const yy = lerp(ridge, wallTop + 10, k / 9), xi = lerp(x + 30, x - 10, k / 9); g.beginPath(); g.moveTo(xi, yy); g.lineTo(x + w - (xi - x), yy); g.stroke(); }
  for (let k = 1; k < 26; k++) { const f = k / 26; g.beginPath(); g.moveTo(lerp(x + 30, x + w - 30, f), ridge); g.lineTo(lerp(x - 10, x + w + 10, f), wallTop + 10); g.stroke(); }
  // party-wall parapets
  g.fillStyle = plaster; for (const px of [x - 8, x + w - 8]) { g.fillRect(px, ridge - 16, 16, wallTop - ridge + 20); g.strokeStyle = ink(p); g.lineWidth = 2; g.strokeRect(px, ridge - 16, 16, wallTop - ridge + 20); }
  // fascia + wall
  g.fillStyle = K(p, "#e8e0cc", "#1a2236"); g.fillRect(x - 10, wallTop, w + 20, 18);
  g.fillStyle = plaster; g.fillRect(x, wallTop + 18, w, yb - wallTop - 18);
  if (lit(p)) { g.fillStyle = "rgba(90,70,40,0.12)"; for (let k = 0; k < 30; k++) g.fillRect(x + hs(k, seed) * w, wallTop + 30 + hs(k, seed + 1) * 300 * s, 2 + 10 * hs(k, seed + 2), 1.5); } // plaster stains
  g.fillStyle = K(p, "rgba(60,50,30,0.25)", "rgba(0,0,0,0.3)"); g.fillRect(x, yb - 26 * s, w, 26 * s); // damp skirting
  // door: wooden door behind a grille door
  const dx = x + w * 0.56, dw = 110 * s, dh = 230 * s, dy = yb - dh - 8 * s;
  g.fillStyle = K(p, "#6a4a2c", "#0a0e18"); g.fillRect(dx, dy, dw, dh);
  g.strokeStyle = K(p, "#3a2614", "#05070d"); g.lineWidth = 2; for (let k = 0; k < 3; k++) g.strokeRect(dx + 12 * s, dy + 12 * s + k * 70 * s, dw - 24 * s, 58 * s);
  g.strokeStyle = K(p, "#2a2a28", "#070b14"); g.lineWidth = 3.5 * s; g.strokeRect(dx - 4, dy - 4, dw + 8, dh + 4);
  g.lineWidth = 2.4 * s; g.beginPath(); for (let k = 1; k < 7; k++) { g.moveTo(dx + (k / 7) * dw, dy); g.lineTo(dx + (k / 7) * dw, dy + dh); } for (let k = 1; k < 5; k++) { g.moveTo(dx, dy + (k / 5) * dh); g.lineTo(dx + dw, dy + (k / 5) * dh); } g.stroke();
  g.beginPath(); for (let k = 0; k < 4; k++) { const cy = dy + (k + 0.5) * dh / 4.5; g.moveTo(dx + dw / 2 + 18 * s, cy); g.arc(dx + dw / 2, cy, 18 * s, 0, TAU); } g.stroke(); // grille scrolls
  // window with louvres + grille
  const wx = x + w * 0.12, wy = wallTop + 90 * s, ww = 190 * s, wh = 140 * s;
  g.fillStyle = o.winLit ? K(p, "#e8c890", "#3a2c18") : K(p, "#3a3428", "#05080f"); g.fillRect(wx, wy, ww, wh);
  g.strokeStyle = K(p, "#8a8070", "#121a2a"); g.lineWidth = 2; for (let k = 1; k < 9; k++) { g.beginPath(); g.moveTo(wx, wy + (k / 9) * wh); g.lineTo(wx + ww, wy + (k / 9) * wh); g.stroke(); }
  g.strokeStyle = K(p, "#2a2a28", "#070b14"); g.lineWidth = 3; g.strokeRect(wx - 4, wy - 4, ww + 8, wh + 8);
  g.lineWidth = 2.4; g.beginPath(); for (let k = 1; k < 5; k++) { g.moveTo(wx + (k / 5) * ww, wy); g.lineTo(wx + (k / 5) * ww, wy + wh); } g.moveTo(wx, wy + wh / 2); g.lineTo(wx + ww, wy + wh / 2); g.stroke();
  // house number plate + porch lamp fitting + switch box + meter
  g.fillStyle = K(p, "#2a3a5a", "#0a1020"); g.fillRect(dx - 70 * s, dy + 10 * s, 46 * s, 26 * s); txt(g, String(10 + seed * 2), dx - 47 * s, dy + 23 * s, 16 * s, K(p, "#f0ead8", "#3a4460"), 700, "center");
  const [lx, ly] = porchLamp(u); g.fillStyle = K(p, "#e8e4d8", "#2a3040"); g.beginPath(); g.roundRect(lx - 12 * s, ly - 10 * s, 24 * s, 22 * s, 6); g.fill(); g.strokeStyle = ink(p); g.lineWidth = 1.5; g.stroke();
  g.fillStyle = K(p, "#9a968c", "#141a28"); g.fillRect(x + w * 0.92, yb - 200 * s, 26 * s, 36 * s); g.strokeStyle = ink(p); g.strokeRect(x + w * 0.92, yb - 200 * s, 26 * s, 36 * s);
  // Astro dish on the roof edge
  const ax = x + w * (0.2 + 0.5 * hs(seed, 5)), ay = ridge + 70 * s; g.fillStyle = K(p, "#d8d4c8", "#1a2234"); g.beginPath(); g.ellipse(ax, ay, 26 * s, 30 * s, -0.4, 0, TAU); g.fill(); g.strokeStyle = ink(p); g.lineWidth = 1.5; g.stroke();
  g.beginPath(); g.moveTo(ax, ay); g.lineTo(ax + 26 * s, ay + 14 * s); g.moveTo(ax, ay + 28 * s); g.lineTo(ax, ay + 60 * s); g.stroke();
  // porch columns + porch slab shadow
  g.fillStyle = K(p, "#c8bea4", "#0f1626"); for (const cx of [x + 14, x + w - 34]) { g.fillRect(cx, wallTop + 18, 20 * s, yb - wallTop - 18); g.strokeStyle = ink(p); g.lineWidth = 1.5; g.strokeRect(cx, wallTop + 18, 20 * s, yb - wallTop - 18); }
  // shoe rack + shoes by the door
  g.fillStyle = K(p, "#7a6648", "#0b101c"); g.fillRect(dx + dw + 14 * s, yb - 70 * s, 70 * s, 60 * s);
  for (let k = 0; k < 6; k++) { g.fillStyle = K(p, ["#3a4a6a", "#8a3a2a", "#2a2a2a", "#c8b070"][k % 4], "#070b14"); g.beginPath(); g.ellipse(dx + dw + 26 * s + (k % 3) * 22 * s, yb - 52 * s + Math.floor(k / 3) * 26 * s, 9 * s, 4 * s, 0, 0, TAU); g.fill(); }
  // car (Myvi rear) or motorbike in the porch
  if (o.car) {
    const cx = x + w * 0.3, cy = yb - 6; g.fillStyle = K(p, ["#b8b8b4", "#8a2a24", "#2a3a5a"][seed % 3], "#0b1020");
    g.beginPath(); g.moveTo(cx - 120 * s, cy - 30 * s); g.lineTo(cx - 116 * s, cy - 120 * s); g.quadraticCurveTo(cx - 100 * s, cy - 200 * s, cx - 60 * s, cy - 206 * s); g.lineTo(cx + 60 * s, cy - 206 * s); g.quadraticCurveTo(cx + 100 * s, cy - 200 * s, cx + 116 * s, cy - 120 * s); g.lineTo(cx + 120 * s, cy - 30 * s); g.closePath(); g.fill(); g.strokeStyle = ink(p); g.lineWidth = 2; g.stroke();
    g.fillStyle = K(p, "#2a3240", "#04070d"); g.beginPath(); g.moveTo(cx - 92 * s, cy - 130 * s); g.lineTo(cx - 80 * s, cy - 190 * s); g.lineTo(cx + 80 * s, cy - 190 * s); g.lineTo(cx + 92 * s, cy - 130 * s); g.closePath(); g.fill();
    g.fillStyle = K(p, "#a83a2a", "#2a0e14"); g.fillRect(cx - 112 * s, cy - 112 * s, 34 * s, 16 * s); g.fillRect(cx + 78 * s, cy - 112 * s, 34 * s, 16 * s);
    g.fillStyle = K(p, "#f0ece0", "#2a3040"); g.fillRect(cx - 40 * s, cy - 80 * s, 80 * s, 22 * s); g.fillStyle = K(p, "#1a1a1a", "#03050a"); g.fillRect(cx - 120 * s, cy - 36 * s, 240 * s, 14 * s);
    for (const wx2 of [cx - 96 * s, cx + 72 * s]) g.fillRect(wx2, cy - 22 * s, 26 * s, 22 * s);
  }
  if (o.bike) {
    const bx = x + w * 0.36, by = yb - 4; g.strokeStyle = K(p, "#2a2a2a", "#04070d"); g.lineWidth = 4 * s; g.fillStyle = K(p, "#3a5a8a", "#0a1020");
    for (const ox of [-46, 50]) { g.beginPath(); g.arc(bx + ox * s, by - 22 * s, 21 * s, 0, TAU); g.stroke(); }
    g.beginPath(); g.moveTo(bx - 40 * s, by - 40 * s); g.quadraticCurveTo(bx, by - 30 * s, bx + 30 * s, by - 60 * s); g.lineTo(bx + 44 * s, by - 90 * s); g.lineTo(bx + 34 * s, by - 96 * s); g.lineTo(bx + 50 * s, by - 22 * s); g.stroke();
    g.beginPath(); g.ellipse(bx - 22 * s, by - 52 * s, 30 * s, 10 * s, 0, 0, TAU); g.fill();
  }
  // potted plants + fence wall + sliding gate (fence line at yb + 40)
  const fy = yb + 40 * s;
  for (let k = 0; k < 3; k++) { const px = x + w * (0.08 + 0.1 * k), py = yb - 2; g.fillStyle = K(p, "#9a5a3a", "#0d1424"); g.beginPath(); g.moveTo(px - 16 * s, py - 30 * s); g.lineTo(px + 16 * s, py - 30 * s); g.lineTo(px + 11 * s, py); g.lineTo(px - 11 * s, py); g.fill();
    g.strokeStyle = K(p, "#3e5a2a", "#071020"); g.lineWidth = 3; for (let j = 0; j < 6; j++) { const a = -Math.PI / 2 + (j / 5 - 0.5) * 2; g.beginPath(); g.moveTo(px, py - 30 * s); g.quadraticCurveTo(px + Math.cos(a) * 20 * s, py - 50 * s, px + Math.cos(a) * 34 * s, py - 30 * s - Math.abs(Math.sin(a)) * 40 * s); g.stroke(); } }
  g.fillStyle = K(p, "#bcb29a", "#0e1524"); g.fillRect(x, fy - 70 * s, w * 0.2, 70 * s); g.fillRect(x + w * 0.8, fy - 70 * s, w * 0.2, 70 * s); g.strokeStyle = ink(p); g.lineWidth = 2; g.strokeRect(x, fy - 70 * s, w * 0.2, 70 * s); g.strokeRect(x + w * 0.8, fy - 70 * s, w * 0.2, 70 * s);
  g.strokeStyle = K(p, "#2a2a28", "#080c16"); g.lineWidth = 3.5 * s; g.beginPath(); g.moveTo(x + w * 0.2, fy - 130 * s); g.lineTo(x + w * 0.8, fy - 130 * s); g.moveTo(x + w * 0.2, fy - 8 * s); g.lineTo(x + w * 0.8, fy - 8 * s); g.stroke();
  g.lineWidth = 2.6 * s; g.beginPath(); for (let k = 0; k <= 18; k++) { const gx = x + w * 0.2 + (k / 18) * w * 0.6; g.moveTo(gx, fy - 130 * s); g.lineTo(gx, fy - 8 * s); } g.stroke();
  g.fillStyle = K(p, "#2a2a28", "#080c16"); g.fillRect(x + w * 0.49, fy - 80 * s, 14 * s, 30 * s); // latch + padlock
  g.fillStyle = K(p, "#b8963a", "#2a2414"); g.fillRect(x + w * 0.5, fy - 58 * s, 12 * s, 14 * s);
}
/** asphalt road with lane marks, roadside drain with grating, kerb */
function road(g: C2, p: Pal, y0: number, y1: number, seed: number) {
  g.fillStyle = K(p, "#a8a498", "#141b2a"); g.fillRect(-PAD, y0, W + 2 * PAD, 28); g.strokeStyle = ink(p); g.lineWidth = 2; g.strokeRect(-PAD, y0, W + 2 * PAD, 28); // kerb / drain cover
  g.fillStyle = K(p, "#3a3a38", "#05080f"); for (let k = 0; k < 40; k++) g.fillRect(-PAD + k * 40, y0 + 8, 26, 12); // drain grating slots
  const asp = g.createLinearGradient(0, y0 + 28, 0, y1); asp.addColorStop(0, K(p, "#6e6a62", "#0b111e")); asp.addColorStop(1, K(p, "#5a5650", "#080d18")); g.fillStyle = asp; g.fillRect(-PAD, y0 + 28, W + 2 * PAD, y1 - y0 - 28);
  g.fillStyle = K(p, "rgba(30,28,24,0.3)", "rgba(0,0,0,0.25)"); for (let k = 0; k < 500; k++) g.fillRect(hs(k, seed) * (W + 2 * PAD) - PAD, y0 + 30 + hs(k, seed + 1) * (y1 - y0 - 30), 3, 2);
  g.fillStyle = K(p, "#e8e0c4", "#2a3248"); const my = (y0 + y1) / 2 + 30; for (let k = 0; k < 9; k++) g.fillRect(-PAD + k * 180, my, 100, 8);
  g.strokeStyle = K(p, "rgba(40,36,30,0.5)", "rgba(0,0,0,0.5)"); g.lineWidth = 1.5; for (let k = 0; k < 5; k++) { let cx = hs(k, seed + 4) * W, cy = y0 + 60 + hs(k, seed + 5) * (y1 - y0 - 80); g.beginPath(); g.moveTo(cx, cy); for (let j = 0; j < 5; j++) { cx += 30 + 20 * hs(j, k); cy += (hs(j, k + 9) - 0.5) * 16; g.lineTo(cx, cy); } g.stroke(); } // cracks
}
/** police patrol car, side view facing -x (driving left). (x,y) = ground under the car centre; s = scale (car length ≈ 760 s) */
function patrolCar(c: C2, p: Pal, x: number, y: number, s: number, t: number, spin: number) {
  c.save(); c.translate(x, y); c.scale(s, s);
  c.fillStyle = K(p, "rgba(30,20,10,0.4)", "rgba(0,0,0,0.55)"); c.beginPath(); c.ellipse(0, 4, 400, 20, 0, 0, TAU); c.fill();
  c.fillStyle = K(p, "#ecebe4", "#1a2134"); c.beginPath();
  c.moveTo(-380, -60); c.quadraticCurveTo(-392, -120, -360, -140); c.lineTo(-230, -160); c.quadraticCurveTo(-160, -250, -80, -258); c.lineTo(120, -258); c.quadraticCurveTo(190, -250, 250, -160); c.lineTo(360, -150); c.quadraticCurveTo(392, -130, 386, -60); c.closePath(); c.fill();
  c.strokeStyle = ink(p); c.lineWidth = 4; c.stroke();
  c.fillStyle = K(p, "#1e3a8a", "#0a1430"); c.beginPath(); c.moveTo(-386, -112); c.lineTo(388, -102); c.lineTo(388, -74); c.lineTo(-388, -84); c.closePath(); c.fill(); // blue band
  c.fillStyle = K(p, "#2a3240", "#05080f"); c.beginPath(); c.moveTo(-210, -162); c.quadraticCurveTo(-150, -236, -84, -240); c.lineTo(10, -240); c.lineTo(10, -162); c.closePath(); c.fill();
  c.beginPath(); c.moveTo(24, -162); c.lineTo(24, -240); c.lineTo(116, -240); c.quadraticCurveTo(176, -232, 228, -162); c.closePath(); c.fill();
  if (lit(p)) { c.strokeStyle = "rgba(255,252,240,0.45)"; c.lineWidth = 3; c.beginPath(); c.moveTo(-150, -200); c.lineTo(-120, -168); c.moveTo(60, -230); c.lineTo(90, -170); c.stroke(); }
  c.strokeStyle = ink(p); c.lineWidth = 2.5; c.beginPath(); c.moveTo(16, -258); c.lineTo(16, -60); c.moveTo(-200, -150); c.lineTo(-190, -60); c.moveTo(232, -150); c.lineTo(226, -60); c.stroke(); // door seams
  c.fillStyle = ink(p); c.fillRect(-60, -142, 30, 7); c.fillRect(150, -140, 30, 7); // handles
  c.font = FONT(46, 800); c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = K(p, "#f2efe4", "#5a6a98"); c.fillText("POLIS", -10, -93);
  c.fillStyle = K(p, "#f6f0d8", "#c8d0e8"); c.beginPath(); c.ellipse(-372, -118, 12, 16, 0, 0, TAU); c.fill(); // headlight
  c.fillStyle = K(p, "#b02a20", "#4a1418"); c.fillRect(372, -128, 12, 26); // tail lamp
  // light bar (blue / red), calm alternation
  const ph = Math.sin(t * 5.2); c.fillStyle = K(p, "#2a2a2e", "#05080f"); c.fillRect(-90, -276, 190, 18);
  c.fillStyle = K(p, ph > 0 ? "#8ab0ff" : "#34488a", ph > 0 ? "#7aa0ff" : "#141c3a"); c.fillRect(-86, -290, 86, 20);
  c.fillStyle = K(p, ph > 0 ? "#8a2a24" : "#ff7a6a", ph > 0 ? "#2a1014" : "#ff5a4a"); c.fillRect(6, -290, 86, 20);
  c.fillStyle = K(p, "#2a2a2a", "#03050a"); c.fillRect(300, -52, 40, 6); // exhaust
  for (const wx of [-250, 250]) {
    c.fillStyle = K(p, "#1a1a1e", "#03050a"); c.beginPath(); c.arc(wx, -54, 56, 0, TAU); c.fill();
    c.fillStyle = K(p, "#9a9a94", "#1a2030"); c.beginPath(); c.arc(wx, -54, 30, 0, TAU); c.fill();
    c.strokeStyle = K(p, "#5a5a56", "#0a0f1a"); c.lineWidth = 4; c.beginPath(); for (let k = 0; k < 5; k++) { const a = spin + (k / 5) * TAU; c.moveTo(wx, -54); c.lineTo(wx + Math.cos(a) * 28, -54 + Math.sin(a) * 28); } c.stroke();
  }
  c.restore();
}

// =================================================================================================
// 1. MESEJ (22.25-25.65): phoneHands in a dim living room after midnight; a WhatsApp-style group chat receives the chain message
//    "JANGAN BUKA PINTU" (dimajukan berkali-kali), notifications pile up; at [jangan] push in on the warning line.
const [MEA, MEB] = SHOT_RANGE("mesej");
const M_ME = CUE("mesej"), M_JA = CUE("jangan");
const MPH = { cx: 540, cy: 990, s: 960, tilt: -0.035, seed: 3 };
function roomBack(g: C2, p: Pal) {
  g.fillStyle = K(p, "#6a5e4a", "#070b15"); g.fillRect(-PAD, -PAD, W + 2 * PAD, H + 2 * PAD); // wall
  g.fillStyle = K(p, "rgba(40,30,20,0.12)", "rgba(0,0,0,0.2)"); for (let k = 0; k < 18; k++) g.fillRect(-PAD + k * 90, -PAD, 2, H + 2 * PAD); // wallpaper stripes
  // window with curtains, porch light glowing through
  g.fillStyle = K(p, "#c8a870", "#2a2216"); g.fillRect(620, 300, 420, 520);
  g.fillStyle = K(p, "#8a5a4a", "#120e18"); for (let k = 0; k < 7; k++) { g.beginPath(); g.moveTo(600 + k * 28, 280); g.quadraticCurveTo(630 + k * 26 + 10 * Math.sin(k), 560, 610 + k * 30, 840); g.lineTo(640 + k * 30, 840); g.quadraticCurveTo(650 + k * 26, 560, 628 + k * 28, 280); g.fill(); }
  for (let k = 0; k < 6; k++) { g.beginPath(); g.moveTo(1040 - k * 26, 280); g.quadraticCurveTo(1010 - k * 24, 560, 1050 - k * 28, 840); g.lineTo(1070 - k * 28, 840); g.quadraticCurveTo(1030 - k * 24, 560, 1060 - k * 26, 280); g.fill(); }
  g.fillStyle = K(p, "#4a3a2a", "#05080f"); g.fillRect(580, 270, 500, 14); // curtain rail
  // wall clock (hands drawn live), family photos, Quran shelf, calendar
  g.fillStyle = K(p, "#efe8d8", "#1a2032"); g.beginPath(); g.arc(250, 330, 70, 0, TAU); g.fill(); g.strokeStyle = ink(p); g.lineWidth = 6; g.stroke();
  for (let k = 0; k < 12; k++) { const a = (k / 12) * TAU; g.lineWidth = k % 3 ? 2 : 4; g.beginPath(); g.moveTo(250 + Math.cos(a) * 56, 330 + Math.sin(a) * 56); g.lineTo(250 + Math.cos(a) * 64, 330 + Math.sin(a) * 64); g.stroke(); }
  for (const [fx, fy, fw, fh] of [[80, 470, 110, 140], [220, 500, 150, 110], [390, 460, 100, 130]] as const) { g.fillStyle = K(p, "#5a3a22", "#0a0e18"); g.fillRect(fx, fy, fw, fh); g.fillStyle = K(p, "#b8a888", "#121a2a"); g.fillRect(fx + 10, fy + 10, fw - 20, fh - 20); g.fillStyle = K(p, "#7a6a50", "#0d1322"); g.beginPath(); g.arc(fx + fw / 2, fy + fh * 0.45, fw * 0.16, 0, TAU); g.fill(); g.fillRect(fx + fw * 0.3, fy + fh * 0.6, fw * 0.4, fh * 0.3); }
  g.fillStyle = K(p, "#5a3a22", "#0a0e18"); g.fillRect(60, 700, 420, 18); for (let k = 0; k < 9; k++) { g.fillStyle = K(p, ["#2a5a3a", "#7a2a22", "#2a3a6a", "#c8a050"][k % 4], "#0d1424"); g.fillRect(80 + k * 40, 600 + (k % 3) * 8, 30, 100 - (k % 3) * 8); }
  // sofa back + cushions at the bottom, TV cabinet glow area right
  g.fillStyle = K(p, "#5a4030", "#05080f"); g.beginPath(); g.roundRect(-100, 1300, 900, 500, 60); g.fill();
  g.fillStyle = K(p, "#7a5a3a", "#0a0f1a"); for (let k = 0; k < 3; k++) { g.beginPath(); g.roundRect(-60 + k * 280, 1240, 250, 200, 50); g.fill(); }
  g.fillStyle = K(p, "#2a2420", "#03050a"); g.fillRect(820, 1000, 400, 500); g.fillStyle = K(p, "#1a2030", "#0a1428"); g.fillRect(840, 760, 360, 220); // TV
  // prayer mat folded on the shelf edge
  g.fillStyle = K(p, "#7a2a2a", "#140c16"); g.fillRect(500, 1100, 200, 40);
}
/** WhatsApp-like group chat. Screen space (x0,y0,w,h). Emissive: drawn only in the dark pass (lit pass gets black). */
function chatScreen(c: C2, x0: number, y0: number, w: number, h: number, t: number) {
  const px = (k: number) => h * k;
  c.fillStyle = "#e9e1d6"; c.fillRect(x0, y0, w, h);
  c.strokeStyle = "rgba(196,184,170,0.55)"; c.lineWidth = 1; for (let i = 0; i < 30; i++) { const qx = x0 + hs(i, 31) * w, qy = y0 + hs(i, 32) * h; c.beginPath(); c.arc(qx, qy, px(0.007), 0, TAU); c.stroke(); }
  // header
  c.fillStyle = "#1f3b36"; c.fillRect(x0, y0, w, px(0.115));
  txt(c, "00:41", x0 + w * 0.07, y0 + px(0.025), px(0.018), "#f2f4f2", 600);
  for (let i = 0; i < 4; i++) { const bh = px(0.006 + i * 0.003); c.fillStyle = "#f2f4f2"; c.fillRect(x0 + w * 0.72 + i * w * 0.026, y0 + px(0.03) - bh, w * 0.016, bh); }
  c.strokeStyle = "#f2f4f2"; c.lineWidth = 1.2; c.strokeRect(x0 + w * 0.85, y0 + px(0.019), w * 0.075, px(0.013)); c.fillStyle = "#f2f4f2"; c.fillRect(x0 + w * 0.855, y0 + px(0.021), w * 0.04, px(0.009));
  txt(c, "‹", x0 + w * 0.05, y0 + px(0.075), px(0.045), "#f2f4f2", 400);
  c.fillStyle = "#6a8a7e"; c.beginPath(); c.arc(x0 + w * 0.17, y0 + px(0.075), px(0.021), 0, TAU); c.fill();
  c.fillStyle = "#e8efe8"; for (const [ox, oy] of [[-0.008, -0.004], [0.008, -0.004]] as const) { c.beginPath(); c.arc(x0 + w * 0.17 + px(ox), y0 + px(0.072 + oy), px(0.006), 0, TAU); c.fill(); }
  txt(c, "Jiran Taman Kita", x0 + w * 0.25, y0 + px(0.066), px(0.022), "#f4f6f4", 700);
  const typing = Math.floor(t * 2.2) % 4;
  txt(c, "Kak Ros sedang menaip" + ".".repeat(typing), x0 + w * 0.25, y0 + px(0.091), px(0.0145), "#b8d8c8", 500);
  // date chip
  c.fillStyle = "#dceff6"; c.beginPath(); c.roundRect(x0 + w * 0.36, y0 + px(0.13), w * 0.28, px(0.026), px(0.008)); c.fill(); txt(c, "HARI INI", x0 + w * 0.5, y0 + px(0.143), px(0.014), "#56656e", 700, "center");
  const bub = (bx: number, by: number, bw: number, bh: number, out: boolean) => { c.fillStyle = out ? "#d9fdd3" : "#ffffff"; c.beginPath(); c.roundRect(bx, by, bw, bh, px(0.012)); c.fill(); c.fillStyle = "rgba(0,0,0,0.06)"; c.fillRect(bx + px(0.006), by + bh, bw - px(0.012), 1.5); };
  // 1) incoming small message
  const a1 = move(t, MEA, MEA + 0.25, 0, 1);
  if (a1 > 0) { c.globalAlpha = a1; bub(x0 + w * 0.04, y0 + px(0.165), w * 0.74, px(0.07), false); txt(c, "Abang Din", x0 + w * 0.07, y0 + px(0.183), px(0.015), "#c2185b", 700);
    txt(c, "Semalam rumah aku pun kena ketuk...", x0 + w * 0.07, y0 + px(0.21), px(0.0165), "#111b21", 500); txt(c, "00:36", x0 + w * 0.74, y0 + px(0.224), px(0.012), "#8696a0", 500, "right"); c.globalAlpha = 1; }
  // 2) the forwarded chain message (arrives at [mesej] with a soft pop)
  const a2 = move(t, M_ME + 0.05, M_ME + 0.4, 0, 1), pop = settle(t, M_ME + 0.05, M_ME + 0.55, 0.9, 1, 0.12);
  if (a2 > 0) {
    const bx = x0 + w * 0.04, by = y0 + px(0.25), bw = w * 0.9, bh = px(0.36);
    c.save(); c.globalAlpha = a2; c.translate(bx, by); c.scale(pop, pop); c.translate(-bx, -by);
    bub(bx, by, bw, bh, false);
    txt(c, "Pak Mat", bx + w * 0.03, by + px(0.02), px(0.015), "#1e7a4a", 700);
    c.strokeStyle = "#8696a0"; c.lineWidth = 1.4; c.beginPath(); c.moveTo(bx + w * 0.03, by + px(0.048)); c.lineTo(bx + w * 0.06, by + px(0.038)); c.lineTo(bx + w * 0.06, by + px(0.046)); c.moveTo(bx + w * 0.055, by + px(0.034)); c.lineTo(bx + w * 0.062, by + px(0.038)); c.lineTo(bx + w * 0.055, by + px(0.042)); c.stroke();
    c.font = FONT(px(0.0135), 400); c.save(); c.font = `italic 400 ${Math.round(px(0.0135))}px "DejaVu Sans", Arial, sans-serif`; c.fillStyle = "#8696a0"; c.textAlign = "left"; c.textBaseline = "middle"; c.fillText("Dimajukan berkali-kali", bx + w * 0.075, by + px(0.042)); c.restore();
    const L1 = px(0.0175), lx = bx + w * 0.03; let ly = by + px(0.075);
    const lines: [string, string, number][] = [
      ["PERHATIAN SEMUA!!", "#111b21", 800], ["Kalau dengar pintu, tingkap atau", "#111b21", 500], ["pagar rumah diketuk lepas tengah", "#111b21", 500],
      ["malam, tapi tiada sesiapa di luar...", "#111b21", 500], ["", "", 0], ["JANGAN BUKA PINTU.", "#c62828", 800], ["Jangan jawab. Jangan intai.", "#111b21", 500],
      ["Sebarkan kepada keluarga & jiran.", "#111b21", 500],
    ];
    for (const [s, col, wt] of lines) {
      if (s) {
        if (s.startsWith("JANGAN BUKA")) { const hk = win(t, M_JA - 0.1, MEB + 1, 0.3); if (hk > 0) { c.fillStyle = `rgba(255,214,90,${(0.55 * hk).toFixed(3)})`; c.fillRect(lx - 4, ly - L1 * 0.95, w * 0.62 * move(t, M_JA - 0.1, M_JA + 0.35, 0, 1), L1 * 1.9); } }
        txt(c, s, lx, ly, s.startsWith("JANGAN BUKA") ? px(0.023) : px(0.0172), col, wt);
      }
      ly += s.startsWith("JANGAN BUKA") ? L1 * 2.3 : s ? L1 * 1.85 : L1 * 0.8;
    }
    txt(c, "00:39", bx + bw - w * 0.03, by + bh - px(0.016), px(0.012), "#8696a0", 500, "right");
    c.restore();
  }
  // 3) reactions: two short replies
  const a3 = move(t, M_ME + 1.0, M_ME + 1.25, 0, 1);
  if (a3 > 0) { c.globalAlpha = a3; bub(x0 + w * 0.04, y0 + px(0.625), w * 0.5, px(0.05), false); txt(c, "betul ke ni??", x0 + w * 0.07, y0 + px(0.65), px(0.0165), "#111b21", 500); c.globalAlpha = 1; }
  const a4 = move(t, M_ME + 1.6, M_ME + 1.85, 0, 1);
  if (a4 > 0) { c.globalAlpha = a4; bub(x0 + w * 0.36, y0 + px(0.69), w * 0.6, px(0.05), true); txt(c, "Kunci pintu elok-elok", x0 + w * 0.39, y0 + px(0.715), px(0.0165), "#111b21", 500);
    c.strokeStyle = "#34b7f1"; c.lineWidth = 1.6; c.beginPath(); for (const o2 of [0, w * 0.022]) { const kx = x0 + w * 0.88 + o2, ky = y0 + px(0.722); c.moveTo(kx, ky); c.lineTo(kx + w * 0.01, ky + px(0.006)); c.lineTo(kx + w * 0.03, ky - px(0.007)); } c.stroke(); c.globalAlpha = 1; }
  // unread pill + input bar
  const unread = Math.floor(12 + Math.max(0, t - MEA) * 23);
  c.fillStyle = "#25d366"; c.beginPath(); c.roundRect(x0 + w * 0.3, y0 + px(0.775), w * 0.4, px(0.032), px(0.016)); c.fill(); txt(c, `${unread} mesej belum dibaca`, x0 + w * 0.5, y0 + px(0.791), px(0.0135), "#ffffff", 700, "center");
  c.fillStyle = "#ffffff"; c.beginPath(); c.roundRect(x0 + w * 0.03, y0 + px(0.9), w * 0.76, px(0.055), px(0.027)); c.fill(); txt(c, "Mesej", x0 + w * 0.12, y0 + px(0.928), px(0.017), "#8696a0", 500);
  c.fillStyle = "#00a884"; c.beginPath(); c.arc(x0 + w * 0.89, y0 + px(0.928), px(0.027), 0, TAU); c.fill();
  c.fillStyle = "#ffffff"; c.beginPath(); c.roundRect(x0 + w * 0.88, y0 + px(0.913), w * 0.022, px(0.02), px(0.006)); c.fill(); c.fillRect(x0 + w * 0.889, y0 + px(0.933), w * 0.004, px(0.008));
  // notification banners sliding in from the top (two, staggered)
  const ban = (t0: number, title: string, body: string) => {
    const q = t - t0; if (q < 0 || q > 1.9) return; const e = q < 0.3 ? move(q, 0, 0.3, 0, 1) : q > 1.6 ? move(q, 1.6, 1.9, 1, 0) : 1;
    const ny = y0 - px(0.08) + e * px(0.1); c.fillStyle = "rgba(40,42,46,0.96)"; c.beginPath(); c.roundRect(x0 + w * 0.04, ny, w * 0.92, px(0.07), px(0.016)); c.fill();
    c.fillStyle = "#25d366"; c.beginPath(); c.roundRect(x0 + w * 0.08, ny + px(0.017), px(0.036), px(0.036), px(0.008)); c.fill();
    txt(c, title, x0 + w * 0.22, ny + px(0.025), px(0.0145), "#ffffff", 700); txt(c, body, x0 + w * 0.22, ny + px(0.048), px(0.0145), "#d8dadc", 500);
  };
  ban(MEA + 0.15, "Grup Keluarga", "Dah baca pasal ketukan tu?"); ban(M_ME + 1.75, "Kak Ani (3)", "Malam ni jangan keluar ya...");
}
function phoneTransform(c: C2, t: number) { const s = MPH.s; c.translate(MPH.cx, MPH.cy + 0.006 * s * Math.sin(t * 1.6 + MPH.seed)); c.rotate(MPH.tilt + 0.012 * Math.sin(t * 0.7 + MPH.seed)); }
function drawMesej(c: C2, p: Pal, _u: number, t: number, L: LayerFn) {
  L(0.5); full(c, p, "me:room", (g) => { g.filter = "blur(7px)"; roomBack(g, p); g.filter = "none"; });
  // living details (out of focus): clock hands, ceiling fan shadow, TV flicker, coil smoke, cicak on the wall, moth at the window
  c.save(); c.filter = "blur(3px)";
  const mins = 41 + (t - MEA) / 60, ha = ((mins / 60) / 12) * TAU - Math.PI / 2 + 0 * TAU, ma = (mins / 60) * TAU - Math.PI / 2, sa = ((t * 1) % 60) / 60 * TAU - Math.PI / 2;
  c.strokeStyle = ink(p); c.lineWidth = 6; c.beginPath(); c.moveTo(250, 330); c.lineTo(250 + Math.cos(ha) * 34, 330 + Math.sin(ha) * 34); c.moveTo(250, 330); c.lineTo(250 + Math.cos(ma) * 52, 330 + Math.sin(ma) * 52); c.stroke();
  c.strokeStyle = K(p, "#a82a20", "#5a2020"); c.lineWidth = 2; c.beginPath(); c.moveTo(250, 330); c.lineTo(250 + Math.cos(sa) * 58, 330 + Math.sin(sa) * 58); c.stroke();
  cicak(c, p, 470 + 40 * Math.sin(t * 0.3), 250 + 10 * Math.sin(t * 0.5), 1.8, 0.4, t);
  coilSmoke(c, p, 560, 1180, t, 300);
  for (let k = 0; k < 2; k++) moth(c, p, 830, 520, t, 40 + k, 60);
  const fa = t * 9; c.fillStyle = K(p, "rgba(30,24,16,0.18)", "rgba(0,0,0,0.25)"); for (let k = 0; k < 3; k++) { const a = fa + (k / 3) * TAU; c.beginPath(); c.ellipse(540 + Math.cos(a) * 220, 60 + Math.sin(a) * 40, 160, 26, a, 0, TAU); c.fill(); } // fan blade shadows
  c.restore(); c.filter = "none";
  const tv = 0.4 + 0.25 * Math.sin(t * 3.1) + 0.15 * Math.sin(t * 7.3 + 1); glow(c, p, 1020, 870, 300, "140,170,255", 0.25 * tv);
  glow(c, p, 830, 560, 260, "255,190,120", 0.22);
  // the phone (cast) + our chat screen on top + thumbs redrawn over the screen
  L(1);
  phoneHands(c, p, MPH.cx, MPH.cy, MPH.s, { t, screen: "off", glow: 0, tilt: MPH.tilt, seed: MPH.seed });
  const s = MPH.s, PW = 0.47 * s, sx0 = -PW / 2 + s * 0.018, sy0 = -s / 2 + s * 0.018, sw = PW - s * 0.036, sh = s - s * 0.036;
  c.save(); phoneTransform(c, t); c.beginPath(); c.roundRect(sx0, sy0, sw, sh, s * 0.056); c.clip();
  if (lit(p)) { c.fillStyle = "#000"; c.fillRect(sx0, sy0, sw, sh); } else chatScreen(c, sx0, sy0, sw, sh, t);
  c.restore();
  // thumbs: left resting on the edge, right scrolling slowly then stopping under the warning (in phone space)
  c.save(); phoneTransform(c, t); c.lineCap = "round";
  const scroll = move(t, M_ME + 0.5, M_JA - 0.2, 0, 1), tip: P2 = [PW * (0.12 - 0.05 * scroll), s * (0.36 - 0.1 * Math.sin(scroll * Math.PI))];
  const thumb = (base: P2, tp: P2) => { c.strokeStyle = p.fig; c.lineWidth = s * 0.08; c.beginPath(); c.moveTo(base[0], base[1]); c.quadraticCurveTo(lerp(base[0], tp[0], 0.5) + s * 0.03, lerp(base[1], tp[1], 0.5) + s * 0.03, tp[0], tp[1]); c.stroke();
    c.lineWidth = s * 0.062; c.beginPath(); c.moveTo(lerp(base[0], tp[0], 0.6), lerp(base[1], tp[1], 0.6)); c.lineTo(tp[0], tp[1]); c.stroke();
    c.strokeStyle = K(p, "rgba(228,212,178,0.6)", "rgba(84,104,142,0.3)"); c.lineWidth = 1.5; c.beginPath(); c.arc(tp[0], tp[1] + s * 0.005, s * 0.03, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); };
  thumb([-PW * 0.52, s * 0.44], [-PW * 0.33, s * 0.34 + 0.004 * s * Math.sin(t * 0.9)]); thumb([PW * 0.52, s * 0.46], tip);
  c.restore();
  // screen light spilling on the thumbs / fingers
  glow(c, p, MPH.cx, MPH.cy, 520, "170,205,255", 0.16);
  // soft foreground: blurred cushion corner bottom-left
  L(1.6); c.save(); c.filter = "blur(10px)"; c.fillStyle = K(p, "#3a2a1e", "#020409"); c.beginPath(); c.ellipse(-40, 1820, 260, 150, 0.3, 0, TAU); c.fill(); c.restore(); c.filter = "none";
}
const mesejLights = (_u: number, t: number): Light[] => [spot(MPH.cx, MPH.cy - 80, 560, 0.55, PHONE), spot(830, 560, 420, 0.28, PORCH), spot(1020, 870, 360, 0.16 + 0.06 * Math.sin(t * 3.1), PHONE), spot(540, 300, 900, 0.08, MOON)];

// =================================================================================================
// 2. POLIS (25.65-34.67): a) patrol car cruising the terrace street with blue lights; b) [rondaan] an officer with a torch advising a
//    resident at her gate (car parked, beacon turning); c) [pesan] close on a grille gate: chain + padlock snaps shut; d) [kalau] from
//    inside, through the window grille: the empty porch, the locked gate, the empty street ([luar]). Heartbeat from [kalau].
const [POA, POB] = SHOT_RANGE("polis");
const P_RO = CUE("rondaan"), P_PE = CUE("pesan"), P_KA = CUE("kalau"), P_LU = CUE("luar");
const poSec = (t: number) => (t < P_RO ? 0 : t < P_PE ? 1 : t < P_KA ? 2 : 3);
const PO_ROAD = 1150;
function poBack(g: C2, p: Pal) {
  const sky = g.createLinearGradient(0, -PAD, 0, 900); sky.addColorStop(0, K(p, "#9a9ca0", "#05080f")); sky.addColorStop(1, K(p, "#c8c0ac", "#0e1526")); g.fillStyle = sky; g.fillRect(-PAD, -PAD, W + 2 * PAD, H + 2 * PAD);
  stars(g, p, 90, 400, 201);
  g.fillStyle = K(p, "#efe8d4", "#c8d4f0"); g.beginPath(); g.arc(860, 180, 40, 0, TAU); g.fill(); g.fillStyle = K(p, "#9a9ca0", "#05080f"); g.beginPath(); g.arc(876, 170, 36, 0, TAU); g.fill(); // crescent moon
  coconut(g, p, 1000, 700, 560, -0.12, 203, K(p, "#3a3a2a", "#03060c"));
  coconut(g, p, -40, 640, 460, 0.1, 204, K(p, "#3a3a2a", "#03060c"));
  wires(g, p, 330, 205);
  g.fillStyle = K(p, "#5a5a50", "#0a0f1c"); g.fillRect(-PAD, 470, W + 2 * PAD, 20); // back houses roofline silhouette
  for (let k = 0; k < 14; k++) { g.fillStyle = K(p, "#8a8476", "#0a101c"); g.fillRect(-PAD + k * 100, 470 - 30 - 20 * hs(k, 206), 6, 40); } // water-tank stands / vents
  for (let k = 0; k < 6; k++) { g.fillStyle = K(p, "#a8a498", "#101828"); g.beginPath(); g.ellipse(-60 + k * 220, 452 - 20 * hs(k, 207), 26, 12, 0, 0, TAU); g.fill(); g.fillRect(-86 + k * 220, 452 - 20 * hs(k, 207), 52, 20); } // water tanks
  for (const u of UNITS_A) terraceUnit(g, p, u, { car: u.seed === 12, bike: u.seed !== 12, winLit: u.seed === 11 });
  road(g, p, PO_ROAD - 30, H + PAD, 208);
  streetLight(g, p, 120, PO_ROAD - 30, 720, 1);
  // near side of the road: kerb, drain with grating, grass verge with tufts, a culvert slab, litter
  g.fillStyle = K(p, "#a8a498", "#141b2a"); g.fillRect(-PAD, 1560, W + 2 * PAD, 26); g.strokeStyle = ink(p); g.lineWidth = 2; g.strokeRect(-PAD, 1560, W + 2 * PAD, 26);
  g.fillStyle = K(p, "#3a3a38", "#05080f"); g.fillRect(-PAD, 1586, W + 2 * PAD, 40); g.fillStyle = K(p, "#7a766c", "#101826"); for (let k = 0; k < 30; k++) g.fillRect(-PAD + k * 50, 1588, 36, 8);
  g.fillStyle = K(p, "#5a6a3a", "#060c16"); g.fillRect(-PAD, 1626, W + 2 * PAD, H);
  for (let k = 0; k < 24; k++) tuft(g, -120 + k * 60, 1640 + 30 * hs(k, 230), 50 + 30 * hs(k, 231), 9, 0.1, K(p, "#4a5a2a", "#050a14"), 232 + k, 2.4);
  g.fillStyle = K(p, "#9a968c", "#121a28"); g.fillRect(700, 1560, 160, 66); g.strokeStyle = ink(p); g.strokeRect(700, 1560, 160, 66); // culvert slab
  for (let k = 0; k < 6; k++) { g.fillStyle = K(p, ["#c8c0a8", "#8a3a2a", "#3a5a8a"][k % 3], "#0d1424"); g.fillRect(80 + hs(k, 240) * 900, 1660 + hs(k, 241) * 80, 14, 8); } // litter
  for (let k = 0; k < 8; k++) tuft(g, -100 + k * 170, PO_ROAD - 30, 30, 6, 0.1, K(p, "#4a5a2a", "#060c16"), 210 + k);
}
function poBackLive(c: C2, p: Pal, t: number) {
  for (const u of UNITS_A) { const [lx, ly] = porchLamp(u); glow(c, p, lx, ly, 120, "255,196,120", 0.55); c.fillStyle = K(p, "#fff2c8", "#ffe2a8"); c.beginPath(); c.arc(lx, ly + 2, 6, 0, TAU); c.fill(); for (let k = 0; k < 3; k++) moth(c, p, lx, ly, t, u.seed * 7 + k, 40); }
  glow(c, p, 120 + 115, PO_ROAD - 30 - 755, 200, "255,176,96", 0.5); // street lamp head
  cat(c, p, 380 + 30 * Math.sin(t * 0.2), PO_ROAD - 30 - 70 + 40, 1.1, t, 0, -1); // cat on the fence wall
}
function drawPoA(c: C2, p: Pal, t: number, L: LayerFn) {
  L(0.7); full(c, p, "po:back", (g) => poBack(g, p));
  poBackLive(c, p, t);
  fogBand(c, p, PO_ROAD - 80, 70, 0.18, t, 5);
  L(1);
  const cx = move(t, POA, P_RO, 1350, 300), spin = -(cx / 60);
  patrolCar(c, p, cx, PO_ROAD + 190, 0.95, t, spin);
  const ph = Math.sin(t * 5.2); glow(c, p, cx - 43 * 0.95, PO_ROAD + 190 - 280 * 0.95, 240, "110,150,255", 0.55 * (ph > 0 ? 1 : 0.25)); glow(c, p, cx + 49 * 0.95, PO_ROAD + 190 - 280 * 0.95, 240, "255,80,60", 0.45 * (ph > 0 ? 0.25 : 1));
  glow(c, p, cx - 372 * 0.95, PO_ROAD + 190 - 118 * 0.95, 90, "255,250,230", 0.8);
  // leaves on the road stirring in the car's wake
  for (let k = 0; k < 7; k++) { const lx = 100 + k * 150, d = Math.max(0, 1 - Math.abs(cx + 300 - lx) / 300); c.fillStyle = K(p, "#7a6a40", "#0d1424"); c.save(); c.translate(lx - 40 * d, PO_ROAD + 260 + 30 * hs(k, 3) - 14 * d); c.rotate(hs(k, 4) * 3 + d * 2); c.beginPath(); c.ellipse(0, 0, 12, 4, 0, 0, TAU); c.fill(); c.restore(); }
  L(1.6); c.save(); c.filter = "blur(9px)"; c.fillStyle = K(p, "#1a1410", "#02040a"); c.fillRect(-60, 0, 70, H); c.restore(); c.filter = "none"; // near lamp-post edge
}
function poALights(t: number): Light[] {
  const cx = move(t, POA, P_RO, 1350, 300), ph = Math.sin(t * 5.2), L: Light[] = [];
  for (const u of UNITS_A) { const [lx, ly] = porchLamp(u); L.push(spot(lx, ly + 60, 260, 0.45, PORCH)); }
  L.push(spot(235, PO_ROAD - 700, 700, 0.35, SODIUM), spot(cx, PO_ROAD + 60, 520, 0.4 * (ph > 0 ? 1 : 0.35), POLICE), spot(cx + 50, PO_ROAD + 60, 420, 0.3 * (ph > 0 ? 0.3 : 1), [255, 80, 60]));
  L.push(cone([cx - 380 * 0.95, PO_ROAD + 80], [cx - 900, PO_ROAD + 260], 220, 0.55, HEADLAMP, 0.5));
  return L;
}
// ---- b) officer at a gate
const PB_GY = 1260;
function drawPoB(c: C2, p: Pal, t: number, L: LayerFn) {
  L(0.7); full(c, p, "po:back", (g) => poBack(g, p));
  poBackLive(c, p, t);
  fogBand(c, p, PO_ROAD - 80, 70, 0.16, t, 6);
  L(1);
  patrolCar(c, p, 1060, PO_ROAD + 120, 0.7, t, 0);
  const ph = Math.sin(t * 5.2); glow(c, p, 1060 - 30, PO_ROAD + 120 - 200, 200, "110,150,255", 0.5 * (ph > 0 ? 1 : 0.25)); glow(c, p, 1060 + 34, PO_ROAD + 120 - 200, 200, "255,80,60", 0.4 * (ph > 0 ? 0.25 : 1));
  // a resident in tudung behind her gate (left), the officer outside, torch pointed down at the ground (polite), a neighbour listening
  const hm = Math.round(ADULT * 0.95), hp = Math.round(ADULT * 1.02), hn = Math.round(ADULT * 0.62);
  penduduk(c, p, 860, PO_ROAD - 10, hn, p.fig, { dir: -1, idle: { t, seed: 61, amount: 0.5 } }, { t, seed: 61, act: "listen" });
  shadowAt(c, p, 300, PB_GY, hm * 0.12);
  mak(c, p, 300, PB_GY, hm, p.fig, { dir: 1, head: 0.05, idle: { t, seed: 62, amount: 0.5 } }, { t, seed: 62, act: "worry" });
  // gate in front of her (bars)
  c.strokeStyle = K(p, "#2a2a28", "#070b14"); c.lineWidth = 7; c.beginPath(); c.moveTo(150, PB_GY - 380); c.lineTo(470, PB_GY - 380); c.moveTo(150, PB_GY - 20); c.lineTo(470, PB_GY - 20); c.stroke();
  c.lineWidth = 5; c.beginPath(); for (let k = 0; k <= 9; k++) { const gx = 150 + k * 35.5; c.moveTo(gx, PB_GY - 380); c.lineTo(gx, PB_GY - 20); } c.stroke();
  c.fillStyle = K(p, "#b8963a", "#2a2414"); c.fillRect(462, PB_GY - 210, 20, 24); c.strokeStyle = K(p, "#8a8a84", "#1a2030"); c.lineWidth = 4; c.beginPath(); c.arc(472, PB_GY - 214, 8, Math.PI, 0); c.stroke(); // padlock on the latch
  const ox = 640, aim: P2 = [520, PB_GY + 30];
  shadowAt(c, p, ox, PB_GY + 10, hp * 0.12);
  polis(c, p, ox, PB_GY + 10, hp, p.fig, torchPose(ox, PB_GY + 10, hp, -1, aim, { head: 0.04, idle: { t, seed: 63, amount: 0.5 } }), { t, seed: 63, torch: true });
  glow(c, p, ...torchLens(ox, PB_GY + 10, hp, -1, aim), 30, "255,236,200", 0.8);
  L(1.6); c.save(); c.filter = "blur(9px)"; c.fillStyle = K(p, "#1a1410", "#02040a"); c.fillRect(1020, 0, 100, H); c.restore(); c.filter = "none";
}
function poBLights(t: number): Light[] {
  const ph = Math.sin(t * 5.2), hp = Math.round(ADULT * 1.02), ox = 640, aim: P2 = [520, PB_GY + 30], L: Light[] = [];
  for (const u of UNITS_A) { const [lx, ly] = porchLamp(u); L.push(spot(lx, ly + 60, 260, 0.4, PORCH)); }
  L.push(spot(235, PO_ROAD - 700, 700, 0.3, SODIUM), spot(1000, PO_ROAD, 520, 0.4 * (ph > 0 ? 1 : 0.3), POLICE), spot(380, PB_GY - 500, 380, 0.35, PORCH));
  L.push(cone(torchLens(ox, PB_GY + 10, hp, -1, aim), aim, 120, 0.6 * flick(t), TORCH, 0.6));
  return L;
}
// ---- c) close on the gate: chain + padlock snaps shut
function gateClose(g: C2, p: Pal) {
  g.fillStyle = K(p, "#6a6458", "#080c16"); g.fillRect(-PAD, -PAD, W + 2 * PAD, H + 2 * PAD);
  // out-of-focus porch beyond: tiles + door + shoe rack (blurred)
  g.filter = "blur(10px)";
  g.fillStyle = K(p, "#c8b898", "#121a2a"); g.fillRect(-PAD, -PAD, W + 2 * PAD, 1000); g.fillStyle = K(p, "#5a3a22", "#070b14"); g.fillRect(420, 120, 300, 760);
  g.fillStyle = K(p, "#9a8c70", "#0d1424"); g.fillRect(-PAD, 1000, W + 2 * PAD, H); for (let k = 0; k < 8; k++) { g.fillStyle = K(p, "rgba(60,50,30,0.3)", "rgba(0,0,0,0.3)"); g.fillRect(-PAD + k * 180, 1000, 4, H); }
  g.fillStyle = K(p, "#7a6648", "#0b101c"); g.fillRect(780, 700, 200, 180);
  g.filter = "none";
  // gate frame: two leaves meeting at the latch (thick square tubes), rust spots
  const bar = (x0: number, y0: number, x1: number, y1: number, w: number) => { g.strokeStyle = K(p, "#2e2e2c", "#0a0f1a"); g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); if (lit(p)) { g.strokeStyle = "rgba(240,236,220,0.35)"; g.lineWidth = w * 0.18; g.beginPath(); g.moveTo(x0 - w * 0.25, y0); g.lineTo(x1 - w * 0.25, y1); g.stroke(); } };
  for (const x of [-60, 140, 330, 750, 940, 1140]) bar(x, -PAD, x, H + PAD, 44);
  bar(470, -PAD, 470, H + PAD, 64); bar(610, -PAD, 610, H + PAD, 64);
  for (const y of [260, 1500]) bar(-PAD, y, W + PAD, y, 56);
  g.fillStyle = K(p, "rgba(140,70,30,0.6)", "rgba(40,20,14,0.6)"); for (let k = 0; k < 40; k++) { const x = [470, 610, 330, 750][k % 4] + (hs(k, 301) - 0.5) * 30, y = hs(k, 302) * H; g.beginPath(); g.ellipse(x, y, 4 + 6 * hs(k, 303), 3, 0, 0, TAU); g.fill(); }
  // latch plate + bolt
  g.fillStyle = K(p, "#3a3a38", "#0d1320"); g.fillRect(430, 800, 220, 70); g.strokeStyle = ink(p); g.lineWidth = 3; g.strokeRect(430, 800, 220, 70);
  g.fillStyle = K(p, "#5a5a56", "#141c2c"); g.beginPath(); g.roundRect(450, 818, 230, 34, 12); g.fill(); g.stroke();
  for (const [bx, by] of [[442, 812], [638, 812], [442, 858], [638, 858]] as const) { g.fillStyle = K(p, "#8a8a84", "#1a2232"); g.beginPath(); g.arc(bx, by, 5, 0, TAU); g.fill(); }
}
function padlock(c: C2, p: Pal, x: number, y: number, s: number, closed: number, swing: number) {
  c.save(); c.translate(x, y); c.rotate(swing); c.scale(s, s);
  // shackle: rises 30 px when open
  const lift = (1 - closed) * 34;
  c.strokeStyle = K(p, "#bab6aa", "#2a3244"); c.lineWidth = 16; c.lineCap = "butt"; c.beginPath(); c.moveTo(-34, 10 - lift); c.lineTo(-34, -40 - lift); c.arc(0, -40 - lift, 34, Math.PI, 0); c.lineTo(34, 10 - (closed > 0.98 ? 0 : lift * 0.2)); c.stroke();
  if (lit(p)) { c.strokeStyle = "rgba(255,255,250,0.6)"; c.lineWidth = 4; c.beginPath(); c.arc(0, -40 - lift, 30, Math.PI * 1.1, Math.PI * 1.5); c.stroke(); }
  c.fillStyle = K(p, "#b8923a", "#3a2e14"); c.beginPath(); c.roundRect(-56, 0, 112, 120, 16); c.fill(); c.strokeStyle = ink(p); c.lineWidth = 4; c.stroke();
  if (lit(p)) { c.fillStyle = "rgba(255,240,190,0.45)"; c.fillRect(-46, 8, 16, 100); c.fillStyle = "rgba(80,50,10,0.3)"; c.fillRect(30, 8, 18, 104); }
  c.fillStyle = ink(p); c.beginPath(); c.arc(0, 66, 10, 0, TAU); c.fill(); c.fillRect(-4, 66, 8, 26);
  c.font = FONT(14, 700); c.textAlign = "center"; c.fillStyle = K(p, "rgba(60,40,10,0.7)", "rgba(10,10,10,0.6)"); c.fillText("SOLEX", 0, 30);
  c.restore();
}
function drawPoC(c: C2, p: Pal, t: number, L: LayerFn) {
  L(0.8); full(c, p, "pc:gate", (g) => gateClose(g, p));
  glow(c, p, 160, 160, 380, "255,196,120", 0.4); for (let k = 0; k < 4; k++) moth(c, p, 170, 170, t, 70 + k, 90);
  L(1);
  // chain looped round both gate posts, hanging links swaying after the lock
  const snap = P_PE + 0.4, closed = t < snap ? 0 : 1, swing = 0.22 * Math.exp(-(t - snap) / 0.9) * Math.sin((t - snap) * 7) * (t > snap ? 1 : 0) + (t < snap ? 0.05 * Math.sin(t * 2) : 0);
  c.strokeStyle = K(p, "#a8a49a", "#2a3244"); c.lineWidth = 7;
  for (let k = 0; k < 16; k++) { const f = k / 15, lx = lerp(400, 690, f), ly = 900 + 24 * Math.sin(f * Math.PI) + (k % 2) * 2; c.beginPath(); c.ellipse(lx, ly, k % 2 ? 10 : 16, k % 2 ? 16 : 9, 0, 0, TAU); c.stroke(); }
  for (let k = 0; k < 7; k++) { const ly = 940 + k * 26, lx = 560 + swing * (ly - 920) * 0.8; c.beginPath(); c.ellipse(lx, ly, k % 2 ? 9 : 14, k % 2 ? 14 : 8, 0, 0, TAU); c.stroke(); }
  padlock(c, p, 560 + swing * 30, 925, 1.25, closed, swing);
  // a tiny tremor of the bars at the snap + dust from the hinge
  const sk = knockK(t, snap);
  for (let k = 0; k < 10; k++) { const q = t - snap - k * 0.04; if (q < 0 || q > 1.4) continue; c.fillStyle = K(p, `rgba(120,100,70,${(0.7 * (1 - q / 1.4)).toFixed(3)})`, `rgba(140,150,170,${(0.5 * (1 - q / 1.4)).toFixed(3)})`); c.beginPath(); c.arc(470 + (hs(k, 9) - 0.5) * 50, 270 + q * q * 500, 2.4, 0, TAU); c.fill(); }
  void sk;
  // background bokeh: street lamps far (pass dark only)
  for (let k = 0; k < 4; k++) glow(c, p, 760 + k * 90, 380 + k * 30, 40, "255,176,96", 0.3);
}
const poCLights = (t: number): Light[] => [spot(180, 180, 900, 0.55, PORCH), spot(560, 980, 380, 0.35 + 0.1 * win(t, P_PE + 0.4, P_KA, 0.2), PORCH), spot(900, 500, 600, 0.12, SODIUM)];
// ---- d) from inside, through the window grille: the empty porch + locked gate + street
function poInside(g: C2, p: Pal) {
  // outside view (porch, tiles, gate, road, houses across, street light)
  const sky = g.createLinearGradient(0, 0, 0, 800); sky.addColorStop(0, K(p, "#8e9096", "#05080f")); sky.addColorStop(1, K(p, "#b8b2a2", "#0d1424")); g.fillStyle = sky; g.fillRect(-PAD, -PAD, W + 2 * PAD, H + 2 * PAD);
  for (let k = 0; k < 4; k++) { const x = -100 + k * 340; g.fillStyle = K(p, "#8a7e68", "#0b111e"); g.fillRect(x, 540, 300, 260); g.fillStyle = K(p, "#6a4030", "#080d18"); g.beginPath(); g.moveTo(x - 10, 545); g.lineTo(x + 20, 450); g.lineTo(x + 280, 450); g.lineTo(x + 310, 545); g.fill(); g.fillStyle = K(p, k === 2 ? "#d8b880" : "#2a2418", k === 2 ? "#2a2214" : "#04070d"); g.fillRect(x + 40, 610, 70, 60); }
  streetLight(g, p, 820, 860, 420, -1);
  g.fillStyle = K(p, "#6a6660", "#0a0f1b"); g.fillRect(-PAD, 800, W + 2 * PAD, 120); // road
  g.fillStyle = K(p, "#b8b0a0", "#121a2b"); g.fillRect(-PAD, 900, W + 2 * PAD, 30); // fence wall top
  // gate (closed, padlocked)
  g.strokeStyle = K(p, "#2a2a28", "#070b14"); g.lineWidth = 6; g.beginPath(); g.moveTo(140, 760); g.lineTo(940, 760); g.moveTo(140, 930); g.lineTo(940, 930); g.stroke();
  g.lineWidth = 4; g.beginPath(); for (let k = 0; k <= 26; k++) { const gx = 140 + k * 30.8; g.moveTo(gx, 760); g.lineTo(gx, 930); } g.stroke();
  g.fillStyle = K(p, "#b8963a", "#2a2414"); g.fillRect(532, 830, 16, 20);
  // porch tiles (perspective)
  g.fillStyle = K(p, "#c8bca0", "#111827"); g.beginPath(); g.moveTo(-PAD, 930); g.lineTo(W + PAD, 930); g.lineTo(W + PAD, H + PAD); g.lineTo(-PAD, H + PAD); g.fill();
  g.strokeStyle = K(p, "rgba(60,50,30,0.35)", "rgba(0,0,0,0.4)"); g.lineWidth = 1.5;
  for (let k = -10; k <= 10; k++) { g.beginPath(); g.moveTo(540 + k * 60, 930); g.lineTo(540 + k * 260, 1800); g.stroke(); }
  for (let k = 0; k < 9; k++) { const y = 930 + Math.pow(k / 8, 1.6) * 900; g.beginPath(); g.moveTo(-PAD, y); g.lineTo(W + PAD, y); g.stroke(); }
  // motorbike parked + slippers on the porch, potted plants
  g.strokeStyle = K(p, "#2a2a2a", "#04070d"); g.lineWidth = 6; g.fillStyle = K(p, "#5a2a2a", "#0a0f1c");
  for (const ox of [740, 900]) { g.beginPath(); g.arc(ox, 1080, 40, 0, TAU); g.stroke(); }
  g.beginPath(); g.moveTo(750, 1060); g.quadraticCurveTo(820, 1040, 860, 1000); g.lineTo(890, 960); g.stroke(); g.beginPath(); g.ellipse(790, 1010, 60, 18, 0, 0, TAU); g.fill();
  for (const [sx, sy, a] of [[420, 1150, -0.2], [470, 1170, 0.15], [300, 1120, 0.4]] as const) { g.save(); g.translate(sx, sy); g.rotate(a); g.fillStyle = K(p, "#3a4a6a", "#0a1020"); g.beginPath(); g.ellipse(0, 0, 34, 13, 0, 0, TAU); g.fill(); g.restore(); }
  for (let k = 0; k < 3; k++) { const px = 80 + k * 90; g.fillStyle = K(p, "#9a5a3a", "#0d1424"); g.fillRect(px - 26, 960, 52, 50); g.strokeStyle = K(p, "#3e5a2a", "#071020"); g.lineWidth = 4; for (let j = 0; j < 7; j++) { const a = -Math.PI / 2 + (j / 6 - 0.5) * 2.2; g.beginPath(); g.moveTo(px, 960); g.quadraticCurveTo(px + Math.cos(a) * 30, 910, px + Math.cos(a) * 50, 960 - Math.abs(Math.sin(a)) * 70); g.stroke(); } }
}
function poFrame(g: C2, p: Pal) {
  // inside: dark wall around a window, curtain pulled back, decorative grille over the glass
  g.fillStyle = K(p, "#4a4034", "#020409");
  g.beginPath(); g.rect(-PAD, -PAD, W + 2 * PAD, H + 2 * PAD); g.rect(120, 440, 840, 1000); g.fill("evenodd");
  g.strokeStyle = K(p, "#5a3a22", "#06090f"); g.lineWidth = 26; g.strokeRect(120, 440, 840, 1000); g.lineWidth = 12; g.beginPath(); g.moveTo(540, 440); g.lineTo(540, 1440); g.stroke();
  g.fillStyle = K(p, "#7a4a3a", "#05070d"); for (let k = 0; k < 6; k++) { g.beginPath(); g.moveTo(60 + k * 22, 400); g.quadraticCurveTo(110 + k * 18 + 18 * Math.sin(k), 900, 70 + k * 26, 1500); g.lineTo(96 + k * 26, 1500); g.quadraticCurveTo(130 + k * 18, 900, 82 + k * 22, 400); g.fill(); }
  g.strokeStyle = K(p, "#1e1e1c", "#04070d"); g.lineWidth = 6; g.beginPath();
  for (let k = 1; k < 6; k++) { const x = 120 + k * 140; g.moveTo(x, 440); g.lineTo(x, 1440); } for (let k = 1; k < 7; k++) { const y = 440 + k * 143; g.moveTo(120, y); g.lineTo(960, y); } g.stroke();
  g.lineWidth = 3.5; g.beginPath(); for (let i = 0; i < 6; i++) for (let j = 0; j < 7; j++) { if ((i + j) % 2) continue; const cx = 190 + i * 140, cy = 512 + j * 143; g.moveTo(cx + 30, cy); g.arc(cx, cy, 30, 0, TAU); } g.stroke();
  g.fillStyle = K(p, "#5a3a22", "#06090f"); g.fillRect(80, 1440, 920, 40); // sill
}
function drawPoD(c: C2, p: Pal, t: number, L: LayerFn) {
  L(0.7); full(c, p, "pd:out", (g) => poInside(g, p));
  glow(c, p, 820 - 67, 860 - 440, 200, "255,176,96", 0.55); glow(c, p, 540, 700, 200, "255,196,120", 0.3);
  for (let k = 0; k < 3; k++) moth(c, p, 760, 430, t, 80 + k, 50);
  cat(c, p, move(t, P_KA, POB, 220, 1100), 905, 0.9, t, 1, 1); // a cat walking along the fence wall, unbothered
  fogBand(c, p, 860, 60, 0.2 * mist(t) + 0.08, t, 9);
  L(1); full(c, p, "pd:frame", (g) => poFrame(g, p));
  coilSmoke(c, p, 980, 1470, t, 260);
}
const poDLights = (t: number): Light[] => [spot(753, 460, 700, 0.6, SODIUM), spot(540, 980, 700, 0.42 + 0.05 * heartPulse(t), PORCH), spot(300, 850, 500, 0.25, MOON), spot(540, 300, 800, 0.1, MOON)];
function drawPolis(c: C2, p: Pal, _u: number, t: number, L: LayerFn) { const s = poSec(t); if (s === 0) drawPoA(c, p, t, L); else if (s === 1) drawPoB(c, p, t, L); else if (s === 2) drawPoC(c, p, t, L); else drawPoD(c, p, t, L); }
const polisLights = (_u: number, t: number) => [poALights, poBLights, poCLights, poDLights][poSec(t)](t);
const polisCam = (u: number, t: number): Cam => {
  const s = poSec(t);
  if (s === 0) { const cx = move(t, POA, P_RO, 1350, 300); return { z: 1.16, cx: clamp(cx - 120, 440, 640), cy: 1000, rot: 0 }; }
  if (s === 3) return { z: move(t, P_KA, POB, 1.02, 1.16) + 0.008 * heartPulse(t), cx: 540, cy: move(t, P_KA, POB, 960, 900), rot: 0 };
  return cuts([{ a: P_RO, z0: 1.14, z1: 1.18, cx0: 520, cy0: 1010, cx1: 480 }, { a: P_PE, z0: 1.1, z1: 1.2, cx0: 560, cy0: 930 }], P_KA)(u, t);
};

// =================================================================================================
// 3. MERGONG (34.67-37.38): a) Kedah overview map (Perlis, Thailand, Langkawi, Pulau Pinang), box on Alor Setar; knock ripple at
//    [kalau]+2.2; b) local Alor Setar map: Sungai Kedah, roads, paddy; LANGGAR pin → dashed spread → MERGONG pin at [mergong].
const [MGA, MGB] = SHOT_RANGE("mergong");
const G_ME = CUE("mergong"), G_KN = CUE("kalau") + 2.2, G_CUT = MGA + 1.0;
const kx = (lon: number) => 80 + ((lon - 99.6) / 1.6) * 920, ky = (lat: number) => 560 + ((6.75 - lat) / 1.7) * 940;
const KP = (lon: number, lat: number): P2 => [kx(lon), ky(lat)];
const KEDAH: P2[] = ([[100.2, 6.45], [100.13, 6.4], [100.22, 6.25], [100.3, 6.1], [100.33, 5.95], [100.36, 5.8], [100.37, 5.67], [100.35, 5.57], [100.42, 5.45], [100.48, 5.32], [100.55, 5.12], [100.7, 5.13], [100.85, 5.2], [101.02, 5.35], [101.1, 5.6], [101.05, 5.85], [100.98, 6.08], [100.95, 6.25], [100.82, 6.42], [100.62, 6.5], [100.42, 6.53], [100.3, 6.5]] as [number, number][]).map(([a, b]) => KP(a, b));
const PERLIS: P2[] = ([[100.13, 6.4], [100.12, 6.55], [100.17, 6.7], [100.3, 6.72], [100.36, 6.6], [100.3, 6.5], [100.2, 6.45]] as [number, number][]).map(([a, b]) => KP(a, b));
function mapPaper(g: C2, p: Pal) {
  g.fillStyle = K(p, "#b9c3bf", "#101a2e"); g.fillRect(-PAD, -PAD, W + 2 * PAD, H + 2 * PAD); // sea
  g.strokeStyle = K(p, "rgba(60,80,90,0.25)", "rgba(100,120,160,0.18)"); g.lineWidth = 1.2; for (let k = 0; k < 40; k++) { g.beginPath(); g.moveTo(-PAD, -PAD + k * 60); g.bezierCurveTo(200, -PAD + k * 60 + 20, 400, -PAD + k * 60 - 20, 700, -PAD + k * 60); g.stroke(); }
  g.fillStyle = K(p, "rgba(120,100,70,0.08)", "rgba(0,0,0,0.12)"); for (let k = 0; k < 400; k++) g.fillRect(hs(k, 501) * (W + 2 * PAD) - PAD, hs(k, 502) * (H + 2 * PAD) - PAD, 3, 3);
}
function kedahMap(g: C2, p: Pal) {
  mapPaper(g, p);
  // mainland neighbours (Thailand north, Perak/Penang south-east) as pale land
  g.fillStyle = K(p, "#d8ccae", "#18223a"); g.beginPath(); g.moveTo(kx(100.13), -PAD); g.lineTo(W + PAD, -PAD); g.lineTo(W + PAD, H + PAD); g.lineTo(kx(100.38), H + PAD); g.lineTo(kx(100.4), ky(5.0)); g.lineTo(kx(100.36), ky(5.3)); g.lineTo(kx(100.37), ky(5.67)); g.lineTo(kx(100.3), ky(6.1)); g.lineTo(kx(100.13), ky(6.4)); g.closePath(); g.fill();
  g.fillStyle = K(p, "#d8ccae", "#18223a"); g.beginPath(); g.ellipse(kx(100.27), ky(5.38), 30, 44, 0.2, 0, TAU); g.fill(); g.strokeStyle = ink(p); g.lineWidth = 2; g.stroke(); // Pulau Pinang
  g.beginPath(); g.moveTo(kx(99.68), ky(6.42)); for (let k = 0; k <= 12; k++) { const a = (k / 12) * TAU; g.lineTo(kx(99.79) + Math.cos(a) * (60 + 14 * hs(k, 505)), ky(6.35) + Math.sin(a) * (50 + 12 * hs(k, 506))); } g.closePath(); g.fill(); g.stroke(); // Langkawi
  // Perlis + Kedah
  g.fillStyle = K(p, "#cbbf9e", "#1c2742"); g.beginPath(); PERLIS.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]))); g.closePath(); g.fill(); g.strokeStyle = ink(p); g.lineWidth = 2.5; g.stroke();
  g.fillStyle = K(p, "#e8dcbc", "#25324f"); g.beginPath(); KEDAH.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]))); g.closePath(); g.fill(); g.lineWidth = 4; g.stroke();
  // paddy plain hatch (west coastal plain) + hills stipple (east)
  g.save(); g.beginPath(); KEDAH.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]))); g.closePath(); g.clip();
  g.strokeStyle = K(p, "rgba(120,140,70,0.45)", "rgba(80,110,90,0.35)"); g.lineWidth = 1.5; for (let k = 0; k < 40; k++) { const y = ky(6.45) + k * 16; g.beginPath(); g.moveTo(kx(100.15), y); g.lineTo(kx(100.55), y); g.stroke(); }
  g.fillStyle = K(p, "rgba(90,80,50,0.5)", "rgba(60,80,110,0.5)"); for (let k = 0; k < 220; k++) { const x = kx(100.55) + hs(k, 507) * 400, y = ky(6.4) + hs(k, 508) * 700; g.beginPath(); g.arc(x, y, 2.4, 0, TAU); g.fill(); }
  g.restore();
  // dashed state borders (Thailand)
  g.setLineDash([12, 10]); g.strokeStyle = K(p, "#5a4a36", "#7080a8"); g.lineWidth = 2.5; g.beginPath(); g.moveTo(kx(100.3), ky(6.72)); g.lineTo(kx(100.42), ky(6.53)); g.lineTo(kx(100.82), ky(6.42)); g.lineTo(kx(101.1), ky(6.0)); g.stroke(); g.setLineDash([]);
  // Sungai Muda (south border) + Sungai Kedah
  g.strokeStyle = K(p, "#8aa0a8", "#2a3c5a"); g.lineWidth = 4; g.beginPath(); g.moveTo(kx(100.35), ky(5.57)); g.bezierCurveTo(kx(100.5), ky(5.6), kx(100.7), ky(5.55), kx(100.85), ky(5.65)); g.stroke();
  g.beginPath(); g.moveTo(kx(100.3), ky(6.1)); g.bezierCurveTo(kx(100.36), ky(6.13), kx(100.42), ky(6.1), kx(100.55), ky(6.15)); g.stroke();
  // compass
  g.save(); g.translate(900, 1380); g.strokeStyle = K(p, "#3a2e1e", "#8090b0"); g.fillStyle = g.strokeStyle as string; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 30, 0, TAU); g.stroke();
  g.beginPath(); g.moveTo(0, -26); g.lineTo(7, 0); g.lineTo(-7, 0); g.closePath(); g.fill(); g.font = FONT(22, 700); g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("U", 0, -44); g.restore();
}
function mapLabel(c: C2, p: Pal, x: number, y: number, s: string, a: number, size = 34, col?: string, plain = false) {
  if (a <= 0.01) return;
  c.save(); c.globalAlpha *= a; c.font = FONT(size, 800); c.textAlign = "center"; c.textBaseline = "middle";
  if (!plain) { const w = c.measureText(s).width + 28; c.fillStyle = K(p, "rgba(244,236,218,0.94)", "rgba(20,26,44,0.92)"); c.fillRect(x - w / 2, y - size * 0.75, w, size * 1.5);
    c.strokeStyle = K(p, "#2a2016", "#8090b0"); c.lineWidth = 2.5; c.strokeRect(x - w / 2, y - size * 0.75, w, size * 1.5); }
  c.fillStyle = col ?? K(p, "#1a140e", "#e8ecf6"); c.fillText(s, x, y + 1); c.restore();
}
function pin(c: C2, p: Pal, x: number, y: number, s: number, a: number, red = true) {
  if (a <= 0.01) return; c.save(); c.globalAlpha *= a; c.translate(x, y); c.scale(s, s);
  c.fillStyle = K(p, "rgba(30,20,10,0.35)", "rgba(0,0,0,0.5)"); c.beginPath(); c.ellipse(4, 2, 14, 5, 0, 0, TAU); c.fill();
  c.fillStyle = red ? K(p, "#b0201a", "#ff4a3a") : K(p, "#2a2016", "#e8ecf6"); c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(-26, -34, -22, -62, 0, -62); c.bezierCurveTo(22, -62, 26, -34, 0, 0); c.fill(); c.strokeStyle = ink(p); c.lineWidth = 2.5; c.stroke();
  c.fillStyle = K(p, "#f4ecd8", "#1a1420"); c.beginPath(); c.arc(0, -42, 8, 0, TAU); c.fill(); c.restore();
}
function ripple(c: C2, p: Pal, x: number, y: number, t: number, t0: number, r = 120) {
  const q = (t - t0) / 1.1; if (q < 0 || q > 1) return;
  c.strokeStyle = K(p, `rgba(170,30,20,${(0.8 * (1 - q)).toFixed(3)})`, `rgba(255,90,70,${(0.9 * (1 - q)).toFixed(3)})`); c.lineWidth = 4;
  for (let k = 0; k < 3; k++) { const qq = q - k * 0.12; if (qq < 0) continue; c.beginPath(); c.ellipse(x, y, r * qq, r * qq * 0.5, 0, 0, TAU); c.stroke(); }
}
// local map (Alor Setar area)
const ax = (lon: number) => 60 + ((lon - 100.3) / 0.18) * 960, ay = (lat: number) => 560 + ((6.2 - lat) / 0.17) * 900;
const AS: P2 = [ax(100.367), ay(6.121)], LG: P2 = [ax(100.432), ay(6.098)], MG: P2 = [ax(100.383), ay(6.152)];
function localMap(g: C2, p: Pal) {
  g.fillStyle = K(p, "#e6dcc0", "#1e2a44"); g.fillRect(-PAD, -PAD, W + 2 * PAD, H + 2 * PAD);
  g.fillStyle = K(p, "rgba(120,100,70,0.08)", "rgba(0,0,0,0.12)"); for (let k = 0; k < 500; k++) g.fillRect(hs(k, 511) * (W + 2 * PAD) - PAD, hs(k, 512) * (H + 2 * PAD) - PAD, 3, 3);
  // paddy plots: grid of fields with bund lines
  g.strokeStyle = K(p, "rgba(110,130,60,0.45)", "rgba(70,100,90,0.35)"); g.lineWidth = 1.4;
  for (let i = 0; i < 26; i++) for (let j = 0; j < 40; j++) { const x = -PAD + i * 54, y = -PAD + j * 56; if (Math.hypot(x - AS[0], (y - AS[1]) * 1.2) < 230) continue; g.strokeRect(x + 3 * hs(i * 40 + j, 513), y, 50, 52); if ((i + j) % 3 === 0) { g.beginPath(); g.moveTo(x + 6, y + 26); g.lineTo(x + 44, y + 26); g.stroke(); } }
  // town grid around Alor Setar
  g.fillStyle = K(p, "#cdbf9e", "#2a3654"); g.beginPath(); g.ellipse(AS[0], AS[1], 240, 200, 0.2, 0, TAU); g.fill();
  g.fillStyle = K(p, "#8a7a5e", "#3e4a6a"); for (let k = 0; k < 110; k++) { const a = hs(k, 514) * TAU, r = Math.sqrt(hs(k, 515)) * 200; g.fillRect(AS[0] + Math.cos(a) * r * 1.1, AS[1] + Math.sin(a) * r * 0.9, 12, 9); }
  // housing estates near Langgar + Mergong (small house blocks)
  for (const [cxy, n, sd] of [[LG, 40, 516], [MG, 30, 517]] as const) { g.fillStyle = K(p, "#8a7a5e", "#3e4a6a"); for (let k = 0; k < n; k++) { const x = cxy[0] + (hs(k, sd) - 0.5) * 170, y = cxy[1] + (hs(k, sd + 1) - 0.5) * 110; g.fillRect(x, y, 10, 8); } }
  // Sungai Kedah (west to Kuala Kedah) + roads
  g.strokeStyle = K(p, "#9ab0b4", "#2c4266"); g.lineWidth = 16; g.beginPath(); g.moveTo(-PAD, ay(6.104)); g.bezierCurveTo(ax(100.33), ay(6.11), ax(100.35), ay(6.13), AS[0], AS[1] + 10); g.bezierCurveTo(ax(100.39), ay(6.115), ax(100.41), ay(6.125), ax(100.45), ay(6.13)); g.lineTo(W + PAD, ay(6.14)); g.stroke();
  g.strokeStyle = K(p, "#c8b48a", "#4a5678"); g.lineWidth = 8;
  g.beginPath(); g.moveTo(AS[0], -PAD); g.lineTo(AS[0] + 10, H + PAD); g.stroke(); // north-south trunk road
  g.beginPath(); g.moveTo(AS[0], AS[1]); g.quadraticCurveTo(ax(100.405), ay(6.112), LG[0], LG[1]); g.lineTo(W + PAD, LG[1] + 40); g.stroke(); // Jalan Langgar
  g.beginPath(); g.ellipse(AS[0] + 20, AS[1] - 10, 300, 250, 0.1, 0, TAU); g.stroke(); // ring road
  g.strokeStyle = K(p, "#5a4a36", "#1a2238"); g.lineWidth = 1.5; g.beginPath(); g.ellipse(AS[0] + 20, AS[1] - 10, 300, 250, 0.1, 0, TAU); g.stroke();
  // Menara Alor Setar symbol
  g.save(); g.translate(AS[0] - 30, AS[1] - 20); g.fillStyle = K(p, "#2a2016", "#e8ecf6"); g.fillRect(-4, -46, 8, 46); g.beginPath(); g.ellipse(0, -48, 14, 8, 0, 0, TAU); g.fill(); g.fillRect(-1.5, -76, 3, 26); g.restore();
  // scale bar + compass
  g.fillStyle = K(p, "#3a2e1e", "#8090b0"); const k2 = 960 / (0.18 * 110.6); g.fillRect(90, 1430, 2 * k2, 6); g.font = FONT(22, 600); g.textAlign = "left"; g.textBaseline = "middle"; g.fillText("2 KM", 90, 1408);
  g.save(); g.translate(880, 650); g.strokeStyle = K(p, "#3a2e1e", "#8090b0"); g.fillStyle = g.strokeStyle as string; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 30, 0, TAU); g.stroke(); g.beginPath(); g.moveTo(0, -26); g.lineTo(7, 0); g.lineTo(-7, 0); g.closePath(); g.fill(); g.font = FONT(22, 700); g.textAlign = "center"; g.fillText("U", 0, -44); g.restore();
}
function drawMergong(c: C2, p: Pal, _u: number, t: number, L: LayerFn) {
  L(1);
  if (t < G_CUT) {
    full(c, p, "mg:kedah", (g) => kedahMap(g, p));
    mapLabel(c, p, kx(100.75), ky(5.85), "KEDAH", 1, 44, undefined, true);
    mapLabel(c, p, kx(100.62), ky(6.64), "THAILAND", 1, 30, K(p, "#5a4a36", "#8090b0"), true);
    mapLabel(c, p, kx(100.2), ky(6.68) + 30, "PERLIS", 1, 28, K(p, "#5a4a36", "#8090b0"), true);
    mapLabel(c, p, kx(99.79), ky(6.35) + 82, "LANGKAWI", 1, 28, K(p, "#5a4a36", "#8090b0"), true);
    mapLabel(c, p, kx(100.27) - 10, ky(5.38) + 70, "PULAU PINANG", 1, 28, K(p, "#5a4a36", "#8090b0"), true);
    const as = KP(100.38, 6.12); c.strokeStyle = K(p, "#b0201a", "#ff5a4a"); c.lineWidth = 4; const bx = move(t, MGA, G_CUT - 0.2, 1.3, 1); c.strokeRect(as[0] - 60 * bx, as[1] - 50 * bx, 120 * bx, 100 * bx);
    c.fillStyle = K(p, "#b0201a", "#ff5a4a"); c.beginPath(); c.arc(as[0], as[1], 7, 0, TAU); c.fill();
    for (let k = 0; k < 3; k++) ripple(c, p, as[0], as[1], t, G_KN + k * 0.34, 90);
    mapLabel(c, p, as[0] - 150, as[1] + 10, "ALOR SETAR", 1, 26);
  } else {
    full(c, p, "mg:local", (g) => localMap(g, p));
    mapLabel(c, p, AS[0] - 60, AS[1] + 70, "ALOR SETAR", 1, 30);
    const a1 = move(t, G_CUT, G_CUT + 0.3, 0, 1);
    pin(c, p, LG[0], LG[1], 1.1, a1); ripple(c, p, LG[0], LG[1], t, G_CUT + 0.1, 110);
    mapLabel(c, p, LG[0], LG[1] + 52, "LANGGAR", a1, 32);
    // the "spread": dashed arc from Langgar to Mergong drawn on [mergong]
    const dr = move(t, G_ME - 0.5, G_ME + 0.1, 0, 1);
    if (dr > 0) {
      const mid: P2 = [lerp(LG[0], MG[0], 0.5) + 70, lerp(LG[1], MG[1], 0.5) - 60], n = 26;
      c.fillStyle = K(p, "#b0201a", "#ff6a5a");
      for (let k = 0; k <= n * dr; k++) { const f = k / n, q = 1 - f, x = q * q * LG[0] + 2 * q * f * mid[0] + f * f * MG[0], y = q * q * (LG[1] - 40) + 2 * q * f * mid[1] + f * f * (MG[1] - 40); c.beginPath(); c.arc(x, y, 5, 0, TAU); c.fill(); }
    }
    const a2 = move(t, G_ME, G_ME + 0.3, 0, 1);
    pin(c, p, MG[0], MG[1], settle(t, G_ME, G_ME + 0.5, 0.6, 1.1, 0.15), a2); ripple(c, p, MG[0], MG[1], t, G_ME + 0.1, 110);
    mapLabel(c, p, MG[0] + 10, MG[1] - 96, "MERGONG", a2, 32);
  }
}
const mergongLights = (_u: number, t: number): Light[] => t < G_CUT ? [spot(540, 960, 1100, 0.5, [235, 225, 210])] : [spot(540, 960, 1100, 0.42, [235, 225, 210]), spot(LG[0], LG[1], 260, 0.2, [255, 120, 90]), spot(MG[0], MG[1], 260, 0.2 * win(t, G_ME, MGB + 1, 0.3), [255, 120, 90])];
const mergongCam = (_u: number, t: number): Cam => t < G_CUT ? { z: move(t, MGA, G_CUT, 1.0, 1.12), cx: move(t, MGA, G_CUT, 540, kx(100.4)), cy: move(t, MGA, G_CUT, 980, ky(6.1)), rot: 0 }
  : { z: move(t, G_CUT, MGB, 1.02, 1.08), cx: move(t, G_CUT, MGB, 600, 560), cy: 960, rot: 0 };

// =================================================================================================
// 4. JERANTUT (37.38-45.09): a) Pahang kampung at night: stilt houses, rubber trees, surau, KG SAJANG welcome sign + PERIAS arrow;
//    b) [satuSetengah] residents step out with torches and walk the kampung road; c) [duaPuluh] top-down map: 20+ house icons light
//    up one by one, knock ripple at [diketuk]-0.2.
const [JEA, JEB] = SHOT_RANGE("jerantut");
const J_15 = CUE("satuSetengah"), J_20 = CUE("duaPuluh"), J_DK = CUE("diketuk") - 0.2;
const jeSec = (t: number) => (t < J_15 ? 0 : t < J_20 ? 1 : 2);
const JGY = 1230;
function stilt(g: C2, p: Pal, x: number, yb: number, w: number, h: number, seed: number, win0 = 0) {
  const wood = K(p, ["#7a6040", "#6a5236", "#86704c"][seed % 3], ["#0b111e", "#0a0f1b", "#0d1422"][seed % 3]), zinc = K(p, "#8e8c82", "#141c2c");
  const fl = yb - h * 0.28, wt = yb - h * 0.72;
  g.strokeStyle = K(p, "#4a3a26", "#05080f"); g.lineWidth = Math.max(2, w * 0.02); for (let k = 0; k < 6; k++) { const px = x - w / 2 + (k / 5) * w; g.beginPath(); g.moveTo(px, yb); g.lineTo(px, fl); g.stroke(); }
  g.fillStyle = wood; g.fillRect(x - w / 2, wt, w, fl - wt);
  g.fillStyle = K(p, "#5a4630", "#070b15"); g.fillRect(x - w / 2 - 4, fl - 3, w + 8, Math.max(4, h * 0.03));
  if (lit(p)) { g.strokeStyle = "rgba(40,28,14,0.45)"; g.lineWidth = 1; for (let px = x - w / 2 + 8; px < x + w / 2; px += Math.max(6, w * 0.035)) { g.beginPath(); g.moveTo(px, wt); g.lineTo(px, fl); g.stroke(); } }
  const nw = Math.max(1, Math.round(w / 140));
  for (let k = 0; k < nw; k++) { const wx = x - w / 2 + (k + 0.5) * (w / nw) - w * 0.08, wy = wt + (fl - wt) * 0.2, ww = w * 0.16, wh = (fl - wt) * 0.5;
    g.fillStyle = win0 > 0 && k === 0 ? K(p, "#d8b880", "#2a2414") : K(p, "#2e2418", "#04070d"); g.fillRect(wx, wy, ww, wh);
    g.strokeStyle = K(p, "#5a4630", "#0d1424"); g.lineWidth = Math.max(1, wh * 0.06); for (let j = 1; j < 6; j++) { g.beginPath(); g.moveTo(wx, wy + (j / 6) * wh); g.lineTo(wx + ww, wy + (j / 6) * wh); g.stroke(); } g.strokeStyle = ink(p); g.lineWidth = 1.2; g.strokeRect(wx, wy, ww, wh); }
  g.fillStyle = zinc; g.beginPath(); g.moveTo(x - w / 2 - w * 0.08, wt + 4); g.lineTo(x - w * 0.18, yb - h); g.lineTo(x + w * 0.18, yb - h); g.lineTo(x + w / 2 + w * 0.08, wt + 4); g.closePath(); g.fill(); g.strokeStyle = ink(p); g.lineWidth = 1.4; g.stroke();
  g.save(); g.clip(); if (lit(p)) { g.strokeStyle = "rgba(40,36,30,0.35)"; g.lineWidth = 1; for (let k = 0; k < 40; k++) { const f = k / 40; g.beginPath(); g.moveTo(lerp(x - w / 2 - w * 0.08, x + w / 2 + w * 0.08, f), wt + 4); g.lineTo(lerp(x - w * 0.18, x + w * 0.18, f), yb - h); g.stroke(); } }
  g.fillStyle = K(p, "rgba(140,80,40,0.45)", "rgba(30,18,14,0.5)"); for (let k = 0; k < 6; k++) g.fillRect(x - w * 0.4 + hs(k, seed + 3) * w * 0.8, yb - h + (wt - yb + h) * hs(k, seed + 4) * 0.5, w * 0.02, (wt - yb + h) * 0.5); g.restore();
  // stairs + railing
  g.strokeStyle = K(p, "#5a4630", "#070b15"); g.lineWidth = Math.max(1.2, w * 0.01); g.beginPath(); g.moveTo(x + w / 2, fl); g.lineTo(x + w * 0.66, yb); g.moveTo(x + w / 2 - 14, fl); g.lineTo(x + w * 0.66 - 14, yb); g.stroke();
  for (let k = 1; k < 5; k++) { const f = k / 5; g.beginPath(); g.moveTo(lerp(x + w / 2 - 14, x + w * 0.66 - 14, f), lerp(fl, yb, f)); g.lineTo(lerp(x + w / 2, x + w * 0.66, f), lerp(fl, yb, f)); g.stroke(); }
  g.fillStyle = K(p, "#3a3a3a", "#05080f"); g.beginPath(); g.ellipse(x + w * 0.7, yb - 6, w * 0.05, 6, 0, 0, TAU); g.fill(); // tempayan (water jar)
}
function rubberTree(g: C2, p: Pal, x: number, yb: number, h: number, seed: number, col: string) {
  const lean = (hs(seed, 1) - 0.5) * 0.12, tx = x + lean * h;
  g.strokeStyle = col; g.lineWidth = Math.max(3, h * 0.03); g.beginPath(); g.moveTo(x, yb); g.quadraticCurveTo(x + lean * h * 0.3, yb - h * 0.5, tx, yb - h); g.stroke();
  if (lit(p)) { g.strokeStyle = "rgba(240,232,210,0.45)"; g.lineWidth = 1.2; for (let k = 0; k < 4; k++) { const yy = yb - h * 0.12 - k * h * 0.025; g.beginPath(); g.moveTo(x - h * 0.014, yy); g.lineTo(x + h * 0.014, yy + h * 0.015); g.stroke(); } }
  g.fillStyle = K(p, "#8a8070", "#121a2c"); g.fillRect(x + h * 0.012, yb - h * 0.09, h * 0.018, h * 0.016);
  g.fillStyle = col; for (let k = 0; k < 7; k++) { const a = -Math.PI / 2 + (k / 6 - 0.5) * 2.2; g.beginPath(); g.ellipse(tx + Math.cos(a) * h * 0.12, yb - h + Math.sin(a) * h * 0.08, h * 0.1, h * 0.05, a, 0, TAU); g.fill(); }
}
function banana(g: C2, p: Pal, x: number, yb: number, h: number, seed: number, col: string) {
  g.strokeStyle = col; g.lineWidth = Math.max(4, h * 0.05); g.beginPath(); g.moveTo(x, yb); g.lineTo(x + h * 0.02, yb - h * 0.6); g.stroke();
  g.fillStyle = col; for (let k = 0; k < 6; k++) { const a = -Math.PI / 2 + (k / 5 - 0.5) * 2.6 + 0.1 * hs(k, seed), len = h * (0.45 + 0.15 * hs(k, seed + 1)); g.save(); g.translate(x + h * 0.02, yb - h * 0.6); g.rotate(a); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(len * 0.5, -len * 0.16, len, len * 0.15); g.quadraticCurveTo(len * 0.5, len * 0.1, 0, 0); g.fill(); g.restore(); }
}
function jeBack(g: C2, p: Pal) {
  const sky = g.createLinearGradient(0, -PAD, 0, 1000); sky.addColorStop(0, K(p, "#8a8e96", "#04070e")); sky.addColorStop(1, K(p, "#b8b4a4", "#0e1626")); g.fillStyle = sky; g.fillRect(-PAD, -PAD, W + 2 * PAD, H + 2 * PAD);
  stars(g, p, 160, 600, 601);
  g.fillStyle = K(p, "#efe8d4", "#c8d4f0"); g.beginPath(); g.arc(240, 230, 36, 0, TAU); g.fill();
  // far hills + rubber estate band
  g.fillStyle = K(p, "#7a7e72", "#0a1120"); g.beginPath(); g.moveTo(-PAD, 900); for (let x = -PAD; x <= W + PAD; x += 20) g.lineTo(x, 760 - 90 * Math.sin(x / 260 + 1) - 40 * hs(Math.floor(x / 20), 602)); g.lineTo(W + PAD, 900); g.fill();
  for (let k = 0; k < 16; k++) rubberTree(g, p, -120 + k * 85, 940, 300 + 80 * hs(k, 603), 604 + k, K(p, "#4a4a3a", "#060b16"));
  // surau with small dome + loudspeaker (far right)
  g.fillStyle = K(p, "#d8d0b8", "#141c30"); g.fillRect(820, 820, 180, 120); g.fillStyle = K(p, "#5a7a5a", "#0d1626"); g.beginPath(); g.arc(910, 820, 50, Math.PI, 0); g.fill(); g.strokeStyle = ink(p); g.lineWidth = 2; g.stroke();
  g.fillRect(908, 740, 4, 32); g.beginPath(); g.arc(910, 736, 8, Math.PI, 0); g.fill(); g.fillStyle = K(p, "#8a8070", "#121a2a"); g.fillRect(960, 760, 30, 16);
  for (let k = 0; k < 3; k++) { g.fillStyle = K(p, "#d8b880", "#2a2414"); g.beginPath(); g.arc(850 + k * 50, 880, 12, Math.PI, 0); g.lineTo(862 + k * 50, 910); g.lineTo(838 + k * 50, 910); g.fill(); }
  // stilt houses (mid), coconut + banana trees
  stilt(g, p, 180, 1000, 340, 360, 611, 1); stilt(g, p, 620, 960, 260, 280, 612, 0);
  coconut(g, p, 400, 1000, 520, 0.08, 613, K(p, "#3a3a2a", "#03060c")); coconut(g, p, 1040, 990, 600, -0.14, 614, K(p, "#3a3a2a", "#03060c"));
  banana(g, p, 760, 1010, 240, 615, K(p, "#4a5a32", "#050c18")); banana(g, p, 20, 1040, 220, 616, K(p, "#4a5a32", "#050c18"));
  // kampung laterite road + grass verges + drain
  g.fillStyle = K(p, "#a8906a", "#121a2a"); g.beginPath(); g.moveTo(-PAD, 1050); g.lineTo(W + PAD, 1020); g.lineTo(W + PAD, H + PAD); g.lineTo(-PAD, H + PAD); g.fill();
  g.fillStyle = K(p, "#8a7650", "#0d1422"); g.beginPath(); g.moveTo(-PAD, 1120); g.lineTo(W + PAD, 1090); g.lineTo(W + PAD, 1380); g.lineTo(-PAD, 1400); g.fill();
  g.fillStyle = K(p, "rgba(60,40,20,0.3)", "rgba(0,0,0,0.3)"); for (let k = 0; k < 300; k++) g.fillRect(hs(k, 617) * (W + 2 * PAD) - PAD, 1100 + hs(k, 618) * 300, 3, 2);
  for (let k = 0; k < 14; k++) tuft(g, -100 + k * 90, 1060 - k * 2.5, 40, 7, 0.1, K(p, "#4a5a2a", "#060c16"), 620 + k);
  for (let k = 0; k < 14; k++) tuft(g, -80 + k * 95, 1420, 60, 8, -0.1, K(p, "#3a4a22", "#050a14"), 640 + k);
  // welcome sign: KAMPUNG SAJANG + direction sign PERIAS
  g.strokeStyle = K(p, "#5a5a56", "#0a0f1a"); g.lineWidth = 8; g.beginPath(); g.moveTo(560, 1180); g.lineTo(560, 900); g.moveTo(860, 1170); g.lineTo(860, 900); g.stroke();
  g.fillStyle = K(p, "#2a6a4a", "#0c2a24"); g.fillRect(520, 880, 380, 170); g.strokeStyle = K(p, "#f0ead8", "#5a7a8a"); g.lineWidth = 4; g.strokeRect(530, 890, 360, 150);
  txt(g, "SELAMAT DATANG KE", 710, 918, 22, K(p, "#f0ead8", "#8aa8b8"), 700, "center");
  txt(g, "KAMPUNG SAJANG", 710, 962, 40, K(p, "#f4f0e2", "#a8c4d4"), 800, "center");
  txt(g, "JERANTUT, PAHANG", 710, 1012, 20, K(p, "#f0ead8", "#8aa8b8"), 600, "center");
  g.strokeStyle = K(p, "#5a5a56", "#0a0f1a"); g.lineWidth = 6; g.beginPath(); g.moveTo(140, 1250); g.lineTo(140, 1060); g.stroke();
  g.fillStyle = K(p, "#2a4a8a", "#0c1a3a"); g.beginPath(); g.moveTo(60, 1060); g.lineTo(250, 1060); g.lineTo(280, 1085); g.lineTo(250, 1110); g.lineTo(60, 1110); g.closePath(); g.fill(); g.strokeStyle = K(p, "#f0ead8", "#5a7a9a"); g.lineWidth = 3; g.stroke();
  txt(g, "PERIAS", 150, 1086, 28, K(p, "#f4f0e2", "#a8b8d8"), 800, "center");
  // fence posts + wooden gate of the near house
  g.fillStyle = K(p, "#6a5236", "#070b15"); for (let k = 0; k < 8; k++) g.fillRect(-100 + k * 70, 1000 - 10, 10, 60);
}
function rooster(c: C2, p: Pal, x: number, y: number, s: number, t: number) {
  c.save(); c.translate(x, y); c.scale(s, s); c.fillStyle = K(p, "#6a3a22", "#05080f");
  c.beginPath(); c.ellipse(0, -20, 18, 13, -0.2, 0, TAU); c.fill(); const nb = Math.sin(t * 1.3) * 3; c.beginPath(); c.arc(14, -36 + nb, 7, 0, TAU); c.fill();
  c.fillStyle = K(p, "#a82a20", "#1a0a10"); c.beginPath(); c.arc(14, -44 + nb, 4, 0, TAU); c.fill();
  c.fillStyle = K(p, "#2a3a2a", "#03050a"); c.beginPath(); c.moveTo(-14, -26); c.quadraticCurveTo(-34, -50, -30, -16); c.quadraticCurveTo(-24, -20, -14, -16); c.fill();
  c.strokeStyle = K(p, "#a88a3a", "#0a0e16"); c.lineWidth = 2; c.beginPath(); c.moveTo(-2, -8); c.lineTo(-3, 4); c.moveTo(4, -8); c.lineTo(5, 4); c.stroke(); c.restore();
}
function drawJeA(c: C2, p: Pal, t: number, L: LayerFn) {
  const cr = cricketsOn(t), mi = mist(t);
  L(0.6); full(c, p, "je:back", (g) => jeBack(g, p));
  glow(c, p, 180 - 170 + 0.5 * 340 * 0.16 + 10, 1000 - 360 * 0.55, 90, "255,200,140", 0.5); // window glow of the near house
  for (let k = 0; k < 3; k++) glow(c, p, 850 + k * 50, 892, 30, "255,200,140", 0.4); // surau windows
  for (let k = 0; k < 18; k++) { const fx = hs(k, 650) * W, fy = 800 + hs(k, 651) * 300 + 10 * Math.sin(t * 0.8 + k), a = cr * (0.5 + 0.5 * Math.sin(t * 2.3 + k * 1.7)); if (!lit(p)) { glow(c, p, fx, fy, 10, "200,255,150", 0.7 * a); } }
  fogBand(c, p, 960, 90, 0.4 * mi, t, 11); fogBand(c, p, 1150, 70, 0.3 * mi, t * 0.7, 12);
  L(1);
  rooster(c, p, 300, 1000 - 10, 1.4, t);
  // an oil lamp (pelita) on the near verandah, its flame breathing
  const fl = flick(t); c.fillStyle = K(p, "#5a4a36", "#05080f"); c.fillRect(300, 1000 - 360 * 0.28 - 22, 14, 20); glow(c, p, 307, 1000 - 360 * 0.28 - 30, 40, "255,190,110", 0.8 * fl);
  c.fillStyle = K(p, "#ffe2a0", "#ffd890"); c.beginPath(); c.ellipse(307, 1000 - 360 * 0.28 - 30, 3, 6 * fl, 0, 0, TAU); c.fill();
  cat(c, p, 980 - 30 * Math.sin(t * 0.25), 1240, 1.2, t, 0, -1);
  L(1.6); c.save(); c.filter = "blur(9px)"; c.fillStyle = K(p, "#1a1410", "#02040a"); banana(c, p, 1100, 1900, 700, 690, c.fillStyle as string); c.restore(); c.filter = "none";
}
const jeALights = (t: number): Light[] => [spot(240, 230, 1000, 0.18, MOON), spot(710, 960, 380, 0.3, MOON), spot(307, 870, 260, 0.45 * flick(t), WARM), spot(900, 880, 300, 0.25, WARM), spot(130, 820, 300, 0.25, WARM)];
// ---- b) residents step out with torches (own gait; footsteps SFX range does not cover this shot)
const JB_W = [{ x0: 200, y: JGY, k: 0.9, seed: 71, who: "kawan" }, { x0: -170, y: JGY + 30, k: 0.95, seed: 72, who: "penduduk" }, { x0: 380, y: JGY - 70, k: 0.6, seed: 73, who: "penduduk" }] as const;
const JB_PER = 1.2;
function jbWalker(i: number, t: number) {
  const M = JB_W[i], h = Math.round(ADULT * M.k), wp = walkPhase(t), ph = (wp ?? (TAU * (t - J_15)) / JB_PER) + i * 0.9, x = M.x0 + walkDistance(Math.max(0, ph - i * 0.9), h, { stride: 0.75 });
  const aim: P2 = [x + 0.9 * h, M.y + 0.08 * h];
  return { M, h, ph, x, aim };
}
function drawJeB(c: C2, p: Pal, t: number, L: LayerFn) {
  const cr = cricketsOn(t), mi = mist(t);
  L(0.6); full(c, p, "je:back", (g) => jeBack(g, p));
  for (let k = 0; k < 3; k++) glow(c, p, 850 + k * 50, 892, 30, "255,200,140", 0.4);
  // the near house's door opens: warm spill (window turned on)
  glow(c, p, 66, 830, 140, "255,200,140", 0.6);
  for (let k = 0; k < 14; k++) { const fx = hs(k, 660) * W, fy = 820 + hs(k, 661) * 260, a = cr * (0.5 + 0.5 * Math.sin(t * 2.1 + k)); if (!lit(p)) glow(c, p, fx, fy, 10, "200,255,150", 0.6 * a); }
  fogBand(c, p, 980, 90, 0.4 * mi, t, 13);
  L(1);
  // mother in tudung watching from the stairs of the near house (still)
  const hm = Math.round(ADULT * 0.62); mak(c, p, 330, 1000, hm, p.fig, { dir: 1, idle: { t, seed: 74, amount: 0.5 } }, { t, seed: 74, act: "worry" });
  const order = [2, 0, 1];
  for (const i of order) {
    const w = jbWalker(i, t);
    shadowAt(c, p, w.x, w.M.y, w.h * 0.12);
    const pose = torchPose(w.x, w.M.y, w.h, 1, w.aim, { walk: w.ph, stride: 0.75, head: 0.06, idle: { t, seed: w.M.seed, amount: 0.3 } });
    if (w.M.who === "kawan") kawan(c, p, w.x, w.M.y, w.h, p.fig, pose, { t, seed: w.M.seed, act: "torch" });
    else penduduk(c, p, w.x, w.M.y, w.h, p.fig, pose, { t, seed: w.M.seed, act: "stand", old: w.M.seed === 72 });
    glow(c, p, ...torchLens(w.x, w.M.y, w.h, 1, w.aim), 28, "255,236,200", 0.75);
  }
  fogBand(c, p, 1330, 80, 0.25 * mi, t, 14);
  L(1.6); c.save(); c.filter = "blur(9px)"; c.fillStyle = K(p, "#1a1410", "#02040a"); banana(c, p, 1110, 1900, 720, 691, c.fillStyle as string); c.restore(); c.filter = "none";
}
function jeBLights(t: number): Light[] {
  const L: Light[] = [spot(240, 230, 1000, 0.16, MOON), spot(66, 830, 340, 0.4, WARM), spot(900, 880, 300, 0.2, WARM)];
  for (let i = 0; i < JB_W.length; i++) { const w = jbWalker(i, t); L.push(cone(torchLens(w.x, w.M.y, w.h, 1, w.aim), w.aim, 130 * w.M.k + 30, 0.55 * flick(t + i), TORCH, 0.6)); }
  return L;
}
// ---- c) top-down map of the two kampung, 20+ houses lighting up
const JH = (() => { const out: P2[] = []; for (let k = 0; k < 26; k++) { const cl = k < 15 ? 0 : 1, c0: P2 = cl ? [740, 760] : [360, 1080]; out.push([c0[0] + (hs(k, 701) - 0.5) * (cl ? 300 : 420), c0[1] + (hs(k, 702) - 0.5) * (cl ? 240 : 300)]); } return out; })();
function jeMap(g: C2, p: Pal) {
  g.fillStyle = K(p, "#ddd2b4", "#18223a"); g.fillRect(-PAD, -PAD, W + 2 * PAD, H + 2 * PAD);
  g.fillStyle = K(p, "rgba(120,100,70,0.08)", "rgba(0,0,0,0.12)"); for (let k = 0; k < 500; k++) g.fillRect(hs(k, 703) * (W + 2 * PAD) - PAD, hs(k, 704) * (H + 2 * PAD) - PAD, 3, 3);
  g.fillStyle = K(p, "rgba(80,90,50,0.5)", "rgba(40,60,80,0.5)"); for (let k = 0; k < 900; k++) { const x = hs(k, 705) * (W + 2 * PAD) - PAD, y = hs(k, 706) * (H + 2 * PAD) - PAD; if (JH.some((h) => Math.hypot(h[0] - x, h[1] - y) < 60)) continue; g.beginPath(); g.arc(x, y, 3, 0, TAU); g.fill(); } // rubber + kampung trees
  g.strokeStyle = K(p, "#9ab0b4", "#2c4266"); g.lineWidth = 26; g.beginPath(); g.moveTo(W + PAD, 300); g.bezierCurveTo(800, 500, 1000, 1000, 600, 1400); g.lineTo(400, H + PAD); g.stroke(); // river
  g.strokeStyle = K(p, "#f2ead6", "#5a6688"); g.lineWidth = 10; g.beginPath(); g.moveTo(-PAD, 1250); g.bezierCurveTo(200, 1180, 400, 1000, 560, 920); g.bezierCurveTo(700, 860, 760, 700, 700, 450); g.stroke();
  g.strokeStyle = K(p, "#5a4a36", "#1a2238"); g.lineWidth = 1.5; g.beginPath(); g.moveTo(-PAD, 1250); g.bezierCurveTo(200, 1180, 400, 1000, 560, 920); g.bezierCurveTo(700, 860, 760, 700, 700, 450); g.stroke();
  for (const [x, y] of JH) { g.fillStyle = K(p, "#7a6a50", "#2a3450"); g.save(); g.translate(x, y); g.fillRect(-14, -10, 28, 20); g.beginPath(); g.moveTo(-17, -10); g.lineTo(0, -22); g.lineTo(17, -10); g.fill(); g.restore(); }
  g.save(); g.translate(900, 1380); g.strokeStyle = K(p, "#3a2e1e", "#8090b0"); g.fillStyle = g.strokeStyle as string; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 30, 0, TAU); g.stroke(); g.beginPath(); g.moveTo(0, -26); g.lineTo(7, 0); g.lineTo(-7, 0); g.closePath(); g.fill(); g.font = FONT(22, 700); g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("U", 0, -44); g.restore();
}
const JH_ORDER = JH.map((_, i) => i).sort((a, b) => hs(a, 707) - hs(b, 707)).slice(0, 22);
function drawJeC(c: C2, p: Pal, t: number, L: LayerFn) {
  L(1); full(c, p, "jc:map", (g) => jeMap(g, p));
  const kn = Math.max(knockK(t, J_DK), knockK(t, J_DK + 0.3), knockK(t, J_DK + 0.6));
  JH_ORDER.forEach((i, n) => {
    const t0 = J_20 + 0.05 + n * 0.085, a = move(t, t0, t0 + 0.2, 0, 1); if (a <= 0) return; const [x, y] = JH[i], s = 1 + 0.25 * kn;
    glow(c, p, x, y, 46 * s, "255,190,110", 0.75 * a); c.fillStyle = K(p, `rgba(200,120,40,${a})`, `rgba(255,214,140,${a})`);
    c.save(); c.translate(x, y); c.scale(s, s); c.fillRect(-14, -10, 28, 20); c.beginPath(); c.moveTo(-17, -10); c.lineTo(0, -22); c.lineTo(17, -10); c.fill(); c.restore();
    for (let k = 0; k < 3; k++) ripple(c, p, x, y, t, J_DK + k * 0.3, 70);
  });
  const cnt = Math.min(22, Math.max(0, Math.floor((t - J_20 - 0.05) / 0.085) + 1));
  mapLabel(c, p, 360, 1290, "KG SAJANG", 1, 30); mapLabel(c, p, 760, 600, "PERIAS", 1, 30);
  void cnt;
}
const jeCLights = (t: number): Light[] => [spot(540, 960, 1100, 0.4, [235, 225, 210]), spot(360, 1080, 380, 0.2 * move(t, J_20, J_20 + 1.5, 0, 1), WARM), spot(740, 760, 320, 0.2 * move(t, J_20 + 1, J_20 + 2, 0, 1), WARM)];
function drawJerantut(c: C2, p: Pal, _u: number, t: number, L: LayerFn) { const s = jeSec(t); if (s === 0) drawJeA(c, p, t, L); else if (s === 1) drawJeB(c, p, t, L); else drawJeC(c, p, t, L); }
const jerantutLights = (_u: number, t: number) => [jeALights, jeBLights, jeCLights][jeSec(t)](t);
const jerantutCam = (u: number, t: number): Cam => {
  if (jeSec(t) === 2) { const kn = knockK(t, J_DK); return { z: move(t, J_20, JEB, 1.0, 1.08) + 0.012 * kn, cx: 560, cy: 960, rot: 0 }; }
  if (jeSec(t) === 1) { const w = jbWalker(0, t); return { z: 1.1, cx: clamp(w.x + 260, 480, 640), cy: 1000, rot: 0 }; }
  return cuts([{ a: JEA, z0: 1.04, z1: 1.12, cx0: 560, cy0: 980, cx1: 620, cy1: 960 }], J_15)(u, t);
};

// LOOP helper from scenesA (resolved at load; falls back to the local door when absent)
type HookDraw = (c: C2, p: Pal, L: LayerFn, t: number, u?: number) => void;
const SAX = SA as unknown as Record<string, unknown>;
const hookDraw = (SAX.drawFrontDoor ?? SAX.drawHookDoor ?? SAX.drawHookFrame ?? SAX.drawDoorHook ?? SAX.drawHookFrame0) as HookDraw | undefined;
const hookCam0 = SAX.HOOK_CAM0 as Cam | undefined;
const hookLightsA = SAX.hookLights as ((t: number, wide?: number) => Light[]) | undefined;
const hookAmb = typeof SAX.HOOK_AMB === "number" ? (SAX.HOOK_AMB as number) : 0.12;
/** the final soft knock in 'unknown' (no SFX there): a little dust drifting from the top of the door frame */
function softDust(c: C2, p: Pal, t: number) {
  for (let k = 0; k < 16; k++) { const q = t - U_KN - hs(k, 911) * 0.15; if (q < 0 || q > 1.6) continue; c.fillStyle = K(p, `rgba(120,100,70,${(0.6 * (1 - q / 1.6)).toFixed(3)})`, `rgba(210,200,180,${(0.55 * (1 - q / 1.6)).toFixed(3)})`); c.beginPath(); c.arc(330 + hs(k, 912) * 420 + 10 * Math.sin(q * 3 + k), 330 + q * q * 160 + q * 60, 2.2, 0, TAU); c.fill(); }
}
// =================================================================================================
// 5. UNKNOWN (45.09-50.53): a case board under a desk lamp: photos of empty porches, cards with places/dates, red strings, "PUNCA: ?";
//    a police notebook on the desk; slow pan ending on "PUNCA: ?" at [siasat]; [mengetuk]: back to the inside of a door: one soft knock.
const [UNA, UNB] = SHOT_RANGE("unknown");
const U_SI = CUE("siasat"), U_ME = CUE("mengetuk"), U_KN = U_ME + 0.35;
function polaroid(g: C2, p: Pal, x: number, y: number, w: number, rot: number, seed: number, cap: string) {
  g.save(); g.translate(x, y); g.rotate(rot);
  g.fillStyle = K(p, "rgba(30,20,10,0.35)", "rgba(0,0,0,0.5)"); g.fillRect(-w / 2 + 6, -w * 0.6 + 8, w, w * 1.2);
  g.fillStyle = K(p, "#f2eee2", "#2a3044"); g.fillRect(-w / 2, -w * 0.6, w, w * 1.2);
  const ix = -w / 2 + w * 0.07, iy = -w * 0.53, iw = w * 0.86, ih = w * 0.86;
  // night-vision grey photo of an empty porch: gate bars, tiles, a door, timestamp
  g.fillStyle = K(p, "#5a5e5a", "#121a24"); g.fillRect(ix, iy, iw, ih);
  g.fillStyle = K(p, "#8a8e86", "#1e2836"); g.beginPath(); g.moveTo(ix, iy + ih * 0.65); g.lineTo(ix + iw, iy + ih * 0.6); g.lineTo(ix + iw, iy + ih); g.lineTo(ix, iy + ih); g.fill();
  g.fillStyle = K(p, "#3a3e3a", "#0a1018"); g.fillRect(ix + iw * (0.2 + 0.3 * hs(seed, 1)), iy + ih * 0.22, iw * 0.24, ih * 0.42);
  g.strokeStyle = K(p, "#2a2e2a", "#060a10"); g.lineWidth = 1.6; g.beginPath(); for (let k = 0; k < 9; k++) { const gx = ix + (k / 8) * iw; g.moveTo(gx, iy + ih * 0.5); g.lineTo(gx, iy + ih * 0.85); } g.moveTo(ix, iy + ih * 0.5); g.lineTo(ix + iw, iy + ih * 0.5); g.stroke();
  g.fillStyle = K(p, "rgba(240,240,230,0.85)", "rgba(200,220,210,0.7)"); g.font = FONT(w * 0.065, 700); g.textAlign = "left"; g.textBaseline = "middle"; g.fillText("00:27:" + String(10 + Math.floor(hs(seed, 2) * 49)), ix + 4, iy + 10);
  g.fillStyle = K(p, "#2a2418", "#9aa4c0"); g.font = FONT(w * 0.085, 700); g.textAlign = "center"; g.fillText(cap, 0, w * 0.5);
  g.fillStyle = K(p, "#b0201a", "#c83a2a"); g.beginPath(); g.arc(0, -w * 0.56, 7, 0, TAU); g.fill(); // pin
  g.restore();
}
function card(g: C2, p: Pal, x: number, y: number, w: number, h: number, rot: number, lines: string[], size: number, big = false) {
  g.save(); g.translate(x, y); g.rotate(rot);
  g.fillStyle = K(p, "rgba(30,20,10,0.35)", "rgba(0,0,0,0.5)"); g.fillRect(-w / 2 + 5, -h / 2 + 7, w, h);
  g.fillStyle = big ? K(p, "#f4e6a8", "#2e3046") : K(p, "#f2eee2", "#262c40"); g.fillRect(-w / 2, -h / 2, w, h);
  if (!big) { g.strokeStyle = K(p, "rgba(170,60,50,0.5)", "rgba(120,60,70,0.5)"); g.lineWidth = 1.5; g.beginPath(); g.moveTo(-w / 2, -h / 2 + size * 1.3); g.lineTo(w / 2, -h / 2 + size * 1.3); g.stroke(); }
  lines.forEach((s, i) => txt(g, s, 0, -h / 2 + size * (big ? 1.0 : 0.75) + i * size * 1.35, i === 0 ? size : size * 0.82, big ? K(p, "#8a1a12", "#ff7060") : K(p, "#1a140e", "#c8d0e8"), i === 0 ? 800 : 600, "center"));
  g.fillStyle = K(p, "#b0201a", "#c83a2a"); g.beginPath(); g.arc(0, -h / 2 + 4, 7, 0, TAU); g.fill();
  g.restore();
}
const UB_PINS: P2[] = [[200, 560], [520, 600], [860, 560], [240, 980], [820, 1000], [540, 820]];
function caseBoard(g: C2, p: Pal) {
  g.fillStyle = K(p, "#4a4236", "#05080f"); g.fillRect(-PAD, -PAD, W + 2 * PAD, H + 2 * PAD);
  // cork board
  g.fillStyle = K(p, "#a8845a", "#16141e"); g.fillRect(40, 400, 1000, 860); g.strokeStyle = K(p, "#5a3a22", "#070a12"); g.lineWidth = 22; g.strokeRect(40, 400, 1000, 860);
  g.fillStyle = K(p, "rgba(80,50,20,0.35)", "rgba(0,0,0,0.25)"); for (let k = 0; k < 900; k++) g.fillRect(50 + hs(k, 801) * 980, 410 + hs(k, 802) * 840, 2, 2);
  polaroid(g, p, 200, 600, 230, -0.06, 1, "TAMAN VISTANA"); polaroid(g, p, 860, 600, 230, 0.05, 2, "TAMAN AMIRA");
  polaroid(g, p, 240, 1030, 220, 0.04, 3, "MERGONG"); polaroid(g, p, 830, 1040, 220, -0.05, 4, "KG SAJANG");
  card(g, p, 520, 560, 260, 120, 0.02, ["LANGGAR, KEDAH", "OGOS 2026"], 26); card(g, p, 540, 1150, 300, 110, -0.02, ["JERANTUT, PAHANG", "29 OKT 2026"], 24);
  card(g, p, 520, 1000, 210, 90, 0.03, ["CCTV", "12.27 PAGI"], 24);
  // red strings between the pins → centre card
  g.strokeStyle = K(p, "#a8201a", "#a8342a"); g.lineWidth = 3;
  for (const q of UB_PINS.slice(0, 5)) { g.beginPath(); g.moveTo(q[0], q[1] - 120); g.quadraticCurveTo((q[0] + 540) / 2, (q[1] + 800) / 2 + 30, 540, 770); g.stroke(); }
  card(g, p, 540, 820, 330, 150, -0.015, ["PUNCA: ?"], 58, true);
  // desk edge + notebook + mug + walkie-talkie + cap
  g.fillStyle = K(p, "#6a4a2c", "#070b14"); g.fillRect(-PAD, 1380, W + 2 * PAD, H); g.strokeStyle = ink(p); g.lineWidth = 3; g.beginPath(); g.moveTo(-PAD, 1380); g.lineTo(W + PAD, 1380); g.stroke();
  g.save(); g.translate(400, 1600); g.rotate(-0.05); g.fillStyle = K(p, "#1e2a4a", "#0a1020"); g.fillRect(-250, -150, 500, 320); g.fillStyle = K(p, "#f2eee2", "#262c40"); g.fillRect(-235, -140, 230, 300); g.fillRect(5, -140, 230, 300);
  g.strokeStyle = K(p, "rgba(80,110,160,0.5)", "rgba(80,100,140,0.4)"); g.lineWidth = 1.2; for (let k = 0; k < 12; k++) { g.beginPath(); g.moveTo(-225, -100 + k * 22); g.lineTo(-15, -100 + k * 22); g.moveTo(15, -100 + k * 22); g.lineTo(225, -100 + k * 22); g.stroke(); }
  txt(g, "SIASATAN", -120, -118, 22, K(p, "#1a2a5a", "#a8b8e0"), 800, "center");
  const hw = ["Ketukan pintu, tingkap", "& pagar waktu malam", "Tiada orang dilihat", "Rondaan ditambah"]; hw.forEach((s, i) => txt(g, s, -222, -80 + i * 44, 17, K(p, "#1a2a5a", "#a8b8e0"), 500));
  txt(g, "Punca: ?", 30, -80, 24, K(p, "#8a1a12", "#ff7060"), 800); txt(g, "Masih disiasat", 30, -36, 17, K(p, "#1a2a5a", "#a8b8e0"), 500);
  g.restore();
  g.fillStyle = K(p, "#d8d0c0", "#1a2234"); g.beginPath(); g.ellipse(860, 1500, 70, 22, 0, 0, TAU); g.fill(); g.fillRect(790, 1500, 140, 130); g.beginPath(); g.ellipse(860, 1630, 70, 22, 0, 0, TAU); g.fill(); g.strokeStyle = ink(p); g.lineWidth = 3; g.strokeRect(790, 1500, 140, 130);
  g.fillStyle = K(p, "#2a2a2a", "#03050a"); g.fillRect(960, 1460, 60, 170); g.fillRect(984, 1400, 10, 60); g.fillStyle = K(p, "#5a5a56", "#121a28"); for (let k = 0; k < 5; k++) g.fillRect(970, 1480 + k * 14, 40, 6);
}
function doorLocal(c: C2, p: Pal, L: LayerFn, t: number, kn: number) {
  // shared door composition (fallback if scenesA does not export its hook helper): inside of the front door at night
  const sh = kn * 3 * Math.sin(t * 90);
  L(1); full(c, p, "dr:room", (g) => {
    g.fillStyle = K(p, "#7a6a52", "#060a13"); g.fillRect(-PAD, -PAD, W + 2 * PAD, H + 2 * PAD);
    g.fillStyle = K(p, "#9a8a70", "#0a0f1a"); g.fillRect(-PAD, 1420, W + 2 * PAD, H); // floor tiles
    g.strokeStyle = K(p, "rgba(60,50,30,0.35)", "rgba(0,0,0,0.4)"); g.lineWidth = 1.5; for (let k = -6; k <= 6; k++) { g.beginPath(); g.moveTo(540 + k * 120, 1420); g.lineTo(540 + k * 300, H + PAD); g.stroke(); }
    // calendar on the wall (left) + light switch (right)
    g.fillStyle = K(p, "#f2eee2", "#1e2436"); g.fillRect(40, 560, 170, 240); g.fillStyle = K(p, "#a82a20", "#3a1418"); g.fillRect(40, 560, 170, 50); txt(g, "OGOS", 125, 586, 26, K(p, "#f8f2e0", "#5a3a40"), 800, "center");
    g.fillStyle = K(p, "#3a3226", "#3a4258"); for (let i = 0; i < 5; i++) for (let j = 0; j < 7; j++) g.fillRect(52 + j * 22, 626 + i * 32, 12, 12);
    g.fillStyle = K(p, "#e8e4d8", "#1a2032"); g.fillRect(900, 860, 60, 90); g.strokeStyle = ink(p); g.lineWidth = 2; g.strokeRect(900, 860, 60, 90); g.fillStyle = K(p, "#a8a498", "#2a3040"); g.fillRect(918, 880, 24, 20);
    // mat + slippers
    g.fillStyle = K(p, "#6a2a2a", "#0e0c16"); g.fillRect(300, 1460, 480, 160); g.strokeStyle = K(p, "#c8a050", "#2a2a30"); g.lineWidth = 4; g.strokeRect(316, 1474, 448, 132);
    for (const [sx, sy, a, col] of [[440, 1530, -0.2, "#3a5a8a"], [500, 1545, 0.1, "#3a5a8a"], [620, 1520, 0.25, "#a84a3a"]] as const) { g.save(); g.translate(sx, sy); g.rotate(a); g.fillStyle = K(p, col, "#0a1020"); g.beginPath(); g.ellipse(0, 0, 44, 16, 0, 0, TAU); g.fill(); g.strokeStyle = ink(p); g.lineWidth = 3; g.beginPath(); g.moveTo(-10, -14); g.quadraticCurveTo(10, 0, -10, 14); g.stroke(); g.restore(); }
  });
  // the door itself (shakes on knocks): frame + panels + key in the lock + light line under it
  c.save(); c.translate(sh, 0);
  c.fillStyle = K(p, "#5a3a22", "#070a12"); c.fillRect(250, 380, 580, 1060);
  c.fillStyle = K(p, "#7a5432", "#0c1120"); c.fillRect(280, 400, 520, 1020);
  c.strokeStyle = K(p, "#4a2e18", "#05070d"); c.lineWidth = 4; for (const [px, py, pw, ph] of [[320, 450, 190, 380], [570, 450, 190, 380], [320, 900, 190, 460], [570, 900, 190, 460]] as const) { c.strokeRect(px, py, pw, ph); c.strokeRect(px + 14, py + 14, pw - 28, ph - 28); }
  if (lit(p)) { c.strokeStyle = "rgba(60,36,16,0.35)"; c.lineWidth = 1.2; for (let k = 0; k < 30; k++) { const x = 290 + hs(k, 901) * 500; c.beginPath(); c.moveTo(x, 405); c.quadraticCurveTo(x + 8, 900, x - 4, 1415); c.stroke(); } }
  c.fillStyle = K(p, "#c8b070", "#2a2a24"); c.fillRect(735, 860, 34, 120); c.beginPath(); c.arc(752, 900, 22, 0, TAU); c.fill(); c.strokeStyle = ink(p); c.lineWidth = 3; c.stroke();
  c.fillStyle = ink(p); c.beginPath(); c.arc(752, 950, 6, 0, TAU); c.fill();
  // key with a tag, swinging a little after knocks
  const ks = 0.08 * Math.sin(t * 2.1) + 0.5 * kn * Math.sin(t * 25);
  c.save(); c.translate(752, 950); c.rotate(ks); c.fillStyle = K(p, "#d8d0b8", "#3a4258"); c.fillRect(-4, 0, 8, 34); c.beginPath(); c.arc(0, 44, 12, 0, TAU); c.fill();
  c.strokeStyle = K(p, "#8a8a84", "#2a3040"); c.lineWidth = 3; c.beginPath(); c.arc(0, 66, 12, 0, TAU); c.stroke(); c.fillStyle = K(p, "#c8302a", "#3a1418"); c.fillRect(-14, 76, 28, 34); c.restore();
  c.restore();
  // porch light leaking under the door (and through the edges)
  c.fillStyle = K(p, "#ffe8b0", "#ffcc88"); c.fillRect(280, 1418, 520, 5);
  glow(c, p, 540, 1430, 320, "255,196,120", 0.5); glow(c, p, 540, 1420, 120, "255,210,150", 0.6);
  // dust drifting down from the top of the frame on the knock
  for (let k = 0; k < 18; k++) { const q = t - U_KN - hs(k, 911) * 0.15; if (q < 0 || q > 2) continue; c.fillStyle = K(p, `rgba(120,100,70,${(0.6 * (1 - q / 2)).toFixed(3)})`, `rgba(200,190,170,${(0.5 * (1 - q / 2)).toFixed(3)})`); c.beginPath(); c.arc(300 + hs(k, 912) * 480 + 10 * Math.sin(q * 3 + k), 390 + q * q * 160 + q * 60, 2, 0, TAU); c.fill(); }
}
const doorLights = (t: number): Light[] => [spot(540, 1440, 700, 0.55, PORCH), spot(540, 900, 900, 0.12, MOON), spot(540, 1460, 300, 0.3 + 0.04 * heartPulse(t), PORCH)];
function drawUnknown(c: C2, p: Pal, _u: number, t: number, L: LayerFn) {
  if (t >= U_ME) { if (hookDraw) { hookDraw(c, p, L, t, 0); softDust(c, p, t); } else doorLocal(c, p, L, t, knockK(t, U_KN) * 0.6); return; }
  L(1); full(c, p, "un:board", (g) => caseBoard(g, p));
  // living: mug steam, the lamp's moth, a ceiling fan's slow shadow, a string trembling
  coilSmoke(c, p, 860, 1480, t, 160);
  glow(c, p, 1000, 260, 260, "255,210,150", 0.5); moth(c, p, 1000, 300, t, 88, 60);
  const fa = t * 6; c.fillStyle = K(p, "rgba(30,24,16,0.12)", "rgba(0,0,0,0.18)"); for (let k = 0; k < 3; k++) { const a = fa + (k / 3) * TAU; c.beginPath(); c.ellipse(540 + Math.cos(a) * 300, 700 + Math.sin(a) * 120, 260, 30, a, 0, TAU); c.fill(); }
  // "PUNCA: ?" question mark pulses softly with the heartbeat
  glow(c, p, 540, 820, 220, "255,120,90", 0.12 + 0.12 * heartPulse(t));
}
const unknownLights = (_u: number, t: number): Light[] => t >= U_ME ? (hookLightsA ? hookLightsA(t, 0) : doorLights(t)) : [spot(980, 300, 900, 0.55, WARM), spot(540, 820, 420, 0.35 + 0.08 * heartPulse(t), WARM), spot(400, 1600, 500, 0.3, WARM)];
const unknownCam = (_u: number, t: number): Cam => t >= U_ME ? (hookCam0 ? { z: move(t, U_ME, UNB, 1.14, 1.2) + 0.006 * knockK(t, U_KN), cx: hookCam0.cx, cy: hookCam0.cy - 20, rot: 0 } : { z: move(t, U_ME, UNB, 1.12, 1.18) + 0.01 * knockK(t, U_KN), cx: 540, cy: 960, rot: 0 })
  : t < U_SI ? { z: move(t, UNA, U_SI, 1.2, 1.25), cx: move(t, UNA, U_SI, 300, 480), cy: move(t, UNA, U_SI, 760, 820), rot: 0 }
  : { z: move(t, U_SI, U_ME, 1.25, 1.45), cx: move(t, U_SI, U_ME, 480, 540), cy: 860, rot: 0 };

// =================================================================================================
// 6. QUESTION (50.53-54.89): back to the hook composition: the inside of the front door, porch light under it; ends EXACTLY on hook
//    frame 0 (loop). Uses the A agent's exported helper when present (SA.drawHookDoor + HOOK_CAM0 + hookLights + HOOK_AMB); else the
//    local stand-in doorLocal() (same idea).
const [QUA, QUB] = SHOT_RANGE("question");
const qz = (t: number) => move(t, QUA, QUB - 0.12, 0, 1);
const LOCAL_CAM0: Cam = { z: 1.32, cx: 560, cy: 960, rot: 0 };
function drawQuestion(c: C2, p: Pal, _u: number, t: number, L: LayerFn) {
  if (hookDraw) { hookDraw(c, p, L, t, 0); return; }
  doorLocal(c, p, L, t, 0);
}
const questionLights = (_u: number, t: number): Light[] => hookLightsA ? hookLightsA(t, 1 - qz(t)) : doorLights(t);
const questionCam = (_u: number, t: number): Cam => {
  const e = hookCam0 ?? LOCAL_CAM0, q = qz(t);
  return { z: lerp(Math.max(1.0, e.z - 0.1), e.z, q * q) + 0.01 * heartPulse(t) * (1 - q), cx: lerp(e.cx + 10, e.cx, q), cy: lerp(e.cy + 30, e.cy, q), rot: 0 };
};

// ================================================================= assembly
const [ENA, ENB] = SHOT_RANGE("end");
export const SHOTS_B: Shot[] = [
  { name: "mesej", a: MEA, b: MEB, draw: drawMesej, lights: mesejLights, dust: 0.25, amb: () => 0.16,
    cam: cuts([{ a: MEA, z0: 1.0, z1: 1.06, cx0: 540, cy0: 960, cx1: 540, cy1: 940 }, { a: M_JA, z0: 1.38, z1: 1.46, cx0: 520, cy0: 990, cx1: 525, cy1: 985 }], MEB) },
  { name: "polis", a: POA, b: POB, draw: drawPolis, lights: polisLights, dust: 0.3, tint: "blue", amb: (_u, t) => [0.14, 0.14, 0.16, 0.13][poSec(t)], cam: polisCam },
  { name: "mergong", a: MGA, b: MGB, draw: drawMergong, lights: mergongLights, dust: 0.15, amb: () => 0.26, cam: mergongCam },
  { name: "jerantut", a: JEA, b: JEB, draw: drawJerantut, lights: jerantutLights, dust: 0.3, amb: (_u, t) => [0.12, 0.12, 0.24][jeSec(t)], cam: jerantutCam },
  { name: "unknown", a: UNA, b: UNB, draw: drawUnknown, lights: unknownLights, dust: 0.35, amb: (_u, t) => (t >= U_ME ? (hookDraw ? hookAmb : 0.1) : 0.18), cam: unknownCam },
  { name: "question", a: QUA, b: QUB, draw: drawQuestion, lights: questionLights, dust: 0.3, amb: (_u, t) => (hookDraw ? hookAmb : 0.1) + 0.04 * (1 - qz(t)), cam: questionCam },
  { name: "end", a: ENA, b: ENB, draw: (c) => { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = "#000"; c.fillRect(0, 0, W, H); c.restore(); }, lights: () => [], amb: () => 0, cam: () => ({ z: 1.04, cx: 540, cy: 960, rot: 0 }) },
];
void knock3; void fogSheet;
