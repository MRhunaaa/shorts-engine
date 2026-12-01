// Horror15 "Tempahan Tengah Malam" (Tinta Suluh 12), shots B: turn, empty, money, scent, viral, question, end.
// A TRUE REPORT of one driver's testimony (documentary voice; nothing supernatural is shown as fact).
// Two passes (dark navy / lit woodcut paper) x light map. Static scenery is painted ONCE per pass into module-level offscreen
// canvases (only the two most recent shot groups are kept); only living details are drawn per frame. Deterministic hash() only.
// Times only via CUE / SHOT_RANGE / breathPhase / heartPulse / cricketsOn / mist. In-shot cuts land on half frames (snap()).
// The turn -> empty change is a HARD CUT: the frame that straddles a shot boundary is drawn entirely by the earlier shot (chain()).
// NEVER DRAWN: the woman, any passenger, silhouette, face, hand or reflection of a person in the back. The back seat is EMPTY:
// a dent in the cushion, a seat belt hanging unfastened, old notes (abstract patterns, no portraits) and 5-sen coins, a warm haze.
// The only person drawn is Ahsan himself (rig v4 via stanley(): cap + plain tee), and his own hands on his phone in "viral".
import { C2, Pal } from "../horror1/paint";
import { Shot, Light, Cam, RGB, SHOT_RANGE, CUE, W, H, WARM, PHONE, TORCH, MOON, move, settle, breathPhase, heartPulse, cricketsOn, mist } from "./types";
import { lit, fogBand, hash, clamp, lerp, gust } from "./kit";
import { stanley, kereta, sizeFor, drawHead } from "./cast";
import { sideJoints } from "../shared/rig4";
import type { Look, SidePose, Joints } from "../shared/rig4";
import * as A from "./scenesA";

const TAU = Math.PI * 2;
type P2 = [number, number];
type LayerFn = (d: number) => void;
const K = (p: Pal, l: string, d: string) => (lit(p) ? l : d);
const hs = (i: number, s = 0) => hash(i * 12.9898 + s * 78.233);
const gs = (x: number, w: number) => Math.exp(-(x / w) * (x / w));
const win = (t: number, a: number, b: number, r = 0.04) => clamp((t - a) / r) * clamp((b - t) / r);
const PAD = 160;
const ADULT = sizeFor("adult", "wide"), MED = sizeFor("adult", "medium");
const SODIUM: RGB = [255, 186, 112], DASHB: RGB = [150, 196, 255], DOME: RGB = [255, 224, 172], FRAG: RGB = [255, 206, 160];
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
/** small sprites (notes, coins) kept for the whole render */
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
function hole(g: C2, pts: P2[]) { g.save(); g.globalCompositeOperation = "destination-out"; poly(g, pts); g.fillStyle = "#000"; g.fill(); g.restore(); }
/** woodcut hatch clipped to the current path */
function hatch(g: C2, p: Pal, path: () => void, ang: number, gap: number, a: number, x0 = -PAD, y0 = -PAD, x1 = W + PAD, y1 = H + PAD) {
  g.save(); path(); g.clip(); g.strokeStyle = INK(p, a); g.lineWidth = 1.2; g.beginPath();
  const dx = Math.cos(ang), dy = Math.sin(ang), L = Math.hypot(x1 - x0, y1 - y0);
  for (let s = -L; s < L; s += gap) { const cx = (x0 + x1) / 2 - dy * s, cy = (y0 + y1) / 2 + dx * s; g.moveTo(cx - dx * L, cy - dy * L); g.lineTo(cx + dx * L, cy + dy * L); }
  g.stroke(); g.restore();
}
function txt(g: C2, s: string, x: number, y: number, px: number, col: string, wt = 500, al: CanvasTextAlign = "left", sp = 0) {
  g.font = `${wt} ${Math.max(4, Math.round(px))}px "Helvetica Neue", Arial, sans-serif`; g.textAlign = al; g.textBaseline = "middle"; g.fillStyle = col;
  if (sp) (g as unknown as { letterSpacing: string }).letterSpacing = `${sp}px`;
  g.fillText(s, x, y);
  if (sp) (g as unknown as { letterSpacing: string }).letterSpacing = "0px";
}

// ================================================================= small living things
function moth(c: C2, p: Pal, x: number, y: number, s: number, t: number, seed: number) {
  const f = 0.35 + 0.65 * Math.abs(Math.sin(t * 13 + seed * 3)); c.fillStyle = K(p, "#4a4032", "#141c2e");
  for (const sd of [-1, 1]) { c.beginPath(); c.moveTo(x, y); c.lineTo(x + sd * 9 * s * f, y - 6 * s); c.lineTo(x + sd * 7 * s * f, y + 4 * s); c.closePath(); c.fill(); }
  c.fillRect(x - 0.8 * s, y - 4 * s, 1.6 * s, 8 * s);
}
function firefly(c: C2, p: Pal, x: number, y: number, t: number, seed: number, a = 1) {
  const pulse = Math.pow(0.5 + 0.5 * Math.sin(t * (1.2 + 0.7 * hs(seed, 1)) + seed * 5), 3) * a;
  if (pulse < 0.02) return;
  if (lit(p)) { c.fillStyle = `rgba(255,250,210,${0.6 * pulse})`; c.beginPath(); c.arc(x, y, 2.2, 0, TAU); c.fill(); return; }
  const g = c.createRadialGradient(x, y, 0, x, y, 13); g.addColorStop(0, `rgba(215,255,160,${0.9 * pulse})`); g.addColorStop(1, "rgba(215,255,160,0)"); c.fillStyle = g; c.fillRect(x - 13, y - 13, 26, 26);
}
function bat(c: C2, p: Pal, x: number, y: number, s: number, t: number) {
  const f = Math.sin(t * 16); c.fillStyle = K(p, "#1e1812", "#020409");
  c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x - s * 0.5, y - s * 0.5 * f - s * 0.2, x - s, y - s * 0.3 * f); c.quadraticCurveTo(x - s * 0.6, y + s * 0.1, x, y + s * 0.18);
  c.quadraticCurveTo(x + s * 0.6, y + s * 0.1, x + s, y - s * 0.3 * f); c.quadraticCurveTo(x + s * 0.5, y - s * 0.5 * f - s * 0.2, x, y); c.fill();
}
/** one frangipani petal (cream with a yellow heart), lying or drifting */
function petal(c: C2, p: Pal, x: number, y: number, s: number, ang: number, a = 1) {
  c.save(); c.translate(x, y); c.rotate(ang); c.globalAlpha *= a;
  c.fillStyle = K(p, "#fbf6e8", "#b8c2da"); c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(s * 0.3, -s * 0.45, s * 1.05, -s * 0.38, s * 1.1, 0); c.bezierCurveTo(s * 0.95, s * 0.3, s * 0.35, s * 0.28, 0, 0); c.fill();
  const g = c.createLinearGradient(0, 0, s * 0.7, 0); g.addColorStop(0, K(p, "rgba(240,196,70,0.95)", "rgba(150,150,110,0.8)")); g.addColorStop(1, "rgba(240,196,70,0)");
  c.fillStyle = g; c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(s * 0.25, -s * 0.3, s * 0.6, -s * 0.2, s * 0.7, 0); c.bezierCurveTo(s * 0.55, s * 0.18, s * 0.2, s * 0.18, 0, 0); c.fill();
  c.restore();
}

// ================================================================= cemetery kit (seen through car glass)
const STONE = (p: Pal) => K(p, "#ece6d4", "#26324c"), STONE2 = (p: Pal) => K(p, "#bdb59f", "#151d32");
/** Muslim grave: a head nisan and a smaller foot nisan on a low kerb (y = ground) */
function nisan(g: C2, p: Pal, x: number, y: number, s: number, sd: number) {
  const len = s * 1.7, pointed = hs(sd, 4) > 0.55, lean = (hs(sd, 5) - 0.5) * 0.08;
  g.fillStyle = STONE2(p); g.fillRect(x - len * 0.55, y - s * 0.09, len * 1.1, s * 0.11);
  g.fillStyle = K(p, "rgba(255,250,236,0.5)", "rgba(80,96,130,0.4)"); g.fillRect(x - len * 0.55, y - s * 0.09, len * 1.1, Math.max(1, s * 0.025));
  const stone = (cx: number, h: number, w: number) => {
    g.save(); g.translate(cx, y); g.rotate(lean);
    g.fillStyle = STONE(p); g.beginPath(); g.moveTo(-w / 2, 0); g.lineTo(-w / 2, -h * 0.68);
    if (pointed) { g.lineTo(0, -h * 1.05); g.lineTo(w / 2, -h * 0.68); } else { g.quadraticCurveTo(-w / 2, -h, 0, -h * 1.04); g.quadraticCurveTo(w / 2, -h, w / 2, -h * 0.68); }
    g.lineTo(w / 2, 0); g.closePath(); g.fill(); g.strokeStyle = INK(p, 0.55); g.lineWidth = Math.max(0.7, s * 0.03); g.stroke();
    g.fillStyle = STONE2(p); g.fillRect(w * 0.14, -h * 0.66, w * 0.34, h * 0.64);
    if (s > 16) { g.strokeStyle = INK(p, 0.35); g.lineWidth = Math.max(0.6, s * 0.015); g.beginPath(); g.moveTo(-w * 0.3, -h * 0.5); g.lineTo(w * 0.1, -h * 0.5); g.moveTo(-w * 0.3, -h * 0.38); g.lineTo(w * 0.05, -h * 0.38); g.stroke(); }
    g.restore();
  };
  stone(x - len * 0.45, s, s * 0.36); stone(x + len * 0.45, s * 0.7, s * 0.3);
}
/** kemboja (frangipani): squat gnarled candelabra branches, leaf rosettes at the tips, white flowers with yellow hearts */
function frangi(g: C2, p: Pal, x: number, y: number, s: number, sd: number) {
  const bark = K(p, "#6c604e", "#060a15"), leaf = K(p, "#4c5838", "#08111f"), leaf2 = K(p, "#66724a", "#0c172a");
  const tips: [number, number, number][] = [];
  const br = (x0: number, y0: number, ang: number, len: number, w: number, dep: number) => {
    const x1 = x0 + Math.sin(ang) * len, y1 = y0 - Math.cos(ang) * len;
    g.strokeStyle = bark; g.lineWidth = w; g.lineCap = "round"; g.beginPath(); g.moveTo(x0, y0);
    g.quadraticCurveTo((x0 + x1) / 2 + (hs(dep * 7 + len, sd) - 0.5) * len * 0.35, (y0 + y1) / 2, x1, y1); g.stroke();
    if (dep >= 3) { tips.push([x1, y1, ang]); return; }
    const n = 2 + (hs(x0 * 0.01 + dep, sd) > 0.55 ? 1 : 0);
    for (let k = 0; k < n; k++) br(x1, y1, ang + (k - (n - 1) / 2) * 0.62 + (hs(k + x1 * 0.01, sd) - 0.5) * 0.3, len * 0.74, w * 0.66, dep + 1);
  };
  br(x, y, (hs(sd, 9) - 0.5) * 0.2, s * 0.34, s * 0.085, 0);
  tips.forEach(([tx, ty, a], i) => {
    for (let k = 0; k < 7; k++) { const la = a + (k - 3) * 0.42 - Math.PI * 0.0, ll = s * (0.1 + 0.04 * hs(i * 7 + k, sd)); g.save(); g.translate(tx, ty); g.rotate(la); g.fillStyle = k % 2 ? leaf : leaf2; g.beginPath(); g.ellipse(0, -ll * 0.55, ll * 0.2, ll * 0.55, 0, 0, TAU); g.fill(); g.restore(); }
    for (let k = 0; k < 4; k++) { const fx = tx + (hs(i * 5 + k, sd + 1) - 0.5) * s * 0.12, fy = ty - s * 0.03 - hs(i * 5 + k, sd + 2) * s * 0.06; for (let q = 0; q < 5; q++) petal(g, p, fx, fy, s * 0.03, q * TAU / 5 + i); }
  });
}
function lampPost(g: C2, p: Pal, x: number, y: number, top: number) {
  g.strokeStyle = K(p, "#3a3630", "#03060d"); g.lineWidth = 7; g.beginPath(); g.moveTo(x, y); g.lineTo(x, top); g.quadraticCurveTo(x, top - 30, x + 34, top - 28); g.stroke();
  g.fillStyle = K(p, "#2e2a24", "#03060d"); g.beginPath(); g.moveTo(x + 22, top - 34); g.lineTo(x + 58, top - 32); g.lineTo(x + 52, top - 20); g.lineTo(x + 26, top - 22); g.closePath(); g.fill();
  g.fillStyle = K(p, "#fff4d8", "#ffd9a0"); g.beginPath(); g.ellipse(x + 40, top - 19, 13, 4, 0, 0, TAU); g.fill();
}
type Out = { x0: number; x1: number; y0: number; y1: number; hz: number; lamp: P2; tree: P2; treeS: number; rows: number; s0: number; seed: number };
/** the Pending cemetery at night: sky, tree line, lamp, rows of nisan in perspective, one kemboja tree */
function cemOutside(g: C2, p: Pal, o: Out) {
  vgrad(g, o.y0, o.hz + 12, [[0, K(p, "#3c404e", "#02050e")], [0.75, K(p, "#555866", "#0a1226")], [1, K(p, "#6c6c70", "#16203a")]], o.x0, o.x1);
  for (let i = 0; i < 70; i++) { g.fillStyle = K(p, "rgba(255,250,236,0.5)", "rgba(200,212,240,0.75)"); const s = hs(i, 3) > 0.9 ? 2.2 : 1.3; g.fillRect(o.x0 + hs(i, 1) * (o.x1 - o.x0), o.y0 + hs(i, 2) * (o.hz - o.y0) * 0.75, s, s); }
  g.fillStyle = K(p, "#3c403c", "#050a17"); g.beginPath(); g.moveTo(o.x0, o.hz + 4);
  for (let x = o.x0; x <= o.x1; x += 10) g.lineTo(x, o.hz - 18 - 22 * Math.abs(Math.sin(x * 0.013 + o.seed)) - 14 * Math.abs(Math.sin(x * 0.041 + o.seed * 2)));
  g.lineTo(o.x1, o.hz + 4); g.closePath(); g.fill();
  vgrad(g, o.hz, o.y1, [[0, K(p, "#5c5e4c", "#0b1222")], [1, K(p, "#44463a", "#070d1a")]], o.x0, o.x1);
  g.strokeStyle = K(p, "rgba(60,66,40,0.5)", "rgba(20,30,50,0.6)"); g.lineWidth = 1.2; g.beginPath();
  for (let i = 0; i < 260; i++) { const f = hs(i, 6), y = o.hz + 4 + Math.pow(f, 1.4) * (o.y1 - o.hz), x = o.x0 + hs(i, 7) * (o.x1 - o.x0), h = 3 + 10 * f; g.moveTo(x, y); g.lineTo(x + 1.5, y - h); }
  g.stroke();
  lampPost(g, p, o.lamp[0], o.hz + 26, o.lamp[1]);
  let treeDone = false;
  for (let r = 0; r < o.rows; r++) {
    const f = r / Math.max(1, o.rows - 1), y = o.hz + 8 + (o.y1 - o.hz - 6) * Math.pow(f, 1.45), s = o.s0 * (0.4 + 1.5 * f), step = s * 2.9;
    if (!treeDone && y > o.tree[1]) { frangi(g, p, o.tree[0], o.tree[1], o.treeS, o.seed); treeDone = true; }
    let i = 0;
    for (let x = o.x0 - step + hs(r, o.seed) * step; x < o.x1 + step; x += step * (0.6 + 1.1 * hs(i, r * 7 + o.seed)), i++) {
      const sd = r * 31 + i * 7 + o.seed, sk = hs(sd, 11);
      if (sk < 0.18) { // a low hedge / shrub between graves instead of a stone
        g.fillStyle = K(p, "#4a5236", "#08101e"); g.beginPath(); g.ellipse(x, y - s * 0.25, s * (0.7 + 0.6 * hs(sd, 12)), s * 0.35, 0, 0, TAU); g.fill(); continue; }
      nisan(g, p, x + (hs(sd, 13) - 0.5) * s * 0.6, y + (hs(sd, 14) - 0.5) * s * 0.35, s * (0.78 + 0.42 * hs(sd, 15)), sd);
    }
  }
  if (!treeDone) frangi(g, p, o.tree[0], o.tree[1], o.treeS, o.seed);
}
/** living layer outside the glass: mist, fireflies, moths at the lamp, petals falling, a bat crossing */
function cemLive(c: C2, p: Pal, t: number, o: Out, n = 1) {
  const m = mist(t), cr = cricketsOn(t);
  fogBand(c, p, o.hz + (o.y1 - o.hz) * 0.35, (o.y1 - o.hz) * 0.45, 0.5 * m, t, o.seed, o.x0, o.x1);
  fogBand(c, p, o.y1 - 10, 70, 0.4 * m, t * 1.3, o.seed + 3, o.x0, o.x1);
  glow(c, p, o.lamp[0] + 40, o.lamp[1] - 19, 150, "255,200,130", 0.45);
  for (let k = 0; k < 12 * n; k++) firefly(c, p, o.x0 + hs(k, 40) * (o.x1 - o.x0) + 30 * Math.sin(t * 0.3 + k), o.hz + 10 + hs(k, 41) * (o.y1 - o.hz) * 0.8 + 12 * Math.sin(t * 0.5 + k * 2), t, k, 0.4 + 0.6 * cr);
  for (let k = 0; k < 4; k++) { const a = t * (1.3 + 0.25 * k) + k * 1.7; moth(c, p, o.lamp[0] + 40 + Math.cos(a) * (26 + k * 9), o.lamp[1] - 12 + Math.sin(a * 1.4) * 16, 0.7, t, k); }
  for (let k = 0; k < 5; k++) { const q = (t * 0.07 + hs(k, 44)) % 1; petal(c, p, o.tree[0] + (hs(k, 45) - 0.5) * o.treeS * 0.7 + 30 * Math.sin(t * 0.6 + k), o.tree[1] - o.treeS * 0.55 + q * o.treeS * 0.6, o.treeS * 0.03, t * 0.8 + k, 1 - q); }
  const bq = ((t + o.seed) % 5.5) / 5.5; if (bq < 0.4) bat(c, p, lerp(o.x0 - 40, o.x1 + 40, bq / 0.4), o.y0 + (o.hz - o.y0) * (0.35 + 0.1 * Math.sin(bq * 20)), 14, t);
}
/** glass over a window: faint dust, a reflection streak, condensation beads along the bottom edge */
function glass(c: C2, p: Pal, pts: P2[], t: number, seed: number, a = 1) {
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const [x, y] of pts) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  c.save(); poly(c, pts); c.clip();
  const g = c.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0.3, "rgba(200,215,240,0)"); g.addColorStop(0.42, K(p, `rgba(255,252,240,${0.08 * a})`, `rgba(120,140,180,${0.07 * a})`)); g.addColorStop(0.5, "rgba(200,215,240,0)");
  c.fillStyle = g; c.fillRect(x0, y0, x1 - x0, y1 - y0);
  c.fillStyle = K(p, `rgba(255,250,236,${0.35 * a})`, `rgba(140,160,200,${0.3 * a})`);
  for (let i = 0; i < 46; i++) { const x = x0 + hs(i, seed) * (x1 - x0), y = y0 + hs(i, seed + 1) * (y1 - y0); c.fillRect(x, y, 1.6, 1.6); }
  for (let i = 0; i < 26; i++) { const x = x0 + hs(i, seed + 2) * (x1 - x0), y = y1 - 6 - hs(i, seed + 3) * 40, r = 1.5 + 2.5 * hs(i, seed + 4); c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
  // one bead slowly sliding down
  const q = ((t * 0.05 + hs(seed, 9)) % 1); c.beginPath(); c.arc(x0 + (x1 - x0) * 0.63, y0 + (y1 - y0) * (0.2 + 0.75 * q * q), 3, 0, TAU); c.fill();
  c.restore();
}

