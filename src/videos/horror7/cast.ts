// CAST for Horror7 "Beli Telur Waktu Maghrib" (Tinta Suluh 04), built on RIG v4 (../shared/rig4: real hands, foot-locked walk, age
// proportions, hair/tudung/kopiah heads). CONTRACT: exported signatures are FIXED (shot agents call them now). (x, y) = ground point under
// the hip; feet touch y exactly (rig4). H = that person's standing height in px: use sizeFor(age, shot) from rig4 (adult wide 672 px,
// medium 1152 px; teen/child scale built in).
// HOW A PERSON IS DRAWN: sideJoints() first -> loose garment silhouettes BEHIND the body (kain, tunic flare, trousers, far sleeve) ->
// sideFigure() (body, rig hands with grips, carved near-limb rim, face) -> garment detail CARVED on top with pale lines (lit pass = woodcut
// cream line, dark pass = faint moon-blue), clipped so it never runs over the near arm/hand -> held props (sudip, tasbih, helmet) + the
// rig's front fingers over them. Deterministic (hash/seed + t), no filters, no per-frame random.
import { C2, Pal, hash } from "../horror1/paint";
import { sideFigure, sideJoints, SidePose, Joints, Look, torchCone, bodyPolys, drawGripFingers, handAnchor } from "../shared/rig4";
import { Light, TORCH, RGB } from "./types";
export type { SidePose, Joints } from "../shared/rig4";
export { sizeFor, walkDistance, strideLength, footPlant, drawHand, drawHead, ropeLine, handAnchor } from "../shared/rig4";

type P2 = [number, number];
type Loc = Joints["local"]; type LegL = Loc["LF"]; type ArmL = Loc["AB"];
const TAU = Math.PI * 2;
const isLit = (p: Pal) => p.mode === "lit";
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
/** carved line colour */
const cv = (p: Pal, a = 1) => (isLit(p) ? `rgba(228,212,178,${(0.62 * a).toFixed(3)})` : `rgba(84,104,142,${(0.3 * a).toFixed(3)})`);
/** material tint over the silhouette */
const tn = (p: Pal, a = 1) => (isLit(p) ? `rgba(228,212,178,${(0.12 * a).toFixed(3)})` : `rgba(70,90,128,${(0.1 * a).toFixed(3)})`);
const refl = (p: Pal) => (isLit(p) ? "rgba(250,244,224,0.9)" : "rgba(126,146,180,0.3)");
const add = (a: P2, b: P2, k = 1): P2 => [a[0] + b[0] * k, a[1] + b[1] * k];
const sub = (a: P2, b: P2): P2 => [a[0] - b[0], a[1] - b[1]];
const lerp2 = (a: P2, b: P2, k: number): P2 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
const unit = (v: P2): P2 => { const L = Math.hypot(v[0], v[1]) || 1; return [v[0] / L, v[1] / L]; };
const rotv = (a: number): P2 => [Math.sin(a), Math.cos(a)]; // angle from straight down
const Rv = (v: P2, th: number): P2 => { const c = Math.cos(th), s = Math.sin(th); return [v[0] * c - v[1] * s, v[0] * s + v[1] * c]; };
const sm = (x: number) => { const t = clamp01(x); return t * t * (3 - 2 * t); };

function sk(c: C2, col: string, w: number, f: () => void) { c.beginPath(); f(); c.strokeStyle = col; c.lineWidth = w; c.lineCap = "round"; c.lineJoin = "round"; c.stroke(); }
function seg(c: C2, a: P2, b: P2) { c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); }
function curve(c: C2, a: P2, m: P2, b: P2) { c.moveTo(a[0], a[1]); c.quadraticCurveTo(m[0], m[1], b[0], b[1]); }
function poly(c: C2, pts: P2[], close = true) { c.beginPath(); pts.forEach((q, i) => (i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]))); if (close) c.closePath(); }
/** smooth closed outline through the midpoints (soft cloth) */
function spoly(c: C2, pts: P2[]) {
  const n = pts.length, m = (i: number) => lerp2(pts[i % n], pts[(i + 1) % n], 0.5);
  c.beginPath(); c.moveTo(m(0)[0], m(0)[1]); for (let i = 1; i <= n; i++) { const q = pts[i % n], e = m(i); c.quadraticCurveTo(q[0], q[1], e[0], e[1]); } c.closePath();
}
function tube(c: C2, a: P2, b: P2, w0: number, w1: number) {
  const v = unit(sub(b, a)), n: P2 = [-v[1], v[0]];
  poly(c, [add(a, n, w0), add(b, n, w1), add(b, n, -w1), add(a, n, -w0)]); c.fill();
  c.beginPath(); c.arc(a[0], a[1], w0, 0, TAU); c.fill(); c.beginPath(); c.arc(b[0], b[1], w1, 0, TAU); c.fill();
}
const quadP = (a: P2, b: P2, w0: number, w1: number): P2[] => { const v = unit(sub(b, a)), n: P2 = [-v[1], v[0]]; return [add(a, n, w0), add(b, n, w1), add(b, n, -w1), add(a, n, -w0)]; };
/** convex hull (monotone chain) */
function hull(pts: P2[]): P2[] {
  const P = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]); if (P.length < 3) return P;
  const cr = (o: P2, a: P2, b: P2) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo: P2[] = [], up: P2[] = [];
  for (const p of P) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
  for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
  return lo.slice(0, -1).concat(up.slice(0, -1));
}
/** split an rgba() fill into an opaque colour + alpha so overlapping strokes inside a sprite / clump don't darken */
function solid(fill: string): [string, number] {
  const m = /^rgba\(([^)]+)\)$/.exec(fill.replace(/\s/g, "")); if (!m) return [fill, 1];
  const q = m[1].split(","); return [`rgb(${q[0]},${q[1]},${q[2]})`, q.length > 3 ? parseFloat(q[3]) : 1];
}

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
/** head frame (rig head units: ear at origin, face +x, crown ≈ -0.64, chin ≈ +0.49); fn gets k = px -> head units */
function hd(c: C2, F: Fr, fn: (k: number) => void) { loc(c, F, () => { const L = F.L; noArm(c, F); c.translate(L.head[0], L.head[1]); c.rotate(L.headPitch); c.scale(L.HS, L.HS); fn(1 / L.HS); }); }
const toL = (F: Fr, w: P2): P2 => [(w[0] - F.J.x) * F.d, w[1] - F.J.y];
const toLs = (F: Fr, ws: P2[]) => ws.map((w) => toL(F, w));
const standing = (F: Fr) => F.L.posture === "stand" || F.L.posture === "lie";
/** clip OUT the near arm (+ hand + held object) so torso carvings never run over it; "hands" = only both hands (telekung) */
function noArm(c: C2, F: Fr, which: "B" | "hands" = "B") {
  const u = F.u, w = F.wd;
  const cutQ = (pts: P2[]) => { c.beginPath(); c.rect(-1e5, -1e5, 2e5, 2e5); pts.forEach((q, i) => (i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]))); c.closePath(); c.clip("evenodd"); };
  const cutC = (q: P2, r: number) => { c.beginPath(); c.rect(-1e5, -1e5, 2e5, 2e5); c.moveTo(q[0] + r, q[1]); c.arc(q[0], q[1], r, 0, TAU); c.clip("evenodd"); };
  const handCut = (A: ArmL) => {
    const v = rotv(A.h), n: P2 = [-v[1], v[0]], hl = A.hl;
    cutQ([add(add(A.ha, v, -0.2 * hl), n, 0.55 * hl), add(add(A.ha, v, 1.1 * hl), n, 0.55 * hl), add(add(A.ha, v, 1.1 * hl), n, -0.55 * hl), add(add(A.ha, v, -0.2 * hl), n, -0.55 * hl)]);
    if (A.wrap) { const W = A.wrap, L = Math.max(W.len, 0.06 * u); cutQ(quadP(add(W.oc, W.A, -0.6 * L), add(W.oc, W.A, 0.6 * L), W.r + 0.012 * u, W.r + 0.012 * u)); }
  };
  if (which === "B") { const A = F.L.AB; cutQ(quadP(A.sh, A.el, 0.031 * u * w, 0.025 * u * w)); cutQ(quadP(A.el, A.ha, 0.025 * u * w, 0.019 * u * w)); cutC(A.el, 0.024 * u * w); cutC(A.sh, 0.031 * u * w); handCut(A); }
  else { handCut(F.L.AF); handCut(F.L.AB); }
}
/** a garment piece drawn ON the near arm (short sleeve, bell cuff): fill + pale rim where it lies over the body */
function nearPiece(c: C2, p: Pal, F: Fr, pts: P2[], fill: string, body: P2[]) {
  c.save(); spoly(c, body); c.clip(); spoly(c, pts); c.strokeStyle = cv(p, 0.75); c.lineWidth = Math.max(1.4, 0.0045 * F.u); c.stroke(); c.restore();
  c.fillStyle = fill; spoly(c, pts); c.fill();
}

// ---------------------------------------------------------------- garment polygons (LOCAL)
/** kain / sarong / jubah skirt: to hemK along the shins when standing/walking, a hull over the folded legs when seated */
function skirtPoly(F: Fr, hemK = 1): P2[] {
  const L = F.L, u = F.u;
  if (standing(F)) return toLs(F, bodyPolys(F.J, {}, 1.12).skirt(hemK));
  const r = 0.036 * u, pts: P2[] = [F.pp(-0.09, -0.06), F.pp(0.075, -0.06), F.pp(-0.1, 0.07)];
  for (const G of [L.LF, L.LB]) for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU; pts.push(add(G.k, [Math.cos(a), Math.sin(a)], r)); pts.push(add(G.a, [Math.cos(a), Math.sin(a)], r * 0.8)); }
  return hull(pts);
}
/** tunic (baju kurung / t-shirt / jubah top / baju melayu / telekung): torso + a hem `len`×H below the hip that follows the thighs */
function topPoly(F: Fr, len: number, flare: number, sw = 0): { pts: P2[]; hem: P2[] } {
  const L = F.L, u = F.u, T = L.P.T * u, f = clamp01((len * u) / T);
  const th = (G: LegL) => { const v = unit(sub(G.k, G.h)), n: P2 = [v[1], -v[0]], q = lerp2(G.h, G.k, f), w = (0.05 + flare) * u * F.wd; return { b: add(q, n, -w), fr: add(q, n, w) }; };
  const a = th(L.LF), b = th(L.LB), back = add(a.b[0] < b.b[0] ? a.b : b.b, [sw * 0.6, 0]), front = add(a.fr[0] > b.fr[0] ? a.fr : b.fr, [sw, 0]);
  const mid = add(lerp2(back, front, 0.5), standing(F) ? [0, 0.006 * u] : [0, 0]);
  const pts: P2[] = [F.tp(0.034, -0.034), F.tp(-0.042, -0.034), F.tp(-0.076, 0.04), F.tp(-0.072, 0.15), F.pp(-0.082 - flare * 0.4, 0.0), back, mid, front, F.pp(0.072 + flare * 0.4, -0.02), F.tp(0.072, 0.17), F.tp(0.08, 0.075), F.tp(0.06, 0.0)];
  return { pts, hem: [back, mid, front] };
}
function hemLine(c: C2, hem: P2[], off: P2) { const [b, m, f] = hem; curve(c, add(b, off), add(m, off), add(f, off)); }

// ---------------------------------------------------------------- patterns
/** Malay floral batik carved into a polygon: five-petal flowers + leaf sprigs, a pucuk rebung band above the hem when band = true */
function batik(c: C2, p: Pal, pts: P2[], u: number, seed: number, band: boolean, a = 1) {
  const xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), w = Math.max(0.6, 0.0021 * u);
  const s = 0.034 * u; c.save(); spoly(c, pts); c.clip(); c.beginPath();
  for (let r = 0, yy = y0 + s * 0.4; yy < y1 + s; yy += s * 0.9, r++) for (let xx = x0 + (r % 2) * s * 0.5 - s; xx < x1 + s; xx += s) {
    if (band && yy > y1 - 0.05 * u) continue;
    const big = hash(r * 7.1 + Math.round(xx / s) * 1.3 + seed) < 0.5, R = s * (big ? 0.2 : 0.13), ro = seed + r;
    for (let q = 0; q < 5; q++) { const an = (q / 5) * TAU + ro, cx = xx + Math.cos(an) * R, cy = yy + Math.sin(an) * R; c.moveTo(cx + Math.cos(an) * R * 0.85, cy + Math.sin(an) * R * 0.85); c.ellipse(cx, cy, R * 0.85, R * 0.42, an, 0, TAU); }
    c.moveTo(xx + R * 0.3, yy); c.arc(xx, yy, R * 0.3, 0, TAU);
    const lx = xx + s * 0.45, ly = yy + s * 0.42; c.moveTo(lx - s * 0.16, ly + s * 0.1); c.quadraticCurveTo(lx, ly - s * 0.1, lx + s * 0.16, ly - s * 0.02); c.quadraticCurveTo(lx, ly + s * 0.08, lx - s * 0.16, ly + s * 0.1);
  }
  c.strokeStyle = cv(p, (isLit(p) ? 0.85 : 0.9) * a); c.lineWidth = w; c.stroke();
  if (band) {
    const b1 = y1 - 0.012 * u, b0 = b1 - 0.03 * u; c.beginPath(); c.moveTo(x0, b0); c.lineTo(x1, b0); c.moveTo(x0, b1); c.lineTo(x1, b1);
    for (let xx = x0; xx < x1; xx += 0.02 * u) { c.moveTo(xx, b1); c.lineTo(xx + 0.01 * u, b0 + 0.004 * u); c.lineTo(xx + 0.02 * u, b1); }
    c.strokeStyle = cv(p, 1.1 * a); c.lineWidth = w * 1.1; c.stroke();
  }
  c.restore();
}
/** kain pelikat checks (men's sarong): a woven grid with doubled lines + the darker kepala band */
function pelikat(c: C2, p: Pal, pts: P2[], u: number, seed: number) {
  const xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), s = 0.03 * u, w = Math.max(0.6, 0.002 * u);
  c.save(); spoly(c, pts); c.clip(); c.beginPath(); const o = hash(seed) * s;
  for (let xx = x0 - o, i = 0; xx < x1; xx += s, i++) { c.moveTo(xx, y0); c.lineTo(xx, y1); if (i % 3 === 0) { c.moveTo(xx + 0.006 * u, y0); c.lineTo(xx + 0.006 * u, y1); } }
  for (let yy = y0 - o, i = 0; yy < y1; yy += s, i++) { c.moveTo(x0, yy); c.lineTo(x1, yy); if (i % 3 === 0) { c.moveTo(x0, yy + 0.006 * u); c.lineTo(x1, yy + 0.006 * u); } }
  c.strokeStyle = cv(p, 0.55); c.lineWidth = w; c.stroke();
  const kx = x0 + (x1 - x0) * (0.3 + 0.2 * hash(seed + 1)); c.fillStyle = tn(p, 1.6); c.fillRect(kx, y0, 0.05 * u, y1 - y0);
  c.restore();
}

