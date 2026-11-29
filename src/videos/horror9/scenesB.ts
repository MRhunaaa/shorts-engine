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
  c.fillStyle = K(p, "#101820", "#e8f0ff"); c.font = "800 44px sans-serif"; c.fillText("ANAK", 0, 40);
  c.fillStyle = K(p, "#3a4a6a", "#b8c8ec"); c.font = "500 22px sans-serif"; c.fillText("memanggil" + ".".repeat(1 + (Math.floor(ring * 2.5) % 3)), 0, 76);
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
function wallShadows(c: C2, p: Pal, t: number) {
  const j = jerk(t), SH = 1000, gy = 1660;
  c.save(); c.filter = "brightness(0) blur(7px)"; c.globalAlpha = K(p, "0.5", "0.75") === "0.5" ? 0.5 : 0.75;
  c.translate(540, gy); c.transform(1, 0, -0.12, 1, 0, 0); c.translate(-540, -gy);
  const sx = 540 + 40 * j;
  c.save(); c.translate(sx, gy); c.rotate(0.07 * j); c.translate(-sx, -gy);
  const JS = kakak(c, p, sx, gy, SH, "#000", { dir: 1, head: 0.25 - 0.2 * j, lean: 0.06 * j, gripF: "fist", gripB: "fist", idle: { t, seed: 21, amount: 0.3 } }, { t, act: "stand", seed: 21 });
  c.restore();
  const shL: P2 = [JS.sh[0] - 0.06 * SH + 40 * j, JS.sh[1] + 0.02 * SH], shR: P2 = [JS.sh[0] + 0.04 * SH + 40 * j, JS.sh[1] + 0.04 * SH];
  kakak(c, p, sx - 0.36 * SH + 12 * j, gy, SH * 1.05, "#000", { dir: 1, lean: 0.1, head: 0.1, reachB: shL, gripB: "open", reachF: [shL[0] + 10, shL[1] + 0.18 * SH], gripF: "open", idle: { t, seed: 22, amount: 0.3 } }, { t, act: "stand", seed: 22 });
  kakak(c, p, sx + 0.38 * SH + 12 * j, gy, SH * 1.03, "#000", { dir: -1, lean: 0.1, head: 0.12, reachB: shR, gripB: "open", reachF: [shR[0] - 10, shR[1] + 0.2 * SH], gripF: "open", idle: { t, seed: 23, amount: 0.3 } }, { t, act: "stand", seed: 23 });
  c.restore(); c.filter = "none";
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
const MU_GY = 1240, MU_H = 860;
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
  basin(c, p, 330, 1300, 130);
  quad(c, [[470, 1330], [640, 1316], [660, 1372], [486, 1390]], K(p, "#f0ece0", "#1a2236")); stroke(c, K(p, "rgba(60,50,40,0.5)", "rgba(0,0,0,0.5)"), 2, () => { line(c, [474, 1346], [644, 1332]); line(c, [478, 1360], [650, 1346]); });
  quad(c, [[470, 1316], [640, 1300], [644, 1318], [474, 1334]], K(p, "#4a78a8", "#0c1428"));
  { const x = 690, y = 1280; c.fillStyle = K(p, "rgba(220,236,244,0.7)", "rgba(80,110,160,0.5)"); c.fillRect(x, y - 150, 50, 150); c.fillStyle = K(p, "#3a7ab0", "#101c30"); c.fillRect(x, y - 110, 50, 40); c.fillRect(x + 12, y - 172, 26, 22); }
  { const x = 640, y = 1230; c.fillStyle = K(p, "#2a7a4a", "#0a1a1a"); c.fillRect(x, y - 50, 22, 50); c.fillStyle = K(p, "#e8c040", "#202020"); c.fillRect(x + 4, y - 62, 14, 12); }
  // the student from behind (sitting, knees up, head bowed: no face), the warden kneeling with a cup of water
  const SJ = kakak(c, p, 40, MU_GY + 60, Math.round(MU_H * 0.98), p.fig, { dir: -1, posture: "kneesUp", head: 0.45, idle: { t, seed: 31, amount: 0.4 } }, { t, act: "stand", seed: 31 });
  const offer = settle(t, AN_MU - 0.1, AN_MU + 0.6, 0, 1, 0.04);
  const cup: P2 = [lerp(640, 470, offer), lerp(940, 900, offer) + 3 * Math.sin(t * 1.3)];
  const back: P2 = [SJ.sh[0] + 0.08 * MU_H, SJ.sh[1] + 0.06 * MU_H + 4 * Math.sin(t * 2)];
  const JW = kakak(c, p, 800, MU_GY, MU_H, p.fig, { dir: -1, posture: "kneel", lean: 0.12, head: 0.3, gripB: "glass", reachB: cup, gripF: "open", reachF: back, idle: { t, seed: 32, amount: 0.4 } }, { t, act: "stand", seed: 32 });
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

//@@MORE@@

// ================================================================= assembly
const [ENA, ENB] = SHOT_RANGE("end");
export const SHOTS_B: Shot[] = [
  { name: "azan", a: AZA, b: AZB, draw: drawAzan, lights: azanLights, dust: 0.35, amb: (_u, t) => 0.18 + 0.08 * warmF(t), cam: AZ_CAM },
  { name: "angry", a: ANA, b: ANB, draw: drawAngry, lights: angryLights, dust: 0.2, amb: (_u, t) => [0.12, 0.14, 0.1, 0.22][anSec(t)], cam: AN_CAM },
  { name: "end", a: ENA, b: ENB, draw: (c) => { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = "#000"; c.fillRect(0, 0, W, H); c.restore(); }, lights: () => [], amb: () => 0, cam: () => ({ z: 1.04, cx: 540, cy: 960, rot: 0 }) },
];
void AZ_US; void MED; void MOON; void PHONE; void MAPRED; void TL; void settle; void heartPulse; void cricketsOn; void mist; void fogBand; void mak;
