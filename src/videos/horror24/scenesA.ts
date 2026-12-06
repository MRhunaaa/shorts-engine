// Horror24 "7 Hari Dalam Dusun" (Tinta Suluh 21), shots A: hook, who, lost, search, found. QUALITY v2 + analytics rules (moving frame 0, loop).
// TRUE REPORTS (Berita Harian 25-26/5/2022, Sinar Harian, Harian Metro, Sinar Daily, MKN): Yaakub Ismail, 76, a retiree of Kampung Pasir
// Dusun, Jeli, Kelantan, went down from his farm on Thursday afternoon 19 May 2022 to look at rubber seedlings and could not find the way
// back. Bomba, police and villagers searched for a week. On the seventh day at about 6.45 pm members of the public found him in a hut
// (pondok) on a hill in an orchard about 4 km away: conscious, able to speak, no injuries, weak. Carried down; Hospital Jeli.
// RESPECT: an elderly Muslim man (kopiah, long-sleeved shirt, rubber boots); side view; tired but clear, never confused.
// NEVER DRAWN: no ghost, no figure, no helper, no faces in leaves. Time is the device: sun arcs, dusk/dawn, the tally of days, his tracks.
// Every time comes from timeline.json via types.ts (CUE / SHOT_RANGE / walkPhase / breathPhase / mist / cricketsOn). In-shot hard cuts
// land on half frames (snap()); the frame straddling a hard shot boundary is drawn by the earlier shot (chain(), applied in scenesB over
// RAW_A + RAW_B). Two passes (dark navy / lit woodcut paper) x light map; parallax L(depth); static scenery cached once per pass (p.mode);
// only living details are drawn per frame; deterministic hash() only. Generic kit (crowns, trunks, grass, ferns, life) from horror22.
//
// LOOP HELPER (scenesB "question" must end on hook frame 0):
//   import * as A from "./scenesA";
//   A.drawDusunHook(c: C2, p: Pal, L: (depth: number) => void, t: number): void   t = the HOOK clock (s). Pass (t - QEND) so the last
//       question frame draws t = 0 = hook frame 0. Negative t is safe: every motion is sin/fmod based; the dusk shift only acts for t > 0.
//   A.hookLights(t): Light[]   A.hookCam(t): Cam (hookCam(t <= dusun) === HOOK_CAM0)   A.HOOK_CAM0: Cam   A.HOOK_AMB: number   A.hookAmb(t)
// Also exported for scenesB: drawVista (the dusun vista, dusk or dawn), the pondok interior (drawPondok), yaakub() + kopiah(), tally(),
// slipperPrint(), rubberTree(), banana(), rain(), skies, palette, chain(), cutsCam(), RAW_A.
import { C2, Pal } from "../horror1/paint";
import { TL, Shot, Light, Cam, RGB, SHOT_RANGE, CUE, MOON, WARM, DUSK, NOON, SUNRISE, DAWN, move, settle, walkPhase, breathPhase, cricketsOn, mist, W, H } from "./types";
import { lit, fg, fogBand, hash, clamp, lerp, gust } from "./kit";
import { penduduk, penyelamat, kawan, sizeFor, walkDistance } from "./cast";
import type { Joints, SidePose } from "./cast";
import * as K from "../horror22/scenesA";

export const { TAU, pc, DK, sst, pos, fmod, gs, snap, spot, cone, poly, rr, txt, cached, cachedBlur, glowDot, lowGlow, puff, moth, mothsAt, fireflies, flyer, hornbill,
  cricket, frog, web, ant, antLine, groundShadow, leafS, fallLeaf, litter, lalang, fern, fernClump, crown, specks, butterfly, dragonfly, cicada, squirrel,
  INKL, shade, hi, GRASS, FERN, LEAFD, LITR, BARK, SOIL, WOOD, WOOD2, ZINC, RUST, durianFruit, durianTree, trunk, liana, palmFrond, bigLeaf, chain, cutsCam, FONT, AFTER } = K;
export type P2 = [number, number];
export type LayerFn = (d: number) => void;
export const GOLD: RGB = [255, 190, 120];
export const mixRGB = (a: RGB, b: RGB, k: number): RGB => [Math.round(lerp(a[0], b[0], k)), Math.round(lerp(a[1], b[1], k)), Math.round(lerp(a[2], b[2], k))];

// ------------------------------------------------------------------ palette (lit woodcut paper / dark navy)
export const SOILR = (p: Pal, k = 0) => pc(p, ["#a4573a", "#b4683f", "#8e4a30", "#9a5236"][k & 3], ["#120c16", "#140e18", "#100a14", "#160f1a"][k & 3]);
export const MUD = (p: Pal, a = 1) => pc(p, `rgba(96,40,22,${a})`, `rgba(0,0,0,${a * 0.8})`);
export const RBARK = (p: Pal, k = 0) => pc(p, ["#a8a090", "#9a927e", "#b2aa98", "#8e8672"][k & 3], ["#0e1424", "#101628", "#0c1220", "#121a2c"][k & 3]);
export const LEAFR = (p: Pal, k = 0) => pc(p, ["#6e7a40", "#7c8648", "#606c38", "#88904e"][k & 3], ["#08101e", "#0a1322", "#070e1a", "#0c1626"][k & 3]);
export const HILL = (p: Pal, k = 0) => pc(p, ["#b4b29a", "#a2a488", "#8e9476", "#7a8466"][k & 3], ["#121c34", "#0f182e", "#0c1528", "#0a1222"][k & 3]);
export const FRUITR = (p: Pal) => pc(p, "#c4402c", "#1c1022");
export const LATEX = (p: Pal) => pc(p, "#f6f2e6", "#3a4668");
export const CUT = (p: Pal) => pc(p, "#f2e2bc", "#3e4a6c"); // fresh pale incision
export const BOMBA = (p: Pal) => pc(p, "#a8482a", p.fig);
export const POLIS = (p: Pal) => pc(p, "#1c2a48", p.fig);
export const KOP = (p: Pal) => pc(p, "#efe8d6", "#2a3654");

// ------------------------------------------------------------------ skies (cached per tod)
export type Tod = "dusk" | "pm" | "gold" | "dawn" | "night" | "lapse";
const SKY: Record<Tod, [string, string, string, string, string, string]> = {
  dusk: ["#8e8494", "#d8a88a", "#f0c48c", "#0a1022", "#261f3c", "#3e2c40"],
  pm: ["#b4bcc0", "#e4ddc6", "#efe4c6", "#0e1630", "#1c2846", "#26324e"],
  gold: ["#b89878", "#eab680", "#f6cc8a", "#120f22", "#33243a", "#4a3038"],
  dawn: ["#9ca6bc", "#e2cfc0", "#f4dcb8", "#0b1430", "#262a4a", "#3a3450"],
  night: ["#40485a", "#5a6070", "#6a6c74", "#02060f", "#08122a", "#0e1a34"],
  lapse: ["#5a6488", "#c49a8c", "#ecc090", "#060c24", "#1e1c40", "#382a44"],
};
export function skyPaint(k: C2, p: Pal, tod: Tod, x = -80, y = -80, w = 1240, h = 1400) {
  const s = SKY[tod], g = k.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, pc(p, s[0], s[3])); g.addColorStop(0.62, pc(p, s[1], s[4])); g.addColorStop(1, pc(p, s[2], s[5])); k.fillStyle = g; k.fillRect(x, y, w, h);
  for (let i = 0; i < 16; i++) { // soft stretched clouds
    const cx = x + hash(i * 3.3 + tod.length) * w, cy = y + 120 + hash(i * 1.7 + tod.length) * h * 0.45, r = 90 + 120 * hash(i * 5.1);
    k.save(); k.translate(cx, cy); k.scale(2.6, 0.32); const gg = k.createRadialGradient(0, 0, 0, 0, 0, r);
    gg.addColorStop(0, pc(p, "rgba(250,240,226,0.34)", "rgba(70,80,120,0.22)")); gg.addColorStop(1, pc(p, "rgba(250,240,226,0)", "rgba(70,80,120,0)")); k.fillStyle = gg; k.fillRect(-r, -r, 2 * r, 2 * r); k.restore();
  }
}
export function sunDisc(c: C2, p: Pal, x: number, y: number, r: number, a: number, rgb = "255,214,160") {
  if (a <= 0.01) return;
  glowDot(c, x, y, r * 9, (DK(p) ? 0.34 : 0.22) * a, rgb);
  c.fillStyle = pc(p, `rgba(255,246,222,${0.9 * a})`, `rgba(255,214,170,${0.55 * a})`); c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
}

// ------------------------------------------------------------------ dusun kit
export function ridge(k: C2, x0: number, x1: number, yb: number, f: (x: number) => number, fill: string) {
  k.fillStyle = fill; k.beginPath(); k.moveTo(x0, yb); for (let x = x0; x <= x1; x += 10) k.lineTo(x, f(x)); k.lineTo(x1, yb); k.closePath(); k.fill();
}
/** planted rows on a hill: tiny trunks + crowns along contours parallel to the ridge line f, spaced dy, clipped to the hill */
export function hillRows(k: C2, p: Pal, x0: number, x1: number, yb: number, f: (x: number) => number, dy: number, s: number, seed: number, col: string) {
  k.save(); k.beginPath(); k.moveTo(x0, yb); for (let x = x0; x <= x1; x += 10) k.lineTo(x, f(x)); k.lineTo(x1, yb); k.closePath(); k.clip();
  for (let j = 0; j < 40; j++) {
    const off = 6 + j * dy * (1 + j * 0.06), sc = s * (1 + j * 0.08); if (off > yb - 400) break;
    for (let x = x0 + (j % 2) * 9 * sc; x < x1; x += 18 * sc) {
      const y = f(x) + off; if (y > yb) continue; k.fillStyle = col; k.fillRect(x - 0.6 * sc, y - 7 * sc, 1.3 * sc, 7 * sc);
      k.beginPath(); k.ellipse(x, y - 8 * sc, 4 * sc * (0.8 + 0.4 * hash(x * 0.37 + j + seed)), 3 * sc, 0, 0, TAU); k.fill();
    }
  }
  k.restore(); void p;
}
/** a rubber tree (cache): slim pale trunk with lichen, a tapping panel (slanted grooves) + cup, sparse airy crown */
export function rubberTree(k: C2, p: Pal, x: number, yb: number, yt: number, w: number, seed: number, o: { lean?: number; panel?: boolean; crownR?: number; detail?: number } = {}) {
  const lean = o.lean ?? (hash(seed * 1.3) - 0.5) * 0.05, hg = yb - yt;
  trunk(k, p, x, yb, yt, w, lean, seed, { col: RBARK(p, seed), detail: o.detail ?? (w > 18 ? 1 : 0) });
  const cr = o.crownR ?? w * 3.2;
  for (let j = 0; j < 6; j++) { // forked upper limbs + airy leaf clusters
    const q = 0.72 + 0.26 * (j / 5), bx = x + lean * hg * q, by = yb - hg * q, sd = j % 2 ? 1 : -1, Lb = cr * (0.6 + 0.5 * hash(seed + j)), ex = bx + sd * Lb, ey = by - Lb * 0.5;
    k.strokeStyle = RBARK(p, seed + 1); k.lineWidth = Math.max(1, w * 0.18); k.beginPath(); k.moveTo(bx, by); k.quadraticCurveTo(bx + sd * Lb * 0.3, by - Lb * 0.35, ex, ey); k.stroke();
    crown(k, ex, ey, cr * (0.42 + 0.2 * hash(seed + j * 3)), seed * 17 + j, LEAFR(p, seed + j), 16);
  }
  crown(k, x + lean * hg, yt, cr * 0.7, seed * 5 + 1, LEAFR(p, seed + 2), 18);
  if (o.panel === false || w < 12) return;
  const big = w >= 60, gw = big ? w * 0.08 : w * 0.36, y0 = big ? yb - w * 1.9 : yb - Math.min(hg * 0.34, w * 5.5), cd = big ? 0.45 : 1.15;
  k.strokeStyle = pc(p, "rgba(40,30,20,0.55)", "rgba(0,0,0,0.5)"); k.lineWidth = Math.max(1, w * 0.035); k.beginPath();
  for (let i = 0; i < 7; i++) { const yy = y0 + i * gw; k.moveTo(x - w * 0.42, yy); k.lineTo(x + w * 0.38, yy + w * 0.36); } k.stroke(); // old tapping grooves
  k.strokeStyle = CUT(p); k.lineWidth = Math.max(1, w * 0.05); k.beginPath(); k.moveTo(x - w * 0.42, y0 + 7 * gw); k.lineTo(x + w * 0.38, y0 + 7 * gw + w * 0.36); k.stroke(); // the fresh cut
  k.strokeStyle = pc(p, "rgba(246,242,230,0.8)", "rgba(80,96,140,0.5)"); k.lineWidth = Math.max(0.8, w * 0.025); k.beginPath(); k.moveTo(x + w * 0.36, y0 + 7 * gw + w * 0.38); k.lineTo(x + w * 0.3, y0 + 7 * gw + w * (cd - 0.15)); k.stroke(); // latex runnel + spout
  const cx = x + w * 0.28, cy = y0 + 7 * gw + w * cd, cw = w * (big ? 0.16 : 0.3);
  k.fillStyle = pc(p, "#5a4630", "#070a14"); k.beginPath(); k.ellipse(cx, cy, cw, cw * 0.55, 0, 0, Math.PI); k.fill(); // coconut-shell cup
  k.fillStyle = LATEX(p); k.beginPath(); k.ellipse(cx, cy, cw * 0.86, cw * 0.16, 0, 0, TAU); k.fill();
  k.strokeStyle = pc(p, "#5a5a54", "#0a0e18"); k.lineWidth = 1; k.beginPath(); k.moveTo(cx - cw, cy); k.lineTo(x - w * 0.5, cy - w * 0.1); k.stroke(); // wire hanger
}
/** rubber cup position of rubberTree (same maths), for live drips */
export const cupOf = (x: number, yb: number, yt: number, w: number): P2 => { const hg = yb - yt, big = w >= 60, gw = big ? w * 0.08 : w * 0.36, y0 = big ? yb - w * 1.9 : yb - Math.min(hg * 0.34, w * 5.5); return [x + w * 0.28, y0 + 7 * gw + w * (big ? 0.45 : 1.15)]; };
export function latexDrip(c: C2, p: Pal, x: number, y: number, w: number, t: number, seed: number) {
  const q = fmod(t / (1.6 + hash(seed)) + hash(seed * 3), 1), sx = x + w * 0.02, sy = y - w * 0.15 - (1 - q) * 0;
  const r = Math.max(1.2, w * 0.05) * (q < 0.75 ? q / 0.75 : 1), fy = q < 0.75 ? sy - w * 0.12 : lerp(sy - w * 0.12, y, (q - 0.75) / 0.25);
  c.fillStyle = LATEX(p); c.beginPath(); c.arc(sx, fy, r, 0, TAU); c.fill();
}
/** durian-ish rambutan tree (cache): short trunk, dense round crown, red fruit clusters */
export function rambutanTree(k: C2, p: Pal, x: number, yb: number, r: number, seed: number) {
  trunk(k, p, x, yb, yb - r * 1.5, r * 0.2, 0.02, seed, { col: BARK(p, seed) });
  crown(k, x, yb - r * 1.6, r, seed, LEAFD(p, seed), 44); crown(k, x - r * 0.35, yb - r * 1.95, r * 0.7, seed + 5, LEAFD(p, seed + 1), 26); crown(k, x + r * 0.4, yb - r * 1.4, r * 0.6, seed + 9, LEAFD(p, seed + 2), 20);
  for (let i = 0; i < 9; i++) { const a = Math.PI * (0.1 + 0.8 * hash(seed + i * 2.3)), fx = x + Math.cos(a) * r * 0.85, fy = yb - r * 1.55 + Math.sin(a) * r * 0.6; fruitBunch(k, p, fx, fy, r * 0.09, seed + i); }
}
export function fruitBunch(c: C2, p: Pal, x: number, y: number, s: number, seed: number) {
  c.fillStyle = FRUITR(p); for (let j = 0; j < 7; j++) { c.beginPath(); c.arc(x + (hash(seed + j) - 0.5) * s * 2.6, y + hash(seed * 2 + j) * s * 2.2, s * 0.62, 0, TAU); c.fill(); }
  if (lit(p)) { c.fillStyle = "rgba(255,220,200,0.35)"; for (let j = 0; j < 4; j++) { c.beginPath(); c.arc(x + (hash(seed + j) - 0.5) * s * 2.6 - s * 0.2, y + hash(seed * 2 + j) * s * 2.2 - s * 0.2, s * 0.2, 0, TAU); c.fill(); } }
}
/** banana clump (live, sways): pseudo-stems + long torn leaves */
export function banana(c: C2, p: Pal, x: number, y: number, s: number, seed: number, sway: number) {
  for (let j = 0; j < 3; j++) {
    const bx = x + (j - 1) * s * 0.12, h = s * (0.75 + 0.25 * hash(seed + j)), tx = bx + (j - 1) * s * 0.05;
    c.strokeStyle = pc(p, ["#7e8a4a", "#6e7a40", "#8a9450"][j], "#08101c"); c.lineWidth = s * 0.07; c.beginPath(); c.moveTo(bx, y); c.lineTo(tx, y - h); c.stroke();
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + (i - 2) * 0.62 + (hash(seed + j * 5 + i) - 0.5) * 0.3 + sway * (0.6 + 0.4 * hash(seed + i)), Ll = s * (0.55 + 0.25 * hash(seed + i * 7 + j));
      leafS(c, tx, y - h, Ll, a, s * 0.11, pc(p, ["#6e7c3c", "#7e8a46", "#5e6c34", "#8a944e"][(i + j) & 3], ["#08101c", "#0a1220", "#070e18", "#0c1424"][(i + j) & 3]));
      if (lit(p)) { c.strokeStyle = "rgba(240,236,200,0.35)"; c.lineWidth = 1; c.beginPath(); for (let k2 = 1; k2 < 5; k2++) { const q = k2 / 5, mx = tx + Math.cos(a) * Ll * q, my = y - h + Math.sin(a) * Ll * q; c.moveTo(mx, my); c.lineTo(mx + Math.cos(a + 1.3) * s * 0.07, my + Math.sin(a + 1.3) * s * 0.07); } c.stroke(); }
    }
  }
}
/** a small pondok (cache or live): stilts, plank floor, low woven back wall, zinc gable roof, ladder. (x, yb) = ground centre, w = width */
export function pondokSmall(k: C2, p: Pal, x: number, yb: number, w: number, o: { lamp?: boolean } = {}) {
  const h = w * 0.95, fl = yb - h * 0.36, rb = yb - h * 0.74, rt = yb - h, x0 = x - w / 2, x1 = x + w / 2, lw = Math.max(1, w * 0.035);
  k.strokeStyle = WOOD2(p); k.lineWidth = lw * 1.3; k.beginPath(); for (const px of [x0 + w * 0.06, x0 + w * 0.36, x1 - w * 0.36, x1 - w * 0.06]) { k.moveTo(px, yb); k.lineTo(px, rb); } k.stroke();
  k.fillStyle = pc(p, "#b8a07a", "#121a2e"); k.fillRect(x0 + w * 0.08, fl - h * 0.24, w * 0.84, h * 0.24); // woven back wall
  if (lit(p) && w > 60) { k.strokeStyle = "rgba(60,40,20,0.35)"; k.lineWidth = 1; k.beginPath(); for (let i = 0; i < 12; i++) { const xx = x0 + w * 0.08 + i * w * 0.07; k.moveTo(xx, fl - h * 0.24); k.lineTo(xx + w * 0.05, fl); } k.stroke(); }
  k.fillStyle = WOOD(p); k.fillRect(x0, fl, w, Math.max(2, h * 0.05)); // floor
  k.fillStyle = ZINC(p); poly(k, [[x0 - w * 0.12, rb + h * 0.02], [x - w * 0.05, rt], [x + w * 0.05, rt], [x1 + w * 0.12, rb + h * 0.02]]); k.fill();
  if (w > 50) { k.save(); k.clip(); k.strokeStyle = pc(p, "rgba(50,48,40,0.45)", "rgba(0,0,0,0.35)"); k.lineWidth = Math.max(0.6, w * 0.006); k.beginPath(); for (let xx = x0 - w * 0.12; xx < x1 + w * 0.12; xx += w * 0.035) { k.moveTo(xx, rb + h * 0.02); k.lineTo(x + (xx - x) * 0.1, rt); } k.stroke(); k.fillStyle = RUST(p); k.globalAlpha = 0.4; for (let i = 0; i < 5; i++) k.fillRect(x0 + hash(i * 2.2 + w) * w, rt + h * 0.1 * hash(i), w * 0.06, h * 0.12); k.globalAlpha = 1; k.restore(); }
  k.strokeStyle = WOOD2(p); k.lineWidth = lw; k.beginPath(); k.moveTo(x1 - w * 0.02, yb + 2); k.lineTo(x1 - w * 0.12, fl); k.moveTo(x1 + w * 0.1, yb + 2); k.lineTo(x1 + 0.0, fl); for (let i = 1; i < 4; i++) { const q = i / 4; k.moveTo(lerp(x1 - w * 0.02, x1 - w * 0.12, q), lerp(yb, fl, q)); k.lineTo(lerp(x1 + w * 0.1, x1, q), lerp(yb, fl, q)); } k.stroke(); // ladder
  if (o.lamp) { k.fillStyle = pc(p, "#3a3428", "#060a14"); k.fillRect(x - w * 0.02, rb + h * 0.02, w * 0.04, h * 0.08); }
}
/** a slipper print pressed into the red mud (ground plane: squashed), s = length, a = alpha */
export function slipperPrint(c: C2, p: Pal, x: number, y: number, s: number, rot: number, a = 1, flat = 0.42) {
  if (a <= 0.01) return;
  c.save(); c.translate(x, y); c.scale(1, flat); c.rotate(rot);
  c.fillStyle = MUD(p, 0.8 * a); c.beginPath(); c.ellipse(0, 0, s * 0.5, s * 0.2, 0, 0, TAU); c.fill();
  c.fillStyle = MUD(p, 0.6 * a); c.beginPath(); c.ellipse(s * 0.28, -s * 0.02, s * 0.2, s * 0.17, 0, 0, TAU); c.fill(); // toe end wider
  c.strokeStyle = pc(p, `rgba(240,200,170,${0.5 * a})`, `rgba(90,70,100,${0.4 * a})`); c.lineWidth = Math.max(0.8, s * 0.04); c.beginPath(); c.ellipse(0, 0, s * 0.52, s * 0.22, 0, Math.PI * 1.05, Math.PI * 1.95); c.stroke(); // squeezed rim
  c.strokeStyle = MUD(p, 0.7 * a); c.lineWidth = Math.max(0.8, s * 0.035); c.beginPath(); c.moveTo(s * 0.32, 0); c.lineTo(s * 0.12, -s * 0.12); c.moveTo(s * 0.32, 0); c.lineTo(s * 0.12, s * 0.12); c.stroke(); // strap mark
  c.restore();
}
/** tally scratched into bark (gates of five), n marks, the last one drawn to prog; h = mark height */
export function tally(c: C2, p: Pal, x: number, y: number, h: number, n: number, prog = 1, glow = 0) {
  const w = Math.max(2, h * 0.075); c.lineCap = "round";
  for (let i = 0; i < n; i++) {
    const g = Math.floor(i / 5), j = i % 5, gx = x + g * h * 1.0, pr = i === n - 1 ? clamp(prog) : 1; if (pr <= 0) continue;
    let a: P2, b: P2; if (j < 4) { a = [gx + j * h * 0.18 + 2 * hash(i), y + h * 0.02 * hash(i * 3)]; b = [gx + j * h * 0.18 - h * 0.03, y + h * (0.96 + 0.04 * hash(i * 5))]; } else { a = [gx - h * 0.1, y + h * 0.82]; b = [gx + h * 0.66, y + h * 0.16]; }
    const e: P2 = [lerp(a[0], b[0], pr), lerp(a[1], b[1], pr)];
    c.strokeStyle = pc(p, "rgba(40,24,14,0.8)", "rgba(0,0,0,0.6)"); c.lineWidth = w * 1.9; c.beginPath(); c.moveTo(a[0] + 2, a[1] + 2); c.lineTo(e[0] + 2, e[1] + 2); c.stroke();
    c.strokeStyle = CUT(p); c.lineWidth = w; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(e[0], e[1]); c.stroke();
    if (glow > 0 && DK(p)) glowDot(c, (a[0] + e[0]) / 2, (a[1] + e[1]) / 2, h * 0.6, 0.12 * glow, "255,220,170");
  }
  c.lineCap = "butt";
}
/** rain streaks over a box (amt 0..1), deterministic */
export function rain(c: C2, p: Pal, t: number, amt: number, x0: number, x1: number, y0: number, y1: number, n: number, seed: number, len = 60) {
  if (amt <= 0.01) return;
  c.strokeStyle = pc(p, `rgba(236,240,244,${0.45 * amt})`, `rgba(130,150,190,${0.35 * amt})`); c.lineWidth = 1.4; c.beginPath();
  for (let i = 0; i < n; i++) { if (hash(i * 7.7 + seed) > amt * 1.1) continue; const q = fmod(t * (1.6 + 0.6 * hash(i + seed)) + hash(i * 3.1 + seed), 1), x = x0 + hash(i * 1.9 + seed) * (x1 - x0) + q * 20, y = lerp(y0, y1, q); c.moveTo(x, y); c.lineTo(x - 6, y - len * (0.7 + 0.6 * hash(i))); }
  c.stroke();
}
/** puddle: sky reflection + ripple rings from drips (live) */
export function puddle(c: C2, p: Pal, x: number, y: number, rx: number, ry: number, t: number, seed: number, sky = "dusk", drips = 3) {
  c.fillStyle = MUD(p, 0.5); c.beginPath(); c.ellipse(x, y + ry * 0.12, rx * 1.06, ry * 1.12, 0, 0, TAU); c.fill();
  const g = c.createLinearGradient(0, y - ry, 0, y + ry);
  if (sky === "dawn") { g.addColorStop(0, pc(p, "#c8b8a4", "#222844")); g.addColorStop(1, pc(p, "#7a8296", "#10162e")); }
  else if (sky === "pm") { g.addColorStop(0, pc(p, "#c4c0b0", "#1e2844")); g.addColorStop(1, pc(p, "#86909a", "#10162e")); }
  else { g.addColorStop(0, pc(p, "#c8a07a", "#30263c")); g.addColorStop(1, pc(p, "#76687a", "#0c1226")); }
  c.fillStyle = g; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fill();
  c.save(); c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.clip();
  c.strokeStyle = pc(p, "rgba(255,255,250,0.5)", "rgba(150,170,210,0.4)"); c.lineWidth = 1.2;
  for (let i = 0; i < drips; i++) { const q = fmod(t / (1.3 + 0.4 * hash(seed + i)) + hash(seed * 2 + i), 1), px = x + (hash(seed + i * 3.3) - 0.5) * rx * 1.2, py = y + (hash(seed + i * 5.1) - 0.5) * ry; c.globalAlpha = 1 - q; c.beginPath(); c.ellipse(px, py, 4 + q * rx * 0.35, (4 + q * rx * 0.35) * (ry / rx), 0, 0, TAU); c.stroke(); }
  c.globalAlpha = 1; c.fillStyle = pc(p, "rgba(255,255,250,0.35)", "rgba(150,170,210,0.25)"); c.fillRect(x - rx * 0.5, y - ry * 0.25 + 2 * Math.sin(t * 0.9 + seed), rx * 0.6, 2); c.restore();
}
/** chickens pecking (live) */
export function chickens(c: C2, p: Pal, x: number, y: number, n: number, t: number, s = 1) {
  for (let i = 0; i < n; i++) {
    const cx = x + i * 70 * s + 14 * Math.sin(t * 0.3 + i), cy = y + 18 * i * s, pk = Math.pow(pos(Math.sin(t * 2.4 + i * 1.7)), 4), d = i % 2 ? -1 : 1;
    c.fillStyle = pc(p, ["#8a5a30", "#c8b898", "#3a2a20"][i % 3], "#04060c"); c.beginPath(); c.ellipse(cx, cy - 22 * s, 22 * s, 15 * s, -0.2 * d, 0, TAU); c.fill();
    c.beginPath(); c.arc(cx + d * 18 * s, cy - 34 * s + 14 * pk * s, 8 * s, 0, TAU); c.fill(); c.beginPath(); c.moveTo(cx - d * 20 * s, cy - 26 * s); c.lineTo(cx - d * 38 * s, cy - 44 * s); c.lineTo(cx - d * 28 * s, cy - 20 * s); c.fill();
    c.strokeStyle = c.fillStyle as string; c.lineWidth = 2.4 * s; c.beginPath(); c.moveTo(cx - 4 * s, cy - 10 * s); c.lineTo(cx - 6 * s, cy); c.moveTo(cx + 4 * s, cy - 10 * s); c.lineTo(cx + 6 * s, cy); c.stroke();
    c.fillStyle = pc(p, "#c03020", "#140810"); c.beginPath(); c.arc(cx + d * 18 * s, cy - 42 * s + 14 * pk * s, 3.5 * s, 0, TAU); c.fill();
  }
}
export function gnats(c: C2, p: Pal, x: number, y: number, r: number, n: number, t: number) {
  for (let i = 0; i < n; i++) { const a = t * (2 + 0.3 * i) + i; c.fillStyle = pc(p, "#2a2018", "#020308"); c.beginPath(); c.arc(x + Math.cos(a) * r, y + Math.sin(a * 1.3) * r * 0.6, 1.6, 0, TAU); c.fill(); }
}

