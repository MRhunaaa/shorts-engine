// Horror10 "14 Hari di Batu Putih" (Tinta Suluh 07), shots A: hook, place, team, alone, note, camera. QUALITY v2 + analytics rules.
// Every time comes from timeline.json via types.ts (CUE / SHOT_RANGE / walkPhase / cricketsOn / mist). Two passes (dark navy / lit woodcut
// paper) multiplied by the light map; parallax L(depth); static detail cached ONCE per pass (p.mode) in offscreen canvases, only living
// details drawn per frame. People come from ./cast (rig v4) sized with sizeFor. Scenery = cold mossy montane forest on Gunung Batu Putih.
import { C2, Pal } from "../horror1/paint";
import { Shot, Light, RGB, SHOT_RANGE, CUE, W, H, MOON, HEADLAMP, CLOUD, SUNRISE, DAWN, IR, WARM, move, settle, walkPhase, cricketsOn, mist, flick } from "./types";
import { lit, fg, fogBand, hash, clamp, lerp, cuts, gust } from "./kit";
import { jaslinda, kawan, sizeFor, walkDistance, footPlant, headlampOf, Joints } from "./cast";

const TAU = Math.PI * 2;
type P2 = [number, number];
const pc = (p: Pal, l: string, d: string) => (lit(p) ? l : d);
const shade = (p: Pal, a = 0.42) => (lit(p) ? `rgba(26,16,10,${a})` : `rgba(0,0,0,${a * 0.9})`);
const sst = (a: number, b: number, x: number) => { const q = clamp((x - a) / (b - a)); return q * q * (3 - 2 * q); };
const pos = (x: number) => Math.max(0, x);

// palette (lit paper woodcut / dark navy)
const LEAF = (p: Pal) => pc(p, "#5e6a40", "#0a1424"), LEAF2 = (p: Pal) => pc(p, "#48542e", "#08111f"), LEAF3 = (p: Pal) => pc(p, "#7e8a56", "#0e1a2c");
const BARK = (p: Pal) => pc(p, "#7a6a52", "#0b1222"), BARK2 = (p: Pal) => pc(p, "#5e4e3a", "#080e1a");
const MOSS = (p: Pal) => pc(p, "#8e9e50", "#0c1828"), MOSS2 = (p: Pal) => pc(p, "#6c7c3a", "#0a1424"), LICHEN = (p: Pal) => pc(p, "#c9ccb0", "#1c2842");
const ROCK = (p: Pal) => pc(p, "#d6d0bc", "#16203a"), ROCK2 = (p: Pal) => pc(p, "#aaa48e", "#101a30"), SOIL = (p: Pal) => pc(p, "#6e5a40", "#070c18"), SOIL2 = (p: Pal) => pc(p, "#8a7254", "#0a1020");
const PINK = (p: Pal) => pc(p, "#e2708a", "#3a2236"), ORANGE = (p: Pal) => pc(p, "#e48a4a", "#33222a"), RHODO = (p: Pal) => pc(p, "#c8505a", "#2a1626");

// ------------------------------------------------------------------ offscreen cache (per key + pass)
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

