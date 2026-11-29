// Horror9 "Laung Azan" shots B: azan, angry, surau, history, question, end (true story, Kosmo! 2/2/2026; calm, respectful, documentary).
// Two passes (dark navy / lit woodcut paper) x light map. Static scenery is painted ONCE per pass (and per resolution) into module-level
// offscreen canvases (only the two most recent shot groups are kept, to bound memory); only living details are drawn per frame.
// Deterministic: hash() seeds only. Times only via CUE / SHOT_RANGE / walkPhase / heartPulse / cricketsOn / mist.
// MINORS: affected students are never shown with faces in distress; the hysteria exists only as wall shadows; heads are bowed and calm.
// People come from ./cast (horror7 RIG v4 cast; sizes via sizeFor).
import { C2, Pal } from "../horror1/paint";
import {
  Shot, Light, RGB, SHOT_RANGE, CUE, W, H, MOON, WARM, PHONE, FLUO, SURAU, MAPRED, CORRIDOR, TL,
  move, settle, walkPhase, heartPulse, cricketsOn, mist,
} from "./types";
import { lit, fogBand, hash, clamp, lerp, cuts, gust } from "./kit";
import { ustaz, kakak, adik, orang, mak, sizeFor, walkDistance, SidePose, Joints } from "./cast";
import { drawGripFingers } from "../shared/rig4";

const TAU = Math.PI * 2;
type P2 = [number, number];
type LayerFn = (d: number) => void;
const K = (p: Pal, l: string, d: string) => (lit(p) ? l : d);
const ink = (p: Pal) => (lit(p) ? p.ink : "#04070d");
const hs = (i: number, s = 0) => hash(i * 12.9898 + s * 78.233);
const PAD = 160;
const ADULT = sizeFor("adult", "wide"), TEEN = sizeFor("teen", "wide"), MED = sizeFor("adult", "medium");
const mixC = (a: RGB, b: RGB, f: number): RGB => [lerp(a[0], b[0], f), lerp(a[1], b[1], f), lerp(a[2], b[2], f)];
const LAMP: RGB = [255, 196, 130];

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
const shadowAt = (c: C2, p: Pal, x: number, y: number, w: number, h = w * 0.14) => { c.fillStyle = K(p, "rgba(40,24,12,0.32)", "rgba(0,0,0,0.45)"); c.beginPath(); c.ellipse(x, y + 1, w, h, 0, 0, TAU); c.fill(); };
const line = (c: C2, a: P2, b: P2) => { c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); };
const stroke = (c: C2, col: string, lw: number, fn: () => void) => { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); fn(); c.stroke(); };
const quad = (c: C2, pts: P2[], col: string) => { c.fillStyle = col; c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (const q of pts.slice(1)) c.lineTo(q[0], q[1]); c.closePath(); c.fill(); };
const ell = (c: C2, x: number, y: number, rx: number, ry: number, col: string, rot = 0) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, TAU); c.fill(); };
/** woodcut hatch inside a rect (lit pass only) */
function hatchRect(g: C2, p: Pal, x: number, y: number, w: number, h: number, step: number, a = 0.18, slope = 0.6, seed = 0) {
  if (!lit(p)) return; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.strokeStyle = `rgba(30,20,12,${a})`; g.lineWidth = 1;
  g.beginPath(); for (let k = -h; k < w + h; k += step) { const j = (hs(k, seed) - 0.5) * step * 0.5; g.moveTo(x + k + j, y); g.lineTo(x + k + j - h * slope, y + h); } g.stroke(); g.restore();
}
/** soft blurred foreground shape at parallax depth 1.5 */
function fgBlur(c: C2, L: LayerFn, blur: number, fn: () => void) { L(1.5); c.save(); c.filter = `blur(${blur}px)`; fn(); c.restore(); c.filter = "none"; }
/** a moth fluttering around a point */
function moth(c: C2, p: Pal, cx: number, cy: number, r: number, t: number, seed: number, s = 1) {
  const a = t * (1.6 + hs(seed, 1)) + seed * 2.1, x = cx + Math.cos(a) * r + 0.3 * r * Math.sin(a * 2.3 + seed), y = cy + Math.sin(a * 1.3) * r * 0.55;
  const fl = 0.4 + 0.6 * Math.abs(Math.sin(t * 22 + seed)), col = K(p, "#5a4a36", "#1c2438");
  ell(c, x - 3 * s * fl, y, 4 * s * fl, 2.4 * s, col, -0.4); ell(c, x + 3 * s * fl, y, 4 * s * fl, 2.4 * s, col, 0.4); ell(c, x, y, 1.2 * s, 3 * s, K(p, "#3a2e22", "#0c1220"));
}
/** cicak (house lizard) on a wall: creeps a little, pauses */
function cicak(c: C2, p: Pal, x: number, y: number, s: number, t: number, seed: number, ang = 0) {
  const step = Math.floor(t / 1.7 + seed), f = (t / 1.7 + seed) % 1, mv = f < 0.3 ? f / 0.3 : 1;
  const ox = (step + mv) * 6 * s * Math.cos(ang), oy = (step + mv) * 6 * s * Math.sin(ang) - 0;
  c.save(); c.translate(x + (ox % (60 * s)), y + (oy % (60 * s))); c.rotate(ang); const col = K(p, "#8a7a5c", "#18203a");
  ell(c, 0, 0, 9 * s, 2.6 * s, col); ell(c, 10 * s, 0, 3.4 * s, 2.4 * s, col);
  stroke(c, col, 1.4 * s, () => { c.moveTo(-8 * s, 0); c.quadraticCurveTo(-16 * s, 3 * s * Math.sin(t * 2 + seed), -22 * s, 1 * s);
    const lg = Math.sin((step + mv) * Math.PI) * 2 * s; line(c, [5 * s, 0], [8 * s + lg, -6 * s]); line(c, [5 * s, 0], [8 * s - lg, 6 * s]); line(c, [-5 * s, 0], [-8 * s - lg, -6 * s]); line(c, [-5 * s, 0], [-8 * s + lg, 6 * s]); });
  c.restore();
}
/** fluorescent tube fitting (static part) */
function tubeFit(g: C2, p: Pal, x: number, y: number, w: number) {
  quad(g, [[x - 8, y - 10], [x + w + 8, y - 10], [x + w + 4, y + 6], [x - 4, y + 6]], K(p, "#b8b0a0", "#0c1220"));
  g.fillStyle = K(p, "#fffaf0", "#c8e0dc"); g.fillRect(x, y + 6, w, 12);
  g.fillStyle = K(p, "#8a8274", "#060a14"); g.fillRect(x - 6, y + 4, 8, 16); g.fillRect(x + w - 2, y + 4, 8, 16);
}
/** louvre (nako) window: frame, glass slats, the dark room or night behind */
function louvre(g: C2, p: Pal, x: number, y: number, w: number, h: number, seed: number, inside: "room" | "night" = "room") {
  g.fillStyle = K(p, inside === "night" ? "#5a6070" : "#4a4438", inside === "night" ? "#0a1226" : "#060a14"); g.fillRect(x, y, w, h);
  if (inside === "room") { // bunk silhouettes + a hanging towel inside
    g.fillStyle = K(p, "#2e2a24", "#04070d"); g.fillRect(x + w * 0.1, y + h * 0.35, w * 0.6, 8); g.fillRect(x + w * 0.1, y + h * 0.7, w * 0.6, 10);
    g.fillRect(x + w * 0.1, y + h * 0.2, 6, h * 0.8); g.fillRect(x + w * 0.68, y + h * 0.2, 6, h * 0.8);
  } else { g.fillStyle = K(p, "#2a2e36", "#050a16"); for (let k = 0; k < 4; k++) { g.beginPath(); g.ellipse(x + w * (0.2 + k * 0.25), y + h, w * 0.18, h * 0.35 * (0.7 + hs(k, seed)), 0, Math.PI, TAU); g.fill(); } }
  const n = Math.max(5, Math.round(h / 22));
  for (let k = 0; k < n; k++) { const yy = y + 6 + k * (h - 12) / n; g.fillStyle = K(p, "rgba(220,228,226,0.35)", "rgba(80,110,150,0.25)"); g.fillRect(x + 4, yy, w - 8, (h - 12) / n - 4);
    g.strokeStyle = K(p, "rgba(40,30,20,0.6)", "rgba(10,14,24,0.9)"); g.lineWidth = 1.5; g.beginPath(); g.moveTo(x + 4, yy); g.lineTo(x + w - 4, yy); g.stroke(); }
  g.strokeStyle = K(p, "#6a5e4a", "#0c1220"); g.lineWidth = 2; g.beginPath(); g.moveTo(x + w * 0.5, y); g.lineTo(x + w * 0.5, y + h); g.stroke();
  for (let k = 0; k < 6; k++) { g.beginPath(); g.moveTo(x + w * 0.5 + (k % 2 ? 6 : -6), y + h * (0.1 + k * 0.15)); g.lineTo(x + w * 0.5 + (k % 2 ? 10 : -10), y + h * (0.1 + k * 0.15) + 8); g.stroke(); } // grille
  g.strokeStyle = K(p, "#3a3226", "#04070d"); g.lineWidth = 8; g.strokeRect(x, y, w, h);
  g.fillStyle = K(p, "#cfc4a8", "#101826"); g.fillRect(x - 10, y + h, w + 20, 10); // sill
}
/** wall clock (static face); hands drawn live by clockHands */
function clockFace(g: C2, p: Pal, x: number, y: number, r: number) {
  ell(g, x, y, r + 5, r + 5, K(p, "#3a3226", "#04070d")); ell(g, x, y, r, r, K(p, "#f4eedc", "#1a2238"));
  g.strokeStyle = ink(p); g.lineWidth = 2; g.beginPath(); for (let k = 0; k < 12; k++) { const a = (k / 12) * TAU; line(g, [x + Math.cos(a) * r * 0.8, y + Math.sin(a) * r * 0.8], [x + Math.cos(a) * r * 0.95, y + Math.sin(a) * r * 0.95]); } g.stroke();
}
function clockHands(c: C2, p: Pal, x: number, y: number, r: number, hr: number, mn: number, t: number) {
  const s = ((t * 6) % 360) / 360 * TAU - Math.PI / 2, m = (mn / 60) * TAU - Math.PI / 2, h = ((hr % 12) / 12 + mn / 720) * TAU - Math.PI / 2;
  stroke(c, ink(p), 4, () => { line(c, [x, y], [x + Math.cos(h) * r * 0.5, y + Math.sin(h) * r * 0.5]); line(c, [x, y], [x + Math.cos(m) * r * 0.75, y + Math.sin(m) * r * 0.75]); });
  stroke(c, K(p, "#a03020", "#40303a"), 1.5, () => line(c, [x, y], [x + Math.cos(s) * r * 0.85, y + Math.sin(s) * r * 0.85]));
}
/** ceiling fan seen from the side, blades turning */
function ceilingFan(c: C2, p: Pal, x: number, y: number, s: number, t: number, spd = 2.2, rodTop = -PAD) {
  stroke(c, K(p, "#4a4236", "#060a14"), 4 * s, () => line(c, [x, rodTop], [x, y]));
  ell(c, x, y + 6 * s, 22 * s, 12 * s, K(p, "#5a5244", "#0a101e"));
  for (let k = 0; k < 3; k++) { const a = t * spd + (k * TAU) / 3, cx = Math.cos(a), w = 130 * s * cx, d = Math.sin(a);
    c.globalAlpha = 0.55 + 0.45 * Math.abs(cx); quad(c, [[x, y + 8 * s], [x + w, y + 8 * s + d * 6 * s], [x + w, y + 16 * s + d * 6 * s], [x, y + 14 * s]], K(p, "#4a4236", "#070b16")); c.globalAlpha = 1; }
}
/** a curtain panel with soft folds that sways (live) */
function curtain(c: C2, p: Pal, x: number, y: number, w: number, h: number, sway: number, col: string, seed: number) {
  c.fillStyle = col; c.beginPath(); c.moveTo(x, y);
  const n = 7; for (let k = 0; k <= n; k++) { const f = k / n; c.lineTo(x + w * f + sway * 18 * Math.sin(k * 1.3 + seed), y + h + 6 * Math.sin(k * 2.1 + seed)); }
  c.lineTo(x + w, y); c.closePath(); c.fill();
  stroke(c, K(p, "rgba(40,30,20,0.35)", "rgba(0,0,0,0.4)"), 1.5, () => { for (let k = 1; k < 5; k++) { const xx = x + (w * k) / 5; c.moveTo(xx, y + 4); c.quadraticCurveTo(xx + sway * 6, y + h * 0.5, xx + sway * 14 * Math.sin(k * 1.3 + seed), y + h); } });
}
/** a step-locked walk with a stop: phase runs with walkPhase from t0, freezes on the step landing that follows tStop */
function walkStop(t: number, t0: number, tStop: number, xStop: number, H0: number, dir: 1 | -1, stride = 1, age: "adult" | "teen" = "adult") {
  const ph = (tt: number) => (walkPhase(tt) ?? 0) - (walkPhase(t0) ?? 0);
  const phS = Math.ceil(ph(tStop) / Math.PI) * Math.PI;
  const cur = Math.min(Math.max(0, ph(t)), phS);
  const x = xStop - dir * walkDistance(phS - cur, H0, { stride, age });
  return { x, walk: t >= t0 && cur < phS - 1e-3 ? cur + Math.PI * 0 : undefined, stopped: cur >= phS - 1e-3 };
}

