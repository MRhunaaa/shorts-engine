// Horror9 "Laung Azan" (Tinta Suluh 06), shots A: hook, place, yasin, noise, scream, phones. QUALITY v2 + analytics rules.
// Every time comes from timeline.json via types.ts (CUE / SHOT_RANGE / breathPhase / cricketsOn / mist). Two passes (dark navy / lit
// woodcut paper) multiplied by the light map; parallax L(depth); static detail cached ONCE per pass (p.mode) in offscreen canvases, only
// living details drawn per frame. People come from ./cast (horror7 RIG v4 cast). Minors: hysteria ONLY as shadows on a curtain, no faces.
import { C2, Pal } from "../horror1/paint";
import { Shot, Light, RGB, SHOT_RANGE, CUE, MOON, WARM, FLUO, SURAU, PHONE, CORRIDOR, DAWN, move, settle, cricketsOn, mist, win, breathPhase } from "./types";
import { lit, fg, fogBand, hash, clamp, lerp, cuts, gust } from "./kit";
import { kakak, adik, ustaz, orang, drawHand, SidePose, Joints } from "./cast";

const TAU = Math.PI * 2;
type P2 = [number, number];
type V3 = [number, number, number];
const pc = (p: Pal, l: string, d: string) => (lit(p) ? l : d);
const ink = (p: Pal, a = 1) => (lit(p) ? `rgba(22,14,10,${a})` : `rgba(2,4,9,${a})`);
const shade = (p: Pal, a = 0.4) => (lit(p) ? `rgba(26,16,10,${a})` : `rgba(0,0,0,${a * 0.9})`);
const carve = (p: Pal, a = 1) => (lit(p) ? `rgba(240,228,200,${0.55 * a})` : `rgba(84,104,142,${0.28 * a})`);
const sst = (a: number, b: number, x: number) => { const q = clamp((x - a) / (b - a)); return q * q * (3 - 2 * q); };
const pos = (x: number) => Math.max(0, x);

// palette
const WALL = (p: Pal) => pc(p, "#ddd3b8", "#0c1324"), WALL2 = (p: Pal) => pc(p, "#a9b89c", "#0a1120"), CEIL = (p: Pal) => pc(p, "#cfc6ae", "#080d1a");
const FLOOR = (p: Pal) => pc(p, "#bdb096", "#080c18"), IRON = (p: Pal) => pc(p, "#4e636c", "#060b16"), IRON2 = (p: Pal) => pc(p, "#6d838a", "#0a1222");
const MATT = (p: Pal) => pc(p, "#d9cba6", "#131b2e"), MATT2 = (p: Pal) => pc(p, "#b9a984", "#0f1628"), LOCK = (p: Pal) => pc(p, "#8a9a8c", "#0b1222"), LOCK2 = (p: Pal) => pc(p, "#6f7f72", "#080e1c");
const WOOD = (p: Pal) => pc(p, "#9a6e44", "#0d1220"), WOOD2 = (p: Pal) => pc(p, "#74502e", "#090e1a"), PAPER = (p: Pal) => pc(p, "#f3ecd8", "#1c2640");
const CLOTHS = ["#8a5a4a", "#5a6a8a", "#7a7a50", "#9a7a5a", "#6a5a7a", "#4f7a6a"];
const cloth = (p: Pal, i: number) => pc(p, CLOTHS[((i % 6) + 6) % 6], "#0e1528");
const WHITE = (p: Pal) => pc(p, "#efe8d6", "#1c2640");

// ------------------------------------------------------------------ offscreen caches (per key + pass)
const CACHE = new Map<string, HTMLCanvasElement>();
function cached(c: C2, p: Pal, key: string, x: number, y: number, w: number, h: number, s: number, fn: (k: C2) => void) {
  const id = key + "|" + p.mode; let cv = CACHE.get(id);
  if (!cv) { cv = document.createElement("canvas"); cv.width = Math.ceil(w * s); cv.height = Math.ceil(h * s); const k = cv.getContext("2d")!; k.setTransform(s, 0, 0, s, -x * s, -y * s); k.lineCap = "round"; k.lineJoin = "round"; fn(k); CACHE.set(id, cv); }
  c.drawImage(cv, x, y, w, h);
}
function cachedBlur(c: C2, p: Pal, key: string, x: number, y: number, w: number, h: number, s: number, blur: number, fn: (k: C2) => void) {
  cached(c, p, key, x, y, w, h, s, (k) => {
    const tmp = document.createElement("canvas"); tmp.width = Math.ceil(w * s); tmp.height = Math.ceil(h * s); const q = tmp.getContext("2d")!; q.setTransform(s, 0, 0, s, -x * s, -y * s); q.lineCap = "round"; q.lineJoin = "round"; fn(q);
    k.save(); k.setTransform(1, 0, 0, 1, 0, 0); k.filter = `blur(${blur * s}px)`; k.drawImage(tmp, 0, 0); k.restore(); k.filter = "none";
  });
}
const FULL = (c: C2, p: Pal, key: string, fn: (k: C2) => void, s = 0.5) => cached(c, p, key, -260, -260, 1600, 2440, s, fn);
const FULLB = (c: C2, p: Pal, key: string, blur: number, fn: (k: C2) => void, s = 0.45) => cachedBlur(c, p, key, -260, -260, 1600, 2440, s, blur, fn);

