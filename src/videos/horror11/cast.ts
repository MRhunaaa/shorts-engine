// CAST for Horror11 "Kakak" (Tinta Suluh 08). Reuses rig4 casts: horror8 (penyelamat = Bomba, penduduk = villagers, kawan = the
// fathers/young men, phoneHands), horror7 mak (nenek/mother in tudung; act stand | worry | window | pray) and ONE new character: kanak().
// CONTRACT: kanak's signature is FIXED. MINORS: never draw their faces in close-up, never distressed; show them from behind / side /
// at distance, calm.
// kanak() is built on RIG v4 (age "child") with the horror8/horror10 technique: garment silhouettes behind the body (tee / baju kurung
// top, skirt / kain, far sleeve) -> sideFigure() (ponytail or small tudung, rig hands with grips) -> carved garment detail clipped off the
// near arm -> slippers (selipar) -> props (play stick) -> the rig's front fingers over held objects. Deterministic (hash + t).
import { C2, Pal, hash } from "../horror1/paint";
import { sideFigure, sideJoints, bodyPolys, drawGripFingers, handAnchor } from "../shared/rig4";
import type { SidePose, Joints, Look } from "../shared/rig4";
export * from "../horror8/cast";
export { mak, makWok } from "../horror7/cast";

// ---------------------------------------------------------------- helpers (private copies of the horror8/10 cast toolkit)
type P2 = [number, number];
type Loc = Joints["local"]; type LegL = Loc["LF"];
const TAU = Math.PI * 2;
const isLit = (p: Pal) => p.mode === "lit";
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const cv = (p: Pal, a = 1) => (isLit(p) ? `rgba(228,212,178,${Math.min(1, 0.62 * a).toFixed(3)})` : `rgba(84,104,142,${Math.min(1, 0.3 * a).toFixed(3)})`);
const tn = (p: Pal, a = 1) => (isLit(p) ? `rgba(228,212,178,${(0.12 * a).toFixed(3)})` : `rgba(70,90,128,${(0.1 * a).toFixed(3)})`);
/** wet sheen (cool highlight) */
const wt = (p: Pal, a = 1) => (isLit(p) ? `rgba(236,240,236,${Math.min(1, 0.7 * a).toFixed(3)})` : `rgba(120,146,190,${Math.min(1, 0.4 * a).toFixed(3)})`);
const add = (a: P2, b: P2, k = 1): P2 => [a[0] + b[0] * k, a[1] + b[1] * k];
const sub = (a: P2, b: P2): P2 => [a[0] - b[0], a[1] - b[1]];
const lerp2 = (a: P2, b: P2, k: number): P2 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const unit = (v: P2): P2 => { const L = Math.hypot(v[0], v[1]) || 1; return [v[0] / L, v[1] / L]; };
const Rv = (v: P2, th: number): P2 => { const c = Math.cos(th), s = Math.sin(th); return [v[0] * c - v[1] * s, v[0] * s + v[1] * c]; };
const nrm = (a: P2, b: P2): [P2, P2] => { const v = unit(sub(b, a)); return [v, [-v[1], v[0]]]; };
const frac = (v: number) => v - Math.floor(v);