// ---------------------------------------------------------------- feet
function footT(F: Fr, G: LegL) {
  const u = F.u, h = F.L.P.ank * u, fs = G.fs, ft = G.ft, tb = ft < 0 ? -ft * (G.contact ? 1 : 0.6) : 0, bl: P2 = [0.07 * u * fs, h - 0.006 * u];
  return { h, fs, T: (x: number, y: number): P2 => (tb && x > bl[0] ? add(bl, Rv([x - bl[0], y - bl[1]], -tb)) : [x, y]) };
}
function inFoot(c: C2, G: LegL, fn: () => void) { c.save(); c.translate(G.a[0], G.a[1]); c.rotate(-G.ft); fn(); c.restore(); }
/** selipar (rubber flip-flop): sole slab inside the foot bottom + V strap, carved */
function selipar(c: C2, p: Pal, F: Fr, G: LegL, fill: string) {
  if (F.L.posture === "seiza" || F.L.posture === "kneel") return;
  const u = F.u, { h, fs, T } = footT(F, G), w = F.lw * 0.9;
  inFoot(c, G, () => {
    c.fillStyle = fill; poly(c, [[-0.036 * u * fs, h - 0.009 * u], T(0.104 * u * fs, h - 0.009 * u), T(0.113 * u * fs, h - 0.004 * u), T(0.106 * u * fs, h), [-0.035 * u * fs, h]]); c.fill();
    sk(c, cv(p, 0.85), w, () => { const a = T(0.104 * u * fs, h - 0.009 * u); c.moveTo(-0.034 * u * fs, h - 0.0088 * u); c.lineTo(a[0], a[1]); });
    sk(c, cv(p, 0.95), w, () => { const k = T(0.082 * u * fs, h - 0.011 * u); c.moveTo(k[0], k[1]); c.quadraticCurveTo(0.058 * u * fs, h - 0.03 * u, 0.03 * u * fs, h - 0.03 * u); c.moveTo(k[0], k[1]); c.quadraticCurveTo(0.05 * u * fs, h - 0.018 * u, 0.012 * u * fs, h - 0.01 * u); });
    sk(c, cv(p, 0.5), w * 0.8, () => { for (let i = 0; i < 2; i++) { const q = T((0.092 + i * 0.006) * u * fs, h - 0.018 * u); c.moveTo(q[0], q[1]); const e = T((0.095 + i * 0.006) * u * fs, h - 0.011 * u); c.lineTo(e[0], e[1]); } });
  });
}
function bareFoot(c: C2, p: Pal, F: Fr, G: LegL) {
  const u = F.u, { h, fs, T } = footT(F, G), w = F.lw * 0.85;
  inFoot(c, G, () => sk(c, cv(p, 0.6), w, () => {
    for (let i = 0; i < 3; i++) { const q = T((0.078 + i * 0.008) * u * fs, h - 0.02 * u), e = T((0.083 + i * 0.008) * u * fs, h - 0.006 * u); seg(c, q, e); }
    c.moveTo(-0.012 * u, -0.004 * u); c.quadraticCurveTo(-0.003 * u, 0.004 * u, -0.013 * u, 0.009 * u); // ankle bone
    c.moveTo(0.01 * u * fs, h - 0.004 * u); c.quadraticCurveTo(0.04 * u * fs, h - 0.012 * u, 0.068 * u * fs, h - 0.004 * u); // arch
  }));
}
/** black uniform boot: thick sole, welt, laces, shaft ring on the shin */
function boot(c: C2, p: Pal, F: Fr, G: LegL, fill: string) {
  const u = F.u, { h, fs, T } = footT(F, G), w = F.lw * 0.9;
  c.fillStyle = fill; tube(c, lerp2(G.k, G.a, 0.62), G.a, 0.024 * u * F.wd, 0.022 * u * F.wd);
  inFoot(c, G, () => {
    c.fillStyle = fill; poly(c, [[-0.038 * u * fs, -0.01 * u], [-0.04 * u * fs, h], T(0.108 * u * fs, h), T(0.114 * u * fs, h - 0.012 * u), T(0.09 * u * fs, h - 0.026 * u), [0.02 * u * fs, -0.016 * u]]); c.fill();
    sk(c, cv(p, 0.85), w, () => { const a = T(0.11 * u * fs, h - 0.011 * u); c.moveTo(-0.039 * u * fs, h - 0.011 * u); c.lineTo(a[0], a[1]); });
    sk(c, cv(p, 0.6), w * 0.8, () => { for (let i = 0; i < 4; i++) { const x0 = (0.0 + i * 0.016) * u * fs, y0 = -0.012 * u + i * 0.004 * u; c.moveTo(x0, y0); c.lineTo(x0 + 0.012 * u * fs, y0 + 0.009 * u); c.moveTo(x0 + 0.012 * u * fs, y0); c.lineTo(x0, y0 + 0.009 * u); } });
    c.fillStyle = cv(p, 0.5); c.beginPath(); c.ellipse(0.075 * u * fs, h - 0.02 * u, 0.012 * u, 0.004 * u, -0.2, 0, TAU); c.fill(); // toe-cap shine
  });
  const q = lerp2(G.k, G.a, 0.64), v = unit(sub(G.a, G.k)), n: P2 = [-v[1], v[0]]; sk(c, cv(p, 0.8), w, () => { seg(c, add(q, n, 0.025 * u), add(q, n, -0.025 * u)); });
}

// ---------------------------------------------------------------- head gear + face extras (head frame)
/** tudung bawal (Mak): forehead crease peak, kerongsang brooch, chest drape point; o.sarung = tudung sarung (Kakak): stiff awning brim + embroidery */
function tudungExtras(c: C2, p: Pal, F: Fr, fill: string, sarung: boolean, sw: number) {
  const u = F.u, w = F.lw, hp = F.hp, tp = F.tp;
  loc(c, F, () => {
    c.save(); noArm(c, F);
    // longer front drape over the chest
    const pt: P2 = add(tp(sarung ? 0.05 : 0.065, sarung ? 0.29 : 0.27), [sw, 0]);
    const dr: P2[] = [hp(0.3, 0.66), tp(0.078, 0.02), tp(0.1, 0.13), pt, tp(0.0, 0.215), tp(-0.04, 0.18)];
    c.fillStyle = fill; spoly(c, dr); c.fill(); c.fillStyle = tn(p, 0.7); c.fill();
    sk(c, cv(p, 0.75), w, () => { const a = tp(0.098, 0.13), m = tp(0.09, 0.22); curve(c, a, m, pt); curve(c, pt, tp(0.02, 0.23), tp(-0.05, 0.17)); });
    sk(c, cv(p, 0.42), w * 0.9, () => { for (let i = 0; i < 3; i++) { const a = hp(0.28 - i * 0.12, 0.62 + i * 0.05), b = tp(0.06 - i * 0.03, 0.2 - i * 0.012); curve(c, a, lerp2(a, b, 0.5), b); } }); // drape folds
    if (sarung) { // embroidered flower row along the front edge
      c.fillStyle = cv(p, 0.8); for (let i = 0; i < 6; i++) { const q = lerp2(tp(0.09, 0.1), add(pt, [-0.006 * u, -0.012 * u]), i / 5); c.beginPath(); c.arc(q[0], q[1], 0.0032 * u, 0, TAU); c.fill(); }
    } else { // kerongsang brooch under the chin
      const br = hp(0.3, 0.62); c.fillStyle = cv(p, 1.1); c.beginPath(); c.arc(br[0], br[1], 0.0065 * u, 0, TAU); c.fill(); c.fillStyle = fill; c.beginPath(); c.arc(br[0], br[1], 0.003 * u, 0, TAU); c.fill();
    }
    // scalloped lace at the cape hem (back)
    const hem = [tp(-0.088 + sw / u, 0.13), tp(-0.04 + sw / u, 0.185), tp(0.0, 0.205)];
    sk(c, cv(p, 0.6), w * 0.9, () => { for (let i = 0; i < hem.length - 1; i++) for (let j = 0; j < 3; j++) { const q0 = lerp2(hem[i], hem[i + 1], j / 3), q1 = lerp2(hem[i], hem[i + 1], (j + 1) / 3), m = lerp2(q0, q1, 0.5); curve(c, q0, add(m, [0, -0.007 * u]), q1); } });
    c.restore();
  });
  hd(c, F, (k) => {
    const lw = w * k; c.fillStyle = fill;
    if (sarung) { c.beginPath(); c.moveTo(0.3, -0.62); c.quadraticCurveTo(0.6, -0.5, 0.74, -0.34); c.lineTo(0.68, -0.3); c.quadraticCurveTo(0.56, -0.38, 0.4, -0.44); c.closePath(); c.fill();
      sk(c, cv(p, 0.85), lw, () => { c.moveTo(0.36, -0.55); c.quadraticCurveTo(0.58, -0.45, 0.7, -0.33); }); }
    else { c.beginPath(); c.moveTo(0.42, -0.5); c.lineTo(0.6, -0.37); c.lineTo(0.48, -0.28); c.closePath(); c.fill();
      sk(c, cv(p, 0.8), lw, () => { c.moveTo(0.1, -0.78); c.quadraticCurveTo(0.4, -0.58, 0.57, -0.37); }); }
    sk(c, cv(p, 0.4), lw, () => { c.moveTo(-0.2, -0.84); c.quadraticCurveTo(-0.62, -0.6, -0.74, -0.1); c.moveTo(-0.5, 0.3); c.quadraticCurveTo(-0.3, 0.55, -0.1, 0.62); });
  });
}
/** telekung (prayer robe): hood framing the face, wide cape to the thighs/lap; hands stay out (both hands clipped out) */
function telekung(c: C2, p: Pal, F: Fr, fill: string, sw: number) {
  const hp = F.hp, tp = F.tp, pp = F.pp, u = F.u, w = F.lw, tq = topPoly(F, 0.21, 0.035, sw);
  const pts: P2[] = [hp(0.55, -0.3), hp(0.32, -0.88), hp(-0.3, -0.94), hp(-0.86, -0.45), hp(-0.92, 0.25), tp(-0.1, 0.04), tp(-0.115, 0.2), pp(-0.12, 0.0), ...tq.hem, tp(0.13, 0.21), tp(0.11, 0.06), hp(0.4, 0.66), hp(0.45, 0.5), hp(0.2, 0.42), hp(0.07, 0.06), hp(0.22, -0.27)];
  loc(c, F, () => {
    c.save(); noArm(c, F, "hands");
    c.fillStyle = fill; spoly(c, pts); c.fill(); c.fillStyle = tn(p, 2.0); c.fill();
    sk(c, cv(p, 1.1), w * 1.2, () => { const e = [hp(0.5, -0.3), hp(0.2, -0.25), hp(0.07, 0.06), hp(0.2, 0.42), hp(0.43, 0.52)]; c.moveTo(e[0][0], e[0][1]); for (let i = 1; i < e.length - 1; i++) { const m = lerp2(e[i], e[i + 1], 0.5); c.quadraticCurveTo(e[i][0], e[i][1], m[0], m[1]); } });
    sk(c, cv(p, 0.5), w, () => { // long folds
      for (let i = 0; i < 4; i++) { const a = tp(-0.08 + i * 0.05, 0.03), b = lerp2(tq.hem[0], tq.hem[2], 0.15 + i * 0.22); curve(c, a, add(lerp2(a, b, 0.5), [(i - 1.5) * 0.004 * u, 0]), b); }
      const a = hp(-0.2, -0.9), b = hp(-0.86, 0.1); curve(c, a, hp(-0.8, -0.5), b);
    });
    sk(c, cv(p, 0.85), w, () => { // scalloped lace hem
      const [b, m, f] = tq.hem; for (const [q0, q1] of [[b, m], [m, f]] as [P2, P2][]) for (let j = 0; j < 4; j++) { const a = lerp2(q0, q1, j / 4), e = lerp2(q0, q1, (j + 1) / 4), mm = lerp2(a, e, 0.5); curve(c, add(a, [0, -0.01 * u]), add(mm, [0, -0.022 * u]), add(e, [0, -0.01 * u])); }
    });
    c.restore();
  });
}
/** open-face helmet extras on the head: visor peak, chin strap, vents, stripe */
function helmetExtras(c: C2, p: Pal, F: Fr, fill: string) {
  hd(c, F, (k) => {
    const lw = F.lw * k; c.fillStyle = fill;
    c.beginPath(); c.moveTo(0.48, -0.46); c.quadraticCurveTo(0.78, -0.42, 0.86, -0.3); c.lineTo(0.62, -0.26); c.closePath(); c.fill(); // peak
    sk(c, cv(p, 0.9), lw, () => { c.moveTo(-0.76, -0.18); c.quadraticCurveTo(-0.08, -0.31, 0.62, -0.24); });
    sk(c, cv(p, 0.75), lw * 1.3, () => { c.moveTo(-0.02, -0.14); c.quadraticCurveTo(0.02, 0.2, 0.28, 0.5); }); // strap
    sk(c, cv(p, 0.55), lw, () => { c.moveTo(-0.62, -0.5); c.quadraticCurveTo(-0.1, -0.98, 0.5, -0.48); c.moveTo(-0.6, -0.42); c.quadraticCurveTo(-0.1, -0.88, 0.46, -0.4); for (let i = 0; i < 3; i++) { const x0 = -0.2 + i * 0.13; c.moveTo(x0, -0.86 + i * 0.02); c.lineTo(x0 + 0.06, -0.86 + i * 0.03); } });
    c.fillStyle = cv(p, 0.55); c.beginPath(); c.ellipse(-0.42, -0.4, 0.09, 0.06, -0.4, 0, TAU); c.fill(); // sticker
  });
}
/** remove readable face features (eye, brow, nostril, mouth) — the son's face is never readable */
function faceless(c: C2, F: Fr, fill: string) {
  hd(c, F, () => { c.fillStyle = fill; c.beginPath(); c.ellipse(0.36, -0.08, 0.085, 0.11, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(0.51, 0.155, 0.04, 0.03, 0, 0, TAU); c.fill(); c.fillRect(0.38, 0.25, 0.1, 0.04); });
}
/** short beard + moustache (head frame) */
function beard(c: C2, p: Pal, F: Fr, fill: string, grey: number) {
  hd(c, F, (k) => {
    c.fillStyle = fill; c.beginPath(); c.moveTo(-0.04, 0.22); c.quadraticCurveTo(0.08, 0.45, 0.3, 0.52); c.quadraticCurveTo(0.44, 0.6, 0.5, 0.68); c.quadraticCurveTo(0.54, 0.56, 0.5, 0.46); c.lineTo(0.47, 0.37); c.quadraticCurveTo(0.3, 0.38, 0.1, 0.26); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(0.38, 0.235); c.quadraticCurveTo(0.47, 0.2, 0.53, 0.235); c.lineTo(0.5, 0.255); c.quadraticCurveTo(0.44, 0.24, 0.37, 0.255); c.closePath(); c.fill();
    sk(c, cv(p, 0.45 + 0.4 * grey), F.lw * k * 0.8, () => { for (let i = 0; i < 7; i++) { const f = i / 6, x0 = 0.02 + f * 0.42, y0 = 0.3 + f * 0.12; c.moveTo(x0, y0); c.quadraticCurveTo(x0 + 0.03, y0 + 0.1, x0 + 0.05 + f * 0.03, y0 + 0.14 + f * 0.08); } });
  });
}
/** serban (wrapped turban) with folds and a tail hanging behind */
function serban(c: C2, p: Pal, F: Fr, fill: string, sw: number) {
  hd(c, F, (k) => {
    const lw = F.lw * k; c.fillStyle = fill;
    c.beginPath(); c.moveTo(0.46, -0.3); c.bezierCurveTo(0.56, -0.95, -0.5, -1.08, -0.7, -0.4); c.quadraticCurveTo(-0.74, -0.24, -0.62, -0.18); c.quadraticCurveTo(-0.1, -0.36, 0.46, -0.3); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(-0.6, -0.3); c.quadraticCurveTo(-0.9 + sw, 0.1, -0.84 + sw * 1.6, 0.75); c.lineTo(-0.7 + sw * 1.6, 0.74); c.quadraticCurveTo(-0.7 + sw, 0.15, -0.46, -0.24); c.closePath(); c.fill(); // tail
    sk(c, cv(p, 0.7), lw, () => { for (let i = 0; i < 4; i++) { const y0 = -0.36 - i * 0.13; c.moveTo(0.44 - i * 0.02, y0 + 0.02); c.quadraticCurveTo(-0.1, y0 - 0.12 - i * 0.03, -0.66 + i * 0.05, y0 + 0.12 + i * 0.05); } c.moveTo(0.4, -0.56); c.quadraticCurveTo(0.2, -0.7, 0.0, -0.66); });
    sk(c, cv(p, 0.5), lw, () => { c.moveTo(-0.74 + sw * 1.6, 0.7); c.lineTo(-0.66 + sw, 0.0); for (let i = 0; i < 4; i++) { const x = -0.83 + sw * 1.6 + i * 0.035; c.moveTo(x, 0.74); c.lineTo(x - 0.005, 0.8); } });
  });
}
/** kopiah / cap / peci accents carved over the rig hat */
function capBadge(c: C2, p: Pal, F: Fr, police: boolean) {
  hd(c, F, (k) => {
    const lw = F.lw * k; sk(c, cv(p, 0.8), lw, () => { c.moveTo(0.4, -0.36); c.quadraticCurveTo(0.62, -0.4, 0.86, -0.3); c.moveTo(-0.62, -0.24); c.quadraticCurveTo(-0.1, -0.36, 0.42, -0.31); });
    if (police) { c.fillStyle = cv(p, 1.1); c.beginPath(); for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU - Math.PI / 2, r = i % 2 ? 0.05 : 0.1; const q: P2 = [0.24 + Math.cos(a) * r, -0.56 + Math.sin(a) * r]; i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); } c.closePath(); c.fill(); }
  });
}

