// Horror21 "Tualang Kebal" (Tinta Suluh 18), shots A: hook, tree, road, belief, crew. QUALITY v2 + analytics rules (moving frame 0, loop).
// TRUE REPORTS (Sinar Harian x2, Utusan, Kosmo x3, Feb 2026): a tualang ~60 m tall and 120+ years old near Kampung Sungai Bayu on the
// Gua Musang-Kuala Krai road (Kelantan) stood on the LTU Package 2A alignment; four earlier attempts to fell it failed over nearly two years;
// locals called it "kebal" / "berpenunggu" (belief); one worker CLAIMED people involved had fever for over a week (single source, amber
// "dakwaan" grade); on 5 Feb 2026 about 40 workers gathered from 9.15 am.
// NEVER DRAWN: no spirits, no faces in the bark, no shadows or creatures; workers unharmed. The tree itself is drawn plainly: a pale smooth
// trunk, plank buttresses, wild bee combs under the high limbs (tualang trees host Apis dorsata hives).
// Every time comes from timeline.json via types.ts (CUE / SHOT_RANGE / walkPhase / breathPhase / mist / cricketsOn). In-shot hard cuts
// land on half frames (snap()); the frame straddling a hard shot boundary (hook->tree) is drawn by the earlier shot (chain()); timeline
// dissolves sit at road, belief, crew (and permit, question in B).
// Two passes (dark navy / lit woodcut paper) x light map; parallax L(depth); static scenery cached once per pass (p.mode) offscreen;
// only living details are drawn per frame; deterministic hash() only. The jungle kit comes from horror19/scenesA (J19).
//
// LOOP HELPER (scenesB "question" must end on hook frame 0):
//   import * as A from "./scenesA";
//   A.drawTualangHook(c: C2, p: Pal, L: (depth: number) => void, t: number): void
//       t = the HOOK clock in seconds. Pass (t - QUESTION_END) so the last question frame draws t = 0 = hook frame 0. Negative t is safe:
//       all motion is sin/fmod based; the [empat] notch glints and the [kebal] push only act around/after their cues.
//   A.hookLights(t: number): Light[]   A.hookCam(t: number): Cam (hookCam(t <= 0) === HOOK_CAM0)   A.HOOK_CAM0: Cam   A.HOOK_AMB: number
// Also exported for scenesB: the tree kit (tualangTrunk, fin, limb, beeComb, bees, notch), machines (excavator, crane, lorry, chainsaw),
// worker() (kawan + hard hat + hi-vis vest), sky/ground helpers, chain(), cutsCam(), amber(), RAW_A.
import { C2, Pal } from "../horror1/paint";
import { Shot, Light, Cam, RGB, SHOT_RANGE, CUE, DUSK, NOON, DAWN, MOON, SUNRISE, WARM, move, settle, walkPhase, breathPhase, cricketsOn, mist, W, H } from "./types";
import { lit, fg, fogBand, hash, clamp, lerp, gust } from "./kit";
import { kawan, penduduk, kereta, walkDistance, handAnchor } from "./cast";
import type { Joints, SidePose } from "./cast";
import * as J19 from "../horror19/scenesA";
import { amber as amber20 } from "../horror20/scenesA";

export const { TAU, pc, DK, sst, fmod, gs, snap, spot, cone, txt, cached, cachedBlur, glowDot, puff, moth, fireflies, flyer, hornbill, butterfly, cicada, web,
  antTrail, gnats, groundShadow, leafS, leafV, fallLeaf, litter, fern, fernClump, liana, hangVine, trunk, rock, mushrooms, bracket, ginger, pandan, rootP,
  crowns, crown, forestRows, ribbonRW, LEAF, LEAFD, LITR, BARK, MOSS, shade, hi, cvl, INK } = J19;
export type P2 = [number, number];
export type LayerFn = (d: number) => void;
export const amber = amber20;
const pos = (x: number) => Math.max(0, x);
export function poly(c: C2, pts: P2[]) { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); }

// ------------------------------------------------------------------ palette
export const TB = (p: Pal, k = 0) => pc(p, ["#e6e0cc", "#d2cab4", "#f0eadc", "#bcb39c"][k & 3], ["#283450", "#1e2842", "#303c5a", "#18213a"][k & 3]);
export const EARTH = (p: Pal, k = 0) => pc(p, ["#b86a40", "#a35a36", "#c87e50", "#8e4c2e"][k & 3], ["#1e1420", "#1a121c", "#241824", "#150f18"][k & 3]);
export const MACH = (p: Pal) => pc(p, "#e2ac32", "#2c2c36"), MACH2 = (p: Pal) => pc(p, "#b8861e", "#1e1e28"), STEEL = (p: Pal) => pc(p, "#56565a", "#0c111c"), RUB = (p: Pal) => pc(p, "#2a2622", "#05070d");
export const VEST = (p: Pal, k = 0) => pc(p, k % 2 ? "rgba(246,140,40,0.92)" : "rgba(222,232,60,0.92)", k % 2 ? "rgba(90,60,40,0.55)" : "rgba(70,90,60,0.55)");
export const REFL = (p: Pal) => pc(p, "rgba(250,250,244,0.95)", "rgba(150,172,214,0.7)");
export const HAT = (p: Pal, k = 0) => pc(p, ["#f2c42a", "#f4f2ea", "#f08a2a", "#f2c42a"][k & 3], ["#3a3a3c", "#38405a", "#3c3230", "#3a3a3c"][k & 3]);
export const SKYC = (p: Pal, l: [string, string, string], d: [string, string, string]) => (lit(p) ? l : d);
export function skyGrad(k: C2, p: Pal, y0: number, y1: number, l: [string, string, string], d: [string, string, string]) {
  const s = SKYC(p, l, d), g = k.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, s[0]); g.addColorStop(0.55, s[1]); g.addColorStop(1, s[2]); k.fillStyle = g; k.fillRect(-400, y0, 1880, y1 - y0);
}

/** a forest wall in three misty rows: slender trunks topped by leaf crowns (replaces flat trunk bars) */
export function forestWall(k: C2, p: Pal, x0: number, x1: number, yb: number, ytop: number, seed: number) {
  const fc = lit(p) ? "224,224,212" : "56,70,100";
  for (let r = 0; r < 3; r++) {
    const far = 2 - r, col = lit(p) ? ["#a8ae9c", "#8a9478", "#6e7a58"][r] : ["#1a243c", "#131d32", "#0d1628"][r], n = 12 + far * 6;
    for (let i = 0; i < n; i++) { const x = x0 + ((i + hash(seed + i * 1.3 + r)) / n) * (x1 - x0), top = lerp(ytop, yb, 0.1 + 0.4 * hash(seed + i * 2.1 + r)), w = 5 + r * 5 + 8 * hash(i + r);
      k.strokeStyle = col; k.lineWidth = w; k.beginPath(); k.moveTo(x, yb + 20); k.quadraticCurveTo(x + 12 * Math.sin(i + seed), (yb + top) / 2, x + 8 * Math.sin(i * 2 + seed), top); k.stroke();
      k.lineWidth = w * 0.4; k.beginPath(); k.moveTo(x, lerp(yb, top, 0.6)); k.quadraticCurveTo(x + 30, lerp(yb, top, 0.7), x + 50 * Math.sign(Math.sin(i * 3 + seed)), lerp(yb, top, 0.78)); k.stroke();
      crown(k, x, top, 55 + 28 * r + 40 * hash(i * 3 + r), seed + i * 7 + r * 31, col, 18); }
    for (let i = 0; i < 10; i++) crown(k, x0 + hash(seed + i * 5.1 + r) * (x1 - x0), yb - 20 - 60 * hash(i + r), 60 + 40 * hash(i * 2.2 + r), seed + 900 + i + r * 13, col, 14); // undergrowth
    const g = k.createLinearGradient(0, ytop, 0, yb); g.addColorStop(0, `rgba(${fc},0.12)`); g.addColorStop(1, `rgba(${fc},${r < 2 ? 0.5 : 0.18})`); k.fillStyle = g; k.fillRect(x0, ytop - 250, x1 - x0, yb - ytop + 290);
  }
}

// ------------------------------------------------------------------ THE TUALANG KIT
/** pale smooth tualang trunk (static, for caches): base width wb at yb tapering to wt at ytop; flakes, lenticels, lichen, rain streaks */
export function tualangTrunk(k: C2, p: Pal, x: number, yb: number, wb: number, wt: number, ytop: number, seed: number) {
  const n = 28, Lp: P2[] = [], Rp: P2[] = [];
  for (let i = 0; i <= n; i++) { const q = i / n, y = lerp(yb, ytop, q), w = lerp(wb, wt, Math.pow(q, 0.7)) * 0.5 * (1 + 0.035 * Math.sin(q * 9 + seed)), wob = wb * 0.03 * Math.sin(q * 4.3 + seed); Lp.push([x - w + wob, y]); Rp.push([x + w + wob, y]); }
  const pts = [...Lp, ...Rp.slice().reverse()];
  poly(k, pts); k.fillStyle = TB(p, 0); k.fill();
  k.save(); poly(k, pts); k.clip();
  const g = k.createLinearGradient(x - wb / 2, 0, x + wb / 2, 0);
  g.addColorStop(0, pc(p, "rgba(255,250,235,0.28)", "rgba(120,140,180,0.16)")); g.addColorStop(0.35, "rgba(0,0,0,0)"); g.addColorStop(0.75, shade(p, 0.18)); g.addColorStop(1, shade(p, 0.42));
  k.fillStyle = g; k.fillRect(x - wb, ytop, wb * 2, yb - ytop);
  const span = yb - ytop, sc = wb / 300;
  for (let i = 0; i < 70; i++) { const yy = ytop + hash(seed + i * 2.3) * span, xx = x + (hash(seed + i * 3.7) - 0.5) * wb * 0.9, r = (14 + 40 * hash(seed + i * 1.1)) * sc;
    k.fillStyle = i % 3 ? pc(p, "rgba(255,252,240,0.2)", "rgba(110,130,170,0.09)") : pc(p, "rgba(120,104,80,0.13)", "rgba(0,0,0,0.13)"); k.beginPath(); k.ellipse(xx, yy, r * 1.3, r * 0.3, (hash(i + seed) - 0.5) * 0.3, 0, TAU); k.fill(); } // flaking patches (flat)
  k.strokeStyle = pc(p, "rgba(70,56,40,0.32)", "rgba(0,0,0,0.3)"); k.lineWidth = Math.max(1, 1.6 * sc); k.beginPath();
  for (let i = 0; i < 160; i++) { const yy = ytop + hash(seed + i * 5.1) * span, xx = x + (hash(seed + i * 6.3) - 0.5) * wb * 0.85, l = (6 + 14 * hash(i * 1.7 + seed)) * sc; k.moveTo(xx - l, yy); k.lineTo(xx + l, yy + 1); } k.stroke(); // lenticels
  k.lineWidth = Math.max(1, 2 * sc); k.beginPath(); for (let y = yb - 60 * sc; y > ytop; y -= (90 + 70 * hash(y + seed)) * sc) { const w = lerp(wb, wt, (yb - y) / span) * 0.5; k.moveTo(x - w, y); k.quadraticCurveTo(x, y + 14 * sc, x + w, y - 4 * sc); } k.stroke(); // faint ring scars
  for (let i = 0; i < 40; i++) { const yy = ytop + hash(seed + i * 8.1) * span, xx = x + (hash(seed + i * 9.3) - 0.5) * wb * 0.8; k.fillStyle = pc(p, i % 2 ? "rgba(190,200,170,0.4)" : "rgba(250,250,240,0.4)", "rgba(90,110,140,0.16)"); k.beginPath(); k.ellipse(xx, yy, (4 + 10 * hash(i * 2.2 + seed)) * sc, (3 + 6 * hash(i * 2.2 + seed)) * sc, 0, 0, TAU); k.fill(); } // lichen
  for (let i = 0; i < 14; i++) { const xx = x + (hash(seed + i * 4.4) - 0.5) * wb * 0.8, y0 = ytop + hash(seed + i * 7.7) * span * 0.8, gg = k.createLinearGradient(0, y0, 0, y0 + 300 * sc); gg.addColorStop(0, pc(p, "rgba(90,80,60,0.2)", "rgba(0,0,0,0.2)")); gg.addColorStop(1, "rgba(0,0,0,0)"); k.fillStyle = gg; k.fillRect(xx, y0, 6 * sc, 300 * sc); } // rain streaks
  k.restore();
  if (lit(p)) { k.strokeStyle = p.ink; k.lineWidth = 2.2 * Math.max(0.6, sc); k.beginPath(); Lp.forEach(([a, b], i) => (i ? k.lineTo(a, b) : k.moveTo(a, b))); k.moveTo(Rp[0][0], Rp[0][1]); Rp.forEach(([a, b]) => k.lineTo(a, b)); k.stroke(); }
}
/** a plank buttress fin: from the trunk (top a, foot base) out to the ground tip b; bulge bends the top edge; face = shadowed thickness side (+1 right) */
export function fin(k: C2, p: Pal, a: P2, b: P2, base: P2, bulge: number, face: number, th = 24) {
  const m: P2 = [lerp(a[0], b[0], 0.35), lerp(a[1], b[1], 0.2) - bulge];
  const fg0 = k.createLinearGradient(0, Math.min(a[1], b[1]), 0, Math.max(base[1], b[1])); fg0.addColorStop(0, TB(p, 0)); fg0.addColorStop(0.6, TB(p, 1)); fg0.addColorStop(1, TB(p, 3));
  k.fillStyle = fg0; k.beginPath(); k.moveTo(a[0], a[1]); k.quadraticCurveTo(m[0], m[1], b[0], b[1]); k.lineTo(base[0], base[1]); k.closePath(); k.fill();
  k.save(); k.clip(); k.strokeStyle = pc(p, "rgba(96,110,60,0.35)", "rgba(40,60,60,0.25)"); k.lineWidth = 6; k.beginPath(); for (let i = 0; i < 9; i++) { const q = (i + 0.5) / 9, x0 = lerp(base[0], b[0], q), y0 = Math.max(base[1], b[1]); k.moveTo(x0, y0); k.lineTo(x0 + 6 * Math.sin(i), y0 - 60 - 80 * hash(i + a[0])); } k.stroke(); k.restore(); // moss streaks low down
  k.fillStyle = TB(p, 3); k.beginPath(); k.moveTo(a[0] + face * th * 0.4, a[1] + th); k.quadraticCurveTo(m[0] + face * th, m[1] + th, b[0] + face * th * 0.3, b[1] - 2); k.lineTo(b[0] - face * th * 0.5, b[1] + 4); k.quadraticCurveTo(m[0], m[1] + th * 0.4, a[0], a[1] + th * 0.5); k.closePath(); k.fill();
  k.strokeStyle = pc(p, "rgba(255,250,236,0.5)", "rgba(110,130,170,0.3)"); k.lineWidth = 3; k.beginPath(); k.moveTo(a[0], a[1]); k.quadraticCurveTo(m[0], m[1], b[0], b[1]); k.stroke();
  k.strokeStyle = pc(p, "rgba(70,56,40,0.3)", "rgba(0,0,0,0.3)"); k.lineWidth = 1.5; k.beginPath(); for (let i = 1; i < 7; i++) { const q = i / 7, x0 = lerp(a[0], b[0], q), y0 = lerp(a[1], b[1], q) - bulge * Math.sin(q * Math.PI) * 0.7; k.moveTo(x0, y0 + 10); k.lineTo(lerp(base[0], b[0], q * q), lerp(base[1], b[1], q) - 6); } k.stroke();
  if (lit(p)) { k.strokeStyle = p.ink; k.lineWidth = 2; k.beginPath(); k.moveTo(a[0], a[1]); k.quadraticCurveTo(m[0], m[1], b[0], b[1]); k.stroke(); }
}
/** tapering limb along a quadratic curve */
export function limb(k: C2, p: Pal, a: P2, m: P2, b: P2, w0: number, w1: number, fill?: string) {
  const n = 16, Lp: P2[] = [], Rp: P2[] = [];
  for (let i = 0; i <= n; i++) { const q = i / n, x = (1 - q) * (1 - q) * a[0] + 2 * q * (1 - q) * m[0] + q * q * b[0], y = (1 - q) * (1 - q) * a[1] + 2 * q * (1 - q) * m[1] + q * q * b[1];
    const dx = 2 * (1 - q) * (m[0] - a[0]) + 2 * q * (b[0] - m[0]), dy = 2 * (1 - q) * (m[1] - a[1]) + 2 * q * (b[1] - m[1]), l = Math.hypot(dx, dy) || 1, w = lerp(w0, w1, q) * 0.5;
    Lp.push([x - (dy / l) * w, y + (dx / l) * w]); Rp.push([x + (dy / l) * w, y - (dx / l) * w]); }
  poly(k, [...Lp, ...Rp.reverse()]); k.fillStyle = fill ?? TB(p, 2); k.fill();
  if (lit(p)) { k.strokeStyle = "rgba(30,20,12,0.5)"; k.lineWidth = 1.4; k.stroke(); }
}
/** wild bee comb (Apis dorsata): a crescent hanging under a limb, ridged; s = width px */
export function beeComb(c: C2, p: Pal, x: number, y: number, s: number, seed: number) {
  c.fillStyle = pc(p, "#6e4626", "#191220"); c.beginPath(); c.moveTo(x - s * 0.5, y); c.quadraticCurveTo(x - s * 0.42, y + s * 0.55, x + s * 0.05, y + s * 0.62); c.quadraticCurveTo(x + s * 0.5, y + s * 0.5, x + s * 0.5, y); c.closePath(); c.fill();
  c.fillStyle = pc(p, "rgba(196,140,60,0.65)", "rgba(80,70,60,0.4)"); c.beginPath(); c.ellipse(x, y + s * 0.22, s * 0.32, s * 0.16, 0.1 * Math.sin(seed), 0, TAU); c.fill(); // bee curtain sheen
  c.strokeStyle = pc(p, "rgba(40,24,12,0.6)", "rgba(0,0,0,0.5)"); c.lineWidth = Math.max(0.8, s * 0.03); c.beginPath(); for (let i = 1; i < 5; i++) { const q = i / 5 - 0.5; c.moveTo(x + q * s, y + 2); c.quadraticCurveTo(x + q * s * 0.9, y + s * 0.3, x + q * s * 0.6, y + s * 0.5 * (1 - Math.abs(q))); } c.stroke();
}
/** bees: specks circling a comb (deterministic) */
export function bees(c: C2, p: Pal, t: number, x: number, y: number, r: number, n: number, seed: number) {
  c.fillStyle = pc(p, "rgba(40,26,10,0.85)", "rgba(170,160,120,0.5)");
  for (let i = 0; i < n; i++) { const a = t * (2.2 + 1.5 * hash(i + seed)) + i * 2.4, rr = r * (0.3 + 0.7 * hash(i * 3.1 + seed)), bx = x + Math.cos(a) * rr + 5 * Math.sin(t * 9 + i), by = y + Math.sin(a * 1.3) * rr * 0.6 + 4 * Math.cos(t * 7 + i); c.fillRect(bx, by, 2.2, 1.6); }
}
/** an old felling notch: a shallow wedge cut (upper sloped face in shadow, lower flat face pale fresh wood), healed bark lip */
export function notch(c: C2, p: Pal, x: number, y: number, w: number, h: number, fresh = 0.5) {
  const n = 12, up: P2[] = [], dn: P2[] = [];
  for (let i = 0; i <= n; i++) { const q = i / n, xx = x - w / 2 + q * w, j = (hash(x * 0.1 + i * 3.7) - 0.5) * h * 0.18; up.push([xx, y - h * 0.12 + j * 0.3]); dn.push([xx, y + h * 0.5 * Math.sin(q * Math.PI) + j * 0.6]); }
  poly(c, [...up, ...dn.slice().reverse()]); c.fillStyle = pc(p, "#20160e", "#05070d"); c.fill(); // the slit (deep shadow)
  c.save(); c.clip(); c.fillStyle = pc(p, `rgb(${Math.round(150 + 70 * fresh)},${Math.round(112 + 50 * fresh)},${Math.round(72 + 30 * fresh)})`, "#3a3646");
  c.beginPath(); c.ellipse(x, y + h * 0.32, w * 0.36, h * 0.2, 0, 0, TAU); c.fill(); c.restore(); // pale chewed wood at the back of the cut
  c.strokeStyle = pc(p, "rgba(40,26,14,0.55)", "rgba(0,0,0,0.4)"); c.lineWidth = 1.4; c.beginPath();
  for (let i = 0; i < 7; i++) { const xx = x - w * 0.5 + hash(x + i * 2.3) * w, yy = y - h * 0.3 + hash(y + i * 1.7) * h * 0.9; c.moveTo(xx - 14, yy); c.lineTo(xx + 14, yy + 2); } c.stroke(); // saw scratches round it
  c.fillStyle = pc(p, "rgba(230,200,150,0.6)", "rgba(90,90,110,0.4)"); for (let i = 0; i < 6; i++) c.fillRect(x - w * 0.3 + hash(x + i) * w * 0.6, y + h * 0.55 + hash(i * 3.1 + y) * 8, 3, 2); // old dust on the lower lip
}

