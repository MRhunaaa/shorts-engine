// CAST for Horror8 "Puteri Gunung Singai" (Tinta Suluh 05), built on RIG v4 (../shared/rig4). CONTRACT: exported signatures are FIXED
// (shot agents call them). (x, y) = ground point under the hip; feet touch y exactly. H = standing height in px: sizeFor(age, shot) from rig4.
// People: Stanley Kho (22, Chinese Malaysian hiker: cap, quick-dry shirt, backpack, trekking pants, shoes), his friends, Bomba/SAR
// rescuers (helmet, uniform, harness, rope, radio), Bidayuh villagers of Bau (kampung clothes, some with parang sheath / rubber shoes),
// his parents (Chinese Malaysian, NO tudung/kopiah), the rumour girl ("puteri", only ever as an ink/smoke silhouette, never solid).
// HOW A PERSON IS DRAWN (horror7 technique): sideJoints() -> loose garment silhouettes BEHIND the body (trousers, tee, far sleeve) ->
// sideFigure() (body, rig hands with grips, carved near-limb rim, face) -> garment detail CARVED on top with pale lines, clipped so it never
// runs over the near arm/hand -> props (backpack, harness, rope, roots, radio) + the rig's front fingers over held objects.
// Deterministic (hash/seed + t), no per-frame random; only the puteri sprite uses a (small, offscreen) blur.
import { C2, Pal, hash } from "../horror1/paint";
import { sideFigure, sideJoints, bodyPolys, drawGripFingers, handAnchor, ropeLine } from "../shared/rig4";
import type { SidePose, Joints, Look } from "../shared/rig4";
import { RGB } from "./types";
export type { SidePose, Joints } from "../shared/rig4";
export { sizeFor, walkDistance, strideLength, footPlant, drawHand, drawHead, ropeLine, handAnchor, torchCone } from "../shared/rig4";
export { torchConeOf } from "../horror7/cast";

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
/** black uniform boot (Bomba): thick sole, welt, laces, shaft ring */
function boot(c: C2, p: Pal, F: Fr, G: LegL, fill: string) {
  if (seated(F)) return;
  const u = F.u, { h, fs, T } = footT(F, G), w = F.lw * 0.9;
  c.fillStyle = fill; tube(c, lerp2(G.k, G.a, 0.62), G.a, 0.025 * u * F.wd, 0.023 * u * F.wd);
  inFoot(c, G, () => {
    c.fillStyle = fill; poly(c, [[-0.038 * u * fs, -0.01 * u], [-0.041 * u * fs, h], T(0.11 * u * fs, h), T(0.116 * u * fs, h - 0.013 * u), T(0.09 * u * fs, h - 0.028 * u), [0.02 * u * fs, -0.016 * u]]); c.fill();
    sk(c, cv(p, 0.85), w, () => { const a = T(0.112 * u * fs, h - 0.012 * u); c.moveTo(-0.04 * u * fs, h - 0.012 * u); c.lineTo(a[0], a[1]); });
    sk(c, cv(p, 0.6), w * 0.8, () => { for (let i = 0; i < 4; i++) { const x0 = (0.0 + i * 0.016) * u * fs, y0 = -0.012 * u + i * 0.004 * u; c.moveTo(x0, y0); c.lineTo(x0 + 0.012 * u * fs, y0 + 0.009 * u); c.moveTo(x0 + 0.012 * u * fs, y0); c.lineTo(x0, y0 + 0.009 * u); } });
    c.fillStyle = cv(p, 0.5); c.beginPath(); c.ellipse(0.075 * u * fs, h - 0.021 * u, 0.012 * u, 0.004 * u, -0.2, 0, TAU); c.fill();
  });
  const q = lerp2(G.k, G.a, 0.64), [, n] = nrm(G.k, G.a); sk(c, cv(p, 0.8), w, () => { seg(c, add(q, n, 0.026 * u), add(q, n, -0.026 * u)); });
}
/** kasut getah (kampung rubber shoe): thin sole, toe cap, three side stripes, rubber ribs */
function rubberShoe(c: C2, p: Pal, F: Fr, G: LegL, fill: string) {
  if (seated(F)) return;
  const u = F.u, { h, fs, T } = footT(F, G), w = F.lw * 0.85, X = (v: number) => v * u * fs;
  inFoot(c, G, () => {
    c.fillStyle = fill; poly(c, [[X(-0.022), -0.012 * u], [X(-0.039), 0.002 * u], [X(-0.04), h], T(X(0.108), h), T(X(0.114), h - 0.01 * u), T(X(0.092), h - 0.024 * u), [X(0.02), -0.012 * u]]); c.fill();
    sk(c, cv(p, 0.9), w, () => { const a = T(X(0.112), h - 0.007 * u); c.moveTo(X(-0.04), h - 0.007 * u); c.lineTo(a[0], a[1]); const b = T(X(0.078), h - 0.008 * u), m = T(X(0.094), h - 0.024 * u), e = T(X(0.112), h - 0.01 * u); curve(c, b, m, e); });
    sk(c, cv(p, 0.75), w, () => { for (let i = 0; i < 3; i++) { const x0 = X(0.0 + i * 0.016); c.moveTo(x0, h - 0.009 * u); c.lineTo(x0 + X(0.02), -0.008 * u + i * 0.002 * u); } });
  });
}
/** leather shoe / flats (parents) */
function townShoe(c: C2, p: Pal, F: Fr, G: LegL, fill: string, flat: boolean) {
  if (seated(F)) return;
  const u = F.u, { h, fs, T } = footT(F, G), w = F.lw * 0.85, X = (v: number) => v * u * fs;
  inFoot(c, G, () => {
    c.fillStyle = fill; poly(c, [[X(-0.02), flat ? 0.004 * u : -0.01 * u], [X(-0.037), 0.004 * u], [X(-0.036), h], T(X(0.106), h), T(X(0.11), h - 0.008 * u), T(X(0.086), h - (flat ? 0.016 : 0.022) * u), [X(0.02), flat ? 0.002 * u : -0.012 * u]]); c.fill();
    sk(c, cv(p, 0.8), w, () => { const a = T(X(0.108), h - 0.005 * u); c.moveTo(X(-0.036), h - 0.005 * u); c.lineTo(a[0], a[1]); if (!flat) { c.moveTo(X(0.03), -0.006 * u); c.quadraticCurveTo(X(0.06), h - 0.026 * u, X(0.086), h - 0.02 * u); c.moveTo(X(0.03), -0.004 * u); c.lineTo(X(0.05), h - 0.024 * u); } else { const b = T(X(0.07), h - 0.016 * u); c.moveTo(X(0.0), h - 0.02 * u); c.quadraticCurveTo(X(0.04), h - 0.026 * u, b[0], b[1]); } });
    c.fillStyle = cv(p, 0.45); c.beginPath(); const s = T(X(0.08), h - 0.016 * u); c.ellipse(s[0], s[1], 0.009 * u, 0.003 * u, -0.2, 0, TAU); c.fill();
  });
}

