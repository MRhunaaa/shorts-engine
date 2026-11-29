// CAST for Horror10 "Batu Putih" (Tinta Suluh 07). Reuses the horror8 rig4 cast (penyelamat = Bomba/STORM, penduduk = Orang Asli men
// (seed variants; old = Tok Batin), kawan = expedition hikers / malim gunung, phoneHands, bunga) + ONE new character: jaslinda().
// CONTRACT: jaslinda's signature is FIXED. Built on RIG v4 with the horror8 stanley() technique: garment silhouettes behind the body ->
// sideFigure() (tudung, rig hands with grips) -> carved garment detail clipped off the near arm -> props (rain-covered pack, trekking pole,
// stick, plastic bag) -> the rig's front fingers over held objects. Deterministic (hash + t).
import { C2, Pal, hash } from "../horror1/paint";
import { sideFigure, sideJoints, bodyPolys, drawGripFingers, handAnchor, strideLength, GAITS } from "../shared/rig4";
import type { SidePose, Joints, Look } from "../shared/rig4";
export * from "../horror8/cast";

// ---------------------------------------------------------------- helpers (private copies of the horror8 cast toolkit)

type P2 = [number, number];
type Loc = Joints["local"]; type LegL = Loc["LF"]; type ArmL = Loc["AB"];
const TAU = Math.PI * 2;
const isLit = (p: Pal) => p.mode === "lit";
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
/** carved line colour */
const cv = (p: Pal, a = 1) => (isLit(p) ? `rgba(228,212,178,${Math.min(1, 0.62 * a).toFixed(3)})` : `rgba(84,104,142,${Math.min(1, 0.3 * a).toFixed(3)})`);
/** material tint over the silhouette */
const tn = (p: Pal, a = 1) => (isLit(p) ? `rgba(228,212,178,${(0.12 * a).toFixed(3)})` : `rgba(70,90,128,${(0.1 * a).toFixed(3)})`);
/** retro-reflective tape */
const refl = (p: Pal, a = 1) => (isLit(p) ? `rgba(250,244,224,${(0.92 * a).toFixed(3)})` : `rgba(140,160,196,${(0.42 * a).toFixed(3)})`);
const add = (a: P2, b: P2, k = 1): P2 => [a[0] + b[0] * k, a[1] + b[1] * k];
const sub = (a: P2, b: P2): P2 => [a[0] - b[0], a[1] - b[1]];
const lerp2 = (a: P2, b: P2, k: number): P2 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
const unit = (v: P2): P2 => { const L = Math.hypot(v[0], v[1]) || 1; return [v[0] / L, v[1] / L]; };
const rotv = (a: number): P2 => [Math.sin(a), Math.cos(a)]; // angle from straight down
const Rv = (v: P2, th: number): P2 => { const c = Math.cos(th), s = Math.sin(th); return [v[0] * c - v[1] * s, v[0] * s + v[1] * c]; };
const nrm = (a: P2, b: P2): [P2, P2] => { const v = unit(sub(b, a)); return [v, [-v[1], v[0]]]; };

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
/** band across a limb at k (0..1 from a to b), width w along the limb, half-thickness r0 */
const bandP = (a: P2, b: P2, k: number, w: number, r0: number): P2[] => { const [v, n] = nrm(a, b), q = lerp2(a, b, k); return [add(add(q, v, -w / 2), n, r0), add(add(q, v, w / 2), n, r0), add(add(q, v, w / 2), n, -r0), add(add(q, v, -w / 2), n, -r0)]; };
function solid(fill: string): [string, number] {
  const m = /^rgba\(([^)]+)\)$/.exec(fill.replace(/\s/g, "")); if (!m) return [fill, 1];
  const q = m[1].split(","); return [`rgb(${q[0]},${q[1]},${q[2]})`, q.length > 3 ? parseFloat(q[3]) : 1];
}
const slowBlink = (t: number, k: number) => { const q = ((t % 5.3) + 5.3) % 5.3; return k * (q < 0.9 ? Math.sin((Math.PI * q) / 0.9) : 0); };