// ------------------------------------------------------------------ machines (simple, correct side views; no real logos)
/** chainsaw: (x, y) = body centre, len = whole length px, ang = bar direction; run 0..1 animates the chain */
export function chainsaw(c: C2, p: Pal, x: number, y: number, len: number, ang: number, t: number, run = 0, flip = 1) {
  const s = len / 100; c.save(); c.translate(x, y); c.rotate(ang); c.scale(s, s * flip);
  c.fillStyle = pc(p, "#c8c8c0", "#1e2638"); c.beginPath(); c.roundRect(10, -6, 72, 12, 6); c.fill(); // bar
  c.strokeStyle = pc(p, "#3a3a38", "#05070d"); c.lineWidth = 1.6; c.beginPath(); c.roundRect(10, -7, 73, 14, 7); c.stroke();
  c.fillStyle = pc(p, "#2a2a28", "#05070d"); for (let i = 0; i < 16; i++) { const q = fmod(i / 16 + t * 3 * run, 1), xx = 12 + q * 70; c.fillRect(xx, -8, 2.4, 2); c.fillRect(xx, 6, 2.4, 2); } // chain teeth
  c.fillStyle = pc(p, "#e0702a", "#3a2a26"); c.beginPath(); c.roundRect(-22, -14, 36, 26, 6); c.fill(); // body (plain orange, no brand)
  c.fillStyle = pc(p, "#3a3634", "#06080e"); c.beginPath(); c.roundRect(-30, -10, 12, 18, 4); c.fill(); c.beginPath(); c.roundRect(-16, -18, 22, 6, 3); c.fill(); // rear handle base, top cover
  c.strokeStyle = pc(p, "#2e2a28", "#06080e"); c.lineWidth = 4; c.beginPath(); c.moveTo(-18, -16); c.quadraticCurveTo(-4, -30, 10, -14); c.stroke(); // front handle loop
  c.strokeStyle = pc(p, "rgba(30,18,10,0.6)", "rgba(0,0,0,0.5)"); c.lineWidth = 1.2; c.beginPath(); for (let i = 0; i < 4; i++) { c.moveTo(-14 + i * 6, -8); c.lineTo(-14 + i * 6, 8); } c.stroke(); // cooling fins
  c.fillStyle = pc(p, "#f4efe2", "#30384e"); c.beginPath(); c.arc(-8, 4, 2.4, 0, TAU); c.fill(); // fuel cap
  c.restore();
}
/** tracked excavator, side view. (x, y) = ground under the track centre, s = px per metre, dir = facing; boom/arm/bucket angles (rad) */
export function excavator(c: C2, p: Pal, x: number, y: number, s: number, o: { dir?: number; boom?: number; arm?: number; bucket?: number; t: number }) {
  const d = o.dir ?? 1, bo = o.boom ?? 0.75, ar = o.arm ?? -1.9, bu = o.bucket ?? -1.2;
  c.save(); c.translate(x, y); c.scale(d * s, s); c.lineJoin = "round";
  c.fillStyle = shade(p, 0.35); c.beginPath(); c.ellipse(0.4, 0.05, 3.4, 0.25, 0, 0, TAU); c.fill();
  c.fillStyle = RUB(p); c.beginPath(); c.roundRect(-2.3, -0.95, 4.6, 0.95, 0.45); c.fill(); // track
  c.fillStyle = STEEL(p); for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(-1.85 + i * 0.74, -0.45, 0.22, 0, TAU); c.fill(); }
  c.strokeStyle = pc(p, "rgba(255,255,240,0.25)", "rgba(80,100,140,0.25)"); c.lineWidth = 0.05; c.beginPath(); for (let i = 0; i < 18; i++) { const xx = -2.2 + fmod(i * 0.26 + o.t * 0.0, 4.4); c.moveTo(xx, -0.95); c.lineTo(xx, -0.85); } c.stroke();
  c.fillStyle = STEEL(p); c.fillRect(-0.5, -1.25, 1.0, 0.32); // slew ring
  c.fillStyle = MACH(p); c.beginPath(); c.moveTo(-2.4, -1.25); c.lineTo(1.4, -1.25); c.lineTo(1.4, -2.2); c.lineTo(-2.2, -2.3); c.quadraticCurveTo(-2.6, -2.0, -2.4, -1.25); c.fill(); // house + counterweight
  c.fillStyle = MACH2(p); c.fillRect(-2.4, -1.55, 1.2, 0.3);
  c.fillStyle = MACH(p); c.beginPath(); c.moveTo(0.2, -2.2); c.lineTo(1.5, -2.2); c.lineTo(1.4, -3.95); c.lineTo(0.25, -3.95); c.closePath(); c.fill(); // cab
  c.fillStyle = pc(p, "#7e9096", "#12203a"); c.beginPath(); c.moveTo(0.4, -2.35); c.lineTo(1.32, -2.35); c.lineTo(1.24, -3.8); c.lineTo(0.42, -3.8); c.closePath(); c.fill(); // glass
  c.strokeStyle = pc(p, "rgba(255,255,255,0.35)", "rgba(120,150,200,0.3)"); c.lineWidth = 0.06; c.beginPath(); c.moveTo(0.6, -2.5); c.lineTo(0.9, -3.6); c.stroke();
  c.strokeStyle = STEEL(p); c.lineWidth = 0.12; c.beginPath(); c.moveTo(-1.6, -2.3); c.lineTo(-1.6, -2.9); c.stroke(); // exhaust stack
  // boom, arm, bucket
  const b0: P2 = [1.3, -1.8], b1: P2 = [b0[0] + Math.cos(-bo) * 4.6, b0[1] + Math.sin(-bo) * 4.6], a1: P2 = [b1[0] + Math.cos(-bo - ar) * 2.8, b1[1] + Math.sin(-bo - ar) * 2.8];
  const tube = (a: P2, b: P2, w: number, col: string) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l * w, ny = dx / l * w; c.fillStyle = col; poly(c, [[a[0] + nx, a[1] + ny], [b[0] + nx * 0.7, b[1] + ny * 0.7], [b[0] - nx * 0.7, b[1] - ny * 0.7], [a[0] - nx, a[1] - ny]]); c.fill(); };
  tube(b0, b1, 0.34, MACH(p)); tube(b1, a1, 0.24, MACH(p));
  c.strokeStyle = STEEL(p); c.lineWidth = 0.12; c.beginPath(); c.moveTo(b0[0] + 0.1, b0[1] + 0.3); c.lineTo(lerp(b0[0], b1[0], 0.5), lerp(b0[1], b1[1], 0.5) + 0.25); c.stroke(); // hydraulic ram
  c.save(); c.translate(a1[0], a1[1]); c.rotate(-bo - ar - bu); c.fillStyle = MACH2(p); c.beginPath(); c.moveTo(0, -0.3); c.lineTo(1.0, -0.25); c.quadraticCurveTo(1.1, 0.5, 0.4, 0.6); c.lineTo(0, 0.3); c.closePath(); c.fill();
  c.fillStyle = STEEL(p); for (let i = 0; i < 4; i++) c.fillRect(0.95, -0.2 + i * 0.16, 0.18, 0.06); c.restore(); // bucket + teeth
  if (lit(p)) { c.strokeStyle = p.ink; c.lineWidth = 0.05; c.strokeRect(-2.3, -0.95, 4.6, 0.95); }
  c.restore();
}
/** truck crane, side view: (x, y) = ground under the carrier centre, s = px/m; boom angle (rad from horizontal) + length (m); hook drop (m). Returns the boom tip + hook point (world). */
export function crane(c: C2, p: Pal, x: number, y: number, s: number, o: { dir?: number; ang?: number; len?: number; drop?: number; hook?: P2; t: number }): { tip: P2; hook: P2 } {
  const d = o.dir ?? 1, ang = o.ang ?? 1.0, len = o.len ?? 26, drop = o.drop ?? 8;
  const W2 = (q: P2): P2 => [x + d * q[0] * s, y + q[1] * s];
  c.save(); c.translate(x, y); c.scale(d * s, s);
  c.fillStyle = shade(p, 0.35); c.beginPath(); c.ellipse(0, 0.05, 5.5, 0.3, 0, 0, TAU); c.fill();
  c.fillStyle = MACH(p); c.fillRect(-4.6, -2.0, 9.4, 0.9); // carrier deck
  c.fillStyle = MACH(p); c.beginPath(); c.moveTo(3.4, -1.1); c.lineTo(5.2, -1.1); c.lineTo(5.2, -2.8); c.lineTo(3.8, -2.8); c.closePath(); c.fill(); // driver cab
  c.fillStyle = pc(p, "#7e9096", "#12203a"); c.fillRect(4.15, -2.65, 0.9, 0.7);
  for (const wx of [-3.6, -2.4, 1.4, 2.6, 4.2]) { c.fillStyle = RUB(p); c.beginPath(); c.arc(wx, -0.55, 0.55, 0, TAU); c.fill(); c.fillStyle = STEEL(p); c.beginPath(); c.arc(wx, -0.55, 0.25, 0, TAU); c.fill(); }
  c.strokeStyle = STEEL(p); c.lineWidth = 0.18; c.beginPath(); c.moveTo(-4.4, -1.3); c.lineTo(-5.4, -0.05); c.moveTo(3.2, -1.3); c.lineTo(4.0, -0.05); c.stroke(); // outriggers
  c.fillStyle = STEEL(p); c.fillRect(-5.8, -0.12, 0.9, 0.12); c.fillRect(3.6, -0.12, 0.9, 0.12);
  c.fillStyle = MACH2(p); c.beginPath(); c.roundRect(-3.4, -3.3, 4.6, 1.35, 0.2); c.fill(); // superstructure
  c.fillStyle = pc(p, "#7e9096", "#12203a"); c.fillRect(0.1, -3.15, 0.8, 0.8);
  c.restore();
  const piv = W2([0.4, -3.1]), tip: P2 = [piv[0] + d * Math.cos(ang) * len * s, piv[1] - Math.sin(ang) * len * s];
  // lattice boom
  const ux = (tip[0] - piv[0]) / (len * s), uy = (tip[1] - piv[1]) / (len * s), nx = -uy, ny = ux, bw = 0.55 * s;
  c.strokeStyle = MACH(p); c.lineWidth = Math.max(1.2, 0.14 * s); c.beginPath();
  for (const sd of [-1, 1]) { c.moveTo(piv[0] + nx * bw * sd, piv[1] + ny * bw * sd); c.lineTo(tip[0] + nx * bw * 0.4 * sd, tip[1] + ny * bw * 0.4 * sd); } c.stroke();
  c.lineWidth = Math.max(0.8, 0.07 * s); c.beginPath(); const nn = Math.round(len * 1.2);
  for (let i = 0; i < nn; i++) { const q0 = i / nn, q1 = (i + 1) / nn, w0 = lerp(1, 0.4, q0) * bw, w1 = lerp(1, 0.4, q1) * bw, sd = i % 2 ? 1 : -1;
    c.moveTo(piv[0] + ux * len * s * q0 + nx * w0 * sd, piv[1] + uy * len * s * q0 + ny * w0 * sd); c.lineTo(piv[0] + ux * len * s * q1 - nx * w1 * sd, piv[1] + uy * len * s * q1 - ny * w1 * sd); } c.stroke();
  const hook: P2 = o.hook ?? [tip[0], tip[1] + drop * s];
  c.strokeStyle = pc(p, "#2a2a28", "#070a12"); c.lineWidth = Math.max(1, 0.05 * s); c.beginPath(); c.moveTo(tip[0], tip[1]); c.lineTo(hook[0], hook[1]); c.stroke();
  c.fillStyle = pc(p, "#d84a2a", "#2a1a1e"); c.beginPath(); c.roundRect(hook[0] - 0.35 * s, hook[1] - 0.2 * s, 0.7 * s, 0.6 * s, 0.1 * s); c.fill(); // hook block
  c.strokeStyle = STEEL(p); c.lineWidth = Math.max(1, 0.1 * s); c.beginPath(); c.arc(hook[0], hook[1] + 0.7 * s, 0.25 * s, -0.3, Math.PI); c.stroke();
  return { tip, hook: [hook[0], hook[1] + 0.9 * s] };
}
/** tipper lorry, side view: (x, y) = ground under the centre, s = px/m */
export function lorry(c: C2, p: Pal, x: number, y: number, s: number, dir = 1, mud = 1) {
  c.save(); c.translate(x, y); c.scale(dir * s, s);
  c.fillStyle = shade(p, 0.35); c.beginPath(); c.ellipse(0, 0.05, 4.2, 0.25, 0, 0, TAU); c.fill();
  c.fillStyle = STEEL(p); c.fillRect(-3.6, -1.4, 7.2, 0.4);
  c.fillStyle = pc(p, "#d8d4c8", "#262e44"); c.beginPath(); c.moveTo(2.0, -1.0); c.lineTo(3.9, -1.0); c.lineTo(3.9, -2.4); c.lineTo(3.3, -3.0); c.lineTo(2.0, -3.0); c.closePath(); c.fill(); // cab (white)
  c.fillStyle = pc(p, "#7e9096", "#12203a"); c.beginPath(); c.moveTo(2.9, -2.9); c.lineTo(3.3, -2.9); c.lineTo(3.8, -2.4); c.lineTo(2.9, -2.4); c.closePath(); c.fill();
  c.fillStyle = pc(p, "#7a8a5a", "#141c26"); c.fillRect(-3.7, -2.7, 5.5, 1.35); // tipper body
  c.strokeStyle = pc(p, "rgba(40,30,20,0.5)", "rgba(0,0,0,0.4)"); c.lineWidth = 0.06; c.beginPath(); for (let i = 1; i < 6; i++) { c.moveTo(-3.7 + i * 0.92, -2.7); c.lineTo(-3.7 + i * 0.92, -1.35); } c.stroke();
  c.fillStyle = EARTH(p, 0); c.beginPath(); c.moveTo(-3.6, -2.7); c.quadraticCurveTo(-1, -3.3 * mud, 1.7, -2.7); c.fill(); // load of red earth
  for (const wx of [-2.6, -1.3, 2.9]) { c.fillStyle = RUB(p); c.beginPath(); c.arc(wx, -0.55, 0.55, 0, TAU); c.fill(); c.fillStyle = STEEL(p); c.beginPath(); c.arc(wx, -0.55, 0.22, 0, TAU); c.fill(); }
  c.fillStyle = pc(p, "rgba(160,90,50,0.45)", "rgba(0,0,0,0.25)"); c.fillRect(-3.7, -1.3, 7.6, 0.25); // mud splash
  c.restore();
}
/** bulldozer, side view */
export function dozer(c: C2, p: Pal, x: number, y: number, s: number, dir = 1) {
  c.save(); c.translate(x, y); c.scale(dir * s, s);
  c.fillStyle = shade(p, 0.35); c.beginPath(); c.ellipse(0, 0.05, 3.2, 0.25, 0, 0, TAU); c.fill();
  c.fillStyle = RUB(p); c.beginPath(); c.roundRect(-2.0, -1.0, 3.8, 1.0, 0.5); c.fill();
  c.fillStyle = MACH(p); c.fillRect(-1.8, -2.0, 3.2, 1.0); c.beginPath(); c.moveTo(-1.6, -2.0); c.lineTo(-0.2, -2.0); c.lineTo(-0.3, -3.2); c.lineTo(-1.5, -3.2); c.closePath(); c.fill();
  c.fillStyle = pc(p, "#7e9096", "#12203a"); c.fillRect(-1.35, -3.05, 0.95, 0.85);
  c.fillStyle = MACH2(p); c.beginPath(); c.moveTo(2.2, -0.05); c.quadraticCurveTo(2.0, -1.0, 2.4, -1.8); c.lineTo(2.6, -1.8); c.lineTo(2.6, -0.05); c.closePath(); c.fill(); // blade
  c.strokeStyle = STEEL(p); c.lineWidth = 0.14; c.beginPath(); c.moveTo(1.4, -1.3); c.lineTo(2.3, -1.0); c.stroke();
  c.restore();
}

