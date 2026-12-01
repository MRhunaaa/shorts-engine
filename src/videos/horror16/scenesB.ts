// Horror16 "Nampak Mereka, Mereka Tak Nampak" (Tinta Suluh 13), shots B: found, refuse, felt, saw, quran, question, end.
// A TRUE REPORT (Kosmo, Borneo Post, Utusan Borneo, TV Sarawak, Apr 2023). Ajib's own account is "katanya": felt + saw get the amber
// film grade + grain. Nothing supernatural is drawn: no ghosts, no creatures, no faces in the leaves, no hands from the bushes.
// The only uncanny device: the searchers look straight past Ajib. The Quran recitation shot is calm and respectful (eyes closed,
// lips moving, soft clean light, no text, no book as a prop), then the bamboo opens into a path to the kampung lights.
// Two passes (dark navy / lit woodcut paper) x light map. Static scenery is painted ONCE per pass into module-level offscreen canvases
// (only the two most recent shot groups are kept); only living details are drawn per frame. Deterministic hash() only.
// Times only via CUE / SHOT_RANGE / breathPhase / heartPulse / cricketsOn / mist. In-shot cuts land on half frames (snap()).
// Hard cuts between shots (refuse -> felt, saw -> quran): the frame straddling the boundary is drawn by the earlier shot (chain()).
// The question shot reuses scenesA's hook helper (drawBambooNight / hookLights / HOOK_CAM0 / HOOK_AMB) and ends on hook frame 0.
import { C2, Pal } from "../horror1/paint";
import { Shot, Light, Cam, RGB, SHOT_RANGE, CUE, W, H, WARM, TORCH, MOON, move, settle, breathPhase, heartPulse, cricketsOn, mist, flick } from "./types";
import { lit, fogBand, hash, clamp, lerp, gust, cuts } from "./kit";
import { stanley, penduduk, penyelamat, kawan, sizeFor, drawHand, drawHead } from "./cast";
import { sideJoints } from "../shared/rig4";
import type { Look, SidePose, Joints } from "../shared/rig4";
import * as A from "./scenesA";

const TAU = Math.PI * 2;
type P2 = [number, number];
type LayerFn = (d: number) => void;
const K = (p: Pal, l: string, d: string) => (lit(p) ? l : d);
const hs = (i: number, s = 0) => hash(i * 12.9898 + s * 78.233);
const PAD = 160;
const ADULT = sizeFor("adult", "wide"), MED = sizeFor("adult", "medium"), FULL = sizeFor("adult", "full");
const PELITA: RGB = [255, 186, 104], FIRE: RGB = [255, 214, 170], SUNB: RGB = [255, 236, 196], CLEAN: RGB = [232, 240, 255], SOFT: RGB = [255, 242, 220],
  BULB: RGB = [255, 222, 168], RED: RGB = [255, 64, 50], BLUE: RGB = [90, 140, 255], DUSKA: RGB = [255, 176, 112];
/** carved highlight line on dark fills (lit: cream, dark: navy) */
const cvl = (p: Pal, a = 1) => (lit(p) ? `rgba(228,212,178,${Math.min(1, 0.62 * a).toFixed(3)})` : `rgba(84,104,142,${Math.min(1, 0.3 * a).toFixed(3)})`);
const INK = (p: Pal, a = 0.8) => (lit(p) ? `rgba(22,14,10,${a})` : `rgba(0,0,0,${a * 0.7})`);
/** internal hard cuts land between two frames (nearest half frame) so the 5-sub-frame motion blur never mixes two setups */
const snap = (s: number) => (Math.round(s * 30 - 0.5) + 0.5) / 30;
const spot = (x: number, y: number, r: number, i: number, col: RGB): Light => ({ k: "spot", x, y, r, i, col });
const cone = (o: P2, aim: P2, w: number, i: number, col: RGB, beam = 0.6): Light => ({ k: "cone", ox: o[0], oy: o[1], tx: aim[0], ty: aim[1], w, r: w * 1.3, i, col, beam });