// ================================================================= car interior palette
const ROOF = (p: Pal) => K(p, "#8c8270", "#0a0f1b");
const TRIM = (p: Pal, k = 0) => K(p, ["#6c6456", "#5a5448", "#7a7262"][k % 3], ["#090d18", "#070a13", "#0b111e"][k % 3]);
const SEAT = (p: Pal, k = 0) => K(p, ["#7c6f5e", "#6a5e50", "#8a7c6a"][k % 3], ["#0c1222", "#0a0f1d", "#0f162a"][k % 3]);
const CHROME = (p: Pal) => K(p, "#ddd4bf", "#3c4c6a");
function perforation(g: C2, p: Pal, x0: number, x1: number, y0: number, y1: number, gap = 14) {
  g.fillStyle = INK(p, 0.18);
  for (let y = y0; y < y1; y += gap) for (let x = x0 + ((y / gap) % 2) * gap * 0.5; x < x1; x += gap) g.fillRect(x, y, 1.6, 1.6);
}
function stitch(g: C2, p: Pal, pts: P2[], a = 0.6) {
  g.save(); g.setLineDash([7, 6]); g.strokeStyle = cvl(p, a); g.lineWidth = 1.4; g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); g.stroke(); g.restore();
}

// ================================================================= driver (rig v4 via stanley: cap, plain tee) + head-turn trick
const lookDrv = (p: Pal): Look => ({ age: "adult", hairStyle: "cap", line: cvl(p, 0.95) });
const DRV_OPT = (t: number) => ({ t, act: "hike" as const, pack: false, headlamp: false, seed: 15 });
/** Ahsan seated. sx = head facing (1 = forward/right, -1 = turned to the back); between, the head is redrawn mirrored in place. */
function ahsan(c: C2, p: Pal, x: number, y: number, Hh: number, pose: SidePose, t: number, sx = 1): Joints {
  const fill = p.fig;
  if (sx > 0.999) return stanley(c, p, x, y, Hh, fill, pose, DRV_OPT(t));
  const look = lookDrv(p);
  const J0 = sideJoints(x, y, Hh, { idle: { t, seed: 15, amount: 0.85 }, lean: 0.12, head: 0.05, gripB: "fist", ...pose }, look);
  const size = J0.HS * 1.115, hc: P2 = [J0.head[0] + 0.05 * size, J0.head[1] - 0.12 * size], r = 0.8 * size;
  c.save(); c.beginPath(); c.rect(-4000, -4000, 9000, 9000); c.arc(hc[0], hc[1], r, 0, TAU, true); c.clip("evenodd");
  const J = stanley(c, p, x, y, Hh, fill, pose, DRV_OPT(t)); c.restore();
  { const nk = J.neck, hd = J.head; c.strokeStyle = fill; c.lineWidth = 0.42 * size; c.lineCap = "round"; c.beginPath(); c.moveTo(nk[0], nk[1] + 0.1 * size); c.lineTo(hd[0], hd[1] + 0.22 * size); c.stroke(); }
  c.save(); c.translate(J.head[0], J.head[1]); c.scale(sx, 1);
  drawHead(c, 0, 0, size, fill, look, { pitch: J.local.headPitch, blink: J.local.blink, gaze: J.local.gaze, age: "adult" });
  c.restore();
  return J;
}
/** the driver's own seat belt: from the B-pillar anchor over the far shoulder, across the chest to the near hip */
function beltOn(c: C2, p: Pal, J: Joints, anchor: P2) {
  const u = J.u, sh = J.sh, hip = J.hip, a: P2 = [sh[0] + 0.01 * u, sh[1] - 0.012 * u], b: P2 = [hip[0] + 0.07 * u, hip[1] - 0.02 * u];
  c.strokeStyle = K(p, "#2a2620", "#05080f"); c.lineWidth = 0.028 * u; c.lineCap = "butt"; c.beginPath(); c.moveTo(anchor[0], anchor[1]); c.lineTo(a[0], a[1]); c.quadraticCurveTo(sh[0] + 0.07 * u, (sh[1] + hip[1]) / 2, b[0], b[1]); c.stroke();
  c.save(); c.setLineDash([5, 5]); c.strokeStyle = cvl(p, 0.55); c.lineWidth = 1.2; c.beginPath(); c.moveTo(a[0] - 0.008 * u, a[1]); c.quadraticCurveTo(sh[0] + 0.062 * u, (sh[1] + hip[1]) / 2, b[0] - 0.008 * u, b[1]); c.stroke(); c.restore();
  c.lineCap = "round";
}

