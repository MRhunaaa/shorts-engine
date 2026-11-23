// CAST for Horror4 "Ikut Budak". CONTRACT: the exported signatures below are FIXED (shot agents call them now).
// All people are built on horror2/rig.ts sideFigure() (side profiles, head = 0.13 H, IK reach, grips, idle life). `fill` = silhouette colour
// for the pass (p.fig / p.ink); inner detail is CARVED into the silhouette with pale lines (lit pass = woodcut white line, dark pass = faint moon-blue).
// (x, y) = point on the ground under the hip (rig convention). H = standing height in px of THAT person (use SIZE: adult wide = 0.35*1920;
// Nathiah = SIZE.nenek * adult; the child = SIZE.budak * adult).
// Feet: standing/walking figures are shifted so soles / selipar / boots touch y. Sitting: pose.sit = seat height above y.
//   nenek  pose.sit < 0.15 H  -> sits ON THE GROUND (seat clamped to >= 0.05 H), legs out in front, knees a little up, hands in the lap.
//   pekerja pose.sit < 0.3 H  -> CROUCH: far leg squat, near knee on the ground (hip height clamped to 0.17..0.3 H), forearms on the knees.
// Draw order per figure: back props -> sideFigure -> far foot -> clothes -> near leg/foot -> torso detail -> near arm redraw -> head gear.
import { C2, Pal, hash } from "../horror1/paint";
import { sideFigure, sideJoints, SidePose, Joints, Look, drawTorch, torchCone as rigTorchCone } from "../horror2/rig";
import { Light, TORCH, RGB } from "./types";
export type { SidePose, Joints } from "../horror2/rig";

type P2 = [number, number];
const TAU = Math.PI * 2;
const HS = 0.118; // rig head scale (head units -> px = HS * H)
const isLit = (p: Pal) => p.mode === "lit";
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const clampN = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
/** carved line colour */
const cv = (p: Pal, a = 1) => (isLit(p) ? `rgba(228,212,178,${(0.6 * a).toFixed(3)})` : `rgba(84,104,142,${(0.32 * a).toFixed(3)})`);
/** material tint over the silhouette */
const tn = (p: Pal, a = 1) => (isLit(p) ? `rgba(228,212,178,${(0.12 * a).toFixed(3)})` : `rgba(70,90,128,${(0.1 * a).toFixed(3)})`);
/** retro-reflective tape (bomba): bright in the lit pass, a faint moon glint in the dark pass */
const refl = (p: Pal) => (isLit(p) ? "rgba(250,244,224,0.94)" : "rgba(126,146,180,0.3)");
const lerp2 = (a: P2, b: P2, k: number): P2 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
const add = (a: P2, b: P2, k = 1): P2 => [a[0] + b[0] * k, a[1] + b[1] * k];
const unit = (a: P2, b: P2): P2 => { const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1; return [dx / L, dy / L]; };

function tube(c: C2, a: P2, b: P2, w0: number, w1: number) {
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
  c.beginPath(); c.moveTo(a[0] + nx * w0, a[1] + ny * w0); c.lineTo(b[0] + nx * w1, b[1] + ny * w1); c.lineTo(b[0] - nx * w1, b[1] - ny * w1); c.lineTo(a[0] - nx * w0, a[1] - ny * w0); c.closePath(); c.fill();
  c.beginPath(); c.arc(a[0], a[1], w0, 0, TAU); c.fill(); c.beginPath(); c.arc(b[0], b[1], w1, 0, TAU); c.fill();
}
function poly(c: C2, pts: P2[], close = true) { c.beginPath(); pts.forEach((q, i) => (i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]))); if (close) c.closePath(); }
/** smooth closed outline through the midpoints (soft cloth) */
function spoly(c: C2, pts: P2[]) {
  const n = pts.length, m = (i: number) => lerp2(pts[i % n], pts[(i + 1) % n], 0.5);
  c.beginPath(); c.moveTo(m(0)[0], m(0)[1]); for (let i = 1; i <= n; i++) { const q = pts[i % n], e = m(i); c.quadraticCurveTo(q[0], q[1], e[0], e[1]); } c.closePath();
}
function sk(c: C2, col: string, w: number, f: () => void) { c.beginPath(); f(); c.strokeStyle = col; c.lineWidth = w; c.lineCap = "round"; c.lineJoin = "round"; c.stroke(); }
function seg(c: C2, a: P2, b: P2) { c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); }

// ---------------------------------------------------------------- frames
type Fr = { x: number; y: number; J: Joints; lift: number; u: number };
type LegS = { k: P2; a: P2; ft: number };
function loc(c: C2, F: Fr, fn: () => void) { c.save(); c.translate(F.x, F.y); c.scale(F.J.d, 1); fn(); c.restore(); }
/** head frame (rig head units: ear at origin, face toward +x, crown ≈ -0.62, chin ≈ +0.45). fn gets k = px->unit factor */
function hd(c: C2, F: Fr, fn: (k: number) => void) { const L = F.J.local, s = HS * F.u; loc(c, F, () => { c.translate(L.head[0], L.head[1] - F.lift); c.rotate(L.headPitch); c.scale(s, s); fn(1 / s); }); }
/** torso frame: origin = shoulder joint, -y up the spine, -x = back, hip ≈ (0, 0.28H) */
function tor(c: C2, F: Fr, fn: () => void) { const L = F.J.local; loc(c, F, () => { c.translate(L.sh[0], L.sh[1]); c.rotate(L.lean); fn(); }); }
const torPt = (F: Fr, q: P2): P2 => { const L = F.J.local, a = L.lean; return [L.sh[0] + Math.cos(a) * q[0] - Math.sin(a) * q[1], L.sh[1] + Math.sin(a) * q[0] + Math.cos(a) * q[1]]; };
/** head-unit point -> local figure point */
const hl = (F: Fr, hx: number, hy: number): P2 => { const L = F.J.local, s = HS * F.u, a = L.headPitch; return [L.head[0] + Math.cos(a) * hx * s - Math.sin(a) * hy * s, L.head[1] - F.lift + Math.sin(a) * hx * s + Math.cos(a) * hy * s]; };
const toW = (F: Fr, q: P2): P2 => [F.x + F.J.d * q[0], F.y + q[1]];
type Grip = NonNullable<SidePose["gripB"]>;

/** exact copy of rig.ts drawHand (not exported there) so a hand can be redrawn ON TOP of clothes/props */
function drawHand(c: C2, u: number, wrist: P2, f: number, g: Grip, settle: number) {
  c.save(); c.translate(wrist[0], wrist[1]); c.rotate(-f + Math.PI / 2);
  const pl = 0.05 * u, pw = 0.019 * u, fw = 0.0075 * u;
  const capsule = (a: P2, b: P2, w: number) => tube(c, a, b, w, w * 0.9);
  const palm = () => { c.beginPath(); c.ellipse(pl * 0.5, 0, pl * 0.58, pw, 0, 0, TAU); c.fill(); };
  const fingerRow = (curl: number, len: number, spread: number) => {
    for (let k = 0; k < 4; k++) {
      const off = (k - 1.5) * spread, L1 = len * (k === 0 || k === 3 ? 0.82 : 1);
      const a0: P2 = [pl * 0.95, off * 0.4 - pw * 0.25], a1: P2 = [a0[0] + Math.cos(curl * 0.5) * L1 * 0.55, a0[1] - Math.sin(curl * 0.5) * L1 * 0.55];
      const a2: P2 = [a1[0] + Math.cos(curl * 1.3) * L1 * 0.45, a1[1] - Math.sin(curl * 1.3) * L1 * 0.45];
      capsule(a0, a1, fw); capsule(a1, a2, fw * 0.9);
    }
  };
  const thumb = (a: number, len: number) => { const t0: P2 = [pl * 0.25, -pw * 0.7]; capsule(t0, [t0[0] + Math.cos(a) * len, t0[1] - Math.sin(a) * len], fw * 1.1); };
  const fist = () => { c.beginPath(); c.ellipse(pl * 0.62, -pw * 0.15, pl * 0.62, pw * 1.25, 0, 0, TAU); c.fill(); for (let k = 0; k < 4; k++) { c.beginPath(); c.arc(pl * 1.08, -pw * 0.9 + k * pw * 0.62, fw * 1.15, 0, TAU); c.fill(); } };
  if (g === "open") { palm(); fingerRow(0.55 + settle, 0.055 * u, fw * 1.6); thumb(0.7, 0.03 * u); }
  else if (g === "fist" || g === "beater") { fist(); thumb(0.2, 0.026 * u); }
  else if (g === "glass" || g === "torch") { palm(); thumb(1.2, 0.034 * u); }
  else if (g === "point") { fist(); capsule([pl * 0.95, -pw * 0.6], [pl * 0.95 + 0.06 * u, -pw * 0.75], fw); thumb(0.4, 0.026 * u); }
  else if (g === "cig") { palm(); fingerRow(1.9, 0.04 * u, fw * 1.4); thumb(0.9, 0.028 * u); }
  c.restore();
}
/** rig foot silhouette (same path as rig.ts) at an ankle */
function rigFoot(c: C2, u: number, a: P2, ft: number) {
  c.save(); c.translate(a[0], a[1]); c.rotate(-ft);
  c.beginPath(); c.moveTo(-0.024 * u, -0.014 * u); c.quadraticCurveTo(0.02 * u, -0.02 * u, 0.06 * u, -0.006 * u); c.quadraticCurveTo(0.088 * u, 0.0, 0.082 * u, 0.012 * u);
  c.lineTo(0.03 * u, 0.016 * u); c.quadraticCurveTo(0.0, 0.01 * u, -0.026 * u, 0.016 * u); c.closePath(); c.fill(); c.restore();
}
/** two-bone leg IK (local): knee chosen forward/up (sitting on the ground, squatting) */
function ikLeg(h: P2, tgt: P2, T: number, S: number): { k: P2; a: P2 } {
  let dx = tgt[0] - h[0], dy = tgt[1] - h[1]; let D = Math.hypot(dx, dy) || 1e-6; const mx = (T + S) * 0.999;
  if (D > mx) { dx *= mx / D; dy *= mx / D; D = mx; }
  const base = Math.atan2(dx, dy), a = Math.acos(clampN((T * T + D * D - S * S) / (2 * T * D), -1, 1));
  const k1: P2 = [h[0] + Math.sin(base + a) * T, h[1] + Math.cos(base + a) * T], k2: P2 = [h[0] + Math.sin(base - a) * T, h[1] + Math.cos(base - a) * T];
  return { k: k1[0] - k1[1] > k2[0] - k2[1] ? k1 : k2, a: [h[0] + dx, h[1] + dy] };
}
/** sideFigure with CUSTOM legs (ground sitting / crouching): the rig's own legs are clipped away, the far arm part inside that
 *  region is restored, then the new legs are drawn with the rig's limb widths. Returns joints with the new legs. */
function figLegs(c: C2, x: number, y: number, H: number, fill: string, look: Look, pose: SidePose, legs: (hip: P2) => { F: LegS; B: LegS }): Joints {
  const u = H, J = sideJoints(x, y, H, pose), L = J.local, hp = L.hip, lg = legs(hp), d = J.d, th = look.thin ? 0.88 : 1;
  const ex: P2[] = [[hp[0] + 0.055 * u, hp[1] - 0.045 * u], [hp[0] + 4 * u, hp[1] - 0.045 * u], [hp[0] + 4 * u, 2 * u], [hp[0] - 4 * u, 2 * u], [hp[0] - 4 * u, hp[1] + 0.032 * u], [hp[0] + 0.055 * u, hp[1] + 0.032 * u]];
  c.save(); c.translate(x, y); c.scale(d, 1); c.beginPath(); c.rect(-1e5, -1e5, 2e5, 2e5); ex.forEach((q, i) => (i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]))); c.closePath(); c.clip("evenodd");
  c.scale(d, 1); c.translate(-x, -y); sideFigure(c, x, y, H, fill, look, pose); c.restore();
  c.save(); c.translate(x, y); c.scale(d, 1); poly(c, ex); c.clip(); c.fillStyle = fill; // far arm restore inside the clipped region
  const A = L.AF; tube(c, L.sh, A.el, 0.022 * u * th, 0.018 * u * th); tube(c, A.el, A.ha, 0.017 * u * th, 0.0125 * u * th);
  if (L.torchSide === "F" && L.lensL) drawTorch(c, L.lensL, A.f, 0.12 * u, fill, pose.torchOn ?? 0); drawHand(c, u, A.ha, A.f, J.gripF, L.settle);
  c.restore();
  c.save(); c.translate(x, y); c.scale(d, 1); c.fillStyle = fill;
  for (const G of [lg.F, lg.B]) { tube(c, hp, G.k, 0.032 * u * th, 0.027 * u * th); tube(c, G.k, G.a, 0.024 * u * th, 0.018 * u * th); rigFoot(c, u, G.a, G.ft); }
  c.restore();
  const W = (q: P2): P2 => [x + d * q[0], y + q[1]];
  const mk = (G: LegS, o: typeof L.LF) => ({ ...o, k: G.k, a: G.a, ft: G.ft });
  return { ...J, LF: { k: W(lg.F.k), a: W(lg.F.a) }, LB: { k: W(lg.B.k), a: W(lg.B.a) }, local: { ...L, LF: mk(lg.F, L.LF), LB: mk(lg.B, L.LB) } };
}