// =================================================================================================
// 1. AZAN (22.7-26.85): early morning, the asrama corridor (side view). The ustaz walks in (foot-locked, walkPhase), stops; [azan] cut to a
//    medium: hands at the ears, head up; students sit along the wall, heads bowed, calm; a warden walks in behind. [tenang] the light warms;
//    cut close on two girls: one hand gently on a friend's back.
// =================================================================================================
const [AZA, AZB] = SHOT_RANGE("azan");
const AZ_AZ = CUE("azan"), AZ_TE = CUE("tenang"), AZ_US = CUE("ustaz");
const AZ_CUT = AZ_AZ - 0.1;
const AZ_FLOOR = 1150, AZ_GY = 1250, AZ_XS = 700;
const SIT_H = Math.round(TEEN * 0.93);
const warmF = (t: number) => move(t, AZ_TE - 0.3, AZ_TE + 1.0, 0, 1);
const AZ_X0 = -620, AZ_X1 = 1560;
function azWall(g: C2, p: Pal) {
  const x0 = AZ_X0, x1 = AZ_X1;
  g.fillStyle = K(p, "#e2d6b8", "#0d1322"); g.fillRect(x0, -PAD, x1 - x0, AZ_FLOOR + 10 + PAD);
  hatchRect(g, p, x0, 330, x1 - x0, 500, 9, 0.06, 0.2, 3);
  // dado (two-tone school paint) + its top stripe
  g.fillStyle = K(p, "#7d927c", "#0a1220"); g.fillRect(x0, 850, x1 - x0, AZ_FLOOR - 850);
  hatchRect(g, p, x0, 850, x1 - x0, AZ_FLOOR - 850, 7, 0.14, 0.5, 5);
  g.fillStyle = K(p, "#4e6a58", "#070d18"); g.fillRect(x0, 842, x1 - x0, 10);
  // ceiling slab edge + beam, conduit with clips, a PA speaker
  g.fillStyle = K(p, "#cfc6ae", "#0a0f1c"); g.fillRect(x0, -PAD, x1 - x0, 240 + PAD); g.fillStyle = K(p, "#b4aa92", "#080c18"); g.fillRect(x0, 230, x1 - x0, 46);
  stroke(g, K(p, "#8a8070", "#060a14"), 3, () => { for (let x = x0; x < x1; x += 140) line(g, [x, 236], [x + 70, 232]); });
  stroke(g, K(p, "#9a9282", "#0a1020"), 7, () => line(g, [x0, 306], [x1, 306]));
  stroke(g, K(p, "#6a6254", "#050912"), 2, () => { for (let x = x0 + 40; x < x1; x += 180) { line(g, [x, 298], [x, 314]); line(g, [x + 8, 298], [x + 8, 314]); } });
  quad(g, [[520, 330], [600, 330], [592, 392], [528, 392]], K(p, "#5a5448", "#080c18")); for (let k = 0; k < 5; k++) { g.fillStyle = K(p, "#2a2620", "#03050a"); g.fillRect(536, 342 + k * 9, 48, 3); }
  for (const x of [80, 760, 1300]) tubeFit(g, p, x, 280, 190);
  // cobwebs in the slab corners
  stroke(g, K(p, "rgba(60,50,40,0.35)", "rgba(90,110,140,0.25)"), 1, () => { for (const x of [-300, 470, 1100]) for (let k = 0; k < 5; k++) { g.moveTo(x, 276); g.lineTo(x + 10 + k * 12, 276 + 30 - k * 6); } });
  // doors (left + right) with plates, kick plates, handles
  for (const [dx, n] of [[-480, 2], [1240, 4]] as [number, number][]) {
    g.fillStyle = K(p, "#5e4a32", "#070b15"); g.fillRect(dx - 14, 560, 228, AZ_FLOOR - 560);
    g.fillStyle = K(p, "#8a6a44", "#0b1120"); g.fillRect(dx, 574, 200, AZ_FLOOR - 574);
    hatchRect(g, p, dx, 574, 200, AZ_FLOOR - 574, 6, 0.18, 0.05, n);
    stroke(g, K(p, "#5a4026", "#04070d"), 2, () => { g.rect(dx + 20, 600, 160, 220); g.rect(dx + 20, 850, 160, 240); });
    ell(g, dx + 176, 860, 7, 7, K(p, "#c8b070", "#2a2a30")); g.fillStyle = K(p, "#ece6d2", "#1a2236"); g.fillRect(dx + 60, 520, 80, 30);
    g.fillStyle = ink(p); g.font = "700 18px sans-serif"; g.fillText("BILIK " + n, dx + 66, 542);
  }
  // louvre windows with the dark rooms behind
  for (const [x, s] of [[-60, 1], [560, 2], [880, 3]] as [number, number][]) louvre(g, p, x, 560, 250, 250, s);
  // notice board with rosters (blurred text), a clock, a fire extinguisher, a switch box, sockets
  g.fillStyle = K(p, "#9a7a4e", "#0e1626"); g.fillRect(250, 560, 260, 190); g.strokeStyle = K(p, "#5a4026", "#04070d"); g.lineWidth = 6; g.strokeRect(250, 560, 260, 190);
  for (let k = 0; k < 6; k++) { const x = 262 + (k % 3) * 82, y = 572 + Math.floor(k / 3) * 88; g.fillStyle = K(p, ["#f4f0e2", "#e8dcbc", "#dce6ea"][k % 3], "#1a2236"); g.fillRect(x, y, 72, 78);
    ell(g, x + 36, y + 6, 3, 3, K(p, "#b04030", "#2a1a24")); stroke(g, K(p, "rgba(50,40,30,0.45)", "rgba(80,90,120,0.35)"), 1.2, () => { for (let j = 0; j < 6; j++) line(g, [x + 8, y + 18 + j * 9], [x + 30 + 30 * hs(j, k), y + 18 + j * 9]); }); }
  g.fillStyle = K(p, "#ece4cc", "#1a2236"); g.fillRect(300, 520, 160, 28); g.fillStyle = ink(p); g.font = "700 16px sans-serif"; g.fillText("JADUAL TUGAS", 318, 540);
  clockFace(g, p, 430, 440, 34);
  quad(g, [[-160, 960], [-130, 960], [-128, 1060], [-162, 1060]], K(p, "#a8382a", "#160c18")); g.fillStyle = K(p, "#2a2420", "#03050a"); g.fillRect(-154, 944, 18, 18);
  g.fillStyle = K(p, "#d8d0bc", "#141c2e"); g.fillRect(-220, 700, 46, 64); g.fillRect(1180, 760, 24, 36); g.fillRect(232, 1000, 22, 30);
  stroke(g, K(p, "#9a9282", "#0a1020"), 4, () => { line(g, [-197, 310], [-197, 700]); line(g, [1192, 310], [1192, 760]); });
  // wall stains, cracks and patched paint
  stroke(g, K(p, "rgba(60,48,34,0.35)", "rgba(40,56,90,0.3)"), 1.2, () => { for (let k = 0; k < 14; k++) { const x = x0 + hs(k, 21) * (x1 - x0), y = 420 + hs(k, 22) * 380; g.moveTo(x, y); g.lineTo(x + 10 - hs(k, 23) * 20, y + 20); g.lineTo(x + 4, y + 40 + 30 * hs(k, 24)); } });
  for (let k = 0; k < 10; k++) { const x = x0 + hs(k, 31) * (x1 - x0); g.fillStyle = K(p, "rgba(140,120,80,0.18)", "rgba(30,40,60,0.25)"); g.beginPath(); g.ellipse(x, 830, 30 + 30 * hs(k, 32), 70 * hs(k, 33), 0, Math.PI, TAU); g.fill(); }
  // skirting + floor (terrazzo with joints, under-tube sheen)
  g.fillStyle = K(p, "#3e4a40", "#04070d"); g.fillRect(x0, AZ_FLOOR - 14, x1 - x0, 16);
  const gg = g.createLinearGradient(0, AZ_FLOOR, 0, H + PAD); gg.addColorStop(0, K(p, "#b8ac90", "#0b101c")); gg.addColorStop(1, K(p, "#8a7e66", "#05080f"));
  g.fillStyle = gg; g.fillRect(x0, AZ_FLOOR, x1 - x0, H + PAD - AZ_FLOOR);
  for (let k = 0; k < 900; k++) { const x = x0 + hs(k, 41) * (x1 - x0), y = AZ_FLOOR + Math.pow(hs(k, 42), 0.8) * (H + PAD - AZ_FLOOR); g.fillStyle = K(p, hs(k, 43) > 0.5 ? "rgba(60,50,36,0.35)" : "rgba(250,244,226,0.4)", "rgba(40,56,90,0.3)"); g.fillRect(x, y, 2 + 2 * hs(k, 44), 2); }
  stroke(g, K(p, "rgba(50,40,28,0.4)", "rgba(30,44,74,0.5)"), 1.5, () => {
    for (let k = 1; k < 8; k++) { const y = AZ_FLOOR + Math.pow(k / 8, 1.5) * (H + PAD - AZ_FLOOR); line(g, [x0, y], [x1, y]); }
    for (let k = -12; k < 24; k++) { const xa = 540 + k * 110; line(g, [xa, AZ_FLOOR], [540 + (xa - 540) * 2.2, H + PAD]); } });
  for (const x of [175, 855, 1395]) { const sg = g.createLinearGradient(0, AZ_FLOOR, 0, 1500); sg.addColorStop(0, K(p, "rgba(255,252,236,0.22)", "rgba(110,140,170,0.1)")); sg.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = sg; g.fillRect(x - 40, AZ_FLOOR + 4, 80, 1500 - AZ_FLOOR); }
  // along the wall base: shoe racks + shoes, flip-flops in pairs, a pail with toiletries, a dustbin, a mop
  for (const rx of [-430, 1290]) { g.fillStyle = K(p, "#6a5a44", "#060a14"); g.fillRect(rx - 20, AZ_FLOOR - 120, 180, 8); g.fillRect(rx - 20, AZ_FLOOR - 60, 180, 8); g.fillRect(rx - 20, AZ_FLOOR - 120, 8, 120); g.fillRect(rx + 152, AZ_FLOOR - 120, 8, 120);
    for (let k = 0; k < 5; k++) { ell(g, rx + k * 32, AZ_FLOOR - 128, 14, 6, K(p, ["#2a2a2e", "#f0ece2", "#3a4a6a"][k % 3], "#04070d")); ell(g, rx + 10 + k * 32, AZ_FLOOR - 68, 14, 6, K(p, ["#f0ece2", "#2a2a2e"][k % 2], "#04070d")); } }
  for (let k = 0; k < 7; k++) { const x = -360 + k * 260 + 60 * hs(k, 51), y = AZ_FLOOR + 14 + 10 * hs(k, 52), col = K(p, ["#3a5a8a", "#8a3a3a", "#2a2a2e", "#4a7a4a"][k % 4], "#05080f");
    ell(g, x, y, 22, 7, col, 0.05); ell(g, x + 30, y + 3, 22, 7, col, -0.05); stroke(g, K(p, "#1a1a1a", "#03050a"), 2, () => { line(g, [x - 6, y - 2], [x + 2, y + 4]); line(g, [x + 24, y + 1], [x + 32, y + 7]); }); }
  { const x = 1030, y = AZ_FLOOR + 30; quad(g, [[x - 40, y - 70], [x + 40, y - 70], [x + 32, y], [x - 32, y]], K(p, "#4a7aa0", "#0c1628")); stroke(g, ink(p), 3, () => { g.moveTo(x - 38, y - 70); g.quadraticCurveTo(x, y - 120, x + 38, y - 70); });
    ell(g, x - 12, y - 80, 9, 16, K(p, "#e8e0cc", "#1a2236")); ell(g, x + 12, y - 84, 8, 20, K(p, "#d8a0a0", "#1a1a2c")); stroke(g, K(p, "#3a8a8a", "#101a2a"), 3, () => line(g, [x + 2, y - 72], [x + 6, y - 110])); }
  { const x = 1490, y = AZ_FLOOR + 10; quad(g, [[x - 30, y - 90], [x + 30, y - 90], [x + 24, y], [x - 24, y]], K(p, "#3a3a3e", "#04070d")); }
  stroke(g, K(p, "#7a6a4a", "#060a14"), 5, () => line(g, [-260, AZ_FLOOR + 4], [-230, AZ_FLOOR - 330])); ell(g, -262, AZ_FLOOR, 30, 10, K(p, "#9a9280", "#0a1020"));
  // a washing line with towels + a telekung pegged along the slab beam (static drape; the hems sway live)
  stroke(g, K(p, "#6a6254", "#060a14"), 1.5, () => { g.moveTo(x0, 330); g.quadraticCurveTo(540, 370, x1, 330); });
}
/** towels / telekung hanging from the line: static body, swaying hem */
function azTowels(c: C2, p: Pal, t: number) {
  const items: [number, number, number, string, string][] = [[-380, 70, 120, "#c8584a", "#140c18"], [-120, 60, 100, "#4a78a8", "#0c1428"], [180, 110, 170, "#f2eee2", "#1a2236"], [1080, 70, 110, "#e8c05a", "#1a1a20"], [1420, 64, 104, "#6aa080", "#0c1820"]];
  items.forEach(([x, w, h, l, d], i) => { const sw = 3 * Math.sin(t * 0.9 + i) * (0.5 + gust(t)); const y0 = 330 + 40 * (1 - Math.pow((x - 540) / 1000, 2));
    c.fillStyle = K(p, l, d); c.beginPath(); c.moveTo(x, y0); c.lineTo(x + w, y0 + 1); c.lineTo(x + w + sw, y0 + h); c.lineTo(x + sw, y0 + h + 4); c.closePath(); c.fill();
    stroke(c, K(p, "rgba(40,30,20,0.4)", "rgba(0,0,0,0.5)"), 1.2, () => { line(c, [x + 4, y0 + h - 12], [x + w + sw - 4, y0 + h - 12]); line(c, [x + w * 0.5, y0 + 2], [x + w * 0.5 + sw, y0 + h]); });
    c.fillStyle = K(p, "#d8c060", "#202020"); c.fillRect(x + 6, y0 - 6, 5, 12); c.fillRect(x + w - 10, y0 - 6, 5, 12); });
}
type Sitter = { x: number; kind: "g" | "b"; post: "cross" | "kneesUp" | "seiza" | "pray"; dir: 1 | -1; seed: number; head: number };
const AZ_SIT: Sitter[] = [
  { x: -300, kind: "g", post: "kneesUp", dir: 1, seed: 11, head: 0.5 },
  { x: -170, kind: "g", post: "cross", dir: 1, seed: 12, head: 0.48 },
  { x: 60, kind: "g", post: "pray", dir: 1, seed: 13, head: 0.3 },
  { x: 250, kind: "g", post: "seiza", dir: 1, seed: 14, head: 0.42 }, // hand on the friend's back (next)
  { x: 380, kind: "g", post: "cross", dir: 1, seed: 15, head: 0.55 },
  { x: 930, kind: "b", post: "kneesUp", dir: 1, seed: 16, head: 0.5 },
  { x: 1070, kind: "b", post: "cross", dir: -1, seed: 17, head: 0.45 },
];
function drawSitters(c: C2, p: Pal, t: number) {
  const calm = warmF(t);
  let friend: Joints | null = null;
  for (let i = AZ_SIT.length - 1; i >= 0; i--) {
    const S = AZ_SIT[i], h = S.head - 0.08 * calm, idle = { t, seed: S.seed, amount: 0.5 };
    shadowAt(c, p, S.x, AZ_FLOOR + 16, 60);
    if (S.kind === "b") { adik(c, p, S.x, AZ_FLOOR + 16, SIT_H, p.fig, { dir: S.dir, posture: S.post as "cross" | "kneesUp", head: h, eye: 0.7, idle }, { t, helmet: "none", seed: S.seed }); continue; }
    if (S.post === "pray") { kakak(c, p, S.x, AZ_FLOOR + 16, SIT_H, p.fig, { dir: S.dir, idle }, { t, act: "pray", seed: S.seed }); continue; }
    const pose: SidePose = { dir: S.dir, posture: S.post, head: h, eye: 0.75, idle, gripF: "relaxed", gripB: "relaxed", curlF: 0.5, curlB: 0.5 };
    if (i === 3 && friend) { const rub = Math.sin(t * 2.2) * 0.012 * SIT_H * (0.4 + calm); pose.reachB = [friend.sh[0] - 0.05 * SIT_H, friend.sh[1] + 0.07 * SIT_H + rub]; pose.gripB = "open"; pose.curlB = 0.3; }
    const J = kakak(c, p, S.x, AZ_FLOOR + 16, SIT_H, p.fig, pose, { t, act: "stand", seed: S.seed });
    if (i === 4) friend = J;
    // a Yasin booklet on the lap of the cross-legged girls
    if (S.post === "cross") { const q = J.hip; quad(c, [[q[0] + 0.05 * SIT_H * S.dir, q[1] - 6], [q[0] + 0.15 * SIT_H * S.dir, q[1] - 12], [q[0] + 0.16 * SIT_H * S.dir, q[1] - 4], [q[0] + 0.06 * SIT_H * S.dir, q[1] + 2]], K(p, "#2e5a3a", "#0a1420")); }
  }
}
function drawAzan(c: C2, p: Pal, _u: number, t: number, L: LayerFn) {
  const wm = warmF(t);
  L(0.85); layer(c, p, "az:wall", AZ_X0, -PAD, AZ_X1 - AZ_X0, H + 2 * PAD, 1.3, (g) => azWall(g, p));
  // live on the wall: clock, curtains behind the louvres, tube hum + moths, cicak, towels
  clockHands(c, p, 430, 440, 34, 5, 52 + (t - AZA) / 60, t);
  for (const [x, s] of [[-60, 1], [560, 2], [880, 3]] as [number, number][]) curtain(c, p, x + 10, 566, 110, 160 + 30 * hs(s, 3), Math.sin(t * 0.7 + s) * 0.6 + 0.4 * gust(t + s), K(p, ["#b05a48", "#5a7aa0", "#c8a050"][s - 1], "#0c1424"), s);
  for (const x of [80, 760, 1300]) { glow(c, p, x + 95, 300, 160, "200,230,225", 0.18); for (let k = 0; k < 3; k++) moth(c, p, x + 95, 320, 40 + 16 * k, t, x + k, 0.9); }
  cicak(c, p, 150, 470, 1.2, t, 2, -0.3); cicak(c, p, 1010, 420, 1, t, 5, Math.PI + 0.2);
  azTowels(c, p, t);
  L(0.92); drawSitters(c, p, t);
  // the warden walks in behind (from the right) after the ustaz stops: same step rhythm as the footsteps
  { const WH = Math.round(ADULT * 0.94), w = walkStop(t, AZ_AZ - 0.4, AZ_TE + 0.2, 1180, WH, -1, 0.7);
    if (t >= AZ_AZ - 0.45) { shadowAt(c, p, w.x, AZ_FLOOR + 60, 70); orang(c, p, w.x, AZ_FLOOR + 60, WH, p.fig, { dir: -1, walk: w.walk, stride: 0.7, head: 0.12, gripF: "relaxed", gripB: "relaxed" }, { t, seed: 3, role: "jiran" }); } }
  L(1);
  const s = walkStop(t, AZA, AZ_AZ - 0.55, AZ_XS, ADULT, 1);
  const azan = t >= AZ_CUT;
  shadowAt(c, p, s.x, AZ_GY, 90);
  ustaz(c, p, s.x, AZ_GY, ADULT, p.fig, { dir: 1, walk: s.walk, head: azan ? -0.2 : s.stopped ? 0.1 : 0.04, idle: { t, seed: 8, amount: 0.6 } }, { t, act: azan ? "azan" : "stand", seed: 8 });
  // breath of the call: faint warm vapour-less sound rings in the dark pass only (subtle), and dust motes in the warm light
  if (azan) for (let k = 0; k < 3; k++) { const q = ((t - AZ_AZ) * 0.5 + k / 3) % 1; c.strokeStyle = K(p, "rgba(0,0,0,0)", `rgba(255,220,170,${0.12 * (1 - q) * (0.5 + wm)})`); c.lineWidth = 2; c.beginPath(); c.arc(s.x + 0.12 * ADULT, AZ_GY - 0.92 * ADULT, 30 + q * 220, -0.7, 0.7); c.stroke(); }
  // foreground: corridor railing (blurred) with a towel and a hanging pail
  fgBlur(c, L, 7, () => {
    c.fillStyle = K(p, "#2a2218", "#020408"); c.fillRect(-PAD - 400, 1560, W + 2 * PAD + 800, 26); c.fillRect(-PAD - 400, 1700, W + 2 * PAD + 800, 14);
    for (let x = -500; x < 1600; x += 330) c.fillRect(x, 1560, 22, 400);
    c.fillStyle = K(p, "#6a7aa0", "#05080f"); const sw = 4 * Math.sin(t * 0.8) * (0.5 + gust(t)); quad(c, [[640, 1572], [760, 1572], [762 + sw, 1690], [636 + sw, 1694]], c.fillStyle as string);
  });
}
function azanLights(_u: number, t: number): Light[] {
  const wm = warmF(t), col = mixC(FLUO, SURAU, wm), ls: Light[] = [];
  for (const x of [175, 855, 1395]) ls.push({ k: "spot", x, y: 330, r: 760, i: 0.62 + 0.12 * wm, col });
  ls.push({ k: "spot", x: AZ_XS, y: 700, r: 520, i: 0.2 + 0.25 * wm, col: SURAU }, { k: "spot", x: 300, y: 1000, r: 500, i: 0.12 + 0.2 * wm, col: WARM });
  ls.push({ k: "spot", x: 435, y: 680, r: 260, i: 0.18, col: CORRIDOR });
  return ls;
}
const AZ_CAM = cuts([
  { a: AZA, z0: 1.12, z1: 1.14, cx0: 380, cy0: 930, cx1: 560, cy1: 930 },
  { a: AZ_CUT, z0: 1.62, z1: 1.7, cx0: AZ_XS + 40, cy0: 840, cx1: AZ_XS + 30, cy1: 830 },
  { a: AZ_TE, z0: 2.0, z1: 2.1, cx0: 300, cy0: 990, cx1: 320, cy1: 985 },
], AZB);

