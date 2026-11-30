// Horror14 "Puteri Bukit Broga" shots B: found, ward, guarded, interview, cave, question, end (true story, documentary; calm, smooth, synced).
// Two passes (dark navy / lit woodcut paper) x light map. Static scenery is painted ONCE per pass (and per resolution) into module-level
// offscreen canvases (kept for the two most recent shot groups only, to bound memory); only living details are drawn per frame.
// Deterministic: hash() seeds only. Times only via CUE / SHOT_RANGE / walkPhase / breathPhase / heartPulse / cricketsOn / mist.
// NEVER DRAW: no girl, no veiled figure, no family in the cave, no ghost. The eerie device is ABSENCE: small bare footprints in the red
// earth (Azarul's shoes land in them), an empty sandy cave with a warm glow, empty pale cloths draped over a line (no heads, no arms).
// interview + cave = his own account ("katanya"): engine red tint + our amber grade, film grain, soft vignette.
import { C2, Pal } from "../horror1/paint";
import {
  Shot, Light, Cam, RGB, SHOT_RANGE, CUE, W, H, WARM, DUSK, NOON, HEADLAMP, CLOUD, MOON,
  move, settle, walkPhase, breathPhase, heartPulse, cricketsOn, flick, mist,
} from "./types";
import { lit, fogBand, hash, clamp, lerp, cuts, gust } from "./kit";
import { stanley, penyelamat, keluarga, sizeFor, footPlant, walkDistance } from "./cast";
import type { Joints } from "./cast";
import * as A from "./scenesA";

const TAU = Math.PI * 2;
type P2 = [number, number];
type LayerFn = (d: number) => void;
const K = (p: Pal, l: string, d: string) => (lit(p) ? l : d);
const ink = (p: Pal) => (lit(p) ? p.ink : "#04070d");
const hs = (i: number, s = 0) => hash(i * 12.9898 + s * 78.233);
const PAD = 160;
const ADULT = sizeFor("adult", "wide"), MED = sizeFor("adult", "medium");
const HOSP: RGB = [228, 242, 236], COOL: RGB = [205, 220, 255], SUN: RGB = [255, 242, 214], EMBER: RGB = [255, 176, 96], CLOTHW: RGB = [255, 250, 238];