// ---------------------------------------------------------------- held props
/** tasbih (prayer beads): 33 beads in a loop hanging from the fingers of the near hand (or wrapped around the wrist) */
function tasbih(c: C2, p: Pal, J: Joints, fill: string, t: number, wrist: boolean) {
  const u = J.u, A = J.local.AB, d = J.d, top: P2 = wrist ? J.AB.ha : lerp2(J.AB.ha, J.tipB, 0.62), br = 0.0042 * u;
  const len = (wrist ? 0.05 : 0.105) * u, sway = 0.12 * Math.sin(t * 1.4 + 0.7) + (J.local.walking ? 0.15 * Math.sin(t * 3.1) : 0), ax = rotv(sway);
  const n = 33, pts: P2[] = [];
  for (let i = 0; i < n; i++) { const a = (i / (n - 1)) * Math.PI, sx = Math.cos(a) * 0.018 * u * (1 + 0.15 * Math.sin(a)), sy = Math.sin(a) * len; pts.push([top[0] + ax[0] * sy + ax[1] * sx * d, top[1] + ax[1] * sy - ax[0] * sx]); }
  c.save(); c.strokeStyle = fill; c.lineWidth = Math.max(0.6, 0.0012 * u); poly(c, pts, false); c.stroke();
  c.fillStyle = fill; for (const q of pts) { c.beginPath(); c.arc(q[0], q[1], br, 0, TAU); c.fill(); }
  c.fillStyle = cv(p, 0.9); for (let i = 0; i < n; i += 2) { const q = pts[i]; c.beginPath(); c.arc(q[0] - br * 0.35, q[1] - br * 0.35, br * 0.38, 0, TAU); c.fill(); }
  const bot = add(pts[Math.floor(n / 2)], ax, 0.008 * u); c.fillStyle = fill; c.beginPath(); c.ellipse(bot[0], bot[1], br * 1.2, br * 2, -sway, 0, TAU); c.fill(); // imam bead
  const tz = add(bot, ax, 0.026 * u); c.beginPath(); c.moveTo(bot[0] - br, bot[1] + br); c.lineTo(tz[0] - 0.006 * u, tz[1]); c.lineTo(tz[0] + 0.006 * u, tz[1]); c.lineTo(bot[0] + br, bot[1] + br); c.closePath(); c.fill(); // tassel
  sk(c, cv(p, 0.6), Math.max(0.6, 0.0012 * u), () => { for (let i = -2; i <= 2; i++) seg(c, add(bot, [i * 0.0022 * u, br * 2]), add(tz, [i * 0.0028 * u, -0.002 * u])); });
  c.restore(); void A;
}
/** sudip (wok spatula) held in the near hand wrap grip: wooden handle, ferrule, steel blade; fingers re-drawn over it */
function sudip(c: C2, p: Pal, J: Joints, fill: string) {
  const u = J.u, a = handAnchor(J, "B"), o: P2 = [a.x, a.y], v = rotv(a.ang), n: P2 = [-v[1], v[0]], w = Math.max(0.8, 0.0026 * u);
  const h0 = add(o, v, -0.06 * u), h1 = add(o, v, 0.12 * u), b0 = add(o, v, 0.15 * u), b1 = add(o, v, 0.21 * u);
  c.save(); c.fillStyle = fill; tube(c, h0, h1, 0.0055 * u, 0.0048 * u); tube(c, h1, b0, 0.0028 * u, 0.0028 * u);
  poly(c, [add(b0, n, 0.006 * u), add(b1, n, 0.017 * u), add(add(b1, v, 0.006 * u), n, 0.012 * u), add(add(b1, v, 0.006 * u), n, -0.012 * u), add(b1, n, -0.017 * u), add(b0, n, -0.006 * u)]); c.fill();
  sk(c, cv(p, 0.7), w, () => { seg(c, add(h0, n, 0.002 * u), add(lerp2(h0, h1, 0.4), n, 0.0015 * u)); seg(c, add(h1, n, 0.005 * u), add(h1, n, -0.005 * u)); seg(c, add(lerp2(b0, b1, 0.35), n, 0.008 * u), add(lerp2(b0, b1, 0.35), n, -0.008 * u)); });
  c.fillStyle = cv(p, 0.8); c.beginPath(); c.arc(h0[0], h0[1], 0.0022 * u, 0, TAU); c.fill(); // hanging hole
  c.restore(); drawGripFingers(c, J, "B", fill);
}
/** open-face helmet hanging by its chin strap from the near hand (dome down, opening up) */
function helmetHeld(c: C2, p: Pal, J: Joints, fill: string, t: number) {
  const u = J.u, a = handAnchor(J, "B"), top: P2 = [a.x, a.y + 0.012 * u], sw = 0.14 * Math.sin(t * 1.5 + 0.4) + (J.local.walking ? 0.18 * Math.sin(t * 3.2) : 0), d = J.d, R = 0.068 * u, w = Math.max(0.8, 0.0026 * u);
  c.save(); c.translate(top[0], top[1]); c.rotate(-sw * d); c.scale(d, 1); c.fillStyle = fill; c.strokeStyle = fill; c.lineWidth = Math.max(1, 0.003 * u);
  c.beginPath(); c.moveTo(-0.02 * u, 0); c.lineTo(-0.05 * u, 0.045 * u); c.moveTo(0.012 * u, 0); c.lineTo(0.05 * u, 0.045 * u); c.stroke(); // strap V
  const cy = 0.05 * u; c.beginPath(); c.moveTo(-R, cy); c.bezierCurveTo(-R, cy + 1.25 * R, R, cy + 1.25 * R, R, cy); c.lineTo(R * 1.25, cy - 0.01 * u); c.lineTo(R * 1.2, cy + 0.008 * u); c.quadraticCurveTo(R * 0.5, cy + 0.006 * u, -R, cy + 0.004 * u); c.closePath(); c.fill();
  sk(c, cv(p, 0.85), w, () => { c.moveTo(-R * 0.96, cy + 0.006 * u); c.quadraticCurveTo(0, cy + 0.012 * u, R * 0.96, cy + 0.006 * u); c.moveTo(-R * 0.8, cy + 0.03 * u); c.bezierCurveTo(-R * 0.7, cy + R, R * 0.7, cy + R, R * 0.8, cy + 0.03 * u); });
  c.fillStyle = cv(p, 0.5); c.beginPath(); c.ellipse(-R * 0.35, cy + R * 0.55, R * 0.2, R * 0.12, 0.3, 0, TAU); c.fill();
  c.restore();
}

// ================================================================ PEOPLE
/** default torch hold: front hand forward at waist height, beam forward-down; follows the walk (no reach while walking: the arm swings) */
const torchFwd = (x: number, y: number, H: number, pose0: SidePose, t: number, sd: number): P2 | undefined => {
  if (pose0.walk !== undefined || pose0.posture) return undefined; const d = pose0.dir ?? 1;
  return [x + d * (0.165 + 0.01 * Math.sin(t * 0.7 + sd)) * H, y - (0.56 + 0.008 * Math.sin(t * 0.9 + sd * 2)) * H];
};
const slowBlink = (t: number, k: number) => { const q = ((t % 5.3) + 5.3) % 5.3; return k * (q < 0.9 ? Math.sin((Math.PI * q) / 0.9) : 0); };

/** MAK (the mother, ~50): tudung bawal, baju kurung kedah (short tunic) with a sarong, an apron at the stove; o.act "cook" (stirring a wok
 *  with a sudip in the front hand: gt drives the stir), "worry" (hands clasped at the chest), "pray" (seated, for solat hajat), "window" (one hand on the sill).
 *  cook: the wok rim centre is expected at makWok(x, y, H, dir) (far hand on its handle, sudip tip inside the wok).
 *  window: near hand rests on a sill at (x + dir*0.21H, y - 0.6H) unless pose.reachB says otherwise. Indoors: barefoot. */
export type MakOpt = { t: number; act?: "stand" | "cook" | "worry" | "pray" | "window"; seed?: number };
export function makWok(x: number, y: number, H: number, dir: 1 | -1 = 1) { return { x: x + dir * 0.35 * H, y: y - 0.6 * H, r: 0.13 * H, handle: [x + dir * 0.22 * H, y - 0.63 * H] as P2 }; }
export function mak(c: C2, p: Pal, x: number, y: number, H: number, fill: string, pose0: SidePose, o: MakOpt): Joints {
  const act = o.act ?? "stand", t = o.t, sd = o.seed ?? 4, u = H, d = pose0.dir ?? 1, gt = pose0.gt ?? t;
  const look: Look = { age: "adult", hairStyle: "tudung", fem: true, line: cv(p, 0.95) };
  const pose: SidePose = { idle: { t, seed: sd, amount: 0.8 } };
  const W = (fx: number, fy: number): P2 => [x + d * fx * u, y - fy * u];
  if (act === "cook") {
    const ph = (TAU * gt) / 1.7;
    Object.assign(pose, { lean: 0.1, head: 0.26, gripB: "phone", drawHeld: false, holdAngB: 0.42 + 0.1 * Math.sin(ph + 0.6), reachB: W(0.25 + 0.03 * Math.cos(ph), 0.735 + 0.012 * Math.sin(ph)), gripF: "fist", reachF: W(0.22, 0.63) });
  } else if (act === "worry") {
    const wr = Math.sin(t * 1.25);
    Object.assign(pose, { head: 0.16, look: 0.05, gripF: "fist", gripB: "relaxed", curlB: 0.72, reachF: W(0.085, 0.71), reachB: W(0.095 + 0.005 * wr, 0.715 + 0.004 * Math.cos(t * 1.25)) });
  } else if (act === "pray") Object.assign(pose, { posture: "seiza", gripF: "pray", gripB: "pray", head: 0.24, eye: 0.55 });
  else if (act === "window") Object.assign(pose, { head: -0.02, gripB: "open", curlB: 0.42, reachB: W(0.21, 0.6), gripF: "fist", reachF: W(0.085, 0.72) });
  Object.assign(pose, pose0);
  const J0 = sideJoints(x, y, H, pose, look), F0 = frame(J0, look), sw = (J0.local.walking ? 0.006 : 0.003) * u * Math.sin((pose.walk ?? t * 1.1) * (J0.local.walking ? 2 : 1) + sd);
  const apron = act === "cook" || act === "stand" || act === "window";
  const kain = skirtPoly(F0, 0.97), top = topPoly(F0, 0.08, 0.014, sw * 0.5);
  // ---- behind: kain, kurung flare, apron edge, far sleeve
  loc(c, F0, () => {
    c.fillStyle = fill; spoly(c, kain); c.fill(); spoly(c, top.pts); c.fill();
    const A = F0.L.AF; tube(c, lerp2(A.el, A.ha, 0.82), lerp2(A.el, A.ha, 0.98), 0.016 * u, 0.02 * u);
    if (apron && standing(F0)) { const kn = Math.max(F0.L.LF.k[0], F0.L.LB.k[0]), ky = (F0.L.LF.k[1] + F0.L.LB.k[1]) / 2; poly(c, [F0.pp(0.06, -0.08), F0.pp(0.088, -0.02), [kn + 0.036 * u + sw, ky + 0.01 * u], [kn - 0.06 * u, ky + 0.016 * u]]); c.fill();
      const bk = F0.pp(-0.085, -0.06); c.beginPath(); c.moveTo(bk[0], bk[1]); c.quadraticCurveTo(bk[0] - 0.03 * u + sw, bk[1] + 0.02 * u, bk[0] - 0.024 * u + sw * 1.5, bk[1] + 0.07 * u); c.lineWidth = 0.008 * u; c.strokeStyle = fill; c.stroke(); // apron tie tails
      c.beginPath(); c.ellipse(bk[0] - 0.012 * u, bk[1] + 0.004 * u, 0.014 * u, 0.008 * u, 0.3, 0, TAU); c.fill(); }
  });
  const J = sideFigure(c, x, y, H, fill, look, pose), F = frame(J, look), L = J.local;
  loc(c, F, () => {
    bareFoot(c, p, F, L.LF); bareFoot(c, p, F, L.LB);
    c.save(); noArm(c, F);
    batik(c, p, kain, u, sd, standing(F));
    c.save(); spoly(c, kain); c.clip(); sk(c, cv(p, 0.8), F.lw, () => { // kain front wrap fold + pleats
      const w0 = F.pp(0.04, -0.03), w1 = standing(F) ? [Math.max(L.LF.a[0], L.LB.a[0]) - 0.01 * u, Math.max(L.LF.a[1], L.LB.a[1]) - 0.01 * u] as P2 : add(L.LF.k, [0, 0.02 * u]);
      for (let i = 0; i < 3; i++) curve(c, add(w0, [-i * 0.012 * u, 0.01 * u * i]), add(lerp2(w0, w1, 0.5), [-0.02 * u - i * 0.008 * u, 0]), add(w1, [-i * 0.012 * u, 0]));
    }); c.restore();
    // baju kurung: tint, hem double stitch, side seam, belah slit, pesak gusset line, folds
    c.save(); spoly(c, top.pts); c.clip(); c.fillStyle = tn(p, 1); c.fill();
    sk(c, cv(p, 0.85), F.lw, () => { hemLine(c, top.hem, [0, -0.008 * u]); hemLine(c, top.hem, [0, -0.016 * u]); });
    sk(c, cv(p, 0.5), F.lw, () => { const s0 = F.tp(-0.01, 0.05), s1 = F.pp(-0.02, 0.06); curve(c, s0, add(lerp2(s0, s1, 0.5), [0.006 * u, 0]), s1); seg(c, add(top.hem[1], [-0.03 * u, -0.004 * u]), add(top.hem[1], [-0.028 * u, -0.05 * u]));
      curve(c, F.tp(0.04, 0.12), F.tp(0.055, 0.22), F.pp(0.05, -0.02)); curve(c, F.tp(-0.05, 0.2), F.tp(-0.04, 0.27), F.pp(-0.06, 0.03)); });
    c.restore();
    if (apron && standing(F)) { // apron bib + skirt, waist tie, pocket, kain lap tucked in
      const kn = Math.max(L.LF.k[0], L.LB.k[0]), ky = (L.LF.k[1] + L.LB.k[1]) / 2, ap: P2[] = [F.tp(0.05, 0.06), F.tp(0.082, 0.08), F.pp(0.088, -0.02), [kn + 0.036 * u + sw, ky + 0.01 * u], [kn - 0.06 * u, ky + 0.016 * u], F.pp(-0.01, 0.0), F.tp(0.02, 0.2)];
      c.fillStyle = tn(p, 1.6); spoly(c, ap); c.fill();
      sk(c, cv(p, 0.95), F.lw * 1.1, () => { const a = ap[0], b = ap[6], e = ap[5], g = ap[4], h2 = ap[3]; curve(c, a, lerp2(a, b, 0.5), b); curve(c, b, lerp2(b, e, 0.5), e); curve(c, e, lerp2(e, g, 0.5), g); seg(c, g, h2); });
      sk(c, cv(p, 0.75), F.lw, () => { seg(c, F.pp(-0.085, -0.065), F.pp(0.085, -0.058)); seg(c, F.pp(-0.085, -0.05), F.pp(0.085, -0.044)); const q = lerp2(F.pp(0.01, 0.05), [kn, ky], 0.35); c.rect(q[0], q[1], 0.05 * u, 0.045 * u); seg(c, F.tp(0.06, 0.07), F.tp(0.03, -0.02)); });
      const lp = F.pp(-0.04, -0.05); c.fillStyle = fill; poly(c, [lp, add(lp, [0.03 * u, 0]), add(lp, [0.026 * u + sw, 0.11 * u]), add(lp, [-0.004 * u + sw, 0.105 * u])]); c.fill(); // kain lap
      sk(c, cv(p, 0.7), F.lw * 0.9, () => { for (let i = 0; i < 3; i++) seg(c, add(lp, [0.006 * u + i * 0.008 * u, 0.01 * u]), add(lp, [0.004 * u + i * 0.008 * u + sw, 0.1 * u])); seg(c, add(lp, [-0.002 * u + sw, 0.09 * u]), add(lp, [0.028 * u + sw, 0.092 * u])); });
    }
    c.restore();
    // near sleeve: long, slightly flared cuff + gold bangle + elbow crease
    const A = L.AB, cuff = lerp2(A.el, A.ha, 0.84), v = unit(sub(A.ha, A.el)), n: P2 = [-v[1], v[0]];
    if (act !== "pray") nearPiece(c, p, F, quadP(cuff, lerp2(A.el, A.ha, 0.99), 0.018 * u, 0.022 * u), fill, top.pts);
    sk(c, cv(p, 0.85), F.lw, () => { const e = lerp2(A.el, A.ha, 0.99); seg(c, add(e, n, 0.022 * u), add(e, n, -0.022 * u)); seg(c, add(cuff, n, 0.018 * u), add(cuff, n, -0.018 * u)); });
    sk(c, cv(p, 0.5), F.lw, () => { curve(c, add(A.el, add(n, v, -1), 0.012 * u), add(A.el, n, 0.004 * u), add(A.el, add(n, v, 1), 0.012 * u)); seg(c, lerp2(A.sh, A.el, 0.3), lerp2(A.sh, A.el, 0.75)); });
  });
  if (act === "pray") telekung(c, p, F, fill, sw); else tudungExtras(c, p, F, fill, false, sw);
  if (act === "cook" && !pose0.gripB) sudip(c, p, J, fill);
  return J;
}