// =================================================================================================
// 2. ANGRY (26.85-31.13): the phone lights up on a kampung table ("ANAK"); [ibu] the mother at home, phone at her ear, worried;
//    [marah] back to the dorm: only SHADOWS on a wall: a student's shadow jerks, two teachers' shadows hold her shoulders;
//    [muntah] a calm close: a plastic basin, a folded towel, a warden kneeling with a cup of water (the student seen only from behind).
// =================================================================================================
const [ANA, ANB] = SHOT_RANGE("angry");
const AN_IB = CUE("ibu"), AN_MA = CUE("marah"), AN_MU = CUE("muntah");
const anSec = (t: number) => (t < AN_IB ? 0 : t < AN_MA ? 1 : t < AN_MU ? 2 : 3);
// ---- 2a. table close (top-down): phone ringing
const PH = { x: 560, y: 960, w: 250, h: 500 };
function anTable(g: C2, p: Pal) {
  g.fillStyle = K(p, "#8a6440", "#0b0f1a"); g.fillRect(-PAD, -PAD, W + 2 * PAD, H + 2 * PAD);
  // table planks + grain, knots, a plastic table cloth edge with a flower print
  for (let k = 0; k < 9; k++) { const x = -PAD + k * 170; g.fillStyle = K(p, k % 2 ? "#946c46" : "#82603e", k % 2 ? "#0c111d" : "#0a0e19"); g.fillRect(x, -PAD, 168, H + 2 * PAD);
    stroke(g, K(p, "rgba(50,30,14,0.35)", "rgba(30,44,70,0.35)"), 1.2, () => { for (let j = 0; j < 9; j++) { const xx = x + 10 + j * 17; g.moveTo(xx, -PAD); for (let y = -PAD; y < H + PAD; y += 60) g.lineTo(xx + 5 * Math.sin(y * 0.01 + j + k), y); } });
    ell(g, x + 60 + 40 * hs(k, 2), 300 + hs(k, 3) * 1300, 10, 22, K(p, "rgba(60,36,16,0.5)", "rgba(20,30,50,0.5)")); }
  stroke(g, K(p, "#3a2814", "#04070d"), 3, () => { for (let k = 0; k <= 9; k++) line(g, [-PAD + k * 170, -PAD], [-PAD + k * 170, H + PAD]); });
  quad(g, [[-PAD, 1380], [W + PAD, 1300], [W + PAD, H + PAD], [-PAD, H + PAD]], K(p, "#d8d0b8", "#101828"));
  for (let k = 0; k < 40; k++) { const x = -PAD + (k % 10) * 140 + 40, y = 1420 + Math.floor(k / 10) * 140 - x * 0.07; for (let j = 0; j < 5; j++) ell(g, x + Math.cos(j * 1.26) * 14, y + Math.sin(j * 1.26) * 14, 9, 5, K(p, "#c87a6a", "#1a1a2a"), j * 1.26); ell(g, x, y, 5, 5, K(p, "#e8c060", "#202020")); }
  // tudung saji (woven food cover) top-right, a plate of kuih under its edge
  ell(g, 980, 330, 330, 300, K(p, "#b88a3a", "#121626")); for (let r = 40; r < 330; r += 28) { g.strokeStyle = K(p, "rgba(70,40,10,0.6)", "rgba(40,50,70,0.5)"); g.lineWidth = 2; g.beginPath(); g.ellipse(980, 330, r, r * 0.91, 0, 0, TAU); g.stroke(); }
  stroke(g, K(p, "rgba(140,40,30,0.7)", "rgba(40,40,60,0.6)"), 3, () => { for (let k = 0; k < 16; k++) { const a = (k / 16) * TAU; line(g, [980 + Math.cos(a) * 60, 330 + Math.sin(a) * 55], [980 + Math.cos(a) * 320, 330 + Math.sin(a) * 290]); } });
  ell(g, 980, 330, 34, 30, K(p, "#7a5020", "#0a0e18"));
  // glass of water (top view rim) + spectacles + a tasbih + a folded sejadah corner + a Quran on the left
  quad(g, [[-PAD, 160], [300, 120], [330, 560], [-PAD, 610]], K(p, "#2e5a3a", "#0a1420")); stroke(g, K(p, "#d8b860", "#2a2a30"), 3, () => { g.rect(-60, 190, 300, 320); });
  hatchRect(g, p, -PAD, 120, 480, 490, 7, 0.15, 0.1, 5);
  stroke(g, K(p, "#3a2a1a", "#05080f"), 3, () => { g.moveTo(140, 760); g.quadraticCurveTo(200, 700, 260, 760); g.moveTo(140, 760); g.lineTo(60, 800); g.moveTo(260, 760); g.lineTo(340, 790); });
  for (const x of [120, 280]) { ell(g, x, 780, 56, 40, K(p, "#3a2a1a", "#05080f")); ell(g, x, 780, 50, 34, K(p, "rgba(220,230,232,0.45)", "rgba(60,80,110,0.4)")); }
  for (let k = 0; k < 33; k++) { const a = (k / 33) * TAU; ell(g, 860 + Math.cos(a) * 90, 1180 + Math.sin(a) * 70, 9, 9, K(p, "#6a3a20", "#0a0e18")); }
  ell(g, 860, 1270, 12, 16, K(p, "#6a3a20", "#0a0e18")); stroke(g, K(p, "#6a3a20", "#0a0e18"), 2, () => { line(g, [860, 1250], [866, 1310]); line(g, [856, 1286], [850, 1320]); });
  // mosquito coil on a tin plate
  ell(g, 220, 1170, 120, 90, K(p, "#9a9a92", "#101626")); stroke(g, K(p, "#3a4a2a", "#06080f"), 9, () => { for (let k = 0; k < 160; k++) { const a = k * 0.12, r = 14 + a * 6.5; if (k) g.lineTo(220 + Math.cos(a) * r, 1170 + Math.sin(a) * r * 0.75); else g.moveTo(220 + r, 1170); } });
  // phone body + case
  g.save(); g.translate(PH.x, PH.y); g.rotate(-0.12);
  g.fillStyle = "rgba(0,0,0,0.35)"; g.fillRect(-PH.w / 2 + 14, -PH.h / 2 + 18, PH.w, PH.h);
  g.fillStyle = K(p, "#1a1a20", "#03050a"); g.beginPath(); g.roundRect(-PH.w / 2, -PH.h / 2, PH.w, PH.h, 30); g.fill();
  g.restore();
}
function drawPhoneScreen(c: C2, p: Pal, t: number) {
  const ring = t - ANA, vib = Math.sin(t * 60) * 2.5 * (Math.sin(ring * 4) > 0 ? 1 : 0.2);
  c.save(); c.translate(PH.x + vib, PH.y); c.rotate(-0.12);
  const sw = PH.w - 22, sh = PH.h - 26;
  const sg = c.createLinearGradient(0, -sh / 2, 0, sh / 2); sg.addColorStop(0, K(p, "#dfe9f4", "#7fa0d8")); sg.addColorStop(1, K(p, "#b6c8de", "#4a6aa8"));
  c.fillStyle = sg; c.beginPath(); c.roundRect(-sw / 2, -sh / 2, sw, sh, 22); c.fill();
  c.fillStyle = K(p, "#1a1a20", "#03050a"); c.beginPath(); c.roundRect(-30, -sh / 2 + 10, 60, 14, 7); c.fill();
  c.fillStyle = K(p, "#2a3a5a", "#0c1830"); c.font = "600 20px sans-serif"; c.textAlign = "center"; c.fillText("5:52", 0, -sh / 2 + 52);
  ell(c, 0, -60, 56, 56, K(p, "#8aa0c0", "#2a4070")); ell(c, 0, -74, 20, 20, K(p, "#e8eef6", "#9ab4e4")); c.fillStyle = K(p, "#e8eef6", "#9ab4e4"); c.beginPath(); c.ellipse(0, -30, 34, 22, 0, Math.PI, TAU); c.fill();
  c.fillStyle = K(p, "#101820", "#0c1838"); c.font = "800 46px sans-serif"; c.fillText("ANAK", 0, 40);
  c.fillStyle = K(p, "#2a3a5a", "#1a2a50"); c.font = "600 22px sans-serif"; c.fillText("memanggil" + ".".repeat(1 + (Math.floor(ring * 2.5) % 3)), 0, 76);
  const pul = 1 + 0.08 * Math.sin(ring * 6);
  ell(c, -62, 170, 30 * pul, 30 * pul, K(p, "#c83a30", "#e05040")); ell(c, 62, 170, 30 * pul, 30 * pul, K(p, "#3aa050", "#50d070"));
  c.textAlign = "left"; c.restore();
}
function drawTable(c: C2, p: Pal, t: number, L: LayerFn) {
  L(1); full(c, p, "an:table", (g) => anTable(g, p), 1);
  // living: water rings in the glass from the vibration, coil smoke, ember, tasbih bead slide, an ant
  for (let k = 0; k < 3; k++) { const q = ((t * 1.4 + k / 3) % 1); c.strokeStyle = K(p, `rgba(255,255,255,${0.5 * (1 - q)})`, `rgba(150,180,230,${0.4 * (1 - q)})`); c.lineWidth = 1.5; c.beginPath(); c.ellipse(820, 600, 70 * q + 6, 64 * q + 6, 0, 0, TAU); c.stroke(); }
  ell(c, 820, 600, 82, 76, K(p, "rgba(230,240,244,0.25)", "rgba(90,120,160,0.2)")); c.strokeStyle = K(p, "#5a6a6a", "#203048"); c.lineWidth = 4; c.beginPath(); c.ellipse(820, 600, 82, 76, 0, 0, TAU); c.stroke();
  { const ex = 220 + Math.cos(13.6) * 102, ey = 1170 + Math.sin(13.6) * 76; ell(c, ex, ey, 6, 6, K(p, "#ff8040", "#ff7040")); glow(c, p, ex, ey, 30, "255,120,60", 0.6);
    c.strokeStyle = K(p, "rgba(120,110,100,0.5)", "rgba(150,160,190,0.35)"); c.lineWidth = 3; c.beginPath(); c.moveTo(ex, ey);
    for (let k = 1; k < 30; k++) c.lineTo(ex + Math.sin(k * 0.35 + t * 1.3) * (4 + k * 1.6), ey - k * 14); c.stroke(); }
  { const ax = 420 + ((t * 30) % 400), ay = 1480 - ((t * 30) % 400) * 0.1; ell(c, ax, ay, 4, 2.5, K(p, "#2a1a10", "#03050a")); ell(c, ax - 6, ay, 3, 2, K(p, "#2a1a10", "#03050a")); }
  drawPhoneScreen(c, p, t);
  glow(c, p, PH.x, PH.y, 420, "150,190,255", 0.25);
}
// ---- 2b. kampung living room: the mother on the phone
const MK = { x: 320, y: 1960 };
function anRoom(g: C2, p: Pal) {
  g.fillStyle = K(p, "#9a7448", "#0b0f1a"); g.fillRect(-PAD, -PAD, W + 2 * PAD, H + 2 * PAD);
  for (let x = -PAD; x < W + PAD; x += 64) { g.fillStyle = K(p, hs(x, 1) > 0.5 ? "#a07a4c" : "#8e6a42", hs(x, 1) > 0.5 ? "#0c111d" : "#0a0e19"); g.fillRect(x, -PAD, 62, 1400 + PAD);
    stroke(g, K(p, "rgba(40,24,10,0.45)", "rgba(2,4,8,0.6)"), 2, () => line(g, [x + 62, -PAD], [x + 62, 1400])); hatchRect(g, p, x, -PAD, 62, 1400 + PAD, 11, 0.1, 0.05, x); }
  g.fillStyle = K(p, "#6a4a2a", "#070b15"); g.fillRect(-PAD, 880, W + 2 * PAD, 24); g.fillRect(-PAD, 300, W + 2 * PAD, 18); // rails
  // window (nako, wooden frame) with the night: moon, coconut palm, kampung roof, a street lamp
  const wx = 560, wy = 470, ww = 340, wh = 380;
  g.fillStyle = K(p, "#4a5878", "#081028"); g.fillRect(wx, wy, ww, wh);
  ell(g, wx + 250, wy + 80, 26, 26, K(p, "#f4eed8", "#c8d4f0"));
  quad(g, [[wx, wy + 300], [wx + 120, wy + 250], [wx + 240, wy + 300], [wx + 240, wy + wh], [wx, wy + wh]], K(p, "#2a2a30", "#04070f"));
  stroke(g, K(p, "#1a1a20", "#03050a"), 6, () => { g.moveTo(wx + 300, wy + wh); g.quadraticCurveTo(wx + 280, wy + 200, wx + 230, wy + 130); });
  for (let k = 0; k < 7; k++) { const a = -2.8 + k * 0.45; stroke(g, K(p, "#1a1a20", "#03050a"), 3, () => { g.moveTo(wx + 230, wy + 130); g.quadraticCurveTo(wx + 230 + Math.cos(a) * 60, wy + 130 + Math.sin(a) * 50, wx + 230 + Math.cos(a) * 110, wy + 150 + Math.sin(a) * 40 + 30); }); }
  ell(g, wx + 70, wy + 280, 5, 5, K(p, "#ffe0a0", "#ffd890")); 
  for (let k = 0; k < 14; k++) { const yy = wy + 10 + k * 26; g.fillStyle = K(p, "rgba(220,230,236,0.25)", "rgba(90,120,170,0.18)"); g.fillRect(wx + 6, yy, ww - 12, 20); }
  g.strokeStyle = K(p, "#5a3a1a", "#05080f"); g.lineWidth = 14; g.strokeRect(wx, wy, ww, wh); g.lineWidth = 6; g.beginPath(); g.moveTo(wx + ww / 2, wy); g.lineTo(wx + ww / 2, wy + wh); g.stroke();
  // framed calligraphy (abstract strokes), family photo, calendar with grid, a wall clock, a light switch, a hanging songkok on a nail
  g.fillStyle = K(p, "#3a2a18", "#05080f"); g.fillRect(70, 380, 330, 170); g.fillStyle = K(p, "#1e3a2c", "#081420"); g.fillRect(82, 392, 306, 146);
  stroke(g, K(p, "#d8b860", "#4a4a40"), 3, () => { for (let k = 0; k < 6; k++) { const x = 110 + k * 48; g.moveTo(x, 500); g.quadraticCurveTo(x + 20, 420 + 30 * hs(k, 7), x + 36, 470); g.moveTo(x + 6, 520); g.lineTo(x + 30, 512); } ell(g, 235, 440, 5, 5, K(p, "#d8b860", "#4a4a40")); });
  g.fillStyle = K(p, "#3a2a18", "#05080f"); g.fillRect(120, 620, 120, 150); g.fillStyle = K(p, "#b8a888", "#141c2c"); g.fillRect(130, 630, 100, 130);
  for (let k = 0; k < 3; k++) { ell(g, 152 + k * 28, 690, 11, 13, K(p, "#4a3a2a", "#0a0e18")); ell(g, 152 + k * 28, 735, 14, 22, K(p, "#4a3a2a", "#0a0e18")); }
  g.fillStyle = K(p, "#f2ece0", "#18202e"); g.fillRect(960, 560, 120, 170); g.fillStyle = K(p, "#b83a2a", "#201828"); g.fillRect(960, 560, 120, 30);
  stroke(g, K(p, "rgba(60,50,40,0.5)", "rgba(80,90,110,0.4)"), 1, () => { for (let k = 0; k < 6; k++) line(g, [966, 600 + k * 22], [1074, 600 + k * 22]); for (let k = 0; k < 7; k++) line(g, [966 + k * 18, 600], [966 + k * 18, 710]); });
  clockFace(g, p, 760, 370, 40);
  g.fillStyle = K(p, "#e8e0cc", "#141c2e"); g.fillRect(470, 760, 30, 46);
  // cabinet with glass doors (cups, a rehal + Quran on top), TV on a low cabinet, a stand fan, a rattan chair, a low table with a tudung saji
  g.fillStyle = K(p, "#5a3a1e", "#070b15"); g.fillRect(-PAD, 940, 330, 520); g.fillStyle = K(p, "rgba(200,214,220,0.35)", "rgba(60,80,120,0.25)"); g.fillRect(-120, 970, 120, 220); g.fillRect(20, 970, 120, 220);
  for (let k = 0; k < 6; k++) { const x = -100 + (k % 3) * 40 + (k > 2 ? 140 : 0); stroke(g, K(p, "#e8e0d0", "#2a3450"), 3, () => { g.moveTo(x, 1060); g.lineTo(x + 8, 1100); g.lineTo(x + 24, 1100); g.lineTo(x + 30, 1060); }); }
  quad(g, [[30, 940], [110, 900], [190, 940], [110, 930]], K(p, "#6a4a2a", "#0a0e18")); quad(g, [[60, 922], [110, 890], [160, 922], [110, 912]], K(p, "#2a4a3a", "#0a1420"));
  g.fillStyle = K(p, "#3a2a1a", "#05080f"); g.fillRect(640, 1180, 300, 160); g.fillStyle = K(p, "#1a1a20", "#03050a"); g.fillRect(670, 990, 240, 170); g.fillStyle = K(p, "#2a3036", "#081020"); g.fillRect(684, 1002, 212, 140);
  stroke(g, K(p, "rgba(200,210,220,0.3)", "rgba(80,100,140,0.3)"), 2, () => { line(g, [700, 1010], [760, 1130]); line(g, [720, 1010], [790, 1130]); });
  stroke(g, K(p, "#2a2a2e", "#04070d"), 6, () => { line(g, [790, 1160], [790, 1180]); line(g, [760, 1180], [820, 1180]); });
  // floor boards + mengkuang mat with a woven check
  g.fillStyle = K(p, "#6a4a2a", "#080c16"); g.fillRect(-PAD, 1400, W + 2 * PAD, H + PAD - 1400);
  stroke(g, K(p, "rgba(30,18,8,0.5)", "rgba(2,4,8,0.6)"), 2, () => { for (let k = 0; k < 10; k++) { const y = 1400 + Math.pow(k / 10, 1.4) * 700; line(g, [-PAD, y], [W + PAD, y]); } });
  quad(g, [[200, 1500], [1200, 1480], [1260, H + PAD], [100, H + PAD]], K(p, "#c8aa70", "#101626"));
  stroke(g, K(p, "rgba(110,70,30,0.5)", "rgba(40,50,70,0.5)"), 2, () => { for (let k = 0; k < 30; k++) { line(g, [200 + k * 34, 1500], [100 + k * 40, H + PAD]); } for (let k = 0; k < 12; k++) line(g, [150, 1520 + k * 40], [1260, 1500 + k * 40]); });
  // kitchen doorway at the right with a door curtain, a hanging pot, the gas cylinder
  g.fillStyle = K(p, "#4a3a28", "#060a14"); g.fillRect(1100, 400, 200, 1000); g.fillStyle = K(p, "#3a2a18", "#04070d"); g.fillRect(1090, 390, 14, 1010);
  ell(g, 1180, 1340, 40, 60, K(p, "#a03a2a", "#160c18")); ell(g, 1180, 760, 50, 22, K(p, "#9a9a92", "#101626"));
  // a cat asleep on the mat (static body; breathing drawn live)
}
function drawRoom(c: C2, p: Pal, t: number, L: LayerFn) {
  L(0.85); full(c, p, "an:room", (g) => anRoom(g, p), 1.15);
  clockHands(c, p, 760, 370, 40, 5, 53 + (t - AN_IB) / 60, t);
  curtain(c, p, 560, 470, 150, 300, 0.4 * Math.sin(t * 0.8) + 0.5 * gust(t), K(p, "#c89a6a", "#121626"), 3); curtain(c, p, 760, 470, 140, 300, 0.4 * Math.sin(t * 0.8 + 1), K(p, "#c89a6a", "#121626"), 4);
  curtain(c, p, 1110, 400, 180, 520, 0.3 * Math.sin(t * 0.6 + 2), K(p, "#7a8a5a", "#0c1420"), 5);
  // stand fan: head oscillating, blades a blur disc
  { const x = 1000, y = 1100, a = Math.sin(t * 0.6) * 0.5; stroke(c, K(p, "#2a2a2e", "#04070d"), 7, () => line(c, [x, y], [x, 1460])); ell(c, x, 1462, 46, 12, K(p, "#2a2a2e", "#04070d"));
    ell(c, x + 10 * a, y - 10, 70 * Math.cos(a) + 8, 74, K(p, "rgba(60,60,64,0.35)", "rgba(10,14,26,0.6)")); stroke(c, K(p, "#3a3a3e", "#060a14"), 2, () => { for (let k = 0; k < 7; k++) { const q = (k / 7) * TAU + t * 0.4; c.moveTo(x + 10 * a, y - 10); c.lineTo(x + 10 * a + Math.cos(q) * 70 * Math.cos(a), y - 10 + Math.sin(q) * 74); } }); }
  // the cat breathing on the mat, tail tip twitching
  { const br = 1 + 0.03 * Math.sin(t * 2.4), x = 760, y = 1640; ell(c, x, y, 110 * br, 50 * br, K(p, "#d0a060", "#0a0e1a")); ell(c, x + 96, y - 26, 40, 34, K(p, "#d0a060", "#0a0e1a"));
    quad(c, [[x + 80, y - 50], [x + 92, y - 80], [x + 104, y - 52]], K(p, "#d0a060", "#0a0e1a")); quad(c, [[x + 110, y - 50], [x + 126, y - 76], [x + 130, y - 44]], K(p, "#d0a060", "#0a0e1a"));
    stroke(c, K(p, "#d0a060", "#0a0e1a"), 12, () => { c.moveTo(x - 100, y + 10); c.quadraticCurveTo(x - 60, y + 70, x + 20 + 10 * Math.sin(t * 1.7), y + 56); });
    stroke(c, K(p, "rgba(90,50,20,0.6)", "rgba(0,0,0,0.5)"), 2, () => { for (let k = 0; k < 5; k++) { c.moveTo(x - 60 + k * 30, y - 44); c.quadraticCurveTo(x - 50 + k * 30, y - 10, x - 64 + k * 30, y + 20); } }); }
  for (let k = 0; k < 2; k++) moth(c, p, 1180, 700, 50 + 20 * k, t, 30 + k, 1);
  L(1);
  const J = mak(c, p, MK.x, MK.y, MED, p.fig, { dir: 1, gripB: "phone", reachB: undefined, torchOn: 1, head: 0.12, idle: { t, seed: 4, amount: 0.5 } }, { t, act: "worry", seed: 4 });
  void J;
  fgBlur(c, L, 9, () => { c.fillStyle = K(p, "#2a1a10", "#020408"); c.fillRect(W - 40, -PAD, 80, H + 2 * PAD); });
}
// ---- 2c. dorm wall: only shadows (a student's shadow jerks, two teachers' shadows hold her shoulders)
const jerk = (t: number) => { let v = 0; for (const [k, a] of [[0.04, 1], [0.32, -0.8], [0.55, 0.5]] as [number, number][]) { const d = t - (AN_MA + k); v += a * (d > 0 ? Math.exp(-d / 0.12) * Math.sin(Math.min(d, 0.2) / 0.2 * Math.PI * 0.5) : 0); } return v; };
function anWall(g: C2, p: Pal) {
  g.fillStyle = K(p, "#e6dcc2", "#0d1322"); g.fillRect(-PAD, -PAD, W + 2 * PAD, H + 2 * PAD); hatchRect(g, p, -PAD, -PAD, W + 2 * PAD, 1700, 8, 0.07, 0.3, 9);
  g.fillStyle = K(p, "#7d927c", "#0a1220"); g.fillRect(-PAD, 1380, W + 2 * PAD, 300); g.fillStyle = K(p, "#4e6a58", "#070d18"); g.fillRect(-PAD, 1372, W + 2 * PAD, 10);
  g.fillStyle = K(p, "#3a3226", "#04070d"); g.fillRect(-PAD, 1680, W + 2 * PAD, H + PAD - 1680);
  louvre(g, p, 830, 520, 260, 300, 7, "night"); g.fillStyle = K(p, "#ece6d2", "#18202e"); g.fillRect(90, 360, 110, 150); g.fillStyle = K(p, "#2a5a8a", "#0c1830"); g.fillRect(90, 360, 110, 26);
  stroke(g, K(p, "rgba(60,48,34,0.4)", "rgba(40,56,90,0.3)"), 1.2, () => { for (let k = 0; k < 8; k++) line(g, [100, 400 + k * 13], [190, 400 + k * 13]); g.moveTo(400, 300); g.lineTo(430, 380); g.lineTo(420, 460); });
  for (const x of [320, 620]) { ell(g, x, 1300, 10, 10, K(p, "#8a8274", "#0a1020")); }
}
let SHC: HTMLCanvasElement | null = null;
const SHR = 0.25;
function wallShadows(c: C2, p: Pal, t: number) {
  if (!SHC) { SHC = document.createElement("canvas"); SHC.width = Math.ceil((W + 2 * PAD) * SHR); SHC.height = Math.ceil((H + 2 * PAD) * SHR); }
  const g = SHC.getContext("2d")!; g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = "source-over"; g.clearRect(0, 0, SHC.width, SHC.height);
  g.scale(SHR, SHR); g.translate(PAD, PAD); drawShadowFigs(g, p, t);
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = "source-in"; g.fillStyle = "#000"; g.fillRect(0, 0, SHC.width, SHC.height); g.globalCompositeOperation = "source-over";
  const a0 = c.globalAlpha; c.globalAlpha = lit(p) ? 0.5 : 0.75; c.imageSmoothingEnabled = true; c.drawImage(SHC, -PAD, -PAD, W + 2 * PAD, H + 2 * PAD); c.globalAlpha = a0;
}
function drawShadowFigs(c: C2, p: Pal, t: number) {
  const j = jerk(t), SH = 960, gy = 1800;
  c.save();
  c.translate(540, gy); c.transform(1, 0, -0.12, 1, 0, 0); c.translate(-540, -gy);
  const sx = 540 + 40 * j;
  c.save(); c.translate(sx, gy); c.rotate(0.07 * j); c.translate(-sx, -gy);
  const JS = kakak(c, p, sx, gy, SH, "#000", { dir: 1, head: 0.25 - 0.2 * j, lean: 0.06 * j, gripF: "fist", gripB: "fist", idle: { t, seed: 21, amount: 0.3 } }, { t, act: "stand", seed: 21 });
  c.restore();
  const shL: P2 = [JS.sh[0] - 0.06 * SH + 40 * j, JS.sh[1] + 0.02 * SH], shR: P2 = [JS.sh[0] + 0.04 * SH + 40 * j, JS.sh[1] + 0.04 * SH];
  kakak(c, p, sx - 0.36 * SH + 12 * j, gy, SH * 1.05, "#000", { dir: 1, lean: 0.1, head: 0.1, reachB: shL, gripB: "open", reachF: [shL[0] + 10, shL[1] + 0.18 * SH], gripF: "open", idle: { t, seed: 22, amount: 0.3 } }, { t, act: "stand", seed: 22 });
  kakak(c, p, sx + 0.38 * SH + 12 * j, gy, SH * 1.03, "#000", { dir: -1, lean: 0.1, head: 0.12, reachB: shR, gripB: "open", reachF: [shR[0] - 10, shR[1] + 0.2 * SH], gripF: "open", idle: { t, seed: 23, amount: 0.3 } }, { t, act: "stand", seed: 23 });
  c.restore();
}
function drawWall(c: C2, p: Pal, t: number, L: LayerFn) {
  L(0.9); full(c, p, "an:wall", (g) => anWall(g, p), 1);
  curtain(c, p, 836, 526, 120, 220, 0.5 * Math.sin(t * 0.9) + 0.6 * gust(t), K(p, "#b05a48", "#0c1424"), 7);
  L(1); wallShadows(c, p, t);
  cicak(c, p, 300, 260, 1.3, t, 9, 0.4);
  // foreground: a bunk post + the edge of a mosquito net swinging (blurred), a lamp glow source at the low left
  fgBlur(c, L, 8, () => { c.fillStyle = K(p, "#1a1410", "#020408"); c.fillRect(-40, -PAD, 70, H + 2 * PAD); c.fillRect(-PAD, 1500, 260, 26);
    c.fillStyle = K(p, "rgba(230,226,214,0.5)", "rgba(60,80,110,0.35)"); const sw = 30 * jerk(t) + 10 * Math.sin(t * 0.9); quad(c, [[30, -PAD], [190, -PAD], [210 + sw, 1300], [40 + sw * 0.4, 1320]], c.fillStyle as string); });
}
// ---- 2d. muntah: a calm close on the floor: basin, towel, a warden kneeling with a cup of water; the student only from behind
const MU_GY = 1330, MU_H = 820;
function anFloor(g: C2, p: Pal) {
  g.fillStyle = K(p, "#e2d8be", "#0d1322"); g.fillRect(-PAD, -PAD, W + 2 * PAD, 800 + PAD); hatchRect(g, p, -PAD, -PAD, W + 2 * PAD, 800 + PAD, 8, 0.06, 0.3, 11);
  g.fillStyle = K(p, "#7d927c", "#0a1220"); g.fillRect(-PAD, 520, W + 2 * PAD, 260); g.fillStyle = K(p, "#3e4a40", "#04070d"); g.fillRect(-PAD, 770, W + 2 * PAD, 14);
  // bunk leg + lower frame + a pail, a locker corner
  g.fillStyle = K(p, "#3a3a3e", "#04070d"); g.fillRect(860, 180, 22, 640); g.fillRect(640, 560, 400, 20); quad(g, [[640, 520], [1100, 520], [1100, 560], [640, 560]], K(p, "#d8d0e0", "#141c2e"));
  g.fillStyle = K(p, "#8a9098", "#0c1220"); g.fillRect(-PAD, 100, 300, 690); stroke(g, K(p, "#4a5058", "#04070d"), 2, () => { for (let k = 0; k < 4; k++) line(g, [-120 + k * 20, 180], [-60 + k * 20, 180]); g.rect(-PAD + 10, 120, 280, 650); });
  ell(g, 1030, 800, 70, 14, K(p, "#3a6aa0", "#0c1628")); quad(g, [[960, 700], [1100, 700], [1090, 800], [970, 800]], K(p, "#3a6aa0", "#0c1628"));
  // tiles in perspective
  g.fillStyle = K(p, "#c8bea4", "#0b101c"); g.fillRect(-PAD, 784, W + 2 * PAD, H + PAD - 784);
  stroke(g, K(p, "rgba(70,60,44,0.45)", "rgba(30,44,74,0.5)"), 2, () => { for (let k = 0; k < 10; k++) { const y = 784 + Math.pow(k / 10, 1.6) * 1300; line(g, [-PAD, y], [W + PAD, y]); } for (let k = -10; k < 20; k++) { const x = 540 + k * 90; line(g, [x, 784], [540 + (x - 540) * 3.4, H + PAD]); } });
  for (let k = 0; k < 500; k++) { const x = -PAD + hs(k, 61) * (W + 2 * PAD), y = 790 + hs(k, 62) * 1250; g.fillStyle = K(p, "rgba(80,70,50,0.25)", "rgba(40,56,90,0.25)"); g.fillRect(x, y, 2, 2); }
}
function basin(c: C2, p: Pal, x: number, y: number, r: number) {
  quad(c, [[x - r, y - r * 0.55], [x + r, y - r * 0.55], [x + r * 0.8, y + r * 0.1], [x - r * 0.8, y + r * 0.1]], K(p, "#d87a8a", "#1a1426"));
  ell(c, x, y + r * 0.1, r * 0.8, r * 0.2, K(p, "#c86a7a", "#161022"));
  ell(c, x, y - r * 0.55, r, r * 0.3, K(p, "#b85a6a", "#140e20")); ell(c, x, y - r * 0.53, r * 0.88, r * 0.24, K(p, "#e898a6", "#20182e"));
  stroke(c, K(p, "rgba(255,255,255,0.4)", "rgba(120,140,190,0.3)"), 2, () => { for (let k = 0; k < 4; k++) line(c, [x - r * 0.9 + k * r * 0.12, y - r * 0.45], [x - r * 0.75 + k * r * 0.12, y]); });
}
function drawFloor(c: C2, p: Pal, t: number, L: LayerFn) {
  L(0.9); full(c, p, "an:floor", (g) => anFloor(g, p), 1);
  L(1);
  // props: basin, folded towel, a mineral water bottle, minyak angin, tissue box
  basin(c, p, 440, 1450, 120);
  { const ox = 140, oy = 130; quad(c, [[470 + ox, 1330 + oy], [640 + ox, 1316 + oy], [660 + ox, 1372 + oy], [486 + ox, 1390 + oy]], K(p, "#f0ece0", "#1a2236")); stroke(c, K(p, "rgba(60,50,40,0.5)", "rgba(0,0,0,0.5)"), 2, () => { line(c, [474 + ox, 1346 + oy], [644 + ox, 1332 + oy]); line(c, [478 + ox, 1360 + oy], [650 + ox, 1346 + oy]); });
    quad(c, [[470 + ox, 1316 + oy], [640 + ox, 1300 + oy], [644 + ox, 1318 + oy], [474 + ox, 1334 + oy]], K(p, "#4a78a8", "#0c1428")); }
  { const x = 250, y = 1490; c.fillStyle = K(p, "rgba(220,236,244,0.7)", "rgba(80,110,160,0.5)"); c.fillRect(x, y - 150, 50, 150); c.fillStyle = K(p, "#3a7ab0", "#101c30"); c.fillRect(x, y - 110, 50, 40); c.fillRect(x + 12, y - 172, 26, 22); }
  { const x = 320, y = 1500; c.fillStyle = K(p, "#2a7a4a", "#0a1a1a"); c.fillRect(x, y - 50, 22, 50); c.fillStyle = K(p, "#e8c040", "#202020"); c.fillRect(x + 4, y - 62, 14, 12); }
  // the student from behind (sitting, knees up, head bowed: no face), the warden kneeling with a cup of water
  const SJ = kakak(c, p, 150, MU_GY + 40, Math.round(MU_H * 0.98), p.fig, { dir: -1, posture: "kneesUp", head: 0.45, idle: { t, seed: 31, amount: 0.4 } }, { t, act: "stand", seed: 31 });
  const offer = settle(t, AN_MU - 0.1, AN_MU + 0.6, 0, 1, 0.04);
  const cup: P2 = [lerp(700, 590, offer), lerp(1060, 1020, offer) + 3 * Math.sin(t * 1.3)];
  const back: P2 = [SJ.sh[0] + 0.08 * MU_H, SJ.sh[1] + 0.06 * MU_H + 4 * Math.sin(t * 2)];
  const JW = kakak(c, p, 840, MU_GY, MU_H, p.fig, { dir: -1, posture: "kneel", lean: 0.12, head: 0.3, gripB: "glass", reachB: cup, gripF: "open", reachF: back, idle: { t, seed: 32, amount: 0.4 } }, { t, act: "stand", seed: 32 });
  { const a = JW.anchB.c, r = 0.024 * MU_H; c.fillStyle = K(p, "rgba(220,236,244,0.75)", "rgba(110,140,190,0.55)"); c.fillRect(a[0] - r, a[1] - 0.06 * MU_H, 2 * r, 0.09 * MU_H);
    ell(c, a[0], a[1] - 0.06 * MU_H, r, r * 0.3, K(p, "rgba(180,210,230,0.9)", "rgba(140,170,220,0.6)")); drawGripFingers(c, JW, "B", p.fig); }
  fgBlur(c, L, 9, () => { c.fillStyle = K(p, "#1a1410", "#020408"); c.fillRect(W - 20, 600, 60, 1400); });
}
function drawAngry(c: C2, p: Pal, _u: number, t: number, L: LayerFn) {
  const s = anSec(t); if (s === 0) drawTable(c, p, t, L); else if (s === 1) drawRoom(c, p, t, L); else if (s === 2) drawWall(c, p, t, L); else drawFloor(c, p, t, L);
}
function angryLights(_u: number, t: number): Light[] {
  const s = anSec(t);
  if (s === 0) return [{ k: "spot", x: PH.x, y: PH.y, r: 520, i: 0.85, col: PHONE }, { k: "spot", x: 900, y: 300, r: 700, i: 0.22, col: WARM }, { k: "spot", x: 200, y: 1100, r: 200, i: 0.25, col: [255, 140, 80] }];
  if (s === 1) return [{ k: "spot", x: 470, y: 900, r: 380, i: 0.7, col: PHONE }, { k: "spot", x: 1180, y: 700, r: 520, i: 0.45, col: LAMP }, { k: "spot", x: 730, y: 640, r: 360, i: 0.4, col: MOON }, { k: "spot", x: 500, y: 1500, r: 700, i: 0.15, col: LAMP }];
  if (s === 2) return [{ k: "spot", x: 180, y: 1500, r: 1300, i: 0.75, col: LAMP }, { k: "spot", x: 960, y: 670, r: 300, i: 0.25, col: MOON }];
  return [{ k: "spot", x: 540, y: 500, r: 1100, i: 0.6, col: FLUO }, { k: "spot", x: 500, y: 1100, r: 600, i: 0.35, col: LAMP }];
}
const AN_CAM = cuts([
  { a: ANA, z0: 1.04, z1: 1.1, cx0: 560, cy0: 960 },
  { a: AN_IB, z0: 1.06, z1: 1.12, cx0: 520, cy0: 960, cx1: 500, cy1: 940 },
  { a: AN_MA, z0: 1.06, z1: 1.1, cx0: 540, cy0: 1000 },
  { a: AN_MU, z0: 1.08, z1: 1.12, cx0: 540, cy0: 1000, cx1: 520, cy1: 990 },
], ANB);