// ---------------------------------------------------------------- head gear + face extras
/** cap seams, button, logo, rear strap; optional headlamp (band + lamp + lens) */
function capExtras(c: C2, p: Pal, F: Fr, headlamp: boolean, fill: string) {
  hd(c, F, (k) => {
    const lw = F.lw * k;
    sk(c, cv(p, 0.85), lw, () => { c.moveTo(0.4, -0.36); c.quadraticCurveTo(0.62, -0.42, 0.86, -0.31); c.moveTo(-0.62, -0.24); c.quadraticCurveTo(-0.1, -0.35, 0.42, -0.31); });
    sk(c, cv(p, 0.5), lw, () => { c.moveTo(0.12, -0.84); c.quadraticCurveTo(0.3, -0.62, 0.38, -0.36); c.moveTo(-0.2, -0.82); c.quadraticCurveTo(-0.24, -0.56, -0.3, -0.29); for (let i = 0; i < 4; i++) { c.moveTo(0.5 + i * 0.08, -0.4 + i * 0.01); c.lineTo(0.52 + i * 0.08, -0.35 + i * 0.012); } });
    c.fillStyle = cv(p, 0.9); c.beginPath(); c.arc(-0.06, -0.86, 0.03, 0, TAU); c.fill(); // top button
    sk(c, cv(p, 0.9), lw, () => { c.moveTo(0.06, -0.5); c.lineTo(0.14, -0.62); c.lineTo(0.2, -0.54); c.lineTo(0.24, -0.6); c.lineTo(0.32, -0.48); c.closePath(); }); // little mountain logo
    sk(c, cv(p, 0.6), lw, () => { c.moveTo(-0.62, -0.36); c.quadraticCurveTo(-0.7, -0.3, -0.64, -0.22); }); // rear strap
    if (headlamp) {
      c.fillStyle = fill; c.beginPath(); c.moveTo(-0.68, -0.36); c.quadraticCurveTo(-0.1, -0.48, 0.46, -0.44); c.lineTo(0.46, -0.37); c.quadraticCurveTo(-0.1, -0.41, -0.66, -0.28); c.closePath(); c.fill(); // elastic band
      sk(c, cv(p, 0.7), lw, () => { c.moveTo(-0.62, -0.33); c.quadraticCurveTo(-0.1, -0.44, 0.44, -0.405); for (let i = 0; i < 6; i++) { const xx = -0.5 + i * 0.16; c.moveTo(xx, -0.36 - i * 0.012); c.lineTo(xx + 0.05, -0.37 - i * 0.012); } });
      c.fillStyle = fill; c.beginPath(); c.roundRect(0.44, -0.5, 0.17, 0.15, 0.03); c.fill(); // lamp body
      sk(c, cv(p, 0.95), lw, () => { c.moveTo(0.6, -0.48); c.lineTo(0.6, -0.37); c.moveTo(0.48, -0.5); c.lineTo(0.52, -0.54); c.lineTo(0.56, -0.5); });
      c.fillStyle = isLit(p) ? "rgba(255,252,240,0.95)" : "rgba(200,215,240,0.6)"; c.beginPath(); c.ellipse(0.615, -0.425, 0.022, 0.045, 0, 0, TAU); c.fill(); // lens
    }
  });
}
/** rescue helmet (Bomba SAR): shell vents, reflective band, chin strap, headlamp clip + lamp */
function rescueHelmet(c: C2, p: Pal, F: Fr, fill: string) {
  hd(c, F, (k) => {
    const lw = F.lw * k; c.fillStyle = fill;
    c.beginPath(); c.moveTo(-0.8, -0.16); c.quadraticCurveTo(-0.92, -0.08, -0.86, 0.0); c.lineTo(-0.74, -0.08); c.closePath(); c.fill(); // rear lip
    c.beginPath(); c.moveTo(0.56, -0.3); c.quadraticCurveTo(0.74, -0.3, 0.82, -0.22); c.lineTo(0.6, -0.2); c.closePath(); c.fill(); // short peak
    c.fillStyle = refl(p, 0.95); c.beginPath(); c.moveTo(-0.76, -0.32); c.quadraticCurveTo(-0.1, -0.5, 0.55, -0.36); c.lineTo(0.56, -0.29); c.quadraticCurveTo(-0.1, -0.42, -0.78, -0.24); c.closePath(); c.fill(); // reflective band
    sk(c, cv(p, 0.75), lw, () => { c.moveTo(-0.6, -0.56); c.quadraticCurveTo(-0.08, -1.0, 0.48, -0.5); for (let i = 0; i < 3; i++) { const x0 = -0.32 + i * 0.2; c.moveTo(x0, -0.86 + Math.abs(i - 1) * 0.04); c.lineTo(x0 + 0.09, -0.84 + Math.abs(i - 1) * 0.04); } }); // ridge + vents
    sk(c, cv(p, 0.85), lw * 1.3, () => { c.moveTo(-0.08, -0.18); c.quadraticCurveTo(0.0, 0.2, 0.28, 0.5); c.moveTo(-0.3, -0.18); c.quadraticCurveTo(-0.2, 0.1, -0.06, 0.18); });
    c.fillStyle = cv(p, 1); c.beginPath(); c.arc(-0.08, -0.17, 0.035, 0, TAU); c.fill(); // strap rivet
    c.fillStyle = fill; c.beginPath(); c.roundRect(0.5, -0.56, 0.18, 0.16, 0.03); c.fill(); // headlamp
    sk(c, cv(p, 0.95), lw, () => { c.rect(0.52, -0.54, 0.1, 0.12); c.moveTo(0.48, -0.47); c.lineTo(0.42, -0.47); });
    c.fillStyle = isLit(p) ? "rgba(255,252,240,0.95)" : "rgba(200,215,240,0.6)"; c.beginPath(); c.ellipse(0.68, -0.48, 0.022, 0.05, 0, 0, TAU); c.fill();
  });
}
/** headlamp light origin + beam direction (world; ang = angle from straight down, as torchCone) for stanley({headlamp}) and penyelamat */
export function headlampOf(J: Joints): { x: number; y: number; ang: number } {
  const L = J.local, q = add(L.head, Rv([0.64 * L.HS, -0.45 * L.HS], L.headPitch)), v = Rv([1, 0.3], L.headPitch);
  return { x: J.x + J.d * q[0], y: J.y + q[1], ang: Math.atan2(v[0] * J.d, v[1]) };
}
function glasses(c: C2, p: Pal, F: Fr) {
  hd(c, F, (k) => { sk(c, cv(p, 1.1), F.lw * k * 1.1, () => { c.moveTo(0.46, -0.05); c.ellipse(0.38, -0.05, 0.085, 0.07, 0, 0, TAU); c.moveTo(0.3, -0.07); c.quadraticCurveTo(0.1, -0.1, -0.02, -0.06); c.moveTo(0.46, -0.07); c.lineTo(0.5, -0.1); }); });
}
function permCurls(c: C2, p: Pal, F: Fr) {
  hd(c, F, (k) => { sk(c, cv(p, 0.75), F.lw * k * 0.9, () => { for (let i = 0; i < 18; i++) { const a = -2.9 + (i / 17) * 2.6, r = 0.62 + 0.05 * hash(i * 3.3), q: P2 = [-0.12 + Math.cos(a) * r, -0.18 + Math.sin(a) * r * 0.9]; c.moveTo(q[0] + 0.045, q[1]); c.arc(q[0], q[1], 0.045, 0, TAU * 0.8); } }); });
}
function stubble(c: C2, p: Pal, F: Fr, a = 0.6) {
  hd(c, F, () => { c.fillStyle = cv(p, a); for (let i = 0; i < 26; i++) { const q: P2 = [0.1 + hash(i * 2.1) * 0.38, 0.28 + hash(i * 4.7) * 0.18]; if (q[0] + q[1] * 0.4 > 0.65) continue; c.beginPath(); c.arc(q[0], q[1], 0.008, 0, TAU); c.fill(); } });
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
function backpack(c: C2, p: Pal, F: Fr, fill: string, t: number, wk: number) {
  const u = F.u, tp = F.tp, pp = F.pp, w = F.lw;
  const body: P2[] = [tp(-0.05, -0.04), tp(-0.1, -0.05), tp(-0.152, -0.01), tp(-0.17, 0.11), tp(-0.165, 0.245), tp(-0.135, 0.285), tp(-0.075, 0.282), tp(-0.062, 0.15)];
  c.save(); noArm(c, F);
  c.fillStyle = fill; spoly(c, body); c.fill(); c.fillStyle = tn(p, 0.9); c.fill();
  c.fillStyle = fill; spoly(c, [tp(-0.06, -0.045), tp(-0.1, -0.075), tp(-0.15, -0.045), tp(-0.158, 0.0), tp(-0.1, 0.0)]); c.fill(); // lid
  c.save(); spoly(c, body); c.clip();
  sk(c, cv(p, 0.95), w, () => { curve(c, tp(-0.155, 0.01), tp(-0.11, 0.024), tp(-0.06, 0.012)); curve(c, tp(-0.158, 0.13), tp(-0.13, 0.12), tp(-0.08, 0.13)); }); // lid seam, pocket top
  sk(c, cv(p, 0.75), w, () => { for (let i = 0; i < 3; i++) curve(c, tp(-0.168, 0.06 + i * 0.07), tp(-0.12, 0.05 + i * 0.07), tp(-0.07, 0.06 + i * 0.07)); }); // compression straps
  sk(c, cv(p, 0.55), w * 0.8, () => { for (let i = 0; i < 6; i++) { const y0 = 0.14 + i * 0.022; seg(c, tp(-0.165, y0), tp(-0.145, y0 + 0.011)); seg(c, tp(-0.145, y0 + 0.011), tp(-0.165, y0 + 0.022)); } }); // bungee zigzag
  sk(c, cv(p, 0.65), w, () => { curve(c, tp(-0.07, 0.03), tp(-0.075, 0.15), tp(-0.08, 0.27)); c.fillStyle = cv(p, 0.9); }); // back panel edge
  c.fillStyle = cv(p, 0.95); for (let i = 0; i < 3; i++) { const q = tp(-0.12 + i * 0.022, 0.06 + i * 0.07); c.fillRect(q[0] - 0.004 * u, q[1] - 0.006 * u, 0.008 * u, 0.012 * u); } // buckles
  if (wk > 0.5) sk(c, cv(p, 1.1), w * 1.1, () => { const a = tp(-0.165, 0.2); c.moveTo(a[0], a[1]); for (let i = 1; i <= 6; i++) { const q = tp(-0.165 + i * 0.012, 0.2 + (i % 2 ? 0.014 : -0.004)); c.lineTo(q[0], q[1]); } }); // tear
  c.restore();
  sk(c, fill, Math.max(1, 0.006 * u), () => { const a = tp(-0.1, -0.075); c.moveTo(a[0], a[1]); c.quadraticCurveTo(a[0] - 0.01 * u, a[1] - 0.025 * u, a[0] - 0.024 * u, a[1] - 0.008 * u); }); // haul loop
  // side mesh pocket + bottle
  const pk: P2[] = [tp(-0.162, 0.2), tp(-0.09, 0.205), tp(-0.085, 0.275), tp(-0.16, 0.272)];
  if (wk <= 0.6) {
    const b0 = tp(-0.142, 0.135), b1 = tp(-0.108, 0.135);
    c.fillStyle = fill; poly(c, [add(b0, [0, 0.025 * u]), b0, add(b0, [0.004 * u, -0.012 * u]), add(b1, [-0.004 * u, -0.012 * u]), b1, add(b1, [0, 0.025 * u])]); c.fill();
    sk(c, cv(p, 1), w, () => { seg(c, add(b0, [0.002 * u, 0.0]), add(b1, [-0.002 * u, 0.0])); c.rect(b0[0] + 0.009 * u, b0[1] - 0.024 * u, Math.abs(b1[0] - b0[0]) - 0.018 * u, 0.012 * u); seg(c, add(b0, [0.006 * u, 0.004 * u]), add(b0, [0.006 * u, 0.06 * u])); }); // cap + highlight
  }
  sk(c, cv(p, 0.8), w, () => { spoly(c, pk); }); sk(c, cv(p, 0.45), w * 0.7, () => { for (let i = 0; i < 6; i++) { seg(c, lerp2(pk[0], pk[1], i / 5), lerp2(pk[3], pk[2], i / 5)); } for (let j = 1; j < 3; j++) seg(c, lerp2(pk[0], pk[3], j / 3), lerp2(pk[1], pk[2], j / 3)); });
  // straps over the torso (clipped to the torso)
  c.save(); spoly(c, torsoL(F)); c.clip();
  const s0 = tp(-0.03, -0.04), s1 = tp(0.05, 0.05), s2 = tp(0.045, 0.2), s3 = tp(-0.07, 0.25);
  c.fillStyle = fill; c.beginPath(); c.moveTo(s0[0] - 0.012 * u, s0[1]); c.quadraticCurveTo(s1[0] - 0.016 * u, s1[1], s2[0] - 0.014 * u, s2[1]); c.lineTo(s2[0] + 0.012 * u, s2[1]); c.quadraticCurveTo(s1[0] + 0.014 * u, s1[1], s0[0] + 0.014 * u, s0[1] - 0.006 * u); c.closePath(); c.fill();
  sk(c, cv(p, 0.95), w, () => { curve(c, add(s0, [-0.012 * u, 0]), add(s1, [-0.016 * u, 0]), add(s2, [-0.014 * u, 0])); curve(c, add(s0, [0.014 * u, -0.006 * u]), add(s1, [0.014 * u, 0]), add(s2, [0.012 * u, 0])); curve(c, s2, lerp2(s2, s3, 0.4), s3); });
  sk(c, cv(p, 0.8), w * 1.2, () => { seg(c, tp(0.01, 0.07), tp(0.07, 0.07)); }); c.fillStyle = cv(p, 1); const ss = tp(0.04, 0.07); c.fillRect(ss[0] - 0.005 * u, ss[1] - 0.004 * u, 0.01 * u, 0.008 * u); // sternum strap
  c.fillStyle = fill; poly(c, [pp(-0.085, -0.075), pp(0.07, -0.08), pp(0.07, -0.05), pp(-0.085, -0.045)]); c.fill(); // hip belt
  sk(c, cv(p, 0.9), w, () => { seg(c, pp(-0.085, -0.074), pp(0.07, -0.079)); seg(c, pp(-0.085, -0.046), pp(0.07, -0.051)); });
  c.fillStyle = cv(p, 1.1); const bk = pp(0.055, -0.064); c.fillRect(bk[0] - 0.009 * u, bk[1] - 0.008 * u, 0.016 * u, 0.016 * u);
  c.restore();
  if (wk > 0.6) { // empty bottle hanging on a cord from the shoulder strap, swinging
    const top = tp(0.04, 0.13), sw = 0.16 * Math.sin(t * 1.3) + 0.06 * Math.sin(t * 2.7 + 1), ax = rotv(sw), bt = add(top, ax, 0.05 * u), [, n] = nrm(top, bt);
    sk(c, fill, Math.max(1, 0.0028 * u), () => seg(c, top, bt));
    const bb = add(bt, ax, 0.1 * u); c.fillStyle = fill; poly(c, [add(bt, n, 0.006 * u), add(add(bt, ax, 0.016 * u), n, 0.018 * u), add(bb, n, 0.018 * u), add(bb, n, -0.018 * u), add(add(bt, ax, 0.016 * u), n, -0.018 * u), add(bt, n, -0.006 * u)]); c.fill();
    sk(c, cv(p, 1), w, () => { seg(c, add(add(bt, ax, 0.024 * u), n, 0.011 * u), add(add(bb, ax, -0.012 * u), n, 0.011 * u)); seg(c, add(add(bt, ax, 0.004 * u), n, 0.008 * u), add(add(bt, ax, 0.004 * u), n, -0.008 * u)); }); // empty: highlight line, open neck
    sk(c, cv(p, 0.6), w * 0.8, () => { for (let i = 0; i < 3; i++) { const q = add(bt, ax, (0.04 + i * 0.02) * u); seg(c, add(q, n, 0.018 * u), add(q, n, -0.018 * u)); } });
  }
  c.restore();
}
/** short gnarled root through a gripping fist (rope grip axis), drawn before drawGripFingers; extends into the slope (+x) */
function rootThrough(c: C2, p: Pal, J: Joints, which: "F" | "B", fill: string, seed: number) {
  const a = handAnchor(J, which), u = J.u, o: P2 = [a.x, a.y], v = rotv(a.ang), n: P2 = [-v[1], v[0]];
  const A0 = add(o, v, -0.09 * u), B0 = add(add(o, v, 0.13 * u), n, 0.02 * u * (hash(seed) - 0.5));
  c.save(); c.fillStyle = fill; c.strokeStyle = fill; c.lineCap = "round";
  c.beginPath(); const m = add(lerp2(A0, B0, 0.5), n, 0.012 * u); c.moveTo(A0[0], A0[1]); c.quadraticCurveTo(m[0], m[1], B0[0], B0[1]); c.lineWidth = 0.016 * u; c.stroke();
  c.lineWidth = 0.007 * u; c.beginPath(); const r0 = add(lerp2(A0, B0, 0.15), n, 0.004 * u); c.moveTo(r0[0], r0[1]); c.quadraticCurveTo(r0[0] - 0.02 * u * J.d, r0[1] + 0.02 * u, r0[0] - 0.012 * u * J.d, r0[1] + 0.05 * u); c.stroke(); // rootlet
  sk(c, cv(p, 0.7), Math.max(0.7, 0.002 * u), () => { for (let i = 0; i < 5; i++) { const q = lerp2(A0, B0, 0.1 + i * 0.2); seg(c, add(q, n, 0.006 * u), add(add(q, n, -0.004 * u), v, 0.012 * u)); } });
  c.restore(); drawGripFingers(c, J, which, fill);
}

// ================================================================ PEOPLE
const torchFwd = (x: number, y: number, H: number, pose0: SidePose, t: number, sd: number): P2 | undefined => {
  if (pose0.walk !== undefined || pose0.posture) return undefined; const d = pose0.dir ?? 1;
  return [x + d * (0.165 + 0.01 * Math.sin(t * 0.7 + sd)) * H, y - (0.56 + 0.008 * Math.sin(t * 0.9 + sd * 2)) * H];
};
const swayOf = (J: Joints, pose: SidePose, t: number, sd: number) => (J.local.walking ? 0.006 : 0.002) * J.u * Math.sin((pose.walk ?? t) * 2 + sd);
/** stanley act "cling": wrist targets of both hands on the slope (WORLD; far hand higher), so a shot can draw the root anchors there.
 *  The slope face rises toward dir at ≈ 80°; Stanley's chest is ≈ 0.2H from it. */
export function clingHolds(x: number, y: number, H: number, dir: 1 | -1 = 1): { far: P2; near: P2 } {
  return { far: [x + dir * 0.26 * H, y - 1.0 * H], near: [x + dir * 0.27 * H, y - 0.79 * H] };
}
const CLING_PH = 2 * Math.PI * 0.82; // static walk phase: near knee raised onto a foothold

/** Stanley. act: hike (walking with pack, thumbs in the straps / one hand on a trekking pole), phone (holding phone at chest, looking down),
 *  slump (sitting against a rock/root, weak), cling (on a steep slope, both hands gripping roots, body tilted to the slope), lie (on side,
 *  exhausted), helped (arm over a rescuer's shoulder, stagger), listen (head up, still). weak 0..1 = exhaustion (head droop, shoulders),
 *  pack = backpack on, headlamp = small headlamp on the cap (light comes from the shot's lights; headlampOf(J) gives its origin). */
export type StanleyOpt = { t: number; act?: "hike" | "phone" | "slump" | "cling" | "lie" | "helped" | "listen"; weak?: number; pack?: boolean; headlamp?: boolean; seed?: number };
export function stanley(c: C2, p: Pal, x: number, y: number, H: number, fill: string, pose0: SidePose, o: StanleyOpt): Joints {
  const act = o.act ?? "hike", t = o.t, sd = o.seed ?? 3, u = H, d = pose0.dir ?? 1, wk = clamp01(o.weak ?? 0), pack = o.pack ?? true;
  const look: Look = { age: "adult", hairStyle: "cap", line: cv(p, 0.95) };
  const pose: SidePose = { idle: { t, seed: sd, amount: 0.85 * (1 - 0.55 * wk) }, lean: 0.1 * wk, head: 0.28 * wk, eye: Math.max(0.3 * wk, slowBlink(t, 0.8 * wk)), curlF: 0.25 + 0.2 * wk, curlB: 0.25 + 0.2 * wk };
  const W = (fx: number, fy: number): P2 => [x + d * fx * u, y - fy * u];
  if (act === "hike") Object.assign(pose, { lean: 0.12 + 0.08 * wk, head: 0.05 + 0.2 * wk, gripB: "fist" });
  else if (act === "phone") Object.assign(pose, { gripB: "phone", torchOn: 1, reachB: W(0.17, 0.66 + 0.004 * Math.sin(t * 1.1)), holdAngB: 2.35, head: 0.36, look: 0.04, gripF: "relaxed", curlF: 0.5, reachF: W(0.07, 0.56) });
  else if (act === "slump") Object.assign(pose, { posture: "kneesUp", head: 0.34 + 0.2 * wk, lean: 0.3, eye: Math.max(0.45 * wk, slowBlink(t, wk)) });
  else if (act === "cling") { const hd0 = clingHolds(x, y, H, d); Object.assign(pose, { walk: CLING_PH, stride: 0.5, roll: 0.17, lean: 0.06, head: -0.18 + 0.38 * wk, gripF: "rope", gripB: "rope", reachF: hd0.far, reachB: hd0.near }); }
  else if (act === "lie") Object.assign(pose, { posture: "lie", eye: Math.max(0.55, 0.75 * wk), head: 0.1 });
  else if (act === "helped") Object.assign(pose, { gait: "stagger", head: 0.26 + 0.12 * wk, lean: 0.16, gripF: "relaxed", curlF: 0.6, reachF: W(0.05, 0.8), curlB: 0.6 });
  else if (act === "listen") Object.assign(pose, { head: -0.16, look: -0.04, idle: { t, seed: sd, amount: 0.3 } });
  Object.assign(pose, pose0);
  if (act === "hike" && pack && !pose0.reachB) { const J1 = sideJoints(x, y, H, pose, look), F1 = frame(J1, look); pose.reachB = toW(F1, add(F1.tp(0.05, 0.1), [0, 0.012 * u])); }
  const J0 = sideJoints(x, y, H, pose, look), F0 = frame(J0, look), sw = swayOf(J0, pose, t, sd);
  const top = topPoly(F0, 0.04, 0.01, sw * 0.4);
  loc(c, F0, () => { c.fillStyle = fill; trousersBehind(c, F0, look, 1.16); spoly(c, top.pts); c.fill(); farSleeve(c, F0, false); });
  const J = sideFigure(c, x, y, H, fill, look, pose), F = frame(J, look), L = J.local, mud = 0.3 + 0.7 * wk;
  loc(c, F, () => {
    for (const G of [L.LF, L.LB]) hikingShoe(c, p, F, G, fill, mud);
    // trekking pants: zip-off line above the knee, cargo pocket with flap, knee darts, cuff
    trouserCarve(c, p, F, 0.84);
    const G = L.LB, [v1, n1] = nrm(G.h, G.k), zk = lerp2(G.h, G.k, 0.86);
    sk(c, cv(p, 0.95), F.lw, () => { seg(c, add(zk, n1, 0.03 * u), add(zk, n1, -0.03 * u)); });
    sk(c, cv(p, 0.5), F.lw * 0.7, () => { for (let i = -5; i <= 5; i++) { const q = add(add(zk, n1, i * 0.005 * u), v1, 0.003 * u); seg(c, q, add(q, v1, 0.004 * u)); } });
    const pc = lerp2(G.h, G.k, 0.5); sk(c, cv(p, 0.85), F.lw, () => { poly(c, [add(add(pc, n1, -0.026 * u), v1, -0.03 * u), add(add(pc, n1, 0.022 * u), v1, -0.03 * u), add(add(pc, n1, 0.024 * u), v1, 0.04 * u), add(add(pc, n1, -0.026 * u), v1, 0.04 * u)]); seg(c, add(add(pc, n1, -0.028 * u), v1, -0.015 * u), add(add(pc, n1, 0.025 * u), v1, -0.015 * u)); });
    if (wk > 0.15) { c.fillStyle = cv(p, 0.7 * wk); for (let i = 0; i < 7; i++) { const q = lerp2(G.k, G.a, 0.15 + 0.1 * i); c.beginPath(); c.ellipse(q[0] + (hash(i * 2.3 + sd) - 0.5) * 0.02 * u, q[1], 0.008 * u, 0.0028 * u, hash(i + sd) * 3, 0, TAU); c.fill(); } } // mud
    // quick-dry tee: tint, hem, raglan seam, chest logo, mesh side panel dots, folds; torn + dirty when weak
    c.save(); noArm(c, F); spoly(c, top.pts); c.clip(); c.fillStyle = tn(p, 0.7); c.fill();
    sk(c, cv(p, 0.85), F.lw, () => { hemLine(c, top.hem, [0, -0.009 * u]); curve(c, F.tp(-0.035, -0.03), F.tp(0.0, 0.0), F.tp(0.036, -0.028)); curve(c, F.tp(-0.01, -0.034), F.tp(-0.04, 0.02), F.tp(-0.06, 0.06)); });
    sk(c, cv(p, 0.45), F.lw, () => { curve(c, F.tp(0.03, 0.2), F.tp(0.05, 0.26), F.pp(0.04, 0.0)); curve(c, F.tp(-0.05, 0.22), F.tp(-0.06, 0.28), F.pp(-0.07, 0.02)); });
    c.fillStyle = cv(p, 0.45); for (let i = 0; i < 18; i++) { const q = F.tp(-0.04 + (i % 3) * 0.012, 0.1 + Math.floor(i / 3) * 0.018); c.beginPath(); c.arc(q[0], q[1], 0.0016 * u, 0, TAU); c.fill(); }
    sk(c, cv(p, 0.95), F.lw, () => { const q = F.tp(0.045, 0.04), s = 0.012 * u; c.moveTo(q[0] - s, q[1] + s * 0.6); c.lineTo(q[0] - s * 0.2, q[1] - s * 0.6); c.lineTo(q[0] + s * 0.2, q[1]); c.lineTo(q[0] + s * 0.5, q[1] - s * 0.3); c.lineTo(q[0] + s, q[1] + s * 0.6); c.closePath(); });
    if (wk > 0.2) sk(c, cv(p, wk), F.lw, () => { const [b, m] = top.hem; for (let i = 0; i < 3; i++) { const q = lerp2(b, m, 0.25 + i * 0.25); c.moveTo(q[0] - 0.006 * u, q[1] - 0.003 * u); c.lineTo(q[0], q[1] - 0.02 * u); c.lineTo(q[0] + 0.006 * u, q[1] - 0.003 * u); } for (let i = 0; i < 10; i++) { const q = F.tp(-0.05 + hash(i * 3.1 + sd) * 0.11, 0.1 + hash(i * 7.3) * 0.18); seg(c, q, add(q, [0.012 * u, 0.012 * u])); } });
    c.restore();
    nearShortSleeve(c, p, F, fill, top.pts);
    if (wk > 0.3) { const A = L.AB; sk(c, cv(p, 0.8 * wk), F.lw * 0.8, () => { for (let i = 0; i < 3; i++) { const q = lerp2(A.el, A.ha, 0.25 + i * 0.22); seg(c, add(q, [-0.008 * u, -0.004 * u]), add(q, [0.008 * u, 0.006 * u])); } }); } // forearm scratches
    const A = L.AB; c.fillStyle = fill; const wq = lerp2(A.el, A.ha, 0.9), [, nw] = nrm(A.el, A.ha); poly(c, [add(wq, nw, 0.018 * u), add(add(wq, nw, 0.018 * u), unit(sub(A.ha, A.el)), 0.012 * u), add(add(wq, nw, -0.018 * u), unit(sub(A.ha, A.el)), 0.012 * u), add(wq, nw, -0.018 * u)]); c.fill(); // sports watch
    sk(c, cv(p, 0.9), F.lw * 0.8, () => { const q = add(wq, unit(sub(A.ha, A.el)), 0.006 * u); c.moveTo(q[0] + 0.006 * u, q[1]); c.arc(q[0], q[1], 0.006 * u, 0, TAU); });
  });
  if (pack) loc(c, F, () => backpack(c, p, F, fill, t, wk));
  capExtras(c, p, F, !!o.headlamp, fill);
  stubble(c, p, F, 0.35 + 0.5 * wk); weakFace(c, p, F, wk);
  if (act === "cling" && !pose0.reachF && !pose0.gripF) { rootThrough(c, p, J, "F", fill, sd); }
  if (act === "cling" && !pose0.reachB && !pose0.gripB) { rootThrough(c, p, J, "B", fill, sd + 1); }
  return J;
}

/** a friend of Stanley (20s). act: stand, phone (calling, phone at the ear), torch (holding a torch forward), point. seed varies hair / top. */
export type KawanOpt = { t: number; seed: number; act?: "stand" | "phone" | "torch" | "point" };
export function kawan(c: C2, p: Pal, x: number, y: number, H: number, fill: string, pose0: SidePose, o: KawanOpt): Joints {
  const act = o.act ?? "stand", t = o.t, sd = o.seed, u = H, d = pose0.dir ?? 1, r = (k: number) => hash(sd * 11.3 + k * 2.71);
  const fem = r(1) < 0.3, hoodie = r(2) < 0.45;
  const look: Look = { age: "adult", hairStyle: fem ? "longTied" : r(3) < 0.5 ? "short" : "crop", fem, thin: !fem && r(4) < 0.4, line: cv(p, 0.95) };
  const pose: SidePose = { idle: { t, seed: sd, amount: 0.85 } };
  const W = (fx: number, fy: number): P2 => [x + d * fx * u, y - fy * u];
  if (act === "torch") Object.assign(pose, { torch: "F", torchOn: 1, reachF: torchFwd(x, y, H, pose0, t, sd) });
  else if (act === "point") Object.assign(pose, { gripF: "point", reachF: W(0.31, 0.9 + 0.006 * Math.sin(t * 0.8)), head: -0.08, gripB: "fist" });
  else if (act === "phone") Object.assign(pose, { gripB: "phone", holdAngB: Math.PI - 0.3, head: 0.06, gripF: "fist", reachF: W(0.06, 0.55) });
  Object.assign(pose, pose0);
  if (act === "phone" && !pose0.reachB) { const J1 = sideJoints(x, y, H, pose, look), F1 = frame(J1, look), e = toW(F1, F1.hp(0.12, 0.2)); pose.reachB = [e[0] - d * 0.01 * u, e[1] + 0.07 * u]; }
  const J0 = sideJoints(x, y, H, pose, look), F0 = frame(J0, look), sw = swayOf(J0, pose, t, sd);
  const top = topPoly(F0, hoodie ? 0.06 : 0.04, hoodie ? 0.014 : 0.008, sw * 0.4);
  loc(c, F0, () => { c.fillStyle = fill; trousersBehind(c, F0, look, 1.1); spoly(c, top.pts); c.fill(); farSleeve(c, F0, hoodie);
    if (hoodie) { spoly(c, [F0.hp(-0.5, 0.5), F0.hp(-0.95, 0.2), F0.tp(-0.085, 0.02), F0.tp(-0.02, -0.02)]); c.fill(); } }); // hood bunched behind the neck
  const J = sideFigure(c, x, y, H, fill, look, pose), F = frame(J, look), L = J.local;
  loc(c, F, () => {
    for (const G of [L.LF, L.LB]) rubberShoe(c, p, F, G, fill);
    trouserCarve(c, p, F, 0.9); const G = L.LB, [, n1] = nrm(G.h, G.k);
    sk(c, cv(p, 0.55), F.lw, () => { seg(c, F.pp(0.03, -0.02), F.pp(0.062, 0.05)); seg(c, add(lerp2(G.h, G.k, 0.2), n1, -0.02 * u), add(lerp2(G.h, G.k, 0.36), n1, -0.026 * u)); }); // jeans pocket, back pocket
    c.save(); noArm(c, F); spoly(c, top.pts); c.clip(); c.fillStyle = tn(p, 0.8); c.fill();
    sk(c, cv(p, 0.85), F.lw, () => { hemLine(c, top.hem, [0, -0.009 * u]); if (hoodie) { hemLine(c, top.hem, [0, -0.02 * u]); curve(c, F.tp(-0.01, 0.17), F.tp(0.04, 0.19), F.tp(0.07, 0.15)); seg(c, F.tp(0.03, 0.0), F.tp(0.028, 0.08)); seg(c, F.tp(0.045, 0.0), F.tp(0.047, 0.09)); } else curve(c, F.tp(-0.035, -0.03), F.tp(0.0, 0.0), F.tp(0.036, -0.028)); });
    sk(c, cv(p, 0.45), F.lw, () => { curve(c, F.tp(0.03, 0.2), F.tp(0.05, 0.26), F.pp(0.04, 0.0)); curve(c, F.tp(-0.05, 0.22), F.tp(-0.06, 0.28), F.pp(-0.07, 0.02)); });
    if (!hoodie) sk(c, cv(p, 0.8), F.lw, () => { for (let i = 0; i < 3; i++) seg(c, F.tp(-0.06, 0.07 + i * 0.022), F.tp(0.072, 0.07 + i * 0.022)); }); // striped tee
    c.restore();
    if (hoodie) nearLongSleeve(c, p, F, 0.9); else nearShortSleeve(c, p, F, fill, top.pts);
    // sling bag strap across the chest (car keys, wallet)
    c.save(); noArm(c, F); spoly(c, torsoL(F)); c.clip(); sk(c, cv(p, 0.9), F.lw * 1.4, () => { seg(c, F.tp(-0.03, -0.035), F.pp(0.05, -0.04)); }); c.restore();
  });
  return J;
}

/** Bomba / SAR rescuer: helmet with headlamp, uniform with reflective stripes, harness, radio on the chest.
 *  act: stand, torch, radio (hand to the radio at the mouth), rope (both hands on a rope going up-slope), point, help (supporting someone). */
export type PenyelamatOpt = { t: number; seed: number; act?: "stand" | "torch" | "radio" | "rope" | "point" | "help" };
export function penyelamat(c: C2, p: Pal, x: number, y: number, H: number, fill: string, pose0: SidePose, o: PenyelamatOpt): Joints {
  const act = o.act ?? "stand", t = o.t, sd = o.seed, u = H, d = pose0.dir ?? 1;
  const look: Look = { age: "adult", hairStyle: "helmet", line: cv(p, 0.95), belly: hash(sd * 2.1) * 0.006 };
  const pose: SidePose = { idle: { t, seed: sd, amount: 0.75 } };
  const W = (fx: number, fy: number): P2 => [x + d * fx * u, y - fy * u];
  if (act === "torch") Object.assign(pose, { torch: "F", torchOn: 1, reachF: torchFwd(x, y, H, pose0, t, sd) });
  else if (act === "point") Object.assign(pose, { gripF: "point", reachF: W(0.31, 0.9), head: -0.06 });
  else if (act === "rope") Object.assign(pose, { gripF: "rope", gripB: "rope", reachF: W(0.27, 0.97 + 0.01 * Math.sin(t * 0.9 + sd)), reachB: W(0.17, 0.8), lean: 0.06, head: -0.12 });
  else if (act === "help") Object.assign(pose, { gripF: "open", curlF: 0.5, reachF: W(-0.06, 0.56), gripB: "fist", reachB: W(0.04, 0.8), head: 0.12, lean: 0.06 });
  else if (act === "radio") Object.assign(pose, { gripB: "phone", drawHeld: false, holdAngB: Math.PI, head: 0.06 });
  Object.assign(pose, pose0);
  if (act === "radio" && !pose0.reachB) { const J1 = sideJoints(x, y, H, pose, look), F1 = frame(J1, look), m = toW(F1, F1.hp(0.75, 0.52)); pose.reachB = [m[0] + d * 0.012 * u, m[1] + 0.065 * u]; }
  const J0 = sideJoints(x, y, H, pose, look), F0 = frame(J0, look), top = topPoly(F0, 0.04, 0.008);
  loc(c, F0, () => { c.fillStyle = fill; trousersBehind(c, F0, look, 1.14); spoly(c, top.pts); c.fill(); farSleeve(c, F0, true);
    const hp0 = F0.pp(-0.092, -0.03); c.beginPath(); c.roundRect(hp0[0] - 0.02 * u, hp0[1] - 0.004 * u, 0.034 * u, 0.055 * u, 0.006 * u); c.fill(); }); // rear pouch
  const J = sideFigure(c, x, y, H, fill, look, pose), F = frame(J, look), L = J.local;
  loc(c, F, () => {
    boot(c, p, F, L.LF, fill); boot(c, p, F, L.LB, fill);
    trouserCarve(c, p, F, 0.6);
    for (const G of [L.LF, L.LB]) { c.fillStyle = refl(p, G === L.LB ? 1 : 0.55); spoly(c, bandP(G.k, G.a, 0.5, 0.02 * u, 0.024 * u * F.wd)); c.fill(); } // shin reflective bands
    const G = L.LB, [v1, n1] = nrm(G.h, G.k), pc = lerp2(G.h, G.k, 0.52);
    sk(c, cv(p, 0.8), F.lw, () => { poly(c, [add(add(pc, n1, -0.026 * u), v1, -0.03 * u), add(add(pc, n1, 0.024 * u), v1, -0.03 * u), add(add(pc, n1, 0.024 * u), v1, 0.04 * u), add(add(pc, n1, -0.026 * u), v1, 0.04 * u)]); }); // cargo pocket
    // harness leg loop on the near thigh
    sk(c, cv(p, 1.05), F.lw * 2, () => { const q = lerp2(G.h, G.k, 0.18); seg(c, add(q, n1, 0.045 * u), add(add(q, n1, -0.044 * u), v1, 0.012 * u)); });
    c.save(); noArm(c, F);
    c.save(); spoly(c, top.pts); c.clip(); c.fillStyle = tn(p, 0.55); c.fill();
    c.fillStyle = refl(p); for (const yy of [0.115, 0.205]) { poly(c, [F.tp(-0.085, yy), F.tp(0.09, yy), F.tp(0.09, yy + 0.016), F.tp(-0.085, yy + 0.016)]); c.fill(); } // torso stripes
    sk(c, cv(p, 0.85), F.lw, () => { seg(c, F.tp(0.062, -0.026), F.tp(0.074, 0.2)); curve(c, F.tp(-0.035, -0.04), F.tp(0.02, -0.012), F.tp(0.062, -0.026)); const q = F.tp(0.012, 0.035); c.rect(q[0], q[1], 0.036 * u, 0.04 * u); seg(c, add(q, [0, 0.012 * u]), add(q, [0.036 * u, 0.012 * u])); }); // placket, collar, chest pocket
    c.restore();
    // harness: chest straps (Y), wide waist belt, belay loop, carabiner + figure-8 descender
    c.save(); spoly(c, torsoL(F)); c.clip();
    sk(c, cv(p, 1), F.lw * 1.8, () => { seg(c, F.tp(-0.02, -0.035), F.tp(0.045, 0.14)); seg(c, F.tp(0.045, 0.14), F.pp(0.05, -0.08)); });
    c.fillStyle = fill; poly(c, [F.pp(-0.09, -0.085), F.pp(0.082, -0.09), F.pp(0.082, -0.055), F.pp(-0.09, -0.05)]); c.fill();
    sk(c, cv(p, 1), F.lw * 1.1, () => { seg(c, F.pp(-0.09, -0.083), F.pp(0.082, -0.088)); seg(c, F.pp(-0.09, -0.052), F.pp(0.082, -0.057)); for (let i = 0; i < 4; i++) { const q = F.pp(-0.07 + i * 0.035, -0.07); seg(c, add(q, [-0.006 * u, 0]), add(q, [0.006 * u, 0])); } });
    c.restore();
    const bl = F.pp(0.085, -0.05); sk(c, cv(p, 1.1), F.lw * 1.2, () => { c.moveTo(bl[0] + 0.012 * u, bl[1] + 0.016 * u); c.ellipse(bl[0], bl[1] + 0.016 * u, 0.012 * u, 0.018 * u, 0.2, 0, TAU); }); // carabiner
    sk(c, cv(p, 1), F.lw * 1.1, () => { const q = add(bl, [0.004 * u, 0.046 * u]); c.moveTo(q[0] + 0.008 * u, q[1]); c.arc(q[0], q[1], 0.008 * u, 0, TAU); c.moveTo(q[0] + 0.012 * u, q[1] + 0.02 * u); c.arc(q[0], q[1] + 0.02 * u, 0.012 * u, 0, TAU); }); // figure-8
    c.restore();
    // chest radio in its pouch: box, antenna, PTT, grille, coiled lead to the shoulder mic
    const rd = F.tp(0.072, 0.03); c.fillStyle = fill; c.beginPath(); c.roundRect(rd[0] - 0.012 * u, rd[1] - 0.022 * u, 0.026 * u, 0.046 * u, 0.004 * u); c.fill();
    c.lineWidth = Math.max(1, 0.004 * u); c.strokeStyle = fill; c.beginPath(); c.moveTo(rd[0] + 0.006 * u, rd[1] - 0.022 * u); c.lineTo(rd[0] + 0.008 * u, rd[1] - 0.056 * u); c.stroke();
    sk(c, cv(p, 0.9), F.lw, () => { c.rect(rd[0] - 0.008 * u, rd[1] - 0.014 * u, 0.017 * u, 0.012 * u); for (let i = 0; i < 3; i++) seg(c, [rd[0] - 0.007 * u, rd[1] + 0.006 * u + i * 0.004 * u], [rd[0] + 0.008 * u, rd[1] + 0.006 * u + i * 0.004 * u]); });
    c.fillStyle = cv(p, 1.1); c.beginPath(); c.arc(rd[0] + 0.008 * u, rd[1] - 0.06 * u, 0.0035 * u, 0, TAU); c.fill();
    sk(c, cv(p, 0.7), F.lw * 0.8, () => { const a = add(rd, [-0.012 * u, 0.012 * u]), b = F.tp(-0.012, -0.024); for (let i = 0; i <= 10; i++) { const q = lerp2(a, b, i / 10), q2 = add(q, [Math.sin(i * 2.4) * 0.004 * u, 0]); i ? c.lineTo(q2[0], q2[1]) : c.moveTo(q2[0], q2[1]); } });
    // near long sleeve: reflective bands on the upper arm + forearm, shoulder patch, cuff
    const A = L.AB; c.fillStyle = refl(p); spoly(c, bandP(A.sh, A.el, 0.62, 0.016 * u, 0.027 * u * F.wd)); c.fill(); spoly(c, bandP(A.el, A.ha, 0.55, 0.014 * u, 0.022 * u * F.wd)); c.fill();
    nearLongSleeve(c, p, F, 0.92);
    const sp = lerp2(A.sh, A.el, 0.3); sk(c, cv(p, 0.95), F.lw, () => { c.moveTo(sp[0] + 0.013 * u, sp[1]); c.arc(sp[0], sp[1], 0.013 * u, 0, TAU); c.moveTo(sp[0] + 0.007 * u, sp[1]); c.arc(sp[0], sp[1], 0.007 * u, 0, TAU); });
  });
  rescueHelmet(c, p, F, fill);
  if (act === "rope" && !pose0.reachF) { // rope: up-slope beyond the upper hand, down through the lower hand to the descender on the harness
    const [a, b] = ropeLine(J, 0.0), v = unit(sub(b, a)), top = add(b, v, 1.4 * u), dsc = toW(F, add(F.pp(0.09, -0.05), [0.004 * u, 0.066 * u]));
    c.save(); c.strokeStyle = fill; c.lineCap = "round"; c.lineWidth = Math.max(1.2, 0.011 * u);
    c.beginPath(); c.moveTo(top[0], top[1]); c.lineTo(a[0], a[1]); c.quadraticCurveTo(a[0] - d * 0.01 * u, (a[1] + dsc[1]) / 2, dsc[0], dsc[1]); c.stroke();
    const tail0 = dsc, tail1: P2 = [dsc[0] - d * 0.05 * u, dsc[1] + 0.25 * u + 0.01 * u * Math.sin(t * 1.1)]; c.beginPath(); c.moveTo(tail0[0], tail0[1]); c.quadraticCurveTo(tail0[0] + d * 0.03 * u, tail0[1] + 0.15 * u, tail1[0], tail1[1]); c.stroke(); // slack tail
    sk(c, cv(p, 0.8), Math.max(0.7, 0.0025 * u), () => { const n0: P2 = [-v[1], v[0]]; for (let i = 0; i < 40; i++) { const q = lerp2(a, top, i / 40); seg(c, add(q, n0, 0.005 * u), add(add(q, n0, -0.005 * u), v, 0.008 * u)); } }); // twist
    c.restore(); drawGripFingers(c, J, "F", fill); drawGripFingers(c, J, "B", fill);
  }
  if (act === "radio" && !pose0.gripB) { // handheld radio at the mouth (fingers wrap over it)
    const an = handAnchor(J, "B"), o2: P2 = [an.x, an.y]; c.save(); c.translate(o2[0], o2[1]); c.rotate(-an.ang + Math.PI); c.fillStyle = fill;
    c.beginPath(); c.roundRect(-0.011 * u, -0.045 * u, 0.022 * u, 0.07 * u, 0.004 * u); c.fill(); c.fillRect(0.003 * u, -0.075 * u, 0.004 * u, 0.032 * u);
    sk(c, cv(p, 0.95), F.lw, () => { for (let i = 0; i < 4; i++) seg(c, [-0.007 * u, -0.036 * u + i * 0.005 * u], [0.007 * u, -0.036 * u + i * 0.005 * u]); }); c.restore();
    drawGripFingers(c, J, "B", fill);
  }
  return J;
}

/** Bidayuh villager (Bau): act: stand, listen (head turned, still), cupEar (hand cupped at the ear), point, call (hands cupped at mouth).
 *  seed varies: cap / bare head / towel tied on the head, t-shirt or long-sleeve work shirt, trousers rolled at the calf, kasut getah,
 *  parang in a rattan-bound wooden sheath, some carry a woven rattan back basket (tambok). old = elder (stoop, thinner hair). */
export type PendudukOpt = { t: number; seed: number; act?: "stand" | "listen" | "cupEar" | "point" | "call"; old?: boolean };
export function penduduk(c: C2, p: Pal, x: number, y: number, H: number, fill: string, pose0: SidePose, o: PendudukOpt): Joints {
  const act = o.act ?? "stand", t = o.t, sd = o.seed, u = H, d = pose0.dir ?? 1, r = (k: number) => hash(sd * 13.7 + k * 3.31), old = !!o.old;
  const head = old ? (r(1) < 0.5 ? "balding" : "cap") : (["cap", "short", "crop", "short"] as const)[Math.floor(r(1) * 4)];
  const towel = !old && head !== "cap" && r(2) < 0.35, longSl = r(3) < 0.5, basket = r(4) < 0.4, parang = r(5) < 0.65;
  const look: Look = { age: old ? "elder" : "adult", hairStyle: head, thin: r(6) < 0.5, line: cv(p, 0.95) };
  const pose: SidePose = { idle: { t, seed: sd, amount: 0.85 } };
  const W = (fx: number, fy: number): P2 => [x + d * fx * u, y - fy * u];
  if (act === "listen") Object.assign(pose, { head: -0.1, look: -0.03, idle: { t, seed: sd, amount: 0.25 } });
  else if (act === "cupEar") Object.assign(pose, { gripB: "ear", head: -0.06, idle: { t, seed: sd, amount: 0.25 } });
  else if (act === "point") Object.assign(pose, { gripF: "point", reachF: W(0.3, 0.95 + 0.006 * Math.sin(t * 0.8)), head: -0.12 });
  else if (act === "call") Object.assign(pose, { gripF: "cupMouth", gripB: "cupMouth", head: -0.16, jaw: 0.55 + 0.1 * Math.sin(t * 2.3), eye: 0.2 });
  Object.assign(pose, pose0);
  const J0 = sideJoints(x, y, H, pose, look), F0 = frame(J0, look), sw = swayOf(J0, pose, t, sd), top = topPoly(F0, longSl ? 0.06 : 0.04, 0.01, sw * 0.5);
  loc(c, F0, () => { c.fillStyle = fill; trousersBehind(c, F0, look, 1.15); spoly(c, top.pts); c.fill(); farSleeve(c, F0, longSl);
    if (basket) { const b: P2[] = [F0.tp(-0.06, -0.06), F0.tp(-0.17, -0.07), F0.tp(-0.165, 0.27), F0.tp(-0.07, 0.25)]; poly(c, b); c.fill(); } }); // tambok behind
  const J = sideFigure(c, x, y, H, fill, look, pose), F = frame(J, look), L = J.local;
  loc(c, F, () => {
    for (const G of [L.LF, L.LB]) rubberShoe(c, p, F, G, fill);
    trouserCarve(c, p, F, 0.7);
    const G = L.LB, [, n2] = nrm(G.k, G.a); sk(c, cv(p, 0.75), F.lw, () => { for (let i = 0; i < 2; i++) { const q = lerp2(G.k, G.a, 0.64 + i * 0.05); seg(c, add(q, n2, 0.026 * u), add(q, n2, -0.026 * u)); } }); // rolled cuff
    c.save(); noArm(c, F); spoly(c, top.pts); c.clip(); c.fillStyle = tn(p, 0.8); c.fill();
    sk(c, cv(p, 0.85), F.lw, () => { hemLine(c, top.hem, [0, -0.009 * u]); if (longSl) { seg(c, F.tp(0.06, -0.02), F.tp(0.075, 0.2)); curve(c, F.tp(-0.03, -0.04), F.tp(0.02, -0.01), F.tp(0.06, -0.02)); const q = F.tp(0.02, 0.06); c.rect(q[0], q[1], 0.03 * u, 0.034 * u); } else curve(c, F.tp(-0.035, -0.03), F.tp(0.0, 0.0), F.tp(0.036, -0.028)); });
    sk(c, cv(p, 0.5), F.lw, () => { curve(c, F.tp(-0.012, 0.06), F.tp(-0.004, 0.2), F.pp(-0.014, 0.02)); curve(c, F.tp(0.035, 0.2), F.tp(0.05, 0.26), F.pp(0.045, 0.0)); for (let i = 0; i < 5; i++) { const q = F.tp(-0.05 + hash(i * 5.1 + sd) * 0.1, 0.06 + hash(i * 2.7 + sd) * 0.18); seg(c, q, add(q, [0.006 * u, 0.004 * u])); } }); // folds, worn spots
    c.restore();
    sk(c, cv(p, 1), F.lw * 1.3, () => { seg(c, F.pp(-0.088, -0.05), F.pp(0.08, -0.055)); }); // belt / rope waist tie
    if (basket) { // tambok: woven rattan basket, rim, base, shoulder rope over the near shoulder
      const b: P2[] = [F.tp(-0.06, -0.06), F.tp(-0.17, -0.07), F.tp(-0.165, 0.27), F.tp(-0.07, 0.25)];
      c.save(); poly(c, b); c.clip(); sk(c, cv(p, 0.7), F.lw * 0.8, () => { for (let i = -6; i < 14; i++) { const a = F.tp(-0.18, -0.08 + i * 0.024), e = F.tp(-0.05, -0.08 + i * 0.024 + 0.05); seg(c, a, e); const a2 = F.tp(-0.18, -0.08 + i * 0.024 + 0.05), e2 = F.tp(-0.05, -0.08 + i * 0.024); seg(c, a2, e2); } }); c.restore();
      sk(c, cv(p, 1), F.lw * 1.4, () => { seg(c, F.tp(-0.17, -0.06), F.tp(-0.06, -0.05)); seg(c, F.tp(-0.165, 0.255), F.tp(-0.07, 0.24)); });
      c.save(); noArm(c, F); spoly(c, torsoL(F)); c.clip(); sk(c, cv(p, 0.95), F.lw * 1.6, () => { curve(c, F.tp(-0.04, -0.04), F.tp(0.05, 0.04), F.tp(-0.06, 0.2)); }); c.restore();
    }
    if (parang) { // parang sheath hanging on the near hip, handle forward-up, rattan bindings
      c.save(); noArm(c, F); const s0 = F.pp(0.02, -0.03), s1 = F.pp(-0.1, 0.17), [v, n] = nrm(s0, s1);
      c.fillStyle = fill; poly(c, [add(s0, n, 0.014 * u), add(s1, n, 0.018 * u), add(add(s1, v, 0.012 * u), n, 0.0), add(s1, n, -0.012 * u), add(s0, n, -0.012 * u)]); c.fill();
      sk(c, cv(p, 0.95), F.lw, () => { for (let i = 0; i < 5; i++) { const q = lerp2(s0, s1, 0.12 + i * 0.2); seg(c, add(q, n, 0.015 * u), add(q, n, -0.013 * u)); seg(c, add(add(q, v, 0.006 * u), n, 0.015 * u), add(add(q, v, 0.006 * u), n, -0.013 * u)); } });
      const h0 = add(s0, v, -0.005 * u), h1 = add(add(s0, v, -0.07 * u), n, 0.012 * u); c.fillStyle = fill; tube(c, h0, h1, 0.008 * u, 0.006 * u);
      sk(c, cv(p, 0.8), F.lw, () => { c.moveTo(h1[0], h1[1]); c.quadraticCurveTo(h1[0] - 0.012 * u, h1[1] - 0.012 * u, h1[0] - 0.004 * u, h1[1] - 0.02 * u); for (let i = 0; i < 3; i++) { const q = lerp2(h0, h1, 0.25 + i * 0.25); seg(c, add(q, n, 0.007 * u), add(q, n, -0.007 * u)); } });
      c.restore();
    }
    if (longSl) nearLongSleeve(c, p, F, 0.86); else nearShortSleeve(c, p, F, fill, top.pts);
  });
  if (towel) hd(c, F, (k) => { c.fillStyle = fill; c.beginPath(); c.moveTo(0.46, -0.32); c.bezierCurveTo(0.5, -0.9, -0.55, -0.98, -0.68, -0.32); c.quadraticCurveTo(-0.1, -0.4, 0.46, -0.32); c.fill();
    c.beginPath(); c.moveTo(-0.62, -0.34); c.quadraticCurveTo(-0.95, -0.2, -0.9, 0.12); c.lineTo(-0.74, 0.1); c.quadraticCurveTo(-0.76, -0.12, -0.5, -0.3); c.fill(); // knot tail
    sk(c, cv(p, 0.75), F.lw * k, () => { for (let i = 0; i < 3; i++) { c.moveTo(0.42, -0.38 - i * 0.12); c.quadraticCurveTo(-0.1, -0.5 - i * 0.14, -0.62, -0.36 - i * 0.06); } c.moveTo(-0.66, -0.36); c.arc(-0.64, -0.34, 0.06, 0, TAU); }); });
  else if (head === "cap") hd(c, F, (k) => { sk(c, cv(p, 0.8), F.lw * k, () => { c.moveTo(0.4, -0.36); c.quadraticCurveTo(0.62, -0.42, 0.86, -0.31); c.moveTo(-0.62, -0.24); c.quadraticCurveTo(-0.1, -0.35, 0.42, -0.31); }); });
  if (old || r(7) < 0.3) stubble(c, p, F, old ? 0.9 : 0.5);
  return J;
}

/** Stanley's parents (Chinese Malaysian, 50s). role ibu (short permed hair, blouse) / bapa (short grey hair, polo shirt).
 *  act: stand, worry (hands clasped), deny (one hand raised palm-out, small head shake synced to t), phone. */
export type KeluargaOpt = { t: number; role: "ibu" | "bapa"; act?: "stand" | "worry" | "deny" | "phone"; seed?: number };
export function keluarga(c: C2, p: Pal, x: number, y: number, H: number, fill: string, pose0: SidePose, o: KeluargaOpt): Joints {
  const act = o.act ?? "stand", t = o.t, ibu = o.role === "ibu", sd = o.seed ?? (ibu ? 5 : 7), u = H, d = pose0.dir ?? 1;
  const grey = isLit(p) ? "#2a241f" : "#0a0f1a";
  const look: Look = { age: "adult", hairStyle: ibu ? "short" : "crop", fem: ibu, belly: ibu ? 0.004 : 0.01, line: cv(p, 0.95), hairFill: ibu ? undefined : grey };
  const greyLine = isLit(p) ? "rgba(196,188,176,0.55)" : "rgba(110,124,150,0.3)";
  const pose: SidePose = { idle: { t, seed: sd, amount: 0.75 } };
  const W = (fx: number, fy: number): P2 => [x + d * fx * u, y - fy * u];
  if (act === "worry") { const wr = Math.sin(t * 1.25); Object.assign(pose, { head: 0.18, look: 0.04, gripF: "fist", gripB: "relaxed", curlB: 0.72, reachF: W(0.085, 0.69), reachB: W(0.095 + 0.005 * wr, 0.695 + 0.004 * Math.cos(t * 1.25)) }); }
  else if (act === "deny") Object.assign(pose, { gripB: "open", curlB: 0.03, armB: [0.95 + 0.03 * Math.sin(t * 1.1), -2.0], gripF: "relaxed", head: -0.02 });
  else if (act === "phone") Object.assign(pose, { gripB: "phone", torchOn: 0.9, head: 0.14, gripF: "relaxed", curlF: 0.5, reachF: W(0.07, 0.55) });
  Object.assign(pose, pose0);
  const shake = act === "deny" ? Math.sin((TAU * t) / 0.62) * (0.55 + 0.45 * Math.sin(t * 0.9)) : 0;
  const J0 = sideJoints(x, y, H, pose, look);
  const draw = () => {
    const F0 = frame(J0, look), sw = swayOf(J0, pose, t, sd), top = topPoly(F0, ibu ? 0.075 : 0.05, ibu ? 0.02 : 0.01, sw * 0.4);
    loc(c, F0, () => { c.fillStyle = fill; trousersBehind(c, F0, look, ibu ? 1.18 : 1.12); spoly(c, top.pts); c.fill(); farSleeve(c, F0, false);
      if (ibu) { const bg = F0.pp(-0.1, 0.02); c.beginPath(); c.roundRect(bg[0] - 0.035 * u, bg[1] - 0.02 * u, 0.06 * u, 0.05 * u, 0.008 * u); c.fill(); } }); // handbag at the back hip
    const J = sideFigure(c, x, y, H, fill, look, pose), F = frame(J, look), L = J.local;
    loc(c, F, () => {
      for (const G of [L.LF, L.LB]) townShoe(c, p, F, G, fill, ibu);
      trouserCarve(c, p, F, 0.93);
      c.save(); noArm(c, F); spoly(c, top.pts); c.clip(); c.fillStyle = tn(p, 0.8); c.fill();
      sk(c, cv(p, 0.85), F.lw, () => { hemLine(c, top.hem, [0, -0.009 * u]); });
      sk(c, cv(p, 0.45), F.lw, () => { curve(c, F.tp(0.03, 0.2), F.tp(0.05, 0.26), F.pp(0.04, 0.0)); curve(c, F.tp(-0.05, 0.22), F.tp(-0.06, 0.28), F.pp(-0.07, 0.02)); });
      if (ibu) { // blouse: round collar, buttons, small flower print
        sk(c, cv(p, 0.9), F.lw, () => { curve(c, F.tp(-0.03, -0.034), F.tp(0.02, 0.02), F.tp(0.058, -0.012)); curve(c, F.tp(-0.026, -0.03), F.tp(0.0, 0.03), F.tp(0.03, 0.005)); seg(c, F.tp(0.06, 0.0), F.tp(0.074, 0.22)); });
        c.fillStyle = cv(p, 1); for (let i = 0; i < 4; i++) { const q = F.tp(0.066 + i * 0.002, 0.03 + i * 0.05); c.beginPath(); c.arc(q[0], q[1], 0.003 * u, 0, TAU); c.fill(); }
        sk(c, cv(p, 0.55), F.lw * 0.8, () => { for (let i = 0; i < 16; i++) { const q = F.tp(-0.06 + hash(i * 3.3 + sd) * 0.12, 0.04 + hash(i * 1.7 + sd) * 0.28), rr = 0.006 * u; for (let k2 = 0; k2 < 4; k2++) { const a = (k2 / 4) * TAU + i; c.moveTo(q[0], q[1]); c.lineTo(q[0] + Math.cos(a) * rr, q[1] + Math.sin(a) * rr); } } });
      } else { // polo: collar flap, 2-button placket, small logo, tucked waist + belt
        sk(c, cv(p, 0.9), F.lw, () => { c.moveTo(...F.tp(-0.03, -0.036)); c.lineTo(...F.tp(0.02, 0.0)); c.lineTo(...F.tp(0.058, -0.02)); c.moveTo(...F.tp(0.02, 0.0)); c.lineTo(...F.tp(0.045, 0.03)); c.lineTo(...F.tp(0.06, -0.005)); seg(c, F.tp(0.058, -0.005), F.tp(0.062, 0.07)); seg(c, F.tp(0.07, -0.005), F.tp(0.072, 0.07)); });
        c.fillStyle = cv(p, 1); for (let i = 0; i < 2; i++) { const q = F.tp(0.066, 0.02 + i * 0.03); c.beginPath(); c.arc(q[0], q[1], 0.003 * u, 0, TAU); c.fill(); }
        const lg = F.tp(0.04, 0.06); c.fillRect(lg[0], lg[1], 0.01 * u, 0.007 * u);
      }
      c.restore();
      if (!ibu) { sk(c, cv(p, 1), F.lw * 1.2, () => { seg(c, F.pp(-0.088, -0.045), F.pp(0.08, -0.05)); seg(c, F.pp(-0.088, -0.03), F.pp(0.08, -0.035)); }); c.fillStyle = cv(p, 1.1); const bk = F.pp(0.07, -0.04); c.fillRect(bk[0] - 0.008 * u, bk[1] - 0.008 * u, 0.012 * u, 0.014 * u); }
      if (ibu) { c.save(); noArm(c, F); spoly(c, torsoL(F)); c.clip(); sk(c, cv(p, 0.9), F.lw * 1.2, () => seg(c, F.tp(0.0, -0.035), F.pp(-0.09, -0.02))); c.restore(); } // handbag strap
      nearShortSleeve(c, p, F, fill, top.pts, ibu ? 0.5 : 0.55);
      const A = L.AB, wq = lerp2(A.el, A.ha, 0.9), [, nw] = nrm(A.el, A.ha); sk(c, cv(p, 0.95), F.lw * (ibu ? 1 : 1.6), () => seg(c, add(wq, nw, 0.018 * u), add(wq, nw, -0.018 * u))); // watch / bangle
    });
    if (ibu) permCurls(c, p, F); else { hd(c, F, (k) => sk(c, greyLine, F.lw * k * 0.9, () => { for (let i = 0; i < 14; i++) { const f2 = i / 13; c.moveTo(0.36 - f2 * 0.5, -0.4 - Math.sin(f2 * 3) * 0.2); c.quadraticCurveTo(-0.1 - f2 * 0.3, -0.66 + f2 * 0.2, -0.5 - f2 * 0.12, -0.3 + f2 * 0.42); } })); glasses(c, p, F); stubble(c, p, F, 0.4); }
    if (act === "worry" || act === "stand") hd(c, F, (k) => sk(c, cv(p, 0.7), F.lw * k, () => { c.moveTo(0.3, -0.2); c.quadraticCurveTo(0.36, -0.24, 0.42, -0.21); }));
  };
  if (Math.abs(shake) < 1e-3) { draw(); return J0; }
  // small head shake (yaw) seen in profile: the head narrows and the face shifts slightly; drawn as a second pass clipped to the head
  const L0 = J0.local, F0 = frame(J0, look), hc = toW(F0, F0.hp(0.0, -0.08)), R = 0.78 * L0.HS, nk = toW(F0, F0.hp(-0.1, 0.5));
  c.save(); c.beginPath(); c.rect(-1e5, -1e5, 2e5, 2e5); c.moveTo(hc[0] + R, hc[1]); c.arc(hc[0], hc[1], R, 0, TAU); c.clip("evenodd"); draw(); c.restore();
  c.save(); c.beginPath(); c.arc(hc[0], hc[1], R, 0, TAU); c.clip();
  c.translate(nk[0], nk[1]); c.scale(1 - 0.09 * Math.abs(shake), 1); c.translate(-nk[0] + d * 0.035 * L0.HS * shake, -nk[1]); draw(); c.restore();
  return J0;
}

// ================================================================ PUTERI (ink smoke, hearsay)
let PCV: [HTMLCanvasElement, HTMLCanvasElement] | null = null;
const pcv = (w: number, h: number) => {
  if (!PCV) PCV = [document.createElement("canvas"), document.createElement("canvas")];
  for (const e of PCV) { if (e.width < w) e.width = w; if (e.height < h) e.height = h; }
  return PCV;
};
/** the rumoured "puteri": a slender girl silhouette with long hair and a long flowing dress, holding out a flower (offer 0..1 = arm
 *  extension). ALWAYS drawn as ink smoke: soft edges, strands drifting, alpha = vis (0..1); dissolve 0..1 breaks it into drifting ink
 *  blots. Facing dir. No face detail (it is hearsay). */
export type PuteriOpt = { t: number; vis: number; offer?: number; dissolve?: number; dir?: 1 | -1 };
export function puteriKatanya(c: C2, p: Pal, x: number, y: number, H: number, o: PuteriOpt): void {
  const vis = clamp01(o.vis); if (vis < 0.003 || H < 8) return;
  const ds = clamp01(o.dissolve ?? 0), off = clamp01(o.offer ?? 0), d = o.dir ?? 1, t = o.t, col = p.fig;
  const k = Math.min(1, 520 / H), pad = 0.35 * H, Wd = Math.ceil((0.9 * H + 2 * pad) * k), Hd = Math.ceil((1.15 * H + 2 * pad) * k);
  const [A, B] = pcv(Wd, Hd), g = A.getContext("2d")!, gb = B.getContext("2d")!;
  const ox = (pad + 0.42 * H) * k, oy = (pad + 1.12 * H) * k; // ground point inside the sprite
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, A.width, A.height); g.setTransform(k, 0, 0, k, ox, oy);
  // pose (local: figure at 0,0 facing d)
  const look: Look = { age: "adult", fem: true, thin: true, hairStyle: "none" };
  const reachB: P2 = [d * (0.06 + 0.26 * off) * H, -(0.5 + 0.16 * off) * H];
  const pose: SidePose = { dir: d, idle: { t, seed: 9, amount: 0.5 }, gripB: "fist", reachB, gripF: "relaxed", curlF: 0.4, head: 0.08 - 0.06 * off, lean: -0.03 };
  const J = sideFigure(g, 0, 0, H, col, look, pose), F = frame(J, look), L = J.local, u = H;
  // long dress flaring to the ground with a train drifting back
  loc(g, F, () => {
    const dr = (i: number) => 0.012 * u * Math.sin(t * 0.8 + i * 1.3);
    g.fillStyle = col; spoly(g, [F.tp(0.03, -0.03), F.tp(-0.07, -0.02), F.pp(-0.08, -0.06), [-0.16 * u + dr(1), -0.3 * u], [-0.3 * u + dr(2), -0.02 * u], [-0.42 * u + dr(3), 0.0], [-0.1 * u, 0.006 * u], [0.14 * u + dr(4), 0.004 * u], [0.1 * u + dr(5), -0.3 * u], F.pp(0.075, -0.06), F.tp(0.075, 0.12)]); g.fill();
    // long hair from the crown down the back to the hips, drifting
    const hs = (i: number) => 0.02 * u * Math.sin(t * 0.7 + i * 0.9);
    spoly(g, [F.hp(0.4, -0.42), F.hp(0.1, -0.8), F.hp(-0.5, -0.66), F.hp(-0.78, -0.1), add(F.tp(-0.11, 0.12), [hs(1), 0]), add(F.tp(-0.14, 0.3), [hs(2) - 0.02 * u, 0]), add(F.tp(-0.08, 0.36), [hs(3), 0]), F.tp(-0.04, 0.1), F.hp(-0.2, 0.3), F.hp(0.0, -0.3)]); g.fill();
    // flower held out on a stem
    const an = L.AB, st0 = add(an.ha, rotv(an.h), 0.045 * u), st1 = add(st0, Rv([0.05 * u, -0.07 * u], 0.1 * Math.sin(t * 0.9)));
    g.strokeStyle = col; g.lineWidth = 0.004 * u; g.beginPath(); g.moveTo(st0[0], st0[1]); g.quadraticCurveTo(st0[0] + 0.01 * u, st1[1] + 0.03 * u, st1[0], st1[1]); g.stroke();
    for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + t * 0.2; g.beginPath(); g.ellipse(st1[0] + Math.cos(a) * 0.012 * u, st1[1] + Math.sin(a) * 0.012 * u, 0.012 * u, 0.006 * u, a, 0, TAU); g.fill(); }
    // smoke strands drifting up and back from the hair, dress and arm
    g.lineCap = "round";
    for (let i = 0; i < 28; i++) {
      const r1 = hash(i * 3.17 + 1), r2 = hash(i * 7.31 + 2), src: P2 = i < 10 ? lerp2(F.hp(-0.7, 0.0), F.tp(-0.12, 0.34), r1) : i < 22 ? [(-0.4 + 0.5 * r1) * u, -0.02 * u - r2 * 0.25 * u] : lerp2(L.AB.el, L.AB.ha, r1);
      const ph = t * (0.25 + 0.2 * r2) + r1 * 5, len = (0.1 + 0.18 * r2) * u, rise = ((ph % 1) + 1) % 1;
      const a0 = add(src, [-0.02 * u * rise, -0.05 * u * rise]), a1 = add(a0, [-len * (0.5 + 0.4 * Math.sin(ph * 2)), -len * 0.8]), m = add(lerp2(a0, a1, 0.5), [0.05 * u * Math.sin(ph * 3 + i), 0]);
      g.globalAlpha = 0.55 * Math.sin(Math.PI * rise); g.lineWidth = (0.004 + 0.008 * r2) * u; g.beginPath(); g.moveTo(a0[0], a0[1]); g.quadraticCurveTo(m[0], m[1], a1[0], a1[1]); g.stroke();
    }
    g.globalAlpha = 1;
  });
  // dissolve: punch holes that grow, the shape breaks up
  if (ds > 0.001) {
    g.globalCompositeOperation = "destination-out";
    for (let i = 0; i < 70; i++) { const qx = (-0.45 + 0.85 * hash(i * 1.37)) * u * d, qy = -1.1 * u * hash(i * 2.91), rr = u * (0.02 + 0.07 * hash(i * 5.3)) * Math.max(0, ds * 1.6 - hash(i * 7.7) * 0.6); if (rr <= 0) continue;
      const gr = g.createRadialGradient(qx, qy, 0, qx, qy, rr); gr.addColorStop(0, "rgba(0,0,0,1)"); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(qx - rr, qy - rr, rr * 2, rr * 2); }
    g.globalCompositeOperation = "source-over";
  }
  // soft passes: wide blur + light blur (never sharp)
  gb.setTransform(1, 0, 0, 1, 0, 0); gb.clearRect(0, 0, B.width, B.height); gb.filter = `blur(${(10 * k * H / 500).toFixed(1)}px)`; gb.drawImage(A, 0, 0); gb.filter = "none";
  const sx = x - ox / k, sy = y - oy / k;
  c.save(); c.globalAlpha = vis * 0.8 * (1 - 0.5 * ds); c.drawImage(B, 0, 0, Wd, Hd, sx, sy, Wd / k, Hd / k);
  gb.clearRect(0, 0, B.width, B.height); gb.filter = `blur(${Math.max(1, 2.6 * k * H / 500).toFixed(1)}px)`; gb.drawImage(A, 0, 0); gb.filter = "none";
  c.globalAlpha = vis * 0.55 * (1 - 0.7 * ds); c.drawImage(B, 0, 0, Wd, Hd, sx, sy, Wd / k, Hd / k);
  // drifting ink blots released by the dissolve
  if (ds > 0.001) for (let i = 0; i < 46; i++) {
    const r1 = hash(i * 4.13 + 3), r2 = hash(i * 9.71 + 5), st = Math.max(0, ds * 1.4 - r1 * 0.4); if (st <= 0) continue;
    const bx = x + d * (-0.35 + 0.7 * r2) * H - d * st * 0.25 * H * (0.5 + r1) + 0.02 * H * Math.sin(t * 0.7 + i), by = y - (0.1 + 0.95 * r1) * H - st * 0.35 * H * (0.4 + r2);
    const rr = H * (0.008 + 0.022 * r2) * (1 + st), gr = c.createRadialGradient(bx, by, 0, bx, by, rr);
    gr.addColorStop(0, col); gr.addColorStop(1, "rgba(0,0,0,0)"); c.globalAlpha = vis * 0.6 * Math.max(0, 1 - st * 0.8); c.fillStyle = gr; c.fillRect(bx - rr, by - rr, rr * 2, rr * 2);
  }
  c.restore();
}