// ---------------------------------------------------------------- body frames (LOCAL = figure space, facing +x, origin at (x, y))
type Fr = { J: Joints; L: Loc; u: number; d: number; wd: number; lw: number; hp: (hx: number, hy: number) => P2; tp: (tx: number, ty: number) => P2; pp: (tx: number, ty: number) => P2 };
function frame(J: Joints, look: Look): Fr {
  const L = J.local, u = J.u, wd = L.P.wd * (look.thin ? 0.88 : 1) * (look.fem ? 0.93 : 1);
  return { J, L, u, d: J.d, wd, lw: Math.max(0.8, 0.0028 * u),
    hp: (hx, hy) => add(L.head, Rv([hx * L.HS, hy * L.HS], L.headPitch)),
    tp: (tx, ty) => add(L.sh, Rv([tx * u * wd, ty * u], L.lean)),
    pp: (tx, ty) => add(L.hip, Rv([tx * u * wd, ty * u], L.pel)) };
}
function loc(c: C2, F: Fr, fn: () => void) { c.save(); c.translate(F.J.x, F.J.y); c.scale(F.d, 1); fn(); c.restore(); }
/** head frame (ear at origin, face +x, crown ≈ -0.64, chin ≈ +0.49); fn gets k = px -> head units */
function hd(c: C2, F: Fr, fn: (k: number) => void, clipArm = true) { loc(c, F, () => { const L = F.L; if (clipArm) noArm(c, F); c.translate(L.head[0], L.head[1]); c.rotate(L.headPitch); c.scale(L.HS, L.HS); fn(1 / L.HS); }); }
const toL = (F: Fr, w: P2): P2 => [(w[0] - F.J.x) * F.d, w[1] - F.J.y];
const toLs = (F: Fr, ws: P2[]) => ws.map((w) => toL(F, w));
const toW = (F: Fr, q: P2): P2 => [F.J.x + F.d * q[0], F.J.y + q[1]];
const standing = (F: Fr) => F.L.posture === "stand" || F.L.posture === "lie";
/** clip OUT the near arm (+ hand + held object) so torso carvings never run over it */
function noArm(c: C2, F: Fr) {
  const u = F.u, w = F.wd, A = F.L.AB;
  const cutQ = (pts: P2[]) => { c.beginPath(); c.rect(-1e5, -1e5, 2e5, 2e5); pts.forEach((q, i) => (i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]))); c.closePath(); c.clip("evenodd"); };
  const cutC = (q: P2, r: number) => { c.beginPath(); c.rect(-1e5, -1e5, 2e5, 2e5); c.moveTo(q[0] + r, q[1]); c.arc(q[0], q[1], r, 0, TAU); c.clip("evenodd"); };
  cutQ(quadP(A.sh, A.el, 0.031 * u * w, 0.025 * u * w)); cutQ(quadP(A.el, A.ha, 0.025 * u * w, 0.019 * u * w)); cutC(A.el, 0.024 * u * w); cutC(A.sh, 0.031 * u * w);
  const v = rotv(A.h), n: P2 = [-v[1], v[0]], hl = A.hl;
  cutQ([add(add(A.ha, v, -0.2 * hl), n, 0.55 * hl), add(add(A.ha, v, 1.1 * hl), n, 0.55 * hl), add(add(A.ha, v, 1.1 * hl), n, -0.55 * hl), add(add(A.ha, v, -0.2 * hl), n, -0.55 * hl)]);
  if (A.wrap) { const Wr = A.wrap, Ln = Math.max(Wr.len, 0.06 * u); cutQ(quadP(add(Wr.oc, Wr.A, -0.6 * Ln), add(Wr.oc, Wr.A, 0.6 * Ln), Wr.r + 0.012 * u, Wr.r + 0.012 * u)); }
}
/** a garment piece drawn ON the near arm (short sleeve): fill + pale rim where it lies over the body */
function nearPiece(c: C2, p: Pal, F: Fr, pts: P2[], fill: string, body: P2[]) {
  c.save(); spoly(c, body); c.clip(); spoly(c, pts); c.strokeStyle = cv(p, 0.75); c.lineWidth = Math.max(1.4, 0.0045 * F.u); c.stroke(); c.restore();
  c.fillStyle = fill; spoly(c, pts); c.fill();
}
/** tunic/tee: torso + a hem `len`×H below the hip that follows the thighs */
function topPoly(F: Fr, len: number, flare: number, sw = 0): { pts: P2[]; hem: P2[] } {
  const L = F.L, u = F.u, T = L.P.T * u, f = clamp01((len * u) / T);
  const th = (G: LegL) => { const [v] = nrm(G.h, G.k), n: P2 = [v[1], -v[0]], q = lerp2(G.h, G.k, f), w = (0.05 + flare) * u * F.wd; return { b: add(q, n, -w), fr: add(q, n, w) }; };
  const a = th(L.LF), b = th(L.LB), back = add(a.b[0] < b.b[0] ? a.b : b.b, [sw * 0.6, 0]), front = add(a.fr[0] > b.fr[0] ? a.fr : b.fr, [sw, 0]);
  const mid = add(lerp2(back, front, 0.5), standing(F) ? [0, 0.006 * u] : [0, 0]);
  const pts: P2[] = [F.tp(0.034, -0.034), F.tp(-0.042, -0.034), F.tp(-0.076, 0.04), F.tp(-0.072, 0.15), F.pp(-0.082 - flare * 0.4, 0.0), back, mid, front, F.pp(0.072 + flare * 0.4, -0.02), F.tp(0.072, 0.17), F.tp(0.08, 0.075), F.tp(0.06, 0.0)];
  return { pts, hem: [back, mid, front] };
}
function hemLine(c: C2, hem: P2[], off: P2) { const [b, m, f] = hem; curve(c, add(b, off), add(m, off), add(f, off)); }
function trousersBehind(c: C2, F: Fr, look: Look, ease = 1.14) { const BP = bodyPolys(F.J, look, ease); for (const tr of [BP.trouserF, BP.trouserB]) { spoly(c, toLs(F, tr.thigh)); c.fill(); spoly(c, toLs(F, tr.shin)); c.fill(); } }
function farSleeve(c: C2, F: Fr, long: boolean) { const A = F.L.AF, u = F.u; if (long) { spoly(c, quadP(A.sh, A.el, 0.031 * u, 0.026 * u)); c.fill(); spoly(c, quadP(A.el, lerp2(A.el, A.ha, 0.93), 0.026 * u, 0.02 * u)); c.fill(); } else { spoly(c, quadP(A.sh, lerp2(A.sh, A.el, 0.55), 0.031 * u, 0.028 * u)); c.fill(); } }
/** world torso polygon (local) for clipping strap carvings */
const torsoL = (F: Fr) => toLs(F, bodyPolys(F.J, {}, 1.02).torso);
/** near trouser-leg carving: side seam, knee crease, cuff */
function trouserCarve(c: C2, p: Pal, F: Fr, cuffK = 0.88) {
  const G = F.L.LB, u = F.u, [v1, n1] = nrm(G.h, G.k), [v2, n2] = nrm(G.k, G.a);
  sk(c, cv(p, 0.6), F.lw, () => { seg(c, lerp2(G.h, G.k, 0.15), G.k); seg(c, G.k, lerp2(G.k, G.a, cuffK - 0.02)); const cf = lerp2(G.k, G.a, cuffK); seg(c, add(cf, n2, 0.024 * u), add(cf, n2, -0.024 * u)); });
  sk(c, cv(p, 0.45), F.lw, () => { curve(c, add(G.k, n1, 0.022 * u), add(G.k, v1, 0.01 * u), add(G.k, n2, -0.02 * u)); curve(c, add(add(G.k, n1, 0.018 * u), v1, -0.03 * u), add(G.k, n1, 0.006 * u), add(add(G.k, n2, 0.016 * u), v2, 0.02 * u)); });
}
/** a near short sleeve on the upper arm */
function nearShortSleeve(c: C2, p: Pal, F: Fr, fill: string, body: P2[], k = 0.55) {
  const A = F.L.AB, u = F.u, e = lerp2(A.sh, A.el, k), [, na] = nrm(A.sh, A.el);
  nearPiece(c, p, F, quadP(lerp2(A.sh, A.el, -0.05), e, 0.03 * u, 0.028 * u), fill, body);
  sk(c, cv(p, 0.9), F.lw, () => { seg(c, add(e, na, 0.028 * u), add(e, na, -0.028 * u)); seg(c, add(lerp2(A.sh, A.el, 0.3), na, 0.02 * u), add(lerp2(A.sh, A.el, 0.42), na, -0.008 * u)); });
}
/** near long sleeve carvings: cuff, elbow crease, seam */
function nearLongSleeve(c: C2, p: Pal, F: Fr, cuffK = 0.9) {
  const A = F.L.AB, u = F.u, [v, n] = nrm(A.el, A.ha), cf = lerp2(A.el, A.ha, cuffK);
  sk(c, cv(p, 0.85), F.lw, () => { seg(c, add(cf, n, 0.017 * u), add(cf, n, -0.017 * u)); seg(c, lerp2(A.sh, A.el, 0.25), lerp2(A.sh, A.el, 0.8)); curve(c, add(A.el, n, 0.016 * u), add(A.el, v, 0.006 * u), add(lerp2(A.el, A.ha, 0.2), n, -0.012 * u)); });
}