// ---------------------------------------------------------------- shared body parts
/** small carved face (head frame). old = wrinkles; shut 0..1 closes the eye */
function face(c: C2, p: Pal, F: Fr, o: { shut?: number; brow?: number; old?: boolean; ear?: boolean; tache?: boolean; fill?: string } = {}) {
  hd(c, F, (k) => {
    const w = Math.max(0.6, 0.0028 * F.u) * k, sh = o.shut ?? 0, br = o.brow ?? 0;
    if (o.ear !== false) sk(c, cv(p, 0.7), w, () => { c.ellipse(-0.05, 0.03, 0.085, 0.14, 0.15, -1.9, 1.7); c.moveTo(-0.06, -0.04); c.quadraticCurveTo(-0.0, 0.02, -0.05, 0.1); });
    sk(c, cv(p, 0.9), w * 1.1, () => { c.moveTo(0.27, -0.07 + sh * 0.02); c.quadraticCurveTo(0.33, -0.1 + sh * 0.06, 0.39, -0.06); });
    sk(c, cv(p, 0.7), w, () => { c.moveTo(0.24, -0.17 + br); c.quadraticCurveTo(0.33, -0.2 + br, 0.42, -0.16); c.moveTo(0.47, 0.13); c.quadraticCurveTo(0.44, 0.15, 0.45, 0.17); c.moveTo(0.36, 0.27); c.lineTo(0.43, 0.265); });
    if (o.old) sk(c, cv(p, 0.5), w * 0.9, () => {
      c.moveTo(0.22, -0.05); c.lineTo(0.17, -0.03); c.moveTo(0.22, -0.02); c.lineTo(0.17, 0.01);          // crow's feet
      c.moveTo(0.43, 0.15); c.quadraticCurveTo(0.36, 0.22, 0.37, 0.31);                                   // nasolabial fold
      c.moveTo(0.3, 0.08); c.quadraticCurveTo(0.26, 0.2, 0.3, 0.33);                                      // sunken cheek
      c.moveTo(0.38, 0.37); c.quadraticCurveTo(0.42, 0.36, 0.45, 0.38); c.moveTo(0.29, -0.11); c.quadraticCurveTo(0.33, -0.12, 0.38, -0.1); // chin crease, eye bag
    });
    else sk(c, cv(p, 0.35), w, () => { c.moveTo(-0.02, 0.22); c.quadraticCurveTo(0.12, 0.42, 0.34, 0.43); });
    if (o.tache && o.fill) { c.fillStyle = o.fill; c.beginPath(); c.moveTo(0.37, 0.22); c.quadraticCurveTo(0.45, 0.19, 0.5, 0.235); c.lineTo(0.47, 0.25); c.quadraticCurveTo(0.42, 0.235, 0.36, 0.25); c.closePath(); c.fill(); }
  });
}
type Sleeve = "jacket" | "kaos" | "long" | "loose" | "bare";
/** redraw the near arm over clothes (exact rig limb widths) + sleeve detail. part: "upper" (shoulder->elbow), "lower" (forearm+hand), "all" */
function nearArm(c: C2, p: Pal, F: Fr, fill: string, th: number, sleeve: Sleeve, part: "all" | "upper" | "lower" = "all", hand = true) {
  const L = F.J.local, u = F.u, A = L.AB, w = Math.max(0.8, 0.003 * u), sw = sleeve === "loose" ? 1.18 : sleeve === "jacket" ? 1.12 : 1;
  loc(c, F, () => {
    c.fillStyle = fill;
    if (part !== "lower") tube(c, L.sh, A.el, 0.022 * u * th * sw, 0.018 * u * th * sw);
    if (part !== "upper") tube(c, A.el, A.ha, 0.017 * u * th * sw, 0.0125 * u * th * (sw > 1 ? sw * 1.06 : 1));
    const ua = unit(L.sh, A.el), fa = unit(A.el, A.ha), nU: P2 = [-ua[1], ua[0]], nF: P2 = [-fa[1], fa[0]];
    if (sleeve === "jacket" || sleeve === "long" || sleeve === "loose") {
      if (part !== "upper") {
        const c0 = lerp2(A.el, A.ha, sleeve === "loose" ? 0.84 : 0.8), wc = 0.0152 * u * th * sw; c.fillStyle = fill; tube(c, c0, lerp2(A.el, A.ha, 0.97), wc, wc); // cuff
        sk(c, cv(p, 0.85), w, () => { seg(c, add(c0, nF, wc), add(c0, nF, -wc)); const c1 = lerp2(A.el, A.ha, 0.9); seg(c, add(c1, nF, wc * 0.9), add(c1, nF, -wc * 0.6)); });
        sk(c, cv(p, 0.5), w, () => { const e = A.el; c.moveTo(e[0] + nU[0] * 0.012 * u - ua[0] * 0.02 * u, e[1] + nU[1] * 0.012 * u - ua[1] * 0.02 * u); c.quadraticCurveTo(e[0] + nU[0] * 0.002 * u, e[1] + nU[1] * 0.002 * u, e[0] + nF[0] * 0.012 * u + fa[0] * 0.02 * u, e[1] + nF[1] * 0.012 * u + fa[1] * 0.02 * u); seg(c, lerp2(A.el, A.ha, 0.15), lerp2(A.el, A.ha, 0.72)); });
      }
      if (part !== "lower") sk(c, cv(p, 0.5), w, () => { seg(c, lerp2(L.sh, A.el, 0.25), lerp2(L.sh, A.el, 0.8)); });
    } else if (sleeve === "kaos" && part !== "lower") {
      const q = lerp2(L.sh, A.el, 0.55), wq = 0.022 * u * th; c.fillStyle = fill; tube(c, lerp2(L.sh, A.el, 0.1), q, 0.025 * u * th, wq);
      sk(c, cv(p, 0.8), w, () => { seg(c, add(q, nU, wq), add(q, nU, -wq)); seg(c, add(lerp2(L.sh, A.el, 0.3), nU, wq * 0.6), add(lerp2(L.sh, A.el, 0.44), nU, -wq * 0.3)); });
    }
    const g = F.J.gripB; if (hand && part !== "upper" && g !== "torch" && L.torchSide !== "B") { c.fillStyle = fill; drawHand(c, u, A.ha, A.f, g, L.settle); }
  });
}
/** near leg redraw (exact rig widths, `baggy` scales it) with trouser detail */
function nearLeg(c: C2, p: Pal, F: Fr, fill: string, th: number, baggy: number, kind: "trouser" | "shorts" | "turnout" | "none") {
  const L = F.J.local, u = F.u, G = L.LB, hip = L.hip, w = Math.max(0.8, 0.003 * u);
  const legW = 0.032 * u * th * baggy, shinW = 0.024 * u * th * baggy;
  loc(c, F, () => {
    c.fillStyle = fill; tube(c, hip, G.k, legW, legW * 0.85);
    const ta = unit(hip, G.k), sa = unit(G.k, G.a), nT: P2 = [-ta[1], ta[0]], nS: P2 = [-sa[1], sa[0]];
    if (kind === "shorts") { // loose shorts to just above the knee, bare shin
      const e = lerp2(hip, G.k, 0.82), ws = legW * 1.25; tube(c, hip, e, legW * 1.2, ws); tube(c, G.k, G.a, 0.024 * u * th, 0.018 * u * th);
      sk(c, cv(p, 0.7), w, () => { seg(c, add(e, nT, ws), add(e, nT, -ws)); seg(c, add(lerp2(hip, G.k, 0.2), nT, -legW * 0.2), add(lerp2(hip, G.k, 0.78), nT, -legW * 0.3)); });
      return;
    }
    tube(c, G.k, G.a, shinW, shinW * 0.75);
    if (kind === "trouser" || kind === "turnout") {
      sk(c, cv(p, 0.45), w, () => { seg(c, add(lerp2(hip, G.k, 0.1), nT, -legW * 0.1), add(lerp2(hip, G.k, 0.9), nT, -legW * 0.1)); const k = G.k; seg(c, add(k, nT, -legW * 0.7), add(add(k, nS, -shinW * 0.2), sa, 0.01 * u));
        seg(c, add(lerp2(G.k, G.a, 0.1), nS, shinW * 0.2), add(lerp2(G.k, G.a, 0.5), nS, shinW * 0.15)); });
      if (kind === "turnout") { const q0 = lerp2(G.k, G.a, 0.3), q1 = lerp2(G.k, G.a, 0.39); c.fillStyle = refl(p); poly(c, [add(q0, nS, shinW * 1.02), add(q1, nS, shinW * 0.98), add(q1, nS, -shinW * 0.98), add(q0, nS, -shinW * 1.02)]); c.fill();
        sk(c, isLit(p) ? "rgba(20,14,10,0.35)" : "rgba(5,8,14,0.4)", w * 0.8, () => { const qm = lerp2(q0, q1, 0.5); seg(c, add(qm, nS, shinW), add(qm, nS, -shinW)); }); }
    }
  });
}
/** selipar (flat rubber sandal) under a foot, foot frame at the ankle */
function selipar(c: C2, p: Pal, u: number, a: P2, ft: number, fill: string) {
  c.save(); c.translate(a[0], a[1]); c.rotate(-ft); c.fillStyle = fill; const w = Math.max(0.7, 0.0025 * u);
  poly(c, [[-0.031 * u, 0.012 * u], [0.088 * u, 0.009 * u], [0.097 * u, 0.013 * u], [0.094 * u, 0.021 * u], [-0.03 * u, 0.023 * u], [-0.035 * u, 0.017 * u]]); c.fill();
  sk(c, cv(p, 0.7), w, () => { c.moveTo(-0.03 * u, 0.0165 * u); c.lineTo(0.093 * u, 0.0145 * u); });
  sk(c, cv(p, 0.85), w, () => { c.moveTo(0.062 * u, 0.008 * u); c.lineTo(0.05 * u, -0.004 * u); c.quadraticCurveTo(0.03 * u, -0.016 * u, 0.012 * u, -0.012 * u); }); // V strap
  sk(c, cv(p, 0.55), w * 0.8, () => { for (let i = 0; i < 3; i++) { const xx = (0.07 + i * 0.006) * u; c.moveTo(xx, 0.0); c.lineTo(xx + 0.003 * u, 0.008 * u); } }); // toes
  c.restore();
}
/** bare foot detail (toes, ankle bone) */
function bareFoot(c: C2, p: Pal, u: number, a: P2, ft: number, al = 1) {
  c.save(); c.translate(a[0], a[1]); c.rotate(-ft); const w = Math.max(0.7, 0.0025 * u);
  sk(c, cv(p, 0.55 * al), w, () => { for (let i = 0; i < 3; i++) { const xx = (0.064 + i * 0.006) * u; c.moveTo(xx, 0.0); c.lineTo(xx + 0.004 * u, 0.012 * u); } c.moveTo(-0.012 * u, -0.004 * u); c.quadraticCurveTo(-0.004 * u, 0.004 * u, -0.014 * u, 0.008 * u); });
  c.restore();
}
/** rubber boot (but kasut getah): shaft along the shin from `top` (0 = knee .. 1 = ankle) + moulded foot; band = reflective ring (bomba) */
function rubberBoot(c: C2, p: Pal, u: number, G: LegS, fill: string, top: number, band: boolean, sw = 0) {
  const t0 = lerp2(G.k, G.a, top), sa = unit(G.k, G.a), nS: P2 = [-sa[1], sa[0]], ws = 0.031 * u, w = Math.max(0.7, 0.0026 * u);
  c.fillStyle = fill; tube(c, t0, G.a, ws, ws * 0.88);
  c.save(); c.translate(G.a[0], G.a[1]); c.rotate(-G.ft);
  c.beginPath(); c.moveTo(-0.034 * u, -0.03 * u); c.lineTo(0.026 * u, -0.03 * u); c.quadraticCurveTo(0.05 * u, -0.022 * u, 0.082 * u, -0.012 * u); c.quadraticCurveTo(0.1 * u, -0.004 * u, 0.098 * u, 0.012 * u);
  c.lineTo(0.098 * u, 0.02 * u); c.lineTo(-0.036 * u, 0.021 * u); c.quadraticCurveTo(-0.04 * u, -0.004 * u, -0.034 * u, -0.03 * u); c.closePath(); c.fill();
  sk(c, cv(p, 0.8), w, () => { c.moveTo(-0.037 * u, 0.011 * u); c.lineTo(0.098 * u, 0.01 * u); c.moveTo(0.064 * u, -0.016 * u); c.quadraticCurveTo(0.072 * u, 0.0, 0.07 * u, 0.01 * u); });
  sk(c, cv(p, 0.5), w * 0.8, () => { for (let i = 0; i < 9; i++) { const xx = 0.09 * u - i * 0.0145 * u; c.moveTo(xx, 0.013 * u); c.lineTo(xx, 0.019 * u); } });
  c.restore();
  sk(c, cv(p, 0.85), w, () => { seg(c, add(t0, nS, ws), add(t0, nS, -ws)); const t1 = add(t0, sa, 0.008 * u); seg(c, add(t1, nS, ws), add(t1, nS, -ws)); }); // rolled rim
  sk(c, cv(p, 0.4), w, () => { seg(c, add(add(t0, sa, 0.03 * u), nS, -ws * 0.5), add(lerp2(t0, G.a, 0.85), nS, -ws * 0.45)); }); // moulded seam
  c.fillStyle = fill; sk(c, fill, 0.004 * u, () => { const l0 = add(t0, nS, -ws * 0.9); c.moveTo(l0[0], l0[1]); c.quadraticCurveTo(l0[0] - nS[0] * 0.016 * u - sa[0] * 0.012 * u + sw, l0[1] - nS[1] * 0.016 * u - sa[1] * 0.012 * u, l0[0] - sa[0] * 0.016 * u, l0[1] - sa[1] * 0.016 * u); }); // pull loop
  if (band) { const q0 = lerp2(t0, G.a, 0.12), q1 = lerp2(t0, G.a, 0.22); c.fillStyle = refl(p); poly(c, [add(q0, nS, ws * 1.02), add(q1, nS, ws), add(q1, nS, -ws), add(q0, nS, -ws * 1.02)]); c.fill(); }
}
/** peaked cap (head frame) */
function capHat(c: C2, p: Pal, F: Fr, fill: string, seed = 0) {
  hd(c, F, (k) => {
    const w = Math.max(0.7, 0.003 * F.u) * k; c.fillStyle = fill;
    c.beginPath(); c.moveTo(0.44, -0.33); c.bezierCurveTo(0.42, -0.76, -0.1, -0.86, -0.4, -0.7); c.bezierCurveTo(-0.6, -0.56, -0.66, -0.32, -0.62, -0.2); c.lineTo(0.1, -0.3); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(0.36, -0.38); c.quadraticCurveTo(0.62, -0.42, 0.86, -0.32); c.lineTo(0.84, -0.27); c.quadraticCurveTo(0.6, -0.31, 0.4, -0.27); c.closePath(); c.fill(); // brim
    sk(c, cv(p, 0.8), w, () => { c.moveTo(0.4, -0.36); c.quadraticCurveTo(0.6, -0.39, 0.82, -0.3); c.moveTo(0.1, -0.84); c.quadraticCurveTo(0.25, -0.6, 0.4, -0.36); c.moveTo(-0.26, -0.79); c.quadraticCurveTo(-0.3, -0.5, -0.5, -0.3); c.moveTo(-0.6, -0.3); c.lineTo(-0.48, -0.26); });
    c.fillStyle = cv(p, 0.9); c.beginPath(); c.arc(-0.08, -0.84, 0.035, 0, TAU); c.fill();
    sk(c, cv(p, 0.5), w, () => { if (hash(seed * 3.3) < 0.5) c.rect(0.0, -0.6, 0.16, 0.1); else { c.moveTo(0.02, -0.52); c.lineTo(0.18, -0.56); } c.moveTo(0.48, -0.32); c.quadraticCurveTo(0.62, -0.35, 0.78, -0.29); }); // logo + brim stitch
  });
}
function hairCap(c: C2, p: Pal, F: Fr, fill: string, grey = 0) {
  hd(c, F, (k) => {
    c.fillStyle = fill; c.beginPath(); c.moveTo(-0.56, 0.06); c.bezierCurveTo(-0.7, -0.56, -0.1, -0.84, 0.4, -0.5); c.lineTo(0.44, -0.33); c.bezierCurveTo(0.2, -0.45, 0.02, -0.38, -0.08, -0.3); c.lineTo(-0.42, 0.14); c.closePath(); c.fill();
    sk(c, cv(p, 0.45 + 0.4 * grey), Math.max(0.6, 0.0025 * F.u) * k, () => { for (let i = 0; i < 6; i++) { const f = i / 5; c.moveTo(0.36 - f * 0.2, -0.5 + f * 0.05); c.quadraticCurveTo(-0.1 - f * 0.1, -0.72 + f * 0.1, -0.5 - f * 0.08, -0.2 + f * 0.25); } });
  });
}
/** kopiah: white knitted skullcap (head frame); pattern rows carved */
function kopiah(c: C2, p: Pal, F: Fr, fill: string) {
  hd(c, F, (k) => {
    const w = Math.max(0.7, 0.003 * F.u) * k; c.fillStyle = fill;
    c.beginPath(); c.moveTo(0.4, -0.36); c.bezierCurveTo(0.36, -0.8, -0.4, -0.86, -0.58, -0.32); c.lineTo(-0.56, -0.22); c.quadraticCurveTo(-0.08, -0.36, 0.4, -0.3); c.closePath(); c.fill();
    c.fillStyle = tn(p, 2.2); c.fill();
    sk(c, cv(p, 0.85), w, () => { c.moveTo(0.4, -0.38); c.quadraticCurveTo(-0.08, -0.44, -0.57, -0.3); });
    c.fillStyle = cv(p, 0.75); for (let r = 0; r < 3; r++) for (let i = 0; i < 9; i++) { const f = i / 8, xx = 0.34 - f * 0.88, yy = -0.47 - r * 0.1 - Math.sin(f * Math.PI) * (0.06 + r * 0.06); c.beginPath(); c.arc(xx, yy, 0.018, 0, TAU); c.fill(); }
  });
}