function sk(c: C2, col: string, w: number, f: () => void) { c.beginPath(); f(); c.strokeStyle = col; c.lineWidth = w; c.lineCap = "round"; c.lineJoin = "round"; c.stroke(); }
function seg(c: C2, a: P2, b: P2) { c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); }
function curve(c: C2, a: P2, m: P2, b: P2) { c.moveTo(a[0], a[1]); c.quadraticCurveTo(m[0], m[1], b[0], b[1]); }
function poly(c: C2, pts: P2[], close = true) { c.beginPath(); pts.forEach((q, i) => (i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]))); if (close) c.closePath(); }
function spoly(c: C2, pts: P2[]) {
  const n = pts.length, m = (i: number) => lerp2(pts[i % n], pts[(i + 1) % n], 0.5);
  c.beginPath(); c.moveTo(m(0)[0], m(0)[1]); for (let i = 1; i <= n; i++) { const q = pts[i % n], e = m(i); c.quadraticCurveTo(q[0], q[1], e[0], e[1]); } c.closePath();
}
function tube(c: C2, a: P2, b: P2, w0: number, w1: number) {
  const [, n] = nrm(a, b);
  poly(c, [add(a, n, w0), add(b, n, w1), add(b, n, -w1), add(a, n, -w0)]); c.fill();
  c.beginPath(); c.arc(a[0], a[1], w0, 0, TAU); c.fill(); c.beginPath(); c.arc(b[0], b[1], w1, 0, TAU); c.fill();
}
const quadP = (a: P2, b: P2, w0: number, w1: number): P2[] => { const [, n] = nrm(a, b); return [add(a, n, w0), add(b, n, w1), add(b, n, -w1), add(a, n, -w0)]; };
function hull(pts: P2[]): P2[] {
  const P = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]); if (P.length < 3) return P;
  const cr = (o: P2, a: P2, b: P2) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo: P2[] = [], up: P2[] = [];
  for (const q of P) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
  for (let i = P.length - 1; i >= 0; i--) { const q = P[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
  return lo.slice(0, -1).concat(up.slice(0, -1));
}

// ---------------------------------------------------------------- body frames (LOCAL = figure space, facing +x, origin at (x, y))
type Fr = { J: Joints; L: Loc; u: number; d: number; wd: number; lw: number; hp: (hx: number, hy: number) => P2; tp: (tx: number, ty: number) => P2; pp: (tx: number, ty: number) => P2 };
function frame(J: Joints, look: Look): Fr {
  const L = J.local, u = J.u, wd = L.P.wd * (look.thin ? 0.88 : 1) * (look.fem ? 0.93 : 1);
  return { J, L, u, d: J.d, wd, lw: Math.max(0.8, 0.0034 * u),
    hp: (hx, hy) => add(L.head, Rv([hx * L.HS, hy * L.HS], L.headPitch)),
    tp: (tx, ty) => add(L.sh, Rv([tx * u * wd, ty * u], L.lean)),
    pp: (tx, ty) => add(L.hip, Rv([tx * u * wd, ty * u], L.pel)) };
}
function loc(c: C2, F: Fr, fn: () => void) { c.save(); c.translate(F.J.x, F.J.y); c.scale(F.d, 1); fn(); c.restore(); }
function hd(c: C2, F: Fr, fn: (k: number) => void, clipArm = true) { loc(c, F, () => { const L = F.L; if (clipArm) noArm(c, F); c.translate(L.head[0], L.head[1]); c.rotate(L.headPitch); c.scale(L.HS, L.HS); fn(1 / L.HS); }); }
const toL = (F: Fr, w: P2): P2 => [(w[0] - F.J.x) * F.d, w[1] - F.J.y];
const toLs = (F: Fr, ws: P2[]) => ws.map((w) => toL(F, w));
const toW = (F: Fr, q: P2): P2 => [F.J.x + F.d * q[0], F.J.y + q[1]];
const standing = (F: Fr) => F.L.posture === "stand" || F.L.posture === "lie";
/** clip OUT the near arm (+ hand) so torso carvings never run over it */
function noArm(c: C2, F: Fr) {
  const u = F.u, w = F.wd, A = F.L.AB;
  const cutQ = (pts: P2[]) => { c.beginPath(); c.rect(-1e5, -1e5, 2e5, 2e5); pts.forEach((q, i) => (i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]))); c.closePath(); c.clip("evenodd"); };
  const cutC = (q: P2, r: number) => { c.beginPath(); c.rect(-1e5, -1e5, 2e5, 2e5); c.moveTo(q[0] + r, q[1]); c.arc(q[0], q[1], r, 0, TAU); c.clip("evenodd"); };
  cutQ(quadP(A.sh, A.el, 0.031 * u * w, 0.025 * u * w)); cutQ(quadP(A.el, A.ha, 0.025 * u * w, 0.019 * u * w)); cutC(A.el, 0.024 * u * w); cutC(A.sh, 0.031 * u * w);
  const v: P2 = [Math.sin(A.h), Math.cos(A.h)], n: P2 = [-v[1], v[0]], hl = A.hl;
  cutQ([add(add(A.ha, v, -0.2 * hl), n, 0.55 * hl), add(add(A.ha, v, 1.1 * hl), n, 0.55 * hl), add(add(A.ha, v, 1.1 * hl), n, -0.55 * hl), add(add(A.ha, v, -0.2 * hl), n, -0.55 * hl)]);
}
/** a garment piece drawn ON the near arm: fill + pale rim where it lies over the body */
function nearPiece(c: C2, p: Pal, F: Fr, pts: P2[], fill: string, body: P2[]) {
  c.save(); spoly(c, body); c.clip(); spoly(c, pts); c.strokeStyle = cv(p, 0.75); c.lineWidth = Math.max(1.2, 0.0045 * F.u); c.stroke(); c.restore();
  c.fillStyle = fill; spoly(c, pts); c.fill();
}
/** tee / baju kurung top: torso + a hem `len`×H below the hip that follows the thighs */
function topPoly(F: Fr, len: number, flare: number, sw = 0): { pts: P2[]; hem: P2[] } {
  const L = F.L, u = F.u, T = L.P.T * u, f = clamp01((len * u) / T);
  const th = (G: LegL) => { const [v] = nrm(G.h, G.k), n: P2 = [v[1], -v[0]], q = lerp2(G.h, G.k, f), w = (0.05 + flare) * u * F.wd; return { b: add(q, n, -w), fr: add(q, n, w) }; };
  const a = th(L.LF), b = th(L.LB), back = add(a.b[0] < b.b[0] ? a.b : b.b, [sw * 0.6, 0]), front = add(a.fr[0] > b.fr[0] ? a.fr : b.fr, [sw, 0]);
  const mid = add(lerp2(back, front, 0.5), standing(F) ? [0, 0.006 * u] : [0, 0]);
  const pts: P2[] = [F.tp(0.034, -0.034), F.tp(-0.042, -0.034), F.tp(-0.078, 0.04), F.tp(-0.074, 0.15), F.pp(-0.084 - flare * 0.4, 0.0), back, mid, front, F.pp(0.074 + flare * 0.4, -0.02), F.tp(0.076, 0.17), F.tp(0.082, 0.075), F.tp(0.06, 0.0)];
  return { pts, hem: [back, mid, front] };
}
/** skirt / kain: to hemK along the shins when standing/walking, a hull over the folded legs when seated / crouched */
function skirtPoly(F: Fr, hemK: number, sway: number): { pts: P2[]; hem: P2[] } {
  const L = F.L, u = F.u;
  if (standing(F)) {
    const pts = toLs(F, bodyPolys(F.J, {}, 1.14).skirt(hemK)).map((q, i) => (i >= 4 && i <= 5 ? add(q, [sway, 0]) : i === 3 || i === 6 ? add(q, [sway * 0.5, 0]) : q));
    return { pts, hem: [pts[5], lerp2(pts[5], pts[4], 0.5), pts[4]] };
  }
  const r = 0.034 * u, pts: P2[] = [F.pp(-0.09, -0.06), F.pp(0.075, -0.06), F.pp(-0.1, 0.06)];
  for (const G of [L.LF, L.LB]) { const e = lerp2(G.k, G.a, Math.max(0.05, hemK)); for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU; pts.push(add(G.k, [Math.cos(a), Math.sin(a)], r)); pts.push(add(e, [Math.cos(a), Math.sin(a)], r * 0.85)); } }
  const G = L.LB, e = lerp2(G.k, G.a, Math.max(0.05, hemK)), [, n2] = nrm(G.k, G.a);
  return { pts: hull(pts), hem: [add(e, n2, 0.032 * u), e, add(e, n2, -0.032 * u)] };
}
function farSleeve(c: C2, F: Fr, long: boolean) { const A = F.L.AF, u = F.u; if (long) { spoly(c, quadP(A.sh, A.el, 0.03 * u, 0.025 * u)); c.fill(); spoly(c, quadP(A.el, lerp2(A.el, A.ha, 0.9), 0.025 * u, 0.02 * u)); c.fill(); } else { spoly(c, quadP(A.sh, lerp2(A.sh, A.el, 0.5), 0.032 * u, 0.03 * u)); c.fill(); } }

