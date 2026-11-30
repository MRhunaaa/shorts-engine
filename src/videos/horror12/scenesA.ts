// Horror12 "Kari Ayam" (Tinta Suluh 09), shots A: hook, place, kebun, gelap, search. QUALITY v2 + playbook (moving frame 0, loop ending).
// Every time comes from timeline.json via types.ts (CUE / SHOT_RANGE / walkPhase / cricketsOn / mist). Two passes (dark navy / lit woodcut
// paper) multiplied by the light map; static detail cached ONCE per pass (p.mode) in offscreen canvases, only living details per frame.
// People from ./cast (rig v4) sized with sizeFor; oil palms = horror4 cast sawit() (sprite-cached). The man and the woman are NEVER drawn.
// LOOP: drawCurryTable() + HOOK_CAM0 + hookLights() + HOOK_AMB are exported so the B agent's "question" shot ends on the identical frame 0.
import { C2, Pal } from "../horror1/paint";
import { Shot, Light, Cam, RGB, SHOT_RANGE, CUE, DUSK, NOON, TORCH, MOON, BEACON, SUNRISE, CLOUD, move, settle, walkPhase, cricketsOn, mist, breeze, flick } from "./types";
import { lit, fg, fogBand, hash, clamp, lerp, cuts } from "./kit";
import { makcik, penduduk, penyelamat, kariTable, sizeFor, walkDistance, footPlant } from "./cast";
import type { SidePose, Joints } from "./cast";
import { sawit } from "../horror4/cast";

const TAU = Math.PI * 2;
type P2 = [number, number];
const pc = (p: Pal, l: string, d: string) => (lit(p) ? l : d);
const shade = (p: Pal, a = 0.42) => (lit(p) ? `rgba(26,16,10,${a})` : `rgba(0,0,0,${a * 0.9})`);
const sst = (a: number, b: number, x: number) => { const q = clamp((x - a) / (b - a)); return q * q * (3 - 2 * q); };
const pos = (x: number) => Math.max(0, x);