// ------------------------------------------------------------------ small life kit
function glowDot(c: C2, x: number, y: number, r: number, a: number, rgb = "255,240,210") {
  const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${rgb},${clamp(a)})`); g.addColorStop(0.22, `rgba(${rgb},${clamp(a * 0.45)})`); g.addColorStop(1, `rgba(${rgb},0)`);
  c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r);
}
function moth(c: C2, p: Pal, x: number, y: number, s: number, flap: number, rot = 0) {
  c.save(); c.translate(x, y); c.rotate(rot); c.fillStyle = pc(p, "#3a2c1e", "#0a0e18"); const wv = s * (0.3 + 0.7 * flap);
  c.beginPath(); c.ellipse(-wv * 0.55, 0, wv * 0.6, s * 0.42, 0.5, 0, TAU); c.ellipse(wv * 0.55, 0, wv * 0.6, s * 0.42, -0.5, 0, TAU); c.fill(); c.restore();
}
function flyer(c: C2, x: number, y: number, s: number, flap: number, fill: string) {
  c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, s * 0.22, s * 0.1, 0, 0, TAU); c.fill(); const up = (flap - 0.5) * s * 0.9;
  for (const sd of [-1, 1]) { c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + sd * s * 0.5, y - up - s * 0.1, x + sd * s, y - up * 0.6); c.quadraticCurveTo(x + sd * s * 0.3, y + s * 0.05, x, y + s * 0.05); c.fill(); }
}
/** laughingthrush perched on a twig: hops its head, flicks its tail */
function thrush(c: C2, p: Pal, x: number, y: number, s: number, t: number, dir = 1, seed = 0) {
  const bob = Math.pow(pos(Math.sin(t * 1.7 + seed)), 6) * s * 0.12, flick2 = Math.pow(pos(Math.sin(t * 0.9 + seed * 2)), 8) * 0.5;
  c.save(); c.translate(x, y); c.scale(dir, 1); c.fillStyle = pc(p, "#5a4a36", "#04070e");
  c.beginPath(); c.ellipse(0, -s * 0.3, s * 0.42, s * 0.26, -0.2, 0, TAU); c.fill();
  c.beginPath(); c.arc(s * 0.36, -s * 0.52 + bob, s * 0.17, 0, TAU); c.fill();
  c.beginPath(); c.moveTo(s * 0.5, -s * 0.54 + bob); c.lineTo(s * 0.68, -s * 0.5 + bob); c.lineTo(s * 0.5, -s * 0.47 + bob); c.fill();
  c.save(); c.translate(-s * 0.36, -s * 0.28); c.rotate(0.35 - flick2); c.beginPath(); c.moveTo(0, -s * 0.06); c.lineTo(-s * 0.62, s * 0.02); c.lineTo(-s * 0.6, s * 0.16); c.lineTo(0, s * 0.08); c.fill(); c.restore();
  c.fillStyle = pc(p, "#e8dcc0", "#2a3858"); c.beginPath(); c.ellipse(s * 0.32, -s * 0.5 + bob, s * 0.13, s * 0.04, 0, 0, TAU); c.fill(); // pale brow
  c.strokeStyle = pc(p, "#2a2018", "#03050a"); c.lineWidth = Math.max(1, s * 0.05); c.beginPath(); c.moveTo(0, -s * 0.08); c.lineTo(-s * 0.02, s * 0.02); c.moveTo(s * 0.1, -s * 0.08); c.lineTo(s * 0.1, s * 0.02); c.stroke();
  c.restore();
}
function web(c: C2, p: Pal, x: number, y: number, r: number, t: number, seed: number) {
  const br = 1 + 0.02 * Math.sin(t * 0.9 + seed); c.save(); c.translate(x, y); c.scale(br, 1 / br);
  c.strokeStyle = pc(p, "rgba(240,236,220,0.55)", "rgba(120,140,180,0.35)"); c.lineWidth = 0.8; c.beginPath();
  const n = 13; for (let i = 0; i < n; i++) { const a = (i / n) * TAU + hash(seed + i) * 0.2; c.moveTo(0, 0); c.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
  for (let k = 1; k < 9; k++) { const rr = (k / 9) * r; for (let i = 0; i <= n; i++) { const a = (i / n) * TAU, q = rr * (0.92 + 0.08 * hash(seed + i * 3 + k)); if (i === 0) c.moveTo(Math.cos(a) * q, Math.sin(a) * q); else c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } }
  c.stroke();
  for (let i = 0; i < 14; i++) { const a = hash(seed + i * 7.1) * TAU, q = (0.2 + 0.8 * hash(seed + i * 2.3)) * r, g = 0.4 + 0.6 * Math.pow(pos(Math.sin(t * 0.8 + i * 1.9)), 3); c.fillStyle = pc(p, `rgba(255,252,236,${0.5 + 0.5 * g})`, `rgba(150,180,230,${0.3 + 0.4 * g})`); c.beginPath(); c.arc(Math.cos(a) * q, Math.sin(a) * q, 1.4 + g, 0, TAU); c.fill(); }
  c.fillStyle = pc(p, "#2a1e14", "#03050a"); c.beginPath(); c.ellipse(r * 0.08, r * 0.05, r * 0.05, r * 0.07, 0, 0, TAU); c.fill();
  c.restore();
}
function drip(c: C2, p: Pal, x: number, y0: number, y1: number, t: number, per: number, seed: number) {
  const q = ((t + seed * per) % per) / per, fallQ = clamp((q - 0.55) / 0.2);
  c.fillStyle = pc(p, "rgba(236,240,240,0.85)", "rgba(140,170,220,0.55)");
  if (q < 0.55) { const g = q / 0.55; c.beginPath(); c.ellipse(x, y0 + 2 * g, 1.6 + 1.6 * g, 2 + 2.5 * g, 0, 0, TAU); c.fill(); }
  else if (fallQ < 1) { c.beginPath(); c.ellipse(x, lerp(y0, y1, fallQ * fallQ), 2, 4, 0, 0, TAU); c.fill(); }
  const rq = clamp((q - 0.75) / 0.25); if (rq > 0 && rq < 1) { c.strokeStyle = pc(p, `rgba(240,240,230,${0.6 * (1 - rq)})`, `rgba(140,170,220,${0.4 * (1 - rq)})`); c.lineWidth = 1.2; c.beginPath(); c.ellipse(x, y1, 4 + 22 * rq, (4 + 22 * rq) * 0.3, 0, 0, TAU); c.stroke(); }
}
/** dew beads glinting on moss (slow twinkle) */
function dew(c: C2, p: Pal, x0: number, x1: number, y0: number, y1: number, n: number, t: number, seed: number, r = 1.8) {
  for (let i = 0; i < n; i++) { const x = lerp(x0, x1, hash(seed + i * 1.31)), y = lerp(y0, y1, hash(seed + i * 2.77)), g = Math.pow(pos(Math.sin(t * 0.9 + i * 2.3 + seed)), 4);
    c.fillStyle = pc(p, `rgba(255,252,240,${0.35 + 0.6 * g})`, `rgba(150,180,230,${0.2 + 0.4 * g})`); c.beginPath(); c.arc(x, y, r * (0.7 + 0.6 * g), 0, TAU); c.fill(); }
}
function beetle(c: C2, p: Pal, x: number, y: number, s: number, rot: number) {
  c.save(); c.translate(x, y); c.rotate(rot); c.fillStyle = pc(p, "#1e1810", "#03050a"); c.beginPath(); c.ellipse(0, 0, s, s * 0.62, 0, 0, TAU); c.fill(); c.beginPath(); c.arc(s * 0.95, 0, s * 0.35, 0, TAU); c.fill();
  c.strokeStyle = c.fillStyle as string; c.lineWidth = 1; c.beginPath(); for (const sd of [-1, 1]) for (let k = -1; k <= 1; k++) { c.moveTo(k * s * 0.4, sd * s * 0.5); c.lineTo(k * s * 0.5 + s * 0.15 * Math.sin(k), sd * s * 1.0); } c.stroke();
  if (lit(p)) { c.strokeStyle = "rgba(240,230,200,0.5)"; c.beginPath(); c.moveTo(-s * 0.8, 0); c.lineTo(s * 0.6, 0); c.stroke(); }
  c.restore();
}

// ------------------------------------------------------------------ montane mossy forest kit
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
/** hanging beard moss (Usnea-like lichen strands) from (x,y), length L, sway in px at the tip */
function beard(c: C2, p: Pal, x: number, y: number, L: number, sway: number, seed: number, col?: string, n = 7) {
  c.strokeStyle = col ?? LICHEN(p); c.lineCap = "round";
  for (let i = 0; i < n; i++) { const ox = (hash(seed + i * 1.9) - 0.5) * L * 0.35, len = L * (0.45 + 0.55 * hash(seed + i * 3.7)), sw2 = sway * (0.6 + 0.6 * hash(seed + i));
    c.lineWidth = Math.max(0.8, L * 0.022 * (1 - 0.5 * hash(seed + i * 5))); c.beginPath(); c.moveTo(x + ox * 0.3, y);
    c.bezierCurveTo(x + ox * 0.6, y + len * 0.35, x + ox + sw2 * 0.4, y + len * 0.7, x + ox + sw2, y + len); c.stroke(); }
}
/** Nepenthes pitcher: urn with a ribbed peristome and lid, hanging from a tendril */
function pitcher(c: C2, p: Pal, x: number, y: number, s: number, rot = 0) {
  c.save(); c.translate(x, y); c.rotate(rot);
  c.strokeStyle = LEAF2(p); c.lineWidth = Math.max(1, s * 0.05); c.beginPath(); c.moveTo(0, -s * 0.9); c.quadraticCurveTo(s * 0.3, -s * 0.6, 0, -s * 0.45); c.stroke();
  c.fillStyle = pc(p, "#9a8a4a", "#0e1828"); c.beginPath(); c.moveTo(-s * 0.18, -s * 0.4); c.quadraticCurveTo(-s * 0.3, 0, -s * 0.2, s * 0.32); c.quadraticCurveTo(0, s * 0.45, s * 0.2, s * 0.32); c.quadraticCurveTo(s * 0.3, 0, s * 0.18, -s * 0.4); c.closePath(); c.fill();
  if (lit(p)) { c.fillStyle = "rgba(150,60,50,0.45)"; for (let i = 0; i < 8; i++) { c.beginPath(); c.arc((hash(i * 3.3) - 0.5) * s * 0.35, (hash(i * 5.1) - 0.3) * s * 0.6, s * 0.04, 0, TAU); c.fill(); } c.strokeStyle = p.ink; c.lineWidth = 1; c.stroke(); }
  c.fillStyle = pc(p, "#b05a4a", "#1a1424"); c.beginPath(); c.ellipse(0, -s * 0.42, s * 0.2, s * 0.07, 0, 0, TAU); c.fill();
  c.fillStyle = pc(p, "#8a9a4e", "#0c1626"); c.beginPath(); c.ellipse(-s * 0.06, -s * 0.56, s * 0.16, s * 0.09, -0.4, 0, TAU); c.fill();
  c.restore();
}
function mushrooms(c: C2, p: Pal, x: number, y: number, s: number, n: number, seed: number) {
  for (let i = 0; i < n; i++) { const mx = x + (hash(seed + i) - 0.5) * s * 2.2, hh = s * (0.5 + 0.6 * hash(seed + i * 2.2)), r = s * (0.22 + 0.2 * hash(seed + i * 3.1)), lean = (hash(seed + i * 4) - 0.5) * 0.3;
    c.strokeStyle = pc(p, "#e8dcc0", "#1a2440"); c.lineWidth = Math.max(1.2, s * 0.07); c.beginPath(); c.moveTo(mx, y); c.lineTo(mx + lean * hh, y - hh); c.stroke();
    c.fillStyle = pc(p, "#d8b888", "#1c2640"); c.beginPath(); c.ellipse(mx + lean * hh, y - hh, r, r * 0.45, lean, Math.PI, TAU); c.fill(); }
}
function litter(c: C2, p: Pal, x0: number, x1: number, y0: number, y1: number, n: number, seed: number, s = 1) {
  const cols = lit(p) ? ["#8a6a44", "#a08058", "#6e5434", "#b49468", "#7a7448"] : ["#0a1020", "#0c1324", "#080d1a", "#0e1628", "#0a1222"];
  for (let i = 0; i < n; i++) { const q = hash(seed + i * 1.13), x = x0 + hash(seed + i * 2.71) * (x1 - x0), y = lerp(y0, y1, q), k = s * (0.5 + 0.8 * q) * (0.7 + 0.6 * hash(seed + i * 3.3));
    c.save(); c.translate(x, y); c.rotate(hash(seed + i * 5.9) * TAU); c.scale(1, 0.45); c.fillStyle = cols[i % 5]; c.beginPath(); c.moveTo(-12 * k, 0); c.quadraticCurveTo(0, -6 * k, 12 * k, 0); c.quadraticCurveTo(0, 6 * k, -12 * k, 0); c.fill(); c.restore(); }
}
/** moss cushion: lumpy mound with sporophyte bristles */
function mossMound(c: C2, p: Pal, x: number, y: number, w: number, h: number, seed: number, col?: string) {
  c.fillStyle = col ?? MOSS(p); c.beginPath(); c.moveTo(x - w / 2, y);
  const n = 9; for (let i = 0; i <= n; i++) { const q = i / n, bx = x - w / 2 + q * w, by = y - h * Math.sin(q * Math.PI) * (0.75 + 0.35 * hash(seed + i)); c.lineTo(bx, by); }
  c.lineTo(x + w / 2, y); c.closePath(); c.fill();
  c.fillStyle = MOSS2(p); for (let i = 0; i < 6; i++) { const q = 0.15 + 0.7 * hash(seed + i * 2.3); c.beginPath(); c.arc(x - w / 2 + q * w, y - h * 0.3 * hash(seed + i), w * 0.06, 0, TAU); c.fill(); }
  if (lit(p)) { c.strokeStyle = "rgba(70,80,30,0.75)"; c.lineWidth = 1; c.beginPath(); for (let i = 0; i < w * 0.25; i++) { const q = hash(seed + i * 1.37), bx = x - w / 2 + q * w, by = y - h * Math.sin(q * Math.PI) * 0.85; c.moveTo(bx, by); c.lineTo(bx + (hash(i + seed) - 0.5) * 4, by - 4 - 6 * hash(i * 2 + seed)); } c.stroke(); }
}
/** stunted, gnarled montane tree thick with moss, beard lichen and small leathery leaves */
function mossyTree(k: C2, p: Pal, x: number, yb: number, h: number, seed: number, lean = 0, fill?: string, detail = true) {
  const bark = fill ?? BARK(p), n = 7, w0 = h * 0.075, segs: [number, number, number][] = []; let px = x, py = yb, a = -Math.PI / 2 + lean;
  for (let i = 0; i <= n; i++) { segs.push([px, py, w0 * (1 - 0.6 * i / n)]); a += (hash(seed + i * 1.7) - 0.5) * 0.6; a = lerp(a, -Math.PI / 2 + lean * 0.5, 0.18); px += Math.cos(a) * h / n; py += Math.sin(a) * h / n; }
  const brs: [P2, P2, P2, number][] = [];
  for (let i = 2; i < n; i++) for (const sd of [-1, 1]) if (hash(seed + i * 3 + sd) > 0.3) { const [bx, by, bw] = segs[i], ba = -Math.PI / 2 + sd * (0.7 + 0.6 * hash(seed + i * 5 + sd)), L = h * (0.16 + 0.22 * hash(seed + i * 7 + sd));
    brs.push([[bx, by], [bx + Math.cos(ba) * L * 0.5, by + Math.sin(ba) * L * 0.5 - L * 0.1], [bx + Math.cos(ba) * L, by + Math.sin(ba) * L + L * 0.18], bw * 0.5]); }
  k.strokeStyle = bark; k.lineCap = "round"; k.lineJoin = "round";
  for (let i = 0; i < n; i++) { k.lineWidth = segs[i][2] * 2; k.beginPath(); k.moveTo(segs[i][0], segs[i][1]); k.lineTo(segs[i + 1][0], segs[i + 1][1]); k.stroke(); }
  k.lineWidth = w0 * 2.4; k.beginPath(); k.moveTo(x - w0 * 1.6, yb + 4); k.quadraticCurveTo(x, yb - w0 * 1.2, x + w0 * 1.8, yb + 4); k.stroke(); // root flare
  for (const [a0, m, b, w] of brs) { k.lineWidth = w * 2; k.beginPath(); k.moveTo(a0[0], a0[1]); k.quadraticCurveTo(m[0], m[1], b[0], b[1]); k.stroke(); k.lineWidth = w; k.beginPath(); k.moveTo(m[0], m[1]); k.lineTo(m[0] + (b[0] - a0[0]) * 0.3, m[1] - h * 0.08); k.stroke(); }
  if (!detail) { k.fillStyle = bark; for (const [, , b] of brs) { k.beginPath(); k.arc(b[0], b[1] - h * 0.03, h * 0.07, 0, TAU); k.fill(); } return; }
  if (lit(p)) { k.strokeStyle = "rgba(236,222,190,0.4)"; k.lineWidth = Math.max(1, w0 * 0.12); k.beginPath(); for (let i = 0; i < n; i++) { k.moveTo(segs[i][0] + segs[i][2] * 0.4, segs[i][1]); k.lineTo(segs[i + 1][0] + segs[i + 1][2] * 0.4, segs[i + 1][1]); } k.stroke(); }
  // moss coat: lumps on the upper side of the trunk + branches
  k.fillStyle = MOSS(p);
  for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) { const q = j / 4, mx = lerp(segs[i][0], segs[i + 1][0], q), my = lerp(segs[i][1], segs[i + 1][1], q), w = lerp(segs[i][2], segs[i + 1][2], q); k.beginPath(); k.arc(mx - w * 0.35, my, w * (0.75 + 0.35 * hash(seed + i * 4 + j)), 0, TAU); k.fill(); }
  for (const [a0, m, b, w] of brs) for (let j = 0; j < 5; j++) { const q = j / 5, mx = (1 - q) * (1 - q) * a0[0] + 2 * (1 - q) * q * m[0] + q * q * b[0], my = (1 - q) * (1 - q) * a0[1] + 2 * (1 - q) * q * m[1] + q * q * b[1]; k.beginPath(); k.arc(mx, my - w * 0.5, w * (1.1 + 0.4 * hash(j + seed)), 0, TAU); k.fill(); }
  if (lit(p)) { k.fillStyle = "rgba(60,72,24,0.55)"; for (let i = 0; i < n * 6; i++) { const s0 = segs[Math.floor(hash(seed + i * 1.1) * n)]; k.beginPath(); k.arc(s0[0] + (hash(i * 2.2 + seed) - 0.5) * s0[2] * 1.6, s0[1] + (hash(i * 3.1) - 0.5) * 20, 2 + 2 * hash(i), 0, TAU); k.fill(); } }
  // crown: clusters of small leathery leaves at the branch tips and the top
  const tips: P2[] = brs.map(([, , b]) => b); tips.push([segs[n][0], segs[n][1]]);
  for (const [tx, ty] of tips) for (let j = 0; j < 22; j++) { const aa = hash(seed + tx + j * 1.3) * TAU, rr = h * 0.07 * Math.sqrt(hash(seed + ty + j * 2.1)); leaf(k, p, tx + Math.cos(aa) * rr, ty + Math.sin(aa) * rr * 0.7 - h * 0.02, h * 0.028 + 6, aa, 0.4, j % 3 ? LEAF(p) : LEAF3(p), false); }
  // beard lichen hanging from the branches
  for (const [a0, m, b] of brs) for (let j = 0; j < 3; j++) { const q = 0.3 + j * 0.25, bx = (1 - q) * (1 - q) * a0[0] + 2 * (1 - q) * q * m[0] + q * q * b[0], by = (1 - q) * (1 - q) * a0[1] + 2 * (1 - q) * q * m[1] + q * q * b[1]; beard(k, p, bx, by, h * (0.08 + 0.08 * hash(bx + j)), 2, seed + bx + j, undefined, 5); }
  // epiphytes: a small fern tuft + an orchid spray on the trunk
  const e = segs[3]; fern(k, p, e[0] + e[2], e[1], h * 0.12, -0.5, 0, LEAF2(p), 1.4); fern(k, p, e[0] - e[2], e[1] + 6, h * 0.1, Math.PI + 0.6, 0, LEAF(p), 1.4);
  const o = segs[2]; for (let j = 0; j < 5; j++) { k.fillStyle = pc(p, "#efe2e0", "#2a2a44"); k.beginPath(); k.arc(o[0] + o[2] + 8 + j * 7, o[1] + 4 + j * 5, 3.2, 0, TAU); k.fill(); }
}
/** rhododendron shrub: whorls of leathery leaves + red bell-flower trusses */
function rhodo(k: C2, p: Pal, x: number, y: number, s: number, seed: number) {
  k.strokeStyle = BARK2(p); k.lineWidth = Math.max(1.5, s * 0.03);
  for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + (i - 2.5) * 0.3, L = s * (0.6 + 0.4 * hash(seed + i)); const ex = x + Math.cos(a) * L, ey = y + Math.sin(a) * L; k.beginPath(); k.moveTo(x, y); k.quadraticCurveTo(x + Math.cos(a) * L * 0.4, y + Math.sin(a) * L * 0.6, ex, ey); k.stroke();
    for (let j = 0; j < 7; j++) leaf(k, p, ex, ey, s * 0.22, (j / 7) * TAU, 0.28, j % 2 ? LEAF2(p) : LEAF(p));
    if (hash(seed + i * 3) > 0.35) for (let j = 0; j < 6; j++) { const fa = -Math.PI / 2 + (j - 2.5) * 0.5; k.fillStyle = RHODO(p); k.beginPath(); k.ellipse(ex + Math.cos(fa) * s * 0.06, ey - s * 0.05 + Math.sin(fa) * s * 0.05, s * 0.035, s * 0.05, fa + Math.PI / 2, 0, TAU); k.fill(); } }
}
/** granite boulder (Batu Putih = white rock) with lichen rosettes + moss cap */
function rock(c: C2, p: Pal, x: number, y: number, w: number, h: number, seed: number, moss = 0.6) {
  const pts: P2[] = []; const n = 16;
  for (let i = 0; i <= n; i++) { const a = Math.PI + (i / n) * Math.PI, r = 0.85 + 0.25 * hash(seed + i * 1.9); pts.push([x + Math.cos(a) * w * 0.5 * r, y + Math.sin(a) * h * r]); }
  c.fillStyle = ROCK(p); c.beginPath(); pts.forEach(([qx, qy], i) => (i ? c.lineTo(qx, qy) : c.moveTo(qx, qy))); c.closePath(); c.fill();
  c.save(); c.clip();
  c.fillStyle = ROCK2(p); c.beginPath(); c.ellipse(x + w * 0.2, y, w * 0.45, h * 0.7, 0, 0, TAU); c.fill();
  if (lit(p)) { c.strokeStyle = "rgba(30,22,14,0.5)"; c.lineWidth = 1.4; c.beginPath(); for (let i = 0; i < 5; i++) { let cx = x + (hash(seed + i * 2.1) - 0.5) * w * 0.8, cy = y - h * 0.8 * hash(seed + i * 3.7); c.moveTo(cx, cy); for (let j = 0; j < 4; j++) { cx += (hash(seed + i + j * 5.1) - 0.5) * w * 0.12; cy += h * 0.12; c.lineTo(cx, cy); } } c.stroke();
    for (let i = 0; i < 10; i++) { c.fillStyle = `rgba(236,232,206,${0.5 + 0.3 * hash(i + seed)})`; c.beginPath(); c.arc(x + (hash(seed + i * 4.3) - 0.5) * w * 0.8, y - h * hash(seed + i * 6.1) * 0.8, 3 + w * 0.025 * hash(i), 0, TAU); c.fill(); } }
  c.fillStyle = MOSS(p); c.beginPath(); for (let i = 0; i <= n; i++) { const [qx, qy] = pts[i]; const mq = Math.sin((i / n) * Math.PI); c.lineTo(qx, qy + h * moss * 0.35 * mq * (0.7 + 0.3 * hash(seed + i * 4.4))); } for (let i = n; i >= 0; i--) { const [qx, qy] = pts[i]; c.lineTo(qx, qy - 6); } c.closePath(); c.fill();
  c.restore();
  if (lit(p)) { c.strokeStyle = p.ink; c.lineWidth = 1.6; c.beginPath(); pts.forEach(([qx, qy], i) => (i ? c.lineTo(qx, qy) : c.moveTo(qx, qy))); c.stroke(); }
}
function root(c: C2, p: Pal, pts: P2[], w0: number, w1: number, fill: string, seed = 1) {
  const n = pts.length; c.fillStyle = fill; c.beginPath();
  const side = (sd: number) => pts.map(([x, y], i) => { const q = i / (n - 1), w = lerp(w0, w1, q) * (0.9 + 0.2 * hash(seed + i)); return [x, y + sd * w * 0.5] as P2; });
  const top = side(-1), bot = side(1).reverse(); [...top, ...bot].forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill();
  if (lit(p)) { c.strokeStyle = p.ink; c.lineWidth = 1.4; c.beginPath(); [...top, ...bot, top[0]].forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); }
  c.strokeStyle = pc(p, "rgba(246,238,214,0.35)", "rgba(110,135,180,0.22)"); c.lineWidth = Math.max(1, w0 * 0.06); c.beginPath(); top.forEach(([x, y], i) => (i ? c.lineTo(x, y + w0 * 0.1) : c.moveTo(x, y + w0 * 0.1))); c.stroke();
  c.fillStyle = MOSS(p); for (let i = 1; i < n - 1; i++) { const [x, y] = top[i]; c.beginPath(); c.ellipse(x, y + 2, w0 * 0.5, w0 * 0.16, 0, Math.PI, TAU); c.fill(); }
}
function ribbon(c: C2, p: Pal, x: number, y: number, L: number, t: number, seed: number, col: string, wind = 1) {
  c.fillStyle = col;
  for (let k = 0; k < 2; k++) { const len = L * (k ? 0.8 : 1), wv = (q: number) => wind * (5 + 9 * q) * Math.sin(t * 2.1 + q * 4 + seed + k * 1.3) + wind * q * 12 * (k ? 1 : 0.6);
    c.beginPath(); const n = 10; for (let i = 0; i <= n; i++) { const q = i / n; c.lineTo(x + wv(q) - 3, y + q * len); } for (let i = n; i >= 0; i--) { const q = i / n; c.lineTo(x + wv(q) + 3 + q * 1.5, y + q * len); } c.closePath(); c.fill(); }
  c.beginPath(); c.arc(x, y, 4.5, 0, TAU); c.fill();
}
function crowns(c: C2, x0: number, x1: number, yAt: (x: number) => number, r: number, seed: number, fill: string) {
  c.fillStyle = fill; c.beginPath();
  for (let x = x0, i = 0; x < x1; x += r * (0.9 + 0.5 * hash(seed + i)), i++) { const rr = r * (0.7 + 0.6 * hash(seed + i * 2.3)), y = yAt(x); c.moveTo(x + rr, y); c.arc(x, y, rr, 0, TAU); }
  c.fill();
}
function treeFern(k: C2, p: Pal, x: number, yb: number, h: number, seed: number) {
  k.strokeStyle = BARK2(p); k.lineWidth = h * 0.05; k.beginPath(); k.moveTo(x, yb); k.quadraticCurveTo(x + h * 0.05, yb - h * 0.5, x + h * 0.02 * (hash(seed) - 0.5), yb - h); k.stroke();
  if (lit(p)) { k.strokeStyle = "rgba(30,20,10,0.5)"; k.lineWidth = 1.2; for (let i = 0; i < 12; i++) { const y = yb - h * i / 12; k.beginPath(); k.moveTo(x - h * 0.025, y); k.lineTo(x + h * 0.025, y - 6); k.stroke(); } }
  for (let i = 0; i < 9; i++) { const a = -Math.PI / 2 + (i - 4) * 0.42; fern(k, p, x, yb - h, h * (0.55 + 0.15 * hash(seed + i)), a, 0, i % 2 ? LEAF(p) : LEAF2(p), 2); }
}
function bamboo(k: C2, p: Pal, x: number, yb: number, h: number, n: number, seed: number) {
  for (let i = 0; i < n; i++) { const bx = x + (i - n / 2) * 14 + 8 * hash(seed + i), lean = (hash(seed + i * 2) - 0.5) * 0.25, top: P2 = [bx + lean * h, yb - h * (0.75 + 0.25 * hash(seed + i * 3))];
    k.strokeStyle = pc(p, i % 2 ? "#8a8a50" : "#9a9a5e", "#0c1626"); k.lineWidth = 7; k.beginPath(); k.moveTo(bx, yb); k.quadraticCurveTo(bx + lean * h * 0.3, yb - h * 0.5, top[0], top[1]); k.stroke();
    k.strokeStyle = pc(p, "rgba(40,40,20,0.7)", "rgba(0,0,0,0.5)"); k.lineWidth = 2; for (let j = 1; j < 9; j++) { const q = j / 9, nx = lerp(bx, top[0], q * q), ny = lerp(yb, top[1], q); k.beginPath(); k.moveTo(nx - 4, ny); k.lineTo(nx + 4, ny); k.stroke(); if (j > 4) for (let m = 0; m < 4; m++) leaf(k, p, nx, ny, 26, (m % 2 ? 0.4 : Math.PI - 0.4) + (hash(seed + i + j + m) - 0.5), 0.18, LEAF(p), false); } }
}
const groundShadow = (c: C2, p: Pal, x: number, y: number, rx: number, ry: number, a = 0.4) => { c.fillStyle = shade(p, a); c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fill(); };
/** back forest of mossy trees in cloud: rows with fog between (for caches) */
function mossRows(k: C2, p: Pal, x0: number, x1: number, yb: number, seed: number, rows = 3, h0 = 700) {
  for (let r = 0; r < rows; r++) {
    const far = rows - 1 - r, n = 6 + far * 4, col = lit(p) ? `rgb(${150 - r * 24},${150 - r * 22},${124 - r * 22})` : `rgb(${10 + far * 6},${16 + far * 8},${30 + far * 11})`;
    for (let i = 0; i < n; i++) { const x = x0 + ((i + hash(seed + r * 31 + i)) / n) * (x1 - x0); mossyTree(k, p, x, yb - far * 40, h0 * (0.55 + 0.25 * r) * (0.8 + 0.4 * hash(seed + i)), seed + i * 7 + r * 101, (hash(seed + i * 3 + r) - 0.5) * 0.4, col, false); }
    const fogc = lit(p) ? "222,222,210" : "60,76,104", g = k.createLinearGradient(0, yb - h0, 0, yb); g.addColorStop(0, `rgba(${fogc},0.25)`); g.addColorStop(1, `rgba(${fogc},${r < rows - 1 ? 0.55 : 0.15})`); k.fillStyle = g; k.fillRect(x0, yb - h0 * 1.6, x1 - x0, h0 * 1.6 + 60);
  }
}
/** cloud sea / cloud banks: soft lumps (both passes) */
function cloudBank(c: C2, p: Pal, x0: number, x1: number, y: number, h: number, t: number, seed: number, a = 0.8, speed = 6) {
  const col = lit(p) ? "238,234,224" : "64,80,110";
  for (let i = 0; i < 16; i++) { const span = x1 - x0 + 600, cx = x0 - 300 + ((i / 16) * span + t * speed * (0.6 + 0.6 * hash(seed + i)) + seed * 53) % span, cy = y + (hash(seed + i * 2.3) - 0.5) * h * 0.7, r = h * (0.7 + 0.6 * hash(seed + i * 3.1));
    const g = c.createRadialGradient(cx, cy, 0, cx, cy, r * 1.6); g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(0.55, `rgba(${col},${a * 0.6})`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.save(); c.translate(cx, cy); c.scale(1.9, 0.6); c.translate(-cx, -cy); c.fillRect(cx - r * 1.6, cy - r * 1.6, r * 3.2, r * 3.2); c.restore(); }
}
/** a hiking boot print (pressed into soil), s = scale (sole length ≈ 300·s px), rot = heading */
function bootPrint(k: C2, p: Pal, x: number, y: number, s: number, rot: number, flat = 0.5) {
  k.save(); k.translate(x, y); k.scale(1, flat); k.rotate(rot);
  const sole = (sc: number) => { k.beginPath(); k.moveTo(-150 * sc * s, 0); k.bezierCurveTo(-150 * sc * s, -52 * sc * s, -70 * sc * s, -50 * sc * s, -20 * sc * s, -44 * sc * s); k.bezierCurveTo(60 * sc * s, -64 * sc * s, 150 * sc * s, -62 * sc * s, 152 * sc * s, 0); k.bezierCurveTo(150 * sc * s, 60 * sc * s, 60 * sc * s, 62 * sc * s, -20 * sc * s, 40 * sc * s); k.bezierCurveTo(-70 * sc * s, 48 * sc * s, -150 * sc * s, 52 * sc * s, -150 * sc * s, 0); k.closePath(); };
  sole(1.12); k.fillStyle = SOIL2(p); k.fill(); sole(1); k.fillStyle = pc(p, "#4a3826", "#04070e"); k.fill();
  k.save(); sole(1); k.clip(); k.fillStyle = SOIL2(p);
  for (let row = 0; row < 12; row++) for (let col = 0; col < 4; col++) { const lx = -132 * s + row * 24 * s, ly = (-40 + col * 24) * s + (row % 2) * 8 * s; if (Math.abs(lx) < 30 * s && row % 3 === 1) continue; k.save(); k.translate(lx, ly); k.rotate(row % 2 ? 0.5 : -0.5); k.fillRect(-7 * s, -4 * s, 14 * s, 8 * s); k.restore(); }
  k.restore();
  if (lit(p)) { k.strokeStyle = p.ink; k.lineWidth = 1.6; sole(1); k.stroke(); }
  k.restore();
}
/** scratched marks in bare soil (illegible strokes: groove + pushed-up crumb ridge). bbox centre (cx,cy), size w×h, rows of strokes */
function scratches(k: C2, p: Pal, cx: number, cy: number, w: number, h: number, rows: number, seed: number, lw: number, alpha = 1) {
  const cols = Math.round(w / (h / rows) * 0.9);
  for (let r = 0; r < rows; r++) for (let j = 0; j < cols; j++) {
    if (hash(seed + r * 31 + j * 1.7) < 0.14) continue;
    const cw = w / cols, ch = h / rows, x0 = cx - w / 2 + j * cw + cw * 0.12, y0 = cy - h / 2 + r * ch + ch * 0.15 + (j * 0.02 - 0.3) * ch * 0.4;
    const ns = 2 + Math.floor(hash(seed + r + j * 3.3) * 3);
    for (let s = 0; s < ns; s++) {
      const kind = Math.floor(hash(seed + r * 7 + j * 11 + s * 13) * 4), ax = x0 + hash(seed + j + s * 5.1) * cw * 0.5, ay = y0 + hash(seed + r + s * 2.9) * ch * 0.2;
      const path = () => { k.beginPath(); if (kind === 0) { k.moveTo(ax, ay); k.lineTo(ax + cw * 0.05, ay + ch * 0.62); } else if (kind === 1) { k.moveTo(ax, ay + ch * 0.6); k.lineTo(ax + cw * 0.3, ay); k.lineTo(ax + cw * 0.6, ay + ch * 0.6); } else if (kind === 2) { k.moveTo(ax, ay + ch * 0.1); k.lineTo(ax + cw * 0.55, ay + ch * 0.05); } else { k.moveTo(ax + cw * 0.5, ay); k.quadraticCurveTo(ax - cw * 0.1, ay + ch * 0.3, ax + cw * 0.5, ay + ch * 0.6); } };
      path(); k.strokeStyle = pc(p, `rgba(54,38,22,${0.85 * alpha})`, `rgba(2,4,10,${0.8 * alpha})`); k.lineWidth = lw; k.stroke();
      k.save(); k.translate(-lw * 0.35, -lw * 0.45); path(); k.strokeStyle = pc(p, `rgba(214,190,150,${0.7 * alpha})`, `rgba(70,90,130,${0.35 * alpha})`); k.lineWidth = lw * 0.35; k.stroke(); k.restore();
    }
  }
}
/** the dropped writing stick: bark, knots, a freshly broken pale tip, soil caked at the writing end */
function stick(c: C2, p: Pal, x0: number, y0: number, x1: number, y1: number, w: number) {
  c.strokeStyle = pc(p, "#a8946e", "#1a2440"); c.lineCap = "round"; c.lineWidth = w; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo((x0 + x1) / 2 + w * 0.6, (y0 + y1) / 2 - w * 0.8, x1, y1); c.stroke();
  c.lineWidth = w * 0.5; c.beginPath(); c.moveTo(lerp(x0, x1, 0.62), lerp(y0, y1, 0.62) - w * 0.3); c.lineTo(lerp(x0, x1, 0.62) + w * 1.6, lerp(y0, y1, 0.62) - w * 2.2); c.stroke(); // side twig
  if (lit(p)) { c.strokeStyle = "rgba(240,226,196,0.55)"; c.lineWidth = Math.max(1, w * 0.18); c.beginPath(); c.moveTo(x0 + w, y0 - w * 0.25); c.quadraticCurveTo((x0 + x1) / 2 + w * 0.6, (y0 + y1) / 2 - w * 1.1, x1 - w, y1 - w * 0.25); c.stroke(); }
  c.fillStyle = pc(p, "#e8d8b0", "#2a3450"); c.beginPath(); c.ellipse(x0, y0, w * 0.55, w * 0.5, 0, 0, TAU); c.fill(); // pale broken end
  c.fillStyle = SOIL(p); c.beginPath(); c.ellipse(x1, y1, w * 0.75, w * 0.6, 0, 0, TAU); c.fill(); // soil caked tip
  c.fillStyle = MOSS(p); c.beginPath(); c.ellipse(lerp(x0, x1, 0.35), lerp(y0, y1, 0.35) - w * 0.45, w * 0.9, w * 0.3, 0, Math.PI, TAU); c.fill();
}
/** Perhilitan-style camera trap body (front view), s = body height */
function camTrap(c: C2, p: Pal, x: number, y: number, s: number, t: number, ledOn: number) {
  const w = s * 0.62; c.save(); c.translate(x, y);
  c.fillStyle = pc(p, "#5a5a3c", "#0c1424"); c.beginPath(); c.roundRect(-w / 2, -s / 2, w, s, s * 0.08); c.fill();
  if (lit(p)) { for (let i = 0; i < 26; i++) { c.fillStyle = ["#3e4228", "#7a6e48", "#4e5a34"][i % 3]; c.beginPath(); c.ellipse(-w / 2 + hash(i * 1.3) * w, -s / 2 + hash(i * 2.9) * s, s * 0.06 + s * 0.05 * hash(i), s * 0.035, hash(i * 4) * 3, 0, TAU); c.fill(); } c.strokeStyle = p.ink; c.lineWidth = 2.4; c.beginPath(); c.roundRect(-w / 2, -s / 2, w, s, s * 0.08); c.stroke(); }
  c.fillStyle = pc(p, "#1a1a16", "#020308"); c.beginPath(); c.roundRect(-w * 0.38, -s * 0.42, w * 0.76, s * 0.34, s * 0.04); c.fill(); // IR LED panel
  for (let r = 0; r < 4; r++) for (let k = 0; k < 7; k++) { const lx = -w * 0.32 + k * w * 0.107, ly = -s * 0.37 + r * s * 0.075; c.fillStyle = pc(p, `rgba(${120 + 135 * ledOn},${40 + 30 * ledOn},${40},${0.5 + 0.5 * ledOn})`, `rgba(${60 + 120 * ledOn},20,30,${0.4 + 0.5 * ledOn})`); c.beginPath(); c.arc(lx, ly, s * 0.017, 0, TAU); c.fill(); }
  c.fillStyle = pc(p, "#20201c", "#020308"); c.beginPath(); c.arc(0, s * 0.04, s * 0.1, 0, TAU); c.fill(); // lens barrel
  c.fillStyle = pc(p, "#3a4a5a", "#0a1428"); c.beginPath(); c.arc(0, s * 0.04, s * 0.065, 0, TAU); c.fill();
  c.fillStyle = pc(p, "rgba(255,255,255,0.75)", "rgba(160,190,240,0.5)"); c.beginPath(); c.arc(-s * 0.025, s * 0.015, s * 0.018, 0, TAU); c.fill(); // glint
  c.fillStyle = pc(p, "#e8e2d0", "#2a3450"); c.beginPath(); c.ellipse(0, s * 0.24, w * 0.2, s * 0.06, 0, 0, TAU); c.fill(); // PIR window
  if (lit(p)) { c.strokeStyle = "rgba(30,26,20,0.5)"; c.lineWidth = 1; for (let i = -3; i <= 3; i++) { c.beginPath(); c.moveTo(i * w * 0.05, s * 0.19); c.lineTo(i * w * 0.05, s * 0.29); c.stroke(); } }
  c.fillStyle = `rgba(255,60,40,${0.35 + 0.65 * ledOn * (0.6 + 0.4 * Math.sin(t * 6))})`; c.beginPath(); c.arc(w * 0.3, s * 0.15, s * 0.014, 0, TAU); c.fill(); // status LED
  c.fillStyle = pc(p, "#6e6a50", "#0e1628"); c.fillRect(w * 0.44, -s * 0.2, w * 0.1, s * 0.12); c.fillRect(w * 0.44, s * 0.1, w * 0.1, s * 0.12); // latches
  c.fillStyle = pc(p, "#efe9d8", "#26304a"); c.fillRect(-w * 0.36, s * 0.34, w * 0.72, s * 0.1);
  c.fillStyle = pc(p, "#1a140e", "#04060b"); c.font = `700 ${Math.round(s * 0.07)}px "DejaVu Sans Mono", monospace`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("KAMERA 1", 0, s * 0.392);
  c.restore();
}

// ================================================================== 1 HOOK: close on bare summit soil, fresh scratches + a dropped stick; cloud sea below; at [nota] first light
const [HA, HB] = SHOT_RANGE("hook"), NOTA = CUE("nota"), PUNCAK_H = CUE("puncakHook");
const HK_C2 = HA + 2.35;
const SPATCH: P2 = [540, 935];
function hkSky(k: C2, p: Pal) {
  const g = k.createLinearGradient(0, -250, 0, 900); g.addColorStop(0, pc(p, "#7a8aa4", "#03060e")); g.addColorStop(0.65, pc(p, "#c8b8b0", "#0e1830")); g.addColorStop(1, pc(p, "#ead0b0", "#1c2440")); k.fillStyle = g; k.fillRect(-250, -250, 1580, 1150);
  for (let i = 0; i < 90; i++) { const a = hash(i * 1.7); k.fillStyle = pc(p, `rgba(255,250,236,${0.2 + 0.3 * a})`, `rgba(200,215,255,${0.2 + 0.4 * a})`); k.fillRect(-250 + hash(i * 3.1) * 1580, -250 + hash(i * 5.7) * 500, 1.5 + a, 1.5 + a); }
  // far Titiwangsa peaks poking out of the cloud sea
  for (const [cx, hh, ww, col] of [[120, 110, 260, 0], [430, 70, 200, 1], [980, 140, 300, 0], [1240, 90, 220, 1]] as [number, number, number, number][]) {
    k.fillStyle = col ? pc(p, "#8a8c94", "#0a1226") : pc(p, "#767a86", "#08101f"); k.beginPath(); k.moveTo(cx - ww, 720); for (let x = cx - ww; x <= cx + ww; x += 8) k.lineTo(x, 720 - hh * Math.exp(-Math.pow((x - cx) / (ww * 0.45), 2)) - 4 * hash(x)); k.lineTo(cx + ww, 720); k.fill();
    crowns(k, cx - ww * 0.6, cx + ww * 0.6, (x) => 724 - hh * Math.exp(-Math.pow((x - cx) / (ww * 0.45), 2)), 4, cx, k.fillStyle as string); }
  const cg = k.createLinearGradient(0, 640, 0, 860); cg.addColorStop(0, pc(p, "rgba(240,236,228,0)", "rgba(60,76,104,0)")); cg.addColorStop(0.35, pc(p, "rgba(240,236,228,0.95)", "rgba(60,76,104,0.85)")); cg.addColorStop(1, pc(p, "#e6e0d4", "#2c3a58")); k.fillStyle = cg; k.fillRect(-250, 640, 1580, 260);
}
function hkMid(k: C2, p: Pal) {
  mossyTree(k, p, 760, 790, 260, 41, 0.2, pc(p, "#8a8070", "#0c1424"));
  rock(k, p, 880, 800, 230, 90, 7, 0.5); rock(k, p, 230, 790, 170, 60, 13, 0.7);
  rhodo(k, p, 360, 800, 120, 5); rhodo(k, p, 640, 796, 90, 9);
  bamboo(k, p, 990, 800, 300, 5, 3);
  mossyTree(k, p, 30, 940, 820, 3, 0.15); mossyTree(k, p, 1060, 930, 760, 17, -0.2, BARK2(p));
}
function hkGround(k: C2, p: Pal) {
  const g = k.createLinearGradient(0, 780, 0, 2030); g.addColorStop(0, pc(p, "#7e6a50", "#080d1a")); g.addColorStop(1, pc(p, "#5a4630", "#04070e")); k.fillStyle = g; k.beginPath(); k.moveTo(-250, 800); for (let x = -250; x <= 1330; x += 20) k.lineTo(x, 790 + 12 * Math.sin(x * 0.01) + 6 * hash(x)); k.lineTo(1330, 2030); k.lineTo(-250, 2030); k.fill();
  // moss carpet everywhere except the bare trampled patch
  k.fillStyle = MOSS2(p); k.fillRect(-250, 800, 1580, 1230);
  for (let i = 0; i < 60; i++) { const x = -250 + hash(i * 3.3) * 1580, y = 800 + Math.pow(hash(i * 5.1), 0.8) * 1200; mossMound(k, p, x, y, 90 + 140 * hash(i), 26 + 40 * hash(i * 2), i + 10); }
  // the bare soil patch (trampled summit ground) with a crumbly edge
  k.fillStyle = SOIL(p); k.beginPath(); for (let i = 0; i <= 40; i++) { const a = (i / 40) * TAU, r = 1 + 0.08 * Math.sin(a * 5 + 1) + 0.05 * hash(i * 3.3); k.lineTo(SPATCH[0] + Math.cos(a) * 470 * r, SPATCH[1] + 30 + Math.sin(a) * 175 * r); } k.closePath(); k.fill();
  k.fillStyle = SOIL2(p); for (let i = 0; i < 160; i++) { const a = hash(i * 1.9) * TAU, r = Math.sqrt(hash(i * 2.7)); k.beginPath(); k.ellipse(SPATCH[0] + Math.cos(a) * 440 * r, SPATCH[1] + 30 + Math.sin(a) * 160 * r, 3 + 4 * hash(i), 2 + 2 * hash(i), 0, 0, TAU); k.fill(); }
  // her boot prints across the patch (to the scratches, then away down the ridge) + the scratches (fresh, illegible here)
  for (const [x, y, s, r] of [[170, 1050, 0.34, -0.2], [260, 1100, 0.34, -0.15], [820, 1070, 0.34, 0.3], [930, 1110, 0.34, 0.35], [990, 1010, 0.3, 0.6]] as [number, number, number, number][]) bootPrint(k, p, x, y, s, r, 0.5);
  scratches(k, p, SPATCH[0] - 20, SPATCH[1] - 10, 640, 120, 2, 3, 6);
  // pebbles, a ground pitcher cluster, mushrooms, lichen twigs, fallen rhodo petals
  for (let i = 0; i < 40; i++) { const x = 140 + hash(i * 3.3) * 800, y = 820 + hash(i * 5.5) * 300; k.fillStyle = pc(p, "#c6beaa", "#121a2e"); k.beginPath(); k.ellipse(x, y, 3 + 4 * hash(i), 2 + 2 * hash(i * 2), 0, 0, TAU); k.fill(); }
  for (const [x, y, s] of [[110, 900, 46], [150, 920, 34], [930, 880, 40]] as [number, number, number][]) pitcher(k, p, x, y, s, (hash(x) - 0.5) * 0.3);
  mushrooms(k, p, 1000, 960, 16, 4, 21); mushrooms(k, p, 90, 1150, 18, 5, 8);
  for (let i = 0; i < 14; i++) { const x = hash(i * 7.7) * 1080, y = 1180 + hash(i * 4.1) * 600; k.fillStyle = RHODO(p); k.beginPath(); k.ellipse(x, y, 7, 4, hash(i) * 3, 0, TAU); k.fill(); }
  litter(k, p, -250, 1330, 1150, 2000, 140, 41, 1.6);
}
function hkNear(k: C2, p: Pal) {
  for (let i = 0; i < 8; i++) mossMound(k, p, -200 + i * 220 + 60 * hash(i), 1980, 320, 200 + 80 * hash(i * 3), 90 + i, i % 2 ? MOSS(p) : MOSS2(p));
  fern(k, p, -40, 1900, 420, -0.9, 0, LEAF2(p), 4); fern(k, p, 1120, 1900, 400, Math.PI + 0.9, 0, LEAF2(p), 4); fern(k, p, 1120, 1880, 340, Math.PI + 1.3, 0, LEAF(p), 4);
}
function hookShot(): Shot {
  return {
    name: "hook", a: HA, b: HB, dust: 0.25,
    draw: (c, p, u, t, L) => {
      const wn = 0.6 + 0.6 * gust(t), cr = cricketsOn(t), ms = mist(t), dawn = sst(NOTA - 0.2, NOTA + 1.2, t);
      L(0.35); cached(c, p, "h10a_hk_sky", -250, -250, 1580, 1150, 0.5, (k) => hkSky(k, p));
      // sun rim rising over the cloud sea at [nota]; drifting cloud tops; two swiftlets
      { const sy = 690 - 40 * dawn; glowDot(c, 900, sy, 340, (lit(p) ? 0.5 : 0.25) * (0.3 + 0.7 * dawn), "255,214,170"); c.fillStyle = pc(p, `rgba(255,236,200,${dawn})`, `rgba(120,110,120,${0.5 * dawn})`); c.beginPath(); c.arc(900, sy + 30, 26, Math.PI, TAU); c.fill(); }
      cloudBank(c, p, -250, 1330, 720, 40, t, 3, lit(p) ? 0.75 : 0.55, 5);
      for (let i = 0; i < 2; i++) { const q = (t * 0.06 + i * 0.45) % 1; flyer(c, lerp(-100, 1180, q), 520 + 60 * i + 30 * Math.sin(q * 9 + i), 10, 0.5 + 0.5 * Math.sin(t * 9 + i), pc(p, "#3a3430", "#03050c")); }
      L(0.7); cached(c, p, "h10a_hk_mid", -250, -100, 1580, 1100, 0.55, (k) => hkMid(k, p));
      fogBand(c, p, 790, 70, (lit(p) ? 0.32 : 0.38) * (0.5 + ms), t * 1.4, 2);
      // beard lichen streaming in the cold wind from both framing trees
      for (let i = 0; i < 7; i++) beard(c, p, 70 + i * 26 + 40 * hash(i), 340 + 70 * hash(i * 2.1) + i * 30, 70 + 40 * hash(i), 18 * wn * Math.sin(t * 0.9 + i) + 14 * wn, 80 + i);
      for (let i = 0; i < 6; i++) beard(c, p, 990 - i * 28, 380 + 60 * hash(i * 3.3) + i * 26, 60 + 40 * hash(i * 1.4), 18 * wn * Math.sin(t * 0.85 + i) + 14 * wn, 120 + i);
      thrush(c, p, 214, 470, 34, t, 1, 2);
      web(c, p, 860, 650, 46, t, 4);
      L(1); cached(c, p, "h10a_hk_gnd", -250, 760, 1580, 1270, 0.6, (k) => hkGround(k, p));
      // the dropped stick (soil on the tip) across the end of the scratches; a beetle walking over the marks; ants; dew on the moss
      stick(c, p, 930, 1040, 700, 984, 16);
      { const q = ((t - HA) / (HB - HA)); beetle(c, p, lerp(420, 520, q), 1000 - 10 * q, 7, -0.1); }
      for (let i = 0; i < 8; i++) { const q = (t * 0.05 + i / 8) % 1; c.fillStyle = pc(p, "#1a120c", "#03050a"); c.fillRect(lerp(170, 330, q), lerp(880, 1000, q), 3, 2); }
      dew(c, p, -100, 1180, 800, 1300, 46, t, 5, 2.2);
      // sedge tufts on the moss bending in the wind, a loose rhodo petal tumbling across the soil
      for (let i = 0; i < 10; i++) { const x = 60 + i * 110 + 30 * hash(i), y = 1120 + 60 * hash(i * 2) + (i % 2) * 40; if (Math.abs(x - 540) < 200 && y < 1160) continue; c.strokeStyle = LEAF3(p); c.lineWidth = 2; c.beginPath(); for (let j = 0; j < 5; j++) { const b = (j - 2) * 0.25 + 0.25 * wn * Math.sin(t * 1.2 + i); c.moveTo(x, y); c.quadraticCurveTo(x + Math.sin(b) * 25, y - 35, x + Math.sin(b) * 55, y - 60 + Math.abs(b) * 20); } c.stroke(); }
      { const q = ((t - HA) * 0.12) % 1; c.fillStyle = RHODO(p); c.save(); c.translate(lerp(980, 260, q), 1060 + 20 * Math.sin(q * 12)); c.rotate(t * 2); c.beginPath(); c.ellipse(0, 0, 7, 4, 0, 0, TAU); c.fill(); c.restore(); }
      L(1); fogBand(c, p, 880, 50, (lit(p) ? 0.16 : 0.22) * (0.4 + ms), t * 2.2, 5);
      if (cr > 0.05) for (let m = 0; m < 2; m++) { const a = t * (1.0 + 0.3 * m) + m * 2.1; moth(c, p, 420 + m * 160 + Math.cos(a) * 50, 700 + Math.sin(a * 1.3) * 40, 4, 0.5 + 0.5 * Math.sin(t * 20 + m), Math.sin(a) * 0.5); }
      L(1.3); cached(c, p, "h10a_hk_near", -250, 1500, 1580, 530, 0.5, (k) => hkNear(k, p));
      fg(c, p, L, () => { fern(c, p, 1150, 120, 380, Math.PI * 0.75, 0.6 * Math.sin(t * 0.7) * wn, p.fig, 6); beard(c, p, -10, -60, 380, 30 * wn * Math.sin(t * 0.6), 7, p.fig, 6); }, 8);
      void dawn; void PUNCAK_H;
    },
    lights: (u, t) => {
      const dawn = sst(NOTA - 0.15, NOTA + 0.9, t);
      return [
        { k: "spot", x: 900, y: 650, r: 900, i: 0.25 + 0.3 * dawn, col: SUNRISE }, { k: "spot", x: 540, y: 760, r: 900, i: 0.22, col: CLOUD },
        { k: "spot", x: SPATCH[0], y: SPATCH[1], r: 480, i: 0.2, col: DAWN }, { k: "spot", x: 540, y: 1500, r: 800, i: 0.14, col: CLOUD },
        { k: "cone", ox: 1060, oy: 640, tx: SPATCH[0] - 20, ty: SPATCH[1] - 5, w: 210, r: 380, i: 0.85 * dawn, col: SUNRISE, beam: 0.55 },
      ];
    },
    amb: () => 0.09,
    cam: cuts([{ a: HA, z0: 1.0, z1: 1.07, cx0: 540, cy0: 930, cy1: 935 }, { a: HK_C2, z0: 1.42, z1: 1.5, cx0: 500, cy0: 950, cx1: 540, cy1: 945 }, { a: NOTA, z0: 1.12, z1: 1.18, cx0: 600, cy0: 880, cx1: 590, cy1: 890 }], HB),
  };
}

// ================================================================== 2 PLACE: Titiwangsa above the cloud; Batu Putih's mossy summit; Tapah + Batang Padang valley + Kuala Woh dam far below
const [PA, PB] = SHOT_RANGE("place"), TAPAH = CUE("tapah");
const BP = (x: number) => 690 - 330 * Math.exp(-Math.pow((x - 790) / 190, 2)) - 120 * Math.exp(-Math.pow((x - 560) / 200, 2)) + 6 * Math.sin(x * 0.05);
const RIVER: P2[] = [[-250, 1500], [80, 1440], [260, 1380], [420, 1350], [560, 1300], [700, 1260], [820, 1215], [930, 1180], [1100, 1160], [1330, 1150]];
function plSky(k: C2, p: Pal) {
  const g = k.createLinearGradient(0, -250, 0, 900); g.addColorStop(0, pc(p, "#8494ae", "#050a18")); g.addColorStop(0.6, pc(p, "#d8c2b4", "#141c36")); g.addColorStop(1, pc(p, "#f0d2b0", "#242a48")); k.fillStyle = g; k.fillRect(-250, -250, 1580, 1150);
  for (let i = 0; i < 8; i++) { const y = 150 + i * 50 + 20 * hash(i), x = -200 + hash(i * 3.3) * 1300; k.fillStyle = pc(p, "rgba(246,214,190,0.4)", "rgba(40,50,80,0.4)"); k.beginPath(); k.ellipse(x, y, 160 + 140 * hash(i * 2), 7 + 6 * hash(i), 0, 0, TAU); k.fill(); }
}
function plRange(k: C2, p: Pal) {
  // the Titiwangsa ridges in layers, then Batu Putih's dome (moss forest texture + pale granite at the top)
  const layers: [number, number, string, string][] = [[560, 60, "#a4a6b0", "#121c34"], [620, 80, "#8e929c", "#0e182e"], [680, 70, "#7a7e86", "#0b1428"]];
  layers.forEach(([y0, amp, l, d], li) => { k.fillStyle = pc(p, l, d); k.beginPath(); k.moveTo(-250, 1100); for (let x = -250; x <= 1330; x += 8) k.lineTo(x, y0 - amp * (0.5 + 0.5 * Math.sin(x * 0.006 + li * 2)) - 30 * Math.exp(-Math.pow((x - 200 - li * 300) / 120, 2)) - 4 * hash(x + li)); k.lineTo(1330, 1100); k.fill(); });
  const mf = pc(p, "#5c6650", "#081022"); k.fillStyle = mf; k.beginPath(); k.moveTo(300, 1100); for (let x = 300; x <= 1330; x += 5) k.lineTo(x, BP(x)); k.lineTo(1330, 1100); k.closePath(); k.fill();
  crowns(k, 300, 1330, (x) => BP(x) + 4, 7, 9, mf);
  k.save(); k.beginPath(); k.moveTo(300, 1100); for (let x = 300; x <= 1330; x += 5) k.lineTo(x, BP(x)); k.lineTo(1330, 1100); k.clip();
  for (let i = 0; i < 1100; i++) { const x = 300 + hash(i * 2.3) * 1030, y = BP(x) + 6 + Math.pow(hash(i * 4.9), 0.8) * 420, r = 2.5 + 5 * hash(i); k.fillStyle = lit(p) ? (hash(i * 7) > 0.55 ? "rgba(140,156,104,0.6)" : "rgba(64,76,48,0.55)") : (hash(i * 7) > 0.5 ? "rgba(20,30,50,0.6)" : "rgba(4,8,18,0.5)"); k.beginPath(); k.arc(x, y, r, 0, TAU); k.fill(); }
  for (const [cx, cy, w] of [[790, 380, 46], [760, 410, 30], [830, 420, 26]] as [number, number, number][]) { k.fillStyle = pc(p, "#e6e0cc", "#26304c"); k.beginPath(); k.ellipse(cx, cy, w, w * 0.45, -0.2, 0, TAU); k.fill(); if (lit(p)) { k.strokeStyle = "rgba(40,30,20,0.5)"; k.lineWidth = 1; k.stroke(); } } // pale granite tors
  k.restore();
  // the waterfall thread down Batu Putih's flank (static part: wet cliff streak)
  k.strokeStyle = pc(p, "rgba(90,96,84,0.8)", "rgba(10,16,30,0.8)"); k.lineWidth = 10; k.beginPath(); k.moveTo(905, 640); k.quadraticCurveTo(912, 720, 906, 820); k.stroke();
}
function plValley(k: C2, p: Pal) {
  // the Batang Padang valley seen through a break in the cloud: dark forested slopes, river, Kuala Woh dam + power station, Tapah's lights
  const g = k.createLinearGradient(0, 960, 0, 1700); g.addColorStop(0, pc(p, "#6e765e", "#0a1222")); g.addColorStop(1, pc(p, "#4e5640", "#060a16")); k.fillStyle = g; k.fillRect(-250, 960, 1580, 800);
  for (let i = 0; i < 900; i++) { const x = -250 + hash(i * 3.7) * 1580, y = 980 + hash(i * 1.9) * 720; k.fillStyle = lit(p) ? (hash(i) > 0.5 ? "rgba(110,124,84,0.5)" : "rgba(52,60,40,0.5)") : "rgba(4,8,18,0.5)"; k.beginPath(); k.arc(x, y, 3 + 4 * hash(i * 2), 0, TAU); k.fill(); }
  // spurs (ridges) running down into the valley
  for (let i = 0; i < 5; i++) { const x0 = -100 + i * 300; k.fillStyle = pc(p, "rgba(40,48,32,0.45)", "rgba(2,4,10,0.5)"); k.beginPath(); k.moveTo(x0, 980); k.quadraticCurveTo(x0 + 80, 1150, x0 + 40, 1300 + 60 * hash(i)); k.lineTo(x0 + 120, 1300); k.quadraticCurveTo(x0 + 150, 1120, x0 + 60, 980); k.fill(); }
  // river (silver ribbon)
  k.strokeStyle = pc(p, "#d4d8d0", "#2a3a5c"); k.lineWidth = 9; k.beginPath(); RIVER.forEach(([x, y], i) => (i ? k.lineTo(x, y) : k.moveTo(x, y))); k.stroke();
  k.strokeStyle = pc(p, "rgba(60,70,60,0.6)", "rgba(0,0,0,0.5)"); k.lineWidth = 2; k.beginPath(); RIVER.forEach(([x, y], i) => (i ? k.lineTo(x, y + 5) : k.moveTo(x, y + 5))); k.stroke();
  // Kuala Woh: reservoir behind a curved dam wall, penstock pipes, power house with a lit window, switchyard pylons
  k.fillStyle = pc(p, "#8e9a96", "#16223c"); k.beginPath(); k.ellipse(856, 1160, 100, 12, -0.08, 0, TAU); k.fill();
  k.fillStyle = pc(p, "#e4dfd0", "#2a3450"); k.beginPath(); k.moveTo(800, 1168); k.quadraticCurveTo(850, 1182, 905, 1168); k.lineTo(905, 1180); k.quadraticCurveTo(850, 1194, 800, 1180); k.fill();
  k.strokeStyle = pc(p, "#d8d2c0", "#2a3450"); k.lineWidth = 3; for (let i = 0; i < 2; i++) { k.beginPath(); k.moveTo(840 + i * 8, 1185); k.lineTo(800 + i * 8, 1238); k.stroke(); }
  k.fillStyle = pc(p, "#efe8d6", "#2c3654"); k.fillRect(770, 1236, 60, 24); k.fillStyle = pc(p, "#7a6e5a", "#0e1628"); k.beginPath(); k.moveTo(766, 1236); k.lineTo(800, 1226); k.lineTo(834, 1236); k.fill();
  k.strokeStyle = pc(p, "#3a3a34", "#0a1020"); k.lineWidth = 1.5; for (let i = 0; i < 4; i++) { const x = 700 - i * 60, y = 1262 + i * 18; k.beginPath(); k.moveTo(x - 6, y); k.lineTo(x, y - 26); k.lineTo(x + 6, y); k.moveTo(x - 7, y - 20); k.lineTo(x + 7, y - 20); k.stroke(); if (i) { k.beginPath(); k.moveTo(x, y - 24); k.quadraticCurveTo(x + 30, y - 18, x + 60, y - 42); k.stroke(); } }
  // the road (with the old Tapah - Cameron road bends) + Tapah town blocks at the valley mouth
  k.strokeStyle = pc(p, "rgba(220,206,176,0.7)", "rgba(40,50,80,0.6)"); k.lineWidth = 3; k.beginPath(); k.moveTo(-250, 1560); k.bezierCurveTo(100, 1520, 200, 1460, 340, 1450); k.bezierCurveTo(520, 1440, 560, 1360, 700, 1330); k.bezierCurveTo(800, 1300, 760, 1270, 790, 1262); k.stroke();
  for (let i = 0; i < 70; i++) { const x = -200 + hash(i * 1.7) * 480, y = 1470 + hash(i * 4.3) * 200; k.fillStyle = pc(p, hash(i) > 0.5 ? "#d8d0bc" : "#a89a82", "#0e1628"); k.fillRect(x, y, 8 + 10 * hash(i * 2), 6 + 6 * hash(i * 3)); }
  // paddy / oil-palm patchwork near the town
  for (let i = 0; i < 18; i++) { k.fillStyle = pc(p, i % 2 ? "rgba(150,160,110,0.45)" : "rgba(120,130,80,0.45)", "rgba(6,10,20,0.5)"); k.save(); k.translate(260 + (i % 6) * 70, 1560 + Math.floor(i / 6) * 40); k.rotate(-0.2); k.fillRect(0, 0, 60, 30); k.restore(); }
}
const TOWN_L: P2[] = Array.from({ length: 34 }, (_, i) => [-180 + hash(i * 5.3) * 470, 1475 + hash(i * 2.9) * 190] as P2);
function placeShot(): Shot {
  return {
    name: "place", a: PA, b: PB, dust: 0.1,
    draw: (c, p, u, t, L) => {
      const ms = mist(t);
      L(0.3); cached(c, p, "h10a_pl_sky", -250, -250, 1580, 1150, 0.5, (k) => plSky(k, p));
      { glowDot(c, 1000, 640, 420, lit(p) ? 0.55 : 0.3, "255,206,160"); c.fillStyle = pc(p, "#fff0d8", "#6a5a60"); c.beginPath(); c.arc(1010, 610 - 12 * u, 24, 0, TAU); c.fill(); }
      for (let i = 0; i < 3; i++) { const q = (t * 0.05 + i * 0.33) % 1; flyer(c, lerp(-80, 1160, q), 380 + 50 * i + 20 * Math.sin(q * 8 + i), 9, 0.5 + 0.5 * Math.sin(t * 10 + i), pc(p, "#3a3430", "#03050c")); }
      L(0.55); cached(c, p, "h10a_pl_range", -250, 200, 1580, 900, 0.6, (k) => plRange(k, p));
      // waterfall thread (flowing dashes) + its spray
      c.strokeStyle = pc(p, "rgba(250,250,244,0.9)", "rgba(140,170,220,0.6)"); c.lineWidth = 3; c.setLineDash([10, 8]); c.lineDashOffset = -t * 50; c.beginPath(); c.moveTo(905, 640); c.quadraticCurveTo(912, 720, 906, 820); c.stroke(); c.setLineDash([]);
      glowDot(c, 906, 820, 26, lit(p) ? 0.5 : 0.25, "250,250,244");
      // cloud cap tearing off the summit
      for (let i = 0; i < 5; i++) { c.fillStyle = pc(p, "rgba(236,232,224,0.35)", "rgba(70,86,116,0.3)"); c.beginPath(); c.ellipse(700 + i * 50 + (t - PA) * 7 + 15 * Math.sin(t * 0.4 + i), 370 + i * 6, 80, 14, 0, 0, TAU); c.fill(); }
      L(0.8); cached(c, p, "h10a_pl_valley", -250, 940, 1580, 820, 0.6, (k) => plValley(k, p));
      // Tapah's lights (slow twinkle), a car's headlights climbing the road, smoke from a kampung fire, mist in the valley floor
      for (let i = 0; i < TOWN_L.length; i++) { const [x, y] = TOWN_L[i], g = 0.6 + 0.4 * Math.sin(t * (0.7 + hash(i)) + i); glowDot(c, x, y, 9, 0.7 * g, "255,214,160"); }
      { const q = ((t - PA) * 0.08) % 1, x = lerp(-150, 330, q), y = lerp(1545, 1452, q); glowDot(c, x, y, 12, 0.9, "255,240,210"); }
      glowDot(c, 800, 1248, 12, 0.8, "255,220,170"); glowDot(c, 820, 1170, 8, 0.6, "255,220,170");
      for (let i = 0; i < 6; i++) { const q = ((t * 0.12 + i / 6) % 1); c.fillStyle = pc(p, `rgba(220,216,206,${0.35 * (1 - q)})`, `rgba(60,70,100,${0.3 * (1 - q)})`); c.beginPath(); c.arc(360 + q * 40 + 8 * Math.sin(t + i), 1430 - q * 90, 6 + q * 18, 0, TAU); c.fill(); }
      for (let i = 0; i < 3; i++) fogBand(c, p, 1250 + i * 90, 50, (lit(p) ? 0.2 : 0.25) * (0.5 + ms), t * (0.6 + 0.2 * i), 21 + i);
      // the cloud sea: a bank across the frame with the gap over the valley
      L(0.9); cloudBank(c, p, -250, 1330, 900, 70, t, 7, lit(p) ? 0.85 : 0.6, 7);
      cloudBank(c, p, 500, 1330, 1000, 50, t, 11, lit(p) ? 0.6 : 0.45, 5);
      cloudBank(c, p, -250, 300, 1040, 40, t, 13, lit(p) ? 0.5 : 0.4, 4);
      // near summit moss edge at the bottom (we stand on Batu Putih): a mossy tree + beard lichen in the wind
      L(1.3); cached(c, p, "h10a_pl_near", -250, 1450, 1580, 600, 0.5, (k) => { const f = pc(p, "#3e4630", "#03060e"); k.fillStyle = f; k.beginPath(); k.moveTo(-250, 2050); for (let x = -250; x <= 1330; x += 10) k.lineTo(x, 1760 - 60 * Math.sin(x * 0.005) - 20 * hash(x)); k.lineTo(1330, 2050); k.fill(); for (let i = 0; i < 9; i++) mossMound(k, p, -200 + i * 190, 1800 - 40 * Math.sin(i), 260, 90, 200 + i, MOSS2(p)); rhodo(k, p, 980, 1760, 160, 3); });
      fg(c, p, L, () => { beard(c, p, 1040, -40, 420, 40 * Math.sin(t * 0.7) + 25, 3, p.fig, 7); c.fillRect(1030, -100, 30, 500); }, 8);
    },
    lights: (u, t) => {
      void t; return [{ k: "spot", x: 1000, y: 640, r: 900, i: 0.55, col: SUNRISE }, { k: "spot", x: 600, y: 500, r: 800, i: 0.3, col: DAWN }, { k: "spot", x: 380, y: 1300, r: 600, i: 0.28, col: CLOUD }, { k: "spot", x: 800, y: 1200, r: 400, i: 0.2, col: DAWN }, { k: "spot", x: 540, y: 1750, r: 700, i: 0.15, col: CLOUD }];
    },
    amb: () => 0.16,
    cam: cuts([{ a: PA, z0: 1.04, z1: 1.1, cx0: 560, cy0: 900, cx1: 600, cy1: 880 }], PB),
  };
}
// ------------------------------------------------------------------ people helpers: pack on a kawan, headlamp on any rig figure, breath vapour, foot plants
/** daypack strapped on a rig figure (drawn after it, against the back) */
function packOn(c: C2, p: Pal, J: Joints, k = 1) {
  const d = J.d, u = J.u, sx = J.sh[0], sy = J.sh[1], hx = J.hip[0], hy = J.hip[1], bx = (sx + hx) / 2 - d * 0.078 * u * k, by = (sy + hy) / 2 - 0.015 * u, ang = Math.atan2(sx - hx, hy - sy);
  c.save(); c.translate(bx, by); c.rotate(ang); c.fillStyle = p.fig; c.beginPath(); c.roundRect(-0.07 * u * k, -0.16 * u, 0.14 * u * k, 0.3 * u, 0.035 * u); c.fill();
  c.beginPath(); c.roundRect(-0.06 * u * k, -0.205 * u, 0.12 * u * k, 0.06 * u, 0.02 * u); c.fill(); // lid
  if (u > 150) { c.strokeStyle = lit(p) ? "rgba(228,212,178,0.55)" : "rgba(84,104,142,0.28)"; c.lineWidth = Math.max(1, u * 0.004); c.beginPath(); c.moveTo(-0.055 * u * k, -0.15 * u); c.lineTo(0.055 * u * k, -0.15 * u); c.roundRect(-0.045 * u * k, 0.02 * u, 0.09 * u * k, 0.09 * u, 0.01 * u); c.moveTo(-d * 0.07 * u * k, -0.1 * u); c.lineTo(-d * 0.07 * u * k, 0.1 * u); c.stroke();
    c.strokeStyle = lit(p) ? "rgba(250,244,224,0.8)" : "rgba(140,160,196,0.35)"; c.lineWidth = Math.max(1.5, u * 0.006); c.beginPath(); c.moveTo(-0.05 * u * k, 0.13 * u); c.lineTo(0.05 * u * k, 0.13 * u); c.stroke(); } // reflective strip
  c.restore();
}
function lampDot(c: C2, J: Joints, i = 1) { const h = headlampOf(J); glowDot(c, h.x, h.y, Math.max(8, J.u * 0.05), 0.95 * i, "240,246,255"); c.fillStyle = `rgba(255,255,250,${i})`; c.beginPath(); c.arc(h.x, h.y, Math.max(1.5, J.u * 0.006), 0, TAU); c.fill(); }
/** cold-air breath puff from the mouth (cycle per s, eased in/out) */
function breathPuff(c: C2, p: Pal, J: Joints, t: number, per: number, seed: number) {
  const q = (((t + seed) % per) + per) % per / per; if (q > 0.7) return; const a = Math.sin((q / 0.7) * Math.PI) * 0.4, HS = J.HS;
  const mx = J.head[0] + J.d * HS * (0.55 + 0.9 * q), my = J.head[1] + HS * (0.25 - 0.35 * q), r = HS * (0.12 + 0.45 * q);
  const g = c.createRadialGradient(mx, my, 0, mx, my, r); const col = lit(p) ? "246,244,236" : "120,140,180"; g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.fillRect(mx - r, my - r, 2 * r, 2 * r);
}
function plants(Hh: number, ph0: number, ph1: number, str: number) {
  const out: number[] = []; for (let ph = ph0; ph <= ph1; ph += 0.04) { const f = footPlant(ph, Hh, { stride: str }); for (const L2 of [f.F, f.B]) if (L2.contact && !out.some((g) => Math.abs(g - L2.ground) < 0.02 * Hh)) out.push(L2.ground); }
  return out.sort((a, b) => a - b);
}
/** a root step across the trail: top flush with the (sloped) ground at the foot, eroded soil riser under it, moss on top */
function rootStep(c: C2, p: Pal, x: number, gy: (x: number) => number, w: number, th: number, seed: number) {
  const x0 = x - w / 2, x1 = x + w / 2, y0 = gy(x0), y1 = gy(x1);
  c.fillStyle = shade(p, 0.5); c.beginPath(); c.moveTo(x0 - w * 0.1, y0); c.lineTo(x1, y1); c.lineTo(x1, y1 + th * 2.2); c.lineTo(x0 - w * 0.1, y0 + th * 2.6); c.fill();
  root(c, p, [[x0 - w * 0.25, y0 + th * 0.6], [x0, y0 + th * 0.45], [x, gy(x) + th * 0.5], [x1, y1 + th * 0.5], [x1 + w * 0.3, y1 + th * 0.9]], th, th * 0.6, (seed % 2 ? BARK : BARK2)(p), seed);
}

// ================================================================== 3 TEAM: 2 am, a line of headlamps on the forest trail (14 hikers + 2 guides); the camera finds Jaslinda
const [TA, TB] = SHOT_RANGE("team"), JAS = CUE("jaslinda"), EKSP = CUE("ekspedisi");
const T_C2 = TA + 1.85, T_STR = 0.72, T_PER = 1.15, HN = Math.round(sizeFor("adult", "wide") * 0.85), HF = 180, NY = 1180, FY = 700, HMED = sizeFor("adult", "medium"), MY = 1740;
type Hk = { x: number; y: number; H: number; dir: 1 | -1; ph: number; seed: number; jas: boolean };
const tPh = (t: number, o: number) => (TAU * (t - TA)) / T_PER + o;
function teamAt(t: number): Hk[] {
  const out: Hk[] = [];
  for (let i = 0; i < 12; i++) { const o = hash(i * 3.7) * TAU, ph = tPh(t, o); out.push({ x: -60 + i * 128 + 30 * hash(i) - (walkDistance(ph, HF, { stride: T_STR }) - walkDistance(o, HF, { stride: T_STR })), y: FY + 6 * Math.sin(i * 1.3), H: HF, dir: -1, ph, seed: 40 + i, jas: false }); }
  for (let i = 0; i < 4; i++) { const o = [0.3, 2.2, 4.1, 1.2][i], ph = tPh(t, o); out.push({ x: -80 + i * 300 + walkDistance(ph, HN, { stride: T_STR }) - walkDistance(o, HN, { stride: T_STR }), y: NY, H: HN, dir: 1, ph, seed: [21, 30, 7, 24][i], jas: i === 2 }); }
  return out;
}
const jasX = (t: number) => teamAt(t)[14].x;
const medPh = (t: number) => tPh(t, 4.1);
const medX = (t: number) => 540 + walkDistance(medPh(t) - medPh(T_C2), HMED, { stride: T_STR });
let T_FEET: number[] | null = null;
const tFeet = () => (T_FEET ??= plants(HMED, medPh(T_C2) - 8, medPh(TB) + 8, T_STR));
function tmBack(k: C2, p: Pal) {
  const g = k.createLinearGradient(0, -400, 0, 1700); g.addColorStop(0, pc(p, "#5a6270", "#02040a")); g.addColorStop(1, pc(p, "#7a7a68", "#081020")); k.fillStyle = g; k.fillRect(-600, -400, 2600, 2100);
  mossRows(k, p, -600, 2000, 720, 51, 3, 760);
}
function tmGround(k: C2, p: Pal) {
  // upper switchback (far row) and the lower trail (near row), slope between, roots, moss, ferns, pitchers, rhodo, a rope on stakes
  k.fillStyle = SOIL(p); k.fillRect(-600, FY - 20, 2600, 1400);
  k.fillStyle = MOSS2(p); k.beginPath(); k.moveTo(-600, FY + 20); for (let x = -600; x <= 2000; x += 30) k.lineTo(x, FY + 22 + 6 * Math.sin(x * 0.02)); for (let x = 2000; x >= -600; x -= 30) k.lineTo(x, NY - 60 + 14 * Math.sin(x * 0.013)); k.closePath(); k.fill();
  for (let i = 0; i < 40; i++) mossMound(k, p, -600 + hash(i * 2.1) * 2600, FY + 60 + hash(i * 3.9) * (NY - FY - 120), 80 + 120 * hash(i), 30 + 40 * hash(i * 2), 300 + i);
  for (let i = 0; i < 16; i++) { const x = -560 + i * 170 + 60 * hash(i * 4.4); if (i % 3 === 0) rhodo(k, p, x, NY - 70, 120, i); else fern(k, p, x, NY - 60, 170, -Math.PI / 2 + (hash(i * 9) - 0.5) * 1.4, 0, i % 2 ? LEAF(p) : LEAF2(p), 2); }
  for (let i = 0; i < 9; i++) pitcher(k, p, -500 + i * 290 + 80 * hash(i), FY + 120 + 200 * hash(i * 5), 34, 0.1);
  litter(k, p, -600, 2000, FY - 10, FY + 18, 200, 3, 0.5); litter(k, p, -600, 2000, NY - 40, NY + 60, 260, 9, 1.0);
  for (let i = 0; i < 12; i++) { const x = -560 + i * 230 + 90 * hash(i * 1.7); root(k, p, [[x - 120, NY + 10], [x - 30, NY - 4], [x + 60, NY + 4], [x + 150, NY + 22]], 18, 8, i % 2 ? BARK(p) : BARK2(p), i); }
  k.fillStyle = pc(p, "#4a3a2a", "#05080f"); k.fillRect(-600, NY + 50, 2600, 900); litter(k, p, -600, 2000, NY + 70, NY + 760, 380, 17, 1.6);
  for (let i = 0; i < 10; i++) mossMound(k, p, -560 + i * 270, NY + 200 + 120 * hash(i), 240, 90, 500 + i, MOSS2(p));
}
function tmMedBack(k: C2, p: Pal) {
  const g = k.createLinearGradient(0, -300, 0, 2000); g.addColorStop(0, pc(p, "#4e5664", "#02040a")); g.addColorStop(1, pc(p, "#6a6a58", "#060c18")); k.fillStyle = g; k.fillRect(-400, -300, 3400, 2300);
  mossRows(k, p, -400, 3000, 1500, 61, 3, 1100);
}
function teamShot(): Shot {
  return {
    name: "team", a: TA, b: TB, dust: 0.5,
    draw: (c, p, u, t, L) => {
      const cr = cricketsOn(t), wn = 0.5 + 0.5 * gust(t);
      if (t < T_C2) {
        const ppl = teamAt(t);
        L(0.6); cached(c, p, "h10a_tm_back", -600, -400, 2600, 2100, 0.4, (k) => tmBack(k, p));
        fogBand(c, p, 640, 90, lit(p) ? 0.3 : 0.34, t, 3, -600, 2000);
        L(1); cached(c, p, "h10a_tm_gnd", -600, FY - 30, 2600, 1400, 0.5, (k) => tmGround(k, p));
        // far row (walking left on the upper switchback): tiny figures with packs + headlamps
        for (const h of ppl.filter((q) => q.H === HF)) { const J = kawan(c, p, h.x, h.y, h.H, p.fig, { dir: h.dir, walk: h.ph, stride: T_STR, lean: 0.1, idle: { t, seed: h.seed, amount: 0.3 } }, { t, seed: h.seed }); packOn(c, p, J); lampDot(c, J, flick(t + h.seed)); }
        fogBand(c, p, FY + 90, 60, lit(p) ? 0.25 : 0.3, t * 1.3, 8, -600, 2000);
        // moths in the lamps, a frog on the bank, a dripping branch, beard lichen over the trail
        for (let m = 0; m < 6; m++) { const a = t * (1.1 + 0.2 * m) + m * 2.1, bx = jasX(t) + 200 + m * 60; moth(c, p, bx + Math.cos(a) * 50, NY - 520 + Math.sin(a * 1.3) * 60 + m * 20, 4, 0.5 + 0.5 * Math.sin(t * 20 + m), Math.sin(a) * 0.5); }
        for (let i = 0; i < 8; i++) beard(c, p, -400 + i * 300 + 60 * hash(i), 180 + 80 * hash(i * 2), 140, 14 * wn * Math.sin(t * 0.8 + i), 600 + i);
        drip(c, p, jasX(t) + 380, 420, NY + 10, t, 2.2, 0.3);
        // near row: 3 hikers + Jaslinda (third), packs, poles, headlamps, breath vapour in the cold
        for (const h of ppl.filter((q) => q.H === HN)) {
          groundShadow(c, p, h.x + 0.04 * h.H, h.y + 3, 0.16 * h.H, 0.02 * h.H, 0.4);
          const J = h.jas ? jaslinda(c, p, h.x, h.y, h.H, p.fig, { dir: 1, walk: h.ph, stride: T_STR }, { t, act: "hike", headlamp: true, pack: true, seed: 7 })
            : kawan(c, p, h.x, h.y, h.H, p.fig, { dir: 1, walk: h.ph, stride: T_STR, lean: 0.1, idle: { t, seed: h.seed, amount: 0.35 } }, { t, seed: h.seed });
          if (!h.jas) packOn(c, p, J); lampDot(c, J, flick(t + h.seed)); breathPuff(c, p, J, t, 2.6, h.seed * 0.37);
        }
        for (let i = 0; i < 10; i++) { const a = t * 0.3 + i * 1.7; glowDot(c, jasX(t) - 300 + i * 90 + 30 * Math.sin(a), NY - 300 - 80 * Math.sin(a * 0.7 + i), 8, 0.4 * cr * (0.5 + 0.5 * Math.sin(t * 1.3 + i * 2)), "214,255,160"); } // fireflies
        L(1.3); for (let kk = -2; kk < 9; kk++) { const x = kk * 300 + 80 * hash(kk), y = 1700; fern(c, p, x, y, 300, -Math.PI / 2 + (kk % 2 ? 0.6 : -0.6), 0.4 * Math.sin(t * 0.6 + kk) * wn, LEAF2(p), 3); }
        fg(c, p, L, () => { beard(c, p, 1060, -40, 380, 20 * Math.sin(t * 0.7), 3, p.fig, 6); c.fillRect(-60, -100, 50, 1500); }, 8);
        void JAS; return;
      }
      // MEDIUM: walking with her (the world scrolls), her headlamp beam on the roots ahead, a follower's lamp behind, the far lamp line up the slope
      const jx = medX(t), panX = jx - 540;
      L(0.5); c.translate(-panX * 0.35, 0); cached(c, p, "h10a_tm_mback", -400, -300, 3400, 2300, 0.35, (k) => tmMedBack(k, p));
      for (let i = 0; i < 9; i++) { const q = i / 9, lx = 1300 - i * 160 + panX * 0.35 - ((t - T_C2) * 20), ly = 560 + 50 * Math.sin(i * 1.4) + q * 260; glowDot(c, lx, ly, 22, 0.7 * flick(t + i), "240,246,255"); } // the lamp line zigzagging up behind
      fogBand(c, p, 900, 160, lit(p) ? 0.3 : 0.35, t, 4, -400 + panX * 0.35, 1800 + panX * 0.35);
      L(1); c.translate(-panX, 0);
      { const xa = panX - 300, xb = panX + 1400; c.fillStyle = SOIL(p); c.fillRect(xa, MY - 10, xb - xa, 500); c.fillStyle = MOSS2(p); c.fillRect(xa, MY - 60, xb - xa, 40);
        for (let x = Math.floor(xa / 120) * 120; x < xb; x += 120) { const s = Math.round(x / 120); mossMound(c, p, x + 50 * hash(s), MY - 40, 160, 60 + 30 * hash(s * 2), s, s % 2 ? MOSS(p) : MOSS2(p)); if (s % 3 === 0) fern(c, p, x, MY - 50, 260, -Math.PI / 2 + (hash(s) - 0.5) * 1.2, 0.3 * Math.sin(t * 0.6 + s) * wn, LEAF2(p), 2.5); if (s % 5 === 2) pitcher(c, p, x + 30, MY - 110, 50, 0.2); }
        litter(c, p, xa, xb, MY, MY + 200, 70, Math.floor(panX / 100), 1.6);
        tFeet().forEach((g, i) => { const xc = 540 + g - walkDistance(medPh(T_C2), HMED, { stride: T_STR }) + 0.04 * HMED; if (xc < xa - 300 || xc > xb + 300) return; rootStep(c, p, xc, () => MY, 0.2 * HMED, 0.03 * HMED, 700 + i); }); }
      // the follower (guide) behind her, half in the fog, lamp on
      { const fx = jx - 640, Jf = kawan(c, p, fx, MY, HMED, p.fig, { dir: 1, walk: medPh(t) + 2.6, stride: T_STR, lean: 0.1, idle: { t, seed: 30, amount: 0.3 } }, { t, seed: 30 }); packOn(c, p, Jf); lampDot(c, Jf, flick(t + 3)); breathPuff(c, p, Jf, t, 2.6, 1.1); }
      fogBand(c, p, MY - 500, 260, lit(p) ? 0.28 : 0.32, t, 9, panX - 600, panX + 200);
      { const J = jaslinda(c, p, jx, MY, HMED, p.fig, { dir: 1, walk: medPh(t), stride: T_STR }, { t, act: "hike", headlamp: true, pack: true, seed: 7 }); lampDot(c, J, flick(t)); breathPuff(c, p, J, t, 2.6, 0.2); }
      for (let m = 0; m < 5; m++) { const a = t * (1.2 + 0.2 * m) + m * 2.1; moth(c, p, jx + 420 + Math.cos(a) * 80, 900 + Math.sin(a * 1.3) * 90 + m * 30, 6, 0.5 + 0.5 * Math.sin(t * 20 + m), Math.sin(a) * 0.5); }
      for (let i = 0; i < 3; i++) beard(c, p, jx + 300 + i * 260, 380 + 30 * i, 160, 16 * wn * Math.sin(t * 0.8 + i), 650 + i);
      L(1); c.translate(0, 0); fogBand(c, p, 1500, 80, lit(p) ? 0.14 : 0.2, t, 13);
      fg(c, p, L, () => { fern(c, p, 1150, 260, 420, Math.PI * 0.8, 0.5 * Math.sin(t * 0.7) * wn, p.fig, 6); }, 9);
      void EKSP;
    },
    lights: (u, t) => {
      if (t < T_C2) {
        const ls: Light[] = [{ k: "spot", x: jasX(t), y: 600, r: 900, i: 0.08, col: MOON }];
        for (const h of teamAt(t)) { const ox = h.x + h.dir * 0.06 * h.H, oy = h.y - 0.9 * h.H; if (ox < jasX(t) - 1100 || ox > jasX(t) + 1100) continue;
          ls.push(h.H === HN ? { k: "cone", ox, oy, tx: h.x + h.dir * 0.75 * h.H, ty: h.y + 10, w: 0.28 * h.H, r: 0.42 * h.H, i: 0.85 * flick(t + h.seed), col: HEADLAMP, beam: h.jas ? 0.9 : 0.5 }
            : { k: "cone", ox, oy, tx: h.x + h.dir * 0.8 * h.H, ty: h.y + 6, w: 0.3 * h.H, r: 0.5 * h.H, i: 0.7, col: HEADLAMP }); }
        return ls;
      }
      const hx = 540 + 0.07 * HMED, hy = MY - 0.9 * HMED;
      return [{ k: "cone", ox: hx, oy: hy, tx: 1000, ty: MY + 20, w: 260, r: 420, i: 0.95 * flick(t), col: HEADLAMP, beam: 0.9 }, { k: "cone", ox: hx - 640, oy: hy, tx: 260, ty: MY + 20, w: 200, r: 300, i: 0.55 * flick(t + 3), col: HEADLAMP, beam: 0.5 },
        { k: "spot", x: 540, y: 1000, r: 700, i: 0.12, col: HEADLAMP }, { k: "spot", x: 700, y: 600, r: 700, i: 0.06, col: MOON }];
    },
    amb: () => 0.05,
    cam: (u, t) => (t < T_C2 ? { z: move(t, TA, T_C2, 1.0, 1.3), cx: move(t, TA, T_C2, 560, jasX(T_C2) + 40), cy: move(t, TA, T_C2, 880, 960), rot: 0 } : { z: move(t, T_C2, TB, 1.0, 1.04), cx: 540, cy: 1000, rot: 0 }),
  };
}

// ================================================================== 4 ALONE: morning, she climbs alone through the mossy cloud forest (foot-locked on the roots) → the fork → into the cloud
const [AA, AB] = SHOT_RANGE("alone"), SEORANG = CUE("seorang");
const A_C2 = AA + 1.85, AH = sizeFor("adult", "wide"), A_STR = 0.62, AS = 0.22, AX0 = 520, AY0 = 1150;
const aPh = (t: number) => walkPhase(t) ?? (TAU * (t - AA)) / 1.2;
const aWX = (t: number) => AX0 + walkDistance(aPh(t), AH, { stride: A_STR });
const aGY = (x: number) => AY0 - AS * (x - AX0);
let A_FEET: number[] | null = null;
const aFeet = () => (A_FEET ??= plants(AH, -8, aPh(A_C2) + 10, A_STR));
const BH = Math.round(AH * 0.8), BS = 0.3, BX0 = 210, BY0 = 1150;
const bWX = (t: number) => BX0 + walkDistance(aPh(t) - aPh(A_C2), BH, { stride: A_STR });
const bGY = (x: number) => BY0 - BS * (x - BX0);
let B_FEET: number[] | null = null;
const bFeet = () => (B_FEET ??= plants(BH, aPh(A_C2) - 6, aPh(AB) + 6, A_STR).map((g) => g - walkDistance(aPh(A_C2), BH, { stride: A_STR })));
function alFar(k: C2, p: Pal) {
  const g = k.createLinearGradient(0, -500, 0, 1900); g.addColorStop(0, pc(p, "#c8ccc4", "#0c1426")); g.addColorStop(1, pc(p, "#9ea090", "#0a1222")); k.fillStyle = g; k.fillRect(-500, -500, 2600, 2400);
  mossRows(k, p, -500, 2100, 1300, 71, 3, 900);
}
function alMid(k: C2, p: Pal) {
  for (let i = 0; i < 7; i++) { const x = -300 + i * 400 + 90 * hash(i * 3.1), yb = 1250 - 0.15 * (x - 640); mossyTree(k, p, x, yb, 900 + 300 * hash(i), 200 + i, (hash(i * 5) - 0.5) * 0.5, i % 2 ? BARK(p) : BARK2(p)); }
  for (let i = 0; i < 4; i++) treeFern(k, p, -100 + i * 650 + 100 * hash(i * 7), 1200 - 0.15 * (i * 650 - 740), 520, 30 + i);
  for (let i = 0; i < 9; i++) pitcher(k, p, -200 + i * 300 + 60 * hash(i), 560 + 160 * hash(i * 3), 38 + 10 * hash(i * 2), 0.15 * (hash(i) - 0.5));
  bamboo(k, p, 1800, 1000, 700, 7, 9);
}
function alTrail(k: C2, p: Pal) {
  const x0 = -500, x1 = 2700;
  k.fillStyle = SOIL(p); k.beginPath(); k.moveTo(x0, aGY(x0) - 30); for (let x = x0; x <= x1; x += 40) k.lineTo(x, aGY(x) - 18 * Math.sin(x * 0.01) - 30); k.lineTo(x1, 2300); k.lineTo(x0, 2300); k.closePath(); k.fill();
  k.fillStyle = pc(p, "#5e4a34", "#0a0f1c"); k.beginPath(); k.moveTo(x0, aGY(x0) - 6); for (let x = x0; x <= x1; x += 40) k.lineTo(x, aGY(x) - 4); for (let x = x1; x >= x0; x -= 40) k.lineTo(x, aGY(x) + 70); k.closePath(); k.fill();
  for (let i = 0; i < 60; i++) { const x = x0 + hash(i * 2.7) * (x1 - x0), dy = 90 + Math.pow(hash(i * 5.1), 1.2) * 760; mossMound(k, p, x, aGY(x) + dy, 120 + 140 * hash(i), 40 + 50 * hash(i * 2), 800 + i, i % 2 ? MOSS(p) : MOSS2(p)); }
  for (let i = 0; i < 380; i++) { const x = x0 + hash(i * 3.7) * (x1 - x0), dy = Math.pow(hash(i * 6.1), 1.2) * 800 + 50; litter(k, p, x, x + 1, aGY(x) + dy, aGY(x) + dy + 1, 1, i, 0.8 + dy / 600); }
  for (let i = 0; i < 8; i++) { const x = -350 + i * 400 + 100 * hash(i), y = aGY(x) - 30; rock(k, p, x, y, 120 + 60 * hash(i * 2), 60 + 30 * hash(i * 3), 300 + i, 0.9); }
  for (let i = 0; i < 16; i++) { const x = -450 + i * 200 + 60 * hash(i * 4.7), y = aGY(x) - 40; if (i % 4 === 0) rhodo(k, p, x, y, 150, i); else fern(k, p, x, y, 200 + 60 * hash(i), -Math.PI / 2 + (hash(i * 9) - 0.5) * 1.4, 0, i % 2 ? LEAF(p) : LEAF2(p), 2.4); }
  for (let i = 0; i < 10; i++) { const x = -400 + i * 330, y = aGY(x) + 160 + 140 * hash(i); pitcher(k, p, x, y, 40, 0); pitcher(k, p, x + 30, y + 6, 28, 0.2); } // ground pitchers in the moss
  for (let i = 0; i < 7; i++) { const x = -300 + i * 470, y = aGY(x) + 420 + 200 * hash(i); mushrooms(k, p, x, y, 18, 5, i * 3); }
  aFeet().forEach((g, i) => rootStep(k, p, AX0 + g + 0.04 * AH, aGY, 0.2 * AH, 0.035 * AH, 400 + i));
}
function alFork(k: C2, p: Pal) {
  // static wide at the fork: lower trail from the left, branch A up-left behind the trees (ribbon), branch B (hers) up-right into the cloud
  const g = k.createLinearGradient(0, -250, 0, 2030); g.addColorStop(0, pc(p, "#d0d2ca", "#0c1426")); g.addColorStop(1, pc(p, "#a6a896", "#0a1222")); k.fillStyle = g; k.fillRect(-250, -250, 1580, 2280);
  mossRows(k, p, -250, 1330, 1000, 91, 3, 900);
  k.fillStyle = SOIL(p); k.beginPath(); k.moveTo(-250, bGY(-250) - 40); for (let x = -250; x <= 1330; x += 30) k.lineTo(x, bGY(x) - 40 - 10 * Math.sin(x * 0.02)); k.lineTo(1330, 2030); k.lineTo(-250, 2030); k.fill();
  k.fillStyle = pc(p, "#5e4a34", "#0a0f1c"); k.beginPath(); k.moveTo(-250, bGY(-250) - 6); for (let x = -250; x <= 1330; x += 30) k.lineTo(x, bGY(x) - 4); for (let x = 1330; x >= -250; x -= 30) k.lineTo(x, bGY(x) + 60); k.fill();
  // the other branch: a narrower path curling up-left from the fork at x≈120
  k.strokeStyle = pc(p, "#6a5640", "#0a0f1c"); k.lineWidth = 40; k.beginPath(); k.moveTo(130, bGY(130)); k.quadraticCurveTo(60, bGY(130) - 140, -60, bGY(130) - 260); k.stroke();
  for (let i = 0; i < 6; i++) { const x = -200 + i * 290 + 60 * hash(i), yb = bGY(x) - 50; mossyTree(k, p, x, yb, 820 + 200 * hash(i), 900 + i, (hash(i * 4) - 0.5) * 0.4, i % 2 ? BARK(p) : BARK2(p)); }
  treeFern(k, p, 860, bGY(860) - 30, 480, 5); treeFern(k, p, 40, bGY(40) - 30, 420, 6);
  for (let i = 0; i < 40; i++) { const x = -250 + hash(i * 2.9) * 1580, y = bGY(x) + 80 + hash(i * 4.4) * 700; mossMound(k, p, x, y, 120 + 120 * hash(i), 40 + 40 * hash(i * 2), 1000 + i, i % 2 ? MOSS(p) : MOSS2(p)); }
  for (let i = 0; i < 9; i++) { const x = -200 + i * 170, y = bGY(x) - 40; if (i % 3 === 1) rhodo(k, p, x, y, 130, i + 40); else fern(k, p, x, y, 180, -Math.PI / 2 + (hash(i * 7) - 0.5) * 1.3, 0, LEAF(p), 2.2); }
  litter(k, p, -250, 1330, bGY(1330) + 100, 1900, 360, 61, 1.3);
  for (let i = 0; i < 6; i++) { pitcher(k, p, 80 + i * 170, bGY(80 + i * 170) + 230 + 90 * hash(i), 42, 0.1); }
  // a wooden trail marker post at the fork (arrows carved, no words)
  k.fillStyle = pc(p, "#8a7050", "#0c1424"); k.fillRect(150, bGY(150) - 240, 16, 220); k.beginPath(); k.moveTo(96, bGY(150) - 236); k.lineTo(166, bGY(150) - 236); k.lineTo(166, bGY(150) - 206); k.lineTo(96, bGY(150) - 206); k.lineTo(80, bGY(150) - 221); k.fill(); k.beginPath(); k.moveTo(150, bGY(150) - 196); k.lineTo(220, bGY(150) - 196); k.lineTo(236, bGY(150) - 181); k.lineTo(220, bGY(150) - 166); k.lineTo(150, bGY(150) - 166); k.fill();
  if (lit(p)) { k.strokeStyle = p.ink; k.lineWidth = 1.4; k.strokeRect(150, bGY(150) - 240, 16, 220); }
  bFeet().forEach((g2, i) => rootStep(k, p, BX0 + g2 + 0.04 * BH, bGY, 0.2 * BH, 0.035 * BH, 500 + i));
}
function aloneShot(): Shot {
  return {
    name: "alone", a: AA, b: AB, dust: 0.45,
    draw: (c, p, u, t, L) => {
      const wn = 0.6 + 0.5 * gust(t), ms = mist(t), ph = aPh(t);
      if (t < A_C2) {
        const wx = aWX(t), gy = aGY(wx), panX = wx - AX0, panY = gy - AY0;
        const lay = (d: number, f: number) => { L(d); c.translate(-panX * f, -panY * f); };
        lay(0.4, 0.35); cached(c, p, "h10a_al_far", -500, -500, 2600, 2400, 0.4, (k) => alFar(k, p));
        cloudBank(c, p, -500 + panX * 0.35, 1600 + panX * 0.35, 700 + panY * 0.35, 120, t, 4, lit(p) ? 0.45 : 0.35, 10);
        lay(0.7, 0.65); cached(c, p, "h10a_al_mid", -500, -700, 3000, 2100, 0.45, (k) => alMid(k, p));
        for (let i = 0; i < 6; i++) beard(c, p, -200 + i * 420 + 60 * hash(i), 160 + 120 * hash(i * 2), 180, 18 * wn * Math.sin(t * 0.8 + i), 700 + i);
        thrush(c, p, 420 + 400, 520, 30, t, -1, 3); thrush(c, p, 1230, 640, 26, t + 1, 1, 7);
        fogBand(c, p, 820 + panY * 0.65, 130, (lit(p) ? 0.3 : 0.32) * (0.5 + ms), t * 1.5, 6, -500 + panX * 0.65, 1700 + panX * 0.65);
        lay(1, 1); cached(c, p, "h10a_al_trail", -500, 200, 3200, 2100, 0.5, (k) => alTrail(k, p));
        for (const [x, col] of [[900, PINK], [1500, ORANGE]] as [number, (p: Pal) => string][]) { const y = aGY(x) - 260; c.strokeStyle = BARK2(p); c.lineWidth = 3; c.beginPath(); c.moveTo(x - 10, y + 220); c.quadraticCurveTo(x - 20, y + 100, x, y - 20); c.stroke(); ribbon(c, p, x - 4, y + 30, 60, t, x, col(p), 0.7 * wn); }
        web(c, p, 1000, aGY(1000) - 330, 50, t, 9); dew(c, p, panX - 100, panX + 1200, aGY(panX + 500) + 100, aGY(panX + 500) + 600, 40, t, 3);
        drip(c, p, 1120, aGY(1120) - 600, aGY(1120) + 40, t, 2.4, 0.2);
        for (let i = 0; i < 5; i++) { const q = ((t - AA) * 0.16 + i * 0.2) % 1, lx = wx - 400 + i * 220 + 40 * Math.sin(q * 6 + i), ly = gy - 900 + q * 900; leaf(c, p, lx, ly, 14, q * 8 + i, 0.35, pc(p, "#b08a50", "#0e1628"), false); }
        { groundShadow(c, p, wx + 0.05 * AH, gy + 4, 0.2 * AH, 0.025 * AH, 0.45);
          c.save(); c.translate(wx, gy); c.transform(1, -AS, 0, 1, 0, 0); c.translate(-wx, -gy);
          jaslinda(c, p, wx, gy, AH, p.fig, { dir: 1, walk: ph, stride: A_STR }, { t, act: "hike", pack: true, seed: 7 });
          c.restore(); breathPuff(c, p, { head: [wx + 0.06 * AH, gy - 0.86 * AH - AS * 0.06 * AH], HS: 0.13 * AH, d: 1 } as unknown as Joints, t, 2.4, 0.5); }
        lay(1.4, 1.35); for (let kk = Math.floor((panX * 1.35 - 300) / 360); kk <= Math.ceil((panX * 1.35 + 1400) / 360); kk++) { const x = kk * 360 + 80 * hash(kk), y = 1820 - AS * (x - AX0); fern(c, p, x, y, 300, -Math.PI / 2 + (kk % 2 ? 0.6 : -0.6), 0.4 * Math.sin(t * 0.6 + kk) * wn, LEAF2(p), 3); }
        fg(c, p, L, () => { beard(c, p, -20, -80, 420, 30 * Math.sin(t * 0.6) * wn, 11, p.fig, 7); c.fillRect(1050, -100, 40, 1300); }, 8);
        return;
      }
      // the fork: she takes the right branch up into the cloud and is swallowed by it
      const wx = bWX(t), gy = bGY(wx), swallow = sst(AB - 0.6, AB - 0.05, t);
      L(1); cached(c, p, "h10a_al_fork", -250, -250, 1580, 2280, 0.5, (k) => alFork(k, p));
      for (let i = 0; i < 5; i++) beard(c, p, -150 + i * 290 + 40 * hash(i), 200 + 100 * hash(i * 2), 170, 16 * wn * Math.sin(t * 0.8 + i), 760 + i);
      ribbon(c, p, 100, bGY(130) - 300, 56, t, 3, PINK(p), 0.7 * wn); // on the other branch's twig
      { c.strokeStyle = BARK2(p); c.lineWidth = 3; c.beginPath(); c.moveTo(96, bGY(130) - 140); c.quadraticCurveTo(90, bGY(130) - 220, 100, bGY(130) - 300); c.stroke(); }
      web(c, p, 950, bGY(950) - 260, 44, t, 5); thrush(c, p, 690, bGY(690) - 520, 26, t, -1, 5);
      dew(c, p, -100, 1180, 1200, 1800, 40, t, 9);
      groundShadow(c, p, wx + 0.05 * BH, gy + 4, 0.2 * BH, 0.025 * BH, 0.4 * (1 - swallow));
      c.save(); c.translate(wx, gy); c.transform(1, -BS, 0, 1, 0, 0); c.translate(-wx, -gy);
      jaslinda(c, p, wx, gy, BH, p.fig, { dir: 1, walk: ph, stride: A_STR }, { t, act: "hike", pack: true, seed: 7 }); c.restore();
      // cloud rolling down the branch over her
      cloudBank(c, p, wx - 500, wx + 900, gy - 0.5 * BH, 0.5 * BH, t, 17, (lit(p) ? 0.1 : 0.1) + (lit(p) ? 0.8 : 0.6) * swallow, 9);
      fogBand(c, p, gy - 0.45 * BH, 0.5 * BH, (lit(p) ? 0.5 : 0.45) * (0.12 + 0.88 * swallow) * (0.6 + ms), t, 21, wx - 600, wx + 900);
      L(1); fogBand(c, p, 1500, 90, lit(p) ? 0.15 : 0.2, t, 13);
      fg(c, p, L, () => { beard(c, p, 60, -60, 360, 26 * Math.sin(t * 0.6) * wn, 5, p.fig, 6); }, 8);
    },
    lights: (u, t) => {
      if (t < A_C2) {
        const panX = aWX(t) - AX0, ls: Light[] = [{ k: "spot", x: 600, y: 700, r: 1100, i: 0.36, col: CLOUD }, { k: "spot", x: 640, y: 1300, r: 800, i: 0.24, col: CLOUD }];
        for (let i = 0; i < 4; i++) { const ax = 300 + i * 650 - panX * 0.8, g = 0.6 + 0.4 * Math.sin(t * 0.4 + i); if (ax < -500 || ax > 1600) continue; ls.push({ k: "cone", ox: ax + 380, oy: -250, tx: ax, ty: 1150, w: 140, r: 240, i: 0.45 * g, col: DAWN, beam: 0.6 }); }
        ls.push({ k: "spot", x: 540, y: AY0 - 0.6 * AH, r: 0.5 * AH, i: 0.3, col: DAWN });
        return ls;
      }
      return [{ k: "spot", x: 600, y: 760, r: 1000, i: 0.36, col: CLOUD }, { k: "spot", x: 400, y: 1300, r: 800, i: 0.24, col: CLOUD }, { k: "spot", x: 300, y: 1000, r: 420, i: 0.22, col: DAWN }];
    },
    amb: () => 0.2,
    cam: (u, t) => (t < A_C2 ? { z: move(t, AA, A_C2, 1.0, 1.04), cx: 560, cy: 900, rot: 0 } : { z: move(t, A_C2, AB, 1.02, 1.08), cx: move(t, A_C2, AB, 520, 600), cy: 900, rot: 0 }),
  };
}

// ================================================================== 5 NOTE: the summit; [tulisan] the guide crouches over writing in the soil; [hafiz] close on the soil patch (ENGINE writes the words y 860-1000)
const [NA, NB] = SHOT_RANGE("note"), TULISAN = CUE("tulisan"), HAFIZ = CUE("hafiz"), SAMPAI = CUE("sampai");
const NH = sizeFor("adult", "wide"), NGY = 1180;
function ntWide(k: C2, p: Pal) {
  const g = k.createLinearGradient(0, -250, 0, 1100); g.addColorStop(0, pc(p, "#c4c8c8", "#0a1226")); g.addColorStop(1, pc(p, "#e0dccf", "#1a2440")); k.fillStyle = g; k.fillRect(-250, -250, 1580, 1300);
  mossRows(k, p, -250, 1330, 900, 31, 2, 600);
  k.fillStyle = MOSS2(p); k.beginPath(); k.moveTo(-250, 960); for (let x = -250; x <= 1330; x += 20) k.lineTo(x, 950 - 30 * Math.exp(-Math.pow((x - 600) / 400, 2)) + 8 * Math.sin(x * 0.02)); k.lineTo(1330, 2030); k.lineTo(-250, 2030); k.fill();
  for (let i = 0; i < 50; i++) { const x = -250 + hash(i * 2.3) * 1580, y = 960 + Math.pow(hash(i * 4.1), 0.9) * 1000; mossMound(k, p, x, y, 100 + 160 * hash(i), 30 + 50 * hash(i * 2), 1200 + i, i % 2 ? MOSS(p) : MOSS2(p)); }
  // trampled clearing + the soil patch with the writing (small here)
  k.fillStyle = SOIL(p); k.beginPath(); k.ellipse(600, 1200, 330, 70, 0, 0, TAU); k.fill(); k.fillStyle = SOIL2(p); k.beginPath(); k.ellipse(640, 1205, 220, 42, -0.03, 0, TAU); k.fill();
  scratches(k, p, 640, 1200, 300, 40, 2, 7, 3);
  for (const [x, y] of [[400, 1230], [460, 1250], [820, 1240], [880, 1225]] as P2[]) bootPrint(k, p, x, y, 0.14, 0.2, 0.45);
  mossyTree(k, p, -20, 1100, 900, 51, 0.2); mossyTree(k, p, 1110, 1080, 860, 57, -0.25, BARK2(p)); rhodo(k, p, 180, 1000, 140, 7); rhodo(k, p, 960, 990, 120, 11);
  rock(k, p, 980, 1080, 260, 110, 21, 0.6); rock(k, p, 1080, 1100, 160, 70, 23, 0.7);
  // a small cairn of stones next to the marker
  for (let i = 0; i < 6; i++) rock(k, p, 870 + (i % 3) * 22 - (i > 2 ? -10 : 0), 960 - Math.floor(i / 3) * 26, 50 - i * 4, 26, 40 + i, 0.2);
  litter(k, p, -250, 1330, 1300, 2000, 160, 81, 1.6);
}
/** the summit marker: concrete pillar + painted board with the crisp name */
function marker(c: C2, p: Pal, x: number, y: number, s: number) {
  c.fillStyle = pc(p, "#d8d2c2", "#1a2440"); c.fillRect(x - 0.07 * s, y - 0.62 * s, 0.14 * s, 0.62 * s);
  if (lit(p)) { c.strokeStyle = p.ink; c.lineWidth = 2; c.strokeRect(x - 0.07 * s, y - 0.62 * s, 0.14 * s, 0.62 * s); c.fillStyle = "rgba(70,90,40,0.6)"; c.fillRect(x - 0.07 * s, y - 0.14 * s, 0.14 * s, 0.14 * s); c.fillStyle = "rgba(40,30,20,0.25)"; for (let i = 0; i < 8; i++) c.fillRect(x - 0.06 * s + hash(i) * 0.1 * s, y - 0.6 * s + hash(i * 3) * 0.4 * s, 3, 10 + 20 * hash(i * 5)); }
  const bw = 0.56 * s, bh = 0.2 * s, by = y - 0.84 * s;
  c.fillStyle = pc(p, "#7a5e40", "#0c1424"); c.fillRect(x - bw / 2 - 6, by - 6, bw + 12, bh + 12);
  c.fillStyle = pc(p, "#f2ead6", "#2a3654"); c.fillRect(x - bw / 2, by, bw, bh);
  if (lit(p)) { c.strokeStyle = p.ink; c.lineWidth = 2.4; c.strokeRect(x - bw / 2 - 6, by - 6, bw + 12, bh + 12); c.fillStyle = "rgba(120,100,60,0.25)"; c.fillRect(x - bw / 2, by + bh * 0.8, bw, bh * 0.2); }
  c.fillStyle = pc(p, "#141010", "#04060b"); c.font = `800 ${Math.round(bh * 0.46)}px "DejaVu Sans", Arial, sans-serif`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("G. BATU PUTIH", x, by + bh * 0.52, bw * 0.82);
  c.fillStyle = pc(p, "#3a2c1e", "#0a1020"); for (const sx of [-1, 1]) { c.beginPath(); c.arc(x + sx * bw * 0.47, by + bh * 0.2, 3, 0, TAU); c.fill(); }
}
function ntPatch(k: C2, p: Pal) {
  // CLOSE, high angle: the soil patch fills the middle (engine words at y 860-1000), scratch grooves under them, footprints, stick, moss edge
  k.fillStyle = MOSS2(p); k.fillRect(-250, -250, 1580, 2280);
  for (let i = 0; i < 70; i++) { const x = -250 + hash(i * 2.3) * 1580, y = -250 + hash(i * 4.1) * 2280; mossMound(k, p, x, y, 160 + 200 * hash(i), 50 + 60 * hash(i * 2), 1500 + i, i % 2 ? MOSS(p) : MOSS2(p)); }
  k.fillStyle = SOIL(p); k.beginPath(); for (let i = 0; i <= 60; i++) { const a = (i / 60) * TAU, r = 1 + 0.06 * Math.sin(a * 6 + 2) + 0.05 * hash(i * 3.3); k.lineTo(540 + Math.cos(a) * 690 * r, 960 + Math.sin(a) * 360 * r); } k.closePath(); k.fill();
  k.fillStyle = SOIL2(p); for (let i = 0; i < 420; i++) { const a = hash(i * 1.9) * TAU, r = Math.sqrt(hash(i * 2.7)); k.beginPath(); k.ellipse(540 + Math.cos(a) * 650 * r, 960 + Math.sin(a) * 330 * r, 3 + 6 * hash(i), 2 + 3 * hash(i), hash(i * 4) * 3, 0, TAU); k.fill(); }
  // the smoothed writing area (rubbed flat by a palm) + its grooves (kept soft so the engine's words read on top)
  k.fillStyle = pc(p, "rgba(150,124,92,0.55)", "rgba(16,24,42,0.5)"); k.save(); k.translate(540, 935); k.rotate(-0.07); k.beginPath(); k.ellipse(0, 0, 470, 120, 0, 0, TAU); k.fill(); k.restore();
  k.save(); k.translate(540, 935); k.rotate(-0.07); k.translate(-540, -935); scratches(k, p, 540, 930, 860, 150, 2, 11, 7, 0.55); k.restore();
  // her boot prints: in to the patch from the left, then out down the far side (to the right / lower right)
  for (const [x, y, r] of [[60, 1180, -0.1], [190, 1240, -0.05], [880, 1170, 0.25], [1010, 1240, 0.3], [1080, 1320, 0.35]] as [number, number, number][]) bootPrint(k, p, x, y, 0.62, r, 0.55);
  bootPrint(k, p, 300, 760, 0.62, 0.1, 0.55); // where she crouched to write (toe dug in)
  for (let i = 0; i < 50; i++) { const x = 60 + hash(i * 3.1) * 960, y = 700 + hash(i * 5.3) * 540; if (y > 840 && y < 1030 && x > 80 && x < 1000) continue; k.fillStyle = pc(p, "#c6beaa", "#121a2e"); k.beginPath(); k.ellipse(x, y, 4 + 6 * hash(i), 3 + 3 * hash(i * 2), 0, 0, TAU); k.fill(); }
  for (const [x, y, s] of [[60, 640, 70], [1010, 660, 60], [120, 1330, 64]] as [number, number, number][]) pitcher(k, p, x, y, s, (hash(x) - 0.5) * 0.4);
  mushrooms(k, p, 980, 1380, 26, 4, 12); litter(k, p, -250, 1330, 1300, 2000, 120, 91, 2.2); litter(k, p, -250, 1330, 300, 640, 90, 93, 1.8);
}
function noteShot(): Shot {
  return {
    name: "note", a: NA, b: NB, dust: 0.3,
    draw: (c, p, u, t, L) => {
      const wn = 0.6 + 0.6 * gust(t), ms = mist(t);
      if (t < HAFIZ) {
        const crouch = t >= TULISAN;
        L(1); cached(c, p, "h10a_nt_wide", -250, -250, 1580, 2280, 0.5, (k) => ntWide(k, p));
        cloudBank(c, p, -250, 1330, 760, 110, t, 23, lit(p) ? 0.5 : 0.38, 12);
        for (let i = 0; i < 6; i++) beard(c, p, 40 + i * 30, 300 + 70 * i + 30 * hash(i), 80 + 40 * hash(i), 18 * wn * Math.sin(t * 0.9 + i) + 12 * wn, 900 + i);
        for (let i = 0; i < 5; i++) beard(c, p, 1040 - i * 30, 320 + 70 * i, 70 + 40 * hash(i * 3), 18 * wn * Math.sin(t * 0.85 + i) + 12 * wn, 940 + i);
        marker(c, p, 740, 980, 430);
        stick(c, p, 820, 1228, 730, 1206, 6);
        thrush(c, p, 905, 935, 26, t, -1, 9);
        dew(c, p, -100, 1180, 980, 1500, 40, t, 7);
        // Hafiz the sweeper guide: standing, looking down at the ground ahead → at [tulisan] crouched by the writing, pointing at it
        if (!crouch) { const J = kawan(c, p, 300, NGY, NH, p.fig, { dir: 1, head: move(t, NA + 0.6, NA + 1.4, -0.05, 0.3), idle: { t, seed: 33, amount: 0.6 } }, { t, seed: 33 }); packOn(c, p, J); breathPuff(c, p, J, t, 2.8, 0.4); }
        else { const J = kawan(c, p, 380, NGY + 10, NH, p.fig, { dir: 1, posture: "crouch", head: 0.45, gripF: "point", reachF: [380 + 0.3 * NH, NGY + 10 - 0.16 * NH], idle: { t, seed: 33, amount: 0.4 } }, { t, seed: 33, act: "point" }); packOn(c, p, J); breathPuff(c, p, J, t, 2.8, 0.4); }
        fogBand(c, p, 1000, 110, (lit(p) ? 0.3 : 0.34) * (0.5 + ms), t * 1.4, 7);
        L(1.3); for (let kk = -1; kk < 5; kk++) mossMound(c, p, kk * 300 + 80 * hash(kk), 1980, 360, 220, 60 + kk, MOSS2(p));
        fg(c, p, L, () => { beard(c, p, 1060, -60, 420, 30 * Math.sin(t * 0.6) * wn, 13, p.fig, 7); }, 8);
        return;
      }
      // CLOSE on the patch (high angle): the engine writes the words on it
      L(1); cached(c, p, "h10a_nt_patch", -250, -250, 1580, 2280, 0.5, (k) => ntPatch(k, p));
      stick(c, p, 1040, 1110, 760, 1050, 17);
      dew(c, p, -100, 1180, 300, 700, 30, t, 13, 2.6); dew(c, p, -100, 1180, 1300, 1700, 30, t, 17, 2.6);
      { const q = (t - HAFIZ) / (NB - HAFIZ); beetle(c, p, lerp(960, 760, q), 1180 + 20 * Math.sin(q * 5), 9, Math.PI + 0.2); }
      for (let i = 0; i < 10; i++) { const q = (t * 0.06 + i / 10) % 1; c.fillStyle = pc(p, "#1a120c", "#03050a"); c.fillRect(lerp(40, 260, q), lerp(1080, 1300, q), 4, 3); }
      for (let i = 0; i < 4; i++) beard(c, p, 1000 + i * 30, -60, 260 + 40 * i, 20 * wn * Math.sin(t * 0.7 + i), 980 + i);
      { const sh = sst(SAMPAI - 0.3, SAMPAI + 0.5, t); c.fillStyle = shade(p, 0.25 + 0.1 * sh); c.beginPath(); c.ellipse(-60, 1480, 420, 260, 0.3, 0, TAU); c.fill(); } // the guide's shadow at the edge
      fogBand(c, p, 400, 120, (lit(p) ? 0.25 : 0.3) * (0.5 + ms), t * 1.6, 9);
      fg(c, p, L, () => { fern(c, p, 1150, 1500, 420, Math.PI + 0.7, 0.5 * Math.sin(t * 0.7) * wn, p.fig, 6); fern(c, p, -60, 380, 380, 0.5, 0.4 * Math.sin(t * 0.6) * wn, p.fig, 6); }, 8);
    },
    lights: (u, t) => {
      if (t < HAFIZ) return [{ k: "spot", x: 600, y: 700, r: 1000, i: 0.4, col: CLOUD }, { k: "spot", x: 640, y: 1180, r: 520, i: 0.3, col: DAWN }, { k: "spot", x: 740, y: 700, r: 300, i: 0.25, col: DAWN }, { k: "spot", x: 540, y: 1600, r: 700, i: 0.15, col: CLOUD }];
      return [{ k: "spot", x: 540, y: 930, r: 760, i: 0.5, col: DAWN }, { k: "spot", x: 540, y: 400, r: 700, i: 0.22, col: CLOUD }, { k: "spot", x: 540, y: 1500, r: 700, i: 0.2, col: CLOUD }];
    },
    amb: () => 0.18,
    cam: cuts([{ a: NA, z0: 1.0, z1: 1.06, cx0: 560, cy0: 980, cx1: 580, cy1: 1000 }, { a: TULISAN, z0: 1.4, z1: 1.46, cx0: 560, cy0: 1000, cx1: 570, cy1: 1010 }, { a: HAFIZ, z0: 1.0, z1: 1.05, cx0: 540, cy0: 960 }], NB),
  };
}

// ================================================================== 6 CAMERA: the camera trap on a mossy tree → [kamera] its infrared view, 24/05/2026 11:22:07, she passes left to right → [patah] empty, the clock runs on
const [CA, CB] = SHOT_RANGE("camera"), KAMERA = CUE("kamera"), SEBELAS = CUE("sebelas"), PATAH = CUE("patah");
const IR0 = KAMERA + 0.9, IRH = Math.round(H * 0.3), IRY = 1030, IR_PER = 1.1, IR_STR = 0.8;
const irPh = (t: number) => (TAU * (t - SEBELAS)) / IR_PER;
const irX = (t: number) => 540 + walkDistance(irPh(t), IRH, { stride: IR_STR });
/** later frames after [patah]: [day, h, m, s, night 0..1] */
const LATER: [number, number, number, number, number][] = [[24, 13, 41, 52, 0], [24, 17, 8, 15, 0.2], [24, 19, 55, 40, 1], [25, 3, 12, 9, 1], [25, 9, 30, 27, 0], [26, 1, 47, 11, 1], [27, 14, 5, 38, 0], [28, 22, 19, 4, 1]];
const pad = (n: number) => (n < 10 ? "0" : "") + n;
function irStamp(t: number): { txt: string; night: number; k: number } {
  if (t < PATAH) { const s = 22 * 60 + 7 + Math.floor(t - SEBELAS), mm = Math.floor(s / 60), ss = ((s % 60) + 60) % 60; return { txt: `24/05/2026 11:${pad(mm)}:${pad(ss)}`, night: 0, k: -1 }; }
  const k = Math.min(LATER.length - 1, Math.floor((t - PATAH) / 0.34)), [d, h, m, s, n] = LATER[k];
  return { txt: `${pad(d)}/05/2026 ${pad(h)}:${pad(m)}:${pad(s)}`, night: n, k };
}
const IRC = (p: Pal, v: number) => { const a = lit(p) ? Math.round(v) : Math.round(v * 0.16); return `rgb(${Math.round(a * 0.92)},${a},${Math.round(a * 0.9)})`; };
function ctTree(k: C2, p: Pal) {
  const g = k.createLinearGradient(0, -250, 0, 2030); g.addColorStop(0, pc(p, "#a8aca0", "#0a1222")); g.addColorStop(1, pc(p, "#7e826c", "#060c18")); k.fillStyle = g; k.fillRect(-250, -250, 1580, 2280);
  mossRows(k, p, -250, 1330, 1600, 13, 2, 1300);
}
function ctTrunk(k: C2, p: Pal) {
  // the trap tree: a thick mossy trunk filling the middle, the strap around it, lichen, beard moss, an epiphyte fern + orchid
  k.fillStyle = BARK(p); k.beginPath(); k.moveTo(250, -250); k.bezierCurveTo(240, 600, 220, 1400, 160, 2030); k.lineTo(940, 2030); k.bezierCurveTo(870, 1400, 840, 600, 830, -250); k.fill();
  if (lit(p)) { k.strokeStyle = "rgba(30,20,12,0.45)"; k.lineWidth = 2; for (let i = 0; i < 14; i++) { const x = 270 + i * 40; k.beginPath(); k.moveTo(x, -250); for (let y = -250; y < 2030; y += 60) k.lineTo(x + 8 * Math.sin(y * 0.01 + i) - (y > 1400 ? (y - 1400) * 0.05 * (i < 7 ? 1 : -0.6) : 0), y); k.stroke(); } }
  k.fillStyle = MOSS(p); for (let i = 0; i < 160; i++) { const y = -250 + hash(i * 2.3) * 2280, x = 250 + Math.pow(hash(i * 3.7), 1.8) * 300; k.beginPath(); k.arc(x, y, 14 + 26 * hash(i), 0, TAU); k.fill(); } // moss on the wet side
  k.fillStyle = MOSS2(p); for (let i = 0; i < 60; i++) { const y = -250 + hash(i * 5.3) * 2280, x = 250 + Math.pow(hash(i * 6.7), 2) * 260; k.beginPath(); k.arc(x, y, 8 + 14 * hash(i), 0, TAU); k.fill(); }
  for (let i = 0; i < 26; i++) { const x = 500 + hash(i * 1.7) * 300, y = -200 + hash(i * 4.9) * 2100; k.fillStyle = pc(p, `rgba(226,224,200,${0.5 + 0.3 * hash(i)})`, "rgba(40,56,90,0.4)"); k.beginPath(); k.ellipse(x, y, 14 + 18 * hash(i * 2), 10 + 10 * hash(i * 3), 0, 0, TAU); k.fill(); } // lichen rosettes
  fern(k, p, 300, 380, 260, -2.4, 0, LEAF(p), 2.5); fern(k, p, 320, 400, 220, -1.6, 0, LEAF2(p), 2.5);
  for (let i = 0; i < 6; i++) { k.fillStyle = pc(p, "#f0e4e4", "#2a2a44"); k.beginPath(); k.arc(760 + i * 12, 1400 + i * 10, 6, 0, TAU); k.fill(); } // orchid spray
  // nylon strap around the trunk + buckle
  for (const y of [740, 1080]) { k.fillStyle = pc(p, "#3e3a2c", "#05080f"); k.beginPath(); k.moveTo(236, y - 20); k.quadraticCurveTo(540, y + 30, 850, y - 20); k.lineTo(852, y + 14); k.quadraticCurveTo(540, y + 64, 234, y + 14); k.fill(); if (lit(p)) { k.strokeStyle = "rgba(220,210,180,0.4)"; k.lineWidth = 1; for (let s = 0; s < 3; s++) { k.beginPath(); k.moveTo(240, y - 10 + s * 9); k.quadraticCurveTo(540, y + 40 + s * 9, 848, y - 10 + s * 9); k.stroke(); } } }
}
function irScene(k: C2, p: Pal) {
  // the camera's IR view: trail across, bright (IR-reflective) foliage, grey trunks, black depth; deliberately low contrast and flat
  const g = k.createLinearGradient(0, -250, 0, 2030); g.addColorStop(0, IRC(p, 60)); g.addColorStop(0.45, IRC(p, 110)); g.addColorStop(1, IRC(p, 150)); k.fillStyle = g; k.fillRect(-250, -250, 1580, 2280);
  for (let i = 0; i < 10; i++) { const x = -200 + i * 160 + 50 * hash(i), w = 30 + 50 * hash(i * 2); k.fillStyle = IRC(p, 80 + 50 * hash(i * 3)); k.fillRect(x, -250, w, 1300); for (let j = 0; j < 3; j++) { k.strokeStyle = IRC(p, 70); k.lineWidth = 6; k.beginPath(); k.moveTo(x + w / 2, 200 + j * 200); k.lineTo(x + w / 2 + (j % 2 ? 120 : -120), 120 + j * 200); k.stroke(); } }
  for (let i = 0; i < 260; i++) { const x = -250 + hash(i * 1.7) * 1580, y = 100 + hash(i * 2.9) * 850; k.fillStyle = IRC(p, 150 + 80 * hash(i * 5)); k.beginPath(); k.ellipse(x, y, 10 + 18 * hash(i), 6 + 8 * hash(i * 2), hash(i * 3) * 3, 0, TAU); k.fill(); } // glowing IR leaves
  // the trail band (soil, darker) + roots + moss edges
  k.fillStyle = IRC(p, 95); k.beginPath(); k.moveTo(-250, 960); for (let x = -250; x <= 1330; x += 30) k.lineTo(x, 975 + 10 * Math.sin(x * 0.01)); for (let x = 1330; x >= -250; x -= 30) k.lineTo(x, 1110 + 14 * Math.sin(x * 0.008)); k.fill();
  for (let i = 0; i < 8; i++) { const x = -200 + i * 200 + 60 * hash(i * 4); k.strokeStyle = IRC(p, 130); k.lineWidth = 12; k.beginPath(); k.moveTo(x, 1000 + 20 * hash(i)); k.quadraticCurveTo(x + 60, 1040, x + 140, 1090 + 10 * hash(i * 2)); k.stroke(); }
  for (let i = 0; i < 40; i++) { const x = -250 + hash(i * 3.3) * 1580; k.fillStyle = IRC(p, 170 + 60 * hash(i)); k.beginPath(); k.ellipse(x, 965 + 8 * hash(i * 2), 30 + 30 * hash(i * 3), 12, 0, Math.PI, TAU); k.fill(); }
  for (let i = 0; i < 90; i++) { const x = -250 + hash(i * 4.7) * 1580, y = 1130 + hash(i * 2.1) * 900; k.fillStyle = IRC(p, 140 + 90 * hash(i * 7)); k.beginPath(); k.ellipse(x, y, 30 + 50 * hash(i), 12 + 20 * hash(i * 2), hash(i) * 3, 0, TAU); k.fill(); }
  // a pitcher cluster and a rock lit hard by the IR flood (bright)
  k.fillStyle = IRC(p, 220); k.beginPath(); k.ellipse(860, 1150, 120, 50, 0, Math.PI, TAU); k.fill(); for (let i = 0; i < 3; i++) { k.fillStyle = IRC(p, 200); k.beginPath(); k.ellipse(140 + i * 40, 1180 - i * 6, 14, 24, 0.1, 0, TAU); k.fill(); }
}
function cameraShot(): Shot {
  return {
    name: "camera", a: CA, b: CB, dust: 0.2,
    draw: (c, p, u, t, L) => {
      const wn = 0.5 + 0.6 * gust(t), ms = mist(t);
      if (t < IR0) {
        L(0.5); cachedBlur(c, p, "h10a_ct_back", -250, -250, 1580, 2280, 0.35, 10, (k) => ctTree(k, p));
        cloudBank(c, p, -250, 1330, 700, 120, t, 31, lit(p) ? 0.35 : 0.3, 10);
        L(1); cached(c, p, "h10a_ct_trunk", -250, -250, 1580, 2280, 0.5, (k) => ctTrunk(k, p));
        const led = sst(KAMERA - 0.05, KAMERA + 0.25, t) * (1 - sst(IR0 - 0.3, IR0, t) * 0);
        groundShadow(c, p, 560, 1150, 210, 30, 0.35);
        camTrap(c, p, 540, 900, 420, t, led);
        for (let i = 0; i < 4; i++) beard(c, p, 280 + i * 22, 120 + i * 40, 200, 14 * wn * Math.sin(t * 0.8 + i), 990 + i);
        { const q = (t - CA) / (IR0 - CA); beetle(c, p, 760, lerp(1500, 1380, q), 10, -Math.PI / 2); }
        dew(c, p, 260, 820, 200, 1800, 40, t, 21, 2.4); drip(c, p, 700, 1110, 1700, t, 1.9, 0.4);
        fogBand(c, p, 1400, 140, (lit(p) ? 0.2 : 0.26) * (0.5 + ms), t, 3);
        fg(c, p, L, () => { fern(c, p, 1150, 500, 420, Math.PI * 0.8, 0.5 * Math.sin(t * 0.7) * wn, p.fig, 6); fern(c, p, -60, 1500, 400, -0.6, 0.5 * Math.sin(t * 0.6) * wn, p.fig, 6); }, 8);
        return;
      }
      // INFRARED VIEW (static camera; HUD + grain in screen space)
      const st = irStamp(t), night = st.night, sway = st.k >= 0 ? Math.sin(st.k * 2.3) : Math.sin(t * 1.1);
      L(1); cached(c, p, "h10a_ir_scene", -250, -250, 1580, 2280, 0.5, (k) => irScene(k, p));
      // leaves moving (bright IR ferns), a moth crossing the IR flood, mist in the beam
      for (let i = 0; i < 7; i++) fern(c, p, -80 + i * 200, 1280 + 60 * hash(i), 280, -Math.PI / 2 + (i % 2 ? 0.7 : -0.7), 0.6 * sway * (0.6 + 0.4 * hash(i)) + 0.3 * wn * Math.sin(t * 0.7 + i), IRC(p, 200 + 30 * hash(i)), 3);
      for (let i = 0; i < 4; i++) fern(c, p, 60 + i * 300, 960, 200, -Math.PI / 2 + (i % 2 ? 0.8 : -0.8), 0.4 * sway, IRC(p, 185), 2);
      if (st.k < 0 || night > 0.5) { const a = t * 1.3 + (st.k < 0 ? 0 : st.k * 4); c.fillStyle = IRC(p, 250); c.beginPath(); c.arc(640 + 260 * Math.cos(a * 0.6), 620 + 120 * Math.sin(a * 0.9), 4, 0, TAU); c.fill(); }
      // HER: passing left to right (dark in IR, the pack and pole readable), only before [patah]
      if (t < PATAH) { const x = irX(t); if (x > -300 && x < 1400) { const J = jaslinda(c, p, x, IRY, IRH, IRC(p, 52), { dir: 1, walk: irPh(t), stride: IR_STR }, { t, act: "hike", pack: true, seed: 7 }); void J; } }
      // night frames: the IR flood falls off harder, the trail goes black at the edges
      c.save(); c.setTransform(1, 0, 0, 1, 0, 0);
      { const vg = c.createRadialGradient(540, 900, 200, 540, 900, 1100); vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, `rgba(0,0,0,${0.55 + 0.35 * night})`); c.fillStyle = vg; c.fillRect(0, 0, W, H); }
      if (night > 0) { c.fillStyle = `rgba(0,0,0,${0.25 * night})`; c.fillRect(0, 0, W, H); }
      // sensor grain (fine, low; re-seeded 15×/s like a cheap sensor) + faint horizontal bands
      if (lit(p)) { const fs = Math.floor(t * 15); for (let i = 0; i < 700; i++) { const v = hash(fs * 13.1 + i * 1.7); c.fillStyle = v > 0.5 ? `rgba(255,255,255,${0.05 + 0.06 * hash(i + fs)})` : `rgba(0,0,0,${0.06 + 0.06 * hash(i * 2 + fs)})`; c.fillRect(hash(i * 3.1 + fs * 0.7) * W, hash(i * 5.3 + fs * 1.3) * H, 2, 2); }
        for (let y = 0; y < H; y += 6) { c.fillStyle = "rgba(0,0,0,0.035)"; c.fillRect(0, y, W, 2); } }
      // HUD: camera-trap info strip (crisp), between the action and the captions
      const hy = 1040; c.fillStyle = lit(p) ? "rgba(0,0,0,0.62)" : "rgba(0,0,0,0.7)"; c.fillRect(40, hy, 900, 62);
      c.fillStyle = lit(p) ? "#f4f6ee" : "#7a8676"; c.font = `700 38px "DejaVu Sans Mono", "Courier New", monospace`; c.textBaseline = "middle"; c.textAlign = "left";
      c.fillText("KAMERA 1", 62, hy + 32); c.textAlign = "right"; c.fillText(st.txt, 918, hy + 32);
      c.font = `700 30px "DejaVu Sans Mono", "Courier New", monospace`; c.textAlign = "left"; c.fillText(night > 0.5 ? "IR  14°C" : "IR  17°C", 62, 680);
      c.textAlign = "right"; c.fillText(`${pad(st.k < 0 ? 1 : 2 + st.k)}/36`, 918, 680);
      c.strokeStyle = lit(p) ? "rgba(244,246,238,0.8)" : "rgba(122,134,118,0.8)"; c.lineWidth = 3; for (const [x, y, sx, sy] of [[50, 650, 1, 1], [930, 650, -1, 1], [50, 1020, 1, -1], [930, 1020, -1, -1]] as [number, number, number, number][]) { c.beginPath(); c.moveTo(x, y + sy * 40); c.lineTo(x, y); c.lineTo(x + sx * 40, y); c.stroke(); }
      c.restore();
    },
    lights: (u, t) => {
      if (t < IR0) { const led = sst(KAMERA - 0.05, KAMERA + 0.25, t); return [{ k: "spot", x: 540, y: 800, r: 900, i: 0.36, col: CLOUD }, { k: "cone", ox: 900, oy: -200, tx: 560, ty: 900, w: 260, r: 420, i: 0.5, col: DAWN, beam: 0.5 }, { k: "spot", x: 540, y: 740, r: 160, i: 0.3 * led, col: [255, 120, 110] }, { k: "spot", x: 540, y: 1500, r: 700, i: 0.16, col: CLOUD }]; }
      const night = irStamp(t).night;
      return [{ k: "spot", x: 540, y: 920, r: 1000, i: 0.55 - 0.15 * night, col: IR }, { k: "spot", x: 540, y: 1000, r: 500, i: 0.3, col: IR }];
    },
    amb: (u, t) => (t < IR0 ? 0.16 : 0.55 - 0.2 * irStamp(t).night),
    cam: (u, t) => (t < IR0 ? { z: move(t, CA, IR0, 1.0, 1.08), cx: 540, cy: 920, rot: 0 } : { z: 1.0, cx: 540, cy: 960, rot: 0 }),
  };
}

export const SHOTS_A: Shot[] = [hookShot(), placeShot(), teamShot(), aloneShot(), noteShot(), cameraShot()];
void TAPAH; void MOON; void WARM; void settle; void HEADLAMP;