// ================================================================= caches (per key + pass + resolution; 2 most recent groups kept)
const CV = new Map<string, HTMLCanvasElement>();
const GROUPS: string[] = [];
function touchGroup(gk: string) {
  const i = GROUPS.indexOf(gk); if (i === 0) return; if (i > 0) GROUPS.splice(i, 1); GROUPS.unshift(gk);
  while (GROUPS.length > 2) { const old = GROUPS.pop()!; for (const k of [...CV.keys()]) if (k.startsWith(old + ":")) CV.delete(k); }
}
function layer(c: C2, p: Pal, key: string, x: number, y: number, w: number, h: number, res: number, paint: (g: C2) => void, alpha = 1) {
  if (alpha <= 0.003) return;
  touchGroup(key.split(":")[0]);
  const k = key + ":" + p.mode + ":" + res; let cv = CV.get(k);
  if (!cv) {
    cv = document.createElement("canvas"); cv.width = Math.ceil(w * res); cv.height = Math.ceil(h * res);
    const g = cv.getContext("2d")!; g.scale(res, res); g.translate(-x, -y); g.lineCap = "round"; g.lineJoin = "round"; paint(g); CV.set(k, cv);
  }
  const a0 = c.globalAlpha; c.globalAlpha = a0 * alpha; c.drawImage(cv, x, y, w, h); c.globalAlpha = a0;
}
const full = (c: C2, p: Pal, key: string, paint: (g: C2) => void, res = 1, alpha = 1) => layer(c, p, key, -PAD, -PAD, W + 2 * PAD, H + 2 * PAD, res, paint, alpha);
/** glow only in the dark pass (the lit pass gets its glow from the light map) */
function glow(c: C2, p: Pal, x: number, y: number, r: number, rgb: string, a: number) {
  if (lit(p) || a <= 0.003) return;
  const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${rgb},${clamp(a)})`); g.addColorStop(1, `rgba(${rgb},0)`);
  c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r);
}
/** blurred foreground: drawn sharp into a scratch canvas (same transform), then blurred ONCE onto the frame (fast) */
let SCR: HTMLCanvasElement | null = null;
function blurFg(c: C2, blur: number, fn: (g: C2) => void) {
  if (!SCR) { SCR = document.createElement("canvas"); SCR.width = W; SCR.height = H; }
  const g = SCR.getContext("2d")!; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); g.setTransform(c.getTransform()); g.lineCap = "round"; g.lineJoin = "round"; g.globalAlpha = 1; g.filter = "none"; fn(g);
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.filter = `blur(${blur}px)`; c.drawImage(SCR, 0, 0); c.restore(); c.filter = "none";
}
function vgrad(g: C2, y0: number, y1: number, stops: [number, string][], x0 = -PAD - 200, x1 = W + PAD + 200) {
  const gr = g.createLinearGradient(0, y0, 0, y1); for (const [o, col] of stops) gr.addColorStop(o, col); g.fillStyle = gr; g.fillRect(x0, y0, x1 - x0, y1 - y0);
}
const JC = new Map<string, { t: number; J: Joints }>();
const jset = (id: string, t: number, J: Joints) => JC.set(id, { t, J });
const jget = (id: string, t: number) => { const e = JC.get(id); return e && Math.abs(e.t - t) < 0.05 ? e.J : null; };
const shadowAt = (c: C2, p: Pal, x: number, y: number, w: number, h = w * 0.14) => { c.fillStyle = K(p, "rgba(40,24,12,0.3)", "rgba(0,0,0,0.42)"); c.beginPath(); c.ellipse(x, y + 1, w, h, 0, 0, TAU); c.fill(); };
/** internal hard cuts land between two frames (nearest half frame, <= 17 ms from the cue) so the 5-sub-frame motion blur never mixes two setups */
const snap = (s: number) => (Math.round(s * 30 - 0.5) + 0.5) / 30;
const spot = (x: number, y: number, r: number, i: number, col: RGB): Light => ({ k: "spot", x, y, r, i, col });
const cone = (o: P2, aim: P2, w: number, i: number, col: RGB, beam = 0.6): Light => ({ k: "cone", ox: o[0], oy: o[1], tx: aim[0], ty: aim[1], w, r: w * 1.3, i, col, beam });

// ================================================================= Broga kit (static parts are drawn into caches)
const GRASS = (p: Pal, k = 0) => K(p, ["#7c7c48", "#949058", "#62683c", "#a8a066"][k % 4], ["#0c1424", "#101a2e", "#0a111f", "#132036"][k % 4]);
const PLUME = (p: Pal) => K(p, "rgba(250,246,232,0.92)", "rgba(92,108,146,0.75)");
const EARTH = (p: Pal, k = 0) => K(p, ["#b0603a", "#9a5232", "#c27448", "#844428"][k % 4], ["#1c1424", "#171020", "#221a2c", "#130d1a"][k % 4]);
const ROCKC = (p: Pal, k = 0) => K(p, ["#8a8272", "#7e7666", "#968e7e"][k % 3], ["#151e33", "#111a2c", "#19233a"][k % 3]);
/** hill silhouette: smooth humps + small boulder bumps */
function hills(g: C2, y: number, amp: number, seed: number, col: string, humps: [number, number, number][] = [], x0 = -PAD - 200, x1 = W + PAD + 200) {
  g.fillStyle = col; g.beginPath(); g.moveTo(x0, H + PAD);
  for (let x = x0; x <= x1; x += 8) {
    let yy = y - amp * (0.5 + 0.3 * Math.sin(x * 0.004 + seed) + 0.2 * Math.sin(x * 0.011 + seed * 2));
    for (const [hx, hw, hh] of humps) yy -= hh * Math.exp(-Math.pow((x - hx) / hw, 2));
    yy -= 3 * hs(Math.floor(x / 8), seed) + (hs(Math.floor(x / 40), seed + 1) > 0.85 ? 6 : 0);
    g.lineTo(x, yy);
  }
  g.lineTo(x1, H + PAD); g.closePath(); g.fill();
}
/** a granite boulder (Broga): domed, exfoliation sheets, joints, lichen, weathering streaks, highlight rim, grass at the foot */
function granite(g: C2, p: Pal, x: number, y: number, w: number, h: number, seed: number, o: { tone?: number; lichen?: number; grass?: boolean; skew?: number } = {}) {
  const n = 16, pts: P2[] = [], sk = o.skew ?? 0;
  for (let k = 0; k <= n; k++) { const a = Math.PI + (k / n) * Math.PI, r = 0.92 + 0.1 * hs(k, seed); pts.push([x + Math.cos(a) * w / 2 * r + sk * Math.sin(a) * h * 0.2, y + Math.sin(a) * h * r * (0.86 + 0.14 * hs(k, seed + 1))]); }
  const path = () => { g.beginPath(); g.moveTo(pts[0][0], y + 4); g.lineTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i]; g.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); } g.lineTo(pts[n][0], y + 4); g.closePath(); };
  const tone = o.tone ?? 0, gr = g.createLinearGradient(x - w / 2, y - h, x + w / 3, y);
  gr.addColorStop(0, K(p, ["#b8b09e", "#aca492", "#c0b8a6"][tone % 3], ["#1e2a44", "#1a243c", "#222e4a"][tone % 3])); gr.addColorStop(1, ROCKC(p, tone + 1));
  path(); g.fillStyle = gr; g.fill(); g.strokeStyle = ink(p); g.lineWidth = Math.max(1.5, w * 0.007); g.stroke();
  g.save(); path(); g.clip();
  // exfoliation sheets (onion-skin arcs parallel to the dome)
  g.strokeStyle = K(p, "rgba(60,52,40,0.32)", "rgba(2,4,10,0.45)"); g.lineWidth = Math.max(1, w * 0.004);
  for (let k = 1; k < 3; k++) { const f = 1 - k * 0.09, a0 = Math.PI * (1.2 + 0.25 * hs(k, seed + 3)); g.beginPath(); g.ellipse(x + (hs(k, seed + 2) - 0.5) * w * 0.1, y, w / 2 * f, h * f, 0, a0, a0 + Math.PI * (0.18 + 0.12 * hs(k, seed + 4))); g.stroke(); }
  // joints / cracks
  g.strokeStyle = ink(p); g.lineWidth = Math.max(1.2, w * 0.005);
  for (let k = 0; k < 3; k++) { let cx = x - w * 0.3 + hs(k, seed + 5) * w * 0.6, cy = y - h * (0.4 + 0.45 * hs(k, seed + 11)); g.beginPath(); g.moveTo(cx, cy); for (let j = 0; j < 4; j++) { cx += (hs(j + k * 9, seed + 6) - 0.5) * w * 0.08; cy += h * (0.05 + 0.05 * hs(j, seed + k)); g.lineTo(cx, cy); } g.stroke(); }
  // woodcut hatch on the shadow side + shading toward the base, granular speckle (feldspar / biotite)
  g.strokeStyle = K(p, "rgba(50,40,30,0.28)", "rgba(0,0,0,0.3)"); g.lineWidth = Math.max(1, w * 0.004);
  for (let k = 0; k < Math.round(w / 9); k++) { const hx = x + w * 0.05 + k * 9 * 0.6; if (hx > x + w / 2) break; g.beginPath(); g.moveTo(hx, y - h * 1.05); g.lineTo(hx + h * 0.5, y + 4); g.stroke(); }
  for (let k = 0; k < Math.round(w * h / 260); k++) { const sx = x + (hs(k, seed + 7) - 0.5) * w, sy = y - h * hs(k, seed + 8); g.fillStyle = hs(k, seed + 9) > 0.5 ? K(p, "rgba(250,246,236,0.45)", "rgba(70,86,120,0.35)") : K(p, "rgba(40,32,26,0.4)", "rgba(0,0,0,0.35)"); g.fillRect(sx, sy, 1.6, 1.6); }
  vgrad(g, y - h * 0.5, y + 4, [[0, "rgba(0,0,0,0)"], [1, K(p, "rgba(50,36,24,0.4)", "rgba(0,0,0,0.45)")]], x - w, x + w);
  // lichen: pale blotches + dark speckles
  const lic = o.lichen ?? 0.7;
  for (let k = 0; k < Math.round(22 * lic); k++) { const lx = x + (hs(k, seed + 10) - 0.5) * w * 0.8, ly = y - h * (0.25 + 0.65 * hs(k, seed + 11)), r = w * (0.006 + 0.012 * hs(k, seed + 13)); g.fillStyle = K(p, hs(k, seed + 12) > 0.5 ? "rgba(226,222,196,0.4)" : "rgba(150,160,110,0.4)", "rgba(40,52,80,0.35)"); for (let j = 0; j < 4; j++) { g.beginPath(); g.ellipse(lx + (hs(j, k + seed) - 0.5) * r * 2.4, ly + (hs(j + 5, k + seed) - 0.5) * r * 1.4, r, r * 0.65, hs(k, seed) * 3, 0, TAU); g.fill(); } }
  g.fillStyle = K(p, "rgba(40,30,20,0.45)", "rgba(0,0,0,0.4)"); for (let k = 0; k < 60; k++) g.fillRect(x + (hs(k, seed + 15) - 0.5) * w * 0.9, y - h * hs(k, seed + 16) * 0.95, 2, 2);
  g.restore();
  if (lit(p)) { g.strokeStyle = "rgba(255,252,240,0.6)"; g.lineWidth = Math.max(1.5, w * 0.008); g.beginPath(); for (let i = 3; i < n - 6; i++) { const q = pts[i]; i === 3 ? g.moveTo(q[0] + 4, q[1] + 5) : g.lineTo(q[0] + 4, q[1] + 5); } g.stroke(); }
  if (o.grass !== false) for (let k = 0; k < 9; k++) tuftS(g, x - w * 0.5 + hs(k, seed + 17) * w, y + 2, 18 + 26 * hs(k, seed + 18), 7, 0.05, GRASS(p, k), seed + k);
}
/** static grass tuft */
function tuftS(g: C2, x: number, y: number, h: number, n: number, sway: number, col: string, seed = 0, lw = 2) {
  g.strokeStyle = col; g.lineCap = "round";
  for (let i = 0; i < n; i++) {
    const hh = h * (0.55 + 0.45 * hs(i, seed)), sp = (hs(i, seed + 1) - 0.5) * 1.1, bx = x + (i - n / 2) * 1.8;
    g.lineWidth = lw * (0.7 + 0.5 * hs(i, seed + 2)); g.beginPath(); g.moveTo(bx, y);
    g.quadraticCurveTo(bx + sp * hh * 0.3, y - hh * 0.6, bx + sp * hh * 0.7 + sway * hh, y - hh); g.stroke();
  }
}
/** lalang (Imperata) clump: long blades + a few upright stems with silky white plumes; sway = lean of the tips (live) */
function lalang(c: C2, p: Pal, x: number, y: number, h: number, n: number, sway: number, seed: number, col: string, plume = 0.5, lw = 2) {
  c.strokeStyle = col; c.lineCap = "round";
  for (let i = 0; i < n; i++) {
    const hh = h * (0.5 + 0.5 * hs(i, seed)), sp = (hs(i, seed + 1) - 0.5) * 0.9, bx = x + (i - n / 2) * lw * 1.3, sw = sway * (0.7 + 0.6 * hs(i, seed + 3));
    c.lineWidth = lw * (0.6 + 0.6 * hs(i, seed + 2)); c.beginPath(); c.moveTo(bx, y);
    c.quadraticCurveTo(bx + sp * hh * 0.15 + sw * hh * 0.3, y - hh * 0.6, bx + sp * hh * 0.55 + sw * hh, y - hh + Math.abs(sp) * hh * 0.25); c.stroke();
  }
  const np = Math.max(0, Math.round(n * plume * 0.35)), pc = PLUME(p);
  for (let i = 0; i < np; i++) {
    const hh = h * (1.05 + 0.3 * hs(i, seed + 5)), bx = x + (hs(i, seed + 6) - 0.5) * n * lw, sw = sway * (1 + 0.4 * hs(i, seed + 8));
    const mx = bx + sw * hh * 0.35, my = y - hh * 0.6, tx = bx + sw * hh * 1.05 + (hs(i, seed + 7) - 0.5) * hh * 0.12, ty = y - hh;
    c.strokeStyle = col; c.lineWidth = Math.max(0.8, lw * 0.45); c.beginPath(); c.moveTo(bx, y); c.quadraticCurveTo(mx, my, tx, ty); c.stroke();
    const ang = Math.atan2(ty - my, tx - mx), L = hh * 0.2;
    c.save(); c.translate(tx, ty); c.rotate(ang);
    const a0 = c.globalAlpha; c.globalAlpha = a0 * 0.35; c.fillStyle = pc; c.beginPath(); c.ellipse(-L * 0.45, 0, L * 0.55, Math.max(1.2, L * 0.06), 0, 0, TAU); c.fill(); c.globalAlpha = a0;
    c.strokeStyle = pc; c.lineWidth = Math.max(0.7, L * 0.025); c.beginPath(); c.moveTo(0, 0); c.lineTo(-L * 0.95, 0);
    for (let j = 0; j < 9; j++) { const q = -L * (0.04 + j * 0.1), s = (j % 2 ? 1 : -1) * L * (0.05 + 0.03 * Math.sin(j * 1.3 + seed)); c.moveTo(q, 0); c.lineTo(q - L * 0.12, s); } c.stroke();
    c.restore();
  }
}
type Clump = { x: number; y: number; h: number; n: number; s: number; k: number; pl: number };
const clumps = (n: number, x0: number, x1: number, y0: number, y1: number, h0: number, h1: number, seed: number, pl = 0.5): Clump[] =>
  Array.from({ length: n }, (_, i) => { const q = hs(i, seed + 1); return { x: x0 + hs(i, seed) * (x1 - x0), y: y0 + q * (y1 - y0), h: lerp(h0, h1, q) * (0.8 + 0.4 * hs(i, seed + 2)), n: 7 + Math.round(6 * hs(i, seed + 3)), s: i * 7 + seed, k: i % 4, pl: hs(i, seed + 4) < pl ? 1 : 0.15 }; }).sort((a, b) => a.y - b.y);
const windAt = (t: number, x: number, amp = 1) => amp * (0.05 + 0.07 * gust(t)) * Math.sin(t * 1.25 + x * 0.006) + amp * 0.06 * gust(t);
function drawClumps(c: C2, p: Pal, cl: Clump[], t: number, amp = 1, lw = 2, bend?: (x: number, y: number) => number) {
  for (const q of cl) lalang(c, p, q.x, q.y, q.h, q.n, windAt(t, q.x, amp) + (bend ? bend(q.x, q.y) : 0), q.s, GRASS(p, q.k), q.pl, lw * (0.6 + 0.6 * q.h / 300));
}
/** drifting lalang seed fluff (silky), deterministic loops */
function fluff(c: C2, p: Pal, t: number, n: number, x0: number, x1: number, y0: number, y1: number, seed: number, s = 1, a = 1) {
  c.fillStyle = K(p, `rgba(255,252,242,${0.75 * a})`, `rgba(120,140,180,${0.5 * a})`);
  for (let i = 0; i < n; i++) {
    const sp = 18 + 30 * hs(i, seed), q = ((hs(i, seed + 1) + t * sp / (x1 - x0)) % 1), x = x0 + q * (x1 - x0), y = y0 + hs(i, seed + 2) * (y1 - y0) + 18 * Math.sin(t * (0.6 + hs(i, seed + 3)) + i) - 30 * q;
    c.beginPath(); c.arc(x, y, 1.4 * s, 0, TAU); c.fill(); c.fillRect(x - 4 * s, y - 0.4 * s, 8 * s, 0.8 * s); c.fillRect(x - 0.4 * s, y - 4 * s, 0.8 * s, 8 * s);
  }
}
function butterfly(c: C2, p: Pal, x: number, y: number, s: number, t: number, seed: number) {
  const f = 0.3 + 0.7 * Math.abs(Math.sin(t * 6 + seed)); c.fillStyle = K(p, ["#c8a040", "#e8e0c8", "#a85a30"][seed % 3], "#1a2236");
  for (const sd of [-1, 1]) { c.beginPath(); c.ellipse(x + sd * 6 * s * f, y - 3 * s, 7 * s * f, 6 * s, sd * 0.4, 0, TAU); c.fill(); c.beginPath(); c.ellipse(x + sd * 4 * s * f, y + 4 * s, 4 * s * f, 4 * s, sd * 0.3, 0, TAU); c.fill(); }
  c.fillStyle = ink(p); c.fillRect(x - 0.8 * s, y - 6 * s, 1.6 * s, 12 * s);
}
function dragonfly(c: C2, p: Pal, x: number, y: number, s: number, t: number, ang = 0) {
  c.save(); c.translate(x, y); c.rotate(ang); c.fillStyle = K(p, "#3a4a3a", "#060a14"); c.fillRect(-14 * s, -1.2 * s, 26 * s, 2.4 * s); c.beginPath(); c.arc(13 * s, 0, 2.6 * s, 0, TAU); c.fill();
  const f = 0.5 + 0.5 * Math.sin(t * 40); c.fillStyle = K(p, `rgba(240,244,240,${0.35 + 0.2 * f})`, `rgba(110,130,170,${0.3 + 0.15 * f})`);
  for (const sd of [-1, 1]) { c.beginPath(); c.ellipse(5 * s, sd * 7 * s, 3 * s, 8 * s, sd * 0.2, 0, TAU); c.fill(); c.beginPath(); c.ellipse(-1 * s, sd * 7 * s, 2.6 * s, 7 * s, -sd * 0.2, 0, TAU); c.fill(); }
  c.restore();
}
function bird(c: C2, p: Pal, x: number, y: number, s: number, flap: number, col?: string) {
  const f = Math.sin(flap); c.strokeStyle = col ?? ink(p); c.lineWidth = Math.max(1.2, s * 0.14); c.lineCap = "round";
  c.beginPath(); c.moveTo(x - s, y - s * 0.5 * f); c.quadraticCurveTo(x - s * 0.45, y - s * 0.35 - s * 0.2 * f, x, y); c.quadraticCurveTo(x + s * 0.45, y - s * 0.35 - s * 0.2 * f, x + s, y - s * 0.5 * f); c.stroke();
}
/** brahminy kite soaring (glide, slow banking) */
function kite(c: C2, p: Pal, x: number, y: number, s: number, t: number) {
  const bank = 0.25 * Math.sin(t * 0.5); c.save(); c.translate(x, y); c.rotate(bank); c.fillStyle = K(p, "#5a3e2a", "#070b16");
  c.beginPath(); c.moveTo(-34 * s, -2 * s); c.quadraticCurveTo(-16 * s, -10 * s, 0, -2 * s); c.quadraticCurveTo(16 * s, -10 * s, 34 * s, -2 * s); c.lineTo(20 * s, 3 * s); c.lineTo(0, 4 * s); c.lineTo(-20 * s, 3 * s); c.closePath(); c.fill();
  c.beginPath(); c.moveTo(-3 * s, 2 * s); c.lineTo(3 * s, 2 * s); c.lineTo(5 * s, 12 * s); c.lineTo(-5 * s, 12 * s); c.closePath(); c.fill();
  c.fillStyle = K(p, "#f0ece0", "#2a3450"); c.beginPath(); c.arc(0, -3 * s, 3 * s, 0, TAU); c.fill(); c.restore();
}
function gnats(c: C2, p: Pal, x: number, y: number, r: number, n: number, t: number, seed: number) {
  c.fillStyle = K(p, "rgba(30,20,10,0.8)", "rgba(120,140,180,0.5)"); for (let k = 0; k < n; k++) { const a = t * (0.9 + hs(k, seed)) + k * 2.3; c.fillRect(x + Math.cos(a * 1.3) * r * hs(k, seed + 1), y + Math.sin(a) * r * 0.6 * hs(k, seed + 2), 1.6, 1.6); }
}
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
function grasshopper(c: C2, p: Pal, x: number, y: number, s: number, t: number, per: number, seed: number) {
  const q = ((t + seed * 0.9) % per) / per, hop = q > 0.8 ? Math.sin(((q - 0.8) / 0.2) * Math.PI) : 0, dx = (q > 0.8 ? (q - 0.8) / 0.2 : 0) * 40 * s;
  c.save(); c.translate(x + dx, y - hop * 30 * s); c.fillStyle = K(p, "#6a7a3a", "#0a1220"); c.beginPath(); c.ellipse(0, 0, 9 * s, 2.6 * s, -0.1, 0, TAU); c.fill();
  c.strokeStyle = c.fillStyle as string; c.lineWidth = 1.4 * s; c.beginPath(); c.moveTo(-2 * s, 0); c.lineTo(-8 * s, -6 * s); c.lineTo(-12 * s, 3 * s); c.moveTo(8 * s, -1 * s); c.lineTo(15 * s, -7 * s); c.stroke(); c.restore();
}
function ant(c: C2, p: Pal, x: number, y: number, s = 1) { c.fillStyle = K(p, "#1a1210", "#04060c"); c.beginPath(); c.ellipse(x, y, 3 * s, 1.6 * s, 0, 0, TAU); c.ellipse(x + 4 * s, y, 2 * s, 1.4 * s, 0, 0, TAU); c.fill(); }
/** flagging tape fluttering (a knot + two tails) */
function ribbon(c: C2, p: Pal, x: number, y: number, len: number, t: number, seed: number, wind = 1, col?: string) {
  const cl = col ?? K(p, "#d86a4a", "#2a1a2a");
  c.fillStyle = cl; c.beginPath(); c.arc(x, y, Math.max(2, len * 0.04), 0, TAU); c.fill();
  for (let tail = 0; tail < 2; tail++) {
    const L = len * (tail ? 0.8 : 1), wd = Math.max(2, len * 0.07), pts: P2[] = [];
    for (let k = 0; k <= 10; k++) { const f = k / 10, wv = Math.sin(t * (2.2 + tail * 0.4) * wind - f * 5 + seed + tail) * f * L * 0.12 * wind; pts.push([x + f * L * (0.55 + 0.35 * wind) * (tail ? 0.92 : 1), y + f * L * (0.75 - 0.4 * wind) + wv + tail * 4]); }
    c.strokeStyle = cl; c.lineWidth = wd; c.lineCap = "butt"; c.beginPath(); pts.forEach((q, i) => (i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]))); c.stroke();
  }
  c.lineCap = "round";
}
function cloudPuff(c: C2, p: Pal, x: number, y: number, w: number, a: number, seed: number) {
  c.fillStyle = K(p, `rgba(255,253,246,${a})`, `rgba(60,76,110,${a * 0.6})`);
  for (let k = 0; k < 6; k++) { c.beginPath(); c.ellipse(x + (k - 2.5) * w * 0.16, y - Math.sin((k / 5) * Math.PI) * w * 0.08 * (0.6 + 0.6 * hs(k, seed)), w * 0.16, w * 0.07 * (0.8 + 0.5 * hs(k, seed + 1)), 0, 0, TAU); c.fill(); }
}
/** a small bare footprint pressed in earth/sand (toes toward +x); a = alpha */
function smallPrint(c: C2, p: Pal, x: number, y: number, len: number, a: number, sq = 0.3, col?: string) {
  if (a <= 0.01) return;
  c.save(); c.globalAlpha *= a; c.translate(x, y); c.scale(1, sq);
  c.fillStyle = col ?? K(p, "rgba(78,30,16,0.62)", "rgba(0,0,0,0.6)");
  c.beginPath(); c.ellipse(-len * 0.27, 0, len * 0.2, len * 0.18, 0, 0, TAU); c.fill();
  c.beginPath(); c.ellipse(len * 0.1, -len * 0.04, len * 0.27, len * 0.23, -0.1, 0, TAU); c.fill();
  c.beginPath(); c.moveTo(-len * 0.3, len * 0.15); c.quadraticCurveTo(-len * 0.05, len * 0.2, len * 0.15, len * 0.16); c.lineTo(len * 0.15, -len * 0.05); c.lineTo(-len * 0.3, -len * 0.05); c.fill();
  for (let k = 0; k < 5; k++) { const r = len * (0.085 - k * 0.01); c.beginPath(); c.arc(len * (0.45 - k * 0.03), -len * 0.22 + k * len * 0.105, r, 0, TAU); c.fill(); }
  if (lit(p)) { c.strokeStyle = "rgba(255,236,214,0.6)"; c.lineWidth = Math.max(1.2, len * 0.03); c.beginPath(); c.ellipse(len * 0.04, len * 0.03, len * 0.52, len * 0.3, 0, 0.15, Math.PI - 0.15); c.stroke(); }
  c.restore();
}
/** Azarul's hiking-shoe print (bigger, tread), drawn after the small print so it sits around it */
function shoePrint(c: C2, p: Pal, x: number, y: number, len: number, a: number, sq = 0.3) {
  if (a <= 0.01) return;
  c.save(); c.globalAlpha *= a; c.translate(x, y); c.scale(1, sq);
  c.strokeStyle = K(p, "rgba(70,26,14,0.55)", "rgba(0,0,0,0.5)"); c.lineWidth = Math.max(1.5, len * 0.025);
  c.beginPath(); c.ellipse(0, 0, len * 0.5, len * 0.21, 0, 0, TAU); c.stroke();
  c.lineWidth = Math.max(1, len * 0.015); c.beginPath(); for (let k = 0; k < 9; k++) { const xx = -len * 0.4 + k * len * 0.1; for (const sy of [-1, 1]) { c.moveTo(xx, sy * len * 0.18); c.lineTo(xx + len * 0.03, sy * len * 0.13); } } c.stroke();
  c.restore();
}
/** plant spots of a walker: ground x (from the walk start, along the walk) and the phase when that foot lands */
function plants(Hh: number, stride: number, k0: number, k1: number) {
  const out: { g: number; ph: number }[] = [];
  for (let k = k0; k <= k1; k++) {
    out.push({ g: footPlant(TAU * k + 1e-3, Hh, { stride }).F.ground, ph: TAU * k });
    out.push({ g: footPlant(TAU * (k + 0.5) + 1e-3, Hh, { stride }).B.ground, ph: TAU * (k + 0.5) });
  }
  return out;
}
// film look for his account ("katanya"): amber grade, film grain (changes every 2 frames, deterministic), soft vignette
let GRAIN: HTMLCanvasElement | null = null;
function grainCv() {
  if (GRAIN) return GRAIN;
  const g = document.createElement("canvas"); g.width = 360; g.height = 640; const x = g.getContext("2d")!, im = x.createImageData(360, 640);
  for (let i = 0; i < im.data.length; i += 4) { const v = 128 + (hash(i * 0.0173 + 7.1) - 0.5) * 255; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; }
  x.putImageData(im, 0, 0); GRAIN = g; return g;
}
function katanya(c: C2, p: Pal, t: number) {
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.filter = "none";
  if (lit(p)) { c.globalCompositeOperation = "multiply"; c.fillStyle = "rgb(255,224,184)"; c.fillRect(0, 0, W, H); }
  else { c.globalCompositeOperation = "lighter"; const lk = c.createRadialGradient(W * 0.9, H * 0.12, 0, W * 0.9, H * 0.12, 700); lk.addColorStop(0, `rgba(120,50,20,${0.16 + 0.04 * Math.sin(t * 0.7)})`); lk.addColorStop(1, "rgba(120,50,20,0)"); c.fillStyle = lk; c.fillRect(0, 0, W, H); }
  c.globalCompositeOperation = "source-over";
  const vg = c.createRadialGradient(W / 2, H * 0.48, H * 0.25, W / 2, H * 0.5, H * 0.7); vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, "rgba(10,2,0,0.55)"); c.fillStyle = vg; c.fillRect(0, 0, W, H);
  const f = Math.floor(t * 15), ox = Math.floor(hash(f * 1.7) * 300), oy = Math.floor(hash(f * 2.3) * 500);
  c.globalAlpha = 0.07; c.globalCompositeOperation = "overlay"; c.drawImage(grainCv(), -ox, -oy, W + 300 * 3, H + 500 * 3); c.globalAlpha = 1; c.globalCompositeOperation = "source-over";
  // a soft gate-weave hair line at the frame edge (slow drift)
  c.strokeStyle = K(p, "rgba(40,20,10,0.25)", "rgba(0,0,0,0.3)"); c.lineWidth = 1.5; c.beginPath(); const hx = 120 + 30 * Math.sin(t * 0.4); c.moveTo(hx, 1500); c.quadraticCurveTo(hx + 20, 1560, hx - 10, 1620); c.stroke();
  c.restore();
}

// =================================================================================================
// 1. FOUND (20.34-23.76): late morning on Puncak 3. a) wide: granite summit boulder with the "PUNCAK 3" sign, SAR kneeling by Azarul
//    (slumped, weak 0.8), one radios; [puncak] cut-in on the sign; b) [lemah] medium: Azarul slumped against the rock, a rescuer offers
//    water; [hidup] he lifts his head and his hand moves.
// =================================================================================================
const [FOA, FOB] = SHOT_RANGE("found");
const F_PU = snap(CUE("puncak")), F_LM = snap(CUE("lemah")), F_HI = CUE("hidup");
const ROCK = { x: 790, y: 1185, w: 600, h: 560 };
const SIGN = { x: 640, y: 690, w: 230, h: 84 };
const FAZ = { x: 600, y: 1178, h: ADULT }, FR1 = { x: 395, y: 1182, h: ADULT, seed: 71 }, FR2 = { x: 175, y: 1170, h: Math.round(ADULT * 0.96), seed: 72 };
const foFarCl = clumps(46, -PAD, W + PAD, 1000, 1120, 50, 90, 801, 0.6);
const foNearCl = clumps(30, -PAD, W + PAD, 1330, 1650, 120, 220, 802, 0.5);
function foSky(g: C2, p: Pal) {
  vgrad(g, -PAD, 1100, [[0, K(p, "#c9d2d6", "#1a2846")], [0.55, K(p, "#e6e8e2", "#2a3a5e")], [1, K(p, "#f4efe0", "#34466a")]]);
  hills(g, 760, 40, 3, K(p, "#c4c8c4", "#22304e"), [[200, 160, 30], [800, 220, 40]]);       // Titiwangsa in haze
  hills(g, 840, 30, 5, K(p, "#adb2a8", "#1c2844"), [[-40, 140, 120], [260, 120, 90]]);         // Broga's peak 2 + peak 1 to the left
  for (let k = 0; k < 9; k++) granite(g, p, -60 + hs(k, 31) * 380, 760 + hs(k, 32) * 40, 26 + 20 * hs(k, 33), 16 + 10 * hs(k, 34), 40 + k, { grass: false, lichen: 0.2 });
  // the valley below: oil palm estate rows + Semenyih roofs under haze
  hills(g, 900, 16, 7, K(p, "#9aa08a", "#18223c"));
  for (let r = 0; r < 5; r++) for (let k = 0; k < 40; k++) { const x = -PAD + k * 36 + (r % 2) * 18 + 6 * hs(k + r * 50, 41), y = 905 + r * 16; g.fillStyle = K(p, "#7c8466", "#121c32"); g.beginPath(); g.ellipse(x, y, 9, 4, 0, 0, TAU); g.fill(); }
  for (let k = 0; k < 18; k++) { const x = 520 + hs(k, 43) * 520, y = 960 + hs(k, 44) * 30; g.fillStyle = K(p, ["#c87a5a", "#e8e2d0", "#9a8a7a"][k % 3], "#1e2840"); g.fillRect(x, y, 10 + 8 * hs(k, 45), 5); }
  vgrad(g, 860, 1010, [[0, K(p, "rgba(240,238,228,0)", "rgba(52,70,106,0)")], [0.6, K(p, "rgba(240,238,228,0.75)", "rgba(52,70,106,0.6)")], [1, K(p, "rgba(240,238,228,0.4)", "rgba(52,70,106,0.3)")]]);
}
function foGround(g: C2, p: Pal) {
  // the grassy summit: slope rising to the right, the red-earth trail coming up from the left, small granite stones
  g.fillStyle = K(p, "#8e8a56", "#0e1628"); g.beginPath(); g.moveTo(-PAD, 1060); g.quadraticCurveTo(300, 1020, 620, 990); g.quadraticCurveTo(900, 960, W + PAD, 940); g.lineTo(W + PAD, H + PAD); g.lineTo(-PAD, H + PAD); g.fill();
  for (let k = 0; k < 900; k++) { const x = -PAD + hs(k, 51) * (W + 2 * PAD), y = 1000 + Math.pow(hs(k, 52), 0.8) * 900, s = 0.5 + (y - 1000) / 600; g.strokeStyle = GRASS(p, k); g.lineWidth = 1 + s; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (hs(k, 53) - 0.5) * 8 * s, y - (8 + 10 * hs(k, 54)) * s); g.stroke(); }
  g.fillStyle = EARTH(p, 0); g.beginPath(); g.moveTo(-PAD, 1160); g.quadraticCurveTo(120, 1150, 260, 1210); g.quadraticCurveTo(420, 1280, 520, 1250); g.lineTo(540, 1290); g.quadraticCurveTo(380, 1330, 240, 1270); g.quadraticCurveTo(80, 1210, -PAD, 1230); g.closePath(); g.fill();
  g.strokeStyle = K(p, "#6a3a22", "#0a0812"); g.lineWidth = 6; for (let k = 0; k < 5; k++) { const x = -40 + k * 110; g.beginPath(); g.moveTo(x, 1175 + k * 14); g.quadraticCurveTo(x + 30, 1165 + k * 16, x + 70, 1190 + k * 16); g.stroke(); } // roots across the trail
  for (let k = 0; k < 14; k++) granite(g, p, -100 + hs(k, 61) * 1300, 1090 + hs(k, 62) * 260, 30 + 50 * hs(k, 63), 18 + 28 * hs(k, 64), 70 + k, { grass: true, lichen: 0.5 });
  // SAR kit on the grass: orange rescue bag, coiled rope, a radio, a water bottle, a folded stretcher
  { const bx = 110, by = 1258; g.fillStyle = K(p, "#d0662e", "#2a1824"); g.beginPath(); g.roundRect(bx - 60, by - 52, 120, 56, 10); g.fill(); g.strokeStyle = ink(p); g.lineWidth = 2; g.stroke(); g.fillStyle = K(p, "#e8e2d0", "#3a4460"); g.fillRect(bx - 56, by - 30, 112, 6); }
  { const rx = 520, ry = 1290; g.strokeStyle = K(p, "#d8b850", "#2a2a3a"); g.lineWidth = 5; for (let k = 0; k < 5; k++) { g.beginPath(); g.ellipse(rx, ry - k * 4, 46 - k * 3, 13 - k, 0, 0, TAU); g.stroke(); } }
  { g.fillStyle = K(p, "#c8d8e0", "#26385a"); g.save(); g.translate(330, 1268); g.rotate(1.3); g.fillRect(-12, -36, 24, 72); g.fillStyle = K(p, "#3a6a9a", "#0e1a34"); g.fillRect(-10, -46, 20, 12); g.restore(); }
  { g.fillStyle = K(p, "#c86a3a", "#22162a"); g.fillRect(820, 1300, 220, 22); g.strokeStyle = ink(p); g.lineWidth = 2; g.strokeRect(820, 1300, 220, 22); g.fillStyle = K(p, "#2a2420", "#04070d"); for (let k = 0; k < 4; k++) g.fillRect(830 + k * 56, 1296, 8, 30); }
}
function foRock(g: C2, p: Pal) {
  granite(g, p, ROCK.x, ROCK.y, ROCK.w, ROCK.h, 91, { tone: 0, lichen: 1 });
  granite(g, p, ROCK.x + 260, ROCK.y + 20, 260, 220, 92, { tone: 2 });
  // the sign: a weathered plank bolted on the rock face, painted letters, a paint-dot arrow, old flagging tape on the bolt
  const s = SIGN; g.save(); g.translate(s.x + s.w / 2, s.y + s.h / 2); g.rotate(-0.04);
  g.fillStyle = K(p, "#8a6a44", "#1a1626"); g.beginPath(); g.roundRect(-s.w / 2, -s.h / 2, s.w, s.h, 6); g.fill(); g.strokeStyle = ink(p); g.lineWidth = 3; g.stroke();
  g.strokeStyle = K(p, "rgba(50,30,14,0.5)", "rgba(0,0,0,0.4)"); g.lineWidth = 1; for (let k = 0; k < 6; k++) { g.beginPath(); g.moveTo(-s.w / 2 + 6, -s.h / 2 + 10 + k * 12); g.quadraticCurveTo(0, -s.h / 2 + 14 + k * 12, s.w / 2 - 6, -s.h / 2 + 9 + k * 12); g.stroke(); }
  g.fillStyle = K(p, "#f8f4e8", "#c8d4ee"); g.font = "800 44px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("PUNCAK 3", 0, 3);
  g.fillStyle = K(p, "#3a2a1a", "#04070d"); for (const sx of [-s.w / 2 + 12, s.w / 2 - 12]) { g.beginPath(); g.arc(sx, 0, 4, 0, TAU); g.fill(); }
  g.restore();
  g.fillStyle = K(p, "#e8e4d8", "#2a3450"); for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(ROCK.x - 40 + k * 40, ROCK.y - 380 + k * 10, 6, 0, TAU); g.fill(); } // painted trail dots
}
function foWideLive(c: C2, p: Pal, t: number, L: LayerFn) {
  const mi = mist(t);
  L(0.5); full(c, p, "fo:sky", (g) => foSky(g, p), 0.7);
  for (let k = 0; k < 5; k++) cloudPuff(c, p, -200 + ((k * 330 + t * (8 + 3 * k)) % 1500), 160 + k * 70, 260 + 80 * hs(k, 3), 0.5, k);
  kite(c, p, 300 + 90 * Math.cos(t * 0.35), 560 + 30 * Math.sin(t * 0.35), 1.1, t);
  for (let k = 0; k < 5; k++) bird(c, p, 900 - ((t - FOA) * 40 + k * 60) % 900, 640 + 20 * Math.sin(k * 2.1 + t), 7, t * 9 + k, K(p, "#4a4a40", "#0e1626"));
  fogBand(c, p, 930, 90, 0.7 * mi, t, 3); fogBand(c, p, 1000, 70, 0.4 * mi, t, 5);
  L(0.85); full(c, p, "fo:ground", (g) => foGround(g, p));
  drawClumps(c, p, foFarCl, t, 0.8, 1.6);
  for (let k = 0; k < 8; k++) ant(c, p, 470 + ((t * 14 + k * 9) % 90), 1300 + 3 * Math.sin(k + t * 2));
  grasshopper(c, p, 760, 1250, 1.2, t, 2.4, 1); grasshopper(c, p, 260, 1330, 1.3, t, 3.1, 2);
}
function drawFoundWide(c: C2, p: Pal, t: number, L: LayerFn) {
  foWideLive(c, p, t, L);
  L(1); full(c, p, "fo:rock", (g) => foRock(g, p));
  ribbon(c, p, SIGN.x + SIGN.w - 12, SIGN.y + SIGN.h / 2, 60, t, 2, 0.6 + 0.4 * gust(t));
  // SAR2 standing, radio at the mouth; SAR1 kneels by Azarul with a hand on his arm; Azarul slumped against the boulder
  shadowAt(c, p, FR2.x, FR2.y, 70); shadowAt(c, p, FAZ.x - 40, FAZ.y, 110); shadowAt(c, p, FR1.x, FR1.y, 80);
  penyelamat(c, p, FR2.x, FR2.y, FR2.h, p.fig, { dir: 1, head: -0.04 + 0.04 * Math.sin(t * 0.6), idle: { t, seed: FR2.seed, amount: 0.5 } }, { t, seed: FR2.seed, act: "radio" });
  const JA = jget("fo-az", t);
  const reach: P2 = [FAZ.x - 0.13 * FAZ.h, FAZ.y - 0.36 * FAZ.h + 4 * Math.sin(t * 0.8)]; void JA;
  penyelamat(c, p, FR1.x, FR1.y, FR1.h, p.fig, { dir: 1, posture: "kneel", lean: 0.12, head: 0.2, reachF: reach, gripF: "open", curlF: 0.4, reachB: [FR1.x + 0.16 * FR1.h, FR1.y - 0.3 * FR1.h], gripB: "relaxed", idle: { t, seed: FR1.seed, amount: 0.4 } }, { t, seed: FR1.seed, act: "help" });
  const J = stanley(c, p, FAZ.x, FAZ.y, FAZ.h, p.fig, { dir: -1, breath: breathPhase(t), idle: { t, seed: 3, amount: 0.12 } }, { t, act: "slump", weak: 0.8, pack: true }); jset("fo-az", t, J);
  L(1.25); drawClumps(c, p, foNearCl, t, 1, 2.6);
  for (let k = 0; k < 3; k++) butterfly(c, p, 300 + 260 * k + 60 * Math.sin(t * 0.5 + k * 2), 1060 + 50 * Math.sin(t * 0.7 + k), 0.9, t, k);
  dragonfly(c, p, 860 + 40 * Math.sin(t * 0.8), 980 + 20 * Math.sin(t * 1.3), 1.2, t, 0.1 * Math.sin(t));
  fluff(c, p, t, 26, -PAD, W + PAD, 700, 1300, 11, 1.2);
  L(1.6); blurFg(c, 8, (c) => { lalang(c, p, -20, 1950, 520, 16, windAt(t, 0, 1.4), 901, K(p, "#3a3620", "#02040a"), 0.6, 5); lalang(c, p, 1100, 1980, 480, 14, windAt(t, 900, 1.4), 902, K(p, "#3a3620", "#02040a"), 0.6, 5); });
}
// ---- b) medium: slumped against the boulder, a rescuer offers water; [hidup] he lifts his head and his hand moves
const FM = { x: 640, y: 1400, h: Math.round(MED * 0.92) }, FMR = { x: 250, y: 1412, h: Math.round(MED * 0.92), seed: 71 };
const fmNear = clumps(24, -PAD, W + PAD, 1520, 1820, 180, 300, 811, 0.5);
function fmBack(g: C2, p: Pal) {
  vgrad(g, -PAD, 900, [[0, K(p, "#c9d2d6", "#1a2846")], [1, K(p, "#f0ede2", "#33456a")]]);
  hills(g, 700, 30, 9, K(p, "#bfc4bc", "#22304e"), [[120, 200, 60]]); hills(g, 790, 24, 11, K(p, "#a6ab9e", "#1a2642"));
  vgrad(g, 720, 860, [[0, K(p, "rgba(242,240,230,0)", "rgba(52,70,106,0)")], [1, K(p, "rgba(242,240,230,0.8)", "rgba(52,70,106,0.6)")]]);
  g.fillStyle = K(p, "#8e8a56", "#0e1628"); g.fillRect(-PAD, 850, W + 2 * PAD, H);
  for (let k = 0; k < 500; k++) { const x = -PAD + hs(k, 71) * (W + 2 * PAD), y = 860 + hs(k, 72) * 900, s = 0.6 + (y - 860) / 500; g.strokeStyle = GRASS(p, k); g.lineWidth = 1 + s; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (hs(k, 73) - 0.5) * 8 * s, y - (10 + 12 * hs(k, 74)) * s); g.stroke(); }
  granite(g, p, 900, 1490, 1100, 1120, 93, { tone: 0, lichen: 1 });
  g.fillStyle = K(p, "#d0662e", "#2a1824"); g.beginPath(); g.roundRect(20, 1290, 170, 80, 12); g.fill(); g.strokeStyle = ink(p); g.lineWidth = 2; g.stroke();
  g.strokeStyle = ink(p); g.lineWidth = 4; g.beginPath(); g.moveTo(160, 1290); g.lineTo(150, 1180); g.stroke(); // radio antenna on the bag
}
function drawFoundMed(c: C2, p: Pal, t: number, L: LayerFn) {
  const hv = settle(t, F_HI - 0.05, F_HI + 0.5, 0, 1, 0.06);
  L(0.6); full(c, p, "fm:back", (g) => fmBack(g, p), 0.8);
  for (let k = 0; k < 3; k++) cloudPuff(c, p, -100 + ((k * 420 + t * 10) % 1300), 260 + k * 90, 300, 0.45, k + 5);
  kite(c, p, 250 + 60 * Math.cos(t * 0.4), 520 + 20 * Math.sin(t * 0.4), 1.4, t);
  fogBand(c, p, 800, 70, 0.6 * mist(t), t, 7);
  L(1);
  shadowAt(c, p, FM.x - 60, FM.y, 170); shadowAt(c, p, FMR.x, FMR.y, 120);
  const JA = jget("fm-az", t);
  const face: P2 = JA ? [JA.head[0] - 0.09 * FM.h, JA.head[1] + 0.06 * FM.h] : [FM.x - 0.2 * FM.h, FM.y - 0.5 * FM.h];
  penyelamat(c, p, FMR.x, FMR.y, FMR.h, p.fig, { dir: 1, posture: "kneel", lean: 0.14, head: 0.16, gripB: "bottle", holdAngB: 2.6, reachB: [face[0] - 70, face[1] + 150 + 6 * Math.sin(t * 0.9)], reachF: [FM.x - 0.1 * FM.h, FM.y - 0.42 * FM.h], gripF: "open", curlF: 0.4, idle: { t, seed: FMR.seed, amount: 0.35 } }, { t, seed: FMR.seed, act: "help" });
  const J = stanley(c, p, FM.x, FM.y, FM.h, p.fig, { dir: -1, head: lerp(0.62, 0.08, hv), eye: lerp(0.75, 0.25, hv), breath: breathPhase(t) * (1 + 0.3 * hv), idle: { t, seed: 3, amount: 0.1 + 0.15 * hv } }, { t, act: "slump", weak: 0.8, pack: true });
  jset("fm-az", t, J);
  // his fingers: a small eased lift at [hidup] (a lighter stroke over the knuckles, drawn on top)
  { const q = J.AB.ha, lift = 14 * hv * (1 + 0.1 * Math.sin(t * 3)); c.strokeStyle = K(p, "rgba(255,246,226,0.5)", "rgba(110,130,170,0.4)"); c.lineWidth = 2; c.beginPath(); for (let k = 0; k < 3; k++) { c.moveTo(q[0] - 10 + k * 8, q[1] + 10); c.lineTo(q[0] - 14 + k * 8, q[1] + 10 - lift); } c.stroke(); }
  for (let k = 0; k < 4; k++) { const a = t * (1.2 + 0.3 * k) + k; c.fillStyle = K(p, "#1a140e", "#03050a"); c.beginPath(); c.ellipse(FM.x - 260 + Math.cos(a) * 50 + k * 30, FM.y - 720 + Math.sin(a * 1.3) * 30, 3, 2, 0, 0, TAU); c.fill(); } // flies
  for (let k = 0; k < 10; k++) ant(c, p, 900 - ((t * 12 + k * 16) % 200), 1120 + k * 8 + 3 * Math.sin(k), 1.3);
  L(1.3); drawClumps(c, p, fmNear, t, 1.1, 3);
  fluff(c, p, t, 20, -PAD, W + PAD, 500, 1500, 21, 1.6);
  butterfly(c, p, 860 + 50 * Math.sin(t * 0.6), 900 + 40 * Math.sin(t * 0.9), 1.3, t, 2);
  L(1.6); blurFg(c, 10, (c) => { lalang(c, p, 1080, 1960, 620, 18, windAt(t, 1000, 1.5), 911, K(p, "#3a3620", "#02040a"), 0.6, 6); });
}
function drawFound(c: C2, p: Pal, _u: number, t: number, L: LayerFn) { if (t < F_LM) drawFoundWide(c, p, t, L); else drawFoundMed(c, p, t, L); }
function foundLights(_u: number, t: number): Light[] {
  if (t < F_LM) return [spot(900, -100, 1500, 0.38, SUN), spot(SIGN.x + SIGN.w / 2, SIGN.y + 40, 260, 0.3, NOON), spot(FAZ.x - 60, FAZ.y - 250, 380, 0.3, NOON), spot(200, 1400, 700, 0.2, NOON)];
  return [spot(800, -100, 1500, 0.38, SUN), spot(FM.x - 160, FM.y - 600, 520, 0.32 + 0.06 * settle(t, F_HI, F_HI + 0.6, 0, 1), NOON), spot(300, 1600, 700, 0.2, NOON)];
}

// =================================================================================================
// 2. WARD (23.76-27.24): Hospital Kajang, a quiet ward. a) the bed side-on: Azarul lying (weak 0.6) under a blanket, the father (worry)
//    standing behind the bed, the drip stand with its bag; b) [air] close on the drip chamber: one drop falls on the cue.
// =================================================================================================
const [WDA, WDB] = SHOT_RANGE("ward");
const W_AIR = snap(CUE("air"));
const BED = { x0: 150, x1: 930, top: 1060, floor: 1330 };
const DRIP = { x: 840, bag: 560 };
const WAZ = { x: 560, y: BED.top + 16, h: Math.round(ADULT * 0.95) }, WBP = { x: 430, y: 1322, h: Math.round(ADULT * 0.98), seed: 61 };
function wardRoom(g: C2, p: Pal, win: { x0: number; y0: number; x1: number; y1: number }, outside: (g: C2) => void) {
  vgrad(g, -PAD, 980, [[0, K(p, "#ece6d4", "#141c30")], [1, K(p, "#e2dcc8", "#121a2c")]]);
  g.fillStyle = K(p, "#a8c4b0", "#0e1a26"); g.fillRect(-PAD, 980, W + 2 * PAD, 380); // green dado
  g.fillStyle = K(p, "#7a9484", "#0a1420"); g.fillRect(-PAD, 976, W + 2 * PAD, 8);
  vgrad(g, 1340, H + PAD, [[0, K(p, "#c2bca8", "#0c1220")], [1, K(p, "#a49e8a", "#070b16")]]);
  g.strokeStyle = K(p, "rgba(60,56,48,0.3)", "rgba(40,56,90,0.3)"); g.lineWidth = 1.2; for (let k = 0; k < 12; k++) { const y = 1340 + Math.pow(k / 12, 1.6) * 760; g.beginPath(); g.moveTo(-PAD, y); g.lineTo(W + PAD, y); g.stroke(); } for (let k = -6; k < 14; k++) { g.beginPath(); g.moveTo(540 + k * 90, 1340); g.lineTo(540 + k * 180, H + PAD); g.stroke(); }
  g.fillStyle = K(p, "#6a7a70", "#0a1220"); g.fillRect(-PAD, 1330, W + 2 * PAD, 12); // skirting
  // window with an outside view + horizontal blinds half up
  g.save(); g.beginPath(); g.rect(win.x0, win.y0, win.x1 - win.x0, win.y1 - win.y0); g.clip(); outside(g); g.restore();
  g.strokeStyle = K(p, "#e8e4d8", "#1c2640"); g.lineWidth = 14; g.strokeRect(win.x0, win.y0, win.x1 - win.x0, win.y1 - win.y0);
  g.lineWidth = 6; g.beginPath(); g.moveTo((win.x0 + win.x1) / 2, win.y0); g.lineTo((win.x0 + win.x1) / 2, win.y1); g.stroke();
  g.strokeStyle = ink(p); g.lineWidth = 2; g.strokeRect(win.x0 - 7, win.y0 - 7, win.x1 - win.x0 + 14, win.y1 - win.y0 + 14);
  const bl = win.y0 + (win.y1 - win.y0) * 0.32;
  for (let y = win.y0; y < bl; y += 13) { g.fillStyle = K(p, "#efe9d8", "#1e2840"); g.fillRect(win.x0, y, win.x1 - win.x0, 9); g.fillStyle = K(p, "rgba(80,70,50,0.35)", "rgba(0,0,0,0.4)"); g.fillRect(win.x0, y + 8, win.x1 - win.x0, 2); }
  g.fillStyle = K(p, "#d8d2c0", "#1a2238"); g.fillRect(win.x0 - 10, bl, win.x1 - win.x0 + 20, 10);
  g.fillStyle = K(p, "#d8d2c0", "#1a2238"); g.fillRect(win.x0 - 20, win.y1 + 6, win.x1 - win.x0 + 40, 18); // sill
  // curtain track + pleated curtain pulled to one side
  g.fillStyle = K(p, "#b8b4a8", "#0e1626"); g.fillRect(-PAD, 268, W + 2 * PAD, 10);
}
function curtain(g: C2, p: Pal, x0: number, x1: number, y0: number, y1: number, seed: number) {
  const n = Math.round((x1 - x0) / 26);
  for (let k = 0; k < n; k++) { const x = x0 + k * (x1 - x0) / n; g.fillStyle = K(p, k % 2 ? "#9ab4c4" : "#88a2b4", k % 2 ? "#101c30" : "#0c1628"); g.beginPath(); g.moveTo(x, y0); g.lineTo(x + (x1 - x0) / n + 2, y0); g.quadraticCurveTo(x + (x1 - x0) / n + 6 * hs(k, seed), (y0 + y1) / 2, x + (x1 - x0) / n + 3, y1); g.lineTo(x, y1 + 6 * hs(k, seed + 1)); g.closePath(); g.fill(); }
  g.fillStyle = K(p, "rgba(255,255,255,0.18)", "rgba(80,100,140,0.15)"); for (let k = 0; k < n; k += 2) g.fillRect(x0 + k * (x1 - x0) / n + 4, y0, 4, y1 - y0);
  for (let k = 0; k <= n; k++) { g.fillStyle = K(p, "#8a8a80", "#0a1220"); g.beginPath(); g.arc(x0 + k * (x1 - x0) / n, y0 - 4, 4, 0, TAU); g.fill(); }
}
function wardOutside(g: C2, p: Pal) {
  vgrad(g, 420, 980, [[0, K(p, "#e4ecee", "#2a3a5e")], [1, K(p, "#f6f2e6", "#3a4a70")]]);
  hills(g, 860, 30, 13, K(p, "#b8c0b8", "#24325a"), [[260, 120, 60]]);
  for (let k = 0; k < 6; k++) { const x = 90 + k * 60, y = 900; g.fillStyle = K(p, "#8a9a7a", "#18243e"); g.beginPath(); g.ellipse(x, y, 40, 30, 0, 0, TAU); g.fill(); }
  g.fillStyle = K(p, "#d8d0bc", "#1e2a46"); g.fillRect(260, 880, 140, 120); g.fillStyle = K(p, "#9aa4a8", "#14203a"); for (let k = 0; k < 6; k++) g.fillRect(270 + (k % 3) * 44, 892 + Math.floor(k / 3) * 46, 30, 30); // the hospital's other block
}
function bedSide(g: C2, p: Pal) {
  const b = BED;
  g.strokeStyle = K(p, "#8a8e90", "#141e32"); g.lineWidth = 12; g.beginPath(); g.moveTo(b.x0 + 30, b.top + 70); g.lineTo(b.x0 + 30, b.floor - 30); g.moveTo(b.x1 - 30, b.top + 70); g.lineTo(b.x1 - 30, b.floor - 30); g.stroke();
  g.lineWidth = 8; g.beginPath(); g.moveTo(b.x0 + 30, b.floor - 120); g.lineTo(b.x1 - 30, b.floor - 120); g.stroke();
  for (const x of [b.x0 + 30, b.x1 - 30]) { g.fillStyle = K(p, "#2a2a2a", "#04070d"); g.beginPath(); g.arc(x, b.floor - 14, 16, 0, TAU); g.fill(); g.fillStyle = K(p, "#8a8a8a", "#1a2238"); g.beginPath(); g.arc(x, b.floor - 14, 5, 0, TAU); g.fill(); }
  g.fillStyle = K(p, "#bcc0c2", "#18223a"); g.fillRect(b.x0, b.top + 50, b.x1 - b.x0, 30); g.strokeStyle = ink(p); g.lineWidth = 2; g.strokeRect(b.x0, b.top + 50, b.x1 - b.x0, 30);
  g.fillStyle = K(p, "#e8f0ee", "#22304c"); g.beginPath(); g.roundRect(b.x0 + 4, b.top, b.x1 - b.x0 - 8, 54, 14); g.fill(); g.stroke(); // mattress
  // headboard (right) + footboard (left) with a clipboard hanging
  g.fillStyle = K(p, "#cfd2d0", "#1a2440"); g.beginPath(); g.roundRect(b.x1 - 20, b.top - 150, 32, 240, 8); g.fill(); g.stroke(); g.beginPath(); g.roundRect(b.x0 - 14, b.top - 90, 30, 180, 8); g.fill(); g.stroke();
  g.fillStyle = K(p, "#8a6a44", "#1a1626"); g.fillRect(b.x0 - 52, b.top - 40, 44, 64); g.fillStyle = K(p, "#f4f0e4", "#2a3450"); g.fillRect(b.x0 - 48, b.top - 30, 36, 50); g.fillStyle = K(p, "#5a5048", "#0a0f1a"); for (let k = 0; k < 5; k++) g.fillRect(b.x0 - 44, b.top - 22 + k * 9, 26, 2);
  // pillow
  g.fillStyle = K(p, "#f6f4ec", "#2a3a5a"); g.beginPath(); g.ellipse(b.x1 - 100, b.top - 14, 90, 28, -0.05, 0, TAU); g.fill(); g.strokeStyle = ink(p); g.lineWidth = 1.5; g.stroke();
}
/** blanket over his legs (drawn after the figure) + the raised side rail in front */
function bedFront(g: C2, p: Pal) {
  const b = BED;
  g.fillStyle = K(p, "#c8d8e0", "#1c2a48"); g.beginPath(); g.moveTo(b.x0 + 10, b.top + 46); g.lineTo(b.x0 + 10, b.top - 50); g.quadraticCurveTo(b.x0 + 200, b.top - 78, 600, b.top - 70); g.quadraticCurveTo(640, b.top - 30, 650, b.top + 46); g.closePath(); g.fill(); g.strokeStyle = ink(p); g.lineWidth = 2; g.stroke();
  g.strokeStyle = K(p, "#7a96b0", "#0e1a34"); g.lineWidth = 6; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(b.x0 + 20, b.top - 30 + k * 22); g.quadraticCurveTo(400, b.top - 52 + k * 24, 640, b.top - 40 + k * 26); g.stroke(); }
  g.strokeStyle = K(p, "rgba(60,70,80,0.4)", "rgba(0,0,0,0.4)"); g.lineWidth = 1.5; for (let k = 0; k < 6; k++) { g.beginPath(); g.moveTo(b.x0 + 80 + k * 90, b.top - 60); g.quadraticCurveTo(b.x0 + 90 + k * 90, b.top - 10, b.x0 + 70 + k * 90, b.top + 40); g.stroke(); }
  // side rail (chrome bars) in front of the mattress
  g.strokeStyle = K(p, "#d8dcdc", "#2a3654"); g.lineWidth = 6; g.beginPath(); g.moveTo(300, b.top - 20); g.lineTo(720, b.top - 20); g.moveTo(300, b.top + 30); g.lineTo(720, b.top + 30); g.stroke();
  g.lineWidth = 4; g.beginPath(); for (let k = 0; k <= 8; k++) { const x = 300 + k * 52.5; g.moveTo(x, b.top - 20); g.lineTo(x, b.top + 30); } g.stroke();
}
function wardBack(g: C2, p: Pal) {
  wardRoom(g, p, { x0: 60, y0: 560, x1: 400, y1: 930 }, (q) => wardOutside(q, p));
  curtain(g, p, 940, 1220, 276, 1300, 5);
  // gas panel above the bed head, call bell cord, a wall clock, a hand-rub dispenser, a notice
  g.fillStyle = K(p, "#e8ece8", "#1a2440"); g.fillRect(600, 640, 300, 80); g.strokeStyle = ink(p); g.lineWidth = 2; g.strokeRect(600, 640, 300, 80);
  for (let k = 0; k < 4; k++) { g.fillStyle = K(p, ["#3a7a5a", "#e8e8e8", "#3a5a9a", "#c8a040"][k], "#1a2238"); g.beginPath(); g.arc(640 + k * 70, 680, 14, 0, TAU); g.fill(); g.strokeStyle = ink(p); g.stroke(); }
  g.fillStyle = K(p, "#e8e4d8", "#1a2238"); g.fillRect(470, 740, 40, 64); g.fillStyle = K(p, "#5a8ac0", "#0e1a34"); g.fillRect(476, 760, 28, 30);
  g.fillStyle = K(p, "#f4f0e4", "#1a2238"); g.fillRect(500, 470, 110, 140); g.fillStyle = K(p, "#b04030", "#201828"); g.fillRect(500, 470, 110, 24); g.fillStyle = K(p, "#5a5048", "#0a0f1a"); for (let k = 0; k < 7; k++) g.fillRect(512, 506 + k * 14, 86 - (k % 3) * 18, 3);
  // drip stand (behind the bed head): pole, hooks, the bag, chamber, roller clamp, the line down to his arm
  const d = DRIP; g.strokeStyle = K(p, "#c8ccd0", "#2a3450"); g.lineWidth = 7; g.beginPath(); g.moveTo(d.x, 1320); g.lineTo(d.x, d.bag - 80); g.stroke();
  g.lineWidth = 4; g.beginPath(); g.moveTo(d.x - 40, d.bag - 78); g.lineTo(d.x + 40, d.bag - 78); g.stroke(); for (const sx of [-40, 40]) { g.beginPath(); g.arc(d.x + sx, d.bag - 70, 8, Math.PI, 0); g.stroke(); }
  g.lineWidth = 6; g.beginPath(); for (let k = 0; k < 5; k++) { const a = (k / 5) * TAU; g.moveTo(d.x, 1316); g.lineTo(d.x + Math.cos(a) * 60, 1326 + Math.sin(a) * 8); } g.stroke();
  g.fillStyle = K(p, "rgba(236,244,246,0.85)", "rgba(60,80,120,0.6)"); g.beginPath(); g.moveTo(d.x - 40, d.bag - 66); g.lineTo(d.x + 40, d.bag - 66); g.quadraticCurveTo(d.x + 50, d.bag + 60, d.x + 22, d.bag + 110); g.lineTo(d.x - 22, d.bag + 110); g.quadraticCurveTo(d.x - 50, d.bag + 60, d.x - 40, d.bag - 66); g.fill(); g.strokeStyle = ink(p); g.lineWidth = 2; g.stroke();
  g.fillStyle = K(p, "rgba(200,220,230,0.6)", "rgba(80,110,160,0.4)"); g.fillRect(d.x - 34, d.bag - 10, 68, 112); g.fillStyle = K(p, "#3a5a8a", "#c8d4ee"); g.font = "700 15px sans-serif"; g.textAlign = "center"; g.fillText("NaCl 0.9%", d.x, d.bag + 20); g.textAlign = "left";
  g.fillStyle = K(p, "rgba(236,244,246,0.9)", "rgba(70,90,130,0.6)"); g.fillRect(d.x - 8, d.bag + 110, 16, 20); g.beginPath(); g.roundRect(d.x - 12, d.bag + 130, 24, 58, 6); g.fill(); g.stroke();
  g.strokeStyle = K(p, "rgba(210,224,230,0.95)", "rgba(110,130,170,0.6)"); g.lineWidth = 2.5; g.beginPath(); g.moveTo(d.x, d.bag + 188); g.quadraticCurveTo(d.x - 20, 900, 760, 980); g.quadraticCurveTo(700, 1010, 690, 1000); g.stroke();
  g.fillStyle = K(p, "#5a8ac0", "#0e1a34"); g.fillRect(d.x - 22, 850, 22, 32);
  // bedside locker with a water jug + cup, tissue box (left), a plastic chair
  g.fillStyle = K(p, "#d8cfb8", "#161e34"); g.fillRect(-60, 1080, 220, 250); g.strokeStyle = ink(p); g.lineWidth = 2; g.strokeRect(-60, 1080, 220, 250); g.strokeRect(-50, 1150, 200, 70); g.fillStyle = K(p, "#8a7a5a", "#0a0f1a"); g.fillRect(40, 1180, 30, 8);
  g.fillStyle = K(p, "rgba(220,236,244,0.8)", "rgba(70,90,130,0.6)"); g.beginPath(); g.moveTo(10, 1080); g.lineTo(20, 980); g.lineTo(74, 980); g.lineTo(84, 1080); g.closePath(); g.fill(); g.stroke(); g.fillStyle = K(p, "rgba(150,190,220,0.6)", "rgba(80,110,160,0.5)"); g.fillRect(16, 1020, 64, 58);
  g.fillStyle = K(p, "#f0ece0", "#2a3450"); g.fillRect(100, 1036, 40, 44); g.strokeRect(100, 1036, 40, 44);
}
const wardNear = (g: C2, p: Pal) => { bedFront(g, p); };
function drawWardWide(c: C2, p: Pal, t: number, L: LayerFn) {
  L(0.85); full(c, p, "wd:back", (g) => wardBack(g, p));
  // live: clouds + a bird outside, a tree branch swaying at the window edge, the drop in the drip chamber, the clock, a fly
  c.save(); c.beginPath(); c.rect(60, 560, 340, 370); c.clip();
  for (let k = 0; k < 3; k++) cloudPuff(c, p, ((k * 200 + t * 9) % 520) - 60, 620 + k * 40, 160, 0.6, k + 20);
  bird(c, p, 380 - ((t - WDA) * 50) % 360, 700 + 10 * Math.sin(t), 8, t * 8, K(p, "#4a4a40", "#0e1626"));
  for (let k = 0; k < 4; k++) { const sw = 6 * Math.sin(t * 0.9 + k) * gust(t); c.fillStyle = K(p, "#5a6a40", "#0c1626"); c.beginPath(); c.ellipse(80 + k * 30 + sw, 600 + k * 20, 34, 12, 0.5 + 0.1 * Math.sin(t + k), 0, TAU); c.fill(); }
  c.restore();
  { const q = ((t - W_AIR + 0.1) % 1.4 + 1.4) % 1.4 / 1.4; c.fillStyle = K(p, "rgba(200,220,230,0.95)", "rgba(150,180,220,0.8)"); c.beginPath(); c.arc(DRIP.x, DRIP.bag + 140 + Math.pow(q, 2) * 36, 2.4, 0, TAU); c.fill(); }
  { const cx = 750, cy = 500, s = (t * 6) % 360, a = (s / 360) * TAU - Math.PI / 2; c.fillStyle = K(p, "#f4f0e4", "#1a2238"); c.beginPath(); c.arc(cx, cy, 40, 0, TAU); c.fill(); c.strokeStyle = ink(p); c.lineWidth = 4; c.stroke(); c.lineWidth = 2; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(a) * 32, cy + Math.sin(a) * 32); c.stroke(); c.lineWidth = 4; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + 18 * Math.cos(-1.2), cy + 18 * Math.sin(-1.2)); c.moveTo(cx, cy); c.lineTo(cx + 26 * Math.cos(0.4), cy + 26 * Math.sin(0.4)); c.stroke(); }
  { const a = t * 1.6; c.fillStyle = K(p, "#1a140e", "#03050a"); c.beginPath(); c.ellipse(560 + Math.cos(a) * 60, 840 + Math.sin(a * 1.3) * 26, 3, 2, 0, 0, TAU); c.fill(); }
  { const sw = 4 * Math.sin(t * 0.8); c.strokeStyle = K(p, "#e8e4d8", "#2a3450"); c.lineWidth = 2; c.beginPath(); c.moveTo(380, 680); c.quadraticCurveTo(384 + sw, 760, 380 + sw * 1.5, 820); c.stroke(); } // blind cord
  // ceiling fan turning slowly (top right)
  { const fx = 820, fy = 150, a = t * 2.2; c.fillStyle = K(p, "#d8d4c8", "#1a2238"); c.fillRect(fx - 3, 0, 6, fy); c.beginPath(); c.arc(fx, fy, 16, 0, TAU); c.fill(); for (let k = 0; k < 3; k++) { const b = a + (k / 3) * TAU; c.beginPath(); c.ellipse(fx + Math.cos(b) * 110, fy + Math.sin(b) * 14, 110, 9, 0, 0, TAU); c.fill(); } }
  L(1);
  // the father behind the bed (bed covers his legs), Azarul lying, blanket + rail in front
  keluarga(c, p, WBP.x, WBP.y, WBP.h, p.fig, { dir: 1, head: 0.2, idle: { t, seed: WBP.seed, amount: 0.4 } }, { t, role: "bapa", act: "worry", seed: WBP.seed });
  full(c, p, "wd:bed", (g) => bedSide(g, p));
  const J = stanley(c, p, WAZ.x, WAZ.y, WAZ.h, p.fig, { dir: -1, posture: "lie", breath: breathPhase(t), idle: { t, seed: 3, amount: 0.12 } }, { t, act: "lie", weak: 0.6, pack: false });
  jset("wd-az", t, J);
  full(c, p, "wd:near", (g) => wardNear(g, p));
  // dust in the window light
  for (let k = 0; k < 16; k++) { const q = (hs(k, 3) + t * 0.02 * (0.5 + hs(k, 4))) % 1; c.fillStyle = K(p, "rgba(255,250,236,0.6)", "rgba(150,170,210,0.35)"); c.beginPath(); c.arc(140 + q * 500 + 10 * Math.sin(t + k), 700 + hs(k, 5) * 380 + 8 * Math.cos(t * 0.6 + k), 1.6, 0, TAU); c.fill(); }
  L(1.5); blurFg(c, 9, (c) => { c.fillStyle = K(p, "#5a6a74", "#04070d"); c.fillRect(-60, 0, 50, H); c.beginPath(); c.ellipse(1080, 1700, 120, 300, 0, 0, TAU); c.fill(); });
}
// ---- b) close: the drip chamber, the drop falls on [air]
const DC = { x: 700, y: 760 };
function wardCloseBack(g: C2, p: Pal) {
  g.save(); g.filter = "blur(14px)";
  vgrad(g, -PAD, H + PAD, [[0, K(p, "#e8e2d0", "#141c30")], [0.55, K(p, "#d6d2c2", "#121a2c")], [1, K(p, "#a8c4b0", "#0c1624")]]);
  g.fillStyle = K(p, "#f4f2ea", "#26364f"); g.fillRect(-PAD, 1300, 900, 140); g.fillStyle = K(p, "#c8d8e0", "#1c2a48"); g.fillRect(-PAD, 1360, 700, 220); // the bed far below, blurred
  g.fillStyle = K(p, "#f6f6ee", "#3a4a70"); g.fillRect(-PAD, 300, 320, 520); // window glow
  g.strokeStyle = K(p, "#c8ccd0", "#2a3450"); g.lineWidth = 14; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(-PAD, 1250 + k * 60); g.lineTo(760, 1250 + k * 60); g.stroke(); } // bed rails, out of focus
  g.restore();
}
function dripClose(c: C2, p: Pal, t: number) {
  const x = DC.x; c.save(); c.translate(0, 200);
  // bag bottom + spike, chamber, fluid level, the line, the roller clamp
  c.fillStyle = K(p, "rgba(236,244,246,0.9)", "rgba(60,80,120,0.65)"); c.beginPath(); c.moveTo(x - 200, -PAD); c.lineTo(x + 200, -PAD); c.lineTo(x + 170, 250); c.quadraticCurveTo(x + 120, 380, x + 40, 400); c.lineTo(x - 40, 400); c.quadraticCurveTo(x - 120, 380, x - 170, 250); c.closePath(); c.fill(); c.strokeStyle = ink(p); c.lineWidth = 3; c.stroke();
  c.fillStyle = K(p, "rgba(190,214,226,0.55)", "rgba(80,110,160,0.4)"); c.fillRect(x - 160, 60, 320, 300);
  c.fillStyle = K(p, "#3a5a8a", "#c8d4ee"); c.font = "700 26px sans-serif"; c.textAlign = "center"; c.fillText("NaCl 0.9% · 500 mL", x, 300); c.textAlign = "left";
  c.fillStyle = K(p, "#e8eef0", "#2a3a5a"); c.fillRect(x - 22, 400, 44, 60); c.strokeRect(x - 22, 400, 44, 60);
  c.fillStyle = K(p, "rgba(150,170,182,0.45)", "rgba(40,56,90,0.5)"); c.beginPath(); c.roundRect(x - 60, 460, 120, 330, 30); c.fill(); c.strokeStyle = ink(p); c.lineWidth = 3; c.stroke();
  if (lit(p)) { c.strokeStyle = "rgba(255,255,255,0.8)"; c.lineWidth = 6; c.beginPath(); c.moveTo(x - 40, 490); c.lineTo(x - 40, 760); c.stroke(); }
  const lvl = 690 + 3 * Math.sin(t * 2); c.fillStyle = K(p, "rgba(170,200,220,0.7)", "rgba(110,140,200,0.55)"); c.beginPath(); c.moveTo(x - 58, lvl); c.quadraticCurveTo(x, lvl + 6, x + 58, lvl); c.lineTo(x + 58, 770); c.quadraticCurveTo(x, 800, x - 58, 770); c.closePath(); c.fill();
  c.fillStyle = K(p, "#d0dce4", "#2a3a5a"); c.fillRect(x - 6, 460, 12, 30); // the drip tube tip
  // the drop: grows at the tip, falls exactly on [air], next one slower (1.6 s)
  const per = 1.6, q = ((t - W_AIR + per) % per + per) % per / per;
  const fall = q < 0.12 ? q / 0.12 : -1, grow = q < 0.12 ? 0 : (q - 0.12) / 0.88;
  c.fillStyle = K(p, "rgba(196,222,236,0.95)", "rgba(170,200,240,0.9)");
  c.strokeStyle = ink(p); c.lineWidth = 2;
  if (fall >= 0) { const yy = 500 + fall * fall * (lvl - 500); c.beginPath(); c.ellipse(x, yy, 9, 13, 0, 0, TAU); c.fill(); c.stroke(); }
  else { const r = 3 + 9 * grow; c.beginPath(); c.ellipse(x, 492 + r, r * 0.85, r, 0, 0, TAU); c.fill(); c.stroke(); }
  if (lit(p)) { c.fillStyle = "rgba(255,255,255,0.9)"; c.beginPath(); c.arc(x - 3, fall >= 0 ? 500 + fall * fall * (lvl - 500) - 4 : 494 + 6 * grow, 2.5, 0, TAU); c.fill(); }
  { const rq = q < 0.12 ? 0 : Math.min(1, (q - 0.12) / 0.5); if (q >= 0.12 && rq < 1) { c.strokeStyle = K(p, `rgba(255,255,255,${0.8 * (1 - rq)})`, `rgba(170,200,240,${0.7 * (1 - rq)})`); c.lineWidth = 2; c.beginPath(); c.ellipse(x, lvl + 2, 8 + rq * 44, 2 + rq * 5, 0, 0, TAU); c.stroke(); } }
  c.fillStyle = K(p, "rgba(236,244,246,0.9)", "rgba(70,90,130,0.6)"); c.fillRect(x - 14, 790, 28, 30);
  c.strokeStyle = K(p, "rgba(210,224,230,0.95)", "rgba(110,130,170,0.6)"); c.lineWidth = 9; c.beginPath(); c.moveTo(x, 820); c.quadraticCurveTo(x + 10, 1100, x - 60, 1300); c.quadraticCurveTo(x - 150, 1500, x - 360, 1600); c.stroke();
  c.fillStyle = K(p, "#5a8ac0", "#0e1a34"); c.beginPath(); c.roundRect(x - 26, 960, 52, 90, 8); c.fill(); c.strokeStyle = ink(p); c.lineWidth = 2; c.stroke(); c.fillStyle = K(p, "#e8e8e8", "#2a3450"); c.beginPath(); c.arc(x, 1005 + 2 * Math.sin(t * 0.3), 16, 0, TAU); c.fill(); c.stroke();
  // tiny bubbles rising in the line, a hook + the pole on the right
  for (let k = 0; k < 4; k++) { const bq = (t * 0.12 + k * 0.25) % 1; c.fillStyle = K(p, "rgba(255,255,255,0.8)", "rgba(170,200,240,0.6)"); c.beginPath(); c.arc(x + 4 + 6 * bq, 1240 - bq * 380, 3, 0, TAU); c.fill(); }
  c.strokeStyle = K(p, "#c8ccd0", "#2a3450"); c.lineWidth = 16; c.beginPath(); c.moveTo(x + 260, -PAD - 200); c.lineTo(x + 260, H + PAD); c.stroke();
  c.restore();
}
function drawWardClose(c: C2, p: Pal, t: number, L: LayerFn) {
  L(0.8); full(c, p, "wc:back", (g) => wardCloseBack(g, p), 0.5);
  for (let k = 0; k < 14; k++) { const q = (hs(k, 7) + t * 0.025) % 1; c.fillStyle = K(p, "rgba(255,250,236,0.6)", "rgba(150,170,210,0.35)"); c.beginPath(); c.arc(80 + hs(k, 8) * 900 + 14 * Math.sin(t * 0.5 + k), 1500 - q * 1300, 2, 0, TAU); c.fill(); }
  L(1); dripClose(c, p, t);
}
function drawWard(c: C2, p: Pal, _u: number, t: number, L: LayerFn) { if (t < W_AIR) drawWardWide(c, p, t, L); else drawWardClose(c, p, t, L); }
function wardLights(_u: number, t: number): Light[] {
  if (t < W_AIR) return [spot(540, 240, 1100, 0.45, HOSP), cone([230, 620], [520, 1150], 260, 0.4, NOON, 0.45), spot(230, 760, 360, 0.4, NOON), spot(DRIP.x, DRIP.bag + 40, 200, 0.3, HOSP), spot(560, 1000, 420, 0.25, HOSP)];
  return [spot(DC.x, 800, 700, 0.55, HOSP), spot(100, 700, 600, 0.45, NOON), spot(DC.x, 920, 220, 0.3 + 0.1 * settle(t, W_AIR, W_AIR + 0.4, 0, 1), CLOUD)];
}

// =================================================================================================
// 3. GUARDED (27.24-32.85): a) Azarul sits on the edge of the bed facing the window, mother + father behind him; at [keluarga] the
//    mother lays a hand on his shoulder; b) [dijaga] slow push-in on his face (side view, eyes down); c) [siapa1] the window: Broga's
//    ridge in mist (three peaks), blinds, a cup on the sill.
// =================================================================================================
const [GDA, GDB] = SHOT_RANGE("guarded");
const G_KE = CUE("keluarga"), G_DI = snap(CUE("dijaga")), G_SI = snap(CUE("siapa1"));
const GH = Math.round(ADULT * 1.12);
const GAZ = { x: 500, y: 1240, h: GH, sit: Math.round(GH * 0.27) }, GIBU = { x: 285, y: 1330, h: Math.round(GH * 0.95), seed: 62 }, GBAPA = { x: 110, y: 1335, h: GH, seed: 61 };
const GWIN = { x0: 640, y0: 470, x1: 1000, y1: 980 };
function brogaView(g: C2, p: Pal, x0: number, x1: number, yb: number, s: number) {
  // sky, a far range in haze, the three granite-crowned peaks of Broga in a row (grass hatch, shadow sides, boulders, the worn trail),
  // oil palm rows at the foot. Static part; mist + clouds are drawn live.
  vgrad(g, yb - 760 * s, yb + 260 * s, [[0, K(p, "#c8d2d6", "#1e2c4a")], [0.7, K(p, "#ece9de", "#34446a")], [1, K(p, "#f2eee2", "#3a4a70")]], x0, x1);
  const mx = (x0 + x1) / 2, w = x1 - x0;
  hills(g, yb - 150 * s, 16 * s, 17, K(p, "#cdd2ca", "#2a3858"), [[mx - w * 0.55, w * 0.25, 70 * s], [mx + w * 0.55, w * 0.2, 60 * s]], x0, x1);
  vgrad(g, yb - 240 * s, yb - 60 * s, [[0, K(p, "rgba(240,238,228,0)", "rgba(52,70,106,0)")], [1, K(p, "rgba(240,238,228,0.7)", "rgba(52,70,106,0.5)")]], x0, x1);
  const PK: [number, number, number][] = [[mx - w * 0.3, w * 0.12, 200 * s], [mx - w * 0.02, w * 0.11, 245 * s], [mx + w * 0.27, w * 0.12, 285 * s]];
  const P = (x: number) => { let y = yb - 30 * s - 8 * s * Math.sin(x * 0.02 / s); for (const [px, pw, ph] of PK) y -= ph * Math.exp(-Math.pow((x - px) / pw, 2)); return y; };
  const path = () => { g.beginPath(); g.moveTo(x0, yb + 300 * s); for (let x = x0; x <= x1; x += 4) g.lineTo(x, P(x)); g.lineTo(x1, yb + 300 * s); g.closePath(); };
  path(); g.fillStyle = K(p, "#a2a486", "#1e2a46"); g.fill();
  g.save(); path(); g.clip();
  // grass hatch (lalang texture) + shadow side of each peak (right flank)
  for (let k = 0; k < Math.round(w * 1.2); k++) { const x = x0 + hs(k, 301) * w, y = P(x) + 4 * s + Math.pow(hs(k, 302), 1.5) * 360 * s, sl = (hs(k, 305) - 0.5) * 4 * s; g.strokeStyle = hs(k, 303) > 0.5 ? K(p, "rgba(120,122,80,0.35)", "rgba(10,18,34,0.4)") : K(p, "rgba(214,210,170,0.35)", "rgba(52,66,100,0.3)"); g.lineWidth = Math.max(0.8, 1.1 * s); g.beginPath(); g.moveTo(x, y); g.lineTo(x + sl, y - (2 + 3 * hs(k, 304)) * s); g.stroke(); }
  for (const [px, pw, ph] of PK) { const gr = g.createLinearGradient(px - pw * 0.1, 0, px + pw * 2, 0); gr.addColorStop(0, "rgba(0,0,0,0)"); gr.addColorStop(0.35, K(p, "rgba(60,56,40,0.3)", "rgba(0,0,0,0.3)")); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(px - pw * 0.1, P(px) - 10, pw * 2.1, ph + 80 * s);
    g.strokeStyle = K(p, "rgba(60,56,40,0.25)", "rgba(0,0,0,0.25)"); g.lineWidth = 1; for (let k = 0; k < 20; k++) { const hx = px + pw * 0.1 + k * pw * 0.06; g.beginPath(); g.moveTo(hx, P(hx) + 4); g.lineTo(hx + pw * 0.2, P(hx) + ph * 0.6); g.stroke(); } }
  g.restore();
  // granite outcrops along the crests, the worn red trail climbing peak 1 and running along the ridge
  for (const [px, pw] of PK) for (let k = 0; k < 7; k++) { const bx = px + (hs(k, px) - 0.5) * pw * 1.4, sz = (4 + 8 * hs(k, px + 1)) * s, by = P(bx) + sz * 0.6 + 10 * s * hs(k, px + 2);
    g.fillStyle = K(p, "#c4beae", "#2c3a5c"); g.beginPath(); g.ellipse(bx, by, sz * 1.1, sz * 0.75, 0, Math.PI, TAU); g.fill(); g.fillStyle = K(p, "rgba(90,84,70,0.45)", "rgba(0,0,0,0.35)"); g.beginPath(); g.ellipse(bx + sz * 0.3, by, sz * 0.8, sz * 0.4, 0, Math.PI, TAU); g.fill(); } // granite outcrops (tiny at this distance)
  g.strokeStyle = K(p, "rgba(170,100,70,0.45)", "rgba(40,26,40,0.5)"); g.lineWidth = Math.max(1.2, 1.6 * s); g.setLineDash([5 * s, 5 * s]); g.beginPath();
  for (let x = x0 + w * 0.08; x <= PK[2][0]; x += 6) { const y = P(x) + 22 * s + 4 * s * Math.sin(x * 0.05 / s); x === x0 + w * 0.08 ? g.moveTo(x, y + 60 * s * Math.max(0, (PK[0][0] - x) / (w * 0.12))) : g.lineTo(x, y + 60 * s * Math.max(0, (PK[0][0] - x) / (w * 0.12))); } g.stroke(); g.setLineDash([]);
  for (let r = 0; r < 3; r++) for (let k = 0; k < 40; k++) { const x = x0 + k * w / 34 + (r % 2) * w / 68, y = yb - 4 * s + r * 13 * s; g.fillStyle = K(p, r % 2 ? "#6e7a5a" : "#5e6a4c", "#121c32"); g.beginPath(); for (let j = 0; j < 5; j++) { const a = -Math.PI * (0.15 + 0.7 * j / 4); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * 9 * s, y + Math.sin(a) * 9 * s, x + Math.cos(a) * 12 * s, y + Math.sin(a) * 5 * s); } g.lineWidth = Math.max(1, 2 * s); g.strokeStyle = g.fillStyle as string; g.stroke(); }
  g.fillStyle = K(p, "#5e6a4a", "#0e1628"); g.fillRect(x0, yb + 26 * s, w, 400 * s);
}
function gdBack(g: C2, p: Pal) {
  wardRoom(g, p, GWIN, (q) => brogaView(q, p, GWIN.x0, GWIN.x1, 900, 0.75));
  curtain(g, p, -PAD, 120, 276, 1300, 9);
  // bed seen end-on (foot of the bed) behind him, the drip stand, a wall clock, a get-well card on the sill
  g.fillStyle = K(p, "#e8f0ee", "#22304c"); g.beginPath(); g.roundRect(330, 1000, 360, 70, 16); g.fill(); g.strokeStyle = ink(p); g.lineWidth = 2; g.stroke();
  g.fillStyle = K(p, "#c8d8e0", "#1c2a48"); g.fillRect(330, 1040, 360, 60); g.strokeRect(330, 1040, 360, 60);
  g.fillStyle = K(p, "#cfd2d0", "#1a2440"); g.fillRect(330, 1100, 360, 40); g.strokeRect(330, 1100, 360, 40);
  g.strokeStyle = K(p, "#8a8e90", "#141e32"); g.lineWidth = 10; g.beginPath(); g.moveTo(350, 1140); g.lineTo(350, 1300); g.moveTo(670, 1140); g.lineTo(670, 1300); g.stroke();
  for (const x of [350, 670]) { g.fillStyle = K(p, "#2a2a2a", "#04070d"); g.beginPath(); g.arc(x, 1312, 15, 0, TAU); g.fill(); }
  g.strokeStyle = K(p, "#c8ccd0", "#2a3450"); g.lineWidth = 6; g.beginPath(); g.moveTo(600, 1320); g.lineTo(600, 560); g.moveTo(570, 560); g.lineTo(630, 560); g.stroke();
  g.fillStyle = K(p, "rgba(236,244,246,0.85)", "rgba(60,80,120,0.6)"); g.beginPath(); g.roundRect(578, 570, 44, 90, 10); g.fill(); g.strokeStyle = ink(p); g.lineWidth = 1.5; g.stroke();
  g.fillStyle = K(p, "#f2d8c0", "#2a2436"); g.save(); g.translate(GWIN.x0 + 60, GWIN.y1 - 20); g.rotate(-0.1); g.fillRect(-30, -50, 60, 50); g.restore();
  g.fillStyle = K(p, "rgba(220,236,244,0.8)", "rgba(70,90,130,0.6)"); g.fillRect(GWIN.x0 + 130, GWIN.y1 - 46, 34, 46); g.strokeStyle = ink(p); g.strokeRect(GWIN.x0 + 130, GWIN.y1 - 46, 34, 46);
}
function gdLive(c: C2, p: Pal, t: number) {
  c.save(); c.beginPath(); c.rect(GWIN.x0, GWIN.y0 + 160, GWIN.x1 - GWIN.x0, GWIN.y1 - GWIN.y0 - 160); c.clip();
  fogBand(c, p, 820, 50, 0.45, t, 11, GWIN.x0, GWIN.x1); fogBand(c, p, 880, 40, 0.5, t, 13, GWIN.x0, GWIN.x1);
  for (let k = 0; k < 3; k++) bird(c, p, GWIN.x1 - ((t - GDA) * 30 + k * 40) % 400, 680 + k * 12, 6, t * 8 + k, K(p, "#4a4a40", "#0e1626"));
  c.restore();
  { const cx = 230, cy = 520, s = (t * 6) % 360, a = (s / 360) * TAU - Math.PI / 2; c.fillStyle = K(p, "#f4f0e4", "#1a2238"); c.beginPath(); c.arc(cx, cy, 34, 0, TAU); c.fill(); c.strokeStyle = ink(p); c.lineWidth = 3; c.stroke(); c.lineWidth = 2; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(a) * 28, cy + Math.sin(a) * 28); c.stroke(); }
  { const gx = 520 + 40 * move(t % 9, 1, 5, 0, 1), gy = 380 - 20 * move(t % 9, 1, 5, 0, 1); c.save(); c.translate(gx, gy); c.rotate(-0.4); c.fillStyle = K(p, "#c8b490", "#1a2238"); c.beginPath(); c.ellipse(0, 0, 18, 6, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(20, 0, 7, 5, 0, 0, TAU); c.fill(); c.strokeStyle = c.fillStyle as string; c.lineWidth = 2.5; c.beginPath(); c.moveTo(-16, 0); c.quadraticCurveTo(-30, 5 * Math.sin(t * 2), -42, 2); c.stroke(); c.restore(); } // gecko on the wall
  { const sw = 4 * Math.sin(t * 0.7); c.strokeStyle = K(p, "#e8e4d8", "#2a3450"); c.lineWidth = 2; c.beginPath(); c.moveTo(GWIN.x1 - 30, 640); c.quadraticCurveTo(GWIN.x1 - 26 + sw, 720, GWIN.x1 - 30 + sw * 1.4, 780); c.stroke(); }
  { const q = (t % 1.6) / 1.6; c.fillStyle = K(p, "rgba(200,220,230,0.95)", "rgba(150,180,220,0.8)"); c.beginPath(); c.arc(600, 664 + q * 30, 2, 0, TAU); c.fill(); }
}
function drawGuardedWide(c: C2, p: Pal, t: number, L: LayerFn) {
  L(0.85); full(c, p, "gd:back", (g) => gdBack(g, p)); gdLive(c, p, t);
  L(1);
  shadowAt(c, p, GBAPA.x, GBAPA.y, 80); shadowAt(c, p, GIBU.x, GIBU.y, 80); shadowAt(c, p, GAZ.x, 1318, 90);
  keluarga(c, p, GBAPA.x, GBAPA.y, GBAPA.h, p.fig, { dir: 1, head: 0.1, idle: { t, seed: GBAPA.seed, amount: 0.4 } }, { t, role: "bapa", act: "stand", seed: GBAPA.seed });
  const J = stanley(c, p, GAZ.x, GAZ.y, GAZ.h, p.fig, { dir: 1, sit: GAZ.sit, head: 0.14 + 0.04 * Math.sin(t * 0.3), look: -0.06, breath: breathPhase(t), idle: { t, seed: 3, amount: 0.25 } }, { t, act: "listen", weak: 0.35, pack: false });
  jset("gd-az", t, J);
  const k = settle(t, G_KE - 0.2, G_KE + 0.9, 0, 1, 0.04);
  const rest: P2 = [GIBU.x + 0.1 * GIBU.h, GIBU.y - 0.5 * GIBU.h], sh: P2 = [J.sh[0] - 0.05 * GH, J.sh[1] + 0.02 * GH];
  keluarga(c, p, GIBU.x, GIBU.y, GIBU.h, p.fig, { dir: 1, head: lerp(0.15, 0.22, k), lean: 0.06 * k, reachF: [lerp(rest[0], sh[0], k), lerp(rest[1], sh[1], k)], gripF: "open", curlF: 0.45, idle: { t, seed: GIBU.seed, amount: 0.35 } }, { t, role: "ibu", act: "worry", seed: GIBU.seed });
  for (let i = 0; i < 18; i++) { const q = (hs(i, 3) + t * 0.02 * (0.5 + hs(i, 4))) % 1; c.fillStyle = K(p, "rgba(255,250,236,0.6)", "rgba(150,170,210,0.35)"); c.beginPath(); c.arc(GWIN.x0 - q * 520 + 10 * Math.sin(t + i), 620 + hs(i, 5) * 540, 1.6, 0, TAU); c.fill(); }
  L(1.5); blurFg(c, 10, (c) => { c.fillStyle = K(p, "#4a5a64", "#04070d"); c.fillRect(1020, 0, 120, H); });
}
// ---- b) close on his face (side view, eyes down), window glow behind
const GC_H = 2700, GC = { x: 470, y: 890 + Math.round(0.935 * 2700) };
function gcBack(g: C2, p: Pal) {
  g.save(); g.filter = "blur(16px)";
  vgrad(g, -PAD, H + PAD, [[0, K(p, "#e2dcc8", "#121a2c")], [1, K(p, "#a8c4b0", "#0c1624")]]);
  g.fillStyle = K(p, "#f8f6ee", "#3a4a70"); g.fillRect(560, 300, 600, 900);
  for (let y = 300; y < 560; y += 30) { g.fillStyle = K(p, "#d8d2c0", "#1a2238"); g.fillRect(560, y, 600, 16); }
  g.fillStyle = K(p, "#9ea490", "#1e2a46"); g.beginPath(); g.moveTo(560, 1100); g.quadraticCurveTo(800, 880, 1160, 980); g.lineTo(1160, 1200); g.lineTo(560, 1200); g.fill();
  g.fillStyle = K(p, "#c8ccd0", "#2a3450"); g.fillRect(140, -PAD, 20, H + 2 * PAD);
  g.restore();
}
function drawGuardedClose(c: C2, p: Pal, t: number, L: LayerFn) {
  L(0.7); full(c, p, "gc:back", (g) => gcBack(g, p), 0.5);
  for (let k = 0; k < 12; k++) { const q = (hs(k, 9) + t * 0.02) % 1; c.fillStyle = K(p, "rgba(255,250,236,0.7)", "rgba(150,170,210,0.35)"); c.beginPath(); c.arc(600 + hs(k, 10) * 460 + 12 * Math.sin(t * 0.5 + k), 1200 - q * 900, 2.4, 0, TAU); c.fill(); }
  L(1);
  const dn = settle(t, G_DI - 0.1, G_DI + 0.8, 0, 1, 0.03);
  const J = stanley(c, p, GC.x, GC.y, GC_H, p.fig, { dir: 1, head: lerp(0.18, 0.34, dn), eye: lerp(0.3, 0.55, dn), gaze: -0.8, breath: breathPhase(t), idle: { t, seed: 3, amount: 0.12 } }, { t, act: "listen", weak: 0.3, pack: false });
  jset("gc-az", t, J);
}
// ---- c) the window: Broga's ridge in mist
function gwBack(g: C2, p: Pal) {
  // the window frame (the view itself is a separate far layer so mist + clouds can move behind the glass)
  g.fillStyle = K(p, "#e2dcc8", "#121a2c"); g.beginPath(); g.rect(-PAD, -PAD, W + 2 * PAD, H + 2 * PAD); g.rect(1000, 140, -1040, 1220); g.fill("evenodd");
  g.fillStyle = K(p, "#a8c4b0", "#0e1a26"); g.fillRect(-PAD, 1560, W + 2 * PAD, 400); g.fillStyle = K(p, "#7a9484", "#0a1420"); g.fillRect(-PAD, 1556, W + 2 * PAD, 8);
  g.strokeStyle = K(p, "#e8e4d8", "#1c2640"); g.lineWidth = 22; g.strokeRect(-40, 140, 1040, 1220); g.lineWidth = 12; g.beginPath(); g.moveTo(480, 140); g.lineTo(480, 1360); g.stroke();
  g.strokeStyle = ink(p); g.lineWidth = 3; g.strokeRect(-29, 151, 1018, 1198); g.strokeRect(-51, 129, 1062, 1242);
  for (let y = 150; y < 470; y += 22) { g.fillStyle = K(p, "#efe9d8", "#1e2840"); g.fillRect(-30, y, 1020, 15); g.fillStyle = K(p, "rgba(80,70,50,0.35)", "rgba(0,0,0,0.4)"); g.fillRect(-30, y + 14, 1020, 3); }
  g.fillStyle = K(p, "#d8d2c0", "#1a2238"); g.fillRect(-60, 1340, 1140, 40); g.strokeStyle = ink(p); g.lineWidth = 2; g.strokeRect(-60, 1340, 1140, 40);
  // things on the sill: a plastic cup of water, a get-well card, a small bottle of mineral water, a folded towel
  g.fillStyle = K(p, "rgba(220,236,244,0.85)", "rgba(70,90,130,0.6)"); g.beginPath(); g.moveTo(700, 1340); g.lineTo(690, 1240); g.lineTo(770, 1240); g.lineTo(760, 1340); g.closePath(); g.fill(); g.strokeStyle = ink(p); g.lineWidth = 2; g.stroke();
  g.fillStyle = K(p, "rgba(150,190,220,0.6)", "rgba(80,110,160,0.5)"); g.fillRect(696, 1290, 68, 48);
  g.fillStyle = K(p, "#f2d8c0", "#2a2436"); g.save(); g.translate(260, 1340); g.rotate(-0.08); g.fillRect(-50, -90, 100, 90); g.fillStyle = K(p, "#c05a40", "#201828"); g.beginPath(); g.arc(0, -50, 18, 0, TAU); g.fill(); g.restore();
  g.fillStyle = K(p, "rgba(210,232,244,0.8)", "rgba(70,90,130,0.6)"); g.beginPath(); g.roundRect(850, 1180, 54, 160, 10); g.fill(); g.strokeStyle = ink(p); g.stroke(); g.fillStyle = K(p, "#3a7ac0", "#0e1a34"); g.fillRect(850, 1240, 54, 40); g.fillRect(862, 1160, 30, 22);
  g.fillStyle = K(p, "#f4f0e4", "#26324c"); g.beginPath(); g.roundRect(420, 1300, 200, 40, 8); g.fill(); g.strokeStyle = ink(p); g.stroke(); g.strokeStyle = K(p, "#b8c8d0", "#1a2440"); g.lineWidth = 4; g.beginPath(); g.moveTo(430, 1316); g.lineTo(610, 1316); g.stroke();
  // under the sill: socket panel, the call-bell cable, the bed head rail out of focus
  g.fillStyle = K(p, "#ece8dc", "#1a2238"); g.fillRect(140, 1440, 120, 70); g.strokeStyle = ink(p); g.lineWidth = 2; g.strokeRect(140, 1440, 120, 70); g.fillStyle = K(p, "#5a5048", "#0a0f1a"); for (const x of [170, 230]) { g.fillRect(x - 6, 1462, 4, 14); g.fillRect(x + 4, 1462, 4, 14); }
  g.strokeStyle = K(p, "#e8e4d8", "#2a3450"); g.lineWidth = 5; g.beginPath(); g.moveTo(200, 1510); g.bezierCurveTo(240, 1620, 120, 1680, 260, 1800); g.stroke();
  g.save(); g.filter = "blur(10px)"; g.strokeStyle = K(p, "#c8ccd0", "#2a3450"); g.lineWidth = 30; g.beginPath(); g.moveTo(-PAD, 1700); g.lineTo(W + PAD, 1680); g.stroke(); g.lineWidth = 22; g.beginPath(); g.moveTo(-PAD, 1820); g.lineTo(W + PAD, 1810); g.stroke(); g.restore();
}
function drawGuardedWin(c: C2, p: Pal, t: number, L: LayerFn) {
  L(0.6); layer(c, p, "gw:far", -PAD, -PAD, W + 2 * PAD, 1700, 0.8, (g) => brogaView(g, p, -PAD, W + PAD, 1240, 1.6));
  for (let k = 0; k < 4; k++) cloudPuff(c, p, -200 + ((k * 360 + t * 12) % 1500), 420 + k * 60, 320, 0.55, k + 30);
  kite(c, p, 640 + 120 * Math.cos(t * 0.3), 600 + 40 * Math.sin(t * 0.3), 0.8, t);
  fogBand(c, p, 1080, 130, 0.55, t, 15); fogBand(c, p, 1200, 100, 0.6, t, 17); fogBand(c, p, 930, 80, 0.3, t, 19); // Broga's valley mist (always there in this view)
  L(1); full(c, p, "gw:frame", (g) => gwBack(g, p));
  { const sw = 5 * Math.sin(t * 0.7); c.strokeStyle = K(p, "#e8e4d8", "#2a3450"); c.lineWidth = 3; c.beginPath(); c.moveTo(940, 470); c.quadraticCurveTo(944 + sw, 600, 940 + sw * 1.4, 700); c.stroke(); c.fillStyle = c.strokeStyle as string; c.beginPath(); c.arc(940 + sw * 1.4, 706, 7, 0, TAU); c.fill(); }
  for (let k = 0; k < 3; k++) { const a = t * (0.9 + 0.2 * k) + k * 2; c.fillStyle = K(p, "#1a140e", "#03050a"); c.beginPath(); c.ellipse(300 + k * 200 + Math.cos(a) * 40, 1290 + Math.sin(a * 1.4) * 20, 3, 2, 0, 0, TAU); c.fill(); } // gnats at the glass
}
function drawGuarded(c: C2, p: Pal, _u: number, t: number, L: LayerFn) { if (t < G_DI) drawGuardedWide(c, p, t, L); else if (t < G_SI) drawGuardedClose(c, p, t, L); else drawGuardedWin(c, p, t, L); }
function guardedLights(_u: number, t: number): Light[] {
  if (t < G_DI) return [spot(540, 240, 1100, 0.42, HOSP), cone([820, 720], [420, 1200], 300, 0.45, NOON, 0.5), spot(820, 720, 380, 0.5, NOON), spot(GAZ.x + 60, GAZ.y - 0.8 * GH, 320, 0.25, NOON)];
  if (t < G_SI) return [spot(860, 700, 900, 0.6, NOON), spot(GC.x + 150, 840, 420, 0.35, NOON), spot(300, 1400, 700, 0.25, HOSP)];
  return [spot(540, 900, 1200, 0.62, NOON), spot(540, 1100, 500, 0.2, CLOUD), spot(500, 1340, 400, 0.3, HOSP)];
}

// =================================================================================================
// 4. INTERVIEW (32.85-39.14) "katanya": dusk on the red-earth trail. a) wide: SMALL bare footprints go ahead into the lalang, Azarul
//    follows them slowly (walkPhase, dazed); b) [temu] tracking close on the feet: his shoes land in the small prints; c) [budak] the
//    trail meets a wall of lalang; [berpurdah] the prints END at the grass, the grass still closing as if something just went through.
// =================================================================================================
const [INA, INB] = SHOT_RANGE("interview");
const I_TE = snap(CUE("temu")), I_BU = snap(CUE("budak")), I_BP = snap(CUE("berpurdah"));
const ISTR = 0.7;
const iph = (t: number) => walkPhase(t) ?? (2 * Math.PI * (t - INA)) / 1.5;
const IA_H = ADULT, IA_Y = 1215, IA_X0 = 120 - walkDistance(iph(INA), IA_H, { stride: ISTR });
const IA_PL = plants(IA_H, ISTR, 0, 9);
const ia_trailY = (x: number) => IA_Y - (x - 540) * 0.02;
const iaCl = clumps(60, -PAD, W + PAD, 960, 1120, 90, 170, 821, 0.6);
const iaWall = clumps(16, 940, W + PAD, 1100, 1260, 380, 520, 822, 0.8);
const iaNear = clumps(26, -PAD, W + PAD, 1490, 1760, 150, 260, 823, 0.5);
function duskSky(g: C2, p: Pal, y1: number) {
  vgrad(g, -PAD, y1, [[0, K(p, "#b48c80", "#140c1c")], [0.5, K(p, "#e0a878", "#2a1626")], [1, K(p, "#f6d4a0", "#4a2a2e")]]);
  for (let k = 0; k < 8; k++) { g.fillStyle = K(p, "rgba(250,200,160,0.45)", "rgba(80,40,50,0.4)"); g.beginPath(); g.ellipse(-100 + hs(k, 3) * 1300, 200 + k * 70, 200 + 140 * hs(k, 4), 8 + 6 * hs(k, 5), 0, 0, TAU); g.fill(); }
}
function iaBack(g: C2, p: Pal) {
  duskSky(g, p, 1100);
  g.fillStyle = K(p, "#fff0c8", "#ffd8a0"); g.beginPath(); g.arc(800, 760, 46, 0, TAU); g.fill();
  hills(g, 860, 30, 23, K(p, "#b07a64", "#2a1626"), [[200, 200, 60]]);
  hills(g, 930, 24, 25, K(p, "#8a5a4a", "#1e1020"), [[-60, 180, 180], [300, 150, 120]]);
  vgrad(g, 880, 1010, [[0, K(p, "rgba(250,210,170,0)", "rgba(90,50,60,0)")], [1, K(p, "rgba(250,210,170,0.7)", "rgba(90,50,60,0.5)")]]);
  // the slope: lalang ground, two granite boulders, a lone tree
  g.fillStyle = K(p, "#9a7a4a", "#160e1a"); g.beginPath(); g.moveTo(-PAD, 1010); g.quadraticCurveTo(400, 980, W + PAD, 1000); g.lineTo(W + PAD, H + PAD); g.lineTo(-PAD, H + PAD); g.fill();
  granite(g, p, 260, 1060, 260, 170, 131, { tone: 1 }); granite(g, p, 700, 1040, 170, 110, 132, { tone: 2 });
  g.strokeStyle = K(p, "#3a2418", "#05030a"); g.lineWidth = 10; g.beginPath(); g.moveTo(470, 1040); g.quadraticCurveTo(480, 900, 450, 820); g.moveTo(468, 930); g.quadraticCurveTo(520, 880, 560, 860); g.moveTo(455, 860); g.lineTo(410, 800); g.stroke();
  g.fillStyle = K(p, "#4a3022", "#07040c"); for (let k = 0; k < 46; k++) { const tip: P2 = [[560, 860], [410, 800], [450, 820]][k % 3] as P2; g.beginPath(); g.ellipse(tip[0] + (hs(k, 7) - 0.5) * 120, tip[1] - 10 + (hs(k, 8) - 0.5) * 60, 10 + 12 * hs(k, 9), 5 + 5 * hs(k, 10), hs(k, 11) * 3, 0, TAU); g.fill(); }
  // the red-earth trail across the frame, rising a little to the right, roots, stones, eroded steps
  g.fillStyle = EARTH(p, 0); g.beginPath(); g.moveTo(-PAD, ia_trailY(-PAD) - 40); g.lineTo(W + PAD, ia_trailY(W + PAD) - 40); g.lineTo(W + PAD, ia_trailY(W + PAD) + 70); g.lineTo(-PAD, ia_trailY(-PAD) + 70); g.closePath(); g.fill();
  for (let k = 0; k < 160; k++) { const x = -PAD + hs(k, 41) * (W + 2 * PAD), y = ia_trailY(x) - 36 + hs(k, 42) * 100; g.fillStyle = EARTH(p, 1 + (k % 3)); g.beginPath(); g.ellipse(x, y, 3 + 6 * hs(k, 43), 1.5 + 2 * hs(k, 44), 0, 0, TAU); g.fill(); }
  g.strokeStyle = K(p, "#5a2e1a", "#0a0610"); g.lineWidth = 6; for (let k = 0; k < 6; k++) { const x = -60 + k * 200 + 40 * hs(k, 45); g.beginPath(); g.moveTo(x - 50, ia_trailY(x) + 52); g.quadraticCurveTo(x + 10, ia_trailY(x) + 40, x + 70, ia_trailY(x) + 62); g.stroke(); }
  g.strokeStyle = K(p, "rgba(255,220,180,0.4)", "rgba(60,30,40,0.5)"); g.lineWidth = 2; g.beginPath(); g.moveTo(-PAD, ia_trailY(-PAD) - 40); g.lineTo(W + PAD, ia_trailY(W + PAD) - 40); g.stroke();
}
function iaPrints(c: C2, p: Pal, t: number, x0: number, Hh: number, pl: { g: number; ph: number }[], ty: (x: number) => number, xmax: number, ph: number) {
  const len = 0.105 * Hh, shoe = 0.15 * Hh;
  for (const q of pl) {
    const x = x0 + q.g + 0.039 * Hh; if (x > xmax) continue;
    const y = ty(x) + (Math.round(q.ph / Math.PI) % 2 ? 4 : -4);
    smallPrint(c, p, x, y, len, 1, 0.42);
    if (ph >= q.ph + 0.3) shoePrint(c, p, x - 4, y, shoe, clamp((ph - q.ph - 0.3) / 0.6), 0.42);
  }
  void t;
}
function drawInterviewWide(c: C2, p: Pal, t: number, L: LayerFn) {
  const cr = cricketsOn(t), ph = iph(t);
  L(0.55); full(c, p, "ia:back", (g) => iaBack(g, p), 0.8);
  for (let k = 0; k < 6; k++) bird(c, p, 1100 - ((t - INA) * 60 + k * 90) % 1300, 560 + 30 * Math.sin(k * 1.7 + t * 0.6), 8, t * 10 + k, K(p, "#3a2018", "#05030a")); // swifts
  for (let k = 0; k < 4; k++) { const q = ((t - INA) * 0.12 + k * 0.25) % 1; bird(c, p, 300 + q * 600, 820 - q * 260 + 20 * Math.sin(t * 3 + k), 5, t * 16 + k, K(p, "#2a1810", "#04020a")); } // bats leaving the hill
  fogBand(c, p, 960, 70, 0.6 * mist(t), t, 21);
  L(0.85); drawClumps(c, p, iaCl, t, 0.9, 1.6);
  gnats(c, p, 640, 900, 40, 18, t, 3);
  L(1);
  // the prints (small, bare) ahead; behind him his shoe prints sit around them
  iaPrints(c, p, t, IA_X0, IA_H, IA_PL, ia_trailY, 930, ph);
  const x = IA_X0 + walkDistance(ph, IA_H, { stride: ISTR });
  shadowAt(c, p, x + 10, ia_trailY(x) + 6, 70);
  const J = stanley(c, p, x, ia_trailY(x), IA_H, p.fig, { dir: 1, walk: ph, stride: ISTR, head: 0.3, eye: 0.35, lean: 0.03, gripF: "relaxed", gripB: "relaxed", curlF: 0.4, curlB: 0.4, idle: { t, seed: 3, amount: 0.2 } }, { t, act: "listen", weak: 0.2, pack: true });
  jset("ia-az", t, J);
  // the lalang wall at the right that the prints head into
  drawClumps(c, p, iaWall, t, 1.1, 2.6);
  for (let k = 0; k < 10; k++) firefly(c, p, 700 + hs(k, 51) * 400 + 14 * Math.sin(t * 0.5 + k), 980 + hs(k, 52) * 220, t, k + 60, 0.4 + 0.6 * cr);
  for (let k = 0; k < 2; k++) dragonfly(c, p, 300 + 300 * k + 60 * Math.sin(t * 0.7 + k), 1000 + 30 * Math.sin(t * 1.1 + k), 1.1, t, 0.2 * Math.sin(t + k));
  fluff(c, p, t, 30, -PAD, W + PAD, 750, 1250, 31, 1.2);
  grasshopper(c, p, 820, 1270, 1.2, t, 2.8, 3);
  L(1.3); drawClumps(c, p, iaNear, t, 1.2, 3);
  L(1.6); blurFg(c, 8, (c) => { lalang(c, p, -30, 1960, 520, 16, windAt(t, 0, 1.4), 931, K(p, "#2a1a10", "#02010a"), 0.6, 5); });
  katanya(c, p, t);
}
// ---- b) tracking close on the feet: the shoes land in the small prints
const IB_H = 2600, IB_X = 430, IB_Y = 1030;
const ib_off = (t: number) => walkDistance(iph(t), IB_H, { stride: ISTR });
const IB_PL = plants(IB_H, ISTR, 0, 9);
const IB_O0 = ib_off(I_TE) - 900, IB_O1 = ib_off(I_BU) + 900;
function ibGround(g: C2, p: Pal) {
  // ground coordinates: x = IB_X + groundDistance. Red earth with pebbles, roots, leaves, grass edges along the far side
  const x0 = IB_X + IB_O0 - PAD, x1 = IB_X + IB_O1 + W + PAD;
  vgrad(g, IB_Y - 80, H + PAD, [[0, EARTH(p, 3)], [0.1, EARTH(p, 0)], [1, EARTH(p, 1)]], x0, x1);
  const n = Math.round((x1 - x0) / 3);
  for (let k = 0; k < n; k++) { const x = x0 + hs(k, 61) * (x1 - x0), yq = hs(k, 62), y = IB_Y - 60 + Math.pow(yq, 1.4) * 1000, s = 0.6 + 2.4 * yq; g.fillStyle = k % 5 === 0 ? K(p, "#d8c8b0", "#2a2436") : EARTH(p, 1 + (k % 3)); g.beginPath(); g.ellipse(x, y, (3 + 5 * hs(k, 63)) * s, (1.6 + 2.4 * hs(k, 64)) * s, 0, 0, TAU); g.fill(); }
  for (let k = 0; k < Math.round((x1 - x0) / 260); k++) { const x = x0 + k * 260 + 80 * hs(k, 65), y = IB_Y + 120 + 500 * hs(k, 66); g.strokeStyle = K(p, "#5a2e1a", "#0a0610"); g.lineWidth = 10 + 16 * hs(k, 67); g.beginPath(); g.moveTo(x - 200, y + 30); g.quadraticCurveTo(x, y - 30, x + 220, y + 40); g.stroke(); if (lit(p)) { g.strokeStyle = "rgba(255,220,180,0.4)"; g.lineWidth = 3; g.beginPath(); g.moveTo(x - 190, y + 20); g.quadraticCurveTo(x, y - 40, x + 210, y + 30); g.stroke(); } }
  for (let k = 0; k < Math.round((x1 - x0) / 40); k++) { const x = x0 + hs(k, 68) * (x1 - x0), y = IB_Y + 60 + hs(k, 69) * 800, a = hs(k, 70) * TAU, s = 1.5 + 2.5 * hs(k, 71); g.save(); g.translate(x, y); g.rotate(a); g.scale(1, 0.45); g.fillStyle = K(p, ["#8a6a3a", "#6e5030", "#a0804a"][k % 3], "#120c18"); g.beginPath(); g.moveTo(-10 * s, 0); g.quadraticCurveTo(0, -6 * s, 10 * s, 0); g.quadraticCurveTo(0, 6 * s, -10 * s, 0); g.fill(); g.restore(); }
}
function ibWall(g: C2, p: Pal) {
  const x0 = IB_X + 0.55 * IB_O0 - PAD - 200, x1 = IB_X + 0.55 * IB_O1 + W + PAD + 200;
  duskSky(g, p, IB_Y); g.fillStyle = K(p, "#e0a878", "#2a1626"); g.fillRect(x0, -PAD, x1 - x0, IB_Y);
  vgrad(g, -PAD, IB_Y, [[0, K(p, "#b48c80", "#140c1c")], [1, K(p, "#f2c896", "#4a2a2e")]], x0, x1);
  for (let k = 0; k < Math.round((x1 - x0) / 22); k++) { const x = x0 + k * 22 + 10 * hs(k, 81); tuftS(g, x, IB_Y + 10, 260 + 260 * hs(k, 82), 9, 0.08 * (hs(k, 83) - 0.3), GRASS(p, k), 830 + k, 4); }
}
function drawInterviewClose(c: C2, p: Pal, t: number, L: LayerFn) {
  const ph = iph(t), off = ib_off(t);
  L(0.7); c.save(); c.translate(-0.55 * off, 0); layer(c, p, "ib:wall", IB_X + 0.55 * IB_O0 - PAD - 200, -PAD, (0.55 * (IB_O1 - IB_O0)) + W + 2 * PAD + 400, IB_Y + PAD + 30, 0.6, (g) => ibWall(g, p)); c.restore();
  // live lalang heads above the wall line (sway), fluff, gnats in the low sun
  c.save(); c.translate(-0.55 * off, 0); for (let k = 0; k < 24; k++) { const gx = IB_X + 0.55 * IB_O0 + k * 130 + 40 * hs(k, 91); if (gx - 0.55 * off < -400 || gx - 0.55 * off > W + 400) continue; lalang(c, p, gx, IB_Y + 10, 520 + 140 * hs(k, 92), 6, windAt(t, gx, 1.2), 940 + k, GRASS(p, k), 1, 4); } c.restore();
  fluff(c, p, t, 20, -PAD, W + PAD, 300, 950, 41, 2);
  fogBand(c, p, IB_Y - 40, 60, 0.4 * mist(t), t, 23);
  L(1); c.save(); c.translate(-off, 0);
  layer(c, p, "ib:ground", IB_X + IB_O0 - PAD, IB_Y - 80, (IB_O1 - IB_O0) + W + 2 * PAD, H + PAD - IB_Y + 80, 0.6, (g) => ibGround(g, p));
  // the small prints (ground coordinates) and his shoe prints after each step
  for (const q of IB_PL) {
    const gx = IB_X + q.g + 0.039 * IB_H, y = IB_Y + 8 + (Math.round(q.ph / Math.PI) % 2 ? 10 : -6);
    smallPrint(c, p, gx, y, 0.085 * IB_H, 1, 0.3, K(p, "rgba(46,14,6,0.78)", "rgba(0,0,0,0.7)"));
    if (ph >= q.ph + 0.3) shoePrint(c, p, gx - 6, y, 0.15 * IB_H, clamp((ph - q.ph - 0.3) / 0.6), 0.3);
  }
  for (let k = 0; k < 12; k++) { const ax = IB_X + IB_O0 + 200 + k * 260 + ((t * 20) % 60); ant(c, p, ax, IB_Y + 300 + 160 * hs(k, 95), 2); }
  c.restore();
  const J = stanley(c, p, IB_X, IB_Y, IB_H, p.fig, { dir: 1, walk: ph, stride: ISTR, head: 0.3, gripF: "relaxed", gripB: "relaxed", curlF: 0.4, curlB: 0.4, idle: { t, seed: 3, amount: 0.15 } }, { t, act: "listen", weak: 0.2, pack: true });
  jset("ib-az", t, J);
  // dust kicked up at each landing (eased puff)
  for (const q of IB_PL) { const d = ph - q.ph; if (d < 0 || d > 1.6) continue; const k = d / 1.6, gx = IB_X + q.g + 0.039 * IB_H - off; c.fillStyle = K(p, `rgba(230,170,120,${0.35 * (1 - k)})`, `rgba(80,40,40,${0.3 * (1 - k)})`); for (let j = 0; j < 5; j++) { c.beginPath(); c.arc(gx - 60 + j * 34, IB_Y - 10 - k * 40 - 10 * hs(j, 3), 12 + 30 * k, 0, TAU); c.fill(); } }
  L(1.6); blurFg(c, 10, (c) => { c.translate(-1.5 * off, 0); for (let k = 0; k < 30; k++) { const gx = IB_X + 1.5 * IB_O0 + k * 300 + 80 * hs(k, 97); if (gx - 1.5 * off < -400 || gx - 1.5 * off > W + 400) continue; lalang(c, p, gx, H + 120, 360, 10, windAt(t, gx, 1.3), 960 + k, K(p, "#2a1a10", "#02010a"), 0.4, 6); } });
  katanya(c, p, t);
}
// ---- c) the prints end at the lalang wall
const IC_H = Math.round(ADULT * 1.04), IC_Y = 1225, IC_X0 = -60 - walkDistance(iph(I_BU), IC_H, { stride: ISTR });
const IC_PL = plants(IC_H, ISTR, 0, 12);
const IC_END = 790; // where the prints stop: the foot of the grass
const ic_trailY = (x: number) => IC_Y - (x - 540) * 0.015;
const icCl = clumps(50, -PAD, W + PAD, 960, 1100, 100, 180, 841, 0.6);
const icWall = clumps(26, 760, W + PAD, 1150, 1290, 420, 560, 842, 0.85);
const icNear = clumps(24, -PAD, W + PAD, 1490, 1760, 150, 260, 843, 0.5);
function drawInterviewEnd(c: C2, p: Pal, t: number, L: LayerFn) {
  const cr = cricketsOn(t), ph = iph(t);
  L(0.55); full(c, p, "ia:back", (g) => iaBack(g, p), 0.8);
  for (let k = 0; k < 5; k++) bird(c, p, 1100 - ((t - INA) * 60 + k * 90) % 1300, 560 + 30 * Math.sin(k * 1.7 + t * 0.6), 8, t * 10 + k, K(p, "#3a2018", "#05030a"));
  fogBand(c, p, 960, 70, 0.6 * mist(t), t, 25);
  L(0.85); drawClumps(c, p, icCl, t, 0.9, 1.6);
  L(1);
  // the prints: from the left to the grass foot, then nothing
  const pass = 1 - move(t, I_BP - 0.1, INB + 0.6, 0, 0.8); // the gap in the grass, slowly closing after [berpurdah] // the gap in the grass, still closing
  for (const q of IC_PL) { const x = IC_X0 + q.g + 0.039 * IC_H; if (x > IC_END) continue; const y = ic_trailY(x) + (Math.round(q.ph / Math.PI) % 2 ? 4 : -4); smallPrint(c, p, x, y, 0.105 * IC_H, 1, 0.42); if (ph >= q.ph + 0.3) shoePrint(c, p, x - 4, y, 0.15 * IC_H, clamp((ph - q.ph - 0.3) / 0.6), 0.42); }
  // the last two prints: half covered by a bent grass blade
  const bend = (x: number, _y: number) => { const d = (x - (IC_END + 60)) / 90; return 0.55 * pass * Math.exp(-d * d) * (x < IC_END + 60 ? -1 : 1); };
  const x = IC_X0 + walkDistance(ph, IC_H, { stride: ISTR });
  shadowAt(c, p, x + 10, ic_trailY(x) + 6, 70);
  const stop = move(t, I_BP - 0.2, INB, 0, 1);
  const J = stanley(c, p, x, ic_trailY(x), IC_H, p.fig, { dir: 1, walk: ph, stride: ISTR, head: lerp(0.3, 0.05, stop), eye: lerp(0.35, 0.1, stop), lean: 0.03, gripF: "relaxed", gripB: "relaxed", curlF: 0.4, curlB: 0.4, idle: { t, seed: 3, amount: 0.2 } }, { t, act: "listen", weak: 0.2, pack: true });
  jset("ic-az", t, J);
  drawClumps(c, p, icWall, t, 1.1 + 0.6 * pass, 2.8, bend);
  // seeds shaken off the parted grass drifting down (eased, fewer as it settles)
  for (let k = 0; k < 14; k++) { const q = ((t - I_BP + 2 + k * 0.17) * 0.25) % 1; c.fillStyle = K(p, `rgba(255,252,242,${0.8 * pass})`, `rgba(120,140,180,${0.5 * pass})`); c.beginPath(); c.arc(IC_END + 40 + 50 * Math.sin(k * 2.3 + q * 3), 820 + q * 380, 2, 0, TAU); c.fill(); }
  for (let k = 0; k < 10; k++) firefly(c, p, 640 + hs(k, 53) * 440 + 14 * Math.sin(t * 0.5 + k), 960 + hs(k, 54) * 240, t, k + 80, 0.4 + 0.6 * cr);
  fluff(c, p, t, 24, -PAD, W + PAD, 750, 1250, 33, 1.2);
  L(1.3); drawClumps(c, p, icNear, t, 1.2, 3);
  L(1.6); blurFg(c, 8, (c) => { lalang(c, p, -30, 1960, 520, 16, windAt(t, 0, 1.4), 951, K(p, "#2a1a10", "#02010a"), 0.6, 5); });
  katanya(c, p, t);
}
function drawInterview(c: C2, p: Pal, _u: number, t: number, L: LayerFn) { if (t < I_TE) drawInterviewWide(c, p, t, L); else if (t < I_BU) drawInterviewClose(c, p, t, L); else drawInterviewEnd(c, p, t, L); }
function interviewLights(_u: number, t: number): Light[] {
  if (t < I_TE) return [spot(800, 760, 900, 0.55, DUSK), cone([900, 760], [400, 1200], 300, 0.35, DUSK, 0.5), spot(400, 1150, 500, 0.3, SUN), spot(860, 1200, 340, 0.25, DUSK)];
  if (t < I_BU) return [spot(900, 400, 1100, 0.55, DUSK), spot(IB_X + 200, IB_Y + 60, 600, 0.4, SUN), spot(540, 1600, 800, 0.25, DUSK)];
  return [spot(800, 760, 900, 0.55, DUSK), spot(IC_END + 40, 1150, 340, 0.35 + 0.05 * Math.sin(t * 0.8), SUN), spot(300, 1150, 500, 0.3, DUSK)];
}

// =================================================================================================
// 5. CAVE (39.14-44.19) "katanya": a) the mouth of a large sandy cave among granite boulders, a warm glow inside, small prints going in,
//    Azarul at the entrance (breathPhase); b) [gua2] closer: over his shoulder into the glow; c) [keluarga2] inside: EMPTY, only pale
//    cloths draped over a line, stirring in a draught; [putih] the cloth glows white.
// =================================================================================================
const [CVA, CVB] = SHOT_RANGE("cave");
const C_GU = snap(CUE("gua")), C_G2 = snap(CUE("gua2")), C_KE = snap(CUE("keluarga2")), C_PU = CUE("putih");
const MOUTH = { x: 600, y: 1160, w: 380, h: 470 };
const CA_AZ = { x: 205, y: 1290, h: ADULT };
function mouthPath(g: C2, cx: number, yb: number, w: number, h: number) { g.beginPath(); g.moveTo(cx - w / 2, yb); g.quadraticCurveTo(cx - w * 0.55, yb - h * 0.9, cx - w * 0.1, yb - h); g.quadraticCurveTo(cx + w * 0.4, yb - h * 1.02, cx + w * 0.52, yb - h * 0.55); g.quadraticCurveTo(cx + w * 0.56, yb - h * 0.2, cx + w / 2, yb); g.closePath(); }
function caveExterior(g: C2, p: Pal, s: number, ox: number, oy: number) {
  // dusk sky (dim), boulder pile with the dark mouth; static
  g.save(); g.translate(ox, oy); g.scale(s, s);
  vgrad(g, -PAD / s - 400, 1000, [[0, K(p, "#8a6a66", "#0e0a16")], [1, K(p, "#c88e6a", "#2a1622")]], -PAD / s - 400, (W + PAD) / s + 400);
  hills(g, 860, 24, 27, K(p, "#7a5048", "#1a0e18"), [], -PAD / s - 400, (W + PAD) / s + 400);
  g.fillStyle = K(p, "#a88a5a", "#140c16"); g.fillRect(-PAD / s - 400, 900, (W + 2 * PAD) / s + 800, 1400);
  granite(g, p, 980, 1180, 640, 700, 151, { tone: 1, lichen: 0.9 }); granite(g, p, 170, 1170, 600, 640, 152, { tone: 0, lichen: 0.9 });
  granite(g, p, 600, 760, 860, 440, 153, { tone: 2, lichen: 1, grass: false });
  granite(g, p, -80, 1250, 300, 260, 154, { tone: 1 }); granite(g, p, 1180, 1260, 300, 240, 155, { tone: 2 });
  // the mouth: deep dark with warm inner light (lit pass is lit by the light map; the dark pass gets a glow at draw time)
  mouthPath(g, MOUTH.x, MOUTH.y, MOUTH.w, MOUTH.h); const gr = g.createRadialGradient(MOUTH.x, MOUTH.y - 120, 20, MOUTH.x, MOUTH.y - 160, MOUTH.h);
  gr.addColorStop(0, K(p, "#f6d29a", "#3a2418")); gr.addColorStop(0.45, K(p, "#9a6a40", "#140a10")); gr.addColorStop(1, K(p, "#2a1a12", "#030206")); g.fillStyle = gr; g.fill(); g.strokeStyle = ink(p); g.lineWidth = 5; g.stroke();
  // sand floor inside the mouth + the apron outside, ripples
  g.save(); mouthPath(g, MOUTH.x, MOUTH.y, MOUTH.w, MOUTH.h); g.clip(); g.fillStyle = K(p, "#e8c890", "#2a1a1a"); g.beginPath(); g.ellipse(MOUTH.x, MOUTH.y + 10, MOUTH.w * 0.5, 70, 0, 0, TAU); g.fill(); g.restore();
  g.fillStyle = K(p, "#dcc08a", "#1c1218"); g.beginPath(); g.moveTo(MOUTH.x - MOUTH.w * 0.6, MOUTH.y - 6); g.quadraticCurveTo(MOUTH.x, MOUTH.y - 20, MOUTH.x + MOUTH.w * 0.6, MOUTH.y - 6); g.lineTo(W + 300, 1420); g.lineTo(-300, 1420); g.closePath(); g.fill();
  g.strokeStyle = K(p, "rgba(150,110,60,0.5)", "rgba(0,0,0,0.4)"); g.lineWidth = 2; for (let k = 0; k < 14; k++) { const y = MOUTH.y + 10 + k * 18; g.beginPath(); g.moveTo(MOUTH.x - 300 - k * 30, y); for (let x = MOUTH.x - 300 - k * 30; x < MOUTH.x + 300 + k * 30; x += 30) g.quadraticCurveTo(x + 7, y - 4, x + 15, y); g.stroke(); }
  // roots hanging over the lip, ferns in the cracks, lalang either side
  g.strokeStyle = K(p, "#4a3022", "#06040a"); for (let k = 0; k < 11; k++) { const x = MOUTH.x - 160 + k * 30 + 14 * hs(k, 3), L0 = 30 + 190 * Math.pow(hs(k, 4), 1.6), y0 = MOUTH.y - MOUTH.h + 10 + 30 * Math.abs(k - 5) / 5, wv = 18 * (hs(k, 6) - 0.5); g.lineWidth = 1.5 + 4 * hs(k, 5); g.beginPath(); g.moveTo(x, y0); g.bezierCurveTo(x + wv, y0 + L0 * 0.3, x - wv, y0 + L0 * 0.65, x + wv * 0.5, y0 + L0); g.stroke(); if (hs(k, 8) > 0.5) { g.lineWidth = 1; g.beginPath(); g.moveTo(x + wv * 0.2, y0 + L0 * 0.4); g.quadraticCurveTo(x + 20, y0 + L0 * 0.5, x + 14, y0 + L0 * 0.7); g.stroke(); } }
  for (let k = 0; k < 7; k++) tuftS(g, 160 + k * 150, 1240 + 30 * hs(k, 9), 60 + 40 * hs(k, 10), 9, 0.06, GRASS(p, k), 160 + k, 2.4);
  g.restore();
}
const caCl = clumps(26, -PAD, W + PAD, 1430, 1720, 140, 240, 851, 0.6);
function drawCaveWide(c: C2, p: Pal, t: number, L: LayerFn) {
  const br = breathPhase(t), cr = cricketsOn(t);
  L(0.9); full(c, p, "ca:ext", (g) => caveExterior(g, p, 1, 0, 0));
  glow(c, p, MOUTH.x, MOUTH.y - 160, 320, "255,170,90", 0.45 + 0.04 * Math.sin(t * 1.3));
  // the small prints over the apron, into the mouth
  for (let k = 0; k < 9; k++) { const f = k / 8, x = lerp(320, MOUTH.x - 10, f), y = lerp(1290, MOUTH.y + 6, f) + (k % 2 ? 6 : -6), s = lerp(1, 0.6, f); smallPrint(c, p, x, y, 74 * s, 1 - 0.3 * f, 0.4, K(p, "rgba(120,70,36,0.6)", "rgba(0,0,0,0.6)")); }
  // drips at the lip, moths drawn to the glow, a bat in and out, dust
  for (let k = 0; k < 4; k++) { const q = ((t * 0.7 + k * 0.29) % 1), x = MOUTH.x - 120 + k * 80, y0 = MOUTH.y - MOUTH.h + 40; c.fillStyle = K(p, "rgba(255,236,200,0.8)", "rgba(255,190,120,0.6)"); c.beginPath(); c.ellipse(x, y0 + q * q * 400, 2, 4, 0, 0, TAU); c.fill(); }
  for (let k = 0; k < 4; k++) { const a = t * (1.3 + 0.2 * k) + k * 2; moth(c, p, MOUTH.x + Math.cos(a) * (90 + k * 20), MOUTH.y - 260 + Math.sin(a * 1.4) * 60, 0.9, t, k); }
  { const q = ((t - CVA) * 0.35) % 1, x = MOUTH.x + 40 + q * 600, y = MOUTH.y - 360 - Math.sin(q * Math.PI) * 300; bird(c, p, x, y, 10, t * 14, K(p, "#1a100c", "#020106")); }
  L(1);
  shadowAt(c, p, CA_AZ.x + 10, CA_AZ.y, 70);
  const J = stanley(c, p, CA_AZ.x, CA_AZ.y, CA_AZ.h, p.fig, { dir: 1, breath: br, head: 0.02 + 0.04 * Math.sin(br), lean: -0.02 + 0.015 * Math.sin(br), gripF: "relaxed", gripB: "fist", idle: { t, seed: 5, amount: 0.3 } }, { t, act: "listen", weak: 0.2, pack: true });
  jset("ca-az", t, J);
  for (let k = 0; k < 8; k++) firefly(c, p, 100 + hs(k, 61) * 900 + 14 * Math.sin(t * 0.5 + k), 1150 + hs(k, 62) * 300, t, k + 100, 0.4 + 0.6 * cr);
  L(1.3); drawClumps(c, p, caCl, t, 0.9, 3);
  L(1.6); blurFg(c, 8, (c) => { lalang(c, p, 1100, 1960, 560, 16, windAt(t, 900, 1.2), 961, K(p, "#2a1a10", "#02010a"), 0.6, 5); });
  katanya(c, p, t);
}
// ---- b) closer: over his shoulder into the glow
const CB_AZ = { x: 150, y: 1830, h: MED };
function drawCaveMouth(c: C2, p: Pal, t: number, L: LayerFn) {
  const br = breathPhase(t);
  L(0.95); full(c, p, "cb:ext", (g) => caveExterior(g, p, 1.7, -420, -900));
  const mx = -420 + MOUTH.x * 1.7, my = -900 + (MOUTH.y - 160) * 1.7;
  glow(c, p, mx, my, 520, "255,170,90", 0.5 + 0.05 * Math.sin(t * 1.3));
  for (let k = 0; k < 7; k++) { const f = k / 6, x = lerp(330, mx - 10, f), y = lerp(1560, -900 + MOUTH.y * 1.7 + 10, f) + (k % 2 ? 8 : -8), s = lerp(1.7, 1.0, f); smallPrint(c, p, x, y, 74 * s, 1 - 0.3 * f, 0.4, K(p, "rgba(120,70,36,0.6)", "rgba(0,0,0,0.6)")); }
  for (let k = 0; k < 24; k++) { const q = (hs(k, 7) + t * 0.03 * (0.5 + hs(k, 8))) % 1; c.fillStyle = K(p, "rgba(255,236,200,0.7)", "rgba(255,190,120,0.5)"); c.beginPath(); c.arc(mx - 300 + hs(k, 9) * 600 + 16 * Math.sin(t * 0.5 + k), my + 300 - q * 600, 2, 0, TAU); c.fill(); }
  for (let k = 0; k < 3; k++) { const a = t * (1.2 + 0.2 * k) + k * 2; moth(c, p, mx + Math.cos(a) * (140 + k * 30), my - 200 + Math.sin(a * 1.4) * 80, 1.4, t, k); }
  L(1);
  const J = stanley(c, p, CB_AZ.x, CB_AZ.y, CB_AZ.h, p.fig, { dir: 1, breath: br, head: 0.0 + 0.05 * Math.sin(br), lean: -0.03 + 0.02 * Math.sin(br), gripF: "fist", gripB: "relaxed", idle: { t, seed: 5, amount: 0.25 } }, { t, act: "listen", weak: 0.2, pack: true });
  jset("cb-az", t, J);
  L(1.6); blurFg(c, 10, (c) => { lalang(c, p, 1100, 1980, 640, 18, windAt(t, 900, 1.2), 971, K(p, "#2a1a10", "#02010a"), 0.6, 6); });
  katanya(c, p, t);
}
// ---- c) inside: empty, pale cloths draped over a line
const LINE = { a: [130, 690] as P2, b: [960, 650] as P2, sag: 70 };
const lineAt = (f: number): P2 => { const q = 1 - f, m: P2 = [(LINE.a[0] + LINE.b[0]) / 2, (LINE.a[1] + LINE.b[1]) / 2 + LINE.sag * 2]; return [q * q * LINE.a[0] + 2 * q * f * m[0] + f * f * LINE.b[0], q * q * LINE.a[1] + 2 * q * f * m[1] + f * f * LINE.b[1]]; };
const CLOTHS = [{ f: 0.16, w: 104, len: 320 }, { f: 0.33, w: 126, len: 390 }, { f: 0.51, w: 112, len: 350 }, { f: 0.69, w: 128, len: 410 }, { f: 0.86, w: 96, len: 290 }];
const draught = (t: number) => 0.6 + 0.3 * Math.sin(t * 0.7) + 0.15 * Math.sin(t * 1.9 + 1);
function caveInside(g: C2, p: Pal) {
  // the cave: warm sandstone-granite walls arching around the frame, sand floor with ripples, a crack of light in the roof
  g.fillStyle = K(p, "#5a3e2c", "#06030a"); g.fillRect(-PAD, -PAD, W + 2 * PAD, H + 2 * PAD);
  const gr = g.createRadialGradient(540, 900, 60, 540, 900, 900); gr.addColorStop(0, K(p, "#e8c294", "#2a1814")); gr.addColorStop(0.55, K(p, "#9a6e48", "#140a0e")); gr.addColorStop(1, K(p, "#3a2618", "#040208"));
  g.fillStyle = gr; g.beginPath(); g.ellipse(540, 980, 760, 820, 0, 0, TAU); g.fill();
  // rock bands + exfoliation lines on the walls
  g.strokeStyle = K(p, "rgba(60,36,20,0.55)", "rgba(0,0,0,0.5)"); g.lineWidth = 3; for (let k = 0; k < 9; k++) { g.beginPath(); g.ellipse(540, 980, 760 - k * 22, 820 - k * 26, 0, Math.PI * 1.05, Math.PI * 1.95); g.stroke(); }
  for (let k = 0; k < 40; k++) { const a = Math.PI * (1.05 + 0.9 * hs(k, 3)), r = 0.7 + 0.28 * hs(k, 4); g.fillStyle = K(p, "rgba(236,214,176,0.35)", "rgba(60,40,40,0.3)"); g.beginPath(); g.ellipse(540 + Math.cos(a) * 760 * r, 980 + Math.sin(a) * 820 * r, 20 + 30 * hs(k, 5), 8 + 10 * hs(k, 6), a, 0, TAU); g.fill(); }
  g.fillStyle = K(p, "#fff2d0", "#5a3a28"); g.beginPath(); g.moveTo(600, 168); g.lineTo(640, 160); g.lineTo(620, 230); g.closePath(); g.fill(); // roof crack
  // sand floor
  g.fillStyle = K(p, "#e8cc96", "#22141a"); g.beginPath(); g.moveTo(-PAD, 1160); g.quadraticCurveTo(540, 1060, W + PAD, 1150); g.lineTo(W + PAD, H + PAD); g.lineTo(-PAD, H + PAD); g.closePath(); g.fill();
  g.strokeStyle = K(p, "rgba(150,108,60,0.5)", "rgba(0,0,0,0.4)"); g.lineWidth = 2; for (let k = 0; k < 22; k++) { const y = 1120 + Math.pow(k / 22, 1.3) * 760; g.beginPath(); g.moveTo(-PAD, y); for (let x = -PAD; x < W + PAD; x += 40) g.quadraticCurveTo(x + 10, y - 5 - k * 0.3, x + 20, y); g.stroke(); }
  if (lit(p)) { g.strokeStyle = "rgba(255,246,220,0.5)"; g.lineWidth = 1.5; for (let k = 0; k < 22; k++) { const y = 1116 + Math.pow(k / 22, 1.3) * 760; g.beginPath(); g.moveTo(-PAD, y); for (let x = -PAD; x < W + PAD; x += 40) g.quadraticCurveTo(x + 10, y - 7, x + 20, y - 2); g.stroke(); } }
  for (let k = 0; k < 8; k++) granite(g, p, hs(k, 11) * W, 1180 + hs(k, 12) * 500, 40 + 60 * hs(k, 13), 26 + 34 * hs(k, 14), 170 + k, { grass: false, lichen: 0.3, tone: k % 3 });
  // roots through the roof, pegs in the rock holding the line
  g.strokeStyle = K(p, "#3a2418", "#05030a"); for (let k = 0; k < 15; k++) { const x = 80 + hs(k, 15) * 920, y0 = 160 + 140 * Math.abs(x - 540) / 540, L0 = 40 + 300 * Math.pow(hs(k, 16), 1.7), wv = 26 * (hs(k, 18) - 0.5); g.lineWidth = 2 + 4 * hs(k, 17); g.beginPath(); g.moveTo(x, y0); g.bezierCurveTo(x + wv, y0 + L0 * 0.3, x - wv, y0 + L0 * 0.65, x + wv * 0.4, y0 + L0); g.stroke(); if (hs(k, 19) > 0.4) { g.lineWidth = 1.2; g.beginPath(); g.moveTo(x + wv * 0.1, y0 + L0 * 0.45); g.quadraticCurveTo(x + 24, y0 + L0 * 0.55, x + 18, y0 + L0 * 0.75); g.stroke(); } }
  for (const q of [LINE.a, LINE.b]) { g.fillStyle = K(p, "#6a4a2a", "#0a0610"); g.save(); g.translate(q[0], q[1]); g.rotate(q === LINE.a ? 0.3 : -0.3); g.fillRect(-40, -8, 60, 16); g.restore(); }
  // a cobweb in the corner, a little pool where a drip lands
  g.strokeStyle = K(p, "rgba(255,246,226,0.4)", "rgba(120,90,80,0.3)"); g.lineWidth = 1; for (let k = 0; k < 8; k++) { g.beginPath(); g.moveTo(40, 420); g.lineTo(40 + Math.cos(k * 0.2) * 160, 420 + Math.sin(k * 0.2) * 160); g.stroke(); } for (let r = 1; r < 5; r++) { g.beginPath(); g.arc(40, 420, r * 34, 0, 1.4); g.stroke(); }
  g.fillStyle = K(p, "rgba(170,150,120,0.55)", "rgba(40,30,40,0.5)"); g.beginPath(); g.ellipse(860, 1290, 70, 14, 0, 0, TAU); g.fill();
}
function cloth(c: C2, p: Pal, f: number, w: number, len: number, t: number, i: number, white: number) {
  const top = lineAt(f), l = lineAt(clamp(f - w / 1660)), r = lineAt(clamp(f + w / 1660));
  const dr = draught(t), sw = (0.04 * dr * Math.sin(t * 0.9 + i * 1.7) + 0.02 * Math.sin(t * 2.1 + i)) * len, sw2 = 0.6 * sw;
  const bl: P2 = [l[0] + sw * 0.8 - 4, l[1] + len * (0.95 + 0.04 * hs(i, 3))], br: P2 = [r[0] + sw + 4, r[1] + len * (0.98 + 0.03 * hs(i, 4))];
  // back layer (folded over the line), shorter, darker
  c.fillStyle = K(p, "#cfc6b0", "#2a3046"); c.beginPath(); c.moveTo(l[0] + 6, l[1]); c.lineTo(r[0] + 10, r[1]); c.lineTo(r[0] + 14 + sw2, r[1] + len * 0.82); c.lineTo(l[0] + 10 + sw2, l[1] + len * 0.8); c.closePath(); c.fill();
  // front panel
  const col = lit(p) ? (white > 0.05 ? `rgb(${Math.round(lerp(236, 255, white))},${Math.round(lerp(228, 253, white))},${Math.round(lerp(210, 246, white))})` : "#ece4d2") : `rgb(${Math.round(lerp(52, 120, white))},${Math.round(lerp(60, 130, white))},${Math.round(lerp(86, 160, white))})`;
  c.fillStyle = col; c.beginPath(); c.moveTo(l[0], l[1] - 4); c.quadraticCurveTo(top[0], top[1] - 8, r[0], r[1] - 4);
  c.quadraticCurveTo(r[0] + 6 + sw * 0.5, r[1] + len * 0.5, br[0], br[1]);
  for (let k = 1; k <= 4; k++) { const q = k / 4, hx = lerp(br[0], bl[0], q), hy = lerp(br[1], bl[1], q) + (k % 2 ? 10 : -6) * (1 + 0.3 * Math.sin(t * 1.3 + i + k)); c.quadraticCurveTo(lerp(br[0], bl[0], q - 0.125), lerp(br[1], bl[1], q - 0.125) + (k % 2 ? -4 : 8), hx, hy); }
  c.quadraticCurveTo(l[0] - 6 + sw * 0.4, l[1] + len * 0.5, l[0], l[1] - 4); c.closePath(); c.fill();
  c.strokeStyle = K(p, "rgba(60,40,24,0.75)", "rgba(0,0,0,0.6)"); c.lineWidth = 2; c.stroke();
  // folds: soft vertical creases from the line down, swaying with the hem
  c.strokeStyle = K(p, "rgba(140,120,90,0.45)", "rgba(10,12,24,0.45)"); c.lineWidth = 2;
  for (let k = 1; k < 5; k++) { const q = k / 5, x0 = lerp(l[0], r[0], q), y0 = lerp(l[1], r[1], q) + 6; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(x0 + sw * 0.4 + (k % 2 ? 6 : -6), y0 + len * 0.5, lerp(bl[0], br[0], q) + (k % 2 ? 4 : -4), lerp(bl[1], br[1], q) - 12); c.stroke(); }
  if (lit(p)) { c.strokeStyle = `rgba(255,255,255,${0.4 + 0.4 * white})`; c.lineWidth = 3; c.beginPath(); c.moveTo(lerp(l[0], r[0], 0.3), l[1] + 10); c.quadraticCurveTo(lerp(l[0], r[0], 0.3) + sw * 0.4, l[1] + len * 0.5, lerp(bl[0], br[0], 0.3), lerp(bl[1], br[1], 0.3) - 16); c.stroke(); }
  // the line passes over it: a peg
  c.fillStyle = K(p, "#8a6a44", "#1a1626"); c.fillRect(top[0] - 4, top[1] - 12, 8, 22);
}
function drawCaveInside(c: C2, p: Pal, t: number, L: LayerFn) {
  const wv = move(t, C_PU - 0.2, C_PU + 0.9, 0, 1);
  L(0.9); full(c, p, "cc:in", (g) => caveInside(g, p));
  glow(c, p, 540, 900, 600, "255,170,90", 0.35);
  // drips into the pool + rings, a bat hanging and stirring, dust in the shaft of light from the crack, sand trickling
  { const q = (t % 1.3) / 1.3; c.fillStyle = K(p, "rgba(255,240,210,0.85)", "rgba(255,190,120,0.6)"); c.beginPath(); c.ellipse(860, 400 + q * q * 880, 2.2, 4, 0, 0, TAU); c.fill(); const rq = ((t + 0.65) % 1.3) / 1.3; c.strokeStyle = K(p, `rgba(255,246,226,${0.6 * (1 - rq)})`, `rgba(255,190,120,${0.4 * (1 - rq)})`); c.lineWidth = 1.2; c.beginPath(); c.ellipse(860, 1290, 6 + rq * 40, 1.5 + rq * 6, 0, 0, TAU); c.stroke(); }
  for (let k = 0; k < 3; k++) { const x = 260 + k * 260, y = 190 + 120 * Math.abs(x - 540) / 540, s = Math.sin(t * 0.8 + k * 2); c.fillStyle = K(p, "#2a1a14", "#020106"); c.beginPath(); c.ellipse(x, y + 18, 7, 16, 0, 0, TAU); c.fill(); c.beginPath(); c.moveTo(x - 7, y + 10); c.lineTo(x - 13 - 3 * s, y + 24); c.lineTo(x - 6, y + 30); c.moveTo(x + 7, y + 10); c.lineTo(x + 13 + 3 * s, y + 24); c.lineTo(x + 6, y + 30); c.fill(); }
  for (let k = 0; k < 30; k++) { const q = (hs(k, 21) + t * 0.025 * (0.5 + hs(k, 22))) % 1; c.fillStyle = K(p, "rgba(255,240,214,0.7)", "rgba(255,200,140,0.45)"); c.beginPath(); c.arc(560 + (hs(k, 23) - 0.5) * 260 + 12 * Math.sin(t * 0.4 + k) + q * 120, 220 + q * 900, 1.8, 0, TAU); c.fill(); }
  { c.fillStyle = K(p, "rgba(220,190,140,0.7)", "rgba(80,50,40,0.5)"); for (let k = 0; k < 18; k++) { const q = ((t * 0.9 + k / 18) % 1); c.fillRect(150 + 3 * Math.sin(k), 520 + q * 600, 2, 3); } }
  // the small prints across the sand: they stop under the cloths
  for (let k = 0; k < 8; k++) { const f = k / 7, x = lerp(120, 560, f), y = lerp(1700, 1190, f) + (k % 2 ? 8 : -8), s = lerp(2.0, 0.9, f); smallPrint(c, p, x, y, 70 * s, 1, 0.4, K(p, "rgba(130,80,36,0.6)", "rgba(0,0,0,0.6)")); }
  L(1);
  // the line + the cloths (nobody: just cloth, stirring)
  c.strokeStyle = K(p, "#7a6a4a", "#1a1424"); c.lineWidth = 3; c.beginPath(); c.moveTo(LINE.a[0], LINE.a[1]); for (let k = 1; k <= 20; k++) { const q = lineAt(k / 20); c.lineTo(q[0], q[1]); } c.stroke();
  CLOTHS.forEach((q, i) => cloth(c, p, q.f, q.w, q.len, t, i, wv));
  glow(c, p, 560, 900, 460, "245,248,255", 0.6 * wv);
  for (let k = 0; k < 4; k++) { const a = t * (1.1 + 0.2 * k) + k * 2; moth(c, p, 640 + Math.cos(a) * (220 + k * 30), 600 + Math.sin(a * 1.3) * 90, 1, t, k); }
  L(1.5); blurFg(c, 10, (c) => { c.fillStyle = K(p, "#2a1810", "#020106"); c.beginPath(); c.ellipse(-40, 1000, 140, 700, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(1120, 900, 120, 700, 0, 0, TAU); c.fill(); });
  katanya(c, p, t);
}
function drawCave(c: C2, p: Pal, _u: number, t: number, L: LayerFn) { if (t < C_G2) drawCaveWide(c, p, t, L); else if (t < C_KE) drawCaveMouth(c, p, t, L); else drawCaveInside(c, p, t, L); }
function caveLights(_u: number, t: number): Light[] {
  const fl = 0.95 + 0.05 * Math.sin(t * 1.3);
  if (t < C_G2) return [spot(MOUTH.x, MOUTH.y - 170, 420, 0.75 * fl, EMBER), cone([MOUTH.x, MOUTH.y - 160], [CA_AZ.x + 60, CA_AZ.y - 200], 200, 0.4 * fl, EMBER, 0.5), spot(540, 500, 900, 0.18, DUSK), spot(CA_AZ.x + 30, CA_AZ.y - 0.6 * ADULT, 260, 0.25, EMBER)];
  if (t < C_KE) { const mx = -420 + MOUTH.x * 1.7, my = -900 + (MOUTH.y - 160) * 1.7; return [spot(mx, my, 620, 0.8 * fl, EMBER), cone([mx, my], [CB_AZ.x + 100, CB_AZ.y - 0.8 * MED], 260, 0.45 * fl, EMBER, 0.6), spot(300, 600, 700, 0.15, DUSK)]; }
  const wv = move(t, C_PU - 0.2, C_PU + 0.9, 0, 1);
  return [spot(540, 900, 820, 0.6 * fl, EMBER), cone([620, 170], [560, 1000], 240, 0.35, WARM, 0.7), spot(560, 860, 560, 0.2 + 0.85 * wv, CLOTHW), spot(340, 1500, 500, 0.3, EMBER)];
}

// =================================================================================================
// 6. QUESTION (44.19-47.34): back to the hook composition (scenesA's drawBrogaRidge): the lone headlamp in the grass on the night ridge,
//    mist; a slow pull-back with the heartbeat from a pushed-in framing; it ENDS on the hook's frame-0 framing (LOOP). The local
//    stand-in below is only used while scenesA's exports are missing.
// =================================================================================================
const [QUA, QUB] = SHOT_RANGE("question");
type HookDraw = (c: C2, p: Pal, L: LayerFn, t: number, u?: number, bendT?: number) => void;
const SAX = A as unknown as { drawBrogaRidge?: HookDraw; hookLights?: (t: number, nudge?: number) => Light[]; HOOK_CAM0?: Cam; HOOK_AMB?: number };
const qt = (t: number) => t - QUB; // the hook's clock: at the end of the question it reads 0 (= hook frame 0)
const qz = (t: number) => move(t, QUA, QUB - 0.12, 0, 1); // 0 = pushed-in at the shot start, 1 = hook frame-0 framing
const QCAM0: Cam = { z: 1.05, cx: 540, cy: 960, rot: 0 }, QAMB = 0.12;
const QL = { x: 560, y: 980 }; // stand-in lamp
const quCl = clumps(60, -PAD, W + PAD, 900, 1500, 90, 300, 861, 0.6);
function quBack(g: C2, p: Pal) {
  vgrad(g, -PAD, 1000, [[0, K(p, "#4a4e5a", "#02040c")], [1, K(p, "#6a6a70", "#0a1226")]]);
  for (let i = 0; i < 160; i++) { const s = hs(i, 2) > 0.9 ? 2.4 : 1.4; g.fillStyle = K(p, "rgba(255,252,240,0.55)", "rgba(200,212,240,0.8)"); g.fillRect(hs(i, 0) * (W + 2 * PAD) - PAD, hs(i, 1) * 800 - PAD, s, s); }
  hills(g, 860, 20, 31, K(p, "#3a3e48", "#060a18"));
  for (let k = 0; k < 70; k++) { g.fillStyle = K(p, "#ffe6b0", "#ffd890"); g.fillRect(hs(k, 5) * W, 880 + hs(k, 6) * 40, 2, 2); } // Semenyih far below
  g.fillStyle = K(p, "#5a5a3e", "#070c18"); g.beginPath(); g.moveTo(-PAD, 960); g.quadraticCurveTo(540, 900, W + PAD, 950); g.lineTo(W + PAD, H + PAD); g.lineTo(-PAD, H + PAD); g.fill();
  granite(g, p, 300, 1060, 380, 400, 181, { tone: 1, lichen: 1 });
}
function drawQuestionLocal(c: C2, p: Pal, L: LayerFn, t: number) {
  L(0.8); full(c, p, "qu:back", (g) => quBack(g, p), 0.8);
  glow(c, p, 540, 900, 500, "255,200,140", 0.15);
  fogBand(c, p, 920, 100, 0.6 * mist(t), t, 41);
  L(1);
  c.fillStyle = K(p, "#2a2a2a", "#04070d"); c.beginPath(); c.roundRect(QL.x - 26, QL.y - 16, 52, 32, 8); c.fill(); c.fillStyle = K(p, "#fffbe8", "#e8f0ff"); c.beginPath(); c.arc(QL.x + 22, QL.y, 10, 0, TAU); c.fill();
  c.strokeStyle = K(p, "#3a3a3a", "#04070d"); c.lineWidth = 6; c.beginPath(); c.moveTo(QL.x - 26, QL.y); c.quadraticCurveTo(QL.x - 120, QL.y + 30, QL.x - 200, QL.y + 4); c.stroke();
  drawClumps(c, p, quCl, t, 1, 2.4);
  for (let k = 0; k < 4; k++) { const a = t * (1.2 + 0.2 * k) + k; moth(c, p, QL.x + 200 + Math.cos(a) * 60, QL.y - 40 + Math.sin(a * 1.3) * 40, 0.9, t, k); }
}
function drawQuestion(c: C2, p: Pal, _u: number, t: number, L: LayerFn) {
  if (SAX.drawBrogaRidge) SAX.drawBrogaRidge(c, p, L, qt(t), 0, undefined); else drawQuestionLocal(c, p, L, t);
}
const questionLights = (_u: number, t: number): Light[] => {
  const hp = heartPulse(t);
  if (SAX.hookLights) return SAX.hookLights(qt(t), 0).map((l) => (l.k === "spot" && l.i > 0.4 ? { ...l, i: l.i + 0.06 * hp } : l));
  return [spot(540, 200, 1100, 0.15, MOON), cone([QL.x + 22, QL.y], [QL.x + 420, QL.y - 60], 160, 0.8 * flick(t), HEADLAMP, 0.8), spot(QL.x + 300, QL.y - 30, 260, 0.45 + 0.05 * hp, HEADLAMP)];
};
const questionCam = (_u: number, t: number): Cam => {
  const e = SAX.HOOK_CAM0 ?? QCAM0, q = qz(t);
  return { z: lerp(1.28, e.z, q) + 0.012 * heartPulse(t) * (1 - q), cx: lerp(e.cx - 60, e.cx, q), cy: lerp(e.cy + 50, e.cy, q), rot: lerp(0, e.rot ?? 0, q) }; // from near the hook's last framing back out
};

// ================================================================= assembly
const [ENA, ENB] = SHOT_RANGE("end");
export const SHOTS_B: Shot[] = [
  { name: "found", a: FOA, b: FOB, draw: drawFound, lights: foundLights, dust: 0.3,
    amb: (_u, t) => (t < F_LM ? 0.52 : 0.5),
    cam: cuts([{ a: FOA, z0: 1.05, z1: 1.1, cx0: 540, cy0: 960, cx1: 560, cy1: 940 }, { a: F_PU, z0: 1.7, z1: 1.8, cx0: SIGN.x + SIGN.w / 2, cy0: SIGN.y + 160, cx1: SIGN.x + SIGN.w / 2, cy1: SIGN.y + 140 }, { a: F_LM, z0: 1.06, z1: 1.14, cx0: 560, cy0: 980, cx1: 540, cy1: 940 }], FOB) },
  { name: "ward", a: WDA, b: WDB, draw: drawWard, lights: wardLights, dust: 0.35,
    amb: (_u, t) => (t < W_AIR ? 0.45 : 0.42),
    cam: cuts([{ a: WDA, z0: 1.06, z1: 1.12, cx0: 540, cy0: 960, cx1: 560, cy1: 980 }, { a: W_AIR, z0: 1.1, z1: 1.2, cx0: DC.x - 120, cy0: DC.y + 200, cx1: DC.x - 110, cy1: DC.y + 180 }], WDB) },
  { name: "guarded", a: GDA, b: GDB, draw: drawGuarded, lights: guardedLights, dust: 0.4,
    amb: (_u, t) => (t < G_DI ? 0.44 : t < G_SI ? 0.4 : 0.5),
    cam: cuts([{ a: GDA, z0: 1.06, z1: 1.12, cx0: 540, cy0: 960, cx1: 520, cy1: 940 }, { a: G_DI, z0: 1.08, z1: 1.26, cx0: 520, cy0: 900, cx1: 500, cy1: 880 }, { a: G_SI, z0: 1.06, z1: 1.16, cx0: 540, cy0: 960, cx1: 560, cy1: 920 }], GDB) },
  { name: "interview", a: INA, b: INB, draw: drawInterview, lights: interviewLights, tint: "red", dust: 0.4,
    amb: (_u, t) => (t < I_TE ? 0.36 : t < I_BU ? 0.4 : 0.34),
    cam: cuts([{ a: INA, z0: 1.06, z1: 1.12, cx0: 520, cy0: 980, cx1: 560, cy1: 980 }, { a: I_TE, z0: 1.06, z1: 1.1, cx0: 540, cy0: 960 }, { a: I_BU, z0: 1.06, z1: 1.1, cx0: 520, cy0: 980, cx1: 560 }, { a: I_BP, z0: 1.32, z1: 1.48, cx0: 740, cy0: 1180, cx1: IC_END - 10, cy1: 1200 }], INB) },
  { name: "cave", a: CVA, b: CVB, draw: drawCave, lights: caveLights, tint: "red", dust: 0.55,
    amb: (_u, t) => (t < C_G2 ? 0.22 : t < C_KE ? 0.2 : 0.24),
    cam: cuts([{ a: CVA, z0: 1.05, z1: 1.08, cx0: 540, cy0: 1000 }, { a: C_GU, z0: 1.08, z1: 1.2, cx0: 540, cy0: 1000, cx1: MOUTH.x - 20, cy1: 960 }, { a: C_G2, z0: 1.06, z1: 1.14, cx0: 540, cy0: 960, cx1: 580, cy1: 920 }, { a: C_KE, z0: 1.18, z1: 1.08, cx0: 560, cy0: 900, cx1: 540, cy1: 940 }], CVB) },
  { name: "question", a: QUA, b: QUB, draw: drawQuestion, lights: questionLights, dust: 0.35,
    amb: (_u, t) => (SAX.HOOK_AMB ?? QAMB) + 0.03 * (1 - qz(t)), cam: questionCam },
  { name: "end", a: ENA, b: ENB, draw: (c) => { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = "#000"; c.fillRect(0, 0, W, H); c.restore(); }, lights: () => [], amb: () => 0, cam: () => ({ z: 1.04, cx: 540, cy: 960, rot: 0 }) },
];