// palette (lit paper woodcut / dark navy)
const LEAF = (p: Pal) => pc(p, "#5e7040", "#0a1424"), LEAF2 = (p: Pal) => pc(p, "#46582c", "#08111f"), LEAF3 = (p: Pal) => pc(p, "#86965a", "#0e1a2c");
const SOIL = (p: Pal) => pc(p, "#8a6a48", "#0a0e1c"), SOIL2 = (p: Pal) => pc(p, "#a07c56", "#0d1222");
const LAT = (p: Pal) => pc(p, "#b8643e", "#1e1426"), LAT2 = (p: Pal) => pc(p, "#94482c", "#160f1c");
const WOOD = (p: Pal) => pc(p, "#9a7a54", "#0f1626"), WOOD2 = (p: Pal) => pc(p, "#76593a", "#0b111f"), WOOD3 = (p: Pal) => pc(p, "#b8986a", "#141c30");
const ZINC = (p: Pal) => pc(p, "#a8a69a", "#18223a"), RUST = (p: Pal) => pc(p, "#9a5a34", "#1a1426"), WATER = (p: Pal) => pc(p, "#7c8a86", "#101c34");
const ENAMEL = (p: Pal) => pc(p, "#f3efe4", "#323c5a"), BLUE = (p: Pal) => pc(p, "#2c5a9a", "#16203e");
const RICE = (p: Pal) => pc(p, "#fbf7ea", "#3e4868"), CURRY = (p: Pal) => pc(p, "#c4621e", "#2c1a22"), CURRY2 = (p: Pal) => pc(p, "#94400f", "#1c1018");
const ALU = (p: Pal) => pc(p, "#b9b8ae", "#222c46"), ALU2 = (p: Pal) => pc(p, "#8c8a80", "#161e34");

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
/** bat (bat=true) or bird in flight: flap 0..1 */
function flyer(c: C2, x: number, y: number, s: number, flap: number, fill: string, bat = false) {
  c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, s * 0.22, s * 0.11, 0, 0, TAU); c.fill(); const up = (flap - 0.5) * s * 0.9;
  for (const sd of [-1, 1]) { c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + sd * s * 0.5, y - up - s * 0.1, x + sd * s, y - up * 0.6);
    if (bat) { c.lineTo(x + sd * s * 0.8, y - up * 0.3 + s * 0.1); c.lineTo(x + sd * s * 0.6, y - up * 0.4 + s * 0.04); c.lineTo(x + sd * s * 0.42, y - up * 0.2 + s * 0.12); }
    c.quadraticCurveTo(x + sd * s * 0.3, y + s * 0.05, x, y + s * 0.05); c.fill(); }
}
/** moth: wings spread by `open` (0 folded tent .. 1 flat open) */
function moth(c: C2, p: Pal, x: number, y: number, s: number, open: number, rot = 0) {
  c.save(); c.translate(x, y); c.rotate(rot); const wv = s * (0.35 + 0.65 * open);
  c.fillStyle = pc(p, "#8a7458", "#121a2e");
  c.beginPath(); c.ellipse(-wv * 0.5, -s * 0.05, wv * 0.6, s * 0.4, 0.55, 0, TAU); c.ellipse(wv * 0.5, -s * 0.05, wv * 0.6, s * 0.4, -0.55, 0, TAU); c.fill();
  c.fillStyle = pc(p, "#6a5640", "#0c1222"); c.beginPath(); c.ellipse(-wv * 0.4, s * 0.25, wv * 0.36, s * 0.22, 0.3, 0, TAU); c.ellipse(wv * 0.4, s * 0.25, wv * 0.36, s * 0.22, -0.3, 0, TAU); c.fill();
  if (lit(p) && s > 10) { c.fillStyle = "rgba(40,26,14,0.65)"; c.beginPath(); c.arc(-wv * 0.55, -s * 0.08, s * 0.08, 0, TAU); c.arc(wv * 0.55, -s * 0.08, s * 0.08, 0, TAU); c.fill(); }
  c.fillStyle = pc(p, "#3a2a1a", "#080c18"); c.beginPath(); c.ellipse(0, 0, s * 0.1, s * 0.45, 0, 0, TAU); c.fill();
  c.strokeStyle = c.fillStyle as string; c.lineWidth = Math.max(0.6, s * 0.03); c.beginPath(); c.moveTo(0, -s * 0.4); c.quadraticCurveTo(-s * 0.2, -s * 0.7, -s * 0.3, -s * 0.75); c.moveTo(0, -s * 0.4); c.quadraticCurveTo(s * 0.2, -s * 0.7, s * 0.3, -s * 0.75); c.stroke();
  c.restore();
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
/** pucuk paku: young fern shoot with a curled fiddlehead tip */
function fiddlehead(c: C2, p: Pal, x: number, y: number, h: number, lean: number, sway = 0) {
  const tx = x + lean * h + sway, ty = y - h, r = h * 0.09;
  c.strokeStyle = pc(p, "#7e9a46", "#0e1a2c"); c.lineWidth = Math.max(1, h * 0.035); c.lineCap = "round";
  c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + lean * h * 0.2, y - h * 0.6, tx, ty + r); c.stroke();
  c.beginPath(); for (let i = 0; i <= 20; i++) { const a = Math.PI * 0.5 + (i / 20) * TAU * 1.3, rr = r * (1 - i / 26); const qx = tx + Math.cos(a) * rr * Math.sign(lean || 1), qy = ty + Math.sin(a) * rr; i ? c.lineTo(qx, qy) : c.moveTo(qx, qy); } c.stroke();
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
function web(c: C2, p: Pal, x: number, y: number, r: number, t: number, seed: number, a0 = 0, a1 = TAU) {
  c.save(); c.translate(x, y); c.strokeStyle = pc(p, "rgba(240,236,220,0.5)", "rgba(120,140,180,0.32)"); c.lineWidth = 0.8; c.beginPath();
  const n = 10, sw = 1.5 * Math.sin(t * 0.7 + seed); for (let i = 0; i <= n; i++) { const a = a0 + (i / n) * (a1 - a0); c.moveTo(sw, 0); c.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
  for (let k = 1; k < 7; k++) { const rr = (k / 7) * r; for (let i = 0; i <= n; i++) { const a = a0 + (i / n) * (a1 - a0); const qx = Math.cos(a) * rr + sw * (1 - k / 7), qy = Math.sin(a) * rr + 2 * k / 7; if (i === 0) c.moveTo(qx, qy); else c.lineTo(qx, qy); } }
  c.stroke(); c.restore();
}
function deadFrond(c: C2, p: Pal, x: number, y: number, s: number, ang: number, seed: number, fill?: string) {
  c.save(); c.translate(x, y); c.rotate(ang); const col = fill ?? pc(p, "#8f7a58", "#0b1220");
  c.strokeStyle = col; c.lineWidth = clamp(s * 0.016, 1.2, 7); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(s * 0.5, -s * 0.06, s, s * 0.02); c.stroke();
  c.lineWidth = clamp(s * 0.004, 0.7, 2.6); c.beginPath();
  for (let i = 1; i < 26; i++) { const q = i / 26, bx = q * s, by = -s * 0.06 * 4 * q * (1 - q) + s * 0.02 * q * q, L = s * 0.16 * (1 - Math.abs(q - 0.45)) * (0.7 + 0.5 * hash(seed + i));
    for (const sd of [-1, 1]) { const a = sd * (0.9 + 0.4 * hash(seed * 2 + i + sd)); c.moveTo(bx, by); c.quadraticCurveTo(bx + L * 0.3, by + sd * L * 0.2, bx + Math.cos(a) * L * 0.6 + L * 0.3, by + Math.sin(Math.abs(a)) * L * 0.55 * (sd > 0 ? 1 : 0.35)); } }
  c.stroke(); c.lineWidth = clamp(s * 0.02, 1, 9); c.beginPath(); c.moveTo(-s * 0.12, s * 0.01); c.lineTo(0, 0); c.stroke();
  c.restore();
}
function fruitlets(c: C2, p: Pal, x0: number, x1: number, y0: number, y1: number, n: number, seed: number, s0: number) {
  for (let i = 0; i < n; i++) { const q = hash(seed + i * 2.3), x = x0 + hash(seed * 5 + i * 1.3) * (x1 - x0), y = y0 + q * (y1 - y0), r = s0 * (0.7 + 0.6 * hash(i * 3.1 + seed));
    c.fillStyle = pc(p, hash(i * 9 + seed) > 0.4 ? "#8a3f1e" : "#3a2418", "#0e1526"); c.beginPath(); c.ellipse(x, y, r, r * 0.72, hash(i) * 3, 0, TAU); c.fill();
    if (lit(p) && r > 2.2) { c.fillStyle = "rgba(250,236,210,0.8)"; c.beginPath(); c.arc(x - r * 0.3, y - r * 0.3, r * 0.22, 0, TAU); c.fill(); } }
}
/** oil-palm fruit bunch (tandan) on the ground */
function tandan(c: C2, p: Pal, x: number, y: number, s: number, seed: number) {
  c.fillStyle = shade(p, 0.4); c.beginPath(); c.ellipse(x, y + s * 0.05, s * 0.6, s * 0.12, 0, 0, TAU); c.fill();
  c.fillStyle = pc(p, "#5a2a18", "#0b1222"); c.beginPath(); c.ellipse(x, y - s * 0.38, s * 0.5, s * 0.42, 0.1, 0, TAU); c.fill();
  c.fillStyle = pc(p, "#a4481e", "#111a2e");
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
  c.beginPath(); c.moveTo(x - w * 0.75, y1 + 8); c.quadraticCurveTo(x - w * 0.5, y1 - w * 0.25, x - w * 0.45, y1 - w * 0.5); c.lineTo(x + w * 0.45, y1 - w * 0.5); c.quadraticCurveTo(x + w * 0.5, y1 - w * 0.25, x + w * 0.8, y1 + 8); c.closePath(); c.fill();
  const rowH = w * 0.34; let r = 0;
  for (let yy = y1 - w * 0.6; yy > y0; yy -= rowH, r++) {
    for (let j = 0; j < 4; j++) {
      const q = (j + (r % 2) * 0.5) / 3.5 - 0.5, bx = x + q * w * 0.95, bw = w * 0.2 * (1 - Math.abs(q) * 0.7), bh = rowH * 1.05;
      if (Math.abs(q) > 0.56) continue;
      c.fillStyle = pc(p, "#8a7250", "#0a1020");
      c.beginPath(); c.moveTo(bx - bw, yy); c.quadraticCurveTo(bx - bw * 0.6, yy - bh * 0.7, bx - bw * 0.15 + q * bw, yy - bh); c.lineTo(bx + bw * 0.15 + q * bw, yy - bh); c.quadraticCurveTo(bx + bw * 0.6, yy - bh * 0.7, bx + bw, yy); c.closePath(); c.fill();
      if (L) { c.strokeStyle = p.ink; c.lineWidth = 1.6; c.stroke(); c.lineWidth = 0.9; c.globalAlpha = 0.6;
        for (let k = 1; k < 4; k++) { c.beginPath(); c.moveTo(bx - bw + k * bw * 0.5, yy - 2); c.lineTo(bx - bw * 0.4 + k * bw * 0.3 + q * bw, yy - bh * 0.85); c.stroke(); } c.globalAlpha = 1;
        c.strokeStyle = "rgba(14,8,5,0.75)"; c.lineWidth = 3; c.beginPath(); c.moveTo(bx - bw * 0.8, yy - 3); c.quadraticCurveTo(bx, yy + bh * 0.12, bx + bw * 0.8, yy - 3); c.stroke(); }
      const h1 = hash(seed + r * 7.1 + j * 1.7);
      if (h1 > 0.74) fern(c, p, bx, yy - bh * 0.15, w * (0.35 + 0.3 * hash(h1 * 9)), -1.2 + (q + 0.5) * 1.4, 0, pc(p, "#5f6a40", "#0d1828"), 1.4);
      else if (h1 > 0.55) { c.fillStyle = pc(p, "#7f8058", "#132036"); for (let m = 0; m < 5; m++) { c.beginPath(); c.arc(bx + (hash(h1 + m) - 0.5) * bw * 1.4, yy - bh * 0.15 - hash(h1 * 3 + m) * 6, 2 + 3 * hash(m + h1), 0, TAU); c.fill(); } }
    }
  }
  if (L) { c.strokeStyle = p.ink; c.lineWidth = 3; c.beginPath(); c.moveTo(x - w * 0.5, y0); c.lineTo(x - w * 0.5, y1); c.moveTo(x + w * 0.5, y0); c.lineTo(x + w * 0.5, y1); c.stroke(); }
}
function frog(c: C2, p: Pal, x: number, y: number, s: number, throat: number, dir = 1) {
  c.save(); c.translate(x, y); c.scale(dir, 1); c.fillStyle = pc(p, "#4c5434", "#070c18");
  c.beginPath(); c.ellipse(0, -s * 0.35, s * 0.55, s * 0.32, -0.25, 0, TAU); c.fill(); c.beginPath(); c.ellipse(s * 0.42, -s * 0.55, s * 0.22, s * 0.18, 0, 0, TAU); c.fill();
  c.beginPath(); c.ellipse(-s * 0.25, -s * 0.1, s * 0.3, s * 0.12, 0.3, 0, TAU); c.fill();
  c.fillStyle = pc(p, "#d8cfa8", "#2a3a58"); c.beginPath(); c.ellipse(s * 0.5, -s * 0.38, s * 0.12 * (0.5 + throat), s * 0.1 * (0.5 + throat), 0, 0, TAU); c.fill();
  c.fillStyle = pc(p, "#f4ecd8", "#6a7ca0"); c.beginPath(); c.arc(s * 0.48, -s * 0.68, s * 0.05, 0, TAU); c.fill(); c.restore();
}
function butterfly(c: C2, x: number, y: number, s: number, t: number, col: string) {
  const f = Math.abs(Math.sin(t * 9)); c.fillStyle = col;
  for (const sd of [-1, 1]) { c.beginPath(); c.ellipse(x + sd * s * 0.5 * f, y - s * 0.2, s * 0.5 * f + 1, s * 0.45, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(x + sd * s * 0.35 * f, y + s * 0.25, s * 0.3 * f + 1, s * 0.3, 0, 0, TAU); c.fill(); }
}
function dragonfly(c: C2, p: Pal, x: number, y: number, s: number, t: number) {
  c.save(); c.translate(x, y); c.strokeStyle = pc(p, "#3a5a6a", "#0a1020"); c.lineWidth = s * 0.08; c.beginPath(); c.moveTo(-s, 0); c.lineTo(s * 0.3, 0); c.stroke();
  c.fillStyle = pc(p, "rgba(230,240,250,0.55)", "rgba(120,150,200,0.35)"); const f = 0.3 + 0.7 * Math.abs(Math.sin(t * 40));
  for (const sd of [-1, 1]) { c.beginPath(); c.ellipse(0, sd * s * 0.35 * f, s * 0.12, s * 0.4 * f, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(-s * 0.2, sd * s * 0.3 * f, s * 0.1, s * 0.35 * f, 0, 0, TAU); c.fill(); }
  c.restore();
}
function firefly(c: C2, x: number, y: number, a: number) { glowDot(c, x, y, 14, a * 0.8, "214,255,160"); c.fillStyle = `rgba(235,255,190,${clamp(a)})`; c.beginPath(); c.arc(x, y, 1.8, 0, TAU); c.fill(); }
function chicken(c: C2, p: Pal, x: number, y: number, s: number, t: number, seed: number, dir = 1) {
  const peck = Math.pow(pos(Math.sin(t * 1.6 + seed * 2)), 8);
  c.save(); c.translate(x, y); c.scale(dir, 1); c.fillStyle = pc(p, hash(seed) > 0.5 ? "#8a4a2a" : "#e8e0cc", "#0a0e1a");
  c.beginPath(); c.ellipse(0, -s * 0.45, s * 0.42, s * 0.3, -0.15, 0, TAU); c.fill();
  c.beginPath(); c.moveTo(-s * 0.35, -s * 0.55); c.quadraticCurveTo(-s * 0.7, -s * 1.0, -s * 0.55, -s * 0.4); c.fill();
  const hx = s * 0.38, hy = -s * (0.75 - 0.5 * peck); c.beginPath(); c.arc(hx + s * 0.12 * peck, hy, s * 0.15, 0, TAU); c.fill();
  c.fillStyle = pc(p, "#c42a1a", "#2a1020"); c.beginPath(); c.arc(hx + s * 0.1 * peck, hy - s * 0.15, s * 0.07, 0, TAU); c.fill();
  c.strokeStyle = pc(p, "#c08a30", "#0a0e1a"); c.lineWidth = Math.max(1, s * 0.05); c.beginPath(); c.moveTo(-s * 0.05, -s * 0.2); c.lineTo(-s * 0.08, 0); c.moveTo(s * 0.1, -s * 0.2); c.lineTo(s * 0.12, 0); c.stroke();
  c.restore();
}
function coconut(k: C2, p: Pal, x: number, yb: number, h: number, lean: number, seed: number, sway = 0, fill?: string) {
  const top: P2 = [x + lean * h, yb - h], mid: P2 = [x + lean * h * 0.15, yb - h * 0.55];
  k.strokeStyle = fill ?? pc(p, "#7a6a52", "#0b1222"); k.lineWidth = h * 0.04; k.lineCap = "round"; k.beginPath(); k.moveTo(x, yb); k.quadraticCurveTo(mid[0], mid[1], top[0], top[1]); k.stroke();
  for (let i = 0; i < 10; i++) {
    const a0 = -Math.PI / 2 + (i - 4.5) * 0.36 + (hash(seed + i) - 0.5) * 0.2, L = h * (0.32 + 0.1 * hash(seed + i * 2)), sw = sway * (0.06 + 0.04 * hash(seed + i * 3)) * Math.sin(seed + i);
    const droop = 0.9 + 0.5 * Math.abs(Math.cos(a0)), ex = top[0] + Math.cos(a0 + sw) * L, ey = top[1] + Math.sin(a0) * L * 0.4 + L * droop * 0.55, cx = top[0] + Math.cos(a0 + sw) * L * 0.55, cy = top[1] + Math.sin(a0) * L * 0.55 - L * 0.12;
    k.strokeStyle = fill ?? (i % 2 ? LEAF(p) : LEAF2(p)); k.lineWidth = Math.max(1, h * 0.008); k.beginPath(); k.moveTo(top[0], top[1]); k.quadraticCurveTo(cx, cy, ex, ey); k.stroke();
    k.lineWidth = Math.max(1, h * 0.006); k.beginPath();
    for (let j = 1; j < 16; j++) { const q = j / 16, bx = (1 - q) * (1 - q) * top[0] + 2 * (1 - q) * q * cx + q * q * ex, by = (1 - q) * (1 - q) * top[1] + 2 * (1 - q) * q * cy + q * q * ey, ll = L * 0.2 * Math.sin(q * Math.PI * 0.9 + 0.2);
      k.moveTo(bx, by); k.lineTo(bx + ll * 0.35, by + ll); k.moveTo(bx, by); k.lineTo(bx - ll * 0.35, by + ll * 0.9); }
    k.stroke();
  }
}
function banana(k: C2, p: Pal, x: number, yb: number, h: number, seed: number, sway = 0) {
  k.strokeStyle = pc(p, "#7e8a50", "#0c1626"); k.lineWidth = h * 0.07; k.beginPath(); k.moveTo(x, yb); k.lineTo(x + h * 0.02, yb - h * 0.6); k.stroke();
  for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (i - 3) * 0.45 + sway * 0.05 * Math.sin(i + seed), L = h * (0.45 + 0.15 * hash(seed + i));
    k.save(); k.translate(x + h * 0.02, yb - h * 0.6); k.rotate(a + Math.PI / 2); k.fillStyle = i % 2 ? LEAF(p) : LEAF3(p); k.beginPath(); k.moveTo(0, 0); k.quadraticCurveTo(L * 0.25, -L * 0.5, L * 0.12, -L); k.quadraticCurveTo(-L * 0.15, -L * 0.5, 0, 0); k.fill(); k.restore(); }
}
/** soft rising steam: n wisps from a source (x, y) of width w, rising h px; a = strength */
function steam(c: C2, p: Pal, x: number, y: number, w: number, h: number, t: number, seed: number, a: number, n = 5) {
  const col = lit(p) ? "252,248,240" : "150,170,210";
  for (let i = 0; i < n; i++) {
    const per = 3.2 + 0.9 * hash(seed + i), q = (((t + hash(seed * 3 + i) * per) % per) + per) % per / per, x0 = x + (hash(seed + i * 2.3) - 0.5) * w;
    const life = Math.sin(q * Math.PI), al = a * life * (lit(p) ? 0.16 : 0.12);
    if (al < 0.004) continue;
    const pts: P2[] = []; for (let j = 0; j <= 8; j++) { const k = j / 8, yy = y - (q * 0.55 + k * 0.6) * h, xx = x0 + Math.sin(k * 3.6 + t * 1.3 + i * 1.7) * (8 + 26 * k) * (0.4 + q) + 18 * q * Math.sin(t * 0.4 + seed); pts.push([xx, yy]); }
    for (const [lw, m] of [[26, 0.45], [14, 0.8], [6, 1]] as [number, number][]) {
      c.strokeStyle = `rgba(${col},${clamp(al * m)})`; c.lineWidth = lw * (0.6 + 0.8 * q) * (w / 120); c.lineCap = "round"; c.beginPath();
      pts.forEach(([px, py], j) => (j ? c.lineTo(px, py) : c.moveTo(px, py))); c.stroke(); }
  }
}
function signText(k: C2, txt: string, x: number, y: number, px: number, fill: string, stroke?: string) {
  k.save(); k.textAlign = "center"; k.textBaseline = "middle"; k.lineJoin = "round"; k.font = `900 ${px}px "DejaVu Sans", Arial, sans-serif`;
  if (stroke) { k.strokeStyle = stroke; k.lineWidth = px * 0.18; k.strokeText(txt, x, y); } k.fillStyle = fill; k.fillText(txt, x, y); k.restore();
}

// ================================================================== THE LOOP FRAME: the curry table in the abandoned "office lama"
// World coords are screen coords at z = 1: back wall + louvre window (dusk, palm fronds outside) y 0-900, the old table y 900-1200.
const WIN = { x0: 270, x1: 810, y0: 230, y1: 740 };
/** the cast kariTable placement for the hook close: (x, y) floor point under the centre, w width (top = y - 0.6 w) */
const KT = { x: 560, y: 1720, w: 1150 };
const KT_TOP = KT.y - 0.6 * KT.w, KT_DEP = 0.16 * KT.w, KT_SH = 0.06 * KT.w;
const PL1: P2 = [KT.x - 0.23 * KT.w, KT_TOP - KT_DEP * 0.3], PL2: P2 = [KT.x + 0.2 * KT.w, KT_TOP - KT_DEP * 0.3];
const POT: P2 = [KT.x + 0.04 * KT.w + KT_SH * 0.6, KT_TOP - KT_DEP * 0.62];
/** where the moth lands: on the ajar lid, by its knob (world) */
const MOTH_LAND: P2 = [POT[0] + 0.02 * KT.w + 10, POT[1] - 0.124 * KT.w - 6];
function outsideFar(k: C2, p: Pal) {
  const g = k.createLinearGradient(0, WIN.y0, 0, WIN.y1); g.addColorStop(0, pc(p, "#9a7a86", "#0a1024")); g.addColorStop(0.55, pc(p, "#e6a07a", "#1e2440")); g.addColorStop(1, pc(p, "#f4c890", "#2a2c48")); k.fillStyle = g; k.fillRect(WIN.x0 - 20, WIN.y0 - 20, WIN.x1 - WIN.x0 + 40, WIN.y1 - WIN.y0 + 40);
  glowDot(k, 700, 640, 260, lit(p) ? 0.55 : 0.25, "255,214,160");
  for (let i = 0; i < 14; i++) sawit(k, p, WIN.x0 - 40 + i * 48 + 16 * hash(i), 760 + 6 * hash(i * 3), 150 + 50 * hash(i * 5), pc(p, "#6e5a5a", "#0c1428"), { t: 0, seed: 700 + i, sway: 0 });
  for (let i = 0; i < 6; i++) sawit(k, p, WIN.x0 + 10 + i * 110 + 30 * hash(i * 2), 800, 280 + 60 * hash(i * 7), pc(p, "#4a3c3c", "#080e1e"), { t: 0, seed: 720 + i, sway: 0, fruit: true });
}
function wallBody(k: C2, p: Pal) {
  // two-tone government paint: cream above, mint green dado below; plaster cracks, peeling patches with brick, water stains, mould
  k.fillStyle = pc(p, "#d8ccb0", "#141c32"); k.fillRect(-100, -100, 1280, 1020);
  k.fillStyle = pc(p, "#9cb09a", "#101a2e"); k.fillRect(-100, 760, 1280, 160);
  k.fillStyle = pc(p, "#7e927e", "#0c1426"); k.fillRect(-100, 752, 1280, 10);
  for (let i = 0; i < 26; i++) { const x = -80 + hash(i * 3.1) * 1240, y = -60 + hash(i * 5.3) * 960, r = 20 + 60 * hash(i * 7.7); k.fillStyle = pc(p, `rgba(150,120,80,${0.12 + 0.12 * hash(i)})`, `rgba(0,0,0,${0.15 + 0.1 * hash(i)})`); k.beginPath(); k.ellipse(x, y, r, r * (0.6 + 0.6 * hash(i * 2)), hash(i) * 3, 0, TAU); k.fill(); }
  // rain stains running down from the window corners + ceiling
  for (let i = 0; i < 18; i++) { const x = (i < 9 ? WIN.x0 + 10 + i * 6 : WIN.x1 - 60 + (i - 9) * 6) + 8 * hash(i), y0 = WIN.y1 + 4, L = 80 + 160 * hash(i * 3); const g = k.createLinearGradient(0, y0, 0, y0 + L); g.addColorStop(0, pc(p, "rgba(90,70,40,0.32)", "rgba(0,0,0,0.35)")); g.addColorStop(1, "rgba(0,0,0,0)"); k.fillStyle = g; k.fillRect(x, y0, 4 + 4 * hash(i * 5), L); }
  for (let i = 0; i < 22; i++) { const x = -80 + i * 58 + 20 * hash(i), L = 40 + 150 * hash(i * 2.2); const g = k.createLinearGradient(0, 50, 0, 50 + L); g.addColorStop(0, pc(p, "rgba(80,64,40,0.35)", "rgba(0,0,0,0.4)")); g.addColorStop(1, "rgba(0,0,0,0)"); k.fillStyle = g; k.fillRect(x, 50, 6 + 10 * hash(i * 3), L); }
  // peeling paint patches showing brick
  for (const [x, y, w, h] of [[110, 640, 120, 90], [880, 120, 140, 100], [940, 820, 110, 70], [-20, 300, 90, 120], [620, 790, 80, 60]] as [number, number, number, number][]) {
    k.fillStyle = pc(p, "#b07a5a", "#1a1424"); k.beginPath(); for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU, r = 0.5 + 0.18 * Math.sin(i * 2.7 + x); const px = x + Math.cos(a) * w * r, py = y + Math.sin(a) * h * r; i ? k.lineTo(px, py) : k.moveTo(px, py); } k.closePath(); k.fill();
    k.save(); k.clip(); k.strokeStyle = pc(p, "rgba(230,214,190,0.7)", "rgba(60,70,100,0.5)"); k.lineWidth = 2; for (let r = 0; r < 8; r++) { const yy = y - h + r * 22; k.beginPath(); k.moveTo(x - w, yy); k.lineTo(x + w, yy); k.stroke(); for (let j = 0; j < 6; j++) { const xx = x - w + j * 44 + (r % 2) * 22; k.beginPath(); k.moveTo(xx, yy); k.lineTo(xx, yy + 22); k.stroke(); } } k.restore();
    if (lit(p)) { k.strokeStyle = p.ink; k.lineWidth = 1.6; k.stroke(); k.fillStyle = "rgba(246,238,220,0.8)"; for (let i = 0; i < 4; i++) { k.beginPath(); k.ellipse(x + (hash(x + i) - 0.5) * w * 1.2, y - h * 0.5 - 4 + hash(i + y) * 8, 10, 4, 0.4, 0, TAU); k.fill(); } }
  }
  // plaster cracks
  k.strokeStyle = pc(p, "rgba(40,28,16,0.7)", "rgba(0,0,0,0.6)"); k.lineWidth = 1.4;
  for (let i = 0; i < 9; i++) { let x = -40 + hash(i * 9.1) * 1160, y = hash(i * 4.4) * 400; k.beginPath(); k.moveTo(x, y); for (let j = 0; j < 9; j++) { x += (hash(i * 13 + j) - 0.5) * 50; y += 24 + 20 * hash(i + j * 3); k.lineTo(x, y); if (hash(i * 7 + j) > 0.75) { k.moveTo(x, y); k.lineTo(x + 30 * (hash(j) - 0.5), y + 22); k.moveTo(x, y); } } k.stroke(); }
  // ceiling edge: cornice + a broken ceiling board hanging, loose wire, old conduit pipe to a switch
  k.fillStyle = pc(p, "#c8bea4", "#10182c"); k.fillRect(-100, -100, 1280, 150); k.fillStyle = pc(p, "#a49a84", "#0c1426"); k.fillRect(-100, 44, 1280, 12);
  k.fillStyle = pc(p, "#8a8070", "#0a1222"); k.beginPath(); k.moveTo(600, 50); k.lineTo(820, 50); k.lineTo(760, 150); k.lineTo(640, 128); k.closePath(); k.fill(); if (lit(p)) { k.strokeStyle = p.ink; k.lineWidth = 2; k.stroke(); }
  k.strokeStyle = pc(p, "#2a2018", "#04060c"); k.lineWidth = 3; k.beginPath(); k.moveTo(700, 140); k.bezierCurveTo(720, 220, 680, 210, 690, 260); k.stroke();
  k.strokeStyle = pc(p, "#9e9684", "#18223a"); k.lineWidth = 9; k.beginPath(); k.moveTo(1010, 56); k.lineTo(1010, 560); k.stroke(); k.fillStyle = pc(p, "#c8c0aa", "#1a2238"); k.fillRect(990, 560, 40, 60); k.fillStyle = pc(p, "#3a3028", "#04060c"); k.fillRect(1002, 575, 8, 16); k.fillRect(1012, 575, 8, 16);
  // the calendar from years ago (curled, faded) + a nail
  { const x = 80, y = 360; k.fillStyle = pc(p, "#e8dcc0", "#1c2440"); k.save(); k.translate(x, y); k.rotate(-0.04); k.fillRect(0, 0, 150, 210);
    k.fillStyle = pc(p, "#a48a64", "#151d34"); k.fillRect(0, 0, 150, 70); k.fillStyle = pc(p, "rgba(140,60,40,0.55)", "rgba(40,30,50,0.6)"); k.beginPath(); k.ellipse(75, 35, 50, 24, 0, 0, TAU); k.fill();
    signText(k, "1998", 75, 88, 20, pc(p, "#6a2a1a", "#3a4060"));
    k.strokeStyle = pc(p, "rgba(60,40,24,0.5)", "rgba(80,90,120,0.4)"); k.lineWidth = 1; for (let r = 0; r < 6; r++) for (let q = 0; q < 7; q++) k.strokeRect(8 + q * 19.5, 104 + r * 16, 19.5, 16);
    k.fillStyle = pc(p, "rgba(120,90,50,0.3)", "rgba(0,0,0,0.3)"); k.beginPath(); k.moveTo(150, 150); k.quadraticCurveTo(130, 200, 150, 210); k.lineTo(110, 210); k.fill();
    if (lit(p)) { k.strokeStyle = p.ink; k.lineWidth = 1.6; k.strokeRect(0, 0, 150, 210); } k.restore();
    k.fillStyle = pc(p, "#3a3028", "#04060c"); k.beginPath(); k.arc(x + 75, y - 8, 4, 0, TAU); k.fill(); }
  // the dead wall clock (stopped), cracked glass
  { const x = 930, y = 300, r = 58; k.fillStyle = pc(p, "#3a2e22", "#060a14"); k.beginPath(); k.arc(x, y, r + 8, 0, TAU); k.fill(); k.fillStyle = pc(p, "#eae0c8", "#1c2440"); k.beginPath(); k.arc(x, y, r, 0, TAU); k.fill();
    k.strokeStyle = pc(p, "#2a2018", "#5a6888"); k.lineWidth = 2; for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; k.beginPath(); k.moveTo(x + Math.cos(a) * r * 0.82, y + Math.sin(a) * r * 0.82); k.lineTo(x + Math.cos(a) * r * 0.94, y + Math.sin(a) * r * 0.94); k.stroke(); }
    k.lineWidth = 4; k.beginPath(); k.moveTo(x, y); k.lineTo(x + Math.cos(-0.5) * r * 0.5, y + Math.sin(-0.5) * r * 0.5); k.moveTo(x, y); k.lineTo(x + Math.cos(1.95) * r * 0.75, y + Math.sin(1.95) * r * 0.75); k.stroke();
    k.strokeStyle = pc(p, "rgba(255,255,255,0.7)", "rgba(120,140,180,0.5)"); k.lineWidth = 1; k.beginPath(); k.moveTo(x - 30, y - 40); k.lineTo(x - 4, y - 8); k.lineTo(x + 20, y - 30); k.moveTo(x - 4, y - 8); k.lineTo(x - 12, y + 34); k.stroke(); }
  // notice board with yellowed papers + pins (right, lower)
  { const x = 860, y = 470, w = 190, h = 230; k.fillStyle = pc(p, "#6a4a30", "#0a0e1a"); k.fillRect(x - 8, y - 8, w + 16, h + 16); k.fillStyle = pc(p, "#a88a5a", "#141a2e"); k.fillRect(x, y, w, h);
    for (let i = 0; i < 6; i++) { const px = x + 12 + (i % 3) * 60 + 8 * hash(i), py = y + 14 + Math.floor(i / 3) * 105 + 10 * hash(i * 2), a = (hash(i * 3) - 0.5) * 0.2; k.save(); k.translate(px, py); k.rotate(a); k.fillStyle = pc(p, i === 2 ? "#e8d27a" : "#e6dcc4", "#1c2440"); k.fillRect(0, 0, 54, 80);
      k.strokeStyle = pc(p, "rgba(40,30,20,0.45)", "rgba(80,90,120,0.35)"); k.lineWidth = 1.2; for (let l = 0; l < 7; l++) { k.beginPath(); k.moveTo(6, 14 + l * 9); k.lineTo(48 - 14 * hash(i + l), 14 + l * 9); k.stroke(); }
      k.fillStyle = pc(p, "#b8281e", "#3a2030"); k.beginPath(); k.arc(27, 4, 3.5, 0, TAU); k.fill(); k.restore(); }
    if (lit(p)) { k.strokeStyle = p.ink; k.lineWidth = 2; k.strokeRect(x - 8, y - 8, w + 16, h + 16); } }
  // termite trail (mud tube) climbing the wall from the floor
  k.strokeStyle = pc(p, "#8a6a46", "#121424"); k.lineWidth = 6; k.beginPath(); k.moveTo(245, 930); k.bezierCurveTo(250, 820, 228, 760, 240, 640); k.bezierCurveTo(246, 560, 230, 520, 236, 470); k.stroke();
  k.lineWidth = 3; k.beginPath(); k.moveTo(240, 660); k.quadraticCurveTo(200, 600, 214, 560); k.stroke();
  // corner shadows
  for (const [x0, x1] of [[-100, 120], [960, 1180]] as P2[]) { const g = k.createLinearGradient(x0 < 0 ? -100 : 1180, 0, x0 < 0 ? 120 : 960, 0); g.addColorStop(0, shade(p, 0.5)); g.addColorStop(1, shade(p, 0)); k.fillStyle = g; k.fillRect(x0, -100, x1 - x0, 1020); }
  // the window: cut the opening, then frame, mullions, louvre blades (some missing / broken), clips, dust, sill
  k.save(); k.globalCompositeOperation = "destination-out"; k.fillStyle = "#000"; k.fillRect(WIN.x0, WIN.y0, WIN.x1 - WIN.x0, WIN.y1 - WIN.y0); k.restore();
  const bays = [[WIN.x0 + 16, 440], [452, 628], [640, WIN.x1 - 16]];
  bays.forEach(([bx0, bx1], b) => { for (let i = 0; i < 11; i++) { const y = WIN.y0 + 24 + i * 44, miss = hash(b * 17 + i * 3.3); if (miss > 0.72) continue;
    const broken = miss > 0.58; k.fillStyle = pc(p, "rgba(214,206,186,0.55)", "rgba(40,54,84,0.55)"); k.beginPath();
    if (broken) { const cx = lerp(bx0, bx1, hash(b + i)); k.moveTo(bx0, y); k.lineTo(cx - 20, y); k.lineTo(cx, y + 18); k.lineTo(cx - 34, y + 30); k.lineTo(bx0, y + 30); }
    else { k.moveTo(bx0, y); k.lineTo(bx1, y); k.lineTo(bx1, y + 30); k.lineTo(bx0, y + 30); }
    k.closePath(); k.fill(); k.fillStyle = pc(p, "rgba(120,100,70,0.35)", "rgba(0,0,0,0.3)"); k.fillRect(bx0, y + 22, bx1 - bx0, 8);
    if (lit(p)) { k.strokeStyle = "rgba(40,30,20,0.6)"; k.lineWidth = 1.2; k.stroke(); }
    k.fillStyle = pc(p, "#6a6a62", "#10182c"); k.fillRect(bx0 - 4, y - 2, 10, 34); k.fillRect(bx1 - 6, y - 2, 10, 34); } });
  k.fillStyle = WOOD2(p); for (const x of [WIN.x0, 440, 628, WIN.x1 - 16]) k.fillRect(x, WIN.y0, 16, WIN.y1 - WIN.y0);
  k.fillStyle = WOOD(p); k.fillRect(WIN.x0 - 26, WIN.y0 - 26, WIN.x1 - WIN.x0 + 52, 28); k.fillRect(WIN.x0 - 26, WIN.y0 - 26, 28, WIN.y1 - WIN.y0 + 40); k.fillRect(WIN.x1 - 2, WIN.y0 - 26, 28, WIN.y1 - WIN.y0 + 40);
  k.fillStyle = WOOD3(p); k.fillRect(WIN.x0 - 40, WIN.y1, WIN.x1 - WIN.x0 + 80, 26); k.fillStyle = shade(p, 0.35); k.fillRect(WIN.x0 - 40, WIN.y1 + 26, WIN.x1 - WIN.x0 + 80, 10);
  if (lit(p)) { k.strokeStyle = p.ink; k.lineWidth = 2.4; k.strokeRect(WIN.x0 - 26, WIN.y0 - 26, WIN.x1 - WIN.x0 + 52, WIN.y1 - WIN.y0 + 26); k.strokeRect(WIN.x0 - 40, WIN.y1, WIN.x1 - WIN.x0 + 80, 26);
    k.fillStyle = "rgba(246,240,226,0.85)"; for (let i = 0; i < 16; i++) { k.beginPath(); k.ellipse(WIN.x0 - 26 + hash(i * 2) * (WIN.x1 - WIN.x0 + 52), WIN.y0 - 20 + hash(i * 5) * 16, 7, 3, 0, 0, TAU); k.fill(); } }
  // creeper vine climbing in over the sill (static stems; live leaves drawn on top)
  k.strokeStyle = pc(p, "#56603a", "#0a1222"); k.lineWidth = 3; k.beginPath(); k.moveTo(WIN.x1 + 20, WIN.y1 + 30); k.bezierCurveTo(760, 700, 720, 640, 690, 560); k.moveTo(740, 690); k.bezierCurveTo(800, 600, 860, 560, 880, 480); k.moveTo(WIN.x0 - 30, WIN.y0 + 40); k.bezierCurveTo(300, 300, 340, 340, 330, 420); k.stroke();
  for (let i = 0; i < 26; i++) { const q = hash(i * 3.7), x = i < 16 ? lerp(WIN.x1 + 10, 690, q) + 20 * Math.sin(q * 6) : lerp(WIN.x0 - 30, 330, q), y = i < 16 ? lerp(WIN.y1 + 20, 560, q) : lerp(WIN.y0 + 40, 420, q); leaf(k, p, x, y, 22 + 10 * hash(i), hash(i * 5) * TAU, 0.45, i % 2 ? LEAF(p) : LEAF3(p)); }
  // cobwebs in the window corners + ceiling corner
  web(k, p, WIN.x0 + 2, WIN.y0 + 2, 70, 0, 1, 0, Math.PI / 2); web(k, p, WIN.x1 - 2, WIN.y1 - 2, 54, 0, 2, Math.PI, Math.PI * 1.5); web(k, p, -10, 56, 130, 0, 3, 0, Math.PI / 2);
}
/** two empty wooden chairs at the far side of the table, pulled back a little (only their backs show) */
function chairsBack(k: C2, p: Pal) {
  for (const [x, a] of [[232, -0.05], [862, 0.06]] as P2[]) {
    k.save(); k.translate(x, 905); k.rotate(a); k.fillStyle = WOOD2(p);
    k.fillRect(-78, -250, 14, 260); k.fillRect(64, -250, 14, 260); k.fillStyle = WOOD(p); k.fillRect(-82, -262, 164, 26); k.fillRect(-70, -180, 140, 18); k.fillRect(-70, -112, 140, 14);
    if (lit(p)) { k.strokeStyle = p.ink; k.lineWidth = 1.8; k.strokeRect(-82, -262, 164, 26); k.strokeRect(-70, -180, 140, 18); k.strokeRect(-78, -250, 14, 260); k.strokeRect(64, -250, 14, 260);
      k.strokeStyle = "rgba(60,40,20,0.5)"; k.lineWidth = 1; k.beginPath(); k.moveTo(-76, -255); k.lineTo(76, -250); k.stroke(); }
    k.restore();
  }
}
/** the floor of the office (cement, dust, leaves + louvre glass blown in) with the table's shadow; the table itself = cast kariTable */
function officeFloor(k: C2, p: Pal) {
  k.fillStyle = pc(p, "#8c8270", "#080c18"); k.fillRect(-100, 900, 1280, 1140);
  k.strokeStyle = pc(p, "rgba(60,48,34,0.35)", "rgba(0,0,0,0.3)"); k.lineWidth = 1.5; k.beginPath(); for (let i = 0; i < 9; i++) { const y = 900 + Math.pow(i / 8, 1.6) * 1120; k.moveTo(-100, y); k.lineTo(1180, y); } for (let i = -8; i <= 8; i++) { k.moveTo(540 + i * 60, 900); k.lineTo(540 + i * 260, 2040); } k.stroke();
  for (let i = 0; i < 400; i++) { k.fillStyle = pc(p, "rgba(240,232,212,0.4)", "rgba(90,104,140,0.25)"); k.fillRect(-100 + hash(i * 1.7) * 1280, 900 + hash(i * 2.3) * 1140, 2, 2); }
  litter(k, p, -100, 1180, 940, 2020, 90, 81, 1.6);
  for (let i = 0; i < 6; i++) { k.fillStyle = pc(p, "rgba(220,226,220,0.55)", "rgba(80,100,140,0.4)"); const x = 60 + hash(i * 4.1) * 960, y = 1500 + hash(i * 2.3) * 400; k.beginPath(); k.moveTo(x, y); k.lineTo(x + 40, y + 6); k.lineTo(x + 18, y + 16); k.closePath(); k.fill(); } // louvre glass shards
  { k.save(); k.translate(KT.x + 40, KT.y - 40); k.scale(1, 0.32); const g = k.createRadialGradient(0, 0, 0, 0, 0, KT.w * 0.7); g.addColorStop(0, shade(p, 0.7)); g.addColorStop(1, shade(p, 0)); k.fillStyle = g; k.fillRect(-KT.w, -KT.w, KT.w * 2, KT.w * 2); k.restore(); }
  { const g = k.createLinearGradient(0, 1060, 0, 1500); g.addColorStop(0, shade(p, 0.55)); g.addColorStop(1, shade(p, 0.2)); k.fillStyle = g; k.fillRect(KT.x - KT.w / 2, 1060, KT.w, 660); } // the dark under the table
  const ink = (w = 2) => { if (lit(p)) { k.strokeStyle = p.ink; k.lineWidth = w; k.stroke(); } };
  // a folded mengkuang mat with a pillow on it, laid out on the floor under the table (like a bed)
  { k.save(); k.translate(640, 1560); k.fillStyle = pc(p, "#c8a86a", "#1a2034"); k.beginPath(); k.moveTo(-300, 40); k.lineTo(260, 20); k.lineTo(330, 150); k.lineTo(-250, 180); k.closePath(); k.fill(); ink();
    k.strokeStyle = pc(p, "rgba(110,80,40,0.55)", "rgba(0,0,0,0.4)"); k.lineWidth = 1.4; k.beginPath(); for (let i = 1; i < 22; i++) { const q = i / 22; k.moveTo(lerp(-300, 260, q), lerp(40, 20, q)); k.lineTo(lerp(-250, 330, q), lerp(180, 150, q)); } for (let j = 1; j < 6; j++) { const q = j / 6; k.moveTo(lerp(-300, -250, q), lerp(40, 180, q)); k.lineTo(lerp(260, 330, q), lerp(20, 150, q)); } k.stroke();
    k.fillStyle = pc(p, "#a8402e", "#2a1424"); k.beginPath(); k.moveTo(-300, 40); k.lineTo(260, 20); k.lineTo(264, 34); k.lineTo(-296, 54); k.closePath(); k.fill(); // woven red border
    k.fillStyle = pc(p, "#e8e0cc", "#2a3452"); k.beginPath(); k.ellipse(170, 70, 110, 38, -0.06, 0, TAU); k.fill(); ink(); k.strokeStyle = pc(p, "rgba(120,100,70,0.6)", "rgba(0,0,0,0.4)"); k.lineWidth = 1.2; k.beginPath(); k.moveTo(80, 64); k.quadraticCurveTo(170, 84, 260, 62); k.stroke();
    k.fillStyle = pc(p, "#7a8aa0", "#18223c"); k.beginPath(); k.moveTo(-200, 70); k.lineTo(40, 62); k.lineTo(70, 150); k.lineTo(-170, 160); k.closePath(); k.fill(); ink(1.6); // a folded batik cloth as a blanket
    k.strokeStyle = pc(p, "rgba(240,230,200,0.6)", "rgba(80,100,140,0.4)"); k.lineWidth = 2; k.beginPath(); for (let i = 0; i < 7; i++) { k.moveTo(-190 + i * 34, 80); k.quadraticCurveTo(-180 + i * 34, 110, -170 + i * 36, 150); } k.stroke(); k.restore(); }
  // an old kerosene tin + a rusty bicycle wheel against the wall-side leg, a broken louvre frame, a dead cockroach
  { k.fillStyle = RUST(p); k.fillRect(70, 1420, 120, 160); k.fillStyle = pc(p, "#6a3a22", "#120c18"); k.fillRect(70, 1420, 120, 16); k.fillRect(150, 1396, 22, 26); k.beginPath(); k.rect(70, 1420, 120, 160); ink(); }
  { k.strokeStyle = pc(p, "#5a4a3a", "#0a0e1a"); k.lineWidth = 8; k.beginPath(); k.ellipse(960, 1500, 110, 120, 0.1, 0, TAU); k.stroke(); k.lineWidth = 1.5; k.beginPath(); for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; k.moveTo(960, 1500); k.lineTo(960 + Math.cos(a) * 106, 1500 + Math.sin(a) * 116); } k.stroke(); k.fillStyle = pc(p, "#3a2e22", "#04060c"); k.beginPath(); k.arc(960, 1500, 12, 0, TAU); k.fill(); }
  { k.save(); k.translate(260, 1800); k.rotate(-0.12); k.fillStyle = pc(p, "#6a6a62", "#10182c"); k.fillRect(0, 0, 240, 12); k.fillRect(0, 60, 240, 12); k.fillRect(0, 0, 12, 72); k.fillRect(228, 0, 12, 72); k.fillStyle = pc(p, "rgba(214,206,186,0.6)", "rgba(40,54,84,0.55)"); k.fillRect(12, 18, 150, 22); k.restore(); }
}
export const HOOK_CAM0: Cam = { z: 1.05, cx: 540, cy: 962, rot: 0 };
export const HOOK_AMB = 0.17;
/** THE LOOP FRAME. Draws the whole hook room (office lama at dusk: wall, louvre window with palms outside, two empty chairs, the old table,
 *  two enamel plates of kari ayam + the pot, steam). mothT = seconds since the moth started flying in (undefined / < 0 = no moth). */