// ------------------------------------------------------------------ workers: kawan (male seeds) + hard hat + hi-vis vest
const maleSeed = (s: number) => { let k = s; while (hash(k * 11.3 + 2.71) < 0.3 || hash(k * 11.3 + 5.42) < 0.45) k += 1; return k; }; // male, no hoodie (the hood reads as a wing)
function hardHat(c: C2, p: Pal, J: Joints, col: string) {
  const hx = J.head[0], hy = J.head[1], cx = J.crown[0], cy = J.crown[1], r = Math.hypot(cx - hx, cy - hy) || 0.06 * J.u, rot = Math.atan2(cy - hy, cx - hx) + Math.PI / 2;
  c.save(); c.translate(lerp(hx, cx, 0.42), lerp(hy, cy, 0.42)); c.rotate(rot); c.scale(J.d, 1);
  c.fillStyle = col; c.beginPath(); c.ellipse(0.04 * r, 0, r * 1.14, r * 0.92, 0, Math.PI, TAU); c.fill();
  c.beginPath(); c.roundRect(-r * 1.2, -r * 0.06, r * 2.62, r * 0.2, r * 0.08); c.fill(); // brim, peak forward
  c.strokeStyle = pc(p, "rgba(30,20,10,0.6)", "rgba(110,130,170,0.35)"); c.lineWidth = Math.max(1, r * 0.06); c.beginPath(); c.ellipse(0.04 * r, 0, r * 1.14, r * 0.92, 0, Math.PI, TAU); c.moveTo(-r * 0.1, -r * 0.9); c.quadraticCurveTo(r * 0.05, -r * 0.5, r * 0.06, -r * 0.02); c.stroke();
  c.fillStyle = pc(p, "rgba(255,255,250,0.45)", "rgba(140,160,200,0.25)"); c.beginPath(); c.ellipse(-r * 0.35, -r * 0.55, r * 0.3, r * 0.14, -0.5, 0, TAU); c.fill(); // shine
  c.restore();
}
function vest(c: C2, p: Pal, J: Joints, k: number) {
  const u = J.u, sh = J.sh, hp = J.hip, ax = hp[0] - sh[0], ay = hp[1] - sh[1], Lq = Math.hypot(ax, ay) || 1, nx = (ay / Lq) * J.d, ny = (-ax / Lq) * J.d;
  const f = (q: number, w: number): P2 => [lerp(sh[0], hp[0], q) + nx * w * u, lerp(sh[1], hp[1], q) + ny * w * u];
  const body: P2[] = [f(0.04, 0.072), f(0.6, 0.074), f(0.96, 0.066), f(0.96, -0.064), f(0.6, -0.07), f(0.04, -0.06)];
  const arm = (a: P2, b: P2, w: number) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, mx = -dy / l * w, my = dx / l * w; c.moveTo(a[0] + mx, a[1] + my); c.lineTo(b[0] + mx, b[1] + my); c.lineTo(b[0] - mx, b[1] - my); c.lineTo(a[0] - mx, a[1] - my); c.closePath(); };
  c.save(); c.beginPath(); body.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath();
  arm(sh, J.AB.el, 0.032 * u); arm(J.AB.el, J.AB.ha, 0.026 * u); c.clip("evenodd");
  poly(c, body); c.fillStyle = VEST(p, k); c.fill();
  for (const [q0, q1] of [[0.42, 0.5], [0.66, 0.74]]) { c.fillStyle = REFL(p); poly(c, [f(q0, 0.08), f(q1, 0.08), f(q1, -0.08), f(q0, -0.08)]); c.fill(); }
  c.strokeStyle = pc(p, "rgba(40,30,10,0.5)", "rgba(0,0,0,0.4)"); c.lineWidth = Math.max(1, 0.003 * u); c.beginPath(); const a0 = f(0.04, 0.05), a1 = f(0.96, 0.055); c.moveTo(a0[0], a0[1]); c.lineTo(a1[0], a1[1]); c.stroke(); // front opening
  c.restore();
}
/** penduduk seed with no rattan back basket and no parang (r(4) >= 0.4, r(5) >= 0.65) */
export const plainSeed = (s: number) => { let k = s; while (hash(k * 13.7 + 4 * 3.31) < 0.4 || hash(k * 13.7 + 5 * 3.31) < 0.65) k += 1; return k; };
export type WorkerO = { hat?: number; vest?: number; noHat?: boolean; act?: "stand" | "point" | "phone" };
/** a construction worker (rig v4 via kawan, male seeds): hard hat + hi-vis vest with reflective bands */
export function worker(c: C2, p: Pal, x: number, y: number, Hh: number, pose: SidePose, t: number, seed: number, o: WorkerO = {}): Joints {
  const sd = maleSeed(seed), J = kawan(c, p, x, y, Hh, p.fig, pose, { t, seed: sd, act: o.act ?? "stand" });
  vest(c, p, J, o.vest ?? seed);
  if (!o.noHat) hardHat(c, p, J, HAT(p, o.hat ?? seed));
  return J;
}
/** a tiny far-off worker (no rig: < 160 px tall): body, swinging legs, hat dome, vest band */
export function tinyWorker(c: C2, p: Pal, x: number, y: number, h: number, ph: number, seed: number, dir = 1) {
  const sw = Math.sin(ph) * 0.12 * h; c.strokeStyle = p.fig; c.lineCap = "round"; c.lineWidth = h * 0.09;
  c.beginPath(); c.moveTo(x, y - h * 0.48); c.lineTo(x + sw, y); c.moveTo(x, y - h * 0.48); c.lineTo(x - sw, y); c.stroke();
  c.lineWidth = h * 0.07; c.beginPath(); c.moveTo(x, y - h * 0.78); c.lineTo(x - sw * 0.8, y - h * 0.5); c.moveTo(x, y - h * 0.78); c.lineTo(x + sw * 0.8, y - h * 0.5); c.stroke();
  c.fillStyle = p.fig; c.beginPath(); c.roundRect(x - h * 0.09, y - h * 0.82, h * 0.18, h * 0.38, h * 0.06); c.fill();
  c.beginPath(); c.arc(x + dir * h * 0.01, y - h * 0.9, h * 0.065, 0, TAU); c.fill();
  c.fillStyle = VEST(p, seed); c.fillRect(x - h * 0.09, y - h * 0.78, h * 0.18, h * 0.22); c.fillStyle = REFL(p); c.fillRect(x - h * 0.09, y - h * 0.66, h * 0.18, h * 0.03);
  c.fillStyle = HAT(p, seed); c.beginPath(); c.ellipse(x + dir * h * 0.01, y - h * 0.93, h * 0.08, h * 0.05, 0, Math.PI, TAU); c.fill(); c.fillRect(x - h * 0.08, y - h * 0.935, h * 0.17, h * 0.015);
}

// ------------------------------------------------------------------ shared life + ground bits
export function lalang(c: C2, x: number, y: number, h: number, sway: number, seed: number, col: string, lw = 1.5) {
  c.strokeStyle = col; c.lineWidth = lw; c.beginPath();
  for (let i = 0; i < 5; i++) { const a = (hash(seed * 3.1 + i) - 0.5) * 0.7 + sway, hh = h * (0.6 + 0.4 * hash(seed + i * 1.7)); c.moveTo(x + i * 3 - 6, y); c.quadraticCurveTo(x + i * 3 - 6 + Math.sin(a) * hh * 0.5, y - hh * 0.6, x + i * 3 - 6 + Math.sin(a) * hh, y - hh * Math.cos(a)); }
  c.stroke();
}
export function birds(c: C2, p: Pal, t: number, n: number, seed: number, y0: number, per = 9, s = 10) {
  for (let i = 0; i < n; i++) { const q = fmod(t / (per + 3 * hash(i + seed)) + hash(i * 4.4 + seed), 1), bx = lerp(-150, 1250, q), by = y0 + 160 * hash(i * 3 + seed) + 30 * Math.sin(q * 9 + i); flyer(c, bx, by, s, 0.5 + 0.5 * Math.sin(t * 9 + i * 1.7), pc(p, "#2a2620", "#03060c")); }
}
export function clouds(c: C2, p: Pal, t: number, n: number, y0: number, y1: number, seed: number, speed = 8, a = 0.35) {
  for (let i = 0; i < n; i++) { const x = fmod(hash(i * 2.1 + seed) * 1700 + t * speed * (0.6 + 0.4 * hash(i)), 1900) - 400; puff(c, p, x, lerp(y0, y1, hash(i * 5.3 + seed)), 150 + 90 * hash(i * 3.3 + seed), a, "250,244,230", "70,84,116"); }
}
/** small ground stones / pebbles (static) */
export function pebbles(k: C2, p: Pal, x0: number, x1: number, y0: number, y1: number, n: number, seed: number, s = 1) {
  for (let i = 0; i < n; i++) { const q = hash(seed + i * 1.7), x = x0 + hash(seed + i * 2.9) * (x1 - x0), y = lerp(y0, y1, q), r = s * (2 + 6 * hash(i * 3.1 + seed)) * (0.4 + q);
    k.fillStyle = pc(p, ["#a8886a", "#7e5e42", "#b8987a"][i % 3], ["#1a1a26", "#12121c", "#22222e"][i % 3]); k.beginPath(); k.ellipse(x, y, r * 1.3, r * 0.7, 0, 0, TAU); k.fill(); }
}
export function tyreTracks(k: C2, p: Pal, pts: P2[], w: number, a = 0.3) {
  k.strokeStyle = pc(p, `rgba(80,40,20,${a})`, `rgba(0,0,0,${a})`); k.lineWidth = w; k.beginPath(); pts.forEach(([x, y], i) => (i ? k.lineTo(x, y) : k.moveTo(x, y))); k.stroke();
  k.setLineDash([w * 0.3, w * 0.4]); k.strokeStyle = pc(p, `rgba(60,30,14,${a})`, `rgba(0,0,0,${a})`); k.lineWidth = w * 0.7; k.stroke(); k.setLineDash([]);
}
export function cutsCam(sets: { a: number; z0: number; z1: number; cx0: number; cy0: number; cx1?: number; cy1?: number }[], end: number) {
  return (_u: number, t: number): Cam => { let i = 0; for (let k = 0; k < sets.length; k++) if (t >= sets[k].a) i = k; const s = sets[i], b = sets[i + 1]?.a ?? end;
    return { z: move(t, s.a, b, s.z0, s.z1), cx: move(t, s.a, b, s.cx0, s.cx1 ?? s.cx0), cy: move(t, s.a, b, s.cy0, s.cy1 ?? s.cy0), rot: 0 }; };
}
export const chain = J19.chain;