// ---------------------------------------------------------------- feet: selipar (rubber flip-flops)
function footT(F: Fr, G: LegL) {
  const u = F.u, h = F.L.P.ank * u, fs = G.fs, ft = G.ft, tb = ft < 0 ? -ft * (G.contact ? 1 : 0.6) : 0, bl: P2 = [0.07 * u * fs, h - 0.006 * u];
  return { h, fs, T: (x: number, y: number): P2 => (tb && x > bl[0] ? add(bl, Rv([x - bl[0], y - bl[1]], -tb)) : [x, y]) };
}
function inFoot(c: C2, G: LegL, fn: () => void) { c.save(); c.translate(G.a[0], G.a[1]); c.rotate(-G.ft); fn(); c.restore(); }
/** child's selipar on the rig foot: thin sole slab (a little longer than the foot), V thong strap carved over the instep, toe post;
 *  when the heel lifts mid-swing the sole hangs a touch off the heel (it flaps) */
function seliparOnFoot(c: C2, p: Pal, F: Fr, G: LegL, fill: string, flap: number) {
  if (F.L.posture === "kneel" || F.L.posture === "seiza") return;
  const u = F.u, { h, fs, T } = footT(F, G), X = (v: number) => v * u * fs, w = F.lw * 0.85, sl = 0.007 * u, dr = G.contact ? 0 : flap * 0.012 * u;
  inFoot(c, G, () => {
    c.fillStyle = fill;
    poly(c, [[X(-0.05), h + sl * 0.2 + dr], T(X(0.03), h + sl * 0.2), T(X(0.115), h + sl * 0.15), T(X(0.125), h - sl * 0.6), T(X(0.11), h - sl), [X(-0.05), h - sl * 0.9 + dr]]); c.fill();
    sk(c, cv(p, 0.85), w, () => { const a: P2 = [X(-0.048), h - sl * 0.85 + dr], e = T(X(0.118), h - sl * 0.9); seg(c, a, e); }); // sole top edge
    sk(c, cv(p, 0.95), w, () => { const tp = T(X(0.085), h - sl), a: P2 = [X(0.0), -0.006 * u], b: P2 = [X(0.012), 0.004 * u]; curve(c, a, [X(0.05), -0.004 * u], tp); curve(c, b, [X(0.055), 0.006 * u], tp); }); // V strap
    c.fillStyle = cv(p, 0.95); const tq = T(X(0.085), h - sl); c.beginPath(); c.arc(tq[0], tq[1], 0.0028 * u, 0, TAU); c.fill(); // toe post
  });
}
/** a pair-able loose selipar for close-ups (the hook shot): (x, y) = ground contact centre, len = sole length px, ang = yaw-free tilt
 *  (rad), swing = strap swing 0..1 (pass a slow sin of t). Drawn in side/three-quarter view: sole, toe post, V strap arch. */