export function drawCurryTable(c: C2, p: Pal, L: (d: number) => void, t: number, mothT?: number) {
  const br = breeze(t), cr = cricketsOn(t);
  // outside (through the window): dusk sky, palm rows, two near palms swaying, birds going home
  L(0.6); c.save(); c.beginPath(); c.rect(WIN.x0 - 10, WIN.y0 - 10, WIN.x1 - WIN.x0 + 20, WIN.y1 - WIN.y0 + 20); c.clip();
  cached(c, p, "h12a_hk_out", WIN.x0 - 40, WIN.y0 - 40, WIN.x1 - WIN.x0 + 80, WIN.y1 - WIN.y0 + 80, 0.8, (k) => outsideFar(k, p));
  for (let i = 0; i < 3; i++) { const q = ((t * 0.06 + i * 0.37) % 1); flyer(c, lerp(WIN.x1 + 20, WIN.x0 - 20, q), 330 + 40 * i + 14 * Math.sin(q * 7 + i), 7, 0.5 + 0.5 * Math.sin(t * 8 + i * 2), pc(p, "#3a2a2a", "#04060e")); }
  sawit(c, p, 350, 980, 700, pc(p, "#3a2e2c", "#060a16"), { t, seed: 741, sway: 0.8 * br, fruit: true });
  sawit(c, p, 760, 1020, 820, pc(p, "#32282a", "#050914"), { t, seed: 744, sway: 0.7 * br });
  fogBand(c, p, 690, 60, lit(p) ? 0.25 : 0.3, t, 4, WIN.x0, WIN.x1);
  c.restore();
  // the wall (cached with the window cut out)
  L(0.85); cached(c, p, "h12a_hk_wall", -100, -100, 1280, 1020, 0.75, (k) => wallBody(k, p));
  // living wall: creeper leaves stirring at the window, a gecko inching along, a spider on its thread, a ceiling wire swinging
  for (let i = 0; i < 7; i++) { const q = i / 7, x = lerp(WIN.x1 + 10, 700, q) + 20 * Math.sin(q * 6), y = lerp(WIN.y1 + 20, 570, q); leaf(c, p, x + 6, y - 4, 26, 0.6 + i + 0.12 * Math.sin(t * 1.1 + i) * br, 0.45, i % 2 ? LEAF3(p) : LEAF(p)); }
  { const gx = 880 - 30 * sst(0.6, 4.2, t % 12) - 10 * sst(5, 8, t % 12), gy = 190 + 18 * sst(0.6, 4.2, t % 12), wig = Math.sin(t * 3) * 0.08 * (sst(0.6, 1, t % 12) - sst(4, 4.2, t % 12));
    c.save(); c.translate(gx, gy); c.rotate(2.6 + wig); c.fillStyle = pc(p, "#c8b490", "#1a2238"); c.beginPath(); c.ellipse(0, 0, 22, 7, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(24, 0, 9, 6, 0, 0, TAU); c.fill();
    c.strokeStyle = c.fillStyle as string; c.lineWidth = 3; c.beginPath(); c.moveTo(-20, 0); c.quadraticCurveTo(-40, 6 * Math.sin(t * 2), -52, 2); for (const [lx, sd] of [[12, 1], [12, -1], [-12, 1], [-12, -1]]) { c.moveTo(lx, 0); c.lineTo(lx + 6, sd * 14); } c.stroke();
    c.fillStyle = pc(p, "#1a1410", "#04060c"); c.beginPath(); c.arc(28, -3, 1.6, 0, TAU); c.fill(); c.restore(); }
  { const sy = 120 + 70 * (0.5 - 0.5 * Math.cos(t * 0.35)); c.strokeStyle = pc(p, "rgba(240,236,220,0.5)", "rgba(120,140,180,0.3)"); c.lineWidth = 0.8; c.beginPath(); c.moveTo(150, 56); c.lineTo(150, sy); c.stroke(); c.fillStyle = pc(p, "#2a2018", "#04060c"); c.beginPath(); c.arc(150, sy + 4, 5, 0, TAU); c.fill(); c.strokeStyle = c.fillStyle as string; c.lineWidth = 1; c.beginPath(); for (let i = 0; i < 4; i++) { c.moveTo(150, sy + 4); c.lineTo(140 - i, sy - 4 + i * 4); c.moveTo(150, sy + 4); c.lineTo(160 + i, sy - 4 + i * 4); } c.stroke(); }
  { const sw = 6 * Math.sin(t * 0.9) * br; c.strokeStyle = pc(p, "#2a2018", "#04060c"); c.lineWidth = 3; c.beginPath(); c.moveTo(690, 258); c.quadraticCurveTo(694 + sw * 0.5, 290, 688 + sw, 316); c.stroke(); }
  // floor, the two empty chairs behind, THE TABLE (cast kariTable: plates of kari ayam, pot with the lid ajar, glass, steam)
  L(1); cached(c, p, "h12a_hk_floor", -100, 880, 1280, 1160, 0.5, (k) => officeFloor(k, p));
  cached(c, p, "h12a_hk_chairs", 120, 620, 860, 320, 1.1, (k) => chairsBack(k, p));
  steam(c, p, POT[0] - 20, POT[1] - 0.1 * KT.w, 110, 420, t, 3, 0.6, 4);
  kariTable(c, p, KT.x, KT.y, KT.w, p.fig, { t });
  // ants: a thin line marching from the table edge to plate 2
  c.fillStyle = pc(p, "#1a1210", "#04060c"); for (let i = 0; i < 16; i++) { const q = ((t * 0.05 + i / 16) % 1), x = lerp(KT.x + KT.w * 0.48, PL2[0] + 150, q) + 6 * Math.sin(q * 20), y = lerp(KT_TOP + 6, PL2[1] + 30, q); c.beginPath(); c.ellipse(x, y, 3, 1.6, -0.4, 0, TAU); c.fill(); }
  { const q = sst(0.5, 5, t % 9), rx = lerp(420, 300, q), ry = lerp(1700, 1640, q) + 4 * Math.sin(t * 6); c.save(); c.translate(rx, ry); c.rotate(-2.7); c.fillStyle = pc(p, "#5a2a12", "#04060c"); c.beginPath(); c.ellipse(0, 0, 14, 7, 0, 0, TAU); c.fill(); c.strokeStyle = c.fillStyle as string; c.lineWidth = 1; c.beginPath(); c.moveTo(14, -2); c.quadraticCurveTo(30, -10, 36, -4 + 3 * Math.sin(t * 4)); c.moveTo(14, 2); c.quadraticCurveTo(30, 8, 36, 6); c.stroke(); c.restore(); }
  // a fly circling over plate 1
  { const a = t * 2.1, fx = PL1[0] + 20 + 60 * Math.cos(a) + 10 * Math.sin(t * 5.3), fy = PL1[1] - 120 + 24 * Math.sin(a * 1.3); c.fillStyle = pc(p, "#1a1410", "#04060c"); c.beginPath(); c.ellipse(fx, fy, 4, 2.6, 0, 0, TAU); c.fill(); c.fillStyle = pc(p, "rgba(240,240,236,0.6)", "rgba(120,140,180,0.4)"); const f = Math.abs(Math.sin(t * 50)); c.beginPath(); c.ellipse(fx - 2, fy - 3 * f, 4, 2, -0.5, 0, TAU); c.ellipse(fx + 2, fy - 3 * f, 4, 2, 0.5, 0, TAU); c.fill(); }
  steam(c, p, PL1[0] + 30, PL1[1] - 30, 110, 300, t + 1.3, 7, 0.5, 3);
  steam(c, p, PL2[0] + 20, PL2[1] - 30, 110, 300, t + 0.6, 9, 0.5, 3);
  // the moth: flies in through the broken louvre and lands on the lid rim, then slowly fans its wings
  if (mothT !== undefined && mothT >= 0) { const q = clamp(mothT / 1.6), e = q * q * (3 - 2 * q), sx = 600, sy = 420;
    const mx = lerp(sx, MOTH_LAND[0], e) + 60 * Math.sin(q * Math.PI) * Math.sin(mothT * 3), my = lerp(sy, MOTH_LAND[1], e) - 40 * Math.sin(q * Math.PI);
    const open = q < 1 ? 0.5 + 0.5 * Math.sin(mothT * 26) : 0.55 + 0.4 * Math.sin((mothT - 1.6) * 1.6); moth(c, p, mx, my, 26, open, q < 1 ? 0.3 * Math.sin(mothT * 5) : -0.3); }
  // fireflies starting outside at dusk (through the window), drifting
  if (cr > 0.05) for (let i = 0; i < 3; i++) firefly(c, 360 + i * 160 + 30 * Math.sin(t * 0.4 + i), 640 + 30 * Math.sin(t * 0.6 + i * 2), 0.5 * cr * (0.4 + 0.6 * pos(Math.sin(t * 1.1 + i * 2))));
  // foreground: the near table edge in soft shadow (calm caption band), a cobweb strand across the top-left corner
    fg(c, p, L, () => { c.lineWidth = 2; c.beginPath(); c.moveTo(-40, 120); c.quadraticCurveTo(80, 180 + 6 * Math.sin(t * 0.7), 200, 60); c.stroke(); c.beginPath(); c.moveTo(-40, 260); c.quadraticCurveTo(40, 230 + 5 * Math.sin(t * 0.6), 80, 60); c.stroke(); }, 3);
}
export function hookLights(t: number, push = 0): Light[] {
  return [
    { k: "cone", ox: 540, oy: 330, tx: 560, ty: 1000, w: 380, r: 980, i: 0.55, col: DUSK, beam: 0.35 },
    { k: "spot", x: 540, y: 480, r: 520, i: 0.55, col: DUSK }, { k: "spot", x: 548, y: 1010, r: 520 - 60 * push, i: 0.5, col: DUSK },
    { k: "spot", x: 940, y: 760, r: 420, i: 0.16 + 0.02 * Math.sin(t * 0.3), col: CLOUD },
    { k: "spot", x: 620, y: 1620, r: 560, i: 0.26, col: DUSK }, { k: "spot", x: 160, y: 1500, r: 300, i: 0.14, col: DUSK },
  ];
}

// ================================================================== 1 HOOK: CLOSE on the curry table (steam moving from frame 0) → [jemput] a moth lands → [kari] slow push-in
const [HA, HB] = SHOT_RANGE("hook"), JEMPUT = CUE("jemput"), KARI = CUE("kari");
function hookShot(): Shot {
  return {
    name: "hook", a: HA, b: HB, dust: 0.45,
    draw: (c, p, u, t, L) => { drawCurryTable(c, p, L, t, t - (JEMPUT - 1.6)); },
    lights: (u, t) => hookLights(t, sst(KARI, HB, t)),
    amb: () => HOOK_AMB,
    cam: cuts([{ a: HA, z0: HOOK_CAM0.z, z1: 1.09, cx0: HOOK_CAM0.cx, cy0: HOOK_CAM0.cy, cx1: 546, cy1: 968 }, { a: KARI, z0: 1.09, z1: 1.3, cx0: 546, cy0: 968, cx1: 552, cy1: 990 }], HB),
  };
}

// ================================================================== 2 PLACE: Chabau, Jasin at golden hour: Melaka houses with tiled stairs, a surau, a laterite road into the oil palm estate
const [PA, PB] = SHOT_RANGE("place");
const ROAD = (y: number) => { const q = clamp((y - 880) / 1040); return { x: lerp(600, 260, Math.pow(q, 0.8)), w: lerp(30, 900, Math.pow(q, 1.3)) }; };
function plSky(k: C2, p: Pal) {
  const g = k.createLinearGradient(0, -100, 0, 900); g.addColorStop(0, pc(p, "#8c90a8", "#050a18")); g.addColorStop(0.6, pc(p, "#e8b48c", "#1a1e3a")); g.addColorStop(1, pc(p, "#f6d29a", "#2a2a46")); k.fillStyle = g; k.fillRect(-100, -100, 1280, 1000);
  for (let i = 0; i < 10; i++) { const y = 140 + i * 55 + 20 * hash(i), x = -100 + hash(i * 3.3) * 1200; k.fillStyle = pc(p, "rgba(250,210,170,0.45)", "rgba(50,56,90,0.4)"); k.beginPath(); k.ellipse(x, y, 160 + 140 * hash(i * 2), 7 + 6 * hash(i), 0, 0, TAU); k.fill(); }
  k.fillStyle = pc(p, "#b8a898", "#141a32"); k.beginPath(); k.moveTo(-100, 900); for (let x = -100; x <= 1180; x += 10) k.lineTo(x, 800 - 70 * Math.exp(-Math.pow((x - 200) / 260, 2)) - 40 * Math.exp(-Math.pow((x - 900) / 200, 2)) - 4 * hash(x)); k.lineTo(1180, 900); k.fill(); // low hills in haze
}
function rumahMelaka(k: C2, p: Pal, x: number, yb: number, w: number, h: number, seed: number, stairs: boolean) {
  const st = h * 0.28, fy = yb - st, wh = h * 0.38, ry = fy - wh, rh = h * 0.34;
  k.fillStyle = shade(p, 0.45); k.fillRect(x, fy, w, st);
  k.strokeStyle = WOOD2(p); k.lineWidth = Math.max(2, w * 0.02); k.beginPath(); for (let i = 0; i <= 6; i++) { const px = x + (w * i) / 6; k.moveTo(px, fy); k.lineTo(px, yb); } k.stroke();
  k.fillStyle = pc(p, "#d8d0c0", "#141c30"); for (let i = 0; i <= 6; i++) k.fillRect(x + (w * i) / 6 - w * 0.016, yb - st * 0.3, w * 0.032, st * 0.3); // plastered column bases
  k.fillStyle = WOOD2(p); k.fillRect(x - 6, fy - 8, w + 12, 12);
  k.fillStyle = WOOD(p); k.fillRect(x, ry, w, wh);
  if (lit(p)) { k.strokeStyle = "rgba(50,30,14,0.45)"; k.lineWidth = 1; k.beginPath(); for (let yy = ry + 8; yy < fy; yy += 9) { k.moveTo(x, yy); k.lineTo(x + w, yy); } k.stroke(); }
  for (let i = 0; i < 3; i++) { const wx = x + w * (0.12 + i * 0.3), ww = w * 0.16; k.fillStyle = pc(p, "#3a2a1c", "#05080f"); k.fillRect(wx, ry + wh * 0.18, ww, wh * 0.55);
    k.fillStyle = pc(p, "#7a5a3a", "#0b111f"); k.fillRect(wx - 3, ry + wh * 0.18, ww * 0.3, wh * 0.55); k.fillRect(wx + ww * 0.73, ry + wh * 0.18, ww * 0.3, wh * 0.55); // open shutters
    k.strokeStyle = pc(p, "#c8b080", "#1a2238"); k.lineWidth = 1; k.beginPath(); for (let j = 1; j < 5; j++) { k.moveTo(wx + (ww * j) / 5, ry + wh * 0.18); k.lineTo(wx + (ww * j) / 5, ry + wh * 0.73); } k.stroke(); }
  k.fillStyle = pc(p, "#e8d8b0", "#1a2238"); for (let i = 0; i < 18; i++) { k.beginPath(); k.arc(x + (w * (i + 0.5)) / 18, ry + 6, w * 0.012, 0, TAU); k.fill(); } // carved fretwork band
  // roof: tall gable (Melaka style), zinc, rusty, a carved gable end
  k.fillStyle = ZINC(p); k.beginPath(); k.moveTo(x - w * 0.08, ry + 4); k.lineTo(x + w * 0.5, ry - rh); k.lineTo(x + w * 1.08, ry + 4); k.closePath(); k.fill();
  k.fillStyle = RUST(p); for (let i = 0; i < 7; i++) { k.globalAlpha = 0.45; k.fillRect(x + w * (0.05 + 0.13 * i), ry - rh * 0.4 * hash(seed + i), w * 0.05, rh * 0.5); } k.globalAlpha = 1;
  k.fillStyle = WOOD3(p); k.beginPath(); k.moveTo(x + w * 0.2, ry); k.lineTo(x + w * 0.5, ry - rh * 0.82); k.lineTo(x + w * 0.8, ry); k.closePath(); k.fill();
  k.strokeStyle = WOOD2(p); k.lineWidth = 1.4; k.beginPath(); for (let i = 1; i < 10; i++) { const xx = x + w * (0.2 + 0.06 * i); k.moveTo(xx, ry); k.lineTo(xx, ry - rh * 0.82 * (1 - Math.abs(xx - x - w * 0.5) / (w * 0.3))); } k.stroke();
  if (lit(p)) { k.strokeStyle = p.ink; k.lineWidth = 2; k.beginPath(); k.moveTo(x - w * 0.08, ry + 4); k.lineTo(x + w * 0.5, ry - rh); k.lineTo(x + w * 1.08, ry + 4); k.closePath(); k.stroke(); k.strokeRect(x, ry, w, wh); }
  if (stairs) { // the famous Melaka tiled front staircase (colourful tiles on the risers)
    const sx = x + w * 0.4, sw = w * 0.22, n = 7, cols = lit(p) ? ["#3a7aa8", "#e0b040", "#b83a2a", "#4a8a5a", "#f0e8d8"] : ["#141e3a", "#2a2a2a", "#2a1424", "#142a24", "#2a3450"];
    for (let i = 0; i < n; i++) { const yy = fy + (st * i) / n, ww = sw + i * w * 0.012; k.fillStyle = pc(p, "#e8e0cc", "#1c2440"); k.fillRect(sx - (ww - sw) / 2, yy, ww, st / n * 0.35);
      for (let j = 0; j < 8; j++) { k.fillStyle = cols[(i + j) % 5]; k.fillRect(sx - (ww - sw) / 2 + (ww * j) / 8 + 1, yy + st / n * 0.35, ww / 8 - 2, st / n * 0.6); } }
    k.fillStyle = pc(p, "#e8e0cc", "#1c2440"); k.fillRect(sx - w * 0.06, fy - 4, w * 0.04, st + 4); k.fillRect(sx + sw + w * 0.04, fy - 4, w * 0.04, st + 4);
  }
}
function surau(k: C2, p: Pal, x: number, yb: number, w: number) {
  const h = w * 0.5; k.fillStyle = pc(p, "#ece6d6", "#182038"); k.fillRect(x, yb - h, w, h);
  k.fillStyle = pc(p, "#3a2a1c", "#05080f"); for (let i = 0; i < 4; i++) { const ax = x + w * (0.12 + i * 0.22), aw = w * 0.1; k.beginPath(); k.moveTo(ax, yb - h * 0.15); k.lineTo(ax, yb - h * 0.6); k.arc(ax + aw / 2, yb - h * 0.6, aw / 2, Math.PI, TAU); k.lineTo(ax + aw, yb - h * 0.15); k.fill(); }
  k.fillStyle = pc(p, "#4a8a6a", "#10243a"); k.beginPath(); k.moveTo(x - w * 0.06, yb - h); k.lineTo(x + w * 0.2, yb - h * 1.45); k.lineTo(x + w * 0.8, yb - h * 1.45); k.lineTo(x + w * 1.06, yb - h); k.closePath(); k.fill();
  k.beginPath(); k.ellipse(x + w * 0.5, yb - h * 1.45, w * 0.16, w * 0.16, 0, Math.PI, TAU); k.fill(); k.fillStyle = pc(p, "#d8b040", "#2a2a2a"); k.fillRect(x + w * 0.5 - 2, yb - h * 1.45 - w * 0.24, 4, w * 0.09);
  k.beginPath(); k.arc(x + w * 0.5 + 4, yb - h * 1.45 - w * 0.25, 6, 0.6, 5.4); k.fill();
  // loudspeaker horns on a pole
  k.strokeStyle = pc(p, "#8a8a80", "#18223a"); k.lineWidth = 5; k.beginPath(); k.moveTo(x + w * 1.12, yb); k.lineTo(x + w * 1.12, yb - h * 2.1); k.stroke();
  k.fillStyle = pc(p, "#d0ccc0", "#1c2440"); for (const sd of [-1, 1]) { k.beginPath(); k.moveTo(x + w * 1.12, yb - h * 2.05); k.lineTo(x + w * 1.12 + sd * 28, yb - h * 2.2); k.lineTo(x + w * 1.12 + sd * 30, yb - h * 1.98); k.closePath(); k.fill(); }
  if (lit(p)) { k.strokeStyle = p.ink; k.lineWidth = 2; k.strokeRect(x, yb - h, w, h); }
  // low wall + gate
  k.fillStyle = pc(p, "#e0dacb", "#162038"); k.fillRect(x - w * 0.2, yb - 18, w * 1.4, 18);
}
function plMid(k: C2, p: Pal) {
  // the estate edge on the horizon, with the road disappearing into it
  for (let r = 0; r < 3; r++) for (let i = 0; i < 30; i++) sawit(k, p, -100 + i * 44 + 22 * hash(i + r * 9) + r * 16, 880 + r * 12, 110 + r * 30 + 30 * hash(i * 3 + r), pc(p, r ? "#6e6650" : "#8a8270", r ? "#0c1428" : "#101a32"), { t: 0, seed: 800 + i + r * 40, sway: 0, fruit: r === 2 });
  k.fillStyle = pc(p, "#8e9466", "#0a1424"); k.fillRect(-100, 900, 1280, 1100);
  // laterite road (red) from the bottom-left into the estate
  k.fillStyle = LAT(p); k.beginPath(); for (let y = 880; y <= 2000; y += 20) { const r = ROAD(y); y === 880 ? k.moveTo(r.x - r.w / 2, y) : k.lineTo(r.x - r.w / 2, y); } for (let y = 2000; y >= 880; y -= 20) { const r = ROAD(y); k.lineTo(r.x + r.w / 2, y); } k.closePath(); k.fill();
  k.strokeStyle = LAT2(p); for (let i = 0; i < 2; i++) { k.beginPath(); for (let y = 890; y <= 2000; y += 20) { const r = ROAD(y), x = r.x + (i ? 0.22 : -0.22) * r.w; k.lineWidth = 1 + 6 * (y - 880) / 1040; y === 890 ? k.moveTo(x, y) : k.lineTo(x, y); } k.stroke(); }
  for (let i = 0; i < 6; i++) { const y = 1100 + i * 140, r = ROAD(y); k.fillStyle = WATER(p); k.beginPath(); k.ellipse(r.x + (hash(i) - 0.5) * r.w * 0.6, y, r.w * 0.08, r.w * 0.012 + 2, 0, 0, TAU); k.fill(); }
  // electric poles + sagging wires along the road (right side)
  const poles: P2[] = []; for (let i = 0; i < 7; i++) { const y = 900 + Math.pow(i / 6, 1.6) * 900, r = ROAD(y), h = 60 + 800 * Math.pow((y - 880) / 1040, 1.4); poles.push([r.x + r.w * 0.7, y - h]); k.strokeStyle = pc(p, "#6a6050", "#0a1020"); k.lineWidth = 2 + 14 * (y - 880) / 1040; k.beginPath(); k.moveTo(r.x + r.w * 0.7, y); k.lineTo(r.x + r.w * 0.7, y - h); k.stroke(); k.lineWidth *= 0.5; k.beginPath(); k.moveTo(r.x + r.w * 0.7 - h * 0.08, y - h * 0.94); k.lineTo(r.x + r.w * 0.7 + h * 0.08, y - h * 0.94); k.stroke(); }
  k.strokeStyle = pc(p, "#2a2420", "#04060c"); k.lineWidth = 1.4; for (let w2 = -1; w2 <= 1; w2 += 2) { k.beginPath(); for (let i = 0; i < poles.length - 1; i++) { const a = poles[i], b = poles[i + 1], dd = Math.abs(b[1] - a[1]); k.moveTo(a[0] + w2 * 6, a[1]); k.quadraticCurveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 20 + dd * 0.1, b[0] + w2 * 6, b[1]); } k.stroke(); }
  // houses: a far one, the surau (right), a big Melaka house with tiled stairs (left)
  rumahMelaka(k, p, 420, 925, 120, 150, 3, false);
  surau(k, p, 700, 990, 230);
  for (let i = 0; i < 5; i++) coconut(k, p, 640 + i * 90 + 30 * hash(i), 960 + 10 * hash(i * 2), 280 + 80 * hash(i * 3), (hash(i * 5) - 0.5) * 0.3, 900 + i, 0, pc(p, "#5c6444", "#081020"));
  rumahMelaka(k, p, -40, 1100, 420, 520, 7, true);
  banana(k, p, 410, 1110, 260, 4); banana(k, p, 1040, 1080, 300, 6);
  // road signs: green place sign CHABAU (crisp), a red BOMBA sign far down the road
  { const r = ROAD(1060), sx = r.x + r.w * 0.85; k.strokeStyle = pc(p, "#8a8a80", "#18223a"); k.lineWidth = 6; k.beginPath(); k.moveTo(sx, 1060); k.lineTo(sx, 940); k.stroke(); k.fillStyle = pc(p, "#1e6a3e", "#0c2030"); k.fillRect(sx - 90, 880, 180, 64); k.strokeStyle = pc(p, "#f4f0e0", "#5a6888"); k.lineWidth = 3; k.strokeRect(sx - 84, 886, 168, 52); signText(k, "CHABAU", sx, 913, 30, pc(p, "#f4f0e0", "#7a88a8")); }
  { const r = ROAD(905), sx = r.x - r.w * 1.6; k.strokeStyle = pc(p, "#8a8a80", "#18223a"); k.lineWidth = 2; k.beginPath(); k.moveTo(sx, 905); k.lineTo(sx, 878); k.stroke(); k.fillStyle = pc(p, "#c42a1e", "#2a1424"); k.fillRect(sx - 26, 862, 52, 18); signText(k, "BOMBA", sx, 871, 11, pc(p, "#fff4e0", "#7a6070")); }
  // verges: grass, lalang, a culvert, a parked kapcai by the house, bougainvillea, a clothesline post, kampung fence
  grassTufts(k, p, -100, 1180, 950, 1200, 70, 5, 30, 0, 0.1);
  k.fillStyle = pc(p, "#b8b0a0", "#1a2238"); k.beginPath(); k.ellipse(860, 1290, 50, 30, 0, 0, TAU); k.fill(); k.fillStyle = pc(p, "#1a1410", "#04060c"); k.beginPath(); k.ellipse(860, 1292, 36, 20, 0, 0, TAU); k.fill();
  k.strokeStyle = WOOD2(p); k.lineWidth = 4; k.beginPath(); for (let i = 0; i < 12; i++) { const x = 760 + i * 40; k.moveTo(x, 1180); k.lineTo(x, 1110); } k.moveTo(760, 1125); k.lineTo(1200, 1125); k.moveTo(760, 1155); k.lineTo(1200, 1155); k.stroke();
  litter(k, p, -100, 1180, 1300, 2000, 80, 9, 1.6);
}
function placeShot(): Shot {
  return {
    name: "place", a: PA, b: PB, dust: 0.15,
    draw: (c, p, u, t, L) => {
      const br = breeze(t);
      L(0.4); cached(c, p, "h12a_pl_sky", -100, -100, 1280, 1000, 0.5, (k) => plSky(k, p));
      glowDot(c, 930, 760, 420, lit(p) ? 0.6 : 0.3, "255,200,150"); c.fillStyle = pc(p, "#fff0d0", "#6a5a60"); c.beginPath(); c.arc(930, 790, 34, Math.PI, TAU); c.fill();
      for (let i = 0; i < 6; i++) { const q = (t * 0.06 + i * 0.19) % 1; flyer(c, lerp(1160, -80, q), 300 + 40 * i + 16 * Math.sin(q * 8 + i), 8, 0.5 + 0.5 * Math.sin(t * 11 + i), pc(p, "#3a3430", "#03050c")); }
      L(0.8); cached(c, p, "h12a_pl_mid", -100, 400, 1280, 1620, 0.6, (k) => plMid(k, p));
      // living kampung: kitchen smoke, a lit window breathing, chickens, cat on the tiled stairs, clothesline, lalang swaying, a kapcai riding toward the estate
      for (const [sx, sy] of [[80, 640], [470, 800]] as P2[]) for (let i = 0; i < 6; i++) { const q = ((t * 0.14 + i / 6) % 1); c.fillStyle = pc(p, `rgba(226,222,212,${0.4 * (1 - q)})`, `rgba(60,70,100,${0.32 * (1 - q)})`); c.beginPath(); c.arc(sx + q * 40 * br + 6 * Math.sin(t + i), sy - q * 120, 5 + q * 18, 0, TAU); c.fill(); }
      glowDot(c, 200, 845, 40, lit(p) ? 0.25 : 0.45, "255,210,150");
      for (let i = 0; i < 4; i++) chicken(c, p, 480 + i * 60 + 20 * Math.sin(t * 0.3 + i), 1180 + (i % 2) * 22, 34, t, i, i % 2 ? -1 : 1);
      { c.fillStyle = pc(p, "#6a5240", "#04060c"); c.beginPath(); c.ellipse(150, 970, 18, 10, 0, 0, TAU); c.fill(); c.beginPath(); c.arc(166, 960, 8, 0, TAU); c.fill(); c.strokeStyle = c.fillStyle as string; c.lineWidth = 3; c.beginPath(); c.moveTo(134, 970); c.quadraticCurveTo(122, 960 + 6 * Math.sin(t * 1.2), 126, 950); c.stroke(); }
      fogBand(c, p, 905, 40, lit(p) ? 0.3 : 0.32, t, 4);
      L(1.2); grassTufts(c, p, -120, 1200, 1700, 2000, 30, 21, 160, t, 0.4 * br);
      fg(c, p, L, () => { coconut(c, p, -60, 1700, 1500, 0.12, 9, br * 2); }, 7);
    },
    lights: () => [{ k: "spot", x: 930, y: 780, r: 900, i: 0.6, col: SUNRISE }, { k: "spot", x: 300, y: 950, r: 700, i: 0.4, col: DUSK }, { k: "spot", x: 600, y: 1300, r: 800, i: 0.3, col: SUNRISE }, { k: "spot", x: 540, y: 1800, r: 600, i: 0.15, col: CLOUD }],
    amb: () => 0.26,
    cam: cuts([{ a: PA, z0: 1.05, z1: 1.14, cx0: 540, cy0: 960, cx1: 560, cy1: 940 }], PB),
  };
}