// ---------------------------------------------------------------- NENEK
/** kain batik sarong polygon (local): standing/walking -> to the ankles; seated on the ground -> over the outstretched legs */
function sarungPoly(L: Joints["local"], u: number, ground: boolean): P2[] {
  const hp = L.hip, F = L.LF, B = L.LB;
  if (!ground) {
    const kf = Math.max(F.k[0], B.k[0]), kb = Math.min(F.k[0], B.k[0]), ky = (F.k[1] + B.k[1]) / 2;
    const front = Math.max(F.a[0], B.a[0]), back = Math.min(F.a[0], B.a[0]), hy = Math.max(F.a[1], B.a[1]) - 0.006 * u;
    return [[hp[0] - 0.078 * u, hp[1] - 0.03 * u], [hp[0] + 0.066 * u, hp[1] - 0.03 * u], [hp[0] + 0.072 * u, hp[1] + 0.06 * u], [kf + 0.042 * u, ky], [front + 0.04 * u, hy],
      [(front + back) / 2, hy + 0.004 * u], [back - 0.036 * u, hy + 0.002 * u], [kb - 0.042 * u, ky + 0.01 * u], [hp[0] - 0.088 * u, hp[1] + 0.07 * u]];
  }
  const hi = F.k[1] < B.k[1] ? F : B, fa = F.a[0] > B.a[0] ? F.a : B.a;
  return [[hp[0] - 0.078 * u, hp[1] - 0.035 * u], [hp[0] + 0.06 * u, hp[1] - 0.045 * u], [hi.k[0] - 0.02 * u, hi.k[1] - 0.04 * u], [hi.k[0] + 0.04 * u, hi.k[1] - 0.03 * u],
    [fa[0] + 0.024 * u, fa[1] - 0.03 * u], [fa[0] + 0.03 * u, fa[1] + 0.004 * u], [fa[0] + 0.01 * u, -0.003 * u], [hp[0] + 0.05 * u, 0], [hp[0] - 0.088 * u, -0.012 * u]];
}
/** Malay floral batik carved into a polygon: five-petal flowers + leaf sprigs, a pucuk rebung border band at the hem */
function batikBunga(c: C2, p: Pal, pts: P2[], u: number, hemY: number, seed: number, a = 1) {
  const xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), w = Math.max(0.6, 0.0021 * u);
  const s = 0.036 * u; c.save(); spoly(c, pts); c.clip();
  c.beginPath();
  for (let r = 0, yy = y0 + s * 0.4; yy < Math.min(hemY - 0.03 * u, y1 + s); yy += s * 0.9, r++) for (let xx = x0 + (r % 2) * s * 0.5 - s; xx < x1 + s; xx += s) {
    const big = hash(r * 7.1 + xx * 0.013 + seed) < 0.5, R = s * (big ? 0.2 : 0.13), ro = seed + r;
    for (let q = 0; q < 5; q++) { const an = (q / 5) * TAU + ro, cx = xx + Math.cos(an) * R, cy = yy + Math.sin(an) * R; c.moveTo(cx + Math.cos(an) * R * 0.85, cy + Math.sin(an) * R * 0.85); c.ellipse(cx, cy, R * 0.85, R * 0.42, an, 0, TAU); }
    c.moveTo(xx + R * 0.3, yy); c.arc(xx, yy, R * 0.3, 0, TAU);
    const lx = xx + s * 0.45, ly = yy + s * 0.42; c.moveTo(lx - s * 0.16, ly + s * 0.1); c.quadraticCurveTo(lx, ly - s * 0.1, lx + s * 0.16, ly - s * 0.02); c.quadraticCurveTo(lx, ly + s * 0.08, lx - s * 0.16, ly + s * 0.1); // leaf
  }
  c.strokeStyle = cv(p, (isLit(p) ? 0.55 : 0.28) * a); c.lineWidth = w; c.stroke();
  // pucuk rebung border band (triangles between two lines) above the hem
  const b1 = hemY - 0.012 * u, b0 = b1 - 0.034 * u; if (b1 < y1 + s) { c.beginPath(); c.moveTo(x0, b0); c.lineTo(x1, b0); c.moveTo(x0, b1); c.lineTo(x1, b1);
  for (let xx = x0; xx < x1; xx += 0.022 * u) { c.moveTo(xx, b1); c.lineTo(xx + 0.011 * u, b0 + 0.004 * u); c.lineTo(xx + 0.022 * u, b1); }
  c.strokeStyle = cv(p, (isLit(p) ? 0.75 : 0.32) * a); c.lineWidth = w * 1.1; c.stroke(); }
  c.restore();
}
/** baju kurung polygon (local): loose tunic to just above the knee; seated -> the hem lies across the lap */
function kurungPoly(F: Fr, ground: boolean, hemK: number, sw: number): P2[] {
  const L = F.J.local, u = F.u, hp = L.hip;
  const top: P2[] = [torPt(F, [0.036 * u, -0.022 * u]), torPt(F, [-0.046 * u, -0.022 * u]), torPt(F, [-0.078 * u, 0.09 * u]), torPt(F, [-0.084 * u, 0.22 * u])];
  const front: P2[] = [torPt(F, [0.084 * u, 0.2 * u]), torPt(F, [0.076 * u, 0.06 * u])];
  if (!ground) {
    const qF = lerp2(hp, L.LF.k, hemK), qB = lerp2(hp, L.LB.k, hemK), fx = Math.max(qF[0], qB[0]) + 0.052 * u + sw, bx = Math.min(qF[0], qB[0]) - 0.05 * u + sw * 0.6, hy = Math.max(qF[1], qB[1]) + 0.012 * u;
    return [...top, [hp[0] - 0.094 * u, hp[1] + 0.03 * u], [bx, hy], [(fx + bx) / 2, hy + 0.008 * u], [fx, hy + 0.003 * u], [hp[0] + 0.09 * u, hp[1] + 0.02 * u], ...front];
  }
  const G = L.LF.k[1] < L.LB.k[1] ? L.LF : L.LB, q = lerp2(hp, G.k, 0.78), ta = unit(hp, G.k), n: P2 = ta[0] > 0 ? [ta[1], -ta[0]] : [-ta[1], ta[0]]; // n = up side of the thigh
  return [...top, [hp[0] - 0.094 * u, hp[1] + 0.036 * u], add(q, n, -0.05 * u), add(add(q, ta, 0.03 * u), n, 0.0), add(q, n, 0.056 * u), [hp[0] + 0.09 * u, hp[1] - 0.06 * u], ...front];
}

/** NATHIAH (77): elderly Malay woman. Baju kurung (long loose tunic to the knees, long sleeves), kain batik sarong to the ankles,
 *  tudung (head scarf) framing the face and draping over the shoulders, selipar (rubber sandals), slight stoop.
 *  o.weak 0..1 = exhausted/slumped (found/water shots); o.sleep 0..1 = eyes closed, head dropped (end of memory shot).
 *  Use pose.sit for sitting against a palm trunk (found/water), pose.walk = walkPhase(t) when walking. */