// ================================================================ BUNGA
/** wild jungle flower (pink-white, e.g. a ginger/orchid bloom) on a stem; s = flower height px; sway with t.
 *  Drawn: arching stem, 3 lanceolate leaves with midribs, an orchid-like bloom (dorsal + 2 lateral sepals, 2 petals, frilled lip with a
 *  pink throat, column), 2 buds, a dew drop. Petals are pale in both passes (crisp ink outline). open 0..1 = bud -> full bloom. */
export type BungaOpt = { t: number; seed: number; open?: number };
export function bunga(c: C2, p: Pal, x: number, y: number, s: number, o: BungaOpt): void {
  if (s < 3) return;
  const t = o.t, sd = o.seed, op = clamp01(o.open ?? 1), r = (k: number) => hash(sd * 9.13 + k * 1.37), LT = isLit(p);
  const petal = LT ? "#f6f0e2" : "#46557a", vein = LT ? "rgba(206,112,128,0.75)" : "rgba(150,110,140,0.5)", throat = LT ? "rgba(214,96,118,0.9)" : "rgba(150,90,120,0.6)";
  const leafC = LT ? "#1c140e" : "#05080f", lw = Math.max(0.7, s * 0.0065);
  const sway = 0.05 * Math.sin(t * 0.9 + sd) + 0.02 * Math.sin(t * 2.1 + sd * 2), lean = (r(1) - 0.5) * 0.3 + sway;
  const top: P2 = [x + Math.sin(lean) * s * 0.78, y - Math.cos(lean) * s * 0.78], mid: P2 = [x + Math.sin(lean * 0.4) * s * 0.4 + s * 0.04, y - s * 0.42];
  c.save(); c.lineCap = "round"; c.lineJoin = "round";
  // leaves
  for (let i = 0; i < 3; i++) {
    const sgn = i % 2 ? 1 : -1, len = s * (0.42 + 0.14 * r(10 + i)), a = sgn * (0.5 + 0.35 * r(20 + i)) + sway * 0.6, b0: P2 = [x + sgn * s * 0.01, y - s * 0.02 * i];
    const tip: P2 = [b0[0] + Math.sin(a) * len, b0[1] - Math.cos(a) * len * 0.7 + len * 0.18 * (i === 2 ? 1 : 0.3)], m = lerp2(b0, tip, 0.5), [, n] = nrm(b0, tip), wd = len * 0.16;
    c.beginPath(); c.moveTo(b0[0], b0[1]); c.quadraticCurveTo(m[0] + n[0] * wd - s * 0.03, m[1] + n[1] * wd - s * 0.04, tip[0], tip[1]); c.quadraticCurveTo(m[0] - n[0] * wd, m[1] - n[1] * wd, b0[0], b0[1]); c.fillStyle = leafC; c.fill();
    sk(c, cv(p, 0.75), lw * 0.8, () => { curve(c, b0, add(m, [-s * 0.015, -s * 0.02]), tip); for (let j = 1; j < 5; j++) { const q = lerp2(b0, tip, j / 5); seg(c, q, add(add(q, n, wd * 0.5), sub(tip, b0), 0.06)); } });
  }
  // stem
  c.strokeStyle = leafC; c.lineWidth = Math.max(1, s * 0.022); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(mid[0], mid[1], top[0], top[1]); c.stroke();
  sk(c, cv(p, 0.55), lw * 0.7, () => curve(c, [x + s * 0.006, y], [mid[0] + s * 0.006, mid[1]], [top[0] + s * 0.004, top[1]]));
  // buds on short pedicels
  for (let i = 0; i < 2; i++) { const q = lerp2([x, y], top, 0.72 + i * 0.1), bt = add(q, [(i ? 1 : -1) * s * 0.07, -s * 0.03]); sk(c, leafC, lw * 1.2, () => curve(c, q, add(q, [(i ? 1 : -1) * s * 0.04, -s * 0.03]), bt));
    c.fillStyle = petal; c.beginPath(); c.ellipse(bt[0], bt[1], s * 0.022, s * 0.038, (i ? 1 : -1) * 0.6, 0, TAU); c.fill(); c.strokeStyle = p.ink; c.lineWidth = lw; c.stroke(); }
  // bloom
  const R = s * 0.22, ang = lean * 0.7, ope = 0.35 + 0.65 * op;
  c.save(); c.translate(top[0], top[1]); c.rotate(ang);
  const pet = (a: number, len: number, wid: number, frill = 0) => { // petal along angle a (from up), outline + veins
    const v: P2 = [Math.sin(a), -Math.cos(a)], n: P2 = [-v[1], v[0]], tip: P2 = [v[0] * len, v[1] * len], m: P2 = [v[0] * len * 0.55, v[1] * len * 0.55];
    c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(m[0] + n[0] * wid, m[1] + n[1] * wid, tip[0] + n[0] * wid * 0.4, tip[1] + n[1] * wid * 0.4, tip[0], tip[1]);
    if (frill) { for (let i = 1; i <= 6; i++) { const f = i / 6, q: P2 = [tip[0] * (1 - f * 0.4) - n[0] * wid * f * 1.1, tip[1] * (1 - f * 0.4) - n[1] * wid * f * 1.1]; c.quadraticCurveTo(q[0] + v[0] * len * 0.06, q[1] + v[1] * len * 0.06, q[0], q[1]); } c.quadraticCurveTo(m[0] - n[0] * wid, m[1] - n[1] * wid, 0, 0); }
    else c.bezierCurveTo(tip[0] - n[0] * wid * 0.4, tip[1] - n[1] * wid * 0.4, m[0] - n[0] * wid, m[1] - n[1] * wid, 0, 0);
    c.closePath(); c.fillStyle = petal; c.fill(); c.strokeStyle = p.ink; c.lineWidth = lw; c.stroke();
    c.strokeStyle = vein; c.lineWidth = lw * 0.6; c.beginPath(); for (let j = -1; j <= 1; j++) { c.moveTo(v[0] * len * 0.08, v[1] * len * 0.08); c.quadraticCurveTo(m[0] + n[0] * wid * 0.35 * j, m[1] + n[1] * wid * 0.35 * j, tip[0] * 0.85 + n[0] * wid * 0.2 * j, tip[1] * 0.85 + n[1] * wid * 0.2 * j); } c.stroke();
  };
  pet(-2.3 * ope, R * 0.95, R * 0.2); pet(2.3 * ope, R * 0.95, R * 0.2); // lateral sepals
  pet(0, R * 1.05, R * 0.2); // dorsal sepal
  pet(-1.25 * ope, R * 0.9, R * 0.34); pet(1.25 * ope, R * 0.9, R * 0.34); // petals
  pet(Math.PI - 0.12, R * 0.78 * (0.6 + 0.4 * op), R * 0.42, 1); // lip
  c.fillStyle = throat; c.beginPath(); c.ellipse(0, R * 0.28, R * 0.12, R * 0.2, 0, 0, TAU); c.fill();
  c.fillStyle = vein; for (let i = 0; i < 6; i++) { c.beginPath(); c.arc((r(40 + i) - 0.5) * R * 0.3, R * (0.35 + r(50 + i) * 0.25), R * 0.025, 0, TAU); c.fill(); } // throat spots
  c.fillStyle = petal; c.beginPath(); c.ellipse(0, -R * 0.02, R * 0.07, R * 0.13, 0, 0, TAU); c.fill(); c.strokeStyle = p.ink; c.lineWidth = lw; c.stroke(); // column
  // dew drop on the upper petal
  const dw: P2 = [R * 0.42, -R * 0.38]; c.fillStyle = LT ? "rgba(255,255,255,0.55)" : "rgba(170,190,230,0.35)"; c.beginPath(); c.arc(dw[0], dw[1], R * 0.05, 0, TAU); c.fill();
  c.strokeStyle = p.ink; c.lineWidth = lw * 0.6; c.stroke(); c.fillStyle = "rgba(255,255,255,0.9)"; c.beginPath(); c.arc(dw[0] - R * 0.015, dw[1] - R * 0.018, R * 0.014, 0, TAU); c.fill();
  c.restore(); c.restore();
}