/** ADIK (the son, 17; never named; face never readable): t-shirt, track pants or shorts, selipar; o.helmet = open-face helmet on the head
 *  (riding) or held in the back hand ("hand"); o.weak 0..1 + o.dazed 0..1 for the found shot (head down, slow blinks).
 *  Riding: see kapcaiRider() for the seat / hands / feet pose on the kapcai. Selipar when outside (helmet head or weak > 0), else barefoot. */
export type AdikOpt = { t: number; helmet?: "head" | "hand" | "none"; weak?: number; dazed?: number; seed?: number };
export function adik(c: C2, p: Pal, x: number, y: number, H: number, fill: string, pose0: SidePose, o: AdikOpt): Joints {
  const t = o.t, sd = o.seed ?? 2, u = H, wk = clamp01(o.weak ?? 0), dz = clamp01(o.dazed ?? 0), hm = o.helmet ?? "none";
  const look: Look = { age: "teen", hairStyle: hm === "head" ? "helmet" : "short", line: cv(p, 0.95) };
  const pose: SidePose = { idle: { t, seed: sd, amount: 0.85 * (1 - 0.6 * wk) }, lean: 0.14 * wk, head: 0.32 * wk + 0.14 * dz, eye: Math.max(0.35 * dz, slowBlink(t, dz)), curlF: 0.2 + 0.2 * wk, curlB: 0.2 + 0.2 * wk };
  if (hm === "hand") pose.gripB = "fist";
  Object.assign(pose, pose0);
  const J0 = sideJoints(x, y, H, pose, look), F0 = frame(J0, look), sw = (J0.local.walking ? 0.006 : 0.002) * u * Math.sin((pose.walk ?? t) * 2 + sd);
  const top = topPoly(F0, 0.035, 0.008, sw * 0.4), BP = bodyPolys(J0, {}, 1.2);
  loc(c, F0, () => { // behind: loose track pants, tee, far short sleeve
    c.fillStyle = fill; for (const tr of [BP.trouserF, BP.trouserB]) { spoly(c, toLs(F0, tr.thigh)); c.fill(); spoly(c, toLs(F0, tr.shin)); c.fill(); }
    spoly(c, top.pts); c.fill(); const A = F0.L.AF; spoly(c, quadP(A.sh, lerp2(A.sh, A.el, 0.55), 0.031 * u, 0.028 * u)); c.fill();
  });
  const J = sideFigure(c, x, y, H, fill, look, pose), F = frame(J, look), L = J.local, out = hm === "head" || wk > 0;
  faceless(c, F, fill);
  loc(c, F, () => {
    for (const G of [L.LF, L.LB]) (out ? selipar(c, p, F, G, fill) : bareFoot(c, p, F, G));
    // track pants (near leg): side stripes, knee crease, elastic cuff gathers, drawstring
    const G = L.LB, v1 = unit(sub(G.k, G.h)), v2 = unit(sub(G.a, G.k)), n1: P2 = [-v1[1], v1[0]], n2: P2 = [-v2[1], v2[0]];
    sk(c, cv(p, 0.85), F.lw, () => { for (const o2 of [-0.003, 0.004]) { const a = add(lerp2(G.h, G.k, 0.12), n1, o2 * u), b = add(G.k, add(n1, n2, 0.5), o2 * u), e = add(lerp2(G.k, G.a, 0.86), n2, o2 * u); c.moveTo(a[0], a[1]); c.quadraticCurveTo(b[0], b[1], e[0], e[1]); } });
    sk(c, cv(p, 0.55), F.lw, () => { const k = G.k; curve(c, add(k, n1, 0.02 * u), add(k, v1, 0.01 * u), add(k, n2, -0.02 * u)); const cf = lerp2(G.k, G.a, 0.9); for (let i = -2; i <= 2; i++) seg(c, add(cf, n2, i * 0.007 * u), add(add(cf, n2, i * 0.006 * u), v2, 0.014 * u)); seg(c, add(cf, n2, 0.02 * u), add(cf, n2, -0.02 * u)); });
    // t-shirt: tint, hem, side seam, crew collar, chest print, folds; torn + dirty when weak
    c.save(); noArm(c, F); spoly(c, top.pts); c.clip(); c.fillStyle = tn(p, 0.8); c.fill();
    sk(c, cv(p, 0.85), F.lw, () => { hemLine(c, top.hem, [0, -0.009 * u]); curve(c, F.tp(-0.035, -0.03), F.tp(0.0, 0.0), F.tp(0.036, -0.028)); curve(c, F.tp(-0.03, -0.022), F.tp(0.0, 0.01), F.tp(0.034, -0.018)); });
    sk(c, cv(p, 0.45), F.lw, () => { curve(c, F.tp(-0.012, 0.06), F.tp(-0.004, 0.2), F.pp(-0.014, 0.02)); curve(c, F.tp(0.03, 0.2), F.tp(0.05, 0.26), F.pp(0.04, 0.0)); curve(c, F.tp(-0.05, 0.22), F.tp(-0.06, 0.28), F.pp(-0.07, 0.02)); });
    const pc = F.tp(0.045, 0.08), R = 0.024 * u; // print: round badge with a wheel + two bars
    sk(c, cv(p, 0.95), F.lw, () => { c.moveTo(pc[0] + R, pc[1]); c.arc(pc[0], pc[1], R, 0, TAU); c.moveTo(pc[0] + R * 0.55, pc[1]); c.arc(pc[0], pc[1], R * 0.55, 0, TAU); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; seg(c, pc, [pc[0] + Math.cos(a) * R * 0.55, pc[1] + Math.sin(a) * R * 0.55]); }
      seg(c, add(pc, [-R, R * 1.5]), add(pc, [R, R * 1.5])); seg(c, add(pc, [-R * 0.7, R * 1.85]), add(pc, [R * 0.7, R * 1.85])); });
    if (wk > 0.2) { // torn hem notches, mud hatching, leaf bits
      sk(c, cv(p, wk), F.lw, () => { const [b, m] = top.hem; for (let i = 0; i < 3; i++) { const q = lerp2(b, m, 0.25 + i * 0.25); c.moveTo(q[0] - 0.006 * u, q[1] - 0.003 * u); c.lineTo(q[0], q[1] - 0.018 * u); c.lineTo(q[0] + 0.006 * u, q[1] - 0.003 * u); }
        for (let i = 0; i < 9; i++) { const q = F.tp(-0.05 + hash(i * 3.1 + sd) * 0.1, 0.1 + hash(i * 7.3) * 0.18); seg(c, q, add(q, [0.012 * u, 0.012 * u])); } });
    }
    c.restore();
    if (wk > 0.2) { c.fillStyle = cv(p, 0.8 * wk); for (let i = 0; i < 4; i++) { const q = lerp2(G.k, G.a, 0.2 + 0.18 * i); c.beginPath(); c.ellipse(q[0] + 0.01 * u, q[1], 0.007 * u, 0.0025 * u, hash(i + sd) * 3, 0, TAU); c.fill(); } }
    // near short sleeve over the upper arm
    const A = L.AB, e = lerp2(A.sh, A.el, 0.55), va = unit(sub(A.el, A.sh)), na: P2 = [-va[1], va[0]];
    nearPiece(c, p, F, quadP(lerp2(A.sh, A.el, -0.05), e, 0.03 * u, 0.028 * u), fill, top.pts);
    sk(c, cv(p, 0.9), F.lw, () => { seg(c, add(e, na, 0.028 * u), add(e, na, -0.028 * u)); seg(c, add(lerp2(A.sh, A.el, 0.3), na, 0.02 * u), add(lerp2(A.sh, A.el, 0.42), na, -0.008 * u)); });
  });
  if (hm === "head") helmetExtras(c, p, F, fill);
  if (hm === "hand" && !pose0.gripB) helmetHeld(c, p, J, fill, t);
  return J;
}

/** KAKAK (the elder sister who shared the story, ~25; never named on screen): tudung sarung, t-shirt + kain batik; o.act "listen" (head turned to
 *  the window, near hand on the curtain edge at (x + dir*0.17H, y - 0.79H)), "phone" (calling the brother: near hand holds the phone in front of
 *  the face, screen glowing; the far arm hugs the waist), "pray" (seiza, telekung). Indoors: barefoot. */
export type KakakOpt = { t: number; act?: "stand" | "listen" | "phone" | "pray"; seed?: number };
export function kakak(c: C2, p: Pal, x: number, y: number, H: number, fill: string, pose0: SidePose, o: KakakOpt): Joints {
  const act = o.act ?? "stand", t = o.t, sd = o.seed ?? 6, u = H, d = pose0.dir ?? 1;
  const look: Look = { age: "adult", hairStyle: "tudung", fem: true, line: cv(p, 0.95) };
  const pose: SidePose = { idle: { t, seed: sd, amount: 0.8 } };
  const W = (fx: number, fy: number): P2 => [x + d * fx * u, y - fy * u];
  if (act === "listen") Object.assign(pose, { head: -0.04, look: -0.03, gripB: "open", curlB: 0.5, reachB: W(0.17, 0.79 + 0.004 * Math.sin(t * 0.9)), gripF: "fist", reachF: W(0.08, 0.7) });
  else if (act === "phone") Object.assign(pose, { gripB: "phone", torchOn: 1, head: 0.08, gripF: "relaxed", curlF: 0.5, reachF: W(0.06, 0.56) });
  else if (act === "pray") Object.assign(pose, { posture: "seiza", gripF: "pray", gripB: "pray", head: 0.24, eye: 0.55 });
  Object.assign(pose, pose0);
  const J0 = sideJoints(x, y, H, pose, look), F0 = frame(J0, look), sw = (J0.local.walking ? 0.006 : 0.003) * u * Math.sin((pose.walk ?? t * 1.1) * (J0.local.walking ? 2 : 1) + sd);
  const kain = skirtPoly(F0, 0.98), top = topPoly(F0, 0.04, 0.006, sw * 0.4);
  loc(c, F0, () => { c.fillStyle = fill; spoly(c, kain); c.fill(); spoly(c, top.pts); c.fill(); });
  const J = sideFigure(c, x, y, H, fill, look, pose), F = frame(J, look), L = J.local;
  loc(c, F, () => {
    bareFoot(c, p, F, L.LF); bareFoot(c, p, F, L.LB);
    c.save(); noArm(c, F);
    batik(c, p, kain, u, sd + 3, standing(F), 0.9);
    c.save(); spoly(c, kain); c.clip(); sk(c, cv(p, 0.8), F.lw, () => { const w0 = F.pp(0.05, -0.04); for (let i = 0; i < 2; i++) seg(c, add(w0, [-i * 0.014 * u, 0]), add(w0, [-0.03 * u - i * 0.014 * u, 0.05 * u])); }); c.restore();
    c.save(); spoly(c, top.pts); c.clip(); c.fillStyle = tn(p, 0.6); c.fill();
    sk(c, cv(p, 0.85), F.lw, () => { hemLine(c, top.hem, [0, -0.008 * u]); });
    sk(c, cv(p, 0.45), F.lw, () => { curve(c, F.tp(-0.012, 0.06), F.tp(-0.004, 0.2), F.pp(-0.014, 0.02)); curve(c, F.tp(0.04, 0.22), F.tp(0.05, 0.27), F.pp(0.05, 0.0)); for (let i = 0; i < 3; i++) seg(c, F.tp(0.0 + i * 0.02, 0.24), F.tp(0.01 + i * 0.02, 0.28)); });
    c.restore(); c.restore();
    // near long sleeve: cuff band + rolled-up folds, watch
    const A = L.AB, v = unit(sub(A.ha, A.el)), n: P2 = [-v[1], v[0]], cf = lerp2(A.el, A.ha, 0.9);
    sk(c, cv(p, 0.85), F.lw, () => { seg(c, add(cf, n, 0.016 * u), add(cf, n, -0.016 * u)); for (let i = 0; i < 2; i++) { const q = lerp2(A.el, A.ha, 0.35 + i * 0.2); seg(c, add(q, n, 0.016 * u), add(add(q, n, -0.012 * u), v, 0.012 * u)); } seg(c, lerp2(A.sh, A.el, 0.3), lerp2(A.sh, A.el, 0.75)); });
  });
  if (act === "pray") telekung(c, p, F, fill, sw); else tudungExtras(c, p, F, fill, true, sw);
  return J;
}

