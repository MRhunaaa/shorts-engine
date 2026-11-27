// Horror8 "Puteri Gunung Singai" (Tinta Suluh 05), shots A: hook, bau, climb, phone, car. QUALITY v2 + analytics rules.
// Every time comes from timeline.json via types.ts (CUE / SHOT_RANGE / walkPhase / cricketsOn / mist). Two passes (dark navy / lit woodcut
// paper) multiplied by the light map; parallax L(depth); static detail cached ONCE per pass (p.mode) in offscreen canvases, only living
// details drawn per frame. People/props come from ./cast (rig v4) sized with sizeFor; scenery = Borneo rainforest on Gunung Singai (Bau).
import { C2, Pal } from "../horror1/paint";
import { Shot, Light, RGB, SHOT_RANGE, CUE, W, H, MOON, TORCH, DAWN, BEACON, HEADLAMP, PHONE, JUNGLE, CARLIGHT, WARM, move, settle, walkPhase, breeze, cricketsOn, mist, flick, win } from "./types";
import { lit, fg, fogBand, hash, clamp, lerp, cuts } from "./kit";
import { stanley, kawan, penyelamat, penduduk, kereta, bunga, phoneHands, sizeFor, walkDistance, footPlant, drawHead, torchConeOf, SidePose, Joints } from "./cast";

const TAU = Math.PI * 2;
type P2 = [number, number];
const pc = (p: Pal, l: string, d: string) => (lit(p) ? l : d);
const shade = (p: Pal, a = 0.42) => (lit(p) ? `rgba(26,16,10,${a})` : `rgba(0,0,0,${a * 0.9})`);
const carve = (p: Pal, a = 1) => (lit(p) ? `rgba(236,222,190,${0.6 * a})` : `rgba(84,104,142,${0.3 * a})`);
const sst = (a: number, b: number, x: number) => { const q = clamp((x - a) / (b - a)); return q * q * (3 - 2 * q); };
const sw = (t: number, s: number) => 0.6 * Math.sin(t * 0.83 + s * 1.7) + 0.4 * Math.sin(t * 1.37 + s * 4.1);
const pos = (x: number) => Math.max(0, x);

// palette (lit paper woodcut / dark moonlit navy)
const LEAF = (p: Pal) => pc(p, "#6f7a4c", "#0a1424"), LEAF2 = (p: Pal) => pc(p, "#59643c", "#08111f"), LEAF3 = (p: Pal) => pc(p, "#8e9a64", "#0e1a2c");
const BARK = (p: Pal) => pc(p, "#8c7a5e", "#0b1222"), BARK2 = (p: Pal) => pc(p, "#6e5c44", "#080e1a"), MOSS = (p: Pal) => pc(p, "#87994e", "#0c1828");
const ROCK = (p: Pal) => pc(p, "#cfc4a8", "#16203a"), ROCK2 = (p: Pal) => pc(p, "#a99d82", "#101a30"), SOIL = (p: Pal) => pc(p, "#5a4630", "#070c18"), MUD = (p: Pal) => pc(p, "#6e5236", "#0a0f1c");
const PINK = (p: Pal) => pc(p, "#e2708a", "#3a2236"), ORANGE = (p: Pal) => pc(p, "#e48a4a", "#33222a");

// ------------------------------------------------------------------ pinhole projection (metres -> px): X right, Y up, Z depth
type Pj = { f: number; hy: number; hc: number; cx: number };
const PJ = (j: Pj, X: number, Y: number, Z: number): P2 => [j.cx + (j.f * X) / Z, j.hy - (j.f * (Y - j.hc)) / Z];
const SC = (j: Pj, Z: number) => j.f / Z;

// ------------------------------------------------------------------ offscreen cache (per key + pass)
const CACHE = new Map<string, HTMLCanvasElement>();
function cached(c: C2, p: Pal, key: string, x: number, y: number, w: number, h: number, s: number, fn: (k: C2) => void) {
  const id = key + "|" + p.mode; let cv = CACHE.get(id);
  if (!cv) { cv = document.createElement("canvas"); cv.width = Math.ceil(w * s); cv.height = Math.ceil(h * s); const k = cv.getContext("2d")!; k.setTransform(s, 0, 0, s, -x * s, -y * s); k.lineCap = "round"; k.lineJoin = "round"; fn(k); CACHE.set(id, cv); }
  c.drawImage(cv, x, y, w, h);
}
/** cached + pre-blurred (blur applied once while baking) for out-of-focus layers */
function cachedBlur(c: C2, p: Pal, key: string, x: number, y: number, w: number, h: number, s: number, blur: number, fn: (k: C2) => void) {
  cached(c, p, key, x, y, w, h, s, (k) => {
    const tmp = document.createElement("canvas"); tmp.width = Math.ceil(w * s); tmp.height = Math.ceil(h * s); const q = tmp.getContext("2d")!; q.setTransform(s, 0, 0, s, -x * s, -y * s); q.lineCap = "round"; fn(q);
    k.save(); k.setTransform(1, 0, 0, 1, 0, 0); k.filter = `blur(${blur * s}px)`; k.drawImage(tmp, 0, 0); k.restore(); k.filter = "none";
  });
}