// ================================================================ KERETA
/** parked car (side view, small 5-door hatchback), length L px, wheels on y, (x, y) = ground point under the middle of the car.
 *  headlight / interior 0..1 glow amounts (lights are added by the shot), door 0..1 open (front door, near side), dusty 0..1 mud splash.
 *  Detail: alloy wheels (5 spokes, disc, lug nuts, tyre sidewall ribs, valve), arches, side glass with sky reflections + headrests seen
 *  through, pillars, door seams + handles, shoulder crease, sill, bumpers, mirror, repeater, fuel flap, lamps, plate sliver, antenna,
 *  rear wiper, dew droplets + drip trails (always: dawn at the car park). */
export type KeretaOpt = { t: number; dir?: 1 | -1; headlight?: number; door?: number; dusty?: number };
export function kereta(c: C2, p: Pal, x: number, y: number, L: number, fill: string, o: KeretaOpt): void {
  if (L < 6) return;
  const d = o.dir ?? 1, hl = clamp01(o.headlight ?? 0), dr = clamp01(o.door ?? 0), du = clamp01(o.dusty ?? 0), LT = isLit(p);
  const [col, al] = solid(fill), lw = Math.max(0.7 / L, 0.0022), R = 0.078, WX = 0.31;
  const glass = LT ? "#2e2a26" : "#0d1424", shine = LT ? "rgba(239,230,207,0.5)" : "rgba(60,90,140,0.45)";
  c.save(); c.translate(x, y); c.scale(d * L, L); if (al < 1) c.globalAlpha *= al;
  c.fillStyle = col; c.strokeStyle = col; c.lineCap = "round"; c.lineJoin = "round";
  const carve = (a: number, f: () => void, w = lw) => sk(c, cv(p, a), w, f);
  // far-side wheels peek under the body (slightly offset)
  c.beginPath(); c.arc(-WX + 0.012, -R, R * 0.96, 0, TAU); c.arc(WX + 0.012, -R, R * 0.96, 0, TAU); c.fill();
  // body
  const ga = Math.asin(0.018 / 0.092);
  c.beginPath(); c.moveTo(0.48, -0.06); c.lineTo(WX + 0.092 * Math.cos(ga), -0.06); c.arc(WX, -R, 0.092, ga, Math.PI - ga, true); c.lineTo(-WX + 0.092 * Math.cos(ga), -0.06); c.arc(-WX, -R, 0.092, ga, Math.PI - ga, true);
  c.lineTo(-0.485, -0.06); c.quadraticCurveTo(-0.505, -0.065, -0.505, -0.11); c.lineTo(-0.5, -0.2); c.quadraticCurveTo(-0.495, -0.28, -0.47, -0.31); c.lineTo(-0.44, -0.375); c.quadraticCurveTo(-0.42, -0.405, -0.36, -0.41);
  c.lineTo(0.02, -0.414); c.quadraticCurveTo(0.07, -0.412, 0.1, -0.395); c.lineTo(0.25, -0.275); c.quadraticCurveTo(0.27, -0.262, 0.32, -0.255); c.lineTo(0.43, -0.235); c.quadraticCurveTo(0.49, -0.225, 0.5, -0.19); c.lineTo(0.505, -0.12); c.quadraticCurveTo(0.505, -0.07, 0.48, -0.06); c.closePath(); c.fill();
  // glass: quarter, rear door, front door (+ windscreen / rear screen edges)
  const wins: P2[][] = [[[-0.44, -0.29], [-0.405, -0.37], [-0.36, -0.392], [-0.34, -0.392], [-0.34, -0.29]], [[-0.29, -0.29], [-0.29, -0.395], [-0.075, -0.398], [-0.075, -0.29]], [[-0.05, -0.29], [-0.05, -0.398], [0.03, -0.399], [0.07, -0.39], [0.19, -0.29]]];
  for (const w of wins) { poly(c, w); c.fillStyle = glass; c.fill(); }
  c.save(); c.beginPath(); for (const w of wins) { c.moveTo(w[0][0], w[0][1]); for (const q of w) c.lineTo(q[0], q[1]); c.closePath(); } c.clip();
  c.fillStyle = LT ? "rgba(239,230,207,0.16)" : "rgba(60,90,140,0.2)"; c.fillRect(-0.5, -0.41, 1, 0.05); // sky band on the upper glass
  c.fillStyle = col; for (const hx of [-0.2, 0.0]) { c.beginPath(); c.roundRect(hx, -0.36, 0.05, 0.06, 0.012); c.fill(); c.fillRect(hx + 0.012, -0.302, 0.026, 0.02); } // headrests through the glass
  c.beginPath(); c.ellipse(0.15, -0.3, 0.012, 0.045, -0.5, 0, TAU); c.fill(); // steering wheel rim
  c.fillStyle = shine; for (let i = 0; i < 4; i++) { const sx = -0.42 + i * 0.17; poly(c, [[sx, -0.29], [sx + 0.05, -0.29], [sx + 0.12, -0.41], [sx + 0.07, -0.41]]); c.fill(); } // reflections
  c.restore();
  carve(0.85, () => { for (const w of wins) { c.moveTo(w[0][0], w[0][1]); for (const q of w) c.lineTo(q[0], q[1]); c.closePath(); } });
  carve(0.6, () => { c.moveTo(0.1, -0.392); c.lineTo(0.245, -0.278); c.moveTo(-0.455, -0.31); c.lineTo(-0.425, -0.38); }); // windscreen + rear screen edges
  // door open: dark interior where the front door was, the door swung toward the camera (foreshortened on its hinge)
  if (dr > 0.01) {
    c.fillStyle = p.ink; poly(c, [[-0.06, -0.07], [-0.06, -0.29], [0.19, -0.29], [0.2, -0.07]]); c.fill();
    c.fillStyle = col; c.beginPath(); c.roundRect(-0.03, -0.25, 0.12, 0.13, 0.02); c.fill(); // seat
    c.save(); c.translate(0.2, 0); c.scale(1 - 0.55 * dr, 1); c.translate(-0.2 + 0.03 * dr, 0.004 * dr);
    poly(c, [[-0.06, -0.07], [-0.06, -0.4], [0.03, -0.401], [0.2, -0.29], [0.2, -0.07]]); c.fillStyle = col; c.fill(); poly(c, wins[2]); c.fillStyle = glass; c.fill();
    carve(1, () => { poly(c, [[-0.06, -0.07], [-0.06, -0.4], [0.03, -0.401], [0.2, -0.29], [0.2, -0.07]]); c.moveTo(-0.02, -0.235); c.lineTo(0.03, -0.235); });
    c.restore();
  }
  // seams, handles, crease, sill, bumpers
  carve(0.9, () => {
    c.moveTo(0.2, -0.07); c.lineTo(0.205, -0.27); c.moveTo(-0.062, -0.07); c.lineTo(-0.062, -0.4); // front door
    c.moveTo(-0.3, -0.4); c.lineTo(-0.3, -0.18); c.quadraticCurveTo(-0.24, -0.17, -0.215, -0.11); // rear door over the arch
    c.moveTo(-0.075, -0.245); c.lineTo(-0.035, -0.245); c.moveTo(-0.31, -0.245); c.lineTo(-0.27, -0.245); // handles
  });
  carve(0.7, () => { c.moveTo(-0.49, -0.23); c.quadraticCurveTo(0.0, -0.24, 0.47, -0.205); c.moveTo(-0.215, -0.072); c.lineTo(0.215, -0.072); c.moveTo(0.43, -0.12); c.lineTo(0.5, -0.12); c.moveTo(-0.5, -0.13); c.lineTo(-0.43, -0.13); c.moveTo(0.36, -0.235); c.quadraticCurveTo(0.38, -0.16, 0.405, -0.07); }); // crease, sill, bumper seams, fender seam
  carve(0.55, () => { c.moveTo(-WX + 0.1, -0.08); c.arc(-WX, -R, 0.1, -0.15, Math.PI + 0.15, true); c.moveTo(WX + 0.1, -0.08); c.arc(WX, -R, 0.1, -0.15, Math.PI + 0.15, true); }); // arch lips
  // mirror, repeater, fuel flap, antenna, rear wiper, plate sliver
  c.fillStyle = col; poly(c, [[0.17, -0.3], [0.205, -0.32], [0.235, -0.315], [0.235, -0.29], [0.19, -0.285]]); c.fill(); carve(0.8, () => { c.moveTo(0.2, -0.315); c.lineTo(0.232, -0.31); });
  carve(0.9, () => { c.moveTo(0.33, -0.2); c.lineTo(0.35, -0.2); c.moveTo(-0.39 + 0.022, -0.25); c.arc(-0.39, -0.25, 0.022, 0, TAU); });
  c.lineWidth = 0.004; c.strokeStyle = col; c.beginPath(); c.moveTo(-0.33, -0.41); c.lineTo(-0.38, -0.47); c.stroke();
  c.lineWidth = 0.006; c.beginPath(); c.moveTo(-0.44, -0.37); c.lineTo(-0.46, -0.33); c.stroke();
  c.fillStyle = refl(p, 0.8); c.fillRect(-0.508, -0.175, 0.006, 0.05); c.fillRect(0.503, -0.165, 0.005, 0.045); // plates edge-on
  // lamps
  poly(c, [[-0.5, -0.29], [-0.47, -0.315], [-0.465, -0.24], [-0.497, -0.235]]); c.fillStyle = cv(p, 0.75); c.fill(); carve(0.9, () => { c.moveTo(-0.49, -0.27); c.lineTo(-0.47, -0.27); });
  if (hl > 0.01) { const g = c.createRadialGradient(0.49, -0.215, 0, 0.49, -0.215, 0.16); g.addColorStop(0, `rgba(255,246,222,${(0.7 * hl).toFixed(3)})`); g.addColorStop(1, "rgba(255,240,210,0)"); c.fillStyle = g; c.fillRect(0.33, -0.375, 0.32, 0.32); }
  poly(c, [[0.4, -0.238], [0.48, -0.226], [0.495, -0.2], [0.42, -0.205]]); c.fillStyle = hl > 0.01 ? `rgba(255,250,232,${(0.4 + 0.6 * hl).toFixed(3)})` : cv(p, 0.85); c.fill();
  carve(0.6, () => { c.moveTo(0.43, -0.225); c.lineTo(0.46, -0.21); c.moveTo(0.46, -0.15); c.lineTo(0.495, -0.15); }); // lamp facet, fog lamp
  // wheels
  for (const cx of [-WX, WX]) {
    const cy = -R; c.fillStyle = col; c.beginPath(); c.arc(cx, cy, R, 0, TAU); c.fill();
    carve(0.5, () => { for (let i = 0; i < 40; i++) { const a = (i / 40) * TAU; c.moveTo(cx + Math.cos(a) * (R - 0.003), cy + Math.sin(a) * (R - 0.003)); c.lineTo(cx + Math.cos(a) * (R - 0.01), cy + Math.sin(a) * (R - 0.01)); } }); // tread/sidewall ribs
    carve(0.95, () => { c.moveTo(cx + R * 0.66, cy); c.arc(cx, cy, R * 0.66, 0, TAU); c.moveTo(cx + R * 0.6, cy); c.arc(cx, cy, R * 0.6, 0, TAU); }); // rim lip
    carve(0.45, () => { c.moveTo(cx + R * 0.45, cy); c.arc(cx, cy, R * 0.45, 0, TAU); }); // brake disc behind
    c.fillStyle = cv(p, 0.85); for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + 0.3 + (cx > 0 ? 0.5 : 0), v: P2 = [Math.cos(a), Math.sin(a)], n: P2 = [-v[1], v[0]];
      poly(c, [[cx + v[0] * R * 0.14 + n[0] * R * 0.06, cy + v[1] * R * 0.14 + n[1] * R * 0.06], [cx + v[0] * R * 0.58 + n[0] * R * 0.1, cy + v[1] * R * 0.58 + n[1] * R * 0.1], [cx + v[0] * R * 0.58 - n[0] * R * 0.1, cy + v[1] * R * 0.58 - n[1] * R * 0.1], [cx + v[0] * R * 0.14 - n[0] * R * 0.06, cy + v[1] * R * 0.14 - n[1] * R * 0.06]]); c.fill(); }
    c.fillStyle = col; c.beginPath(); c.arc(cx, cy, R * 0.15, 0, TAU); c.fill(); carve(0.9, () => { c.moveTo(cx + R * 0.1, cy); c.arc(cx, cy, R * 0.1, 0, TAU); });
    c.fillStyle = cv(p, 1); for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + 0.8; c.beginPath(); c.arc(cx + Math.cos(a) * R * 0.22, cy + Math.sin(a) * R * 0.22, R * 0.025, 0, TAU); c.fill(); } // lug nuts
    c.fillStyle = col; c.beginPath(); c.arc(cx + Math.cos(2.2) * R * 0.63, cy + Math.sin(2.2) * R * 0.63, R * 0.03, 0, TAU); c.fill(); // valve
  }
  // dust / mud splash low on the body
  if (du > 0.01) carve(0.6 * du, () => { for (let i = 0; i < 40; i++) { const sx = -0.48 + hash(i * 1.7) * 0.96, sy = -0.07 - hash(i * 3.1) * 0.08; c.moveTo(sx, sy); c.lineTo(sx + 0.008, sy - 0.012); } });
  // dew: droplets on roof, bonnet and glass, a few drip trails down the windows
  c.fillStyle = LT ? "rgba(250,246,232,0.8)" : "rgba(150,175,215,0.45)";
  for (let i = 0; i < 90; i++) { const r1 = hash(i * 2.37 + 0.5), r2 = hash(i * 5.91 + 1.5); let px: number, py: number;
    if (i < 30) { px = -0.36 + r1 * 0.38; py = -0.408 + r2 * 0.008; } else if (i < 45) { px = 0.27 + r1 * 0.2; py = -0.255 + r1 * 0.024 - r2 * 0.006; } else { const w = wins[i % 3]; px = w[0][0] + 0.01 + r1 * (Math.max(...w.map((q) => q[0])) - w[0][0] - 0.02); py = -0.296 - r2 * 0.09; }
    c.beginPath(); c.arc(px, py, 0.0016 + 0.0016 * hash(i * 9.1), 0, TAU); c.fill(); }
  carve(0.7, () => { for (let i = 0; i < 6; i++) { const w = wins[i % 3], px = w[0][0] + 0.02 + hash(i * 4.4) * 0.08, py = -0.38 + hash(i * 6.6) * 0.04; c.moveTo(px, py); c.quadraticCurveTo(px + 0.002, py + 0.03, px - 0.001, py + 0.05 + hash(i) * 0.03); } }, lw * 0.8);
  c.restore();
}