// =================================================================================================
// 1. TURN (19.43-22.57): inside the stopped car, side view from the passenger seat. [sampai] the car settles to a stop, keys and
//    the air freshener swing and calm; the cemetery lamp behind him through his window. At [toleh] (cut-in, half frame) close on his
//    head: he turns slowly toward the back. breathPhase drives his chest (held breath). Ends on a HARD CUT to the empty seat.
// =================================================================================================
const [TUA, TUB] = SHOT_RANGE("turn");
const T_SA = CUE("sampai"), T_TOc = CUE("toleh"), T_TO = snap(T_TOc);
const DRV = { x: 450, y: 1600, H: MED, sit: 0.25 * MED };
const WHEEL = { top: [792, 968] as P2, bot: [852, 1236] as P2 };
const TU_WIN: P2[] = [[150, 425], [820, 405], [965, 560], [965, 935], [150, 935]];
const TU_WS: P2[] = [[992, 470], [W + PAD + 40, 330], [W + PAD + 40, 975], [992, 962]];
const TU_RW: P2[] = [[-PAD - 40, 440], [58, 440], [58, 905], [-PAD - 40, 905]];
const TU_OUT: Out = { x0: -PAD - 60, x1: W + PAD + 60, y0: 330, y1: 990, hz: 770, lamp: [690, 520], tree: [250, 800], treeS: 420, rows: 6, s0: 26, seed: 3 };
const tuRock = (t: number) => { const q = t - T_SA; return q < -0.6 ? 0 : q < 0 ? -2 * (q + 0.6) / 0.6 : -2 * Math.exp(-q / 0.18) + 7 * Math.exp(-q / 0.4) * Math.sin(q * 8.5); };
const tuTurn = (t: number) => settle(t, T_TOc + 0.12, T_TOc + 1.45, 0, 1, 0.05);
const tuSx = (k: number) => { const cs = Math.cos(k * Math.PI * 0.94); return Math.sign(cs || 1) * (0.62 + 0.38 * Math.abs(cs)); };
const swingDecay = (t: number, amp: number, per: number) => { const q = t - T_SA; return q < 0 ? amp * 0.3 * Math.sin(t * TAU / per) : amp * (0.3 + 1.2 * Math.exp(-q / 0.9)) * Math.exp(-q / 2.4) * Math.sin(q * TAU / per + 0.3) + amp * 0.08 * Math.sin(t * 0.9); };
function tuPose(t: number): SidePose {
  const k = tuTurn(t), r = tuRock(t);
  return { dir: 1, sit: DRV.sit, lean: 0.03 + 0.006 * r - 0.08 * k, head: 0.07 - 0.12 * k + 0.004 * r, reachB: [WHEEL.top[0] + 8, WHEEL.top[1] + 34], reachF: [WHEEL.top[0] + 22, WHEEL.top[1] + 70],
    gripB: "fist", gripF: "fist", breath: breathPhase(t), idle: { t, seed: 15, amount: 0.22 * (1 - k) }, eye: 0, gaze: -0.1 * k };
}
const TU_J0 = sideJoints(DRV.x, DRV.y, DRV.H, { idle: { t: TUA, seed: 15, amount: 0.22 }, lean: 0.03, head: 0.07, sit: DRV.sit, dir: 1, reachB: [WHEEL.top[0] + 8, WHEEL.top[1] + 34], gripB: "fist" }, { age: "adult", hairStyle: "cap" });
const TU_HEAD: P2 = [TU_J0.head[0], TU_J0.head[1]];
function tuInterior(g: C2, p: Pal) {
  g.fillStyle = TRIM(p, 0); g.fillRect(-PAD, -PAD, W + 2 * PAD, H + 2 * PAD);
  vgrad(g, -PAD, 420, [[0, ROOF(p)], [1, K(p, "#766c5a", "#080d18")]]); perforation(g, p, -PAD, W + PAD, -PAD, 380);
  g.strokeStyle = INK(p, 0.5); g.lineWidth = 3; g.beginPath(); g.moveTo(-PAD, 392); g.quadraticCurveTo(540, 370, W + PAD, 300); g.stroke();
  // grab handle above the window
  g.fillStyle = TRIM(p, 1); g.beginPath(); g.roundRect(430, 352, 190, 26, 12); g.fill(); g.strokeStyle = INK(p, 0.6); g.lineWidth = 2; g.stroke();
  // window rubber + chrome trim
  poly(g, TU_WIN); g.strokeStyle = K(p, "#2a2620", "#03050b"); g.lineWidth = 26; g.stroke(); g.strokeStyle = CHROME(p); g.lineWidth = 2; g.stroke();
  // B-pillar (with the seat-belt anchor) and the rear door sliver
  g.fillStyle = TRIM(p, 1); g.fillRect(58, -PAD, 92, H + 2 * PAD); g.strokeStyle = INK(p, 0.5); g.lineWidth = 2; g.strokeRect(58, -PAD, 92, H + 2 * PAD);
  g.fillStyle = K(p, "#3a362e", "#04070e"); g.beginPath(); g.roundRect(84, 452, 40, 70, 8); g.fill(); g.fillStyle = CHROME(p); g.beginPath(); g.arc(104, 474, 6, 0, TAU); g.fill();
  poly(g, TU_RW); g.strokeStyle = K(p, "#2a2620", "#03050b"); g.lineWidth = 22; g.stroke();
  // door: top rail, panel, armrest, handle, switches, speaker, pocket with a bottle and a parking ticket
  vgrad(g, 935, 1000, [[0, TRIM(p, 2)], [1, TRIM(p, 0)]], 150, W + PAD);
  g.strokeStyle = cvl(p, 0.6); g.lineWidth = 2; g.beginPath(); g.moveTo(150, 948); g.lineTo(965, 948); g.stroke();
  hatch(g, p, () => { g.beginPath(); g.rect(150, 1300, 820, 700); }, 0.9, 11, 0.25);
  g.fillStyle = TRIM(p, 2); g.beginPath(); g.roundRect(160, 1188, 720, 64, 26); g.fill(); g.strokeStyle = INK(p, 0.6); g.lineWidth = 2.5; g.stroke();
  stitch(g, p, [[180, 1200], [860, 1200]]); stitch(g, p, [[180, 1240], [860, 1240]], 0.4);
  g.fillStyle = K(p, "#2a2620", "#04060c"); g.beginPath(); g.roundRect(600, 1180, 120, 20, 6); g.fill();
  for (let i = 0; i < 2; i++) { g.fillStyle = K(p, "#4a443a", "#0a0f1a"); g.beginPath(); g.roundRect(612 + i * 52, 1176, 40, 14, 4); g.fill(); }
  g.fillStyle = K(p, "#2a2620", "#04060c"); g.beginPath(); g.ellipse(760, 1090, 62, 24, 0, 0, TAU); g.fill(); g.fillStyle = CHROME(p); g.beginPath(); g.roundRect(716, 1082, 78, 13, 6); g.fill();
  for (let r = 0; r < 5; r++) { g.strokeStyle = INK(p, 0.5); g.lineWidth = 2; g.beginPath(); g.arc(330, 1560, 30 + r * 18, 0, TAU); g.stroke(); }
  g.fillStyle = INK(p, 0.4); for (let i = 0; i < 90; i++) { const a = hs(i, 7) * TAU, rr = Math.sqrt(hs(i, 8)) * 100; g.fillRect(330 + Math.cos(a) * rr, 1560 + Math.sin(a) * rr, 2.5, 2.5); }
  g.strokeStyle = INK(p, 0.6); g.lineWidth = 3; g.beginPath(); g.moveTo(170, 1680); g.quadraticCurveTo(560, 1660, 950, 1690); g.stroke();
  g.fillStyle = K(p, "#8a9aa0", "#16243a"); g.beginPath(); g.roundRect(560, 1560, 54, 130, 14); g.fill(); g.fillStyle = K(p, "#c8d4d4", "#2a3a56"); g.fillRect(560, 1586, 54, 30);
  g.fillStyle = K(p, "#efe6cf", "#26324c"); g.save(); g.translate(700, 1655); g.rotate(-0.2); g.fillRect(0, 0, 70, 44); g.fillStyle = INK(p, 0.4); for (let i = 0; i < 4; i++) g.fillRect(8, 8 + i * 9, 50 - i * 8, 2); g.restore();
  // driver's seat back + its own headrest (behind him)
  g.fillStyle = SEAT(p, 1); g.beginPath(); g.moveTo(312, 1340); g.quadraticCurveTo(286, 1100, 300, 905); g.quadraticCurveTo(318, 858, 380, 858); g.lineTo(450, 870); g.lineTo(480, 1330); g.closePath(); g.fill(); g.strokeStyle = INK(p, 0.6); g.lineWidth = 2.5; g.stroke();
  stitch(g, p, [[322, 1320], [306, 1100], [316, 910]]);
  g.strokeStyle = CHROME(p); g.lineWidth = 6; g.beginPath(); g.moveTo(326, 862); g.lineTo(326, 818); g.moveTo(362, 860); g.lineTo(362, 818); g.stroke();
  g.fillStyle = SEAT(p, 0); g.beginPath(); g.roundRect(286, 712, 112, 112, 26); g.fill(); g.strokeStyle = INK(p, 0.6); g.stroke(); stitch(g, p, [[300, 760], [384, 760]], 0.45);
  // A-pillar + dashboard + steering column
  g.fillStyle = TRIM(p, 1); poly(g, [[965, 560], [820, 405], [880, 380], [1000, 450], [992, 980], [965, 980]]); g.fill();
  g.fillStyle = TRIM(p, 1); g.beginPath(); g.moveTo(905, 1000); g.quadraticCurveTo(1000, 950, W + PAD + 40, 940); g.lineTo(W + PAD + 40, 1460); g.lineTo(930, 1460); g.closePath(); g.fill(); g.strokeStyle = INK(p, 0.6); g.lineWidth = 3; g.stroke();
  g.fillStyle = K(p, "#2c2822", "#04060c"); g.beginPath(); g.moveTo(940, 990); g.quadraticCurveTo(1010, 952, W + PAD, 950); g.lineTo(W + PAD, 990); g.quadraticCurveTo(1010, 995, 950, 1018); g.closePath(); g.fill();
  for (let i = 0; i < 5; i++) { g.strokeStyle = INK(p, 0.7); g.lineWidth = 4; g.beginPath(); g.moveTo(1010, 1060 + i * 14); g.lineTo(1080, 1056 + i * 14); g.stroke(); }
  g.strokeStyle = K(p, "#2c2822", "#04060c"); g.lineWidth = 46; g.beginPath(); g.moveTo(1010, 1190); g.lineTo(870, 1112); g.stroke();
  g.fillStyle = K(p, "#3a352d", "#060912"); g.beginPath(); g.ellipse(930, 1190, 30, 18, -0.5, 0, TAU); g.fill(); g.fillStyle = CHROME(p); g.beginPath(); g.arc(930, 1188, 7, 0, TAU); g.fill();
  g.fillStyle = TRIM(p, 1); g.beginPath(); g.moveTo(930, 1200); g.quadraticCurveTo(800, 1260, 690, 1380); g.lineTo(690, H + PAD); g.lineTo(W + PAD, H + PAD); g.lineTo(W + PAD, 1200); g.closePath(); g.fill(); g.strokeStyle = INK(p, 0.6); g.lineWidth = 3; g.stroke();
  hole(g, TU_WIN); hole(g, TU_WS); hole(g, TU_RW);
}
function steeringWheel(c: C2, p: Pal) {
  const [a, b] = [WHEEL.top, WHEEL.bot], mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, ang = Math.atan2(b[1] - a[1], b[0] - a[0]), len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  c.save(); c.translate(mx, my); c.rotate(ang);
  c.fillStyle = K(p, "#2a2620", "#03050b"); c.beginPath(); c.ellipse(0, 0, len / 2 + 14, 40, 0, 0, TAU); c.fill();
  c.fillStyle = K(p, "#4a443a", "#0a0f1a"); c.beginPath(); c.ellipse(0, -4, len / 2 - 6, 18, 0, 0, TAU); c.fill();
  c.strokeStyle = cvl(p, 0.7); c.lineWidth = 2; c.beginPath(); c.ellipse(0, 0, len / 2 + 10, 34, 0, Math.PI * 1.05, Math.PI * 1.95); c.stroke();
  for (let i = -6; i <= 6; i++) { c.strokeStyle = INK(p, 0.5); c.lineWidth = 1.2; c.beginPath(); c.moveTo(i * 18, -36); c.lineTo(i * 18 + 3, -28); c.stroke(); }
  c.restore();
}
function drawTurnBase(c: C2, p: Pal, t: number, L: LayerFn, close: boolean) {
  const r = tuRock(t), k = tuTurn(t);
  L(0.75); full(c, p, "tu:out", (g) => cemOutside(g, p, TU_OUT));
  cemLive(c, p, t, TU_OUT);
  L(1); c.translate(0, r);
  full(c, p, "tu:in", (g) => tuInterior(g, p));
  glass(c, p, TU_WIN, t, 11); glass(c, p, TU_WS, t, 12, 0.7);
  // mirror + air freshener (swings after the stop, then calms)
  { const mx = 1040, my = 470; c.fillStyle = K(p, "#2a2620", "#03050b"); c.fillRect(mx + 4, 390, 8, my - 390); c.beginPath(); c.roundRect(mx - 52, my - 10, 120, 46, 10); c.fill();
    c.fillStyle = K(p, "#3a3f4a", "#03050c"); c.beginPath(); c.roundRect(mx - 46, my - 4, 108, 34, 8); c.fill();
    const sw = swingDecay(t, 0.16, 1.5), ax = mx + 6, ay = my + 36, ex = ax + Math.sin(sw) * 110, ey = ay + Math.cos(sw) * 110;
    c.strokeStyle = K(p, "#efe6cf", "#26324c"); c.lineWidth = 1.5; c.beginPath(); c.moveTo(ax, ay); c.lineTo(ex, ey); c.stroke();
    c.save(); c.translate(ex, ey); c.rotate(sw * 1.3); c.fillStyle = K(p, "#7a8a50", "#0e1a26"); c.beginPath(); c.moveTo(0, 0); for (let i = 0; i < 4; i++) { c.lineTo(-14 - i * 6, 14 + i * 18); c.lineTo(-6 - i * 3, 14 + i * 18); } c.lineTo(-4, 90); c.lineTo(4, 90); for (let i = 3; i >= 0; i--) { c.lineTo(6 + i * 3, 14 + i * 18); c.lineTo(14 + i * 6, 14 + i * 18); } c.closePath(); c.fill(); c.restore(); }
  // phone on its mount (screen glow: "trip finished") at the windscreen foot
  { c.fillStyle = K(p, "#1a1814", "#020409"); c.save(); c.translate(1040, 800); c.rotate(-0.18); c.beginPath(); c.roundRect(-34, -64, 68, 128, 10); c.fill();
    c.fillStyle = lit(p) ? "#000" : "rgba(150,190,240,0.75)"; c.beginPath(); c.roundRect(-29, -58, 58, 116, 7); c.fill(); if (!lit(p)) { c.fillStyle = "rgba(240,248,255,0.9)"; c.fillRect(-20, -40, 40, 5); c.fillRect(-20, -28, 28, 4); c.fillStyle = "rgba(80,200,140,0.9)"; c.beginPath(); c.roundRect(-20, 30, 40, 14, 5); c.fill(); } c.restore();
    glow(c, p, 1040, 800, 120, "150,190,240", 0.3); }
  // dash glow, a tiny dashcam LED blinking, hazard tick
  glow(c, p, 1000, 1040, 200, "120,170,255", 0.25 + 0.03 * Math.sin(t * 2.1));
  if (Math.sin(t * TAU / 1.8) > 0.92) glow(c, p, 1000, 410, 12, "255,60,40", 0.9);
  steeringWheel(c, p);
  // keys + charm dangling from the ignition, swinging down after the stop
  { const ax = 930, ay = 1196, sw = swingDecay(t, 0.3, 1.1); c.strokeStyle = CHROME(p); c.lineWidth = 2.5; c.beginPath(); c.arc(ax, ay + 14, 10, 0, TAU); c.stroke();
    for (let i = 0; i < 3; i++) { const a2 = sw + (i - 1) * 0.25, ex = ax + Math.sin(a2) * (40 + i * 8), ey = ay + 20 + Math.cos(a2) * (40 + i * 8); c.strokeStyle = CHROME(p); c.lineWidth = i === 1 ? 6 : 4; c.beginPath(); c.moveTo(ax, ay + 22); c.lineTo(ex, ey); c.stroke(); }
    const ex = ax + Math.sin(sw * 1.2) * 70, ey = ay + 24 + Math.cos(sw * 1.2) * 70; c.fillStyle = K(p, "#b04030", "#2a1420"); c.beginPath(); c.arc(ex, ey, 9, 0, TAU); c.fill(); }
  const pose = tuPose(t), sx = close ? tuSx(k) : 1;
  const J = ahsan(c, p, DRV.x, DRV.y, DRV.H, pose, t, sx);
  beltOn(c, p, J, [J.sh[0] - 0.035 * J.u, J.sh[1] - 0.02 * J.u]);
  // dashboard light along his face and cap brim (cool rim), sweat bead on the temple in the close
  glow(c, p, J.head[0] + 90, J.head[1], 120, "120,170,255", 0.18);
  if (close) { const sz = J.HS * 1.115, q = clamp((t - T_TO) / 1.6); c.fillStyle = K(p, "rgba(255,250,236,0.85)", "rgba(170,195,235,0.7)"); c.beginPath(); c.ellipse(J.head[0] + sx * sz * 0.22, J.head[1] - sz * 0.18 + q * sz * 0.22, 2.4, 3.4, 0, 0, TAU); c.fill(); }
  // foreground: centre console, gear knob, handbrake (blurred, low)
  L(1.45); c.translate(0, r * 1.2);
  blurFg(c, 9, (g) => { g.fillStyle = K(p, "#2c2822", "#020409"); g.beginPath(); g.moveTo(-PAD, H + PAD); g.lineTo(-PAD, 1420); g.quadraticCurveTo(260, 1340, 600, 1370); g.quadraticCurveTo(880, 1390, W + PAD, 1350); g.lineTo(W + PAD, H + PAD); g.closePath(); g.fill();
    g.strokeStyle = cvl(p, 0.4); g.lineWidth = 3; g.beginPath(); g.moveTo(-PAD, 1440); g.quadraticCurveTo(260, 1362, 600, 1392); g.quadraticCurveTo(880, 1410, W + PAD, 1372); g.stroke();
    g.fillStyle = K(p, "#3a352d", "#04070e"); g.beginPath(); g.ellipse(700, 1300, 46, 40, 0, 0, TAU); g.fill(); g.fillRect(686, 1300, 28, 120);
    g.fillStyle = K(p, "#8a8070", "#121a2c"); for (let i = 0; i < 5; i++) g.fillRect(300 + i * 34, 1470, 22, 22); });
}
function drawTurn(c: C2, p: Pal, _u: number, t: number, L: LayerFn) { drawTurnBase(c, p, t, L, t >= T_TO); }
function turnLights(_u: number, t: number): Light[] {
  const r = tuRock(t), k = tuTurn(t);
  return [spot(TU_OUT.lamp[0] + 40, TU_OUT.lamp[1] - 10, 560, 0.55, SODIUM), spot(1000, 1060 + r, 480, 0.36, DASHB), spot(1040, 800 + r, 280, 0.3, PHONE),
    spot(TU_HEAD[0] + 110 - 150 * k, TU_HEAD[1] + r, 280, 0.28, DASHB), spot(540, 300, 900, 0.12, MOON)];
}
const turnCam = (_u: number, t: number): Cam => {
  if (t < T_TO) return { z: move(t, TUA, T_TO, 1.06, 1.13), cx: move(t, TUA, T_TO, 560, 580), cy: move(t, TUA, T_TO, 980, 960), rot: 0 };
  const k = tuTurn(t);
  return { z: move(t, T_TO, TUB, 1.78, 1.95), cx: TU_HEAD[0] + 40 - 90 * k, cy: TU_HEAD[1] + 70, rot: 0 };
};