// ================================================================== the estate in one-point perspective (kebun B, gelap, search B)
type Est = { vx: number; vy: number; h: number; f: number };
type PalmQ = { X: number; Z: number; seed: number };
const prj = (E: Est, X: number, Z: number) => ({ x: E.vx + (X * E.f) / Z, y: E.vy + (E.h * E.f) / Z, s: E.f / Z });
const palmCol = (p: Pal, Z: number) => { const f = clamp((Z - 8) / 60); return lit(p) ? `rgb(${Math.round(lerp(40, 160, f))},${Math.round(lerp(34, 150, f))},${Math.round(lerp(24, 126, f))})` : `rgb(${Math.round(lerp(3, 26, f))},${Math.round(lerp(5, 36, f))},${Math.round(lerp(10, 58, f))})`; };
function palmGrid(rows: [number, number][], zmax: number, seed0: number): PalmQ[] {
  const r: PalmQ[] = []; rows.forEach(([X, z0], ri) => { for (let Z = z0; Z < zmax; Z += 9) r.push({ X: X + (hash(seed0 + ri * 7 + Z) - 0.5) * 0.6, Z, seed: seed0 + ri * 31 + Z }); });
  return r.sort((a, b) => b.Z - a.Z);
}
function estPalm(c: C2, p: Pal, E: Est, q: PalmQ, t: number, sway: number) { const P = prj(E, q.X, q.Z); if (P.x < -600 || P.x > 1700) return; sawit(c, p, P.x, P.y, 5.6 * P.s, palmCol(p, q.Z), { t, seed: q.seed, sway, fruit: q.Z < 40 }); }
function veil(k: C2, p: Pal, y0: number, y1: number, a: number) { const g = k.createLinearGradient(0, y0, 0, y1); const col = lit(p) ? "214,206,188" : "40,52,78"; g.addColorStop(0, `rgba(${col},0)`); g.addColorStop(0.5, `rgba(${col},${a})`); g.addColorStop(1, `rgba(${col},0)`); k.fillStyle = g; k.fillRect(-200, y0, 1480, y1 - y0); }