// ------------------------------------------------------------------ small life kit
function glowDot(c: C2, x: number, y: number, r: number, a: number, rgb = "255,214,160") {
  if (a <= 0.003 || r <= 0) return;
  const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${rgb},${clamp(a)})`); g.addColorStop(0.25, `rgba(${rgb},${clamp(a * 0.45)})`); g.addColorStop(1, `rgba(${rgb},0)`);
  c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r);
}
function moth(c: C2, p: Pal, x: number, y: number, s: number, flap: number, rot = 0) {
  c.save(); c.translate(x, y); c.rotate(rot); c.fillStyle = pc(p, "#3a2c1e", "#0a0e18"); const wv = s * (0.3 + 0.7 * flap);
  c.beginPath(); c.ellipse(-wv * 0.55, 0, wv * 0.6, s * 0.42, 0.5, 0, TAU); c.ellipse(wv * 0.55, 0, wv * 0.6, s * 0.42, -0.5, 0, TAU); c.fill(); c.restore();
}
function moths(c: C2, p: Pal, x: number, y: number, rad: number, n: number, t: number, s: number, seed: number) {
  for (let m = 0; m < n; m++) { const a = t * (1.1 + 0.27 * m) + m * 2.1 + seed; moth(c, p, x + Math.cos(a) * rad * (0.6 + 0.4 * hash(m + seed)), y + Math.sin(a * 1.3) * rad * 0.35, s, 0.5 + 0.5 * Math.sin(t * 19 + m), Math.sin(a) * 0.5); }
}
function cicak(c: C2, p: Pal, x: number, y: number, s: number, rot: number, t: number) {
  c.save(); c.translate(x, y); c.rotate(rot); c.fillStyle = pc(p, "#8a7a5e", "#141c2e"); c.strokeStyle = c.fillStyle as string; c.lineCap = "round";
  c.beginPath(); c.ellipse(0, 0, s * 0.5, s * 0.11, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(s * 0.55, 0, s * 0.14, s * 0.1, 0, 0, TAU); c.fill();
  c.lineWidth = s * 0.07; c.beginPath(); c.moveTo(-s * 0.45, 0); c.quadraticCurveTo(-s * 0.8, s * 0.1 * Math.sin(t * 0.8), -s * 1.1, s * 0.18); c.stroke();
  c.lineWidth = s * 0.05; const st = 0.08 * Math.sin(t * 1.3); for (const [a, b] of [[0.25, 1], [0.25, -1], [-0.3, 1], [-0.3, -1]]) { c.beginPath(); c.moveTo(a * s, 0); c.lineTo(a * s + (0.12 + st * b) * s, b * 0.25 * s); c.stroke(); }
  c.restore();
}
function tasbih(c: C2, p: Pal, x: number, y: number, s: number, t: number) {
  const r = 26 * s, sw = 0.1 * Math.sin(t * 0.8); c.fillStyle = pc(p, "#5a3a22", "#0a0e1a");
  for (let k = 0; k < 33; k++) { const a = (k / 33) * TAU, bx = x + Math.sin(a) * r * 1.3 + sw * (1 - Math.cos(a)) * r * 0.3, by = y + (1 - Math.cos(a)) * r * 0.45; c.beginPath(); c.arc(bx, by, 2.6 * s, 0, TAU); c.fill(); }
  c.fillRect(x - 1.5 * s + sw * 20 * s, y + 0.9 * r, 3 * s, 12 * s); c.beginPath(); c.moveTo(x - 5 * s + sw * 20 * s, y + 0.9 * r + 24 * s); c.lineTo(x + sw * 20 * s, y + 0.9 * r + 10 * s); c.lineTo(x + 5 * s + sw * 20 * s, y + 0.9 * r + 24 * s); c.fill();
}
/** wall clock (face, ticks, hands; second hand ticks with t) */
function clock(c: C2, p: Pal, x: number, y: number, r: number, t: number, hr = 4.7) {
  c.fillStyle = pc(p, "#f6f0e0", "#1a2238"); c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.strokeStyle = ink(p); c.lineWidth = Math.max(1, r * 0.12); c.stroke();
  c.lineWidth = Math.max(0.6, r * 0.05); c.beginPath(); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; c.moveTo(x + Math.cos(a) * r * 0.78, y + Math.sin(a) * r * 0.78); c.lineTo(x + Math.cos(a) * r * 0.9, y + Math.sin(a) * r * 0.9); } c.stroke();
  const hand = (a: number, L: number, w: number, col: string) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a - Math.PI / 2) * L, y + Math.sin(a - Math.PI / 2) * L); c.stroke(); };
  hand((hr / 12) * TAU, r * 0.5, Math.max(1, r * 0.1), ink(p)); hand(((hr * 60) % 60 / 60) * TAU, r * 0.75, Math.max(0.8, r * 0.07), ink(p)); hand((Math.floor(t) / 60) * TAU, r * 0.82, Math.max(0.5, r * 0.03), pc(p, "#a82a1a", "#4a2a3a"));
}
/** ceiling fan seen from below/side: hub + 3 blades rotating (ellipse projection) */
function ceilFan(c: C2, p: Pal, x: number, y: number, r: number, t: number, spd = 2.2, rod = 0) {
  c.strokeStyle = pc(p, "#3a3a36", "#070b16"); c.lineWidth = Math.max(1, r * 0.05); c.beginPath(); c.moveTo(x, y - rod); c.lineTo(x, y); c.stroke();
  c.fillStyle = pc(p, "#5a5a52", "#0a0f1c");
  for (let i = 0; i < 3; i++) { const a = t * spd + (i / 3) * TAU, ex = x + Math.cos(a) * r, ey = y + Math.sin(a) * r * 0.22, w = r * 0.13;
    c.beginPath(); c.moveTo(x, y); c.lineTo(ex - Math.sin(a) * w, ey + Math.cos(a) * w * 0.22); c.lineTo(ex + Math.sin(a) * w, ey - Math.cos(a) * w * 0.22); c.closePath(); c.fill(); }
  c.fillStyle = pc(p, "#2a2a26", "#05080f"); c.beginPath(); c.ellipse(x, y, r * 0.14, r * 0.07, 0, 0, TAU); c.fill();
  if (lit(p)) { c.strokeStyle = "rgba(30,30,26,0.18)"; c.lineWidth = r * 0.08; c.beginPath(); c.ellipse(x, y, r * 0.85, r * 0.19, 0, 0, TAU); c.stroke(); } // motion blur disc
}
/** fluorescent tube in a batten, b = brightness 0..1 */
function tube(c: C2, p: Pal, x: number, y: number, w: number, b: number) {
  c.fillStyle = pc(p, "#8a867a", "#121a2c"); c.fillRect(x - w * 0.54, y - w * 0.035, w * 1.08, w * 0.03);
  c.fillStyle = b > 0.05 ? `rgba(${lit(p) ? "255,253,244" : "214,236,232"},${0.25 + 0.75 * b})` : pc(p, "#c8c4b6", "#1a2236");
  c.fillRect(x - w * 0.5, y - w * 0.008, w, w * 0.04);
  glowDot(c, x, y, w * 0.9, 0.28 * b, "215,240,230");
}

// ------------------------------------------------------------------ pinhole projection (metres -> px): X right, Y up, Z depth
type Pj = { f: number; hy: number; hc: number; cx: number };
const PJ = (j: Pj, X: number, Y: number, Z: number): P2 => [j.cx + (j.f * X) / Z, j.hy - (j.f * (Y - j.hc)) / Z];
const SC = (j: Pj, Z: number) => j.f / Z;
function poly3(k: C2, j: Pj, pts: V3[]) { k.beginPath(); pts.forEach((q, i) => { const [x, y] = PJ(j, q[0], q[1], q[2]); if (i) k.lineTo(x, y); else k.moveTo(x, y); }); k.closePath(); }
function fill3(k: C2, p: Pal, j: Pj, pts: V3[], fill: string, edge = 0) { poly3(k, j, pts); k.fillStyle = fill; k.fill(); if (edge) { k.strokeStyle = ink(p, lit(p) ? 0.75 : 0.9); k.lineWidth = edge; k.stroke(); } }
function line3(k: C2, j: Pj, a: V3, b: V3) { const A = PJ(j, a[0], a[1], a[2]), B = PJ(j, b[0], b[1], b[2]); k.moveTo(A[0], A[1]); k.lineTo(B[0], B[1]); }
/** axis-aligned box: draws the faces visible from a camera at X=0,Y=hc,Z=0 (side, top/bottom, then the near face) */
function box3(k: C2, p: Pal, j: Pj, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, front: string, side: string, top: string, edge = 1.2) {
  if (x0 > 0) fill3(k, p, j, [[x0, y0, z0], [x0, y1, z0], [x0, y1, z1], [x0, y0, z1]], side, edge);
  else if (x1 < 0) fill3(k, p, j, [[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]], side, edge);
  if (y1 < j.hc) fill3(k, p, j, [[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], top, edge);
  else if (y0 > j.hc) fill3(k, p, j, [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], top, edge);
  fill3(k, p, j, [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]], front, edge);
}
/** woodcut hatch lines inside a projected quad (lit pass only) */
function hatch3(k: C2, p: Pal, j: Pj, pts: V3[], n: number, a = 0.22, w = 1) {
  if (!lit(p)) return; k.save(); poly3(k, j, pts); k.clip(); k.strokeStyle = `rgba(30,20,12,${a})`; k.lineWidth = w; k.beginPath();
  for (let i = 0; i <= n; i++) { const q = i / n, A: V3 = [lerp(pts[0][0], pts[1][0], q), lerp(pts[0][1], pts[1][1], q), lerp(pts[0][2], pts[1][2], q)], B: V3 = [lerp(pts[3][0], pts[2][0], q), lerp(pts[3][1], pts[2][1], q), lerp(pts[3][2], pts[2][2], q)]; line3(k, j, A, B); }
  k.stroke(); k.restore();
}

// ================================================================== THE DORM (asrama puteri): one hall, bunks both sides, lockers in the gaps
const DXW = 2.6, DEND = 17, DCEIL = 3.1, DZ0 = 1.6, DSTEP = 1.8, DROWS = 8, BDEP = 0.95;
const rowZ = (i: number) => DZ0 + i * DSTEP;
const TUBES = [2.5, 5.5, 8.5, 11.5, 14.5];
const FANS = [4.0, 10.0];
function dormShell(k: C2, p: Pal, j: Pj) {
  k.fillStyle = WALL(p); k.fillRect(-300, -300, 1700, 2560);
  const z0 = 0.35;
  // ceiling + battens, floor + tiles, walls with a two-tone dado line
  fill3(k, p, j, [[-DXW, DCEIL, z0], [DXW, DCEIL, z0], [DXW, DCEIL, DEND], [-DXW, DCEIL, DEND]], CEIL(p));
  k.strokeStyle = ink(p, lit(p) ? 0.25 : 0.5); k.lineWidth = 1.2; k.beginPath(); for (let z = 1.2; z < DEND; z += 1.2) line3(k, j, [-DXW, DCEIL, z], [DXW, DCEIL, z]); line3(k, j, [-0.6, DCEIL, z0], [-0.6, DCEIL, DEND]); line3(k, j, [0.6, DCEIL, z0], [0.6, DCEIL, DEND]); k.stroke();
  fill3(k, p, j, [[-DXW, 0, z0], [DXW, 0, z0], [DXW, 0, DEND], [-DXW, 0, DEND]], FLOOR(p));
  k.strokeStyle = lit(p) ? "rgba(40,30,20,0.22)" : "rgba(60,80,120,0.12)"; k.lineWidth = 1; k.beginPath();
  for (let x = -DXW; x <= DXW + 0.01; x += 0.4) line3(k, j, [x, 0, z0], [x, 0, DEND]); for (let z = 0.4; z < DEND; z += 0.4) line3(k, j, [-DXW, 0, z], [DXW, 0, z]); k.stroke();
  if (lit(p)) { k.fillStyle = "rgba(60,40,24,0.12)"; for (let i = 0; i < 160; i++) { const x = -DXW + hash(i * 3.7) * 2 * DXW, z = 0.6 + hash(i * 1.9) * 15, [px, py] = PJ(j, x, 0, z), r = 1.2 * SC(j, z) / 300; k.beginPath(); k.arc(px, py, Math.max(0.6, r * 3), 0, TAU); k.fill(); } } // terrazzo flecks
  for (const s of [-1, 1]) {
    fill3(k, p, j, [[s * DXW, 0, z0], [s * DXW, DCEIL, z0], [s * DXW, DCEIL, DEND], [s * DXW, 0, DEND]], WALL(p));
    fill3(k, p, j, [[s * DXW, 0, z0], [s * DXW, 1.05, z0], [s * DXW, 1.05, DEND], [s * DXW, 0, DEND]], WALL2(p));
    k.strokeStyle = ink(p, 0.6); k.lineWidth = 1.5; k.beginPath(); line3(k, j, [s * DXW, 1.05, z0], [s * DXW, 1.05, DEND]); line3(k, j, [s * DXW, 0.1, z0], [s * DXW, 0.1, DEND]); line3(k, j, [s * DXW, DCEIL, z0], [s * DXW, DCEIL, DEND]); line3(k, j, [s * DXW, 0, z0], [s * DXW, 0, DEND]); k.stroke();
    // louvre windows above the lockers (in each gap) + curtains tied to the sides
    for (let i = 0; i < DROWS - 1; i++) {
      const za = rowZ(i) + BDEP + 0.08, zb = rowZ(i + 1) - 0.08, ya = 1.95, yb = 2.85;
      fill3(k, p, j, [[s * DXW, ya, za], [s * DXW, yb, za], [s * DXW, yb, zb], [s * DXW, ya, zb]], pc(p, "#b9c3c4", "#16233e"), 1.5);
      k.strokeStyle = pc(p, "rgba(40,40,36,0.7)", "rgba(4,6,12,0.9)"); k.lineWidth = 1.4; k.beginPath(); for (let q = 1; q < 8; q++) { const y = lerp(ya, yb, q / 8); line3(k, j, [s * DXW, y, za], [s * DXW, y - 0.05, zb]); } line3(k, j, [s * DXW, ya, (za + zb) / 2], [s * DXW, yb, (za + zb) / 2]); k.stroke();
      for (const [zc, w] of [[za, 0.12], [zb - 0.12, 0.12]] as [number, number][]) fill3(k, p, j, [[s * (DXW - 0.02), 1.8, zc], [s * (DXW - 0.02), 2.95, zc], [s * (DXW - 0.02), 2.95, zc + w], [s * (DXW - 0.02), 1.8, zc + w]], cloth(p, i + (s > 0 ? 3 : 0)));
      k.strokeStyle = ink(p, 0.5); k.lineWidth = 1; k.beginPath(); line3(k, j, [s * (DXW - 0.03), 2.96, za - 0.05], [s * (DXW - 0.03), 2.96, zb + 0.05]); k.stroke(); // curtain rod
    }
    // wall switches + power points, a notice of rules near the end
    for (let i = 0; i < 4; i++) { const z = rowZ(i * 2) - 0.25; fill3(k, p, j, [[s * DXW, 1.3, z], [s * DXW, 1.42, z], [s * DXW, 1.42, z + 0.08], [s * DXW, 1.3, z + 0.08]], pc(p, "#f0ead8", "#1a2236"), 0.8); }
  }
  // end wall: dark doorway, door frame, exit sign, notice board with duty rosters, clock, extinguisher, water dispenser, bin, flip-flops
  fill3(k, p, j, [[-DXW, 0, DEND], [DXW, 0, DEND], [DXW, DCEIL, DEND], [-DXW, DCEIL, DEND]], WALL(p), 1.5);
  fill3(k, p, j, [[-DXW, 0, DEND], [DXW, 0, DEND], [DXW, 1.05, DEND], [-DXW, 1.05, DEND]], WALL2(p));
  fill3(k, p, j, [[-0.55, 0, DEND], [0.55, 0, DEND], [0.55, 2.15, DEND], [-0.55, 2.15, DEND]], pc(p, "#2a2018", "#020309"), 2);
  fill3(k, p, j, [[-0.62, 2.15, DEND], [0.62, 2.15, DEND], [0.62, 2.22, DEND], [-0.62, 2.22, DEND]], WOOD2(p));
  fill3(k, p, j, [[-0.3, 2.4, DEND], [0.3, 2.4, DEND], [0.3, 2.6, DEND], [-0.3, 2.6, DEND]], pc(p, "#3a8a5a", "#0c2a20"), 1);
  { const [ex, ey] = PJ(j, 0, 2.5, DEND), sc = SC(j, DEND); k.fillStyle = pc(p, "#f4f0e0", "#7ab89a"); k.font = `700 ${Math.max(4, Math.round(0.11 * sc))}px Arial, sans-serif`; k.textAlign = "center"; k.textBaseline = "middle"; k.fillText("KELUAR", ex, ey); }
  fill3(k, p, j, [[-2.2, 1.15, DEND], [-0.95, 1.15, DEND], [-0.95, 1.95, DEND], [-2.2, 1.95, DEND]], pc(p, "#9a7a52", "#0e1424"), 1.5);
  for (let i = 0; i < 7; i++) { const x0 = -2.12 + (i % 4) * 0.29, y0 = 1.22 + Math.floor(i / 4) * 0.36; fill3(k, p, j, [[x0, y0, DEND], [x0 + 0.24, y0, DEND], [x0 + 0.24, y0 + 0.3, DEND], [x0, y0 + 0.3, DEND]], PAPER(p));
    k.strokeStyle = ink(p, 0.35); k.lineWidth = 0.8; k.beginPath(); for (let l = 0; l < 5; l++) line3(k, j, [x0 + 0.03, y0 + 0.24 - l * 0.045, DEND], [x0 + 0.03 + 0.18 * hash(i * 9 + l), y0 + 0.24 - l * 0.045, DEND]); k.stroke(); }
  box3(k, p, j, 1.05, 1.2, 0.12, 0.62, DEND - 0.15, DEND - 0.02, pc(p, "#b8392a", "#2a1220"), pc(p, "#8a2a20", "#1e0c18"), pc(p, "#8a2a20", "#1e0c18"), 1);
  box3(k, p, j, 1.6, 1.95, 0, 1.05, DEND - 0.4, DEND - 0.02, pc(p, "#e6e2d6", "#162038"), pc(p, "#c6c2b6", "#101830"), pc(p, "#c6c2b6", "#101830"), 1);
  box3(k, p, j, 1.68, 1.87, 1.05, 1.42, DEND - 0.32, DEND - 0.1, pc(p, "rgba(170,200,220,0.8)", "#1a2a48"), pc(p, "rgba(150,180,200,0.8)", "#14223e"), pc(p, "#9ab0c0", "#14223e"), 1);
  box3(k, p, j, -0.95, -0.7, 0, 0.45, DEND - 0.35, DEND - 0.1, pc(p, "#4a6a5a", "#0a1420"), pc(p, "#3a5a4a", "#08101c"), pc(p, "#2a3a32", "#060c16"), 1);
}
/** iron double-decker bunk (head to the wall, foot to the aisle) with mattresses, rails, ladder, net, towel, uniform; occ = live figure slots */
type BunkO = { lumpLo?: boolean; lumpHi?: boolean; netLo?: boolean; netHi?: boolean };
function bunk(k: C2, p: Pal, j: Pj, s: number, i: number, o: BunkO) {
  const z0 = rowZ(i), z1 = z0 + BDEP, xw = s * (DXW - 0.05), xf = s * 0.85, xa = Math.min(xw, xf), xb = Math.max(xw, xf), sd = i * 7 + (s > 0 ? 3 : 0);
  const pw = (z: number) => Math.max(1.2, 0.045 * SC(j, z));
  const post = (x: number, z: number) => { k.strokeStyle = IRON(p); k.lineWidth = pw(z); k.lineCap = "butt"; k.beginPath(); line3(k, j, [x, 0, z], [x, 1.8, z]); k.stroke(); k.lineCap = "round";
    if (lit(p)) { k.strokeStyle = "rgba(230,236,230,0.35)"; k.lineWidth = pw(z) * 0.25; k.beginPath(); line3(k, j, [x - s * 0.012, 0.05, z], [x - s * 0.012, 1.75, z]); k.stroke(); }
    const [fx, fy] = PJ(j, x, 0, z); k.fillStyle = IRON2(p); k.fillRect(fx - pw(z) * 0.8, fy - pw(z) * 0.4, pw(z) * 1.6, pw(z) * 0.5); };
  post(xw, z1); post(xf, z1);
  // under the lower bunk: pail with toiletries, a shoe box, slippers in front on the floor
  { const xp = s * 1.75, zp = z0 + 0.5; box3(k, p, j, xp - 0.16, xp + 0.16, 0, 0.26, zp - 0.15, zp + 0.15, cloth(p, sd + 1), cloth(p, sd + 2), shade(p, 0.6), 1);
    k.fillStyle = pc(p, "#e8e0c8", "#1a2236"); const [bx, by] = PJ(j, xp - 0.05, 0.3, zp - 0.1), sc = SC(j, zp); k.fillRect(bx, by, 0.04 * sc, 0.09 * sc); k.fillStyle = pc(p, "#c85a4a", "#24142a"); k.fillRect(bx + 0.06 * sc, by + 0.02 * sc, 0.035 * sc, 0.07 * sc);
    box3(k, p, j, s * 1.05 - 0.2, s * 1.05 + 0.2, 0, 0.14, z0 + 0.25, z0 + 0.6, pc(p, "#b49a72", "#101828"), pc(p, "#9a8060", "#0c1424"), pc(p, "#c8ae86", "#121a2c"), 1); }
  for (let q = 0; q < 2; q++) { const xs = s * (0.62 - 0.05 * q), zs = z0 + 0.25 + q * 0.18, sc = SC(j, zs), [sx, sy] = PJ(j, xs, 0, zs); k.fillStyle = cloth(p, sd + q * 2); k.beginPath(); k.ellipse(sx, sy, 0.05 * sc, 0.025 * sc, 0, 0, TAU); k.ellipse(sx + 0.12 * sc * s, sy + 0.004 * sc, 0.05 * sc, 0.025 * sc, 0, 0, TAU); k.fill(); }
  // lower bed: frame + mattress + pillow + folded blanket or a sleeper's mound
  box3(k, p, j, xa, xb, 0.28, 0.33, z0, z1, IRON(p), IRON(p), IRON(p), 0.8);
  box3(k, p, j, xa + 0.02, xb - 0.02, 0.33, 0.47, z0 + 0.03, z1 - 0.03, MATT(p), MATT2(p), MATT(p), 1);
  hatch3(k, p, j, [[xa, 0.33, z0 + 0.03], [xb, 0.33, z0 + 0.03], [xb, 0.47, z0 + 0.03], [xa, 0.47, z0 + 0.03]], 22, 0.12);
  const pillow = (y: number) => box3(k, p, j, s > 0 ? xw - 0.5 : xw, s > 0 ? xw : xw + 0.5, y, y + 0.12, z0 + 0.12, z1 - 0.12, WHITE(p), pc(p, "#d8d0bc", "#141c30"), WHITE(p), 1);
  pillow(0.47);
  if (o.lumpLo) mound(k, p, j, s, z0, 0.47, sd); else box3(k, p, j, s * 1.0 - 0.18, s * 1.0 + 0.18, 0.47, 0.6, z0 + 0.15, z1 - 0.2, cloth(p, sd), cloth(p, sd + 1), cloth(p, sd), 1);
  // upper bed
  box3(k, p, j, xa, xb, 1.22, 1.27, z0, z1, IRON(p), IRON(p), IRON(p), 0.8);
  box3(k, p, j, xa + 0.02, xb - 0.02, 1.27, 1.41, z0 + 0.03, z1 - 0.03, MATT(p), MATT2(p), MATT(p), 1);
  pillow(1.41);
  if (o.lumpHi) mound(k, p, j, s, z0, 1.41, sd + 5);
  // nets (translucent, hung from the frame; front + aisle faces), gathered folds, mesh
  if (o.netLo !== false) net(k, p, j, s, z0, z1, xf, xw, 0.47, 1.2, sd);
  if (o.netHi) net(k, p, j, s, z0, z1, xf, xw, 1.41, 2.25, sd + 9);
  else { k.strokeStyle = pc(p, "rgba(240,236,224,0.6)", "rgba(90,110,150,0.4)"); k.lineWidth = Math.max(1, 0.03 * SC(j, z0)); k.beginPath(); const [a1, a2] = PJ(j, xf, 2.2, z0 + 0.1), [b1, b2] = PJ(j, xf, 1.6, z0 + 0.15); k.moveTo(a1, a2); k.quadraticCurveTo(a1 + s * 6, (a2 + b2) / 2, b1, b2); k.stroke(); } // net knotted up
  // towel on the foot rail, uniform on a hanger on the upper rail, telekung on a line
  { const sc = SC(j, z0 + 0.3), [tx, ty] = PJ(j, xf, 1.18, z0 + 0.3); k.fillStyle = cloth(p, sd + 4); k.beginPath(); k.moveTo(tx - 0.12 * sc, ty); k.lineTo(tx + 0.12 * sc, ty); k.lineTo(tx + 0.13 * sc, ty + 0.42 * sc); k.lineTo(tx - 0.11 * sc, ty + 0.4 * sc); k.closePath(); k.fill();
    if (lit(p)) { k.strokeStyle = "rgba(30,20,12,0.4)"; k.lineWidth = 1; k.beginPath(); for (let q = 1; q < 4; q++) { k.moveTo(tx - 0.11 * sc, ty + q * 0.1 * sc); k.lineTo(tx + 0.12 * sc, ty + q * 0.1 * sc); } k.stroke(); } }
  if (hash(sd * 1.3) < 0.6) { const zc = z0 + 0.02, xc = s * (1.5 + 0.4 * hash(sd)), sc = SC(j, zc), [hx, hy] = PJ(j, xc, 1.72, zc); k.strokeStyle = ink(p, 0.8); k.lineWidth = Math.max(1, 0.01 * sc); k.beginPath(); k.moveTo(hx, hy); k.lineTo(hx, hy + 0.05 * sc); k.moveTo(hx - 0.2 * sc, hy + 0.12 * sc); k.lineTo(hx, hy + 0.05 * sc); k.lineTo(hx + 0.2 * sc, hy + 0.12 * sc); k.stroke();
    k.fillStyle = hash(sd) < 0.5 ? WHITE(p) : pc(p, "#5a7aa0", "#101a30"); k.beginPath(); k.moveTo(hx - 0.2 * sc, hy + 0.12 * sc); k.lineTo(hx + 0.2 * sc, hy + 0.12 * sc); k.lineTo(hx + 0.17 * sc, hy + 0.85 * sc); k.lineTo(hx - 0.17 * sc, hy + 0.85 * sc); k.closePath(); k.fill(); k.strokeStyle = ink(p, 0.4); k.stroke(); }
  // upper guard rail on the open long side, ladder on the foot end
  k.strokeStyle = IRON(p); k.lineWidth = Math.max(1, 0.025 * SC(j, z0)); k.beginPath(); line3(k, j, [xw, 1.65, z0], [s * 1.4, 1.65, z0]); for (let q = 0; q < 4; q++) { const x = lerp(xw, s * 1.4, q / 3); line3(k, j, [x, 1.41, z0], [x, 1.65, z0]); } k.stroke();
  k.lineWidth = Math.max(1, 0.028 * SC(j, z0 + 0.2)); k.beginPath(); for (const zz of [z0 + 0.18, z0 + 0.52]) line3(k, j, [xf, 0.33, zz], [xf, 1.75, zz]); for (const yy of [0.62, 0.9, 1.15]) line3(k, j, [xf, yy, z0 + 0.18], [xf, yy, z0 + 0.52]); k.stroke();
  post(xw, z0); post(xf, z0);
}
/** front posts again (drawn live over a figure sitting in that bunk) */
function bunkFront(c: C2, p: Pal, j: Pj, s: number, i: number) {
  const z0 = rowZ(i), xf = s * 0.85, w = Math.max(1.2, 0.045 * SC(j, z0)); c.strokeStyle = IRON(p); c.lineWidth = w; c.lineCap = "butt"; c.beginPath(); line3(c, j, [xf, 0, z0], [xf, 1.8, z0]); c.stroke(); c.lineCap = "round";
  c.lineWidth = Math.max(1, 0.025 * SC(j, z0)); c.beginPath(); line3(c, j, [s * (DXW - 0.05), 1.65, z0], [s * 1.4, 1.65, z0]); c.stroke();
}
function mound(k: C2, p: Pal, j: Pj, s: number, z0: number, y: number, sd: number) {
  const zc = z0 + BDEP / 2, sc = SC(j, zc), [ax, ay] = PJ(j, s * 0.95, y, zc), [bx] = PJ(j, s * 2.15, y, zc), hgt = 0.22 * sc;
  k.fillStyle = cloth(p, sd); k.beginPath(); k.moveTo(ax, ay); k.bezierCurveTo(ax + (bx - ax) * 0.2, ay - hgt * 1.2, ax + (bx - ax) * 0.55, ay - hgt * 0.7, ax + (bx - ax) * 0.75, ay - hgt); k.quadraticCurveTo(bx, ay - hgt * 0.9, bx, ay); k.closePath(); k.fill();
  if (lit(p)) { k.strokeStyle = "rgba(30,20,12,0.45)"; k.lineWidth = 1; k.beginPath(); for (let q = 1; q < 4; q++) { const x = ax + (bx - ax) * q / 4; k.moveTo(x, ay - hgt * 0.15); k.quadraticCurveTo(x + (bx - ax) * 0.05, ay - hgt * 0.6, x + (bx - ax) * 0.02, ay - hgt * 0.95); } k.stroke(); }
  k.fillStyle = pc(p, "#2a2018", "#04070e"); k.beginPath(); k.ellipse(bx - (bx - ax) * 0.1, ay - hgt * 0.75, 0.1 * sc, 0.09 * sc, 0, 0, TAU); k.fill(); // the sleeper's head (tudung) on the pillow
}
function net(k: C2, p: Pal, j: Pj, s: number, z0: number, z1: number, xf: number, xw: number, ya: number, yb: number, sd: number) {
  const zf = z0 - 0.04, front: V3[] = [[xw, ya, zf], [xf + s * 0.02, ya, zf], [xf + s * 0.02, yb, zf], [xw, yb, zf]], side: V3[] = [[xf - s * 0.04, ya, zf], [xf - s * 0.04, ya, z1], [xf - s * 0.04, yb, z1], [xf - s * 0.04, yb, zf]];
  for (const f of [side, front]) { poly3(k, j, f); k.fillStyle = pc(p, "rgba(244,240,228,0.28)", "rgba(100,120,160,0.16)"); k.fill();
    if (lit(p)) { k.save(); poly3(k, j, f); k.clip(); k.strokeStyle = "rgba(60,50,40,0.13)"; k.lineWidth = 0.7; k.beginPath(); for (let q = 0; q <= 26; q++) { const u = q / 26; line3(k, j, [lerp(f[0][0], f[1][0], u), ya, lerp(f[0][2], f[1][2], u)], [lerp(f[0][0], f[1][0], u), yb, lerp(f[0][2], f[1][2], u)]); } for (let y = ya; y < yb; y += 0.06) line3(k, j, [f[0][0], y, f[0][2]], [f[1][0], y, f[1][2]]); k.stroke(); k.restore(); }
    k.strokeStyle = pc(p, "rgba(250,246,236,0.5)", "rgba(110,130,170,0.3)"); k.lineWidth = 1.4; k.beginPath(); for (let q = 0; q < 5; q++) { const u = (q + 0.3 + 0.4 * hash(sd + q)) / 5; line3(k, j, [lerp(f[0][0], f[1][0], u), yb, lerp(f[0][2], f[1][2], u)], [lerp(f[0][0], f[1][0], u + 0.02), ya + 0.02, lerp(f[0][2], f[1][2], u + 0.02)]); } k.stroke(); }
  k.strokeStyle = pc(p, "rgba(240,236,224,0.7)", "rgba(110,130,170,0.4)"); k.lineWidth = 1.5; k.beginPath(); line3(k, j, [xw, yb, zf], [xf + s * 0.02, yb, zf]); line3(k, j, [xf, yb, zf], [xf, yb, z1]); k.stroke();
}
/** lockers in the gap after row i, against both walls (drawn before row i: farther) */
function lockers(k: C2, p: Pal, j: Pj, i: number) {
  const za = rowZ(i) + BDEP + 0.05, zb = rowZ(i + 1) - 0.05;
  for (const s of [-1, 1]) {
    const x0 = s < 0 ? -DXW : DXW - 0.48, x1 = s < 0 ? -DXW + 0.48 : DXW;
    box3(k, p, j, x0, x1, 0, 1.85, za, zb, LOCK(p), LOCK2(p), LOCK2(p), 1.2);
    const xa = s < 0 ? x1 : x0, zm = (za + zb) / 2, sc = SC(j, zm);
    k.strokeStyle = ink(p, 0.6); k.lineWidth = 1; k.beginPath(); line3(k, j, [xa, 0.05, zm], [xa, 1.8, zm]); line3(k, j, [xa, 0.93, za], [xa, 0.93, zb]); for (let q = 0; q < 4; q++) { line3(k, j, [xa, 1.62 - q * 0.04, za + 0.08], [xa, 1.62 - q * 0.04, zm - 0.08]); line3(k, j, [xa, 1.62 - q * 0.04, zm + 0.08], [xa, 1.62 - q * 0.04, zb - 0.08]); } k.stroke(); // seams + vents
    for (const zz of [zm - 0.06, zm + 0.06]) { const [lx, ly] = PJ(j, xa, 1.2, zz); k.fillStyle = pc(p, "#c8a040", "#1a1a2a"); k.fillRect(lx - 0.012 * sc, ly, 0.024 * sc, 0.035 * sc); k.strokeStyle = pc(p, "#8a8070", "#121a2a"); k.lineWidth = Math.max(0.6, 0.006 * sc); k.beginPath(); k.arc(lx, ly, 0.01 * sc, Math.PI, 0); k.stroke(); } // padlocks
    for (const zz of [za + 0.08, zm + 0.04]) fill3(k, p, j, [[xa, 1.4, zz], [xa, 1.47, zz], [xa, 1.47, zz + 0.12], [xa, 1.4, zz + 0.12]], PAPER(p), 0.6); // blank name cards
    // pail + toothbrush cup on top, slippers below
    box3(k, p, j, s < 0 ? -DXW + 0.08 : DXW - 0.36, s < 0 ? -DXW + 0.36 : DXW - 0.08, 1.85, 2.05, za + 0.1, za + 0.38, cloth(p, i + 2), cloth(p, i + 3), shade(p, 0.5), 1);
  }
}
function dormRows(k: C2, p: Pal, j: Pj, from: number, to: number, occ: (s: number, i: number) => BunkO) {
  for (let i = to - 1; i >= from; i--) { if (i < DROWS - 1) lockers(k, p, j, i); for (const s of [-1, 1]) bunk(k, p, j, s, i, occ(s, i)); }
}
const occDefault = (s: number, i: number): BunkO => ({ lumpLo: hash(i * 3 + s) < 0.75, lumpHi: hash(i * 5 + s * 2) < 0.6, netHi: hash(i * 2.3 + s) < 0.5 });

// ================================================================== the Yasin book on a carved wooden rehal (screen space; s = 1 -> close size)
type BookO = { t: number; turn?: number; draught?: number; finger?: number };
/** Arabic-like calligraphy lines (unreadable strokes + dots), right to left, clipped by the caller */
function script(c: C2, p: Pal, x0: number, x1: number, y0: number, y1: number, lines: number, seed: number, lw: number, a = 0.85) {
  c.strokeStyle = pc(p, `rgba(28,20,14,${a})`, `rgba(120,140,180,${a * 0.5})`); c.fillStyle = c.strokeStyle as string; c.lineWidth = lw; c.beginPath();
  for (let m = 0; m < lines; m++) { const y = lerp(y0, y1, (m + 0.7) / lines); let x = x1;
    while (x > x0 + 6 * lw) { const wl = (8 + 22 * hash(seed + m * 13 + x * 0.01)) * lw; const xe = Math.max(x0, x - wl);
      c.moveTo(x, y); c.quadraticCurveTo((x + xe) / 2, y + 2.2 * lw, xe, y - 0.6 * lw);
      for (let q = 0; q < 3; q++) { const xa = lerp(x, xe, 0.2 + 0.3 * q); if (hash(seed + xa * 0.7 + m) < 0.5) { c.moveTo(xa, y); c.lineTo(xa + 0.6 * lw, y - (3 + 3 * hash(xa + m)) * lw); } }
      x = xe - (2 + 4 * hash(seed + m + x)) * lw; }
  }
  c.stroke();
  for (let m = 0; m < lines; m++) { const y = lerp(y0, y1, (m + 0.7) / lines); for (let q = 0; q < 10; q++) { const x = lerp(x0, x1, hash(seed + m * 7.1 + q * 3.3)); c.fillRect(x, y + (hash(q + m + seed) < 0.5 ? -4 : 2.6) * lw, 1.4 * lw, 1.2 * lw); } }
}
function rehalBook(c: C2, p: Pal, cx: number, by: number, s: number, o: BookO) {
  const t = o.t, W2 = 285 * s, topY = by - 455 * s, botY = by - 205 * s, dr = o.draught ?? 0, lw = Math.max(0.6, 1.5 * s);
  const wd = WOOD(p), wd2 = WOOD2(p), edge = ink(p, 0.85);
  // rehal: two boards crossing in an X; upper carved ends peek above the book, legs splay to the floor
  for (const sd of [-1, 1]) {
    const top: P2 = [cx + sd * 250 * s, topY - 40 * s], foot: P2 = [cx - sd * 230 * s, by], w = 30 * s;
    c.fillStyle = sd < 0 ? wd : wd2; c.beginPath(); c.moveTo(top[0] - w, top[1] + 20 * s); c.quadraticCurveTo(top[0], top[1] - 18 * s, top[0] + w, top[1] + 20 * s); c.lineTo(foot[0] + w * 1.1, foot[1]); c.lineTo(foot[0] - w * 1.1, foot[1]); c.closePath(); c.fill(); c.strokeStyle = edge; c.lineWidth = lw * 1.4; c.stroke();
    if (lit(p)) { c.strokeStyle = "rgba(40,22,10,0.5)"; c.lineWidth = lw * 0.7; c.beginPath(); for (let q = -2; q <= 2; q++) { c.moveTo(top[0] + q * w * 0.3, top[1] + 30 * s); c.lineTo(foot[0] + q * w * 0.35, foot[1] - 4 * s); } c.stroke(); } // grain
    const mid: P2 = [lerp(top[0], foot[0], 0.78), lerp(top[1], foot[1], 0.78)];
    c.fillStyle = pc(p, "#3a2412", "#03050a"); c.beginPath(); c.arc(mid[0], mid[1], 11 * s, 0, TAU); c.fill(); // carved hole
    c.strokeStyle = carve(p, 1.2); c.lineWidth = lw; c.beginPath(); for (let q = 0; q < 4; q++) { const a = (q / 4) * TAU + 0.4; c.moveTo(mid[0] + Math.cos(a) * 15 * s, mid[1] + Math.sin(a) * 15 * s); c.quadraticCurveTo(mid[0] + Math.cos(a + 0.4) * 26 * s, mid[1] + Math.sin(a + 0.4) * 26 * s, mid[0] + Math.cos(a + 0.8) * 16 * s, mid[1] + Math.sin(a + 0.8) * 16 * s); } c.stroke(); // carved petals
    c.fillStyle = shade(p, 0.35); c.beginPath(); c.ellipse(foot[0], by + 3 * s, 46 * s, 8 * s, 0, 0, TAU); c.fill();
  }
  // book: leather cover (green with gold border), the page block, two pages bowed into the spine
  const sp = 16 * s;
  c.fillStyle = pc(p, "#2f5a3e", "#0a1424"); c.beginPath(); c.moveTo(cx - W2 - 12 * s, topY - 8 * s); c.quadraticCurveTo(cx - W2 * 0.5, topY - 18 * s, cx, topY + sp - 6 * s); c.quadraticCurveTo(cx + W2 * 0.5, topY - 18 * s, cx + W2 + 12 * s, topY - 8 * s); c.lineTo(cx + W2 + 14 * s, botY + 14 * s); c.quadraticCurveTo(cx + W2 * 0.5, botY + 6 * s, cx, botY + sp + 18 * s); c.quadraticCurveTo(cx - W2 * 0.5, botY + 6 * s, cx - W2 - 14 * s, botY + 14 * s); c.closePath(); c.fill(); c.strokeStyle = edge; c.lineWidth = lw * 1.3; c.stroke();
  for (let q = 0; q < 4; q++) { c.strokeStyle = pc(p, "rgba(120,100,70,0.6)", "rgba(40,50,70,0.6)"); c.lineWidth = lw * 0.6; c.beginPath(); c.moveTo(cx - W2 - 6 * s, botY + 8 * s - q * 2.5 * s); c.quadraticCurveTo(cx - W2 * 0.5, botY + 1 * s - q * 2.5 * s, cx, botY + sp + 12 * s - q * 2.5 * s); c.quadraticCurveTo(cx + W2 * 0.5, botY + 1 * s - q * 2.5 * s, cx + W2 + 6 * s, botY + 8 * s - q * 2.5 * s); c.stroke(); } // page block edges
  const page = (sd: number, lift: number) => { c.beginPath(); c.moveTo(cx, topY + sp); c.quadraticCurveTo(cx + sd * W2 * 0.45, topY - 10 * s - lift, cx + sd * W2, topY - lift * 0.5); c.quadraticCurveTo(cx + sd * (W2 + 4 * s), (topY + botY) / 2, cx + sd * W2, botY - lift * 0.3); c.quadraticCurveTo(cx + sd * W2 * 0.45, botY - 4 * s - lift * 0.5, cx, botY + sp); c.closePath(); };
  for (const sd of [-1, 1]) {
    const lift = sd > 0 ? 3 * s * dr * (0.5 + 0.5 * Math.sin(t * 7)) : 0;
    page(sd, lift); c.fillStyle = PAPER(p); c.fill(); c.strokeStyle = edge; c.lineWidth = lw; c.stroke();
    c.save(); page(sd, lift); c.clip();
    const g = c.createLinearGradient(cx, 0, cx + sd * 70 * s, 0); g.addColorStop(0, shade(p, 0.35)); g.addColorStop(1, shade(p, 0)); c.fillStyle = g; c.fillRect(Math.min(cx, cx + sd * 70 * s), topY - 30 * s, 70 * s, botY - topY + 60 * s); // gutter shadow
    const xi = sd < 0 ? cx - W2 + 22 * s : cx + 26 * s, xo = sd < 0 ? cx - 26 * s : cx + W2 - 22 * s;
    c.strokeStyle = pc(p, "rgba(150,110,40,0.85)", "rgba(80,90,120,0.6)"); c.lineWidth = lw * 1.2; c.strokeRect(xi, topY + 14 * s, xo - xi, botY - topY - 22 * s); c.lineWidth = lw * 0.6; c.strokeRect(xi + 5 * s, topY + 19 * s, xo - xi - 10 * s, botY - topY - 32 * s); // gold frame
    if (sd > 0) { // surah header cartouche
      c.fillStyle = pc(p, "rgba(190,150,70,0.35)", "rgba(70,80,110,0.4)"); c.beginPath(); c.roundRect(xi + 14 * s, topY + 26 * s, xo - xi - 28 * s, 26 * s, 12 * s); c.fill(); c.strokeStyle = pc(p, "rgba(150,110,40,0.9)", "rgba(80,90,120,0.6)"); c.stroke();
      c.strokeStyle = pc(p, "rgba(30,20,10,0.9)", "rgba(140,160,200,0.5)"); c.lineWidth = lw * 1.4; c.beginPath(); const hx = (xi + xo) / 2; c.moveTo(hx + 22 * s, topY + 42 * s); c.quadraticCurveTo(hx + 8 * s, topY + 48 * s, hx, topY + 40 * s); c.lineTo(hx - 4 * s, topY + 30 * s); c.moveTo(hx - 10 * s, topY + 44 * s); c.quadraticCurveTo(hx - 20 * s, topY + 50 * s, hx - 26 * s, topY + 38 * s); c.stroke();
      script(c, p, xi + 12 * s, xo - 12 * s, topY + 58 * s, botY - 14 * s, 8, 3.1, lw * 0.85);
    } else script(c, p, xi + 12 * s, xo - 12 * s, topY + 24 * s, botY - 14 * s, 10, 7.7, lw * 0.85);
    c.restore();
  }
  // the turning page (rotates about the spine, right -> left), drawn edge-on in the middle of the turn
  const tq = o.turn ?? 0;
  if (tq > 0.001 && tq < 0.999) {
    const ang = Math.PI * tq, cs = Math.cos(ang), xo = cx + W2 * cs, up = 70 * s * Math.sin(ang), bend = 40 * s * Math.sin(ang) * (cs > 0 ? 1 : -1);
    c.beginPath(); c.moveTo(cx, topY + sp); c.quadraticCurveTo((cx + xo) / 2 + bend * 0.3, topY - up - 6 * s, xo, topY - up * 0.8); c.quadraticCurveTo(xo + bend * 0.2, (topY + botY) / 2 - up * 0.5, xo, botY - up * 0.5); c.quadraticCurveTo((cx + xo) / 2, botY - up * 0.4, cx, botY + sp); c.closePath();
    c.fillStyle = PAPER(p); c.fill(); c.strokeStyle = edge; c.lineWidth = lw; c.stroke();
    c.save(); c.clip(); c.fillStyle = shade(p, 0.35 * Math.abs(Math.sin(ang))); c.fillRect(Math.min(cx, xo) - 10, topY - up - 20 * s, Math.abs(xo - cx) + 20, botY - topY + up + 60 * s);
    if (Math.abs(cs) > 0.25) script(c, p, Math.min(cx, xo) + 18 * s, Math.max(cx, xo) - 18 * s, topY - up * 0.6 + 26 * s, botY - up * 0.45 - 14 * s, 10, cs > 0 ? 3.1 : 9.4, lw * 0.85 * Math.abs(cs), 0.6);
    c.restore();
  }
  // green ribbon bookmark hanging from the spine, swaying in the draught
  { const sw = (6 + 22 * dr) * s * Math.sin(t * (1.1 + 1.6 * dr)) + 10 * dr * s; c.strokeStyle = pc(p, "#2f7a4e", "#0c1a28"); c.lineWidth = 7 * s; c.lineCap = "butt"; c.beginPath(); c.moveTo(cx + 4 * s, botY + sp); c.quadraticCurveTo(cx + 10 * s + sw * 0.4, botY + 60 * s, cx + 4 * s + sw, botY + 120 * s); c.stroke(); c.lineCap = "round";
    c.fillStyle = c.strokeStyle as string; c.beginPath(); c.moveTo(cx + sw - 0.5 * s, botY + 118 * s); c.lineTo(cx + sw + 4 * s, botY + 132 * s); c.lineTo(cx + sw + 8.5 * s, botY + 118 * s); c.fill(); }
  // finger following the line (yasin close) handled by the caller
}
/** prayer mat (sejadah) in perspective: border bands, mihrab arch, lamp motif, fringe */
function sejadah(k: C2, p: Pal, q: [P2, P2, P2, P2], seed: number) {
  const [a, b, cc, d] = q, L2 = (u: number, v: number): P2 => { const x0 = lerp(a[0], b[0], u), y0 = lerp(a[1], b[1], u), x1 = lerp(d[0], cc[0], u), y1 = lerp(d[1], cc[1], u); return [lerp(x0, x1, v), lerp(y0, y1, v)]; };
  const quad = (u0: number, v0: number, u1: number, v1: number) => { k.beginPath(); const P = [L2(u0, v0), L2(u1, v0), L2(u1, v1), L2(u0, v1)]; P.forEach(([x, y], i) => (i ? k.lineTo(x, y) : k.moveTo(x, y))); k.closePath(); };
  quad(0, 0, 1, 1); k.fillStyle = pc(p, "#7e2e2a", "#120c1c"); k.fill(); k.strokeStyle = ink(p, 0.8); k.lineWidth = 2; k.stroke();
  quad(0.06, 0.04, 0.94, 0.96); k.strokeStyle = pc(p, "#c8a050", "#2a2a40"); k.lineWidth = 3; k.stroke();
  quad(0.11, 0.08, 0.89, 0.92); k.fillStyle = pc(p, "#5e2a2e", "#0e0a18"); k.fill(); k.strokeStyle = pc(p, "#c8a050", "#2a2a40"); k.lineWidth = 2; k.stroke();
  // border zig-zag motif
  k.beginPath(); for (let i = 0; i <= 40; i++) { const u = 0.06 + 0.88 * i / 40, v = i % 2 ? 0.055 : 0.075; const [x, y] = L2(u, v); if (i) k.lineTo(x, y); else k.moveTo(x, y); } for (let i = 0; i <= 40; i++) { const u = 0.06 + 0.88 * i / 40, v = i % 2 ? 0.925 : 0.945; const [x, y] = L2(u, v); if (i) k.lineTo(x, y); else k.moveTo(x, y); } k.lineWidth = 1.5; k.stroke();
  // mihrab arch at the far end + hanging lamp + little domes
  k.beginPath(); for (let i = 0; i <= 30; i++) { const u = 0.25 + 0.5 * i / 30, v = 0.42 - 0.26 * Math.sin(Math.PI * i / 30) - 0.06 * Math.pow(Math.sin(Math.PI * i / 30), 8); const [x, y] = L2(u, v); if (i) k.lineTo(x, y); else k.moveTo(x, y); } k.lineWidth = 2.5; k.stroke();
  { const [lx, ly] = L2(0.5, 0.3); const sc = Math.hypot(b[0] - a[0], b[1] - a[1]) / 600; k.fillStyle = pc(p, "#c8a050", "#2a2a40"); k.beginPath(); k.moveTo(lx, ly - 30 * sc); k.lineTo(lx, ly - 12 * sc); k.stroke(); k.beginPath(); k.ellipse(lx, ly, 12 * sc, 8 * sc, 0, 0, TAU); k.fill(); }
  for (let i = 0; i < 6; i++) { const [x, y] = L2(0.18 + i * 0.128, 0.62); k.beginPath(); k.arc(x, y, 4 + 3 * (y - a[1]) / 600, 0, TAU); k.stroke(); }
  if (lit(p)) { k.strokeStyle = "rgba(255,230,190,0.12)"; k.lineWidth = 1; k.beginPath(); for (let i = 0; i < 60; i++) { const v = i / 60, [x0, y0] = L2(0.11, v), [x1, y1] = L2(0.89, v); if (v > 0.08 && v < 0.92) { k.moveTo(x0, y0); k.lineTo(x1, y1); } } k.stroke(); } // pile rows
  // fringe at the far edge
  k.strokeStyle = pc(p, "#e8dcc0", "#2a3048"); k.lineWidth = 1.5; k.beginPath(); for (let i = 0; i <= 50; i++) { const [x, y] = L2(i / 50, 0); k.moveTo(x, y); k.lineTo(x + (hash(i + seed) - 0.5) * 3, y - 6 - 3 * hash(i * 3 + seed)); } k.stroke();
}

// ================================================================== 1 HOOK: CLOSE on the Yasin on a rehal (frame 0), the dorm corridor behind;
// [asrama] cut to the corridor (the far tube dims); [yasinHook] back to the book: a page turns by itself in a draught, the curtain lifts
const [HA, HB] = SHOT_RANGE("hook"), ASRAMA = CUE("asrama"), YH = CUE("yasinHook");
const hSeg = (t: number) => (t < ASRAMA ? 0 : t < YH ? 1 : 2);
const JL: Pj = { f: 700, hy: 745, hc: 0.55, cx: 540 };
const JW: Pj = { f: 820, hy: 760, hc: 1.4, cx: 540 };
const farTube = (t: number) => { const d = sst(ASRAMA, ASRAMA + 1.4, t); let b = 1 - 0.75 * d; for (const dd of [ASRAMA + 0.35, ASRAMA + 1.1, ASRAMA + 2.2]) b *= 1 - 0.45 * Math.exp(-Math.pow((t - dd) / 0.16, 2)); return b; };
const draught = (t: number) => sst(YH - 0.45, YH + 0.2, t) * (1 - 0.4 * sst(YH + 1.2, YH + 2, t)) + 0.25 * sst(YH - 1.2, YH - 0.4, t);
function curtainCloth(c: C2, p: Pal, x0: number, y0: number, w: number, h: number, t: number, blow: number, seed: number, col: string) {
  const n = 7; c.fillStyle = col; c.beginPath(); c.moveTo(x0, y0);
  for (let i = 0; i <= n; i++) { const q = i / n; c.lineTo(x0 + w * q, y0); }
  const hem = (q: number) => { const b = blow * (0.4 + 0.6 * q) * (0.8 + 0.2 * Math.sin(t * 2.1 + q * 4)); return [x0 + w * q + b * w * 0.6, y0 + h - b * h * 0.25 + 8 * Math.sin(q * 9 + t * 1.3 + seed)] as P2; };
  for (let i = n * 2; i >= 0; i--) { const [x, y] = hem(i / (n * 2)); c.lineTo(x, y); } c.closePath(); c.fill();
  c.strokeStyle = ink(p, 0.5); c.lineWidth = 1.5; c.stroke();
  if (lit(p)) { c.strokeStyle = "rgba(30,20,12,0.35)"; c.lineWidth = 2; c.beginPath(); for (let i = 1; i < n * 2; i++) { const q = i / (n * 2), [hx, hy] = hem(q); c.moveTo(x0 + w * q, y0 + 6); c.quadraticCurveTo(x0 + w * q + (hx - x0 - w * q) * 0.3, y0 + h * 0.5, hx, hy - 6); } c.stroke(); }
  c.fillStyle = pc(p, "#8a8070", "#121a2a"); for (let i = 0; i <= 8; i++) { c.beginPath(); c.arc(x0 + (w * i) / 8, y0, 5, 0, TAU); c.fill(); } // rings
}
function hookShot(): Shot {
  const MAT: [P2, P2, P2, P2] = [[205, 1035], [875, 1035], [1330, 1990], [-250, 1990]];
  const closeDraw = (c: C2, p: Pal, t: number, L: (d: number) => void, seg2: boolean) => {
    const dr = seg2 ? draught(t) : 0.08 * (0.5 + 0.5 * Math.sin(t * 0.7)), cr = cricketsOn(t);
    L(0.75); FULLB(c, p, "h9_hk_low", 6, (k) => { dormShell(k, p, JL); dormRows(k, p, JL, 0, DROWS, occDefault); });
    // tubes far down the corridor (blurred glow), the far one dimming; moths at the near tube
    for (let i = 1; i < TUBES.length; i++) { const [x, y] = PJ(JL, 0, DCEIL - 0.05, TUBES[i]), b = i === TUBES.length - 1 ? farTube(t) : 1; glowDot(c, x, y, 120 * SC(JL, TUBES[i]) / 120, 0.35 * b, "215,240,230"); }
    { const [x, y] = PJ(JL, 0, DCEIL - 0.05, TUBES[1]); moths(c, p, x, y, 40, 3, t, 3, 1); }
    // the left window curtain (draught) and a cicak on the wall
    { const blow = seg2 ? dr : 0.05 + 0.04 * Math.sin(t * 0.6); c.save(); c.globalAlpha = 0.75; curtainCloth(c, p, -40, 260, 180, 500, t, blow * 0.45, 2, cloth(p, 1)); c.restore(); }
    cicak(c, p, 905 + 6 * Math.sin(t * 0.3), 470 - 4 * t, 46, -1.4, t);
    fogBand(c, p, 760, 90, lit(p) ? 0.12 : 0.16, t, 3);
    L(1); cached(c, p, "h9_hk_mat", -260, 980, 1600, 1060, 0.55, (k) => {
      sejadah(k, p, MAT, 5);
      // a folded telekung + a closed Yasin booklet + slippers at the mat edge
      k.fillStyle = WHITE(p); k.beginPath(); k.roundRect(800, 1150, 230, 92, 26); k.fill(); k.strokeStyle = ink(p, 0.7); k.lineWidth = 2; k.stroke();
      if (lit(p)) { k.strokeStyle = "rgba(60,50,30,0.4)"; k.beginPath(); for (let q = 0; q < 4; q++) { k.moveTo(812, 1172 + q * 18); k.quadraticCurveTo(915, 1162 + q * 18, 1018, 1172 + q * 18); } k.stroke(); k.fillStyle = "rgba(170,150,110,0.6)"; for (let q = 0; q < 14; q++) { k.beginPath(); k.arc(820 + q * 15, 1238, 2.5, 0, TAU); k.fill(); } } // lace edge
      k.fillStyle = pc(p, "#2f5a3e", "#0a1424"); k.save(); k.translate(150, 1225); k.rotate(-0.2); k.fillRect(-80, -50, 160, 100); k.fillStyle = PAPER(p); k.fillRect(-80, 50, 160, 8); k.strokeStyle = pc(p, "#c8a050", "#2a2a40"); k.lineWidth = 2; k.strokeRect(-68, -40, 136, 80); k.restore();
      for (const [x, y, r] of [[940, 1520, 0.15], [1060, 1560, 0.35]] as V3[]) { k.save(); k.translate(x, y); k.rotate(r); k.fillStyle = pc(p, "#3a5a8a", "#0c1428"); k.beginPath(); k.ellipse(0, 0, 70, 30, 0, 0, TAU); k.fill(); k.strokeStyle = ink(p); k.lineWidth = 2; k.stroke(); k.strokeStyle = pc(p, "#e8e0c8", "#2a3450"); k.lineWidth = 6; k.beginPath(); k.moveTo(-20, -24); k.quadraticCurveTo(0, 6, 20, -24); k.stroke(); k.restore(); }
    });
    tasbih(c, p, 330, 1240, 1.6, t + 2 * dr);
    // ants on the mat edge (tiny, slow), a moth landing near the book
    for (let i = 0; i < 6; i++) { const q = ((t * 0.035 + i / 6) % 1); c.fillStyle = ink(p, 0.9); c.fillRect(lerp(640, 900, q), lerp(1600, 1580, q), 4, 2.5); }
    { const q = sst(HA, HB, t); moth(c, p, 860 - 60 * q + 20 * Math.sin(t * 1.3), 720 + 40 * Math.sin(t * 0.9), 7, 0.5 + 0.5 * Math.sin(t * 17), 0.3); }
    const turn = seg2 ? sst(YH + 0.05, YH + 0.85, t) : 0;
    rehalBook(c, p, 540, 1210, 1, { t, turn, draught: dr });
    // fringe of the mat lifting in the draught (near edge, bottom), net edge breathing top-right (foreground)
    fg(c, p, L, () => { c.globalAlpha = 0.6; c.beginPath(); c.moveTo(1080, -50); c.quadraticCurveTo(1010 - 30 * dr + 8 * Math.sin(t * 0.8), 400, 1060 - 40 * dr, 900); c.lineTo(1140, 900); c.lineTo(1140, -50); c.fill(); c.globalAlpha = 1; }, 9);
    void cr;
  };
  return {
    name: "hook", a: HA, b: HB, dust: 0.35,
    draw: (c, p, u, t, L) => {
      const seg = hSeg(t);
      if (seg !== 1) { closeDraw(c, p, t, L, seg === 2); return; }
      // ---- the corridor (wide): bunks with nets, lockers, towels, the dark doorway; the far tube dims
      L(1); FULL(c, p, "h9_hk_wide", (k) => { dormShell(k, p, JW); dormRows(k, p, JW, 0, DROWS, occDefault); });
      for (let i = 0; i < TUBES.length; i++) { const [x, y] = PJ(JW, 0, DCEIL - 0.03, TUBES[i]); tube(c, p, x, y, 1.2 * SC(JW, TUBES[i]), i === TUBES.length - 1 ? farTube(t) : 0.92 + 0.04 * Math.sin(t * 3 + i)); if (i < 3) moths(c, p, x, y + 10, 0.5 * SC(JW, TUBES[i]), 3, t, 0.04 * SC(JW, TUBES[i]), i * 3); }
      for (const z of FANS) { const [x, y] = PJ(JW, 0, DCEIL - 0.4, z); ceilFan(c, p, x, y, 0.65 * SC(JW, z), t, 2.4, 0.35 * SC(JW, z)); }
      // the Yasin on its rehal left on the mat in the aisle (continuity), small
      { const z = 1.9, [x, y] = PJ(JW, 0.15, 0, z), s = 0.38 * SC(JW, z) / 600; c.fillStyle = pc(p, "#7e2e2a", "#120c1c"); c.beginPath(); const a1 = PJ(JW, -0.25, 0, z - 0.45), a2 = PJ(JW, 0.55, 0, z - 0.45), a3 = PJ(JW, 0.55, 0, z + 0.55), a4 = PJ(JW, -0.25, 0, z + 0.55); c.moveTo(...a1); c.lineTo(...a2); c.lineTo(...a3); c.lineTo(...a4); c.closePath(); c.fill(); rehalBook(c, p, x, y, s, { t }); }
      // curtains of the near windows begin to breathe before the draught; towels on the near bunks sway
      for (const s of [-1, 1]) { const z = rowZ(0) + BDEP + 0.1, blow = 0.3 * sst(YH - 1.4, YH - 0.2, t), [x0, y0] = PJ(JW, s * (DXW - 0.04), 2.95, z), sc = SC(JW, z); c.save(); c.globalAlpha = 0.9; curtainCloth(c, p, x0 - (s < 0 ? 0 : 0.12 * sc), y0, 0.12 * sc, 1.05 * sc, t, blow * -s, s + 4, cloth(p, s > 0 ? 3 : 0)); c.restore(); }
      // cicak on the right wall, sleeping lumps breathing (soft highlight), a hanging telekung swaying
      { const [x, y] = PJ(JW, DXW - 0.01, 2.3 + 0.05 * Math.sin(t * 0.25), 6.3); cicak(c, p, x, y, 0.16 * SC(JW, 6.3), -1.57, t); }
      for (const [s, i] of [[-1, 1], [1, 1], [-1, 2]] as P2[]) { const zc = rowZ(i) + BDEP / 2, [x, y] = PJ(JW, s * 1.6, 0.62, zc), b = 0.5 + 0.5 * Math.sin(t * 1.4 + i * 2 + s); c.fillStyle = pc(p, `rgba(255,250,236,${0.12 * b})`, `rgba(110,130,170,${0.08 * b})`); c.beginPath(); c.ellipse(x, y, 0.3 * SC(JW, zc), 0.05 * SC(JW, zc), 0, 0, TAU); c.fill(); }
      fogBand(c, p, 760, 120, lit(p) ? 0.1 : 0.16, t, 6);
      fg(c, p, L, () => { c.fillRect(-40, -100, 60, 2200); }, 8);
    },
    lights: (u, t) => {
      const seg = hSeg(t);
      if (seg !== 1) {
        const ls: Light[] = [{ k: "cone", ox: 560, oy: -200, tx: 540, ty: 900, w: 330, r: 520, i: 0.85, col: FLUO, beam: 0.18 }, { k: "spot", x: 540, y: 860, r: 520, i: 0.45, col: FLUO }, { k: "spot", x: 540, y: 1400, r: 760, i: 0.22, col: FLUO }, { k: "spot", x: 100, y: 520, r: 360, i: 0.22, col: MOON }];
        for (let i = 1; i < TUBES.length; i++) { const [x, y] = PJ(JL, 0, DCEIL - 0.05, TUBES[i]); ls.push({ k: "spot", x, y: y + 100, r: 900 / TUBES[i] + 60, i: 0.3 * (i === TUBES.length - 1 ? farTube(t) : 1), col: FLUO }); }
        return ls;
      }
      const ls: Light[] = [];
      for (let i = 0; i < TUBES.length; i++) { const [x, y] = PJ(JW, 0, DCEIL, TUBES[i]), [, fy] = PJ(JW, 0, 0, TUBES[i] + 0.5), b = i === TUBES.length - 1 ? farTube(t) : 1; ls.push({ k: "spot", x, y: (y + fy) / 2, r: 1.7 * SC(JW, TUBES[i]), i: 0.6 * b, col: FLUO }); }
      ls.push({ k: "spot", x: 540, y: 1500, r: 700, i: 0.25, col: FLUO }, { k: "spot", x: 120, y: 700, r: 300, i: 0.15, col: MOON }, { k: "spot", x: 960, y: 700, r: 300, i: 0.15, col: MOON });
      return ls;
    },
    amb: (u, t) => (hSeg(t) === 1 ? 0.1 : 0.08),
    cam: cuts([{ a: HA, z0: 1.05, z1: 1.12, cx0: 540, cy0: 930, cx1: 540, cy1: 920 }, { a: ASRAMA, z0: 1.04, z1: 1.1, cx0: 540, cy0: 900, cx1: 540, cy1: 880 }, { a: YH, z0: 1.1, z1: 1.15, cx0: 540, cy0: 900, cx1: 530, cy1: 900 }], HB),
  };
}

// ================================================================== 2 PLACE: Jeli at night: the asrama block, the lit surau with its dome, flag pole,
// field + goal posts, rubber trees, hills of Jeli in mist, crescent moon; cut to the surau front (slippers on the steps, students inside)
const [PA, PB] = SHOT_RANGE("place"), P_CUT = lerp(PA, PB, 0.53);
const HILL = (x: number, k: number) => 820 + k * 55 - (90 - k * 20) * Math.sin(x * (0.004 + k * 0.0013) + k * 1.7) - 40 * Math.sin(x * 0.011 + k) - 18 * Math.sin(x * 0.03 + k * 2);
function rubberTree(k: C2, p: Pal, x: number, y: number, h: number, seed: number, fill: string) {
  k.strokeStyle = fill; k.fillStyle = fill; k.lineWidth = Math.max(1.5, h * 0.035); k.beginPath(); k.moveTo(x, y); k.quadraticCurveTo(x + h * 0.04 * (hash(seed) - 0.5), y - h * 0.5, x + h * 0.06 * (hash(seed * 2) - 0.5), y - h * 0.75); k.stroke();
  for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (hash(seed + i) - 0.5) * 2.2, r = h * (0.16 + 0.1 * hash(seed + i * 3)); k.beginPath(); k.ellipse(x + Math.cos(a) * h * 0.18, y - h * 0.78 + Math.sin(a) * h * 0.14, r, r * 0.6, a, 0, TAU); k.fill(); }
  if (lit(p) && h > 120) { k.strokeStyle = "rgba(240,230,200,0.5)"; k.lineWidth = 1.2; k.beginPath(); for (let i = 0; i < 4; i++) { const yy = y - h * (0.15 + i * 0.05); k.moveTo(x - h * 0.02, yy); k.lineTo(x + h * 0.02, yy + h * 0.02); } k.stroke(); k.fillStyle = "rgba(240,236,220,0.8)"; k.fillRect(x + h * 0.02, y - h * 0.13, h * 0.03, h * 0.04); } // tapping cuts + latex cup
}
function plSky(k: C2, p: Pal) {
  const g = k.createLinearGradient(0, -260, 0, 1100); g.addColorStop(0, pc(p, "#c9c2ad", "#050a18")); g.addColorStop(1, pc(p, "#e6dcc4", "#18264a")); k.fillStyle = g; k.fillRect(-260, -260, 1600, 1400);
  for (let i = 0; i < 160; i++) { const x = -260 + hash(i * 3.1) * 1600, y = -260 + hash(i * 7.3) * 1000, r = 0.6 + 1.4 * hash(i * 1.7); k.fillStyle = pc(p, "rgba(40,30,20,0.4)", `rgba(220,230,255,${0.4 + 0.5 * hash(i)})`); k.beginPath(); k.arc(x, y, r, 0, TAU); k.fill(); }
  for (let i = 0; i < 6; i++) { k.fillStyle = pc(p, "rgba(140,130,110,0.25)", "rgba(40,54,90,0.45)"); k.beginPath(); k.ellipse(-100 + i * 260, 520 + 60 * hash(i), 240, 18, 0, 0, TAU); k.fill(); }
}
function plHills(k: C2, p: Pal) {
  const cols = [pc(p, "#b0a88e", "#1a2646"), pc(p, "#958c72", "#121c38"), pc(p, "#7a7258", "#0c142a")];
  for (let h = 0; h < 3; h++) { k.fillStyle = cols[h]; k.beginPath(); k.moveTo(-260, 1200); for (let x = -260; x <= 1340; x += 10) k.lineTo(x, HILL(x, h)); k.lineTo(1340, 1200); k.closePath(); k.fill();
    for (let x = -250; x < 1340; x += 9 + 6 * h) { const y = HILL(x, h); k.beginPath(); k.arc(x, y + 4, 6 + 4 * h + 4 * hash(x + h), 0, TAU); k.fill(); } } // tree-fuzz on the ridges
  for (let i = 0; i < 46; i++) rubberTree(k, p, -240 + i * 34 + 10 * hash(i), 1010 + 10 * hash(i * 3), 120 + 30 * hash(i * 2), i, pc(p, "#5e5844", "#0a1224")); // rubber estate row
}
function asramaBlock(k: C2, p: Pal) {
  const x0 = 40, x1 = 700, gy = 1050, f1 = 948, f2 = 846, rf = 806, wl = pc(p, "#e2d8bc", "#141c34"), wl2 = pc(p, "#c9bd9e", "#101830");
  k.fillStyle = pc(p, "#7a5a44", "#0a0f1e"); k.beginPath(); k.moveTo(x0 - 30, f2 + 4); k.lineTo(x0 + 30, rf); k.lineTo(x1 - 30, rf); k.lineTo(x1 + 30, f2 + 4); k.closePath(); k.fill(); k.strokeStyle = ink(p); k.lineWidth = 2; k.stroke(); // zinc hip roof
  if (lit(p)) { k.strokeStyle = "rgba(30,20,12,0.35)"; k.lineWidth = 1; k.beginPath(); for (let x = x0; x < x1; x += 9) { k.moveTo(x, rf + 2); k.lineTo(x + (x - 370) * 0.08, f2 + 2); } k.stroke(); }
  k.fillStyle = wl; k.fillRect(x0, f2, x1 - x0, gy - f2); k.strokeStyle = ink(p); k.lineWidth = 2; k.strokeRect(x0, f2, x1 - x0, gy - f2);
  k.fillStyle = wl2; k.fillRect(x0, f1 - 8, x1 - x0, 10); k.fillRect(x0, f2 + 70, x1 - x0, 6); // slab edges
  for (const fy of [f2, f1]) { // corridor: columns, railings, louvre windows, doors, a lit window here and there
    for (let i = 0; i < 12; i++) { const wx = x0 + 20 + i * 54, lit2 = hash(i * 3.3 + fy) < 0.28;
      k.fillStyle = lit2 ? "rgba(255,226,170,0.95)" : pc(p, "#5a5a54", "#070c1a"); k.fillRect(wx, fy + 18, 30, 42);
      k.strokeStyle = lit2 ? "rgba(120,80,40,0.6)" : ink(p, 0.6); k.lineWidth = 1; k.beginPath(); for (let q = 1; q < 6; q++) { k.moveTo(wx, fy + 18 + q * 7); k.lineTo(wx + 30, fy + 18 + q * 7); } k.stroke();
      if (i % 3 === 1) { k.fillStyle = pc(p, "#6a4a30", "#060a16"); k.fillRect(wx + 36, fy + 14, 14, 60); } }
    k.strokeStyle = ink(p, 0.85); k.lineWidth = 1.5; k.beginPath(); k.moveTo(x0, fy + 72); k.lineTo(x1, fy + 72); k.moveTo(x0, fy + 88); k.lineTo(x1, fy + 88); for (let x = x0; x <= x1; x += 8) { k.moveTo(x, fy + 72); k.lineTo(x, fy + 98); } k.stroke();
    k.fillStyle = wl2; for (let x = x0; x <= x1; x += 110) k.fillRect(x - 4, fy, 8, 102);
  }
  // staircase at the end, a water tank on stilts, a signboard with no name, bicycles under the block
  k.strokeStyle = ink(p); k.lineWidth = 2; k.beginPath(); for (let q = 0; q < 10; q++) { k.moveTo(x1 - 10 - q * 9, gy - q * 10); k.lineTo(x1 - q * 9, gy - q * 10); } k.stroke();
  k.fillStyle = pc(p, "#9aa4a0", "#101a30"); k.fillRect(720, 720, 70, 60); k.strokeStyle = ink(p); k.strokeRect(720, 720, 70, 60); k.beginPath(); k.moveTo(724, 780); k.lineTo(716, 1050); k.moveTo(786, 780); k.lineTo(794, 1050); k.moveTo(720, 860); k.lineTo(790, 900); k.moveTo(790, 860); k.lineTo(720, 900); k.stroke();
  for (let i = 0; i < 6; i++) { const bx = 80 + i * 30, by = gy - 4; k.strokeStyle = ink(p, 0.9); k.lineWidth = 1.5; k.beginPath(); k.arc(bx, by - 10, 9, 0, TAU); k.arc(bx + 24, by - 10, 9, 0, TAU); k.moveTo(bx, by - 10); k.lineTo(bx + 10, by - 26); k.lineTo(bx + 24, by - 10); k.stroke(); }
}
function surauFar(k: C2, p: Pal) {
  const x0 = 800, x1 = 1060, gy = 1060;
  k.fillStyle = pc(p, "#e8dfc6", "#16203a"); k.fillRect(x0, 950, x1 - x0, gy - 950); k.strokeStyle = ink(p); k.lineWidth = 2; k.strokeRect(x0, 950, x1 - x0, gy - 950);
  k.fillStyle = pc(p, "#3e6a54", "#0a1424"); k.beginPath(); k.moveTo(x0 - 24, 954); k.lineTo(x0 + 30, 905); k.lineTo(x1 - 30, 905); k.lineTo(x1 + 24, 954); k.closePath(); k.fill(); k.stroke(); // green roof
  k.fillStyle = pc(p, "#d8c890", "#20283e"); k.beginPath(); k.moveTo(890, 905); k.quadraticCurveTo(890, 852, 930, 840); k.quadraticCurveTo(970, 852, 970, 905); k.closePath(); k.fill(); k.stroke(); // dome
  k.strokeStyle = pc(p, "#c8a040", "#3a3a50"); k.lineWidth = 2; k.beginPath(); k.moveTo(930, 840); k.lineTo(930, 822); k.stroke(); k.beginPath(); k.arc(930, 816, 5, 0.6, TAU - 0.6); k.stroke();
  for (let i = 0; i < 4; i++) { const wx = x0 + 22 + i * 62; k.fillStyle = "rgba(255,220,160,0.98)"; k.beginPath(); k.moveTo(wx, 1040); k.lineTo(wx, 978); k.quadraticCurveTo(wx + 15, 962, wx + 30, 978); k.lineTo(wx + 30, 1040); k.closePath(); k.fill(); k.strokeStyle = pc(p, "#3e6a54", "#0a1424"); k.lineWidth = 2; k.stroke(); }
  // covered walkway from the block to the surau
  k.strokeStyle = ink(p, 0.9); k.lineWidth = 2; k.beginPath(); k.moveTo(700, 1000); k.lineTo(800, 1000); for (let x = 705; x < 800; x += 24) { k.moveTo(x, 1000); k.lineTo(x, 1056); } k.stroke(); k.fillStyle = pc(p, "#7a5a44", "#0a0f1e"); k.fillRect(696, 992, 108, 8);
}
function plField(k: C2, p: Pal) {
  const g = k.createLinearGradient(0, 1040, 0, 2180); g.addColorStop(0, pc(p, "#9a9c72", "#0a1424")); g.addColorStop(1, pc(p, "#7a7c56", "#060c18")); k.fillStyle = g; k.fillRect(-260, 1040, 1600, 1140);
  k.strokeStyle = ink(p, 0.8); k.lineWidth = 1.2; k.beginPath(); k.moveTo(-260, 1062); k.lineTo(1340, 1062); for (let x = -250; x < 1340; x += 26) { k.moveTo(x, 1062); k.lineTo(x, 1040); } k.stroke(); // fence
  k.strokeStyle = pc(p, "rgba(250,246,230,0.55)", "rgba(120,140,170,0.25)"); k.lineWidth = 3; k.beginPath(); k.moveTo(-200, 1120); k.lineTo(1300, 1120); k.moveTo(540, 1120); k.lineTo(540, 1700); k.ellipse(540, 1260, 220, 60, 0, 0, TAU); k.stroke(); // pitch lines
  for (const [gx, gy, s] of [[60, 1130, 1], [1000, 1130, 1]] as V3[]) { k.strokeStyle = pc(p, "#f4efe0", "#5a6a8a"); k.lineWidth = 4 * s; k.beginPath(); k.moveTo(gx - 60, gy); k.lineTo(gx - 60, gy - 64); k.lineTo(gx + 60, gy - 64); k.lineTo(gx + 60, gy); k.stroke();
    k.strokeStyle = pc(p, "rgba(240,236,220,0.45)", "rgba(100,120,150,0.3)"); k.lineWidth = 1; k.beginPath(); for (let q = 0; q < 10; q++) { k.moveTo(gx - 60 + q * 12, gy - 64); k.lineTo(gx - 50 + q * 12, gy - 6); } for (let q = 0; q < 5; q++) { k.moveTo(gx - 60, gy - 64 + q * 13); k.lineTo(gx + 60, gy - 60 + q * 12); } k.stroke(); }
  if (lit(p)) { k.strokeStyle = "rgba(40,40,20,0.3)"; k.lineWidth = 1; k.beginPath(); for (let i = 0; i < 900; i++) { const x = -250 + hash(i * 2.7) * 1600, y = 1070 + Math.pow(hash(i * 5.1), 0.7) * 1100, h = 4 + 10 * (y - 1040) / 900; k.moveTo(x, y); k.lineTo(x + 2, y - h); } k.stroke(); }
  // a laterite path across the field, a puddle, a bench, a drain with a culvert, a dropped ball near the goal
  k.fillStyle = pc(p, "#a8885e", "#0c1222"); k.beginPath(); k.moveTo(700, 1062); k.bezierCurveTo(760, 1300, 420, 1500, 520, 2180); k.lineTo(760, 2180); k.bezierCurveTo(660, 1500, 860, 1300, 740, 1062); k.closePath(); k.fill();
  k.fillStyle = pc(p, "rgba(200,210,214,0.7)", "#1a2848"); k.beginPath(); k.ellipse(620, 1560, 90, 22, -0.1, 0, TAU); k.fill(); k.strokeStyle = ink(p, 0.5); k.lineWidth = 1.5; k.stroke();
  k.fillStyle = WOOD2(p); k.fillRect(150, 1300, 220, 14); k.fillRect(150, 1270, 220, 10); k.fillRect(160, 1314, 10, 40); k.fillRect(350, 1314, 10, 40);
  k.fillStyle = pc(p, "#5a6a5a", "#060c18"); k.fillRect(-260, 1780, 1600, 30); k.strokeStyle = ink(p, 0.6); k.beginPath(); k.moveTo(-260, 1780); k.lineTo(1340, 1780); k.stroke();
  k.fillStyle = WHITE(p); k.beginPath(); k.arc(1000 - 80, 1150, 9, 0, TAU); k.fill();
  // guard house at the gate on the left, a bin, a bench
  k.fillStyle = pc(p, "#d8ccb0", "#141c34"); k.fillRect(-90, 1000, 90, 64); k.strokeStyle = ink(p); k.lineWidth = 2; k.strokeRect(-90, 1000, 90, 64); k.fillStyle = "rgba(255,226,170,0.95)"; k.fillRect(-70, 1016, 30, 22); k.fillStyle = pc(p, "#7a5a44", "#0a0f1e"); k.fillRect(-100, 990, 110, 12);
}
function surauNear(k: C2, p: Pal) {
  k.fillStyle = pc(p, "#cfc6ae", "#0a1222"); k.fillRect(-260, -260, 1600, 2440);
  const g = k.createLinearGradient(0, -260, 0, 700); g.addColorStop(0, pc(p, "#c9c2ad", "#050a18")); g.addColorStop(1, pc(p, "#ddd3bc", "#14203e")); k.fillStyle = g; k.fillRect(-260, -260, 1600, 960);
  for (let i = 0; i < 60; i++) { k.fillStyle = pc(p, "rgba(40,30,20,0.35)", `rgba(220,230,255,${0.4 + 0.5 * hash(i)})`); k.beginPath(); k.arc(-260 + hash(i * 3.1) * 1600, -200 + hash(i * 5.7) * 800, 0.8 + hash(i) * 1.4, 0, TAU); k.fill(); }
  for (let i = 0; i < 12; i++) rubberTree(k, p, -240 + i * 140 + 30 * hash(i), 760, 300 + 60 * hash(i * 2), i + 40, pc(p, "#6e6852", "#0a1224"));
  // facade
  const wl = pc(p, "#ece3ca", "#18223c");
  k.fillStyle = pc(p, "#3e6a54", "#0a1424"); k.beginPath(); k.moveTo(40, 690); k.lineTo(140, 610); k.lineTo(940, 610); k.lineTo(1040, 690); k.closePath(); k.fill(); k.strokeStyle = ink(p); k.lineWidth = 3; k.stroke();
  if (lit(p)) { k.strokeStyle = "rgba(20,30,20,0.4)"; k.lineWidth = 1.2; k.beginPath(); for (let x = 60; x < 1030; x += 14) { k.moveTo(x, 688); k.lineTo(x + (x - 540) * 0.1, 612); } k.stroke(); }
  k.fillStyle = pc(p, "#d8c890", "#20283e"); k.beginPath(); k.moveTo(620, 612); k.quadraticCurveTo(615, 500, 720, 470); k.quadraticCurveTo(825, 500, 820, 612); k.closePath(); k.fill(); k.stroke(); // dome
  if (lit(p)) { k.strokeStyle = "rgba(60,40,10,0.35)"; k.lineWidth = 1.5; k.beginPath(); for (let q = -3; q <= 3; q++) { k.moveTo(720 + q * 28, 612); k.quadraticCurveTo(720 + q * 22, 520, 720, 472); } k.stroke(); }
  k.fillStyle = pc(p, "#8a7a5a", "#121a2c"); k.fillRect(610, 600, 220, 14);
  k.strokeStyle = pc(p, "#c8a040", "#4a4a60"); k.lineWidth = 4; k.beginPath(); k.moveTo(720, 470); k.lineTo(720, 436); k.stroke(); k.beginPath(); k.arc(720, 424, 11, 0.7, TAU - 0.7); k.stroke(); // crescent finial
  k.fillStyle = wl; k.fillRect(90, 690, 900, 380); k.strokeStyle = ink(p); k.lineWidth = 3; k.strokeRect(90, 690, 900, 380);
  k.fillStyle = pc(p, "#cdbf9c", "#121a32"); k.fillRect(90, 690, 900, 18); k.fillRect(90, 1000, 900, 70);
  for (let x = 120; x < 980; x += 40) { k.fillStyle = pc(p, "#3e6a54", "#0a1424"); k.fillRect(x, 1010, 20, 6); } // tile band
  const arch = (x: number, y: number, w: number, h: number) => { k.beginPath(); k.moveTo(x, y + h); k.lineTo(x, y + w * 0.5); k.quadraticCurveTo(x, y, x + w / 2, y - w * 0.15); k.quadraticCurveTo(x + w, y, x + w, y + w * 0.5); k.lineTo(x + w, y + h); k.closePath(); };
  for (const wx of [140, 300, 690, 850]) { arch(wx, 760, 100, 200); k.fillStyle = "rgba(255,218,150,0.98)"; k.fill(); k.strokeStyle = pc(p, "#3e6a54", "#0a1424"); k.lineWidth = 7; k.stroke();
    k.strokeStyle = "rgba(90,60,30,0.55)"; k.lineWidth = 2; k.beginPath(); for (let q = 1; q < 4; q++) { k.moveTo(wx + q * 25, 770); k.lineTo(wx + q * 25, 960); } for (let q = 1; q < 6; q++) { k.moveTo(wx, 780 + q * 30); k.lineTo(wx + 100, 780 + q * 30); } k.stroke(); } // grilles
  arch(440, 740, 200, 260); k.fillStyle = "rgba(255,214,150,0.98)"; k.fill(); k.strokeStyle = pc(p, "#3e6a54", "#0a1424"); k.lineWidth = 9; k.stroke(); // open doorway
  // inside the doorway: carpet, a row of seated students reading (tiny silhouettes, backs), a hanging lamp
  k.fillStyle = "rgba(160,60,50,0.8)"; k.fillRect(446, 940, 188, 60);
  for (let i = 0; i < 6; i++) { const sx = 462 + i * 30, sy = 990; k.fillStyle = i % 2 ? "rgba(40,24,14,0.9)" : "rgba(235,228,210,0.95)"; k.beginPath(); k.ellipse(sx, sy - 18, 12, 20, 0, 0, TAU); k.fill(); k.beginPath(); k.arc(sx, sy - 44, 8, 0, TAU); k.fill(); }
  { k.fillStyle = "rgba(30,24,14,0.9)"; k.fillRect(530, 760, 4, 60); k.beginPath(); k.ellipse(532, 826, 18, 10, 0, 0, TAU); k.fill(); }
  // signboard "SURAU" (crisp), a wall clock-less plaque, a speaker horn under the eaves
  k.fillStyle = pc(p, "#3e6a54", "#0a1424"); k.fillRect(420, 712, 240, 22); k.fillStyle = pc(p, "#f4ecd8", "#c8d8b8"); k.font = "700 18px Arial, sans-serif"; k.textAlign = "center"; k.textBaseline = "middle"; k.fillText("SURAU", 540, 724);
  k.fillStyle = pc(p, "#9a9a92", "#141c30"); k.beginPath(); k.moveTo(960, 700); k.lineTo(1000, 690); k.lineTo(1000, 730); k.closePath(); k.fill();
  // steps + rows of slippers, a shoe rack, the wuduk taps on the right
  k.fillStyle = pc(p, "#c8bea6", "#121a30"); k.fillRect(380, 1070, 320, 18); k.fillRect(360, 1088, 360, 18); k.strokeStyle = ink(p); k.lineWidth = 2; k.strokeRect(380, 1070, 320, 18); k.strokeRect(360, 1088, 360, 18);
  for (let i = 0; i < 26; i++) { const sx = 180 + (i % 13) * 58 + 10 * hash(i), sy = 1112 + Math.floor(i / 13) * 26 + 6 * hash(i * 3), r = (hash(i * 7) - 0.5) * 0.8; k.save(); k.translate(sx, sy); k.rotate(r); k.fillStyle = cloth(p, i); k.beginPath(); k.ellipse(-10, 0, 14, 6, 0, 0, TAU); k.ellipse(10, 2, 14, 6, 0.1, 0, TAU); k.fill(); k.strokeStyle = ink(p, 0.8); k.lineWidth = 1; k.stroke(); k.restore(); }
  k.fillStyle = WOOD2(p); k.fillRect(110, 980, 150, 110); k.strokeStyle = ink(p); k.lineWidth = 2; k.strokeRect(110, 980, 150, 110); for (let q = 1; q < 4; q++) { k.beginPath(); k.moveTo(110, 980 + q * 27); k.lineTo(260, 980 + q * 27); k.stroke(); }
  for (let q = 0; q < 8; q++) { k.fillStyle = cloth(p, q + 2); k.fillRect(118 + (q % 4) * 34, 990 + Math.floor(q / 4) * 27, 26, 10); }
  k.fillStyle = pc(p, "#d8d0bc", "#141c30"); k.fillRect(840, 1040, 200, 60); k.strokeStyle = ink(p); k.strokeRect(840, 1040, 200, 60); for (let q = 0; q < 4; q++) { k.fillStyle = pc(p, "#9a9a92", "#202a40"); k.fillRect(860 + q * 46, 1030, 6, 14); k.fillRect(860 + q * 46, 1030, 14, 5); }
  k.fillStyle = pc(p, "#8a8a74", "#0c1424"); k.fillRect(-260, 1100, 1600, 1080); // yard
  if (lit(p)) { k.fillStyle = "rgba(40,40,20,0.25)"; for (let i = 0; i < 300; i++) { k.beginPath(); k.arc(-250 + hash(i * 3.3) * 1600, 1160 + hash(i * 2.1) * 1000, 1 + 2 * hash(i), 0, TAU); k.fill(); } }
  // slippers re-drawn over the yard edge
  for (let i = 0; i < 26; i++) { const sx = 180 + (i % 13) * 58 + 10 * hash(i), sy = 1112 + Math.floor(i / 13) * 26 + 6 * hash(i * 3), r = (hash(i * 7) - 0.5) * 0.8; k.save(); k.translate(sx, sy); k.rotate(r); k.fillStyle = cloth(p, i); k.beginPath(); k.ellipse(-10, 0, 14, 6, 0, 0, TAU); k.ellipse(10, 2, 14, 6, 0.1, 0, TAU); k.fill(); k.strokeStyle = ink(p, 0.8); k.lineWidth = 1; k.stroke(); k.strokeStyle = pc(p, "#e8e0c8", "#2a3450"); k.beginPath(); k.moveTo(-14, -2); k.lineTo(-6, 0); k.moveTo(6, 0); k.lineTo(14, 2); k.stroke(); k.restore(); }
}
function streetLamp(c: C2, p: Pal, x: number, y: number, h: number, t: number, arm = -1) {
  c.strokeStyle = pc(p, "#4a4a46", "#060a14"); c.lineWidth = h * 0.018; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - h); c.quadraticCurveTo(x, y - h * 1.04, x + arm * h * 0.14, y - h * 1.02); c.stroke();
  c.fillStyle = pc(p, "#3a3a36", "#05080f"); c.beginPath(); c.ellipse(x + arm * h * 0.16, y - h * 1.0, h * 0.06, h * 0.02, 0, 0, TAU); c.fill();
  glowDot(c, x + arm * h * 0.16, y - h * 0.99, h * 0.22, 0.75, "255,226,170"); c.fillStyle = "rgba(255,248,224,0.95)"; c.beginPath(); c.ellipse(x + arm * h * 0.16, y - h * 0.99, h * 0.035, h * 0.01, 0, 0, TAU); c.fill();
  moths(c, p, x + arm * h * 0.16, y - h * 0.95, h * 0.12, 5, t, Math.max(2, h * 0.012), x);
}
function flag(c: C2, p: Pal, x: number, y: number, w: number, h: number, t: number) {
  const g = gust(t) * 0.6 + 0.4, n = 14; c.save();
  const at = (u: number, v: number): P2 => [x + u * w * (0.92 + 0.08 * g), y + v * h + Math.sin(u * 5 - t * 3.2) * h * 0.12 * u * g + u * h * 0.25 * (1 - g)];
  for (let s = 0; s < 14; s++) { c.fillStyle = s % 2 ? pc(p, "#f4ecda", "#2a3450") : pc(p, "#c4302a", "#2a1426"); c.beginPath(); for (let i = 0; i <= n; i++) { const [px, py] = at(i / n, s / 14); if (i) c.lineTo(px, py); else c.moveTo(px, py); } for (let i = n; i >= 0; i--) { const [px, py] = at(i / n, (s + 1) / 14); c.lineTo(px, py); } c.fill(); }
  c.fillStyle = pc(p, "#2a3a7a", "#101a3a"); c.beginPath(); for (let i = 0; i <= 7; i++) { const [px, py] = at((i / 7) * 0.5, 0); if (i) c.lineTo(px, py); else c.moveTo(px, py); } for (let i = 7; i >= 0; i--) { const [px, py] = at((i / 7) * 0.5, 8 / 14); c.lineTo(px, py); } c.fill();
  const [mx, my] = at(0.17, 0.29); c.fillStyle = pc(p, "#f0c830", "#5a5a40"); c.beginPath(); c.arc(mx, my, h * 0.17, 0, TAU); c.fill(); c.fillStyle = pc(p, "#2a3a7a", "#101a3a"); c.beginPath(); c.arc(mx + h * 0.05, my, h * 0.14, 0, TAU); c.fill();
  c.fillStyle = pc(p, "#f0c830", "#5a5a40"); const [sx, sy] = at(0.32, 0.29); c.beginPath(); for (let i = 0; i < 28; i++) { const a = (i / 28) * TAU, r = i % 2 ? h * 0.06 : h * 0.15; c.lineTo(sx + Math.cos(a) * r, sy + Math.sin(a) * r); } c.fill();
  c.restore();
}
function placeShot(): Shot {
  return {
    name: "place", a: PA, b: PB, dust: 0.15,
    draw: (c, p, u, t, L) => {
      const cr = cricketsOn(t), br = gust(t);
      if (t < P_CUT) {
        L(0.3); FULL(c, p, "h9_pl_sky", (k) => plSky(k, p), 0.4);
        // crescent moon (right, clear of the labels), twinkling stars, a slow cloud, a fruit bat crossing
        { const mx = 890, my = 360; glowDot(c, mx, my, 170, lit(p) ? 0.4 : 0.3, "220,230,255"); c.fillStyle = pc(p, "#fbf6e8", "#d8e2f8"); c.beginPath(); c.arc(mx, my, 34, 0, TAU); c.fill(); c.fillStyle = pc(p, "#d6ccb4", "#0a1226"); c.beginPath(); c.arc(mx + 14, my - 8, 31, 0, TAU); c.fill(); }
        for (let i = 0; i < 14; i++) { const tw = Math.pow(pos(Math.sin(t * 1.3 + i * 2.7)), 4); c.fillStyle = pc(p, `rgba(40,30,20,${0.5 * tw})`, `rgba(220,230,255,${0.9 * tw})`); c.beginPath(); c.arc(-100 + hash(i * 8.1) * 1300, -100 + hash(i * 2.9) * 700, 1.4 + 1.6 * tw, 0, TAU); c.fill(); }
        { const x = 200 + (t - PA) * 14; c.fillStyle = pc(p, "rgba(130,120,100,0.3)", "rgba(30,44,80,0.55)"); c.beginPath(); c.ellipse(x, 600, 260, 20, 0, 0, TAU); c.ellipse(x + 160, 620, 180, 14, 0, 0, TAU); c.fill(); }
        { const q = (t - PA) / 2.2, bx = lerp(1150, -120, q), by = 560 - 50 * Math.sin(q * 3), fl = 0.5 + 0.5 * Math.sin(t * 9); c.fillStyle = pc(p, "#1a1814", "#020308"); c.beginPath(); c.ellipse(bx, by, 5, 3, 0, 0, TAU); c.fill(); for (const sd of [-1, 1]) { c.beginPath(); c.moveTo(bx, by); c.quadraticCurveTo(bx + sd * 10, by - 8 * fl, bx + sd * 22, by - 4 * fl + 2); c.lineTo(bx + sd * 12, by + 3); c.fill(); } }
        L(0.5); FULL(c, p, "h9_pl_hills", (k) => plHills(k, p), 0.45);
        L(0.6); fogBand(c, p, 985, 70, (lit(p) ? 0.35 : 0.42) * (0.6 + mist(t)), t, 3); fogBand(c, p, 900, 60, lit(p) ? 0.2 : 0.25, t * 0.7, 8);
        L(0.85); cached(c, p, "h9_pl_school", -260, 700, 1600, 420, 0.6, (k) => { asramaBlock(k, p); surauFar(k, p); });
        // lit windows breathing warm, the flag on its pole, a cat crossing the walkway, a warden's torch on the corridor
        for (let i = 0; i < 4; i++) glowDot(c, 837 + i * 62, 1010, 46, 0.35 + 0.05 * Math.sin(t * 1.3 + i), "255,214,150");
        glowDot(c, 930, 900, 90, 0.18, "255,214,150");
        { c.strokeStyle = pc(p, "#d8d0c0", "#3a4460"); c.lineWidth = 4; c.beginPath(); c.moveTo(760, 1072); c.lineTo(760, 780); c.stroke(); c.fillStyle = c.strokeStyle as string; c.beginPath(); c.arc(760, 778, 5, 0, TAU); c.fill(); flag(c, p, 763, 786, 92, 48, t); c.strokeStyle = ink(p, 0.6); c.lineWidth = 1; c.beginPath(); c.moveTo(756, 790); c.lineTo(756, 1060); c.stroke(); }
        { const q = sst(PA + 0.3, P_CUT, t), x = lerp(712, 790, q); c.fillStyle = pc(p, "#1a1410", "#020408"); c.beginPath(); c.ellipse(x, 1050, 10, 5, 0, 0, TAU); c.arc(x + 9, 1045, 4, 0, TAU); c.fill(); c.strokeStyle = c.fillStyle as string; c.lineWidth = 2; c.beginPath(); c.moveTo(x - 9, 1050); c.quadraticCurveTo(x - 18, 1044 + 3 * Math.sin(t * 2), x - 16, 1036); c.stroke(); }
        { const q = (t - PA) / (P_CUT - PA), tx = lerp(150, 420, q); glowDot(c, tx, 925, 30, 0.6, "255,236,200"); c.fillStyle = "rgba(255,250,230,0.95)"; c.beginPath(); c.arc(tx, 925, 2.5, 0, TAU); c.fill(); }
        L(1); FULL(c, p, "h9_pl_field", (k) => plField(k, p), 0.45);
        streetLamp(c, p, 930, 1240, 400, t, -1);
        // grass tufts swaying in the near field, fireflies over the field edge, frogs' calls as tiny glints in a puddle
        for (let i = 0; i < 18; i++) { const x = -40 + i * 66 + 20 * hash(i), y = 1530 + 120 * hash(i * 3), sw = (6 + 4 * br) * Math.sin(t * 1.1 + i); c.strokeStyle = pc(p, "#5a5c3a", "#050a14"); c.lineWidth = 3; c.beginPath(); for (let q = -2; q <= 2; q++) { c.moveTo(x + q * 6, y); c.quadraticCurveTo(x + q * 8, y - 20, x + q * 10 + sw, y - 40 - 10 * hash(i + q)); } c.stroke(); }
        for (let i = 0; i < 10; i++) { const fx = 80 + hash(i * 3.1) * 900 + 30 * Math.sin(t * 0.4 + i), fy = 1080 + hash(i * 5.3) * 140 + 12 * Math.sin(t * 0.6 + i), fa = cr * (0.2 + 0.8 * Math.pow(pos(Math.sin(t * 1.2 + i * 2.2)), 2)); glowDot(c, fx, fy, 14, fa * 0.7, "214,255,160"); }
        fg(c, p, L, () => { c.fillRect(1066, -100, 50, 2200); }, 8);
        return;
      }
      // ---- the surau front: lit arched windows, the open door, students reading inside, slippers on the steps
      L(0.6); FULL(c, p, "h9_pl_surau", (k) => surauNear(k, p), 0.5);
      for (const wx of [190, 350, 740, 900]) glowDot(c, wx, 880, 120, 0.3 + 0.04 * Math.sin(t * 1.1 + wx), "255,214,150");
      glowDot(c, 540, 880, 190, 0.35, "255,214,150");
      // inside: students' heads bobbing as they read; the hanging lamp sways a little
      for (let i = 0; i < 6; i++) { const sx = 462 + i * 30, bob = 2.5 * Math.sin(t * 1.6 + i * 1.3); c.fillStyle = i % 2 ? "rgba(40,24,14,0.95)" : "rgba(235,228,210,0.98)"; c.beginPath(); c.arc(sx, 946 + bob, 8.5, 0, TAU); c.fill(); }
      // a cat asleep on the step (breathing), a dripping wuduk tap with ripples, moths at the lamp, the speaker horn
      { const b = 1 + 0.04 * Math.sin(t * 1.7); c.fillStyle = pc(p, "#3a2a1c", "#03050a"); c.beginPath(); c.ellipse(660, 1064, 30 * b, 14 * b, 0, Math.PI, TAU); c.fill(); c.beginPath(); c.arc(684, 1058, 9, 0, TAU); c.fill(); c.beginPath(); c.moveTo(680, 1050); c.lineTo(683, 1043); c.lineTo(687, 1050); c.fill(); }
      for (let q = 0; q < 4; q++) { const per = 1.3 + 0.3 * q, ph = ((t + q * 0.37) % per) / per, x = 866 + q * 46; if (ph < 0.6) { c.fillStyle = pc(p, "rgba(220,230,236,0.9)", "rgba(140,170,220,0.6)"); c.beginPath(); c.ellipse(x, 1046 + ph * 50, 2.5, 4, 0, 0, TAU); c.fill(); } else { const r = (ph - 0.6) / 0.4; c.strokeStyle = pc(p, `rgba(240,240,236,${0.6 * (1 - r)})`, `rgba(140,170,220,${0.4 * (1 - r)})`); c.lineWidth = 1.2; c.beginPath(); c.ellipse(x, 1090, 4 + 14 * r, (4 + 14 * r) * 0.3, 0, 0, TAU); c.stroke(); } }
      L(1); streetLamp(c, p, 1000, 1500, 760, t, -1);
      for (let i = 0; i < 8; i++) { const fx = 60 + hash(i * 3.3) * 900 + 30 * Math.sin(t * 0.5 + i), fy = 1180 + hash(i * 7.1) * 200, fa = cr * (0.2 + 0.8 * Math.pow(pos(Math.sin(t * 1.1 + i * 2.2)), 2)); glowDot(c, fx, fy, 12, fa * 0.6, "214,255,160"); }
      fogBand(c, p, 1150, 80, lit(p) ? 0.12 : 0.2, t, 11);
      fg(c, p, L, () => { c.fillRect(-40, -100, 50, 2200); }, 8);
    },
    lights: (u, t) => {
      if (t < P_CUT) return [{ k: "spot", x: 890, y: 360, r: 600, i: 0.35, col: MOON }, { k: "spot", x: 540, y: 900, r: 900, i: 0.2, col: MOON }, { k: "spot", x: 930, y: 1010, r: 220, i: 0.6, col: SURAU }, { k: "spot", x: 300, y: 950, r: 360, i: 0.25, col: WARM },
        { k: "spot", x: 840, y: 1150, r: 300, i: 0.6, col: WARM }, { k: "spot", x: 540, y: 1500, r: 800, i: 0.14, col: MOON }];
      return [{ k: "spot", x: 540, y: 860, r: 520, i: 0.8, col: SURAU }, { k: "spot", x: 240, y: 860, r: 300, i: 0.45, col: SURAU }, { k: "spot", x: 800, y: 860, r: 300, i: 0.45, col: SURAU }, { k: "spot", x: 540, y: 1110, r: 520, i: 0.45, col: SURAU },
        { k: "spot", x: 860, y: 1250, r: 420, i: 0.5, col: WARM }, { k: "spot", x: 720, y: 500, r: 300, i: 0.25, col: MOON }];
    },
    amb: () => 0.1,
    cam: cuts([{ a: PA, z0: 1.04, z1: 1.09, cx0: 540, cy0: 900, cx1: 560, cy1: 940 }, { a: P_CUT, z0: 1.05, z1: 1.1, cx0: 540, cy0: 880, cx1: 540, cy1: 900 }], PB),
  };
}

// ================================================================== 3 YASIN: inside the surau, students in seiza reading Yasin on rehals (boys in songkok
// near, girls in white telekung behind the sheer divider), the ustaz at the front, fans, clock, Quran shelf; cut to the girls; [surahYasin] close on the page
const [YA, YB] = SHOT_RANGE("yasin"), SY = CUE("surahYasin"), Y_CUT = lerp(YA, SY, 0.6);
const ySeg = (t: number) => (t < Y_CUT ? 0 : t < SY ? 1 : 2);
const JS: Pj = { f: 760, hy: 700, hc: 1.25, cx: 540 };
const SAF = [-0.6, 0.45, 1.5];
const LK_TEEN = 1.6, LK_ADULT = 1.7;
function songkok(c: C2, p: Pal, J: Joints) {
  const hs = J.HS, d = J.d, cx = J.head[0] + d * 0.1 * hs, top = J.crown[1] - 0.06 * hs;
  c.fillStyle = pc(p, "#141210", "#020306"); c.beginPath(); c.moveTo(cx - 0.52 * hs, top + 0.4 * hs); c.lineTo(cx - 0.48 * hs, top); c.quadraticCurveTo(cx, top - 0.06 * hs, cx + 0.48 * hs, top); c.lineTo(cx + 0.52 * hs, top + 0.4 * hs); c.closePath(); c.fill();
  if (lit(p)) { c.strokeStyle = "rgba(240,230,200,0.3)"; c.lineWidth = Math.max(0.6, hs * 0.03); c.beginPath(); c.moveTo(cx - 0.46 * hs, top + 0.06 * hs); c.quadraticCurveTo(cx, top, cx + 0.46 * hs, top + 0.06 * hs); c.stroke(); }
}
function smallRehal(c: C2, p: Pal, x: number, y: number, h: number, dir: number) {
  c.fillStyle = WOOD(p); c.strokeStyle = ink(p, 0.8); c.lineWidth = Math.max(0.8, h * 0.02);
  for (const sd of [-1, 1]) { c.beginPath(); c.moveTo(x - sd * h * 0.35, y); c.lineTo(x - sd * h * 0.25, y); c.lineTo(x + sd * h * 0.3, y - h * 0.75); c.lineTo(x + sd * h * 0.2, y - h * 0.75); c.closePath(); c.fill(); c.stroke(); }
  c.fillStyle = PAPER(p); c.beginPath(); c.moveTo(x, y - h * 0.5); c.lineTo(x - dir * h * 0.05, y - h * 0.95); c.lineTo(x - dir * h * 0.38, y - h * 0.86); c.lineTo(x - dir * h * 0.3, y - h * 0.42); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = pc(p, "#2f5a3e", "#0a1424"); c.fillRect(x - h * 0.06, y - h * 0.55, h * 0.12, h * 0.06);
}
const GIRL = (p: Pal) => pc(p, "#7d6c52", "#141a2e");
/** reading pose in seiza facing dir: hand on the book's edge, head bowed, gentle rocking */
function readPose(x: number, y: number, h: number, dir: 1 | -1, t: number, seed: number): SidePose {
  const rock = 0.04 * Math.sin(t * 1.5 + seed * 1.7);
  return { dir, posture: "seiza", lean: 0.2 + rock, head: 0.4 + 0.03 * Math.sin(t * 0.9 + seed), reachF: [x + dir * 0.28 * h, y - 0.17 * h], gripF: "open", curlF: 0.3, reachB: [x + dir * 0.22 * h, y - 0.12 * h], gripB: "relaxed", idle: { t, seed, amount: 0.3 } };
}
function yHall(k: C2, p: Pal, j: Pj) {
  const XL = -3.0, XR = 4.2, ZB = 9.5, CH = 3.4, z0 = 0.6;
  k.fillStyle = WALL(p); k.fillRect(-300, -300, 1700, 2560);
  fill3(k, p, j, [[XL, CH, z0], [XR, CH, z0], [XR, CH, ZB], [XL, CH, ZB]], CEIL(p));
  k.strokeStyle = ink(p, 0.3); k.lineWidth = 1; k.beginPath(); for (let x = XL; x < XR; x += 0.6) line3(k, j, [x, CH, z0], [x, CH, ZB]); for (let z = 1; z < ZB; z += 0.6) line3(k, j, [XL, CH, z], [XR, CH, z]); k.stroke(); // ceiling boards
  fill3(k, p, j, [[XL, 0, z0], [XR, 0, z0], [XR, 0, ZB], [XL, 0, ZB]], pc(p, "#8a3a32", "#120c1c"));
  // carpet: saf lines (prayer rows) along Z, little arches
  k.strokeStyle = pc(p, "rgba(220,180,110,0.6)", "rgba(80,70,110,0.35)"); k.lineWidth = 2; k.beginPath(); for (let x = XL + 0.4; x < XR; x += 1.1) line3(k, j, [x, 0, z0], [x, 0, ZB]); k.stroke();
  k.lineWidth = 1; k.beginPath(); for (let x = XL + 0.4; x < XR - 1; x += 1.1) for (let z = 1; z < ZB; z += 0.55) { const a = PJ(j, x + 0.1, 0, z), b = PJ(j, x + 0.75, 0, z + 0.27), cc = PJ(j, x + 0.1, 0, z + 0.5); k.moveTo(a[0], a[1]); k.quadraticCurveTo(b[0], b[1], cc[0], cc[1]); } k.stroke();
  // walls: qibla wall on the left with the mihrab arch + mimbar; back wall with windows, calligraphy, clock, Quran shelf, speaker
  fill3(k, p, j, [[XL, 0, z0], [XL, CH, z0], [XL, CH, ZB], [XL, 0, ZB]], WALL(p), 1.5);
  fill3(k, p, j, [[XL, 0, z0], [XL, 0.9, z0], [XL, 0.9, ZB], [XL, 0, ZB]], WALL2(p));
  fill3(k, p, j, [[XR, 0, z0], [XR, CH, z0], [XR, CH, ZB], [XR, 0, ZB]], WALL(p), 1.5);
  fill3(k, p, j, [[XL, 0, ZB], [XR, 0, ZB], [XR, CH, ZB], [XL, CH, ZB]], WALL(p), 1.5);
  fill3(k, p, j, [[XL, 0, ZB], [XR, 0, ZB], [XR, 0.9, ZB], [XL, 0.9, ZB]], WALL2(p));
  { k.beginPath(); const pts: V3[] = []; for (let i = 0; i <= 20; i++) { const q = i / 20, z = lerp(4.6, 6.0, q), y = 2.0 + 0.55 * Math.sin(Math.PI * q); pts.push([XL, y, z]); } [[XL, 0, 6.0], [XL, 0, 4.6]].forEach((v) => pts.push(v as V3)); poly3(k, j, pts); k.fillStyle = pc(p, "#cfc2a0", "#0e1628"); k.fill(); k.strokeStyle = pc(p, "#3e6a54", "#0a1424"); k.lineWidth = 4; k.stroke(); hatch3(k, p, j, [[XL, 0, 4.7], [XL, 0, 5.9], [XL, 2.2, 5.9], [XL, 2.2, 4.7]], 10, 0.15); }
  for (let st = 0; st < 3; st++) box3(k, p, j, XL + 0.02, XL + 0.5 - st * 0.12, 0, 0.3 + st * 0.3, 6.2 + st * 0.18, 6.9, WOOD(p), WOOD2(p), WOOD(p), 1.2); // mimbar steps
  for (let i = 0; i < 3; i++) { const xa = -1.6 + i * 2.0, xb = xa + 1.1; fill3(k, p, j, [[xa, 1.2, ZB], [xb, 1.2, ZB], [xb, 2.6, ZB], [xa, 2.6, ZB]], pc(p, "#9aa8b0", "#0c1830"), 1.5);
    k.strokeStyle = ink(p, 0.6); k.lineWidth = 1; k.beginPath(); for (let q = 1; q < 9; q++) line3(k, j, [xa, 1.2 + q * 0.155, ZB], [xb, 1.2 + q * 0.155 - 0.04, ZB]); line3(k, j, [(xa + xb) / 2, 1.2, ZB], [(xa + xb) / 2, 2.6, ZB]); k.stroke(); }
  fill3(k, p, j, [[-0.3, 2.75, ZB], [0.9, 2.75, ZB], [0.9, 3.2, ZB], [-0.3, 3.2, ZB]], pc(p, "#2a4a3a", "#0a1424"), 1.5); // calligraphy frame
  { k.save(); poly3(k, j, [[-0.25, 2.8, ZB], [0.85, 2.8, ZB], [0.85, 3.15, ZB], [-0.25, 3.15, ZB]]); k.clip(); const [a0, a1] = PJ(j, -0.2, 3.0, ZB), [b0] = PJ(j, 0.8, 3.0, ZB); script(k, p, a0, b0, a1 - 12, a1 + 12, 1, 5.5, 1.6, 1); k.restore(); }
  box3(k, p, j, 1.6, 3.6, 0.0, 1.1, ZB - 0.35, ZB - 0.02, WOOD(p), WOOD2(p), WOOD(p), 1.2); // Quran shelf
  for (let r = 0; r < 2; r++) for (let i = 0; i < 26; i++) { const x = 1.68 + i * 0.072, y = 0.12 + r * 0.5; fill3(k, p, j, [[x, y, ZB - 0.36], [x + 0.055, y, ZB - 0.36], [x + 0.055, y + 0.32 + 0.04 * hash(i + r), ZB - 0.36], [x, y + 0.32 + 0.04 * hash(i + r), ZB - 0.36]], i % 3 ? pc(p, "#2f5a3e", "#0a1424") : pc(p, "#7a2a28", "#140c1c")); }
  fill3(k, p, j, [[3.0, 2.6, ZB], [3.35, 2.6, ZB], [3.35, 2.95, ZB], [3.0, 2.95, ZB]], pc(p, "#3a3a36", "#060a14"), 1); // speaker box
  // the sheer divider curtain (behind the boys, in front of the girls) is drawn live; its stands are here
}
function yGirls(k: C2, p: Pal, j: Pj) {
  for (const z of [6.4, 5.6, 4.8]) for (const X of SAF) {
    const [x, y] = PJ(j, X, 0, z), h = LK_TEEN * SC(j, z), sd = Math.round(z * 10 + X * 3);
    smallRehal(k, p, x - 0.36 * h, y, 0.2 * h, -1);
    kakak(k, p, x, y, h, pc(p, "#7d6c52", "#141a2e"), readPose(x, y, h, -1, 3 + sd, sd), { t: 3 + sd, act: "pray", seed: sd });
  }
}
function yasinShot(): Shot {
  const BOYS: { X: number; Z: number; seed: number }[] = []; for (const z of [3.4, 2.6]) for (const X of SAF) BOYS.push({ X, Z: z, seed: Math.round(X * 7 + z * 11) });
  return {
    name: "yasin", a: YA, b: YB, dust: 0.4,
    draw: (c, p, u, t, L) => {
      const seg = ySeg(t);
      if (seg === 0) {
        L(1); FULL(c, p, "h9_ys_hall", (k) => { yHall(k, p, JS); yGirls(k, p, JS); });
        // the sheer divider over the girls (breathing in the fan's air), fans turning, the clock, a moth at the lamp
        { const zd = 4.15, x0 = -1.9, x1 = 3.9, yb = 1.15, sway = 0.03 * Math.sin(t * 0.9); poly3(c, JS, [[x0, 0, zd], [x1, 0, zd], [x1, yb, zd + sway], [x0, yb, zd - sway]]); c.fillStyle = pc(p, "rgba(246,242,232,0.3)", "rgba(110,130,170,0.18)"); c.fill();
          c.strokeStyle = pc(p, "rgba(140,130,110,0.4)", "rgba(110,130,170,0.25)"); c.lineWidth = 1.2; c.beginPath(); for (let i = 0; i <= 40; i++) { const X = lerp(x0, x1, i / 40), w = 0.04 * Math.sin(t * 1.2 + i * 0.7); line3(c, JS, [X, 0.02, zd], [X + w, yb, zd]); } c.stroke();
          c.strokeStyle = pc(p, "#c8b880", "#2a3048"); c.lineWidth = 3; c.beginPath(); line3(c, JS, [x0, yb, zd], [x1, yb, zd]); for (const X of [x0, 0.9, x1]) line3(c, JS, [X, 0, zd], [X, yb + 0.05, zd]); c.stroke(); }
        for (const z of [4.5, 7.5]) { const [x, y] = PJ(JS, 1.7, 3.0, z); ceilFan(c, p, x, y, 0.7 * SC(JS, z), t, 2.6, 0.4 * SC(JS, z)); }
        { const [x, y] = PJ(JS, 2.4, 2.95, 9.48); clock(c, p, x, y, 0.16 * SC(JS, 9.48), t, 10.3); }
        { const [x, y] = PJ(JS, -2.95, 2.3, 3.8), sc = SC(JS, 3.8); c.fillStyle = pc(p, "#c8a040", "#3a3a50"); c.fillRect(x - 0.06 * sc, y - 0.1 * sc, 0.12 * sc, 0.12 * sc); glowDot(c, x, y + 0.04 * sc, 0.6 * sc, 0.5, "255,214,150"); moths(c, p, x, y, 0.25 * sc, 3, t, 0.02 * sc, 7); } // wall lamp
        // the ustaz at the front (seiza facing the students, reading aloud: jaw moves), mic stand
        { const z = 4.3, X = -2.25, [x, y] = PJ(JS, X, 0, z), h = LK_ADULT * SC(JS, z); smallRehal(c, p, x + 0.36 * h, y, 0.2 * h, 1);
          ustaz(c, p, x, y, h, p.fig, { ...readPose(x, y, h, 1, t, 4), jaw: 0.25 + 0.2 * Math.sin(t * 6.1) * Math.sin(t * 2.3) }, { t, act: "stand", seed: 8 });
          const mx = x + 0.5 * h; c.strokeStyle = pc(p, "#3a3a36", "#060a14"); c.lineWidth = 3; c.beginPath(); c.moveTo(mx, y); c.lineTo(mx, y - 0.5 * h); c.lineTo(mx - 0.12 * h, y - 0.56 * h); c.stroke(); c.fillStyle = c.strokeStyle as string; c.beginPath(); c.ellipse(mx - 0.13 * h, y - 0.565 * h, 6, 4, 0.4, 0, TAU); c.fill(); }
        // boys (live, back to front): songkok, rocking gently as they read
        for (const B of BOYS) { const [x, y] = PJ(JS, B.X, 0, B.Z), h = LK_TEEN * SC(JS, B.Z); smallRehal(c, p, x - 0.36 * h, y, 0.2 * h, -1);
          c.fillStyle = shade(p, 0.3); c.beginPath(); c.ellipse(x, y + 2, 0.22 * h, 0.02 * h, 0, 0, TAU); c.fill();
          const J = adik(c, p, x, y, h, p.fig, readPose(x, y, h, -1, t, B.seed), { t, helmet: "none", seed: B.seed }); songkok(c, p, J); }
        // near carpet: stacked Yasin booklets, a songkok left behind, a tasbih, a tissue box (calm under the captions)
        L(1.2); cached(c, p, "h9_ys_near", -260, 1150, 1600, 1030, 0.5, (k) => {
                    for (let i = 0; i < 5; i++) { k.fillStyle = i % 2 ? pc(p, "#2f5a3e", "#0a1424") : pc(p, "#7a2a28", "#140c1c"); k.fillRect(120 + i * 3, 1500 - i * 22, 220, 22); k.strokeStyle = ink(p); k.lineWidth = 2; k.strokeRect(120 + i * 3, 1500 - i * 22, 220, 22); k.fillStyle = PAPER(p); k.fillRect(124 + i * 3, 1504 - i * 22, 212, 4); }
          k.fillStyle = pc(p, "#141210", "#020306"); k.beginPath(); k.ellipse(820, 1560, 90, 34, 0, 0, TAU); k.fill(); k.fillRect(730, 1500, 180, 60); k.beginPath(); k.ellipse(820, 1500, 90, 30, 0, 0, TAU); k.fill();
          k.fillStyle = pc(p, "#e8e0c8", "#1a2236"); k.fillRect(470, 1640, 150, 70); k.strokeStyle = ink(p); k.strokeRect(470, 1640, 150, 70);
        });
        tasbih(c, p, 600, 1450, 2, t);
        fg(c, p, L, () => { c.fillRect(1030, -100, 80, 2200); }, 8);
        return;
      }
      if (seg === 1) {
        // ---- girls in white telekung reading behind the sheer divider (medium); the lamp, the calligraphy, a fan above
        L(0.7); FULLB(c, p, "h9_ys_gwall", 3, (k) => {
          k.fillStyle = WALL(p); k.fillRect(-260, -260, 1600, 2440); k.fillStyle = WALL2(p); k.fillRect(-260, 880, 1600, 260);
          k.strokeStyle = ink(p, 0.6); k.lineWidth = 2; k.beginPath(); k.moveTo(-260, 880); k.lineTo(1340, 880); k.stroke();
          k.fillStyle = pc(p, "#9aa8b0", "#0c1830"); k.fillRect(640, 420, 300, 380); k.strokeStyle = ink(p); k.lineWidth = 3; k.strokeRect(640, 420, 300, 380); k.lineWidth = 1.5; k.beginPath(); for (let q = 1; q < 10; q++) { k.moveTo(640, 420 + q * 38); k.lineTo(940, 412 + q * 38); } k.moveTo(790, 420); k.lineTo(790, 800); k.stroke();
          k.fillStyle = pc(p, "#2a4a3a", "#0a1424"); k.fillRect(120, 470, 400, 150); k.strokeStyle = pc(p, "#c8a040", "#3a3a50"); k.lineWidth = 4; k.strokeRect(126, 476, 388, 138); script(k, p, 150, 490, 520, 570, 1, 2.2, 3, 1);
          k.fillStyle = pc(p, "#7e322c", "#100a18"); k.fillRect(-260, 1140, 1600, 1040);
          k.strokeStyle = pc(p, "rgba(220,180,110,0.5)", "rgba(80,70,110,0.3)"); k.lineWidth = 2; k.beginPath(); for (let y = 1160; y < 2180; y += 70) { k.moveTo(-260, y); k.lineTo(1340, y); } k.stroke();
          // sejadah rows on the carpet (pattern, arch, fringe), Yasin booklets, slippers by the wall, a songkok, a stacked rehal
          for (let r = 0; r < 2; r++) for (let i = 0; i < 4; i++) { const x0 = -200 + i * 360 + r * 120, y0 = 1250 + r * 330, w = 250 + r * 60, h = 230 + r * 60;
            sejadah(k, p, [[x0 + 20, y0], [x0 + w - 20, y0], [x0 + w + 20, y0 + h], [x0 - 20, y0 + h]], i + r * 4); }
          for (let i = 0; i < 5; i++) { k.save(); k.translate(120 + i * 210, 1215 + 20 * hash(i)); k.rotate((hash(i * 3) - 0.5) * 0.6); k.fillStyle = i % 2 ? pc(p, "#2f5a3e", "#0a1424") : pc(p, "#7a2a28", "#140c1c"); k.fillRect(-45, -16, 90, 32); k.strokeStyle = pc(p, "#c8a050", "#2a2a40"); k.lineWidth = 2; k.strokeRect(-38, -10, 76, 20); k.restore(); }
          for (let i = 0; i < 4; i++) { k.save(); k.translate(860 + i * 70, 1180 + 10 * hash(i)); k.rotate((hash(i * 7) - 0.5) * 0.5); k.fillStyle = cloth(p, i + 1); k.beginPath(); k.ellipse(-14, 0, 22, 9, 0, 0, TAU); k.ellipse(14, 3, 22, 9, 0.1, 0, TAU); k.fill(); k.strokeStyle = ink(p, 0.8); k.lineWidth = 1.5; k.stroke(); k.restore(); }
        });
        { const x = 560, y = 360; ceilFan(c, p, x, y, 300, t, 2.6, 200); }
        { const x = 90, y = 760; c.fillStyle = pc(p, "#c8a040", "#3a3a50"); c.fillRect(x - 20, y - 40, 40, 44); glowDot(c, x, y, 180, 0.5, "255,214,150"); moths(c, p, x, y - 20, 70, 3, t, 5, 3); }
        clock(c, p, 1000, 330, 44, t, 10.3);
        L(1);
        const G = [{ x: 650, y: 985, h: 640, s: 31 }, { x: 380, y: 1120, h: 860, s: 32 }, { x: 900, y: 1120, h: 860, s: 33 }];
        for (const g of G) { c.fillStyle = shade(p, 0.35); c.beginPath(); c.ellipse(g.x - 0.05 * g.h, g.y + 3, 0.26 * g.h, 0.022 * g.h, 0, 0, TAU); c.fill();
          smallRehal(c, p, g.x - 0.36 * g.h, g.y, 0.22 * g.h, -1);
          kakak(c, p, g.x, g.y, g.h, GIRL(p), readPose(g.x, g.y, g.h, -1, t, g.s), { t, act: "pray", seed: g.s });
          // the Yasin booklet under her hand, open on the rehal
          { const bx = g.x - 0.36 * g.h, by = g.y - 0.2 * g.h, w = 0.09 * g.h; c.fillStyle = pc(p, "#2f5a3e", "#0a1424"); c.beginPath(); c.moveTo(bx - w - 3, by + 3); c.lineTo(bx + w + 3, by - 6); c.lineTo(bx + w + 3, by + 0.05 * g.h); c.lineTo(bx - w - 3, by + 0.06 * g.h); c.closePath(); c.fill();
            c.fillStyle = PAPER(p); c.beginPath(); c.moveTo(bx - w, by + 2); c.lineTo(bx, by + 6); c.lineTo(bx + w, by - 5); c.lineTo(bx + w, by + 0.045 * g.h); c.lineTo(bx, by + 0.055 * g.h); c.lineTo(bx - w, by + 0.05 * g.h); c.closePath(); c.fill(); c.strokeStyle = ink(p, 0.7); c.lineWidth = 1.2; c.stroke();
            c.strokeStyle = ink(p, 0.4); c.lineWidth = 1; c.beginPath(); for (let q = 1; q < 5; q++) { c.moveTo(bx - w * 0.85, by + 4 + q * 0.009 * g.h); c.lineTo(bx - w * 0.1, by + 6 + q * 0.009 * g.h); c.moveTo(bx + w * 0.1, by + 4 + q * 0.009 * g.h); c.lineTo(bx + w * 0.85, by - 3 + q * 0.009 * g.h); } c.stroke(); } }
        tasbih(c, p, 610, 1250, 1.8, t);
        // the sheer divider in front (left half), breathing; fan wind ripples
        { const sway = 14 * Math.sin(t * 0.9); c.fillStyle = pc(p, "rgba(246,242,232,0.2)", "rgba(110,130,170,0.12)"); c.beginPath(); c.moveTo(-60, 300); c.lineTo(150, 300); c.quadraticCurveTo(160 + sway, 800, 140 + sway * 1.5, 1240); c.lineTo(-60, 1240); c.closePath(); c.fill();
          c.strokeStyle = pc(p, "rgba(140,130,110,0.45)", "rgba(110,130,170,0.25)"); c.lineWidth = 2; c.beginPath(); for (let i = 0; i < 6; i++) { const x = -40 + i * 32; c.moveTo(x, 306); c.quadraticCurveTo(x + sway * 0.5 * (i / 10), 800, x + sway * (i / 10), 1236); } c.stroke();
          c.strokeStyle = pc(p, "#8a8070", "#2a3048"); c.lineWidth = 6; c.beginPath(); c.moveTo(-60, 296); c.lineTo(180, 296); c.stroke(); c.lineWidth = 3; for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(-30 + i * 38, 302, 8, 0, TAU); c.stroke(); } }
        fogBand(c, p, 700, 90, lit(p) ? 0.08 : 0.12, t, 4);
        return;
      }
      // ---- CLOSE: a finger follows the line of Yasin (right to left), warm lamp light, the sleeve of a telekung, tasbih on the wrist
      L(0.6); FULLB(c, p, "h9_ys_cbg", 10, (k) => { k.fillStyle = pc(p, "#7e322c", "#100a18"); k.fillRect(-260, -260, 1600, 2440); k.fillStyle = WALL(p); k.fillRect(-260, -260, 1600, 820);
        for (let i = 0; i < 5; i++) { k.fillStyle = pc(p, "#b8ae96", "#161e34"); k.beginPath(); k.moveTo(-160 + i * 320, 760); k.quadraticCurveTo(-100 + i * 320, 300, -40 + i * 320, 760); k.fill(); } });
      for (let i = 0; i < 6; i++) glowDot(c, 120 + i * 170, 380 + 60 * hash(i), 60, 0.12 + 0.06 * Math.sin(t + i), "255,214,150");
      L(1); rehalBook(c, p, 520, 1420, 1.35, { t });
      { const q = sst(SY - 0.1, YB, t), ly = 1420 - 455 * 1.35 + 58 * 1.35 + (2.7 / 8) * (1420 - 205 * 1.35 - 14 * 1.35 - (1420 - 455 * 1.35 + 58 * 1.35)), fx = lerp(860, 600, q), fy = ly + 6 + 3 * Math.sin(t * 2);
        c.fillStyle = pc(p, "#d6ccb2", "#1a2238"); c.beginPath(); c.moveTo(fx + 250, fy + 120); c.quadraticCurveTo(fx + 420, fy + 140, fx + 700, fy + 260); c.lineTo(fx + 700, fy + 700); c.lineTo(fx + 330, fy + 700); c.quadraticCurveTo(fx + 280, fy + 400, fx + 250, fy + 190); c.closePath(); c.fill(); c.strokeStyle = ink(p, 0.7); c.lineWidth = 2; c.stroke(); // sleeve
        if (lit(p)) { c.strokeStyle = "rgba(60,50,30,0.35)"; c.beginPath(); for (let i = 0; i < 4; i++) { c.moveTo(fx + 290 + i * 50, fy + 170 + i * 30); c.quadraticCurveTo(fx + 340 + i * 60, fy + 400, fx + 360 + i * 70, fy + 690); } c.stroke(); }
        pointHand(c, p, fx, fy, 1);
        tasbih(c, p, fx + 330, fy + 170, 1.3, t); }
      fg(c, p, L, () => { c.beginPath(); c.ellipse(-40, 1700, 260, 200, 0, 0, TAU); c.fill(); }, 10);
    },
    lights: (u, t) => {
      const seg = ySeg(t);
      if (seg === 0) { const ls: Light[] = [{ k: "spot", x: 540, y: 820, r: 900, i: 0.5, col: SURAU }, { k: "spot", x: 200, y: 780, r: 420, i: 0.45, col: SURAU }, { k: "spot", x: 540, y: 1300, r: 700, i: 0.25, col: SURAU }];
        for (const z of [3, 6, 9]) { const [x, y] = PJ(JS, 0.6, 3.3, z); ls.push({ k: "spot", x, y: (y + PJ(JS, 0.6, 0, z)[1]) / 2, r: 1.7 * SC(JS, z), i: 0.35, col: FLUO }); } return ls; }
      if (seg === 1) return [{ k: "spot", x: 120, y: 760, r: 760, i: 0.55, col: SURAU }, { k: "spot", x: 600, y: 900, r: 800, i: 0.3, col: SURAU }, { k: "spot", x: 540, y: 1450, r: 700, i: 0.3, col: SURAU }, { k: "spot", x: 560, y: 600, r: 600, i: 0.25, col: FLUO }];
      return [{ k: "spot", x: 560, y: 900, r: 700, i: 0.8, col: SURAU }, { k: "spot", x: 540, y: 1000, r: 600, i: 0.5, col: SURAU }, { k: "spot", x: 540, y: 400, r: 600, i: 0.2, col: SURAU }];
    },
    amb: () => 0.14,
    cam: cuts([{ a: YA, z0: 1.04, z1: 1.09, cx0: 540, cy0: 900, cx1: 520, cy1: 910 }, { a: Y_CUT, z0: 1.05, z1: 1.09, cx0: 560, cy0: 900, cx1: 560, cy1: 880 }, { a: SY, z0: 1.08, z1: 1.14, cx0: 600, cy0: 960, cx1: 640, cy1: 960 }], YB),
  };
}

/** a reader's hand (skin tone, carved creases): index fingertip at (x,y) pointing left along the line, wrist to the lower right */
const SKIN = (p: Pal) => pc(p, "#b98c66", "#2a2c44");
function pointHand(c: C2, p: Pal, x: number, y: number, s: number) {
  c.save(); c.translate(x, y); c.rotate(-0.28); c.scale(s, s); c.fillStyle = SKIN(p); c.strokeStyle = ink(p, 0.85); c.lineWidth = 2.5; c.lineJoin = "round";
  c.beginPath(); c.moveTo(0, -12); c.quadraticCurveTo(-8, 0, 0, 12); c.lineTo(150, 22); c.quadraticCurveTo(210, 30, 260, 70); c.lineTo(330, 160); c.lineTo(400, 120); c.lineTo(330, 10); c.quadraticCurveTo(260, -30, 160, -16); c.closePath(); c.fill(); c.stroke(); // index + back of the hand
  for (let i = 0; i < 3; i++) { c.beginPath(); c.ellipse(175 + i * 8, 46 + i * 34, 42, 20, 0.15, 0, TAU); c.fill(); c.stroke(); } // curled fingers
  c.beginPath(); c.moveTo(210, -14); c.quadraticCurveTo(150, -50, 118, -40); c.quadraticCurveTo(106, -30, 120, -22); c.quadraticCurveTo(170, -22, 230, 10); c.fill(); c.stroke(); // thumb
  c.strokeStyle = ink(p, 0.45); c.lineWidth = 1.6; c.beginPath(); c.moveTo(60, -8); c.quadraticCurveTo(64, 0, 60, 8); c.moveTo(105, -12); c.quadraticCurveTo(110, 2, 105, 16); c.moveTo(250, 0); c.quadraticCurveTo(280, 40, 300, 100); c.stroke(); // knuckle creases
  c.fillStyle = pc(p, "rgba(255,240,220,0.7)", "rgba(120,140,180,0.4)"); c.beginPath(); c.ellipse(10, -2, 7, 5, 0, 0, TAU); c.fill(); // nail
  c.restore();
}
/** a forearm + hand silhouette tube with a sleeve cuff (phones close) */
function arm(c: C2, p: Pal, a: P2, b: P2, w0: number, w1: number, sleeve: string) {
  const v = [b[0] - a[0], b[1] - a[1]], L0 = Math.hypot(v[0], v[1]), n = [-v[1] / L0, v[0] / L0];
  c.fillStyle = SKIN(p); c.beginPath(); c.moveTo(a[0] + n[0] * w0, a[1] + n[1] * w0); c.lineTo(b[0] + n[0] * w1, b[1] + n[1] * w1); c.lineTo(b[0] - n[0] * w1, b[1] - n[1] * w1); c.lineTo(a[0] - n[0] * w0, a[1] - n[1] * w0); c.closePath(); c.fill(); c.strokeStyle = ink(p, 0.8); c.lineWidth = 2; c.stroke();
  const m = 0.45, cx = a[0] + v[0] * m, cy = a[1] + v[1] * m, wm = lerp(w0, w1, m) * 1.25;
  c.fillStyle = sleeve; c.beginPath(); c.moveTo(cx + n[0] * wm, cy + n[1] * wm); c.lineTo(b[0] + n[0] * w1 * 1.6 + v[0] * 0.4, b[1] + n[1] * w1 * 1.6 + v[1] * 0.4); c.lineTo(b[0] - n[0] * w1 * 1.6 + v[0] * 0.4, b[1] - n[1] * w1 * 1.6 + v[1] * 0.4); c.lineTo(cx - n[0] * wm, cy - n[1] * wm); c.closePath(); c.fill(); c.stroke();
  if (lit(p)) { c.strokeStyle = "rgba(30,20,12,0.35)"; c.lineWidth = 1.5; c.beginPath(); for (let i = 1; i < 4; i++) { const q = m + 0.12 * i; c.moveTo(a[0] + v[0] * q + n[0] * wm * 0.8, a[1] + v[1] * q + n[1] * wm * 0.8); c.lineTo(a[0] + v[0] * (q + 0.05) - n[0] * wm * 0.6, a[1] + v[1] * (q + 0.05) - n[1] * wm * 0.6); } c.stroke(); }
}

// ================================================================== 4 NOISE: early morning, the dorm corridor in blue dark; [bising] the tubes come on one by one
// down the corridor (4 switches), the far door opens on the lit corridor (a warden's silhouette), girls sit up in their bunks
const [NA, NB] = SHOT_RANGE("noise"), BISING = CUE("bising");
const SWITCH = [0, 1, 2, 3].map((k) => BISING - 0.6 + k * 0.45);
const tubeOn = (t: number, k: number) => { if (k > 3) return 0; const a = SWITCH[k]; if (t < a) return 0; const x = t - a; return clamp(x / 0.12) * (1 - 0.35 * Math.exp(-Math.pow((x - 0.16) / 0.05, 2))) * (0.96 + 0.04 * Math.sin(t * 4 + k)); };
const JN: Pj = { f: 820, hy: 720, hc: 1.45, cx: 540 };
type Sitter = { s: 1 | -1; i: number; X: number; Y: number; dz: number; k: number; seed: number };
const SITTERS: Sitter[] = [
  { s: 1, i: 2, X: 1.5, Y: 1.41, dz: 0.5, k: 2, seed: 41 }, { s: -1, i: 2, X: -1.45, Y: 0.47, dz: 0.5, k: 2, seed: 42 },
  { s: -1, i: 1, X: -1.4, Y: 1.41, dz: 0.5, k: 1, seed: 43 }, { s: 1, i: 1, X: 1.35, Y: 0.47, dz: 0.5, k: 1, seed: 44 },
  { s: -1, i: 0, X: -1.05, Y: 0.47, dz: 0.55, k: 0, seed: 45 },
];
const occNoise = (s: number, i: number): BunkO => { const lo = SITTERS.some((q) => q.s === s && q.i === i && q.Y < 1), hi = SITTERS.some((q) => q.s === s && q.i === i && q.Y > 1); const d = occDefault(s, i); return { ...d, lumpLo: lo ? false : d.lumpLo, lumpHi: hi ? false : d.lumpHi, netLo: lo ? false : true, netHi: hi ? false : d.netHi }; };
function noiseShot(): Shot {
  return {
    name: "noise", a: NA, b: NB, dust: 0.3,
    draw: (c, p, u, t, L) => {
      L(1); FULL(c, p, "h9_ns_far", (k) => { dormShell(k, p, JN); dormRows(k, p, JN, 3, DROWS, occNoise); });
      // the end door opens: the lit outside corridor, a warden's silhouette, light spilling in
      { const q = sst(BISING + 0.05, BISING + 0.7, t), a = q * 1.25;
        if (q > 0) { poly3(c, JN, [[-0.55, 0, DEND], [0.55, 0, DEND], [0.55, 2.15, DEND], [-0.55, 2.15, DEND]]); c.fillStyle = `rgba(214,228,250,${0.85 * q})`; c.fill();
          const [wx, wy] = PJ(JN, 0.1, 0, DEND + 0.6); orang(c, p, wx, wy, 1.65 * SC(JN, DEND + 0.6), p.fig, { dir: -1, idle: { t, seed: 5, amount: 0.5 } }, { t, seed: 5, role: "jiran" }); }
        const ex = 0.55 - Math.cos(a) * 1.1, ez = DEND - Math.sin(a) * 1.1; fill3(c, p, JN, [[0.55, 0, DEND], [ex, 0, ez], [ex, 2.15, ez], [0.55, 2.15, DEND]], pc(p, "#6a4a30", "#080c18"), 1.2); }
      const layer = (i: number) => FULL(c, p, "h9_ns_r" + i, (k) => dormRows(k, p, JN, i, i + 1, occNoise));
      // the tubes (live) + moths once lit; fans; cicak
      const tubesAndFans = () => { for (let k = 0; k < TUBES.length; k++) { const [x, y] = PJ(JN, 0, DCEIL - 0.03, TUBES[k]), b = tubeOn(t, k); tube(c, p, x, y, 1.2 * SC(JN, TUBES[k]), b); if (b > 0.5 && k < 3) moths(c, p, x, y + 8, 0.45 * SC(JN, TUBES[k]), 2, t, 0.035 * SC(JN, TUBES[k]), k); }
        for (const z of FANS) { const [x, y] = PJ(JN, 0, DCEIL - 0.4, z); ceilFan(c, p, x, y, 0.65 * SC(JN, z), t, 0.6 + 1.4 * sst(SWITCH[1], SWITCH[1] + 1.5, t), 0.35 * SC(JN, z)); } };
      tubesAndFans();
      { const [x, y] = PJ(JN, DXW - 0.01, 2.4, 8.2); cicak(c, p, x - 10 * sst(SWITCH[2], SWITCH[2] + 0.8, t), y, 0.16 * SC(JN, 8.2), -1.3, t); }
      for (let i = 2; i >= 0; i--) {
        layer(i);
        for (const S of SITTERS.filter((q) => q.i === i)) {
          const z = rowZ(i) + S.dz, [x, y] = PJ(JN, S.X, S.Y, z), h = LK_TEEN * SC(JN, z), dir = (S.s < 0 ? 1 : -1) as 1 | -1;
          const up = settle(t, SWITCH[S.k] + 0.15 + 0.1 * hash(S.seed), SWITCH[S.k] + 1.05, 0, 1, 0.04), turn = sst(SWITCH[S.k] + 0.6, SWITCH[S.k] + 1.2, t);
                    kakak(c, p, x, y, h, p.fig, { dir, posture: "cross", roll: -dir * 1.25 * (1 - up), head: 0.1 - 0.25 * turn, look: -0.1 * turn, reachF: [x + dir * 0.14 * h, y - 0.06 * h], gripF: "relaxed", reachB: [x - dir * 0.1 * h, y - 0.05 * h], gripB: "open", idle: { t, seed: S.seed, amount: 0.5 } }, { t, act: "stand", seed: S.seed });
          // the blanket pushed down over the legs
          { const sc = SC(JN, z), [bx, by] = PJ(JN, S.X - dir * 0.2, S.Y, z); c.fillStyle = cloth(p, S.seed); c.beginPath(); c.ellipse(bx + dir * 0.25 * sc, by - 0.05 * sc, 0.32 * sc, 0.08 * sc, 0, Math.PI, TAU); c.fill(); }
          bunkFront(c, p, JN, S.s, i);
        }
      }
      // slippers in the aisle, a dropped Yasin booklet near, the window glow of dawn is in the lights
      for (const [X, Z, r, ci] of [[-0.45, 1.25, 0.3, 1], [0.35, 1.5, -0.4, 3], [0.1, 2.6, 0.2, 5]] as [number, number, number, number][]) { const [x, y] = PJ(JN, X, 0, Z), sc = SC(JN, Z); c.save(); c.translate(x, y); c.rotate(r); c.fillStyle = cloth(p, ci); c.beginPath(); c.ellipse(-0.06 * sc, 0, 0.11 * sc, 0.04 * sc, 0, 0, TAU); c.ellipse(0.07 * sc, 0.01 * sc, 0.11 * sc, 0.04 * sc, 0.1, 0, TAU); c.fill(); c.strokeStyle = ink(p, 0.7); c.lineWidth = 1.5; c.stroke(); c.restore(); }
      { const [x, y] = PJ(JN, -0.2, 0, 1.9), sc = SC(JN, 1.9); c.save(); c.translate(x, y); c.rotate(0.25); c.fillStyle = pc(p, "#2f5a3e", "#0a1424"); c.fillRect(-0.1 * sc, -0.03 * sc, 0.2 * sc, 0.14 * sc); c.strokeStyle = pc(p, "#c8a050", "#2a2a40"); c.lineWidth = 1.5; c.strokeRect(-0.085 * sc, -0.015 * sc, 0.17 * sc, 0.11 * sc); c.restore(); }
      fogBand(c, p, 760, 100, lit(p) ? 0.1 : 0.16, t, 9);
      fg(c, p, L, () => { c.fillRect(1050, -100, 60, 2200); }, 8);
    },
    lights: (u, t) => {
      const ls: Light[] = [];
      for (let i = 0; i < DROWS - 1; i++) for (const s of [-1, 1]) { const z = rowZ(i) + BDEP + 0.45, [x, y] = PJ(JN, s * DXW, 2.4, z); ls.push({ k: "spot", x, y, r: 0.9 * SC(JN, z), i: 0.22, col: DAWN }); }
      for (let k = 0; k < TUBES.length; k++) { const b = tubeOn(t, k); if (b < 0.01) continue; const [x, y] = PJ(JN, 0, DCEIL, TUBES[k]), [, fy] = PJ(JN, 0, 0, TUBES[k] + 0.4); ls.push({ k: "spot", x, y: (y + fy) / 2, r: 1.8 * SC(JN, TUBES[k]), i: 0.7 * b, col: FLUO }); }
      const q = sst(BISING + 0.05, BISING + 0.7, t); if (q > 0) { const [dx, dy] = PJ(JN, 0, 1.0, DEND), [, fy] = PJ(JN, 0, 0, DEND - 3); ls.push({ k: "cone", ox: dx, oy: dy, tx: dx, ty: fy, w: 90, r: 200, i: 0.6 * q, col: CORRIDOR, beam: 0.4 }); }
      return ls;
    },
    amb: (u, t) => 0.07 + 0.05 * sst(SWITCH[0], SWITCH[3], t),
    cam: cuts([{ a: NA, z0: 1.04, z1: 1.1, cx0: 540, cy0: 880, cx1: 540, cy1: 860 }], NB),
  };
}

// ================================================================== 5 SCREAM: [menjerit] a curtain lit from behind: a girl's shadow thrashing, two friends' shadows
// holding her shoulders (no faces, ever); [meraung] cut: a fallen rehal, a tudung on the floor, the wall fan swinging; breathing
const [SA, SB] = SHOT_RANGE("scream"), MENJERIT = CUE("menjerit"), MERAUNG = CUE("meraung");
let SHC: HTMLCanvasElement | null = null;
function screamShot(): Shot {
  const CX0 = 90, CX1 = 990, CY0 = 330, CY1 = 1240;
  const fold = (x: number, t: number, push: number) => 10 * Math.sin(x * 0.045 + 0.4 * Math.sin(t * 0.7)) + push * Math.exp(-Math.pow((x - 560) / 160, 2));
  return {
    name: "scream", a: SA, b: SB, dust: 0.35,
    draw: (c, p, u, t, L) => {
      const br = breathPhase(t), bq = 0.5 + 0.5 * Math.sin(br);
      if (t < MERAUNG) {
        const amp = sst(MENJERIT - 0.15, MENJERIT + 0.5, t) * (1 - 0.3 * sst(MERAUNG - 0.6, MERAUNG, t)), push = 18 * amp * pos(Math.sin(t * 4.1));
        // the room in front of the curtain: wall, the bunk post at the edge, the floor with slippers, a pail, light leaking under the curtain
        L(0.9); FULL(c, p, "h9_sc_room", (k) => {
          k.fillStyle = WALL(p); k.fillRect(-260, -260, 1600, 2440); k.fillStyle = WALL2(p); k.fillRect(-260, 900, 1600, 400);
          k.fillStyle = FLOOR(p); k.fillRect(-260, 1240, 1600, 940); k.strokeStyle = lit(p) ? "rgba(40,30,20,0.22)" : "rgba(60,80,120,0.12)"; k.lineWidth = 1.2; k.beginPath(); for (let y = 1260; y < 2180; y += 60 + (y - 1240) * 0.08) { k.moveTo(-260, y); k.lineTo(1340, y); } for (let x = -1200; x < 2400; x += 140) { k.moveTo(540 + (x - 540) * 0.5, 1240); k.lineTo(x, 2180); } k.stroke();
          k.fillStyle = IRON(p); k.fillRect(1010, 200, 34, 1080); k.fillRect(30, 200, 34, 1080); k.fillRect(990, 860, 90, 16);
          for (let q = 0; q < 4; q++) { k.save(); k.translate(260 + q * 150, 1330 + 30 * hash(q)); k.rotate((hash(q * 3) - 0.5) * 0.8); k.fillStyle = cloth(p, q + 1); k.beginPath(); k.ellipse(-20, 0, 34, 13, 0, 0, TAU); k.ellipse(24, 4, 34, 13, 0.1, 0, TAU); k.fill(); k.strokeStyle = ink(p, 0.8); k.lineWidth = 1.5; k.stroke(); k.restore(); }
          box(k, p, 820, 1280, 130, 100, cloth(p, 4)); k.fillStyle = shade(p, 0.5); k.beginPath(); k.ellipse(885, 1282, 62, 12, 0, 0, TAU); k.fill();
        });
        // curtain cloth (lit from behind), shadows on it, the rail + rings
        c.fillStyle = pc(p, "#efe6d0", "#1a2440"); c.beginPath(); c.moveTo(CX0, CY0); c.lineTo(CX1, CY0); for (let x = CX1; x >= CX0; x -= 20) c.lineTo(x + 0.2 * fold(x, t, push), CY1 + 6 * Math.sin(x * 0.05 + t)); c.closePath(); c.fill();
        // shadows (rendered off-screen, blurred once, multiplied on the cloth)
        { if (!SHC) { SHC = document.createElement("canvas"); SHC.width = 540; SHC.height = 960; }
          const k = SHC.getContext("2d")!; k.setTransform(1, 0, 0, 1, 0, 0); k.clearRect(0, 0, 540, 960); k.setTransform(0.5, 0, 0, 0.5, 0, 0);
          const sh = "#000", gx = 560, gy = 1260, gh = 1150, w1 = t * 5.2, w2 = t * 3.7;
          const J = kakak(k, p, gx, gy, gh, sh, { dir: 1, posture: "kneel", lean: 0.1 + 0.28 * amp * Math.sin(w1), roll: 0.12 * amp * Math.sin(w2 + 1), head: 0.3 * amp * Math.sin(w1 + 0.8) - 0.1, armB: [1.2 + 0.5 * amp * Math.sin(w1 * 1.1), -0.9], armF: [1.4 + 0.45 * amp * Math.sin(w2 + 2), -0.8], gripF: "open", gripB: "open", breath: br * 2, idle: { t, seed: 50, amount: 0.3 } }, { t, act: "stand", seed: 50 });
          const sh1 = J.sh;
          kakak(k, p, gx - 330, gy, gh * 0.98, sh, { dir: 1, posture: "kneel", lean: 0.35, head: 0.2, reachB: [sh1[0] - 30, sh1[1] + 10], gripB: "open", reachF: [sh1[0] - 60, sh1[1] + 60], gripF: "open", idle: { t, seed: 51, amount: 0.4 } }, { t, act: "stand", seed: 51 });
          kakak(k, p, gx + 340, gy, gh * 0.96, sh, { dir: -1, posture: "kneel", lean: 0.3, head: 0.25, reachB: [sh1[0] + 70, sh1[1] + 70], gripB: "open", reachF: [sh1[0] + 110, sh1[1] + 140], gripF: "open", idle: { t, seed: 52, amount: 0.4 } }, { t, act: "stand", seed: 52 });
          c.save(); c.beginPath(); c.rect(CX0, CY0, CX1 - CX0, CY1 - CY0); c.clip(); c.globalAlpha = lit(p) ? 0.62 : 0.75; c.filter = "blur(9px)"; c.drawImage(SHC, -10, 120, 1080, 1920); c.filter = "none"; c.globalAlpha = 1; c.restore(); }
        // fold shading on the cloth + hem + rings
        if (true) { c.save(); c.beginPath(); c.rect(CX0, CY0, CX1 - CX0, CY1 - CY0 + 20); c.clip(); for (let x = CX0; x < CX1; x += 45) { const g = c.createLinearGradient(x, 0, x + 45, 0), d = 0.5 + 0.5 * Math.sin(x * 0.07 + 0.5 * Math.sin(t * 0.7)); g.addColorStop(0, shade(p, 0.18 * d)); g.addColorStop(0.5, shade(p, 0)); g.addColorStop(1, shade(p, 0.1 * d)); c.fillStyle = g; c.fillRect(x + 0.2 * fold(x, t, push), CY0, 45, CY1 - CY0 + 20); } c.restore(); }
        c.strokeStyle = ink(p, 0.7); c.lineWidth = 3; c.beginPath(); for (let x = CX1; x >= CX0; x -= 20) { const y = CY1 + 6 * Math.sin(x * 0.05 + t); if (x === CX1) c.moveTo(x, y); else c.lineTo(x + 0.2 * fold(x, t, push), y); } c.stroke();
        c.strokeStyle = pc(p, "#8a8070", "#121a2a"); c.lineWidth = 8; c.beginPath(); c.moveTo(CX0 - 60, CY0 - 8); c.lineTo(CX1 + 60, CY0 - 8); c.stroke(); for (let i = 0; i <= 18; i++) { c.beginPath(); c.arc(CX0 + i * 50, CY0 - 2, 9, 0, TAU); c.lineWidth = 3; c.stroke(); }
        // light leaking under the curtain onto the floor; a cicak frozen on the wall above
        glowDot(c, 540, 1262, 420, lit(p) ? 0.25 : 0.35, "255,226,180");
        cicak(c, p, 880, 260, 50, 0.2, t);
        fg(c, p, L, () => { c.fillRect(-60, -100, 90, 2200); }, 9);
        return;
      }
      // ---- [meraung]: the fallen rehal, the Yasin face down, a tudung on the floor, the wall fan swinging, a net breathing
      L(0.8); FULL(c, p, "h9_sc_floor", (k) => {
        k.fillStyle = WALL(p); k.fillRect(-260, -260, 1600, 1000); k.fillStyle = WALL2(p); k.fillRect(-260, 500, 1600, 240);
        k.fillStyle = FLOOR(p); k.fillRect(-260, 740, 1600, 1440); k.strokeStyle = lit(p) ? "rgba(40,30,20,0.25)" : "rgba(60,80,120,0.14)"; k.lineWidth = 1.4; k.beginPath(); for (let y = 760; y < 2180; y += 50 + (y - 740) * 0.12) { k.moveTo(-260, y); k.lineTo(1340, y); } for (let x = -2000; x < 3200; x += 160) { k.moveTo(540 + (x - 540) * 0.32, 740); k.lineTo(x, 2180); } k.stroke();
        if (lit(p)) { k.fillStyle = "rgba(60,40,24,0.12)"; for (let i = 0; i < 300; i++) { k.beginPath(); k.arc(-250 + hash(i * 3.7) * 1600, 760 + hash(i * 1.9) * 1400, 1 + 2 * hash(i), 0, TAU); k.fill(); } }
        k.fillStyle = IRON(p); k.fillRect(60, -260, 40, 1010); k.fillStyle = shade(p, 0.4); k.fillRect(-260, 735, 1600, 10);
      });
      // the wall fan (oscillating head), its swinging breeze lifting the tudung edge and the pages
      const yaw = Math.sin((t - MERAUNG) * 1.6 + 0.6), fx = 880, fy = 610;
      { c.strokeStyle = pc(p, "#5a5a52", "#0a0f1c"); c.lineWidth = 8; c.beginPath(); c.moveTo(fx + 60, fy - 40); c.lineTo(fx + 20, fy); c.stroke(); const wv = Math.abs(Math.cos(yaw * 0.7)) * 70 + 14;
        c.fillStyle = pc(p, "#d8d2c0", "#141c30"); c.beginPath(); c.ellipse(fx - yaw * 20, fy, wv, 74, 0, 0, TAU); c.fill(); c.strokeStyle = ink(p, 0.8); c.lineWidth = 2; c.stroke();
        c.strokeStyle = ink(p, 0.4); c.lineWidth = 1; c.beginPath(); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; c.moveTo(fx - yaw * 20, fy); c.lineTo(fx - yaw * 20 + Math.cos(a) * wv, fy + Math.sin(a) * 74); } c.stroke();
        c.fillStyle = shade(p, 0.25); c.beginPath(); c.ellipse(fx - yaw * 20, fy, wv * 0.85, 64, 0, 0, TAU); c.fill(); c.fillStyle = pc(p, "#8a8476", "#0a0f1c"); c.beginPath(); c.arc(fx - yaw * 20, fy, 14, 0, TAU); c.fill(); }
      const wind = 0.5 + 0.5 * Math.cos(yaw * 1.6 - 0.4);
      L(1);
      // the tudung crumpled on the floor (soft folds, brooch pin), edge lifting in the fan's breeze
      { const tx = 330, ty = 1040, lift = 10 * wind; c.fillStyle = pc(p, "#3a4a6a", "#0c1428"); c.beginPath(); c.moveTo(tx - 190, ty + 40); c.bezierCurveTo(tx - 160, ty - 40, tx - 60, ty - 70, tx + 20, ty - 40); c.bezierCurveTo(tx + 100, ty - 70 - lift, tx + 190, ty - 30 - lift, tx + 200, ty + 20 - lift * 0.5); c.bezierCurveTo(tx + 150, ty + 70, tx - 60, ty + 90, tx - 190, ty + 40); c.closePath(); c.fill(); c.strokeStyle = ink(p, 0.8); c.lineWidth = 2.5; c.stroke();
        if (lit(p)) { c.strokeStyle = "rgba(20,24,40,0.5)"; c.lineWidth = 2; c.beginPath(); for (let q = 0; q < 6; q++) { c.moveTo(tx - 150 + q * 50, ty + 40); c.quadraticCurveTo(tx - 130 + q * 55, ty - 10, tx - 100 + q * 58, ty - 40 - (q > 3 ? lift : 0)); } c.stroke(); }
        c.fillStyle = pc(p, "#d8c070", "#3a3a50"); c.beginPath(); c.arc(tx - 40, ty - 20, 7, 0, TAU); c.fill(); }
      // the fallen rehal on its side + the Yasin face down, pages fluttering
      { c.save(); c.translate(700, 1010); c.rotate(-1.35); rehalBook(c, p, 0, 0, 0.55, { t, draught: wind }); c.restore();
        const bx = 640, by = 1190; c.fillStyle = pc(p, "#2f5a3e", "#0a1424"); c.beginPath(); c.moveTo(bx - 120, by); c.lineTo(bx - 10, by - 40); c.lineTo(bx + 120, by - 6); c.lineTo(bx + 10, by + 34); c.closePath(); c.fill(); c.strokeStyle = ink(p); c.lineWidth = 2; c.stroke();
        for (let q = 0; q < 3; q++) { const f = 0.3 + 0.7 * pos(Math.sin(t * 6 + q * 1.3)) * wind; c.fillStyle = PAPER(p); c.beginPath(); c.moveTo(bx - 10, by - 38); c.quadraticCurveTo(bx + 30, by - 60 - 40 * f, bx + 90 - q * 10, by - 20 - 30 * f); c.lineTo(bx + 100, by - 8); c.closePath(); c.fill(); c.strokeStyle = ink(p, 0.6); c.lineWidth = 1; c.stroke(); } }
      // a slipper flipped over, the tasbih spilled, a cicak darting on the wall
      { c.save(); c.translate(180, 1380); c.rotate(0.6); c.fillStyle = cloth(p, 2); c.beginPath(); c.ellipse(0, 0, 60, 24, 0, 0, TAU); c.fill(); c.strokeStyle = ink(p); c.lineWidth = 2; c.stroke(); c.restore(); }
      tasbih(c, p, 900, 1300, 1.8, t);
      cicak(c, p, 400 - 30 * sst(MERAUNG, SB, t), 320, 44, 3.0, t);
      // the net edge breathing with the breath rhythm (top-left foreground)
      fg(c, p, L, () => { c.globalAlpha = 0.55; c.beginPath(); c.moveTo(-60, -60); c.lineTo(260 + 30 * bq, -60); c.quadraticCurveTo(200 + 50 * bq, 500, 120 + 40 * bq, 1100); c.lineTo(-60, 1100); c.closePath(); c.fill(); c.globalAlpha = 1; }, 10);
    },
    lights: (u, t) => {
      if (t < MERAUNG) return [{ k: "spot", x: 540, y: 800, r: 620, i: 0.9, col: WARM }, { k: "spot", x: 540, y: 1280, r: 520, i: 0.4, col: WARM }, { k: "spot", x: 540, y: 400, r: 500, i: 0.2, col: FLUO }];
      return [{ k: "spot", x: 520, y: 960, r: 620, i: 0.8, col: FLUO }, { k: "spot", x: 880, y: 610, r: 260, i: 0.35, col: FLUO }, { k: "spot", x: 520, y: 1500, r: 600, i: 0.2, col: FLUO }];
    },
    amb: () => 0.09,
    cam: cuts([{ a: SA, z0: 1.05, z1: 1.1, cx0: 540, cy0: 820, cx1: 540, cy1: 800 }, { a: MERAUNG, z0: 1.08, z1: 1.12, cx0: 540, cy0: 1000, cx1: 560, cy1: 1010 }], SB),
  };
}
/** plain rough box for screen-space props */
function box(k: C2, p: Pal, x: number, y: number, w: number, h: number, fill: string) { k.fillStyle = fill; k.beginPath(); k.roundRect(x, y, w, h, 8); k.fill(); k.strokeStyle = ink(p, 0.8); k.lineWidth = 2; k.stroke(); }

// ================================================================== 6 PHONES: the dark dorm, girls on their bunks calling home, phone glows on hands + tudungs;
// [telefon] close on hands dialling: contacts -> "MAK" -> "Memanggil..."
const [FA, FB] = SHOT_RANGE("phones"), TELEFON = CUE("telefon");
const PXM = 330, PFY = 1095; // px per metre, floor line of the frontal dorm
type Caller = { x: number; y: number; dir: 1 | -1; post: "cross" | "kneesUp" | "stand"; seed: number };
const CALLERS: Caller[] = [
  { x: 360, y: PFY - 1.41 * PXM, dir: 1, post: "cross", seed: 61 }, { x: 200, y: PFY - 0.47 * PXM, dir: 1, post: "cross", seed: 62 },
  { x: 480, y: PFY - 0.47 * PXM, dir: -1, post: "kneesUp", seed: 63 }, { x: 990, y: PFY - 0.47 * PXM, dir: -1, post: "cross", seed: 64 }, { x: 735, y: PFY, dir: 1, post: "stand", seed: 65 },
];
function frontBunk(k: C2, p: Pal, x0: number, x1: number, seed: number) {
  const y = (m: number) => PFY - m * PXM, iron = IRON(p);
  for (const yy of [0.47, 1.41]) { k.fillStyle = MATT(p); k.fillRect(x0, y(yy), x1 - x0, 0.14 * PXM); k.strokeStyle = ink(p, 0.8); k.lineWidth = 2; k.strokeRect(x0, y(yy), x1 - x0, 0.14 * PXM);
    if (lit(p)) { k.strokeStyle = "rgba(60,80,120,0.35)"; k.lineWidth = 3; k.beginPath(); for (let x = x0 + 12; x < x1; x += 24) { k.moveTo(x, y(yy) + 3); k.lineTo(x, y(yy) + 0.14 * PXM - 3); } k.stroke(); } // striped ticking
    k.fillStyle = iron; k.fillRect(x0 - 4, y(yy) + 0.14 * PXM, x1 - x0 + 8, 12); }
  for (const xx of [x0, x1]) { k.fillStyle = iron; k.fillRect(xx - 9, y(1.85), 18, 1.85 * PXM); if (lit(p)) { k.fillStyle = "rgba(230,236,230,0.3)"; k.fillRect(xx - 5, y(1.85), 3, 1.85 * PXM); } }
  k.strokeStyle = iron; k.lineWidth = 7; k.beginPath(); k.moveTo(x0, y(1.7)); k.lineTo(x1, y(1.7)); for (let q = 1; q < 6; q++) { k.moveTo(x0 + (x1 - x0) * q / 6, y(1.55)); k.lineTo(x0 + (x1 - x0) * q / 6, y(1.7)); } k.stroke();
  // pillows, folded blankets, a bolster, a net pushed aside (gathered at the corner), uniforms on hangers, pail under
  for (const yy of [0.61, 1.55]) { k.fillStyle = WHITE(p); k.beginPath(); k.ellipse(x1 - 70, y(yy) - 18, 60, 22, 0, 0, TAU); k.fill(); k.strokeStyle = ink(p, 0.6); k.lineWidth = 1.5; k.stroke(); }
  k.fillStyle = cloth(p, seed); k.beginPath(); k.roundRect(x0 + 30, y(0.61) - 26, 120, 28, 6); k.fill();
  for (const yy of [0.47, 1.41]) { k.fillStyle = pc(p, "rgba(244,240,228,0.38)", "rgba(100,120,160,0.2)"); k.beginPath(); k.moveTo(x0 + 6, y(yy + 0.85)); k.quadraticCurveTo(x0 + 50, y(yy + 0.4), x0 + 20, y(yy + 0.02)); k.lineTo(x0 + 6, y(yy + 0.02)); k.closePath(); k.fill(); k.strokeStyle = pc(p, "rgba(120,110,90,0.4)", "rgba(110,130,170,0.25)"); k.lineWidth = 1; k.beginPath(); for (let q = 0; q < 5; q++) { k.moveTo(x0 + 8 + q * 6, y(yy + 0.85)); k.quadraticCurveTo(x0 + 30 + q * 6, y(yy + 0.4), x0 + 10 + q * 3, y(yy + 0.02)); } k.stroke(); }
  box(k, p, x0 + 90, y(0.3), 110, 0.3 * PXM, cloth(p, seed + 2)); k.fillStyle = pc(p, "#e8e0c8", "#1a2236"); k.fillRect(x0 + 110, y(0.38), 16, 30); k.fillStyle = pc(p, "#c85a4a", "#24142a"); k.fillRect(x0 + 134, y(0.36), 12, 24);
  for (let q = 0; q < 2; q++) { const hx = x0 + 300 + q * 90; k.strokeStyle = ink(p); k.lineWidth = 2; k.beginPath(); k.moveTo(hx, y(1.7)); k.lineTo(hx, y(1.66)); k.moveTo(hx - 34, y(1.62)); k.lineTo(hx, y(1.66)); k.lineTo(hx + 34, y(1.62)); k.stroke(); k.fillStyle = q ? WHITE(p) : pc(p, "#5a7aa0", "#101a30"); k.beginPath(); k.moveTo(hx - 34, y(1.62)); k.lineTo(hx + 34, y(1.62)); k.lineTo(hx + 30, y(1.62) + 140); k.lineTo(hx - 30, y(1.62) + 140); k.closePath(); k.fill(); k.strokeStyle = ink(p, 0.5); k.stroke(); }
}
function phonesRoom(k: C2, p: Pal) {
  k.fillStyle = WALL(p); k.fillRect(-260, -260, 1600, 2440); k.fillStyle = WALL2(p); k.fillRect(-260, PFY - 1.05 * PXM, 1600, 1.05 * PXM);
  k.strokeStyle = ink(p, 0.6); k.lineWidth = 2; k.beginPath(); k.moveTo(-260, PFY - 1.05 * PXM); k.lineTo(1340, PFY - 1.05 * PXM); k.stroke();
  k.fillStyle = CEIL(p); k.fillRect(-260, -260, 1600, 340); k.strokeStyle = ink(p, 0.5); k.beginPath(); k.moveTo(-260, 80); k.lineTo(1340, 80); k.stroke();
  // louvre windows (blue dawn), curtains, notice board, wall clock, switch
  for (const wx of [160, 700]) { k.fillStyle = pc(p, "#b9c3c4", "#16233e"); k.fillRect(wx, 170, 300, 230); k.strokeStyle = ink(p); k.lineWidth = 3; k.strokeRect(wx, 170, 300, 230); k.lineWidth = 2; k.beginPath(); for (let q = 1; q < 9; q++) { k.moveTo(wx, 170 + q * 25.5); k.lineTo(wx + 300, 166 + q * 25.5); } k.moveTo(wx + 150, 170); k.lineTo(wx + 150, 400); k.stroke();
    for (const cxx of [wx - 40, wx + 300]) { k.fillStyle = cloth(p, wx / 100); k.fillRect(cxx, 150, 40, 290); if (lit(p)) { k.strokeStyle = "rgba(30,20,12,0.4)"; k.beginPath(); for (let q = 1; q < 4; q++) { k.moveTo(cxx + q * 10, 152); k.lineTo(cxx + q * 10, 438); } k.stroke(); } } }
  k.fillStyle = pc(p, "#8a8070", "#121a2a"); k.fillRect(100, 146, 900, 6);
  k.fillStyle = PFY > 0 ? FLOOR(p) : FLOOR(p); k.fillRect(-260, PFY, 1600, 1100);
  k.strokeStyle = lit(p) ? "rgba(40,30,20,0.22)" : "rgba(60,80,120,0.12)"; k.lineWidth = 1.2; k.beginPath(); for (let y = PFY + 20; y < 2180; y += 40 + (y - PFY) * 0.1) { k.moveTo(-260, y); k.lineTo(1340, y); } for (let x = -1500; x < 2600; x += 120) { k.moveTo(540 + (x - 540) * 0.6, PFY); k.lineTo(x, 2180); } k.stroke();
  // locker between the bunks: padlock, blank name card, a towel on the door, shoes in front
  box(k, p, 655, PFY - 1.85 * PXM, 160, 1.85 * PXM, LOCK(p)); k.strokeStyle = ink(p, 0.6); k.lineWidth = 1.5; k.beginPath(); k.moveTo(735, PFY - 1.8 * PXM); k.lineTo(735, PFY - 6); for (let q = 0; q < 4; q++) { k.moveTo(670, PFY - 1.65 * PXM + q * 10); k.lineTo(725, PFY - 1.65 * PXM + q * 10); k.moveTo(745, PFY - 1.65 * PXM + q * 10); k.lineTo(800, PFY - 1.65 * PXM + q * 10); } k.stroke();
  k.fillStyle = PAPER(p); k.fillRect(680, PFY - 1.35 * PXM, 40, 22); k.fillRect(750, PFY - 1.35 * PXM, 40, 22); k.fillStyle = pc(p, "#c8a040", "#1a1a2a"); k.fillRect(722, PFY - 1.05 * PXM, 9, 13); k.fillRect(739, PFY - 1.05 * PXM, 9, 13);
  frontBunk(k, p, 30, 640, 3); frontBunk(k, p, 840, 1460, 7);
  // near floor: a school bag, a closed Yasin on its rehal, a pail with a toothbrush cup, slippers, a dropped tudung pin, a plastic mat edge
  k.fillStyle = pc(p, "#9a8a6a", "#0c1222"); k.fillRect(-260, PFY + 360, 1600, 26); k.strokeStyle = ink(p, 0.5); k.beginPath(); k.moveTo(-260, PFY + 360); k.lineTo(1340, PFY + 360); k.stroke();
  box(k, p, 120, PFY + 200, 170, 150, pc(p, "#3a5a8a", "#0c1428")); k.strokeStyle = ink(p, 0.7); k.lineWidth = 3; k.beginPath(); k.moveTo(150, PFY + 200); k.quadraticCurveTo(205, PFY + 140, 260, PFY + 200); k.moveTo(130, PFY + 260); k.lineTo(280, PFY + 260); k.stroke();
  smallRehal(k, p, 520, PFY + 330, 150, 1);
  box(k, p, 860, PFY + 220, 120, 120, cloth(p, 5)); k.fillStyle = pc(p, "#e8e0c8", "#1a2236"); k.fillRect(880, PFY + 196, 22, 36); k.fillStyle = pc(p, "#c85a4a", "#24142a"); k.fillRect(912, PFY + 204, 16, 28);
  for (let q = 0; q < 3; q++) { k.save(); k.translate(560 + q * 110, PFY + 50 + 20 * hash(q)); k.rotate((hash(q * 5) - 0.5) * 0.5); k.fillStyle = cloth(p, q + 2); k.beginPath(); k.ellipse(-18, 0, 30, 11, 0, 0, TAU); k.ellipse(20, 3, 30, 11, 0.1, 0, TAU); k.fill(); k.strokeStyle = ink(p, 0.8); k.lineWidth = 1.5; k.stroke(); k.restore(); }
}
/** the dial / calling screen (crisp Malay UI): phase 0 contacts list, 1 calling MAK */
function callScreen(c: C2, x0: number, y0: number, w: number, h: number, t: number, calling: number, sel: number) {
  const txt = (s: string, x: number, y: number, px: number, col: string, wt = 500, al: CanvasTextAlign = "left") => { c.font = `${wt} ${Math.max(4, Math.round(px))}px "Helvetica Neue", Arial, sans-serif`; c.textAlign = al; c.textBaseline = "middle"; c.fillStyle = col; c.fillText(s, x, y); };
  const bg = c.createLinearGradient(0, y0, 0, y0 + h); bg.addColorStop(0, "#1a2232"); bg.addColorStop(1, "#0a0e16"); c.fillStyle = bg; c.fillRect(x0, y0, w, h);
  txt("05:12", x0 + w * 0.07, y0 + h * 0.03, h * 0.022, "#f2f4f8", 600); for (let i = 0; i < 4; i++) { c.fillStyle = i < 3 ? "#f2f4f8" : "rgba(242,244,248,0.3)"; c.fillRect(x0 + w * 0.72 + i * w * 0.028, y0 + h * 0.038 - h * (0.008 + i * 0.004), w * 0.018, h * (0.008 + i * 0.004)); }
  c.strokeStyle = "#f2f4f8"; c.lineWidth = 1.2; c.strokeRect(x0 + w * 0.85, y0 + h * 0.022, w * 0.08, h * 0.016); c.fillStyle = "#f2f4f8"; c.fillRect(x0 + w * 0.855, y0 + h * 0.025, w * 0.03, h * 0.01); // battery low
  if (calling < 0.5) {
    txt("Kegemaran", x0 + w * 0.07, y0 + h * 0.1, h * 0.036, "#ffffff", 700);
    const names = ["Abah", "MAK", "Kak Long", "Adik", "Cikgu Warden"];
    names.forEach((nm, i) => { const ry = y0 + h * (0.19 + i * 0.085), hl = i === 1 ? sel : 0;
      if (hl > 0) { c.fillStyle = `rgba(80,160,120,${0.35 * hl})`; c.fillRect(x0, ry - h * 0.04, w, h * 0.08); }
      c.fillStyle = ["#7a90b0", "#c07a8a", "#8aa070", "#b09060", "#7a7a9a"][i]; c.beginPath(); c.arc(x0 + w * 0.15, ry, h * 0.03, 0, TAU); c.fill(); txt(nm[0], x0 + w * 0.15, ry + 1, h * 0.03, "#ffffff", 700, "center");
      txt(nm, x0 + w * 0.28, ry - h * 0.008, h * 0.03, "#ffffff", i === 1 ? 700 : 500); txt("Telefon bimbit", x0 + w * 0.28, ry + h * 0.022, h * 0.018, "rgba(220,226,236,0.7)", 400);
      c.fillStyle = "#3ac070"; c.beginPath(); c.arc(x0 + w * 0.86, ry, h * 0.022, 0, TAU); c.fill(); });
    c.fillStyle = "rgba(255,255,255,0.12)"; c.fillRect(x0 + w * 0.05, y0 + h * 0.66, w * 0.9, 1);
    txt("Baru-baru ini", x0 + w * 0.07, y0 + h * 0.7, h * 0.022, "rgba(220,226,236,0.7)", 600);
    for (let i = 0; i < 3; i++) { c.fillStyle = "rgba(255,255,255,0.08)"; c.fillRect(x0 + w * 0.07, y0 + h * (0.74 + i * 0.05), w * 0.6, h * 0.02); }
  } else {
    const pulse = 0.5 + 0.5 * Math.sin(t * 4.2), cx = x0 + w / 2, cy = y0 + h * 0.3;
    for (let r = 0; r < 3; r++) { const q = ((t * 0.9 + r / 3) % 1); c.strokeStyle = `rgba(120,200,150,${0.5 * (1 - q)})`; c.lineWidth = 2; c.beginPath(); c.arc(cx, cy, h * (0.08 + 0.1 * q), 0, TAU); c.stroke(); }
    c.fillStyle = "#c07a8a"; c.beginPath(); c.arc(cx, cy, h * 0.08, 0, TAU); c.fill(); txt("M", cx, cy + 2, h * 0.07, "#ffffff", 700, "center");
    txt("MAK", cx, y0 + h * 0.46, h * 0.07, "#ffffff", 700, "center");
    txt("Memanggil" + ".".repeat(1 + (Math.floor(t * 2.5) % 3)), cx, y0 + h * 0.52, h * 0.03, `rgba(210,230,220,${0.7 + 0.3 * pulse})`, 500, "center");
    const ic = ["Bisu", "Papan kekunci", "Pembesar suara"]; ic.forEach((s, i) => { const ix = x0 + w * (0.2 + i * 0.3), iy = y0 + h * 0.68; c.fillStyle = "rgba(255,255,255,0.14)"; c.beginPath(); c.arc(ix, iy, h * 0.04, 0, TAU); c.fill(); txt(s, ix, iy + h * 0.065, h * 0.017, "rgba(230,234,240,0.8)", 400, "center"); });
    c.fillStyle = "#e0453a"; c.beginPath(); c.arc(cx, y0 + h * 0.87, h * 0.05, 0, TAU); c.fill(); c.strokeStyle = "#fff"; c.lineWidth = h * 0.008; c.beginPath(); c.arc(cx, y0 + h * 0.875, h * 0.022, Math.PI * 1.15, Math.PI * 1.85); c.stroke();
  }
}
function phonesShot(): Shot {
  const TAP1 = TELEFON + 0.3, TAP2 = TELEFON + 0.75;
  return {
    name: "phones", a: FA, b: FB, dust: 0.25,
    draw: (c, p, u, t, L) => {
      const br = breathPhase(t);
      if (t < TELEFON) {
        L(1); FULL(c, p, "h9_ph_room", (k) => phonesRoom(k, p));
        ceilFan(c, p, 540, 60, 230, t, 2.2, 60);
        clock(c, p, 560, 520, 30, t, 5.2);
        cicak(c, p, 980, 480 - 6 * Math.sin(t * 0.3), 46, -1.2, t);
        // curtains breathing in the dawn air
        for (const [i, cx] of [[0, 120], [1, 460], [2, 660], [3, 1000]] as P2[]) { const sw = 6 * Math.sin(t * 0.7 + i); c.fillStyle = shade(p, 0.12); c.fillRect(cx + sw, 150, 40, 290); }
        // the callers: each phone glows on the hand, the tudung and the face side; breathing fast
        CALLERS.forEach((C, i) => { const h = LK_TEEN * PXM, ps: SidePose = C.post === "stand" ? { dir: C.dir, breath: br * 1.3 + i, idle: { t, seed: C.seed, amount: 0.6 } } :
            { dir: C.dir, posture: C.post, breath: br * 1.3 + i, head: 0.12, reachF: [C.x + C.dir * 0.14 * h, C.y - 0.07 * h], gripF: "relaxed", curlF: 0.5, idle: { t, seed: C.seed, amount: 0.6 } };
          c.fillStyle = shade(p, 0.3); c.beginPath(); c.ellipse(C.x, C.y + 2, 0.2 * h, 0.02 * h, 0, 0, TAU); c.fill();
          const J = kakak(c, p, C.x, C.y, h, p.fig, ps, { t, act: "phone", seed: C.seed });
          const a = J.anchB.c; glowDot(c, a[0], a[1], 0.22 * h, 0.55 + 0.1 * Math.sin(t * 2.3 + i), "170,205,255"); });
        // the upper bunk occupant's blanket edge swaying over the rail, slippers, a bolster
        fogBand(c, p, 700, 90, lit(p) ? 0.08 : 0.12, t, 5);
        fg(c, p, L, () => { c.fillRect(-60, -100, 70, 2200); }, 8);
        return;
      }
      // ---- CLOSE: hands dialling MAK
      L(0.6); FULLB(c, p, "h9_ph_cbg", 14, (k) => { phonesRoom(k, p); });
      for (let i = 0; i < 5; i++) glowDot(c, 120 + i * 210 + 30 * Math.sin(t * 0.3 + i), 420 + 380 * hash(i * 3), 70, 0.35 + 0.1 * Math.sin(t * 1.7 + i), "170,205,255"); // other phones as bokeh
      L(1);
      const sel = sst(TAP1 - 0.1, TAP1 + 0.1, t), calling = t > TAP2 ? 1 : 0, cx = 540, cy = 830 + 6 * Math.sin(br) , ph = 640, pw = 0.47 * ph, tilt = -0.06;
      c.save(); c.translate(cx, cy); c.rotate(tilt);
      // left hand behind the phone (forearm + sleeve of the baju kurung from the lower left, fingers wrapping the right edge)
      arm(c, p, [-pw * 0.2, ph * 0.38], [-pw * 1.3, ph * 1.5], pw * 0.2, pw * 0.26, pc(p, "#8a9ab8", "#1a2440"));
      c.fillStyle = SKIN(p); c.strokeStyle = ink(p, 0.8); c.lineWidth = 2; c.beginPath(); c.ellipse(-pw * 0.2, ph * 0.32, pw * 0.36, ph * 0.13, -0.5, 0, TAU); c.fill(); c.stroke();
      for (let q = 0; q < 3; q++) { c.beginPath(); c.roundRect(pw * 0.34, -ph * 0.08 + q * ph * 0.1, pw * 0.24, ph * 0.075, ph * 0.035); c.fill(); c.stroke(); }
      // phone body + screen
      c.fillStyle = "#07080b"; c.beginPath(); c.roundRect(-pw / 2, -ph / 2, pw, ph, ph * 0.07); c.fill(); c.strokeStyle = pc(p, "rgba(228,212,178,0.5)", "rgba(84,104,142,0.3)"); c.lineWidth = 2; c.stroke();
      const sx0 = -pw / 2 + ph * 0.018, sy0 = -ph / 2 + ph * 0.018, sw = pw - ph * 0.036, sh = ph - ph * 0.036;
      c.save(); c.beginPath(); c.roundRect(sx0, sy0, sw, sh, ph * 0.05); c.clip(); callScreen(c, sx0, sy0, sw, sh, t, calling, sel);
      c.fillStyle = "rgba(255,255,255,0.05)"; c.beginPath(); c.moveTo(-pw, -ph * 0.6); c.lineTo(-pw * 0.1, -ph * 0.6); c.lineTo(-pw * 0.6, ph * 0.6); c.lineTo(-pw * 1.4, ph * 0.6); c.fill(); c.restore();
      c.fillStyle = "#000"; c.beginPath(); c.arc(0, sy0 + sh * 0.025, ph * 0.009, 0, TAU); c.fill();
      // right thumb: taps "MAK" then the call icon (eased presses), screen glow on the thumb
      { const tgt1: P2 = [sx0 + sw * 0.4, sy0 + sh * 0.275], tgt2: P2 = [sx0 + sw * 0.86, sy0 + sh * 0.275], hov: P2 = [pw * 0.55, ph * 0.35];
        const k1 = Math.exp(-Math.pow((t - TAP1) / 0.1, 2)), k2 = Math.exp(-Math.pow((t - TAP2) / 0.1, 2)), m1 = sst(TELEFON, TAP1 - 0.08, t), m2 = sst(TAP1 + 0.1, TAP2 - 0.08, t), m3 = sst(TAP2 + 0.15, TAP2 + 0.6, t);
        let tip: P2 = [lerp(hov[0], tgt1[0] + 20, m1), lerp(hov[1], tgt1[1] + 26, m1)]; tip = [lerp(tip[0], tgt2[0] + 14, m2), lerp(tip[1], tgt2[1] + 26, m2)]; tip = [lerp(tip[0], hov[0] + 30, m3), lerp(tip[1], hov[1] + 40, m3)];
        tip = [tip[0] - 6 * (k1 + k2), tip[1] - 18 * (k1 + k2)];
        arm(c, p, [pw * 0.9, ph * 0.62], [pw * 1.7, ph * 1.6], pw * 0.24, pw * 0.3, pc(p, "#8a9ab8", "#1a2440"));
        const base: P2 = [pw * 0.72, ph * 0.56], kn: P2 = [lerp(base[0], tip[0], 0.55) + 24, lerp(base[1], tip[1], 0.55) + 12];
        c.lineCap = "round"; c.strokeStyle = ink(p, 0.85); c.lineWidth = ph * 0.085; c.beginPath(); c.moveTo(base[0], base[1]); c.lineTo(kn[0], kn[1]); c.lineTo(tip[0], tip[1]); c.stroke();
        c.strokeStyle = SKIN(p); c.lineWidth = ph * 0.075; c.beginPath(); c.moveTo(base[0], base[1]); c.lineTo(kn[0], kn[1]); c.stroke(); c.lineWidth = ph * 0.06; c.beginPath(); c.moveTo(kn[0], kn[1]); c.lineTo(tip[0], tip[1]); c.stroke();
        c.fillStyle = pc(p, "rgba(255,240,220,0.7)", "rgba(120,140,180,0.4)"); c.beginPath(); c.ellipse(tip[0] + 4, tip[1] + 2, ph * 0.016, ph * 0.012, -0.6, 0, TAU); c.fill();
        glowDot(c, tip[0], tip[1], ph * 0.12, 0.35, "170,205,255");
        if (t > TAP1 && t < TAP1 + 0.5) { const r = (t - TAP1) / 0.5; c.strokeStyle = `rgba(255,255,255,${0.6 * (1 - r)})`; c.lineWidth = 2; c.beginPath(); c.arc(tgt1[0], tgt1[1], 10 + 40 * r, 0, TAU); c.stroke(); }
        if (t > TAP2 && t < TAP2 + 0.5) { const r = (t - TAP2) / 0.5; c.strokeStyle = `rgba(255,255,255,${0.6 * (1 - r)})`; c.lineWidth = 2; c.beginPath(); c.arc(tgt2[0], tgt2[1], 10 + 40 * r, 0, TAU); c.stroke(); } }
      c.restore();
      fg(c, p, L, () => { c.beginPath(); c.ellipse(1060, 300, 120, 500, 0.2, 0, TAU); c.fill(); }, 12);
    },
    lights: (u, t) => {
      if (t < TELEFON) { const ls: Light[] = [{ k: "spot", x: 310, y: 280, r: 260, i: 0.2, col: DAWN }, { k: "spot", x: 850, y: 280, r: 260, i: 0.2, col: DAWN }];
        for (const C of CALLERS) ls.push({ k: "spot", x: C.x + C.dir * 0.12 * LK_TEEN * PXM, y: C.y - (C.post === "stand" ? 0.85 : 0.5) * LK_TEEN * PXM, r: 220, i: 0.75, col: PHONE }); return ls; }
      return [{ k: "spot", x: 540, y: 830, r: 520, i: 0.95, col: PHONE }, { k: "spot", x: 700, y: 1150, r: 420, i: 0.45, col: PHONE }, { k: "spot", x: 540, y: 300, r: 500, i: 0.15, col: DAWN }];
    },
    amb: (u, t) => (t < TELEFON ? 0.08 : 0.07),
    cam: cuts([{ a: FA, z0: 1.04, z1: 1.09, cx0: 540, cy0: 820, cx1: 560, cy1: 830 }, { a: TELEFON, z0: 1.06, z1: 1.12, cx0: 540, cy0: 860, cx1: 540, cy1: 840 }], FB),
  };
}

export type _J = Joints;
export const SHOTS_A: Shot[] = [hookShot(), placeShot(), yasinShot(), noiseShot(), screamShot(), phonesShot()];