// ------------------------------------------------------------------ YAAKUB (76): penduduk(old) seed 1 (balding under a white knitted kopiah,
// long-sleeved shirt, trousers, rubber boots, no basket, no parang). Calm, steady elder; side view only; never a face close-up.
export const YK_SEED = 1;
export const YK_W = sizeFor("elder", "wide"), YK_M = sizeFor("elder", "medium"), AD_W = sizeFor("adult", "wide");
export const YK_STRIDE = 0.66;
/** white knitted kopiah over the rig head (head frame: ear at origin, face +x) */
export function kopiah(c: C2, p: Pal, J: Joints) {
  const L0 = J.local; c.save(); c.translate(J.x, J.y); c.scale(J.d, 1); c.translate(L0.head[0], L0.head[1]); c.rotate(L0.headPitch); c.scale(L0.HS, L0.HS);
  c.beginPath(); c.moveTo(0.45, -0.33); c.bezierCurveTo(0.42, -0.88, -0.46, -0.92, -0.64, -0.3); c.lineTo(-0.61, -0.18); c.quadraticCurveTo(-0.08, -0.34, 0.45, -0.26); c.closePath();
  c.fillStyle = KOP(p); c.fill(); c.lineWidth = 0.04; c.strokeStyle = pc(p, "rgba(22,14,10,0.75)", "rgba(0,0,0,0.6)"); c.stroke();
  c.fillStyle = pc(p, "rgba(120,100,70,0.55)", "rgba(10,16,30,0.6)");
  for (let r = 0; r < 3; r++) for (let i = 0; i < 9; i++) { const f = i / 8, qx = 0.34 - f * 0.9, qy = -0.38 - r * 0.11 - Math.sin(f * Math.PI) * (0.06 + r * 0.06); c.beginPath(); c.arc(qx, qy, 0.022, 0, TAU); c.fill(); }
  c.restore();
}
export function yaakub(c: C2, p: Pal, x: number, y: number, Hh: number, pose0: SidePose, t: number): Joints {
  const J = penduduk(c, p, x, y, Hh, p.fig, { idle: { t, seed: YK_SEED, amount: 0.5 }, ...pose0 }, { t, seed: YK_SEED, act: "stand", old: true });
  kopiah(c, p, J); return J;
}
export const ykWalk = (ph: number, Hh: number) => walkDistance(ph, Hh, { stride: YK_STRIDE, age: "elder" });
/** walk phase for the TL.walks range that starts at a (0 outside) */
export const walkPh = (a: number, t: number) => { const w = TL.walks.find((q) => Math.abs(q[0] - a) < 1e-6); return w ? (TAU * (t - w[0])) / w[2] : (walkPhase(t) ?? 0); };

