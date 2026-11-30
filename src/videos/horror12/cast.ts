// CAST for Horror12 "Kari Ayam" (Tinta Suluh 09, SIAPA YANG BAWA? EP 3). Reuses rig4 casts via horror11 (penyelamat = Bomba,
// penduduk = villagers, kawan = young men / Mak Yah's family, mak (horror7) = Hanisah the daughter in tudung) + ONE new character: makcik().
// CONTRACT: makcik's signature is FIXED. The "man and woman" Mak Yah described are NEVER drawn (no figures, no shadows).
// makcik() is built on RIG v4 (age "elder": stoop, slower gait) with the horror10/11 technique: garment silhouettes behind the body
// (long baju kurung kedah, batik kain, far sleeve, basket on the far arm) -> sideFigure() (rig tudung + grips) -> carved detail clipped
// off the near arm (florals, batik, pucuk rebung border, cuffs) -> bawal drape + chin pin -> cloth belt + EMPTY parang sheath ->
// rubber kampung boots -> rattan basket with pucuk paku in the near fist -> the rig's front fingers over the handle.
// Extra props: kariTable() (old table, two enamel plates of kari ayam, a small pot, steam), enamelPlate(), rattanBasket(), frameFingers().
import { C2, Pal, hash } from "../horror1/paint";
import { sideFigure, sideJoints, bodyPolys, drawGripFingers, handAnchor } from "../shared/rig4";
import type { SidePose, Joints, Look } from "../shared/rig4";
export * from "../horror11/cast";

// ---------------------------------------------------------------- helpers (private copies of the horror8/10/11 cast toolkit)
type P2 = [number, number];
type Loc = Joints["local"]; type LegL = Loc["LF"];
const TAU = Math.PI * 2, PI = Math.PI;
const isLit = (p: Pal) => p.mode === "lit";
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const cv = (p: Pal, a = 1) => (isLit(p) ? `rgba(228,212,178,${Math.min(1, 0.62 * a).toFixed(3)})` : `rgba(84,104,142,${Math.min(1, 0.3 * a).toFixed(3)})`);
const tn = (p: Pal, a = 1) => (isLit(p) ? `rgba(228,212,178,${(0.12 * a).toFixed(3)})` : `rgba(70,90,128,${(0.1 * a).toFixed(3)})`);
/** steam / enamel highlight (pale, a touch cooler than the carve colour) */
const st = (p: Pal, a = 1) => (isLit(p) ? `rgba(246,242,232,${Math.min(1, 0.75 * a).toFixed(3)})` : `rgba(150,170,205,${Math.min(1, 0.42 * a).toFixed(3)})`);
const add = (a: P2, b: P2, k = 1): P2 => [a[0] + b[0] * k, a[1] + b[1] * k];
const sub = (a: P2, b: P2): P2 => [a[0] - b[0], a[1] - b[1]];
const lerp2 = (a: P2, b: P2, k: number): P2 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
const unit = (v: P2): P2 => { const L = Math.hypot(v[0], v[1]) || 1; return [v[0] / L, v[1] / L]; };
const Rv = (v: P2, th: number): P2 => { const c = Math.cos(th), s = Math.sin(th); return [v[0] * c - v[1] * s, v[0] * s + v[1] * c]; };
const nrm = (a: P2, b: P2): [P2, P2] => { const v = unit(sub(b, a)); return [v, [-v[1], v[0]]]; };
const frac = (v: number) => v - Math.floor(v);
const qpt = (a: P2, m: P2, b: P2, t: number): P2 => lerp2(lerp2(a, m, t), lerp2(m, b, t), t);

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
  cutQ(quadP(A.sh, A.el, 0.033 * u * w, 0.027 * u * w)); cutQ(quadP(A.el, A.ha, 0.027 * u * w, 0.021 * u * w)); cutC(A.el, 0.026 * u * w); cutC(A.sh, 0.033 * u * w);
  const v: P2 = [Math.sin(A.h), Math.cos(A.h)], n: P2 = [-v[1], v[0]], hl = A.hl;
  cutQ([add(add(A.ha, v, -0.2 * hl), n, 0.55 * hl), add(add(A.ha, v, 1.1 * hl), n, 0.55 * hl), add(add(A.ha, v, 1.1 * hl), n, -0.55 * hl), add(add(A.ha, v, -0.2 * hl), n, -0.55 * hl)]);
}
/** long top (baju kurung kedah): torso + a hem `len`×H below the hip that follows the thighs */
function topPoly(F: Fr, len: number, flare: number, sw = 0): { pts: P2[]; hem: P2[] } {
  const L = F.L, u = F.u, T = L.P.T * u, f = clamp01((len * u) / T);
  const th = (G: LegL) => { const [v] = nrm(G.h, G.k), n: P2 = [v[1], -v[0]], q = lerp2(G.h, G.k, f), w = (0.052 + flare) * u * F.wd; return { b: add(q, n, -w), fr: add(q, n, w) }; };
  const a = th(L.LF), b = th(L.LB), back = add(a.b[0] < b.b[0] ? a.b : b.b, [sw * 0.6, 0]), front = add(a.fr[0] > b.fr[0] ? a.fr : b.fr, [sw, 0]);
  const mid = add(lerp2(back, front, 0.5), standing(F) ? [0, 0.006 * u] : [0, 0]);
  const pts: P2[] = [F.tp(0.034, -0.034), F.tp(-0.044, -0.034), F.tp(-0.082, 0.04), F.tp(-0.08, 0.15), F.pp(-0.09 - flare * 0.4, 0.0), back, mid, front, F.pp(0.08 + flare * 0.4, -0.02), F.tp(0.084, 0.17), F.tp(0.088, 0.075), F.tp(0.062, 0.0)];
  return { pts, hem: [back, mid, front] };
}
/** kain: to hemK along the shins when standing/walking, a hull over the folded legs when seated */
function skirtPoly(F: Fr, hemK: number, sway: number): { pts: P2[]; hem: P2[] } {
  const L = F.L, u = F.u;
  if (standing(F)) {
    const pts = toLs(F, bodyPolys(F.J, {}, 1.1).skirt(hemK)).map((q, i) => (i >= 4 && i <= 5 ? add(q, [sway, 0]) : i === 3 || i === 6 ? add(q, [sway * 0.5, 0]) : q));
    return { pts, hem: [pts[5], lerp2(pts[5], pts[4], 0.5), pts[4]] };
  }
  const r = 0.036 * u, pts: P2[] = [F.pp(-0.095, -0.06), F.pp(0.08, -0.06), F.pp(-0.105, 0.06)];
  for (const G of [L.LF, L.LB]) { const e = lerp2(G.k, G.a, Math.max(0.05, hemK)); for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU; pts.push(add(G.k, [Math.cos(a), Math.sin(a)], r)); pts.push(add(e, [Math.cos(a), Math.sin(a)], r * 0.85)); } }
  const G = L.LB, e = lerp2(G.k, G.a, Math.max(0.05, hemK)), [, n2] = nrm(G.k, G.a);
  return { pts: hull(pts), hem: [add(e, n2, 0.034 * u), e, add(e, n2, -0.034 * u)] };
}
function farSleeve(c: C2, F: Fr) { const A = F.L.AF, u = F.u; spoly(c, quadP(A.sh, A.el, 0.031 * u, 0.026 * u)); c.fill(); spoly(c, quadP(A.el, lerp2(A.el, A.ha, 0.9), 0.026 * u, 0.022 * u)); c.fill(); }
/** five-dot flower motif at q, radius r (fillStyle set by the caller) */
function flower(c: C2, q: P2, r: number) { for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; c.beginPath(); c.arc(q[0] + Math.cos(a) * r, q[1] + Math.sin(a) * r, r * 0.55, 0, TAU); c.fill(); } }