export type NenekOpt = { t: number; weak?: number; sleep?: number; seed?: number };
export function nenek(c: C2, p: Pal, x: number, y: number, H: number, fill: string, pose0: SidePose, o: NenekOpt): Joints {
  const u = H, wk = clamp01(o.weak ?? 0), sl = clamp01(o.sleep ?? 0), t = o.t, sd = o.seed ?? 3, lw = Math.max(0.8, 0.003 * u);
  const pose: SidePose = { lean: 0.12 + 0.18 * wk, head: 0.1 + 0.25 * wk, idle: { t, seed: sd, amount: 0.6 * (1 - 0.4 * wk) }, ...pose0 };
  pose.head = (pose.head ?? 0) + 0.4 * sl;
  if (sl > 0 && pose.idle) pose.idle = { ...pose.idle, amount: (pose.idle.amount ?? 1) * (1 - 0.7 * sl) };
  if (pose.walk !== undefined && pose.stride === undefined) pose.stride = 0.55 * (1 - 0.3 * wk);
  const ground = pose.sit !== undefined && pose.sit < 0.15 * u;
  const look: Look = { thin: true };
  let J: Joints;
  c.save();
  if (ground) {
    pose.sit = Math.max(pose.sit!, 0.05 * u);
    const T = 0.245 * u, legs = (h: P2) => {
      const f = ikLeg(h, [h[0] + 0.41 * u, -0.03 * u], T, T), b = ikLeg(h, [h[0] + 0.35 * u, -0.032 * u], T, T);
      return { F: { k: f.k, a: f.a, ft: 0.85 + 0.15 * wk }, B: { k: b.k, a: b.a, ft: 0.7 + 0.2 * wk } };
    };
    const J0 = sideJoints(x, y, H, pose), F0: Fr = { x, y, J: J0, lift: 0, u }, lg = legs(J0.local.hip), hp = J0.local.hip;
    if (!pose.reachF && !pose.armF) { pose.reachF = toW(F0, add(lerp2(hp, lg.F.k, 0.62), [0, -0.035 * u])); if (!pose.gripF) pose.gripF = "open"; }
    if (!pose.reachB && !pose.armB) { pose.reachB = toW(F0, add(lerp2(hp, lg.B.k, 0.5 + 0.2 * (1 - wk)), [0.01 * u, -0.04 * u])); if (!pose.gripB) pose.gripB = "open"; }
    J = figLegs(c, x, y, H, fill, look, pose, legs);
  } else {
    if (pose.sit === undefined) y += 0.018 * u; // selipar soles on the ground
    J = sideFigure(c, x, y, H, fill, look, pose);
  }
  const F: Fr = { x, y, J, lift: 0, u }, L = J.local, hp = L.hip, it = pose.idle?.t ?? t;
  const sw = pose.walk !== undefined ? 0.008 * u * Math.sin(pose.walk * 2 + 0.6) : 0.004 * u * Math.sin(it * 1.1 + sd) * (1 - 0.6 * sl);
  // ---- feet + selipar
  loc(c, F, () => { selipar(c, p, u, L.LF.a, L.LF.ft, fill); });
  // ---- kain batik sarong
  loc(c, F, () => {
    const sp = sarungPoly(L, u, ground); c.fillStyle = fill; spoly(c, sp); c.fill();
    const hemY = ground ? -0.005 * u : Math.max(...sp.map((q) => q[1]));
    if (!ground) batikBunga(c, p, sp, u, hemY, sd);
    else { // seated: motif + a vertical border band at the hem (kepala kain)
      batikBunga(c, p, sp, u, 1e5, sd);
      const fa = L.LF.a[0] > L.LB.a[0] ? L.LF.a : L.LB.a; c.save(); spoly(c, sp); c.clip();
      sk(c, cv(p, isLit(p) ? 0.75 : 0.3), lw * 0.9, () => { for (const dx of [-0.006, -0.03]) { c.moveTo(fa[0] + dx * u, fa[1] - 0.05 * u); c.lineTo(fa[0] + dx * u, 0); } for (let yy = fa[1] - 0.045 * u; yy < 0; yy += 0.012 * u) { c.moveTo(fa[0] - 0.006 * u, yy); c.lineTo(fa[0] - 0.026 * u, yy + 0.006 * u); c.lineTo(fa[0] - 0.006 * u, yy + 0.012 * u); } });
      c.restore();
    }
    sk(c, cv(p, 0.8), lw, () => { // front wrap edge + pleats, hem line
      if (!ground) { const f0 = sp[1], f1 = sp[4]; c.moveTo(f0[0] - 0.012 * u, f0[1] + 0.06 * u); c.quadraticCurveTo(f1[0] - 0.01 * u, (f0[1] + f1[1]) / 2, f1[0] - 0.014 * u, f1[1] - 0.004 * u);
        for (let i = 1; i < 3; i++) { c.moveTo(f0[0] - 0.012 * u - i * 0.009 * u, f0[1] + 0.12 * u); c.quadraticCurveTo(f1[0] - 0.012 * u - i * 0.008 * u, (f0[1] + f1[1]) / 2 + 0.05 * u, f1[0] - 0.016 * u - i * 0.009 * u, f1[1] - 0.004 * u); }
        c.moveTo(sp[6][0] + 0.01 * u, hemY - 0.004 * u); c.lineTo(sp[4][0] - 0.004 * u, hemY - 0.006 * u); }
      else { const kq = sp[3]; c.moveTo(hp[0] + 0.03 * u, hp[1] - 0.03 * u); c.quadraticCurveTo(kq[0] - 0.05 * u, kq[1] + 0.02 * u, kq[0] - 0.02 * u, kq[1] + 0.03 * u); c.moveTo(kq[0], kq[1] + 0.02 * u); c.quadraticCurveTo(kq[0] + 0.03 * u, -0.02 * u, kq[0] + 0.08 * u, -0.01 * u); }
    });
  });
  if (!ground) loc(c, F, () => selipar(c, p, u, L.LB.a, L.LB.ft, fill));
  else loc(c, F, () => { c.fillStyle = fill; rigFoot(c, u, L.LB.a, L.LB.ft); selipar(c, p, u, L.LB.a, L.LB.ft, fill); });
  // ---- baju kurung
  loc(c, F, () => {
    const kp = kurungPoly(F, ground, 0.86, sw); c.fillStyle = fill; spoly(c, kp); c.fill(); c.fillStyle = tn(p, 0.9); c.fill();
    c.save(); spoly(c, kp); c.clip();
    sk(c, cv(p, 0.75), lw, () => { // hem (double stitch), side seam, side slit (belah), drape folds
      if (!ground) { const b = kp[5], m = kp[6], f = kp[7]; c.moveTo(b[0] + 0.004 * u, b[1] - 0.01 * u); c.quadraticCurveTo(m[0], m[1] - 0.012 * u, f[0] - 0.004 * u, f[1] - 0.011 * u);
        c.moveTo(b[0] + 0.004 * u, b[1] - 0.02 * u); c.quadraticCurveTo(m[0], m[1] - 0.022 * u, f[0] - 0.006 * u, f[1] - 0.021 * u);
        const sx = hp[0] - 0.012 * u; c.moveTo(sx, b[1] - 0.004 * u); c.lineTo(sx + 0.002 * u, b[1] - 0.06 * u); }
      else { const q0 = kp[5], q1 = kp[7]; c.moveTo(q0[0] - 0.004 * u, q0[1] - 0.008 * u); c.quadraticCurveTo(kp[6][0] - 0.012 * u, kp[6][1], q1[0] - 0.004 * u, q1[1] + 0.008 * u); }
    });
    tor(c, F, () => sk(c, cv(p, 0.45), lw, () => {
      c.moveTo(-0.012 * u, 0.04 * u); c.quadraticCurveTo(-0.004 * u, 0.2 * u, -0.012 * u, 0.36 * u);                 // side seam
      c.moveTo(0.04 * u, 0.12 * u); c.quadraticCurveTo(0.05 * u, 0.24 * u, 0.046 * u, 0.34 * u);                     // drape fold
      c.moveTo(-0.05 * u, 0.18 * u); c.quadraticCurveTo(-0.04 * u, 0.28 * u, -0.056 * u, 0.36 * u);
      c.moveTo(0.02 * u, 0.3 * u); c.quadraticCurveTo(0.03 * u, 0.33 * u, 0.06 * u, 0.34 * u);                         // belly crease
    }));
    c.restore();
  });
  // ---- near arm (loose long sleeve) under the tudung drape
  nearArm(c, p, F, fill, 0.9, "loose", "upper");
  // ---- tudung: hood around the face + cape over the shoulders, one silhouette
  loc(c, F, () => {
    const hw = sw * 1.3, tp: P2[] = [hl(F, 0.5, -0.32), hl(F, 0.3, -0.8), hl(F, -0.25, -0.86), hl(F, -0.74, -0.46), hl(F, -0.8, 0.12), hl(F, -0.7, 0.72),
      torPt(F, [-0.074 * u, -0.004 * u]), torPt(F, [-0.088 * u + hw, 0.13 * u]), torPt(F, [-0.02 * u + hw, 0.19 * u]), torPt(F, [0.05 * u + hw, 0.175 * u]), torPt(F, [0.09 * u + hw, 0.11 * u]),
      torPt(F, [0.072 * u, 0.0]), hl(F, 0.32, 0.64), hl(F, 0.42, 0.5), hl(F, 0.2, 0.42), hl(F, 0.08, 0.06), hl(F, 0.2, -0.26)];
    c.fillStyle = fill; spoly(c, tp); c.fill(); c.fillStyle = tn(p, 0.5); c.fill();
    const edge = (k: number) => { const a = hl(F, 0.46 - k * 0.04, -0.3 + k * 0.01), b = hl(F, 0.2 - k * 0.05, -0.24), m = hl(F, 0.07 - k * 0.05, 0.06), e = hl(F, 0.2 - k * 0.04, 0.42), z = hl(F, 0.42 - k * 0.02, 0.5 + k * 0.04); c.moveTo(a[0], a[1]); c.quadraticCurveTo(b[0], b[1], (b[0] + m[0]) / 2, (b[1] + m[1]) / 2); c.quadraticCurveTo(m[0], m[1], (m[0] + e[0]) / 2, (m[1] + e[1]) / 2); c.quadraticCurveTo(e[0], e[1], z[0], z[1]); };
    sk(c, cv(p, 0.95), lw * 1.1, () => edge(0));                                                // face opening
    sk(c, cv(p, 0.5), lw, () => { edge(1); const a = hl(F, 0.1, -0.84), b = hl(F, -0.5, -0.5), e = hl(F, -0.66, 0.5); c.moveTo(a[0], a[1]); c.quadraticCurveTo(b[0], b[1], e[0], e[1]); // inner band + crown fold
      const n0 = hl(F, 0.22, 0.6), n1 = torPt(F, [0.0 + hw, 0.17 * u]), n2 = torPt(F, [0.05 * u, 0.02 * u]); c.moveTo(n0[0], n0[1]); c.quadraticCurveTo(n2[0], n2[1], n1[0], n1[1]);
      const m0 = hl(F, -0.5, 0.8), m1 = torPt(F, [-0.06 * u + hw, 0.15 * u]); c.moveTo(m0[0], m0[1]); c.quadraticCurveTo(torPt(F, [-0.04 * u, 0.05 * u])[0], torPt(F, [-0.04 * u, 0.05 * u])[1], m1[0], m1[1]); });
    // scalloped lace hem of the cape
    const hem = [torPt(F, [-0.084 * u + hw, 0.12 * u]), torPt(F, [-0.02 * u + hw, 0.178 * u]), torPt(F, [0.05 * u + hw, 0.164 * u]), torPt(F, [0.086 * u + hw, 0.1 * u])];
    sk(c, cv(p, 0.7), lw * 0.9, () => { for (let i = 0; i < hem.length - 1; i++) { const a = hem[i], b = hem[i + 1]; for (let j = 0; j < 4; j++) { const q0 = lerp2(a, b, j / 4), q1 = lerp2(a, b, (j + 1) / 4), m = lerp2(q0, q1, 0.5); c.moveTo(q0[0], q0[1]); c.quadraticCurveTo(m[0], m[1] - 0.008 * u, q1[0], q1[1]); } } });
    const br = hl(F, 0.3, 0.6); c.fillStyle = cv(p, 1); c.beginPath(); c.arc(br[0], br[1], 0.006 * u, 0, TAU); c.fill(); // kerongsang brooch
    c.fillStyle = fill; c.beginPath(); c.arc(br[0], br[1], 0.0026 * u, 0, TAU); c.fill();
  });
  // ---- forearm + hand over the drape, face
  nearArm(c, p, F, fill, 0.9, "loose", "lower");
  face(c, p, F, { shut: Math.max(sl, 0.55 * wk), brow: 0.02 * wk, old: true, ear: false });
  c.restore();
  return J;
}

// ---------------------------------------------------------------- BUDAK
/** child head (head units, rig frame): profile (lk = 0) morphs to a frontal round head with two ears (lk = 1). No face, ever. */
function childHead(c: C2, lk: number, seed: number) {
  const P: P2[] = [[-0.32, 0.42], [-0.56, 0.12], [-0.6, -0.22], [-0.4, -0.54], [-0.02, -0.66], [0.32, -0.52], [0.47, -0.22], [0.51, 0.03], [0.45, 0.15], [0.43, 0.28], [0.27, 0.4], [0.04, 0.45]];
  const Q: P2[] = [[-0.26, 0.42], [-0.5, 0.16], [-0.55, -0.2], [-0.4, -0.52], [-0.05, -0.64], [0.3, -0.52], [0.45, -0.2], [0.42, 0.12], [0.36, 0.28], [0.24, 0.38], [0.08, 0.45], [-0.1, 0.46]];
  const pts = P.map((q, i) => lerp2(q, Q[i], lk)); spoly(c, pts); c.fill();
  if (lk > 0.02) for (const ex of [-0.55, 0.45]) { c.beginPath(); c.ellipse(ex, 0.02, 0.07 * lk, 0.12, 0, 0, TAU); c.fill(); }
  // short hair: a soft cap over the crown with a few small rounded bumps (no spikes)
  c.beginPath(); c.moveTo(0.36, -0.42); c.quadraticCurveTo(0.0, -0.78, -0.48, -0.5); c.quadraticCurveTo(-0.66, -0.2, -0.56, 0.06); c.lineTo(-0.5, 0.0); c.quadraticCurveTo(-0.2, -0.5, 0.36, -0.42); c.fill();
  c.beginPath(); c.moveTo(-0.5, -0.36); c.quadraticCurveTo(-0.7 - 0.03 * hash(seed), -0.3, -0.66, -0.16); c.quadraticCurveTo(-0.6, -0.24, -0.56, -0.2); c.quadraticCurveTo(-0.7, -0.08, -0.62, 0.02); c.lineTo(-0.52, -0.06); c.closePath(); c.fill(); // two strands at the back, merged
}
/** THE CHILD ("budak kecil") as Nathiah described it: a small barefoot child (~6-7 years), seen ONLY as a silhouette, never a face.
 *  Child proportions (head ≈ 0.17 of the child's height — anatomically a child, NOT an oversized head), loose shirt, shorts.
 *  o.ghost 0..1 = how "wrong" it reads: edges soften and it doesn't cast light/shadow; it never looks at the camera
 *  except when o.look = 1 (only in the dusk shot). o.beckon 0..1 = slow raised-hand gesture (dusk shot, cue jangan). */
export type BudakOpt = { t: number; ghost?: number; look?: number; beckon?: number; seed?: number };
export function budak(c: C2, p: Pal, x: number, y: number, H: number, fill: string, pose0: SidePose, o: BudakOpt): Joints {
  const g = clamp01(o.ghost ?? 0), lk = clamp01(o.look ?? 0), bk = clamp01(o.beckon ?? 0), t = o.t, sd = o.seed ?? 9;
  const u = H * 0.954, lw = Math.max(0.7, 0.003 * u); // body rig height: rig head 0.13u is replaced by a child head of 0.17 H
  const pose: SidePose = { idle: { t, seed: sd, amount: 0.3 * (1 - 0.8 * g) }, ...pose0 };
  if (pose.walk !== undefined && pose.stride === undefined) pose.stride = 0.82;
  if (g > 0) { const ph = pose.breath ?? (t * TAU) / 2.9 + sd; pose.breath = Math.asin((1 - g) * Math.sin(ph)); }
  if (bk > 0 && !pose.armB && !pose.reachB) {
    const s = 0.05 + (2.2 - 0.05) * bk, f = 0.23 + (Math.PI - 0.08 + 0.1 * Math.sin(t * 1.3) * bk - 0.23) * bk;
    pose.armB = [s, s - f]; pose.gripB = "fist";
  }
  const yy = y + (pose.sit === undefined ? 0.024 * u : 0) - g * 0.006 * H;
  c.save();
  if (g > 0.01) { c.shadowColor = fill; c.shadowBlur = g * 0.035 * H; }
  const J = sideFigure(c, x, yy, u, fill, { thin: true }, pose), F: Fr = { x, y: yy, J, lift: 0, u }, L = J.local, it = pose.idle?.t ?? t;
  const flut = (1 - 0.7 * g) * 0.004 * u * Math.sin(it * 1.4 + sd) + (pose.walk !== undefined ? 0.006 * u * Math.sin(pose.walk * 2) : 0);
  const ca = 1 - 0.6 * g; // carved detail fades as it gets "wrong"
  loc(c, F, () => bareFoot(c, p, u, L.LF.a, L.LF.ft, ca));
  // loose t-shirt (a little too big), hem fluttering
  tor(c, F, () => {
    c.fillStyle = fill; spoly(c, [[-0.058 * u, -0.026 * u], [-0.08 * u, 0.12 * u], [-0.085 * u + flut, 0.36 * u], [0.0 + flut, 0.372 * u], [0.074 * u + flut, 0.36 * u], [0.078 * u, 0.16 * u], [0.064 * u, 0.02 * u], [0.032 * u, -0.034 * u]]); c.fill();
    sk(c, cv(p, 0.6 * ca), lw, () => { c.moveTo(-0.08 * u + flut, 0.345 * u); c.quadraticCurveTo(0.0, 0.358 * u, 0.07 * u + flut, 0.345 * u); c.moveTo(-0.01 * u, -0.03 * u); c.quadraticCurveTo(0.02 * u, -0.006 * u, 0.045 * u, -0.026 * u);
      c.moveTo(0.03 * u, 0.12 * u); c.quadraticCurveTo(0.045 * u, 0.22 * u, 0.04 * u, 0.32 * u); c.moveTo(-0.04 * u, 0.2 * u); c.quadraticCurveTo(-0.03 * u, 0.27 * u, -0.05 * u, 0.33 * u); });
  });
  loc(c, F, () => { // far leg shorts
    const G = L.LF, e = lerp2(L.hip, G.k, 0.8); c.fillStyle = fill; tube(c, L.hip, e, 0.042 * u, 0.036 * u);
  });
  nearLeg(c, p, F, fill, 0.88, 1, "shorts");
  loc(c, F, () => bareFoot(c, p, u, L.LB.a, L.LB.ft, ca));
  nearArm(c, p, F, fill, 0.86, "kaos", "all", false);
  if (bk > 0) loc(c, F, () => { c.fillStyle = fill; const A = L.AB; drawHand(c, u, A.ha, A.f, "open", 0.15 + 0.5 * (0.5 + 0.5 * Math.sin(t * 1.3 - 0.8)) * bk); });
  else loc(c, F, () => { c.fillStyle = fill; const A = L.AB; drawHand(c, u, A.ha, A.f, J.gripB, L.settle); });
  // the child head (0.17 H), anchored at the chin so the neck stays short
  hd(c, F, () => { c.fillStyle = fill; c.translate(0.04, 0.44); c.scale(1.37, 1.37); c.translate(-0.04, -0.44); childHead(c, lk, sd); });
  c.restore();
  return J;
}