// ================================================================== THE DUSUN VISTA (hook, question, strength): hills of rubber rows,
// mist in the valleys, the small zinc-roof pondok on the far hill (where he was found), a rambutan and durian framing the view, the near
// rubber tree with SEVEN scratches, the red laterite path with slipper prints leading away toward the hill, a puddle on the path.
export const VIS = { pondok: [728, 806] as P2, sunDusk: [890, 672] as P2, sunDawn: [210, 700] as P2, trunk: { x: 318, yb: 1520, w: 170 }, tally: [262, 856] as P2 };
const fR1 = (x: number) => 690 - 50 * Math.exp(-Math.pow((x - 300) / 240, 2)) - 30 * Math.sin(x * 0.006 + 1) - 8 * hash(Math.floor(x / 10));
const fR2 = (x: number) => 760 - 60 * Math.exp(-Math.pow((x - 980) / 200, 2)) - 26 * Math.sin(x * 0.009 + 2) - 6 * hash(Math.floor(x / 10) + 50);
const fR3 = (x: number) => VIS.pondok[1] + 150 * (1 - Math.exp(-Math.pow((x - VIS.pondok[0]) / 250, 2))) + 5 * Math.sin(x * 0.05);
const fNear = (x: number) => 1046 + 26 * Math.sin(x * 0.004 + 1) + 8 * Math.sin(x * 0.021);
const PT0: P2 = [600, 1990], PT1: P2 = [500, 1560], PT2: P2 = [790, 1270], PT3: P2 = [688, 1052];
export const vPathAt = (q: number): P2 => { const u = 1 - q; return [u * u * u * PT0[0] + 3 * u * u * q * PT1[0] + 3 * u * q * q * PT2[0] + q * q * q * PT3[0], u * u * u * PT0[1] + 3 * u * u * q * PT1[1] + 3 * u * q * q * PT2[1] + q * q * q * PT3[1]]; };
const vPathW = (q: number) => lerp(300, 24, Math.pow(q, 0.75));
function vFar(k: C2, p: Pal) {
  ridge(k, -80, 1160, 1000, fR1, HILL(p, 0)); hillRows(k, p, -80, 1160, 1000, fR1, 7, 0.45, 3, pc(p, "#9c9c84", "#0e182e"));
  ridge(k, -80, 1160, 1060, fR2, HILL(p, 1)); hillRows(k, p, -80, 1160, 1060, fR2, 8, 0.55, 5, pc(p, "#8c8e74", "#0c1528"));
  // the rubber smoke-house in the far left valley (smoke is live)
  k.fillStyle = WOOD2(p); k.fillRect(118, 748, 44, 26); k.fillStyle = ZINC(p); poly(k, [[110, 750], [140, 732], [170, 750]]); k.fill(); k.fillRect(150, 728, 5, 14);
}
function vHill(k: C2, p: Pal) {
  ridge(k, -80, 1160, 1160, fR3, HILL(p, 2)); hillRows(k, p, -80, 1160, 1160, fR3, 9, 0.75, 7, pc(p, "#7a826a", "#0a1224"));
  for (let i = 0; i < 14; i++) { const x = VIS.pondok[0] - 300 + i * 46 + 12 * hash(i), y = fR3(x); if (Math.abs(x - VIS.pondok[0]) < 70) continue; crown(k, x, y - 10, 14 + 6 * hash(i * 3), 3000 + i, pc(p, "#6e7a5c", "#09121f"), 10); } // durian crowns on the hill
  pondokSmall(k, p, VIS.pondok[0], VIS.pondok[1] + 4, 86, { lamp: true });
}
function vMid(k: C2, p: Pal) {
  rubberTree(k, p, 156, 1110, 520, 22, 41, { crownR: 60 }); rubberTree(k, p, 212, 1090, 560, 18, 42, { crownR: 52 });
  durianTree(k, p, 40, 1140, 360, 40, 43, { fruits: 2 });
  rubberTree(k, p, 846, 1100, 560, 20, 44, { crownR: 56 }); rubberTree(k, p, 908, 1110, 520, 24, 45, { crownR: 64 });
  rambutanTree(k, p, 1010, 1170, 150, 46);
}
function vGround(k: C2, p: Pal) {
  const g = k.createLinearGradient(0, 1000, 0, 1990); g.addColorStop(0, pc(p, "#8a8650", "#0c1526")); g.addColorStop(1, pc(p, "#6a6038", "#060b16")); k.fillStyle = g;
  k.beginPath(); k.moveTo(-80, 1990); for (let x = -80; x <= 1160; x += 10) k.lineTo(x, fNear(x)); k.lineTo(1160, 1990); k.closePath(); k.fill();
  for (let i = 0; i < 360; i++) { const x = -60 + hash(i * 1.7) * 1200, y = fNear(x) + 6 + Math.pow(hash(i * 2.9), 1.3) * (1960 - fNear(x)), s = 0.35 + (y - 1040) / 800; lalang(k, p, x, y, (12 + 16 * hash(i)) * s, (hash(i * 5) - 0.5) * 0.8, 7000 + i, GRASS(p, i), Math.max(0.8, 1.2 * s), 5); }
  litter(k, p, -60, 1140, 1080, 1960, 380, 701, 1.1);
  // red laterite path with slipper prints going away (toward the hill)
  const N = 60; k.fillStyle = SOILR(p, 0); k.beginPath();
  for (let i = 0; i <= N; i++) { const q = i / N, [x, y] = vPathAt(q); k.lineTo(x - vPathW(q) / 2 + 6 * Math.sin(q * 20), y); }
  for (let i = N; i >= 0; i--) { const q = i / N, [x, y] = vPathAt(q); k.lineTo(x + vPathW(q) / 2 + 6 * Math.sin(q * 17 + 1), y); } k.closePath(); k.fill();
  for (let i = 0; i < 120; i++) { const q = hash(i * 3.7), [x, y] = vPathAt(q), w = vPathW(q); k.fillStyle = SOILR(p, i + 1); k.beginPath(); k.ellipse(x + (hash(i * 1.3) - 0.5) * w * 0.9, y + (hash(i * 2.1) - 0.5) * 8, 2 + 6 * (1 - q), 1 + 2 * (1 - q), 0, 0, TAU); k.fill(); } // clods
  if (lit(p)) { k.strokeStyle = "rgba(70,30,16,0.35)"; k.lineWidth = 1.2; k.beginPath(); for (let i = 0; i < 40; i++) { const q = hash(i * 5.3), [x, y] = vPathAt(q), w = vPathW(q); const xx = x + (hash(i * 7.1) - 0.5) * w; k.moveTo(xx, y); k.lineTo(xx + 10 * (1 - q), y + 2); } k.stroke(); } // ruts
  for (let i = 0; i < 26; i++) { const q = 0.04 + i * 0.034, [x, y] = vPathAt(q), [x2, y2] = vPathAt(q + 0.01), ang = Math.atan2(y2 - y, x2 - x), side = i % 2 ? 1 : -1, w = vPathW(q), s = lerp(74, 12, Math.pow(q, 0.8));
    if (Math.abs(q - 0.3) < 0.05) continue; slipperPrint(k, p, x + side * w * 0.16, y, s, ang + side * 0.08, lerp(1, 0.55, q)); }
  for (let i = 0; i < 5; i++) { const x = 140 + hash(i * 4.3) * 760, y = 1180 + hash(i * 2.1) * 500; k.fillStyle = pc(p, "#8a7a40", "#0a1222"); k.beginPath(); k.ellipse(x, y, 22, 10, hash(i) * 2, Math.PI, TAU); k.fill(); k.fillStyle = pc(p, "#e8dca8", "#141c30"); k.beginPath(); k.ellipse(x, y - 2, 16, 6, hash(i) * 2, Math.PI, TAU); k.fill(); } // old durian husks
  for (let i = 0; i < 12; i++) { k.fillStyle = pc(p, "#9a9284", "#10141e"); k.beginPath(); k.ellipse(-40 + hash(i * 4.1) * 1160, 1120 + hash(i * 2.3) * 800, 7 + 9 * hash(i), 4 + 4 * hash(i), 0, 0, TAU); k.fill(); }
}
function vTrunk(k: C2, p: Pal) {
  const { x, yb, w } = VIS.trunk;
  rubberTree(k, p, x, yb, -260, w, 77, { lean: 0.012, crownR: 260, panel: true });
  k.strokeStyle = RBARK(p, 2); for (let i = 0; i < 5; i++) { const sd = i % 2 ? 1 : -1; k.lineWidth = 16 - 2 * i; k.beginPath(); k.moveTo(x + sd * w * 0.2, yb - 10); k.quadraticCurveTo(x + sd * (w * 0.6 + 40 * i), yb + 10, x + sd * (w * 0.8 + 90 * i), yb + 30 + 10 * i); k.stroke(); } // roots
  // the old bark shaved smooth where the tally is
  k.fillStyle = pc(p, "rgba(200,186,156,0.28)", "rgba(40,52,80,0.3)"); k.beginPath(); k.ellipse(VIS.tally[0] + 62, VIS.tally[1] + 50, 74, 70, 0, 0, TAU); k.fill();
}
function vNear(k: C2, p: Pal) {
  for (let i = 0; i < 46; i++) { const x = -60 + hash(i * 4.7) * 1200, y = 1800 + hash(i * 2.1) * 200; lalang(k, p, x, y, 110 + 110 * hash(i), (hash(i * 3) - 0.5) * 0.6, 7600 + i, pc(p, ["#6e6c3a", "#7a7642", "#5e5e32"][i % 3], "#03060c"), 2.6, 9); }
  for (let i = 0; i < 8; i++) fernClump(k, -40 + hash(i * 6.1) * 1160, 1880 + hash(i * 2.7) * 120, 140 + 60 * hash(i), 0, 7700 + i, pc(p, "#4e6030", "#03060c"), 2.4);
}
export type VistaO = { tod: "dusk" | "dawn"; dusk?: number; trunk?: boolean; tallyN?: number; tallyProg?: number; mistK?: number; fire?: number };
/** the dusun vista. Pure function of t (negative t safe). */
export function drawVista(c: C2, p: Pal, L: LayerFn, t: number, o: VistaO) {
  const g0 = gust(t), dawn = o.tod === "dawn", ms = (o.mistK ?? 1), fire = o.fire ?? 0.5, dk = o.dusk ?? 0;
  L(0.3); cached(c, p, "h24_vsky_" + o.tod, -80, -80, 1240, 1400, 0.4, (k) => skyPaint(k, p, o.tod === "dusk" ? "dusk" : "dawn"));
  const sun = dawn ? VIS.sunDawn : VIS.sunDusk, sunY = sun[1] + (dawn ? -60 * sst(0, 3, t) : 26 * dk);
  sunDisc(c, p, sun[0], sunY, 30, 1, dawn ? "255,220,180" : "255,190,130");
  for (let i = 0; i < 5; i++) { const q = fmod((t + i * 2.7) / 12, 1); flyer(c, lerp(dawn ? -120 : 1200, dawn ? 1200 : -120, q), 380 + i * 50 + 36 * Math.sin(q * 6 + i), 7 + 2 * i, 0.5 + 0.5 * Math.sin(t * 8 + i * 1.7), pc(p, "#3a3028", "#04060e")); } // birds flying home / out
  { const q = fmod((t + 5) / 15, 1); hornbill(c, p, lerp(1240, -160, q), 520 + 40 * Math.sin(q * 4), 22, 0.5 + 0.5 * Math.sin(t * 3.1)); }
  L(0.42); cached(c, p, "h24_vfar", -80, 560, 1240, 520, 0.5, (k) => vFar(k, p));
  for (let i = 0; i < 7; i++) { const q = fmod(t * 0.05 + i / 7, 1); puff(c, p, 154 + q * 60 + 14 * Math.sin(q * 6 + i), 722 - q * 220, 10 + 40 * q, 0.22 * (1 - q)); } // smoke from the rubber smoke-house
  fogBand(c, p, 770, 70, (lit(p) ? 0.36 : 0.42) * ms * (0.7 + mist(Math.max(0, t))), t, 2, -100, 1180);
  if (dawn) fogBand(c, p, 740 - 30 * sst(0, 3, t), 90, (lit(p) ? 0.3 : 0.36) * ms, t * 1.4, 3, -100, 1180);
  L(0.55); cached(c, p, "h24_vhill", -80, 620, 1240, 560, 0.55, (k) => vHill(k, p));
  { const [px, py] = VIS.pondok; c.fillStyle = pc(p, "rgba(255,246,220,0.6)", "rgba(110,130,170,0.45)"); c.fillRect(px - 30, py - 50 + 1.5 * Math.sin(t * 0.7), 2, 2); } // zinc glint
  fogBand(c, p, 900, 90, (lit(p) ? 0.34 : 0.4) * ms * (0.7 + mist(Math.max(0, t))), t * 1.1, 4, -100, 1180);
  fogBand(c, p, 975, 60, (lit(p) ? 0.22 : 0.3) * ms, t * 0.8, 5, -100, 1180);
  L(0.8); cached(c, p, "h24_vmid", -80, 260, 1240, 940, 0.55, (k) => vMid(k, p));
  for (let i = 0; i < 4; i++) { const sw = 0.05 * Math.sin(t * 1.1 + i * 2) * (0.5 + g0); fruitBunch(c, p, 900 + i * 40 + 40 * sw, 950 + 30 * (i % 2) + 6 * sw, 12, 4600 + i); } // rambutan bunches swinging
  for (let i = 0; i < 10; i++) { const x = 120 + i * 30 + 10 * hash(i), y = 560 + 50 * hash(i * 2); leafS(c, x + (i > 4 ? 640 : 0), y, 24, -Math.PI / 2 + 0.35 * Math.sin(t * 0.9 + i) * (0.4 + g0) + (hash(i) - 0.5), 7, LEAFR(p, i)); } // rubber leaves stirring
  squirrel(c, p, 60, 800 + 24 * Math.sin(t * 0.33), 1.0, t);
  banana(c, p, 980, 1130, 190, 4700, 0.06 * Math.sin(t * 0.8) * (0.5 + g0));
  L(1); cached(c, p, "h24_vgnd", -80, 980, 1240, 1020, 0.55, (k) => vGround(k, p));
  { const [x, y] = vPathAt(0.3); puddle(c, p, x, y + 4, 64, 15, t, 11, dawn ? "dawn" : "dusk", 3); }
  for (let i = 0; i < 22; i++) { const x = -40 + i * 54 + 20 * hash(i * 2.2), y = 1080 + (i % 5) * 60 + 20 * hash(i); lalang(c, p, x, y, 26 + 18 * (y - 1040) / 300, 0.16 * Math.sin(t * 1.2 + i * 0.7) * (0.5 + g0), 7300 + i, GRASS(p, i + 2), 1.4, 6); }
  for (let i = 0; i < 4; i++) fernClump(c, [80, 520, 860, 980][i], [1240, 1300, 1260, 1420][i], 50 + 12 * i, 0.08 * Math.sin(t * 0.7 + i * 1.1) * (0.5 + g0), 7400 + i, FERN(p, i), 1.6);
  { const a = t * 0.8; butterfly(c, p, 620 + 160 * Math.sin(a * 0.7), 1180 + 60 * Math.sin(a * 1.2), 8, t, 2); }
  { const q = fmod(t / 6.5, 1); dragonfly(c, p, lerp(1180, -100, q), 1150 + 50 * Math.sin(q * 13) + 14 * Math.sin(t * 5), 16, t); }
  gnats(c, p, 640, 1100, 50, 8, t);
  fireflies(c, t, 14, 0, 1080, 900, 1300, 31, fire, 11);
  for (let i = 0; i < 6; i++) fallLeaf(c, p, t, i + 20, -60, 1140, 300, 1500, 6.5, 20);
  if (o.trunk !== false) {
    L(1.1); cached(c, p, "h24_vtrunk", -80, -300, 760, 1900, 0.55, (k) => vTrunk(k, p));
    const { x, yb, w } = VIS.trunk; tally(c, p, VIS.tally[0], VIS.tally[1], 96, o.tallyN ?? 7, o.tallyProg ?? 1, 1);
    { const [cx, cy] = cupOf(x, yb, -260, w); latexDrip(c, p, cx, cy, w * 0.3, t, 3); }
    antLine(c, x - 50, yb - 40, x - 30, 700, 12, t, pc(p, "#2a1810", "#03040a"), 0.035);
    cicada(c, p, x + 52, 700, 1.4, t, cricketsOn(Math.max(0, t)));
    web(c, p, x + 120, 1340, 42, t, 0.55, 0.6);
    for (let i = 0; i < 3; i++) fallLeaf(c, p, t, i + 60, 200, 700, 100, 1400, 5.5, 26);
  }
  L(1.3); cached(c, p, "h24_vnear", -80, 1680, 1240, 360, 0.45, (k) => vNear(k, p));
  for (let i = 0; i < 10; i++) { const x = -40 + i * 120 + 40 * hash(i * 5), y = 1880 + 100 * hash(i * 3); lalang(c, p, x, y, 180 + 100 * hash(i), 0.1 * Math.sin(t * 0.8 + i) * (0.5 + g0), 7800 + i, pc(p, "#5e5c30", "#03060c"), 2.8, 7); }
  fg(c, p, L, () => { for (let i = 0; i < 3; i++) leafS(c, 1150, -40 + i * 70, 280, Math.PI + 0.2 + i * 0.15 + 0.04 * Math.sin(t * 0.8 + i), 40, p.fig); }, 10);
}
export function vistaLights(t: number, tod: "dusk" | "dawn", dk = 0, bright = 1): Light[] {
  if (tod === "dawn") { const k2 = sst(0, 3, t); const s = VIS.sunDawn;
    return [spot(s[0], s[1] - 60 * k2, 1500, (0.42 + 0.14 * k2) * bright, SUNRISE), cone([s[0] - 300, s[1] - 100], [700, 1300], 240, 0.36 * bright, SUNRISE, 0.6), spot(VIS.pondok[0], VIS.pondok[1], 280, 0.3 * bright, DAWN), spot(540, 1500, 1000, 0.26 * bright, DAWN)]; }
  const col = mixRGB(AFTER, DUSK, dk), s = VIS.sunDusk;
  return [spot(s[0], s[1], 1500, 0.56 - 0.1 * dk, col), cone([1300, 520], [VIS.tally[0] + 60, VIS.tally[1] + 60], 200, 0.34 - 0.06 * dk, col, 0.55), spot(540, 1500, 1000, 0.26 - 0.06 * dk, col),
    spot(VIS.pondok[0], VIS.pondok[1] - 10, 260, 0.26, col), spot(VIS.tally[0] + 60, VIS.tally[1] + 50, 220, 0.2, WARM)];
}

// ================================================================== 1 HOOK (0-2.82): dusk in the hilly dusun. The tally of seven on the near
// rubber tree, slipper prints in the red mud leading away, the pondok small on the far hill; leaves fall, mist moves, fireflies start, the light
// goes from late afternoon to dusk. [dusun] slow push-in toward the pondok. LOOP FRAME = hook frame 0.
const [HA, HB] = SHOT_RANGE("hook"), H_DU = CUE("dusun");
export const HOOK_CAM0: Cam = { z: 1.06, cx: 540, cy: 960, rot: 0 };
export const HOOK_AMB = 0.3;
const hookDusk = (t: number) => sst(0, HB, t);
/** THE LOOP FRAME. Pure function of t (negative t safe: the dusk shift and the fireflies' rise act only for t > 0). */
export function drawDusunHook(c: C2, p: Pal, L: LayerFn, t: number) {
  const dk = hookDusk(t);
  drawVista(c, p, L, t, { tod: "dusk", dusk: dk, tallyN: 7, fire: 0.35 + 0.5 * dk });
}
export const hookLights = (t: number): Light[] => vistaLights(t, "dusk", hookDusk(t));
export const hookAmb = (t: number) => HOOK_AMB - 0.06 * hookDusk(t);
export const hookCam = (t: number): Cam => ({ z: move(t, H_DU, HB + 0.5, HOOK_CAM0.z, 1.3), cx: move(t, H_DU, HB + 0.5, HOOK_CAM0.cx, 660), cy: move(t, H_DU, HB + 0.5, HOOK_CAM0.cy, 860), rot: 0 });
function hookShot(): Shot {
  return { name: "hook", a: HA, b: HB, dust: 0.45, draw: (c, p, _u, t, L) => drawDusunHook(c, p, L, t), lights: (_u, t) => hookLights(t), amb: (_u, t) => hookAmb(t), cam: (_u, t) => hookCam(t) };
}