// =================================================================================================
// 2. EMPTY (22.57-24.4): HARD CUT to the driver's view of the back seat: empty. A dent in the left cushion, old notes lying in it,
//    the seat belt hanging unfastened and swinging, the dome light flickering on (smooth, deterministic), mist and gravestones
//    beyond the rear window. Slow push-in to the dent; the POV breathes (breathPhase).
// =================================================================================================
const [EMA, EMB] = SHOT_RANGE("empty");
const E_KO = CUE("kosong"), E_ON = EMA + 0.22;
const domeI = (t: number) => {
  if (t < E_ON) return 0;
  const q = t - E_ON;
  const on = Math.max(win(q, 0.04, 0.12, 0.025) * 0.8, win(q, 0.24, 0.33, 0.03) * 0.55, win(q, 0.4, 0.46, 0.02) * 0.7, clamp((q - 0.52) / 0.12));
  return on * (0.97 + 0.03 * Math.sin(t * 7.1));
};
const EM_RW: P2[] = [[262, 345], [818, 345], [905, 640], [175, 640]];
const EM_LW: P2[] = [[-PAD - 40, 380], [118, 398], [146, 700], [-PAD - 40, 720]];
const EM_RWn: P2[] = [[962, 398], [W + PAD + 40, 380], [W + PAD + 40, 720], [934, 700]];
const EM_OUT: Out = { x0: -PAD - 60, x1: W + PAD + 60, y0: 300, y1: 720, hz: 540, lamp: [760, 420], tree: [330, 560], treeS: 300, rows: 5, s0: 20, seed: 7 };
const DENT = { x: 330, y: 1120 };
const BUCKLE = { x: 214, y: 980 };
function emInterior(g: C2, p: Pal) {
  g.fillStyle = TRIM(p, 0); g.fillRect(-PAD, -PAD, W + 2 * PAD, H + 2 * PAD);
  vgrad(g, -PAD, 350, [[0, ROOF(p)], [1, K(p, "#7a705e", "#080d18")]]); perforation(g, p, -PAD, W + PAD, -PAD, 330);
  // dome light housing
  g.fillStyle = K(p, "#5e574a", "#070b14"); g.beginPath(); g.roundRect(468, 222, 144, 56, 14); g.fill(); g.strokeStyle = INK(p, 0.6); g.lineWidth = 2; g.stroke();
  // C-pillars
  g.fillStyle = TRIM(p, 1); poly(g, [[118, 398], [262, 345], [175, 640], [146, 700]]); g.fill(); poly(g, [[962, 398], [818, 345], [905, 640], [934, 700]]); g.fill();
  for (const pts of [EM_RW, EM_LW, EM_RWn]) { poly(g, pts); g.strokeStyle = K(p, "#2a2620", "#03050b"); g.lineWidth = 18; g.stroke(); }
  // rear window defroster lines (thin) and the high brake light housing
  g.fillStyle = K(p, "#3a352d", "#05080f"); g.beginPath(); g.roundRect(470, 350, 140, 18, 6); g.fill();
  // parcel shelf with speakers and a tissue box
  g.fillStyle = TRIM(p, 2); poly(g, [[175, 640], [905, 640], [934, 702], [146, 702]]); g.fill(); g.strokeStyle = INK(p, 0.6); g.lineWidth = 2; g.stroke();
  for (const x of [262, 818]) { g.fillStyle = INK(p, 0.45); g.beginPath(); g.ellipse(x, 672, 50, 14, 0, 0, TAU); g.fill(); g.fillStyle = INK(p, 0.3); for (let i = 0; i < 24; i++) g.fillRect(x - 40 + (i % 8) * 10, 664 + Math.floor(i / 8) * 6, 2, 2); }
  g.fillStyle = K(p, "#b8ae98", "#1a2236"); g.beginPath(); g.roundRect(640, 610, 130, 44, 6); g.fill(); g.strokeStyle = INK(p, 0.5); g.stroke(); g.fillStyle = INK(p, 0.5); g.fillRect(670, 610, 70, 5);
  // rear seat back: three cushions
  const back = (x0: number, x1: number, top: number, k: number) => {
    g.fillStyle = SEAT(p, k); g.beginPath(); g.moveTo(x0, 1012); g.lineTo(x0 + 6, top + 30); g.quadraticCurveTo(x0 + 10, top, x0 + 40, top); g.lineTo(x1 - 40, top); g.quadraticCurveTo(x1 - 10, top, x1 - 6, top + 30); g.lineTo(x1, 1012); g.closePath(); g.fill();
    g.strokeStyle = INK(p, 0.65); g.lineWidth = 2.5; g.stroke();
    stitch(g, p, [[x0 + 26, top + 26], [x1 - 26, top + 26]], 0.5);
    for (let i = 1; i < 4; i++) { const x = lerp(x0, x1, i / 4); g.strokeStyle = INK(p, 0.35); g.lineWidth = 2; g.beginPath(); g.moveTo(x, top + 40); g.quadraticCurveTo(x + 4, (top + 1012) / 2, x, 1000); g.stroke(); stitch(g, p, [[x + 5, top + 44], [x + 7, 996]], 0.3); }
    hatch(g, p, () => { g.beginPath(); g.rect(x0, 900, x1 - x0, 112); }, 0.7, 9, 0.18);
  };
  back(168, 470, 706, 0); back(470, 612, 722, 1); back(612, 912, 706, 2);
  // the slight hollow in the left seat back where someone would lean (no figure: only the fabric)
  { const gr = g.createRadialGradient(330, 870, 10, 330, 870, 150); gr.addColorStop(0, INK(p, 0.22)); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(180, 720, 300, 290); }
  // seat cushion
  g.fillStyle = SEAT(p, 2); g.beginPath(); g.moveTo(150, 1012); g.lineTo(930, 1012); g.quadraticCurveTo(968, 1130, 958, 1252); g.quadraticCurveTo(540, 1290, 122, 1252); g.quadraticCurveTo(112, 1130, 150, 1012); g.closePath(); g.fill();
  g.strokeStyle = INK(p, 0.65); g.lineWidth = 2.5; g.stroke();
  g.strokeStyle = cvl(p, 0.45); g.lineWidth = 2; g.beginPath(); g.moveTo(130, 1238); g.quadraticCurveTo(540, 1274, 950, 1238); g.stroke();
  for (const x of [470, 612]) { g.strokeStyle = INK(p, 0.45); g.lineWidth = 2; g.beginPath(); g.moveTo(x, 1014); g.lineTo(x + (x - 540) * 0.12, 1262); g.stroke(); }
  hatch(g, p, () => { g.beginPath(); g.moveTo(122, 1200); g.quadraticCurveTo(540, 1250, 958, 1200); g.lineTo(958, 1260); g.lineTo(122, 1260); g.closePath(); }, -0.7, 8, 0.25);
  // the dent: hollow + creases radiating
  { const gr = g.createRadialGradient(DENT.x, DENT.y, 6, DENT.x, DENT.y, 150); gr.addColorStop(0, INK(p, 0.45)); gr.addColorStop(0.6, INK(p, 0.18)); gr.addColorStop(1, "rgba(0,0,0,0)");
    g.save(); g.translate(DENT.x, DENT.y); g.scale(1, 0.42); g.translate(-DENT.x, -DENT.y); g.fillStyle = gr; g.fillRect(DENT.x - 160, DENT.y - 160, 320, 320); g.restore();
    g.strokeStyle = INK(p, 0.4); g.lineWidth = 1.6; g.beginPath();
    for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU + 0.3, r0 = 50 + 10 * hs(i, 3), r1 = 110 + 30 * hs(i, 4); g.moveTo(DENT.x + Math.cos(a) * r0, DENT.y + Math.sin(a) * r0 * 0.42); g.quadraticCurveTo(DENT.x + Math.cos(a + 0.2) * (r0 + r1) / 2, DENT.y + Math.sin(a + 0.2) * (r0 + r1) / 2 * 0.42, DENT.x + Math.cos(a) * r1, DENT.y + Math.sin(a) * r1 * 0.42); }
    g.stroke();
    g.strokeStyle = cvl(p, 0.4); g.beginPath(); g.ellipse(DENT.x, DENT.y - 6, 120, 44, 0, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); }
  // buckle receivers between the cushions
  for (const x of [452, 628]) { g.fillStyle = K(p, "#2a2620", "#03050b"); g.beginPath(); g.roundRect(x - 13, 968, 26, 52, 6); g.fill(); g.fillStyle = K(p, "#b03a2a", "#2a1018"); g.fillRect(x - 7, 976, 14, 8); }
  // the left belt webbing, retracted along the pillar to the floor anchor (its tongue swings, drawn live)
  g.fillStyle = K(p, "#3a362e", "#05080f"); poly(g, [[176, 690], [204, 690], [BUCKLE.x + 6, BUCKLE.y - 30], [BUCKLE.x - 18, BUCKLE.y - 30]]); g.fill();
  poly(g, [[BUCKLE.x - 22, BUCKLE.y + 40], [BUCKLE.x + 2, BUCKLE.y + 40], [168, 1250], [146, 1250]]); g.fill();
  stitch(g, p, [[190, 700], [BUCKLE.x - 4, BUCKLE.y - 36]], 0.35);
  // rear doors: panels, handles, lock pins
  for (const sgn of [-1, 1]) {
    const xa = sgn < 0 ? -PAD - 40 : 934, xb = sgn < 0 ? 146 : W + PAD + 40;
    g.fillStyle = TRIM(p, 0); g.fillRect(xa, 700, xb - xa, 1000); g.strokeStyle = INK(p, 0.5); g.lineWidth = 2; g.beginPath(); g.moveTo(xa, 760); g.lineTo(xb, 760); g.stroke();
    const hx = sgn < 0 ? 70 : 1010; g.fillStyle = K(p, "#2a2620", "#04060c"); g.beginPath(); g.ellipse(hx, 900, 40, 18, 0, 0, TAU); g.fill(); g.fillStyle = CHROME(p); g.beginPath(); g.roundRect(hx - 30, 893, 60, 10, 5); g.fill();
    g.fillStyle = CHROME(p); g.fillRect(sgn < 0 ? 110 : 960, 712, 8, 20);
    g.fillStyle = TRIM(p, 2); g.beginPath(); g.roundRect(xa + 10, 1040, xb - xa - 20, 46, 18); g.fill();
  }
  // floor: footwell, mat ridges, centre hump, a parking ticket
  g.fillStyle = SEAT(p, 1); g.beginPath(); g.moveTo(122, 1252); g.quadraticCurveTo(540, 1290, 958, 1252); g.lineTo(950, 1330); g.quadraticCurveTo(540, 1362, 130, 1330); g.closePath(); g.fill(); g.strokeStyle = INK(p, 0.6); g.lineWidth = 2; g.stroke();
  g.fillStyle = K(p, "#3a352d", "#04070e"); g.beginPath(); g.moveTo(130, 1330); g.quadraticCurveTo(540, 1362, 950, 1330); g.lineTo(W + PAD, H + PAD); g.lineTo(-PAD, H + PAD); g.closePath(); g.fill();
  for (let i = 0; i < 10; i++) { g.strokeStyle = INK(p, 0.35); g.lineWidth = 2; g.beginPath(); g.moveTo(170 - i * 8, 1380 + i * 30); g.lineTo(440 - i * 4, 1380 + i * 30); g.moveTo(640 + i * 4, 1380 + i * 30); g.lineTo(910 + i * 8, 1380 + i * 30); g.stroke(); }
  g.fillStyle = TRIM(p, 1); g.beginPath(); g.moveTo(400, 1760); g.quadraticCurveTo(420, 1400, 540, 1390); g.quadraticCurveTo(660, 1400, 680, 1760); g.closePath(); g.fill(); g.strokeStyle = cvl(p, 0.3); g.lineWidth = 2; g.stroke();
  g.save(); g.translate(720, 1440); g.rotate(0.35); g.fillStyle = K(p, "#efe6cf", "#26324c"); g.fillRect(0, 0, 80, 46); g.fillStyle = INK(p, 0.4); for (let i = 0; i < 4; i++) g.fillRect(8, 9 + i * 9, 56 - i * 9, 2); g.restore();
  hole(g, EM_RW); hole(g, EM_LW); hole(g, EM_RWn);
}
// ---- old banknotes (abstract patterns, no portraits) + 5-sen coins: cached sprites
const NOTE_W = 420, NOTE_H = 228;
function paintNote(g: C2, p: Pal, kind: 1 | 2) {
  const w = NOTE_W, h = NOTE_H;
  const base = kind === 1 ? K(p, "#86a2c6", "#1a2a4c") : K(p, "#a88ec2", "#2a1f46");
  const deep = kind === 1 ? K(p, "#33507e", "#0c1830") : K(p, "#5e4082", "#170f2e");
  const pale = kind === 1 ? K(p, "#d0dcea", "#2c4064") : K(p, "#e0d2ea", "#3c3060");
  g.save(); g.beginPath(); g.moveTo(6, 2); g.lineTo(w - 4, 4); g.lineTo(w - 2, h - 6); g.lineTo(w - 10, h - 2); g.lineTo(3, h - 3); g.lineTo(2, 10); g.closePath(); g.clip();
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  // guilloche waves
  g.strokeStyle = pale; g.lineWidth = 1; g.globalAlpha = 0.55;
  for (let k = 0; k < 22; k++) { g.beginPath(); for (let x = 0; x <= w; x += 6) { const y = h * 0.08 + k * h * 0.04 + 5 * Math.sin(x * 0.045 + k * 0.7) + 3 * Math.sin(x * 0.11 - k); x ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
  g.globalAlpha = 1;
  // frame
  g.strokeStyle = deep; g.lineWidth = 3; g.strokeRect(12, 12, w - 24, h - 24); g.lineWidth = 1; g.strokeRect(18, 18, w - 36, h - 36);
  // blank watermark oval (left) + abstract rosette (right) + geometric flower (centre)
  g.fillStyle = pale; g.globalAlpha = 0.4; g.beginPath(); g.ellipse(w * 0.2, h * 0.52, h * 0.24, h * 0.3, 0, 0, TAU); g.fill(); g.globalAlpha = 1;
  g.strokeStyle = deep; g.globalAlpha = 0.65; g.lineWidth = 1;
  for (let k = 0; k < 18; k++) { g.beginPath(); g.ellipse(w * 0.74, h * 0.5, h * 0.3, h * 0.11, (k * Math.PI) / 18, 0, TAU); g.stroke(); }
  g.globalAlpha = 0.8; for (let k = 0; k < 8; k++) { const a = (k * TAU) / 8; g.beginPath(); g.ellipse(w * 0.47 + Math.cos(a) * 18, h * 0.5 + Math.sin(a) * 18, 16, 7, a, 0, TAU); g.stroke(); }
  g.beginPath(); g.arc(w * 0.47, h * 0.5, 6, 0, TAU); g.stroke(); g.globalAlpha = 1;
  // numerals + words (no institution name), red serial
  const num = String(kind), word = kind === 1 ? "SATU RINGGIT" : "DUA RINGGIT";
  txt(g, num, 34, 46, 46, deep, 800, "left"); txt(g, num, w - 34, h - 44, 46, deep, 800, "right");
  txt(g, word, w * 0.47, h - 34, 15, deep, 700, "center", 3);
  txt(g, kind === 1 ? "AK 4071952" : "BR 2280416", w - 40, 34, 13, K(p, "#a02a20", "#5a1a1a"), 700, "right", 1);
  // age: yellowed patches, stains, folds, worn edges
  for (let i = 0; i < 6; i++) { const x = hs(i, kind * 5) * w, y = hs(i, kind * 5 + 1) * h, r = 30 + 50 * hs(i, kind * 5 + 2); const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, K(p, "rgba(196,164,104,0.32)", "rgba(60,50,30,0.25)")); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
  g.strokeStyle = K(p, "rgba(255,250,236,0.55)", "rgba(140,160,200,0.35)"); g.lineWidth = 2; g.beginPath(); g.moveTo(w * 0.5, 0); g.lineTo(w * 0.51, h); g.stroke();
  g.strokeStyle = INK(p, 0.35); g.lineWidth = 2; g.beginPath(); g.moveTo(w * 0.5 + 3, 0); g.lineTo(w * 0.51 + 3, h); g.moveTo(0, h * 0.46); g.lineTo(w * 0.48, h * 0.47); g.stroke();
  g.strokeStyle = INK(p, 0.25); g.lineWidth = 1; g.beginPath(); for (let i = 0; i < 14; i++) { const x = hs(i, kind + 20) * w, y = hs(i, kind + 21) * h; g.moveTo(x, y); g.lineTo(x + 14 * (hs(i, 22) - 0.5), y + 10 * (hs(i, 23) - 0.5)); } g.stroke();
  g.restore();
  g.strokeStyle = INK(p, 0.6); g.lineWidth = 1.5; g.beginPath(); g.moveTo(6, 2); g.lineTo(w - 4, 4); g.lineTo(w - 2, h - 6); g.lineTo(w - 10, h - 2); g.lineTo(3, h - 3); g.lineTo(2, 10); g.closePath(); g.stroke();
}
const noteSpr = (p: Pal, kind: 1 | 2) => sprite(p, "note" + kind, NOTE_W, NOTE_H, 2, (g) => paintNote(g, p, kind));
const COIN_R = 30;
function paintCoin(g: C2, p: Pal) {
  const r = COIN_R, c0 = r + 2;
  g.fillStyle = K(p, "#cfc9ba", "#36425c"); g.beginPath(); g.arc(c0, c0, r, 0, TAU); g.fill();
  g.strokeStyle = K(p, "#8a8476", "#1a2236"); g.lineWidth = 2.5; g.stroke(); g.lineWidth = 1; g.beginPath(); g.arc(c0, c0, r - 5, 0, TAU); g.stroke();
  g.fillStyle = K(p, "#8a8476", "#1a2236"); for (let i = 0; i < 24; i++) { const a = (i * TAU) / 24; g.fillRect(c0 + Math.cos(a) * (r - 8) - 1, c0 + Math.sin(a) * (r - 8) - 1, 2, 2); }
  txt(g, "5", c0, c0 - 2, 24, K(p, "#6a6458", "#121a2c"), 800, "center"); txt(g, "SEN", c0, c0 + 15, 7, K(p, "#6a6458", "#121a2c"), 700, "center", 1);
  for (let i = 0; i < 10; i++) { g.fillStyle = K(p, "rgba(70,60,40,0.3)", "rgba(0,0,0,0.3)"); g.beginPath(); g.arc(c0 + (hs(i, 60) - 0.5) * r * 1.4, c0 + (hs(i, 61) - 0.5) * r * 1.4, 1 + 3 * hs(i, 62), 0, TAU); g.fill(); }
}
const coinSpr = (p: Pal) => sprite(p, "coin", 2 * COIN_R + 4, 2 * COIN_R + 4, 3, (g) => paintCoin(g, p));
function drawNote(c: C2, p: Pal, kind: 1 | 2, x: number, y: number, s: number, ang: number, t: number, seed: number, curl = 1) {
  c.save(); c.translate(x, y); c.rotate(ang); const w = NOTE_W * s, h = NOTE_H * s;
  c.fillStyle = lit(p) ? "rgba(40,24,12,0.35)" : "rgba(0,0,0,0.45)"; c.fillRect(-w / 2 + 4 * s, -h / 2 + 6 * s, w, h);
  c.drawImage(noteSpr(p, kind), -w / 2, -h / 2, w, h);
  // one corner lifts and settles in the air from the open door
  const lift = curl * (0.5 + 0.5 * Math.sin(t * 1.3 + seed * 2)) * (0.6 + 0.4 * gust(t + seed)), cs = 46 * s * lift;
  if (cs > 1) { c.fillStyle = kind === 1 ? K(p, "#a8bcd6", "#22345a") : K(p, "#c4b0d6", "#33285a"); c.beginPath(); c.moveTo(w / 2, h / 2 - cs); c.lineTo(w / 2 - cs * 0.9, h / 2 - cs * 0.15); c.lineTo(w / 2 - cs, h / 2); c.closePath(); c.fill(); c.strokeStyle = INK(p, 0.4); c.lineWidth = 1; c.stroke(); }
  c.restore();
}
function drawCoin(c: C2, p: Pal, x: number, y: number, s: number, glint: number, t: number, seed: number) {
  const r = COIN_R * s; c.fillStyle = lit(p) ? "rgba(40,24,12,0.35)" : "rgba(0,0,0,0.5)"; c.beginPath(); c.ellipse(x + 3 * s, y + 4 * s, r, r, 0, 0, TAU); c.fill();
  c.drawImage(coinSpr(p), x - r - 2 * s, y - r - 2 * s, 2 * r + 4 * s, 2 * r + 4 * s);
  if (glint > 0.02) { const a = t * 0.6 + seed, gx = x + Math.cos(a) * r * 0.45, gy = y - Math.abs(Math.sin(a)) * r * 0.45; glow(c, p, gx, gy, 16 * s, "255,250,236", 0.9 * glint);
    if (!lit(p)) { c.strokeStyle = `rgba(255,252,240,${0.7 * glint})`; c.lineWidth = 1.2; c.beginPath(); c.moveTo(gx - 8 * s, gy); c.lineTo(gx + 8 * s, gy); c.moveTo(gx, gy - 8 * s); c.lineTo(gx, gy + 8 * s); c.stroke(); } }
}
function drawEmpty(c: C2, p: Pal, _u: number, t: number, L: LayerFn) {
  const d = domeI(t), br = Math.sin(breathPhase(t));
  L(0.75); full(c, p, "em:out", (g) => cemOutside(g, p, EM_OUT));
  cemLive(c, p, t, EM_OUT);
  L(1); c.translate(0, -4 * br);
  full(c, p, "em:in", (g) => emInterior(g, p));
  glass(c, p, EM_RW, t, 21); glass(c, p, EM_LW, t, 22, 0.6); glass(c, p, EM_RWn, t, 23, 0.6);
  // dome light reflection on the rear glass (a soft blob of light, nothing else)
  glow(c, p, 540, 420, 90, "255,226,176", 0.25 * d);
  // dome lens: dark -> flickering -> on
  c.fillStyle = d > 0.05 ? K(p, "#fff6dc", `rgba(255,232,186,${0.35 + 0.65 * d})`) : K(p, "#8a8270", "#141a26"); c.beginPath(); c.roundRect(486, 234, 108, 32, 10); c.fill();
  glow(c, p, 540, 250, 320, "255,220,170", 0.55 * d);
  // the old notes and coins in the dent (small from here)
  drawNote(c, p, 1, DENT.x - 30, DENT.y - 6, 0.3, -0.35, t, 1, 0.6); drawNote(c, p, 2, DENT.x + 34, DENT.y + 6, 0.3, 0.22, t, 2, 0.6); drawNote(c, p, 1, DENT.x + 6, DENT.y - 18, 0.29, 0.05, t, 3, 0.4);
  for (let i = 0; i < 4; i++) drawCoin(c, p, DENT.x - 50 + i * 30, DENT.y + 32 + (i % 2) * 8, 0.3, d * 0.6, t, i);
  // tissue corner stirring, belt tongue swinging on its strap
  { c.fillStyle = K(p, "#fbf6ea", "#2c3854"); const f = 0.5 + 0.5 * Math.sin(t * 2.1); c.beginPath(); c.moveTo(690, 612); c.quadraticCurveTo(700 + 8 * f, 584, 716 + 10 * f, 578); c.quadraticCurveTo(718, 600, 730, 612); c.closePath(); c.fill(); }
  { const sw = 0.12 * Math.sin(t * TAU / 1.6) * (0.6 + 0.4 * gust(t)), ax = BUCKLE.x - 6, ay = BUCKLE.y - 34, ex = ax + Math.sin(sw) * 70, ey = ay + Math.cos(sw) * 70;
    c.strokeStyle = K(p, "#3a362e", "#05080f"); c.lineWidth = 24; c.lineCap = "butt"; c.beginPath(); c.moveTo(ax, ay); c.lineTo(ex, ey); c.stroke(); c.lineCap = "round";
    c.save(); c.translate(ex, ey); c.rotate(-sw); c.fillStyle = CHROME(p); c.beginPath(); c.roundRect(-16, -4, 32, 48, 6); c.fill(); c.fillStyle = K(p, "#2a2620", "#03050b"); c.fillRect(-9, 20, 18, 16); c.restore();
    glow(c, p, ex, ey + 18, 30, "255,240,210", 0.5 * d); }
  // moths at the dome light once it is on, dust in its light (engine), a drip line on the rear glass
  for (let k = 0; k < 3; k++) { const a = t * (1.6 + 0.3 * k) + k * 2; if (d > 0.3) moth(c, p, 540 + Math.cos(a) * (70 + k * 22), 262 + Math.sin(a * 1.3) * 26 + 20, 0.9, t, k); }
  // foreground: the two front seat backs and the console between them (driver's POV)
  L(1.6); c.translate(0, -7 * br);
  blurFg(c, 12, (g) => { g.fillStyle = K(p, "#4a443a", "#03050b");
    g.beginPath(); g.moveTo(-PAD, H + PAD); g.lineTo(-PAD, 520); g.quadraticCurveTo(60, 500, 96, 640); g.quadraticCurveTo(126, 1100, 80, H + PAD); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(W + PAD, H + PAD); g.lineTo(W + PAD, 520); g.quadraticCurveTo(1020, 500, 984, 640); g.quadraticCurveTo(954, 1100, 1000, H + PAD); g.closePath(); g.fill();
    g.fillStyle = K(p, "#3a352d", "#020409"); g.beginPath(); g.roundRect(250, 1660, 580, 600, 30); g.fill(); g.strokeStyle = cvl(p, 0.35); g.lineWidth = 3; g.beginPath(); g.moveTo(280, 1690); g.lineTo(800, 1690); g.stroke();
    g.strokeStyle = cvl(p, 0.5); g.lineWidth = 3; g.beginPath(); g.moveTo(92, 660); g.quadraticCurveTo(118, 1100, 76, 1900); g.moveTo(988, 660); g.quadraticCurveTo(962, 1100, 1004, 1900); g.stroke(); });
}
function emptyLights(_u: number, t: number): Light[] {
  const d = domeI(t);
  return [spot(540, 290, 1050, 0.85 * d, DOME), spot(DENT.x, DENT.y - 20, 300, 0.35 * d, DOME), spot(EM_OUT.lamp[0] + 40, EM_OUT.lamp[1] - 10, 360, 0.5, SODIUM), spot(540, 470, 600, 0.14, MOON)];
}
const emptyCam = (_u: number, t: number): Cam => {
  const k = move(t, EMA + 0.1, EMB + 0.4, 0, 1), k2 = move(t, E_KO - 0.1, EMB, 0, 1);
  return { z: 1.06 + 0.1 * k + 0.16 * k2, cx: lerp(540, 450, k) - 40 * k2, cy: lerp(960, 1050, k) + 50 * k2 + 5 * Math.sin(breathPhase(t)), rot: 0.004 * Math.sin(breathPhase(t) * 0.5) };
};

// =================================================================================================
// 3. MONEY (24.4-29.8): top-down on the back seat: old RM1 (blue) and RM2 (purple) notes, abstract patterns only, and 5-sen coins.
//    Wide at first in the dome light; at [duit] (cut, half frame) closer; the phone torch (light only, from off frame) finds the RM1
//    notes at [satu2], the RM2 notes at [dua], the coins at [syiling]; the camera follows each in an eased drift.
// =================================================================================================
const [MOA, MOB] = SHOT_RANGE("money");
const M_DU = snap(CUE("duit")), M_DUc = CUE("duit"), M_S1 = CUE("satu2"), M_S2 = CUE("dua"), M_SY = CUE("syiling");
const MCEN: P2 = [540, 850], RM1: P2 = [350, 700], RM2: P2 = [720, 820], COINS: P2 = [500, 1010];
const NOTES: { k: 1 | 2; x: number; y: number; a: number }[] = [
  { k: 1, x: 320, y: 660, a: -0.25 }, { k: 1, x: 392, y: 742, a: 0.08 }, { k: 2, x: 742, y: 782, a: 0.36 }, { k: 2, x: 700, y: 852, a: -0.06 },
];
const COIN_P: P2[] = [[384, 1004], [456, 1036], [536, 992], [612, 1030]];
function moSeat(g: C2, p: Pal) {
  g.fillStyle = SEAT(p, 2); g.fillRect(-PAD, -PAD, W + 2 * PAD, H + 2 * PAD);
  // fabric weave
  g.strokeStyle = INK(p, 0.1); g.lineWidth = 1; g.beginPath();
  for (let x = -PAD; x < W + PAD; x += 6) { g.moveTo(x, -PAD); g.lineTo(x + 3, H + PAD); }
  for (let y = -PAD; y < H + PAD; y += 6) { g.moveTo(-PAD, y); g.lineTo(W + PAD, y + 2); }
  g.stroke();
  g.strokeStyle = cvl(p, 0.18); g.lineWidth = 1; g.beginPath(); for (let i = 0; i < 900; i++) { const x = hs(i, 70) * (W + 2 * PAD) - PAD, y = hs(i, 71) * (H + 2 * PAD) - PAD; g.moveTo(x, y); g.lineTo(x + 3, y + 1); } g.stroke();
  // section seams with piping and stitches, the crease into the seat back at the top with a buckle receiver
  for (const x of [140, 940]) { g.strokeStyle = INK(p, 0.6); g.lineWidth = 6; g.beginPath(); g.moveTo(x, -PAD); g.lineTo(x + 6, H + PAD); g.stroke(); g.strokeStyle = cvl(p, 0.45); g.lineWidth = 2; g.beginPath(); g.moveTo(x + 5, -PAD); g.lineTo(x + 11, H + PAD); g.stroke(); stitch(g, p, [[x - 14, -PAD], [x - 8, H + PAD]], 0.45); stitch(g, p, [[x + 22, -PAD], [x + 28, H + PAD]], 0.45); }
  vgrad(g, -PAD, 330, [[0, INK(p, 0.85)], [0.7, INK(p, 0.4)], [1, "rgba(0,0,0,0)"]], -PAD, W + PAD);
  g.fillStyle = K(p, "#2a2620", "#03050b"); g.beginPath(); g.roundRect(800, 200, 70, 120, 12); g.fill(); g.fillStyle = K(p, "#b03a2a", "#2a1018"); g.fillRect(816, 286, 38, 18);
  // the dent: soft hollow + creases radiating from it
  const gr = g.createRadialGradient(MCEN[0], MCEN[1], 30, MCEN[0], MCEN[1], 520); gr.addColorStop(0, INK(p, 0.3)); gr.addColorStop(0.55, INK(p, 0.12)); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(-PAD, -PAD, W + 2 * PAD, H + 2 * PAD);
  g.strokeStyle = INK(p, 0.32); g.lineWidth = 2.4; g.beginPath();
  for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU + 0.2, r0 = 280 + 40 * hs(i, 72), r1 = 520 + 120 * hs(i, 73); g.moveTo(MCEN[0] + Math.cos(a) * r0, MCEN[1] + Math.sin(a) * r0); g.quadraticCurveTo(MCEN[0] + Math.cos(a + 0.15) * (r0 + r1) / 2, MCEN[1] + Math.sin(a + 0.15) * (r0 + r1) / 2, MCEN[0] + Math.cos(a) * r1, MCEN[1] + Math.sin(a) * r1); }
  g.stroke();
  g.strokeStyle = cvl(p, 0.3); g.lineWidth = 2; g.beginPath(); for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU + 0.25, r0 = 300 + 40 * hs(i, 72), r1 = 500 + 120 * hs(i, 73); g.moveTo(MCEN[0] + Math.cos(a) * r0, MCEN[1] + Math.sin(a) * r0 - 4); g.lineTo(MCEN[0] + Math.cos(a) * r1, MCEN[1] + Math.sin(a) * r1 - 4); } g.stroke();
  // grains of earth and sand (from outside), lint, a loose thread, a small stain
  for (let i = 0; i < 140; i++) { const a = hs(i, 74) * TAU, r = 120 + 420 * hs(i, 75); g.fillStyle = hs(i, 76) > 0.5 ? K(p, "rgba(120,90,60,0.7)", "rgba(40,36,40,0.8)") : K(p, "rgba(230,220,196,0.6)", "rgba(90,104,130,0.5)"); g.fillRect(MCEN[0] + Math.cos(a) * r, MCEN[1] + Math.sin(a) * r * 0.9, 2 + 2 * hs(i, 77), 2 + 2 * hs(i, 78)); }
  g.strokeStyle = K(p, "rgba(240,232,210,0.6)", "rgba(110,124,150,0.5)"); g.lineWidth = 1.2; g.beginPath(); g.moveTo(240, 1180); g.bezierCurveTo(280, 1150, 300, 1210, 350, 1190); g.stroke();
  { const sg = g.createRadialGradient(880, 1250, 0, 880, 1250, 70); sg.addColorStop(0, INK(p, 0.2)); sg.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = sg; g.fillRect(800, 1170, 160, 160); }
}
const moTgt = (t: number): P2 => {
  const k1 = move(t, M_S1 - 0.3, M_S1 + 0.45, 0, 1), k2 = move(t, M_S2 - 0.3, M_S2 + 0.45, 0, 1), k3 = move(t, M_SY - 0.3, M_SY + 0.5, 0, 1);
  const h = (a: number, b: number, c: number, d: number) => lerp(lerp(lerp(a, b, k1), c, k2), d, k3);
  const hunt = 1 - k1, wob = 70 * hunt * Math.sin(t * 1.7);
  return [h(MCEN[0], RM1[0], RM2[0], COINS[0]) + wob, h(MCEN[1] + 60, RM1[1], RM2[1], COINS[1]) + 0.5 * wob * Math.cos(t * 1.3)];
};
const moTorch = (t: number) => move(t, M_DUc - 0.15, M_DUc + 0.45, 0, 1);
const moFocus = (t: number, q: P2, r = 230) => moTorch(t) * clamp(1 - Math.hypot(moTgt(t)[0] - q[0], moTgt(t)[1] - q[1]) / r);
function drawMoney(c: C2, p: Pal, _u: number, t: number, L: LayerFn) {
  L(0.92); full(c, p, "mo:seat", (g) => moSeat(g, p));
  // faint haze drifting between the fabric and the money
  for (let k = 0; k < 5; k++) { const x = 540 + 420 * Math.sin(t * 0.11 + k * 1.9), y = 900 + 380 * Math.sin(t * 0.08 + k * 2.6), r = 260 + 60 * k; const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, K(p, "rgba(240,226,200,0.07)", "rgba(90,100,130,0.06)")); g.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); }
  L(1);
  NOTES.forEach((n, i) => drawNote(c, p, n.k, n.x, n.y, 1, n.a, t, i + 4));
  COIN_P.forEach(([x, y], i) => drawCoin(c, p, x, y, 1, moFocus(t, COINS, 260), t, i));
  // a tiny ant crossing the fabric, lint fibres stirring
  { const q = ((t - MOA) * 0.035) % 1; const ax = lerp(190, 900, q), ay = 1240 - 60 * Math.sin(q * 5); c.fillStyle = K(p, "#1a1210", "#04060c"); c.beginPath(); c.ellipse(ax, ay, 4, 2, 0.2, 0, TAU); c.ellipse(ax + 6, ay + 1, 3, 2, 0.2, 0, TAU); c.ellipse(ax - 6, ay - 1, 3.5, 2.2, 0.2, 0, TAU); c.fill(); }
  for (let k = 0; k < 6; k++) { const x = 200 + hs(k, 80) * 700, y = 520 + hs(k, 81) * 700, a = 0.5 * Math.sin(t * 0.9 + k); c.strokeStyle = K(p, "rgba(240,232,210,0.5)", "rgba(110,124,150,0.45)"); c.lineWidth = 1; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 6, y - 4 + 3 * a, x + 12, y + 2 * a); c.stroke(); }
  // torch hot-spot sheen on whatever it lands on (dark pass)
  const tg = moTgt(t), ti = moTorch(t); glow(c, p, tg[0], tg[1], 200, "255,240,210", 0.18 * ti);
  // foreground: the seat-belt webbing across the lower-left corner + the buckle, blurred
  L(1.55);
  blurFg(c, 10, (g) => { g.fillStyle = K(p, "#3a362e", "#03050b"); poly(g, [[-PAD, 1380], [-PAD, 1500], [420, H + PAD], [560, H + PAD]]); g.fill();
    g.fillStyle = CHROME(p); g.save(); g.translate(250, 1640); g.rotate(0.75); g.beginPath(); g.roundRect(-30, -50, 60, 100, 10); g.fill(); g.restore(); });
}
function moneyLights(_u: number, t: number): Light[] {
  const tg = moTgt(t), ti = moTorch(t);
  return [spot(540, 260, 1300, 0.42, DOME), cone([1220, 1780], tg, 240, 0.85 * ti, TORCH, 0.55), spot(tg[0], tg[1], 280, 0.55 * ti, TORCH)];
}
const moneyCam = (_u: number, t: number): Cam => {
  if (t < M_DU) return { z: move(t, MOA, M_DU, 1.05, 1.1), cx: 540, cy: move(t, MOA, M_DU, 900, 880), rot: 0 };
  const k1 = move(t, M_S1 - 0.3, M_S1 + 0.6, 0, 1), k2 = move(t, M_S2 - 0.3, M_S2 + 0.6, 0, 1), k3 = move(t, M_SY - 0.3, M_SY + 0.7, 0, 1);
  const h = (a: number, b: number, c: number, d: number) => lerp(lerp(lerp(a, b, k1), c, k2), d, k3);
  return { z: h(1.22, 1.42, 1.42, 1.62) + 0.04 * move(t, M_SY + 0.7, MOB, 0, 1), cx: h(540, RM1[0] + 40, RM2[0] - 30, COINS[0]), cy: h(860, RM1[1] + 40, RM2[1] + 20, COINS[1] - 10), rot: h(0, -0.02, 0.015, 0) };
};

