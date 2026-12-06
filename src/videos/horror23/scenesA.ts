// Horror23 "Vila Nabila" (Tinta Suluh 20), shots A: hook, viral, police, nobody, one. QUALITY v2 + analytics rules (moving frame 0, loop).
// TRUE REPORTS (The Star 18-20/11/2013 x4, Malay Mail 18-19/11/2013 x3, Utusan 2020, BH): Nov 2013, Johor Bahru. A viral social-media
// claim said 23 teenagers went missing after entering Villa Nabila, an abandoned hillside mansion said to be haunted. Police, a K9 unit and
// Bomba searched the same night. Police: the claim was untrue; only ONE missing report existed, for a 16-year-old boy friends said was seen
// going in. Next day he was found at a friend's house in Bandar Dato Onn (slept there, forgot to tell his mother).
// NEVER DRAWN: no ghost, no figure in a window, no face, no silhouette that is not a real person in the story. Every window hole and the
// doorway stay EMPTY (black or open sky). The teen (a minor) is unnamed, small, side view / from behind, never in distress.
// Every time comes from timeline.json via types.ts (CUE / SHOT_RANGE / walkPhase / breathPhase / mist / cricketsOn). In-shot hard cuts
// land on half frames (snap()); the frame straddling a hard shot boundary (police->nobody, nobody->one) is drawn by the earlier shot (chain()).
// Two passes (dark navy / lit woodcut paper) x light map; parallax L(depth); static scenery cached ONCE per pass (p.mode) offscreen; only
// living details are drawn per frame; deterministic hash() only. Small life kit from horror22/scenesA, patrol car + fire engine from horror17.
//
// LOOP HELPER (scenesB "question" must end on hook frame 0):
//   import * as A from "./scenesA";
//   A.drawVillaHook(c: C2, p: Pal, L: (depth: number) => void, t: number): void
//       t = the HOOK clock in seconds. Pass (t - QUESTION_END) so the last question frame draws t = 0 = hook frame 0. Negative t is safe:
//       all motion is sin/fmod based; the [berhantu] lamp flicker only acts around its cue.
//   A.hookLights(t: number): Light[]   A.hookCam(t: number): Cam (hookCam(0) === HOOK_CAM0)   A.HOOK_CAM0: Cam   A.HOOK_AMB: number
// Also exported for scenesB: drawVilla(c, p, L, t, VillaO) (the villa at night / day / dusk with behind/front callbacks), villaLights(),
// vH(y) (standing adult height at ground y in the villa set), dog(), cat(), tinyPerson(), phone colours, chain(), cutsCam(), K22 kit.
import { C2, Pal } from "../horror1/paint";
import { Shot, Light, Cam, RGB, SHOT_RANGE, CUE, TORCH, MOON, NOON, DUSK, PHONE, BEACON, move, settle, walkPhase, breathPhase, cricketsOn, mist, flick, W, H } from "./types";
import { lit, fg, fogBand, hash, clamp, lerp, gust } from "./kit";
import { kawan, penyelamat, strideLength, handAnchor } from "./cast";
import type { Joints, SidePose } from "./cast";
import { polis } from "../horror7/cast";
import { policeCar, fireEngine } from "../horror17/scenesA";
import * as K22 from "../horror22/scenesA";

export const { TAU, pc, DK, sst, pos, fmod, gs, snap, spot, cone, poly, rr, txt, cached, cachedBlur, glowDot, lowGlow, puff, moth, mothsAt, fireflies, flyer,
  web, frog, fallLeaf, litter, groundShadow, leafS, lalang, fern, fernClump, crown, specks, INKL, shade, hi, GRASS, FERN, LEAFD, LITR, BARK, ZINC, RUST, WOOD, WOOD2,
  trunk, liana, palmFrond, bigLeaf, amber, chain, cutsCam } = K22;
export type P2 = [number, number];
export type LayerFn = (d: number) => void;
export const FONT = K22.FONT;
export const SODIUM: RGB = [255, 166, 88], CITY: RGB = [255, 178, 120], BLUEB: RGB = [90, 130, 255], SCREEN: RGB = PHONE, FLASH: RGB = [240, 246, 255];
export const REN = (p: Pal, k = 0) => pc(p, ["#cfc4aa", "#c2b69a", "#d8ceb6", "#b8ac90"][k & 3], ["#141c2e", "#121a2b", "#161f33", "#101727"][k & 3]);
export const BRK = (p: Pal) => pc(p, "#9c8068", "#18172a");
export const VOID = (p: Pal) => pc(p, "#0a0806", "#000000");
export const SKIN = (p: Pal) => pc(p, "#b88a66", "#1a1c2a"), SKIN2 = (p: Pal) => pc(p, "#9a6e4e", "#121420");

// ================================================================== small extra life kit (dog, cat, bats, gecko, drips, tiny people)
/** K9 dog (Malinois / German shepherd shape) side view. (x, y) = ground under the chest; s = scale (1 -> ~300 px nose to rump).
 *  sniff 0..1 lowers the head to the ground; walk = gait phase (undefined = standing); harness + handle; leash ring returned. */
export function dog(c: C2, p: Pal, x: number, y: number, s: number, t: number, o: { dir?: 1 | -1; sniff?: number; walk?: number; wag?: number; seed?: number } = {}): P2 {
  const d = o.dir ?? 1, sn = o.sniff ?? 0, wk = o.walk, sd = o.seed ?? 1;
  const coat = pc(p, "#b8864a", "#151b2e"), coat2 = pc(p, "#9a6a36", "#10162a"), mask = pc(p, "#2a1c12", "#05070e"), ink = INKL(p, 1);
  const bob = sn * (6 * Math.sin(t * 11 + sd) + 3 * Math.sin(t * 17)), hd = sn * 92 + bob, br = 1 + 0.02 * Math.sin(t * 3.1);
  c.save(); c.translate(x, y); c.scale(d * s, s); c.lineCap = "round"; c.lineJoin = "round";
  const leg = (hx: number, hy: number, ph: number, fr: boolean, far: boolean) => {
    const sw = wk === undefined ? 0.04 * Math.sin(t * 0.8 + hx) : 0.42 * Math.sin(wk + ph), lift = wk === undefined ? 0 : Math.max(0, Math.sin(wk + ph + 1.4)) * 14;
    const kx = hx + Math.sin(sw) * 40 + (fr ? 4 : -10), ky = hy + 62 - lift * 0.5, fx = kx + Math.sin(sw * 1.2) * 30 + (fr ? 4 : 8), fy = -lift;
    c.strokeStyle = far ? coat2 : coat; c.lineWidth = fr ? 15 : 19; c.beginPath(); c.moveTo(hx, hy); c.lineTo(kx, ky); c.lineTo(fx, fy - 6); c.stroke();
    c.fillStyle = far ? coat2 : coat; c.beginPath(); c.ellipse(fx + 6, fy - 4, 11, 6, 0, 0, TAU); c.fill();
  };
  leg(58, -88, Math.PI, true, true); leg(-92, -88, 0, false, true);
  // tail (low bushy curve, slow wag)
  const wg = (o.wag ?? 0.5) * Math.sin(t * 5.2 + sd);
  c.strokeStyle = coat2; c.lineWidth = 16; c.beginPath(); c.moveTo(-118, -112); c.quadraticCurveTo(-160, -88 + 10 * wg, -168 - 8 * wg, -40); c.stroke();
  c.strokeStyle = mask; c.lineWidth = 9; c.beginPath(); c.moveTo(-162 - 6 * wg, -70); c.lineTo(-168 - 8 * wg, -42); c.stroke();
  // body: deep chest, tucked belly, sloped back
  c.fillStyle = coat; c.beginPath(); c.moveTo(-125, -120); c.bezierCurveTo(-90, -142 * br, 20, -148 * br, 66, -132); c.bezierCurveTo(92, -120, 96, -86, 80, -64);
  c.bezierCurveTo(60, -46, 20, -48, -10, -72); c.bezierCurveTo(-50, -82, -90, -70, -112, -78); c.bezierCurveTo(-134, -90, -136, -110, -125, -120); c.closePath(); c.fill();
  c.fillStyle = mask; c.beginPath(); c.moveTo(-100, -132); c.bezierCurveTo(-40, -150, 20, -150, 50, -138); c.bezierCurveTo(10, -128, -50, -122, -100, -118); c.closePath(); c.fill(); // dark saddle
  // neck + head (lowered by sniff)
  const nx = 78, ny = -124, hx = 132, hy = -170 + hd, mz: P2 = [hx + 66, hy + 22 + sn * 10];
  c.fillStyle = coat; c.beginPath(); c.moveTo(nx - 30, ny - 14); c.quadraticCurveTo(nx + 10, hy - 30, hx + 6, hy - 18); c.lineTo(hx + 18, hy + 26); c.quadraticCurveTo(nx + 30, ny + 40, nx - 8, ny + 50); c.closePath(); c.fill();
  c.beginPath(); c.ellipse(hx + 6, hy + 2, 30, 25, 0.25 + sn * 0.5, 0, TAU); c.fill();
  c.fillStyle = mask; c.beginPath(); c.moveTo(hx + 18, hy - 10); c.quadraticCurveTo(mz[0] - 10, mz[1] - 18, mz[0] + 4, mz[1] - 4); c.lineTo(mz[0] + 2, mz[1] + 6); c.quadraticCurveTo(hx + 30, hy + 30, hx + 12, hy + 22); c.closePath(); c.fill(); // muzzle (black mask)
  c.beginPath(); c.ellipse(mz[0] + 2, mz[1], 7, 6, 0, 0, TAU); c.fill(); // nose
  const ew = 0.06 * Math.sin(t * 2.3 + sd) + (sn > 0.5 ? -0.25 : 0);
  for (const [ex, k] of [[-6, 0.9], [8, 1]] as P2[]) { c.save(); c.translate(hx + ex, hy - 18); c.rotate(-0.35 + ew * k); c.fillStyle = mask; c.beginPath(); c.moveTo(-10, 4); c.lineTo(2, -40 * k); c.lineTo(14, 2); c.closePath(); c.fill(); c.restore(); } // pointed ears
  c.fillStyle = pc(p, "rgba(255,240,210,0.8)", "rgba(150,170,210,0.5)"); c.beginPath(); c.arc(hx + 18, hy - 4, 2.4, 0, TAU); c.fill(); // eye glint
  leg(50, -86, 0, true, false); leg(-98, -86, Math.PI, false, false);
  // harness: chest strap, girth strap, back pad with a handle
  c.strokeStyle = pc(p, "#2a2a30", "#020308"); c.lineWidth = 11; c.beginPath(); c.moveTo(50, -138); c.quadraticCurveTo(82, -100, 70, -62); c.moveTo(6, -146); c.quadraticCurveTo(14, -100, 0, -62); c.stroke();
  c.fillStyle = pc(p, "#2e2e36", "#030409"); c.beginPath(); c.roundRect(-30, -158, 80, 22, 6); c.fill();
  c.strokeStyle = pc(p, "#3a3a44", "#04050b"); c.lineWidth = 6; c.beginPath(); c.moveTo(-4, -158); c.quadraticCurveTo(10, -182, 26, -158); c.stroke(); // handle
  c.fillStyle = pc(p, "rgba(240,236,220,0.85)", "rgba(140,160,200,0.6)"); c.fillRect(-20, -152, 60, 4); // reflective strip
  c.strokeStyle = ink; c.lineWidth = 2; c.beginPath(); c.moveTo(-125, -120); c.bezierCurveTo(-90, -142 * br, 20, -148 * br, 66, -132); c.stroke();
  // breath puffs at the nose while sniffing
  if (sn > 0.3) for (let i = 0; i < 3; i++) { const q = fmod(t * 2.2 + i / 3, 1); puff(c, p, mz[0] + 14 + q * 30, mz[1] + 12 + q * 6, 6 + 16 * q, 0.12 * (1 - q) * sn, "220,210,190", "70,84,110"); }
  c.restore();
  return [x + d * 50 * s, y - 166 * s];
}
/** a stray cat sitting side view (tail flicks, ear twitch); s = scale (1 -> ~70 px tall) */
export function cat(c: C2, p: Pal, x: number, y: number, s: number, t: number, dir: 1 | -1 = 1, seed = 1) {
  const col = pc(p, ["#6a5a4a", "#c8a070", "#2a2622"][seed % 3], "#04060c"), tw = Math.sin(t * 1.3 + seed) * 0.5 + 0.5 * Math.pow(pos(Math.sin(t * 0.7 + seed)), 6);
  c.save(); c.translate(x, y); c.scale(dir * s, s); c.fillStyle = col; c.strokeStyle = col;
  c.beginPath(); c.ellipse(0, -24, 20, 26, -0.15, 0, TAU); c.fill(); c.beginPath(); c.ellipse(-8, -4, 22, 8, 0, 0, TAU); c.fill();
  c.beginPath(); c.arc(8, -56, 13, 0, TAU); c.fill();
  const ea = 0.15 * Math.pow(pos(Math.sin(t * 2.1 + seed * 3)), 8);
  c.beginPath(); c.moveTo(1, -64); c.lineTo(4 - 4 * ea, -80); c.lineTo(10, -66); c.moveTo(10, -66); c.lineTo(17, -79); c.lineTo(20, -60); c.fill();
  c.lineWidth = 6; c.lineCap = "round"; c.beginPath(); c.moveTo(-20, -6); c.quadraticCurveTo(-46, -4, -50 + 10 * tw, -26 - 14 * tw); c.stroke();
  c.fillStyle = pc(p, "rgba(220,230,120,0.9)", "rgba(170,220,140,0.55)"); c.beginPath(); c.arc(15, -58, 1.8, 0, TAU); c.fill();
  c.restore();
}
/** cheap tiny person (far crowd): body, head, legs swinging, optional phone light. h = height px */
export function tinyPerson(c: C2, p: Pal, x: number, y: number, h: number, ph: number, seed: number, dir = 1, phoneUp = 0) {
  const col = pc(p, ["#2a2622", "#3a3028", "#22262e", "#302a2a"][seed & 3], "#03050b"), sw = Math.sin(ph) * 0.35, hw = h * 0.09;
  c.fillStyle = col; c.strokeStyle = col; c.lineCap = "round";
  c.lineWidth = h * 0.075; c.beginPath(); c.moveTo(x, y - h * 0.46); c.lineTo(x + Math.sin(sw) * h * 0.22, y); c.moveTo(x, y - h * 0.46); c.lineTo(x - Math.sin(sw) * h * 0.22, y); c.stroke();
  rr(c, x - hw, y - h * 0.82, hw * 2, h * 0.4, hw); c.fill();
  c.beginPath(); c.arc(x + dir * h * 0.01, y - h * 0.9, h * 0.075, 0, TAU); c.fill();
  c.lineWidth = h * 0.05; c.beginPath(); c.moveTo(x, y - h * 0.76);
  if (phoneUp > 0) { c.lineTo(x + dir * h * 0.16, y - h * (0.72 + 0.2 * phoneUp)); c.stroke(); const lx = x + dir * h * 0.2, ly = y - h * (0.74 + 0.22 * phoneUp); glowDot(c, lx, ly, h * 0.22, 0.55, "236,244,255"); c.fillStyle = pc(p, "#fbfdff", "#c8d8ff"); c.fillRect(lx - 1.5, ly - 2, 3, 4); }
  else { c.lineTo(x - Math.sin(sw) * h * 0.14, y - h * 0.45); c.stroke(); }
  if (seed % 4 === 1) { c.fillStyle = col; c.beginPath(); c.arc(x + dir * h * 0.01, y - h * 0.92, h * 0.085, Math.PI, TAU); c.fill(); } // cap
}
export function bat(c: C2, p: Pal, x: number, y: number, s: number, t: number, i: number) {
  const f = 0.5 + 0.5 * Math.sin(t * 14 + i * 2.1); flyer(c, x, y, s, f, pc(p, "#1a1614", "#02030a"));
  c.fillStyle = pc(p, "#1a1614", "#02030a"); c.beginPath(); c.moveTo(x - s * 0.1, y); c.lineTo(x, y - s * 0.22); c.lineTo(x + s * 0.1, y); c.fill();
}
export function gecko(c: C2, p: Pal, x: number, y: number, s: number, t: number, rot = 0) {
  const dart = Math.pow(pos(Math.sin(t * 0.6 + x)), 12) * 14;
  c.save(); c.translate(x, y + dart); c.rotate(rot); c.fillStyle = pc(p, "#c8b898", "#1a2238"); c.strokeStyle = c.fillStyle as string; c.lineWidth = 2 * s; c.lineCap = "round";
  c.beginPath(); c.ellipse(0, 0, 3 * s, 11 * s, 0, 0, TAU); c.fill(); c.beginPath(); c.arc(0, -12 * s, 3.4 * s, 0, TAU); c.fill();
  c.beginPath(); c.moveTo(0, 10 * s); c.quadraticCurveTo(4 * s * Math.sin(t * 2), 20 * s, -2 * s, 26 * s);
  for (const [a, b] of [[-1, -6], [1, -6], [-1, 6], [1, 6]] as P2[]) { c.moveTo(0, b * s); c.lineTo(a * 8 * s, (b - 3) * s); }
  c.stroke(); c.restore();
}
export function drips(c: C2, p: Pal, x: number, y0: number, y1: number, t: number, per: number, seed: number) {
  const q = fmod(t / per + hash(seed), 1); if (q < 0.55) { const g = q / 0.55; c.fillStyle = pc(p, `rgba(200,210,220,${0.4 + 0.5 * g})`, `rgba(120,140,190,${0.3 + 0.4 * g})`); c.beginPath(); c.ellipse(x, y0 + 2 * g, 2.2, 2 + 2 * g, 0, 0, TAU); c.fill(); return; }
  const k = (q - 0.55) / 0.45, y = lerp(y0, y1, k * k); if (k < 0.95) { c.fillStyle = pc(p, "rgba(210,220,230,0.8)", "rgba(130,150,200,0.6)"); c.fillRect(x - 1, y - 6, 2, 8); }
  else { c.strokeStyle = pc(p, "rgba(220,226,232,0.6)", "rgba(130,150,200,0.45)"); c.lineWidth = 1.2; c.beginPath(); c.ellipse(x, y1, 10 * (k - 0.9) * 20, 3 * (k - 0.9) * 20, 0, 0, TAU); c.stroke(); }
}
/** puddle with a slow ripple + a glint of whatever light is near */
export function puddle(c: C2, p: Pal, x: number, y: number, rx: number, ry: number, t: number, seed: number, glint = 0.5) {
  c.fillStyle = pc(p, "rgba(70,74,78,0.55)", "rgba(20,32,56,0.6)"); c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fill();
  c.strokeStyle = pc(p, `rgba(240,236,220,${0.35 * glint})`, `rgba(140,160,210,${0.3 * glint})`); c.lineWidth = 1.2;
  for (let i = 0; i < 2; i++) { const q = fmod(t * 0.35 + i * 0.5 + hash(seed), 1); c.globalAlpha = 1 - q; c.beginPath(); c.ellipse(x + rx * 0.2, y, rx * 0.15 + rx * 0.6 * q, ry * 0.15 + ry * 0.6 * q, 0, 0, TAU); c.stroke(); }
  c.globalAlpha = 1; c.fillStyle = pc(p, `rgba(255,250,236,${0.5 * glint * (0.6 + 0.4 * Math.sin(t * 1.7 + seed))})`, `rgba(170,190,240,${0.4 * glint})`); c.beginPath(); c.ellipse(x - rx * 0.3, y - ry * 0.2, rx * 0.25, ry * 0.18, 0, 0, TAU); c.fill();
}

