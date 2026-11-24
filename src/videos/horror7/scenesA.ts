// Horror7 "Beli Telur Waktu Maghrib", shots A: hook, title, kitchen, grumble, engine, wait. QUALITY v2.
// Every time comes from timeline.json via types.ts (CUE / SHOT_RANGE / walkPhase / cricketsOn / mist). Two passes (dark navy / lit woodcut
// paper) multiplied by the light map; parallax L(depth); scenes laid out with a small pinhole projection (metres -> px) so floors, walls,
// roads and people share ONE horizon and vanishing point (farther = smaller + higher). Static detail is cached ONCE per pass in offscreen
// canvases; only living details are drawn per frame. People/props come from ./cast (rig v4), sizes from sizeFor / the projection.
import { C2, Pal } from "../horror1/paint";
import { Shot, Light, RGB, SHOT_RANGE, CUE, TL, W, H, MOON, WARM, TORCH, KITCHEN, TV, move, settle, walkPhase, breeze, cricketsOn, mist, flick, win } from "./types";
import { lit, fg, fogBand, hash, clamp, lerp } from "./kit";
import { mak, adik, kakak, orang, ustaz, kapcai, buluh, sizeFor, walkDistance, handAnchor, torchConeOf, SidePose, Joints } from "./cast";

const TAU = Math.PI * 2;
type P2 = [number, number];
type V3 = [number, number, number];
const pc = (p: Pal, l: string, d: string) => (lit(p) ? l : d);
const shade = (p: Pal, a = 0.42) => (lit(p) ? `rgba(26,16,10,${a})` : `rgba(0,0,0,${a * 0.9})`);
const ink = (p: Pal, a = 1) => (lit(p) ? `rgba(22,14,10,${a})` : `rgba(4,6,11,${a})`);
const carve = (p: Pal, a = 1) => (lit(p) ? `rgba(236,222,190,${0.6 * a})` : `rgba(84,104,142,${0.3 * a})`);
const LAMP = (p: Pal, a = 1) => pc(p, `rgba(255,222,150,${a})`, `rgba(200,150,80,${a})`);
const SKYL: RGB = [255, 236, 220], RED: RGB = [255, 60, 40];
const sst = (a: number, b: number, x: number) => { const q = clamp((x - a) / (b - a)); return q * q * (3 - 2 * q); };
const sw = (t: number, s: number) => 0.6 * Math.sin(t * 0.83 + s * 1.7) + 0.4 * Math.sin(t * 1.37 + s * 4.1);

// ------------------------------------------------------------------ pinhole projection (metres -> px): x right, Y up, Z depth
type Pj = { f: number; hy: number; hc: number; cx: number };
const PJ = (j: Pj, X: number, Y: number, Z: number): P2 => [j.cx + (j.f * X) / Z, j.hy - (j.f * (Y - j.hc)) / Z];
const SC = (j: Pj, Z: number) => j.f / Z;
const path = (c: C2, pts: P2[]) => { c.beginPath(); pts.forEach((q, i) => (i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]))); c.closePath(); };
const path3 = (c: C2, j: Pj, pts: V3[]) => path(c, pts.map(([X, Y, Z]) => PJ(j, X, Y, Z)));
/** fill a polygon, ink edge in the lit pass, optional woodcut hatch (lit) */
function face(c: C2, p: Pal, pts: P2[], l: string, d: string, edge = 1.6, hatch = 0, ang = 0.8, seed = 1) {
  path(c, pts); c.fillStyle = pc(p, l, d); c.fill();
  if (lit(p) && hatch > 0) {
    c.save(); path(c, pts); c.clip(); const xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]); const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    c.strokeStyle = `rgba(30,18,10,${0.22 * hatch})`; c.lineWidth = 1; c.beginPath(); const st = 7 / Math.max(0.3, hatch), dx = Math.cos(ang), dy = Math.sin(ang), L = (x1 - x0) + (y1 - y0);
    for (let o = -L; o < L; o += st) { const ox = (x0 + x1) / 2 + -dy * o, oy = (y0 + y1) / 2 + dx * o + (hash(o + seed) - 0.5) * 2; c.moveTo(ox - dx * L, oy - dy * L); c.lineTo(ox + dx * L, oy + dy * L); }
    c.stroke(); c.restore();
  }
  if (lit(p) && edge) { path(c, pts); c.strokeStyle = p.ink; c.lineWidth = edge; c.lineJoin = "round"; c.stroke(); }
}
const face3 = (c: C2, p: Pal, j: Pj, pts: V3[], l: string, d: string, edge = 1.6, hatch = 0, ang = 0.8) => face(c, p, pts.map(([X, Y, Z]) => PJ(j, X, Y, Z)), l, d, edge, hatch, ang);
const line = (c: C2, a: P2, b: P2) => { c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); };
const line3 = (c: C2, j: Pj, a: V3, b: V3) => line(c, PJ(j, ...a), PJ(j, ...b));

// ------------------------------------------------------------------ offscreen cache (per key + pass)
const CACHE = new Map<string, HTMLCanvasElement>();
function cached(c: C2, p: Pal, key: string, x: number, y: number, w: number, h: number, s: number, fn: (k: C2) => void) {
  const id = key + "|" + p.mode; let cv = CACHE.get(id);
  if (!cv) { cv = document.createElement("canvas"); cv.width = Math.ceil(w * s); cv.height = Math.ceil(h * s); const k = cv.getContext("2d")!; k.setTransform(s, 0, 0, s, -x * s, -y * s); k.lineCap = "round"; k.lineJoin = "round"; fn(k); CACHE.set(id, cv); }
  c.drawImage(cv, x, y, w, h);
}