// ================================================================== 2 WHO (2.82-8.86): a) his farm on the slope in the afternoon: Yaakub walks down the
// red path (walkPhase) past banana and durian; b) [khamis] the farm hut post: a tear-off calendar KHAMIS 19 and a clock at 4; c) medium,
// tracking: he walks on down past the trunks; d) [getah] the nursery bed at the bottom: rubber seedlings in polybags; he looks them over.
const [WA, WB] = SHOT_RANGE("who"), W_KH = snap(CUE("khamis")), W_GE = snap(CUE("getah")), W_MI = snap((CUE("khamis") + CUE("getah")) / 2);
const kbY = (x: number) => 1236 + 0.15 * (x - 240);
const KB = { hut: [140, 1180] as P2, x0: 230 };
function kbFar(k: C2, p: Pal) {
  skyPaint(k, p, "pm", -80, -80, 1240, 1300);
  ridge(k, -80, 1160, 1100, (x) => 760 - 70 * Math.exp(-Math.pow((x - 760) / 260, 2)) - 30 * Math.sin(x * 0.006) - 6 * hash(Math.floor(x / 10)), HILL(p, 0));
  hillRows(k, p, -80, 1160, 1100, (x) => 760 - 70 * Math.exp(-Math.pow((x - 760) / 260, 2)) - 30 * Math.sin(x * 0.006), 8, 0.55, 21, pc(p, "#9a9c82", "#0e182e"));
  ridge(k, -80, 1160, 1560, (x) => 860 - 40 * Math.sin(x * 0.008 + 1) - 6 * hash(Math.floor(x / 10) + 9), HILL(p, 1));
  hillRows(k, p, -80, 1160, 1560, (x) => 860 - 40 * Math.sin(x * 0.008 + 1), 9, 0.7, 23, pc(p, "#8a8e74", "#0c1528"));
}
function kbMid(k: C2, p: Pal) {
  durianTree(k, p, 820, 1240, 240, 60, 51, { fruits: 3 }); durianTree(k, p, 1080, 1200, 300, 44, 52, { fruits: 2 });
  for (let i = 0; i < 4; i++) rubberTree(k, p, 520 + i * 80, 1140 + 10 * i, 640 + 20 * hash(i), 14, 53 + i, { crownR: 44 });
  // ground: the slope going down to the right
  const g = k.createLinearGradient(0, 1100, 0, 1990); g.addColorStop(0, pc(p, "#94904e", "#0c1526")); g.addColorStop(1, pc(p, "#6e663c", "#060b16")); k.fillStyle = g;
  k.beginPath(); k.moveTo(-80, 1990); k.lineTo(-80, kbY(-80) - 60); for (let x = -80; x <= 1160; x += 20) k.lineTo(x, kbY(x) - 50 - 10 * Math.sin(x * 0.01)); k.lineTo(1160, 1990); k.closePath(); k.fill();
  for (let i = 0; i < 300; i++) { const x = -60 + hash(i * 1.9) * 1200, y = kbY(x) - 40 + Math.pow(hash(i * 2.3), 1.2) * (1960 - kbY(x)), s = 0.5 + (y - 1100) / 900; lalang(k, p, x, y, (12 + 18 * hash(i)) * s, (hash(i * 5) - 0.5) * 0.8, 5000 + i, GRASS(p, i), 1.2 * s, 5); }
  // the red path down the slope
  k.fillStyle = SOILR(p, 1); k.beginPath(); k.moveTo(-80, kbY(-80) - 24); for (let x = -80; x <= 1160; x += 20) k.lineTo(x, kbY(x) - 22 + 4 * Math.sin(x * 0.03)); for (let x = 1160; x >= -80; x -= 20) k.lineTo(x, kbY(x) + 26 + 4 * Math.sin(x * 0.02 + 1)); k.closePath(); k.fill();
  for (let i = 0; i < 70; i++) { const x = -60 + hash(i * 3.1) * 1200, y = kbY(x) + (hash(i * 1.7) - 0.5) * 36; k.fillStyle = SOILR(p, i); k.beginPath(); k.ellipse(x, y, 3 + 5 * hash(i), 1.5 + 2 * hash(i), 0, 0, TAU); k.fill(); }
  litter(k, p, -60, 1140, 1180, 1960, 240, 811, 1.1);
  // his farm hut (top left): stilts, plank walls, zinc roof, a plastic chair, a hoe leaning
  const [hx, hy] = KB.hut; k.fillStyle = shade(p, 0.4); k.beginPath(); k.ellipse(hx, hy + 6, 190, 18, 0, 0, TAU); k.fill();
  k.fillStyle = WOOD(p); k.fillRect(hx - 170, hy - 300, 300, 250); if (lit(p)) { k.strokeStyle = "rgba(50,30,14,0.45)"; k.lineWidth = 1; k.beginPath(); for (let x = hx - 166; x < hx + 130; x += 16) { k.moveTo(x, hy - 300); k.lineTo(x, hy - 50); } k.stroke(); }
  k.fillStyle = pc(p, "#2a1e14", "#04060c"); k.fillRect(hx - 40, hy - 250, 70, 200);
  k.strokeStyle = WOOD2(p); k.lineWidth = 12; k.beginPath(); for (const x of [hx - 170, hx + 130, hx + 190]) { k.moveTo(x, hy); k.lineTo(x, hy - 330); } k.stroke();
  k.fillStyle = ZINC(p); poly(k, [[hx - 220, hy - 300], [hx - 150, hy - 400], [hx + 180, hy - 400], [hx + 250, hy - 300]]); k.fill();
  k.save(); k.clip(); k.strokeStyle = pc(p, "rgba(60,58,50,0.45)", "rgba(0,0,0,0.35)"); k.lineWidth = 1.2; k.beginPath(); for (let x = hx - 220; x < hx + 250; x += 9) { k.moveTo(x, hy - 300); k.lineTo(x + 8, hy - 400); } k.stroke(); k.fillStyle = RUST(p); k.globalAlpha = 0.4; for (let i = 0; i < 6; i++) k.fillRect(hx - 200 + hash(i * 2.2) * 420, hy - 390 + 80 * hash(i), 10, 30); k.globalAlpha = 1; k.restore();
  k.strokeStyle = WOOD2(p); k.lineWidth = 5; k.beginPath(); k.moveTo(hx + 160, hy); k.lineTo(hx + 210, hy - 190); k.stroke(); k.fillStyle = pc(p, "#6a6a66", "#0a0e18"); k.fillRect(hx + 196, hy - 196, 30, 14); // hoe
  k.fillStyle = pc(p, "#4a6a8a", "#0c1428"); k.fillRect(hx + 30, hy - 80, 50, 8); k.fillRect(hx + 34, hy - 72, 6, 70); k.fillRect(hx + 70, hy - 72, 6, 70); k.fillRect(hx + 30, hy - 130, 8, 58); // plastic chair
  // a little motorbike by the hut
  { const mx = 360, my = kbY(360) - 30; k.fillStyle = pc(p, "#2a2622", "#03050a"); k.beginPath(); k.arc(mx - 60, my, 24, 0, TAU); k.arc(mx + 60, my, 24, 0, TAU); k.fill(); k.fillStyle = pc(p, "#8a2a24", "#120c18"); poly(k, [[mx - 70, my - 30], [mx + 40, my - 40], [mx + 70, my - 70], [mx + 60, my - 30], [mx - 30, my - 20]]); k.fill(); k.fillStyle = pc(p, "#1e1a16", "#02040a"); k.fillRect(mx - 70, my - 46, 70, 12); k.strokeStyle = k.fillStyle; k.lineWidth = 5; k.beginPath(); k.moveTo(mx + 60, my); k.lineTo(mx + 52, my - 80); k.lineTo(mx + 30, my - 84); k.stroke(); }
}
function kbNear(k: C2, p: Pal) {
  for (let i = 0; i < 40; i++) lalang(k, p, -60 + hash(i * 3.1) * 1200, 1820 + 160 * hash(i), 110 + 90 * hash(i * 2), (hash(i) - 0.5) * 0.6, 5600 + i, pc(p, "#5e6a3a", "#03070f"), 2.6, 8);
  for (let i = 0; i < 6; i++) fernClump(k, -40 + hash(i * 6.1) * 1160, 1900 + hash(i * 2.7) * 100, 150 + 60 * hash(i), 0, 5700 + i, pc(p, "#3e4c22", "#02050c"), 2.4);
}
function drawKebun(c: C2, p: Pal, L: LayerFn, t: number, ph: number) {
  const g0 = gust(t);
  L(0.4); cached(c, p, "h24_kb_far", -80, -80, 1240, 1640, 0.4, (k) => kbFar(k, p));
  sunDisc(c, p, 960, 300, 26, 0.9);
  for (let i = 0; i < 4; i++) { const q = fmod((t + i * 2.9) / 10, 1); flyer(c, lerp(-140, 1220, q), 300 + i * 60 + 30 * Math.sin(q * 6 + i), 8 + i, 0.5 + 0.5 * Math.sin(t * 8 + i), pc(p, "#3a3028", "#04060e")); }
  fogBand(c, p, 880, 90, lit(p) ? 0.24 : 0.3, t, 2, -100, 1180);
  L(1); cached(c, p, "h24_kb_mid", -80, -20, 1240, 2010, 0.5, (k) => kbMid(k, p));
  for (let i = 0; i < 3; i++) { const sw = 0.05 * Math.sin(t * 1.1 + i * 2) * (0.5 + g0); durianFruit(c, p, [760, 900, 860][i] + 40 * sw, [560, 600, 700][i], [14, 16, 12][i], sw * 2); }
  banana(c, p, 440, kbY(440) - 50, 260, 5100, 0.06 * Math.sin(t * 0.8) * (0.5 + g0)); banana(c, p, -20, kbY(-20) - 40, 300, 5110, 0.06 * Math.sin(t * 0.7 + 1) * (0.5 + g0));
  chickens(c, p, 40, kbY(40) + 80, 3, t, 0.9);
  for (let i = 0; i < 6; i++) { const q = fmod(t * 0.07 + i / 6, 1); puff(c, p, 600 + 30 * Math.sin(q * 5 + i) + q * 60, kbY(600) - 10 - q * 300, 14 + 40 * q, 0.2 * (1 - q)); } // smouldering leaf pile
  { const x = 600, y = kbY(600) + 10; c.fillStyle = LITR(p, 1); c.beginPath(); c.ellipse(x, y, 40, 12, 0, Math.PI, TAU); c.fill(); if (DK(p)) glowDot(c, x, y - 4, 26, 0.3 + 0.1 * Math.sin(t * 3), "255,120,60"); }
  // Yaakub walking down the path
  const Hh = YK_W, x = KB.x0 + ykWalk(ph, Hh), y = kbY(x);
  groundShadow(c, p, x + 0.05 * Hh, y + 3, 0.16 * Hh, 0.02 * Hh, 0.35);
  yaakub(c, p, x, y, Hh, { dir: 1, walk: ph, stride: YK_STRIDE, head: 0.08, lean: 0.04, gripF: "relaxed", idle: { t, seed: YK_SEED, amount: 0.3 } }, t);
  for (let i = 0; i < 18; i++) lalang(c, p, -40 + i * 66 + 20 * hash(i), kbY(-40 + i * 66) + 60 + 70 * hash(i * 3), 34 + 24 * hash(i), 0.14 * Math.sin(t * 1.1 + i) * (0.5 + g0), 5300 + i, GRASS(p, i), 1.5, 6);
  for (let i = 0; i < 2; i++) { const a = t * 0.8 + i * 2.7; butterfly(c, p, 700 + 160 * Math.sin(a * 0.7 + i), 1320 + 60 * Math.sin(a * 1.3 + i), 9, t, i); }
  { const q = fmod(t / 5.5, 1); dragonfly(c, p, lerp(1180, -120, q), 1180 + 50 * Math.sin(q * 11), 17, t); }
  gnats(c, p, 300, 980, 50, 7, t); specks(c, p, t, 20, 200, 1000, 500, 1300, 41, 0.28);
  for (let i = 0; i < 4; i++) fallLeaf(c, p, t, i + 30, 500, 1100, 300, 1500, 6, 20);
  fogBand(c, p, 1500, 70, lit(p) ? 0.1 : 0.16, t * 0.7, 9, -100, 1180);
  L(1.25); cached(c, p, "h24_kb_near", -80, 1700, 1240, 340, 0.45, (k) => kbNear(k, p));
  fg(c, p, L, () => { for (let i = 0; i < 3; i++) leafS(c, -70, 200 + i * 80, 280, 0.2 - i * 0.12 + 0.04 * Math.sin(t * 0.8 + i), 38, p.fig); }, 9);
}
// b) the calendar on the hut post
function calWall(k: C2, p: Pal) {
  // through the doorway: the dusun slope, blurred (cachedBlur), the plank wall framing
  skyPaint(k, p, "pm", -80, -80, 1240, 1300);
  ridge(k, -80, 1160, 1300, (x) => 820 - 60 * Math.sin(x * 0.006 + 1), HILL(p, 1));
  k.fillStyle = pc(p, "#8e8a52", "#0c1526"); k.fillRect(-80, 1080, 1240, 900);
  for (let i = 0; i < 6; i++) rubberTree(k, p, 620 + i * 90, 1150, 520, 16, 900 + i, { crownR: 50 });
  durianTree(k, p, 1000, 1200, 300, 50, 905, { fruits: 2 });
}
function calPost(k: C2, p: Pal) {
  k.fillStyle = WOOD(p); k.fillRect(-80, -80, 600, 2100); // plank wall (left)
  if (lit(p)) { k.strokeStyle = "rgba(50,30,14,0.45)"; k.lineWidth = 1.5; k.beginPath(); for (let x = -70; x < 520; x += 54) { k.moveTo(x, -80); k.lineTo(x + 2, 2020); } k.stroke(); k.strokeStyle = "rgba(50,30,14,0.22)"; k.lineWidth = 1; k.beginPath(); for (let i = 0; i < 140; i++) { const x = -70 + hash(i * 2.1) * 590, y = hash(i * 3.3) * 2000; k.moveTo(x, y); k.quadraticCurveTo(x + 6, y + 30, x + 2, y + 70); } k.stroke(); }
  k.fillStyle = WOOD2(p); k.fillRect(500, -80, 70, 2100); // the door post
  for (let i = 0; i < 8; i++) { k.fillStyle = pc(p, "#3a2e22", "#04060c"); k.beginPath(); k.arc(40 + (i % 2) * 400, 200 + i * 230, 4, 0, TAU); k.fill(); } // nails
  // calendar board: the backing card, the red band, blank page rows below the date
  const cx = 110, cy = 560, cw = 330, ch = 470;
  k.fillStyle = shade(p, 0.35); k.fillRect(cx + 10, cy + 12, cw, ch);
  k.fillStyle = pc(p, "#c43a2a", "#1a1022"); k.fillRect(cx, cy, cw, 70);
  txt(k, "MEI 2022", cx + cw / 2, cy + 37, 34, pc(p, "#f6efe0", "#3a4466"), "center", 800);
  k.fillStyle = pc(p, "#f4eee0", "#1c2640"); k.fillRect(cx, cy + 70, cw, ch - 70);
  txt(k, "19", cx + cw / 2, cy + 210, 190, pc(p, "#c43a2a", "#3a2a44"), "center", 900);
  txt(k, "KHAMIS", cx + cw / 2, cy + 345, 58, pc(p, "#1a120c", "#46507a"), "center", 900);
  k.strokeStyle = pc(p, "rgba(40,30,20,0.25)", "rgba(80,96,140,0.3)"); k.lineWidth = 1.5; k.beginPath(); for (let i = 0; i < 3; i++) { k.moveTo(cx + 40, cy + 400 + i * 18); k.lineTo(cx + cw - 40, cy + 400 + i * 18); } k.stroke();
  k.fillStyle = pc(p, "#3a2e22", "#04060c"); k.beginPath(); k.arc(cx + cw / 2, cy - 30, 6, 0, TAU); k.fill(); k.strokeStyle = pc(p, "#4a3a2a", "#04060c"); k.lineWidth = 2; k.beginPath(); k.moveTo(cx + 30, cy); k.lineTo(cx + cw / 2, cy - 30); k.lineTo(cx + cw - 30, cy); k.stroke(); // hanging string
}
function drawCalendar(c: C2, p: Pal, L: LayerFn, t: number, ph: number) {
  const g0 = gust(t);
  L(0.5); cachedBlur(c, p, "h24_cal_out", -80, -80, 1240, 2100, 0.35, 4, (k) => calWall(k, p));
  // Yaakub far down the slope through the doorway, small and soft (walking away)
  c.save(); c.filter = "blur(2.5px)"; { const Hh = 330, x = 720 + ykWalk(ph, Hh) * 0.5, y = 1240; yaakub(c, p, x, y, Hh, { dir: 1, walk: ph, stride: YK_STRIDE, head: 0.08, idle: { t, seed: YK_SEED, amount: 0.3 } }, t); } c.restore(); c.filter = "none";
  sunDisc(c, p, 930, 380, 22, 0.8);
  fogBand(c, p, 1000, 80, lit(p) ? 0.24 : 0.3, t, 6, 500, 1180);
  L(1); cached(c, p, "h24_cal_post", -80, -80, 660, 2100, 0.6, (k) => calPost(k, p));
  // the last torn page stubs flutter, the clock on the post (4 o'clock), a cicak on the planks, a web in the corner
  for (let i = 0; i < 5; i++) { const fl = 0.06 * Math.sin(t * 3.1 + i * 1.3) * (0.4 + g0); c.save(); c.translate(140 + i * 66, 634); c.rotate(fl); c.fillStyle = pc(p, "#ece4d2", "#1a2440"); c.fillRect(0, -8, 52, 10); c.restore(); }
  { const fl = 0.08 + 0.05 * Math.sin(t * 2.3) * (0.5 + g0); c.save(); c.translate(275, 1030); c.rotate(fl); c.fillStyle = pc(p, "#e4dcc8", "#18223c"); poly(c, [[-160, 0], [160, 0], [150, 24 + 6 * Math.sin(t * 2)], [-150, 20]]); c.fill(); c.restore(); } // the page under, lifting
  { const cx = 760, cy = 700, r = 108; c.fillStyle = shade(p, 0.35); c.beginPath(); c.arc(cx + 8, cy + 10, r, 0, TAU); c.fill(); c.fillStyle = pc(p, "#2a2a2c", "#04060c"); c.beginPath(); c.arc(cx, cy, r, 0, TAU); c.fill(); c.fillStyle = pc(p, "#f4efe2", "#1c2640"); c.beginPath(); c.arc(cx, cy, r * 0.86, 0, TAU); c.fill();
    c.strokeStyle = pc(p, "#1a120c", "#46507a"); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; c.lineWidth = i % 3 ? 2 : 5; c.beginPath(); c.moveTo(cx + Math.cos(a) * r * 0.72, cy + Math.sin(a) * r * 0.72); c.lineTo(cx + Math.cos(a) * r * 0.8, cy + Math.sin(a) * r * 0.8); c.stroke(); }
    const hand = (a: number, Lh: number, w: number) => { c.lineWidth = w; c.lineCap = "round"; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.sin(a) * Lh, cy - Math.cos(a) * Lh); c.stroke(); c.lineCap = "butt"; };
    const sec = Math.floor(t) + settle(t, Math.floor(t), Math.floor(t) + 0.25, 0, 1, 0.2);
    hand((4 / 12) * TAU + 0.02, r * 0.45, 7); hand((1 / 60) * TAU * 1, r * 0.66, 5); c.strokeStyle = pc(p, "#c43a2a", "#3a2a44"); hand((sec / 60) * TAU, r * 0.72, 2); c.fillStyle = c.strokeStyle; c.beginPath(); c.arc(cx, cy, 6, 0, TAU); c.fill(); }
  { const q = sst(W_KH, W_MI, t), x = 470 - 30 * q, y = 1250 - 120 * q + 6 * Math.sin(t * 2); c.save(); c.translate(x, y); c.rotate(-1.3); c.fillStyle = pc(p, "#8a7a5a", "#060a14"); c.beginPath(); c.ellipse(0, 0, 22, 8, 0, 0, TAU); c.fill(); c.beginPath(); c.arc(24, 0, 7, 0, TAU); c.fill(); c.strokeStyle = c.fillStyle as string; c.lineWidth = 3; c.beginPath(); c.moveTo(-20, 0); c.quadraticCurveTo(-40, 6 * Math.sin(t * 3), -54, 2); for (const s of [-1, 1]) { c.moveTo(12, 0); c.lineTo(16, s * 16); c.moveTo(-10, 0); c.lineTo(-14, s * 16); } c.stroke(); c.restore(); } // cicak on the wall
  web(c, p, 470, 160, 60, t, 0.6, 0.5); antLine(c, 535, 1900, 535, 300, 10, t, pc(p, "#2a1810", "#03040a"), 0.03);
  specks(c, p, t, 30, 520, 1080, 300, 1400, 51, 0.4);
  for (let i = 0; i < 3; i++) fallLeaf(c, p, t, i + 70, 600, 1080, 200, 1500, 5, 18);
  fg(c, p, L, () => { c.fillRect(980, -100, 140, 2200); }, 12);
}
// c) medium tracking walk past trunks
const WC_X = 430;
function wcBack(k: C2, p: Pal) {
  skyPaint(k, p, "pm", -200, -80, 2600, 1300);
  ridge(k, -200, 2400, 1300, (x) => 880 - 60 * Math.sin(x * 0.004 + 1) - 20 * Math.sin(x * 0.013), HILL(p, 1)); hillRows(k, p, -200, 2400, 1300, (x) => 880 - 60 * Math.sin(x * 0.004 + 1) - 20 * Math.sin(x * 0.013), 9, 0.8, 61, pc(p, "#8a8e74", "#0c1528"));
  for (let i = 0; i < 14; i++) rubberTree(k, p, -150 + i * 190 + 60 * hash(i), 1240, 420 + 80 * hash(i * 2), 20 + 8 * hash(i), 620 + i, { crownR: 70 });
}
function wcGround(k: C2, p: Pal) {
  const g = k.createLinearGradient(0, 1180, 0, 2000); g.addColorStop(0, pc(p, "#94904e", "#0c1526")); g.addColorStop(1, pc(p, "#6e663c", "#060b16")); k.fillStyle = g; k.fillRect(-200, 1200, 3200, 820);
  for (let i = 0; i < 380; i++) { const x = -200 + hash(i * 1.9) * 3200, y = 1210 + Math.pow(hash(i * 2.3), 1.2) * 780; lalang(k, p, x, y, (14 + 26 * hash(i)) * (0.6 + (y - 1200) / 700), (hash(i * 5) - 0.5) * 0.8, 6000 + i, GRASS(p, i), 1.4, 5); }
  k.fillStyle = SOILR(p, 2); k.beginPath(); k.moveTo(-200, 1680); for (let x = -200; x <= 3000; x += 30) k.lineTo(x, 1672 + 6 * Math.sin(x * 0.02)); for (let x = 3000; x >= -200; x -= 30) k.lineTo(x, 1760 + 6 * Math.sin(x * 0.017 + 1)); k.closePath(); k.fill();
  litter(k, p, -200, 3000, 1220, 1990, 500, 621, 1.3);
  for (let i = 0; i < 6; i++) durianTree(k, p, 100 + i * 520 + 120 * hash(i), 1300, -500, 70 + 20 * hash(i), 640 + i, { fruits: 2 });
}
function drawWhoTrack(c: C2, p: Pal, L: LayerFn, t: number, ph: number) {
  const Hh = YK_M, ph0 = walkPh(WA, W_MI), d = ykWalk(ph - ph0, Hh), g0 = gust(t);
  const lay = (dd: number, f: number) => { L(dd); c.translate(-d * f, 0); };
  lay(0.4, 0.25); cached(c, p, "h24_wc_back", -200, -80, 2600, 1400, 0.4, (k) => wcBack(k, p));
  sunDisc(c, p, 980 + d * 0.25, 280, 24, 0.9);
  fogBand(c, p, 1150, 90, lit(p) ? 0.26 : 0.32, t, 3, -200, 2400);
  lay(1, 1); cached(c, p, "h24_wc_gnd", -200, -520, 3200, 2540, 0.38, (k) => wcGround(k, p));
  for (let i = 0; i < 16; i++) { const x = WC_X - 300 + i * 90 + 30 * hash(i), y = 1640 + 30 * hash(i * 2); lalang(c, p, x + d, y, 40 + 20 * hash(i), 0.15 * Math.sin(t * 1.1 + i) * (0.5 + g0), 6400 + i, GRASS(p, i), 1.6, 6); }
  for (let i = 0; i < 3; i++) { const q = fmod(t / 4 + i / 3, 1); fallLeaf(c, p, t, i + 80, WC_X - 400 + d, WC_X + 600 + d, 200, 1700, 4.5, 24); void q; }
  { const a = t * 0.9; butterfly(c, p, WC_X + 300 + d + 120 * Math.sin(a * 0.7), 1400 + 60 * Math.sin(a * 1.3), 10, t, 1); }
  L(1); const y = 1716;
  groundShadow(c, p, WC_X + 0.05 * Hh, y + 3, 0.16 * Hh, 0.02 * Hh, 0.35);
  yaakub(c, p, WC_X, y, Hh, { dir: 1, walk: ph, stride: YK_STRIDE, head: 0.1, lean: 0.04, gripF: "relaxed", idle: { t, seed: YK_SEED, amount: 0.3 } }, t);
  specks(c, p, t, 24, 0, 1080, 400, 1500, 61, 0.3); gnats(c, p, 760, 900, 60, 8, t);
  lay(1.4, 1.5); for (let i = 0; i < 4; i++) { const x = 200 + i * 700; c.save(); c.filter = "blur(8px)"; c.fillStyle = p.fig; c.fillRect(x, -200, 80, 2400); c.restore(); c.filter = "none"; }
  for (let i = 0; i < 12; i++) { const x = -100 + i * 260 + 60 * hash(i * 5); lalang(c, p, x, 2000, 220 + 80 * hash(i), 0.1 * Math.sin(t * 0.8 + i) * (0.5 + g0), 6600 + i, pc(p, "#4e5a30", "#02050c"), 3, 8); }
}
// d) the nursery bed of rubber seedlings in polybags
const NB = { gy: 1420, man: { x: 250, y: 1440 } };
function nbBack(k: C2, p: Pal) {
  skyPaint(k, p, "pm", -80, -80, 1240, 1300);
  ridge(k, -80, 1160, 1200, (x) => 820 - 50 * Math.sin(x * 0.007 + 2), HILL(p, 1)); hillRows(k, p, -80, 1160, 1200, (x) => 820 - 50 * Math.sin(x * 0.007 + 2), 8, 0.7, 71, pc(p, "#8a8e74", "#0c1528"));
  for (let i = 0; i < 9; i++) rubberTree(k, p, -40 + i * 140 + 40 * hash(i), 1140, 440 + 90 * hash(i), 18 + 6 * hash(i), 700 + i, { crownR: 60 });
  const g = k.createLinearGradient(0, 1100, 0, 1990); g.addColorStop(0, pc(p, "#8e8a52", "#0c1526")); g.addColorStop(1, pc(p, "#6a6038", "#060b16")); k.fillStyle = g; k.fillRect(-80, 1120, 1240, 880);
  for (let i = 0; i < 200; i++) lalang(k, p, -60 + hash(i * 3.1) * 1200, 1130 + Math.pow(hash(i * 1.7), 1.3) * 840, 14 + 20 * hash(i), (hash(i * 5) - 0.5) * 0.7, 7100 + i, GRASS(p, i), 1.3, 5);
  // shade-net frame (poles + sagging net)
  k.strokeStyle = WOOD2(p); k.lineWidth = 8; k.beginPath(); for (const x of [380, 700, 1020]) { k.moveTo(x, 1460); k.lineTo(x, 840); } k.moveTo(360, 850); k.lineTo(1100, 830); k.stroke();
}
export function seedling(c: C2, p: Pal, x: number, y: number, s: number, seed: number, sway = 0) {
  c.fillStyle = pc(p, "#1e1c1a", "#02040a"); c.beginPath(); c.moveTo(x - s * 0.22, y - s * 0.32); c.lineTo(x + s * 0.22, y - s * 0.32); c.lineTo(x + s * 0.2, y); c.quadraticCurveTo(x, y + s * 0.05, x - s * 0.2, y); c.closePath(); c.fill(); // polybag
  if (lit(p)) { c.strokeStyle = "rgba(255,255,250,0.25)"; c.lineWidth = 1; c.beginPath(); c.moveTo(x - s * 0.14, y - s * 0.3); c.lineTo(x - s * 0.12, y - s * 0.04); c.stroke(); }
  c.fillStyle = SOILR(p, 3); c.beginPath(); c.ellipse(x, y - s * 0.32, s * 0.21, s * 0.05, 0, 0, TAU); c.fill();
  const tx = x + sway * s * 0.3, ty = y - s * 1.2; c.strokeStyle = pc(p, "#6a5a3a", "#060a14"); c.lineWidth = Math.max(1, s * 0.04); c.beginPath(); c.moveTo(x, y - s * 0.32); c.quadraticCurveTo(x, y - s * 0.8, tx, ty); c.stroke();
  for (let tier = 0; tier < 2; tier++) { const q = tier ? 1 : 0.62, bx = lerp(x, tx, q), by = lerp(y - s * 0.32, ty, q); for (let j = 0; j < 3; j++) leafS(c, bx, by, s * (0.34 - tier * 0.06), -Math.PI / 2 + (j - 1) * 0.9 + sway * 0.5 + (hash(seed + j + tier) - 0.5) * 0.3, s * 0.08, LEAFR(p, seed + j + tier)); }
}
function nbBeds(k: C2, p: Pal) {
  for (let r = 0; r < 4; r++) { const yb = 1380 + r * 140, s = 70 + 22 * r; k.fillStyle = SOILR(p, r); k.fillRect(420 - r * 40, yb - 10, 760 + r * 60, 26); for (let i = 0; i < 9; i++) seedling(k, p, 460 - r * 40 + i * (s * 0.95) + 10 * hash(i + r * 9), yb + 6 * hash(i * 3 + r), s, 800 + r * 13 + i); }
  for (let i = 0; i < 40; i++) { k.fillStyle = pc(p, "rgba(40,30,20,0.3)", "rgba(0,0,0,0.3)"); k.fillRect(420 + hash(i * 2.2) * 700, 1360 + hash(i * 1.3) * 460, 10, 3); }
}
function drawNursery(c: C2, p: Pal, L: LayerFn, t: number) {
  const g0 = gust(t);
  L(0.5); cached(c, p, "h24_nb_back", -80, -80, 1240, 2080, 0.45, (k) => nbBack(k, p));
  sunDisc(c, p, 980, 320, 24, 0.85);
  fogBand(c, p, 1060, 80, lit(p) ? 0.24 : 0.3, t, 7, -100, 1180);
  // the net sagging and breathing in the wind
  c.fillStyle = pc(p, "rgba(40,70,40,0.42)", "rgba(10,20,30,0.5)"); c.beginPath(); c.moveTo(360, 850); for (let x = 360; x <= 1100; x += 20) c.lineTo(x, 850 - (x - 360) * 0.027 + 26 * Math.sin(((x - 360) / 320) * Math.PI) * (0.8 + 0.2 * Math.sin(t * 0.9 + x * 0.004) * (0.5 + g0))); c.lineTo(1100, 830); c.closePath(); c.fill();
  if (lit(p)) { c.strokeStyle = "rgba(30,50,30,0.35)"; c.lineWidth = 1; c.beginPath(); for (let x = 370; x < 1100; x += 18) { c.moveTo(x, 850 - (x - 360) * 0.027); c.lineTo(x + 4, 850 - (x - 360) * 0.027 + 26 * Math.sin(((x - 360) / 320) * Math.PI)); } c.stroke(); }
  for (let i = 0; i < 4; i++) { const q = fmod(t / 1.4 + i * 0.27, 1), x = 460 + i * 160; c.fillStyle = pc(p, "rgba(240,244,250,0.7)", "rgba(140,160,200,0.5)"); c.beginPath(); c.arc(x, lerp(880, 1360, q * q), 2.2, 0, TAU); c.fill(); } // drips from the net
  L(1); cached(c, p, "h24_nb_beds", -80, 1000, 1240, 1000, 0.55, (k) => nbBeds(k, p));
  for (let i = 0; i < 12; i++) { const r = i % 4, s = 70 + 22 * r, x = 470 - r * 40 + (i % 3) * 3 * s + 40, y = 1380 + r * 140; seedling(c, p, x, y, s, 900 + i, 0.08 * Math.sin(t * 1.4 + i * 0.9) * (0.4 + g0)); } // a few seedlings stirring
  { const x = 940, y = 1700; c.fillStyle = pc(p, "#4a8a4a", "#0c1a20"); rr(c, x - 50, y - 70, 90, 70, 10); c.fill(); c.strokeStyle = c.fillStyle as string; c.lineWidth = 8; c.beginPath(); c.moveTo(x + 40, y - 50); c.lineTo(x + 110, y - 110); c.stroke(); c.beginPath(); c.arc(x - 6, y - 76, 26, Math.PI, TAU); c.lineWidth = 5; c.stroke(); } // watering can
  { c.strokeStyle = pc(p, "#2a6a3a", "#0a1420"); c.lineWidth = 7; c.beginPath(); c.moveTo(-60, 1820); c.bezierCurveTo(200, 1760, 300, 1880, 520, 1840); c.stroke(); const q = fmod(t / 0.9, 1); c.fillStyle = pc(p, "rgba(240,244,250,0.8)", "rgba(140,160,200,0.5)"); c.beginPath(); c.arc(524, 1846 + q * 30, 2.5, 0, TAU); c.fill(); } // hose dripping
  { const Hh = 860; groundShadow(c, p, NB.man.x + 40, NB.man.y + 3, 0.16 * Hh, 0.02 * Hh, 0.35);
    yaakub(c, p, NB.man.x, NB.man.y, Hh, { dir: 1, head: 0.42 + 0.03 * Math.sin(t * 0.7), lean: 0.16, gripF: "relaxed", gripB: "relaxed", breath: (t * TAU) / 3.4, idle: { t, seed: YK_SEED, amount: 0.25 } }, t); }
  cricket(c, p, 700, 1560, 18, Math.pow(pos(Math.sin(t * 9)), 2) * 0.4); butterfly(c, p, 820 + 80 * Math.sin(t * 0.6), 1220 + 30 * Math.sin(t * 1.1), 9, t, 0);
  { c.fillStyle = pc(p, "#3a3028", "#04060e"); const bx = 700, by = 840 - 4 * Math.pow(pos(Math.sin(t * 2.3)), 4); c.beginPath(); c.ellipse(bx, by, 12, 8, 0, 0, TAU); c.fill(); c.beginPath(); c.arc(bx + 10, by - 8, 5, 0, TAU); c.fill(); } // bird on the pole
  gnats(c, p, 620, 1180, 50, 7, t); specks(c, p, t, 18, 380, 1080, 860, 1360, 71, 0.3);
  fg(c, p, L, () => { for (let i = 0; i < 3; i++) leafS(c, 1150, 1700 + i * 60, 260, Math.PI + 0.3 + i * 0.12 + 0.04 * Math.sin(t * 0.8 + i), 36, p.fig); }, 9);
}
function drawWho(c: C2, p: Pal, _u: number, t: number, L: LayerFn) {
  const ph = walkPh(WA, t);
  if (t < W_KH) drawKebun(c, p, L, t, ph);
  else if (t < W_MI) drawCalendar(c, p, L, t, ph);
  else if (t < W_GE) drawWhoTrack(c, p, L, t, ph);
  else drawNursery(c, p, L, t);
}
const whoLights = (_u: number, t: number): Light[] => {
  if (t < W_KH) return [spot(960, 300, 1500, 0.52, AFTER), cone([1250, 150], [400, 1300], 260, 0.38, AFTER, 0.55), spot(KB.x0 + 200, 1250, 520, 0.24, AFTER), spot(540, 1600, 900, 0.28, AFTER)];
  if (t < W_MI) return [spot(930, 380, 1300, 0.5, AFTER), cone([1200, 200], [280, 800], 240, 0.42, AFTER, 0.6), spot(275, 790, 380, 0.3, AFTER), spot(760, 700, 260, 0.22, AFTER)];
  if (t < W_GE) return [spot(980, 280, 1500, 0.5, AFTER), cone([1200, 100], [WC_X, 1100], 260, 0.4, AFTER, 0.5), spot(WC_X + 40, 1000, 560, 0.3, AFTER), spot(540, 1700, 900, 0.26, AFTER)];
  return [spot(980, 320, 1500, 0.5, AFTER), cone([1250, 200], [700, 1500], 260, 0.36, AFTER, 0.55), spot(700, 1500, 600, 0.32, AFTER), spot(NB.man.x + 60, 1000, 460, 0.24, AFTER)];
};
const whoCam = cutsCam([
  { a: WA - 0.3, z0: 1.12, z1: 1.18, cx0: 470, cy0: 1060, cx1: 520, cy1: 1080 },
  { a: W_KH, z0: 1.1, z1: 1.16, cx0: 470, cy0: 860, cx1: 450, cy1: 850 },
  { a: W_MI, z0: 1.06, z1: 1.08, cx0: 520, cy0: 1000, cx1: 520, cy1: 990 },
  { a: W_GE, z0: 1.12, z1: 1.18, cx0: 560, cy0: 1200, cx1: 580, cy1: 1220 },
], WB);