export function selipar(c: C2, p: Pal, x: number, y: number, len: number, fill: string, o: { t: number; ang?: number; swing?: number; wet?: number; seed?: number }) {
  const sd = o.seed ?? 1, sw = o.swing ?? 0, th = 0.09 * len, lw = Math.max(0.8, 0.018 * len);
  c.save(); c.translate(x, y); c.rotate(o.ang ?? 0); c.fillStyle = fill;
  // sole: rounded toe, narrow waist, rounded heel (seen a little from above)
  c.beginPath(); c.moveTo(-0.5 * len, -th * 0.4); c.bezierCurveTo(-0.52 * len, -th * 1.6, -0.28 * len, -th * 1.9, -0.12 * len, -th * 1.2);
  c.bezierCurveTo(0.05 * len, -th * 0.9, 0.18 * len, -th * 2.1, 0.4 * len, -th * 1.9); c.bezierCurveTo(0.56 * len, -th * 1.7, 0.56 * len, 0, 0.42 * len, th * 0.3);
  c.lineTo(-0.44 * len, th * 0.3); c.closePath(); c.fill();
  sk(c, cv(p, 0.7), lw, () => { c.moveTo(-0.48 * len, -th * 0.5); c.lineTo(0.5 * len, -th * 0.5); }); // sole edge
  sk(c, cv(p, 0.4), lw * 0.7, () => { for (let i = 0; i < 6; i++) { const xx = (-0.4 + i * 0.15) * len; c.moveTo(xx, -th * 0.15); c.lineTo(xx + 0.06 * len, -th * 0.15); } }); // tread
  // V strap: toe post near the front, two arms down to the sides at the waist; swings slightly
  const post: P2 = [0.28 * len, -th * 1.5], top: P2 = [0.04 * len + sw * 0.04 * len, -0.2 * len + Math.abs(sw) * 0.02 * len];
  sk(c, fill, Math.max(1.4, 0.06 * len), () => { curve(c, post, [0.2 * len, -0.2 * len + sw * 0.02 * len], top); curve(c, top, [-0.1 * len - sw * 0.03 * len, -0.17 * len], [-0.14 * len, -th * 1.1]); });
  sk(c, cv(p, 0.75), lw, () => curve(c, add(post, [0, -0.02 * len]), [0.18 * len, -0.18 * len + sw * 0.02 * len], add(top, [0, 0.02 * len])));
  c.beginPath(); c.arc(post[0], post[1], 0.035 * len, 0, TAU); c.fill();
  const wtk = clamp01(o.wet ?? 0); if (wtk > 0.05) { c.fillStyle = wt(p, wtk); for (let i = 0; i < 5; i++) { c.beginPath(); c.ellipse((hash(i * 3.3 + sd) - 0.5) * 0.8 * len, -th * (0.7 + hash(i * 1.7 + sd)), 0.018 * len, 0.012 * len, 0, 0, TAU); c.fill(); } }
  c.restore();
}

// ---------------------------------------------------------------- props
/** a thin play stick (WORLD) from the fist to its tip, a twig stub and bark ticks; ripples where it touches water */
function playStick(c: C2, p: Pal, a: P2, b: P2, u: number, fill: string, t: number) {
  const v = unit(sub(b, a)), n: P2 = [-v[1], v[0]], a0 = add(a, v, -0.035 * u);
  c.save(); c.fillStyle = fill; tube(c, a0, b, 0.0042 * u, 0.0024 * u);
  sk(c, fill, Math.max(1, 0.0028 * u), () => { const q = lerp2(a0, b, 0.45); seg(c, q, add(add(q, n, 0.022 * u), v, 0.018 * u)); });
  c.beginPath(); const lf = add(add(lerp2(a0, b, 0.45), n, 0.024 * u), v, 0.02 * u); c.ellipse(lf[0], lf[1], 0.009 * u, 0.004 * u, Math.atan2(v[1], v[0]) - 0.6, 0, TAU); c.fill(); // leaf on the twig
  sk(c, cv(p, 0.55), Math.max(0.6, 0.0016 * u), () => { for (let i = 0; i < 4; i++) { const q = lerp2(a0, b, 0.12 + i * 0.2); seg(c, add(q, n, 0.0015 * u), add(add(q, v, 0.02 * u), n, 0.001 * u)); } });
  sk(c, cv(p, 0.8), Math.max(0.7, 0.0018 * u), () => { for (let i = 0; i < 2; i++) { const k = frac(t * 0.6 + i * 0.5), r = (0.012 + 0.04 * k) * u; c.globalAlpha = 1 - k; c.moveTo(b[0] + r, b[1]); c.ellipse(b[0], b[1], r, r * 0.22, 0, 0, TAU); } });
  c.globalAlpha = 1; c.restore();
}

// ================================================================ KANAK (5-year-old Malay girl, Sarawak kampung)
/** a 5-year-old Malay girl (Sarawak kampung): age "child" proportions via rig4 (sizeFor("child", ...)), simple kampung clothes
 *  (seed variants: t-shirt + skirt, small baju kurung, or a small tudung on one of them), small slippers.
 *  act: walk (small steps, can hold hands: holdF/holdB = this hand is held up and forward as if held by a taller person; the
 *  OTHER girl's hand when side by side), play (crouched by a puddle/drain playing with a stick or leaf), sit (sitting on a rock,
 *  knees up), cold (sitting, arms hugging herself, shoulders up, small shiver synced to t), stand.
 *  holdUp 0..1 = one hand raised up and forward holding NOTHING (the eerie "someone was holding my hand" pose for the kakak shot).
 *  wet 0..1 = rain-darkened clothes, hair strands stuck. NEVER a frightened face; heads turned away or small in frame.
 *  VARIANTS (seed % 3): 0 = t-shirt + knee skirt, ponytail · 1 = small baju kurung (long top + kain), ponytail · 2 = small tudung,
 *  long-sleeve tee + long skirt. SIT/COLD: y = the seat (rock top). Hand holding: pass pose0.reachF (far hand) / use kanakPair(). */