// ================================================================ PHONE + HANDS (close-up)
const fmtK = (n: number) => (n >= 1e6 ? (n / 1e6).toFixed(1) + "J" : n >= 1e4 ? (n / 1e3).toFixed(1) + "K" : Math.round(n).toLocaleString("en-US"));
/** close-up: two hands holding a smartphone in portrait, phone centre (cx, cy), phone height s px. screen: sent (chat with a photo
 *  bubble + tick marks), nosignal (signal bars empty, "Tiada isyarat"), viral (a social post with a blurry photo, share/like counters
 *  climbing with t), off (dark). glow = screen brightness 0..1. Thumb taps synced to tap times (s). */
export type PhoneOpt = { t: number; screen: "sent" | "nosignal" | "viral" | "off"; glow?: number; taps?: number[]; tilt?: number; seed?: number };
export function phoneHands(c: C2, p: Pal, cx: number, cy: number, s: number, o: PhoneOpt): void {
  const t = o.t, glow = clamp01(o.glow ?? 1), sd = o.seed ?? 1, pw = 0.47 * s, skin = p.fig, lw = Math.max(0.8, s * 0.004);
  const taps = o.taps ?? [], tapK = taps.reduce((m, tt) => Math.max(m, Math.exp(-Math.pow((t - tt) / 0.09, 2))), 0); // 0..1 thumb press
  const tapRip = taps.reduce((m, tt) => (t >= tt && t - tt < 0.6 ? (t - tt) / 0.6 : m), -1);
  const breathe = 0.006 * s * Math.sin(t * 1.6 + sd);
  c.save(); c.translate(cx, cy + breathe); c.rotate((o.tilt ?? 0) + 0.012 * Math.sin(t * 0.7 + sd)); c.lineCap = "round"; c.lineJoin = "round";
  const target = o.screen === "sent" ? [pw * 0.34, s * 0.43] as P2 : o.screen === "viral" ? [pw * 0.05, s * 0.3] as P2 : [pw * 0.1, s * 0.2] as P2;
  // ---- hands behind the phone: palms, wrists going down out of frame, the index fingers along the back edges
  const palm = (sg: number) => {
    c.fillStyle = skin; c.beginPath();
    c.moveTo(sg * pw * 0.56, s * 1.4); c.quadraticCurveTo(sg * pw * 0.7, s * 0.7, sg * pw * 0.66, s * 0.36); c.quadraticCurveTo(sg * pw * 0.62, s * 0.08, sg * pw * 0.5, -s * 0.04);
    c.lineTo(sg * pw * 0.36, s * 0.05); c.quadraticCurveTo(sg * pw * 0.2, s * 0.5, sg * pw * 0.02, s * 1.4); c.closePath(); c.fill();
    for (let i = 0; i < 3; i++) { const fy = -s * (0.02 + i * 0.1), fx = sg * pw * (0.5 + 0.02 * i); tube(c, [fx, fy + s * 0.12], [sg * pw * 0.53, fy - s * 0.02], s * 0.045, s * 0.04); } // fingers along the edge
    sk(c, cv(p, 0.7), lw, () => { for (let i = 0; i < 3; i++) { const fy = -s * (0.02 + i * 0.1); curve(c, [sg * pw * 0.53, fy + s * 0.03], [sg * pw * 0.57, fy + s * 0.02], [sg * pw * 0.565, fy - s * 0.0]); } seg(c, [sg * pw * 0.62, s * 0.6], [sg * pw * 0.66, s * 0.9]); }); // knuckle creases, wrist tendon
  };
  palm(-1); palm(1);
  tube(c, [pw * 0.1, s * 0.56], [-pw * 0.16, s * 0.555], s * 0.035, s * 0.03); // right little finger supporting under the bottom edge
  sk(c, cv(p, 0.6), lw, () => { seg(c, [pw * 0.02, s * 0.545], [pw * 0.02, s * 0.57]); });
  // ---- phone body, buttons, screen
  const PW = pw, PH = s, rr = s * 0.07;
  c.fillStyle = "#07080b"; c.beginPath(); c.roundRect(-PW / 2, -PH / 2, PW, PH, rr); c.fill();
  c.strokeStyle = LTc(p, 0.5); c.lineWidth = lw; c.stroke();
  c.fillStyle = "#07080b"; c.fillRect(PW / 2 - s * 0.004, -PH * 0.28, s * 0.01, PH * 0.1); c.fillRect(-PW / 2 - s * 0.006, -PH * 0.32, s * 0.01, PH * 0.06); // buttons
  const sx0 = -PW / 2 + s * 0.018, sy0 = -PH / 2 + s * 0.018, sw = PW - s * 0.036, sh = PH - s * 0.036;
  c.save(); c.beginPath(); c.roundRect(sx0, sy0, sw, sh, rr * 0.8); c.clip();
  screenUI(c, o.screen, sx0, sy0, sw, sh, t, glow, sd, tapRip, target);
  c.restore();
  c.fillStyle = "#000"; c.beginPath(); c.arc(0, sy0 + sh * 0.025, s * 0.009, 0, TAU); c.fill(); // punch-hole camera
  // glass reflection
  c.save(); c.beginPath(); c.roundRect(sx0, sy0, sw, sh, rr * 0.8); c.clip(); c.fillStyle = "rgba(255,255,255,0.05)"; poly(c, [[-PW, -PH * 0.6], [-PW * 0.1, -PH * 0.6], [-PW * 0.6, PH * 0.6], [-PW * 1.4, PH * 0.6]]); c.fill(); c.restore();
  // ---- thumbs in front of the screen (left resting on the side, right hovering / tapping the target)
  const thumb = (sg: number, tip: P2, press: number) => {
    const base: P2 = [sg * pw * 0.52, s * 0.42], kn: P2 = lerp2(base, tip, 0.55), kn2 = add(kn, [sg * s * 0.02, s * 0.02]), w0 = s * 0.075, w1 = s * 0.052 * (1 - 0.08 * press);
    c.fillStyle = skin; tube(c, base, kn2, w0, w0 * 0.82); tube(c, kn2, tip, w0 * 0.8, w1);
    sk(c, cv(p, 0.85), lw, () => { const v = unit(sub(tip, kn2)), n: P2 = [-v[1], v[0]], nb = add(tip, v, -w1 * 1.2); c.moveTo(...add(nb, n, w1 * 0.55)); c.quadraticCurveTo(...add(tip, v, -w1 * 0.2), ...add(nb, n, -w1 * 0.55)); seg(c, add(add(kn2, n, w0 * 0.5), v, -w0 * 0.2), add(add(kn2, n, -w0 * 0.3), v, w0 * 0.1)); seg(c, add(add(kn2, n, w0 * 0.4), v, -w0 * 0.45), add(add(kn2, n, -w0 * 0.25), v, -w0 * 0.25)); }); // nail, knuckle creases
    if (glow > 0.01 && o.screen !== "off") { c.save(); c.globalCompositeOperation = "source-atop"; const g = c.createRadialGradient(tip[0], tip[1] - w1, 0, tip[0], tip[1] - w1, s * 0.25); g.addColorStop(0, `rgba(170,205,255,${(0.35 * glow).toFixed(3)})`); g.addColorStop(1, "rgba(170,205,255,0)"); c.fillStyle = g; c.fillRect(tip[0] - s * 0.3, tip[1] - s * 0.3, s * 0.6, s * 0.6); c.restore(); }
  };
  const hover: P2 = add(target, [-pw * 0.05, s * 0.06]), rtip = lerp2(hover, target, tapK);
  thumb(-1, [-pw * 0.3, s * 0.33 + 0.004 * s * Math.sin(t * 0.9)], 0); thumb(1, rtip, tapK);
  c.restore();
}
const LTc = (p: Pal, a: number) => (isLit(p) ? `rgba(228,212,178,${a})` : `rgba(84,104,142,${a * 0.6})`);
/** screen contents in screen space (x0,y0,w,h). Crisp UI, correct Malay. */
function screenUI(c: C2, kind: PhoneOpt["screen"], x0: number, y0: number, w: number, h: number, t: number, glow: number, sd: number, rip: number, target: P2) {
  const g = 0.25 + 0.75 * glow, A = (a: number) => (a * g).toFixed(3), F = (px: number, wt = 500) => `${wt} ${Math.max(4, Math.round(px))}px "Helvetica Neue", Arial, sans-serif`;
  const txt = (s: string, x: number, y: number, px: number, col: string, wt = 500, al: CanvasTextAlign = "left") => { c.font = F(px, wt); c.textAlign = al; c.textBaseline = "middle"; c.fillStyle = col; c.fillText(s, x, y); };
  if (kind === "off") { c.fillStyle = "#050608"; c.fillRect(x0, y0, w, h); c.fillStyle = "rgba(255,255,255,0.04)"; c.fillRect(x0, y0 + h * 0.3, w, h * 0.05); return; }
  const status = (time: string, bars: number, label?: string, dark = false) => {
    const col = dark ? `rgba(25,25,28,${A(1)})` : `rgba(245,247,250,${A(1)})`, py = y0 + h * 0.03;
    txt(time, x0 + w * 0.07, py, h * 0.024, col, 600);
    for (let i = 0; i < 4; i++) { const bx = x0 + w * 0.7 + i * w * 0.028, bh = h * (0.008 + i * 0.004); c.fillStyle = i < bars ? col : dark ? `rgba(25,25,28,${A(0.25)})` : `rgba(245,247,250,${A(0.28)})`; c.fillRect(bx, py + h * 0.008 - bh, w * 0.018, bh); }
    c.strokeStyle = col; c.lineWidth = Math.max(0.6, h * 0.0016); c.strokeRect(x0 + w * 0.84, py - h * 0.008, w * 0.08, h * 0.016); c.fillStyle = col; c.fillRect(x0 + w * 0.845, py - h * 0.005, w * 0.045, h * 0.01); c.fillRect(x0 + w * 0.922, py - h * 0.003, w * 0.008, h * 0.006);
    if (label) txt(label, x0 + w * 0.3, py, h * 0.019, col, 500);
  };
  if (kind === "sent") {
    c.fillStyle = `rgba(236,229,221,${A(1)})`; c.fillRect(x0, y0, w, h); // chat wallpaper
    c.strokeStyle = `rgba(200,190,178,${A(0.5)})`; c.lineWidth = Math.max(0.5, h * 0.0012); for (let i = 0; i < 26; i++) { const px = x0 + hash(i * 3.1) * w, py = y0 + hash(i * 7.7) * h; c.beginPath(); c.arc(px, py, h * 0.008, 0, TAU); c.stroke(); } // doodle pattern
    c.fillStyle = `rgba(32,44,51,${A(1)})`; c.fillRect(x0, y0, w, h * 0.12); status("08:14", 2);
    txt("‹", x0 + w * 0.06, y0 + h * 0.085, h * 0.05, `rgba(240,240,240,${A(1)})`, 400);
    c.fillStyle = `rgba(120,150,140,${A(1)})`; c.beginPath(); c.arc(x0 + w * 0.2, y0 + h * 0.085, h * 0.022, 0, TAU); c.fill();
    txt("Kawan-kawan", x0 + w * 0.29, y0 + h * 0.078, h * 0.026, `rgba(245,245,245,${A(1)})`, 600); txt("dalam talian", x0 + w * 0.29, y0 + h * 0.1, h * 0.017, `rgba(200,210,205,${A(1)})`, 400);
    c.fillStyle = `rgba(225,243,251,${A(1)})`; c.beginPath(); c.roundRect(x0 + w * 0.36, y0 + h * 0.15, w * 0.28, h * 0.03, h * 0.01); c.fill(); txt("ISNIN", x0 + w * 0.5, y0 + h * 0.165, h * 0.017, `rgba(80,95,105,${A(1)})`, 600, "center");
    // outgoing photo bubble: trail photo + caption + time + double tick
    const bx = x0 + w * 0.22, by = y0 + h * 0.22, bw = w * 0.72, bh = h * 0.5; c.fillStyle = `rgba(217,253,211,${A(1)})`; c.beginPath(); c.roundRect(bx, by, bw, bh, h * 0.015); c.fill();
    const ix = bx + w * 0.02, iy = by + w * 0.02, iw = bw - w * 0.04, ih = bh * 0.72; c.save(); c.beginPath(); c.roundRect(ix, iy, iw, ih, h * 0.01); c.clip();
    const sky = c.createLinearGradient(0, iy, 0, iy + ih); sky.addColorStop(0, `rgba(196,216,226,${A(1)})`); sky.addColorStop(1, `rgba(230,226,206,${A(1)})`); c.fillStyle = sky; c.fillRect(ix, iy, iw, ih);
    c.fillStyle = `rgba(92,112,104,${A(1)})`; c.beginPath(); c.moveTo(ix, iy + ih * 0.55); c.quadraticCurveTo(ix + iw * 0.35, iy + ih * 0.12, ix + iw * 0.55, iy + ih * 0.3); c.quadraticCurveTo(ix + iw * 0.8, iy + ih * 0.42, ix + iw, iy + ih * 0.38); c.lineTo(ix + iw, iy + ih); c.lineTo(ix, iy + ih); c.fill(); // peak
    c.fillStyle = `rgba(52,70,58,${A(1)})`; for (let i = 0; i < 14; i++) { const tx = ix + (i / 13) * iw, th = ih * (0.18 + 0.12 * hash(i * 2.3)); c.beginPath(); c.moveTo(tx - iw * 0.05, iy + ih * 0.75); c.lineTo(tx, iy + ih * 0.75 - th); c.lineTo(tx + iw * 0.05, iy + ih * 0.75); c.fill(); }
    c.fillStyle = `rgba(36,46,38,${A(1)})`; c.fillRect(ix, iy + ih * 0.74, iw, ih * 0.3); c.fillStyle = `rgba(150,120,90,${A(1)})`; c.beginPath(); c.moveTo(ix + iw * 0.4, iy + ih); c.quadraticCurveTo(ix + iw * 0.5, iy + ih * 0.85, ix + iw * 0.55, iy + ih * 0.76); c.lineTo(ix + iw * 0.6, iy + ih * 0.76); c.quadraticCurveTo(ix + iw * 0.62, iy + ih * 0.88, ix + iw * 0.7, iy + ih); c.fill(); // trail
    c.fillStyle = `rgba(255,250,235,${A(0.35)})`; c.fillRect(ix, iy + ih * 0.5, iw, ih * 0.06); c.restore(); // mist band
    txt("Gunung Singai, pagi ini", bx + w * 0.04, by + bh * 0.83, h * 0.022, `rgba(20,30,25,${A(1)})`, 500);
    txt("08:14", bx + bw - w * 0.15, by + bh * 0.94, h * 0.016, `rgba(90,110,100,${A(1)})`, 400, "right");
    c.strokeStyle = `rgba(52,160,220,${A(1)})`; c.lineWidth = Math.max(0.8, h * 0.003); c.beginPath(); for (const o2 of [0, w * 0.025]) { const kx = bx + bw - w * 0.12 + o2, ky = by + bh * 0.94; c.moveTo(kx, ky); c.lineTo(kx + w * 0.012, ky + h * 0.007); c.lineTo(kx + w * 0.035, ky - h * 0.008); } c.stroke();
    // input bar + send button (thumb target)
    c.fillStyle = `rgba(255,255,255,${A(1)})`; c.beginPath(); c.roundRect(x0 + w * 0.04, y0 + h * 0.9, w * 0.72, h * 0.06, h * 0.03); c.fill(); txt("Taip mesej", x0 + w * 0.1, y0 + h * 0.93, h * 0.022, `rgba(140,140,140,${A(1)})`, 400);
    const sb: P2 = [target[0], target[1]]; c.fillStyle = `rgba(0,168,132,${A(1)})`; c.beginPath(); c.arc(sb[0], sb[1], h * 0.03, 0, TAU); c.fill();
    c.fillStyle = `rgba(255,255,255,${A(1)})`; c.beginPath(); c.moveTo(sb[0] - h * 0.012, sb[1] - h * 0.012); c.lineTo(sb[0] + h * 0.014, sb[1]); c.lineTo(sb[0] - h * 0.012, sb[1] + h * 0.012); c.lineTo(sb[0] - h * 0.006, sb[1]); c.closePath(); c.fill();
  } else if (kind === "nosignal") {
    const bg = c.createLinearGradient(0, y0, 0, y0 + h); bg.addColorStop(0, `rgba(24,30,44,${A(1)})`); bg.addColorStop(1, `rgba(8,10,16,${A(1)})`); c.fillStyle = bg; c.fillRect(x0, y0, w, h);
    status("09:02", 0, "Tiada isyarat");
    const ic: P2 = [x0 + w * 0.5, y0 + h * 0.4], wh = `rgba(240,242,246,${A(1)})`;
    for (let i = 0; i < 4; i++) { c.fillStyle = `rgba(240,242,246,${A(0.3)})`; const bh2 = h * (0.03 + i * 0.022); c.fillRect(ic[0] - w * 0.16 + i * w * 0.085, ic[1] + h * 0.05 - bh2, w * 0.055, bh2); }
    c.strokeStyle = `rgba(235,90,80,${A(1)})`; c.lineWidth = Math.max(1, h * 0.008); c.beginPath(); c.moveTo(ic[0] - w * 0.2, ic[1] + h * 0.06); c.lineTo(ic[0] + w * 0.2, ic[1] - h * 0.08); c.stroke();
    txt("Tiada isyarat", ic[0], y0 + h * 0.54, h * 0.042, wh, 600, "center");
    txt("Panggilan kecemasan sahaja", ic[0], y0 + h * 0.59, h * 0.022, `rgba(200,205,215,${A(1)})`, 400, "center");
    c.fillStyle = `rgba(255,255,255,${A(0.12)})`; c.beginPath(); c.roundRect(x0 + w * 0.1, y0 + h * 0.7, w * 0.8, h * 0.08, h * 0.02); c.fill();
    c.fillStyle = `rgba(235,90,80,${A(1)})`; c.beginPath(); c.arc(x0 + w * 0.18, y0 + h * 0.74, h * 0.016, 0, TAU); c.fill(); txt("!", x0 + w * 0.18, y0 + h * 0.741, h * 0.022, wh, 700, "center");
    txt("Rangkaian tidak tersedia", x0 + w * 0.25, y0 + h * 0.74, h * 0.022, wh, 500);
    c.fillStyle = `rgba(240,242,246,${A(0.5)})`; c.fillRect(x0 + w * 0.35, y0 + h * 0.965, w * 0.3, h * 0.006);
  } else if (kind === "viral") {
    c.fillStyle = `rgba(250,250,250,${A(1)})`; c.fillRect(x0, y0, w, h); status("12:47", 3, undefined, true);
    txt("Tular", x0 + w * 0.06, y0 + h * 0.08, h * 0.034, `rgba(20,20,24,${A(1)})`, 700);
    c.strokeStyle = `rgba(20,20,24,${A(1)})`; c.lineWidth = Math.max(0.8, h * 0.0025); c.beginPath(); c.arc(x0 + w * 0.88, y0 + h * 0.08, h * 0.014, 0, TAU); c.moveTo(x0 + w * 0.9, y0 + h * 0.09); c.lineTo(x0 + w * 0.93, y0 + h * 0.105); c.stroke(); // search
    c.fillStyle = `rgba(${150 + Math.round(60 * hash(sd))},90,110,${A(1)})`; c.beginPath(); c.arc(x0 + w * 0.12, y0 + h * 0.15, h * 0.024, 0, TAU); c.fill();
    txt("kisah.tular", x0 + w * 0.22, y0 + h * 0.143, h * 0.022, `rgba(20,20,24,${A(1)})`, 700); txt(`${2 + (sd % 5)} jam`, x0 + w * 0.22, y0 + h * 0.165, h * 0.017, `rgba(120,120,128,${A(1)})`, 400);
    // blurry photo
    const ix = x0, iy = y0 + h * 0.19, iw = w, ih = h * 0.36; const pg = c.createLinearGradient(0, iy, 0, iy + ih); pg.addColorStop(0, `rgba(150,165,170,${A(1)})`); pg.addColorStop(1, `rgba(60,72,66,${A(1)})`); c.fillStyle = pg; c.fillRect(ix, iy, iw, ih);
    for (let i = 0; i < 9; i++) { const bx = ix + hash(i * 3.3 + sd) * iw, by = iy + ih * (0.35 + 0.6 * hash(i * 5.1 + sd)), br = ih * (0.12 + 0.2 * hash(i * 1.9)); const rg = c.createRadialGradient(bx, by, 0, bx, by, br); rg.addColorStop(0, `rgba(30,44,36,${A(0.7)})`); rg.addColorStop(1, "rgba(30,44,36,0)"); c.fillStyle = rg; c.fillRect(bx - br, by - br, br * 2, br * 2); }
    const fg2 = c.createRadialGradient(ix + iw * 0.6, iy + ih * 0.5, 0, ix + iw * 0.6, iy + ih * 0.5, ih * 0.3); fg2.addColorStop(0, `rgba(235,225,215,${A(0.6)})`); fg2.addColorStop(1, "rgba(235,225,215,0)"); c.fillStyle = fg2; c.fillRect(ix, iy, iw, ih); // pale smudge
    // caption
    txt("Pendaki hilang 7 hari ditemui...", x0 + w * 0.05, y0 + h * 0.59, h * 0.023, `rgba(20,20,24,${A(1)})`, 600);
    txt("katanya ikut seorang 'puteri'?", x0 + w * 0.05, y0 + h * 0.625, h * 0.023, `rgba(20,20,24,${A(1)})`, 400);
    // counters climbing with t
    const base = 4200 + 3700 * hash(sd * 1.7), likes = base * (1 + 0.55 * Math.max(0, t)) + 180 * Math.max(0, t) * Math.max(0, t), shares = likes * 0.34, comm = likes * 0.09;
    const iy2 = y0 + h * 0.69, ic = `rgba(20,20,24,${A(1)})`, red = `rgba(230,60,80,${A(1)})`, pulse = 1 + 0.12 * Math.max(0, Math.sin(t * 3.1 + sd));
    const heart = (hx: number, hy: number, r0: number) => { c.beginPath(); c.moveTo(hx, hy + r0 * 0.9); c.bezierCurveTo(hx - r0 * 1.6, hy - r0 * 0.2, hx - r0 * 0.7, hy - r0 * 1.3, hx, hy - r0 * 0.45); c.bezierCurveTo(hx + r0 * 0.7, hy - r0 * 1.3, hx + r0 * 1.6, hy - r0 * 0.2, hx, hy + r0 * 0.9); c.fill(); };
    c.fillStyle = red; heart(x0 + w * 0.09, iy2, h * 0.014 * pulse); txt(fmtK(likes), x0 + w * 0.15, iy2, h * 0.022, ic, 600);
    c.strokeStyle = ic; c.lineWidth = Math.max(0.8, h * 0.0025); c.beginPath(); c.roundRect(x0 + w * 0.38, iy2 - h * 0.012, w * 0.06, h * 0.022, h * 0.006); c.moveTo(x0 + w * 0.395, iy2 + h * 0.01); c.lineTo(x0 + w * 0.39, iy2 + h * 0.018); c.stroke(); txt(fmtK(comm), x0 + w * 0.47, iy2, h * 0.022, ic, 600);
    c.beginPath(); c.moveTo(x0 + w * 0.68, iy2 + h * 0.01); c.lineTo(x0 + w * 0.73, iy2 - h * 0.012); c.lineTo(x0 + w * 0.72, iy2 + h * 0.012); c.stroke(); txt(fmtK(shares), x0 + w * 0.76, iy2, h * 0.022, ic, 600);
    txt(`Lihat semua ${fmtK(comm)} komen`, x0 + w * 0.05, y0 + h * 0.74, h * 0.019, `rgba(120,120,128,${A(1)})`, 400);
    // a comment + next post peeking
    txt("betul ke ni?", x0 + w * 0.05, y0 + h * 0.775, h * 0.02, `rgba(40,40,44,${A(1)})`, 400);
    c.fillStyle = `rgba(230,230,234,${A(1)})`; c.fillRect(x0, y0 + h * 0.81, w, h * 0.004);
    c.fillStyle = `rgba(110,130,160,${A(1)})`; c.beginPath(); c.arc(x0 + w * 0.12, y0 + h * 0.85, h * 0.022, 0, TAU); c.fill(); txt("borneo.cerita", x0 + w * 0.22, y0 + h * 0.85, h * 0.021, `rgba(20,20,24,${A(1)})`, 700);
    // notification banner sliding in and out (period 4 s)
    const ph = ((t + sd * 0.7) % 4 + 4) % 4, sl = ph < 0.5 ? ph / 0.5 : ph < 2.6 ? 1 : ph < 3.1 ? 1 - (ph - 2.6) / 0.5 : 0, eb = sl * sl * (3 - 2 * sl);
    if (eb > 0.01) { const ny = y0 - h * 0.08 + eb * h * 0.135; c.fillStyle = `rgba(40,40,46,${A(0.94)})`; c.beginPath(); c.roundRect(x0 + w * 0.04, ny, w * 0.92, h * 0.07, h * 0.02); c.fill();
      txt(`${fmtK(likes * 0.012)} orang kongsi siaran ini`, x0 + w * 0.1, ny + h * 0.035, h * 0.02, `rgba(245,245,248,${A(1)})`, 500); }
  }
  if (rip >= 0) { c.strokeStyle = `rgba(255,255,255,${(0.6 * (1 - rip) * g).toFixed(3)})`; c.lineWidth = Math.max(1, h * 0.004); c.beginPath(); c.arc(target[0], target[1], h * (0.02 + 0.05 * rip), 0, TAU); c.stroke(); }
}
/** light colour for phone screens etc. (re-export for convenience) */
export const SCREEN: RGB = [170, 205, 255];
