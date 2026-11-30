// Horror11 "Kakak" (Tinta Suluh 08), shots A: hook, place, nenek, missing. QUALITY v2 + playbook (moving frame 0, loop ending).
// Every time comes from timeline.json via types.ts (CUE / SHOT_RANGE / walkPhase / cricketsOn / mist). Two passes (dark navy / lit woodcut
// paper) multiplied by the light map; parallax L(depth); static detail cached ONCE per pass (p.mode) in offscreen canvases, only living
// details drawn per frame. People from ./cast (rig v4) sized with sizeFor. MINORS: the girls only small / side / from behind, calm.
// LOOP: drawSlippersRock() + HOOK_CAM0 + hookLights() are exported so the B agent's "question" shot ends on the identical frame-0 composition.
import { C2, Pal } from "../horror1/paint";
import { Shot, Light, Cam, SHOT_RANGE, CUE, DAWN, NOON, SUNRISE, CLOUD, move, settle, walkPhase, cricketsOn, mist } from "./types";
import { lit, fg, fogBand, hash, clamp, lerp, cuts, gust } from "./kit";
import { kanak, kanakPair, selipar, mak, kawan, sizeFor, walkDistance } from "./cast";

const TAU = Math.PI * 2;
type P2 = [number, number];
const pc = (p: Pal, l: string, d: string) => (lit(p) ? l : d);
const shade = (p: Pal, a = 0.42) => (lit(p) ? `rgba(26,16,10,${a})` : `rgba(0,0,0,${a * 0.9})`);
const sst = (a: number, b: number, x: number) => { const q = clamp((x - a) / (b - a)); return q * q * (3 - 2 * q); };
const pos = (x: number) => Math.max(0, x);

// palette (lit paper woodcut / dark navy)
const LEAF = (p: Pal) => pc(p, "#5e7040", "#0a1424"), LEAF2 = (p: Pal) => pc(p, "#46582c", "#08111f"), LEAF3 = (p: Pal) => pc(p, "#86965a", "#0e1a2c");
const BARK = (p: Pal) => pc(p, "#7a6a52", "#0b1222"), BARK2 = (p: Pal) => pc(p, "#5e4e3a", "#080e1a");
const MOSS = (p: Pal) => pc(p, "#8e9e50", "#0c1828"), MOSS2 = (p: Pal) => pc(p, "#6c7c3a", "#0a1424");
const LAT = (p: Pal) => pc(p, "#b25a3a", "#1e1424"), LAT2 = (p: Pal) => pc(p, "#8e4228", "#160f1c"), LAT3 = (p: Pal) => pc(p, "#cf8058", "#2a1c30");
const SOIL = (p: Pal) => pc(p, "#8a5a3a", "#0a0c18"), SOIL2 = (p: Pal) => pc(p, "#a46e48", "#0d1020"), MUD = (p: Pal) => pc(p, "#5e4630", "#05080f");
const WOOD = (p: Pal) => pc(p, "#9a7a54", "#0f1626"), WOOD2 = (p: Pal) => pc(p, "#76593a", "#0b111f"), ZINC = (p: Pal) => pc(p, "#a8a69a", "#18223a"), RUST = (p: Pal) => pc(p, "#9a5a34", "#1a1426");
const PINK = (p: Pal) => pc(p, "#e6809c", "#3c2440"), PINK2 = (p: Pal) => pc(p, "#c45a78", "#2c1a30"), YEL = (p: Pal) => pc(p, "#ecc642", "#3c3a26"), YEL2 = (p: Pal) => pc(p, "#c89c22", "#2c2a1a");
const BOUG = (p: Pal) => pc(p, "#d0407a", "#2e1632"), WATER = (p: Pal) => pc(p, "#8c9aa0", "#16243e");

// ------------------------------------------------------------------ offscreen cache (per key + pass)
const CACHE = new Map<string, HTMLCanvasElement>();
function cached(c: C2, p: Pal, key: string, x: number, y: number, w: number, h: number, s: number, fn: (k: C2) => void) {
  const id = key + "|" + p.mode; let cv = CACHE.get(id);
  if (!cv) { cv = document.createElement("canvas"); cv.width = Math.ceil(w * s); cv.height = Math.ceil(h * s); const k = cv.getContext("2d")!; k.setTransform(s, 0, 0, s, -x * s, -y * s); k.lineCap = "round"; k.lineJoin = "round"; fn(k); CACHE.set(id, cv); }
  c.drawImage(cv, x, y, w, h);
}