// E1: walking eye level along a harvesting path
const E1: Est = { vx: 560, vy: 800, h: 1.5, f: 1000 };
const E1_PALMS = palmGrid([[-4.6, 10], [4.4, 12], [-11.5, 14], [12, 16], [-19, 18], [20, 20], [-27, 22], [28, 24]], 92, 0);
const E1_LIVE = (q: PalmQ) => q.Z <= 14.5;
function e1Sky(k: C2, p: Pal) {
  const g = k.createLinearGradient(0, -100, 0, 900); g.addColorStop(0, pc(p, "#a4a28e", "#03060e")); g.addColorStop(0.6, pc(p, "#d6ccb0", "#0e1628")); g.addColorStop(1, pc(p, "#e2d4b4", "#18223a")); k.fillStyle = g; k.fillRect(-100, -100, 1280, 1000);
}
function e1Far(k: C2, p: Pal) {
  let band = 90;
  for (const q of E1_PALMS) { if (E1_LIVE(q)) continue; while (q.Z < band - 18) { veil(k, p, 560, 860, lit(p) ? 0.16 : 0.2); band -= 18; }
    const P = prj(E1, q.X, q.Z); if (P.x < -400 || P.x > 1500) continue; estPalm(k, p, E1, q, 0, 0);
    k.fillStyle = palmCol(p, q.Z + 6); k.beginPath(); k.ellipse(P.x + 1.8 * P.s * Math.sign(q.X), P.y + 2, 1.6 * P.s, 0.18 * P.s, 0, Math.PI, TAU); k.fill(); }
}
function e1Ground(k: C2, p: Pal) {
  const L = lit(p);
  const g = k.createLinearGradient(0, 790, 0, 2020); g.addColorStop(0, pc(p, "#a49a80", "#141d30")); g.addColorStop(0.3, pc(p, "#8e8064", "#0d1424")); g.addColorStop(1, pc(p, "#6e5f48", "#080c18")); k.fillStyle = g; k.fillRect(-100, 790, 1280, 1240);
  const pL = (Z: number) => prj(E1, -1.0, Z), pR = (Z: number) => prj(E1, 0.9, Z);
  k.fillStyle = pc(p, "#bca888", "#18233a"); k.beginPath(); k.moveTo(pL(0.4).x, pL(0.4).y);
  for (let Z = 0.46; Z < 80; Z *= 1.15) { const a = pL(Z); k.lineTo(a.x + 6 * Math.sin(Z), a.y); } for (let Z = 80; Z > 0.4; Z /= 1.15) { const a = pR(Z); k.lineTo(a.x + 6 * Math.sin(Z * 1.3), a.y); } k.closePath(); k.fill();
  k.strokeStyle = pc(p, "rgba(60,48,32,0.6)", "rgba(4,6,12,0.7)");
  for (const X of [-0.35, 0.25]) { k.beginPath(); for (let Z = 0.5; Z < 70; Z *= 1.08) { const a = prj(E1, X, Z); k.lineWidth = Math.max(0.6, Math.min(5, 0.05 * a.s)); Z === 0.5 ? k.moveTo(a.x, a.y) : k.lineTo(a.x, a.y); } k.stroke(); }
  for (let i = 0; i < 700; i++) { const Z = 0.5 * Math.pow(100, hash(i * 1.37)), X = (hash(i * 2.91) - 0.5) * 2.2 * Z * 0.75, a = prj(E1, X, Z); if (a.y > 2030 || a.x < -120 || a.x > 1200) continue;
    const s = Math.min(28, 0.1 * a.s * (0.5 + hash(i * 5.3))); k.save(); k.translate(a.x, a.y); k.rotate((hash(i * 7.7) - 0.5) * 1.2); k.scale(1, 0.5);
    k.fillStyle = pc(p, hash(i) > 0.5 ? "#8e7550" : "#6e5c40", "#0b1120"); k.beginPath(); k.moveTo(-s, 0); k.quadraticCurveTo(0, -s * 0.3, s, 0); k.quadraticCurveTo(0, s * 0.3, -s, 0); k.fill(); k.restore(); }
  for (const X of [-2.6, 2.9]) for (let Z = 2.4; Z < 60; Z *= 1.22) { const a = prj(E1, X + (hash(Z) - 0.5) * 0.4, Z); if (a.y > 2030) continue; deadFrond(k, p, a.x - 1.2 * a.s, a.y + 0.05 * a.s, 2.6 * a.s, (X < 0 ? 0.12 : -0.1) + (hash(Z * 3) - 0.5) * 0.3, 40 + Z); deadFrond(k, p, a.x - 0.8 * a.s, a.y, 2.2 * a.s, (hash(Z * 7) - 0.5) * 0.4, 70 + Z); }
  fruitlets(k, p, 300, 860, 1060, 1260, 34, 5, 6); fruitlets(k, p, 520, 640, 860, 900, 20, 9, 2.6);
  // drain (parit) on the right
  k.fillStyle = pc(p, "#3e3a2e", "#03060c"); k.beginPath();
  for (let Z = 1.5; Z < 70; Z *= 1.1) { const a = prj(E1, 3.4, Z); Z === 1.5 ? k.moveTo(a.x, a.y) : k.lineTo(a.x, a.y); } for (let Z = 70; Z > 1.5; Z /= 1.1) { const a = prj(E1, 4.3, Z); k.lineTo(a.x, a.y); } k.closePath(); k.fill();
  if (L) { k.strokeStyle = p.ink; k.lineWidth = 2; k.beginPath(); for (let Z = 1.5; Z < 70; Z *= 1.1) { const a = prj(E1, 3.4, Z); Z === 1.5 ? k.moveTo(a.x, a.y) : k.lineTo(a.x, a.y); } k.stroke(); }
  for (let i = 0; i < 18; i++) { const Z = 2 + i * 1.6, a = prj(E1, 3.3, Z); fiddlehead(k, p, a.x, a.y, 0.5 * a.s, -0.3); fern(k, p, a.x - 0.1 * a.s, a.y, 0.6 * a.s, -2.2 + 0.4 * hash(i), 0, LEAF(p), Math.max(1, 0.01 * a.s)); }
  // termite mound, an old wheelbarrow, fruit bunches waiting at the path edge
  { const a = prj(E1, 6.2, 11); k.fillStyle = pc(p, "#9a7a56", "#0b1222"); k.beginPath(); k.moveTo(a.x - 0.6 * a.s, a.y); k.quadraticCurveTo(a.x - 0.3 * a.s, a.y - 0.9 * a.s, a.x, a.y - 1.3 * a.s); k.quadraticCurveTo(a.x + 0.25 * a.s, a.y - 0.8 * a.s, a.x + 0.55 * a.s, a.y); k.closePath(); k.fill(); if (L) { k.strokeStyle = p.ink; k.lineWidth = 1.5; k.stroke(); } }
  { const a = prj(E1, -3.1, 14); k.fillStyle = pc(p, "#5a5448", "#060a14"); k.beginPath(); k.moveTo(a.x - 0.6 * a.s, a.y - 0.55 * a.s); k.lineTo(a.x + 0.4 * a.s, a.y - 0.6 * a.s); k.lineTo(a.x + 0.25 * a.s, a.y - 0.25 * a.s); k.lineTo(a.x - 0.45 * a.s, a.y - 0.25 * a.s); k.closePath(); k.fill(); k.beginPath(); k.arc(a.x + 0.42 * a.s, a.y - 0.15 * a.s, 0.15 * a.s, 0, TAU); k.fill(); }
  { const a = prj(E1, -1.5, 5.2); tandan(k, p, a.x, a.y, 0.32 * a.s, 3); tandan(k, p, a.x + 0.4 * a.s, a.y + 3, 0.27 * a.s, 4); const b = prj(E1, 1.7, 9); tandan(k, p, b.x, b.y, 0.32 * b.s, 7); }
  for (const q of E1_PALMS) if (E1_LIVE(q)) { const P = prj(E1, q.X, q.Z); for (let i = 0; i < 4; i++) fern(k, p, P.x + (i - 1.5) * 0.25 * P.s, P.y, 0.7 * P.s * (0.7 + 0.4 * hash(i + q.seed)), -0.6 + i * 0.35 + (q.X < 0 ? 0.2 : -0.6), 0, pc(p, "#5a6440", "#0a1222"), 1.4); }
  // big near trunks at both edges
  { const a = prj(E1, -1.45, 2.2); palmTrunk(k, p, a.x, -150, a.y, 0.62 * a.s, 11); for (let i = 0; i < 5; i++) fern(k, p, a.x + 0.25 * a.s + i * 22, a.y + 4, 120 + 40 * hash(i), -0.9 + i * 0.22, 0, pc(p, "#5f6a40", "#0b1424"), 2);
    k.fillStyle = pc(p, "rgba(246,240,226,0.9)", "rgba(120,140,180,0.45)"); k.fillRect(a.x - 70, a.y - 470, 150, 14); }
  { const a = prj(E1, 1.05, 2.45); palmTrunk(k, p, a.x, -150, a.y, 0.6 * a.s, 23); fern(k, p, a.x - 0.3 * a.s, a.y + 4, 140, -1.7, 0, pc(p, "#5f6a40", "#0b1424"), 2); fern(k, p, a.x - 0.36 * a.s, a.y + 8, 110, -1.25, 0, pc(p, "#5f6a40", "#0b1424"), 2); }
  deadFrond(k, p, -120, 1740, 700, -0.08, 91); deadFrond(k, p, 520, 1860, 600, -0.16, 93);
  for (let i = 0; i < 5; i++) fern(k, p, 140 + i * 210 + 60 * hash(i * 2), 1990, 200 + 80 * hash(i), -1.7 + 0.5 * hash(i * 3), 0, pc(p, "#56603a", "#0b1424"), 3);
}
/** E1 world: sky + far rows + ground (cached) + the live mid-row palms; night adds the moon and stars */
function drawE1(c: C2, p: Pal, L: (d: number) => void, t: number, night: number) {
  const br = breeze(t);
  L(0.5); cached(c, p, "h12a_e1_sky", -100, -100, 1280, 1000, 0.4, (k) => e1Sky(k, p));
  if (night > 0.01) { c.save(); c.globalAlpha = night; glowDot(c, 820, 170, 200, lit(p) ? 0.6 : 0.4, "220,230,255"); c.fillStyle = pc(p, "#fbf6e8", "#c8d6f4"); c.beginPath(); c.arc(820, 170, 26, 0, TAU); c.fill(); if (!lit(p)) for (let i = 0; i < 40; i++) { c.fillStyle = `rgba(220,228,255,${0.15 + 0.35 * hash(i * 3.3)})`; c.fillRect(300 + hash(i) * 700, -80 + hash(i * 7.1) * 600, 2, 2); } c.restore(); }
  L(0.7); cached(c, p, "h12a_e1_far", -100, -250, 1280, 1150, 0.6, (k) => e1Far(k, p));
  fogBand(c, p, 790, 80, (lit(p) ? 0.3 : 0.36) * (0.5 + mist(t)), t, 2);
  L(1); cached(c, p, "h12a_e1_gnd", -100, -150, 1280, 2180, 0.6, (k) => e1Ground(k, p));
  for (const q of E1_PALMS) if (E1_LIVE(q)) estPalm(c, p, E1, q, t, 0.7 * br);
  // drain glints sliding slowly
  for (let i = 0; i < 12; i++) { const Z = 2 + i * 2.6 + ((t * 0.3 + i * 0.37) % 1) * 0.6, a = prj(E1, 3.85, Z), tw = 0.5 + 0.5 * Math.sin(t * 1.6 + i * 2.3);
    c.fillStyle = pc(p, `rgba(255,252,236,${0.35 + 0.5 * tw})`, `rgba(160,185,240,${0.2 + 0.4 * tw})`); c.fillRect(a.x - 0.18 * a.s, a.y - 1, 0.36 * a.s * (0.5 + tw * 0.5), Math.max(1.2, 0.02 * a.s)); }
}