/** AYAH / JIRAN (father + neighbours searching): seed varies kopiah/peci/cap/bare head, t-shirt or baju Melayu or kemeja, kain pelikat or trousers,
 *  towel on the shoulder, belly; selipar; o.torch = torch in the front hand (lens: J.lens; use torchConeOf). */
export type OrangOpt = { t: number; seed: number; torch?: boolean; role?: "ayah" | "jiran" };
export function orang(c: C2, p: Pal, x: number, y: number, H: number, fill: string, pose0: SidePose, o: OrangOpt): Joints {
  const t = o.t, sd = o.seed, u = H, ayah = o.role === "ayah", r = (k: number) => hash(sd * 13.7 + k * 3.31);
  const hs = ayah ? "kopiah" : (["kopiah", "peci", "cap", "short", "balding"] as const)[Math.floor(r(1) * 5)];
  const topK = ayah ? "kemeja" : (["tshirt", "melayu", "kemeja"] as const)[Math.floor(r(2) * 3)], bot = ayah ? "pelikat" : r(3) < 0.5 ? "pelikat" : "trouser";
  const towel = !ayah && r(4) < 0.35, belly = r(5) * 0.012;
  const look: Look = { age: "adult", hairStyle: hs, belly, thin: !belly && r(6) < 0.4, line: cv(p, 0.95) };
  const pose: SidePose = { idle: { t, seed: sd, amount: 0.85 } };
  if (o.torch) Object.assign(pose, { torch: "F", torchOn: 1, reachF: torchFwd(x, y, H, pose0, t, sd) });
  Object.assign(pose, pose0);
  const J0 = sideJoints(x, y, H, pose, look), F0 = frame(J0, look), sw = (J0.local.walking ? 0.006 : 0.002) * u * Math.sin((pose.walk ?? t) * 2 + sd);
  const len = topK === "melayu" ? 0.17 : topK === "kemeja" ? 0.06 : 0.04, top = topPoly(F0, len, topK === "melayu" ? 0.02 : 0.008, sw * 0.5);
  const kain = bot === "pelikat" ? skirtPoly(F0, 0.95) : null, BP = bodyPolys(J0, look, 1.15);
  loc(c, F0, () => {
    c.fillStyle = fill; if (kain) { spoly(c, kain); c.fill(); } else for (const tr of [BP.trouserF, BP.trouserB]) { spoly(c, toLs(F0, tr.thigh)); c.fill(); spoly(c, toLs(F0, tr.shin)); c.fill(); }
    spoly(c, top.pts); c.fill(); if (topK !== "melayu") { const A = F0.L.AF; spoly(c, quadP(A.sh, lerp2(A.sh, A.el, 0.55), 0.031 * u, 0.028 * u)); c.fill(); }
  });
  const J = sideFigure(c, x, y, H, fill, look, pose), F = frame(J, look), L = J.local;
  loc(c, F, () => {
    selipar(c, p, F, L.LF, fill); selipar(c, p, F, L.LB, fill);
    c.save(); noArm(c, F);
    if (kain) { pelikat(c, p, kain, u, sd); sk(c, cv(p, 0.9), F.lw * 1.2, () => { seg(c, F.pp(-0.09, -0.045), F.pp(0.08, -0.05)); seg(c, F.pp(-0.09, -0.03), F.pp(0.08, -0.035)); }); } // rolled waist (gulung)
    else { const G = L.LB, v1 = unit(sub(G.k, G.h)), n1: P2 = [-v1[1], v1[0]]; sk(c, cv(p, 0.6), F.lw, () => { seg(c, lerp2(G.h, G.k, 0.15), G.k); seg(c, G.k, lerp2(G.k, G.a, 0.88)); const cf = lerp2(G.k, G.a, 0.86); seg(c, add(cf, n1, 0.024 * u), add(cf, n1, -0.024 * u)); seg(c, F.pp(0.03, -0.02), F.pp(0.06, 0.06)); }); }
    c.save(); spoly(c, top.pts); c.clip(); c.fillStyle = tn(p, topK === "melayu" ? 1.4 : 0.8); c.fill();
    sk(c, cv(p, 0.85), F.lw, () => { hemLine(c, top.hem, [0, -0.008 * u]); });
    sk(c, cv(p, 0.5), F.lw, () => { curve(c, F.tp(-0.012, 0.06), F.tp(-0.004, 0.2), F.pp(-0.014, 0.02)); curve(c, F.tp(0.035, 0.2), F.tp(0.05, 0.26), F.pp(0.045, 0.0)); });
    if (topK === "melayu") { sk(c, cv(p, 0.85), F.lw, () => { seg(c, F.tp(0.055, -0.03), F.tp(0.07, 0.12)); c.rect(...F.pp(0.0, 0.06), 0.04 * u, 0.035 * u); }); c.fillStyle = cv(p, 1); for (let i = 0; i < 3; i++) { const q = F.tp(0.058 + i * 0.004, 0.0 + i * 0.04); c.beginPath(); c.arc(q[0], q[1], 0.0035 * u, 0, TAU); c.fill(); } }
    else if (topK === "kemeja") { sk(c, cv(p, 0.85), F.lw, () => { seg(c, F.tp(0.06, -0.02), F.tp(0.075, 0.2)); curve(c, F.tp(-0.03, -0.04), F.tp(0.02, -0.01), F.tp(0.06, -0.02)); c.moveTo(...F.tp(0.02, -0.03)); c.lineTo(...F.tp(0.045, 0.02)); c.lineTo(...F.tp(0.06, -0.015)); const q = F.tp(0.02, 0.06); c.rect(q[0], q[1], 0.03 * u, 0.034 * u); }); }
    else sk(c, cv(p, 0.85), F.lw, () => { curve(c, F.tp(-0.035, -0.03), F.tp(0.0, 0.0), F.tp(0.036, -0.028)); for (let i = 0; i < 2; i++) seg(c, F.tp(-0.06, 0.09 + i * 0.02), F.tp(0.07, 0.09 + i * 0.02)); });
    c.restore(); c.restore();
    const A = L.AB, va = unit(sub(A.el, A.sh)), na: P2 = [-va[1], va[0]];
    if (topK !== "melayu") { const e = lerp2(A.sh, A.el, 0.55); nearPiece(c, p, F, quadP(lerp2(A.sh, A.el, -0.05), e, 0.03 * u, 0.028 * u), fill, top.pts); sk(c, cv(p, 0.9), F.lw, () => seg(c, add(e, na, 0.028 * u), add(e, na, -0.028 * u))); }
    else { const v = unit(sub(A.ha, A.el)), n: P2 = [-v[1], v[0]], cf = lerp2(A.el, A.ha, 0.86); nearPiece(c, p, F, quadP(cf, lerp2(A.el, A.ha, 0.97), 0.019 * u, 0.022 * u), fill, top.pts); sk(c, cv(p, 0.85), F.lw, () => { seg(c, add(cf, n, 0.019 * u), add(cf, n, -0.019 * u)); seg(c, lerp2(A.sh, A.el, 0.3), lerp2(A.sh, A.el, 0.8)); }); }
    if (towel) { // good-morning towel over the near shoulder, striped, fringed ends
      const s0 = F.tp(-0.05, -0.03), s1 = F.tp(0.05, -0.03), bk = F.tp(-0.07 + sw / u, 0.2), fr2 = F.tp(0.07 + sw / u, 0.16);
      c.fillStyle = fill; poly(c, [s0, s1, add(fr2, [0.012 * u, 0]), add(fr2, [-0.03 * u, 0.004 * u]), F.tp(0.0, 0.02), add(bk, [0.03 * u, 0]), add(bk, [-0.012 * u, 0])]); c.fill(); c.fillStyle = tn(p, 2); c.fill();
      sk(c, cv(p, 0.9), F.lw, () => { for (const q of [bk, fr2]) { for (let i = 0; i < 2; i++) seg(c, add(q, [-0.012 * u, -0.015 * u - i * 0.008 * u]), add(q, [0.012 * u, -0.015 * u - i * 0.008 * u])); for (let i = 0; i < 5; i++) seg(c, add(q, [-0.01 * u + i * 0.005 * u, 0]), add(q, [-0.01 * u + i * 0.005 * u, 0.008 * u])); } });
    }
  });
  if (hs === "cap") capBadge(c, p, F, false);
  if (r(7) < 0.4 && hs !== "cap") beard(c, p, F, fill, r(8));
  return J;
}

/** USTAZ (the neighbour who searched with them): jubah + kopiah or serban (seed), short beard, tasbih; o.act "azan" (hands at the ears via grip "ear",
 *  head up, jaw open; tasbih wrapped on the wrist), "point" (torch in the near hand aimed forward at shoulder height, the far hand pointing),
 *  "stand" (tasbih hanging from the near fingers; o.torch puts a torch in the far hand), "pray" (seiza). */
export type UstazOpt = { t: number; act?: "stand" | "azan" | "point" | "pray"; seed?: number; torch?: boolean };
export function ustaz(c: C2, p: Pal, x: number, y: number, H: number, fill: string, pose0: SidePose, o: UstazOpt): Joints {
  const act = o.act ?? "stand", t = o.t, sd = o.seed ?? 8, u = H, d = pose0.dir ?? 1, turban = hash(sd * 5.3) < 0.5;
  const look: Look = { age: "adult", hairStyle: "kopiah", thin: true, line: cv(p, 0.95) };
  const pose: SidePose = { idle: { t, seed: sd, amount: 0.75 } };
  const W = (fx: number, fy: number): P2 => [x + d * fx * u, y - fy * u];
  if (act === "azan") Object.assign(pose, { gripF: "ear", gripB: "ear", head: -0.2, jaw: 0.55 + 0.1 * Math.sin(t * 2.1), eye: 0.5, idle: { t, seed: sd, amount: 0.3 } });
  else if (act === "pray") Object.assign(pose, { posture: "seiza", gripF: "pray", gripB: "pray", head: 0.22, eye: 0.6 });
  else if (act === "point") Object.assign(pose, { torch: "B", torchOn: 1, reachB: W(0.33, 0.76 + 0.008 * Math.sin(t * 0.8)), gripF: "point", reachF: W(0.3, 0.82), head: -0.02, lean: 0.05 });
  else { Object.assign(pose, { gripB: "relaxed", curlB: 0.6 }); if (o.torch) Object.assign(pose, { torch: "F", torchOn: 1, reachF: torchFwd(x, y, H, pose0, t, sd) }); }
  Object.assign(pose, pose0);
  const J0 = sideJoints(x, y, H, pose, look), F0 = frame(J0, look), sw = (J0.local.walking ? 0.008 : 0.003) * u * Math.sin((pose.walk ?? t * 1.1) * (J0.local.walking ? 2 : 1) + sd);
  const skirt = skirtPoly(F0, 0.94), top = topPoly(F0, 0.12, 0.03, sw * 0.5);
  loc(c, F0, () => { c.fillStyle = fill; spoly(c, skirt); c.fill(); spoly(c, top.pts); c.fill(); const A = F0.L.AF; tube(c, lerp2(A.el, A.ha, 0.8), lerp2(A.el, A.ha, 0.96), 0.018 * u, 0.026 * u); });
  const J = sideFigure(c, x, y, H, fill, look, pose), F = frame(J, look), L = J.local;
  loc(c, F, () => {
    if (act === "pray") { bareFoot(c, p, F, L.LF); bareFoot(c, p, F, L.LB); } else { selipar(c, p, F, L.LF, fill); selipar(c, p, F, L.LB, fill); }
    c.save(); noArm(c, F);
    const jb = skirt.concat(top.pts); c.fillStyle = tn(p, 1.1); spoly(c, skirt); c.save(); c.clip(); spoly(c, top.pts); c.rect(-1e5, -1e5, 2e5, 2e5); c.clip("evenodd"); c.fillRect(-1e5, -1e5, 2e5, 2e5); c.restore(); spoly(c, top.pts); c.fill();
    sk(c, cv(p, 0.9), F.lw, () => { const ys = Math.max(...skirt.map((q) => q[1])), xs = skirt.map((q) => q[0]); if (standing(F)) { seg(c, [Math.min(...xs) + 0.01 * u, ys - 0.012 * u], [Math.max(...xs) - 0.01 * u, ys - 0.012 * u]); seg(c, [Math.min(...xs) + 0.01 * u, ys - 0.02 * u], [Math.max(...xs) - 0.01 * u, ys - 0.02 * u]); }
      seg(c, F.tp(0.058, -0.03), F.tp(0.072, 0.15)); }); // hem stitch, front placket
    c.fillStyle = cv(p, 1); for (let i = 0; i < 4; i++) { const q = F.tp(0.062 + i * 0.003, -0.005 + i * 0.04); c.beginPath(); c.arc(q[0], q[1], 0.0033 * u, 0, TAU); c.fill(); }
    c.save(); spoly(c, skirt); c.clip(); sk(c, cv(p, 0.5), F.lw, () => { // long vertical folds + side pocket slit
      const hy = Math.max(...skirt.map((q) => q[1])); for (let i = 0; i < 4; i++) { const a = F.pp(-0.06 + i * 0.04, 0.04), b: P2 = [a[0] + (i - 1.5) * 0.012 * u + sw, hy - 0.025 * u]; curve(c, a, add(lerp2(a, b, 0.5), [0.006 * u * (i % 2 ? 1 : -1), 0]), b); }
      seg(c, F.pp(0.0, -0.01), F.pp(0.004, 0.08)); }); c.restore();
    void jb; c.restore();
    const A = L.AB, v = unit(sub(A.ha, A.el)), n: P2 = [-v[1], v[0]], cf = lerp2(A.el, A.ha, 0.8);
    nearPiece(c, p, F, quadP(cf, lerp2(A.el, A.ha, 0.96), 0.02 * u, 0.027 * u), fill, top.pts);
    sk(c, cv(p, 0.85), F.lw, () => { const e = lerp2(A.el, A.ha, 0.96); seg(c, add(e, n, 0.026 * u), add(e, n, -0.026 * u)); seg(c, lerp2(A.sh, A.el, 0.25), lerp2(A.sh, A.el, 0.8)); curve(c, add(A.el, n, 0.016 * u), add(A.el, v, 0.006 * u), add(cf, n, -0.012 * u)); });
  });
  if (turban) serban(c, p, F, fill, 0.04 * Math.sin(t * 1.2 + sd)); else capBadge(c, p, F, false);
  beard(c, p, F, fill, 0.3 + 0.5 * hash(sd));
  if (act === "stand" && !pose0.gripB) tasbih(c, p, J, fill, t, false);
  else if (act === "point") tasbih(c, p, J, fill, t, true);
  return J;
}