// ================================================================== THE VILLA (hook, police, one b, question, B crowd)
// A ruined two-storey hillside mansion: roof mostly gone (bare rafters, a few zinc sheets), jagged parapet, arched window HOLES (always empty),
// a portico with a broken balcony above the black arched doorway, a broad stair, an overgrown courtyard, gate pillars with one sodium lamp.
export type Tod = "night" | "day" | "dusk";
export const V = { x0: 250, x1: 830, base: 1112, mid: 905, top: 728, dx: 540, dw: 92, dt: 966 };
export const UPW = [330, 430, 650, 750], LOW = [325, 420, 660, 755];
/** standing adult height at ground y in the villa set (doorway base 1112 -> 122 px; gate line 1640 -> ~520 px) */
export const vH = (y: number) => 122 + (y - V.base) * 0.75;
export const LAMP: P2 = [196, 1004];
const STAIR = { top: 1112, bot: 1300, n: 8, tw: [452, 628] as P2, bw: [318, 762] as P2 };
export const stairAt = (q: number): { y: number; x0: number; x1: number } => ({ y: lerp(STAIR.top, STAIR.bot, q), x0: lerp(STAIR.tw[0], STAIR.bw[0], q), x1: lerp(STAIR.tw[1], STAIR.bw[1], q) });
function archPath(k: C2, cx: number, top: number, w: number, bot: number, fresh = true) { const r = w / 2; if (fresh) k.beginPath(); k.moveTo(cx - r, bot); k.lineTo(cx - r, top + r); k.arc(cx, top + r, r, Math.PI, 0); k.lineTo(cx + r, bot); k.closePath(); }
function blob(cx: number, cy: number, w: number, h: number, seed: number, n = 11): P2[] { const pts: P2[] = []; for (let i = 0; i < n; i++) { const a = (i / n) * TAU, r = 0.7 + 0.4 * hash(seed + i * 1.3); pts.push([cx + Math.cos(a) * w * 0.5 * r, cy + Math.sin(a) * h * 0.5 * r]); } return pts; }
function brickPatch(k: C2, p: Pal, x: number, y: number, w: number, h: number, seed: number) {
  const pts = blob(x, y, w, h, seed); k.fillStyle = BRK(p); poly(k, pts); k.fill();
  k.save(); poly(k, pts); k.clip(); k.strokeStyle = pc(p, "rgba(70,34,20,0.6)", "rgba(0,0,0,0.5)"); k.lineWidth = 1.2; k.beginPath();
  for (let yy = y - h / 2, r = 0; yy < y + h / 2; yy += 9, r++) { k.moveTo(x - w / 2, yy); k.lineTo(x + w / 2, yy); for (let xx = x - w / 2 + (r & 1 ? 0 : 11); xx < x + w / 2; xx += 22) { k.moveTo(xx, yy); k.lineTo(xx, yy + 9); } }
  k.stroke(); k.restore(); k.strokeStyle = INKL(p, 0.8); k.lineWidth = 1.6; poly(k, pts); k.stroke();
}
function crack(k: C2, p: Pal, x: number, y: number, len: number, a: number, seed: number) {
  k.strokeStyle = INKL(p, 0.9); k.lineWidth = 1.3; k.beginPath(); k.moveTo(x, y); let cx = x, cy = y;
  for (let i = 0; i < 7; i++) { const aa = a + (hash(seed + i) - 0.5) * 1.1; cx += Math.cos(aa) * len / 7; cy += Math.sin(aa) * len / 7; k.lineTo(cx, cy); if (hash(seed + i * 3) < 0.3) { k.moveTo(cx, cy); k.lineTo(cx + Math.cos(aa + 0.8) * len * 0.15, cy + Math.sin(aa + 0.8) * len * 0.15); k.moveTo(cx, cy); } }
  k.stroke();
}
function vine(k: C2, p: Pal, pts: P2[], seed: number, lw = 2.2, leaf = 14, dens = 1) {
  k.strokeStyle = pc(p, "#4a4430", "#060a14"); k.lineWidth = lw; k.beginPath(); pts.forEach(([x, y], i) => (i ? k.lineTo(x, y) : k.moveTo(x, y))); k.stroke();
  for (let s = 0; s < pts.length - 1; s++) { const [x0, y0] = pts[s], [x1, y1] = pts[s + 1], n = Math.round((Math.hypot(x1 - x0, y1 - y0) / 9) * dens);
    for (let i = 0; i < n; i++) { const q = i / n, h1 = hash(seed + s * 31 + i * 1.7); leafS(k, lerp(x0, x1, q), lerp(y0, y1, q), leaf * (0.6 + 0.6 * h1), h1 * TAU, leaf * 0.3, LEAFD(p, i + s)); } }
}
function vFar(k: C2, p: Pal, tod: Tod) {
  const night = tod === "night", day = tod === "day", g = k.createLinearGradient(0, -300, 0, 1000);
  if (day) { g.addColorStop(0, pc(p, "#cfd0c8", "#16223c")); g.addColorStop(0.6, pc(p, "#ebe5d2", "#22304e")); g.addColorStop(1, pc(p, "#efe4c8", "#28354f")); }
  else if (night) { g.addColorStop(0, pc(p, "#3a3c40", "#02050d")); g.addColorStop(0.55, pc(p, "#6e665a", "#081024")); g.addColorStop(1, pc(p, "#b48c62", "#1a1e34")); }
  else { g.addColorStop(0, pc(p, "#7e8098", "#0a1226")); g.addColorStop(0.55, pc(p, "#d8a888", "#1e2440")); g.addColorStop(1, pc(p, "#f2c08c", "#302a40")); }
  k.fillStyle = g; k.fillRect(-300, -300, 1680, 1600);
  if (night) for (let i = 0; i < 160; i++) { const s = 0.8 + 1.4 * hash(i * 7.7); k.fillStyle = pc(p, `rgba(250,246,236,${0.25 + 0.4 * hash(i)})`, `rgba(200,212,240,${0.3 + 0.5 * hash(i)})`); k.fillRect(-300 + hash(i * 5.7) * 1680, -300 + Math.pow(hash(i * 2.3), 1.4) * 900, s, s); }
  for (let i = 0; i < 9; i++) puff(k, p, -300 + hash(i * 4.4) * 1680, 160 + 420 * hash(i * 1.7), 160 + 120 * hash(i), day ? 0.5 : 0.28, day ? "250,248,240" : night ? "150,130,110" : "250,214,180", "40,52,84");
  // Straits horizon: far shore strip, the water, city on the near shore below the hill
  const hz = 812; k.fillStyle = pc(p, day ? "#a8aa9c" : "#3a3a3a", "#070d1c"); k.fillRect(-300, hz - 6, 1680, 8);
  for (let i = 0; i < 40; i++) { const x = -300 + hash(i * 3.9) * 1680; k.fillRect(x, hz - 6 - 8 * hash(i), 6 + 16 * hash(i * 2), 8 * hash(i) + 2); } // far towers
  k.fillStyle = pc(p, day ? "#b8bcb0" : night ? "#5a5248" : "#c89878", "#0b1428"); k.fillRect(-300, hz + 2, 1680, 34);
  k.fillStyle = pc(p, day ? "#8e9080" : "#2a2622", "#050a16"); k.beginPath(); k.moveTo(-300, hz + 36); for (let x = -300; x <= 1380; x += 24) k.lineTo(x, hz + 30 - 10 * hash(x * 0.37) - 6 * Math.sin(x * 0.01)); k.lineTo(1380, 1300); k.lineTo(-300, 1300); k.closePath(); k.fill();
  for (let i = 0; i < 260; i++) { const x = -300 + hash(i * 1.37) * 1680, y = hz + 36 + Math.pow(hash(i * 2.71), 0.8) * 150; // the city: roofs by day, lights by night
    if (day) { k.fillStyle = pc(p, ["#c8c0ac", "#b0a690", "#d8d0bc"][i % 3], "#0c1428"); k.fillRect(x, y, 10 + 14 * hash(i), 5 + 6 * hash(i * 3)); }
    else { const w = hash(i * 9.1) < 0.7; k.fillStyle = w ? `rgba(255,${190 + Math.round(40 * hash(i))},${120 + Math.round(60 * hash(i * 2))},${night ? 0.85 : 0.5})` : `rgba(230,240,255,${night ? 0.8 : 0.4})`; k.fillRect(x, y, 2 + 2 * hash(i * 4), 2); } }
  if (!day) for (let i = 0; i < 30; i++) { const x = -300 + hash(i * 6.1) * 1680; k.fillStyle = `rgba(255,214,150,${night ? 0.5 : 0.3})`; k.fillRect(x, hz - 8 - 3 * hash(i), 2, 2); } // far shore lights
  // the hill crest behind the villa with a dark tree line
  k.fillStyle = pc(p, day ? "#7a7c5c" : "#2e3026", "#040814"); k.beginPath(); k.moveTo(-300, 1300); k.lineTo(-300, 990); for (let x = -300; x <= 1380; x += 20) k.lineTo(x, 1000 - 90 * Math.exp(-Math.pow((x - 540) / 520, 2)) - 12 * hash(x * 0.21)); k.lineTo(1380, 1300); k.closePath(); k.fill();
  for (let i = 0; i < 40; i++) { const x = -300 + hash(i * 2.9) * 1680; crown(k, x, 930 + 60 * Math.abs((x - 540) / 900) + 20 * hash(i), 40 + 40 * hash(i * 3), 300 + i, pc(p, day ? "#6e7454" : "#262a20", "#03070f"), 16); }
}
function vTrees(k: C2, p: Pal) {
  trunk(k, p, 30, 1200, 260, 54, 0.02, 41, { col: BARK(p, 1) }); trunk(k, p, 1050, 1200, 300, 48, -0.03, 42, { col: BARK(p, 2) });
  for (const [x, y, r, s] of [[40, 360, 190, 1], [-60, 540, 170, 2], [170, 290, 140, 3], [130, 470, 120, 4], [-20, 200, 150, 5], [1060, 410, 180, 6], [960, 320, 120, 7], [1150, 580, 160, 8], [1000, 220, 130, 9]] as [number, number, number, number][]) crown(k, x, y, r, 500 + s * 13, LEAFD(p, s), 40);
  for (let i = 0; i < 8; i++) liana(k, p, -40 + hash(i * 3.3) * 240, 420 + 80 * hash(i), -40 + hash(i * 5.1) * 280, 700 + 200 * hash(i * 2), 60 + 80 * hash(i * 7), 2, 700 + i);
  for (let i = 0; i < 6; i++) liana(k, p, 920 + hash(i * 2.3) * 220, 420 + 80 * hash(i), 900 + hash(i * 4.1) * 240, 640 + 200 * hash(i * 3), 60 + 80 * hash(i * 5), 2, 720 + i);
  // bamboo clump behind the right wing, shrubs along the base of the hill
  for (let i = 0; i < 9; i++) { const x = 900 + i * 18, top = 640 + 60 * hash(i); k.strokeStyle = pc(p, "#6e7448", "#050a14"); k.lineWidth = 7; k.beginPath(); k.moveTo(x, 1110); k.quadraticCurveTo(x + 10, (1110 + top) / 2, x + 40 + 30 * hash(i), top); k.stroke(); for (let j = 0; j < 6; j++) leafS(k, x + 30 + 30 * hash(i) - j * 4, top + j * 36, 38, Math.PI * (0.15 + 0.7 * hash(i * 9 + j)), 7, LEAFD(p, i + j)); }
  for (let i = 0; i < 22; i++) crown(k, -260 + hash(i * 4.7) * 1600, 1080 + 30 * hash(i), 40 + 30 * hash(i * 2), 800 + i, LEAFD(p, i), 14);
}
function vVilla(k: C2, p: Pal) {
  const { x0, x1, base, mid } = V, ink = INKL(p, 1);
  // roof remains: a broken ridge beam, bare rafters, a few zinc sheets on the right
  k.strokeStyle = WOOD2(p); k.lineCap = "round"; k.lineWidth = 12; k.beginPath(); k.moveTo(300, 618); k.lineTo(505, 604); k.stroke();
  k.lineWidth = 8; k.beginPath(); for (let i = 0; i < 7; i++) { if (i === 3) continue; const rx = 290 + i * 34; k.moveTo(rx + 10, 616 - i * 2); k.lineTo(rx - 30 + (i === 5 ? 20 : 0), i === 5 ? 690 : 736); } k.stroke();
  k.lineWidth = 9; k.beginPath(); k.moveTo(640, 612); k.lineTo(830, 610); k.stroke(); k.lineWidth = 7; k.beginPath(); for (let i = 0; i < 6; i++) { const rx = 650 + i * 36; k.moveTo(rx, 612); k.lineTo(rx + 34, 736); } k.stroke();
  for (let i = 0; i < 3; i++) { const zx = 662 + i * 46; k.fillStyle = i === 1 ? RUST(p) : ZINC(p); poly(k, [[zx, 614], [zx + 44, 614], [zx + 70, 700 - i * 18], [zx + 26, 704 - i * 18]]); k.fill(); k.strokeStyle = pc(p, "rgba(60,58,50,0.5)", "rgba(0,0,0,0.4)"); k.lineWidth = 1; k.beginPath(); for (let j = 1; j < 6; j++) { k.moveTo(zx + j * 8, 614); k.lineTo(zx + 26 + j * 8, 704 - i * 18); } k.stroke(); }
  // right wing (upper floor collapsed), left wing (single storey, roofless)
  k.fillStyle = REN(p, 3); poly(k, [[830, 742], [856, 770], [872, 812], [892, 800], [918, 870], [918, base], [830, base]]); k.fill(); k.strokeStyle = ink; k.lineWidth = 2.5; k.stroke();
  k.fillStyle = VOID(p); archPath(k, 872, 960, 46, 1060); k.fill();
  k.fillStyle = REN(p, 1); poly(k, [[122, 1004], [140, 972], [168, 980], [196, 948], [228, 958], [250, 940], [250, base], [122, base]]); k.fill(); k.strokeStyle = ink; k.lineWidth = 2.5; k.stroke();
  k.fillStyle = VOID(p); archPath(k, 186, 1004, 52, 1082); k.fill();
  // main block with the jagged parapet (a big broken notch right of centre)
  const top: P2[] = []; for (let x = x0; x <= x1; x += 14) { let y = V.top + 10 * hash(x * 0.13) - 6; if (x > 566 && x < 650) y += 34 * Math.sin(((x - 566) / 84) * Math.PI) + 6 * hash(x); if (x < 290) y += 8; top.push([x, y]); }
  k.fillStyle = REN(p); poly(k, [...top, [x1, base], [x0, base]]); k.fill();
  // render tone: damp gradient at the base, stains streaking down from the parapet + under each sill
  const dg = k.createLinearGradient(0, base - 160, 0, base); dg.addColorStop(0, "rgba(0,0,0,0)"); dg.addColorStop(1, pc(p, "rgba(60,64,40,0.4)", "rgba(0,0,0,0.35)")); k.fillStyle = dg; k.fillRect(x0, base - 160, x1 - x0, 160);
  for (let i = 0; i < 34; i++) { const sx = x0 + hash(i * 3.1) * (x1 - x0), sy = V.top + 10, sl = 80 + 260 * hash(i * 1.7), gg = k.createLinearGradient(0, sy, 0, sy + sl); gg.addColorStop(0, pc(p, "rgba(40,36,26,0.32)", "rgba(0,0,0,0.3)")); gg.addColorStop(1, "rgba(0,0,0,0)"); k.fillStyle = gg; k.fillRect(sx, sy, 4 + 14 * hash(i * 5), sl); }
  // the cornice band between floors
  k.fillStyle = REN(p, 3); k.fillRect(x0 - 8, mid, x1 - x0 + 16, 14); k.fillStyle = shade(p, 0.35); k.fillRect(x0 - 8, mid + 14, x1 - x0 + 16, 10); k.strokeStyle = ink; k.lineWidth = 2; k.strokeRect(x0 - 8, mid, x1 - x0 + 16, 14);
  // exposed brick where the render fell off
  for (const [x, y, w, h, s] of [[285, 800, 60, 70, 1], [470, 760, 50, 40, 2], [600, 1040, 70, 60, 3], [805, 860, 40, 80, 4], [380, 1095, 90, 30, 5], [700, 770, 46, 36, 6], [270, 1010, 30, 60, 7], [560, 860, 36, 30, 8]] as number[][]) brickPatch(k, p, x, y, w, h, s * 17);
  for (let i = 0; i < 16; i++) crack(k, p, x0 + hash(i * 7.3) * (x1 - x0), V.top + 30 + hash(i * 2.9) * 340, 40 + 60 * hash(i), Math.PI / 2 + (hash(i * 5) - 0.5) * 1.2, 900 + i * 11);
  // windows: upper + lower arched holes (two upper ones open to the sky: the back wall is gone)
  for (const [i, wx] of UPW.entries()) {
    const sky = i === 0 || i === 3; if (sky) { const sg = k.createLinearGradient(0, 770, 0, 866); sg.addColorStop(0, pc(p, "#7a6e5e", "#0c1428")); sg.addColorStop(1, pc(p, "#4a443a", "#060b18")); k.fillStyle = sg; } else k.fillStyle = VOID(p);
    archPath(k, wx, 770, 66, 866); k.fill(); k.strokeStyle = ink; k.lineWidth = 2.4; k.stroke();
    k.fillStyle = REN(p, 3); k.fillRect(wx - 42, 866, 84, 9); k.fillStyle = REN(p, 2); poly(k, [[wx - 7, 764], [wx + 7, 764], [wx + 5, 778], [wx - 5, 778]]); k.fill(); // sill + keystone
    if (sky) { k.fillStyle = VOID(p); k.fillRect(wx - 33, 846, 66, 20); } // the sill-height stub of the inner floor
  }
  for (const [i, wx] of LOW.entries()) {
    k.fillStyle = VOID(p); archPath(k, wx, 984, 68, 1080); k.fill(); k.strokeStyle = ink; k.lineWidth = 2.4; k.stroke(); k.fillStyle = REN(p, 3); k.fillRect(wx - 42, 1080, 84, 9);
    if (i === 1 || i === 2) { k.strokeStyle = RUST(p); k.lineWidth = 3.2; k.beginPath(); for (let j = 0; j < 5; j++) { const gx = wx - 26 + j * 13; k.moveTo(gx, 1000 + (j === 3 && i === 2 ? 40 : 0)); k.lineTo(gx + (j === 3 && i === 2 ? 8 : 0), 1080); } k.moveTo(wx - 32, 1030); k.lineTo(wx + 32, 1030); k.stroke(); } // rusted grilles (one bar bent)
  }
  // the balcony door hole above the portico
  k.fillStyle = VOID(p); archPath(k, V.dx, 772, 76, 896); k.fill(); k.strokeStyle = ink; k.lineWidth = 2.4; k.stroke();
  // portico: balcony slab, broken balustrade, two columns (one chipped)
  k.fillStyle = REN(p, 2); k.fillRect(438, 892, 204, 18); k.fillStyle = shade(p, 0.4); k.fillRect(438, 910, 204, 12); k.strokeStyle = ink; k.lineWidth = 2; k.strokeRect(438, 892, 204, 18);
  k.fillStyle = REN(p, 1); for (let i = 0; i < 12; i++) { if (i === 4 || i === 5 || i === 9) continue; const bx = 448 + i * 16; k.beginPath(); k.ellipse(bx + 4, 878, 4, 9, 0, 0, TAU); k.fill(); k.fillRect(bx + 1, 866, 6, 26); }
  k.fillStyle = REN(p, 3); k.fillRect(442, 860, 104, 7); poly(k, [[600, 860], [640, 860], [640, 867], [612, 874]]); k.fill(); // handrail (gap in the middle)
  for (const cx of [462, 618]) { k.fillStyle = REN(p, cx > 500 ? 2 : 0); k.fillRect(cx - 14, 922, 28, base - 922); k.fillStyle = REN(p, 3); k.fillRect(cx - 19, 922, 38, 10); k.fillRect(cx - 19, base - 12, 38, 12);
    k.strokeStyle = pc(p, "rgba(60,50,36,0.4)", "rgba(0,0,0,0.35)"); k.lineWidth = 1.2; k.beginPath(); for (let j = -2; j <= 2; j++) { k.moveTo(cx + j * 5, 934); k.lineTo(cx + j * 5, base - 14); } k.stroke(); k.strokeStyle = ink; k.lineWidth = 2; k.strokeRect(cx - 14, 922, 28, base - 922); }
  brickPatch(k, p, 618, 1010, 26, 46, 77);
  // the doorway: arched, pitch black, the frame worn
  k.fillStyle = REN(p, 3); archPath(k, V.dx, V.dt - 12, V.dw + 24, base); k.fill();
  k.fillStyle = VOID(p); archPath(k, V.dx, V.dt, V.dw, base); k.fill(); k.strokeStyle = ink; k.lineWidth = 3; k.stroke();
  k.fillStyle = WOOD2(p); poly(k, [[V.dx - V.dw / 2 - 2, 1000], [V.dx - V.dw / 2 + 12, 1004], [V.dx - V.dw / 2 + 6, base], [V.dx - V.dw / 2 - 8, base]]); k.fill(); // a door-frame stub
  // plinth + moss, creeper masses climbing the walls, ferns in the cracks
  k.fillStyle = REN(p, 3); k.fillRect(118, base - 16, 804, 16); k.fillStyle = pc(p, "rgba(90,110,50,0.45)", "rgba(10,20,30,0.4)"); for (let i = 0; i < 60; i++) { k.beginPath(); k.ellipse(120 + hash(i * 3.3) * 800, base - 10 - 20 * hash(i), 10 + 16 * hash(i * 2), 5 + 6 * hash(i), 0, 0, TAU); k.fill(); }
  vine(k, p, [[260, 1110], [280, 1020], [262, 950], [300, 870], [282, 790], [320, 740]], 11, 3, 16, 1.6);
  vine(k, p, [[300, 1110], [340, 1060], [372, 980], [356, 920], [394, 880]], 12, 2.4, 14, 1.4);
  vine(k, p, [[810, 1110], [790, 1040], [820, 960], [796, 880], [826, 800], [812, 744]], 13, 3, 16, 1.6);
  vine(k, p, [[880, 1110], [900, 1020], [880, 930], [910, 870]], 14, 2.4, 14, 1.4);
  vine(k, p, [[140, 1110], [160, 1050], [150, 990]], 15, 2.2, 13, 1.4);
  for (const [x, y] of [[352, 728], [470, 732], [712, 726], [600, 905], [250, 942], [880, 820], [400, 905], [780, 905]] as P2[]) fernClump(k, x, y, 30, 0, x, FERN(p, x), 1.4);
  // mould shadows inside the window reveals
  k.strokeStyle = ink; k.lineWidth = 2.5; poly(k, [...top, [x1, base], [x0, base]]); k.stroke();
}
function vYard(k: C2, p: Pal, tod: Tod) {
  const { base } = V, g = k.createLinearGradient(0, base, 0, 2000);
  g.addColorStop(0, pc(p, "#8a8660", "#0b1323")); g.addColorStop(0.4, pc(p, "#7a7450", "#09101e")); g.addColorStop(1, pc(p, "#5e5a3c", "#060b16")); k.fillStyle = g; k.fillRect(-300, base - 4, 1680, 2000 - base + 4);
  // tiled terrace in front of the stair (broken tiles, gaps with weeds)
  for (let i = 0; i < 70; i++) { const q = hash(i * 2.2), x = 300 + hash(i * 3.7) * 480, y = 1292 + q * 70, s = 18 + 10 * q; if (hash(i * 9.1) < 0.3) continue; k.fillStyle = pc(p, ["#c0b8a4", "#b0a890", "#a89c84"][i % 3], "#0f1728"); poly(k, [[x, y], [x + s * 1.4, y - 1], [x + s * 1.5, y + s * 0.5], [x + 2, y + s * 0.55]]); k.fill(); }
  // the broad stair: 8 steps widening toward us, cracked, roots across
  for (let i = STAIR.n - 1; i >= 0; i--) { const q0 = i / STAIR.n, q1 = (i + 1) / STAIR.n, a = stairAt(q0), b = stairAt(q1), mid0 = (a.y + b.y) / 2;
    k.fillStyle = REN(p, 0); poly(k, [[a.x0, a.y], [a.x1, a.y], [b.x1, mid0], [b.x0, mid0]]); k.fill(); // tread
    k.fillStyle = REN(p, 3); poly(k, [[b.x0, mid0], [b.x1, mid0], [b.x1, b.y], [b.x0, b.y]]); k.fill(); // riser
    k.fillStyle = shade(p, 0.2); k.fillRect(b.x0, mid0, b.x1 - b.x0, 4); k.strokeStyle = INKL(p, 0.8); k.lineWidth = 1.5; k.beginPath(); k.moveTo(b.x0, mid0); k.lineTo(b.x1, mid0); k.stroke();
    for (let j = 0; j < 3; j++) if (hash(i * 7 + j) < 0.5) { const cx = lerp(b.x0, b.x1, hash(i * 3 + j * 5)); k.fillStyle = shade(p, 0.45); poly(k, [[cx, mid0], [cx + 26, mid0], [cx + 18, mid0 + 10], [cx + 4, mid0 + 9]]); k.fill(); } // chipped nosings
  }
  for (const s of [-1, 1]) { const ax = s < 0 ? STAIR.tw[0] : STAIR.tw[1], bx = s < 0 ? STAIR.bw[0] : STAIR.bw[1]; k.fillStyle = REN(p, 1); poly(k, [[ax + s * 6, STAIR.top - 30], [ax + s * 22, STAIR.top - 26], [bx + s * 28, STAIR.bot - 8], [bx + s * 28, STAIR.bot + 14], [bx + s * 2, STAIR.bot + 14]]); k.fill(); k.strokeStyle = INKL(p, 1); k.lineWidth = 2; k.stroke(); } // low side walls
  for (let i = 0; i < 5; i++) { const q = 0.15 + i * 0.17, a = stairAt(q); k.strokeStyle = pc(p, "#5a4a36", "#05080f"); k.lineWidth = 3 + 2 * hash(i); k.beginPath(); const x0 = lerp(a.x0, a.x1, hash(i * 2.3)); k.moveTo(x0 - 40, a.y + 4); k.quadraticCurveTo(x0, a.y - 6, x0 + 60 + 30 * hash(i), a.y + 14); k.stroke(); } // roots over the steps
  for (let i = 0; i < 10; i++) { const a = stairAt(hash(i * 4.1)); fernClump(k, lerp(a.x0, a.x1, hash(i * 1.9)), a.y + 2, 16 + 10 * hash(i), 0, 60 + i, FERN(p, i), 1.2); }
  // courtyard: a dry cracked fountain basin, the old mattress spring, a fallen beam, zinc on the ground, stones, litter
  { const fx = 196, fy = 1318; k.fillStyle = REN(p, 3); k.beginPath(); k.ellipse(fx, fy, 96, 26, 0, 0, TAU); k.fill(); k.fillStyle = shade(p, 0.55); k.beginPath(); k.ellipse(fx, fy - 4, 80, 17, 0, 0, TAU); k.fill(); k.fillStyle = REN(p, 1); k.fillRect(fx - 10, fy - 70, 20, 64); k.beginPath(); k.ellipse(fx, fy - 72, 34, 9, 0, 0, TAU); k.fill(); crack(k, p, fx - 60, fy - 6, 50, 0.2, 331); }
  { const mx = 760, my = 1366; k.strokeStyle = RUST(p); k.lineWidth = 2.4; k.beginPath(); k.rect(mx - 90, my - 22, 180, 44); for (let i = 0; i < 9; i++) for (let j = 0; j < 2; j++) { const cx = mx - 78 + i * 19.5, cy = my - 10 + j * 20; k.moveTo(cx + 7, cy); k.ellipse(cx, cy, 7, 7, 0, 0, TAU); } k.stroke(); } // bed-spring frame (no mattress left)
  k.fillStyle = WOOD2(p); poly(k, [[600, 1198], [840, 1176], [846, 1190], [606, 1214]]); k.fill(); k.strokeStyle = INKL(p, 1); k.lineWidth = 1.6; k.stroke(); // fallen roof beam
  k.fillStyle = ZINC(p); poly(k, [[880, 1262], [980, 1250], [996, 1300], [890, 1318]]); k.fill(); k.strokeStyle = RUST(p); k.lineWidth = 1; k.beginPath(); for (let j = 1; j < 9; j++) { k.moveTo(880 + j * 12, 1262 - j * 1.4); k.lineTo(890 + j * 12, 1318 - j * 2); } k.stroke();
  for (let i = 0; i < 30; i++) { k.fillStyle = pc(p, "#9a9284", "#10141e"); const y = 1150 + hash(i * 2.3) * 700; k.beginPath(); k.ellipse(-200 + hash(i * 4.1) * 1480, y, 6 + 10 * hash(i) * (y / 1300), 4 + 4 * hash(i), 0, 0, TAU); k.fill(); }
  litter(k, p, -280, 1360, 1130, 1960, 260, 230, 1);
  for (let i = 0; i < 320; i++) { const y = 1120 + Math.pow(hash(i * 2.9), 1.1) * 860, x = -280 + hash(i * 1.7) * 1640; if (y < 1310 && x > 300 && x < 790) continue; lalang(k, p, x, y, (16 + 30 * hash(i)) * (0.4 + (y - 1100) / 600), (hash(i * 5) - 0.5) * 0.7, 2300 + i, GRASS(p, i), 1.2 + (y - 1100) / 700, 6); }
  void tod;
}
function vGate(k: C2, p: Pal) {
  // low perimeter wall (broken), the two gate pillars, the left gate leaf hanging open, the right one fallen in the grass, the lamp post
  k.fillStyle = REN(p, 3); poly(k, [[-300, 1560], [96, 1540], [96, 1640], [-300, 1660]]); k.fill(); poly(k, [[904, 1540], [1040, 1548], [1060, 1520], [1100, 1560], [1380, 1570], [1380, 1660], [904, 1640]]); k.fill();
  k.strokeStyle = INKL(p, 1); k.lineWidth = 2; k.beginPath(); k.moveTo(-300, 1560); k.lineTo(96, 1540); k.moveTo(904, 1540); k.lineTo(1040, 1548); k.lineTo(1060, 1520); k.lineTo(1100, 1560); k.lineTo(1380, 1570); k.stroke();
  for (const [x0, s] of [[96, 1], [826, 2]] as P2[]) { k.fillStyle = REN(p, s); k.fillRect(x0, 1290, 78, 360); k.fillStyle = REN(p, 3); k.fillRect(x0 - 8, 1276, 94, 18); k.fillRect(x0 - 4, 1262, 86, 14); k.strokeStyle = INKL(p, 1); k.lineWidth = 2.4; k.strokeRect(x0, 1290, 78, 360);
    brickPatch(k, p, x0 + 40, 1400 + 60 * s, 40, 60, 40 + s); crack(k, p, x0 + 20, 1300, 120, Math.PI / 2, 60 + s); vine(k, p, [[x0 + 70, 1650], [x0 + 60, 1560], [x0 + 74, 1460], [x0 + 50, 1360], [x0 + 64, 1290]], 80 + s, 2.6, 16, 1.4); }
  // left gate leaf: rusted bars, swung open toward us
  k.strokeStyle = RUST(p); k.lineWidth = 5; k.beginPath(); k.moveTo(174, 1330); k.lineTo(330, 1380); k.moveTo(174, 1600); k.lineTo(330, 1620); k.moveTo(174, 1460); k.lineTo(330, 1500); k.stroke();
  k.lineWidth = 3.4; k.beginPath(); for (let i = 0; i <= 9; i++) { const q = i / 9, x = lerp(174, 330, q); k.moveTo(x, lerp(1330, 1380, q) - 14); k.lineTo(x, lerp(1600, 1620, q)); } k.stroke();
  // right leaf fallen flat in the grass
  k.lineWidth = 3; k.beginPath(); for (let i = 0; i <= 8; i++) { const x = 620 + i * 22; k.moveTo(x, 1650); k.lineTo(x + 40, 1700); } k.moveTo(620, 1650); k.lineTo(800, 1646); k.moveTo(660, 1700); k.lineTo(840, 1696); k.stroke();
  // the sodium lamp post on the left pillar (lamp head drawn live)
  k.strokeStyle = pc(p, "#4a4a4a", "#05070e"); k.lineWidth = 7; k.beginPath(); k.moveTo(132, 1262); k.lineTo(132, 1000); k.quadraticCurveTo(134, 980, 160, 986); k.lineTo(LAMP[0] - 6, LAMP[1] - 8); k.stroke();
  // near grass, ferns, a few big leaves at the base
  for (let i = 0; i < 50; i++) { const x = -260 + hash(i * 4.7) * 1600, y = 1680 + hash(i * 2.1) * 360; lalang(k, p, x, y, 110 + 120 * hash(i), (hash(i * 3) - 0.5) * 0.6, 3300 + i, pc(p, ["#6e6c3a", "#7a7642", "#5e5e32"][i % 3], "#03060c"), 2.6, 9); }
  for (let i = 0; i < 10; i++) fernClump(k, -200 + hash(i * 6.1) * 1480, 1860 + hash(i * 2.7) * 160, 130 + 60 * hash(i), 0, 3400 + i, pc(p, "#4e6030", "#03060c"), 2.2);
  for (let i = 0; i < 6; i++) bigLeaf(k, p, -100 + hash(i * 8.3) * 1300, 1700 + 120 * hash(i), 60 + 40 * hash(i), -Math.PI / 2 + (hash(i * 2) - 0.5) * 1.2, LEAFD(p, i));
}
/** all the cached villa layers, drawn statically in world coordinates (for the phone photo) */
export function villaStatic(c: C2, p: Pal, tod: Tod, gate = true) {
  cachedBlur(c, p, "h23_v_far_" + tod, -300, -300, 1680, 1600, 0.4, 2, (k) => vFar(k, p, tod));
  cached(c, p, "h23_v_trees", -300, 100, 1680, 1150, 0.5, (k) => vTrees(k, p));
  cached(c, p, "h23_v_villa", 100, 580, 840, 560, 0.75, (k) => vVilla(k, p));
  cached(c, p, "h23_v_yard_" + tod, -300, 1100, 1680, 900, 0.5, (k) => vYard(k, p, tod));
  if (gate) cached(c, p, "h23_v_gate", -300, 960, 1680, 1200, 0.5, (k) => vGate(k, p));
}
export type VillaO = { tod: Tod; lamp?: number; gate?: boolean; behind?: () => void; front?: () => void; near?: () => void; cat?: boolean; crowd?: number };
export const lampOn = (tod: Tod) => (tod === "night" ? 1 : tod === "dusk" ? 0.7 : 0);
/** the villa, a pure function of t (negative t safe). lamp = sodium lamp brightness (0 off) */
export function drawVilla(c: C2, p: Pal, L: LayerFn, t: number, o: VillaO) {
  const tod = o.tod, night = tod !== "day", g0 = gust(t), ms = mist(Math.max(0, t)), cr = cricketsOn(Math.max(0, t)), lamp = o.lamp ?? lampOn(tod);
  L(0.4); cachedBlur(c, p, "h23_v_far_" + tod, -300, -300, 1680, 1600, 0.4, 2, (k) => vFar(k, p, tod));
  if (DK(p) && night) { glowDot(c, 540, 860, 760, tod === "night" ? 0.2 : 0.14, "255,170,110"); for (let i = 0; i < 24; i++) { const x = -300 + hash(i * 7.3) * 1680, y = 860 + hash(i * 3.1) * 130, tw = Math.pow(pos(Math.sin(t * (1 + hash(i)) + i * 2.3)), 4); glowDot(c, x, y, 7, 0.5 * tw, "255,220,170"); } } // city lights twinkle
  if (tod === "night") for (let i = 0; i < 18; i++) { const tw = Math.pow(pos(Math.sin(t * 0.9 + i * 1.7)), 6); if (tw < 0.05) continue; c.fillStyle = pc(p, `rgba(255,250,236,${0.6 * tw})`, `rgba(220,230,255,${0.8 * tw})`); c.fillRect(-300 + hash(i * 3.3 + 1) * 1680, -260 + hash(i * 1.9) * 700, 2.4, 2.4); } // star twinkles
  for (let i = 0; i < 4; i++) { const q = fmod((t + i * 5.3) / 22, 1); puff(c, p, lerp(-300, 1380, q), 220 + 90 * i + 20 * Math.sin(t * 0.2 + i), 150, (tod === "day" ? 0.3 : 0.16) * Math.sin(q * Math.PI), tod === "day" ? "250,248,240" : "150,130,110", "50,62,94"); } // slow clouds
  for (let i = 0; i < 6; i++) { const q = fmod(t * 0.02 + i / 6, 1); c.fillStyle = pc(p, `rgba(255,236,200,${0.25 * Math.sin(q * Math.PI)})`, `rgba(200,180,150,${0.25 * Math.sin(q * Math.PI)})`); c.fillRect(-300 + hash(i * 4.4) * 1680 + 2 * Math.sin(t * 2 + i), 816 + 6 * hash(i) + q * 20, 1.6, 6 + 8 * q); } // light streaks on the Straits
  if (tod === "day") for (let i = 0; i < 5; i++) { const q = fmod((t + i * 2.3) / 10, 1); flyer(c, lerp(1250, -150, q), 300 + i * 50 + 30 * Math.sin(q * 6 + i), 9 + i, 0.5 + 0.5 * Math.sin(t * 9 + i), pc(p, "#3a3028", "#04060e")); }
  else for (let i = 0; i < 3; i++) { const q = fmod((t + i * 2.9 + 0.8) / 6.5, 1); bat(c, p, lerp(-120, 1220, q) + 40 * Math.sin(q * 17 + i), 380 + i * 90 + 50 * Math.sin(q * 9 + i * 2), 16 + 4 * i, t, i); } // bats
  fogBand(c, p, 900, 110, (lit(p) ? 0.3 : 0.36) * (0.6 + ms), t, 2, -300, 1380);
  L(0.8); cached(c, p, "h23_v_trees", -300, 100, 1680, 1150, 0.5, (k) => vTrees(k, p));
  for (let i = 0; i < 18; i++) { const x = i < 9 ? -60 + i * 30 : 900 + (i - 9) * 30, y = 260 + 60 * hash(i) + (i % 3) * 120; leafS(c, x, y, 44, Math.PI / 2 + 0.4 * Math.sin(t * 0.8 + i) * (0.4 + g0) + (hash(i) - 0.5), 12, LEAFD(p, i)); } // canopy edges stirring
  for (let i = 0; i < 9; i++) { const x = 900 + i * 18 + 30 * hash(i), top = 640 + 60 * hash(i); for (let j = 0; j < 3; j++) leafS(c, x + 10, top + j * 30, 40, Math.PI * (0.2 + 0.6 * hash(i * 9 + j)) + 0.12 * Math.sin(t * 1.1 + i + j) * (0.5 + g0), 7, LEAFD(p, i + j)); } // bamboo leaves
  { const q = fmod(t / 4.5, 1); fallLeaf(c, p, t, 3, 40, 200, 500, 1200, 4.5, 14); fallLeaf(c, p, t, 7, 880, 1040, 500, 1150, 5.2, 13); void q; }
  L(1); cached(c, p, "h23_v_villa", 100, 580, 840, 560, 0.75, (k) => vVilla(k, p));
  // live on the facade: the loose zinc sheet ticking on its nail, hanging creepers swaying, ferns on the parapet, a gecko, drips off the balcony
  { const tick = 0.1 * Math.sin(t * 1.7) * (0.5 + g0) + 0.05 * gs(fmod(t, 2.3) - 0.2, 0.06); c.save(); c.translate(792, 612); c.rotate(0.18 + tick); c.fillStyle = ZINC(p); poly(c, [[-4, 0], [40, 2], [44, 96], [0, 92]]); c.fill(); c.strokeStyle = pc(p, "rgba(60,58,50,0.55)", "rgba(0,0,0,0.45)"); c.lineWidth = 1; c.beginPath(); for (let j = 1; j < 6; j++) { c.moveTo(j * 7, 1); c.lineTo(j * 7 + 1, 94); } c.stroke(); c.fillStyle = RUST(p); c.globalAlpha = 0.5; c.fillRect(6, 50, 20, 40); c.globalAlpha = 1; c.restore(); }
  for (let i = 0; i < 14; i++) { const x = 270 + i * 42 + 12 * hash(i), y0 = 722 + 8 * hash(i * 3), len = 60 + 110 * hash(i * 2.2), sw = 0.07 * Math.sin(t * 0.9 + i * 1.3) * (0.5 + g0); if (x > 570 && x < 650) continue;
    c.strokeStyle = pc(p, "#4a4430", "#060a14"); c.lineWidth = 1.8; c.beginPath(); c.moveTo(x, y0); c.quadraticCurveTo(x + sw * len * 0.6, y0 + len * 0.5, x + sw * len * 1.4, y0 + len); c.stroke();
    for (let j = 0; j < 6; j++) { const q = (j + 1) / 7; leafS(c, x + sw * len * 1.4 * q * q, y0 + len * q, 12, Math.PI / 2 + (j & 1 ? 0.9 : -0.9) + sw * 2, 4, LEAFD(p, i + j)); } }
  for (const [x, y] of [[352, 728], [712, 726], [880, 820]] as P2[]) fernClump(c, x + 6, y, 22, 0.08 * Math.sin(t * 1.2 + x) * (0.5 + g0), x + 1, FERN(p, x + 1), 1.2);
  gecko(c, p, 612 + 4, 960, 1.1, t, 0.1); gecko(c, p, 286, 930, 0.9, t + 3, -0.2);
  drips(c, p, 470, 922, 1112, t, 2.7, 1); drips(c, p, 602, 922, 1112, t, 3.3, 2); drips(c, p, 812, 640, 1110, t, 4.1, 3);
  for (let i = 0; i < 5; i++) { const a = t * (2 + 0.3 * i) + i; c.fillStyle = pc(p, "#2a2018", "#020308"); c.beginPath(); c.arc(V.dx + Math.cos(a) * 46, 930 + Math.sin(a * 1.3) * 22, 1.6, 0, TAU); c.fill(); } // gnats under the balcony
  fogBand(c, p, 1100, 70, (lit(p) ? 0.24 : 0.32) * (0.6 + ms), t * 1.2, 6, -300, 1380);
  // the yard + stair (cache) and its life
  cached(c, p, "h23_v_yard_" + tod, -300, 1100, 1680, 900, 0.5, (k) => vYard(k, p, tod));
  puddle(c, p, 380, 1300, 40, 8, t, 1, night ? 0.6 : 0.4); puddle(c, p, 690, 1428, 70, 12, t, 2, 0.6); puddle(c, p, 196, 1310, 50, 9, t, 3, 0.3);
  frog(c, p, 662, 1424, 0.9, t, cr); frog(c, p, 236, 1318, 0.7, t + 2, cr);
  if (o.cat !== false) cat(c, p, 690, 1176, 0.8, t, -1, 2); // a stray cat on the stair, watching the lamp
  for (let i = 0; i < 30; i++) { const x = -200 + i * 52 + 20 * hash(i), y = 1150 + (i % 6) * 48 + 20 * hash(i * 3); if (y < 1300 && x > 300 && x < 790) continue; lalang(c, p, x, y, 26 + 30 * (y - 1100) / 300, 0.16 * Math.sin(t * 1.2 + i * 0.7) * (0.5 + g0), 2600 + i, GRASS(p, i + 2), 1.4, 6); }
  if (night) fireflies(c, t, 12, -100, 1180, 1120, 1420, 31, 0.8, 11);
  if (o.behind) o.behind();
  fogBand(c, p, 1360, 90, (lit(p) ? 0.14 : 0.22) * (0.6 + ms), t * 0.7, 11, -300, 1380);
  if (o.front) o.front();
  if (o.gate !== false) {
    L(1.25); cached(c, p, "h23_v_gate", -300, 960, 1680, 1200, 0.5, (k) => vGate(k, p));
    // the lamp head: hood, sodium bulb, moths, its pool on the pillar; a web on the gate with dew
    c.fillStyle = pc(p, "#3a3a3a", "#04060c"); poly(c, [[LAMP[0] - 30, LAMP[1] - 10], [LAMP[0] + 30, LAMP[1] - 10], [LAMP[0] + 20, LAMP[1] + 4], [LAMP[0] - 20, LAMP[1] + 4]]); c.fill();
    if (lamp > 0.01) { glowDot(c, LAMP[0], LAMP[1] + 8, DK(p) ? 120 : 60, 0.55 * lamp, "255,176,96"); c.fillStyle = pc(p, `rgba(255,236,190,${lamp})`, `rgba(255,190,120,${lamp})`); c.beginPath(); c.ellipse(LAMP[0], LAMP[1] + 6, 14, 5, 0, 0, TAU); c.fill(); mothsAt(c, p, LAMP[0], LAMP[1] + 30, 46, 9, t, 3, 4.5); }
    web(c, p, 300, 1440, 50, t, 0.8, 0.8); gecko(c, p, 860, 1420, 1.3, t + 5, 0.05);
    for (let i = 0; i < 14; i++) { const x = -120 + i * 100 + 40 * hash(i * 5), y = 1860 + 100 * hash(i * 3); lalang(c, p, x, y, 200 + 120 * hash(i), 0.1 * Math.sin(t * 0.8 + i) * (0.5 + g0), 4000 + i, pc(p, "#5e5c30", "#03060c"), 2.8, 7); }
    if (o.near) o.near();
    fg(c, p, L, () => { for (let i = 0; i < 5; i++) { c.beginPath(); c.ellipse(1130 + 30 * Math.sin(i * 1.7), 120 + i * 70 + 6 * Math.sin(t * 0.7 + i), 150, 70, 0.6 + 0.05 * Math.sin(t * 0.8 + i), 0, TAU); c.fill(); } }, 12);
  } else if (o.near) { L(1.25); o.near(); }
}
export function villaLights(t: number, tod: Tod, lamp = lampOn(tod), dips: number[] = []): Light[] {
  if (tod === "day") return [spot(700, 200, 1700, 0.6, NOON), spot(540, 1000, 1000, 0.42, NOON), cone([1200, -100], [460, 1000], 260, 0.36, NOON, 0.3), spot(540, 1600, 1000, 0.36, NOON)];
  const lf = lamp * flick(t, dips), out: Light[] = [spot(LAMP[0], LAMP[1] + 20, 640, 0.78 * lf, SODIUM), spot(250, 1560, 520, 0.36 * lf, SODIUM), spot(LAMP[0] + 160, 1240, 420, 0.22 * lf, SODIUM)];
  if (tod === "dusk") out.push(spot(540, 820, 1300, 0.5, DUSK), spot(540, 1300, 1000, 0.3, DUSK), cone([1250, 600], [480, 1000], 240, 0.3, DUSK, 0.35));
  else out.push(spot(540, 860, 1100, 0.24, CITY), spot(900, 160, 900, 0.12, MOON), spot(540, 1200, 700, 0.08, MOON));
  return out;
}