// ------------------------------------------------------------------ small life kit
function glowDot(c: C2, x: number, y: number, r: number, a: number, rgb = "255,240,210") {
  const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${rgb},${clamp(a)})`); g.addColorStop(0.22, `rgba(${rgb},${clamp(a * 0.45)})`); g.addColorStop(1, `rgba(${rgb},0)`);
  c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r);
}
function flyer(c: C2, x: number, y: number, s: number, flap: number, fill: string) {
  c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, s * 0.22, s * 0.1, 0, 0, TAU); c.fill(); const up = (flap - 0.5) * s * 0.9;
  for (const sd of [-1, 1]) { c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + sd * s * 0.5, y - up - s * 0.1, x + sd * s, y - up * 0.6); c.quadraticCurveTo(x + sd * s * 0.3, y + s * 0.05, x, y + s * 0.05); c.fill(); }
}
/** white egret: slow wing beat (flying) or standing in the shallows */
function egret(c: C2, p: Pal, x: number, y: number, s: number, t: number, flying: boolean, dir = 1) {
  c.save(); c.translate(x, y); c.scale(dir, 1); c.fillStyle = pc(p, "#f6f2e6", "#3a4a6a"); c.strokeStyle = c.fillStyle as string;
  if (flying) { const f = Math.sin(t * 4.2); c.beginPath(); c.ellipse(0, 0, s * 0.5, s * 0.12, 0, 0, TAU); c.fill(); c.lineWidth = s * 0.05; c.beginPath(); c.moveTo(s * 0.45, -s * 0.02); c.quadraticCurveTo(s * 0.62, -s * 0.12, s * 0.7, -s * 0.04); c.stroke();
    for (const k of [0, 1]) { c.beginPath(); c.moveTo(-s * 0.1, 0); c.quadraticCurveTo(-s * 0.05, -s * 0.5 * f - s * 0.1, -s * 0.45 + k * 0.1 * s, -s * 0.7 * f); c.lineTo(s * 0.2, 0); c.fill(); }
  } else { c.beginPath(); c.ellipse(0, -s * 0.5, s * 0.3, s * 0.14, -0.4, 0, TAU); c.fill(); c.lineWidth = s * 0.06; const nb = Math.sin(t * 0.8) * 0.06;
    c.beginPath(); c.moveTo(s * 0.2, -s * 0.6); c.quadraticCurveTo(s * 0.12, -s * 0.9, s * (0.28 + nb), -s * 1.0); c.stroke(); c.lineWidth = s * 0.03; c.strokeStyle = pc(p, "#2a2018", "#04060c"); c.beginPath(); c.moveTo(-s * 0.02, -s * 0.4); c.lineTo(0, 0); c.moveTo(s * 0.06, -s * 0.4); c.lineTo(s * 0.1, 0); c.stroke(); }
  c.restore();
}
function drip(c: C2, p: Pal, x: number, y0: number, y1: number, t: number, per: number, seed: number, s = 1) {
  const q = ((t + seed * per) % per) / per, fallQ = clamp((q - 0.55) / 0.2);
  c.fillStyle = pc(p, "rgba(236,240,240,0.9)", "rgba(140,170,220,0.6)");
  if (q < 0.55) { const g = q / 0.55; c.beginPath(); c.ellipse(x, y0 + 2 * g * s, (1.2 + 1.2 * g) * s, (1.5 + 2 * g) * s, 0, 0, TAU); c.fill(); }
  else if (fallQ < 1) { c.beginPath(); c.ellipse(x, lerp(y0, y1, fallQ * fallQ), 1.5 * s, 3 * s, 0, 0, TAU); c.fill(); }
  const rq = clamp((q - 0.75) / 0.25); if (rq > 0 && rq < 1) { c.strokeStyle = pc(p, `rgba(240,240,230,${0.6 * (1 - rq)})`, `rgba(140,170,220,${0.4 * (1 - rq)})`); c.lineWidth = 0.8 * s; c.beginPath(); c.ellipse(x, y1, (3 + 14 * rq) * s, (3 + 14 * rq) * s * 0.3, 0, 0, TAU); c.stroke(); }
}
function dew(c: C2, p: Pal, x0: number, x1: number, y0: number, y1: number, n: number, t: number, seed: number, r = 1.8) {
  for (let i = 0; i < n; i++) { const x = lerp(x0, x1, hash(seed + i * 1.31)), y = lerp(y0, y1, hash(seed + i * 2.77)), g = Math.pow(pos(Math.sin(t * 0.9 + i * 2.3 + seed)), 4);
    c.fillStyle = pc(p, `rgba(255,252,240,${0.35 + 0.6 * g})`, `rgba(150,180,230,${0.2 + 0.4 * g})`); c.beginPath(); c.arc(x, y, r * (0.7 + 0.6 * g), 0, TAU); c.fill(); }
}
/** falling rain streaks inside a box (deterministic): n drops, len, speed px/s, slant */
function rain(c: C2, p: Pal, x0: number, x1: number, y0: number, y1: number, n: number, t: number, seed: number, len: number, speed: number, lw: number, a = 1) {
  c.strokeStyle = pc(p, `rgba(240,244,246,${0.55 * a})`, `rgba(150,176,220,${0.45 * a})`); c.lineWidth = lw; c.lineCap = "round"; c.beginPath();
  const span = y1 - y0 + len;
  for (let i = 0; i < n; i++) { const sp = speed * (0.8 + 0.4 * hash(seed + i * 3.1)), y = y0 - len + ((hash(seed + i * 1.7) * span + t * sp) % span), x = lerp(x0, x1, hash(seed + i * 2.3)) + (y - y0) * 0.08;
    c.moveTo(x, y); c.lineTo(x + len * 0.08, y + len); }
  c.stroke();
}
/** splash crowns where drops land (period per, random-ish positions along a surface) */
function splashes(c: C2, p: Pal, pts: P2[], t: number, per: number, s: number, seed: number) {
  pts.forEach(([x, y], i) => { const q = (((t + hash(seed + i) * per) % per) + per) % per / per; if (q > 0.35) return; const k = q / 0.35, a = 1 - k;
    c.strokeStyle = pc(p, `rgba(246,248,246,${0.75 * a})`, `rgba(150,180,226,${0.5 * a})`); c.lineWidth = 0.9 * s; c.beginPath(); c.ellipse(x, y, s * (2 + 9 * k), s * (0.6 + 2.6 * k), 0, 0, TAU); c.stroke();
    c.fillStyle = c.strokeStyle as string; for (let j = 0; j < 4; j++) { const a2 = Math.PI + (j + 0.5) * Math.PI / 4; c.beginPath(); c.arc(x + Math.cos(a2) * s * (3 + 7 * k), y + Math.sin(a2) * s * 6 * Math.sin(k * Math.PI) - s * 2 * k, s * 0.7, 0, TAU); c.fill(); } });
}
function leaf(c: C2, p: Pal, x: number, y: number, L: number, a: number, w: number, fill: string, vein = true) {
  c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = fill; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(L * 0.45, -w * L, L, 0); c.quadraticCurveTo(L * 0.45, w * L, 0, 0); c.fill();
  if (vein && lit(p) && L > 16) { c.strokeStyle = "rgba(30,26,12,0.5)"; c.lineWidth = Math.max(0.6, L * 0.018); c.beginPath(); c.moveTo(0, 0); c.lineTo(L * 0.95, 0); c.stroke(); }
  c.restore();
}
function fern(c: C2, p: Pal, x: number, y: number, L: number, a: number, sway: number, fill: string, lw = 1.6) {
  const n = 18, side = Math.cos(a) >= 0 ? 1 : -1, pts: [number, number, number][] = []; let px = x, py = y, ang = a + sway * 0.05;
  for (let i = 0; i <= n; i++) { pts.push([px, py, ang]); ang += side * (0.05 + 0.02 * i / n) + sway * 0.012; px += Math.cos(ang) * L / n; py += Math.sin(ang) * L / n; }
  c.strokeStyle = fill; c.fillStyle = fill; c.lineCap = "round"; c.lineWidth = lw; c.beginPath(); pts.forEach(([qx, qy], i) => (i ? c.lineTo(qx, qy) : c.moveTo(qx, qy))); c.stroke();
  c.beginPath();
  for (let i = 1; i < n; i++) { const [qx, qy, qa] = pts[i], pl = L * (0.2 * Math.sin((i / n) * Math.PI) + 0.03), pw = pl * 0.22;
    for (const sd of [-1, 1]) { const b = qa + sd * 1.15, ex = qx + Math.cos(b) * pl, ey = qy + Math.sin(b) * pl + pl * 0.15, nx = Math.cos(b + Math.PI / 2) * pw, ny = Math.sin(b + Math.PI / 2) * pw;
      c.moveTo(qx, qy); c.quadraticCurveTo((qx + ex) / 2 + nx, (qy + ey) / 2 + ny, ex, ey); c.quadraticCurveTo((qx + ex) / 2 - nx, (qy + ey) / 2 - ny, qx, qy); } }
  c.fill();
}
function litter(c: C2, p: Pal, x0: number, x1: number, y0: number, y1: number, n: number, seed: number, s = 1) {
  const cols = lit(p) ? ["#8a6a44", "#a08058", "#6e5434", "#b49468", "#7a7448"] : ["#0a1020", "#0c1324", "#080d1a", "#0e1628", "#0a1222"];
  for (let i = 0; i < n; i++) { const q = hash(seed + i * 1.13), x = x0 + hash(seed + i * 2.71) * (x1 - x0), y = lerp(y0, y1, q), k = s * (0.5 + 0.8 * q) * (0.7 + 0.6 * hash(seed + i * 3.3));
    c.save(); c.translate(x, y); c.rotate(hash(seed + i * 5.9) * TAU); c.scale(1, 0.45); c.fillStyle = cols[i % 5]; c.beginPath(); c.moveTo(-12 * k, 0); c.quadraticCurveTo(0, -6 * k, 12 * k, 0); c.quadraticCurveTo(0, 6 * k, -12 * k, 0); c.fill(); c.restore(); }
}
function grassTufts(c: C2, p: Pal, x0: number, x1: number, y0: number, y1: number, n: number, seed: number, h: number, t: number, wind: number, col?: string) {
  c.strokeStyle = col ?? LEAF3(p); c.lineCap = "round";
  for (let i = 0; i < n; i++) { const x = lerp(x0, x1, hash(seed + i * 1.9)), y = lerp(y0, y1, hash(seed + i * 3.3)), hh = h * (0.6 + 0.6 * hash(seed + i)) * (0.6 + 0.4 * (y - y0) / Math.max(1, y1 - y0));
    c.lineWidth = Math.max(1, hh * 0.04); c.beginPath(); for (let j = 0; j < 5; j++) { const b = (j - 2) * 0.22 + wind * (0.25 + 0.1 * Math.sin(t * 1.3 + i)); c.moveTo(x, y); c.quadraticCurveTo(x + Math.sin(b) * hh * 0.4, y - hh * 0.6, x + Math.sin(b) * hh, y - hh + Math.abs(b) * hh * 0.3); } c.stroke(); }
}
const groundShadow = (c: C2, p: Pal, x: number, y: number, rx: number, ry: number, a = 0.4) => { c.fillStyle = shade(p, a); c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fill(); };
function chicken(c: C2, p: Pal, x: number, y: number, s: number, t: number, seed: number, dir = 1) {
  const peck = Math.pow(pos(Math.sin(t * 1.6 + seed * 2)), 8);
  c.save(); c.translate(x, y); c.scale(dir, 1); c.fillStyle = pc(p, hash(seed) > 0.5 ? "#8a4a2a" : "#e8e0cc", "#0a0e1a");
  c.beginPath(); c.ellipse(0, -s * 0.45, s * 0.42, s * 0.3, -0.15, 0, TAU); c.fill();
  c.beginPath(); c.moveTo(-s * 0.35, -s * 0.55); c.quadraticCurveTo(-s * 0.7, -s * 1.0, -s * 0.55, -s * 0.4); c.fill(); // tail
  const hx = s * 0.38, hy = -s * (0.75 - 0.5 * peck); c.beginPath(); c.arc(hx + s * 0.12 * peck, hy, s * 0.15, 0, TAU); c.fill();
  c.fillStyle = pc(p, "#c42a1a", "#2a1020"); c.beginPath(); c.arc(hx + s * 0.1 * peck, hy - s * 0.15, s * 0.07, 0, TAU); c.fill();
  c.fillStyle = pc(p, "#d8a030", "#1a1a20"); c.beginPath(); c.moveTo(hx + s * 0.13 + s * 0.12 * peck, hy); c.lineTo(hx + s * 0.28 + s * 0.12 * peck, hy + s * 0.04); c.lineTo(hx + s * 0.13 + s * 0.12 * peck, hy + s * 0.07); c.fill();
  c.strokeStyle = pc(p, "#c08a30", "#0a0e1a"); c.lineWidth = Math.max(1, s * 0.05); c.beginPath(); c.moveTo(-s * 0.05, -s * 0.2); c.lineTo(-s * 0.08, 0); c.moveTo(s * 0.1, -s * 0.2); c.lineTo(s * 0.12, 0); c.stroke();
  c.restore();
}
function cat(c: C2, p: Pal, x: number, y: number, s: number, t: number) {
  c.save(); c.translate(x, y); c.fillStyle = pc(p, "#6a5240", "#04060c");
  c.beginPath(); c.ellipse(0, -s * 0.28, s * 0.5, s * 0.26, 0, 0, TAU); c.fill(); c.beginPath(); c.arc(s * 0.45, -s * 0.5, s * 0.2, 0, TAU); c.fill();
  c.beginPath(); c.moveTo(s * 0.33, -s * 0.62); c.lineTo(s * 0.36, -s * 0.8); c.lineTo(s * 0.46, -s * 0.66); c.moveTo(s * 0.5, -s * 0.66); c.lineTo(s * 0.6, -s * 0.8); c.lineTo(s * 0.62, -s * 0.6); c.fill();
  const tw = Math.sin(t * 1.2) * 0.3; c.strokeStyle = c.fillStyle as string; c.lineWidth = s * 0.08; c.lineCap = "round"; c.beginPath(); c.moveTo(-s * 0.45, -s * 0.2); c.quadraticCurveTo(-s * 0.8, -s * 0.1, -s * (0.7 + 0.2 * tw), -s * (0.55 + 0.2 * tw)); c.stroke();
  if (lit(p)) { c.strokeStyle = "rgba(240,220,170,0.7)"; c.lineWidth = 1; c.beginPath(); c.moveTo(s * 0.5, -s * 0.52); c.lineTo(s * 0.58, -s * 0.52); c.stroke(); }
  c.restore();
}
function dragonfly(c: C2, p: Pal, x: number, y: number, s: number, t: number) {
  c.save(); c.translate(x, y); c.strokeStyle = pc(p, "#3a5a6a", "#0a1020"); c.lineWidth = s * 0.08; c.beginPath(); c.moveTo(-s, 0); c.lineTo(s * 0.3, 0); c.stroke();
  c.fillStyle = pc(p, "rgba(230,240,250,0.55)", "rgba(120,150,200,0.35)"); const f = 0.3 + 0.7 * Math.abs(Math.sin(t * 40));
  for (const sd of [-1, 1]) { c.beginPath(); c.ellipse(0, sd * s * 0.35 * f, s * 0.12, s * 0.4 * f, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(-s * 0.2, sd * s * 0.3 * f, s * 0.1, s * 0.35 * f, 0, 0, TAU); c.fill(); }
  c.restore();
}
function butterfly(c: C2, p: Pal, x: number, y: number, s: number, t: number, col: string) {
  const f = Math.abs(Math.sin(t * 9)); c.fillStyle = col;
  for (const sd of [-1, 1]) { c.beginPath(); c.ellipse(x + sd * s * 0.5 * f, y - s * 0.2, s * 0.5 * f + 1, s * 0.45, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(x + sd * s * 0.35 * f, y + s * 0.25, s * 0.3 * f + 1, s * 0.3, 0, 0, TAU); c.fill(); }
}
function frog(c: C2, p: Pal, x: number, y: number, s: number, t: number) {
  const th = 0.5 + 0.5 * Math.sin(t * 6); c.fillStyle = pc(p, "#6a7a3a", "#060a14");
  c.beginPath(); c.ellipse(x, y - s * 0.3, s * 0.5, s * 0.3, -0.2, 0, TAU); c.fill(); c.beginPath(); c.ellipse(x + s * 0.4, y - s * 0.45, s * 0.22, s * 0.18, 0, 0, TAU); c.fill();
  c.fillStyle = pc(p, "#d8d0a0", "#1a2238"); c.beginPath(); c.ellipse(x + s * 0.35, y - s * 0.18, s * 0.16 * (0.6 + 0.6 * th), s * 0.1 * (0.6 + 0.6 * th), 0, 0, TAU); c.fill(); // throat
  c.fillStyle = pc(p, "#1a1a10", "#000"); c.beginPath(); c.arc(x + s * 0.45, y - s * 0.55, s * 0.06, 0, TAU); c.fill();
}
function snail(c: C2, p: Pal, x: number, y: number, s: number) {
  c.fillStyle = pc(p, "#c8b48a", "#141c30"); c.beginPath(); c.ellipse(x, y, s * 0.8, s * 0.18, 0, 0, TAU); c.fill();
  c.fillStyle = pc(p, "#8a6038", "#0e1426"); c.beginPath(); c.arc(x - s * 0.1, y - s * 0.4, s * 0.42, 0, TAU); c.fill();
  if (lit(p)) { c.strokeStyle = "rgba(40,24,10,0.7)"; c.lineWidth = 1; c.beginPath(); c.arc(x - s * 0.1, y - s * 0.4, s * 0.25, 0, 5); c.stroke(); }
  c.strokeStyle = pc(p, "#c8b48a", "#141c30"); c.lineWidth = 1; c.beginPath(); c.moveTo(x + s * 0.6, y - s * 0.1); c.lineTo(x + s * 0.75, y - s * 0.4); c.stroke();
}
function web(c: C2, p: Pal, x: number, y: number, r: number, t: number, seed: number) {
  c.save(); c.translate(x, y); c.strokeStyle = pc(p, "rgba(240,236,220,0.55)", "rgba(120,140,180,0.35)"); c.lineWidth = 0.8; c.beginPath();
  const n = 12; for (let i = 0; i < n; i++) { const a = (i / n) * TAU + hash(seed + i) * 0.2; c.moveTo(0, 0); c.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
  for (let k = 1; k < 8; k++) { const rr = (k / 8) * r; for (let i = 0; i <= n; i++) { const a = (i / n) * TAU; if (i === 0) c.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); else c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } }
  c.stroke();
  for (let i = 0; i < 14; i++) { const a = hash(seed + i * 7.1) * TAU, q = (0.2 + 0.8 * hash(seed + i * 2.3)) * r, g = 0.4 + 0.6 * Math.pow(pos(Math.sin(t * 0.8 + i * 1.9)), 3); c.fillStyle = pc(p, `rgba(255,252,236,${0.5 + 0.5 * g})`, `rgba(150,180,230,${0.3 + 0.4 * g})`); c.beginPath(); c.arc(Math.cos(a) * q, Math.sin(a) * q, 1.2 + g, 0, TAU); c.fill(); }
  c.restore();
}

// ------------------------------------------------------------------ Sarawak kampung kit
/** coconut palm: curved ringed trunk + crown of drooping fronds + nut cluster. sway = live frond motion */
function coconut(k: C2, p: Pal, x: number, yb: number, h: number, lean: number, seed: number, sway = 0, fill?: string) {
  const top: P2 = [x + lean * h, yb - h], mid: P2 = [x + lean * h * 0.15, yb - h * 0.55];
  k.strokeStyle = fill ?? BARK(p); k.lineWidth = h * 0.045; k.lineCap = "round"; k.beginPath(); k.moveTo(x, yb); k.quadraticCurveTo(mid[0], mid[1], top[0], top[1]); k.stroke();
  if (!fill && lit(p) && h > 150) { k.strokeStyle = "rgba(40,28,16,0.5)"; k.lineWidth = 1; for (let i = 1; i < 14; i++) { const q = i / 14, bx = (1 - q) * (1 - q) * x + 2 * (1 - q) * q * mid[0] + q * q * top[0], by = (1 - q) * (1 - q) * yb + 2 * (1 - q) * q * mid[1] + q * q * top[1]; k.beginPath(); k.moveTo(bx - h * 0.022, by); k.lineTo(bx + h * 0.022, by - 2); k.stroke(); } }
  const n = 10;
  for (let i = 0; i < n; i++) {
    const a0 = -Math.PI / 2 + (i - (n - 1) / 2) * 0.36 + (hash(seed + i) - 0.5) * 0.2, L = h * (0.32 + 0.1 * hash(seed + i * 2)), sw = sway * (0.06 + 0.04 * hash(seed + i * 3)) * Math.sin(seed + i);
    const droop = 0.9 + 0.5 * Math.abs(Math.cos(a0)), ex = top[0] + Math.cos(a0 + sw) * L, ey = top[1] + Math.sin(a0) * L * 0.4 + L * droop * 0.55, cx = top[0] + Math.cos(a0 + sw) * L * 0.55, cy = top[1] + Math.sin(a0) * L * 0.55 - L * 0.12;
    k.strokeStyle = fill ?? (i % 2 ? LEAF(p) : LEAF2(p)); k.fillStyle = k.strokeStyle; k.lineWidth = Math.max(1, h * 0.008); k.beginPath(); k.moveTo(top[0], top[1]); k.quadraticCurveTo(cx, cy, ex, ey); k.stroke();
    k.lineWidth = Math.max(1, h * 0.006); k.beginPath();
    for (let j = 1; j < 16; j++) { const q = j / 16, bx = (1 - q) * (1 - q) * top[0] + 2 * (1 - q) * q * cx + q * q * ex, by = (1 - q) * (1 - q) * top[1] + 2 * (1 - q) * q * cy + q * q * ey, ll = L * 0.2 * Math.sin(q * Math.PI * 0.9 + 0.2);
      k.moveTo(bx, by); k.lineTo(bx + ll * 0.35, by + ll); k.moveTo(bx, by); k.lineTo(bx - ll * 0.35, by + ll * 0.9); }
    k.stroke();
  }
  k.fillStyle = fill ?? pc(p, "#7a6a30", "#0a1020"); for (let i = 0; i < 5; i++) { k.beginPath(); k.arc(top[0] + (i - 2) * h * 0.018, top[1] + h * 0.03 + (i % 2) * h * 0.015, h * 0.022, 0, TAU); k.fill(); }
}
function banana(k: C2, p: Pal, x: number, yb: number, h: number, seed: number, sway = 0) {
  k.strokeStyle = pc(p, "#7e8a50", "#0c1626"); k.lineWidth = h * 0.07; k.beginPath(); k.moveTo(x, yb); k.lineTo(x + h * 0.02, yb - h * 0.6); k.stroke();
  for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (i - 3) * 0.45 + sway * 0.05 * Math.sin(i + seed), L = h * (0.45 + 0.15 * hash(seed + i)), tx = x + h * 0.02;
    k.save(); k.translate(tx, yb - h * 0.6); k.rotate(a + Math.PI / 2); k.fillStyle = i % 2 ? LEAF(p) : LEAF3(p); k.beginPath(); k.moveTo(0, 0); k.quadraticCurveTo(L * 0.25, -L * 0.5, L * 0.12, -L); k.quadraticCurveTo(-L * 0.15, -L * 0.5, 0, 0); k.fill();
    if (lit(p)) { k.strokeStyle = "rgba(30,30,10,0.45)"; k.lineWidth = 1; k.beginPath(); k.moveTo(0, 0); k.quadraticCurveTo(L * 0.05, -L * 0.5, L * 0.12, -L); for (let j = 1; j < 8; j++) { const q = j / 8; k.moveTo(L * 0.05 * q * 2, -L * q); k.lineTo(L * 0.18, -L * q + L * 0.05); } k.stroke(); }
    k.restore(); }
}
/** bunga kertas (bougainvillea) in a pot or as a bush */
function bougainvillea(k: C2, p: Pal, x: number, y: number, s: number, seed: number, pot = true) {
  if (pot) { k.fillStyle = pc(p, "#a4583a", "#140e1a"); k.beginPath(); k.moveTo(x - s * 0.3, y - s * 0.4); k.lineTo(x + s * 0.3, y - s * 0.4); k.lineTo(x + s * 0.22, y); k.lineTo(x - s * 0.22, y); k.fill(); }
  const cy = y - s * (pot ? 0.75 : 0.4);
  for (let i = 0; i < 24; i++) { const a = hash(seed + i) * TAU, r = s * 0.45 * Math.sqrt(hash(seed + i * 2.2)); leaf(k, p, x + Math.cos(a) * r, cy + Math.sin(a) * r * 0.7, s * 0.18, a, 0.35, LEAF2(p), false); }
  k.fillStyle = BOUG(p); for (let i = 0; i < 26; i++) { const a = hash(seed + i * 3.1) * TAU, r = s * 0.5 * Math.sqrt(hash(seed + i * 4.4)); k.beginPath(); k.arc(x + Math.cos(a) * r, cy + Math.sin(a) * r * 0.7 - s * 0.05, s * 0.05, 0, TAU); k.fill(); }
}
/** Sarawak Malay stilt house (side/front elevation): posts, plank walls, louvre windows, door, verandah with railing + stairs, zinc gable roof */
type HouseOpt = { ver?: -1 | 0 | 1; seed: number; stilt?: number; tank?: boolean; pots?: boolean; line?: boolean; lamp?: boolean };
function stiltHouse(k: C2, p: Pal, x: number, yb: number, w: number, h: number, o: HouseOpt) {
  const sd = o.seed, st = h * (o.stilt ?? 0.3), fy = yb - st, wh = h * 0.42, ry = fy - wh, rh = h * 0.28, vw = o.ver ? w * 0.32 : 0, vx = o.ver === -1 ? x - vw : x + w;
  // stilts + cross braces + shade under the floor
  k.fillStyle = shade(p, 0.45); k.fillRect(x - vw * (o.ver === -1 ? 1 : 0), fy, w + vw, st);
  k.strokeStyle = WOOD2(p); k.lineWidth = Math.max(2, w * 0.022);
  const xs: number[] = []; for (let i = 0; i <= 5; i++) xs.push(x + (w * i) / 5); if (o.ver) for (let i = 1; i <= 2; i++) xs.push(o.ver === -1 ? x - (vw * i) / 2 : x + w + (vw * i) / 2);
  for (const px of xs) { k.beginPath(); k.moveTo(px, fy); k.lineTo(px, yb); k.stroke(); }
  k.lineWidth = Math.max(1, w * 0.008); k.beginPath(); for (let i = 0; i < 5; i++) { k.moveTo(x + (w * i) / 5, fy + st * 0.2); k.lineTo(x + (w * (i + 1)) / 5, yb - st * 0.15); } k.stroke();
  // floor beam
  k.fillStyle = WOOD2(p); k.fillRect(x - (o.ver === -1 ? vw : 0) - 6, fy - 8, w + vw + 12, 12);
  // walls: planks
  k.fillStyle = WOOD(p); k.fillRect(x, ry, w, wh);
  if (lit(p)) { k.strokeStyle = "rgba(50,30,14,0.45)"; k.lineWidth = 1; k.beginPath(); for (let y = ry + 9; y < fy; y += 9) { k.moveTo(x, y); k.lineTo(x + w, y); } k.stroke(); k.strokeStyle = "rgba(255,240,210,0.25)"; k.beginPath(); for (let y = ry + 10; y < fy; y += 18) { k.moveTo(x, y); k.lineTo(x + w, y); } k.stroke(); }
  else { k.strokeStyle = "rgba(0,0,0,0.35)"; k.lineWidth = 1; k.beginPath(); for (let y = ry + 9; y < fy; y += 9) { k.moveTo(x, y); k.lineTo(x + w, y); } k.stroke(); }
  // louvre windows + a door
  const nwin = Math.max(1, Math.round(w / 140));
  for (let i = 0; i < nwin; i++) { const wx = x + w * (0.12 + (0.62 * i) / Math.max(1, nwin - 1 || 1)) * (nwin === 1 ? 2.5 : 1), wwid = w * 0.14, wy = ry + wh * 0.2, whh = wh * 0.5;
    if (wx + wwid > x + w * 0.78) continue;
    k.fillStyle = pc(p, "#3a2a1a", "#05080f"); k.fillRect(wx, wy, wwid, whh); k.strokeStyle = pc(p, "#c8b088", "#1c2640"); k.lineWidth = 2;
    k.beginPath(); for (let j = 1; j < 7; j++) { k.moveTo(wx + 2, wy + (whh * j) / 7); k.lineTo(wx + wwid - 2, wy + (whh * j) / 7 - 2); } k.stroke();
    k.strokeStyle = WOOD2(p); k.lineWidth = 3; k.strokeRect(wx, wy, wwid, whh); k.beginPath(); k.moveTo(wx + wwid / 2, wy); k.lineTo(wx + wwid / 2, wy + whh); k.stroke();
    if (o.lamp) glowDot(k, wx + wwid / 2, wy + whh / 2, wwid * 0.7, 0.35, "255,214,160"); }
  const dx = x + w * 0.8, dwid = w * 0.13; k.fillStyle = pc(p, "#5a4028", "#070b16"); k.fillRect(dx, ry + wh * 0.12, dwid, wh * 0.88); k.strokeStyle = WOOD2(p); k.lineWidth = 3; k.strokeRect(dx, ry + wh * 0.12, dwid, wh * 0.88);
  k.fillStyle = pc(p, "#d8c090", "#1a2238"); k.beginPath(); k.arc(dx + dwid * 0.8, ry + wh * 0.6, 2.5, 0, TAU); k.fill();
  // gable roof (zinc, corrugation lines, rust streaks) + ridge cap + fascia
  const ov = w * 0.08; k.fillStyle = ZINC(p); k.beginPath(); k.moveTo(x - ov, ry + 4); k.lineTo(x + w * 0.12, ry - rh); k.lineTo(x + w * 0.88, ry - rh); k.lineTo(x + w + ov, ry + 4); k.closePath(); k.fill();
  k.save(); k.clip(); k.strokeStyle = pc(p, "rgba(60,58,50,0.45)", "rgba(0,0,0,0.35)"); k.lineWidth = 1.2; k.beginPath(); for (let xx = x - ov; xx < x + w + ov; xx += 7) { k.moveTo(xx, ry + 6); k.lineTo(xx + (xx - x - w / 2) * 0.05, ry - rh); } k.stroke();
  k.fillStyle = RUST(p); for (let i = 0; i < 9; i++) { const rx = x - ov + hash(sd + i * 2.2) * (w + 2 * ov); k.globalAlpha = 0.45; k.fillRect(rx, ry - rh * hash(sd + i), 6 + 14 * hash(sd + i * 3), rh * (0.3 + 0.7 * hash(sd + i * 4))); } k.globalAlpha = 1; k.restore();
  k.strokeStyle = pc(p, "#6e6a5c", "#0c1426"); k.lineWidth = 5; k.beginPath(); k.moveTo(x + w * 0.12, ry - rh); k.lineTo(x + w * 0.88, ry - rh); k.stroke();
  k.strokeStyle = WOOD2(p); k.lineWidth = 4; k.beginPath(); k.moveTo(x - ov, ry + 5); k.lineTo(x + w + ov, ry + 5); k.stroke();
  if (lit(p)) { k.strokeStyle = p.ink; k.lineWidth = 1.6; k.strokeRect(x, ry, w, wh); }
  // verandah: floor, posts, small lean-to roof, railing balusters, stairs to the ground
  if (o.ver) {
    const vl = Math.min(vx, vx + (o.ver === -1 ? 0 : vw)), vr = vl + vw;
    k.fillStyle = WOOD(p); k.fillRect(vl, fy - 10, vw, 10);
    k.fillStyle = ZINC(p); k.beginPath(); k.moveTo(o.ver === -1 ? x : x + w, ry + wh * 0.05); k.lineTo(o.ver === -1 ? vl - ov * 0.6 : vr + ov * 0.6, ry + wh * 0.22); k.lineTo(o.ver === -1 ? vl - ov * 0.6 : vr + ov * 0.6, ry + wh * 0.28); k.lineTo(o.ver === -1 ? x : x + w, ry + wh * 0.12); k.fill();
    k.strokeStyle = WOOD2(p); k.lineWidth = Math.max(2, w * 0.014); k.beginPath(); for (const px of [vl + 4, vr - 4]) { k.moveTo(px, fy - 10); k.lineTo(px, ry + wh * 0.2); } k.stroke();
    const rt = fy - 10 - wh * 0.36; k.lineWidth = 4; k.beginPath(); k.moveTo(vl, rt); k.lineTo(vr, rt); k.stroke(); k.lineWidth = 2; k.beginPath(); for (let bx = vl + 8; bx < vr - 4; bx += 11) { k.moveTo(bx, rt); k.lineTo(bx, fy - 10); } k.stroke();
    // stairs down from the verandah front
    const sx0 = o.ver === -1 ? vl : vr, sdir = o.ver === -1 ? -1 : 1, sw = st * 0.75; k.strokeStyle = WOOD2(p); k.lineWidth = 4; k.beginPath(); k.moveTo(sx0, fy); k.lineTo(sx0 + sdir * sw, yb); k.moveTo(sx0 - sdir * 12, fy); k.lineTo(sx0 + sdir * (sw - 12), yb); k.stroke();
    k.lineWidth = 3; k.beginPath(); for (let i = 1; i < 6; i++) { const q = i / 6; k.moveTo(sx0 + sdir * sw * q - sdir * 14, fy + st * q); k.lineTo(sx0 + sdir * sw * q + 2 * sdir, fy + st * q); } k.stroke();
    if (o.pots) for (let i = 0; i < 3; i++) bougainvillea(k, p, vl + vw * (0.2 + 0.3 * i), fy - 10, wh * 0.22, sd + i * 5);
  }
  if (o.tank) { const tx = o.ver === 1 ? x - w * 0.12 : x + w + 10; k.fillStyle = pc(p, "#5a7a9a", "#0e1830"); k.beginPath(); k.ellipse(tx, fy - wh * 0.15, w * 0.06, wh * 0.18, 0, 0, TAU); k.fill(); k.fillRect(tx - w * 0.06, fy - wh * 0.15, w * 0.12, wh * 0.15 + 4); }
}
/** clothesline with batik sarongs + a small shirt, cloth hems swaying live */
function clothesline(c: C2, p: Pal, x0: number, y0: number, x1: number, y1: number, t: number, seed: number, wind: number, s = 1) {
  c.strokeStyle = pc(p, "#3a3028", "#05080f"); c.lineWidth = 1.5 * s; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 + 18 * s, x1, y1); c.stroke();
  const cols = lit(p) ? ["#a4483a", "#3a5a8a", "#c8a040", "#6a3a6a", "#e8e0cc"] : ["#1e1626", "#121c34", "#22202a", "#1a1428", "#202a44"];
  const n = 5; for (let i = 0; i < n; i++) { const q = (i + 0.6) / (n + 0.4), cx = lerp(x0, x1, q), cy = lerp(y0, y1, q) + 18 * s * 4 * q * (1 - q), ww = (30 + 26 * hash(seed + i)) * s, hh = (60 + 40 * hash(seed + i * 2)) * s * (i === 4 ? 0.5 : 1), sw = wind * (6 + 6 * hash(i)) * Math.sin(t * 1.4 + i * 1.7) * s;
    c.fillStyle = cols[(i + seed) % 5]; c.beginPath(); c.moveTo(cx - ww / 2, cy); c.lineTo(cx + ww / 2, cy); c.quadraticCurveTo(cx + ww / 2 + sw * 0.5, cy + hh * 0.6, cx + ww / 2 + sw, cy + hh); c.lineTo(cx - ww / 2 + sw, cy + hh); c.quadraticCurveTo(cx - ww / 2 + sw * 0.5, cy + hh * 0.6, cx - ww / 2, cy); c.fill();
    if (lit(p) && i !== 4) { c.strokeStyle = "rgba(250,236,200,0.6)"; c.lineWidth = 1.2 * s; c.beginPath(); for (let j = 1; j < 4; j++) { const yy = cy + (hh * j) / 4; c.moveTo(cx - ww / 2 + sw * j / 4 + 3, yy); for (let m = 0; m < 4; m++) c.lineTo(cx - ww / 2 + sw * j / 4 + 3 + (ww - 6) * (m + 1) / 4, yy + (m % 2 ? -3 : 3) * s); } c.stroke(); }
    c.fillStyle = pc(p, "#d8c8a0", "#1a2238"); c.fillRect(cx - ww * 0.3, cy - 3 * s, 3 * s, 7 * s); c.fillRect(cx + ww * 0.3, cy - 3 * s, 3 * s, 7 * s); }
}
function motorbike(k: C2, p: Pal, x: number, y: number, s: number) {
  k.fillStyle = pc(p, "#2a2a30", "#04060c"); k.strokeStyle = k.fillStyle as string; k.lineWidth = s * 0.06;
  for (const wx of [-0.55, 0.55]) { k.beginPath(); k.arc(x + wx * s, y - s * 0.28, s * 0.27, 0, TAU); k.stroke(); k.beginPath(); k.arc(x + wx * s, y - s * 0.28, s * 0.06, 0, TAU); k.fill(); }
  k.fillStyle = pc(p, "#8a2a2a", "#140e1a"); k.beginPath(); k.moveTo(x - s * 0.5, y - s * 0.5); k.quadraticCurveTo(x - s * 0.1, y - s * 0.75, x + s * 0.2, y - s * 0.45); k.lineTo(x + s * 0.45, y - s * 0.75); k.lineTo(x + s * 0.55, y - s * 0.7); k.lineTo(x + s * 0.4, y - s * 0.3); k.lineTo(x - s * 0.3, y - s * 0.3); k.fill();
  k.fillStyle = pc(p, "#1a1a1a", "#020308"); k.beginPath(); k.ellipse(x - s * 0.25, y - s * 0.62, s * 0.3, s * 0.07, -0.05, 0, TAU); k.fill();
  k.strokeStyle = pc(p, "#2a2a30", "#04060c"); k.lineWidth = s * 0.04; k.beginPath(); k.moveTo(x + s * 0.45, y - s * 0.75); k.lineTo(x + s * 0.35, y - s * 0.92); k.lineTo(x + s * 0.2, y - s * 0.92); k.stroke();
  k.fillStyle = pc(p, "#e8e0c0", "#3a4a6a"); k.beginPath(); k.arc(x + s * 0.52, y - s * 0.72, s * 0.05, 0, TAU); k.fill();
}
/** longkang (earth drain, side section seen from slightly above): dark water strip + muddy banks; returns nothing */
function longkang(k: C2, p: Pal, x0: number, x1: number, y: number, w: number, seed: number) {
  k.fillStyle = MUD(p); k.beginPath(); k.moveTo(x0, y - w * 0.7); for (let x = x0; x <= x1; x += 20) k.lineTo(x, y - w * 0.7 + 4 * Math.sin(x * 0.03 + seed)); k.lineTo(x1, y + w * 0.75); k.lineTo(x0, y + w * 0.75); k.fill();
  k.fillStyle = WATER(p); k.fillRect(x0, y - w * 0.35, x1 - x0, w * 0.7);
  k.fillStyle = pc(p, "rgba(40,30,20,0.35)", "rgba(0,0,0,0.3)"); k.fillRect(x0, y - w * 0.35, x1 - x0, w * 0.12);
  if (lit(p)) { k.strokeStyle = p.ink; k.lineWidth = 1.4; k.beginPath(); k.moveTo(x0, y - w * 0.35); k.lineTo(x1, y - w * 0.35); k.moveTo(x0, y + w * 0.35); k.lineTo(x1, y + w * 0.35); k.stroke(); }
  for (let i = 0; i < (x1 - x0) / 40; i++) { const gx = x0 + hash(seed + i * 1.3) * (x1 - x0); grassBlade(k, p, gx, y - w * 0.36, 10 + 16 * hash(seed + i)); }
}
function grassBlade(k: C2, p: Pal, x: number, y: number, h: number) { k.strokeStyle = LEAF3(p); k.lineWidth = 1.2; k.beginPath(); for (let j = -1; j <= 1; j++) { k.moveTo(x, y); k.quadraticCurveTo(x + j * h * 0.2, y - h * 0.6, x + j * h * 0.45, y - h); } k.stroke(); }
function plank(k: C2, p: Pal, x: number, y: number, w: number, h: number) { k.fillStyle = WOOD(p); k.fillRect(x, y, w, h); if (lit(p)) { k.strokeStyle = "rgba(50,30,14,0.6)"; k.lineWidth = 1; k.beginPath(); k.moveTo(x, y + h * 0.5); k.lineTo(x + w, y + h * 0.45); k.stroke(); k.strokeStyle = p.ink; k.lineWidth = 1.4; k.strokeRect(x, y, w, h); } }

/** near foreground strip for the kampung yards (cached): a low bamboo pagar, a hibiscus bush, a pail, a broom, tall grass */
function nearYard(k: C2, p: Pal, seed: number) {
  const y = 1640; k.fillStyle = pc(p, "#7c8452", "#08101e"); k.fillRect(-250, y - 40, 1580, 500);
  k.strokeStyle = pc(p, "#b8a46a", "#141c30"); k.lineWidth = 12; k.beginPath(); for (let x = -240; x < 1330; x += 26) { const h = 150 + 20 * hash(seed + x); k.moveTo(x, y + 40); k.lineTo(x + 3, y - h); } k.stroke();
  k.lineWidth = 9; k.beginPath(); k.moveTo(-250, y - 100); k.lineTo(1330, y - 92); k.moveTo(-250, y - 30); k.lineTo(1330, y - 24); k.stroke();
  if (lit(p)) { k.strokeStyle = "rgba(60,40,16,0.55)"; k.lineWidth = 2; k.beginPath(); for (let x = -240; x < 1330; x += 26) for (let j = 1; j < 4; j++) { k.moveTo(x - 5, y - j * 45); k.lineTo(x + 8, y - j * 45); } k.stroke(); }
  for (const bx of [80, 900]) { for (let i = 0; i < 40; i++) { const a = hash(seed + bx + i) * TAU, r = 110 * Math.sqrt(hash(seed + bx + i * 2.3)); leaf(k, p, bx + Math.cos(a) * r, y - 120 + Math.sin(a) * r * 0.6, 34, a, 0.4, i % 2 ? LEAF(p) : LEAF2(p), false); }
    k.fillStyle = pc(p, "#d8302a", "#2a1222"); for (let i = 0; i < 8; i++) { const a = hash(seed + bx + i * 5) * TAU, r = 90 * Math.sqrt(hash(seed + i * 7)); k.beginPath(); k.arc(bx + Math.cos(a) * r, y - 130 + Math.sin(a) * r * 0.6, 11, 0, TAU); k.fill(); } }
  k.fillStyle = pc(p, "#3a6ab0", "#0e1a34"); k.beginPath(); k.moveTo(560, y - 70); k.lineTo(640, y - 70); k.lineTo(630, y); k.lineTo(570, y); k.fill(); // pail
  k.strokeStyle = pc(p, "#8a6a3a", "#0e1426"); k.lineWidth = 6; k.beginPath(); k.moveTo(720, y + 10); k.lineTo(780, y - 230); k.stroke(); k.lineWidth = 2; k.beginPath(); for (let i = 0; i < 12; i++) { k.moveTo(718, y + 6); k.lineTo(690 + i * 6, y + 60); } k.stroke(); // penyapu lidi
  grassTufts(k, p, -250, 1330, y + 40, y + 300, 60, seed, 110, 0, 0.15);
}
// ================================================================== the SLIPPERS ON BATU MERAH (hook frame 0 + question end: the loop)
/** rain beads on a slipper / rock surface (twinkle) */
function beads(c: C2, p: Pal, x: number, y: number, rx: number, ry: number, n: number, t: number, seed: number, r: number) {
  for (let i = 0; i < n; i++) { const a = hash(seed + i * 1.7) * TAU, q = Math.sqrt(hash(seed + i * 2.9)), bx = x + Math.cos(a) * rx * q, by = y + Math.sin(a) * ry * q, g = Math.pow(pos(Math.sin(t * 1.1 + i * 2.1 + seed)), 6);
    c.fillStyle = pc(p, `rgba(255,255,250,${0.55 + 0.45 * g})`, `rgba(170,196,236,${0.35 + 0.4 * g})`); c.beginPath(); c.arc(bx, by, r * (0.6 + 0.5 * hash(seed + i)), 0, TAU); c.fill();
    c.fillStyle = shade(p, 0.25); c.beginPath(); c.arc(bx + r * 0.3, by + r * 0.4, r * 0.5, 0, TAU); c.fill(); }
}
// geometry of the boulder (world px at z = 1): a rounded laterite dome. crest SC(x) = the far silhouette, RIM(x) = where the top starts
// to curve away (slippers sit between), body bulges out and down into the ferns; no flat face, no hard top edge.
const RX = 540, RW = 310, RBASE = 1195;
const SC = (x: number) => 945 - 64 * Math.sqrt(clamp(1 - Math.pow((x - RX) / RW, 2))) - 6 * Math.sin(x * 0.04) - 4 * Math.sin(x * 0.11 + 1);
const RIM = (x: number) => 945 + 40 * Math.sqrt(clamp(1 - Math.pow((x - RX) / (RW - 10), 2)));
function boulderPath(k: C2) {
  k.beginPath(); k.moveTo(RX - RW, 952);
  for (let x = RX - RW; x <= RX + RW; x += 5) k.lineTo(x, SC(x));
  k.bezierCurveTo(RX + RW + 28, 1000, RX + RW + 40, 1090, RX + RW - 30, 1160); k.quadraticCurveTo(RX + 150, RBASE + 6, RX, RBASE);
  k.quadraticCurveTo(RX - 170, RBASE + 4, RX - RW + 20, 1165); k.bezierCurveTo(RX - RW - 40, 1100, RX - RW - 30, 1000, RX - RW, 952); k.closePath();
}
function rockBody(k: C2, p: Pal) {
  boulderPath(k); k.fillStyle = LAT(p); k.fill();
  k.save(); boulderPath(k); k.clip();
  // form shading: the top faces the dawn sky (light), the flanks curve away into shadow, the base is dark and wet
  const g = k.createLinearGradient(0, 880, 0, RBASE); g.addColorStop(0, pc(p, "rgba(255,226,196,0.42)", "rgba(80,70,110,0.3)")); g.addColorStop(0.28, pc(p, "rgba(255,214,180,0.2)", "rgba(60,50,90,0.15)"));
  g.addColorStop(0.42, "rgba(0,0,0,0)"); g.addColorStop(0.62, pc(p, "rgba(60,20,8,0.32)", "rgba(0,0,0,0.3)")); g.addColorStop(1, pc(p, "rgba(30,10,4,0.75)", "rgba(0,0,0,0.65)")); k.fillStyle = g; k.fillRect(150, 860, 780, 360);
  const r = k.createRadialGradient(RX - 30, 930, 60, RX, 980, 380); r.addColorStop(0, "rgba(0,0,0,0)"); r.addColorStop(0.7, "rgba(0,0,0,0)"); r.addColorStop(1, pc(p, "rgba(40,14,6,0.6)", "rgba(0,0,0,0.55)")); k.fillStyle = r; k.fillRect(150, 860, 780, 360);
  // laterite pitting: flattened on the top (perspective), rounder on the flanks; each pit has a pale lip
  for (let i = 0; i < 900; i++) { const x = RX - RW - 30 + hash(i * 1.37) * (2 * RW + 60), y = SC(x) + 4 + Math.pow(hash(i * 2.91), 1.2) * (RBASE - SC(x)), top = y < RIM(x), sz = (0.6 + 2.6 * Math.pow(hash(i * 4.1), 2.2)) * (top ? 0.8 : 1.3), fl = top ? 0.38 : 0.8;
    k.fillStyle = pc(p, "rgba(70,22,10,0.75)", "rgba(0,0,0,0.5)"); k.beginPath(); k.ellipse(x, y, sz * 1.3, sz * fl, 0, 0, TAU); k.fill();
    if (sz > 1.4) { k.fillStyle = LAT3(p); k.beginPath(); k.ellipse(x + sz * 0.2, y + sz * fl * 0.9, sz * 1.1, sz * fl * 0.35, 0, 0, TAU); k.fill(); } }
  // iron nodules (dark, glossy) + fine cracks on the flanks
  for (let i = 0; i < 120; i++) { const x = RX - RW + hash(i * 6.7) * 2 * RW, y = SC(x) + 10 + hash(i * 3.9) * (RBASE - SC(x) - 20); k.fillStyle = LAT2(p); k.beginPath(); k.ellipse(x, y, 2 + 3 * hash(i), (2 + 3 * hash(i)) * (y < RIM(x) ? 0.4 : 0.8), 0, 0, TAU); k.fill(); }
  if (lit(p)) { k.strokeStyle = "rgba(50,16,6,0.55)"; k.lineWidth = 1.3; k.beginPath(); for (let i = 0; i < 6; i++) { let cx = RX - RW + 40 + hash(i * 5.3) * (2 * RW - 80), cy = RIM(cx) + 10; if (Math.abs(cx - 545) < 150) continue; k.moveTo(cx, cy); for (let j = 0; j < 5; j++) { cx += (hash(i * 9 + j) - 0.5) * 30 + (cx - RX) * 0.05; cy += 22 + 14 * hash(i + j * 3); k.lineTo(cx, cy); } } k.stroke(); }
  // lichen rosettes (pale, flattened on top) + moss cushions on the crest shoulders, the far flanks and the wet base
  for (let i = 0; i < 26; i++) { const x = RX - RW + 20 + hash(i * 8.1) * (2 * RW - 40), y = lerp(SC(x) + 8, RBASE - 40, hash(i * 2.3)), top = y < RIM(x); if (Math.abs(x - 545) < 150 && y < 1080) continue;
    k.fillStyle = pc(p, `rgba(222,220,190,${0.45 + 0.25 * hash(i)})`, "rgba(50,62,92,0.5)"); const rr = 3 + 6 * hash(i * 3); k.beginPath(); k.ellipse(x, y, rr * 1.3, rr * (top ? 0.4 : 0.85), 0, 0, TAU); k.fill(); }
  const mossAt = (cx: number, cy: number, w: number, h: number, sd: number) => { for (let j = 0; j < 16; j++) { k.fillStyle = j % 3 ? MOSS(p) : MOSS2(p); k.beginPath(); k.ellipse(cx + (hash(sd + j) - 0.5) * w, cy + (hash(sd + j * 1.7) - 0.5) * h, 3 + 6 * hash(sd + j * 2.3), (3 + 6 * hash(sd + j * 2.3)) * 0.6, 0, 0, TAU); k.fill(); } };
  mossAt(300, 950, 70, 30, 1); mossAt(780, 950, 70, 34, 2); mossAt(400, 905, 60, 10, 3); mossAt(690, 900, 70, 12, 4); mossAt(260, 1100, 70, 90, 5); mossAt(820, 1090, 60, 90, 6);
  for (let i = 0; i < 14; i++) mossAt(RX - RW + 30 + i * 45, RBASE - 20 - 18 * hash(i), 50, 24, 20 + i);
  // wet sheen: soft sky reflection across the crown + a few specular streaks
  const sh = k.createRadialGradient(470, 922, 0, 470, 922, 150); sh.addColorStop(0, pc(p, "rgba(255,246,236,0.38)", "rgba(150,170,220,0.22)")); sh.addColorStop(1, "rgba(255,255,255,0)"); k.save(); k.translate(470, 922); k.scale(1.8, 0.32); k.translate(-470, -922); k.fillStyle = sh; k.fillRect(320, 772, 300, 300); k.restore();
  k.strokeStyle = pc(p, "rgba(255,252,244,0.5)", "rgba(150,176,226,0.3)"); k.lineWidth = 1.2; k.beginPath(); for (let i = 0; i < 9; i++) { const x = 330 + hash(i * 3.7) * 420, y = SC(x) + 8 + hash(i * 1.9) * 20; k.moveTo(x, y); k.lineTo(x + 10 + 16 * hash(i), y + 1); } k.stroke();
  k.restore();
  // silhouette: a light ink line on the crest only (woodcut), never along the front
  if (lit(p)) { k.strokeStyle = "rgba(30,10,4,0.75)"; k.lineWidth = 1.4; k.beginPath(); for (let x = RX - RW; x <= RX + RW; x += 5) k.lineTo(x, SC(x)); k.stroke(); }
  // puddles in dips: a big one on the right shoulder, a small one between the pairs (rain rings live)
  for (const [x, y, w] of [[690, 934, 34], [546, 968, 14]] as [number, number, number][]) { k.fillStyle = pc(p, "#4e3832", "#0a1024"); k.beginPath(); k.ellipse(x, y, w, w * 0.2, 0.02, 0, TAU); k.fill(); k.fillStyle = pc(p, "rgba(214,214,218,0.5)", "rgba(110,130,170,0.4)"); k.beginPath(); k.ellipse(x - w * 0.15, y - w * 0.04, w * 0.6, w * 0.07, 0.02, 0, TAU); k.fill(); }
  // fallen leaves on the top (flattened), small ferns + grass in the crest cracks
  for (const [x, y, a, col] of [[516, 982, 0.5, 0], [436, 918, -0.3, 1], [622, 926, 2.4, 0], [662, 968, 1.1, 1], [380, 960, 0.2, 0]] as [number, number, number, number][]) { k.save(); k.translate(x, y); k.scale(1, 0.4); leaf(k, p, 0, 0, 22, a, 0.32, col ? pc(p, "#b07a3a", "#141a2c") : pc(p, "#7a8a3a", "#0e1828")); k.restore(); }
  fern(k, p, RX - RW + 30, SC(RX - RW + 30) + 6, 60, -1.1, 0, LEAF(p), 1.3); fern(k, p, RX + RW - 40, SC(RX + RW - 40) + 4, 54, -2.2, 0, LEAF2(p), 1.2);
  grassTufts(k, p, 330, 380, 905, 915, 4, 77, 18, 0, 0.1);
}
function hookSky(k: C2, p: Pal) {
  const g = k.createLinearGradient(0, -250, 0, 1000); g.addColorStop(0, pc(p, "#8494a8", "#050a18")); g.addColorStop(0.55, pc(p, "#c4bcb4", "#121a32")); g.addColorStop(1, pc(p, "#e6d2bc", "#1e2642")); k.fillStyle = g; k.fillRect(-250, -250, 1580, 1250);
  // Gunung Santubong's flank looming in the mist (left), soft ridges
  for (const [y0, amp, l, d, ph] of [[620, 260, "#a8aaa8", "#141e36", 0.3], [720, 180, "#94968e", "#101a30", 1.7]] as [number, number, string, string, number][]) {
    k.fillStyle = pc(p, l, d); k.beginPath(); k.moveTo(-250, 1000); for (let x = -250; x <= 1330; x += 8) k.lineTo(x, y0 - amp * Math.exp(-Math.pow((x + 60) / 520, 2)) - 30 * Math.sin(x * 0.006 + ph) - 5 * hash(x + ph)); k.lineTo(1330, 1000); k.fill(); }
}
function hookMid(k: C2, p: Pal) {
  // hillside belukar + rubber trees; the forest edge on the right is dense and dark (where the breeze goes; nothing there)
  const gy = (x: number) => 900 - 0.12 * (x - 540);
  k.fillStyle = pc(p, "#7c805c", "#0b1424"); k.beginPath(); k.moveTo(-250, 1100); for (let x = -250; x <= 1330; x += 10) k.lineTo(x, gy(x) - 8 * hash(x)); k.lineTo(1330, 1100); k.fill();
  for (let i = 0; i < 16; i++) { const x = -200 + i * 70 + 30 * hash(i), h = 380 + 200 * hash(i * 2); k.strokeStyle = pc(p, i % 2 ? "#8a8270" : "#7a7262", "#0d1526"); k.lineWidth = 7 + 4 * hash(i); k.beginPath(); k.moveTo(x, gy(x) + 4); k.lineTo(x + (hash(i * 3) - 0.5) * 30, gy(x) - h); k.stroke();
    for (let j = 0; j < 14; j++) leaf(k, p, x + (hash(i + j * 1.7) - 0.5) * 120, gy(x) - h + (hash(i * 2 + j) - 0.3) * 90, 26, hash(i + j) * TAU, 0.35, j % 2 ? LEAF(p) : LEAF3(p), false); }
  // dense forest edge (right): tall trunks, buttresses, hanging lianas, a dark gap between them
  for (let i = 0; i < 9; i++) { const x = 760 + i * 70 + 25 * hash(i * 5), h = 720; k.strokeStyle = pc(p, "#5a5040", "#070c18"); k.lineWidth = 16 + 14 * hash(i); k.beginPath(); k.moveTo(x, gy(x) + 6); k.lineTo(x + (hash(i) - 0.5) * 40, gy(x) - h); k.stroke();
    k.lineWidth = 2; k.beginPath(); k.moveTo(x, gy(x) - h * 0.7); k.quadraticCurveTo(x + 30, gy(x) - h * 0.4, x + 20 + 30 * hash(i), gy(x) - h * 0.15); k.stroke(); }
  k.fillStyle = pc(p, "#4a5032", "#060b16"); for (let i = 0; i < 70; i++) { const x = 740 + hash(i * 1.9) * 600, y = 140 + hash(i * 3.1) * 520; k.beginPath(); k.arc(x, y, 30 + 40 * hash(i), 0, TAU); k.fill(); }
  k.fillStyle = pc(p, "rgba(30,26,18,0.55)", "rgba(0,0,0,0.5)"); k.beginPath(); k.ellipse(905, gy(905) - 120, 60, 140, 0, 0, TAU); k.fill(); // the dark gap into the trees
  for (let i = 0; i < 26; i++) { const x = -250 + hash(i * 4.3) * 1580; fern(k, p, x, gy(x) + 6, 70 + 50 * hash(i), -Math.PI / 2 + (hash(i * 2) - 0.5) * 2, 0, LEAF2(p), 1.6); }
}
function hookGround(k: C2, p: Pal) {
  // wet laterite hillside around the rock: red soil, puddles, mossy boulders, ferns, wet leaves, a snail trail
  const g = k.createLinearGradient(0, 860, 0, 2040); g.addColorStop(0, pc(p, "#9a6a46", "#0a0e1c")); g.addColorStop(1, pc(p, "#6e4a30", "#05080f")); k.fillStyle = g; k.beginPath(); k.moveTo(-250, 1010); for (let x = -250; x <= 1330; x += 20) k.lineTo(x, 960 - 0.1 * (x - 540) + 10 * Math.sin(x * 0.012)); k.lineTo(1330, 2040); k.lineTo(-250, 2040); k.fill();
  for (let i = 0; i < 260; i++) { const x = -250 + hash(i * 1.3) * 1580, y = 990 + Math.pow(hash(i * 2.7), 0.9) * 1040; k.fillStyle = hash(i * 5) > 0.5 ? SOIL2(p) : LAT2(p); k.beginPath(); k.ellipse(x, y, 3 + 6 * hash(i), 2 + 3 * hash(i * 2), 0, 0, TAU); k.fill(); }
  for (const [x, y, w] of [[90, 1420, 150], [930, 1380, 120], [300, 1640, 180], [820, 1700, 200]] as [number, number, number][]) { k.fillStyle = WATER(p); k.beginPath(); k.ellipse(x, y, w, w * 0.16, 0, 0, TAU); k.fill(); k.fillStyle = pc(p, "rgba(240,236,226,0.4)", "rgba(110,130,170,0.3)"); k.beginPath(); k.ellipse(x - w * 0.2, y - 2, w * 0.5, w * 0.05, 0, 0, TAU); k.fill(); }
  for (const [x, y, w, h] of [[110, 1130, 170, 90], [980, 1090, 150, 80], [-40, 1300, 220, 130], [1100, 1260, 200, 120]] as [number, number, number, number][]) { k.fillStyle = pc(p, "#a49a86", "#121a30"); k.beginPath(); k.ellipse(x, y, w / 2, h, 0, Math.PI, TAU); k.fill(); k.fillStyle = MOSS(p); k.beginPath(); k.ellipse(x - w * 0.05, y - h * 0.8, w * 0.42, h * 0.3, 0, 0, TAU); k.fill(); if (lit(p)) { k.strokeStyle = p.ink; k.lineWidth = 1.4; k.beginPath(); k.ellipse(x, y, w / 2, h, 0, Math.PI, TAU); k.stroke(); } }
  for (let i = 0; i < 18; i++) { const x = -250 + hash(i * 7.3) * 1580, y = 1040 + hash(i * 3.9) * 900; if (Math.abs(x - 540) < 360 && y < 1320) continue; fern(k, p, x, y, 90 + 90 * hash(i), -Math.PI / 2 + (hash(i * 2) - 0.5) * 2.2, 0, i % 2 ? LEAF(p) : LEAF2(p), 2); }
  litter(k, p, -250, 1330, 1000, 2000, 160, 31, 1.5);
  // laterite path running up past the rock (the way to the hill)
  k.fillStyle = pc(p, "rgba(196,120,80,0.5)", "rgba(30,20,40,0.5)"); k.beginPath(); k.moveTo(-250, 1900); k.quadraticCurveTo(200, 1500, 160, 1320); k.quadraticCurveTo(140, 1150, 210, 1000); k.lineTo(250, 1000); k.quadraticCurveTo(220, 1160, 290, 1340); k.quadraticCurveTo(380, 1560, 60, 2040); k.lineTo(-250, 2040); k.fill();
}
function hookNear(k: C2, p: Pal) {
  for (let i = 0; i < 8; i++) { const x = -200 + i * 220; k.fillStyle = i % 2 ? MOSS2(p) : pc(p, "#5a4630", "#04070e"); k.beginPath(); k.ellipse(x, 2010, 200, 140 + 40 * hash(i), 0, 0, TAU); k.fill(); }
}
export const HOOK_CAM0: Cam = { z: 4.6, cx: 540, cy: 952, rot: 0 };
/** THE LOOP FRAME. Draws the whole hook world (Batu Merah, the two pairs of slippers, rain, mist, ferns, forest edge).
 *  u = breeze toward the forest edge (0..1). Frame the close with HOOK_CAM0 and light it with hookLights(t, 0) / HOOK_AMB. */
export function drawSlippersRock(c: C2, p: Pal, L: (d: number) => void, t: number, u = 0) {
  const ms = mist(t), wn = 0.5 + 0.5 * gust(t) + 1.6 * u, cr = cricketsOn(t);
  L(0.3); cached(c, p, "h11a_hk_sky", -250, -250, 1580, 1250, 0.45, (k) => hookSky(k, p));
  for (let i = 0; i < 3; i++) fogBand(c, p, 560 + i * 120, 120, (lit(p) ? 0.3 : 0.32) * (0.5 + ms), t * (1 + 0.4 * i), 3 + i);
  for (let i = 0; i < 2; i++) { const q = (t * 0.045 + i * 0.5) % 1; egret(c, p, lerp(-80, 1180, q), 420 + 70 * i + 20 * Math.sin(q * 6), 26, t + i, true, 1); }
  L(0.6); cached(c, p, "h11a_hk_mid", -250, 0, 1580, 1100, 0.5, (k) => hookMid(k, p));
  // lianas + rubber leaves at the forest edge stirring; the breeze at [kakakHook] pushes fern tips and leaves toward it
  for (let i = 0; i < 6; i++) { const x = 780 + i * 80, sw = wn * 10 * Math.sin(t * 0.9 + i); c.strokeStyle = pc(p, "#4a4232", "#060a14"); c.lineWidth = 2; c.beginPath(); c.moveTo(x, 200); c.quadraticCurveTo(x + sw, 500, x + 10 + sw * 1.6, 760 + 40 * hash(i)); c.stroke(); }
  fogBand(c, p, 880, 90, (lit(p) ? 0.34 : 0.36) * (0.5 + ms), t * 1.6, 7);
  L(1); cached(c, p, "h11a_hk_gnd", -250, 860, 1580, 1180, 0.5, (k) => hookGround(k, p));
  grassTufts(c, p, -200, 1300, 1060, 1900, 40, 11, 70, t, 0.3 * wn);
  for (let i = 0; i < 10; i++) { const x = -150 + i * 150 + 40 * hash(i * 3), y = 1080 + 80 * hash(i); if (Math.abs(x - 540) < 340) continue; fern(c, p, x, y, 140, -Math.PI / 2 + (i % 2 ? 0.7 : -0.7), wn * 3 * Math.sin(t * 0.8 + i) + 8 * u, i % 2 ? LEAF(p) : LEAF3(p), 2); }
  snail(c, p, 960 - (t % 40) * 0.6, 1066, 9); frog(c, p, 140, 1424, 22, t);
  web(c, p, 200, 1010, 44, t, 9);
  // Batu Merah, cached sharp enough for the 4.6x close
  cached(c, p, "h11a_hk_rock2", 190, 860, 720, 350, 4.4, (k) => rockBody(k, p));
  // rain rings on the two puddles + beads on the crown
  for (const [px, py, w] of [[690, 934, 30], [546, 968, 12]] as [number, number, number][]) for (let i = 0; i < 3; i++) { const q = ((t * 0.8 + i / 3 + px * 0.01) % 1); c.strokeStyle = pc(p, `rgba(250,250,246,${0.7 * (1 - q)})`, `rgba(150,180,226,${0.5 * (1 - q)})`); c.lineWidth = 0.5; c.beginPath(); c.ellipse(px + (i - 1) * w * 0.3, py, 1 + w * 0.6 * q, (1 + w * 0.6 * q) * 0.2, 0, 0, TAU); c.stroke(); }
  beads(c, p, 540, 960, 230, 22, 40, t, 41, 0.7);
  // THE SLIPPERS (hero): pink pair neat side by side; yellow pair: one flat, one tipped over the curve of the rim, strap swinging + dripping
  const SL = 76, sw = Math.sin(t * 1.9) * 0.8 + 0.2 * Math.sin(t * 3.3 + 1) + 0.6 * u * Math.sin(t * 2.6), teeter = 0.05 * Math.sin(t * 1.25) + 0.02 * Math.sin(t * 2.3 + 0.5) + 0.04 * u * Math.sin(t * 2.6);
  for (const [x, y, a, sd] of [[488, 938, -0.04, 1], [500, 956, 0.03, 2]] as [number, number, number, number][]) { groundShadow(c, p, x + 3, y + 1.5, SL * 0.52, SL * 0.06, 0.5); selipar(c, p, x, y, SL, PINK(p), { t, ang: a, swing: 0.3 * Math.sin(t * 1.4 + sd), wet: 0.9, seed: sd }); beads(c, p, x, y - SL * 0.12, SL * 0.4, SL * 0.05, 7, t, sd * 13, 0.7); }
  groundShadow(c, p, 593, 945.5, SL * 0.5, SL * 0.06, 0.5); selipar(c, p, 590, 944, SL, YEL(p), { t, ang: -0.06, swing: 0.25 * Math.sin(t * 1.1), wet: 0.9, seed: 3 }); beads(c, p, 590, 944 - SL * 0.12, SL * 0.4, SL * 0.05, 7, t, 39, 0.7);
  { const ex = 584, ey = 983, ang = 0.42 + teeter; groundShadow(c, p, ex, ey + 2, SL * 0.3, SL * 0.05, 0.45); c.save(); c.translate(ex, ey); c.rotate(ang); selipar(c, p, SL * 0.32, 0, SL, YEL(p), { t, ang: 0, swing: sw, wet: 0.9, seed: 4 }); c.restore();
    const toe: P2 = [ex + Math.cos(ang) * SL * 0.8, ey + Math.sin(ang) * SL * 0.8 + 2]; drip(c, p, toe[0], toe[1], toe[1] + 70, t, 1.6, 0.2, 0.55); }
  splashes(c, p, [[470, 930], [512, 948], [596, 936], [630, 1000], [455, 952], [560, 958], [520, 976], [610, 950], [430, 940], [660, 958]], t, 0.85, 0.75, 3);
  drip(c, p, 300, 1010, 1100, t, 2.3, 0.6, 0.7); drip(c, p, 800, 1020, 1110, t, 2.9, 0.1, 0.7);
  // rain: fine close streaks around the slippers (read at 4.6x) + the wide drizzle
  L(1.1); rain(c, p, 400, 700, 740, 1000, 50, t, 5, 12, 480, 0.5, 0.9); rain(c, p, -200, 1300, -100, 2000, 110, t, 9, 46, 1200, 1.4, 0.7);
  fogBand(c, p, 1000, 60, (lit(p) ? 0.12 : 0.16) * (0.4 + ms), t * 2.2, 5, 100, 1000);
  if (cr > 0.05) for (let i = 0; i < 4; i++) glowDot(c, 820 + i * 60 + 20 * Math.sin(t + i), 820 + 30 * Math.sin(t * 0.7 + i * 2), 7, 0.35 * cr * (0.5 + 0.5 * Math.sin(t * 1.3 + i * 2)), "214,255,160");
  // foreground: the boulder's foot sinks into wet ferns + grass in shadow (the calm caption band in the close)
  L(1.25); { c.save(); c.translate(545, 1150); c.scale(1.25, 0.62); const sg = c.createRadialGradient(0, 0, 0, 0, 0, 340); sg.addColorStop(0, shade(p, 0.75)); sg.addColorStop(0.55, shade(p, 0.6)); sg.addColorStop(1, shade(p, 0)); c.fillStyle = sg; c.fillRect(-340, -340, 680, 680); c.restore(); }
  for (let i = 0; i < 15; i++) { const x = 250 + i * 42 + 16 * hash(i * 2.2), Lf = 170 + 60 * hash(i * 3.1) + (Math.abs(x - 545) < 150 ? 20 : 0), a = -Math.PI / 2 + (x < 545 ? 0.3 : -0.3) + (hash(i) - 0.5) * 0.5;
    fern(c, p, x, 1222, Lf, a, wn * 2.5 * Math.sin(t * 0.8 + i) + 6 * u, i % 2 ? LEAF2(p) : pc(p, "#3c4a26", "#060c18"), 1.6); }
  grassTufts(c, p, 250, 830, 1060, 1230, 40, 61, 70, t, 0.3 * wn, pc(p, "#56663a", "#08101e"));
  splashes(c, p, [[330, 1180], [420, 1200], [520, 1190], [640, 1205], [740, 1185], [580, 1220]], t, 0.7, 1.2, 9);
  L(1.3); cached(c, p, "h11a_hk_near", -250, 1800, 1580, 300, 0.5, (k) => hookNear(k, p));
  for (let i = 0; i < 5; i++) fern(c, p, -150 + i * 340, 1960, 300, -Math.PI / 2 + (i % 2 ? 0.8 : -0.8), wn * 4 * Math.sin(t * 0.7 + i) + 10 * u, LEAF2(p), 3);
  fg(c, p, L, () => {
    fern(c, p, 1160, 160, 420, Math.PI * 0.78, 0.6 * Math.sin(t * 0.7) * wn - 6 * u, p.fig, 6); fern(c, p, -60, 1700, 380, -0.5, 0.5 * Math.sin(t * 0.6) * wn + 6 * u, p.fig, 6);
    fern(c, p, 405, 1215, 150, -0.75, 0.8 * Math.sin(t * 0.7) * wn + 5 * u, p.fig, 3); fern(c, p, 680, 1215, 150, Math.PI + 0.75, 0.8 * Math.sin(t * 0.65 + 1) * wn + 5 * u, p.fig, 3);
  }, 6);
}
export const HOOK_AMB = 0.2;
export function hookLights(t: number, wide = 0): Light[] {
  void t; return [
    { k: "spot", x: 540, y: 960, r: 260 + 360 * wide, i: 0.62, col: DAWN }, { k: "spot", x: 300, y: 520, r: 900, i: 0.3, col: SUNRISE },
    { k: "spot", x: 600, y: 1150, r: 700, i: 0.22, col: CLOUD }, { k: "spot", x: 540, y: 700, r: 600, i: 0.18, col: CLOUD },
  ];
}

// ================================================================== 1 HOOK: CLOSE on the slippers on Batu Merah (moving: rain, strap, mist) → [dijumpa] pull back → [kakakHook] breeze to the forest edge
const [HA, HB] = SHOT_RANGE("hook"), DIJUMPA = CUE("dijumpa"), KAKAKH = CUE("kakakHook");
function hookShot(): Shot {
  const wideAt = (t: number) => sst(DIJUMPA, KAKAKH - 0.2, t);
  return {
    name: "hook", a: HA, b: HB, dust: 0.15,
    draw: (c, p, u, t, L) => { drawSlippersRock(c, p, L, t, sst(KAKAKH, KAKAKH + 1.2, t) * (1 - 0.5 * sst(HB - 0.8, HB, t))); },
    lights: (u, t) => hookLights(t, wideAt(t)),
    amb: (u, t) => HOOK_AMB + 0.06 * wideAt(t),
    cam: cuts([{ a: HA, z0: HOOK_CAM0.z, z1: 4.75, cx0: HOOK_CAM0.cx, cy0: HOOK_CAM0.cy, cx1: 542, cy1: 953 }, { a: DIJUMPA, z0: 4.75, z1: 1.3, cx0: 542, cy0: 953, cx1: 560, cy1: 960 }, { a: KAKAKH, z0: 1.3, z1: 1.36, cx0: 560, cy0: 960, cx1: 640, cy1: 930 }], HB),
  };
}

// ================================================================== 2 PLACE: Gunung Santubong at dawn above Kampung Pasir Pandak: stilt houses, palms, river mouth, boats, the sea
const [PA, PB] = SHOT_RANGE("place"), DISEMBER = CUE("disember");
const SANT = (x: number) => 860 - 520 * Math.exp(-Math.pow((x - 720) / 150, 2)) - 220 * Math.exp(-Math.pow((x - 520) / 260, 2)) - 120 * Math.exp(-Math.pow((x - 960) / 200, 2)) - 18 * Math.abs(Math.sin(x * 0.03)) - 6 * hash(x);
function plSky(k: C2, p: Pal) {
  const g = k.createLinearGradient(0, -250, 0, 1000); g.addColorStop(0, pc(p, "#7c8ca8", "#040916")); g.addColorStop(0.6, pc(p, "#d4beb0", "#121a34")); g.addColorStop(1, pc(p, "#f2d4b0", "#222a48")); k.fillStyle = g; k.fillRect(-250, -250, 1580, 1250);
  for (let i = 0; i < 9; i++) { const y = 120 + i * 60 + 20 * hash(i), x = -200 + hash(i * 3.3) * 1300; k.fillStyle = pc(p, "rgba(246,214,190,0.45)", "rgba(40,50,80,0.4)"); k.beginPath(); k.ellipse(x, y, 180 + 140 * hash(i * 2), 8 + 6 * hash(i), 0, 0, TAU); k.fill(); }
}
function plMountain(k: C2, p: Pal) {
  const mf = pc(p, "#5c664e", "#081022"); k.fillStyle = mf; k.beginPath(); k.moveTo(-250, 1000); for (let x = -250; x <= 1330; x += 4) k.lineTo(x, SANT(x)); k.lineTo(1330, 1000); k.closePath(); k.fill();
  k.save(); k.clip();
  for (let i = 0; i < 1600; i++) { const x = -250 + hash(i * 2.3) * 1580, y = SANT(x) + 4 + Math.pow(hash(i * 4.9), 0.8) * 560, r = 2 + 5 * hash(i); k.fillStyle = lit(p) ? (hash(i * 7) > 0.55 ? "rgba(140,156,104,0.6)" : "rgba(60,72,46,0.55)") : (hash(i * 7) > 0.5 ? "rgba(20,30,50,0.6)" : "rgba(4,8,18,0.5)"); k.beginPath(); k.arc(x, y, r, 0, TAU); k.fill(); }
  // sandstone cliffs + gullies near the peak
  k.strokeStyle = pc(p, "rgba(220,206,180,0.7)", "rgba(40,50,80,0.6)"); k.lineWidth = 3; k.beginPath(); for (let i = 0; i < 9; i++) { const x = 640 + i * 22, y = SANT(x) + 10; k.moveTo(x, y); k.lineTo(x + (hash(i) - 0.5) * 30, y + 60 + 60 * hash(i * 2)); } k.stroke();
  k.strokeStyle = pc(p, "rgba(40,48,30,0.5)", "rgba(0,0,0,0.5)"); k.lineWidth = 2; k.beginPath(); for (let i = 0; i < 12; i++) { const x = 300 + i * 70; k.moveTo(x, SANT(x) + 30); k.quadraticCurveTo(x + 20, SANT(x) + 200, x - 10, 980); } k.stroke();
  k.restore();
  if (lit(p)) { k.strokeStyle = p.ink; k.lineWidth = 1.6; k.beginPath(); for (let x = -250; x <= 1330; x += 4) k.lineTo(x, SANT(x)); k.stroke(); }
}
function plKampung(k: C2, p: Pal) {
  // coastal plain: palm line, stilt houses (zinc roofs), the river mouth with nipah + mangrove, plank jetty, the sea on the right
  k.fillStyle = pc(p, "#7a7a56", "#0a1222"); k.fillRect(-250, 960, 1580, 600);
  k.fillStyle = WATER(p); k.fillRect(-250, 1300, 1580, 820); k.strokeStyle = pc(p, "rgba(250,246,236,0.35)", "rgba(110,140,190,0.3)"); k.lineWidth = 2; k.beginPath(); for (let i = 0; i < 60; i++) { const x = -250 + hash(i * 4.1) * 1580, y = 1480 + hash(i * 2.7) * 620; k.moveTo(x, y); k.lineTo(x + 20 + 30 * hash(i), y); } k.stroke();
  for (let i = 0; i < 40; i++) coconut(k, p, -230 + i * 42 + 20 * hash(i), 990 + 10 * hash(i * 2), 120 + 50 * hash(i * 3), (hash(i * 4) - 0.5) * 0.3, i, 0, pc(p, "#5c6444", "#081020"));
  // river (from left-centre widening to the sea right)
  k.fillStyle = WATER(p); k.beginPath(); k.moveTo(-250, 1240); k.bezierCurveTo(200, 1200, 500, 1270, 760, 1200); k.lineTo(1330, 1150); k.lineTo(1330, 1460); k.bezierCurveTo(900, 1420, 500, 1330, -250, 1330); k.fill();
  k.fillStyle = pc(p, "#b8bcb8", "#1c2a48"); k.fillRect(820, 1060, 520, 120); // sea band behind the spit
  k.strokeStyle = pc(p, "rgba(250,246,236,0.6)", "rgba(120,150,200,0.4)"); k.lineWidth = 2; k.beginPath(); for (let i = 0; i < 40; i++) { const x = 820 + hash(i * 2.1) * 500, y = 1070 + hash(i * 3.3) * 240; k.moveTo(x, y); k.lineTo(x + 16 + 20 * hash(i), y); } k.stroke();
  // houses on stilts along the bank (two rows)
  for (let i = 0; i < 9; i++) stiltHouse(k, p, -220 + i * 120 + 20 * hash(i), 1080 + 8 * hash(i * 3), 92, 120, { seed: i, ver: i % 3 === 0 ? 1 : 0, stilt: 0.32, lamp: i % 4 === 1 });
  for (let i = 0; i < 7; i++) stiltHouse(k, p, -180 + i * 150 + 30 * hash(i * 5), 1215 + 6 * hash(i), 130, 170, { seed: 20 + i, ver: i % 2 ? -1 : 1, stilt: 0.42, lamp: i % 3 === 0, tank: i === 2 });
  for (let i = 0; i < 8; i++) coconut(k, p, -200 + i * 190 + 40 * hash(i * 9), 1220, 260 + 60 * hash(i), (hash(i * 4) - 0.5) * 0.5, 40 + i);
  // nipah palms + mangrove along the river mouth
  for (let i = 0; i < 20; i++) { const x = 600 + i * 40 + 20 * hash(i), y = 1225 - i * 1.5; for (let j = 0; j < 5; j++) { const a = -Math.PI / 2 + (j - 2) * 0.35; k.strokeStyle = LEAF2(p); k.lineWidth = 2; k.beginPath(); k.moveTo(x, y); k.quadraticCurveTo(x + Math.cos(a) * 30, y - 40, x + Math.cos(a) * 55, y - 40 + Math.abs(j - 2) * 10); k.stroke(); } }
  k.fillStyle = pc(p, "#4e5838", "#060c1a"); for (let i = 0; i < 30; i++) { k.beginPath(); k.arc(1000 + hash(i) * 330, 1180 + hash(i * 2) * 30, 14 + 12 * hash(i * 3), 0, TAU); k.fill(); }
  // plank jetty into the river + moored perahu
  k.fillStyle = WOOD2(p); k.fillRect(300, 1262, 160, 8); k.strokeStyle = WOOD2(p); k.lineWidth = 3; k.beginPath(); for (let i = 0; i < 6; i++) { k.moveTo(305 + i * 30, 1266); k.lineTo(305 + i * 30, 1300); } k.stroke();
}
function boat(c: C2, p: Pal, x: number, y: number, s: number, t: number, seed: number, man = false) {
  const bob = Math.sin(t * 1.3 + seed) * s * 0.03, rk = Math.sin(t * 1.1 + seed) * 0.04; c.save(); c.translate(x, y + bob); c.rotate(rk);
  c.fillStyle = pc(p, hash(seed) > 0.5 ? "#3a6a8a" : "#a4483a", "#0a1226"); c.beginPath(); c.moveTo(-s * 0.5, -s * 0.08); c.quadraticCurveTo(-s * 0.4, s * 0.08, 0, s * 0.08); c.quadraticCurveTo(s * 0.4, s * 0.08, s * 0.55, -s * 0.12); c.lineTo(-s * 0.5, -s * 0.08); c.fill();
  c.strokeStyle = pc(p, "#f0e8d4", "#2a3a5a"); c.lineWidth = Math.max(1, s * 0.015); c.beginPath(); c.moveTo(-s * 0.45, -s * 0.04); c.quadraticCurveTo(0, s * 0.03, s * 0.5, -s * 0.08); c.stroke();
  if (man) { c.fillStyle = p.fig; c.beginPath(); c.ellipse(-s * 0.15, -s * 0.2, s * 0.05, s * 0.12, 0, 0, TAU); c.fill(); c.beginPath(); c.arc(-s * 0.15, -s * 0.36, s * 0.045, 0, TAU); c.fill(); c.strokeStyle = p.fig; c.lineWidth = Math.max(1, s * 0.012); c.beginPath(); c.moveTo(-s * 0.12, -s * 0.25); c.lineTo(s * 0.15, s * 0.1); c.stroke(); }
  c.restore();
  c.strokeStyle = pc(p, "rgba(240,236,226,0.5)", "rgba(110,130,170,0.35)"); c.lineWidth = 1; c.beginPath(); c.ellipse(x, y + s * 0.1, s * 0.55, s * 0.04, 0, 0, TAU); c.stroke();
}
function placeShot(): Shot {
  return {
    name: "place", a: PA, b: PB, dust: 0.1,
    draw: (c, p, u, t, L) => {
      const ms = mist(t), wn = 0.5 + 0.5 * gust(t);
      L(0.3); cached(c, p, "h11a_pl_sky", -250, -250, 1580, 1250, 0.5, (k) => plSky(k, p));
      glowDot(c, 1020, 760, 460, lit(p) ? 0.55 : 0.3, "255,206,160"); c.fillStyle = pc(p, "#fff0d8", "#6a5a60"); c.beginPath(); c.arc(1030, 780 - 14 * u, 26, Math.PI, TAU); c.fill();
      for (let i = 0; i < 4; i++) { const q = (t * 0.05 + i * 0.27) % 1; flyer(c, lerp(-80, 1160, q), 300 + 50 * i + 20 * Math.sin(q * 8 + i), 9, 0.5 + 0.5 * Math.sin(t * 10 + i), pc(p, "#3a3430", "#03050c")); }
      L(0.5); cached(c, p, "h11a_pl_mtn", -250, 200, 1580, 820, 0.6, (k) => plMountain(k, p));
      // mist ribbon round the mountain's waist + the cloud cap on the peak, drifting
      for (let i = 0; i < 3; i++) fogBand(c, p, 640 + i * 90, 70, (lit(p) ? 0.34 : 0.36) * (0.6 + ms), t * (2 + i), 11 + i);
      for (let i = 0; i < 5; i++) { c.fillStyle = pc(p, "rgba(240,236,228,0.4)", "rgba(70,86,116,0.32)"); c.beginPath(); c.ellipse(640 + i * 40 + (t - PA) * 8 + 12 * Math.sin(t * 0.4 + i), 360 + i * 7, 70, 13, 0, 0, TAU); c.fill(); }
      L(0.8); cached(c, p, "h11a_pl_kg", -250, 900, 1580, 1200, 1.1, (k) => plKampung(k, p));
      // living kampung: kitchen smoke, lit windows breathing, boats bobbing, egrets in the shallows and flying, river shimmer, sea glints
      for (const [sx, sy] of [[60, 1110], [430, 1180], [-120, 1160]] as P2[]) for (let i = 0; i < 6; i++) { const q = ((t * 0.14 + i / 6) % 1); c.fillStyle = pc(p, `rgba(226,222,212,${0.4 * (1 - q)})`, `rgba(60,70,100,${0.32 * (1 - q)})`); c.beginPath(); c.arc(sx + q * 50 * wn + 6 * Math.sin(t + i), sy - q * 120, 5 + q * 18, 0, TAU); c.fill(); }
      boat(c, p, 520, 1290, 90, t, 1, true); boat(c, p, 700, 1260, 70, t, 2); boat(c, p, 1000, 1340, 110, t, 3, true); boat(c, p, 1180, 1120, 60, t, 4);
      egret(c, p, 640, 1300, 22, t, false); egret(c, p, 880, 1310, 18, t + 2, false, -1);
      { const q = ((t - PA) * 0.12) % 1; egret(c, p, lerp(100, 900, q), 1000 - 60 * q, 20, t, true); }
      c.strokeStyle = pc(p, "rgba(255,240,214,0.7)", "rgba(140,160,210,0.4)"); c.lineWidth = 2; c.beginPath(); for (let i = 0; i < 26; i++) { const x = 600 + hash(i * 3.1) * 700, y = 1250 + hash(i * 1.7) * 180, s2 = 6 + 14 * Math.pow(pos(Math.sin(t * 1.4 + i * 2)), 2); c.moveTo(x - s2, y); c.lineTo(x + s2, y); } c.stroke();
      fogBand(c, p, 1010, 50, (lit(p) ? 0.25 : 0.3) * (0.5 + ms), t * 1.2, 21);
      // near: plank pengkalan with a mooring post and coiled rope (bottom), coconut fronds framing (fg)
      L(1.2); cached(c, p, "h11a_pl_near", -250, 1500, 1580, 560, 0.6, (k) => {
        k.fillStyle = WOOD(p); k.beginPath(); k.moveTo(-250, 1700); k.lineTo(560, 1640); k.lineTo(620, 2060); k.lineTo(-250, 2060); k.fill();
        if (lit(p)) { k.strokeStyle = "rgba(50,30,14,0.6)"; k.lineWidth = 2; k.beginPath(); for (let i = 0; i < 14; i++) { const x = -250 + i * 60; k.moveTo(x, 1700 - i * 4.5); k.lineTo(x + 40, 2060); } k.stroke(); }
        k.fillStyle = WOOD2(p); k.fillRect(470, 1560, 28, 220); k.strokeStyle = pc(p, "#c8b080", "#1a2238"); k.lineWidth = 5; k.beginPath(); for (let i = 0; i < 4; i++) k.ellipse(380, 1760 + i * 4, 60 - i * 10, 18 - i * 3, 0, 0, TAU); k.stroke();
        k.fillStyle = pc(p, "#f4ece0", "#2a3450"); k.beginPath(); k.ellipse(200, 1730, 30, 12, 0.1, 0, TAU); k.fill(); // a plastic pail
      });
      c.strokeStyle = pc(p, "rgba(250,246,236,0.55)", "rgba(110,140,190,0.4)"); c.lineWidth = 2; c.beginPath(); for (let i = 0; i < 12; i++) { const x = 650 + hash(i) * 400, y = 1560 + hash(i * 2) * 400, s2 = 10 + 10 * Math.sin(t * 1.2 + i); c.moveTo(x - s2, y); c.lineTo(x + s2, y); } c.stroke();
      fg(c, p, L, () => { coconut(c, p, 1240, 700, 900, -0.25, 7, wn * 2); }, 7);
    },
    lights: () => [{ k: "spot", x: 1020, y: 760, r: 900, i: 0.55, col: SUNRISE }, { k: "spot", x: 600, y: 500, r: 800, i: 0.3, col: DAWN }, { k: "spot", x: 400, y: 1200, r: 700, i: 0.32, col: DAWN }, { k: "spot", x: 900, y: 1300, r: 500, i: 0.25, col: SUNRISE }, { k: "spot", x: 540, y: 1750, r: 700, i: 0.18, col: CLOUD }],
    amb: () => 0.2,
    cam: cuts([{ a: PA, z0: 1.06, z1: 1.12, cx0: 560, cy0: 860, cx1: 600, cy1: 880 }, { a: DISEMBER, z0: 1.6, z1: 1.66, cx0: 380, cy0: 1050, cx1: 420, cy1: 1140 }], PB),
  };
}

// ================================================================== 3 NENEK: 9 am: the two girls walk hand in hand to the grandmother's house; cousins in the yard; nenek on the verandah; [limaPuluh] map 50 m
const [NA, NB] = SHOT_RANGE("nenek"), SEPUPU = CUE("sepupu"), NENEK = CUE("nenek"), LIMA = CUE("limaPuluh");
const CH = sizeFor("child", "wide"), CH2 = Math.round(sizeFor("child", "wide") * 0.42), AH2 = Math.round(sizeFor("adult", "wide") * 0.42);
const nPh = (t: number) => walkPhase(t) ?? (TAU * (t - NA)) / 0.8;
const N_STR = 0.9, NGY = 1130, NGY2 = 1110, FLOOR2 = 1110 - 900 * 0.33;
/** the two girls walking hand in hand (cast kanakPair, side view facing +x) */
function twoGirls(c: C2, p: Pal, x: number, y: number, h: number, t: number, ph: number) {
  groundShadow(c, p, x - 0.08 * h, y + 2, 0.32 * h, 0.03 * h, 0.35);
  kanakPair(c, p, x, y, h, p.fig, { dir: 1, walk: ph, stride: N_STR }, { t, seeds: [1, 2] });
}
function nkStreet(k: C2, p: Pal) {
  // setup A: the kampung lane between the houses: their house (left), coconut palms, a longkang with a plank bridge, nenek's house far right
  const g = k.createLinearGradient(0, -250, 0, 900); g.addColorStop(0, pc(p, "#9aacc0", "#060c1c")); g.addColorStop(1, pc(p, "#eadcc4", "#1c2644")); k.fillStyle = g; k.fillRect(-250, -250, 1580, 1150);
  k.fillStyle = pc(p, "#8a9a82", "#0e182e"); k.beginPath(); k.moveTo(-250, 820); for (let x = -250; x <= 1330; x += 8) k.lineTo(x, 760 - 260 * Math.exp(-Math.pow((x - 300) / 300, 2)) - 10 * hash(x)); k.lineTo(1330, 900); k.lineTo(-250, 900); k.fill(); // Santubong far behind in haze
  for (let i = 0; i < 12; i++) coconut(k, p, -200 + i * 130 + 40 * hash(i), 860, 300 + 100 * hash(i * 2), (hash(i * 3) - 0.5) * 0.4, 60 + i, 0, pc(p, "#7c8a6a", "#0c1628"));
  k.fillStyle = pc(p, "#8c9466", "#0a1424"); k.fillRect(-250, 850, 1580, 1200);
  stiltHouse(k, p, 860, 880, 300, 330, { seed: 7, ver: -1, stilt: 0.3, pots: true, tank: true }); // nenek's house, far
  stiltHouse(k, p, -260, 1000, 420, 560, { seed: 3, ver: 1, stilt: 0.32, pots: true }); // their house, near-left
  banana(k, p, 760, 900, 220, 4); banana(k, p, 1240, 940, 260, 9);
  // the lane: packed sand, puddles, tyre ruts; grass verges
  k.fillStyle = pc(p, "#d0b890", "#141a2e"); k.beginPath(); k.moveTo(-250, 1080); k.quadraticCurveTo(540, 1050, 1330, 1060); k.lineTo(1330, 1260); k.quadraticCurveTo(540, 1240, -250, 1270); k.fill();
  k.strokeStyle = pc(p, "rgba(120,90,60,0.4)", "rgba(0,0,0,0.3)"); k.lineWidth = 3; k.beginPath(); k.moveTo(-250, 1150); k.quadraticCurveTo(540, 1130, 1330, 1140); k.moveTo(-250, 1200); k.quadraticCurveTo(540, 1180, 1330, 1190); k.stroke();
  for (const [x, y, w] of [[260, 1190, 80], [800, 1170, 60]] as [number, number, number][]) { k.fillStyle = WATER(p); k.beginPath(); k.ellipse(x, y, w, w * 0.14, 0, 0, TAU); k.fill(); }
  longkang(k, p, -250, 1330, 1320, 60, 5); plank(k, p, 520, 1290, 140, 18);
  for (let i = 0; i < 6; i++) coconut(k, p, -150 + i * 270 + 50 * hash(i * 7), 1040, 520 + 80 * hash(i), (hash(i * 5) - 0.5) * 0.3, 80 + i);
  motorbike(k, p, 330, 1060, 120);
  grassTufts(k, p, -250, 1330, 1340, 1500, 60, 3, 40, 0, 0.1);
  litter(k, p, -250, 1330, 1380, 2000, 90, 17, 1.4);
}
function nkYard(k: C2, p: Pal) {
  // setup B: nenek's yard: the house with verandah (right), rambutan tree, clothesline posts, a pondok, chickens' coop, potted plants
  const g = k.createLinearGradient(0, -250, 0, 900); g.addColorStop(0, pc(p, "#9aacc0", "#060c1c")); g.addColorStop(1, pc(p, "#eadcc4", "#1c2644")); k.fillStyle = g; k.fillRect(-250, -250, 1580, 1150);
  for (let i = 0; i < 10; i++) coconut(k, p, -200 + i * 160 + 40 * hash(i * 2), 820, 260 + 90 * hash(i * 3), (hash(i) - 0.5) * 0.4, 120 + i, 0, pc(p, "#7c8a6a", "#0c1628"));
  k.fillStyle = pc(p, "#8c9466", "#0a1424"); k.fillRect(-250, 800, 1580, 1260);
  // rambutan tree (left), dense crown with red fruit clusters
  k.strokeStyle = BARK(p); k.lineWidth = 34; k.beginPath(); k.moveTo(60, 1070); k.quadraticCurveTo(80, 800, 40, 560); k.stroke(); k.lineWidth = 14; k.beginPath(); k.moveTo(60, 760); k.quadraticCurveTo(160, 640, 260, 600); k.stroke();
  k.fillStyle = LEAF2(p); for (let i = 0; i < 60; i++) { const a = hash(i * 1.3) * TAU, r = 200 * Math.sqrt(hash(i * 2.7)); k.beginPath(); k.arc(80 + Math.cos(a) * r * 1.3, 480 + Math.sin(a) * r * 0.6, 40 + 30 * hash(i), 0, TAU); k.fill(); }
  k.fillStyle = LEAF(p); for (let i = 0; i < 40; i++) { const a = hash(i * 4.3) * TAU, r = 180 * Math.sqrt(hash(i * 5.1)); k.beginPath(); k.arc(100 + Math.cos(a) * r * 1.3, 460 + Math.sin(a) * r * 0.55, 26 + 20 * hash(i), 0, TAU); k.fill(); }
  k.fillStyle = pc(p, "#c43a2a", "#2a1222"); for (let i = 0; i < 30; i++) { const a = hash(i * 7.3) * TAU, r = 200 * Math.sqrt(hash(i * 8.1)); k.beginPath(); k.arc(80 + Math.cos(a) * r * 1.3, 520 + Math.sin(a) * r * 0.5, 7, 0, TAU); k.fill(); }
  stiltHouse(k, p, 700, NGY2, 600, 900, { seed: 11, ver: -1, stilt: 0.33, pots: true, tank: false });
  // pondok (small rest hut) in the back, coop, clothesline posts, a plastic chair, a basin
  k.fillStyle = WOOD2(p); k.fillRect(300, 900, 8, 120); k.fillRect(420, 900, 8, 120); k.fillStyle = pc(p, "#9a8a5a", "#0e1628"); k.beginPath(); k.moveTo(280, 910); k.lineTo(364, 860); k.lineTo(448, 910); k.fill(); k.fillStyle = WOOD(p); k.fillRect(296, 980, 136, 10);
  k.strokeStyle = WOOD2(p); k.lineWidth = 6; k.beginPath(); k.moveTo(170, 1100); k.lineTo(170, 820); k.moveTo(560, 1080); k.lineTo(560, 830); k.stroke();
  k.fillStyle = pc(p, "#3a7aa0", "#0e1a32"); k.beginPath(); k.ellipse(620, 1120, 40, 12, 0, 0, TAU); k.fill(); // basin
  bougainvillea(k, p, 640, 1100, 110, 33, false);
  grassTufts(k, p, -250, 1330, 1150, 1500, 70, 7, 46, 0, 0.1);
  k.fillStyle = pc(p, "#c8b088", "#141a2e"); k.beginPath(); k.moveTo(-250, 1140); k.quadraticCurveTo(300, 1090, 700, 1110); k.lineTo(700, 1170); k.quadraticCurveTo(300, 1160, -250, 1220); k.fill(); // the worn path to the stairs
  litter(k, p, -250, 1330, 1200, 2000, 110, 23, 1.4);
}
function nkMap(k: C2, p: Pal) {
  // setup C: top-down kampung map (paper in lit pass): two roofs 50 m apart joined by a dotted path; palms, drains, other roofs
  k.fillStyle = pc(p, "#e4d8bc", "#101a30"); k.fillRect(-250, -250, 1580, 2400);
  k.strokeStyle = pc(p, "rgba(120,100,70,0.25)", "rgba(80,100,140,0.18)"); k.lineWidth = 1; k.beginPath(); for (let x = -240; x < 1330; x += 60) { k.moveTo(x, -250); k.lineTo(x, 2150); } for (let y = -240; y < 2150; y += 60) { k.moveTo(-250, y); k.lineTo(1330, y); } k.stroke();
  // lane, longkang, river edge
  k.fillStyle = pc(p, "#d2bf98", "#16203a"); k.beginPath(); k.moveTo(-250, 1080); k.bezierCurveTo(300, 1020, 700, 1120, 1330, 1040); k.lineTo(1330, 1110); k.bezierCurveTo(700, 1190, 300, 1090, -250, 1150); k.fill();
  k.strokeStyle = pc(p, "#7c8e98", "#22345a"); k.lineWidth = 8; k.beginPath(); k.moveTo(-250, 1180); k.bezierCurveTo(300, 1120, 700, 1220, 1330, 1140); k.stroke();
  k.fillStyle = pc(p, "#a8b4b8", "#18284a"); k.beginPath(); k.moveTo(-250, 1700); k.bezierCurveTo(300, 1620, 800, 1760, 1330, 1640); k.lineTo(1330, 2150); k.lineTo(-250, 2150); k.fill();
  // other roofs (grey) + palm tops (stars)
  const roof = (x: number, y: number, w: number, h: number, a: number, col: string) => { k.save(); k.translate(x, y); k.rotate(a); k.fillStyle = col; k.fillRect(-w / 2, -h / 2, w, h); k.strokeStyle = pc(p, "rgba(40,30,20,0.6)", "rgba(0,0,0,0.5)"); k.lineWidth = 2; k.beginPath(); k.moveTo(-w / 2, 0); k.lineTo(w / 2, 0); k.stroke(); k.lineWidth = 1; k.beginPath(); for (let xx = -w / 2 + 6; xx < w / 2; xx += 7) { k.moveTo(xx, -h / 2); k.lineTo(xx, h / 2); } k.stroke(); if (lit(p)) { k.strokeStyle = p.ink; k.lineWidth = 2; k.strokeRect(-w / 2, -h / 2, w, h); } k.restore(); };
  for (let i = 0; i < 14; i++) { const x = -200 + hash(i * 3.3) * 1480, y = 1250 + hash(i * 5.1) * 380; roof(x, y, 70 + 30 * hash(i), 50 + 20 * hash(i * 2), (hash(i * 4) - 0.5) * 0.4, pc(p, "#b4b0a4", "#1e2a46")); }
  for (let i = 0; i < 8; i++) { const x = -200 + hash(i * 9.3) * 1480, y = 680 + hash(i * 6.1) * 300; if (Math.abs(x - 540) < 420) continue; roof(x, y, 70, 50, (hash(i) - 0.5) * 0.4, pc(p, "#b4b0a4", "#1e2a46")); }
  const palmTop = (x: number, y: number, r: number) => { k.strokeStyle = pc(p, "#6e7c48", "#14223a"); k.lineWidth = 3; k.beginPath(); for (let j = 0; j < 9; j++) { const a = (j / 9) * TAU + hash(x) ; k.moveTo(x, y); k.quadraticCurveTo(x + Math.cos(a + 0.2) * r * 0.6, y + Math.sin(a + 0.2) * r * 0.6, x + Math.cos(a) * r, y + Math.sin(a) * r); } k.stroke(); };
  for (let i = 0; i < 26; i++) { const x = -220 + hash(i * 2.9) * 1520, y = 660 + hash(i * 7.7) * 1000; if (Math.abs(x - 250) < 120 && Math.abs(y - 900) < 90) continue; if (Math.abs(x - 830) < 140 && Math.abs(y - 770) < 100) continue; if (y > 640 && y < 1100 && x > 380 && x < 700) continue; palmTop(x, y, 26 + 16 * hash(i)); }
  // the two houses (highlighted roofs)
  roof(250, 900, 150, 104, -0.06, pc(p, "#c8b494", "#2a3656")); roof(830, 770, 170, 116, 0.05, pc(p, "#d2a080", "#3a2c4a"));
  // dotted path between them
  k.strokeStyle = pc(p, "#a4141a", "#c8404a"); k.lineWidth = 7; k.setLineDash([4, 18]); k.lineCap = "round"; k.beginPath(); k.moveTo(330, 900); k.bezierCurveTo(470, 940, 600, 860, 740, 800); k.stroke(); k.setLineDash([]);
  // labels (crisp)
  k.textAlign = "center"; k.textBaseline = "middle"; k.lineJoin = "round";
  const lab = (txt: string, x: number, y: number, px: number, col: string) => { k.font = `900 ${px}px "DejaVu Sans", Arial, sans-serif`; k.strokeStyle = "#f4ecda"; k.lineWidth = px * 0.22; k.strokeText(txt, x, y); k.fillStyle = col; k.fillText(txt, x, y); };
  lab("RUMAH", 250, 1000, 40, "#1a120c"); lab("RUMAH NENEK", 830, 878, 40, "#1a120c"); lab("50 M", 540, 1010, 70, "#a4141a");
  // compass + scale bar (bottom-left of the map area)
  k.strokeStyle = pc(p, "#1a120c", "#c8bca0"); k.lineWidth = 3; k.beginPath(); k.moveTo(120, 760); k.lineTo(120, 680); k.moveTo(108, 700); k.lineTo(120, 680); k.lineTo(132, 700); k.stroke(); k.font = `800 22px "DejaVu Sans", Arial, sans-serif`; k.fillStyle = pc(p, "#1a120c", "#c8bca0"); k.fillText("U", 120, 660);
}
const MAP_PATH = (q: number): P2 => { const b = (a: number, b2: number, c2: number, d: number) => (1 - q) ** 3 * a + 3 * (1 - q) ** 2 * q * b2 + 3 * (1 - q) * q * q * c2 + q ** 3 * d; return [b(330, 470, 600, 740), b(900, 940, 860, 800)]; };
function nenekShot(): Shot {
  const N_C2 = SEPUPU, N_C3 = LIMA;
  const xA = (t: number) => 180 + walkDistance(nPh(t) - nPh(NA), CH, { stride: N_STR, age: "child" });
  const xB = (t: number) => 20 + walkDistance(nPh(t) - nPh(N_C2), CH2, { stride: N_STR, age: "child" });
  return {
    name: "nenek", a: NA, b: NB, dust: 0.35,
    draw: (c, p, u, t, L) => {
      const wn = 0.5 + 0.5 * gust(t);
      if (t < N_C2) {
        L(0.7); cached(c, p, "h11a_nk_st_bg", -250, -250, 1580, 1150, 0.5, (k) => { const g = k.createLinearGradient(0, -250, 0, 900); g.addColorStop(0, pc(p, "#9aacc0", "#060c1c")); g.addColorStop(1, pc(p, "#eadcc4", "#1c2644")); k.fillStyle = g; k.fillRect(-250, -250, 1580, 1150); });
        L(1); cached(c, p, "h11a_nk_st", -250, -250, 1580, 2300, 0.55, (k) => nkStreet(k, p));
        clothesline(c, p, 230, 820, 520, 840, t, 2, wn, 1);
        for (let i = 0; i < 4; i++) chicken(c, p, 700 + i * 70 + 20 * Math.sin(t * 0.3 + i), 1100 + (i % 2) * 20, 34, t, i, i % 2 ? -1 : 1);
        cat(c, p, 990, 878, 40, t);
        for (let i = 0; i < 2; i++) butterfly(c, p, 600 + 140 * Math.sin(t * 0.5 + i * 3), 900 + 40 * Math.sin(t * 0.9 + i), 9, t + i, pc(p, "#e8c040", "#3a3622"));
        dragonfly(c, p, 420 + 30 * Math.sin(t * 0.7), 1260 + 10 * Math.sin(t * 1.3), 18, t);
        twoGirls(c, p, xA(t), NGY, CH, t, nPh(t));
        L(1.3); for (let i = 0; i < 5; i++) fern(c, p, -100 + i * 300, 1900, 260, -Math.PI / 2 + (i % 2 ? 0.7 : -0.7), wn * 3 * Math.sin(t * 0.7 + i), LEAF2(p), 3);
        fg(c, p, L, () => { banana(c, p, 1150, 900, 700, 3, wn * 3); }, 7);
        return;
      }
      if (t < N_C3) {
        L(1); cached(c, p, "h11a_nk_yd", -250, -250, 1580, 2300, 0.55, (k) => nkYard(k, p));
        clothesline(c, p, 170, 840, 560, 850, t, 4, wn, 1);
        cat(c, p, 640, 1104, 36, t + 2);
        for (let i = 0; i < 3; i++) chicken(c, p, 360 + i * 60 + 30 * Math.sin(t * 0.25 + i * 2), 1180 + (i % 2) * 18, 28, t, i + 5, i % 2 ? -1 : 1);
        // the cousins playing in the yard: one crouched by a puddle with a stick, one standing; a ball rolling slowly
        { const bx = 520 + 40 * Math.sin((t - N_C2) * 0.8); c.fillStyle = pc(p, "#d04040", "#2a1424"); c.beginPath(); c.arc(bx, NGY2 + 12 - 9, 9, 0, TAU); c.fill(); }
        groundShadow(c, p, 420, NGY2 + 22, 50, 6, 0.3); kanak(c, p, 420, NGY2 + 20, CH2, p.fig, { dir: 1 }, { t, act: "play", seed: 5 });
        groundShadow(c, p, 600, NGY2 + 6, 40, 5, 0.3); kanak(c, p, 600, NGY2 + 4, CH2 * 1.05, p.fig, { dir: -1 }, { t, act: "stand", seed: 6 });
        // nenek on the verandah: at [nenek] she comes to the railing (window act) and looks down at the arriving girls
        const vx = 700 - 600 * 0.32, mx = vx + 110, rt = FLOOR2 - 10 - 900 * 0.42 * 0.36, atRail = sst(NENEK - 0.3, NENEK + 0.5, t);
        mak(c, p, mx, FLOOR2 - 10 + 1, AH2, p.fig, { dir: -1, head: 0.12 * atRail, ...(atRail > 0.5 ? { reachB: [mx - 0.2 * AH2, rt + 2] as P2, gripB: "open" as const } : {}) }, { t, act: "stand", seed: 4 });
        // railing over her (drawn again in front so she is behind it)
        { c.strokeStyle = WOOD2(p); c.lineWidth = 4; c.beginPath(); c.moveTo(vx, rt); c.lineTo(vx + 192, rt); c.stroke(); c.lineWidth = 2; c.beginPath(); for (let bx = vx + 8; bx < vx + 188; bx += 11) { c.moveTo(bx, rt); c.lineTo(bx, FLOOR2 - 10); } c.stroke(); }
        twoGirls(c, p, xB(t), NGY2 + 30, CH2, t, nPh(t));
        L(1.25); cached(c, p, "h11a_nk_near", -250, 1400, 1580, 660, 0.55, (k) => nearYard(k, p, 3));
        fg(c, p, L, () => { for (let i = 0; i < 5; i++) leaf(c, p, -40 + i * 30, 120 + i * 50, 160, 0.4 + i * 0.25 + 0.05 * Math.sin(t + i), 0.3, p.fig, false); }, 7);
        return;
      }
      // MAP: top-down, the two little dots walking the dotted path (synced to the steps), a 50 M label
      L(1); cached(c, p, "h11a_nk_map", -250, -250, 1580, 2400, 0.6, (k) => nkMap(k, p));
      const q = clamp((t - N_C3) / (NB - N_C3 - 0.25)), sx = 0.004 * Math.sin(nPh(t) * 2);
      for (let i = 0; i < 2; i++) { const [px, py] = MAP_PATH(clamp(q - i * 0.035 + sx)); c.fillStyle = shade(p, 0.35); c.beginPath(); c.ellipse(px + 3, py + 5, 10, 5, 0, 0, TAU); c.fill(); c.fillStyle = i ? PINK(p) : YEL(p); c.beginPath(); c.arc(px, py, 15, 0, TAU); c.fill(); c.fillStyle = p.fig; c.beginPath(); c.arc(px, py, 9, 0, TAU); c.fill(); }
      // footprint dots behind them, fading
      for (let j = 1; j < 14; j++) { const qq = q - j * 0.03; if (qq < 0) break; const [px, py] = MAP_PATH(qq); c.fillStyle = pc(p, `rgba(40,24,14,${0.35 * (1 - j / 14)})`, `rgba(180,190,220,${0.3 * (1 - j / 14)})`); c.beginPath(); c.arc(px + (j % 2 ? 5 : -5), py + 9, 2.5, 0, TAU); c.fill(); }
      // a cloud shadow drifting over the map, birds' shadows
      { const cx2 = -300 + ((t - N_C3) * 60) % 1600; const g = c.createRadialGradient(cx2, 1300, 0, cx2, 1300, 380); g.addColorStop(0, shade(p, 0.12)); g.addColorStop(1, shade(p, 0)); c.fillStyle = g; c.fillRect(cx2 - 380, 920, 760, 760); }
      for (let i = 0; i < 3; i++) flyer(c, 1100 - ((t - N_C3) * 90 + i * 70) % 1400, 1300 + i * 40, 10, 0.5 + 0.5 * Math.sin(t * 8 + i), shade(p, 0.35));
    },
    lights: (u, t) => (t < LIMA ? [{ k: "spot", x: 800, y: 500, r: 1000, i: 0.55, col: NOON }, { k: "spot", x: 400, y: 1000, r: 800, i: 0.45, col: DAWN }, { k: "spot", x: 540, y: 1600, r: 700, i: 0.2, col: CLOUD }]
      : [{ k: "spot", x: 540, y: 900, r: 900, i: 0.55, col: NOON }, { k: "spot", x: 540, y: 1500, r: 800, i: 0.3, col: CLOUD }]),
    amb: (u, t) => (t < LIMA ? 0.3 : 0.48),
    cam: cuts([{ a: NA, z0: 1.04, z1: 1.08, cx0: 520, cy0: 930, cx1: 600, cy1: 920 }, { a: N_C2, z0: 1.1, z1: 1.13, cx0: 520, cy0: 860, cx1: 540, cy1: 850 }, { a: NENEK, z0: 1.13, z1: 1.26, cx0: 540, cy0: 850, cx1: 580, cy1: 800 }, { a: N_C3, z0: 1.1, z1: 1.16, cx0: 540, cy0: 930, cx1: 545, cy1: 920 }], NB),
  };
}

// ================================================================== 4 MISSING: 11 am: the empty play spot by the longkang (leaf boat, stick, small footprints) → [ayah] the father looking around → [takAda] the swing moving by itself
const [MA, MB] = SHOT_RANGE("missing"), AYAH = CUE("ayah"), TAKADA = CUE("takAda");
const MH = sizeFor("adult", "wide"), MGY = 1130;
function footprint(k: C2, p: Pal, x: number, y: number, s: number, rot: number) {
  k.save(); k.translate(x, y); k.rotate(rot); k.scale(1, 0.5); k.fillStyle = pc(p, "#3e2c1c", "#03050a");
  k.beginPath(); k.ellipse(0, 0, s * 0.5, s * 0.22, 0, 0, TAU); k.fill(); k.beginPath(); k.ellipse(-s * 0.05, 0, s * 0.3, s * 0.14, 0, 0, TAU); k.fill();
  for (let i = 0; i < 5; i++) { k.beginPath(); k.arc(s * 0.52 + (i === 0 ? s * 0.04 : 0), (i - 2) * s * 0.09, s * (i === 0 ? 0.07 : 0.05), 0, TAU); k.fill(); }
  k.fillStyle = pc(p, "rgba(220,200,170,0.35)", "rgba(80,100,140,0.25)"); k.beginPath(); k.ellipse(0, -s * 0.24, s * 0.5, s * 0.05, 0, 0, TAU); k.fill();
  k.restore();
}
function msClose(k: C2, p: Pal) {
  // close on the drain bank: mud with two pairs of small bare footprints walking away (left→right then off), grass, a stick, pebbles
  k.fillStyle = pc(p, "#8c7a5a", "#0a0e1c"); k.fillRect(-250, -250, 1580, 2300);
  for (let i = 0; i < 40; i++) coconut(k, p, -200 + i * 40, 520, 240 + 80 * hash(i), (hash(i * 2) - 0.5) * 0.3, 200 + i, 0, pc(p, "#7c8a6a", "#0c1628"));
  k.fillStyle = pc(p, "#9aa06a", "#0c1626"); k.fillRect(-250, 500, 1580, 260);
  grassTufts(k, p, -250, 1330, 560, 760, 120, 5, 60, 0, 0.15);
  // bank (mud) + the longkang channel through the lower middle
  k.fillStyle = MUD(p); k.beginPath(); k.moveTo(-250, 760); for (let x = -250; x <= 1330; x += 20) k.lineTo(x, 760 + 10 * Math.sin(x * 0.02)); k.lineTo(1330, 1180); k.lineTo(-250, 1180); k.fill();
  for (let i = 0; i < 300; i++) { const x = -250 + hash(i * 1.7) * 1580, y = 770 + hash(i * 3.1) * 400; k.fillStyle = hash(i) > 0.5 ? SOIL(p) : pc(p, "#4a3626", "#04060c"); k.beginPath(); k.ellipse(x, y, 2 + 5 * hash(i * 2), 1.5 + 2 * hash(i * 3), 0, 0, TAU); k.fill(); }
  k.fillStyle = WATER(p); k.beginPath(); k.moveTo(-250, 1180); k.bezierCurveTo(300, 1160, 700, 1200, 1330, 1170); k.lineTo(1330, 1400); k.bezierCurveTo(700, 1420, 300, 1380, -250, 1400); k.fill();
  k.fillStyle = pc(p, "rgba(40,30,20,0.35)", "rgba(0,0,0,0.35)"); k.fillRect(-250, 1180, 1580, 26);
  if (lit(p)) { k.strokeStyle = p.ink; k.lineWidth = 2; k.beginPath(); k.moveTo(-250, 1182); k.bezierCurveTo(300, 1162, 700, 1202, 1330, 1172); k.stroke(); }
  // the far bank
  k.fillStyle = MUD(p); k.beginPath(); k.moveTo(-250, 1400); k.bezierCurveTo(300, 1380, 700, 1420, 1330, 1400); k.lineTo(1330, 2050); k.lineTo(-250, 2050); k.fill();
  grassTufts(k, p, -250, 1330, 1440, 1900, 90, 9, 80, 0, 0.2);
  // two pairs of small footprints: crouched-play scuffs by the edge, then walking away up the bank to the right
  k.fillStyle = pc(p, "rgba(60,40,24,0.5)", "rgba(0,0,0,0.4)"); for (const [x, y] of [[420, 1060], [520, 1080]] as P2[]) { k.beginPath(); k.ellipse(x, y, 70, 22, 0, 0, TAU); k.fill(); } // where they crouched
  const prints: [number, number, number][] = [[380, 1100, 0.1], [450, 1120, -0.1], [560, 1110, 0.1], [610, 1130, -0.05], [640, 1000, -0.35], [700, 1020, -0.4], [740, 940, -0.5], [800, 960, -0.45], [840, 880, -0.55], [900, 900, -0.5], [930, 830, -0.6], [990, 850, -0.55]];
  prints.forEach(([x, y, r], i) => footprint(k, p, x, y, 46 - i * 1.2, r));
  // the stick, pebbles, a broken leaf, a sweet wrapper? (no: keep it real) — snail on a stone
  k.strokeStyle = BARK(p); k.lineWidth = 9; k.beginPath(); k.moveTo(300, 1150); k.quadraticCurveTo(420, 1120, 540, 1168); k.stroke(); k.lineWidth = 4; k.beginPath(); k.moveTo(470, 1140); k.lineTo(500, 1110); k.stroke();
  for (let i = 0; i < 26; i++) { const x = -200 + hash(i * 5.3) * 1500, y = 800 + hash(i * 2.2) * 360; k.fillStyle = pc(p, "#c6beaa", "#121a2e"); k.beginPath(); k.ellipse(x, y, 4 + 6 * hash(i), 3 + 3 * hash(i * 2), 0, 0, TAU); k.fill(); }
  litter(k, p, -250, 1330, 780, 1170, 50, 7, 1.6);
}
function msWide(k: C2, p: Pal) {
  // wide: the yard by the drain at 11 am, houses, palms, plank bridge, motorbike, the play spot empty
  const g = k.createLinearGradient(0, -250, 0, 900); g.addColorStop(0, pc(p, "#a4b0bc", "#060c1c")); g.addColorStop(1, pc(p, "#ece0cc", "#1c2644")); k.fillStyle = g; k.fillRect(-250, -250, 1580, 1150);
  for (let i = 0; i < 12; i++) coconut(k, p, -200 + i * 140 + 30 * hash(i), 820, 300 + 100 * hash(i * 2), (hash(i * 3) - 0.5) * 0.4, 300 + i, 0, pc(p, "#7c8a6a", "#0c1628"));
  k.fillStyle = pc(p, "#8c9466", "#0a1424"); k.fillRect(-250, 800, 1580, 1260);
  stiltHouse(k, p, -200, 960, 460, 520, { seed: 41, ver: 1, stilt: 0.32, pots: true, tank: true });
  stiltHouse(k, p, 820, 900, 320, 360, { seed: 42, ver: -1, stilt: 0.3 });
  motorbike(k, p, 520, 980, 110); banana(k, p, 760, 940, 240, 12);
  k.fillStyle = pc(p, "#c8b088", "#141a2e"); k.fillRect(-250, 1000, 1580, 140);
  longkang(k, p, -250, 1330, 1250, 90, 9); plank(k, p, 300, 1205, 150, 20);
  grassTufts(k, p, -250, 1330, 1310, 1600, 70, 13, 60, 0, 0.1);
  litter(k, p, -250, 1330, 1320, 2000, 90, 29, 1.5);
}
function msSwing(k: C2, p: Pal) {
  // the empty yard: a big rambutan tree branch, the swing ropes hang from it (live), packed earth worn bare under the swing, a slipper? no: nothing
  const g = k.createLinearGradient(0, -250, 0, 900); g.addColorStop(0, pc(p, "#a4b0bc", "#060c1c")); g.addColorStop(1, pc(p, "#ece0cc", "#1c2644")); k.fillStyle = g; k.fillRect(-250, -250, 1580, 1150);
  for (let i = 0; i < 12; i++) coconut(k, p, -200 + i * 140 + 30 * hash(i * 4), 860, 280 + 100 * hash(i * 2), (hash(i * 3) - 0.5) * 0.4, 400 + i, 0, pc(p, "#7c8a6a", "#0c1628"));
  k.fillStyle = pc(p, "#8c9466", "#0a1424"); k.fillRect(-250, 840, 1580, 1260);
  stiltHouse(k, p, 760, 920, 420, 420, { seed: 51, ver: -1, stilt: 0.3, pots: true });
  k.fillStyle = pc(p, "#b49a74", "#10162a"); k.beginPath(); k.ellipse(600, 1180, 260, 50, 0, 0, TAU); k.fill(); // worn earth
  // tree trunk left + the big branch across the top (swing hangs at x 600)
  k.strokeStyle = BARK(p); k.lineWidth = 60; k.beginPath(); k.moveTo(130, 1200); k.quadraticCurveTo(170, 800, 120, 300); k.stroke(); k.lineWidth = 26; k.beginPath(); k.moveTo(140, 520); k.quadraticCurveTo(420, 440, 820, 470); k.stroke();
  if (lit(p)) { k.strokeStyle = "rgba(40,28,16,0.5)"; k.lineWidth = 2; for (let i = 0; i < 12; i++) { k.beginPath(); k.moveTo(110 + 10 * hash(i), 1180 - i * 70); k.lineTo(150 + 10 * hash(i * 2), 1150 - i * 72); k.stroke(); } }
  k.fillStyle = LEAF2(p); for (let i = 0; i < 70; i++) { k.beginPath(); k.arc(-100 + hash(i * 1.3) * 1000, 180 + hash(i * 2.9) * 280, 40 + 30 * hash(i), 0, TAU); k.fill(); }
  k.fillStyle = LEAF(p); for (let i = 0; i < 50; i++) { k.beginPath(); k.arc(-60 + hash(i * 4.7) * 920, 230 + hash(i * 3.1) * 230, 24 + 20 * hash(i), 0, TAU); k.fill(); }
  k.fillStyle = pc(p, "#c43a2a", "#2a1222"); for (let i = 0; i < 26; i++) { k.beginPath(); k.arc(-60 + hash(i * 6.3) * 900, 330 + hash(i * 5.7) * 160, 7, 0, TAU); k.fill(); }
  grassTufts(k, p, -250, 1330, 1240, 1600, 80, 21, 60, 0, 0.1);
  litter(k, p, -250, 1330, 1100, 2000, 120, 37, 1.5);
}
function missingShot(): Shot {
  const M_C2 = AYAH, M_C3 = TAKADA;
  return {
    name: "missing", a: MA, b: MB, dust: 0.3,
    draw: (c, p, u, t, L) => {
      const wn = 0.5 + 0.5 * gust(t);
      if (t < M_C2) {
        L(1); cached(c, p, "h11a_ms_close", -250, -250, 1580, 2300, 0.55, (k) => msClose(k, p));
        // water flowing (dash streaks), the leaf boat bobbing and turning slowly against the stick, a dragonfly, a frog, water striders
        c.strokeStyle = pc(p, "rgba(240,240,232,0.5)", "rgba(120,150,200,0.35)"); c.lineWidth = 2; c.beginPath(); for (let i = 0; i < 30; i++) { const x = -250 + ((hash(i * 1.9) * 1580 + t * 40) % 1580), y = 1220 + hash(i * 3.7) * 160; c.moveTo(x, y); c.lineTo(x + 20 + 20 * hash(i), y + 1); } c.stroke();
        { const bx = 560 + 14 * Math.sin(t * 0.6), by = 1250 + 4 * Math.sin(t * 1.3), r = 0.15 * Math.sin(t * 0.5);
          c.save(); c.translate(bx, by); c.rotate(r); c.fillStyle = shade(p, 0.25); c.beginPath(); c.ellipse(4, 14, 90, 12, 0, 0, TAU); c.fill();
          c.fillStyle = pc(p, "#6e8a3a", "#0c1828"); c.beginPath(); c.moveTo(-90, 0); c.quadraticCurveTo(-40, 26, 0, 26); c.quadraticCurveTo(40, 26, 90, 0); c.lineTo(60, 6); c.lineTo(-60, 6); c.closePath(); c.fill(); // folded leaf hull
          c.fillStyle = pc(p, "#88a44a", "#10203a"); c.beginPath(); c.moveTo(-60, 4); c.lineTo(0, -8); c.lineTo(60, 4); c.closePath(); c.fill();
          c.strokeStyle = pc(p, "#c8b088", "#2a3450"); c.lineWidth = 2.5; c.beginPath(); c.moveTo(0, 4); c.lineTo(0, -54); c.stroke(); // twig mast
          c.fillStyle = pc(p, "#9ab45a", "#142440"); c.beginPath(); c.moveTo(2, -52); c.quadraticCurveTo(34 + 4 * Math.sin(t * 2), -36, 2, -14); c.fill(); // leaf sail
          if (lit(p)) { c.strokeStyle = "rgba(30,30,10,0.6)"; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-90, 0); c.quadraticCurveTo(-40, 26, 0, 26); c.quadraticCurveTo(40, 26, 90, 0); c.stroke(); }
          c.restore();
          for (let i = 0; i < 3; i++) { const q = ((t * 0.6 + i / 3) % 1); c.strokeStyle = pc(p, `rgba(240,240,232,${0.5 * (1 - q)})`, `rgba(120,150,200,${0.35 * (1 - q)})`); c.lineWidth = 1.5; c.beginPath(); c.ellipse(bx, by + 18, 90 + 60 * q, 12 + 8 * q, 0, 0, TAU); c.stroke(); } }
        for (let i = 0; i < 3; i++) { const x = 200 + i * 300 + 40 * Math.sin(t * 0.4 + i * 2), y = 1300 + 30 * i; c.strokeStyle = pc(p, "#2a2018", "#03050a"); c.lineWidth = 1.5; c.beginPath(); for (const sd of [-1, 1]) { c.moveTo(x, y); c.lineTo(x + 14, y + sd * 10); c.moveTo(x, y); c.lineTo(x - 12, y + sd * 9); } c.stroke(); } // water striders
        dragonfly(c, p, 760 + 40 * Math.sin(t * 0.6), 980 + 20 * Math.sin(t * 1.1), 30, t);
        frog(c, p, 140, 1170, 34, t); snail(c, p, 960, 1110, 16);
        for (let i = 0; i < 2; i++) butterfly(c, p, 300 + 200 * Math.sin(t * 0.4 + i * 3), 680 + 30 * Math.sin(t * 0.9 + i), 12, t + i, pc(p, "#f0f0e0", "#3a4a6a"));
        L(1.3); for (let i = 0; i < 5; i++) fern(c, p, -100 + i * 300, 1980, 300, -Math.PI / 2 + (i % 2 ? 0.7 : -0.7), wn * 3 * Math.sin(t * 0.7 + i), LEAF2(p), 3);
        fg(c, p, L, () => { for (let i = 0; i < 4; i++) leaf(c, p, 1100 - i * 20, 100 + i * 60, 180, Math.PI * 0.8 - i * 0.2 + 0.05 * Math.sin(t + i), 0.25, p.fig, false); }, 7);
        return;
      }
      if (t < M_C3) {
        L(1); cached(c, p, "h11a_ms_wide", -250, -250, 1580, 2300, 0.55, (k) => msWide(k, p));
        clothesline(c, p, 280, 760, 600, 780, t, 6, wn, 1);
        for (let i = 0; i < 3; i++) chicken(c, p, 160 + i * 80 + 20 * Math.sin(t * 0.3 + i), 1110 + (i % 2) * 16, 32, t, i + 9, i % 2 ? -1 : 1);
        // the father: hand shading his eyes, scanning (slow head turn via look), by the drain
        const fx = 720, scan = Math.sin((t - M_C2) * 1.3);
        groundShadow(c, p, fx + 20, MGY + 4, 0.16 * MH, 0.02 * MH, 0.4);
        kawan(c, p, fx, MGY, MH, p.fig, { dir: -1, reachF: [fx - 0.07 * MH, MGY - 0.9 * MH], gripF: "open", curlF: 0.15, look: -0.08 + 0.04 * scan, head: -0.05 }, { t, seed: 12, act: "stand" });
        dragonfly(c, p, 360 + 60 * Math.sin(t * 0.5), 1180 + 20 * Math.sin(t), 22, t);
        L(1.25); cached(c, p, "h11a_ms_near", -250, 1400, 1580, 660, 0.55, (k) => nearYard(k, p, 9));
        fg(c, p, L, () => { coconut(c, p, -120, 1300, 1100, 0.25, 3, wn * 2); }, 7);
        return;
      }
      // the empty swing moving by itself in the breeze (pendulum, eased), leaves blowing past
      L(1); cached(c, p, "h11a_ms_swing", -250, -250, 1580, 2300, 0.55, (k) => msSwing(k, p));
      const sa = 0.12 * Math.sin((t - M_C3) * 2.2 + 0.8) * (0.7 + 0.3 * wn), top1: P2 = [560, 474], top2: P2 = [660, 478], Lr = 560;
      const s1: P2 = [top1[0] + Math.sin(sa) * Lr, top1[1] + Math.cos(sa) * Lr], s2: P2 = [top2[0] + Math.sin(sa) * Lr, top2[1] + Math.cos(sa) * Lr];
      groundShadow(c, p, (s1[0] + s2[0]) / 2 + 10, 1150, 70, 10, 0.3);
      c.strokeStyle = pc(p, "#b49a6a", "#1a2238"); c.lineWidth = 4; c.beginPath(); c.moveTo(top1[0], top1[1]); c.lineTo(s1[0], s1[1]); c.moveTo(top2[0], top2[1]); c.lineTo(s2[0], s2[1]); c.stroke();
      c.fillStyle = WOOD(p); c.save(); c.translate((s1[0] + s2[0]) / 2, (s1[1] + s2[1]) / 2); c.rotate(sa * 0.3); c.fillRect(-70, -6, 140, 16); if (lit(p)) { c.strokeStyle = p.ink; c.lineWidth = 1.6; c.strokeRect(-70, -6, 140, 16); } c.restore();
      c.strokeStyle = pc(p, "#8a6a40", "#141a2e"); c.lineWidth = 6; c.beginPath(); c.moveTo(top1[0] - 6, top1[1] - 6); c.lineTo(top1[0] + 6, top1[1] + 4); c.moveTo(top2[0] - 6, top2[1] - 6); c.lineTo(top2[0] + 6, top2[1] + 4); c.stroke(); // rope knots
      for (let i = 0; i < 6; i++) { const q = ((t - M_C3) * 0.35 + i / 6) % 1, lx = lerp(-100, 1180, q), ly = 900 + 200 * hash(i) + 60 * Math.sin(q * 9 + i); c.save(); c.translate(lx, ly); c.rotate(t * 2 + i); leaf(c, p, 0, 0, 22, 0, 0.35, pc(p, "#b07a3a", "#141a2c"), false); c.restore(); }
      for (let i = 0; i < 3; i++) chicken(c, p, 940 + i * 50, 1210 + i * 10, 26, t, i + 20, -1);
      L(1.3); grassTufts(c, p, -250, 1330, 1700, 2000, 30, 41, 120, t, 0.4 * wn);
      fg(c, p, L, () => { for (let i = 0; i < 5; i++) leaf(c, p, -40 + i * 30, 60 + i * 50, 160, 0.4 + i * 0.25 + 0.06 * Math.sin(t + i), 0.3, p.fig, false); }, 7);
    },
    lights: (u, t) => (t < AYAH ? [{ k: "spot", x: 600, y: 1100, r: 700, i: 0.5, col: NOON }, { k: "spot", x: 300, y: 600, r: 800, i: 0.35, col: NOON }]
      : [{ k: "spot", x: 700, y: 600, r: 1000, i: 0.5, col: NOON }, { k: "spot", x: 600, y: 1000, r: 700, i: 0.35, col: NOON }, { k: "spot", x: 540, y: 1600, r: 700, i: 0.2, col: CLOUD }]),
    amb: () => 0.3,
    cam: cuts([{ a: MA, z0: 1.05, z1: 1.12, cx0: 560, cy0: 1060, cx1: 600, cy1: 1080 }, { a: AYAH, z0: 1.1, z1: 1.15, cx0: 580, cy0: 880, cx1: 620, cy1: 860 }, { a: TAKADA, z0: 1.06, z1: 1.12, cx0: 560, cy0: 860, cx1: 580, cy1: 870 }], MB),
  };
}
void settle; void move;

export const SHOTS_A: Shot[] = [hookShot(), placeShot(), nenekShot(), missingShot()];