// =================================================================================================
// 3. SURAU (31.13-34.31): that night they sleep in the surau: rows of students lying on the carpet under blankets (girls nearest, a sheer
//    tabir, boys beyond), the ustaz awake reading by a small lamp, fans turning, moths; [surau] cut outside: the open door, warm light,
//    rows of slippers on the steps, the night, crickets.
// =================================================================================================
const [SUA, SUB] = SHOT_RANGE("surau");
const SU_CUT = CUE("surau");
const SU_HZ = 560, SU_BASE = 860;
const sS = (y: number) => (y - SU_HZ) / 1240;
const SU_ROWS: { y: number; xs: number[]; kind: "g" | "b" }[] = [
  { y: 940, xs: [60, 330, 600], kind: "b" }, { y: 1030, xs: [-20, 260, 540], kind: "b" },
  { y: 1300, xs: [120, 470], kind: "g" }, { y: 1460, xs: [-40, 330], kind: "g" }, { y: 1650, xs: [-120, 380], kind: "g" },
];
const US = { x: 800, y: 1400 };
function suInterior(g: C2, p: Pal) {
  // back wall + ceiling band
  g.fillStyle = K(p, "#e8e0c8", "#0d1322"); g.fillRect(-PAD, -PAD, W + 2 * PAD, SU_BASE + PAD);
  hatchRect(g, p, -PAD, 120, W + 2 * PAD, SU_BASE - 120, 9, 0.06, 0.2, 13);
  g.fillStyle = K(p, "#cfc4a8", "#0a0f1c"); g.fillRect(-PAD, -PAD, W + 2 * PAD, 120 + PAD); g.fillStyle = K(p, "#a8946a", "#080c18"); g.fillRect(-PAD, 112, W + 2 * PAD, 14);
  for (let x = -PAD; x < W + PAD; x += 40) { quad(g, [[x, 126], [x + 20, 126], [x + 10, 140]], K(p, "#b89a5a", "#0a0e1a")); } // carved fascia
  g.fillStyle = K(p, "#c8b890", "#0b101e"); g.fillRect(-PAD, SU_BASE - 120, W + 2 * PAD, 120); // tiled dado
  stroke(g, K(p, "rgba(90,70,40,0.35)", "rgba(30,44,74,0.4)"), 1, () => { for (let x = -PAD; x < W + PAD; x += 30) line(g, [x, SU_BASE - 120], [x, SU_BASE]); line(g, [-PAD, SU_BASE - 60], [W + PAD, SU_BASE - 60]); });
  // mihrab niche (arched, tiled) with a small lamp niche, a calligraphy band over it
  const mx = 420; g.fillStyle = K(p, "#8a6a40", "#070b15"); g.beginPath(); g.moveTo(mx - 110, SU_BASE); g.lineTo(mx - 110, 420); g.quadraticCurveTo(mx, 260, mx + 110, 420); g.lineTo(mx + 110, SU_BASE); g.closePath(); g.fill();
  g.fillStyle = K(p, "#3a6a6a", "#081420"); g.beginPath(); g.moveTo(mx - 86, SU_BASE); g.lineTo(mx - 86, 432); g.quadraticCurveTo(mx, 300, mx + 86, 432); g.lineTo(mx + 86, SU_BASE); g.closePath(); g.fill();
  stroke(g, K(p, "rgba(220,200,140,0.5)", "rgba(60,80,110,0.4)"), 1.5, () => { for (let k = 0; k < 9; k++) for (let j = 0; j < 5; j++) { const x = mx - 70 + j * 35, y = 460 + k * 44; g.moveTo(x, y); g.lineTo(x + 17, y + 22); g.lineTo(x, y + 44); g.lineTo(x - 17, y + 22); g.closePath(); } });
  g.fillStyle = K(p, "#1e3a2c", "#081420"); g.fillRect(mx - 200, 190, 400, 60); stroke(g, K(p, "#d8b860", "#4a4a40"), 2.5, () => { for (let k = 0; k < 10; k++) { const x = mx - 180 + k * 38; g.moveTo(x, 236); g.quadraticCurveTo(x + 12, 196 + 14 * hs(k, 2), x + 26, 228); } });
  // mimbar: wooden pulpit with steps and a small canopy
  { const x = 580; g.fillStyle = K(p, "#6a4424", "#060a14"); g.fillRect(x, 520, 120, SU_BASE - 520); quad(g, [[x - 10, 520], [x + 130, 520], [x + 110, 470], [x + 10, 470]], K(p, "#5a3a1e", "#05080f"));
    for (let k = 0; k < 5; k++) g.fillRect(x - 30 - k * 18, SU_BASE - 60 - k * 50, 40 + k * 18, 12); hatchRect(g, p, x, 520, 120, SU_BASE - 520, 6, 0.22, 0.05, 4);
    stroke(g, K(p, "#3a2410", "#03050a"), 2, () => { for (let k = 0; k < 6; k++) { g.moveTo(x + 10 + k * 18, 560); g.quadraticCurveTo(x + 19 + k * 18, 540, x + 28 + k * 18, 560); } }); }
  // arched windows (night) left, Quran shelf, prayer-time board, clock, calligraphy frame, speakers
  for (const x of [-60, 150]) { g.fillStyle = K(p, "#4a5878", "#081028"); g.beginPath(); g.moveTo(x, 760); g.lineTo(x, 420); g.quadraticCurveTo(x + 60, 350, x + 120, 420); g.lineTo(x + 120, 760); g.closePath(); g.fill();
    stroke(g, K(p, "#5a4a30", "#05080f"), 5, () => { line(g, [x + 60, 380], [x + 60, 760]); line(g, [x, 560], [x + 120, 560]); }); }
  g.fillStyle = K(p, "#5a3a1e", "#060a14"); g.fillRect(760, 600, 200, 150); for (let r = 0; r < 2; r++) for (let k = 0; k < 14; k++) { g.fillStyle = K(p, ["#2a5a3a", "#6a2a2a", "#d8b860", "#1e3a5a"][(k + r) % 4], "#0a1020"); g.fillRect(768 + k * 13, 610 + r * 70, 10, 56); }
  g.fillStyle = K(p, "#101214", "#03050a"); g.fillRect(780, 300, 260, 110); for (let k = 0; k < 6; k++) { g.fillStyle = K(p, "#c83a2a", "#ff5a40"); g.fillRect(800 + (k % 3) * 80, 316 + Math.floor(k / 3) * 46, 60, 26); }
  clockFace(g, p, 700, 330, 36);
  for (const x of [250, 1000]) { quad(g, [[x, 160], [x + 50, 160], [x + 44, 230], [x + 6, 230]], K(p, "#3a3a3e", "#060a14")); }
  // the open door at the far right: the night outside, a veranda pillar, slippers
  { const dx = 1000, dy = 500; g.fillStyle = K(p, "#3e4c6c", "#071028"); g.fillRect(dx, dy, 220, SU_BASE - dy); ell(g, dx + 160, dy + 70, 14, 14, K(p, "#f4eed8", "#c8d4f0"));
    g.fillStyle = K(p, "#2a2e36", "#04070f"); g.fillRect(dx + 60, dy, 26, SU_BASE - dy); g.beginPath(); g.ellipse(dx + 160, SU_BASE - 40, 90, 70, 0, Math.PI, TAU); g.fill();
    for (let k = 0; k < 5; k++) ell(g, dx + 20 + k * 36, SU_BASE - 6, 14, 5, K(p, "#5a5a60", "#05080f"));
    g.fillStyle = K(p, "#5a3a1e", "#05080f"); g.fillRect(dx - 16, dy - 16, 16, SU_BASE - dy + 16); g.fillRect(dx - 16, dy - 16, 240, 16);
    quad(g, [[dx - 120, SU_BASE - 90], [dx - 40, SU_BASE - 90], [dx - 46, SU_BASE], [dx - 114, SU_BASE]], K(p, "#3a6a3a", "#0a1420")); g.fillStyle = K(p, "#f0e8d0", "#1a2236"); g.fillRect(dx - 104, SU_BASE - 80, 50, 18); }
  // carpet in perspective: saf rows with arch motifs
  g.fillStyle = K(p, "#9a3a34", "#0d0c1a"); g.fillRect(-PAD, SU_BASE, W + 2 * PAD, H + PAD - SU_BASE);
  for (let k = 0; k < 14; k++) {
    const y0 = SU_BASE + Math.pow(k / 14, 1.7) * (H + PAD - SU_BASE), y1 = SU_BASE + Math.pow((k + 1) / 14, 1.7) * (H + PAD - SU_BASE), s = sS((y0 + y1) / 2), aw = 230 * s;
    g.fillStyle = K(p, k % 2 ? "#a8443a" : "#8e3430", k % 2 ? "#100e1e" : "#0c0b18"); g.fillRect(-PAD, y0, W + 2 * PAD, y1 - y0);
    stroke(g, K(p, "rgba(230,190,110,0.55)", "rgba(80,70,100,0.45)"), Math.max(1, 3 * s), () => { line(g, [-PAD, y0], [W + PAD, y0]);
      for (let x = 540 - Math.ceil((540 + PAD) / aw) * aw; x < W + PAD; x += aw) { g.moveTo(x + aw * 0.12, y1 - 2); g.lineTo(x + aw * 0.12, y0 + (y1 - y0) * 0.45); g.quadraticCurveTo(x + aw * 0.5, y0 + (y1 - y0) * 0.02, x + aw * 0.88, y0 + (y1 - y0) * 0.45); g.lineTo(x + aw * 0.88, y1 - 2); } });
  }
  for (let k = 0; k < 600; k++) { const x = -PAD + hs(k, 71) * (W + 2 * PAD), y = SU_BASE + hs(k, 72) * (H + PAD - SU_BASE); g.fillStyle = K(p, "rgba(60,20,16,0.3)", "rgba(30,30,60,0.3)"); g.fillRect(x, y, 2, 1.5); }
  // pillars (round, with base) left + right foreground-mid
  for (const [x, y] of [[-40, 1500], [960, 1240]] as [number, number][]) { const s = sS(y), w = 120 * s; g.fillStyle = K(p, "#e0d6bc", "#0e1424"); g.fillRect(x - w / 2, -PAD, w, y + PAD); hatchRect(g, p, x - w / 2, -PAD, w * 0.4, y + PAD, 5, 0.25, 0, 3); g.fillStyle = K(p, "#b8a888", "#0a0f1c"); g.fillRect(x - w * 0.65, y - 40 * s, w * 1.3, 40 * s); }
}
/** a sheer tabir (divider) across the room between the girls and the boys: translucent panels on stands, hems sway */
function tabir(c: C2, p: Pal, t: number) {
  const y = 1150, s = sS(y), h = 1.4 * 395 * s;
  for (let k = 0; k < 4; k++) { const x0 = -PAD + k * 220, x1 = x0 + 214, sw = 6 * Math.sin(t * 0.7 + k) + 6 * gust(t + k);
    c.fillStyle = K(p, "rgba(236,232,222,0.55)", "rgba(70,90,130,0.35)"); c.beginPath(); c.moveTo(x0, y - h); c.lineTo(x1, y - h); c.lineTo(x1 + sw, y - 6); c.lineTo(x0 + sw, y - 4); c.closePath(); c.fill();
    stroke(c, K(p, "rgba(120,110,90,0.35)", "rgba(20,30,50,0.5)"), 1, () => { for (let j = 1; j < 6; j++) { const xx = x0 + j * 36; c.moveTo(xx, y - h); c.lineTo(xx + sw, y - 6); } });
    stroke(c, K(p, "#6a5a40", "#04070d"), 3, () => { line(c, [x0, y - h - 8], [x0, y]); line(c, [x0 - 12, y], [x0 + 12, y]); }); }
  stroke(c, K(p, "#6a5a40", "#04070d"), 3, () => line(c, [-PAD, y - h - 4], [W * 0.82, y - h - 4]));
}
function sleeper(c: C2, p: Pal, x: number, y: number, kind: "g" | "b", seed: number, t: number) {
  const s = sS(y), Hh = Math.round(TEEN * s), br = Math.sin(t * 1.4 + seed * 1.7);
  shadowAt(c, p, x, y + 4, 0.55 * Hh, 0.05 * Hh);
  ell(c, x - 0.05 * Hh, y + 2, 0.62 * Hh, 0.07 * Hh, K(p, hs(seed, 4) > 0.5 ? "#c8a85a" : "#4a7a5a", "#0c0e1c")); // sejadah / mat
  const pose: SidePose = { dir: 1, posture: "lie", eye: 1, idle: { t, seed, amount: 0.2 } };
  const J = kind === "g" ? kakak(c, p, x, y, Hh, p.fig, pose, { t, act: "stand", seed }) : adik(c, p, x, y, Hh, p.fig, pose, { t, helmet: "none", seed });
  // pillow under the head
  ell(c, J.head[0] - 0.02 * Hh, y - 0.03 * Hh, 0.1 * Hh, 0.04 * Hh, K(p, "#f0ece0", "#18202e"));
  // blanket from the neck to the feet, breathing
  const xa = Math.min(J.neck[0], J.LB.a[0]) + 0.04 * Hh * (J.neck[0] < J.LB.a[0] ? 1 : 0), xb = Math.max(J.neck[0], J.LB.a[0]) + 0.05 * Hh, top = y - 0.16 * Hh - 0.006 * Hh * br;
  const col = K(p, ["#5a7aa8", "#c8785a", "#7a9a6a", "#d8c890", "#8a6aa0"][seed % 5], ["#0e1628", "#140f1e", "#0c1620", "#161826", "#120f22"][seed % 5]);
  c.fillStyle = col; c.beginPath(); c.moveTo(xa, y + 2); c.quadraticCurveTo(xa - 0.02 * Hh, top, xa + 0.15 * Hh, top + 0.01 * Hh); c.quadraticCurveTo(lerp(xa, xb, 0.55), top - 0.03 * Hh, xb - 0.12 * Hh, top + 0.05 * Hh); c.quadraticCurveTo(xb, top + 0.06 * Hh, xb + 0.01 * Hh, y + 2); c.closePath(); c.fill();
  stroke(c, K(p, "rgba(40,30,20,0.4)", "rgba(0,0,0,0.5)"), Math.max(1, 2 * s), () => { for (let k = 1; k < 4; k++) { const xx = lerp(xa, xb, k / 4); c.moveTo(xx, top + 0.02 * Hh); c.quadraticCurveTo(xx + 0.03 * Hh, y - 0.06 * Hh, xx - 0.01 * Hh, y); } line(c, [xa + 0.02 * Hh, top + 0.03 * Hh], [xa + 0.06 * Hh, y]); });
  return J;
}
function drawSurauIn(c: C2, p: Pal, t: number, L: LayerFn) {
  const cr = cricketsOn(t);
  L(0.85); full(c, p, "su:in", (g) => suInterior(g, p), 1.25);
  clockHands(c, p, 700, 330, 36, 11, 40 + (t - SUA) / 60, t);
  for (let k = 0; k < 3; k++) moth(c, p, 1110, 560, 30 + 14 * k, t, 40 + k, 0.7);
  for (const [x, y, s] of [[300, 300, 0.6], [780, 300, 0.6], [140, 120, 1.0], [880, 110, 1.0]] as [number, number, number][]) ceilingFan(c, p, x, y, s, t, 2.4);
  L(0.95);
  for (const R of SU_ROWS.slice(0, 2)) R.xs.forEach((x, i) => sleeper(c, p, x, R.y, R.kind, i * 7 + R.y, t));
  tabir(c, p, t);
  L(1);
  for (const R of SU_ROWS.slice(2)) R.xs.forEach((x, i) => sleeper(c, p, x, R.y, R.kind, i * 7 + R.y, t));
  // the ustaz awake by a small lamp, reading (head bowed to the book on a rehal), cross-legged, facing left
  const s = sS(US.y), UH = Math.round(ADULT * s);
  shadowAt(c, p, US.x, US.y, 0.35 * UH);
  const rh: P2 = [US.x - 0.33 * UH, US.y];
  quad(c, [[rh[0] - 0.12 * UH, rh[1] - 0.2 * UH], [rh[0], rh[1] - 0.05 * UH], [rh[0] + 0.1 * UH, rh[1] - 0.22 * UH], [rh[0] - 0.02 * UH, rh[1] - 0.34 * UH]], K(p, "#7a5030", "#070b15")); // rehal X
  quad(c, [[rh[0] - 0.1 * UH, rh[1] - 0.26 * UH], [rh[0] + 0.1 * UH, rh[1] - 0.26 * UH], [rh[0] + 0.06 * UH, rh[1] - 0.3 * UH], [rh[0] - 0.06 * UH, rh[1] - 0.3 * UH]], K(p, "#f2ead6", "#1a2236")); // open pages
  const turn = ((t - SUA) % 2.6) / 2.6;
  ustaz(c, p, US.x, US.y, UH, p.fig, { dir: -1, posture: "cross", head: 0.36, eye: 0.6, gripF: "relaxed", gripB: "open", reachB: [rh[0] + 0.07 * UH, rh[1] - 0.3 * UH + (turn > 0.85 ? -0.02 * UH : 0)], reachF: [rh[0] + 0.12 * UH, rh[1] - 0.18 * UH], idle: { t, seed: 8, amount: 0.4 } }, { t, act: "stand", seed: 8 });
  // the lamp (small reading lamp on the floor) + moths circling it
  { const lx = US.x + 0.32 * UH, ly = US.y; quad(c, [[lx - 22, ly], [lx + 22, ly], [lx + 14, ly - 14], [lx - 14, ly - 14]], K(p, "#3a3226", "#05080f")); stroke(c, K(p, "#3a3226", "#05080f"), 4, () => { c.moveTo(lx, ly - 12); c.quadraticCurveTo(lx + 20, ly - 90, lx - 10, ly - 120); });
    quad(c, [[lx - 34, ly - 100], [lx + 10, ly - 120], [lx + 16, ly - 96], [lx - 26, ly - 78]], K(p, "#c8a050", "#2a2018")); glow(c, p, lx - 12, ly - 80, 160, "255,200,130", 0.5);
    for (let k = 0; k < 4; k++) moth(c, p, lx - 10, ly - 120, 26 + 12 * k, t, 50 + k, 0.8 + 0.2 * cr); }
  // foreground: slippers + a folded telekung near the camera, a tasbih (blurred)
  fgBlur(c, L, 8, () => { c.fillStyle = K(p, "#1a1410", "#020408"); c.fillRect(-PAD, 1780, 380, 200); ell(c, 900, 1800, 160, 60, K(p, "#e8e2d2", "#0a1020")); });
}
// ---- outside view at [surau]
function suOutside(g: C2, p: Pal) {
  const sky = g.createLinearGradient(0, -PAD, 0, 900); sky.addColorStop(0, K(p, "#7a8098", "#050a18")); sky.addColorStop(1, K(p, "#a4a8b4", "#0e1a34")); g.fillStyle = sky; g.fillRect(-PAD, -PAD, W + 2 * PAD, 1100 + PAD);
  for (let k = 0; k < 70; k++) ell(g, hs(k, 81) * (W + 2 * PAD) - PAD, hs(k, 82) * 520, 1 + hs(k, 83), 1 + hs(k, 83), K(p, "rgba(255,255,240,0.6)", "rgba(220,230,255,0.8)"));
  ell(g, 880, 160, 34, 34, K(p, "#f4eed8", "#d8e0f8"));
  // coconut palms + hills silhouettes
  g.fillStyle = K(p, "#5a5e6a", "#060c1c"); g.beginPath(); g.moveTo(-PAD, 760); for (let x = -PAD; x <= W + PAD; x += 40) g.lineTo(x, 700 - 60 * Math.sin(x * 0.006 + 1) - 30 * Math.sin(x * 0.017)); g.lineTo(W + PAD, 900); g.lineTo(-PAD, 900); g.fill();
  for (const [x, h] of [[60, 640], [1010, 700]] as [number, number][]) { stroke(g, K(p, "#2a2c34", "#03060f"), 10, () => { g.moveTo(x, 1000); g.quadraticCurveTo(x + 30, 1000 - h * 0.5, x + 10, 1000 - h); });
    for (let k = 0; k < 9; k++) { const a = -3 + k * 0.42; stroke(g, K(p, "#2a2c34", "#03060f"), 4, () => { g.moveTo(x + 10, 1000 - h); g.quadraticCurveTo(x + 10 + Math.cos(a) * 90, 1000 - h + Math.sin(a) * 60, x + 10 + Math.cos(a) * 170, 1000 - h + 60 + Math.sin(a) * 50); }); } }
  // the surau: dome + finial, roof, walls, veranda, the open door with warm light
  ell(g, 540, 380, 150, 130, K(p, "#8aa09a", "#0c1626")); g.fillStyle = K(p, "#8aa09a", "#0c1626"); g.fillRect(390, 380, 300, 90);
  stroke(g, K(p, "rgba(40,50,50,0.5)", "rgba(0,0,0,0.5)"), 2, () => { for (let k = 1; k < 8; k++) { const x = 390 + k * 37.5; g.moveTo(x, 470); g.quadraticCurveTo(540 + (x - 540) * 0.6, 300, 540, 252); } });
  stroke(g, K(p, "#c8a850", "#3a3a40"), 4, () => line(g, [540, 250], [540, 190])); g.fillStyle = K(p, "#c8a850", "#3a3a40"); g.beginPath(); g.arc(540, 180, 14, 0.6, TAU - 0.6); g.fill();
  quad(g, [[120, 640], [960, 640], [1040, 560], [40, 560]], K(p, "#7a5a3e", "#080c18")); quad(g, [[40, 560], [1040, 560], [900, 470], [180, 470]], K(p, "#6a4a32", "#070b15"));
  stroke(g, K(p, "rgba(40,24,10,0.5)", "rgba(0,0,0,0.5)"), 2, () => { for (let k = 0; k < 20; k++) line(g, [180 + k * 37, 470], [40 + k * 52, 560]); });
  g.fillStyle = K(p, "#e8e0c8", "#10182a"); g.fillRect(120, 640, 840, 460); hatchRect(g, p, 120, 640, 840, 460, 9, 0.08, 0.2, 17);
  for (const x of [170, 820]) { g.fillStyle = K(p, "#4a5878", "#081028"); g.beginPath(); g.moveTo(x, 940); g.lineTo(x, 760); g.quadraticCurveTo(x + 45, 700, x + 90, 760); g.lineTo(x + 90, 940); g.closePath(); g.fill(); stroke(g, K(p, "#5a4a30", "#05080f"), 4, () => line(g, [x + 45, 730], [x + 45, 940])); }
  g.fillStyle = K(p, "#f4dca0", "#a07a44"); g.fillRect(380, 700, 320, 400); // the doorway (warm)
  // inside through the door: carpet rows + blanket mounds + a pillar
  g.fillStyle = K(p, "#b8644a", "#5a3020"); g.fillRect(380, 960, 320, 140); stroke(g, K(p, "rgba(255,220,150,0.6)", "rgba(255,200,130,0.4)"), 2, () => { for (let k = 0; k < 4; k++) line(g, [380, 980 + k * 32], [700, 980 + k * 32]); });
  for (let k = 0; k < 4; k++) ell(g, 420 + k * 80, 1000 + (k % 2) * 40, 46, 18, K(p, ["#5a7aa8", "#c8785a", "#7a9a6a", "#d8c890"][k], "#3a2a28"));
  g.fillStyle = K(p, "#c89a60", "#6a4a2c"); g.fillRect(560, 700, 24, 280);
  g.fillStyle = K(p, "#5a3a1e", "#060a14"); g.fillRect(366, 690, 14, 410); g.fillRect(700, 690, 14, 410); g.fillRect(366, 686, 348, 14);
  quad(g, [[700, 700], [800, 730], [800, 1080], [700, 1100]], K(p, "#7a5030", "#0a0e18")); // door leaf open outward
  // veranda floor, steps, rows of slippers
  g.fillStyle = K(p, "#c8bea4", "#0b101c"); g.fillRect(40, 1100, 1000, 50); g.fillStyle = K(p, "#b0a68c", "#090e18"); g.fillRect(20, 1150, 1040, 40); g.fillRect(0, 1190, 1080, 40);
  for (const [y, n, x0, dx] of [[1124, 14, 70, 66], [1170, 12, 110, 72], [1212, 10, 160, 78]] as [number, number, number, number][]) for (let k = 0; k < n; k++) { if (y === 1124 && k > 4 && k < 9) continue; const x = x0 + k * dx + 8 * hs(k, y), col = K(p, ["#3a5a8a", "#8a3a3a", "#2a2a2e", "#4a7a4a", "#e8e0d0"][(k + y) % 5], "#05080f");
    ell(g, x, y, 16, 5, col, 0.1 * (hs(k, y + 1) - 0.5)); ell(g, x + 22, y + 2, 16, 5, col, 0.1 * (hs(k, y + 2) - 0.5)); }
  // wudhu area (left): a tiled wall with taps, a trough; a bicycle by the right pillar; a shoe rack
  g.fillStyle = K(p, "#9ab0b0", "#0c1626"); g.fillRect(-PAD, 900, 140 + PAD, 300); for (let k = 0; k < 4; k++) { g.fillStyle = K(p, "#c8c8c0", "#2a3450"); g.fillRect(-120 + k * 60, 960, 8, 30); g.fillRect(-124 + k * 60, 956, 24, 6); }
  g.fillStyle = K(p, "#6a7a7a", "#081020"); g.fillRect(-PAD, 1060, 140 + PAD, 30);
  stroke(g, K(p, "#2a2a2e", "#03050a"), 4, () => { g.arc(920, 1130, 50, 0, TAU); g.moveTo(1070, 1130); g.arc(1020, 1130, 50, 0, TAU); line(g, [920, 1130], [960, 1060]); line(g, [960, 1060], [1020, 1130]); line(g, [960, 1060], [1000, 1060]); line(g, [950, 1040], [975, 1040]); line(g, [1000, 1060], [1010, 1030]); });
  // ground: grass, a path, puddles
  g.fillStyle = K(p, "#5a6040", "#060c16"); g.fillRect(-PAD, 1230, W + 2 * PAD, H + PAD - 1230);
  quad(g, [[400, 1230], [700, 1230], [820, H + PAD], [260, H + PAD]], K(p, "#a89a7a", "#0a0f1a"));
  for (let k = 0; k < 400; k++) { const x = -PAD + hs(k, 91) * (W + 2 * PAD), y = 1240 + hs(k, 92) * 700; if (x > 380 && x < 720 + (y - 1230) * 0.2 && x > 400 - (y - 1230) * 0.2) continue; stroke(g, K(p, "#3a4228", "#03070f"), 1.5, () => { g.moveTo(x, y); g.lineTo(x + 4 * (hs(k, 93) - 0.5), y - 10 - 14 * hs(k, 94)); }); }
}
function drawSurauOut(c: C2, p: Pal, t: number, L: LayerFn) {
  const cr = cricketsOn(t), mi = mist(t);
  L(0.8); full(c, p, "su:out", (g) => suOutside(g, p), 1);
  // the lamp above the door + moths, a drip from the wudhu tap with rings, fireflies, a frog, a cat on the step, mist
  { const lx = 540, ly = 660; quad(c, [[lx - 18, ly - 10], [lx + 18, ly - 10], [lx + 12, ly + 12], [lx - 12, ly + 12]], K(p, "#f8e8c0", "#ffe0a0")); glow(c, p, lx, ly, 150, "255,210,150", 0.55);
    for (let k = 0; k < 5; k++) moth(c, p, lx, ly, 24 + 12 * k, t, 60 + k, 0.8); }
  { const q = ((t * 0.8) % 1); ell(c, -36, 996 + q * 60, 2.5, 4, K(p, "rgba(220,236,244,0.9)", "rgba(150,180,230,0.8)")); const r = ((t * 0.8 + 0.5) % 1); c.strokeStyle = K(p, `rgba(240,250,255,${0.6 * (1 - r)})`, `rgba(150,180,230,${0.5 * (1 - r)})`); c.lineWidth = 1; c.beginPath(); c.ellipse(-36, 1072, 4 + r * 20, 1.5 + r * 5, 0, 0, TAU); c.stroke(); }
  for (let k = 0; k < 14; k++) { const x = hs(k, 101) * 1080 + 16 * Math.sin(t * 0.5 + k), y = 1150 + hs(k, 102) * 500 + 10 * Math.sin(t * 0.7 + k * 2), a = (0.4 + 0.6 * cr) * (0.5 + 0.5 * Math.sin(t * 2 + k * 1.7)); ell(c, x, y, 2.5, 2.5, K(p, `rgba(255,250,200,${a})`, `rgba(220,255,160,${a})`)); glow(c, p, x, y, 14, "200,255,150", 0.4 * a); }
  { const x = 200, y = 1380, th = 1 + 0.25 * cr * Math.max(0, Math.sin(t * 7)); ell(c, x, y, 22, 14, K(p, "#4a5030", "#04080f")); ell(c, x + 14, y - 10, 12 * th, 9 * th, K(p, "#5a6038", "#060a12")); }
  { const x = 760, y = 1145, br = 1 + 0.03 * Math.sin(t * 2.2); ell(c, x, y - 18, 42 * br, 22 * br, K(p, "#3a3430", "#04070d")); ell(c, x + 36, y - 30, 16, 14, K(p, "#3a3430", "#04070d")); quad(c, [[x + 28, y - 40], [x + 32, y - 56], [x + 40, y - 42]], K(p, "#3a3430", "#04070d")); }
  fogBand(c, p, 1000, 110, 0.5 * mi, t, 3); fogBand(c, p, 1280, 80, 0.4 * mi, t, 6);
  fgBlur(c, L, 9, () => { c.fillStyle = K(p, "#141008", "#020408"); for (let k = 0; k < 12; k++) { const x = -60 + k * 40, h = 200 + 120 * hs(k, 7); c.beginPath(); c.ellipse(x + 10 * Math.sin(t * 0.6 + k), 1900 - h * 0.3, 30, h, 0.3 * (hs(k, 8) - 0.5), 0, TAU); c.fill(); }
    for (let k = 0; k < 8; k++) { const x = 900 + k * 40, h = 160 + 100 * hs(k, 9); c.beginPath(); c.ellipse(x, 1920 - h * 0.3, 28, h, 0.2, 0, TAU); c.fill(); } });
}
function drawSurau(c: C2, p: Pal, _u: number, t: number, L: LayerFn) { if (t < SU_CUT) drawSurauIn(c, p, t, L); else drawSurauOut(c, p, t, L); }
function surauLights(_u: number, t: number): Light[] {
  if (t < SU_CUT) { const s = sS(US.y), UH = ADULT * s; return [{ k: "spot", x: US.x + 0.26 * UH, y: US.y - 100, r: 560, i: 0.8 * (0.96 + 0.04 * Math.sin(t * 3.1)), col: SURAU }, { k: "spot", x: 1100, y: 640, r: 360, i: 0.3, col: MOON }, { k: "spot", x: 420, y: 560, r: 300, i: 0.22, col: LAMP }, { k: "spot", x: 400, y: 1300, r: 800, i: 0.14, col: SURAU }]; }
  return [{ k: "spot", x: 540, y: 900, r: 520, i: 0.85, col: SURAU }, { k: "spot", x: 540, y: 1180, r: 600, i: 0.35, col: SURAU }, { k: "spot", x: 880, y: 160, r: 900, i: 0.2, col: MOON }, { k: "spot", x: 540, y: 660, r: 220, i: 0.4, col: LAMP }];
}
const SU_CAM = cuts([
  { a: SUA, z0: 1.06, z1: 1.2, cx0: 520, cy0: 1060, cx1: 640, cy1: 1160 },
  { a: SU_CUT, z0: 1.12, z1: 1.18, cx0: 540, cy0: 920, cy1: 900 },
], SUB);