// ---------------------------------------------------------------- BOMBA
/** fire helmet (head frame): shell with comb, short front peak, long back brim, raised visor, badge, reflective stripe, neck flap */
function bombaHelmet(c: C2, p: Pal, F: Fr, fill: string, tilt: number) {
  hd(c, F, (k) => {
    const w = Math.max(0.7, 0.003 * F.u) * k; c.rotate(tilt); c.fillStyle = fill;
    c.beginPath(); c.moveTo(-0.62, -0.1); c.quadraticCurveTo(-0.7, 0.36, -0.5, 0.62); c.lineTo(-0.18, 0.56); c.quadraticCurveTo(-0.16, 0.2, -0.2, -0.1); c.closePath(); c.fill(); // neck flap
    c.beginPath(); c.moveTo(0.56, -0.3); c.bezierCurveTo(0.56, -0.9, -0.2, -1.08, -0.56, -0.8); c.bezierCurveTo(-0.76, -0.62, -0.78, -0.36, -0.74, -0.2); // shell
    c.quadraticCurveTo(-0.86, -0.1, -0.94, 0.0); c.lineTo(-0.9, 0.05); c.quadraticCurveTo(-0.3, -0.22, 0.52, -0.26); c.quadraticCurveTo(0.62, -0.27, 0.7, -0.24); c.lineTo(0.68, -0.3); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(0.28, -0.88); c.quadraticCurveTo(-0.14, -1.06, -0.52, -0.86); c.lineTo(-0.5, -0.8); c.quadraticCurveTo(-0.14, -0.98, 0.3, -0.82); c.closePath(); c.fill(); // comb
    sk(c, cv(p, 0.85), w, () => { c.moveTo(0.28, -0.84); c.quadraticCurveTo(-0.14, -1.0, -0.5, -0.83); c.moveTo(-0.9, 0.0); c.quadraticCurveTo(-0.3, -0.27, 0.6, -0.3); });
    c.fillStyle = refl(p); c.beginPath(); c.moveTo(0.5, -0.5); c.quadraticCurveTo(-0.1, -0.62, -0.68, -0.4); c.lineTo(-0.7, -0.32); c.quadraticCurveTo(-0.1, -0.54, 0.52, -0.42); c.closePath(); c.fill(); // stripe
    // visor raised over the brow: clear shield band, edge carved
    c.fillStyle = isLit(p) ? "rgba(214,222,226,0.35)" : "rgba(90,110,150,0.18)"; c.beginPath(); c.moveTo(0.58, -0.62); c.quadraticCurveTo(0.68, -0.5, 0.64, -0.36); c.lineTo(0.2, -0.46); c.quadraticCurveTo(0.24, -0.68, 0.3, -0.8); c.closePath(); c.fill();
    sk(c, cv(p, 0.9), w, () => { c.moveTo(0.58, -0.62); c.quadraticCurveTo(0.68, -0.5, 0.64, -0.36); c.lineTo(0.2, -0.46); c.moveTo(0.3, -0.8); c.quadraticCurveTo(0.5, -0.72, 0.58, -0.62); });
    c.fillStyle = cv(p, 1); c.beginPath(); c.arc(0.12, -0.56, 0.07, 0, TAU); c.fill(); c.fillStyle = fill; c.beginPath(); c.moveTo(0.12, -0.61); c.lineTo(0.16, -0.54); c.lineTo(0.08, -0.54); c.closePath(); c.fill(); // badge
    sk(c, cv(p, 0.55), w, () => { c.moveTo(-0.08, -0.2); c.quadraticCurveTo(-0.02, 0.2, 0.3, 0.44); c.moveTo(-0.5, 0.2); c.lineTo(-0.3, 0.24); c.moveTo(-0.52, 0.36); c.lineTo(-0.3, 0.38); }); // chin strap, flap stitches
  });
}
/** BOMBA (Malaysian firefighter, BBP Pontian Baru): helmet with brim + visor up, turnout jacket with two reflective bands
 *  (bands glow pale in the lit pass), trousers with band, boots, radio on the chest, torch in one hand (o.torch).
 *  Use torchConeOf(J, ...) for the beam. seed varies build/helmet tilt. */
export type BombaOpt = { t: number; seed: number; torch?: boolean };
export function bomba(c: C2, p: Pal, x: number, y: number, H: number, fill: string, pose0: SidePose, o: BombaOpt): Joints {
  const u = H, sd = o.seed, t = o.t, r = (k: number) => hash(sd * 11.3 + k * 2.7), lw = Math.max(0.8, 0.003 * u);
  const pose: SidePose = { idle: { t, seed: sd }, ...(o.torch ? { torch: "F" as const, torchOn: 1 } : {}), ...pose0 };
  if (pose.walk !== undefined && pose.stride === undefined) pose.stride = 0.9 + 0.15 * r(1);
  if (pose.sit === undefined) y += 0.02 * u;
  c.save();
  const J = sideFigure(c, x, y, H, fill, { belly: 0.004 + 0.008 * r(2) }, pose), F: Fr = { x, y, J, lift: 0, u }, L = J.local, it = pose.idle?.t ?? t;
  const sw = pose.walk !== undefined ? 0.006 * u * Math.sin(pose.walk * 2 + 0.4) : 0.002 * u * Math.sin(it * 1.1 + sd);
  loc(c, F, () => rubberBoot(c, p, u, L.LF, fill, 0.42, true));
  // turnout trousers (baggy) + near boot
  loc(c, F, () => { c.fillStyle = fill; tube(c, L.hip, L.LF.k, 0.036 * u, 0.032 * u); tube(c, L.LF.k, lerp2(L.LF.k, L.LF.a, 0.5), 0.03 * u, 0.03 * u); });
  nearLeg(c, p, F, fill, 1, 1.18, "turnout");
  loc(c, F, () => rubberBoot(c, p, u, L.LB, fill, 0.42, true, sw));
  // turnout jacket: bulky, high collar, long hem
  tor(c, F, () => {
    const jk: P2[] = [[-0.046 * u, -0.034 * u], [-0.082 * u, 0.08 * u], [-0.092 * u + sw * 0.5, 0.4 * u], [0.0 + sw, 0.41 * u], [0.088 * u + sw, 0.4 * u], [0.09 * u, 0.2 * u], [0.08 * u, 0.04 * u], [0.06 * u, -0.05 * u], [0.04 * u, -0.08 * u], [-0.026 * u, -0.07 * u]];
    c.fillStyle = fill; spoly(c, jk); c.fill();
    c.save(); spoly(c, jk); c.clip();
    for (const by of [0.205 * u, 0.33 * u]) { c.fillStyle = refl(p); c.fillRect(-0.12 * u, by, 0.24 * u, 0.026 * u); // two bands, silver centre strip
      sk(c, isLit(p) ? "rgba(20,14,10,0.3)" : "rgba(5,8,14,0.45)", lw, () => { c.moveTo(-0.12 * u, by + 0.009 * u); c.lineTo(0.12 * u, by + 0.009 * u); c.moveTo(-0.12 * u, by + 0.017 * u); c.lineTo(0.12 * u, by + 0.017 * u); }); }
    c.restore();
    sk(c, cv(p, 0.85), lw, () => { c.moveTo(0.064 * u, -0.05 * u); c.quadraticCurveTo(0.09 * u, 0.1 * u, 0.082 * u + sw, 0.395 * u); // storm flap
      c.moveTo(-0.02 * u, -0.066 * u); c.quadraticCurveTo(0.02 * u, -0.05 * u, 0.055 * u, -0.06 * u); c.moveTo(0.058 * u, -0.076 * u); c.lineTo(0.074 * u, -0.04 * u); // collar + throat tab
      c.moveTo(-0.088 * u + sw * 0.5, 0.39 * u); c.lineTo(0.086 * u + sw, 0.39 * u); });
    sk(c, cv(p, 0.95), lw * 1.2, () => { for (const cy of [0.06, 0.13, 0.27]) { c.moveTo(0.074 * u, cy * u); c.lineTo(0.092 * u, cy * u + 0.002 * u); } }); // flap clips
    sk(c, cv(p, 0.7), lw, () => { c.rect(0.01 * u, 0.25 * u, 0.06 * u, 0.072 * u); c.moveTo(0.008 * u, 0.262 * u); c.lineTo(0.072 * u, 0.262 * u); }); // bellows pocket + flap
    sk(c, cv(p, 0.4), lw, () => { c.moveTo(-0.05 * u, 0.04 * u); c.quadraticCurveTo(-0.04 * u, 0.12 * u, -0.06 * u, 0.19 * u); c.moveTo(-0.07 * u, 0.24 * u); c.lineTo(-0.065 * u, 0.32 * u); });
    // radio on the chest + coiled mic cord + antenna
    const rx = 0.07 * u, ry = 0.06 * u; c.fillStyle = fill; c.beginPath(); c.moveTo(rx - 0.012 * u, ry); c.lineTo(rx + 0.016 * u, ry - 0.002 * u); c.lineTo(rx + 0.018 * u, ry + 0.05 * u); c.lineTo(rx - 0.01 * u, ry + 0.052 * u); c.closePath(); c.fill();
    sk(c, fill, 0.004 * u, () => { c.moveTo(rx + 0.008 * u, ry); c.lineTo(rx + 0.01 * u, ry - 0.045 * u); });
    sk(c, cv(p, 0.85), lw, () => { c.rect(rx - 0.006 * u, ry + 0.008 * u, 0.018 * u, 0.012 * u); for (let i = 0; i < 3; i++) { c.moveTo(rx - 0.006 * u, ry + 0.028 * u + i * 0.006 * u); c.lineTo(rx + 0.012 * u, ry + 0.028 * u + i * 0.006 * u); } });
    c.fillStyle = cv(p, 1); c.beginPath(); c.arc(rx + 0.01 * u, ry - 0.046 * u, 0.003 * u, 0, TAU); c.fill();
    sk(c, cv(p, 0.55), lw * 0.8, () => { for (let i = 0; i <= 14; i++) { const f = i / 14, q: P2 = [rx - 0.004 * u - f * 0.05 * u + Math.sin(f * 20) * 0.004 * u, ry + 0.01 * u - f * 0.07 * u]; i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); } });
    sk(c, cv(p, 0.7), lw, () => { c.rect(-0.04 * u, 0.03 * u, 0.04 * u, 0.014 * u); }); // name tag
  });
  nearArm(c, p, F, fill, 1, "jacket");
  loc(c, F, () => { const A = L.AB, q0 = lerp2(A.el, A.ha, 0.42), q1 = lerp2(A.el, A.ha, 0.54), fa = unit(A.el, A.ha), n: P2 = [-fa[1], fa[0]], ww = 0.019 * u; // sleeve band
    c.fillStyle = refl(p); poly(c, [add(q0, n, ww), add(q1, n, ww * 0.95), add(q1, n, -ww * 0.95), add(q0, n, -ww)]); c.fill();
    const u0 = lerp2(L.sh, A.el, 0.55), u1 = lerp2(L.sh, A.el, 0.66), ua = unit(L.sh, A.el), m: P2 = [-ua[1], ua[0]], wu = 0.024 * u; poly(c, [add(u0, m, wu), add(u1, m, wu), add(u1, m, -wu), add(u0, m, -wu)]); c.fill(); });
  bombaHelmet(c, p, F, fill, (r(3) - 0.5) * 0.12);
  face(c, p, F, { ear: false, tache: r(4) < 0.5, fill });
  c.restore();
  return J;
}

// ---------------------------------------------------------------- ORANG KAMPUNG
/** ORANG KAMPUNG (villager helping the search): t-shirt or baju Melayu, kain pelikat or trousers, kopiah or cap (seed decides),
 *  selipar, torch in one hand (o.torch). */
