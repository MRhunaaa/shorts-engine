// Horror14 "Puteri Bukit Broga" (Tinta Suluh 11), shots A: hook, split, report, hill. QUALITY v2 + analytics rules (moving frame 0, loop ending).
// Every time comes from timeline.json via types.ts (CUE / SHOT_RANGE / walkPhase / cricketsOn / mist). Two passes (dark navy / lit woodcut
// paper) multiplied by the light map; parallax L(depth); static detail cached ONCE per pass (p.mode) in offscreen canvases, only living
// details drawn per frame. People from ./cast (rig v4) sized with sizeFor. Scenery = Bukit Broga: open lalang ridges, granite boulders,
// red-earth trail, oil palms at the base, Semenyih lights below.
// NEVER DRAWN: the girl, any veiled figure, family, ghost or stranger's shadow. The eerie device is ABSENCE (the lamp alone, grass that bends).
// LOOP: drawBrogaRidge() + HOOK_CAM0 + hookLights() + HOOK_AMB are exported so the B agent's "question" shot ends on the identical frame 0.
import { C2, Pal } from "../horror1/paint";
import { Shot, Light, Cam, RGB, SHOT_RANGE, CUE, MOON, TORCH, WARM, DUSK, NOON, HEADLAMP, PHONE, SUNRISE, move, settle, walkPhase, cricketsOn, mist, flick, breeze } from "./types";
import { lit, fg, fogBand, hash, clamp, lerp, gust } from "./kit";
import { stanley, kawan, penyelamat, kereta, sizeFor, walkDistance, headlampOf, handAnchor } from "./cast";
import type { Joints } from "./cast";
import { sawit } from "../horror4/cast";

const TAU = Math.PI * 2;
type P2 = [number, number];
const pc = (p: Pal, l: string, d: string) => (lit(p) ? l : d);
const shade = (p: Pal, a = 0.42) => (lit(p) ? `rgba(26,16,10,${a})` : `rgba(0,0,0,${a * 0.9})`);
const sst = (a: number, b: number, x: number) => { const q = clamp((x - a) / (b - a)); return q * q * (3 - 2 * q); };
const pos = (x: number) => Math.max(0, x);
const fmod = (a: number, m: number) => ((a % m) + m) % m;

// palette (lit paper woodcut / dark moonlit navy)
const GRASS = (p: Pal) => pc(p, "#a9a462", "#0b1525"), GRASS2 = (p: Pal) => pc(p, "#7f8448", "#08111f"), GRASS3 = (p: Pal) => pc(p, "#cdbf80", "#0e192c");
const SEED = (p: Pal) => pc(p, "rgba(244,239,226,0.78)", "rgba(52,64,92,0.7)");
const GRAN = (p: Pal) => pc(p, "#aaa292", "#151e34"), GRAN2 = (p: Pal) => pc(p, "#878070", "#0e162a");
const EARTH = (p: Pal) => pc(p, "#a8644a", "#1a1424"), EARTH2 = (p: Pal) => pc(p, "#7e4a34", "#130f1c"), EARTH3 = (p: Pal) => pc(p, "#c48a66", "#22182a");
const WOOD = (p: Pal) => pc(p, "#8a6c4a", "#0e1424");

// ------------------------------------------------------------------ offscreen cache (per key + pass)
const CACHE = new Map<string, HTMLCanvasElement>();
function cached(c: C2, p: Pal, key: string, x: number, y: number, w: number, h: number, s: number, fn: (k: C2) => void) {
  const id = key + "|" + p.mode; let cv = CACHE.get(id);
  if (!cv) { cv = document.createElement("canvas"); cv.width = Math.ceil(w * s); cv.height = Math.ceil(h * s); const k = cv.getContext("2d")!; k.setTransform(s, 0, 0, s, -x * s, -y * s); k.lineCap = "round"; k.lineJoin = "round"; fn(k); CACHE.set(id, cv); }
  c.drawImage(cv, x, y, w, h);
}
/** cached + pre-blurred once while baking (out-of-focus layers) */
function cachedBlur(c: C2, p: Pal, key: string, x: number, y: number, w: number, h: number, s: number, blur: number, fn: (k: C2) => void) {
  cached(c, p, key, x, y, w, h, s, (k) => {
    const tmp = document.createElement("canvas"); tmp.width = Math.ceil(w * s); tmp.height = Math.ceil(h * s); const q = tmp.getContext("2d")!; q.setTransform(s, 0, 0, s, -x * s, -y * s); q.lineCap = "round"; fn(q);
    k.save(); k.setTransform(1, 0, 0, 1, 0, 0); k.filter = `blur(${blur * s}px)`; k.drawImage(tmp, 0, 0); k.restore(); k.filter = "none";
  });
}