// =================================================================================================
// 4. HISTORY (34.31-41.9): a hand-drawn paper map of Peninsular Malaysia (ink, accurate outline from lon/lat, faint state borders) under a
//    desk lamp. Jeli is already pinned; pins with red thread drop in at [nilai] [kepalaBatas] [batuKikir] [pengkalanHulu] while the camera
//    eases across; [bukan] pull back to all pins joined by thread. Coordinates are real (lon, lat), projected equirectangular.
// =================================================================================================
const [HIA, HIB] = SHOT_RANGE("history");
const MS = 163;
const mp = (lon: number, lat: number): P2 => [540 + (lon - 101.95) * MS, 630 + (5.7 - lat) * MS];
const COAST: P2[] = [ // west coast N->S, south tip, east coast S->N, then the Thai border E->W
  [100.14, 6.69], [100.13, 6.55], [100.12, 6.42], [100.2, 6.3], [100.27, 6.18], [100.3, 6.08], [100.33, 5.95], [100.37, 5.82], [100.35, 5.7], [100.37, 5.58], [100.38, 5.45], [100.36, 5.38],
  [100.39, 5.28], [100.42, 5.18], [100.43, 5.05], [100.52, 4.95], [100.6, 4.85], [100.62, 4.72], [100.6, 4.55], [100.62, 4.4], [100.6, 4.25], [100.7, 4.1], [100.8, 3.95], [100.95, 3.82],
  [101.1, 3.65], [101.25, 3.35], [101.32, 3.15], [101.38, 3.0], [101.42, 2.85], [101.5, 2.7], [101.7, 2.58], [101.8, 2.5], [101.86, 2.4], [102.0, 2.35], [102.15, 2.25], [102.25, 2.18],
  [102.4, 2.12], [102.55, 2.05], [102.75, 1.92], [102.93, 1.82], [103.1, 1.68], [103.3, 1.55], [103.42, 1.42], [103.51, 1.27], [103.6, 1.33], [103.7, 1.43], [103.8, 1.46], [103.95, 1.43],
  [104.05, 1.38], [104.2, 1.37], [104.28, 1.4], [104.25, 1.55], [104.2, 1.75], [104.1, 1.95], [103.95, 2.15], [103.85, 2.4], [103.75, 2.55], [103.65, 2.68], [103.55, 2.85], [103.48, 3.1],
  [103.45, 3.35], [103.45, 3.55], [103.38, 3.75], [103.35, 3.85], [103.38, 4.05], [103.42, 4.2], [103.45, 4.45], [103.45, 4.6], [103.42, 4.78], [103.3, 5.0], [103.2, 5.2], [103.14, 5.33],
  [103.05, 5.45], [102.9, 5.6], [102.75, 5.72], [102.55, 5.85], [102.4, 6.0], [102.3, 6.12], [102.2, 6.2], [102.1, 6.24],
  [102.05, 6.15], [101.98, 6.03], [101.9, 5.92], [101.82, 5.86], [101.7, 5.82], [101.58, 5.88], [101.48, 5.84], [101.4, 5.72], [101.3, 5.63], [101.18, 5.67], [101.1, 5.77], [101.02, 5.82],
  [100.92, 5.95], [100.82, 6.1], [100.68, 6.25], [100.55, 6.4], [100.42, 6.52], [100.32, 6.65], [100.2, 6.72],
];
const ISLANDS: [number, number][][] = [
  [[100.19, 5.47], [100.27, 5.48], [100.33, 5.44], [100.34, 5.37], [100.32, 5.28], [100.26, 5.25], [100.2, 5.28], [100.18, 5.37]], // Pulau Pinang
  [[99.65, 6.42], [99.8, 6.45], [99.92, 6.38], [99.9, 6.28], [99.78, 6.25], [99.66, 6.3]], // Langkawi
  [[104.12, 2.88], [104.2, 2.82], [104.18, 2.72], [104.12, 2.76]], // Tioman
  [[100.54, 4.25], [100.58, 4.24], [100.57, 4.19], [100.53, 4.2]], // Pangkor
  [[102.98, 5.8], [103.03, 5.79], [103.02, 5.75], [102.97, 5.76]], [[102.7, 5.93], [102.76, 5.92], [102.75, 5.89], [102.7, 5.89]], // Redang, Perhentian
];
const SINGAPURA: [number, number][] = [[103.62, 1.32], [103.75, 1.45], [103.95, 1.42], [104.03, 1.36], [103.85, 1.27], [103.7, 1.28]];
const THAI: [number, number][] = [[102.1, 6.24], [101.95, 6.4], [101.7, 6.7], [101.45, 6.92], [101.2, 7.3], [99.9, 7.3], [99.95, 7.0], [100.05, 6.85], [100.14, 6.69]];
const SUMATERA: [number, number][] = [[99.3, 3.4], [99.6, 3.0], [100.0, 2.7], [100.35, 2.35], [100.75, 2.15], [101.1, 1.95], [101.45, 1.68], [101.75, 1.65], [102.1, 1.5], [102.5, 1.2], [102.8, 0.9], [99.3, 0.9]];
const BORDERS: [number, number][][] = [
  [[100.17, 6.33], [100.3, 6.42], [100.38, 6.55]], // Perlis-Kedah
  [[100.37, 5.58], [100.5, 5.56], [100.55, 5.3], [100.47, 5.13]], // Pulau Pinang (Seberang Perai)
  [[100.55, 5.3], [100.68, 5.3], [100.82, 5.47], [100.9, 5.65], [100.97, 5.83]], // Kedah-Perak
  [[101.5, 5.86], [101.45, 5.4], [101.35, 5.0], [101.4, 4.75]], // Perak-Kelantan
  [[101.4, 4.75], [101.38, 4.45], [101.55, 4.05], [101.6, 3.75]], // Perak-Pahang
  [[101.6, 3.75], [101.3, 3.8], [100.92, 3.84]], // Perak-Selangor
  [[102.55, 5.85], [102.45, 5.4], [102.38, 5.0], [102.5, 4.75]], // Kelantan-Terengganu
  [[101.4, 4.75], [101.8, 4.6], [102.2, 4.65], [102.5, 4.75]], // Kelantan-Pahang
  [[102.5, 4.75], [102.8, 4.5], [103.2, 4.3], [103.4, 4.15]], // Terengganu-Pahang
  [[101.6, 3.75], [101.78, 3.4], [101.88, 3.08], [101.98, 2.98]], // Selangor-Pahang
  [[101.98, 2.98], [101.86, 2.9], [101.76, 2.86], [101.7, 2.72], [101.74, 2.57]], // Selangor-N.Sembilan
  [[101.98, 2.98], [102.25, 3.05], [102.5, 2.95], [102.6, 2.75]], // N.Sembilan-Pahang
  [[102.6, 2.75], [102.65, 2.5], [102.55, 2.4]], // N.Sembilan-Johor
  [[102.55, 2.4], [102.3, 2.45], [102.05, 2.48], [101.96, 2.38]], // N.Sembilan-Melaka
  [[102.55, 2.4], [102.6, 2.2], [102.54, 2.07]], // Melaka-Johor
  [[102.6, 2.75], [102.9, 2.8], [103.3, 2.75], [103.65, 2.68]], // Johor-Pahang
];
const RIVERS: [number, number][][] = [
  [[101.2, 5.5], [101.05, 5.1], [100.95, 4.75], [101.05, 4.4], [100.98, 4.1], [100.85, 3.95]], // Perak
  [[102.0, 4.55], [102.25, 4.0], [102.5, 3.65], [102.9, 3.55], [103.2, 3.5], [103.45, 3.53]], // Pahang
  [[101.9, 4.95], [102.05, 5.3], [102.15, 5.7], [102.2, 6.1], [102.24, 6.2]], // Kelantan
  [[102.7, 2.6], [102.6, 2.3], [102.56, 2.07]], // Muar
];
type Pin = { name: string; yr: string; lon: number; lat: number; t: number; tag: "L" | "R" | "B" };
const PINS: Pin[] = [
  { name: "NILAI", yr: "2019", lon: 101.8, lat: 2.82, t: CUE("nilai"), tag: "L" },
  { name: "KEPALA BATAS", yr: "2022", lon: 100.43, lat: 5.52, t: CUE("kepalaBatas"), tag: "L" },
  { name: "BATU KIKIR", yr: "2024", lon: 102.31, lat: 2.86, t: CUE("batuKikir"), tag: "R" },
  { name: "PENGKALAN HULU", yr: "2025", lon: 100.99, lat: 5.7, t: CUE("pengkalanHulu"), tag: "B" },
  { name: "JELI", yr: "2026", lon: 101.84, lat: 5.7, t: -1, tag: "R" },
];
const HI_BU = CUE("bukan");
const MAPR = { x: 60, y: 380, w: 960, h: 1060 };
/** Catmull-Rom densify (centripetal-ish uniform, 6 sub-steps) in lon/lat space; cached per array */
const CRC = new Map<[number, number][], [number, number][]>();
function cr(pts: [number, number][], close: boolean, n = 6): [number, number][] {
  const k0 = CRC.get(pts); if (k0) return k0;
  const N = pts.length, out: [number, number][] = [], at = (i: number) => close ? pts[((i % N) + N) % N] : pts[Math.max(0, Math.min(N - 1, i))];
  const segs = close ? N : N - 1;
  for (let i = 0; i < segs; i++) { const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
    for (let j = 0; j < n; j++) { const u = j / n, u2 = u * u, u3 = u2 * u;
      out.push([0, 1].map((d) => 0.5 * (2 * p1[d] + (-p0[d] + p2[d]) * u + (2 * p0[d] - 5 * p1[d] + 4 * p2[d] - p3[d]) * u2 + (-p0[d] + 3 * p1[d] - 3 * p2[d] + p3[d]) * u3)) as [number, number]); } }
  if (!close) out.push(pts[N - 1]);
  CRC.set(pts, out); return out;
}
function polyPath(g: C2, pts0: [number, number][], close = true) { const pts = cr(pts0, close); g.beginPath(); pts.forEach(([lo, la], i) => { const [x, y] = mp(lo, la); if (i) g.lineTo(x, y); else g.moveTo(x, y); }); if (close) g.closePath(); }
function hiDesk(g: C2, p: Pal) {
  g.fillStyle = K(p, "#6a4426", "#080b14"); g.fillRect(-PAD, -PAD, W + 2 * PAD, H + 2 * PAD);
  stroke(g, K(p, "rgba(30,16,6,0.35)", "rgba(20,30,50,0.4)"), 1.4, () => { for (let k = 0; k < 70; k++) { const y = -PAD + k * 32; g.moveTo(-PAD, y); for (let x = -PAD; x < W + PAD; x += 80) g.lineTo(x, y + 6 * Math.sin(x * 0.006 + k)); } });
  // notebook (top-left) with handwriting lines, a newspaper clipping (top-right, generic), pencil, eraser, ruler, mug, pin box, thread spool
  quad(g, [[-100, 40], [330, 10], [350, 330], [-80, 360]], K(p, "#ece4cc", "#141c2c")); stroke(g, K(p, "rgba(60,80,140,0.4)", "rgba(60,80,120,0.3)"), 1, () => { for (let k = 0; k < 10; k++) line(g, [-80, 70 + k * 28], [330, 42 + k * 28]); });
  stroke(g, K(p, "rgba(40,30,20,0.6)", "rgba(90,100,130,0.4)"), 1.5, () => { for (let k = 0; k < 8; k++) { let x = -60; g.moveTo(x, 66 + k * 28); while (x < 250 - 60 * hs(k, 3)) { x += 8; g.lineTo(x, 66 + k * 28 - (x + 60) * 0.065 + 3 * Math.sin(x * 0.7 + k)); } } });
  quad(g, [[700, 30], [1060, 60], [1040, 350], [690, 320]], K(p, "#d8d0b8", "#121a2a")); g.fillStyle = K(p, "#2a2420", "#04070d"); g.fillRect(720, 62, 280, 30);
  stroke(g, K(p, "rgba(40,30,20,0.5)", "rgba(80,90,110,0.4)"), 1.2, () => { for (let k = 0; k < 12; k++) line(g, [714, 112 + k * 17], [k % 4 === 3 ? 850 : 1020, 112 + k * 17 + 3]); });
  g.fillStyle = K(p, "#8a8478", "#1a2236"); g.fillRect(860, 150, 150, 100);
  // bottom: ruler, pencil, eraser, mug, pin box, spool of red thread, spectacles
  quad(g, [[-60, 1520], [700, 1470], [704, 1520], [-56, 1572]], K(p, "#d8c070", "#1a1a22")); stroke(g, K(p, "#2a2010", "#04070d"), 1.5, () => { for (let k = 0; k < 60; k++) { const x = -50 + k * 12.5, y = 1520 - (x + 60) * 0.066; line(g, [x, y], [x, y + (k % 5 ? 10 : 20)]); } });
  stroke(g, K(p, "#e0a020", "#1a1a20"), 16, () => line(g, [760, 1560], [1060, 1460])); stroke(g, K(p, "#2a2a2e", "#04070d"), 16, () => line(g, [1060, 1460], [1080, 1453]));
  ell(g, 620, 1620, 40, 22, K(p, "#e8a0a0", "#1a1426"));
  ell(g, 230, 1680, 110, 100, K(p, "#3a5a7a", "#0a1020")); ell(g, 230, 1676, 90, 80, K(p, "#6a3a1a", "#0a0a14")); stroke(g, K(p, "#3a5a7a", "#0a1020"), 16, () => { g.arc(340, 1680, 40, -1.2, 1.2); });
  quad(g, [[880, 1600], [1060, 1590], [1070, 1700], [890, 1712]], K(p, "#c8b890", "#141a28")); for (let k = 0; k < 12; k++) { ell(g, 905 + (k % 6) * 26, 1630 + Math.floor(k / 6) * 40, 8, 8, K(p, ["#c83a30", "#e8c040", "#3a6ab0"][k % 3], "#201828")); }
  ell(g, 760, 1700, 46, 46, K(p, "#b8a07a", "#141a28")); ell(g, 760, 1700, 34, 34, K(p, "#b8302a", "#2a1418")); ell(g, 760, 1700, 10, 10, K(p, "#8a6a40", "#0a0e18"));
  stroke(g, K(p, "#b8302a", "#2a1418"), 2, () => { g.moveTo(790, 1690); g.quadraticCurveTo(830, 1640, 880, 1650); });
  // the paper map sheet: off-white with foxing, fold creases, masking tape at the corners (sheet is part of this layer; ink is on the map layer)
  g.fillStyle = "rgba(0,0,0,0.35)"; g.fillRect(MAPR.x + 14, MAPR.y + 16, MAPR.w, MAPR.h);
}
function hiMap(g: C2, p: Pal) {
  const { x, y, w, h } = MAPR;
  g.fillStyle = K(p, "#efe6cc", "#162036"); g.fillRect(x, y, w, h);
  for (let k = 0; k < 40; k++) ell(g, x + hs(k, 111) * w, y + hs(k, 112) * h, 6 + 30 * hs(k, 113), 4 + 20 * hs(k, 114), K(p, "rgba(170,130,70,0.08)", "rgba(40,50,80,0.12)"), hs(k, 115) * 3);
  // coffee ring stain (bottom-right sea)
  g.strokeStyle = K(p, "rgba(140,90,40,0.35)", "rgba(40,40,60,0.3)"); g.lineWidth = 5; g.beginPath(); g.arc(905, 1320, 62, 0.3, 5.9); g.stroke(); g.lineWidth = 2; g.beginPath(); g.arc(905, 1320, 56, 0, TAU); g.stroke();
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  // graticule (faint) + ticks with degrees
  stroke(g, K(p, "rgba(90,110,140,0.22)", "rgba(90,110,160,0.18)"), 1, () => { for (let lo = 100; lo <= 104; lo++) { const [xx] = mp(lo, 0); line(g, [xx, y], [xx, y + h]); } for (let la = 2; la <= 6; la++) { const [, yy] = mp(0, la); line(g, [x, yy], [x + w, yy]); } });
  g.fillStyle = K(p, "rgba(60,70,90,0.7)", "rgba(110,130,170,0.6)"); g.font = "italic 600 14px serif";
  for (let lo = 100; lo <= 104; lo += 2) { const [xx] = mp(lo, 0); g.fillText(lo + "°T", xx + 4, y + 18); }
  for (let la = 2; la <= 6; la += 2) { const [, yy] = mp(0, la); g.fillText(la + "°U", x + 6, yy - 4); }
  // neighbours: Thailand + Sumatera (light hatch), Singapura
  for (const poly of [THAI, SUMATERA, SINGAPURA]) { polyPath(g, poly); g.fillStyle = K(p, "#e2d8bc", "#1a243c"); g.fill(); g.save(); polyPath(g, poly); g.clip(); hatchRect(g, p, x, y, w, h, 6, 0.16, 0.9, 2); g.restore(); g.strokeStyle = K(p, "rgba(60,50,40,0.55)", "rgba(110,130,170,0.5)"); g.lineWidth = 1.5; g.setLineDash([5, 4]); polyPath(g, poly); g.stroke(); g.setLineDash([]); }
  // sea: wave strokes following the coast (offset rings) + scattered ripples
  g.save(); g.beginPath(); g.rect(x, y, w, h); polyPath(g, COAST); for (const isl of ISLANDS) { const q = cr(isl, true).map(([lo, la]) => mp(lo, la)); g.moveTo(q[0][0], q[0][1]); q.forEach((pt) => g.lineTo(pt[0], pt[1])); g.closePath(); } g.clip("evenodd");
  for (let r = 1; r <= 4; r++) { g.strokeStyle = K(p, `rgba(50,80,120,${0.4 - r * 0.07})`, `rgba(90,120,170,${0.35 - r * 0.06})`); g.lineWidth = 1.3; g.lineJoin = "round"; g.save(); polyPath(g, COAST); g.lineWidth = r * 14; g.globalAlpha = 1; g.strokeStyle = "rgba(0,0,0,0)"; g.restore();
    g.setLineDash([10, 6]); g.lineWidth = 1.2; g.beginPath(); cr(COAST, true).forEach(([lo, la], i) => { const [xx, yy] = mp(lo, la); const off = r * 9 * (lo < 102.0 ? -1 : 1); if (i) g.lineTo(xx + off, yy); else g.moveTo(xx + off, yy); }); g.stroke(); g.setLineDash([]); }
  stroke(g, K(p, "rgba(50,80,120,0.35)", "rgba(90,120,170,0.3)"), 1.2, () => { for (let k = 0; k < 120; k++) { const xx = x + hs(k, 121) * w, yy = y + hs(k, 122) * h; g.moveTo(xx, yy); g.quadraticCurveTo(xx + 5, yy - 4, xx + 10, yy); g.quadraticCurveTo(xx + 15, yy + 4, xx + 20, yy); } });
  g.restore();
  // the land: a pale wash, faint state borders, Titiwangsa hachures, rivers
  polyPath(g, COAST); g.fillStyle = K(p, "#f4ecd4", "#1c2840"); g.fill();
  for (const isl of ISLANDS) { polyPath(g, isl); g.fill(); }
  g.save(); polyPath(g, COAST); g.clip();
  g.strokeStyle = K(p, "rgba(120,80,60,0.45)", "rgba(130,140,180,0.35)"); g.lineWidth = 1.4; g.setLineDash([6, 5]); for (const b of BORDERS) { polyPath(g, b, false); g.stroke(); } g.setLineDash([]);
  stroke(g, K(p, "rgba(90,70,50,0.5)", "rgba(120,130,170,0.4)"), 1.2, () => { const ridge: [number, number][] = [[101.35, 5.75], [101.45, 5.2], [101.5, 4.8], [101.6, 4.3], [101.72, 3.8], [101.85, 3.3], [102.0, 2.95]];
    for (let k = 0; k < ridge.length - 1; k++) for (let j = 0; j < 6; j++) { const f = j / 6, lo = lerp(ridge[k][0], ridge[k + 1][0], f), la = lerp(ridge[k][1], ridge[k + 1][1], f), [xx, yy] = mp(lo, la), s = 7 + 3 * hs(k * 6 + j, 5);
      g.moveTo(xx - s, yy + s * 0.5); g.lineTo(xx, yy - s * 0.6); g.lineTo(xx + s, yy + s * 0.5); g.moveTo(xx - s * 0.2, yy); g.lineTo(xx + s * 0.4, yy + s * 0.3); } });
  stroke(g, K(p, "rgba(50,90,140,0.6)", "rgba(100,130,190,0.5)"), 1.6, () => { for (const r of RIVERS) cr(r, false).forEach(([lo, la], i) => { const [xx, yy] = mp(lo, la); if (i) g.lineTo(xx, yy); else g.moveTo(xx, yy); }); });
  g.restore();
  // coastline in ink (double line), islands
  g.strokeStyle = ink(p); g.lineWidth = 3.6; g.lineJoin = "round"; polyPath(g, COAST); g.stroke(); for (const isl of ISLANDS) { polyPath(g, isl); g.stroke(); }
  g.lineWidth = 0.8; g.strokeStyle = K(p, "rgba(22,14,10,0.5)", "rgba(150,170,210,0.4)"); g.beginPath(); cr(COAST, true).forEach(([lo, la], i) => { const [xx, yy] = mp(lo, la); if (i) g.lineTo(xx + 3, yy + 3); else g.moveTo(xx + 3, yy + 3); }); g.closePath(); g.stroke();
  // lettering: states, seas, neighbours
  const lab = (s: string, lo: number, la: number, size: number, rot = 0, it = false, a = 0.75) => { const [xx, yy] = mp(lo, la); g.save(); g.translate(xx, yy); g.rotate(rot); g.fillStyle = K(p, `rgba(40,30,22,${a})`, `rgba(170,185,215,${a * 0.8})`); g.font = `${it ? "italic " : ""}600 ${size}px serif`; g.textAlign = "center"; g.fillText(s, 0, 0); g.restore(); };
  lab("PERLIS", 100.28, 6.5, 10); lab("KEDAH", 100.62, 6.0, 15); lab("P. PINANG", 99.95, 5.12, 11); lab("PERAK", 101.05, 4.65, 17); lab("KELANTAN", 102.0, 5.15, 16); lab("TERENGGANU", 102.95, 4.95, 14, 0.5);
  lab("PAHANG", 102.65, 3.75, 19); lab("SELANGOR", 101.38, 3.45, 13, 0.6); lab("N. SEMBILAN", 102.08, 2.58, 11); lab("MELAKA", 102.25, 2.32, 9); lab("JOHOR", 103.3, 2.05, 17);
  lab("SELAT  MELAKA", 100.35, 3.55, 17, -1.0, true, 0.55); lab("LAUT  CHINA  SELATAN", 103.95, 4.4, 17, 1.25, true, 0.55); lab("THAILAND", 101.0, 6.55, 14, 0, true, 0.5); lab("SUMATERA", 100.05, 1.9, 13, -0.5, true, 0.45); lab("SINGAPURA", 103.83, 1.2, 9, 0, true, 0.45);
  // compass rose (Selat Melaka) + scale bar (100 km ~ 0.9 deg)
  { const [cx, cy] = mp(99.95, 2.6); stroke(g, K(p, "rgba(40,30,22,0.7)", "rgba(150,170,210,0.5)"), 1.5, () => { g.arc(cx, cy, 34, 0, TAU); line(g, [cx, cy - 52], [cx, cy + 52]); line(g, [cx - 52, cy], [cx + 52, cy]); });
    quad(g, [[cx, cy - 56], [cx + 9, cy], [cx, cy + 8], [cx - 9, cy]], K(p, "#2a1e14", "#8a9ac0")); g.fillStyle = K(p, "#2a1e14", "#8a9ac0"); g.font = "700 15px serif"; g.textAlign = "center"; g.fillText("U", cx, cy - 62); g.textAlign = "left"; }
  { const [sx, sy] = mp(102.85, 1.0), L100 = MS * 0.9; g.fillStyle = K(p, "#2a1e14", "#8a9ac0"); g.fillRect(sx, sy, L100 / 2, 6); g.strokeStyle = g.fillStyle as string; g.lineWidth = 1.5; g.strokeRect(sx, sy, L100, 6); g.font = "600 12px serif"; g.fillText("0", sx - 3, sy - 5); g.fillText("50", sx + L100 / 2 - 7, sy - 5); g.fillText("100 km", sx + L100 - 10, sy - 5); }
  // pencil marks: a circle around Jeli, a question mark scribble near it
  { const [jx, jy] = mp(101.84, 5.7); g.strokeStyle = K(p, "rgba(60,60,70,0.55)", "rgba(130,140,170,0.45)"); g.lineWidth = 1.6; g.beginPath(); g.ellipse(jx, jy, 34, 28, -0.2, 0.2, TAU + 0.1); g.stroke(); }
  // title cartouche (top-right sea)
  { const [tx, ty] = mp(103.25, 6.55); g.strokeStyle = K(p, "rgba(40,30,22,0.7)", "rgba(150,170,210,0.5)"); g.lineWidth = 1.5; g.strokeRect(tx - 80, ty - 34, 230, 60); g.strokeRect(tx - 75, ty - 29, 220, 50);
    g.fillStyle = K(p, "rgba(40,30,22,0.85)", "rgba(170,185,215,0.7)"); g.font = "700 17px serif"; g.fillText("SEMENANJUNG", tx - 58, ty - 8); g.font = "italic 600 15px serif"; g.fillText("MALAYSIA", tx - 18, ty + 13); }
  g.restore();
  // fold creases + edge wear + masking tape
  stroke(g, K(p, "rgba(120,100,70,0.35)", "rgba(10,14,24,0.5)"), 2, () => { line(g, [x + w / 3, y], [x + w / 3, y + h]); line(g, [x + (2 * w) / 3, y], [x + (2 * w) / 3, y + h]); line(g, [x, y + h / 2], [x + w, y + h / 2]); });
  stroke(g, K(p, "rgba(255,255,245,0.4)", "rgba(60,80,120,0.25)"), 1, () => { line(g, [x + w / 3 + 2, y], [x + w / 3 + 2, y + h]); line(g, [x, y + h / 2 + 2], [x + w, y + h / 2 + 2]); });
  stroke(g, K(p, "rgba(90,60,30,0.6)", "rgba(10,14,24,0.6)"), 2, () => { g.rect(x, y, w, h); });
  for (const [tx, ty, a] of [[x - 10, y - 4, -0.5], [x + w - 50, y - 8, 0.45], [x - 14, y + h - 36, 0.5]] as [number, number, number][]) { g.save(); g.translate(tx + 30, ty + 20); g.rotate(a); g.fillStyle = K(p, "rgba(230,214,160,0.85)", "rgba(60,70,90,0.6)"); g.fillRect(-40, -12, 80, 24); g.restore(); }
}
const pinDrop = (t: number, ta: number) => (ta < 0 ? 1 : settle(t, ta - 0.05, ta + 0.45, 0, 1, 0.1));
function pinAt(c: C2, p: Pal, P: Pin, t: number) {
  const d = pinDrop(t, P.t); if (d <= 0.001) return;
  const [x, y] = mp(P.lon, P.lat), up = (1 - Math.min(1, d)) * 70, sc = 1 + (1 - Math.min(1, d)) * 0.5, a = clamp(d * 3);
  // shadow (cast by the lamp from the upper right) + puncture ring
  c.globalAlpha = a; ell(c, x - 10 - up * 0.4, y + 6, 10 * (1 - up / 140), 4, K(p, "rgba(40,24,10,0.45)", "rgba(0,0,0,0.6)"));
  stroke(c, K(p, "rgba(40,24,10,0.6)", "rgba(0,0,0,0.6)"), 1.5, () => { c.arc(x, y, 3, 0, TAU); });
  stroke(c, K(p, "#9a9aa0", "#5a6a8a"), 2.4, () => line(c, [x, y], [x + 4 * sc, y - 20 * sc - up]));
  const hx = x + 4 * sc, hy = y - 24 * sc - up; ell(c, hx, hy, 11 * sc, 11 * sc, K(p, "#c8221c", "#ff4a3a")); ell(c, hx - 3.5 * sc, hy - 3.5 * sc, 3.5 * sc, 3 * sc, "rgba(255,240,230,0.85)");
  glow(c, p, hx, hy, 40, "255,80,60", 0.45 * a);
  // the paper tag with name + year (slides in after the pin lands)
  const ta = P.t < 0 ? 1 : move(t, P.t + 0.2, P.t + 0.6, 0, 1); if (ta > 0.01) {
    c.font = "700 17px serif"; const s1 = P.name, s2 = P.yr, tw = Math.max(c.measureText(s1).width, 40) + 18;
    const tx = P.tag === "L" ? x - 22 - tw : P.tag === "R" ? x + 24 : x - tw / 2, ty = P.tag === "B" ? y + 18 : y - 26;
    c.globalAlpha = a * ta; c.save(); c.translate(tx, ty + (1 - ta) * 8); c.rotate(P.tag === "L" ? -0.03 : 0.03);
    c.fillStyle = "rgba(0,0,0,0.25)"; c.fillRect(4, 4, tw, 46); c.fillStyle = K(p, "#fbf6e6", "#8a94aa"); c.fillRect(0, 0, tw, 46);
    c.strokeStyle = K(p, "#8a2a20", "#ff6a50"); c.lineWidth = 1.5; c.strokeRect(0, 0, tw, 46);
    c.fillStyle = K(p, "#1a120c", "#06080e"); c.fillText(s1, 9, 20); c.fillStyle = K(p, "#b02a20", "#8a1a14"); c.font = "800 16px serif"; c.fillText(s2, 9, 40);
    c.restore();
  }
  c.globalAlpha = 1;
}
/** red thread from pin a to pin b, grown 0..1, slight sag + sway */
function thread(c: C2, p: Pal, a: Pin, b: Pin, f: number, t: number) {
  if (f <= 0.001) return;
  const A = mp(a.lon, a.lat), B = mp(b.lon, b.lat), ha: P2 = [A[0] + 4, A[1] - 22], hb: P2 = [B[0] + 4, B[1] - 22];
  const e: P2 = [lerp(ha[0], hb[0], f), lerp(ha[1], hb[1], f)], mx = (ha[0] + e[0]) / 2, my = (ha[1] + e[1]) / 2 + 10 * f + 2 * Math.sin(t * 1.3 + a.lon);
  c.strokeStyle = "rgba(0,0,0,0.25)"; c.lineWidth = 2.5; c.beginPath(); c.moveTo(ha[0] - 8, ha[1] + 18); c.quadraticCurveTo(mx - 8, my + 22, e[0] - 8, e[1] + 18); c.stroke();
  c.strokeStyle = K(p, "#c0261e", "#ff5040"); c.lineWidth = 2.6; c.beginPath(); c.moveTo(ha[0], ha[1]); c.quadraticCurveTo(mx, my, e[0], e[1]); c.stroke();
  c.strokeStyle = K(p, "rgba(255,180,160,0.6)", "rgba(255,160,140,0.5)"); c.lineWidth = 0.8; c.beginPath(); c.moveTo(ha[0], ha[1] - 1); c.quadraticCurveTo(mx, my - 1, e[0], e[1] - 1); c.stroke();
}
const HI_KEYS: [number, number, number, number][] = (() => { // time, zoom, cx, cy
  const at = (i: number) => { const P = PINS[i], [x, y] = mp(P.lon, P.lat); return [x + (P.tag === "L" ? -40 : P.tag === "R" ? 50 : 0), y + 10] as P2; };
  const [n, kb, bk, ph, je] = [0, 1, 2, 3, 4].map(at);
  const k: [number, number, number, number][] = [[HIA, 1.72, n[0], n[1]], [PINS[0].t + 0.6, 1.76, n[0], n[1] - 6],
    [PINS[1].t - 0.25, 1.76, n[0], n[1] - 6], [PINS[1].t + 0.45, 1.7, kb[0] + 80, kb[1]], [PINS[2].t - 0.25, 1.74, kb[0] + 80, kb[1] + 6],
    [PINS[2].t + 0.45, 1.72, bk[0], bk[1]], [PINS[3].t - 0.25, 1.76, bk[0], bk[1] + 4], [PINS[3].t + 0.45, 1.66, ph[0] + 40, ph[1]],
    [PINS[3].t + 1.2, 1.66, ph[0] + 50, ph[1] + 4], [HI_BU - 0.5, 1.55, je[0] - 20, je[1] + 60], [HI_BU + 0.6, 0.97, 540, 950], [HIB, 1.0, 540, 945]];
  return k;
})();
function hiCam(_u: number, t: number) {
  const K0 = HI_KEYS; let i = 0; while (i < K0.length - 2 && t >= K0[i + 1][0]) i++;
  const a = K0[i], b = K0[i + 1];
  return { z: move(t, a[0], b[0], a[1], b[1]), cx: move(t, a[0], b[0], a[2], b[2]), cy: move(t, a[0], b[0], a[3], b[3]), rot: 0 };
}
function drawHistory(c: C2, p: Pal, _u: number, t: number, L: LayerFn) {
  L(0.9); full(c, p, "hi:desk", (g) => hiDesk(g, p), 1);
  // living desk: tea steam, a moth around the lamp shade, the spool turning a little as thread is pulled
  for (let k = 0; k < 3; k++) { c.strokeStyle = K(p, "rgba(255,255,250,0.35)", "rgba(150,170,210,0.25)"); c.lineWidth = 3; c.beginPath(); c.moveTo(220 + k * 25, 1660); for (let j = 1; j < 12; j++) c.lineTo(220 + k * 25 + Math.sin(j * 0.6 + t * 1.5 + k) * (4 + j * 1.5), 1660 - j * 16); c.stroke(); }
  L(1); layer(c, p, "hi:map", MAPR.x - 30, MAPR.y - 30, MAPR.w + 60, MAPR.h + 60, 1.8, (g) => hiMap(g, p));
  // the bottom-right corner of the sheet lifts a little in a draught
  { const lift = 6 + 6 * gust(t), x1 = MAPR.x + MAPR.w, y1 = MAPR.y + MAPR.h; quad(c, [[x1 - 70, y1], [x1, y1 - 70], [x1 - 6 - lift, y1 - 6 - lift]], K(p, "#ddd2b4", "#121a2e")); stroke(c, K(p, "rgba(90,60,30,0.6)", "rgba(0,0,0,0.5)"), 1.5, () => { c.moveTo(x1 - 70, y1); c.lineTo(x1 - 6 - lift, y1 - 6 - lift); c.lineTo(x1, y1 - 70); }); }
  // threads (chronological: Nilai -> Kepala Batas -> Batu Kikir -> Pengkalan Hulu -> Jeli), then pins over them
  for (let k = 1; k < PINS.length; k++) { const tb = k < 4 ? PINS[k].t + 0.25 : HI_BU - 0.6; thread(c, p, PINS[k - 1], PINS[k], move(t, tb, tb + 0.7, 0, 1), t); }
  for (const P of PINS) pinAt(c, p, P, t);
  // a pulse ring on each new pin as it lands, and on all at [bukan]
  for (const P of PINS) { const tt = P.t < 0 ? HI_BU : P.t + 0.35, q = (t - tt) / 0.9; if (q > 0 && q < 1) { const [x, y] = mp(P.lon, P.lat); c.strokeStyle = K(p, `rgba(190,30,20,${0.6 * (1 - q)})`, `rgba(255,90,70,${0.6 * (1 - q)})`); c.lineWidth = 2; c.beginPath(); c.ellipse(x, y, 10 + 50 * q, 6 + 30 * q, 0, 0, TAU); c.stroke(); } }
  if (t > HI_BU - 0.2) for (const P of PINS.slice(0, 4)) { const q = (t - HI_BU - 0.1 * PINS.indexOf(P)) / 0.9; if (q > 0 && q < 1) { const [x, y] = mp(P.lon, P.lat); c.strokeStyle = K(p, `rgba(190,30,20,${0.5 * (1 - q)})`, `rgba(255,90,70,${0.5 * (1 - q)})`); c.lineWidth = 2; c.beginPath(); c.ellipse(x, y, 10 + 40 * q, 6 + 24 * q, 0, 0, TAU); c.stroke(); } }
  // the desk lamp (top right, half out of frame) + moth
  L(1.2); { const lx = 1010, ly = 150; stroke(c, K(p, "#2a2a2e", "#04070d"), 14, () => { c.moveTo(1240, -PAD); c.lineTo(1120, 40); c.lineTo(lx + 30, ly - 40); });
    quad(c, [[lx - 90, ly + 30], [lx + 60, ly - 60], [lx + 90, ly - 20], [lx - 40, ly + 70]], K(p, "#2e5a3e", "#06100e")); ell(c, lx - 25, ly + 45, 60, 16, K(p, "#fff4d0", "#ffe6b0"), -0.55); glow(c, p, lx - 25, ly + 45, 200, "255,220,160", 0.5);
    moth(c, p, lx - 40, ly + 90, 60, t, 77, 1.3); }
}
function historyLights(_u: number, t: number): Light[] {
  const ls: Light[] = [{ k: "spot", x: 640, y: 820, r: 1000, i: 0.42, col: WARM }, { k: "spot", x: 480, y: 1080, r: 800, i: 0.22, col: WARM }, { k: "spot", x: 940, y: 220, r: 260, i: 0.3, col: WARM }];
  for (const P of PINS) { const d = pinDrop(t, P.t); if (d > 0.5) { const [x, y] = mp(P.lon, P.lat); ls.push({ k: "spot", x, y: y - 20, r: 70, i: 0.35, col: MAPRED }); } }
  return ls;
}