export type KampungOpt = { t: number; seed: number; torch?: boolean };
export function orangKampung(c: C2, p: Pal, x: number, y: number, H: number, fill: string, pose0: SidePose, o: KampungOpt): Joints {
  const u = H, sd = o.seed, t = o.t, r = (k: number) => hash(sd * 7.77 + k * 1.31), lw = Math.max(0.8, 0.003 * u);
  const head = r(1) < 0.38 ? "kopiah" : r(1) < 0.7 ? "cap" : "hair", top = r(2) < 0.5 ? "tee" : "melayu", pelikat = r(3) < 0.55, towel = r(7) < 0.35;
  const look: Look = { thin: r(6) < 0.35, belly: r(4) < 0.4 ? 0.006 + 0.01 * r(5) : 0 };
  const pose: SidePose = { idle: { t, seed: sd }, ...(o.torch ? { torch: "F" as const, torchOn: 1 } : {}), ...pose0 };
  if (pose.walk !== undefined && pose.stride === undefined) pose.stride = (pelikat ? 0.72 : 0.92) + 0.12 * r(8);
  if (pose.sit === undefined) y += 0.018 * u;
  c.save();
  const J = sideFigure(c, x, y, H, fill, look, pose), F: Fr = { x, y, J, lift: 0, u }, L = J.local, it = pose.idle?.t ?? t, hp = L.hip, th = look.thin ? 0.88 : 1;
  const sw = pose.walk !== undefined ? 0.008 * u * Math.sin(pose.walk * 2 + 0.5) : 0.003 * u * Math.sin(it * 1.1 + sd);
  loc(c, F, () => selipar(c, p, u, L.LF.a, L.LF.ft, fill));
  if (pelikat && pose.sit === undefined) loc(c, F, () => { // kain pelikat: checked sarung to the ankle, rolled waist
    const sp = sarungPoly(L, u, false); c.fillStyle = fill; spoly(c, sp); c.fill();
    const xs = sp.map((q) => q[0]), ys = sp.map((q) => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), s = 0.03 * u;
    c.save(); spoly(c, sp); c.clip();
    sk(c, cv(p, 0.42), lw * 0.8, () => { for (let xx = x0 - s; xx < x1 + s; xx += s) { seg(c, [xx, y0], [xx + sw * 0.5, y1]); seg(c, [xx + 0.006 * u, y0], [xx + 0.006 * u + sw * 0.5, y1]); } for (let yy = y0 + s; yy < y1; yy += s) { seg(c, [x0, yy], [x1, yy]); seg(c, [x0, yy + 0.006 * u], [x1, yy + 0.006 * u]); } });
    sk(c, cv(p, 0.22), s * 0.33, () => { for (let xx = x0 - s + s * 0.5; xx < x1 + s; xx += s * 2) seg(c, [xx, y0], [xx + sw * 0.5, y1]); });
    c.restore();
    sk(c, cv(p, 0.8), lw, () => { const f0 = sp[1], f1 = sp[4]; c.moveTo(f0[0] - 0.014 * u, f0[1] + 0.05 * u); c.quadraticCurveTo(f1[0] - 0.012 * u, (f0[1] + f1[1]) / 2, f1[0] - 0.016 * u, f1[1] - 0.004 * u); });
    c.fillStyle = fill; tube(c, [hp[0] - 0.074 * u, hp[1] - 0.03 * u], [hp[0] + 0.068 * u, hp[1] - 0.034 * u], 0.012 * u, 0.012 * u); // gulungan
    sk(c, cv(p, 0.75), lw, () => { seg(c, [hp[0] - 0.07 * u, hp[1] - 0.022 * u], [hp[0] + 0.07 * u, hp[1] - 0.026 * u]); });
  });
  else nearLeg(c, p, F, fill, th, 1.05, "trouser");
  loc(c, F, () => selipar(c, p, u, L.LB.a, L.LB.ft, fill));
  if (top === "melayu") tor(c, F, () => { // baju Melayu: tunic to mid-thigh, cekak musang collar, three butang, chest pocket
    const b = look.belly! * u, tk: P2[] = [[-0.048 * u, -0.026 * u], [-0.078 * u, 0.1 * u], [-0.086 * u + sw * 0.5, 0.45 * u], [0.0 + sw, 0.46 * u], [0.082 * u + sw + b, 0.45 * u], [0.082 * u + b, 0.22 * u], [0.066 * u, 0.04 * u], [0.04 * u, -0.03 * u]];
    c.fillStyle = fill; spoly(c, tk); c.fill(); c.fillStyle = tn(p, 1); c.fill();
    sk(c, cv(p, 0.85), lw, () => { c.moveTo(-0.02 * u, -0.05 * u); c.quadraticCurveTo(0.02 * u, -0.04 * u, 0.05 * u, -0.05 * u); c.moveTo(-0.022 * u, -0.036 * u); c.quadraticCurveTo(0.02 * u, -0.026 * u, 0.052 * u, -0.036 * u);
      c.moveTo(0.05 * u, -0.04 * u); c.lineTo(0.06 * u, 0.12 * u); c.moveTo(-0.084 * u + sw * 0.5, 0.44 * u); c.lineTo(0.08 * u + sw + b, 0.44 * u); c.moveTo(0.0, 0.05 * u); c.lineTo(0.03 * u, 0.05 * u); c.lineTo(0.03 * u, 0.09 * u); });
    c.fillStyle = cv(p, 1); for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(0.06 * u, -0.012 * u + i * 0.04 * u, 0.0035 * u, 0, TAU); c.fill(); }
    sk(c, cv(p, 0.4), lw, () => { c.moveTo(-0.04 * u, 0.12 * u); c.quadraticCurveTo(-0.02 * u, 0.28 * u, -0.05 * u, 0.42 * u); c.moveTo(0.04 * u, 0.2 * u); c.quadraticCurveTo(0.05 * u, 0.3 * u, 0.04 * u, 0.42 * u); });
  });
  else tor(c, F, () => { // t-shirt: neckline, hem, chest print, folds
    sk(c, cv(p, 0.8), lw, () => { c.moveTo(-0.012 * u, -0.036 * u); c.quadraticCurveTo(0.02 * u, 0.0, 0.05 * u, -0.012 * u); c.moveTo(-0.064 * u, 0.3 * u); c.lineTo(0.058 * u + (look.belly ?? 0) * u, 0.3 * u); });
    sk(c, cv(p, 0.55), lw, () => { if (r(9) < 0.5) { c.rect(0.0, 0.06 * u, 0.04 * u, 0.03 * u); c.moveTo(0.005 * u, 0.1 * u); c.lineTo(0.035 * u, 0.1 * u); } else { c.arc(0.022 * u, 0.08 * u, 0.016 * u, 0, TAU); } });
    sk(c, cv(p, 0.38), lw, () => { c.moveTo(-0.03 * u, 0.06 * u); c.quadraticCurveTo(0.0, 0.1 * u, 0.01 * u, 0.17 * u); c.moveTo(0.03 * u, 0.18 * u); c.quadraticCurveTo(0.04 * u, 0.22 * u, 0.03 * u, 0.27 * u); });
  });
  if (towel) loc(c, F, () => { // good-morning towel over the near shoulder
    const e: P2 = torPt(F, [0.048 * u + sw, 0.13 * u]), b: P2 = torPt(F, [-0.07 * u + sw * 0.6, 0.11 * u]); c.fillStyle = fill;
    poly(c, [torPt(F, [-0.06 * u, -0.03 * u]), torPt(F, [0.045 * u, -0.026 * u]), [e[0] + 0.012 * u, e[1]], [e[0] - 0.012 * u, e[1] + 0.003 * u], torPt(F, [0.01 * u, 0.0]), [b[0] + 0.01 * u, b[1]], [b[0] - 0.014 * u, b[1]]]); c.fill();
    sk(c, cv(p, 0.75), lw, () => { seg(c, [e[0] - 0.012 * u, e[1] - 0.012 * u], [e[0] + 0.012 * u, e[1] - 0.014 * u]); seg(c, [b[0] - 0.012 * u, b[1] - 0.012 * u], [b[0] + 0.01 * u, b[1] - 0.013 * u]); });
  });
  nearArm(c, p, F, fill, th, top === "melayu" ? "long" : "kaos");
  if (head === "kopiah") kopiah(c, p, F, fill); else if (head === "cap") capHat(c, p, F, fill, sd); else hairCap(c, p, F, fill, r(10) < 0.4 ? 1 : 0);
  face(c, p, F, { tache: r(11) < 0.4, fill, ear: head !== "hair" || true });
  c.restore();
  return J;
}

// ---------------------------------------------------------------- PEKERJA + EGREK
/** EGREK: long aluminium harvesting pole with a curved sickle blade. (bx,by) = butt end, (tx,ty) = blade end, H = holder's height
 *  (sets thickness/blade size); hook = which side the blade curls (+1 / -1 relative to the pole direction). Exported for shots
 *  that lay it on the ground (shot found). */
export function egrek(c: C2, p: Pal, bx: number, by: number, tx: number, ty: number, H: number, fill: string, hook = 1): void {
  const u = H, a: P2 = [bx, by], b: P2 = [tx, ty], ax = unit(a, b), n: P2 = [-ax[1] * hook, ax[0] * hook], Lp = Math.hypot(tx - bx, ty - by), w = Math.max(0.8, 0.0028 * u), at = (k: number) => add(a, ax, k * Lp);
  c.save(); c.fillStyle = fill; c.lineCap = "round";
  tube(c, a, at(0.5), 0.0105 * u, 0.0098 * u); tube(c, at(0.5), b, 0.0092 * u, 0.0082 * u);
  for (const k of [0.5, 0.78]) tube(c, at(k - 0.012), at(k + 0.012), 0.0135 * u, 0.0135 * u); // telescopic clamps
  tube(c, a, at(0.07), 0.0125 * u, 0.0125 * u); // rubber grip
  // sickle: socket, then a curved blade turning back toward the pole
  const s0 = add(b, ax, -0.03 * u); tube(c, s0, add(b, ax, 0.02 * u), 0.012 * u, 0.011 * u);
  const N = 16, R = 0.075 * u, base = add(b, ax, 0.015 * u), outer: P2[] = [], inner: P2[] = [];
  for (let i = 0; i <= N; i++) { const f = i / N, th = f * 2.5, cx = Math.sin(th) * R, cy = (1 - Math.cos(th)) * R, q = add(add(base, ax, cx), n, cy);
    const dir = add([0, 0], add(ax, n, 0), 0), tg: P2 = [ax[0] * Math.cos(th) + n[0] * Math.sin(th), ax[1] * Math.cos(th) + n[1] * Math.sin(th)], nn: P2 = [-(tg[1]) * hook, tg[0] * hook];
    void dir; const wd = 0.016 * u * Math.pow(1 - f, 0.8) + 0.0012 * u; outer.push(add(q, nn, -wd * 0.4)); inner.push(add(q, nn, wd)); }
  poly(c, [...outer, ...inner.reverse()]); c.fill();
  sk(c, cv(p, 0.9), w, () => { inner.reverse(); inner.forEach((q, i) => (i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]))); });                    // bevelled edge
  sk(c, isLit(p) ? "rgba(236,226,200,0.75)" : "rgba(140,160,196,0.35)", w * 0.9, () => { const q0 = add(at(0.08), n, 0.004 * u), q1 = add(at(0.96), n, 0.004 * u); seg(c, q0, q1); }); // aluminium glint
  sk(c, cv(p, 0.75), w, () => { for (const k of [0.5, 0.78]) for (const d of [-0.012, 0.012]) { const q = at(k + d); seg(c, add(q, n, 0.0135 * u), add(q, n, -0.0135 * u)); }
    for (let i = 0; i < 4; i++) { const q = at(0.015 + i * 0.016); seg(c, add(q, n, 0.0125 * u), add(q, n, -0.0125 * u)); } const q = add(b, ax, -0.01 * u); seg(c, add(q, n, 0.012 * u), add(q, n, -0.012 * u)); });
  c.restore();
}
/** cap with a towel hanging from under it over the neck and ears (estate-worker sun guard), head frame */
function towelCap(c: C2, p: Pal, F: Fr, fill: string, sw: number) {
  hd(c, F, (k) => {
    const w = Math.max(0.7, 0.003 * F.u) * k, s = sw * k; c.fillStyle = fill;
    c.beginPath(); c.moveTo(0.36, -0.42); c.quadraticCurveTo(-0.2, -0.6, -0.64, -0.36); c.quadraticCurveTo(-0.82, 0.2, -0.78 + s, 0.74); c.lineTo(-0.3 + s, 0.78); c.quadraticCurveTo(-0.16, 0.5, -0.04, 0.3);
    c.quadraticCurveTo(0.06, 0.0, 0.2, -0.28); c.closePath(); c.fill();
    sk(c, cv(p, 0.8), w, () => { c.moveTo(0.18, -0.28); c.quadraticCurveTo(0.04, 0.0, -0.06, 0.34); c.quadraticCurveTo(-0.18, 0.5, -0.3 + s, 0.76); c.moveTo(-0.76 + s, 0.68); c.lineTo(-0.32 + s, 0.72); });
    sk(c, cv(p, 0.45), w, () => { c.moveTo(-0.4, -0.3); c.quadraticCurveTo(-0.6, 0.3, -0.6 + s, 0.72); c.moveTo(-0.2, -0.2); c.quadraticCurveTo(-0.36, 0.36, -0.44 + s, 0.74); });
    sk(c, fill, w * 1.6, () => { for (let i = 0; i < 9; i++) { const f = i / 8, q = lerp2([-0.8 + s, 0.98], [-0.25 + s, 1.03], f); c.moveTo(q[0], q[1]); c.lineTo(q[0] + s * 0.4, q[1] + 0.08); } }); // fringe
  });
  capHat(c, p, F, fill, 7);
}
/** PEKERJA KEBUN SAWIT (the oil-palm worker at Parit Wakaf who heard the sound and found her; 50): long-sleeve work shirt,
 *  towel hanging from a cap over the neck, rubber boots (but kasut getah), gloves, and an EGREK (long aluminium pole, ≈ 1.6 x his height,
 *  with a curved sickle blade at the tip) carried over the shoulder (tool "egrek") or set down ("none"). Holds a water bottle with gripF "glass" in shot water. */
export type PekerjaOpt = { t: number; tool?: "egrek" | "none"; seed?: number };
export function pekerja(c: C2, p: Pal, x: number, y: number, H: number, fill: string, pose0: SidePose, o: PekerjaOpt): Joints {
  const u = H, sd = o.seed ?? 5, t = o.t, tool = o.tool ?? "none", lw = Math.max(0.8, 0.003 * u);
  const pose: SidePose = { idle: { t, seed: sd }, ...pose0 };
  const crouch = pose.sit !== undefined && pose.sit < 0.3 * u;
  if (pose.walk !== undefined && pose.stride === undefined) pose.stride = 0.95;
  if (pose.sit === undefined) y += 0.02 * u;
  const look: Look = { belly: 0.006 };
  c.save();
  let J: Joints;
  if (crouch) {
    const hs = clampN(pose.sit!, 0.17 * u, 0.3 * u); pose.sit = hs; if (pose.lean === undefined) pose.lean = 0.22;
    const T = 0.245 * u, legs = (h: P2) => {
      const f = ikLeg(h, [h[0] + 0.1 * u, -0.042 * u], T, T);
      const dy = -0.03 * u - h[1]; let B: LegS;
      if (dy < 0.95 * T) { const k: P2 = [h[0] + Math.sqrt(T * T - dy * dy), -0.03 * u]; B = { k, a: [k[0] - Math.sqrt(T * T - 0.0016 * u * u) * 0.98, -0.07 * u], ft: -1.2 }; }
      else { const b = ikLeg(h, [h[0] + 0.06 * u, -0.04 * u], T, T); B = { k: b.k, a: b.a, ft: -0.3 }; }
      return { F: { k: f.k, a: f.a, ft: -0.3 }, B };
    };
    const J0 = sideJoints(x, y, H, pose), F0: Fr = { x, y, J: J0, lift: 0, u }, lg = legs(J0.local.hip), hp = J0.local.hip;
    if (!pose.reachF && !pose.armF) { pose.reachF = toW(F0, add(lg.F.k, [0.05 * u, 0.03 * u])); if (!pose.gripF) pose.gripF = "open"; }
    if (!pose.reachB && !pose.armB) { pose.reachB = toW(F0, add(lerp2(hp, lg.B.k, 0.85), [0.03 * u, -0.03 * u])); if (!pose.gripB) pose.gripB = "open"; }
    J = figLegs(c, x, y, H, fill, look, pose, legs);
  } else {
    if (tool === "egrek" && !pose.reachB && !pose.armB) { const J0 = sideJoints(x, y, H, pose), L0 = J0.local; pose.reachB = toW({ x, y, J: J0, lift: 0, u }, [L0.sh[0] + 0.15 * u, L0.sh[1] + 0.055 * u]); if (!pose.gripB) pose.gripB = "fist"; }
    J = sideFigure(c, x, y, H, fill, look, pose);
  }
  const F: Fr = { x, y, J, lift: 0, u }, L = J.local, it = pose.idle?.t ?? t;
  const sw = pose.walk !== undefined ? 0.008 * u * Math.sin(pose.walk * 2 + 0.3) : 0.004 * u * Math.sin(it * 1.05 + sd);
  loc(c, F, () => rubberBoot(c, p, u, L.LF, fill, crouch ? 0.5 : 0.42, false));
  nearLeg(c, p, F, fill, 1, 1.08, "trouser");
  loc(c, F, () => rubberBoot(c, p, u, L.LB, fill, crouch ? 0.5 : 0.42, false, sw));
  tor(c, F, () => { // long-sleeve work shirt: collar, placket + buttons, chest pocket with flap and pen, belt + buckle, worn folds
    c.fillStyle = fill; poly(c, [[-0.04 * u, -0.032 * u], [-0.012 * u, -0.05 * u], [0.04 * u, -0.044 * u], [0.06 * u, -0.026 * u], [0.04 * u, -0.016 * u], [-0.03 * u, -0.022 * u]]); c.fill(); // collar
    sk(c, cv(p, 0.85), lw, () => { c.moveTo(-0.036 * u, -0.026 * u); c.quadraticCurveTo(0.01 * u, -0.04 * u, 0.058 * u, -0.024 * u); c.moveTo(0.05 * u, -0.02 * u); c.quadraticCurveTo(0.066 * u, 0.12 * u, 0.062 * u, 0.27 * u);
      c.moveTo(0.008 * u, 0.06 * u); c.lineTo(0.046 * u, 0.058 * u); c.lineTo(0.048 * u, 0.11 * u); c.lineTo(0.01 * u, 0.112 * u); c.closePath(); c.moveTo(0.008 * u, 0.072 * u); c.lineTo(0.046 * u, 0.07 * u);
      c.moveTo(-0.07 * u, 0.262 * u); c.lineTo(0.064 * u, 0.264 * u); c.moveTo(-0.07 * u, 0.276 * u); c.lineTo(0.064 * u, 0.278 * u); });
    c.fillStyle = cv(p, 1); for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(0.057 * u + i * 0.0012 * u, 0.0 + i * 0.06 * u, 0.0032 * u, 0, TAU); c.fill(); }
    c.fillRect(0.034 * u, 0.256 * u, 0.02 * u, 0.026 * u); c.fillStyle = fill; c.fillRect(0.039 * u, 0.261 * u, 0.01 * u, 0.016 * u); // buckle
    sk(c, cv(p, 0.9), lw * 1.3, () => { c.moveTo(0.02 * u, 0.05 * u); c.lineTo(0.021 * u, 0.068 * u); }); // pen clip
    sk(c, cv(p, 0.4), lw, () => { c.moveTo(-0.04 * u, 0.04 * u); c.quadraticCurveTo(-0.02 * u, 0.12 * u, -0.03 * u, 0.24 * u); c.moveTo(0.0, 0.14 * u); c.quadraticCurveTo(0.03 * u, 0.18 * u, 0.04 * u, 0.24 * u); c.moveTo(-0.06 * u, 0.12 * u); c.lineTo(-0.064 * u, 0.2 * u); });
  });
  // egrek on the near shoulder: rests behind the neck, near (gloved) hand grips it in front, blade high behind
  if (tool === "egrek" && !crouch) loc(c, F, () => {
    const S: P2 = [L.sh[0] - 0.01 * u, L.sh[1] - 0.034 * u], hnd = L.AB.ha, v = unit(hnd, S), a0 = add(hnd, v, -0.14 * u), tip = add(a0, v, 1.6 * u);
    c.save(); c.scale(1, 1); egrek(c, p, a0[0], a0[1], tip[0], tip[1], u, fill, -1); c.restore();
  });
  nearArm(c, p, F, fill, 1, "long");
  loc(c, F, () => { // cotton work gloves: cuff over the wrist (near hand), knuckle seam
    const A = L.AB, q = lerp2(A.el, A.ha, 0.9), fa = unit(A.el, A.ha), n: P2 = [-fa[1], fa[0]]; c.fillStyle = fill; tube(c, q, A.ha, 0.016 * u, 0.015 * u);
    sk(c, cv(p, 0.8), lw, () => { seg(c, add(q, n, 0.016 * u), add(q, n, -0.016 * u)); const h2 = add(A.ha, fa, 0.03 * u); seg(c, add(h2, n, 0.012 * u), add(h2, n, -0.012 * u)); });
  });
  towelCap(c, p, F, fill, sw / (HS * u));
  face(c, p, F, { ear: false, tache: true, fill });
  c.restore();
  return J;
}

