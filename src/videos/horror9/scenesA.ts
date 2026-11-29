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
    { const blow = seg2 ? dr : 0.05 + 0.04 * Math.sin(t * 0.6); curtainCloth(c, p, -60, 250, 250, 560, t, blow, 2, cloth(p, 1)); }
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
        const ls: Light[] = [{ k: "cone", ox: 560, oy: -200, tx: 540, ty: 900, w: 330, r: 520, i: 0.85, col: FLUO, beam: 0.35 }, { k: "spot", x: 540, y: 860, r: 520, i: 0.45, col: FLUO }, { k: "spot", x: 540, y: 1400, r: 760, i: 0.22, col: FLUO }, { k: "spot", x: 100, y: 520, r: 360, i: 0.22, col: MOON }];
        for (let i = 1; i < TUBES.length; i++) { const [x, y] = PJ(JL, 0, DCEIL - 0.05, TUBES[i]); ls.push({ k: "spot", x, y: y + 100, r: 900 / TUBES[i] + 60, i: 0.3 * (i === TUBES.length - 1 ? farTube(t) : 1), col: FLUO }); }
        return ls;
      }
      const ls: Light[] = [];
      for (let i = 0; i < TUBES.length; i++) { const [x, y] = PJ(JW, 0, DCEIL, TUBES[i]), [, fy] = PJ(JW, 0, 0, TUBES[i] + 0.5), b = i === TUBES.length - 1 ? farTube(t) : 1; ls.push({ k: "cone", ox: x, oy: y, tx: x, ty: fy, w: 1.4 * SC(JW, TUBES[i]), r: 1.6 * SC(JW, TUBES[i]), i: 0.6 * b, col: FLUO, beam: 0.25 }); }
      ls.push({ k: "spot", x: 540, y: 1500, r: 700, i: 0.25, col: FLUO }, { k: "spot", x: 120, y: 700, r: 300, i: 0.15, col: MOON }, { k: "spot", x: 960, y: 700, r: 300, i: 0.15, col: MOON });
      return ls;
    },
    amb: (u, t) => (hSeg(t) === 1 ? 0.1 : 0.08),
    cam: cuts([{ a: HA, z0: 1.05, z1: 1.12, cx0: 540, cy0: 930, cx1: 540, cy1: 920 }, { a: ASRAMA, z0: 1.04, z1: 1.1, cx0: 540, cy0: 900, cx1: 540, cy1: 880 }, { a: YH, z0: 1.1, z1: 1.15, cx0: 540, cy0: 900, cx1: 530, cy1: 900 }], HB),
  };
}