// ================================================================== 1 HOOK (0-3.29): night, the ruined villa on the hill above JB, mist, the sodium lamp
// at the gate with moths, creepers and lalang swaying, a loose zinc sheet ticking; a torch beam sweeps across the facade from off-screen.
// [vila] slow push-in on the black doorway; [berhantu] the lamp flickers once. LOOP FRAME = hook frame 0.
const [HA, HB] = SHOT_RANGE("hook"), H_VI = CUE("vila"), H_BE = CUE("berhantu");
export const HOOK_CAM0: Cam = { z: 1.12, cx: 540, cy: 960, rot: 0 };
export const HOOK_AMB = 0.13;
/** the off-screen torch sweeping the facade (frame 0 = mid-sweep) */
const hookAim = (t: number): P2 => [540 + 300 * Math.sin(t * 0.85 + 0.55), 960 + 50 * Math.sin(t * 1.3 + 0.2)];
/** THE LOOP FRAME: the villa at night. Pure function of t (negative t safe). */
export function drawVillaHook(c: C2, p: Pal, L: LayerFn, t: number) {
  drawVilla(c, p, L, t, { tod: "night" });
}
export function hookLights(t: number): Light[] {
  const a = hookAim(t); return [...villaLights(t, "night", 1, [H_BE]), cone([1260, 2000], a, 150, 0.62, TORCH, 0.9)];
}
export const hookAmb = (t: number) => HOOK_AMB + 0 * t;
export const hookCam = (t: number): Cam => ({ z: HOOK_CAM0.z + move(t, 0, H_VI, 0, 0.02) + move(t, H_VI - 0.1, HB + 0.4, 0, 0.2), cx: HOOK_CAM0.cx, cy: HOOK_CAM0.cy + move(t, H_VI - 0.1, HB + 0.4, 0, 70), rot: 0 });
function hookShot(): Shot { return { name: "hook", a: HA, b: HB, dust: 0.45, draw: (c, p, _u, t, L) => drawVillaHook(c, p, L, t), lights: (_u, t) => hookLights(t), amb: (_u, t) => hookAmb(t), cam: (_u, t) => hookCam(t) }; }

