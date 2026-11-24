// CHARACTER RIG v4 — side-view figure rig. Backwards-compatible successor of horror2/rig.ts:
// same SidePose fields, sideJoints()/sideFigure()/handAnchor()/drawGripFingers()/torchCone() signatures and Joints.local fields,
// so a cast file migrates by switching its import (see the notes at the bottom of this file).
// New: real hands (palm + 4 fingers + thumb, 3 phalanges each, per-finger curl, grip presets, clamped wrist, hand = 0.105 H),
// better skull + age variants (child/teen/adult/elder), hair styles + hats + tudung, blink/gaze/jaw, a foot-locked walk cycle
// with gait variants, postures (chair, cross-legged, knees-up, kneel, seiza, crouch, lie), size bible helpers, QA guides and
// clothing polygons in world coords. Deterministic, no filters; every finger is 2 strokes shared across the hand.
import { C2 } from "../horror1/paint";
import { drawTorch } from "../horror2/rig";
export { drawTorch, petromaks, coffeeGlass, kentongan } from "../horror2/rig";

export type P2 = [number, number];
const TAU = Math.PI * 2, PI = Math.PI;
const rot = (a: number): P2 => [Math.sin(a), Math.cos(a)]; // angle from straight down, + toward +x (facing side)
const angOf = (dx: number, dy: number) => Math.atan2(dx, dy);
const clampN = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const sst = (a: number, b: number, x: number) => { const t = clampN((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerp2 = (a: P2, b: P2, t: number): P2 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const add = (a: P2, b: P2, k = 1): P2 => [a[0] + b[0] * k, a[1] + b[1] * k];
const sub = (a: P2, b: P2): P2 => [a[0] - b[0], a[1] - b[1]];
const dot = (a: P2, b: P2) => a[0] * b[0] + a[1] * b[1];
const unit = (v: P2): P2 => { const L = Math.hypot(v[0], v[1]) || 1; return [v[0] / L, v[1] / L]; };
/** canvas rotation of a vector by th (+ = clockwise on screen) */
const Rv = (v: P2, th: number): P2 => { const c = Math.cos(th), s = Math.sin(th); return [v[0] * c - v[1] * s, v[0] * s + v[1] * c]; };
const wrapA = (a: number) => a - TAU * Math.round(a / TAU);
const frac = (v: number) => v - Math.floor(v);
const hsh = (n: number) => frac(Math.sin(n * 127.1 + 311.7) * 43758.5453);
/** smooth deterministic noise in [-1,1] */
const sn = (t: number, s: number) => 0.55 * Math.sin(t * 0.83 + s * 1.7) + 0.3 * Math.sin(t * 1.37 + s * 4.1) + 0.15 * Math.sin(t * 2.21 + s * 7.3);

// =====================================================================================================================  TYPES
export type Age = "child" | "teen" | "adult" | "elder";
export type HairStyle = "none" | "short" | "crop" | "longTied" | "balding" | "kopiah" | "peci" | "cap" | "tudung" | "helmet";
export type Look = {
  peci?: boolean; hair?: boolean; sarung?: boolean; belly?: number; jacket?: boolean; thin?: boolean; // v3 fields
  age?: Age; hairStyle?: HairStyle; fem?: boolean;
  line?: string;      // carved detail colour (eye, brow, ear, nostril, mouth, hair strands). Undefined = pure silhouette.
  hairFill?: string;  // hair / hat colour (default = body fill)
};
export const LOOKS: Record<string, Look> = {
  aku: { jacket: true, hair: true }, darto: { peci: true, sarung: true, belly: 0.012 }, yanto: { peci: true, jacket: true }, udin: { hair: true, thin: true },
};
export type Grip = "open" | "relaxed" | "fist" | "point" | "torch" | "phone" | "bottle" | "rope" | "wave" | "beckon" | "pray" | "ear" | "cupMouth" | "glass" | "beater" | "cig";
export const GRIPS: Grip[] = ["open", "relaxed", "fist", "point", "torch", "phone", "bottle", "rope", "wave", "beckon", "pray", "ear", "cupMouth", "glass", "beater", "cig"];
export type Gait = "walk" | "run" | "tiptoe" | "stagger" | "limp";
export type Posture = "stand" | "chair" | "cross" | "kneesUp" | "kneel" | "seiza" | "crouch" | "lie";
export type SidePose = {
  dir?: 1 | -1;              // facing +x (1) or -x (-1)
  walk?: number;             // gait phase (rad, 2π = one full stride cycle); undefined = not walking
  sit?: number;              // chair: seat height above the feet line in px (implies posture "chair")
  lean?: number;             // extra torso lean forward (rad)
  head?: number;             // head pitch (+ = look down)
  armF?: [number, number];   // far arm: [shoulder angle from down, elbow bend] (hand dir = s - e; natural flex = negative e)
  armB?: [number, number];   // near arm
  torch?: "F" | "B"; torchOn?: number; // which hand holds a torch; lens glow (also the phone screen glow)
  breath?: number;           // breath phase override (rad)
  jaw?: number;              // 0..1 mouth open (speech)
  reachF?: P2; reachB?: P2;  // WORLD point the wrist reaches (two-bone IK, overrides armF/armB and grip auto-poses)
  gripF?: Grip; gripB?: Grip;
  idle?: { t: number; seed: number; amount?: number }; // micro-life: glances, weight shift, breathing, blinks, finger settle
  look?: number;             // extra head pitch target (rad)
  stride?: number;           // stride scale (default 1)
  // ---- v4
  age?: Age;                 // proportions (also taken from Look.age)
  gait?: Gait;               // used while walk is set: walk | run | tiptoe | stagger | limp (near leg hurt)
  posture?: Posture;         // stand | chair | cross | kneesUp | kneel | seiza | crouch | lie
  eye?: number;              // 0 open .. 1 closed (overrides blink when larger)
  gaze?: number;             // pupil shift -1 (down) .. 1 (up)
  gt?: number;               // gesture clock in s (wave / beckon); default idle.t
  roll?: number;             // whole-body rotation about the floor point (falls); "lie" sets its own
  holdAngF?: number; holdAngB?: number; // held object axis (angle from down) for bottle/phone
  curlF?: number; curlB?: number;       // override finger curl 0..1 for open/relaxed hands
  drawHeld?: boolean;        // draw phone/bottle objects (default true; torch is always drawn)
};

// =====================================================================================================================  PROPORTIONS + SIZE BIBLE
type Raw = { hh: number; ank: number; T: number; S: number; tor: number; nk: number; UA: number; FA: number; hand: number; wd: number; stoop: number; kid: number; old: number };
const RAW: Record<Age, Raw> = { // fractions of standing height H (before normalisation so the crown lands exactly on H)
  child: { hh: 0.19, ank: 0.034, T: 0.2, S: 0.19, tor: 0.25, nk: 0.03, UA: 0.145, FA: 0.12, hand: 0.098, wd: 1.0, stoop: 0, kid: 1, old: 0 },
  teen: { hh: 0.14, ank: 0.037, T: 0.25, S: 0.25, tor: 0.27, nk: 0.046, UA: 0.17, FA: 0.148, hand: 0.104, wd: 0.92, stoop: 0, kid: 0.35, old: 0 },
  adult: { hh: 0.13, ank: 0.038, T: 0.245, S: 0.245, tor: 0.285, nk: 0.045, UA: 0.17, FA: 0.15, hand: 0.105, wd: 1, stoop: 0, kid: 0, old: 0 },
  elder: { hh: 0.132, ank: 0.038, T: 0.243, S: 0.243, tor: 0.28, nk: 0.042, UA: 0.168, FA: 0.148, hand: 0.105, wd: 0.94, stoop: 1, kid: 0, old: 1 },
};
export type Props = Raw & { age: Age; HS: number; nb: number };
const HEAD_U = 1.115;  // head height (crown→chin) in head units
const NB = 0.016;      // neck base above the shoulder joint (×H)
const PROPS: Partial<Record<Age, Props>> = {};
export function ageProps(age: Age = "adult"): Props {
  const hit = PROPS[age]; if (hit) return hit;
  const r = RAW[age], HS = r.hh / HEAD_U, crown = 1.13 * HS, body = r.ank + (r.T + r.S) * 0.994 + r.tor + NB + r.nk, k = (1 - crown) / body;
  const P: Props = { ...r, age, HS, ank: r.ank * k, T: r.T * k, S: r.S * k, tor: r.tor * k, nk: r.nk * k, UA: r.UA * k, FA: r.FA * k, nb: NB * k };
  PROPS[age] = P; return P;
}
export const FRAME_H = 1920;
/** standing height of each age relative to an adult in the same shot */
export const AGE_SCALE: Record<Age, number> = { child: 0.66, teen: 0.94, adult: 1, elder: 0.95 };
export type Shot = "wide" | "medium" | "full" | "close";
/** SIZE BIBLE: standing height in px. adult wide = 0.35 H, medium = 0.6 H, full = 0.8 H; close = head 0.45 of the frame. */
export function sizeFor(age: Age = "adult", shot: Shot = "wide", frameH = FRAME_H) {
  if (shot === "close") return Math.round((0.45 * frameH) / RAW[age].hh);
  const k = shot === "wide" ? 0.35 : shot === "medium" ? 0.6 : 0.8;
  return Math.round(frameH * k * AGE_SCALE[age]);
}

// =====================================================================================================================  HANDS
type HandSpec = { curl: number[]; fan: number; th: [number, number, number]; pref: P2; wrap?: boolean; bend?: number };
const WRAP: HandSpec = { wrap: true, curl: [1, 1, 1, 1], fan: 0, th: [0.45, 0.1, 0.3], pref: [0.8, 0.6] };
const HAND: Record<Grip, HandSpec> = {
  open: { curl: [0.06, 0.08, 0.11, 0.16], fan: 1.0, th: [0.62, 0.05, 0.05], pref: [0.8, 0.6] },
  relaxed: { curl: [0.3, 0.37, 0.44, 0.52], fan: 0.35, th: [0.42, 0.12, 0.12], pref: [0.8, 0.6], bend: 0.1 },
  fist: { curl: [1, 1, 1, 1], fan: 0, th: [0.7, 0.45, 0.55], pref: [0.8, 0.6] },
  point: { curl: [0.0, 1, 1, 1], fan: 0, th: [0.7, 0.45, 0.55], pref: [0.8, 0.6] },
  wave: { curl: [0.03, 0.04, 0.06, 0.09], fan: 1.15, th: [0.7, 0.05, 0], pref: [1, 0.1] },
  beckon: { curl: [0.1, 0.1, 0.12, 0.14], fan: 0.3, th: [0.5, 0.15, 0.1], pref: [-0.55, -0.85] },
  pray: { curl: [0.03, 0.03, 0.04, 0.06], fan: 0, th: [0.25, 0.04, 0.0], pref: [-1, 0] },
  ear: { curl: [0.14, 0.16, 0.19, 0.24], fan: 0.4, th: [0.55, 0.1, 0.05], pref: [1, 0] },
  cupMouth: { curl: [0.36, 0.4, 0.45, 0.5], fan: 0.1, th: [0.45, 0.2, 0.1], pref: [-1, 0] },
  cig: { curl: [0.12, 0.16, 0.85, 0.92], fan: 0.35, th: [0.45, 0.25, 0.2], pref: [0.6, -0.8] },
  torch: WRAP, phone: WRAP, bottle: WRAP, rope: WRAP, glass: WRAP, beater: WRAP,
};
// finger table in hand units (hand length = 1): knuckle base X, Y (palm side = -Y), phalanx lengths, fan angle
// the hand is seen at 3/4 (palm width visible): curl rotates a finger partly toward the viewer, so only KAP of it shows in plane.
const FING: number[][] = [[0.44, -0.112, 0.215, 0.135, 0.11, -0.1], [0.47, -0.04, 0.235, 0.15, 0.115, 0], [0.455, 0.032, 0.22, 0.14, 0.11, 0.08], [0.42, 0.1, 0.17, 0.11, 0.095, 0.17]];
const PALM: P2[] = [[-0.03, 0.124], [0.18, 0.15], [0.4, 0.148], [0.48, 0.085], [0.5, -0.06], [0.45, -0.15], [0.28, -0.17], [0.13, -0.2], [-0.03, -0.124]];
const KAP = 0.62;
const BENDS = [1.45, 1.7, 1.15];
/** smooth closed outline through point midpoints */
function spath(c: C2, pts: P2[]) {
  const n = pts.length; c.beginPath();
  const m0 = lerp2(pts[0], pts[1], 0.5); c.moveTo(m0[0], m0[1]);
  for (let i = 1; i <= n; i++) { const q = pts[i % n], e = lerp2(q, pts[(i + 1) % n], 0.5); c.quadraticCurveTo(q[0], q[1], e[0], e[1]); }
  c.closePath();
}
/** open/curled hand: wrist wr, hand direction h (angle from down), palm normal n (fingers curl toward n), hand length hl px */
function handShape(c: C2, wr: P2, h: number, n: P2, hl: number, curl: number[], fan: number, th: number[], rim = 0) {
  const ex = rot(h), ey: P2 = [-n[0], -n[1]];
  const M = (X: number, Y: number): P2 => [wr[0] + (ex[0] * X + ey[0] * Y) * hl, wr[1] + (ex[1] * X + ey[1] * Y) * hl];
  const fillOrRim = () => { if (rim) { c.lineWidth = rim; c.stroke(); } else c.fill(); };
  spath(c, PALM.map((q) => M(q[0], q[1]))); fillOrRim();
  const ch: P2[][] = [];
  for (let k = 0; k < 4; k++) {
    const f = FING[k], cu = clampN(curl[k], 0, 1.05), ph = f[5] * fan * (1 - 0.7 * cu), cp = Math.cos(ph), sp = Math.sin(ph); let X = f[0], Y = f[1], a = 0;
    const pts: P2[] = [M(X, Y)];
    for (let j = 0; j < 3; j++) { a += cu * BENDS[j]; const dx = Math.cos(a), dy = -KAP * Math.sin(a); X += (dx * cp - dy * sp) * f[2 + j]; Y += (dx * sp + dy * cp) * f[2 + j]; pts.push(M(X, Y)); }
    ch.push(pts);
  }
  let any = false; c.beginPath();
  for (let k = 0; k < 4; k++) if (curl[k] > 0.45) { const q = ch[k]; any = true; c.moveTo(q[0][0], q[0][1]); for (let j = 1; j < 4; j++) c.lineTo(q[j][0], q[j][1]); c.closePath(); }
  if (any) fillOrRim();
  if (!rim) c.strokeStyle = c.fillStyle; c.lineCap = "round"; c.lineJoin = "round";
  c.lineWidth = 0.084 * hl + rim; c.beginPath(); for (const q of ch) { c.moveTo(q[0][0], q[0][1]); c.lineTo(q[1][0], q[1][1]); c.lineTo(q[2][0], q[2][1]); } c.stroke();
  c.lineWidth = 0.07 * hl + rim; c.beginPath(); for (const q of ch) { c.moveTo(q[2][0], q[2][1]); c.lineTo(q[3][0], q[3][1]); } c.stroke();
  let X = 0.12, Y = -0.13, a = th[0]; const tp: P2[] = [M(X, Y)]; const TL = [0.17, 0.15, 0.12];
  for (let j = 0; j < 3; j++) { if (j) a -= th[j]; X += Math.cos(a) * TL[j]; Y -= Math.sin(a) * TL[j]; tp.push(M(X, Y)); }
  c.lineWidth = 0.1 * hl + rim; c.beginPath(); c.moveTo(tp[0][0], tp[0][1]); c.lineTo(tp[1][0], tp[1][1]); c.lineTo(tp[2][0], tp[2][1]); c.stroke();
  c.lineWidth = 0.084 * hl + rim; c.beginPath(); c.moveTo(tp[2][0], tp[2][1]); c.lineTo(tp[3][0], tp[3][1]); c.stroke();
  return { index: ch[0][3], mid: ch[1][3], thumb: tp[3] };
}
type WrapG = { oc: P2; A: P2; N: P2; r: number; len: number };
/** wrapping grip, back part: palm bridge + knuckle ridge (drawn BEHIND the held object) */
function wrapBack(c: C2, wr: P2, hl: number, w: WrapG) {
  limb(c, wr, w.oc, 0.125 * hl, 0.15 * hl);
  const rg = add(w.oc, w.N, w.r + 0.05 * hl); limb(c, add(rg, w.A, -0.17 * hl), add(rg, w.A, 0.17 * hl), 0.075 * hl, 0.07 * hl);
}
/** wrapping grip, front part: 4 finger bands across the object + thumb (drawn IN FRONT of the held object) */
function wrapFront(c: C2, hl: number, w: WrapG) {
  c.strokeStyle = c.fillStyle; c.lineCap = "round";
  c.lineWidth = 0.088 * hl; c.beginPath();
  for (let k = 0; k < 4; k++) {
    const s = (k - 1.5) * 0.098 * hl * (k === 3 ? 0.96 : 1), q = add(w.oc, w.A, s), p0 = add(q, w.N, w.r + 0.045 * hl), p1 = add(q, w.N, -(w.r + 0.03 * hl) + (k === 3 ? 0.012 * hl : 0));
    const m = add(lerp2(p0, p1, 0.5), w.A, 0.012 * hl); c.moveTo(p0[0], p0[1]); c.quadraticCurveTo(m[0], m[1], p1[0], p1[1]);
  }
  c.stroke();
  const t0 = add(add(w.oc, w.N, w.r + 0.07 * hl), w.A, -0.2 * hl), t1 = add(add(w.oc, w.N, w.r * 0.45 + 0.02 * hl), w.A, 0.17 * hl);
  c.lineWidth = 0.095 * hl; c.beginPath(); c.moveTo(t0[0], t0[1]); c.quadraticCurveTo(lerp2(t0, t1, 0.5)[0] + w.N[0] * 0.03 * hl, lerp2(t0, t1, 0.5)[1] + w.N[1] * 0.03 * hl, t1[0], t1[1]); c.stroke();
}
/** tapered limb with a muscle bulge (bm extra half-width at t, bs = bias toward the +normal side), round joint caps. One path. */
function limb(c: C2, a: P2, b: P2, w0: number, w1: number, bm = 0, bs = 0, t = 0.45, rim = 0) {
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1e-6, nx = -dy / L, ny = dx / L, an = Math.atan2(dy, dx);
  const wm = lerp(w0, w1, t), cl = 2 * (wm + bm * (1 + bs)) - (w0 + w1) / 2, cr = 2 * (wm + bm * (1 - bs)) - (w0 + w1) / 2, mx = a[0] + dx * 0.5, my = a[1] + dy * 0.5;
  c.beginPath(); c.moveTo(a[0] + nx * w0, a[1] + ny * w0);
  c.quadraticCurveTo(mx + nx * cl, my + ny * cl, b[0] + nx * w1, b[1] + ny * w1);
  c.arc(b[0], b[1], w1, an + PI / 2, an - PI / 2, true);
  c.quadraticCurveTo(mx - nx * cr, my - ny * cr, a[0] - nx * w0, a[1] - ny * w0);
  c.arc(a[0], a[1], w0, an - PI / 2, an + PI / 2, true); c.closePath(); if (rim) { c.lineWidth = rim; c.stroke(); } else c.fill();
}
const OBJ_R: Partial<Record<Grip, number>> = { torch: 0.0132, rope: 0.0075, bottle: 0.021, glass: 0.024, phone: 0.0045, beater: 0.008 };

// =====================================================================================================================  GAIT
type LegG = { duty: number; lift: number; heelA: number; toeA: number; tip: number };
type GaitS = { Ls: number; F: LegG; B: LegG; nom: number; lean: number; armA: number; elb: number; head: number };
const LW: LegG = { duty: 0.6, lift: 0.05, heelA: 0.32, toeA: 0.9, tip: 0 };
export const GAITS: Record<Gait, GaitS> = {
  walk: { Ls: 1.4, F: LW, B: LW, nom: 0.975, lean: 0.05, armA: 0.3, elb: 0.22, head: 0 },
  run: { Ls: 2.6, F: { duty: 0.36, lift: 0.15, heelA: 0.12, toeA: 1.0, tip: 0 }, B: { duty: 0.36, lift: 0.15, heelA: 0.12, toeA: 1.0, tip: 0 }, nom: 0.94, lean: 0.2, armA: 0.62, elb: 1.45, head: -0.1 },
  tiptoe: { Ls: 0.75, F: { duty: 0.66, lift: 0.06, heelA: 0, toeA: 0, tip: 0.6 }, B: { duty: 0.66, lift: 0.06, heelA: 0, toeA: 0, tip: 0.6 }, nom: 0.94, lean: 0.12, armA: 0.08, elb: 1.3, head: 0.05 },
  stagger: { Ls: 0.65, F: { duty: 0.68, lift: 0.022, heelA: 0.1, toeA: 0.45, tip: 0 }, B: { duty: 0.68, lift: 0.022, heelA: 0.1, toeA: 0.45, tip: 0 }, nom: 0.955, lean: 0.24, armA: 0.1, elb: 0.1, head: 0.22 },
  limp: { Ls: 1.0, F: { duty: 0.7, lift: 0.05, heelA: 0.25, toeA: 0.8, tip: 0 }, B: { duty: 0.52, lift: 0.022, heelA: 0.05, toeA: 0.3, tip: 0 }, nom: 0.97, lean: 0.1, armA: 0.22, elb: 0.25, head: 0.08 },
};
const HEEL = -0.03, BALL = 0.072;
function footAt(fx: number, ft: number, piv: "heel" | "ball", ank: number, u: number) {
  const pv: P2 = [fx + (piv === "heel" ? HEEL : BALL) * u, 0], a = add(pv, Rv([fx - pv[0], -ank], -ft));
  return { a, ft };
}
function legGait(q: number, L: LegG, Ls: number, u: number, ank: number, run: number, Lg: number) {
  const half = Ls * L.duty * 0.5;
  if (q < L.duty) {
    const s = q / L.duty, fx = half - Ls * q; let ft = 0, piv: "heel" | "ball" = "heel";
    if (L.tip) { ft = -L.tip; piv = "ball"; }
    else if (s < 0.16) ft = L.heelA * (1 - sst(0, 1, s / 0.16));
    else if (s > 0.5) { ft = -L.toeA * Math.pow((s - 0.5) / 0.5, 1.6); piv = "ball"; }
    return { ...footAt(fx, ft, piv, ank, u), contact: true, s, fx };
  }
  const s = (q - L.duty) / (1 - L.duty);
  const A = footAt(-half, L.tip ? -L.tip : -L.toeA, "ball", ank, u), B = footAt(half, L.tip ? -L.tip : L.heelA, L.tip ? "ball" : "heel", ank, u);
  const e = s - Math.sin(TAU * s) / TAU, bump = (Math.sin(PI * s) * (1 - s)) / 0.58; // toe clearance peaks early in the swing
  const a: P2 = [lerp(A.a[0], B.a[0], e) - run * 0.35 * Lg * Math.sin(PI * s) * (1 - s), lerp(A.a[1], B.a[1], s) - L.lift * u * bump];
  return { a, ft: lerp(A.ft, B.ft, sst(0.12, 0.95, s)) - run * 0.6 * Math.sin(PI * s), contact: false, s, fx: a[0] };
}
/** stride length (px per 2π of walk phase) */
export function strideLength(H: number, o: { gait?: Gait; stride?: number; age?: Age } = {}) {
  const P = ageProps(o.age ?? "adult"); return GAITS[o.gait ?? "walk"].Ls * (P.T + P.S) * H * (o.stride ?? 1) * (P.stoop ? 0.82 : 1);
}
/** distance the hip has travelled at walk phase `phase` (rad). Place the walker at x0 + dir*walkDistance → feet never slide. */
export function walkDistance(phase: number, H: number, o: { gait?: Gait; stride?: number; age?: Age } = {}) { return (strideLength(H, o) * phase) / TAU; }
/** FOOT LOCK: for each leg, whether it is on the ground and the ground x (along the walk, from the walk start) of its flat footprint
 *  (ankle x; heel at -0.03H, toe at +0.108H). `ground` is constant during the whole stance. `stance` = the leg carrying the weight. */
export function footPlant(phase: number, H: number, o: { gait?: Gait; stride?: number; age?: Age } = {}) {
  const G = GAITS[o.gait ?? "walk"], Ls = strideLength(H, o), Phi = phase / TAU;
  const one = (q: number, L: LegG) => ({ contact: q < L.duty, x: Ls * L.duty * 0.5 - Ls * Math.min(q, L.duty), ground: Ls * Phi + Ls * L.duty * 0.5 - Ls * q, s: q / L.duty });
  const F = one(frac(Phi), G.F), B = one(frac(Phi + 0.5), G.B);
  const stance: "F" | "B" = F.contact && (!B.contact || Math.abs(F.s - 0.5) < Math.abs(B.s - 0.5)) ? "F" : "B";
  return { F, B, stance, x: stance === "F" ? F.x : B.x, ground: stance === "F" ? F.ground : B.ground };
}

// =====================================================================================================================  IK
/** arm IK (local, facing +x): elbow chosen below/behind the shoulder→wrist line (v3 rule) */
function ikArm(sh: P2, target: P2, UA: number, FA: number) {
  let dx = target[0] - sh[0], dy = target[1] - sh[1]; let D = Math.hypot(dx, dy) || 1e-6;
  const maxD = (UA + FA) * 0.999, minD = Math.abs(UA - FA) + 1e-3;
  if (D > maxD) { dx *= maxD / D; dy *= maxD / D; D = maxD; }
  if (D < minD) { dx *= minD / D; dy *= minD / D; D = minD; }
  const base = angOf(dx, dy), a = Math.acos(clampN((UA * UA + D * D - FA * FA) / (2 * UA * D), -1, 1));
  const cand = [base + a, base - a].map((s) => ({ s, el: [sh[0] + rot(s)[0] * UA, sh[1] + rot(s)[1] * UA] as P2 }));
  const below = (e: P2) => e[1] - (sh[1] + (dy * ((e[0] - sh[0]) * dx + (e[1] - sh[1]) * dy)) / (D * D));
  cand.sort((p, q) => below(q.el) - below(p.el) || p.el[0] - q.el[0]);
  const { s, el } = cand[0]; const ha: P2 = [sh[0] + dx, sh[1] + dy];
  return { el, ha, s, f: angOf(ha[0] - el[0], ha[1] - el[1]) };
}
/** leg IK: knee on the `pole` side of the hip→ankle line */
function ikLeg(h: P2, tgt: P2, T: number, S: number, pole: P2) {
  let dx = tgt[0] - h[0], dy = tgt[1] - h[1]; let D = Math.hypot(dx, dy) || 1e-6; const mx = (T + S) * 0.9995, mn = Math.abs(T - S) + 1e-3;
  if (D > mx) { dx *= mx / D; dy *= mx / D; D = mx; } if (D < mn) { dx *= mn / D; dy *= mn / D; D = mn; }
  const base = angOf(dx, dy), a = Math.acos(clampN((T * T + D * D - S * S) / (2 * T * D), -1, 1));
  const k1 = add(h, rot(base + a), T), k2 = add(h, rot(base - a), T), mid: P2 = [h[0] + dx / 2, h[1] + dy / 2];
  return { k: dot(sub(k1, mid), pole) >= dot(sub(k2, mid), pole) ? k1 : k2, a: [h[0] + dx, h[1] + dy] as P2 };
}
/** deterministic blink 0..1 (~every 3.6 s, 0.18 s long) */
export function blinkAt(t: number, seed: number) {
  const per = 3.6, o = seed * 1.7, k = Math.floor((t + o) / per), t0 = k * per - o + 0.4 + hsh(k + seed * 3.1) * 2.4, dt = t - t0;
  return dt > 0 && dt < 0.18 ? Math.sin((PI * dt) / 0.18) : 0;
}

// =====================================================================================================================  JOINTS
type ArmL = { sh: P2; el: P2; ha: P2; s: number; f: number; h: number; n: P2; grip: Grip; curl: number[]; fan: number; th: number[]; wrap: WrapG | null; tip: P2; hl: number };
type LegL = { k: P2; a: P2; th: number; kn: number; ft: number; h: P2; fs: number; contact: boolean };
/** forward kinematics + IK in WORLD coords. (x,y) = point on the floor under the hip. `look` (optional) supplies the age. */
export function sideJoints(x: number, y: number, H: number, p: SidePose = {}, look?: Look) {
  const d = p.dir ?? 1, u = H, age: Age = p.age ?? look?.age ?? "adult", P = ageProps(age);
  const T = P.T * u, S = P.S * u, UA = P.UA * u, FA = P.FA * u, ank = P.ank * u, Lg = T + S, hl = P.hand * u, HSp = P.HS * u;
  const posture: Posture = p.posture ?? (p.sit !== undefined ? "chair" : "stand");
  const walking = p.walk !== undefined && posture === "stand", G = GAITS[p.gait ?? "walk"], gaitK = p.gait ?? "walk";
  const am = p.idle ? (p.idle.amount ?? 1) : 0, it = p.idle?.t ?? 0, sd = p.idle?.seed ?? 0, gt = p.gt ?? it;
  const glance = am * (0.055 * sn(it * 1.6, sd) + 0.025 * Math.sin((it * TAU) / 4.2 + sd));
  const sway = am * 0.007 * u * sn(it * 0.9, sd + 3) * (posture === "lie" ? 0 : 1);
  const breathPh = p.breath ?? (p.idle ? (it * TAU) / 3.6 + sd : undefined);
  const brs = breathPh !== undefined ? Math.sin(breathPh) : 0, br = 0.0045 * u * brs;
  const settle = am * 0.08 * sn(it * 1.2, sd + 9), stoop = P.stoop;
  const lie = posture === "lie", roll = lie ? -PI / 2 : p.roll ?? 0;
  const hipRest: P2 = [0, -(ank + Lg * 0.994)];
  const pvO: P2 = lie ? hipRest : [0, 0], pvN: P2 = lie ? [0, -0.074 * u * P.wd] : [0, 0];
  const Ti = (q: P2): P2 => (roll ? add(pvO, Rv(sub(q, pvN), -roll)) : q);
  const toL = (w: P2): P2 => Ti([(w[0] - x) * d, w[1] - y]);
  // ------------------------------------------------------------------ legs per posture
  let hip: P2 = [0, 0], aF: P2 = [0, 0], aB: P2 = [0, 0], ftF = 0, ftB = 0, kF: P2 | null = null, kB: P2 | null = null, fsF = 1, fsB = 1;
  let leanP = 0, pelP = 0, headP = 0, bob = 0, hoF: P2 = [0, 0], hoB: P2 = [0, 0], cF = true, cB = true, qF = 0;
  let pole: P2 = [1, -0.25];
  if (walking) {
    const Ls = strideLength(u, { gait: gaitK, stride: p.stride, age }), Phi = p.walk! / TAU, run = gaitK === "run" ? 1 : 0;
    qF = frac(Phi); const qB = frac(Phi + 0.5);
    const sF = legGait(qF, G.F, Ls, u, ank, run, Lg), sB = legGait(qB, G.B, Ls, u, ank, run, Lg);
    aF = sF.a; aB = sB.a; ftF = sF.ft; ftB = sB.ft; cF = sF.contact; cB = sB.contact;
    const pr = (s: typeof sF): P2 => [0.011 * u * clampN(s.a[0] / (Ls * 0.35), -1, 1), s.contact ? 0 : 0.007 * u * Math.sin(PI * s.s)]; // pelvis rotation + drop on the swing side
    hoF = pr(sF); hoB = pr(sB);
    const nom = ank + Lg * G.nom - stoop * 0.014 * u; let hy = nom;
    for (const [L, o] of [[sF, hoF], [sB, hoB]] as const) {
      const dx = L.a[0] - o[0], reach = Lg * 0.996, h2 = Math.sqrt(Math.max(0, reach * reach - dx * dx)) - L.a[1] + o[1];
      const w = L.contact ? 1 : sst(0.7, 1, L.s); hy = Math.min(hy, h2 + (1 - w) * 0.25 * u);
    }
    if (run && !cF && !cB) hy += 0.012 * u;
    if (gaitK === "limp" && cB) hy -= 0.02 * u * Math.sin(PI * sB.s);
    bob = nom - hy; hip = [0, -hy]; leanP = G.lean; headP = G.head;
    if (gaitK === "stagger") { leanP += 0.06 * Math.sin(Phi * PI + 0.7) + 0.03 * Math.sin(Phi * TAU * 1.3); headP += 0.08 * Math.sin(Phi * PI + 1.6); }
    if (gaitK === "limp") leanP += cB ? 0.06 * Math.sin(PI * sB.s) : 0;
  } else if (posture === "stand" || posture === "lie") {
    const wt = lie ? 0 : clampN(1.3 * sn(it * 0.45, sd + 11), -1, 1) * am; // + = weight on the far leg, near knee relaxes
    hip = lie ? hipRest : [sway, -(ank + Lg * 0.994) - stoop * 0.014 * u - Math.abs(wt) * 0.003 * u];
    const fF = footAt(0.024 * u, lie ? 0.06 : -0.12 * Math.max(0, -wt), "ball", ank, u), fB = footAt(-0.016 * u, lie ? 0.02 : -0.14 * Math.max(0, wt), "ball", ank, u);
    aF = fF.a; ftF = fF.ft; aB = fB.a; ftB = fB.ft;
  } else if (posture === "chair") {
    const seat = p.sit ?? 0.57 * Lg; hip = [sway * 0.3, -(seat + 0.04 * u)]; leanP = 0.07; pelP = -0.3; pole = [0.5, -1];
    for (const w of ["F", "B"] as const) {
      const off = w === "F" ? 0.035 * u : -0.02 * u, knee0 = add(hip, rot(PI / 2 - 0.06), T);
      if (-knee0[1] - ank <= S * 0.985) { const tg: P2 = [hip[0] + T * 0.96 + off, -ank]; if (w === "F") aF = tg; else aB = tg; }
      else { const dg = 0.12 + (w === "F" ? 0.08 : -0.05) + am * 0.05 * Math.sin(it * 1.1 + sd + (w === "F" ? 0 : 2)); const a = add(knee0, rot(dg), S); if (w === "F") { kF = knee0; aF = a; ftF = -0.35; } else { kB = knee0; aB = a; ftB = -0.4; } }
    }
  } else if (posture === "cross") {
    hip = [0, -0.074 * u]; leanP = 0.12; pelP = -0.28;
    kF = [0.42 * Lg, -0.05 * u]; aF = [0.1 * Lg, -0.03 * u]; ftF = 0.25; fsF = 0.55;
    kB = [0.45 * Lg, -0.06 * u]; aB = [0.25 * Lg, -0.027 * u]; ftB = 0.12; fsB = 0.6;
  } else if (posture === "kneesUp") {
    hip = [0, -0.07 * u]; leanP = 0.32; pelP = -0.4; pole = [0.3, -1]; aF = [0.64 * Lg, -ank]; aB = [0.58 * Lg, -ank];
  } else if (posture === "kneel") {
    const kr = 0.022 * u, tA = 0.1; hip = [0, -(kr + T * Math.cos(tA))]; leanP = 0.02;
    kF = add(hip, rot(tA), T); kB = add(add(hip, rot(tA - 0.06), T), [0, 0]); kB[1] = -kr; kF[1] = -kr;
    aF = add(kF, rot(-PI / 2 - 0.04), S); aB = add(kB, rot(-PI / 2 - 0.04), S); ftF = PI; ftB = PI;
  } else if (posture === "seiza") {
    const kr = 0.022 * u, hh = 0.135 * u; hip = [0, -hh]; leanP = 0.03; pelP = -0.1;
    const ta = Math.acos(clampN((hh - kr) / T, -1, 1)); kF = add(hip, rot(ta), T); kB = add(hip, rot(ta - 0.03), T);
    aF = add(kF, rot(-PI / 2 - 0.03), S); aB = add(kB, rot(-PI / 2 - 0.02), S); ftF = PI; ftB = PI;
  } else if (posture === "crouch") {
    hip = [-0.07 * u, -0.43 * Lg]; leanP = 0.5; pelP = 0.15; pole = [1, -0.6];
    aF = [0.07 * u, -ank]; const fb = footAt(0.02 * u, -0.22, "ball", ank, u); aB = fb.a; ftB = fb.ft;
  }
  const hipF = add(hip, hoF), hipB = add(hip, hoB);
  const solveLeg = (h: P2, a: P2, k: P2 | null) => { if (k) return { k, a }; return ikLeg(h, a, T, S, pole); };
  const lF = solveLeg(hipF, aF, kF), lB = solveLeg(hipB, aB, kB);
  // ------------------------------------------------------------------ torso / neck / head
  const lean = (p.lean ?? 0) + leanP + stoop * 0.13 + am * 0.012 * sn(it * 0.7, sd + 5);
  const pel = lean * 0.55 + pelP;
  const bobC = bob * 0.5;
  const sh: P2 = add(add(hip, Rv([0, -P.tor * u], lean)), [walking ? 0.006 * u * Math.sin(TAU * qF) : 0, -br - bobC * 0.6]);
  const nb = add(sh, Rv([-0.008 * u, -P.nb * u], lean));
  const nAng = lean * 1.2 + stoop * 0.32;
  const neck = add(add(nb, Rv([0, -P.nk * u], nAng)), [0, -bobC * 0.4 + br * 0.3]);
  const seated = posture !== "stand" && posture !== "lie";
  const headPitch = (p.head ?? 0) + (p.look ?? 0) + (p.gripB === "phone" && !p.reachB ? 0.22 : 0) + glance + lean * 0.3 - Math.max(0, lean - 0.25) * 0.9 - stoop * 0.34 + headP - (seated ? 0.05 : 0);
  const head = add(neck, Rv([0.08 * HSp, -0.5 * HSp], headPitch)); // ear = head-unit origin
  const hp = (hx: number, hy: number): P2 => add(head, Rv([hx * HSp, hy * HSp], headPitch));
  const tp = (tx: number, ty: number): P2 => add(sh, Rv([tx * u, ty * u], lean));
  // ------------------------------------------------------------------ arms
  const LEGS = { F: { h: hipF, ...lF }, B: { h: hipB, ...lB } };
  const armFor = (w: "F" | "B"): ArmL => {
    const g: Grip = (w === "F" ? p.gripF : p.gripB) ?? (p.torch === w ? "torch" : "relaxed");
    const spec = HAND[g], reach = w === "F" ? p.reachF : p.reachB, ex = w === "F" ? p.armF : p.armB;
    let wt: P2 | null = null, hd: number | null = null, fkA: [number, number] | null = null, fore: [number, number] = [1, 1], lim = 0.7;
    const fromPalm = (P0: P2, a: number) => { hd = a; wt = add(P0, rot(a), -0.42 * hl); };
    const leg = LEGS[w], wave = Math.sin((TAU * gt) / 0.9);
    if (reach) wt = toL(reach);
    else if (ex) fkA = ex;
    else if (g === "ear") { fromPalm(w === "B" ? hp(-0.02, 0.02) : hp(-0.01, 0.03), PI + 0.06 + headPitch); fore = [0.66, 0.9]; lim = 1.3; } // elbows out to the side: upper arm foreshortened
    else if (g === "cupMouth") { wt = w === "B" ? hp(0.34, 0.56) : hp(0.42, 0.6); hd = PI - 0.85 + headPitch; fore = [0.6, 0.85]; lim = 1.3; }
    else if (g === "pray") { wt = add(tp(0.09, 0.13), [w === "F" ? 0.004 * u : 0, 0]); hd = PI - 0.3 + lean; fore = [0.85, 0.9]; lim = 1.3; }
    else if (g === "phone" && w === "B") { const pc = hp(1.45, 0.78); hd = PI + 0.12; wt = add(add(pc, rot(hd), -0.022 * u), rot(hd), -0.43 * hl); lim = 1.2; }
    else if (g === "wave") { const s0 = 2.3, f0 = PI - 0.12 + 0.3 * wave; fkA = [s0, s0 - f0]; hd = f0 + 0.18 * Math.sin((TAU * gt) / 0.9 - 0.9); }
    else if (g === "beckon") { fkA = [0.5, 0.5 - 1.85]; hd = 1.85 + 0.35; }
    else if (g === "rope") wt = w === "B" ? tp(0.17, 0.2) : tp(0.31, 0.16);
    else if (seated || lie) {
      if (posture === "chair" || posture === "kneel" || posture === "seiza") {
        const q = lerp2(leg.h, leg.k, w === "F" ? 0.64 : 0.5), dir = unit(sub(leg.k, leg.h)), up: P2 = dir[0] > 0 ? [dir[1], -dir[0]] : [-dir[1], dir[0]];
        wt = add(add(q, up, 0.045 * u), dir, -0.035 * u); hd = angOf(dir[0], dir[1]) + 0.3;
      } else if (posture === "cross") { wt = add(leg.k, [-0.075 * u, -0.04 * u]); hd = 0.95; }
      else if (posture === "kneesUp") { wt = add(leg.k, [w === "F" ? 0.045 * u : 0.035 * u, 0.06 * u]); hd = 0.25; }
      else if (posture === "crouch") { wt = add(leg.k, [0.07 * u, 0.03 * u]); hd = 0.15; }
    } else if (walking) {
      const sw = (w === "F" ? -1 : 1) * G.armA * (p.stride ?? 1) * Math.cos(TAU * (qF - 0.06));
      if (gaitK === "tiptoe") fkA = [0.32 + 0.05 * sw, -(G.elb + 0.1 * Math.sin(TAU * qF))];
      else fkA = [sw, -(G.elb + 0.55 * Math.max(0, sw))];
    }
    if (!wt && !fkA) fkA = [(w === "F" ? 0.1 : 0.05) + settle * 0.3 - stoop * 0.05, -0.18 - settle * 0.5 - stoop * 0.25];
    // solve with a shrug once the shoulder angle is known
    const solve = (s0: P2) => {
      if (wt) return ikArm(s0, wt, UA * fore[0], FA * fore[1]);
      const [s, e] = fkA!; const el = add(s0, rot(s), UA * fore[0]); const f = s - e; return { el, ha: add(el, rot(f), FA * fore[1]), s, f };
    };
    let A = solve(sh); const shA = add(sh, [0, -0.014 * u * Math.max(0, -Math.cos(A.s))]); A = solve(shA);
    const f = A.f; let h0 = hd ?? f;
    const nA0: P2 = [Math.cos(h0), -Math.sin(h0)];
    let pref = spec.pref; if (g === "cupMouth" && w === "F") pref = [0.2, -1];
    const restLie = lie && !reach && !ex && !(w === "F" ? p.gripF : p.gripB); if (restLie) pref = [-1, 0.2]; // lying: palms toward the floor
    const nSide0 = dot(nA0, pref) >= 0 ? 1 : -1;
    if (hd === null && spec.bend) h0 = f + spec.bend * nSide0 + settle * 0.4;
    const h = f + clampN(wrapA(h0 - f), -lim, lim);
    const nA: P2 = [Math.cos(h), -Math.sin(h)], n: P2 = dot(nA, pref) >= 0 ? nA : [-nA[0], -nA[1]];
    let curl = spec.curl.slice();
    const cOv = w === "F" ? p.curlF : p.curlB; if (cOv !== undefined && !spec.wrap) curl = curl.map((v, i) => clampN(cOv + i * 0.06, 0, 1));
    if (g === "beckon") { const cyc = frac(gt / 1.2); curl = curl.map((_, i) => { const cc = frac(cyc - i * 0.04); return 0.08 + 0.82 * sst(0, 0.38, cc) * (1 - sst(0.5, 0.92, cc)); }); }
    if (g === "relaxed" || g === "open") curl = curl.map((v, i) => clampN(v + settle * (0.4 + i * 0.1), 0, 1));
    if (restLie) curl = curl.map((v) => v * 0.45);
    let wrap: WrapG | null = null;
    if (spec.wrap) {
      const oc = g === "glass" ? add(A.ha, add(rot(f), [0, -0.06]), 0.068 * u) : add(A.ha, rot(h), 0.43 * hl);
      const hold = w === "F" ? p.holdAngF : p.holdAngB;
      let ax = h;
      if (g === "glass") ax = PI;
      else if (g === "beater") ax = f + 1.15;
      else if (g === "bottle") ax = hold ?? lerp(PI, f + PI, sst(0.3, 0.8, Math.cos(f)));
      else if (g === "phone") ax = hold ?? h;
      const Av = rot(ax), N0: P2 = [Av[1], -Av[0]], v = sub(A.ha, oc);
      let N: P2 = Math.abs(dot(N0, v)) > 0.25 * Math.hypot(v[0], v[1]) ? (dot(N0, v) > 0 ? N0 : [-N0[0], -N0[1]]) : dot(N0, n) < 0 ? N0 : [-N0[0], -N0[1]];
      if (g === "phone") N = N0[0] >= 0 ? N0 : [-N0[0], -N0[1]];
      const r = (OBJ_R[g] ?? 0.01) * u, len = g === "torch" ? 0.12 * u : g === "bottle" ? 0.14 * u : g === "phone" ? 0.088 * u : g === "beater" ? 0.15 * u : 0.06 * u;
      wrap = { oc, A: Av, N, r, len };
    }
    const tip = add(A.ha, rot(h), hl);
    return { sh: shA, el: A.el, ha: A.ha, s: A.s, f, h, n, grip: g, curl, fan: spec.fan, th: spec.th, wrap, tip, hl };
  };
  const AF = armFor("F"), AB = armFor("B");
  if (AF.grip === "rope" && AB.grip === "rope" && AF.wrap && AB.wrap) { const A = unit(sub(AF.wrap.oc, AB.wrap.oc)); for (const W of [AF.wrap, AB.wrap]) { W.A = A; const N0: P2 = [A[1], -A[0]]; W.N = N0[1] < 0 ? N0 : [-N0[0], -N0[1]]; } }
  // ------------------------------------------------------------------ held-object anchors (v3 contract)
  const tl = 0.12 * u;
  const anchor = (A: ArmL) => {
    const g = A.grip, hx = rot(A.h), palm = add(A.ha, hx, 0.045 * u);
    if (A.wrap) { const ax = angOf(A.wrap.A[0], A.wrap.A[1]); return { c: A.wrap.oc, axis: g === "glass" ? PI : ax, tip: g === "glass" ? palm : add(A.wrap.oc, A.wrap.A, A.wrap.len * 0.5) }; }
    if (g === "cig") { const tp2 = add(palm, hx, 0.05 * u), ax = A.h + PI / 2; return { c: tp2, axis: ax, tip: add(tp2, rot(ax), 0.05 * u) }; }
    if (g === "point") return { c: palm, axis: A.h, tip: A.tip };
    return { c: palm, axis: A.h, tip: A.tip };
  };
  const anF = anchor(AF), anB = anchor(AB);
  const TA = AF.grip === "torch" ? AF : AB.grip === "torch" ? AB : null;
  const lensL: P2 | null = TA ? add(TA.ha, rot(TA.h), 0.045 * u + 0.5 * tl) : null;
  const crown = hp(-0.02, -0.64), chin = hp(0.43, 0.49);
  // ------------------------------------------------------------------ roll (lie / fall) + world mapping
  const Tf = (q: P2): P2 => (roll ? add(pvN, Rv(sub(q, pvO), roll)) : q);
  const Ta = (a: number) => a - roll;              // angle-from-down
  const Tv = (v: P2): P2 => (roll ? Rv(v, roll) : v);
  const legOut = (L: { k: P2; a: P2 }, h: P2, ft: number, fs: number, contact: boolean): LegL => {
    const k = Tf(L.k), a = Tf(L.a), hh = Tf(h), th = angOf(k[0] - hh[0], k[1] - hh[1]);
    return { k, a, th, kn: angOf(a[0] - k[0], a[1] - k[1]) - th, ft: ft - roll, h: hh, fs, contact };
  };
  const armOut = (A: ArmL): ArmL => ({ ...A, sh: Tf(A.sh), el: Tf(A.el), ha: Tf(A.ha), tip: Tf(A.tip), s: Ta(A.s), f: Ta(A.f), h: Ta(A.h), n: Tv(A.n),
    wrap: A.wrap ? { ...A.wrap, oc: Tf(A.wrap.oc), A: Tv(A.wrap.A), N: Tv(A.wrap.N) } : null });
  const LFo = legOut(lF, hipF, ftF, fsF, cF), LBo = legOut(lB, hipB, ftB, fsB, cB), AFo = armOut(AF), ABo = armOut(AB);
  const W = (q: P2): P2 => [x + d * q[0], y + q[1]];
  const wAng = (a: number) => (d === 1 ? a : -a);
  const anW = (an: typeof anF) => ({ c: W(Tf(an.c)), axis: wAng(Ta(an.axis)), tip: W(Tf(an.tip)) });
  const L = {
    hip: Tf(hip), sh: Tf(sh), neck: Tf(neck), head: Tf(head), nb: Tf(nb), crown: Tf(crown), chin: Tf(chin),
    LF: LFo, LB: LBo, AF: AFo, AB: ABo, lean: lean + roll, pel: pel + roll, headPitch: headPitch + roll,
    lensL: lensL ? Tf(lensL) : null, torchSide: (TA === AF ? "F" : TA === AB ? "B" : null) as "F" | "B" | null, settle,
    sarungSway: am * 0.012 * u * Math.sin(it * 1.3 + sd) + (walking ? 0.01 * u * Math.sin(p.walk! * 2) : 0),
    P, HS: HSp, roll, posture, breath: brs, walking,
    blink: Math.max(p.eye ?? 0, p.idle && am > 0 ? blinkAt(it, sd) : 0), jaw: p.jaw ?? 0, gaze: clampN((p.gaze ?? 0) + glance * 3, -1, 1),
    hairSway: am * Math.sin(it * 1.2 + sd) + (walking ? 0.8 * Math.sin(p.walk! * 2 + 0.6) : 0),
  };
  return {
    d, u, x, y, age, hip: W(L.hip), sh: W(L.sh), neck: W(L.neck), head: W(L.head), crown: W(L.crown), chin: W(L.chin), HS: HSp,
    LF: { k: W(LFo.k), a: W(LFo.a) }, LB: { k: W(LBo.k), a: W(LBo.a) },
    AF: { el: W(AFo.el), ha: W(AFo.ha), f: AFo.f }, AB: { el: W(ABo.el), ha: W(ABo.ha), f: ABo.f },
    lens: L.lensL ? W(L.lensL) : null, torchAng: TA ? wAng(Ta(TA.h)) : 0, gripF: AF.grip, gripB: AB.grip,
    anchF: anW(anF), anchB: anW(anB), anchFL: Tf(anF.c), anchBL: Tf(anB.c), tipF: W(AFo.tip), tipB: W(ABo.tip),
    local: L,
  };
}
export type Joints = ReturnType<typeof sideJoints>;

/** where a held object goes, in WORLD coords (v3 contract): x,y = object centre, ang = object axis (from down; glass = π upright),
 *  rot = canvas rotation for an upright-by-default object (0 for a glass), tip = stick/cigarette/finger tip or object end. */
export function handAnchor(J: Joints, which: "F" | "B") {
  const a = which === "F" ? J.anchF : J.anchB, g = which === "F" ? J.gripF : J.gripB;
  return { x: a.c[0], y: a.c[1], ang: a.axis, rot: g === "glass" ? 0 : -a.axis + PI / 2, tip: a.tip, grip: g };
}
/** a two-hand rope line through both fists (WORLD), extended `ext` px beyond each hand */
export function ropeLine(J: Joints, ext = 0.3 * J.u): [P2, P2] {
  const a = J.anchB, b = J.anchF, v = unit(sub(b.c, a.c)); return [add(a.c, v, -ext), add(b.c, v, ext)];
}

// =====================================================================================================================  DRAWING
const resolveLook = (k: keyof typeof LOOKS | Look): Look => (typeof k === "string" ? LOOKS[k] : k);
function drawArmL(c: C2, A: ArmL, wd: number, u: number, near: boolean, p: SidePose, lensL: P2 | null, rim = 0) {
  limb(c, A.sh, A.el, 0.025 * u * wd, 0.0185 * u * wd, 0.003 * u * wd, -0.2, 0.45, rim);
  limb(c, A.el, A.ha, 0.0195 * u * wd, 0.0135 * u * wd, 0.0032 * u * wd, 0.3, 0.3, rim);
  if (rim) { if (!A.wrap) handShape(c, A.ha, A.h, A.n, A.hl, A.curl, A.fan, A.th, rim); return; }
  if (near) { c.beginPath(); c.arc(A.sh[0], A.sh[1], 0.029 * u * wd, 0, TAU); c.fill(); }
  drawHandL(c, A, p, lensL, "all");
}
function drawHandL(c: C2, A: ArmL, p: SidePose, lensL: P2 | null, part: "all" | "front") {
  const fill = c.fillStyle;
  if (!A.wrap) { if (part === "all") handShape(c, A.ha, A.h, A.n, A.hl, A.curl, A.fan, A.th); return; }
  const w = A.wrap, g = A.grip, u = A.hl / 0.105;
  if (part === "all") {
    wrapBack(c, A.ha, A.hl, w);
    if (g === "torch" && lensL) drawTorch(c, lensL, A.h, 0.12 * u, fill as string, p.torchOn ?? 0);
    else if (g === "phone" && p.drawHeld !== false) drawPhone(c, w, u, p.torchOn ?? 0);
    else if (g === "bottle" && p.drawHeld !== false) drawBottle(c, w, u);
    c.fillStyle = fill;
    if (g === "glass" || g === "rope") return; // caller draws the object, then drawGripFingers()
  }
  wrapFront(c, A.hl, w);
}
/** phone held in a wrap grip: slab along the axis, screen side = -N (toward the face). glow 0..1 lights the screen edge. */
function drawPhone(c: C2, w: WrapG, u: number, glow: number) {
  const L = w.len, cc = add(w.oc, w.A, 0.022 * u), t = w.r, a = add(cc, w.A, -L / 2), b = add(cc, w.A, L / 2);
  c.beginPath(); c.moveTo(a[0] + w.N[0] * t, a[1] + w.N[1] * t); c.lineTo(b[0] + w.N[0] * t, b[1] + w.N[1] * t); c.lineTo(b[0] - w.N[0] * t, b[1] - w.N[1] * t); c.lineTo(a[0] - w.N[0] * t, a[1] - w.N[1] * t); c.closePath(); c.fill();
  if (glow > 0.01) { const f = c.fillStyle; c.strokeStyle = `rgba(205,228,255,${(0.9 * glow).toFixed(3)})`; c.lineWidth = Math.max(1, 0.003 * u); c.beginPath(); const s0 = add(a, w.N, -t * 1.1), s1 = add(b, w.N, -t * 1.1); c.moveTo(s0[0], s0[1]); c.lineTo(s1[0], s1[1]); c.stroke(); c.strokeStyle = f; }
}
/** SYMMETRIC bottle about its axis (one half mirrored) */
function drawBottle(c: C2, w: WrapG, u: number) {
  const A = w.A, N: P2 = [A[1], -A[0]], o = add(w.oc, A, -0.02 * u);
  const half: [number, number][] = [[-0.075, 0.019], [-0.07, 0.021], [0.04, 0.021], [0.055, 0.012], [0.068, 0.008], [0.08, 0.008], [0.08, 0.0095], [0.092, 0.0095]];
  const P = (s: number, r: number): P2 => add(add(o, A, s * u), N, r * u);
  c.beginPath(); half.forEach(([s, r], i) => { const q = P(s, r); i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); }); [...half].reverse().forEach(([s, r]) => { const q = P(s, -r); c.lineTo(q[0], q[1]); }); c.closePath(); c.fill();
}
/** draw the fingers that wrap IN FRONT of a held object (glass/rope/torch/bottle/phone). Call after drawing the object. */
export function drawGripFingers(c: C2, J: Joints, which: "F" | "B", fill: string) {
  const A = which === "F" ? J.local.AF : J.local.AB; if (!A.wrap) return;
  c.save(); c.translate(J.x, J.y); c.scale(J.d, 1); c.fillStyle = fill; wrapFront(c, A.hl, A.wrap); c.restore();
}
/** v3 torch cone helper */
export function torchCone(J: Joints, len: number, w: number, i: number, col: [number, number, number], beam = 0.8) {
  if (!J.lens) return null;
  const a = J.torchAng; return { k: "cone" as const, ox: J.lens[0], oy: J.lens[1], tx: J.lens[0] + Math.sin(a) * len, ty: J.lens[1] + Math.cos(a) * len, w, r: w * 1.15, i, col, beam };
}
function drawLegL(c: C2, Lg: LegL, wd: number, u: number, rim = 0, ank = 0.038 * u) {
  limb(c, Lg.h, Lg.k, 0.042 * u * wd, 0.027 * u * wd, 0.004 * u * wd, -0.5, 0.45, rim);
  limb(c, Lg.k, Lg.a, 0.026 * u * wd, 0.0155 * u * wd, 0.0075 * u * wd, 0.75, 0.32, rim);
  if (!rim) drawFoot(c, Lg.a, Lg.ft, u, Lg.fs, wd, ank, Lg.contact);
}
/** foot at the ankle; sole at ankle + ank (touches the floor when flat). ft + = toe up. fs = length scale (foreshortened).
 *  Toes hinge at the ball: when the heel is up (ft < 0) they bend back toward flat, so they never dig into the ground. */
function drawFoot(c: C2, a: P2, ft: number, u: number, fs = 1, wd = 1, ank = 0.038 * u, contact = true) {
  const k = u, h = ank, z = fs, tb = ft < 0 ? -ft * (contact ? 1 : 0.6) : 0, bl: P2 = [0.07 * k * z, h - 0.006 * k];
  const T = (x: number, y: number): P2 => (tb ? add(bl, Rv([x - bl[0], y - bl[1]], -tb)) : [x, y]);
  c.save(); c.translate(a[0], a[1]); c.rotate(-ft);
  const q = (p1: P2, p2: P2) => c.quadraticCurveTo(p1[0], p1[1], p2[0], p2[1]);
  c.beginPath(); c.moveTo(-0.019 * k * wd, -0.014 * k);
  c.quadraticCurveTo(-0.03 * k * z, 0.006 * k, -0.033 * k * z, 0.024 * k);
  c.quadraticCurveTo(-0.034 * k * z, h, -0.018 * k * z, h);
  c.lineTo(0.07 * k * z, h); const t0 = T(0.082 * k * z, h); c.lineTo(t0[0], t0[1]);
  q(T(0.106 * k * z, h), T(0.107 * k * z, h - 0.009 * k)); q(T(0.104 * k * z, h - 0.019 * k), T(0.084 * k * z, h - 0.021 * k));
  const t1 = T(0.066 * k * z, h - 0.024 * k); c.lineTo(t1[0], t1[1]);
  c.quadraticCurveTo(0.042 * k * z, h - 0.03 * k, 0.017 * k * wd, -0.012 * k);
  c.closePath(); c.fill(); c.restore();
}
/** torso outline (LOCAL): chest in the torso frame (lean), glutes/groin in the pelvis frame (pel) */
function torsoPts(L: Joints["local"], look: Look, wd: number, u: number): P2[] {
  const b = (look.belly ?? 0) + (L.P.kid > 0.5 ? 0.006 : 0), fem = look.fem ? 1 : 0, br = 0.004 * L.breath, w = wd;
  const tp = (tx: number, ty: number): P2 => add(L.sh, Rv([tx * u * w, ty * u], L.lean));
  const pp = (tx: number, ty: number): P2 => add(L.hip, Rv([tx * u * w, ty * u], L.pel));
  const tor = L.P.tor;
  return [tp(-0.036, -0.032), tp(-0.07 + 0.006 * fem, 0.03), tp(-0.063, 0.13), tp(-0.05, Math.min(0.2, tor - 0.07)),
    pp(-0.064 - 0.008 * fem, -0.05), pp(-0.071 - 0.01 * fem, 0.012), pp(-0.045, 0.05), pp(0.0, 0.056), pp(0.055, 0.02), pp(0.062 + b * 0.6, -0.045),
    tp(0.058 + b - 0.006 * fem, Math.min(0.19, tor - 0.08)), tp(0.073 + br + 0.014 * fem, 0.075 + 0.01 * fem), tp(0.056, 0.0), tp(0.032, -0.03)];
}

// ---------------------------------------------------------------- head (head units: ear at origin, face +x, crown ≈ -0.64, chin ≈ +0.49)
type HP = (x: number, y: number) => P2;
function headWarp(kid: number, old: number, fem: number) {
  return (tag: string): HP => (x, y) => {
    let X = x, Y = y;
    if (tag === "s") { X += (x + 0.05) * 0.1 * kid; Y += (y - 0.0) * 0.1 * kid - 0.02 * kid * (y < 0 ? 1 : 0); }
    else { const cx = 0.3, cy = 0.22; X += (cx - x) * 0.18 * kid; Y += (cy - y) * 0.14 * kid; }
    if (tag === "n") { X += -0.04 * kid + 0.012 * old - 0.02 * fem; Y += 0.018 * old; }
    if (tag === "l") X += -0.024 * old + 0.006 * fem;
    if (tag === "c") X += -0.03 * kid + 0.012 * old - 0.014 * fem;
    if (tag === "j") Y += 0.03 * old - 0.02 * kid;
    if (tag === "b") X += -0.016 * fem - 0.02 * kid;
    return [X, Y];
  };
}
function headPath(c: C2, kid: number, old: number, fem: number, jaw: number, fillIt = true) {
  const W = headWarp(kid, old, fem), s = W("s"), b = W("b"), n = W("n"), l = W("l"), cc = W("c"), j = W("j");
  const ja = jaw * 0.3, hg: P2 = [-0.04, 0.06];
  const J = (f: HP): HP => (x, y) => { const q = f(x, y); return add(hg, Rv(sub(q, hg), ja)); };
  const lj = J(l), cj = J(cc), jj = J(j);
  const M = (q: P2) => c.moveTo(q[0], q[1]), Q = (a: P2, e: P2) => c.quadraticCurveTo(a[0], a[1], e[0], e[1]), C = (a: P2, b2: P2, e: P2) => c.bezierCurveTo(a[0], a[1], b2[0], b2[1], e[0], e[1]);
  c.beginPath(); M(s(-0.33, 0.36));
  C(s(-0.56, 0.22), s(-0.67, -0.16), s(-0.52, -0.41)); C(s(-0.38, -0.62), s(-0.04, -0.7), s(0.2, -0.6)); C(s(0.36, -0.52), s(0.44, -0.38), b(0.45, -0.22));
  Q(b(0.47, -0.14), b(0.485, -0.11)); Q(b(0.47, -0.06), n(0.465, -0.035)); C(n(0.5, 0.03), n(0.575, 0.1), n(0.6, 0.135));
  Q(n(0.615, 0.175), n(0.56, 0.185)); Q(l(0.51, 0.19), l(0.5, 0.205)); Q(l(0.528, 0.225), l(0.52, 0.25)); c.lineTo(...l(0.485, 0.265));
  c.lineTo(...lj(0.49, 0.272)); Q(lj(0.525, 0.29), lj(0.505, 0.315)); Q(cj(0.465, 0.335), cj(0.47, 0.365)); C(cj(0.51, 0.41), cj(0.5, 0.47), cj(0.43, 0.487));
  C(jj(0.32, 0.5), jj(0.16, 0.45), jj(0.02, 0.38)); c.lineTo(...jj(-0.06, 0.32)); Q(s(-0.2, 0.4), s(-0.33, 0.36)); c.closePath(); if (fillIt) c.fill();
}
function faceLines(c: C2, k: number, line: string, kid: number, old: number, fem: number, blink: number, gaze: number, jaw: number) {
  const W = headWarp(kid, old, fem), n = W("n"), b = W("b"), lw = k; c.strokeStyle = line; c.lineCap = "round"; c.lineWidth = 1.3 * lw;
  const es = 1 + 0.35 * kid, ex = 0.37 - 0.03 * kid, ey = -0.055 + 0.03 * kid, op = 1 - clampN(blink, 0, 1);
  c.beginPath(); // ear
  c.moveTo(0.03, -0.08); c.bezierCurveTo(-0.08, -0.14, -0.13, 0.0, -0.06, 0.08); c.quadraticCurveTo(-0.02, 0.15, -0.05, 0.19);
  c.moveTo(-0.02, -0.03); c.quadraticCurveTo(-0.07, 0.02, -0.03, 0.08);
  const bw = b(0.44, -0.13); c.moveTo(ex - 0.08 * es, ey - 0.085 * es); c.quadraticCurveTo(ex, ey - 0.12 * es, bw[0], bw[1]); // brow
  const nq = n(0.535, 0.15); c.moveTo(nq[0] - 0.03, nq[1] - 0.01); c.quadraticCurveTo(nq[0] - 0.01, nq[1] + 0.03, nq[0] + 0.02, nq[1] + 0.02); // nostril
  if (jaw < 0.15) { c.moveTo(0.41, 0.272); c.lineTo(0.48, 0.266); }
  if (old > 0) { c.moveTo(0.24, -0.06); c.lineTo(0.19, -0.04); c.moveTo(0.24, -0.02); c.lineTo(0.19, 0.0); c.moveTo(0.46, 0.17); c.quadraticCurveTo(0.39, 0.23, 0.4, 0.32); c.moveTo(0.18, -0.3); c.quadraticCurveTo(0.3, -0.33, 0.4, -0.3); }
  c.stroke();
  // eye: upper lid arc (closes to a curved line), lower lid, iris toward the front
  c.lineWidth = 1.5 * lw; c.beginPath();
  const e0: P2 = [ex - 0.055 * es, ey], e1: P2 = [ex + 0.055 * es, ey + 0.004];
  c.moveTo(e0[0], e0[1]); c.quadraticCurveTo(ex, ey - 0.06 * es * op + 0.02 * (1 - op), e1[0], e1[1]);
  c.moveTo(e0[0] + 0.01, e0[1] + 0.004); c.quadraticCurveTo(ex, ey + 0.035 * es, e1[0] - 0.004, e1[1]); c.stroke();
  if (op > 0.25) { c.fillStyle = line; c.beginPath(); c.ellipse(ex + 0.028 * es, ey - 0.004 - gaze * 0.012, 0.017 * es, 0.022 * es * op, 0, 0, TAU); c.fill(); }
}
/** hair / hats in head units (fill = hair colour). sway -1..1 for loose hair. */
function hairPath(c: C2, st: HairStyle, kid: number, sway: number, line: string | undefined, k: number) {
  const s = headWarp(kid, 0, 0)("s");
  const M = (q: P2) => c.moveTo(q[0], q[1]), Q = (a: P2, e: P2) => c.quadraticCurveTo(a[0], a[1], e[0], e[1]), C = (a: P2, b: P2, e: P2) => c.bezierCurveTo(a[0], a[1], b[0], b[1], e[0], e[1]);
  const strands = (n: number, f: (i: number) => void) => { if (!line) return; c.strokeStyle = line; c.lineWidth = 0.8 * k; c.globalAlpha *= 0.45; c.beginPath(); for (let i = 0; i < n; i++) f(i); c.stroke(); c.globalAlpha /= 0.45; };
  c.beginPath();
  if (st === "short" || st === "crop" || st === "longTied") {
    const v = st === "crop" ? 0.6 : 1;
    M(s(0.43, -0.34)); C(s(0.47 + 0.02 * v, -0.62 - 0.06 * v), s(0.1, -0.76 - 0.06 * v), s(-0.26, -0.71 - 0.05 * v)); C(s(-0.56 - 0.04 * v, -0.64), s(-0.7 - 0.03 * v, -0.38), s(-0.66 - 0.02 * v, -0.08));
    Q(s(-0.64, 0.14), s(-0.54, 0.24)); Q(s(-0.48, 0.08), s(-0.36, 0.0)); Q(s(-0.16, -0.12), s(-0.06, -0.08)); c.lineTo(...s(0.02, 0.04)); c.lineTo(...s(0.08, 0.02)); Q(s(0.12, -0.24), s(0.3, -0.32)); c.closePath(); c.fill();
    if (st === "longTied") { // tie + ponytail hanging behind, swaying
      const t0 = s(-0.6, -0.3), sw = 0.06 * sway; c.beginPath(); M(add(t0, [0.02, -0.06])); C([-0.82 + sw, -0.2], [-0.86 + sw * 1.5, 0.3], [-0.74 + sw * 2, 0.62]); Q([-0.7 + sw * 2, 0.5], [-0.66 + sw, 0.2]); Q([-0.62, -0.05], add(t0, [0.04, 0.06])); c.closePath(); c.fill();
      if (line) { c.strokeStyle = line; c.lineWidth = 2 * k; c.beginPath(); M(add(t0, [-0.04, -0.07])); c.lineTo(...add(t0, [-0.02, 0.07])); c.stroke(); }
    }
    strands(8, (i) => { const f = i / 7; M(s(0.38 - f * 0.3, -0.38 - f * 0.12)); Q(s(-0.08 - f * 0.14, -0.7 + f * 0.1), s(-0.5 - f * 0.1, -0.36 + f * 0.36)); });
  } else if (st === "balding") {
    M(s(-0.04, -0.1)); Q(s(-0.3, -0.28), s(-0.56, -0.28)); Q(s(-0.7, -0.05), s(-0.56, 0.24)); c.lineTo(...s(-0.46, 0.2)); Q(s(-0.42, 0.0), s(-0.1, 0.0)); c.lineTo(...s(0.02, 0.04)); c.lineTo(...s(0.06, -0.06)); c.closePath(); c.fill();
    strands(3, (i) => { M(s(-0.12 - i * 0.12, -0.12 - i * 0.03)); Q(s(-0.4 - i * 0.05, -0.2), s(-0.56 - i * 0.02, 0.1 + i * 0.04)); });
  } else if (st === "kopiah") {
    M(s(0.42, -0.36)); C(s(0.38, -0.84), s(-0.42, -0.88), s(-0.61, -0.32)); c.lineTo(...s(-0.59, -0.21)); Q(s(-0.08, -0.36), s(0.42, -0.29)); c.closePath(); c.fill();
    if (line) { c.fillStyle = line; for (let r = 0; r < 2; r++) for (let i = 0; i < 8; i++) { const f = i / 7, q = s(0.32 - f * 0.86, -0.43 - r * 0.1 - Math.sin(f * PI) * (0.08 + r * 0.06)); c.beginPath(); c.arc(q[0], q[1], 0.017, 0, TAU); c.fill(); } }
  } else if (st === "peci") {
    M(s(-0.52, -0.34)); Q(s(-0.06, -0.43), s(0.38, -0.4)); c.lineTo(...s(0.35, -0.74)); Q(s(-0.06, -0.79), s(-0.48, -0.72)); c.closePath(); c.fill();
  } else if (st === "cap") {
    M(s(0.45, -0.33)); C(s(0.43, -0.8), s(-0.12, -0.88), s(-0.42, -0.72)); C(s(-0.62, -0.58), s(-0.68, -0.34), s(-0.64, -0.2)); c.lineTo(...s(0.1, -0.31)); c.closePath(); c.fill();
    c.beginPath(); M(s(0.36, -0.39)); Q(s(0.64, -0.44), s(0.9, -0.33)); c.lineTo(...s(0.88, -0.28)); Q(s(0.62, -0.32), s(0.4, -0.28)); c.closePath(); c.fill();
    strands(1, () => { M(s(0.1, -0.84)); Q(s(0.26, -0.6), s(0.42, -0.36)); M(s(-0.26, -0.8)); Q(s(-0.3, -0.5), s(-0.52, -0.3)); });
  } else if (st === "helmet") {
    M(s(0.6, -0.24)); C(s(0.6, -0.92), s(-0.62, -1.0), s(-0.74, -0.22)); c.lineTo(...s(-0.8, -0.14)); Q(s(-0.1, -0.26), s(0.68, -0.18)); c.closePath(); c.fill();
    strands(1, () => { M(s(-0.76, -0.2)); Q(s(-0.08, -0.32), s(0.62, -0.24)); M(s(-0.1, -0.9)); Q(s(0.0, -0.6), s(-0.02, -0.3)); M(s(0.02, -0.18)); Q(s(0.0, 0.2), s(0.2, 0.44)); });
  }
}
/** tudung / hijab: hood around the face + cape over the shoulders (LOCAL coords; follows head pitch and torso lean) */
function drawTudung(c: C2, hp: HP, tp: HP, sway: number, line: string | undefined, u: number) {
  const hw = 0.006 * sway;
  const pts: P2[] = [hp(0.5, -0.32), hp(0.3, -0.8), hp(-0.25, -0.86), hp(-0.74, -0.46), hp(-0.8, 0.12), hp(-0.7, 0.7),
    tp(-0.074, -0.004), tp(-0.088 + hw, 0.13), tp(-0.02 + hw, 0.19), tp(0.05 + hw, 0.175), tp(0.09 + hw, 0.11), tp(0.072, 0.0), hp(0.32, 0.64), hp(0.44, 0.5), hp(0.2, 0.42), hp(0.08, 0.06), hp(0.2, -0.26)];
  spath(c, pts); c.fill();
  if (line) {
    c.strokeStyle = line; c.lineWidth = Math.max(0.8, 0.0028 * u); c.beginPath();
    const e = [hp(0.47, -0.3), hp(0.2, -0.24), hp(0.07, 0.06), hp(0.2, 0.42), hp(0.42, 0.5)];
    c.moveTo(e[0][0], e[0][1]); for (let i = 1; i < e.length - 1; i++) { const m = lerp2(e[i], e[i + 1], 0.5); c.quadraticCurveTo(e[i][0], e[i][1], m[0], m[1]); }
    const a = hp(0.1, -0.84), b = hp(-0.5, -0.5), z = hp(-0.66, 0.5); c.moveTo(a[0], a[1]); c.quadraticCurveTo(b[0], b[1], z[0], z[1]);
    const n0 = hp(0.22, 0.6), n1 = tp(0.0 + hw, 0.17), n2 = tp(0.05, 0.02); c.moveTo(n0[0], n0[1]); c.quadraticCurveTo(n2[0], n2[1], n1[0], n1[1]); c.stroke();
  }
}
function lookHair(look: Look): HairStyle { return look.hairStyle ?? (look.peci ? "peci" : look.hair ? "short" : "none"); }
function drawHeadL(c: C2, L: Joints["local"], look: Look, fill: string, u: number) {
  const P = L.P, hs = lookHair(look), fem = look.fem ? 1 : 0, k = 1 / L.HS;
  c.save(); c.translate(L.head[0], L.head[1]); c.rotate(L.headPitch); c.scale(L.HS, L.HS);
  headPath(c, P.kid, P.old, fem, L.jaw);
  if (look.line) faceLines(c, k * Math.max(0.8, 0.0024 * u), look.line, P.kid, P.old, fem, L.blink, L.gaze, L.jaw);
  if (hs !== "none" && hs !== "tudung") { c.fillStyle = look.hairFill ?? fill; hairPath(c, hs, P.kid, L.hairSway, look.line, k * Math.max(0.7, 0.0022 * u)); c.fillStyle = fill; }
  c.restore();
}
function drawNeckL(c: C2, L: Joints["local"], u: number, wd: number) {
  const hp: HP = (hx, hy) => add(L.head, Rv([hx * L.HS, hy * L.HS], L.headPitch)), tp: HP = (tx, ty) => add(L.sh, Rv([tx * u * wd, ty * u], L.lean));
  const n0 = hp(-0.28, 0.18), n1 = hp(0.06, 0.28), b1 = tp(0.034, -0.026), b0 = tp(-0.04, -0.03), m = lerp2(hp(0.14, 0.42), b1, 0.5), mb = lerp2(hp(-0.3, 0.32), b0, 0.5);
  const fr = unit(sub(b1, b0));
  c.beginPath(); c.moveTo(n0[0], n0[1]); c.lineTo(n1[0], n1[1]); c.quadraticCurveTo(m[0] - fr[0] * 0.004 * u, m[1] - fr[1] * 0.004 * u, b1[0], b1[1]); c.lineTo(b0[0], b0[1]);
  c.quadraticCurveTo(mb[0] + fr[0] * 0.006 * u, mb[1] + fr[1] * 0.006 * u, n0[0], n0[1]); c.closePath(); c.fill();
}

/** draw a side-view figure. Returns the joints (lens for the torch light cone, hand anchors, crown/chin). */
export function sideFigure(c: C2, x: number, y: number, H: number, fill: string, lookKey: keyof typeof LOOKS | Look, p: SidePose = {}) {
  const look = resolveLook(lookKey); const J = sideJoints(x, y, H, p, look), L = J.local, u = H, P = L.P;
  const wd = P.wd * (look.thin ? 0.88 : 1) * (look.fem ? 0.93 : 1);
  c.save(); c.translate(x, y); c.scale(J.d, 1); c.fillStyle = fill; c.strokeStyle = fill; c.lineCap = "round"; c.lineJoin = "round";
  drawArmL(c, L.AF, wd, u, false, p, L.torchSide === "F" ? L.lensL : null);
  const ankH = P.ank * u; c.fillStyle = fill; drawLegL(c, L.LF, wd, u, 0, ankH);
  spath(c, torsoPts(L, look, wd, u)); c.fill();
  if (look.jacket) { const tp: HP = (tx, ty) => add(L.sh, Rv([tx * u, ty * u], L.lean)), pp: HP = (tx, ty) => add(L.hip, Rv([tx * u, ty * u], L.pel));
    spath(c, [tp(0.064, 0.2), pp(0.07, 0.065), pp(-0.02, 0.07), pp(-0.088, 0.065), tp(-0.062, 0.2)]); c.fill(); spath(c, [tp(0.028, -0.034), tp(0.064, -0.05), tp(0.07, 0.0), tp(0.04, 0.02)]); c.fill(); }
  drawNeckL(c, L, u, wd);
  drawHeadL(c, L, look, fill, u);
  const hpF: HP = (hx, hy) => add(L.head, Rv([hx * L.HS, hy * L.HS], L.headPitch)), tpF: HP = (tx, ty) => add(L.sh, Rv([tx * u, ty * u], L.lean));
  if (lookHair(look) === "tudung") { c.fillStyle = look.hairFill ?? fill; drawTudung(c, hpF, tpF, L.hairSway, look.line, u); c.fillStyle = fill; }
  if (look.sarung) { const sw = L.sarungSway, hp2 = L.hip, sh = L.sh;
    spath(c, [add(L.nb, [-0.03 * u, 0.012 * u]), tpF(0.08, -0.02), tpF(0.085, 0.07), [hp2[0] + 0.09 * u + sw, (sh[1] + hp2[1]) / 2 + 0.06 * u], [hp2[0] + 0.07 * u + sw, hp2[1] + 0.075 * u], [hp2[0] - 0.085 * u + sw * 0.4, hp2[1] + 0.07 * u], tpF(-0.085, 0.05)]); c.fill(); }
  if (look.line) { // carved rim: where the near limbs overlap the body/head (same fill) a pale contour keeps them readable
    const rim = Math.max(1.6, 0.005 * u), tpts = torsoPts(L, look, wd, u);
    c.strokeStyle = look.line; c.lineCap = "round"; c.lineJoin = "round";
    c.save(); spath(c, tpts); c.clip(); c.globalAlpha *= 0.7; if (Math.abs(L.LB.th - L.roll) > 0.45) drawLegL(c, L.LB, wd, u, rim); drawArmL(c, L.AB, wd, u, true, p, null, rim); c.restore();
    const armUp = L.AB.ha[1] < L.sh[1];
    if (armUp) { c.save(); const m = c.getTransform(); c.translate(L.head[0], L.head[1]); c.rotate(L.headPitch); c.scale(L.HS, L.HS); headPath(c, P.kid, P.old, look.fem ? 1 : 0, L.jaw, false); c.setTransform(m); c.clip(); c.globalAlpha *= 0.8; drawArmL(c, L.AB, wd, u, true, p, null, rim); c.restore(); }
    c.fillStyle = fill; c.strokeStyle = fill;
  }
  drawLegL(c, L.LB, wd, u, 0, ankH);
  drawArmL(c, L.AB, wd, u, true, p, L.torchSide === "B" ? L.lensL : null);
  c.restore();
  return J;
}

// =====================================================================================================================  STANDALONE PARTS (close-ups, sheets)
/** a hand on its own: wrist at (x,y), hand direction `ang` (from down), hand length = 0.105*H px. palmPref = world vector the palm
 *  should face. For wrap grips an object axis can be given. gt = gesture clock (beckon). Draws the held phone/bottle too. */
export function drawHand(c: C2, x: number, y: number, ang: number, H: number, grip: Grip, fill: string, o: { palm?: P2; curl?: number; gt?: number; axis?: number; glow?: number } = {}) {
  const spec = HAND[grip], hl = 0.105 * H, u = H, wr: P2 = [x, y], pref = o.palm ?? spec.pref;
  const nA: P2 = [Math.cos(ang), -Math.sin(ang)], n: P2 = dot(nA, pref) >= 0 ? nA : [-nA[0], -nA[1]];
  c.save(); c.fillStyle = fill; c.strokeStyle = fill;
  if (!spec.wrap) {
    let curl = spec.curl.slice(); if (o.curl !== undefined) curl = curl.map((_, i) => clampN(o.curl! + i * 0.06, 0, 1));
    if (grip === "beckon") { const cyc = frac((o.gt ?? 0) / 1.2); curl = curl.map((_, i) => { const cc = frac(cyc - i * 0.04); return 0.08 + 0.82 * sst(0, 0.38, cc) * (1 - sst(0.5, 0.92, cc)); }); }
    handShape(c, wr, ang, n, hl, curl, spec.fan, spec.th);
  } else {
    const oc = add(wr, rot(ang), 0.43 * hl), ax = o.axis ?? (grip === "glass" ? PI : ang), Av = rot(ax), N0: P2 = [Av[1], -Av[0]], v = sub(wr, oc);
    let N: P2 = Math.abs(dot(N0, v)) > 0.25 * Math.hypot(v[0], v[1]) ? (dot(N0, v) > 0 ? N0 : [-N0[0], -N0[1]]) : dot(N0, n) < 0 ? N0 : [-N0[0], -N0[1]];
    if (grip === "phone") N = N0[0] >= 0 ? N0 : [-N0[0], -N0[1]];
    const w: WrapG = { oc, A: Av, N, r: (OBJ_R[grip] ?? 0.01) * u, len: grip === "torch" ? 0.12 * u : grip === "bottle" ? 0.14 * u : grip === "phone" ? 0.088 * u : 0.15 * u };
    wrapBack(c, wr, hl, w);
    if (grip === "torch") drawTorch(c, add(oc, Av, 0.06 * u), ax, 0.12 * u, fill, o.glow ?? 0);
    else if (grip === "phone") drawPhone(c, w, u, o.glow ?? 0);
    else if (grip === "bottle") drawBottle(c, w, u);
    else if (grip === "rope" || grip === "beater") { c.lineCap = "round"; c.lineWidth = 2 * w.r; const a = add(oc, Av, -0.2 * u), b = add(oc, Av, 0.2 * u); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); }
    else if (grip === "glass") { c.globalAlpha = 0.5; c.beginPath(); c.rect(oc[0] - w.r, oc[1] - 0.05 * u, 2 * w.r, 0.09 * u); c.fill(); c.globalAlpha = 1; }
    c.fillStyle = fill; wrapFront(c, hl, w);
  }
  c.restore();
}
/** a head on its own (close-ups / sheets): ear at (x,y), head height `size` px (crown→chin), facing dir. Includes a neck stub. */
export function drawHead(c: C2, x: number, y: number, size: number, fill: string, look: Look, o: { age?: Age; pitch?: number; jaw?: number; blink?: number; gaze?: number; sway?: number; dir?: 1 | -1 } = {}) {
  const P = ageProps(o.age ?? look.age ?? "adult"), HS = size / HEAD_U, hs = lookHair(look), fem = look.fem ? 1 : 0, pitch = o.pitch ?? 0;
  c.save(); c.translate(x, y); c.scale(o.dir ?? 1, 1); c.fillStyle = fill;
  const hp: HP = (hx, hy) => Rv([hx * HS, hy * HS], pitch), u = size / P.hh;
  const nk = add(hp(-0.08, 0.5), [0, 0]), tp: HP = (tx, ty) => add(add(nk, [0.008 * u, (P.nb + P.nk) * u]), [tx * u, ty * u]);
  const n0 = hp(-0.28, 0.18), n1 = hp(0.06, 0.28), b1 = tp(0.034, -0.026), b0 = tp(-0.04, -0.03);
  c.beginPath(); c.moveTo(n0[0], n0[1]); c.lineTo(n1[0], n1[1]); c.lineTo(b1[0], b1[1]); c.lineTo(b0[0], b0[1]); c.closePath(); c.fill();
  c.save(); c.rotate(pitch); c.scale(HS, HS);
  headPath(c, P.kid, P.old, fem, o.jaw ?? 0);
  if (look.line) faceLines(c, 1.4 / HS * Math.max(1, size / 120), look.line, P.kid, P.old, fem, o.blink ?? 0, o.gaze ?? 0, o.jaw ?? 0);
  if (hs !== "none" && hs !== "tudung") { c.fillStyle = look.hairFill ?? fill; hairPath(c, hs, P.kid, o.sway ?? 0, look.line, 1.2 / HS * Math.max(1, size / 120)); }
  c.restore();
  if (hs === "tudung") { c.fillStyle = look.hairFill ?? fill; drawTudung(c, hp, tp, o.sway ?? 0, look.line, u); }
  c.restore();
}

// =====================================================================================================================  CLOTHING HOOKS (WORLD coords)
const quadAround = (a: P2, b: P2, w0: number, w1: number): P2[] => {
  const v = unit(sub(b, a)), n: P2 = [-v[1], v[0]];
  return [add(add(a, n, w0), v, -w0 * 0.6), add(b, n, w1), add(b, v, w1 * 0.7), add(b, n, -w1), add(add(a, n, -w0), v, -w0 * 0.6), add(a, v, -w0)];
};
/** polygons that follow the body, for garments drawn by cast files (fill them with the clothing colour, then carve details).
 *  ease = garment looseness (1 = skin tight). sleeve/trouser have upper+lower parts; skirt(hemK) = sarong/skirt from waist to
 *  hemK along the shins (0 = knee, 1 = ankle); jacketHem(len) = torso extended `len`×H below the hip. */
export function bodyPolys(J: Joints, look: Look = {}, ease = 1.12) {
  const L = J.local, u = J.u, wd = L.P.wd * (look.thin ? 0.88 : 1) * ease, W = (q: P2): P2 => [J.x + J.d * q[0], J.y + q[1]], Wp = (ps: P2[]) => ps.map(W);
  const sleeve = (A: ArmL) => ({ upper: Wp(quadAround(A.sh, A.el, 0.027 * u * wd, 0.021 * u * wd)), lower: Wp(quadAround(A.el, A.ha, 0.022 * u * wd, 0.016 * u * wd)) });
  const trouser = (G: LegL) => ({ thigh: Wp(quadAround(G.h, G.k, 0.046 * u * wd, 0.031 * u * wd)), shin: Wp(quadAround(G.k, G.a, 0.031 * u * wd, 0.021 * u * wd)) });
  const torso = Wp(torsoPts(L, look, wd, u));
  const skirt = (hemK = 1) => {
    const F = L.LF, B = L.LB, hp = L.hip, qF = lerp2(F.k, F.a, hemK), qB = lerp2(B.k, B.a, hemK), fr = Math.max(qF[0], qB[0]), bk = Math.min(qF[0], qB[0]), hy = Math.max(qF[1], qB[1]);
    const pp = (tx: number, ty: number): P2 => add(hp, Rv([tx * u * wd, ty * u], L.pel));
    return Wp([pp(-0.078, -0.06), pp(0.068, -0.06), pp(0.075, 0.05), [Math.max(F.k[0], B.k[0]) + 0.045 * u * wd, (F.k[1] + B.k[1]) / 2], [fr + 0.04 * u * wd, hy], [bk - 0.04 * u * wd, hy + 0.003 * u], [Math.min(F.k[0], B.k[0]) - 0.045 * u * wd, (F.k[1] + B.k[1]) / 2], pp(-0.09, 0.07)]);
  };
  const jacketHem = (len = 0.06) => { const tp = (tx: number, ty: number): P2 => add(L.sh, Rv([tx * u * wd, ty * u], L.lean)), pp = (tx: number, ty: number): P2 => add(L.hip, Rv([tx * u * wd, ty * u], L.pel));
    return Wp([tp(0.064, 0.18), pp(0.07, len), pp(-0.02, len + 0.006), pp(-0.088, len), tp(-0.064, 0.18)]); };
  return { torso, sleeveF: sleeve(L.AF), sleeveB: sleeve(L.AB), trouserF: trouser(L.LF), trouserB: trouser(L.LB), skirt, jacketHem };
}

// =====================================================================================================================  QA GUIDES (sheet only)
/** debug overlay: crown, chin, ground lines, head-height and hand-length brackets with measured ratios */
export function drawGuides(c: C2, J: Joints, col = "rgba(200,30,30,0.85)") {
  const u = J.u, x0 = J.x - 0.3 * u, x1 = J.x + 0.3 * u, cr = J.crown[1], ch = J.chin[1];
  c.save(); c.strokeStyle = col; c.fillStyle = col; c.lineWidth = 1; c.font = `${Math.max(10, Math.round(0.035 * u))}px monospace`;
  c.beginPath(); for (const yy of [cr, ch, J.y]) { c.moveTo(x0, yy); c.lineTo(x1, yy); } c.stroke();
  c.fillText(`H ${((J.y - cr) / u).toFixed(2)}`, x1 - 0.2 * u, cr - 3); c.fillText(`head ${((ch - cr) / u).toFixed(3)}`, x1 - 0.2 * u, ch + 0.04 * u);
  const a = J.AB.ha, b = J.tipB; c.lineWidth = 2; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke();
  c.beginPath(); c.arc(a[0], a[1], 2.5, 0, TAU); c.arc(b[0], b[1], 2.5, 0, TAU); c.fill();
  c.fillText(`hand ${(Math.hypot(b[0] - a[0], b[1] - a[1]) / u).toFixed(3)}`, J.x - 0.3 * u, J.y + 0.07 * u);
  c.restore();
}

/* MIGRATION rig.ts (v3) -> rig4.ts (v4)
 *  - change the import path: `from "../horror2/rig"` -> `from "../shared/rig4"`. All v3 names exist (sideFigure, sideJoints, SidePose,
 *    Joints, Look, LOOKS, handAnchor, drawGripFingers, torchCone, drawTorch, petromaks, coffeeGlass, kentongan).
 *  - FEET: soles now touch y exactly (sole = ankle + 0.038H). Remove the "+0.018u" y shifts cast files used to drop figures onto
 *    the ground; foot props drawn in the ankle frame must move their sole from +0.016u to +0.038u.
 *  - HEAD frame: unchanged convention (ear at origin, face +x, crown ≈ -0.64, chin ≈ +0.49) but the scale is J.local.HS px
 *    (adult = 0.1166 H; child/teen differ) instead of the constant 0.118 H.
 *  - default hand is "relaxed" (was "open"); hands are 0.105 H long; fingers wrap IN FRONT of torch/phone/bottle automatically,
 *    glass/rope need drawGripFingers() after the caller draws the object.
 *  - chair sit: the hip joint is now 0.04 H ABOVE the seat surface (pose.sit = seat height) so the glutes rest on the seat.
 *  - ground sitting / crouch / kneel / lie no longer need custom leg code: pose.posture = "cross" | "kneesUp" | "kneel" | "seiza" |
 *    "crouch" | "lie". Clothing: bodyPolys(J, look) gives sleeve/trouser/skirt/jacket polygons in world coords.
 *  - walking: x = x0 + dir * walkDistance(phase, H, {gait, stride, age}) keeps planted feet locked; footPlant() gives footprints.
 */