// ---------------------------------------------------------------- feet: rubber kampung boots (kasut getah)
function footT(F: Fr, G: LegL) {
  const u = F.u, h = F.L.P.ank * u, fs = G.fs, ft = G.ft, tb = ft < 0 ? -ft * (G.contact ? 1 : 0.6) : 0, bl: P2 = [0.07 * u * fs, h - 0.006 * u];
  return { h, fs, T: (x: number, y: number): P2 => (tb && x > bl[0] ? add(bl, Rv([x - bl[0], y - bl[1]], -tb)) : [x, y]) };
}
function inFoot(c: C2, G: LegL, fn: () => void) { c.save(); c.translate(G.a[0], G.a[1]); c.rotate(-G.ft); fn(); c.restore(); }
/** rubber boot on the rig leg: a shaft a little wider than the shin up to ~0.16 H (top hidden under the kain when standing), a
 *  rounded roomy toe, a thick sole with a heel step; carved: shaft rim, toe-cap line, sole edge + tread ticks, a rubber shine streak */
function bootOnLeg(c: C2, p: Pal, F: Fr, G: LegL, fill: string) {
  if (F.L.posture === "kneel" || F.L.posture === "seiza") return;
  const u = F.u, { h, fs, T } = footT(F, G), X = (v: number) => v * u * fs, w = F.lw * 0.85;
  const ankL: P2 = G.a, top = lerp2(G.a, G.k, 0.62), [va, na] = nrm(ankL, top);
  c.fillStyle = fill; tube(c, add(ankL, va, 0.004 * u), top, 0.03 * u, 0.033 * u); // shaft
  sk(c, cv(p, 0.85), w * 1.1, () => { seg(c, add(top, na, 0.034 * u), add(top, na, -0.034 * u)); }); // shaft rim
  sk(c, cv(p, 0.95), w * 0.9, () => { seg(c, add(add(top, na, 0.012 * u), va, -0.02 * u), add(add(lerp2(ankL, top, 0.2), na, 0.015 * u), va, 0)); }); // shine streak
  sk(c, cv(p, 0.45), w * 0.7, () => { const q = lerp2(ankL, top, 0.55); curve(c, add(q, na, 0.03 * u), add(add(q, va, 0.006 * u), [0, 0]), add(q, na, -0.03 * u)); }); // a fold crease
  inFoot(c, G, () => {
    const sl = 0.011 * u; c.fillStyle = fill;
    poly(c, [[X(-0.052), h + sl * 0.3], T(X(0.03), h + sl * 0.3), T(X(0.118), h + sl * 0.2), T(X(0.132), h - sl * 0.8), T(X(0.12), h - 0.03 * u), T(X(0.07), h - 0.044 * u), [X(0.0), -0.012 * u], [X(-0.05), -0.01 * u], [X(-0.058), h - sl]]); c.fill();
    sk(c, cv(p, 0.85), w, () => { const a: P2 = [X(-0.054), h - sl * 0.85], e = T(X(0.126), h - sl * 0.9); seg(c, a, e); }); // sole top edge
    sk(c, cv(p, 0.6), w * 0.8, () => { curve(c, T(X(0.085), h - sl), T(X(0.09), h - 0.03 * u), T(X(0.125), h - 0.026 * u)); }); // toe cap
    sk(c, cv(p, 0.45), w * 0.7, () => { for (let i = 0; i < 6; i++) { const q = T(X(-0.04 + i * 0.03), h + sl * 0.05); c.moveTo(q[0], q[1]); c.lineTo(q[0] + 0.008 * u, q[1]); } seg(c, [X(0.0), h - sl * 0.85], [X(0.0), h + sl * 0.3]); }); // tread + heel step
  });
}

// ---------------------------------------------------------------- props
/** rattan basket (bakul rotan) hanging from its handle: (x, y) = the handle's top (where a fist holds it), s = rim width px.
 *  paku = a bunch of pucuk paku (fern fiddleheads) sticking out; tilt = swing (rad). Woven rows, staves, a thick rim, a bound handle. */