// ---------------------------------------------------------------- SAWIT (oil palm) with sprite caches
type Spr = { cv: HTMLCanvasElement; ox: number; oy: number; bx: number; by: number };
const SPR = new Map<string, Spr>();
const mkCv = (w: number, h: number) => { const e = document.createElement("canvas"); e.width = Math.max(2, Math.ceil(w)); e.height = Math.max(2, Math.ceil(h)); return e; };
/** size bucket (sprites are rendered at >= the drawn size, steps of 26 %) */
const bucket = (v: number) => Math.pow(2, Math.ceil(Math.log2(Math.max(12, v)) * 3) / 3);
/** split an rgba() fill into an opaque colour + alpha so overlapping strokes inside a sprite don't darken */
function solid(fill: string): [string, number] {
  const m = /^rgba\(([^)]+)\)$/.exec(fill.replace(/\s/g, "")); if (!m) return [fill, 1];
  const q = m[1].split(","); return [`rgb(${q[0]},${q[1]},${q[2]})`, q.length > 3 ? parseFloat(q[3]) : 1];
}
/** one frond lying along +x (rachis with leaflet fringe). v: 0 stiff upper, 1 arching, 2 drooping, 3 dead/hanging */
function frondSprite(p: Pal, col: string, v: number, Lb: number): Spr {
  const key = `f|${p.mode}|${col}|${v}|${Lb}`; const hit = SPR.get(key); if (hit) return hit;
  const pad = 0.04 * Lb, oy = 0.3 * Lb, e = mkCv(Lb * 1.08 + pad, Lb * 0.86), g = e.getContext("2d")!;
  g.translate(pad, oy); g.lineCap = "round"; g.lineJoin = "round"; g.fillStyle = col; g.strokeStyle = col;
  const dr = [0.14, 0.32, 0.55, 0.95][v], dead = v === 3;
  const P = (s: number): P2 => [Lb * s * (1 - 0.12 * dr * s), dr * 0.48 * Lb * s * s];
  const T = (s: number) => { const a = P(Math.max(0, s - 0.01)), b = P(Math.min(1, s + 0.01)); return Math.atan2(b[1] - a[1], b[0] - a[0]); };
  // tapered rachis
  const N = 32; g.beginPath(); const top: P2[] = [], bot: P2[] = [];
  for (let i = 0; i <= N; i++) { const s = i / N, q = P(s), th = T(s), wd = Lb * (0.012 * (1 - s) + 0.0022); top.push([q[0] - Math.sin(th) * wd, q[1] + Math.cos(th) * wd]); bot.push([q[0] + Math.sin(th) * wd, q[1] - Math.cos(th) * wd]); }
  poly(g, [...top, ...bot.reverse()]); g.fill();
  // petiole spines
  g.lineWidth = Math.max(0.7, Lb * 0.003); g.beginPath(); for (let i = 0; i < 9; i++) { const s = 0.02 + i * 0.014, q = P(s), th = T(s), sd2 = i % 2 ? 1 : -1, wd = Lb * 0.012; const b0: P2 = [q[0] - Math.sin(th) * wd * sd2, q[1] + Math.cos(th) * wd * sd2]; g.moveTo(b0[0], b0[1]); g.lineTo(b0[0] + Math.cos(th + 0.7 * sd2) * Lb * 0.018, b0[1] + Math.sin(th + 0.7 * sd2) * Lb * 0.018); } g.stroke();
  // leaflets in 3 width batches (two planes + a short foreshortened row)
  for (let bt = 0; bt < 3; bt++) {
    g.beginPath(); g.lineWidth = Math.max(0.6, Lb * [0.0072, 0.0058, 0.0044][bt] * (dead ? 0.8 : 1));
    for (let i = 0; i < 58; i++) {
      const s = 0.15 + (0.84 * i) / 57, b = s < 0.45 ? 0 : s < 0.75 ? 1 : 2; if (b !== bt) continue;
      if (dead && hash(i * 3.7 + v) < 0.3) continue;
      const q = P(s), th = T(s), env = Math.sin(Math.PI * Math.min(1, (s - 0.08) / 0.95)), ln = Lb * 0.16 * (0.35 + 0.65 * env) * (0.8 + 0.4 * hash(i * 3.1 + v)) * (dead ? 0.7 : 1);
      const h1 = hash(i * 7.3 + v * 1.7), h2 = hash(i * 5.9 + v * 2.3);
      const rows: [number, number][] = dead ? [[1.25 + 0.3 * h1, 1], [1.6 + 0.3 * h2, 0.8]] : (i % 2 ? [[0.95 + 0.3 * h1, 1], [-(0.72 + 0.3 * h2), 0.85]] : [[0.95 + 0.3 * h1, 1], [-(0.72 + 0.3 * h2), 0.85], [0.4 + 0.2 * h2, 0.45]]) as [number, number][];
      for (const [da, lk] of rows) { const a = th + da, L = ln * lk, ex = q[0] + Math.cos(a) * L, ey = q[1] + Math.sin(a) * L + L * 0.24 * (1 + dr), cx = q[0] + Math.cos(a) * L * 0.55, cy = q[1] + Math.sin(a) * L * 0.55 - L * 0.03; g.moveTo(q[0], q[1]); g.quadraticCurveTo(cx, cy, ex, ey); }
    }
    g.stroke();
  }
  // carved midrib highlight
  g.beginPath(); for (let i = 1; i <= 28; i++) { const s = i / 30, q = P(s), th = T(s), wd = Lb * (0.012 * (1 - s) + 0.0022) * 0.45; const r: P2 = [q[0] + Math.sin(th) * wd, q[1] - Math.cos(th) * wd]; i > 1 ? g.lineTo(r[0], r[1]) : g.moveTo(r[0], r[1]); }
  g.strokeStyle = isLit(p) ? "rgba(228,212,178,0.55)" : "rgba(84,104,142,0.22)"; g.lineWidth = Math.max(0.7, Lb * 0.0028); g.stroke();
  const s: Spr = { cv: e, ox: pad, oy, bx: 0, by: 0 }; SPR.set(key, s); return s;
}
/** trunk with frond-base "boots", ferns, moss, roots, crown stubs, spear leaf, fruit bunches (static). Crown centre = (ox, oy), base = (bx, by). */
function trunkSprite(p: Pal, col: string, vr: number, fruit: boolean, hb: number): Spr {
  const key = `t|${p.mode}|${col}|${vr}|${fruit ? 1 : 0}|${hb}`; const hit = SPR.get(key); if (hit) return hit;
  const R = (k: number) => hash(vr * 31.7 + k * 1.93), Wd = 0.56 * hb, top = 0.36 * hb, e = mkCv(Wd, top + hb * 1.04), g = e.getContext("2d")!, LT = isLit(p);
  const ox = Wd / 2, oy = top, lean = (R(1) - 0.5) * 0.09 * hb, bend = (R(2) - 0.5) * 0.05 * hb, w = Math.max(0.7, hb * 0.0022);
  const cx = (f: number) => ox + lean * (1 - f) + bend * Math.sin(Math.PI * f), cy = (f: number) => oy + hb * (1 - f);
  const hw = (f: number) => hb * (0.052 - 0.01 * f) + hb * 0.04 * Math.pow(Math.max(0, 1 - f / 0.07), 2);
  const carve = (a: number) => (LT ? `rgba(228,212,178,${(0.55 * a).toFixed(3)})` : `rgba(84,104,142,${(0.26 * a).toFixed(3)})`);
  g.lineCap = "round"; g.lineJoin = "round"; g.fillStyle = col; g.strokeStyle = col;
  // roots + ground mound
  g.lineWidth = hb * 0.007; g.beginPath(); for (let i = 0; i < 11; i++) { const s = (i / 10 - 0.5) * 2, x0 = cx(0) + s * hw(0) * 0.8, y0 = cy(0) - hb * 0.01; g.moveTo(x0, y0 - hb * 0.02); g.quadraticCurveTo(x0 + s * hb * 0.04, y0, x0 + s * hb * (0.07 + 0.04 * R(10 + i)), cy(0) + hb * 0.004); } g.stroke();
  g.beginPath(); g.ellipse(cx(0), cy(0), hw(0) * 1.5, hb * 0.012, 0, Math.PI, 0); g.fill();
  // trunk body (bumpy edges)
  g.beginPath(); const NS = 40;
  for (let i = 0; i <= NS; i++) { const f = i / NS; g.lineTo(cx(f) - hw(f) - hb * 0.004 * Math.sin(f * 60 + vr), cy(f)); }
  for (let i = NS; i >= 0; i--) { const f = i / NS; g.lineTo(cx(f) + hw(f) + hb * 0.004 * Math.sin(f * 53 + vr * 2), cy(f)); }
  g.closePath(); g.fill();
  // bare lower trunk: ring cracks + fibres (+ a paint ring on some palms)
  const f0 = 0.15 + 0.16 * R(3);
  g.beginPath(); for (let f = 0.03; f < f0; f += 0.022 + 0.01 * hash(f * 91 + vr)) { const yy = cy(f), x0 = cx(f) - hw(f) * 0.9, x1 = cx(f) + hw(f) * 0.9, gap = hash(f * 17 + vr); g.moveTo(x0, yy); g.quadraticCurveTo(cx(f), yy + hb * 0.008, x1 - gap * hw(f) * 0.8, yy - hb * 0.002); }
  for (let i = 0; i < 5; i++) { const s = (i / 4 - 0.5) * 1.4; g.moveTo(cx(0.02) + s * hw(0.02) * 0.6, cy(0.02)); g.lineTo(cx(f0) + s * hw(f0) * 0.6, cy(f0)); }
  g.strokeStyle = carve(0.7); g.lineWidth = w; g.stroke();
  if (vr % 3 === 0) { const f = 0.07 + 0.03 * R(4); g.fillStyle = LT ? "rgba(240,232,212,0.7)" : "rgba(120,140,172,0.16)"; g.beginPath(); g.moveTo(cx(f) - hw(f), cy(f)); g.quadraticCurveTo(cx(f), cy(f) + hb * 0.012, cx(f) + hw(f), cy(f)); g.lineTo(cx(f + 0.02) + hw(f), cy(f + 0.02)); g.quadraticCurveTo(cx(f), cy(f + 0.02) + hb * 0.012, cx(f + 0.02) - hw(f), cy(f + 0.02)); g.closePath(); g.fill(); g.fillStyle = col; }
  // boots (old frond bases) in staggered rows; edge ones jut out of the silhouette
  const ferns: [number, number, number, boolean][] = [], cuts: P2[] = [], us: [P2, number][] = [];
  for (let r = 0, f = f0; f < 0.97; r++, f += 0.036 + 0.006 * hash(r * 3.3 + vr)) {
    const yy = cy(f), hwf = hw(f), sz = 0.6 + 0.6 * f, cols = r % 2 ? [-1, -0.42, 0.42, 1] : [-0.86, 0, 0.86];
    for (const k of cols) {
      const hq = hash(r * 13.1 + k * 7.7 + vr); if (hq < 0.1 && f < 0.6) continue;
      const xq = cx(f) + k * hwf * 0.92, out = Math.abs(k) > 0.8, dirx = out ? Math.sign(k) * (0.55 + 0.2 * hq) : k * 0.25, L = hb * 0.05 * sz * (0.8 + 0.4 * hq), wb = hb * 0.034 * sz;
      const tip: P2 = [xq + dirx * L, yy - L * (out ? 0.85 : 1)], nx = 1, a0: P2 = [xq - wb * 0.5 * nx, yy + wb * 0.15], a1: P2 = [xq + wb * 0.5 * nx, yy + wb * 0.15];
      g.fillStyle = col; g.beginPath(); g.moveTo(a0[0], a0[1]); g.quadraticCurveTo(xq - wb * 0.4 + dirx * L * 0.4, yy - L * 0.5, tip[0] - wb * 0.2, tip[1]); g.lineTo(tip[0] + wb * 0.22, tip[1] + wb * 0.1); g.quadraticCurveTo(xq + wb * 0.45 + dirx * L * 0.4, yy - L * 0.4, a1[0], a1[1]); g.closePath(); g.fill();
      if (!out) { us.push([[xq, yy], wb]); cuts.push(tip); }
      else cuts.push(tip);
      if (hash(r * 5.3 + k * 2.1 + vr) < 0.2 && f > 0.25 && f < 0.88) ferns.push([tip[0], tip[1] + wb * 0.2, out ? Math.sign(k) : k >= 0 ? 1 : -1, out]);
    }
  }
  // carved boot outlines (U shapes) + pale cut faces + moss stipple
  g.beginPath(); for (const [[xq, yy], wb] of us) { g.moveTo(xq - wb * 0.5, yy - wb * 0.9); g.quadraticCurveTo(xq - wb * 0.45, yy + wb * 0.2, xq, yy + wb * 0.25); g.quadraticCurveTo(xq + wb * 0.45, yy + wb * 0.2, xq + wb * 0.5, yy - wb * 0.9); }
  g.strokeStyle = carve(0.8); g.lineWidth = w; g.stroke();
  g.fillStyle = carve(0.6); for (const q of cuts) { g.beginPath(); g.ellipse(q[0], q[1] + hb * 0.002, hb * 0.009, hb * 0.0035, 0, 0, TAU); g.fill(); }
  if (LT) { g.fillStyle = "rgba(228,212,178,0.35)"; for (let i = 0; i < 70; i++) { const f = f0 + (0.95 - f0) * hash(i * 2.7 + vr), xx = cx(f) + (hash(i * 4.1 + vr) - 0.5) * 1.6 * hw(f); g.beginPath(); g.arc(xx, cy(f), hb * 0.0018, 0, TAU); g.fill(); } }
  // ferns (silhouette when sticking out, carved when over the trunk)
  for (const [fx, fy, s, out] of ferns) {
    const n = 3 + Math.floor(hash(fx) * 3);
    for (let j = 0; j < n; j++) {
      const a = -0.6 + j * 0.45 + hash(fx + j) * 0.3, L = hb * (0.05 + 0.05 * hash(fy + j)), pts: P2[] = [];
      for (let i = 0; i <= 8; i++) { const f = i / 8; pts.push([fx + s * Math.cos(a) * L * f, fy + Math.sin(a) * L * f * 0.6 + L * 0.7 * f * f]); }
      g.beginPath(); pts.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])));
      for (let i = 1; i < 8; i++) { const q = pts[i], ll = L * 0.16 * (1 - i / 9); g.moveTo(q[0], q[1]); g.lineTo(q[0] + s * ll * 0.4, q[1] - ll); g.moveTo(q[0], q[1]); g.lineTo(q[0] + s * ll * 0.5, q[1] + ll * 0.7); }
      g.strokeStyle = out ? col : carve(0.75); g.lineWidth = Math.max(0.7, hb * (out ? 0.0032 : 0.0024)); g.stroke();
    }
  }
  // crown: stubs of cut fronds radiating, spear leaf, fruit bunches
  g.fillStyle = col;
  for (let i = 0; i < 12; i++) { const a = -Math.PI - 0.3 + (i / 11) * (Math.PI + 0.6) + (R(20 + i) - 0.5) * 0.2, L = hb * (0.07 + 0.06 * R(40 + i)), wb = hb * 0.026, b0: P2 = [ox + Math.cos(a) * hb * 0.01, oy + hb * 0.03];
    const tp: P2 = [b0[0] + Math.cos(a) * L, b0[1] + Math.sin(a) * L], nx = -Math.sin(a), ny = Math.cos(a);
    g.beginPath(); g.moveTo(b0[0] + nx * wb * 0.5, b0[1] + ny * wb * 0.5); g.lineTo(tp[0] + nx * wb * 0.18, tp[1] + ny * wb * 0.18); g.lineTo(tp[0] - nx * wb * 0.22, tp[1] - ny * wb * 0.22); g.lineTo(b0[0] - nx * wb * 0.5, b0[1] - ny * wb * 0.5); g.closePath(); g.fill(); }
  g.beginPath(); g.ellipse(ox, oy + hb * 0.03, hw(1) * 1.5, hb * 0.05, 0, 0, TAU); g.fill();
  g.beginPath(); g.moveTo(ox - hb * 0.008, oy); g.quadraticCurveTo(ox - hb * 0.004, oy - hb * 0.16, ox + hb * 0.006, oy - hb * 0.3); g.quadraticCurveTo(ox + hb * 0.006, oy - hb * 0.14, ox + hb * 0.01, oy); g.closePath(); g.fill(); // spear
  g.beginPath(); g.moveTo(ox + hb * 0.01, oy + hb * 0.01); g.quadraticCurveTo(ox + hb * 0.03, oy - hb * 0.12, ox + hb * 0.07, oy - hb * 0.2); g.lineWidth = hb * 0.008; g.stroke();
  if (fruit) for (let i = 0; i < 3; i++) {
    const bx = ox + (i - 1) * hb * 0.055 + (R(60 + i) - 0.5) * hb * 0.02, by = oy + hb * (0.075 + 0.015 * (i % 2)), rx = hb * 0.036, ry = hb * 0.043, ro = (i - 1) * 0.35;
    g.fillStyle = col; g.beginPath(); g.ellipse(bx, by, rx, ry, ro, 0, TAU); g.fill();
    g.beginPath(); for (let k = 0; k < 16; k++) { const a = (k / 16) * TAU, q: P2 = [bx + Math.cos(a) * rx, by + Math.sin(a) * ry], q2: P2 = [bx + Math.cos(a) * (rx + hb * 0.012), by + Math.sin(a) * (ry + hb * 0.012)]; g.moveTo(q[0], q[1]); g.lineTo(q2[0], q2[1]); } g.lineWidth = Math.max(0.6, hb * 0.003); g.strokeStyle = col; g.stroke();
    g.beginPath(); for (let k = 0; k < 14; k++) { const a = hash(k * 3.3 + i + vr) * TAU, rr = Math.sqrt(hash(k * 7.1 + i)) * 0.8, q: P2 = [bx + Math.cos(a) * rx * rr, by + Math.sin(a) * ry * rr]; g.moveTo(q[0] + hb * 0.006, q[1]); g.arc(q[0], q[1], hb * 0.006, 0, TAU); }
    g.strokeStyle = carve(0.75); g.lineWidth = w; g.stroke();
  }
  const s: Spr = { cv: e, ox, oy, bx: cx(0), by: cy(0) }; SPR.set(key, s); return s;
}
type Frond = { a: number; L: number; v: number; back: boolean; amp: number; w: number; ph: number };
const FRONDS = new Map<number, Frond[]>();
function frondsOf(seed: number): Frond[] {
  const hit = FRONDS.get(seed); if (hit) return hit;
  const r = (k: number) => hash(seed * 17.31 + k * 0.731), n = 19 + Math.floor(r(1) * 5), out: Frond[] = [];
  for (let i = 0; i < n; i++) {
    const a = -Math.PI - 0.62 + (Math.PI + 1.24) * (i + 0.5 + (r(10 + i) - 0.5) * 0.7) / n, el = -Math.sin(a);
    const v = el > 0.62 ? 0 : el > 0.12 ? 1 : 2;
    out.push({ a, L: 0.72 + 0.3 * r(40 + i), v, back: r(70 + i) < 0.45, amp: 0.03 + 0.022 * v, w: 0.7 + 0.5 * r(100 + i), ph: r(130 + i) * TAU });
  }
  for (const [a, k] of [[1.32, 0], [1.88, 1]] as [number, number][]) if (r(160 + k) < 0.75) out.unshift({ a: a + (r(170 + k) - 0.5) * 0.25, L: 0.5 + 0.12 * r(180 + k), v: 3, back: k === 0, amp: 0.015, w: 0.6, ph: r(190 + k) * TAU }); // dead hanging fronds
  FRONDS.set(seed, out); return out;
}