// ================================================================== 1 HOOK (0-5.34): dusk, looking up at the giant tualang. Pale trunk rising out of frame, huge
// plank buttresses, a chainsaw resting on the near buttress, four shallow notches (the failed attempts), mist, bee combs under the high
// limbs, leaves falling. [empat] the four notches catch the light one by one; [kebal] slow push-in on the trunk. LOOP FRAME = hook frame 0.
const [HA, HB] = SHOT_RANGE("hook"), HE = CUE("empat"), HG = CUE("gagal"), HK = CUE("kebal");
export const HOOK_CAM0: Cam = { z: 1.06, cx: 540, cy: 960, rot: 0 };
export const HOOK_AMB = 0.17;
const NOTCHES: [number, number, number][] = [[488, 846, 1.0], [604, 918, 0.7], [470, 990, 0.45], [596, 1052, 0.25]];
const SAW = { x: 238, y: 1052, len: 190, ang: -0.1 };
function hkFar(k: C2, p: Pal) {
  skyGrad(k, p, -300, 1600, ["#c8a486", "#e4bc94", "#e8d4b4"], ["#141a34", "#2a2440", "#262a44"]);
  forestRows(k, p, -300, 1400, 1600, -300, 41, 3);
  for (let i = 0; i < 26; i++) { const x = -260 + hash(i * 3.7) * 1640, y = 150 + hash(i * 1.9) * 900; crown(k, x, y, 50 + 50 * hash(i * 5), 700 + i, pc(p, ["#7a7458", "#6a6a4e", "#847a5c"][i % 3], ["#0c1222", "#0a1020", "#0e1426"][i % 3]), 16); } // understorey crowns break the trunk rows
  const fc = lit(p) ? "226,206,180" : "60,66,100", g = k.createLinearGradient(0, 300, 0, 1600); g.addColorStop(0, `rgba(${fc},0.05)`); g.addColorStop(1, `rgba(${fc},0.5)`); k.fillStyle = g; k.fillRect(-300, 300, 1700, 1300);
  crowns(k, -300, 1400, (x) => -170 + 70 * Math.sin(x * 0.008), 120, 9, pc(p, "#5a5a3e", "#060a16"));
}
/** the two big limbs of the hook frame (looking up): quadratic control points, combs hang under them */
const HL: [P2, P2, P2, number][] = [[[470, 380], [280, 250], [-180, 170], 96], [[620, 330], [800, 230], [1260, 120], 88]];
const qp = (l: [P2, P2, P2, number], q: number): [number, number, number] => { const [a, m, b, w] = l; return [(1 - q) * (1 - q) * a[0] + 2 * q * (1 - q) * m[0] + q * q * b[0], (1 - q) * (1 - q) * a[1] + 2 * q * (1 - q) * m[1] + q * q * b[1], lerp(w, w * 0.4, q)]; };
const HCOMBS: [number, number, number][] = [[0, 0.38, 92], [0, 0.66, 66], [1, 0.42, 84], [1, 0.72, 54]].map(([li, q, s]) => { const [x, y, w] = qp(HL[li], q); return [x, y + w * 0.42, s] as [number, number, number]; });
function hkMid(k: C2, p: Pal) {
  // ground between the buttresses (shadowed litter, never black)
  const g = k.createLinearGradient(0, 1400, 0, 1900); g.addColorStop(0, pc(p, "#7e6648", "#151c30")); g.addColorStop(1, pc(p, "#8a7252", "#182036")); k.fillStyle = g; k.fillRect(-300, 1560, 1700, 360);
  // far buttress fins, trunk, the limbs, then the near fins
  fin(k, p, [380, 980], [-200, 1650], [420, 1660], 70, -1, 40);
  fin(k, p, [700, 1010], [1260, 1660], [680, 1670], 80, 1, 40);
  tualangTrunk(k, p, 540, 1690, 400, 250, -420, 7);
  for (const l of HL) limb(k, p, l[0], l[1], l[2], l[3], l[3] * 0.4);
  for (const l of HL) { k.strokeStyle = shade(p, 0.35); k.lineWidth = 10; k.beginPath(); for (let i = 0; i <= 16; i++) { const [x, y, w] = qp(l, i / 16); i ? k.lineTo(x, y + w * 0.4) : k.moveTo(x, y + w * 0.4); } k.stroke(); } // limb undersides
  limb(k, p, [540, 140], [520, -40], [600, -300], 90, 50); limb(k, p, [200, 220], [120, 120], [20, 140], 30, 10); limb(k, p, [900, 190], [980, 110], [1080, 130], 26, 8);
  for (let i = 0; i < 9; i++) crown(k, [-120, 60, 220, 900, 1080, 1220, 600, 420, 700][i], [20, 80, 60, 40, 10, -20, -150, -120, -90][i], 120 + 40 * hash(i), 300 + i, LEAF(p, i), 30);
  for (let i = 0; i < 40; i++) leafV(k, p, -200 + hash(i * 3.3) * 1500, -120 + hash(i * 1.7) * 240, 30 + 20 * hash(i), hash(i * 5) * TAU, 0.3, LEAFD(p, i));
  // the near-left buttress: a broad plank whose top runs out level (the ledge the chainsaw rests on), then drops to the ground
  { const gg = k.createLinearGradient(0, 1080, 0, 1800); gg.addColorStop(0, TB(p, 0)); gg.addColorStop(0.5, TB(p, 1)); gg.addColorStop(1, TB(p, 3));
    k.fillStyle = gg; k.beginPath(); k.moveTo(440, 1050); k.lineTo(170, 1082); k.quadraticCurveTo(100, 1300, -20, 1960); k.lineTo(470, 1960); k.closePath(); k.fill();
    k.fillStyle = TB(p, 3); k.beginPath(); k.moveTo(170, 1082); k.lineTo(214, 1100); k.quadraticCurveTo(160, 1350, 90, 1960); k.lineTo(-20, 1960); k.quadraticCurveTo(100, 1300, 170, 1082); k.fill(); // its thickness (shadow side)
    k.strokeStyle = pc(p, "rgba(70,56,40,0.3)", "rgba(0,0,0,0.3)"); k.lineWidth = 2; k.beginPath(); for (let i = 0; i < 10; i++) { const x0 = 200 + i * 26; k.moveTo(x0, 1100); k.quadraticCurveTo(x0 - 30, 1450, x0 - 60 - i * 6, 1790); } k.stroke(); // flutes
    k.strokeStyle = pc(p, "rgba(255,250,236,0.6)", "rgba(110,130,170,0.35)"); k.lineWidth = 4; k.beginPath(); k.moveTo(440, 1050); k.lineTo(170, 1082); k.stroke();
    if (lit(p)) { k.strokeStyle = p.ink; k.lineWidth = 2; k.beginPath(); k.moveTo(440, 1050); k.lineTo(170, 1082); k.quadraticCurveTo(100, 1300, 10, 1800); k.stroke(); } }
  fin(k, p, [650, 1110], [960, 1960], [600, 1960], 40, 1, 34);
  for (const [x, y, f] of NOTCHES) notch(k, p, x, y, 120, 40, f);
  // lichen + small moss tufts on the buttresses, fern tufts in the crooks
  for (let i = 0; i < 50; i++) { const x = 60 + hash(i * 3.1) * 900, y = 1200 + hash(i * 2.2) * 560; k.fillStyle = i % 3 ? pc(p, "rgba(250,250,240,0.5)", "rgba(110,130,160,0.2)") : pc(p, "rgba(150,170,110,0.55)", "rgba(40,70,60,0.3)"); k.beginPath(); k.arc(x, y, 3 + 7 * hash(i * 4), 0, TAU); k.fill(); }
  fernClump(k, 446, 1060, 90, 0, 7, LEAF(p, 1), 1.4, 5); fernClump(k, 700, 1110, 80, 0, 9, LEAF(p, 2), 1.4, 5);
  mushrooms(k, p, 330, 1080, 16, 4, 3); bracket(k, p, 360, 700, 40, 3, -1); bracket(k, p, 700, 560, 34, 3, 1);
}
function hkGround(k: C2, p: Pal) {
  const g = k.createLinearGradient(0, 1640, 0, 2020); g.addColorStop(0, pc(p, "rgba(138,112,80,0)", "rgba(22,30,50,0)")); g.addColorStop(0.25, pc(p, "#8a7050", "#182036")); g.addColorStop(1, pc(p, "#7a6244", "#141c32")); k.fillStyle = g; k.fillRect(-300, 1640, 1700, 380);
  litter(k, p, -300, 1400, 1700, 2010, 420, 51, 1.6);
  rootP(k, p, [[-200, 1790], [100, 1760], [300, 1776], [560, 1740]], 34, 10, 5); rootP(k, p, [[1300, 1820], [1000, 1790], [800, 1770]], 30, 9, 7);
}
function hkNear(k: C2, p: Pal) {
  for (let i = 0; i < 5; i++) fern(k, -80 + i * 60, 2040, 360 + 60 * hash(i), -Math.PI / 2 + 0.35 + i * 0.1, 0, LEAF(p, i), 3);
  for (let i = 0; i < 4; i++) fern(k, 1180 - i * 60, 2050, 330 + 60 * hash(i * 2), -Math.PI / 2 - 0.35 - i * 0.12, 0, LEAF(p, i + 1), 3);
}
/** THE LOOP FRAME: the tualang at dusk. Pure function of t (negative t safe). */
export function drawTualangHook(c: C2, p: Pal, L: LayerFn, t: number) {
  const ms = mist(Math.max(0, t)), g0 = gust(t), cr = cricketsOn(Math.max(0, t));
  L(0.35); cached(c, p, "h21_hk_far", -300, -300, 1700, 1900, 0.35, (k) => hkFar(k, p));
  if (DK(p)) glowDot(c, 220, 260, 600, 0.18, "255,160,110");
  clouds(c, p, t, 4, -100, 300, 3, 6, 0.22);
  birds(c, p, t, 4, 11, 180, 11, 9);
  { const q = fmod((t + 6) / 12, 1); hornbill(c, p, lerp(1250, -250, q), 360 + 40 * Math.sin(q * 5), 24, 0.5 + 0.5 * Math.sin(t * 5), -1); }
  fogBand(c, p, 1250, 120, (lit(p) ? 0.3 : 0.38) * (0.6 + ms), t, 3, -300, 1400);
  fogBand(c, p, 700, 160, (lit(p) ? 0.18 : 0.24) * (0.6 + ms), t * 0.7, 5, -300, 1400);
  L(0.85); for (let i = 0; i < 5; i++) hangVine(c, p, 60 + i * 230 + 30 * hash(i), -300, 700 + 260 * hash(i * 9), 0.6 * Math.sin(t * 0.5 + i) * (0.4 + g0), LEAFD(p, i), 90 + i);
  L(1); cached(c, p, "h21_hk_mid", -300, -420, 1700, 2200, 0.5, (k) => hkMid(k, p));
  // the high crown moves: leaf clusters at the limb tips sway, combs + bees
  for (let i = 0; i < 26; i++) { const x = -100 + hash(i * 7.1) * 1300, y = -40 + hash(i * 4.3) * 200, a = 0.3 * Math.sin(t * 0.9 + i) * (0.5 + g0); leafV(c, p, x, y, 40 + 20 * hash(i), a + hash(i) * TAU, 0.3, LEAF(p, i)); }
  HCOMBS.forEach(([x, y, s], i) => { beeComb(c, p, x, y, s, i); bees(c, p, t, x, y + s * 0.3, s * 1.3, 14, i * 7); });
  // notches: [empat] each catches the light in turn and sheds a trickle of old sawdust
  NOTCHES.forEach(([x, y], i) => {
    const gl = gs(t - (HE + 0.42 * i), 0.22); if (DK(p) && gl > 0.01) glowDot(c, x, y + 10, 120, 0.4 * gl, "255,200,140");
    for (let j = 0; j < 5; j++) { const q = fmod(t / (1.6 + 0.3 * hash(i * 5 + j)) + hash(i * 3 + j * 1.7), 1); c.globalAlpha = clamp((1 - q) * 2) * (0.5 + 0.5 * gl); c.fillStyle = pc(p, "#e0b880", "#5a5a6a"); c.fillRect(x - 30 + j * 14 + 6 * Math.sin(q * 6 + j), y + 22 + q * q * 160, 3, 3); c.globalAlpha = 1; }
  });
  { const k2 = t - HG; if (k2 > 0 && k2 < 1.6) { const q = k2 / 1.6; c.globalAlpha = clamp((1 - q) * 3); leafS(c, 600 + 20 * Math.sin(q * 8), 930 + q * q * 700, 14, q * 9, 4, pc(p, "#d8c8a8", "#3a4258")); c.globalAlpha = 1; } } // [gagal] a bark flake drops from the notch
  // chainsaw resting on the near buttress ledge; ants along the ledge; a cicada on the trunk
  groundShadow(c, p, SAW.x + 20, SAW.y + 22, 110, 10, 0.4);
  chainsaw(c, p, SAW.x, SAW.y, SAW.len, SAW.ang, t, 0, 1);
  if (DK(p)) glowDot(c, SAW.x - 15, SAW.y + 4, 22, 0.2 + 0.1 * Math.sin(t * 1.3), "255,210,160"); // a glint on the fuel cap
  antTrail(c, p, t, 18, (q) => [lerp(160, 430, q), 1076 + 2 * Math.sin(q * 12)], 2.4, 0.04, 3);
  antTrail(c, p, t, 12, (q) => [580 + 8 * Math.sin(q * 9), lerp(1500, 1100, q)], 2.2, 0.03, 9);
  cicada(c, p, 680, 720, 26, 0.1, cr * Math.pow(pos(Math.sin(t * 20)), 2));
  web(c, p, 410, 1180, 60, t, 0.7, 0.5);
  // falling leaves, fireflies + moths at dusk, gnats in the light
  for (let i = 0; i < 12; i++) fallLeaf(c, p, t, i, -50, 1130, -60, 1800, 6 + 3 * hash(i), 22 + 10 * hash(i * 2));
  fireflies(c, t, 10, 60, 1020, 1150, 1600, 21, 0.3 + 0.5 * cr, 10);
  for (let m = 0; m < 3; m++) { const a = t * (1.1 + 0.2 * m) + m * 2; moth(c, p, 760 + Math.cos(a) * 110, 1200 + Math.sin(a * 1.3) * 70, 4, 0.5 + 0.5 * Math.sin(t * 22 + m), Math.sin(a) * 0.6); }
  gnats(c, p, t, 300, 980, 70, 20, 5);
  fogBand(c, p, 1640, 100, (lit(p) ? 0.22 : 0.3) * (0.6 + ms), t * 1.2, 7, -300, 1400);
  L(1.15); cached(c, p, "h21_hk_gnd", -300, 1560, 1700, 460, 0.5, (k) => hkGround(k, p));
  fogBand(c, p, 1820, 90, (lit(p) ? 0.18 : 0.24) * (0.6 + ms), t * 0.6, 13, -300, 1400);
  L(1.4); cachedBlur(c, p, "h21_hk_near", -300, 1400, 1700, 640, 0.4, 4, (k) => hkNear(k, p));
  fg(c, p, L, () => { fern(c, -80, 1960, 420, -0.75 + 0.05 * Math.sin(t * 0.6), 0, p.fig, 4); hangVine(c, p, 1060, -300, 1000, 0.4 * Math.sin(t * 0.4), p.fig, 3, true); }, 9);
}
export function hookLights(t: number): Light[] {
  const gl = NOTCHES.reduce((m, _n, i) => m + gs(t - (HE + 0.42 * i), 0.22), 0);
  return [spot(-120, 640, 1300, 0.5, DUSK), spot(560, 950, 560, 0.42 + 0.05 * gl, DUSK), spot(540, 120, 900, 0.38, SUNRISE), spot(260, 1060, 320, 0.32, DUSK),
    spot(540, 1700, 1000, 0.3, DUSK), spot(900, 400, 600, 0.15, DUSK), spot(300, 1750, 700, 0.15, MOON)];
}
export const hookCam = (t: number): Cam => ({ z: HOOK_CAM0.z + move(t, 0, HK, 0, 0.025) + move(t, HK - 0.15, HB + 0.4, 0, 0.17), cx: HOOK_CAM0.cx + move(t, HK - 0.15, HB + 0.4, 0, 6), cy: HOOK_CAM0.cy + move(t, HK - 0.15, HB + 0.4, 0, -30), rot: 0 });
function hookShot(): Shot {
  return { name: "hook", a: HA, b: HB, dust: 0.3, draw: (c, p, _u, t, L) => drawTualangHook(c, p, L, t), lights: (_u, t) => hookLights(t), amb: () => HOOK_AMB, cam: (_u, t) => hookCam(t) };
}