// ================================================================== 2 VIRAL (3.29-9.01): a) phone close-up in two hands: a generic social feed (no brand, no
// readable usernames) with the post "23 REMAJA HILANG DI VILA NABILA??", counters climbing, notifications stacking with pings. b) [rumah]
// the post's photo: the villa by day. c) [negara] a map of Malaysia lighting up with share dots.
const [VA, VB] = SHOT_RANGE("viral"), V_TU = CUE("tular"), V_RU = snap(CUE("rumah")), V_NE = snap(CUE("negara"));
const PH = { x: 262, y: 452, w: 556, h: 1150, r: 64 };
const SC = { x: PH.x + 20, y: PH.y + 20, w: PH.w - 40, h: PH.h - 40 };
const fmtK = (n: number) => (n >= 1000 ? (n >= 10000 ? Math.round(n / 1000) + "K" : (Math.round(n / 100) / 10).toFixed(1) + "K") : String(Math.round(n)));
const grow = (t: number, a: number, n0: number, n1: number, dur: number) => n0 * Math.pow(n1 / n0, sst(a, a + dur, t) * 0.7 + 0.3 * clamp((t - a) / dur));
const NOTES = ["Siaran ini sedang tular", "Anda ditanda dalam siaran", "+ 2.1K perkongsian baharu", "Siaran ini sedang tular", "+ 5.8K perkongsian baharu", "Trending di Johor"];
function heartIcon(c: C2, x: number, y: number, s: number, col: string) { c.fillStyle = col; c.beginPath(); c.moveTo(x, y + s * 0.35); c.bezierCurveTo(x - s * 0.9, y - s * 0.25, x - s * 0.35, y - s * 0.85, x, y - s * 0.35); c.bezierCurveTo(x + s * 0.35, y - s * 0.85, x + s * 0.9, y - s * 0.25, x, y + s * 0.35); c.fill(); }
function shareIcon(c: C2, x: number, y: number, s: number, col: string) { c.strokeStyle = col; c.lineWidth = s * 0.14; c.beginPath(); c.moveTo(x - s * 0.5, y + s * 0.4); c.quadraticCurveTo(x - s * 0.4, y - s * 0.2, x + s * 0.3, y - s * 0.2); c.stroke(); c.fillStyle = col; poly(c, [[x + s * 0.2, y - s * 0.55], [x + s * 0.65, y - s * 0.2], [x + s * 0.2, y + s * 0.15]]); c.fill(); }
function bubbleIcon(c: C2, x: number, y: number, s: number, col: string) { c.strokeStyle = col; c.lineWidth = s * 0.13; c.beginPath(); c.ellipse(x, y - s * 0.05, s * 0.5, s * 0.4, 0, 0, TAU); c.moveTo(x - s * 0.25, y + s * 0.3); c.lineTo(x - s * 0.4, y + s * 0.55); c.lineTo(x, y + s * 0.33); c.stroke(); }
/** both hands round the phone: the left hand's fingers wrap the left edge, the right thumb scrolls */
function hands(c: C2, p: Pal, t: number, thumb: P2, behind: boolean) {
  const sk = SKIN(p), sk2 = SKIN2(p), ink = INKL(p, 0.9);
  if (behind) { // palms behind the phone (drawn first)
    c.fillStyle = sk2; c.beginPath(); c.moveTo(80, 1920); c.quadraticCurveTo(120, 1500, 280, 1380); c.lineTo(330, 1460); c.quadraticCurveTo(300, 1700, 340, 1920); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(960, 1920); c.quadraticCurveTo(900, 1600, 800, 1460); c.lineTo(740, 1560); c.quadraticCurveTo(760, 1760, 700, 1920); c.closePath(); c.fill(); return;
  }
  c.lineCap = "round";
  for (let i = 0; i < 4; i++) { const y = 1130 + i * 74 + 3 * Math.sin(t * 0.7 + i), x = PH.x - 70, len = 96 - 10 * Math.abs(i - 1.2); c.fillStyle = i % 2 ? sk : sk2; rr(c, x, y - 30, len, 60, 30); c.fill(); c.strokeStyle = ink; c.lineWidth = 1.6; c.stroke();
    c.strokeStyle = INKL(p, 0.5); c.lineWidth = 1.2; c.beginPath(); c.moveTo(x + len * 0.45, y - 22); c.quadraticCurveTo(x + len * 0.5, y, x + len * 0.45, y + 22); c.stroke(); c.fillStyle = pc(p, "rgba(255,236,220,0.5)", "rgba(80,90,120,0.4)"); rr(c, x + len - 26, y - 14, 18, 28, 8); c.fill(); } // fingers wrapping the left edge (nails on top)
  c.fillStyle = sk; c.beginPath(); c.moveTo(150, 1920); c.quadraticCurveTo(170, 1640, 300, 1500); c.quadraticCurveTo(340, 1560, 330, 1640); c.quadraticCurveTo(300, 1780, 330, 1920); c.closePath(); c.fill(); c.strokeStyle = ink; c.lineWidth = 2; c.stroke(); // left heel of the hand
  // right thumb (from the lower right) to the thumb tip
  const bx = 860, by = 1880, [tx, ty] = thumb, mx = lerp(bx, tx, 0.5) + 60, my = lerp(by, ty, 0.5) + 20;
  c.strokeStyle = sk; c.lineWidth = 64; c.beginPath(); c.moveTo(bx, by); c.quadraticCurveTo(mx, my, tx, ty); c.stroke();
  c.strokeStyle = ink; c.lineWidth = 2; c.beginPath(); c.moveTo(bx - 30, by - 10); c.quadraticCurveTo(mx - 32, my - 14, tx - 22, ty - 18); c.stroke();
  c.fillStyle = sk; c.beginPath(); c.ellipse(tx, ty, 34, 40, -0.5, 0, TAU); c.fill(); c.fillStyle = pc(p, "rgba(255,240,226,0.55)", "rgba(80,90,120,0.4)"); c.beginPath(); c.ellipse(tx + 6, ty - 8, 15, 20, -0.5, 0, TAU); c.fill(); // nail
  c.fillStyle = sk2; c.beginPath(); c.moveTo(1000, 1920); c.quadraticCurveTo(930, 1700, PH.x + PH.w - 10, 1500); c.lineTo(PH.x + PH.w + 30, 1520); c.quadraticCurveTo(940, 1760, 980, 1920); c.closePath(); c.fill(); // right fingers behind the edge
}
function phoneFeed(c: C2, p: Pal, t: number) {
  const { x, y, w, h } = SC, L1 = lit(p), A = (a: number) => (L1 ? a : a * 0.32), scroll = lerp(70, 0, sst(V_TU - 0.2, V_TU + 0.6, t));
  c.save(); rr(c, x, y, w, h, PH.r - 18); c.clip();
  c.fillStyle = L1 ? "#f6f5f2" : "#0e1830"; c.fillRect(x, y, w, h);
  // post card (scrolls up at [tular])
  const py = y + 120 + scroll;
  c.fillStyle = `rgba(140,150,170,${A(1)})`; c.beginPath(); c.arc(x + 50, py + 30, 26, 0, TAU); c.fill(); c.fillStyle = `rgba(240,240,244,${A(1)})`; poly(c, [[x + 36, py + 34], [x + 50, py + 20], [x + 64, py + 34], [x + 60, py + 34], [x + 60, py + 44], [x + 40, py + 44], [x + 40, py + 34]]); c.fill(); // generic avatar (a house glyph)
  c.fillStyle = `rgba(60,60,66,${A(0.85)})`; rr(c, x + 90, py + 14, 170, 16, 8); c.fill(); c.fillStyle = `rgba(150,150,158,${A(0.8)})`; rr(c, x + 90, py + 38, 96, 12, 6); c.fill(); // unreadable name + time bars
  for (let i = 0; i < 3; i++) { c.fillStyle = `rgba(120,120,128,${A(1)})`; c.beginPath(); c.arc(x + w - 40 + i * 9 - 9, py + 30, 3, 0, TAU); c.fill(); }
  txt(c, "23 REMAJA HILANG DI", x + 24, py + 98, 33, L1 ? "#141416" : "rgba(170,190,230,0.5)", "left", 800); txt(c, "VILA NABILA??", x + 24, py + 140, 33, L1 ? "#141416" : "rgba(170,190,230,0.5)", "left", 800);
  c.fillStyle = `rgba(214,40,36,${A(1)})`; rr(c, x + 290, py + 124, 92, 32, 8); c.fill(); txt(c, "TULAR", x + 336, py + 141, 19, L1 ? "#fff" : "rgba(255,200,200,0.5)", "center", 800);
  // the photo: the villa at night (cached layers, scaled into the frame)
  const fy = py + 176, fh = 268; c.save(); c.beginPath(); c.rect(x, fy, w, fh); c.clip(); c.translate(x + w / 2, fy + fh / 2); const sc = w / 760; c.scale(sc, sc); c.translate(-540, -930);
  villaStatic(c, p, "night", false); c.fillStyle = L1 ? "rgba(10,14,30,0.35)" : "rgba(0,0,0,0.25)"; c.fillRect(-300, 0, 1680, 2000); c.restore();
  // counters (climbing)
  const cy0 = fy + fh + 40, likes = grow(t, VA, 1200, 48000, V_RU - VA), shares = grow(t, VA + 0.3, 400, 31000, V_RU - VA), comm = grow(t, VA + 0.2, 90, 6200, V_RU - VA);
  const tc = L1 ? "#2a2a2e" : "rgba(170,190,230,0.45)";
  heartIcon(c, x + 36, cy0, 26, `rgba(226,48,52,${A(1)})`); txt(c, fmtK(likes), x + 62, cy0, 26, tc, "left", 700);
  bubbleIcon(c, x + 200, cy0, 30, tc); txt(c, fmtK(comm), x + 226, cy0, 26, tc, "left", 700);
  shareIcon(c, x + 360, cy0, 30, tc); txt(c, fmtK(shares), x + 386, cy0, 26, tc, "left", 700);
  c.fillStyle = `rgba(220,220,226,${A(1)})`; c.fillRect(x, cy0 + 34, w, 2);
  for (let i = 0; i < 4; i++) { const ry = cy0 + 70 + i * 66; c.fillStyle = `rgba(${150 + i * 20},${140 + i * 10},150,${A(1)})`; c.beginPath(); c.arc(x + 40, ry, 20, 0, TAU); c.fill(); c.fillStyle = `rgba(200,200,206,${A(1)})`; rr(c, x + 72, ry - 18, 90 + 40 * hash(i), 12, 6); c.fill(); c.fillStyle = `rgba(160,160,168,${A(1)})`; rr(c, x + 72, ry + 2, 200 + 120 * hash(i * 2), 14, 7); c.fill(); } // comments (unreadable)
  // app chrome (fixed): status bar icons, a generic app bar
  c.fillStyle = L1 ? "#f6f5f2" : "#0e1830"; c.fillRect(x, y, w, 104);
  c.fillStyle = `rgba(40,40,44,${A(1)})`; for (let i = 0; i < 4; i++) c.fillRect(x + 30 + i * 9, y + 30 - i * 4, 6, 8 + i * 4); rr(c, x + w - 76, y + 22, 40, 18, 4); c.fill(); c.fillRect(x + w - 34, y + 27, 4, 8);
  c.fillStyle = `rgba(214,40,36,${A(1)})`; rr(c, x + 24, y + 56, 40, 40, 10); c.fill(); c.fillStyle = `rgba(255,255,255,${A(1)})`; c.beginPath(); c.moveTo(x + 44, y + 64); c.quadraticCurveTo(x + 56, y + 80, x + 44, y + 90); c.quadraticCurveTo(x + 32, y + 80, x + 44, y + 64); c.fill(); // generic ink-drop logo
  c.strokeStyle = `rgba(40,40,44,${A(1)})`; c.lineWidth = 3; c.beginPath(); c.arc(x + w - 112, y + 74, 11, 0, TAU); c.moveTo(x + w - 104, y + 82); c.lineTo(x + w - 96, y + 90); c.stroke();
  c.beginPath(); c.moveTo(x + w - 64, y + 86); c.quadraticCurveTo(x + w - 64, y + 62, x + w - 50, y + 62); c.quadraticCurveTo(x + w - 36, y + 62, x + w - 36, y + 86); c.closePath(); c.stroke(); // bell
  const badge = Math.min(99, Math.floor(clamp((t - VA) / (V_RU - VA)) * 99) + 1); c.fillStyle = `rgba(226,40,36,${A(1)})`; c.beginPath(); c.arc(x + w - 36, y + 62, 13, 0, TAU); c.fill(); txt(c, badge >= 99 ? "99+" : String(badge), x + w - 36, y + 63, badge >= 99 ? 11 : 14, L1 ? "#fff" : "rgba(255,200,200,0.6)", "center", 800);
  // notifications: each new one slides down over the app bar with a ping; the earlier ones stack behind it as card edges
  const NT = NOTES.map((_, i) => VA + 0.35 + i * 0.42), cur = NT.filter((a) => t >= a).length - 1;
  if (cur >= 0) { const ta = NT[cur], k = t - ta, e = settle(t, ta, ta + 0.3, 0, 1, 0.12), ny = y + 14 - (1 - e) * 80, depth = Math.min(2, cur);
    for (let j = depth; j >= 1; j--) { c.fillStyle = L1 ? `rgba(${34 + 30 * j},${34 + 30 * j},${40 + 30 * j},0.9)` : "rgba(40,60,100,0.35)"; rr(c, x + 16 + 14 * j, y + 24 + 8 * j, w - 32 - 28 * j, 60, 16); c.fill(); }
    c.globalAlpha = Math.min(1, e + 0.2); c.fillStyle = L1 ? "rgba(34,34,40,0.96)" : "rgba(40,60,100,0.5)"; rr(c, x + 16, ny, w - 32, 64, 18); c.fill();
    c.fillStyle = `rgba(214,40,36,${A(1)})`; rr(c, x + 30, ny + 14, 36, 36, 9); c.fill(); txt(c, NOTES[cur], x + 80, ny + 33, 20, L1 ? "#f4f4f6" : "rgba(200,214,240,0.6)", "left", 600); c.globalAlpha = 1;
    if (k < 0.5) { c.strokeStyle = `rgba(255,255,255,${(0.7 * (1 - k / 0.5) * (L1 ? 1 : 0.4)).toFixed(3)})`; c.lineWidth = 3; c.beginPath(); c.arc(x + 48, ny + 32, 20 + 50 * k, 0, TAU); c.stroke(); } }
  c.restore();
}
function phoneBody(c: C2, p: Pal) {
  c.fillStyle = pc(p, "#1c1c20", "#03050a"); rr(c, PH.x, PH.y, PH.w, PH.h, PH.r); c.fill(); c.strokeStyle = pc(p, "#6a6a70", "#1a2440"); c.lineWidth = 3; c.stroke();
  c.fillStyle = pc(p, "#0a0a0c", "#010204"); rr(c, PH.x + PH.w / 2 - 50, PH.y + 30, 100, 26, 13); c.fill(); // camera notch
  c.fillStyle = pc(p, "#2a2a30", "#05070e"); c.fillRect(PH.x - 5, PH.y + 220, 6, 90); c.fillRect(PH.x + PH.w - 1, PH.y + 260, 6, 130); // side buttons
}
function drawPhoneShot(c: C2, p: Pal, t: number, L: LayerFn) {
  // a dim bedroom behind (bokeh), the phone, the hands
  L(0.5); const bg = c.createLinearGradient(0, -200, 0, 2100); bg.addColorStop(0, pc(p, "#3a342c", "#03050c")); bg.addColorStop(1, pc(p, "#1e1a16", "#02040a")); c.fillStyle = bg; c.fillRect(-300, -300, 1680, 2500);
  for (let i = 0; i < 12; i++) { const x = -100 + hash(i * 3.3) * 1300, y = 100 + hash(i * 1.7) * 1700; glowDot(c, x + 6 * Math.sin(t * 0.3 + i), y, 50 + 60 * hash(i), DK(p) ? 0.1 : 0.25, i % 3 ? "255,200,140" : "170,200,255"); } // out-of-focus lights
  c.save(); c.filter = "blur(10px)"; c.fillStyle = pc(p, "#4a4036", "#05080f"); rr(c, -200, 1500, 1500, 600, 40); c.fill(); for (let i = 0; i < 5; i++) { c.fillStyle = pc(p, ["#6a5a48", "#5a4a3a"][i % 2], "#060a14"); rr(c, -100 + i * 280, 1460 + 30 * hash(i), 240, 120, 50); c.fill(); } c.restore(); c.filter = "none"; // pillow / blanket
  { const q = fmod(t / 5, 1); c.save(); c.filter = "blur(4px)"; moth(c, p, lerp(1100, -60, q), 380 + 120 * Math.sin(q * 7), 9, 0.5 + 0.5 * Math.sin(t * 22), 0.2); c.restore(); c.filter = "none"; }
  L(1); const tilt = 0.035 * Math.sin(t * 0.5) - 0.02; c.save(); c.translate(540, 1030); c.rotate(tilt); c.translate(-540, -1030);
  hands(c, p, t, [0, 0], true); phoneBody(c, p); phoneFeed(c, p, t);
  const sw = sst(V_TU - 0.35, V_TU + 0.5, t), tap = gs(fmod(t - VA, 1.6) - 1.2, 0.12) * (1 - sw); const th: P2 = [690 - 40 * sw - 4 * tap, 1310 - 230 * Math.sin(sw * Math.PI) - 20 * sw + 6 * tap];
  hands(c, p, t, th, false);
  if (lit(p)) { c.strokeStyle = "rgba(255,255,255,0.22)"; c.lineWidth = 2; c.beginPath(); c.moveTo(PH.x + 40, PH.y + 60); c.lineTo(PH.x + 150, PH.y + 30); c.stroke(); } // glass glint
  c.restore();
  fg(c, p, L, () => { c.beginPath(); c.ellipse(1120, 300, 120, 380, 0.3, 0, TAU); c.fill(); }, 18);
}
// the post's photo (b): the villa by day, slightly washed like a re-shared photo
function drawDayPhoto(c: C2, p: Pal, t: number, L: LayerFn) {
  drawVilla(c, p, L, t, { tod: "day", lamp: 0, cat: true });
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = lit(p) ? "rgba(255,250,236,0.12)" : "rgba(30,40,60,0.12)"; c.fillRect(0, 0, W, H); c.restore();
}
// the map (c): Peninsular Malaysia + Sabah/Sarawak inset; share dots spreading from Johor Bahru
const PEN: P2[] = [[100.13, 6.7], [100.6, 6.55], [101.1, 6.0], [101.6, 5.85], [101.95, 6.0], [102.15, 6.22], [102.6, 5.9], [103.13, 5.33], [103.45, 4.6], [103.45, 4.23], [103.33, 3.8], [103.45, 3.4], [103.6, 2.8], [103.84, 2.43], [104.1, 2.0], [104.27, 1.55], [104.3, 1.38], [103.95, 1.4], [103.75, 1.46], [103.5, 1.27], [103.38, 1.55], [102.93, 1.85], [102.57, 2.05], [102.25, 2.2], [101.8, 2.5], [101.3, 3.0], [100.95, 3.75], [100.62, 4.23], [100.5, 4.75], [100.35, 5.4], [100.3, 6.1], [100.13, 6.45]];
const BOR: P2[] = [[109.65, 2.08], [110.35, 1.72], [111.0, 1.65], [111.4, 2.3], [112.1, 2.9], [113.05, 3.2], [113.99, 4.4], [114.6, 4.9], [115.2, 5.3], [116.07, 5.98], [116.8, 7.0], [117.3, 6.6], [118.1, 5.85], [119.3, 5.2], [118.3, 5.0], [118.6, 4.5], [117.9, 4.25], [117.6, 4.2], [116.5, 4.3], [115.6, 4.2], [115.0, 3.0], [114.5, 1.6], [113.0, 1.2], [112.0, 1.4], [111.2, 1.0], [110.5, 0.9], [109.9, 1.4]];
const penXY = ([lo, la]: P2): P2 => [60 + (lo - 99.6) * 125, 470 + (6.75 - la) * 125];
const borXY = ([lo, la]: P2): P2 => [470 + (lo - 109.5) * 46, 600 + (7.4 - la) * 46];
const JB: P2 = penXY([103.75, 1.48]);
const DOTS: P2[] = (() => { const out: P2[] = []; for (let i = 0; i < 70; i++) { const b = i % 3 === 2, lo = b ? 110 + hash(i * 2.1) * 8 : 100.6 + hash(i * 2.1) * 3, la = b ? 1.6 + hash(i * 3.7) * 3.4 : 1.8 + hash(i * 3.7) * 4.3; out.push(b ? borXY([lo, la]) : penXY([lo, la])); } return out; })();
function mapBase(k: C2, p: Pal) {
  k.fillStyle = pc(p, "#d8cfb4", "#071024"); k.fillRect(-300, -300, 1680, 2520);
  k.strokeStyle = pc(p, "rgba(60,80,100,0.15)", "rgba(80,110,160,0.18)"); k.lineWidth = 1; k.beginPath(); for (let x = -300; x < 1380; x += 60) { k.moveTo(x, -300); k.lineTo(x, 2220); } for (let y = -300; y < 2220; y += 60) { k.moveTo(-300, y); k.lineTo(1380, y); } k.stroke(); // grid
  for (let i = 0; i < 400; i++) { k.fillStyle = pc(p, "rgba(90,110,120,0.12)", "rgba(80,110,160,0.12)"); k.fillRect(-300 + hash(i * 3.3) * 1680, -300 + hash(i * 1.7) * 2520, 26, 1.5); } // sea hatch
  k.fillStyle = pc(p, "#c4b89a", "#0b162c"); for (const [pts, f] of [[[[96, 6.8], [101, 6.9], [102.2, 6.3], [103, 7.8], [97, 8]] as P2[], penXY], [[[95, 5.8], [98.5, 3.5], [101, 2], [104, 0.5], [104, -1], [95, 2]] as P2[], penXY]] as [P2[], (q: P2) => P2][]) { poly(k, pts.map(f)); k.fill(); } // Thailand + Sumatra (faint)
  const land = (pts: P2[], f: (q: P2) => P2) => { poly(k, pts.map(f)); k.fillStyle = pc(p, "#e8dcc0", "#16243e"); k.fill(); k.strokeStyle = pc(p, "#3a2a1c", "#4a6496"); k.lineWidth = 3; k.stroke(); };
  land(PEN, penXY); land(BOR, borXY);
  k.strokeStyle = pc(p, "rgba(58,42,28,0.5)", "rgba(74,100,150,0.5)"); k.setLineDash([6, 6]); k.lineWidth = 2; rr(k, 440, 560, 500, 330, 10); k.stroke(); k.setLineDash([]); // inset frame
  k.strokeStyle = pc(p, "rgba(60,40,20,0.25)", "rgba(80,110,160,0.25)"); k.lineWidth = 1.2; k.beginPath(); for (const [a, b] of [[[101.2, 5.8], [101.6, 3.2]], [[102.6, 5.6], [102.3, 3.5]], [[103.2, 3.3], [103.6, 1.9]]] as [P2, P2][]) { const A0 = penXY(a), B0 = penXY(b); k.moveTo(A0[0], A0[1]); k.quadraticCurveTo((A0[0] + B0[0]) / 2 + 30, (A0[1] + B0[1]) / 2, B0[0], B0[1]); } k.stroke(); // rivers / ranges
}
function drawMap(c: C2, p: Pal, t: number, L: LayerFn) {
  L(1); cached(c, p, "h23_map", -300, -300, 1680, 2520, 0.5, (k) => mapBase(k, p));
  const k = t - V_NE;
  // JB pulse, arcs out to each dot, dots lighting
  for (let r = 0; r < 3; r++) { const q = fmod(k * 1.2 + r / 3, 1); c.strokeStyle = pc(p, `rgba(200,30,30,${0.6 * (1 - q)})`, `rgba(255,120,100,${0.6 * (1 - q)})`); c.lineWidth = 3; c.beginPath(); c.arc(JB[0], JB[1], 10 + 80 * q, 0, TAU); c.stroke(); }
  for (let i = 0; i < DOTS.length; i++) { const d = DOTS[i], ta = 0.02 + 0.5 * Math.hypot(d[0] - JB[0], d[1] - JB[1]) / 900 + 0.12 * hash(i * 9.1), q = clamp((k - ta) / 0.25); if (q <= 0) continue;
    const mx = (JB[0] + d[0]) / 2, my = (JB[1] + d[1]) / 2 - 80 - 60 * hash(i); c.strokeStyle = pc(p, `rgba(200,40,30,${0.35 * (1 - 0.6 * q)})`, `rgba(255,150,120,${0.35 * (1 - 0.6 * q)})`); c.lineWidth = 1.6; c.beginPath(); c.moveTo(JB[0], JB[1]);
    const qq = Math.min(1, q * 1.4); for (let j = 1; j <= 12; j++) { const s = (j / 12) * qq, u = 1 - s; c.lineTo(u * u * JB[0] + 2 * u * s * mx + s * s * d[0], u * u * JB[1] + 2 * u * s * my + s * s * d[1]); } c.stroke();
    glowDot(c, d[0], d[1], 26 * q, 0.7 * q, "255,90,70"); c.fillStyle = pc(p, "#c81e1e", "#ff8a70"); c.beginPath(); c.arc(d[0], d[1], 4.5 * q, 0, TAU); c.fill(); }
  glowDot(c, JB[0], JB[1], 60, 0.8, "255,80,60"); c.fillStyle = pc(p, "#b01010", "#ff7060"); c.beginPath(); c.arc(JB[0], JB[1], 9, 0, TAU); c.fill();
}
function drawViral(c: C2, p: Pal, _u: number, t: number, L: LayerFn) {
  if (t < V_RU) drawPhoneShot(c, p, t, L); else if (t < V_NE) drawDayPhoto(c, p, t, L); else drawMap(c, p, t, L);
}
const viralLights = (_u: number, t: number): Light[] => {
  if (t < V_RU) return [spot(540, 960, 760, 0.95, SCREEN), spot(540, 1100, 520, 0.5, SCREEN), spot(560, 1640, 520, 0.4, SCREEN), spot(200, 300, 700, 0.12, WARMISH)];
  if (t < V_NE) return villaLights(t, "day");
  return [spot(540, 900, 1300, 0.75, NOON), spot(JB[0], JB[1], 300, 0.25, [255, 140, 110]), spot(700, 720, 500, 0.2, NOON)];
};
const WARMISH: RGB = [255, 200, 150];
const viralCam = cutsCam([
  { a: VA - 0.2, z0: 1.06, z1: 1.12, cx0: 540, cy0: 1000, cx1: 545, cy1: 960 },
  { a: V_RU, z0: 1.1, z1: 1.18, cx0: 540, cy0: 960, cx1: 545, cy1: 990 },
  { a: V_NE, z0: 1.18, z1: 1.08, cx0: 560, cy0: 860, cx1: 540, cy1: 800 },
], VB);

