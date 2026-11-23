// Horror4 "Ikut Budak", shots A: hook, title, village, empty. Every time comes from timeline.json via types.ts (CUE / SHOT_RANGE / walkPhase / cricketsOn).
// Two passes (dark navy / lit woodcut paper), parallax L(depth) + own scroll factors, static detail cached ONCE per pass into offscreen canvases,
// only living details drawn per frame. People = cast.ts (nenek, budak) on the horror2 side rig; palms = cast.sawit.
import { C2, Pal } from "../horror1/paint";
import { Shot, Light, SHOT_RANGE, CUE, W, H, MOON, NOON, WARM, DUSK, SIZE, move, settle, walkPhase, breeze, cricketsOn, win } from "./types";
import { lit, fg, fogBand, hash, clamp, lerp } from "./kit";
import { nenek, budak, sawit } from "./cast";

const TAU = Math.PI * 2;
type P2 = [number, number];
const pc = (p: Pal, l: string, d: string) => (lit(p) ? l : d);
const sm = (x: number) => { const v = clamp(x); return v * v * (3 - 2 * v); };
const [HA, HB] = SHOT_RANGE("hook"), [TA, TB] = SHOT_RANGE("title"), [VA, VB] = SHOT_RANGE("village"), [EA, EB] = SHOT_RANGE("empty");
const NH = SIZE.nenek * SIZE.wide; // Nathiah standing height, wide (≈ 625 px)

// ------------------------------------------------------------------ offscreen cache (per key + pass)
const CACHE = new Map<string, HTMLCanvasElement>();
function cached(c: C2, p: Pal, key: string, x: number, y: number, w: number, h: number, s: number, fn: (k: C2) => void) {
  const id = key + "|" + p.mode;
  let cv = CACHE.get(id);
  if (!cv) {
    cv = document.createElement("canvas"); cv.width = Math.ceil(w * s); cv.height = Math.ceil(h * s);
    const k = cv.getContext("2d")!; k.setTransform(s, 0, 0, s, -x * s, -y * s); k.lineCap = "round"; k.lineJoin = "round"; fn(k); CACHE.set(id, cv);
  }
  c.drawImage(cv, x, y, w, h);
}