// ================================================================== 3 LOST (8.86-10.29): a) identical rubber rows in every direction, paths that split;
// he stops, breathes (breathPhase), looks one way, then the other. b) [jalan] the camera rises: the dusun is a maze of hills.
const [LA, LB] = SHOT_RANGE("lost"), LO_JA = snap(CUE("jalan")), LO_TU = (LA + CUE("jalan")) / 2;
const VP: P2 = [560, 860];
function lrRows(k: C2, p: Pal) {
  skyPaint(k, p, "dusk", -80, -80, 1240, 1100);
  const g = k.createLinearGradient(0, 840, 0, 1990); g.addColorStop(0, pc(p, "#7a764a", "#0a1222")); g.addColorStop(1, pc(p, "#5a5030", "#050a14")); k.fillStyle = g; k.fillRect(-80, 840, 1240, 1160);
  litter(k, p, -80, 1160, 880, 1990, 900, 911, 1.4);
  // the paths: red ribbons from the foreground fanning to the vanishing point (identical, splitting)
  k.globalAlpha = 0.55; for (let j = -3; j <= 3; j++) { const bx = 540 + j * 420; k.fillStyle = SOILR(p, j + 4); k.beginPath(); k.moveTo(bx - 70, 2000); k.lineTo(VP[0] + j * 6 - 3, VP[1] + 6); k.lineTo(VP[0] + j * 6 + 3, VP[1] + 6); k.lineTo(bx + 70, 2000); k.closePath(); k.fill(); }
  for (let j = -1; j <= 0; j++) { k.fillStyle = SOILR(p, j + 2); const y = 1300 + (j + 1) * 260; k.beginPath(); k.moveTo(-80, y); k.lineTo(1160, y - 40 + j * 30); k.lineTo(1160, y - 20 + j * 30); k.lineTo(-80, y + 18); k.closePath(); k.fill(); } k.globalAlpha = 1; // cross paths
  // rows of identical rubber trees receding (one-point perspective), back to front
  for (let d = 14; d >= 1; d--) { const z = d * 0.55, s = 1 / z; for (let j = -5; j <= 5; j++) { const X = (j + 0.5) * 300, x = VP[0] + X * s, yb = VP[1] + 600 * s; if (x < -200 || x > 1280) continue; rubberTree(k, p, x, yb, yb - 2400 * s, 70 * s, 1000 + d * 11 + j, { lean: 0.004 * j, crownR: 160 * s, detail: s > 0.4 ? 1 : 0 }); } }
}
function lrNear(k: C2, p: Pal) { for (let i = 0; i < 30; i++) lalang(k, p, -60 + hash(i * 3.1) * 1200, 1860 + 160 * hash(i), 120 + 90 * hash(i * 2), (hash(i) - 0.5) * 0.6, 9100 + i, pc(p, "#4e5a30", "#02050c"), 2.6, 8); }
function drawLostRows(c: C2, p: Pal, L: LayerFn, t: number) {
  const g0 = gust(t), br = breathPhase(t), cr = cricketsOn(t);
  L(0.6); cached(c, p, "h24_lr_rows", -80, -260, 1240, 2260, 0.5, (k) => lrRows(k, p));
  fogBand(c, p, 900, 110, (lit(p) ? 0.4 : 0.46) * (0.6 + mist(t)), t, 2, -100, 1180); fogBand(c, p, 1000, 80, (lit(p) ? 0.26 : 0.32) * (0.6 + mist(t)), t * 1.2, 3, -100, 1180);
  L(1);
  for (let j = -2; j <= 2; j++) { const s = 1 / 0.55, X = (j + 0.5) * 300, x = VP[0] + X * s, yb = VP[1] + 600 * s; const [cx, cy] = cupOf(x, yb, yb - 2400 * s, 70 * s); if (x > -100 && x < 1180) latexDrip(c, p, cx, cy, 70 * s * 0.3, t, 40 + j); }
  for (let i = 0; i < 6; i++) fallLeaf(c, p, t, i + 100, -60, 1140, 100, 1700, 5.5, 22);
  cicada(c, p, 250, 980, 1.2, t, cr); cicada(c, p, 880, 1040, 1.2, t + 0.5, cr);
  fireflies(c, t, 12, 0, 1080, 900, 1500, 51, 0.3 + 0.5 * cr, 10); mothsAt(c, p, 700, 1000, 60, 3, t, 7, 4);
  for (let i = 0; i < 14; i++) lalang(c, p, -40 + i * 84 + 20 * hash(i), 1600 + 80 * hash(i * 3), 50 + 30 * hash(i), 0.14 * Math.sin(t * 1.1 + i) * (0.5 + g0), 9000 + i, GRASS(p, i), 1.6, 6);
  // Yaakub stops and looks round: up the row ahead, then turns back the way he came (one clean turn), breathing
  const Hh = 980, x = 400, y = 1650, turn = t >= LO_TU, look = settle(t, LA, LA + 0.5, 0, 1, 0.06), look2 = settle(t, LO_TU, LO_TU + 0.45, 0, 1, 0.06);
  groundShadow(c, p, x + 30, y + 3, 0.16 * Hh, 0.02 * Hh, 0.35);
  yaakub(c, p, x, y, Hh, { dir: turn ? -1 : 1, head: turn ? lerp(0.0, -0.1, look2) : lerp(0.05, -0.12, look), lean: 0.03, breath: br, gripF: "relaxed", gripB: "relaxed", idle: { t, seed: YK_SEED, amount: 0.15 } }, t);
  L(1.3); cached(c, p, "h24_lr_near", -80, 1680, 1240, 360, 0.45, (k) => lrNear(k, p));
  fg(c, p, L, () => { c.fillRect(-60, -100, 110, 2300); c.fillRect(1040, -100, 120, 900); }, 11);
}
// b) the maze of hills from above
function mzHills(k: C2, p: Pal) {
  skyPaint(k, p, "dusk", -80, -80, 1240, 900);
  for (let r = 0; r < 9; r++) {
    const yb = 640 + r * 150, amp = 90 + 25 * r, sd = 1200 + r * 17, f = (x: number) => yb - amp * (0.5 + 0.5 * Math.sin(x * (0.006 + 0.0012 * (r % 3)) + r * 1.7)) - 20 * Math.sin(x * 0.02 + r);
    const tone = r % 2 ? 1 : 3; ridge(k, -80, 1160, 2000, f, pc(p, ["#9ca282", "#8a9270", "#7c8664", "#6c7a58"][(tone + (r > 4 ? 0 : -1) + 4) % 4], ["#101a30", "#0d162a", "#0b1426", "#091222"][r % 4])); hillRows(k, p, -80, 1160, yb + 300, f, 6 + r * 1.2, 0.45 + 0.12 * r, sd, pc(p, "#56603e", "#060c18"));
    k.strokeStyle = pc(p, "rgba(30,24,14,0.6)", "rgba(0,0,0,0.6)"); k.lineWidth = 2 + r * 0.3; k.beginPath(); for (let x = -80; x <= 1160; x += 10) { x === -80 ? k.moveTo(x, f(x)) : k.lineTo(x, f(x)); } k.stroke();
    // red paths forking across each hill
    k.strokeStyle = SOILR(p, r); k.lineWidth = 2 + r * 0.8; k.beginPath(); for (let j = 0; j < 3; j++) { const x0 = hash(sd + j) * 1080, x1 = x0 + (hash(sd + j * 3) - 0.5) * 600; k.moveTo(x0, f(x0) + 30 + r * 6); k.quadraticCurveTo((x0 + x1) / 2, f((x0 + x1) / 2) + 80 + r * 10, x1, f(x1) + 140 + r * 10); } k.stroke();
  }
}
function drawMaze(c: C2, p: Pal, L: LayerFn, t: number) {
  L(0.7); cached(c, p, "h24_mz", -80, -80, 1240, 2080, 0.5, (k) => mzHills(k, p));
  sunDisc(c, p, 900, 520, 22, 0.8, "255,190,130");
  for (let i = 0; i < 3; i++) fogBand(c, p, 820 + i * 300, 50, (lit(p) ? 0.18 : 0.24) * (0.6 + mist(t)), t * (0.8 + 0.1 * i), 10 + i, -100, 1180);
  for (let i = 0; i < 4; i++) { const q = fmod((t + i * 1.7) / 6, 1); flyer(c, lerp(-80, 1160, q), 1100 + i * 140 + 30 * Math.sin(q * 6 + i), 7, 0.5 + 0.5 * Math.sin(t * 8 + i), pc(p, "#3a3028", "#04060e")); }
  { const q = fmod(t / 7, 1); hornbill(c, p, lerp(1200, -120, q), 980 + 40 * Math.sin(q * 5), 18, 0.5 + 0.5 * Math.sin(t * 3)); }
  for (let i = 0; i < 4; i++) { const x = fmod(hash(i * 3.3) * 1400 + t * 40, 1500) - 200, y = 900 + i * 260; c.fillStyle = pc(p, "rgba(30,20,10,0.12)", "rgba(0,0,0,0.12)"); c.beginPath(); c.ellipse(x, y, 220, 60, 0, 0, TAU); c.fill(); } // cloud shadows crossing
  for (let i = 0; i < 6; i++) { const q = fmod(t * 0.05 + i / 6, 1); puff(c, p, 210 + q * 40, 1060 - q * 160, 8 + 26 * q, 0.2 * (1 - q)); } // smoke-house
  L(1); { const x = 560, y = 1420; c.fillStyle = shade(p, 0.3); c.beginPath(); c.ellipse(x, y, 16, 4, 0, 0, TAU); c.fill(); yaakub(c, p, x, y, 54, { dir: -1, breath: breathPhase(t), idle: { t, seed: YK_SEED, amount: 0.1 } }, t); }
  fireflies(c, t, 10, 100, 1000, 1300, 1700, 61, 0.5, 9);
}
const lostLights = (_u: number, t: number): Light[] => t < LO_JA
  ? [spot(560, 800, 1000, 0.36, DUSK), cone([1250, 500], [420, 1500], 180, 0.34, DUSK, 0.7), cone([-200, 520], [700, 1500], 140, 0.2, DUSK, 0.6), spot(400, 1100, 420, 0.24, DUSK), spot(540, 1700, 900, 0.16, DUSK)]
  : [spot(900, 520, 1500, 0.5, DUSK), spot(560, 1420, 300, 0.24, DUSK), spot(540, 1300, 1100, 0.28, DUSK)];