// ------------------------------------------------------------------ small life kit
function glowDot(c: C2, x: number, y: number, r: number, a: number, rgb = "214,255,160") {
  const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${rgb},${clamp(a)})`); g.addColorStop(0.22, `rgba(${rgb},${clamp(a * 0.45)})`); g.addColorStop(1, `rgba(${rgb},0)`);
  c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r);
}
function fireflies(c: C2, t: number, n: number, x0: number, x1: number, y0: number, y1: number, seed: number, amt = 1, r = 14) {
  for (let i = 0; i < n; i++) {
    const fx = x0 + hash(i * 3.1 + seed) * (x1 - x0) + 40 * Math.sin(t * 0.3 + i * 1.7), fy = y0 + hash(i * 5.3 + seed) * (y1 - y0) + 22 * Math.sin(t * 0.45 + i);
    const fa = amt * (0.15 + 0.85 * Math.pow(pos(Math.sin(t * 1.1 + i * 2.2 + seed)), 2)); glowDot(c, fx, fy, r, fa * 0.75); c.fillStyle = `rgba(235,255,190,${fa})`; c.beginPath(); c.arc(fx, fy, 1.7, 0, TAU); c.fill();
  }
}
function moth(c: C2, p: Pal, x: number, y: number, s: number, flap: number, rot = 0) {
  c.save(); c.translate(x, y); c.rotate(rot); c.fillStyle = pc(p, "#3a2c1e", "#0a0e18"); const wv = s * (0.3 + 0.7 * flap);
  c.beginPath(); c.ellipse(-wv * 0.55, 0, wv * 0.6, s * 0.42, 0.5, 0, TAU); c.ellipse(wv * 0.55, 0, wv * 0.6, s * 0.42, -0.5, 0, TAU); c.fill(); c.restore();
}
/** flying bird / bat: s = half wingspan */
function flyer(c: C2, x: number, y: number, s: number, flap: number, fill: string, bat = false) {
  c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, s * 0.22, s * 0.1, 0, 0, TAU); c.fill(); const up = (flap - 0.5) * s * 0.9;
  for (const sd of [-1, 1]) { c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + sd * s * 0.5, y - up - s * 0.1, x + sd * s, y - up * 0.6);
    if (bat) { c.lineTo(x + sd * s * 0.82, y - up * 0.3 + s * 0.1); c.lineTo(x + sd * s * 0.62, y - up * 0.4 + s * 0.04); c.lineTo(x + sd * s * 0.45, y - up * 0.2 + s * 0.12); }
    c.quadraticCurveTo(x + sd * s * 0.3, y + s * 0.05, x, y + s * 0.05); c.fill(); }
}
/** rhinoceros hornbill in flight (side), s = wingspan/2; dir +1 flies right */
function hornbill(c: C2, p: Pal, x: number, y: number, s: number, flap: number, dir = 1) {
  c.save(); c.translate(x, y); c.scale(dir, 1); const f = pc(p, "#2a241c", "#03050b"); c.fillStyle = f;
  c.beginPath(); c.ellipse(0, 0, s * 0.42, s * 0.12, 0, 0, TAU); c.fill(); // body
  c.beginPath(); c.moveTo(-s * 0.38, -s * 0.02); c.lineTo(-s * 0.85, -s * 0.06); c.lineTo(-s * 0.85, s * 0.08); c.lineTo(-s * 0.38, s * 0.06); c.fill(); // tail
  c.fillStyle = pc(p, "#efe6cf", "#28344e"); c.fillRect(-s * 0.8, -s * 0.03, s * 0.14, s * 0.08); // white tail band
  c.fillStyle = f; c.beginPath(); c.arc(s * 0.45, -s * 0.05, s * 0.1, 0, TAU); c.fill();
  c.fillStyle = pc(p, "#e8b050", "#2a2a3a"); c.beginPath(); c.moveTo(s * 0.52, -s * 0.06); c.quadraticCurveTo(s * 0.75, -s * 0.02, s * 0.86, s * 0.08); c.lineTo(s * 0.52, s * 0.02); c.fill(); // bill
  c.fillStyle = pc(p, "#d8803a", "#2a2230"); c.beginPath(); c.moveTo(s * 0.5, -s * 0.1); c.quadraticCurveTo(s * 0.68, -s * 0.2, s * 0.74, -s * 0.06); c.lineTo(s * 0.54, -s * 0.06); c.fill(); // casque
  const up = (flap - 0.5) * s * 1.1; c.fillStyle = f;
  c.beginPath(); c.moveTo(-s * 0.15, 0); c.quadraticCurveTo(-s * 0.1, -up * 0.8 - s * 0.2, s * 0.1, -up - s * 0.15); c.lineTo(s * 0.25, -up * 0.9 - s * 0.05); c.quadraticCurveTo(s * 0.2, -s * 0.05, s * 0.15, 0); c.fill();
  c.fillStyle = pc(p, "#efe6cf", "#28344e"); c.beginPath(); c.moveTo(s * 0.04, -up * 0.85 - s * 0.16); c.lineTo(s * 0.12, -up - s * 0.15); c.lineTo(s * 0.2, -up * 0.92 - s * 0.08); c.lineTo(s * 0.1, -up * 0.75 - s * 0.1); c.fill(); // pale wing bar
  c.restore();
}
function butterfly(c: C2, p: Pal, x: number, y: number, s: number, flap: number, rot: number, col: string) {
  c.save(); c.translate(x, y); c.rotate(rot); const k = 0.25 + 0.75 * Math.abs(Math.cos(flap)); c.fillStyle = col;
  for (const sd of [-1, 1]) { c.beginPath(); c.ellipse(sd * s * 0.45 * k, -s * 0.18, s * 0.5 * k, s * 0.38, sd * 0.4, 0, TAU); c.fill(); c.beginPath(); c.ellipse(sd * s * 0.32 * k, s * 0.28, s * 0.32 * k, s * 0.26, -sd * 0.3, 0, TAU); c.fill(); }
  c.fillStyle = pc(p, "#1a120c", "#020408"); c.fillRect(-s * 0.04, -s * 0.4, s * 0.08, s * 0.8);
  if (lit(p)) { c.fillStyle = "rgba(20,14,10,0.6)"; for (const sd of [-1, 1]) { c.beginPath(); c.arc(sd * s * 0.6 * k, -s * 0.3, s * 0.08, 0, TAU); c.fill(); } }
  c.restore();
}
function cicada(c: C2, p: Pal, x: number, y: number, s: number, rot: number, buzz: number) {
  c.save(); c.translate(x, y); c.rotate(rot); c.fillStyle = pc(p, "#4a4030", "#060a14");
  c.beginPath(); c.ellipse(0, 0, s * 0.18, s * 0.5, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(0, -s * 0.5, s * 0.2, s * 0.1, 0, 0, TAU); c.fill();
  c.fillStyle = pc(p, "rgba(220,226,210,0.55)", "rgba(60,80,110,0.4)"); const v = buzz * 0.08;
  for (const sd of [-1, 1]) { c.beginPath(); c.ellipse(sd * (s * 0.12 + v * s), s * 0.1, s * 0.13, s * 0.62, sd * (0.12 + v), 0, TAU); c.fill(); }
  if (lit(p)) { c.strokeStyle = "rgba(30,24,14,0.6)"; c.lineWidth = 0.8; for (const sd of [-1, 1]) { c.beginPath(); c.moveTo(sd * s * 0.1, -s * 0.3); c.lineTo(sd * s * 0.2, s * 0.6); c.stroke(); } }
  c.restore();
}
/** looping leech (inchworm motion) on a leaf / root */
function leech(c: C2, p: Pal, x: number, y: number, s: number, t: number, seed: number, rot = 0) {
  const ph = (t * 0.7 + seed) % 1, arch = Math.sin(ph * Math.PI) * s * 0.35, adv = (Math.floor(t * 0.7 + seed) % 6) * s * 0.18;
  c.save(); c.translate(x + adv, y); c.rotate(rot); c.strokeStyle = pc(p, "#3a2a1c", "#04070e"); c.lineCap = "round"; c.lineWidth = s * 0.18;
  c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(s * 0.5, -arch * 2, s * (1 - 0.3 * Math.sin(ph * Math.PI)), 0); c.stroke();
  if (lit(p)) { c.strokeStyle = "rgba(200,180,120,0.5)"; c.lineWidth = s * 0.04; c.beginPath(); c.moveTo(s * 0.1, -s * 0.05); c.quadraticCurveTo(s * 0.5, -arch * 2 - s * 0.05, s * (0.9 - 0.3 * Math.sin(ph * Math.PI)), -s * 0.05); c.stroke(); }
  c.restore();
}
/** spider web (radial + spiral), dew drops glinting with t; breathing slightly in the air */
function web(c: C2, p: Pal, x: number, y: number, r: number, t: number, seed: number) {
  const br = 1 + 0.02 * Math.sin(t * 0.9 + seed); c.save(); c.translate(x, y); c.scale(br, 1 / br);
  c.strokeStyle = pc(p, "rgba(240,236,220,0.55)", "rgba(120,140,180,0.35)"); c.lineWidth = 0.8; c.beginPath();
  const n = 13; for (let i = 0; i < n; i++) { const a = (i / n) * TAU + hash(seed + i) * 0.2; c.moveTo(0, 0); c.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
  for (let k = 1; k < 9; k++) { const rr = (k / 9) * r; for (let i = 0; i <= n; i++) { const a = (i / n) * TAU, q = rr * (0.92 + 0.08 * hash(seed + i * 3 + k)); if (i === 0) c.moveTo(Math.cos(a) * q, Math.sin(a) * q); else c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } }
  c.stroke();
  for (let i = 0; i < 14; i++) { const a = hash(seed + i * 7.1) * TAU, q = (0.2 + 0.8 * hash(seed + i * 2.3)) * r, g = 0.4 + 0.6 * Math.pow(pos(Math.sin(t * 0.8 + i * 1.9)), 3); c.fillStyle = pc(p, `rgba(255,252,236,${0.5 + 0.5 * g})`, `rgba(150,180,230,${0.3 + 0.4 * g})`); c.beginPath(); c.arc(Math.cos(a) * q, Math.sin(a) * q, 1.4 + g, 0, TAU); c.fill(); }
  c.fillStyle = pc(p, "#2a1e14", "#03050a"); c.beginPath(); c.ellipse(r * 0.08, r * 0.05, r * 0.05, r * 0.07, 0, 0, TAU); c.fill(); // the spider
  c.restore();
}
function squirrel(c: C2, p: Pal, x: number, y: number, s: number, t: number, dir = 1) {
  c.save(); c.translate(x, y); c.scale(dir, 1); c.fillStyle = pc(p, "#5a4630", "#04070e"); const tw = 0.15 * Math.sin(t * 2.3);
  c.beginPath(); c.ellipse(0, 0, s * 0.35, s * 0.2, -0.3, 0, TAU); c.fill(); c.beginPath(); c.arc(s * 0.32, -s * 0.18, s * 0.13, 0, TAU); c.fill();
  c.beginPath(); c.moveTo(-s * 0.3, s * 0.05); c.quadraticCurveTo(-s * 0.8, -s * 0.2 + tw * s, -s * 0.55, -s * 0.6 + tw * s); c.quadraticCurveTo(-s * 0.4, -s * 0.3, -s * 0.2, -s * 0.05); c.fill();
  c.beginPath(); c.moveTo(s * 0.33, -s * 0.3); c.lineTo(s * 0.36, -s * 0.4); c.lineTo(s * 0.4, -s * 0.28); c.fill();
  c.restore();
}
function frog(c: C2, p: Pal, x: number, y: number, s: number, throat: number, dir = 1) {
  c.save(); c.translate(x, y); c.scale(dir, 1); c.fillStyle = pc(p, "#4c5434", "#070c18");
  c.beginPath(); c.ellipse(0, -s * 0.35, s * 0.55, s * 0.32, -0.25, 0, TAU); c.fill(); c.beginPath(); c.ellipse(s * 0.42, -s * 0.55, s * 0.22, s * 0.18, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(-s * 0.25, -s * 0.1, s * 0.3, s * 0.12, 0.3, 0, TAU); c.fill();
  c.fillStyle = pc(p, "#d8cfa8", "#2a3a58"); c.beginPath(); c.ellipse(s * 0.5, -s * 0.38, s * 0.12 * (0.5 + throat), s * 0.1 * (0.5 + throat), 0, 0, TAU); c.fill();
  c.fillStyle = pc(p, "#f4ecd8", "#6a7ca0"); c.beginPath(); c.arc(s * 0.48, -s * 0.68, s * 0.05, 0, TAU); c.fill(); c.restore();
}
function snail(c: C2, p: Pal, x: number, y: number, s: number, t: number) {
  const ex = s * 0.1 * Math.sin(t * 0.6); c.fillStyle = pc(p, "#8a7a5a", "#0a1020"); c.beginPath(); c.ellipse(x + ex * 0.5, y, s * 0.6 + ex, s * 0.12, 0, 0, TAU); c.fill();
  c.strokeStyle = c.fillStyle as string; c.lineWidth = s * 0.05; c.beginPath(); c.moveTo(x + s * 0.5 + ex, y - s * 0.05); c.lineTo(x + s * 0.62 + ex, y - s * 0.3); c.moveTo(x + s * 0.45 + ex, y - s * 0.05); c.lineTo(x + s * 0.5 + ex, y - s * 0.28); c.stroke();
  c.fillStyle = pc(p, "#b0905a", "#121a2e"); c.beginPath(); c.arc(x, y - s * 0.28, s * 0.3, 0, TAU); c.fill();
  c.strokeStyle = pc(p, "rgba(40,26,14,0.8)", "rgba(2,4,8,0.8)"); c.lineWidth = 1; c.beginPath(); for (let a = 0; a < 12; a += 0.3) { const r = s * 0.3 * (1 - a / 13); c.lineTo(x + Math.cos(a) * r, y - s * 0.28 + Math.sin(a) * r); } c.stroke();
}
/** falling drip (period per, from y0 to y1) + ring on landing */
function drip(c: C2, p: Pal, x: number, y0: number, y1: number, t: number, per: number, seed: number) {
  const q = ((t + seed * per) % per) / per, fallQ = clamp((q - 0.55) / 0.2);
  c.fillStyle = pc(p, "rgba(236,240,240,0.85)", "rgba(140,170,220,0.55)");
  if (q < 0.55) { const g = q / 0.55; c.beginPath(); c.ellipse(x, y0 + 2 * g, 1.6 + 1.6 * g, 2 + 2.5 * g, 0, 0, TAU); c.fill(); }
  else if (fallQ < 1) { c.beginPath(); c.ellipse(x, lerp(y0, y1, fallQ * fallQ), 2, 4, 0, 0, TAU); c.fill(); }
  const rq = clamp((q - 0.75) / 0.25); if (rq > 0 && rq < 1) { c.strokeStyle = pc(p, `rgba(240,240,230,${0.6 * (1 - rq)})`, `rgba(140,170,220,${0.4 * (1 - rq)})`); c.lineWidth = 1.2; c.beginPath(); c.ellipse(x, y1, 4 + 26 * rq, (4 + 26 * rq) * 0.3, 0, 0, TAU); c.stroke(); }
}

// ------------------------------------------------------------------ rainforest kit (static pieces mostly drawn into caches)
function leaf(c: C2, p: Pal, x: number, y: number, L: number, a: number, w: number, fill: string, vein = true) {
  c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = fill; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(L * 0.45, -w * L, L, 0); c.quadraticCurveTo(L * 0.45, w * L, 0, 0); c.fill();
  if (vein && lit(p) && L > 16) { c.strokeStyle = "rgba(30,26,12,0.5)"; c.lineWidth = Math.max(0.6, L * 0.018); c.beginPath(); c.moveTo(0, 0); c.lineTo(L * 0.95, 0); for (let i = 1; i < 5; i++) { const q = i / 5, d = w * L * 0.75 * Math.sin(q * Math.PI); c.moveTo(L * q, 0); c.lineTo(L * (q + 0.12), -d); c.moveTo(L * q, 0); c.lineTo(L * (q + 0.12), d); } c.stroke(); }
  c.restore();
}
/** fern frond: rachis from (x,y) at angle a (0 = right, -PI/2 = up), droops toward the tip, pinnae both sides */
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
/** rattan palm frond with the whip (cirrus) carrying hooks */
function rattan(c: C2, p: Pal, x: number, y: number, L: number, a: number, sway: number, fill: string) {
  const n = 16, side = Math.cos(a) >= 0 ? 1 : -1; let px = x, py = y, ang = a + 0.04 * sway; const pts: P2[] = [];
  for (let i = 0; i <= n; i++) { pts.push([px, py]); ang += side * 0.07 + 0.01 * sway; px += Math.cos(ang) * L / n; py += Math.sin(ang) * L / n; }
  c.strokeStyle = fill; c.fillStyle = fill; c.lineWidth = Math.max(1.2, L * 0.006); c.beginPath(); pts.forEach(([qx, qy], i) => (i ? c.lineTo(qx, qy) : c.moveTo(qx, qy))); c.stroke();
  c.beginPath(); for (let i = 1; i < n * 0.7; i++) { const [qx, qy] = pts[i]; for (const sd of [-1, 1]) { const ll = L * 0.17, b = ang - side * 0.4 + sd * 0.9; c.moveTo(qx, qy); c.quadraticCurveTo(qx + Math.cos(b) * ll * 0.5, qy + Math.sin(b) * ll * 0.5 - 3, qx + Math.cos(b) * ll, qy + Math.sin(b) * ll + ll * 0.35); c.lineTo(qx + 2, qy + 1); } } c.fill();
  c.lineWidth = 1; c.beginPath(); for (let i = Math.ceil(n * 0.7); i < n; i++) { const [qx, qy] = pts[i]; c.moveTo(qx, qy); c.lineTo(qx - 3, qy + 5); c.moveTo(qx, qy); c.lineTo(qx + 3, qy + 5); } c.stroke(); // hooks
}
/** woody liana between two points with a sag + a few leaves */
function liana(c: C2, p: Pal, a: P2, b: P2, sag: number, lw: number, fill: string, leaves = 0, seed = 1) {
  c.strokeStyle = fill; c.lineWidth = lw; c.beginPath(); c.moveTo(a[0], a[1]); const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2 + sag; c.quadraticCurveTo(mx, my, b[0], b[1]); c.stroke();
  for (let i = 0; i < leaves; i++) { const q = hash(seed + i * 1.7), x = (1 - q) * (1 - q) * a[0] + 2 * (1 - q) * q * mx + q * q * b[0], y = (1 - q) * (1 - q) * a[1] + 2 * (1 - q) * q * my + q * q * b[1]; leaf(c, p, x, y, 10 + 14 * hash(seed + i), 1.2 + hash(seed + i * 3) * 1.2, 0.3, fill, false); }
}
/** hanging vine from (x,y) down length L, gentle sway */
function hangVine(c: C2, p: Pal, x: number, y: number, L: number, sway: number, fill: string, seed: number, leafy = true) {
  c.strokeStyle = fill; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x, y); const n = 12; let lx = x, ly = y;
  for (let i = 1; i <= n; i++) { const q = i / n; lx = x + sway * q * q * 30 + 4 * Math.sin(q * 6 + seed); ly = y + L * q; c.lineTo(lx, ly); } c.stroke();
  if (leafy) for (let i = 1; i < n; i += 2) { const q = i / n; leaf(c, p, x + sway * q * q * 30 + 4 * Math.sin(q * 6 + seed), y + L * q, 9 + 6 * hash(seed + i), i % 4 ? 0.6 : 2.5, 0.35, fill, false); }
}
/** rainforest trunk (tall, leaves the frame at the top) with optional buttress flanges, bark lines, moss + lichen */
function trunk(c: C2, p: Pal, x: number, yb: number, w: number, ytop: number, seed: number, fill: string, buttress = 0, detail = true) {
  const pts: P2[] = [], n = 14;
  for (let i = 0; i <= n; i++) { const q = i / n, y = lerp(yb, ytop, q), ww = w * (1 - 0.18 * q) * 0.5, wob = 6 * Math.sin(q * 5 + seed) * (w / 120); pts.push([x - ww + wob, y]); }
  for (let i = n; i >= 0; i--) { const q = i / n, y = lerp(yb, ytop, q), ww = w * (1 - 0.18 * q) * 0.5, wob = 6 * Math.sin(q * 5 + seed) * (w / 120); pts.push([x + ww + wob, y]); }
  c.fillStyle = fill; c.beginPath(); pts.forEach(([qx, qy], i) => (i ? c.lineTo(qx, qy) : c.moveTo(qx, qy))); c.closePath(); c.fill();
  if (buttress > 0) { // plank flanges: two to the sides, one toward the viewer
    const hb = w * 2.4 * buttress, sp = w * 1.9 * buttress;
    for (const [sd, k] of [[-1, 1], [1, 0.85], [-0.25, 0.7], [0.45, 0.6]] as P2[]) {
      const ex = x + sd * sp * k + (sd < 0 ? -1 : 1) * w * 0.2, top = yb - hb * k;
      c.beginPath(); c.moveTo(x + sd * w * 0.3, top); c.quadraticCurveTo(x + sd * w * 0.45, yb - hb * k * 0.25, ex, yb + 4); c.lineTo(ex - (sd < 0 ? -1 : 1) * w * 0.12, yb + 6); c.lineTo(x + sd * w * 0.05, yb + 6); c.closePath(); c.fill();
      if (lit(p) && detail) { c.strokeStyle = "rgba(240,226,196,0.45)"; c.lineWidth = Math.max(1, w * 0.012); c.beginPath(); c.moveTo(x + sd * w * 0.3, top); c.quadraticCurveTo(x + sd * w * 0.45, yb - hb * k * 0.25, ex, yb + 4); c.stroke(); }
    }
  }
  if (!detail) return;
  if (lit(p)) { // bark: vertical fissures, lenticel dashes, lichen discs, moss on the left (wet) side
    c.save(); c.beginPath(); pts.forEach(([qx, qy], i) => (i ? c.lineTo(qx, qy) : c.moveTo(qx, qy))); c.closePath(); c.clip();
    c.strokeStyle = "rgba(30,20,12,0.5)"; c.lineWidth = Math.max(1, w * 0.012); c.beginPath();
    for (let i = 0; i < Math.max(4, w / 14); i++) { const fx = x - w * 0.45 + hash(seed + i * 1.3) * w * 0.9; c.moveTo(fx, yb); for (let y = yb; y > ytop; y -= 40) c.lineTo(fx + 5 * Math.sin(y * 0.02 + i), y); }
    c.stroke(); c.strokeStyle = "rgba(240,228,200,0.35)"; c.beginPath(); for (let i = 0; i < w * 0.6; i++) { const lx = x - w * 0.45 + hash(seed + i * 2.9) * w * 0.9, ly = lerp(yb, ytop, hash(seed + i * 5.3)); c.moveTo(lx, ly); c.lineTo(lx + w * 0.05, ly); } c.stroke();
    for (let i = 0; i < w * 0.08; i++) { const lx = x - w * 0.4 + hash(seed + i * 4.1) * w * 0.8, ly = lerp(yb, ytop, hash(seed + i * 6.7)); c.fillStyle = `rgba(226,222,196,${0.25 + 0.3 * hash(i + seed)})`; c.beginPath(); c.ellipse(lx, ly, w * 0.04, w * 0.03, 0, 0, TAU); c.fill(); }
    c.fillStyle = "rgba(120,140,70,0.55)"; for (let i = 0; i < w * 0.5; i++) { const ly = lerp(yb, ytop, Math.pow(hash(seed + i * 7.7), 1.6) * 0.7); c.beginPath(); c.arc(x - w * 0.48 + hash(seed + i * 3.3) * w * 0.3, ly, 2 + w * 0.02 * hash(i), 0, TAU); c.fill(); }
    c.restore();
  } else { c.fillStyle = "rgba(60,80,120,0.12)"; c.fillRect(x + w * 0.15, ytop, w * 0.3, yb - ytop); }
}
/** limestone boulder with a moss cap, carved cracks and drip streaks */
function rock(c: C2, p: Pal, x: number, y: number, w: number, h: number, seed: number, moss = 0.6) {
  const pts: P2[] = []; const n = 16;
  for (let i = 0; i <= n; i++) { const a = Math.PI + (i / n) * Math.PI, r = 0.85 + 0.25 * hash(seed + i * 1.9); pts.push([x + Math.cos(a) * w * 0.5 * r, y + Math.sin(a) * h * r]); }
  c.fillStyle = ROCK(p); c.beginPath(); pts.forEach(([qx, qy], i) => (i ? c.lineTo(qx, qy) : c.moveTo(qx, qy))); c.closePath(); c.fill();
  c.save(); c.clip();
  c.fillStyle = ROCK2(p); c.beginPath(); c.ellipse(x + w * 0.2, y, w * 0.45, h * 0.7, 0, 0, TAU); c.fill(); // shadow side
  if (lit(p)) { c.strokeStyle = "rgba(30,22,14,0.55)"; c.lineWidth = 1.4; c.beginPath(); for (let i = 0; i < 6; i++) { let cx = x + (hash(seed + i * 2.1) - 0.5) * w * 0.8, cy = y - h * 0.8 * hash(seed + i * 3.7); c.moveTo(cx, cy); for (let j = 0; j < 4; j++) { cx += (hash(seed + i + j * 5.1) - 0.5) * w * 0.12; cy += h * 0.12; c.lineTo(cx, cy); } } c.stroke();
    c.strokeStyle = "rgba(60,50,36,0.25)"; c.lineWidth = 3; c.beginPath(); for (let i = 0; i < 10; i++) { const sx = x + (hash(seed + i * 8.3) - 0.5) * w * 0.9; c.moveTo(sx, y - h * 0.9); c.lineTo(sx + 2, y); } c.stroke(); } // drip streaks
  c.fillStyle = MOSS(p); c.beginPath(); for (let i = 0; i <= n; i++) { const [qx, qy] = pts[i]; const mq = Math.sin((i / n) * Math.PI); c.lineTo(qx, qy + h * moss * 0.35 * mq * (0.7 + 0.3 * hash(seed + i * 4.4))); } for (let i = n; i >= 0; i--) { const [qx, qy] = pts[i]; c.lineTo(qx, qy - 6); } c.closePath(); c.fill();
  if (lit(p)) { c.strokeStyle = "rgba(60,74,30,0.8)"; c.lineWidth = 1; c.beginPath(); for (let i = 0; i < 40; i++) { const q = hash(seed + i * 1.37), k = Math.floor(q * n), [qx, qy] = pts[k]; c.moveTo(qx, qy); c.lineTo(qx + (hash(i) - 0.5) * 4, qy - 5 - 6 * hash(i * 2)); } c.stroke(); } // moss sporophytes
  c.restore();
  if (lit(p)) { c.strokeStyle = p.ink; c.lineWidth = 1.6; c.beginPath(); pts.forEach(([qx, qy], i) => (i ? c.lineTo(qx, qy) : c.moveTo(qx, qy))); c.stroke(); }
}
/** Nepenthes pitcher: urn with a ribbed peristome and lid, hanging from a tendril */
function pitcher(c: C2, p: Pal, x: number, y: number, s: number, rot = 0) {
  c.save(); c.translate(x, y); c.rotate(rot);
  c.strokeStyle = LEAF2(p); c.lineWidth = Math.max(1, s * 0.05); c.beginPath(); c.moveTo(0, -s * 0.9); c.quadraticCurveTo(s * 0.3, -s * 0.6, 0, -s * 0.45); c.stroke();
  c.fillStyle = pc(p, "#9a8a4a", "#0e1828"); c.beginPath(); c.moveTo(-s * 0.18, -s * 0.4); c.quadraticCurveTo(-s * 0.3, 0, -s * 0.2, s * 0.32); c.quadraticCurveTo(0, s * 0.45, s * 0.2, s * 0.32); c.quadraticCurveTo(s * 0.3, 0, s * 0.18, -s * 0.4); c.closePath(); c.fill();
  if (lit(p)) { c.fillStyle = "rgba(150,60,50,0.45)"; for (let i = 0; i < 8; i++) { c.beginPath(); c.arc((hash(i * 3.3) - 0.5) * s * 0.35, (hash(i * 5.1) - 0.3) * s * 0.6, s * 0.04, 0, TAU); c.fill(); } c.strokeStyle = p.ink; c.lineWidth = 1; c.stroke(); }
  c.fillStyle = pc(p, "#b05a4a", "#1a1424"); c.beginPath(); c.ellipse(0, -s * 0.42, s * 0.2, s * 0.07, 0, 0, TAU); c.fill(); // peristome
  c.fillStyle = pc(p, "#8a9a4e", "#0c1626"); c.beginPath(); c.ellipse(-s * 0.06, -s * 0.56, s * 0.16, s * 0.09, -0.4, 0, TAU); c.fill(); // lid
  c.restore();
}
function bracket(c: C2, p: Pal, x: number, y: number, w: number, n: number, dir = 1) {
  for (let i = 0; i < n; i++) { const yy = y + i * w * 0.32, ww = w * (1 - 0.15 * i); c.fillStyle = pc(p, i % 2 ? "#c8a878" : "#b89868", "#121a2c"); c.beginPath(); c.ellipse(x + dir * ww * 0.35, yy, ww * 0.5, ww * 0.16, 0, dir > 0 ? -Math.PI / 2 : Math.PI / 2, dir > 0 ? Math.PI / 2 : Math.PI * 1.5); c.fill();
    if (lit(p)) { c.strokeStyle = "rgba(60,40,20,0.6)"; c.lineWidth = 1; for (let k = 1; k < 3; k++) { c.beginPath(); c.ellipse(x + dir * ww * 0.35 * (1 - k * 0.2), yy - 1, ww * 0.5 * (1 - k * 0.25), ww * 0.16 * (1 - k * 0.25), 0, dir > 0 ? -Math.PI / 2 : Math.PI / 2, dir > 0 ? Math.PI / 2 : Math.PI * 1.5); c.stroke(); } } }
}
function mushrooms(c: C2, p: Pal, x: number, y: number, s: number, n: number, seed: number) {
  for (let i = 0; i < n; i++) { const mx = x + (hash(seed + i) - 0.5) * s * 2.2, hh = s * (0.5 + 0.6 * hash(seed + i * 2.2)), r = s * (0.22 + 0.2 * hash(seed + i * 3.1)), lean = (hash(seed + i * 4) - 0.5) * 0.3;
    c.strokeStyle = pc(p, "#e8dcc0", "#1a2440"); c.lineWidth = Math.max(1.2, s * 0.07); c.beginPath(); c.moveTo(mx, y); c.lineTo(mx + lean * hh, y - hh); c.stroke();
    c.fillStyle = pc(p, "#d8b888", "#1c2640"); c.beginPath(); c.ellipse(mx + lean * hh, y - hh, r, r * 0.45, lean, Math.PI, TAU); c.fill();
    if (lit(p)) { c.strokeStyle = "rgba(60,40,20,0.6)"; c.lineWidth = 0.8; c.beginPath(); c.ellipse(mx + lean * hh, y - hh, r, r * 0.45, lean, Math.PI, TAU); c.stroke(); } }
}
/** wild ginger clump: lanceolate leaves on stems + a torch-ginger bloom near the ground */
function ginger(c: C2, p: Pal, x: number, y: number, h: number, seed: number, sway: number, bloom = true) {
  for (let i = 0; i < 5; i++) { const sx = x + (i - 2) * h * 0.06, lean = (i - 2) * 0.12 + sway * 0.03, tx = sx + lean * h, ty = y - h * (0.75 + 0.25 * hash(seed + i));
    c.strokeStyle = LEAF2(p); c.lineWidth = Math.max(1, h * 0.012); c.beginPath(); c.moveTo(sx, y); c.lineTo(tx, ty); c.stroke();
    for (let j = 1; j < 7; j++) { const q = j / 7, lx = lerp(sx, tx, q), ly = lerp(y, ty, q); leaf(c, p, lx, ly, h * 0.28 * (1 - q * 0.4), (j % 2 ? -0.25 : Math.PI + 0.25) + lean + sway * 0.04, 0.16, j % 3 ? LEAF(p) : LEAF3(p)); } }
  if (bloom) { const bx = x + h * 0.18, by = y; c.strokeStyle = LEAF2(p); c.lineWidth = 2; c.beginPath(); c.moveTo(bx, by); c.lineTo(bx + 2, by - h * 0.12); c.stroke();
    for (let k = 0; k < 9; k++) { const a = -Math.PI / 2 + (k - 4) * 0.32; c.fillStyle = pc(p, k % 2 ? "#c86a70" : "#d8848a", "#22182c"); c.beginPath(); c.ellipse(bx + 2 + Math.cos(a) * h * 0.03, by - h * 0.14 + Math.sin(a) * h * 0.03, h * 0.035, h * 0.016, a, 0, TAU); c.fill(); }
    c.fillStyle = pc(p, "#a8404a", "#1a1020"); c.beginPath(); c.arc(bx + 2, by - h * 0.15, h * 0.02, 0, TAU); c.fill(); }
}
function pandan(c: C2, p: Pal, x: number, y: number, h: number, seed: number, sway: number) {
  c.fillStyle = LEAF2(p);
  for (let i = 0; i < 11; i++) { const a = -Math.PI / 2 + (i - 5) * 0.2 + sway * 0.03, L = h * (0.7 + 0.3 * hash(seed + i)), mx = x + Math.cos(a) * L * 0.5, my = y + Math.sin(a) * L * 0.5, ex = x + Math.cos(a) * L + Math.cos(a) * L * 0.3, ey = y + Math.sin(a) * L * 0.6 + L * 0.15 * Math.abs(i - 5) / 5;
    c.beginPath(); c.moveTo(x - 4, y); c.quadraticCurveTo(mx - 3, my, ex, ey); c.quadraticCurveTo(mx + 3, my, x + 4, y); c.fill(); }
}
/** leaf litter scattered in a ground band (depth: smaller toward y0) */
function litter(c: C2, p: Pal, x0: number, x1: number, y0: number, y1: number, n: number, seed: number, s = 1) {
  const cols = lit(p) ? ["#8a6a44", "#a08058", "#6e5434", "#b49468", "#7a7448"] : ["#0a1020", "#0c1324", "#080d1a", "#0e1628", "#0a1222"];
  for (let i = 0; i < n; i++) { const q = hash(seed + i * 1.13), x = x0 + hash(seed + i * 2.71) * (x1 - x0), y = lerp(y0, y1, q), k = s * (0.5 + 0.8 * q) * (0.7 + 0.6 * hash(seed + i * 3.3));
    c.save(); c.translate(x, y); c.rotate(hash(seed + i * 5.9) * TAU); c.scale(1, 0.45); c.fillStyle = cols[i % 5]; c.beginPath(); c.moveTo(-14 * k, 0); c.quadraticCurveTo(0, -7 * k, 14 * k, 0); c.quadraticCurveTo(0, 7 * k, -14 * k, 0); c.fill();
    if (lit(p) && k > 0.7) { c.strokeStyle = "rgba(40,26,14,0.6)"; c.lineWidth = 0.8; c.beginPath(); c.moveTo(-13 * k, 0); c.lineTo(13 * k, 0); c.stroke(); } c.restore(); }
  c.strokeStyle = pc(p, "#5a4630", "#070c18"); c.lineWidth = 1.6 * s; c.beginPath(); for (let i = 0; i < n / 14; i++) { const x = x0 + hash(seed + i * 9.1) * (x1 - x0), y = lerp(y0, y1, hash(seed + i * 4.4)), a = hash(seed + i) * 3, L = 20 + 40 * hash(seed + i * 2) * s; c.moveTo(x, y); c.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L * 0.4); } c.stroke(); // twigs
}
/** thick wet root along a polyline, tapering, with a glossy top highlight */
function root(c: C2, p: Pal, pts: P2[], w0: number, w1: number, fill: string, seed = 1) {
  const n = pts.length; c.fillStyle = fill; c.beginPath();
  const side = (sd: number) => pts.map(([x, y], i) => { const q = i / (n - 1), w = lerp(w0, w1, q) * (0.9 + 0.2 * hash(seed + i)); return [x, y + sd * w * 0.5] as P2; });
  const top = side(-1), bot = side(1).reverse(); [...top, ...bot].forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill();
  c.fillStyle = shade(p, 0.35); c.beginPath(); pts.forEach(([x, y], i) => { const w = lerp(w0, w1, i / (n - 1)); if (i) c.lineTo(x, y + w * 0.1); else c.moveTo(x, y + w * 0.1); }); [...side(1)].reverse().forEach(([x, y]) => c.lineTo(x, y)); c.closePath(); c.fill();
  if (lit(p)) { c.strokeStyle = p.ink; c.lineWidth = 1.4; c.beginPath(); [...top, ...bot, top[0]].forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); }
  c.strokeStyle = pc(p, "rgba(246,238,214,0.35)", "rgba(110,135,180,0.22)"); c.lineWidth = Math.max(1, w0 * 0.06); c.beginPath(); top.forEach(([x, y], i) => (i ? c.lineTo(x, y + w0 * 0.1) : c.moveTo(x, y + w0 * 0.1))); c.stroke();
  if (lit(p)) { c.strokeStyle = "rgba(30,20,10,0.55)"; c.lineWidth = 1; for (let i = 1; i < n - 1; i++) { const [x, y] = pts[i], w = lerp(w0, w1, i / (n - 1)); c.beginPath(); c.moveTo(x - 3, y - w * 0.3); c.lineTo(x + 3, y + w * 0.3); c.stroke(); } }
}
/** flagging tape tied to a twig: knot + two fluttering tails */
function ribbon(c: C2, p: Pal, x: number, y: number, L: number, t: number, seed: number, col: string, wind = 1) {
  c.fillStyle = col;
  for (let k = 0; k < 2; k++) { const len = L * (k ? 0.8 : 1), wv = (q: number) => wind * (5 + 9 * q) * Math.sin(t * 2.1 + q * 4 + seed + k * 1.3) + wind * q * 12 * (k ? 1 : 0.6);
    c.beginPath(); const n = 10; for (let i = 0; i <= n; i++) { const q = i / n; c.lineTo(x + wv(q) - 3, y + q * len); } for (let i = n; i >= 0; i--) { const q = i / n; c.lineTo(x + wv(q) + 3 + q * 1.5, y + q * len); } c.closePath(); c.fill(); }
  c.beginPath(); c.arc(x, y, 4.5, 0, TAU); c.fill();
  if (lit(p)) { c.strokeStyle = "rgba(60,20,20,0.5)"; c.lineWidth = 0.8; c.beginPath(); c.arc(x, y, 4.5, 0, TAU); c.stroke(); }
}
/** distant tree crowns along a ridge line (for mountains / far forest) */
function crowns(c: C2, x0: number, x1: number, yAt: (x: number) => number, r: number, seed: number, fill: string) {
  c.fillStyle = fill; c.beginPath();
  for (let x = x0, i = 0; x < x1; x += r * (0.9 + 0.5 * hash(seed + i)), i++) { const rr = r * (0.7 + 0.6 * hash(seed + i * 2.3)), y = yAt(x); c.moveTo(x + rr, y); c.arc(x, y, rr, 0, TAU); }
  c.fill();
}
const groundShadow = (c: C2, p: Pal, x: number, y: number, rx: number, ry: number, a = 0.4) => { c.fillStyle = shade(p, a); c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fill(); };
/** back forest: layered trunk rows with fog between (for caches) */
function forestRows(k: C2, p: Pal, x0: number, x1: number, yb: number, ytop: number, seed: number, rows = 3) {
  for (let r = 0; r < rows; r++) {
    const far = rows - 1 - r, n = 9 + far * 6, wv = 26 + r * 28, col = lit(p) ? `rgb(${130 - r * 22},${132 - r * 20},${104 - r * 18})` : `rgb(${10 + far * 5},${16 + far * 7},${30 + far * 10})`;
    for (let i = 0; i < n; i++) { const x = x0 + ((i + hash(seed + r * 31 + i)) / n) * (x1 - x0); trunk(k, p, x, yb - far * 30, wv * (0.6 + 0.8 * hash(seed + i * 1.7 + r)), ytop, seed + i * 7 + r * 101, col, r === rows - 1 ? 0.3 : 0, r === rows - 1); }
    for (let i = 0; i < 5 + r * 2; i++) { const x = x0 + hash(seed + i * 4.3 + r * 9) * (x1 - x0); hangVine(k, p, x, ytop + 80, 260 + 380 * hash(seed + i * 2.7 + r), 0, col, seed + i + r * 13, r > 0); }
    const fogc = lit(p) ? "214,210,190" : "60,76,104", g = k.createLinearGradient(0, ytop, 0, yb); g.addColorStop(0, `rgba(${fogc},0.08)`); g.addColorStop(1, `rgba(${fogc},${r < rows - 1 ? 0.42 : 0.1})`); k.fillStyle = g; k.fillRect(x0, ytop, x1 - x0, yb - ytop + 40);
  }
}

// ================================================================== 1 HOOK: the footprint + dropped ribbon (beam goes out) → the mountain wide with search torches → the pale flower
const [HA, HB] = SHOT_RANGE("hook"), HILANG = CUE("hookHilang"), DIJUMPAI = CUE("dijumpai"), PUTERI_H = CUE("puteriHook");
const PRINT: P2 = [560, 950];
const hSeg = (t: number) => (t < DIJUMPAI ? 0 : t < PUTERI_H ? 1 : 2);
const beamI = (t: number) => (1 - sst(HILANG - 0.12, HILANG + 0.28, t));
function shoePrint(k: C2, p: Pal, x: number, y: number, s: number, rot: number, water: number) {
  k.save(); k.translate(x, y); k.scale(1, 0.5); k.rotate(rot);
  const sole = (sc: number) => { k.beginPath(); k.moveTo(-150 * sc * s, 0); k.bezierCurveTo(-150 * sc * s, -52 * sc * s, -70 * sc * s, -50 * sc * s, -20 * sc * s, -44 * sc * s); k.bezierCurveTo(60 * sc * s, -64 * sc * s, 150 * sc * s, -62 * sc * s, 152 * sc * s, 0); k.bezierCurveTo(150 * sc * s, 60 * sc * s, 60 * sc * s, 62 * sc * s, -20 * sc * s, 40 * sc * s); k.bezierCurveTo(-70 * sc * s, 48 * sc * s, -150 * sc * s, 52 * sc * s, -150 * sc * s, 0); k.closePath(); };
  sole(1.12); k.fillStyle = pc(p, "#8a6a48", "#0d1424"); k.fill(); // pushed-up mud rim
  sole(1); k.fillStyle = pc(p, "#3a2a1a", "#04070e"); k.fill(); // depression
  k.save(); sole(1); k.clip();
  k.fillStyle = pc(p, "#8a6a46", "#0b1222"); for (let row = 0; row < 12; row++) for (let col = 0; col < 4; col++) { const lx = -132 * s + row * 24 * s, ly = (-40 + col * 24) * s + (row % 2) * 8 * s; if (Math.abs(lx) < 30 * s && row % 3 === 1) continue; k.save(); k.translate(lx, ly); k.rotate(row % 2 ? 0.5 : -0.5); k.fillRect(-7 * s, -4 * s, 14 * s, 8 * s); k.restore(); } // tread lugs
  if (water > 0) { k.fillStyle = pc(p, `rgba(150,160,156,${0.6 * water})`, `rgba(50,70,110,${0.5 * water})`); k.beginPath(); k.ellipse(-100 * s, 10 * s, 40 * s, 22 * s, 0.2, 0, TAU); k.fill(); }
  k.restore();
  if (lit(p)) { k.strokeStyle = p.ink; k.lineWidth = 2.2; sole(1); k.stroke(); k.strokeStyle = "rgba(240,224,190,0.6)"; k.lineWidth = 2; k.beginPath(); k.ellipse(0, -2, 150 * s * 1.08, 58 * s * 1.08, 0, Math.PI * 1.05, Math.PI * 1.9); k.stroke(); }
  k.restore();
}
function hkBack(k: C2, p: Pal) {
  const g = k.createLinearGradient(0, -250, 0, 1150); g.addColorStop(0, pc(p, "#6a7468", "#050912")); g.addColorStop(1, pc(p, "#8a8a72", "#0a1222")); k.fillStyle = g; k.fillRect(-250, -250, 1580, 1400);
  forestRows(k, p, -250, 1330, 900, -260, 11, 3);
  for (let i = 0; i < 9; i++) rattan(k, p, -200 + hash(i * 3.7) * 1500, 500 + 360 * hash(i * 1.9), 240 + 160 * hash(i * 2.3), hash(i) > 0.5 ? -0.5 : Math.PI + 0.5, 0, pc(p, "#566042", "#081020"));
  for (let i = 0; i < 6; i++) fern(k, p, -150 + i * 260, 900, 220, -Math.PI / 2 + (i % 2 ? 0.7 : -0.7), 0, pc(p, "#5e6846", "#08101e"), 2);
}
function hkMid(k: C2, p: Pal) {
  // two giant buttress trees framing the print, strangler fig roots on the right one, lianas, hanging pitchers, bracket fungi
  trunk(k, p, 70, 905, 300, -300, 3, BARK(p), 1.05);
  trunk(k, p, 1010, 880, 250, -300, 9, BARK2(p), 0.95);
  k.strokeStyle = pc(p, "#9a8866", "#0c1424"); for (let i = 0; i < 9; i++) { const x0 = 900 + i * 22, w = 6 + 6 * hash(i * 3.1); k.lineWidth = w; k.beginPath(); k.moveTo(x0, -300); for (let y = -300; y < 880; y += 60) k.lineTo(x0 + 26 * Math.sin(y * 0.006 + i * 1.3) + (y > 700 ? (i - 4) * (y - 700) * 0.15 : 0), y); k.stroke(); } // strangler fig net
  if (lit(p)) { k.strokeStyle = "rgba(246,236,210,0.4)"; k.lineWidth = 1.5; for (let i = 0; i < 9; i++) { const x0 = 900 + i * 22 - 3; k.beginPath(); k.moveTo(x0, -300); for (let y = -300; y < 880; y += 60) k.lineTo(x0 + 26 * Math.sin(y * 0.006 + i * 1.3) + (y > 700 ? (i - 4) * (y - 700) * 0.15 : 0), y); k.stroke(); } }
  liana(k, p, [140, -200], [980, 120], 260, 9, pc(p, "#6a5a40", "#060b16"), 10, 3);
  liana(k, p, [-100, 300], [900, 40], 180, 5, pc(p, "#5a4c36", "#050a14"), 8, 7);
  for (const [x, y, s, r] of [[300, 300, 46, 0.1], [360, 260, 34, -0.15], [640, 290, 40, 0.05]] as [number, number, number, number][]) pitcher(k, p, x, y, s, r);
  bracket(k, p, 205, 520, 70, 3, 1); bracket(k, p, 205, 610, 52, 2, 1); bracket(k, p, 880, 640, 60, 3, -1);
  for (let i = 0; i < 14; i++) leaf(k, p, 230 + hash(i * 2.1) * 30, 700 + i * 12, 22, -0.3 + hash(i) * 0.6, 0.35, MOSS(p), false); // epiphyte fern tufts on the buttress
  fern(k, p, 225, 420, 160, -0.4, 0, LEAF(p), 2); fern(k, p, 225, 420, 140, -1.3, 0, LEAF2(p), 2); fern(k, p, 890, 560, 150, Math.PI + 0.5, 0, LEAF(p), 2);
}
function hkGround(k: C2, p: Pal) {
  const g = k.createLinearGradient(0, 780, 0, 2030); g.addColorStop(0, pc(p, "rgba(106,82,54,0)", "rgba(7,12,24,0)")); g.addColorStop(0.07, pc(p, "#6a5236", "#070c18")); g.addColorStop(1, pc(p, "#54402a", "#04070e")); k.fillStyle = g; k.fillRect(-250, 780, 1580, 1250);
  litter(k, p, -250, 1330, 820, 1000, 380, 21, 0.6); litter(k, p, -250, 1330, 990, 1700, 520, 41, 1.1);
  // fallen log behind with mushrooms + moss
  { k.fillStyle = BARK2(p); k.beginPath(); k.moveTo(330, 850); k.lineTo(860, 830); k.lineTo(868, 866); k.lineTo(334, 884); k.closePath(); k.fill(); k.fillStyle = MOSS(p); k.beginPath(); k.moveTo(330, 852); k.quadraticCurveTo(600, 826, 860, 832); k.lineTo(860, 842); k.quadraticCurveTo(600, 838, 330, 862); k.fill(); k.fillStyle = pc(p, "#c8b088", "#121a2c"); k.beginPath(); k.ellipse(864, 848, 9, 18, 0, 0, TAU); k.fill(); mushrooms(k, p, 450, 848, 16, 6, 3); mushrooms(k, p, 720, 840, 12, 4, 9); }
  // the roots crossing the trail (wet), from the buttresses
  const RT = BARK(p), RT2 = BARK2(p);
  root(k, p, [[-200, 1000], [60, 930], [260, 905], [430, 915], [620, 880], [900, 870]], 46, 18, RT, 3);
  root(k, p, [[150, 1150], [330, 1060], [520, 1040], [760, 1060], [1000, 1010], [1300, 990]], 52, 26, RT2, 7);
  root(k, p, [[1250, 900], [1050, 920], [880, 970], [720, 990], [600, 1060], [420, 1120]], 38, 16, RT, 11);
  root(k, p, [[-100, 1300], [180, 1230], [420, 1260], [700, 1220]], 40, 14, RT2, 13);
  // the PRINT (deep, fresh, water pooled) + a second one up the trail; small puddles; a few pebbles
  shoePrint(k, p, PRINT[0], PRINT[1], 1.25, -0.42, 0.45); shoePrint(k, p, 880, 856, 0.7, -0.5, 0.25);
  for (let i = 0; i < 30; i++) { const x = 380 + hash(i * 3.3) * 420, y = 900 + hash(i * 5.5) * 140; k.fillStyle = pc(p, "#9a8a70", "#101828"); k.beginPath(); k.ellipse(x, y, 3 + 4 * hash(i), 2 + 2 * hash(i * 2), 0, 0, TAU); k.fill(); }
  // seedlings, moss tufts and a fern crozier along the trail edges
  for (let i = 0; i < 14; i++) { const x = -150 + hash(i * 7.1) * 1400, y = 900 + hash(i * 2.7) * 250; if (Math.abs(x - PRINT[0]) < 200) continue; k.strokeStyle = LEAF2(p); k.lineWidth = 1.5; k.beginPath(); k.moveTo(x, y); k.lineTo(x + 2, y - 26); k.stroke(); leaf(k, p, x + 2, y - 26, 16, -0.6, 0.35, LEAF3(p)); leaf(k, p, x + 2, y - 22, 14, Math.PI + 0.6, 0.35, LEAF(p)); }
  { k.strokeStyle = LEAF(p); k.lineWidth = 3; k.beginPath(); k.moveTo(250, 1010); k.quadraticCurveTo(254, 960, 270, 952); k.arc(262, 952, 8, 0, Math.PI * 1.6); k.stroke(); }
  for (const [x, y] of [[320, 990], [820, 1000], [140, 960]] as P2[]) { k.fillStyle = MOSS(p); k.beginPath(); k.ellipse(x, y, 40, 10, 0, Math.PI, TAU); k.fill(); }
  for (const [x, y, s] of [[180, 950, 44], [910, 905, 38]] as [number, number, number][]) pitcher(k, p, x, y, s, 0); // ground pitchers in the moss
  mushrooms(k, p, 960, 1010, 18, 5, 21);
}
function hkNear(k: C2, p: Pal) {
  // calm ground under the captions: big litter, a broken stick, two fern clumps at the corners
  litter(k, p, -250, 1330, 1450, 2030, 160, 77, 2.2);
  fern(k, p, -40, 1900, 420, -0.9, 0, LEAF2(p), 4); fern(k, p, -40, 1900, 380, -1.4, 0, LEAF(p), 4); fern(k, p, 1120, 1900, 400, Math.PI + 0.9, 0, LEAF2(p), 4); fern(k, p, 1120, 1900, 360, Math.PI + 1.3, 0, LEAF(p), 4);
}
// wide mountain
const MT = (x: number) => 640 - 190 * Math.exp(-Math.pow((x - 610) / 230, 2)) - 70 * Math.exp(-Math.pow((x - 300) / 260, 2)) + 0.0004 * Math.pow(x - 610, 2) + 8 * Math.sin(x * 0.03);
function hkWideSky(k: C2, p: Pal) {
  const g = k.createLinearGradient(0, -200, 0, 1100); g.addColorStop(0, pc(p, "#3a4a68", "#02040a")); g.addColorStop(0.7, pc(p, "#7a8aa0", "#0c1530")); g.addColorStop(1, pc(p, "#a8aab0", "#18223e")); k.fillStyle = g; k.fillRect(-250, -250, 1580, 1400);
  for (let i = 0; i < 220; i++) { const a = hash(i * 1.7); k.fillStyle = pc(p, `rgba(255,250,236,${0.3 + 0.5 * a})`, `rgba(200,215,255,${0.2 + 0.4 * a})`); k.fillRect(-250 + hash(i * 3.1) * 1580, -250 + hash(i * 5.7) * 900, 1.5 + a, 1.5 + a); }
}
function hkWideMtn(k: C2, p: Pal) {
  // far ridges, then Gunung Singai: forested massif, pale limestone/sandstone cliff bands near the top, crown texture
  k.fillStyle = pc(p, "#6a7488", "#0b1428"); k.beginPath(); k.moveTo(-250, 900); for (let x = -250; x <= 1330; x += 10) k.lineTo(x, 790 - 60 * Math.sin(x * 0.004 + 1) - 20 * hash(Math.floor(x / 10))); k.lineTo(1330, 1100); k.lineTo(-250, 1100); k.fill();
  const mfill = pc(p, "#4a5446", "#050a16"); k.fillStyle = mfill; k.beginPath(); k.moveTo(-250, 1100); for (let x = -250; x <= 1330; x += 6) k.lineTo(x, MT(x)); k.lineTo(1330, 1100); k.closePath(); k.fill();
  crowns(k, -250, 1330, (x) => MT(x) + 4, 9, 5, mfill);
  if (lit(p)) { k.save(); k.beginPath(); k.moveTo(-250, 1100); for (let x = -250; x <= 1330; x += 6) k.lineTo(x, MT(x)); k.lineTo(1330, 1100); k.clip();
    for (let i = 0; i < 900; i++) { const x = -250 + hash(i * 2.3) * 1580, y = MT(x) + 10 + hash(i * 4.9) * 420; k.fillStyle = hash(i * 7) > 0.5 ? "rgba(110,124,90,0.55)" : "rgba(40,48,34,0.5)"; k.beginPath(); k.arc(x, y, 3 + 5 * hash(i), 0, TAU); k.fill(); }
    for (const [cx, cy, w] of [[560, 520, 70], [660, 500, 50], [470, 600, 60], [740, 560, 40]] as [number, number, number][]) { for (let j = 0; j < 14; j++) { const sx = cx - w + j * w * 0.14, sl = 20 + 34 * hash(j + cx); k.strokeStyle = `rgba(206,196,172,${0.18 + 0.2 * hash(j * 3 + cy)})`; k.lineWidth = 3 + 3 * hash(j); k.beginPath(); k.moveTo(sx, cy + 4 * hash(j)); k.lineTo(sx + 2, cy + sl); k.stroke(); } }
    k.restore(); }
  // the trail zigzag on the slope (faint)
  k.strokeStyle = pc(p, "rgba(220,206,170,0.35)", "rgba(40,56,90,0.4)"); k.lineWidth = 2; k.setLineDash([8, 6]); k.beginPath(); TRAIL.forEach(([x, y], i) => (i ? k.lineTo(x, y) : k.moveTo(x, y))); k.stroke(); k.setLineDash([]);
}
const TRAIL: P2[] = [[930, 1050], [760, 1000], [880, 940], [700, 880], [800, 820], [640, 760], [720, 700], [610, 640]];
const trailAt = (q: number): P2 => { const n = TRAIL.length - 1, f = clamp(q) * n, i = Math.min(n - 1, Math.floor(f)), r = f - i; return [lerp(TRAIL[i][0], TRAIL[i + 1][0], r), lerp(TRAIL[i][1], TRAIL[i + 1][1], r)]; };
const torchQ = (i: number, t: number) => 0.08 + i * 0.1 + 0.012 * (t - DIJUMPAI) + 0.01 * Math.sin(t * 0.5 + i);
function hkWideNear(k: C2, p: Pal) {
  // near ridge (dark canopy) below the mist, kampung lights band under it, tree silhouettes at the frame edges
  const f = pc(p, "#2e3628", "#03060e"); k.fillStyle = f; k.beginPath(); k.moveTo(-250, 2030); for (let x = -250; x <= 1330; x += 8) k.lineTo(x, 1180 - 40 * Math.sin(x * 0.006) - 18 * hash(Math.floor(x / 8))); k.lineTo(1330, 2030); k.fill();
  crowns(k, -250, 1330, (x) => 1180 - 40 * Math.sin(x * 0.006) + 6, 18, 9, f);
  trunk(k, p, -40, 2000, 90, 700, 5, f, 0, false); trunk(k, p, 1110, 2000, 80, 760, 8, f, 0, false);
  for (let i = 0; i < 6; i++) fern(k, p, -60, 900 + i * 90, 260, -0.2 + i * 0.12, 0, f, 3); for (let i = 0; i < 6; i++) fern(k, p, 1140, 940 + i * 90, 240, Math.PI + 0.2 - i * 0.12, 0, f, 3);
}
// flower close
function hkFlowerBack(k: C2, p: Pal) {
  const g = k.createLinearGradient(0, -250, 0, 2030); g.addColorStop(0, pc(p, "#4a5446", "#03060e")); g.addColorStop(1, pc(p, "#6a6a52", "#081020")); k.fillStyle = g; k.fillRect(-250, -250, 1580, 2280);
  forestRows(k, p, -250, 1330, 1000, -260, 61, 2);
  for (let i = 0; i < 26; i++) { const x = -200 + hash(i * 2.9) * 1500, y = 200 + hash(i * 4.1) * 1000; k.fillStyle = pc(p, "rgba(220,230,200,0.25)", "rgba(80,100,140,0.18)"); k.beginPath(); k.arc(x, y, 18 + 30 * hash(i), 0, TAU); k.fill(); } // bokeh
}
function hkFlowerRock(k: C2, p: Pal) {
  rock(k, p, 560, 1110, 720, 230, 17, 0.9);
  for (let i = 0; i < 70; i++) { const x = 230 + hash(i * 3.1) * 660, y = 900 + hash(i * 1.7) * 30 + Math.abs(x - 560) * 0.25; k.strokeStyle = MOSS(p); k.lineWidth = 2; k.beginPath(); k.moveTo(x, y); k.lineTo(x + (hash(i) - 0.5) * 6, y - 8 - 10 * hash(i * 2)); k.stroke(); }
  pitcher(k, p, 300, 960, 56, -0.2); pitcher(k, p, 840, 980, 46, 0.25); pitcher(k, p, 760, 1000, 34, 0.1);
  fern(k, p, 220, 1000, 260, -2.2, 0, LEAF(p), 3); fern(k, p, 900, 1010, 240, -0.9, 0, LEAF2(p), 3);
  litter(k, p, -250, 1330, 1100, 2030, 300, 91, 1.8);
  for (const [x, y] of [[420, 935], [690, 945]] as P2[]) mushrooms(k, p, x, y, 13, 4, x);
}
function hookShot(): Shot {
  return {
    name: "hook", a: HA, b: HB, dust: 0.3,
    draw: (c, p, u, t, L) => {
      const seg = hSeg(t), br = breeze(t), cr = cricketsOn(t), ms = mist(t);
      if (seg === 0) {
        L(0.6); cached(c, p, "h8_hk_back", -250, -250, 1580, 1400, 0.5, (k) => hkBack(k, p));
        fogBand(c, p, 760, 120, (lit(p) ? 0.3 : 0.36) * (0.5 + ms), t, 2);
        L(0.85); cached(c, p, "h8_hk_mid", -250, -300, 1580, 1250, 0.6, (k) => hkMid(k, p));
        // live on the trees: cicada on the left buttress (wings buzz with the crickets), a moth, hanging rattan tip swaying, a ribbon tied on a sapling
        cicada(c, p, 150, 640, 26, 0.1, cr * Math.pow(pos(Math.sin(t * 9)), 2));
        hangVine(c, p, 520, -200, 700, 0.6 * Math.sin(t * 0.5) * br, pc(p, "#5a4c36", "#050a14"), 3);
        hangVine(c, p, 760, -200, 560, 0.5 * Math.sin(t * 0.6 + 1) * br, pc(p, "#5a4c36", "#050a14"), 8);
        { c.strokeStyle = pc(p, "#6a5a40", "#060b16"); c.lineWidth = 4; c.beginPath(); c.moveTo(790, 900); c.quadraticCurveTo(796, 760, 784, 640); c.stroke(); ribbon(c, p, 787, 700, 70, t, 2, ORANGE(p), 0.6 * br); leaf(c, p, 784, 650, 30, -0.5 + 0.1 * Math.sin(t), 0.3, LEAF(p)); leaf(c, p, 786, 690, 26, Math.PI + 0.5, 0.3, LEAF3(p)); }
        web(c, p, 300, 760, 70, t, 5);
        L(1); cached(c, p, "h8_hk_gnd", -250, 780, 1580, 1250, 0.6, (k) => hkGround(k, p));
        // the dropped ribbon across the root by the print (pink tape, wet, one end lifting a little in the breeze)
        { const rx = 700, ry = 1022, lift = 4 * br * (0.5 + 0.5 * Math.sin(t * 0.9)); c.fillStyle = PINK(p); c.beginPath(); c.moveTo(rx - 120, ry + 24); c.bezierCurveTo(rx - 60, ry - 16, rx - 20, ry + 14, rx + 30, ry - 12); c.bezierCurveTo(rx + 70, ry - 32, rx + 110, ry - 14 - lift, rx + 150, ry - 26 - lift * 2); c.lineTo(rx + 154, ry - 4 - lift * 2); c.bezierCurveTo(rx + 112, ry + 8 - lift, rx + 72, ry - 8, rx + 32, ry + 12); c.bezierCurveTo(rx - 18, ry + 38, rx - 58, ry + 8, rx - 118, ry + 48); c.closePath(); c.fill();
          if (lit(p)) { c.strokeStyle = "rgba(80,20,30,0.6)"; c.lineWidth = 1.2; c.stroke(); c.fillStyle = "rgba(255,255,255,0.45)"; for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(rx - 90 + i * 40, ry + 18 - i * 6, 1.6, 0, TAU); c.fill(); } }
          c.fillStyle = PINK(p); c.beginPath(); c.arc(rx - 120, ry + 36, 6, 0, TAU); c.fill(); // knot torn off the twig
          drip(c, p, rx + 150, ry - 12 - lift * 2, ry + 26, t, 1.9, 0.3); }
        // water glint inside the print, a drip falling into it from the canopy, ripples
        { const g = 0.5 + 0.5 * Math.sin(t * 0.8); c.fillStyle = pc(p, `rgba(255,252,240,${0.35 + 0.35 * g})`, `rgba(150,180,230,${0.25 + 0.2 * g})`); c.beginPath(); c.ellipse(PRINT[0] - 60, PRINT[1] + 6, 26, 4, -0.42, 0, TAU); c.fill(); drip(c, p, PRINT[0] + 40, 700, PRINT[1] - 2, t, 2.3, 0.1); drip(c, p, 300, 680, 1050, t, 2.9, 0.6); }
        // leech looping on the root, small frog on the far root (throat with the crickets), beetle crossing, ants on the log
        leech(c, p, 420, 1094, 22, t, 0.2, -0.1); frog(c, p, 990, 1000, 26, cr * Math.pow(pos(Math.sin(t * 7.3)), 2), -1);
        { const bx = 820 - 12 * (t - HA); c.fillStyle = pc(p, "#1a120c", "#03050a"); c.beginPath(); c.ellipse(bx, 1135, 7, 4.5, 0.1, 0, TAU); c.fill(); c.fillRect(bx - 9, 1134, 3, 1); }
        for (let i = 0; i < 9; i++) { const q = ((t * 0.04 + i / 9) % 1); c.fillStyle = pc(p, "#1a120c", "#03050a"); c.fillRect(lerp(360, 840, q), lerp(870, 846, q) - 2, 3, 2); }
        // moths in the beam (while it shines), fireflies after
        for (let m = 0; m < 4; m++) { const a = t * (1.1 + 0.3 * m) + m * 2.1; moth(c, p, 380 + m * 60 + Math.cos(a) * 40, 760 + Math.sin(a * 1.3) * 40, 4, 0.5 + 0.5 * Math.sin(t * 20 + m), Math.sin(a) * 0.5); }
        fireflies(c, t, 9, 100, 1000, 640, 900, 3, (0.3 + 0.7 * cr) * (0.4 + 0.6 * (1 - beamI(t))));
        L(1); fogBand(c, p, 900, 70, (lit(p) ? 0.18 : 0.24) * (0.4 + ms), t * 0.6, 5);
        L(1.3); cached(c, p, "h8_hk_near", -250, 1400, 1580, 630, 0.5, (k) => hkNear(k, p));
        fg(c, p, L, () => { fern(c, p, 1140, -40, 420, Math.PI * 0.72, 0.6 * Math.sin(t * 0.6) * br, p.fig, 6); c.fillRect(-30, -100, 26, 900); }, 7);
        return;
      }
      if (seg === 1) {
        L(0.4); cached(c, p, "h8_hkw_sky", -250, -250, 1580, 1400, 0.5, (k) => hkWideSky(k, p));
        // moon behind thin clouds, clouds drifting, a flying fox crossing, twinkling stars
        { const mx = 880, my = 330; glowDot(c, mx, my, 180, lit(p) ? 0.45 : 0.3, "220,230,255"); c.fillStyle = pc(p, "#fbf6e8", "#c8d6f4"); c.beginPath(); c.arc(mx, my, 30, 0, TAU); c.fill(); c.fillStyle = pc(p, "rgba(200,190,170,0.5)", "rgba(80,100,140,0.4)"); c.beginPath(); c.arc(mx - 8, my - 6, 7, 0, TAU); c.arc(mx + 9, my + 8, 5, 0, TAU); c.fill(); }
        for (let i = 0; i < 4; i++) { const x = ((t - DIJUMPAI) * (8 + 3 * i) + i * 330) % 1600 - 260, y = 280 + i * 70; c.fillStyle = pc(p, "rgba(120,130,150,0.45)", "rgba(20,30,56,0.6)"); c.beginPath(); c.ellipse(x, y, 180 + 40 * i, 16 + 4 * i, 0, 0, TAU); c.fill(); }
        for (let i = 0; i < 12; i++) { const tw = Math.pow(pos(Math.sin(t * 1.3 + i * 2.7)), 4); c.fillStyle = pc(p, `rgba(255,250,236,${tw})`, `rgba(210,220,255,${0.8 * tw})`); c.beginPath(); c.arc(-100 + hash(i * 8.1) * 1300, -100 + hash(i * 2.9) * 600, 1.5 + 1.5 * tw, 0, TAU); c.fill(); }
        { const q = (t - DIJUMPAI) / 3.2; flyer(c, lerp(1150, -100, q), 520 - 40 * Math.sin(q * 3), 22, 0.5 + 0.5 * Math.sin(t * 3.1), pc(p, "#141420", "#020308"), true); }
        L(0.6); cached(c, p, "h8_hkw_mtn", -250, 300, 1580, 800, 0.6, (k) => hkWideMtn(k, p));
        // cloud cap tearing over the summit, slow
        for (let i = 0; i < 5; i++) { const x = 520 + i * 60 + 20 * Math.sin(t * 0.3 + i), y = MT(600) - 10 + i * 4; c.fillStyle = pc(p, `rgba(220,220,214,${0.25})`, `rgba(70,86,116,0.3)`); c.beginPath(); c.ellipse(x + (t - DIJUMPAI) * 6, y, 70, 14, 0, 0, TAU); c.fill(); }
        // the search torches on the slope (tiny, moving up the zigzag), each a glow + a pin of light
        for (let i = 0; i < 7; i++) { const [x, y] = trailAt(torchQ(i, t)), f2 = flick(t + i * 0.7); glowDot(c, x, y, 16, 0.85 * f2, "255,236,200"); c.fillStyle = "rgba(255,250,230,0.95)"; c.beginPath(); c.arc(x, y, 2, 0, TAU); c.fill(); }
        // SAR base at the foot: a tiny beacon turning red (slow), the kampung lights
        { const bx = 960, by = 1060, rot = 0.5 + 0.5 * Math.sin((t - DIJUMPAI) * 2.4); glowDot(c, bx, by, 26, 0.7 * rot, "255,70,50"); for (let i = 0; i < 9; i++) glowDot(c, 120 + i * 95 + 30 * hash(i), 1075 + 10 * hash(i * 3), 10, 0.5 + 0.2 * Math.sin(t + i), "255,214,160"); }
        L(0.8); for (let k2 = 0; k2 < 3; k2++) fogBand(c, p, 960 + k2 * 50, 90, (lit(p) ? 0.45 : 0.5) * (0.5 + ms), t * (0.8 + 0.2 * k2), 11 + k2 * 3);
        L(1.2); cached(c, p, "h8_hkw_near", -250, 650, 1580, 1380, 0.5, (k) => hkWideNear(k, p));
        fireflies(c, t, 8, 80, 1000, 1220, 1500, 31, 0.5 * cr);
        fg(c, p, L, () => { fern(c, p, -60, 400, 360, 0.3, 0.5 * Math.sin(t * 0.5) * br, p.fig, 6); }, 8);
        return;
      }
      // seg 2: the pale flower on the mossy rock catches the light
      L(0.6); cached(c, p, "h8_hkf_back", -250, -250, 1580, 2280, 0.45, (k) => hkFlowerBack(k, p));
      fogBand(c, p, 820, 140, (lit(p) ? 0.35 : 0.4) * (0.5 + ms), t, 7);
      L(1); cached(c, p, "h8_hkf_rock", -250, 700, 1580, 1330, 0.6, (k) => hkFlowerRock(k, p));
      { const q = sst(PUTERI_H, PUTERI_H + 0.5, t); bunga(c, p, 560, 900, 230, { t, seed: 7, open: 0.7 + 0.3 * q });
        bunga(c, p, 655, 925, 120, { t: t + 1, seed: 8, open: 0.4 }); }
      snail(c, p, 430, 942, 24, t); drip(c, p, 700, 760, 940, t, 2.1, 0.4);
      for (let m = 0; m < 2; m++) { const a = t * (0.9 + 0.3 * m) + m * 2; moth(c, p, 520 + Math.cos(a) * 90, 640 + Math.sin(a * 1.3) * 50, 5, 0.5 + 0.5 * Math.sin(t * 18 + m), Math.sin(a) * 0.5); }
      fireflies(c, t, 10, 60, 1020, 560, 1000, 51, 0.4 + 0.6 * cr);
      L(1); fogBand(c, p, 1000, 60, lit(p) ? 0.12 : 0.18, t * 0.5, 9);
      fg(c, p, L, () => { fern(c, p, 1140, 1300, 420, Math.PI + 0.6, 0.5 * Math.sin(t * 0.7) * br, p.fig, 6); fern(c, p, -60, 260, 380, 0.4, 0.4 * Math.sin(t * 0.6) * br, p.fig, 6); }, 8);
    },
    lights: (u, t) => {
      const seg = hSeg(t);
      if (seg === 0) {
        const b = beamI(t) * flick(t, []), ls: Light[] = [
          { k: "spot", x: 640, y: 560, r: 900, i: 0.22 + 0.1 * (1 - beamI(t)), col: MOON }, { k: "spot", x: PRINT[0], y: PRINT[1], r: 380, i: 0.16 + 0.22 * (1 - beamI(t)), col: MOON },
          { k: "spot", x: 160, y: 520, r: 380, i: 0.12, col: MOON }, { k: "spot", x: 980, y: 480, r: 360, i: 0.1, col: MOON }, { k: "spot", x: 540, y: 1480, r: 760, i: 0.16, col: MOON }, { k: "spot", x: 700, y: 1030, r: 220, i: 0.22, col: MOON },
        ];
        if (b > 0.01) ls.push({ k: "cone", ox: -60, oy: 420, tx: PRINT[0] + 20, ty: PRINT[1] + 10, w: 250, r: 330, i: 0.95 * b, col: HEADLAMP, beam: 0.9 });
        return ls;
      }
      if (seg === 1) {
        const ls: Light[] = [{ k: "spot", x: 880, y: 330, r: 700, i: 0.42, col: MOON }, { k: "spot", x: 560, y: 900, r: 900, i: 0.18, col: MOON }, { k: "spot", x: 540, y: 1350, r: 800, i: 0.16, col: MOON }];
        for (let i = 0; i < 7; i++) { const [x, y] = trailAt(torchQ(i, t)); ls.push({ k: "spot", x, y, r: 60, i: 0.4, col: TORCH }); }
        ls.push({ k: "spot", x: 960, y: 1060, r: 90, i: 0.3 * (0.5 + 0.5 * Math.sin((t - DIJUMPAI) * 2.4)), col: BEACON });
        return ls;
      }
      const q = sst(PUTERI_H - 0.05, PUTERI_H + 0.45, t);
      return [{ k: "spot", x: 560, y: 680, r: 900, i: 0.16, col: MOON }, { k: "cone", ox: 760, oy: -200, tx: 560, ty: 760, w: 170, r: 260, i: 0.25 + 0.65 * q, col: MOON, beam: 0.7 }, { k: "spot", x: 560, y: 1000, r: 420, i: 0.18, col: MOON }, { k: "spot", x: 540, y: 1500, r: 800, i: 0.14, col: MOON }];
    },
    amb: (u, t) => (hSeg(t) === 1 ? 0.12 : 0.07),
    cam: cuts([{ a: HA, z0: 1.06, z1: 1.15, cx0: 545, cy0: 930, cx1: 560, cy1: 935 }, { a: DIJUMPAI, z0: 1.05, z1: 1.1, cx0: 560, cy0: 880, cx1: 580, cy1: 860 }, { a: PUTERI_H, z0: 1.1, z1: 1.16, cx0: 560, cy0: 880, cx1: 560, cy1: 860 }], HB),
  };
}

// ================================================================== 2 BAU: dawn establishing, Gunung Singai above the Bidayuh kampung, signboard
const [BA, BB] = SHOT_RANGE("bau");
const SINGAI = (x: number) => 860 - 400 * Math.exp(-Math.pow((x - 690) / 210, 2)) - 150 * Math.exp(-Math.pow((x - 400) / 220, 2)) - 90 * Math.exp(-Math.pow((x - 980) / 200, 2)) + 10 * Math.sin(x * 0.04);
function bauSky(k: C2, p: Pal) {
  const g = k.createLinearGradient(0, -250, 0, 1000); g.addColorStop(0, pc(p, "#8a98b0", "#0a1428")); g.addColorStop(0.55, pc(p, "#dcc8b0", "#1a2440")); g.addColorStop(1, pc(p, "#f0d8b8", "#2a2c44")); k.fillStyle = g; k.fillRect(-250, -250, 1580, 1300);
  for (let i = 0; i < 9; i++) { const y = 150 + i * 45 + 20 * hash(i), x = -200 + hash(i * 3.3) * 1300; k.fillStyle = pc(p, `rgba(240,200,170,${0.35})`, "rgba(40,50,80,0.4)"); k.beginPath(); k.ellipse(x, y, 160 + 120 * hash(i * 2), 8 + 6 * hash(i), 0, 0, TAU); k.fill(); k.fillStyle = pc(p, "rgba(150,140,150,0.35)", "rgba(10,16,30,0.4)"); k.beginPath(); k.ellipse(x + 10, y - 4, 140 + 100 * hash(i * 2), 5, 0, 0, TAU); k.fill(); }
  for (let i = 0; i < 40; i++) { k.fillStyle = pc(p, "rgba(255,250,240,0.5)", "rgba(200,210,255,0.4)"); k.fillRect(-250 + hash(i * 3.1) * 1580, -250 + hash(i * 5.7) * 380, 1.5, 1.5); }
  k.fillStyle = pc(p, "#fbf6e8", "#c8d6f4"); k.beginPath(); k.arc(200, 120, 14, -1.2, 1.9); k.arc(205, 117, 12, 1.9, -1.2, true); k.fill(); // waning crescent
}
function bauMountain(k: C2, p: Pal) {
  // far hills, then Gunung Singai: forested massif, limestone cliffs with vertical streaks near the summit, crown texture
  k.fillStyle = pc(p, "#a8aaa8", "#121c34"); k.beginPath(); k.moveTo(-250, 960); for (let x = -250; x <= 1330; x += 10) k.lineTo(x, 760 - 70 * Math.sin(x * 0.005 + 2) - 14 * hash(Math.floor(x / 10))); k.lineTo(1330, 960); k.fill();
  const mf = pc(p, "#6c7660", "#0a1226"); k.fillStyle = mf; k.beginPath(); k.moveTo(-250, 1000); for (let x = -250; x <= 1330; x += 5) k.lineTo(x, SINGAI(x)); k.lineTo(1330, 1000); k.closePath(); k.fill();
  crowns(k, -250, 1330, (x) => SINGAI(x) + 5, 8, 33, mf);
  k.save(); k.beginPath(); k.moveTo(-250, 1000); for (let x = -250; x <= 1330; x += 5) k.lineTo(x, SINGAI(x)); k.lineTo(1330, 1000); k.clip();
  for (let i = 0; i < 1500; i++) { const x = -250 + hash(i * 2.3) * 1580, y = SINGAI(x) + 6 + Math.pow(hash(i * 4.9), 0.8) * 500, r = 3 + 6 * hash(i); k.fillStyle = lit(p) ? (hash(i * 7) > 0.55 ? "rgba(150,160,120,0.6)" : "rgba(70,80,56,0.55)") : (hash(i * 7) > 0.5 ? "rgba(20,30,50,0.6)" : "rgba(4,8,18,0.5)"); k.beginPath(); k.arc(x, y, r, 0, TAU); k.fill(); }
  const cliffs: [number, number, number, number][] = [[650, 520, 70, 90], [740, 560, 50, 70], [560, 610, 60, 60], [820, 640, 40, 50], [430, 700, 50, 40]];
  for (const [cx, cy, w, h] of cliffs) { for (let j = 0; j < 22; j++) { const x = cx - w + (j / 22) * 2 * w + 4 * hash(j * 1.7 + cx), top = cy + 10 * Math.sin(j * 0.9 + cx) , len = h * (0.35 + 0.65 * hash(j * 2.9 + cy)) * (1 - Math.pow(Math.abs(j / 11 - 1), 2) * 0.6);
      k.strokeStyle = lit(p) ? `rgba(${200 + 30 * hash(j)},${190 + 30 * hash(j)},${165 + 25 * hash(j)},${0.5 + 0.3 * hash(j * 5)})` : `rgba(28,38,64,${0.5 + 0.3 * hash(j * 5)})`; k.lineWidth = 2 * w / 22 + 1; k.beginPath(); k.moveTo(x, top); k.lineTo(x + 1.5, top + len); k.stroke();
      if (lit(p) && j % 3 === 0) { k.strokeStyle = "rgba(60,52,40,0.45)"; k.lineWidth = 1; k.beginPath(); k.moveTo(x + 2, top + 2); k.lineTo(x + 3, top + len * 0.9); k.stroke(); } }
    crowns(k, cx - w, cx + w, (x) => cy - 2 + 6 * Math.sin(x * 0.2), 6, cx, mf); crowns(k, cx - w, cx + w, (x) => cy + h * (0.75 + 0.2 * Math.sin(x * 0.13)), 7, cx + 1, mf); }
  k.restore();
  // valley floor tree line at the foot (rubber + secondary forest)
  const vf = pc(p, "#5c6650", "#081022"); k.fillStyle = vf; k.fillRect(-250, 930, 1580, 80); crowns(k, -250, 1330, (x) => 935 - 10 * Math.sin(x * 0.02), 12, 44, vf);
}
/** Bidayuh kampung house: zinc roof (corrugations + rust), plank walls, verandah (ruai) with railing, low stilts, windows, water tank */
function bidayuh(k: C2, p: Pal, x: number, y: number, s: number, w: number, seed: number, litWin = false) {
  const h = 2.6 * s, st = 0.7 * s, wpx = w * s, rh = 1.3 * s;
  k.fillStyle = pc(p, "#4a3a2a", "#060a16"); for (let i = 0; i <= 5; i++) k.fillRect(x + (i / 5) * wpx - 0.06 * s, y - st, 0.12 * s, st); // stilts
  k.fillStyle = pc(p, i2c(seed), "#0e1628"); k.fillRect(x, y - st - h, wpx, h); // wall
  if (lit(p)) { k.strokeStyle = "rgba(40,28,16,0.45)"; k.lineWidth = 1; k.beginPath(); for (let yy = y - st - h + 0.25 * s; yy < y - st; yy += 0.25 * s) { k.moveTo(x, yy); k.lineTo(x + wpx, yy); } k.stroke(); }
  for (let i = 0; i < Math.floor(w / 2.2); i++) { const wx = x + (0.6 + i * 2.2) * s; k.fillStyle = litWin && i === 1 ? pc(p, "#ffd890", "#5a4628") : pc(p, "#2a2018", "#03060c"); k.fillRect(wx, y - st - h * 0.75, 0.8 * s, 0.9 * s); k.fillStyle = pc(p, "#8a6a4a", "#0b1222"); k.fillRect(wx - 0.08 * s, y - st - h * 0.75, 0.08 * s, 0.9 * s); k.fillRect(wx + 0.8 * s, y - st - h * 0.75, 0.08 * s, 0.9 * s); }
  // verandah (front deck + railing + posts)
  k.fillStyle = pc(p, "#7a5e40", "#0a1020"); k.fillRect(x - 1.6 * s, y - st - 0.12 * s, 1.6 * s, 0.12 * s); for (let i = 0; i < 6; i++) k.fillRect(x - 1.6 * s + i * 0.3 * s, y - st - 1.0 * s, 0.05 * s, 0.9 * s); k.fillRect(x - 1.6 * s, y - st - 1.0 * s, 1.6 * s, 0.06 * s);
  k.fillRect(x - 1.6 * s, y - st - h, 0.1 * s, h); // verandah post
  // zinc roof: main gable + verandah lean-to, corrugation lines, rust streaks
  const zinc = pc(p, "#b8b4a8", "#1a2440");
  k.fillStyle = zinc; k.beginPath(); k.moveTo(x - 0.4 * s, y - st - h); k.lineTo(x + wpx * 0.5, y - st - h - rh); k.lineTo(x + wpx + 0.4 * s, y - st - h); k.closePath(); k.fill();
  k.beginPath(); k.moveTo(x - 1.9 * s, y - st - h + 0.5 * s); k.lineTo(x + 0.1 * s, y - st - h - 0.1 * s); k.lineTo(x + 0.1 * s, y - st - h + 0.15 * s); k.lineTo(x - 1.9 * s, y - st - h + 0.75 * s); k.fill();
  if (lit(p)) { k.strokeStyle = "rgba(60,56,50,0.5)"; k.lineWidth = 1; k.beginPath(); for (let i = 1; i < 14; i++) { const q = i / 14; k.moveTo(lerp(x - 0.4 * s, x + wpx + 0.4 * s, q), y - st - h); k.lineTo(x + wpx * 0.5 + (q - 0.5) * 0.25 * s, y - st - h - rh * (1 - Math.abs(q - 0.5) * 2) * 0.98); } k.stroke();
    k.fillStyle = "rgba(150,80,40,0.35)"; for (let i = 0; i < 6; i++) k.fillRect(x + hash(seed + i) * wpx, y - st - h - rh * 0.3, 3, rh * 0.3); k.strokeStyle = p.ink; k.lineWidth = 1.4; k.strokeRect(x, y - st - h, wpx, h); }
  // water tank on a stand + satellite dish
  if (seed % 2 === 0) { k.fillStyle = pc(p, "#7a8aa0", "#101a30"); k.fillRect(x + wpx + 0.3 * s, y - 1.9 * s, 0.9 * s, 1.0 * s); k.fillStyle = pc(p, "#4a3a2a", "#060a16"); k.fillRect(x + wpx + 0.35 * s, y - 0.9 * s, 0.08 * s, 0.9 * s); k.fillRect(x + wpx + 1.07 * s, y - 0.9 * s, 0.08 * s, 0.9 * s); }
  else { k.strokeStyle = pc(p, "#9a9a92", "#1a2440"); k.lineWidth = 2; k.beginPath(); k.ellipse(x + wpx * 0.8, y - st - h - 0.3 * s, 0.3 * s, 0.2 * s, -0.6, 0, TAU); k.stroke(); }
}
const i2c = (seed: number) => ["#a88a64", "#9a7c58", "#b49470", "#8e7454"][seed % 4];
function pepperPole(k: C2, p: Pal, x: number, y: number, h: number, seed: number) {
  k.fillStyle = pc(p, "#5a4630", "#060a16"); k.fillRect(x - h * 0.012, y - h, h * 0.024, h);
  const g = LEAF2(p); k.fillStyle = g; k.beginPath(); k.moveTo(x - h * 0.06, y - h * 0.05); k.quadraticCurveTo(x - h * 0.09, y - h * 0.5, x - h * 0.03, y - h * 0.92); k.lineTo(x + h * 0.03, y - h * 0.92); k.quadraticCurveTo(x + h * 0.09, y - h * 0.5, x + h * 0.06, y - h * 0.05); k.closePath(); k.fill();
  for (let i = 0; i < 16; i++) leaf(k, p, x + (hash(seed + i) - 0.5) * h * 0.1, y - h * (0.08 + 0.8 * hash(seed + i * 2.2)), h * 0.07, hash(seed + i * 3) > 0.5 ? 0.4 : Math.PI - 0.4, 0.4, i % 3 ? LEAF(p) : LEAF3(p), false);
  if (lit(p)) { k.fillStyle = "rgba(160,50,40,0.6)"; for (let i = 0; i < 6; i++) { k.beginPath(); k.arc(x + (hash(seed + i * 5) - 0.5) * h * 0.08, y - h * (0.2 + 0.6 * hash(seed + i * 7)), 2, 0, TAU); k.fill(); } } // berry spikes
}
function rubberTree(k: C2, p: Pal, x: number, y: number, h: number, seed: number) {
  const f = pc(p, "#7a6e5a", "#0a1222"); k.strokeStyle = f; k.lineWidth = h * 0.03; k.beginPath(); k.moveTo(x, y); k.lineTo(x + h * 0.02, y - h * 0.65); k.stroke();
  k.lineWidth = h * 0.012; for (let i = 0; i < 4; i++) { k.beginPath(); k.moveTo(x + h * 0.02, y - h * (0.5 + i * 0.05)); k.lineTo(x + (i - 1.5) * h * 0.15, y - h * (0.75 + 0.1 * hash(seed + i))); k.stroke(); }
  crowns(k, x - h * 0.25, x + h * 0.27, () => y - h * (0.82 + 0.06 * Math.sin(seed)), h * 0.09, seed, pc(p, "#647050", "#0a1426"));
  if (lit(p)) { k.strokeStyle = "rgba(240,236,220,0.8)"; k.lineWidth = 1.2; for (let i = 0; i < 3; i++) { k.beginPath(); k.moveTo(x - h * 0.015, y - h * (0.18 + i * 0.03)); k.lineTo(x + h * 0.015, y - h * (0.2 + i * 0.03)); k.stroke(); } } // tapping cuts
  k.fillStyle = pc(p, "#d8d0c0", "#1a2440"); k.fillRect(x - h * 0.012, y - h * 0.14, h * 0.025, h * 0.02); // latex cup
}
function bauKampung(k: C2, p: Pal) {
  // rubber smallholding (left), Bidayuh houses along the road, pepper garden (right), coconut + banana, power poles + wires, church-free generic kampung
  for (let i = 0; i < 18; i++) rubberTree(k, p, -230 + i * 34 + 10 * hash(i), 1000 + (i % 3) * 8, 150 + 30 * hash(i * 2), i);
  const hs: [number, number, number, number][] = [[120, 1042, 16, 6.5], [420, 1030, 13, 6], [640, 1022, 11, 5.5], [800, 1016, 9.5, 6.4], [930, 1010, 8, 5.4]];
  hs.forEach(([x, y, s, w], i) => bidayuh(k, p, x, y, s, w, i, i === 1 || i === 3));
  for (let i = 0; i < 10; i++) pepperPole(k, p, 980 + (i % 5) * 34, 1060 + Math.floor(i / 5) * 26, 110 + 10 * hash(i), i * 7);
  for (let i = 0; i < 6; i++) { const x = -100 + i * 260 + 50 * hash(i * 5), y = 1050; k.fillStyle = pc(p, "#4a3a2a", "#060a16"); k.fillRect(x - 3, y - 150, 6, 150); k.fillRect(x - 22, y - 145, 44, 4); }
  k.strokeStyle = pc(p, "rgba(40,30,20,0.7)", "rgba(4,6,12,0.8)"); k.lineWidth = 1.2; for (let i = 0; i < 5; i++) for (const dy of [0, 6]) { const a = -100 + i * 260 + 50 * hash(i * 5), b = -100 + (i + 1) * 260 + 50 * hash((i + 1) * 5); k.beginPath(); k.moveTo(a, 1050 - 145 + dy); k.quadraticCurveTo((a + b) / 2, 1050 - 120 + dy, b, 1050 - 145 + dy); k.stroke(); }
  // fences, a clothesline frame, a parked motorbike, firewood stack, chicken coop
  k.fillStyle = pc(p, "#7a6448", "#0a1020"); for (let i = 0; i < 40; i++) k.fillRect(240 + i * 9, 1046, 3, 18); k.fillRect(240, 1052, 360, 3);
  k.fillStyle = pc(p, "#8a6a44", "#0a1020"); for (let i = 0; i < 6; i++) k.fillRect(690 + i * 4, 1028 - (i % 2) * 6, 30, 5);
  { const mx = 560, my = 1050; k.fillStyle = pc(p, "#3a3a40", "#05080f"); k.beginPath(); k.arc(mx, my - 8, 8, 0, TAU); k.arc(mx + 34, my - 8, 8, 0, TAU); k.fill(); k.fillRect(mx, my - 22, 36, 8); k.fillStyle = pc(p, "#a83a2a", "#141020"); k.fillRect(mx + 6, my - 28, 18, 7); }
  { k.fillStyle = pc(p, "#6a5034", "#080e1a"); k.fillRect(30, 1020, 40, 26); k.fillStyle = pc(p, "#b8b4a8", "#1a2440"); k.beginPath(); k.moveTo(24, 1022); k.lineTo(50, 1008); k.lineTo(76, 1022); k.fill(); }
  // banana + coconut between houses
  for (const [x, h] of [[340, 110], [760, 90], [1060, 100]] as P2[]) { k.fillStyle = LEAF2(p); k.fillRect(x - 4, 1040 - h * 0.5, 8, h * 0.5); for (let i = 0; i < 6; i++) { k.save(); k.translate(x, 1040 - h * 0.5); k.rotate((i - 2.5) * 0.5); leaf(k, p, 0, 0, h * 0.55, -Math.PI / 2, 0.25, i % 2 ? LEAF(p) : LEAF3(p)); k.restore(); } }
}
function bauRoad(k: C2, p: Pal) {
  const g = k.createLinearGradient(0, 1060, 0, 2030); g.addColorStop(0, pc(p, "#7a7a52", "#0a1222")); g.addColorStop(1, pc(p, "#5a5a3a", "#05080f")); k.fillStyle = g; k.fillRect(-250, 1060, 1580, 970);
  // road curving from the bottom-right toward the kampung (perspective trapezoid), edge lines, cracks, patch
  const road: P2[] = [[520, 1062], [620, 1062], [1330, 1700], [1330, 2030], [700, 2030]];
  k.fillStyle = pc(p, "#6a6660", "#0e1626"); k.beginPath(); road.forEach(([x, y], i) => (i ? k.lineTo(x, y) : k.moveTo(x, y))); k.closePath(); k.fill();
  k.strokeStyle = pc(p, "rgba(240,234,214,0.8)", "rgba(90,100,130,0.5)"); k.lineWidth = 3; k.beginPath(); k.moveTo(526, 1064); k.quadraticCurveTo(600, 1500, 720, 2030); k.moveTo(614, 1064); k.quadraticCurveTo(900, 1400, 1330, 1720); k.stroke();
  k.setLineDash([24, 30]); k.beginPath(); k.moveTo(570, 1064); k.quadraticCurveTo(760, 1460, 1060, 2030); k.stroke(); k.setLineDash([]);
  if (lit(p)) { k.strokeStyle = "rgba(30,26,22,0.5)"; k.lineWidth = 1; for (let i = 0; i < 14; i++) { const x = 620 + hash(i * 2.2) * 500, y = 1200 + hash(i * 3.9) * 700; k.beginPath(); k.moveTo(x, y); k.lineTo(x + 20, y + 8); k.lineTo(x + 34, y + 2); k.stroke(); } }
  // verge grass, wild flowers, longkang
  for (let i = 0; i < 260; i++) { const y = 1070 + Math.pow(hash(i * 2.9), 0.9) * 900, x = -250 + hash(i * 5.3) * 1580; if (x > 520 + (y - 1060) * 0.25 && x < 1330) continue; const s = 0.5 + (y - 1060) / 400; k.strokeStyle = i % 3 ? LEAF(p) : LEAF3(p); k.lineWidth = Math.max(1, s); k.beginPath(); for (let j = 0; j < 4; j++) { const a = -Math.PI / 2 + (j - 1.5) * 0.3; k.moveTo(x, y); k.lineTo(x + Math.cos(a) * 14 * s, y + Math.sin(a) * 14 * s); } k.stroke(); }
  k.fillStyle = pc(p, "#c4b8a0", "#18223a"); k.beginPath(); k.moveTo(510, 1062); k.quadraticCurveTo(560, 1500, 660, 2030); k.lineTo(640, 2030); k.quadraticCurveTo(540, 1500, 500, 1062); k.fill();
  litter(k, p, -250, 500, 1500, 2030, 90, 13, 1.6);
}
function bauSign(c: C2, p: Pal, t: number) {
  // brown tourism sign, crisp white text, on two galvanised posts, a bit of weathering, a ribbon of grass at the foot
  const x = 150, y = 905, w = 420, h = 132;
  c.fillStyle = pc(p, "#9a9a94", "#1a2440"); c.fillRect(x + 50, y + h, 12, 210); c.fillRect(x + w - 62, y + h, 12, 210);
  c.fillStyle = pc(p, "#5a3a22", "#120e1a"); c.fillRect(x, y, w, h);
  c.strokeStyle = pc(p, "#f4ecda", "#4a5a7a"); c.lineWidth = 4; c.strokeRect(x + 8, y + 8, w - 16, h - 16);
  c.fillStyle = pc(p, "#f4ecda", "#6a7a9a"); c.font = "700 44px 'DejaVu Sans', Arial, sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("GUNUNG SINGAI", x + w / 2, y + h * 0.42);
  c.font = "600 22px 'DejaVu Sans', Arial, sans-serif"; c.fillText("BAU · SARAWAK", x + w / 2, y + h * 0.78);
  c.beginPath(); c.moveTo(x + w - 46, y + h * 0.78 - 10); c.lineTo(x + w - 26, y + h * 0.78); c.lineTo(x + w - 46, y + h * 0.78 + 10); c.closePath(); c.fill();
  if (lit(p)) { c.strokeStyle = p.ink; c.lineWidth = 2; c.strokeRect(x, y, w, h); c.fillStyle = "rgba(120,70,30,0.35)"; c.fillRect(x + w - 70, y + h - 8, 40, 8); c.fillRect(x + 20, y, 30, 5); }
  c.textAlign = "start"; c.textBaseline = "alphabetic";
  tuft(c, p, x + 56, y + h + 210, 34, t, 1); tuft(c, p, x + w - 56, y + h + 210, 30, t, 2);
}
function tuft(c: C2, p: Pal, x: number, y: number, h: number, t: number, seed: number) {
  c.strokeStyle = LEAF(p); c.lineWidth = 1.8; c.beginPath(); for (let j = 0; j < 9; j++) { const a = -Math.PI / 2 + (j - 4) * 0.22 + 0.05 * Math.sin(t * 1.1 + j + seed); c.moveTo(x + (j - 4) * 2, y); c.quadraticCurveTo(x + Math.cos(a) * h * 0.5, y + Math.sin(a) * h * 0.6, x + Math.cos(a) * h, y + Math.sin(a) * h); } c.stroke();
}
function bauShot(): Shot {
  return {
    name: "bau", a: BA, b: BB, dust: 0.25,
    draw: (c, p, u, t, L) => {
      const br = breeze(t), tt = t - BA;
      L(0.4); cached(c, p, "h8_bau_sky", -250, -250, 1580, 1300, 0.5, (k) => bauSky(k, p));
      // sun glow rising behind the left shoulder of the mountain, swiftlets circling, a hornbill crossing slowly, egrets
      { const sy = 760 - 30 * u; glowDot(c, 300, sy, 380, lit(p) ? 0.55 : 0.25, "255,214,170"); }
      for (let i = 0; i < 8; i++) { const a = t * 0.8 + i * 0.9; flyer(c, 760 + 140 * Math.cos(a) + i * 12, 300 + 60 * Math.sin(a * 1.3), 6, 0.5 + 0.5 * Math.sin(t * 9 + i), pc(p, "#2a2420", "#03050a")); }
      hornbill(c, p, lerp(-120, 520, tt / 3.1), 520 + 18 * Math.sin(tt * 1.2), 34, 0.5 + 0.5 * Math.sin(t * 2.6), 1);
      for (let i = 0; i < 5; i++) flyer(c, 980 - tt * 40 - Math.abs(i - 2) * 22, 640 + Math.abs(i - 2) * 12, 8, 0.5 + 0.5 * Math.sin(t * 5 + i), pc(p, "#f4ecda", "#28344e"));
      L(0.55); cached(c, p, "h8_bau_mtn", -250, 300, 1580, 720, 0.6, (k) => bauMountain(k, p));
      // cloud wisps sliding past the summit, mist lying in the valley in two bands
      for (let i = 0; i < 4; i++) { c.fillStyle = pc(p, "rgba(246,236,220,0.45)", "rgba(80,96,126,0.3)"); c.beginPath(); c.ellipse(560 + i * 70 + tt * (8 + 2 * i), 470 + i * 26, 90, 12, 0, 0, TAU); c.fill(); }
      fogBand(c, p, 905, 70, lit(p) ? 0.55 : 0.45, t, 4); fogBand(c, p, 960, 50, lit(p) ? 0.4 : 0.35, t * 1.3, 9);
      L(0.8); cached(c, p, "h8_bau_kp", -250, 820, 1580, 280, 0.8, (k) => bauKampung(k, p));
      // kitchen smoke from two houses, clothes on a line swaying, a rooster on the fence, a dog sitting (tail), a villager walking to the rubber with a basket
      for (const [sx, sy] of [[260, 980], [700, 975]] as P2[]) for (let i = 0; i < 7; i++) { const q = ((tt * 0.25 + i / 7) % 1); c.fillStyle = pc(p, `rgba(230,224,214,${0.4 * (1 - q)})`, `rgba(70,84,110,${0.35 * (1 - q)})`); c.beginPath(); c.arc(sx + q * 40 + 6 * Math.sin(t + i), sy - q * 120, 5 + q * 16, 0, TAU); c.fill(); }
      { const y0 = 1000; c.strokeStyle = pc(p, "#3a2a1a", "#04070e"); c.lineWidth = 1; c.beginPath(); c.moveTo(470, y0); c.lineTo(560, y0 + 3); c.stroke(); const cols = ["#c86a5a", "#e8dcc0", "#6a8ab0", "#d8b050"]; for (let i = 0; i < 4; i++) { const cx = 482 + i * 21, sx = 2 * Math.sin(t * 1.2 + i) * br; c.fillStyle = pc(p, cols[i], "#141e34"); c.beginPath(); c.moveTo(cx, y0 + 1); c.lineTo(cx + 14, y0 + 1); c.lineTo(cx + 14 + sx, y0 + 18); c.lineTo(cx + sx, y0 + 18); c.fill(); } }
      { const rx = 300, ry = 1044, pk = Math.pow(pos(Math.sin(t * 1.4)), 6); c.fillStyle = pc(p, "#8a4a2a", "#080e1a"); c.beginPath(); c.ellipse(rx, ry, 9, 6, 0, 0, TAU); c.fill(); c.beginPath(); c.arc(rx + 7, ry - 6 + pk * 3, 4, 0, TAU); c.fill(); c.fillStyle = pc(p, "#c8302a", "#141020"); c.fillRect(rx + 6, ry - 11 + pk * 3, 3, 3); c.fillStyle = pc(p, "#2a2a20", "#04070e"); c.beginPath(); c.moveTo(rx - 8, ry - 2); c.quadraticCurveTo(rx - 18, ry - 14, rx - 12, ry - 16); c.lineTo(rx - 6, ry - 4); c.fill(); }
      { const dx = 470, dy = 1060, wag = Math.sin(t * 5) * 0.5; c.fillStyle = pc(p, "#9a7a50", "#0a1020"); c.beginPath(); c.ellipse(dx, dy - 8, 12, 9, 0, 0, TAU); c.fill(); c.beginPath(); c.arc(dx + 10, dy - 18, 6, 0, TAU); c.fill(); c.beginPath(); c.moveTo(dx + 13, dy - 22); c.lineTo(dx + 15, dy - 28); c.lineTo(dx + 9, dy - 23); c.fill(); c.strokeStyle = c.fillStyle as string; c.lineWidth = 3; c.beginPath(); c.moveTo(dx - 11, dy - 8); c.lineTo(dx - 18, dy - 14 + wag * 6); c.stroke(); }
      { const vx = 860 - tt * 9, vy = 1038, ph = t * 4; c.fillStyle = pc(p, "#3a3028", "#04070e"); c.fillRect(vx - 3, vy - 30, 7, 18); c.beginPath(); c.arc(vx, vy - 34, 4, 0, TAU); c.fill(); c.strokeStyle = c.fillStyle as string; c.lineWidth = 2.5; c.beginPath(); c.moveTo(vx, vy - 12); c.lineTo(vx + 4 * Math.sin(ph), vy); c.moveTo(vx, vy - 12); c.lineTo(vx - 4 * Math.sin(ph), vy); c.stroke(); c.fillStyle = pc(p, "#a88a5a", "#0a1020"); c.fillRect(vx - 9, vy - 30, 6, 10); }
      L(1); cached(c, p, "h8_bau_road", -250, 1000, 1580, 1030, 0.6, (k) => bauRoad(k, p));
      bauSign(c, p, t);
      // butterflies near the sign, dew glints on the verge, a slow motorbike far up the road
      butterfly(c, p, 560 + 40 * Math.sin(t * 0.7), 1010 + 20 * Math.sin(t * 1.1), 9, t * 9, 0.3 * Math.sin(t), pc(p, "#e8c050", "#1a2440"));
      butterfly(c, p, 620 + 30 * Math.sin(t * 0.9 + 2), 1060 + 16 * Math.sin(t * 1.3), 7, t * 10 + 1, 0.2, pc(p, "#f0ece0", "#1a2440"));
      for (let i = 0; i < 16; i++) { const g = Math.pow(pos(Math.sin(t * 1.2 + i * 1.9)), 6); c.fillStyle = `rgba(255,250,236,${0.8 * g})`; c.beginPath(); c.arc(40 + hash(i * 3.3) * 440, 1120 + hash(i * 6.1) * 300, 1.5 + g, 0, TAU); c.fill(); }
      { const q = tt / 3.1, mx = lerp(600, 640, q), my = lerp(1080, 1110, q), sc = lerp(0.5, 0.62, q); c.fillStyle = pc(p, "#2a2a30", "#04070e"); c.beginPath(); c.arc(mx - 10 * sc, my, 7 * sc, 0, TAU); c.arc(mx + 14 * sc, my, 7 * sc, 0, TAU); c.fill(); c.fillRect(mx - 10 * sc, my - 16 * sc, 26 * sc, 9 * sc); c.beginPath(); c.arc(mx, my - 30 * sc, 6 * sc, 0, TAU); c.fill(); c.fillRect(mx - 5 * sc, my - 26 * sc, 10 * sc, 14 * sc); glowDot(c, mx + 18 * sc, my - 12 * sc, 18, 0.6, "255,236,200"); }
      fg(c, p, L, () => { pandan(c, p, 1100, 1960, 380, 3, Math.sin(t * 0.7) * br); fern(c, p, -50, 1900, 380, -0.8, 0.5 * Math.sin(t * 0.6) * br, p.fig, 5); }, 7);
    },
    lights: (u, t) => [
      { k: "spot", x: 300, y: 720, r: 1100, i: 0.55 + 0.1 * u, col: DAWN }, { k: "spot", x: 700, y: 520, r: 700, i: 0.3, col: [255, 214, 180] },
      { k: "spot", x: 300, y: 1000, r: 600, i: 0.35, col: DAWN }, { k: "spot", x: 600, y: 1500, r: 900, i: 0.25, col: DAWN },
      { k: "spot", x: 420 + 13 * 2.8, y: 1030 - 13 * 2.2, r: 60, i: 0.4, col: WARM }, { k: "spot", x: 800 + 9.5 * 2.8, y: 1016 - 9.5 * 2.2, r: 50, i: 0.35, col: WARM },
    ],
    amb: (u) => 0.26 + 0.06 * u,
    cam: (u, t) => ({ z: move(t, BA, BB, 1.05, 1.1), cx: move(t, BA, BB, 560, 590), cy: move(t, BA, BB, 900, 880), rot: 0 }),
  };
}


// ================================================================== 3 CLIMB: Stanley alone on the steep root-stepped trail (wide follow) → close on his shoes on the roots at [mendaki]
const [CA, CB] = SHOT_RANGE("climb"), MENDAKI = CUE("mendaki");
const CH = sizeFor("adult", "wide"), C_STR = 0.62, CS = 0.25, CX0 = 640, CY0 = 1090;
const HBIG = 2200, CS2 = 0.2, CX2 = 520, CY2 = 1040;
const cPh = (t: number) => walkPhase(t) ?? 0;
const cWX = (t: number) => CX0 + walkDistance(cPh(t), CH, { stride: C_STR });
const cGY = (x: number) => CY0 - CS * (x - CX0);
const cWX2 = (t: number) => walkDistance(cPh(t), HBIG, { stride: C_STR });
const cGY2 = (x: number) => CY2 - CS2 * (x - cWX2(MENDAKI));
/** ground x of every footprint (ankle) between two phases, relative to the walk start */
function plants(Hh: number, ph0: number, ph1: number) {
  const out: number[] = []; for (let ph = ph0; ph <= ph1; ph += 0.04) { const f = footPlant(ph, Hh, { stride: C_STR }); for (const L of [f.F, f.B]) if (L.contact && !out.some((g) => Math.abs(g - L.ground) < 0.02 * Hh)) out.push(L.ground); }
  return out.sort((a, b) => a - b);
}
let C_FEET: number[] | null = null, C_FEET2: number[] | null = null;
const cFeet = () => (C_FEET ??= plants(CH, -8, cPh(CB) + 10));
const cFeet2 = () => (C_FEET2 ??= plants(HBIG, cPh(MENDAKI) - 8, cPh(CB) + 8));
const cClose = (t: number) => t >= MENDAKI;
/** a root step across the trail: top flush with the sloped ground at the foot, eroded soil riser under it */
function rootStep(c: C2, p: Pal, x: number, gy: (x: number) => number, w: number, th: number, seed: number) {
  const x0 = x - w / 2, x1 = x + w / 2, y0 = gy(x0), y1 = gy(x1);
  c.fillStyle = shade(p, 0.5); c.beginPath(); c.moveTo(x0 - w * 0.1, y0); c.lineTo(x1, y1); c.lineTo(x1, y1 + th * 2.2); c.lineTo(x0 - w * 0.1, y0 + th * 2.6); c.fill(); // eroded riser
  root(c, p, [[x0 - w * 0.25, y0 + th * 0.6], [x0, y0 + th * 0.45], [x, gy(x) + th * 0.5], [x1, y1 + th * 0.5], [x1 + w * 0.3, y1 + th * 0.9]], th, th * 0.6, (seed % 2 ? BARK : BARK2)(p), seed);
  if (lit(p)) { c.fillStyle = "rgba(130,150,74,0.7)"; for (let i = 0; i < 8; i++) { const mx = lerp(x0, x1, hash(seed + i * 1.7)); c.beginPath(); c.ellipse(mx, gy(mx) + th * 0.9, 4 + th * 0.1, 2.5, 0, 0, TAU); c.fill(); } }
}
function climbFar(k: C2, p: Pal) {
  const g = k.createLinearGradient(0, -400, 0, 1800); g.addColorStop(0, pc(p, "#9aa08a", "#0a1222")); g.addColorStop(1, pc(p, "#7a7e62", "#081020")); k.fillStyle = g; k.fillRect(-500, -500, 2600, 2400);
  forestRows(k, p, -500, 2100, 1500, -500, 71, 2);
  for (let i = 0; i < 14; i++) rattan(k, p, -450 + hash(i * 2.3) * 2500, 300 + hash(i * 4.1) * 900, 220 + 140 * hash(i), hash(i * 7) > 0.5 ? -0.5 : Math.PI + 0.5, 0, pc(p, "#6a7450", "#0a1424"));
}
function climbMid(k: C2, p: Pal) {
  // big trunks at mid depth with buttresses, strangler roots, bracket fungi, epiphytes, lianas
  for (let i = 0; i < 7; i++) { const x = -300 + i * 420 + 90 * hash(i * 3.1), yb = 1250 - 0.18 * (x - 640); trunk(k, p, x, yb, 110 + 70 * hash(i), -600, 200 + i, i % 2 ? BARK(p) : BARK2(p), 0.6);
    bracket(k, p, x + 50, yb - 400 - 200 * hash(i * 2), 46, 3, 1); fern(k, p, x - 30, yb - 700, 160, -2.4, 0, LEAF(p), 2); fern(k, p, x + 30, yb - 700, 150, -0.7, 0, LEAF2(p), 2); }
  for (let i = 0; i < 6; i++) liana(k, p, [-400 + i * 450, -500], [-100 + i * 450, 200 + 200 * hash(i)], 200, 6, pc(p, "#6a5a40", "#060b16"), 8, 50 + i);
  for (let i = 0; i < 5; i++) pitcher(k, p, -200 + i * 520 + 60 * hash(i), 520 + 80 * hash(i * 3), 40, 0.1);
}
function climbTrail(k: C2, p: Pal) {
  // the sloped ground below the trail line, litter, rope handrail on the far side, wooden steps at the steepest part, boulders, ferns, ginger, pandan
  const x0 = -500, x1 = 2700;
  k.fillStyle = SOIL(p); k.beginPath(); k.moveTo(x0, cGY(x0) - 30); for (let x = x0; x <= x1; x += 40) k.lineTo(x, cGY(x) - 18 * Math.sin(x * 0.01) - 30); k.lineTo(x1, 2200); k.lineTo(x0, 2200); k.closePath(); k.fill();
  k.fillStyle = MUD(p); k.beginPath(); k.moveTo(x0, cGY(x0) - 6); for (let x = x0; x <= x1; x += 40) k.lineTo(x, cGY(x) - 4); for (let x = x1; x >= x0; x -= 40) k.lineTo(x, cGY(x) + 70); k.closePath(); k.fill(); // the trodden trail band
  for (let i = 0; i < 520; i++) { const x = x0 + hash(i * 2.7) * (x1 - x0), dy = Math.pow(hash(i * 5.1), 1.2) * 800 + 50; litter(k, p, x, x + 1, cGY(x) + dy, cGY(x) + dy + 1, 1, i, 0.8 + dy / 600); }
  // rope handrail: posts behind the trail with a sagging rope
  const posts: P2[] = []; for (let x = -400; x < 2700; x += 330) { const y = cGY(x) - 40; posts.push([x, y - 150]); k.fillStyle = pc(p, "#7a6448", "#0a1020"); k.fillRect(x - 6, y - 150, 12, 160); if (lit(p)) { k.strokeStyle = p.ink; k.lineWidth = 1.4; k.strokeRect(x - 6, y - 150, 12, 160); } }
  k.strokeStyle = pc(p, "#c8b088", "#18223a"); k.lineWidth = 4; for (let i = 0; i < posts.length - 1; i++) { const a = posts[i], b = posts[i + 1]; k.beginPath(); k.moveTo(a[0], a[1] + 6); k.quadraticCurveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 40, b[0], b[1] + 6); k.stroke(); }
  // boulders + ferns + ginger + pandan along both edges
  for (let i = 0; i < 9; i++) { const x = -350 + i * 360 + 100 * hash(i), y = cGY(x) - 30; rock(k, p, x, y, 120 + 60 * hash(i * 2), 70 + 30 * hash(i * 3), 300 + i, 0.8); }
  for (let i = 0; i < 16; i++) { const x = -450 + i * 200 + 60 * hash(i * 4.7), y = cGY(x) - 40; if (i % 3 === 0) ginger(k, p, x, y, 230, i, 0, i % 2 === 0); else fern(k, p, x, y, 200 + 60 * hash(i), -Math.PI / 2 + (hash(i * 9) - 0.5) * 1.4, 0, i % 2 ? LEAF(p) : LEAF2(p), 2.4); }
  for (let i = 0; i < 8; i++) { const x = -400 + i * 420 + 130 * hash(i * 6.1), y = cGY(x) + 420 + 200 * hash(i); pandan(k, p, x, y, 200, i, 0); }
  // a fallen log with mushrooms below the trail + moss; the trail's wooden plank steps (old, nailed) near the far end
  { const x = 300, y = cGY(300) + 300; k.fillStyle = BARK2(p); k.beginPath(); k.moveTo(x - 260, y + 60); k.lineTo(x + 280, y - 70); k.lineTo(x + 290, y - 30); k.lineTo(x - 250, y + 100); k.fill(); mushrooms(k, p, x, y - 10, 20, 7, 12); }
  for (let i = 0; i < 6; i++) { const x = 1700 + i * 70, y = cGY(x); k.fillStyle = pc(p, "#9a7a52", "#0d1424"); k.fillRect(x - 30, y - 2, 64, 12); if (lit(p)) { k.strokeStyle = p.ink; k.lineWidth = 1.2; k.strokeRect(x - 30, y - 2, 64, 12); k.fillStyle = "#3a3a3a"; k.fillRect(x - 24, y + 2, 3, 3); k.fillRect(x + 26, y + 2, 3, 3); } }
  // a small stream below the trail with stones (runs down the slope)
  k.fillStyle = pc(p, "#8a96a0", "#122038"); k.beginPath(); for (let x = x0; x <= x1; x += 40) k.lineTo(x, cGY(x) + 560 + 30 * Math.sin(x * 0.006)); for (let x = x1; x >= x0; x -= 40) k.lineTo(x, cGY(x) + 620 + 30 * Math.sin(x * 0.006)); k.closePath(); k.fill();
  for (let i = 0; i < 70; i++) { const x = x0 + hash(i * 3.9) * (x1 - x0), y = cGY(x) + 560 + 30 * Math.sin(x * 0.006) + hash(i * 1.3) * 60; rock(k, p, x, y + 10, 30 + 40 * hash(i), 14 + 14 * hash(i * 2), 900 + i, 0.4); }
  // the root steps exactly under Stanley's footprints (feet never slide)
  cFeet().forEach((g, i) => rootStep(k, p, CX0 + g + 0.04 * CH, cGY, 0.2 * CH, 0.035 * CH, 400 + i));
}
function closeGround(c: C2, p: Pal, t: number, panX: number, panY: number) {
  // big roots under the shoes (live: world scrolls under the follow), moss, a leech, a trickle, litter
  const gy = (x: number) => cGY2(x), xa = panX - 200, xb = panX + 1300;
  c.fillStyle = SOIL(p); c.beginPath(); c.moveTo(xa, gy(xa)); c.lineTo(xb, gy(xb)); c.lineTo(xb, gy(xb) + 1600); c.lineTo(xa, gy(xa) + 1600); c.fill();
  c.fillStyle = MUD(p); c.beginPath(); c.moveTo(xa, gy(xa) - 4); c.lineTo(xb, gy(xb) - 4); c.lineTo(xb, gy(xb) + 260); c.lineTo(xa, gy(xa) + 260); c.fill();
  const x0 = Math.floor(xa / 90) * 90; for (let x = x0; x < xb; x += 90) { const h1 = hash(Math.round(x / 90) * 1.7); litter(c, p, x, x + 90, gy(x) + 30 + 40 * h1, gy(x) + 600, 6, Math.round(x / 90), 2.6); }
  cFeet2().forEach((g, i) => { const xc = g + 0.04 * HBIG; if (xc < xa - 300 || xc > xb + 300) return; rootStep(c, p, xc, gy, 0.22 * HBIG, 0.04 * HBIG, 600 + i);
    const mx = xc + 0.06 * HBIG; c.fillStyle = MOSS(p); c.beginPath(); c.ellipse(mx, gy(mx) + 0.06 * HBIG, 40, 12, -CS2, 0, TAU); c.fill(); });
  // water trickle running down between the roots (dashes flowing)
  c.strokeStyle = pc(p, "rgba(220,230,232,0.7)", "rgba(110,140,190,0.45)"); c.lineWidth = 3; c.setLineDash([18, 22]); c.lineDashOffset = -t * 60; c.beginPath(); for (let x = xa; x < xb; x += 40) { const y = gy(x) + 150 + 20 * Math.sin(x * 0.01); if (x === xa) c.moveTo(x, y); else c.lineTo(x, y); } c.stroke(); c.setLineDash([]);
  // seedling, mushrooms, a leech inching on the near root, ants, a dropped orange tape tail
  for (let kk = Math.floor(xa / 420); kk <= Math.ceil(xb / 420); kk++) { const xw = kk * 420 + 200 * hash(kk * 1.3); mushrooms(c, p, xw, gy(xw) + 110 + 40 * hash(kk), 24, 4, kk * 5); }
  leech(c, p, panX + 760, gy(panX + 760) + 60, 40, t, 0.4, -CS2);
  for (let i = 0; i < 12; i++) { const q = ((t * 0.05 + i / 12) % 1), ax = panX + 120 + q * 500; c.fillStyle = pc(p, "#1a120c", "#03050a"); c.fillRect(ax, gy(ax) + 200 - q * 12, 5, 3); }
}
function climbShot(): Shot {
  return {
    name: "climb", a: CA, b: CB, dust: 0.45,
    draw: (c, p, u, t, L) => {
      const br = breeze(t), ph = cPh(t);
      if (!cClose(t)) {
        const wx = cWX(t), gy = cGY(wx), panX = wx - CX0, panY = gy - CY0;
        const lay = (d: number, f: number) => { L(d); c.translate(-panX * f, -panY * f); };
        lay(0.4, 0.35); cached(c, p, "h8_cl_far", -500, -500, 2600, 2400, 0.4, (k) => climbFar(k, p));
        fogBand(c, p, 900 + panY * 0.35, 160, lit(p) ? 0.3 : 0.32, t, 4, -500 + panX * 0.35, 1600 + panX * 0.35);
        lay(0.7, 0.65); cached(c, p, "h8_cl_mid", -500, -600, 3000, 2000, 0.45, (k) => climbMid(k, p));
        // squirrel up a mid trunk, a hornbill far, cicada, hanging vines swaying
        squirrel(c, p, -300 + 420 * 2 + 90 * hash(6.2) + 40, 700 - (t - CA) * 30, 28, t, 1);
        for (let i = 0; i < 4; i++) hangVine(c, p, -200 + i * 600, -500, 900, 0.5 * Math.sin(t * 0.5 + i) * br, pc(p, "#5a4c36", "#050a14"), 10 + i);
        cicada(c, p, 260 + 420 + 40, 760, 22, -0.1, Math.pow(pos(Math.sin(t * 8)), 2));
        lay(1, 1); cached(c, p, "h8_cl_trail", -500, 200, 3200, 2000, 0.5, (k) => climbTrail(k, p));
        // flagging tapes tied on twigs at the trail edge (flutter), butterflies, a leech on a ginger leaf, falling leaves
        for (const [x, col] of [[880, PINK], [1520, ORANGE], [2150, PINK]] as [number, (p: Pal) => string][]) { const y = cGY(x) - 260; c.strokeStyle = pc(p, "#6a5a40", "#060b16"); c.lineWidth = 3; c.beginPath(); c.moveTo(x - 10, y + 220); c.quadraticCurveTo(x - 20, y + 100, x, y - 20); c.stroke(); ribbon(c, p, x - 4, y + 30, 64, t, x, col(p), 0.8 * br); }
        butterfly(c, p, wx + 260 + 60 * Math.sin(t * 0.6), gy - 380 + 30 * Math.sin(t * 1.1), 11, t * 8, 0.3 * Math.sin(t), pc(p, "#e8c050", "#1a2440"));
        butterfly(c, p, wx - 300 + 40 * Math.sin(t * 0.8 + 1), gy - 200 + 20 * Math.sin(t * 1.3), 9, t * 9 + 1, 0.2, pc(p, "#7aa0c8", "#1a2440"));
        leech(c, p, 1240, cGY(1240) - 120, 16, t, 0.1, -0.4);
        for (let i = 0; i < 5; i++) { const q = ((t - CA) * 0.18 + i * 0.2) % 1, lx = wx - 400 + i * 220 + 40 * Math.sin(q * 6 + i), ly = gy - 900 + q * 900; leaf(c, p, lx, ly, 16, q * 8 + i, 0.35, pc(p, "#b08a50", "#0e1628"), false); }
        web(c, p, 980, cGY(980) - 330, 54, t, 9);
        for (let i = 0; i < 26; i++) { const x = panX - 200 + ((i * 97 + t * 60) % 1500), y = cGY(x) + 575 + 30 * Math.sin(x * 0.006) + 8 * (i % 5), g = 0.4 + 0.6 * Math.pow(pos(Math.sin(t * 2 + i)), 2); c.fillStyle = pc(p, `rgba(255,252,236,${0.6 * g})`, `rgba(140,170,220,${0.4 * g})`); c.fillRect(x, y, 14 + 10 * g, 2); } // stream glints flowing
        // STANLEY (foot-locked on the root steps, sheared to the slope)
        { groundShadow(c, p, wx + 0.05 * CH, gy + 4, 0.2 * CH, 0.025 * CH, 0.45);
          c.save(); c.translate(wx, gy); c.transform(1, -CS, 0, 1, 0, 0); c.translate(-wx, -gy);
          stanley(c, p, wx, gy, CH, p.fig, { dir: 1, walk: ph, stride: C_STR, lean: 0.16, head: -0.05, idle: { t, seed: 3, amount: 0.4 } }, { t, act: "hike", pack: true, seed: 3 });
          c.restore(); }
        lay(1.4, 1.35); for (let kk = Math.floor((panX * 1.35 - 300) / 360); kk <= Math.ceil((panX * 1.35 + 1400) / 360); kk++) { const x = kk * 360 + 80 * hash(kk), y = 1820 - CS * (x - CX0); fern(c, p, x, y, 300, -Math.PI / 2 + (kk % 2 ? 0.6 : -0.6), 0.4 * Math.sin(t * 0.6 + kk) * br, LEAF2(p), 3); }
        fg(c, p, L, () => { fern(c, p, -60, 160, 400, 0.5, 0.5 * Math.sin(t * 0.6) * br, p.fig, 6); c.fillRect(1050, -100, 40, 1300); }, 8);
        return;
      }
      // CLOSE: the shoes on the roots (follow; the world scrolls under him)
      const wx = cWX2(t), gy = cGY2(wx), panX = wx - CX2, panY = gy - CY2;
      L(0.5); cachedBlur(c, p, "h8_cl_cback", -250, -250, 1580, 1500, 0.35, 10, (k) => { const g = k.createLinearGradient(0, -250, 0, 1250); g.addColorStop(0, pc(p, "#9aa08a", "#0a1222")); g.addColorStop(1, pc(p, "#6a6e52", "#081020")); k.fillStyle = g; k.fillRect(-250, -250, 1580, 1500); forestRows(k, p, -250, 1330, 1250, -250, 81, 2); });
      { c.save(); c.translate(-((panX * 0.3) % 400), 0); for (let i = -1; i < 5; i++) { c.fillStyle = pc(p, "rgba(240,236,200,0.22)", "rgba(80,100,140,0.18)"); c.beginPath(); c.arc(i * 400 + 120, 300 + 200 * hash(i + 9), 40 + 20 * hash(i), 0, TAU); c.fill(); } c.restore(); } // bokeh sunflecks drifting with the follow
      L(1); c.save(); c.translate(-panX, -panY); closeGround(c, p, t, panX, panY);
      stanley(c, p, wx, gy, HBIG, p.fig, { dir: 1, walk: ph, stride: C_STR, lean: 0.16, idle: { t, seed: 3, amount: 0.4 } }, { t, act: "hike", pack: true, seed: 3 });
      // mud flecks flicked up behind the lifting foot (eased, deterministic), a dropped orange tape tail by the root
      { const tx = Math.floor((panX + 900) / 1400) * 1400 + 300; ribbon(c, p, tx, cGY2(tx) + 60, 50, t, 4, ORANGE(p), 0.4); }
      c.restore();
      L(1); fogBand(c, p, 900, 60, lit(p) ? 0.12 : 0.16, t, 13);
      fg(c, p, L, () => { fern(c, p, 1150, 300, 420, Math.PI * 0.8, 0.5 * Math.sin(t * 0.7) * br, p.fig, 6); }, 9);
    },
    lights: (u, t) => {
      if (!cClose(t)) {
        const panX = cWX(t) - CX0, ls: Light[] = [{ k: "spot", x: 600, y: 700, r: 1100, i: 0.3, col: JUNGLE }, { k: "spot", x: 640, y: 1300, r: 800, i: 0.2, col: JUNGLE }];
        for (let i = 0; i < 4; i++) { const ax = 300 + i * 650 - panX * 0.8, g = 0.6 + 0.4 * Math.sin(t * 0.4 + i); if (ax < -500 || ax > 1600) continue; ls.push({ k: "cone", ox: ax + 380, oy: -250, tx: ax, ty: 1150, w: 120, r: 220, i: 0.55 * g, col: NOON_L, beam: 0.6 }); }
        ls.push({ k: "spot", x: 640, y: 1090 - 0.6 * CH, r: 0.5 * CH, i: 0.35, col: NOON_L }, { k: "spot", x: 520, y: 1520, r: 820, i: 0.3, col: JUNGLE });
        return ls;
      }
      return [{ k: "spot", x: 540, y: 800, r: 1000, i: 0.35, col: JUNGLE }, { k: "cone", ox: 900, oy: -300, tx: 560, ty: 1020, w: 260, r: 380, i: 0.65, col: NOON_L, beam: 0.5 }, { k: "spot", x: 540, y: 1400, r: 700, i: 0.15, col: JUNGLE }];
    },
    amb: (u, t) => (cClose(t) ? 0.2 : 0.18),
    cam: (u, t) => (cClose(t) ? { z: move(t, MENDAKI, CB, 1.06, 1.1), cx: 540, cy: 960, rot: 0 } : { z: move(t, CA, MENDAKI, 1.05, 1.09), cx: 560, cy: 900, rot: 0 }),
  };
}
const NOON_L: RGB = [255, 244, 214];

// ================================================================== 4 PHONE: close on his hands + phone (update sent), screen glow on his face/cap → "nosignal" → the empty trail swallows the light
const [PA, PB] = SHOT_RANGE("phone"), UPDATE = CUE("update"), SENYAP = CUE("senyap");
const P_WIDE = SENYAP + 0.34;
const pSeg = (t: number) => (t < SENYAP ? 0 : t < P_WIDE ? 1 : 2);
const PHC: P2 = [470, 880], PHS = 430;
const STAN_LOOK = { hairStyle: "cap" as const, line: "#d8c8a8", hairFill: undefined as string | undefined };
function phoneBack(k: C2, p: Pal) {
  const g = k.createLinearGradient(0, -250, 0, 2100); g.addColorStop(0, pc(p, "#a8b094", "#0a1222")); g.addColorStop(1, pc(p, "#6e7456", "#060c1a")); k.fillStyle = g; k.fillRect(-250, -250, 1580, 2350);
  forestRows(k, p, -250, 1330, 1500, -260, 91, 2);
  for (let i = 0; i < 18; i++) fern(k, p, -200 + hash(i * 3.3) * 1500, 600 + hash(i * 1.9) * 1100, 260, -Math.PI / 2 + (hash(i) - 0.5) * 2, 0, i % 2 ? LEAF(p) : LEAF2(p), 3);
  for (let i = 0; i < 30; i++) { k.fillStyle = pc(p, "rgba(255,250,220,0.35)", "rgba(90,110,150,0.2)"); k.beginPath(); k.arc(-200 + hash(i * 7.3) * 1500, -100 + hash(i * 2.1) * 1400, 20 + 40 * hash(i * 4), 0, TAU); k.fill(); }
}
/** his near shoulder + chest (quick-dry shirt) with the pack straps, sternum strap, buckle, carabiner; forearms to the phone */
function phoneBody(c: C2, p: Pal, t: number) {
  const br = 6 * Math.sin(((t - PA) / 3.2) * TAU); // breathing
  const shirt = pc(p, "#6c7e94", "#0e1830"), shirt2 = pc(p, "#56677c", "#0a1226"), strap = pc(p, "#2a2c30", "#04070e");
  c.fillStyle = shirt; c.beginPath(); c.moveTo(600, -120); c.lineTo(1200, -120); c.lineTo(1200, 900); c.lineTo(1200, 2100); c.lineTo(520, 2100); c.quadraticCurveTo(540, 600, 600, -120); c.fill();
  if (lit(p)) { c.strokeStyle = "rgba(30,34,44,0.45)"; c.lineWidth = 1.4; for (let i = 0; i < 9; i++) { c.beginPath(); c.moveTo(700 + i * 50, 700 + br); c.quadraticCurveTo(690 + i * 52, 1100, 720 + i * 46, 1700); c.stroke(); } // fabric folds
    c.fillStyle = "rgba(30,40,56,0.25)"; c.beginPath(); c.ellipse(860, 900 + br, 90, 140, 0.2, 0, TAU); c.fill(); } // sweat patch
  c.fillStyle = shirt2; c.beginPath(); c.moveTo(640, 150 + br); c.quadraticCurveTo(760, 260 + br, 900, 170 + br); c.lineTo(890, 140 + br); c.quadraticCurveTo(760, 220 + br, 660, 130 + br); c.fill(); // collar (V of the neck below the brim)
  // shoulder strap (padded, ladder webbing), sternum strap with a buckle, a carabiner + whistle
  c.fillStyle = strap; c.beginPath(); c.moveTo(900, -120); c.quadraticCurveTo(820, 900, 760, 1700); c.lineTo(860, 1700); c.quadraticCurveTo(930, 900, 1000, -120); c.fill();
  if (lit(p)) { c.strokeStyle = "rgba(160,160,150,0.5)"; c.lineWidth = 1; for (let i = 0; i < 16; i++) { const y = 700 + i * 60; c.beginPath(); c.moveTo(800 + (1700 - y) * 0.02, y); c.lineTo(880 + (1700 - y) * 0.06, y); c.stroke(); } }
  c.fillStyle = strap; c.fillRect(640, 1010 + br * 0.6, 200, 18); c.fillStyle = pc(p, "#c8b070", "#1a2440"); c.fillRect(700, 1004 + br * 0.6, 40, 30); c.fillStyle = strap; c.fillRect(708, 1012 + br * 0.6, 24, 14);
  { const sx = 860, sy = 1120 + br * 0.5, sway = 0.12 * Math.sin(t * 1.3); c.save(); c.translate(sx, sy); c.rotate(sway); c.strokeStyle = pc(p, "#d8d0c0", "#2a3858"); c.lineWidth = 5; c.beginPath(); c.ellipse(0, 24, 10, 22, 0, 0, TAU); c.stroke(); c.fillStyle = pc(p, "#e8a040", "#2a2230"); c.fillRect(-6, 48, 12, 34); c.restore(); }
}
function phoneTrail(k: C2, p: Pal) {
  // the empty trail winding up to a bend behind a buttress tree; rope rail; roots; forest walls
  const g = k.createLinearGradient(0, -250, 0, 2100); g.addColorStop(0, pc(p, "#8a9078", "#0a1222")); g.addColorStop(1, pc(p, "#5a5c44", "#050a16")); k.fillStyle = g; k.fillRect(-250, -250, 1580, 2350);
  forestRows(k, p, -250, 1330, 860, -260, 101, 3);
  k.fillStyle = MUD(p); k.beginPath(); k.moveTo(380, 2100); k.bezierCurveTo(460, 1500, 760, 1200, 620, 980); k.quadraticCurveTo(600, 860, 720, 800); k.lineTo(760, 806); k.quadraticCurveTo(660, 880, 700, 990); k.bezierCurveTo(860, 1240, 700, 1600, 820, 2100); k.closePath(); k.fill();
  k.fillStyle = SOIL(p); k.fillRect(-250, 1900, 1580, 200);
  litter(k, p, -250, 1330, 820, 2100, 600, 111, 1.4);
  for (let i = 0; i < 8; i++) { const y = 990 + i * 120 + 40 * hash(i * 2.1), x = 560 + 140 * Math.sin(i * 0.8) + 60 * (hash(i) - 0.5), a = (hash(i * 3.3) - 0.5) * 0.5, l0 = 120 + 100 * hash(i * 4.1), l1 = 140 + 120 * hash(i * 5.7), w = 14 + i * 3 + 8 * hash(i);
    root(k, p, [[x - l0, y + 10 - a * l0 + 12 * hash(i + 1)], [x - l0 * 0.4, y - 8 - a * l0 * 0.4], [x + l1 * 0.3, y + 6 + a * l1 * 0.3], [x + l1 * 0.7, y - 6 + a * l1 * 0.7], [x + l1, y + 14 + a * l1]], w, w * 0.4, i % 2 ? BARK(p) : BARK2(p), 700 + i);
    if (i % 3 === 1) root(k, p, [[x + 20, y + 4], [x + 90, y + 40], [x + 170, y + 60 + 30 * hash(i)]], w * 0.6, w * 0.25, BARK2(p), 730 + i); }
  trunk(k, p, 860, 830, 230, -300, 120, BARK2(p), 0.9);
  trunk(k, p, 140, 1100, 160, -300, 121, BARK(p), 0.7);
  for (let i = 0; i < 10; i++) fern(k, p, i < 5 ? 150 + i * 40 : 900 + (i - 5) * 50, 1250 + (i % 5) * 120, 260, i < 5 ? -0.8 : Math.PI + 0.8, 0, i % 2 ? LEAF(p) : LEAF2(p), 3);
  for (let i = 0; i < 4; i++) ginger(k, p, 240 + i * 220 * (i % 2 ? 3 : 1) % 1100, 1500 + i * 60, 200, i, 0, i === 1);
  bracket(k, p, 960, 600, 60, 3, 1); pitcher(k, p, 760, 520, 44, 0.1); pitcher(k, p, 800, 480, 34, -0.1);
}
function phoneShot(): Shot {
  return {
    name: "phone", a: PA, b: PB, dust: 0.35,
    draw: (c, p, u, t, L) => {
      const seg = pSeg(t), br = breeze(t);
      if (seg < 2) {
        L(0.5); cachedBlur(c, p, "h8_ph_back", -250, -250, 1580, 2350, 0.3, 14, (k) => phoneBack(k, p));
        for (let i = 0; i < 6; i++) { const x = 100 + i * 190 + 30 * Math.sin(t * 0.3 + i), y = 300 + 220 * hash(i * 2.2) + 20 * Math.sin(t * 0.4 + i); c.fillStyle = pc(p, "rgba(255,250,220,0.28)", "rgba(90,110,150,0.16)"); c.beginPath(); c.arc(x, y, 30 + 18 * hash(i), 0, TAU); c.fill(); } // drifting sun bokeh
        butterfly(c, p, 200 + 600 * ((t - PA) / 3.4), 420 + 40 * Math.sin(t * 1.4), 14, t * 8, 0.2, pc(p, "#d8b050", "#1a2440"));
        if (seg === 0) {
          L(0.85); phoneBody(c, p, t);
          // no face (tight on chest + phone): only his cap brim peeking in at the top edge, its underside lit by the screen; a sweat drop falls from it
          { const bob = 4 * Math.sin(((t - PA) / 3.2) * TAU); c.fillStyle = pc(p, "#2a3040", "#05080f"); c.beginPath(); c.moveTo(430, -120); c.lineTo(1180, -120); c.lineTo(1180, 40 + bob); c.quadraticCurveTo(820, 150 + bob, 470, 95 + bob); c.quadraticCurveTo(420, 40 + bob, 430, -120); c.fill();
            if (lit(p)) { c.strokeStyle = "rgba(220,226,236,0.55)"; c.lineWidth = 2; c.beginPath(); c.moveTo(1180, 30 + bob); c.quadraticCurveTo(820, 138 + bob, 476, 84 + bob); c.stroke(); c.setLineDash([6, 7]); c.strokeStyle = "rgba(200,206,214,0.4)"; c.beginPath(); c.moveTo(1180, 14 + bob); c.quadraticCurveTo(820, 118 + bob, 500, 70 + bob); c.stroke(); c.setLineDash([]); }
            const ug = c.createLinearGradient(0, 150 + bob, 0, 40 + bob); ug.addColorStop(0, `rgba(170,205,255,${lit(p) ? 0.5 : 0.25})`); ug.addColorStop(1, "rgba(170,205,255,0)"); c.fillStyle = ug; c.beginPath(); c.moveTo(1180, 40 + bob); c.quadraticCurveTo(820, 150 + bob, 470, 95 + bob); c.quadraticCurveTo(820, 110 + bob, 1180, 10 + bob); c.fill(); // screen glow on the brim underside
            const sq = ((t - PA) * 0.35) % 1; c.fillStyle = pc(p, "rgba(255,255,250,0.85)", "rgba(150,180,230,0.5)"); c.beginPath(); c.ellipse(760, 128 + bob + sq * sq * 700, 4, 7, 0, 0, TAU); c.fill(); }
          L(1); const taps = [UPDATE - 0.9, UPDATE - 0.55, UPDATE - 0.18];
          phoneHands(c, p, PHC[0], PHC[1], PHS, { t, screen: "sent", glow: 0.95, taps, tilt: -0.06 + 0.02 * Math.sin(t * 0.6), seed: 3 });
          // a mosquito circling then landing on the wrist; signal: a faint 'sent' tick glow pulse after the send
          { const land = sst(UPDATE + 0.4, UPDATE + 1.1, t), a = t * 3.1, mx = lerp(PHC[0] + 220 + 60 * Math.cos(a), PHC[0] - 40, land), my = lerp(PHC[1] + 120 + 40 * Math.sin(a * 1.3), PHC[1] + PHS * 0.62, land); moth(c, p, mx, my, 5, land > 0.95 ? 0.2 : 0.5 + 0.5 * Math.sin(t * 40), 0.3); c.strokeStyle = pc(p, "#2a1e14", "#03050a"); c.lineWidth = 1; c.beginPath(); c.moveTo(mx, my); c.lineTo(mx - 4, my + 8); c.moveTo(mx, my); c.lineTo(mx + 4, my + 8); c.stroke(); }
          if (t > UPDATE) glowDot(c, PHC[0] + PHS * 0.12, PHC[1] + PHS * 0.1, 90, 0.25 * (1 - sst(UPDATE, UPDATE + 0.8, t)), "190,220,255");
          fg(c, p, L, () => { fern(c, p, -80, 1500, 420, -0.6, 0.5 * Math.sin(t * 0.6) * br, p.fig, 6); }, 9);
        } else {
          L(1); phoneHands(c, p, 540, 790, 580, { t, screen: "nosignal", glow: 0.9, tilt: 0.02, seed: 3 });
        }
        return;
      }
      // seg 2: the empty trail, the forest swallows the light; the ferns at the bend still settling where he passed
      L(0.8); cached(c, p, "h8_ph_trail", -250, -250, 1580, 2350, 0.5, (k) => phoneTrail(k, p));
      { const k = 1 - sst(P_WIDE, PB, t), sw2 = 0.8 * Math.exp(-(t - P_WIDE) * 1.5) * Math.sin((t - P_WIDE) * 7); fern(c, p, 780, 820, 200, -Math.PI / 2 - 0.5 + 0.3 * sw2, sw2, LEAF(p), 2); fern(c, p, 770, 830, 180, -Math.PI / 2 + 0.6 + 0.2 * sw2, sw2, LEAF2(p), 2); void k; }
      ribbon(c, p, 690, 700, 60, t, 7, PINK(p), 0.6 * br); { c.strokeStyle = pc(p, "#6a5a40", "#060b16"); c.lineWidth = 3; c.beginPath(); c.moveTo(640, 820); c.quadraticCurveTo(660, 760, 692, 698); c.stroke(); }
      fogBand(c, p, 860, 120, lit(p) ? 0.4 : 0.42, t, 6);
      for (let i = 0; i < 3; i++) { const q = ((t - P_WIDE) * 0.4 + i * 0.33) % 1; leaf(c, p, 300 + i * 260 + 30 * Math.sin(q * 5), 300 + q * 700, 14, q * 6, 0.35, pc(p, "#b08a50", "#0e1628"), false); }
      fg(c, p, L, () => { c.fillRect(-40, -100, 60, 2200); fern(c, p, 1140, 1600, 400, Math.PI + 0.7, 0.5 * Math.sin(t * 0.6) * br, p.fig, 6); }, 8);
    },
    lights: (u, t) => {
      const seg = pSeg(t);
      if (seg === 0) { const tapG = 0.08 * Math.max(...[UPDATE - 0.9, UPDATE - 0.55, UPDATE - 0.18].map((a) => Math.exp(-Math.pow((t - a) / 0.08, 2))));
        return [{ k: "spot", x: PHC[0], y: PHC[1], r: 520, i: 0.75 + tapG, col: PHONE }, { k: "spot", x: 760, y: 140, r: 380, i: 0.5, col: PHONE }, { k: "spot", x: 540, y: 300, r: 900, i: 0.25, col: JUNGLE }, { k: "cone", ox: 1100, oy: -300, tx: 820, ty: 900, w: 200, r: 300, i: 0.3, col: NOON_L, beam: 0.4 }]; }
      if (seg === 1) return [{ k: "spot", x: 540, y: 840, r: 700, i: 0.85, col: PHONE }, { k: "spot", x: 540, y: 400, r: 800, i: 0.15, col: JUNGLE }];
      const fade = 1 - sst(P_WIDE, PB, t) * 0.75;
      return [{ k: "spot", x: 600, y: 900, r: 1000, i: 0.32 * fade, col: JUNGLE }, { k: "cone", ox: 1000, oy: -300, tx: 700, ty: 860, w: 160, r: 260, i: 0.5 * fade, col: NOON_L, beam: 0.6 * fade }, { k: "spot", x: 600, y: 1500, r: 800, i: 0.18 * fade, col: JUNGLE }];
    },
    amb: (u, t) => (pSeg(t) === 2 ? 0.16 * (1 - 0.6 * sst(P_WIDE, PB, t)) : 0.1),
    cam: (u, t) => { const s = pSeg(t); if (s === 0) return { z: move(t, PA, SENYAP, 1.06, 1.12), cx: 560, cy: move(t, PA, SENYAP, 900, 880), rot: 0 }; if (s === 1) return { z: move(t, SENYAP, P_WIDE, 1.08, 1.12), cx: 540, cy: 860, rot: 0 }; return { z: move(t, P_WIDE, PB, 1.1, 1.06), cx: 560, cy: 900, rot: 0 }; },
  };
}

// ================================================================== 5 CAR: friends find his car at the foot of the mountain (night) → [operasi] the SAR command post, Bomba truck beacon, villagers walking to the trail
const [KA, KB] = SHOT_RANGE("car"), KAWAN = CUE("kawan"), KERETA = CUE("kereta"), OPERASI = CUE("operasi");
const KJ: Pj = { f: 1150, hy: 520, hc: 1.5, cx: 540 };
const KJ2: Pj = { f: 1150, hy: 560, hc: 1.5, cx: 540 };
const kSeg = (t: number) => (t < OPERASI ? 0 : 1);
const walkM = (t: number, t0: number) => { const a = walkPhase(t0) ?? 0, b = walkPhase(t); return b === null ? 0 : walkDistance(Math.max(0, b - a), 1.7, { stride: 0.85 }); };
const FR_A = { Z: 3.2, X0: -1.3 }, FR_B = { Z: 3.7, X: 1.15 }, CAR = { Z: 4.7, X: 0.15 };
const WALK0 = 18.03;
const frA_X = (t: number) => FR_A.X0 + walkM(t, WALK0);
const sweep = (t: number, i: number) => (t < KERETA ? 0.5 * Math.sin(t * 0.9 + i * 2) : 0);
function carPark(k: C2, p: Pal) {
  // night sky with the mountain mass, forest edge, a lamp post at the entrance, the gravel car park with ruts + puddles, kerb stones, a rubbish bin
  const g = k.createLinearGradient(0, -250, 0, 700); g.addColorStop(0, pc(p, "#2a3450", "#02040a")); g.addColorStop(1, pc(p, "#56607a", "#0c1428")); k.fillStyle = g; k.fillRect(-250, -250, 1580, 1000);
  for (let i = 0; i < 120; i++) { k.fillStyle = pc(p, "rgba(255,250,236,0.6)", "rgba(200,215,255,0.45)"); k.fillRect(-250 + hash(i * 3.3) * 1580, -250 + hash(i * 6.1) * 520, 1.6, 1.6); }
  const mf = pc(p, "#3a4436", "#04080f"); k.fillStyle = mf; k.beginPath(); k.moveTo(-250, 560); for (let x = -250; x <= 1330; x += 6) k.lineTo(x, 300 - 160 * Math.exp(-Math.pow((x - 700) / 260, 2)) + 0.0003 * Math.pow(x - 700, 2) + 6 * Math.sin(x * 0.05)); k.lineTo(1330, 560); k.fill(); crowns(k, -250, 1330, (x) => 300 - 160 * Math.exp(-Math.pow((x - 700) / 260, 2)) + 0.0003 * Math.pow(x - 700, 2) + 4, 7, 3, mf);
  forestRows(k, p, -250, 1330, 560, 100, 131, 2);
  const y0 = PJ(KJ, 0, 0, 30)[1]; const gg = k.createLinearGradient(0, y0, 0, 2030); gg.addColorStop(0, pc(p, "#8a8070", "#0c1222")); gg.addColorStop(1, pc(p, "#6a604e", "#060a14")); k.fillStyle = gg; k.fillRect(-250, y0, 1580, 2030 - y0);
  for (let i = 0; i < 1800; i++) { const Z = 2 + Math.pow(hash(i * 2.3), 1.5) * 26, X = -14 + hash(i * 4.7) * 28, [x, y] = PJ(KJ, X, 0, Z), s = SC(KJ, Z); k.fillStyle = lit(p) ? (hash(i * 3) > 0.5 ? "rgba(60,50,40,0.5)" : "rgba(240,230,210,0.45)") : "rgba(26,36,56,0.6)"; k.beginPath(); k.ellipse(x, y, 0.025 * s * (0.5 + hash(i)), 0.012 * s, 0, 0, TAU); k.fill(); } // gravel
  for (const X of [-0.6, 0.9]) { k.strokeStyle = pc(p, "rgba(70,60,46,0.5)", "rgba(4,8,16,0.5)"); k.lineWidth = 10; k.beginPath(); k.moveTo(...PJ(KJ, X - 2, 0, 2.2)); k.lineTo(...PJ(KJ, X + 0.6, 0, 26)); k.stroke(); } // tyre ruts
  for (const [X, Z, r] of [[-2.4, 3.6, 0.6], [2.2, 5.6, 0.5], [-0.6, 7.5, 0.7]] as [number, number, number][]) { const [x, y] = PJ(KJ, X, 0, Z), s = SC(KJ, Z); k.fillStyle = pc(p, "#9aa0b0", "#1a2440"); k.beginPath(); k.ellipse(x, y, r * s, r * s * 0.12, 0, 0, TAU); k.fill(); }
  for (let i = 0; i < 14; i++) { const [x, y] = PJ(KJ, -6 + i * 0.9, 0, 9), s = SC(KJ, 9); k.fillStyle = pc(p, "#c8c0a8", "#16203a"); k.fillRect(x, y - 0.12 * s, 0.6 * s, 0.12 * s); } // kerb stones at the forest edge
  { const [x, y] = PJ(KJ, -4.2, 0, 11), s = SC(KJ, 11); k.fillStyle = pc(p, "#3a3a3a", "#05080f"); k.fillRect(x - 0.05 * s, y - 5 * s, 0.1 * s, 5 * s); k.fillRect(x - 0.05 * s, y - 5 * s, 0.9 * s, 0.08 * s); k.fillStyle = pc(p, "#ffe0a0", "#6a5030"); k.beginPath(); k.ellipse(x + 0.8 * s, y - 4.9 * s, 0.18 * s, 0.06 * s, 0, 0, TAU); k.fill(); } // lamp post
  { const [x, y] = PJ(KJ, 3.4, 0, 8), s = SC(KJ, 8); k.fillStyle = pc(p, "#4a6a4a", "#08101e"); k.fillRect(x, y - 0.9 * s, 0.5 * s, 0.9 * s); k.fillStyle = pc(p, "#2a3a2a", "#04080f"); k.fillRect(x - 0.03 * s, y - 0.95 * s, 0.56 * s, 0.07 * s); } // bin
  // the start-of-trail opening at the right (dark gap in the forest, two posts)
  { const [x, y] = PJ(KJ, 4.5, 0, 12), s = SC(KJ, 12); const og = k.createRadialGradient(x, y - 1.0 * s, 0, x, y - 1.0 * s, 1.4 * s); og.addColorStop(0, pc(p, "rgba(20,26,20,0.75)", "rgba(1,2,5,0.7)")); og.addColorStop(1, "rgba(0,0,0,0)"); k.fillStyle = og; k.fillRect(x - 1.5 * s, y - 2.5 * s, 3 * s, 2.6 * s);
    k.fillStyle = pc(p, "#7a6448", "#0a1020"); for (let i = 0; i < 4; i++) k.fillRect(x - 0.6 * s + i * 0.05 * s, y - 0.1 * s - i * 0.18 * s, 1.2 * s - i * 0.1 * s, 0.06 * s); k.fillStyle = pc(p, "#8a7050", "#0a1020"); k.fillRect(x - 1.1 * s, y - 1.2 * s, 0.12 * s, 1.2 * s); k.fillRect(x + 1.0 * s, y - 1.2 * s, 0.12 * s, 1.2 * s); } // first log steps of the trail + posts
}
function sarPost(k: C2, p: Pal) {
  // SAR command post (Z 4-12): tent with table, map board, radios, generator, floodlight tripod, stretcher, ropes, cones, tape; the Bomba truck
  const g = k.createLinearGradient(0, -250, 0, 700); g.addColorStop(0, pc(p, "#2a3450", "#02040a")); g.addColorStop(1, pc(p, "#56607a", "#0c1428")); k.fillStyle = g; k.fillRect(-250, -250, 1580, 1000);
  const mf = pc(p, "#3a4436", "#04080f"); k.fillStyle = mf; k.beginPath(); k.moveTo(-250, 600); for (let x = -250; x <= 1330; x += 6) k.lineTo(x, 330 - 170 * Math.exp(-Math.pow((x - 420) / 240, 2)) + 0.0003 * Math.pow(x - 420, 2) + 6 * Math.sin(x * 0.05)); k.lineTo(1330, 600); k.fill();
  forestRows(k, p, -250, 1330, 610, 140, 141, 2);
  const y0 = PJ(KJ2, 0, 0, 30)[1]; k.fillStyle = pc(p, "#857b6a", "#0c1222"); k.fillRect(-250, y0, 1580, 2030 - y0);
  for (let i = 0; i < 1600; i++) { const Z = 2 + Math.pow(hash(i * 2.9), 1.5) * 26, X = -14 + hash(i * 4.1) * 28, [x, y] = PJ(KJ2, X, 0, Z), s = SC(KJ2, Z); k.fillStyle = lit(p) ? (hash(i * 3) > 0.5 ? "rgba(60,50,40,0.5)" : "rgba(240,230,210,0.45)") : "rgba(26,36,56,0.6)"; k.beginPath(); k.ellipse(x, y, 0.025 * s * (0.5 + hash(i)), 0.012 * s, 0, 0, TAU); k.fill(); }
  // Bomba truck (Z 10, right): red body, cab, ladder, roller shutters, reflective stripe, wheels
  { const Z = 10, s = SC(KJ2, Z), [x, y] = PJ(KJ2, 1.2, 0, Z), L = 8 * s, hgt = 3.0 * s; k.fillStyle = pc(p, "#b8402e", "#140e1c"); k.fillRect(x, y - hgt, L, hgt - 0.5 * s); k.fillStyle = pc(p, "#a83426", "#120c1a"); k.beginPath(); k.moveTo(x, y - 0.5 * s); k.lineTo(x, y - 2.6 * s); k.lineTo(x - 1.4 * s, y - 2.4 * s); k.lineTo(x - 1.8 * s, y - 1.4 * s); k.lineTo(x - 1.8 * s, y - 0.5 * s); k.fill();
    k.fillStyle = pc(p, "#2a3444", "#04070e"); k.beginPath(); k.moveTo(x - 0.15 * s, y - 2.45 * s); k.lineTo(x - 1.3 * s, y - 2.28 * s); k.lineTo(x - 1.62 * s, y - 1.5 * s); k.lineTo(x - 0.15 * s, y - 1.5 * s); k.fill(); // windscreen
    for (let i = 0; i < 4; i++) { k.fillStyle = pc(p, "#c8c0b0", "#1a2440"); k.fillRect(x + (0.4 + i * 1.85) * s, y - 2.6 * s, 1.6 * s, 1.7 * s); if (lit(p)) { k.strokeStyle = "rgba(60,56,50,0.5)"; k.lineWidth = 1; for (let j = 1; j < 10; j++) { k.beginPath(); k.moveTo(x + (0.4 + i * 1.85) * s, y - 2.6 * s + j * 0.17 * s); k.lineTo(x + (2.0 + i * 1.85) * s, y - 2.6 * s + j * 0.17 * s); k.stroke(); } } } // roller shutters
    k.fillStyle = pc(p, "#f0e8a0", "#3a4258"); k.fillRect(x - 1.8 * s, y - 0.85 * s, L + 1.8 * s, 0.12 * s); // reflective stripe
    k.strokeStyle = pc(p, "#c8c8c0", "#1a2440"); k.lineWidth = 0.06 * s; k.beginPath(); k.moveTo(x + 0.3 * s, y - hgt - 0.25 * s); k.lineTo(x + L - 0.3 * s, y - hgt - 0.25 * s); k.moveTo(x + 0.3 * s, y - hgt - 0.05 * s); k.lineTo(x + L - 0.3 * s, y - hgt - 0.05 * s); for (let i = 0; i < 18; i++) { k.moveTo(x + (0.4 + i * 0.42) * s, y - hgt - 0.25 * s); k.lineTo(x + (0.4 + i * 0.42) * s, y - hgt - 0.05 * s); } k.stroke(); // ladder
    k.fillStyle = pc(p, "#1a1a1e", "#020306"); for (const wx of [-0.9, 2.2, 6.6]) { k.beginPath(); k.arc(x + wx * s, y - 0.5 * s, 0.5 * s, 0, TAU); k.fill(); } k.fillStyle = pc(p, "#8a8a8a", "#1a2440"); for (const wx of [-0.9, 2.2, 6.6]) { k.beginPath(); k.arc(x + wx * s, y - 0.5 * s, 0.2 * s, 0, TAU); k.fill(); }
    k.fillStyle = pc(p, "#3a3a40", "#05080f"); k.fillRect(x - 1.4 * s, y - 2.72 * s, 1.2 * s, 0.14 * s); } // light bar housing
  // tent (Z 5.2, left): 4 legs, canopy with valance, rear wall, table with radios + thermos + clipboard, chairs
  { const Z = 5.2, s = SC(KJ2, Z), [x, y] = PJ(KJ2, -3.4, 0, Z), w = 3.0 * s, h = 2.2 * s;
    k.fillStyle = pc(p, "#6a7a8a", "#0a1226"); k.fillRect(x, y - h, w, h * 0.92); // back wall (tarp)
    if (lit(p)) { k.strokeStyle = "rgba(30,40,50,0.35)"; k.lineWidth = 1.2; for (let i = 1; i < 8; i++) { k.beginPath(); k.moveTo(x + (i / 8) * w, y - h); k.quadraticCurveTo(x + (i / 8) * w + 6, y - h * 0.5, x + (i / 8) * w, y - h * 0.08); k.stroke(); } }
    k.fillStyle = pc(p, "#d8d4c8", "#1a2440"); k.beginPath(); k.moveTo(x - 0.25 * s, y - h); k.lineTo(x + w * 0.5, y - h - 0.7 * s); k.lineTo(x + w + 0.25 * s, y - h); k.closePath(); k.fill(); // canopy roof
    k.fillStyle = pc(p, "#2e4e8a", "#0c1430"); k.beginPath(); k.moveTo(x - 0.25 * s, y - h); for (let i = 0; i <= 10; i++) { const xx = x - 0.25 * s + (i / 10) * (w + 0.5 * s); k.lineTo(xx, y - h + 0.28 * s); k.lineTo(xx + (w + 0.5 * s) / 20, y - h + 0.22 * s); } k.lineTo(x + w + 0.25 * s, y - h); k.fill(); // valance
    k.fillStyle = pc(p, "#9a9a9a", "#1a2440"); for (const lx of [x - 0.2 * s, x + w + 0.15 * s]) k.fillRect(lx, y - h, 0.06 * s, h);
    k.fillStyle = pc(p, "#c8c0b0", "#16203a"); k.fillRect(x + 0.3 * s, y - 0.78 * s, 2.0 * s, 0.06 * s); k.fillStyle = pc(p, "#6a6a6a", "#0a1020"); k.fillRect(x + 0.4 * s, y - 0.72 * s, 0.04 * s, 0.72 * s); k.fillRect(x + 2.2 * s, y - 0.72 * s, 0.04 * s, 0.72 * s); // folding table
    k.fillStyle = pc(p, "#2a2a2e", "#04070e"); for (let i = 0; i < 3; i++) { k.fillRect(x + (0.5 + i * 0.18) * s, y - 0.98 * s, 0.07 * s, 0.2 * s); k.fillRect(x + (0.53 + i * 0.18) * s, y - 1.12 * s, 0.012 * s, 0.14 * s); } // handheld radios
    k.fillRect(x + 1.2 * s, y - 0.98 * s, 0.4 * s, 0.2 * s); k.fillRect(x + 1.55 * s, y - 1.5 * s, 0.015 * s, 0.52 * s); // base radio + antenna
    k.fillStyle = pc(p, "#c84a3a", "#140e1c"); k.fillRect(x + 1.8 * s, y - 1.06 * s, 0.12 * s, 0.28 * s); // thermos
    k.fillStyle = pc(p, "#e8e0cc", "#1a2440"); k.fillRect(x + 0.95 * s, y - 0.82 * s, 0.22 * s, 0.03 * s); // clipboard
    for (const cx of [0.6, 1.9]) { k.fillStyle = pc(p, "#3a5a8a", "#0a1226"); k.fillRect(x + cx * s, y - 0.45 * s, 0.35 * s, 0.05 * s); k.fillRect(x + cx * s, y - 0.85 * s, 0.05 * s, 0.4 * s); k.strokeStyle = pc(p, "#6a6a6a", "#0a1020"); k.lineWidth = 0.03 * s; k.beginPath(); k.moveTo(x + cx * s, y); k.lineTo(x + (cx + 0.35) * s, y - 0.45 * s); k.moveTo(x + (cx + 0.35) * s, y); k.lineTo(x + cx * s, y - 0.45 * s); k.stroke(); } // folding chairs
  }
  // map board on an easel (Z 4.6): topo contours, the trail line, sector grid
  { const Z = 4.6, s = SC(KJ2, Z), [x, y] = PJ(KJ2, -0.6, 0, Z), w = 1.0 * s, h = 0.75 * s, top = y - 1.75 * s;
    k.strokeStyle = pc(p, "#7a5a3a", "#0a1020"); k.lineWidth = 0.04 * s; k.beginPath(); k.moveTo(x + w * 0.5, top - 0.1 * s); k.lineTo(x + 0.05 * s, y); k.moveTo(x + w * 0.5, top - 0.1 * s); k.lineTo(x + w - 0.05 * s, y); k.moveTo(x + w * 0.5, top); k.lineTo(x + w * 0.5 + 0.2 * s, y); k.stroke();
    k.fillStyle = pc(p, "#ece4cc", "#1c2844"); k.fillRect(x, top, w, h);
    if (lit(p)) { k.strokeStyle = "rgba(120,90,50,0.6)"; k.lineWidth = 1; for (let i = 0; i < 7; i++) { k.beginPath(); k.ellipse(x + w * 0.55, top + h * 0.45, w * (0.06 + i * 0.06), h * (0.05 + i * 0.06), 0.3, 0, TAU); k.stroke(); }
      k.strokeStyle = "rgba(40,40,60,0.45)"; for (let i = 1; i < 4; i++) { k.beginPath(); k.moveTo(x + (i / 4) * w, top); k.lineTo(x + (i / 4) * w, top + h); k.moveTo(x, top + (i / 4) * h); k.lineTo(x + w, top + (i / 4) * h); k.stroke(); }
      k.strokeStyle = "rgba(190,40,30,0.85)"; k.lineWidth = 2; k.beginPath(); k.moveTo(x + w * 0.1, top + h * 0.9); k.lineTo(x + w * 0.3, top + h * 0.7); k.lineTo(x + w * 0.42, top + h * 0.62); k.lineTo(x + w * 0.55, top + h * 0.45); k.stroke(); k.strokeStyle = p.ink; k.lineWidth = 1.5; k.strokeRect(x, top, w, h); }
  }
  // generator (Z 6) with cable, floodlight tripod (Z 5.6), stretcher leaning on the truck, coiled ropes, cones, red-white tape posts
  { const Z = 6.4, s = SC(KJ2, Z), [x, y] = PJ(KJ2, 0.6, 0, Z); k.fillStyle = pc(p, "#c8a030", "#14121c"); k.fillRect(x, y - 0.55 * s, 0.8 * s, 0.55 * s); k.fillStyle = pc(p, "#2a2a2a", "#04070e"); k.fillRect(x + 0.05 * s, y - 0.5 * s, 0.7 * s, 0.08 * s); k.strokeStyle = k.fillStyle; k.lineWidth = 2; k.beginPath(); k.moveTo(x, y - 0.1 * s); k.bezierCurveTo(x - 0.6 * s, y + 0.2 * s, x - 1.2 * s, y - 0.1 * s, ...PJ(KJ2, -0.75, 0, 5.6)); k.stroke(); }
  { const Z = 5.6, s = SC(KJ2, Z), [x, y] = PJ(KJ2, -0.75, 0, Z); k.strokeStyle = pc(p, "#5a5a5a", "#0a1020"); k.lineWidth = 0.035 * s; k.beginPath(); k.moveTo(x, y - 1.8 * s); k.lineTo(x - 0.35 * s, y); k.moveTo(x, y - 1.8 * s); k.lineTo(x + 0.35 * s, y); k.moveTo(x, y - 1.8 * s); k.lineTo(x + 0.05 * s, y + 0.05 * s); k.stroke(); k.fillStyle = pc(p, "#3a3a3a", "#05080f"); k.fillRect(x - 0.22 * s, y - 2.02 * s, 0.44 * s, 0.28 * s); k.fillStyle = pc(p, "#fff4d8", "#7a7050"); k.fillRect(x - 0.18 * s, y - 1.98 * s, 0.36 * s, 0.2 * s); }
  { const Z = 9.6, s = SC(KJ2, Z), [x, y] = PJ(KJ2, 4.4, 0, Z); k.save(); k.translate(x, y); k.rotate(-0.25); k.fillStyle = pc(p, "#e07a2a", "#1a1222"); k.fillRect(-0.3 * s, -2.1 * s, 0.6 * s, 2.1 * s); k.strokeStyle = pc(p, "#2a2a2a", "#04070e"); k.lineWidth = 2; for (let i = 1; i < 7; i++) { k.beginPath(); k.moveTo(-0.3 * s, -i * 0.3 * s); k.lineTo(0.3 * s, -i * 0.3 * s); k.stroke(); } k.restore(); } // basket stretcher
  for (const [X, Z] of [[-1.6, 4.4], [2.4, 5.0]] as P2[]) { const [x, y] = PJ(KJ2, X, 0, Z), s = SC(KJ2, Z); k.strokeStyle = pc(p, "#d8c8a0", "#1a2440"); k.lineWidth = 0.035 * s; for (let i = 0; i < 6; i++) { k.beginPath(); k.ellipse(x, y - 0.08 * s - i * 0.035 * s, 0.32 * s, 0.09 * s, 0, 0, TAU); k.stroke(); } } // coiled ropes
  for (const [X, Z] of [[1.2, 3.8], [3.0, 4.4], [-5.0, 6]] as P2[]) { const [x, y] = PJ(KJ2, X, 0, Z), s = SC(KJ2, Z); k.fillStyle = pc(p, "#e86a2a", "#1a1222"); k.beginPath(); k.moveTo(x - 0.15 * s, y); k.lineTo(x, y - 0.5 * s); k.lineTo(x + 0.15 * s, y); k.fill(); k.fillStyle = pc(p, "#f4ecda", "#2a3450"); k.fillRect(x - 0.07 * s, y - 0.3 * s, 0.14 * s, 0.07 * s); } // cones
  const tp: P2[] = [[-6, 7], [-2, 8.5], [2.2, 8.5], [5.8, 7.6]]; tp.forEach(([X, Z]) => { const [x, y] = PJ(KJ2, X, 0, Z), s = SC(KJ2, Z); k.fillStyle = pc(p, "#c8c0a8", "#1a2440"); k.fillRect(x - 0.03 * s, y - 1.0 * s, 0.06 * s, 1.0 * s); });
  for (let i = 0; i < tp.length - 1; i++) { const a = PJ(KJ2, tp[i][0], 0.9, tp[i][1]), b = PJ(KJ2, tp[i + 1][0], 0.9, tp[i + 1][1]); for (let j = 0; j < 12; j++) { const q0 = j / 12, q1 = (j + 1) / 12, sag = (q: number) => 14 * Math.sin(q * Math.PI); k.strokeStyle = j % 2 ? pc(p, "#d83a2a", "#1a1020") : pc(p, "#f4ecda", "#2a3450"); k.lineWidth = 4; k.beginPath(); k.moveTo(lerp(a[0], b[0], q0), lerp(a[1], b[1], q0) + sag(q0)); k.lineTo(lerp(a[0], b[0], q1), lerp(a[1], b[1], q1) + sag(q1)); k.stroke(); } } // red-white tape
  // villagers' motorbikes parked by the forest edge, a 4x4
  for (let i = 0; i < 3; i++) { const [x, y] = PJ(KJ2, -6.5 + i * 0.9, 0, 12), s = SC(KJ2, 12); k.fillStyle = pc(p, "#2a2a30", "#04070e"); k.beginPath(); k.arc(x, y - 0.3 * s, 0.3 * s, 0, TAU); k.arc(x + 1.3 * s, y - 0.3 * s, 0.3 * s, 0, TAU); k.fill(); k.fillRect(x, y - 0.9 * s, 1.3 * s, 0.35 * s); }
}
function carShot(): Shot {
  const JK: (Joints | null)[] = [];
  return {
    name: "car", a: KA, b: KB, dust: 0.4,
    draw: (c, p, u, t, L) => {
      const seg = kSeg(t), cr = cricketsOn(t), br = breeze(t);
      JK.length = 0;
      if (seg === 0) {
        L(0.8); cached(c, p, "h8_car_park", -250, -250, 1580, 2280, 0.55, (k) => carPark(k, p));
        fogBand(c, p, PJ(KJ, 0, 0, 12)[1] - 30, 70, lit(p) ? 0.25 : 0.3, t, 3);
        // moths at the entrance lamp, fireflies at the forest edge, a frog by the puddle, a bat crossing
        { const [lx, ly] = PJ(KJ, -4.2 + 0.8 * 11 / SC(KJ, 11) * SC(KJ, 11) / 11, 4.9, 11); for (let m = 0; m < 7; m++) { const a = t * (1.2 + 0.2 * m) + m * 1.7; c.fillStyle = pc(p, "rgba(60,40,24,0.8)", "rgba(220,210,170,0.6)"); c.fillRect(lx + 60 + Math.cos(a) * 24, ly + 10 + Math.sin(a * 1.4) * 16, 2, 2); } }
        fireflies(c, t, 10, 0, 1080, PJ(KJ, 0, 0, 14)[1] - 120, PJ(KJ, 0, 0, 9)[1], 41, 0.4 + 0.6 * cr);
        { const [fx, fy] = PJ(KJ, -2.4 + 0.7, 0, 3.6); frog(c, p, fx, fy, 22, cr * Math.pow(pos(Math.sin(t * 7.1)), 2), -1); }
        { const q = (t - KA) / 3; flyer(c, lerp(-100, 1180, q), 300 + 60 * Math.sin(q * 4), 18, 0.5 + 0.5 * Math.sin(t * 3.4), pc(p, "#141420", "#020308"), true); }
        L(1);
        // HIS CAR (dew on it, revealed by the torches at [kereta]); dew glints brighten in the beams
        { const s = SC(KJ, CAR.Z), [x, y] = PJ(KJ, CAR.X, 0, CAR.Z), Lc = 2.2 * 1.7 * s; groundShadow(c, p, x, y + 4, Lc * 0.52, 0.05 * Lc, 0.55);
          kereta(c, p, x, y, Lc, pc(p, "#8a8e96", "#0c1426"), { t, dir: -1, headlight: 0, door: 0, dusty: 0.6 });
          const rv = sst(KERETA - 0.3, KERETA + 0.5, t); for (let i = 0; i < 60; i++) { const dx = -lerp(-0.42, 0.17, hash(i * 3.7)) * Lc, dy = 0.3 * Lc + hash(i * 5.3) * 0.09 * Lc, g = (0.25 + 0.75 * rv) * (0.4 + 0.6 * Math.pow(pos(Math.sin(t * 1.3 + i * 2.1)), 3)); c.fillStyle = pc(p, `rgba(255,252,240,${0.8 * g})`, `rgba(160,190,240,${0.4 * g})`); c.beginPath(); c.arc(x + dx, y - dy, 1.2 + 1.4 * hash(i), 0, TAU); c.fill(); }
          for (let i = 0; i < 5; i++) leaf(c, p, x + (hash(i * 9.1) - 0.5) * 0.5 * Lc, y - 0.405 * Lc + 2, 14, hash(i) * 3, 0.35, pc(p, "#9a7a48", "#0e1628"), false); } // fallen leaves on the roof
        // friend B (Z 3.7): torch, then the phone at his ear after [kereta]; friend A walks toward the car with his torch on it
        { const s = SC(KJ, FR_B.Z), [x, y] = PJ(KJ, FR_B.X, 0, FR_B.Z), Hp = 1.72 * s, ph = t > KERETA + 0.5; groundShadow(c, p, x, y + 3, 0.17 * Hp, 0.02 * Hp, 0.45);
          JK[1] = kawan(c, p, x, y, Hp, p.fig, { dir: -1, torchOn: ph ? 0 : 1, head: 0.05, idle: { t, seed: 8, amount: 0.5 } }, { t, seed: 8, act: ph ? "phone" : "torch" }); }
        { const s = SC(KJ, FR_A.Z), X = frA_X(t), [x, y] = PJ(KJ, X, 0, FR_A.Z), Hp = 1.7 * s, wp = walkPhase(t); groundShadow(c, p, x, y + 3, 0.17 * Hp, 0.02 * Hp, 0.45);
          JK[0] = kawan(c, p, x, y, Hp, p.fig, { dir: 1, walk: t >= WALK0 ? wp ?? undefined : undefined, stride: 0.85, torchOn: 1, head: 0.08 + 0.1 * sweep(t, 0), idle: { t, seed: 5, amount: 0.5 } }, { t, seed: 5, act: "torch" }); }
        L(1.4); litter(c, p, -250, 1330, 1500, 2030, 50, 151, 2);
        fg(c, p, L, () => { fern(c, p, -60, 1300, 380, -0.5, 0.5 * Math.sin(t * 0.6) * br, p.fig, 6); fern(c, p, 1150, 1500, 340, Math.PI + 0.6, 0.4 * Math.sin(t * 0.7) * br, p.fig, 6); }, 8);
        return;
      }
      // seg 1: the SAR command post
      L(0.8); cached(c, p, "h8_car_sar", -250, -250, 1580, 2280, 0.55, (k) => sarPost(k, p));
      fogBand(c, p, PJ(KJ2, 0, 0, 14)[1] - 40, 70, lit(p) ? 0.25 : 0.3, t, 6);
      // the light bar beacon (slow rotation), its glow sweeping the truck roof; the floodlight with moths; generator vibration haze
      { const s = SC(KJ2, 10), [x, y] = PJ(KJ2, 1.2, 0, 10), r1 = pos(Math.sin((t - OPERASI) * 2.2)), r2 = pos(Math.sin((t - OPERASI) * 2.2 + Math.PI)); glowDot(c, x - 1.1 * s, y - 2.7 * s, 70, 0.8 * r1, "255,70,50"); glowDot(c, x - 0.5 * s, y - 2.7 * s, 70, 0.8 * r2, "255,70,50"); c.fillStyle = `rgba(255,${lit(p) ? 120 : 80},90,${0.5 + 0.5 * Math.max(r1, r2)})`; c.fillRect(x - 1.35 * s, y - 2.74 * s, 1.1 * s, 0.1 * s); }
      { const [fx, fy] = PJ(KJ2, -0.75, 1.9, 5.6); for (let m = 0; m < 8; m++) { const a = t * (1.3 + 0.2 * m) + m * 1.9; moth(c, p, fx + Math.cos(a) * 40, fy - 10 + Math.sin(a * 1.4) * 26, 3.5, 0.5 + 0.5 * Math.sin(t * 22 + m), Math.sin(a)); } }
      { const [gx, gy] = PJ(KJ2, 1.0, 0.6, 6.4); for (let i = 0; i < 5; i++) { const q = (t * 0.6 + i / 5) % 1; c.fillStyle = pc(p, `rgba(200,200,190,${0.25 * (1 - q)})`, `rgba(70,80,100,${0.25 * (1 - q)})`); c.beginPath(); c.arc(gx + q * 20, gy - q * 50, 4 + q * 10, 0, TAU); c.fill(); } }
      fireflies(c, t, 6, 0, 1080, 560, 700, 61, 0.3 + 0.5 * cr);
      // the beacon's red sweep on the puddles
      for (const [X, Z] of [[0.4, 6.8], [3.2, 7.4]] as P2[]) { const [x, y] = PJ(KJ2, X, 0, Z), s = SC(KJ2, Z), r = pos(Math.sin((t - OPERASI) * 2.2 + X)); c.fillStyle = pc(p, "#8a92a4", "#1a2440"); c.beginPath(); c.ellipse(x, y, 0.6 * s, 0.07 * s, 0, 0, TAU); c.fill(); c.fillStyle = `rgba(255,80,60,${0.5 * r})`; c.beginPath(); c.ellipse(x + 0.1 * s, y, 0.3 * s, 0.03 * s, 0, 0, TAU); c.fill(); }
      L(1);
      type Pp = { Z: number; draw: () => void };
      const people: Pp[] = [];
      // villagers walking with torches toward the trail (right), staggered in depth
      const VIL = [{ Z: 6.0, X0: -3.4, seed: 21 }, { Z: 6.8, X0: -2.0, seed: 23 }, { Z: 7.6, X0: -4.2, seed: 25 }, { Z: 5.4, X0: -5.0, seed: 27 }];
      VIL.forEach((v, i) => people.push({ Z: v.Z, draw: () => { const s = SC(KJ2, v.Z), Hp = (1.62 + 0.06 * hash(v.seed)) * s, X = v.X0 + walkM(t, OPERASI - 0.4), [x, y] = PJ(KJ2, X, 0, v.Z); groundShadow(c, p, x, y + 2, 0.17 * Hp, 0.02 * Hp, 0.4);
        const J = penduduk(c, p, x, y, Hp, p.fig, { dir: 1, walk: (walkPhase(t) ?? 0) + i * 0.35, stride: 0.85, torchOn: 1, head: 0.05, idle: { t, seed: v.seed, amount: 0.4 } }, { t, seed: v.seed, act: "stand", old: i === 2 }); JK[2 + i] = J; } }));
      // rescuers gearing up: one on the radio at the map board, one coiling rope, one pointing at the trail
      people.push({ Z: 4.4, draw: () => { const s = SC(KJ2, 4.4), Hp = 1.72 * s, [x, y] = PJ(KJ2, -1.25, 0, 4.4); groundShadow(c, p, x, y + 3, 0.17 * Hp, 0.02 * Hp, 0.45); penyelamat(c, p, x, y, Hp, p.fig, { dir: 1, head: 0.02, idle: { t, seed: 31, amount: 0.5 } }, { t, seed: 31, act: "radio" }); } });
      people.push({ Z: 3.4, draw: () => { const s = SC(KJ2, 3.4), Hp = 1.7 * s, [x, y] = PJ(KJ2, 1.9, 0, 3.4); groundShadow(c, p, x, y + 3, 0.17 * Hp, 0.02 * Hp, 0.45); penyelamat(c, p, x, y, Hp, p.fig, { dir: -1, head: 0.25, idle: { t, seed: 33, amount: 0.5 } }, { t, seed: 33, act: "stand" }); } });
      people.push({ Z: 5.0, draw: () => { const s = SC(KJ2, 5.0), Hp = 1.74 * s, [x, y] = PJ(KJ2, 3.1, 0, 5.0); groundShadow(c, p, x, y + 3, 0.17 * Hp, 0.02 * Hp, 0.45); const q = settle(t, OPERASI + 0.5, OPERASI + 1.4, 0, 1); penyelamat(c, p, x, y, Hp, p.fig, { dir: 1, idle: { t, seed: 35, amount: 0.5 } }, { t, seed: 35, act: q > 0.5 ? "point" : "torch" }); } });
      people.sort((a, b) => b.Z - a.Z).forEach((q) => q.draw());
      L(1.4); litter(c, p, -250, 1330, 1560, 2030, 40, 161, 2);
      fg(c, p, L, () => { c.fillRect(1040, -100, 50, 1500); fern(c, p, -60, 1250, 360, -0.4, 0.4 * Math.sin(t * 0.6) * br, p.fig, 6); }, 8);
    },
    lights: (u, t) => {
      if (kSeg(t) === 0) {
        const rv = sst(KERETA - 0.3, KERETA + 0.5, t), [cx, cy] = PJ(KJ, CAR.X, 0, CAR.Z), s = SC(KJ, CAR.Z);
        const [lx, ly] = PJ(KJ, -4.2, 4.9, 11);
        const ls: Light[] = [{ k: "spot", x: 700, y: 250, r: 800, i: 0.25, col: MOON }, { k: "spot", x: 540, y: 1000, r: 900, i: 0.12, col: MOON }, { k: "spot", x: lx + 50, y: ly + 120, r: 260, i: 0.45, col: WARM }];
        ls.push({ k: "spot", x: cx, y: cy - 0.25 * 4 * s, r: 380, i: 0.15 + 0.5 * rv, col: TORCH });
        JK.forEach((J, i) => { if (!J || i > 1) return; if (i === 1 && t > KERETA + 0.5) return; const L0 = torchConeOf(J, 520, 150, 0.8 * flick(t + i), TORCH, 0.7); if (L0 && L0.k === "cone") { const sw0 = 0.5 + 0.5 * Math.sin(t * 0.9 + i * 2), aim = sst(KERETA - 0.5, KERETA + 0.3, t), gx = lerp(lerp(150, 950, sw0), cx + (i ? 0.15 : -0.12) * 3.74 * s, aim), gy = lerp(PJ(KJ, 0, 0, 6)[1], cy - 0.3 * 3.74 * s, aim); ls.push({ ...L0, tx: gx, ty: gy }); } });
        return ls;
      }
      const s = SC(KJ2, 10), [bx, by] = PJ(KJ2, 1.2, 0, 10), r1 = pos(Math.sin((t - OPERASI) * 2.2)), r2 = pos(Math.sin((t - OPERASI) * 2.2 + Math.PI)), [fx, fy] = PJ(KJ2, -0.75, 1.9, 5.6), [tx, ty] = PJ(KJ2, -1.9, 0, 5.2);
      const ls: Light[] = [{ k: "spot", x: 600, y: 250, r: 800, i: 0.2, col: MOON },
        { k: "spot", x: bx - 1.1 * s, y: by - 2.6 * s, r: 520, i: 0.6 * r1, col: BEACON }, { k: "spot", x: bx - 0.5 * s, y: by - 2.6 * s, r: 520, i: 0.6 * r2, col: BEACON },
        { k: "cone", ox: fx, oy: fy, tx: fx + 140, ty: PJ(KJ2, 0, 0, 4.2)[1], w: 330, r: 420, i: 0.85, col: CARLIGHT, beam: 0.5 },
        { k: "spot", x: tx, y: ty - 120, r: 300, i: 0.55, col: WARM }];
      JK.forEach((J, i) => { if (!J || i < 2) return; const L0 = torchConeOf(J, 300, 90, 0.7 * flick(t + i), TORCH, 0.5); if (L0) ls.push(L0); });
      return ls;
    },
    amb: (u, t) => (kSeg(t) === 0 ? 0.08 : 0.1),
    cam: (u, t) => (kSeg(t) === 0 ? { z: move(t, KA, KERETA, 1.05, 1.08) + 0.04 * sst(KERETA, OPERASI, t), cx: 560, cy: 860, rot: 0 } : { z: move(t, OPERASI, KB, 1.06, 1.1), cx: 540, cy: 880, rot: 0 }),
  };
}

export type _J = Joints; export type _S = SidePose;
export const SHOTS_A: Shot[] = [hookShot(), bauShot(), climbShot(), phoneShot(), carShot()];