/** PIHAK BERKUASA (police / civil defence searchers, day 2-10): uniform (pocket flaps, epaulettes, badge, name tag, belt with pouches), cap,
 *  radio on the chest with a coiled lead, boots; seed % 3 === 2 -> reflective vest (APM/bomba-style volunteer); o.torch = torch in the front hand. */
export type PolisOpt = { t: number; seed: number; torch?: boolean };
export function polis(c: C2, p: Pal, x: number, y: number, H: number, fill: string, pose0: SidePose, o: PolisOpt): Joints {
  const t = o.t, sd = o.seed, u = H, vest = sd % 3 === 2;
  const look: Look = { age: "adult", hairStyle: "cap", line: cv(p, 0.95), belly: hash(sd * 2.1) * 0.008 };
  const pose: SidePose = { idle: { t, seed: sd, amount: 0.7 } };
  if (o.torch) Object.assign(pose, { torch: "F", torchOn: 1, reachF: torchFwd(x, y, H, pose0, t, sd) });
  Object.assign(pose, pose0);
  const J0 = sideJoints(x, y, H, pose, look), F0 = frame(J0, look), top = topPoly(F0, 0.03, 0.006), BP = bodyPolys(J0, look, 1.12);
  loc(c, F0, () => { c.fillStyle = fill; for (const tr of [BP.trouserF, BP.trouserB]) { spoly(c, toLs(F0, tr.thigh)); c.fill(); spoly(c, toLs(F0, tr.shin)); c.fill(); } spoly(c, top.pts); c.fill();
    const hp = F0.pp(-0.09, -0.03); c.beginPath(); c.roundRect(hp[0] - 0.02 * u, hp[1] - 0.005 * u, 0.034 * u, 0.06 * u, 0.006 * u); c.fill(); }); // holster / pouch on the back hip
  const J = sideFigure(c, x, y, H, fill, look, pose), F = frame(J, look), L = J.local;
  loc(c, F, () => {
    boot(c, p, F, L.LF, fill); boot(c, p, F, L.LB, fill);
    const G = L.LB; sk(c, cv(p, 0.6), F.lw, () => { seg(c, lerp2(G.h, G.k, 0.15), G.k); seg(c, G.k, lerp2(G.k, G.a, 0.6)); seg(c, F.pp(0.03, -0.02), F.pp(0.055, 0.05)); }); // crease, pocket
    c.save(); noArm(c, F);
    c.save(); spoly(c, top.pts); c.clip(); c.fillStyle = tn(p, 0.6); c.fill();
    sk(c, cv(p, 0.85), F.lw, () => { seg(c, F.tp(0.06, -0.025), F.tp(0.074, 0.2)); curve(c, F.tp(-0.035, -0.04), F.tp(0.02, -0.012), F.tp(0.062, -0.025)); const q = F.tp(0.012, 0.05); c.rect(q[0], q[1], 0.038 * u, 0.042 * u); seg(c, add(q, [0, 0.012 * u]), add(q, [0.038 * u, 0.012 * u])); });
    c.fillStyle = cv(p, 1.1); const bq = F.tp(0.03, 0.02); c.beginPath(); c.moveTo(bq[0], bq[1] - 0.008 * u); c.lineTo(bq[0] + 0.007 * u, bq[1]); c.lineTo(bq[0], bq[1] + 0.01 * u); c.lineTo(bq[0] - 0.007 * u, bq[1]); c.closePath(); c.fill(); // badge
    const nt = F.tp(0.012, 0.11); c.fillRect(nt[0], nt[1], 0.034 * u, 0.008 * u); // name tag
    if (vest) { c.fillStyle = refl(p); for (const yy of [0.12, 0.2]) { poly(c, [F.tp(-0.08, yy), F.tp(0.085, yy), F.tp(0.085, yy + 0.018), F.tp(-0.08, yy + 0.018)]); c.fill(); }
      sk(c, cv(p, 0.8), F.lw, () => { seg(c, F.tp(-0.03, -0.03), F.tp(-0.045, 0.25)); seg(c, F.tp(0.04, -0.03), F.tp(0.05, 0.25)); }); }
    c.restore();
    sk(c, cv(p, 1), F.lw * 1.2, () => { seg(c, F.pp(-0.088, -0.04), F.pp(0.08, -0.045)); seg(c, F.pp(-0.088, -0.022), F.pp(0.08, -0.027)); }); // belt
    const bk = F.pp(0.07, -0.034); c.fillStyle = cv(p, 1.1); c.fillRect(bk[0] - 0.008 * u, bk[1] - 0.008 * u, 0.012 * u, 0.016 * u);
    c.restore();
    // radio on the chest strap: box, antenna, coiled lead to the shoulder
    const rd = F.tp(0.07, 0.03); c.fillStyle = fill; c.beginPath(); c.roundRect(rd[0] - 0.012 * u, rd[1] - 0.02 * u, 0.026 * u, 0.042 * u, 0.004 * u); c.fill();
    c.lineWidth = Math.max(1, 0.004 * u); c.strokeStyle = fill; c.beginPath(); c.moveTo(rd[0] + 0.006 * u, rd[1] - 0.02 * u); c.lineTo(rd[0] + 0.008 * u, rd[1] - 0.05 * u); c.stroke();
    sk(c, cv(p, 0.9), F.lw, () => { c.rect(rd[0] - 0.008 * u, rd[1] - 0.012 * u, 0.017 * u, 0.012 * u); for (let i = 0; i < 3; i++) seg(c, [rd[0] - 0.007 * u, rd[1] + 0.006 * u + i * 0.004 * u], [rd[0] + 0.008 * u, rd[1] + 0.006 * u + i * 0.004 * u]); });
    sk(c, cv(p, 0.7), F.lw * 0.8, () => { const a = add(rd, [-0.012 * u, 0.01 * u]), b = F.tp(-0.01, -0.025); for (let i = 0; i <= 10; i++) { const q = lerp2(a, b, i / 10), q2 = add(q, [Math.sin(i * 2.4) * 0.004 * u, 0]); i ? c.lineTo(q2[0], q2[1]) : c.moveTo(q2[0], q2[1]); } });
    // near short sleeve + epaulette
    const A = L.AB, e = lerp2(A.sh, A.el, 0.55), va = unit(sub(A.el, A.sh)), na: P2 = [-va[1], va[0]];
    nearPiece(c, p, F, quadP(lerp2(A.sh, A.el, -0.05), e, 0.03 * u, 0.028 * u), fill, top.pts);
    sk(c, cv(p, 0.9), F.lw, () => { seg(c, add(e, na, 0.028 * u), add(e, na, -0.028 * u)); const s0 = add(A.sh, [-0.02 * u, -0.022 * u]), s1 = add(A.sh, [0.012 * u, -0.024 * u]); seg(c, s0, s1); seg(c, add(s0, [0, 0.008 * u]), add(s1, [0, 0.008 * u])); });
  });
  capBadge(c, p, F, true);
  return J;
}

// ================================================================ KAPCAI
/** KAPCAI (underbone motorbike, e.g. a 110 cc kapcai): side view facing o.dir; (x, y) = ground under the rear wheel axle; L = wheelbase px
 *  (real 1.25 m: for an adult H px, L ≈ 0.75 H). o.headlight / o.tail 0..1 glow, o.spin = wheel rotation (rad), o.lean (rad) = tilt toward the
 *  viewer (squashes the height), o.kick = on the side stand. Always: key in the ignition with a swinging tag, blank number plate. */
export type KapcaiOpt = { t: number; dir?: 1 | -1; headlight?: number; tail?: number; spin?: number; lean?: number; kick?: boolean; basket?: boolean };
/** rider pose on the kapcai (seat, feet on the floorboard, both hands on the near grip): pass as { ...pose, posture: "chair", sit, lean, reachF, reachB }
 *  and draw the person at (x, y) returned here; H = rider height. Draw the bike first, then the rider. */