// ================================================================= caches (per key + pass + resolution; 2 most recent groups kept)
const CACHE = new Map<string, HTMLCanvasElement>();
const GROUPS: string[] = [];
function touchGroup(gk: string) {
  const i = GROUPS.indexOf(gk); if (i === 0) return; if (i > 0) GROUPS.splice(i, 1); GROUPS.unshift(gk);
  while (GROUPS.length > 2) { const old = GROUPS.pop()!; for (const k of [...CACHE.keys()]) if (k.startsWith(old + ":")) CACHE.delete(k); }
}
function layer(c: C2, p: Pal, key: string, x: number, y: number, w: number, h: number, res: number, paint: (g: C2) => void, alpha = 1) {
  if (alpha <= 0.003) return;
  touchGroup(key.split(":")[0]);
  const k = key + ":" + p.mode + ":" + res; let cv = CACHE.get(k);
  if (!cv) {
    cv = document.createElement("canvas"); cv.width = Math.ceil(w * res); cv.height = Math.ceil(h * res);
    const g = cv.getContext("2d")!; g.scale(res, res); g.translate(-x, -y); g.lineCap = "round"; g.lineJoin = "round"; paint(g); CACHE.set(k, cv);
  }
  const a0 = c.globalAlpha; c.globalAlpha = a0 * alpha; c.drawImage(cv, x, y, w, h); c.globalAlpha = a0;
}
const full = (c: C2, p: Pal, key: string, paint: (g: C2) => void, res = 1, alpha = 1) => layer(c, p, key, -PAD, -PAD, W + 2 * PAD, H + 2 * PAD, res, paint, alpha);
/** small sprites (motorbike, ambulance) kept for the whole render */
const SPR = new Map<string, HTMLCanvasElement>();
function sprite(p: Pal, key: string, w: number, h: number, res: number, paint: (g: C2) => void) {
  const k = key + ":" + p.mode; let cv = SPR.get(k);
  if (!cv) { cv = document.createElement("canvas"); cv.width = Math.ceil(w * res); cv.height = Math.ceil(h * res); const g = cv.getContext("2d")!; g.scale(res, res); g.lineCap = "round"; g.lineJoin = "round"; paint(g); SPR.set(k, cv); }
  return cv;
}
/** glow only in the dark pass (the lit pass gets its glow from the light map) */
function glow(c: C2, p: Pal, x: number, y: number, r: number, rgb: string, a: number) {
  if (lit(p) || a <= 0.003) return;
  const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${rgb},${clamp(a)})`); g.addColorStop(1, `rgba(${rgb},0)`);
  c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r);
}
/** blurred foreground: drawn sharp into a scratch canvas (same transform), then blurred ONCE onto the frame */
let SCR: HTMLCanvasElement | null = null;
function blurFg(c: C2, blur: number, fn: (g: C2) => void) {
  if (!SCR) { SCR = document.createElement("canvas"); SCR.width = W; SCR.height = H; }
  const g = SCR.getContext("2d")!; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); g.setTransform(c.getTransform()); g.lineCap = "round"; g.lineJoin = "round"; g.globalAlpha = 1; g.filter = "none"; fn(g);
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.filter = `blur(${blur}px)`; c.drawImage(SCR, 0, 0); c.restore(); c.filter = "none";
}
function vgrad(g: C2, y0: number, y1: number, stops: [number, string][], x0 = -PAD - 200, x1 = W + PAD + 200) {
  const gr = g.createLinearGradient(0, y0, 0, y1); for (const [o, col] of stops) gr.addColorStop(o, col); g.fillStyle = gr; g.fillRect(x0, y0, x1 - x0, y1 - y0);
}
function poly(g: C2, pts: P2[]) { g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); g.closePath(); }
function txt(g: C2, s: string, x: number, y: number, px: number, col: string, wt = 700, al: CanvasTextAlign = "center") {
  g.font = `${wt} ${Math.max(4, Math.round(px))}px "Helvetica Neue", Arial, sans-serif`; g.textAlign = al; g.textBaseline = "middle"; g.fillStyle = col; g.fillText(s, x, y);
}
const JC = new Map<string, { t: number; J: Joints }>();
const jset = (id: string, t: number, J: Joints) => JC.set(id, { t, J });
const jget = (id: string, t: number) => { const e = JC.get(id); return e && Math.abs(e.t - t) < 0.05 ? e.J : null; };
const shadowAt = (c: C2, p: Pal, x: number, y: number, w: number, h = w * 0.14) => { c.fillStyle = K(p, "rgba(40,24,12,0.3)", "rgba(0,0,0,0.42)"); c.beginPath(); c.ellipse(x, y + 1, w, h, 0, 0, TAU); c.fill(); };

// ================================================================= film look for his account ("katanya"): amber grade, grain, soft vignette
let GRAIN: HTMLCanvasElement | null = null;
function grainCv() {
  if (GRAIN) return GRAIN;
  const g = document.createElement("canvas"); g.width = 360; g.height = 640; const x = g.getContext("2d")!, im = x.createImageData(360, 640);
  for (let i = 0; i < im.data.length; i += 4) { const v = 128 + (hash(i * 0.0173 + 7.1) - 0.5) * 255; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; }
  x.putImageData(im, 0, 0); GRAIN = g; return g;
}
function katanya(c: C2, p: Pal, t: number, k = 1) {
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.filter = "none";
  if (lit(p)) { c.globalCompositeOperation = "multiply"; c.fillStyle = `rgb(255,${Math.round(255 - 37 * k)},${Math.round(255 - 82 * k)})`; c.fillRect(0, 0, W, H); }
  else { c.globalCompositeOperation = "lighter"; const lk = c.createRadialGradient(W * 0.85, H * 0.15, 0, W * 0.85, H * 0.15, 760); lk.addColorStop(0, `rgba(120,60,20,${(0.16 + 0.04 * Math.sin(t * 0.7)) * k})`); lk.addColorStop(1, "rgba(120,60,20,0)"); c.fillStyle = lk; c.fillRect(0, 0, W, H); }
  c.globalCompositeOperation = "source-over";
  const vg = c.createRadialGradient(W / 2, H * 0.48, H * 0.25, W / 2, H * 0.5, H * 0.7); vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, `rgba(12,4,0,${0.5 * k})`); c.fillStyle = vg; c.fillRect(0, 0, W, H);
  const f = Math.floor(t * 15), ox = Math.floor(hash(f * 1.7) * 300), oy = Math.floor(hash(f * 2.3) * 500);
  c.globalAlpha = 0.07 * k; c.globalCompositeOperation = "overlay"; c.drawImage(grainCv(), -ox, -oy, W + 900, H + 1500); c.globalAlpha = 1; c.globalCompositeOperation = "source-over";
  c.strokeStyle = K(p, "rgba(40,20,10,0.22)", "rgba(0,0,0,0.3)"); c.lineWidth = 1.5; c.beginPath(); const hx = 110 + 30 * Math.sin(t * 0.4); c.moveTo(hx, 1520); c.quadraticCurveTo(hx + 20, 1580, hx - 10, 1640); c.stroke();
  c.restore();
}

// ================================================================= palette
const BAM = (p: Pal, k: number) => (lit(p) ? ["#a9b07a", "#919d64", "#c2c08c", "#cfba86", "#7f8c58"] : ["#0f1c28", "#0b1721", "#132232", "#161d2a", "#09131c"])[((k % 5) + 5) % 5];
const LEAFB = (p: Pal, k: number) => (lit(p) ? ["#7f9058", "#98a46a", "#6e7e4a", "#b0ae78"] : ["#08121c", "#0b1824", "#060e17", "#0e1a26"])[((k % 4) + 4) % 4];
const LITTER = (p: Pal, k: number) => (lit(p) ? ["#b89a66", "#a0824e", "#cdb27a", "#8e7244", "#d8c48e"] : ["#0c121e", "#0a0f19", "#101828", "#080c15", "#131b2a"])[((k % 5) + 5) % 5];
const EARTH = (p: Pal, k: number) => (lit(p) ? ["#8a6e48", "#76603e", "#9c8058", "#6a5236"] : ["#080c16", "#070a12", "#0a0f1a", "#05080f"])[((k % 4) + 4) % 4];
const WOOD = (p: Pal, k: number) => (lit(p) ? ["#a88458", "#8e6c44", "#bd9a6a", "#7a5a38"] : ["#0e1320", "#0b0f1a", "#121828", "#090c16"])[((k % 4) + 4) % 4];
const HAZE = (p: Pal, a: number) => (lit(p) ? `rgba(228,222,200,${a})` : `rgba(44,60,90,${a})`);

// ================================================================= bamboo kit
/** one bamboo culm (base (x,yb) to top yt, width w, lean = dx per px of height): nodes, powder rings, peeling sheaths, branch stubs */
function culm(g: C2, p: Pal, x: number, yb: number, yt: number, w: number, lean: number, seed: number, tone = 0, sheath = 0.6) {
  const h = yb - yt, tx = x + lean * h, bow = (hs(seed, 1) - 0.5) * 0.04 * h;
  const at = (f: number): P2 => [lerp(x, tx, f) + bow * 4 * f * (1 - f), yb - f * h];
  const wd = (f: number) => w * (1 - 0.3 * f), N = 14;
  g.beginPath();
  for (let i = 0; i <= N; i++) { const f = i / N, q = at(f); if (i) g.lineTo(q[0] - wd(f) / 2, q[1]); else g.moveTo(q[0] - wd(f) / 2, q[1]); }
  for (let i = N; i >= 0; i--) { const f = i / N, q = at(f); g.lineTo(q[0] + wd(f) / 2, q[1]); }
  g.closePath(); g.fillStyle = BAM(p, tone); g.fill();
  if (lit(p)) { g.strokeStyle = INK(p, 0.7); g.lineWidth = Math.max(1, w * 0.045); g.stroke(); }
  g.lineCap = "butt";
  const stripe = (off: number, lw: number, col: string) => { g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); for (let i = 0; i <= N; i++) { const f = i / N, q = at(f), xx = q[0] + wd(f) * off; if (i) g.lineTo(xx, q[1]); else g.moveTo(xx, q[1]); } g.stroke(); };
  stripe(-0.22, w * 0.16, K(p, "rgba(255,252,232,0.42)", "rgba(90,120,160,0.16)"));
  stripe(0.3, w * 0.22, K(p, "rgba(40,30,10,0.26)", "rgba(0,0,0,0.35)"));
  let y = yb - w * (1.5 + hs(seed, 2)), k = 0;
  while (y > yt + w) {
    const f = (yb - y) / h, q = at(f), ww = wd(f);
    g.strokeStyle = INK(p, 0.75); g.lineWidth = Math.max(1.2, ww * 0.07); g.beginPath(); g.moveTo(q[0] - ww / 2, q[1]); g.quadraticCurveTo(q[0], q[1] + ww * 0.12, q[0] + ww / 2, q[1]); g.stroke();
    g.strokeStyle = K(p, "rgba(255,250,226,0.6)", "rgba(100,130,170,0.22)"); g.lineWidth = Math.max(1, ww * 0.05); g.beginPath(); g.moveTo(q[0] - ww / 2, q[1] + ww * 0.1); g.quadraticCurveTo(q[0], q[1] + ww * 0.22, q[0] + ww / 2, q[1] + ww * 0.1); g.stroke();
    if (lit(p)) { g.fillStyle = "rgba(240,236,214,0.3)"; g.fillRect(q[0] - ww / 2, q[1] + ww * 0.13, ww, ww * 0.18); }
    if (k < 3 && hs(seed + k, 3) < sheath) { // papery sheath peeling off a low node
      const sd = hs(seed + k, 4) < 0.5 ? -1 : 1; g.fillStyle = K(p, "#cbb286", "#1a2232"); g.beginPath(); g.moveTo(q[0] + sd * ww * 0.5, q[1]);
      g.quadraticCurveTo(q[0] + sd * ww * 0.95, q[1] + ww * 0.8, q[0] + sd * ww * (0.7 + 0.5 * hs(seed + k, 5)), q[1] + ww * (1.6 + hs(seed + k, 6))); g.lineTo(q[0] + sd * ww * 0.2, q[1] + ww * 0.6); g.closePath(); g.fill();
      if (lit(p)) { g.strokeStyle = INK(p, 0.5); g.lineWidth = 1; g.stroke(); }
    }
    if (k > 2 && hs(seed + k, 7) < 0.45) { const sd = hs(seed + k, 8) < 0.5 ? -1 : 1, L = ww * (1.5 + 2.5 * hs(seed + k, 9)); g.strokeStyle = BAM(p, tone + 1); g.lineWidth = Math.max(1.5, ww * 0.12); g.lineCap = "round"; g.beginPath(); g.moveTo(q[0] + sd * ww * 0.4, q[1]); g.quadraticCurveTo(q[0] + sd * L * 0.6, q[1] - L * 0.3, q[0] + sd * L, q[1] - L * 0.6); g.stroke(); g.lineCap = "butt"; }
    if (hs(seed + k, 10) < 0.35) { g.fillStyle = K(p, "rgba(120,110,70,0.3)", "rgba(0,0,0,0.25)"); g.beginPath(); g.ellipse(q[0] + (hs(seed + k, 11) - 0.5) * ww * 0.5, q[1] - ww * 1.2, ww * 0.15, ww * 0.4, 0, 0, TAU); g.fill(); }
    y -= w * (3.4 + 1.8 * hs(seed + k, 12)) * (1 + f * 0.6); k++;
  }
  g.lineCap = "round";
}
/** spray of narrow bamboo leaves (live: sway) */
function spray(c: C2, x: number, y: number, s: number, ang: number, sway: number, seed: number, col: string, n = 6) {
  c.fillStyle = col;
  for (let i = 0; i < n; i++) {
    const a = ang + (i - (n - 1) / 2) * 0.32 + (hs(i, seed) - 0.5) * 0.3 + sway * (0.6 + 0.6 * hs(i, seed + 1));
    const L = s * (0.7 + 0.5 * hs(i, seed + 2)), w = L * 0.12, bx = x + Math.cos(ang) * s * 0.07 * i, by = y + Math.sin(ang) * s * 0.07 * i;
    const ex = bx + Math.cos(a) * L, ey = by + Math.sin(a) * L + L * 0.22, nx = -Math.sin(a) * w, ny = Math.cos(a) * w;
    c.beginPath(); c.moveTo(bx, by); c.quadraticCurveTo((bx + ex) / 2 + nx, (by + ey) / 2 + ny, ex, ey); c.quadraticCurveTo((bx + ex) / 2 - nx, (by + ey) / 2 - ny, bx, by); c.fill();
  }
}
type Clm = { x: number; y: number; h: number; w: number; n: number; sp: number; seed: number; tone: number };
const mkClumps = (n: number, x0: number, x1: number, y0: number, y1: number, h: number, w0: number, w1: number, seed: number): Clm[] =>
  Array.from({ length: n }, (_, i) => { const q = hs(i, seed + 1); return { x: x0 + hs(i, seed) * (x1 - x0), y: y0 + q * (y1 - y0), h: h * (0.85 + 0.3 * hs(i, seed + 2)), w: lerp(w0, w1, q), n: 3 + Math.floor(4 * hs(i, seed + 3)), sp: 0.12 + 0.12 * hs(i, seed + 4), seed: seed * 13 + i * 7, tone: Math.floor(hs(i, seed + 5) * 3) }; }).sort((a, b) => a.y - b.y);
/** a bamboo clump: culms fanning from one base, sheath litter, a shoot (rebung), static leaf sprays in the top half */
function clumpPaint(g: C2, p: Pal, q: Clm, leaves = 1) {
  for (let i = 0; i < q.n; i++) {
    const off = (i - (q.n - 1) / 2) * q.w * 0.95 + (hs(i, q.seed) - 0.5) * q.w * 0.6, lean = ((i - (q.n - 1) / 2) / q.n) * q.sp + (hs(i, q.seed + 1) - 0.5) * 0.05;
    const dead = hs(i, q.seed + 2) < 0.12, yb = q.y + hs(i, q.seed + 3) * q.w * 0.4;
    culm(g, p, q.x + off, yb, yb - q.h * (0.85 + 0.3 * hs(i, q.seed + 4)), q.w * (0.8 + 0.4 * hs(i, q.seed + 5)), lean, q.seed * 31 + i, dead ? 3 : q.tone + (i % 2));
  }
  if (hs(q.seed, 21) < 0.35) culm(g, p, q.x + q.w, q.y, q.y - q.h * 0.9, q.w * 0.8, (hs(q.seed, 22) < 0.5 ? -1 : 1) * (0.45 + 0.2 * hs(q.seed, 23)), q.seed * 37, 3, 0.9); // dead culm leaning across
  for (let k = 0; k < 7; k++) { const x = q.x + (hs(k, q.seed + 6) - 0.5) * q.w * q.n * 1.6, y = q.y + 4 + hs(k, q.seed + 7) * q.w * 0.5, s = q.w * (0.4 + 0.5 * hs(k, q.seed + 8)); g.fillStyle = K(p, k % 2 ? "#c8ad7e" : "#b0956a", "#141c2a"); g.beginPath(); g.moveTo(x - s, y); g.quadraticCurveTo(x, y - s * 0.7, x + s * 1.2, y + s * 0.1); g.closePath(); g.fill(); }
  if (hs(q.seed, 9) < 0.6) { const x = q.x + (hs(q.seed, 10) - 0.5) * q.w * q.n, s = q.w * (1.6 + hs(q.seed, 11)); g.fillStyle = K(p, "#9a8452", "#121a26"); g.beginPath(); g.moveTo(x - s * 0.35, q.y + 2); g.quadraticCurveTo(x - s * 0.2, q.y - s, x + s * 0.05, q.y - s * 1.6); g.quadraticCurveTo(x + s * 0.2, q.y - s, x + s * 0.35, q.y + 2); g.closePath(); g.fill(); if (lit(p)) { g.strokeStyle = INK(p, 0.55); g.lineWidth = 1.2; g.stroke(); for (let j = 1; j < 4; j++) { g.beginPath(); g.moveTo(x - s * 0.3 + j * 0.03 * s, q.y - j * s * 0.35); g.quadraticCurveTo(x, q.y - j * s * 0.35 - s * 0.12, x + s * 0.28 - j * 0.04 * s, q.y - j * s * 0.38); g.stroke(); } } }
  if (leaves > 0) { const n = Math.round((10 + q.n * 4) * leaves); for (let k = 0; k < n; k++) { const f = 0.45 + 0.55 * hs(k, q.seed + 12), x = q.x + (hs(k, q.seed + 13) - 0.5) * q.w * q.n * (1.2 + 3 * f), y = q.y - q.h * f; spray(g, x, y, q.w * (2.2 + 1.6 * hs(k, q.seed + 14)), (hs(k, q.seed + 15) < 0.5 ? Math.PI * 0.85 : Math.PI * 0.15) + (hs(k, q.seed + 16) - 0.5) * 0.6, 0, q.seed + k, LEAFB(p, k), 5); } }
}
function clumpsLayer(g: C2, p: Pal, list: Clm[], haze: number, hazeY0: number, hazeY1: number, leaves = 1) {
  for (const q of list) clumpPaint(g, p, q, leaves);
  if (haze > 0) vgrad(g, hazeY0, hazeY1, [[0, HAZE(p, haze * 0.5)], [0.6, HAZE(p, haze)], [1, HAZE(p, haze * 0.7)]]);
}
/** forest floor: bamboo leaf litter, twigs, stones, roots, a puddle (cached) */
function floorPaint(g: C2, p: Pal, y0: number, seed: number, n = 900, puddle?: [number, number, number]) {
  vgrad(g, y0 - 14, H + PAD, [[0, EARTH(p, 2)], [0.2, EARTH(p, 0)], [1, EARTH(p, 1)]]);
  for (let k = 0; k < n; k++) {
    const yq = Math.pow(hs(k, seed), 1.25), y = y0 + yq * (H + PAD - y0), x = -PAD + hs(k, seed + 1) * (W + 2 * PAD), s = 0.45 + 1.7 * yq;
    g.save(); g.translate(x, y); g.rotate((hs(k, seed + 2) - 0.5) * 1.4); g.scale(1, 0.42); g.fillStyle = LITTER(p, k); g.beginPath(); g.ellipse(0, 0, 14 * s, 2.8 * s, 0, 0, TAU); g.fill();
    if (lit(p) && k % 3 === 0) { g.strokeStyle = "rgba(60,40,20,0.35)"; g.lineWidth = 0.8; g.beginPath(); g.moveTo(-12 * s, 0); g.lineTo(12 * s, 0); g.stroke(); } g.restore();
  }
  g.strokeStyle = K(p, "#5a4024", "#04060c"); for (let k = 0; k < 26; k++) { const x = -PAD + hs(k, seed + 3) * (W + 2 * PAD), y = y0 + 20 + hs(k, seed + 4) * (H - y0), L = 20 + 50 * hs(k, seed + 5); g.lineWidth = 1.5 + 2 * hs(k, seed + 6); g.beginPath(); g.moveTo(x, y); g.lineTo(x + L, y + (hs(k, seed + 7) - 0.5) * 18); g.stroke(); }
  for (let k = 0; k < 18; k++) { const x = -PAD + hs(k, seed + 8) * (W + 2 * PAD), y = y0 + 10 + hs(k, seed + 9) * (H - y0), r = 5 + 10 * hs(k, seed + 10); g.fillStyle = K(p, "#a49a86", "#141a28"); g.beginPath(); g.ellipse(x, y, r * 1.4, r * 0.7, 0, 0, TAU); g.fill(); if (lit(p)) { g.strokeStyle = INK(p, 0.5); g.lineWidth = 1; g.stroke(); } }
  g.strokeStyle = K(p, "#6a4a2a", "#06080f"); for (let k = 0; k < 8; k++) { const x = -60 + hs(k, seed + 11) * 1200, y = y0 + 30 + hs(k, seed + 12) * 300; g.lineWidth = 5 + 6 * hs(k, seed + 13); g.beginPath(); g.moveTo(x - 90, y + 10); g.quadraticCurveTo(x, y - 14, x + 110, y + 18); g.stroke(); }
  if (puddle) { const [px, py, pr] = puddle; g.fillStyle = K(p, "#c9c8b8", "#16223a"); g.beginPath(); g.ellipse(px, py, pr, pr * 0.22, 0, 0, TAU); g.fill(); g.strokeStyle = K(p, "rgba(40,30,20,0.5)", "rgba(0,0,0,0.5)"); g.lineWidth = 2; g.stroke(); g.fillStyle = K(p, "rgba(255,255,250,0.5)", "rgba(80,110,160,0.3)"); g.beginPath(); g.ellipse(px - pr * 0.3, py - pr * 0.04, pr * 0.35, pr * 0.05, 0, 0, TAU); g.fill(); }
}
/** fern clump (live sway) */
function fern(c: C2, p: Pal, x: number, y: number, s: number, sway: number, seed: number, col?: string) {
  c.strokeStyle = col ?? LEAFB(p, seed); c.fillStyle = col ?? LEAFB(p, seed); c.lineWidth = Math.max(1, 1.6 * s);
  for (let i = 0; i < 6; i++) {
    const a = -Math.PI / 2 + (i - 2.5) * 0.42 + sway * (0.7 + 0.5 * hs(i, seed)), L = 70 * s * (0.7 + 0.5 * hs(i, seed + 1));
    const mx = x + Math.cos(a) * L * 0.55, my = y + Math.sin(a) * L * 0.55, ex = x + Math.cos(a) * L + Math.cos(a) * L * 0.2 * Math.sign(Math.cos(a)), ey = y + Math.sin(a) * L * 0.7 + L * 0.25;
    c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(mx, my, ex, ey); c.stroke();
    for (let j = 1; j < 8; j++) { const f = j / 8, qx = (1 - f) * (1 - f) * x + 2 * f * (1 - f) * mx + f * f * ex, qy = (1 - f) * (1 - f) * y + 2 * f * (1 - f) * my + f * f * ey, l = (1 - f) * 11 * s; c.beginPath(); c.ellipse(qx, qy - l * 0.3, l, l * 0.3, a + 1.2, 0, TAU); c.ellipse(qx, qy + l * 0.3, l, l * 0.3, a - 1.2, 0, TAU); c.fill(); }
  }
}

// ================================================================= small living things
function firefly(c: C2, p: Pal, x: number, y: number, t: number, seed: number, a = 1) {
  const pulse = Math.pow(0.5 + 0.5 * Math.sin(t * (1.2 + 0.7 * hs(seed, 1)) + seed * 5), 3) * a;
  if (pulse < 0.02) return;
  if (lit(p)) { c.fillStyle = `rgba(255,250,210,${0.6 * pulse})`; c.beginPath(); c.arc(x, y, 2.2, 0, TAU); c.fill(); return; }
  const g = c.createRadialGradient(x, y, 0, x, y, 13); g.addColorStop(0, `rgba(215,255,160,${0.9 * pulse})`); g.addColorStop(1, "rgba(215,255,160,0)"); c.fillStyle = g; c.fillRect(x - 13, y - 13, 26, 26);
}
function moth(c: C2, p: Pal, x: number, y: number, s: number, t: number, seed: number) {
  const f = 0.35 + 0.65 * Math.abs(Math.sin(t * 13 + seed * 3)); c.fillStyle = K(p, "#4a4032", "#141c2e");
  for (const sd of [-1, 1]) { c.beginPath(); c.moveTo(x, y); c.lineTo(x + sd * 9 * s * f, y - 6 * s); c.lineTo(x + sd * 7 * s * f, y + 4 * s); c.closePath(); c.fill(); }
  c.fillRect(x - 0.8 * s, y - 4 * s, 1.6 * s, 8 * s);
}
/** moths circling a light (orbit around x,y) */
function mothsAt(c: C2, p: Pal, x: number, y: number, r: number, n: number, t: number, seed: number, s = 1) {
  for (let k = 0; k < n; k++) { const a = t * (1.4 + 0.8 * hs(k, seed)) + k * 2.1; moth(c, p, x + Math.cos(a) * r * (0.5 + 0.5 * hs(k, seed + 1)), y + Math.sin(a * 1.3) * r * 0.6 * (0.5 + 0.5 * hs(k, seed + 2)), s, t, k + seed); }
}
/** a bamboo leaf falling: spiral drift, tumble (time may be frozen by the caller) */
function leafFall(c: C2, p: Pal, x: number, y: number, s: number, ang: number, col?: string) {
  c.save(); c.translate(x, y); c.rotate(ang); c.fillStyle = col ?? K(p, "#c8b07a", "#1a2436");
  c.beginPath(); c.moveTo(-14 * s, 0); c.quadraticCurveTo(0, -3.4 * s, 14 * s, 0); c.quadraticCurveTo(0, 3.4 * s, -14 * s, 0); c.fill();
  if (lit(p)) { c.strokeStyle = "rgba(70,50,20,0.55)"; c.lineWidth = 0.8; c.beginPath(); c.moveTo(-13 * s, 0); c.lineTo(13 * s, 0); c.stroke(); }
  c.restore();
}
function fallingLeaves(c: C2, p: Pal, t: number, n: number, x0: number, x1: number, y0: number, y1: number, seed: number, s = 1, speed = 1) {
  for (let i = 0; i < n; i++) {
    const per = (6 + 5 * hs(i, seed)) / speed, q = ((t / per + hs(i, seed + 1)) % 1 + 1) % 1, x = x0 + hs(i, seed + 2) * (x1 - x0) + 40 * Math.sin(q * 9 + i) * s, y = y0 + q * (y1 - y0);
    leafFall(c, p, x, y, s * (0.7 + 0.5 * hs(i, seed + 3)), Math.sin(q * 11 + i) * 1.2 + i);
  }
}
function dragonfly(c: C2, p: Pal, x: number, y: number, s: number, t: number, ang = 0, frozen = false) {
  c.save(); c.translate(x, y); c.rotate(ang); c.fillStyle = K(p, "#3a4a3a", "#060a14"); c.fillRect(-14 * s, -1.2 * s, 26 * s, 2.4 * s); c.beginPath(); c.arc(13 * s, 0, 2.6 * s, 0, TAU); c.fill();
  for (let k = 0; k < 6; k++) { c.fillStyle = K(p, "rgba(40,50,30,0.6)", "rgba(0,0,0,0.5)"); c.fillRect(-12 * s + k * 4 * s, -1.6 * s, 1 * s, 3.2 * s); } // abdomen rings
  const f = frozen ? 0.6 : 0.5 + 0.5 * Math.sin(t * 40); c.fillStyle = K(p, `rgba(240,244,240,${0.35 + 0.2 * f})`, `rgba(110,130,170,${0.3 + 0.15 * f})`);
  const sp = frozen ? 1 : 0.85 + 0.3 * f;
  for (const sd of [-1, 1]) { c.beginPath(); c.ellipse(5 * s, sd * 7 * s * sp, 3 * s, 8 * s, sd * 0.2, 0, TAU); c.fill(); c.beginPath(); c.ellipse(-1 * s, sd * 7 * s * sp, 2.6 * s, 7 * s, -sd * 0.2, 0, TAU); c.fill(); }
  if (lit(p)) { c.strokeStyle = "rgba(40,40,30,0.4)"; c.lineWidth = 0.6; for (const sd of [-1, 1]) { c.beginPath(); c.moveTo(5 * s, 0); c.lineTo(5 * s, sd * 14 * s * sp); c.moveTo(-1 * s, 0); c.lineTo(-1 * s, sd * 13 * s * sp); c.stroke(); } }
  c.restore();
}
function butterfly(c: C2, p: Pal, x: number, y: number, s: number, t: number, seed: number) {
  const f = 0.3 + 0.7 * Math.abs(Math.sin(t * 6 + seed)); c.fillStyle = K(p, ["#c8a040", "#e8e0c8", "#a85a30"][seed % 3], "#1a2236");
  for (const sd of [-1, 1]) { c.beginPath(); c.ellipse(x + sd * 6 * s * f, y - 3 * s, 7 * s * f, 6 * s, sd * 0.4, 0, TAU); c.fill(); c.beginPath(); c.ellipse(x + sd * 4 * s * f, y + 4 * s, 4 * s * f, 4 * s, sd * 0.3, 0, TAU); c.fill(); }
  c.fillStyle = INK(p, 0.9); c.fillRect(x - 0.8 * s, y - 6 * s, 1.6 * s, 12 * s);
}
function bird(c: C2, p: Pal, x: number, y: number, s: number, flap: number, col?: string) {
  const f = Math.sin(flap); c.strokeStyle = col ?? INK(p, 0.9); c.lineWidth = Math.max(1.2, s * 0.14); c.lineCap = "round";
  c.beginPath(); c.moveTo(x - s, y - s * 0.5 * f); c.quadraticCurveTo(x - s * 0.45, y - s * 0.35 - s * 0.2 * f, x, y); c.quadraticCurveTo(x + s * 0.45, y - s * 0.35 - s * 0.2 * f, x + s, y - s * 0.5 * f); c.stroke();
}
/** rhinoceros hornbill silhouette gliding far away (casque, long tail, slow wingbeats) */
function hornbill(c: C2, p: Pal, x: number, y: number, s: number, t: number) {
  const f = Math.sin(t * 3.2); c.save(); c.translate(x, y); c.fillStyle = K(p, "#4a4234", "#060a14");
  c.beginPath(); c.ellipse(0, 0, 22 * s, 6 * s, 0, 0, TAU); c.fill();
  c.beginPath(); c.moveTo(-18 * s, 0); c.lineTo(-44 * s, -3 * s); c.lineTo(-44 * s, 5 * s); c.closePath(); c.fill(); // tail
  c.beginPath(); c.moveTo(20 * s, -3 * s); c.quadraticCurveTo(36 * s, -6 * s, 48 * s, 4 * s); c.lineTo(22 * s, 3 * s); c.closePath(); c.fill(); // bill
  c.beginPath(); c.moveTo(22 * s, -4 * s); c.quadraticCurveTo(32 * s, -12 * s, 40 * s, -5 * s); c.closePath(); c.fill(); // casque
  for (const sd of [-1, 1]) { c.beginPath(); c.moveTo(-6 * s, 0); c.quadraticCurveTo(0, sd * (24 * f) * s - 6 * s, 10 * s, sd * 30 * f * s - 2 * s); c.lineTo(10 * s, 0); c.closePath(); c.fill(); }
  c.restore();
}
/** bulbul perched: hops and tail flicks (eased) */
function bulbul(c: C2, p: Pal, x: number, y: number, s: number, t: number, seed: number) {
  const q = ((t * 0.6 + hs(seed, 1)) % 1), hop = q > 0.85 ? Math.sin(((q - 0.85) / 0.15) * Math.PI) * 8 * s : 0, flick = Math.max(0, Math.sin(t * 2.3 + seed)) * 0.4;
  c.save(); c.translate(x, y - hop); c.fillStyle = K(p, "#6a5a40", "#070b16");
  c.beginPath(); c.ellipse(0, 0, 9 * s, 6 * s, -0.2, 0, TAU); c.fill(); c.beginPath(); c.arc(8 * s, -6 * s, 4.5 * s, 0, TAU); c.fill();
  c.beginPath(); c.moveTo(8 * s, -10 * s); c.lineTo(5 * s, -15 * s); c.lineTo(11 * s, -10 * s); c.fill(); // crest
  c.save(); c.rotate(flick); c.fillRect(-18 * s, -2 * s, 11 * s, 3 * s); c.restore();
  c.fillStyle = K(p, "#2a2018", "#020409"); c.beginPath(); c.moveTo(12 * s, -6 * s); c.lineTo(16 * s, -5 * s); c.lineTo(12 * s, -4.5 * s); c.fill();
  c.strokeStyle = K(p, "#2a2018", "#020409"); c.lineWidth = 1.2 * s; c.beginPath(); c.moveTo(0, 5 * s); c.lineTo(-1 * s, 10 * s + hop * 0); c.moveTo(3 * s, 5 * s); c.lineTo(3 * s, 10 * s); c.stroke();
  c.restore();
}
function gnats(c: C2, p: Pal, x: number, y: number, r: number, n: number, t: number, seed: number) {
  c.fillStyle = K(p, "rgba(30,20,10,0.8)", "rgba(120,140,180,0.5)"); for (let k = 0; k < n; k++) { const a = t * (0.9 + hs(k, seed)) + k * 2.3; c.fillRect(x + Math.cos(a * 1.3) * r * hs(k, seed + 1), y + Math.sin(a) * r * 0.6 * hs(k, seed + 2), 1.6, 1.6); }
}
function antLine(c: C2, p: Pal, x0: number, y0: number, x1: number, y1: number, n: number, t: number, seed: number, s = 1) {
  c.fillStyle = K(p, "#1a1210", "#04060c");
  for (let k = 0; k < n; k++) { const q = ((t * 0.05 * (0.8 + 0.4 * hs(k, seed)) + k / n) % 1), x = lerp(x0, x1, q), y = lerp(y0, y1, q) + 2 * Math.sin(q * 40 + k); c.beginPath(); c.ellipse(x, y, 2.6 * s, 1.4 * s, 0, 0, TAU); c.ellipse(x + 3.6 * s, y, 1.8 * s, 1.2 * s, 0, 0, TAU); c.fill(); }
}
/** millipede crawling (segment wave) */
function millipede(c: C2, p: Pal, x: number, y: number, s: number, t: number, dir = 1) {
  const off = (t * 6 * s) % 400; c.fillStyle = K(p, "#4a2a1a", "#05070d");
  for (let k = 0; k < 16; k++) { const xx = x + dir * (off - k * 4.2 * s), yy = y + Math.sin(t * 3 + k * 0.6) * 1.2 * s; c.beginPath(); c.ellipse(xx, yy, 2.6 * s, 2 * s, 0, 0, TAU); c.fill(); if (lit(p)) { c.strokeStyle = "rgba(30,15,10,0.6)"; c.lineWidth = 0.6; c.beginPath(); c.moveTo(xx, yy + 1.5 * s); c.lineTo(xx - 1 * s, yy + 3.4 * s + Math.sin(t * 9 + k) * s); c.stroke(); } }
}
/** a leech inching (looping) on a leaf/root */
function leech(c: C2, p: Pal, x: number, y: number, s: number, t: number) {
  const q = (t * 0.7) % 1, arch = Math.sin(q * Math.PI), len = 14 * s * (1 - 0.4 * arch), adv = Math.floor(t * 0.7) * 6 * s;
  c.strokeStyle = K(p, "#3a2a1a", "#05070d"); c.lineWidth = 3 * s; c.beginPath(); c.moveTo(x + adv, y); c.quadraticCurveTo(x + adv + len / 2, y - 10 * s * arch, x + adv + len, y); c.stroke();
}
function mosquito(c: C2, p: Pal, x: number, y: number, t: number, seed: number) {
  const xx = x + 20 * Math.sin(t * 2.3 + seed) + 8 * Math.sin(t * 7.1 + seed), yy = y + 14 * Math.sin(t * 3.1 + seed * 2);
  c.strokeStyle = K(p, "rgba(30,20,10,0.8)", "rgba(110,130,170,0.6)"); c.lineWidth = 1; c.beginPath(); c.moveTo(xx - 3, yy); c.lineTo(xx + 3, yy); c.moveTo(xx, yy); c.lineTo(xx - 3, yy - 3 * Math.abs(Math.sin(t * 50))); c.moveTo(xx, yy); c.lineTo(xx + 2, yy - 3 * Math.abs(Math.sin(t * 50 + 1))); c.stroke();
}
/** spider web between two culms with dew drops glinting (slow breathing in the breeze) */
function web(c: C2, p: Pal, x: number, y: number, r: number, t: number, seed: number) {
  const b = 1 + 0.03 * Math.sin(t * 0.9 + seed); c.strokeStyle = K(p, "rgba(255,252,240,0.55)", "rgba(120,140,180,0.3)"); c.lineWidth = 0.8;
  c.beginPath(); for (let k = 0; k < 9; k++) { const a = (k / 9) * TAU; c.moveTo(x, y); c.lineTo(x + Math.cos(a) * r * b, y + Math.sin(a) * r); }
  for (let ring = 1; ring < 6; ring++) { const rr = (ring / 6) * r; for (let k = 0; k <= 9; k++) { const a = (k / 9) * TAU, xx = x + Math.cos(a) * rr * b, yy = y + Math.sin(a) * rr + 2 * ring * 0.2; if (k) c.lineTo(xx, yy); else c.moveTo(xx, yy); } } c.stroke();
  for (let k = 0; k < 6; k++) { const a = hs(k, seed) * TAU, rr = hs(k, seed + 1) * r, g = 0.5 + 0.5 * Math.sin(t * 1.7 + k * 2); c.fillStyle = K(p, `rgba(255,255,250,${0.5 + 0.4 * g})`, `rgba(170,190,230,${0.3 + 0.4 * g})`); c.beginPath(); c.arc(x + Math.cos(a) * rr, y + Math.sin(a) * rr, 1.6, 0, TAU); c.fill(); }
}
/** cicada on a culm: wing shimmer pulsing with the crickets track */
function cicada(c: C2, p: Pal, x: number, y: number, s: number, t: number, on: number) {
  c.fillStyle = K(p, "#5a4a30", "#060a12"); c.beginPath(); c.ellipse(x, y, 3 * s, 7 * s, 0, 0, TAU); c.fill();
  const v = on * (0.5 + 0.5 * Math.sin(t * 30)); c.fillStyle = K(p, `rgba(240,240,220,${0.3 + 0.3 * v})`, `rgba(110,130,170,${0.2 + 0.2 * v})`); c.beginPath(); c.ellipse(x - 2 * s, y + 3 * s, 2.4 * s, 8 * s, 0.15, 0, TAU); c.ellipse(x + 2 * s, y + 3 * s, 2.4 * s, 8 * s, -0.15, 0, TAU); c.fill();
}
function frog(c: C2, p: Pal, x: number, y: number, s: number, t: number, on: number) {
  c.fillStyle = K(p, "#5a6a3a", "#070c16"); c.beginPath(); c.ellipse(x, y, 9 * s, 6 * s, 0, 0, TAU); c.fill(); c.beginPath(); c.arc(x + 7 * s, y - 5 * s, 3 * s, 0, TAU); c.fill();
  const th = on * Math.max(0, Math.sin(t * 5)); c.fillStyle = K(p, "#d8d0a8", "#2a3450"); c.beginPath(); c.ellipse(x + 8 * s, y + 1 * s, 3 * s * (0.6 + th), 2.4 * s * (0.6 + th), 0, 0, TAU); c.fill();
}
/** flame of a pelita / oil lamp (calm flicker from smooth sines) */
function flame(c: C2, p: Pal, x: number, y: number, s: number, t: number, seed: number) {
  const f = 0.86 + 0.09 * Math.sin(t * 7.3 + seed) + 0.05 * Math.sin(t * 13.1 + seed * 2), ln = 0.18 * Math.sin(t * 2.1 + seed);
  glow(c, p, x, y - 7 * s, 70 * s, "255,190,110", 0.5 * f);
  c.fillStyle = K(p, "#fff6d8", "#ffd890"); c.beginPath(); c.moveTo(x - 4 * s, y); c.quadraticCurveTo(x - 5 * s, y - 9 * s * f, x + ln * 10 * s, y - 18 * s * f); c.quadraticCurveTo(x + 5 * s, y - 9 * s * f, x + 4 * s, y); c.closePath(); c.fill();
  c.fillStyle = K(p, "#fffdf0", "#fff4d0"); c.beginPath(); c.ellipse(x, y - 4 * s, 1.8 * s, 4 * s * f, 0, 0, TAU); c.fill();
}
/** pelita on a bamboo pole (pole cached elsewhere or drawn here) */
function pelita(c: C2, p: Pal, x: number, y: number, h: number, s: number, t: number, seed: number) {
  c.strokeStyle = BAM(p, 3); c.lineWidth = 6 * s; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (hs(seed, 1) - 0.5) * 6, y - h); c.stroke();
  if (lit(p)) { c.strokeStyle = INK(p, 0.5); c.lineWidth = 1; for (let k = 1; k < 4; k++) { c.beginPath(); c.moveTo(x - 3 * s, y - h * k / 4); c.lineTo(x + 3 * s, y - h * k / 4); c.stroke(); } }
  const tx = x + (hs(seed, 1) - 0.5) * 6, ty = y - h; c.fillStyle = K(p, "#8a8678", "#1a2030"); c.fillRect(tx - 5 * s, ty - 9 * s, 10 * s, 10 * s);
  flame(c, p, tx, ty - 9 * s, s, t, seed);
}
/** ketupat hanging on a strand (diamond weave + tails), sways */
function ketupat(c: C2, p: Pal, x: number, y: number, len: number, s: number, t: number, seed: number) {
  const sw = 0.06 * Math.sin(t * 1.1 + seed) * (0.6 + 0.4 * gust(t)), ex = x + Math.sin(sw) * len, ey = y + Math.cos(sw) * len;
  c.strokeStyle = K(p, "#8a7a50", "#1a2030"); c.lineWidth = 1.2; c.beginPath(); c.moveTo(x, y); c.lineTo(ex, ey); c.stroke();
  c.save(); c.translate(ex, ey + 14 * s); c.rotate(sw * 1.5 + Math.PI / 4);
  c.fillStyle = K(p, "#c8c070", "#1e2a30"); c.fillRect(-10 * s, -10 * s, 20 * s, 20 * s);
  c.strokeStyle = K(p, "rgba(80,70,20,0.75)", "rgba(0,0,0,0.5)"); c.lineWidth = 1; c.beginPath(); for (let k = -2; k <= 2; k++) { c.moveTo(-10 * s, k * 4 * s); c.lineTo(10 * s, k * 4 * s); c.moveTo(k * 4 * s, -10 * s); c.lineTo(k * 4 * s, 10 * s); } c.stroke();
  c.strokeStyle = K(p, "#a8a058", "#1a2428"); c.lineWidth = 2 * s; c.beginPath(); c.moveTo(10 * s, 10 * s); c.quadraticCurveTo(16 * s, 18 * s, 14 * s, 26 * s); c.moveTo(8 * s, 10 * s); c.quadraticCurveTo(10 * s, 20 * s, 6 * s, 26 * s); c.stroke();
  c.restore();
}

// ================================================================= props: kapcai, ambulance, parang, sack, clipboard
/** kapcai (side-view underbone), sprite facing +x; x = centre, y = ground, L = length in px */
function paintKapcai(g: C2, p: Pal) {
  g.translate(350, 440);
  const body = K(p, "#b24a3a", "#1a1626"), dark = K(p, "#2a2622", "#04060c"), chrome = K(p, "#d8d4c8", "#2a3450");
  const wheel = (cx: number) => {
    g.fillStyle = dark; g.beginPath(); g.arc(cx, -95, 95, 0, TAU); g.fill();
    g.strokeStyle = chrome; g.lineWidth = 7; g.beginPath(); g.arc(cx, -95, 68, 0, TAU); g.stroke();
    g.lineWidth = 2; g.beginPath(); for (let k = 0; k < 18; k++) { const a = (k / 18) * TAU; g.moveTo(cx + Math.cos(a) * 16, -95 + Math.sin(a) * 16); g.lineTo(cx + Math.cos(a + 0.5) * 66, -95 + Math.sin(a + 0.5) * 66); } g.stroke();
    g.fillStyle = chrome; g.beginPath(); g.arc(cx, -95, 18, 0, TAU); g.fill(); g.fillStyle = dark; g.beginPath(); g.arc(cx, -95, 7, 0, TAU); g.fill();
    if (lit(p)) { g.strokeStyle = "rgba(255,250,236,0.35)"; g.lineWidth = 3; g.beginPath(); g.arc(cx, -95, 88, -2.6, -1.4); g.stroke(); g.strokeStyle = INK(p, 0.8); g.lineWidth = 2; g.beginPath(); g.arc(cx, -95, 95, 0, TAU); g.stroke(); for (let k = 0; k < 30; k++) { const a = (k / 30) * TAU; g.beginPath(); g.moveTo(cx + Math.cos(a) * 88, -95 + Math.sin(a) * 88); g.lineTo(cx + Math.cos(a) * 95, -95 + Math.sin(a) * 95); g.stroke(); } }
  };
  wheel(-205); wheel(215);
  g.strokeStyle = dark; g.lineWidth = 16; g.beginPath(); g.moveTo(-205, -95); g.lineTo(-40, -125); g.stroke(); // swingarm
  g.strokeStyle = K(p, "#4a4440", "#0a0e18"); g.lineWidth = 6; g.beginPath(); g.moveTo(-50, -118); g.lineTo(-200, -100); g.stroke(); // chain guard
  g.strokeStyle = dark; g.lineWidth = 9; g.beginPath(); g.moveTo(-170, -105); g.lineTo(-150, -250); g.stroke(); // shock
  g.fillStyle = K(p, "#5a524a", "#0c111c"); g.beginPath(); g.roundRect(-80, -185, 130, 82, 14); g.fill(); // engine
  g.strokeStyle = INK(p, 0.6); g.lineWidth = 2; for (let k = 0; k < 5; k++) { g.beginPath(); g.moveTo(-70 + k * 22, -180); g.lineTo(-70 + k * 22, -110); g.stroke(); }
  g.strokeStyle = chrome; g.lineWidth = 12; g.beginPath(); g.moveTo(-10, -110); g.quadraticCurveTo(-120, -80, -240, -140); g.stroke(); // exhaust
  g.fillStyle = chrome; g.beginPath(); g.ellipse(-265, -150, 55, 18, -0.22, 0, TAU); g.fill(); g.fillStyle = dark; g.beginPath(); g.ellipse(-318, -162, 6, 9, 0, 0, TAU); g.fill();
  g.fillStyle = K(p, "#8a8070", "#141a28"); g.fillRect(-245, -168, 50, 10); // heat shield
  g.fillStyle = body; poly(g, [[60, -140], [130, -140], [158, -300], [118, -350], [84, -306]]); g.fill(); // leg shield
  if (lit(p)) { g.strokeStyle = INK(p, 0.8); g.lineWidth = 2.5; g.stroke(); }
  g.fillStyle = dark; g.fillRect(-10, -150, 75, 16); // floor step
  g.fillStyle = body; g.beginPath(); g.moveTo(-30, -235); g.lineTo(-290, -248); g.quadraticCurveTo(-312, -230, -300, -200); g.quadraticCurveTo(-200, -190, -150, -160); g.lineTo(-40, -165); g.closePath(); g.fill(); // side cover
  if (lit(p)) { g.strokeStyle = INK(p, 0.8); g.lineWidth = 2.5; g.stroke(); }
  g.strokeStyle = K(p, "#f0e8d0", "#3a4460"); g.lineWidth = 4; g.beginPath(); g.moveTo(-60, -205); g.lineTo(-260, -218); g.moveTo(-80, -192); g.lineTo(-230, -200); g.stroke(); // decal stripes
  g.fillStyle = body; g.beginPath(); g.arc(-205, -95, 110, Math.PI * 1.1, Math.PI * 1.75); g.lineTo(-205, -170); g.closePath(); g.fill(); // rear fender
  g.fillStyle = K(p, "#c83a2a", "#3a1420"); g.beginPath(); g.roundRect(-322, -240, 26, 22, 5); g.fill(); // tail lamp
  g.fillStyle = K(p, "#e8e4d8", "#2a3450"); g.save(); g.translate(-318, -196); g.rotate(-0.3); g.fillRect(-6, -18, 12, 40); g.restore(); // plate edge
  g.fillStyle = dark; g.beginPath(); g.moveTo(-40, -238); g.quadraticCurveTo(-150, -268, -280, -258); g.quadraticCurveTo(-290, -244, -270, -240); g.quadraticCurveTo(-150, -246, -40, -226); g.closePath(); g.fill(); // seat
  if (lit(p)) { g.strokeStyle = "rgba(255,246,226,0.35)"; g.lineWidth = 3; g.beginPath(); g.moveTo(-60, -240); g.quadraticCurveTo(-150, -262, -260, -254); g.stroke(); }
  g.strokeStyle = chrome; g.lineWidth = 10; g.beginPath(); g.moveTo(120, -350); g.lineTo(215, -95); g.stroke(); // fork
  g.fillStyle = body; g.beginPath(); g.arc(215, -95, 106, Math.PI * 1.15, Math.PI * 1.7); g.lineTo(215, -150); g.closePath(); g.fill(); // front fender
  g.fillStyle = body; g.beginPath(); g.roundRect(70, -420, 120, 62, 20); g.fill(); // handlebar cover
  if (lit(p)) { g.strokeStyle = INK(p, 0.8); g.lineWidth = 2.5; g.stroke(); }
  g.fillStyle = K(p, "#f6f2e0", "#5a6a8a"); g.beginPath(); g.ellipse(186, -392, 12, 20, 0, 0, TAU); g.fill(); // headlamp
  g.strokeStyle = dark; g.lineWidth = 9; g.beginPath(); g.moveTo(80, -410); g.lineTo(30, -418); g.stroke(); g.lineWidth = 4; g.beginPath(); g.moveTo(110, -418); g.lineTo(80, -500); g.stroke(); // grip + mirror stalk
  g.fillStyle = dark; g.beginPath(); g.ellipse(76, -512, 20, 13, -0.2, 0, TAU); g.fill();
  g.strokeStyle = dark; g.lineWidth = 7; g.beginPath(); g.moveTo(-30, -118); g.lineTo(-62, -2); g.stroke(); // side stand
  g.fillStyle = K(p, "#e0d8c0", "#26304a"); g.beginPath(); g.arc(-150, -282, 34, Math.PI, TAU); g.lineTo(-116, -270); g.lineTo(-184, -270); g.closePath(); g.fill(); // helmet on the seat
  if (lit(p)) { g.strokeStyle = INK(p, 0.8); g.lineWidth = 2; g.stroke(); }
  g.fillStyle = dark; g.fillRect(-176, -285, 52, 10);
}
function kapcai(c: C2, p: Pal, x: number, y: number, L: number, dir: 1 | -1 = 1) {
  const cv = sprite(p, "kapcai", 700, 460, 1, (g) => paintKapcai(g, p)), k = L / 600;
  c.save(); c.translate(x, y); c.scale(dir * k, k); c.drawImage(cv, -350, -440, 700, 460); c.restore();
}
/** ambulance (van, side view, facing +x), sprite; x = centre, y = ground, L = length */
function paintAmbulance(g: C2, p: Pal) {
  g.translate(460, 420);
  const bodyC = K(p, "#f2eee2", "#2a3450"), dark = K(p, "#2a2622", "#04060c"), stripe = K(p, "#c84030", "#3a1824"), glass = K(p, "#6a7480", "#0c1424");
  g.fillStyle = bodyC; g.beginPath(); g.moveTo(-410, -60); g.lineTo(-410, -360); g.lineTo(230, -360); g.quadraticCurveTo(300, -350, 330, -250); g.lineTo(400, -200); g.quadraticCurveTo(420, -150, 410, -60); g.closePath(); g.fill();
  if (lit(p)) { g.strokeStyle = INK(p, 0.85); g.lineWidth = 3; g.stroke(); }
  g.fillStyle = stripe; g.fillRect(-410, -190, 820, 26); g.fillRect(-410, -152, 820, 8);
  for (let k = 0; k < 16; k++) { g.fillStyle = k % 2 ? stripe : K(p, "#e8d040", "#2a2a30"); g.fillRect(-410 + k * 51, -120, 51, 18); } // battenburg strip
  g.fillStyle = glass; g.beginPath(); g.moveTo(200, -340); g.lineTo(240, -340); g.quadraticCurveTo(290, -330, 312, -250); g.lineTo(200, -250); g.closePath(); g.fill(); // cab window
  g.fillRect(-380, -320, 150, 70); g.fillRect(-200, -320, 150, 70); // rear windows (frosted)
  g.fillStyle = K(p, "rgba(255,255,250,0.5)", "rgba(80,100,140,0.4)"); g.fillRect(-372, -312, 134, 18); g.fillRect(-192, -312, 134, 18);
  g.strokeStyle = INK(p, 0.7); g.lineWidth = 3; g.beginPath(); g.moveTo(-405, -355); g.lineTo(-405, -65); g.moveTo(180, -355); g.lineTo(180, -65); g.moveTo(-20, -350); g.lineTo(-20, -65); g.stroke(); // door seams
  g.fillStyle = dark; g.fillRect(150, -230, 24, 8); g.fillRect(-60, -230, 24, 8); // handles
  txt(g, "AMBULANS", -100, -228, 46, K(p, "#c84030", "#c8d0e6"), 900);
  g.fillStyle = K(p, "#f6f2e0", "#6a7a9a"); g.beginPath(); g.ellipse(400, -170, 12, 20, 0, 0, TAU); g.fill(); // headlight
  g.fillStyle = dark; g.fillRect(300, -300, 16, 40); // mirror
  g.fillStyle = K(p, "#8a8070", "#141a28"); g.fillRect(-420, -80, 830, 22); // bumper line
  for (const wx of [-260, 250]) { g.fillStyle = dark; g.beginPath(); g.arc(wx, -60, 62, 0, TAU); g.fill(); g.fillStyle = K(p, "#c8c4b8", "#2a3450"); g.beginPath(); g.arc(wx, -60, 30, 0, TAU); g.fill(); g.fillStyle = dark; g.beginPath(); g.arc(wx, -60, 10, 0, TAU); g.fill(); g.fillStyle = bodyC; g.beginPath(); g.arc(wx, -60, 76, Math.PI * 1.05, Math.PI * 1.95); g.lineTo(wx + 74, -60); g.lineTo(wx - 74, -60); g.closePath(); g.globalCompositeOperation = "destination-over"; g.fill(); g.globalCompositeOperation = "source-over"; }
  g.fillStyle = dark; g.fillRect(140, -385, 170, 25); // light bar base
}
function ambulance(c: C2, p: Pal, x: number, y: number, L: number, t: number) {
  const cv = sprite(p, "ambulans", 920, 470, 1, (g) => paintAmbulance(g, p)), k = L / 820;
  c.save(); c.translate(x, y); c.scale(k, k); c.drawImage(cv, -460, -420, 920, 470);
  // rotating light bar: red and blue lamps alternate (smooth)
  const r = Math.pow(Math.max(0, Math.cos(t * 7)), 3), b = Math.pow(Math.max(0, Math.cos(t * 7 + Math.PI)), 3);
  c.fillStyle = K(p, `rgb(255,${Math.round(200 - 120 * r)},${Math.round(190 - 120 * r)})`, `rgb(${Math.round(90 + 165 * r)},30,30)`); c.beginPath(); c.roundRect(150, -410, 70, 28, 8); c.fill();
  c.fillStyle = K(p, `rgb(${Math.round(210 - 120 * b)},${Math.round(220 - 80 * b)},255)`, `rgb(30,${Math.round(40 + 80 * b)},${Math.round(90 + 165 * b)})`); c.beginPath(); c.roundRect(232, -410, 70, 28, 8); c.fill();
  glow(c, p, 185, -396, 200, "255,60,40", 0.6 * r); glow(c, p, 267, -396, 200, "90,140,255", 0.6 * b);
  c.restore();
}
/** parang held in a fist: handle across the fist, blade forward-down (clean, glint) */
function parang(c: C2, p: Pal, J: Joints, which: "F" | "B", s: number, glint = 0, tilt = 0) {
  const an = which === "F" ? J.anchF : J.anchB, ax = an.axis + tilt * J.d, v: P2 = [Math.sin(ax), Math.cos(ax)], n: P2 = [-v[1], v[0]], o = an.c;
  const P = (a: number, b: number): P2 => [o[0] + v[0] * a * s + n[0] * b * s, o[1] + v[1] * a * s + n[1] * b * s];
  c.fillStyle = K(p, "#6a4a2a", "#0a0c16"); poly(c, [P(-0.3, -0.05), P(0.08, -0.06), P(0.08, 0.06), P(-0.3, 0.05)]); c.fill(); // handle
  c.fillStyle = K(p, "#d8d8d0", "#3a4a6a"); c.beginPath(); const a0 = P(0.08, -0.05), a1 = P(0.9, -0.1), a2 = P(1.1, 0.1), a3 = P(0.9, 0.2), a4 = P(0.08, 0.06);
  c.moveTo(a0[0], a0[1]); c.lineTo(a1[0], a1[1]); c.quadraticCurveTo(a2[0], a2[1], a3[0], a3[1]); c.lineTo(a4[0], a4[1]); c.closePath(); c.fill();
  if (lit(p)) { c.strokeStyle = INK(p, 0.8); c.lineWidth = 1.5; c.stroke(); }
  c.strokeStyle = K(p, "rgba(255,255,250,0.85)", "rgba(170,195,235,0.6)"); c.lineWidth = 2; c.beginPath(); const e0 = P(0.15, -0.035), e1 = P(0.88, -0.07); c.moveTo(e0[0], e0[1]); c.lineTo(e1[0], e1[1]); c.stroke();
  if (glint > 0.02) { const q = P(0.3 + 0.5 * glint, 0), gg = 10 * glint; c.fillStyle = K(p, `rgba(255,255,250,${glint})`, `rgba(220,235,255,${glint})`); c.beginPath(); c.moveTo(q[0] - gg * 2, q[1]); c.lineTo(q[0], q[1] - gg * 0.4); c.lineTo(q[0] + gg * 2, q[1]); c.lineTo(q[0], q[1] + gg * 0.4); c.closePath(); c.fill(); c.beginPath(); c.moveTo(q[0], q[1] - gg * 2); c.lineTo(q[0] + gg * 0.4, q[1]); c.lineTo(q[0], q[1] + gg * 2); c.lineTo(q[0] - gg * 0.4, q[1]); c.closePath(); c.fill(); }
}
/** folded gunny sack tucked in the belt behind the hip */
function sackAt(c: C2, p: Pal, J: Joints) {
  const u = J.u, d = J.d, h = J.hip, x = h[0] - d * 0.07 * u, y = h[1] - 0.02 * u;
  c.fillStyle = K(p, "#b89a62", "#141a26"); c.beginPath(); c.moveTo(x, y); c.lineTo(x - d * 0.05 * u, y + 0.01 * u); c.lineTo(x - d * 0.06 * u, y + 0.16 * u); c.lineTo(x - d * 0.005 * u, y + 0.17 * u); c.closePath(); c.fill();
  c.strokeStyle = K(p, "rgba(70,50,20,0.6)", "rgba(80,100,140,0.25)"); c.lineWidth = 1; c.beginPath(); for (let k = 0; k < 7; k++) { c.moveTo(x - d * 0.055 * u, y + 0.02 * u + k * 0.02 * u); c.lineTo(x - d * 0.005 * u, y + 0.025 * u + k * 0.02 * u); } c.stroke();
}

// ================================================================= Ajib (rig v4 via stanley(): cap + plain tee, no pack) + head-turn trick
const AJ_SEED = 16, AJIB_SEED = 4; // scenesA draws Ajib as penduduk seed 4 (cap, plain tee) with a rolled gunny sack on his back: same here
const lookAj = (p: Pal): Look => ({ age: "adult", hairStyle: "cap", thin: hash(AJIB_SEED * 13.7 + 6 * 3.31) < 0.5, line: cvl(p, 0.95) });
type AjAct = "slump" | "listen" | "hike";
/** rolled guni tied across his back (drawn BEHIND the body, as in scenesA) */
function sackBehind(c: C2, p: Pal, x: number, y: number, Hh: number, pose: SidePose) {
  const J0 = sideJoints(x, y, Hh, pose, lookAj(p)), d = J0.d, sh = J0.sh, hp = J0.hip, u = Hh;
  const bx = lerp(sh[0], hp[0], 0.4) - d * 0.085 * u, by = lerp(sh[1], hp[1], 0.4);
  c.save(); c.translate(bx, by); c.rotate(-d * 0.18); c.fillStyle = K(p, "#b49a6a", p.fig); c.beginPath(); c.roundRect(-0.045 * u, -0.17 * u, 0.09 * u, 0.3 * u, 0.04 * u); c.fill();
  c.strokeStyle = K(p, "rgba(70,50,24,0.6)", "rgba(80,100,140,0.35)"); c.lineWidth = Math.max(1, u * 0.002); c.beginPath(); for (let i = 0; i < 9; i++) { const yy = -0.15 * u + i * 0.034 * u; c.moveTo(-0.04 * u, yy); c.lineTo(0.04 * u, yy + 0.008 * u); } c.stroke();
  c.strokeStyle = K(p, "#d8c070", "#2a3450"); c.lineWidth = Math.max(1, u * 0.004); c.beginPath(); c.moveTo(-0.05 * u, -0.08 * u); c.lineTo(0.05 * u, -0.08 * u); c.moveTo(-0.05 * u, 0.06 * u); c.lineTo(0.05 * u, 0.06 * u); c.stroke();
  c.restore();
}
/** Ajib = penduduk seed 4 like scenesA; slump = seated weak against a tree (kneesUp, head down, heavy eyes).
 *  sx = head facing (1 = as the body; |sx| < 1 = turned toward/away from us, sign < 0 = facing back). sack = rolled guni on the back. */
function ajib(c: C2, p: Pal, x: number, y: number, Hh: number, pose0: SidePose, t: number, act: AjAct = "listen", weak = 0, sx = 1, sack = false): Joints {
  const fill = p.fig;
  const slump: SidePose = act === "slump" ? { posture: "kneesUp", lean: 0.3, head: 0.34 + 0.2 * weak, eye: 0.45 * weak, curlF: 0.45, curlB: 0.45 } : {};
  const pose: SidePose = { idle: { t, seed: AJIB_SEED, amount: act === "slump" ? 0.3 : 0.85 }, ...slump, ...pose0 }, opt = { t, seed: AJIB_SEED, act: "stand" as const };
  if (sack) sackBehind(c, p, x, y, Hh, pose);
  if (sx > 0.999) return penduduk(c, p, x, y, Hh, fill, pose, opt);
  const look = lookAj(p);
  const J0 = sideJoints(x, y, Hh, pose, look);
  const d = J0.d, size = J0.HS * 1.115, hc: P2 = [J0.head[0] + d * 0.05 * size, J0.head[1] - 0.12 * size], r = 0.82 * size;
  c.save(); c.beginPath(); c.rect(-4000, -4000, 9000, 9000); c.arc(hc[0], hc[1], r, 0, TAU, true); c.clip("evenodd");
  const J = penduduk(c, p, x, y, Hh, fill, pose, opt); c.restore();
  { const nk = J.neck, hd = J.head; c.strokeStyle = fill; c.lineWidth = 0.42 * size; c.lineCap = "round"; c.beginPath(); c.moveTo(nk[0], nk[1] + 0.1 * size); c.lineTo(hd[0], hd[1] + 0.22 * size); c.stroke(); }
  c.save(); c.translate(J.head[0], J.head[1]); c.scale(sx * d, 1);
  drawHead(c, 0, 0, size, fill, look, { pitch: J.local.headPitch, blink: J.local.blink, gaze: J.local.gaze, jaw: J.local.jaw, age: "adult" });
  c.restore();
  return J;
}
/** pseudo-3D turn: k 0..1 -> sx 1 .. -1 with |sx| >= 0.62 (sign flips at mid-turn) */
const turnSx = (k: number) => { const cs = Math.cos(k * Math.PI * 0.94); return Math.sign(cs || 1) * (0.62 + 0.38 * Math.abs(cs)); };
/** arm reach toward an aim point (for torches: the beam then leaves along the forearm) */
const reachTo = (x: number, y: number, Hh: number, shY: number, aim: P2, len = 0.34): P2 => { const sx = x, sy = y - shY * Hh, dx = aim[0] - sx, dy = aim[1] - sy, L = Math.hypot(dx, dy) || 1; return [sx + (dx / L) * len * Hh, sy + (dy / L) * len * Hh]; };
const lensOr = (J: Joints | null, fb: P2): P2 => (J?.lens ? [J.lens[0], J.lens[1]] : fb);

// ================================================================= fireworks far behind (Hari Raya night): deterministic bursts
const FW_P = 1.1;
function fwBursts(t: number, seed: number, x0: number, x1: number, y0: number, y1: number) {
  const out: { x: number; y: number; a: number; k: number }[] = [], k1 = Math.floor(t / FW_P);
  for (let k = k1 - 2; k <= k1 + 1; k++) { const tk = k * FW_P + 0.45 * hs(k, seed); const a = t - tk; if (a < -0.5 || a > 1.9) continue; out.push({ x: x0 + hs(k, seed + 1) * (x1 - x0), y: y0 + hs(k, seed + 2) * (y1 - y0), a, k }); }
  return out;
}
function fireworks(c: C2, p: Pal, t: number, seed: number, x0: number, x1: number, y0: number, y1: number, R: number) {
  for (const b of fwBursts(t, seed, x0, x1, y0, y1)) {
    if (b.a < 0) { const q = 1 + b.a / 0.5, yy = b.y + (1 - q) * 180; c.fillStyle = K(p, "rgba(255,246,220,0.9)", "rgba(255,220,160,0.85)"); c.fillRect(b.x - 1.2, yy, 2.4, 12); continue; }
    const r = R * (0.6 + 0.6 * hs(b.k, seed + 3)) * (1 - Math.exp(-b.a * 3.2)), fade = Math.pow(clamp(1 - b.a / 1.9), 1.6), col = ["255,210,140", "255,150,120", "200,230,255", "255,240,190"][Math.floor(hs(b.k, seed + 4) * 4)];
    glow(c, p, b.x, b.y, r * 1.7, col, 0.22 * fade);
    c.fillStyle = lit(p) ? `rgba(255,250,236,${0.9 * fade})` : `rgba(${col},${0.95 * fade})`;
    for (let i = 0; i < 24; i++) { const an = (i / 24) * TAU + hs(b.k, seed + 5), rr = r * (0.85 + 0.15 * hs(i, b.k)), px = b.x + Math.cos(an) * rr, py = b.y + Math.sin(an) * rr + 26 * b.a * b.a; c.beginPath(); c.arc(px, py, 2.3 * (1 - 0.4 * b.a / 1.9), 0, TAU); c.fill(); }
  }
}
const fwLights = (t: number, seed: number, x0: number, x1: number, y0: number, y1: number): Light[] =>
  fwBursts(t, seed, x0, x1, y0, y1).filter((b) => b.a > 0).map((b) => spot(b.x, b.y, 260, 0.4 * Math.exp(-b.a * 1.8), FIRE));

// ================================================================= kampung bits (cached painters)
/** small far kampung house on stilts with lit windows (cached) */
function farHouse(g: C2, p: Pal, x: number, y: number, s: number, seed: number) {
  g.fillStyle = K(p, "#8a7a62", "#070b16"); for (let k = 0; k < 4; k++) g.fillRect(x - 40 * s + k * 26 * s, y - 24 * s, 4 * s, 24 * s);
  g.fillRect(x - 46 * s, y - 70 * s, 92 * s, 46 * s);
  g.fillStyle = K(p, "#6a6a66", "#05080f"); poly(g, [[x - 56 * s, y - 68 * s], [x, y - 104 * s], [x + 56 * s, y - 68 * s]]); g.fill();
  for (let k = 0; k < 2; k++) { g.fillStyle = K(p, "#f6e2b0", "#e8b060"); g.fillRect(x - 30 * s + k * 38 * s, y - 60 * s, 16 * s, 18 * s); }
  if (hs(seed, 1) < 0.6) for (let k = 0; k < 5; k++) { g.fillStyle = K(p, "#fff0c8", "#ffc870"); g.beginPath(); g.arc(x - 60 * s + k * 30 * s, y + 4 * s, 2.4 * s, 0, TAU); g.fill(); }
}
function palm(g: C2, p: Pal, x: number, y: number, h: number, seed: number, col: string) {
  g.strokeStyle = col; g.lineWidth = Math.max(2, h * 0.025); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + h * 0.12, y - h * 0.5, x + h * 0.05, y - h); g.stroke();
  g.fillStyle = col; for (let k = 0; k < 9; k++) { const a = (k / 9) * TAU + hs(k, seed) * 0.3, L = h * (0.32 + 0.1 * hs(k, seed + 1)), tx = x + h * 0.05, ty = y - h; g.beginPath(); g.moveTo(tx, ty); g.quadraticCurveTo(tx + Math.cos(a) * L * 0.6, ty + Math.sin(a) * L * 0.3 - L * 0.25, tx + Math.cos(a) * L, ty + Math.abs(Math.sin(a)) * L * 0.5 + L * 0.1); g.lineTo(tx + Math.cos(a) * L * 0.9, ty + Math.abs(Math.sin(a)) * L * 0.4 + L * 0.14); g.closePath(); g.fill(); }
}
function treeMass(g: C2, p: Pal, x: number, y: number, w: number, h: number, seed: number, col: string) {
  g.fillStyle = col; for (let k = 0; k < 14; k++) { g.beginPath(); g.ellipse(x + (hs(k, seed) - 0.5) * w, y - hs(k, seed + 1) * h, w * (0.18 + 0.14 * hs(k, seed + 2)), h * (0.14 + 0.1 * hs(k, seed + 3)), 0, 0, TAU); g.fill(); }
}

// =================================================================================================
// 1. FOUND (19.31-22.7): the night of Hari Raya at the forest edge. a) wide: villagers with torches, the kampung far behind with
//    pelita and small fireworks; Ajib slumped weak against a big tree, a villager kneels beside him with his torch; at [ditemui] the
//    other beams settle on him and the kneeler's hand reaches his shoulder. b) [lemah] close on his tired face (side view).
// =================================================================================================
const [FOA, FOB] = SHOT_RANGE("found");
const F_DI = CUE("ditemui"), F_LM = snap(CUE("lemah"));
const FGY = 1255;
const FAJ = { x: 690, y: FGY + 8, h: ADULT }, FKN = { x: 365, y: FGY + 10, h: ADULT, seed: 5 }, FKW = { x: 265, y: FGY, h: ADULT, seed: 1 }, FBM = { x: 105, y: FGY - 6, h: Math.round(ADULT * 0.98), seed: 31 }, FCL = { x: 850, y: 1175, h: Math.round(ADULT * 0.78), seed: 19 };
const FTREE = { x: 770, w: 120 };
const foMid = mkClumps(7, -PAD, 520, 1160, 1230, 1300, 20, 30, 401);
function foBack(g: C2, p: Pal) {
  vgrad(g, -PAD, 1100, [[0, K(p, "#9aa0a8", "#02040c")], [0.6, K(p, "#b8b4a8", "#0a1428")], [1, K(p, "#d0c4a8", "#1a2440")]]);
  g.fillStyle = K(p, "#f4f0e0", "#d8e0f0"); for (let k = 0; k < 60; k++) { const x = 400 + hs(k, 3) * 900, y = 120 + hs(k, 4) * 700; g.globalAlpha = 0.3 + 0.5 * hs(k, 5); g.beginPath(); g.arc(x, y, 1 + hs(k, 6) * 1.4, 0, TAU); g.fill(); } g.globalAlpha = 1;
  g.fillStyle = K(p, "#8a8a80", "#060b18"); g.beginPath(); g.moveTo(-PAD, 1010); for (let x = -PAD; x <= W + PAD; x += 30) g.lineTo(x, 960 - 40 * Math.abs(Math.sin(x * 0.004 + 1)) - 22 * Math.abs(Math.sin(x * 0.013))); g.lineTo(W + PAD, 1100); g.lineTo(-PAD, 1100); g.closePath(); g.fill();
  for (let k = 0; k < 6; k++) palm(g, p, 560 + k * 120 + 40 * hs(k, 7), 1010, 150 + 60 * hs(k, 8), k + 3, K(p, "#6a6a5a", "#04070f"));
  for (let k = 0; k < 6; k++) farHouse(g, p, 600 + k * 110 + 30 * hs(k, 9), 1012 + 6 * hs(k, 10), 0.75 + 0.2 * hs(k, 11), k + 20);
  g.fillStyle = K(p, "#7a7464", "#04070e"); g.fillRect(-PAD, 1010, W + 2 * PAD, 100);
  vgrad(g, 900, 1060, [[0, HAZE(p, 0)], [1, HAZE(p, 0.45)]]);
}
function foForest(g: C2, p: Pal) {
  // the forest edge on the left: tree masses, bamboo clumps, the big tree behind Ajib (trunk + buttress roots), ground
  treeMass(g, p, 150, 1180, 700, 900, 411, K(p, "#5e6648", "#03060e"));
  treeMass(g, p, 980, 1100, 360, 340, 412, K(p, "#646a50", "#04070f"));
  clumpsLayer(g, p, foMid, 0.18, 300, 1200, 0.8);
  g.fillStyle = K(p, "#7a6648", "#070b16"); g.beginPath(); g.moveTo(FTREE.x - FTREE.w / 2, FGY + 10); g.quadraticCurveTo(FTREE.x - FTREE.w * 0.4, 500, FTREE.x - FTREE.w * 0.3, -PAD); g.lineTo(FTREE.x + FTREE.w * 0.35, -PAD); g.quadraticCurveTo(FTREE.x + FTREE.w * 0.45, 500, FTREE.x + FTREE.w / 2, FGY + 10); g.closePath(); g.fill();
  if (lit(p)) { g.strokeStyle = INK(p, 0.8); g.lineWidth = 3; g.stroke(); g.strokeStyle = INK(p, 0.35); g.lineWidth = 1.4; for (let k = 0; k < 18; k++) { const x = FTREE.x - FTREE.w * 0.4 + k * FTREE.w * 0.045; g.beginPath(); g.moveTo(x, FGY); g.quadraticCurveTo(x + 6 * Math.sin(k), 600, x + 3, -PAD); g.stroke(); } }
  for (const sd of [-1, 1]) { g.fillStyle = K(p, "#6e5c40", "#060a14"); g.beginPath(); g.moveTo(FTREE.x + sd * FTREE.w * 0.3, FGY - 220); g.quadraticCurveTo(FTREE.x + sd * FTREE.w * 0.8, FGY - 60, FTREE.x + sd * FTREE.w * 1.5, FGY + 14); g.lineTo(FTREE.x + sd * FTREE.w * 0.3, FGY + 14); g.closePath(); g.fill(); if (lit(p)) { g.strokeStyle = INK(p, 0.7); g.lineWidth = 2; g.stroke(); } }
  g.fillStyle = K(p, "#8a8a5a", "#0a1420"); for (let k = 0; k < 14; k++) { g.beginPath(); g.ellipse(FTREE.x - 30 + hs(k, 13) * 60, 200 + k * 60, 10, 4, hs(k, 14), 0, TAU); g.fill(); } // moss patches on the trunk
  floorPaint(g, p, FGY - 20, 415, 700, [380, 1420, 70]);
  vgrad(g, FGY - 40, FGY + 10, [[0, HAZE(p, 0)], [1, HAZE(p, 0.25)]], -PAD, W + PAD);
}
const fkAim = (t: number): P2 => { const j = jget("fo-aj", t); return j ? [j.head[0] - 10, j.head[1] + 30] : [FAJ.x - 40, FAJ.y - 0.4 * FAJ.h]; };
const foSweep = (t: number, k: number): P2 => [520 + 300 * Math.sin(t * 0.55 + k * 2.1), 1000 + 160 * Math.sin(t * 0.37 + k)];
const foAim = (t: number, k: number): P2 => { const s = foSweep(t, k), a = fkAim(t), q = move(t, F_DI - 0.6, F_DI + 0.15, 0, 1); return [lerp(s[0], a[0], q), lerp(s[1], a[1], q)]; };
function drawFoundWide(c: C2, p: Pal, t: number, L: LayerFn) {
  const mi = mist(t), cr = cricketsOn(t);
  L(0.5); full(c, p, "fo:back", (g) => foBack(g, p), 0.8);
  fireworks(c, p, t, 7, 620, 1080, 560, 800, 70);
  for (let k = 0; k < 10; k++) glow(c, p, 560 + k * 66, 1016 + 4 * hs(k, 3), 26, "255,190,110", 0.45 + 0.15 * Math.sin(t * 3 + k));
  fogBand(c, p, 1010, 80, 0.55 * mi, t, 3);
  L(0.85); full(c, p, "fo:forest", (g) => foForest(g, p));
  for (let k = 0; k < 14; k++) { const q = foMid[k % foMid.length]; spray(c, q.x + (hs(k, 31) - 0.5) * 160, q.y - q.h * (0.5 + 0.4 * hs(k, 32)), 50, Math.PI * (hs(k, 33) < 0.5 ? 0.85 : 0.15), 0.12 * Math.sin(t * 1.1 + k) * (0.5 + gust(t)), 420 + k, LEAFB(p, k), 6); }
  cicada(c, p, FTREE.x - 30, 820, 1.4, t, cr); frog(c, p, 400, FGY + 160, 1.2, t, cr);
  L(1);
  shadowAt(c, p, FAJ.x + 10, FAJ.y, 110); shadowAt(c, p, FKN.x, FKN.y, 80); shadowAt(c, p, FKW.x, FKW.y, 70); shadowAt(c, p, FBM.x, FBM.y, 70);
  // the far villager at the right calls toward the kampung ("jumpa!")
  penduduk(c, p, FCL.x, FCL.y, FCL.h, p.fig, { dir: 1, idle: { t, seed: FCL.seed, amount: 0.4 } }, { t, seed: FCL.seed, act: "call" });
  // standing searchers aiming torches: sweep, then settle on Ajib at [ditemui]
  const a1 = foAim(t, 0), a2 = foAim(t, 1);
  const JB = penyelamat(c, p, FBM.x, FBM.y, FBM.h, p.fig, { dir: 1, torch: "F", torchOn: 1, reachF: reachTo(FBM.x, FBM.y, FBM.h, 0.8, a2), idle: { t, seed: FBM.seed, amount: 0.35 } }, { t, seed: FBM.seed, act: "torch" }); jset("fo-bm", t, JB);
  const JK = kawan(c, p, FKW.x, FKW.y, FKW.h, p.fig, { dir: 1, torch: "F", torchOn: 1, reachF: reachTo(FKW.x, FKW.y, FKW.h, 0.8, a1), idle: { t, seed: FKW.seed, amount: 0.35 } }, { t, seed: FKW.seed, act: "torch" }); jset("fo-kw", t, JK);
  // Ajib slumped against the tree (weak), then the kneeling villager in front of him
  const JA0 = jget("fo-aj", t), hand = settle(t, F_DI - 0.1, F_DI + 0.7, 0, 1, 0.05), sh: P2 = JA0 ? [JA0.sh[0] - 6, JA0.sh[1] + 10] : [FAJ.x - 60, FAJ.y - 0.4 * FAJ.h];
  const restF: P2 = [FKN.x + 0.18 * FKN.h, FKN.y - 0.34 * FKN.h];
  const JN = penduduk(c, p, FKN.x, FKN.y, FKN.h, p.fig, { dir: 1, posture: "kneel", lean: 0.14, head: 0.16, reachF: [lerp(restF[0], sh[0], hand), lerp(restF[1], sh[1], hand)], gripF: "open", curlF: 0.4,
    torch: "B", torchOn: 1, reachB: reachTo(FKN.x, FKN.y, FKN.h, 0.55, fkAim(t), 0.3), idle: { t, seed: FKN.seed, amount: 0.3 } }, { t, seed: FKN.seed, act: "stand" }); jset("fo-kn", t, JN);
  const JA = ajib(c, p, FAJ.x, FAJ.y, FAJ.h, { dir: -1, breath: (t * TAU) / 2.2, idle: { t, seed: AJ_SEED, amount: 0.1 } }, t, "slump", 0.85); jset("fo-aj", t, JA);
  // life: moths in the beams, fireflies at the edge, a leaf falling, ants on the root, a millipede on the trunk foot
  for (let k = 0; k < 3; k++) { const a = k ? a2 : a1; mothsAt(c, p, a[0], a[1], 50, 3, t, 10 + k * 5, 1.1); }
  for (let k = 0; k < 14; k++) firefly(c, p, 40 + hs(k, 51) * 560 + 16 * Math.sin(t * 0.5 + k), 760 + hs(k, 52) * 400, t, k + 40, 0.4 + 0.6 * cr);
  fallingLeaves(c, p, t, 5, 0, 760, 500, FGY, 61, 1.1, 0.8);
  antLine(c, p, FTREE.x + 40, FGY + 20, FTREE.x + 160, FGY + 30, 9, t, 3);
  millipede(c, p, 200, FGY + 120, 1.6, t, 1);
  leech(c, p, 560, FGY + 190, 1.4, t);
  L(1.3); for (let k = 0; k < 3; k++) fern(c, p, 80 + k * 380 + 60 * hs(k, 71), 1560 + 30 * hs(k, 72), 2.2, 0.08 * Math.sin(t * 0.9 + k) * (0.6 + gust(t)), 700 + k);
  L(1.6); blurFg(c, 9, (g) => { culm(g, p, 1080, H + 200, -PAD, 70, -0.02, 991, 1, 0); spray(g, 980, 300, 160, Math.PI * 0.8, 0.1 * Math.sin(t * 0.8), 992, LEAFB(p, 2), 7); fern(g, p, -40, 1900, 4, 0.06 * Math.sin(t * 0.7), 993); });
}
// ---- b) close on his tired face: eyes heavy, sweat, a mud smear, a scratch, the villager's hand on his shoulder, his torch from the left
const FC = { x: 640, y: 1720, h: FULL };
const FC_J0 = sideJoints(FC.x, FC.y, FC.h, { dir: -1, posture: "kneesUp", lean: 0.3, head: 0.5 }, { age: "adult", hairStyle: "cap" });
const FC_HEAD: P2 = [FC_J0.head[0], FC_J0.head[1]];
function fcBack(g: C2, p: Pal) {
  vgrad(g, -PAD, H + PAD, [[0, K(p, "#6a6a58", "#02040a")], [0.5, K(p, "#7a7660", "#050a16")], [1, K(p, "#5a5442", "#02040a")]]);
  g.fillStyle = K(p, "#7a6648", "#070b16"); g.beginPath(); g.moveTo(820, -PAD); g.quadraticCurveTo(860, 900, 800, H + PAD); g.lineTo(W + PAD, H + PAD); g.lineTo(W + PAD, -PAD); g.closePath(); g.fill(); // trunk behind
  if (lit(p)) { g.strokeStyle = INK(p, 0.35); g.lineWidth = 2; for (let k = 0; k < 12; k++) { const x = 860 + k * 30; g.beginPath(); g.moveTo(x, -PAD); g.quadraticCurveTo(x + 30, 900, x - 20, H + PAD); g.stroke(); } }
  g.save(); g.filter = "blur(10px)"; for (let k = 0; k < 9; k++) culm(g, p, -60 + k * 110, H + PAD, -PAD, 40 + 20 * hs(k, 3), (hs(k, 4) - 0.5) * 0.05, 960 + k, k % 3, 0); g.restore();
  vgrad(g, -PAD, H + PAD, [[0, HAZE(p, 0.35)], [0.5, HAZE(p, 0.2)], [1, HAZE(p, 0.4)]], -PAD, 820);
}
function drawFoundClose(c: C2, p: Pal, t: number, L: LayerFn) {
  const cr = cricketsOn(t);
  L(0.7); full(c, p, "fc:back", (g) => fcBack(g, p), 0.7);
  for (let k = 0; k < 8; k++) glow(c, p, 80 + hs(k, 81) * 600 + 20 * Math.sin(t * 0.3 + k), 300 + hs(k, 82) * 900, 40 + 30 * hs(k, 83), k % 3 ? "255,220,170" : "215,255,160", 0.25 + 0.1 * Math.sin(t * 0.8 + k)); // bokeh: far torches, fireflies
  for (let k = 0; k < 8; k++) firefly(c, p, 120 + hs(k, 84) * 600, 400 + hs(k, 85) * 900, t, k + 90, 0.5 + 0.5 * cr);
  L(1);
  const J = ajib(c, p, FC.x, FC.y, FC.h, { dir: -1, head: 0.5 + 0.03 * Math.sin(t * 0.7), eye: 0.62 + 0.08 * Math.sin(t * 0.9), breath: (t * TAU) / 2.0, idle: { t, seed: AJ_SEED, amount: 0.08 } }, t, "slump", 0.95);
  jset("fc-aj", t, J);
  const sz = J.HS * 1.115, hd = J.head, d = J.d;
  // sweat beads sliding slowly, a mud smear on the cheek, a scratch on the temple
  for (let k = 0; k < 3; k++) { const q = ((t * 0.12 + k * 0.33) % 1); c.fillStyle = K(p, "rgba(255,252,240,0.85)", "rgba(170,195,235,0.6)"); c.beginPath(); c.ellipse(hd[0] + d * sz * (0.18 + 0.1 * k), hd[1] - sz * 0.22 + q * sz * 0.3 + k * 6, 2.6, 3.8, 0, 0, TAU); c.fill(); }
  c.strokeStyle = K(p, "rgba(70,46,24,0.55)", "rgba(0,0,0,0.5)"); c.lineWidth = 5; c.beginPath(); c.moveTo(hd[0] + d * sz * 0.1, hd[1] + sz * 0.05); c.quadraticCurveTo(hd[0] + d * sz * 0.2, hd[1] + sz * 0.1, hd[0] + d * sz * 0.28, hd[1] + sz * 0.06); c.stroke();
  c.strokeStyle = K(p, "rgba(150,40,30,0.55)", "rgba(60,20,30,0.5)"); c.lineWidth = 2; c.beginPath(); c.moveTo(hd[0] + d * sz * 0.05, hd[1] - sz * 0.3); c.lineTo(hd[0] + d * sz * 0.16, hd[1] - sz * 0.22); c.stroke();
  // a dry bamboo leaf stuck on his shoulder
  leafFall(c, p, J.sh[0] + 30, J.sh[1] - 6, 2.2, 0.3);
  // the villager's hand on his shoulder (from the left, a light pat)
  const pat = 4 * Math.sin(t * 2.2) * (0.5 + 0.5 * Math.sin(t * 0.7));
  drawHand(c, J.sh[0] - 40, J.sh[1] + 22 + pat, -1.9, ADULT * 2.1, "open", p.fig, { curl: 0.35 });
  { const wx = J.sh[0] - 66, wy = J.sh[1] + 36 + pat, ex = J.sh[0] - 300, ey = J.sh[1] + 210; c.fillStyle = p.fig; c.beginPath(); c.moveTo(wx, wy - 20); c.quadraticCurveTo(ex + 40, ey - 70, -PAD, ey + 60); c.lineTo(-PAD, ey + 190); c.quadraticCurveTo(ex + 60, ey + 40, wx + 6, wy + 20); c.closePath(); c.fill();
    c.strokeStyle = cvl(p, 0.8); c.lineWidth = 2; c.beginPath(); c.moveTo(wx - 40, wy - 14); c.lineTo(wx - 34, wy + 26); c.moveTo(ex + 60, ey - 50); c.quadraticCurveTo(ex - 30, ey - 10, -PAD, ey + 80); c.stroke(); }
  mothsAt(c, p, 360, 760, 90, 4, t, 33, 1.6);
  for (let k = 0; k < 2; k++) mosquito(c, p, hd[0] + d * 160 + k * 60, hd[1] - 120 + k * 50, t, k + 7);
  L(1.6); blurFg(c, 12, (g) => { spray(g, -60, 1500, 300, -0.2, 0.08 * Math.sin(t * 0.9), 994, LEAFB(p, 1), 7); spray(g, 1140, 420, 260, Math.PI + 0.3, 0.08 * Math.sin(t * 0.8 + 1), 995, LEAFB(p, 3), 6); });
}
function drawFound(c: C2, p: Pal, _u: number, t: number, L: LayerFn) { if (t < F_LM) drawFoundWide(c, p, t, L); else drawFoundClose(c, p, t, L); }
function foundLights(_u: number, t: number): Light[] {
  if (t < F_LM) {
    const fl = flick(t), JK = jget("fo-kw", t), JB = jget("fo-bm", t), JN = jget("fo-kn", t), q = move(t, F_DI - 0.6, F_DI + 0.15, 0, 1), aj = fkAim(t);
    return [
      cone(lensOr(JK, [FKW.x + 120, FKW.y - 520]), foAim(t, 0), 120, 0.75 * fl, TORCH, 0.8),
      cone(lensOr(JB, [FBM.x + 120, FBM.y - 520]), foAim(t, 1), 110, 0.7 * fl, TORCH, 0.8),
      cone(lensOr(JN, [FKN.x + 100, FKN.y - 330]), aj, 90, 0.7 * fl, TORCH, 0.6),
      spot(aj[0], aj[1], 200, 0.25 + 0.35 * q, TORCH),
      spot(800, 1010, 480, 0.3, PELITA), spot(540, 200, 1100, 0.12, MOON),
      ...fwLights(t, 7, 620, 1080, 560, 800),
    ];
  }
  const fl = flick(t + 3);
  return [spot(FC_HEAD[0] - 260, FC_HEAD[1] + 160, 700, 0.5 * fl, TORCH), spot(FC_HEAD[0] - 40, FC_HEAD[1], 300, 0.35 * fl, TORCH), spot(900, 300, 700, 0.12, MOON), spot(300, 700, 500, 0.12, PELITA)];
}
const foundCam = cuts([{ a: FOA, z0: 1.05, z1: 1.12, cx0: 520, cy0: 960, cx1: 580, cy1: 990 }, { a: F_LM, z0: 1.5, z1: 1.6, cx0: FC_HEAD[0] + 40, cy0: FC_HEAD[1] + 50, cx1: FC_HEAD[0] + 20, cy1: FC_HEAD[1] + 40 }], FOB);

// =================================================================================================
// 2. REFUSE (22.7-25.0): under the house lights (Raya night: pelita, ketupat, lemang tubes): Ajib sits on the wooden steps, a medic
//    holds out a clipboard; at [enggan] Ajib shakes his head, then signs the refusal form. b) [hospital] the ambulance parked on the
//    kampung road, its light bar turning, doors closed.
// =================================================================================================
const [RFA, RFB] = SHOT_RANGE("refuse");
const R_EN = CUE("enggan"), R_HO = snap(CUE("hospital"));
const RGY = 1560, RH = 840;
const RAJ = { x: 410, y: RGY, h: RH, sit: 150 }, RMD = { x: 775, y: RGY, h: RH, seed: 6 };
const R_SIGN0 = R_EN + 0.55, R_SIGN1 = R_HO - 0.05;
function rfHouse(g: C2, p: Pal) {
  vgrad(g, -PAD, H + PAD, [[0, K(p, "#8a8e94", "#02040c")], [0.4, K(p, "#a8a498", "#0a1226")], [1, K(p, "#7a6e58", "#060a14")]]);
  treeMass(g, p, 1000, 700, 600, 500, 501, K(p, "#646a52", "#04070f")); palm(g, p, 900, 1000, 640, 9, K(p, "#5a6048", "#03060c"));
  // house on stilts: roof (zinc), wall with window + open door, verandah railing, floor beam, posts
  g.fillStyle = K(p, "#9a9a92", "#0c1220"); poly(g, [[-PAD - 40, 560], [-PAD - 40, 380], [660, 300], [760, 560]]); g.fill();
  g.strokeStyle = INK(p, 0.55); g.lineWidth = 2; for (let k = 0; k < 30; k++) { const x = -PAD + k * 32; g.beginPath(); g.moveTo(x, 560); g.lineTo(x + 30, 330 + k * 0.5); g.stroke(); }
  g.fillStyle = K(p, "#6a6a62", "#060a14"); g.fillRect(-PAD - 40, 556, 920, 18); // fascia
  g.fillStyle = WOOD(p, 0); g.fillRect(-PAD, 574, 860, 420);
  g.strokeStyle = INK(p, 0.45); g.lineWidth = 1.6; for (let k = 0; k < 16; k++) { g.beginPath(); g.moveTo(-PAD, 600 + k * 26); g.lineTo(700, 600 + k * 26); g.stroke(); } // planks
  g.fillStyle = K(p, "#f8e6b8", "#e8b060"); g.fillRect(40, 640, 150, 180); g.fillRect(320, 640, 160, 330); // window + open door (warm)
  g.fillStyle = K(p, "#e8c890", "#b07830"); g.fillRect(320, 640, 40, 330); // door leaf edge
  g.strokeStyle = WOOD(p, 3); g.lineWidth = 8; g.strokeRect(40, 640, 150, 180); g.beginPath(); g.moveTo(115, 640); g.lineTo(115, 820); g.moveTo(40, 730); g.lineTo(190, 730); g.stroke();
  g.fillStyle = K(p, "#c8a070", "#5a3a20"); g.fillRect(48, 646, 30, 168); g.fillRect(152, 646, 30, 168); // curtains
  g.fillStyle = WOOD(p, 2); g.fillRect(-PAD, 990, 900, 40); // verandah floor
  g.fillStyle = WOOD(p, 1); g.fillRect(-PAD, 900, 560, 12); for (let k = 0; k < 14; k++) g.fillRect(-PAD + k * 40, 912, 10, 80); // railing
  g.fillStyle = WOOD(p, 3); for (let k = 0; k < 6; k++) { const x = -120 + k * 150; g.fillRect(x, 1030, 22, RGY - 1030); } // stilts
  // under the house: firewood stack, an old kapcai, a water jar (tempayan)
  g.fillStyle = WOOD(p, 1); for (let k = 0; k < 18; k++) { g.beginPath(); g.ellipse(-110 + (k % 6) * 22, RGY - 14 - Math.floor(k / 6) * 20, 11, 9, 0, 0, TAU); g.fill(); if (lit(p)) { g.strokeStyle = INK(p, 0.6); g.lineWidth = 1; g.stroke(); } }
  g.fillStyle = K(p, "#7a5030", "#0a0e18"); g.beginPath(); g.ellipse(150, RGY - 55, 48, 56, 0, 0, TAU); g.fill(); g.fillRect(122, RGY - 116, 56, 12); if (lit(p)) { g.strokeStyle = INK(p, 0.7); g.lineWidth = 2; g.beginPath(); g.ellipse(150, RGY - 55, 48, 56, 0, 0, TAU); g.stroke(); }
  // lemang tubes leaning against a stilt, a smoking pit gone to embers
  for (let k = 0; k < 5; k++) culm(g, p, -20 + k * 14, RGY, RGY - 230, 13, 0.18, 980 + k, 3, 0);
  // the stairs from the verandah down to the yard
  g.fillStyle = WOOD(p, 2); poly(g, [[230, 1030], [262, 1030], [520, RGY], [480, RGY]]); g.fill();
  for (let k = 0; k < 6; k++) { const y = 1030 + (k + 1) * ((RGY - 1030) / 7), x = 240 + (k + 1) * 36; g.fillStyle = WOOD(p, 0); g.fillRect(x - 70, y - 10, 120, 14); if (lit(p)) { g.strokeStyle = INK(p, 0.7); g.lineWidth = 1.6; g.strokeRect(x - 70, y - 10, 120, 14); } }
  // yard ground: packed earth, grass edges, selipar pairs at the stair foot
  g.fillStyle = EARTH(p, 0); g.fillRect(-PAD, RGY, W + 2 * PAD, H + PAD - RGY);
  for (let k = 0; k < 300; k++) { const x = -PAD + hs(k, 21) * (W + 2 * PAD), y = RGY + 4 + hs(k, 22) * 420; g.fillStyle = EARTH(p, 1 + (k % 3)); g.beginPath(); g.ellipse(x, y, 3 + 5 * hs(k, 23), 1.4 + 2 * hs(k, 24), 0, 0, TAU); g.fill(); }
  g.strokeStyle = K(p, "#6a7a44", "#08101a"); g.lineWidth = 2; for (let k = 0; k < 160; k++) { const x = -PAD + hs(k, 25) * (W + 2 * PAD), y = RGY + 2 + hs(k, 26) * 30; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (hs(k, 27) - 0.5) * 8, y - 8 - 12 * hs(k, 28)); g.stroke(); }
  for (let k = 0; k < 3; k++) { g.fillStyle = K(p, ["#3a5a8a", "#8a3a30", "#2a2a2a"][k], "#0a0e1a"); g.beginPath(); g.ellipse(560 + k * 40, RGY + 30 + k * 6, 18, 6, 0.1, 0, TAU); g.fill(); g.beginPath(); g.ellipse(566 + k * 40, RGY + 44 + k * 6, 18, 6, 0.1, 0, TAU); g.fill(); }
  vgrad(g, 1100, RGY, [[0, HAZE(p, 0)], [1, HAZE(p, 0.12)]], 760, W + PAD);
}
/** medic extras: lanyard + ID card, stethoscope, clipboard with the refusal form in the near hand */
function medicExtras(c: C2, p: Pal, J: Joints) {
  const u = J.u, d = J.d, nk = J.neck, sh = J.sh;
  c.strokeStyle = K(p, "#2a5a9a", "#2a3a5a"); c.lineWidth = 3; c.beginPath(); c.moveTo(nk[0] - d * 0.01 * u, nk[1] + 0.01 * u); c.quadraticCurveTo(nk[0] + d * 0.03 * u, nk[1] + 0.12 * u, sh[0] + d * 0.06 * u, sh[1] + 0.14 * u); c.stroke();
  c.fillStyle = K(p, "#f4f0e4", "#3a4a6a"); c.fillRect(sh[0] + d * 0.045 * u, sh[1] + 0.13 * u, 0.03 * u, 0.04 * u);
  c.strokeStyle = K(p, "#2a2a2a", "#020409"); c.lineWidth = 3.5; c.beginPath(); c.moveTo(nk[0] - d * 0.02 * u, nk[1] + 0.02 * u); c.quadraticCurveTo(nk[0] + d * 0.05 * u, nk[1] + 0.07 * u, nk[0] + d * 0.06 * u, nk[1] + 0.16 * u); c.stroke();
  c.fillStyle = K(p, "#c8c8c8", "#3a4a6a"); c.beginPath(); c.arc(nk[0] + d * 0.06 * u, nk[1] + 0.165 * u, 0.008 * u, 0, TAU); c.fill();
  const an = J.anchB; c.save(); c.translate(an.c[0], an.c[1]); c.rotate(-d * 0.35);
  c.fillStyle = K(p, "#8a6a40", "#141a28"); c.fillRect(-0.06 * u, -0.08 * u, 0.12 * u, 0.15 * u);
  c.fillStyle = K(p, "#fbf8ee", "#4a5a7a"); c.fillRect(-0.052 * u, -0.068 * u, 0.104 * u, 0.13 * u);
  c.strokeStyle = K(p, "rgba(40,40,60,0.6)", "rgba(20,30,50,0.6)"); c.lineWidth = 1.2; c.beginPath(); for (let k = 0; k < 7; k++) { c.moveTo(-0.044 * u, -0.05 * u + k * 0.016 * u); c.lineTo((0.02 + 0.02 * hs(k, 3)) * u, -0.05 * u + k * 0.016 * u); } c.stroke();
  c.fillStyle = K(p, "#9a9a9a", "#2a3450"); c.fillRect(-0.02 * u, -0.086 * u, 0.04 * u, 0.014 * u);
  c.restore();
}
function drawRefuseHouse(c: C2, p: Pal, t: number, L: LayerFn) {
  const cr = cricketsOn(t);
  L(0.6); c.save(); c.translate(0, 0);
  fireworks(c, p, t, 13, 820, 1120, 260, 420, 50); c.restore();
  L(1); full(c, p, "rf:house", (g) => rfHouse(g, p));
  // verandah bulb (moths), ketupat along the eave, pelita on the railing and along the path, curtain breathing
  glow(c, p, 250, 600, 140, "255,222,168", 0.5); c.fillStyle = K(p, "#fffbe8", "#ffe8b0"); c.beginPath(); c.arc(250, 600, 12, 0, TAU); c.fill(); mothsAt(c, p, 250, 610, 60, 5, t, 21, 1);
  for (let k = 0; k < 7; k++) ketupat(c, p, -60 + k * 100, 574, 60 + 30 * hs(k, 31), 1.3, t, k + 3);
  for (let k = 0; k < 5; k++) { flame(c, p, -110 + k * 120, 896, 1, t, k + 40); c.fillStyle = K(p, "#8a8678", "#1a2030"); c.fillRect(-116 + k * 120, 888, 12, 10); }
  for (let k = 0; k < 3; k++) pelita(c, p, 860 + k * 140, RGY + 4, 220 - k * 10, 1.2, t, k + 50);
  glow(c, p, 400, 800, 200, "255,200,130", 0.3); // door spill
  // embers of the lemang pit under the house (soft, dying)
  for (let k = 0; k < 6; k++) glow(c, p, 40 + k * 14, RGY - 6, 14, "255,120,60", 0.4 + 0.3 * Math.sin(t * 2 + k * 1.7));
  for (let k = 0; k < 4; k++) { const q = ((t * 0.2 + k * 0.25) % 1); c.fillStyle = K(p, `rgba(230,226,214,${0.3 * (1 - q)})`, `rgba(80,96,130,${0.25 * (1 - q)})`); c.beginPath(); c.arc(60 + 30 * Math.sin(q * 4 + k), RGY - 30 - q * 260, 16 + 30 * q, 0, TAU); c.fill(); }
  // a cat on the verandah, washing (slow paw)
  { const cx = 600, cy = 990, lk = Math.max(0, Math.sin(t * 1.6)); c.fillStyle = K(p, "#3a3028", "#03050a"); c.beginPath(); c.ellipse(cx, cy - 18, 26, 18, 0, 0, TAU); c.fill(); c.beginPath(); c.arc(cx + 22, cy - 38 + 4 * lk, 12, 0, TAU); c.fill(); c.beginPath(); c.moveTo(cx + 14, cy - 46 + 4 * lk); c.lineTo(cx + 18, cy - 60 + 4 * lk); c.lineTo(cx + 24, cy - 48 + 4 * lk); c.fill(); c.beginPath(); c.moveTo(cx + 24, cy - 48 + 4 * lk); c.lineTo(cx + 32, cy - 58 + 4 * lk); c.lineTo(cx + 34, cy - 44 + 4 * lk); c.fill(); c.strokeStyle = c.fillStyle as string; c.lineWidth = 6; c.beginPath(); c.moveTo(cx - 24, cy - 10); c.quadraticCurveTo(cx - 50, cy - 10 + 6 * Math.sin(t * 1.3), cx - 44, cy - 40 + 8 * Math.sin(t * 1.3)); c.stroke(); }
  // Ajib on the steps (dir 1), the medic standing (dir -1) with the clipboard
  const shake = clamp((t - R_EN + 0.05) / 0.15) * (1 - clamp((t - R_EN - 0.75) / 0.2)), sx = 1 - 0.45 * shake * (0.5 - 0.5 * Math.cos(((t - R_EN) * TAU) / 0.42));
  const sign = clamp((t - R_SIGN0) / 0.35) * (1 - clamp((t - R_SIGN1 + 0.1) / 0.2)), scrib = sign * 6 * Math.sin(t * 19) * Math.sin(t * 7);
  const JM0 = jget("rf-md", t), pad: P2 = JM0 ? [JM0.anchB.c[0] - 6, JM0.anchB.c[1] + 4] : [RMD.x - 0.16 * RH, RGY - 0.5 * RH];
  const restB: P2 = [RAJ.x + 0.2 * RH, RGY - 0.28 * RH];
  shadowAt(c, p, RMD.x, RMD.y, 90); shadowAt(c, p, RAJ.x + 80, RAJ.y, 90);
  const JA = ajib(c, p, RAJ.x, RAJ.y, RAJ.h, { dir: 1, sit: RAJ.sit, head: 0.1 - 0.08 * sign, eye: 0.35, gripB: "fist", reachB: [lerp(restB[0], pad[0] + scrib, sign), lerp(restB[1], pad[1] + scrib * 0.4, sign)], breath: (t * TAU) / 2.6, idle: { t, seed: AJ_SEED, amount: 0.25 } }, t, "listen", 0.6, sx);
  jset("rf-aj", t, JA);
  if (sign > 0.05) { const an = JA.anchB; c.strokeStyle = K(p, "#2a3a6a", "#3a4a7a"); c.lineWidth = 4; c.beginPath(); c.moveTo(an.c[0], an.c[1]); c.lineTo(an.c[0] + 30, an.c[1] - 34); c.stroke(); }
  const JM = kawan(c, p, RMD.x, RMD.y, RMD.h, p.fig, { dir: -1, head: 0.14, gripB: "fist", reachB: [RMD.x - 0.16 * RH, RGY - 0.5 * RH + 3 * Math.sin(t * 0.9)], gripF: "relaxed", idle: { t, seed: RMD.seed, amount: 0.4 } }, { t, seed: RMD.seed, act: "stand" });
  jset("rf-md", t, JM); medicExtras(c, p, JM);
  for (let k = 0; k < 6; k++) firefly(c, p, 820 + hs(k, 61) * 300, 1100 + hs(k, 62) * 300, t, k + 70, 0.3 + 0.5 * cr);
  frog(c, p, 700, RGY + 120, 1.3, t, cr);
  L(1.6); blurFg(c, 10, (g) => { g.fillStyle = WOOD(p, 3); g.fillRect(-PAD, -PAD, 70, H + 2 * PAD); g.fillRect(1060, -PAD, 80, H + 2 * PAD); spray(g, 1100, 1700, 220, Math.PI + 0.4, 0.06 * Math.sin(t * 0.8), 996, LEAFB(p, 2), 6); });
}
// ---- b) [hospital] the ambulance on the kampung road, light bar turning, doors closed
const RUP = 260, RAM = { x: 560, y: 1390, L: 760 };
function raBack(g: C2, p: Pal) {
  g.save(); g.translate(0, -RUP);
  vgrad(g, -PAD, 1200, [[0, K(p, "#8e9298", "#02040c")], [1, K(p, "#b0aa98", "#121a30")]]);
  g.fillStyle = K(p, "#f4f0e0", "#d8e0f0"); for (let k = 0; k < 50; k++) { g.globalAlpha = 0.3 + 0.5 * hs(k, 5); g.beginPath(); g.arc(hs(k, 3) * W, 150 + hs(k, 4) * 600, 1.2, 0, TAU); g.fill(); } g.globalAlpha = 1;
  treeMass(g, p, 200, 1150, 900, 420, 601, K(p, "#646a52", "#04070f")); for (let k = 0; k < 4; k++) palm(g, p, 120 + k * 280, 1170, 420 + 80 * hs(k, 6), k + 30, K(p, "#5a6048", "#03060c"));
  for (let k = 0; k < 4; k++) farHouse(g, p, 60 + k * 300, 1180, 1.6, k + 40);
  g.fillStyle = K(p, "#7a7a6a", "#060a14"); g.fillRect(-PAD, 1180, W + 2 * PAD, 80); // verge
  g.strokeStyle = K(p, "#6a7a44", "#08101a"); g.lineWidth = 2; for (let k = 0; k < 220; k++) { const x = -PAD + hs(k, 7) * (W + 2 * PAD), y = 1190 + hs(k, 8) * 80; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (hs(k, 9) - 0.5) * 8, y - 10 - 14 * hs(k, 10)); g.stroke(); }
  g.fillStyle = K(p, "#5a5650", "#05080f"); g.fillRect(-PAD, 1260, W + 2 * PAD, H + PAD - 1260); // road
  for (let k = 0; k < 400; k++) { g.fillStyle = K(p, k % 2 ? "#6a6660" : "#4a4640", k % 2 ? "#080c16" : "#04070e"); g.fillRect(-PAD + hs(k, 11) * (W + 2 * PAD), 1265 + hs(k, 12) * 600, 3 + 4 * hs(k, 13), 2); }
  g.strokeStyle = K(p, "#e8e0c8", "#2a3450"); g.lineWidth = 6; g.setLineDash([60, 50]); g.beginPath(); g.moveTo(-PAD, 1560); g.lineTo(W + PAD, 1560); g.stroke(); g.setLineDash([]);
  g.fillStyle = K(p, "#c8c8bc", "#14203a"); for (const [x, y, r] of [[200, 1500, 80], [860, 1600, 110], [420, 1680, 60]] as [number, number, number][]) { g.beginPath(); g.ellipse(x, y, r, r * 0.16, 0, 0, TAU); g.fill(); }
  g.fillStyle = K(p, "#4a4a46", "#05080f"); g.fillRect(90, 520, 12, 700); g.fillRect(90, 520, 90, 10); // street lamp pole
  g.restore();
  g.fillStyle = K(p, "#5a5650", "#05080f"); g.fillRect(-PAD, H + PAD - RUP - 2, W + 2 * PAD, RUP + 2);
  for (let k = 0; k < 120; k++) { g.fillStyle = K(p, "#6a6660", "#080c16"); g.fillRect(-PAD + hs(k, 14) * (W + 2 * PAD), H + PAD - RUP + hs(k, 15) * RUP, 3 + 4 * hs(k, 16), 2); }
}
function drawRefuseAmb(c: C2, p: Pal, t: number, L: LayerFn) {
  const cr = cricketsOn(t), rr = Math.pow(Math.max(0, Math.cos(t * 7)), 3), bb = Math.pow(Math.max(0, Math.cos(t * 7 + Math.PI)), 3);
  L(0.7); full(c, p, "ra:back", (g) => raBack(g, p), 0.8); c.translate(0, -RUP);
  for (let k = 0; k < 4; k++) for (let j = 0; j < 5; j++) glow(c, p, 0 + k * 300 + j * 30, 1184, 14, "255,190,110", 0.5 + 0.2 * Math.sin(t * 3 + k + j));
  glow(c, p, 175, 535, 160, "255,186,112", 0.5); c.fillStyle = K(p, "#fff4d8", "#ffd090"); c.beginPath(); c.ellipse(175, 535, 18, 8, 0, 0, TAU); c.fill(); mothsAt(c, p, 175, 560, 60, 6, t, 51, 1);
  fireworks(c, p, t, 17, 700, 1050, 400, 560, 46);
  fogBand(c, p, 1230, 70, 0.4 * mist(t), t, 9);
  L(1); c.translate(0, -RUP);
  shadowAt(c, p, RAM.x, RAM.y + 4, 420, 30);
  ambulance(c, p, RAM.x, RAM.y, RAM.L, t);
  // red/blue wash rolling over the road and the puddles (dark pass only; the lit pass gets it from the lights)
  glow(c, p, RAM.x - 300 + 600 * (0.5 + 0.5 * Math.sin(t * 7)), 1500, 260, "255,60,40", 0.18 * rr); glow(c, p, RAM.x + 300 - 600 * (0.5 + 0.5 * Math.sin(t * 7)), 1500, 260, "90,140,255", 0.18 * bb);
  // a cat crossing slowly behind the ambulance's tail, a gecko on the lamp pole, fireflies on the verge
  { const cx = 60 + ((t - RFA) * 40) % 300, cy = 1300; c.fillStyle = K(p, "#3a3028", "#03050a"); c.beginPath(); c.ellipse(cx, cy - 16, 24, 12, 0, 0, TAU); c.fill(); c.beginPath(); c.arc(cx + 24, cy - 24, 10, 0, TAU); c.fill(); c.strokeStyle = c.fillStyle as string; c.lineWidth = 5; c.beginPath(); c.moveTo(cx - 22, cy - 16); c.quadraticCurveTo(cx - 44, cy - 34, cx - 36, cy - 50); c.stroke(); for (let k = 0; k < 4; k++) { c.beginPath(); c.moveTo(cx - 14 + k * 9, cy - 8); c.lineTo(cx - 14 + k * 9 + 4 * Math.sin(t * 8 + k * 1.6), cy + 2); c.stroke(); } }
  { c.fillStyle = K(p, "#8a8a70", "#0a1020"); const gy = 800 + 20 * Math.sin(t * 0.6); c.beginPath(); c.ellipse(96, gy, 4, 12, 0, 0, TAU); c.fill(); }
  for (let k = 0; k < 8; k++) firefly(c, p, hs(k, 71) * 1000, 1150 + hs(k, 72) * 120, t, k + 80, 0.3 + 0.6 * cr);
  L(1.5); blurFg(c, 9, (g) => { for (let k = 0; k < 3; k++) fern(g, p, 60 + k * 480, H + 40, 3, 0.06 * Math.sin(t * 0.8 + k), 61 + k, K(p, "#3a4030", "#02040a")); });
}
function drawRefuse(c: C2, p: Pal, _u: number, t: number, L: LayerFn) { if (t < R_HO) drawRefuseHouse(c, p, t, L); else drawRefuseAmb(c, p, t, L); }
function refuseLights(_u: number, t: number): Light[] {
  if (t < R_HO) return [spot(250, 620, 620, 0.62, BULB), spot(400, 820, 420, 0.4, PELITA), spot(560, 1080, 380, 0.3, BULB), spot(1000, 1300, 380, 0.3, PELITA), spot(60, RGY - 10, 200, 0.25, [255, 130, 70]), spot(540, 200, 1000, 0.12, MOON), ...fwLights(t, 13, 820, 1120, 260, 420)];
  const rr = Math.pow(Math.max(0, Math.cos(t * 7)), 3), bb = Math.pow(Math.max(0, Math.cos(t * 7 + Math.PI)), 3), sw = Math.sin(t * 7);
  const u = RUP;
  return [spot(175, 560 - u, 560, 0.5, [255, 186, 112]), spot(RAM.x - 50, RAM.y - 340 - u, 300, 0.7 * rr, RED), spot(RAM.x + 30, RAM.y - 340 - u, 300, 0.7 * bb, BLUE),
    spot(RAM.x + 600 * sw, 1250 - u, 520, 0.4 * rr, RED), spot(RAM.x - 600 * sw, 1250 - u, 520, 0.4 * bb, BLUE), spot(600, 1190 - u, 500, 0.2, PELITA), spot(540, 200, 1000, 0.12, MOON), ...fwLights(t, 17, 700, 1050, 400 - u, 560 - u)];
}
const refuseCam = cuts([{ a: RFA, z0: 1.06, z1: 1.14, cx0: 520, cy0: 1000, cx1: 560, cy1: 990 }, { a: R_HO, z0: 1.08, z1: 1.14, cx0: 560, cy0: 1060, cx1: 540, cy1: 1050 }], RFB);

// =================================================================================================
// 3. FELT (25.0-29.1) "katanya": soft daylight in the bamboo, Ajib stands as if he had just arrived, looking around calmly, his parang
//    still clean. b) [baru] time feels stopped: a leaf hangs in the air, a dragonfly frozen mid-air drifts slowly, motes stand still,
//    the light does not change. Amber film grade + grain.
// =================================================================================================
const [FEA, FEB] = SHOT_RANGE("felt");
const FE_BAc = CUE("baru"), FE_BA = snap(FE_BAc);
const FEGY = 1420;
/** nature clock: runs normally, then eases to a stop after [baru] (Ajib keeps breathing) */
const feT = (t: number) => (t < FE_BAc ? t : FE_BAc + 0.35 * (1 - Math.exp(-(t - FE_BAc) / 0.35)));
const feBack = mkClumps(22, -PAD - 60, W + PAD + 60, 1180, 1260, 1250, 14, 22, 501);
const feMid = mkClumps(9, -PAD, W + PAD, 1300, 1400, 1500, 26, 38, 502).filter((q) => Math.abs(q.x - 470) > 200);
function feBg(g: C2, p: Pal) {
  vgrad(g, -PAD, H + PAD, [[0, K(p, "#e8ecd8", "#1a2a3e")], [0.5, K(p, "#f2ecd4", "#22344c")], [1, K(p, "#d8ccaa", "#141e30")]]);
  const far = mkClumps(30, -PAD - 80, W + PAD + 80, 1120, 1170, 1150, 8, 12, 503);
  clumpsLayer(g, p, far, 0.55, -PAD, 1200, 0.7);
  clumpsLayer(g, p, feBack, 0.35, -PAD, 1300, 0.9);
}
function feGround(g: C2, p: Pal) {
  clumpsLayer(g, p, feMid, 0, 0, 0, 1);
  floorPaint(g, p, FEGY - 30, 505, 1000, [820, 1620, 90]);
  vgrad(g, FEGY - 60, FEGY + 10, [[0, HAZE(p, 0)], [1, HAZE(p, 0.25)]], -PAD, W + PAD);
}
const FEA_AJ = { x: 470, y: FEGY + 10, h: Math.round(ADULT * 1.15) }, FEB_AJ = { x: 330, y: 1730, h: MED };
const FE_DF: P2 = [720, 760], FE_LF: P2 = [660, 880];
function feLive(c: C2, p: Pal, t: number, L: LayerFn, close: boolean) {
  const tn = feT(t), cr = cricketsOn(t);
  L(0.5); full(c, p, "fe:bg", (g) => feBg(g, p), 0.8);
  if (!close) { hornbill(c, p, 1200 - ((tn - FEA) * 70) % 1600, 520 + 20 * Math.sin(tn * 0.4), 1.2, tn); for (let k = 0; k < 4; k++) bird(c, p, -100 + ((tn - FEA) * 50 + k * 80) % 1300, 700 + 20 * Math.sin(k * 2 + tn), 7, tn * 10 + k); }
  fogBand(c, p, 1180, 120, 0.5, tn, 11); fogBand(c, p, 900, 160, 0.3, tn, 12);
  L(0.85); full(c, p, "fe:ground", (g) => feGround(g, p));
  for (let k = 0; k < 18; k++) { const q = feMid[k % feMid.length]; spray(c, q.x + (hs(k, 41) - 0.5) * 240, q.y - q.h * (0.45 + 0.5 * hs(k, 42)), 70, Math.PI * (hs(k, 43) < 0.5 ? 0.85 : 0.15), 0.12 * Math.sin(tn * 1.1 + k) * (0.5 + gust(tn)), 520 + k, LEAFB(p, k), 6); }
  web(c, p, 980, 1150, 60, tn, 3); cicada(c, p, feMid[0].x + 6, 900, 1.4, tn, cr * 0);
  for (let k = 0; k < 4; k++) fern(c, p, 60 + k * 300 + 50 * hs(k, 44), FEGY + 40 + 30 * hs(k, 45), 1.8, 0.08 * Math.sin(tn * 0.9 + k) * (0.6 + gust(tn)), 530 + k);
  gnats(c, p, 760, 980, 60, 22, tn, 5);
  antLine(c, p, 120, FEGY + 160, 420, FEGY + 190, 12, tn, 7, 1.2);
  millipede(c, p, 700, FEGY + 260, 1.7, tn, -1);
  leech(c, p, 900, FEGY + 120, 1.4, tn);
  bulbul(c, p, 180, 760, 1.6, tn, 3);
}
function drawFeltWide(c: C2, p: Pal, t: number, L: LayerFn) {
  const tn = feT(t);
  feLive(c, p, t, L, false);
  L(1);
  // falling leaves (normal time), butterflies, a dragonfly darting
  fallingLeaves(c, p, tn, 7, -40, 1100, 300, FEGY + 100, 71, 1.2, 1);
  for (let k = 0; k < 2; k++) butterfly(c, p, 700 + 160 * k + 70 * Math.sin(tn * 0.6 + k * 2), 1080 + 50 * Math.sin(tn * 0.9 + k), 1.2, tn, k);
  dragonfly(c, p, 760 + 120 * Math.sin(tn * 0.7), 900 + 40 * Math.sin(tn * 1.9), 1.4, tn, 0.15 * Math.sin(tn));
  // Ajib: looks around calmly (head turns back, then forward again), parang clean in his near hand
  const k1 = settle(t, FEA + 0.6, FEA + 1.5, 0, 1, 0.04) * (1 - settle(t, FEA + 2.2, FEA + 3.0, 0, 1, 0.04));
  const look = 0.06 * Math.sin((t - FEA) * 1.3), sx = turnSx(k1 * 0.85);
  shadowAt(c, p, FEA_AJ.x, FEA_AJ.y, 80);
  const J = ajib(c, p, FEA_AJ.x, FEA_AJ.y, FEA_AJ.h, { dir: 1, head: -0.12 + look, gripB: "fist", reachB: [FEA_AJ.x + 0.1 * FEA_AJ.h, FEA_AJ.y - 0.44 * FEA_AJ.h], breath: (t * TAU) / 3.2, idle: { t, seed: AJ_SEED, amount: 0.3 } }, t, "listen", 0, sx, true);
  jset("fe-aj", t, J);
  parang(c, p, J, "B", 0.2 * FEA_AJ.h, Math.pow(Math.max(0, Math.sin(t * 0.9 - 0.4)), 12), 0.5);
  mosquito(c, p, J.head[0] + 70, J.head[1] - 40, t, 3);
  L(1.25); culm(c, p, 1010, H + 120, -PAD, 54, -0.015 + 0.004 * Math.sin(tn * 0.8), 581, 1, 0.3); spray(c, 980, 560, 120, Math.PI * 0.9, 0.1 * Math.sin(tn * 1.2), 582, LEAFB(p, 0), 7);
  L(1.6); blurFg(c, 10, (g) => { culm(g, p, -40, H + 200, -PAD, 90, 0.01, 583, 0, 0); spray(g, 60, 1820, 260, -0.4, 0.06 * Math.sin(tn * 0.8), 584, LEAFB(p, 2), 7); });
  katanya(c, p, t);
}
function drawFeltStill(c: C2, p: Pal, t: number, L: LayerFn) {
  const tn = feT(t), dt = t - FE_BAc;
  feLive(c, p, t, L, true);
  L(1);
  // leaves stopped mid-fall around him
  for (let k = 0; k < 6; k++) { const x = 120 + hs(k, 91) * 900, y = 500 + hs(k, 92) * 800; leafFall(c, p, x + 30 * Math.sin(tn * 0.7 + k), y + 40 * Math.sin(tn * 0.3 + k), 1.4 + hs(k, 93), Math.sin(tn * 1.3 + k) * 1.2 + k); }
  // Ajib medium, head lifting to the hanging leaf
  const up = settle(t, FE_BA + 0.2, FE_BA + 1.2, 0, 1, 0.04);
  const J = ajib(c, p, FEB_AJ.x, FEB_AJ.y, FEB_AJ.h, { dir: 1, head: lerp(-0.05, -0.24, up), gaze: 0.3 * up, gripB: "fist", reachB: [FEB_AJ.x + 0.1 * FEB_AJ.h, FEB_AJ.y - 0.44 * FEB_AJ.h], breath: (t * TAU) / 3.4, idle: { t, seed: AJ_SEED, amount: 0.12 } }, t, "listen", 0, 1, true);
  jset("fb-aj", t, J);
  parang(c, p, J, "B", 0.2 * FEB_AJ.h, 0.4 + 0.2 * Math.sin(t * 0.5), 0.5);
  // the hanging leaf (big, close) and the frozen dragonfly drifting slowly (wings still)
  leafFall(c, p, FE_LF[0] + 6 * Math.sin(tn * 0.8), FE_LF[1] + 120 * (tn - FE_BAc) + 3 * dt, 3.2, 0.6 + 0.5 * Math.sin(tn * 1.1));
  dragonfly(c, p, FE_DF[0] + 8 * dt, FE_DF[1] - 2 * dt, 3.2, tn, -0.08, true);
  // motes standing still in the shaft (they barely move)
  c.fillStyle = K(p, "rgba(255,250,232,0.85)", "rgba(220,215,180,0.5)"); for (let k = 0; k < 40; k++) { const x = 560 + hs(k, 95) * 420 + 1.5 * dt, y = 300 + hs(k, 96) * 900; c.beginPath(); c.arc(x, y, 1.4 + 1.6 * hs(k, 97), 0, TAU); c.fill(); }
  L(1.6); blurFg(c, 12, (g) => { spray(g, 1160, 300, 300, Math.PI + 0.3, 0.1 * Math.sin(tn), 585, LEAFB(p, 1), 7); culm(g, p, 1100, H + 200, -PAD, 110, -0.01, 586, 2, 0); });
  katanya(c, p, t);
}
function drawFelt(c: C2, p: Pal, _u: number, t: number, L: LayerFn) { if (t < FE_BA) drawFeltWide(c, p, t, L); else drawFeltStill(c, p, t, L); }
// the light is the same before and after [baru] (time stopped): same shafts, same spots
const feltLights = (_u: number, _t: number): Light[] => [
  cone([980, -260], [430, 1500], 170, 0.42, SUNB, 0.85), cone([760, -260], [180, 1350], 110, 0.3, SUNB, 0.7), cone([1180, -200], [820, 1450], 130, 0.32, SUNB, 0.75),
  spot(560, 900, 900, 0.35, SUNB), spot(470, 1300, 500, 0.3, SUNB), spot(900, 600, 600, 0.2, NOONC),
];
const NOONC: RGB = [255, 246, 226];
const feltCam = cuts([{ a: FEA, z0: 1.06, z1: 1.13, cx0: 540, cy0: 1000, cx1: 520, cy1: 980 }, { a: FE_BA, z0: 1.08, z1: 1.12, cx0: 560, cy0: 980, cx1: 570, cy1: 960 }], FEB);

// =================================================================================================
// 4. SAW (29.1-33.6) "katanya": POV from inside the bamboo at dusk. a) Ajib (visible to us, half hidden by culms) watches the searchers
//    calling with torches near the clearing (breathPhase). b) [motosikalnya] his kapcai parked at the forest edge, two searchers by it.
//    c) [tiada3] one searcher turns his torch straight onto Ajib's spot... and turns away. Amber film grade + grain.
// =================================================================================================
const [SWA, SWB] = SHOT_RANGE("saw");
const S_MO = snap(CUE("motosikalnya")), S_TIc = CUE("tiada3"), S_TI = snap(S_TIc);
const SGY = 1220; // clearing ground at the mid depth
function saBack(g: C2, p: Pal) {
  vgrad(g, -PAD, 1200, [[0, K(p, "#b4a49a", "#0a0c1c")], [0.55, K(p, "#d8b898", "#22182a")], [1, K(p, "#e8c8a0", "#3a2830")]]);
  treeMass(g, p, 540, 1120, 1500, 380, 701, K(p, "#7a7060", "#0a0c18"));
  for (let k = 0; k < 3; k++) palm(g, p, 640 + k * 180, 1150, 300 + 60 * hs(k, 3), k + 70, K(p, "#6a6050", "#06080f"));
  g.fillStyle = K(p, "#9a8a6a", "#0c0e18"); g.fillRect(-PAD, 1150, W + 2 * PAD, H + PAD - 1150);
  for (let k = 0; k < 260; k++) { g.fillStyle = LITTER(p, k); g.beginPath(); g.ellipse(-PAD + hs(k, 9) * (W + 2 * PAD), 1290 + hs(k, 10) * 500, 6 + 6 * hs(k, 11), 1.6, hs(k, 12) - 0.5, 0, TAU); g.fill(); }
  g.fillStyle = K(p, "#b09a72", "#120f1a"); g.beginPath(); g.moveTo(-PAD, 1230); g.quadraticCurveTo(540, 1180, W + PAD, 1210); g.lineTo(W + PAD, 1260); g.quadraticCurveTo(540, 1240, -PAD, 1290); g.closePath(); g.fill(); // the dirt track
  g.strokeStyle = K(p, "#7a8a50", "#0a1018"); g.lineWidth = 2; for (let k = 0; k < 260; k++) { const x = -PAD + hs(k, 5) * (W + 2 * PAD), y = 1150 + hs(k, 6) * 80; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (hs(k, 7) - 0.5) * 6, y - 8 - 12 * hs(k, 8)); g.stroke(); }
  vgrad(g, 1000, 1240, [[0, HAZE(p, 0)], [1, HAZE(p, 0.3)]]);
}
function saStems(g: C2, p: Pal) {
  // the culms Ajib hides among (depth 1): two clumps either side of him, litter, sheath piles
  floorPaint(g, p, 1520, 711, 700);
  clumpPaint(g, p, { x: 120, y: 1560, h: 1900, w: 46, n: 4, sp: 0.16, seed: 712, tone: 1 }, 0.9);
  clumpPaint(g, p, { x: 880, y: 1580, h: 1900, w: 50, n: 3, sp: 0.2, seed: 713, tone: 0 }, 0.9);
}
const SAJ = { x: 330, y: 1600, h: 900 };
const sSearch = [{ x: 560, h: 470, seed: 31, k: "bomba" as const, dir: 1 as const }, { x: 690, h: 460, seed: 21, k: "call" as const, dir: 1 as const }, { x: 820, h: 455, seed: 1, k: "torch" as const, dir: -1 as const }];
const saAim = (t: number, k: number): P2 => [420 + 380 * Math.sin(t * 0.6 + k * 2.4), 1250 + 200 * Math.sin(t * 0.43 + k * 1.3)];
function sawSearchers(c: C2, p: Pal, t: number) {
  const sx0 = 18 * Math.sin((t - SWA) * 0.4);
  kapcai(c, p, 770, SGY + 6, 300, -1);
  for (let i = 0; i < sSearch.length; i++) {
    const s = sSearch[i], x = s.x + sx0 * (i === 1 ? -1 : 1), aim = saAim(t, i);
    shadowAt(c, p, x, SGY, 40);
    if (s.k === "bomba") { const J = penyelamat(c, p, x, SGY, s.h, p.fig, { dir: s.dir, torch: "F", torchOn: 1, reachF: reachTo(x, SGY, s.h, 0.8, aim), idle: { t, seed: s.seed, amount: 0.4 } }, { t, seed: s.seed, act: "torch" }); jset("sa-s" + i, t, J); }
    else if (s.k === "call") penduduk(c, p, x, SGY, s.h, p.fig, { dir: s.dir, idle: { t, seed: s.seed, amount: 0.4 } }, { t, seed: s.seed, act: "call" });
    else { const J = kawan(c, p, x, SGY, s.h, p.fig, { dir: s.dir, torch: "F", torchOn: 1, reachF: reachTo(x, SGY, s.h, 0.8, aim), idle: { t, seed: s.seed, amount: 0.4 } }, { t, seed: s.seed, act: "torch" }); jset("sa-s" + i, t, J); }
  }
}
function drawSawWatch(c: C2, p: Pal, t: number, L: LayerFn) {
  const cr = cricketsOn(t);
  L(0.6); full(c, p, "sa:back", (g) => saBack(g, p), 0.8);
  for (let k = 0; k < 5; k++) bird(c, p, 1100 - ((t - SWA) * 50 + k * 90) % 1300, 640 + 20 * Math.sin(k * 1.7 + t * 0.6), 7, t * 10 + k);
  fogBand(c, p, 1180, 80, 0.5 * mist(t), t, 21);
  L(0.8); sawSearchers(c, p, t);
  for (let k = 0; k < 2; k++) { const a = saAim(t, k * 2); mothsAt(c, p, a[0], a[1] - 60, 40, 3, t, 60 + k * 4, 0.9); }
  L(1); full(c, p, "sa:stems", (g) => saStems(g, p));
  for (let k = 0; k < 16; k++) spray(c, (k % 2 ? 880 : 120) + (hs(k, 81) - 0.5) * 300, 200 + hs(k, 82) * 700, 70, Math.PI * (k % 2 ? 0.9 : 0.1), 0.1 * Math.sin(t * 1.1 + k) * (0.5 + gust(t)), 730 + k, LEAFB(p, k), 6);
  const J = ajib(c, p, SAJ.x, SAJ.y, SAJ.h, { dir: 1, head: -0.02, eye: 0, gaze: 0.05, lean: 0.06, breath: breathPhase(t), gripB: "fist", reachB: [SAJ.x + 0.12 * SAJ.h, SAJ.y - 0.46 * SAJ.h], idle: { t, seed: AJ_SEED, amount: 0.12 } }, t, "listen", 0, 1, true);
  jset("sa-aj", t, J); parang(c, p, J, "B", 0.2 * SAJ.h, 0, 0.5);
  for (let k = 0; k < 10; k++) firefly(c, p, 60 + hs(k, 83) * 960, 700 + hs(k, 84) * 700, t, k + 100, 0.4 + 0.6 * cr);
  mosquito(c, p, J.head[0] + 90, J.head[1] - 20, t, 5); mosquito(c, p, J.head[0] - 60, J.head[1] + 80, t, 9);
  antLine(c, p, 500, 1640, 900, 1660, 10, t, 9, 1.4);
  L(1.18); culm(c, p, 470, H + 160, -PAD, 64, -0.02, 741, 2, 0.4); culm(c, p, 560, H + 160, -PAD, 40, 0.03, 742, 0, 0.4); // the culm across his body + a thin one
  spray(c, 470, 1000, 120, Math.PI * 0.1, 0.08 * Math.sin(t * 1.3), 743, LEAFB(p, 1), 6);
  L(1.6); blurFg(c, 10, (g) => { culm(g, p, -30, H + 200, -PAD, 120, 0.01, 744, 1, 0); culm(g, p, 1110, H + 200, -PAD, 100, -0.01, 745, 0, 0); });
  katanya(c, p, t);
}
// ---- b) [motosikalnya]: the kapcai at the forest edge, a villager with a hand on its seat, a Bomba man on the radio, torches into the trees
const SBM = { x: 470, y: 1360, L: 820 }, SBV = { x: 760, h: 760, seed: 2 }, SBB = { x: 570, h: 760, seed: 31 };
function sbBack(g: C2, p: Pal) {
  vgrad(g, -PAD, 1250, [[0, K(p, "#b4a49a", "#0a0c1c")], [0.6, K(p, "#d8b898", "#22182a")], [1, K(p, "#e0c098", "#30222c")]]);
  treeMass(g, p, 540, 1230, 1600, 700, 751, K(p, "#7a7060", "#0a0c18"));
  clumpsLayer(g, p, mkClumps(8, -PAD, W + PAD, 1180, 1240, 1400, 18, 26, 752), 0.3, 200, 1250, 0.8);
  g.fillStyle = K(p, "#a8946c", "#110e18"); g.fillRect(-PAD, 1240, W + 2 * PAD, H + PAD - 1240);
  for (let k = 0; k < 300; k++) { g.fillStyle = EARTH(p, k % 4); g.beginPath(); g.ellipse(-PAD + hs(k, 3) * (W + 2 * PAD), 1250 + hs(k, 4) * 600, 3 + 5 * hs(k, 5), 1.5 + 2 * hs(k, 6), 0, 0, TAU); g.fill(); }
  g.strokeStyle = K(p, "rgba(80,60,40,0.5)", "rgba(0,0,0,0.5)"); g.lineWidth = 6; for (const yy of [1400, 1440]) { g.beginPath(); g.moveTo(-PAD, yy); g.quadraticCurveTo(540, yy - 20, W + PAD, yy + 10); g.stroke(); } // tyre ruts
  floorPaint(g, p, 1600, 753, 300);
}
function drawSawMoto(c: C2, p: Pal, t: number, L: LayerFn) {
  const cr = cricketsOn(t);
  L(0.7); full(c, p, "sb:back", (g) => sbBack(g, p), 0.8);
  fogBand(c, p, 1220, 90, 0.45 * mist(t), t, 23);
  for (let k = 0; k < 6; k++) firefly(c, p, 80 + hs(k, 85) * 900, 900 + hs(k, 86) * 300, t, k + 120, 0.4 + 0.5 * cr);
  L(1);
  const a0: P2 = [180 + 140 * Math.sin(t * 0.7), 1050 + 80 * Math.sin(t * 0.5)];
  shadowAt(c, p, SBV.x, SBM.y - 10, 60); shadowAt(c, p, SBB.x, SBM.y - 10, 60);
  penyelamat(c, p, SBB.x, SBM.y - 20, SBB.h, p.fig, { dir: -1, idle: { t, seed: SBB.seed, amount: 0.4 } }, { t, seed: SBB.seed, act: "radio" });
  const JV = penduduk(c, p, SBV.x, SBM.y - 16, SBV.h, p.fig, { dir: -1, torch: "F", torchOn: 1, reachF: reachTo(SBV.x, SBM.y - 16, SBV.h, 0.8, a0), reachB: [SBM.x + 190, SBM.y - 335], gripB: "open", curlB: 0.3, head: -0.06, idle: { t, seed: SBV.seed, amount: 0.3 } }, { t, seed: SBV.seed, act: "stand" });
  jset("sb-v", t, JV);
  shadowAt(c, p, SBM.x, SBM.y + 2, 330, 24);
  kapcai(c, p, SBM.x, SBM.y, SBM.L, -1);
  mothsAt(c, p, a0[0], a0[1], 50, 4, t, 70, 1.1);
  // the key still in the ignition swings a little; a drop of dew runs down the mirror
  { const kx = SBM.x - 0.18 * SBM.L, ky = SBM.y - 0.66 * SBM.L, sw = 0.12 * Math.sin(t * 1.4); c.strokeStyle = K(p, "#d8d4c8", "#2a3450"); c.lineWidth = 3; c.beginPath(); c.moveTo(kx, ky); c.lineTo(kx + Math.sin(sw) * 30, ky + Math.cos(sw) * 30); c.stroke(); c.fillStyle = K(p, "#b04030", "#2a1420"); c.beginPath(); c.arc(kx + Math.sin(sw) * 34, ky + Math.cos(sw) * 34, 6, 0, TAU); c.fill(); }
  L(1.6); blurFg(c, 11, (g) => { culm(g, p, 40, H + 200, -PAD, 130, 0.01, 761, 1, 0); culm(g, p, 1060, H + 200, -PAD, 120, -0.01, 762, 0, 0); spray(g, 160, 500, 240, -0.1, 0.06 * Math.sin(t), 763, LEAFB(p, 2), 7); spray(g, 940, 800, 240, Math.PI + 0.2, 0.06 * Math.sin(t + 1), 764, LEAFB(p, 3), 7); });
  katanya(c, p, t);
}
// ---- c) [tiada3]: a Bomba man's torch lands straight on Ajib's spot... then he lowers it and turns away
const SCS = { x: 735, y: 1300, h: 640, seed: 31 };
const scAim = (t: number): P2 => {
  const J = jget("sc-aj", t), on: P2 = J ? [J.head[0] + 10, J.head[1] + 90] : [SAJ.x + 30, SAJ.y - 0.75 * SAJ.h];
  const q1 = move(t, S_TI - 0.05, S_TIc + 0.25, 0, 1), q2 = move(t, S_TIc + 0.75, S_TIc + 1.15, 0, 1), from: P2 = [600, 1250], away: P2 = [980, 1260];
  return q2 > 0 ? [lerp(on[0], away[0], q2), lerp(on[1], away[1], q2)] : [lerp(from[0], on[0], q1), lerp(from[1], on[1], q1)];
};
const scTurn = (t: number) => move(t, S_TIc + 0.85, S_TIc + 1.15, 0, 1);
function drawSawLook(c: C2, p: Pal, t: number, L: LayerFn) {
  const cr = cricketsOn(t), tk = scTurn(t);
  L(0.6); full(c, p, "sa:back", (g) => saBack(g, p), 0.8);
  fogBand(c, p, 1180, 80, 0.5 * mist(t), t, 25);
  L(0.85);
  // the searcher: faces Ajib's spot, torch on him; then turns (pseudo-3D flip) and takes a step away
  const aim = scAim(t), sx = turnSx(tk), step = move(t, S_TIc + 1.0, SWB, 0, 40);
  shadowAt(c, p, SCS.x + step, SCS.y, 56);
  c.save(); c.translate(SCS.x + step, 0); c.scale(Math.abs(sx), 1); c.translate(-(SCS.x + step), 0);
  const dir: 1 | -1 = sx > 0 ? -1 : 1;
  const J = penyelamat(c, p, SCS.x + step, SCS.y, SCS.h, p.fig, { dir, torch: "F", torchOn: 1, reachF: reachTo(SCS.x + step, SCS.y, SCS.h, 0.8, dir === -1 ? aim : [SCS.x + 600, SCS.y - 100]), head: -0.02, idle: { t, seed: SCS.seed, amount: 0.2 } }, { t, seed: SCS.seed, act: "torch" });
  c.restore(); jset("sc-s", t, J);
  penduduk(c, p, 560, SGY - 6, 440, p.fig, { dir: 1, idle: { t, seed: 21, amount: 0.4 } }, { t, seed: 21, act: "call" });
  mothsAt(c, p, aim[0], aim[1] - 30, 40, 3, t, 80, 1);
  L(1); full(c, p, "sa:stems", (g) => saStems(g, p));
  for (let k = 0; k < 12; k++) spray(c, (k % 2 ? 880 : 120) + (hs(k, 87) - 0.5) * 300, 200 + hs(k, 88) * 700, 70, Math.PI * (k % 2 ? 0.9 : 0.1), 0.1 * Math.sin(t * 1.1 + k) * (0.5 + gust(t)), 770 + k, LEAFB(p, k), 6);
  // Ajib holds his breath while the light is on him, lets it go after the man turns away
  const held = t > S_TIc && tk < 1 ? breathPhase(S_TIc) : breathPhase(t);
  const JA = ajib(c, p, SAJ.x, SAJ.y, SAJ.h, { dir: 1, head: 0.0, eye: 0, gaze: 0.02, lean: 0.04, breath: held, gripB: "fist", reachB: [SAJ.x + 0.12 * SAJ.h, SAJ.y - 0.46 * SAJ.h], idle: { t, seed: AJ_SEED, amount: 0.05 } }, t, "listen", 0, 1, true);
  jset("sc-aj", t, JA); parang(c, p, JA, "B", 0.2 * SAJ.h, 0.5 * win2(t, S_TIc, S_TIc + 0.8), 0.5);
  for (let k = 0; k < 8; k++) firefly(c, p, 60 + hs(k, 89) * 960, 700 + hs(k, 90) * 700, t, k + 130, 0.4 + 0.6 * cr);
  L(1.18); culm(c, p, 470, H + 160, -PAD, 64, -0.02, 741, 2, 0.4); culm(c, p, 560, H + 160, -PAD, 40, 0.03, 742, 0, 0.4);
  L(1.6); blurFg(c, 10, (g) => { culm(g, p, -30, H + 200, -PAD, 120, 0.01, 744, 1, 0); culm(g, p, 1110, H + 200, -PAD, 100, -0.01, 745, 0, 0); });
  katanya(c, p, t);
}
const win2 = (t: number, a: number, b: number) => clamp((t - a) / 0.2) * clamp((b - t) / 0.3);
function drawSaw(c: C2, p: Pal, _u: number, t: number, L: LayerFn) { if (t < S_MO) drawSawWatch(c, p, t, L); else if (t < S_TI) drawSawMoto(c, p, t, L); else drawSawLook(c, p, t, L); }
function sawLights(_u: number, t: number): Light[] {
  const fl = flick(t), sky: Light[] = [spot(700, 900, 900, 0.3, DUSKA), spot(540, 300, 900, 0.12, DUSKA)];
  if (t < S_MO) return [...sky, ...[0, 2].map((i) => cone(lensOr(jget("sa-s" + i, t), [sSearch[i].x + 60, SGY - 380]), saAim(t, i), 120, 0.7 * fl, TORCH, 0.8)), spot(SAJ.x + 60, SAJ.y - 700, 380, 0.16, DUSKA)];
  if (t < S_TI) { const a0: P2 = [180 + 140 * Math.sin(t * 0.7), 1050 + 80 * Math.sin(t * 0.5)]; return [...sky, cone(lensOr(jget("sb-v", t), [SBV.x - 60, SBM.y - 600]), a0, 150, 0.75 * fl, TORCH, 0.8), spot(SBM.x, SBM.y - 300, 500, 0.25, DUSKA), spot(SBB.x, SBM.y - 600, 300, 0.15, TORCH)]; }
  const aim = scAim(t), on = win2(t, S_TIc, S_TIc + 0.85);
  return [...sky, cone(lensOr(jget("sc-s", t), [SCS.x - 80, SCS.y - 520]), aim, 150, 0.8 * fl, TORCH, 0.9), spot(aim[0], aim[1], 260, 0.2 + 0.4 * on, TORCH)];
}
const sawCam = cuts([{ a: SWA, z0: 1.06, z1: 1.12, cx0: 520, cy0: 1000, cx1: 560, cy1: 990 }, { a: S_MO, z0: 1.08, z1: 1.16, cx0: 520, cy0: 1060, cx1: 500, cy1: 1050 }, { a: S_TI, z0: 1.1, z1: 1.16, cx0: 520, cy0: 1000, cx1: 500, cy1: 980 }], SWB);

// =================================================================================================
// 5. QURAN (33.6-38.75): soft, clean light; calm and respectful. a) wide: Ajib sits cross-legged among the bamboo, head bowed, eyes
//    closing; b) [baca] close (side view): eyes closed, lips moving softly, the light warming on his face (no text, no book);
//    c) [jalan] the bamboo eases apart into a clear path with the kampung lights at the end, and he walks out.
// =================================================================================================
const [QRA, QRB] = SHOT_RANGE("quran");
const Q_BAc = CUE("baca"), Q_BA = snap(Q_BAc), Q_JAc = CUE("jalan"), Q_JA = snap(Q_JAc);
const QGY = 1430;
const qrBackC = mkClumps(24, -PAD - 60, W + PAD + 60, 1200, 1280, 1300, 14, 22, 801);
const qrMidC = mkClumps(8, -PAD, W + PAD, 1330, 1420, 1600, 26, 36, 802).filter((q) => Math.abs(q.x - 520) > 220);
function qrBg(g: C2, p: Pal) {
  vgrad(g, -PAD, H + PAD, [[0, K(p, "#c8ccd0", "#060a18")], [0.5, K(p, "#d8d8d0", "#0e1a30")], [1, K(p, "#b8b2a0", "#08101e")]]);
  clumpsLayer(g, p, mkClumps(30, -PAD - 80, W + PAD + 80, 1140, 1190, 1150, 8, 12, 803), 0.5, -PAD, 1220, 0.7);
  clumpsLayer(g, p, qrBackC, 0.3, -PAD, 1300, 0.9);
}
function qrGround(g: C2, p: Pal) { clumpsLayer(g, p, qrMidC, 0, 0, 0, 1); floorPaint(g, p, QGY - 30, 805, 900); vgrad(g, QGY - 60, QGY + 10, [[0, HAZE(p, 0)], [1, HAZE(p, 0.25)]], -PAD, W + PAD); }
const QA_AJ = { x: 520, y: QGY + 10, h: Math.round(ADULT * 1.12) }, QB = { x: 560, y: 1760, h: FULL };
const QB_J0 = sideJoints(QB.x, QB.y, QB.h, { dir: 1, posture: "cross", head: 0.22, lean: 0.04 }, { age: "adult", hairStyle: "cap" });
const QB_HEAD: P2 = [QB_J0.head[0], QB_J0.head[1]];
const lipsAt = (t: number) => { const ph = t - Q_BAc; if (ph < 0) return 0; return clamp(ph / 0.4) * (0.1 + 0.12 * Math.pow(Math.max(0, Math.sin(t * 6.1)), 2) + 0.06 * Math.max(0, Math.sin(t * 9.7 + 1))); };
function qrLive(c: C2, p: Pal, t: number, L: LayerFn) {
  const cr = cricketsOn(t);
  L(0.5); full(c, p, "qr:bg", (g) => qrBg(g, p), 0.8);
  fogBand(c, p, 1200, 120, 0.55 * mist(t), t, 31); fogBand(c, p, 1000, 150, 0.3 * mist(t), t, 32);
  L(0.85); full(c, p, "qr:ground", (g) => qrGround(g, p));
  for (let k = 0; k < 14; k++) { const q = qrMidC[k % qrMidC.length]; spray(c, q.x + (hs(k, 41) - 0.5) * 240, q.y - q.h * (0.45 + 0.5 * hs(k, 42)), 70, Math.PI * (hs(k, 43) < 0.5 ? 0.85 : 0.15), 0.06 * Math.sin(t * 0.7 + k), 820 + k, LEAFB(p, k), 6); }
  for (let k = 0; k < 4; k++) fern(c, p, 80 + k * 300 + 50 * hs(k, 44), QGY + 50 + 30 * hs(k, 45), 1.8, 0.05 * Math.sin(t * 0.6 + k), 830 + k);
  for (let k = 0; k < 14; k++) firefly(c, p, 60 + hs(k, 46) * 960 + 10 * Math.sin(t * 0.3 + k), 800 + hs(k, 47) * 600, t * 0.7, k + 140, 0.5 + 0.4 * cr);
  web(c, p, 900, 1180, 56, t, 7); frog(c, p, 240, QGY + 150, 1.2, t, cr * 0.5);
  antLine(c, p, 700, QGY + 220, 980, QGY + 250, 10, t, 11, 1.2);
}
function drawQuranWide(c: C2, p: Pal, t: number, L: LayerFn) {
  qrLive(c, p, t, L);
  L(1);
  fallingLeaves(c, p, t, 4, 100, 1000, 300, QGY, 91, 1.1, 0.5);
  const close = settle(t, QRA + 0.3, Q_BAc - 0.1, 0, 1, 0.02);
  shadowAt(c, p, QA_AJ.x + 40, QA_AJ.y, 120);
  const J = ajib(c, p, QA_AJ.x, QA_AJ.y, QA_AJ.h, { dir: 1, posture: "cross", head: lerp(0.08, 0.22, close), eye: lerp(0.2, 1, close), lean: 0.04, gripF: "open", gripB: "open", curlF: 0.4, curlB: 0.4, breath: (t * TAU) / 4.2, idle: { t, seed: AJ_SEED, amount: 0.05 } }, t, "listen", 0);
  jset("qa-aj", t, J);
  // his parang laid down beside him, the sack folded on the litter
  { c.save(); c.translate(QA_AJ.x + 210, QA_AJ.y + 10); c.rotate(-0.05); c.fillStyle = K(p, "#6a4a2a", "#0a0c16"); c.fillRect(-60, -6, 40, 10); c.fillStyle = K(p, "#d8d8d0", "#3a4a6a"); c.beginPath(); c.moveTo(-20, -6); c.lineTo(110, -10); c.quadraticCurveTo(130, 0, 110, 8); c.lineTo(-20, 4); c.closePath(); c.fill(); c.restore();
    c.fillStyle = K(p, "#b89a62", "#141a26"); c.beginPath(); c.ellipse(QA_AJ.x - 200, QA_AJ.y + 6, 60, 14, 0.05, 0, TAU); c.fill(); }
  L(1.6); blurFg(c, 10, (g) => { culm(g, p, -40, H + 200, -PAD, 100, 0.01, 841, 1, 0); culm(g, p, 1120, H + 200, -PAD, 90, -0.01, 842, 0, 0); });
}
function drawQuranClose(c: C2, p: Pal, t: number, L: LayerFn) {
  qrLive(c, p, t, L);
  L(1);
  const J = ajib(c, p, QB.x, QB.y, QB.h, { dir: 1, posture: "cross", head: 0.22 + 0.01 * Math.sin(t * 0.5), eye: 1, jaw: lipsAt(t), lean: 0.04, gripF: "open", gripB: "open", curlF: 0.4, curlB: 0.4, breath: (t * TAU) / 4.4, idle: { t, seed: AJ_SEED, amount: 0.03 } }, t, "listen", 0);
  jset("qb-aj", t, J);
  // a few fireflies drift close and slow; a small leaf settles on the litter behind
  for (let k = 0; k < 5; k++) firefly(c, p, 200 + hs(k, 48) * 700 + 20 * Math.sin(t * 0.25 + k), 500 + hs(k, 49) * 700 + 15 * Math.sin(t * 0.3 + k * 2), t * 0.6, k + 160, 0.7);
  L(1.6); blurFg(c, 12, (g) => { spray(g, 1160, 400, 300, Math.PI + 0.3, 0.05 * Math.sin(t * 0.6), 843, LEAFB(p, 1), 7); spray(g, -80, 1500, 300, -0.3, 0.05 * Math.sin(t * 0.5 + 1), 844, LEAFB(p, 2), 7); });
}
// ---- c) [jalan] the path opens to the kampung lights; he walks out
const QC_OPEN = (t: number) => move(t, Q_JAc - 0.1, Q_JAc + 0.9, 0, 1);
const QC_H = Math.round(ADULT * 1.05), QC_Y = 1450, QC_X0 = 250;
const qcPh = (t: number) => (TAU * (t - Q_JA)) / 1.3;
const qcPathY = (x: number) => QC_Y - Math.max(0, x - 520) * 0.35;
function qcBack(g: C2, p: Pal) {
  vgrad(g, -PAD, H + PAD, [[0, K(p, "#c8ccd0", "#060a18")], [0.5, K(p, "#dad6c8", "#121c30")], [1, K(p, "#b8b2a0", "#08101e")]]);
  // the kampung at the end of the path: house shapes, lit windows, pelita row, a palm
  for (let k = 0; k < 3; k++) farHouse(g, p, 640 + k * 120, 1000 + k * 4, 0.9, k + 60);
  palm(g, p, 900, 1004, 220, 81, K(p, "#7a7a6a", "#05080f"));
  g.fillStyle = K(p, "#9a9480", "#0a1020"); g.fillRect(-PAD, 1000, W + 2 * PAD, 30);
  floorPaint(g, p, 1024, 853, 1100);
  clumpsLayer(g, p, mkClumps(26, -PAD - 80, W + PAD + 80, 1100, 1200, 1250, 10, 18, 851).filter((q) => q.x < 520 || q.x > 980), 0.4, -PAD, 1250, 0.8);
  // the path: pale packed earth from the foreground up to the lights
  g.fillStyle = K(p, "#d6c8a4", "#18202e"); g.beginPath(); g.moveTo(-PAD, QC_Y + 70); g.lineTo(520, QC_Y + 60); g.quadraticCurveTo(700, 1200, 760, 1010); g.lineTo(800, 1010); g.quadraticCurveTo(780, 1220, 640, QC_Y + 140); g.lineTo(-PAD, QC_Y + 160); g.closePath(); g.fill();
  floorPaint(g, p, QC_Y + 150, 852, 500);
}
function drawQuranPath(c: C2, p: Pal, t: number, L: LayerFn) {
  const op = QC_OPEN(t), cr = cricketsOn(t);
  L(0.6); full(c, p, "qc:back", (g) => qcBack(g, p), 0.8);
  for (let k = 0; k < 8; k++) glow(c, p, 600 + k * 40, 1008, 22, "255,190,110", (0.4 + 0.15 * Math.sin(t * 3 + k)) * (0.4 + 0.6 * op));
  glow(c, p, 760, 1000, 260, "255,200,140", 0.25 * op);
  fogBand(c, p, 1060, 100, 0.4, t, 41);
  L(0.85);
  // the culms in front of the path ease apart (lean outward) as the way opens
  for (let i = 0; i < 6; i++) { const side = i < 3 ? -1 : 1, bx = 640 + side * (40 + (i % 3) * 70), lean = side * (0.02 + 0.2 * op * (0.6 + 0.4 * hs(i, 3))); culm(c, p, bx + side * op * 90, 1260, -PAD - 200, 30 + 8 * hs(i, 4), lean, 860 + i, i % 3, 0.3); }
  for (let k = 0; k < 10; k++) { const side = k % 2 ? -1 : 1; spray(c, 640 + side * (180 + 120 * op + 60 * hs(k, 5)), 300 + hs(k, 6) * 500, 80, side < 0 ? Math.PI * 0.85 : Math.PI * 0.15, 0.06 * Math.sin(t * 0.8 + k), 870 + k, LEAFB(p, k), 6); }
  L(1);
  for (let k = 0; k < 10; k++) firefly(c, p, 300 + hs(k, 7) * 600, 900 + hs(k, 8) * 500, t, k + 170, 0.5 + 0.4 * cr);
  const walkK = move(t, Q_JA + 0.15, Q_JA + 0.6, 0, 1), ph = qcPh(t), x = QC_X0 + walkK * (t - Q_JA - 0.3) * 120;
  shadowAt(c, p, x + 10, qcPathY(x) + 4, 70);
  const J = ajib(c, p, x, qcPathY(x), QC_H, { dir: 1, walk: walkK > 0.02 ? ph : undefined, stride: 0.7, head: 0.02, eye: 0.15, gripB: "fist", breath: (t * TAU) / 3.6, idle: { t, seed: AJ_SEED, amount: 0.15 } }, t, "listen", 0, 1, true);
  jset("qc-aj", t, J); parang(c, p, J, "B", 0.2 * QC_H, 0, 0.5);
  L(1.6); blurFg(c, 10, (g) => { culm(g, p, -40, H + 200, -PAD, 110, 0.01, 881, 1, 0); culm(g, p, 1120, H + 200, -PAD, 100, -0.01, 882, 0, 0); });
}
function drawQuran(c: C2, p: Pal, _u: number, t: number, L: LayerFn) { if (t < Q_BA) drawQuranWide(c, p, t, L); else if (t < Q_JA) drawQuranClose(c, p, t, L); else drawQuranPath(c, p, t, L); }
function quranLights(_u: number, t: number): Light[] {
  if (t < Q_BA) return [cone([560, -300], [QA_AJ.x + 20, QA_AJ.y - 200], 260, 0.45, CLEAN, 0.6), spot(QA_AJ.x + 20, QA_AJ.y - 400, 500, 0.3, CLEAN), spot(540, 500, 1000, 0.15, MOON)];
  if (t < Q_JA) { const w = move(t, Q_BAc, Q_JAc, 0, 1); return [spot(QB_HEAD[0] + 120, QB_HEAD[1] - 200, 900, 0.3 + 0.12 * w, SOFT), spot(QB_HEAD[0] + 40, QB_HEAD[1], 420, 0.35 + 0.2 * w, SOFT), spot(540, 500, 1000, 0.15, CLEAN)]; }
  const op = QC_OPEN(t);
  return [spot(760, 1000, 600, 0.35 + 0.35 * op, WARM), spot(560, 1300, 700, 0.22 * op, WARM), spot(540, 400, 1000, 0.15, CLEAN), spot(400, 1350, 500, 0.15 + 0.15 * op, SOFT)];
}
const quranCam = cuts([{ a: QRA, z0: 1.06, z1: 1.12, cx0: 540, cy0: 1000, cx1: 530, cy1: 1010 }, { a: Q_BA, z0: 1.45, z1: 1.55, cx0: QB_HEAD[0] + 30, cy0: QB_HEAD[1] + 170, cx1: QB_HEAD[0] + 20, cy1: QB_HEAD[1] + 160 }, { a: Q_JA, z0: 1.08, z1: 1.14, cx0: 560, cy0: 1060, cx1: 600, cy1: 1040 }], QRB);

// =================================================================================================
// 6. QUESTION (38.75-42.07): back to the hook (scenesA): the bamboo grove at night, sweeping torch beams, the kapcai at the forest edge.
//    A slow pull-back with the heartbeat; it ENDS on hook frame 0 (LOOP). The local stand-in is only used while scenesA's exports
//    are missing. scenesA contract: drawBambooNight(c, p, L, t), hookLights(t), HOOK_CAM0: Cam, HOOK_AMB: number (t = hook clock).
// =================================================================================================
const [QUA, QUB] = SHOT_RANGE("question");
type HookDraw = (c: C2, p: Pal, L: LayerFn, t: number) => void;
const SAX = A as unknown as { drawBambooNight?: HookDraw; hookLights?: (t: number) => Light[]; HOOK_CAM0?: Cam; HOOK_AMB?: number };
const qt = (t: number) => t - QUB; // the hook's clock: at the end of the question it reads 0 (= hook frame 0)
const qz = (t: number) => move(t, QUA, QUB - 0.12, 0, 1);
const QCAM0: Cam = { z: 1.06, cx: 540, cy: 960, rot: 0 }, QAMB = 0.1;
const quBackC = mkClumps(26, -PAD - 60, W + PAD + 60, 1150, 1230, 1250, 14, 22, 901);
function quBack(g: C2, p: Pal) {
  vgrad(g, -PAD, H + PAD, [[0, K(p, "#9aa0a8", "#02040c")], [0.5, K(p, "#b0aca0", "#0a1426")], [1, K(p, "#8a8270", "#040810")]]);
  clumpsLayer(g, p, mkClumps(30, -PAD - 80, W + PAD + 80, 1100, 1150, 1150, 8, 12, 902), 0.45, -PAD, 1200, 0.7);
  g.fillStyle = K(p, "#a09878", "#0a0e18"); g.fillRect(680, 1120, 300, 40); // the forest edge track
  clumpsLayer(g, p, quBackC.filter((q) => q.x < 640 || q.x > 1000), 0.3, -PAD, 1280, 0.9);
  floorPaint(g, p, 1330, 903, 900, [300, 1600, 80]);
  clumpPaint(g, p, { x: 60, y: 1500, h: 1900, w: 44, n: 4, sp: 0.18, seed: 904, tone: 1 }, 0.9);
  clumpPaint(g, p, { x: 1000, y: 1520, h: 1900, w: 48, n: 3, sp: 0.2, seed: 905, tone: 0 }, 0.9);
}
const quAim = (t: number, k: number): P2 => [540 + 420 * Math.sin(t * 0.5 + k * 2.6), 1150 + 220 * Math.sin(t * 0.37 + k * 1.4)];
function drawBambooNightLocal(c: C2, p: Pal, L: LayerFn, t: number) {
  const cr = cricketsOn(t + QUB);
  L(0.7); full(c, p, "qu:back", (g) => quBack(g, p), 0.8);
  kapcai(c, p, 830, 1150, 230, -1);
  fogBand(c, p, 1160, 100, 0.55, t, 51);
  L(1);
  for (let k = 0; k < 14; k++) spray(c, (k % 2 ? 1000 : 60) + (hs(k, 91) - 0.5) * 300, 200 + hs(k, 92) * 700, 70, Math.PI * (k % 2 ? 0.9 : 0.1), 0.1 * Math.sin(t * 1.1 + k), 910 + k, LEAFB(p, k), 6);
  for (let k = 0; k < 2; k++) { const a = quAim(t, k); mothsAt(c, p, a[0], a[1], 50, 3, t, 90 + k * 4, 1); }
  for (let k = 0; k < 12; k++) firefly(c, p, 60 + hs(k, 93) * 960, 800 + hs(k, 94) * 600, t, k + 180, 0.4 + 0.6 * cr);
  L(1.6); blurFg(c, 10, (g) => { culm(g, p, -30, H + 200, -PAD, 120, 0.01, 921, 1, 0); culm(g, p, 1110, H + 200, -PAD, 110, -0.01, 922, 0, 0); });
}
function drawQuestion(c: C2, p: Pal, _u: number, t: number, L: LayerFn) {
  if (SAX.drawBambooNight) SAX.drawBambooNight(c, p, L, qt(t)); else drawBambooNightLocal(c, p, L, qt(t));
}
const questionLights = (_u: number, t: number): Light[] => {
  const hp = heartPulse(t);
  if (SAX.hookLights) return SAX.hookLights(qt(t)).map((l) => (l.k === "spot" && l.i > 0.3 ? { ...l, i: l.i + 0.04 * hp } : l));
  const q = qt(t), fl = flick(q);
  return [cone([-120, 1000], quAim(q, 0), 130, 0.75 * fl, TORCH, 0.85), cone([1200, 1050], quAim(q, 1), 120, 0.7 * fl, TORCH, 0.85), spot(540, 300, 1000, 0.12 + 0.02 * hp, MOON), spot(830, 1100, 300, 0.15, TORCH)];
};
const questionCam = (_u: number, t: number): Cam => {
  const e = SAX.HOOK_CAM0 ?? QCAM0, q = qz(t), pin: P2 = [e.cx - 30, e.cy + 60];
  return { z: lerp(1.28, e.z, q) + 0.012 * heartPulse(t) * (1 - q), cx: lerp(lerp(e.cx, pin[0], 0.6), e.cx, q), cy: lerp(lerp(e.cy, pin[1], 0.6), e.cy, q), rot: lerp(0, e.rot ?? 0, q) };
};

// ================================================================= assembly
const [ENA, ENB] = SHOT_RANGE("end");
const RAW: Shot[] = [
  { name: "found", a: FOA, b: FOB, draw: drawFound, lights: foundLights, dust: 0.3, amb: (_u, t) => (t < F_LM ? 0.1 : 0.09), cam: foundCam },
  { name: "refuse", a: RFA, b: RFB, draw: drawRefuse, lights: refuseLights, dust: 0.35, amb: (_u, t) => (t < R_HO ? 0.14 : 0.11), cam: refuseCam },
  { name: "felt", a: FEA, b: FEB, draw: drawFelt, lights: feltLights, dust: 0.6, amb: () => 0.5, cam: feltCam },
  { name: "saw", a: SWA, b: SWB, draw: drawSaw, lights: sawLights, dust: 0.35, amb: () => 0.17, cam: sawCam },
  { name: "quran", a: QRA, b: QRB, draw: drawQuran, lights: quranLights, dust: 0.4, amb: (_u, t) => (t < Q_BA ? 0.2 : t < Q_JA ? 0.22 + 0.05 * move(t, Q_BAc, Q_JAc, 0, 1) : 0.24), cam: quranCam },
  { name: "question", a: QUA, b: QUB, draw: drawQuestion, lights: questionLights, dust: 0.3, amb: (_u, t) => (SAX.HOOK_AMB ?? QAMB) + 0.02 * (1 - qz(t)), cam: questionCam },
  { name: "end", a: ENA, b: ENB, draw: (c) => { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = "#000"; c.fillRect(0, 0, W, H); c.restore(); }, lights: () => [], amb: () => 0, cam: () => ({ z: 1.04, cx: 540, cy: 960, rot: 0 }) },
];
/** hard cuts between shots: the sub-frames of the frame that straddles a boundary are all drawn by the earlier shot, so the motion
 *  blur never double-exposes two shots. Only for the hard cuts (felt, quran); dissolve boundaries and the end are left alone. */
const HARD = new Set(["felt", "quran"]);
function chain(shots: Shot[]): Shot[] {
  const prevOf = (a: number): Shot | undefined => shots.find((s) => Math.abs(s.b - a) < 1e-6);
  return shots.map((s) => {
    if (!HARD.has(s.name)) return s;
    const cutAt = (Math.floor(s.a * 30 + 0.25) + 0.5) / 30; // just after the frame whose sub-frames (f +- 0.25) straddle s.a
    const pick = (t: number) => (t < cutAt ? prevOf(s.a) : undefined);
    return {
      ...s,
      draw: (c, p, u, t, L) => { const q = pick(t); if (q) q.draw(c, p, clamp((t - q.a) / (q.b - q.a)), t, L); else s.draw(c, p, u, t, L); },
      lights: (u, t) => { const q = pick(t); return q ? q.lights(clamp((t - q.a) / (q.b - q.a)), t) : s.lights(u, t); },
      amb: (u, t) => { const q = pick(t); return q ? q.amb(clamp((t - q.a) / (q.b - q.a)), t) : s.amb(u, t); },
      cam: (u, t) => { const q = pick(t); return q ? q.cam(clamp((t - q.a) / (q.b - q.a)), t) : s.cam(u, t); },
    };
  });
}
export const SHOTS_B: Shot[] = chain(RAW);