export type KanakOpt = { t: number; act?: "walk" | "play" | "sit" | "cold" | "stand"; holdUp?: number; wet?: number; seed?: number };
export const kanakVariant = (seed = 3) => (["teeSkirt", "kurung", "tudung"] as const)[((seed % 3) + 3) % 3];
export function kanak(c: C2, p: Pal, x: number, y: number, H: number, fill: string, pose0: SidePose, o: KanakOpt): Joints {
  const act = o.act ?? "stand", t = o.t, sd = o.seed ?? 3, u = H, d = pose0.dir ?? 1, wet = clamp01(o.wet ?? 0), hu = clamp01(o.holdUp ?? 0);
  const vr = kanakVariant(sd), kurung = vr === "kurung", tud = vr === "tudung";
  const look: Look = { age: "child", hairStyle: tud ? "tudung" : "none", fem: true, line: cv(p, 0.95) };
  const pose: SidePose = { age: "child", idle: { t, seed: sd % 50, amount: 0.7 }, head: 0.05, curlF: 0.35, curlB: 0.35, stride: 0.9 };
  const W = (fx: number, fy: number): P2 => [x + d * fx * u, y - fy * u];
  let stickTip: P2 | null = null, shiver = 0;
  if (act === "walk") {
    Object.assign(pose, { walk: pose0.walk ?? t * 4.2, head: 0.02 });
  } else if (act === "play") {
    const sx = 0.3 + 0.03 * Math.sin(t * 1.7) + 0.01 * Math.sin(t * 4.3);
    stickTip = W(sx, -0.004);
    Object.assign(pose, { posture: "crouch", head: 0.4, lean: 0.06, gripB: "bottle", drawHeld: false, reachB: W(sx - 0.1, 0.17 + 0.008 * Math.sin(t * 1.7 + 1)), holdAngB: Math.atan2(0.1, 0.17) + 0.2, curlF: 0.5 });
  } else if (act === "sit") {
    Object.assign(pose, { posture: "kneesUp", lean: -0.08, head: 0.12, curlF: 0.55, curlB: 0.55, idle: { t, seed: sd % 50, amount: 0.5 } });
  } else if (act === "cold") {
    const env = 0.55 + 0.45 * Math.pow(Math.sin(t * TAU * 0.23 + sd), 2);
    shiver = env * (0.6 * Math.sin(t * TAU * 5.3) + 0.4 * Math.sin(t * TAU * 7.9 + 1));
    Object.assign(pose, { posture: "kneesUp", lean: 0.22, head: 0.42, curlF: 0.7, curlB: 0.7, breath: t * TAU / 2.2, eye: 0.35, idle: { t, seed: sd % 50, amount: 0.2 } });
  } else {
    Object.assign(pose, { curlF: 0.4, curlB: 0.4 });
  }
  Object.assign(pose, pose0);
  const xs = x + d * 0.0022 * u * shiver;
  // second pass: hands that depend on the body (on the knees, hugging the shins, raised into an invisible hand)
  if (!pose0.reachB || !pose0.reachF) {
    const J1 = sideJoints(xs, y, H, pose, look), L1 = J1.local, F1 = frame(J1, look);
    if (act === "sit") {
      if (!pose0.reachB) pose.reachB = toW(F1, add(L1.LB.k, [0.012 * u, -0.026 * u]));
      if (!pose0.reachF) pose.reachF = toW(F1, add(L1.hip, [-0.07 * u, 0.04 * u])); pose.gripF = pose.gripF ?? "open"; pose.curlF = 0.2;
    } else if (act === "cold") {
      const sy = 0.0012 * u * shiver;
      if (!pose0.reachB) pose.reachB = toW(F1, add(lerp2(L1.LB.k, L1.LB.a, 0.28), [0.036 * u, sy]));
      if (!pose0.reachF) pose.reachF = toW(F1, add(lerp2(L1.LF.k, L1.LF.a, 0.22), [0.04 * u, sy]));
    }
    if (hu > 0.001 && !pose0.reachB) {
      const ph = pose.walk ?? t * 2, nat = act === "sit" || act === "cold" ? (pose.reachB ?? toW(F1, L1.AB.ha)) : toW(F1, L1.AB.ha);
      const base = act === "sit" || act === "cold" ? toL(F1, nat) : L1.AB.ha;
      // up and forward, as if held by someone taller walking half a step ahead; a small tug synced to the stride
      const up: P2 = add(L1.sh, [0.2 * u + 0.008 * u * Math.sin(ph), -0.165 * u - 0.005 * u * Math.cos(ph * 2)]);
      pose.reachB = toW(F1, lerp2(base, up, hu));
      if (hu > 0.3) { pose.gripB = "bottle"; pose.drawHeld = false; pose.holdAngB = 2.55; }
      pose.lean = (pose.lean ?? 0) + 0.05 * hu; pose.head = (pose.head ?? 0) - 0.12 * hu;
    }
  }
  const J0 = sideJoints(xs, y, H, pose, look), F0 = frame(J0, look);
  const sw = (J0.local.walking ? 0.008 : 0.003) * u * Math.sin((pose.walk ?? t * 1.3) * 2 + sd);
  const top = topPoly(F0, kurung ? 0.12 : 0.035, kurung ? 0.02 : 0.012, sw * 0.4);
  const hemK = kurung || tud ? 0.86 : 0.12;
  const sk0 = skirtPoly(F0, hemK, sw);
  loc(c, F0, () => { c.fillStyle = fill; spoly(c, sk0.pts); c.fill(); spoly(c, top.pts); c.fill(); farSleeve(c, F0, kurung || tud); });
  const J = sideFigure(c, xs, y, H, fill, look, pose), F = frame(J, look), L = J.local, lw = F.lw;
  const flap = J.local.walking ? 1 : 0;
  loc(c, F, () => {
    for (const G of [L.LF, L.LB]) seliparOnFoot(c, p, F, G, fill, flap);
    // skirt / kain: tint, waistband with elastic gathers, folds, hem; kain motif dots; wet: clinging folds + sheen
    c.save(); spoly(c, sk0.pts); c.clip(); c.fillStyle = tn(p, 0.8 * (1 - 0.7 * wet)); c.fill();
    const wb0 = F.pp(-0.08, -0.03), wb1 = F.pp(0.07, -0.03);
    sk(c, cv(p, 0.8), lw, () => { seg(c, wb0, wb1); hemLineP(c, sk0.hem, [0, -0.008 * u]); });
    sk(c, cv(p, 0.55), lw * 0.75, () => { for (let i = 0; i < 9; i++) { const q = lerp2(wb0, wb1, (i + 0.5) / 9); seg(c, q, add(q, [0, 0.012 * u])); } }); // gathers
    sk(c, cv(p, 0.5), lw * 0.85, () => { const [b, m, f2] = sk0.hem; for (let i = 0; i < 4; i++) { const k = (i + 1) / 5, top0 = lerp2(F.pp(-0.06, 0.0), F.pp(0.06, 0.0), k), bot = lerp2(lerp2(b, m, 0.5), lerp2(m, f2, 0.5), k); curve(c, top0, add(lerp2(top0, bot, 0.5), [sw * 0.6 + (i - 1.5) * 0.004 * u, 0]), add(bot, [0, -0.01 * u])); } }); // folds
    if (kurung) { c.fillStyle = cv(p, 0.6); for (let i = 0; i < 18; i++) { const q = lerp2(lerp2(F.pp(-0.07, 0.03), F.pp(0.06, 0.03), hash(i * 2.7 + sd)), lerp2(sk0.hem[0], sk0.hem[2], hash(i * 5.3 + sd)), hash(i * 1.9 + 4)); flower(c, q, 0.0045 * u); } } // kain florals
    if (vr === "teeSkirt") { c.fillStyle = cv(p, 0.42); for (let i = 0; i < 14; i++) { const q = lerp2(lerp2(F.pp(-0.075, 0.02), F.pp(0.065, 0.02), hash(i * 3.1 + sd)), lerp2(sk0.hem[0], sk0.hem[2], hash(i * 4.7 + sd)), 0.2 + 0.75 * hash(i * 2.3 + 1)); c.beginPath(); c.arc(q[0], q[1], 0.0032 * u, 0, TAU); c.fill(); } } // polka dots
    if (wet > 0.05) wetMarks(c, p, F, sk0.hem, wet, sd, 1);
    c.restore();
    // top (tee / kurung): tint, neckline, side seam, hem, chest print or kurung florals, kurung side slit; clipped off the near arm
    c.save(); noArm(c, F); spoly(c, top.pts); c.clip(); c.fillStyle = tn(p, 0.95 * (1 - 0.7 * wet)); c.fill();
    sk(c, cv(p, 0.9), lw, () => {
      hemLineP(c, top.hem, [0, -0.008 * u]);
      if (kurung) { curve(c, F.tp(0.03, -0.03), F.tp(0.05, -0.012), F.tp(0.07, -0.01)); seg(c, F.tp(0.062, -0.012), F.tp(0.066, 0.05)); } // teluk belanga collar + slit
      else curve(c, F.tp(0.028, -0.032), F.tp(0.055, -0.004), F.tp(0.074, -0.02)); // round neck
      seg(c, F.tp(-0.058, 0.03), F.pp(-0.07, -0.01)); // side seam
      if (kurung) { const hb = top.hem[0]; seg(c, hb, add(hb, [0.012 * u, -0.04 * u])); } // side slit
    });
    sk(c, cv(p, 0.5), lw * 0.8, () => { curve(c, F.tp(-0.04, 0.2), F.tp(0.0, 0.215), F.tp(0.05, 0.2)); curve(c, F.tp(-0.03, 0.235), F.tp(0.02, 0.245), F.tp(0.06, 0.23)); }); // waist creases
    if (kurung) { c.fillStyle = cv(p, 0.6); for (let i = 0; i < 12; i++) flower(c, F.tp(-0.06 + hash(i * 3.7 + sd) * 0.13, 0.03 + hash(i * 6.1 + sd) * 0.24), 0.0045 * u); }
    else { const cq = F.tp(0.035, 0.075); c.fillStyle = cv(p, 0.85); flower(c, cq, 0.011 * u); c.beginPath(); c.arc(cq[0], cq[1], 0.004 * u, 0, TAU); c.fillStyle = tn(p, 2); c.fill(); // chest print: a flower
      sk(c, cv(p, 0.7), lw * 0.8, () => { curve(c, add(cq, [0.006 * u, 0.012 * u]), add(cq, [0.0, 0.03 * u]), add(cq, [-0.004 * u, 0.045 * u])); }); } // its stem
    if (wet > 0.05) wetMarks(c, p, F, top.hem, wet, sd + 7, 0.8);
    c.restore();
    // near sleeve: short tee sleeve, or long sleeve with cuff
    const A = L.AB, body = toLs(F, bodyPolys(F.J, look, 1.02).torso);
    if (kurung || tud) {
      const [va, na] = nrm(A.el, A.ha), cf = lerp2(A.el, A.ha, 0.86);
      sk(c, cv(p, 0.85), lw, () => { seg(c, add(cf, na, 0.016 * u), add(cf, na, -0.016 * u)); curve(c, add(A.el, na, 0.015 * u), add(A.el, va, 0.006 * u), add(lerp2(A.el, A.ha, 0.2), na, -0.01 * u)); seg(c, lerp2(A.sh, A.el, 0.3), lerp2(A.sh, A.el, 0.75)); });
    } else {
      const e = lerp2(A.sh, A.el, 0.48), [, na] = nrm(A.sh, A.el);
      nearPiece(c, p, F, quadP(lerp2(A.sh, A.el, -0.08), e, 0.032 * u, 0.03 * u), fill, body);
      sk(c, cv(p, 0.9), lw, () => { seg(c, add(e, na, 0.03 * u), add(e, na, -0.03 * u)); seg(c, add(lerp2(A.sh, A.el, 0.2), na, 0.022 * u), add(lerp2(A.sh, A.el, 0.36), na, -0.006 * u)); });
    }
    // play: scratches in the mud ahead of the stick
    if (stickTip) { const tl = toL(F, stickTip); sk(c, cv(p, 0.8), lw, () => { for (let i = 0; i < 3; i++) { const xx = tl[0] - (0.025 + i * 0.022) * u; c.moveTo(xx, -0.001 * u); c.lineTo(xx + 0.014 * u, 0.0015 * u); } }); }
  });
  // head extras: ponytail scrunchie + baby hairs, or the small instant tudung's awning + brooch; wet strands stuck to the cheek / nape
  hd(c, F, (k) => {
    const l1 = lw * k;
    if (tud) {
      sk(c, cv(p, 0.9), l1, () => { c.moveTo(0.52, -0.3); c.quadraticCurveTo(0.66, -0.36, 0.62, -0.24); c.moveTo(0.5, -0.3); c.quadraticCurveTo(0.3, -0.42, 0.06, -0.4); }); // awning (brim) + its stitch
      c.fillStyle = cv(p, 1); flower(c, [0.34, 0.62], 0.05); // little brooch under the chin
      sk(c, cv(p, 0.5), l1, () => { c.moveTo(-0.55, 0.3); c.quadraticCurveTo(-0.5, 0.6, -0.3, 0.75); c.moveTo(-0.2, 0.55); c.quadraticCurveTo(-0.1, 0.75, 0.05, 0.85); }); // drape folds
    } else {
      childHair(c, p, fill, l1, F.L.hairSway, wet); // own hair (the rig's longTied fans up on the child skull)
    }
    if (wet > 0.05) {
      sk(c, cv(p, 0.9 * wet), l1 * 0.8, () => { c.moveTo(0.2, -0.3); c.quadraticCurveTo(0.26, -0.05, 0.18, 0.12); c.moveTo(-0.35, 0.0); c.quadraticCurveTo(-0.3, 0.25, -0.2, 0.4); c.moveTo(0.05, -0.35); c.quadraticCurveTo(0.12, -0.1, 0.06, 0.05); }); // stuck strands
      c.fillStyle = wt(p, 0.8 * wet); for (let i = 0; i < 4; i++) { c.beginPath(); c.ellipse(-0.3 + hash(i * 4.1 + sd) * 0.6, -0.6 + hash(i * 2.2 + sd) * 0.2, 0.025, 0.012, 0.4, 0, TAU); c.fill(); } // sheen on the wet hair
    }
  }, false);
  // drips from the hem, the hair and the fingertips when wet (fall + reset, synced to t)
  if (wet > 0.2) {
    const srcs: P2[] = [toW(F, sk0.hem[0]), toW(F, sk0.hem[2]), toW(F, F.hp(-0.6, 0.4)), [J.tipB[0], J.tipB[1]]];
    c.fillStyle = wt(p, wet);
    srcs.forEach((q, i) => { const k = frac(t * (0.7 + 0.13 * i) + hash(i + sd)), fall = k * k * 0.05 * u; if (k < 0.85) { c.beginPath(); c.ellipse(q[0], q[1] + fall + 0.003 * u, 0.0022 * u, 0.0034 * u * (1 + k), 0, 0, TAU); c.fill(); } });
  }
  // props over the near hand, then the rig's front fingers on top
  if (stickTip && !pose0.reachB) { const an = handAnchor(J, "B"); playStick(c, p, [an.x, an.y], stickTip, u, fill, t); drawGripFingers(c, J, "B", fill); }
  if (hu > 0.3 && !pose0.reachB) {
    drawGripFingers(c, J, "B", fill);
    const an = handAnchor(J, "B"); c.save(); c.globalAlpha = 0.5 * (hu - 0.3) / 0.7; c.fillStyle = cv(p, 0.9); c.beginPath(); c.ellipse(an.x, an.y, 0.006 * u, 0.0035 * u, -0.6 * d, 0, TAU); c.fill(); c.restore(); // the empty hollow of the curled fist
  }
  return J;
}
/** a small child's hair in the head frame (ear at origin, face +x, crown ~ -0.7, chin ~ +0.49): a rounded cap hugging the skull,
 *  a small tie low at the back of the head, the ponytail hanging DOWN behind the neck to about shoulder level (sways with walk/idle),
 *  soft fringe strands. No upward spikes. */