// ------------------------------------------------------------------ small life kit
function glowDot(c: C2, x: number, y: number, r: number, a: number, rgb = "255,236,200") {
  const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${rgb},${clamp(a)})`); g.addColorStop(0.22, `rgba(${rgb},${clamp(a * 0.45)})`); g.addColorStop(1, `rgba(${rgb},0)`);
  c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r);
}
function fireflies(c: C2, t: number, n: number, x0: number, x1: number, y0: number, y1: number, seed: number, amt = 1, r = 12) {
  for (let i = 0; i < n; i++) {
    const fx = x0 + hash(i * 3.1 + seed) * (x1 - x0) + 30 * Math.sin(t * 0.3 + i * 1.7), fy = y0 + hash(i * 5.3 + seed) * (y1 - y0) + 16 * Math.sin(t * 0.45 + i);
    const fa = amt * (0.15 + 0.85 * Math.pow(pos(Math.sin(t * 1.1 + i * 2.2 + seed)), 2)); glowDot(c, fx, fy, r, fa * 0.7, "214,255,160"); c.fillStyle = `rgba(235,255,190,${clamp(fa)})`; c.beginPath(); c.arc(fx, fy, 1.6, 0, TAU); c.fill();
  }
}
function moth(c: C2, p: Pal, x: number, y: number, s: number, flap: number, rot = 0) {
  c.save(); c.translate(x, y); c.rotate(rot); c.fillStyle = pc(p, "#4a3a28", "#c8c6b0"); const wv = s * (0.3 + 0.7 * flap);
  c.beginPath(); c.ellipse(-wv * 0.55, 0, wv * 0.6, s * 0.42, 0.5, 0, TAU); c.ellipse(wv * 0.55, 0, wv * 0.6, s * 0.42, -0.5, 0, TAU); c.fill(); c.restore();
}
/** bird / bat in flight: s = half wingspan */
function flyer(c: C2, x: number, y: number, s: number, flap: number, fill: string, bat = false) {
  c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, s * 0.22, s * 0.1, 0, 0, TAU); c.fill(); const up = (flap - 0.5) * s * 0.9;
  for (const sd of [-1, 1]) { c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + sd * s * 0.5, y - up - s * 0.1, x + sd * s, y - up * 0.6);
    if (bat) { c.lineTo(x + sd * s * 0.82, y - up * 0.3 + s * 0.1); c.lineTo(x + sd * s * 0.62, y - up * 0.4 + s * 0.04); c.lineTo(x + sd * s * 0.45, y - up * 0.2 + s * 0.12); }
    c.quadraticCurveTo(x + sd * s * 0.3, y + s * 0.05, x, y + s * 0.05); c.fill(); }
}
function butterfly(c: C2, p: Pal, x: number, y: number, s: number, flap: number, rot: number, col: string) {
  c.save(); c.translate(x, y); c.rotate(rot); const k = 0.25 + 0.75 * Math.abs(Math.cos(flap)); c.fillStyle = col;
  for (const sd of [-1, 1]) { c.beginPath(); c.ellipse(sd * s * 0.45 * k, -s * 0.18, s * 0.5 * k, s * 0.38, sd * 0.4, 0, TAU); c.fill(); c.beginPath(); c.ellipse(sd * s * 0.32 * k, s * 0.28, s * 0.32 * k, s * 0.26, -sd * 0.3, 0, TAU); c.fill(); }
  c.fillStyle = pc(p, "#1a120c", "#020408"); c.fillRect(-s * 0.04, -s * 0.4, s * 0.08, s * 0.8); c.restore();
}
/** grasshopper / cricket on a blade (legs, antennae; hind leg twitches with the chirp) */
function cricket(c: C2, p: Pal, x: number, y: number, s: number, chirp: number, rot = 0) {
  c.save(); c.translate(x, y); c.rotate(rot); c.fillStyle = pc(p, "#5a6a2a", "#060a14"); c.strokeStyle = c.fillStyle as string; c.lineWidth = Math.max(1, s * 0.06);
  c.beginPath(); c.ellipse(0, 0, s * 0.5, s * 0.14, 0, 0, TAU); c.fill(); c.beginPath(); c.arc(s * 0.5, -s * 0.04, s * 0.13, 0, TAU); c.fill();
  c.beginPath(); c.moveTo(-s * 0.1, 0); c.lineTo(-s * 0.35, -s * (0.35 + 0.08 * chirp)); c.lineTo(-s * 0.6, s * 0.18); c.moveTo(s * 0.2, s * 0.08); c.lineTo(s * 0.25, s * 0.3); c.moveTo(s * 0.6, -s * 0.1); c.quadraticCurveTo(s * 0.9, -s * 0.6, s * 1.2, -s * 0.5); c.stroke();
  c.restore();
}
/** spider web between grass stems, dew glinting */
function web(c: C2, p: Pal, x: number, y: number, r: number, t: number, seed: number, a = 1) {
  const br = 1 + 0.02 * Math.sin(t * 0.9 + seed); c.save(); c.translate(x, y); c.scale(br, 1 / br);
  c.strokeStyle = pc(p, `rgba(240,236,220,${0.5 * a})`, `rgba(140,160,200,${0.35 * a})`); c.lineWidth = 0.8; c.beginPath();
  const n = 11; for (let i = 0; i < n; i++) { const an = (i / n) * TAU + hash(seed + i) * 0.2; c.moveTo(0, 0); c.lineTo(Math.cos(an) * r, Math.sin(an) * r); }
  for (let k = 1; k < 7; k++) { const rr = (k / 7) * r; for (let i = 0; i <= n; i++) { const an = (i / n) * TAU; if (i === 0) c.moveTo(Math.cos(an) * rr, Math.sin(an) * rr); else c.lineTo(Math.cos(an) * rr, Math.sin(an) * rr); } }
  c.stroke();
  for (let i = 0; i < 10; i++) { const an = hash(seed + i * 7.1) * TAU, q = (0.2 + 0.8 * hash(seed + i * 2.3)) * r, g = 0.4 + 0.6 * Math.pow(pos(Math.sin(t * 0.8 + i * 1.9)), 3); c.fillStyle = `rgba(250,250,240,${a * (0.3 + 0.5 * g)})`; c.beginPath(); c.arc(Math.cos(an) * q, Math.sin(an) * q, 1.2 + g, 0, TAU); c.fill(); }
  c.restore();
}
const groundShadow = (c: C2, p: Pal, x: number, y: number, rx: number, ry: number, a = 0.4) => { c.fillStyle = shade(p, a); c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fill(); };

// ------------------------------------------------------------------ Broga kit: lalang, granite, red-earth trail, skies, hills, town lights
/** lalang clump: arching blades + a few white seed-head spikes. sway > 0 leans right. */
function lalang(c: C2, p: Pal, x: number, y: number, h: number, sway: number, seed: number, col: string, heads = 2, lw = 1.6) {
  const n = 7; c.strokeStyle = col; c.lineWidth = lw; c.lineCap = "round"; c.beginPath();
  for (let j = 0; j < n; j++) {
    const s = (j - (n - 1) / 2) / ((n - 1) / 2), r1 = hash(seed + j * 1.31), L = h * (0.62 + 0.38 * hash(seed + j * 2.7)), sw = sway * (0.7 + 0.5 * r1);
    const bx = x + s * lw * 2.2, tx = x + s * L * (0.32 + 0.2 * r1) + sw * L * 0.42, ty = y - L * (0.92 - 0.3 * s * s) + Math.abs(sw) * L * 0.18;
    c.moveTo(bx, y); c.quadraticCurveTo(x + s * L * 0.06 + sw * L * 0.12, y - L * 0.72, tx, ty);
  }
  c.stroke();
  for (let j = 0; j < heads; j++) {
    const r1 = hash(seed + j * 5.3 + 11), L = h * (1.0 + 0.3 * r1), sw = sway * (0.8 + 0.3 * r1), ang = (r1 - 0.5) * 0.25 + sw * 0.5;
    const tx = x + (j - (heads - 1) / 2) * lw * 3 + Math.sin(ang) * L, ty = y - Math.cos(ang) * L;
    c.strokeStyle = col; c.lineWidth = Math.max(0.8, lw * 0.6); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.sin(ang) * L * 0.4, y - L * 0.5, tx, ty); c.stroke();
    const sl = Math.min(h * 0.075, 16), sw2 = Math.min(h * 0.012, 2.6) + 0.5; c.save(); c.translate(tx, ty); c.rotate(ang); c.fillStyle = SEED(p); c.beginPath(); c.moveTo(0, sl * 0.3); c.quadraticCurveTo(sw2 * 1.6, -sl * 0.8, 0, -sl * 2); c.quadraticCurveTo(-sw2 * 1.6, -sl * 0.8, 0, sl * 0.3); c.fill(); c.restore();
  }
}
/** granite boulder (Broga: rounded, exfoliating sheets, rain streaks, lichen). (x, y) = base centre */
function granite(k: C2, p: Pal, x: number, y: number, w: number, h: number, seed: number, lichen = 1, round = 0) {
  const pts: P2[] = [], n = 28, ex = lerp(0.88, 1.0, round), ey = lerp(0.7, 0.95, round);
  for (let i = 0; i <= n; i++) { const a = Math.PI + (i / n) * Math.PI, ca = Math.cos(a), sa = Math.sin(a), r = 0.93 + 0.1 * hash(seed + i * 1.9);
    pts.push([x + Math.sign(ca) * Math.pow(Math.abs(ca), ex) * w * 0.5 * r + round * w * 0.03 * Math.sin(a * 3 + seed), y + Math.sign(sa) * Math.pow(Math.abs(sa), ey) * h * r]); }
  const path = () => { k.beginPath(); pts.forEach(([qx, qy], i) => (i ? k.lineTo(qx, qy) : k.moveTo(qx, qy))); k.closePath(); };
  path(); k.fillStyle = GRAN(p); k.fill();
  k.save(); path(); k.clip();
  const g = k.createLinearGradient(x - w * 0.5, 0, x + w * 0.5, 0); g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, lit(p) ? "rgba(60,48,36,0.42)" : "rgba(0,0,0,0.35)"); k.fillStyle = g; k.fillRect(x - w, y - h * 1.3, w * 2, h * 1.4); // shadow side
  k.fillStyle = GRAN2(p); k.beginPath(); k.ellipse(x + w * 0.1, y + h * 0.05, w * 0.55, h * 0.28, 0, 0, TAU); k.fill(); // dirty foot
  if (lit(p)) {
    k.strokeStyle = "rgba(40,30,20,0.55)"; k.lineWidth = 1.6; k.beginPath(); // exfoliation sheets (arcs parallel to the dome)
    for (let s = 0; s < 3; s++) { const sc = 0.82 - s * 0.18, a0 = Math.PI * (1.12 + 0.1 * hash(seed + s)), a1 = Math.PI * (1.6 + 0.25 * hash(seed + s * 3));
      for (let a = a0; a <= a1; a += 0.08) { const ca = Math.cos(a), sa = Math.sin(a), qx = x + Math.sign(ca) * Math.pow(Math.abs(ca), 0.75) * w * 0.5 * sc, qy = y + Math.sign(sa) * Math.pow(Math.abs(sa), 0.55) * h * sc; if (a === a0) k.moveTo(qx, qy); else k.lineTo(qx, qy); } }
    k.stroke();
    k.strokeStyle = "rgba(30,22,14,0.6)"; k.lineWidth = 1.3; k.beginPath(); // joints / cracks
    for (let i = 0; i < 4; i++) { let cx = x + (hash(seed + i * 2.1) - 0.5) * w * 0.7, cy = y - h * (0.55 + 0.4 * hash(seed + i * 3.7)); k.moveTo(cx, cy); for (let j = 0; j < 5; j++) { cx += (hash(seed + i + j * 5.1) - 0.5) * w * 0.06; cy += h * 0.13; k.lineTo(cx, cy); } }
    k.stroke();
    k.strokeStyle = "rgba(50,44,36,0.22)"; k.lineWidth = 4; k.beginPath(); for (let i = 0; i < 12; i++) { const sx = x + (hash(seed + i * 8.3) - 0.5) * w * 0.85; k.moveTo(sx, y - h * (0.6 + 0.35 * hash(i + seed))); k.lineTo(sx + 2, y - h * 0.05); } k.stroke(); // rain streaks
    for (let i = 0; i < 26 * lichen; i++) { const lx = x + (hash(seed + i * 4.1) - 0.5) * w * 0.8, ly = y - h * hash(seed + i * 6.7) * 0.95, r = 3 + 9 * hash(seed + i); k.fillStyle = i % 4 === 0 ? "rgba(214,160,80,0.45)" : i % 2 ? "rgba(170,176,140,0.5)" : "rgba(236,232,214,0.45)"; k.beginPath(); k.ellipse(lx, ly, r, r * 0.7, hash(i) * 3, 0, TAU); k.fill(); }
    k.fillStyle = "rgba(30,24,16,0.5)"; for (let i = 0; i < 40; i++) { k.fillRect(x + (hash(seed + i * 9.9) - 0.5) * w * 0.9, y - h * hash(seed + i * 3.3) * 0.9, 2, 2); } // mica / feldspar speckle
  } else { k.fillStyle = "rgba(90,110,150,0.12)"; k.beginPath(); k.ellipse(x - w * 0.15, y - h * 0.75, w * 0.25, h * 0.15, -0.3, 0, TAU); k.fill(); }
  k.restore();
  if (lit(p)) { k.strokeStyle = p.ink; k.lineWidth = 2; path(); k.stroke(); }
  for (let i = 0; i < 6; i++) lalang(k, p, x - w * 0.5 + hash(seed + i * 2.2) * w, y + 4, h * (0.12 + 0.1 * hash(i + seed)), 0, seed + i * 7, i % 2 ? GRASS(p) : GRASS2(p), 1, 1.4); // grass at the foot
}
/** a field of static lalang clumps between y0..y1 (perspective: taller toward y1) */
function grassField(k: C2, p: Pal, x0: number, x1: number, y0: number, y1: number, n: number, h0: number, h1: number, seed: number, keep?: (x: number, y: number) => boolean, headP = 0.5) {
  const items: [number, number, number][] = [];
  for (let i = 0; i < n; i++) { const q = Math.pow(hash(seed + i * 1.13), 1.3), x = x0 + hash(seed + i * 2.71) * (x1 - x0), y = lerp(y0, y1, q); if (keep && !keep(x, y)) continue; items.push([x, y, i]); }
  items.sort((a, b) => a[1] - b[1]);
  for (const [x, y, i] of items) { const q = (y - y0) / Math.max(1, y1 - y0), h = lerp(h0, h1, q) * (0.7 + 0.6 * hash(seed + i * 3.3)); lalang(k, p, x, y, h, (hash(seed + i * 4.4) - 0.5) * 0.4, seed + i * 13, [GRASS(p), GRASS2(p), GRASS3(p)][i % 3], hash(seed + i) < headP ? (hash(seed + i * 9) > 0.5 ? 2 : 1) : 0, Math.max(1, h * 0.018)); }
}
function skyGrad(k: C2, p: Pal, x: number, y: number, w: number, h: number, stops: [number, string, string][]) {
  const g = k.createLinearGradient(0, y, 0, y + h); for (const [o, l, d] of stops) g.addColorStop(o, pc(p, l, d)); k.fillStyle = g; k.fillRect(x, y, w, h);
}
function starField(k: C2, p: Pal, x: number, y: number, w: number, h: number, n: number, seed: number, a = 1) {
  for (let i = 0; i < n; i++) { const b = hash(seed + i * 1.7), sx = x + hash(seed + i * 3.1) * w, sy = y + Math.pow(hash(seed + i * 5.7), 1.4) * h; k.fillStyle = pc(p, `rgba(255,250,236,${a * (0.3 + 0.6 * b)})`, `rgba(210,222,255,${a * (0.25 + 0.6 * b)})`); k.fillRect(sx, sy, 1.2 + 1.6 * b, 1.2 + 1.6 * b); }
}
/** filled ridge polygon from f(x) down to yb */
function ridge(k: C2, p: Pal, x0: number, x1: number, yb: number, f: (x: number) => number, col: string, step = 8) {
  k.fillStyle = col; k.beginPath(); k.moveTo(x0, yb); for (let x = x0; x <= x1; x += step) k.lineTo(x, f(x)); k.lineTo(x1, yb); k.closePath(); k.fill();
}
/** tiny grass ticks along a ridge line (silhouette edge) */
function ridgeTufts(k: C2, f: (x: number) => number, x0: number, x1: number, col: string, h: number, seed: number, step = 7) {
  k.strokeStyle = col; k.lineWidth = 1.2; k.beginPath(); for (let x = x0, i = 0; x < x1; x += step * (0.6 + hash(seed + i)), i++) { const y = f(x) + 1, l = h * (0.4 + hash(seed + i * 3)); k.moveTo(x, y); k.lineTo(x + (hash(i * 2 + seed) - 0.5) * l * 0.6, y - l); } k.stroke();
}
/** red-earth trail along a line gy(x) (side view): band, ruts, pebbles, roots, granite steps, washed gullies */
function trailSide(k: C2, p: Pal, gy: (x: number) => number, x0: number, x1: number, band: number, seed: number, sc = 1) {
  k.fillStyle = EARTH(p); k.beginPath(); k.moveTo(x0, gy(x0) - 6 * sc); for (let x = x0; x <= x1; x += 30) k.lineTo(x, gy(x) - 6 * sc + 3 * Math.sin(x * 0.03)); for (let x = x1; x >= x0; x -= 30) k.lineTo(x, gy(x) + band + 14 * Math.sin(x * 0.011 + seed)); k.closePath(); k.fill();
  k.fillStyle = EARTH3(p); k.beginPath(); for (let x = x0; x <= x1; x += 30) k.lineTo(x, gy(x) - 6 * sc); for (let x = x1; x >= x0; x -= 30) k.lineTo(x, gy(x) + 10 * sc); k.closePath(); k.fill(); // the trodden top
  k.fillStyle = EARTH2(p); for (let i = 0; i < (x1 - x0) / 120; i++) { const x = x0 + hash(seed + i * 2.3) * (x1 - x0), y = gy(x) + band * (0.3 + 0.5 * hash(seed + i * 4.1)); k.beginPath(); k.ellipse(x, y, 40 * sc + 60 * sc * hash(i), 5 * sc, 0, 0, TAU); k.fill(); } // gullies
  for (let i = 0; i < (x1 - x0) / 7; i++) { const x = x0 + hash(seed + i * 1.9) * (x1 - x0), y = gy(x) + Math.pow(hash(seed + i * 5.5), 1.5) * band; k.fillStyle = i % 3 ? pc(p, "#d9c8a8", "#202a44") : pc(p, "#6a3a24", "#0a0c18"); k.beginPath(); k.ellipse(x, y, (1.5 + 3 * hash(i)) * sc, (1 + 2 * hash(i * 2)) * sc, 0, 0, TAU); k.fill(); } // pebbles / quartz grit
  for (let i = 0; i < (x1 - x0) / 330; i++) { const x = x0 + (i + 0.3 + 0.4 * hash(seed + i)) * 330, y = gy(x); // roots across the trail
    k.strokeStyle = WOOD(p); k.lineWidth = 7 * sc; k.beginPath(); k.moveTo(x - 50 * sc, y + 22 * sc); k.quadraticCurveTo(x, y - 2 * sc, x + 60 * sc, y + 14 * sc); k.quadraticCurveTo(x + 90 * sc, y + 24 * sc, x + 120 * sc, y + 40 * sc); k.stroke();
    if (lit(p)) { k.strokeStyle = "rgba(250,236,210,0.5)"; k.lineWidth = 1.5 * sc; k.beginPath(); k.moveTo(x - 46 * sc, y + 19 * sc); k.quadraticCurveTo(x, y - 5 * sc, x + 58 * sc, y + 10 * sc); k.stroke(); } }
  for (let i = 0; i < (x1 - x0) / 520; i++) { const x = x0 + (i + 0.7) * 520, y = gy(x); k.fillStyle = GRAN(p); k.beginPath(); k.roundRect(x - 50 * sc, y - 4 * sc, 100 * sc, 18 * sc, 6 * sc); k.fill(); if (lit(p)) { k.strokeStyle = p.ink; k.lineWidth = 1.4; k.stroke(); } } // granite step slabs
}
/** red-earth trail seen in depth: tp(q) = [x, y, half-width] from near (q 0) to far (q 1); ragged edges, ruts, blotches, roots, stones */
function earthRibbon(k: C2, p: Pal, tp: (q: number) => [number, number, number], n: number, seed: number) {
  const ed = (i: number, sd: number) => 1 + 0.16 * (hash(seed + i * 3.1 + sd) - 0.5) + 0.08 * Math.sin(i * 1.3 + sd);
  k.fillStyle = EARTH(p); k.beginPath(); for (let i = 0; i <= n; i++) { const [x, y, w] = tp(i / n); i ? k.lineTo(x - w * ed(i, 1), y) : k.moveTo(x - w * ed(i, 1), y); } for (let i = n; i >= 0; i--) { const [x, y, w] = tp(i / n); k.lineTo(x + w * ed(i, 2), y); } k.closePath(); k.fill();
  for (let i = 0; i < n * 3; i++) { const q = hash(seed + i * 1.7), [x, y, w] = tp(q), off = (hash(seed + i * 2.9) - 0.5) * 1.5 * w; k.fillStyle = i % 3 === 0 ? EARTH2(p) : EARTH3(p); k.beginPath(); k.ellipse(x + off, y, w * (0.12 + 0.2 * hash(i * 4.1)), 1 + w * 0.025, (hash(i) - 0.5) * 0.3, 0, TAU); k.fill(); } // mottling
  for (const sd of [-0.35, 0.3]) { k.strokeStyle = EARTH2(p); k.beginPath(); for (let i = 0; i <= n; i++) { const [x, y, w] = tp(i / n); k.lineWidth = Math.max(1, w * 0.05); i ? k.lineTo(x + sd * w + 3 * Math.sin(i), y) : k.moveTo(x + sd * w, y); } k.stroke(); } // ruts worn by boots
  for (let i = 0; i < n * 2; i++) { const q = hash(seed + i * 5.3), [x, y, w] = tp(q); k.fillStyle = i % 2 ? pc(p, "#d9c8a8", "#202a44") : pc(p, "#5a3424", "#0a0c18"); k.beginPath(); k.ellipse(x + (hash(i * 7.7) - 0.5) * 1.6 * w, y, 1 + w * 0.03, 0.8 + w * 0.015, 0, 0, TAU); k.fill(); } // pebbles
  for (let i = 1; i < 7; i++) { const q = (i + 0.3 * hash(seed + i)) / 7.5, [x, y, w] = tp(q); if (hash(seed + i * 9) > 0.5) { k.strokeStyle = WOOD(p); k.lineWidth = Math.max(1.5, w * 0.07); k.beginPath(); k.moveTo(x - w * 1.1, y + w * 0.04); k.quadraticCurveTo(x - w * 0.2, y - w * 0.06, x + w * 0.5, y + w * 0.05); k.stroke(); }
    else { k.fillStyle = GRAN(p); k.beginPath(); k.ellipse(x + (hash(i * 3) - 0.5) * w, y, w * 0.28, w * 0.07 + 1, 0.1, 0, TAU); k.fill(); if (lit(p)) { k.strokeStyle = p.ink; k.lineWidth = 1; k.stroke(); } } }
  for (let i = 0; i < n; i++) { const [x, y, w] = tp(i / n); if (w < 8) continue; for (const sd of [-1, 1]) lalang(k, p, x + sd * w * ed(i, sd > 0 ? 2 : 1), y + 2, w * (0.3 + 0.3 * hash(seed + i * sd)), sd * 0.25, seed + i * 7 + sd, sd > 0 ? GRASS(p) : GRASS2(p), 0, Math.max(1, w * 0.012)); } // grass overhanging the edges
}
/** town lights cluster (emissive: bright in both passes) */
function townLights(c: C2, t: number, x0: number, x1: number, y0: number, y1: number, n: number, seed: number, a = 1) {
  for (let i = 0; i < n; i++) { const cl = Math.floor(hash(seed + i * 0.7) * 5), cx = x0 + (cl + 0.5) / 5 * (x1 - x0) + (hash(seed + i * 2.9) - 0.5) * (x1 - x0) * 0.22, cy = lerp(y0, y1, hash(seed + i * 4.3));
    const tw = 0.75 + 0.25 * Math.sin(t * (0.7 + hash(i) * 1.3) + i * 2.1), warm = hash(seed + i * 6.1) > 0.25;
    c.fillStyle = warm ? `rgba(255,214,150,${a * tw})` : `rgba(220,236,255,${a * tw})`; c.fillRect(cx, cy, 1.6 + hash(i * 3) * 1.6, 1.6 + hash(i * 3) * 1.4); }
}
/** small distant hiker silhouette (side view), phone held up to the face (phone 0..1); fill = ink */
function tinyHiker(c: C2, x: number, y: number, h: number, fill: string, dir: number, phone: number, seed: number) {
  c.save(); c.translate(x, y); c.scale(dir, 1); c.fillStyle = fill; c.strokeStyle = fill; c.lineCap = "round";
  const lean = (hash(seed) - 0.5) * 0.06 * h; c.lineWidth = h * 0.075;
  c.beginPath(); c.moveTo(-h * 0.03, 0); c.lineTo(-h * 0.01 + lean, -h * 0.47); c.moveTo(h * 0.05, 0); c.lineTo(h * 0.02 + lean, -h * 0.47); c.stroke(); // legs
  c.beginPath(); c.moveTo(-h * 0.07 + lean, -h * 0.45); c.lineTo(h * 0.07 + lean, -h * 0.45); c.lineTo(h * 0.06 + lean, -h * 0.8); c.lineTo(-h * 0.06 + lean, -h * 0.82); c.closePath(); c.fill(); // torso
  if (hash(seed * 3.1) > 0.5) { c.beginPath(); c.ellipse(-h * 0.1 + lean, -h * 0.66, h * 0.06, h * 0.12, 0, 0, TAU); c.fill(); } // day pack
  c.beginPath(); c.arc(h * 0.01 + lean, -h * 0.9, h * 0.07, 0, TAU); c.fill(); // head
  c.lineWidth = h * 0.05; c.beginPath(); c.moveTo(h * 0.03 + lean, -h * 0.78); if (phone > 0.5) { c.lineTo(h * 0.12 + lean, -h * 0.7); c.lineTo(h * 0.14 + lean, -h * 0.86); } else { c.lineTo(h * 0.05 + lean, -h * 0.6); c.lineTo(h * 0.06 + lean, -h * 0.47); } c.stroke();
  c.restore();
}

// ================================================================== 1 HOOK (and the LOOP frame): night on Broga's summit, a head-high granite boulder,
// a hiker's headlamp lying ALONE in the lalang, still ON, its beam lighting swaying grass. Slow push. [jaga]: the grass beside the lamp bends
// as if something passed (nobody there).
const [HA, HB] = SHOT_RANGE("hook"), JAGA = CUE("jaga"), BROGA_C = CUE("broga");
export const HOOK_CAM0: Cam = { z: 1.05, cx: 540, cy: 960, rot: 0 };
export const HOOK_AMB = 0.075;
const LAMP: P2 = [318, 1066], BLD = { x: 668, y: 994, w: 440, h: 300 }, BEAM_T: P2 = [690, 1000];
const EDGE = (x: number) => 870 + 24 * Math.sin(x * 0.005 + 0.6) - 0.06 * (x - 540);
const PEAK_FAR = (x: number) => 790 - 120 * Math.exp(-Math.pow((x - 150) / 130, 2)) - 70 * Math.exp(-Math.pow((x - 420) / 110, 2)) + 0.00012 * Math.pow(x - 260, 2);
const RANGE1 = (x: number) => 742 - 26 * Math.sin(x * 0.006 + 1.2) - 14 * Math.sin(x * 0.017 + 0.4);
const RANGE2 = (x: number) => 768 - 18 * Math.sin(x * 0.009 + 2.1) - 8 * Math.sin(x * 0.031);
/** the grass "something passed" wave: front runs right→left behind the lamp; returns lean (−: pushed left) for a clump at x */
const BEND_DUR = 1.05, BEND_X0 = 800, BEND_X1 = 120;
function bendAt(x: number, y: number, bt: number | undefined) {
  if (bt === undefined || bt < -0.2) return 0;
  const tp = ((BEND_X0 - x) / (BEND_X0 - BEND_X1)) * BEND_DUR, s = bt - tp, near = Math.exp(-Math.pow((y - 1050) / 95, 2));
  const b = s < 0 ? Math.exp(-Math.pow(s / 0.12, 2)) : 0.65 * Math.exp(-s / 0.45) * Math.cos(s * 5.5) + 0.35;
  return -1.7 * b * near;
}
/** lamp nudge (rad): the lamp rocks once when the passing front reaches it */
const lampNudge = (bt: number | undefined) => { if (bt === undefined) return 0; const s = bt - ((BEND_X0 - LAMP[0]) / (BEND_X0 - BEND_X1)) * BEND_DUR; return s < -0.1 ? 0 : 0.12 * Math.exp(-pos(s) / 0.5) * Math.sin(pos(s) * 7 + 0.3) + 0.05 * sst(0, 0.4, s); };
function hkSky(k: C2, p: Pal) {
  skyGrad(k, p, -150, -150, 1380, 1050, [[0, "#26304a", "#01030a"], [0.55, "#47506a", "#060c1e"], [0.86, "#8a7a74", "#1a1c30"], [1, "#b88a6a", "#3a2a32"]]);
  starField(k, p, -150, -150, 1380, 820, 520, 3, 0.9);
  // milky way: a faint diagonal band of dust + dense stars
  k.save(); k.translate(540, 300); k.rotate(-0.55); const g = k.createLinearGradient(0, -110, 0, 110); g.addColorStop(0, "rgba(200,210,240,0)"); g.addColorStop(0.5, pc(p, "rgba(236,232,220,0.22)", "rgba(110,130,190,0.16)")); g.addColorStop(1, "rgba(200,210,240,0)"); k.fillStyle = g; k.fillRect(-900, -110, 1800, 220);
  for (let i = 0; i < 380; i++) { const x = (hash(i * 2.3) - 0.5) * 1800, y = (hash(i * 7.1) + hash(i * 3.3) - 1) * 90, b = hash(i * 5.9); k.fillStyle = pc(p, `rgba(255,250,240,${0.25 + 0.5 * b})`, `rgba(210,222,255,${0.2 + 0.5 * b})`); k.fillRect(x, y, 1 + b, 1 + b); }
  k.fillStyle = pc(p, "rgba(60,50,60,0.25)", "rgba(0,0,0,0.25)"); for (let i = 0; i < 9; i++) { k.beginPath(); k.ellipse((hash(i * 4.4) - 0.5) * 1500, (hash(i * 6.2) - 0.5) * 40, 90 + 60 * hash(i), 12, 0.05, 0, TAU); k.fill(); } // dust lanes
  k.restore();
  const hz = k.createLinearGradient(0, 640, 0, 820); hz.addColorStop(0, "rgba(255,190,130,0)"); hz.addColorStop(1, pc(p, "rgba(236,170,120,0.55)", "rgba(120,70,60,0.35)")); k.fillStyle = hz; k.fillRect(-150, 640, 1380, 200); // Semenyih glow on the haze
}
function hkFar(k: C2, p: Pal) {
  ridge(k, p, -150, 1230, 900, RANGE1, pc(p, "#5a5a6a", "#0a1024"));
  ridge(k, p, -150, 1230, 900, RANGE2, pc(p, "#4a4c5a", "#080d1e"));
  k.fillStyle = pc(p, "#3e3e48", "#060a18"); k.fillRect(-150, 790, 1380, 120); // valley floor
  for (let i = 0; i < 14; i++) { const x = 560 + hash(i * 3.3) * 560, y = 800 + hash(i * 1.7) * 20; k.fillStyle = pc(p, "rgba(30,30,40,0.6)", "rgba(2,4,10,0.6)"); k.beginPath(); k.ellipse(x, y, 30 + 30 * hash(i), 6, 0, 0, TAU); k.fill(); } // dark oil palm blocks
  // the other Broga peaks along the ridge (left): grassy humps with boulders and the worn trail
  ridge(k, p, -150, 640, 960, PEAK_FAR, pc(p, "#3a3c34", "#050914"), 5);
  ridgeTufts(k, PEAK_FAR, -150, 640, pc(p, "#3a3c34", "#050914"), 9, 5, 5);
  for (const [x, w, h] of [[110, 60, 22], [160, 34, 16], [400, 46, 18], [440, 26, 12]] as [number, number, number][]) { const y = PEAK_FAR(x) + 3; k.fillStyle = pc(p, "#4a4a44", "#0a0f1c"); k.beginPath(); k.ellipse(x, y, w * 0.5, h, 0, Math.PI, TAU); k.fill(); }
  k.strokeStyle = pc(p, "rgba(180,110,80,0.5)", "rgba(40,30,50,0.6)"); k.lineWidth = 1.5; k.setLineDash([5, 4]); k.beginPath(); for (let x = 0; x <= 600; x += 10) { const y = PEAK_FAR(x) + 8 + 6 * Math.sin(x * 0.04); x ? k.lineTo(x, y) : k.moveTo(x, y); } k.stroke(); k.setLineDash([]);
}
function hkGround(k: C2, p: Pal) {
  const g = k.createLinearGradient(0, 840, 0, 1990); g.addColorStop(0, pc(p, "#8a8656", "#0b1424")); g.addColorStop(1, pc(p, "#5a5634", "#050a14")); k.fillStyle = g;
  k.beginPath(); k.moveTo(-150, 1990); for (let x = -150; x <= 1230; x += 8) k.lineTo(x, EDGE(x)); k.lineTo(1230, 1990); k.closePath(); k.fill();
  ridgeTufts(k, EDGE, -150, 1230, pc(p, "#6a6a40", "#081020"), 20, 9, 5);
  // the summit trail: a worn red-earth patch running to the boulder, granite bedrock showing through
  k.fillStyle = pc(p, "#8a5a44", "#140f1e"); k.beginPath(); k.moveTo(-150, 1210); k.bezierCurveTo(120, 1140, 300, 1110, 520, 1036); k.bezierCurveTo(600, 1010, 700, 1000, 820, 990); k.lineTo(840, 1006); k.bezierCurveTo(700, 1030, 560, 1066, 420, 1130); k.bezierCurveTo(260, 1200, 80, 1260, -150, 1300); k.closePath(); k.fill();
  if (lit(p)) { k.strokeStyle = "rgba(90,40,20,0.5)"; k.lineWidth = 1.2; k.beginPath(); for (let i = 0; i < 16; i++) { const q = i / 16, x = lerp(-120, 800, q), y = lerp(1250, 1002, q) + 10 * Math.sin(i); k.moveTo(x - 20, y); k.lineTo(x + 30, y - 6); } k.stroke(); }
  for (const [x, y, w, h] of [[200, 1186, 150, 26], [560, 1046, 110, 16], [-40, 1240, 130, 30]] as [number, number, number, number][]) { k.fillStyle = GRAN2(p); k.beginPath(); k.ellipse(x, y, w * 0.5, h * 0.5, -0.1, 0, TAU); k.fill(); if (lit(p)) { k.strokeStyle = p.ink; k.lineWidth = 1.2; k.stroke(); } } // bedrock slabs
  for (let i = 0; i < 70; i++) { const q = hash(i * 1.3), x = lerp(-100, 820, q) + (hash(i * 4.1) - 0.5) * 40, y = lerp(1250, 1000, q) + (hash(i * 2.2) - 0.5) * 40; k.fillStyle = pc(p, "#d8c8a8", "#1c2540"); k.beginPath(); k.ellipse(x, y, 2 + 3 * hash(i), 1.5 + 1.5 * hash(i), 0, 0, TAU); k.fill(); } // quartz grit
  // static lalang field (back to front), leaving the trail patch and the lamp area to the live grass
  grassField(k, p, -150, 1230, 880, 1000, 220, 26, 50, 11, (x, y) => !(x > 560 && x < 790 && y > 960), 0.15);
  grassField(k, p, -150, 1230, 1000, 1320, 200, 60, 130, 31, (x, y) => !(x > 90 && x < 820 && y > 1000 && y < 1150) && !(y < 1300 && Math.abs(y - (1210 - (x + 150) * 0.2)) < 50), 0.15);
  // the boulder (head-high), a second smaller one right, a low one far left
  granite(k, p, 960, 968, 230, 140, 27, 0.8);
  granite(k, p, BLD.x + 170, BLD.y - 10, 260, 190, 17, 0.8, 1);
  granite(k, p, BLD.x, BLD.y, BLD.w, BLD.h, 13, 1, 1);
  granite(k, p, BLD.x - 160, BLD.y + 6, 150, 80, 19, 0.6, 1);
  granite(k, p, 70, 942, 170, 80, 41, 0.6);
  // a cairn of three small stones on the boulder shoulder, an old trail marker paint dot
  for (const [x, y, r] of [[560, 760, 16], [566, 738, 12], [562, 722, 8]] as [number, number, number][]) { k.fillStyle = GRAN2(p); k.beginPath(); k.ellipse(x, y, r, r * 0.65, 0, 0, TAU); k.fill(); if (lit(p)) { k.strokeStyle = p.ink; k.lineWidth = 1; k.stroke(); } }
  k.fillStyle = pc(p, "rgba(220,60,40,0.6)", "rgba(60,20,30,0.5)"); k.beginPath(); k.ellipse(735, 890, 13, 9, 0.2, 0, TAU); k.fill();
  grassField(k, p, -150, 1230, 1320, 1600, 120, 120, 220, 51, undefined, 0.1);
}
function hkNear(k: C2, p: Pal) {
  const items: [number, number, number][] = []; for (let i = 0; i < 46; i++) items.push([-150 + hash(i * 3.7 + 1) * 1380, 1560 + hash(i * 5.1) * 420, i]); items.sort((a, b) => a[1] - b[1]);
  for (const [x, y, i] of items) lalang(k, p, x, y, 240 + 220 * hash(i * 2.3), (hash(i) - 0.5) * 0.3, 300 + i * 7, i % 2 ? GRASS2(p) : pc(p, "#5e6236", "#060c18"), i % 7 === 0 ? 1 : 0, 4);
}
/** live clumps around the lamp (beam zone), computed once */
const HK_LIVE: [number, number, number, number][] = (() => { const out: [number, number, number, number][] = []; for (let i = 0; i < 46; i++) { const x = 100 + hash(i * 2.31 + 7) * 720, y = 1000 + hash(i * 4.77 + 3) * 150; if (Math.abs(x - LAMP[0]) < 40 && Math.abs(y - LAMP[1]) < 14) continue; out.push([x, y, 70 + 70 * hash(i * 1.7) + (y - 1000) * 0.3, i]); } return out.sort((a, b) => a[1] - b[1]); })();
const HK_NEAR_LIVE: [number, number, number][] = [[-30, 1480, 0], [120, 1700, 1], [980, 1520, 2], [1100, 1760, 3], [60, 1920, 4], [880, 1940, 5], [300, 1850, 6], [700, 1880, 7]];
function headlampProp(c: C2, p: Pal, x: number, y: number, ang: number, t: number) {
  c.save(); c.translate(x, y); c.rotate(ang); c.scale(1.35, 1.35);
  // elastic strap loop lying flat in the grass (perspective ellipse), reflective chevrons, the adjuster buckle
  c.strokeStyle = pc(p, "#2a2a2e", "#04060c"); c.lineWidth = 9; c.beginPath(); c.ellipse(-44, 6, 52, 15, 0.05, 0, TAU); c.stroke();
  c.strokeStyle = pc(p, "rgba(236,236,226,0.75)", "rgba(110,130,170,0.6)"); c.lineWidth = 2; c.setLineDash([6, 8]); c.beginPath(); c.ellipse(-44, 6, 52, 15, 0.05, Math.PI * 0.1, Math.PI * 0.9); c.stroke(); c.setLineDash([]);
  c.fillStyle = pc(p, "#3a3a40", "#060810"); c.fillRect(-100, 2, 12, 9);
  // lamp housing (tilted on its side), battery door seam, switch, lens bezel
  c.fillStyle = pc(p, "#3c3e44", "#080b14"); c.beginPath(); c.roundRect(-8, -16, 34, 28, 7); c.fill();
  c.fillStyle = pc(p, "#c84a2a", "#2a141c"); c.fillRect(-2, -20, 12, 5); // red switch
  if (lit(p)) { c.strokeStyle = p.ink; c.lineWidth = 1.5; c.beginPath(); c.roundRect(-8, -16, 34, 28, 7); c.stroke(); c.strokeStyle = "rgba(220,220,210,0.5)"; c.lineWidth = 1; c.beginPath(); c.moveTo(-4, -10); c.lineTo(18, -10); c.stroke(); }
  c.fillStyle = pc(p, "#8a8c90", "#1a2236"); c.beginPath(); c.ellipse(27, -2, 7, 13, 0, 0, TAU); c.fill();
  const b = flick(t); c.fillStyle = `rgba(245,250,255,${0.85 * b})`; c.beginPath(); c.ellipse(29, -2, 4.5, 10, 0, 0, TAU); c.fill(); // LED lens ON
  c.restore();
  glowDot(c, x + 40 * Math.cos(ang), y + 40 * Math.sin(ang) - 3, 56, 0.6 * flick(t), "235,244,255");
}
/** THE LOOP FRAME. Night on Broga summit: stars + Milky Way, Semenyih glow, the other peaks, a head-high granite boulder, the lone headlamp ON
 *  in the lalang with its beam on the swaying grass. u = shot progress (unused; kept for the B call signature). bendT = seconds since the
 *  "something passed" grass wave began (undefined = still grass, as on hook frame 0). For a seamless loop B may pass t relative to its end. */
export function drawBrogaRidge(c: C2, p: Pal, L: (d: number) => void, t: number, u = 0, bendT?: number) {
  void u; const g0 = gust(t), cr = cricketsOn(Math.max(0, t)), ms = mist(Math.max(0, t));
  // sky (cached) + live: moon with a thin cloud, twinkles, a plane blinking toward KLIA, a bat
  L(0.3); cached(c, p, "h14_hk_sky", -150, -150, 1380, 1050, 0.5, (k) => hkSky(k, p));
  { const mx = 905, my = 175; glowDot(c, mx, my, 150, lit(p) ? 0.35 : 0.28, "220,230,255"); c.fillStyle = pc(p, "#fbf6e8", "#c8d6f4"); c.beginPath(); c.arc(mx, my, 24, 0, TAU); c.fill(); c.fillStyle = pc(p, "#26304a", "#01030a"); c.beginPath(); c.arc(mx + 11, my - 6, 22, 0, TAU); c.fill(); } // crescent
  for (let i = 0; i < 3; i++) { const x = fmod(t * (5 + 2 * i) + i * 470, 1700) - 300, y = 140 + i * 70; c.fillStyle = pc(p, "rgba(90,96,120,0.35)", "rgba(16,22,44,0.55)"); c.beginPath(); c.ellipse(x, y, 160 + 40 * i, 10 + 3 * i, 0, 0, TAU); c.fill(); }
  for (let i = 0; i < 26; i++) { const tw = Math.pow(pos(Math.sin(t * (1.1 + 0.4 * hash(i)) + i * 2.7)), 4); c.fillStyle = `rgba(235,240,255,${0.9 * tw})`; c.beginPath(); c.arc(-100 + hash(i * 8.1) * 1280, -80 + hash(i * 2.9) * 640, 1.2 + 1.6 * tw, 0, TAU); c.fill(); }
  { const q = fmod((t + 3) / 22, 1), x = lerp(1150, -100, q), y = 420 - 60 * q, bl = Math.pow(pos(Math.sin(t * 4.2)), 12); c.fillStyle = "rgba(255,250,240,0.7)"; c.fillRect(x, y, 2, 2); glowDot(c, x, y, 10, bl * 0.9, "255,80,60"); }
  { const q = fmod((t + 1.5) / 6.5, 1); flyer(c, lerp(-80, 1160, q), 600 - 90 * Math.sin(q * 3), 14, 0.5 + 0.5 * Math.sin(t * 9), pc(p, "#141420", "#020308"), true); }
  // valley + far peaks (cached) + live: Semenyih lights, a car on the valley road, a tower light, fog in the valley, fireflies
  L(0.45); cached(c, p, "h14_hk_far", -150, 560, 1380, 420, 0.6, (k) => hkFar(k, p));
  townLights(c, t, 380, 1200, 772, 806, 150, 7, 0.95); townLights(c, t, -100, 420, 790, 812, 40, 19, 0.7);
  { for (let i = 0; i < 18; i++) { const x = 500 + i * 36, y = 812 - i * 1.6; c.fillStyle = "rgba(255,200,130,0.8)"; c.fillRect(x, y, 2, 2); } const q = fmod((t + 2) / 9, 1); glowDot(c, lerp(500, 1150, q), 812 - q * 28, 12, 0.9, "255,246,220"); glowDot(c, lerp(1160, 480, fmod(q + 0.4, 1)), 812 - fmod(q + 0.4, 1) * 28 + 30 * 0, 10, 0.8, "255,90,70"); }
  glowDot(c, 1010, 728, 14, 0.4 + 0.5 * Math.pow(pos(Math.sin(t * 1.6)), 6), "255,60,40");
  fogBand(c, p, 800, 46, (lit(p) ? 0.5 : 0.55) * (0.5 + ms), t, 3, -150, 1230); fogBand(c, p, 830, 40, (lit(p) ? 0.4 : 0.45) * (0.5 + ms), t * 1.3, 8, -150, 1230);
  fireflies(c, t, 10, 380, 1100, 820, 900, 21, 0.3 + 0.6 * cr, 9);
  // summit ground + boulder (cached), mist wisps sliding over the edge
  L(1); cached(c, p, "h14_hk_gnd", -150, 680, 1380, 1310, 0.55, (k) => hkGround(k, p));
  for (let i = 0; i < 4; i++) { const x = fmod(t * (10 + 3 * i) + i * 380, 1700) - 300; c.fillStyle = pc(p, `rgba(220,214,196,${0.16 * (0.5 + ms)})`, `rgba(70,86,116,${0.25 * (0.5 + ms)})`); c.beginPath(); c.ellipse(x, EDGE(x) + 20 + i * 14, 220, 18, 0, 0, TAU); c.fill(); }
  // live on the boulder: a beetle crawling, a moth resting on the lit face, lichen glint
  { const q = sst(0, 1, fmod(t / 9, 1)), bx = lerp(600, 690, q), by = lerp(910, 860, q) + 2 * Math.sin(t * 3); c.save(); c.translate(bx, by); c.rotate(-0.5); c.fillStyle = pc(p, "#1a120c", "#03050a"); c.beginPath(); c.ellipse(0, 0, 7, 4.5, 0, 0, TAU); c.fill(); c.strokeStyle = c.fillStyle as string; c.lineWidth = 1; c.beginPath(); for (const s of [-1, 1]) for (let j = -1; j <= 1; j++) { c.moveTo(j * 3, 0); c.lineTo(j * 4 + Math.sin(t * 8 + j) * 1.5, s * 7); } c.stroke(); c.restore(); }
  { const o = 0.4 + 0.25 * Math.sin(t * 0.7); moth(c, p, 720, 950, 7, o, 0.4); }
  web(c, p, 160, 1010, 34, t, 4, 0.9);
  // the grass in the beam (live): sways in the gust, parts at [jaga]; the lamp lies among it
  const bt = bendT, nud = lampNudge(bt);
  const clump = (x: number, y: number, h: number, i: number) => { const sw = 0.18 * Math.sin(t * 1.25 + i * 0.9) * (0.5 + g0) + 0.06 * Math.sin(t * 2.6 + i * 1.7) + bendAt(x, y, bt); lalang(c, p, x, y, h, sw, 500 + i * 11, [GRASS(p), GRASS3(p), GRASS2(p)][i % 3], i % 4 === 0 ? 2 : 1, 1.8); };
  let lampDrawn = false;
  for (const [x, y, h, i] of HK_LIVE) { if (!lampDrawn && y > LAMP[1] + 4) { headlampProp(c, p, LAMP[0], LAMP[1], -0.08 + nud, t); lampDrawn = true; } clump(x, y, h, i); }
  if (!lampDrawn) headlampProp(c, p, LAMP[0], LAMP[1], -0.08 + nud, t);
  // moths in the beam, dew glints on blades in the beam, seed fluff lifted by the passing (drifts up through the light)
  for (let m = 0; m < 5; m++) { const a = t * (1.0 + 0.25 * m) + m * 2.1, mx = lerp(LAMP[0] + 60, BEAM_T[0], 0.2 + m * 0.17) + Math.cos(a) * 30, my = lerp(LAMP[1] - 10, BEAM_T[1] - 40, 0.2 + m * 0.17) + Math.sin(a * 1.3) * 26 - 20; moth(c, p, mx, my, 4.5, 0.5 + 0.5 * Math.sin(t * 22 + m * 1.3), Math.sin(a) * 0.6); }
  for (let i = 0; i < 22; i++) { const q = hash(i * 3.9), x = lerp(LAMP[0] + 40, BEAM_T[0], q), y = lerp(LAMP[1] - 6, BEAM_T[1] - 30, q) + (hash(i * 7.3) - 0.5) * 60 * q, g = Math.pow(pos(Math.sin(t * 1.4 + i * 2.3)), 6); c.fillStyle = `rgba(250,252,255,${0.85 * g})`; c.beginPath(); c.arc(x, y, 1 + 1.5 * g, 0, TAU); c.fill(); }
  if (bt !== undefined && bt > 0) for (let i = 0; i < 14; i++) { const s0 = (hash(i * 2.2) * 0.9) * BEND_DUR, s = bt - s0; if (s < 0) continue; const x0 = lerp(BEND_X0, BEND_X1, s0 / BEND_DUR) + (hash(i * 5.1) - 0.5) * 60, x = x0 - 18 * s + 10 * Math.sin(s * 2 + i), y = 1000 - 26 * s - 10 * Math.sin(s * 1.6 + i); c.fillStyle = pc(p, `rgba(250,248,240,${0.9 * Math.exp(-s / 2.5)})`, `rgba(200,210,240,${0.7 * Math.exp(-s / 2.5)})`); c.beginPath(); c.ellipse(x, y, 3.2, 1.6, s + i, 0, TAU); c.fill(); }
  // crickets on the near blades (hind leg twitch with the cricket bed)
  cricket(c, p, 860, 1096, 22, cr * Math.pow(pos(Math.sin(t * 9)), 2), -0.2); cricket(c, p, 120, 1132, 18, cr * Math.pow(pos(Math.sin(t * 8.3 + 1)), 2), 0.3);
  L(1); fogBand(c, p, 1060, 60, (lit(p) ? 0.12 : 0.18) * (0.5 + ms), t * 0.7, 5, -150, 1230);
  // near ground: dark lalang under the captions (cached) + a few big live clumps swaying
  L(1.25); cached(c, p, "h14_hk_near", -150, 1060, 1380, 940, 0.45, (k) => hkNear(k, p));
  for (const [x, y, i] of HK_NEAR_LIVE) lalang(c, p, x, y, 330 + 60 * hash(i), 0.14 * Math.sin(t * 0.9 + i) * (0.5 + g0), 700 + i * 5, pc(p, "#4e5230", "#05091a"), i % 3 === 0 ? 1 : 0, 5);
  fg(c, p, L, () => { lalang(c, p, -30, 1300, 620, 0.12 * Math.sin(t * 0.7) * (0.5 + g0), 901, p.fig, 1, 9); lalang(c, p, 1120, 1240, 560, -0.1 + 0.12 * Math.sin(t * 0.8 + 1) * (0.5 + g0), 907, p.fig, 1, 9); }, 7);
}
/** hook lights: moon, Semenyih glow, the lamp's beam on the grass (nudge rad = lamp rocked at [jaga]) */
export function hookLights(t: number, nudge = 0): Light[] {
  const b = flick(t), a = -0.08 + nudge, ox = LAMP[0] + 40 * Math.cos(a), oy = LAMP[1] + 40 * Math.sin(a) - 3;
  const tx = BEAM_T[0], ty = BEAM_T[1] + 360 * Math.sin(nudge);
  return [
    { k: "spot", x: 905, y: 175, r: 900, i: 0.2, col: MOON }, { k: "spot", x: 520, y: 760, r: 600, i: 0.1, col: MOON },
    { k: "spot", x: 930, y: 780, r: 380, i: 0.22, col: WARM },
    { k: "cone", ox, oy, tx, ty, w: 150, r: 240, i: 0.95 * b, col: HEADLAMP, beam: 0.9 },
    { k: "spot", x: ox, y: oy, r: 110, i: 0.55 * b, col: HEADLAMP },
    { k: "spot", x: 540, y: 1560, r: 820, i: 0.1, col: MOON },
  ];
}
function hookShot(): Shot {
  const bendT = (t: number) => (t >= JAGA - 0.25 ? t - JAGA : undefined);
  return {
    name: "hook", a: HA, b: HB, dust: 0.35,
    draw: (c, p, u, t, L) => drawBrogaRidge(c, p, L, t, u, bendT(t)),
    lights: (u, t) => hookLights(t, lampNudge(bendT(t))),
    amb: () => HOOK_AMB,
    cam: (u, t) => ({ z: move(t, HA, JAGA, HOOK_CAM0.z, 1.11) + 0.04 * sst(JAGA, HB, t), cx: move(t, HA, BROGA_C + 1.5, HOOK_CAM0.cx, 500), cy: move(t, HA, JAGA, HOOK_CAM0.cy, 1000), rot: 0 }),
  };
}

// ================================================================== 2 SPLIT: bright morning. Wide follow: the group climbs the red-earth trail through lalang, Azarul last with a pack
// → [mendaki] medium: Azarul slows, stops, lifts his phone to photograph the ridge; the group pulls ahead → [terpisah] wide up the slope: the
// group goes over the crest, he is alone below, looking at his phone → [turun] wide: the trail down to the oil palms, empty.
const [SA, SB] = SHOT_RANGE("split"), MENDAKI = CUE("mendaki"), TERPISAH = CUE("terpisah"), TURUN = CUE("turun");
const SH = sizeFor("adult", "wide"), SM = sizeFor("adult", "medium");
const S_STR = 0.8, S_CS = 0.1, S_X0 = 280, S_Y0 = 1150;
const sPh = (t: number) => walkPhase(t) ?? 0;
const sGY = (x: number) => S_Y0 - S_CS * (x - S_X0);
const sSeg = (t: number) => (t < MENDAKI ? 0 : t < TERPISAH ? 1 : t < TURUN ? 2 : 3);
// Azarul decelerates to a stop in the medium (continuous phase velocity → 0, ends on a step landing = double support)
const STOP0 = MENDAKI + 0.55, PV = (sPh(STOP0 + 0.01) - sPh(STOP0)) / 0.01, PH0 = sPh(STOP0), PH_T = Math.ceil((PH0 + 0.8) / Math.PI) * Math.PI, TD = (2 * (PH_T - PH0)) / PV;
const azPh = (t: number) => { if (t < STOP0) return sPh(t); const s = Math.min(t - STOP0, TD); return PH0 + PV * s - (PV * s * s) / (2 * TD); };
const RAISE0 = STOP0 + TD * 0.7, RAISE1 = RAISE0 + 0.75;
const FR_GAP = [0, 380, 650, 910];
function skyDay(k: C2, p: Pal, x: number, y: number, w: number, h: number, warm = 0) {
  skyGrad(k, p, x, y, w, h, [[0, "#5f7f9e", "#0a1630"], [0.3, "#86a2bc", "#0c1a34"], [0.6, warm ? "#d8d0c0" : "#c8d4d4", "#16284a"], [1, warm ? "#f0d8b0" : "#efe6cc", "#24365a"]]);
  for (let i = 0; i < 9; i++) { const cx = x + hash(i * 3.3) * w, cy = y + 120 + hash(i * 1.9) * h * 0.4; k.fillStyle = pc(p, "rgba(252,248,238,0.75)", "rgba(60,80,120,0.35)"); for (let j = 0; j < 5; j++) { k.beginPath(); k.ellipse(cx + (j - 2) * 46, cy - 18 * Math.sin(j * 0.8) * (j % 2), 70 + 20 * hash(i + j), 22 + 10 * hash(j * 2 + i), 0, 0, TAU); k.fill(); }
    if (lit(p)) { k.fillStyle = "rgba(150,150,160,0.25)"; k.beginPath(); k.ellipse(cx, cy + 14, 150, 10, 0, 0, TAU); k.fill(); } }
}
/** Broga's three peaks in a row (day): lalang humps with boulders, the trail as a thin red line */
const PEAKS = (x: number) => 900 - 230 * Math.exp(-Math.pow((x - 420) / 260, 2)) - 170 * Math.exp(-Math.pow((x - 1050) / 220, 2)) - 120 * Math.exp(-Math.pow((x - 1600) / 240, 2)) + 10 * Math.sin(x * 0.02);
function brogaPeaksDay(k: C2, p: Pal, x0: number, x1: number, yb: number) {
  ridge(k, p, x0, x1, yb, (x) => 780 - 40 * Math.sin(x * 0.004 + 1) - 20 * Math.sin(x * 0.011), pc(p, "#9aa4a8", "#0e1a32")); // far range (haze)
  ridge(k, p, x0, x1, yb, PEAKS, pc(p, "#9c9a5e", "#0b1428"), 6);
  ridgeTufts(k, PEAKS, x0, x1, pc(p, "#8a884e", "#0a1224"), 10, 3, 5);
  if (lit(p)) { k.save(); ridge(k, p, x0, x1, yb, PEAKS, "rgba(0,0,0,0)"); k.clip(); for (let i = 0; i < 900; i++) { const x = x0 + hash(i * 2.3) * (x1 - x0), y = PEAKS(x) + 6 + hash(i * 4.9) * 300; k.strokeStyle = hash(i * 7) > 0.5 ? "rgba(200,190,120,0.55)" : "rgba(110,110,60,0.45)"; k.lineWidth = 1.2; k.beginPath(); k.moveTo(x, y); k.lineTo(x + 2, y - 6); k.stroke(); } k.restore(); }
  for (let i = 0; i < 16; i++) { const x = x0 + hash(i * 5.3 + 2) * (x1 - x0), y = PEAKS(x) + 8 + hash(i * 2.1) * 60; granite(k, p, x, y, 30 + 50 * hash(i), 18 + 26 * hash(i * 3), 200 + i, 0.3); }
  k.strokeStyle = pc(p, "rgba(190,90,60,0.85)", "rgba(40,28,48,0.7)"); k.lineWidth = 2.2; k.beginPath(); for (let x = x0; x <= x1; x += 12) { const y = PEAKS(x) + 14 + 18 * Math.sin(x * 0.009); x === x0 ? k.moveTo(x, y) : k.lineTo(x, y); } k.stroke();
}
function splitFar(k: C2, p: Pal) { skyDay(k, p, -500, -300, 3200, 1300); brogaPeaksDay(k, p, -500, 2700, 1100); }
function splitMid(k: C2, p: Pal) {
  // the slope above the trail: lalang bank with granite boulders, a lone tree (Broga's few trees), rope-rail posts
  const top = (x: number) => sGY(x) - 260 - 60 * Math.sin(x * 0.004 + 0.5);
  ridge(k, p, -500, 3100, 1500, top, pc(p, "#a29c5c", "#0b1526"));
  for (let i = 0; i < 280; i++) { const x = -500 + hash(i * 2.7 + 1) * 3600, y = top(x) + 10 + hash(i * 4.4) * 240; lalang(k, p, x, y, 34 + 40 * hash(i), (hash(i * 9) - 0.5) * 0.3, 40 + i * 3, [GRASS(p), GRASS2(p), GRASS3(p)][i % 3], hash(i) > 0.6 ? 2 : 1, 1.3); }
  for (let i = 0; i < 9; i++) { const x = -300 + i * 410 + 120 * hash(i * 3.1), y = top(x) + 70 + 60 * hash(i); granite(k, p, x, y, 120 + 90 * hash(i * 2), 70 + 50 * hash(i * 5), 60 + i, 0.8); }
  { const x = 1500, y = top(1500) + 40; k.strokeStyle = WOOD(p); k.lineWidth = 10; k.beginPath(); k.moveTo(x, y); k.quadraticCurveTo(x + 10, y - 120, x - 20, y - 230); k.stroke(); k.fillStyle = pc(p, "#6a7a44", "#091222"); for (let j = 0; j < 9; j++) { k.beginPath(); k.ellipse(x - 20 + (hash(j) - 0.5) * 160, y - 250 + (hash(j * 3) - 0.5) * 70, 50, 30, 0, 0, TAU); k.fill(); } }
}
function splitTrail(k: C2, p: Pal) {
  const x0 = -500, x1 = 3100;
  k.fillStyle = pc(p, "#8e8a50", "#091222"); k.beginPath(); k.moveTo(x0, sGY(x0) - 120); for (let x = x0; x <= x1; x += 40) k.lineTo(x, sGY(x) - 120 - 20 * Math.sin(x * 0.01)); k.lineTo(x1, 2100); k.lineTo(x0, 2100); k.closePath(); k.fill();
  // rope handrail posts behind the trail
  const posts: P2[] = []; for (let x = -420; x < x1; x += 360) { const y = sGY(x) - 40; posts.push([x, y - 120]); k.fillStyle = WOOD(p); k.fillRect(x - 6, y - 120, 12, 130); if (lit(p)) { k.strokeStyle = p.ink; k.lineWidth = 1.4; k.strokeRect(x - 6, y - 120, 12, 130); } }
  k.strokeStyle = pc(p, "#d8c49a", "#18223a"); k.lineWidth = 4; for (let i = 0; i < posts.length - 1; i++) { const a = posts[i], b = posts[i + 1]; k.beginPath(); k.moveTo(a[0], a[1] + 6); k.quadraticCurveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 36, b[0], b[1] + 6); k.stroke(); }
  for (let i = 0; i < 90; i++) { const x = x0 + hash(i * 3.3 + 4) * (x1 - x0), y = sGY(x) - 40 - hash(i * 2.2) * 80; lalang(k, p, x, y, 80 + 60 * hash(i), (hash(i * 5) - 0.5) * 0.3, 900 + i, [GRASS(p), GRASS2(p), GRASS3(p)][i % 3], 2, 2); }
  trailSide(k, p, sGY, x0, x1, 170, 7, 1);
  for (let i = 0; i < 150; i++) { const x = x0 + hash(i * 6.1 + 2) * (x1 - x0), y = sGY(x) + 190 + hash(i * 1.3) * 560; lalang(k, p, x, y, 120 + 100 * hash(i) + (y - sGY(x)) * 0.12, (hash(i * 7) - 0.5) * 0.3, 1200 + i * 3, [GRASS(p), GRASS2(p), GRASS3(p)][i % 3], hash(i) > 0.5 ? 2 : 0, 2.6); }
  for (let i = 0; i < 6; i++) { const x = -200 + i * 600 + 100 * hash(i), y = sGY(x) + 420 + 160 * hash(i * 2); granite(k, p, x, y, 200 + 80 * hash(i), 90 + 40 * hash(i * 3), 150 + i, 0.8); }
  // fresh shoe prints of the group in the dust
  if (lit(p)) for (let i = 0; i < 34; i++) { const x = x0 + 60 + i * 105 + 20 * hash(i), y = sGY(x) + 4 + (i % 2) * 6; k.fillStyle = "rgba(110,50,30,0.45)"; k.beginPath(); k.ellipse(x, y, 16, 4, -S_CS, 0, TAU); k.fill(); }
}
// medium: closer trail world (flat), background blurred
const M_X = 330, M_Y = 1770, M_FY = 1120, M_FH = 330;
function medBack(k: C2, p: Pal) {
  skyDay(k, p, -300, -300, 2600, 1300); brogaPeaksDay(k, p, -300, 2300, 1300);
}
function medMid(k: C2, p: Pal) {
  const top = (x: number) => M_FY - 90 - 40 * Math.sin(x * 0.005);
  ridge(k, p, -400, 2600, 1800, top, pc(p, "#a29c5c", "#0b1526"));
  for (let i = 0; i < 200; i++) { const x = -400 + hash(i * 2.9 + 3) * 3000, y = top(x) + 5 + hash(i * 3.4) * 80; lalang(k, p, x, y, 40 + 40 * hash(i), (hash(i * 9) - 0.5) * 0.3, 70 + i * 3, [GRASS(p), GRASS2(p), GRASS3(p)][i % 3], 1, 1.4); }
  for (let i = 0; i < 6; i++) { const x = -200 + i * 520 + 100 * hash(i * 1.7), y = top(x) + 40; granite(k, p, x, y, 90 + 60 * hash(i), 60 + 30 * hash(i * 2), 80 + i, 0.6); }
  trailSide(k, p, () => M_FY, -400, 2600, 60, 17, 0.45);
  for (let i = 0; i < 160; i++) { const x = -400 + hash(i * 5.9 + 1) * 3000, y = M_FY + 70 + hash(i * 1.1) * 500; lalang(k, p, x, y, 70 + 80 * hash(i) + (y - M_FY) * 0.2, (hash(i) - 0.5) * 0.3, 1600 + i, [GRASS(p), GRASS2(p), GRASS3(p)][i % 3], hash(i) > 0.5 ? 2 : 1, 2.2); }
}
function medNear(k: C2, p: Pal) {
  const gy = () => M_Y;
  { const g = k.createLinearGradient(0, M_Y - 230, 0, M_Y - 60); g.addColorStop(0, pc(p, "rgba(142,138,80,0)", "rgba(9,18,34,0)")); g.addColorStop(1, pc(p, "#8e8a50", "#091222")); k.fillStyle = g; k.fillRect(-400, M_Y - 230, 3400, 640); }
  for (let i = 0; i < 70; i++) { const x = -400 + hash(i * 3.7 + 6) * 3400, y = M_Y - 40 - hash(i * 2.6) * 170; lalang(k, p, x, y, 180 + 140 * hash(i), (hash(i * 5) - 0.5) * 0.3, 2100 + i, [GRASS(p), GRASS2(p), GRASS3(p)][i % 3], 2, 3); }
  trailSide(k, p, gy, -400, 3000, 260, 23, 2.2);
}
// terpisah: up the slope to the crest (static)
const CREST = (x: number) => 610 + 0.00042 * Math.pow(x - 820, 2) - 20 * Math.exp(-Math.pow((x - 300) / 200, 2));
const T_AZ: P2 = [250, 1210];
function crestFar(k: C2, p: Pal) { skyDay(k, p, -150, -150, 1380, 900, 1); ridge(k, p, -150, 1230, 900, (x) => 660 - 30 * Math.sin(x * 0.005 + 2), pc(p, "#a8aeb0", "#0e1a32")); }
function crestHill(k: C2, p: Pal) {
  const g = k.createLinearGradient(0, 600, 0, 1990); g.addColorStop(0, pc(p, "#aea664", "#0b1526")); g.addColorStop(1, pc(p, "#7c7a42", "#060c18")); k.fillStyle = g;
  k.beginPath(); k.moveTo(-150, 1990); for (let x = -150; x <= 1230; x += 6) k.lineTo(x, CREST(x)); k.lineTo(1230, 1990); k.closePath(); k.fill();
  ridgeTufts(k, CREST, -150, 1230, pc(p, "#8a884e", "#0a1224"), 14, 7, 4);
  // the trail: from the foreground (left) up to the crest, narrowing; granite steps; roots
  const tp = (q: number): [number, number, number] => [lerp(T_AZ[0] + 80, 830, q) + 90 * Math.sin(q * 3.2), lerp(1300, CREST(830) + 6, Math.pow(q, 0.8)), lerp(150, 12, q)];
  earthRibbon(k, p, tp, 60, 101);
  grassField(k, p, -150, 1230, 640, 1000, 260, 16, 60, 61, (x, y) => { const q = clamp((1300 - y) / 700); const [tx, , w] = tp(q); return Math.abs(x - tx) > w + 10; });
  grassField(k, p, -150, 1230, 1000, 1500, 170, 60, 160, 71, (x, y) => { const q = clamp((1300 - y) / 700); const [tx, , w] = tp(q); return Math.abs(x - tx) > w + 20; });
  for (const [x, y, w, h, s] of [[90, 760, 160, 90, 3], [1000, 700, 140, 70, 5], [620, 940, 120, 60, 9], [960, 1100, 220, 120, 11]] as [number, number, number, number, number][]) granite(k, p, x, y, w, h, 300 + s, 0.8);
  // rope-rail posts climbing along the trail
  for (let i = 1; i < 9; i++) { const [x, y, w] = tp(i / 9); const px = x + w + 30 * (1 - i / 9), ph = 120 * (1 - i / 10); k.fillStyle = WOOD(p); k.fillRect(px - 4 * (1 - i / 10), y - ph, 8 * (1 - i / 10) + 2, ph); }
  k.strokeStyle = pc(p, "#d8c49a", "#18223a"); k.lineWidth = 2.5; k.beginPath(); for (let i = 1; i < 9; i++) { const [x, y, w] = tp(i / 9); const px = x + w + 30 * (1 - i / 9), ph = 120 * (1 - i / 10); i === 1 ? k.moveTo(px, y - ph + 4) : k.lineTo(px, y - ph + 4); } k.stroke();
}
function crestNear(k: C2, p: Pal) { for (let i = 0; i < 40; i++) { const x = -150 + hash(i * 4.4 + 2) * 1380, y = 1480 + hash(i * 2.2) * 500; lalang(k, p, x, y, 220 + 200 * hash(i), (hash(i * 3) - 0.5) * 0.3, 2500 + i, i % 2 ? GRASS2(p) : pc(p, "#6a6a3a", "#060c18"), 2, 4); } }
// turun: looking down the empty trail to the oil palm estate
const DOWN = (q: number): [number, number, number] => [540 + 240 * Math.sin(q * 3.4 + 0.4) * (1 - q * 0.5), lerp(1990, 930, Math.pow(q, 0.7)), lerp(300, 10, Math.pow(q, 0.8))];
function downView(k: C2, p: Pal) {
  skyDay(k, p, -150, -150, 1380, 1000, 1);
  ridge(k, p, -150, 1230, 1100, (x) => 690 - 30 * Math.sin(x * 0.006), pc(p, "#9aa2aa", "#0e1a32"));
  // the valley: oil palm estate in rows, Semenyih rooftops, haze
  k.fillStyle = pc(p, "#6a7a4c", "#0a1426"); k.fillRect(-150, 760, 1380, 300);
  for (let r = 0; r < 9; r++) for (let i = 0; i < 26; i++) { const x = -150 + i * 56 + (r % 2) * 28, y = 770 + r * 22, s = 10 + r * 2.4; k.fillStyle = pc(p, r % 2 ? "#4a5a32" : "#566a3a", "#081020"); k.beginPath(); for (let j = 0; j < 7; j++) { const a = (j / 7) * TAU; k.moveTo(x, y); k.quadraticCurveTo(x + Math.cos(a) * s * 0.6, y + Math.sin(a) * s * 0.3 - s * 0.3, x + Math.cos(a) * s, y + Math.abs(Math.sin(a)) * s * 0.3); } k.lineWidth = 2; k.strokeStyle = k.fillStyle as string; k.stroke(); }
  for (let i = 0; i < 18; i++) { const x = 700 + hash(i * 2.2) * 500, y = 752 + hash(i * 3.1) * 14; k.fillStyle = pc(p, i % 2 ? "#c8664a" : "#e8e0d0", "#141c30"); k.fillRect(x, y, 10 + 8 * hash(i), 6); }
  const hz = k.createLinearGradient(0, 620, 0, 960); hz.addColorStop(0, pc(p, "rgba(236,230,214,0)", "rgba(40,54,84,0)")); hz.addColorStop(0.45, pc(p, "rgba(236,230,214,0.6)", "rgba(40,54,84,0.5)")); hz.addColorStop(1, pc(p, "rgba(236,230,214,0)", "rgba(40,54,84,0)")); k.fillStyle = hz; k.fillRect(-150, 620, 1380, 340);
  // the hillside we look down: lalang, boulders, the trail winding down, rope rail
  const top = (x: number) => 900 + 50 * Math.sin(x * 0.004 + 1);
  const g = k.createLinearGradient(0, 880, 0, 1990); g.addColorStop(0, pc(p, "#a8a060", "#0b1526")); g.addColorStop(1, pc(p, "#7a7640", "#060c18")); k.fillStyle = g;
  k.beginPath(); k.moveTo(-150, 1990); for (let x = -150; x <= 1230; x += 8) k.lineTo(x, top(x)); k.lineTo(1230, 1990); k.closePath(); k.fill();
  earthRibbon(k, p, DOWN, 70, 103);
  for (let i = 0; i < 180; i++) { const q = hash(i * 1.7 + 5), [tx, ty, w] = DOWN(q), side = hash(i * 3.3) > 0.5 ? 1 : -1, x = tx + side * (w + 20 + hash(i * 4.1) * 500), h = 20 + 200 * (1 - q) * (0.6 + 0.6 * hash(i)); lalang(k, p, x, ty, h, (hash(i * 6) - 0.5) * 0.3, 3000 + i, [GRASS(p), GRASS2(p), GRASS3(p)][i % 3], 2, Math.max(1, h * 0.016)); }
  for (const [q, s, sc] of [[0.15, 1, 260], [0.35, -1, 150], [0.62, 1, 80], [0.8, -1, 40]] as [number, number, number][]) { const [x, y, w] = DOWN(q); granite(k, p, x + s * (w + sc * 0.9), y + sc * 0.1, sc * 1.6, sc * 0.8, 400 + q * 10, 0.7); }
  for (let i = 1; i < 10; i++) { const [x, y, w] = DOWN(i / 10); const px = x - w - 26, ph = 160 * Math.pow(1 - i / 10, 1.1) + 6; k.fillStyle = WOOD(p); k.fillRect(px, y - ph, Math.max(2, 10 * (1 - i / 10)), ph); }
}
function splitShot(): Shot {
  return {
    name: "split", a: SA, b: SB, dust: 0.3,
    draw: (c, p, u, t, L) => {
      const seg = sSeg(t), g0 = gust(t);
      if (seg === 0) {
        const ph = sPh(t), panX = walkDistance(ph, SH, { stride: S_STR }), panY = sGY(S_X0 + panX) - S_Y0;
        const lay = (d: number, f: number) => { L(d); c.translate(-panX * f, -panY * f); };
        lay(0.3, 0.06); cached(c, p, "h14_sp_far", -500, -300, 3200, 1400, 0.4, (k) => splitFar(k, p));
        for (let i = 0; i < 3; i++) { const q = fmod((t - SA) * 0.06 + i * 0.33, 1); flyer(c, lerp(1300, -200, q) + panX * 0.06, 260 + 60 * i + 20 * Math.sin(q * 9), 10, 0.5 + 0.5 * Math.sin(t * 7 + i), pc(p, "#3a3028", "#04060e")); } // swiftlets
        fogBand(c, p, 880, 60, lit(p) ? 0.25 : 0.3, t, 4, -500, 2700);
        lay(0.7, 0.55); cached(c, p, "h14_sp_mid", -500, 300, 3600, 1300, 0.45, (k) => splitMid(k, p));
        lay(1, 1); cached(c, p, "h14_sp_trail", -500, 600, 3600, 1500, 0.5, (k) => splitTrail(k, p));
        // live on the trail edge: lalang heads swaying, butterflies, a dragonfly hovering, grasshoppers
        for (let i = 0; i < 18; i++) { const x = -300 + i * 190 + 40 * hash(i), y = sGY(x) - 30; lalang(c, p, x, y, 120 + 40 * hash(i * 2), 0.16 * Math.sin(t * 1.3 + i) * (0.5 + g0), 4000 + i, GRASS3(p), 3, 2); }
        butterfly(c, p, S_X0 + panX + 520 + 60 * Math.sin(t * 0.7), sGY(S_X0 + panX + 520) - 430 + 30 * Math.sin(t * 1.2), 11, t * 9, 0.3 * Math.sin(t), pc(p, "#e8c050", "#1a2440"));
        butterfly(c, p, S_X0 + panX - 180 + 40 * Math.sin(t * 0.9 + 1), sGY(S_X0 + panX - 180) - 260 + 20 * Math.sin(t * 1.4), 8, t * 10 + 1, 0.2, pc(p, "#f4ece0", "#1a2440"));
        { const dx = S_X0 + panX + 200 + 20 * Math.sin(t * 0.8), dy = sGY(dx) - 520 + 10 * Math.sin(t * 1.9); c.strokeStyle = pc(p, "#2a5a8a", "#0a1020"); c.lineWidth = 3; c.beginPath(); c.moveTo(dx - 22, dy); c.lineTo(dx + 14, dy); c.stroke(); c.fillStyle = pc(p, "rgba(230,236,240,0.55)", "rgba(90,110,150,0.4)"); const f = Math.abs(Math.sin(t * 40)); c.beginPath(); c.ellipse(dx, dy - 6 * f, 16, 4, -0.2, 0, TAU); c.ellipse(dx + 4, dy + 5 * f, 14, 3.5, 0.2, 0, TAU); c.fill(); }
        cricket(c, p, S_X0 + panX + 760, sGY(S_X0 + panX + 760) + 230, 24, Math.pow(pos(Math.sin(t * 6)), 2), 0.1);
        // the group (friends ahead, Azarul last with the pack), foot-locked on the slope
        for (let i = 3; i >= 0; i--) {
          const off = i * 0.55, x = S_X0 + FR_GAP[i] + walkDistance(ph + off, SH, { stride: S_STR }), gy = sGY(x);
          groundShadow(c, p, x + 0.05 * SH, gy + 4, 0.18 * SH, 0.022 * SH, 0.35);
          c.save(); c.translate(x, gy); c.transform(1, -S_CS, 0, 1, 0, 0); c.translate(-x, -gy);
          if (i === 0) stanley(c, p, x, gy, SH, p.fig, { dir: 1, walk: ph, stride: S_STR, lean: 0.12, head: 0.02, idle: { t, seed: 3, amount: 0.4 } }, { t, act: "hike", pack: true, seed: 3 });
          else kawan(c, p, x, gy, SH * (0.97 + 0.03 * i), p.fig, { dir: 1, walk: ph + off, stride: S_STR, lean: 0.1, head: i === 2 ? -0.1 + 0.08 * Math.sin(t * 0.7) : 0.02, idle: { t, seed: 10 + i, amount: 0.5 } }, { t, seed: [0, 6, 21, 9][i], act: "stand" });
          c.restore();
        }
        lay(1.35, 1.35); for (let kk = Math.floor((panX * 1.35 - 400) / 300); kk <= Math.ceil((panX * 1.35 + 1500) / 300); kk++) { const x = kk * 300 + 90 * hash(kk), y = 1880 - S_CS * (x - S_X0); lalang(c, p, x, y, 360 + 80 * hash(kk * 3), 0.14 * Math.sin(t * 0.8 + kk) * (0.5 + g0), 5000 + kk, pc(p, "#7a7a42", "#060c18"), 1, 5); }
        fg(c, p, L, () => { lalang(c, p, 1130, 700, 560, -0.2 + 0.1 * Math.sin(t * 0.7) * (0.5 + g0), 911, p.fig, 1, 8); }, 8);
        return;
      }
      if (seg === 1) {
        const ph = azPh(t), panX = walkDistance(ph - azPh(MENDAKI), SM, { stride: S_STR }), kF = M_FH / SM;
        const lay = (d: number, f: number) => { L(d); c.translate(-panX * f, 0); };
        lay(0.3, 0.03); cachedBlur(c, p, "h14_sp_mback", -300, -300, 2600, 1600, 0.35, 6, (k) => medBack(k, p));
        for (let i = 0; i < 4; i++) { const q = fmod((t - SA) * 0.05 + i * 0.25, 1); flyer(c, lerp(1300, -200, q) + panX * 0.03, 300 + 50 * i, 9, 0.5 + 0.5 * Math.sin(t * 7 + i), pc(p, "#3a3028", "#04060e")); }
        lay(0.6, kF); cachedBlur(c, p, "h14_sp_mmid", -400, 700, 3000, 1100, 0.4, 2, (k) => medMid(k, p));
        // the group further up the trail, walking on; after he stops they pull ahead and leave the frame
        for (let i = 1; i <= 3; i++) { const x = 560 + (i - 1) * 190 + panX * kF + walkDistance(sPh(t) - azPh(t), M_FH, { stride: S_STR }) + walkDistance(i * 0.55, M_FH, { stride: S_STR }); groundShadow(c, p, x + 0.05 * M_FH, M_FY + 2, 0.17 * M_FH, 0.02 * M_FH, 0.3);
          kawan(c, p, x, M_FY, M_FH, p.fig, { dir: 1, walk: sPh(t) + i * 0.55, stride: S_STR, lean: 0.1, idle: { t, seed: 10 + i, amount: 0.5 } }, { t, seed: [0, 6, 21, 9][i], act: "stand" }); }
        fogBand(c, p, 1060, 50, lit(p) ? 0.18 : 0.22, t, 6, -400 + panX * kF, 1600 + panX * kF);
        lay(1, 1); cached(c, p, "h14_sp_mnear", -400, 1220, 3400, 900, 0.45, (k) => medNear(k, p));
        // AZARUL (medium): slows, stops on a landed step, lifts his phone to photograph the ridge; screen glow on his face
        const ax = M_X + panX, r = settle(t, RAISE0, RAISE1, 0, 1, 0.05);
        groundShadow(c, p, ax + 0.04 * SM, M_Y + 4, 0.2 * SM, 0.02 * SM, 0.35);
        const W2 = (fx: number, fy: number): P2 => [ax + fx * SM, M_Y - fy * SM];
        const from = W2(0.1, 0.55), to = W2(0.21, 0.865);
        stanley(c, p, ax, M_Y, SM, p.fig, { dir: 1, walk: ph, stride: S_STR, lean: lerp(0.1, 0.02, r), head: lerp(0.04, -0.04, r), reachB: [lerp(from[0], to[0], r), lerp(from[1], to[1], r)], holdAngB: lerp(2.5, Math.PI - 0.12, r), torchOn: r, gripB: "phone", idle: { t, seed: 3, amount: 0.35 } }, { t, act: "phone", pack: true, seed: 3 });
        // live: lalang heads at his knees swaying, seed fluff drifting, a bee
        for (let i = 0; i < 9; i++) { const x = -200 + i * 260 + panX + 60 * hash(i), y = M_Y + 70 + 30 * hash(i * 2); lalang(c, p, x, y, 260 + 60 * hash(i * 3), 0.16 * Math.sin(t * 1.1 + i) * (0.5 + g0), 6000 + i, i % 2 ? GRASS3(p) : GRASS(p), 3, 3); }
        L(1); for (let i = 0; i < 12; i++) { const q = fmod(t * 0.07 + i / 12, 1), x = lerp(-50, 1130, q) + 30 * Math.sin(t + i), y = 600 + hash(i * 2.2) * 700 - q * 120; c.fillStyle = pc(p, "rgba(252,250,240,0.85)", "rgba(180,190,220,0.5)"); c.beginPath(); c.ellipse(x, y, 4, 2, t + i, 0, TAU); c.fill(); }
        { const bx = 860 + 40 * Math.sin(t * 1.7), by = 1320 + 25 * Math.sin(t * 2.3); c.fillStyle = pc(p, "#2a2010", "#03050a"); c.beginPath(); c.ellipse(bx, by, 6, 4, 0, 0, TAU); c.fill(); c.fillStyle = pc(p, "rgba(240,240,240,0.6)", "rgba(120,140,180,0.4)"); const f = Math.abs(Math.sin(t * 60)); c.beginPath(); c.ellipse(bx - 2, by - 5 * f, 5, 2, -0.4, 0, TAU); c.fill(); }
        fg(c, p, L, () => { lalang(c, p, 1120, 1500, 700, -0.15 + 0.1 * Math.sin(t * 0.8) * (0.5 + g0), 921, p.fig, 1, 10); }, 9);
        return;
      }
      if (seg === 2) {
        L(0.3); cached(c, p, "h14_sp_cfar", -150, -150, 1380, 1050, 0.45, (k) => crestFar(k, p));
        for (let i = 0; i < 3; i++) { const q = fmod((t - TERPISAH) * 0.08 + i * 0.3, 1); flyer(c, lerp(1250, -150, q), 220 + 60 * i, 9, 0.5 + 0.5 * Math.sin(t * 7 + i), pc(p, "#3a3028", "#04060e")); }
        // the friends on the crest: walking right, dropping out of sight over it (the hill is drawn after them)
        const tt = t - TERPISAH, FH = 170;
        for (let i = 0; i < 3; i++) { const x = 800 + i * 64 + 95 * tt, y = CREST(Math.min(x, 820)) + pos(x - 830) * 1.5; kawan(c, p, x, y + 4, FH, p.fig, { dir: 1, walk: sPh(t) + i * 0.55, stride: S_STR, lean: 0.08, idle: { t, seed: 10 + i, amount: 0.5 } }, { t, seed: [6, 21, 9][i], act: "stand" }); }
        L(0.8); cached(c, p, "h14_sp_chill", -150, 560, 1380, 1430, 0.5, (k) => crestHill(k, p));
        for (let i = 0; i < 12; i++) { const x = 300 + i * 70 + 30 * hash(i), y = CREST(x) + 30 + 40 * hash(i * 2); lalang(c, p, x, y, 30 + 20 * hash(i), 0.2 * Math.sin(t * 1.3 + i) * (0.5 + g0), 7000 + i, GRASS3(p), 2, 1.3); }
        fogBand(c, p, 700, 40, lit(p) ? 0.2 : 0.24, t, 9);
        // AZARUL alone below, phone at his chest, looking at it (screen glow), a cicada on the rail post, a butterfly
        L(1); groundShadow(c, p, T_AZ[0] + 0.04 * SH, T_AZ[1] + 4, 0.2 * SH, 0.022 * SH, 0.35);
        stanley(c, p, T_AZ[0], T_AZ[1], SH, p.fig, { dir: 1, torchOn: 0.8, head: 0.32 + 0.04 * Math.sin(t * 0.6), idle: { t, seed: 3, amount: 0.5 } }, { t, act: "phone", pack: true, seed: 3 });
        butterfly(c, p, 600 + 50 * Math.sin(t * 0.8), 980 + 30 * Math.sin(t * 1.3), 10, t * 9, 0.3, pc(p, "#e8c050", "#1a2440"));
        for (let i = 0; i < 6; i++) { const x = 420 + i * 110, y = 1240 + 40 * hash(i); lalang(c, p, x, y, 140 + 40 * hash(i), 0.16 * Math.sin(t * 1.1 + i) * (0.5 + g0), 7100 + i, GRASS(p), 2, 2.4); }
        L(1.3); cached(c, p, "h14_sp_cnear", -150, 880, 1380, 1120, 0.45, (k) => crestNear(k, p));
        fg(c, p, L, () => { lalang(c, p, -20, 1100, 600, 0.15 + 0.1 * Math.sin(t * 0.7) * (0.5 + g0), 931, p.fig, 1, 9); }, 8);
        return;
      }
      // seg 3: the trail down, empty
      L(0.8); cached(c, p, "h14_sp_down", -150, -150, 1380, 2140, 0.5, (k) => downView(k, p));
      for (let i = 0; i < 2; i++) { const q = fmod((t - TURUN) * 0.1 + i * 0.5, 1); flyer(c, lerp(-100, 1200, q), 560 + 40 * i, 14, 0.5 + 0.5 * Math.sin(t * 2 + i), pc(p, "#3a3028", "#04060e")); } // kites circling
      fogBand(c, p, 820, 60, lit(p) ? 0.3 : 0.32, t, 12);
      L(1); for (let i = 0; i < 14; i++) { const q = 0.05 + i * 0.05, [x, y, w] = DOWN(q); for (const s of [-1, 1]) lalang(c, p, x + s * (w + 30), y, 40 + 220 * (1 - q), 0.2 * Math.sin(t * 1.2 + i + s) * (0.5 + g0), 7200 + i * 2 + s, GRASS3(p), 2, Math.max(1.2, 4 * (1 - q))); }
      fg(c, p, L, () => { lalang(c, p, 1120, 1600, 640, -0.15 + 0.1 * Math.sin(t * 0.8) * (0.5 + g0), 941, p.fig, 1, 9); lalang(c, p, -40, 1500, 600, 0.15, 943, p.fig, 1, 9); }, 8);
    },
    lights: (u, t) => {
      const seg = sSeg(t);
      if (seg === 0) return [{ k: "spot", x: 1000, y: 420, r: 1500, i: 0.62, col: NOON }, { k: "spot", x: 600, y: 1000, r: 900, i: 0.35, col: NOON }, { k: "spot", x: 540, y: 1650, r: 800, i: 0.22, col: SUNRISE }];
      if (seg === 1) { const r = settle(t, RAISE0, RAISE1, 0, 1, 0.05); return [{ k: "spot", x: 1000, y: 420, r: 1500, i: 0.62, col: NOON }, { k: "spot", x: 500, y: 1100, r: 900, i: 0.3, col: NOON }, { k: "spot", x: M_X + 0.2 * SM, y: M_Y - 0.88 * SM, r: 160, i: 0.25 * r, col: PHONE }]; }
      if (seg === 2) return [{ k: "spot", x: 950, y: 420, r: 1500, i: 0.6, col: NOON }, { k: "spot", x: 700, y: 900, r: 900, i: 0.3, col: SUNRISE }, { k: "spot", x: T_AZ[0] + 0.15 * SH, y: T_AZ[1] - 0.66 * SH, r: 120, i: 0.2, col: PHONE }];
      return [{ k: "spot", x: 900, y: 400, r: 1500, i: 0.58, col: NOON }, { k: "spot", x: 540, y: 1300, r: 1000, i: 0.32, col: SUNRISE }];
    },
    amb: (u, t) => (sSeg(t) === 3 ? 0.42 : 0.45),
    cam: (u, t) => {
      const seg = sSeg(t);
      if (seg === 0) return { z: move(t, SA, MENDAKI, 1.05, 1.08), cx: 560, cy: 900, rot: 0 };
      if (seg === 1) return { z: move(t, MENDAKI, TERPISAH, 1.05, 1.1), cx: 540, cy: move(t, MENDAKI, TERPISAH, 1000, 980), rot: 0 };
      if (seg === 2) return { z: move(t, TERPISAH, TURUN, 1.06, 1.1), cx: move(t, TERPISAH, TURUN, 560, 600), cy: 900, rot: 0 };
      return { z: move(t, TURUN, SB + 0.5, 1.05, 1.08), cx: 540, cy: move(t, TURUN, SB + 0.5, 920, 960), rot: 0 };
    },
  };
}

// ================================================================== 3 REPORT: dusk at the trailhead (oil palms, BUKIT BROGA sign, parked cars): a rescuer radios it in at [laporan]
// → [pasukan] the SAR / MOSAR line climbs the trail in the falling dark, headlamps on, beams crossing in the fog (walkPhase from 1.4 s in).
const [RA, RB] = SHOT_RANGE("report"), LAPORAN = CUE("laporan"), PASUKAN = CUE("pasukan");
const RH = sizeFor("adult", "wide"), R_STR = 0.75, R_CS = 0.3, R_X0 = 150, R_Y0 = 1190, R_H = 600, R_GAP = 270;
const rPh = (t: number) => walkPhase(t) ?? 0;
const rGY = (x: number) => R_Y0 - R_CS * (x - R_X0);
function skyDusk(k: C2, p: Pal, x: number, y: number, w: number, h: number) {
  skyGrad(k, p, x, y, w, h, [[0, "#3a4262", "#02040c"], [0.5, "#7a6a80", "#0a1024"], [0.8, "#d08a70", "#2a1a2a"], [1, "#e8a878", "#3a2228"]]);
  starField(k, p, x, y, w, h * 0.4, 70, 9, 0.6);
}
const BHILL = (x: number) => 700 - 260 * Math.exp(-Math.pow((x - 560) / 300, 2)) - 90 * Math.exp(-Math.pow((x - 920) / 160, 2)) + 6 * Math.sin(x * 0.03);
function trailheadBack(k: C2, p: Pal) {
  skyDusk(k, p, -150, -150, 1380, 1100);
  ridge(k, p, -150, 1230, 1000, BHILL, pc(p, "#5a5a48", "#060b18"), 5);
  ridgeTufts(k, BHILL, -150, 1230, pc(p, "#5a5a48", "#060b18"), 10, 11, 4);
  for (const [x, w, h] of [[520, 70, 26], [600, 40, 18], [880, 50, 18], [300, 36, 12]] as [number, number, number][]) { const y = BHILL(x) + 4; k.fillStyle = pc(p, "#6a665a", "#0a0f1c"); k.beginPath(); k.ellipse(x, y, w * 0.5, h, 0, Math.PI, TAU); k.fill(); } // summit boulders
  k.strokeStyle = pc(p, "rgba(190,100,70,0.7)", "rgba(40,28,48,0.6)"); k.lineWidth = 2; k.beginPath(); const z: P2[] = [[420, 880], [620, 820], [480, 740], [640, 660], [540, 560], [600, 470]]; z.forEach(([x, y], i) => (i ? k.lineTo(x, y) : k.moveTo(x, y))); k.stroke(); // trail zigzag
}
function trailheadMid(k: C2, p: Pal) {
  // the estate edge, ground, the start of the trail (stone steps + arch of posts), signboard, bins, a pondok with a bulb
  k.fillStyle = pc(p, "#6a5a40", "#070c18"); k.fillRect(-150, 940, 1380, 1050);
  const g = k.createLinearGradient(0, 940, 0, 1990); g.addColorStop(0, pc(p, "#9a6a4a", "#0c1020")); g.addColorStop(1, pc(p, "#6a4430", "#060a14")); k.fillStyle = g; k.fillRect(-150, 960, 1380, 1030);
  for (let i = 0; i < 400; i++) { const x = -150 + hash(i * 2.3) * 1380, y = 960 + Math.pow(hash(i * 4.1), 1.3) * 1000; k.fillStyle = i % 3 ? pc(p, "#c8a888", "#1a2236") : pc(p, "#5a3a24", "#05070e"); k.beginPath(); k.ellipse(x, y, 2 + 3 * hash(i) * (y / 1000), 1.4 + hash(i * 2) * (y / 1000), 0, 0, TAU); k.fill(); } // gravel
  if (lit(p)) { k.strokeStyle = "rgba(60,36,20,0.4)"; k.lineWidth = 3; for (let i = 0; i < 4; i++) { k.beginPath(); k.moveTo(600 + i * 60, 960); k.quadraticCurveTo(700 + i * 90, 1200, 1100 + i * 40, 1500); k.stroke(); } } // tyre tracks
  // stone steps up into the lalang (centre-left, behind)
  for (let i = 0; i < 6; i++) { const y = 945 - i * 12, w = 90 - i * 8; k.fillStyle = GRAN(p); k.fillRect(430 - w / 2, y, w, 9); if (lit(p)) { k.strokeStyle = p.ink; k.lineWidth = 1; k.strokeRect(430 - w / 2, y, w, 9); } }
  grassField(k, p, -150, 1230, 900, 960, 90, 20, 40, 81, (x) => Math.abs(x - 430) > 60);
  // signboard BUKIT BROGA on two posts
  { const x = 290, y = 800, w = 300, h = 96; k.fillStyle = pc(p, "#9a9a94", "#1a2440"); k.fillRect(x + 30, y + h, 9, 70); k.fillRect(x + w - 40, y + h, 9, 70);
    k.fillStyle = pc(p, "#3a5a3a", "#0e1424"); k.fillRect(x, y, w, h); k.strokeStyle = pc(p, "#f4ecda", "#4a5a7a"); k.lineWidth = 3; k.strokeRect(x + 6, y + 6, w - 12, h - 12);
    k.fillStyle = pc(p, "#f4ecda", "#6a7a9a"); k.font = "700 40px 'DejaVu Sans', Arial, sans-serif"; k.textAlign = "center"; k.textBaseline = "middle"; k.fillText("BUKIT BROGA", x + w / 2, y + h * 0.42);
    k.font = "600 17px 'DejaVu Sans', Arial, sans-serif"; k.fillText("SEMENYIH · SELANGOR", x + w / 2, y + h * 0.78); k.textAlign = "start"; k.textBaseline = "alphabetic";
    if (lit(p)) { k.strokeStyle = p.ink; k.lineWidth = 2; k.strokeRect(x, y, w, h); k.fillStyle = "rgba(120,70,30,0.35)"; k.fillRect(x + w - 60, y + h - 7, 40, 7); } }
  // two rubbish bins, a small notice board, the pondok (shelter) with its bulb
  for (const x of [610, 656]) { k.fillStyle = pc(p, x === 560 ? "#3a6a4a" : "#a85a2a", "#0e1424"); k.beginPath(); k.roundRect(x, 900, 38, 58, 4); k.fill(); k.fillStyle = shade(p, 0.4); k.fillRect(x - 2, 896, 42, 8); if (lit(p)) { k.strokeStyle = p.ink; k.lineWidth = 1.4; k.strokeRect(x, 900, 38, 58); } }
  { k.fillStyle = WOOD(p); k.fillRect(80, 860, 6, 90); k.fillRect(210, 860, 6, 90); k.fillStyle = pc(p, "#7a3a2a", "#0e1020"); k.beginPath(); k.moveTo(60, 866); k.lineTo(148, 820); k.lineTo(236, 866); k.closePath(); k.fill(); k.fillStyle = pc(p, "#c8b088", "#141c30"); k.fillRect(92, 900, 112, 10); if (lit(p)) { k.strokeStyle = p.ink; k.lineWidth = 1.4; k.beginPath(); k.moveTo(60, 866); k.lineTo(148, 820); k.lineTo(236, 866); k.stroke(); } }
  // foreground: puddles (catch the bulb + sky), a fallen oil palm frond, SAR gear (rope coil, duffel), tyre ruts, kerb stones
  for (const [x, y, w] of [[330, 1460, 150], [800, 1620, 190], [140, 1760, 120], [620, 1330, 90]] as [number, number, number][]) { k.fillStyle = pc(p, "#8a8a96", "#141e38"); k.beginPath(); k.ellipse(x, y, w, w * 0.16, 0.03, 0, TAU); k.fill(); k.fillStyle = pc(p, "rgba(240,190,150,0.45)", "rgba(80,90,130,0.4)"); k.beginPath(); k.ellipse(x - w * 0.2, y - 2, w * 0.4, w * 0.04, 0, 0, TAU); k.fill(); if (lit(p)) { k.strokeStyle = "rgba(40,26,16,0.5)"; k.lineWidth = 1.5; k.beginPath(); k.ellipse(x, y, w, w * 0.16, 0.03, 0, TAU); k.stroke(); } }
  { k.strokeStyle = pc(p, "#6a5a36", "#070c18"); k.lineWidth = 7; k.beginPath(); k.moveTo(-60, 1880); k.quadraticCurveTo(200, 1780, 460, 1830); k.stroke(); k.lineWidth = 2.4; k.beginPath(); for (let i = 0; i < 30; i++) { const q = i / 30, x = lerp(-40, 450, q), y = 1860 - 60 * Math.sin(q * 2.6) + 10 * q; for (const sd of [-1, 1]) { k.moveTo(x, y); k.quadraticCurveTo(x + 20, y + sd * 40, x + 40 + 20 * hash(i), y + sd * (70 - 40 * q)); } } k.stroke(); }
  { k.strokeStyle = pc(p, "#d8a050", "#20202e"); k.lineWidth = 6; for (let i = 0; i < 5; i++) { k.beginPath(); k.ellipse(470, 1262 - i * 5, 54 - i * 3, 16 - i, 0, 0, TAU); k.stroke(); } k.fillStyle = pc(p, "#c8442a", "#1a1020"); k.beginPath(); k.roundRect(530, 1226, 120, 52, 16); k.fill(); k.fillStyle = shade(p, 0.4); k.fillRect(540, 1248, 100, 4); if (lit(p)) { k.strokeStyle = p.ink; k.lineWidth = 1.6; k.beginPath(); k.roundRect(530, 1226, 120, 52, 16); k.stroke(); } }
  for (let i = 0; i < 9; i++) { const x = -100 + i * 160, y = 1980 - 40 * hash(i); granite(k, p, x, y, 90 + 40 * hash(i * 2), 36 + 20 * hash(i * 3), 600 + i, 0.4); }
}
function rescueSlopeBack(k: C2, p: Pal) {
  skyDusk(k, p, -400, -300, 3200, 1500);
  ridge(k, p, -400, 2800, 1300, (x) => 820 - 30 * Math.sin(x * 0.004 + 1), pc(p, "#504a5a", "#070c1c"));
  k.fillStyle = pc(p, "#3a3640", "#050914"); k.fillRect(-400, 860, 3200, 400);
}
function rescueSlope(k: C2, p: Pal) {
  const x0 = -400, x1 = 3400, top = (x: number) => rGY(x) - 300 - 80 * Math.sin(x * 0.003 + 0.4);
  ridge(k, p, x0, x1, 2400, top, pc(p, "#7a7448", "#0a1222"), 10);
  ridgeTufts(k, top, x0, x1, pc(p, "#6a6a40", "#081020"), 16, 21, 6);
  for (let i = 0; i < 260; i++) { const x = x0 + hash(i * 2.9 + 8) * (x1 - x0), y = top(x) + 10 + hash(i * 3.4) * 260; lalang(k, p, x, y, 40 + 50 * hash(i), (hash(i * 9) - 0.5) * 0.3, 80 + i * 3, [GRASS(p), GRASS2(p), GRASS3(p)][i % 3], hash(i) > 0.6 ? 2 : 1, 1.5); }
  for (let i = 0; i < 9; i++) { const x = x0 + 200 + i * 430 + 100 * hash(i), y = top(x) + 120 + 60 * hash(i * 2); granite(k, p, x, y, 150 + 80 * hash(i), 90 + 40 * hash(i * 3), 500 + i, 0.8); }
  const posts: P2[] = []; for (let x = x0 + 80; x < x1; x += 340) { const y = rGY(x) - 30; posts.push([x, y - 120]); k.fillStyle = WOOD(p); k.fillRect(x - 6, y - 120, 12, 130); }
  k.strokeStyle = pc(p, "#d8c49a", "#18223a"); k.lineWidth = 4; for (let i = 0; i < posts.length - 1; i++) { const a = posts[i], b = posts[i + 1]; k.beginPath(); k.moveTo(a[0], a[1] + 6); k.quadraticCurveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 36, b[0], b[1] + 6); k.stroke(); }
  trailSide(k, p, rGY, x0, x1, 150, 31, 1);
  for (let i = 0; i < 160; i++) { const x = x0 + hash(i * 6.3 + 3) * (x1 - x0), y = rGY(x) + 170 + hash(i * 1.5) * 700; lalang(k, p, x, y, 110 + 110 * hash(i), (hash(i * 7) - 0.5) * 0.3, 1300 + i * 3, [GRASS(p), GRASS2(p), GRASS3(p)][i % 3], hash(i) > 0.5 ? 2 : 0, 2.6); }
}
function reportShot(): Shot {
  const JK: (Joints | null)[] = [];
  const seg = (t: number) => (t < PASUKAN ? 0 : 1);
  return {
    name: "report", a: RA, b: RB, dust: 0.45,
    draw: (c, p, u, t, L) => {
      JK.length = 0; const cr = cricketsOn(t), g0 = gust(t), br = breeze(t);
      if (seg(t) === 0) {
        L(0.4); cached(c, p, "h14_rp_back", -150, -150, 1380, 1100, 0.45, (k) => trailheadBack(k, p));
        for (let i = 0; i < 3; i++) { const q = fmod((t - RA) * 0.12 + i * 0.3, 1); flyer(c, lerp(-100, 1200, q), 300 + 60 * i + 20 * Math.sin(q * 6), 9, 0.5 + 0.5 * Math.sin(t * 8 + i), pc(p, "#2a2228", "#020308"), true); } // fruit bats
        glowDot(c, 600, 470, 14, 0.5 + 0.4 * Math.sin(t * 0.9), "255,236,200"); // a late hiker's torch high on the hill
        fogBand(c, p, 900, 50, lit(p) ? 0.25 : 0.3, t, 7);
        L(0.7); for (let i = 0; i < 9; i++) { const x = -100 + i * 150 + 40 * hash(i), h = 300 + 100 * hash(i * 2); sawit(c, p, x, 950, h, pc(p, "#3a3a2a", "#060a16"), { t, seed: 800 + i, sway: 0.6 * br, fruit: i % 3 === 0 }); }
        L(0.85); cached(c, p, "h14_rp_mid", -150, 780, 1380, 1210, 0.5, (k) => trailheadMid(k, p));
        // pondok bulb + moths, cars (one with its parking lights on), fireflies at the estate edge
        glowDot(c, 148, 872, 40, 0.9, "255,214,160"); for (let m = 0; m < 6; m++) { const a = t * (1.3 + 0.2 * m) + m * 1.7; moth(c, p, 148 + Math.cos(a) * 26, 880 + Math.sin(a * 1.4) * 16, 3, 0.5 + 0.5 * Math.sin(t * 22 + m), Math.sin(a)); }
        kereta(c, p, 1010, 1010, 400, pc(p, "#7a7e88", "#0c1426"), { t, dir: -1, headlight: 0.35, dusty: 0.5 });
        kereta(c, p, 770, 985, 330, pc(p, "#a8a8a0", "#101a2e"), { t, dir: 1, headlight: 0, dusty: 0.4 });
        fireflies(c, t, 10, 0, 1080, 860, 960, 51, 0.3 + 0.6 * cr, 10);
        L(1);
        // a worried friend on the phone; the rescuer radios it in at [laporan]; another checks his headlamp; a third behind with a torch
        { const x = 190, y = 1190, H2 = RH * 0.96; groundShadow(c, p, x, y + 4, 0.18 * H2, 0.022 * H2, 0.4); JK[0] = kawan(c, p, x, y, H2, p.fig, { dir: 1, head: 0.1 + 0.04 * Math.sin(t * 0.5), idle: { t, seed: 41, amount: 0.6 } }, { t, seed: 6, act: "phone" }); }
        { const x = 1030, y = 1080, H2 = RH * 0.74; groundShadow(c, p, x, y + 4, 0.18 * H2, 0.022 * H2, 0.4); JK[3] = penyelamat(c, p, x, y, H2, p.fig, { dir: -1, idle: { t, seed: 47, amount: 0.5 } }, { t, seed: 47, act: "torch" }); }
        { const x = 890, y = 1140, H2 = RH * 0.9, lk = settle(t, LAPORAN, LAPORAN + 0.9, 0.15, -0.1); groundShadow(c, p, x, y + 4, 0.18 * H2, 0.022 * H2, 0.4); JK[2] = penyelamat(c, p, x, y, H2, p.fig, { dir: -1, head: lk, idle: { t, seed: 45, amount: 0.5 } }, { t, seed: 45, act: "stand" }); }
        { const x = 700, y = 1170, H2 = RH; groundShadow(c, p, x, y + 4, 0.18 * H2, 0.022 * H2, 0.45); JK[1] = penyelamat(c, p, x, y, H2, p.fig, { dir: -1, head: 0.04, idle: { t, seed: 43, amount: 0.5 } }, { t, seed: 43, act: "radio" }); }
        // radio LED blinks with the crackle
        if (JK[1]) { const a = handAnchor(JK[1], "B"), bl = t > LAPORAN - 0.1 ? 0.5 + 0.5 * Math.pow(pos(Math.sin((t - LAPORAN) * 9)), 2) : 0.15; glowDot(c, a.x, a.y - 0.04 * RH, 12, bl, "120,255,140"); }
        L(1.3); for (let i = 0; i < 7; i++) { const x = -100 + i * 200 + 60 * hash(i), y = 1700 + 120 * hash(i * 2); lalang(c, p, x, y, 300 + 80 * hash(i), 0.12 * Math.sin(t * 0.8 + i) * (0.5 + g0), 8000 + i, pc(p, "#4e5230", "#05091a"), 2, 4); }
        fg(c, p, L, () => { c.fillRect(1050, -100, 40, 1100); lalang(c, p, -40, 1500, 560, 0.15, 951, p.fig, 1, 9); }, 8);
        return;
      }
      // seg 1: the SAR line climbing (follow-pan), headlamps on, beams in the fog
      const ph = rPh(t), panX = walkDistance(ph, R_H, { stride: R_STR }), panY = rGY(R_X0 + panX) - R_Y0;
      const lay = (d: number, f: number) => { L(d); c.translate(-panX * f, -panY * f); };
      lay(0.3, 0.05); cached(c, p, "h14_rp_sback", -400, -300, 3200, 1600, 0.4, (k) => rescueSlopeBack(k, p));
      townLights(c, t, -400 + panX * 0.05, 1500 + panX * 0.05, 870, 940, 120, 33, 0.7 * sst(PASUKAN - 0.5, RB, t) + 0.25);
      fogBand(c, p, 900, 60, lit(p) ? 0.35 : 0.4, t, 3, -400, 2800);
      lay(1, 1); cached(c, p, "h14_rp_slope", -400, -250, 3800, 2650, 0.45, (k) => rescueSlope(k, p));
      for (let i = 0; i < 16; i++) { const x = R_X0 - 300 + i * 220 + 50 * hash(i), y = rGY(x) - 30; lalang(c, p, x, y, 110 + 40 * hash(i), 0.18 * Math.sin(t * 1.2 + i) * (0.5 + g0), 8100 + i, GRASS3(p), 2, 2); }
      fireflies(c, t, 10, R_X0 + panX - 200, R_X0 + panX + 1200, rGY(R_X0 + panX) - 600, rGY(R_X0 + panX) - 200, 61, 0.3 + 0.6 * cr, 10);
      for (let i = 3; i >= 0; i--) {
        const off = i * 0.6, x = R_X0 + i * R_GAP + walkDistance(ph + off, R_H, { stride: R_STR }), gy = rGY(x), hd = 0.12 + 0.14 * Math.sin(t * 0.55 + i * 1.9);
        groundShadow(c, p, x + 0.05 * R_H, gy + 4, 0.17 * R_H, 0.02 * R_H, 0.35);
        c.save(); c.translate(x, gy); c.transform(1, -R_CS, 0, 1, 0, 0); c.translate(-x, -gy);
        const J = penyelamat(c, p, x, gy, R_H * (1 - 0.02 * i), p.fig, { dir: 1, walk: ph + off, stride: R_STR, lean: 0.14, head: hd, idle: { t, seed: 60 + i, amount: 0.4 } }, { t, seed: 60 + i, act: i === 1 ? "torch" : "stand" });
        c.restore(); JK[i] = J;
        const hl = headlampOf(J), hy = gy + (hl.y - gy) - R_CS * (hl.x - x); glowDot(c, hl.x, hy, 18, 0.9 * flick(t + i), "240,246,255");
      }
      lay(1.35, 1.35); for (let kk = Math.floor((panX * 1.35 - 400) / 280); kk <= Math.ceil((panX * 1.35 + 1500) / 280); kk++) { const x = kk * 280 + 90 * hash(kk), y = 1900 - R_CS * (x - R_X0); lalang(c, p, x, y, 360 + 80 * hash(kk * 3), 0.14 * Math.sin(t * 0.8 + kk) * (0.5 + g0), 9000 + kk, pc(p, "#4e5230", "#05091a"), 1, 5); }
      L(1); fogBand(c, p, 760, 80, lit(p) ? 0.22 : 0.3, t, 15); fogBand(c, p, 1000, 70, lit(p) ? 0.16 : 0.22, t * 1.2, 17);
      fg(c, p, L, () => { lalang(c, p, 1130, 900, 600, -0.2 + 0.1 * Math.sin(t * 0.7) * (0.5 + g0), 961, p.fig, 1, 9); }, 8);
    },
    lights: (u, t) => {
      if (seg(t) === 0) {
        const ls: Light[] = [{ k: "spot", x: 540, y: 820, r: 1100, i: 0.35, col: DUSK }, { k: "spot", x: 148, y: 872, r: 300, i: 0.55, col: WARM }, { k: "spot", x: 440, y: 860, r: 220, i: 0.25, col: DUSK }, { k: "spot", x: 540, y: 1500, r: 800, i: 0.14, col: DUSK }, { k: "spot", x: 300, y: 300, r: 800, i: 0.15, col: MOON }];
        const P = JK[3]; if (P) { const a = handAnchor(P, "F"); ls.push({ k: "cone", ox: a.x - 20, oy: a.y, tx: 640 + 140 * Math.sin(t * 0.7), ty: 1060, w: 120, r: 160, i: 0.7 * flick(t), col: TORCH, beam: 0.7 }); }
        const Q = JK[2]; if (Q) { const h = headlampOf(Q); ls.push({ k: "cone", ox: h.x, oy: h.y, tx: h.x - 240, ty: 1190, w: 100, r: 150, i: 0.45 * sst(LAPORAN - 0.2, LAPORAN + 0.3, t), col: HEADLAMP, beam: 0.6 }); }
        const F = JK[0]; if (F) { const a = handAnchor(F, "B"); ls.push({ k: "spot", x: a.x, y: a.y, r: 90, i: 0.3, col: PHONE }); }
        return ls;
      }
      const ph = rPh(t), panX = walkDistance(ph, R_H, { stride: R_STR }), panY = rGY(R_X0 + panX) - R_Y0;
      const ls: Light[] = [{ k: "spot", x: 300, y: 300, r: 1000, i: 0.2, col: DUSK }, { k: "spot", x: 540, y: 900, r: 900, i: 0.14, col: MOON }, { k: "spot", x: 540, y: 1600, r: 800, i: 0.1, col: MOON }];
      JK.forEach((J, i) => { if (!J) return; const h = headlampOf(J), x = J.x, gy = J.y, hx = h.x - panX, hy = gy + (h.y - gy) - R_CS * (h.x - x) - panY, a = h.ang - Math.atan(R_CS) * 0.6, len = 520;
        ls.push({ k: "cone", ox: hx, oy: hy, tx: hx + Math.sin(a) * len, ty: hy + Math.cos(a) * len, w: 130, r: 170, i: 0.85 * flick(t + i), col: HEADLAMP, beam: 0.9 }); });
      return ls;
    },
    amb: (u, t) => (seg(t) === 0 ? lerp(0.2, 0.15, u) : 0.09),
    cam: (u, t) => (seg(t) === 0 ? { z: move(t, RA, PASUKAN, 1.05, 1.09), cx: 560, cy: 960, rot: 0 } : { z: move(t, PASUKAN, RB, 1.06, 1.1), cx: 560, cy: 920, rot: 0 }),
  };
}

// ================================================================== 4 HILL: dawn "time-lapse": dozens of sunrise hikers on the ridge (silhouettes, phones up) → [pagi] the sun breaks
// → [enam] time-jump cut: the ridge is EMPTY, a mist bank rolls through, the sun climbs, boulder shadows swing: the hill too ordinary to lose someone in.
const [HLA, HLB] = SHOT_RANGE("hill"), PAGI = CUE("pagi"), ENAM = CUE("enam");
const HCR = (x: number) => 1040 + 0.00018 * Math.pow(x - 520, 2) - 24 * Math.sin(x * 0.006 + 0.5);
const SUN0: P2 = [690, 905];
const sunPos = (t: number): P2 => [SUN0[0] + 60 * sst(ENAM + 0.6, HLB + 0.5, t), SUN0[1] - 120 * sst(PAGI - 0.4, PAGI + 1.4, t) - 330 * sst(ENAM + 0.6, HLB + 0.5, t)];
const FOG_FRONT = (t: number) => move(t, ENAM - 0.2, ENAM + 1.9, -700, 1900);
const HB1 = { x: 300, y: 1046, w: 300, h: 190 }, HB2 = { x: 880, y: 1050, w: 250, h: 150 };
const CROWD: { x: number; y: number; h: number; seed: number; dir: 1 | -1; ph: number }[] = [
  { x: 260, y: HB1.y - HB1.h * 0.98, h: 300, seed: 31, dir: 1, ph: 1 }, { x: 110, y: HCR(110), h: 350, seed: 33, dir: 1, ph: 1 }, { x: 470, y: HCR(470), h: 340, seed: 35, dir: 1, ph: 0 },
  { x: 600, y: HCR(600), h: 330, seed: 37, dir: -1, ph: 1 }, { x: 760, y: HCR(760), h: 345, seed: 39, dir: 1, ph: 1 }, { x: 905, y: HB2.y - HB2.h * 0.97, h: 290, seed: 43, dir: 1, ph: 1 }, { x: 1020, y: HCR(1020), h: 350, seed: 45, dir: -1, ph: 0 },
];
const FAR_CROWD = Array.from({ length: 26 }, (_, i) => ({ x: i < 14 ? 30 + i * 26 + 10 * hash(i) : 640 + (i - 14) * 38 + 14 * hash(i), h: 62 + 22 * hash(i * 2.3), dir: hash(i * 3.1) > 0.4 ? 1 : -1, ph: hash(i * 5.3) > 0.35 ? 1 : 0, seed: 70 + i }));
const FARH = (x: number) => (x < 450 ? 905 - 70 * Math.exp(-Math.pow((x - 200) / 160, 2)) : 935 - 30 * Math.exp(-Math.pow((x - 820) / 200, 2)));
function hillSky(k: C2, p: Pal) {
  skyGrad(k, p, -150, -150, 1380, 1150, [[0, "#3a4670", "#03061a"], [0.45, "#8a7c96", "#141634"], [0.75, "#e8a27a", "#3a2232"], [1, "#f6d29a", "#5a3a34"]]);
  starField(k, p, -150, -150, 1380, 400, 90, 13, 0.5);
  for (let i = 0; i < 8; i++) { const cx = -100 + hash(i * 2.7) * 1300, cy = 300 + hash(i * 4.4) * 400; k.fillStyle = pc(p, `rgba(240,180,150,${0.35 + 0.2 * hash(i)})`, "rgba(60,40,60,0.35)"); k.beginPath(); k.ellipse(cx, cy, 200 + 120 * hash(i), 12 + 8 * hash(i * 3), 0, 0, TAU); k.fill(); } // lit cloud streaks
}
function hillFar(k: C2, p: Pal) {
  // fog sea in the valley with far ranges poking through, then Puncak 2 / 3 humps (where the far crowd stands)
  ridge(k, p, -150, 1230, 1100, (x) => 880 - 26 * Math.sin(x * 0.005 + 1) - 14 * Math.sin(x * 0.017), pc(p, "#8a7a8a", "#0c1028"));
  const g = k.createLinearGradient(0, 850, 0, 960); g.addColorStop(0, pc(p, "rgba(246,222,200,0)", "rgba(70,70,100,0)")); g.addColorStop(0.5, pc(p, "rgba(240,216,196,0.8)", "rgba(60,64,96,0.7)")); g.addColorStop(1, pc(p, "rgba(220,200,190,0.9)", "rgba(40,50,80,0.8)")); k.fillStyle = g; k.fillRect(-150, 850, 1380, 160); // fog sea
  for (let i = 0; i < 30; i++) { const x = -150 + hash(i * 3.3) * 1380, y = 880 + hash(i * 1.9) * 30; k.fillStyle = pc(p, "rgba(250,230,210,0.5)", "rgba(70,74,104,0.5)"); k.beginPath(); k.ellipse(x, y, 60 + 60 * hash(i), 10 + 6 * hash(i * 2), 0, 0, TAU); k.fill(); }
  ridge(k, p, -150, 1230, 1100, FARH, pc(p, "#4a4440", "#060a18"), 5);
  ridgeTufts(k, FARH, -150, 1230, pc(p, "#4a4440", "#060a18"), 8, 17, 4);
}
function hillGround(k: C2, p: Pal) {
  const g = k.createLinearGradient(0, 980, 0, 1990); g.addColorStop(0, pc(p, "#7a6e4a", "#08101e")); g.addColorStop(1, pc(p, "#4e4a30", "#040810")); k.fillStyle = g;
  k.beginPath(); k.moveTo(-150, 1990); for (let x = -150; x <= 1230; x += 6) k.lineTo(x, HCR(x)); k.lineTo(1230, 1990); k.closePath(); k.fill();
  ridgeTufts(k, HCR, -150, 1230, pc(p, "#5a5434", "#060c18"), 22, 23, 5);
  // the summit trail along the crest, a worn patch, granite outcrops
  k.fillStyle = EARTH(p); k.beginPath(); for (let x = -150; x <= 1230; x += 20) k.lineTo(x, HCR(x) + 18 + 6 * Math.sin(x * 0.02)); for (let x = 1230; x >= -150; x -= 20) k.lineTo(x, HCR(x) + 40 + 10 * Math.sin(x * 0.013)); k.closePath(); k.fill();
  granite(k, p, HB1.x, HB1.y, HB1.w, HB1.h, 71, 1); granite(k, p, HB2.x, HB2.y, HB2.w, HB2.h, 73, 0.9); granite(k, p, 620, 1090, 120, 60, 75, 0.6);
  grassField(k, p, -150, 1230, 1080, 1400, 220, 50, 130, 91);
  grassField(k, p, -150, 1230, 1400, 1950, 110, 140, 300, 93);
}
function hillShot(): Shot {
  return {
    name: "hill", a: HLA, b: HLB, dust: 0.3,
    draw: (c, p, u, t, L) => {
      const sp = sunPos(t), rise = sst(PAGI - 0.4, PAGI + 1.2, t), ms = mist(t), g0 = gust(t), ff = FOG_FRONT(t), cr = cricketsOn(t);
      L(0.3); cached(c, p, "h14_hl_sky", -150, -150, 1380, 1150, 0.45, (k) => hillSky(k, p));
      // the sun: glow, then the disc breaking the horizon at [pagi]; rays; day sky fades in on top as it climbs; clouds stream (time-lapse)
      glowDot(c, sp[0], sp[1], 520, (lit(p) ? 0.55 : 0.4) * (0.4 + 0.6 * rise), "255,214,160");
      c.fillStyle = pc(p, "#fff4d8", "#ffe2b0"); c.globalAlpha = rise; c.beginPath(); c.arc(sp[0], sp[1], 42, 0, TAU); c.fill(); c.globalAlpha = 1;
      { const day = sst(ENAM + 0.5, HLB, t); if (day > 0) { const dg = c.createLinearGradient(0, -200, 0, 880); dg.addColorStop(0, pc(p, `rgba(170,196,214,${0.6 * day})`, `rgba(20,40,80,${0.4 * day})`)); dg.addColorStop(0.75, pc(p, `rgba(214,222,222,${0.45 * day})`, `rgba(20,40,80,${0.25 * day})`)); dg.addColorStop(1, pc(p, "rgba(214,222,222,0)", "rgba(20,40,80,0)")); c.fillStyle = dg; c.fillRect(-200, -200, 1500, 1080); glowDot(c, sp[0], sp[1], 260, 0.6 * day, "255,246,220"); c.fillStyle = pc(p, "#fff8e8", "#ffe8c0"); c.beginPath(); c.arc(sp[0], sp[1], 40, 0, TAU); c.fill(); } }
      { const spd = 6 + 110 * sst(ENAM + 0.3, ENAM + 1.2, t); for (let i = 0; i < 5; i++) { const x = fmod((t - HLA) * spd * (0.8 + 0.1 * i) + i * 320, 1700) - 300, y = 260 + i * 80; c.fillStyle = pc(p, "rgba(250,220,200,0.45)", "rgba(60,50,80,0.4)"); c.beginPath(); c.ellipse(x, y, 190, 14 + 3 * i, 0, 0, TAU); c.fill(); } }
      for (let i = 0; i < 6; i++) { const q = fmod((t - HLA) * 0.07 + i / 6, 1); flyer(c, lerp(-100, 1180, q), 520 + 30 * Math.sin(q * 8 + i) + i * 12, 8, 0.5 + 0.5 * Math.sin(t * 8 + i), pc(p, "#2a2028", "#020308")); } // a flock of egrets heading out
      L(0.5); cached(c, p, "h14_hl_far", -150, 780, 1380, 330, 0.6, (k) => hillFar(k, p));
      townLights(c, t, -100, 1200, 960, 990, 50, 41, 0.6 * (1 - rise));
      fogBand(c, p, 930, 60, (lit(p) ? 0.5 : 0.5) * (0.5 + ms), t, 5);
      // far crowd on Puncak 2 / the far hump: tiny silhouettes, phone screens glowing
      for (const f of FAR_CROWD) { if (t >= ENAM) continue; const y = FARH(f.x) + 3; tinyHiker(c, f.x, y, f.h, p.fig, f.dir, f.ph, f.seed); if (f.ph) { const g = 0.6 + 0.3 * Math.sin(t * 1.3 + f.seed); glowDot(c, f.x + f.dir * f.h * 0.14, y - f.h * 0.8, 8, g, "190,215,255"); } }
      // the crest + boulders (cached), live grass on the crest (backlit seed heads)
      L(1); cached(c, p, "h14_hl_gnd", -150, 780, 1380, 1210, 0.5, (k) => hillGround(k, p));
      // boulder shadows (time-lapse: swing as the sun climbs)
      { const sw = (sp[0] - 540) / 600, len = lerp(380, 120, sst(ENAM + 0.6, HLB + 0.5, t)) * (0.3 + 0.7 * rise);
        for (const B of [HB1, HB2]) { const cx = B.x - sw * len * 0.5, cy = B.y + len * 0.24, r = Math.max(B.w * 0.5, len * 0.5), g = c.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, shade(p, 0.34 * rise)); g.addColorStop(0.6, shade(p, 0.2 * rise)); g.addColorStop(1, shade(p, 0)); c.save(); c.translate(cx, cy); c.scale(1, (len * 0.3 + 30) / r); c.translate(-cx, -cy); c.fillStyle = g; c.fillRect(cx - r, cy - r, 2 * r, 2 * r); c.restore(); } }
      for (let i = 0; i < 26; i++) { const x = -100 + i * 52 + 20 * hash(i), y = HCR(x) + 4; lalang(c, p, x, y, 70 + 50 * hash(i * 2), 0.18 * Math.sin(t * 1.2 + i) * (0.5 + g0), 9100 + i, GRASS3(p), 3, 1.8); }
      // the near crowd: kawan rig silhouettes standing on the crest and the boulders, phones up toward the sun (gone after the fog)
      const phonesUp = (h: number, x: number, y: number, d: number): P2 => [x + d * 0.2 * h, y - 0.87 * h];
      for (const m of CROWD) { if (t >= ENAM) continue;
        const up = m.ph ? settle(t, HLA + 0.3 + hash(m.seed) * 1.2, HLA + 1.2 + hash(m.seed) * 1.2, 0, 1) : 0, d = m.dir, rest: P2 = [m.x + d * 0.08 * m.h, m.y - 0.5 * m.h], tgt = phonesUp(m.h, m.x, m.y, d);
        kawan(c, p, m.x, m.y, m.h, p.fig, { dir: d, head: -0.08 * up, torchOn: up, ...(m.ph ? { gripB: "phone", holdAngB: lerp(2.6, Math.PI - 0.1, up), reachB: [lerp(rest[0], tgt[0], up), lerp(rest[1], tgt[1], up)] as P2 } : {}), idle: { t, seed: m.seed, amount: 0.6 } }, { t, seed: m.seed, act: m.ph ? "phone" : "stand" }); }
      // after the fog: a myna hopping on the boulder, dragonflies over the crest
      if (t > ENAM + 0.6) { const q = t - ENAM, hx = HB1.x - 60 + 40 * sst(0.2, 0.6, fmod(q, 1.4)), hy = HB1.y - HB1.h * 0.96 - 14 * Math.sin(Math.PI * clamp(fmod(q, 1.4) / 0.4)); c.fillStyle = pc(p, "#1a1410", "#03050a"); c.beginPath(); c.ellipse(hx, hy - 8, 12, 8, -0.2, 0, TAU); c.fill(); c.beginPath(); c.arc(hx + 10, hy - 16, 6, 0, TAU); c.fill(); c.fillStyle = pc(p, "#e8b030", "#2a2a30"); c.fillRect(hx + 15, hy - 17, 6, 3);
        for (let i = 0; i < 3; i++) { const dx = 200 + i * 300 + 40 * Math.sin(t * 0.9 + i), dy = 960 + 20 * Math.sin(t * 1.7 + i); c.strokeStyle = pc(p, "#3a3020", "#0a1020"); c.lineWidth = 2.5; c.beginPath(); c.moveTo(dx - 16, dy); c.lineTo(dx + 10, dy); c.stroke(); c.fillStyle = pc(p, "rgba(240,236,220,0.5)", "rgba(90,110,150,0.4)"); c.beginPath(); c.ellipse(dx, dy - 4 * Math.abs(Math.sin(t * 40 + i)), 12, 3, 0, 0, TAU); c.fill(); } }
      fireflies(c, t, 8, 0, 1080, 1150, 1450, 81, (0.2 + 0.6 * cr) * (1 - rise), 10);
      // after the time-jump cut at [enam]: a soft mist bank rolls left→right over the empty crest
      if (t >= ENAM && ff > -650 && ff < 1850) { const col = lit(p) ? "214,204,194" : "76,90,120";
        for (let i = 0; i < 26; i++) { const x = ff - 280 + (hash(i * 2.1) - 0.5) * 820, y = 620 + hash(i * 3.7) * 760, r = 300 + 180 * hash(i); const gg = c.createRadialGradient(x, y, 0, x, y, r); gg.addColorStop(0, `rgba(${col},0.55)`); gg.addColorStop(0.55, `rgba(${col},0.3)`); gg.addColorStop(1, `rgba(${col},0)`); c.fillStyle = gg; c.fillRect(x - r, y - r, 2 * r, 2 * r); } }
      fogBand(c, p, 1100, 70, (lit(p) ? 0.18 : 0.24) * (0.5 + ms), t * 0.8, 21);
      L(1.3); for (let i = 0; i < 7; i++) { const x = -80 + i * 200 + 70 * hash(i), y = 1720 + 160 * hash(i * 2); lalang(c, p, x, y, 340 + 80 * hash(i), 0.14 * Math.sin(t * 0.8 + i) * (0.5 + g0), 9500 + i, pc(p, "#4e4a2c", "#05091a"), 2, 5); }
      fg(c, p, L, () => { lalang(c, p, -30, 1250, 600, 0.12 * Math.sin(t * 0.7) * (0.5 + g0), 971, p.fig, 1, 9); }, 8);
    },
    lights: (u, t) => {
      const sp = sunPos(t), rise = sst(PAGI - 0.4, PAGI + 1.2, t), day = sst(ENAM + 0.5, HLB, t);
      const ls: Light[] = [
        { k: "spot", x: sp[0], y: sp[1], r: 900 + 600 * rise, i: 0.45 + 0.45 * rise, col: SUNRISE },
        { k: "spot", x: 540, y: 1300, r: 900, i: 0.1 + 0.25 * rise + 0.2 * day, col: SUNRISE },
        { k: "spot", x: 300, y: 300, r: 800, i: 0.15, col: MOON },
      ];
      if (rise > 0.05) ls.push({ k: "cone", ox: sp[0], oy: sp[1], tx: 300, ty: 1500, w: 260, r: 300, i: 0.35 * rise * (1 - 0.5 * day), col: SUNRISE, beam: 0.5 }, { k: "cone", ox: sp[0], oy: sp[1], tx: 1000, ty: 1550, w: 220, r: 260, i: 0.25 * rise * (1 - 0.5 * day), col: SUNRISE, beam: 0.4 });
      if (t < ENAM + 0.4) for (const m of CROWD) if (m.ph) ls.push({ k: "spot", x: m.x + m.dir * 0.2 * m.h, y: m.y - 0.87 * m.h, r: 60, i: 0.25, col: PHONE });
      return ls;
    },
    amb: (u, t) => 0.12 + 0.12 * sst(PAGI - 0.4, PAGI + 1.2, t) + 0.14 * sst(ENAM + 0.5, HLB, t),
    cam: (u, t) => (t < ENAM ? { z: move(t, HLA, ENAM, 1.05, 1.1), cx: move(t, HLA, ENAM, 540, 560), cy: move(t, HLA, ENAM, 980, 960), rot: 0 } : { z: move(t, ENAM, HLB, 1.1, 1.06), cx: 560, cy: move(t, ENAM, HLB, 960, 940), rot: 0 }),
  };
}

export type { RGB };
export const SHOTS_A: Shot[] = [hookShot(), splitShot(), reportShot(), hillShot()];