export function rattanBasket(c: C2, p: Pal, x: number, y: number, s: number, fill: string, o: { t: number; paku?: boolean; tilt?: number; seed?: number; handle?: boolean }) {
  const sd = o.seed ?? 2, lw = Math.max(0.8, 0.016 * s), hh = 0.42 * s, bh = 0.56 * s;
  c.save(); c.translate(x, y); c.rotate(o.tilt ?? 0); c.fillStyle = fill;
  const rimY = o.handle === false ? 0 : hh, rl: P2 = [-0.5 * s, rimY], rr: P2 = [0.5 * s, rimY];
  // pucuk paku behind the rim: fronds with pinnae + curled fiddleheads
  if (o.paku !== false) {
    for (let i = 0; i < 7; i++) {
      const bx = (-0.36 + i * 0.12 + (hash(i * 3.1 + sd) - 0.5) * 0.06) * s, ln = (0.28 + 0.2 * hash(i * 1.7 + sd)) * s, lean = (hash(i * 5.3 + sd) - 0.5) * 0.9 + 0.05 * Math.sin(o.t * 1.3 + i);
      const b: P2 = [bx, rimY + 0.04 * s], tip: P2 = [bx + Math.sin(lean) * ln, rimY - Math.cos(lean) * ln], m: P2 = [bx + Math.sin(lean) * ln * 0.3, rimY - ln * 0.6];
      sk(c, fill, Math.max(1, 0.022 * s), () => curve(c, b, m, tip));
      for (let k = 1; k < 6; k++) { const q = qpt(b, m, tip, 0.25 + k * 0.12), pl = (0.07 - k * 0.008) * s; sk(c, fill, Math.max(0.8, 0.014 * s), () => { seg(c, q, add(q, [pl, -pl * 0.4])); seg(c, q, add(q, [-pl, -pl * 0.4])); }); }
      if (i % 2 === 0) { c.beginPath(); c.arc(tip[0] + 0.022 * s, tip[1], 0.03 * s, PI, PI * 2.6); c.lineWidth = Math.max(1, 0.024 * s); c.strokeStyle = fill; c.stroke(); } // fiddlehead curl
      else { c.beginPath(); c.ellipse(tip[0], tip[1], 0.04 * s, 0.018 * s, lean - 0.4, 0, TAU); c.fill(); }
    }
  }
  // handle: bound rattan arch from rim to rim through the grip point
  if (o.handle !== false) {
    sk(c, fill, Math.max(1.5, 0.045 * s), () => { c.moveTo(rl[0] + 0.06 * s, rl[1]); c.bezierCurveTo(-0.46 * s, 0.05 * s, -0.2 * s, 0, 0, 0); c.bezierCurveTo(0.2 * s, 0, 0.46 * s, 0.05 * s, rr[0] - 0.06 * s, rr[1]); });
    sk(c, cv(p, 0.6), lw * 0.8, () => { for (let i = 0; i < 9; i++) { const k = i / 8, q: P2 = [(-0.38 + 0.76 * k) * s, (0.33 * Math.pow(Math.abs(k - 0.5) * 2, 1.8)) * hh]; seg(c, add(q, [-0.01 * s, -0.02 * s]), add(q, [0.012 * s, 0.02 * s])); } }); // binding wraps
  }
  // body: slightly bellied, narrower rounded base
  c.fillStyle = fill; c.beginPath(); c.moveTo(rl[0], rl[1]); c.lineTo(rr[0], rr[1]);
  c.bezierCurveTo(0.52 * s, rimY + 0.3 * bh, 0.44 * s, rimY + 0.85 * bh, 0.32 * s, rimY + bh); c.quadraticCurveTo(0, rimY + bh * 1.08, -0.32 * s, rimY + bh);
  c.bezierCurveTo(-0.44 * s, rimY + 0.85 * bh, -0.52 * s, rimY + 0.3 * bh, rl[0], rl[1]); c.closePath(); c.fill();
  c.save(); c.clip();
  sk(c, cv(p, 0.5), lw * 0.8, () => { for (let r = 1; r < 8; r++) { const yy = rimY + (r / 8) * bh; c.moveTo(-0.55 * s, yy); c.quadraticCurveTo(0, yy + 0.05 * s, 0.55 * s, yy); } }); // woven rows
  sk(c, cv(p, 0.3), lw * 0.7, () => { for (let i = 0; i < 9; i++) { const xx = (-0.44 + i * 0.11) * s; c.moveTo(xx, rimY); c.lineTo(xx * 0.72, rimY + bh * 1.05); } }); // staves
  c.fillStyle = cv(p, 0.35); for (let r = 0; r < 7; r++) for (let i = 0; i < 8; i++) if ((r + i) % 2 === 0) { const xx = (-0.4 + i * 0.11) * s * (1 - 0.25 * r / 7), yy = rimY + ((r + 0.5) / 8) * bh; c.fillRect(xx, yy - 0.012 * s, 0.05 * s, 0.024 * s); } // over-under checks
  c.restore();
  c.fillStyle = fill; c.beginPath(); c.ellipse(0, rimY, 0.52 * s, 0.05 * s, 0, 0, TAU); c.fill(); // thick rim
  sk(c, cv(p, 0.8), lw, () => { c.moveTo(-0.5 * s, rimY - 0.02 * s); c.quadraticCurveTo(0, rimY + 0.04 * s, 0.5 * s, rimY - 0.02 * s); });
  sk(c, cv(p, 0.5), lw * 0.7, () => { for (let i = 0; i < 12; i++) { const xx = (-0.46 + i * 0.084) * s; c.moveTo(xx, rimY - 0.035 * s); c.lineTo(xx + 0.03 * s, rimY + 0.035 * s); } }); // rim lashing
  c.restore();
}
/** enamel plate (pinggan tin) of kari ayam seen from a low 3/4 angle: (x, y) = plate centre on the table, r = plate radius px.
 *  Rolled rim with a chipped spot, rice mound, a drumstick in curry gravy with oil beads, a potato chunk, a spoon. */
export function enamelPlate(c: C2, p: Pal, x: number, y: number, r: number, fill: string, o: { t: number; seed?: number; food?: boolean; spoon?: boolean }) {
  const sd = o.seed ?? 1, ry = 0.36 * r, lw = Math.max(0.8, 0.02 * r);
  c.save(); c.translate(x, y); c.fillStyle = fill;
  c.beginPath(); c.ellipse(0, 0.06 * r, r, ry * 1.08, 0, 0, TAU); c.fill(); // plate + its depth
  sk(c, st(p, 0.9), lw * 1.4, () => c.ellipse(0, 0, r * 0.97, ry * 0.97, 0, PI * 1.02, PI * 1.98)); // rolled rim (far)
  sk(c, st(p, 0.75), lw * 1.6, () => c.ellipse(0, 0.02 * r, r * 0.98, ry, 0, 0.1, PI - 0.1)); // rim (near)
  sk(c, cv(p, 0.5), lw, () => c.ellipse(0, 0.02 * r, r * 0.8, ry * 0.78, 0, 0, TAU)); // well
  c.fillStyle = tn(p, 2); c.beginPath(); c.ellipse(0, 0.02 * r, r * 0.8, ry * 0.78, 0, 0, TAU); c.fill(); // pale enamel
  c.fillStyle = fill; c.beginPath(); c.ellipse(0.62 * r, 0.16 * r, 0.06 * r, 0.03 * r, 0.3, 0, TAU); c.fill(); // chip in the enamel
  if (o.food !== false) {
    // rice mound (left), pale grains
    c.fillStyle = fill; c.beginPath(); c.ellipse(-0.3 * r, -0.04 * r, 0.38 * r, 0.22 * r, 0, PI, TAU); c.ellipse(-0.3 * r, -0.04 * r, 0.38 * r, 0.1 * r, 0, 0, PI); c.fill();
    c.fillStyle = st(p, 0.7); for (let i = 0; i < 26; i++) { const a = hash(i * 2.3 + sd) * PI, rr = Math.sqrt(hash(i * 4.1 + sd)); c.beginPath(); c.ellipse(-0.3 * r + Math.cos(a) * 0.34 * r * rr, -0.04 * r - Math.sin(a) * 0.19 * r * rr, 0.022 * r, 0.011 * r, hash(i + sd) * 3, 0, TAU); c.fill(); }
    // gravy pool (right), sheen + oil beads
    c.fillStyle = fill; c.beginPath(); c.ellipse(0.22 * r, 0.06 * r, 0.5 * r, 0.17 * r, 0.05, 0, TAU); c.fill();
    sk(c, cv(p, 0.65), lw, () => { c.ellipse(0.22 * r, 0.06 * r, 0.47 * r, 0.15 * r, 0.05, PI * 1.1, PI * 1.6); });
    c.fillStyle = st(p, 0.6); for (let i = 0; i < 9; i++) { c.beginPath(); c.arc((0.0 + hash(i * 3.7 + sd) * 0.5) * r, (0.0 + hash(i * 1.9 + sd) * 0.12) * r, (0.012 + 0.012 * hash(i + sd)) * r, 0, TAU); c.fill(); }
    // drumstick: meaty bulb + bone knob, carved outline + skin creases
    const a0: P2 = [0.06 * r, 0.02 * r], b0: P2 = [0.44 * r, -0.12 * r];
    c.fillStyle = fill; c.beginPath(); c.ellipse(0.14 * r, 0.0, 0.2 * r, 0.12 * r, -0.35, 0, TAU); c.fill(); tube(c, a0, b0, 0.06 * r, 0.03 * r);
    c.beginPath(); c.arc(b0[0] + 0.02 * r, b0[1] - 0.01 * r, 0.04 * r, 0, TAU); c.arc(b0[0] + 0.035 * r, b0[1] + 0.03 * r, 0.032 * r, 0, TAU); c.fill();
    sk(c, st(p, 0.8), lw, () => { c.moveTo(b0[0] - 0.08 * r, b0[1] + 0.0); c.lineTo(b0[0] + 0.04 * r, b0[1] - 0.03 * r); c.moveTo(b0[0] + 0.05 * r, b0[1] - 0.04 * r); c.arc(b0[0] + 0.02 * r, b0[1] - 0.01 * r, 0.035 * r, -1.2, 0.6); }); // bone + knob
    sk(c, cv(p, 0.7), lw, () => { c.ellipse(0.14 * r, 0.0, 0.18 * r, 0.1 * r, -0.35, PI * 1.05, PI * 1.75); c.moveTo(0.05 * r, -0.02 * r); c.quadraticCurveTo(0.12 * r, -0.05 * r, 0.2 * r, -0.04 * r); });
    c.fillStyle = fill; c.beginPath(); c.ellipse(0.45 * r, 0.1 * r, 0.1 * r, 0.07 * r, 0.4, 0, TAU); c.fill(); // potato chunk
    sk(c, cv(p, 0.55), lw * 0.8, () => { c.ellipse(0.45 * r, 0.1 * r, 0.08 * r, 0.05 * r, 0.4, PI, PI * 1.7); });
  }
  if (o.spoon !== false) { c.fillStyle = fill; tube(c, [-0.55 * r, 0.12 * r], [-1.08 * r, 0.3 * r], 0.022 * r, 0.03 * r); c.beginPath(); c.ellipse(-0.42 * r, 0.08 * r, 0.14 * r, 0.06 * r, -0.3, 0, TAU); c.fill(); sk(c, st(p, 0.7), lw, () => { c.moveTo(-0.6 * r, 0.12 * r); c.lineTo(-1.04 * r, 0.28 * r); }); }
  c.restore();
}
/** steam wisps rising from (x, y): n wisps, height hgt px, animated by t (rise, sway, fade). amt 0..1 */
function steam(c: C2, p: Pal, x: number, y: number, w: number, hgt: number, t: number, amt: number, sd: number) {
  if (amt <= 0.01) return;
  for (let i = 0; i < 4; i++) {
    const k = frac(t * 0.28 + i * 0.25 + hash(sd + i) * 0.1), x0 = x + (hash(i * 3.3 + sd) - 0.5) * w, a = amt * Math.sin(PI * k) * 0.9;
    c.save(); c.globalAlpha *= a; c.strokeStyle = st(p, 1); c.lineWidth = Math.max(1, 0.02 * hgt * (1 + k)); c.lineCap = "round"; c.beginPath();
    const y0 = y - k * hgt * 0.5, L = hgt * (0.35 + 0.25 * k);
    for (let j = 0; j <= 14; j++) { const f = j / 14, xx = x0 + Math.sin(f * 5 + t * 1.6 + i * 2) * w * 0.12 * (0.4 + f + k), yy = y0 - f * L; j ? c.lineTo(xx, yy) : c.moveTo(xx, yy); }
    c.stroke(); c.restore();
  }
}
/** the curry table of the "office lama": an old wooden office table (3/4 view, plank top with cracks, a drawer, four legs, a missing
 *  chip, nail heads, dust) with TWO enamel plates of kari ayam, a small enamel pot (periuk) with its lid ajar, a glass, and steam.
 *  (x, y) = floor point under the table centre, w = table width px. steam 0..1 (default 1). Nobody is ever drawn at it. */