// ================================================================== 3 POLICE (9.01-13.99): a) night, the villa grounds: officers with torches in a search line
// (walkPhase); b) [anjing] close on the K9 dog sniffing into the doorway with its handler; c) [bomba] wide: a Bomba truck at the gate with
// beacons, beams crossing in the ruin.
const [PA, PB] = SHOT_RANGE("police"), P_AN = snap(CUE("anjing")), P_BO = snap(CUE("bomba"));
type Off = { x0: number; y: number; seed: number };
const OFFS: Off[] = [{ x0: -140, y: 1470, seed: 4 }, { x0: 170, y: 1520, seed: 7 }, { x0: 430, y: 1560, seed: 10 }, { x0: -380, y: 1610, seed: 13 }];
const offPh = (o: Off, t: number) => (walkPhase(t) ?? 0) + o.seed * 0.9;
const offX = (o: Off, t: number) => { const Hh = vH(o.y); return o.x0 + (strideLength(Hh) * offPh(o, t)) / TAU; };
function drawSearchLine(c: C2, p: Pal, t: number, L: LayerFn) {
  drawVilla(c, p, L, t, { tod: "night", cat: false, front: () => {
    for (const o of OFFS) { const Hh = vH(o.y), x = offX(o, t); groundShadow(c, p, x, o.y + 3, 0.16 * Hh, 0.02 * Hh, 0.35);
      polis(c, p, x, o.y, Hh, p.fig, { dir: 1, walk: offPh(o, t), head: 0.06 + 0.04 * Math.sin(t * 0.7 + o.seed) }, { t, seed: o.seed, torch: true }); }
  } });
}
const searchLights = (t: number): Light[] => [...villaLights(t, "night"), ...OFFS.map((o) => { const Hh = vH(o.y), x = offX(o, t); return cone([x + 0.3 * Hh, o.y - 0.56 * Hh], [x + 0.9 * Hh + 120 * Math.sin(t * 0.8 + o.seed), o.y - 0.25 * Hh - 160 - 60 * Math.sin(t * 0.6 + o.seed)], 120, 0.55, TORCH, 0.85); })];
// b) the K9 close: the doorway as a big black arch, the dog at the threshold, the handler cropped at the left
const DOOR = { x0: 560, x1: 900, top: 380, base: 1500 };
function k9Wall(k: C2, p: Pal) {
  const g = k.createLinearGradient(0, -200, 0, 1520); g.addColorStop(0, REN(p, 1)); g.addColorStop(1, REN(p, 3)); k.fillStyle = g; k.fillRect(-300, -300, 1680, 1820);
  for (let i = 0; i < 50; i++) { const sx = -300 + hash(i * 3.1) * 1680, sl = 200 + 600 * hash(i * 1.7), gg = k.createLinearGradient(0, -200, 0, -200 + sl); gg.addColorStop(0, pc(p, "rgba(40,36,26,0.3)", "rgba(0,0,0,0.3)")); gg.addColorStop(1, "rgba(0,0,0,0)"); k.fillStyle = gg; k.fillRect(sx, -200, 8 + 30 * hash(i * 5), sl); }
  for (const [x, y, w, h, s] of [[120, 700, 220, 260, 1], [360, 260, 160, 120, 2], [980, 900, 160, 260, 3], [200, 1260, 260, 140, 4]] as number[][]) brickPatch(k, p, x, y, w, h, s * 23);
  for (let i = 0; i < 14; i++) crack(k, p, -200 + hash(i * 7.3) * 1500, 100 + hash(i * 2.9) * 1200, 120 + 120 * hash(i), Math.PI / 2 + (hash(i * 5) - 0.5) * 1.2, 1900 + i * 11);
  // the doorway: deep black with a faint floor of rubble inside (seen only where the torch lands)
  const r = (DOOR.x1 - DOOR.x0) / 2, cx = (DOOR.x0 + DOOR.x1) / 2; k.fillStyle = REN(p, 3); archPath(k, cx, DOOR.top - 40, DOOR.x1 - DOOR.x0 + 80, DOOR.base); k.fill();
  k.fillStyle = VOID(p); archPath(k, cx, DOOR.top, DOOR.x1 - DOOR.x0, DOOR.base); k.fill(); k.strokeStyle = INKL(p, 1); k.lineWidth = 4; k.stroke();
  k.save(); archPath(k, cx, DOOR.top, DOOR.x1 - DOOR.x0, DOOR.base); k.clip();
  const fl = k.createLinearGradient(0, 1240, 0, 1500); fl.addColorStop(0, pc(p, "rgba(60,54,44,0)", "rgba(10,16,30,0)")); fl.addColorStop(1, pc(p, "#5a5244", "#0a1020")); k.fillStyle = fl; k.fillRect(DOOR.x0, 1240, DOOR.x1 - DOOR.x0, 260);
  for (let i = 0; i < 40; i++) { const y = 1300 + Math.pow(hash(i * 2.3), 0.7) * 200, x = DOOR.x0 + hash(i * 1.7) * (DOOR.x1 - DOOR.x0), s = 4 + 14 * (y - 1280) / 220; k.fillStyle = pc(p, ["#8a8070", "#6e6658", "#a49884"][i % 3], "#0c1220"); poly(k, [[x, y], [x + s * 1.6, y - s * 0.3], [x + s * 1.4, y + s * 0.4], [x + s * 0.2, y + s * 0.5]]); k.fill(); }
  k.fillStyle = WOOD2(p); poly(k, [[600, 1440], [840, 1380], [846, 1396], [606, 1458]]); k.fill(); // a fallen joist inside
  k.restore(); void r;
  // threshold + the landing in front (worn tiles), base moss
  k.fillStyle = REN(p, 2); k.fillRect(-300, DOOR.base, 1680, 30); k.strokeStyle = INKL(p, 1); k.lineWidth = 2; k.strokeRect(DOOR.x0 - 40, DOOR.base, DOOR.x1 - DOOR.x0 + 80, 30);
  const lg = k.createLinearGradient(0, DOOR.base + 30, 0, 2200); lg.addColorStop(0, pc(p, "#b4aa94", "#111a2c")); lg.addColorStop(1, pc(p, "#8a826c", "#080e1c")); k.fillStyle = lg; k.fillRect(-300, DOOR.base + 30, 1680, 700);
  k.strokeStyle = pc(p, "rgba(50,40,30,0.35)", "rgba(0,0,0,0.4)"); k.lineWidth = 1.5; k.beginPath(); for (let i = 0; i < 12; i++) { const y = DOOR.base + 30 + Math.pow(i / 12, 1.6) * 600; k.moveTo(-300, y); k.lineTo(1380, y); } for (let i = -10; i < 20; i++) { k.moveTo(540 + i * 40, DOOR.base + 30); k.lineTo(540 + i * 160, 2200); } k.stroke();
  for (let i = 0; i < 24; i++) { const x = -200 + hash(i * 3.7) * 1500, y = DOOR.base + 40 + hash(i * 1.3) * 500; k.fillStyle = shade(p, 0.4); poly(k, [[x, y], [x + 40, y + 4], [x + 30, y + 20], [x - 6, y + 16]]); k.fill(); } // missing tiles
  k.fillStyle = pc(p, "rgba(90,110,50,0.45)", "rgba(10,20,30,0.45)"); for (let i = 0; i < 40; i++) { k.beginPath(); k.ellipse(-300 + hash(i * 3.3) * 1680, DOOR.base - 6 - 20 * hash(i), 20 + 30 * hash(i * 2), 8 + 8 * hash(i), 0, 0, TAU); k.fill(); }
  vine(k, p, [[520, 1500], [500, 1200], [530, 900], [490, 600], [520, 320]], 1001, 4, 24, 1.3); vine(k, p, [[960, 1500], [980, 1100], [950, 760], [990, 420]], 1002, 4, 24, 1.3);
  for (const [x, y] of [[300, 1500], [1000, 1500], [420, 1000]] as P2[]) fernClump(k, x, y, 70, 0, x, FERN(p, x), 2.2);
}
const K9 = { x: 360, y: 1640, s: 1.85 };
const k9Sniff = (t: number) => 0.55 + 0.45 * sst(P_AN + 0.1, P_AN + 0.6, t) * (0.75 + 0.25 * Math.sin(t * 1.7));
function drawK9(c: C2, p: Pal, t: number, L: LayerFn) {
  const g0 = gust(t);
  L(1); cached(c, p, "h23_k9_wall", -300, -300, 1680, 2500, 0.5, (k) => k9Wall(k, p));
  for (let i = 0; i < 8; i++) { const x = 520 + 4 * Math.sin(i), y0 = 340 + i * 140, sw = 0.05 * Math.sin(t * 0.9 + i) * (0.5 + g0); leafS(c, x, y0, 34, Math.PI / 2 + (i & 1 ? 1 : -1) + sw * 3, 10, LEAFD(p, i)); } // creeper leaves stirring
  for (let i = 0; i < 6; i++) { const a = t * (2 + 0.3 * i) + i; c.fillStyle = pc(p, "#2a2018", "#020308"); c.beginPath(); c.arc(760 + Math.cos(a) * 80, 1080 + Math.sin(a * 1.3) * 60, 2, 0, TAU); c.fill(); } // gnats in the beam
  drips(c, p, 690, DOOR.top + 20, DOOR.base - 4, t, 2.4, 5);
  { const q = fmod(t / 3, 1); c.fillStyle = pc(p, "rgba(220,214,200,0.5)", "rgba(120,140,180,0.4)"); c.fillRect(600 + 200 * hash(Math.floor(t / 3)), lerp(DOOR.top, DOOR.base, q * q), 3, 3); } // grit falling from the arch
  // the dog: lowered head sniffing at the threshold; leash to the handler
  const sn = k9Sniff(t), ring = dog(c, p, K9.x, K9.y, K9.s, t, { dir: 1, sniff: sn, wag: 0.6 });
  groundShadow(c, p, K9.x - 40, K9.y + 4, 260, 20, 0.35);
  // the handler (police) cropped at the left: big, head off-frame
  const Hh = 2300, hx = -40, hy = 1990, J = polis(c, p, hx, hy, Hh, p.fig, { dir: 1, lean: 0.06, gripB: "fist", reachB: [hx + 0.24 * Hh, hy - 0.5 * Hh] }, { t, seed: 4, torch: true });
  const an = handAnchor(J, "B"); c.strokeStyle = pc(p, "#2a2a30", "#020308"); c.lineWidth = 6; c.beginPath(); c.moveTo(an.x, an.y); c.quadraticCurveTo((an.x + ring[0]) / 2, Math.max(an.y, ring[1]) + 60 + 10 * Math.sin(t * 1.3), ring[0], ring[1]); c.stroke();
  fogBand(c, p, 1460, 70, lit(p) ? 0.12 : 0.2, t, 7, -300, 1380);
  fg(c, p, L, () => { for (let i = 0; i < 4; i++) { c.beginPath(); c.ellipse(1120 + 20 * Math.sin(i * 2.1), 120 + i * 80 + 5 * Math.sin(t * 0.7 + i), 150, 70, 0.7 + 0.05 * Math.sin(t * 0.8 + i), 0, TAU); c.fill(); } }, 12);
}
const k9Lights = (t: number): Light[] => [cone([516, 770], [760 + 60 * Math.sin(t * 0.9), 1360 - 40 * Math.sin(t * 1.3)], 190, 0.8, TORCH, 1), spot(540, 1600, 900, 0.3, TORCH), spot(-100, 300, 900, 0.14, MOON), spot(LAMP[0] - 400, 600, 600, 0.12, SODIUM)];
// c) wide: the fire engine at the gate (beacons), small searchers in the courtyard, beams crossing the facade and out of the window holes
const BOM = (t: number) => 0.5 + 0.5 * Math.sin(t * 9);
const W_SRCH: { x: number; y: number; seed: number; aim: P2 }[] = [{ x: 360, y: 1250, seed: 7, aim: [700, 900] }, { x: 660, y: 1220, seed: 10, aim: [320, 840] }, { x: 820, y: 1330, seed: 13, aim: [480, 1000] }];
function drawBomba(c: C2, p: Pal, t: number, L: LayerFn) {
  const ph = walkPhase(t) ?? 0;
  drawVilla(c, p, L, t, { tod: "night", cat: false, behind: () => {
    for (const s of W_SRCH) { const Hh = vH(s.y); groundShadow(c, p, s.x, s.y + 2, 0.15 * Hh, 0.02 * Hh, 0.3); const pose: SidePose = { dir: s.aim[0] > s.x ? 1 : -1, walk: s.seed === 10 ? ph : undefined, head: -0.12 };
      if (s.seed === 13) penyelamat(c, p, s.x, s.y, Hh, p.fig, pose, { t, seed: s.seed, act: "torch" }); else polis(c, p, s.x, s.y, Hh, p.fig, pose, { t, seed: s.seed, torch: true }); }
  }, near: () => {
    const ex = -330, ey = 1720, es = 0.72; fireEngine(c, p, ex, ey, es); const b = BOM(t); glowDot(c, ex + 715 * es, ey - 290 * es, 110, (DK(p) ? 0.5 : 0.9) * b, "255,60,40"); glowDot(c, ex + 690 * es, ey - 290 * es, 90, (DK(p) ? 0.5 : 0.9) * (1 - b), "255,60,40");
    for (let i = 0; i < 2; i++) { c.fillStyle = `rgba(255,${80 + 60 * i},60,${0.6 + 0.4 * (i ? 1 - b : b)})`; c.fillRect(ex + (660 + i * 55) * es, ey - 296 * es, 50 * es, 14 * es); }
  } });
}
const bombaLights = (t: number): Light[] => { const b = BOM(t); return [...villaLights(t, "night"),
  ...W_SRCH.map((s) => { const Hh = vH(s.y), d = s.aim[0] > s.x ? 1 : -1; return cone([s.x + d * 0.3 * Hh, s.y - 0.56 * Hh], [s.aim[0] + 80 * Math.sin(t * 0.9 + s.seed), s.aim[1] + 40 * Math.sin(t * 0.7 + s.seed)], 110, 0.6, TORCH, 0.9); }),
  cone([UPW[1], 820], [UPW[1] - 260, 520], 90, 0.4, TORCH, 0.8), cone([LOW[3], 1030], [1000, 860], 90, 0.4, TORCH, 0.7), cone([UPW[2], 820], [900 + 60 * Math.sin(t * 1.1), 560], 80, 0.35, TORCH, 0.7), // beams from inside, through the holes
  spot(190, 1480, 560, 0.5 * b, BEACON), spot(60, 1500, 600, 0.4 * (1 - b), BEACON), spot(500, 1100, 1000, 0.08 + 0.06 * b, BEACON)]; };