// =================================================================================================
// 4. SCENT (29.8-32.65): the cabin from the front: the dashboard and the windscreen, kemboja in lamplight outside, a single
//    frangipani petal on the dashboard, the air freshener hanging still, a faint warm haze drifting through the dome light.
//    At [wangi] the haze warms and thickens; the camera eases toward the petal.
// =================================================================================================
const [SCA, SCB] = SHOT_RANGE("scent");
const S_WA = CUE("wangi");
const SC_WS: P2[] = [[60, 330], [1020, 330], [1060, 1000], [20, 1000]];
const SC_OUT: Out = { x0: -PAD - 60, x1: W + PAD + 60, y0: 300, y1: 1010, hz: 800, lamp: [150, 450], tree: [640, 900], treeS: 620, rows: 5, s0: 30, seed: 11 };
const PETAL: P2 = [470, 1040];
function scInterior(g: C2, p: Pal) {
  g.fillStyle = TRIM(p, 0); g.fillRect(-PAD, -PAD, W + 2 * PAD, H + 2 * PAD);
  vgrad(g, -PAD, 335, [[0, ROOF(p)], [1, K(p, "#766c5a", "#080d18")]]); perforation(g, p, -PAD, W + PAD, -PAD, 300);
  // sun visors folded up
  for (const x of [120, 640]) { g.fillStyle = TRIM(p, 2); g.beginPath(); g.roundRect(x, 262, 320, 62, 16); g.fill(); g.strokeStyle = INK(p, 0.55); g.lineWidth = 2; g.stroke(); stitch(g, p, [[x + 16, 276], [x + 304, 276]], 0.4); }
  g.fillStyle = K(p, "#efe6cf", "#26324c"); g.save(); g.translate(700, 290); g.rotate(-0.05); g.fillRect(0, 0, 80, 26); g.fillStyle = INK(p, 0.4); g.fillRect(8, 8, 50, 2); g.fillRect(8, 15, 36, 2); g.restore(); // a parking ticket tucked into the visor
  // A-pillars
  g.fillStyle = TRIM(p, 1); poly(g, [[-PAD - 40, 300], [60, 330], [20, 1000], [-PAD - 40, 1040]]); g.fill(); poly(g, [[W + PAD + 40, 300], [1020, 330], [1060, 1000], [W + PAD + 40, 1040]]); g.fill();
  poly(g, SC_WS); g.strokeStyle = K(p, "#2a2620", "#03050b"); g.lineWidth = 20; g.stroke();
  // dashboard top (sloping), defrost grille, vents, glovebox line, hazard button housing, phone mount
  g.fillStyle = TRIM(p, 2); g.beginPath(); g.moveTo(-PAD, 1040); g.quadraticCurveTo(540, 975, W + PAD, 1040); g.lineTo(W + PAD, 1210); g.quadraticCurveTo(540, 1160, -PAD, 1210); g.closePath(); g.fill(); g.strokeStyle = INK(p, 0.55); g.lineWidth = 2.5; g.stroke();
  for (let i = 0; i < 40; i++) { g.strokeStyle = INK(p, 0.45); g.lineWidth = 3; const x = 200 + i * 17; g.beginPath(); g.moveTo(x, 1006 + Math.abs(x - 540) * 0.05); g.lineTo(x + 8, 1006 + Math.abs(x - 540) * 0.05); g.stroke(); }
  hatch(g, p, () => { g.beginPath(); g.moveTo(-PAD, 1120); g.quadraticCurveTo(540, 1090, W + PAD, 1120); g.lineTo(W + PAD, 1210); g.quadraticCurveTo(540, 1160, -PAD, 1210); g.closePath(); }, 0.6, 10, 0.2);
  vgrad(g, 1200, H + PAD, [[0, TRIM(p, 1)], [1, TRIM(p, 0)]]);
  for (const x of [170, 910]) { g.fillStyle = K(p, "#2a2620", "#04060c"); g.beginPath(); g.roundRect(x - 70, 1290, 140, 80, 20); g.fill(); for (let i = 0; i < 5; i++) { g.strokeStyle = TRIM(p, 2); g.lineWidth = 4; g.beginPath(); g.moveTo(x - 58, 1302 + i * 14); g.lineTo(x + 58, 1302 + i * 14); g.stroke(); } }
  g.strokeStyle = INK(p, 0.5); g.lineWidth = 2; g.beginPath(); g.moveTo(80, 1480); g.quadraticCurveTo(300, 1460, 520, 1480); g.stroke();
  g.fillStyle = K(p, "#2a2620", "#04060c"); g.beginPath(); g.roundRect(500, 1290, 80, 40, 8); g.fill();
  // phone mount (phone face down-ish, dark) and a coin tray with coins
  g.fillStyle = K(p, "#2a2620", "#04060c"); g.fillRect(860, 1000, 16, 60); g.beginPath(); g.roundRect(820, 900, 110, 110, 14); g.fill();
  g.fillStyle = TRIM(p, 1); g.beginPath(); g.roundRect(640, 1420, 220, 60, 12); g.fill(); for (let i = 0; i < 5; i++) { g.fillStyle = CHROME(p); g.beginPath(); g.arc(670 + i * 38, 1450 + (i % 2) * 6, 12, 0, TAU); g.fill(); }
  hole(g, SC_WS);
}
function drawScent(c: C2, p: Pal, _u: number, t: number, L: LayerFn) {
  const wv = move(t, S_WA - 0.4, S_WA + 1.0, 0, 1);
  L(0.75); full(c, p, "sc:out", (g) => cemOutside(g, p, SC_OUT));
  cemLive(c, p, t, SC_OUT, 1.3);
  L(1); full(c, p, "sc:in", (g) => scInterior(g, p));
  glass(c, p, SC_WS, t, 31, 0.9);
  // wiper resting along the windscreen foot
  c.strokeStyle = K(p, "#2a2620", "#03050b"); c.lineWidth = 7; c.beginPath(); c.moveTo(150, 985); c.lineTo(700, 960); c.stroke(); c.lineWidth = 3; c.beginPath(); c.moveTo(150, 975); c.lineTo(720, 950); c.stroke();
  // rear-view mirror: only the dark empty rear window in it
  { const mx = 860, my = 560; c.fillStyle = K(p, "#2a2620", "#03050b"); c.fillRect(mx - 4, 330, 10, my - 330); c.beginPath(); c.roundRect(mx - 120, my - 8, 240, 74, 16); c.fill();
    c.fillStyle = K(p, "#2a2e38", "#020409"); c.beginPath(); c.roundRect(mx - 110, my, 220, 58, 12); c.fill();
    c.fillStyle = K(p, "#4a4e58", "#0a1224"); c.beginPath(); c.moveTo(mx - 70, my + 10); c.lineTo(mx + 70, my + 10); c.lineTo(mx + 86, my + 34); c.lineTo(mx - 86, my + 34); c.closePath(); c.fill();
    glow(c, p, mx - 40, my + 22, 30, "160,180,220", 0.15); }
  // air freshener hanging under the mirror, almost still (a small turn on its string)
  { const ax = 852, ay = 626, sw = 0.05 * Math.sin(t * 0.9) + 0.03 * Math.sin(t * 2.3), tw = Math.cos(t * 0.6), ex = ax + Math.sin(sw) * 90, ey = ay + 90;
    c.strokeStyle = K(p, "#efe6cf", "#26324c"); c.lineWidth = 1.5; c.beginPath(); c.moveTo(ax, ay); c.lineTo(ex, ey); c.stroke();
    c.save(); c.translate(ex, ey); c.scale(0.4 + 0.6 * Math.abs(tw), 1); c.fillStyle = K(p, "#7a8a50", "#0e1a26"); c.beginPath(); c.moveTo(0, 0); for (let i = 0; i < 4; i++) { c.lineTo(-16 - i * 7, 16 + i * 20); c.lineTo(-7 - i * 3, 16 + i * 20); } c.lineTo(-4, 100); c.lineTo(4, 100); for (let i = 3; i >= 0; i--) { c.lineTo(7 + i * 3, 16 + i * 20); c.lineTo(16 + i * 7, 16 + i * 20); } c.closePath(); c.fill(); c.restore(); }
  // the phone on its mount: "trip finished", dim
  c.save(); c.translate(875, 955); c.fillStyle = K(p, "#1a1814", "#020409"); c.beginPath(); c.roundRect(-46, -86, 92, 172, 12); c.fill();
  c.fillStyle = lit(p) ? "#000" : "rgba(120,160,215,0.55)"; c.beginPath(); c.roundRect(-40, -79, 80, 158, 9); c.fill();
  if (!lit(p)) { c.fillStyle = "rgba(240,248,255,0.85)"; c.fillRect(-30, -58, 60, 6); c.fillRect(-30, -44, 42, 5); c.fillStyle = "rgba(90,200,150,0.85)"; c.beginPath(); c.arc(0, 10, 16, 0, TAU); c.fill(); c.strokeStyle = "rgba(255,255,255,0.95)"; c.lineWidth = 3; c.beginPath(); c.moveTo(-7, 10); c.lineTo(-1, 16); c.lineTo(9, 3); c.stroke(); }
  c.restore(); glow(c, p, 875, 955, 110, "130,170,225", 0.22);
  // hazard button ticking amber
  { const hz = Math.pow(Math.max(0, Math.sin(t * TAU / 0.9)), 2); c.fillStyle = K(p, "#d0603a", hz > 0.3 ? "#ff8a3a" : "#3a1a10"); poly(c, [[540, 1296], [556, 1322], [524, 1322]]); c.fill(); glow(c, p, 540, 1312, 40, "255,140,60", 0.6 * hz); }
  // the single kemboja petal on the dashboard: trembles in the vent air
  { const tr = 0.04 * Math.sin(t * 3.1) + 0.03 * Math.sin(t * 5.3); petal(c, p, PETAL[0], PETAL[1], 64, -0.25 + tr, 1); c.fillStyle = lit(p) ? "rgba(40,24,12,0.25)" : "rgba(0,0,0,0.35)"; c.beginPath(); c.ellipse(PETAL[0] + 36, PETAL[1] + 14, 36, 6, -0.2, 0, TAU); c.fill(); petal(c, p, PETAL[0], PETAL[1], 64, -0.25 + tr, 1); }
  glow(c, p, PETAL[0] + 30, PETAL[1] - 4, 90, "255,236,200", 0.18 + 0.22 * wv);
  // the warm haze (fragrance): soft blobs drifting slowly through the dome light, thicker after [wangi]
  L(1.2);
  for (let k = 0; k < 11; k++) {
    const x = 540 + 460 * Math.sin(t * (0.09 + 0.02 * k) + k * 1.7), y = 360 + k * 70 + 60 * Math.sin(t * 0.13 + k * 2.3), r = 200 + 70 * hs(k, 90);
    const a = (0.06 + 0.1 * wv) * (0.7 + 0.3 * Math.sin(t * 0.4 + k));
    const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, K(p, `rgba(255,230,196,${a * 1.6})`, `rgba(150,110,80,${a})`)); g.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  // fine motes catching the dome light
  for (let k = 0; k < 40; k++) { const q = (hs(k, 91) + t * 0.02 * (0.5 + hs(k, 92))) % 1; c.fillStyle = K(p, "rgba(255,244,220,0.6)", `rgba(255,220,170,${0.35 + 0.25 * wv})`); c.beginPath(); c.arc(200 + hs(k, 93) * 680 + 20 * Math.sin(t * 0.5 + k), 260 + q * 800, 1.6, 0, TAU); c.fill(); }
  // foreground: blurred edge of the passenger seat / door at the left, steering wheel rim at the right bottom
  L(1.6); blurFg(c, 12, (g) => { g.fillStyle = K(p, "#3a352d", "#020409"); g.beginPath(); g.moveTo(-PAD, H + PAD); g.lineTo(-PAD, 1250); g.quadraticCurveTo(40, 1300, 60, H + PAD); g.closePath(); g.fill();
    g.strokeStyle = K(p, "#2a2620", "#020409"); g.lineWidth = 60; g.beginPath(); g.arc(1180, 1780, 320, Math.PI * 1.05, Math.PI * 1.55); g.stroke(); });
}
function scentLights(_u: number, t: number): Light[] {
  const wv = move(t, S_WA - 0.4, S_WA + 1.0, 0, 1);
  return [spot(540, 160, 900, 0.5, DOME), spot(SC_OUT.lamp[0] + 40, SC_OUT.lamp[1] - 10, 520, 0.55, SODIUM), spot(540, 760, 720, 0.16 + 0.26 * wv, FRAG),
    spot(PETAL[0] + 30, PETAL[1], 220, 0.3 + 0.25 * wv, WARM), spot(875, 955, 220, 0.25, PHONE), spot(640, 600, 500, 0.15, MOON)];
}
const scentCam = (_u: number, t: number): Cam => {
  const k = move(t, S_WA - 0.2, SCB + 0.3, 0, 1);
  return { z: move(t, SCA, S_WA, 1.06, 1.1) + 0.24 * k, cx: lerp(540, PETAL[0] + 40, k), cy: lerp(900, PETAL[1] - 110, k), rot: 0 };
};