function childHair(c: C2, p: Pal, fill: string, l1: number, sway: number, wet: number) {
  const sw = 0.05 * sway, M = (x: number, y: number) => c.moveTo(x, y), Q = (a: number, b: number, x: number, y: number) => c.quadraticCurveTo(a, b, x, y);
  c.fillStyle = fill;
  c.beginPath(); M(0.42, -0.36); Q(0.42, -0.7, 0.04, -0.79); Q(-0.5, -0.82, -0.72, -0.42); Q(-0.8, -0.12, -0.64, 0.1); Q(-0.52, 0.16, -0.44, 0.08);
  Q(-0.4, -0.12, -0.2, -0.12); Q(0.0, -0.16, 0.08, -0.24); Q(0.24, -0.3, 0.42, -0.36); c.closePath(); c.fill(); // cap
  const tie: [number, number] = [-0.7, -0.16], drop = 1 - 0.3 * wet; // wet hair hangs straighter
  c.beginPath(); M(tie[0] + 0.04, tie[1] - 0.06); Q(-0.9 + sw * 0.5, 0.05, -0.86 + sw, 0.38 * drop + 0.36); Q(-0.82 + sw * 1.4, 0.74 * drop + 0.08, -0.74 + sw * 1.6, 0.8 * drop + 0.08);
  Q(-0.74 + sw, 0.5, -0.7 + sw * 0.4, 0.3); Q(-0.64, 0.08, tie[0] + 0.06, tie[1] + 0.06); c.closePath(); c.fill(); // tail hanging down
  sk(c, cv(p, 0.95), 2 * l1, () => { M(tie[0] - 0.05, tie[1] - 0.04); Q(tie[0] + 0.0, tie[1] + 0.02, tie[0] - 0.02, tie[1] + 0.09); }); // the hair tie
  c.fillStyle = cv(p, 0.95); c.beginPath(); c.arc(tie[0] - 0.035, tie[1] + 0.02, 0.03, 0, TAU); c.fill(); // its little bobble
  sk(c, cv(p, 0.45), 0.8 * l1, () => { for (let i = 0; i < 5; i++) { const f = i / 4; M(0.34 - f * 0.36, -0.42 - f * 0.26); Q(-0.1 - f * 0.25, -0.72 + f * 0.14, tie[0] + 0.04, tie[1] - 0.04 + f * 0.04); } // strands combed to the tie
    M(-0.82 + sw * 0.6, 0.1); Q(-0.8 + sw, 0.4, -0.76 + sw * 1.4, 0.62); M(-0.76 + sw * 0.4, 0.1); Q(-0.76 + sw, 0.36, -0.74 + sw * 1.2, 0.5); }); // tail strands
  sk(c, cv(p, 0.55), 0.9 * l1, () => { M(0.4, -0.4); Q(0.46, -0.32, 0.42, -0.24); M(0.32, -0.44); Q(0.36, -0.34, 0.33, -0.26); M(0.24, -0.46); Q(0.27, -0.38, 0.24, -0.3); }); // soft fringe strands
}
function hemLineP(c: C2, hem: P2[], off: P2) { const [b, m, f] = hem; curve(c, add(b, off), add(m, off), add(f, off)); }
/** five-dot flower motif at q, radius r (fillStyle set by the caller) */
function flower(c: C2, q: P2, r: number) { for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; c.beginPath(); c.arc(q[0] + Math.cos(a) * r, q[1] + Math.sin(a) * r, r * 0.55, 0, TAU); c.fill(); } }
/** rain-soaked cloth (inside a garment clip): clinging diagonal folds, darker blotches lose the tint, glossy sheen ticks */
function wetMarks(c: C2, p: Pal, F: Fr, hem: P2[], w: number, sd: number, k: number) {
  const u = F.u, [b, , f] = hem, top0 = F.pp(-0.06, -0.1);
  sk(c, cv(p, 0.7 * w), F.lw * 0.8, () => { for (let i = 0; i < 4; i++) { const a = lerp2(top0, lerp2(b, f, 0.5), 0.15 + i * 0.2), e = add(a, [(hash(i * 3.3 + sd) - 0.5) * 0.03 * u, 0.03 * u * k]); curve(c, a, add(lerp2(a, e, 0.5), [0.006 * u, 0]), e); } });
  c.fillStyle = wt(p, 0.7 * w); for (let i = 0; i < 7; i++) { const q = lerp2(lerp2(F.tp(-0.05, 0.08), F.tp(0.06, 0.1), hash(i * 2.9 + sd)), lerp2(b, f, hash(i * 1.3 + sd)), hash(i * 4.4 + sd)); c.beginPath(); c.ellipse(q[0], q[1], 0.0045 * u, 0.0015 * u, 1.1, 0, TAU); c.fill(); }
}