function drawPolice(c: C2, p: Pal, _u: number, t: number, L: LayerFn) { if (t < P_AN) drawSearchLine(c, p, t, L); else if (t < P_BO) drawK9(c, p, t, L); else drawBomba(c, p, t, L); }
const policeLights = (_u: number, t: number): Light[] => (t < P_AN ? searchLights(t) : t < P_BO ? k9Lights(t) : bombaLights(t));
const policeCam = cutsCam([
  { a: PA - 0.2, z0: 1.1, z1: 1.14, cx0: 470, cy0: 1180, cx1: 560, cy1: 1170 },
  { a: P_AN, z0: 1.06, z1: 1.1, cx0: 560, cy0: 1100, cx1: 590, cy1: 1110 },
  { a: P_BO, z0: 1.08, z1: 1.04, cx0: 520, cy0: 1060, cx1: 540, cy1: 1040 },
], PB);

// ================================================================== 4 NOBODY (13.99-17.62): a) an officer (side view, medium) at a roadside briefing with his radio;
// b) [polis2] a clean graphic: "23" crossed out, turning into "1"; c) [tiada] the empty ruin interior: beams find nothing.
const [NA, NB] = SHOT_RANGE("nobody"), N_P2 = snap(CUE("polis2")), N_TI = snap(CUE("tiada"));
function roadFar(k: C2, p: Pal) {
  const g = k.createLinearGradient(0, -300, 0, 1300); g.addColorStop(0, pc(p, "#3a3c40", "#02050d")); g.addColorStop(1, pc(p, "#8a7458", "#141a30")); k.fillStyle = g; k.fillRect(-300, -300, 1680, 1600);
  for (let i = 0; i < 90; i++) { k.fillStyle = pc(p, "rgba(250,246,236,0.4)", "rgba(200,212,240,0.5)"); k.fillRect(-300 + hash(i * 5.7) * 1680, -300 + hash(i * 2.3) * 800, 1.6, 1.6); }
  // the hill with the villa far up on it (small, dark), trees
  k.fillStyle = pc(p, "#2e3026", "#040814"); k.beginPath(); k.moveTo(-300, 1300); k.lineTo(-300, 760); k.quadraticCurveTo(200, 520, 520, 600); k.quadraticCurveTo(900, 700, 1380, 900); k.lineTo(1380, 1300); k.closePath(); k.fill();
  k.save(); k.translate(120, 520); k.scale(0.26, 0.26); k.translate(-540, -930); vVilla(k, p); k.restore();
  for (let i = 0; i < 40; i++) crown(k, -300 + hash(i * 2.9) * 1680, 620 + 200 * hash(i * 1.3) + 0.25 * Math.max(0, -300 + hash(i * 2.9) * 1680), 30 + 40 * hash(i * 3), 1600 + i, pc(p, "#262a20", "#03070f"), 14);
  const rg = k.createLinearGradient(0, 1200, 0, 2100); rg.addColorStop(0, pc(p, "#5a5650", "#0a1020")); rg.addColorStop(1, pc(p, "#3e3a34", "#05080f")); k.fillStyle = rg; k.fillRect(-300, 1200, 1680, 900); // the road
  k.fillStyle = pc(p, "#d8d0b8", "#1a2236"); for (let i = 0; i < 6; i++) k.fillRect(-300 + i * 300, 1500, 160, 8); // lane dashes
  k.fillStyle = pc(p, "#7a7464", "#0a0f1c"); k.fillRect(-300, 1200, 1680, 16);
}
function drawBriefing(c: C2, p: Pal, t: number, L: LayerFn) {
  const b = BOM(t * 0.8);
  L(0.5); cachedBlur(c, p, "h23_road_far", -300, -300, 1680, 2400, 0.4, 2, (k) => roadFar(k, p));
  for (let i = 0; i < 3; i++) { const x = 760 + i * 120, y = 1180; tinyPerson(c, p, x, y, 120, 0, i + 2, -1, 0); glowDot(c, x - 26, y - 90, 30, 0.5, "255,240,210"); } // more officers far
  L(0.8); policeCar(c, p, 820, 1330, 0.95, -1); glowDot(c, 820 - 10, 1330 - 200, 120, (DK(p) ? 0.5 : 0.8) * b, "90,130,255"); glowDot(c, 820 + 40, 1330 - 200, 100, (DK(p) ? 0.5 : 0.8) * (1 - b), "255,60,40");
  c.fillStyle = `rgba(110,150,255,${0.5 + 0.5 * b})`; c.fillRect(820 - 40, 1330 - 202, 50, 12); c.fillStyle = `rgba(255,70,50,${0.5 + 0.5 * (1 - b)})`; c.fillRect(820 + 10, 1330 - 202, 50, 12);
  // police tape across the background, fluttering
  c.strokeStyle = pc(p, "#e8c640", "#3a3a28"); c.lineWidth = 7; c.beginPath(); c.moveTo(-300, 1260); for (let x = -300; x <= 1380; x += 40) c.lineTo(x, 1260 + 8 * Math.sin(x * 0.02 + t * 3) + 0.00002 * (x - 540) * (x - 540)); c.stroke();
  c.strokeStyle = pc(p, "#1a1a1a", "#05070e"); c.lineWidth = 7; c.setLineDash([16, 24]); c.stroke(); c.setLineDash([]);
  fogBand(c, p, 1240, 90, lit(p) ? 0.2 : 0.28, t, 3, -300, 1380);
  for (let i = 0; i < 8; i++) { const q = fmod(t * 0.3 + i / 8, 1); moth(c, p, 760 + 60 * Math.cos(q * TAU + i), 1060 + 40 * Math.sin(q * TAU * 1.3 + i), 4, 0.5 + 0.5 * Math.sin(t * 24 + i), 0); }
  // the officer, medium, side view, radio to his mouth
  L(1); const Hh = 1150, x = 360, y = 1770;
  const J = polis(c, p, x, y, Hh, p.fig, { dir: 1, head: 0.04 + 0.02 * Math.sin(t * 0.8), gripB: "fist", reachB: [x + 0.12 * Hh, y - 0.86 * Hh + 6 * Math.sin(t * 1.1)], gripF: "relaxed" }, { t, seed: 4 });
  const an = handAnchor(J, "B"); c.save(); c.translate(an.x, an.y); c.rotate(-0.25); c.fillStyle = pc(p, "#1e1e22", "#020308"); rr(c, -16, -70, 32, 96, 6); c.fill(); c.fillRect(6, -112, 7, 46);
  c.fillStyle = pc(p, "#3a3a40", "#0a0e1a"); for (let i = 0; i < 4; i++) c.fillRect(-10, -56 + i * 8, 20, 3); c.fillStyle = `rgba(120,255,140,${0.5 + 0.5 * Math.pow(pos(Math.sin(t * 6)), 2)})`; c.fillRect(-8, 6, 6, 6); c.restore(); // handheld radio + its talk LED
  fg(c, p, L, () => { c.fillRect(-200, 1820, 1500, 200); }, 14);
}
// b) the "23 -> 1" graphic on dark paper
function drawCount(c: C2, p: Pal, t: number, L: LayerFn) {
  L(1); const g = c.createRadialGradient(540, 900, 80, 540, 960, 1100); g.addColorStop(0, pc(p, "#e6dcc2", "#16203a")); g.addColorStop(1, pc(p, "#b8aa8a", "#04070f")); c.fillStyle = g; c.fillRect(-300, -300, 1680, 2520);
  for (let i = 0; i < 260; i++) { c.fillStyle = pc(p, `rgba(60,44,30,${0.05 + 0.08 * hash(i)})`, `rgba(90,110,160,${0.05 + 0.06 * hash(i)})`); c.fillRect(-300 + hash(i * 3.1) * 1680, -300 + hash(i * 1.7) * 2520, 2 + 30 * hash(i * 5), 1.2); } // paper fibres
  const k = t - N_P2, strike = sst(0.05, 0.35, k), morph = sst(0.42, 0.72, k), cy = 900;
  c.save(); c.globalAlpha = 1 - morph; c.translate(540, cy); const s23 = 1 - 0.25 * morph; c.scale(s23, s23); txt(c, "23", 0, 0, 380, pc(p, "#1a120c", "#0a0f1c"), "center", 900);
  if (strike > 0) { c.strokeStyle = pc(p, "#c41a1a", "#ff4a3a"); c.lineWidth = 26; c.lineCap = "round"; c.beginPath(); c.moveTo(-260, 110); c.lineTo(-260 + 520 * strike, 110 - 230 * strike); c.stroke(); } c.restore();
  if (morph > 0) { c.save(); c.globalAlpha = morph; c.translate(540, cy + 40 * (1 - morph)); const s1 = 0.7 + 0.3 * morph; c.scale(s1, s1); txt(c, "1", 0, 0, 440, pc(p, "#c41a1a", "#ff5a4a"), "center", 900); c.restore(); }
  c.strokeStyle = pc(p, "rgba(26,18,12,0.5)", "rgba(80,100,150,0.4)"); c.lineWidth = 3; c.beginPath(); c.moveTo(300, 1130); c.lineTo(780, 1130); c.stroke();
  specks(c, p, t, 30, 100, 980, 600, 1200, 51, 0.25);
}
// c) the ruin interior (one-point perspective): roofless, side window holes, a doorway to a further dark room; beams sweep, finding nothing
const RI = { vx: 540, vy: 880, bx0: 300, bx1: 780, by0: 560, by1: 1080 };
function riRoom(k: C2, p: Pal) {
  const { bx0, bx1, by0, by1 } = RI;
  const sg = k.createLinearGradient(0, -300, 0, 600); sg.addColorStop(0, pc(p, "#3a3c40", "#02050d")); sg.addColorStop(1, pc(p, "#6a5e50", "#0c1428")); k.fillStyle = sg; k.fillRect(-300, -300, 1680, 1000);
  for (let i = 0; i < 120; i++) { k.fillStyle = pc(p, "rgba(250,246,236,0.4)", "rgba(200,212,240,0.55)"); k.fillRect(-300 + hash(i * 5.7) * 1680, -300 + hash(i * 2.3) * 760, 1.6, 1.6); }
  for (const [x, y, r] of [[-120, 120, 220], [1180, 60, 240], [900, -60, 180]] as [number, number, number][]) crown(k, x, y, r, 1700 + x, LEAFD(p, 1), 36); // trees leaning over
  // side walls (left + right) in perspective, top edges broken
  const wallL: P2[] = [[-300, -40], [bx0, by0 + 20], [bx0, by1], [-300, 1900]], wallR: P2[] = [[1380, 40], [bx1, by0 + 10], [bx1, by1], [1380, 1900]];
  k.fillStyle = REN(p, 1); poly(k, wallL); k.fill(); k.fillStyle = REN(p, 0); poly(k, wallR); k.fill();
  k.fillStyle = pc(p, "#2e2a22", "#050a16"); poly(k, [[-300, -300], [bx0, by0 + 20], [-300, -40]]); k.fill(); // sky above the broken top of the left wall stays dark trees
  k.fillStyle = REN(p, 2); poly(k, [[bx0, by0], [bx1, by0], [bx1, by1], [bx0, by1]]); k.fill(); // back wall
  // floor
  const fg0 = k.createLinearGradient(0, by1, 0, 2000); fg0.addColorStop(0, pc(p, "#7a7262", "#0b1222")); fg0.addColorStop(1, pc(p, "#5a5446", "#060a14")); k.fillStyle = fg0; poly(k, [[bx0, by1], [bx1, by1], [1380, 1900], [1380, 2200], [-300, 2200], [-300, 1900]]); k.fill();
  k.strokeStyle = pc(p, "rgba(40,34,24,0.35)", "rgba(0,0,0,0.4)"); k.lineWidth = 1.4; k.beginPath(); for (let i = -12; i <= 12; i++) { k.moveTo(lerp(bx0, bx1, (i + 12) / 24), by1); k.lineTo(540 + i * 140, 2200); } for (let j = 1; j < 14; j++) { const q = Math.pow(j / 14, 1.8), y = lerp(by1, 2200, q), xl = lerp(bx0, -300 - 400, q), xr = lerp(bx1, 1380 + 400, q); k.moveTo(xl, y); k.lineTo(xr, y); } k.stroke(); // tile grid
  for (let i = 0; i < 70; i++) { const q = Math.pow(hash(i * 2.3), 1.3), y = lerp(by1 + 10, 2000, q), x = lerp(bx0, bx1, hash(i * 1.7)) + (hash(i * 1.7) - 0.5) * q * 1600, s = 8 + 40 * q; if (hash(i * 4.4) < 0.5) { k.fillStyle = shade(p, 0.45); poly(k, [[x, y], [x + s * 1.5, y], [x + s * 1.6, y + s * 0.4], [x, y + s * 0.4]]); k.fill(); } else { k.fillStyle = pc(p, ["#9a8e78", "#8a806a", "#b0a48a"][i % 3], "#0e1424"); poly(k, [[x, y], [x + s, y - s * 0.3], [x + s * 1.2, y + s * 0.3], [x + s * 0.2, y + s * 0.4]]); k.fill(); } } // missing tiles + rubble
  // the far doorway (black), window holes on both side walls (open to the night), wall damage
  k.fillStyle = VOID(p); archPath(k, 540, 760, 120, by1); k.fill(); k.strokeStyle = INKL(p, 1); k.lineWidth = 2.4; k.stroke();
  for (const [x, y, w, h, s] of [[380, 700, 70, 110, 1], [690, 690, 50, 80, 2]] as number[][]) brickPatch(k, p, x, y, w, h, s * 41);
  const hole = (xN: number, xF: number, q0: number, q1: number, f0: number, f1: number, yTn: number, yTf: number): P2[] => { const at = (q: number, f: number): P2 => [lerp(xN, xF, q), lerp(lerp(yTn, yTf, q), lerp(1900, by1, q), f)]; return [at(q0, f0), at(q1, f0), at(q1, f1), at(q0, f1)]; };
  for (const [q0, q1] of [[0.25, 0.42], [0.62, 0.74]] as P2[]) { k.fillStyle = pc(p, "#4a4438", "#081022"); poly(k, hole(-300, bx0, q0, q1, 0.22, 0.55, -40, by0 + 20)); k.fill(); k.strokeStyle = INKL(p, 1); k.lineWidth = 2.4; k.stroke(); }
  for (const [q0, q1] of [[0.28, 0.44], [0.64, 0.75]] as P2[]) { k.fillStyle = pc(p, "#4a4438", "#081022"); poly(k, hole(1380, bx1, q0, q1, 0.22, 0.55, 40, by0 + 10)); k.fill(); k.strokeStyle = INKL(p, 1); k.lineWidth = 2.4; k.stroke(); }
  for (let i = 0; i < 12; i++) crack(k, p, -200 + hash(i * 7.3) * 1500, 300 + hash(i * 2.9) * 900, 80 + 80 * hash(i), Math.PI / 2 + (hash(i * 5) - 0.5) * 1.2, 2900 + i * 11);
  // fallen roof beams, the old bed-spring frame, a puddle, ferns and roots through the floor, vines down the walls
  k.fillStyle = WOOD2(p); poly(k, [[120, 1500], [760, 1260], [780, 1290], [150, 1540]]); k.fill(); k.strokeStyle = INKL(p, 1); k.lineWidth = 2; k.stroke();
  poly(k, [[620, 1640], [1140, 1560], [1150, 1600], [630, 1690]]); k.fill(); k.stroke();
  { const mx = 300, my = 1760; k.strokeStyle = RUST(p); k.lineWidth = 3.4; k.beginPath(); k.moveTo(mx - 170, my - 40); k.lineTo(mx + 170, my - 70); k.lineTo(mx + 200, my + 10); k.lineTo(mx - 150, my + 50); k.closePath(); for (let i = 0; i < 8; i++) for (let j = 0; j < 2; j++) { const cx = mx - 130 + i * 40 + j * 15, cy = my - 30 + j * 46 - i * 4; k.moveTo(cx + 13, cy); k.ellipse(cx, cy, 13, 11, 0, 0, TAU); } k.stroke(); }
  for (let i = 0; i < 12; i++) fernClump(k, -200 + hash(i * 6.1) * 1480, 1200 + hash(i * 2.7) * 700, 40 + 60 * hash(i), 0, 3100 + i, FERN(p, i), 1.8);
  vine(k, p, [[60, 200], [80, 600], [40, 1000], [90, 1400]], 3201, 3.4, 22, 1.2); vine(k, p, [[1000, 240], [980, 700], [1020, 1100], [990, 1500]], 3202, 3.4, 22, 1.2);
  vine(k, p, [[bx0 + 20, by0], [bx0 + 40, 800], [bx0 + 20, by1]], 3203, 2, 12, 1.4);
}
const riAim = (t: number, i: number): P2 => { const k = t - N_TI; return [[540 + 260 * Math.sin(k * 0.8 + 0.3), 860 + 60 * Math.sin(k * 1.1)], [400 + 300 * Math.sin(k * 0.6 + 2.2), 1200 + 120 * Math.sin(k * 0.9 + 1)], [700 + 220 * Math.sin(k * 0.7 + 4.1), 960 + 80 * Math.sin(k * 1.3 + 2)]][i] as P2; };
function drawInterior(c: C2, p: Pal, t: number, L: LayerFn) {
  const g0 = gust(t), ms = mist(t);
  L(1); cached(c, p, "h23_ri_room", -300, -300, 1680, 2500, 0.5, (k) => riRoom(k, p));
  for (let i = 0; i < 2; i++) { const q = fmod((t + i * 1.9) / 3.6, 1); bat(c, p, lerp(-100, 1200, q), 200 + 140 * i + 80 * Math.sin(q * 11 + i), 18, t, i); } // bats out over the roofless room
  for (let i = 0; i < 14; i++) { const x = -120 + i * 110, sw = 0.08 * Math.sin(t * 0.9 + i) * (0.5 + g0); leafS(c, x, 40 + 50 * hash(i), 50, Math.PI / 2 + sw * 3 + (hash(i) - 0.5), 14, LEAFD(p, i)); } // canopy leaves at the top edge
  drips(c, p, 220, 380, 1600, t, 2.2, 7); drips(c, p, 880, 420, 1500, t, 2.9, 8); puddle(c, p, 760, 1440, 110, 18, t, 9, 0.8); puddle(c, p, 380, 1300, 60, 10, t, 10, 0.6);
  for (let i = 0; i < 6; i++) { const q = fmod(t * 0.04 + i / 6, 1); puff(c, p, lerp(-200, 1300, q), 1000 + 60 * Math.sin(i), 160, 0.12 * Math.sin(q * Math.PI)); } // floating mist
  cat(c, p, 900, 1380, 0.9, t, -1, 0); gecko(c, p, 230, 820, 1.2, t, -0.3);
  fogBand(c, p, 1080, 90, (lit(p) ? 0.22 : 0.3) * (0.6 + ms), t, 5, -300, 1380);
  specks(c, p, t, 40, 0, 1080, 500, 1600, 61, 0.3);
  fg(c, p, L, () => { c.beginPath(); c.ellipse(-80, 1900, 300, 120, 0.1, 0, TAU); c.fill(); c.beginPath(); c.ellipse(1160, 1960, 260, 110, -0.1, 0, TAU); c.fill(); }, 12);
}
const interiorLights = (t: number): Light[] => [cone([200, 2000], riAim(t, 0), 160, 0.7, TORCH, 1), cone([900, 2050], riAim(t, 1), 150, 0.6, TORCH, 0.9), cone([540, 2100], riAim(t, 2), 130, 0.55, TORCH, 0.9), spot(540, 200, 900, 0.14, MOON), spot(540, 900, 500, 0.08, MOON)];
function drawNobody(c: C2, p: Pal, _u: number, t: number, L: LayerFn) { if (t < N_P2) drawBriefing(c, p, t, L); else if (t < N_TI) drawCount(c, p, t, L); else drawInterior(c, p, t, L); }
const nobodyLights = (_u: number, t: number): Light[] => {
  if (t < N_P2) { const b = BOM(t * 0.8); return [spot(810, 1130, 520, 0.5 * b, BLUEB), spot(860, 1130, 480, 0.45 * (1 - b), BEACON), cone([420, 1000], [700, 1300], 200, 0.3, TORCH, 0.4), spot(300, 1000, 900, 0.3, BLUEB), spot(380, 1300, 900, 0.22, TORCH), spot(900, 300, 900, 0.1, MOON)]; }
  if (t < N_TI) return [spot(540, 900, 1200, 0.85, NOON), spot(540, 900, 500, 0.2, NOON)];
  return interiorLights(t);
};
const nobodyCam = cutsCam([
  { a: NA, z0: 1.08, z1: 1.12, cx0: 520, cy0: 980, cx1: 530, cy1: 970 },
  { a: N_P2, z0: 1.06, z1: 1.1, cx0: 540, cy0: 940 },
  { a: N_TI, z0: 1.06, z1: 1.16, cx0: 540, cy0: 1000, cx1: 540, cy1: 960 },
], NB);