export function kapcaiRider(x: number, y: number, L: number, H: number, dir: 1 | -1 = 1, lean = 0) {
  const ky = Math.cos(lean), seat = 0.632 * L * ky, sit = 0.235 * H, fy = y - (seat - sit), grip: P2 = [x + dir * 0.7 * L, y - 0.855 * L * ky];
  return { x: x + dir * 0.3 * L, y: fy, sit, lean: 0.2, reachF: [grip[0] + dir * 0.012 * L, grip[1] - 0.004 * L] as P2, reachB: grip, gripF: "fist" as const, gripB: "fist" as const };
}
export function kapcai(c: C2, p: Pal, x: number, y: number, L: number, fill: string, o: KapcaiOpt): void {
  const d = o.dir ?? 1, R = 0.235, sp = o.spin ?? 0, ln = o.lean ?? 0, t = o.t, hl = clamp01(o.headlight ?? 0), tl = clamp01(o.tail ?? 0);
  const [col, al] = solid(fill), lw = Math.max(0.8 / L, 0.0032), P = (px: number, ph: number): P2 => [px, -ph];
  c.save(); c.translate(x, y); c.scale(d * L, L * Math.cos(ln)); if (al < 1) c.globalAlpha *= al;
  c.fillStyle = col; c.strokeStyle = col; c.lineCap = "round"; c.lineJoin = "round";
  const carve = (a: number, f: () => void, w = lw) => sk(c, cv(p, a), w, f);
  const fillP = (pts: [number, number][], smooth = true) => { const q = pts.map(([a, b]) => P(a, b)); if (smooth) spoly(c, q); else poly(c, q); c.fillStyle = col; c.fill(); };
  // far mirror + far grip (behind)
  c.lineWidth = 0.012; c.beginPath(); c.moveTo(0.81, -0.875); c.lineTo(0.79, -1.01); c.stroke(); c.beginPath(); c.ellipse(0.785, -1.04, 0.034, 0.021, -0.2, 0, TAU); c.fill();
  // stands
  if (o.kick) { c.lineWidth = 0.022; c.beginPath(); c.moveTo(0.42, -0.17); c.lineTo(0.27, -0.012); c.stroke(); c.beginPath(); c.ellipse(0.265, -0.008, 0.022, 0.008, 0, 0, TAU); c.fill(); }
  else { c.lineWidth = 0.018; c.beginPath(); c.moveTo(0.42, -0.17); c.lineTo(0.23, -0.2); c.stroke(); }
  c.lineWidth = 0.02; c.beginPath(); c.moveTo(0.36, -0.15); c.lineTo(0.28, -0.16); c.stroke(); // centre stand folded
  // wheels
  const wheel = (cx: number, front: boolean) => {
    const cy = -R; c.fillStyle = col;
    c.beginPath(); c.arc(cx, cy, R, 0, TAU); c.arc(cx, cy, R - 0.052, 0, TAU, true); c.fill("evenodd");
    c.beginPath(); c.arc(cx, cy, R - 0.057, 0, TAU); c.arc(cx, cy, R - 0.071, 0, TAU, true); c.fill("evenodd");
    c.beginPath(); for (let i = 0; i < 36; i++) { const a = sp + (i / 36) * TAU, off = (i % 2 ? 1 : -1) * 0.55, hr = front ? 0.03 : 0.036; c.moveTo(cx + Math.cos(a + off) * hr, cy + Math.sin(a + off) * hr); c.lineTo(cx + Math.cos(a) * (R - 0.066), cy + Math.sin(a) * (R - 0.066)); }
    c.lineWidth = 0.0032; c.strokeStyle = col; c.stroke();
    c.beginPath(); c.arc(cx, cy, front ? 0.05 : 0.064, 0, TAU); c.fill();
    carve(0.55, () => { c.moveTo(cx + R - 0.026, cy); c.arc(cx, cy, R - 0.026, 0, TAU); });
    carve(0.75, () => { c.moveTo(cx + R - 0.064, cy); c.arc(cx, cy, R - 0.064, 0, TAU); c.moveTo(cx + (front ? 0.036 : 0.046), cy); c.arc(cx, cy, front ? 0.036 : 0.046, 0, TAU); });
    carve(0.6, () => { for (let i = 0; i < 44; i++) { const a = sp + (i / 44) * TAU; c.moveTo(cx + Math.cos(a) * (R - 0.004), cy + Math.sin(a) * (R - 0.004)); c.lineTo(cx + Math.cos(a + 0.03) * (R - 0.016), cy + Math.sin(a + 0.03) * (R - 0.016)); } });
    c.fillStyle = cv(p, 0.9); for (let i = 0; i < 5; i++) { const a = sp + (i / 5) * TAU; c.beginPath(); c.arc(cx + Math.cos(a) * 0.022, cy + Math.sin(a) * 0.022, 0.0045, 0, TAU); c.fill(); }
    const va = sp + 1.1; c.fillStyle = col; c.beginPath(); c.arc(cx + Math.cos(va) * (R - 0.06), cy + Math.sin(va) * (R - 0.06), 0.008, 0, TAU); c.fill(); // valve
  };
  wheel(0, false); wheel(1, true);
  // rear inner mudguard + swingarm/chain case + rear shock
  c.lineWidth = 0.022; c.beginPath(); c.arc(0, -R, R + 0.02, -2.75, -1.25); c.stroke();
  fillP([[0.41, 0.3], [0.38, 0.22], [0.0, 0.2], [-0.04, 0.24], [0.0, 0.28], [0.3, 0.3]]);
  carve(0.7, () => { c.moveTo(0.36, -0.285); c.lineTo(0.02, -0.265); c.moveTo(0.36, -0.235); c.lineTo(0.02, -0.215); });
  c.fillStyle = cv(p, 0.9); for (const bx of [0.08, 0.2, 0.32]) { c.beginPath(); c.arc(bx, -0.25, 0.006, 0, TAU); c.fill(); }
  c.fillStyle = col; c.lineWidth = 0.012; c.beginPath(); c.moveTo(0.03, -0.27); c.lineTo(0.1, -0.53); c.stroke();
  c.lineWidth = 0.008; c.beginPath(); for (let i = 0; i <= 12; i++) { const f = i / 12, px = 0.04 + 0.055 * f + (i % 2 ? 0.014 : -0.014), py = -0.31 - 0.18 * f; i ? c.lineTo(px, py) : c.moveTo(px, py); } c.stroke(); // spring
  // engine
  c.fillStyle = col; c.beginPath(); c.arc(0.42, -0.25, 0.1, 0, TAU); c.fill();
  fillP([[0.46, 0.33], [0.7, 0.32], [0.72, 0.26], [0.7, 0.19], [0.46, 0.17]], false);
  carve(0.75, () => { for (let i = 0; i < 6; i++) { const ex = 0.56 + i * 0.024; c.moveTo(ex, -0.31); c.lineTo(ex, -0.2); } c.moveTo(0.42 + 0.066, -0.25); c.ellipse(0.42, -0.25, 0.066, 0.056, 0, 0, TAU); });
  c.fillStyle = cv(p, 0.9); for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + 0.4; c.beginPath(); c.arc(0.42 + Math.cos(a) * 0.08, -0.25 + Math.sin(a) * 0.075, 0.005, 0, TAU); c.fill(); }
  c.fillStyle = col; c.lineWidth = 0.014; c.beginPath(); c.moveTo(0.34, -0.31); c.lineTo(0.22, -0.23); c.stroke(); c.lineWidth = 0.02; c.beginPath(); c.moveTo(0.23, -0.235); c.lineTo(0.2, -0.205); c.stroke(); // kick starter
  c.lineWidth = 0.012; c.beginPath(); c.moveTo(0.48, -0.2); c.lineTo(0.58, -0.24); c.stroke(); c.lineWidth = 0.018; c.beginPath(); c.moveTo(0.42, -0.19); c.lineTo(0.5, -0.19); c.stroke(); // gear pedal, footrest
  c.lineWidth = 0.016; c.beginPath(); c.moveTo(0.06, -0.27); c.lineTo(0.12, -0.27); c.stroke(); // pillion peg
  // exhaust pipe + muffler with heat shield
  c.lineWidth = 0.03; c.beginPath(); c.moveTo(0.7, -0.22); c.quadraticCurveTo(0.66, -0.1, 0.5, -0.1); c.lineTo(0.3, -0.12); c.stroke();
  fillP([[0.32, 0.105], [0.3, 0.17], [-0.12, 0.3], [-0.16, 0.27], [-0.14, 0.23]]);
  carve(0.7, () => { c.moveTo(0.26, -0.15); c.lineTo(-0.1, -0.27); for (let i = 0; i < 6; i++) { const f = i / 6, ex = 0.2 - 0.26 * f, ey = -0.14 - 0.08 * f; c.moveTo(ex, ey); c.lineTo(ex - 0.02, ey - 0.006); } c.moveTo(-0.13, -0.29); c.lineTo(-0.15, -0.24); });
  // rear body / tail, grab rail, seat (seat top ≈ 0.63 L = 0.78 m)
  fillP([[-0.33, 0.56], [-0.29, 0.6], [-0.1, 0.585], [0.2, 0.57], [0.56, 0.55], [0.62, 0.51], [0.6, 0.43], [0.5, 0.38], [0.3, 0.4], [0.1, 0.45], [-0.12, 0.5], [-0.25, 0.52]]);
  c.lineWidth = 0.014; c.beginPath(); c.moveTo(-0.22, -0.625); c.quadraticCurveTo(-0.05, -0.65, 0.08, -0.627); c.stroke();
  fillP([[-0.19, 0.59], [-0.12, 0.638], [0.1, 0.636], [0.36, 0.63], [0.56, 0.62], [0.62, 0.578], [0.58, 0.552], [0.2, 0.57], [-0.1, 0.58]]);
  // rear mudguard + blank number plate + indicators
  c.lineWidth = 0.02; c.beginPath(); c.moveTo(-0.22, -0.5); c.lineTo(-0.3, -0.41); c.stroke();
  fillP([[-0.39, 0.455], [-0.22, 0.45], [-0.215, 0.37], [-0.385, 0.375]], false);
  carve(0.95, () => { c.rect(-0.375, -0.44, 0.145, 0.056); });
  c.fillStyle = cv(p, 0.8); for (const bx of [-0.36, -0.245]) { c.beginPath(); c.arc(bx, -0.443, 0.004, 0, TAU); c.fill(); }
  c.fillStyle = col; c.lineWidth = 0.008; c.beginPath(); c.moveTo(-0.25, -0.515); c.lineTo(-0.29, -0.5); c.stroke(); c.beginPath(); c.ellipse(-0.3, -0.498, 0.018, 0.011, 0, 0, TAU); c.fill();
  // floorboard + broad legshield + front fork + fender + handlebar cowl (handlebar ≈ 0.86 L = 1.07 m)
  fillP([[0.56, 0.54], [0.6, 0.44], [0.6, 0.37], [0.64, 0.33], [0.76, 0.33], [0.8, 0.37], [0.76, 0.4], [0.66, 0.4], [0.65, 0.48], [0.63, 0.54]]);
  c.lineWidth = 0.03; c.beginPath(); c.moveTo(0.86, -0.74); c.lineTo(0.985, -0.3); c.stroke(); c.lineWidth = 0.042; c.beginPath(); c.moveTo(0.95, -0.5); c.lineTo(1.0, -0.235); c.stroke();
  c.lineWidth = 0.026; c.beginPath(); c.arc(1, -R, R + 0.03, -2.85, -0.45); c.stroke();
  fillP([[0.64, 0.38], [0.7, 0.33], [0.8, 0.31], [0.86, 0.4], [0.9, 0.58], [0.9, 0.74], [0.86, 0.8], [0.78, 0.8], [0.72, 0.74], [0.7, 0.56], [0.66, 0.44]]);
  fillP([[0.74, 0.82], [0.8, 0.88], [0.93, 0.885], [1.0, 0.84], [1.02, 0.78], [0.97, 0.74], [0.86, 0.745], [0.78, 0.77]]);
  c.lineWidth = 0.022; c.beginPath(); c.moveTo(0.8, -0.85); c.lineTo(0.68, -0.86); c.stroke(); // near grip
  c.lineWidth = 0.007; c.beginPath(); c.moveTo(0.79, -0.875); c.lineTo(0.67, -0.885); c.stroke(); // brake lever
  c.lineWidth = 0.012; c.beginPath(); c.moveTo(0.8, -0.875); c.lineTo(0.77, -1.0); c.stroke(); c.beginPath(); c.ellipse(0.762, -1.03, 0.036, 0.022, -0.15, 0, TAU); c.fill(); // near mirror
  c.beginPath(); c.ellipse(0.96, -0.755, 0.02, 0.012, 0, 0, TAU); c.fill(); // front indicator
  // carving: body seams, stripe decal, seat stitch, floor ribs, legshield edge, cowl seam, speedo, fork boot, grip ribs, mirror glass
  carve(0.85, () => { c.moveTo(-0.31, -0.56); c.quadraticCurveTo(0.1, -0.548, 0.6, -0.53); c.moveTo(-0.1, -0.48); c.quadraticCurveTo(0.2, -0.465, 0.56, -0.43); c.moveTo(-0.08, -0.51); c.quadraticCurveTo(0.22, -0.495, 0.58, -0.47); });
  carve(0.6, () => { c.moveTo(-0.14, -0.626); c.quadraticCurveTo(0.2, -0.63, 0.56, -0.612); c.moveTo(0.3, -0.56); c.lineTo(0.3, -0.42); c.moveTo(0.14, -0.565); c.lineTo(0.12, -0.46); });
  carve(0.6, () => { for (let i = 0; i < 6; i++) { const fx = 0.64 + i * 0.022; c.moveTo(fx, -0.335); c.lineTo(fx + 0.004, -0.39); } });
  carve(0.85, () => { c.moveTo(0.81, -0.33); c.quadraticCurveTo(0.89, -0.56, 0.88, -0.78); c.moveTo(0.72, -0.72); c.quadraticCurveTo(0.7, -0.52, 0.67, -0.42); c.moveTo(0.79, -0.775); c.quadraticCurveTo(0.9, -0.74, 0.99, -0.76); c.moveTo(0.82, -0.87); c.quadraticCurveTo(0.9, -0.92, 0.97, -0.87); });
  carve(0.6, () => { for (let i = 0; i < 4; i++) { const f = 0.42 + i * 0.03, fx = 0.86 + ((0.74 - f) / 0.44) * 0.125; c.moveTo(fx - 0.02, -f); c.lineTo(fx + 0.022, -f + 0.006); } for (let i = 0; i < 4; i++) { const gx = 0.7 + i * 0.022; c.moveTo(gx, -0.843); c.lineTo(gx, -0.869); } });
  carve(0.7, () => { c.moveTo(0.734, -1.032); c.quadraticCurveTo(0.762, -1.046, 0.79, -1.036); });
  // tail light + headlight lenses with glow
  const tailP: P2[] = [P(-0.335, 0.56), P(-0.3, 0.6), P(-0.245, 0.59), P(-0.28, 0.535)];
  if (tl > 0.01) { const g = c.createRadialGradient(-0.3, -0.57, 0, -0.3, -0.57, 0.16); g.addColorStop(0, `rgba(255,70,40,${(0.55 * tl).toFixed(3)})`); g.addColorStop(1, "rgba(255,70,40,0)"); c.fillStyle = g; c.fillRect(-0.46, -0.73, 0.32, 0.32); }
  poly(c, tailP); c.fillStyle = tl > 0.01 ? `rgba(255,${Math.round(90 + 60 * tl)},${Math.round(60 + 40 * tl)},${(0.35 + 0.65 * tl).toFixed(3)})` : cv(p, 0.7); c.fill();
  if (hl > 0.01) { const g = c.createRadialGradient(1.03, -0.8, 0, 1.03, -0.8, 0.26); g.addColorStop(0, `rgba(255,246,222,${(0.6 * hl).toFixed(3)})`); g.addColorStop(1, "rgba(255,240,210,0)"); c.fillStyle = g; c.fillRect(0.77, -1.06, 0.52, 0.52); }
  c.beginPath(); c.ellipse(1.012, -0.8, 0.018, 0.036, -0.2, 0, TAU); c.fillStyle = hl > 0.01 ? `rgba(255,250,232,${(0.35 + 0.65 * hl).toFixed(3)})` : cv(p, 0.8); c.fill();
  // basket (wire mesh: background shows through)
  if (o.basket) {
    c.strokeStyle = col; c.lineWidth = 0.009; poly(c, [P(0.885, 0.735), P(1.11, 0.735), P(1.075, 0.56), P(0.905, 0.56)]); c.stroke();
    c.lineWidth = 0.0035; c.beginPath(); for (let i = 1; i < 9; i++) { const f = i / 9; c.moveTo(0.885 + 0.225 * f, -0.735); c.lineTo(0.905 + 0.17 * f, -0.56); } for (let j = 1; j < 4; j++) { const f = j / 4, yy = 0.735 - 0.175 * f; c.moveTo(0.885 + 0.02 * f, -yy); c.lineTo(1.11 - 0.035 * f, -yy); } c.stroke();
    c.lineWidth = 0.012; c.beginPath(); c.moveTo(0.9, -0.74); c.lineTo(0.89, -0.78); c.moveTo(0.96, -0.56); c.lineTo(0.955, -0.5); c.stroke();
  }
  // key in the ignition + keychain tag swinging
  c.fillStyle = col; c.beginPath(); c.roundRect(0.7, -0.612, 0.034, 0.016, 0.005); c.fill();
  const ring: P2 = [0.694, -0.602], sa = 0.25 * Math.sin(t * 1.9) + 0.1 * Math.sin(t * 3.3 + 1), tg = add(ring, rotv(sa), 0.034);
  c.lineWidth = 0.004; c.strokeStyle = col; c.beginPath(); c.arc(ring[0], ring[1], 0.008, 0, TAU); c.stroke(); c.beginPath(); c.moveTo(ring[0], ring[1] + 0.008); c.lineTo(tg[0], tg[1]); c.stroke();
  c.beginPath(); c.ellipse(tg[0], tg[1] + 0.008, 0.008, 0.013, -sa, 0, TAU); c.fill();
  c.restore();
}