// =================================================================================================
// 5. QUESTION (41.9-44.94): the empty dorm aisle at night (low camera), bunks with mosquito nets on both sides, moonlight through the
//    louvres; one net moves in a draught; in front, the Yasin book CLOSED on its rehal. Slow push-in, a light pulse on each heartbeat.
// =================================================================================================
const [QUA, QUB] = SHOT_RANGE("question");
const QF = 900, QHZ = 800, QCAM = 0.45;
const pr = (X: number, Y: number, Z: number): P2 => [540 + (X * QF) / Z, QHZ + ((QCAM - Y) * QF) / Z];
const BUNKZ = [1.6, 3.3, 5.0, 6.7, 8.4, 10.1];
function bunk(g: C2, p: Pal, side: number, Z: number, seed: number) {
  const xi = 1.0 * side, xo = 3.0 * side, zw = 0.95, col = K(p, "#4a4c52", "#060a14"), lw = (z: number) => Math.max(1.5, 0.05 * QF / z);
  const P = (X: number, Y: number, z: number) => pr(X, Y, z);
  // mattresses (lower + upper) as boxes, pillows at the wall end, folded blankets
  for (const my of [0.38, 1.28]) {
    const top = [P(xi, my + 0.12, Z), P(xo, my + 0.12, Z), P(xo, my + 0.12, Z + zw), P(xi, my + 0.12, Z + zw)];
    quad(g, top, K(p, "#d8d0e0", "#121a2c")); quad(g, [P(xi, my + 0.12, Z), P(xi, my + 0.12, Z + zw), P(xi, my, Z + zw), P(xi, my, Z)], K(p, "#b8b0c4", "#0e1424"));
    stroke(g, K(p, "rgba(80,70,100,0.4)", "rgba(0,0,0,0.5)"), 1, () => { for (let k = 1; k < 4; k++) line(g, P(xi, my + 0.12, Z + (zw * k) / 4), P(xo, my + 0.12, Z + (zw * k) / 4)); });
    const pl = [P(xo - 0.05 * side, my + 0.24, Z + 0.1), P(xo - 0.45 * side, my + 0.24, Z + 0.1), P(xo - 0.45 * side, my + 0.14, Z + 0.85), P(xo - 0.05 * side, my + 0.14, Z + 0.85)]; quad(g, pl, K(p, "#f2eee2", "#18202e"));
    if (hs(seed, my) > 0.35) quad(g, [P(xi + 0.15 * side, my + 0.22, Z + 0.15), P(xi + 0.7 * side, my + 0.22, Z + 0.15), P(xi + 0.7 * side, my + 0.22, Z + 0.8), P(xi + 0.15 * side, my + 0.22, Z + 0.8)], K(p, ["#5a7aa8", "#c8785a", "#7a9a6a", "#8a6aa0"][Math.floor(hs(seed, my + 1) * 4)], "#0e1424"));
  }
  // iron frame: 4 posts, rails, a ladder at the aisle end
  stroke(g, col, lw(Z), () => { for (const X of [xi, xo]) for (const z of [Z, Z + zw]) line(g, P(X, 0, z), P(X, 1.75, z)); });
  stroke(g, col, lw(Z) * 0.8, () => { for (const Y of [0.38, 1.28, 1.75]) { line(g, P(xi, Y, Z), P(xi, Y, Z + zw)); line(g, P(xi, Y, Z), P(xo, Y, Z)); line(g, P(xi, Y, Z + zw), P(xo, Y, Z + zw)); } line(g, P(xi, 1.55, Z), P(xi, 1.55, Z + zw)); });
  stroke(g, col, lw(Z) * 0.6, () => { for (let k = 1; k < 5; k++) line(g, P(xi, k * 0.3, Z + zw), P(xi, k * 0.3, Z + zw - 0.0)); for (let k = 1; k < 6; k++) line(g, P(xi, 0.38 + k * 0.24, Z + zw - 0.02), P(xi, 0.38 + k * 0.24, Z + zw - 0.25)); line(g, P(xi, 0.38, Z + zw - 0.25), P(xi, 1.75, Z + zw - 0.25)); });
  // mosquito net hanging from a frame above the upper bunk, tied up on some
  const tied = hs(seed, 9) > 0.5, nt = 2.2;
  g.fillStyle = K(p, "rgba(236,232,222,0.32)", "rgba(80,100,140,0.25)");
  if (tied) { const a = P(xi, nt, Z + zw / 2), b = P(xo, nt, Z + zw / 2); quad(g, [a, b, P(xo, 1.85, Z + zw / 2), P(xi, 1.85, Z + zw / 2)], g.fillStyle as string); }
  else quad(g, [P(xi, nt, Z), P(xi, nt, Z + zw), P(xi, 0.45, Z + zw), P(xi, 0.45, Z)], g.fillStyle as string);
  stroke(g, K(p, "rgba(120,110,100,0.3)", "rgba(40,50,80,0.4)"), 1, () => { for (let k = 0; k < 6; k++) { const z = Z + (zw * k) / 5; line(g, P(xi, nt, z), P(xi, tied ? 1.85 : 0.45, z)); } line(g, P(xi, nt, Z), P(xo, nt, Z)); });
  // a towel on the rail, flip-flops under the bed, a pail with toiletries
  quad(g, [P(xi, 1.75, Z + 0.2), P(xi, 1.75, Z + 0.5), P(xi, 1.45, Z + 0.52), P(xi, 1.45, Z + 0.22)], K(p, ["#c8584a", "#4a78a8", "#e8c05a", "#6aa080"][seed % 4], "#0c1428"));
  ell(g, ...P(xi + 0.4 * side, 0, Z + 0.4), 0.12 * QF / Z, 0.02 * QF / Z, K(p, "#3a5a8a", "#05080f"));
}
function quRoom(g: C2, p: Pal) {
  g.fillStyle = K(p, "#d8ceb4", "#0c1220"); g.fillRect(-PAD, -PAD, W + 2 * PAD, H + 2 * PAD);
  const ZB = 12.5;
  // ceiling, side walls (with louvres), floor, back wall + dark doorway
  quad(g, [[-PAD, -PAD], [W + PAD, -PAD], pr(3.1, 3.2, ZB), pr(-3.1, 3.2, ZB)], K(p, "#cfc6ae", "#0a0f1c"));
  quad(g, [[-PAD, H + PAD], [W + PAD, H + PAD], pr(3.1, 0, ZB), pr(-3.1, 0, ZB)], K(p, "#a89c82", "#090d18"));
  stroke(g, K(p, "rgba(60,50,36,0.35)", "rgba(30,44,74,0.45)"), 1.2, () => { for (let k = 0; k < 24; k++) { const z = 0.6 + k * 0.5; line(g, pr(-3.1, 0, z), pr(3.1, 0, z)); } for (let k = -6; k <= 6; k++) line(g, pr(k * 0.5, 0, 0.4), pr(k * 0.5, 0, ZB)); });
  for (const s of [-1, 1]) { quad(g, [pr(3.1 * s, 3.2, 0.3), pr(3.1 * s, 3.2, ZB), pr(3.1 * s, 0, ZB), pr(3.1 * s, 0, 0.3)], K(p, "#e0d6bc", "#0d1322"));
    quad(g, [pr(3.1 * s, 1.0, 0.3), pr(3.1 * s, 1.0, ZB), pr(3.1 * s, 0, ZB), pr(3.1 * s, 0, 0.3)], K(p, "#7d927c", "#0a1220"));
    for (let k = 0; k < 6; k++) { const z0 = 2.2 + k * 1.7, z1 = z0 + 0.8; quad(g, [pr(3.1 * s, 2.7, z0), pr(3.1 * s, 2.7, z1), pr(3.1 * s, 1.9, z1), pr(3.1 * s, 1.9, z0)], K(p, "#5a6478", "#081028"));
      stroke(g, K(p, "rgba(40,30,20,0.6)", "rgba(10,14,24,0.9)"), 1.2, () => { for (let j = 1; j < 7; j++) line(g, pr(3.1 * s, 1.9 + j * 0.11, z0), pr(3.1 * s, 1.9 + j * 0.11, z1)); }); } }
  quad(g, [pr(-3.1, 3.2, ZB), pr(3.1, 3.2, ZB), pr(3.1, 0, ZB), pr(-3.1, 0, ZB)], K(p, "#d2c8ae", "#0b111e"));
  quad(g, [pr(-0.5, 2.1, ZB), pr(0.5, 2.1, ZB), pr(0.5, 0, ZB), pr(-0.5, 0, ZB)], K(p, "#1a1a20", "#020408"));
  // ceiling: tubes (off) + fans, conduit
  for (let k = 0; k < 6; k++) { const z = 1.8 + k * 1.9; quad(g, [pr(-0.6, 3.15, z), pr(0.6, 3.15, z), pr(0.6, 3.1, z + 0.12), pr(-0.6, 3.1, z + 0.12)], K(p, "#efe8d8", "#182032")); }
  // lockers along the back wall corners with padlocks, a notice board, a clock
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const X = s * (1.4 + k * 0.5); quad(g, [pr(X, 1.8, ZB - 0.5), pr(X + 0.48 * s, 1.8, ZB - 0.5), pr(X + 0.48 * s, 0, ZB - 0.5), pr(X, 0, ZB - 0.5)], K(p, "#8a9098", "#0c1220")); ell(g, ...pr(X + 0.38 * s, 1.0, ZB - 0.5), 2.5, 3, K(p, "#c8b070", "#2a2a30")); }
  for (let k = BUNKZ.length - 1; k >= 0; k--) { bunk(g, p, -1, BUNKZ[k], k * 2); bunk(g, p, 1, BUNKZ[k], k * 2 + 1); }
  // aisle floor details: a sandal pair, a folded telekung on a stool far away, a pail
  ell(g, ...pr(-0.4, 0, 4), 10, 3, K(p, "#8a3a3a", "#05080f")); ell(g, ...pr(-0.25, 0, 4.1), 10, 3, K(p, "#8a3a3a", "#05080f"));
}
function drawQuestion(c: C2, p: Pal, _u: number, t: number, L: LayerFn) {
  const cr = cricketsOn(t), hp = heartPulse(t);
  L(0.9); full(c, p, "qu:room", (g) => quRoom(g, p), 1.3);
  // the far tube glows faintly (eased hum), moths, a fan slowly turning, a cicak
  { const a = pr(0, 3.12, 9.4); glow(c, p, a[0], a[1], 90, "200,220,255", 0.25 + 0.05 * Math.sin(t * 2)); for (let k = 0; k < 2; k++) moth(c, p, a[0], a[1] + 10, 20 + 10 * k, t, 90 + k, 0.5); }
  for (const z of [2.7, 6.5]) { const q = pr(0, 3.0, z), s = 1.3 / z * 1.6; ceilingFan(c, p, q[0], q[1], s, t, 0.7, -PAD); }
  cicak(c, p, pr(-3.1, 2.4, 3.0)[0] + 20, pr(-3.1, 2.4, 3.0)[1], 1.1, t, 4, 1.2);
  // the moving net: a loose net on the near-right bunk breathes in the draught
  { const Z = BUNKZ[0], zw = 0.95, sw = 0.12 * Math.sin(t * 0.9) + 0.18 * gust(t + 1);
    c.fillStyle = K(p, "rgba(236,232,222,0.38)", "rgba(90,110,150,0.32)"); c.beginPath(); const a = pr(1.0, 2.2, Z), b = pr(1.0, 2.2, Z + zw), d0 = pr(1.0 - sw, 0.45, Z + zw), d1 = pr(1.0 - sw * 1.4, 0.45, Z + zw * 0.5), d2 = pr(1.0 - sw, 0.45, Z);
    c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.lineTo(d0[0], d0[1]); c.quadraticCurveTo(d1[0], d1[1] + 10, d2[0], d2[1]); c.closePath(); c.fill();
    stroke(c, K(p, "rgba(140,130,120,0.4)", "rgba(60,80,120,0.4)"), 1, () => { for (let k = 0; k <= 6; k++) { const f = k / 6, top = pr(1.0, 2.2, Z + zw * f), bot = pr(1.0 - sw * (1 + 0.4 * Math.sin(f * Math.PI)), 0.45, Z + zw * f); c.moveTo(top[0], top[1]); c.quadraticCurveTo((top[0] + bot[0]) / 2 + 6 * Math.sin(t + k), (top[1] + bot[1]) / 2, bot[0], bot[1]); } }); }
  L(1);
  // foreground: prayer mat + rehal (X stand) + the Yasin book CLOSED on it
  { const Z = 1.15, m0 = pr(-0.5, 0, Z - 0.35), m1 = pr(0.5, 0, Z - 0.35), m2 = pr(0.42, 0, Z + 0.9), m3 = pr(-0.42, 0, Z + 0.9);
    quad(c, [m0, m1, m2, m3], K(p, "#2e5a3a", "#0a1420")); stroke(c, K(p, "#d8b860", "#2a2a30"), 2, () => { const i0 = pr(-0.42, 0, Z - 0.28), i1 = pr(0.42, 0, Z - 0.28), i2 = pr(0.36, 0, Z + 0.82), i3 = pr(-0.36, 0, Z + 0.82); c.moveTo(i0[0], i0[1]); c.lineTo(i1[0], i1[1]); c.lineTo(i2[0], i2[1]); c.lineTo(i3[0], i3[1]); c.closePath();
      const a0 = pr(-0.2, 0, Z + 0.82), a1 = pr(0.2, 0, Z + 0.82), ap = pr(0, 0, Z + 0.45); c.moveTo(a0[0], a0[1]); c.quadraticCurveTo(ap[0], ap[1] - 30, a1[0], a1[1]); });
    const wood = K(p, "#7a5030", "#070b15");
    quad(c, [pr(-0.2, 0, Z - 0.05), pr(-0.17, 0, Z - 0.05), pr(0.16, 0.26, Z + 0.15), pr(0.13, 0.26, Z + 0.15)], wood); quad(c, [pr(0.2, 0, Z - 0.05), pr(0.17, 0, Z - 0.05), pr(-0.16, 0.26, Z + 0.15), pr(-0.13, 0.26, Z + 0.15)], wood);
    quad(c, [pr(-0.2, 0, Z + 0.25), pr(-0.14, 0, Z + 0.25), pr(0.16, 0.24, Z + 0.05), pr(0.1, 0.24, Z + 0.05)], K(p, "#5a3a20", "#05080f"));
    // closed Yasin book resting on the rehal, cover toward the camera (drawn in screen space for readability)
    const bc: P2 = [540, 935], bw = 250, bh = 165, tp = 0.86;
    const b0: P2 = [bc[0] - bw * tp / 2, bc[1] - bh / 2], b1: P2 = [bc[0] + bw * tp / 2, bc[1] - bh / 2], b2: P2 = [bc[0] + bw / 2, bc[1] + bh / 2], b3: P2 = [bc[0] - bw / 2, bc[1] + bh / 2];
    quad(c, [b3, b2, [b2[0], b2[1] + 16], [b3[0], b3[1] + 16]], K(p, "#f0e8d0", "#1a2236"));
    stroke(c, K(p, "rgba(120,100,70,0.5)", "rgba(40,50,80,0.5)"), 1, () => { for (let k = 1; k < 4; k++) line(c, [b3[0] + 3, b3[1] + k * 4], [b2[0] - 3, b2[1] + k * 4]); });
    quad(c, [b0, b1, b2, b3], K(p, "#1e4a2e", "#08121c"));
    stroke(c, K(p, "#d8b860", "#4a4a40"), 2.5, () => { const m = 0.1; const q = (u: number, v: number): P2 => [lerp(lerp(b0[0], b1[0], u), lerp(b3[0], b2[0], u), v), lerp(b0[1], b3[1], v)];
      const a = q(m, m), b = q(1 - m, m), d = q(1 - m, 1 - m), e = q(m, 1 - m); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.lineTo(d[0], d[1]); c.lineTo(e[0], e[1]); c.closePath(); });
    const cx = bc[0], cy = bc[1]; ell(c, cx, cy - 4, 58, 40, K(p, "#d8b860", "#4a4a40")); ell(c, cx, cy - 4, 52, 34, K(p, "#1e4a2e", "#08121c"));
    c.fillStyle = K(p, "#d8b860", "#6a6a58"); c.font = "700 28px serif"; c.textAlign = "center"; c.fillText("YASIN", cx, cy + 6); c.textAlign = "left";
    // a ribbon bookmark hanging out, a tasbih beside the rehal, a dropped tudung pin
    const rb: P2 = [bc[0] + 40, bc[1] + bh / 2 + 14], sw = 3 * Math.sin(t * 0.8) * (0.5 + gust(t)); stroke(c, K(p, "#b8302a", "#401820"), 3, () => { c.moveTo(rb[0], rb[1]); c.quadraticCurveTo(rb[0] + sw, rb[1] + 30, rb[0] + 4 + sw * 2, rb[1] + 70); });
    for (let k = 0; k < 22; k++) { const a = (k / 22) * TAU, q = pr(0.34 + 0.08 * Math.cos(a), 0, Z + 0.35 + 0.08 * Math.sin(a)); ell(c, q[0], q[1], 5, 4, K(p, "#3a2a1a", "#05080f")); }
    glow(c, p, cx, cy, 260, "190,210,255", 0.15 + 0.15 * hp); }
  // a moth crossing the moonlight near the book, fireflies outside are not visible; a tiny dust drift handled by the engine
  moth(c, p, 640, 760, 70, t, 99, 1.1 * (0.6 + 0.4 * cr));
  fgBlur(c, L, 10, () => { c.fillStyle = K(p, "#141010", "#020408"); c.fillRect(-PAD, -PAD, 120, H + 2 * PAD); c.fillRect(W - 60, -PAD, 120, H + 2 * PAD); });
}
function questionLights(_u: number, t: number): Light[] {
  const hp = heartPulse(t), ls: Light[] = [];
  for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { const z0 = 2.2 + k * 1.7 + 0.4, o = pr(3.1 * s, 2.3, z0), tg = pr(1.2 * s * -0.2, 0, z0 + 0.8); ls.push({ k: "cone", ox: o[0], oy: o[1], tx: tg[0], ty: tg[1], w: 120 / (z0 * 0.4), r: 500 / (z0 * 0.4), i: 0.4, col: MOON, beam: 0.3 }); }
  const b = pr(0, 0.28, 1.25); ls.push({ k: "spot", x: b[0], y: b[1], r: 420, i: 0.55 + 0.18 * hp, col: MOON }, { k: "spot", x: pr(0, 3.1, 9.4)[0], y: pr(0, 3.1, 9.4)[1], r: 260, i: 0.3, col: CORRIDOR });
  return ls;
}