const lostCam = cutsCam([
  { a: LA, z0: 1.12, z1: 1.18, cx0: 500, cy0: 1100, cx1: 480, cy1: 1120 },
  { a: LO_JA, z0: 1.7, z1: 1.06, cx0: 560, cy0: 1360, cx1: 560, cy1: 1020 },
], LB);

// ================================================================== 4 SEARCH (10.29-13.89): a) Bomba, police and villagers in a line through the dusun
// (walkPhase), one calling his name, one on the radio; b) [demi] time-lapse over the canopy: sun and moon arc trails stack up, clouds race,
// a tally on the near trunk ticks 1 -> 6, the rubber cup fills.
const [SA, SB] = SHOT_RANGE("search"), S_DE = snap(CUE("demi"));
const S_HREF = 520, S_STR = 0.74;
const sPh = (t: number) => walkPh(SA, Math.min(t, S_DE));
const sPan = (t: number) => walkDistance(sPh(t), S_HREF, { stride: S_STR });
type Sr = { x0: number; y: number; h: number; kind: "vil" | "polis" | "call" | "bomba" | "bombaR"; seed: number; off: number };
const SR: Sr[] = [
  { x0: 640, y: 1070, h: 330, kind: "vil", seed: 27, off: 2.6 },
  { x0: 880, y: 1100, h: 390, kind: "polis", seed: 4, off: 1.9 },
  { x0: 380, y: 1150, h: 450, kind: "call", seed: 16, off: 1.2 },
  { x0: 700, y: 1220, h: 540, kind: "bomba", seed: 61, off: 0.6 },
  { x0: 110, y: 1330, h: 660, kind: "bombaR", seed: 64, off: 0.1 },
];
function srBack(k: C2, p: Pal) {
  skyPaint(k, p, "pm", -300, -80, 3200, 1300);
  ridge(k, -300, 2900, 1300, (x) => 820 - 70 * Math.sin(x * 0.004) - 20 * Math.sin(x * 0.012 + 1), HILL(p, 1)); hillRows(k, p, -300, 2900, 1300, (x) => 820 - 70 * Math.sin(x * 0.004) - 20 * Math.sin(x * 0.012 + 1), 9, 0.7, 81, pc(p, "#8a8e74", "#0c1528"));
  for (let i = 0; i < 26; i++) rubberTree(k, p, -300 + i * 125 + 40 * hash(i), 1050, 380 + 80 * hash(i * 2), 12 + 6 * hash(i), 1100 + i, { crownR: 46, detail: 0 });
}
function srMid(k: C2, p: Pal) {
  const g = k.createLinearGradient(0, 1040, 0, 2000); g.addColorStop(0, pc(p, "#8a8650", "#0c1526")); g.addColorStop(1, pc(p, "#5e5634", "#050a14")); k.fillStyle = g; k.fillRect(-300, 1040, 4200, 960);
  litter(k, p, -300, 3900, 1050, 1990, 1600, 1201, 1.4);
  for (let i = 0; i < 260; i++) lalang(k, p, -300 + hash(i * 4.1) * 4200, 1060 + Math.pow(hash(i * 2.2), 1.2) * 920, 24 + 50 * hash(i), (hash(i * 5) - 0.5) * 0.6, 9300 + i, GRASS(p, i + 1), 1.5, 6);
  for (let i = 0; i < 9; i++) { const x = -200 + i * 460 + 80 * hash(i); rubberTree(k, p, x, 1120 + 30 * hash(i), 200, 30 + 8 * hash(i), 1300 + i, { crownR: 110 }); }
  for (let i = 0; i < 6; i++) { const x = 0 + i * 700 + 120 * hash(i * 3); rubberTree(k, p, x, 1420 + 80 * hash(i), -300, 60 + 14 * hash(i), 1400 + i, { crownR: 200 }); }
  for (let i = 0; i < 8; i++) { const x = -100 + hash(i * 7.7) * 3900, y = 1300 + hash(i * 2.9) * 500; k.fillStyle = MUD(p, 0.4); k.beginPath(); k.ellipse(x, y, 60, 12, 0, 0, TAU); k.fill(); } // puddles' mud
}
function srNear(k: C2, p: Pal) {
  for (let i = 0; i < 50; i++) lalang(k, p, -300 + hash(i * 3.7) * 5000, 1900 + hash(i) * 160, 220 + 160 * hash(i * 2), (hash(i * 3) - 0.5) * 0.5, 9500 + i, pc(p, "#4e4e28", "#02050c"), 3, 9);
  for (let i = 0; i < 14; i++) fernClump(k, -300 + hash(i * 6.1) * 5000, 1960 + hash(i * 2.7) * 100, 200 + 80 * hash(i), 0, 9600 + i, pc(p, "#3e4c22", "#02050c"), 2.6);
}
function drawSearchLine(c: C2, p: Pal, L: LayerFn, t: number) {
  const px = sPan(t), ph = sPh(t), g0 = gust(t);
  const lay = (d: number, f: number) => { L(d); c.translate(-px * f, 0); };
  lay(0.4, 0.3); cached(c, p, "h24_sr_back", -300, -80, 3200, 1380, 0.35, (k) => srBack(k, p));
  for (let i = 0; i < 4; i++) { const q = fmod((t + i * 2.3) / 9, 1); flyer(c, lerp(-140, 1220, q) + px * 0.3, 300 + i * 60 + 30 * Math.sin(q * 6 + i), 8 + i, 0.5 + 0.5 * Math.sin(t * 8 + i), pc(p, "#3a3028", "#04060e")); }
  fogBand(c, p, 1000, 90, lit(p) ? 0.3 : 0.38, t, 2, -300, 2900);
  lay(1, 1); cached(c, p, "h24_sr_mid", -300, -600, 4200, 2600, 0.33, (k) => srMid(k, p));
  for (let i = 0; i < 6; i++) { const x = 100 + i * 460, y = 1300 + 300 * hash(i * 2.9); puddle(c, p, x, y, 52, 10, t, 70 + i, "pm", 2); }
  const drawS = (s: Sr) => {
    const f = s.h / S_HREF; L(1); c.translate(-px * f, 0);
    const x = s.x0 + walkDistance(ph + s.off, s.h, { stride: S_STR }), ex: SidePose = { dir: 1, walk: ph + s.off, stride: S_STR, lean: 0.05, head: 0.06 + 0.08 * Math.sin(t * 0.55 + s.seed), idle: { t, seed: s.seed, amount: 0.35 } };
    groundShadow(c, p, x + 0.04 * s.h, s.y + 3, 0.16 * s.h, 0.02 * s.h, 0.3);
    if (s.kind === "call") penduduk(c, p, x, s.y, s.h, p.fig, { ...ex, head: -0.14 }, { t, seed: s.seed, act: "call" });
    else if (s.kind === "vil") penduduk(c, p, x, s.y, s.h, p.fig, ex, { t, seed: s.seed, act: "stand" });
    else if (s.kind === "polis") penyelamat(c, p, x, s.y, s.h, POLIS(p), ex, { t, seed: s.seed, act: "radio" });
    else if (s.kind === "bomba") penyelamat(c, p, x, s.y, s.h, BOMBA(p), ex, { t, seed: s.seed, act: "stand" });
    else penyelamat(c, p, x, s.y, s.h, BOMBA(p), { ...ex, head: 0.0 }, { t, seed: s.seed, act: "radio" });
  };
  for (const s of SR.slice(0, 3)) drawS(s);
  lay(1, 1); for (let i = 0; i < 16; i++) { const x = -100 + i * 230 + 60 * hash(i), y = 1250 + 200 * hash(i * 2.2); lalang(c, p, x, y, 70 + 50 * hash(i), 0.16 * Math.sin(t * 0.9 + i) * (0.5 + g0), 9700 + i, GRASS(p, i + 2), 2, 7); }
  for (let i = 0; i < 5; i++) fallLeaf(c, p, t, i + 140, -200 + px, 1300 + px, 0, 1400, 6, 22);
  for (let i = 0; i < 3; i++) { const a = t * 0.8 + i * 2.1; butterfly(c, p, 500 + px + 300 * Math.sin(a * 0.5 + i), 1200 + 80 * Math.sin(a * 1.2 + i), 9, t, i); }
  for (let i = 0; i < 5; i++) { const x = 0 + i * 700 + 120 * hash(i * 3), yb = 1420 + 80 * hash(i); const [cx, cy] = cupOf(x, yb, -300, 60 + 14 * hash(i)); latexDrip(c, p, cx, cy, 20, t, 80 + i); }
  gnats(c, p, 600 + px, 1000, 60, 8, t); specks(c, p, t, 24, px, 1080 + px, 500, 1400, 81, 0.28);
  cicada(c, p, 72 + 30, 900, 1.3, t, 0.6);
  for (const s of SR.slice(3)) drawS(s);
  lay(1.3, 1.3); cached(c, p, "h24_sr_near", -300, 1700, 5200, 400, 0.32, (k) => srNear(k, p));
  fg(c, p, L, () => { for (let i = 0; i < 3; i++) leafS(c, -70, 1500 + i * 80, 300, -0.2 + i * 0.12 + 0.04 * Math.sin(t * 0.8 + i), 40, p.fig); }, 10);
}
// b) time-lapse: days pass
const SL_N = (t: number) => 1 + 5 * clamp((t - S_DE) / (SB - S_DE - 0.05));
function slBack(k: C2, p: Pal) {
  skyPaint(k, p, "lapse", -80, -80, 1240, 1500);
  for (let i = 0; i < 60; i++) { const r = 200 + hash(i * 2.1) * 1200, a0 = Math.PI * (0.15 + 0.7 * hash(i * 3.7)); k.strokeStyle = pc(p, `rgba(255,252,240,${0.12 + 0.2 * hash(i)})`, `rgba(190,205,240,${0.2 + 0.3 * hash(i)})`); k.lineWidth = 1.2; k.beginPath(); k.arc(540, -260, r, a0, a0 + 0.25); k.stroke(); } // star trails
  ridge(k, -80, 1160, 1300, (x) => 980 - 60 * Math.sin(x * 0.006 + 1) - 8 * hash(Math.floor(x / 10)), HILL(p, 1)); hillRows(k, p, -80, 1160, 1300, (x) => 980 - 60 * Math.sin(x * 0.006 + 1), 8, 0.6, 91, pc(p, "#7a7e66", "#0b1426"));
}
function slCanopy(k: C2, p: Pal) {
  k.fillStyle = pc(p, "#4a5232", "#050a14"); k.fillRect(-80, 1180, 1240, 900);
  for (let i = 0; i < 70; i++) crown(k, -80 + hash(i * 1.7) * 1240, 1080 + hash(i * 2.3) * 220, 70 + 60 * hash(i * 3.1), 1500 + i * 5, pc(p, ["#5e6a44", "#687450", "#56603e", "#6e7852"][i & 3], ["#060c18", "#070e1a", "#050a15", "#08101c"][i & 3]), 24);
  for (let i = 0; i < 6; i++) durianTree(k, p, 80 + i * 200 + 40 * hash(i), 1500, 900 + 60 * hash(i), 40, 1550 + i, { fruits: 1 });
  rubberTree(k, p, 150, 2100, -260, 180, 1599, { lean: 0.0, crownR: 200, panel: true });
  k.fillStyle = pc(p, "rgba(200,186,156,0.28)", "rgba(40,52,80,0.3)"); k.beginPath(); k.ellipse(150, 800, 70, 70, 0, 0, TAU); k.fill();
}
function drawLapse(c: C2, p: Pal, L: LayerFn, t: number) {
  const q = clamp((t - S_DE) / (SB - S_DE)), n = SL_N(t), nd = Math.floor(n);
  L(0.4); cached(c, p, "h24_sl_back", -80, -80, 1240, 1400, 0.45, (k) => slBack(k, p));
  // sun and moon arc trails (long exposure), one per day, stacking; the current one grows
  const arc = (j: number, sun: boolean, f: number) => { const cy = 1160 + (sun ? 0 : 90) + j * 26 * (hash(j * 3.1) + 0.5), R = sun ? 660 - j * 30 : 520 - j * 22, a0 = Math.PI * (1.02 + 0.02 * hash(j)), a1 = a0 + Math.PI * 0.94 * f; if (f <= 0) return; c.setLineDash(sun ? [] : [10, 14]);
    c.save(); c.filter = "blur(3px)"; c.strokeStyle = sun ? pc(p, "rgba(255,236,190,0.75)", "rgba(255,210,150,0.55)") : pc(p, "rgba(236,240,250,0.5)", "rgba(170,190,240,0.45)"); c.lineWidth = sun ? 14 : 8; c.beginPath(); c.arc(540, cy, R, a0, a1); c.stroke(); c.restore(); c.filter = "none";
    c.strokeStyle = sun ? pc(p, "rgba(255,252,236,0.95)", "rgba(255,236,200,0.8)") : pc(p, "rgba(250,250,255,0.8)", "rgba(200,215,250,0.7)"); c.lineWidth = sun ? 4 : 2.5; c.beginPath(); c.arc(540, cy, R, a0, a1); c.stroke(); c.setLineDash([]); };
  for (let j = 0; j < nd; j++) { arc(j, true, 1); arc(j, false, 1); }
  const fr = n - nd; arc(nd, true, clamp(fr * 2)); arc(nd, false, clamp(fr * 2 - 1));
  for (let i = 0; i < 9; i++) { const x = fmod(hash(i * 2.7) * 1400 + (t - S_DE) * 900 * (0.6 + 0.4 * hash(i)), 1600) - 260, y = 260 + hash(i * 1.9) * 600; puff(c, p, x, y, 120 + 60 * hash(i), 0.18, "246,236,220", "70,80,120"); } // clouds racing
  fogBand(c, p, 1000, 100, (lit(p) ? 0.34 : 0.4) * (0.6 + 0.4 * Math.sin(t * 3)), t * 6, 4, -100, 1180);
  L(1); cached(c, p, "h24_sl_can", -80, 600, 1240, 1500, 0.5, (k) => slCanopy(k, p));
  for (let i = 0; i < 14; i++) { const x = -40 + i * 84, y = 1100 + 60 * hash(i); leafS(c, x, y, 40, -Math.PI / 2 + 0.4 * Math.sin(t * 6 + i), 12, LEAFD(p, i)); } // canopy stirring fast
  for (let i = 0; i < 6; i++) { const qq = fmod(t * 1.5 + i / 6, 1); flyer(c, lerp(-100, 1180, qq), 700 + 80 * i, 7, 0.5 + 0.5 * Math.sin(t * 20 + i), pc(p, "#3a3028", "#04060e")); }
  tally(c, p, 98, 752, 92, Math.min(6, Math.floor(n)), Math.min(6, n) >= 6 ? 1 : fr + 0.15 * 0, 1);
  { const [cx, cy] = cupOf(150, 2100, -260, 180); c.fillStyle = LATEX(p); c.beginPath(); c.ellipse(cx, cy - 4 - 10 * q, 46 * (0.7 + 0.3 * q), 6, 0, 0, TAU); c.fill(); } // cup filling day by day
  fireflies(c, t, 10, 300, 1080, 1100, 1400, 91, 0.5 * (0.5 + 0.5 * Math.sin(t * 5)), 10);
  fg(c, p, L, () => { for (let i = 0; i < 3; i++) leafS(c, 1150, 1700 + i * 70, 280, Math.PI + 0.3 + i * 0.12 + 0.08 * Math.sin(t * 5 + i), 38, p.fig); }, 9);
}
const searchLights = (_u: number, t: number): Light[] => {
  if (t < S_DE) return [spot(540, 200, 1700, 0.5, NOON), spot(540, 1400, 1100, 0.36, NOON), cone([200, -100], [620, 1300], 220, 0.28, NOON, 0.4), spot(300, 1100, 500, 0.15, NOON)];
  const q = (t - S_DE) * 5.6;
  return [spot(540, 600, 1500, 0.42 + 0.06 * Math.sin(q), SUNRISE), spot(540, 1300, 1000, 0.3, DAWN), spot(140, 800, 300, 0.32, WARM), spot(540, 1500, 900, 0.14, MOON)];
};
const searchCam = cutsCam([
  { a: SA - 0.3, z0: 1.06, z1: 1.1, cx0: 560, cy0: 1000, cx1: 560, cy1: 990 },
  { a: S_DE, z0: 1.08, z1: 1.14, cx0: 520, cy0: 960, cx1: 500, cy1: 940 },
], SB);