// ================================================================== 2 TREE (5.34-10.94): a) wide: the tualang towering above the forest edge and the old road, a villager
// at its foot for scale (an extreme wide: he is tiny on purpose), a car passes; [meter] a measuring line climbs the trunk to "60 M".
// b) [seratus] close on the pale bark: growth rings open out from the centre, one by one (the 120 years).
const [TA, TB_] = SHOT_RANGE("tree"), T_ME = CUE("meter"), T_SE = snap(CUE("seratus"));
const TR = { x: 520, yb: 1310, top: 330 };
function trFar(k: C2, p: Pal) {
  skyGrad(k, p, -300, 1300, ["#c4ccc8", "#e2dcc8", "#ece2cc"], ["#0e1830", "#16223c", "#1c2846"]);
  // Gua Musang limestone hills: steep karst towers, far and pale
  for (let i = 0; i < 7; i++) { const x = -200 + i * 230 + 60 * hash(i), w = 160 + 120 * hash(i * 2), h = 260 + 260 * hash(i * 3); k.fillStyle = pc(p, i % 2 ? "#a8aca0" : "#9aa094", i % 2 ? "#18223a" : "#141e34");
    k.beginPath(); k.moveTo(x - w, 1100); k.quadraticCurveTo(x - w * 0.8, 1100 - h * 0.9, x - w * 0.3, 1100 - h); k.quadraticCurveTo(x + w * 0.2, 1100 - h * 1.05, x + w * 0.5, 1100 - h * 0.7); k.quadraticCurveTo(x + w * 0.9, 1100 - h * 0.4, x + w, 1100); k.fill();
    k.strokeStyle = pc(p, "rgba(80,80,70,0.3)", "rgba(0,0,0,0.25)"); k.lineWidth = 2; k.beginPath(); for (let j = 0; j < 6; j++) { const xx = x - w * 0.6 + j * w * 0.22; k.moveTo(xx, 1100 - h * 0.85 + 30 * hash(j + i)); k.lineTo(xx + 10, 1100 - h * 0.2); } k.stroke(); }
  const fc = lit(p) ? "220,220,206" : "50,64,94", g = k.createLinearGradient(0, 700, 0, 1150); g.addColorStop(0, `rgba(${fc},0)`); g.addColorStop(1, `rgba(${fc},0.6)`); k.fillStyle = g; k.fillRect(-300, 700, 1700, 460);
  crowns(k, -300, 1400, (x) => 1080 + 30 * Math.sin(x * 0.01), 70, 3, pc(p, "#7a8468", "#0a1426"));
}
function trMid(k: C2, p: Pal) {
  // forest edge canopy (two rows) and the emergent tualang: trunk, limbs, umbrella crown
  crowns(k, -300, 1400, (x) => 1170 + 40 * Math.sin(x * 0.013 + 1), 90, 7, pc(p, "#5e6e46", "#081224"));
  for (let i = 0; i < 16; i++) crown(k, -260 + i * 110 + 30 * hash(i), 1180 + 40 * hash(i * 3), 90 + 40 * hash(i * 2), 50 + i, LEAF(p, i), 22);
  tualangTrunk(k, p, TR.x, TR.yb, 120, 70, TR.top, 3);
  fin(k, p, [470, 1200], [380, 1314], [490, 1314], 8, -1, 8); fin(k, p, [570, 1210], [660, 1316], [550, 1316], 8, 1, 8);
  const L1: [P2, P2, P2, number][] = [[[520, 360], [380, 260], [190, 250], 40], [[520, 340], [640, 240], [870, 230], 38], [[520, 330], [500, 220], [420, 140], 30], [[520, 330], [560, 200], [680, 130], 30], [[460, 280], [330, 200], [240, 170], 16], [[620, 270], [760, 180], [840, 150], 16]];
  for (const [a, m, b, w] of L1) limb(k, p, a, m, b, w, w * 0.3);
  for (let i = 0; i < 22; i++) { const a = (i / 22) * Math.PI, x = 520 + Math.cos(a) * 360 * (0.7 + 0.3 * hash(i)), y = 200 - Math.sin(a) * 120 + 30 * hash(i * 2); crown(k, x, y, 70 + 30 * hash(i * 3), 90 + i, LEAF(p, i), 26); }
  for (let i = 0; i < 4; i++) beeComb(k, p, [250, 380, 690, 820][i], [262, 236, 222, 246][i], 26 + 6 * hash(i), i);
  // shrubs at the forest edge, banana clumps, the road shoulder
  for (let i = 0; i < 30; i++) { const x = -260 + hash(i * 4.4) * 1600, y = 1300 + 30 * hash(i * 2); k.fillStyle = LEAFD(p, i); k.beginPath(); k.ellipse(x, y, 50 + 50 * hash(i), 30 + 30 * hash(i * 3), 0, 0, TAU); k.fill(); }
  // the old road: shoulder, asphalt band, edge + centre lines, potholes, a km post, poles
  k.fillStyle = pc(p, "#a49a72", "#0e1424"); k.beginPath(); k.moveTo(-300, 1330); k.quadraticCurveTo(540, 1300, 1400, 1350); k.lineTo(1400, 2000); k.lineTo(-300, 2000); k.closePath(); k.fill();
  k.fillStyle = pc(p, "#6e6a62", "#121826"); k.beginPath(); k.moveTo(-300, 1430); k.quadraticCurveTo(540, 1390, 1400, 1450); k.lineTo(1400, 1640); k.quadraticCurveTo(540, 1580, -300, 1630); k.closePath(); k.fill();
  k.strokeStyle = pc(p, "rgba(246,242,226,0.8)", "rgba(110,130,170,0.4)"); k.lineWidth = 4; k.beginPath(); k.moveTo(-300, 1442); k.quadraticCurveTo(540, 1402, 1400, 1462); k.moveTo(-300, 1618); k.quadraticCurveTo(540, 1568, 1400, 1628); k.stroke();
  k.strokeStyle = pc(p, "rgba(240,200,60,0.85)", "rgba(110,110,90,0.4)"); k.lineWidth = 5; k.setLineDash([46, 40]); k.beginPath(); k.moveTo(-300, 1530); k.quadraticCurveTo(540, 1486, 1400, 1546); k.stroke(); k.setLineDash([]);
  for (let i = 0; i < 9; i++) { k.fillStyle = pc(p, "rgba(40,36,30,0.35)", "rgba(0,0,0,0.3)"); k.beginPath(); k.ellipse(-200 + hash(i * 3.7) * 1500, 1460 + hash(i * 2.3) * 140, 20 + 30 * hash(i), 5 + 5 * hash(i * 2), 0, 0, TAU); k.fill(); }
  k.fillStyle = pc(p, "#f2eee4", "#22304a"); k.fillRect(820, 1360, 14, 40); k.fillStyle = pc(p, "#e8c030", "#2a2a30"); k.fillRect(820, 1360, 14, 12); // km post (blank)
  for (let i = 0; i < 4; i++) { const x = -100 + i * 420; k.strokeStyle = pc(p, "#5a5448", "#060b16"); k.lineWidth = 8; k.beginPath(); k.moveTo(x, 1350); k.lineTo(x + 4, 1010); k.moveTo(x - 30, 1030); k.lineTo(x + 34, 1030); k.stroke(); }
  k.strokeStyle = pc(p, "rgba(40,36,30,0.6)", "rgba(0,0,0,0.5)"); k.lineWidth = 1.5; k.beginPath(); for (let i = 0; i < 3; i++) for (const dx of [-28, 32]) { const x0 = -100 + i * 420 + dx, x1 = x0 + 420; k.moveTo(x0, 1030); k.quadraticCurveTo((x0 + x1) / 2, 1080, x1, 1030); } k.stroke(); // wires
  for (let i = 0; i < 60; i++) lalang(k, -260 + hash(i * 5.7) * 1620, 1338 + 50 * hash(i), 18 + 18 * hash(i * 2), (hash(i * 3) - 0.5) * 0.5, i + 40, pc(p, "#7a8448", "#0a1626"), 1.4);
  pebbles(k, p, -300, 1400, 1650, 1950, 120, 7, 1.4);
}
/** bark close-up + growth rings opening (q 0..1) */
function barkStatic(k: C2, p: Pal) {
  k.fillStyle = TB(p, 0); k.fillRect(-300, -300, 1700, 2500);
  for (let i = 0; i < 220; i++) { const x = -300 + hash(i * 2.3) * 1700, y = -300 + hash(i * 4.1) * 2500, r = 30 + 110 * hash(i * 1.9);
    k.fillStyle = i % 3 ? pc(p, "rgba(255,252,240,0.16)", "rgba(110,130,170,0.08)") : pc(p, "rgba(120,104,80,0.12)", "rgba(0,0,0,0.12)"); k.beginPath(); k.ellipse(x, y, r, r * 0.22, (hash(i) - 0.5) * 0.3, 0, TAU); k.fill(); } // flat mottling (flakes)
  k.strokeStyle = pc(p, "rgba(70,56,40,0.35)", "rgba(0,0,0,0.3)"); k.lineWidth = 3; k.beginPath(); for (let i = 0; i < 300; i++) { const x = -300 + hash(i * 5.1) * 1700, y = -300 + hash(i * 6.3) * 2500, l = 10 + 30 * hash(i * 1.7); k.moveTo(x - l, y); k.lineTo(x + l, y + 2); } k.stroke();
  for (let i = 0; i < 40; i++) { const x = -300 + hash(i * 8.1) * 1700, y = -300 + hash(i * 9.3) * 2500, R = 20 + 40 * hash(i * 2.2);
    for (let j = 0; j < 26; j++) { const a = hash(i * 7 + j * 1.3) * TAU, r = R * Math.sqrt(hash(i * 3 + j * 2.9)); k.fillStyle = pc(p, i % 2 ? "rgba(176,190,150,0.55)" : "rgba(250,250,236,0.6)", "rgba(90,110,140,0.18)"); k.beginPath(); k.ellipse(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.7, 3 + 5 * hash(j + i), 2 + 3 * hash(j * 2 + i), a, 0, TAU); k.fill(); } } // crusty lichen
  const g = k.createLinearGradient(-300, 0, 1400, 0); g.addColorStop(0, pc(p, "rgba(255,250,235,0.2)", "rgba(120,140,180,0.1)")); g.addColorStop(1, shade(p, 0.35)); k.fillStyle = g; k.fillRect(-300, -300, 1700, 2500);
  for (let i = 0; i < 260; i++) { const a = hash(i * 3.3), x = -300 + a * a * 500, y = 1300 + hash(i * 1.9) * 900; k.fillStyle = i % 2 ? MOSS(p) : pc(p, "#7e8a44", "#0c1824"); k.beginPath(); k.arc(x, y, 3 + 5 * hash(i * 2), 0, TAU); k.fill(); } // moss cushion (tufts)
}
function drawTree(c: C2, p: Pal, _u: number, t: number, L: LayerFn) {
  const g0 = gust(t), ms = mist(t);
  if (t >= T_SE) { // ---- bark close-up + rings
    L(1); cached(c, p, "h21_bark", -300, -300, 1700, 2500, 0.5, (k) => barkStatic(k, p));
    const q = move(t, T_SE - 0.05, T_SE + 0.95, 0, 1), cx = 540, cy = 980, N = 44;
    c.save(); c.globalAlpha = 0.5 * q; c.fillStyle = pc(p, "#d8a868", "#3a3448"); c.beginPath(); c.arc(cx, cy, 480 * Math.max(0.05, q), 0, TAU); c.fill(); c.restore();
    c.lineWidth = 3.2;
    for (let i = 1; i <= N; i++) { const f = i / N, a = clamp((q - f * 0.92) / 0.08); if (a <= 0) continue; const r = 470 * Math.pow(f, 0.85);
      c.strokeStyle = pc(p, `rgba(84,48,20,${0.85 * a})`, `rgba(170,170,210,${0.45 * a})`); c.beginPath();
      for (let j = 0; j <= 48; j++) { const an = (j / 48) * TAU, rr = r * (1 + 0.035 * Math.sin(an * 3 + i) + 0.02 * Math.sin(an * 7 + i * 0.5)); j ? c.lineTo(cx + Math.cos(an) * rr, cy + Math.sin(an) * rr * 0.96) : c.moveTo(cx + Math.cos(an) * rr, cy + Math.sin(an) * rr * 0.96); } c.stroke(); }
    if (DK(p)) glowDot(c, cx, cy, 200 * q, 0.2 * q, "255,210,150");
    // living: ants, cicada, a beetle, a web with dew, drips, a vine edge, gnats, specks
    antTrail(c, p, t, 26, (s) => [lerp(-40, 1120, s), 1500 + 80 * Math.sin(s * 5)], 3.2, 0.03, 4);
    antTrail(c, p, t, 16, (s) => [180 + 30 * Math.sin(s * 7), lerp(1900, 300, s)], 3, 0.025, 8);
    cicada(c, p, 860, 520, 46, 0.2, Math.pow(pos(Math.sin(t * 18)), 2));
    { const bq = fmod(t * 0.05, 1); c.fillStyle = pc(p, "#2a1e14", "#04060c"); c.beginPath(); c.ellipse(lerp(700, 640, bq), lerp(1300, 1180, bq), 12, 18, -0.3, 0, TAU); c.fill(); }
    web(c, p, 980, 1700, 110, t, 0.8, 0.8);
    for (let i = 0; i < 4; i++) J19.drip(c, p, 120 + i * 260, 60 + 80 * hash(i), 1880, t, 2.4 + 0.5 * i, i * 0.31);
    gnats(c, p, t, 400, 640, 80, 22, 7);
    fogBand(c, p, 1500, 160, (lit(p) ? 0.12 : 0.18) * (0.6 + ms), t, 9, -300, 1400);
    fg(c, p, L, () => { hangVine(c, p, 40, -300, 1500, 0.4 * Math.sin(t * 0.5) * (0.5 + g0), p.fig, 5, true); }, 8);
    return;
  }
  // ---- the wide
  L(0.35); cached(c, p, "h21_tr_far", -300, -300, 1700, 1600, 0.4, (k) => trFar(k, p));
  clouds(c, p, t, 5, -100, 500, 11, 10, 0.3);
  birds(c, p, t, 5, 21, 380, 9, 8);
  fogBand(c, p, 1140, 120, (lit(p) ? 0.3 : 0.36) * (0.6 + ms), t, 21, -300, 1400);
  L(1); cached(c, p, "h21_tr_mid", -300, -100, 1700, 2100, 0.5, (k) => trMid(k, p));
  for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI, x = 520 + Math.cos(a) * 330 * (0.7 + 0.3 * hash(i * 1.3)), y = 160 - Math.sin(a) * 110; leafV(c, p, x, y, 30, 0.4 * Math.sin(t * 0.8 + i) * (0.5 + g0) + hash(i) * TAU, 0.3, LEAF(p, i + 1)); } // crown edge sways
  for (let i = 0; i < 4; i++) bees(c, p, t, [250, 380, 690, 820][i], [272, 246, 232, 256][i], 34, 8, i * 5);
  { const q = fmod((t + 2) / 9, 1); hornbill(c, p, lerp(-150, 1250, q), 420 + 30 * Math.sin(q * 6), 16, 0.5 + 0.5 * Math.sin(t * 5), 1); }
  // traffic on the old road + the villager at the foot of the tree (scale), looking up
  { const q = fmod((t - TA) / 4.6 + 0.15, 1); kereta(c, p, lerp(1350, -300, q), 1560 - 30 * Math.sin(q * Math.PI) * 0.4, 230, pc(p, "#c8c4b8", "#1c2438"), { t, dir: -1, dusty: 0.4 }); }
  { const q = fmod((t - TA) / 6.5 + 0.7, 1); lorry(c, p, lerp(-300, 1400, q), 1480 - 10 * Math.sin(q * Math.PI), 22, 1, 0.8); }
  penduduk(c, p, 600, 1318, 110, p.fig, { dir: -1, head: -0.35, look: -0.1, idle: { t, seed: 31, amount: 0.4 } }, { t, seed: plainSeed(31), old: true });
  for (let i = 0; i < 30; i++) lalang(c, -240 + i * 56 + 20 * hash(i), 1342, 18 + 16 * hash(i), 0.3 * Math.sin(t * 1.2 + i * 0.7) * (0.5 + g0), 300 + i, pc(p, "#7a8448", "#0a1626"), 1.4);
  for (let i = 0; i < 8; i++) fallLeaf(c, p, t, i + 40, 300, 760, 160, 1320, 7, 12);
  for (let i = 0; i < 3; i++) { const a = t * 0.9 + i * 2, x = 200 + 80 * i + 50 * Math.sin(a), y = 1290 + 30 * Math.sin(a * 1.3 + i); butterfly(c, p, x, y, 8, Math.sin(t * 11 + i), 0.3 * Math.sin(a), ["#e8c040", "#f2f0e4", "#d86a30"][i]); }
  // [meter] the measuring line climbs the trunk: ticks every 10 m, "60 M" at the top
  const mq = move(t, T_ME - 0.1, T_ME + 1.3, 0, 1);
  if (mq > 0) { const x = 690, y0 = TR.yb, y1 = 150, yy = lerp(y0, y1, mq);
    c.strokeStyle = pc(p, "#c4121a", "#e04a40"); c.lineWidth = 4; c.beginPath(); c.moveTo(x, y0); c.lineTo(x, yy); c.moveTo(x - 18, y0); c.lineTo(x + 18, y0); c.stroke();
    for (let i = 1; i <= 6; i++) { const ty = lerp(y0, y1, i / 6); if (ty < yy - 1) continue; c.beginPath(); c.moveTo(x - 12, ty); c.lineTo(x + 12, ty); c.stroke(); }
    c.fillStyle = pc(p, "#c4121a", "#e04a40"); poly(c, [[x, yy - 4], [x - 12, yy + 18], [x + 12, yy + 18]]); c.fill();
    const tq = clamp((mq - 0.85) / 0.15); if (tq > 0) { c.globalAlpha = tq; txt(c, "60 M", x + 28, 700, 66, pc(p, "#c4121a", "#ff6a5a"), 900, "left"); c.globalAlpha = 1; if (DK(p)) glowDot(c, x + 100, 700, 130, 0.25 * tq, "255,120,100"); }
    if (DK(p)) glowDot(c, x, yy, 40, 0.5, "255,120,100"); }
  fogBand(c, p, 1340, 70, (lit(p) ? 0.2 : 0.26) * (0.6 + ms), t * 1.4, 23, -300, 1400);
  L(1.35); fg(c, p, L, () => { for (let i = 0; i < 3; i++) lalang(c, -40 + i * 40, 2000, 380, 0.08 * Math.sin(t * 0.9 + i), 900 + i, p.fig, 6); for (let i = 0; i < 3; i++) lalang(c, 1080 + i * 40, 2000, 340, 0.08 * Math.sin(t + i), 950 + i, p.fig, 6); }, 8);
}
const treeLights = (_u: number, t: number): Light[] => t >= T_SE
  ? [spot(200, 300, 1300, 0.42, NOON), spot(540, 980, 620, 0.2 + 0.15 * move(t, T_SE, T_SE + 1.2, 0, 1), WARM), spot(900, 1600, 900, 0.22, DAWN)]
  : [spot(200, 100, 1500, 0.6, NOON), spot(540, 300, 700, 0.35, WARM), spot(540, 1500, 1200, 0.4, NOON), spot(520, 900, 500, 0.25, WARM), spot(690, 600, 500, 0.18 * move(t, T_ME, T_ME + 1, 0, 1), WARM)];
const treeCam = cutsCam([{ a: TA, z0: 1.07, z1: 1.1, cx0: 540, cy0: 980, cx1: 545, cy1: 950 }, { a: T_SE, z0: 1.06, z1: 1.14, cx0: 540, cy0: 980, cx1: 540, cy1: 990 }], TB_);