//@@MORE@@

// ================================================================= assembly
const [ENA, ENB] = SHOT_RANGE("end");
export const SHOTS_B: Shot[] = [
  { name: "azan", a: AZA, b: AZB, draw: drawAzan, lights: azanLights, dust: 0.35, amb: (_u, t) => 0.18 + 0.08 * warmF(t), cam: AZ_CAM },
  { name: "angry", a: ANA, b: ANB, draw: drawAngry, lights: angryLights, dust: 0.2, amb: (_u, t) => [0.12, 0.14, 0.1, 0.22][anSec(t)], cam: AN_CAM },
  { name: "surau", a: SUA, b: SUB, draw: drawSurau, lights: surauLights, dust: 0.25, amb: (_u, t) => (t < SU_CUT ? 0.1 : 0.12), cam: SU_CAM },
  { name: "history", a: HIA, b: HIB, draw: drawHistory, lights: historyLights, dust: 0.15, amb: () => 0.3, cam: hiCam },
  { name: "question", a: QUA, b: QUB, draw: drawQuestion, lights: questionLights, dust: 0.25, amb: () => 0.08,
    cam: (_u, t) => { const b = pr(0, 0.28, 1.25); return { z: move(t, QUA, QUB, 1.04, 1.26) + 0.008 * heartPulse(t), cx: move(t, QUA, QUB, 540, b[0]), cy: move(t, QUA, QUB, 930, b[1] + 10), rot: 0 }; } },
  { name: "end", a: ENA, b: ENB, draw: (c) => { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = "#000"; c.fillRect(0, 0, W, H); c.restore(); }, lights: () => [], amb: () => 0, cam: () => ({ z: 1.04, cx: 540, cy: 960, rot: 0 }) },
];
void AZ_US; void MED; void MOON; void PHONE; void MAPRED; void TL; void settle; void heartPulse; void cricketsOn; void mist; void fogBand; void mak;