// ------------------------------------------------------------------ atmosphere
const fogRGB = (p: Pal, day = false) => (lit(p) ? (day ? "236,230,214" : "196,190,172") : (day ? "70,86,112" : "40,50,70"));
function veilV(c: C2, p: Pal, y0: number, y1: number, a0: number, a1: number, day = false, x = -600, w = W + 1200) {
  const g = c.createLinearGradient(0, y0, 0, y1), rgb = fogRGB(p, day);
  g.addColorStop(0, `rgba(${rgb},${clamp(a0)})`); g.addColorStop(1, `rgba(${rgb},${clamp(a1)})`); c.fillStyle = g; c.fillRect(x, y0, w, y1 - y0);
}
function glowDot(c: C2, x: number, y: number, r: number, a: number, rgb = "214,255,160") {
  const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${rgb},${clamp(a)})`); g.addColorStop(0.22, `rgba(${rgb},${clamp(a * 0.45)})`); g.addColorStop(1, `rgba(${rgb},0)`);
  c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r);
}
const shade = (p: Pal, a = 0.42) => (lit(p) ? `rgba(26,16,10,${a})` : `rgba(0,0,0,${a * 0.9})`);

// ------------------------------------------------------------------ nature primitives
function fern(c: C2, x: number, y: number, len: number, ang: number, sway: number, fill: string) {
  c.save(); c.translate(x, y); c.rotate(ang + sway * 0.06); c.strokeStyle = fill; c.fillStyle = fill; c.lineWidth = Math.max(1, len * 0.014);
  const P1: P2 = [len * 0.35, -len * 0.55], P2_: P2 = [len * 0.8, -len * 0.62 + sway * len * 0.03];
  const B = (q: number): P2 => [2 * (1 - q) * q * P1[0] + q * q * P2_[0], 2 * (1 - q) * q * P1[1] + q * q * P2_[1]];
  c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(P1[0], P1[1], P2_[0], P2_[1]); c.stroke();
  c.beginPath();
  for (let i = 2; i < 16; i++) {
    const q = i / 16, [bx, by] = B(q), [nx, ny] = B(q + 0.02), dx = nx - bx, dy = ny - by, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, pl = len * 0.13 * (1 - q * 0.85);
    for (const s of [-1, 1]) { const px = bx + (-uy * s + ux * 0.5) * pl, py = by + (ux * s + uy * 0.5) * pl; c.moveTo(bx, by); c.quadraticCurveTo((bx + px) / 2 - uy * s * pl * 0.25, (by + py) / 2 + ux * s * pl * 0.25, px, py); c.quadraticCurveTo((bx + px) / 2 + uy * s * pl * 0.1, (by + py) / 2 - ux * s * pl * 0.1, bx, by); }
  }
  c.fill(); c.restore();
}
function mushroom(c: C2, p: Pal, x: number, y: number, s: number, tilt = 0) {
  c.save(); c.translate(x, y); c.rotate(tilt);
  c.fillStyle = pc(p, "#ebe2cc", "#1c2840"); c.beginPath(); c.moveTo(-s * 0.1, 0); c.lineTo(-s * 0.07, -s * 0.8); c.lineTo(s * 0.07, -s * 0.8); c.lineTo(s * 0.12, 0); c.closePath(); c.fill();
  c.fillStyle = pc(p, "#a5815a", "#162036"); c.beginPath(); c.ellipse(0, -s * 0.8, s * 0.48, s * 0.3, 0, Math.PI, TAU); c.closePath(); c.fill();
  if (lit(p)) { c.strokeStyle = p.ink; c.lineWidth = 1.1; c.stroke(); c.lineWidth = 0.7; for (let k = -3; k <= 3; k++) { c.beginPath(); c.moveTo(k * s * 0.06, -s * 0.8); c.lineTo(k * s * 0.13, -s * 0.76); c.stroke(); } }
  c.restore();
}
/** grass tussock: n filled blades from one base; sway = tip offset fraction */
function tussock(c: C2, x: number, y: number, h: number, n: number, sway: number, seed: number, fill: string, w = 2.4) {
  c.fillStyle = fill; c.beginPath();
  for (let k = 0; k < n; k++) {
    const h1 = hash(seed + k * 1.31), h2 = hash(seed * 1.7 + k * 2.9), a = (h1 - 0.5) * 1.35, L = h * (0.5 + 0.5 * h2), bx = x + (h2 - 0.5) * h * 0.22;
    const tx = bx + Math.sin(a) * L + sway * L * (0.6 + 0.8 * h1), ty = y - Math.cos(a) * L * 0.95, mx = bx + Math.sin(a) * L * 0.45 + sway * L * 0.2, my = y - L * 0.5;
    c.moveTo(bx - w * 0.6, y); c.quadraticCurveTo(mx - w * 0.3, my, tx, ty); c.quadraticCurveTo(mx + w * 0.5, my, bx + w * 0.6, y);
  }
  c.fill();
}
/** fallen dry palm frond lying on the ground: rachis + drooping leaflets (s = length px) */
function deadFrond(c: C2, p: Pal, x: number, y: number, s: number, ang: number, seed: number, fill?: string) {
  c.save(); c.translate(x, y); c.rotate(ang); const col = fill ?? pc(p, "#8f7a58", "#0b1220");
  c.strokeStyle = col; c.lineWidth = clamp(s * 0.016, 1.2, 7); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(s * 0.5, -s * 0.06, s, s * 0.02); c.stroke();
  c.lineWidth = clamp(s * 0.004, 0.7, 2.6);
  c.beginPath();
  for (let i = 1; i < 26; i++) { const q = i / 26, bx = q * s, by = -s * 0.06 * 4 * q * (1 - q) + s * 0.02 * q * q, L = s * 0.16 * (1 - Math.abs(q - 0.45)) * (0.7 + 0.5 * hash(seed + i));
    for (const sd of [-1, 1]) { const a = sd * (0.9 + 0.4 * hash(seed * 2 + i + sd)); c.moveTo(bx, by); c.quadraticCurveTo(bx + L * 0.3, by + sd * L * 0.2, bx + Math.cos(a) * L * 0.6 + L * 0.3, by + Math.sin(Math.abs(a)) * L * 0.55 * (sd > 0 ? 1 : 0.35)); } }
  c.stroke();
  // the thorny petiole base
  c.lineWidth = clamp(s * 0.02, 1, 9); c.beginPath(); c.moveTo(-s * 0.12, s * 0.01); c.lineTo(0, 0); c.stroke();
  if (lit(p)) { c.strokeStyle = p.ink; c.lineWidth = 0.8; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(-s * 0.1 + i * s * 0.025, 0); c.lineTo(-s * 0.1 + i * s * 0.025 + 3, -4); c.stroke(); } }
  c.restore();
}
/** loose fruitlets (brondol) */
function fruitlets(c: C2, p: Pal, x0: number, x1: number, y0: number, y1: number, n: number, seed: number, s0: number) {
  for (let i = 0; i < n; i++) {
    const q = hash(seed + i * 2.3), x = x0 + hash(seed * 5 + i * 1.3) * (x1 - x0), y = y0 + q * (y1 - y0), r = s0 * (0.7 + 0.6 * hash(i * 3.1 + seed));
    c.fillStyle = pc(p, hash(i * 9 + seed) > 0.4 ? "#7a3f22" : "#3a2418", "#0e1526"); c.beginPath(); c.ellipse(x, y, r, r * 0.72, hash(i) * 3, 0, TAU); c.fill();
    if (lit(p) && r > 2.2) { c.fillStyle = "rgba(250,236,210,0.8)"; c.beginPath(); c.arc(x - r * 0.3, y - r * 0.3, r * 0.22, 0, TAU); c.fill(); }
  }
}
/** oil-palm fruit bunch (tandan): spiky oval cluster */
function tandan(c: C2, p: Pal, x: number, y: number, s: number, seed: number) {
  c.fillStyle = shade(p, 0.4); c.beginPath(); c.ellipse(x, y + s * 0.05, s * 0.6, s * 0.12, 0, 0, TAU); c.fill();
  c.fillStyle = pc(p, "#5a2a18", "#0b1222"); c.beginPath(); c.ellipse(x, y - s * 0.38, s * 0.5, s * 0.42, 0.1, 0, TAU); c.fill();
  c.fillStyle = pc(p, "#8a4626", "#111a2e");
  for (let i = 0; i < 22; i++) { const a = hash(seed + i) * TAU, r = Math.sqrt(hash(seed * 2 + i)) * s * 0.38; c.beginPath(); c.ellipse(x + Math.cos(a) * r, y - s * 0.38 + Math.sin(a) * r * 0.85, s * 0.08, s * 0.06, a, 0, TAU); c.fill(); }
  c.strokeStyle = pc(p, "#2a1a10", "#060a14"); c.lineWidth = Math.max(1, s * 0.02);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, ex = x + Math.cos(a) * s * 0.5, ey = y - s * 0.38 + Math.sin(a) * s * 0.42; c.beginPath(); c.moveTo(ex, ey); c.lineTo(ex + Math.cos(a) * s * 0.12, ey + Math.sin(a) * s * 0.12); c.stroke(); }
  if (lit(p)) { c.strokeStyle = p.ink; c.lineWidth = 1.2; c.beginPath(); c.ellipse(x, y - s * 0.38, s * 0.5, s * 0.42, 0.1, 0, TAU); c.stroke(); }
}
/** close oil-palm trunk with frond-base "boots" (spiral of cut petiole stubs), ferns + moss living in them */
function palmTrunk(c: C2, p: Pal, x: number, y0: number, y1: number, w: number, seed: number) {
  const L = lit(p);
  c.fillStyle = pc(p, "#6e5a40", "#070b16");
  c.beginPath(); c.moveTo(x - w * 0.5, y1 + 6); for (let yy = y1; yy >= y0; yy -= 20) c.lineTo(x - w * 0.5 + 6 * Math.sin(yy * 0.05 + seed), yy); c.lineTo(x + w * 0.5, y0);
  for (let yy = y0; yy <= y1; yy += 20) c.lineTo(x + w * 0.5 + 6 * Math.sin(yy * 0.043 + seed * 2), yy); c.lineTo(x + w * 0.56, y1 + 6); c.closePath(); c.fill();
  // flared base + roots
  c.beginPath(); c.moveTo(x - w * 0.75, y1 + 8); c.quadraticCurveTo(x - w * 0.5, y1 - w * 0.25, x - w * 0.45, y1 - w * 0.5); c.lineTo(x + w * 0.45, y1 - w * 0.5); c.quadraticCurveTo(x + w * 0.5, y1 - w * 0.25, x + w * 0.8, y1 + 8); c.closePath(); c.fill();
  // boots: rows of stubs, alternate offset (spiral)
  const rowH = w * 0.34; let r = 0;
  for (let yy = y1 - w * 0.6; yy > y0; yy -= rowH, r++) {
    for (let j = 0; j < 4; j++) {
      const q = (j + (r % 2) * 0.5) / 3.5 - 0.5, bx = x + q * w * 0.95, bw = w * 0.2 * (1 - Math.abs(q) * 0.7), bh = rowH * 1.05;
      if (Math.abs(q) > 0.56) continue;
      c.fillStyle = pc(p, "#8a7250", "#0a1020");
      c.beginPath(); c.moveTo(bx - bw, yy); c.quadraticCurveTo(bx - bw * 0.6, yy - bh * 0.7, bx - bw * 0.15 + q * bw, yy - bh); c.lineTo(bx + bw * 0.15 + q * bw, yy - bh); c.quadraticCurveTo(bx + bw * 0.6, yy - bh * 0.7, bx + bw, yy); c.closePath(); c.fill();
      if (L) { c.strokeStyle = p.ink; c.lineWidth = 1.6; c.stroke(); c.lineWidth = 0.9; c.globalAlpha = 0.6;
        for (let k = 1; k < 4; k++) { c.beginPath(); c.moveTo(bx - bw + k * bw * 0.5, yy - 2); c.lineTo(bx - bw * 0.4 + k * bw * 0.3 + q * bw, yy - bh * 0.85); c.stroke(); } c.globalAlpha = 1;
        // dark pocket inside the boot
        c.strokeStyle = "rgba(14,8,5,0.75)"; c.lineWidth = 3; c.beginPath(); c.moveTo(bx - bw * 0.8, yy - 3); c.quadraticCurveTo(bx, yy + bh * 0.12, bx + bw * 0.8, yy - 3); c.stroke(); }
      const h1 = hash(seed + r * 7.1 + j * 1.7);
      if (h1 > 0.74) fern(c, bx, yy - bh * 0.15, w * (0.35 + 0.3 * hash(h1 * 9)), -1.2 + (q + 0.5) * 1.4, 0, pc(p, "#5f6a40", "#0d1828"));
      else if (h1 > 0.55) { c.fillStyle = pc(p, "#7f8058", "#132036"); for (let m = 0; m < 5; m++) { c.beginPath(); c.arc(bx + (hash(h1 + m) - 0.5) * bw * 1.4, yy - bh * 0.15 - hash(h1 * 3 + m) * 6, 2 + 3 * hash(m + h1), 0, TAU); c.fill(); } }
    }
  }
  if (L) { c.strokeStyle = p.ink; c.lineWidth = 3; c.beginPath(); c.moveTo(x - w * 0.5, y0); c.lineTo(x - w * 0.5, y1); c.moveTo(x + w * 0.5, y0); c.lineTo(x + w * 0.5, y1); c.stroke(); }
}
function moth(c: C2, p: Pal, x: number, y: number, s: number, flap: number, rot = 0) {
  c.save(); c.translate(x, y); c.rotate(rot); const col = pc(p, "#2a1c12", "#0a0e18"); c.fillStyle = col;
  const wv = s * (0.3 + 0.7 * flap);
  c.beginPath(); c.ellipse(-wv * 0.55, -s * 0.05, wv * 0.6, s * 0.42, 0.5, 0, TAU); c.ellipse(wv * 0.55, -s * 0.05, wv * 0.6, s * 0.42, -0.5, 0, TAU); c.fill();
  c.beginPath(); c.ellipse(0, 0, s * 0.11, s * 0.45, 0, 0, TAU); c.fill(); c.restore();
}
/** bat / bird in flight (side-ish): flap 0..1 */
function flyer(c: C2, x: number, y: number, s: number, flap: number, fill: string, bat = true) {
  c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, s * 0.22, s * 0.12, 0, 0, TAU); c.fill();
  const up = (flap - 0.5) * s * 0.9;
  for (const sd of [-1, 1]) {
    c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + sd * s * 0.5, y - up - s * 0.1, x + sd * s, y - up * 0.6);
    if (bat) { c.lineTo(x + sd * s * 0.82, y - up * 0.3 + s * 0.1); c.lineTo(x + sd * s * 0.62, y - up * 0.4 + s * 0.04); c.lineTo(x + sd * s * 0.45, y - up * 0.2 + s * 0.12); }
    c.quadraticCurveTo(x + sd * s * 0.3, y + s * 0.05, x, y + s * 0.05); c.fill();
  }
}
function frog(c: C2, p: Pal, x: number, y: number, s: number, throat: number, dir = 1) {
  c.save(); c.translate(x, y); c.scale(dir, 1); c.fillStyle = pc(p, "#4c5434", "#070c18");
  c.beginPath(); c.ellipse(0, -s * 0.35, s * 0.55, s * 0.32, -0.25, 0, TAU); c.fill();
  c.beginPath(); c.ellipse(s * 0.42, -s * 0.55, s * 0.22, s * 0.18, 0, 0, TAU); c.fill(); // head
  c.beginPath(); c.ellipse(-s * 0.25, -s * 0.1, s * 0.3, s * 0.12, 0.3, 0, TAU); c.fill(); // haunch
  c.fillStyle = pc(p, "#d8cfa8", "#2a3a58"); c.beginPath(); c.ellipse(s * 0.5, -s * 0.38, s * 0.12 * (0.5 + throat), s * 0.1 * (0.5 + throat), 0, 0, TAU); c.fill(); // vocal sac
  c.fillStyle = pc(p, "#f4ecd8", "#6a7ca0"); c.beginPath(); c.arc(s * 0.48, -s * 0.68, s * 0.05, 0, TAU); c.fill();
  c.restore();
}

// ================================================================== 1 HOOK (night, deep in the estate, the child at the edge of the moonlit gap)
// one-point perspective along a harvesting path: camera 0.72 m above the ground, focal 1000 px, vanishing point VP
const VP: P2 = [700, 800], CAMH = 0.72, FOC = 1000;
const proj = (X: number, Z: number) => ({ x: VP[0] + (X * FOC) / Z, y: VP[1] + (CAMH * FOC) / Z, s: FOC / Z });
const HOOK_CHILD = CUE("hookChild"), HOOK_STOP = CUE("seorangDiri");
/** walk phase that decelerates smoothly to a stop on a planted stance (heel strike at π/2 + kπ) */
function stopPhase(period: number, ts: number, minDur: number) {
  const om = TAU / period, ph0 = om * (ts - HA), target = Math.PI / 2 + Math.ceil((ph0 + (om * minDur) / 2 - Math.PI / 2) / Math.PI) * Math.PI, D = (2 * (target - ph0)) / om;
  return (t: number) => { if (t <= ts) return om * (t - HA); const x = Math.min(1, (t - ts) / D); return ph0 + om * D * (x - x * x * x + (x * x * x * x) / 2); };
}
const nPh = stopPhase(1.7, HOOK_STOP - 0.35, 0.9), cPh = stopPhase(1.3, HOOK_CHILD - 0.2, 0.7);
const NPH_END = nPh(HB + 2), CPH_END = cPh(HB + 2);
/** Nathiah in the hook: walks into depth along the path (slightly smaller + higher as she goes) */
function hookNenek(t: number) { const k = nPh(t) / NPH_END; return { x: lerp(468, 515, k), y: lerp(1046, 1018, k), h: NH * lerp(1, 0.94, k), ph: nPh(t) }; }
function hookChild(t: number) { const k = cPh(t) / CPH_END, P = proj(lerp(0.15, 0.32, k), lerp(12.6, 13.0, k)); return { x: P.x, y: P.y, h: SIZE.budak * 1.62 * P.s, ph: cPh(t) }; }
// palm grid: rows either side of the path, staggered
const HOOK_PALMS: { X: number; Z: number; seed: number }[] = (() => {
  const r: { X: number; Z: number; seed: number }[] = [];
  const rows: [number, number][] = [[-5.2, 12], [4.6, 16], [-12.5, 16], [13, 20], [-21, 20], [21.5, 24], [-29, 24]];
  rows.forEach(([X, z0], ri) => { for (let Z = z0; Z < 92; Z += 9) r.push({ X: X + (hash(ri * 7 + Z) - 0.5) * 0.6, Z, seed: ri * 31 + Z }); });
  return r.sort((a, b) => b.Z - a.Z);
})();
const LIVE_PALM = (q: { Z: number }) => q.Z <= 16.5;
const palmCol = (p: Pal, Z: number) => { const f = clamp((Z - 10) / 60); return lit(p) ? `rgb(${Math.round(lerp(28, 150, f))},${Math.round(lerp(22, 140, f))},${Math.round(lerp(16, 120, f))})` : `rgb(${Math.round(lerp(3, 26, f))},${Math.round(lerp(5, 36, f))},${Math.round(lerp(10, 58, f))})`; };
function hookPalm(c: C2, p: Pal, q: { X: number; Z: number; seed: number }, t: number, sway: number) {
  const P = proj(q.X, q.Z), hh = (5.6 - CAMH) * P.s + CAMH * P.s; // trunk height to crown centre ≈ 5.6 m
  sawit(c, p, P.x, P.y, hh, palmCol(p, q.Z), { t, seed: q.seed, sway, fruit: q.Z < 40 });
}
function hookSky(k: C2, p: Pal) {
  const g = k.createLinearGradient(0, -200, 0, 900);
  g.addColorStop(0, pc(p, "#8c8676", "#02040a")); g.addColorStop(0.55, pc(p, "#bdb59e", "#101a30")); g.addColorStop(1, pc(p, "#cbc2aa", "#1c2842"));
  k.fillStyle = g; k.fillRect(-200, -200, 1480, 1100);
  if (!lit(p)) for (let i = 0; i < 60; i++) { k.fillStyle = `rgba(220,228,255,${0.12 + 0.35 * hash(i * 3.3)})`; k.fillRect(420 + hash(i) * 600, -150 + hash(i * 7.1) * 700, 2, 2); }
  // the moon in the canopy gap, a halo
  const mx = 880, my = 150; const hg = k.createRadialGradient(mx, my, 10, mx, my, 260); hg.addColorStop(0, pc(p, "rgba(255,252,236,0.9)", "rgba(190,210,255,0.55)")); hg.addColorStop(1, "rgba(0,0,0,0)");
  k.fillStyle = hg; k.fillRect(mx - 260, my - 260, 520, 520);
  k.fillStyle = pc(p, "#fbf6e8", "#c8d6f4"); k.beginPath(); k.arc(mx, my, 34, 0, TAU); k.fill();
  k.fillStyle = pc(p, "rgba(150,140,120,0.5)", "rgba(120,140,180,0.5)"); for (let i = 0; i < 6; i++) { k.beginPath(); k.arc(mx - 12 + hash(i) * 26, my - 12 + hash(i * 3) * 24, 3 + 5 * hash(i * 5), 0, TAU); k.fill(); }
  // thin cloud bar across the moon
  k.fillStyle = pc(p, "rgba(150,142,124,0.3)", "rgba(30,40,64,0.35)"); for (let i = 0; i < 9; i++) { k.beginPath(); k.ellipse(mx - 140 + i * 38, my + 46 + 10 * Math.sin(i * 1.7), 46, 7 + 3 * hash(i), -0.08, 0, TAU); k.fill(); }
}
function hookFar(k: C2, p: Pal) {
  // far rows (Z > 16.5), smallest first, with fog veils between depth bands
  let band = 90;
  for (const q of HOOK_PALMS) {
    if (LIVE_PALM(q)) continue;
    while (q.Z < band - 18) { veilV(k, p, 300, 860, 0.06, 0.14, false, -200, 1480); band -= 18; }
    const P = proj(q.X, q.Z); if (P.x < -400 || P.x > 1500) continue;
    hookPalm(k, p, q, 0, 0);
    // frond stack between rows + base clutter
    k.fillStyle = palmCol(p, q.Z + 6); k.beginPath(); k.ellipse(P.x + 1.8 * P.s * Math.sign(q.X), P.y + 2, 1.6 * P.s, 0.18 * P.s, 0, Math.PI, TAU); k.fill();
  }
}
function hookGround(k: C2, p: Pal) {
  const L = lit(p);
  const g = k.createLinearGradient(0, 800, 0, 2000); g.addColorStop(0, pc(p, "#9f957d", "#141d30")); g.addColorStop(0.3, pc(p, "#8c7e62", "#0d1424")); g.addColorStop(1, pc(p, "#6e5f48", "#080c18"));
  k.fillStyle = g; k.fillRect(-200, 800, 1480, 1250);
  // harvesting path: worn, paler, converging on the vanishing point
  const pL = (Z: number) => proj(-1.0, Z), pR = (Z: number) => proj(0.9, Z);
  k.fillStyle = pc(p, "#b5a988", "#18233a"); k.beginPath(); k.moveTo(pL(0.4).x, pL(0.4).y);
  for (let Z = 0.46; Z < 80; Z *= 1.15) { const a = pL(Z); k.lineTo(a.x + 6 * Math.sin(Z), a.y); } for (let Z = 80; Z > 0.4; Z /= 1.15) { const a = pR(Z); k.lineTo(a.x + 6 * Math.sin(Z * 1.3), a.y); } k.closePath(); k.fill();
  // wheelbarrow ruts in the path (two lines) + puddle in the near rut
  k.strokeStyle = pc(p, "rgba(60,48,32,0.6)", "rgba(4,6,12,0.7)");
  for (const X of [-0.35, 0.25]) { k.lineWidth = 1; k.beginPath(); for (let Z = 0.5; Z < 70; Z *= 1.08) { const a = proj(X, Z); k.lineWidth = Math.max(0.6, Math.min(5, 0.05 * a.s)); Z === 0.5 ? k.moveTo(a.x, a.y) : k.lineTo(a.x, a.y); } k.stroke(); }
  { const a = proj(0.25, 3.4); k.fillStyle = pc(p, "#d8d2bc", "#25344f"); k.beginPath(); k.ellipse(a.x - 0.1 * a.s, a.y, 0.26 * a.s, 0.035 * a.s, 0, 0, TAU); k.fill(); if (L) { k.strokeStyle = p.ink; k.lineWidth = 1.4; k.stroke(); } }
  // litter: leaflets, fruitlets, twigs scattered with perspective
  for (let i = 0; i < 700; i++) {
    const Z = 0.5 * Math.pow(100, hash(i * 1.37)), X = (hash(i * 2.91) - 0.5) * 2.2 * Z * 0.75, a = proj(X, Z); if (a.y > 2000 || a.x < -200 || a.x > 1280) continue;
    const s = Math.min(28, 0.1 * a.s * (0.5 + hash(i * 5.3))); k.save(); k.translate(a.x, a.y); k.rotate((hash(i * 7.7) - 0.5) * 1.2); k.scale(1, 0.5);
    k.fillStyle = pc(p, hash(i) > 0.5 ? "#8e7550" : "#6e5c40", "#0b1120"); k.beginPath(); k.moveTo(-s, 0); k.quadraticCurveTo(0, -s * 0.3, s, 0); k.quadraticCurveTo(0, s * 0.3, -s, 0); k.fill(); k.restore();
  }
  // frond stacks along the rows (pruned fronds piled between palms)
  for (const X of [-2.6, 2.9]) for (let Z = 2.4; Z < 60; Z *= 1.22) { const a = proj(X + (hash(Z) - 0.5) * 0.4, Z); if (a.y > 2000) continue; deadFrond(k, p, a.x - 1.2 * a.s, a.y + 0.05 * a.s, 2.6 * a.s, (X < 0 ? 0.12 : -0.1) + (hash(Z * 3) - 0.5) * 0.3, 40 + Z); deadFrond(k, p, a.x - 0.8 * a.s, a.y, 2.2 * a.s, (hash(Z * 7) - 0.5) * 0.4, 70 + Z); }
  fruitlets(k, p, 250, 900, 1040, 1250, 34, 5, 6);
  fruitlets(k, p, 500, 760, 880, 930, 20, 9, 2.6);
  // drainage ditch on the right: banks + dark water (glints drawn live)
  k.fillStyle = pc(p, "#3e3a2e", "#03060c"); k.beginPath();
  for (let Z = 1.5; Z < 70; Z *= 1.1) { const a = proj(3.4, Z); Z === 1.5 ? k.moveTo(a.x, a.y) : k.lineTo(a.x, a.y); } for (let Z = 70; Z > 1.5; Z /= 1.1) { const a = proj(4.3, Z); k.lineTo(a.x, a.y); } k.closePath(); k.fill();
  if (L) { k.strokeStyle = p.ink; k.lineWidth = 2; k.beginPath(); for (let Z = 1.5; Z < 70; Z *= 1.1) { const a = proj(3.4, Z); Z === 1.5 ? k.moveTo(a.x, a.y) : k.lineTo(a.x, a.y); } k.stroke(); }
  // rotting fallen trunk with mushrooms (left, mid distance)
  { const a = proj(-2.2, 6.5), b = proj(-3.6, 9.5); k.strokeStyle = pc(p, "#6a553c", "#080d1a"); k.lineWidth = 0.55 * a.s; k.beginPath(); k.moveTo(a.x, a.y - 0.25 * a.s); k.lineTo(b.x, b.y - 0.25 * b.s); k.stroke();
    if (L) { k.strokeStyle = p.ink; k.lineWidth = 1.2; for (let i = 0; i < 8; i++) { const q = i / 8; k.beginPath(); k.moveTo(lerp(a.x, b.x, q), lerp(a.y, b.y, q) - 0.45 * a.s * (1 - q * 0.3)); k.lineTo(lerp(a.x, b.x, q + 0.06), lerp(a.y, b.y, q + 0.06) - 0.1 * a.s); k.stroke(); } }
    for (let i = 0; i < 6; i++) { const q = 0.1 + i * 0.13; mushroom(k, p, lerp(a.x, b.x, q), lerp(a.y, b.y, q) - 0.45 * lerp(a.s, b.s, q), 0.12 * lerp(a.s, b.s, q) * (0.7 + 0.5 * hash(i)), (hash(i * 3) - 0.5) * 0.5); } }
  // termite mound (right, beyond the ditch)
  { const a = proj(6.2, 11); k.fillStyle = pc(p, "#9a7a56", "#0b1222"); k.beginPath(); k.moveTo(a.x - 0.6 * a.s, a.y); k.quadraticCurveTo(a.x - 0.3 * a.s, a.y - 0.9 * a.s, a.x, a.y - 1.3 * a.s); k.quadraticCurveTo(a.x + 0.25 * a.s, a.y - 0.8 * a.s, a.x + 0.55 * a.s, a.y); k.closePath(); k.fill(); if (L) { k.strokeStyle = p.ink; k.lineWidth = 1.5; k.stroke(); } }
  // abandoned wheelbarrow by a trunk (left, far)
  { const a = proj(-3.1, 14); k.fillStyle = pc(p, "#5a5448", "#060a14"); k.beginPath(); k.moveTo(a.x - 0.6 * a.s, a.y - 0.55 * a.s); k.lineTo(a.x + 0.4 * a.s, a.y - 0.6 * a.s); k.lineTo(a.x + 0.25 * a.s, a.y - 0.25 * a.s); k.lineTo(a.x - 0.45 * a.s, a.y - 0.25 * a.s); k.closePath(); k.fill();
    k.beginPath(); k.arc(a.x + 0.42 * a.s, a.y - 0.15 * a.s, 0.15 * a.s, 0, TAU); k.fill(); k.strokeStyle = k.fillStyle as string; k.lineWidth = 0.05 * a.s; k.beginPath(); k.moveTo(a.x - 0.5 * a.s, a.y - 0.3 * a.s); k.lineTo(a.x - 1.0 * a.s, a.y - 0.4 * a.s); k.stroke(); }
  // fruit bunches waiting at the path edge
  { const a = proj(-1.5, 5.2); tandan(k, p, a.x, a.y, 0.32 * a.s, 3); tandan(k, p, a.x + 0.4 * a.s, a.y + 3, 0.27 * a.s, 4); const b = proj(1.7, 9); tandan(k, p, b.x, b.y, 0.32 * b.s, 7); }
  // mid-row trunks' bases (Z 12-16): ferns, moss
  for (const q of HOOK_PALMS) if (LIVE_PALM(q)) { const P = proj(q.X, q.Z); for (let i = 0; i < 4; i++) fern(k, P.x + (i - 1.5) * 0.25 * P.s, P.y, 0.7 * P.s * (0.7 + 0.4 * hash(i + q.seed)), -0.6 + i * 0.35 + (q.X < 0 ? 0.2 : -0.6), 0, pc(p, "#5a6440", "#0a1222")); }
  // big near trunk at the left edge (Z 2.2) and a near trunk at the right edge (Z 2.4)
  { const a = proj(-1.45, 2.2); palmTrunk(k, p, a.x, -300, a.y, 0.62 * a.s, 11);
    for (let i = 0; i < 5; i++) fern(k, a.x + 0.25 * a.s + i * 22, a.y + 4, 120 + 40 * hash(i), -0.9 + i * 0.22, 0, pc(p, "#5f6a40", "#0b1424"));
    mushroom(k, p, a.x + 0.33 * a.s, a.y + 6, 22, 0.2); mushroom(k, p, a.x + 0.38 * a.s, a.y + 9, 15, 0.35);
    // block number painted on the trunk ("BLOK 14", white paint ring)
    if (L) { k.fillStyle = "rgba(246,240,226,0.92)"; k.fillRect(a.x - 20, a.y - 470, 150, 16); k.font = "bold 40px 'Courier New', monospace"; k.fillText("14", a.x + 18, a.y - 485); k.strokeStyle = p.ink; k.lineWidth = 1; k.strokeRect(a.x - 20, a.y - 470, 150, 16); }
    else { k.fillStyle = "rgba(120,140,180,0.5)"; k.fillRect(a.x - 20, a.y - 470, 150, 16); } }
  { const a = proj(0.98, 2.45); palmTrunk(k, p, a.x, -300, a.y, 0.6 * a.s, 23); fern(k, a.x - 0.3 * a.s, a.y + 4, 140, -1.7, 0, pc(p, "#5f6a40", "#0b1424")); fern(k, a.x - 0.36 * a.s, a.y + 8, 110, -1.25, 0, pc(p, "#5f6a40", "#0b1424")); }
  // near-ground (under the captions): calm litter, a fallen frond, fern tips
  deadFrond(k, p, -120, 1700, 760, -0.08, 91); deadFrond(k, p, 520, 1820, 640, -0.16, 93);
  for (let i = 0; i < 5; i++) fern(k, 140 + i * 210 + 60 * hash(i * 2), 1960, 200 + 80 * hash(i), -1.7 + 0.5 * hash(i * 3), 0, pc(p, "#56603a", "#0b1424"));
}
/** spider web between two boot stubs on the left near trunk (lit only threads, sway eased) */
function web(c: C2, p: Pal, cx: number, cy: number, R: number, t: number) {
  const sw = 2 * Math.sin(t * 0.8) * breeze(t);
  c.strokeStyle = pc(p, "rgba(250,246,236,0.6)", "rgba(150,170,210,0.35)"); c.lineWidth = 0.9;
  for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; c.beginPath(); c.moveTo(cx + sw, cy); c.lineTo(cx + Math.cos(a) * R + sw * 0.4, cy + Math.sin(a) * R * 0.9); c.stroke(); }
  for (let r = 7; r < R; r += 7) { c.beginPath(); for (let i = 0; i <= 10; i++) { const a = (i / 10) * TAU, rr = r * (0.92 + 0.08 * Math.sin(i * 3)), x = cx + Math.cos(a) * rr + sw * (1 - r / R * 0.6), y = cy + Math.sin(a) * rr * 0.9; i ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); }
  c.fillStyle = pc(p, "#1a120c", "#05080f"); c.beginPath(); c.arc(cx + sw, cy + 2, 4, 0, TAU); c.fill();
}
function hookShot(): Shot {
  return {
    name: "hook", a: HA, b: HB, dust: 0.4,
    draw: (c, p, u, t, L) => {
      const br = breeze(t), cr = cricketsOn(t);
      L(0.6); cached(c, p, "h4_hook_sky", -200, -200, 1480, 1100, 0.5, (k) => hookSky(k, p));
      // bats crossing the moonlit gap (slow arcs)
      for (let i = 0; i < 2; i++) { const q = ((t * 0.07 + i * 0.47) % 1), x = 480 + q * 560, y = 150 + 70 * Math.sin(q * 5 + i) + i * 60; flyer(c, x, y, 16 - i * 4, 0.5 + 0.5 * Math.sin(t * 9 + i * 2), pc(p, "#2a2018", "#03050a")); }
      L(0.8); cached(c, p, "h4_hook_far", -200, -300, 1480, 1200, 0.7, (k) => hookFar(k, p));
      fogBand(c, p, 800, 90, lit(p) ? 0.32 : 0.4, t, 2);
      // moonlit haze hanging between the rows behind her (so her silhouette reads)
      fogBand(c, p, 720, 200, lit(p) ? 0.3 : 0.34, t * 0.5, 4, 200, 900);
      // a night bird gliding far across the rows
      { const q = clamp((t - 0.5) / 4.5), x = lerp(-60, 420, q), y = 640 - 30 * Math.sin(q * 3); if (q > 0 && q < 1) flyer(c, x, y, 9, 0.5 + 0.4 * Math.sin(t * 4), pc(p, "#3a3228", "#060a14"), false); }
      L(1); cached(c, p, "h4_hook_gnd", -200, -300, 1480, 2300, 0.85, (k) => hookGround(k, p));
      // live mid-row palms: crowns sway in the breeze
      for (const q of HOOK_PALMS) if (LIVE_PALM(q)) hookPalm(c, p, q, t, 0.7 * br);
      // an owl on a frond base of the right mid palm (head turns slowly toward the path at the cue)
      { const P = proj(4.6, 16), ox = P.x - 4, oy = P.y - 3.0 * P.s, hd = settle(t, HOOK_CHILD, HOOK_CHILD + 1.2, 0, 1, 0.05);
        c.fillStyle = palmCol(p, 14); c.beginPath(); c.ellipse(ox, oy, 9, 14, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(ox - 2 * hd, oy - 15, 8, 7, 0, 0, TAU); c.fill();
        c.beginPath(); c.moveTo(ox - 7 - 2 * hd, oy - 20); c.lineTo(ox - 5 - 2 * hd, oy - 26); c.lineTo(ox - 2 - 2 * hd, oy - 21); c.moveTo(ox + 3 - 2 * hd, oy - 21); c.lineTo(ox + 6 - 2 * hd, oy - 26); c.lineTo(ox + 7 - 2 * hd, oy - 19); c.fill();
        const blink = Math.pow(Math.max(0, Math.sin(t * 0.9 + 1)), 30); if (blink < 0.5) { c.fillStyle = pc(p, "rgba(255,240,200,0.95)", "rgba(200,220,255,0.6)"); c.fillRect(ox - 6 - 3 * hd, oy - 16, 3, 2); c.fillRect(ox - 1 - 3 * hd, oy - 16, 3, 2); } }
      // ditch water: moon glints sliding slowly + a frog whose throat pulses with the crickets
      for (let i = 0; i < 14; i++) { const Z = 2 + i * 2.6 + ((t * 0.3 + i * 0.37) % 1) * 0.6, a = proj(3.85, Z), tw = 0.5 + 0.5 * Math.sin(t * 1.6 + i * 2.3);
        c.fillStyle = pc(p, `rgba(255,252,236,${0.35 + 0.5 * tw})`, `rgba(160,185,240,${0.2 + 0.4 * tw})`); c.fillRect(a.x - 0.18 * a.s, a.y - 1, 0.36 * a.s * (0.5 + tw * 0.5), Math.max(1.2, 0.02 * a.s)); }
      { const a = proj(3.45, 4.2); frog(c, p, a.x, a.y, 0.12 * a.s, cr * Math.pow(Math.max(0, Math.sin(t * 7.5)), 2), -1); }
      // the moonlit gap: pale mist at the end of the path, the child at its edge
      fogBand(c, p, 850, 70, lit(p) ? 0.3 : 0.32, t * 0.7, 6, 400, 1100);
      { const C = hookChild(t), still = t >= HOOK_CHILD;
        c.save(); c.globalAlpha = 0.92; budak(c, p, C.x, C.y, C.h, p.fig, { dir: 1, walk: C.ph + Math.PI / 2, stride: 0.6 }, { t, ghost: 0.6, seed: 9 }); c.restore();
        void still; }
      // fireflies drifting low between the rows (slow, eased glow pulses)
      for (let i = 0; i < 7; i++) { const fx = 260 + i * 120 + 50 * Math.sin(t * 0.3 + i * 1.7), fy = 870 + 70 * hash(i * 3) + 25 * Math.sin(t * 0.45 + i), fa = (0.25 + 0.75 * Math.pow(Math.max(0, Math.sin(t * 1.1 + i * 2.2)), 2)) * (i % 3 === 1 ? 0.5 : 1);
        glowDot(c, fx, fy, 16, fa * 0.8); c.fillStyle = `rgba(235,255,190,${fa})`; c.beginPath(); c.arc(fx, fy, 1.8, 0, TAU); c.fill(); }
      // moths in the moon shaft
      for (let m = 0; m < 3; m++) { const a = t * (0.9 + 0.3 * m) + m * 2.1; moth(c, p, 700 + Math.cos(a) * 40 + m * 20, 520 + m * 80 + Math.sin(a * 1.3) * 26, 4, 0.5 + 0.5 * Math.sin(t * 22 + m), Math.sin(a) * 0.5); }
      // web on the left near trunk + a cicada and a beetle crawling slowly up the bark
      { const a = proj(-1.45, 2.2); web(c, p, a.x + 0.36 * a.s, a.y - 330, 52, t);
        const cy = a.y - 620 - 4 * Math.sin(t * 0.5); c.fillStyle = pc(p, "#2a2018", "#04070e"); c.beginPath(); c.ellipse(a.x + 0.27 * a.s, cy, 6, 14, 0.1, 0, TAU); c.fill();
        c.fillStyle = pc(p, `rgba(240,232,210,${0.4 + 0.3 * cr})`, "rgba(120,140,180,0.3)"); c.beginPath(); c.ellipse(a.x + 0.27 * a.s + 4, cy + 2, 4, 12 + 1.5 * cr * Math.sin(t * 30), 0.15, 0, TAU); c.fill();
        const by = a.y - 160 - 9 * (t - HA); c.fillStyle = pc(p, "#1a120c", "#03050a"); c.beginPath(); c.ellipse(a.x + 0.12 * a.s, by, 5, 7, 0, 0, TAU); c.fill(); c.lineWidth = 1; c.strokeStyle = c.fillStyle as string;
        for (let l = 0; l < 3; l++) { const lg = 2 * Math.sin(t * 6 + l * 2); c.beginPath(); c.moveTo(a.x + 0.12 * a.s - 4, by - 3 + l * 3); c.lineTo(a.x + 0.12 * a.s - 9, by - 5 + l * 4 + lg); c.moveTo(a.x + 0.12 * a.s + 4, by - 3 + l * 3); c.lineTo(a.x + 0.12 * a.s + 9, by - 5 + l * 4 - lg); c.stroke(); } }
      // Nathiah: back 3/4 (profile compressed), slow shuffle that stops at "seorang diri"; her moon shadow falls toward camera
      { const N = hookNenek(t);
        c.fillStyle = shade(p, 0.5); c.beginPath(); c.ellipse(N.x - 6, N.y + 6, 0.11 * N.h, 0.018 * N.h, 0, 0, TAU); c.fill();
        c.save(); c.translate(N.x, N.y); c.transform(0.78, 0, 0.3, -0.2, 0, 0); c.globalAlpha = 0.3; nenek(c, p, 0, 0, N.h, shade(p, 1), { dir: 1, walk: N.ph + Math.PI / 2, stride: 0.45 }, { t, seed: 3 }); c.restore();
        c.save(); c.translate(N.x, 0); c.scale(0.8, 1); c.translate(-N.x, 0);
        const stopped = sm((t - HOOK_STOP) / 0.8);
        { const rp = { dir: 1 as const, walk: N.ph + Math.PI / 2, stride: 0.45, head: 0.02 - 0.06 * stopped, idle: { t, seed: 3, amount: 0.25 + 0.55 * stopped } };
          c.save(); c.globalAlpha = lit(p) ? 0.85 : 0.6; nenek(c, p, N.x + 3.5, N.y - 2.5, N.h, pc(p, "#e8ecf4", "#7f98c8"), rp, { t, seed: 3 }); c.restore(); }
        nenek(c, p, N.x, N.y, N.h, p.fig, { dir: 1, walk: N.ph + Math.PI / 2, stride: 0.45, head: 0.02 - 0.06 * stopped, idle: { t, seed: 3, amount: 0.25 + 0.55 * stopped } }, { t, seed: 3 });
        c.restore(); }
      // mist band low over the path + a cricket on a near fern (wings shiver while the crickets sing)
      fogBand(c, p, 1080, 110, lit(p) ? 0.14 : 0.2, t * 0.6, 8);
      { const x = 900, y = 1280; c.fillStyle = pc(p, "#2a2418", "#04070e"); c.save(); c.translate(x, y); c.rotate(-0.3); c.beginPath(); c.ellipse(0, 0, 13, 4.5, 0, 0, TAU); c.fill();
        c.strokeStyle = c.fillStyle as string; c.lineWidth = 1.2; c.beginPath(); c.moveTo(10, -2); c.quadraticCurveTo(30, -18 - 3 * cr * Math.sin(t * 40), 44, -12); c.moveTo(-4, 2); c.lineTo(-12, 12); c.lineTo(-18, 9); c.stroke(); c.restore(); }
      // near ground at depth 1.6 (below the captions): fronds, fruitlets, a puddle with the moon in it
      L(1.6); cached(c, p, "h4_hook_near", -200, 1360, 1480, 700, 0.6, (k) => {
        deadFrond(k, p, -160, 1560, 820, -0.1, 301); deadFrond(k, p, 620, 1700, 700, -0.22, 303); deadFrond(k, p, 300, 1880, 760, 0.05, 305);
        fruitlets(k, p, 120, 520, 1460, 1620, 40, 31, 9); fruitlets(k, p, 760, 1100, 1520, 1700, 26, 33, 10);
        for (let i = 0; i < 160; i++) { const x = -190 + hash(i * 3.1) * 1460, y = 1400 + hash(i * 5.7) * 640; k.save(); k.translate(x, y); k.rotate((hash(i) - 0.5) * 1.4); k.fillStyle = pc(p, hash(i * 2) > 0.5 ? "#8e7550" : "#6e5c40", "#0b1120"); k.beginPath(); k.ellipse(0, 0, 18 + 14 * hash(i * 4), 5, 0, 0, TAU); k.fill(); k.restore(); }
        k.fillStyle = pc(p, "#cfd2c8", "#1e2c48"); k.beginPath(); k.ellipse(820, 1500, 150, 26, 0, 0, TAU); k.fill(); if (lit(p)) { k.strokeStyle = p.ink; k.lineWidth = 2; k.stroke(); }
        tandan(k, p, 150, 1500, 120, 41); });
      { const tw = 0.6 + 0.4 * Math.sin(t * 1.2); c.fillStyle = pc(p, `rgba(255,252,236,${0.7 * tw})`, `rgba(190,210,250,${0.5 * tw})`); c.beginPath(); c.ellipse(860 + 3 * Math.sin(t * 0.7), 1496, 22, 6, 0, 0, TAU); c.fill();
        c.strokeStyle = pc(p, "rgba(80,76,66,0.5)", "rgba(120,140,180,0.3)"); c.lineWidth = 1; const r = ((t * 0.5) % 1); c.beginPath(); c.ellipse(760, 1505, 20 + 60 * r, 4 + 10 * r, 0, 0, TAU); c.stroke(); }
      // foreground: blurred fronds hanging in from the top-right, grass at the bottom-left edge
      fg(c, p, L, () => {
        const sw = 10 * Math.sin(t * 0.6) * br; c.lineWidth = 7; c.lineCap = "round";
        c.beginPath(); c.moveTo(1260, -60); c.quadraticCurveTo(1050 + sw * 0.5, -10, 880 + sw, 170); c.stroke();
        for (let i = 1; i < 20; i++) { const q = i / 20, bx = lerp(1250, 885 + sw, q), by = lerp(-55, 168, q * q), Lf = 110 * (1 - q * 0.5);
          c.lineWidth = 4; c.beginPath(); c.moveTo(bx, by); c.quadraticCurveTo(bx - 20, by + Lf * 0.5, bx - 34 + sw * 0.3, by + Lf); c.stroke(); }
        tussock(c, -20, 1960, 300, 16, 0.12 * Math.sin(t * 0.7) + 0.1 * br, 900, p.fig, 7); }, 7);
    },
    lights: (u, t) => {
      const C = hookChild(t), N = hookNenek(t);
      return [
        { k: "spot", x: 700, y: 500, r: 1100, i: 0.1, col: MOON },
        { k: "cone", ox: 690, oy: -260, tx: C.x - 6, ty: C.y - 20, w: 210, r: 270, i: 0.5, col: MOON, beam: 0.5 },
        { k: "spot", x: 880, y: 150, r: 220, i: 0.55, col: MOON },
        { k: "spot", x: N.x + 30, y: N.y - 0.5 * N.h, r: 420, i: 0.22, col: MOON },
        { k: "spot", x: N.x + 60, y: N.y - 0.62 * N.h, r: 520, i: 0.3, col: MOON },
        { k: "spot", x: 930, y: 1000, r: 320, i: 0.16, col: MOON },
        { k: "spot", x: 620, y: 1600, r: 560, i: 0.16, col: MOON },
        { k: "spot", x: 120, y: 700, r: 380, i: 0.12, col: MOON },
      ];
    },
    amb: () => 0.07,
    cam: (u, t) => {
      const k = move(t, HOOK_CHILD, HOOK_CHILD + 1.7, 0, 1);
      return { z: move(t, HA, HOOK_CHILD, 1.06, 1.08) + 0.09 * k, cx: lerp(560, 610, k), cy: move(t, HA, HOOK_CHILD, 930, 922) - 4 * k, rot: 0 };
    },
  };
}

// ================================================================== 2 TITLE (dusk-blue kampung establishing, almost still, dim under the title)
function rumahFar(k: C2, p: Pal, x: number, y: number, s: number, seed: number) {
  // small stilt house silhouette with a gable zinc roof
  const w = 7 * s, wall = 2.5 * s, stilt = 1.0 * s, roof = 2.2 * s;
  k.fillStyle = pc(p, "#4a4438", "#060a14");
  for (let i = 0; i <= 4; i++) k.fillRect(x + i * w / 4 - s * 0.08, y - stilt, s * 0.16, stilt);
  k.fillRect(x, y - stilt - wall, w, wall);
  k.beginPath(); k.moveTo(x - 0.5 * s, y - stilt - wall + 0.1 * s); k.lineTo(x + w / 2, y - stilt - wall - roof); k.lineTo(x + w + 0.5 * s, y - stilt - wall + 0.1 * s); k.closePath(); k.fill();
  if (lit(p)) { k.strokeStyle = "rgba(220,210,186,0.35)"; k.lineWidth = 1; for (let i = 1; i < 12; i++) { const q = i / 12; k.beginPath(); k.moveTo(x - 0.5 * s + q * (w + s), y - stilt - wall + 0.1 * s); k.lineTo(x + w / 2, y - stilt - wall - roof); k.stroke(); } }
  // windows (dim) and an antenna
  k.fillStyle = pc(p, "#6e6450", "#0c1426"); k.fillRect(x + w * 0.15, y - stilt - wall * 0.75, w * 0.14, wall * 0.42); k.fillRect(x + w * 0.7, y - stilt - wall * 0.75, w * 0.14, wall * 0.42);
  k.strokeStyle = pc(p, "#3a342a", "#060a14"); k.lineWidth = 2; k.beginPath(); k.moveTo(x + w * 0.62, y - stilt - wall - roof * 0.6); k.lineTo(x + w * 0.62, y - stilt - wall - roof * 1.4); k.moveTo(x + w * 0.52, y - stilt - wall - roof * 1.25); k.lineTo(x + w * 0.72, y - stilt - wall - roof * 1.25); k.stroke();
  void seed;
}
function coconut(c: C2, p: Pal, x: number, y: number, h: number, lean: number, t: number, sway: number, seed: number, fill: string) {
  const tx = x + lean * h, ty = y - h;
  c.strokeStyle = fill; c.lineCap = "round"; c.lineWidth = h * 0.028; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + lean * h * 0.2, y - h * 0.55, tx, ty); c.stroke();
  if (lit(p)) { c.strokeStyle = "rgba(230,220,196,0.5)"; c.lineWidth = 1; for (let i = 1; i < 16; i++) { const q = i / 16, bx = lerp(x, tx, q) + lean * h * 0.2 * 4 * q * (1 - q) * 0.5, by = lerp(y, ty, q); c.beginPath(); c.moveTo(bx - h * 0.012, by); c.lineTo(bx + h * 0.012, by - 2); c.stroke(); } }
  c.strokeStyle = fill; c.fillStyle = fill;
  for (let i = 0; i < 14; i++) {
    const a = -Math.PI / 2 + (i / 13 - 0.5) * 4.2 + 0.05 * sway * Math.sin(t * 0.9 + i + seed), L = h * (0.38 + 0.08 * hash(seed + i)), droop = 0.35 + 0.25 * Math.abs(Math.cos(a));
    const ex = tx + Math.cos(a) * L, ey = ty + Math.sin(a) * L * 0.6 + droop * L, mx = tx + Math.cos(a) * L * 0.5, my = ty + Math.sin(a) * L * 0.5 - L * 0.1;
    c.lineWidth = h * 0.007; c.beginPath(); c.moveTo(tx, ty); c.quadraticCurveTo(mx, my, ex, ey); c.stroke();
    c.lineWidth = Math.max(0.8, h * 0.003); c.beginPath();
    for (let j = 2; j < 12; j++) { const q = j / 12, bx = (1 - q) * (1 - q) * tx + 2 * (1 - q) * q * mx + q * q * ex, by = (1 - q) * (1 - q) * ty + 2 * (1 - q) * q * my + q * q * ey, ll = L * 0.16 * (1 - q * 0.5);
      c.moveTo(bx, by); c.lineTo(bx + ll * 0.3, by + ll); c.moveTo(bx, by); c.lineTo(bx - ll * 0.3, by + ll * 0.9); }
    c.stroke();
  }
  for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(tx + (i - 2) * h * 0.022, ty + h * 0.035 + (i % 2) * h * 0.015, h * 0.018, 0, TAU); c.fill(); }
}
function titleBg(k: C2, p: Pal) {
  const g = k.createLinearGradient(0, -200, 0, 1300);
  g.addColorStop(0, pc(p, "#6e6c66", "#03060e")); g.addColorStop(0.55, pc(p, "#a49c88", "#152040")); g.addColorStop(0.8, pc(p, "#c2b296", "#2a3050")); g.addColorStop(1, pc(p, "#8c826e", "#101830"));
  k.fillStyle = g; k.fillRect(-200, -200, 1480, 2320);
  if (!lit(p)) for (let i = 0; i < 50; i++) { k.fillStyle = `rgba(220,228,255,${0.1 + 0.35 * hash(i * 3.3)})`; k.fillRect(-150 + hash(i) * 1380, -150 + hash(i * 7.1) * 700, 2, 2); }
  // crescent moon, low
  k.fillStyle = pc(p, "#f4eedc", "#c8d6f4"); k.beginPath(); k.arc(820, 420, 26, 0, TAU); k.fill(); k.fillStyle = pc(p, "#8f8878", "#0e1832"); k.beginPath(); k.arc(832, 412, 24, 0, TAU); k.fill();
  // horizon: estate crowns band
  for (let i = 0; i < 26; i++) sawit(k, p, -180 + i * 58 + 20 * hash(i), 1180, 140 + 50 * hash(i * 3), pc(p, "#5e584a", "#08101e"), { t: 0, seed: 200 + i, sway: 0 });
  // surau with dome + crescent finial
  { const x = 640, y = 1250; k.fillStyle = pc(p, "#4a4438", "#060a14"); k.fillRect(x - 110, y - 120, 220, 120); k.beginPath(); k.ellipse(x, y - 120, 80, 90, 0, Math.PI, TAU); k.fill();
    k.fillRect(x - 3, y - 240, 6, 30); k.beginPath(); k.arc(x, y - 250, 11, 0, TAU); k.fill(); k.fillStyle = pc(p, "#a49c88", "#152040"); k.beginPath(); k.arc(x + 5, y - 253, 10, 0, TAU); k.fill();
    k.fillStyle = pc(p, "#4a4438", "#060a14"); k.fillRect(x + 150, y - 260, 28, 260); k.beginPath(); k.ellipse(x + 164, y - 262, 18, 26, 0, Math.PI, TAU); k.fill(); }
  // coconuts + houses
  coconut(k, p, 160, 1330, 520, 0.12, 0, 0, 3, pc(p, "#3c362c", "#050912"));
  coconut(k, p, 960, 1320, 600, -0.1, 0, 0, 5, pc(p, "#3c362c", "#050912"));
  rumahFar(k, p, 40, 1330, 52, 1); rumahFar(k, p, 760, 1320, 46, 2); rumahFar(k, p, 330, 1360, 60, 3);
  // ground + a road line + fence posts
  k.fillStyle = pc(p, "#5a5244", "#070c18"); k.fillRect(-200, 1330, 1480, 800);
  k.fillStyle = pc(p, "#6e6656", "#0c1222"); k.beginPath(); k.moveTo(-200, 1420); k.lineTo(1280, 1380); k.lineTo(1280, 1460); k.lineTo(-200, 1520); k.closePath(); k.fill();
  for (let i = 0; i < 16; i++) k.fillRect(-150 + i * 90, 1350 - i * 1.5, 6, 40);
  // power poles + lines
  k.fillStyle = pc(p, "#2e2a24", "#04070e"); for (const px of [250, 900]) { k.fillRect(px - 5, 760, 10, 600); k.fillRect(px - 40, 780, 80, 7); }
  k.strokeStyle = pc(p, "#2e2a24", "#04070e"); k.lineWidth = 2; for (const dy of [0, 18]) { k.beginPath(); k.moveTo(-200, 800 + dy); k.quadraticCurveTo(0, 840 + dy, 250, 783 + dy); k.quadraticCurveTo(575, 850 + dy, 900, 783 + dy); k.quadraticCurveTo(1100, 830 + dy, 1280, 800 + dy); k.stroke(); }
}
function titleShot(): Shot {
  const ttl = (t: number) => clamp((t - TA) / (TB - TA));
  return {
    name: "title", a: TA, b: TB,
    draw: (c, p, u, t, L) => {
      L(0.6); cached(c, p, "h4_title_bg", -200, -200, 1480, 2320, 0.5, (k) => titleBg(k, p));
      // birds on the wire shuffle, a bat, chimney-less kitchen smoke rising straight, two lit windows
      for (let i = 0; i < 6; i++) { const q = (i + 0.5) / 6, x = 250 + q * 650, y = 783 + 67 * 4 * q * (1 - q) * 0.75 - 6; c.fillStyle = pc(p, "#2e2a24", "#04070e"); c.beginPath(); c.ellipse(x + 2 * Math.sin(t * 0.5 + i), y, 5, 7, 0, 0, TAU); c.fill(); c.beginPath(); c.arc(x + 3 + 2 * Math.sin(t * 0.5 + i), y - 8, 3.5, 0, TAU); c.fill(); }
      flyer(c, 300 + 400 * ttl(t), 600 - 50 * Math.sin(ttl(t) * 4), 13, 0.5 + 0.5 * Math.sin(t * 9), pc(p, "#2a2018", "#03050a"));
      for (let k2 = 0; k2 < 18; k2++) { const q = k2 / 18, a = 0.22 * (1 - q); c.fillStyle = pc(p, `rgba(230,222,200,${a})`, `rgba(110,124,160,${a})`); c.beginPath(); c.arc(460 + 4 * Math.sin(t * 0.6 + k2 * 0.7) + q * 30, 1180 - q * 260, 6 + q * 22, 0, TAU); c.fill(); }
      c.fillStyle = pc(p, "#f4d8a0", "#c89850"); c.fillRect(331 + 0.15 * 7 * 60, 1360 - 60 - 0.75 * 150, 0.14 * 7 * 60, 0.42 * 150 * 0.42 * 2.4);
      fogBand(c, p, 1300, 160, lit(p) ? 0.35 : 0.4, t * 2, 7);
      L(1.6); fg(c, p, L, () => { tussock(c, 1100, 1960, 360, 14, 0.06 * Math.sin(t), 400, p.fig, 8); }, 8);
    },
    lights: () => [{ k: "spot", x: 600, y: 1250, r: 1100, i: 0.28, col: DUSK }, { k: "spot", x: 400, y: 1240, r: 160, i: 0.5, col: WARM }, { k: "spot", x: 820, y: 420, r: 500, i: 0.15, col: MOON }],
    amb: () => 0.12,
    cam: (u, t) => ({ z: move(t, TA, TB, 1.06, 1.09), cx: 540, cy: 1000, rot: 0 }),
  };
}

// ================================================================== 3 VILLAGE (noon) + 4 EMPTY (same road, same framing, nobody)
// side view along the kampung road; horizon y 600; ground row at distance k (relative to Nathiah's plane) sits at y = HZ + 495/k and scrolls at 1/k.
const HZ = 600, GK = (k: number) => HZ + 495 / k, PXM = NH / 1.5; // px per metre at her plane
const STRIDE = 0.7, KSTEP = (0.345 * STRIDE * NH) / Math.PI;
const vPh = (t: number) => (walkPhase(Math.min(t, VB - 1e-4)) ?? 0) + Math.PI / 2;
const HX0 = 400;
const herX = (t: number) => HX0 + KSTEP * (vPh(t) - vPh(VA));
const camXv = (t: number) => { const tt = Math.min(t, VB - 1e-4); return herX(tt) - move(tt, VA, VB, HX0, 540); };
const CAMX_END = camXv(VB);
const F = { far: 0.12, house: 0.2, yard: 0.35, verge: 0.75, road: 1, near: 1.4 };
const ROAD0 = GK(1.25), ROAD1 = GK(0.85), FEET = GK(1); // 996, 1182, 1095
const DRAIN = GK(1.45), SHOULDER = GK(1.33);
const SIGN = { x: 815 + CAMX_END * F.verge, y: SHOULDER - 6, s: PXM / 1.33 };
const KS = CUE("kampungSign");
// house positions in the house layer (k=5)
const HS = PXM / 5, HOUSES = [{ x: -40, seed: 1 }, { x: 700, seed: 2 }];
const ESTATE0 = 1260;

function rumah(k: C2, p: Pal, x: number, y: number, s: number, seed: number) {
  const L = lit(p), w = 7 * s, stilt = 1.15 * s, wall = 2.6 * s, roof = 2.4 * s, fy = y - stilt, ty = fy - wall;
  // hard noon shadow pooled under the floor
  k.fillStyle = shade(p, 0.55); k.fillRect(x - 0.2 * s, fy, w + 0.4 * s, stilt); k.fillStyle = shade(p, 0.3); k.beginPath(); k.ellipse(x + w / 2, y + 2, w * 0.62, 0.3 * s, 0, 0, TAU); k.fill();
  // stilts on concrete footings
  for (let i = 0; i <= 5; i++) { const px = x + (i * w) / 5; k.fillStyle = pc(p, "#7a6448", "#0a1020"); k.fillRect(px - 0.09 * s, fy, 0.18 * s, stilt); k.fillStyle = pc(p, "#bdb39c", "#141c30"); k.fillRect(px - 0.16 * s, y - 0.25 * s, 0.32 * s, 0.25 * s); if (L) { k.strokeStyle = p.ink; k.lineWidth = 1.2; k.strokeRect(px - 0.16 * s, y - 0.25 * s, 0.32 * s, 0.25 * s); } }
  // plank wall
  k.fillStyle = pc(p, seed % 2 ? "#d6c4a0" : "#c9b896", "#0e1628"); k.fillRect(x, ty, w, wall);
  if (L) { k.strokeStyle = "rgba(40,26,14,0.55)"; k.lineWidth = 1; for (let yy = ty + 0.18 * s; yy < fy; yy += 0.18 * s) { k.beginPath(); k.moveTo(x, yy); k.lineTo(x + w, yy); k.stroke(); }
    k.strokeStyle = p.ink; k.lineWidth = 2.5; k.strokeRect(x, ty, w, wall); for (const q of [0.33, 0.66]) { k.beginPath(); k.moveTo(x + q * w, ty); k.lineTo(x + q * w, fy); k.stroke(); } }
  // noon: hard eave shadow band across the top of the wall
  k.fillStyle = shade(p, 0.5); k.beginPath(); k.moveTo(x, ty); k.lineTo(x + w, ty); k.lineTo(x + w, ty + 0.55 * s); for (let i = 10; i >= 0; i--) k.lineTo(x + (i * w) / 10, ty + 0.55 * s + (i % 2) * 0.05 * s); k.closePath(); k.fill();
  // door + louvre windows (nako)
  k.fillStyle = pc(p, "#5e4630", "#060a14"); k.fillRect(x + w * 0.44, ty + 0.5 * s, w * 0.13, wall - 0.5 * s);
  for (const wx of [0.12, 0.7]) { const X = x + w * wx, Y = ty + 0.75 * s, ww = w * 0.17, wh = 1.1 * s;
    k.fillStyle = pc(p, "#3a3a36", "#050912"); k.fillRect(X, Y, ww, wh);
    if (L) { k.strokeStyle = "rgba(240,236,222,0.85)"; k.lineWidth = 1.6; for (let j = 1; j < 9; j++) { k.beginPath(); k.moveTo(X + 2, Y + (j * wh) / 9); k.lineTo(X + ww - 2, Y + (j * wh) / 9 - 2); k.stroke(); } k.strokeStyle = p.ink; k.lineWidth = 2.5; k.strokeRect(X, Y, ww, wh); }
    k.fillStyle = pc(p, "#cbb994", "#141c30"); k.fillRect(X - 0.1 * s, Y + wh, ww + 0.2 * s, 0.1 * s); }
  // gable zinc roof: corrugation lines, rust streaks, ridge cap, decorated gable board
  const rx0 = x - 0.6 * s, rx1 = x + w + 0.6 * s, ey = ty + 0.15 * s, ry = ty - roof;
  k.fillStyle = pc(p, "#aaa496", "#121a2e"); k.beginPath(); k.moveTo(rx0, ey); k.lineTo(x + w / 2, ry); k.lineTo(rx1, ey); k.closePath(); k.fill();
  if (L) {
    k.save(); k.clip();
    for (let i = 0; i < 46; i++) { const q = i / 46, bx = lerp(rx0, rx1, q); k.strokeStyle = "rgba(30,26,20,0.5)"; k.lineWidth = 1; k.beginPath(); k.moveTo(bx, ey); k.lineTo(lerp(bx, x + w / 2, 0.98), lerp(ey, ry, 0.98)); k.stroke(); }
    for (let i = 0; i < 9; i++) { const q = 0.1 + 0.8 * hash(seed * 7 + i), bx = lerp(rx0, rx1, q), len = (0.3 + 0.5 * hash(i * 3 + seed)) * roof; k.strokeStyle = "rgba(120,62,28,0.55)"; k.lineWidth = 3 + 4 * hash(i); k.beginPath(); k.moveTo(lerp(bx, x + w / 2, 0.5), lerp(ey, ry, 0.5)); k.lineTo(lerp(bx, x + w / 2, 0.5 - len / roof * 0.5), lerp(ey, ry, 0.5 - len / roof * 0.5)); k.stroke(); }
    k.restore();
    k.strokeStyle = p.ink; k.lineWidth = 3; k.beginPath(); k.moveTo(rx0, ey); k.lineTo(x + w / 2, ry); k.lineTo(rx1, ey); k.closePath(); k.stroke();
  }
  // gable vent (sunburst slats) + ridge finial
  k.fillStyle = pc(p, "#6e5a42", "#080c18"); k.beginPath(); k.moveTo(x + w / 2 - 0.9 * s, ty - 0.35 * s); k.lineTo(x + w / 2, ry + 0.55 * s); k.lineTo(x + w / 2 + 0.9 * s, ty - 0.35 * s); k.closePath(); k.fill();
  if (L) { k.strokeStyle = "rgba(240,232,210,0.7)"; k.lineWidth = 1.2; for (let i = -3; i <= 3; i++) { k.beginPath(); k.moveTo(x + w / 2, ty - 0.35 * s); k.lineTo(x + w / 2 + i * 0.25 * s, ry + 0.8 * s); k.stroke(); } }
  k.fillStyle = pc(p, "#5e4a34", "#070b16"); k.fillRect(x + w / 2 - 0.06 * s, ry - 0.5 * s, 0.12 * s, 0.5 * s);
  // TV antenna
  k.strokeStyle = pc(p, "#3a342a", "#060a14"); k.lineWidth = 2; k.beginPath(); k.moveTo(x + w * 0.75, ty - roof * 0.45); k.lineTo(x + w * 0.75, ty - roof * 1.15); for (let j = 0; j < 4; j++) { k.moveTo(x + w * 0.75 - (0.5 - j * 0.08) * s, ty - roof * (1.12 - j * 0.07)); k.lineTo(x + w * 0.75 + (0.5 - j * 0.08) * s, ty - roof * (1.12 - j * 0.07)); } k.stroke();
  // concrete front stairs with tiles, a flower pot, a tempayan water jar, a blue barrel
  const sx = x + w * 0.44 - 0.2 * s;
  for (let j = 0; j < 4; j++) { const sy = y - (j + 1) * stilt / 4; k.fillStyle = pc(p, j % 2 ? "#cfc6b0" : "#bfb69e", "#141c30"); k.fillRect(sx - (3 - j) * 0.28 * s, sy, w * 0.13 + 0.4 * s + (3 - j) * 0.28 * s, stilt / 4); if (L) { k.strokeStyle = p.ink; k.lineWidth = 1.3; k.strokeRect(sx - (3 - j) * 0.28 * s, sy, w * 0.13 + 0.4 * s + (3 - j) * 0.28 * s, stilt / 4); } }
  k.fillStyle = pc(p, "#8a5a3a", "#0b1222"); k.beginPath(); k.ellipse(x - 0.7 * s, y - 0.35 * s, 0.35 * s, 0.4 * s, 0, 0, TAU); k.fill(); k.fillStyle = pc(p, "#5a3a26", "#060a14"); k.fillRect(x - 1.0 * s, y - 0.78 * s, 0.6 * s, 0.1 * s);
  k.fillStyle = pc(p, "#7c8e9a", "#0e1830"); k.fillRect(x + w + 0.3 * s, y - 0.9 * s, 0.55 * s, 0.9 * s); if (L) { k.strokeStyle = p.ink; k.lineWidth = 1.5; k.strokeRect(x + w + 0.3 * s, y - 0.9 * s, 0.55 * s, 0.9 * s); k.beginPath(); k.moveTo(x + w + 0.3 * s, y - 0.6 * s); k.lineTo(x + w + 0.85 * s, y - 0.6 * s); k.stroke(); }
  for (let i = 0; i < 3; i++) { const px = sx + w * 0.2 + 0.5 * s + i * 0.35 * s; k.fillStyle = pc(p, "#9a6a48", "#0b1222"); k.fillRect(px - 0.12 * s, y - 0.3 * s, 0.24 * s, 0.3 * s); k.fillStyle = pc(p, "#5a6a40", "#0c1626"); for (let j = 0; j < 5; j++) { k.beginPath(); k.ellipse(px + (j - 2) * 0.07 * s, y - 0.4 * s - hash(j + i) * 0.15 * s, 0.07 * s, 0.14 * s, (j - 2) * 0.4, 0, TAU); k.fill(); } }
}
/** kapcai motorbike (side), helmet on the seat; (x,y) ground under the rear wheel */
function kapcai(k: C2, p: Pal, x: number, y: number, s: number) {
  const L = lit(p), r = 0.3 * s;
  k.fillStyle = shade(p, 0.5); k.beginPath(); k.ellipse(x + 0.6 * s, y + 2, 0.95 * s, 0.07 * s, 0, 0, TAU); k.fill();
  for (const wx of [x, x + 1.22 * s]) { k.fillStyle = pc(p, "#1e1a16", "#03050a"); k.beginPath(); k.arc(wx, y - r, r, 0, TAU); k.fill(); k.fillStyle = pc(p, "#c8c0ac", "#1a2238"); k.beginPath(); k.arc(wx, y - r, r * 0.55, 0, TAU); k.fill(); if (L) { k.strokeStyle = p.ink; k.lineWidth = 1; for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; k.beginPath(); k.moveTo(wx, y - r); k.lineTo(wx + Math.cos(a) * r * 0.55, y - r + Math.sin(a) * r * 0.55); k.stroke(); } } }
  k.fillStyle = pc(p, "#8a3a2a", "#0c1428"); k.beginPath(); k.moveTo(x - 0.2 * s, y - 0.62 * s); k.quadraticCurveTo(x + 0.3 * s, y - 0.85 * s, x + 0.7 * s, y - 0.7 * s); k.lineTo(x + 1.0 * s, y - 0.95 * s); k.lineTo(x + 1.12 * s, y - 0.62 * s); k.lineTo(x + 0.8 * s, y - 0.4 * s); k.lineTo(x + 0.2 * s, y - 0.42 * s); k.closePath(); k.fill();
  if (L) { k.strokeStyle = p.ink; k.lineWidth = 2; k.stroke(); }
  k.fillStyle = pc(p, "#2a2420", "#04070e"); k.fillRect(x - 0.15 * s, y - 0.78 * s, 0.62 * s, 0.1 * s); // seat
  k.strokeStyle = pc(p, "#2a2420", "#04070e"); k.lineWidth = 0.05 * s; k.beginPath(); k.moveTo(x + 1.22 * s, y - r); k.lineTo(x + 1.02 * s, y - 1.1 * s); k.lineTo(x + 0.85 * s, y - 1.15 * s); k.stroke();
  k.fillStyle = pc(p, "#e8e2d2", "#1e2a44"); k.beginPath(); k.ellipse(x + 0.12 * s, y - 0.92 * s, 0.17 * s, 0.15 * s, 0, Math.PI, TAU); k.lineTo(x + 0.29 * s, y - 0.88 * s); k.lineTo(x - 0.05 * s, y - 0.88 * s); k.fill(); // helmet
  if (L) { k.strokeStyle = p.ink; k.lineWidth = 1.5; k.stroke(); k.fillStyle = "rgba(30,24,20,0.85)"; k.fillRect(x + 0.14 * s, y - 0.98 * s, 0.14 * s, 0.05 * s); }
  k.fillStyle = pc(p, "#d8d0b8", "#1a2238"); k.beginPath(); k.arc(x + 1.08 * s, y - 0.98 * s, 0.06 * s, 0, TAU); k.fill(); // headlamp
}
function banana(c: C2, p: Pal, x: number, y: number, h: number, t: number, sway: number, seed: number) {
  const fill = pc(p, "#6e7a48", "#0a1424");
  c.fillStyle = pc(p, "#8a8a5a", "#0b1424"); c.beginPath(); c.moveTo(x - h * 0.05, y); c.lineTo(x - h * 0.035, y - h * 0.55); c.lineTo(x + h * 0.035, y - h * 0.55); c.lineTo(x + h * 0.05, y); c.closePath(); c.fill();
  for (let i = 0; i < 7; i++) {
    const side = i % 2 ? 1 : -1, a = side * (0.35 + 0.18 * i) + 0.04 * sway * Math.sin(t * 1.1 + i + seed), L = h * (0.42 + 0.12 * hash(seed + i)), dry = i >= 5;
    c.save(); c.translate(x, y - h * (0.5 + 0.06 * (i % 3))); c.rotate(a); c.fillStyle = dry ? pc(p, "#9a8058", "#0c1424") : fill;
    c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(L * 0.1, -L * 0.6, 0, -L * (dry ? 0.6 : 1)); c.quadraticCurveTo(-L * 0.28, -L * 0.6, 0, 0); c.fill();
    if (lit(p)) { c.strokeStyle = "rgba(30,34,16,0.75)"; c.lineWidth = 1.2; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(-L * 0.06, -L * 0.6, 0, -L * (dry ? 0.6 : 1)); c.stroke(); c.lineWidth = 0.8;
      for (let j = 1; j < 9; j++) { const q = j / 9; c.beginPath(); c.moveTo(-L * 0.03, -L * q); c.lineTo(-L * 0.2 * Math.sin(q * Math.PI), -L * q + L * 0.05); c.stroke(); } }
    c.restore();
  }
}
function chicken(c: C2, p: Pal, x: number, y: number, s: number, dir: number, peck: number, rooster = false) {
  c.save(); c.translate(x, y); c.scale(dir, 1); const L = lit(p);
  c.fillStyle = shade(p, 0.4); c.beginPath(); c.ellipse(0, 1, s * 0.4, s * 0.06, 0, 0, TAU); c.fill();
  c.strokeStyle = pc(p, "#a07840", "#060a14"); c.lineWidth = Math.max(1, s * 0.04); c.beginPath(); c.moveTo(-s * 0.05, -s * 0.35); c.lineTo(-s * 0.08, 0); c.moveTo(s * 0.08, -s * 0.35); c.lineTo(s * 0.1, 0); c.stroke();
  c.fillStyle = pc(p, rooster ? "#7a4a2a" : "#b08a5a", "#0b1222");
  c.beginPath(); c.ellipse(0, -s * 0.5, s * 0.36, s * 0.22, -0.1, 0, TAU); c.fill();
  c.beginPath(); c.moveTo(-s * 0.3, -s * 0.55); c.quadraticCurveTo(-s * 0.55, -s * (rooster ? 1.0 : 0.8), -s * 0.42, -s * 0.48); c.fill(); // tail
  const hx = s * 0.32 + peck * s * 0.12, hy = -s * 0.78 + peck * s * 0.5;
  c.beginPath(); c.moveTo(s * 0.18, -s * 0.6); c.quadraticCurveTo(s * 0.32, -s * 0.7, hx, hy); c.lineTo(hx + s * 0.05, hy + s * 0.12); c.lineTo(s * 0.25, -s * 0.42); c.fill();
  c.beginPath(); c.arc(hx, hy, s * 0.1, 0, TAU); c.fill();
  c.fillStyle = pc(p, "#8a2a1a", "#0c1428"); c.beginPath(); c.ellipse(hx - s * 0.01, hy - s * 0.1, s * (rooster ? 0.08 : 0.05), s * (rooster ? 0.07 : 0.04), 0, 0, TAU); c.fill();
  c.fillStyle = pc(p, "#c89a40", "#0c1428"); c.beginPath(); c.moveTo(hx + s * 0.08, hy - s * 0.02); c.lineTo(hx + s * 0.17, hy + s * 0.02 + peck * s * 0.03); c.lineTo(hx + s * 0.08, hy + s * 0.04); c.fill();
  if (L) { c.strokeStyle = "rgba(30,20,12,0.6)"; c.lineWidth = 1; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(-s * 0.15 + i * s * 0.08, -s * 0.58); c.quadraticCurveTo(-s * 0.05 + i * s * 0.08, -s * 0.48, -s * 0.18 + i * s * 0.08, -s * 0.38); c.stroke(); } c.fillStyle = p.ink; c.beginPath(); c.arc(hx + s * 0.03, hy - s * 0.02, Math.max(1, s * 0.02), 0, TAU); c.fill(); }
  c.restore();
}
/** sitting cat (side), headTurn -1..1 (+ = looking up-right, toward the estate), tail flick 0..1 */
function cat(c: C2, p: Pal, x: number, y: number, s: number, headTurn: number, flick: number, t: number) {
  const L = lit(p); c.fillStyle = pc(p, "#3a302a", "#04070e");
  c.fillStyle = shade(p, 0.4); c.beginPath(); c.ellipse(x, y + 1, s * 0.4, s * 0.06, 0, 0, TAU); c.fill();
  c.fillStyle = pc(p, "#4a3c30", "#04070e");
  c.beginPath(); c.moveTo(x - s * 0.28, y); c.quadraticCurveTo(x - s * 0.35, y - s * 0.55, x - s * 0.05, y - s * 0.75); c.quadraticCurveTo(x + s * 0.15, y - s * 0.7, x + s * 0.18, y - s * 0.45); c.quadraticCurveTo(x + s * 0.2, y - s * 0.1, x + s * 0.12, y); c.closePath(); c.fill();
  const hx = x + s * 0.02 + headTurn * s * 0.08, hy = y - s * 0.82 - headTurn * s * 0.03, br = 0.01 * s * Math.sin(t * 1.7);
  c.beginPath(); c.ellipse(hx, hy + br, s * 0.17, s * 0.15, headTurn * 0.25, 0, TAU); c.fill();
  for (const e of [-1, 1]) { const ex = hx + e * s * 0.1 + headTurn * s * 0.04; c.beginPath(); c.moveTo(ex - s * 0.06, hy - s * 0.08); c.lineTo(ex + e * s * 0.02, hy - s * 0.25); c.lineTo(ex + s * 0.06, hy - s * 0.07); c.fill(); }
  // tail curling round the feet, its tip flicking
  c.strokeStyle = c.fillStyle as string; c.lineWidth = s * 0.07; c.lineCap = "round"; c.beginPath(); c.moveTo(x - s * 0.25, y - s * 0.05); c.quadraticCurveTo(x - s * 0.55, y - s * 0.02, x - s * 0.55 + flick * s * 0.1, y - s * 0.25 - flick * s * 0.15); c.stroke();
  if (L) { c.strokeStyle = "rgba(240,230,210,0.55)"; c.lineWidth = 1; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(x - s * 0.2 + i * s * 0.07, y - s * 0.6); c.lineTo(x - s * 0.22 + i * s * 0.07, y - s * 0.4); c.stroke(); }
    c.fillStyle = "rgba(220,200,120,0.95)"; c.beginPath(); c.ellipse(hx + s * 0.06 + headTurn * s * 0.05, hy - s * 0.01, s * 0.025, s * 0.018, 0, 0, TAU); c.fill(); }
}
function vSky(k: C2, p: Pal) {
  const g = k.createLinearGradient(0, -200, 0, 760); g.addColorStop(0, pc(p, "#d8d2c0", "#16233c")); g.addColorStop(1, pc(p, "#efe8d6", "#24324e"));
  k.fillStyle = g; k.fillRect(-200, -200, 1480, 960);
  if (lit(p)) { k.strokeStyle = "rgba(60,48,30,0.12)"; k.lineWidth = 1.2; for (let y = -180; y < 300; y += 11) { k.beginPath(); k.moveTo(-200, y); k.lineTo(1280, y + 6); k.stroke(); } }
}
function cloud(c: C2, p: Pal, x: number, y: number, s: number, seed: number) {
  c.fillStyle = pc(p, "#fbf7ec", "#2c3a58");
  for (let i = 0; i < 7; i++) { const a = (i / 6 - 0.5) * 2.4, r = s * (0.28 + 0.16 * hash(seed + i)); c.beginPath(); c.arc(x + Math.sin(a) * s * 0.62, y - Math.cos(a) * s * 0.12 - r * 0.3, r, 0, TAU); c.fill(); }
  c.fillRect(x - s * 0.7, y - s * 0.12, s * 1.4, s * 0.14);
  if (lit(p)) { c.strokeStyle = "rgba(80,66,44,0.35)"; c.lineWidth = 1.2; c.beginPath(); c.moveTo(x - s * 0.7, y + s * 0.02); c.lineTo(x + s * 0.7, y + s * 0.02); c.stroke(); for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(x - s * 0.5 + i * s * 0.22, y - s * 0.02); c.lineTo(x - s * 0.4 + i * s * 0.22, y - s * 0.08); c.stroke(); } }
}
function vFar(k: C2, p: Pal) {
  const y = GK(9);
  for (let i = 0; i < 34; i++) sawit(k, p, -200 + i * 52 + 24 * hash(i), y + 4 * hash(i * 3), 90 + 40 * hash(i * 5), pc(p, "#a49a82", "#18243c"), { t: 0, seed: 300 + i, sway: 0 });
  // surau dome far left of the strip
  { const x = 230; k.fillStyle = pc(p, "#9a917a", "#16223a"); k.fillRect(x - 40, y - 46, 80, 46); k.beginPath(); k.ellipse(x, y - 46, 30, 34, 0, Math.PI, TAU); k.fill(); k.fillRect(x - 1.5, y - 96, 3, 18); k.fillRect(x + 54, y - 104, 12, 104); }
  k.fillStyle = pc(p, "#b9ae94", "#1a263e"); k.fillRect(-200, y, 1700, 30);
}
function vHouses(k: C2, p: Pal) {
  const y = GK(5), s = HS;
  // estate rows on the right part of the strip (behind), coconut/banana by the houses
  for (let r = 0; r < 2; r++) for (let i = 0; i < 9; i++) { const x = ESTATE0 + 120 + i * 140 + r * 70, yy = GK(6.5 + r * 2.5), hh = 5.2 * PXM / (6.5 + r * 2.5); sawit(k, p, x, yy, hh, pc(p, r ? "#7a7060" : "#5c5446", r ? "#0c1426" : "#09101e"), { t: 0, seed: 500 + i + r * 20, sway: 0, fruit: true }); }
  k.fillStyle = pc(p, "#a69a7c", "#121c30"); k.fillRect(-200, y - 4, 1900, GK(3) - y + 40);
  for (const H0 of HOUSES) rumah(k, p, H0.x, y, s, H0.seed);
  // kitchen annex with a shed roof + satellite dish on house 2
  { const x = HOUSES[1].x + 7 * s, w = 3 * s, top = y - 1.0 * s - 2.0 * s; k.fillStyle = pc(p, "#bfae8c", "#0e1628"); k.fillRect(x, top, w, 2.0 * s); k.fillStyle = shade(p, 0.5); k.fillRect(x, y - 1.0 * s, w, 1.0 * s);
    k.fillStyle = pc(p, "#9c968a", "#121a2e"); k.beginPath(); k.moveTo(x - 0.1 * s, top - 0.9 * s); k.lineTo(x + w + 0.4 * s, top + 0.1 * s); k.lineTo(x - 0.1 * s, top + 0.1 * s); k.closePath(); k.fill();
    if (lit(p)) { k.strokeStyle = p.ink; k.lineWidth = 2; k.stroke(); k.strokeRect(x, top, w, 2.0 * s); }
    k.fillStyle = pc(p, "#e0dccc", "#1e2a44"); k.beginPath(); k.ellipse(x + w * 0.7, top + 0.5 * s, 0.35 * s, 0.4 * s, -0.5, 0, TAU); k.fill(); if (lit(p)) { k.strokeStyle = p.ink; k.lineWidth = 1.5; k.stroke(); } }
  // TNB power poles (lines drawn live so birds can sit on them)
  for (const px of POLES) { k.fillStyle = pc(p, "#6a6458", "#0a1020"); k.fillRect(px - 0.12 * s, y - 9 * s, 0.24 * s, 9 * s); k.fillRect(px - 0.8 * s, y - 5.6 * s, 1.6 * s, 0.14 * s); k.fillStyle = shade(p, 0.4); k.fillRect(px + 0.12 * s, y - 9 * s, 0.06 * s, 9 * s);
    // street lamp on the pole
    k.strokeStyle = pc(p, "#6a6458", "#0a1020"); k.lineWidth = 0.1 * s; k.beginPath(); k.moveTo(px, y - 6.6 * s); k.quadraticCurveTo(px - 0.8 * s, y - 7.4 * s, px - 1.6 * s, y - 7.0 * s); k.stroke(); k.fillStyle = pc(p, "#d8d2c0", "#1a2238"); k.beginPath(); k.ellipse(px - 1.6 * s, y - 6.92 * s, 0.35 * s, 0.1 * s, 0, 0, TAU); k.fill(); }
  // big shade tree (pokok rambutan) over the houses: dark canopy keeps the top-left calm behind the header + labels
  { const tx = 600, cx = 330, cy = 250, L = lit(p);
    k.strokeStyle = pc(p, "#4a3c2c", "#060a14"); k.lineCap = "round";
    for (const [x1, y1, w] of [[tx, y - 1, 30], [tx - 20, 420, 22], [tx - 70, 330, 16], [tx + 40, 300, 12]] as [number, number, number][]) { k.lineWidth = w; k.beginPath(); k.moveTo(tx, y); k.quadraticCurveTo(tx - 10, (y + y1) / 2, x1, y1); k.stroke(); }
    k.lineWidth = 14; k.beginPath(); k.moveTo(tx - 20, 430); k.quadraticCurveTo(400, 380, 180, 330); k.stroke(); k.lineWidth = 10; k.beginPath(); k.moveTo(tx - 10, 380); k.quadraticCurveTo(760, 330, 880, 300); k.stroke();
    for (let i = 0; i < 70; i++) { const a = hash(i * 2.3) * TAU, r = Math.sqrt(hash(i * 5.1)), x = cx + Math.cos(a) * r * 560, yy = cy + Math.sin(a) * r * 190 + 20 * hash(i), R = 50 + 50 * hash(i * 7);
      k.fillStyle = pc(p, hash(i) > 0.5 ? "#4e5634" : "#5a6440", "#060c18"); k.beginPath(); k.arc(x, yy, R, 0, TAU); k.fill();
      if (L) { k.strokeStyle = "rgba(20,24,10,0.55)"; k.lineWidth = 1; for (let j = 0; j < 9; j++) { const lx = x + (hash(i * 13 + j) - 0.5) * R * 1.4, ly = yy + (hash(i * 17 + j) - 0.3) * R; k.beginPath(); k.moveTo(lx, ly); k.lineTo(lx + 7, ly + 4); k.stroke(); } } }
    // a few red rambutan clusters (muted) + sun flecks on the top of the crown
    for (let i = 0; i < 12; i++) { const x = cx - 380 + hash(i * 3.7) * 760, yy = cy + 60 + hash(i * 4.9) * 110; k.fillStyle = pc(p, "#8a4a36", "#0a1020"); for (let j = 0; j < 4; j++) { k.beginPath(); k.arc(x + (j % 2) * 8, yy + Math.floor(j / 2) * 8, 4.5, 0, TAU); k.fill(); } }
    if (L) for (let i = 0; i < 40; i++) { const x = cx - 500 + hash(i * 9.1) * 1000, yy = cy - 160 + hash(i * 6.3) * 90; k.fillStyle = "rgba(236,232,200,0.55)"; k.beginPath(); k.ellipse(x, yy, 9, 4, 0, 0, TAU); k.fill(); }
  }
  // fruit-collection platform by the estate edge, with bunches stacked
  { const x = ESTATE0 + 40; k.fillStyle = pc(p, "#8a7458", "#0b1222"); k.fillRect(x, y - 0.6 * s, 3.2 * s, 0.12 * s); for (let i = 0; i < 4; i++) k.fillRect(x + i * 1.0 * s, y - 0.6 * s, 0.1 * s, 0.6 * s); for (let i = 0; i < 6; i++) tandan(k, p, x + 0.4 * s + i * 0.48 * s, y - 0.6 * s, 0.55 * s, 600 + i); }
}
const POLES = [430, 1180, 1930].map((x) => x * 0.6);
function vYard(k: C2, p: Pal) {
  const y0 = GK(5) - 2, y1 = DRAIN - 10, L = lit(p);
  const g = k.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, pc(p, "#b2a684", "#121c30")); g.addColorStop(1, pc(p, "#a09370", "#0e1628")); k.fillStyle = g; k.fillRect(-200, y0, 2400, y1 - y0 + 30);
  // dirt paths to the houses, bougainvillea hedge, wood pile, oil-drum bin
  for (const H0 of HOUSES) { const hx = (H0.x + 3.5 * HS) * F.yard / F.house; k.fillStyle = pc(p, "#c8b48c", "#152036"); k.beginPath(); k.moveTo(hx - 30, y0 + 4); k.lineTo(hx + 30, y0 + 4); k.lineTo(hx + 90, y1 + 10); k.lineTo(hx - 40, y1 + 10); k.closePath(); k.fill(); }
  for (let i = 0; i < 300; i++) { const y = y0 + 6 + Math.pow(hash(i * 1.3), 0.8) * (y1 - y0), x = -180 + hash(i * 2.7) * 2350, sc = 0.5 + (y - y0) / (y1 - y0); tussock(k, x, y, 16 * sc, 5, (hash(i) - 0.5) * 0.2, i, pc(p, i % 3 ? "#8a8a5a" : "#7a7a4a", "#0c1626"), 1.4 * sc); }
  for (let i = 0; i < 9; i++) { const x = 80 + i * 70, y = y0 + 52; k.fillStyle = pc(p, "#6e7a48", "#0a1424"); k.beginPath(); k.ellipse(x, y - 22, 42, 26, 0, 0, TAU); k.fill();
    k.fillStyle = pc(p, "#e8d2d8", "#2a3050"); for (let j = 0; j < 9; j++) { k.beginPath(); k.arc(x + (hash(i * 9 + j) - 0.5) * 70, y - 26 + (hash(i * 3 + j) - 0.5) * 36, 3.5, 0, TAU); k.fill(); }
    if (L) { k.strokeStyle = p.ink; k.lineWidth = 1; k.beginPath(); k.ellipse(x, y - 22, 42, 26, 0, Math.PI, TAU); k.stroke(); } }
  { const x = 980, y = y0 + 60; for (let i = 0; i < 6; i++) { k.fillStyle = pc(p, "#8a6a48", "#0b1222"); k.fillRect(x + (i % 3) * 8, y - 12 - Math.floor(i / 3) * 12, 80, 11); if (L) { k.strokeStyle = p.ink; k.lineWidth = 1; k.strokeRect(x + (i % 3) * 8, y - 12 - Math.floor(i / 3) * 12, 80, 11); k.beginPath(); k.arc(x + 80 + (i % 3) * 8, y - 6.5 - Math.floor(i / 3) * 12, 5, 0, TAU); k.stroke(); } } }
  for (let i = 0; i < 90; i++) { const x = -150 + hash(i * 3.9) * 900, y = y0 + 4 + hash(i * 6.1) * 60; k.fillStyle = shade(p, 0.13); k.beginPath(); k.ellipse(x, y, 40 + 50 * hash(i), 8 + 6 * hash(i * 2), 0, 0, TAU); k.fill(); }
  kapcai(k, p, 1230, y0 + 70, 0.35 * PXM);
  // clothesline posts (the cloths sway live)
  k.strokeStyle = pc(p, "#6a5a44", "#0a1020"); k.lineWidth = 6; for (const px of CLOTHES) { k.beginPath(); k.moveTo(px, y0 + 70); k.lineTo(px, y0 + 70 - 1.9 * PXM * F.yard); k.stroke(); }
  // a letterbox on a post near the drain, a rubbish bin
  { const x = 1540, y = y1 + 8; k.fillStyle = pc(p, "#6a5a44", "#0a1020"); k.fillRect(x - 3, y - 80, 6, 80); k.fillStyle = pc(p, "#b0b8a8", "#16203a"); k.fillRect(x - 20, y - 104, 40, 28); if (L) { k.strokeStyle = p.ink; k.lineWidth = 1.5; k.strokeRect(x - 20, y - 104, 40, 28); k.fillStyle = p.ink; k.fillRect(x - 12, y - 94, 24, 3); } }
  { const x = 1700, y = y1 + 6; k.fillStyle = pc(p, "#5a6a5a", "#0c1626"); k.fillRect(x - 22, y - 58, 44, 58); if (L) { k.strokeStyle = p.ink; k.lineWidth = 1.5; k.strokeRect(x - 22, y - 58, 44, 58); for (let i = 1; i < 4; i++) { k.beginPath(); k.moveTo(x - 22, y - 58 + i * 14); k.lineTo(x + 22, y - 58 + i * 14); k.stroke(); } } }
}
const CLOTHES = [400, 640];
function vVerge(k: C2, p: Pal) {
  const L = lit(p), dTop = DRAIN - 12, dBot = DRAIN + 12;
  // verge grass up to the drain
  k.fillStyle = pc(p, "#9a8c66", "#0e1628"); k.fillRect(-200, dTop - 30, 3100, 34);
  for (let i = 0; i < 260; i++) tussock(k, -180 + hash(i * 3.3) * 3050, dTop - 2 + 4 * hash(i), 22 + 14 * hash(i * 7), 6, (hash(i * 9) - 0.5) * 0.3, 900 + i, pc(p, i % 2 ? "#7e7e4e" : "#6e7044", "#0b1424"), 1.8);
  // longkang: concrete U-drain with dark water
  k.fillStyle = pc(p, "#c4bcaa", "#18223a"); k.fillRect(-200, dTop, 3100, 6); k.fillRect(-200, dBot - 4, 3100, 7);
  k.fillStyle = pc(p, "#4a4a42", "#03060c"); k.fillRect(-200, dTop + 6, 3100, dBot - dTop - 10);
  if (L) { k.strokeStyle = p.ink; k.lineWidth = 1.5; k.beginPath(); k.moveTo(-200, dTop); k.lineTo(2900, dTop); k.moveTo(-200, dBot + 3); k.lineTo(2900, dBot + 3); k.stroke(); for (let x = -200; x < 2900; x += 160) { k.beginPath(); k.moveTo(x, dTop); k.lineTo(x, dTop + 6); k.moveTo(x + 40, dBot - 4); k.lineTo(x + 40, dBot + 3); k.stroke(); } }
  // slab bridges over the drain (titi) at the house paths
  for (const bx of [270, 900]) { k.fillStyle = pc(p, "#d4ccb8", "#1a2440"); k.fillRect(bx, dTop - 2, 120, dBot - dTop + 6); if (L) { k.strokeStyle = p.ink; k.lineWidth = 1.5; k.strokeRect(bx, dTop - 2, 120, dBot - dTop + 6); } }
  // laterite shoulder: red-brown, gravel dots, tyre ruts
  k.fillStyle = pc(p, "#b07a52", "#141c30"); k.fillRect(-200, dBot + 3, 3100, ROAD0 - dBot);
  if (L) for (let i = 0; i < 900; i++) { const x = -190 + hash(i * 1.7) * 3080, y = dBot + 5 + hash(i * 2.9) * (ROAD0 - dBot - 6); k.fillStyle = hash(i * 5) > 0.5 ? "rgba(60,30,14,0.6)" : "rgba(250,236,214,0.6)"; k.fillRect(x, y, 2 + 2 * hash(i), 1.5 + hash(i * 3)); }
  // weeds sprouting along the drain lip, a water hyacinth clump in the drain
  for (let i = 0; i < 40; i++) tussock(k, -150 + i * 75 + 30 * hash(i), dBot + 6, 16 + 10 * hash(i * 2), 5, 0.1, 1200 + i, pc(p, "#7a7a4a", "#0b1424"), 1.6);
  for (const hx of [620, 1820]) { k.fillStyle = pc(p, "#6e7a48", "#0a1424"); for (let j = 0; j < 5; j++) { k.beginPath(); k.ellipse(hx + j * 14, dTop + 10 - 6 * hash(j + hx), 9, 6, 0, 0, TAU); k.fill(); } }
}
function vRoad(k: C2, p: Pal) {
  const L = lit(p);
  k.fillStyle = pc(p, "#8e877a", "#121a2c"); k.fillRect(-200, ROAD0, 3500, ROAD1 - ROAD0);
  if (L) { // aggregate speckle, patches, cracks, faded edge line, tyre polish
    for (let i = 0; i < 1400; i++) { const x = -190 + hash(i * 1.37) * 3480, y = ROAD0 + 2 + hash(i * 2.11) * (ROAD1 - ROAD0 - 4); k.fillStyle = hash(i * 7) > 0.5 ? "rgba(40,34,26,0.55)" : "rgba(236,230,214,0.5)"; k.fillRect(x, y, 2, 1.5); }
    for (let i = 0; i < 9; i++) { const x = hash(i * 3.1) * 3200, y = ROAD0 + 20 + hash(i * 5.3) * 120, w = 80 + 140 * hash(i); const hh = 22 + 16 * hash(i * 2); k.fillStyle = "rgba(60,54,46,0.18)"; k.beginPath(); k.moveTo(x, y); k.lineTo(x + w, y + 3); k.lineTo(x + w - 8, y + hh); k.lineTo(x + 6, y + hh - 2); k.closePath(); k.fill(); k.strokeStyle = "rgba(20,14,10,0.3)"; k.lineWidth = 1; k.stroke(); }
    k.strokeStyle = "rgba(20,14,10,0.6)"; k.lineWidth = 1.2; for (let i = 0; i < 16; i++) { let x = hash(i * 9.1) * 3300, y = ROAD0 + 10 + hash(i * 4.3) * 150; k.beginPath(); k.moveTo(x, y); for (let j = 0; j < 5; j++) { x += 14 + 18 * hash(i + j); y += (hash(i * 2 + j) - 0.5) * 16; k.lineTo(x, y); } k.stroke(); }
    k.fillStyle = "rgba(246,242,230,0.55)"; for (let x = -200; x < 3300; x += 60) k.fillRect(x + 6 * hash(x), ROAD0 + 10, 50 - 30 * hash(x * 3), 5);
    k.fillStyle = "rgba(40,34,26,0.18)"; k.fillRect(-200, ROAD0 + 60, 3500, 20); k.fillRect(-200, ROAD0 + 128, 3500, 22);
  }
  k.fillStyle = pc(p, "#6e6658", "#0c1222"); k.fillRect(-200, ROAD0, 3500, 4); k.fillRect(-200, ROAD1 - 4, 3500, 6);
}
function vNear(k: C2, p: Pal) {
  const L = lit(p);
  const g = k.createLinearGradient(0, ROAD1, 0, 2000); g.addColorStop(0, pc(p, "#a69670", "#0e1628")); g.addColorStop(1, pc(p, "#857654", "#080c18")); k.fillStyle = g; k.fillRect(-200, ROAD1, 4200, 900);
  for (let i = 0; i < 420; i++) { const y = ROAD1 + 10 + Math.pow(hash(i * 1.9), 0.9) * 780, x = -190 + hash(i * 3.7) * 4180, sc = 0.6 + (y - ROAD1) / 500; tussock(k, x, y, 26 * sc, 6, (hash(i) - 0.5) * 0.3, 2000 + i, pc(p, i % 3 ? "#7e7a4c" : "#6a6a40", "#0a1222"), 2.2 * sc); }
  // wildflowers (kemunting / tahi ayam) as dotted heads
  for (let i = 0; i < 60; i++) { const x = -150 + hash(i * 6.1) * 4100, y = ROAD1 + 40 + hash(i * 8.3) * 600; k.strokeStyle = pc(p, "#6a6a40", "#0a1222"); k.lineWidth = 1.5; k.beginPath(); k.moveTo(x, y); k.lineTo(x + 3, y - 30); k.stroke(); k.fillStyle = pc(p, i % 2 ? "#f0e4cc" : "#e6c890", "#2a3456"); k.beginPath(); k.arc(x + 3, y - 32, 5, 0, TAU); k.fill(); if (L) { k.strokeStyle = p.ink; k.lineWidth = 0.8; k.stroke(); } }
  for (let i = 0; i < 380; i++) { const x = -200 + hash(i * 4.7) * 4200, y = ROAD1 + 50 + Math.pow(hash(i * 8.9), 0.7) * 820, r = 40 + 80 * hash(i * 1.3);
    k.fillStyle = shade(p, 0.06); k.beginPath(); k.ellipse(x, y, r * 1.8, r * 0.35, 0, 0, TAU); k.fill(); }
  for (let i = 0; i < 160; i++) { const x = -190 + hash(i * 7.3) * 4180, y = ROAD1 + 20 + hash(i * 5.9) * 760; k.save(); k.translate(x, y); k.rotate(hash(i) * TAU); k.scale(1, 0.4); k.fillStyle = pc(p, hash(i * 2) > 0.5 ? "#8e7550" : "#a08a5a", "#0b1120"); k.beginPath(); k.ellipse(0, 0, 10 + 8 * hash(i * 3), 4, 0, 0, TAU); k.fill(); k.restore(); }
  // a fallen coconut husk, a dry coconut frond, a pale stone
  { const x = 1250, y = ROAD1 + 120; k.fillStyle = pc(p, "#8a6a40", "#0b1222"); k.beginPath(); k.ellipse(x, y, 34, 26, 0.3, 0, TAU); k.fill(); if (L) { k.strokeStyle = p.ink; k.lineWidth = 1.5; k.stroke(); for (let i = 0; i < 5; i++) { k.beginPath(); k.moveTo(x - 25 + i * 10, y - 20); k.lineTo(x - 22 + i * 10, y + 20); k.stroke(); } } }
  deadFrond(k, p, 2300, ROAD1 + 90, 520, 0.05, 77, pc(p, "#9a8458", "#0b1220"));
  { const x = 3100, y = ROAD1 + 70; k.fillStyle = pc(p, "#cfc6b0", "#141c30"); k.beginPath(); k.ellipse(x, y, 30, 16, 0, 0, TAU); k.fill(); if (L) { k.strokeStyle = p.ink; k.lineWidth = 1.5; k.stroke(); } }
}
/** green kampung road sign on two posts */
function signboard(c: C2, p: Pal, x: number, y: number, s: number) {
  const L = lit(p), bw = 1.2 * s, bh = 0.48 * s, by = y - 1.05 * s - bh;
  c.fillStyle = shade(p, 0.45); c.fillRect(x - bw * 0.36 + 4, y - 2, 0.05 * s, 6); c.beginPath(); c.ellipse(x, y + 3, bw * 0.45, 0.04 * s, 0, 0, TAU); c.fill();
  c.fillStyle = pc(p, "#8c8a80", "#121a2e"); for (const px of [-0.36, 0.36]) c.fillRect(x + px * bw - 0.025 * s, by + bh * 0.5, 0.05 * s, y - by - bh * 0.5);
  if (L) { c.strokeStyle = p.ink; c.lineWidth = 1.5; for (const px of [-0.36, 0.36]) c.strokeRect(x + px * bw - 0.025 * s, by + bh, 0.05 * s, y - by - bh); }
  c.fillStyle = pc(p, "#4f7254", "#0e2030"); c.fillRect(x - bw / 2, by, bw, bh);
  c.strokeStyle = pc(p, "#f2ecdc", "#7890b4"); c.lineWidth = 3; c.strokeRect(x - bw / 2 + 6, by + 6, bw - 12, bh - 12);
  if (L) { c.strokeStyle = p.ink; c.lineWidth = 2.5; c.strokeRect(x - bw / 2, by, bw, bh);
    c.strokeStyle = "rgba(20,30,20,0.35)"; c.lineWidth = 1; for (let i = 0; i < 12; i++) { c.beginPath(); c.moveTo(x - bw / 2 + 4 + i * bw / 12, by + bh - 4); c.lineTo(x - bw / 2 + 14 + i * bw / 12, by + bh - 24); c.stroke(); } }
  c.fillStyle = pc(p, "#f6f0e0", "#8aa0c4"); c.textAlign = "center"; c.textBaseline = "middle";
  c.font = `bold ${Math.round(bh * 0.22)}px Arial, Helvetica, sans-serif`; c.fillText("KAMPUNG", x, by + bh * 0.3);
  c.font = `bold ${Math.round(bh * 0.3)}px Arial, Helvetica, sans-serif`; c.fillText("SERI BUNIAN", x, by + bh * 0.64);
  c.textAlign = "left"; c.textBaseline = "alphabetic";
}
/** the shared kampung set at noon. who: draw Nathiah walking? sc = 0..1 cloud-shadow dimming (empty shot) */
function kampung(c: C2, p: Pal, t: number, L: (d: number) => void, camX: number, who: boolean) {
  const br = breeze(t), lay = (d: number, f: number) => { L(d); c.translate(-camX * f, 0); };
  L(0.5); cached(c, p, "h4_v_sky", -200, -200, 1480, 960, 0.4, (k) => vSky(k, p));
  // cumulus drifting very slowly
  for (let i = 0; i < 4; i++) cloud(c, p, ((150 + i * 380 + t * 6 - camX * 0.03) % 1700) - 250, 90 + 70 * hash(i * 3) + i * 30, 120 + 60 * hash(i), 40 + i);
  lay(0.55, F.far); cached(c, p, "h4_v_far", -200, GK(9) - 260, 1700, 300, 0.6, (k) => vFar(k, p));
  veilV(c, p, GK(9) - 200, GK(9) + 40, 0, 0.35, true, -200 + camX * F.far, 1600);
  lay(0.7, F.house); cached(c, p, "h4_v_house", -200, -560, 1900, GK(3) - (-560) + 40, 0.75, (k) => vHouses(k, p));
  // live on the houses: coconut + banana crowns sway, curtain breathing in a louvre window, power lines with birds
  { const y = GK(5);
    coconut(c, p, HOUSES[0].x + 8.3 * HS, y, 9.5 * HS, 0.1, t, br, 11, pc(p, "#5a4e3c", "#070c18"));
    coconut(c, p, HOUSES[1].x - 1.2 * HS, y, 10.5 * HS, -0.08, t, br, 13, pc(p, "#5a4e3c", "#070c18"));
    coconut(c, p, ESTATE0 - 60, y, 9 * HS, 0.06, t, br, 17, pc(p, "#5a4e3c", "#070c18"));
    banana(c, p, HOUSES[0].x - 1.4 * HS, y, 3.6 * HS, t, br, 3); banana(c, p, HOUSES[1].x + 10.6 * HS, y, 3.2 * HS, t, br, 5);
    for (const H0 of HOUSES) { const X = H0.x + 7 * HS * 0.12, Y = y - 1.15 * HS - 2.6 * HS + 0.75 * HS, ww = 7 * HS * 0.17, wh = 1.1 * HS, sw = 3 * Math.sin(t * 0.8 + H0.seed) * br;
      c.fillStyle = pc(p, H0.seed === 1 ? "#d8b8a0" : "#c8c8a8", "#1a2440"); c.beginPath(); c.moveTo(X + 2, Y + 2); c.lineTo(X + ww * 0.45, Y + 2); c.quadraticCurveTo(X + ww * 0.32 + sw, Y + wh * 0.6, X + ww * 0.38 + sw * 1.6, Y + wh - 2); c.lineTo(X + 2, Y + wh - 2); c.closePath(); c.fill();
      if (lit(p)) { c.strokeStyle = "rgba(40,26,14,0.5)"; c.lineWidth = 1; for (let j = 1; j < 4; j++) { c.beginPath(); c.moveTo(X + j * ww * 0.1, Y + 3); c.lineTo(X + j * ww * 0.1 + sw * 0.4 * j / 3, Y + wh - 3); c.stroke(); } } }
    c.strokeStyle = pc(p, "#3a342a", "#060a14"); c.lineWidth = 1.6;
    for (let w = 0; w < 2; w++) { c.beginPath(); for (let i = 0; i < POLES.length - 1; i++) { const a = POLES[i], b = POLES[i + 1], ya = y - (5.6 - w * 0.0) * HS - w * 6; c.moveTo(a - 0.7 * HS + w * 1.4 * HS, ya); c.quadraticCurveTo((a + b) / 2, ya + 34 + 6 * Math.sin(t * 0.4 + w), b - 0.7 * HS + w * 1.4 * HS, ya); } c.stroke(); }
    for (let i = 0; i < 5; i++) { const a = POLES[0], b = POLES[1], q = 0.25 + i * 0.1, x = lerp(a - 0.7 * HS, b - 0.7 * HS, q), yy = y - 5.6 * HS + 34 * 2 * q * (1 - q) * 2 * 0.5 + 0.5 * 34 * 4 * q * (1 - q) * 0.5;
      const hop = Math.pow(Math.max(0, Math.sin(t * 0.7 + i * 2.3)), 20) * 5; c.fillStyle = pc(p, "#2e2a24", "#04070e"); c.beginPath(); c.ellipse(x, yy - 6 - hop, 4, 6, 0.2, 0, TAU); c.fill(); c.beginPath(); c.arc(x + 2, yy - 13 - hop, 3, 0, TAU); c.fill(); c.fillRect(x - 5, yy - 3 - hop, 2, 6); } }
  veilV(c, p, GK(5) - 600, GK(5) + 10, 0.0, 0.18, true, -200 + camX * F.house, 1900);
  lay(0.8, F.yard); cached(c, p, "h4_v_yard", -200, GK(5) - 220, 2400, DRAIN - GK(5) + 240, 0.75, (k) => vYard(k, p));
  // clothesline with batik cloths, a sarong and a towel swaying (hard shadows under them)
  { const y0 = GK(5) - 2 + 70, top = y0 - 1.9 * PXM * F.yard, a = CLOTHES[0], b = CLOTHES[1];
    c.strokeStyle = pc(p, "#3a342a", "#060a14"); c.lineWidth = 1.4; c.beginPath(); c.moveTo(a, top + 4); c.quadraticCurveTo((a + b) / 2, top + 16, b, top + 4); c.stroke();
    for (let i = 0; i < 4; i++) { const x0 = a + 20 + i * 52, w = 40 + 6 * (i % 2), h = [70, 52, 80, 40][i], sw = (5 + 3 * i) * Math.sin(t * 0.9 + i * 1.3) * br, yy = top + 8 + 8 * Math.sin(((x0 - a) / (b - a)) * Math.PI);
      c.fillStyle = pc(p, ["#c8a070", "#e0d8c4", "#9a6a5a", "#d8d0b0"][i], "#1a2440"); c.beginPath(); c.moveTo(x0, yy); c.lineTo(x0 + w, yy); c.lineTo(x0 + w + sw, yy + h); c.lineTo(x0 + sw * 0.8, yy + h + 3 * Math.sin(t + i)); c.closePath(); c.fill();
      if (lit(p)) { c.strokeStyle = p.ink; c.lineWidth = 1.2; c.stroke(); if (i !== 1) { c.lineWidth = 0.8; for (let j = 1; j < 4; j++) { c.beginPath(); c.moveTo(x0 + (j * w) / 4, yy + 2); c.lineTo(x0 + (j * w) / 4 + sw * 0.8, yy + h - 2); c.stroke(); } } }
      c.fillStyle = shade(p, 0.25); c.fillRect(x0 + sw * 0.3, y0 - 4, w, 6); } }
  // butterflies over the hedge, a dragonfly hovering (eased figure-8)
  for (let i = 0; i < 2; i++) { const x = 200 + i * 260 + 40 * Math.sin(t * 0.5 + i * 3), y = GK(5) + 10 + 20 * Math.sin(t * 0.7 + i), fl = Math.abs(Math.sin(t * 7 + i)); c.fillStyle = pc(p, i ? "#f0e0b0" : "#e8d8d0", "#2a3456"); c.beginPath(); c.ellipse(x - 5 * fl, y, 5 * fl + 1, 7, -0.4, 0, TAU); c.ellipse(x + 5 * fl, y, 5 * fl + 1, 7, 0.4, 0, TAU); c.fill(); }
  { const x = 1450 + 30 * Math.sin(t * 0.4), y = DRAIN - 60 + 10 * Math.sin(t * 0.8); c.strokeStyle = pc(p, "#3a2a1a", "#060a14"); c.lineWidth = 2; c.beginPath(); c.moveTo(x - 14, y); c.lineTo(x + 10, y); c.stroke(); c.fillStyle = pc(p, "rgba(240,236,222,0.6)", "rgba(120,140,180,0.3)"); c.beginPath(); c.ellipse(x - 2, y - 5, 10, 3, -0.3 + 0.3 * Math.sin(t * 40), 0, TAU); c.ellipse(x - 2, y + 4, 10, 3, 0.3, 0, TAU); c.fill(); }
  lay(0.9, F.verge); cached(c, p, "h4_v_verge", -200, DRAIN - 60, 3100, ROAD0 - DRAIN + 70, 0.8, (k) => vVerge(k, p));
  // drain water glints drifting, the road sign, chickens on the shoulder, the cat on the drain lip
  for (let i = 0; i < 22; i++) { const x = -150 + i * 130 + ((t * 14 + i * 37) % 130), tw = 0.5 + 0.5 * Math.sin(t * 1.4 + i * 2.1); c.fillStyle = pc(p, `rgba(255,252,240,${0.35 + 0.5 * tw})`, `rgba(140,160,200,${0.2 + 0.3 * tw})`); c.fillRect(x, DRAIN - 1, 14 + 10 * tw, 2); }
  signboard(c, p, SIGN.x, SIGN.y, SIGN.s);
  const catX = 1080 + 0.5 * CAMX_END * F.verge, catY = DRAIN + 12;
  { const turnHer = who ? clamp((herX(t) - camX - (catX - camX * F.verge)) / 500, -1, 1) * 0.6 : 0, look = who ? turnHer : settle(t, EA + 0.1, EA + 1.2, 0, 1, 0.06);
    cat(c, p, catX, catY, 0.42 * PXM / 1.45, look, Math.pow(Math.max(0, Math.sin(t * 1.3)), 6), t); }
  if (who) {
    const ch: [number, number, number, number][] = [[620, 1, 0, 0], [760, -1, 1.3, 1], [1650, 1, 2.1, 0]];
    for (const [x0, d, ph, ro] of ch) { const wx = x0 + 18 * Math.sin(t * 0.25 + ph), peck = Math.pow(Math.max(0, Math.sin(t * 1.4 + ph)), 6); chicken(c, p, wx, SHOULDER + 10 + ro * 6, 0.4 * PXM / 1.33, d, peck, ro === 1); }
    // two chicks following the hen
    for (let i = 0; i < 2; i++) { const x = 600 - 40 - i * 26 + 10 * Math.sin(t * 0.9 + i), y = SHOULDER + 14; c.fillStyle = pc(p, "#e0c890", "#16203a"); c.beginPath(); c.ellipse(x, y - 9, 9, 7, 0, 0, TAU); c.fill(); c.beginPath(); c.arc(x + 7, y - 16, 5, 0, TAU); c.fill(); }
  }
  lay(1, F.road); cached(c, p, "h4_v_road", -200, ROAD0 - 4, 3500, ROAD1 - ROAD0 + 12, 1, (k) => vRoad(k, p));
  // a heat shimmer of pale specks + leaves skittering slowly across the road in the breeze
  for (let i = 0; i < 4; i++) { const x = 200 + i * 700 + ((t * (14 + 6 * i)) % 300), y = ROAD0 + 40 + i * 30; c.save(); c.translate(x, y); c.rotate(t * 0.8 + i); c.fillStyle = pc(p, "#8a6a44", "#0b1222"); c.beginPath(); c.ellipse(0, 0, 8, 3.5, 0, 0, TAU); c.fill(); c.restore(); }
  if (who) {
    const x = herX(t), ph = vPh(t), pose = { dir: 1 as const, walk: ph, stride: STRIDE, idle: { t, seed: 3, amount: 0.3 } };
    // hard noon shadow: short, pooled under her, thrown slightly right (sun high, a little left)
    c.fillStyle = shade(p, 0.45); c.beginPath(); c.ellipse(x + 10, FEET + 3, 0.1 * NH, 0.016 * NH, 0, 0, TAU); c.fill();
    c.save(); c.translate(x, FEET); c.transform(1, 0, -0.14, 0.09, 0, 0); nenek(c, p, 0, 0, NH, shade(p, 0.5), pose, { t, seed: 3 }); c.restore();
    nenek(c, p, x, FEET, NH, p.fig, pose, { t, seed: 3 });
  }
  lay(1.3, F.near); cached(c, p, "h4_v_near", -200, ROAD1 - 6, 4200, 2000 - ROAD1 + 10, 0.5, (k) => vNear(k, p));
  for (let i = 0; i < 10; i++) { const x = -100 + i * 420 + 90 * hash(i), y = ROAD1 + 60 + 300 * hash(i * 3); tussock(c, x, y, 70 + 30 * hash(i * 5), 10, 0.12 * Math.sin(t * 0.9 + i) * br, 3000 + i, pc(p, "#7a7848", "#0a1222"), 3); }
  // foreground: blurred grass at the bottom corners, a coconut frond tip dipping in at the top-right
  fg(c, p, L, () => {
    tussock(c, -10, 1990, 330, 16, 0.1 * Math.sin(t * 0.8) * br, 700, p.fig, 8); tussock(c, 1110, 2000, 280, 14, 0.12 * Math.sin(t * 0.7 + 1) * br, 710, p.fig, 8);
    const sw = 12 * Math.sin(t * 0.5) * br; c.lineWidth = 6; c.beginPath(); c.moveTo(1240, 40); c.quadraticCurveTo(1120, 40 + sw * 0.4, 1010 + sw, 110 + sw * 0.3); c.stroke();
    for (let i = 1; i < 16; i++) { const q = i / 16, bx = lerp(1235, 1015 + sw, q), by = lerp(40, 108 + sw * 0.3, q * q); c.lineWidth = 3.5; c.beginPath(); c.moveTo(bx, by); c.quadraticCurveTo(bx - 8, by + 40, bx - 18 + sw * 0.2, by + 85 * (1 - q * 0.4)); c.stroke(); } }, 8);
}
const vLights = (dim: number): Light[] => [
  { k: "spot", x: 420, y: -200, r: 2300, i: 0.5 * dim, col: NOON },
  { k: "spot", x: 540, y: 1000, r: 900, i: 0.12 * dim, col: NOON },
];
function villageShot(): Shot {
  return {
    name: "village", a: VA, b: VB,
    draw: (c, p, u, t, L) => kampung(c, p, t, L, camXv(t), true),
    lights: () => vLights(1), amb: () => 0.62,
    cam: (u, t) => ({ z: move(t, VA, VB, 1.06, 1.08), cx: 540, cy: 950, rot: 0 }),
  };
}
function emptyShot(): Shot {
  const dim = (t: number) => 1 - 0.22 * move(t, EA + 0.2, EB, 0, 1); // a cloud shadow slides over: calm, a little colder
  return {
    name: "empty", a: EA, b: EB,
    draw: (c, p, u, t, L) => kampung(c, p, t, L, CAMX_END, false),
    lights: (u, t) => vLights(dim(t)), amb: (u, t) => 0.62 * (0.85 + 0.15 * dim(t)),
    cam: (u, t) => ({ z: move(t, EA, EB + 0.4, 1.08, 1.12), cx: move(t, EA, EB + 0.4, 540, 600), cy: move(t, EA, EB + 0.4, 950, 905), rot: 0 }),
  };
}
void win;

export const SHOTS_A: Shot[] = [hookShot(), titleShot(), villageShot(), emptyShot()];