// ================================================================== 5 FOUND (13.89-19.97): day 7, golden low light. a) villagers climb a hill through the
// rubber (the 7th scratch completes on the near trunk at [ketujuh]); b) [enam] the pondok on the hilltop against the 6.45 pm sun; c) [jumpa2]
// in the pondok: he sits, weak but awake; a villager kneels and offers water ([pondok] slow push); d) [bukit] they carry him down on a
// stretcher of sarong and poles.
const [FA, FB] = SHOT_RANGE("found"), F_KE = CUE("ketujuh"), F_EN = snap(CUE("enam")), F_JU = snap(CUE("jumpa2")), F_PO = CUE("pondok"), F_BU = snap(CUE("bukit"));
const fPh = (t: number, per: number) => (TAU * (t - FA)) / per;
const clY = (x: number) => 1620 - 0.24 * x;
function clBack(k: C2, p: Pal) {
  skyPaint(k, p, "gold", -80, -80, 1240, 1300);
  ridge(k, -80, 1160, 1300, (x) => 640 + 60 * Math.sin(x * 0.005 + 2) - 6 * hash(Math.floor(x / 10)), HILL(p, 0));
  const f = (x: number) => clY(x) - 340 - 30 * Math.sin(x * 0.01); ridge(k, -80, 1160, 2000, f, pc(p, "#7e7a4c", "#0a1222"));
  for (let i = 0; i < 12; i++) { const x = -40 + i * 100 + 30 * hash(i); rubberTree(k, p, x, f(x) + 10, f(x) - 500 - 100 * hash(i), 14 + 6 * hash(i), 1700 + i, { crownR: 56, lean: 0.02 }); }
}
function clGround(k: C2, p: Pal) {
  const g = k.createLinearGradient(0, 1200, 0, 2000); g.addColorStop(0, pc(p, "#8a8050", "#0c1526")); g.addColorStop(1, pc(p, "#5e5434", "#050a14")); k.fillStyle = g;
  k.beginPath(); k.moveTo(-80, 2000); k.lineTo(-80, clY(-80) - 60); for (let x = -80; x <= 1160; x += 20) k.lineTo(x, clY(x) - 60 + 8 * Math.sin(x * 0.02)); k.lineTo(1160, 2000); k.closePath(); k.fill();
  k.fillStyle = SOILR(p, 0); k.beginPath(); for (let x = -80; x <= 1160; x += 20) k.lineTo(x, clY(x) - 26 + 3 * Math.sin(x * 0.04)); for (let x = 1160; x >= -80; x -= 20) k.lineTo(x, clY(x) + 30); k.closePath(); k.fill(); // the climbing path
  for (let i = 0; i < 14; i++) { const x = -40 + i * 86, y = clY(x) + 4; k.fillStyle = WOOD2(p); k.fillRect(x - 30, y - 2, 60, 7); } // dug steps
  for (let i = 0; i < 260; i++) { const x = -60 + hash(i * 3.3) * 1200, y = clY(x) + 34 + Math.pow(hash(i * 1.9), 1.2) * (2000 - clY(x)); lalang(k, p, x, y, 16 + 30 * hash(i), (hash(i * 5) - 0.5) * 0.7, 9800 + i, GRASS(p, i), 1.4, 5); }
  litter(k, p, -60, 1140, 1300, 1990, 300, 1801, 1.2);
  for (let i = 0; i < 5; i++) { const x = 60 + i * 240 + 60 * hash(i); rubberTree(k, p, x, clY(x) - 64, -300, 34 + 10 * hash(i), 1810 + i, { crownR: 130 }); }
}
function clTrunk(k: C2, p: Pal) { rubberTree(k, p, 140, 2100, -300, 190, 1830, { crownR: 200, panel: false }); k.fillStyle = pc(p, "rgba(200,186,156,0.28)", "rgba(40,52,80,0.3)"); k.beginPath(); k.ellipse(140, 940, 76, 74, 0, 0, TAU); k.fill(); }
function drawClimb(c: C2, p: Pal, L: LayerFn, t: number) {
  const g0 = gust(t), ph = fPh(t, 1.5);
  L(0.4); cached(c, p, "h24_cl_back", -80, -80, 1240, 2080, 0.45, (k) => clBack(k, p));
  sunDisc(c, p, 980, 520, 30, 1, "255,190,120");
  for (let i = 0; i < 4; i++) { const q = fmod((t + i * 2.3) / 9, 1); flyer(c, lerp(1220, -140, q), 300 + i * 60 + 30 * Math.sin(q * 6 + i), 8 + i, 0.5 + 0.5 * Math.sin(t * 8 + i), pc(p, "#3a3028", "#04060e")); }
  fogBand(c, p, 900, 90, lit(p) ? 0.3 : 0.36, t, 2, -100, 1180);
  L(1); cached(c, p, "h24_cl_gnd", -80, -320, 1240, 2320, 0.45, (k) => clGround(k, p));
  // the climbers (left to right, uphill), one calling his name, Bomba with a coiled rope, a villager with a parang
  const P = [{ x0: 640, h: 470, kind: 0, sd: 27, off: 2.2 }, { x0: 420, h: 520, kind: 1, sd: 61, off: 1.3 }, { x0: 200, h: 560, kind: 2, sd: 16, off: 0.4 }];
  for (const q of P) { const x = q.x0 + walkDistance(ph + q.off, q.h, { stride: 0.55 }), y = clY(x), ex: SidePose = { dir: 1, walk: ph + q.off, stride: 0.55, lean: 0.14, head: -0.04, idle: { t, seed: q.sd, amount: 0.3 } };
    groundShadow(c, p, x + 30, y + 3, 0.15 * q.h, 0.02 * q.h, 0.3);
    if (q.kind === 0) penduduk(c, p, x, y, q.h, p.fig, ex, { t, seed: q.sd, act: "stand" });
    else if (q.kind === 1) penyelamat(c, p, x, y, q.h, BOMBA(p), ex, { t, seed: q.sd, act: "stand" });
    else penduduk(c, p, x, y, q.h, p.fig, { ...ex, head: -0.16, lean: 0.1 }, { t, seed: q.sd, act: "call" }); }
  for (let i = 0; i < 16; i++) { const x = -40 + i * 76 + 20 * hash(i); lalang(c, p, x, clY(x) + 60 + 60 * hash(i * 3), 40 + 24 * hash(i), 0.15 * Math.sin(t * 1.1 + i) * (0.5 + g0), 9900 + i, GRASS(p, i), 1.6, 6); }
  for (let i = 0; i < 4; i++) fallLeaf(c, p, t, i + 160, 100, 1100, 200, 1500, 5.5, 20);
  gnats(c, p, 760, 1000, 60, 9, t); specks(c, p, t, 40, 300, 1080, 300, 1400, 101, 0.4); mothsAt(c, p, 880, 900, 70, 3, t, 21, 4);
  { const a = t * 0.8; butterfly(c, p, 300 + 120 * Math.sin(a * 0.7), 1500 + 50 * Math.sin(a * 1.3), 9, t, 0); }
  // the near trunk with the tally: the 7th scratch completes at [ketujuh]
  L(1.15); cached(c, p, "h24_cl_trunk", -80, -320, 520, 2440, 0.55, (k) => clTrunk(k, p));
  const prog = sst(F_KE - 0.05, F_KE + 0.45, t); tally(c, p, 80, 892, 96, prog > 0.001 ? 7 : 6, prog, 0.6 + prog);
  antLine(c, 210, 1700, 220, 1100, 9, t, pc(p, "#2a1810", "#03040a"), 0.04);
  fg(c, p, L, () => { for (let i = 0; i < 3; i++) leafS(c, 1150, -20 + i * 70, 280, Math.PI + 0.25 + i * 0.15 + 0.04 * Math.sin(t * 0.8 + i), 40, p.fig); }, 10);
}
// b) the hilltop pondok against the low sun
const HT = { x: 620, y: 930 };
const htY = (x: number) => HT.y + (x < HT.x ? 0.0016 * Math.pow(HT.x - x, 2) * 0.62 + 0.0 : 0.0011 * Math.pow(x - HT.x, 2)) + 4 * Math.sin(x * 0.05);
function htBack(k: C2, p: Pal) {
  skyPaint(k, p, "gold", -80, -80, 1240, 1500);
  ridge(k, -80, 1160, 1400, (x) => 1000 - 50 * Math.sin(x * 0.006 + 1) - 6 * hash(Math.floor(x / 10)), HILL(p, 1)); hillRows(k, p, -80, 1160, 1400, (x) => 1000 - 50 * Math.sin(x * 0.006 + 1), 8, 0.6, 111, pc(p, "#8a8e74", "#0c1528"));
}
function htHill(k: C2, p: Pal) {
  ridge(k, -80, 1160, 2000, htY, pc(p, "#6e6a42", "#060c18")); hillRows(k, p, -80, 1160, 2000, htY, 14, 1.2, 113, pc(p, "#5a5a36", "#050a14"));
  for (let i = 0; i < 10; i++) { const x = -40 + i * 120 + 30 * hash(i); if (Math.abs(x - HT.x) < 200) continue; rubberTree(k, p, x, htY(x) + 30, htY(x) - 300 - 100 * hash(i), 12 + 5 * hash(i), 1900 + i, { crownR: 50, detail: 0 }); }
  pondokSmall(k, p, HT.x, HT.y + 6, 300, { lamp: true });
  k.fillStyle = SOILR(p, 2); k.beginPath(); for (let i = 0; i <= 30; i++) { const x = lerp(-80, HT.x - 120, i / 30); k.lineTo(x, htY(x) + 8); } for (let i = 30; i >= 0; i--) { const x = lerp(-80, HT.x - 120, i / 30); k.lineTo(x, htY(x) + 22); } k.closePath(); k.fill(); // the path up
}
function drawHilltop(c: C2, p: Pal, L: LayerFn, t: number) {
  const g0 = gust(t), ph = fPh(t, 1.6);
  L(0.35); cached(c, p, "h24_ht_back", -80, -80, 1240, 1560, 0.45, (k) => htBack(k, p));
  sunDisc(c, p, 840, 860, 44, 1, "255,180,110");
  for (let i = 0; i < 6; i++) { const q = fmod((t + i * 1.9) / 10, 1); flyer(c, lerp(1220, -140, q), 420 + i * 50 + 30 * Math.sin(q * 6 + i), 8 + i, 0.5 + 0.5 * Math.sin(t * 8 + i), pc(p, "#3a3028", "#04060e")); }
  fogBand(c, p, 1080, 100, lit(p) ? 0.36 : 0.42, t, 3, -100, 1180);
  L(1); cached(c, p, "h24_ht_hill", -80, 400, 1240, 1600, 0.5, (k) => htHill(k, p));
  // villagers climbing the last stretch (silhouettes against the gold)
  const P = [{ x0: 330, h: 250, sd: 61, b: true }, { x0: 230, h: 270, sd: 27, b: false }, { x0: 120, h: 290, sd: 16, b: false }, { x0: 10, h: 300, sd: 64, b: true }];
  P.forEach((q, i) => { const x = q.x0 + walkDistance(ph + i * 0.9, q.h, { stride: 0.5 }), y = htY(x) + 14, ex: SidePose = { dir: 1, walk: ph + i * 0.9, stride: 0.5, lean: 0.16, idle: { t, seed: q.sd, amount: 0.3 } };
    if (q.b) penyelamat(c, p, x, y, q.h, BOMBA(p), ex, { t, seed: q.sd, act: "stand" }); else penduduk(c, p, x, y, q.h, p.fig, ex, { t, seed: q.sd, act: i === 1 ? "point" : "stand" }); });
  { const [x0, x1] = [HT.x - 150, HT.x + 150]; const sw = 0.1 * Math.sin(t * 1.2) * (0.5 + g0); c.strokeStyle = pc(p, "#3a3428", "#060a14"); c.lineWidth = 2; c.beginPath(); c.moveTo(HT.x, HT.y - 210); c.lineTo(HT.x + 40 * sw, HT.y - 150); c.stroke(); void x0; void x1; } // hanging lamp string in the wind
  for (let i = 0; i < 12; i++) { const x = -40 + i * 100 + 30 * hash(i); lalang(c, p, x, htY(x) + 30 + 30 * hash(i), 40 + 30 * hash(i), 0.16 * Math.sin(t * 1.1 + i) * (0.5 + g0), 10100 + i, pc(p, "#5a5a30", "#03060c"), 1.8, 7); }
  fireflies(c, t, 12, 0, 1080, 1100, 1500, 111, 0.4, 10); specks(c, p, t, 30, 600, 1080, 700, 1100, 113, 0.45);
  fogBand(c, p, 1450, 120, lit(p) ? 0.3 : 0.38, t * 0.8, 6, -100, 1180);
  L(1.25); for (let i = 0; i < 12; i++) { const x = -40 + i * 100 + 40 * hash(i * 5), y = 1820 + 120 * hash(i * 3); lalang(c, p, x, y, 200 + 140 * hash(i), 0.1 * Math.sin(t * 0.8 + i) * (0.5 + g0), 10200 + i, pc(p, "#3a3a22", "#02050c"), 3, 8); }
  for (let i = 0; i < 4; i++) banana(c, p, [60, 380, 760, 1040][i], 1960, 300 + 60 * hash(i), 10250 + i, 0.05 * Math.sin(t * 0.7 + i) * (0.5 + g0));
  fg(c, p, L, () => { for (let i = 0; i < 3; i++) leafS(c, -70, 1500 + i * 80, 300, -0.2 + i * 0.12 + 0.04 * Math.sin(t * 0.8 + i), 40, p.fig); }, 10);
}
// c) THE PONDOK (shared with scenesB dhikr): seen from the front at floor level. Outside behind: the dusun hills (gold / night->dawn).
export const PD = { FL: 1160, x0: 60, x1: 1020, wallTop: 880, roofB: 450, gy: 1500 };
function pdOut(k: C2, p: Pal, tod: Tod) {
  skyPaint(k, p, tod, -80, -80, 1240, 1300);
  ridge(k, -80, 1160, 1300, (x) => 860 - 50 * Math.sin(x * 0.006 + 2) - 6 * hash(Math.floor(x / 10)), HILL(p, 1)); hillRows(k, p, -80, 1160, 1300, (x) => 860 - 50 * Math.sin(x * 0.006 + 2), 8, 0.6, 121, pc(p, "#8a8e74", "#0c1528"));
  for (let i = 0; i < 9; i++) rubberTree(k, p, -40 + i * 140 + 40 * hash(i), 1000, 560 + 80 * hash(i), 12, 2000 + i, { crownR: 46, detail: 0 });
}
function pdHut(k: C2, p: Pal) {
  const { FL, x0, x1, wallTop, gy } = PD;
  // ground below the floor + under-floor shade + stilts
  const g = k.createLinearGradient(0, FL, 0, 2000); g.addColorStop(0, pc(p, "#7a6a44", "#0a1222")); g.addColorStop(1, pc(p, "#5a4e30", "#050a14")); k.fillStyle = g; k.fillRect(-80, FL, 1240, 900);
  k.fillStyle = shade(p, 0.5); k.fillRect(x0, FL + 30, x1 - x0, gy - FL - 30);
  k.strokeStyle = WOOD2(p); k.lineWidth = 16; k.beginPath(); for (const x of [x0 + 30, 380, 700, x1 - 30]) { k.moveTo(x, FL + 30); k.lineTo(x, gy + 10); } k.stroke();
  k.lineWidth = 6; k.beginPath(); k.moveTo(x0 + 30, FL + 60); k.lineTo(380, gy - 20); k.moveTo(700, FL + 60); k.lineTo(x1 - 30, gy - 20); k.stroke();
  for (let i = 0; i < 140; i++) lalang(k, p, -60 + hash(i * 3.1) * 1200, gy + Math.pow(hash(i * 1.7), 1.2) * 480, 20 + 40 * hash(i), (hash(i * 5) - 0.5) * 0.7, 10300 + i, GRASS(p, i), 1.6, 5);
  litter(k, p, -60, 1140, gy, 1990, 200, 2101, 1.3);
  // back wall: woven bamboo (kelarai) panel up to wallTop, a plank sill
  k.fillStyle = pc(p, "#c8ae82", "#141c30"); k.fillRect(x0 + 20, wallTop, x1 - x0 - 40, FL - wallTop);
  if (lit(p)) { k.save(); k.beginPath(); k.rect(x0 + 20, wallTop, x1 - x0 - 40, FL - wallTop); k.clip(); k.strokeStyle = "rgba(90,60,30,0.4)"; k.lineWidth = 2; k.beginPath(); for (let i = -40; i < 80; i++) { const xx = x0 + i * 22; k.moveTo(xx, wallTop); k.lineTo(xx + 300, FL); } k.stroke(); k.strokeStyle = "rgba(255,240,210,0.3)"; k.beginPath(); for (let i = -40; i < 80; i++) { const xx = x0 + i * 22; k.moveTo(xx + 300, wallTop); k.lineTo(xx, FL); } k.stroke(); k.restore(); }
  k.fillStyle = WOOD2(p); k.fillRect(x0 + 10, wallTop - 14, x1 - x0 - 20, 16);
  // back posts up to the roof
  k.strokeStyle = WOOD2(p); k.lineWidth = 14; k.beginPath(); for (const x of [x0 + 30, 540, x1 - 30]) { k.moveTo(x, FL); k.lineTo(x, PD.roofB); } k.stroke();
  // floor planks (front edge), the mat (tikar) on it
  k.fillStyle = WOOD(p); k.fillRect(x0 - 10, FL, x1 - x0 + 20, 34); if (lit(p)) { k.strokeStyle = p.ink; k.lineWidth = 1.5; k.strokeRect(x0 - 10, FL, x1 - x0 + 20, 34); k.beginPath(); for (let x = x0; x < x1; x += 70) { k.moveTo(x, FL); k.lineTo(x, FL + 34); } k.stroke(); }
  k.fillStyle = pc(p, "#d8c08a", "#1a2238"); k.fillRect(180, FL - 10, 500, 12); if (lit(p)) { k.fillStyle = "rgba(160,60,40,0.5)"; for (let x = 190; x < 670; x += 40) k.fillRect(x, FL - 9, 18, 10); }
  // water jar (tempayan) on the floor right, a bundle, a parang hung on the post
  { const x = 860, y = FL; k.fillStyle = pc(p, "#6a4a30", "#0a0c16"); k.beginPath(); k.ellipse(x, y - 46, 40, 48, 0, 0, TAU); k.fill(); k.fillStyle = pc(p, "#4a3220", "#05070d"); k.fillRect(x - 24, y - 98, 48, 10); k.fillStyle = pc(p, "rgba(255,240,210,0.25)", "rgba(90,110,150,0.25)"); k.beginPath(); k.ellipse(x - 16, y - 60, 7, 20, 0.2, 0, TAU); k.fill(); }
  { k.fillStyle = pc(p, "#8a6a4a", "#0c1020"); rr(k, 740, FL - 40, 70, 40, 12); k.fill(); }
  // under the floor: a firewood stack, a basin, a rice sack, a coiled hose, an old tyre
  for (let i = 0; i < 14; i++) { k.fillStyle = i % 2 ? WOOD(p) : WOOD2(p); k.beginPath(); k.ellipse(120 + (i % 7) * 26, gy - 14 - Math.floor(i / 7) * 18, 14, 9, 0, 0, TAU); k.fill(); if (lit(p)) { k.strokeStyle = "rgba(60,40,20,0.5)"; k.lineWidth = 1; k.beginPath(); k.arc(120 + (i % 7) * 26, gy - 14 - Math.floor(i / 7) * 18, 5, 0, TAU); k.stroke(); } }
  k.fillStyle = pc(p, "#3a6a8a", "#0c1830"); k.beginPath(); k.ellipse(470, gy - 16, 60, 18, 0, 0, Math.PI); k.fill(); k.fillRect(410, gy - 34, 120, 18);
  k.fillStyle = pc(p, "#d8ccb0", "#1a2238"); rr(k, 560, gy - 90, 70, 90, 16); k.fill(); if (lit(p)) { k.strokeStyle = "rgba(60,40,20,0.4)"; k.lineWidth = 1.5; k.beginPath(); k.moveTo(568, gy - 60); k.lineTo(622, gy - 60); k.moveTo(568, gy - 40); k.lineTo(622, gy - 40); k.stroke(); }
  k.strokeStyle = pc(p, "#2a6a3a", "#0a1420"); k.lineWidth = 5; for (let i = 0; i < 4; i++) { k.beginPath(); k.ellipse(760, gy - 20, 50 - i * 6, 14 - i, 0, 0, TAU); k.stroke(); }
  k.strokeStyle = pc(p, "#1e1c1a", "#02040a"); k.lineWidth = 18; k.beginPath(); k.ellipse(300, gy - 6, 56, 16, 0, 0, TAU); k.stroke();
  // his slippers at the foot of the ladder (ground), the ladder at the right end
  k.strokeStyle = WOOD2(p); k.lineWidth = 8; k.beginPath(); k.moveTo(x1 + 20, gy); k.lineTo(x1 - 40, FL + 20); k.moveTo(x1 + 90, gy); k.lineTo(x1 + 30, FL + 20); for (let i = 1; i < 5; i++) { const q = i / 5; k.moveTo(lerp(x1 + 20, x1 - 40, q), lerp(gy, FL + 20, q)); k.lineTo(lerp(x1 + 90, x1 + 30, q), lerp(gy, FL + 20, q)); } k.stroke();
  for (const dx of [0, 46]) { k.fillStyle = pc(p, "#2a4a6a", "#0a1020"); k.beginPath(); k.ellipse(860 + dx, gy + 40 + dx * 0.2, 26, 9, 0.1, 0, TAU); k.fill(); k.strokeStyle = pc(p, "#1a2a3a", "#04060c"); k.lineWidth = 3; k.beginPath(); k.moveTo(868 + dx, gy + 40); k.lineTo(856 + dx, gy + 32); k.lineTo(846 + dx, gy + 40); k.stroke(); }
}
function pdFront(k: C2, p: Pal) {
  const { FL, x0, x1, roofB, gy } = PD;
  // roof underside (zinc + rafters) from the top of the frame to the eave
  k.fillStyle = pc(p, "#8a867a", "#0c1222"); k.fillRect(-80, -80, 1240, roofB + 80);
  k.strokeStyle = pc(p, "rgba(40,38,32,0.5)", "rgba(0,0,0,0.4)"); k.lineWidth = 2; k.beginPath(); for (let x = -80; x < 1160; x += 14) { k.moveTo(x, -80); k.lineTo(x + (x - 540) * 0.1, roofB); } k.stroke();
  k.fillStyle = RUST(p); k.globalAlpha = 0.35; for (let i = 0; i < 10; i++) k.fillRect(hash(i * 2.2) * 1100, hash(i * 3.3) * roofB, 20, 60); k.globalAlpha = 1;
  k.strokeStyle = WOOD2(p); k.lineWidth = 18; k.beginPath(); for (let i = 0; i < 5; i++) { const x = -40 + i * 290; k.moveTo(x, -80); k.lineTo(x + 30, roofB); } k.stroke(); // rafters
  k.fillStyle = WOOD2(p); k.fillRect(-80, roofB - 10, 1240, 34); // eave beam
  k.fillStyle = ZINC(p); k.fillRect(-80, roofB + 20, 1240, 14); // zinc edge
  // front posts
  k.strokeStyle = WOOD(p); k.lineWidth = 26; k.beginPath(); for (const x of [x0 - 10, x1 + 10]) { k.moveTo(x, gy + 20); k.lineTo(x, roofB + 20); } k.stroke(); if (lit(p)) { k.strokeStyle = p.ink; k.lineWidth = 2; k.beginPath(); for (const x of [x0 - 23, x0 + 3, x1 - 3, x1 + 23]) { k.moveTo(x, gy + 20); k.lineTo(x, roofB + 20); } k.stroke(); }
}
export type PondokO = { tod: Tod; rain?: number; lampSway?: number; tod2?: Tod; mix?: number };
export function drawPondokBack(c: C2, p: Pal, L: LayerFn, t: number, o: PondokO) {
  const g0 = gust(t);
  L(0.4); cached(c, p, "h24_pd_out_" + o.tod, -80, -80, 1240, 1300, 0.4, (k) => pdOut(k, p, o.tod));
  if (o.tod2 && (o.mix ?? 0) > 0.005) { const t2 = o.tod2; c.globalAlpha = clamp(o.mix ?? 0); cached(c, p, "h24_pd_out_" + t2, -80, -80, 1240, 1300, 0.4, (k) => pdOut(k, p, t2)); c.globalAlpha = 1; }
  if (o.tod === "gold") sunDisc(c, p, 160, 820, 34, 1, "255,180,110");
  for (let i = 0; i < 3; i++) { const q = fmod((t + i * 3.1) / 11, 1); flyer(c, lerp(-140, 1220, q), 560 + i * 60 + 30 * Math.sin(q * 6 + i), 7 + i, 0.5 + 0.5 * Math.sin(t * 8 + i), pc(p, "#3a3028", "#04060e")); }
  fogBand(c, p, 900, 90, lit(p) ? 0.32 : 0.38, t, 3, -100, 1180);
  rain(c, p, t, o.rain ?? 0, -40, 1120, PD.roofB, PD.wallTop + 40, 140, 3, 70);
  L(1); cached(c, p, "h24_pd_hut", -80, PD.roofB - 20, 1240, 2000 - PD.roofB + 20, 0.55, (k) => pdHut(k, p));
  for (let i = 0; i < 10; i++) lalang(c, p, -40 + i * 120 + 30 * hash(i), PD.gy + 80 + 120 * hash(i * 3), 50 + 30 * hash(i), 0.14 * Math.sin(t * 1.1 + i) * (0.5 + g0), 10500 + i, GRASS(p, i + 1), 1.8, 6);
  antLine(c, PD.x0 + 30, PD.gy, PD.x0 + 30, PD.FL + 30, 8, t, pc(p, "#2a1810", "#03040a"), 0.04);
  gnats(c, p, 640, 640, 50, 6, t); web(c, p, 150, PD.roofB + 90, 56, t, 0.55, 0.6);
}
export function drawPondokFront(c: C2, p: Pal, L: LayerFn, t: number, o: PondokO) {
  const g0 = gust(t), r = o.rain ?? 0;
  L(1); cached(c, p, "h24_pd_front", -80, -80, 1240, 2100, 0.55, (k) => pdFront(k, p));
  // the hanging lamp (unlit), swaying
  { const sw = (o.lampSway ?? 1) * 0.05 * Math.sin(t * 0.9) * (0.4 + g0), lx = 560, ly0 = PD.roofB + 20, Ln = 120, ex = lx + Math.sin(sw) * Ln, ey = ly0 + Math.cos(sw) * Ln;
    c.strokeStyle = pc(p, "#3a3428", "#060a14"); c.lineWidth = 2; c.beginPath(); c.moveTo(lx, ly0); c.lineTo(ex, ey); c.stroke();
    c.fillStyle = pc(p, "#4a4234", "#070b16"); rr(c, ex - 16, ey, 32, 10, 3); c.fill(); c.fillStyle = pc(p, "rgba(230,236,240,0.5)", "rgba(80,100,140,0.4)"); c.beginPath(); c.ellipse(ex, ey + 30, 16, 22, 0, 0, TAU); c.fill(); c.fillStyle = pc(p, "#4a4234", "#070b16"); rr(c, ex - 18, ey + 50, 36, 12, 4); c.fill(); }
  // drips from the eave (rain), puddles forming below
  if (r > 0.01) { for (let i = 0; i < 12; i++) { const x = 40 + i * 90 + 20 * hash(i), q = fmod(t / (0.7 + 0.3 * hash(i)) + hash(i * 3), 1); c.fillStyle = pc(p, `rgba(236,240,244,${0.7 * r})`, `rgba(140,160,200,${0.5 * r})`); c.beginPath(); c.ellipse(x, lerp(PD.roofB + 36, PD.gy + 40, q * q), 2.4, 5, 0, 0, TAU); c.fill(); }
    rain(c, p, t, r, -40, 1120, PD.roofB + 40, 1980, 120, 9, 90); }
  for (let i = 0; i < 3; i++) puddle(c, p, 200 + i * 300, PD.gy + 120 + 40 * i, 70, 12, t, 30 + i, o.tod === "dawn" || o.tod === "night" ? "dawn" : "dusk", r > 0.01 ? 3 : 1);
  fg(c, p, L, () => { for (let i = 0; i < 3; i++) leafS(c, -70, 1650 + i * 70, 300, -0.2 + i * 0.12 + 0.04 * Math.sin(t * 0.8 + i), 40, p.fig); }, 10);
}
function drawPondokFound(c: C2, p: Pal, L: LayerFn, t: number) {
  drawPondokBack(c, p, L, t, { tod: "gold" });
  L(1);
  // a Bomba man outside beyond the back wall, on the radio (upper body above the wall)
  penyelamat(c, p, 880, 1010, 440, BOMBA(p), { dir: -1, head: 0.04, idle: { t, seed: 64, amount: 0.5 } }, { t, seed: 64, act: "radio" });
  c.fillStyle = pc(p, "#c8ae82", "#141c30"); c.fillRect(700, PD.wallTop, 300, PD.FL - PD.wallTop); // (the wall covers his legs: redraw the wall strip)
  if (lit(p)) { c.save(); c.beginPath(); c.rect(700, PD.wallTop, 300, PD.FL - PD.wallTop); c.clip(); c.strokeStyle = "rgba(90,60,30,0.4)"; c.lineWidth = 2; c.beginPath(); for (let i = -40; i < 80; i++) { const xx = PD.x0 + i * 22; c.moveTo(xx, PD.wallTop); c.lineTo(xx + 300, PD.FL); } c.stroke(); c.strokeStyle = "rgba(255,240,210,0.3)"; c.beginPath(); for (let i = -40; i < 80; i++) { const xx = PD.x0 + i * 22; c.moveTo(xx + 300, PD.wallTop); c.lineTo(xx, PD.FL); } c.stroke(); c.restore(); }
  // Yaakub sits on the mat, weak but awake: head low, lifts at [jumpa2]+; reaches for the water at [pondok]
  const Hh = 880, sx = 300, lift = settle(t, F_JU + 0.3, F_JU + 1.1, 0, 1, 0.04), take = settle(t, F_PO + 0.2, F_PO + 0.9, 0, 1, 0.05), br = (t * TAU) / 3.4;
  const bottle: P2 = [600 - 30 * take, PD.FL - 280 + 20 * take];
  groundShadow(c, p, sx + 60, PD.FL - 6, 0.2 * Hh, 0.02 * Hh, 0.4);
  yaakub(c, p, sx, PD.FL - 4, Hh, { dir: 1, posture: "kneesUp", lean: lerp(0.2, 0.1, lift), head: lerp(0.36, 0.12, lift) + 0.02 * Math.sin(br), eye: lerp(0.55, 0.25, lift), breath: br, gripB: "relaxed", curlB: 0.5,
    ...(take > 0.01 ? { gripF: "open" as const, curlF: 0.45, reachF: [lerp(sx + 130, bottle[0] - 24, take), lerp(PD.FL - 220, bottle[1] + 30, take)] as P2 } : { gripF: "relaxed" as const, curlF: 0.5 }), idle: { t, seed: YK_SEED, amount: 0.15 } }, t);
  // the villager kneels and offers the bottle
  const kx = 820, kh = 800, off = settle(t, F_JU + 0.1, F_JU + 0.8, 0, 1, 0.05);
  groundShadow(c, p, kx, PD.FL - 4, 0.14 * kh, 0.02 * kh, 0.35);
  penduduk(c, p, kx, PD.FL - 2, kh, p.fig, { dir: -1, posture: "kneel", lean: 0.14, head: 0.16, gripF: "bottle", holdAngF: Math.PI - 0.15, reachF: [lerp(700, bottle[0], off), lerp(PD.FL - 240, bottle[1], off)], idle: { t, seed: 27, amount: 0.3 } }, { t, seed: 27, act: "stand" });
  specks(c, p, t, 36, 100, 900, 500, 1150, 131, 0.45);
  drawPondokFront(c, p, L, t, { tod: "gold" });
}
// d) carried down the hill on a sarong-and-poles stretcher
const cdY = (x: number) => 1430 + 0.1 * x;
function drawCarry(c: C2, p: Pal, L: LayerFn, t: number) {
  const g0 = gust(t), ph = (TAU * (t - F_BU)) / 1.4, H1 = 620;
  L(0.4); cached(c, p, "h24_cl_back", -80, -80, 1240, 2080, 0.45, (k) => clBack(k, p));
  sunDisc(c, p, 980, 700, 30, 0.8, "255,170,100");
  fogBand(c, p, 960, 90, lit(p) ? 0.34 : 0.4, t, 2, -100, 1180);
  L(1);
  { const g = c.createLinearGradient(0, 1300, 0, 2000); g.addColorStop(0, pc(p, "#7e7448", "#0b1424")); g.addColorStop(1, pc(p, "#5a5032", "#050a14")); c.fillStyle = g; c.beginPath(); c.moveTo(-80, 2000); for (let x = -80; x <= 1160; x += 40) c.lineTo(x, cdY(x) - 20); c.lineTo(1160, 2000); c.closePath(); c.fill();
    c.fillStyle = SOILR(p, 1); c.beginPath(); for (let x = -80; x <= 1160; x += 40) c.lineTo(x, cdY(x) - 16); for (let x = 1160; x >= -80; x -= 40) c.lineTo(x, cdY(x) + 30); c.closePath(); c.fill(); }
  const dx = walkDistance(ph, H1, { stride: 0.5 }) * 0.6, xa = 170 + dx, xb = 770 + dx, ya = cdY(xa), yb2 = cdY(xb);
  const hA: P2 = [xa + 0.2 * H1, ya - 0.47 * H1], hB: P2 = [xb - 0.16 * H1, yb2 - 0.47 * H1];
  // back pole + sarong + Yaakub lying, then the carriers, then the near pole
  c.strokeStyle = WOOD2(p); c.lineWidth = 12; c.beginPath(); c.moveTo(hA[0] - 60, hA[1] - 8); c.lineTo(hB[0] + 60, hB[1] - 8); c.stroke();
  const sag = 34 + 4 * Math.sin(ph * 2);
  c.fillStyle = pc(p, "#4a5a8a", "#0e1628"); c.beginPath(); c.moveTo(hA[0], hA[1] - 6); c.quadraticCurveTo((hA[0] + hB[0]) / 2, (hA[1] + hB[1]) / 2 + sag * 2, hB[0], hB[1] - 6); c.lineTo(hB[0], hB[1] + 10); c.quadraticCurveTo((hA[0] + hB[0]) / 2, (hA[1] + hB[1]) / 2 + sag * 2 + 26, hA[0], hA[1] + 10); c.closePath(); c.fill();
  if (lit(p)) { c.strokeStyle = "rgba(240,230,210,0.4)"; c.lineWidth = 2; c.beginPath(); for (let i = 1; i < 10; i++) { const q = i / 10, x = lerp(hA[0], hB[0], q), y = lerp(hA[1], hB[1], q) + sag * 2 * 4 * q * (1 - q); c.moveTo(x, y - 4); c.lineTo(x, y + 18); } c.stroke(); } // pelikat checks
  { const mx = (hA[0] + hB[0]) / 2, my = (hA[1] + hB[1]) / 2 + sag * 1.6; yaakub(c, p, mx - 60, my + 8, YK_W * 0.92, { dir: -1, posture: "lie", head: -0.1, eye: 0.4, breath: (t * TAU) / 3.2, idle: { t, seed: YK_SEED, amount: 0.1 } }, t); }
  penduduk(c, p, xa, ya, H1, p.fig, { dir: 1, walk: ph, stride: 0.5, lean: -0.04, gripF: "fist", gripB: "fist", reachF: hA, reachB: [hA[0] - 10, hA[1] + 4], head: 0.12, idle: { t, seed: 27, amount: 0.3 } }, { t, seed: 27, act: "stand" });
  penyelamat(c, p, xb, yb2, H1, BOMBA(p), { dir: 1, walk: ph + Math.PI, stride: 0.5, lean: 0.02, gripF: "fist", gripB: "fist", reachF: [hB[0] + 4, hB[1] + 4], reachB: hB, head: 0.08, idle: { t, seed: 61, amount: 0.3 } }, { t, seed: 61, act: "stand" });
  c.strokeStyle = WOOD(p); c.lineWidth = 14; c.beginPath(); c.moveTo(hA[0] - 70, hA[1] + 4); c.lineTo(hB[0] + 70, hB[1] + 4); c.stroke();
  for (let i = 0; i < 16; i++) { const x = -40 + i * 76; lalang(c, p, x, cdY(x) + 50 + 80 * hash(i), 50 + 30 * hash(i), 0.15 * Math.sin(t * 1.1 + i) * (0.5 + g0), 10700 + i, GRASS(p, i), 1.8, 6); }
  fireflies(c, t, 12, 0, 1080, 1000, 1500, 121, 0.6, 10); specks(c, p, t, 24, 0, 1080, 900, 1400, 123, 0.3);
  fg(c, p, L, () => { c.fillRect(1010, -100, 110, 1000); }, 10);
}
function drawFound(c: C2, p: Pal, _u: number, t: number, L: LayerFn) {
  if (t < F_EN) drawClimb(c, p, L, t);
  else if (t < F_JU) drawHilltop(c, p, L, t);
  else if (t < F_BU) drawPondokFound(c, p, L, t);
  else drawCarry(c, p, L, t);
}
const foundLights = (_u: number, t: number): Light[] => {
  if (t < F_EN) return [spot(980, 520, 1500, 0.5, GOLD), cone([1300, 400], [300, 1300], 240, 0.42, GOLD, 0.75), cone([1300, 250], [700, 1500], 160, 0.28, GOLD, 0.6), spot(140, 940, 300, 0.36, GOLD), spot(540, 1500, 900, 0.2, GOLD)];
  if (t < F_JU) return [spot(840, 860, 1500, 0.62, GOLD), spot(HT.x, HT.y - 100, 400, 0.3, GOLD), spot(300, 1150, 600, 0.22, GOLD), spot(540, 1600, 900, 0.12, DUSK)];
  if (t < F_BU) return [spot(160, 820, 1300, 0.46, GOLD), cone([-200, 700], [560, 1000], 260, 0.5, GOLD, 0.7), spot(520, 920, 520, 0.3 + 0.06 * sst(F_PO, F_PO + 0.6, t), GOLD), spot(880, 760, 300, 0.2, GOLD), spot(540, 1600, 900, 0.14, GOLD)];
  return [spot(980, 700, 1400, 0.46, DUSK), cone([1300, 600], [500, 1300], 260, 0.4, DUSK, 0.6), spot(470, 1250, 600, 0.3, DUSK), spot(540, 1700, 900, 0.14, DUSK)];
};
const foundCam = cutsCam([
  { a: FA - 0.3, z0: 1.1, z1: 1.16, cx0: 540, cy0: 1080, cx1: 560, cy1: 1060 },
  { a: F_EN, z0: 1.06, z1: 1.2, cx0: 560, cy0: 1020, cx1: 600, cy1: 960 },
  { a: F_JU, z0: 1.16, z1: 1.2, cx0: 540, cy0: 900, cx1: 540, cy1: 900 },
  { a: F_PO, z0: 1.2, z1: 1.3, cx0: 540, cy0: 900, cx1: 500, cy1: 880 },
  { a: F_BU, z0: 1.1, z1: 1.12, cx0: 520, cy0: 1180, cx1: 540, cy1: 1170 },
], FB);