export function kariTable(c: C2, p: Pal, x: number, y: number, w: number, fill: string, o: { t: number; steam?: number; pot?: boolean; plates?: number; seed?: number }) {
  const sd = o.seed ?? 5, t = o.t, H = 0.6 * w, th = 0.035 * w, dep = 0.16 * w, lw = Math.max(0.8, 0.003 * w), am = o.steam ?? 1;
  const top = y - H, L0 = x - w / 2, R0 = x + w / 2, sh = 0.06 * w; // back edge shifted right (3/4)
  c.save(); c.fillStyle = fill;
  // back legs, then front legs + aprons
  for (const lx of [L0 + 0.05 * w + sh, R0 - 0.05 * w + sh]) c.fillRect(lx - 0.016 * w, top - dep, 0.032 * w, H + dep - 0.03 * w);
  poly(c, [[L0, top], [R0, top], [R0, top + 0.1 * w], [L0, top + 0.1 * w]]); c.fill(); // apron
  for (const lx of [L0 + 0.035 * w, R0 - 0.035 * w]) { poly(c, [[lx - 0.022 * w, top], [lx + 0.022 * w, top], [lx + 0.018 * w, y], [lx - 0.018 * w, y]]); c.fill(); }
  sk(c, cv(p, 0.45), lw, () => { seg(c, [L0 + 0.06 * w, top + 0.1 * w], [R0 - 0.06 * w, top + 0.1 * w]); for (const lx of [L0 + 0.035 * w, R0 - 0.035 * w]) seg(c, [lx + 0.014 * w, top + 0.12 * w], [lx + 0.012 * w, y - 0.02 * w]); }); // leg edges
  sk(c, cv(p, 0.7), lw, () => { c.rect(x - 0.18 * w, top + 0.025 * w, 0.36 * w, 0.06 * w); }); // drawer
  c.fillStyle = cv(p, 0.8); c.beginPath(); c.arc(x, top + 0.055 * w, 0.008 * w, 0, TAU); c.fill(); // drawer knob
  sk(c, cv(p, 0.35), lw * 0.8, () => { seg(c, [x - 0.17 * w, top + 0.06 * w], [x - 0.1 * w, top + 0.065 * w]); curve(c, [x + 0.2 * w, top + 0.04 * w], [x + 0.28 * w, top + 0.06 * w], [x + 0.4 * w, top + 0.05 * w]); }); // grain + crack
  // top slab (parallelogram) + front edge
  c.fillStyle = fill; poly(c, [[L0 - 0.02 * w, top], [R0 + 0.02 * w, top], [R0 + 0.02 * w + sh, top - dep], [L0 - 0.02 * w + sh, top - dep]]); c.fill();
  c.fillRect(L0 - 0.02 * w, top - 0.002 * w, w + 0.04 * w, th);
  sk(c, cv(p, 0.8), lw * 1.2, () => seg(c, [L0 - 0.02 * w, top], [R0 + 0.02 * w, top]));
  sk(c, cv(p, 0.35), lw * 0.8, () => { for (let i = 1; i < 4; i++) { const f = i / 4; seg(c, [L0 + sh * f, top - dep * f], [R0 + sh * f, top - dep * f]); } }); // planks
  sk(c, cv(p, 0.3), lw * 0.7, () => { for (let i = 0; i < 7; i++) { const xx = L0 + hash(i * 2.1 + sd) * w * 0.9, yy = top - dep * hash(i * 3.3 + sd); seg(c, [xx, yy], [xx + 0.06 * w, yy - 0.004 * w]); } }); // grain
  c.fillStyle = cv(p, 0.7); for (const q of [[L0 + 0.02 * w, top + 0.012 * w], [R0 - 0.02 * w, top + 0.012 * w], [x - 0.3 * w, top + 0.012 * w], [x + 0.3 * w, top + 0.012 * w]] as P2[]) { c.beginPath(); c.arc(q[0], q[1], 0.004 * w, 0, TAU); c.fill(); } // nail heads
  c.fillStyle = p.mode === "lit" ? "rgba(0,0,0,0)" : "rgba(0,0,0,0)"; // (no tint)
  c.fillStyle = fill; c.beginPath(); c.moveTo(R0 - 0.1 * w, top + th); c.lineTo(R0 - 0.06 * w, top + th); c.lineTo(R0 - 0.075 * w, top + th + 0.012 * w); c.fill(); // splinter
  c.fillStyle = tn(p, 1.4); for (let i = 0; i < 30; i++) { c.beginPath(); c.arc(L0 + hash(i * 1.3 + sd) * w + sh * 0.5, top - dep * hash(i * 2.7 + sd), 0.002 * w, 0, TAU); c.fill(); } // dust
  // pot (periuk) at the back, lid ajar, two loop handles
  const px = x + 0.04 * w + sh * 0.6, py = top - dep * 0.62, pr = 0.085 * w;
  if (o.pot !== false) {
    c.fillStyle = fill; c.beginPath(); c.moveTo(px - pr, py - 0.09 * w); c.lineTo(px + pr, py - 0.09 * w); c.quadraticCurveTo(px + pr * 1.05, py, px + pr * 0.8, py + 0.01 * w); c.lineTo(px - pr * 0.8, py + 0.01 * w); c.quadraticCurveTo(px - pr * 1.05, py, px - pr, py - 0.09 * w); c.fill();
    sk(c, fill, lw * 3, () => { c.ellipse(px - pr * 1.1, py - 0.07 * w, 0.02 * w, 0.012 * w, 0, 0, TAU); c.moveTo(px + pr * 1.1 + 0.02 * w, py - 0.07 * w); c.ellipse(px + pr * 1.1, py - 0.07 * w, 0.02 * w, 0.012 * w, 0, 0, TAU); });
    sk(c, st(p, 0.7), lw * 1.2, () => { c.ellipse(px, py - 0.09 * w, pr, 0.022 * w, 0, 0, PI); }); // rim
    sk(c, cv(p, 0.5), lw, () => { seg(c, [px - pr * 0.7, py - 0.06 * w], [px - pr * 0.5, py - 0.01 * w]); }); // shine
    c.fillStyle = fill; c.save(); c.translate(px + 0.02 * w, py - 0.1 * w); c.rotate(0.12); c.beginPath(); c.ellipse(0, 0, pr * 1.02, 0.024 * w, 0, PI, TAU); c.lineTo(pr, 0.004 * w); c.lineTo(-pr, 0.004 * w); c.fill(); c.beginPath(); c.ellipse(0, -0.024 * w, 0.014 * w, 0.008 * w, 0, 0, TAU); c.fill();
    sk(c, st(p, 0.6), lw, () => c.ellipse(0, 0, pr * 0.9, 0.018 * w, 0, PI * 1.1, PI * 1.6)); c.restore(); // lid ajar + knob
    steam(c, p, px - 0.05 * w, py - 0.1 * w, 0.06 * w, 0.32 * w, t, am, sd + 9);
  }
  // a glass of water at the back right
  const gx = R0 - 0.1 * w + sh * 0.7, gy = top - dep * 0.6; c.fillStyle = fill; poly(c, [[gx - 0.022 * w, gy - 0.07 * w], [gx + 0.022 * w, gy - 0.07 * w], [gx + 0.018 * w, gy], [gx - 0.018 * w, gy]]); c.fill();
  sk(c, st(p, 0.6), lw, () => { seg(c, [gx - 0.012 * w, gy - 0.06 * w], [gx - 0.01 * w, gy - 0.01 * w]); c.moveTo(gx + 0.02 * w, gy - 0.045 * w); c.lineTo(gx - 0.02 * w, gy - 0.045 * w); });
  // the two plates (front), each with its own steam
  const n = o.plates ?? 2, pl: [number, number][] = n >= 2 ? [[x - 0.23 * w, 1], [x + 0.2 * w, 2]] : [[x, 1]];
  for (const [qx, s2] of pl) { const qy = top - dep * 0.3; enamelPlate(c, p, qx, qy, 0.15 * w, fill, { t, seed: sd + s2 * 7 }); steam(c, p, qx + 0.03 * w, qy - 0.03 * w, 0.12 * w, 0.4 * w, t + s2 * 1.7, am * 0.9, sd + s2 * 13); }
  c.restore();
}
/** four fingertips curled around a door frame / wall edge (for peek: draw the body, then the wall that hides it, then this).
 *  (x, y) = the edge point at the middle finger, H = the figure height, dir = which way the fingers point (back into the room). */