// ================================================================== 3 ROAD (10.94-16.02): the cleared LTU alignment, one-point perspective down a corridor of red earth,
// survey pegs with red-white tape, an excavator digging, the tualang standing right in the middle of the line. b) [lebuh] higher + closer:
// the machines parked around it, days passing (the shadow sweeps, the light rises and falls, clouds race); [tegak] it still stands.
const [RA, RB] = SHOT_RANGE("road"), R_LE = snap(CUE("lebuh")), R_TE = CUE("tegak");
const VP = { x: 540, y: 820, f: 760, eye: 6 };
const prj = (X: number, Z: number, Y = 0): P2 => [VP.x + (VP.f * X) / Z, VP.y + (VP.f * (VP.eye - Y)) / Z];
const RT = { Z: 60 };
function rdFar(k: C2, p: Pal) {
  skyGrad(k, p, -300, 1000, ["#bccac8", "#dcdccc", "#e8e0cc"], ["#0e1a32", "#16223e", "#1a2846"]);
  for (let i = 0; i < 5; i++) { const x = -100 + i * 320, w = 200, h = 200 + 160 * hash(i * 3); k.fillStyle = pc(p, "#a8aca0", "#16203a"); k.beginPath(); k.moveTo(x - w, 860); k.quadraticCurveTo(x - w * 0.5, 860 - h, x, 860 - h * 0.95); k.quadraticCurveTo(x + w * 0.6, 860 - h * 0.8, x + w, 860); k.fill(); }
}
function rdMid(k: C2, p: Pal) {
  // ground: red earth plane, terraced cut banks at X = +-20, forest walls beyond; ruts converging to the VP
  const gnd = k.createLinearGradient(0, VP.y, 0, 2000); gnd.addColorStop(0, EARTH(p, 2)); gnd.addColorStop(1, EARTH(p, 1)); k.fillStyle = gnd; k.fillRect(-300, VP.y + 40, 1700, 1300);
  for (const s of [-1, 1]) {
    const bank = [prj(s * 20, 4), prj(s * 20, 140), prj(s * 22, 140, 5), prj(s * 22, 4, 5)]; poly(k, bank); k.fillStyle = EARTH(p, 3); k.fill();
    const top = [prj(s * 22, 4, 5), prj(s * 22, 140, 5), prj(s * 26, 140, 5), prj(s * 26, 4, 5)]; poly(k, top); k.fillStyle = EARTH(p, 0); k.fill();
    k.strokeStyle = pc(p, "rgba(80,40,20,0.35)", "rgba(0,0,0,0.3)"); k.lineWidth = 2; k.beginPath(); for (let i = 0; i < 40; i++) { const Z = 4 + Math.pow(i / 40, 2) * 130, a = prj(s * 20, Z), b = prj(s * 22, Z, 5); k.moveTo(a[0], a[1]); k.lineTo(b[0], b[1]); } k.stroke(); // erosion gullies
    // forest wall: trunks + canopy rising from the bank top
    for (let i = 0; i < 40; i++) { const Z = 6 + Math.pow(hash(i * 3.3 + s), 1.4) * 120, X = s * (26 + 10 * hash(i * 1.7)), b = prj(X, Z, 5), tp = prj(X, Z, 5 + 20 + 14 * hash(i)), w = Math.max(3, (VP.f * 0.8) / Z);
      trunk(k, p, b[0], b[1], w, tp[1], 200 + i, BARK(p, i), 0, Z < 20); crown(k, tp[0], tp[1], Math.max(14, (VP.f * 6) / Z), 300 + i, LEAF(p, i), 18); }
  }
  for (let r = 0; r < 4; r++) { const X = (r - 1.5) * 4.4; tyreTracks(k, p, [prj(X, 3), prj(X * 0.8, 20), prj(X * 0.4, 58)], 26, 0.06); }
  for (let i = 0; i < 18; i++) { const a = prj((hash(i * 2.7) - 0.5) * 30, 5 + 40 * hash(i * 3.1)); if (i > 5) continue; const rx = 24 + 50 * hash(i), ry = 4 + 6 * hash(i * 2); k.fillStyle = pc(p, "#8e5a3a", "#120c16"); k.beginPath(); k.ellipse(a[0], a[1] + 2, rx + 6, ry + 3, 0, 0, TAU); k.fill(); k.fillStyle = pc(p, "rgba(184,196,196,0.7)", "rgba(60,80,120,0.4)"); k.beginPath(); k.ellipse(a[0], a[1], rx, ry, 0, 0, TAU); k.fill(); } // puddles (sky)
  pebbles(k, p, -300, 1400, 1000, 1950, 90, 13, 1.4);
  // the tualang right on the line
  const b = prj(0, RT.Z), tp = prj(0, RT.Z, 46), w = (VP.f * 2.6) / RT.Z;
  for (const [s, k2] of [[-1, 1], [1, 0.9]] as P2[]) fin(k, p, [b[0] + s * w * 0.4, b[1] - w * 1.6 * k2], [b[0] + s * w * 2.2 * k2, b[1] + 4], [b[0], b[1] + 4], 6, s, 4);
  tualangTrunk(k, p, b[0], b[1] + 4, w, w * 0.6, tp[1], 11);
  for (const [a, m, e, ww] of [[[0, 44], [-8, 52], [-17, 54], 1.2], [[0, 44], [9, 52], [18, 53], 1.2], [[0, 46], [-2, 54], [-6, 60], 0.9], [[0, 46], [3, 55], [8, 59], 0.9]] as [P2, P2, P2, number][])
    limb(k, p, prj(a[0], RT.Z, a[1]), prj(m[0], RT.Z, m[1]), prj(e[0], RT.Z, e[1]), (VP.f * ww) / RT.Z, (VP.f * ww * 0.3) / RT.Z);
  for (let i = 0; i < 18; i++) { const an = (i / 18) * Math.PI, X = Math.cos(an) * 18 * (0.7 + 0.3 * hash(i)), Y = 54 + Math.sin(an) * 7, q = prj(X, RT.Z, Y); crown(k, q[0], q[1], 40 + 20 * hash(i * 3), 400 + i, LEAF(p, i), 22); }
}
/** a survey peg (wooden stake, painted top) with a red-white tape, at ground (X, Z) */
function peg(c: C2, p: Pal, X: number, Z: number, t: number, i: number) {
  const b = prj(X, Z), s = VP.f / Z, h = 1.0 * s; c.fillStyle = pc(p, "#c8a070", "#2a2a36"); c.fillRect(b[0] - 0.04 * s, b[1] - h, 0.08 * s, h); c.fillStyle = pc(p, "#d83a2a", "#3a2030"); c.fillRect(b[0] - 0.045 * s, b[1] - h, 0.09 * s, 0.12 * s);
  ribbonRW(c, p, b[0], b[1] - h * 0.9, Math.max(0.15, s / 80), t, i, 0.8);
}
type RdState = { work: boolean; tl: number };
function drawRoad(c: C2, p: Pal, _u: number, t: number, L: LayerFn) {
  const st: RdState = { work: t < R_LE, tl: Math.max(0, t - R_LE) }, ms = mist(t), g0 = gust(t);
  const day = st.tl / 1.25, ph = fmod(day, 1), sun = Math.sin(ph * Math.PI);
  L(0.3); cached(c, p, "h21_rd_far", -300, -300, 1700, 1300, 0.4, (k) => rdFar(k, p));
  clouds(c, p, t, 6, -100, 420, 31, st.work ? 10 : 10 + 260 * clamp(st.tl * 2), 0.3);
  birds(c, p, t, 4, 37, 300, 8, 8);
  L(1); cached(c, p, "h21_rd_mid", -300, -400, 1700, 2400, 0.5, (k) => rdMid(k, p));
  // the tree's shadow: steady by day (work), sweeping with the time-lapse after [lebuh]
  { const b = prj(0, RT.Z); const ang = st.work ? 2.2 : lerp(2.6, 0.55, ph), len = st.work ? 520 : 380 + 300 * (1 - sun), a = st.work ? 0.3 : 0.38 * sun;
    c.save(); c.translate(b[0], b[1] + 4); c.scale(1, 0.32); c.rotate(-ang + Math.PI / 2); c.fillStyle = shade(p, a); c.beginPath(); c.moveTo(-14, 0); c.lineTo(-30, len); c.quadraticCurveTo(0, len * 1.18, 30, len); c.lineTo(14, 0); c.closePath(); c.fill(); c.restore(); }
  for (let i = 0; i < 14; i++) { const an = (i / 14) * Math.PI, q = prj(Math.cos(an) * 17, RT.Z, 54 + Math.sin(an) * 6); leafV(c, p, q[0], q[1], 22, 0.4 * Math.sin(t * 0.8 + i) * (0.5 + g0) + hash(i) * TAU, 0.3, LEAF(p, i)); }
  for (let i = 0; i < 3; i++) { const q = prj([-10, 6, 14][i], RT.Z, [51, 52, 50][i]); beeComb(c, p, q[0], q[1], 14, i); bees(c, p, t, q[0], q[1] + 5, 18, 6, i * 3); }
  // pegs along the centre line + both edges of the alignment (tape flutters)
  const pegs: P2[] = []; for (const Z of [9, 13, 19, 27, 38, 50]) { pegs.push([-9, Z], [9, Z]); if (Z < 45) pegs.push([0.6, Z]); }
  pegs.sort((a, b) => b[1] - a[1]).forEach(([X, Z], i) => peg(c, p, X, Z, t, i));
  // machines: working (excavator digging, lorry waiting) or parked round the tree (time-lapse)
  if (st.work) {
    const dg = Math.sin(t * 1.1), b = prj(-7.5, 15), s = VP.f / 15;
    lorry(c, p, prj(9, 30)[0], prj(9, 30)[1], VP.f / 30, -1, 1);
    excavator(c, p, b[0], b[1], s, { dir: 1, boom: 0.55 + 0.25 * dg, arm: -1.6 - 0.5 * dg, bucket: -0.9 - 0.6 * dg, t });
    for (let i = 0; i < 5; i++) { const q = fmod(t / 1.8 + i / 5, 1); puff(c, p, b[0] + 6.5 * s + 60 * q, b[1] - 20 - 90 * q, 30 + 60 * q, 0.2 * (1 - q), "210,150,110", "70,60,80"); } // dust off the bucket
    for (let i = 0; i < 3; i++) { const q = fmod(t / 2.2 + i / 3, 1); puff(c, p, b[0] - 1.6 * s + 10 * Math.sin(q * 4), b[1] - 3 * s - 120 * q, 14 + 30 * q, 0.22 * (1 - q), "150,140,130", "60,64,80"); } // exhaust
    for (let i = 0; i < 12; i++) { const q = fmod(t / 1.4 + hash(i), 1); c.fillStyle = EARTH(p, i); c.fillRect(b[0] + 7 * s + 40 * Math.sin(i), b[1] - 2.5 * s + q * q * 2.4 * s, 5, 5); } // clods falling
  } else {
    const ex = prj(-6, 42), dz = prj(6, 46), lr = prj(-10, 54);
    lorry(c, p, lr[0], lr[1], VP.f / 54, 1, 0.6); excavator(c, p, ex[0], ex[1], VP.f / 42, { dir: 1, boom: 0.15, arm: -2.6, bucket: -0.2, t }); dozer(c, p, dz[0], dz[1], VP.f / 46, -1);
    const sw = shade(p, 0.25 * sun); c.fillStyle = sw; for (const [q, s] of [[ex, VP.f / 42], [dz, VP.f / 46], [lr, VP.f / 54]] as [P2, number][]) { c.beginPath(); c.ellipse(q[0] + (ph - 0.5) * 4 * s, q[1] + 2, 4 * s, 0.5 * s, 0, 0, TAU); c.fill(); }
    if (DK(p)) { const night = 1 - sun; glowDot(c, ex[0] + 0.8 * VP.f / 42, ex[1] - 3 * VP.f / 42, 30, 0.5 * night, "255,200,120"); } // a site lamp in the "nights"
  }
  // living: tape flutters (pegs), a hornbill crosses, dust devils, puddle glints, a dragonfly, lalang at the bank top
  for (let i = 0; i < 2; i++) { const q = fmod(t / 4 + i * 0.5, 1), a = prj(lerp(-14, 14, q), 14 + 10 * i); puff(c, p, a[0], a[1] - 40, 60, 0.12 * Math.sin(q * Math.PI), "220,170,130", "60,50,70"); }
  for (let i = 0; i < 6; i++) { const a = prj((hash(i * 2.7) - 0.5) * 30, 5 + 40 * hash(i * 3.1)); if (DK(p)) glowDot(c, a[0] + 10 * Math.sin(t + i), a[1], 30, 0.12, "180,200,240"); }
  { const a = t * 1.3, x = 700 + 120 * Math.sin(a * 0.7), y = 1200 + 60 * Math.sin(a * 1.1); c.strokeStyle = pc(p, "#2a3a5a", "#2a3450"); c.lineWidth = 2; c.beginPath(); c.moveTo(x - 14, y); c.lineTo(x + 14, y); c.moveTo(x, y - 8 * Math.sin(t * 30)); c.lineTo(x, y + 8 * Math.sin(t * 30)); c.stroke(); }
  for (let i = 0; i < 20; i++) { const a = prj(-21 + (i % 2) * 42, 6 + i * 3); lalang(c, a[0], a[1] - (VP.f * 5) / (6 + i * 3), Math.max(6, 300 / (6 + i * 3)), 0.3 * Math.sin(t * 1.4 + i) * (0.5 + g0), 700 + i, pc(p, "#8a8a50", "#0a1626"), 1.4); }
  fogBand(c, p, 880, 120, (lit(p) ? 0.25 : 0.32) * (0.6 + ms), t, 31, -300, 1400);
  fogBand(c, p, 1500, 80, (lit(p) ? 0.08 : 0.14), t * 1.6, 33, -300, 1400);
  L(1.4); fg(c, p, L, () => { for (let i = 0; i < 4; i++) lalang(c, -30 + i * 30, 2000, 420, 0.08 * Math.sin(t * 0.9 + i), 800 + i, p.fig, 6); }, 9);
}
const roadLights = (_u: number, t: number): Light[] => {
  if (t < R_LE) return [spot(200, 200, 1600, 0.6, NOON), spot(540, 1500, 1300, 0.45, NOON), spot(540, 600, 600, 0.3, WARM), spot(220, 1250, 500, 0.2, WARM)];
  const ph = fmod((t - R_LE) / 1.25, 1), sun = Math.sin(ph * Math.PI), sx = lerp(-200, 1300, ph);
  return [spot(sx, 200, 1500, 0.2 + 0.45 * sun, ph < 0.2 || ph > 0.8 ? DUSK : NOON), spot(540, 1400, 1300, 0.15 + 0.35 * sun, NOON), spot(540, 700, 500, 0.15 + 0.2 * sun, WARM), spot(540, 700, 1100, 0.12 * (1 - sun), MOON)];
};
const roadAmb = (_u: number, t: number) => (t < R_LE ? 0.5 : 0.3 + 0.2 * Math.sin(fmod((t - R_LE) / 1.25, 1) * Math.PI));
const roadCam = cutsCam([{ a: RA - 0.6, z0: 1.06, z1: 1.13, cx0: 540, cy0: 1000, cx1: 540, cy1: 980 }, { a: R_LE, z0: 1.3, z1: 1.42, cx0: 540, cy0: 760, cx1: 540, cy1: 740 }], RB);