// ================================================================== side world (kebun A + C, search A): palm rows seen side-on along the estate edge
const SGY = 1200; // walking line (harvesting path) in side view
function swFar(k: C2, p: Pal) {
  for (let r = 0; r < 4; r++) { for (let i = 0; i < 22; i++) sawit(k, p, -160 + i * 66 + 33 * (r % 2) + 14 * hash(i + r * 5), 930 + r * 34, 260 + r * 90 + 40 * hash(i * 3 + r), palmCol(p, 70 - r * 16), { t: 0, seed: 400 + i + r * 30, sway: 0, fruit: r > 1 }); veil(k, p, 760 + r * 30, 1000 + r * 30, lit(p) ? 0.18 : 0.22); }
}
function swGround(k: C2, p: Pal, road: boolean) {
  const g = k.createLinearGradient(0, 1020, 0, 2020); g.addColorStop(0, pc(p, "#9a8e74", "#111a2c")); g.addColorStop(1, pc(p, "#6e5f48", "#070b16")); k.fillStyle = g; k.fillRect(-100, 1040, 1280, 1000);
  litter(k, p, -100, 1180, 1050, 1150, 120, 3, 1);
  for (let i = 0; i < 12; i++) deadFrond(k, p, -140 + i * 110, 1090 + 20 * hash(i), 260 + 60 * hash(i * 2), (hash(i * 3) - 0.5) * 0.2, 60 + i);
  // the path / estate road: packed laterite with ruts (wider + redder for the road)
  k.fillStyle = road ? LAT(p) : pc(p, "#b8a484", "#16203a"); k.beginPath(); k.moveTo(-100, 1150); k.bezierCurveTo(300, 1140, 700, 1160, 1180, 1146); k.lineTo(1180, road ? 1300 : 1250); k.bezierCurveTo(700, road ? 1310 : 1262, 300, road ? 1296 : 1250, -100, road ? 1306 : 1256); k.closePath(); k.fill();
  k.strokeStyle = road ? LAT2(p) : pc(p, "rgba(90,70,46,0.5)", "rgba(0,0,0,0.4)"); k.lineWidth = 4; k.beginPath(); k.moveTo(-100, 1196); k.bezierCurveTo(300, 1188, 700, 1206, 1180, 1192); k.moveTo(-100, 1240); k.bezierCurveTo(300, 1232, 700, 1250, 1180, 1236); k.stroke();
  for (const [x, w] of [[260, 70], [820, 90]] as P2[]) { k.fillStyle = WATER(p); k.beginPath(); k.ellipse(x, road ? 1270 : 1226, w, 9, 0, 0, TAU); k.fill(); }
  fruitlets(k, p, -80, 1160, 1160, 1250, 40, 13, 4.5);
  // the drain with pucuk paku on its bank (what she came for)
  const dy = road ? 1350 : 1300; k.fillStyle = pc(p, "#3e3a2e", "#03060c"); k.fillRect(-100, dy, 1280, 46); k.fillStyle = WATER(p); k.fillRect(-100, dy + 14, 1280, 26); if (lit(p)) { k.strokeStyle = p.ink; k.lineWidth = 2; k.beginPath(); k.moveTo(-100, dy); k.lineTo(1180, dy); k.stroke(); }
  for (let i = 0; i < 40; i++) { const x = -80 + i * 32 + 14 * hash(i); fiddlehead(k, p, x, dy + 2, 40 + 30 * hash(i * 2), (hash(i * 3) - 0.5) * 0.8); if (i % 2) fern(k, p, x + 10, dy + 4, 70 + 30 * hash(i), -Math.PI / 2 + (hash(i * 5) - 0.5) * 2, 0, LEAF(p), 1.4); }
  for (let i = 0; i < 14; i++) fern(k, p, -80 + i * 92 + 30 * hash(i * 7), dy + 60 + 10 * hash(i), 110 + 50 * hash(i * 3), -Math.PI / 2 + (hash(i) - 0.5) * 2.2, 0, LEAF2(p), 2);
  litter(k, p, -100, 1180, dy + 60, 2020, 140, 17, 1.8);
  tandan(k, p, 120, 1150, 60, 2); tandan(k, p, 980, 1146, 54, 5);
  // a broken plank bridge over the drain + a rusty drum
  k.fillStyle = WOOD2(p); k.fillRect(620, dy - 6, 120, 14); k.fillRect(640, dy + 10, 110, 12);
  k.fillStyle = RUST(p); k.fillRect(1010, dy - 120, 80, 110); k.fillStyle = pc(p, "#6a3a22", "#120c18"); k.beginPath(); k.ellipse(1050, dy - 120, 40, 10, 0, 0, TAU); k.fill();
}
const SW_MID: { x: number; h: number; seed: number }[] = [-120, 210, 520, 840, 1150].map((x, i) => ({ x, h: 900 + 80 * hash(i * 3), seed: 470 + i }));
function drawSideWorld(c: C2, p: Pal, L: (d: number) => void, t: number, road: boolean, night: number) {
  const br = breeze(t);
  L(0.5); cached(c, p, "h12a_e1_sky", -100, -100, 1280, 1000, 0.4, (k) => e1Sky(k, p));
  if (night > 0.01) { c.save(); c.globalAlpha = night; glowDot(c, 300, 200, 200, lit(p) ? 0.6 : 0.4, "220,230,255"); c.fillStyle = pc(p, "#fbf6e8", "#c8d6f4"); c.beginPath(); c.arc(300, 200, 24, 0, TAU); c.fill(); c.restore(); }
  L(0.7); cached(c, p, "h12a_sw_far", -100, 300, 1280, 900, 0.55, (k) => swFar(k, p));
  fogBand(c, p, 1000, 90, (lit(p) ? 0.3 : 0.36) * (0.5 + mist(t)), t, 3);
  L(1); cached(c, p, road ? "h12a_sw_gnd_r" : "h12a_sw_gnd", -100, 1000, 1280, 1040, 0.6, (k) => swGround(k, p, road));
  for (const m of SW_MID) { sawit(c, p, m.x, SGY - 70, m.h, palmCol(p, 9), { t, seed: m.seed, sway: 0.7 * br, fruit: true }); }
}