// =================================================================================================
// 5. VIRAL (32.65-37.82): later, at home at night: Ahsan on a plastic chair, phone glow on his face. At [gambar] (cut, half frame)
//    close on the phone in his hands: his post with photos of the seat and the money, reaction counters climbing; at [percaya] the
//    post scrolls to the comments splitting PERCAYA vs RAGU (no readable usernames, no app brand); at [ragu] the post greys out (deleted).
// =================================================================================================
const [VIA, VIB] = SHOT_RANGE("viral");
const V_GA = snap(CUE("gambar")), V_GAc = CUE("gambar"), V_PE = CUE("percaya"), V_RA = CUE("ragu");
const VH = { x: 380, y: 1340, H: ADULT, sit: 0.26 * ADULT };
function viHome(g: C2, p: Pal) {
  vgrad(g, -PAD, H + PAD, [[0, K(p, "#b8ac92", "#0b101c")], [0.6, K(p, "#a89c82", "#0a0f1a")], [1, K(p, "#8a8070", "#070b14")]]);
  // ceiling line, skirting, floor tiles
  g.strokeStyle = INK(p, 0.5); g.lineWidth = 3; g.beginPath(); g.moveTo(-PAD, 260); g.lineTo(W + PAD, 260); g.stroke();
  g.fillStyle = K(p, "#8e8472", "#080c16"); g.fillRect(-PAD, 1330, W + 2 * PAD, H); g.strokeStyle = INK(p, 0.35); g.lineWidth = 1.5; g.beginPath();
  for (let i = 0; i < 9; i++) { const y = 1330 + Math.pow(i / 8, 1.6) * 600; g.moveTo(-PAD, y); g.lineTo(W + PAD, y); }
  for (let i = -8; i <= 8; i++) { g.moveTo(540 + i * 90, 1330); g.lineTo(540 + i * 300, H + PAD); } g.stroke();
  g.fillStyle = K(p, "#6c6252", "#060a12"); g.fillRect(-PAD, 1300, W + 2 * PAD, 30);
  // window with grille (night street outside: lamp, his parked car, houses, wires)
  const wx0 = 620, wx1 = 1000, wy0 = 430, wy1 = 980;
  g.save(); g.beginPath(); g.rect(wx0, wy0, wx1 - wx0, wy1 - wy0); g.clip();
  vgrad(g, wy0, wy1, [[0, K(p, "#3c404e", "#03060f")], [1, K(p, "#5a5a5c", "#101a30")]], wx0, wx1);
  g.fillStyle = K(p, "#3a3c40", "#050a16"); for (let i = 0; i < 4; i++) { const hx = wx0 - 30 + i * 120; g.beginPath(); g.moveTo(hx, 860); g.lineTo(hx + 50, 800); g.lineTo(hx + 100, 860); g.lineTo(hx + 100, 900); g.lineTo(hx, 900); g.closePath(); g.fill(); g.fillStyle = K(p, "#e8d8a8", "#c8a060"); g.fillRect(hx + 40, 840, 14, 14); g.fillStyle = K(p, "#3a3c40", "#050a16"); }
  g.strokeStyle = K(p, "#2a2a2a", "#03060d"); g.lineWidth = 1.5; g.beginPath(); g.moveTo(wx0, 560); g.quadraticCurveTo(810, 600, wx1, 550); g.moveTo(wx0, 590); g.quadraticCurveTo(810, 630, wx1, 585); g.stroke();
  lampPost(g, p, 920, 960, 600);
  g.fillStyle = K(p, "#4a4a42", "#0a1020"); g.fillRect(wx0, 900, wx1 - wx0, 80);
  kereta(g, p, 800, 958, 230, K(p, "#3a3a3a", "#04070e"), { t: 0, dir: -1, headlight: 0, door: 0 });
  g.restore();
  g.strokeStyle = K(p, "#5a5040", "#060a12"); g.lineWidth = 16; g.strokeRect(wx0, wy0, wx1 - wx0, wy1 - wy0);
  g.lineWidth = 5; g.beginPath(); for (let i = 1; i < 4; i++) { g.moveTo(wx0 + i * (wx1 - wx0) / 4, wy0); g.lineTo(wx0 + i * (wx1 - wx0) / 4, wy1); } for (let i = 1; i < 5; i++) { g.moveTo(wx0, wy0 + i * (wy1 - wy0) / 5); g.lineTo(wx1, wy0 + i * (wy1 - wy0) / 5); } g.stroke();
  // wall clock (about 1:10), calendar sheet (blank grid), a framed picture of a pattern, a light switch
  g.fillStyle = K(p, "#efe6cf", "#1a2236"); g.beginPath(); g.arc(200, 520, 56, 0, TAU); g.fill(); g.strokeStyle = INK(p, 0.7); g.lineWidth = 4; g.stroke();
  for (let i = 0; i < 12; i++) { const a = (i * TAU) / 12; g.fillStyle = INK(p, 0.7); g.fillRect(200 + Math.cos(a) * 46 - 2, 520 + Math.sin(a) * 46 - 2, 4, 4); }
  g.strokeStyle = INK(p, 0.85); g.lineWidth = 5; g.beginPath(); g.moveTo(200, 520); g.lineTo(200 + Math.cos(-Math.PI / 2 + TAU * (1.15 / 12)) * 28, 520 + Math.sin(-Math.PI / 2 + TAU * (1.15 / 12)) * 28); g.moveTo(200, 520); g.lineTo(200 + Math.cos(-Math.PI / 2 + TAU * (10 / 60)) * 40, 520 + Math.sin(-Math.PI / 2 + TAU * (10 / 60)) * 40); g.stroke();
  g.fillStyle = K(p, "#efe6cf", "#1a2236"); g.fillRect(360, 470, 130, 170); g.strokeStyle = INK(p, 0.4); g.lineWidth = 1; g.beginPath(); for (let i = 0; i < 6; i++) { g.moveTo(370, 530 + i * 18); g.lineTo(480, 530 + i * 18); } for (let i = 0; i < 7; i++) { g.moveTo(372 + i * 18, 530); g.lineTo(372 + i * 18, 620); } g.stroke(); g.fillStyle = K(p, "#a03a2a", "#3a1418"); g.fillRect(360, 470, 130, 40);
  g.fillStyle = K(p, "#e8dec6", "#141c2e"); g.fillRect(70, 760, 46, 70); g.fillStyle = INK(p, 0.6); g.fillRect(86, 780, 14, 26);
  // table, plastic chair, a cup of kopi (steam drawn live)
  g.fillStyle = K(p, "#8a6c4a", "#0e1424"); g.fillRect(560, 1130, 420, 24); g.fillRect(580, 1154, 18, 200); g.fillRect(940, 1154, 18, 200);
  g.fillStyle = K(p, "#efe6cf", "#26324c"); g.beginPath(); g.moveTo(700, 1080); g.lineTo(752, 1080); g.lineTo(746, 1130); g.lineTo(706, 1130); g.closePath(); g.fill(); g.strokeStyle = INK(p, 0.6); g.lineWidth = 2; g.stroke(); g.beginPath(); g.arc(756, 1100, 12, -1.2, 1.2); g.stroke();
  g.fillStyle = K(p, "#5a7a8a", "#0c1a2a"); g.beginPath(); g.roundRect(VH.x - 110, VH.y - VH.sit - 12, 170, 26, 8); g.fill(); g.fillRect(VH.x - 104, VH.y - VH.sit, 12, VH.sit); g.fillRect(VH.x + 42, VH.y - VH.sit, 12, VH.sit); g.fillRect(VH.x - 120, VH.y - VH.sit - 200, 18, 200);
}
function drawViralHome(c: C2, p: Pal, t: number, L: LayerFn) {
  L(0.9); full(c, p, "vi:home", (g) => viHome(g, p));
  // ceiling fan turning (blades in perspective), curtains breathing, a cicak on the wall, steam, moth at the window
  { const cx = 540, cy = 300; c.fillStyle = K(p, "#3a352d", "#04070e"); c.fillRect(cx - 4, 260, 8, 30); c.beginPath(); c.ellipse(cx, cy, 26, 10, 0, 0, TAU); c.fill();
    for (let i = 0; i < 3; i++) { const a = t * 5.2 + (i * TAU) / 3, ex = cx + Math.cos(a) * 190, ey = cy + Math.sin(a) * 26; c.strokeStyle = K(p, "#4a443a", "#060a12"); c.lineWidth = 20 - 8 * Math.abs(Math.sin(a)); c.beginPath(); c.moveTo(cx, cy); c.lineTo(ex, ey); c.stroke(); } }
  for (const [x0, sg] of [[600, -1], [1020, 1]] as [number, number][]) { c.fillStyle = K(p, "#9a6a5a", "#140e1c"); c.beginPath(); c.moveTo(x0, 410); for (let y = 410; y <= 1010; y += 30) c.lineTo(x0 + sg * (36 + 10 * Math.sin(y * 0.03 + t * 0.8)), y); c.lineTo(x0, 1010); c.closePath(); c.fill(); }
  { const q = (t * 0.05) % 1, x = 180 + 60 * q, y = 840 - 30 * Math.sin(q * 6); c.fillStyle = K(p, "#6a5a44", "#0c1220"); c.beginPath(); c.ellipse(x, y, 14, 5, -0.3, 0, TAU); c.fill(); c.lineWidth = 2; c.strokeStyle = c.fillStyle as string; c.beginPath(); c.moveTo(x - 12, y + 4); c.quadraticCurveTo(x - 26, y + 10, x - 34, y + 4 + 3 * Math.sin(t * 2)); c.moveTo(x - 6, y - 3); c.lineTo(x - 10, y - 10); c.moveTo(x + 6, y + 2); c.lineTo(x + 10, y + 9); c.stroke(); }
  for (let k = 0; k < 3; k++) { const q = (t * 0.3 + k / 3) % 1; c.strokeStyle = K(p, `rgba(255,250,236,${0.5 * (1 - q)})`, `rgba(140,160,200,${0.4 * (1 - q)})`); c.lineWidth = 2; c.beginPath(); c.moveTo(726 + 6 * Math.sin(q * 6 + k), 1078 - q * 90); c.quadraticCurveTo(720 + 10 * Math.sin(q * 5 + k), 1060 - q * 90, 728, 1040 - q * 90); c.stroke(); }
  moth(c, p, 700 + 30 * Math.sin(t * 1.4), 520 + 20 * Math.cos(t * 1.9), 0.9, t, 1);
  glow(c, p, 960, 581, 120, "255,200,130", 0.4);
  L(1);
  const pose: SidePose = { dir: 1, sit: VH.sit, lean: 0.2, head: 0.36, reachB: [VH.x + 0.21 * VH.H, VH.y - 0.5 * VH.H + 2 * Math.sin(t * 1.1)], holdAngB: 2.35, gripB: "phone", torchOn: 1,
    reachF: [VH.x + 0.17 * VH.H, VH.y - 0.4 * VH.H], gripF: "relaxed", idle: { t, seed: 16, amount: 0.4 } };
  const J = stanley(c, p, VH.x, VH.y, VH.H, p.fig, pose, DRV_OPT(t));
  glow(c, p, J.head[0] + 40, J.head[1] + 10, 90, "170,205,255", 0.35);
}
// ---- the phone close: geometry, his post, hands
const PH = { cx: 540, cy: 960, w: 500, h: 1000 };
function phoneT(t: number) { return { x: PH.cx + 5 * Math.sin(t * 0.7), y: PH.cy + 6 * Math.sin(t * 1.1) + 3 * Math.sin(breathPhase(t) * 0.7), a: 0.025 * Math.sin(t * 0.5) - 0.02 }; }
const fmtK = (n: number) => (n >= 1000 ? (n / 1000).toFixed(n >= 10000 ? 0 : 1) + "K" : String(Math.round(n)));
/** his post (screen space, origin = screen top-left; dark pass only) */
function postUI(c: C2, w: number, h: number, t: number) {
  const scroll = move(t, V_PE - 0.25, V_PE + 0.55, 0, 250), del = move(t, V_RA - 0.05, V_RA + 0.45, 0, 1);
  const grow = clamp((t - V_GAc) / 4);
  c.fillStyle = "#f4f4f6"; c.fillRect(0, 0, w, h);
  c.save(); c.translate(0, -scroll);
  // post header: blank avatar, name bar (no readable username), time
  c.fillStyle = "#b8bcc6"; c.beginPath(); c.arc(44, 128, 24, 0, TAU); c.fill(); c.fillStyle = "#d6d9e0"; c.beginPath(); c.arc(44, 120, 9, 0, TAU); c.fill(); c.beginPath(); c.ellipse(44, 142, 15, 9, 0, Math.PI, TAU); c.fill();
  c.fillStyle = "#3a3d46"; c.beginPath(); c.roundRect(80, 114, 150, 13, 6); c.fill(); txt(c, "2 j · Kuching", 80, 144, 15, "#8a8e98", 500);
  c.fillStyle = "#c8ccd4"; c.beginPath(); c.roundRect(40, 176, w - 80, 11, 5); c.fill(); c.beginPath(); c.roundRect(40, 196, w * 0.55, 11, 5); c.fill();
  // two photos: the back seat with the notes in the dent (flash-lit), and the notes + coins close
  const ph = (x: number, y: number, pw: number, phh: number, close: boolean) => {
    c.save(); c.beginPath(); c.roundRect(x, y, pw, phh, 8); c.clip();
    const bg = c.createRadialGradient(x + pw / 2, y + phh * 0.55, 10, x + pw / 2, y + phh / 2, phh * 0.8); bg.addColorStop(0, close ? "#7a6e60" : "#5a5248"); bg.addColorStop(1, "#141210"); c.fillStyle = bg; c.fillRect(x, y, pw, phh);
    if (!close) { c.fillStyle = "#3a342e"; c.fillRect(x, y, pw, phh * 0.45); c.strokeStyle = "#221e1a"; c.lineWidth = 3; c.beginPath(); c.moveTo(x + pw * 0.38, y); c.lineTo(x + pw * 0.38, y + phh * 0.45); c.moveTo(x + pw * 0.62, y); c.lineTo(x + pw * 0.62, y + phh * 0.45); c.moveTo(x, y + phh * 0.45); c.lineTo(x + pw, y + phh * 0.47); c.stroke(); }
    const nb = (nx: number, ny: number, s: number, a: number, col: string) => { c.save(); c.translate(nx, ny); c.rotate(a); c.fillStyle = col; c.fillRect(-60 * s, -32 * s, 120 * s, 64 * s); c.strokeStyle = "rgba(255,255,255,0.35)"; c.lineWidth = 1; c.strokeRect(-52 * s, -25 * s, 104 * s, 50 * s); c.restore(); };
    const s = close ? 0.9 : 0.4, cx = x + pw * (close ? 0.5 : 0.4), cy = y + phh * (close ? 0.45 : 0.68);
    nb(cx - 30 * s, cy - 20 * s, s, -0.3, "#6e8cb8"); nb(cx + 20 * s, cy + 6 * s, s, 0.25, "#8e72ae"); nb(cx - 4 * s, cy - 6 * s, s, 0.05, "#7a96c0");
    c.fillStyle = "#c8c4b8"; for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(cx - 40 * s + i * 28 * s, cy + 70 * s, 11 * s, 0, TAU); c.fill(); }
    const fl = c.createRadialGradient(x + pw * 0.5, y + phh * 0.5, 0, x + pw * 0.5, y + phh * 0.5, pw * 0.6); fl.addColorStop(0, "rgba(255,255,240,0.18)"); fl.addColorStop(1, "rgba(0,0,0,0.35)"); c.fillStyle = fl; c.fillRect(x, y, pw, phh);
    c.restore();
  };
  const pw = (w - 52) / 2, phY = 226, phH = 300, show = clamp((t - V_GAc + 0.1) / 0.35);
  c.globalAlpha = show; ph(20, phY, pw, phH, false); ph(32 + pw, phY, pw, phH, true); c.globalAlpha = 1;
  // counters climbing
  const likes = 600 + 15400 * Math.pow(grow, 1.4), comm = likes * 0.21, share = likes * 0.37, iy = phY + phH + 36, pulse = 1 + 0.15 * Math.max(0, Math.sin(t * 3.4));
  const heart = (hx: number, hy: number, r0: number) => { c.beginPath(); c.moveTo(hx, hy + r0 * 0.9); c.bezierCurveTo(hx - r0 * 1.6, hy - r0 * 0.2, hx - r0 * 0.7, hy - r0 * 1.3, hx, hy - r0 * 0.45); c.bezierCurveTo(hx + r0 * 0.7, hy - r0 * 1.3, hx + r0 * 1.6, hy - r0 * 0.2, hx, hy + r0 * 0.9); c.fill(); };
  c.fillStyle = "#e0384e"; heart(40, iy, 12 * pulse); txt(c, fmtK(likes), 62, iy, 20, "#202228", 700);
  c.strokeStyle = "#202228"; c.lineWidth = 2.5; c.beginPath(); c.roundRect(178, iy - 11, 26, 20, 6); c.moveTo(184, iy + 9); c.lineTo(180, iy + 16); c.lineTo(192, iy + 9); c.stroke(); txt(c, fmtK(comm), 212, iy, 20, "#202228", 700);
  c.beginPath(); c.moveTo(322, iy + 8); c.lineTo(346, iy - 10); c.lineTo(344, iy + 10); c.stroke(); txt(c, fmtK(share), 356, iy, 20, "#202228", 700);
  c.fillStyle = "#dcdfe5"; c.fillRect(0, iy + 30, w, 2);
  // comments split: PERCAYA vs RAGU (blank bubbles, no usernames)
  const cy0 = iy + 52, sp = clamp((t - V_PE + 0.3) / 0.5);
  c.globalAlpha = sp;
  const half = w / 2;
  c.fillStyle = "#e8f3ec"; c.fillRect(0, cy0, half - 1, h); c.fillStyle = "#f6e9ea"; c.fillRect(half + 1, cy0, half, h);
  const pc = 120 + 2600 * clamp((t - V_PE) / 3), rc = 90 + 2300 * clamp((t - V_PE - 0.3) / 3);
  txt(c, "PERCAYA", half / 2, cy0 + 30, 22, "#2f8a56", 800, "center", 2); txt(c, fmtK(pc), half / 2, cy0 + 58, 18, "#2f8a56", 700, "center");
  txt(c, "RAGU", half + half / 2, cy0 + 30, 22, "#c0343c", 800, "center", 2); txt(c, fmtK(rc), half + half / 2, cy0 + 58, 18, "#c0343c", 700, "center");
  for (let i = 0; i < 8; i++) {
    const side = i % 2, at = V_PE + 0.15 + i * 0.22, k = clamp((t - at) / 0.3), bx = side ? half + 14 : 14, by = cy0 + 86 + Math.floor(i / 2) * 84;
    if (k <= 0) continue; c.globalAlpha = sp * k; const off = (1 - k) * (side ? 30 : -30);
    c.fillStyle = side ? "#e2b8bc" : "#b8dcc6"; c.beginPath(); c.arc(bx + 16 + off, by + 18, 14, 0, TAU); c.fill();
    c.fillStyle = "#ffffff"; c.beginPath(); c.roundRect(bx + 36 + off, by, half - 64, 60, 14); c.fill();
    c.fillStyle = "#c8ccd4"; c.beginPath(); c.roundRect(bx + 48 + off, by + 14, (half - 96) * (0.6 + 0.35 * hs(i, 95)), 9, 4); c.fill(); c.beginPath(); c.roundRect(bx + 48 + off, by + 34, (half - 96) * (0.35 + 0.4 * hs(i, 96)), 9, 4); c.fill();
  }
  c.globalAlpha = 1;
  c.restore();
  // fixed bars: status + app bar (generic, no brand)
  c.fillStyle = "#ffffff"; c.fillRect(0, 0, w, 88); c.fillStyle = "#e2e4e8"; c.fillRect(0, 88, w, 2);
  txt(c, "1:12", 24, 20, 16, "#202228", 700); for (let i = 0; i < 4; i++) { c.fillStyle = "#202228"; c.fillRect(w - 110 + i * 9, 26 - 4 - i * 3, 6, 6 + i * 3); } c.strokeStyle = "#202228"; c.lineWidth = 1.5; c.strokeRect(w - 64, 13, 34, 15); c.fillStyle = "#202228"; c.fillRect(w - 62, 15, 20, 11);
  c.strokeStyle = "#202228"; c.lineWidth = 3; c.beginPath(); c.moveTo(36, 50); c.lineTo(24, 60); c.lineTo(36, 70); c.stroke();
  c.fillStyle = "#e8eaee"; c.beginPath(); c.roundRect(64, 46, w - 140, 28, 14); c.fill();
  for (let i = 0; i < 3; i++) { c.fillStyle = "#202228"; c.beginPath(); c.arc(w - 36, 50 + i * 10, 2.6, 0, TAU); c.fill(); }
  // deleted: the post greys out
  if (del > 0.001) {
    c.fillStyle = `rgba(70,72,78,${0.8 * del})`; c.fillRect(0, 90, w, h);
    c.globalAlpha = del; c.fillStyle = "#f4f4f6"; c.beginPath(); c.roundRect(40, h * 0.42, w - 80, 150, 18); c.fill();
    const ix = w / 2, iy = h * 0.42 + 46; c.strokeStyle = "#5a5e68"; c.lineWidth = 3; c.beginPath(); c.moveTo(ix - 16, iy - 10); c.lineTo(ix + 16, iy - 10); c.moveTo(ix - 6, iy - 15); c.lineTo(ix + 6, iy - 15); c.moveTo(ix - 12, iy - 6); c.lineTo(ix - 9, iy + 18); c.lineTo(ix + 9, iy + 18); c.lineTo(ix + 12, iy - 6); c.stroke();
    txt(c, "Siaran ini telah dipadam", ix, iy + 50, 22, "#30333a", 700, "center"); txt(c, "oleh pemiliknya", ix, iy + 80, 17, "#7a7e88", 500, "center");
    c.globalAlpha = 1;
  }
}
function phoneHands(c: C2, p: Pal, t: number) {
  const q = phoneT(t), w = PH.w, h = PH.h, skin = p.fig, line = cvl(p, 0.8);
  const thumbK = move(t, V_PE - 0.3, V_PE, 0, 1) * (1 - move(t, V_PE + 0.5, V_PE + 0.9, 0, 1));
  c.save(); c.translate(q.x, q.y); c.rotate(q.a); c.lineCap = "round"; c.lineJoin = "round";
  // palms + fingers behind the phone edges
  for (const sg of [-1, 1]) {
    c.fillStyle = skin; c.beginPath(); c.moveTo(sg * w * 0.62, h * 0.95); c.quadraticCurveTo(sg * w * 0.72, h * 0.5, sg * w * 0.56, h * 0.18); c.lineTo(sg * w * 0.44, h * 0.26); c.quadraticCurveTo(sg * w * 0.3, h * 0.6, sg * w * 0.05, h * 0.95); c.closePath(); c.fill();
    for (let i = 0; i < 3; i++) { const fy = h * (0.02 + i * 0.075); c.strokeStyle = skin; c.lineWidth = 34; c.beginPath(); c.moveTo(sg * w * 0.56, fy + 50); c.quadraticCurveTo(sg * w * 0.58, fy + 10, sg * w * 0.5, fy); c.stroke(); }
    c.strokeStyle = line; c.lineWidth = 1.5; c.beginPath(); for (let i = 0; i < 3; i++) { const fy = h * (0.02 + i * 0.075); c.moveTo(sg * w * 0.56, fy + 18); c.quadraticCurveTo(sg * w * 0.585, fy + 8, sg * w * 0.555, fy - 2); } c.stroke();
  }
  // phone body + screen
  c.fillStyle = "#07080b"; c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, 46); c.fill(); c.strokeStyle = K(p, "rgba(228,212,178,0.5)", "rgba(84,104,142,0.35)"); c.lineWidth = 2; c.stroke();
  c.fillStyle = "#07080b"; c.fillRect(w / 2 - 2, -h * 0.28, 6, h * 0.1);
  const sx0 = -w / 2 + 14, sy0 = -h / 2 + 14, sw = w - 28, sh = h - 28;
  c.save(); c.beginPath(); c.roundRect(sx0, sy0, sw, sh, 36); c.clip();
  if (lit(p)) { c.fillStyle = "#000"; c.fillRect(sx0, sy0, sw, sh); } else { c.translate(sx0, sy0); postUI(c, sw, sh, t); }
  c.restore();
  if (!lit(p)) { c.save(); c.beginPath(); c.roundRect(sx0, sy0, sw, sh, 36); c.clip(); c.fillStyle = "rgba(255,255,255,0.05)"; poly(c, [[-w, -h * 0.6], [-w * 0.1, -h * 0.6], [-w * 0.6, h * 0.6], [-w * 1.4, h * 0.6]]); c.fill(); c.restore(); }
  c.fillStyle = "#000"; c.beginPath(); c.arc(0, sy0 + 22, 8, 0, TAU); c.fill();
  // thumbs in front: left resting on the edge, right swiping up at [percaya]
  const thumb = (base: P2, tip: P2) => { c.strokeStyle = skin; c.lineWidth = 64; c.beginPath(); c.moveTo(base[0], base[1]); c.quadraticCurveTo((base[0] + tip[0]) / 2 + 20, (base[1] + tip[1]) / 2 + 10, tip[0], tip[1]); c.stroke();
    c.strokeStyle = line; c.lineWidth = 1.6; c.beginPath(); c.arc(tip[0], tip[1] - 4, 18, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); };
  thumb([-w * 0.58, h * 0.5], [-w * 0.42, h * 0.3 + 3 * Math.sin(t * 0.9)]);
  thumb([w * 0.6, h * 0.52], [w * 0.22 - 10 * thumbK, h * 0.36 - 160 * thumbK]);
  c.restore();
}
function viBlurBg(g: C2, p: Pal) {
  const tmp = document.createElement("canvas"); tmp.width = W + 2 * PAD; tmp.height = H + 2 * PAD; const q = tmp.getContext("2d")!; q.translate(PAD, PAD); viHome(q, p);
  g.filter = "blur(16px)"; g.drawImage(tmp, -PAD - 120, -PAD - 300, (W + 2 * PAD) * 1.25, (H + 2 * PAD) * 1.25); g.filter = "none";
  vgrad(g, -PAD, H + PAD, [[0, "rgba(0,0,0,0.25)"], [1, "rgba(0,0,0,0.5)"]]);
}
function drawViralPhone(c: C2, p: Pal, t: number, L: LayerFn) {
  L(0.8); full(c, p, "vi:blur", (g) => viBlurBg(g, p));
  // soft bokeh of the street lamp through the window behind, slowly breathing
  glow(c, p, 920, 560, 160, "255,200,130", 0.25 + 0.04 * Math.sin(t * 0.8)); glow(c, p, 300, 380, 80, "200,210,255", 0.12);
  L(1); phoneHands(c, p, t);
  const q = phoneT(t); glow(c, p, q.x, q.y, 620, "170,205,255", 0.12 * (1 - 0.6 * move(t, V_RA, V_RA + 0.5, 0, 1)));
}
function drawViral(c: C2, p: Pal, _u: number, t: number, L: LayerFn) { if (t < V_GA) drawViralHome(c, p, t, L); else drawViralPhone(c, p, t, L); }
function viralLights(_u: number, t: number): Light[] {
  if (t < V_GA) return [spot(VH.x + 0.21 * VH.H, VH.y - 0.52 * VH.H, 300, 0.7, PHONE), spot(960, 590, 420, 0.4, SODIUM), spot(540, 900, 1100, 0.14, MOON)];
  const q = phoneT(t), d = move(t, V_RA, V_RA + 0.5, 0, 1);
  return [spot(q.x, q.y, 900, 0.62 - 0.25 * d, PHONE), spot(920, 560, 420, 0.25, SODIUM)];
}
const viralCam = (_u: number, t: number): Cam => {
  if (t < V_GA) return { z: move(t, VIA, V_GA, 1.12, 1.18), cx: move(t, VIA, V_GA, 520, 540), cy: 1000, rot: 0 };
  return { z: move(t, V_GA, VIB, 1.06, 1.12) + 0.03 * move(t, V_RA, VIB, 0, 1), cx: 540, cy: move(t, V_GA, VIB, 960, 940), rot: 0 };
};