// ================================================================== 4 BELIEF (16.02-21.81): a) dusk at a roadside stall: villagers look across the road at the tree;
// b) [berpenunggu] under the tree at dusk: a worker sits on a root, hard hat beside him, uneasy, breathing (breathPhase); c) [demam] the
// claim (amber "dakwaan" grade): at night in the workers' quarters he sits wrapped in a sarong, a thermometer + medicine on a low table.
const [BA, BB] = SHOT_RANGE("belief"), B_PE = snap(CUE("berpenunggu")), B_DE = snap(CUE("demam"));
function stallStatic(k: C2, p: Pal) {
  skyGrad(k, p, -300, 1300, ["#c8a080", "#e4b890", "#dcc4a4"], ["#141a34", "#28223e", "#20263e"]);
  crowns(k, -300, 1400, (x) => 1050 + 40 * Math.sin(x * 0.01), 80, 13, pc(p, "#5a5a40", "#070c18"));
  // the tualang across the road (trunk out of the top of frame), forest edge
  fin(k, p, [760, 1060], [660, 1190], [790, 1190], 10, -1, 10); fin(k, p, [860, 1070], [960, 1196], [840, 1196], 10, 1, 10);
  tualangTrunk(k, p, 810, 1196, 150, 110, -320, 21);
  limb(k, p, [800, 60], [640, -40], [420, -100], 40, 14); limb(k, p, [820, 20], [980, -80], [1200, -120], 36, 12);
  for (let i = 0; i < 12; i++) { const x = -260 + hash(i * 4.4) * 1600; k.fillStyle = LEAFD(p, i); k.beginPath(); k.ellipse(x, 1190, 70 + 50 * hash(i), 40, 0, 0, TAU); k.fill(); }
  // road
  k.fillStyle = pc(p, "#6a665e", "#111724"); k.fillRect(-300, 1220, 1700, 170); k.fillStyle = pc(p, "#a09668", "#0e1424"); k.fillRect(-300, 1200, 1700, 22); k.fillRect(-300, 1390, 1700, 610);
  k.strokeStyle = pc(p, "rgba(240,200,60,0.8)", "rgba(110,110,90,0.35)"); k.lineWidth = 5; k.setLineDash([50, 40]); k.beginPath(); k.moveTo(-300, 1304); k.lineTo(1400, 1304); k.stroke(); k.setLineDash([]);
  pebbles(k, p, -300, 1400, 1400, 1960, 90, 17, 1.4);
  for (let i = 0; i < 50; i++) lalang(k, -260 + hash(i * 5.7) * 1620, 1396 + 6 * hash(i), 16 + 16 * hash(i * 2), (hash(i * 3) - 0.5) * 0.5, i + 80, pc(p, "#7a8448", "#0a1626"), 1.4);
  // the stall (gerai): posts, sloping zinc roof, plank counter, jars, tray, hanging bananas hook, a bench
  k.fillStyle = pc(p, "#5a4630", "#0a0e18"); k.fillRect(-30, 880, 520, 520); // back wall (dim)
  k.strokeStyle = pc(p, "rgba(30,20,10,0.5)", "rgba(0,0,0,0.4)"); k.lineWidth = 2; k.beginPath(); for (let x = -30; x < 490; x += 40) { k.moveTo(x, 880); k.lineTo(x, 1400); } k.stroke();
  k.fillStyle = pc(p, "#e8e0cc", "#1c2438"); k.fillRect(30, 960, 70, 90); txt(k, "2026", 65, 990, 16, pc(p, "#b4141a", "#3a2a3a"), 900); k.fillStyle = pc(p, "rgba(30,20,10,0.4)", "rgba(0,0,0,0.3)"); for (let i = 0; i < 4; i++) k.fillRect(38, 1006 + i * 10, 54, 3); // calendar
  for (const x of [0, 470]) { k.fillStyle = pc(p, "#6e5436", "#0a0e18"); k.fillRect(x - 12, 860, 24, 700); }
  k.fillStyle = pc(p, "#9a9a92", "#1a2234"); poly(k, [[-80, 820], [560, 868], [560, 900], [-80, 862]]); k.fill();
  k.strokeStyle = pc(p, "rgba(40,40,40,0.4)", "rgba(0,0,0,0.4)"); k.lineWidth = 2; k.beginPath(); for (let x = -80; x < 560; x += 22) { k.moveTo(x, 822 + (x + 80) * 0.075); k.lineTo(x, 862 + (x + 80) * 0.075); } k.stroke();
  k.fillStyle = pc(p, "rgba(110,60,30,0.4)", "rgba(0,0,0,0.3)"); for (let i = 0; i < 8; i++) k.fillRect(-60 + i * 80, 850 + i * 6, 30, 12); // rust
  k.fillStyle = pc(p, "#8e7150", "#0f1524"); k.fillRect(-40, 1380, 540, 26); k.fillStyle = pc(p, "#7a5e40", "#0b101c"); k.fillRect(-30, 1406, 520, 160);
  k.strokeStyle = pc(p, "rgba(30,20,10,0.45)", "rgba(0,0,0,0.4)"); k.lineWidth = 2; k.beginPath(); for (let y = 1430; y < 1566; y += 26) { k.moveTo(-30, y); k.lineTo(490, y); } k.stroke();
  for (let i = 0; i < 4; i++) { const x = 20 + i * 70; k.fillStyle = pc(p, "rgba(220,230,226,0.55)", "rgba(60,80,120,0.4)"); k.beginPath(); k.roundRect(x, 1290, 56, 90, 8); k.fill(); k.fillStyle = pc(p, ["#d89a50", "#c8b070", "#e0c080", "#b87a40"][i], "#1a1a26"); k.fillRect(x + 6, 1320, 44, 54); k.fillStyle = pc(p, "#c4121a", "#2a1a24"); k.fillRect(x + 4, 1282, 48, 12); } // keropok jars
  k.fillStyle = pc(p, "#c8c0a8", "#1a2234"); k.fillRect(320, 1360, 150, 18); for (let i = 0; i < 9; i++) { k.fillStyle = pc(p, ["#6aa040", "#e8c070", "#b04a60"][i % 3], "#1a1e2c"); k.fillRect(326 + (i % 5) * 28, 1344 - Math.floor(i / 5) * 14, 22, 14); } // kuih tray
  k.fillStyle = pc(p, "#8a6a44", "#0c1220"); k.fillRect(470, 1560, 300, 20); k.fillRect(490, 1580, 12, 110); k.fillRect(740, 1580, 12, 110); // bench
}
function quartersStatic(k: C2, p: Pal) {
  k.fillStyle = pc(p, "#9a7a54", "#0c1220"); k.fillRect(-300, -300, 1700, 1900); // plank wall
  k.strokeStyle = pc(p, "rgba(40,26,14,0.5)", "rgba(0,0,0,0.45)"); k.lineWidth = 3; k.beginPath(); for (let x = -300; x < 1400; x += 64) { k.moveTo(x, -300); k.lineTo(x + 4, 1600); } k.stroke();
  for (let i = 0; i < 60; i++) { k.fillStyle = pc(p, "rgba(60,40,20,0.25)", "rgba(0,0,0,0.25)"); k.beginPath(); k.ellipse(-300 + hash(i * 3.1) * 1700, hash(i * 2.2) * 1500, 4, 10, 0, 0, TAU); k.fill(); } // knots
  // louvred window, night outside
  k.fillStyle = pc(p, "#2a3040", "#04070f"); k.fillRect(640, 420, 300, 380); k.strokeStyle = pc(p, "#6e5a40", "#0e1424"); k.lineWidth = 14; k.strokeRect(640, 420, 300, 380);
  k.strokeStyle = pc(p, "rgba(200,210,220,0.35)", "rgba(60,80,120,0.3)"); k.lineWidth = 4; k.beginPath(); for (let y = 440; y < 800; y += 28) { k.moveTo(646, y); k.lineTo(934, y - 6); } k.stroke();
  // a calendar, a towel on a nail, a shirt hook, a power socket
  k.fillStyle = pc(p, "#e8e0cc", "#1c2438"); k.fillRect(140, 520, 110, 140); k.fillStyle = pc(p, "rgba(30,20,10,0.35)", "rgba(0,0,0,0.3)"); for (let i = 0; i < 5; i++) for (let j = 0; j < 6; j++) k.fillRect(150 + j * 16, 580 + i * 14, 10, 8);
  k.fillStyle = pc(p, "#c87a5a", "#1a1a2a"); k.beginPath(); k.moveTo(360, 500); k.lineTo(440, 500); k.lineTo(450, 700); k.lineTo(350, 690); k.closePath(); k.fill();
  k.fillStyle = pc(p, "#e8e4d8", "#1c2438"); k.fillRect(990, 1100, 46, 60);
  // floor + mattress
  k.fillStyle = pc(p, "#7e6040", "#0a0f1a"); k.fillRect(-300, 1500, 1700, 600); k.strokeStyle = pc(p, "rgba(40,26,14,0.45)", "rgba(0,0,0,0.4)"); k.lineWidth = 2; k.beginPath(); for (let y = 1520; y < 2100; y += 40 + (y - 1500) * 0.08) { k.moveTo(-300, y); k.lineTo(1400, y); } k.stroke();
  k.fillStyle = pc(p, "#c8b89a", "#18203a"); k.beginPath(); k.roundRect(260, 1560, 760, 130, 20); k.fill(); k.fillStyle = pc(p, "#a8c0d0", "#1a2440"); k.beginPath(); k.roundRect(800, 1520, 200, 70, 20); k.fill(); // mattress + pillow
  k.strokeStyle = pc(p, "rgba(60,80,110,0.4)", "rgba(0,0,0,0.3)"); k.lineWidth = 2; k.beginPath(); for (let i = 0; i < 12; i++) { k.moveTo(280 + i * 62, 1566); k.lineTo(300 + i * 62, 1684); } k.stroke();
  // low table: glass of water, thermometer, a blister strip, a small bottle (no brand)
  k.save(); k.translate(90, 0);
  k.fillStyle = pc(p, "#6a4a2c", "#0c101c"); k.fillRect(-20, 1440, 300, 26); k.fillRect(0, 1466, 16, 100); k.fillRect(250, 1466, 16, 100);
  k.fillStyle = pc(p, "rgba(220,230,236,0.7)", "rgba(80,100,140,0.45)"); k.beginPath(); k.moveTo(14, 1330); k.lineTo(74, 1330); k.lineTo(68, 1440); k.lineTo(20, 1440); k.closePath(); k.fill();
  k.fillStyle = pc(p, "rgba(190,214,236,0.6)", "rgba(70,90,130,0.35)"); k.fillRect(21, 1372, 46, 66); // glass of water
  k.fillStyle = pc(p, "#f2f0e8", "#2a3450"); k.save(); k.translate(96, 1428); k.rotate(-0.1); k.beginPath(); k.roundRect(0, -8, 120, 16, 7); k.fill(); k.fillStyle = pc(p, "#3a6a8a", "#1a2a40"); k.fillRect(14, -5, 34, 10); k.fillStyle = pc(p, "#c8c8c0", "#22304a"); k.fillRect(104, -3, 16, 6); k.restore(); // digital thermometer
  k.fillStyle = pc(p, "#d8d8d0", "#22304a"); k.fillRect(150, 1396, 74, 38); k.fillStyle = pc(p, "#f0f0e8", "#2a3450"); for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { k.beginPath(); k.arc(161 + i * 17, 1406 + j * 17, 6, 0, TAU); k.fill(); } // blister strip
  k.fillStyle = pc(p, "#8a5a2a", "#1a1420"); k.beginPath(); k.roundRect(236, 1366, 32, 74, 7); k.fill(); k.fillStyle = pc(p, "#f2eee2", "#2a3450"); k.fillRect(238, 1392, 28, 22); // a plain bottle
  k.restore();
}
function sarong(c: C2, p: Pal, J: Joints, t: number) {
  const u = J.u, sh = J.sh, hp = J.hip, d = J.d, sw = 0.006 * u * Math.sin(t * 1.3);
  const nk = J.neck, pts: P2[] = [[nk[0] - d * 0.035 * u, nk[1] + 0.005 * u], [nk[0] + d * 0.03 * u, nk[1] + 0.012 * u], [sh[0] + d * 0.085 * u, sh[1] + 0.05 * u], [lerp(sh[0], hp[0], 0.75) + d * 0.1 * u + sw, lerp(sh[1], hp[1], 0.75)], [hp[0] - d * 0.1 * u + sw, hp[1] + 0.02 * u], [sh[0] - d * 0.1 * u, sh[1] + 0.01 * u]]; // over the shoulders + back, head + face free
  c.save(); poly(c, pts); c.fillStyle = pc(p, "#4a5a8a", "#0c1428"); c.fill(); c.clip();
  c.strokeStyle = pc(p, "rgba(230,200,120,0.55)", "rgba(110,120,160,0.3)"); c.lineWidth = Math.max(1.5, 0.006 * u); c.beginPath();
  for (let i = -10; i < 10; i++) { c.moveTo(sh[0] + i * 0.03 * u, sh[1] - 0.3 * u); c.lineTo(sh[0] + i * 0.03 * u + 0.05 * u, sh[1] + 0.5 * u); c.moveTo(sh[0] - 0.3 * u, sh[1] + i * 0.03 * u); c.lineTo(sh[0] + 0.3 * u, sh[1] + i * 0.03 * u + 0.02 * u); } c.stroke(); // kain pelikat checks
  c.strokeStyle = pc(p, "rgba(20,20,40,0.4)", "rgba(0,0,0,0.4)"); c.lineWidth = Math.max(2, 0.008 * u); c.beginPath(); for (let i = 0; i < 4; i++) { c.moveTo(sh[0] - d * 0.08 * u + i * 0.02 * u, sh[1]); c.quadraticCurveTo(sh[0] + i * 0.03 * u, hp[1] - 0.1 * u, hp[0] - d * 0.1 * u + i * 0.05 * u, hp[1] + 0.06 * u); } c.stroke(); // folds
  c.restore();
}
function drawBelief(c: C2, p: Pal, _u: number, t: number, L: LayerFn) {
  const ms = mist(t), g0 = gust(t), cr = cricketsOn(t), br = breathPhase(t);
  if (t < B_PE) { // ---- a) the stall at dusk
    L(1); cached(c, p, "h21_stall", -300, -300, 1700, 2300, 0.5, (k) => stallStatic(k, p));
    birds(c, p, t, 5, 41, 200, 8, 9);
    for (let i = 0; i < 10; i++) { const x = 600 + hash(i * 3.1) * 500, y = -200 + hash(i * 1.7) * 160; leafV(c, p, x, y, 40, 0.3 * Math.sin(t * 0.8 + i) * (0.5 + g0) + hash(i) * TAU, 0.3, LEAF(p, i)); }
    fogBand(c, p, 1180, 90, (lit(p) ? 0.26 : 0.34) * (0.6 + ms), t, 41, -300, 1400);
    // stall life: the bulb + moths, kettle steam, swaying banana bunch, a flag of plastic, a cat under the bench
    c.strokeStyle = pc(p, "#2a2622", "#04070d"); c.lineWidth = 2; c.beginPath(); c.moveTo(250, 880); c.lineTo(250 + 4 * Math.sin(t * 0.9), 930); c.stroke();
    c.fillStyle = pc(p, "#fff4d0", "#ffe0a0"); c.beginPath(); c.arc(250 + 4 * Math.sin(t * 0.9), 942, 13, 0, TAU); c.fill(); if (DK(p)) glowDot(c, 250, 942, 200, 0.6, "255,214,150");
    for (let m = 0; m < 5; m++) { const a = t * (1.4 + 0.3 * m) + m * 2; moth(c, p, 250 + Math.cos(a) * 60, 940 + Math.sin(a * 1.3) * 40, 4, 0.5 + 0.5 * Math.sin(t * 24 + m), Math.sin(a) * 0.6); }
    { const sw = 0.06 * Math.sin(t * 0.8); c.save(); c.translate(390, 900); c.rotate(sw); c.strokeStyle = pc(p, "#5a4630", "#060a14"); c.lineWidth = 3; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 60); c.stroke();
      for (let i = 0; i < 10; i++) { const a = -0.8 + (i % 5) * 0.4, r = 26 + 14 * Math.floor(i / 5); c.fillStyle = pc(p, i % 3 ? "#e2c040" : "#a8b040", "#1a1e2a"); c.beginPath(); c.ellipse(Math.sin(a) * r, 70 + Math.cos(a) * r * 0.6 + Math.floor(i / 5) * 22, 8, 22, a, 0, TAU); c.fill(); } c.restore(); }
    c.fillStyle = pc(p, "#b8b4a8", "#22304a"); c.beginPath(); c.ellipse(150, 1360, 34, 22, 0, Math.PI, TAU); c.fill(); c.fillRect(116, 1358, 68, 18); c.strokeStyle = c.fillStyle; c.lineWidth = 5; c.beginPath(); c.moveTo(184, 1350); c.lineTo(206, 1330); c.stroke(); // kettle
    for (let i = 0; i < 4; i++) { const q = fmod(t / 2.4 + i / 4, 1); puff(c, p, 206 + 14 * Math.sin(q * 5 + i), 1320 - q * 120, 10 + 20 * q, 0.3 * (1 - q), "250,248,240", "120,140,180"); }
    { const tw = Math.sin(t * 1.3) * 0.5; c.fillStyle = pc(p, "#3a2e24", "#04070e"); c.beginPath(); c.ellipse(640, 1676, 34, 20, 0, 0, TAU); c.fill(); c.beginPath(); c.arc(672, 1660, 14, 0, TAU); c.fill(); c.strokeStyle = c.fillStyle; c.lineWidth = 5; c.beginPath(); c.moveTo(608, 1680); c.quadraticCurveTo(580, 1690 + 10 * tw, 590, 1650 - 10 * tw); c.stroke(); } // cat curled under the bench
    // villagers: an elder seated on the bench, a younger one standing; both look across at the tree
    const PH = 640;
    groundShadow(c, p, 600, 1700, 160, 14, 0.35); groundShadow(c, p, 790, 1712, 120, 14, 0.35);
    penduduk(c, p, 560, 1700, PH * 0.95, p.fig, { dir: 1, sit: 140, posture: "chair", head: -0.12, look: -0.06, gripF: "relaxed", idle: { t, seed: 44, amount: 0.4 } }, { t, seed: plainSeed(44), old: true });
    penduduk(c, p, 800, 1712, PH, p.fig, { dir: 1, head: -0.18, look: -0.05, idle: { t, seed: 47, amount: 0.5 } }, { t, seed: plainSeed(47) });
    fireflies(c, t, 9, 560, 1060, 1100, 1300, 43, 0.3 + 0.5 * cr, 10);
    for (let i = 0; i < 30; i++) lalang(c, -200 + i * 58 + 20 * hash(i), 1400, 16 + 14 * hash(i), 0.25 * Math.sin(t * 1.2 + i * 0.7) * (0.5 + g0), 200 + i, pc(p, "#7a8448", "#0a1626"), 1.4);
    { const q = fmod((t - BA) / 5 + 0.3, 1); c.globalAlpha = 1; flyer(c, lerp(1200, -100, q), 520 + 40 * Math.sin(q * 7), 12, 0.5 + 0.5 * Math.sin(t * 10), pc(p, "#2a2620", "#03060c")); }
    for (let i = 0; i < 5; i++) fallLeaf(c, p, t, i + 60, 700, 960, 0, 1200, 7, 16);
    fogBand(c, p, 1420, 80, (lit(p) ? 0.18 : 0.24) * (0.6 + ms), t * 1.3, 43, -300, 1400);
    L(1.35); fg(c, p, L, () => { c.fillRect(-90, -300, 70, 2500); }, 10);
    return;
  }
  if (t < B_DE) { // ---- b) under the tree at dusk: the worker on a root
    L(0.5); cached(c, p, "h21_hk_far", -300, -300, 1700, 1900, 0.35, (k) => hkFar(k, p));
    fogBand(c, p, 1300, 120, (lit(p) ? 0.3 : 0.38) * (0.6 + ms), t, 45, -300, 1400);
    L(1); cached(c, p, "h21_under", -300, -300, 1700, 2300, 0.5, (k) => {
      fin(k, p, [520, 900], [1260, 1640], [560, 1640], 60, 1, 50);
      tualangTrunk(k, p, 330, 1700, 620, 520, -300, 33);
      k.fillStyle = pc(p, "#8e7656", "#161e34"); k.fillRect(-300, 1600, 1700, 500); litter(k, p, -300, 1400, 1620, 2080, 380, 61, 1.6);
      rootP(k, p, [[100, 1580], [400, 1560], [700, 1552], [1000, 1580], [1300, 1640]], 70, 30, 9);
      fernClump(k, 1000, 1560, 140, 0, 3, LEAF(p, 2), 1.6, 6); mushrooms(k, p, 860, 1540, 18, 4, 5);
    });
    { const b2 = 0.5 + 0.5 * Math.sin(br), up = settle(t, B_PE + 1.4, B_PE + 2.4, 0, 1) - settle(t, B_PE + 3.6, B_PE + 4.6, 0, 1);
      groundShadow(c, p, 640, 1740, 170, 16, 0.4);
      const J = worker(c, p, 620, 1740, 672, { dir: 1, sit: 190, posture: "chair", head: 0.2 - 0.42 * up, lean: 0.12 - 0.04 * b2, breath: br, gripF: "relaxed", gripB: "relaxed", idle: { t, seed: 51, amount: 0.3 } }, t, 51, { noHat: true });
      void J;
      // his hard hat on the root beside him
      c.save(); c.translate(820, 1520); c.fillStyle = HAT(p, 0); c.beginPath(); c.ellipse(0, 0, 40, 30, 0, Math.PI, TAU); c.fill(); c.beginPath(); c.roundRect(-46, -2, 96, 9, 4); c.fill(); c.strokeStyle = pc(p, "rgba(30,20,10,0.5)", "rgba(110,130,170,0.3)"); c.lineWidth = 2; c.beginPath(); c.moveTo(0, -30); c.lineTo(0, -2); c.stroke(); c.restore();
      if (DK(p)) glowDot(c, 820, 1500, 40, 0.15, "255,220,150"); }
    for (let i = 0; i < 10; i++) fallLeaf(c, p, t, i + 70, -50, 1130, -100, 1700, 7, 20);
    fireflies(c, t, 12, 500, 1080, 1100, 1550, 47, 0.4 + 0.5 * cr, 11);
    antTrail(c, p, t, 20, (q) => [lerp(200, 1100, q), 1540 + 10 * Math.sin(q * 9)], 2.8, 0.035, 5);
    cicada(c, p, 180, 900, 34, -0.1, cr * Math.pow(pos(Math.sin(t * 20)), 2));
    for (let m = 0; m < 3; m++) { const a = t * (1.0 + 0.2 * m) + m * 2; moth(c, p, 880 + Math.cos(a) * 90, 1150 + Math.sin(a * 1.3) * 60, 4, 0.5 + 0.5 * Math.sin(t * 22 + m), Math.sin(a) * 0.6); }
    for (let i = 0; i < 4; i++) hangVine(c, p, 560 + i * 140, -300, 900 + 200 * hash(i * 9), 0.6 * Math.sin(t * 0.5 + i) * (0.4 + g0), LEAFD(p, i), 120 + i);
    fogBand(c, p, 1680, 90, (lit(p) ? 0.22 : 0.3) * (0.6 + ms), t * 1.1, 49, -300, 1400);
    L(1.35); fg(c, p, L, () => { fern(c, 1130, 1700, 460, Math.PI + 0.7 + 0.04 * Math.sin(t * 0.7), 0, p.fig, 5); }, 9);
    return;
  }
  // ---- c) the claim: night, the quarters, a sarong, thermometer + medicine (amber)
  L(1); cached(c, p, "h21_quarters", -300, -300, 1700, 2400, 0.5, (k) => quartersStatic(k, p));
  if (DK(p)) for (let i = 0; i < 10; i++) { const tw = 0.4 + 0.6 * Math.pow(0.5 + 0.5 * Math.sin(t * (0.8 + hash(i)) + i), 2); c.fillStyle = `rgba(220,228,255,${0.5 * tw})`; c.fillRect(660 + hash(i * 4.3) * 260, 440 + hash(i * 2.9) * 340, 2, 2); } // stars through the louvres
  fireflies(c, t, 4, 660, 920, 460, 780, 51, 0.6, 8);
  { const q = 0.5 + 0.5 * Math.sin(t * 0.7); c.strokeStyle = pc(p, "#2a2622", "#04070d"); c.lineWidth = 2; c.beginPath(); c.moveTo(520, -300); c.lineTo(520 + 6 * q, 260); c.stroke(); c.fillStyle = pc(p, "#fff0c8", "#ffe0a0"); c.beginPath(); c.arc(520 + 6 * q, 272, 14, 0, TAU); c.fill(); if (DK(p)) glowDot(c, 520, 272, 260, 0.5, "255,210,140"); }
  for (let m = 0; m < 4; m++) { const a = t * (1.4 + 0.3 * m) + m * 2; moth(c, p, 520 + Math.cos(a) * 70, 280 + Math.sin(a * 1.3) * 50, 4, 0.5 + 0.5 * Math.sin(t * 24 + m), Math.sin(a) * 0.6); }
  { const sh = 0.012 * Math.sin(t * 7.3) * (0.6 + 0.4 * Math.sin(t * 0.9)), b2 = 0.5 + 0.5 * Math.sin(br);
    groundShadow(c, p, 600, 1640, 220, 18, 0.4);
    const J = worker(c, p, 560, 1630, 700, { dir: 1, posture: "cross", head: 0.28 + sh, lean: 0.16 + 0.03 * b2, breath: br, eye: 0.55, gripF: "fist", gripB: "fist", idle: { t, seed: 52, amount: 0.15 } }, t, 52, { noHat: true, vest: 0 });
    sarong(c, p, J, t); }
  // the thermometer display glows faintly; a cicak on the wall; drips from the window sill; a mosquito coil smoke
  if (DK(p)) glowDot(c, 217, 1424, 26, 0.5, "140,200,255");
  { const q = fmod(t * 0.08, 1); J19.ant(c, lerp(120, 300, q), 1100 - 40 * Math.sin(q * 5), 3, -0.3, pc(p, "#2a1810", "#03040a")); }
  { const a = settle(t, B_DE + 1.5, B_DE + 2.3, 0, 1); c.save(); c.translate(260 + 80 * a, 820 - 30 * a); c.rotate(-0.4); c.fillStyle = pc(p, "#8a7a5a", "#1a2236"); c.beginPath(); c.ellipse(0, 0, 20, 6, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(22, 0, 7, 5, 0, 0, TAU); c.fill(); c.strokeStyle = c.fillStyle; c.lineWidth = 3; c.beginPath(); c.moveTo(-18, 0); c.quadraticCurveTo(-34, 6 * Math.sin(t * 1.7), -46, 10 * Math.sin(t * 1.1)); c.stroke(); c.restore(); } // cicak
  c.fillStyle = pc(p, "#5a8a4a", "#14201c"); c.beginPath(); c.arc(1000, 1600, 22, 0, TAU); c.fill(); c.strokeStyle = pc(p, "#4a6a3a", "#14201c"); c.lineWidth = 3; c.beginPath(); for (let i = 0; i < 3; i++) c.arc(1000, 1600, 6 + i * 6, 0, TAU * 0.9); c.stroke(); // mosquito coil
  for (let i = 0; i < 6; i++) { const q = fmod(t / 3 + i / 6, 1); puff(c, p, 1000 + 20 * Math.sin(q * 6 + i), 1590 - q * 300, 6 + 18 * q, 0.22 * (1 - q), "240,236,226", "110,120,150"); }
  for (let i = 0; i < 20; i++) { const x = 300 + hash(i * 3.3) * 500, y = 200 + fmod(hash(i * 1.7) * 900 + t * (6 + 4 * hash(i)), 900); c.fillStyle = pc(p, "rgba(255,240,210,0.4)", "rgba(170,190,230,0.3)"); c.beginPath(); c.arc(x + 6 * Math.sin(t * 0.7 + i), y, 1.5, 0, TAU); c.fill(); } // dust in the bulb light
  amber(c, p, t, 1);
}
const beliefLights = (_u: number, t: number): Light[] => {
  if (t < B_PE) return [spot(250, 942, 620, 0.95 * (0.96 + 0.04 * Math.sin(t * 7)), WARM), spot(200, 300, 1300, 0.42, DUSK), spot(810, 600, 700, 0.35, DUSK), spot(700, 1500, 800, 0.22, DUSK), spot(540, 1800, 900, 0.14, MOON)];
  if (t < B_DE) return [spot(-100, 600, 1300, 0.48, DUSK), spot(620, 1300, 600, 0.42, DUSK), spot(820, 1500, 300, 0.2, DUSK), spot(540, 1800, 1000, 0.32, DUSK), spot(300, 1700, 600, 0.15, MOON)];
  return [spot(520, 272, 1000, 1.0, WARM), spot(560, 1350, 800, 0.62, WARM), spot(260, 1420, 360, 0.4, WARM), spot(540, 1800, 900, 0.25, WARM), spot(790, 600, 300, 0.1, MOON)];
};
const beliefCam = cutsCam([{ a: BA - 0.6, z0: 1.06, z1: 1.1, cx0: 520, cy0: 1000, cx1: 540, cy1: 990 }, { a: B_PE, z0: 1.12, z1: 1.2, cx0: 600, cy0: 1240, cx1: 610, cy1: 1230 }, { a: B_DE, z0: 1.12, z1: 1.2, cx0: 500, cy0: 1240, cx1: 510, cy1: 1230 }], BB);