/** two girls side by side walking hand in hand (side view): the FAR girl is drawn first (a touch smaller, higher, a step behind),
 *  her near hand reaches forward and the near girl's far hand reaches back; they meet between them (visible in the gap). holdUp applies to the near girl's free (near) hand.
 *  Returns both joint sets. o.gap = how far the far girl trails behind (×H, default 0.2). */
export function kanakPair(c: C2, p: Pal, x: number, y: number, H: number, fill: string, pose0: SidePose, o: { t: number; holdUp?: number; wet?: number; seeds?: [number, number]; gap?: number; farFill?: string }) {
  const d = pose0.dir ?? 1, gap = o.gap ?? 0.2, [sn, sf] = o.seeds ?? [3, 4], ph = pose0.walk ?? o.t * 4.2;
  const Hf = H * 0.97, xf = x - d * gap * H, yf = y - 0.012 * H, phf = ph + 0.55;
  const meet: P2 = [x - d * (gap * 0.5 + 0.01) * H + d * 0.006 * H * Math.sin(ph), y - (0.38 + 0.008 * Math.cos(ph * 2)) * H];
  const far = kanak(c, p, xf, yf, Hf, o.farFill ?? fill, { ...pose0, walk: phf, reachB: meet, gripB: "relaxed", curlB: 0.65 }, { t: o.t, act: "walk", wet: o.wet, seed: sf });
  const near = kanak(c, p, x, y, H, fill, { ...pose0, walk: ph, reachF: meet, gripF: "relaxed", curlF: 0.6 }, { t: o.t, act: "walk", wet: o.wet, seed: sn, holdUp: o.holdUp });
  return { near, far };
}