/** OIL PALM (kelapa sawit), side view. (x, y) = trunk base on the ground; h = trunk height to the crown centre (crown adds ≈ 0.9 h of fronds).
 *  Trunk covered in old frond bases ("boots") with ferns growing in them; crown of ~22 arching fronds with leaflets; fruit bunches under the crown.
 *  o.sway = breeze multiplier (types.breeze). Deterministic (seed). Draw in BOTH passes with the pass fill.
 *  Fast: trunk/boots/ferns/bunches and frond shapes are cached sprites per (variant, size bucket, pass, fill); per frame only ~22 rotated drawImage. */
export type SawitOpt = { t: number; seed: number; sway?: number; fruit?: boolean };
export function sawit(c: C2, p: Pal, x: number, y: number, h: number, fill: string, o: SawitOpt): void {
  if (h < 3) return;
  const [col, al] = solid(fill), sd = o.seed, vr = Math.floor(hash(sd * 3.71 + 0.3) * 6), flip = hash(sd * 1.37 + 5) < 0.5 ? -1 : 1;
  const hb = bucket(h), sc = h / hb, T = trunkSprite(p, col, vr, !!o.fruit, hb), Lb = bucket(h);
  const crx = x + flip * (T.ox - T.bx) * sc, cry = y - h, sw = o.sway ?? 1, t = o.t, gl = sw * 0.016 * Math.sin(t * 0.37 + sd * 1.3);
  const fr = frondsOf(sd);
  c.save(); if (al < 1) c.globalAlpha *= al;
  const draw = (f: Frond) => {
    const a0 = flip > 0 ? f.a : Math.PI - f.a, rot = a0 + gl + sw * f.amp * Math.sin(t * f.w + f.ph), sp = frondSprite(p, col, f.v, Lb), k = (f.L * h) / Lb;
    c.save(); c.translate(crx + Math.cos(a0) * 0.012 * h, cry + 0.02 * h + Math.sin(a0) * 0.012 * h); c.rotate(rot); c.scale(k, Math.cos(a0) < 0 ? -k : k); c.drawImage(sp.cv, -sp.ox, -sp.oy); c.restore();
  };
  for (const f of fr) if (f.back) draw(f);
  c.save(); c.translate(x, y); c.scale(flip * sc, sc); c.drawImage(T.cv, -T.bx, -T.by); c.restore();
  for (const f of fr) if (!f.back) draw(f);
  c.restore();
}

/** water bottle (plastic, 500 ml) for shot water. (x, y) = cap; h = bottle height px (≈ 0.11 of the holder's height); ang = tilt from upright (rad); level 0..1 */
export function botol(c: C2, p: Pal, x: number, y: number, h: number, ang: number, level: number): void {
  const LT = isLit(p), w = Math.max(0.7, h * 0.02), r = 0.19 * h;
  const half: P2[] = [[0.08 * h, 0.09 * h], [0.085 * h, 0.15 * h], [r, 0.3 * h], [r, 0.42 * h], [r * 0.93, 0.47 * h], [r, 0.52 * h], [r, 0.92 * h], [r * 0.85, h], [0, h]];
  const body = () => { c.beginPath(); c.moveTo(0, 0.09 * h); half.forEach(([px, py]) => c.lineTo(px, py)); [...half].reverse().forEach(([px, py]) => c.lineTo(-px, py)); c.closePath(); };
  c.save(); c.translate(x, y); c.rotate(ang);
  body(); c.fillStyle = LT ? "rgba(226,232,234,0.42)" : "rgba(60,80,112,0.32)"; c.fill();
  if (level > 0.01) { // water stays level with the world while the bottle tilts
    c.save(); body(); c.clip(); const d = (0.1 + 0.9 * (1 - level)) * h; c.rotate(-ang); const cx = -Math.sin(ang) * d, cy = Math.cos(ang) * d;
    c.fillStyle = LT ? "rgba(150,186,204,0.5)" : "rgba(60,90,130,0.38)"; c.fillRect(cx - 2 * h, cy, 4 * h, 3 * h);
    sk(c, LT ? "rgba(250,252,252,0.8)" : "rgba(150,170,205,0.45)", w, () => { c.moveTo(cx - h, cy); c.lineTo(cx + h, cy); }); c.restore();
  }
  c.fillStyle = LT ? "rgba(238,232,214,0.85)" : "rgba(110,130,165,0.3)"; c.fillRect(-r, 0.56 * h, 2 * r, 0.2 * h); // label
  sk(c, LT ? "rgba(40,30,24,0.45)" : "rgba(5,8,14,0.5)", w, () => { c.moveTo(-r * 0.6, 0.62 * h); c.lineTo(r * 0.6, 0.62 * h); c.moveTo(-r * 0.45, 0.67 * h); c.lineTo(r * 0.3, 0.67 * h); c.moveTo(-r * 0.6, 0.71 * h); c.lineTo(r * 0.5, 0.71 * h); });
  sk(c, p.ink, w * 1.1, () => { body(); });
  sk(c, LT ? "rgba(40,30,24,0.35)" : "rgba(5,8,14,0.4)", w * 0.8, () => { for (const yy of [0.34, 0.38, 0.84, 0.88]) { c.moveTo(-r, yy * h); c.lineTo(r, yy * h); } });
  sk(c, LT ? "rgba(255,255,255,0.75)" : "rgba(170,190,220,0.4)", w * 1.4, () => { c.moveTo(-r * 0.6, 0.24 * h); c.lineTo(-r * 0.62, 0.52 * h); c.moveTo(-r * 0.62, 0.8 * h); c.lineTo(-r * 0.6, 0.92 * h); }); // highlight
  c.fillStyle = p.ink; c.fillRect(-0.1 * h, 0, 0.2 * h, 0.09 * h); // ribbed cap
  sk(c, LT ? "rgba(228,212,178,0.6)" : "rgba(84,104,142,0.35)", w * 0.8, () => { for (let i = -2; i <= 2; i++) { c.moveTo(i * 0.035 * h, 0.01 * h); c.lineTo(i * 0.035 * h, 0.08 * h); } });
  c.restore();
}

/** torch cone for any figure drawn with torch: "F"/"B" (bomba, orangKampung): origin at the lens, along the torch axis. */
export function torchConeOf(J: Joints, len: number, w: number, i: number, col: RGB = TORCH, beam = 0.8): Light | null {
  return rigTorchCone(J, len, w, i, col, beam);
}