// =================================================================================================
// 6. QUESTION (37.82-42.49): back to the hook composition (scenesA's drawHookPhone): the dashboard phone with the job request;
//    a slow pull-back with the heartbeat from a pushed-in framing; it ENDS on the hook's frame-0 framing (LOOP). The local stand-in
//    below is only used while scenesA's exports are missing.
// =================================================================================================
const [QUA, QUB] = SHOT_RANGE("question");
type HookDraw = (c: C2, p: Pal, L: LayerFn, t: number) => void;
const SAX = A as unknown as { drawHookPhone?: HookDraw; hookLights?: (t: number) => Light[]; HOOK_CAM0?: Cam; HOOK_AMB?: number; HOOK_PIN?: P2 };
const qt = (t: number) => t - QUB; // the hook's clock: at the end of the question it reads 0 (= hook frame 0)
const qz = (t: number) => move(t, QUA, QUB - 0.12, 0, 1); // 0 = pushed-in at the shot start, 1 = hook frame-0 framing
const QCAM0: Cam = { z: 1.05, cx: 540, cy: 960, rot: 0 }, QAMB = 0.12;
const QP = { x: 540, y: 930, w: 330, h: 640 };
function quBack(g: C2, p: Pal) {
  vgrad(g, -PAD, 1150, [[0, K(p, "#3a3e4a", "#02040c")], [1, K(p, "#4e5260", "#0a1226")]]);
  g.fillStyle = K(p, "#30343a", "#050a16"); g.beginPath(); g.moveTo(-PAD, 1000); for (let x = -PAD; x <= W + PAD; x += 20) g.lineTo(x, 960 - 40 * Math.abs(Math.sin(x * 0.01)) - 30 * Math.abs(Math.sin(x * 0.027))); g.lineTo(W + PAD, 1150); g.lineTo(-PAD, 1150); g.closePath(); g.fill();
  g.fillStyle = TRIM(p, 2); g.beginPath(); g.moveTo(-PAD, 1180); g.quadraticCurveTo(540, 1110, W + PAD, 1180); g.lineTo(W + PAD, H + PAD); g.lineTo(-PAD, H + PAD); g.closePath(); g.fill(); g.strokeStyle = INK(p, 0.55); g.lineWidth = 3; g.stroke();
  for (let i = 0; i < 44; i++) { g.strokeStyle = INK(p, 0.45); g.lineWidth = 3; const x = 120 + i * 20; g.beginPath(); g.moveTo(x, 1150 + Math.abs(x - 540) * 0.06); g.lineTo(x + 9, 1150 + Math.abs(x - 540) * 0.06); g.stroke(); }
  g.fillStyle = TRIM(p, 1); poly(g, [[-PAD - 40, 200], [70, 240], [10, 1170], [-PAD - 40, 1200]]); g.fill(); poly(g, [[W + PAD + 40, 200], [1010, 240], [1070, 1170], [W + PAD + 40, 1200]]); g.fill();
  g.fillStyle = K(p, "#2a2620", "#04060c"); g.fillRect(QP.x - 12, QP.y + QP.h / 2, 24, 120); g.beginPath(); g.roundRect(QP.x - 60, QP.y + QP.h / 2 + 100, 120, 40, 10); g.fill();
}
function hookScreen(c: C2, w: number, h: number, t: number) {
  c.fillStyle = "#1c2530"; c.fillRect(0, 0, w, h);
  c.strokeStyle = "#2c3846"; c.lineWidth = 6; c.beginPath(); for (let i = 0; i < 7; i++) { c.moveTo(0, 40 + i * 60); c.lineTo(w, 10 + i * 66); c.moveTo(30 + i * 50, 0); c.lineTo(10 + i * 56, h * 0.6); } c.stroke();
  const a: P2 = [w * 0.25, h * 0.46], b: P2 = [w * 0.74, h * 0.16];
  c.strokeStyle = "#5ab0ff"; c.lineWidth = 6; c.beginPath(); c.moveTo(a[0], a[1]); c.bezierCurveTo(w * 0.3, h * 0.3, w * 0.6, h * 0.36, b[0], b[1]); c.stroke();
  c.fillStyle = "#4ad07a"; c.beginPath(); c.arc(a[0], a[1], 10, 0, TAU); c.fill();
  c.fillStyle = "#e05040"; c.beginPath(); c.moveTo(b[0], b[1] + 4); c.arc(b[0], b[1] - 18, 16, Math.PI * 0.8, Math.PI * 2.2); c.closePath(); c.fill();
  c.fillStyle = "#fff"; c.fillRect(b[0] - 5, b[1] - 28, 10, 16); c.beginPath(); c.arc(b[0], b[1] - 28, 5, Math.PI, TAU); c.fill();
  const pul = 0.5 + 0.5 * Math.sin(t * 4); c.strokeStyle = `rgba(224,80,64,${0.6 * (1 - pul)})`; c.lineWidth = 3; c.beginPath(); c.arc(b[0], b[1] - 18, 18 + 20 * pul, 0, TAU); c.stroke();
  c.fillStyle = "#f4f6f8"; c.beginPath(); c.roundRect(10, h * 0.6, w - 20, h * 0.38, 16); c.fill();
  txt(c, "TEMPAHAN BARU", 26, h * 0.64, 15, "#5a6270", 800, "left", 1);
  c.fillStyle = "#4ad07a"; c.beginPath(); c.arc(30, h * 0.71, 6, 0, TAU); c.fill(); txt(c, "AMBIL: Bulatan Pusat Jantung", 44, h * 0.71, 15, "#1c2026", 700);
  c.fillStyle = "#e05040"; c.beginPath(); c.arc(30, h * 0.78, 6, 0, TAU); c.fill(); txt(c, "HANTAR: Tanah Perkuburan", 44, h * 0.78, 15, "#1c2026", 700);
  c.fillStyle = "#27a35a"; c.beginPath(); c.roundRect(24, h * 0.85, w - 48, 44, 14); c.fill(); txt(c, "TERIMA", w / 2, h * 0.85 + 22, 18, "#fff", 800, "center", 2);
}
function drawQuestionLocal(c: C2, p: Pal, L: LayerFn, t: number) {
  L(0.8); full(c, p, "qu:back", (g) => quBack(g, p));
  for (let k = 0; k < 14; k++) { const x = ((hs(k, 100) * 1400 - t * (30 + 40 * hs(k, 101))) % 1400 + 1400) % 1400 - 160, y = 820 + hs(k, 102) * 220, r = 18 + 34 * hs(k, 103); glow(c, p, x, y, r, hs(k, 104) > 0.5 ? "255,190,120" : "200,220,255", 0.45); }
  L(1);
  c.save(); c.translate(QP.x, QP.y); c.fillStyle = "#07080b"; c.beginPath(); c.roundRect(-QP.w / 2, -QP.h / 2, QP.w, QP.h, 30); c.fill();
  c.save(); c.beginPath(); c.roundRect(-QP.w / 2 + 10, -QP.h / 2 + 10, QP.w - 20, QP.h - 20, 24); c.clip();
  if (lit(p)) { c.fillStyle = "#000"; c.fill(); } else { c.translate(-QP.w / 2 + 10, -QP.h / 2 + 10); hookScreen(c, QP.w - 20, QP.h - 20, t); }
  c.restore(); c.restore();
  glow(c, p, QP.x, QP.y, 420, "170,205,255", 0.18 + 0.06 * Math.sin(t * 4));
}
function drawQuestion(c: C2, p: Pal, _u: number, t: number, L: LayerFn) {
  if (SAX.drawHookPhone) SAX.drawHookPhone(c, p, L, qt(t)); else drawQuestionLocal(c, p, L, qt(t));
}
const questionLights = (_u: number, t: number): Light[] => {
  const hp = heartPulse(t);
  if (SAX.hookLights) return SAX.hookLights(qt(t)).map((l) => (l.k === "spot" && l.i > 0.3 ? { ...l, i: l.i + 0.05 * hp } : l));
  return [spot(QP.x, QP.y, 700, 0.6 + 0.05 * hp, PHONE), spot(540, 600, 1000, 0.12, MOON)];
};
const questionCam = (_u: number, t: number): Cam => {
  const e = SAX.HOOK_CAM0 ?? QCAM0, q = qz(t);
  const pin = SAX.HOOK_PIN ?? [e.cx + 20, e.cy + 40]; // start pushed-in near the drop-off pin, pull back to the hook frame-0 framing
  return { z: lerp(1.3, e.z, q) + 0.012 * heartPulse(t) * (1 - q), cx: lerp(lerp(e.cx, pin[0], 0.6), e.cx, q), cy: lerp(lerp(e.cy, pin[1], 0.6), e.cy, q), rot: lerp(0, e.rot ?? 0, q) };
};