// ================================================================== 5 CREW (21.81-24.55): 5 Feb, morning mist. About 40 workers in hard hats + hi-vis vests walk to the
// tree (walkPhase; front row synced to the footsteps), one carries a chainsaw, one a rope coil, one a jerry can; a crane waits by the tree.
// The camera tracks with them: each row's ground scrolls with its own scale, so the feet never slide.
const [CA, CB] = SHOT_RANGE("crew");
const FRONT = 672;
function crewStatic(k: C2, p: Pal) {
  skyGrad(k, p, -300, 1300, ["#d8dcd4", "#e8e4d4", "#e4dccb"], ["#18223c", "#222c48", "#26304c"]);
  crowns(k, -400, 1500, (x) => 960 + 50 * Math.sin(x * 0.008), 90, 23, pc(p, "#8a9478", "#0c1628"));
  forestWall(k, p, -400, 1500, 1180, 380, 71);
  fin(k, p, [780, 1060], [690, 1176], [810, 1176], 8, -1, 8); fin(k, p, [880, 1066], [990, 1180], [860, 1180], 8, 1, 8);
  tualangTrunk(k, p, 830, 1180, 140, 100, -320, 41);
  limb(k, p, [820, 80], [660, -20], [460, -80], 40, 14); limb(k, p, [840, 40], [1000, -60], [1300, -100], 36, 12);
}
function drawCrew(c: C2, p: Pal, _u: number, t: number, L: LayerFn) {
  const ph = walkPhase(t) ?? 0, s = 0.75 * walkDistance(ph, FRONT), ms = mist(t), g0 = gust(t);
  L(0.4); c.save(); c.translate(-s * 0.06, 0); cached(c, p, "h21_crew_far", -400, -300, 1900, 1500, 0.4, (k) => crewStatic(k, p)); c.restore();
  clouds(c, p, t, 4, -100, 400, 51, 7, 0.3); birds(c, p, t, 5, 53, 260, 8, 8);
  fogBand(c, p, 1100, 140, (lit(p) ? 0.36 : 0.42) * (0.6 + ms), t, 51, -300, 1400);
  // crane by the tree (mid-far), hook hanging
  L(0.6); c.save(); c.translate(-s * 0.12, 0); crane(c, p, 470, 1170, 11, { dir: 1, ang: 1.15, len: 32, drop: 10 + Math.sin(t * 0.6), t }); lorry(c, p, 1060, 1176, 12, -1, 0.5); c.restore();
  // ground bands (each row scrolls with its own scale)
  L(1);
  const band = (y0: number, y1: number, k: number, seed: number) => {
    c.fillStyle = EARTH(p, seed); c.fillRect(-300, y0, 1700, y1 - y0);
    J19.along(s * k, 70 * k, (x, i) => { const y = lerp(y0, y1, hash(i * 3.3 + seed)); c.fillStyle = pc(p, ["#c8b8a0", "#8e6a4a", "#d8c0a0"][i % 3], ["#2a1e2a", "#160f1a", "#2e2230"][i % 3]); c.beginPath(); c.ellipse(x, y, 4 + 8 * k * hash(i), 2 + 4 * k * hash(i * 2), 0, 0, TAU); c.fill(); });
    J19.along(s * k, 160 * k, (x, i) => { c.strokeStyle = pc(p, "rgba(90,46,24,0.35)", "rgba(0,0,0,0.3)"); c.lineWidth = 3 * k; c.beginPath(); const y = lerp(y0, y1, 0.3 + 0.4 * hash(i * 2.1 + seed)); c.moveTo(x - 50 * k, y); c.lineTo(x + 50 * k, y + 2); c.stroke(); });
    J19.along(s * k, 90 * k, (x, i) => lalang(c, x, y0 + 4, 14 * k + 20 * k * hash(i), 0.3 * Math.sin(t * 1.2 + i) * (0.5 + g0), i + seed * 10, pc(p, "#8a8a50", "#0a1626"), 1.3 * k));
  };
  band(1176, 1240, 150 / FRONT, 0); band(1240, 1330, 270 / FRONT, 1); band(1330, 1500, 430 / FRONT, 2); band(1500, 2000, 1, 3);
  // far row: tiny workers (simple), back row: rig at 270, mid row: rig at 430, front row: rig at 672
  for (let i = 0; i < 20; i++) { const k = 150 / FRONT, x0 = -120 + i * 62 + 20 * hash(i), x = x0 + walkDistance(ph + i * 0.7, 150) - s * k; tinyWorker(c, p, x, 1222 + 10 * hash(i * 3), 150, ph + i * 0.7, i); }
  fogBand(c, p, 1240, 60, (lit(p) ? 0.2 : 0.26) * (0.6 + ms), t * 1.2, 53, -300, 1400);
  for (let i = 0; i < 10; i++) { const Hh = 270, k = Hh / FRONT, x = -140 + i * 120 + 30 * hash(i * 5) + walkDistance(ph + 1.1 + i * 0.9, Hh) - s * k; worker(c, p, x, 1316 + 8 * hash(i), Hh, { dir: 1, walk: ph + 1.1 + i * 0.9, idle: { t, seed: 100 + i, amount: 0.4 } }, t, 100 + i); }
  for (let i = 0; i < 6; i++) { const Hh = 430, k = Hh / FRONT, x = -180 + i * 200 + 30 * hash(i * 7) + walkDistance(ph + 2.3 + i * 1.3, Hh) - s * k, w = ph + 2.3 + i * 1.3;
    const J = worker(c, p, x, 1490 + 6 * hash(i), Hh, { dir: 1, walk: w, gripB: i === 2 ? "fist" : undefined, idle: { t, seed: 200 + i, amount: 0.4 } }, t, 200 + i);
    if (i === 2) { const a = handAnchor(J, "B"); chainsaw(c, p, a.x + 30, a.y + 10, 120, 0.05, t, 0, 1); } }
  fogBand(c, p, 1500, 70, (lit(p) ? 0.16 : 0.22) * (0.6 + ms), t * 0.9, 55, -300, 1400);
  for (let i = 0; i < 3; i++) { const x = 60 + i * 280 + walkDistance(ph + i * Math.PI * 0.66 * (i ? 1 : 0), FRONT) - s, w = ph + (i ? i * 2.1 : 0);
    const J = worker(c, p, x, 1770, FRONT, { dir: 1, walk: w, gripB: "fist", idle: { t, seed: 300 + i, amount: 0.4 } }, t, 300 + i, { hat: i, vest: i + 1 });
    const a = handAnchor(J, "B");
    if (i === 0) chainsaw(c, p, a.x + 52, a.y + 18, 200, 0.08 + 0.05 * Math.sin(w), t, 0, 1);
    else if (i === 1) { c.strokeStyle = pc(p, "#d8c8a0", "#2a3450"); c.lineWidth = 6; for (let r = 0; r < 4; r++) { c.beginPath(); c.ellipse(a.x, a.y + 46, 30 - r * 2, 46 - r * 3, 0.1, 0, TAU); c.stroke(); } } // rope coil
    else { c.fillStyle = pc(p, "#c43a2a", "#2a1a1e"); c.beginPath(); c.roundRect(a.x - 26, a.y + 6, 52, 64, 6); c.fill(); c.fillStyle = pc(p, "#2a2622", "#05070d"); c.fillRect(a.x - 8, a.y - 2, 16, 10); } // jerry can
  }
  // living: dust kicked up at each step of the front row, dew sparkles, butterflies, falling leaves
  for (let i = 0; i < 3; i++) { const q = fmod((ph + (i ? i * 2.1 : 0)) / Math.PI, 1), x = 60 + i * 280 + walkDistance(ph, FRONT) - s; puff(c, p, x + 40 * q, 1770 - 10 - 30 * q, 20 + 40 * q, 0.18 * (1 - q), "220,170,130", "70,60,80"); }
  for (let i = 0; i < 14; i++) { const x = fmod(hash(i * 2.3) * 1400 - s, 1400) - 160, y = 1520 + hash(i * 4.1) * 400, gl = Math.pow(pos(Math.sin(t * 1.5 + i * 1.9)), 8); c.fillStyle = pc(p, `rgba(255,255,250,${0.3 + 0.6 * gl})`, `rgba(170,190,230,${0.2 + 0.5 * gl})`); c.beginPath(); c.arc(x, y, 1.5 + 2 * gl, 0, TAU); c.fill(); }
  for (let i = 0; i < 2; i++) { const a = t * 0.9 + i * 2, x = 400 + 300 * i + 60 * Math.sin(a), y = 1200 + 40 * Math.sin(a * 1.3 + i); butterfly(c, p, x, y, 8, Math.sin(t * 11 + i), 0.3 * Math.sin(a), ["#e8c040", "#f2f0e4"][i]); }
  for (let i = 0; i < 5; i++) fallLeaf(c, p, t, i + 90, 700, 1000, 100, 1170, 8, 12);
  fogBand(c, p, 1860, 100, (lit(p) ? 0.14 : 0.2) * (0.6 + ms), t * 0.6, 57, -300, 1400);
  L(1.45); fg(c, p, L, () => { for (let i = 0; i < 3; i++) lalang(c, 1050 - i * 40 - fmod(s * 1.4, 1400) + 1400 * Math.floor((s * 1.4 + 300) / 1400), 2000, 380, 0.08 * Math.sin(t + i), 960 + i, p.fig, 6); }, 9);
}
const crewLights = (_u: number, t: number): Light[] => [spot(-100, 200, 1500, 0.5, DAWN), spot(300, 300, 1400, 0.4, SUNRISE), spot(540, 1600, 1100, 0.42, DAWN), spot(830, 700, 500, 0.25 + 0.02 * Math.sin(t), SUNRISE), spot(540, 1300, 700, 0.2, NOON)];
const crewCam = cutsCam([{ a: CA - 0.6, z0: 1.06, z1: 1.1, cx0: 540, cy0: 1020, cx1: 560, cy1: 1010 }], CB);

// ================================================================== assembly
void H; void W;
export type { RGB };
export const RAW_A: Shot[] = [
  hookShot(),
  { name: "tree", a: TA, b: TB_, dust: 0.35, draw: drawTree, lights: treeLights, amb: (_u, t) => (t >= T_SE ? 0.44 : 0.46), cam: treeCam },
  { name: "road", a: RA, b: RB, dust: 0.45, draw: drawRoad, lights: roadLights, amb: roadAmb, cam: roadCam },
  { name: "belief", a: BA, b: BB, dust: 0.35, draw: drawBelief, lights: beliefLights, amb: (_u, t) => (t < B_PE ? 0.2 : t < B_DE ? 0.18 : 0.2), cam: beliefCam },
  { name: "crew", a: CA, b: CB, dust: 0.5, draw: drawCrew, lights: crewLights, amb: () => 0.42, cam: crewCam },
];
export const SHOTS_A: Shot[] = chain(RAW_A, ["tree"]);