// ------------------------------------------------------------------ small life + nature kit
function glowDot(c: C2, x: number, y: number, r: number, a: number, rgb = "214,255,160") {
  const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${rgb},${clamp(a)})`); g.addColorStop(0.22, `rgba(${rgb},${clamp(a * 0.45)})`); g.addColorStop(1, `rgba(${rgb},0)`);
  c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r);
}
function fireflies(c: C2, t: number, n: number, x0: number, x1: number, y0: number, y1: number, seed: number, amt = 1) {
  for (let i = 0; i < n; i++) {
    const fx = x0 + hash(i * 3.1 + seed) * (x1 - x0) + 40 * Math.sin(t * 0.3 + i * 1.7), fy = y0 + hash(i * 5.3 + seed) * (y1 - y0) + 22 * Math.sin(t * 0.45 + i);
    const fa = amt * (0.2 + 0.8 * Math.pow(Math.max(0, Math.sin(t * 1.1 + i * 2.2 + seed)), 2)); glowDot(c, fx, fy, 14, fa * 0.75); c.fillStyle = `rgba(235,255,190,${fa})`; c.beginPath(); c.arc(fx, fy, 1.7, 0, TAU); c.fill();
  }
}
function moth(c: C2, p: Pal, x: number, y: number, s: number, flap: number, rot = 0) {
  c.save(); c.translate(x, y); c.rotate(rot); c.fillStyle = pc(p, "#3a2c1e", "#0a0e18"); const wv = s * (0.3 + 0.7 * flap);
  c.beginPath(); c.ellipse(-wv * 0.55, 0, wv * 0.6, s * 0.42, 0.5, 0, TAU); c.ellipse(wv * 0.55, 0, wv * 0.6, s * 0.42, -0.5, 0, TAU); c.fill(); c.restore();
}
/** flying bat / bird: s = half wingspan; bat = jagged keluang wings */
function flyer(c: C2, x: number, y: number, s: number, flap: number, fill: string, bat = true) {
  c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, s * 0.22, s * 0.12, 0, 0, TAU); c.fill(); const up = (flap - 0.5) * s * 0.9;
  for (const sd of [-1, 1]) { c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + sd * s * 0.5, y - up - s * 0.1, x + sd * s, y - up * 0.6);
    if (bat) { c.lineTo(x + sd * s * 0.82, y - up * 0.3 + s * 0.1); c.lineTo(x + sd * s * 0.62, y - up * 0.4 + s * 0.04); c.lineTo(x + sd * s * 0.45, y - up * 0.2 + s * 0.12); }
    c.quadraticCurveTo(x + sd * s * 0.3, y + s * 0.05, x, y + s * 0.05); c.fill(); }
  if (bat) { c.beginPath(); c.arc(x + s * 0.2, y - s * 0.04, s * 0.09, 0, TAU); c.fill(); }
}
function frog(c: C2, p: Pal, x: number, y: number, s: number, throat: number, dir = 1) {
  c.save(); c.translate(x, y); c.scale(dir, 1); c.fillStyle = pc(p, "#4c5434", "#070c18");
  c.beginPath(); c.ellipse(0, -s * 0.35, s * 0.55, s * 0.32, -0.25, 0, TAU); c.fill(); c.beginPath(); c.ellipse(s * 0.42, -s * 0.55, s * 0.22, s * 0.18, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(-s * 0.25, -s * 0.1, s * 0.3, s * 0.12, 0.3, 0, TAU); c.fill();
  c.fillStyle = pc(p, "#d8cfa8", "#2a3a58"); c.beginPath(); c.ellipse(s * 0.5, -s * 0.38, s * 0.12 * (0.5 + throat), s * 0.1 * (0.5 + throat), 0, 0, TAU); c.fill();
  c.fillStyle = pc(p, "#f4ecd8", "#6a7ca0"); c.beginPath(); c.arc(s * 0.48, -s * 0.68, s * 0.05, 0, TAU); c.fill(); c.restore();
}
/** cicak (house gecko), rot = heading */
function cicak(c: C2, p: Pal, x: number, y: number, s: number, rot: number, t: number) {
  c.save(); c.translate(x, y); c.rotate(rot); c.fillStyle = pc(p, "#8a7a5e", "#0c1222"); c.strokeStyle = c.fillStyle as string; c.lineCap = "round";
  c.beginPath(); c.ellipse(0, 0, s * 0.5, s * 0.11, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(s * 0.55, 0, s * 0.14, s * 0.1, 0, 0, TAU); c.fill();
  c.lineWidth = s * 0.07; c.beginPath(); c.moveTo(-s * 0.45, 0); c.quadraticCurveTo(-s * 0.8, s * 0.1 * Math.sin(t * 0.8), -s * 1.1, s * 0.18); c.stroke();
  c.lineWidth = s * 0.05; const st = 0.08 * Math.sin(t * 1.3); for (const [a, b] of [[0.25, 1], [0.25, -1], [-0.3, 1], [-0.3, -1]]) { c.beginPath(); c.moveTo(a * s, 0); c.lineTo(a * s + (0.12 + st * b) * s, b * 0.25 * s); c.stroke(); }
  c.fillStyle = pc(p, "#1a120c", "#020408"); c.beginPath(); c.arc(s * 0.6, -s * 0.05, s * 0.025, 0, TAU); c.arc(s * 0.6, s * 0.05, s * 0.025, 0, TAU); c.fill();
  c.restore();
}
function tussock(c: C2, x: number, y: number, h: number, n: number, sway: number, seed: number, fill: string, w = 2.4) {
  c.fillStyle = fill; c.beginPath();
  for (let k = 0; k < n; k++) { const h1 = hash(seed + k * 1.31), h2 = hash(seed * 1.7 + k * 2.9), a = (h1 - 0.5) * 1.35, L = h * (0.5 + 0.5 * h2), bx = x + (h2 - 0.5) * h * 0.22;
    const tx = bx + Math.sin(a) * L + sway * L * (0.6 + 0.8 * h1), ty = y - Math.cos(a) * L * 0.95, mx = bx + Math.sin(a) * L * 0.45 + sway * L * 0.2, my = y - L * 0.5;
    c.moveTo(bx - w * 0.6, y); c.quadraticCurveTo(mx - w * 0.3, my, tx, ty); c.quadraticCurveTo(mx + w * 0.5, my, bx + w * 0.6, y); }
  c.fill();
}
function coconut(c: C2, p: Pal, x: number, y: number, h: number, lean: number, t: number, sway: number, seed: number, fill: string) {
  const tx = x + lean * h, ty = y - h;
  c.strokeStyle = fill; c.lineCap = "round"; c.lineWidth = h * 0.026; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + lean * h * 0.2, y - h * 0.55, tx, ty); c.stroke();
  if (lit(p) && h > 160) { c.strokeStyle = "rgba(230,214,186,0.35)"; c.lineWidth = 1; for (let i = 1; i < 18; i++) { const q = i / 18, bx = lerp(x, tx, q) + lean * h * 0.1 * 4 * q * (1 - q), by = lerp(y, ty, q); c.beginPath(); c.moveTo(bx - h * 0.011, by); c.lineTo(bx + h * 0.011, by - 2); c.stroke(); } }
  c.strokeStyle = fill; c.fillStyle = fill;
  for (let i = 0; i < 14; i++) {
    const a = -Math.PI / 2 + (i / 13 - 0.5) * 4.2 + 0.05 * sway * Math.sin(t * 0.9 + i + seed), L = h * (0.36 + 0.08 * hash(seed + i)), droop = 0.35 + 0.25 * Math.abs(Math.cos(a));
    const ex = tx + Math.cos(a) * L, ey = ty + Math.sin(a) * L * 0.6 + droop * L, mx = tx + Math.cos(a) * L * 0.5, my = ty + Math.sin(a) * L * 0.5 - L * 0.1;
    c.lineWidth = Math.max(1, h * 0.007); c.beginPath(); c.moveTo(tx, ty); c.quadraticCurveTo(mx, my, ex, ey); c.stroke(); c.lineWidth = Math.max(0.7, h * 0.003); c.beginPath();
    for (let j = 2; j < 12; j++) { const q = j / 12, bx = (1 - q) * (1 - q) * tx + 2 * (1 - q) * q * mx + q * q * ex, by = (1 - q) * (1 - q) * ty + 2 * (1 - q) * q * my + q * q * ey, ll = L * 0.16 * (1 - q * 0.5); c.moveTo(bx, by); c.lineTo(bx + ll * 0.3, by + ll); c.moveTo(bx, by); c.lineTo(bx - ll * 0.3, by + ll * 0.9); }
    c.stroke();
  }
  for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(tx + (i - 2) * h * 0.02, ty + h * 0.035 + (i % 2) * h * 0.014, h * 0.017, 0, TAU); c.fill(); }
}
function banana(c: C2, p: Pal, x: number, y: number, h: number, t: number, sway: number, seed: number, fill?: string) {
  const f = fill ?? pc(p, "#6e7a48", "#0a1424");
  c.fillStyle = fill ?? pc(p, "#8a8a5a", "#0b1424"); c.beginPath(); c.moveTo(x - h * 0.05, y); c.lineTo(x - h * 0.035, y - h * 0.55); c.lineTo(x + h * 0.035, y - h * 0.55); c.lineTo(x + h * 0.05, y); c.closePath(); c.fill();
  for (let i = 0; i < 7; i++) {
    const side = i % 2 ? 1 : -1, a = side * (0.35 + 0.18 * i) + 0.04 * sway * Math.sin(t * 1.1 + i + seed), L = h * (0.42 + 0.12 * hash(seed + i)), dry = i >= 5;
    c.save(); c.translate(x, y - h * (0.5 + 0.06 * (i % 3))); c.rotate(a); c.fillStyle = dry && !fill ? pc(p, "#9a8058", "#0c1424") : f;
    c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(L * 0.1, -L * 0.6, 0, -L * (dry ? 0.6 : 1)); c.quadraticCurveTo(-L * 0.28, -L * 0.6, 0, 0); c.fill();
    if (lit(p) && !fill) { c.strokeStyle = "rgba(30,34,16,0.7)"; c.lineWidth = 1; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(-L * 0.06, -L * 0.6, 0, -L * (dry ? 0.6 : 1)); c.stroke(); c.lineWidth = 0.7;
      for (let j = 1; j < 9; j++) { const q = j / 9; c.beginPath(); c.moveTo(-L * 0.03, -L * q); c.lineTo(-L * 0.2 * Math.sin(q * Math.PI), -L * q + L * 0.05); c.stroke(); } }
    c.restore();
  }
}
/** MAGHRIB sky: violet zenith -> rose -> orange -> amber horizon (lit pass); navy with a faint warm horizon (dark pass). Stars, cloud streaks
 *  lit from below, a thin young crescent low in the west with earthshine, Venus. k = 0 (early, bright) .. 1 (late, deeper). */
function skyMaghrib(c: C2, p: Pal, x0: number, y0: number, w: number, h: number, hy: number, mx: number, my: number, R: number, seed: number, k = 0) {
  const g = c.createLinearGradient(0, y0, 0, hy), L = lit(p);
  const st = L ? [[0, lerp(0x3c, 0x2a, k), lerp(0x2c, 0x22, k), lerp(0x5e, 0x4c, k)], [0.38, 0x6a, 0x40, 0x78], [0.62, lerp(0xb8, 0x9a, k), lerp(0x5a, 0x4a, k), lerp(0x6a, 0x66, k)], [0.84, lerp(0xe8, 0xd0, k), lerp(0x86, 0x6c, k), 0x52], [1, lerp(0xf6, 0xe6, k), lerp(0xc0, 0x9c, k), lerp(0x6e, 0x5c, k)]]
    : [[0, 14, 12, 34], [0.38, 34, 22, 52], [0.62, 70, 34, 50], [0.84, 110, 56, 40], [1, 130, 80, 50]].map(([o, r, gg, b]) => [o, r * (1 - 0.45 * k), gg * (1 - 0.45 * k), b * (1 - 0.3 * k)]);
  for (const [o, r, gg, b] of st) g.addColorStop(o, `rgb(${Math.round(r)},${Math.round(gg)},${Math.round(b)})`);
  c.fillStyle = g; c.fillRect(x0, y0, w, hy - y0 + 2); c.fillStyle = L ? "#e2a868" : "#6a4030"; c.fillRect(x0, hy, w, y0 + h - hy);
  // sun glow sitting just below the horizon, under the crescent
  const sg = c.createRadialGradient(mx, hy + 30, 10, mx, hy + 30, 520); sg.addColorStop(0, L ? "rgba(255,214,140,0.7)" : "rgba(90,50,40,0.5)"); sg.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = sg; c.fillRect(mx - 520, hy - 520, 1040, 560);
  // stars in the violet top only
  for (let i = 0; i < 90; i++) { const sx = x0 + hash(i * 3.1 + seed) * w, sy = y0 + Math.pow(hash(i * 7.3 + seed), 1.6) * (hy - y0) * 0.55, a = (0.15 + 0.5 * hash(i * 1.9)) * (1 - (sy - y0) / ((hy - y0) * 0.6));
    c.fillStyle = L ? `rgba(255,246,226,${clamp(a)})` : `rgba(210,220,255,${clamp(a * 0.8)})`; c.fillRect(sx, sy, hash(i * 5) > 0.92 ? 2.6 : 1.6, hash(i * 5) > 0.92 ? 2.6 : 1.6); }
  // cloud streaks: dark violet tops, glowing undersides
  for (let i = 0; i < 9; i++) { const cy = y0 + (hy - y0) * (0.42 + 0.5 * hash(i * 2.7 + seed)), cx = x0 + hash(i * 4.4 + seed) * w, cw = 160 + 320 * hash(i * 6.1), ch = 7 + 12 * hash(i * 8.3);
    c.fillStyle = L ? `rgba(${lerp(90, 150, (cy - y0) / (hy - y0))},${lerp(50, 70, (cy - y0) / (hy - y0))},${lerp(96, 90, (cy - y0) / (hy - y0))},0.75)` : "rgba(8,10,24,0.7)";
    c.beginPath(); c.ellipse(cx, cy, cw, ch, -0.02, 0, TAU); c.fill(); c.beginPath(); c.ellipse(cx - cw * 0.3, cy - ch * 0.6, cw * 0.45, ch * 0.8, 0, 0, TAU); c.fill();
    c.fillStyle = L ? "rgba(255,190,120,0.75)" : "rgba(120,70,60,0.45)"; c.beginPath(); c.ellipse(cx + cw * 0.05, cy + ch * 0.6, cw * 0.85, Math.max(1.5, ch * 0.22), -0.02, 0, TAU); c.fill(); }
  // young crescent (thin, lit side toward the set sun = down) + earthshine
  c.save(); c.translate(mx, my); c.rotate(-0.25);
  c.fillStyle = L ? "rgba(255,238,200,0.22)" : "rgba(150,170,220,0.16)"; c.beginPath(); c.arc(0, 0, R, 0, TAU); c.fill();
  const hg = c.createRadialGradient(0, R * 0.5, R * 0.3, 0, R * 0.5, R * 4); hg.addColorStop(0, L ? "rgba(255,246,220,0.5)" : "rgba(190,210,255,0.3)"); hg.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = hg; c.fillRect(-R * 4, -R * 4, R * 8, R * 8);
  c.fillStyle = L ? "#fff6dc" : "#c8d6f4"; c.beginPath(); c.arc(0, 0, R, 0.15, Math.PI - 0.15); c.arc(0, -R * 0.32, R * 0.9, Math.PI - 0.1, 0.1, true); c.closePath(); c.fill(); c.restore();
  glowDot(c, mx + R * 3.4, my - R * 2.6, 16, L ? 0.9 : 0.6, L ? "255,250,230" : "200,215,255"); c.fillStyle = L ? "#fffaf0" : "#d8e2ff"; c.beginPath(); c.arc(mx + R * 3.4, my - R * 2.6, 2.4, 0, TAU); c.fill(); // Venus
}
/** kampung stilt house, side elevation. x = left wall, y = ground, s = px per metre, w = width m. o.lit = lit louvre windows. returns anchors */
function rumah(k: C2, p: Pal, x: number, y: number, s: number, w: number, o: { lit?: number[]; seed?: number; stairs?: boolean; kitchen?: boolean; sil?: string } = {}) {
  const L = lit(p) && !o.sil, sd = o.seed ?? 1, fy = y - 1.25 * s, wall = 2.5 * s, top = fy - wall, W0 = w * s;
  const col = (l: string, d: string) => o.sil ?? pc(p, l, d);
  // stilts on concrete footings + under-floor shade, things stored under the house
  k.fillStyle = o.sil ?? shade(p, 0.55); k.fillRect(x, fy, W0, 1.25 * s);
  for (let i = 0; i <= Math.round(w / 1.6); i++) { const px = x + (i * W0) / Math.round(w / 1.6); k.fillStyle = col("#a49a84", "#111a2c"); k.fillRect(px - 0.08 * s, fy, 0.16 * s, 1.25 * s); k.fillStyle = col("#c8bea8", "#151e34"); k.fillRect(px - 0.14 * s, y - 0.2 * s, 0.28 * s, 0.2 * s);
    if (L) { k.strokeStyle = p.ink; k.lineWidth = 1.2; k.strokeRect(px - 0.08 * s, fy, 0.16 * s, 1.25 * s); k.strokeRect(px - 0.14 * s, y - 0.2 * s, 0.28 * s, 0.2 * s); } }
  if (!o.sil) for (let i = 0; i < 6; i++) { const lx = x + W0 * 0.55 + (i % 3) * 0.05 * s, ly = y - 0.1 * s - Math.floor(i / 3) * 0.1 * s; k.fillStyle = pc(p, "#8a6a48", "#0b1222"); k.fillRect(lx, ly, 0.9 * s, 0.09 * s); } // firewood
  // plank wall with horizontal boards, floor beam
  k.fillStyle = col("#6e5a40", "#0a1020"); k.fillRect(x - 0.15 * s, fy - 0.16 * s, W0 + 0.3 * s, 0.18 * s);
  k.fillStyle = col("#8a6a48", "#0e1628"); k.fillRect(x, top, W0, wall - 0.16 * s);
  if (L) { k.strokeStyle = "rgba(40,26,14,0.45)"; k.lineWidth = 1; for (let yy = top + 0.16 * s; yy < fy - 0.16 * s; yy += 0.16 * s) { k.beginPath(); k.moveTo(x, yy); k.lineTo(x + W0, yy + 1); k.stroke(); }
    for (let i = 0; i < 30; i++) { const xx = x + hash(i * 3.3 + sd) * W0, yy = top + hash(i * 5.1 + sd) * (wall - 0.3 * s); k.strokeStyle = "rgba(60,40,20,0.3)"; k.beginPath(); k.moveTo(xx, yy); k.lineTo(xx + 2, yy + 0.25 * s * hash(i)); k.stroke(); }
    k.strokeStyle = p.ink; k.lineWidth = 2; k.strokeRect(x, top, W0, wall - 0.16 * s); }
  // louvre windows (nako) — lit = warm glow
  const wins: P2[] = []; const nW = Math.max(1, Math.floor(w / 2.4));
  for (let i = 0; i < nW; i++) { const wx = x + (i + 0.5) * (W0 / nW) - 0.45 * s, wy = top + 0.45 * s, ww = 0.9 * s, wh = 1.1 * s, on = o.lit?.includes(i) ?? false; wins.push([wx + ww / 2, wy + wh / 2]);
    k.fillStyle = o.sil ? (on ? LAMP(p, 0.9) : o.sil) : on ? LAMP(p, 0.92) : pc(p, "#57503e", "#0a1222"); k.fillRect(wx, wy, ww, wh);
    if (s > 30) { k.strokeStyle = on ? pc(p, "rgba(120,80,40,0.7)", "rgba(80,50,20,0.7)") : pc(p, "rgba(30,24,16,0.6)", "rgba(2,4,8,0.6)"); k.lineWidth = Math.max(1, s * 0.02); for (let j = 1; j < 8; j++) { k.beginPath(); k.moveTo(wx + 2, wy + (j * wh) / 8); k.lineTo(wx + ww - 2, wy + (j * wh) / 8 - 2); k.stroke(); }
      if (on) { k.fillStyle = pc(p, "rgba(190,120,90,0.55)", "rgba(110,60,40,0.5)"); k.fillRect(wx, wy, ww * 0.28, wh); } } // curtain half drawn
    k.fillStyle = col("#7a5e3e", "#080e1c"); k.fillRect(wx - 0.08 * s, wy - 0.08 * s, ww + 0.16 * s, 0.08 * s); k.fillRect(wx - 0.1 * s, wy + wh, ww + 0.2 * s, 0.07 * s);
    if (L) { k.strokeStyle = p.ink; k.lineWidth = 1.6; k.strokeRect(wx, wy, ww, wh); } }
  // zinc roof (gable seen side-on as a sloped plane): corrugation, rust streaks, ridge cap, fascia
  const ov = 0.6 * s, rh = 1.9 * s;
  k.fillStyle = col("#6e6a62", "#0b1020"); k.beginPath(); k.moveTo(x - ov, top + 0.1 * s); k.lineTo(x + W0 * 0.12, top - rh); k.lineTo(x + W0 * 0.88, top - rh); k.lineTo(x + W0 + ov, top + 0.1 * s); k.closePath(); k.fill();
  if (L) { k.save(); k.clip(); k.strokeStyle = "rgba(40,36,30,0.35)"; k.lineWidth = 1; for (let xx = x - ov; xx < x + W0 + ov; xx += Math.max(3, 0.09 * s)) { k.beginPath(); k.moveTo(xx, top + 0.2 * s); k.lineTo(xx, top - rh); k.stroke(); }
      for (let i = 0; i < 26; i++) { const rx = x - ov + hash(i * 2.1 + sd) * (W0 + 2 * ov), ry = top - rh + hash(i * 3.7 + sd) * rh * 0.7, rl = rh * (0.2 + 0.6 * hash(i * 5.3)); const rg = k.createLinearGradient(0, ry, 0, ry + rl); rg.addColorStop(0, "rgba(140,66,30,0.7)"); rg.addColorStop(1, "rgba(140,66,30,0)"); k.fillStyle = rg; k.fillRect(rx, ry, 0.08 * s + 3 * hash(i), rl); }
      k.restore(); k.strokeStyle = p.ink; k.lineWidth = 2.2; k.stroke(); }
  k.fillStyle = col("#5a5448", "#060a14"); k.fillRect(x + W0 * 0.12, top - rh - 0.07 * s, W0 * 0.76, 0.1 * s); k.fillRect(x - ov, top + 0.06 * s, W0 + 2 * ov, 0.08 * s);
  // stairs (tangga) to the front door + handrail
  let door: P2 = [x + W0 * 0.72, fy - 1.0 * s];
  if (o.stairs !== false) { const dx = x + W0 * 0.66, dw = 0.85 * s; door = [dx + dw / 2, fy - 1.0 * s];
    k.fillStyle = o.sil ? o.sil : pc(p, "#6a5034", "#080c18"); k.fillRect(dx, fy - 2.0 * s, dw, 1.84 * s); if (L) { k.strokeStyle = p.ink; k.lineWidth = 1.8; k.strokeRect(dx, fy - 2.0 * s, dw, 1.84 * s); k.strokeRect(dx + 0.1 * s, fy - 1.85 * s, dw - 0.2 * s, 0.7 * s); k.strokeRect(dx + 0.1 * s, fy - 1.0 * s, dw - 0.2 * s, 0.7 * s); }
    const n = 6, sx0 = dx + dw + 1.1 * s; for (let i = 0; i < n; i++) { const q = (i + 0.5) / n, tx = lerp(dx + dw * 0.5, sx0, q), ty = lerp(fy, y, q); k.fillStyle = col("#9a7a52", "#0e1424"); k.fillRect(tx - 0.2 * s, ty - 0.05 * s, 0.5 * s, 0.07 * s); if (L) { k.strokeStyle = p.ink; k.lineWidth = 1.1; k.strokeRect(tx - 0.2 * s, ty - 0.05 * s, 0.5 * s, 0.07 * s); } }
    k.strokeStyle = col("#5e4630", "#080c18"); k.lineWidth = Math.max(1.5, 0.05 * s); k.beginPath(); k.moveTo(dx + dw, fy - 0.9 * s); k.lineTo(sx0 + 0.2 * s, y - 0.9 * s); k.lineTo(sx0 + 0.2 * s, y); k.moveTo(lerp(dx + dw, sx0, 0.5), lerp(fy - 0.9 * s, y - 0.9 * s, 0.5)); k.lineTo(lerp(dx + dw, sx0, 0.5), lerp(fy, y, 0.5)); k.stroke();
    if (!o.sil) { k.fillStyle = pc(p, "#3a3028", "#05080f"); for (const q of [0, 0.16]) { k.beginPath(); k.ellipse(sx0 + 0.5 * s + q * s, y - 0.02 * s, 0.12 * s, 0.03 * s, 0, 0, TAU); k.fill(); } } }
  // kitchen annex (dapur) at the left with a lower roof + a chimney pipe
  let kwin: P2 = [x - 1.0 * s, fy - 1.3 * s];
  if (o.kitchen) { const ax = x - 2.6 * s, aw = 2.6 * s, at = fy - 2.2 * s; k.fillStyle = col("#b8a27c", "#0d1526"); k.fillRect(ax, at, aw, 2.2 * s); k.fillStyle = o.sil ?? shade(p, 0.5); k.fillRect(ax, fy, aw, 1.25 * s);
    k.fillStyle = col("#a49a84", "#111a2c"); for (const px of [ax + 0.1 * s, ax + aw * 0.5]) k.fillRect(px - 0.07 * s, fy, 0.14 * s, 1.25 * s);
    k.fillStyle = col("#7e786c", "#0a0f1e"); k.beginPath(); k.moveTo(ax - 0.5 * s, at + 0.1 * s); k.lineTo(ax + aw + 0.1 * s, at - 0.9 * s); k.lineTo(ax + aw + 0.1 * s, at - 0.6 * s); k.lineTo(ax - 0.5 * s, at + 0.35 * s); k.closePath(); k.fill();
    const kx = ax + 0.6 * s, ky = at + 0.5 * s; kwin = [kx + 0.5 * s, ky + 0.45 * s]; k.fillStyle = o.sil ? LAMP(p, 0.95) : LAMP(p, 0.95); k.fillRect(kx, ky, 1.0 * s, 0.9 * s);
    if (s > 30) { k.strokeStyle = pc(p, "rgba(120,80,40,0.7)", "rgba(80,50,20,0.7)"); k.lineWidth = Math.max(1, s * 0.02); for (let j = 1; j < 7; j++) { k.beginPath(); k.moveTo(kx, ky + (j * 0.9 * s) / 7); k.lineTo(kx + s, ky + (j * 0.9 * s) / 7 - 2); k.stroke(); } }
    k.fillStyle = col("#3a3430", "#05080f"); k.fillRect(ax + aw * 0.7, at - 1.4 * s, 0.1 * s, 1.0 * s); if (L) { k.strokeStyle = p.ink; k.lineWidth = 1.6; k.strokeRect(kx, ky, 1.0 * s, 0.9 * s); k.strokeRect(ax, at, aw, 2.2 * s); } }
  return { wins, door, kwin, fy, top, roofTop: top - rh };
}
function surau(k: C2, p: Pal, x: number, y: number, s: number, fill?: string) {
  const f = fill ?? pc(p, "#4a4438", "#060a14");
  k.fillStyle = f; k.fillRect(x - 2.4 * s, y - 2.6 * s, 4.8 * s, 2.6 * s); k.beginPath(); k.moveTo(x - 2.9 * s, y - 2.5 * s); k.lineTo(x, y - 4.0 * s); k.lineTo(x + 2.9 * s, y - 2.5 * s); k.closePath(); k.fill();
  k.beginPath(); k.ellipse(x, y - 4.0 * s, 0.9 * s, 1.1 * s, 0, Math.PI, TAU); k.fill(); k.fillRect(x - 0.04 * s, y - 5.7 * s, 0.08 * s, 0.7 * s);
  k.fillStyle = pc(p, "#e8d8a8", "#4a5880"); k.beginPath(); k.arc(x, y - 5.75 * s, 0.18 * s, -0.6, Math.PI + 0.6, true); k.arc(x + 0.08 * s, y - 5.8 * s, 0.15 * s, Math.PI + 0.6, -0.6); k.fill(); // crescent finial
  k.fillStyle = f; k.fillRect(x + 3.0 * s, y - 6.4 * s, 0.6 * s, 6.4 * s); k.fillRect(x + 2.85 * s, y - 5.2 * s, 0.9 * s, 0.18 * s); k.beginPath(); k.ellipse(x + 3.3 * s, y - 6.45 * s, 0.42 * s, 0.6 * s, 0, Math.PI, TAU); k.fill();
  k.fillRect(x + 3.28 * s, y - 7.4 * s, 0.05 * s, 0.6 * s); k.fillRect(x + 3.32 * s, y - 5.9 * s, 0.35 * s, 0.14 * s); // spire + loudspeaker horn
  k.fillStyle = LAMP(p, 0.8); for (let i = 0; i < 4; i++) { const wx = x - 1.9 * s + i * 1.05 * s; k.beginPath(); k.moveTo(wx, y - 0.5 * s); k.lineTo(wx, y - 1.6 * s); k.arc(wx + 0.3 * s, y - 1.6 * s, 0.3 * s, Math.PI, TAU); k.lineTo(wx + 0.6 * s, y - 0.5 * s); k.closePath(); k.fill(); }
  k.fillStyle = LAMP(p, 0.7); k.fillRect(x + 3.18 * s, y - 4.8 * s, 0.24 * s, 0.5 * s);
}
/** power pole + crossarm + insulators */
function pole(k: C2, p: Pal, x: number, y: number, h: number, fill: string) {
  k.fillStyle = fill; k.fillRect(x - h * 0.012, y - h, h * 0.024, h); k.fillRect(x - h * 0.09, y - h * 0.94, h * 0.18, h * 0.014);
  for (const o of [-0.08, -0.03, 0.03, 0.08]) { k.fillRect(x + o * h - 1.5, y - h * 0.96, 3, h * 0.022); }
  k.fillRect(x + h * 0.012, y - h * 0.7, h * 0.05, h * 0.03); // transformer box / street lamp arm stub
}
function wire(k: C2, a: P2, b: P2, sag: number) { k.beginPath(); k.moveTo(a[0], a[1]); k.quadraticCurveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + sag, b[0], b[1]); k.stroke(); }
/** chicken (ayam kampung) side view, peck 0..1 */
function hen(c: C2, p: Pal, x: number, y: number, s: number, dir: number, peck: number, col: string) {
  c.save(); c.translate(x, y); c.scale(dir, 1); c.fillStyle = col;
  c.beginPath(); c.ellipse(0, -s * 0.5, s * 0.42, s * 0.3, -0.15, 0, TAU); c.fill();
  c.beginPath(); c.moveTo(-s * 0.3, -s * 0.6); c.quadraticCurveTo(-s * 0.62, -s * 1.0, -s * 0.5, -s * 0.45); c.fill(); // tail
  const hx = s * 0.38 + peck * s * 0.12, hy = -s * 0.85 + peck * s * 0.5; c.beginPath(); c.moveTo(s * 0.2, -s * 0.6); c.lineTo(hx, hy); c.lineWidth = s * 0.16; c.strokeStyle = col; c.stroke(); c.beginPath(); c.arc(hx, hy, s * 0.13, 0, TAU); c.fill();
  c.fillStyle = pc(p, "#a02a1a", "#0c1428"); c.beginPath(); c.ellipse(hx, hy - s * 0.12, s * 0.08, s * 0.05, 0, 0, TAU); c.fill(); c.fillStyle = pc(p, "#c8a050", "#101828"); c.beginPath(); c.moveTo(hx + s * 0.12, hy - s * 0.02); c.lineTo(hx + s * 0.24, hy + s * 0.02); c.lineTo(hx + s * 0.11, hy + s * 0.05); c.fill();
  c.strokeStyle = pc(p, "#c8a050", "#0a1020"); c.lineWidth = s * 0.05; c.beginPath(); c.moveTo(-s * 0.05, -s * 0.25); c.lineTo(-s * 0.08, 0); c.moveTo(s * 0.1, -s * 0.25); c.lineTo(s * 0.12, 0); c.stroke(); c.restore();
}
function cat(c: C2, p: Pal, x: number, y: number, s: number, turn: number, flick: number, t: number, col?: string) {
  c.fillStyle = col ?? pc(p, "#4a3c30", "#04070e");
  c.beginPath(); c.moveTo(x - s * 0.28, y); c.quadraticCurveTo(x - s * 0.35, y - s * 0.55, x - s * 0.05, y - s * 0.75); c.quadraticCurveTo(x + s * 0.15, y - s * 0.7, x + s * 0.18, y - s * 0.45); c.quadraticCurveTo(x + s * 0.2, y - s * 0.1, x + s * 0.12, y); c.closePath(); c.fill();
  const hx = x + s * 0.02 + turn * s * 0.08, hy = y - s * 0.82, br = 0.01 * s * Math.sin(t * 1.7);
  c.beginPath(); c.ellipse(hx, hy + br, s * 0.17, s * 0.15, turn * 0.25, 0, TAU); c.fill();
  for (const e of [-1, 1]) { const ex = hx + e * s * 0.1 + turn * s * 0.04; c.beginPath(); c.moveTo(ex - s * 0.06, hy - s * 0.08); c.lineTo(ex + e * s * 0.02, hy - s * 0.25); c.lineTo(ex + s * 0.06, hy - s * 0.07); c.fill(); }
  c.strokeStyle = c.fillStyle as string; c.lineWidth = s * 0.07; c.lineCap = "round"; c.beginPath(); c.moveTo(x - s * 0.25, y - s * 0.05); c.quadraticCurveTo(x - s * 0.55, y - s * 0.02, x - s * 0.55 + flick * s * 0.1, y - s * 0.25 - flick * s * 0.15); c.stroke();
  const blink = Math.pow(Math.max(0, Math.sin(t * 0.7 + 2)), 40); if (blink < 0.5) { c.fillStyle = pc(p, "rgba(230,220,120,0.95)", "rgba(200,220,140,0.7)"); for (const e of [-1, 1]) { c.beginPath(); c.ellipse(hx + e * s * 0.06 + turn * s * 0.08, hy, s * 0.03, s * 0.022, 0, 0, TAU); c.fill(); } }
}
/** clothesline with sarong/shirts swaying (layer coords) */
function clothes(c: C2, p: Pal, a: number, b: number, top: number, y0: number, t: number, br: number, sc = 1) {
  c.strokeStyle = pc(p, "#6a5a44", "#0a1020"); c.lineWidth = 4 * sc; c.beginPath(); c.moveTo(a, y0); c.lineTo(a, top - 6 * sc); c.moveTo(b, y0); c.lineTo(b, top - 6 * sc); c.stroke();
  c.strokeStyle = pc(p, "#3a342a", "#060a14"); c.lineWidth = 1.2; c.beginPath(); c.moveTo(a, top); c.quadraticCurveTo((a + b) / 2, top + 14 * sc, b, top); c.stroke();
  const n = 5, cols = ["#b88a62", "#e0d8c4", "#8a5a5a", "#d8d0b0", "#8a98a8"], hs = [70, 46, 80, 40, 58];
  for (let i = 0; i < n; i++) { const x0 = a + 12 * sc + i * ((b - a - 24 * sc) / n), w = (b - a - 24 * sc) / n - 6 * sc, h = hs[i] * sc, s2 = sc * (3 + 2 * i) * Math.sin(t * 0.9 + i * 1.3) * br, yy = top + 3 + 12 * sc * Math.sin(((x0 + w / 2 - a) / (b - a)) * Math.PI);
    c.fillStyle = pc(p, cols[i], "#141c34"); c.beginPath(); c.moveTo(x0, yy); c.lineTo(x0 + w, yy); c.lineTo(x0 + w + s2, yy + h); c.lineTo(x0 + s2 * 0.8, yy + h + 2 * Math.sin(t + i)); c.closePath(); c.fill();
    if (lit(p)) { c.strokeStyle = p.ink; c.lineWidth = 1; c.stroke(); for (let j = 1; j < 3; j++) { c.beginPath(); c.moveTo(x0 + (j * w) / 3, yy + 2); c.lineTo(x0 + (j * w) / 3 + s2 * 0.8, yy + h - 2); c.stroke(); } } }
}
/** bougainvillea bush: dark mass with magenta bract clusters (lit) */
function bougain(k: C2, p: Pal, x: number, y: number, r: number, seed: number) {
  k.fillStyle = pc(p, "#3e4a2a", "#060c18"); for (let i = 0; i < 22; i++) { const a = hash(i * 2.3 + seed) * Math.PI, d = r * Math.sqrt(hash(i * 4.1 + seed)); k.beginPath(); k.arc(x + Math.cos(a) * d * 1.3, y - Math.sin(a) * d * 0.9, r * (0.18 + 0.15 * hash(i)), 0, TAU); k.fill(); }
  for (let i = 0; i < 70; i++) { const a = hash(i * 1.7 + seed) * Math.PI, d = r * Math.sqrt(hash(i * 3.9 + seed)); k.fillStyle = pc(p, hash(i) > 0.3 ? "#c0407a" : "#e070a0", "#1a1430"); k.beginPath(); k.arc(x + Math.cos(a) * d * 1.3, y - Math.sin(a) * d * 0.9 - r * 0.1, r * 0.05 + 1, 0, TAU); k.fill(); }
}
/** a figure with an eased left/right turn: q 0..1 flips dir from d0 to -d0 through a squash (head turn reads, no pop) */
function turned(c: C2, x: number, d0: 1 | -1, q: number, draw: (dir: 1 | -1) => void) {
  const a = Math.cos(Math.PI * clamp(q)), sx = Math.max(0.18, Math.abs(a)), dir = (a >= 0 ? d0 : -d0) as 1 | -1;
  if (sx > 0.999) { draw(dir); return; }
  c.save(); c.translate(x, 0); c.scale(sx, 1); c.translate(-x, 0); draw(dir); c.restore();
}
const groundShadow = (c: C2, p: Pal, x: number, y: number, rx: number, ry: number, a = 0.4) => { c.fillStyle = shade(p, a); c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fill(); };

// ================================================================== 1 HOOK (maghrib road: he rides off toward the bamboo by the river)
const [HA, HB] = SHOT_RANGE("hook"), HILANG = CUE("hookHilang");
const HJ: Pj = { f: 1150, hy: 730, hc: 1.4, cx: 540 };
const TEEN = sizeFor("teen", "wide"), ADULT = sizeFor("adult", "wide");
const BAMBOO: V3 = [4.6, 0, 27];
/** rider path in world metres: lateral along the house road (Z=5) then bending away into the bamboo path */
function riderAt(t: number) {
  const tt = t - HA, s = 1.8 * tt + 2.8 * tt * tt; // distance travelled (m), gentle acceleration
  const lat0 = -1.3, lat1 = 1.6, Ll = lat1 - lat0;
  if (s <= Ll) return { X: lat0 + s, Z: 5, s, away: 0 };
  const q = clamp((s - Ll) / 16), e = q; // cubic bezier from (lat1,5) to the bamboo mouth
  const P0: P2 = [lat1, 5], P1: P2 = [lat1 + 1.6, 5.2], P2_: P2 = [BAMBOO[0] - 0.6, 14], P3: P2 = [BAMBOO[0] - 0.4, BAMBOO[2] - 1.5];
  const b = (a: number, b1: number, c1: number, d1: number) => (1 - e) ** 3 * a + 3 * (1 - e) ** 2 * e * b1 + 3 * (1 - e) * e * e * c1 + e ** 3 * d1;
  return { X: b(P0[0], P1[0], P2_[0], P3[0]), Z: b(P0[1], P1[1], P2_[1], P3[1]), s, away: sst(0.02, 0.16, q) };
}
const ROAD_Z0 = 4.0, ROAD_Z1 = 6.1;
function hookSky(k: C2, p: Pal) { skyMaghrib(k, p, -300, -300, 1680, 1180, 736, 930, 470, 22, 3, 0); }
function hookFar(k: C2, p: Pal) {
  const sil = pc(p, "#2e2230", "#04060d"), sil2 = pc(p, "#40303a", "#060912");
  // far bank tree line (Z ~ 90 m) with a palm-estate edge + kampung roofs
  k.fillStyle = sil2; k.beginPath(); k.moveTo(-300, 830); for (let x = -300; x <= 1400; x += 14) k.lineTo(x, 812 - 30 * hash(Math.floor(x / 14) * 1.7) - 16 * Math.sin(x * 0.01)); k.lineTo(1400, 830); k.closePath(); k.fill();
  for (let i = 0; i < 40; i++) { const x = -280 + hash(i * 2.3) * 1660, r = 10 + 16 * hash(i * 4.1); k.beginPath(); k.arc(x, 806 - r * 0.6, r, 0, TAU); k.fill(); }
  for (let i = 0; i < 9; i++) coconut(k, p, -250 + hash(i * 3.7 + 1) * 1600, 812, 70 + 50 * hash(i * 5.1), (hash(i * 7.7) - 0.5) * 0.3, 0, 0, 30 + i, sil2);
  for (let i = 0; i < 5; i++) rumah(k, p, -200 + i * 330 + 80 * hash(i * 9.1), 818, 9 + 3 * hash(i), 7, { sil: sil2, lit: hash(i * 3.3) > 0.4 ? [0] : [], stairs: false, seed: 40 + i });
  surau(k, p, 120, 815, 11, sil2);
  // middle distance (Z ~ 30-45): river bank scrub + the near bank coconut grove
  k.fillStyle = sil; k.beginPath(); k.moveTo(-300, 860); for (let x = -300; x <= 1400; x += 10) k.lineTo(x, 846 - 10 * hash(Math.floor(x / 10) * 3.1 + 5)); k.lineTo(1400, 860); k.closePath(); k.fill();
  for (let i = 0; i < 7; i++) coconut(k, p, -220 + i * 230 + 60 * hash(i * 6.1), 850, 170 + 80 * hash(i * 2.9), (hash(i * 1.3) - 0.5) * 0.35, 0, 0, 60 + i, sil);
  // power line poles along the road receding toward the bridge
  for (let i = 0; i < 5; i++) { const Z = 7 + i * 6, [x, y] = PJ(HJ, -3.4, 0, Z); pole(k, p, x, y, SC(HJ, Z) * 8.5, sil); }
}
function hookRiver(k: C2, p: Pal) {
  // river (Z 28..40): pale sky reflection band with dark ripples, the far bank mud line
  const y0 = PJ(HJ, 0, 0, 44)[1], y1 = PJ(HJ, 0, 0, 27.5)[1];
  const g = k.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, pc(p, "#d89a62", "#20182a")); g.addColorStop(1, pc(p, "#8a5a60", "#0c1020")); k.fillStyle = g; k.fillRect(-300, y0, 1700, y1 - y0);
  k.fillStyle = pc(p, "#4a3434", "#05080f"); k.fillRect(-300, y0 - 3, 1700, 4);
  for (let i = 0; i < 40; i++) { const yy = lerp(y0, y1, hash(i * 2.2)), x = -300 + hash(i * 5.7) * 1700; k.fillStyle = pc(p, "rgba(60,36,44,0.5)", "rgba(2,4,10,0.6)"); k.fillRect(x, yy, 30 + 60 * hash(i * 3.3), 1.5); }
  // near bank: reeds, nipah fronds, a tethered sampan
  k.fillStyle = pc(p, "#3a2a2c", "#04070e"); k.fillRect(-300, y1, 1700, 14);
  for (let i = 0; i < 70; i++) tussock(k, -290 + i * 24, y1 + 6, 16 + 16 * hash(i), 5, 0.1, 200 + i, pc(p, "#3a2a2c", "#04070e"), 1.4);
  for (let i = 0; i < 4; i++) { const x = -150 + i * 170, y = y1 + 4; k.strokeStyle = pc(p, "#3a2a2c", "#04070e"); k.lineWidth = 2; for (let j = 0; j < 7; j++) { const a = -2.4 + j * 0.3; k.beginPath(); k.moveTo(x, y); k.quadraticCurveTo(x + Math.cos(a) * 30, y + Math.sin(a) * 40, x + Math.cos(a) * 55, y + Math.sin(a) * 30 + 14); k.stroke(); } }
  { const [sx, sy] = PJ(HJ, -6, 0, 31); k.fillStyle = pc(p, "#2e2226", "#03050a"); k.beginPath(); k.moveTo(sx - 40, sy - 6); k.quadraticCurveTo(sx, sy + 6, sx + 46, sy - 8); k.lineTo(sx + 40, sy - 2); k.quadraticCurveTo(sx, sy + 10, sx - 36, sy); k.closePath(); k.fill(); k.strokeStyle = k.fillStyle as string; k.lineWidth = 1.2; k.beginPath(); k.moveTo(sx + 44, sy - 6); k.lineTo(sx + 70, sy - 2); k.stroke(); }
}
function hookHouse(k: C2, p: Pal) {
  // the family's stilt house at the left (Z = 13), kitchen annex glowing; yard: clothesline post, tempayan, fence
  const Z = 13, s = SC(HJ, Z), [x, y] = PJ(HJ, -6.2, 0, Z);
  const R = rumah(k, p, x, y, s, 5.6, { lit: [1], kitchen: true, seed: 7 });
  k.fillStyle = pc(p, "#7a4a30", "#0b1222"); const jx = x + 4.2 * s; k.beginPath(); k.ellipse(jx, y - 0.3 * s, 0.3 * s, 0.32 * s, 0, 0, TAU); k.fill(); k.fillRect(jx - 0.18 * s, y - 0.66 * s, 0.36 * s, 0.07 * s);
  if (lit(p)) { k.strokeStyle = p.ink; k.lineWidth = 1.5; k.beginPath(); k.ellipse(jx, y - 0.3 * s, 0.3 * s, 0.32 * s, 0, 0, TAU); k.stroke(); }
  bougain(k, p, x + 5.9 * s, y - 0.1 * s, 0.9 * s, 3);
  // picket fence along the road edge (Z = 7.5)
  const fz = 7.4, fs = SC(HJ, fz); for (let i = 0; i < 26; i++) { const X = -5.2 + i * 0.22; if (X > -1.2) break; const [fx, fy] = PJ(HJ, X, 0, fz); k.fillStyle = pc(p, "#9a8a6a", "#0d1424"); k.beginPath(); k.moveTo(fx - 0.04 * fs, fy); k.lineTo(fx - 0.04 * fs, fy - 0.8 * fs); k.lineTo(fx, fy - 0.88 * fs); k.lineTo(fx + 0.04 * fs, fy - 0.8 * fs); k.lineTo(fx + 0.04 * fs, fy); k.closePath(); k.fill(); if (lit(p)) { k.strokeStyle = p.ink; k.lineWidth = 1; k.stroke(); } }
  { const a = PJ(HJ, -5.2, 0.6, fz), b = PJ(HJ, -1.3, 0.6, fz); k.fillStyle = pc(p, "#8a7a5a", "#0b1222"); k.fillRect(a[0], a[1] - 0.05 * fs, b[0] - a[0], 0.07 * fs); k.fillRect(a[0], a[1] - 0.45 * fs, b[0] - a[0], 0.07 * fs); }
  return R;
}
function hookGround(k: C2, p: Pal) {
  // yard grass up to the road, the laterite road (Z 4..6.1) with ruts + puddles, the branch path to the bamboo, verge + longkang (drain) at Z 3.3
  const yH = PJ(HJ, 0, 0, 27.5)[1];
  const g = k.createLinearGradient(0, yH, 0, 1960); g.addColorStop(0, pc(p, "#6a5a40", "#0a1020")); g.addColorStop(1, pc(p, "#5a4a32", "#060a14")); k.fillStyle = g; k.fillRect(-300, yH, 1700, 1960 - yH);
  // grass texture by depth (farther = finer, higher)
  for (let i = 0; i < 520; i++) { const Z = 3 + Math.pow(hash(i * 3.3), 1.4) * 24, X = -14 + hash(i * 5.7) * 30, [x, y] = PJ(HJ, X, 0, Z), s = SC(HJ, Z); tussock(k, x, y, 0.22 * s, 5, (hash(i * 9) - 0.5) * 0.3, 700 + i, pc(p, i % 2 ? "#6e6640" : "#5e5838", "#09101e"), Math.max(1, 0.012 * s)); }
  // branch path toward the bamboo (laterite, darker toward the river)
  const pts: P2[] = []; for (let q = 0; q <= 1.0001; q += 0.05) { const Z = lerp(5.6, 27, q * q), X = lerp(2.4, BAMBOO[0] - 0.3, Math.pow(q, 0.7)); pts.push(PJ(HJ, X - 1.2 + 0.4 * q, 0, Z)); }
  for (let q = 1; q >= -0.0001; q -= 0.05) { const Z = lerp(5.6, 27, q * q), X = lerp(2.4, BAMBOO[0] - 0.3, Math.pow(q, 0.7)); pts.push(PJ(HJ, X + 1.3 - 0.5 * q, 0, Z)); }
  face(k, p, pts, "#a07050", "#111a2c", 0);
  for (let i = 0; i < 160; i++) { const q = hash(i * 1.9), Z = lerp(5.6, 27, q * q), X = lerp(2.4, BAMBOO[0] - 0.3, Math.pow(q, 0.7)) + (hash(i * 4.3) - 0.5) * 2, [x, y] = PJ(HJ, X, 0, Z); k.fillStyle = lit(p) ? (hash(i * 5) > 0.5 ? "rgba(60,30,14,0.5)" : "rgba(236,200,160,0.4)") : "rgba(30,40,60,0.5)"; k.fillRect(x, y, Math.max(1, 0.03 * SC(HJ, Z)), Math.max(1, 0.015 * SC(HJ, Z))); }
  // main road band
  face(k, p, [PJ(HJ, -30, 0, ROAD_Z1), PJ(HJ, 30, 0, ROAD_Z1), PJ(HJ, 30, 0, ROAD_Z0), PJ(HJ, -30, 0, ROAD_Z0)], "#b07a52", "#131c30", 0);
  for (const Z of [4.6, 5.45]) { k.fillStyle = pc(p, "rgba(90,50,26,0.45)", "rgba(4,8,16,0.5)"); const [, y] = PJ(HJ, 0, 0, Z); k.fillRect(-300, y - 2, 1700, 0.09 * SC(HJ, Z)); } // tyre ruts
  for (let i = 0; i < 600; i++) { const Z = lerp(ROAD_Z0, ROAD_Z1, hash(i * 2.9)), X = -8 + hash(i * 6.1) * 16, [x, y] = PJ(HJ, X, 0, Z), s = SC(HJ, Z); k.fillStyle = lit(p) ? (hash(i * 3) > 0.55 ? "rgba(70,34,16,0.5)" : "rgba(240,210,170,0.35)") : "rgba(26,36,56,0.6)"; k.beginPath(); k.ellipse(x, y, 0.025 * s * (0.5 + hash(i)), 0.012 * s, 0, 0, TAU); k.fill(); } // pebbles
  // puddles (sky reflection painted; glint live)
  for (const [X, Z, r] of [[-2.6, 4.5, 0.7], [0.9, 5.7, 0.5], [3.4, 4.3, 0.6]] as V3[]) { const [x, y] = PJ(HJ, X, 0, Z), s = SC(HJ, Z); k.fillStyle = pc(p, "#d88a5a", "#241a2c"); k.beginPath(); k.ellipse(x, y, r * s, r * s * 0.12, 0, 0, TAU); k.fill(); k.fillStyle = pc(p, "#6a4a5a", "#0c1020"); k.beginPath(); k.ellipse(x - r * s * 0.2, y - r * s * 0.03, r * s * 0.5, r * s * 0.05, 0, 0, TAU); k.fill(); if (lit(p)) { k.strokeStyle = p.ink; k.lineWidth = 1.2; k.beginPath(); k.ellipse(x, y, r * s, r * s * 0.12, 0, 0, TAU); k.stroke(); } }
  // verge + longkang (concrete drain) at Z 3.2-3.5 with dark water
  { const [, a] = PJ(HJ, 0, 0, 3.55), [, b] = PJ(HJ, 0, 0, 3.25); k.fillStyle = pc(p, "#c4b8a0", "#18223a"); k.fillRect(-300, a - 6, 1700, 7); k.fillStyle = pc(p, "#3a3430", "#03060c"); k.fillRect(-300, a, 1700, b - a); k.fillStyle = pc(p, "#c4b8a0", "#18223a"); k.fillRect(-300, b, 1700, 9);
    k.fillStyle = pc(p, "#9a5a44", "#140e1c"); for (let i = 0; i < 14; i++) k.fillRect(-280 + i * 120 + 40 * hash(i), a + (b - a) * 0.5, 40 + 30 * hash(i * 2), 2); // sky glints in the drain water
    k.fillStyle = pc(p, "#b0a48c", "#141e34"); k.fillRect(600, a - 10, 160, b - a + 22); if (lit(p)) { k.strokeStyle = p.ink; k.lineWidth = 2; k.strokeRect(600, a - 10, 160, b - a + 22); } } // culvert slab at the yard entrance
}
function hookNear(k: C2, p: Pal) {
  // calm near verge below the captions: grass, a slipper lost in the grass, a fallen coconut frond, a rubber ball
  const y0 = PJ(HJ, 0, 0, 3.2)[1];
  const g = k.createLinearGradient(0, y0, 0, 2000); g.addColorStop(0, pc(p, "#5e5236", "#080d1a")); g.addColorStop(1, pc(p, "#4a3e28", "#04070e")); k.fillStyle = g; k.fillRect(-300, y0, 1700, 2000 - y0);
  for (let i = 0; i < 260; i++) { const Z = 1.4 + hash(i * 3.7) * 1.8, X = -4 + hash(i * 2.1) * 8, [x, y] = PJ(HJ, X, 0, Z); if (y < y0 + 6) continue; tussock(k, x, y, 0.2 * SC(HJ, Z), 6, (hash(i * 4) - 0.5) * 0.4, 1300 + i, pc(p, i % 3 ? "#5e5a36" : "#6e6a3e", "#070d1a"), 2.4); }
  k.save(); k.translate(260, y0 + 210); k.rotate(-0.12); k.strokeStyle = pc(p, "#7a6a44", "#0a1020"); k.lineWidth = 6; k.beginPath(); k.moveTo(-200, 0); k.quadraticCurveTo(0, -30, 260, 10); k.stroke(); k.lineWidth = 2.4; for (let i = 0; i < 26; i++) { const x = -190 + i * 17; k.beginPath(); k.moveTo(x, -10 * Math.sin(((x + 200) / 460) * Math.PI)); k.lineTo(x + 18, 40 - (i % 2) * 70); k.stroke(); } k.restore();
  k.fillStyle = pc(p, "#3a3028", "#05080f"); k.beginPath(); k.ellipse(820, y0 + 160, 34, 11, 0.2, 0, TAU); k.fill(); k.fillStyle = pc(p, "#d8d0bc", "#1c2844"); k.beginPath(); k.arc(980, y0 + 120, 17, 0, TAU); k.fill(); if (lit(p)) { k.strokeStyle = p.ink; k.lineWidth = 1.3; k.stroke(); }
}
const DUMMY = { mode: "dark" } as Pal, dummyCtx = () => document.createElement("canvas").getContext("2d")!;
let HKR: ReturnType<typeof hookHouse> | null = null;
/** profile rider on the kapcai (teen, helmet on, hands on the grips, feet on the pegs) — (x, y) ground under the rear axle */
function riderSide(c: C2, p: Pal, x: number, y: number, Ht: number, dir: 1 | -1, t: number, spin: number, tail: number, head: number, fill: string) {
  const L = 0.8 * Ht; // kapcai wheelbase for this teen (1.25 m vs his 1.55 m)
  kapcai(c, p, x, y, L, fill, { t, dir, headlight: 0.9, tail, spin, lean: 0 });
  const seatX = x + dir * 0.36 * L, seatY = y - 0.62 * L, sit = 0.25 * Ht, grip: P2 = [x + dir * 0.86 * L, y - 0.98 * L];
  adik(c, p, seatX, seatY + sit, Ht, fill, { dir, sit, lean: 0.2 + 0.02 * Math.sin(t * 3), head: head - 0.1, reachF: grip, reachB: [grip[0] - dir * 0.02 * Ht, grip[1] + 0.01 * Ht], gripF: "fist", gripB: "fist", idle: { t, seed: 2, amount: 0.3 } }, { t, helmet: "head" });
}
/** small rear-view rider (receding into the dark): wheel, mudguard, tail light, back + helmet, elbows out */
function riderBack(c: C2, p: Pal, x: number, y: number, Ht: number, t: number, tail: number, fill: string) {
  const s = Ht; c.fillStyle = fill;
  c.fillRect(x - 0.028 * s, y - 0.26 * s, 0.056 * s, 0.26 * s); // rear tyre (edge on)
  c.beginPath(); c.moveTo(x - 0.09 * s, y - 0.45 * s); c.lineTo(x + 0.09 * s, y - 0.45 * s); c.lineTo(x + 0.06 * s, y - 0.3 * s); c.lineTo(x - 0.06 * s, y - 0.3 * s); c.closePath(); c.fill(); // tail + seat end
  c.beginPath(); c.moveTo(x - 0.12 * s, y - 0.48 * s); c.quadraticCurveTo(x - 0.16 * s, y - 0.75 * s, x - 0.1 * s, y - 0.92 * s); c.lineTo(x + 0.1 * s, y - 0.92 * s); c.quadraticCurveTo(x + 0.16 * s, y - 0.75 * s, x + 0.12 * s, y - 0.48 * s); c.closePath(); c.fill(); // back
  c.beginPath(); c.arc(x, y - 1.0 * s, 0.075 * s, 0, TAU); c.fill(); // helmet
  c.lineWidth = 0.04 * s; c.strokeStyle = fill; c.beginPath(); c.moveTo(x - 0.11 * s, y - 0.85 * s); c.lineTo(x - 0.2 * s, y - 0.72 * s); c.lineTo(x - 0.17 * s, y - 0.66 * s); c.moveTo(x + 0.11 * s, y - 0.85 * s); c.lineTo(x + 0.2 * s, y - 0.72 * s); c.lineTo(x + 0.17 * s, y - 0.66 * s); c.stroke(); // elbows to the grips
  c.fillRect(x - 0.2 * s, y - 0.68 * s, 0.4 * s, 0.02 * s); // handlebar beyond
  for (const sd of [-1, 1]) { c.beginPath(); c.moveTo(x + sd * 0.06 * s, y - 0.48 * s); c.lineTo(x + sd * 0.1 * s, y - 0.3 * s); c.lineTo(x + sd * 0.09 * s, y - 0.2 * s); c.lineWidth = 0.035 * s; c.stroke(); } // legs to the pegs
  if (tail > 0.01) { glowDot(c, x, y - 0.4 * s, 0.25 * s + 10, 0.9 * tail, "255,60,40"); c.fillStyle = `rgba(255,${lit(p) ? 120 : 80},90,${tail})`; c.fillRect(x - 0.05 * s, y - 0.42 * s, 0.1 * s, 0.035 * s); }
  void t;
}
function hookShot(): Shot {
  return {
    name: "hook", a: HA, b: HB, dust: 0.25,
    draw: (c, p, u, t, L) => {
      const br = breeze(t), cr = cricketsOn(t);
      if (!HKR) HKR = hookHouse(dummyCtx(), DUMMY);
      L(0.5); cached(c, p, "h7_hook_sky", -300, -300, 1680, 1180, 0.5, (k) => hookSky(k, p));
      // flying foxes (keluang) crossing the sky slowly toward the fruit trees, a flock of egrets going home, swifts
      for (let i = 0; i < 6; i++) { const q = ((t - HA) * 0.035 + hash(i * 3.1)) % 1, x = lerp(1200, -150, q) + 60 * Math.sin(i), y = 260 + 150 * hash(i * 5.5) + 30 * Math.sin(q * 6 + i); flyer(c, x, y, 26 - 8 * hash(i * 2), 0.5 + 0.5 * Math.sin(t * 3.2 + i * 1.7), pc(p, "#24162a", "#03040a")); }
      for (let i = 0; i < 7; i++) { const q = (t - HA) * 0.05, x = 900 - q * 300 - Math.abs(i - 3) * 26, y = 420 + Math.abs(i - 3) * 16 + (i < 3 ? -1 : 1) * 2; flyer(c, x, y, 9, 0.5 + 0.5 * Math.sin(t * 5 + i), pc(p, "#f0e0d0", "#20283e"), false); } // egrets V (pale)
      for (let i = 0; i < 5; i++) { const a = t * 0.9 + i * 1.3; flyer(c, 620 + 120 * Math.cos(a) + i * 20, 560 + 50 * Math.sin(a * 1.3), 6, 0.5 + 0.5 * Math.sin(t * 9 + i), pc(p, "#2a1a24", "#03050a"), false); } // swifts circling
      L(0.7); cached(c, p, "h7_hook_far", -300, 560, 1700, 320, 0.6, (k) => hookFar(k, p));
      { for (let i = 0; i < 6; i++) { const k2 = i / 6, a = 0.22 * (1 - k2); c.fillStyle = pc(p, `rgba(200,170,170,${a})`, `rgba(70,70,100,${a})`); c.beginPath(); c.arc(PJ(HJ, -2, 0, 90)[0] + 3 * Math.sin(t * 0.5 + i) + k2 * 20, 790 - k2 * 70, 4 + k2 * 10, 0, TAU); c.fill(); } } // far kitchen smoke
      L(0.85); cached(c, p, "h7_hook_river", -300, 820, 1700, 120, 0.6, (k) => hookRiver(k, p));
      { const y0 = PJ(HJ, 0, 0, 40)[1]; for (let i = 0; i < 14; i++) { const x = -100 + i * 90 + ((t * 9 + i * 37) % 90), tw = 0.5 + 0.5 * Math.sin(t * 1.4 + i * 2.1); c.fillStyle = pc(p, `rgba(255,226,170,${0.35 + 0.5 * tw})`, `rgba(140,110,120,${0.25 + 0.3 * tw})`); c.fillRect(x, y0 + 4 + (i % 4) * 4, 16 + 14 * tw, 1.6); } } // river glints
      fogBand(c, p, PJ(HJ, 0, 0, 30)[1], 40, (lit(p) ? 0.28 : 0.32) * (0.6 + mist(t)), t, 3);
      // THE BAMBOO CLUMP at the end of the path (dark), swaying
      { const [bx, by] = PJ(HJ, ...BAMBOO), s = SC(HJ, BAMBOO[2]); buluh(c, p, bx, by, 11 * s, pc(p, "#1e1420", "#020308"), { t, seed: 7, sway: 0.8 * br });
        const sg = c.createRadialGradient(bx - 0.6 * s, by - 2 * s, 0, bx - 0.6 * s, by - 2 * s, 5 * s); sg.addColorStop(0, "rgba(0,0,0,0.75)"); sg.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = sg; c.fillRect(bx - 6 * s, by - 7 * s, 12 * s, 8 * s); } // its shadow mouth
      L(1); cached(c, p, "h7_hook_gnd", -300, 820, 1700, 1140, 0.55, (k) => hookGround(k, p));
      cached(c, p, "h7_hook_house", -300, 300, 980, 680, 0.7, (k) => { hookHouse(k, p); });
      // live yard life: curtain at the lit window, moths at the kitchen window, cicak, hens to the coop, cat on the stairs, clothesline
      { const R = HKR!, s = SC(HJ, 13);
        for (let m = 0; m < 4; m++) { const a = t * (1.1 + 0.3 * m) + m * 2.1; moth(c, p, R.kwin[0] + Math.cos(a) * 0.5 * s, R.kwin[1] - 0.2 * s + Math.sin(a * 1.3) * 0.4 * s, 3, 0.5 + 0.5 * Math.sin(t * 20 + m), Math.sin(a) * 0.5); }
        cicak(c, p, R.kwin[0] + 0.75 * s + 0.05 * s * Math.sin(t * 0.4), R.kwin[1] - 0.3 * s, 12, -1.4, t);
        { const w = R.wins[1]; if (w) { const sw2 = 3 * Math.sin(t * 0.8) * br; c.fillStyle = pc(p, "rgba(200,130,100,0.8)", "rgba(110,60,40,0.7)"); c.beginPath(); c.moveTo(w[0] + 0.1 * s, w[1] - 0.55 * s); c.lineTo(w[0] + 0.45 * s, w[1] - 0.55 * s); c.lineTo(w[0] + 0.45 * s + sw2, w[1] + 0.55 * s); c.quadraticCurveTo(w[0] + 0.25 * s + sw2, w[1] + 0.5 * s, w[0] + 0.15 * s + sw2 * 0.6, w[1] + 0.55 * s); c.closePath(); c.fill(); } }
        clothes(c, p, PJ(HJ, -2.6, 0, 11)[0], PJ(HJ, -0.6, 0, 11)[0], PJ(HJ, 0, 1.7, 11)[1], PJ(HJ, 0, 0, 11)[1], t, br, SC(HJ, 11) / 70);
        cat(c, p, R.door[0] + 1.2 * s, PJ(HJ, 0, 0, 13)[1] - 0.25 * s, 0.4 * s, 0.6 * Math.sin(t * 0.5), Math.pow(Math.max(0, Math.sin(t * 1.3)), 6), t);
        for (let i = 0; i < 3; i++) { const Z = 9.2 + i * 0.4, [hx, hy] = PJ(HJ, -4.6 + i * 0.5 + 0.12 * (t - HA) * (i % 2 ? -1 : 1), 0, Z); hen(c, p, hx, hy, 0.38 * SC(HJ, Z), i % 2 ? -1 : 1, Math.pow(Math.max(0, Math.sin(t * 2.2 + i * 2)), 4), pc(p, ["#7a4a2a", "#c8b8a0", "#4a2e1c"][i], "#0a1020")); } }
      // street lamp at the bend just switching on (eased), moths + insect cloud in its glow
      { const [lx, ly] = PJ(HJ, 2.7, 3.6, 9), on = 0.35 + 0.65 * sst(HA + 0.5, HA + 2.5, t), s = SC(HJ, 9); const [bx, by] = PJ(HJ, 2.7, 0, 9);
        c.fillStyle = pc(p, "#3a3430", "#05080f"); c.fillRect(bx - 0.06 * s, ly, 0.12 * s, by - ly); c.fillRect(lx - 0.7 * s, ly - 0.05 * s, 0.75 * s, 0.08 * s);
        c.fillStyle = pc(p, "#2a2420", "#04070e"); c.beginPath(); c.ellipse(lx - 0.7 * s, ly + 0.02 * s, 0.22 * s, 0.07 * s, 0, Math.PI, TAU); c.fill(); glowDot(c, lx - 0.7 * s, ly + 0.06 * s, 60, 0.9 * on, "255,226,170");
        for (let m = 0; m < 9; m++) { const a = t * (1.3 + 0.2 * m) + m * 1.9; c.fillStyle = pc(p, "rgba(60,40,24,0.8)", "rgba(220,210,170,0.6)"); c.fillRect(lx - 0.7 * s + Math.cos(a) * 26 * (0.5 + hash(m)), ly + 20 + Math.sin(a * 1.4) * 18, 2, 2); } }
      // frog at the drain edge (throat with the crickets), a beetle on the road, fireflies over the grass by the river path
      frog(c, p, 170, PJ(HJ, 0, 0, 3.55)[1] - 4, 22, cr * Math.pow(Math.max(0, Math.sin(t * 7.5)), 2), 1);
      { const bx = 380 + 10 * (t - HA); c.fillStyle = pc(p, "#1a120c", "#03050a"); c.beginPath(); c.ellipse(bx, PJ(HJ, 0, 0, 4.4)[1], 6, 4, 0, 0, TAU); c.fill(); }
      fireflies(c, t, 10, 640, 1060, PJ(HJ, 0, 0, 20)[1], PJ(HJ, 0, 0, 7)[1], 4, 0.3 + 0.7 * cr);
      { const ms2 = 0.5 + 0.5 * Math.sin(t * 1.1); for (const [X, Z, r] of [[-2.6, 4.5, 0.7], [0.9, 5.7, 0.5], [3.4, 4.3, 0.6]] as V3[]) { const [x, y] = PJ(HJ, X, 0, Z), s = SC(HJ, Z); c.fillStyle = pc(p, `rgba(255,214,160,${0.4 * ms2})`, `rgba(160,120,130,${0.3 * ms2})`); c.beginPath(); c.ellipse(x + 0.2 * s * Math.sin(t * 0.7 + X), y, r * s * 0.35, r * s * 0.025, 0, 0, TAU); c.fill(); } }
      // THE RIDER
      { const R = riderAt(t), [x, y] = PJ(HJ, R.X, 0, R.Z), s = SC(HJ, R.Z), Ht = 1.55 * s, tail = 1 - sst(HILANG - 0.3, HILANG + 0.05, t), dark = sst(HILANG - 0.6, HILANG + 0.3, t);
        const fill = p.fig, spin = R.s / 0.28;
        // dust kicked up behind the rear wheel + exhaust wisps, both fading
        for (let i = 0; i < 8; i++) { const age = (t * 1.3 + i / 8) % 1, ax = x - (R.away > 0.5 ? 0 : 1) * (0.2 + age * 1.2) * s, ay = y - age * 0.4 * s; c.fillStyle = pc(p, `rgba(200,150,110,${0.25 * (1 - age) * (1 - dark)})`, `rgba(80,80,100,${0.2 * (1 - age) * (1 - dark)})`); c.beginPath(); c.arc(ax, ay, (0.08 + age * 0.3) * s, 0, TAU); c.fill(); }
        c.save(); c.globalAlpha = 1 - 0.8 * dark;
        if (R.away < 1) { c.save(); c.globalAlpha *= 1 - R.away; groundShadow(c, p, x + 0.45 * Ht, y + 2, 0.55 * Ht, 0.03 * Ht, 0.5);
          c.save(); c.globalAlpha *= lit(p) ? 0.6 : 0.4; riderSide(c, p, x - 2, y - 2, Ht, 1, t, spin, tail, 0, pc(p, "#f4c890", "#8a6a5a")); c.restore(); // warm rim from the kitchen window behind
          riderSide(c, p, x, y, Ht, 1, t, spin, tail, 0, fill); c.restore(); }
        if (R.away > 0) { c.save(); c.globalAlpha *= R.away; riderBack(c, p, x, y, Ht, t, tail, fill); c.restore(); }
        c.restore(); }
      // near verge (below the action, calm under the captions) + blurred foreground lalang and a frond tip
      L(1.5); cached(c, p, "h7_hook_near", -300, 1060, 1700, 960, 0.5, (k) => hookNear(k, p));
      L(1); fogBand(c, p, PJ(HJ, 0, 0, 12)[1], 70, lit(p) ? 0.1 : 0.16, t * 0.5, 8);
      fg(c, p, L, () => { tussock(c, -30, 1980, 380, 16, 0.08 * Math.sin(t * 0.7) * br, 900, p.fig, 7); tussock(c, 1110, 1990, 330, 14, 0.1 * Math.sin(t * 0.8 + 1) * br, 910, p.fig, 7); }, 7);
    },
    lights: (u, t) => {
      const R = riderAt(t), [x, y] = PJ(HJ, R.X, 0, R.Z), s = SC(HJ, R.Z), tail = 1 - sst(HILANG - 0.3, HILANG + 0.05, t), K = HKR;
      const ls: Light[] = [
        { k: "spot", x: 700, y: 250, r: 900, i: 0.6, col: SKYL }, { k: "spot", x: 930, y: 700, r: 650, i: 0.55, col: [255, 190, 140] },
        { k: "spot", x: 600, y: 1000, r: 800, i: 0.2, col: [255, 170, 140] }, { k: "spot", x: 540, y: 1500, r: 900, i: 0.2, col: [200, 160, 170] },
        { k: "spot", x: PJ(HJ, 2.0, 3.6, 9)[0], y: PJ(HJ, 0, 3.5, 9)[1], r: 260, i: 0.4 * (0.35 + 0.65 * sst(HA + 0.5, HA + 2.5, t)), col: WARM },
        { k: "spot", x: x + 0.2 * s, y: y - 0.25 * s, r: 0.9 * s + 30, i: 0.5 * tail, col: RED },
        { k: "cone", ox: x + 1.0 * 1.25 * s * (1 - R.away), oy: y - 0.75 * s, tx: x + (1 - R.away) * 5 * s + R.away * 0.3 * s, ty: y - R.away * 0.4 * s, w: 0.9 * s, r: 1.2 * s, i: 0.35 * (1 - R.away) * tail, col: [255, 240, 210], beam: 0.15 },
      ];
      if (K) ls.push({ k: "spot", x: K.kwin[0], y: K.kwin[1], r: 160, i: 0.6, col: KITCHEN }, { k: "spot", x: K.wins[1]?.[0] ?? 0, y: K.wins[1]?.[1] ?? 0, r: 120, i: 0.45, col: WARM });
      return ls;
    },
    amb: () => 0.12,
    cam: (u, t) => ({ z: move(t, HA, HB, 1.06, 1.1), cx: move(t, HA, HB, 520, 600), cy: move(t, HA, HB, 900, 880), rot: 0 }),
  };
}

// ================================================================== 2 TITLE (dim maghrib establishing across the river, almost still, under the title)
const [TA, TB] = SHOT_RANGE("title");
const TJ: Pj = { f: 1300, hy: 1000, hc: 3.0, cx: 540 };
function titleBg(k: C2, p: Pal) {
  skyMaghrib(k, p, -300, -300, 1680, 1320, 1006, 760, 860, 20, 11, 0.7);
  const sil = pc(p, "#2a1e2a", "#03050c"), sil2 = pc(p, "#3a2a34", "#050810");
  // far hills + estate line
  k.fillStyle = sil2; k.beginPath(); k.moveTo(-300, 1010); for (let x = -300; x <= 1400; x += 12) k.lineTo(x, 990 - 22 * vn(x * 0.004 + 3) - 10 * hash(Math.floor(x / 12))); k.lineTo(1400, 1010); k.closePath(); k.fill();
  // kampung across the river (Z 60..90): stilt houses with lit windows, the surau + minaret, coconuts, bamboo, a mango tree
  const Zk = 70, s = SC(TJ, Zk), yk = PJ(TJ, 0, 0, Zk)[1];
  for (let i = 0; i < 9; i++) coconut(k, p, -260 + i * 190 + 80 * hash(i * 2.2), yk, (8 + 5 * hash(i * 4.4)) * s, (hash(i * 7.1) - 0.5) * 0.35, 0, 0, 80 + i, sil2);
  for (let i = 0; i < 6; i++) rumah(k, p, -240 + i * 270 + 60 * hash(i * 3.3), yk + 2, s * (0.9 + 0.2 * hash(i)), 7 + 2 * hash(i * 5.5), { sil, lit: hash(i * 1.7) > 0.3 ? [0, 1] : [1], stairs: false, seed: 90 + i });
  surau(k, p, 640, yk, s * 1.1, sil);
  buluh(k, p, PJ(TJ, -24, 0, 62)[0], PJ(TJ, 0, 0, 62)[1], 13 * SC(TJ, 62), sil, { t: 0, seed: 3, sway: 0 });
  k.fillStyle = sil; for (let i = 0; i < 5; i++) { const x = 300 + i * 320 * hash(i + 4), r = 30 + 24 * hash(i * 9); k.beginPath(); k.arc(x, yk - r * 0.8, r, 0, TAU); k.arc(x + r * 0.7, yk - r * 0.6, r * 0.8, 0, TAU); k.fill(); } // mango / rambutan crowns
  k.fillStyle = sil; k.fillRect(-300, yk - 2, 1700, PJ(TJ, 0, 0, 48)[1] - yk + 2); // far bank
  // power line on the far bank
  k.strokeStyle = sil; k.lineWidth = 1; for (let i = 0; i < 6; i++) pole(k, p, -200 + i * 300, yk, 9 * s, sil); for (let i = 0; i < 5; i++) wire(k, [-200 + i * 300, yk - 9 * s * 0.94], [100 + i * 300, yk - 9 * s * 0.94], 10);
}
function vn(x: number) { const i = Math.floor(x), f = x - i, u2 = f * f * (3 - 2 * f); return hash(i) * (1 - u2) + hash(i + 1) * u2; }
function titleRiver(k: C2, p: Pal) {
  const y0 = PJ(TJ, 0, 0, 48)[1], y1 = 1500;
  const g = k.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, pc(p, "#b2765a", "#1a1426")); g.addColorStop(0.5, pc(p, "#7a4c58", "#0e1020")); g.addColorStop(1, pc(p, "#3a2a36", "#05070e")); k.fillStyle = g; k.fillRect(-300, y0, 1700, y1 - y0);
  // reflections of lit windows (vertical streaks) + the surau
  for (let i = 0; i < 16; i++) { const x = -200 + hash(i * 4.7) * 1500; for (let j = 0; j < 7; j++) { k.fillStyle = LAMP(p, 0.22 - j * 0.025); k.fillRect(x - 6 + 4 * Math.sin(j * 2 + i), y0 + 6 + j * 14, 12 - j, 3); } }
  for (let i = 0; i < 120; i++) { const yy = lerp(y0, y1, Math.pow(hash(i * 2.2), 1.3)), x = -300 + hash(i * 5.7) * 1700, w = 20 + 80 * hash(i * 3.3) * (yy - y0) / (y1 - y0) + 10; k.fillStyle = pc(p, "rgba(50,30,40,0.5)", "rgba(2,4,10,0.6)"); k.fillRect(x, yy, w, 1.5 + 2 * (yy - y0) / (y1 - y0)); }
  // jetty (pangkalan) posts + plank walk on the left, a sampan tied to it, a fish trap (bubu) stake line, nipah on the near bank
  const js = SC(TJ, 14); const [jx, jy] = PJ(TJ, -3.2, 0, 14);
  k.fillStyle = pc(p, "#2e2228", "#03050a"); for (let i = 0; i < 6; i++) { const px = jx - i * 0.9 * js; k.fillRect(px - 3, jy - 0.9 * js - i * 6, 6, 1.6 * js); } k.fillRect(jx - 5 * js, jy - 0.95 * js - 30, 5.2 * js, 8);
  k.beginPath(); k.moveTo(jx - 2.2 * js, jy + 0.1 * js); k.quadraticCurveTo(jx - 0.6 * js, jy + 0.4 * js, jx + 1.2 * js, jy - 0.05 * js); k.lineTo(jx + 1.0 * js, jy + 0.25 * js); k.quadraticCurveTo(jx - 0.6 * js, jy + 0.55 * js, jx - 2.0 * js, jy + 0.3 * js); k.closePath(); k.fill();
  for (let i = 0; i < 10; i++) { const [sx, sy] = PJ(TJ, 3 + i * 0.8, 0, 22 + i * 1.5); k.fillRect(sx - 1.5, sy - 18, 3, 26); }
  k.fillStyle = pc(p, "#241a22", "#020408"); k.fillRect(-300, 1490, 1700, 500);
  for (let i = 0; i < 9; i++) { const x = -260 + i * 170 + 40 * hash(i), y = 1500; for (let j = 0; j < 8; j++) { const a = -Math.PI / 2 + (j / 7 - 0.5) * 2.4; k.strokeStyle = k.fillStyle as string; k.lineWidth = 3; k.beginPath(); k.moveTo(x, y); k.quadraticCurveTo(x + Math.cos(a) * 80, y + Math.sin(a) * 130, x + Math.cos(a) * 150, y + Math.sin(a) * 120 + 40); k.stroke(); } }
  for (let i = 0; i < 80; i++) tussock(k, -290 + i * 21, 1500, 30 + 30 * hash(i), 6, 0.1, 500 + i, pc(p, "#241a22", "#020408"), 2);
}
function titleShot(): Shot {
  return {
    name: "title", a: TA, b: TB, dust: 0.15,
    draw: (c, p, u, t, L) => {
      const br = breeze(t);
      L(0.5); cached(c, p, "h7_title_bg", -300, -300, 1680, 1600, 0.5, (k) => titleBg(k, p));
      for (let i = 0; i < 5; i++) { const q = ((t - TA) * 0.03 + hash(i * 7.7)) % 1; flyer(c, lerp(-100, 1180, q), 520 + 140 * hash(i * 2.3) + 20 * Math.sin(q * 7), 20 - 6 * hash(i), 0.5 + 0.5 * Math.sin(t * 3 + i * 2), pc(p, "#24162a", "#03040a")); } // flying foxes
      for (let i = 0; i < 9; i++) { const q = (t - TA) * 0.045, x = 980 - q * 260 - Math.abs(i - 4) * 18, y = 760 + Math.abs(i - 4) * 11; flyer(c, x, y, 6, 0.5 + 0.5 * Math.sin(t * 5.5 + i), pc(p, "#2a1a24", "#03050a"), false); } // birds going home
      for (let j = 0; j < 3; j++) for (let k2 = 0; k2 < 12; k2++) { const q = k2 / 12, a = 0.16 * (1 - q); c.fillStyle = pc(p, `rgba(220,190,190,${a})`, `rgba(80,80,110,${a})`); c.beginPath(); c.arc(80 + j * 410 + 3 * Math.sin(t * 0.6 + k2 * 0.7) + q * 26, 930 - q * 150, 3 + q * 12, 0, TAU); c.fill(); } // kitchen smoke
      L(0.8); cached(c, p, "h7_title_river", -300, 1000, 1700, 1000, 0.5, (k) => titleRiver(k, p));
      { const y0 = PJ(TJ, 0, 0, 48)[1]; for (let i = 0; i < 22; i++) { const x = -150 + i * 70 + ((t * 7 + i * 31) % 70), tw = 0.5 + 0.5 * Math.sin(t * 1.2 + i * 2.1), y = y0 + 20 + (i % 6) * 40; c.fillStyle = pc(p, `rgba(255,214,170,${0.25 + 0.45 * tw})`, `rgba(140,110,130,${0.2 + 0.3 * tw})`); c.fillRect(x, y, (14 + 14 * tw) * (1 + (y - y0) / 300), 1.8); } }
      { const [jx, jy] = PJ(TJ, -3.2, 0, 14), js = SC(TJ, 14), bob = 0.05 * js * Math.sin(t * 0.9); c.strokeStyle = pc(p, "rgba(255,214,170,0.45)", "rgba(120,110,130,0.35)"); c.lineWidth = 1.5; for (let r = 0; r < 3; r++) { const rr = ((t * 0.3 + r / 3) % 1); c.globalAlpha = 1 - rr; c.beginPath(); c.ellipse(jx - 0.4 * js, jy + 0.45 * js + bob, (0.6 + rr * 2) * js, (0.05 + rr * 0.15) * js, 0, 0, TAU); c.stroke(); } c.globalAlpha = 1; } // ripples round the sampan
      { const hx = PJ(TJ, 2.2, 0, 11)[0], hy = PJ(TJ, 0, 0, 11)[1], s2 = SC(TJ, 11), lk = 0.08 * Math.sin(t * 0.4); c.fillStyle = pc(p, "#e8e0d0", "#1c2640"); c.fillRect(hx - 2, hy - 0.4 * s2, 4, 0.5 * s2); c.save(); c.translate(hx, hy - 0.45 * s2); c.rotate(lk); c.beginPath(); c.ellipse(0, -0.2 * s2, 0.12 * s2, 0.22 * s2, 0.2, 0, TAU); c.fill(); c.beginPath(); c.moveTo(0.04 * s2, -0.4 * s2); c.quadraticCurveTo(0.1 * s2, -0.62 * s2, 0.18 * s2, -0.6 * s2); c.lineWidth = 3; c.strokeStyle = c.fillStyle as string; c.stroke(); c.restore(); } // egret on a stake
      fogBand(c, p, PJ(TJ, 0, 0, 40)[1], 60, lit(p) ? 0.3 : 0.36, t * 1.5, 7);
      coconut(c, p, 980, 1500, 760, -0.14, t, br, 5, pc(p, "#1e141c", "#020408")); coconut(c, p, 70, 1500, 620, 0.12, t, br, 3, pc(p, "#1e141c", "#020408"));
      banana(c, p, 860, 1500, 240, t, br, 4, pc(p, "#1e141c", "#020408"));
      fireflies(c, t, 10, 100, 1000, 1300, 1480, 9, 0.8);
      L(1.5); fg(c, p, L, () => { tussock(c, 1100, 1980, 380, 14, 0.06 * Math.sin(t), 400, p.fig, 8); tussock(c, -30, 1990, 320, 12, 0.05 * Math.sin(t + 1), 410, p.fig, 8); }, 8);
    },
    lights: () => [{ k: "spot", x: 540, y: 500, r: 1100, i: 0.75, col: SKYL }, { k: "spot", x: 760, y: 1000, r: 700, i: 0.6, col: [255, 180, 130] }, { k: "spot", x: 540, y: 1250, r: 800, i: 0.4, col: [230, 170, 180] }],
    amb: () => 0.1,
    cam: (u, t) => ({ z: move(t, TA, TB, 1.06, 1.1), cx: 540, cy: move(t, TA, TB, 1000, 980), rot: 0 }),
  };
}

// ================================================================== 3 KITCHEN (7.30 pm: Mak cooks, the egg tray is empty, she calls toward the living room)
const [KA, KB] = SHOT_RANGE("kitchen"), TAK = CUE("takCukup"), SURUH = CUE("suruh"), MASAK = CUE("masak"), UMUR = CUE("umur");
const KJ: Pj = { f: 1300, hy: 760, hc: 1.5, cx: 680 };
const KX0 = -1.6, KX1 = 2.6, KZB = 5.2, KZN = 1.0, KCH = 2.7, KD0 = 0.6, KD1 = 1.4, KDH = 2.05, CTR = 0.86;
const MAKP: V3 = [-0.8, 0, 3.0], WOKC: V3 = [-1.13, 0.93, 2.9], TRAY0: V3 = [-1.33, CTR, 3.6];
const TEENK: V3 = [1.2, 0, 7.3];
const K = (X: number, Y: number, Z: number) => PJ(KJ, X, Y, Z), KS = (Z: number) => SC(KJ, Z);
/** wall-plane rectangle helpers: back wall (Z const) and left wall (X const) */
const bw = (x0: number, x1: number, y0: number, y1: number, Z = KZB): P2[] => [K(x0, y0, Z), K(x1, y0, Z), K(x1, y1, Z), K(x0, y1, Z)];
const lw = (z0: number, z1: number, y0: number, y1: number, X = KX0): P2[] => [K(X, y0, z0), K(X, y0, z1), K(X, y1, z1), K(X, y1, z0)];
const flr = (x0: number, x1: number, z0: number, z1: number, Y = 0): P2[] => [K(x0, Y, z0), K(x1, Y, z0), K(x1, Y, z1), K(x0, Y, z1)];
/** box in world (x0..x1, y0..y1, z0..z1): draws the visible faces (top if below the eye, front, the side facing the camera) */
function box3(c: C2, p: Pal, j: Pj, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, top: [string, string], front: [string, string], side: [string, string], hatch = 0) {
  const P = (X: number, Y: number, Z: number) => PJ(j, X, Y, Z);
  if (x1 < 0) face(c, p, [P(x1, y0, z0), P(x1, y0, z1), P(x1, y1, z1), P(x1, y1, z0)], side[0], side[1], 1.2, hatch * 0.7, 1.2);
  else if (x0 > 0) face(c, p, [P(x0, y0, z0), P(x0, y0, z1), P(x0, y1, z1), P(x0, y1, z0)], side[0], side[1], 1.2, hatch * 0.7, 1.2);
  face(c, p, [P(x0, y0, z0), P(x1, y0, z0), P(x1, y1, z0), P(x0, y1, z0)], front[0], front[1], 1.4, hatch);
  if (y1 < j.hc) face(c, p, [P(x0, y1, z0), P(x1, y1, z0), P(x1, y1, z1), P(x0, y1, z1)], top[0], top[1], 1.2);
  else if (y0 > j.hc) face(c, p, [P(x0, y0, z0), P(x1, y0, z0), P(x1, y0, z1), P(x0, y0, z1)], top[0], top[1], 1.2);
}
/** upright cylinder-ish object on a surface (pot, jar, tin, cooker): ellipse top foreshortened by the eye height */
function can3(c: C2, p: Pal, j: Pj, X: number, Y: number, Z: number, r: number, h: number, l: string, d: string, lid?: string, o: { band?: string; knob?: boolean } = {}) {
  const [x, y] = PJ(j, X, Y, Z), [, yt] = PJ(j, X, Y + h, Z), s = SC(j, Z), rw = r * s, ry = rw * clamp(Math.abs(j.hc - (Y + h)) / Z * 1.2, 0.08, 0.6);
  c.fillStyle = pc(p, l, d); c.beginPath(); c.moveTo(x - rw, yt); c.lineTo(x - rw, y); c.ellipse(x, y, rw, ry, 0, Math.PI, 0, true); c.lineTo(x + rw, yt); c.closePath(); c.fill();
  if (o.band) { c.fillStyle = pc(p, o.band, d); c.fillRect(x - rw, lerp(yt, y, 0.35), 2 * rw, (y - yt) * 0.3); }
  if (lit(p)) { c.strokeStyle = p.ink; c.lineWidth = 1.2; c.beginPath(); c.moveTo(x - rw, yt); c.lineTo(x - rw, y); c.ellipse(x, y, rw, ry, 0, Math.PI, 0, true); c.lineTo(x + rw, yt); c.stroke(); c.strokeStyle = "rgba(255,250,235,0.5)"; c.beginPath(); c.moveTo(x - rw * 0.55, yt + 3); c.lineTo(x - rw * 0.55, y - 2); c.stroke(); }
  c.fillStyle = pc(p, lid ?? l, d); c.beginPath(); c.ellipse(x, yt, rw, ry, 0, 0, TAU); c.fill(); if (lit(p)) { c.strokeStyle = p.ink; c.lineWidth = 1; c.stroke(); }
  if (o.knob) { c.fillStyle = pc(p, "#2a2420", "#04070e"); c.beginPath(); c.ellipse(x, yt - ry * 0.4, rw * 0.18, ry * 0.5 + 1.5, 0, 0, TAU); c.fill(); }
  return { x, y, yt, rw, ry };
}
function kLiving(k: C2, p: Pal) {
  // the living room seen through the doorway (Z 5.2..9.2): floor, back wall + window + kaligrafi, TV cabinet, mat, cushions, a rattan chair
  const P = K, z1 = 9.2;
  face(k, p, [P(0.3, 0, KZB), P(2.6, 0, KZB), P(2.6, 0, z1), P(0.3, 0, z1)], "#a08a6a", "#0c1222", 0);
  for (let i = 0; i < 14; i++) { const Z = KZB + i * 0.3; k.strokeStyle = pc(p, "rgba(60,40,20,0.3)", "rgba(0,0,0,0.3)"); k.lineWidth = 1; k.beginPath(); line(k, P(0.3, 0, Z), P(2.6, 0, Z)); k.stroke(); }
  face(k, p, [P(0.3, 0, z1), P(2.6, 0, z1), P(2.6, KCH, z1), P(0.3, KCH, z1)], "#c8b890", "#0e1628", 1.4, 0.4);
  face(k, p, [P(2.4, 0, KZB), P(2.4, 0, z1), P(2.4, KCH, z1), P(2.4, KCH, KZB)], "#b8a880", "#0c1424", 1.4, 0.5, 1.3);
  face(k, p, [P(1.55, 0.95, z1), P(2.2, 0.95, z1), P(2.2, 1.85, z1), P(1.55, 1.85, z1)], "#3a4a66", "#050a16", 1.4); // night window
  k.fillStyle = pc(p, "#b07a62", "#140e1c"); path(k, [P(1.5, 0.85, z1 - 0.02), P(1.72, 0.85, z1 - 0.02), P(1.68, 1.92, z1 - 0.02), P(1.5, 1.92, z1 - 0.02)]); k.fill(); // curtain
  face(k, p, [P(0.75, 1.45, z1), P(1.25, 1.45, z1), P(1.25, 1.8, z1), P(0.75, 1.8, z1)], "#2a3a2a", "#060c16", 1.6); // framed kaligrafi
  if (lit(p)) { k.strokeStyle = "rgba(230,200,120,0.8)"; k.lineWidth = 1.2; const a = P(0.82, 1.62, z1), b = P(1.18, 1.62, z1); k.beginPath(); k.moveTo(a[0], a[1]); k.bezierCurveTo(a[0] + 10, a[1] - 12, b[0] - 14, b[1] + 10, b[0], b[1] - 4); k.stroke(); }
  box3(k, p, KJ, 1.9, 2.35, 0, 0.5, 7.3, 8.1, ["#8a6a48", "#0c1222"], ["#7a5a3a", "#0a1020"], ["#6a4a2e", "#080e1c"], 0.5); // TV cabinet
  box3(k, p, KJ, 1.95, 2.25, 0.5, 0.92, 7.45, 8.0, ["#2a2a2a", "#05080f"], ["#2a2a2a", "#05080f"], ["#1e1e1e", "#04060c"]); // TV body
  face(k, p, [P(0.7, 0.002, 6.7), P(1.85, 0.002, 6.7), P(1.85, 0.002, 8.0), P(0.7, 0.002, 8.0)], "#c8a868", "#121a2c", 1.2); // tikar mengkuang
  if (lit(p)) { k.strokeStyle = "rgba(110,60,30,0.55)"; k.lineWidth = 1; for (let i = 1; i < 10; i++) { k.beginPath(); line(k, P(0.7 + i * 0.115, 0.003, 6.7), P(0.7 + i * 0.115, 0.003, 8.0)); k.stroke(); } for (let i = 1; i < 8; i++) { k.beginPath(); line(k, P(0.7, 0.003, 6.7 + i * 0.16), P(1.85, 0.003, 6.7 + i * 0.16)); k.stroke(); } }
  can3(k, p, KJ, 0.85, 0.0, 7.0, 0.2, 0.12, "#a05a4a", "#140e1c"); // cushion (round bantal)
  box3(k, p, KJ, 0.4, 0.95, 0, 0.42, 8.3, 8.8, ["#9a7a4a", "#0e1424"], ["#8a6a3e", "#0c1222"], ["#7a5a32", "#0a1020"]); // rattan chair seat
  face(k, p, [P(0.4, 0.42, 8.8), P(0.95, 0.42, 8.8), P(0.95, 0.95, 8.85), P(0.4, 0.95, 8.85)], "#9a7a4a", "#0e1424", 1.2, 0.8, 0.3);
}
function kRoom(k: C2, p: Pal) {
  const P = K, L = lit(p);
  // ceiling: plywood panels + battens
  face(k, p, [P(KX0, KCH, KZN), P(KX1, KCH, KZN), P(KX1, KCH, KZB), P(KX0, KCH, KZB)], "#cfc4a6", "#0c1322", 0, 0.3, 0.2);
  k.strokeStyle = pc(p, "rgba(70,50,30,0.6)", "rgba(0,0,0,0.5)"); k.lineWidth = 2; k.beginPath(); for (let X = KX0; X <= KX1; X += 0.6) line(k, P(X, KCH, KZN), P(X, KCH, KZB)); for (let Z = KZN; Z <= KZB; Z += 0.6) line(k, P(KX0, KCH, Z), P(KX1, KCH, Z)); k.stroke();
  if (L) for (let i = 0; i < 12; i++) { const [x, y] = P(KX0 + hash(i * 3.1) * 4, KCH, 1.5 + hash(i * 5.3) * 3.5); const g = k.createRadialGradient(x, y, 0, x, y, 40 + 40 * hash(i)); g.addColorStop(0, "rgba(120,80,40,0.25)"); g.addColorStop(1, "rgba(120,80,40,0)"); k.fillStyle = g; k.fillRect(x - 80, y - 80, 160, 160); } // water stains
  // left wall (X = -1.6): planks above a tiled splash-back behind the counter
  face(k, p, lw(KZN, KZB, 0, KCH), "#bfae86", "#0d1526", 1.4, 0.5, 1.3);
  if (L) { k.strokeStyle = "rgba(60,40,20,0.35)"; k.lineWidth = 1; for (let Y = 1.5; Y < KCH; Y += 0.15) { k.beginPath(); line(k, P(KX0, Y, KZN), P(KX0, Y, KZB)); k.stroke(); } }
  face(k, p, lw(1.2, KZB, CTR, 1.45), "#e4e0d0", "#121c30", 1.2);
  k.strokeStyle = pc(p, "rgba(90,80,60,0.5)", "rgba(0,0,0,0.4)"); k.lineWidth = 1; k.beginPath(); for (let Y = CTR; Y <= 1.45; Y += 0.15) line(k, P(KX0, Y, 1.2), P(KX0, Y, KZB)); for (let Z = 1.2; Z <= KZB; Z += 0.15) line(k, P(KX0, CTR, Z), P(KX0, 1.45, Z)); k.stroke();
  if (L) for (let i = 0; i < 9; i++) { const [x, y] = P(KX0, 1.0 + 0.3 * hash(i), 2.5 + 0.8 * hash(i * 2)); k.fillStyle = "rgba(120,80,30,0.22)"; k.beginPath(); k.ellipse(x, y, 10 + 20 * hash(i * 3), 6 + 10 * hash(i * 4), 0, 0, TAU); k.fill(); } // grease spatter behind the stove
  // back wall (Z = 5.2) around the doorway + window: wainscot tiles low, painted plaster high
  for (const [x0, x1, y0, y1] of [[KX0, KD0, 0, KCH], [KD1, KX1, 0, KCH], [KD0, KD1, KDH, KCH]] as [number, number, number, number][]) face(k, p, bw(x0, x1, y0, y1), "#d2c8a4", "#0f1729", 0, 0.35, 0.9);
  k.strokeStyle = pc(p, "rgba(40,26,14,0.9)", "rgba(0,0,0,0.6)"); k.lineWidth = 1.6; k.beginPath(); line(k, P(KX0, 0, KZB), P(KX1, 0, KZB)); line(k, P(KX0, KCH, KZB), P(KX1, KCH, KZB)); line(k, P(KX0, 0, KZB), P(KX0, KCH, KZB)); k.stroke();
  face(k, p, bw(KX0, 0.55, CTR, 1.42), "#e8e4d4", "#121c30", 1.2); k.strokeStyle = pc(p, "rgba(90,80,60,0.5)", "rgba(0,0,0,0.4)"); k.lineWidth = 1; k.beginPath(); for (let Y = CTR; Y <= 1.42; Y += 0.14) line(k, P(KX0, Y, KZB), P(0.55, Y, KZB)); for (let X = KX0; X <= 0.55; X += 0.14) line(k, P(X, CTR, KZB), P(X, 1.42, KZB)); k.stroke();
  if (L) for (let i = 0; i < 14; i++) { const [x, y] = P(KX0 + hash(i * 7.7) * 4, 1.5 + hash(i * 2.9) * 1.1, KZB); k.strokeStyle = "rgba(80,60,40,0.3)"; k.beginPath(); k.moveTo(x, y); k.lineTo(x + 3, y + 12 + 20 * hash(i)); k.stroke(); } // plaster cracks
  // doorway frame + right reveal + the door curtain rod
  k.fillStyle = pc(p, "#7a5a3a", "#080e1c"); path(k, [P(KD1, 0, KZB), P(KD1, 0, KZB + 0.12), P(KD1, KDH, KZB + 0.12), P(KD1, KDH, KZB)]); k.fill();
  for (const [x0, x1, y0, y1] of [[KD0 - 0.07, KD0, 0, KDH + 0.07], [KD1, KD1 + 0.07, 0, KDH + 0.07], [KD0 - 0.07, KD1 + 0.07, KDH, KDH + 0.07]] as [number, number, number, number][]) face(k, p, bw(x0, x1, y0, y1), "#8a6a44", "#0a1020", 1.2);
  k.strokeStyle = pc(p, "#4a3a2a", "#05080f"); k.lineWidth = 3; k.beginPath(); line(k, P(KD0 - 0.1, KDH - 0.05, KZB - 0.02), P(KD1 + 0.1, KDH - 0.05, KZB - 0.02)); k.stroke();
  // window (louvres + mosquito net) X -0.7..0.3, Y 1.15..2.05: night outside with a neighbour's lit window and a coconut
  const wx0 = -0.7, wx1 = 0.3, wy0 = 1.15, wy1 = 2.05;
  face(k, p, bw(wx0, wx1, wy0, wy1), "#2a3854", "#03060e", 0);
  { const [ax, ay] = P(wx0, wy1, KZB), [bx, by] = P(wx1, wy0, KZB); k.save(); k.beginPath(); k.rect(ax, ay, bx - ax, by - ay); k.clip();
    const g = k.createLinearGradient(0, ay, 0, by); g.addColorStop(0, pc(p, "#24304e", "#03060e")); g.addColorStop(1, pc(p, "#3a4458", "#060a16")); k.fillStyle = g; k.fillRect(ax, ay, bx - ax, by - ay);
    k.fillStyle = pc(p, "#0e121c", "#010206"); k.fillRect(ax, by - 34, bx - ax, 34); k.beginPath(); k.moveTo(ax + 60, by - 30); k.lineTo(ax + 60, by - 80); k.lineTo(ax + 130, by - 95); k.lineTo(ax + 200, by - 80); k.lineTo(ax + 200, by - 30); k.fill();
    k.fillStyle = LAMP(p, 0.85); k.fillRect(ax + 150, by - 70, 22, 18); coconut(k, p, ax + 40, by - 20, 150, 0.15, 0, 0, 5, pc(p, "#0e121c", "#010206"));
    k.fillStyle = pc(p, "rgba(255,250,230,0.8)", "rgba(200,215,255,0.6)"); for (let i = 0; i < 8; i++) k.fillRect(ax + hash(i * 3.3) * (bx - ax), ay + hash(i * 5.1) * 60, 2, 2);
    // louvre glass slats (tilted open) + net mesh
    for (let i = 0; i < 8; i++) { const y = lerp(ay + 6, by - 6, i / 7.5); k.fillStyle = pc(p, "rgba(220,230,240,0.22)", "rgba(120,140,180,0.12)"); k.beginPath(); k.moveTo(ax + 4, y); k.lineTo(bx - 4, y); k.lineTo(bx - 4, y + 12); k.lineTo(ax + 4, y + 12); k.fill(); k.strokeStyle = pc(p, "rgba(250,250,240,0.55)", "rgba(150,170,210,0.3)"); k.lineWidth = 1; k.beginPath(); k.moveTo(ax + 4, y); k.lineTo(bx - 4, y); k.stroke(); }
    k.strokeStyle = pc(p, "rgba(30,30,30,0.35)", "rgba(80,100,140,0.18)"); k.lineWidth = 0.6; k.beginPath(); for (let x = ax; x < bx; x += 4) { k.moveTo(x, ay); k.lineTo(x, by); } for (let y = ay; y < by; y += 4) { k.moveTo(ax, y); k.lineTo(bx, y); } k.stroke();
    if (L) { k.fillStyle = "rgba(120,110,90,0.35)"; k.beginPath(); k.ellipse(ax + 40, ay + 50, 18, 10, 0.4, 0, TAU); k.fill(); } // a patch on the torn net
    k.restore(); }
  for (const [x0, x1, y0, y1] of [[wx0 - 0.06, wx0, wy0 - 0.06, wy1 + 0.06], [wx1, wx1 + 0.06, wy0 - 0.06, wy1 + 0.06], [wx0 - 0.06, wx1 + 0.06, wy1, wy1 + 0.06], [wx0 - 0.1, wx1 + 0.1, wy0 - 0.08, wy0]] as [number, number, number, number][]) face(k, p, bw(x0, x1, y0, y1), "#8a6a44", "#0a1020", 1.2);
  // sill items: dish soap bottle, sponge, a little potted pandan
  can3(k, p, KJ, -0.55, wy0, KZB - 0.05, 0.035, 0.18, "#5a9a6a", "#0c1828", "#e8e0d0"); box3(k, p, KJ, -0.4, -0.28, wy0, wy0 + 0.04, KZB - 0.1, KZB - 0.02, ["#d8c050", "#141c2c"], ["#c8a040", "#101828"], ["#b09030", "#0e1626"]);
  { const pp = can3(k, p, KJ, 0.12, wy0, KZB - 0.06, 0.06, 0.08, "#a05a3a", "#140e1c"); k.fillStyle = pc(p, "#4a6a30", "#08101e"); for (let i = 0; i < 9; i++) { const a = -Math.PI / 2 + (i / 8 - 0.5) * 2.2; k.beginPath(); k.ellipse(pp.x + Math.cos(a) * 14, pp.yt - 4 + Math.sin(a) * 18, 3, 14, a + Math.PI / 2, 0, TAU); k.fill(); } }
  // fluorescent tube fixture (glow drawn live)
  face(k, p, bw(-0.55, 0.55, 2.38, 2.48), "#e8e4d8", "#1a2236", 1.2);
  // shelf above the back counter (left of the window): enamel pots, Milo tin, jars, cups hanging on hooks under it
  box3(k, p, KJ, KX0, -0.8, 1.6, 1.64, 4.95, KZB, ["#8a6a44", "#0b1222"], ["#7a5a3a", "#0a1020"], ["#6a4a30", "#080e1c"]);
  can3(k, p, KJ, -1.45, 1.64, 5.07, 0.1, 0.14, "#e8e4dc", "#141e34", "#e8e4dc", { band: "#3a6a9a", knob: true }); // enamel pot (blue rim)
  can3(k, p, KJ, -1.22, 1.64, 5.07, 0.065, 0.16, "#3a7a3a", "#0c1828", "#b8b0a0", { band: "#d8c890" }); // Milo tin (green)
  can3(k, p, KJ, -1.06, 1.64, 5.07, 0.05, 0.12, "#e8e0c8", "#141c30", "#c84a3a"); can3(k, p, KJ, -0.94, 1.64, 5.07, 0.05, 0.1, "#e8e0c8", "#141c30", "#3a5aa0"); // sugar + salt jars
  for (let i = 0; i < 4; i++) { const [hx, hy] = P(-1.5 + i * 0.17, 1.58, 5.1); k.strokeStyle = pc(p, "#3a2a1a", "#04070e"); k.lineWidth = 1; k.beginPath(); k.moveTo(hx, hy); k.lineTo(hx, hy + 6); k.stroke(); can3(k, p, KJ, -1.5 + i * 0.17, 1.44, 5.1, 0.04, 0.09, ["#e8e0d0", "#c85a4a", "#e8e0d0", "#5a8aa0"][i], "#141c30"); } // mugs on hooks
  // back counter (Z 4.6..5.2, X -1.6..0.55): curtain skirt, sink + tap, dish rack with plates + cups, rice cooker, kettle, thermos
  box3(k, p, KJ, KX0, 0.55, 0, CTR, 4.6, KZB, ["#b8b4a8", "#121a2e"], ["#8a6a44", "#0b1222"], ["#7a5a3a", "#0a1020"], 0.4);
  { const pts = [P(-1.0, 0.05, 4.6), P(0.5, 0.05, 4.6), P(0.5, CTR - 0.06, 4.6), P(-1.0, CTR - 0.06, 4.6)]; face(k, p, pts, "#a8705a", "#120e1c", 1.2); if (L) { k.strokeStyle = "rgba(60,20,10,0.45)"; k.lineWidth = 1.2; for (let i = 1; i < 16; i++) { const a = P(-1.0 + i * 0.094, CTR - 0.06, 4.6), b = P(-1.0 + i * 0.094 + 0.02, 0.05, 4.6); k.beginPath(); k.moveTo(a[0], a[1]); k.lineTo(b[0], b[1]); k.stroke(); } for (let i = 0; i < 20; i++) { const [x, y] = P(-0.98 + hash(i * 2.3) * 1.45, 0.15 + hash(i * 4.7) * 0.6, 4.6); k.fillStyle = "rgba(250,230,190,0.6)"; k.beginPath(); k.arc(x, y, 2.5, 0, TAU); k.fill(); } } } // batik curtain with flowers
  face(k, p, [P(-0.62, CTR + 0.001, 4.68), P(-0.08, CTR + 0.001, 4.68), P(-0.08, CTR + 0.001, 5.08), P(-0.62, CTR + 0.001, 5.08)], "#9aa0a4", "#1a2438", 1.4); face(k, p, [P(-0.56, CTR + 0.002, 4.73), P(-0.14, CTR + 0.002, 4.73), P(-0.14, CTR + 0.002, 5.03), P(-0.56, CTR + 0.002, 5.03)], "#5a6266", "#060a14", 1); // sink
  { const a = P(-0.35, CTR, 5.12), b = P(-0.35, CTR + 0.28, 5.12), cc = P(-0.35, CTR + 0.28, 4.92); k.strokeStyle = pc(p, "#b8bcc0", "#2a3450"); k.lineWidth = 5; k.beginPath(); k.moveTo(a[0], a[1]); k.lineTo(b[0], b[1]); k.lineTo(cc[0], cc[1] + 6); k.stroke(); } // tap
  for (let i = 0; i < 7; i++) { const X = -1.5 + i * 0.07; const [x, y] = P(X, CTR + 0.02, 4.9), s = KS(4.9); k.fillStyle = pc(p, i % 3 === 1 ? "#d8e4e8" : "#f0ece0", "#16203a"); k.beginPath(); k.ellipse(x, y - 0.11 * s, 0.015 * s, 0.11 * s, 0, 0, TAU); k.fill(); if (L) { k.strokeStyle = p.ink; k.lineWidth = 1; k.stroke(); } } // plates in the rack
  { const a = P(-1.55, CTR, 4.82), b = P(-1.0, CTR, 4.82), s = KS(4.82); k.strokeStyle = pc(p, "#7a8a96", "#1a2438"); k.lineWidth = 1.5; k.strokeRect(a[0], a[1] - 0.16 * s, b[0] - a[0], 0.16 * s); for (let i = 0; i < 9; i++) { k.beginPath(); k.moveTo(a[0] + (i * (b[0] - a[0])) / 8, a[1]); k.lineTo(a[0] + (i * (b[0] - a[0])) / 8, a[1] - 0.16 * s); k.stroke(); } }
  for (let i = 0; i < 3; i++) can3(k, p, KJ, -1.15 + i * 0.07, CTR, 4.7, 0.03, 0.08, ["#e8e0d0", "#d8c050", "#e8e0d0"][i], "#141c30"); // cups upside-down drying
  can3(k, p, KJ, 0.22, CTR, 4.9, 0.13, 0.2, "#e8e4dc", "#16203a", "#d8d4cc", { knob: true }); // rice cooker (light live)
  can3(k, p, KJ, 0.45, CTR, 4.95, 0.06, 0.26, "#c84a3a", "#140e1c", "#c84a3a"); // thermos
  can3(k, p, KJ, -0.85, CTR, 4.95, 0.08, 0.13, "#b8bcc0", "#1a2438", "#b8bcc0", { knob: true }); // kettle
  // calendar (no text: picture + date grid) + wall clock over the door (hands live) + light switch + nail with plastic bags
  face(k, p, bw(0.34, 0.56, 1.2, 1.85), "#efe8d8", "#141c30", 1.2); face(k, p, bw(0.36, 0.54, 1.6, 1.82), "#5a8aa0", "#0c1424", 0);
  if (L) { const s = KS(KZB); k.fillStyle = "rgba(40,30,20,0.6)"; for (let r = 0; r < 5; r++) for (let q = 0; q < 7; q++) { const [x, y] = P(0.37 + q * 0.025, 1.55 - r * 0.06, KZB); k.fillRect(x, y, 0.012 * s, 0.012 * s); } k.fillStyle = "rgba(190,40,30,0.8)"; const [x, y] = P(0.37, 1.55, KZB); k.fillRect(x, y, 0.012 * s, 0.012 * s); }
  { const [x, y] = P(1.0, 2.36, KZB), r = 0.17 * KS(KZB); k.fillStyle = pc(p, "#5a3a22", "#080c18"); k.beginPath(); k.arc(x, y, r * 1.14, 0, TAU); k.fill(); k.fillStyle = pc(p, "#f4eee0", "#1a2238"); k.beginPath(); k.arc(x, y, r, 0, TAU); k.fill();
    k.fillStyle = pc(p, "#1a120c", "#04070e"); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; k.fillRect(x + Math.sin(a) * r * 0.82 - 1.2, y - Math.cos(a) * r * 0.82 - 1.2, i % 3 ? 2.4 : 4, i % 3 ? 2.4 : 4); } }
  face(k, p, bw(-0.95, -0.85, 1.42, 1.55), "#efe8d8", "#141c30", 1); { const [x, y] = P(0.7 - 0.2, 1.95, KZB); k.fillStyle = pc(p, "#d8d0c0", "#141c30"); k.beginPath(); k.moveTo(x, y); k.lineTo(x - 8, y + 30); k.lineTo(x + 10, y + 34); k.closePath(); k.fill(); k.fillStyle = pc(p, "#c84a3a", "#140e1c"); k.beginPath(); k.moveTo(x + 2, y + 4); k.lineTo(x + 8, y + 26); k.lineTo(x + 18, y + 24); k.closePath(); k.fill(); } // bags on a nail
  // floor: 30 cm tiles (cream/terracotta), grout, wear, a crack
  for (let i = 0; i < 14; i++) for (let jz = 0; jz < 14; jz++) { const X = KX0 + i * 0.3, Z = KZN + jz * 0.3; if (Z >= KZB) continue; const odd = (i + jz) % 2; face(k, p, [P(X, 0, Z), P(X + 0.3, 0, Z), P(X + 0.3, 0, Math.min(KZB, Z + 0.3)), P(X, 0, Math.min(KZB, Z + 0.3))], odd ? "#c8a888" : "#ddd0b8", odd ? "#0d1424" : "#111a2c", 0); }
  k.strokeStyle = pc(p, "rgba(60,40,24,0.5)", "rgba(0,0,0,0.45)"); k.lineWidth = 1; k.beginPath(); for (let i = 0; i <= 14; i++) line(k, P(KX0 + i * 0.3, 0, KZN), P(KX0 + i * 0.3, 0, KZB)); for (let jz = 0; jz <= 14; jz++) { const Z = KZN + jz * 0.3; if (Z <= KZB) line(k, P(KX0, 0, Z), P(KX1, 0, Z)); } k.stroke();
  if (L) { const g = k.createRadialGradient(...P(-0.6, 0, 3.4), 10, ...P(-0.6, 0, 3.4), 220); g.addColorStop(0, "rgba(90,60,30,0.25)"); g.addColorStop(1, "rgba(90,60,30,0)"); k.fillStyle = g; k.fillRect(0, 900, 800, 800); k.strokeStyle = "rgba(40,26,14,0.6)"; k.beginPath(); const a = P(0.4, 0, 2.2); k.moveTo(a[0], a[1]); k.lineTo(a[0] + 40, a[1] + 30); k.lineTo(a[0] + 55, a[1] + 80); k.stroke(); }
  // LEFT COUNTER (X -1.6..-1.0, Z 1.0..4.6): curtain skirt with the gas tong behind an opening, stove + pot, board with onions/shallots/chilli/garlic + knife, dried fish, egg-shell bowl, oil bottle, soy sauce
  { const T = (Z: number, Y: number) => P(-1.0, Y, Z);
    face(k, p, [P(KX0, CTR, KZN), P(-1.0, CTR, KZN), P(-1.0, CTR, 4.6), P(KX0, CTR, 4.6)], "#c8c0b0", "#121a2e", 1.4); // top (tiled)
    k.strokeStyle = pc(p, "rgba(90,80,60,0.4)", "rgba(0,0,0,0.3)"); k.lineWidth = 1; k.beginPath(); for (let Z = KZN; Z < 4.6; Z += 0.15) line(k, P(KX0, CTR, Z), P(-1.0, CTR, Z)); k.stroke();
    face(k, p, [T(KZN, 0), T(4.6, 0), T(4.6, CTR), T(KZN, CTR)], "#8a6a44", "#0b1222", 1.4, 0.5, 1.2); // carcass
    face(k, p, [T(KZN, CTR - 0.06), T(2.55, CTR - 0.06), T(2.55, 0.05), T(KZN, 0.05)], "#5a7a8a", "#0a1222", 1.2); // curtain near part (checked)
    if (L) { k.strokeStyle = "rgba(30,40,50,0.4)"; k.lineWidth = 1.5; for (let Z = KZN; Z < 2.55; Z += 0.08) { k.beginPath(); line(k, T(Z, CTR - 0.06), T(Z, 0.05)); k.stroke(); } }
    face(k, p, [T(3.45, CTR - 0.06), T(4.6, CTR - 0.06), T(4.6, 0.05), T(3.45, 0.05)], "#5a7a8a", "#0a1222", 1.2);
    face(k, p, [T(2.55, CTR - 0.06), T(3.45, CTR - 0.06), T(3.45, 0.02), T(2.55, 0.02)], "#1a140e", "#020408", 0); // dark opening: the tong gas
    { const [x, y] = T(3.0, 0.02), s = KS(3.0); k.fillStyle = pc(p, "#8a3426", "#100a14"); k.beginPath(); k.roundRect(x - 0.27 * s, y - 0.58 * s, 0.28 * s, 0.58 * s, 0.09 * s); k.fill(); k.fillRect(x - 0.2 * s, y - 0.62 * s, 0.14 * s, 0.06 * s); if (L) { k.strokeStyle = p.ink; k.lineWidth = 1.4; k.stroke(); k.strokeStyle = "rgba(255,230,200,0.5)"; k.beginPath(); k.moveTo(x - 0.2 * s, y - 0.5 * s); k.lineTo(x - 0.2 * s, y - 0.1 * s); k.stroke(); }
      k.strokeStyle = pc(p, "#2a2420", "#04070e"); k.lineWidth = 3; k.beginPath(); k.moveTo(x - 0.13 * s, y - 0.64 * s); k.quadraticCurveTo(x + 0.05 * s, y - 0.7 * s, x - 0.02 * s, y - 0.86 * s); k.stroke(); } // tong gas + regulator hose
    // stove (2 burners, enamel top) X -1.5..-1.05, Z 2.55..3.35
    box3(k, p, KJ, -1.52, -1.03, CTR, CTR + 0.08, 2.55, 3.35, ["#3a3a3a", "#06090f"], ["#d8d4cc", "#161e32"], ["#b8b4ac", "#141c30"]);
    for (const Z of [2.9, 3.2]) { const [x, y] = P(-1.28, CTR + 0.081, Z), s = KS(Z); k.strokeStyle = pc(p, "#1a1a1a", "#020408"); k.lineWidth = 2; k.beginPath(); k.ellipse(x, y, 0.1 * s, 0.02 * s, 0, 0, TAU); k.stroke(); }
    for (let i = 0; i < 2; i++) { const [x, y] = P(-1.03, CTR + 0.04, 2.75 + i * 0.4); k.fillStyle = pc(p, "#1a1a1a", "#020408"); k.beginPath(); k.arc(x, y, 5, 0, TAU); k.fill(); } // knobs
    can3(k, p, KJ, -1.3, CTR + 0.08, 3.22, 0.11, 0.13, "#c8ccd0", "#18223a", "#b8bcc0", { knob: true }); // pot on the back burner
    // board + ingredients
    face(k, p, [P(-1.5, CTR + 0.02, 3.85), P(-1.06, CTR + 0.02, 3.85), P(-1.06, CTR + 0.02, 4.35), P(-1.5, CTR + 0.02, 4.35)], "#c89a5a", "#121a2c", 1.2); box3(k, p, KJ, -1.5, -1.06, CTR, CTR + 0.02, 3.85, 4.35, ["#c89a5a", "#121a2c"], ["#a87a42", "#0e1626"], ["#987038", "#0c1424"]);
    for (let i = 0; i < 5; i++) { const [x, y] = P(-1.42 + 0.06 * i, CTR + 0.02, 3.95 + 0.04 * (i % 2)), s = KS(4); k.fillStyle = pc(p, "#b05a6a", "#140e1c"); k.beginPath(); k.ellipse(x, y - 0.015 * s, 0.022 * s, 0.016 * s, 0, 0, TAU); k.fill(); if (L) { k.strokeStyle = p.ink; k.lineWidth = 0.8; k.stroke(); } } // shallots
    for (let i = 0; i < 3; i++) { const [x, y] = P(-1.2 + 0.05 * i, CTR + 0.025, 4.15), s = KS(4.15); k.save(); k.translate(x, y); k.rotate(-0.3 + 0.2 * i); k.fillStyle = pc(p, "#c8302a", "#160c18"); k.beginPath(); k.ellipse(0, 0, 0.05 * s, 0.009 * s, 0, 0, TAU); k.fill(); k.fillStyle = pc(p, "#4a6a2a", "#08101e"); k.fillRect(0.045 * s, -1, 4, 2); k.restore(); } // red chillies
    { const [x, y] = P(-1.3, CTR + 0.03, 4.25), s = KS(4.25); k.fillStyle = pc(p, "#ece4cc", "#18203a"); k.beginPath(); k.arc(x, y - 0.02 * s, 0.03 * s, 0, TAU); k.fill(); k.fillStyle = pc(p, "#d8c8a8", "#141c30"); k.beginPath(); k.ellipse(x + 0.05 * s, y - 0.025 * s, 0.035 * s, 0.03 * s, 0, 0, TAU); k.fill(); if (L) { k.strokeStyle = p.ink; k.lineWidth = 0.8; k.stroke(); } } // garlic + an onion
    { const a = P(-1.38, CTR + 0.03, 4.05), b = P(-1.12, CTR + 0.03, 3.98); k.strokeStyle = pc(p, "#d8dce0", "#2a3450"); k.lineWidth = 4; k.beginPath(); k.moveTo(a[0], a[1]); k.lineTo(b[0], b[1]); k.stroke(); k.strokeStyle = pc(p, "#3a2a1a", "#04070e"); k.lineWidth = 5; k.beginPath(); k.moveTo(b[0], b[1]); k.lineTo(b[0] + 18, b[1] - 3); k.stroke(); } // knife
    { const pl = can3(k, p, KJ, -1.3, CTR, 4.5, 0.11, 0.015, "#f0ece0", "#16203a"); k.fillStyle = pc(p, "#a07a4a", "#100e18"); for (let i = 0; i < 5; i++) { k.save(); k.translate(pl.x - pl.rw * 0.6 + i * pl.rw * 0.3, pl.yt - 1); k.rotate(-0.2 + 0.1 * i); k.beginPath(); k.ellipse(0, 0, pl.rw * 0.28, 3, 0, 0, TAU); k.fill(); k.restore(); } } // ikan kering on a plate
    { const bwl = can3(k, p, KJ, -1.22, CTR, 2.42, 0.07, 0.05, "#f0ece0", "#16203a"); k.fillStyle = pc(p, "#f4ecd8", "#20283e"); for (let i = 0; i < 3; i++) { k.beginPath(); k.arc(bwl.x - 6 + i * 6, bwl.yt - 2, 4, Math.PI, TAU); k.fill(); } } // bowl with the last egg's shells
    can3(k, p, KJ, -1.5, CTR, 2.35, 0.04, 0.26, "#d8b850", "#141c2c", "#c84a3a"); can3(k, p, KJ, -1.42, CTR, 2.3, 0.028, 0.2, "#3a2a1e", "#04070e", "#c84a3a"); // cooking oil + kicap bottles
    can3(k, p, KJ, -1.33, CTR, 4.25 - 0.05, 0.11, 0.18, "#e0d8c8", "#141c30", "#c8402e", { knob: true }); // rice cooker (old, left counter end)
  }
  // utensil rail on the left wall: senduk, sudip, sieve, a towel (kain lap)
  { const a = P(KX0, 1.75, 2.7), b = P(KX0, 1.75, 4.0); k.strokeStyle = pc(p, "#8a8a8a", "#1a2236"); k.lineWidth = 3; k.beginPath(); k.moveTo(a[0], a[1]); k.lineTo(b[0], b[1]); k.stroke();
    for (let i = 0; i < 5; i++) { const Z = 2.85 + i * 0.27, [x, y] = P(KX0, 1.75, Z), s = KS(Z); k.strokeStyle = pc(p, "#3a2a1a", "#04070e"); k.lineWidth = 0.025 * s; k.beginPath(); k.moveTo(x, y); k.lineTo(x, y + 0.3 * s); k.stroke(); k.fillStyle = pc(p, i % 2 ? "#b8bcc0" : "#7a5a3a", "#1a2236"); k.beginPath(); k.ellipse(x, y + 0.34 * s, 0.03 * s, 0.05 * s, 0, 0, TAU); k.fill(); }
    k.fillStyle = pc(p, "#d8c8a0", "#141c30"); path(k, [P(KX0 + 0.01, 1.4, 1.4), P(KX0 + 0.01, 1.4, 1.75), P(KX0 + 0.01, 1.0, 1.72), P(KX0 + 0.01, 1.0, 1.43)]); k.fill(); }
  // floor props: tempayan + gayung, rattan basket with onions/potatoes, broom + dustpan, slippers at the door, a plastic stool, bin, doormat
  can3(k, p, KJ, 0.62, 0, 4.85, 0.2, 0.5, "#8a4a2a", "#120e1c", "#3a2a22"); { const [x, y] = P(0.62, 0.5, 4.85), s = KS(4.85); k.fillStyle = pc(p, "#d8a040", "#141c2c"); k.beginPath(); k.ellipse(x + 0.05 * s, y - 0.02 * s, 0.07 * s, 0.03 * s, 0, 0, TAU); k.fill(); k.strokeStyle = k.fillStyle as string; k.lineWidth = 3; k.beginPath(); k.moveTo(x + 0.1 * s, y - 0.02 * s); k.lineTo(x + 0.22 * s, y - 0.06 * s); k.stroke(); }
  { const bk = can3(k, p, KJ, -0.75, 0, 4.25, 0.17, 0.2, "#b08850", "#121a2c"); if (L) { k.strokeStyle = "rgba(70,40,20,0.6)"; k.lineWidth = 1; for (let i = 0; i < 8; i++) { k.beginPath(); k.moveTo(bk.x - bk.rw + i * bk.rw / 4, bk.yt); k.lineTo(bk.x - bk.rw + i * bk.rw / 4, bk.y); k.stroke(); } } k.fillStyle = pc(p, "#b07a5a", "#140e1c"); for (let i = 0; i < 6; i++) { k.beginPath(); k.arc(bk.x - bk.rw * 0.6 + i * bk.rw * 0.24, bk.yt - 3 + (i % 2) * 3, bk.rw * 0.18, 0, TAU); k.fill(); } }
  { const [x, y] = P(-1.0, 0, 4.45), s = KS(4.45); k.strokeStyle = pc(p, "#c8a868", "#141c30"); k.lineWidth = 1.2; for (let i = 0; i < 26; i++) { k.beginPath(); k.moveTo(x - 0.02 * s + i * 0.6, y - 1.1 * s); k.lineTo(x - 0.12 * s + i * 1.6, y); k.stroke(); } k.strokeStyle = pc(p, "#7a3a2a", "#100c18"); k.lineWidth = 4; k.beginPath(); k.moveTo(x - 0.01 * s, y - 1.12 * s); k.lineTo(x + 0.01 * s, y - 0.75 * s); k.stroke(); } // penyapu lidi leaning on the counter end
  { const [x, y] = P(-0.4, 0, 4.4), s = KS(4.4); k.fillStyle = pc(p, "#3a6a9a", "#0c1428"); k.beginPath(); k.moveTo(x - 0.12 * s, y); k.lineTo(x + 0.12 * s, y); k.lineTo(x + 0.1 * s, y - 0.04 * s); k.lineTo(x - 0.1 * s, y - 0.04 * s); k.fill(); k.fillRect(x - 0.015 * s, y - 0.25 * s, 0.03 * s, 0.22 * s); } // dustpan
  for (const o of [0, 0.13]) { const [x, y] = P(1.0 + o, 0, 5.0 - o * 0.4), s = KS(5); k.fillStyle = pc(p, "#3a5a8a", "#0a1226"); k.beginPath(); k.ellipse(x, y, 0.05 * s, 0.014 * s, 0.1, 0, TAU); k.fill(); k.strokeStyle = pc(p, "#1a2a4a", "#04070e"); k.lineWidth = 2; k.beginPath(); k.arc(x + 0.01 * s, y - 0.005 * s, 0.02 * s, Math.PI, TAU); k.stroke(); } // selipar
  face(k, p, flr(0.62, 1.38, 4.7, 5.15, 0.003), "#9a6a4a", "#0e1424", 1.2, 0.6, 0.2); // doormat
  box3(k, p, KJ, 0.0, 0.32, 0, 0.32, 4.1, 4.4, ["#c84a3a", "#140e1c"], ["#b8402e", "#120c18"], ["#a8382a", "#100a16"]); // plastic stool
  can3(k, p, KJ, 1.95, 0, 4.0, 0.16, 0.38, "#4a7a5a", "#0a1626", "#3a6a4a"); // bin
}
/** egg tray: 5x6 empty cups. (x,y) centre, w = width px, tilt 0 (flat on the counter, seen at the eye angle) .. 1 (lifted toward the viewer) */
function eggTray(c: C2, p: Pal, x: number, y: number, w: number, tilt: number, rot = 0) {
  const fy = lerp(0.22, 0.75, tilt); c.save(); c.translate(x, y); c.rotate(rot);
  const hw = w / 2, hh = (w / 2) * fy; c.fillStyle = pc(p, "#d8d0c0", "#1a2238"); c.beginPath(); c.rect(-hw, -hh, 2 * hw, 2 * hh); c.fill();
  if (tilt < 0.5) { c.fillStyle = pc(p, "#b8b0a0", "#141c30"); c.fillRect(-hw, hh, 2 * hw, Math.max(2, w * 0.05)); }
  for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) { const cx = -hw + (i + 0.5) * (2 * hw / 6), cy = -hh + (j + 0.5) * (2 * hh / 5); c.fillStyle = pc(p, "#a8a090", "#0e1626"); c.beginPath(); c.ellipse(cx, cy, hw / 7, hh / 6.2, 0, 0, TAU); c.fill(); c.fillStyle = pc(p, "#e8e2d4", "#202a44"); c.beginPath(); c.ellipse(cx - hw / 40, cy - hh / 30, hw / 14, hh / 13, 0, 0, TAU); c.fill(); }
  if (lit(p)) { c.strokeStyle = p.ink; c.lineWidth = 1.4; c.strokeRect(-hw, -hh, 2 * hw, 2 * hh); }
  c.restore();
}
/** sudip (spatula) from a grip point to the blade in the wok */
function sudip(c: C2, p: Pal, a: P2, b: P2, s: number) {
  c.strokeStyle = pc(p, "#5a3a22", "#060a14"); c.lineWidth = 0.022 * s; c.lineCap = "round"; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(lerp(a[0], b[0], 0.6), lerp(a[1], b[1], 0.6)); c.stroke();
  c.strokeStyle = pc(p, "#b8bcc0", "#1a2438"); c.lineWidth = 0.01 * s; c.beginPath(); c.moveTo(lerp(a[0], b[0], 0.6), lerp(a[1], b[1], 0.6)); c.lineTo(b[0], b[1]); c.stroke();
  c.fillStyle = pc(p, "#c8ccd0", "#1e2840"); const an = Math.atan2(b[1] - a[1], b[0] - a[0]); c.save(); c.translate(b[0], b[1]); c.rotate(an); c.fillRect(-0.02 * s, -0.04 * s, 0.07 * s, 0.08 * s); c.restore();
}
/** Mak's schedule in the kitchen: turn (0 = facing the stove, 1 = facing the doorway), tray state, gesture */
function makK(t: number) {
  const turnA = settle(t, SURUH - 0.15, SURUH + 0.65, 0, 1, 0.02) - settle(t, KB - 2.2, KB - 1.4, 0, 1, 0.02);
  const lift = settle(t, TAK + 0.05, TAK + 0.8, 0, 1, 0.04) * (1 - settle(t, KB - 1.55, KB - 1.05, 0, 1, 0.02));
  const call = settle(t, SURUH + 0.5, SURUH + 1.0, 0, 1, 0.05) * (1 - move(t, UMUR + 0.1, UMUR + 0.8, 0, 1));
  return { turn: turnA, lift, call, cooking: t < TAK + 0.2 || t > KB - 1.3 };
}
const KMAK: { J: Joints | null } = { J: null };
function kitchenShot(): Shot {
  return {
    name: "kitchen", a: KA, b: KB, dust: 0.5,
    draw: (c, p, u, t, L) => {
      const S = makK(t), sizz = win(t, MASAK - 0.3, UMUR + 0.7, 0.5);
      L(1);
      // living room behind the doorway (clipped), TV glow, fan, the teen on the mat with the remote
      c.save(); path(c, bw(KD0, KD1, 0, KDH)); c.clip();
      cached(c, p, "h7_k_living", 700, 500, 420, 700, 0.7, (k) => kLiving(k, p));
      { const fl = 0.75 + 0.15 * Math.sin(t * 2.3) + 0.1 * Math.sin(t * 5.1 + 1); const sc = [K(1.95, 0.55, 7.5), K(1.95, 0.55, 7.95), K(1.95, 0.9, 7.95), K(1.95, 0.9, 7.5)]; path(c, sc); c.fillStyle = `rgba(${lit(p) ? "200,225,255" : "120,150,210"},${0.9 * fl})`; c.fill(); glowDot(c, K(1.95, 0.72, 7.7)[0], K(1.95, 0.72, 7.7)[1], 90, 0.35 * fl, "170,200,255"); }
      { const [fx, fy] = K(1.0, 0, 8.7), s = KS(8.7); c.fillStyle = pc(p, "#d8d4cc", "#16203a"); c.fillRect(fx - 0.015 * s, fy - 1.0 * s, 0.03 * s, 1.0 * s); c.beginPath(); c.ellipse(fx, fy, 0.14 * s, 0.03 * s, 0, 0, TAU); c.fill(); const hx = fx, hy = fy - 1.1 * s; c.strokeStyle = pc(p, "#d8d4cc", "#16203a"); c.lineWidth = 1.5; c.beginPath(); c.arc(hx, hy, 0.18 * s, 0, TAU); c.stroke();
        c.fillStyle = pc(p, "rgba(200,196,186,0.55)", "rgba(30,40,64,0.6)"); for (let b = 0; b < 3; b++) { const a = t * 9 + (b * TAU) / 3; c.beginPath(); c.ellipse(hx + Math.cos(a) * 0.09 * s, hy + Math.sin(a) * 0.09 * s, 0.08 * s, 0.035 * s, a, 0, TAU); c.fill(); } }
      { const [x, y] = K(...TEENK), Ht = 1.6 * KS(TEENK[2]), lift2 = settle(t, SURUH + 0.9, SURUH + 1.5, 0, 1, 0.05) * (1 - move(t, UMUR, UMUR + 1, 0, 1));
        adik(c, p, x, y, Ht, p.fig, { dir: 1, posture: "cross", gripF: "phone", holdAngF: 1.9, reachB: [x - 0.16 * Ht, y - 0.03 * Ht], gripB: "open", head: 0.02 - 0.12 * lift2, idle: { t, seed: 2, amount: 0.7 } }, { t, helmet: "none" }); }
      c.restore();
      // the kitchen room (static)
      cached(c, p, "h7_k_room", -120, -120, 1320, 2160, 0.6, (k) => kRoom(k, p));
      // tube glow + moths + the cicak creeping toward one
      { const [a, b] = [K(-0.55, 2.43, KZB), K(0.55, 2.43, KZB)]; c.strokeStyle = lit(p) ? "rgba(255,252,240,1)" : "rgba(230,236,255,0.95)"; c.lineWidth = 8; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); glowDot(c, (a[0] + b[0]) / 2, a[1], 260, lit(p) ? 0.35 : 0.3, "255,246,220");
        for (let m = 0; m < 6; m++) { const ang = t * (0.9 + 0.25 * m) + m * 1.7, mx = (a[0] + b[0]) / 2 + Math.cos(ang) * (60 + 18 * m), my = a[1] + 18 + Math.sin(ang * 1.4) * 26; moth(c, p, mx, my, 5, 0.5 + 0.5 * Math.sin(t * 22 + m * 2), Math.sin(ang) * 0.6); }
        const cq = move(t, KA + 1, KB - 1, 0, 1); cicak(c, p, lerp(b[0] + 60, b[0] + 5, cq), a[1] - 30 + 20 * Math.sin(cq * 3), 30, lerp(Math.PI, Math.PI + 0.4, cq), t); }
      // ants: a line along the back counter edge to a sugar spill, and up the counter leg
      { const a = K(-1.55, CTR + 0.002, 4.62), b = K(0.3, CTR + 0.002, 4.62); c.fillStyle = pc(p, "#1a0e08", "#020408"); for (let i = 0; i < 26; i++) { const q = ((i / 26) + (t - KA) * 0.02) % 1; c.fillRect(lerp(a[0], b[0], q), lerp(a[1], b[1], q) + 1.5 * Math.sin(i * 2.1), 2.4, 1.6); } c.fillStyle = pc(p, "rgba(250,246,236,0.9)", "rgba(80,90,120,0.6)"); c.beginPath(); c.ellipse(b[0] + 10, b[1] - 2, 12, 2.5, 0, 0, TAU); c.fill(); }
      // clock hands (7.30-ish, second hand sweeping), calendar page lifting in the fan draught, door curtain swaying
      { const [x, y] = K(1.0, 2.36, KZB), r = 0.17 * KS(KZB), mins = 28 + (t - KA) / 60, hr = 7 + mins / 60, sec = (t * 6) % 60; c.strokeStyle = pc(p, "#1a120c", "#04070e"); c.lineCap = "round";
        c.lineWidth = 3.4; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.sin((hr / 12) * TAU) * r * 0.5, y - Math.cos((hr / 12) * TAU) * r * 0.5); c.stroke(); c.lineWidth = 2.2; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.sin((mins / 60) * TAU) * r * 0.78, y - Math.cos((mins / 60) * TAU) * r * 0.78); c.stroke();
        c.strokeStyle = pc(p, "#a02a1a", "#200c14"); c.lineWidth = 1; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.sin((Math.floor(sec) / 60) * TAU) * r * 0.85, y - Math.cos((Math.floor(sec) / 60) * TAU) * r * 0.85); c.stroke(); }
      { const pg = 0.5 + 0.5 * Math.sin(t * 1.1); const [x, y] = K(0.34, 1.2, KZB), [x2] = K(0.56, 1.2, KZB); c.fillStyle = pc(p, "#e8e0cc", "#141c30"); c.beginPath(); c.moveTo(x, y); c.lineTo(x2, y); c.lineTo(x2 + 2, y + 6 + 6 * pg); c.lineTo(x + 3, y + 3 + 4 * pg); c.closePath(); c.fill(); }
      { const br = 0.5 + 0.5 * Math.sin(t * 0.7), a = K(KD0 - 0.02, KDH - 0.05, KZB - 0.03), b = K(KD0 + 0.32, KDH - 0.05, KZB - 0.03), bot = K(KD0, 0.25, KZB - 0.03)[1]; c.fillStyle = pc(p, "#b8605a", "#160e1c"); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.quadraticCurveTo(b[0] + 10 * br, (a[1] + bot) / 2, b[0] - 6 + 14 * br, bot); c.lineTo(a[0] + 4 * br, bot + 4); c.closePath(); c.fill();
        if (lit(p)) { c.strokeStyle = "rgba(60,20,16,0.5)"; c.lineWidth = 1.2; for (let i = 1; i < 6; i++) { const q = i / 6; c.beginPath(); c.moveTo(lerp(a[0], b[0], q), a[1]); c.lineTo(lerp(a[0], b[0] - 6 + 14 * br, q), bot); c.stroke(); } for (let i = 0; i < 14; i++) { c.fillStyle = "rgba(250,220,170,0.7)"; c.beginPath(); c.arc(lerp(a[0], b[0], hash(i * 2.2)) + 6 * br * hash(i), lerp(a[1], bot, hash(i * 3.7)), 3, 0, TAU); c.fill(); } } }
      // rice cooker warm light + tap drip
      { const rc = K(0.22, CTR + 0.1, 4.78); c.fillStyle = "rgba(255,60,40,1)"; c.beginPath(); c.arc(rc[0], rc[1], 3, 0, TAU); c.fill(); glowDot(c, rc[0], rc[1], 16, 0.8, "255,60,40");
        const rc2 = K(-1.33, CTR + 0.1, 4.1); c.fillStyle = "rgba(255,170,60,1)"; c.beginPath(); c.arc(rc2[0], rc2[1], 2.5, 0, TAU); c.fill(); glowDot(c, rc2[0], rc2[1], 12, 0.7, "255,170,60");
        const tp = K(-0.35, CTR + 0.26, 4.92), q = ((t - KA) / 1.7) % 1; c.fillStyle = pc(p, "rgba(220,235,245,0.9)", "rgba(150,170,210,0.7)"); if (q < 0.7) { c.beginPath(); c.ellipse(tp[0], tp[1] + 6 + 2 * Math.sin(q * 9), 2, 2 + 3 * q, 0, 0, TAU); c.fill(); } else { c.beginPath(); c.ellipse(tp[0], tp[1] + 6 + (q - 0.7) * 140, 1.6, 4, 0, 0, TAU); c.fill(); } }
      // a cat asleep on the plastic stool, tail tip flicking
      { const [x, y] = K(0.16, 0.32, 4.25), s = KS(4.25); c.fillStyle = pc(p, "#c8a070", "#121a2e"); c.beginPath(); c.ellipse(x, y - 0.07 * s, 0.17 * s, 0.08 * s, 0, 0, TAU); c.fill(); c.beginPath(); c.arc(x + 0.13 * s, y - 0.1 * s, 0.055 * s, 0, TAU); c.fill(); c.beginPath(); c.moveTo(x + 0.11 * s, y - 0.15 * s); c.lineTo(x + 0.12 * s, y - 0.2 * s); c.lineTo(x + 0.15 * s, y - 0.15 * s); c.fill();
        c.strokeStyle = c.fillStyle as string; c.lineWidth = 0.025 * s; c.beginPath(); c.moveTo(x - 0.16 * s, y - 0.04 * s); c.quadraticCurveTo(x - 0.2 * s, y + 0.06 * s, x - 0.12 * s + 0.03 * s * Math.sin(t * 2.2) * Math.pow(Math.max(0, Math.sin(t * 0.6)), 3), y + 0.08 * s); c.stroke();
        if (lit(p)) { c.strokeStyle = "rgba(90,50,20,0.6)"; c.lineWidth = 1.2; for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(x - 0.1 * s + i * 0.04 * s, y - 0.14 * s); c.lineTo(x - 0.11 * s + i * 0.04 * s, y - 0.04 * s); c.stroke(); } } }
      // stove: blue flame under the wok, the wok (live contents), steam from wok + pot, pot lid lift
      { const wc = K(WOKC[0], WOKC[1], WOKC[2]), s = KS(WOKC[2]), fl = flick(t * 0.5); const fb = K(-1.28, CTR + 0.085, 2.9);
        for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI + 0.1; c.fillStyle = `rgba(${lit(p) ? "120,170,255" : "80,120,230"},${0.7 * fl})`; c.beginPath(); c.ellipse(fb[0] + Math.cos(a) * 0.09 * s, fb[1] - 0.015 * s - Math.sin(a) * 0.012 * s, 2.5, 0.02 * s * (0.8 + 0.3 * Math.sin(t * 7 + i)), 0, 0, TAU); c.fill(); }
        glowDot(c, fb[0], fb[1] - 6, 60, 0.4 * fl, "140,180,255");
        const rw = 0.2 * s, ry = 0.05 * s; c.fillStyle = pc(p, "#1e1c1a", "#03050a"); c.beginPath(); c.ellipse(wc[0], wc[1], rw, ry, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(wc[0], wc[1] + 2, rw * 0.92, rw * 0.45, 0, 0, Math.PI); c.fill(); // wok bowl
        c.strokeStyle = pc(p, "#1e1c1a", "#03050a"); c.lineWidth = 0.022 * s; c.beginPath(); c.moveTo(wc[0] + rw, wc[1]); c.lineTo(wc[0] + rw + 0.16 * s, wc[1] - 0.02 * s); c.stroke(); c.beginPath(); c.arc(wc[0] - rw - 0.02 * s, wc[1], 0.025 * s, 0, TAU); c.stroke(); // handles
        const stir = S.cooking ? t * 5.2 : 0; c.fillStyle = pc(p, "#a8482a", "#140c16"); c.beginPath(); c.ellipse(wc[0], wc[1] + 1, rw * 0.78, ry * 0.62, 0, 0, TAU); c.fill(); // sambal
        for (let i = 0; i < 14; i++) { const a = hash(i * 3.3) * TAU + stir * (0.3 + 0.2 * hash(i)), d = Math.sqrt(hash(i * 5.1)) * 0.7; c.fillStyle = pc(p, i % 3 ? "#e8c8a0" : "#d83a2a", "#1a1424"); c.beginPath(); c.ellipse(wc[0] + Math.cos(a) * rw * d, wc[1] + 1 + Math.sin(a) * ry * d * 0.6, 3.2, 1.6, a, 0, TAU); c.fill(); } // sliced onion + chilli bits
        if (lit(p)) { c.strokeStyle = "rgba(255,240,220,0.5)"; c.lineWidth = 1.5; c.beginPath(); c.ellipse(wc[0], wc[1], rw, ry, 0, Math.PI * 1.1, Math.PI * 1.6); c.stroke(); }
        const stm = 0.45 + 0.55 * sizz; for (let i = 0; i < 14; i++) { const q = ((t - KA) * 0.28 + i / 14) % 1, sx = wc[0] + (hash(i * 2.2) - 0.5) * rw * 1.4 + 28 * q * Math.sin(t * 0.7 + i) - q * 18, sy = wc[1] - 6 - q * 0.75 * s; c.fillStyle = pc(p, `rgba(250,246,236,${0.22 * stm * (1 - q) * Math.min(1, q * 6)})`, `rgba(150,165,200,${0.16 * stm * (1 - q) * Math.min(1, q * 6)})`); c.beginPath(); c.arc(sx, sy, 8 + q * 46, 0, TAU); c.fill(); }
        const pt = K(-1.3, CTR + 0.21, 3.22), lidUp = Math.pow(Math.max(0, Math.sin(t * 2.4)), 12) * 2; c.fillStyle = pc(p, "#b8bcc0", "#18223a"); c.beginPath(); c.ellipse(pt[0], pt[1] - lidUp, 0.11 * KS(3.22), 0.02 * KS(3.22), 0, 0, TAU); c.fill();
        for (let i = 0; i < 6; i++) { const q = ((t - KA) * 0.35 + i / 6) % 1; c.fillStyle = pc(p, `rgba(250,246,236,${0.18 * (1 - q)})`, `rgba(150,165,200,${0.12 * (1 - q)})`); c.beginPath(); c.arc(pt[0] + 0.1 * KS(3.22) + 16 * Math.sin(t + i) * q, pt[1] - 8 - q * 160, 5 + q * 28, 0, TAU); c.fill(); }
        if (!S.cooking) sudip(c, p, [wc[0] + rw * 0.9, wc[1] - 0.18 * s], [wc[0] + rw * 0.2, wc[1] + 2], s); }
      // MAK: stirring (front hand stirs, near hand steadies the wok handle) -> lifts the EMPTY tray -> turns (0.8 s) and calls toward the doorway
      { const [mx, my] = K(MAKP[0], 0, MAKP[2]), Hm = ADULT, wc = K(WOKC[0], WOKC[1], WOKC[2]), s = KS(WOKC[2]);
        const trayK = K(TRAY0[0], TRAY0[1], TRAY0[2]), stirA = t * TAU * 0.85, stirP: P2 = [wc[0] + 0.06 * s + Math.cos(stirA) * 0.05 * s, wc[1] - 0.16 * s + Math.sin(stirA) * 0.015 * s];
        const handle: P2 = [wc[0] + 0.2 * s + 0.15 * s, wc[1] - 0.03 * s], held: P2 = [mx - 0.17 * Hm, my - 0.66 * Hm], heldT: P2 = [mx - 0.2 * Hm, my - 0.72 * Hm];
        const grabQ = settle(t, TAK + 0.0, TAK + 0.35, 0, 1, 0.02), liftQ = S.lift, back = settle(t, KB - 1.6, KB - 1.15, 0, 1, 0.02);
        const reachB: P2 = t < TAK ? handle : liftQ < 0.02 ? [lerp(handle[0], trayK[0] + 0.12 * s, grabQ), lerp(handle[1], trayK[1] - 0.02 * s, grabQ)] : [lerp(trayK[0] + 0.12 * s, lerp(heldT[0], held[0], S.turn), liftQ), lerp(trayK[1] - 0.02 * s, lerp(heldT[1], held[1], S.turn), liftQ)];
        const look = (1 - S.turn) * (t < TAK ? 0.3 : 0.3 + 0.12 * liftQ) + S.turn * (-0.06), jaw = S.call * Math.max(0, Math.sin((t - SURUH) * 7.5)) * 0.7;
        let J: Joints | null = null;
        // warm rim from the tube behind her
        const drawMak = (fill: string, d: 1 | -1, rec: boolean) => {
          const facingDoor = d === 1;
          const pose: SidePose = facingDoor
            ? { dir: 1, head: look, jaw, gripF: S.call > 0.05 ? "beckon" : "relaxed", gt: t, reachF: S.call > 0.05 ? [mx + 0.3 * Hm, my - 0.8 * Hm + 0.02 * Hm * Math.sin(t * 3)] : undefined, reachB: [mx + 0.12 * Hm, my - 0.5 * Hm], gripB: "fist", idle: { t, seed: 4, amount: 0.5 } }
            : { dir: -1, head: look, lean: 0.08, reachF: S.cooking ? stirP : [wc[0] + 0.25 * s, wc[1] - 0.05 * s], gripF: S.cooking ? undefined : "relaxed", gt: t, reachB: liftQ > 0.01 || t >= TAK ? reachB : handle, gripB: "fist", idle: { t, seed: 4, amount: 0.5 } };
          const Jm = mak(c, p, mx, my, Hm, fill, pose, { t, act: S.cooking && !facingDoor ? "cook" : "stand", seed: 4 }); if (rec) J = Jm;
        };
        groundShadow(c, p, mx - 0.05 * Hm, my + 3, 0.2 * Hm, 0.025 * Hm, 0.45);
        c.save(); c.globalAlpha = lit(p) ? 0.55 : 0.35; turned(c, mx, -1, S.turn, (d) => drawMak(pc(p, "#f4d0a0", "#7a6a5a"), d, false)); c.restore(); c.save(); c.translate(1.5, 1.5); turned(c, mx, -1, S.turn, (d) => drawMak(p.fig, d, false)); c.restore();
        turned(c, mx, -1, S.turn, (d) => drawMak(p.fig, d, true));
        KMAK.J = J;
        // the tray: on the counter until she lifts it, in her near hand while held, back on the counter at the end
        const Jx = J as Joints | null;
        if (liftQ > 0.02 && Jx) { const a = handAnchor(Jx, "B"); const sx = Math.max(0.18, Math.abs(Math.cos(Math.PI * S.turn))), ax = mx + (a.x - mx) * (S.turn > 0.02 && S.turn < 0.98 ? sx : 1);
          eggTray(c, p, ax + (S.turn > 0.5 ? 0.02 : -0.04) * Hm, a.y - 0.01 * Hm, 0.21 * Hm * (S.turn > 0.02 && S.turn < 0.98 ? sx : 1), liftQ * (1 - 0.6 * S.turn) * (1 - back), (S.turn > 0.5 ? -0.1 : 0.12) * liftQ); }
        else eggTray(c, p, trayK[0], trayK[1] - 0.01 * s, 0.3 * s, 0); }
      // foreground: the near counter edge + a hanging towel + a glass jar of keropok at the bottom left (blurred), calm below the captions
      fg(c, p, L, () => { c.fillStyle = p.fig; c.beginPath(); c.moveTo(-200, 1560); c.lineTo(80, 1490); c.lineTo(110, 1530); c.lineTo(-200, 1640); c.closePath(); c.fill(); c.beginPath(); c.ellipse(40, 1440, 60, 90, 0, 0, TAU); c.fill(); c.fillRect(1010, 1560, 120, 420); }, 7);
    },
    lights: (u, t) => {
      const wc = K(WOKC[0], WOKC[1], WOKC[2]), fl = 0.75 + 0.15 * Math.sin(t * 2.3) + 0.1 * Math.sin(t * 5.1 + 1), tv = K(1.9, 0.72, 7.6);
      return [
        { k: "spot", x: 680, y: 620, r: 1500, i: 0.82, col: KITCHEN }, { k: "spot", x: 640, y: 560, r: 520, i: 0.35, col: [255, 246, 226] },
        { k: "spot", x: wc[0], y: wc[1] - 20, r: 260, i: 0.3 * flick(t * 0.5), col: [255, 200, 150] },
        { k: "spot", x: tv[0] - 40, y: tv[1], r: 260, i: 0.6 * fl, col: TV }, { k: "spot", x: K(...TEENK)[0], y: K(...TEENK)[1] - 60, r: 160, i: 0.4 * fl, col: TV },
        { k: "spot", x: 300, y: 1000, r: 560, i: 0.22, col: [255, 220, 180] },
      ];
    },
    amb: () => 0.14,
    cam: (u, t) => ({ z: move(t, KA, KB, 1.06, 1.13), cx: move(t, KA, KB, 590, 560), cy: move(t, KA, KB, 900, 880), rot: 0 }),
  };
}

// ================================================================== 4 GRUMBLE (living room: he sighs, gets up, takes the helmet off its hook, walks to the door)
const [GA, GB] = SHOT_RANGE("grumble"), MERUNGUT = CUE("merungut");
const GJ: Pj = { f: 2000, hy: 760, hc: 1.5, cx: 540 };
const G = (X: number, Y: number, Z: number) => PJ(GJ, X, Y, Z), GS = (Z: number) => SC(GJ, Z);
const GZB = 5.5, GD0 = 0.6, GD1 = 1.42, GDH = 2.05, TZ = 5.0;
/** first walk-phase mid-stance (legs together) at or after t0 inside a walk range → a clean start, steps synced with the SFX */
function midStance(t0: number) { for (const [a, , per] of TL.walks) if (t0 >= a - 0.5) { const k = Math.ceil(((t0 - a) / per - 0.25) * 2); const tt = a + per * (0.25 + k / 2); if (tt >= t0 - 1e-6) return tt; } return t0; }
const G_WS = midStance(MERUNGUT + 1.33), G_STRIDE = 0.75;
const G_HOOK: P2 = G(0.14, 1.52, GZB);
const gBw = (x0: number, x1: number, y0: number, y1: number, Z = GZB): P2[] => [G(x0, y0, Z), G(x1, y0, Z), G(x1, y1, Z), G(x0, y1, Z)];
function outsideNight(k: C2, p: Pal, j: Pj, x0: number, x1: number, y0: number, y1: number, seed: number) {
  // night yard seen through a door/window: late-dusk sky, coconuts, neighbour house with a lit window, fence, laterite yard
  const g = k.createLinearGradient(0, y0, 0, j.hy); g.addColorStop(0, pc(p, "#1e2440", "#03050c")); g.addColorStop(0.8, pc(p, "#3a3050", "#0a0a1a")); g.addColorStop(1, pc(p, "#6a4a50", "#1a1020")); k.fillStyle = g; k.fillRect(x0, y0, x1 - x0, j.hy - y0 + 2);
  for (let i = 0; i < 30; i++) { k.fillStyle = pc(p, "rgba(255,250,230,0.7)", "rgba(200,215,255,0.5)"); k.fillRect(x0 + hash(i * 3.1 + seed) * (x1 - x0), y0 + hash(i * 5.7 + seed) * (j.hy - y0) * 0.6, 1.8, 1.8); }
  const sil = pc(p, "#141420", "#020308"); k.fillStyle = sil; k.beginPath(); k.moveTo(x0, j.hy + 4); for (let x = x0; x <= x1; x += 10) k.lineTo(x, j.hy - 14 - 20 * hash(Math.floor(x / 10) + seed)); k.lineTo(x1, j.hy + 4); k.fill();
  rumah(k, p, PJ(j, -4, 0, 26)[0], PJ(j, 0, 0, 26)[1], SC(j, 26), 7, { sil, lit: [1], stairs: false, seed: seed + 3 });
  for (let i = 0; i < 4; i++) { const Z = 12 + i * 5, X = -5 + i * 3.3; coconut(k, p, PJ(j, X, 0, Z)[0], PJ(j, 0, 0, Z)[1], 8 * SC(j, Z), (hash(i + seed) - 0.5) * 0.3, 0, 0, seed + i, sil); }
  const gy = PJ(j, 0, 0, 40)[1]; const gg = k.createLinearGradient(0, gy, 0, y1); gg.addColorStop(0, pc(p, "#3a3028", "#080c18")); gg.addColorStop(1, pc(p, "#6a5038", "#0e1424")); k.fillStyle = gg; k.fillRect(x0, gy, x1 - x0, y1 - gy);
  for (let i = 0; i < 120; i++) { const Z = 5 + Math.pow(hash(i * 2.3 + seed), 1.5) * 30, [x, y] = PJ(j, -8 + hash(i * 4.1 + seed) * 16, 0, Z); tussock(k, x, y, 0.2 * SC(j, Z), 4, 0, seed + i, pc(p, "#2e2a1e", "#060a14"), 1.2); }
  for (let i = 0; i < 18; i++) { const [fx, fy] = PJ(j, -6 + i * 0.7, 0, 15), s = SC(j, 15); k.fillStyle = pc(p, "#4a4234", "#080c18"); k.fillRect(fx - 0.03 * s, fy - 0.9 * s, 0.06 * s, 0.9 * s); } // fence
}
function gRoom(k: C2, p: Pal) {
  const P = G, L = lit(p);
  // outside through the open door (porch, kapcai parked on its stand, yard)
  const oj: Pj = { f: 2000, hy: 760, hc: 1.5, cx: 540 };
  { const [ax, ay] = P(GD0, GDH, GZB), [bx, by] = P(GD1, 0, GZB); k.save(); k.beginPath(); k.rect(ax, ay, bx - ax, by - ay); k.clip(); outsideNight(k, p, oj, ax - 50, bx + 50, ay - 20, by + 20, 21);
    face(k, p, [P(0.3, 0, GZB), P(2, 0, GZB), P(2, 0, 7.5), P(0.3, 0, 7.5)], "#8a7a68", "#0e1424", 0); // porch floor (simen)
    kapcai(k, p, P(0.55, 0, 7.8)[0], P(0, 0, 7.8)[1], 1.25 * GS(7.8), p.fig, { t: 0, dir: 1, kick: true }); k.restore(); }
  // walls / ceiling / floor
  for (const [x0, x1, y0, y1] of [[-2, GD0, 0, 2.8], [GD1, 2, 0, 2.8], [GD0, GD1, GDH, 2.8]] as [number, number, number, number][]) face(k, p, gBw(x0, x1, y0, y1), "#c8bc98", "#0e1628", 0, 0.3, 0.9);
  if (L) { k.strokeStyle = "rgba(60,40,20,0.3)"; k.lineWidth = 1; for (let Y = 0.15; Y < 1.0; Y += 0.15) { k.beginPath(); line(k, P(-2, Y, GZB), P(GD0, Y, GZB)); line(k, P(GD1, Y, GZB), P(2, Y, GZB)); k.stroke(); } }
  face(k, p, gBw(-2, 2, 0.98, 1.02), "#8a6a44", "#0a1020", 1); // dado rail over the plank wainscot
  face(k, p, [P(-2, 2.8, 3.0), P(2, 2.8, 3.0), P(2, 2.8, GZB), P(-2, 2.8, GZB)], "#cfc4a6", "#0c1322", 1.2);
  face(k, p, [P(-2, 0, 2.4), P(2, 0, 2.4), P(2, 0, GZB), P(-2, 0, GZB)], "#a2784e", "#0c1222", 0);
  k.strokeStyle = pc(p, "rgba(60,36,18,0.55)", "rgba(0,0,0,0.4)"); k.lineWidth = 1.2; k.beginPath(); for (let X = -2; X <= 2; X += 0.12) line(k, P(X, 0, 2.4), P(X, 0, GZB)); for (let Z = 2.4; Z < GZB; Z += 0.6) line(k, P(-2, 0, Z), P(2, 0, Z)); k.stroke(); // floorboards
  // door frame + the door leaf swung open against the wall
  for (const [x0, x1, y0, y1] of [[GD0 - 0.07, GD0, 0, GDH + 0.07], [GD1, GD1 + 0.07, 0, GDH + 0.07], [GD0 - 0.07, GD1 + 0.07, GDH, GDH + 0.07]] as [number, number, number, number][]) face(k, p, gBw(x0, x1, y0, y1), "#7a5a3a", "#0a1020", 1.2);
  face(k, p, [P(GD1 + 0.07, 0, GZB), P(GD1 + 0.07, 0, GZB - 0.8), P(GD1 + 0.07, GDH, GZB - 0.8), P(GD1 + 0.07, GDH, GZB)], "#8a6440", "#0b1222", 1.4, 0.6, 1.2);
  // TV cabinet + TV (screen glow live), kaligrafi + photo frames, window with curtains, switch board, clock above the door
  box3(k, p, GJ, -1.45, -0.7, 0, 0.55, 5.05, GZB, ["#7a5a3a", "#0a1020"], ["#6a4a2e", "#080e1c"], ["#5a3e26", "#070c18"], 0.6);
  face(k, p, [P(-1.4, 0.58, 5.15), P(-0.75, 0.58, 5.15), P(-0.75, 1.02, 5.15), P(-1.4, 1.02, 5.15)], "#1e1e1e", "#04060c", 1.4);
  for (const [x0, x1, y0, y1, col] of [[-1.35, -0.8, 1.5, 1.85, "#2a3a2a"], [-0.62, -0.46, 1.55, 1.75, "#7a6a5a"], [-0.42, -0.26, 1.6, 1.78, "#8a7a6a"]] as [number, number, number, number, string][]) { face(k, p, gBw(x0, x1, y0, y1), "#6a4a2a", "#0a1020", 1.2); face(k, p, gBw(x0 + 0.02, x1 - 0.02, y0 + 0.02, y1 - 0.02), col, "#0c1424", 0); }
  if (L) { k.strokeStyle = "rgba(230,200,120,0.85)"; k.lineWidth = 1.5; const a = P(-1.3, 1.67, GZB), b = P(-0.85, 1.67, GZB); k.beginPath(); k.moveTo(a[0], a[1]); k.bezierCurveTo(a[0] + 30, a[1] - 26, b[0] - 40, b[1] + 20, b[0], b[1] - 6); k.moveTo(a[0] + 20, a[1] + 8); k.lineTo(b[0] - 10, b[1] + 6); k.stroke(); }
  face(k, p, gBw(-0.2, 0.42, 0.95, 1.95), "#2a3450", "#04070e", 1.4); { const [ax, ay] = P(-0.2, 1.95, GZB), [bx, by] = P(0.42, 0.95, GZB); k.strokeStyle = pc(p, "rgba(220,230,240,0.35)", "rgba(100,120,160,0.2)"); k.lineWidth = 2; for (let i = 1; i < 9; i++) { k.beginPath(); k.moveTo(ax + 3, lerp(ay, by, i / 9)); k.lineTo(bx - 3, lerp(ay, by, i / 9) + 4); k.stroke(); } }
  face(k, p, gBw(0.9, 1.1, 2.15, 2.18), "#7a5a3a", "#0a1020", 0); face(k, p, gBw(0.5, 0.58, 1.2, 1.32), "#efe8d8", "#141c30", 1);
  { const [x, y] = G(1.0, 2.4, GZB), r = 0.15 * GS(GZB); k.fillStyle = pc(p, "#5a3a22", "#080c18"); k.beginPath(); k.arc(x, y, r * 1.14, 0, TAU); k.fill(); k.fillStyle = pc(p, "#f4eee0", "#1a2238"); k.beginPath(); k.arc(x, y, r, 0, TAU); k.fill(); k.fillStyle = pc(p, "#1a120c", "#04070e"); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; k.fillRect(x + Math.sin(a) * r * 0.82 - 1.5, y - Math.cos(a) * r * 0.82 - 1.5, 3, 3); } }
  { const [hx, hy] = G_HOOK; k.fillStyle = pc(p, "#3a2a1a", "#04070e"); k.fillRect(hx - 3, hy - 14, 6, 16); } // the helmet hook (a wooden peg)
  // floor: tikar mat with woven pattern, two cushions, a plate of keropok, a glass of teh O, a mosquito coil on a saucer, phone charging, slippers at the door
  face(k, p, [P(-1.3, 0.003, 4.3), P(0.3, 0.003, 4.3), P(0.3, 0.003, 5.35), P(-1.3, 0.003, 5.35)], "#c8a868", "#121a2c", 1.2);
  if (L) { k.strokeStyle = "rgba(120,60,30,0.5)"; k.lineWidth = 1; for (let i = 1; i < 16; i++) { k.beginPath(); line(k, P(-1.3 + i * 0.1, 0.004, 4.3), P(-1.3 + i * 0.1, 0.004, 5.35)); k.stroke(); } k.strokeStyle = "rgba(150,40,30,0.55)"; k.lineWidth = 3; k.beginPath(); line(k, P(-1.3, 0.004, 4.45), P(0.3, 0.004, 4.45)); line(k, P(-1.3, 0.004, 5.2), P(0.3, 0.004, 5.2)); k.stroke(); }
  box3(k, p, GJ, -0.85, -0.5, 0, 0.12, 4.95, 5.3, ["#b05a4a", "#140e1c"], ["#a04a3a", "#120c18"], ["#903e30", "#100a16"]); box3(k, p, GJ, 0.05, 0.38, 0, 0.1, 4.9, 5.25, ["#5a7aa0", "#0c1428"], ["#4a6a90", "#0a1226"], ["#3a5a80", "#081024"]);
  { const pl = can3(k, p, GJ, -0.35, 0, 4.55, 0.1, 0.015, "#f0ece0", "#16203a"); k.fillStyle = pc(p, "#e8c890", "#1a1c2c"); for (let i = 0; i < 7; i++) { k.beginPath(); k.ellipse(pl.x - pl.rw * 0.6 + i * pl.rw * 0.2, pl.yt - 3 - (i % 2) * 3, 8, 4, 0.3 * i, 0, TAU); k.fill(); } }
  can3(k, p, GJ, -0.12, 0, 4.5, 0.03, 0.1, "#b0683a", "#140e1c", "#7a3a1a"); // teh O
  { const sc = can3(k, p, GJ, 0.25, 0, 4.6, 0.06, 0.01, "#b8b0a0", "#141c30"); k.strokeStyle = pc(p, "#3a5a2a", "#06101a"); k.lineWidth = 2.5; k.beginPath(); for (let a = 0; a < 5 * TAU; a += 0.2) { const r = 2 + a * 1.4; k.lineTo(sc.x + Math.cos(a) * r, sc.yt - 2 + Math.sin(a) * r * 0.25); } k.stroke(); } // ubat nyamuk
  { const [x, y] = G(-0.6, 0.02, 5.4); k.strokeStyle = pc(p, "#e8e4dc", "#1a2238"); k.lineWidth = 1.5; k.beginPath(); k.moveTo(x, y); k.quadraticCurveTo(x - 40, y - 10, x - 30, G(-0.6, 0.3, GZB)[1]); k.stroke(); face(k, p, [P(-0.66, 0.003, 5.3), P(-0.56, 0.003, 5.3), P(-0.56, 0.003, 5.42), P(-0.66, 0.003, 5.42)], "#1a1a1a", "#04060c", 1); } // phone on charge
  for (const o of [0, 0.14]) { const [x, y] = G(0.75 + o, 0, 5.4 - o * 0.3), s = GS(5.3); k.fillStyle = pc(p, "#3a3028", "#05080f"); k.beginPath(); k.ellipse(x, y, 0.06 * s, 0.014 * s, 0, 0, TAU); k.fill(); }
}
function grumbleShot(): Shot {
  const H0 = TEEN, X0 = G(-0.25, 0, TZ)[0], Y0 = G(0, 0, TZ)[1], ph0 = walkPhase(G_WS) ?? 0;
  const st = (t: number) => ({ sigh: settle(t, MERUNGUT, MERUNGUT + 0.45, 0, 1, 0.03), q1: sst(MERUNGUT + 0.42, MERUNGUT + 0.6, t), q2: sst(MERUNGUT + 0.62, MERUNGUT + 0.84, t), turn: settle(t, MERUNGUT + 0.8, MERUNGUT + 1.15, 0, 1, 0.02), reach: settle(t, MERUNGUT + 0.95, MERUNGUT + 1.25, 0, 1, 0.04) * (1 - settle(t, MERUNGUT + 1.27, G_WS + 0.1, 0, 1, 0.02)), got: t >= MERUNGUT + 1.25 });
  const teenX = (t: number) => (t < G_WS ? X0 : X0 + walkDistance((walkPhase(t) ?? ph0) - ph0, H0, { age: "teen", stride: G_STRIDE }));
  return {
    name: "grumble", a: GA, b: GB, dust: 0.35,
    draw: (c, p, u, t, L) => {
      const S = st(t), fl = 0.75 + 0.15 * Math.sin(t * 2.3) + 0.1 * Math.sin(t * 5.1 + 1);
      L(1); cached(c, p, "h7_g_room", -120, -120, 1320, 2160, 0.6, (k) => gRoom(k, p));
      // live: TV screen glow, ceiling fan, curtains, mosquito coil smoke, clock hands, moths at the door from the porch bulb
      { const sc = [G(-1.36, 0.62, 5.14), G(-0.79, 0.62, 5.14), G(-0.79, 0.98, 5.14), G(-1.36, 0.98, 5.14)]; path(c, sc); c.fillStyle = `rgba(${lit(p) ? "205,228,255" : "120,150,210"},${0.92 * fl})`; c.fill(); if (lit(p)) { c.fillStyle = `rgba(90,120,170,${0.4 + 0.2 * Math.sin(t * 1.7)})`; c.fillRect(sc[0][0] + 20, sc[2][1] + 30 + 20 * Math.sin(t * 0.9), 60, 50); } glowDot(c, (sc[0][0] + sc[1][0]) / 2, (sc[0][1] + sc[2][1]) / 2, 220, 0.3 * fl, "170,200,255"); }
      { const [fx, fy] = G(0.6, 2.8, 4.6), s = GS(4.6); c.fillStyle = pc(p, "#d8d4cc", "#18223a"); c.fillRect(fx - 3, fy, 6, 0.25 * s); c.beginPath(); c.ellipse(fx, fy + 0.27 * s, 0.07 * s, 0.03 * s, 0, 0, TAU); c.fill();
        for (let b = 0; b < 3; b++) { const a = t * 7 + (b * TAU) / 3, ex = Math.cos(a) * 0.62 * s, ey = Math.sin(a) * 0.06 * s; c.fillStyle = pc(p, "rgba(200,190,170,0.85)", "rgba(30,40,64,0.8)"); c.beginPath(); c.moveTo(fx, fy + 0.27 * s); c.lineTo(fx + ex * 0.2 - ey, fy + 0.27 * s + ey * 0.2 - 4); c.lineTo(fx + ex, fy + 0.27 * s + ey); c.lineTo(fx + ex * 0.9 + 6, fy + 0.27 * s + ey + 6); c.closePath(); c.fill(); } }
      for (const sd of [0, 1]) { const x0 = G(sd ? 0.32 : -0.28, 2.0, GZB)[0], x1 = G(sd ? 0.5 : -0.1, 2.0, GZB)[0], y0 = G(0, 2.02, GZB)[1], y1 = G(0, 0.9, GZB)[1], sw2 = 8 * Math.sin(t * 0.9 + sd); c.fillStyle = pc(p, "#c87a6a", "#160e1c"); c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y0); c.quadraticCurveTo(x1 + sw2, (y0 + y1) / 2, x1 + sw2 * 1.4, y1); c.lineTo(x0 + sw2, y1); c.closePath(); c.fill(); if (lit(p)) { c.strokeStyle = "rgba(80,30,20,0.5)"; c.lineWidth = 1; for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(lerp(x0, x1, i / 4), y0); c.lineTo(lerp(x0, x1, i / 4) + sw2, y1); c.stroke(); } } }
      { const sc = G(0.25, 0.012, 4.6); for (let i = 0; i < 12; i++) { const q = ((t - GA) * 0.2 + i / 12) % 1; c.fillStyle = pc(p, `rgba(240,236,226,${0.25 * (1 - q)})`, `rgba(130,150,190,${0.18 * (1 - q)})`); c.beginPath(); c.arc(sc[0] + 14 * Math.sin(t * 0.8 + q * 5), sc[1] - 6 - q * 260, 3 + q * 10, 0, TAU); c.fill(); } }
      { const [x, y] = G(1.0, 2.4, GZB), r = 0.15 * GS(GZB), mins = 41 + (t - GA) / 60, hr = 7 + mins / 60; c.strokeStyle = pc(p, "#1a120c", "#04070e"); c.lineWidth = 3; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.sin((hr / 12) * TAU) * r * 0.5, y - Math.cos((hr / 12) * TAU) * r * 0.5); c.moveTo(x, y); c.lineTo(x + Math.sin((mins / 60) * TAU) * r * 0.78, y - Math.cos((mins / 60) * TAU) * r * 0.78); c.stroke(); }
      { const [ax, ay] = G(GD0, GDH, GZB), [bx] = G(GD1, 0, GZB); for (let m = 0; m < 5; m++) { const a = t * (1.2 + 0.2 * m) + m * 1.3; moth(c, p, (ax + bx) / 2 + Math.cos(a) * 80, ay + 40 + Math.sin(a * 1.3) * 30 + m * 10, 4, 0.5 + 0.5 * Math.sin(t * 20 + m), Math.sin(a) * 0.5); } glowDot(c, (ax + bx) / 2, ay + 10, 120, 0.4, "255,220,160"); }
      cicak(c, p, G(-0.55, 2.3, GZB)[0] + 10 * Math.sin(t * 0.3), G(-0.55, 2.3, GZB)[1], 26, 0.2, t);
      // helmet on its hook until he takes it
      if (!S.got) { const [hx, hy] = G_HOOK, r = 0.13 * GS(GZB); c.fillStyle = pc(p, "#c83a2a", "#160c18"); c.beginPath(); c.arc(hx, hy + r * 0.6, r, Math.PI, TAU); c.lineTo(hx + r, hy + r * 0.9); c.lineTo(hx - r, hy + r * 0.9); c.closePath(); c.fill(); if (lit(p)) { c.strokeStyle = p.ink; c.lineWidth = 1.6; c.stroke(); c.strokeStyle = "rgba(255,240,220,0.6)"; c.beginPath(); c.arc(hx - r * 0.2, hy + r * 0.5, r * 0.6, Math.PI * 1.1, Math.PI * 1.5); c.stroke(); } c.strokeStyle = pc(p, "#1a1a1a", "#04060c"); c.lineWidth = 2; c.beginPath(); c.moveTo(hx - r * 0.7, hy + r * 0.9); c.quadraticCurveTo(hx, hy + r * 1.6, hx + r * 0.7, hy + r * 0.9); c.stroke(); }
      // THE TEEN
      { const x = teenX(t), y = Y0, ph = walkPhase(t), walking = t >= G_WS && ph !== null, sigh = S.sigh * (1 - S.q1);
        const sitP: SidePose = { dir: -1, posture: "cross", gripF: "phone", holdAngF: 1.9, reachB: [x + 0.17 * H0, y - 0.03 * H0], gripB: "open", head: 0.02 + 0.2 * sigh - 0.12 * win(t, MERUNGUT - 0.1, MERUNGUT + 0.25, 0.15), lean: 0.12 * sigh, breath: t < MERUNGUT ? undefined : lerp(Math.PI / 2, -Math.PI / 2, S.sigh), idle: { t, seed: 2, amount: 0.6 } };
        const crP: SidePose = { dir: -1, posture: "crouch", reachF: [x - 0.12 * H0, y - 0.02 * H0], gripF: "open", head: 0.15, idle: { t, seed: 2, amount: 0.3 } };
        const draw1 = (fill: string) => {
          if (walking) { adik(c, p, x, y, H0, fill, { dir: 1, walk: ph!, stride: G_STRIDE, head: 0.08, gripB: "fist", idle: { t, seed: 2, amount: 0.4 } }, { t, helmet: "hand" }); return; }
          if (S.q1 < 1) { c.save(); c.globalAlpha *= 1 - S.q1; adik(c, p, x, y, H0, fill, sitP, { t, helmet: "none" }); c.restore(); }
          if (S.q1 > 0 && S.q2 < 1) { c.save(); c.globalAlpha *= Math.min(S.q1, 1 - S.q2); adik(c, p, x, y, H0, fill, crP, { t, helmet: "none" }); c.restore(); }
          if (S.q2 > 0) { c.save(); c.globalAlpha *= S.q2; turned(c, x, -1, S.turn, (d) => adik(c, p, x, y, H0, fill, { dir: d, head: 0.06 - 0.25 * S.reach, reachB: S.reach > 0.02 && d === 1 ? [lerp(x + 0.1 * H0, G_HOOK[0], S.reach), lerp(y - 0.5 * H0, G_HOOK[1] + 14, S.reach)] : undefined, gripB: S.got ? "fist" : "open", idle: { t, seed: 2, amount: 0.4 } }, { t, helmet: S.got ? "hand" : "none" })); c.restore(); }
        };
        groundShadow(c, p, x, y + 3, 0.2 * H0, 0.025 * H0, 0.45);
        c.save(); c.globalAlpha = lit(p) ? 0.5 : 0.35; c.translate(-3, -1); draw1(pc(p, "#b8d0f4", "#5a6a8a")); c.restore(); // TV-blue rim from the left
        draw1(p.fig);
        if (t < MERUNGUT + 0.5) { const rx = x - 0.05 * H0; void rx; }
        if (S.q1 > 0.5 && !walking) { const [rx, ry] = [X0 - 0.2 * H0, Y0 - 4]; c.fillStyle = pc(p, "#1a1a1a", "#04060c"); c.save(); c.translate(rx, ry); c.rotate(0.15); c.fillRect(-14, -3, 28, 6); c.restore(); } // the remote left on the mat
        if (walking) { const [rx, ry] = [X0 - 0.2 * H0, Y0 - 4]; c.fillStyle = pc(p, "#1a1a1a", "#04060c"); c.save(); c.translate(rx, ry); c.rotate(0.15); c.fillRect(-14, -3, 28, 6); c.restore(); } }
      fg(c, p, L, () => { c.beginPath(); c.ellipse(1060, 1700, 90, 260, 0, 0, TAU); c.fill(); c.fillRect(-60, 1640, 140, 400); }, 8); // rattan chair arm + a pillar, blurred at the edges
    },
    lights: (u, t) => {
      const fl = 0.75 + 0.15 * Math.sin(t * 2.3) + 0.1 * Math.sin(t * 5.1 + 1), tv = G(-1.07, 0.8, 5.14), [ax, ay] = G((GD0 + GD1) / 2, 1.6, GZB);
      return [{ k: "spot", x: tv[0], y: tv[1], r: 900, i: 0.75 * fl, col: TV }, { k: "spot", x: 560, y: 560, r: 1300, i: 0.4, col: KITCHEN }, { k: "spot", x: ax, y: ay, r: 300, i: 0.45, col: WARM }, { k: "spot", x: teenX(t), y: G(0, 0, TZ)[1] - 330, r: 380, i: 0.3, col: TV }];
    },
    amb: () => 0.1,
    cam: (u, t) => ({ z: move(t, GA, GB, 1.08, 1.12), cx: move(t, GA + 1.6, GB, 500, 640), cy: move(t, GA, GB, 980, 960), rot: 0 }),
  };
}

// ================================================================== 5 ENGINE (the sister at the front window hears the engine; outside the headlight comes on and he rides out)
const [EA, EB] = SHOT_RANGE("engine"), ENJIN = CUE("enjin");
const OJ: Pj = { f: 1150, hy: 880, hc: 1.4, cx: 760 };
const WIN = { x0: 520, x1: 1030, y0: 560, y1: 1130 };
const bikeX = (t: number) => -0.7 + 0.5 * 2.6 * Math.max(0, t - (ENJIN + 0.55)) ** 2;
function eOutside(k: C2, p: Pal) {
  outsideNight(k, p, OJ, WIN.x0 - 60, WIN.x1 + 60, WIN.y0 - 60, WIN.y1 + 60, 41);
  const gy = PJ(OJ, 0, 0, 7)[1]; face(k, p, [PJ(OJ, -4, 0, 7), PJ(OJ, 6, 0, 7), PJ(OJ, 6, 0, 13), PJ(OJ, -4, 0, 13)], "#8a6040", "#101828", 0); void gy; // laterite yard
  for (let i = 0; i < 90; i++) { const Z = 7 + hash(i * 2.9) * 6, [x, y] = PJ(OJ, -4 + hash(i * 5.3) * 10, 0, Z); k.fillStyle = lit(p) ? "rgba(60,30,14,0.5)" : "rgba(30,40,60,0.5)"; k.fillRect(x, y, 3, 1.5); }
  k.strokeStyle = pc(p, "rgba(60,30,14,0.5)", "rgba(0,0,0,0.4)"); k.lineWidth = 2; k.beginPath(); line(k, PJ(OJ, -3, 0, 9.4), PJ(OJ, 6, 0, 9.6)); line(k, PJ(OJ, -3, 0, 8.6), PJ(OJ, 6, 0, 8.8)); k.stroke(); // tyre tracks out of the yard
  for (let i = 0; i < 5; i++) { const pp = can3(k, p, OJ, -3.2 + i * 0.5, 0, 7.2, 0.14, 0.22, "#a85a3a", "#140e1c"); k.fillStyle = pc(p, "#4a6a2a", "#08101e"); for (let j = 0; j < 6; j++) { k.beginPath(); k.arc(pp.x - 8 + j * 3, pp.yt - 6 - 8 * hash(i * 7 + j), 6, 0, TAU); k.fill(); } } // flower pots
  can3(k, p, OJ, 3.6, 0, 11, 0.3, 0.9, "#3a6aa8", "#0c1428", "#2a5a98"); // blue water drum
  { const [x, y] = PJ(OJ, 1.8, 0, 12), s = SC(OJ, 12); k.fillStyle = pc(p, "#5a4a36", "#080c18"); k.fillRect(x, y - 0.9 * s, 1.4 * s, 0.9 * s); k.fillStyle = pc(p, "#2a2218", "#03050a"); k.beginPath(); k.moveTo(x - 0.1 * s, y - 0.9 * s); k.lineTo(x + 0.7 * s, y - 1.3 * s); k.lineTo(x + 1.5 * s, y - 0.9 * s); k.fill(); if (lit(p)) { k.strokeStyle = "rgba(220,200,160,0.4)"; for (let i = 1; i < 8; i++) { k.beginPath(); k.moveTo(x + i * 0.17 * s, y - 0.85 * s); k.lineTo(x + i * 0.17 * s, y); k.stroke(); } } } // reban (chicken coop)
  bougain(k, p, PJ(OJ, 5, 0, 10)[0], PJ(OJ, 0, 0, 10)[1], 0.8 * SC(OJ, 10), 9);
  // porch eave at the top of the view: zinc edge + gutter + the bulb
  k.fillStyle = pc(p, "#2a2622", "#03050a"); k.fillRect(WIN.x0 - 60, WIN.y0 - 60, WIN.x1 - WIN.x0 + 120, 100); k.fillStyle = pc(p, "#6a6660", "#0c1222"); k.fillRect(WIN.x0 - 60, WIN.y0 + 36, WIN.x1 - WIN.x0 + 120, 10);
}
function eWall(k: C2, p: Pal) {
  const L = lit(p); k.fillStyle = pc(p, "#7a5e40", "#0b1222"); k.beginPath(); k.rect(-200, -200, 1480, 2400); k.rect(WIN.x1, WIN.y0, WIN.x0 - WIN.x1, WIN.y1 - WIN.y0); k.fill("evenodd"); // plank wall with the window hole
  if (L) { k.strokeStyle = "rgba(30,18,8,0.5)"; k.lineWidth = 1.4; for (let x = -200; x < 1280; x += 46) { k.beginPath(); k.moveTo(x, -200); k.lineTo(x, WIN.y0); k.moveTo(x, WIN.y1); k.lineTo(x, 2200); if (x < WIN.x0 || x > WIN.x1) { k.moveTo(x, WIN.y0); k.lineTo(x, WIN.y1); } k.stroke(); }
    for (let i = 0; i < 40; i++) { const x = -180 + hash(i * 3.3) * 1440, y = hash(i * 5.1) * 2000; if (x > WIN.x0 && x < WIN.x1 && y > WIN.y0 && y < WIN.y1) continue; k.strokeStyle = "rgba(40,24,10,0.35)"; k.beginPath(); k.ellipse(x, y, 4, 9, 0, 0, TAU); k.stroke(); } }
  // window: iron grille (jeriji, floral), louvre slats open, frame, sill, curtain rod
  k.strokeStyle = pc(p, "#1a1612", "#020408"); k.lineWidth = 5; for (let x = WIN.x0 + 64; x < WIN.x1; x += 64) { k.beginPath(); k.moveTo(x, WIN.y0); k.lineTo(x, WIN.y1); k.stroke(); }
  k.lineWidth = 3; for (let y = WIN.y0 + 140; y < WIN.y1; y += 140) { k.beginPath(); k.moveTo(WIN.x0, y); k.lineTo(WIN.x1, y); k.stroke(); for (let x = WIN.x0 + 32; x < WIN.x1; x += 64) { k.beginPath(); k.ellipse(x, y, 16, 26, 0, 0, TAU); k.stroke(); } }
  k.strokeStyle = pc(p, "rgba(220,230,240,0.4)", "rgba(100,120,160,0.25)"); k.lineWidth = 3; for (let i = 0; i < 10; i++) { const y = WIN.y0 + 20 + i * 56; k.beginPath(); k.moveTo(WIN.x0 + 6, y); k.lineTo(WIN.x0 + 6, y + 30); k.moveTo(WIN.x1 - 6, y); k.lineTo(WIN.x1 - 6, y + 30); k.stroke(); } // louvre glass edges
  face(k, p, [[WIN.x0 - 26, WIN.y0 - 26], [WIN.x1 + 26, WIN.y0 - 26], [WIN.x1 + 26, WIN.y0], [WIN.x0 - 26, WIN.y0]], "#5a4028", "#080c18", 1.4); face(k, p, [[WIN.x0 - 26, WIN.y0], [WIN.x0, WIN.y0], [WIN.x0, WIN.y1], [WIN.x0 - 26, WIN.y1]], "#5a4028", "#080c18", 1.4); face(k, p, [[WIN.x1, WIN.y0], [WIN.x1 + 26, WIN.y0], [WIN.x1 + 26, WIN.y1], [WIN.x1, WIN.y1]], "#5a4028", "#080c18", 1.4);
  face(k, p, [[WIN.x0 - 50, WIN.y1], [WIN.x1 + 50, WIN.y1], [WIN.x1 + 30, WIN.y1 + 40], [WIN.x0 - 30, WIN.y1 + 40]], "#8a6440", "#0c1222", 1.6); // sill
  k.fillStyle = pc(p, "#3a2a1a", "#04070e"); k.fillRect(WIN.x0 - 120, WIN.y0 - 70, WIN.x1 - WIN.x0 + 240, 8);
  { const pp = { x: 900, y: WIN.y1 + 10 }; k.fillStyle = pc(p, "#a85a3a", "#140e1c"); k.beginPath(); k.moveTo(pp.x - 34, pp.y - 50); k.lineTo(pp.x + 34, pp.y - 50); k.lineTo(pp.x + 26, pp.y); k.lineTo(pp.x - 26, pp.y); k.fill(); k.fillStyle = pc(p, "#4a7a3a", "#08101e"); for (let i = 0; i < 12; i++) { const a = -Math.PI / 2 + (i / 11 - 0.5) * 2.6; k.beginPath(); k.ellipse(pp.x + Math.cos(a) * 34, pp.y - 70 + Math.sin(a) * 30, 14, 9, a, 0, TAU); k.fill(); } } // pokok duit
  { k.fillStyle = pc(p, "#3a3430", "#05080f"); k.fillRect(700, WIN.y1 - 52, 110, 56); k.fillStyle = pc(p, "#8a8070", "#121a2c"); k.beginPath(); k.arc(735, WIN.y1 - 24, 18, 0, TAU); k.fill(); k.strokeStyle = pc(p, "#3a3430", "#05080f"); k.lineWidth = 2; k.beginPath(); k.moveTo(790, WIN.y1 - 52); k.lineTo(830, WIN.y1 - 150); k.stroke(); } // old radio
  // wall dressing: framed wedding photo, calendar, light switch with wiring, a hanging songkok on a nail
  face(k, p, [[120, 360], [300, 360], [300, 590], [120, 590]], "#6a4a2a", "#0a1020", 1.6); face(k, p, [[136, 376], [284, 376], [284, 574], [136, 574]], "#9a8a70", "#0e1626", 0);
  if (L) { k.fillStyle = "rgba(40,30,20,0.6)"; k.beginPath(); k.ellipse(185, 470, 22, 60, 0, 0, TAU); k.ellipse(240, 470, 22, 64, 0, 0, TAU); k.fill(); }
  face(k, p, [[1080, 1180], [1180, 1180], [1180, 1330], [1080, 1330]], "#efe8d8", "#141c30", 1.2); face(k, p, [[60, 1220], [96, 1220], [96, 1270], [60, 1270]], "#efe8d8", "#141c30", 1.2);
  k.strokeStyle = pc(p, "#e8e4dc", "#1a2238"); k.lineWidth = 2; k.beginPath(); k.moveTo(78, 1220); k.lineTo(78, 900); k.lineTo(330, 900); k.stroke();
}
function engineShot(): Shot {
  const Hk = sizeFor("adult", "medium"), kx = 370, ky = 1950;
  return {
    name: "engine", a: EA, b: EB, dust: 0.3,
    draw: (c, p, u, t, L) => {
      const cr = cricketsOn(t), hl = sst(ENJIN, ENJIN + 0.15, t), br = breeze(t);
      L(0.7); c.save(); c.beginPath(); c.rect(WIN.x0, WIN.y0, WIN.x1 - WIN.x0, WIN.y1 - WIN.y0); c.clip();
      cached(c, p, "h7_e_out", WIN.x0 - 60, WIN.y0 - 60, WIN.x1 - WIN.x0 + 120, WIN.y1 - WIN.y0 + 120, 0.8, (k) => eOutside(k, p));
      { const bx = 780, by = WIN.y0 + 52; c.fillStyle = "rgba(255,236,190,1)"; c.beginPath(); c.arc(bx, by, 7, 0, TAU); c.fill(); glowDot(c, bx, by, 90, 0.7, "255,220,160"); for (let m = 0; m < 6; m++) { const a = t * (1.3 + 0.2 * m) + m * 1.6; moth(c, p, bx + Math.cos(a) * 40, by + 14 + Math.sin(a * 1.4) * 22, 3.5, 0.5 + 0.5 * Math.sin(t * 22 + m), Math.sin(a)); } }
      coconut(c, p, PJ(OJ, -3.6, 0, 14)[0], PJ(OJ, 0, 0, 14)[1], 9 * SC(OJ, 14), 0.1, t, br, 4, pc(p, "#141420", "#020308"));
      clothes(c, p, PJ(OJ, 2.2, 0, 16)[0], PJ(OJ, 4.6, 0, 16)[0], PJ(OJ, 0, 1.7, 16)[1], PJ(OJ, 0, 0, 16)[1], t, br, SC(OJ, 16) / 70);
      cat(c, p, PJ(OJ, -1.2, 0, 15)[0], PJ(OJ, 0, 0.95, 15)[1], 0.35 * SC(OJ, 15), Math.min(1, sst(ENJIN, ENJIN + 0.6, t) * 1.2), Math.pow(Math.max(0, Math.sin(t * 1.3)), 6), t); // cat on the fence turns at the noise
      for (let i = 0; i < 2; i++) { const Z = 11.5, [hx, hy] = PJ(OJ, 1.4 - i * 0.5, 0, Z); hen(c, p, hx, hy, 0.35 * SC(OJ, Z), i ? 1 : -1, Math.pow(Math.max(0, Math.sin(t * 2.1 + i * 2)), 4), pc(p, i ? "#7a4a2a" : "#c8b8a0", "#0a1020")); }
      fireflies(c, t, 7, WIN.x0, WIN.x1, 860, 1040, 13, 0.4 + 0.6 * cr);
      // the kapcai + rider (helmet on), headlight on at the engine cue, exhaust puff, rolling out of the yard
      { const X = bikeX(t), Z = 9, [x, y] = PJ(OJ, X, 0, Z), s = SC(OJ, Z), Ht = 1.55 * s, d = Math.max(0, X + 0.7), vib = t > ENJIN && d < 0.05 ? 1.2 * Math.sin(t * 60) : 0;
        if (hl > 0) { const beam = c.createLinearGradient(x + 1.1 * s, 0, x + 4.5 * s, 0); beam.addColorStop(0, `rgba(255,246,220,${0.45 * hl})`); beam.addColorStop(1, "rgba(255,246,220,0)"); c.fillStyle = beam; c.beginPath(); c.moveTo(x + 1.15 * s, y - 0.75 * s); c.lineTo(x + 4.5 * s, y - 0.1 * s); c.lineTo(x + 4.5 * s, y + 0.25 * s); c.lineTo(x + 1.15 * s, y - 0.65 * s); c.closePath(); c.fill(); c.fillStyle = `rgba(255,236,200,${0.35 * hl})`; c.beginPath(); c.ellipse(x + 3.2 * s, y + 0.1 * s, 1.2 * s, 0.12 * s, 0, 0, TAU); c.fill(); }
        for (let i = 0; i < 10; i++) { const age = ((t - ENJIN) * 0.9 + i / 10) % 1, on = t > ENJIN - 0.1 ? Math.exp(-Math.max(0, t - ENJIN - 0.3) / 1.2) : 0; if (on < 0.02) continue; c.fillStyle = pc(p, `rgba(220,214,204,${0.3 * on * (1 - age)})`, `rgba(110,120,150,${0.25 * on * (1 - age)})`); c.beginPath(); c.arc(x - 0.25 * s - age * 0.9 * s, y - 0.25 * s - age * 0.5 * s, (0.06 + age * 0.3) * s, 0, TAU); c.fill(); }
        groundShadow(c, p, x + 0.5 * Ht, y + 1, 0.55 * Ht, 0.035 * Ht, 0.5);
        c.save(); c.translate(0, vib); kapcai(c, p, x, y, 0.8 * Ht, p.fig, { t, dir: 1, headlight: hl, tail: 0.3 + 0.7 * hl, spin: d / 0.28 });
        adik(c, p, x + 0.36 * 0.8 * Ht, y - 0.62 * 0.8 * Ht + 0.25 * Ht, Ht, p.fig, { dir: 1, sit: 0.25 * Ht, lean: 0.18, head: -0.1, reachF: [x + 0.86 * 0.8 * Ht, y - 0.98 * 0.8 * Ht], reachB: [x + 0.84 * 0.8 * Ht, y - 0.97 * 0.8 * Ht], gripF: "fist", gripB: "fist", idle: { t, seed: 2, amount: 0.3 } }, { t, helmet: "head" }); c.restore();
        if (hl > 0) glowDot(c, x + 0.8 * 1.0 * Ht, y - 0.75 * 0.8 * Ht, 40, hl, "255,246,220"); }
      c.restore();
      L(1); cached(c, p, "h7_e_wall", -200, -200, 1480, 2400, 0.5, (k) => eWall(k, p));
      cicak(c, p, 1100 + 8 * Math.sin(t * 0.4), 760, 30, -1.6, t); moth(c, p, WIN.x0 + 200 + 20 * Math.sin(t * 1.1), WIN.y0 + 200 + 30 * Math.sin(t * 0.7), 6, 0.5 + 0.5 * Math.sin(t * 18));
      // curtains: the right one hangs and breathes, the left one is held open by her far hand
      { const sw2 = 6 * Math.sin(t * 0.8) * br; c.fillStyle = pc(p, "#b86a5a", "#160e1c"); c.beginPath(); c.moveTo(WIN.x1 - 70, WIN.y0 - 66); c.lineTo(WIN.x1 + 90, WIN.y0 - 66); c.lineTo(WIN.x1 + 90 + sw2, WIN.y1 + 60); c.lineTo(WIN.x1 - 50 + sw2 * 1.3, WIN.y1 + 60); c.closePath(); c.fill(); if (lit(p)) { c.strokeStyle = "rgba(70,24,16,0.55)"; c.lineWidth = 1.4; for (let i = 1; i < 6; i++) { c.beginPath(); c.moveTo(WIN.x1 - 70 + i * 32, WIN.y0 - 64); c.lineTo(WIN.x1 - 50 + i * 28 + sw2, WIN.y1 + 58); c.stroke(); } } }
      // THE SISTER (act listen): near hand on the sill, far hand holding the curtain aside; at the engine she leans in
      { const lean = 0.04 + 0.06 * settle(t, ENJIN + 0.1, ENJIN + 0.9, 0, 1, 0.05), grip: P2 = [WIN.x0 + 60, 905];
        c.fillStyle = pc(p, "#b86a5a", "#160e1c"); c.beginPath(); c.moveTo(WIN.x0 - 140, WIN.y0 - 66); c.lineTo(WIN.x0 + 40, WIN.y0 - 66); c.quadraticCurveTo(grip[0] + 10, grip[1] - 60, grip[0] + 4, grip[1]); c.quadraticCurveTo(grip[0] + 20, 1100, WIN.x0 + 10, WIN.y1 + 60); c.lineTo(WIN.x0 - 140, WIN.y1 + 60); c.closePath(); c.fill();
        const pose: SidePose = { dir: 1, lean, head: -0.04 - 0.05 * settle(t, ENJIN, ENJIN + 0.6, 0, 1, 0.05), reachB: [WIN.x0 + 50, WIN.y1 + 4], gripB: "open", curlB: 0.25, reachF: [WIN.x0 + 64, 905], gripF: "fist", idle: { t, seed: 6, amount: 0.5 } };
        c.save(); c.globalAlpha = lit(p) ? 0.55 : 0.4; c.translate(4, -2); kakak(c, p, kx, ky, Hk, pc(p, "#f4d8b0", "#8a7a6a"), pose, { t, act: "listen", seed: 6 }); c.restore();
        kakak(c, p, kx, ky, Hk, p.fig, pose, { t, act: "listen", seed: 6 }); }
    },
    lights: (u, t) => {
      const hl = sst(ENJIN, ENJIN + 0.15, t), X = bikeX(t), [x, y] = PJ(OJ, X, 0, 9), s = SC(OJ, 9);
      return [{ k: "spot", x: 780, y: WIN.y0 + 60, r: 520, i: 0.6, col: WARM }, { k: "spot", x: 760, y: 860, r: 600, i: 0.3, col: MOON }, { k: "spot", x: 120, y: 1100, r: 700, i: 0.4, col: TV }, { k: "spot", x: 560, y: 1000, r: 400, i: 0.35, col: WARM },
        { k: "cone", ox: x + 1.15 * s, oy: y - 0.72 * s, tx: x + 4.2 * s, ty: y, w: 0.9 * s, r: 1.3 * s, i: 0.7 * hl, col: HEADL, beam: 0.3 }, { k: "spot", x: x - 0.1 * s, y: y - 0.5 * s, r: 0.6 * s, i: 0.4 * (0.3 + 0.7 * hl), col: RED }];
    },
    amb: () => 0.1,
    cam: (u, t) => ({ z: move(t, EA, EB, 1.07, 1.12), cx: move(t, EA, EB, 560, 620), cy: 900, rot: 0 }),
  };
}
const HEADL: RGB = [240, 246, 255];

// ================================================================== 6 WAIT (9 pm clock -> the call "ADIK" -> Mak at the door -> 10 pm men + torches on the road, the ustaz joins)
const [WA, WB] = SHOT_RANGE("wait"), TELEFON = CUE("telefon"), SEPULUH = CUE("sepuluh"), USTAZ = CUE("ustaz");
const W_PHONE = WA + 1.65, W_ROOM = TELEFON + 0.24;
function clockBig(c: C2, p: Pal, t: number) {
  const x = 540, y = 780, r = 270, L = lit(p);
  // wall: painted plank, a nail with a tasbih, the calendar corner, a crack
  c.fillStyle = pc(p, "#c8b890", "#0e1628"); c.fillRect(-200, -200, 1480, 2400);
  if (L) { c.strokeStyle = "rgba(60,40,20,0.35)"; c.lineWidth = 1.5; for (let yy = -200; yy < 2200; yy += 64) { c.beginPath(); c.moveTo(-200, yy); c.lineTo(1280, yy + 3); c.stroke(); } }
  face(c, p, [[-40, 1260], [300, 1260], [300, 1800], [-40, 1800]], "#efe8d8", "#141c30", 1.6); face(c, p, [[-20, 1280], [280, 1280], [280, 1460], [-20, 1460]], "#5a8aa0", "#0c1424", 0);
  if (L) { c.fillStyle = "rgba(40,30,20,0.7)"; for (let rr = 0; rr < 5; rr++) for (let q = 0; q < 6; q++) c.fillRect(0 + q * 46, 1500 + rr * 56, 18, 18); }
  // clock: wooden case, cream face, Arabic numerals, minute ticks, glass glare
  c.fillStyle = pc(p, "#5a3a22", "#080c18"); c.beginPath(); c.arc(x, y, r * 1.16, 0, TAU); c.fill(); if (L) { c.strokeStyle = p.ink; c.lineWidth = 3; c.stroke(); c.strokeStyle = "rgba(255,220,170,0.4)"; c.lineWidth = 2; c.beginPath(); c.arc(x, y, r * 1.08, 3.6, 5.2); c.stroke(); }
  c.fillStyle = pc(p, "#f4eee0", "#1a2238"); c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
  c.fillStyle = pc(p, "#1a120c", "#04070e"); for (let i = 0; i < 60; i++) { const a = (i / 60) * TAU, big = i % 5 === 0; c.save(); c.translate(x + Math.sin(a) * r * 0.92, y - Math.cos(a) * r * 0.92); c.rotate(a); c.fillRect(-(big ? 2.5 : 1), -(big ? 12 : 6), big ? 5 : 2, big ? 24 : 12); c.restore(); }
  c.font = "600 48px Georgia, serif"; c.textAlign = "center"; c.textBaseline = "middle"; for (let i = 1; i <= 12; i++) { const a = (i / 12) * TAU; c.fillText(String(i), x + Math.sin(a) * r * 0.74, y - Math.cos(a) * r * 0.74 + 2); }
  // hands: 9:00 — second hand ticks on the clock SFX (whole seconds from shot start + 0.2)
  const tk = (k: number) => settle(t, WA + 0.2 + k, WA + 0.28 + k, 0, 1, 0.25), secs = 58 + tk(0) + tk(1), minA = ((59 + tk(1)) / 60) * TAU, hrA = ((8 + (59 + tk(1)) / 60) / 12) * TAU;
  c.strokeStyle = pc(p, "#1a120c", "#04070e"); c.lineCap = "round"; c.lineWidth = 14; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.sin(hrA) * r * 0.5, y - Math.cos(hrA) * r * 0.5); c.stroke();
  c.lineWidth = 9; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.sin(minA) * r * 0.78, y - Math.cos(minA) * r * 0.78); c.stroke();
  const sA = (secs / 60) * TAU; c.strokeStyle = pc(p, "#2a1a12", "#06080f"); c.lineWidth = 3; c.beginPath(); c.moveTo(x - Math.sin(sA) * r * 0.15, y + Math.cos(sA) * r * 0.15); c.lineTo(x + Math.sin(sA) * r * 0.86, y - Math.cos(sA) * r * 0.86); c.stroke();
  c.fillStyle = pc(p, "#1a120c", "#04070e"); c.beginPath(); c.arc(x, y, 12, 0, TAU); c.fill();
  const gl = c.createLinearGradient(x - r, y - r, x + r * 0.2, y); gl.addColorStop(0, L ? "rgba(255,255,255,0.35)" : "rgba(150,170,220,0.2)"); gl.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = gl; c.beginPath(); c.ellipse(x - r * 0.3, y - r * 0.4, r * 0.7, r * 0.35, -0.6, 0, TAU); c.fill();
  // tasbih on a nail, the hanging cord of the clock, a cicak
  c.fillStyle = pc(p, "#3a2a1a", "#04070e"); c.beginPath(); c.arc(x, y - r * 1.3, 5, 0, TAU); c.fill(); c.strokeStyle = c.fillStyle as string; c.lineWidth = 2; c.beginPath(); c.moveTo(x - 60, y - r * 1.12); c.lineTo(x, y - r * 1.3); c.lineTo(x + 60, y - r * 1.12); c.stroke();
  for (let i = 0; i < 33; i++) { const a = (i / 33) * TAU, bx = 930 + Math.sin(a) * 40 + 4 * Math.sin(t * 0.8), by = 620 + 80 - Math.cos(a) * 80; c.fillStyle = pc(p, "#7a4a2a", "#0a1020"); c.beginPath(); c.arc(bx, by, 6, 0, TAU); c.fill(); }
  cicak(c, p, 180 + 6 * (t - WA), 520, 46, 0.3, t);
}
function phoneInsert(c: C2, p: Pal, t: number) {
  const L = lit(p), q = settle(t, W_PHONE - 0.1, W_PHONE + 0.5, 0, 1, 0.04);
  c.fillStyle = pc(p, "#2a2018", "#04060c"); c.fillRect(-200, -200, 1480, 2400);
  for (let i = 0; i < 9; i++) glowDot(c, 100 + hash(i * 3.1) * 880, 300 + hash(i * 5.3) * 900, 60 + 60 * hash(i), 0.12, i % 3 ? "255,210,150" : "170,200,255"); // bokeh of the room lamps
  const px = 540, py = 960 + 80 * (1 - q), w = 380, h = 780, rr = 46;
  c.save(); c.translate(px, py); c.rotate(-0.06);
  // palm behind + fingers round the left edge, thumb on the right
  c.fillStyle = p.fig; c.beginPath(); c.ellipse(40, h * 0.42, 260, 240, 0.2, 0, TAU); c.fill(); c.fillRect(-60, h * 0.4, 320, 900);
  c.fillStyle = pc(p, "#141414", "#030407"); c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, rr); c.fill();
  const sg = c.createLinearGradient(0, -h / 2, 0, h / 2); sg.addColorStop(0, L ? "#d8e8ff" : "#6a8ac8"); sg.addColorStop(1, L ? "#8aa8d8" : "#2a3a6a"); c.fillStyle = sg; c.beginPath(); c.roundRect(-w / 2 + 14, -h / 2 + 18, w - 28, h - 36, rr - 12); c.fill();
  c.fillStyle = L ? "#24324e" : "#0c1428"; c.textAlign = "center"; c.textBaseline = "middle";
  c.beginPath(); c.arc(0, -h * 0.22, 74, 0, TAU); c.fill(); c.fillStyle = L ? "#d8e8ff" : "#6a8ac8"; c.beginPath(); c.arc(0, -h * 0.25, 28, 0, TAU); c.fill(); c.beginPath(); c.ellipse(0, -h * 0.16, 46, 26, 0, Math.PI, TAU); c.fill(); // avatar
  c.fillStyle = L ? "#14203a" : "#08101e"; c.font = "700 84px 'Barlow Condensed', 'Arial Narrow', sans-serif"; c.fillText("ADIK", 0, -h * 0.02);
  const dots = Math.floor(((t - W_PHONE) * 2.5) % 4); c.font = "500 34px 'IBM Plex Mono', monospace"; c.fillText("Memanggil" + ".".repeat(Math.max(0, dots)), 0, h * 0.08);
  c.fillStyle = L ? "#d83a2a" : "#7a1a14"; c.beginPath(); c.arc(0, h * 0.34, 46, 0, TAU); c.fill(); c.strokeStyle = "#fff"; c.lineWidth = 7; c.lineCap = "round"; c.beginPath(); c.arc(0, h * 0.34 + 10, 22, Math.PI * 1.15, Math.PI * 1.85); c.stroke();
  c.fillStyle = L ? "rgba(20,32,58,0.5)" : "rgba(8,16,30,0.5)"; for (const ix of [-110, 110]) { c.beginPath(); c.arc(ix, h * 0.2, 30, 0, TAU); c.fill(); }
  c.fillStyle = p.fig; for (let i = 0; i < 4; i++) { c.beginPath(); c.ellipse(-w / 2 - 6, -60 + i * 70, 36, 30, 0.2, 0, TAU); c.fill(); } c.beginPath(); c.ellipse(w / 2 + 4, 140, 34, 110, -0.25, 0, TAU); c.fill(); // fingers + thumb
  if (L) { c.strokeStyle = "rgba(230,200,170,0.5)"; c.lineWidth = 2; for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(-w / 2 - 6, -60 + i * 70, 30, 2.2, 3.6); c.stroke(); } }
  c.restore();
}
/** exterior road at 10 pm: world in metres with a lateral camera pan (camX), every layer scrolls by its own depth */
const RJ: Pj = { f: 1150, hy: 800, hc: 1.25, cx: 540 };
const R_PH0 = () => walkPhase(SEPULUH) ?? 0;
const rDist = (t: number) => (t < SEPULUH ? 0 : (walkDistance((walkPhase(t) ?? R_PH0()) - R_PH0(), 1, { stride: 0.82 }) * 1.68)); // metres walked (stride ∝ height 1.68 m)
const rCam = (t: number) => -0.82 * rDist(t);
const MEN = [
  { Z: 2.85, X0: 0.7, seed: 1, role: "ayah" as const, hm: 1.68, gB: "phone" as const }, { Z: 3.5, X0: 2.3, seed: 3, role: "jiran" as const, hm: 1.7, gB: "rope" as const },
  { Z: 4.1, X0: -0.9, seed: 5, role: "jiran" as const, hm: 1.64, gB: "fist" as const }, { Z: 4.8, X0: 3.6, seed: 7, role: "jiran" as const, hm: 1.66, gB: "cupMouth" as const }, { Z: 5.6, X0: 5.0, seed: 9, role: "jiran" as const, hm: 1.62, gB: "relaxed" as const },
];
const UST = { Z: 3.15, X: -2.7, hm: 1.66 };
const U_WALK = midStance(USTAZ + 0.38);
const torchOn = (k: number, t: number) => sst(SEPULUH + 0.3 + 0.6 * k, SEPULUH + 0.36 + 0.6 * k, t);
const RX = (X: number, Z: number, t: number) => RJ.cx + SC(RJ, Z) * (X - rCam(t));
function rFar(k: C2, p: Pal) {
  // moonlit sky (deep night), tree line, houses across the road (Z 14) with lit windows, poles + wires, the surau light far away
  const g = k.createLinearGradient(0, -300, 0, 820); g.addColorStop(0, pc(p, "#141c34", "#02040a")); g.addColorStop(1, pc(p, "#3a4058", "#0c1224")); k.fillStyle = g; k.fillRect(-1500, -300, 4200, 1120);
  for (let i = 0; i < 160; i++) { k.fillStyle = pc(p, "rgba(255,250,230,0.7)", "rgba(200,215,255,0.5)"); k.fillRect(-1500 + hash(i * 3.1) * 4200, -300 + hash(i * 5.7) * 800, 2, 2); }
  const sil = pc(p, "#1a1c26", "#020308"); k.fillStyle = sil; k.beginPath(); k.moveTo(-1500, 820); for (let x = -1500; x <= 2700; x += 14) k.lineTo(x, 760 - 40 * hash(Math.floor(x / 14) * 1.3) - 30 * Math.sin(x * 0.004)); k.lineTo(2700, 820); k.fill();
  for (let i = 0; i < 16; i++) coconut(k, p, -1400 + i * 260 + 90 * hash(i), 790, 260 + 140 * hash(i * 3.3), (hash(i * 7) - 0.5) * 0.3, 0, 0, 300 + i, sil);
}
function rMid(k: C2, p: Pal) {
  const Z = 13, s = SC(RJ, Z), y = PJ(RJ, 0, 0, Z)[1];
  for (let i = 0; i < 6; i++) rumah(k, p, RJ.cx + s * (-14 + i * 6.2), y, s, 5 + 1.2 * hash(i), { lit: hash(i * 2.2) > 0.3 ? [0] : [], seed: 120 + i, kitchen: i % 2 === 0 });
  for (let i = 0; i < 8; i++) { const X = -16 + i * 5; pole(k, p, RJ.cx + s * X, y + 0.8 * s, 8.5 * s, pc(p, "#2a2622", "#04070e")); } k.strokeStyle = pc(p, "#2a2622", "#04070e"); k.lineWidth = 1.2; for (let i = 0; i < 7; i++) for (const dy of [0, 8]) wire(k, [RJ.cx + s * (-16 + i * 5), y + 0.8 * s - 8.5 * s * 0.94 + dy], [RJ.cx + s * (-11 + i * 5), y + 0.8 * s - 8.5 * s * 0.94 + dy], 16);
  { const ux = RJ.cx + s * (UST.X - 0.5); k.fillStyle = LAMP(p, 0.9); k.fillRect(ux, y - 2.6 * s, 0.9 * s, 1.4 * s); } // the ustaz's open door (lit)
  for (let i = 0; i < 40; i++) { const X = -15 + i * 0.75; const fx = RJ.cx + s * X, fy = y + 1.2 * s; k.fillStyle = pc(p, "#6a5a42", "#0a1020"); k.fillRect(fx - 2, fy - 0.9 * s, 4, 0.9 * s); } k.fillRect(RJ.cx + s * -15, y + 1.2 * s - 0.6 * s, 30 * s, 3); // fence along the far verge
}
function rRoad(c: C2, p: Pal, t: number) {
  // tarred kampung road Z 2.4..6.4 with edge lines faded, a verge, the longkang; live scroll of pebbles, leaves, a puddle by depth
  const yA = PJ(RJ, 0, 0, 9)[1], yB = PJ(RJ, 0, 0, 6.4)[1], yC = PJ(RJ, 0, 0, 2.4)[1], yD = PJ(RJ, 0, 0, 2.1)[1];
  c.fillStyle = pc(p, "#5a5a3a", "#0a1020"); c.fillRect(-300, yA, 1700, yB - yA); c.fillStyle = pc(p, "#6a6660", "#101828"); c.fillRect(-300, yB, 1700, yC - yB); c.fillStyle = pc(p, "#c4b8a0", "#18223a"); c.fillRect(-300, yC, 1700, 8); c.fillStyle = pc(p, "#2a2622", "#02040a"); c.fillRect(-300, yC + 8, 1700, yD - yC - 8); c.fillStyle = pc(p, "#4a4430", "#070c18"); c.fillRect(-300, yD, 1700, 2000 - yD);
  for (let i = 0; i < 260; i++) { const Z = lerp(2.5, 9, Math.pow(hash(i * 2.7), 1.3)), Xw = -30 + hash(i * 4.9) * 60, s = SC(RJ, Z), x = RJ.cx + s * (Xw - rCam(t)); const xx = ((x + 300) % 1700 + 1700) % 1700 - 300, y = PJ(RJ, 0, 0, Z)[1];
    if (Z > 6.4) { tussock(c, xx, y, 0.25 * s, 4, 0, i, pc(p, "#4a4a2e", "#070c18"), 1.4); continue; }
    c.fillStyle = lit(p) ? (hash(i * 5) > 0.5 ? "rgba(40,36,30,0.6)" : "rgba(220,210,190,0.35)") : "rgba(30,40,60,0.6)"; c.beginPath(); c.ellipse(xx, y, 0.03 * s * (0.5 + hash(i)), 0.012 * s, 0, 0, TAU); c.fill(); }
  for (let i = 0; i < 26; i++) { const Z = 2.6 + hash(i * 7.7) * 3.6, s = SC(RJ, Z), x = RJ.cx + s * (-12 + hash(i * 3.9) * 24 - rCam(t)), xx = ((x + 300) % 1700 + 1700) % 1700 - 300, y = PJ(RJ, 0, 0, Z)[1]; c.save(); c.translate(xx, y); c.rotate(hash(i) * TAU); c.scale(1, 0.35); c.fillStyle = pc(p, "#8a6a3a", "#0b1222"); c.beginPath(); c.ellipse(0, 0, 0.06 * s, 0.025 * s, 0, 0, TAU); c.fill(); c.restore(); } // fallen leaves
  { const s = SC(RJ, 4.4), x = RJ.cx + s * (-3.5 - rCam(t)), y = PJ(RJ, 0, 0, 4.4)[1]; c.fillStyle = pc(p, "#8a94a8", "#1a2440"); c.beginPath(); c.ellipse(x, y, 0.9 * s, 0.07 * s, 0, 0, TAU); c.fill(); }
  c.strokeStyle = pc(p, "rgba(230,224,200,0.35)", "rgba(80,90,120,0.3)"); c.lineWidth = 3; c.setLineDash([60, 50]); c.lineDashOffset = SC(RJ, 4.4) * rCam(t); c.beginPath(); c.moveTo(-300, PJ(RJ, 0, 0, 4.4)[1]); c.lineTo(1400, PJ(RJ, 0, 0, 4.4)[1]); c.stroke(); c.setLineDash([]);
}
type Seg = "clock" | "phone" | "room" | "road";
const wSeg = (t: number): Seg => (t < W_PHONE ? "clock" : t < W_ROOM ? "phone" : t < SEPULUH ? "room" : "road");
const W_J: Joints[] = [];
function waitShot(): Shot {
  return {
    name: "wait", a: WA, b: WB, dust: 0.35,
    draw: (c, p, u, t, L) => {
      const seg = wSeg(t), cr = cricketsOn(t);
      if (seg === "clock") { L(1); clockBig(c, p, t); moth(c, p, 820 + 40 * Math.sin(t * 1.2), 460 + 30 * Math.sin(t * 0.9), 9, 0.5 + 0.5 * Math.sin(t * 20)); return; }
      if (seg === "phone") { L(1); phoneInsert(c, p, t); return; }
      if (seg === "room") {
        L(1); cached(c, p, "h7_g_room", -120, -120, 1320, 2160, 0.6, (k) => gRoom(k, p));
        { const [x, y] = G(1.0, 2.4, GZB), r = 0.15 * GS(GZB), mins = 2 + (t - WA) / 60, hr = 9 + mins / 60; c.strokeStyle = pc(p, "#1a120c", "#04070e"); c.lineWidth = 3; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.sin((hr / 12) * TAU) * r * 0.5, y - Math.cos((hr / 12) * TAU) * r * 0.5); c.moveTo(x, y); c.lineTo(x + Math.sin((mins / 60) * TAU) * r * 0.78, y - Math.cos((mins / 60) * TAU) * r * 0.78); c.stroke(); }
        { const [ax, ay] = G(GD0, GDH, GZB), [bx] = G(GD1, 0, GZB); for (let m = 0; m < 5; m++) { const a = t * (1.2 + 0.2 * m) + m * 1.3; moth(c, p, (ax + bx) / 2 + Math.cos(a) * 80, ay + 40 + Math.sin(a * 1.3) * 30, 4, 0.5 + 0.5 * Math.sin(t * 20 + m), Math.sin(a) * 0.5); } }
        { const sc = [G(-1.36, 0.62, 5.14), G(-0.79, 0.62, 5.14), G(-0.79, 0.98, 5.14), G(-1.36, 0.98, 5.14)]; path(c, sc); c.fillStyle = pc(p, "#1a1e26", "#04060c"); c.fill(); } // TV now off
        { const xm = G(1.0, 0, 5.42)[0], ym = G(0, 0, 5.42)[1], Hm = 1.55 * GS(5.42); groundShadow(c, p, xm, ym + 2, 0.18 * Hm, 0.02 * Hm, 0.4);
          mak(c, p, xm, ym, Hm, p.fig, { dir: -1, head: 0.1 + 0.05 * Math.sin(t * 0.7), idle: { t, seed: 4, amount: 0.6 } }, { t, act: "worry", seed: 4 }); }
        { const Hk = 1.62 * GS(4.1), xk = G(-0.6, 0, 4.1)[0], yk = G(0, 0, 4.1)[1]; groundShadow(c, p, xk, yk + 3, 0.18 * Hk, 0.02 * Hk, 0.45);
          const J = kakak(c, p, xk, yk, Hk, p.fig, { dir: 1, torchOn: 1, head: 0.05, reachB: [xk + 0.02 * Hk, yk - 0.62 * Hk], gripB: "fist", idle: { t, seed: 6, amount: 0.5 } }, { t, act: "phone", seed: 6 });
          if (J) { const a = handAnchor(J, "F"); glowDot(c, a.x + 10, a.y, 70, 0.6, "180,210,255"); } }
        fg(c, p, L, () => { c.beginPath(); c.ellipse(1060, 1700, 90, 260, 0, 0, TAU); c.fill(); }, 8);
        return;
      }
      // ROAD
      L(0.4); { c.save(); c.translate(-SC(RJ, 60) * rCam(t), 0); cached(c, p, "h7_r_far", -1500, -300, 4200, 1120, 0.35, (k) => rFar(k, p)); c.restore(); }
      { const mx = 860, my = 260; glowDot(c, mx, my, 160, lit(p) ? 0.5 : 0.35, "220,230,255"); c.fillStyle = pc(p, "#fbf6e8", "#c8d6f4"); c.beginPath(); c.arc(mx, my, 26, 0, TAU); c.fill(); c.fillStyle = pc(p, "#141c34", "#02040a"); c.beginPath(); c.arc(mx + 12, my - 6, 24, 0, TAU); c.fill(); }
      for (let i = 0; i < 3; i++) { const q = ((t - SEPULUH) * 0.05 + i * 0.33) % 1; flyer(c, lerp(1150, -100, q), 360 + 80 * i, 16, 0.5 + 0.5 * Math.sin(t * 3 + i), pc(p, "#141420", "#020308")); }
      L(0.8); { c.save(); c.translate(-SC(RJ, 13) * rCam(t), 0); cached(c, p, "h7_r_mid", -1100, 300, 3400, 700, 0.4, (k) => rMid(k, p)); c.restore(); }
      { const s = SC(RJ, 13), y = PJ(RJ, 0, 0, 13)[1]; for (let m = 0; m < 4; m++) { const lx = RJ.cx + s * (UST.X - 0.05 - rCam(t)) + Math.cos(t * 1.3 + m * 1.6) * 20, ly = y - 2.5 * s + Math.sin(t * 1.7 + m) * 14; c.fillStyle = pc(p, "rgba(40,30,20,0.8)", "rgba(220,210,170,0.6)"); c.fillRect(lx, ly, 2, 2); } }
      fogBand(c, p, PJ(RJ, 0, 0, 10)[1], 50, lit(p) ? 0.25 : 0.3, t, 5);
      L(1); rRoad(c, p, t);
      fireflies(c, t, 8, 0, 1080, PJ(RJ, 0, 0, 12)[1], PJ(RJ, 0, 0, 7)[1], 21, 0.4 + 0.6 * cr);
      frog(c, p, RX(-1.0, 2.2, t), PJ(RJ, 0, 0, 2.25)[1], 24, cr * Math.pow(Math.max(0, Math.sin(t * 7.5)), 2), -1);
      // the men walking (far first), torches clicking on one by one, the ustaz waiting at his gate then falling in with them
      W_J.length = 0;
      const people: { Z: number; draw: () => void }[] = [];
      MEN.forEach((m, i) => people.push({ Z: m.Z, draw: () => {
        const s = SC(RJ, m.Z), Hp = m.hm * s, X = m.X0 - rDist(t), x = RX(X, m.Z, t), y = PJ(RJ, 0, 0, m.Z)[1], ph = (walkPhase(t) ?? 0) + i * 0.9, on = torchOn(i, t);
        groundShadow(c, p, x, y + 2, 0.17 * Hp, 0.02 * Hp, 0.4);
        const callQ = m.gB === "cupMouth" ? win(t, SEPULUH + 2.0, SEPULUH + 3.4, 0.3) : 0;
        const pose: SidePose = { dir: -1, walk: ph, stride: 0.82, torchOn: on, head: 0.08, gripB: callQ > 0.5 ? "cupMouth" : m.gB === "cupMouth" ? "relaxed" : m.gB, jaw: callQ * Math.max(0, Math.sin(t * 6)) * 0.6, idle: { t, seed: m.seed, amount: 0.4 } };
        const J = orang(c, p, x, y, Hp, p.fig, pose, { t, seed: m.seed, torch: true, role: m.role }); W_J[i] = J;
        if (m.gB === "rope") { const a = handAnchor(J, "B"); c.strokeStyle = pc(p, "#7a5a3a", "#0a1020"); c.lineWidth = 0.02 * Hp; c.beginPath(); c.moveTo(a.x + 0.35 * Hp, a.y - 0.5 * Hp); c.lineTo(a.x - 0.3 * Hp, a.y + 0.45 * Hp); c.stroke(); } // a long stick to probe the bushes
      } }));
      people.push({ Z: UST.Z, draw: () => {
        const s = SC(RJ, UST.Z), Hp = UST.hm * s, walking = t >= U_WALK, X = UST.X - (walking ? rDist(t) - rDist(U_WALK) : 0), x = RX(X, UST.Z, t), y = PJ(RJ, 0, 0, UST.Z)[1], tq = settle(t, USTAZ, U_WALK, 0, 1, 0.02);
        groundShadow(c, p, x, y + 2, 0.17 * Hp, 0.02 * Hp, 0.4);
        let J: Joints | null = null;
        turned(c, x, 1, tq, (d) => { J = ustaz(c, p, x, y, Hp, p.fig, { dir: d, walk: walking ? walkPhase(t) ?? undefined : undefined, stride: 0.82, head: 0.05, gripB: "relaxed", curlB: 0.6, gripF: walking ? undefined : "wave", gt: t, reachF: walking || t > USTAZ + 0.3 ? undefined : [x + 0.22 * Hp, y - 0.85 * Hp], idle: { t, seed: 8, amount: 0.5 } }, { t, act: "stand", seed: 8 }); });
        const Ju = J as Joints | null; if (Ju) { const a = handAnchor(Ju, "B"); for (let i = 0; i < 22; i++) { const ang = (i / 22) * TAU, bx = a.x + Math.sin(ang) * 0.025 * Hp, by = a.y + 0.05 * Hp - Math.cos(ang) * 0.05 * Hp + 0.003 * Hp * Math.sin(t * 2); c.fillStyle = pc(p, "#6a4a2a", "#0a1020"); c.beginPath(); c.arc(bx, by, Math.max(1.4, 0.0055 * Hp), 0, TAU); c.fill(); } } // tasbih beads
      } });
      people.sort((a, b) => b.Z - a.Z).forEach((q) => q.draw());
      fg(c, p, L, () => { tussock(c, -30, 1990, 360, 14, 0.06 * Math.sin(t), 430, p.fig, 8); tussock(c, 1110, 1990, 320, 12, 0.05 * Math.sin(t + 1), 440, p.fig, 8); }, 8);
    },
    lights: (u, t) => {
      const seg = wSeg(t);
      if (seg === "clock") return [{ k: "spot", x: 540, y: 720, r: 900, i: 0.75, col: KITCHEN }, { k: "spot", x: 300, y: 500, r: 500, i: 0.3, col: [255, 246, 226] }];
      if (seg === "phone") return [{ k: "spot", x: 540, y: 960, r: 700, i: 0.95, col: [190, 215, 255] }, { k: "spot", x: 540, y: 1300, r: 600, i: 0.3, col: WARM }];
      if (seg === "room") { const [ax, ay] = G((GD0 + GD1) / 2, 1.6, GZB); return [{ k: "spot", x: 560, y: 560, r: 1300, i: 0.5, col: KITCHEN }, { k: "spot", x: ax, y: ay, r: 300, i: 0.45, col: WARM }, { k: "spot", x: G(-0.6, 1.5, 4.1)[0] + 60, y: G(0, 1.5, 4.1)[1], r: 240, i: 0.5, col: [180, 210, 255] }]; }
      const ls: Light[] = [{ k: "spot", x: 860, y: 260, r: 700, i: 0.35, col: MOON }, { k: "spot", x: 540, y: 1100, r: 1000, i: 0.16, col: MOON }, { k: "spot", x: RX(UST.X, 13, t), y: PJ(RJ, 0, 1.8, 13)[1], r: 260, i: 0.5, col: WARM }];
      W_J.forEach((J, i) => { if (!J) return; const on = torchOn(i, t); if (on <= 0.01) return; const L0 = torchConeOf(J, 380 - i * 30, 120 - i * 10, 0.75 * on * flick(t, []), TORCH, 0.6); if (L0) ls.push(L0); });
      return ls;
    },
    amb: (u, t) => (wSeg(t) === "road" ? 0.08 : 0.1),
    cam: (u, t) => { const seg = wSeg(t); if (seg === "clock") return { z: move(t, WA, W_PHONE, 1.08, 1.16), cx: 540, cy: 860, rot: 0 }; if (seg === "phone") return { z: move(t, W_PHONE, W_ROOM, 1.06, 1.1), cx: 540, cy: 960, rot: 0 };
      if (seg === "room") return { z: move(t, W_ROOM, SEPULUH, 1.1, 1.14), cx: 600, cy: 1000, rot: 0 }; return { z: move(t, SEPULUH, WB, 1.06, 1.1), cx: 540, cy: move(t, SEPULUH, WB, 940, 920), rot: 0 }; },
  };
}

// ================================================================== (stubs replaced below)
const stub = (name: string): Shot => { const [a, b] = SHOT_RANGE(name); return { name, a, b, draw: (c, p) => { c.fillStyle = p.sky; c.fillRect(-W, -H, 3 * W, 3 * H); }, lights: () => [], amb: () => 0.6, cam: () => ({ z: 1.05, cx: W / 2, cy: H / 2, rot: 0 }) }; };
void TL; void MOON; void TORCH; void TV; void flick; void settle; void walkPhase; void walkDistance; void handAnchor; void torchConeOf; void mak; void kakak; void orang; void ustaz;
export type _J = Joints; export type _S = SidePose;
export const SHOTS_A: Shot[] = [hookShot(), titleShot(), kitchenShot(), grumbleShot(), engineShot(), waitShot()];