// ================================================================== 5 ONE (17.62-23.54): a) the missing-person report on a clipboard (no letterhead; the
// name field blacked out): "LAPORAN ORANG HILANG · LELAKI · 16 TAHUN"; [satu2] a red pen circles the line. b) [remaja2] the friends' account
// ("kata kawan-kawan", amber): the villa at dusk, a lone teen far away (small, from behind / side), walking up the stair; [masuk] he walks
// into the dark doorway, then the doorway is empty. breathPhase drives a faint camera breath.
const [OA, OB] = SHOT_RANGE("one"), O_SA = CUE("satu2"), O_RE = snap(CUE("remaja2")), O_MA = CUE("masuk");
function deskBase(k: C2, p: Pal) {
  const g = k.createLinearGradient(0, -300, 0, 2200); g.addColorStop(0, pc(p, "#7a5a3c", "#0a0f1c")); g.addColorStop(1, pc(p, "#5e442c", "#060a14")); k.fillStyle = g; k.fillRect(-300, -300, 1680, 2520);
  k.strokeStyle = pc(p, "rgba(40,24,12,0.35)", "rgba(0,0,0,0.35)"); k.lineWidth = 1.4; k.beginPath(); for (let i = 0; i < 70; i++) { const y = -300 + i * 36 + 10 * hash(i); k.moveTo(-300, y); k.bezierCurveTo(200, y + 12 * Math.sin(i), 800, y - 10 * Math.cos(i * 1.3), 1380, y + 6 * hash(i * 2)); } k.stroke(); // wood grain
  // keyboard edge (top right), a mug, stacked files, a stapler, a pen pot
  k.fillStyle = pc(p, "#d0ccc0", "#141c2e"); poly(k, [[700, 160], [1300, 200], [1290, 380], [690, 330]]); k.fill(); k.fillStyle = pc(p, "#a8a498", "#0e1424"); for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) { k.fillRect(720 + i * 90 + j * 4, 190 + j * 50 + i * 6, 70, 36); }
  k.fillStyle = pc(p, "#c8c0a8", "#141c2e"); for (let i = 0; i < 4; i++) { k.save(); k.translate(-150 + i * 8, 1650 - i * 14); k.rotate(-0.08 + i * 0.03); k.fillRect(0, 0, 420, 300); k.restore(); }
  k.fillStyle = pc(p, "#3a5a8a", "#0c1830"); k.save(); k.translate(-120, 1600); k.rotate(-0.05); k.fillRect(0, 0, 400, 30); k.restore();
  k.fillStyle = pc(p, "#2a2a30", "#03050a"); rr(k, 900, 1500, 160, 60, 12); k.fill(); // stapler
}
function reportForm(c: C2, p: Pal, t: number) {
  const L1 = lit(p), ink = L1 ? "#1a140e" : "rgba(150,170,210,0.55)", line = L1 ? "rgba(30,24,16,0.5)" : "rgba(90,110,150,0.4)";
  // clipboard + paper
  c.fillStyle = pc(p, "#8a6a40", "#0e1424"); rr(c, 150, 470, 780, 1180, 20); c.fill(); c.strokeStyle = INKL(p, 1); c.lineWidth = 3; c.stroke();
  const lift = 3 * Math.sin(t * 1.3); c.fillStyle = pc(p, "#f4efe2", "#1c2640"); poly(c, [[186, 520], [894, 520], [894, 1610], [190 + lift, 1612]]); c.fill();
  c.fillStyle = pc(p, "#b8b8bc", "#1a2236"); rr(c, 420, 450, 240, 90, 14); c.fill(); c.fillStyle = pc(p, "#8a8a90", "#0c1424"); rr(c, 470, 470, 140, 34, 8); c.fill(); // the clip
  txt(c, "LAPORAN ORANG HILANG", 540, 610, 44, ink, "center", 900);
  c.strokeStyle = line; c.lineWidth = 2; c.beginPath(); c.moveTo(230, 650); c.lineTo(850, 650); c.stroke();
  // fields: name (blacked out), gender (LELAKI ticked), age (16 TAHUN), the rest as unreadable scribble lines
  const fld = (label: string, y: number) => { c.fillStyle = L1 ? "rgba(40,32,22,0.55)" : "rgba(90,110,150,0.4)"; rr(c, 230, y - 8, 30 + label.length * 6, 14, 6); c.fill(); c.strokeStyle = line; c.lineWidth = 1.5; c.beginPath(); c.moveTo(420, y + 16); c.lineTo(850, y + 16); c.stroke(); };
  fld("nama", 720); c.fillStyle = L1 ? "#0a0806" : "#02030a"; rr(c, 430, 696, 380, 34, 4); c.fill(); // name redacted (minor)
  fld("jantina", 800); txt(c, "LELAKI", 470, 800, 38, ink, "left", 800); c.strokeStyle = ink; c.lineWidth = 2.4; c.strokeRect(430, 786, 28, 28); c.beginPath(); c.moveTo(434, 800); c.lineTo(442, 810); c.lineTo(456, 788); c.stroke();
  fld("umur", 880); txt(c, "16 TAHUN", 430, 880, 38, ink, "left", 800);
  for (let i = 0; i < 9; i++) { const y = 960 + i * 62; fld("xxxxx", y); c.strokeStyle = L1 ? "rgba(30,40,90,0.55)" : "rgba(100,120,170,0.35)"; c.lineWidth = 2; c.beginPath(); c.moveTo(430, y + 6); for (let j = 0; j < 14; j++) c.lineTo(430 + j * (18 + 12 * hash(i * 9 + j)), y + 6 + 6 * Math.sin(j * 2.1 + i)); c.stroke(); } // handwriting (unreadable)
  // the red pen circling "LELAKI · 16 TAHUN" at [satu2]
  const k = sst(O_SA - 0.05, O_SA + 0.4, t);
  if (k > 0) { c.strokeStyle = pc(p, "rgba(196,26,26,0.9)", "rgba(255,90,70,0.7)"); c.lineWidth = 5; c.lineCap = "round"; c.beginPath(); for (let i = 0; i <= 60 * k; i++) { const a = -2.2 + (i / 60) * TAU * 1.08; c.lineTo(640 + Math.cos(a) * (250 + 6 * Math.sin(i * 0.4)), 840 + Math.sin(a) * (88 + 4 * Math.cos(i * 0.5))); } c.stroke(); }
}
function drawReport(c: C2, p: Pal, t: number, L: LayerFn) {
  L(0.8); cached(c, p, "h23_desk", -300, -300, 1680, 2520, 0.5, (k) => deskBase(k, p));
  // the mug steaming (lower right), a pen pot, an ant on the desk
  { const mx = 990, my = 1200; c.fillStyle = pc(p, "#e8e0d0", "#1a2238"); c.beginPath(); c.ellipse(mx, my, 70, 70, 0, 0, TAU); c.fill(); c.fillStyle = pc(p, "#4a2a16", "#05070e"); c.beginPath(); c.ellipse(mx, my, 54, 54, 0, 0, TAU); c.fill(); c.strokeStyle = pc(p, "#e8e0d0", "#1a2238"); c.lineWidth = 14; c.beginPath(); c.arc(mx + 74, my, 26, -1.2, 1.2); c.stroke();
    for (let i = 0; i < 5; i++) { const q = fmod(t * 0.35 + i / 5, 1); puff(c, p, mx + 20 * Math.sin(q * 6 + i), my - 30 - q * 220, 20 + 40 * q, 0.2 * (1 - q) * Math.min(1, q * 5)); } }
  K22.antLine(c, -100, 1400, 140, 1300, 5, t, pc(p, "#2a1810", "#03040a"), 0.05);
  L(1); reportForm(c, p, t);
  // the pen held by a hand coming from the right (drawn moving round the circle at [satu2], resting otherwise)
  const k = sst(O_SA - 0.05, O_SA + 0.4, t), a = -2.2 + k * TAU * 1.08, px = k > 0 && k < 1 ? 640 + Math.cos(a) * 250 : 900, py = k > 0 && k < 1 ? 840 + Math.sin(a) * 88 : 1040 + 6 * Math.sin(t * 0.9);
  c.save(); c.translate(px, py); c.rotate(-0.7); c.fillStyle = pc(p, "#c41a1a", "#2a0e14"); rr(c, -6, -8, 12, 170, 5); c.fill(); c.fillStyle = pc(p, "#d8d0c0", "#1a2236"); poly(c, [[-6, -8], [6, -8], [0, -26]]); c.fill(); c.restore();
  c.fillStyle = SKIN(p); c.beginPath(); c.moveTo(px + 40, py + 70); c.quadraticCurveTo(px + 160, py + 120, 1300, py + 180); c.lineTo(1300, py + 360); c.quadraticCurveTo(px + 180, py + 300, px + 20, py + 120); c.closePath(); c.fill(); c.strokeStyle = INKL(p, 0.8); c.lineWidth = 2; c.stroke(); // the officer's hand + sleeve edge
  c.fillStyle = pc(p, "#1e2a48", "#04070f"); c.beginPath(); c.moveTo(px + 220, py + 150); c.quadraticCurveTo(px + 300, py + 170, 1320, py + 200); c.lineTo(1320, py + 420); c.quadraticCurveTo(px + 300, py + 360, px + 210, py + 300); c.closePath(); c.fill(); // navy sleeve
  specks(c, p, t, 24, 150, 930, 500, 1600, 71, 0.22);
  fg(c, p, L, () => { c.beginPath(); c.ellipse(-60, 300, 180, 300, 0.2, 0, TAU); c.fill(); }, 16);
}
// b) the friends' account: dusk, the villa, the teen walking up the stair and into the doorway
const TEEN_SEED = 21; // kawan seed: male, plain tee (no hoodie)
const TP: P2[] = [[396, 1336], [452, 1300], [490, 1206], [528, 1130], [540, 1112]];
const teenQ = (t: number) => clamp((t - O_RE + 0.6) / (O_MA - O_RE + 0.6)); // path progress: reaches the doorway at [masuk]
const teenPos = (q: number): P2 => { const n = TP.length - 1, f = clamp(q) * n, i = Math.min(n - 1, Math.floor(f)), k = f - i; return [lerp(TP[i][0], TP[i + 1][0], k), lerp(TP[i][1], TP[i + 1][1], k)]; };
/** walk phase from the distance travelled in body heights (so the feet roughly match the path) */
const teenPh = (q: number) => { let s = 0, [px, py] = teenPos(0); for (let i = 1; i <= 40; i++) { const [x, y] = teenPos((q * i) / 40); s += Math.hypot(x - px, y - py) / (0.94 * vH(y)); px = x; py = y; } return (s * TAU) / strideLength(1, { age: "teen" }); };
function drawGateWalk(c: C2, p: Pal, t: number, L: LayerFn) {
  const q = teenQ(t), gone = sst(O_MA - 0.05, O_MA + 0.45, t);
  drawVilla(c, p, L, t, { tod: "dusk", cat: false, behind: () => {
    if (gone >= 0.999) return;
    const [x, y] = teenPos(q), Hh = 0.94 * vH(y), ph = teenPh(q), inDoor = sst(0.88, 1, q);
    c.save(); if (inDoor > 0) { c.beginPath(); c.rect(-300, -300, 1680, 2500); archPath(c, V.dx, V.dt, V.dw, V.base + 4, false); c.clip("evenodd"); } // passing into the doorway: the arch's darkness covers him
    c.globalAlpha = 1 - gone; groundShadow(c, p, x, y + 2, 0.15 * Hh, 0.02 * Hh, 0.3);
    kawan(c, p, x, y, Hh, p.fig, { dir: 1, walk: ph, age: "teen", head: -0.04, idle: { t, seed: TEEN_SEED, amount: 0.3 } }, { t, seed: TEEN_SEED, act: "stand" });
    c.restore(); c.globalAlpha = 1;
    if (inDoor > 0) { c.save(); archPath(c, V.dx, V.dt, V.dw, V.base + 4); c.clip(); c.globalAlpha = (1 - gone) * inDoor * 0.6; kawan(c, p, x, y, Hh, pc(p, "#060504", "#000"), { dir: 1, walk: ph, age: "teen", idle: { t, seed: TEEN_SEED, amount: 0.3 } }, { t, seed: TEEN_SEED, act: "stand" }); c.restore(); c.globalAlpha = 1; } // only a darker shape against the black, then nothing
  } });
  amber(c, p, t, 0.85);
}
const gateWalkLights = (t: number): Light[] => villaLights(t, "dusk", 0.6);
function drawOne(c: C2, p: Pal, _u: number, t: number, L: LayerFn) { if (t < O_RE) drawReport(c, p, t, L); else drawGateWalk(c, p, t, L); }
const oneLights = (_u: number, t: number): Light[] => (t < O_RE ? [spot(300, 500, 1000, 0.7, WARMISH), spot(540, 1000, 900, 0.5, WARMISH), cone([-200, -200], [520, 900], 300, 0.35, WARMISH, 0.3), spot(990, 1200, 300, 0.2, WARMISH)] : gateWalkLights(t));
const oneCamBase = cutsCam([
  { a: OA, z0: 1.12, z1: 1.2, cx0: 540, cy0: 900, cx1: 560, cy1: 860 },
  { a: O_RE, z0: 1.3, z1: 1.42, cx0: 500, cy0: 1180, cx1: 530, cy1: 1110 },
], OB);
const oneCam = (u: number, t: number): Cam => { const b = oneCamBase(u, t); return { ...b, z: b.z * (1 + 0.004 * Math.sin(breathPhase(t))) }; };

// ================================================================== assembly
void W; void H;
export const RAW_A: Shot[] = [
  hookShot(),
  { name: "viral", a: VA, b: VB, dust: 0.25, draw: drawViral, lights: viralLights, amb: (_u, t) => (t < V_RU ? 0.1 : t < V_NE ? 0.34 : 0.3), cam: viralCam },
  { name: "police", a: PA, b: PB, dust: 0.45, draw: drawPolice, lights: policeLights, amb: (_u, t) => (t < P_AN ? 0.13 : t < P_BO ? 0.12 : 0.13), cam: policeCam },
  { name: "nobody", a: NA, b: NB, dust: 0.5, draw: drawNobody, lights: nobodyLights, amb: (_u, t) => (t < N_P2 ? 0.14 : t < N_TI ? 0.3 : 0.1), cam: nobodyCam },
  { name: "one", a: OA, b: OB, dust: 0.35, draw: drawOne, lights: oneLights, amb: (_u, t) => (t < O_RE ? 0.3 : 0.24), cam: oneCam },
];
/** hard cuts police->nobody, nobody->one (timeline dissolves sit at viral, police, found, crowd, question) */
export const SHOTS_A: Shot[] = chain(RAW_A, ["nobody", "one"]);