export function frameFingers(c: C2, p: Pal, x: number, y: number, H: number, fill: string, dir: 1 | -1 = -1) {
  const u = H, lw = Math.max(0.8, 0.0034 * u); c.save(); c.fillStyle = fill;
  for (let i = 0; i < 4; i++) {
    const yy = y + (i - 1.5) * 0.0105 * u, len = (0.024 - Math.abs(i - 1.2) * 0.003) * u, a: P2 = [x - dir * 0.004 * u, yy], b: P2 = [x + dir * len, yy + 0.002 * u];
    tube(c, a, b, 0.0052 * u, 0.0045 * u);
    sk(c, cv(p, 0.7), lw * 0.7, () => { const k = lerp2(a, b, 0.55); seg(c, add(k, [0, -0.003 * u]), add(k, [0, 0.003 * u])); }); // knuckle crease
    sk(c, cv(p, 0.55), lw * 0.6, () => { c.moveTo(b[0] - dir * 0.006 * u, b[1] - 0.003 * u); c.quadraticCurveTo(b[0] - dir * 0.001 * u, b[1] - 0.002 * u, b[0] - dir * 0.002 * u, b[1] + 0.002 * u); }); // nail
  }
  c.restore();
}

// ================================================================ MAK YAH (73, Chabau, Jasin)
/** Where the hand meets the door frame for peek / emerge (fractions of H from the floor point, x along dir). Scenes place the frame
 *  edge at x + dir*fx*H, y - fy*H, or pass pose0.reachB to put the hand on their own frame. */
export const MAKCIK_FRAME = { peek: [0.1, 0.62] as P2, emerge: [-0.05, 0.6] as P2 };

/** Mak Yah: Malay woman, 73 (age "elder": slight stoop, slower gait), tudung (bawal style, pinned), long baju kurung kedah or blouse
 *  + batik kain, rubber kampung boots or selipar, optional rattan/plastic basket for vegetables (pucuk paku) and an empty parang sheath.
 *  act: walk (slow elder steps, basket on the arm), search (bent forward scanning the ground, one hand parting fronds), lost (standing,
 *  turning head slowly, hand at chest), sit (sitting on a step/floor, knees up, hands in lap, calm, slightly dazed), peek (standing
 *  half behind a door frame / wall edge, one hand on the frame, looking out), emerge (stepping out of a doorway, one hand on the frame,
 *  squinting at daylight, other hand at the chest), stand. dazed 0..1 = slower blinks, head tilt, unfocused gaze. basket = carry the basket. */