// ---------------------------------------------------------------- feet
function footT(F: Fr, G: LegL) {
  const u = F.u, h = F.L.P.ank * u, fs = G.fs, ft = G.ft, tb = ft < 0 ? -ft * (G.contact ? 1 : 0.6) : 0, bl: P2 = [0.07 * u * fs, h - 0.006 * u];
  return { h, fs, T: (x: number, y: number): P2 => (tb && x > bl[0] ? add(bl, Rv([x - bl[0], y - bl[1]], -tb)) : [x, y]) };
}
function inFoot(c: C2, G: LegL, fn: () => void) { c.save(); c.translate(G.a[0], G.a[1]); c.rotate(-G.ft); fn(); c.restore(); }
const seated = (F: Fr) => F.L.posture === "seiza" || F.L.posture === "kneel";
/** trail shoe: chunky lugged sole, toe bumper, padded collar, laces; mud 0..1 */
function hikingShoe(c: C2, p: Pal, F: Fr, G: LegL, fill: string, mud = 0) {
  if (seated(F)) return;
  const u = F.u, { h, fs, T } = footT(F, G), w = F.lw * 0.9, X = (v: number) => v * u * fs;
  c.fillStyle = fill; tube(c, lerp2(G.k, G.a, 0.86), G.a, 0.022 * u * F.wd, 0.022 * u * F.wd);
  inFoot(c, G, () => {
    c.fillStyle = fill; poly(c, [[X(-0.024), -0.024 * u], [X(-0.043), -0.006 * u], [X(-0.044), h], T(X(0.112), h), T(X(0.12), h - 0.014 * u), T(X(0.1), h - 0.03 * u), T(X(0.06), h - 0.036 * u), [X(0.026), -0.02 * u]]); c.fill();
    sk(c, cv(p, 0.95), w, () => { const a = T(X(0.116), h - 0.013 * u); c.moveTo(X(-0.043), h - 0.013 * u); c.lineTo(a[0], a[1]); }); // midsole
    sk(c, cv(p, 0.6), w * 0.8, () => { for (let i = 0; i < 8; i++) { const q = T(X(-0.036 + i * 0.019), h - 0.0005 * u), e = T(X(-0.031 + i * 0.019), h - 0.007 * u); seg(c, q, e); } }); // lugs
    sk(c, cv(p, 0.8), w, () => { const a = T(X(0.084), h - 0.013 * u), m = T(X(0.108), h - 0.028 * u), e = T(X(0.118), h - 0.014 * u); curve(c, a, m, e); }); // toe bumper
    sk(c, cv(p, 0.75), w * 0.85, () => { for (let i = 0; i < 4; i++) { const f = i / 3, q: P2 = [X(0.022 + f * 0.04), -0.016 * u + f * 0.014 * u]; seg(c, add(q, [-0.006 * u, 0]), add(q, [0.007 * u, 0.007 * u])); seg(c, add(q, [0.007 * u, 0]), add(q, [-0.005 * u, 0.007 * u])); } }); // laces
    sk(c, cv(p, 0.55), w, () => { c.moveTo(X(-0.04), -0.004 * u); c.quadraticCurveTo(X(-0.01), 0.004 * u, X(0.022), -0.014 * u); c.moveTo(X(-0.043), 0.004 * u); c.lineTo(X(-0.048), -0.016 * u); }); // collar + heel tab
    if (mud > 0.05) { c.fillStyle = cv(p, 0.55 * mud); for (let i = 0; i < 6; i++) { c.beginPath(); c.ellipse(X(-0.02 + hash(i * 3.7) * 0.12), h - 0.018 * u - hash(i * 5.1) * 0.012 * u, 0.006 * u, 0.0022 * u, hash(i) * 2, 0, TAU); c.fill(); } }
  });
  const q = lerp2(G.k, G.a, 0.84), [, n] = nrm(G.k, G.a); sk(c, cv(p, 0.7), w, () => seg(c, add(q, n, 0.022 * u), add(q, n, -0.022 * u))); // sock top
}
/** exhaustion marks on the face: cracked lips, scratches, sweat-dried streaks */
function weakFace(c: C2, p: Pal, F: Fr, wk: number) {
  if (wk < 0.15) return;
  hd(c, F, (k) => {
    sk(c, cv(p, 0.95 * wk), F.lw * k, () => { for (let i = 0; i < 3; i++) { const x0 = 0.42 + i * 0.025; c.moveTo(x0, 0.255); c.lineTo(x0 + 0.008, 0.29); } }); // cracked lips
    sk(c, cv(p, 0.7 * wk), F.lw * k * 0.8, () => { c.moveTo(0.2, 0.0); c.lineTo(0.3, 0.06); c.moveTo(0.18, 0.08); c.lineTo(0.26, 0.12); c.moveTo(0.3, -0.24); c.lineTo(0.38, -0.2); c.moveTo(0.36, 0.02); c.quadraticCurveTo(0.34, 0.12, 0.32, 0.2); }); // scratches, dried streak
    c.fillStyle = cv(p, 0.6 * wk); for (let i = 0; i < 8; i++) { c.beginPath(); c.arc(0.08 + hash(i * 9.1) * 0.3, -0.1 + hash(i * 3.3) * 0.4, 0.012, 0, TAU); c.fill(); }
  });
}

// ---------------------------------------------------------------- props on the body
/** hiking backpack on the back (LOCAL, after the figure, near arm clipped out): body, lid, pockets, compression straps, bottle in the near
 *  side mesh pocket (or hanging empty from the shoulder strap when weak > 0.6), shoulder strap + sternum strap + hip belt over the torso. */