// ================================================================ BULUH
type Spr = { cv: HTMLCanvasElement; ox: number; oy: number };
const SPR = new Map<string, Spr>();
const mkCv = (w: number, h: number) => { const e = document.createElement("canvas"); e.width = Math.max(2, Math.ceil(w)); e.height = Math.max(2, Math.ceil(h)); return e; };
/** size bucket (sprites are rendered at >= the drawn size, steps of 26 %) */
const bucket = (v: number) => Math.pow(2, Math.ceil(Math.log2(Math.max(12, v)) * 3) / 3);
type Culm = { pts: P2[]; w0: number; dead: boolean; brk: number; amp: number; f: number; ph: number; side: number; nodes: number[] };
const CLUMPS = new Map<number, Culm[]>();
const NS = 28, S0 = 0.34; // samples per culm, static/live split
function culmsOf(seed: number): Culm[] {
  const hit = CLUMPS.get(seed); if (hit) return hit;
  const r = (k: number) => hash(seed * 7.13 + k * 0.917), n = 20 + Math.floor(r(1) * 21), out: Culm[] = [];
  let maxH = 0;
  for (let i = 0; i < n; i++) {
    const rank = (i + 0.5) / n, th0 = (rank - 0.5) * 0.85 + (r(10 + i) - 0.5) * 0.18, k = Math.sign(th0 || 0.01) * (0.45 + 0.7 * r(30 + i)) + th0 * 0.6;
    const len = 0.6 + 0.4 * r(50 + i) * (1 - 0.5 * Math.abs(rank - 0.5)), bx = (rank - 0.5) * 0.15 + (r(70 + i) - 0.5) * 0.03, pts: P2[] = [];
    let px = bx, py = 0; const ds = len / NS;
    for (let j = 0; j <= NS; j++) { pts.push([px, py]); const s = j / NS, th = th0 + k * s * s * 1.1; px += Math.sin(th) * ds; py -= Math.cos(th) * ds; }
    for (const q of pts) maxH = Math.max(maxH, -q[1]);
    const dead = r(90 + i) < 0.13, nodes: number[] = []; for (let s = 0.05 + r(110 + i) * 0.03; s < 1; s += 0.042 + 0.012 * r(s * 97 + i)) nodes.push(s);
    out.push({ pts, w0: 0.0105 + 0.004 * r(130 + i), dead, brk: dead && r(150 + i) < 0.7 ? 0.45 + 0.25 * r(170 + i) : 0, amp: 0.025 + 0.025 * r(190 + i), f: 0.45 + 0.3 * r(210 + i), ph: r(230 + i) * TAU, side: th0 >= 0 ? 1 : -1, nodes });
  }
  for (const cu of out) for (const q of cu.pts) { q[0] /= maxH; q[1] /= maxH; }
  CLUMPS.set(seed, out); return out;
}
const atS = (cu: Culm, s: number): P2 => { const f = s * NS, j = Math.min(NS - 1, Math.floor(f)); return lerp2(cu.pts[j], cu.pts[j + 1], f - j); };
const tanS = (cu: Culm, s: number): P2 => unit(sub(atS(cu, Math.min(1, s + 0.01)), atS(cu, Math.max(0, s - 0.01))));
/** tapered culm polygon between s0 and s1 (units h), displaced by dx(s) */
function culmPath(g: C2, cu: Culm, s0: number, s1: number, h: number, ox: number, oy: number, dx: (s: number) => number) {
  const L: P2[] = [], Rr: P2[] = [], N = Math.max(3, Math.ceil((s1 - s0) * NS));
  for (let i = 0; i <= N; i++) { const s = s0 + ((s1 - s0) * i) / N, q = atS(cu, s), tg = tanS(cu, s), n: P2 = [-tg[1], tg[0]], w = cu.w0 * (1 - 0.72 * s) * h * 0.5, X = ox + q[0] * h + dx(s), Y = oy + q[1] * h; L.push([X + n[0] * w, Y + n[1] * w]); Rr.push([X - n[0] * w, Y - n[1] * w]); }
  poly(g, L.concat(Rr.reverse()));
}
function leafSprite(p: Pal, col: string, v: number, Ls: number): Spr {
  const key = `l|${p.mode}|${col}|${v}|${Ls}`, hit = SPR.get(key); if (hit) return hit;
  const e = mkCv(Ls * 1.15, Ls * 0.9), g = e.getContext("2d")!, ox = Ls * 0.03, oy = Ls * 0.3; g.translate(ox, oy); g.fillStyle = col; g.strokeStyle = col; g.lineCap = "round";
  const r = (k: number) => hash(v * 13.1 + k * 1.77), B = (s: number): P2 => [Ls * 0.8 * s, Ls * 0.12 * s * s];
  g.lineWidth = Math.max(0.6, Ls * 0.012); g.beginPath(); g.moveTo(0, 0); for (let i = 1; i <= 10; i++) { const q = B(i / 10); g.lineTo(q[0], q[1]); } g.stroke();
  const n = 6 + Math.floor(r(1) * 4), mids: [P2, P2][] = [];
  for (let i = 0; i < n; i++) {
    const s = 0.2 + (0.8 * i) / (n - 1), q = B(s), up = i % 2 ? -1 : 1, a = 0.35 + 0.45 * r(10 + i) + (up > 0 ? 0.5 : 0), ll = Ls * (0.26 + 0.1 * r(20 + i)), wl = ll * 0.13;
    const tip: P2 = [q[0] + Math.cos(a * up * (up > 0 ? 1 : 0.6)) * ll, q[1] + Math.sin(a * up * (up > 0 ? 1 : 0.6)) * ll + ll * 0.35], m = lerp2(q, tip, 0.45), nn = unit([-(tip[1] - q[1]), tip[0] - q[0]]);
    g.beginPath(); g.moveTo(q[0], q[1]); g.quadraticCurveTo(m[0] + nn[0] * wl, m[1] + nn[1] * wl, tip[0], tip[1]); g.quadraticCurveTo(m[0] - nn[0] * wl, m[1] - nn[1] * wl, q[0], q[1]); g.fill();
    mids.push([lerp2(q, tip, 0.1), lerp2(q, tip, 0.85)]);
  }
  g.strokeStyle = isLit(p) ? "rgba(228,212,178,0.5)" : "rgba(84,104,142,0.2)"; g.lineWidth = Math.max(0.5, Ls * 0.007); g.beginPath(); for (const [a, b] of mids) seg(g, a, b); g.stroke();
  const s: Spr = { cv: e, ox, oy }; SPR.set(key, s); return s;
}
/** static base: mound, roots, litter, shoots, fallen culm, dead culms, lower culm sections with nodes + sheaths + thorny stubs */
function clumpSprite(p: Pal, col: string, seed: number, hb: number): Spr {
  const key = `b|${p.mode}|${col}|${seed}|${hb}`, hit = SPR.get(key); if (hit) return hit;
  const cus = culmsOf(seed), e = mkCv(hb * 1.6, hb * 1.12), g = e.getContext("2d")!, ox = hb * 0.8, oy = hb * 1.06, LT = isLit(p), w = Math.max(0.7, hb * 0.0022);
  const carve = (a: number) => (LT ? `rgba(228,212,178,${(0.6 * a).toFixed(3)})` : `rgba(84,104,142,${(0.28 * a).toFixed(3)})`), r = (k: number) => hash(seed * 3.3 + k * 0.71);
  g.lineCap = "round"; g.lineJoin = "round"; g.fillStyle = col; g.strokeStyle = col;
  // mound + roots + stones
  g.beginPath(); g.ellipse(ox, oy, hb * 0.16, hb * 0.03, 0, Math.PI, 0); g.fill();
  g.lineWidth = hb * 0.004; g.beginPath(); for (let i = 0; i < 16; i++) { const s = (i / 15 - 0.5) * 2, x0 = ox + s * hb * 0.1; g.moveTo(x0, oy - hb * 0.01); g.quadraticCurveTo(x0 + s * hb * 0.05, oy - hb * 0.004, x0 + s * hb * (0.09 + 0.05 * r(i)), oy + hb * 0.004); } g.stroke();
  for (let i = 0; i < 4; i++) { g.beginPath(); g.ellipse(ox + (r(20 + i) - 0.5) * hb * 0.6, oy - hb * 0.004, hb * (0.012 + 0.01 * r(30 + i)), hb * 0.007, 0, Math.PI, 0); g.fill(); }
  // fallen dead culm lying across the litter
  const fa: P2 = [ox - hb * (0.42 + 0.06 * r(40)), oy - hb * 0.004], fb: P2 = [ox + hb * 0.05, oy - hb * 0.05]; g.lineWidth = hb * 0.011; g.beginPath(); g.moveTo(fa[0], fa[1]); g.lineTo(fb[0], fb[1]); g.stroke();
  g.strokeStyle = carve(0.8); g.lineWidth = w; g.beginPath(); for (let i = 1; i < 9; i++) { const q = lerp2(fa, fb, i / 9); g.moveTo(q[0] - hb * 0.002, q[1] - hb * 0.006); g.lineTo(q[0] + hb * 0.002, q[1] + hb * 0.006); } g.moveTo(fa[0] + hb * 0.02, fa[1] - hb * 0.002); g.lineTo(fb[0] - hb * 0.02, fb[1] + hb * 0.001); g.stroke(); g.strokeStyle = col;
  // rebung (young shoots) with sheath chevrons
  for (let i = 0; i < 3; i++) {
    const bx = ox + (i - 1) * hb * 0.13 + (r(60 + i) - 0.5) * hb * 0.04, hh = hb * (0.04 + 0.03 * r(70 + i)), bw = hb * 0.014; g.fillStyle = col;
    g.beginPath(); g.moveTo(bx - bw, oy); g.quadraticCurveTo(bx - bw * 0.7, oy - hh * 0.6, bx + bw * 0.1, oy - hh); g.quadraticCurveTo(bx + bw * 0.6, oy - hh * 0.5, bx + bw, oy); g.closePath(); g.fill();
    g.strokeStyle = carve(0.8); g.lineWidth = w; g.beginPath(); for (let k = 1; k < 5; k++) { const yy = oy - (hh * k) / 5, ww = bw * (1 - k / 5.5); g.moveTo(bx - ww, yy + hh * 0.06); g.lineTo(bx, yy); g.lineTo(bx + ww, yy + hh * 0.06); } g.stroke(); g.strokeStyle = col;
  }
  // dead culms (full height): pale split lines, broken top hanging down
  for (const cu of cus) if (cu.dead) {
    const s1 = cu.brk || 1; culmPath(g, cu, 0, s1, hb, ox, oy, () => 0); g.fillStyle = col; g.fill();
    g.strokeStyle = carve(0.9); g.lineWidth = w; g.beginPath(); for (let s = 0.04; s < s1 - 0.04; s += 0.02) { const q = atS(cu, s); g.moveTo(ox + q[0] * hb, oy + q[1] * hb); const q2 = atS(cu, s + 0.015); g.lineTo(ox + q2[0] * hb, oy + q2[1] * hb); } g.stroke();
    if (cu.brk) { const q = atS(cu, cu.brk), base: P2 = [ox + q[0] * hb, oy + q[1] * hb], hang = add(base, [cu.side * hb * 0.05, hb * 0.18]); g.strokeStyle = col; g.lineWidth = cu.w0 * hb * 0.5; g.beginPath(); g.moveTo(base[0], base[1]); g.quadraticCurveTo(base[0] + cu.side * hb * 0.06, base[1] + hb * 0.04, hang[0], hang[1]); g.stroke(); }
  }
  // lower sections of the live culms: nodes, sheaths, thorny branch stubs
  for (const cu of cus) if (!cu.dead) { culmPath(g, cu, 0, S0 + 0.012, hb, ox, oy, () => 0); g.fillStyle = col; g.fill(); }
  g.beginPath(); g.strokeStyle = carve(0.85); g.lineWidth = w;
  const sheaths: [P2, P2, number][] = [], stubs: [P2, P2][] = [];
  cus.forEach((cu, ci) => { if (cu.dead) return; for (const s of cu.nodes) { if (s > S0) break; const q = atS(cu, s), tg = tanS(cu, s), n: P2 = [-tg[1], tg[0]], ww = cu.w0 * (1 - 0.72 * s) * hb * 0.55, P0: P2 = [ox + q[0] * hb, oy + q[1] * hb];
    g.moveTo(P0[0] + n[0] * ww, P0[1] + n[1] * ww); g.lineTo(P0[0] - n[0] * ww, P0[1] - n[1] * ww);
    if (s < 0.22 && hash(s * 31 + ci) < 0.55) sheaths.push([P0, tg, (hash(s * 7 + ci) < 0.5 ? 1 : -1) * ww]);
    if (s > 0.08 && hash(s * 13 + ci * 3) < 0.6) stubs.push([P0, add(P0, Rv(tg, (hash(s + ci) < 0.5 ? 1 : -1) * 1.1), hb * 0.03)]); } });
  g.stroke();
  g.fillStyle = col; for (const [P0, tg, ww] of sheaths) { const n: P2 = [-tg[1], tg[0]], tip = add(add(P0, tg, -hb * 0.05), n, ww * 2.4); g.beginPath(); g.moveTo(P0[0] + n[0] * ww * 1.2, P0[1] + n[1] * ww * 1.2); g.quadraticCurveTo(tip[0] - n[0] * ww * 0.6, tip[1], tip[0], tip[1]); g.lineTo(P0[0] - n[0] * ww, P0[1] - n[1] * ww); g.closePath(); g.fill(); }
  g.strokeStyle = carve(0.6); g.beginPath(); for (const [P0, tg, ww] of sheaths) { const n: P2 = [-tg[1], tg[0]]; g.moveTo(P0[0] + n[0] * ww * 0.4, P0[1] + n[1] * ww * 0.4); g.lineTo(...add(add(P0, tg, -hb * 0.04), n, ww * 1.6)); } g.stroke();
  g.strokeStyle = col; g.lineWidth = Math.max(0.7, hb * 0.0025); g.beginPath(); for (const [a, b] of stubs) { seg(g, a, b); const m = lerp2(a, b, 0.6); seg(g, m, add(m, Rv(unit(sub(b, a)), 0.9), hb * 0.01)); } g.stroke(); // thorny twigs
  // litter: fallen leaves + curled sheaths, a few carved pale
  for (let i = 0; i < 140; i++) { const lx = ox + (r(300 + i) - 0.5) * hb * 0.8 * (0.4 + 0.6 * r(500 + i)), ly = oy - hb * 0.004 + (r(700 + i) - 0.6) * hb * 0.014, a = r(900 + i) * Math.PI;
    g.fillStyle = r(1100 + i) < 0.35 ? carve(0.7) : col; g.beginPath(); g.ellipse(lx, ly, hb * (0.006 + 0.005 * r(1300 + i)), hb * 0.0018, a * 0.3, 0, TAU); g.fill(); }
  g.strokeStyle = carve(0.7); g.lineWidth = w; g.beginPath(); for (let i = 0; i < 6; i++) { const lx = ox + (r(1500 + i) - 0.5) * hb * 0.5, ly = oy - hb * 0.006; g.moveTo(lx - hb * 0.015, ly); g.quadraticCurveTo(lx, ly - hb * 0.016, lx + hb * 0.012, ly - hb * 0.002); } g.stroke();
  const s: Spr = { cv: e, ox, oy }; SPR.set(key, s); return s;
}
/** RUMPUN BULUH (bamboo clump by the river): 20-40 culms arching from one base, nodes + sheaths, leaf sprays that sway with o.sway, dead culms,
 *  leaf litter at the base. (x, y) = clump base centre; h = tallest culm height px (real 10-15 m). Cache static parts per pass.
 *  Fast: base/litter/dead culms/lower culms = one cached sprite per (seed, pass, fill, size bucket); live per frame: upper culms (polygons),
 *  node rings, twigs and ~200 drawImage leaf sprays (4 cached variants). */
export type BuluhOpt = { t: number; seed: number; sway?: number };
export function buluh(c: C2, p: Pal, x: number, y: number, h: number, fill: string, o: BuluhOpt): void {
  if (h < 4) return;
  const [col, al] = solid(fill), hb = bucket(h), sc = h / hb, cus = culmsOf(o.seed), t = o.t, swy = o.sway ?? 1, LT = isLit(p);
  const B = clumpSprite(p, col, o.seed, hb), Ls = bucket(0.1 * h);
  c.save(); if (al < 1) c.globalAlpha *= al;
  c.drawImage(B.cv, x - B.ox * sc, y - B.oy * sc, B.cv.width * sc, B.cv.height * sc);
  const gust = swy * (0.6 + 0.4 * Math.sin(t * 0.31 + o.seed));
  const dxOf = (cu: Culm) => (s: number) => { const k = s <= S0 ? 0 : Math.pow((s - S0) / (1 - S0), 2); return k * h * (cu.amp * gust * Math.sin(t * cu.f + cu.ph) + 0.012 * swy * Math.sin(t * 1.27 + cu.ph * 2) + 0.018 * gust * cu.side); };
  c.fillStyle = col; c.strokeStyle = col; c.lineCap = "round";
  for (const cu of cus) if (!cu.dead) { culmPath(c, cu, S0, 1, h, x, y, dxOf(cu)); c.fill(); }
  const P = (cu: Culm, s: number, dx: (s: number) => number): P2 => { const q = atS(cu, s); return [x + q[0] * h + dx(s), y + q[1] * h]; };
  // twigs + node rings
  const sprays: [P2, number, number, number][] = [];
  c.lineWidth = Math.max(0.7, 0.0022 * h); c.beginPath();
  cus.forEach((cu, ci) => { if (cu.dead) return; const dx = dxOf(cu); cu.nodes.forEach((s, ni) => { if (s <= S0 + 0.06) return; const a = P(cu, s, dx), tg = tanS(cu, s), sd = ni % 2 ? 1 : -1, bl = 0.04 * h * (1.1 - 0.5 * s), b = add(a, Rv(tg, sd * 0.95), bl);
    c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); if (hash(ci * 7.7 + ni * 1.3) < 0.85) sprays.push([b, sd * cu.side, (ci * 3 + ni) % 4, 0.75 + 0.4 * hash(ci + ni * 9.1)]); });
    const tip = P(cu, 1, dx); sprays.push([tip, cu.side, ci % 4, 1.1]); });
  c.stroke();
  c.strokeStyle = LT ? "rgba(228,212,178,0.5)" : "rgba(84,104,142,0.24)"; c.lineWidth = Math.max(0.6, 0.0016 * h); c.beginPath();
  for (const cu of cus) { if (cu.dead) continue; const dx = dxOf(cu); for (const s of cu.nodes) { if (s <= S0) continue; const a = P(cu, s, dx), tg = tanS(cu, s), n: P2 = [-tg[1], tg[0]], ww = cu.w0 * (1 - 0.72 * s) * h * 0.55; seg(c, add(a, n, ww), add(a, n, -ww)); } }
  c.stroke();
  // leaf sprays (cached sprites), hanging down-outward, swaying
  for (const [q, side, v, k] of sprays) {
    const sp = leafSprite(p, col, v, Ls), rot = Math.PI / 2 - side * (0.75 + 0.15 * v) + swy * 0.14 * Math.sin(t * (0.9 + 0.1 * v) + q[0] * 0.01), s = (k * 0.1 * h) / Ls;
    c.save(); c.translate(q[0], q[1]); c.rotate(rot); c.scale(s, side * s < 0 ? -s : s); c.drawImage(sp.cv, -sp.ox, -sp.oy); c.restore();
  }
  c.restore();
}

/** torch cone for any figure holding a torch (grip torch) */
export function torchConeOf(J: Joints, len: number, w: number, i: number, col: RGB = TORCH, beam = 0.8): Light | null { return torchCone(J, len, w, i, col, beam) as Light | null; }