export type MakcikOpt = { t: number; act?: "walk" | "search" | "lost" | "sit" | "peek" | "emerge" | "stand"; dazed?: number; basket?: boolean; seed?: number };
/** NOTES: sit -> y = the seat (step / floor). walk / emerge use pose0.walk if given (else t-driven); move x by walkDistance(phase, H,
 *  { age: "elder", stride: 0.85 }) (emerge: stride 0.6) so the boots never slide. Basket defaults ON for walk / search / lost / stand.
 *  peek / emerge: the near hand rests on the frame at MAKCIK_FRAME (or pose0.reachB). The basket rides the far forearm for search /
 *  lost / peek / emerge, the near fist for walk / stand, and sits on the floor beside her for sit. */
export function makcik(c: C2, p: Pal, x: number, y: number, H: number, fill: string, pose0: SidePose, o: MakcikOpt): Joints {
  const act = o.act ?? "stand", t = o.t, sd = o.seed ?? 7, u = H, d = pose0.dir ?? 1, dz = clamp01(o.dazed ?? 0);
  const basket = o.basket ?? (act === "walk" || act === "search" || act === "lost" || act === "stand");
  const look: Look = { age: "elder", hairStyle: "tudung", fem: true, line: cv(p, 0.95) };
  const pose: SidePose = { age: "elder", idle: { t, seed: sd % 50, amount: 0.6 * (1 - 0.6 * dz) }, head: 0.06, curlF: 0.4, curlB: 0.4, stride: 0.85 };
  const W = (fx: number, fy: number): P2 => [x + d * fx * u, y - fy * u];
  let basketMode: "near" | "far" | "floor" | null = null;
  if (act === "walk") {
    const ph = pose0.walk ?? t * 3.2;
    Object.assign(pose, { walk: ph, head: 0.1, gait: "walk" });
    if (basket) { basketMode = "near"; Object.assign(pose, { gripB: "rope", holdAngB: PI / 2, reachB: W(0.07 + 0.012 * Math.sin(ph), 0.5 + 0.005 * Math.cos(ph * 2)) }); }
  } else if (act === "search") {
    const sw = Math.sin(t * 0.9);
    Object.assign(pose, { lean: 0.32, head: 0.42, gaze: -0.4, gripB: "open", curlB: 0.25, reachB: W(0.3 + 0.035 * sw, 0.47 + 0.02 * Math.cos(t * 0.9)), gripF: "relaxed", reachF: W(0.1, 0.58) });
    if (basket) basketMode = "far";
  } else if (act === "lost") {
    Object.assign(pose, { head: 0.04 + 0.1 * Math.sin(t * 0.45), look: 0.03 * Math.sin(t * 0.7), gaze: 0.2 * Math.sin(t * 0.5 + 1), gripB: "relaxed", curlB: 0.6, reachB: W(0.105, 0.69 + 0.004 * Math.sin(t * 1.4)), gripF: "relaxed", reachF: W(0.04, 0.54), breath: (t * TAU) / 2.8 });
    if (basket) basketMode = "far";
  } else if (act === "sit") {
    Object.assign(pose, { posture: "kneesUp", lean: -0.04, head: 0.14, curlF: 0.55, curlB: 0.55, idle: { t, seed: sd % 50, amount: 0.35 } });
    if (basket) basketMode = "floor";
  } else if (act === "peek") {
    const [fx, fy] = MAKCIK_FRAME.peek;
    Object.assign(pose, { lean: 0.2, head: -0.14, gaze: 0.1, gripB: "open", curlB: 0.55, reachB: W(fx, fy), gripF: "fist", reachF: W(0.1, 0.7), breath: (t * TAU) / 2.2, idle: { t, seed: sd % 50, amount: 0.35 } });
    if (basket) basketMode = "far";
  } else if (act === "emerge") {
    const [fx, fy] = MAKCIK_FRAME.emerge;
    Object.assign(pose, { walk: pose0.walk ?? t * 2.0, stride: 0.6, head: -0.06, eye: 0.5, gripB: "open", curlB: 0.5, reachB: W(fx, fy), gripF: "relaxed", curlF: 0.6, reachF: W(0.1, 0.68) });
    if (basket) basketMode = "far";
  } else {
    Object.assign(pose, { curlF: 0.45 });
    if (basket) { basketMode = "near"; Object.assign(pose, { gripB: "rope", holdAngB: PI / 2, reachB: W(0.07, 0.5) }); }
  }
  if (dz > 0) { pose.head = (pose.head ?? 0) + 0.1 * dz + 0.03 * dz * Math.sin(t * 0.6); pose.eye = Math.max(pose.eye ?? 0, 0.3 * dz + 0.15 * dz * Math.max(0, Math.sin(t * 0.8))); pose.gaze = (pose.gaze ?? 0) - 0.5 * dz; pose.jaw = 0.06 * dz; }
  Object.assign(pose, pose0);
  // second pass: hands in the lap when seated
  if (act === "sit" && (!pose0.reachB || !pose0.reachF)) {
    const J1 = sideJoints(x, y, H, pose, look), L1 = J1.local, F1 = frame(J1, look);
    if (!pose0.reachB) pose.reachB = toW(F1, add(lerp2(L1.LB.h, L1.LB.k, 0.7), [0.0, -0.028 * u]));
    if (!pose0.reachF) pose.reachF = toW(F1, add(lerp2(L1.LF.h, L1.LF.k, 0.55), [0.0, -0.03 * u]));
    pose.gripB = pose.gripB ?? "relaxed"; pose.gripF = pose.gripF ?? "relaxed";
  }
  const J0 = sideJoints(x, y, H, pose, look), F0 = frame(J0, look);
  const sw = (J0.local.walking ? 0.007 : 0.003) * u * Math.sin((pose.walk ?? t * 1.1) * (J0.local.walking ? 2 : 1) + sd);
  const top = topPoly(F0, 0.12, 0.01, sw * 0.4);
  const kain = skirtPoly(F0, standing(F0) ? 0.84 : 0.8, sw);
  const bs = 0.13 * u; // basket rim width
  // ---- behind: basket on the far forearm, kain, long kurung, far sleeve
  if (basketMode === "far") {
    const A = J0.local.AF, q = toW(F0, lerp2(A.el, A.ha, 0.3));
    rattanBasket(c, p, q[0], q[1] + 0.006 * u, bs * 0.95, fill, { t, seed: sd, tilt: -0.08 * d + 0.03 * Math.sin(t * 1.1) });
  }
  loc(c, F0, () => { c.fillStyle = fill; spoly(c, kain.pts); c.fill(); spoly(c, top.pts); c.fill(); farSleeve(c, F0); });
  const J = sideFigure(c, x, y, H, fill, look, pose), F = frame(J, look), L = J.local, lw = F.lw;
  loc(c, F, () => {
    for (const G of [L.LF, L.LB]) bootOnLeg(c, p, F, G, fill);
    c.save(); spoly(c, kain.pts); c.fillStyle = fill; c.fill(); c.restore(); // kain over the boot shafts
    // batik kain: tint, front wrap fold, pleats, motifs (leaf + dot clusters, lereng waves) and a pucuk rebung border at the hem
    c.save(); noArm(c, F); spoly(c, kain.pts); c.clip(); c.fillStyle = tn(p, 0.9); c.fill();
    const [hb, hm, hf] = kain.hem, hU: P2 = [0, -0.012 * u], hU2: P2 = [0, -0.045 * u];
    sk(c, cv(p, 0.8), lw, () => { curve(c, add(hb, hU), add(hm, hU), add(hf, hU)); curve(c, add(hb, hU2), add(hm, hU2), add(hf, hU2)); });
    sk(c, cv(p, 0.7), lw * 0.85, () => { const N = 9; for (let i = 0; i < N; i++) { const a = add(qpt(hb, hm, hf, i / N), hU), b = add(qpt(hb, hm, hf, (i + 1) / N), hU), m = add(qpt(hb, hm, hf, (i + 0.5) / N), hU2); c.moveTo(a[0], a[1]); c.lineTo(m[0], m[1] + 0.004 * u); c.lineTo(b[0], b[1]); } }); // pucuk rebung
    sk(c, cv(p, 0.45), lw * 0.75, () => { for (let r = 0; r < 4; r++) { const y0 = -0.07 * u + r * 0.075 * u; const a = F.pp(-0.1, 0.06 + r * 0.075); c.moveTo(a[0], a[1]); for (let i = 1; i <= 8; i++) { const q = F.pp(-0.1 + i * 0.026, 0.06 + r * 0.075 - i * 0.012); c.quadraticCurveTo(q[0] - 0.008 * u, q[1] + (i % 2 ? 0.01 : -0.01) * u + y0 * 0, q[0], q[1]); } } }); // lereng waves
    c.fillStyle = cv(p, 0.6); for (let i = 0; i < 16; i++) { const q = lerp2(lerp2(F.pp(-0.08, 0.04), F.pp(0.07, 0.04), hash(i * 2.7 + sd)), lerp2(hb, hf, hash(i * 5.3 + sd)), 0.1 + 0.75 * hash(i * 1.9 + 4)); c.save(); c.translate(q[0], q[1]); c.rotate(hash(i + sd) * 3); c.beginPath(); c.ellipse(0, 0, 0.007 * u, 0.0028 * u, 0, 0, TAU); c.fill(); c.beginPath(); c.arc(0.009 * u, 0, 0.0018 * u, 0, TAU); c.fill(); c.restore(); } // leaf + dot motifs
    if (standing(F)) sk(c, cv(p, 0.65), lw, () => { const a = F.pp(0.06, -0.02); curve(c, a, add(lerp2(a, hf, 0.5), [sw * 0.5 - 0.006 * u, 0]), add(hf, [-0.004 * u, -0.006 * u])); }); // front wrap fold
    c.restore();
    // long baju kurung kedah: tint, small floral print, neckline + side slit, hem, waist creases; clipped off the near arm
    c.save(); noArm(c, F); spoly(c, top.pts); c.clip(); c.fillStyle = tn(p, 1.25); c.fill();
    sk(c, cv(p, 0.9), lw, () => {
      curve(c, top.hem[0], top.hem[1], top.hem[2]);
      curve(c, F.tp(0.03, -0.03), F.tp(0.052, -0.006), F.tp(0.074, -0.012)); seg(c, F.tp(0.066, -0.01), F.tp(0.07, 0.045)); // collar + front opening
      const hb2 = top.hem[0]; seg(c, hb2, add(hb2, [0.014 * u, -0.05 * u])); // side slit
      seg(c, F.tp(-0.06, 0.03), F.pp(-0.075, -0.01)); // side seam
    });
    c.fillStyle = cv(p, 0.95); for (const k of [0.08, 0.14, 0.2]) { const q = F.tp(0.074, k); c.beginPath(); c.arc(q[0], q[1], 0.0028 * u, 0, TAU); c.fill(); } // kerongsang studs
    c.fillStyle = cv(p, 0.62); for (let i = 0; i < 30; i++) { const q = lerp2(F.tp(-0.07 + hash(i * 3.7 + sd) * 0.14, 0.02 + hash(i * 6.1 + sd) * 0.3), add(lerp2(top.hem[0], top.hem[2], hash(i * 2.2 + sd)), [0, -0.01 * u]), hash(i * 4.9 + sd) * 0.35); flower(c, q, 0.0032 * u); }
    sk(c, cv(p, 0.5), lw * 0.8, () => { curve(c, F.tp(-0.05, 0.21), F.tp(0.0, 0.225), F.tp(0.06, 0.21)); curve(c, F.tp(-0.04, 0.245), F.tp(0.02, 0.255), F.tp(0.065, 0.24)); });
    c.restore();
    // cloth belt over the kurung at the waist + a knot with tails at the front
    c.save(); noArm(c, F);
    const b0 = F.pp(-0.094, -0.07), b1 = F.pp(0.086, -0.075), b2 = F.pp(0.088, -0.05), b3 = F.pp(-0.096, -0.045);
    c.fillStyle = fill; poly(c, [b0, b1, b2, b3]); c.fill();
    sk(c, cv(p, 0.85), lw, () => { seg(c, b0, b1); seg(c, b3, b2); });
    sk(c, cv(p, 0.5), lw * 0.7, () => { for (let i = 1; i < 7; i++) { const a = lerp2(b0, b1, i / 7), e = lerp2(b3, b2, i / 7 + 0.03); seg(c, a, e); } }); // cloth twists
    const kn = F.pp(0.06, -0.06); c.fillStyle = fill; c.beginPath(); c.ellipse(kn[0], kn[1], 0.012 * u, 0.009 * u, 0.3, 0, TAU); c.fill();
    for (const [ox, ln] of [[-0.004, 0.06], [0.008, 0.048]] as [number, number][]) { const a = add(kn, [ox * u, 0.006 * u]), e = add(a, [ox * u * 0.6 + sw * 0.6, ln * u]); c.fillStyle = fill; tube(c, a, e, 0.005 * u, 0.0035 * u); sk(c, cv(p, 0.55), lw * 0.7, () => seg(c, add(a, [0.002 * u, 0.004 * u]), add(e, [0.001 * u, -0.004 * u]))); }
    sk(c, cv(p, 0.8), lw * 0.8, () => { c.ellipse(kn[0], kn[1], 0.011 * u, 0.008 * u, 0.3, 0, TAU); });
    c.restore();
    // EMPTY parang sheath (sarung parang) hung from the belt at the back hip: wooden, widening to a rounded tip, rattan bindings,
    // the open mouth shows nothing inside (no handle) - the parang she went back for
    c.save(); noArm(c, F);
    const sa = F.pp(-0.072, -0.05), dirV = unit(Rv([-0.16, 1], L.pel + (standing(F) ? 0.04 * Math.sin((pose.walk ?? t) * 2) : 0.35))), [, nn] = [dirV, [-dirV[1], dirV[0]] as P2];
    const sb = add(sa, dirV, 0.13 * u);
    c.fillStyle = fill; sk(c, fill, lw * 2, () => seg(c, add(sa, dirV, -0.02 * u), F.pp(-0.08, -0.07))); // hanging loop
    poly(c, [add(sa, nn, 0.016 * u), add(lerp2(sa, sb, 0.7), nn, 0.021 * u), add(sb, nn, 0.024 * u), add(sb, nn, -0.008 * u), add(lerp2(sa, sb, 0.7), nn, -0.014 * u), add(sa, nn, -0.014 * u)]); c.fill();
    c.beginPath(); c.arc(add(sb, nn, 0.008 * u)[0], add(sb, nn, 0.008 * u)[1], 0.016 * u, 0, TAU); c.fill(); // rounded tip
    sk(c, cv(p, 0.7), lw * 0.9, () => { poly(c, [add(sa, nn, 0.013 * u), add(lerp2(sa, sb, 0.7), nn, 0.017 * u), add(sb, nn, 0.02 * u)], false); seg(c, add(sa, nn, -0.012 * u), add(lerp2(sa, sb, 0.7), nn, -0.012 * u)); }); // rim
    sk(c, cv(p, 0.95), lw * 1.2, () => { for (const k of [0.12, 0.45, 0.78]) { const q = lerp2(sa, sb, k), w0 = (0.014 + 0.004 * k) * u; seg(c, add(q, nn, w0), add(q, nn, -w0 + 0.002 * u)); seg(c, add(add(q, nn, w0), dirV, 0.006 * u), add(add(q, nn, -w0 + 0.002 * u), dirV, 0.006 * u)); } }); // rattan bindings
    sk(c, cv(p, 0.35), lw * 0.7, () => { seg(c, add(lerp2(sa, sb, 0.2), nn, 0.004 * u), add(lerp2(sa, sb, 0.4), nn, 0.006 * u)); seg(c, add(lerp2(sa, sb, 0.55), nn, 0.0), add(lerp2(sa, sb, 0.7), nn, 0.002 * u)); }); // grain
    sk(c, cv(p, 1), lw * 1.3, () => { c.ellipse(sa[0], sa[1], 0.014 * u, 0.004 * u, Math.atan2(nn[1], nn[0]), 0, TAU); }); // open, empty mouth
    c.restore();
    // near sleeve: long sleeve with a cuff + elbow creases
    const A = L.AB, [va, na] = nrm(A.el, A.ha), cf = lerp2(A.el, A.ha, 0.86);
    sk(c, cv(p, 0.85), lw, () => { seg(c, add(cf, na, 0.017 * u), add(cf, na, -0.017 * u)); curve(c, add(A.el, na, 0.016 * u), add(A.el, va, 0.006 * u), add(lerp2(A.el, A.ha, 0.2), na, -0.01 * u)); seg(c, lerp2(A.sh, A.el, 0.3), lerp2(A.sh, A.el, 0.75)); });
    c.fillStyle = cv(p, 0.55); for (let i = 0; i < 5; i++) flower(c, lerp2(lerp2(A.sh, A.el, 0.2 + 0.15 * i), cf, hash(i * 3.3 + sd) * 0.6), 0.003 * u);
  });
  // bawal tudung: the longer pointed front drape over the chest (pinned under the chin), stiff starched front edge, fold lines
  loc(c, F, () => {
    c.save(); noArm(c, F); c.fillStyle = fill;
    const hw = 0.004 * u * L.hairSway, gl = L.lean * 0.35; // the drape hangs with gravity, not with the torso lean
    const tq = (tx: number, ty: number): P2 => add(L.sh, Rv([tx * u * F.wd, ty * u], gl + (L.lean - gl) * clamp01(1 - ty * 6)));
    spoly(c, [F.hp(0.3, 0.62), tq(0.088 + hw * 0.01, 0.06), tq(0.06, 0.2), tq(0.02 + hw * 0.01, 0.27), tq(-0.04, 0.2), tq(-0.085, 0.08), F.tp(-0.07, -0.01), F.hp(-0.5, 0.6)]); c.fill();
    sk(c, cv(p, 0.85), lw, () => { const a = tq(0.084, 0.07), m = tq(0.07, 0.2), e = tq(0.02, 0.268); curve(c, a, m, e); curve(c, e, tq(-0.03, 0.22), tq(-0.07, 0.12)); }); // hem
    sk(c, cv(p, 0.5), lw * 0.8, () => { curve(c, F.hp(0.2, 0.7), tq(0.04, 0.1), tq(0.02, 0.24)); curve(c, F.hp(-0.1, 0.7), tq(-0.02, 0.1), tq(-0.03, 0.2)); curve(c, F.hp(0.3, 0.66), tq(0.07, 0.08), tq(0.06, 0.17)); }); // drape folds
    c.restore();
  });
  hd(c, F, (k) => {
    const l1 = lw * k;
    sk(c, cv(p, 0.95), l1 * 1.1, () => { c.moveTo(0.54, -0.33); c.quadraticCurveTo(0.6, -0.28, 0.56, -0.22); c.moveTo(0.52, -0.36); c.quadraticCurveTo(0.24, -0.48, -0.08, -0.46); }); // starched front edge + stitch
    sk(c, cv(p, 0.5), l1, () => { c.moveTo(-0.6, -0.2); c.quadraticCurveTo(-0.52, 0.2, -0.3, 0.5); c.moveTo(-0.3, -0.5); c.quadraticCurveTo(-0.3, -0.1, -0.12, 0.3); }); // tudung folds
    c.fillStyle = cv(p, 1); c.beginPath(); c.arc(0.3, 0.6, 0.035, 0, TAU); c.fill(); sk(c, cv(p, 0.9), l1, () => { c.moveTo(0.28, 0.58); c.lineTo(0.2, 0.66); }); // pin under the chin
    sk(c, cv(p, 0.8), l1 * 0.9, () => { c.moveTo(0.41, 0.272); c.quadraticCurveTo(0.395, 0.268, 0.385, 0.25); c.moveTo(0.3, 0.1); c.quadraticCurveTo(0.33, 0.18, 0.38, 0.21); c.moveTo(0.44, -0.04); c.lineTo(0.47, -0.02); }); // gentle smile, soft round cheek, laugh line
  }, false);
  // basket in the near fist (handle through the grip) or on the floor beside her
  if (basketMode === "near" && !pose0.reachB) {
    const an = handAnchor(J, "B"), tilt = J.local.walking ? 0.06 * Math.sin((pose.walk ?? 0) + 1.2) : 0.02 * Math.sin(t * 0.8);
    rattanBasket(c, p, an.x, an.y, bs, fill, { t, seed: sd, tilt }); drawGripFingers(c, J, "B", fill);
  } else if (basketMode === "floor") {
    const q = W(0.34, 0); rattanBasket(c, p, q[0], q[1] - 0.075 * u, bs * 0.95, fill, { t, seed: sd, handle: false });
    c.fillStyle = fill; c.beginPath(); c.ellipse(q[0], q[1] - 0.002 * u, 0.06 * u, 0.006 * u, 0, 0, TAU); c.fill();
  }
  return J;
}