// ================================================================== 3 KEBUN: [makYah] she walks the estate edge picking pucuk paku → [sawit] deep rows → [parang] she turns back, searching
const [KA, KB] = SHOT_RANGE("kebun"), MAKYAH = CUE("makYah"), SAWIT = CUE("sawit"), PARANG = CUE("parang");
const EW = sizeFor("elder", "wide"), EM = Math.round(sizeFor("elder", "medium") * 0.82);
const kPh = (t: number) => walkPhase(t) ?? (TAU * (t - KA)) / 1.4;
const K_STR = 0.85;
function kebunShot(): Shot {
  const K2 = SAWIT, K3 = PARANG;
  const xA = (t: number) => 170 + walkDistance(kPh(t) - kPh(KA), EW, { age: "elder", stride: K_STR });
  const dB = (t: number) => walkDistance(kPh(t) - kPh(K2), 1.58, { age: "elder", stride: K_STR });
  const xC = (t: number) => 800 - walkDistance(kPh(t) - kPh(K3), EM, { age: "elder", stride: 0.38 });
  return {
    name: "kebun", a: KA, b: KB, dust: 0.5,
    draw: (c, p, u, t, L) => {
      const br = breeze(t);
      if (t < K2) { // A: side-on along the estate edge, afternoon shafts, she walks with her basket
        drawSideWorld(c, p, L, t, false, 0);
        for (let i = 0; i < 2; i++) butterfly(c, 300 + 260 * i + 120 * Math.sin(t * 0.5 + i * 3), 1060 + 40 * Math.sin(t * 0.9 + i), 9, t + i, pc(p, i ? "#e8c040" : "#f0ece0", "#3a3622"));
        dragonfly(c, p, 860 + 40 * Math.sin(t * 0.7), 1270 + 10 * Math.sin(t * 1.3), 18, t);
        // footprints she leaves in the soft path (footPlant: stance feet stay where they landed)
        const ph = kPh(t), ph0 = kPh(KA); for (let k = 0; k < 8; k++) { const php = ph - k * Math.PI; if (php < ph0) break; const fp = footPlant(php - ph0, EW, { age: "elder", stride: K_STR }); const fx = 170 + fp.ground; if (k === 0) continue;
          c.fillStyle = shade(p, 0.28 * (1 - k / 9)); c.beginPath(); c.ellipse(fx + 0.04 * EW, SGY + 4 + (k % 2) * 6, 0.06 * EW, 0.008 * EW, 0, 0, TAU); c.fill(); }
        const x = xA(t); groundShadow(c, p, x, SGY + 4, 0.17 * EW, 0.02 * EW, 0.4);
        makcik(c, p, x, SGY, EW, p.fig, { dir: 1, walk: ph, stride: K_STR, age: "elder", idle: { t, seed: 7, amount: 0.5 } }, { t, act: "walk", basket: true, seed: 7 });
        L(1.3); for (let i = 0; i < 6; i++) fern(c, p, -100 + i * 240, 1990, 280, -Math.PI / 2 + (i % 2 ? 0.7 : -0.7), br * 3 * Math.sin(t * 0.7 + i), LEAF2(p), 3);
        fg(c, p, L, () => { palmTrunk(c, p, 1100, -200, 2000, 300, 41); }, 6);
        return;
      }
      if (t < K3) { // B: one-point down the harvesting path, she walks into the rows (small), a monitor lizard by the drain
        drawE1(c, p, L, t, 0);
        { const q = sst(K2, K3 + 1, t), a = prj(E1, 3.0, lerp(5.5, 7.5, q)), s = a.s; c.save(); c.translate(a.x, a.y); c.scale(-1, 1); c.fillStyle = pc(p, "#4a4a36", "#060a14");
          c.beginPath(); c.ellipse(0, -0.06 * s, 0.35 * s, 0.07 * s, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(0.38 * s, -0.08 * s, 0.1 * s, 0.05 * s, 0.1, 0, TAU); c.fill();
          c.strokeStyle = c.fillStyle as string; c.lineWidth = 0.04 * s; c.beginPath(); c.moveTo(-0.3 * s, -0.05 * s); c.quadraticCurveTo(-0.7 * s, -0.02 * s + 0.04 * s * Math.sin(t * 2), -0.95 * s, 0); for (const lx of [-0.2, 0.2]) { c.moveTo(lx * s, -0.05 * s); c.lineTo(lx * s + 0.06 * s * Math.sin(t * 4 + lx * 9), 0); } c.stroke(); c.restore(); }
        const d = dB(t), X = -0.15 + 0.22 * d, Z = 5.2 + 0.95 * d, P = prj(E1, X, Z), h = 1.58 * P.s;
        groundShadow(c, p, P.x, P.y + 2, 0.17 * h, 0.02 * h, 0.4);
        makcik(c, p, P.x, P.y, h, p.fig, { dir: 1, walk: kPh(t), stride: K_STR, age: "elder", idle: { t, seed: 7, amount: 0.5 } }, { t, act: "walk", basket: true, seed: 7 });
        for (let i = 0; i < 3; i++) butterfly(c, 400 + 200 * i + 80 * Math.sin(t * 0.6 + i), 900 + 30 * Math.sin(t + i * 2), 7, t + i * 3, pc(p, "#e8c040", "#3a3622"));
        L(1.3); fg(c, p, L, () => { for (let i = 0; i < 4; i++) leaf(c, p, 1100 - i * 26, 80 + i * 60, 180, Math.PI * 0.75 + 0.06 * Math.sin(t * 0.8 + i) * br, 0.22, p.fig, false); }, 7);
        return;
      }
      // C: closer: she turns back into the rows, bent, searching the ground for the parang; the empty sheath swings at her hip
      drawSideWorld(c, p, L, t, false, 0);
      const x = xC(t), GY = 1430;
      L(1.05); for (let i = 0; i < 9; i++) fern(c, p, 100 + i * 120 + 30 * hash(i * 3), GY + 20, 160 + 70 * hash(i), -Math.PI / 2 + (hash(i * 5) - 0.5) * 1.6, br * 2 * Math.sin(t * 0.8 + i), i % 2 ? LEAF(p) : LEAF3(p), 2.2);
      groundShadow(c, p, x, GY + 4, 0.17 * EM, 0.02 * EM, 0.45);
      makcik(c, p, x, GY, EM, p.fig, { dir: -1, walk: kPh(t), stride: 0.38, age: "elder", head: 0.25, idle: { t, seed: 7, amount: 0.5 } }, { t, act: "search", basket: true, seed: 7 });
      // fronds she parts with her hand: two near ferns bend away when her hand passes
      const part = 0.5 + 0.5 * Math.sin(t * 1.3); for (let i = 0; i < 3; i++) fern(c, p, x - 0.32 * EM + i * 30, GY + 30, 220, -Math.PI / 2 - 0.5 - 0.35 * part + i * 0.3, br * 2 * Math.sin(t + i), LEAF2(p), 2.4);
      L(1.3); for (let i = 0; i < 6; i++) fern(c, p, -100 + i * 240, 2000, 300, -Math.PI / 2 + (i % 2 ? 0.7 : -0.7), br * 3 * Math.sin(t * 0.7 + i), LEAF2(p), 3);
      fg(c, p, L, () => { palmTrunk(c, p, -40, -200, 2000, 280, 43); }, 6);
    },
    lights: (u, t) => {
      const sun = (x: number, tx: number): Light => ({ k: "cone", ox: x, oy: -100, tx, ty: 1250, w: 160, r: 1500, i: 0.55, col: NOON, beam: 0.55 });
      if (t < K2) return [sun(900, 640), sun(300, 120), { k: "spot", x: 540, y: 900, r: 900, i: 0.4, col: NOON }, { k: "spot", x: 540, y: 1600, r: 700, i: 0.2, col: CLOUD }];
      if (t < K3) return [sun(820, 640), sun(200, 420), { k: "spot", x: 560, y: 800, r: 700, i: 0.45, col: NOON }, { k: "spot", x: 560, y: 1300, r: 700, i: 0.3, col: NOON }];
      return [{ k: "cone", ox: 1000, oy: -100, tx: 600, ty: 1300, w: 200, r: 1700, i: 0.5, col: DUSK, beam: 0.5 }, { k: "spot", x: 600, y: 900, r: 800, i: 0.4, col: DUSK }, { k: "spot", x: 540, y: 1500, r: 700, i: 0.2, col: CLOUD }];
    },
    amb: (u, t) => (t < K3 ? 0.3 : 0.24),
    cam: cuts([{ a: KA, z0: 1.05, z1: 1.1, cx0: 470, cy0: 930, cx1: 640, cy1: 930 }, { a: K2, z0: 1.12, z1: 1.2, cx0: 560, cy0: 900, cx1: 580, cy1: 880 }, { a: K3, z0: 1.06, z1: 1.18, cx0: 600, cy0: 960, cx1: 560, cy1: 1000 }], KB),
  };
}

// ================================================================== 4 GELAP: the light drops fast; [gelap] she stands lost among identical rows → [sesat] high wide: tiny figure, rows every way
const [GA, GB] = SHOT_RANGE("gelap"), GELAP = CUE("gelap"), SESAT = CUE("sesat");
const E2: Est = { vx: 540, vy: 330, h: 12, f: 900 };
const E2_PALMS: PalmQ[] = (() => { const r: PalmQ[] = []; for (let iz = 0; iz < 12; iz++) for (let ix = -9; ix <= 9; ix++) { const Z = 9 + iz * 4.5, X = ix * 4.5 + (iz % 2) * 2.25 + 2.25; if (Math.abs(X) < 2.6 || Math.abs(Z - 15) < 3.2) continue; r.push({ X: X + (hash(ix * 7 + iz) - 0.5) * 0.4, Z: Z + (hash(ix + iz * 9) - 0.5) * 0.4, seed: 900 + ix * 13 + iz * 3 }); } return r.sort((a, b) => b.Z - a.Z); })();
function e2World(k: C2, p: Pal) {
  const g = k.createLinearGradient(0, -100, 0, 400); g.addColorStop(0, pc(p, "#9c8c8a", "#03060e")); g.addColorStop(1, pc(p, "#d8b49a", "#151c34")); k.fillStyle = g; k.fillRect(-100, -100, 1280, 500);
  const gg = k.createLinearGradient(0, 320, 0, 2020); gg.addColorStop(0, pc(p, "#9a9076", "#111a2c")); gg.addColorStop(1, pc(p, "#7a6a50", "#080c18")); k.fillStyle = gg; k.fillRect(-100, 320, 1280, 1720);
  // crossing harvesting paths (one along Z, one along X) meeting where she stands
  k.fillStyle = pc(p, "#b4a282", "#18233a"); k.beginPath(); { const a = prj(E2, -1, 2), b = prj(E2, -1, 80), c2 = prj(E2, 1, 80), d = prj(E2, 1, 2); k.moveTo(a.x, a.y); k.lineTo(b.x, b.y); k.lineTo(c2.x, c2.y); k.lineTo(d.x, d.y); } k.fill();
  k.beginPath(); { const a = prj(E2, -60, 14), b = prj(E2, 60, 14), c2 = prj(E2, 60, 16), d = prj(E2, -60, 16); k.moveTo(a.x, a.y); k.lineTo(b.x, b.y); k.lineTo(c2.x, c2.y); k.lineTo(d.x, d.y); } k.fill();
  for (let i = 0; i < 900; i++) { const Z = 3 + Math.pow(hash(i * 1.37), 1.4) * 60, X = (hash(i * 2.91) - 0.5) * 2 * Z, a = prj(E2, X, Z); if (a.y > 2030 || a.x < -120 || a.x > 1200) continue; const s = Math.min(16, 0.08 * a.s);
    k.fillStyle = pc(p, hash(i) > 0.5 ? "#8e7550" : "#6e5c40", "#0b1120"); k.beginPath(); k.ellipse(a.x, a.y, s, s * 0.4, hash(i * 3) * 3, 0, TAU); k.fill(); }
  let band = 60;
  for (const q of E2_PALMS) { while (q.Z < band - 9) { veil(k, p, 240, 520, lit(p) ? 0.12 : 0.16); band -= 9; }
    const P = prj(E2, q.X, q.Z); if (P.x < -500 || P.x > 1600) continue; deadFrond(k, p, P.x - 1.4 * P.s, P.y + 0.3 * P.s, 2.4 * P.s, 0.08, q.seed); groundShadow(k, p, P.x, P.y, 0.9 * P.s, 0.2 * P.s, 0.3);
    sawit(k, p, P.x, P.y, 5.4 * P.s, palmCol(p, q.Z * 1.4), { t: 0, seed: q.seed, sway: 0, fruit: q.Z < 25 }); }
}
function gelapShot(): Shot {
  const dark = (t: number) => sst(GELAP - 0.4, GB, t); // 0 = last dusk, 1 = night falling
  return {
    name: "gelap", a: GA, b: GB, dust: 0.25,
    draw: (c, p, u, t, L) => {
      const cr = cricketsOn(t);
      if (t < SESAT) { // A: lost among identical rows (E1 world from her eye line), head turning slowly
        drawE1(c, p, L, t, dark(t) * 0.8);
        const P = prj(E1, 0.05, 3.3), h = 1.58 * P.s, look = Math.sin((t - GA) * 1.3);
        groundShadow(c, p, P.x, P.y + 3, 0.17 * h, 0.02 * h, 0.4);
        makcik(c, p, P.x, P.y, h, p.fig, { dir: look > 0 ? 1 : -1, head: -0.05 + 0.08 * Math.abs(look), age: "elder", idle: { t, seed: 7, amount: 0.6 } }, { t, act: "lost", basket: true, dazed: 0.3 + 0.4 * dark(t), seed: 7 });
        for (let i = 0; i < 3; i++) { const q = ((t * 0.12 + i * 0.33) % 1); flyer(c, lerp(100, 1000, q), 300 + 60 * i + 40 * Math.sin(q * 9 + i), 13, 0.5 + 0.5 * Math.sin(t * 9 + i * 2), pc(p, "#2a2018", "#03050a"), true); }
        for (let i = 0; i < 8; i++) firefly(c, 260 + i * 90 + 40 * Math.sin(t * 0.3 + i * 1.7), 880 + 90 * hash(i * 3) + 25 * Math.sin(t * 0.45 + i), (0.25 + 0.75 * pos(Math.sin(t * 1.1 + i * 2.2))) * cr * dark(t));
        return;
      }
      // B: high wide: rows in every direction, she is a tiny figure at the crossing
      L(1); cached(c, p, "h12a_e2", -100, -100, 1280, 2120, 0.55, (k) => e2World(k, p));
      fogBand(c, p, 400, 120, lit(p) ? 0.3 : 0.36, t, 5); fogBand(c, p, 700, 80, lit(p) ? 0.18 : 0.22, t * 1.4, 8);
      const P = prj(E2, 0, 15), h = 1.58 * P.s;
      groundShadow(c, p, P.x, P.y + 2, 0.17 * h, 0.02 * h, 0.4);
      makcik(c, p, P.x, P.y, h, p.fig, { dir: Math.sin(t * 1.1) > 0 ? 1 : -1, age: "elder", idle: { t, seed: 7, amount: 0.6 } }, { t, act: "lost", basket: true, dazed: 0.7, seed: 7 });
      for (let i = 0; i < 4; i++) { const q = ((t * 0.1 + i * 0.27) % 1); flyer(c, lerp(-60, 1140, q), 200 + 70 * i + 30 * Math.sin(q * 7 + i), 12, 0.5 + 0.5 * Math.sin(t * 9 + i * 2), pc(p, "#2a2018", "#03050a"), true); }
      for (let i = 0; i < 12; i++) firefly(c, 100 + i * 80 + 30 * Math.sin(t * 0.3 + i), 900 + 600 * hash(i * 7) + 20 * Math.sin(t * 0.5 + i), 0.6 * cr * (0.3 + 0.7 * pos(Math.sin(t * 1.2 + i * 2))));
    },
    lights: (u, t) => {
      const k = 1 - 0.75 * sst(GA, GELAP + 0.7, t);
      if (t < SESAT) return [{ k: "cone", ox: 1100, oy: 300, tx: 560, ty: 1250, w: 140, r: 1200, i: 0.55 * k, col: DUSK, beam: 0.5 * k }, { k: "spot", x: 560, y: 800, r: 700, i: 0.45 * k, col: DUSK }, { k: "spot", x: 560, y: 1150, r: 380, i: 0.25, col: MOON }];
      return [{ k: "spot", x: 540, y: 380, r: 700, i: 0.3, col: DUSK }, { k: "spot", x: 540, y: 1040, r: 260, i: 0.4, col: MOON }, { k: "spot", x: 540, y: 1400, r: 800, i: 0.18, col: MOON }];
    },
    amb: (u, t) => lerp(0.28, 0.12, sst(GA, GELAP + 0.7, t)),
    cam: cuts([{ a: GA, z0: 1.25, z1: 1.3, cx0: 560, cy0: 1000, cx1: 570, cy1: 1010 }, { a: SESAT, z0: 1.06, z1: 1.1, cx0: 540, cy0: 960, cx1: 540, cy1: 980 }], GB),
  };
}

// ================================================================== 5 SEARCH: night: [bomba] Bomba truck + searchers enter the rows with torches → [suluh] beams crossing deep in the rows, calling
const [SA, SB] = SHOT_RANGE("search"), BOMBA = CUE("bomba"), SULUH = CUE("suluh");
const AW = sizeFor("adult", "wide");
const sPh = (t: number) => walkPhase(t) ?? (TAU * (t - SA)) / 1.15;
function torchPose(x: number, y: number, h: number, d: 1 | -1, aim: P2, extra: SidePose = {}): SidePose {
  const sh: P2 = [x + d * 0.01 * h, y - 0.8 * h], dx = aim[0] - sh[0], dy = aim[1] - sh[1], L = Math.hypot(dx, dy) || 1;
  return { dir: d, torch: "F", torchOn: 1, gripF: "torch", reachF: [sh[0] + (dx / L) * 0.24 * h, sh[1] + (dy / L) * 0.24 * h + 0.03 * h], ...extra };
}
const torchLens = (x: number, y: number, h: number, aim: P2): P2 => { const sh: P2 = [x + 0.01 * h * Math.sign(aim[0] - x), y - 0.8 * h], dx = aim[0] - sh[0], dy = aim[1] - sh[1], L = Math.hypot(dx, dy) || 1; return [sh[0] + (dx / L) * 0.32 * h, sh[1] + (dy / L) * 0.32 * h + 0.03 * h]; };
/** Bomba 4x4 rescue pickup (side view, facing right): red body, white stripe, light bar on the cab; (x, y) = ground under the rear wheel; L = length */
function bombaTruck(c: C2, p: Pal, x: number, y: number, L: number) {
  const h = L * 0.36, wr = L * 0.075;
  c.fillStyle = pc(p, "#b8281e", "#24101c"); c.beginPath(); c.moveTo(x - L * 0.18, y - wr * 0.9); c.lineTo(x - L * 0.18, y - h * 0.6); c.lineTo(x + L * 0.4, y - h * 0.6); c.lineTo(x + L * 0.44, y - h); c.lineTo(x + L * 0.66, y - h); c.lineTo(x + L * 0.76, y - h * 0.62); c.lineTo(x + L * 0.82, y - h * 0.56); c.lineTo(x + L * 0.82, y - wr * 0.9); c.closePath(); c.fill();
  c.fillStyle = pc(p, "#f0ece0", "#3a4462"); c.fillRect(x - L * 0.18, y - h * 0.4, L * 1.0, h * 0.07);
  c.fillStyle = pc(p, "#d8c040", "#3a3a30"); c.fillRect(x - L * 0.18, y - h * 0.3, L * 1.0, h * 0.04); // reflective
  c.fillStyle = pc(p, "#2a3444", "#0a1428"); c.beginPath(); c.moveTo(x + L * 0.46, y - h * 0.94); c.lineTo(x + L * 0.64, y - h * 0.94); c.lineTo(x + L * 0.73, y - h * 0.64); c.lineTo(x + L * 0.46, y - h * 0.64); c.closePath(); c.fill();
  c.fillStyle = pc(p, "#1a1a1a", "#04060c"); c.fillRect(x + L * 0.44, y - h * 1.08, L * 0.2, h * 0.08); // light bar base
  signText(c, "BOMBA", x + L * 0.12, y - h * 0.5, Math.round(h * 0.13), pc(p, "#f8f0e0", "#8a7080"));
  c.strokeStyle = pc(p, "#c8ccd0", "#3a4666"); c.lineWidth = 3; c.beginPath(); c.moveTo(x - L * 0.16, y - h * 0.62); c.lineTo(x + L * 0.38, y - h * 0.62); c.moveTo(x - L * 0.1, y - h * 0.62); c.lineTo(x - L * 0.1, y - h * 0.78); c.lineTo(x + L * 0.3, y - h * 0.78); c.lineTo(x + L * 0.3, y - h * 0.62); c.stroke(); // rack
  for (const wx of [x, x + L * 0.62]) { c.fillStyle = pc(p, "#1a1a1a", "#02040a"); c.beginPath(); c.arc(wx, y - wr, wr, 0, TAU); c.fill(); c.fillStyle = pc(p, "#8a8a80", "#202a44"); c.beginPath(); c.arc(wx, y - wr, wr * 0.45, 0, TAU); c.fill(); }
  if (lit(p)) { c.strokeStyle = p.ink; c.lineWidth = 2; c.beginPath(); c.moveTo(x - L * 0.18, y - wr * 0.9); c.lineTo(x - L * 0.18, y - h * 0.6); c.lineTo(x + L * 0.4, y - h * 0.6); c.lineTo(x + L * 0.44, y - h); c.lineTo(x + L * 0.66, y - h); c.lineTo(x + L * 0.76, y - h * 0.62); c.lineTo(x + L * 0.82, y - h * 0.56); c.lineTo(x + L * 0.82, y - wr * 0.9); c.stroke(); }
}
const TRUCK = { x: 200, y: 1150, L: 560 };
const beacon = (t: number) => 0.5 + 0.5 * Math.sin(t * 3.1); // slow rotating light bar (calm, no strobe)
type Walker = { x0: number; y: number; k: number; seed: number; bomba: boolean; d0: number };
const SE_LINE: Walker[] = [
  { x0: 300, y: 1170, k: 0.8, seed: 21, bomba: true, d0: 0.3 }, { x0: 60, y: 1190, k: 0.86, seed: 34, bomba: false, d0: 0 },
  { x0: -200, y: 1215, k: 0.93, seed: 46, bomba: false, d0: 0.6 }, { x0: -430, y: 1245, k: 1, seed: 51, bomba: true, d0: 0.15 }, { x0: -680, y: 1265, k: 1.03, seed: 62, bomba: false, d0: 0.45 },
];
function seWalker(i: number, t: number) { const M = SE_LINE[i], h = Math.round(AW * M.k * 0.82), ph = sPh(t) + M.d0 * TAU, x = M.x0 + walkDistance(sPh(t) - sPh(SA), h, { stride: 0.6 }); const aim: P2 = [x + 0.95 * h + 60 * Math.sin(t * 0.7 + i), M.y + 0.02 * h]; return { M, h, ph, x, aim }; }
// deep-rows searchers (setup B) in E1 coords: X, Z0, speed, seed
const SE_DEEP = [{ X: -2.5, Z: 16, s: 0.4, seed: 71 }, { X: 2.2, Z: 22, s: 0.3, seed: 73 }, { X: -7.5, Z: 26, s: 0.35, seed: 75 }, { X: 7.6, Z: 19, s: 0.3, seed: 77 }];
const deepAim = (i: number, t: number) => 0.9 * Math.sin(t * 0.55 + i * 1.9); // beam sweep (rad)
function searchShot(): Shot {
  return {
    name: "search", a: SA, b: SB, dust: 0.6,
    draw: (c, p, u, t, L) => {
      const cr = cricketsOn(t), br = breeze(t);
      if (t < SULUH) { // A: the estate road at night: Bomba 4x4 with its light bar, searchers walking into the rows
        drawSideWorld(c, p, L, t, true, 1);
        for (let i = 0; i < 2; i++) { const q = ((t * 0.08 + i * 0.5) % 1); flyer(c, lerp(-60, 1140, q), 360 + 60 * i + 30 * Math.sin(q * 8 + i), 13, 0.5 + 0.5 * Math.sin(t * 9 + i * 2), pc(p, "#2a2018", "#03050a"), true); }
        bombaTruck(c, p, TRUCK.x, TRUCK.y, TRUCK.L);
        { const lx = TRUCK.x + TRUCK.L * 0.54, ly = TRUCK.y - TRUCK.L * 0.36 * 1.1, b = beacon(t); c.fillStyle = `rgba(255,${Math.round(60 + 40 * b)},40,${0.6 + 0.4 * b})`; c.fillRect(lx - TRUCK.L * 0.09, ly - 6, TRUCK.L * 0.08, 12); c.fillStyle = `rgba(80,140,255,${0.5 + 0.4 * (1 - b)})`; c.fillRect(lx + 2, ly - 6, TRUCK.L * 0.08, 12); glowDot(c, lx, ly, 120, 0.35 + 0.3 * b, "255,90,60"); }
        glowDot(c, TRUCK.x + TRUCK.L * 0.8, TRUCK.y - TRUCK.L * 0.16, 70, 0.7, "255,244,220");
        for (let i = 0; i < 10; i++) firefly(c, 600 + i * 50 + 30 * Math.sin(t * 0.3 + i), 1000 + 80 * hash(i * 3) + 20 * Math.sin(t * 0.5 + i), 0.5 * cr * (0.3 + 0.7 * pos(Math.sin(t * 1.2 + i * 2))));
        const order = SE_LINE.map((_, i) => i).sort((a, b) => SE_LINE[a].y - SE_LINE[b].y);
        for (const i of order) { const w = seWalker(i, t); groundShadow(c, p, w.x, w.M.y + 3, 0.17 * w.h, 0.02 * w.h, 0.4);
          const pose = torchPose(w.x, w.M.y, w.h, 1, w.aim, { walk: w.ph, stride: 0.6, head: 0.05, idle: { t, seed: w.M.seed, amount: 0.3 } });
          if (w.M.bomba) penyelamat(c, p, w.x, w.M.y, w.h, p.fig, pose, { t, seed: w.M.seed, act: "torch" }); else penduduk(c, p, w.x, w.M.y, w.h, p.fig, pose, { t, seed: w.M.seed, act: "stand" });
          glowDot(c, ...torchLens(w.x, w.M.y, w.h, w.aim), 24, 0.7, "255,236,200"); }
        L(1.3); for (let i = 0; i < 6; i++) fern(c, p, -100 + i * 240, 2000, 300, -Math.PI / 2 + (i % 2 ? 0.7 : -0.7), br * 3 * Math.sin(t * 0.7 + i), LEAF2(p), 3);
        return;
      }
      // B: deep in the rows: far torches sweeping between trunks, a villager calling out (hands cupped), an owl watching
      drawE1(c, p, L, t, 1);
      for (let i = 0; i < SE_DEEP.length; i++) { const m = SE_DEEP[i], Z = m.Z - m.s * (t - SULUH), P = prj(E1, m.X, Z), h = 1.7 * P.s, ph = sPh(t) + i;
        const aim: P2 = [P.x + Math.cos(deepAim(i, t)) * h * (m.X < 0 ? 1 : -1), P.y - 0.3 * h + Math.sin(deepAim(i, t)) * 0.3 * h];
        const pose = torchPose(P.x, P.y, h, m.X < 0 ? 1 : -1, aim, { walk: ph, stride: 0.5, idle: { t, seed: m.seed, amount: 0.3 } });
        if (i % 2) penyelamat(c, p, P.x, P.y, h, p.fig, pose, { t, seed: m.seed, act: "torch" }); else penduduk(c, p, P.x, P.y, h, p.fig, pose, { t, seed: m.seed, act: "stand" });
        glowDot(c, ...torchLens(P.x, P.y, h, aim), 18, 0.8, "255,236,200"); }
      { const P = prj(E1, 0.75, 3.7), h = 1.7 * P.s; groundShadow(c, p, P.x, P.y + 3, 0.17 * h, 0.02 * h, 0.45);
        penduduk(c, p, P.x, P.y, h, p.fig, { dir: -1, head: -0.1, idle: { t, seed: 88, amount: 0.4 } }, { t, seed: 88, act: "call" }); }
      { const P = prj(E1, 4.4, 12), ox = P.x - 4, oy = P.y - 3.4 * P.s, hd = settle(t, SULUH + 0.4, SULUH + 1.4, 0, 1, 0.05);
        c.fillStyle = palmCol(p, 12); c.beginPath(); c.ellipse(ox, oy, 10, 15, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(ox - 2 * hd, oy - 16, 9, 8, 0, 0, TAU); c.fill();
        const blink = Math.pow(pos(Math.sin(t * 0.9 + 1)), 30); if (blink < 0.5) { c.fillStyle = pc(p, "rgba(255,240,200,0.95)", "rgba(200,220,255,0.6)"); c.fillRect(ox - 6 - 3 * hd, oy - 17, 3, 2); c.fillRect(ox - 1 - 3 * hd, oy - 17, 3, 2); } }
      { const a = prj(E1, 3.45, 4.2); frog(c, p, a.x, a.y, 0.12 * a.s, cr * Math.pow(pos(Math.sin(t * 7.5)), 2), -1); }
      for (let i = 0; i < 10; i++) firefly(c, 200 + i * 80 + 50 * Math.sin(t * 0.3 + i * 1.7), 860 + 90 * hash(i * 3) + 25 * Math.sin(t * 0.45 + i), (0.25 + 0.75 * pos(Math.sin(t * 1.1 + i * 2.2))) * cr);
      fogBand(c, p, 860, 80, lit(p) ? 0.25 : 0.3, t * 0.7, 6, 200, 1000);
    },
    lights: (u, t) => {
      const ls: Light[] = [];
      if (t < SULUH) {
        const b = beacon(t), lx = TRUCK.x + TRUCK.L * 0.54, ly = TRUCK.y - TRUCK.L * 0.4;
        ls.push({ k: "spot", x: lx, y: ly, r: 420, i: 0.25 + 0.25 * b, col: BEACON });
        ls.push({ k: "cone", ox: TRUCK.x + TRUCK.L * 0.8, oy: TRUCK.y - TRUCK.L * 0.16, tx: 1100, ty: TRUCK.y - 40, w: 160, r: 1000, i: 0.6, col: TORCH, beam: 0.6 });
        for (let i = 0; i < SE_LINE.length; i++) { const w = seWalker(i, t), [ox, oy] = torchLens(w.x, w.M.y, w.h, w.aim), dx = w.aim[0] - ox, dy = w.aim[1] - oy, Ld = Math.hypot(dx, dy) || 1;
          ls.push({ k: "cone", ox, oy, tx: ox + (dx / Ld) * 560, ty: oy + (dy / Ld) * 560 + 120, w: 130, r: 700, i: 0.7 * flick(t + i), col: TORCH, beam: 0.6 }); }
        ls.push({ k: "spot", x: 300, y: 260, r: 700, i: 0.22, col: MOON });
        return ls;
      }
      for (let i = 0; i < SE_DEEP.length; i++) { const m = SE_DEEP[i], Z = m.Z - m.s * (t - SULUH), P = prj(E1, m.X, Z), h = 1.7 * P.s, a = deepAim(i, t), sd = m.X < 0 ? 1 : -1, aim: P2 = [P.x + Math.cos(a) * h * sd, P.y - 0.3 * h + Math.sin(a) * 0.3 * h], [ox, oy] = torchLens(P.x, P.y, h, aim);
        ls.push({ k: "cone", ox, oy, tx: ox + sd * Math.cos(a) * 700, ty: oy + Math.sin(a) * 220 + 60, w: 90, r: 800, i: 0.5 * flick(t + i * 1.3), col: TORCH, beam: 0.7 }); }
      ls.push({ k: "spot", x: 820, y: 170, r: 600, i: 0.25, col: MOON }, { k: "spot", x: 700, y: 1300, r: 500, i: 0.18, col: MOON });
      return ls;
    },
    amb: () => 0.11,
    cam: cuts([{ a: SA, z0: 1.05, z1: 1.1, cx0: 520, cy0: 960, cx1: 580, cy1: 950 }, { a: BOMBA, z0: 1.1, z1: 1.16, cx0: 580, cy0: 950, cx1: 640, cy1: 940 }, { a: SULUH, z0: 1.12, z1: 1.2, cx0: 560, cy0: 900, cx1: 570, cy1: 880 }], SB),
  };
}
void move; export type { RGB };

export const SHOTS_A: Shot[] = [hookShot(), placeShot(), kebunShot(), gelapShot(), searchShot()];