// ================================================================== assembly (chain() for hard cuts is applied in scenesB over RAW_A + RAW_B)
void W; void H; void NOON; void MOON; void fern; void durianFruit; void palmFrond; void liana; void bigLeaf; void cachedBlur; void LITR; void frog; void ant; void lowGlow; void SOIL; void INKL; void hi;
export const RAW_A: Shot[] = [
  hookShot(),
  { name: "who", a: WA, b: WB, dust: 0.4, draw: drawWho, lights: whoLights, amb: (_u, t) => (t < W_KH ? 0.32 : t < W_MI ? 0.34 : 0.32), cam: whoCam },
  { name: "lost", a: LA, b: LB, dust: 0.3, draw: (c, p, _u, t, L) => (t < LO_JA ? drawLostRows(c, p, L, t) : drawMaze(c, p, L, t)), lights: lostLights, amb: (_u, t) => (t < LO_JA ? 0.2 : 0.26), cam: lostCam },
  { name: "search", a: SA, b: SB, dust: 0.4, draw: (c, p, _u, t, L) => (t < S_DE ? drawSearchLine(c, p, L, t) : drawLapse(c, p, L, t)), lights: searchLights, amb: (_u, t) => (t < S_DE ? 0.4 : 0.3), cam: searchCam },
  { name: "found", a: FA, b: FB, dust: 0.5, draw: drawFound, lights: foundLights, amb: (_u, t) => (t < F_EN ? 0.3 : t < F_JU ? 0.24 : t < F_BU ? 0.3 : 0.24), cam: foundCam },
];
const NAMES_A = new Set(RAW_A.map((s) => s.name));
/** SHOTS_A: hard cut into lost (who -> lost). scenesB re-chains A+B for its own boundaries. */
export const SHOTS_A: Shot[] = chain(RAW_A, ["lost"]).filter((s) => NAMES_A.has(s.name));