// ================================================================ JASLINDA (49, Malay woman hiker)
const swayOf = (J: Joints, pose: SidePose, t: number, sd: number) => (J.local.walking ? 0.006 : 0.002) * J.u * Math.sin((pose.walk ?? t) * 2 + sd);
const frac = (v: number) => v - Math.floor(v);
const sst = (a: number, b: number, x: number) => { const k = clamp01((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const angDown = (v: P2) => Math.atan2(v[0], v[1]);

/** trekking-pole tip for a walk phase (LOCAL x from the hip ground point, facing +x) planted with the FAR foot (contralateral to the
 *  near hand that holds it): world-locked while that foot is on the ground, swung forward with a small lift while it swings. */
function poleCycle(H: number, walk: number | undefined, stride = 1) {
  const k = 0.11 * H;
  if (walk === undefined) return { tip: 0.24 * H, lift: 0, hand: [0.17 * H, 0.565 * H] as P2 };
  const G = GAITS.walk, Ls = strideLength(H, { gait: "walk", stride }), q = frac(walk / TAU), duty = G.F.duty, half = Ls * duty * 0.5;
  let x0: number, lift = 0;
  if (q < duty) x0 = half - Ls * q;
  else { const s = (q - duty) / (1 - duty), e = s - Math.sin(TAU * s) / TAU; x0 = lerp(-half, half, e); lift = 0.045 * H * Math.sin(Math.PI * s); }
  return { tip: x0 + k, lift, hand: [0.135 * H + 0.4 * x0, 0.565 * H + 0.35 * lift] as P2 };
}
/** trekking pole (WORLD): shaft from the planted tip through the fist, grip + wrist strap above, snow basket, flick-lock clamps */
function trekPole(c: C2, p: Pal, tip: P2, grip: P2, u: number, fill: string, d: number) {
  const v = unit(sub(grip, tip)), n: P2 = [-v[1], v[0]], L = Math.hypot(grip[0] - tip[0], grip[1] - tip[1]), top = add(grip, v, 0.07 * u);
  c.save(); c.fillStyle = fill;
  tube(c, add(tip, v, 0.004 * u), lerp2(tip, grip, 0.55), 0.0035 * u, 0.0045 * u); tube(c, lerp2(tip, grip, 0.5), grip, 0.005 * u, 0.0055 * u);
  poly(c, [add(add(grip, v, -0.012 * u), n, 0.009 * u), add(top, n, 0.0095 * u), add(add(top, v, 0.01 * u), n, 0.006 * u), add(add(top, v, 0.01 * u), n, -0.006 * u), add(top, n, -0.0095 * u), add(add(grip, v, -0.012 * u), n, -0.009 * u)]); c.fill(); // foam grip
  const bs = add(tip, v, 0.03 * u); c.beginPath(); c.ellipse(bs[0], bs[1], 0.016 * u, 0.0045 * u, Math.atan2(n[1], n[0]), 0, TAU); c.fill(); // basket
  for (const k of [0.5, 0.78]) { const q = lerp2(tip, grip, k); poly(c, [add(add(q, v, -0.008 * u), n, 0.0075 * u), add(add(q, v, 0.008 * u), n, 0.0075 * u), add(add(q, v, 0.008 * u), n, -0.0075 * u), add(add(q, v, -0.008 * u), n, -0.0075 * u)]); c.fill(); }
  sk(c, cv(p, 0.75), Math.max(0.7, 0.0022 * u), () => { seg(c, add(add(tip, v, 0.04 * u), n, 0.0015 * u * d), add(lerp2(tip, grip, 0.48), n, 0.002 * u * d)); seg(c, add(lerp2(tip, grip, 0.53), n, 0.0025 * u * d), add(lerp2(tip, grip, 0.76), n, 0.0025 * u * d));
    for (const k of [0.5, 0.78]) { const q = lerp2(tip, grip, k); seg(c, add(q, n, 0.0075 * u), add(add(q, v, 0.006 * u), n, -0.006 * u)); }
    for (let i = 0; i < 4; i++) { const q = add(grip, v, (0.012 + i * 0.014) * u); seg(c, add(q, n, -0.008 * u), add(q, n, 0.008 * u)); } }); // clamps, grip ridges
  sk(c, fill, Math.max(1, 0.003 * u), () => { const a = add(top, v, -0.012 * u), b = add(add(grip, v, -0.04 * u), n, -0.02 * u * d); curve(c, a, add(add(grip, n, -0.03 * u * d), v, 0.01 * u), b); curve(c, b, add(grip, n, -0.012 * u * d), add(top, v, -0.02 * u)); }); // wrist strap
  if (L > 0.02 * u) { c.fillStyle = fill; c.beginPath(); c.arc(tip[0], tip[1] - 0.002 * u, 0.0035 * u, 0, TAU); c.fill(); } // carbide tip
  c.restore();
}
/** a plain forest stick (WORLD) from the fist to its tip, with a knot and a twig stub */
function stick(c: C2, p: Pal, a: P2, b: P2, u: number, fill: string) {
  const v = unit(sub(b, a)), n: P2 = [-v[1], v[0]], a0 = add(a, v, -0.06 * u);
  c.save(); c.fillStyle = fill; tube(c, a0, b, 0.0055 * u, 0.0032 * u);
  const k = lerp2(a0, b, 0.55); c.beginPath(); c.ellipse(k[0], k[1], 0.007 * u, 0.0055 * u, 0, 0, TAU); c.fill();
  sk(c, fill, Math.max(1, 0.003 * u), () => seg(c, lerp2(a0, b, 0.3), add(add(lerp2(a0, b, 0.3), n, 0.03 * u), v, 0.02 * u)));
  sk(c, cv(p, 0.6), Math.max(0.6, 0.0018 * u), () => { for (let i = 0; i < 4; i++) { const q = lerp2(a0, b, 0.15 + i * 0.2); seg(c, add(q, n, 0.002 * u), add(add(q, v, 0.025 * u), n, 0.0015 * u)); } });
  c.restore();
}
/** Nepenthes pitcher ("periuk kera") cup, exported for close-ups. (x, y) = urn centre, s = pitcher height px, tilt = rad from upright
 *  (+ tips the mouth toward +x). water 0..1 = water poured from the rim (a thin stream from the lip along `pour` px). */
export function periukKera(c: C2, p: Pal, x: number, y: number, s: number, tilt: number, fill: string, o: { t: number; water?: number; pour?: number; seed?: number }) {
  const sd = o.seed ?? 1, lw = Math.max(0.7, 0.012 * s);
  c.save(); c.translate(x, y); c.rotate(tilt); c.fillStyle = fill;
  // urn: bulbous lower part, waist, flared cylindrical upper part (local: mouth at -0.5 s, base at +0.5 s)
  const half: P2[] = [[0.0, 0.5], [0.2, 0.47], [0.27, 0.32], [0.24, 0.12], [0.17, -0.02], [0.16, -0.2], [0.18, -0.38], [0.2, -0.46]];
  c.beginPath(); half.forEach(([hx, hy], i) => (i ? c.lineTo(hx * s, hy * s) : c.moveTo(hx * s, hy * s))); [...half].reverse().forEach(([hx, hy]) => c.lineTo(-hx * s * 0.96, hy * s)); c.closePath(); c.fill();
  c.beginPath(); c.ellipse(0, -0.46 * s, 0.22 * s, 0.06 * s, 0, 0, TAU); c.fill(); // peristome ring
  c.beginPath(); c.moveTo(-0.2 * s, -0.5 * s); c.quadraticCurveTo(-0.3 * s, -0.78 * s, 0.02 * s, -0.8 * s); c.quadraticCurveTo(0.2 * s, -0.74 * s, 0.1 * s, -0.52 * s); c.closePath(); c.fill(); // lid
  sk(c, fill, Math.max(1, 0.02 * s), () => { c.moveTo(-0.2 * s, -0.55 * s); c.quadraticCurveTo(-0.42 * s, -0.7 * s, -0.5 * s, -0.95 * s); c.quadraticCurveTo(-0.55 * s, -1.08 * s, -0.68 * s, -1.1 * s); }); // tendril
  sk(c, cv(p, 0.95), lw, () => { for (let i = 0; i < 9; i++) { const a = Math.PI * (0.05 + i * 0.1); c.moveTo(Math.cos(a) * 0.2 * s, -0.46 * s + Math.sin(a) * 0.05 * s); c.lineTo(Math.cos(a) * 0.235 * s, -0.46 * s + Math.sin(a) * 0.065 * s); } c.moveTo(-0.22 * s, -0.46 * s); c.ellipse(0, -0.46 * s, 0.22 * s, 0.06 * s, 0, Math.PI, TAU); }); // peristome ribs
  sk(c, cv(p, 0.7), lw, () => { c.moveTo(0.06 * s, -0.42 * s); c.quadraticCurveTo(0.14 * s, 0.0, 0.08 * s, 0.44 * s); c.moveTo(-0.04 * s, -0.42 * s); c.quadraticCurveTo(0.04 * s, 0.0, -0.02 * s, 0.46 * s); for (let i = 0; i < 4; i++) { const yy = -0.3 + i * 0.07; c.moveTo(0.06 * s, yy * s); c.lineTo(0.13 * s, (yy - 0.04) * s); c.moveTo(-0.04 * s, yy * s); c.lineTo(0.03 * s, (yy - 0.04) * s); } }); // wings with fringe
  c.fillStyle = cv(p, 0.55); for (let i = 0; i < 14; i++) { c.beginPath(); c.arc((hash(i * 3.1 + sd) - 0.5) * 0.36 * s, (0.05 + hash(i * 7.7 + sd) * 0.4) * s, 0.012 * s, 0, TAU); c.fill(); } // speckles
  sk(c, cv(p, 0.5), lw, () => { c.moveTo(-0.12 * s, -0.72 * s); c.quadraticCurveTo(0.0, -0.66 * s, 0.1 * s, -0.6 * s); }); // lid vein
  const w = clamp01(o.water ?? 0);
  if (w > 0.02) {
    const L = (o.pour ?? 0.4 * s) * w, ph = o.t * 9;
    c.strokeStyle = cv(p, 1.1); c.lineCap = "round"; c.lineWidth = Math.max(1, 0.03 * s);
    c.beginPath(); c.moveTo(0.2 * s, -0.48 * s); for (let i = 1; i <= 6; i++) { const k = i / 6; c.lineTo(0.2 * s + k * L * 0.25 + Math.sin(ph + i) * 0.006 * s, -0.48 * s - k * L * 0.1 + k * k * L * 0.9); } c.stroke();
    c.fillStyle = cv(p, 1); for (let i = 0; i < 3; i++) { const k = frac(o.t * 1.7 + i / 3); c.beginPath(); c.ellipse(0.22 * s + k * L * 0.3, -0.45 * s + k * k * L, 0.018 * s, 0.026 * s, 0, 0, TAU); c.fill(); }
  }
  c.restore();
}
/** the plastic bag of forest plants + mushrooms she was found carrying, exported for close-ups. (x, y) = handles in the fist, s = bag
 *  height px, sway = swing angle (rad). Thin translucent plastic: the contents show through as darker shapes. */
export function plasticBag(c: C2, p: Pal, x: number, y: number, s: number, fill: string, o: { t: number; sway?: number; seed?: number }) {
  const sd = o.seed ?? 2, sw = o.sway ?? 0.08 * Math.sin(o.t * 1.6), lw = Math.max(0.7, 0.012 * s), [solidFill, a0] = solid(fill);
  c.save(); c.translate(x, y); c.rotate(-sw);
  const by = 0.32 * s; // mouth line below the fist
  // contents first (full ink): fern frond, leafy stems, two mushrooms above the mouth; more mushrooms inside
  c.fillStyle = fill; c.strokeStyle = fill; c.lineCap = "round";
  sk(c, fill, Math.max(1, 0.02 * s), () => { c.moveTo(-0.08 * s, by + 0.1 * s); c.quadraticCurveTo(-0.2 * s, by - 0.15 * s, -0.34 * s, by - 0.24 * s); c.moveTo(0.05 * s, by + 0.1 * s); c.quadraticCurveTo(0.14 * s, by - 0.12 * s, 0.3 * s, by - 0.2 * s); c.moveTo(0.0, by + 0.1 * s); c.lineTo(0.02 * s, by - 0.2 * s); });
  for (let i = 0; i < 7; i++) { const k = i / 6, q: P2 = [lerp(-0.1, -0.33, k) * s, (by / s + 0.02 - 0.26 * k + 0.06 * k * k) * s], fl = 0.07 * s * (1 - 0.5 * k); for (const sg of [-1, 1]) { c.beginPath(); c.ellipse(q[0] + sg * 0.012 * s, q[1] - fl * 0.6, fl * 0.32, fl, sg * 0.7 - 0.5, 0, TAU); c.fill(); } } // fern pinnae
  for (let i = 0; i < 4; i++) { const q: P2 = [(0.08 + i * 0.06) * s, by - (0.05 + i * 0.04) * s]; c.beginPath(); c.ellipse(q[0], q[1], 0.045 * s, 0.02 * s, -0.6 - i * 0.1, 0, TAU); c.fill(); } // leaves
  const mush = (mx: number, my: number, r: number, ang: number) => { c.save(); c.translate(mx, my); c.rotate(ang); c.beginPath(); c.moveTo(-0.018 * s, 0); c.lineTo(-0.012 * s, 0.11 * s * r); c.lineTo(0.012 * s, 0.11 * s * r); c.lineTo(0.018 * s, 0); c.closePath(); c.fill(); c.beginPath(); c.ellipse(0, 0, 0.075 * s * r, 0.045 * s * r, 0, Math.PI, TAU); c.lineTo(0.075 * s * r, 0.008 * s); c.lineTo(-0.075 * s * r, 0.008 * s); c.fill();
    sk(c, cv(p, 0.7), lw * 0.8, () => { for (let j = -2; j <= 2; j++) { c.moveTo(j * 0.016 * s * r, 0.006 * s); c.lineTo(j * 0.024 * s * r, -0.012 * s * r); } }); c.restore(); };
  mush(-0.04 * s, by - 0.04 * s, 1, -0.25); mush(0.09 * s, by - 0.01 * s, 0.8, 0.3);
  // bag body (translucent), handles up to the fist
  const body: P2[] = [[-0.2 * s, by], [-0.27 * s, by + 0.25 * s], [-0.25 * s, by + 0.6 * s], [-0.14 * s, by + 0.7 * s], [0.12 * s, by + 0.7 * s], [0.25 * s, by + 0.58 * s], [0.26 * s, by + 0.24 * s], [0.2 * s, by]];
  c.globalAlpha *= 0.62; c.fillStyle = solidFill; spoly(c, body); c.fill(); c.globalAlpha /= 0.62;
  c.save(); spoly(c, body); c.clip(); c.globalAlpha *= a0;
  c.fillStyle = solidFill; mush(-0.1 * s, by + 0.45 * s, 1.1, 0.2); mush(0.1 * s, by + 0.5 * s, 0.9, -0.4); mush(0.0, by + 0.6 * s, 0.7, 1.2);
  for (let i = 0; i < 5; i++) { c.beginPath(); c.ellipse((hash(i * 4.3 + sd) - 0.5) * 0.36 * s, by + (0.15 + hash(i * 2.9 + sd) * 0.3) * s, 0.06 * s, 0.022 * s, hash(i + sd) * 3, 0, TAU); c.fill(); } // leaves inside
  c.restore();
  sk(c, fill, Math.max(1, 0.026 * s), () => { c.moveTo(-0.17 * s, by + 0.02 * s); c.quadraticCurveTo(-0.14 * s, 0.08 * s, -0.015 * s, 0); c.moveTo(0.17 * s, by + 0.02 * s); c.quadraticCurveTo(0.14 * s, 0.08 * s, 0.015 * s, 0); }); // handles
  sk(c, cv(p, 0.95), lw, () => { c.moveTo(-0.2 * s, by + 0.01 * s); c.quadraticCurveTo(0, by + 0.05 * s, 0.2 * s, by + 0.01 * s); for (let i = 0; i < 6; i++) { const xx = (-0.18 + i * 0.07) * s, yy = by + (0.12 + hash(i * 5.5 + sd) * 0.4) * s; c.moveTo(xx, yy); c.lineTo(xx + 0.04 * s, yy + 0.06 * s); c.lineTo(xx + 0.01 * s, yy + 0.12 * s); } }); // rim + crinkles
  sk(c, cv(p, 0.55), lw, () => { c.moveTo(-0.2 * s, by + 0.66 * s); c.quadraticCurveTo(0, by + 0.74 * s, 0.2 * s, by + 0.64 * s); c.moveTo(0.22 * s, by + 0.1 * s); c.lineTo(0.235 * s, by + 0.5 * s); }); // bottom seam, side highlight
  c.restore();
}
/** sport tudung detail (head frame) + optional headlamp band over it */
function tudungExtras(c: C2, p: Pal, F: Fr, headlamp: boolean, fill: string, wk: number) {
  hd(c, F, (k) => {
    const lw = F.lw * k;
    sk(c, cv(p, 0.75), lw, () => { c.moveTo(0.36, -0.74); c.quadraticCurveTo(-0.08, -0.62, -0.62, -0.08); c.moveTo(0.42, -0.26); c.quadraticCurveTo(0.6, -0.08, 0.26, 0.04); }); // crown panel seam, inner cap edge at the temple
    sk(c, cv(p, 0.5), lw, () => { c.moveTo(-0.7, 0.2); c.quadraticCurveTo(-0.6, 0.45, -0.45, 0.62); c.moveTo(-0.5, 0.0); c.quadraticCurveTo(-0.42, 0.3, -0.3, 0.5); }); // drape folds at the nape
    c.fillStyle = cv(p, 0.9); c.beginPath(); c.arc(-0.2, -0.3, 0.035, 0, TAU); c.fill(); // ear-side logo dot
    if (wk > 0.3) sk(c, cv(p, 0.8 * wk), lw, () => { c.moveTo(0.46, -0.32); c.quadraticCurveTo(0.52, -0.2, 0.47, -0.12); c.moveTo(-0.1, -0.7); c.lineTo(0.0, -0.62); }); // a loose edge, dirt
    if (headlamp) {
      c.fillStyle = fill; c.beginPath(); c.moveTo(-0.72, -0.34); c.quadraticCurveTo(-0.1, -0.5, 0.46, -0.46); c.lineTo(0.46, -0.38); c.quadraticCurveTo(-0.1, -0.42, -0.7, -0.26); c.closePath(); c.fill(); // elastic band
      sk(c, cv(p, 0.7), lw, () => { c.moveTo(-0.66, -0.31); c.quadraticCurveTo(-0.1, -0.455, 0.44, -0.42); for (let i = 0; i < 6; i++) { const xx = -0.52 + i * 0.16; c.moveTo(xx, -0.355 - i * 0.012); c.lineTo(xx + 0.05, -0.365 - i * 0.012); } });
      c.fillStyle = fill; c.beginPath(); c.roundRect(0.44, -0.52, 0.17, 0.15, 0.03); c.fill();
      sk(c, cv(p, 0.95), lw, () => { c.moveTo(0.6, -0.5); c.lineTo(0.6, -0.39); c.moveTo(0.48, -0.52); c.lineTo(0.52, -0.56); c.lineTo(0.56, -0.52); });
      c.fillStyle = isLit(p) ? "rgba(255,252,240,0.95)" : "rgba(200,215,240,0.6)"; c.beginPath(); c.ellipse(0.615, -0.445, 0.022, 0.045, 0, 0, TAU); c.fill();
    }
  });
}
/** tudung drape lying over the chest/shoulders (torso frame): soft folds + hem, clipped off the near arm */
function tudungDrape(c: C2, p: Pal, F: Fr) {
  c.save(); noArm(c, F);
  sk(c, cv(p, 0.6), F.lw, () => { curve(c, F.tp(-0.06, 0.02), F.tp(-0.07, 0.1), F.tp(-0.04, 0.17)); curve(c, F.tp(0.0, 0.02), F.tp(0.02, 0.1), F.tp(0.03, 0.165)); curve(c, F.tp(-0.07, 0.125), F.tp(0.0, 0.2), F.tp(0.08, 0.1)); });
  c.restore();
}
/** backpack with a fitted RAIN COVER (LOCAL, near arm clipped out): rounded stretched shell, elastic gathered edge, toggle, reflective
 *  patch, stretch creases; shoulder strap + sternum strap + hip belt over the fleece. Torn + muddy when weak. */
function rainPack(c: C2, p: Pal, F: Fr, fill: string, t: number, wk: number) {
  const u = F.u, tp = F.tp, pp = F.pp, w = F.lw;
  const body: P2[] = [tp(-0.048, -0.055), tp(-0.105, -0.085), tp(-0.163, -0.045), tp(-0.183, 0.1), tp(-0.178, 0.25), tp(-0.142, 0.298), tp(-0.072, 0.292), tp(-0.058, 0.15)];
  c.save(); noArm(c, F);
  c.fillStyle = fill; spoly(c, body); c.fill(); c.fillStyle = tn(p, 1.1); c.fill();
  c.save(); spoly(c, body); c.clip();
  sk(c, cv(p, 0.95), w * 1.2, () => { curve(c, tp(-0.07, -0.06), tp(-0.05, 0.12), tp(-0.08, 0.29)); }); // elastic edge
  sk(c, cv(p, 0.7), w * 0.8, () => { for (let i = 0; i < 14; i++) { const k = i / 13, q = lerp2(tp(-0.064, -0.045), tp(-0.075, 0.285), k); seg(c, add(q, [-0.003 * u, 0]), add(q, [-0.012 * u, 0.004 * u])); } }); // gathers
  sk(c, cv(p, 0.5), w, () => { curve(c, tp(-0.11, -0.07), tp(-0.17, 0.0), tp(-0.17, 0.12)); curve(c, tp(-0.09, 0.02), tp(-0.14, 0.12), tp(-0.12, 0.26)); curve(c, tp(-0.16, 0.18), tp(-0.13, 0.22), tp(-0.09, 0.2)); }); // stretch creases
  c.fillStyle = cv(p, 1.05); const rp = tp(-0.13, 0.08); c.beginPath(); c.moveTo(rp[0], rp[1] - 0.014 * u); c.lineTo(rp[0] + 0.013 * u, rp[1] + 0.01 * u); c.lineTo(rp[0] - 0.013 * u, rp[1] + 0.01 * u); c.closePath(); c.fill(); // reflective patch
  if (wk > 0.4) { c.fillStyle = cv(p, 0.6 * wk); for (let i = 0; i < 10; i++) { const q = tp(-0.17 + hash(i * 3.3) * 0.1, 0.18 + hash(i * 5.7) * 0.1); c.beginPath(); c.ellipse(q[0], q[1], 0.007 * u, 0.003 * u, hash(i) * 3, 0, TAU); c.fill(); } // mud
    sk(c, cv(p, 1.1), w * 1.1, () => { const a = tp(-0.18, 0.15); c.moveTo(a[0], a[1]); for (let i = 1; i <= 5; i++) { const q = tp(-0.18 + i * 0.013, 0.15 + (i % 2 ? 0.016 : -0.004)); c.lineTo(q[0], q[1]); } }); } // tear
  c.restore();
  const tg = tp(-0.11, 0.3); sk(c, fill, Math.max(1, 0.003 * u), () => seg(c, tg, add(tg, [0.002 * u, 0.022 * u]))); c.fillStyle = fill; c.beginPath(); c.ellipse(tg[0] + 0.002 * u, tg[1] + 0.026 * u, 0.004 * u, 0.007 * u, 0, 0, TAU); c.fill(); // drawcord toggle
  c.save(); spoly(c, torsoL(F)); c.clip();
  const s0 = tp(-0.03, -0.04), s1 = tp(0.05, 0.05), s2 = tp(0.045, 0.2), s3 = tp(-0.07, 0.25);
  c.fillStyle = fill; c.beginPath(); c.moveTo(s0[0] - 0.012 * u, s0[1]); c.quadraticCurveTo(s1[0] - 0.016 * u, s1[1], s2[0] - 0.014 * u, s2[1]); c.lineTo(s2[0] + 0.012 * u, s2[1]); c.quadraticCurveTo(s1[0] + 0.014 * u, s1[1], s0[0] + 0.014 * u, s0[1] - 0.006 * u); c.closePath(); c.fill();
  sk(c, cv(p, 0.95), w, () => { curve(c, add(s0, [-0.012 * u, 0]), add(s1, [-0.016 * u, 0]), add(s2, [-0.014 * u, 0])); curve(c, add(s0, [0.014 * u, -0.006 * u]), add(s1, [0.014 * u, 0]), add(s2, [0.012 * u, 0])); curve(c, s2, lerp2(s2, s3, 0.4), s3); });
  sk(c, cv(p, 0.8), w * 1.2, () => { seg(c, tp(0.01, 0.08), tp(0.07, 0.08)); }); c.fillStyle = cv(p, 1); const ss = tp(0.04, 0.08); c.fillRect(ss[0] - 0.005 * u, ss[1] - 0.004 * u, 0.01 * u, 0.008 * u); // sternum strap (with whistle)
  c.fillStyle = fill; poly(c, [pp(-0.085, -0.075), pp(0.07, -0.08), pp(0.07, -0.05), pp(-0.085, -0.045)]); c.fill(); // hip belt
  sk(c, cv(p, 0.9), w, () => { seg(c, pp(-0.085, -0.074), pp(0.07, -0.079)); seg(c, pp(-0.085, -0.046), pp(0.07, -0.051)); });
  c.fillStyle = cv(p, 1.1); const bk = pp(0.055, -0.064); c.fillRect(bk[0] - 0.009 * u, bk[1] - 0.008 * u, 0.016 * u, 0.016 * u);
  c.restore();
  const wh = tp(0.06, 0.09), sw = 0.1 * Math.sin(t * 1.4); c.fillStyle = fill; c.save(); c.translate(wh[0], wh[1]); c.rotate(sw); c.beginPath(); c.roundRect(-0.004 * u, 0.0, 0.008 * u, 0.02 * u, 0.003 * u); c.fill(); c.restore(); // whistle on the sternum strap
  c.restore();
}

/** Jaslinda (49, Malay woman hiker): sport tudung (fitted, chin-length), warm fleece/jacket (she was found still in warm clothing),
 *  trekking pants, hiking shoes, backpack with a rain cover, trekking pole, headlamp optional. act: hike (pole planted with walk phase),
 *  write (crouched, writing in the soil with a stick), drink (cupping water from a stream / tipping a pitcher-plant cup to her mouth),
 *  stagger (exhausted walk, holding a plastic bag of plants and mushrooms), sit (slumped against a root, arms around knees), listen
 *  (head turned sharply, frozen), cry (hands at face, shoulders shaking softly). weak 0..1 (mud, torn sleeve, droop).
 *  drink: cupped hands, scooping low and lifting to the mouth on a 3.4 s cycle (t); seed >= 100 = pitcher-plant cup tipped at the mouth
 *  instead (periukKera, also exported for close-ups). listen/sit default to sitting knees-up; pose0.posture "stand" stands them up.
 *  headlampOf(J) (from the horror8 cast) gives the lamp origin when headlamp is on. */
export type JaslindaOpt = { t: number; act?: "hike" | "write" | "drink" | "stagger" | "sit" | "listen" | "cry"; weak?: number; pack?: boolean; headlamp?: boolean; seed?: number };
export function jaslinda(c: C2, p: Pal, x: number, y: number, H: number, fill: string, pose0: SidePose, o: JaslindaOpt): Joints {
  const act = o.act ?? "hike", t = o.t, sd = o.seed ?? 7, u = H, d = pose0.dir ?? 1, wk = clamp01(o.weak ?? 0), pack = o.pack ?? true, pitcher = sd >= 100;
  const look: Look = { age: "adult", hairStyle: "tudung", fem: true, line: cv(p, 0.95) };
  const pose: SidePose = { idle: { t, seed: sd % 50, amount: 0.8 * (1 - 0.55 * wk) }, lean: 0.1 * wk, head: 0.22 * wk, eye: Math.max(0.28 * wk, slowBlink(t, 0.8 * wk)), curlF: 0.25 + 0.2 * wk, curlB: 0.25 + 0.2 * wk };
  const W = (fx: number, fy: number): P2 => [x + d * fx * u, y - fy * u];
  const posture = pose0.posture;
  let pole: ReturnType<typeof poleCycle> | null = null, stickTip: P2 | null = null, sob = 0, lift = 0, pitcherAt: { c: P2; tilt: number } | null = null;
  if (act === "hike") {
    pole = poleCycle(H, pose0.walk, pose0.stride ?? 1);
    const hx = pole.hand[0], hy = pole.hand[1];
    Object.assign(pose, { lean: 0.1 + 0.08 * wk, head: 0.04 + 0.2 * wk, gripB: "bottle", drawHeld: false, reachB: W(hx / u, hy / u), holdAngB: Math.atan2(pole.tip - hx, hy - pole.lift) });
  } else if (act === "write") {
    const wx = 0.36 + 0.035 * Math.sin(t * 2.3) + 0.012 * Math.sin(t * 5.1), lf = 0.006 * Math.max(0, Math.sin(t * 4.6 + 1));
    stickTip = W(wx, lf);
    Object.assign(pose, { posture: "crouch", head: 0.42 + 0.1 * wk, lean: 0.05, gripB: "bottle", drawHeld: false, reachB: W(wx - 0.075, 0.2), holdAngB: Math.atan2(0.075, 0.2 - lf) + 0.15 });
  } else if (act === "drink") {
    if (pitcher) Object.assign(pose, { posture: "kneel", lean: 0.06 + 0.06 * wk, head: -0.28, gripB: "bottle", drawHeld: false, eye: 0.55, jaw: 0.35, gripF: "cupMouth", curlF: 0.4 });
    else { const cyc = frac(t / 3.4); lift = sst(0.18, 0.42, cyc) * (1 - sst(0.8, 0.97, cyc));
      Object.assign(pose, { posture: "kneel", lean: 0.5 * (1 - lift) + 0.08 + 0.05 * wk, head: 0.38 * (1 - lift) - 0.12 * lift, gripF: "cupMouth", gripB: "cupMouth", curlF: 0.42, curlB: 0.42, jaw: 0.3 * sst(0.6, 1, lift), eye: Math.max(0.5 * lift, 0.28 * wk) }); }
  } else if (act === "stagger") {
    const ph = pose0.walk ?? t * 2.4;
    Object.assign(pose, { gait: "stagger", head: 0.3 + 0.12 * wk, lean: 0.12 + 0.08 * wk, gripB: "fist", reachB: W(0.04 + 0.012 * Math.sin(ph), 0.43 + 0.006 * Math.cos(ph * 2)), curlF: 0.55, breath: t * TAU / 1.6 });
  } else if (act === "sit") {
    Object.assign(pose, { posture: "kneesUp", lean: -0.14, head: 0.34 + 0.16 * wk, curlF: 0.65, curlB: 0.65, eye: Math.max(0.35 + 0.3 * wk, slowBlink(t, 1)), idle: { t, seed: sd % 50, amount: 0.45 } });
  } else if (act === "listen") {
    Object.assign(pose, { posture: "kneesUp", lean: -0.2, head: -0.36, look: -0.05, gaze: 0.7, eye: 0, idle: { t, seed: sd % 50, amount: 0.12 }, gripB: "open", curlB: 0.15, reachB: W(-0.04, 0.035) });
  } else if (act === "cry") {
    const env = Math.pow(Math.max(0, Math.sin(t * TAU * 0.42)), 1.5); sob = env * Math.sin(t * TAU * 3.1);
    Object.assign(pose, { lean: 0.12 + 0.08 * wk + 0.03 * sob, head: 0.3 + 0.04 * sob, eye: 1, breath: t * TAU * 1.4, gripF: "open", gripB: "open", curlF: 0.3, curlB: 0.25, idle: { t, seed: sd % 50, amount: 0.3 } });
  }
  Object.assign(pose, pose0);
  if (posture === "stand" && (act === "sit" || act === "listen")) { delete pose.reachB; pose.lean = (pose.lean ?? 0) + 0.2; }
  // second pass: hand targets that depend on the head (cupped hands, pitcher, hands over the face)
  if ((act === "drink" || act === "cry") && !pose0.reachB) {
    const J1 = sideJoints(x, y, H, pose, look), F1 = frame(J1, look);
    if (act === "cry") { const sy = 0.008 * u * sob; pose.reachB = add(toW(F1, F1.hp(0.62, 1.12)), [0, sy]); pose.reachF = add(toW(F1, F1.hp(0.74, 1.2)), [0, sy]); }
    else if (pitcher) {
      const lips = toW(F1, F1.hp(0.58, 0.3)), s = 0.09 * u, tilt = -d * 1.25; // mouth at the lips, urn below-forward
      const cc: P2 = [lips[0] + d * Math.sin(1.25) * 0.5 * s, lips[1] + Math.cos(1.25) * 0.5 * s];
      pitcherAt = { c: cc, tilt }; pose.reachB = add(cc, [d * 0.012 * u, 0.045 * u]); pose.holdAngB = 2.2; pose.reachF = add(cc, [d * 0.03 * u, 0.09 * u]);
    } else {
      const low = W(0.28, 0.17), hiB = toW(F1, F1.hp(0.5, 1.32)), hiF = toW(F1, F1.hp(0.6, 1.38));
      pose.reachB = lerp2(low, hiB, lift); pose.reachF = lerp2(add(low, [d * 0.02 * u, -0.005 * u]), hiF, lift);
    }
  }
  const J0 = sideJoints(x, y, H, pose, look), F0 = frame(J0, look), sw = swayOf(J0, pose, t, sd);
  const top = topPoly(F0, 0.075, 0.016, sw * 0.4);
  loc(c, F0, () => { c.fillStyle = fill; trousersBehind(c, F0, look, 1.16); spoly(c, top.pts); c.fill(); farSleeve(c, F0, true); });
  const J = sideFigure(c, x, y, H, fill, look, pose), F = frame(J, look), L = J.local, mud = 0.15 + 0.85 * wk;
  loc(c, F, () => {
    for (const G of [L.LF, L.LB]) hikingShoe(c, p, F, G, fill, mud);
    // trekking pants: side seam, knee crease, cuff, articulated knee patch, zip thigh pocket, mud when weak
    trouserCarve(c, p, F, 0.86);
    const G = L.LB, [v1, n1] = nrm(G.h, G.k), [v2, n2] = nrm(G.k, G.a), kp = G.k;
    sk(c, cv(p, 0.75), F.lw, () => { curve(c, add(add(kp, n1, 0.028 * u), v1, -0.04 * u), add(kp, n1, 0.036 * u), add(add(kp, n2, 0.026 * u), v2, 0.04 * u)); });
    const pc = lerp2(G.h, G.k, 0.45); sk(c, cv(p, 0.9), F.lw, () => { seg(c, add(add(pc, n1, -0.02 * u), v1, -0.03 * u), add(add(pc, n1, 0.02 * u), v1, 0.0)); });
    c.fillStyle = cv(p, 1); const zp = add(add(pc, n1, 0.02 * u), v1, 0.0); c.fillRect(zp[0] - 0.003 * u, zp[1] - 0.002 * u, 0.006 * u, 0.008 * u); // zip pull
    if (wk > 0.15) { c.fillStyle = cv(p, 0.7 * wk); for (let i = 0; i < 9; i++) { const q = lerp2(G.k, G.a, 0.1 + 0.09 * i); c.beginPath(); c.ellipse(q[0] + (hash(i * 2.3 + sd) - 0.5) * 0.024 * u, q[1], 0.008 * u, 0.003 * u, hash(i + sd) * 3, 0, TAU); c.fill(); }
      sk(c, cv(p, 0.8 * wk), F.lw, () => { const q = lerp2(G.h, G.k, 0.75); c.moveTo(q[0] - 0.012 * u, q[1]); c.lineTo(q[0], q[1] + 0.012 * u); c.lineTo(q[0] + 0.01 * u, q[1] - 0.004 * u); }); } // mud + snag
    // fleece jacket: tint, centre zip with teeth, chest-pocket zip, hem band + drawcord toggle, side panel seam, pile texture; dirty when weak
    c.save(); noArm(c, F); spoly(c, top.pts); c.clip(); c.fillStyle = tn(p, 0.9); c.fill();
    const z0 = F.tp(0.07, 0.0), z1 = F.tp(0.08, 0.16), z2 = top.hem[2];
    sk(c, cv(p, 0.95), F.lw, () => { curve(c, z0, z1, add(z2, [-0.006 * u, -0.004 * u])); hemLine(c, top.hem, [0, -0.014 * u]); });
    sk(c, cv(p, 0.55), F.lw * 0.7, () => { for (let i = 1; i < 16; i++) { const k = i / 16, q = k < 0.5 ? lerp2(z0, z1, k * 2) : lerp2(z1, z2, (k - 0.5) * 2); seg(c, add(q, [-0.005 * u, 0]), q); } });
    sk(c, cv(p, 0.85), F.lw, () => { seg(c, F.tp(0.0, 0.07), F.tp(0.05, 0.1)); seg(c, F.tp(-0.04, 0.0), F.tp(-0.06, 0.23)); });
    c.fillStyle = cv(p, 1); const zq = F.tp(0.05, 0.1); c.fillRect(zq[0] - 0.003 * u, zq[1], 0.006 * u, 0.012 * u);
    c.fillStyle = cv(p, 0.38); for (let i = 0; i < 40; i++) { const q = F.tp(-0.07 + hash(i * 1.37 + 3) * 0.14, 0.02 + hash(i * 2.11 + 5) * 0.26); c.beginPath(); c.arc(q[0], q[1], 0.0018 * u, 0, Math.PI); c.fill(); } // fleece pile
    const tg = add(top.hem[0], [0.006 * u, -0.01 * u]); c.fillStyle = fill; c.beginPath(); c.ellipse(tg[0], tg[1] + 0.012 * u, 0.0035 * u, 0.006 * u, 0, 0, TAU); c.fill(); sk(c, fill, Math.max(1, 0.0025 * u), () => seg(c, tg, add(tg, [0, 0.01 * u])));
    if (wk > 0.2) { c.fillStyle = cv(p, 0.5 * wk); for (let i = 0; i < 12; i++) { const q = F.tp(-0.06 + hash(i * 3.1 + sd) * 0.13, 0.1 + hash(i * 7.3) * 0.2); c.beginPath(); c.ellipse(q[0], q[1], 0.006 * u, 0.0028 * u, hash(i) * 3, 0, TAU); c.fill(); } }
    c.restore();
    tudungDrape(c, p, F);
    // near long sleeve: cuff, elbow crease, seam, elastic cuff band; torn forearm when weak
    nearLongSleeve(c, p, F, 0.88);
    const A = L.AB, [va, na] = nrm(A.el, A.ha), cf = lerp2(A.el, A.ha, 0.94);
    c.fillStyle = fill; poly(c, [add(add(cf, na, 0.019 * u), va, -0.008 * u), add(add(cf, na, 0.018 * u), va, 0.008 * u), add(add(cf, na, -0.018 * u), va, 0.008 * u), add(add(cf, na, -0.019 * u), va, -0.008 * u)]); c.fill();
    sk(c, cv(p, 0.7), F.lw * 0.8, () => { for (let i = -2; i <= 2; i++) { const q = add(cf, na, i * 0.007 * u); seg(c, add(q, va, -0.007 * u), add(q, va, 0.007 * u)); } });
    if (wk > 0.35) sk(c, cv(p, 1.05 * wk), F.lw, () => { const q = lerp2(A.el, A.ha, 0.45); c.moveTo(...add(q, na, 0.018 * u)); for (let i = 1; i <= 5; i++) { const r = add(add(q, na, 0.018 * u - i * 0.0072 * u), va, (i % 2 ? 0.012 : -0.004) * u); c.lineTo(r[0], r[1]); } c.moveTo(...add(add(q, na, 0.004 * u), va, 0.015 * u)); c.lineTo(...add(add(q, na, -0.006 * u), va, 0.03 * u)); }); // torn sleeve
    // write: fresh scratches in the soil ahead of the stick
    if (stickTip) { const tl = toL(F, stickTip); sk(c, cv(p, 0.9), F.lw, () => { for (let i = 0; i < 4; i++) { const xx = tl[0] - (0.03 + i * 0.03) * u; c.moveTo(xx, -0.001 * u); c.lineTo(xx + 0.018 * u, 0.0015 * u); } }); }
  });
  if (pack) loc(c, F, () => rainPack(c, p, F, fill, t, wk));
  tudungExtras(c, p, F, !!o.headlamp, fill, wk);
  weakFace(c, p, F, wk);
  if (act === "cry") hd(c, F, (k) => { sk(c, cv(p, 0.9), F.lw * k, () => { c.moveTo(0.34, 0.02); c.quadraticCurveTo(0.36, 0.14, 0.33, 0.26); }); }, false); // tear streak (under the fingers)
  // held props over the near hand, then the rig's front fingers on top
  if (pole && !pose0.reachB) { const an = handAnchor(J, "B"); trekPole(c, p, [x + d * pole.tip, y - pole.lift], [an.x, an.y], u, fill, d); drawGripFingers(c, J, "B", fill); }
  if (stickTip && !pose0.reachB) { const an = handAnchor(J, "B"); stick(c, p, [an.x, an.y], stickTip, u, fill); drawGripFingers(c, J, "B", fill); }
  if (pitcherAt) { periukKera(c, p, pitcherAt.c[0], pitcherAt.c[1], 0.09 * u, pitcherAt.tilt, fill, { t, water: 0.6 + 0.4 * Math.sin(t * 2), pour: 0.02 * u, seed: sd }); drawGripFingers(c, J, "B", fill); }
  if (act === "stagger" && !pose0.gripB) { const an = handAnchor(J, "B"), ph = pose0.walk ?? t * 2.4; plasticBag(c, p, an.x, an.y + 0.004 * u, 0.2 * u, fill, { t, sway: d * (0.1 * Math.sin(ph + 0.6) + 0.04 * Math.sin(t * 2.3)), seed: sd }); }
  if (act === "drink" && !pitcher && lift > 0.25 && lift < 0.97) { // water dripping from the cupped hands
    const an = handAnchor(J, "B"); c.fillStyle = cv(p, 1.1);
    for (let i = 0; i < 4; i++) { const k = frac(t * 2.2 + i * 0.27), q: P2 = [an.x + d * (0.006 + i * 0.004) * u, an.y + 0.01 * u + k * k * 0.12 * u]; c.beginPath(); c.ellipse(q[0], q[1], 0.0022 * u, 0.0038 * u, 0, 0, TAU); c.fill(); }
  }
  return J;
}