// ================================================================= assembly
const [ENA, ENB] = SHOT_RANGE("end");
const RAW: Shot[] = [
  { name: "turn", a: TUA, b: TUB, draw: drawTurn, lights: turnLights, dust: 0.25, amb: (_u, t) => (t < T_TO ? 0.17 : 0.15), cam: turnCam },
  { name: "empty", a: EMA, b: EMB, draw: drawEmpty, lights: emptyLights, dust: 0.6, amb: (_u, t) => 0.1 + 0.12 * domeI(t), cam: emptyCam },
  { name: "money", a: MOA, b: MOB, draw: drawMoney, lights: moneyLights, dust: 0.45, amb: () => 0.14, cam: moneyCam },
  { name: "scent", a: SCA, b: SCB, draw: drawScent, lights: scentLights, dust: 0.6, amb: () => 0.16, cam: scentCam },
  { name: "viral", a: VIA, b: VIB, draw: drawViral, lights: viralLights, dust: 0.2, amb: (_u, t) => (t < V_GA ? 0.18 : 0.16), cam: viralCam },
  { name: "question", a: QUA, b: QUB, draw: drawQuestion, lights: questionLights, dust: 0.3, amb: (_u, t) => (SAX.HOOK_AMB ?? QAMB) + 0.03 * (1 - qz(t)), cam: questionCam },
  { name: "end", a: ENA, b: ENB, draw: (c) => { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = "#000"; c.fillRect(0, 0, W, H); c.restore(); }, lights: () => [], amb: () => 0, cam: () => ({ z: 1.04, cx: 540, cy: 960, rot: 0 }) },
];
/** hard cuts between shots: the sub-frames of the frame that straddles a boundary are all drawn by the earlier shot, so the motion
 *  blur never double-exposes two shots (turn -> empty especially). Dissolve boundaries are left alone. */
function chain(shots: Shot[]): Shot[] {
  const prevOf = (a: number): Shot | undefined => {
    const pool = [...(((A as unknown as { SHOTS_A?: Shot[] }).SHOTS_A) ?? []), ...shots];
    return pool.find((s) => Math.abs(s.b - a) < 1e-6);
  };
  return shots.map((s) => {
    if (s.name === "end" || s.name === "scent" || s.name === "viral") return s;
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
