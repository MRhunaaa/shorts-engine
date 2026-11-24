// CAST for Horror5 "Pokok Terap". CONTRACT: exported signatures are FIXED (shot agents call them now).
// Built like horror4/cast.ts: people on the horror2 side rig (head = 0.13 H, IK reach, grips, idle life), inner detail CARVED into the
// silhouette with pale lines (lit pass = woodcut white line, dark pass = faint moon-blue). Draw order per figure:
// back props -> rig -> far foot -> clothes -> near leg/foot -> torso detail -> near arm redraw -> head gear.
// (x, y) = point on the ground under the hip (rig convention). H = standing height in px of THAT person (SIZE.remaja × adult for the teen).
import { C2, Pal, hash } from "../horror1/paint";
import { sideFigure, sideJoints, SidePose, Joints, Look, drawTorch } from "../horror2/rig";
export type { SidePose, Joints } from "../horror2/rig";
// reused, already detailed: villagers (seed variety, torch), the Malaysian bomba, torch cones, oil palm (background estates in Kelantan)
export { orangKampung, bomba, torchConeOf, sawit } from "../horror4/cast";
export type { KampungOpt, BombaOpt } from "../horror4/cast";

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
const lerp2 = (a: P2, b: P2, k: number): P2 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
const add = (a: P2, b: P2, k = 1): P2 => [a[0] + b[0] * k, a[1] + b[1] * k];
const unit = (a: P2, b: P2): P2 => { const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1; return [dx / L, dy / L]; };

function tube(c: C2, a: P2, b: P2, w0: number, w1: number) {
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
  c.beginPath(); c.moveTo(a[0] + nx * w0, a[1] + ny * w0); c.lineTo(b[0] + nx * w1, b[1] + ny * w1); c.lineTo(b[0] - nx * w1, b[1] - ny * w1); c.lineTo(a[0] - nx * w0, a[1] - ny * w0); c.closePath(); c.fill();
  c.beginPath(); c.arc(a[0], a[1], w0, 0, TAU); c.fill(); c.beginPath(); c.arc(b[0], b[1], w1, 0, TAU); c.fill();
}
function poly(c: C2, pts: P2[], close = true) { c.beginPath(); pts.forEach((q, i) => (i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]))); if (close) c.closePath(); }
function spoly(c: C2, pts: P2[]) {
  const n = pts.length, m = (i: number) => lerp2(pts[i % n], pts[(i + 1) % n], 0.5);
  c.beginPath(); c.moveTo(m(0)[0], m(0)[1]); for (let i = 1; i <= n; i++) { const q = pts[i % n], e = m(i); c.quadraticCurveTo(q[0], q[1], e[0], e[1]); } c.closePath();
}
function sk(c: C2, col: string, w: number, f: () => void) { c.beginPath(); f(); c.strokeStyle = col; c.lineWidth = w; c.lineCap = "round"; c.lineJoin = "round"; c.stroke(); }
function seg(c: C2, a: P2, b: P2) { c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); }

// ---------------------------------------------------------------- frames (same as horror4/cast.ts)
type Fr = { x: number; y: number; J: Joints; lift: number; u: number };
type LegS = { k: P2; a: P2; ft: number };
function loc(c: C2, F: Fr, fn: () => void) { c.save(); c.translate(F.x, F.y); c.scale(F.J.d, 1); fn(); c.restore(); }
function hd(c: C2, F: Fr, fn: (k: number) => void) { const L = F.J.local, s = HS * F.u; loc(c, F, () => { c.translate(L.head[0], L.head[1] - F.lift); c.rotate(L.headPitch); c.scale(s, s); fn(1 / s); }); }
function tor(c: C2, F: Fr, fn: () => void) { const L = F.J.local; loc(c, F, () => { c.translate(L.sh[0], L.sh[1]); c.rotate(L.lean); fn(); }); }
const torPt = (F: Fr, q: P2): P2 => { const L = F.J.local, a = L.lean; return [L.sh[0] + Math.cos(a) * q[0] - Math.sin(a) * q[1], L.sh[1] + Math.sin(a) * q[0] + Math.cos(a) * q[1]]; };
const hl = (F: Fr, hx: number, hy: number): P2 => { const L = F.J.local, s = HS * F.u, a = L.headPitch; return [L.head[0] + Math.cos(a) * hx * s - Math.sin(a) * hy * s, L.head[1] - F.lift + Math.sin(a) * hx * s + Math.cos(a) * hy * s]; };
const toW = (F: Fr, q: P2): P2 => [F.x + F.J.d * q[0], F.y + q[1]];
type Grip = NonNullable<SidePose["gripB"]>;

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
function rigFoot(c: C2, u: number, a: P2, ft: number) {
  c.save(); c.translate(a[0], a[1]); c.rotate(-ft);
  c.beginPath(); c.moveTo(-0.024 * u, -0.014 * u); c.quadraticCurveTo(0.02 * u, -0.02 * u, 0.06 * u, -0.006 * u); c.quadraticCurveTo(0.088 * u, 0.0, 0.082 * u, 0.012 * u);
  c.lineTo(0.03 * u, 0.016 * u); c.quadraticCurveTo(0.0, 0.01 * u, -0.026 * u, 0.016 * u); c.closePath(); c.fill(); c.restore();
}
function ikLeg(h: P2, tgt: P2, T: number, S: number): { k: P2; a: P2 } {
  let dx = tgt[0] - h[0], dy = tgt[1] - h[1]; let D = Math.hypot(dx, dy) || 1e-6; const mx = (T + S) * 0.999;
  if (D > mx) { dx *= mx / D; dy *= mx / D; D = mx; }
  const base = Math.atan2(dx, dy), a = Math.acos(clampN((T * T + D * D - S * S) / (2 * T * D), -1, 1));
  const k1: P2 = [h[0] + Math.sin(base + a) * T, h[1] + Math.cos(base + a) * T], k2: P2 = [h[0] + Math.sin(base - a) * T, h[1] + Math.cos(base - a) * T];
  return { k: k1[0] - k1[1] > k2[0] - k2[1] ? k1 : k2, a: [h[0] + dx, h[1] + dy] };
}
/** sideFigure with CUSTOM legs (ground sitting / cross-legged): rig legs clipped away, far arm restored, new legs drawn with rig widths */
function figLegs(c: C2, x: number, y: number, H: number, fill: string, look: Look, pose: SidePose, legs: (hip: P2) => { F: LegS; B: LegS }): Joints {
  const u = H, J = sideJoints(x, y, H, pose), L = J.local, hp = L.hip, lg = legs(hp), d = J.d, th = look.thin ? 0.88 : 1;
  const ex: P2[] = [[hp[0] + 0.055 * u, hp[1] - 0.045 * u], [hp[0] + 4 * u, hp[1] - 0.045 * u], [hp[0] + 4 * u, 2 * u], [hp[0] - 4 * u, 2 * u], [hp[0] - 4 * u, hp[1] + 0.032 * u], [hp[0] + 0.055 * u, hp[1] + 0.032 * u]];
  c.save(); c.translate(x, y); c.scale(d, 1); c.beginPath(); c.rect(-1e5, -1e5, 2e5, 2e5); ex.forEach((q, i) => (i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]))); c.closePath(); c.clip("evenodd");
  c.scale(d, 1); c.translate(-x, -y); sideFigure(c, x, y, H, fill, look, pose); c.restore();
  c.save(); c.translate(x, y); c.scale(d, 1); poly(c, ex); c.clip(); c.fillStyle = fill;
  const A = L.AF; tube(c, L.sh, A.el, 0.022 * u * th, 0.018 * u * th); tube(c, A.el, A.ha, 0.017 * u * th, 0.0125 * u * th);
  if (L.torchSide === "F" && L.lensL) drawTorch(c, L.lensL, A.f, 0.12 * u, fill, pose.torchOn ?? 0); drawHand(c, u, A.ha, A.f, J.gripF, L.settle);
  c.restore();
  c.save(); c.translate(x, y); c.scale(d, 1); c.fillStyle = fill;
  for (const G of [lg.F, lg.B]) { tube(c, hp, G.k, 0.032 * u * th, 0.027 * u * th); tube(c, G.k, G.a, 0.024 * u * th, 0.018 * u * th); rigFoot(c, u, G.a, G.ft); }
  c.restore();
  const Wp = (q: P2): P2 => [x + d * q[0], y + q[1]];
  const mk = (G: LegS, o: typeof L.LF) => ({ ...o, k: G.k, a: G.a, ft: G.ft });
  return { ...J, LF: { k: Wp(lg.F.k), a: Wp(lg.F.a) }, LB: { k: Wp(lg.B.k), a: Wp(lg.B.a) }, local: { ...L, LF: mk(lg.F, L.LF), LB: mk(lg.B, L.LB) } };
}

// ---------------------------------------------------------------- shared body parts
function face(c: C2, p: Pal, F: Fr, o: { shut?: number; old?: boolean; eye?: boolean; tache?: boolean; fill?: string } = {}) {
  hd(c, F, (k) => {
    const w = Math.max(0.6, 0.0028 * F.u) * k, sh = o.shut ?? 0;
    sk(c, cv(p, 0.7), w, () => { c.ellipse(-0.05, 0.03, 0.085, 0.14, 0.15, -1.9, 1.7); c.moveTo(-0.06, -0.04); c.quadraticCurveTo(-0.0, 0.02, -0.05, 0.1); });
    if (o.eye !== false) {
      sk(c, cv(p, 0.9), w * 1.1, () => { c.moveTo(0.27, -0.07 + sh * 0.02); c.quadraticCurveTo(0.33, -0.1 + sh * 0.06, 0.39, -0.06); });
      sk(c, cv(p, 0.7), w, () => { c.moveTo(0.24, -0.17); c.quadraticCurveTo(0.33, -0.2, 0.42, -0.16); c.moveTo(0.47, 0.13); c.quadraticCurveTo(0.44, 0.15, 0.45, 0.17); });
    }
    if (o.old) sk(c, cv(p, 0.5), w * 0.9, () => { c.moveTo(0.22, -0.05); c.lineTo(0.17, -0.03); c.moveTo(0.22, -0.02); c.lineTo(0.17, 0.01); c.moveTo(0.43, 0.15); c.quadraticCurveTo(0.36, 0.22, 0.37, 0.31); c.moveTo(0.3, 0.08); c.quadraticCurveTo(0.26, 0.2, 0.3, 0.33); });
    else sk(c, cv(p, 0.35), w, () => { c.moveTo(-0.02, 0.22); c.quadraticCurveTo(0.12, 0.42, 0.34, 0.43); });
    if (o.tache && o.fill) { c.fillStyle = o.fill; c.beginPath(); c.moveTo(0.37, 0.22); c.quadraticCurveTo(0.45, 0.19, 0.5, 0.235); c.lineTo(0.47, 0.25); c.quadraticCurveTo(0.42, 0.235, 0.36, 0.25); c.closePath(); c.fill(); }
  });
}
type Sleeve = "kaos" | "long" | "loose";
function nearArm(c: C2, p: Pal, F: Fr, fill: string, th: number, sleeve: Sleeve, part: "all" | "upper" | "lower" = "all", hand = true) {
  const L = F.J.local, u = F.u, A = L.AB, w = Math.max(0.8, 0.003 * u), sw = sleeve === "loose" ? 1.2 : 1;
  loc(c, F, () => {
    c.fillStyle = fill;
    if (part !== "lower") tube(c, L.sh, A.el, 0.022 * u * th * sw, 0.018 * u * th * sw);
    if (part !== "upper") tube(c, A.el, A.ha, 0.017 * u * th * sw, 0.0125 * u * th * (sw > 1 ? sw * 1.08 : 1));
    const ua = unit(L.sh, A.el), fa = unit(A.el, A.ha), nU: P2 = [-ua[1], ua[0]], nF: P2 = [-fa[1], fa[0]];
    if (sleeve !== "kaos") {
      if (part !== "upper") {
        const c0 = lerp2(A.el, A.ha, sleeve === "loose" ? 0.84 : 0.8), wc = 0.0152 * u * th * sw; c.fillStyle = fill; tube(c, c0, lerp2(A.el, A.ha, 0.97), wc, wc);
        sk(c, cv(p, 0.85), w, () => { seg(c, add(c0, nF, wc), add(c0, nF, -wc)); const c1 = lerp2(A.el, A.ha, 0.9); seg(c, add(c1, nF, wc * 0.9), add(c1, nF, -wc * 0.6)); });
        sk(c, cv(p, 0.5), w, () => { const e = A.el; c.moveTo(e[0] + nU[0] * 0.012 * u - ua[0] * 0.02 * u, e[1] + nU[1] * 0.012 * u - ua[1] * 0.02 * u); c.quadraticCurveTo(e[0] + nU[0] * 0.002 * u, e[1] + nU[1] * 0.002 * u, e[0] + nF[0] * 0.012 * u + fa[0] * 0.02 * u, e[1] + nF[1] * 0.012 * u + fa[1] * 0.02 * u); seg(c, lerp2(A.el, A.ha, 0.15), lerp2(A.el, A.ha, 0.72)); });
      }
      if (part !== "lower") sk(c, cv(p, 0.5), w, () => { seg(c, lerp2(L.sh, A.el, 0.25), lerp2(L.sh, A.el, 0.8)); });
    } else if (part !== "lower") {
      const q = lerp2(L.sh, A.el, 0.55), wq = 0.022 * u * th; c.fillStyle = fill; tube(c, lerp2(L.sh, A.el, 0.1), q, 0.025 * u * th, wq);
      sk(c, cv(p, 0.8), w, () => { seg(c, add(q, nU, wq), add(q, nU, -wq)); seg(c, add(lerp2(L.sh, A.el, 0.3), nU, wq * 0.6), add(lerp2(L.sh, A.el, 0.44), nU, -wq * 0.3)); });
    }
    const g = F.J.gripB; if (hand && part !== "upper" && g !== "torch" && L.torchSide !== "B") { c.fillStyle = fill; drawHand(c, u, A.ha, A.f, g, L.settle); }
  });
}
/** near leg redraw: trousers (crease), track pants (two side stripes + elastic cuff) or shorts */
function nearLeg(c: C2, p: Pal, F: Fr, fill: string, th: number, baggy: number, kind: "trouser" | "track" | "shorts") {
  const L = F.J.local, u = F.u, G = L.LB, hip = L.hip, w = Math.max(0.8, 0.003 * u);
  const legW = 0.032 * u * th * baggy, shinW = 0.024 * u * th * baggy;
  loc(c, F, () => {
    c.fillStyle = fill; tube(c, hip, G.k, legW, legW * 0.85);
    const ta = unit(hip, G.k), sa = unit(G.k, G.a), nT: P2 = [-ta[1], ta[0]], nS: P2 = [-sa[1], sa[0]];
    if (kind === "shorts") {
      const e = lerp2(hip, G.k, 0.85), ws = legW * 1.22; tube(c, hip, e, legW * 1.2, ws); tube(c, G.k, G.a, 0.024 * u * th, 0.018 * u * th);
      sk(c, cv(p, 0.7), w, () => { seg(c, add(e, nT, ws), add(e, nT, -ws)); seg(c, add(lerp2(hip, G.k, 0.2), nT, -legW * 0.2), add(lerp2(hip, G.k, 0.8), nT, -legW * 0.3)); });
      sk(c, cv(p, 0.4), w, () => { const k = G.k; c.moveTo(k[0] - 0.006 * u, k[1] - 0.004 * u); c.quadraticCurveTo(k[0] + 0.01 * u, k[1] + 0.006 * u, k[0] + 0.002 * u, k[1] + 0.016 * u); }); // kneecap
      return;
    }
    tube(c, G.k, G.a, shinW, shinW * 0.78);
    if (kind === "trouser") sk(c, cv(p, 0.45), w, () => { seg(c, add(lerp2(hip, G.k, 0.1), nT, -legW * 0.1), add(lerp2(hip, G.k, 0.9), nT, -legW * 0.1)); seg(c, add(lerp2(G.k, G.a, 0.1), nS, shinW * 0.2), add(lerp2(G.k, G.a, 0.9), nS, shinW * 0.1)); seg(c, add(G.k, nT, -legW * 0.7), add(add(G.k, nS, -shinW * 0.2), sa, 0.01 * u)); });
    else {
      sk(c, cv(p, 0.85), w, () => { for (const o of [-0.08, 0.14]) { seg(c, add(lerp2(hip, G.k, 0.06), nT, legW * o), add(G.k, nT, legW * o)); seg(c, add(G.k, nS, shinW * o), add(lerp2(G.k, G.a, 0.86), nS, shinW * o)); } });
      const q = lerp2(G.k, G.a, 0.9); c.fillStyle = fill; tube(c, q, lerp2(G.k, G.a, 0.99), shinW * 0.85, shinW * 0.85);
      sk(c, cv(p, 0.7), w, () => { seg(c, add(q, nS, shinW * 0.85), add(q, nS, -shinW * 0.85)); seg(c, add(G.k, nT, -legW * 0.6), add(lerp2(G.k, G.a, 0.2), nS, -shinW * 0.3)); });
    }
  });
}
function selipar(c: C2, p: Pal, u: number, a: P2, ft: number, fill: string) {
  c.save(); c.translate(a[0], a[1]); c.rotate(-ft); c.fillStyle = fill; const w = Math.max(0.7, 0.0025 * u);
  poly(c, [[-0.031 * u, 0.012 * u], [0.088 * u, 0.009 * u], [0.097 * u, 0.013 * u], [0.094 * u, 0.021 * u], [-0.03 * u, 0.023 * u], [-0.035 * u, 0.017 * u]]); c.fill();
  sk(c, cv(p, 0.7), w, () => { c.moveTo(-0.03 * u, 0.0165 * u); c.lineTo(0.093 * u, 0.0145 * u); });
  sk(c, cv(p, 0.85), w, () => { c.moveTo(0.062 * u, 0.008 * u); c.lineTo(0.05 * u, -0.004 * u); c.quadraticCurveTo(0.03 * u, -0.016 * u, 0.012 * u, -0.012 * u); });
  sk(c, cv(p, 0.55), w * 0.8, () => { for (let i = 0; i < 3; i++) { const xx = (0.07 + i * 0.006) * u; c.moveTo(xx, 0.0); c.lineTo(xx + 0.003 * u, 0.008 * u); } });
  c.restore();
}
/** black leather ankle boot (police): low shaft from `top` along the shin, heel, thick sole, laces */
function boot(c: C2, p: Pal, u: number, G: LegS, fill: string) {
  const t0 = lerp2(G.k, G.a, 0.8), sa = unit(G.k, G.a), nS: P2 = [-sa[1], sa[0]], ws = 0.026 * u, w = Math.max(0.7, 0.0026 * u);
  c.fillStyle = fill; tube(c, t0, G.a, ws, ws * 0.92);
  c.save(); c.translate(G.a[0], G.a[1]); c.rotate(-G.ft);
  c.beginPath(); c.moveTo(-0.032 * u, -0.026 * u); c.lineTo(0.022 * u, -0.026 * u); c.quadraticCurveTo(0.05 * u, -0.02 * u, 0.08 * u, -0.008 * u); c.quadraticCurveTo(0.096 * u, 0.0, 0.094 * u, 0.012 * u);
  c.lineTo(0.094 * u, 0.022 * u); c.lineTo(-0.034 * u, 0.022 * u); c.quadraticCurveTo(-0.038 * u, -0.004 * u, -0.032 * u, -0.026 * u); c.closePath(); c.fill();
  sk(c, cv(p, 0.8), w, () => { c.moveTo(-0.035 * u, 0.012 * u); c.lineTo(0.094 * u, 0.011 * u); c.moveTo(-0.012 * u, 0.012 * u); c.lineTo(-0.012 * u, 0.022 * u); });
  sk(c, cv(p, 0.65), w * 0.9, () => { for (let i = 0; i < 4; i++) { const xx = 0.012 * u + i * 0.01 * u, yy = -0.022 * u + i * 0.004 * u; c.moveTo(xx - 0.004 * u, yy - 0.002 * u); c.lineTo(xx + 0.006 * u, yy + 0.003 * u); } });
  c.fillStyle = isLit(p) ? "rgba(250,244,230,0.55)" : "rgba(130,150,190,0.25)"; c.beginPath(); c.ellipse(0.07 * u, -0.006 * u, 0.012 * u, 0.003 * u, 0.3, 0, TAU); c.fill(); // polish shine
  c.restore();
  sk(c, cv(p, 0.8), w, () => { seg(c, add(t0, nS, ws), add(t0, nS, -ws)); });
}
/** kopiah: white knitted skullcap (head frame) */
function kopiah(c: C2, p: Pal, F: Fr, fill: string) {
  hd(c, F, (k) => {
    const w = Math.max(0.7, 0.003 * F.u) * k; c.fillStyle = fill;
    c.beginPath(); c.moveTo(0.4, -0.36); c.bezierCurveTo(0.36, -0.8, -0.4, -0.86, -0.58, -0.32); c.lineTo(-0.56, -0.22); c.quadraticCurveTo(-0.08, -0.36, 0.4, -0.3); c.closePath(); c.fill();
    c.fillStyle = tn(p, 3.4); c.fill();
    sk(c, cv(p, 0.95), w, () => { c.moveTo(0.4, -0.38); c.quadraticCurveTo(-0.08, -0.44, -0.57, -0.3); });
    c.fillStyle = cv(p, 0.8); for (let r = 0; r < 3; r++) for (let i = 0; i < 9; i++) { const f = i / 8, xx = 0.34 - f * 0.88, yy = -0.47 - r * 0.1 - Math.sin(f * Math.PI) * (0.06 + r * 0.06); c.beginPath(); c.arc(xx, yy, 0.018, 0, TAU); c.fill(); }
  });
}

// ---------------------------------------------------------------- REMAJA
/** short boy hair with a small fringe and a crown tuft (head frame) */
function boyHair(c: C2, p: Pal, F: Fr, fill: string, mess: number) {
  hd(c, F, (k) => {
    const w = Math.max(0.6, 0.0026 * F.u) * k; c.fillStyle = fill;
    c.beginPath(); c.moveTo(-0.52, 0.1); c.bezierCurveTo(-0.72, -0.5, -0.12, -0.86, 0.36, -0.56); c.quadraticCurveTo(0.48, -0.46, 0.47, -0.36);
    c.quadraticCurveTo(0.42, -0.3, 0.38, -0.33); c.quadraticCurveTo(0.34, -0.26, 0.28, -0.31); c.quadraticCurveTo(0.2, -0.27, 0.16, -0.33); // fringe tips
    c.bezierCurveTo(0.04, -0.36, -0.02, -0.3, -0.06, -0.2); c.lineTo(-0.02, -0.02); c.lineTo(-0.12, 0.02); c.lineTo(-0.42, 0.16); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(-0.3, -0.7); c.quadraticCurveTo(-0.34 - 0.06 * mess, -0.84 - 0.05 * mess, -0.2, -0.78 - 0.04 * mess); c.quadraticCurveTo(-0.24, -0.74, -0.18, -0.7); c.closePath(); c.fill(); // crown tuft
    sk(c, cv(p, 0.55), w, () => { for (let i = 0; i < 7; i++) { const f = i / 6; c.moveTo(0.34 - f * 0.22, -0.52 + f * 0.04); c.quadraticCurveTo(-0.1 - f * 0.12, -0.74 + f * 0.1, -0.5 - f * 0.06, -0.2 + f * 0.26); } });
    sk(c, cv(p, 0.75), w, () => { c.moveTo(-0.04, -0.2); c.quadraticCurveTo(0.0, -0.1, -0.03, -0.02); }); // sideburn edge
  });
}
/** THE TEEN (13, never named on screen, never a readable face: side silhouette only): slim boy, t-shirt, track pants (seed%3==1: shorts),
 *  rubber sandals, short hair, a cheap digital watch. o.weak 0..1 = exhausted/confused (slumped, head down, mud on the shins, a torn hem,
 *  a leaf in the hair), o.sleep 0..1 = eyes closed, head dropped. pose.sit < 0.15 H = sits ON THE GROUND with the knees up (hugging them
 *  when weak/asleep, head on the knees when asleep = the curled memory pose). */
export type RemajaOpt = { t: number; weak?: number; sleep?: number; seed?: number };
export function remaja(c: C2, p: Pal, x: number, y: number, H: number, fill: string, pose0: SidePose, o: RemajaOpt): Joints {
  const u = H, wk = clamp01(o.weak ?? 0), sl = clamp01(o.sleep ?? 0), t = o.t, sd = o.seed ?? 2, lw = Math.max(0.8, 0.003 * u);
  const shorts = sd % 3 === 1;
  const pose: SidePose = { lean: 0.02 + 0.16 * wk, head: 0.03 + 0.28 * wk, idle: { t, seed: sd, amount: 0.75 * (1 - 0.45 * wk) }, ...pose0 };
  const ground = pose.sit !== undefined && pose.sit < 0.15 * u;
  pose.head = (pose.head ?? 0) + (ground ? 0.25 + 0.5 * sl : 0.45 * sl); pose.lean = (pose.lean ?? 0) + (ground ? 0.2 + 0.3 * sl : 0.2 * sl);
  if (sl > 0 && pose.idle) pose.idle = { ...pose.idle, amount: (pose.idle.amount ?? 1) * (1 - 0.75 * sl) };
  if (pose.walk !== undefined && pose.stride === undefined) pose.stride = 0.85 * (1 - 0.35 * wk);
  const look: Look = { thin: true };
  let J: Joints;
  c.save();
  if (ground) {
    pose.sit = Math.max(pose.sit!, 0.045 * u);
    const tuck = Math.min(1, 0.5 * wk + sl), T = 0.245 * u;
    const legs = (h: P2) => {
      const f = ikLeg(h, [h[0] + (0.31 - 0.07 * tuck) * u, -0.03 * u], T, T), b = ikLeg(h, [h[0] + (0.28 - 0.07 * tuck) * u, -0.032 * u], T, T);
      return { F: { k: f.k, a: f.a, ft: 0.02 }, B: { k: b.k, a: b.a, ft: 0.0 } };
    };
    const J0 = sideJoints(x, y, H, pose), F0: Fr = { x, y, J: J0, lift: 0, u }, lg = legs(J0.local.hip);
    const hug = tuck > 0.4;
    if (!pose.reachF && !pose.armF) { pose.reachF = toW(F0, hug ? add(lerp2(lg.F.k, lg.F.a, 0.32), [0.036 * u, 0]) : add(lg.F.k, [0.03 * u, -0.012 * u])); if (!pose.gripF) pose.gripF = hug ? "fist" : "open"; }
    if (!pose.reachB && !pose.armB) { pose.reachB = toW(F0, hug ? add(lerp2(lg.B.k, lg.B.a, 0.26), [0.034 * u, 0]) : add(lg.B.k, [0.02 * u, -0.016 * u])); if (!pose.gripB) pose.gripB = hug ? "fist" : "open"; }
    J = figLegs(c, x, y, H, fill, look, pose, legs);
  } else {
    if (pose.sit === undefined) y += 0.018 * u;
    J = sideFigure(c, x, y, H, fill, look, pose);
  }
  const F: Fr = { x, y, J, lift: 0, u }, L = J.local, it = pose.idle?.t ?? t;
  const flut = pose.walk !== undefined ? 0.006 * u * Math.sin(pose.walk * 2 + 0.5) : 0.003 * u * Math.sin(it * 1.2 + sd) * (1 - 0.7 * sl);
  loc(c, F, () => selipar(c, p, u, L.LF.a, L.LF.ft, fill));
  // far leg trouser bulk (a touch looser than the rig leg)
  if (!shorts) loc(c, F, () => { c.fillStyle = fill; tube(c, L.hip, L.LF.k, 0.034 * u, 0.028 * u); tube(c, L.LF.k, lerp2(L.LF.k, L.LF.a, 0.92), 0.025 * u, 0.02 * u); });
  nearLeg(c, p, F, fill, 0.9, shorts ? 1 : 1.08, shorts ? "shorts" : "track");
  loc(c, F, () => selipar(c, p, u, L.LB.a, L.LB.ft, fill));
  if (wk > 0.3) loc(c, F, () => { // mud splashes on the shins + feet after 30 hours in the bush
    c.fillStyle = cv(p, 0.42 * wk); for (const G of [L.LB, L.LF]) for (let i = 0; i < 9; i++) { const q = lerp2(G.k, G.a, 0.45 + 0.55 * hash(i * 3.1 + sd)); c.beginPath(); c.arc(q[0] + (hash(i * 7.7) - 0.5) * 0.03 * u, q[1], 0.0025 * u * (0.6 + hash(i)), 0, TAU); c.fill(); }
  });
  // t-shirt: loose hem flaring over the waistband, crew neck, chest print, pull folds
  tor(c, F, () => {
    c.fillStyle = fill; spoly(c, [[-0.06 * u, -0.026 * u], [-0.074 * u, 0.12 * u], [-0.08 * u + flut, 0.335 * u], [0.0 + flut, 0.345 * u], [0.068 * u + flut, 0.335 * u], [0.07 * u, 0.16 * u], [0.06 * u, 0.02 * u], [0.03 * u, -0.034 * u]]); c.fill();
    sk(c, cv(p, 0.8), lw, () => { c.moveTo(-0.012 * u, -0.034 * u); c.quadraticCurveTo(0.02 * u, 0.002 * u, 0.05 * u, -0.014 * u); c.moveTo(-0.074 * u + flut, 0.322 * u); c.quadraticCurveTo(0.0, 0.332 * u, 0.064 * u + flut, 0.322 * u); });
    sk(c, cv(p, 0.6), lw, () => { c.moveTo(0.006 * u, 0.06 * u); c.lineTo(0.05 * u, 0.06 * u); c.lineTo(0.046 * u, 0.1 * u); c.quadraticCurveTo(0.028 * u, 0.12 * u, 0.01 * u, 0.1 * u); c.closePath(); c.moveTo(0.028 * u, 0.064 * u); c.lineTo(0.028 * u, 0.112 * u); c.moveTo(0.008 * u, 0.08 * u); c.lineTo(0.048 * u, 0.08 * u); }); // crest print
    sk(c, cv(p, 0.38), lw, () => { c.moveTo(-0.03 * u, 0.05 * u); c.quadraticCurveTo(-0.005 * u, 0.12 * u, 0.006 * u, 0.2 * u); c.moveTo(0.03 * u, 0.17 * u); c.quadraticCurveTo(0.044 * u, 0.23 * u, 0.034 * u, 0.3 * u); c.moveTo(-0.05 * u, 0.2 * u); c.quadraticCurveTo(-0.04 * u, 0.26 * u, -0.056 * u, 0.31 * u); });
    if (wk > 0.4) sk(c, cv(p, 0.75 * wk), lw, () => { c.moveTo(0.02 * u + flut, 0.338 * u); c.lineTo(0.026 * u + flut, 0.31 * u); c.lineTo(0.034 * u + flut, 0.326 * u); c.lineTo(0.04 * u + flut, 0.3 * u); }); // torn hem
  });
  nearArm(c, p, F, fill, 0.88, "kaos");
  loc(c, F, () => { // cheap digital watch on the near wrist
    const A = L.AB, q = lerp2(A.el, A.ha, 0.88), fa = unit(A.el, A.ha), n: P2 = [-fa[1], fa[0]]; c.fillStyle = fill; tube(c, add(q, fa, -0.006 * u), add(q, fa, 0.006 * u), 0.016 * u, 0.016 * u);
    sk(c, cv(p, 0.85), lw, () => { seg(c, add(add(q, fa, -0.007 * u), n, 0.016 * u), add(add(q, fa, -0.007 * u), n, -0.016 * u)); seg(c, add(add(q, fa, 0.007 * u), n, 0.016 * u), add(add(q, fa, 0.007 * u), n, -0.016 * u)); });
  });
  boyHair(c, p, F, fill, wk);
  face(c, p, F, { eye: false });
  if (wk > 0.4) hd(c, F, (k) => { // a dry leaf caught in his hair
    c.fillStyle = fill; c.beginPath(); c.moveTo(-0.2, -0.74); c.quadraticCurveTo(-0.02, -0.96, 0.08, -0.82); c.quadraticCurveTo(-0.06, -0.72, -0.2, -0.74); c.fill();
    sk(c, cv(p, 0.9 * wk), Math.max(0.6, 0.0026 * F.u) * k, () => { c.moveTo(-0.2, -0.74); c.quadraticCurveTo(-0.05, -0.84, 0.08, -0.82); });
  });
  c.restore();
  return J;
}

// ---------------------------------------------------------------- USTAZ
function sarungPoly(L: Joints["local"], u: number, knee = false): P2[] {
  const hp = L.hip, F = L.LF, B = L.LB;
  const kf = Math.max(F.k[0], B.k[0]), kb = Math.min(F.k[0], B.k[0]), ky = (F.k[1] + B.k[1]) / 2;
  if (knee) return [[hp[0] - 0.082 * u, hp[1] - 0.034 * u], [hp[0] + 0.07 * u, hp[1] - 0.034 * u], [hp[0] + 0.078 * u, hp[1] + 0.07 * u], [kf + 0.04 * u, ky + 0.02 * u], [(kf + kb) / 2, ky + 0.03 * u], [kb - 0.04 * u, ky + 0.024 * u], [hp[0] - 0.09 * u, hp[1] + 0.08 * u]];
  const front = Math.max(F.a[0], B.a[0]), back = Math.min(F.a[0], B.a[0]), hy = Math.max(F.a[1], B.a[1]) - 0.012 * u;
  return [[hp[0] - 0.08 * u, hp[1] - 0.03 * u], [hp[0] + 0.07 * u, hp[1] - 0.03 * u], [hp[0] + 0.078 * u, hp[1] + 0.06 * u], [kf + 0.046 * u, ky], [front + 0.03 * u, hy],
    [(front + back) / 2, hy + 0.004 * u], [back - 0.03 * u, hy + 0.002 * u], [kb - 0.046 * u, ky + 0.01 * u], [hp[0] - 0.092 * u, hp[1] + 0.07 * u]];
}
/** robe over a cross-legged lap (local), resting on the ground */
function lapPoly(L: Joints["local"], u: number): P2[] {
  const hp = L.hip, k = L.LF.k[0] > L.LB.k[0] ? L.LF.k : L.LB.k;
  return [[hp[0] - 0.088 * u, hp[1] - 0.03 * u], [hp[0] - 0.1 * u, -0.004 * u], [hp[0] - 0.02 * u, 0.002 * u], [k[0] + 0.05 * u, 0.001 * u], [k[0] + 0.05 * u, k[1] - 0.004 * u], [k[0] + 0.01 * u, k[1] - 0.042 * u], [hp[0] + 0.07 * u, hp[1] - 0.05 * u]];
}
/** songket / chequer pattern inside a polygon */
function pattern(c: C2, p: Pal, pts: P2[], u: number, kind: "songket" | "check", a = 1) {
  const xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), w = Math.max(0.6, 0.0022 * u);
  c.save(); spoly(c, pts); c.clip();
  if (kind === "songket") {
    const s = 0.03 * u; c.beginPath();
    for (let yy = y0; yy < y1 + s; yy += s) for (let xx = x0 - s; xx < x1 + s; xx += s) { const cx = xx + ((Math.round((yy - y0) / s) % 2) * s) / 2; c.moveTo(cx, yy - s * 0.4); c.lineTo(cx + s * 0.3, yy); c.lineTo(cx, yy + s * 0.4); c.lineTo(cx - s * 0.3, yy); c.closePath(); c.moveTo(cx + s * 0.06, yy); c.arc(cx, yy, s * 0.06, 0, TAU); }
    c.strokeStyle = cv(p, 0.55 * a); c.lineWidth = w; c.stroke();
    c.beginPath(); c.moveTo(x0, y1 - 0.02 * u); c.lineTo(x1, y1 - 0.02 * u); c.moveTo(x0, y1 - 0.032 * u); c.lineTo(x1, y1 - 0.032 * u); c.strokeStyle = cv(p, 0.8 * a); c.stroke();
  } else {
    const s = 0.026 * u; c.beginPath(); for (let xx = x0 - s; xx < x1 + s; xx += s) { seg(c, [xx, y0], [xx, y1]); seg(c, [xx + 0.005 * u, y0], [xx + 0.005 * u, y1]); } for (let yy = y0; yy < y1; yy += s) { seg(c, [x0, yy], [x1, yy]); seg(c, [x0, yy + 0.005 * u], [x1, yy + 0.005 * u]); }
    c.strokeStyle = cv(p, 0.4 * a); c.lineWidth = w * 0.9; c.stroke();
  }
  c.restore();
}
/** Quran on a rehal (folding X stand), side view. (x, y) = ground centre, s = person height (rehal ≈ 0.12 s tall) */
function rehalQuran(c: C2, p: Pal, x: number, y: number, s: number, fill: string, page: number) {
  const w = Math.max(0.7, 0.0026 * s), r = 0.065 * s, ht = 0.105 * s;
  c.save(); c.fillStyle = fill; c.strokeStyle = fill; c.lineCap = "round";
  c.lineWidth = 0.009 * s; c.beginPath(); c.moveTo(x - r * 0.75, y); c.lineTo(x + r * 0.95, y - ht); c.moveTo(x + r * 0.75, y); c.lineTo(x - r * 0.95, y - ht * 0.82); c.stroke(); // X legs
  sk(c, cv(p, 0.7), w, () => { c.moveTo(x - r * 0.7, y - 0.004 * s); c.lineTo(x + r * 0.9, y - ht + 0.004 * s); c.moveTo(x, y - ht * 0.45); c.arc(x, y - ht * 0.45, 0.006 * s, 0, TAU); }); // carved grain + hinge
  // open book resting in the V: two page blocks + cover
  const bx = x, by = y - ht * 0.9, pw = 0.07 * s;
  poly(c, [[bx - pw, by + 0.006 * s], [bx, by + 0.026 * s], [bx + pw * 0.95, by - 0.012 * s], [bx + pw * 0.95, by - 0.022 * s], [bx, by + 0.012 * s], [bx - pw, by - 0.006 * s]]); c.fill();
  c.fillStyle = isLit(p) ? "rgba(246,238,216,0.9)" : "rgba(120,140,176,0.32)"; poly(c, [[bx - pw * 0.95, by - 0.004 * s], [bx, by + 0.01 * s], [bx + pw * 0.9, by - 0.02 * s], [bx + pw * 0.9, by - 0.03 * s], [bx, by + 0.0], [bx - pw * 0.95, by - 0.014 * s]]); c.fill();
  sk(c, isLit(p) ? "rgba(40,28,18,0.6)" : "rgba(5,8,14,0.5)", w * 0.8, () => { for (let i = 1; i < 6; i++) { const f = i / 6; c.moveTo(bx - pw * 0.9 * f, by + 0.008 * s - 0.012 * s * f - 0.002 * s); c.lineTo(bx - pw * 0.9 * f + 0.004 * s, by + 0.008 * s - 0.012 * s * f - 0.006 * s); c.moveTo(bx + pw * 0.85 * f, by + 0.007 * s - 0.03 * s * f); c.lineTo(bx + pw * 0.85 * f - 0.004 * s, by + 0.003 * s - 0.03 * s * f); } });
  if (page > 0.01) { c.fillStyle = isLit(p) ? "rgba(250,244,226,0.95)" : "rgba(130,150,186,0.35)"; const lift = 0.02 * s * page; poly(c, [[bx, by + 0.006 * s], [bx + pw * 0.5, by - 0.004 * s - lift], [bx + pw * 0.85, by - 0.022 * s - lift * 0.4], [bx, by + 0.002 * s]]); c.fill(); } // a page lifted by the breeze
  c.restore();
}
/** serban (wrapped turban) with its tail hanging behind (head frame) */
function serban(c: C2, p: Pal, F: Fr, fill: string, sw: number) {
  hd(c, F, (k) => {
    const w = Math.max(0.7, 0.003 * F.u) * k; c.fillStyle = fill;
    c.beginPath(); c.moveTo(-0.5, -0.32); c.quadraticCurveTo(-0.76 + sw, 0.3, -0.7 + sw * 1.6, 0.98); c.lineTo(-0.5 + sw * 1.6, 1.0); c.quadraticCurveTo(-0.52 + sw, 0.3, -0.3, -0.3); c.closePath(); c.fill(); // tail
    c.beginPath(); c.moveTo(0.44, -0.3); c.bezierCurveTo(0.56, -0.86, -0.28, -1.08, -0.62, -0.62); c.quadraticCurveTo(-0.74, -0.38, -0.6, -0.18); c.quadraticCurveTo(-0.1, -0.36, 0.44, -0.3); c.closePath(); c.fill();
    c.fillStyle = tn(p, 3); c.fill();
    sk(c, cv(p, 0.85), w, () => { for (let i = 0; i < 5; i++) { const f = i / 4; c.moveTo(0.42 - f * 0.1, -0.34 - f * 0.12); c.quadraticCurveTo(-0.1, -0.55 - f * 0.25, -0.62 + f * 0.1, -0.24 - f * 0.4); } c.moveTo(0.44, -0.32); c.quadraticCurveTo(-0.1, -0.4, -0.6, -0.2); });
    sk(c, cv(p, 0.5), w, () => { c.moveTo(-0.6 + sw * 1.4, 0.9); c.lineTo(-0.52 + sw * 1.4, 0.92); c.moveTo(-0.58 + sw * 0.6, 0.2); c.quadraticCurveTo(-0.56 + sw, 0.6, -0.6 + sw * 1.5, 0.94); });
  });
}
function beard(c: C2, p: Pal, F: Fr, fill: string, len: number, grey: boolean) {
  hd(c, F, (k) => {
    const w = Math.max(0.6, 0.0026 * F.u) * k; c.fillStyle = fill;
    c.beginPath(); c.moveTo(0.1, 0.12); c.quadraticCurveTo(0.3, 0.26, 0.4, 0.24); c.quadraticCurveTo(0.5, 0.26, 0.5, 0.33); c.quadraticCurveTo(0.52, 0.5 + len * 0.5, 0.42, 0.56 + len);
    c.quadraticCurveTo(0.28, 0.6 + len * 0.6, 0.12, 0.5); c.quadraticCurveTo(-0.02, 0.34, 0.0, 0.16); c.closePath(); c.fill();
    sk(c, cv(p, grey ? 0.8 : 0.45), w, () => { for (let i = 0; i < 6; i++) { const f = i / 5; c.moveTo(0.06 + f * 0.36, 0.22 + f * 0.04); c.quadraticCurveTo(0.12 + f * 0.33, 0.4 + len * 0.3, 0.2 + f * 0.2, 0.5 + len * (0.4 + 0.5 * f)); } });
  });
}
/** tasbih (prayer beads) hanging from a hand anchor (local), sway in rad */
function tasbih(c: C2, p: Pal, a: P2, u: number, fill: string, sway: number) {
  const L = 0.1 * u, n = 17; c.fillStyle = fill;
  const bead = (q: P2, r: number) => { c.fillStyle = fill; c.beginPath(); c.arc(q[0], q[1], r, 0, TAU); c.fill(); c.fillStyle = cv(p, 0.9); c.beginPath(); c.arc(q[0] - r * 0.3, q[1] - r * 0.3, r * 0.35, 0, TAU); c.fill(); };
  const pt = (f: number): P2 => { const ang = f * Math.PI; const dx = Math.sin(ang) * 0.022 * u - 0.011 * u, dy = (1 - Math.cos(ang)) * 0.5 * L; return [a[0] + dx * Math.cos(sway) - dy * Math.sin(sway), a[1] + dx * Math.sin(sway) + dy * Math.cos(sway)]; };
  for (let i = 0; i <= n; i++) { const f = i / n; bead(pt(f), 0.0045 * u); }
  const bot = pt(0.5), tip: P2 = [bot[0] - Math.sin(sway) * 0.035 * u, bot[1] + Math.cos(sway) * 0.035 * u];
  sk(c, fill, 0.004 * u, () => seg(c, bot, tip)); bead(add(bot, [0, 0.008 * u]), 0.006 * u);
  sk(c, fill, 0.0025 * u, () => { for (let i = -2; i <= 2; i++) seg(c, tip, [tip[0] + i * 0.003 * u - Math.sin(sway) * 0.02 * u, tip[1] + 0.02 * u]); }); // tassel
}
/** PENGAMAL PERUBATAN ISLAM (8 of them in the story): kopiah or serban, jubah or baju Melayu with songket sampin, tasbih in the near hand,
 *  beards / spectacles / a chequered shawl by seed. o.act: "stand" (default, also walking) | "read" (cross-legged on a mat, Quran on a rehal
 *  in front, head bowed, gentle rocking, lips moving) | "azan" (standing, both hands raised to the ears, head slightly up, mouth open). */
export type UstazOpt = { t: number; seed: number; act?: "stand" | "read" | "azan" };
export function ustaz(c: C2, p: Pal, x: number, y: number, H: number, fill: string, pose0: SidePose, o: UstazOpt): Joints {
  const u = H, sd = o.seed, t = o.t, act = o.act ?? "stand", r = (k: number) => hash(sd * 9.17 + k * 1.31), lw = Math.max(0.8, 0.003 * u);
  const hasSerban = r(1) < 0.4, jubah = r(2) < 0.6, hasBeard = r(3) < 0.8, specs = r(4) < 0.3, shawl = r(5) < 0.45, grey = r(7) < 0.5;
  const look: Look = { belly: r(6) < 0.5 ? 0.006 + 0.01 * r(8) : 0 };
  const pose: SidePose = { idle: { t, seed: sd, amount: act === "stand" ? 0.7 : 0.4 }, ...pose0 };
  c.save();
  let J: Joints;
  if (act === "read") {
    pose.sit = 0.065 * u; pose.lean = (pose0.lean ?? 0.22) + 0.035 * Math.sin((t * TAU) / 3.4 + sd); pose.head = pose0.head ?? 0.4; pose.jaw = 0.06 + 0.1 * (0.5 + 0.5 * Math.sin(t * 4.3 + sd * 2));
    const T = 0.245 * u, legs = (h: P2) => {
      const kF: P2 = [h[0] + T * Math.cos(0.08), h[1] + T * Math.sin(0.08)], kB: P2 = [h[0] + T * Math.cos(0.12) + 0.01 * u, h[1] + T * Math.sin(0.12)];
      const aF: P2 = [kF[0] - Math.sqrt(Math.max(0, T * T - (-0.028 * u - kF[1]) ** 2)), -0.028 * u], aB: P2 = [kB[0] - Math.sqrt(Math.max(0, T * T - (-0.026 * u - kB[1]) ** 2)) + 0.0, -0.026 * u];
      return { F: { k: kF, a: aF, ft: 0.3 }, B: { k: kB, a: aB, ft: 0.25 } };
    };
    const J0 = sideJoints(x, y, H, pose), F0: Fr = { x, y, J: J0, lift: 0, u }, hx = J0.local.hip[0];
    if (!pose.reachF && !pose.armF) { pose.reachF = toW(F0, [hx + 0.35 * u, -0.122 * u]); pose.gripF = "open"; }
    if (!pose.reachB && !pose.armB) { pose.reachB = toW(F0, [hx + 0.29 * u, -0.112 * u]); pose.gripB = "open"; }
    // prayer mat under him (sejadah): thin strip with fringes and a woven border
    loc(c, F0, () => { const m0 = hx - 0.2 * u, m1 = hx + 0.56 * u; c.fillStyle = fill; c.fillRect(m0, -0.007 * u, m1 - m0, 0.009 * u);
      sk(c, cv(p, 0.8), lw, () => { seg(c, [m0, -0.003 * u], [m1, -0.003 * u]); for (let i = 0; i < 6; i++) { seg(c, [m0 - 0.004 * u - i * 0.0, -0.006 * u + i * 0.002 * u], [m0 - 0.02 * u, -0.004 * u + i * 0.002 * u]); seg(c, [m1, -0.006 * u + i * 0.002 * u], [m1 + 0.018 * u, -0.004 * u + i * 0.002 * u]); } });
      sk(c, cv(p, 0.45), lw * 0.8, () => { for (let xx = m0 + 0.02 * u; xx < m1; xx += 0.03 * u) { c.moveTo(xx, -0.006 * u); c.lineTo(xx + 0.01 * u, 0.0); } }); });
    J = figLegs(c, x, y, H, fill, look, pose, legs);
  } else {
    if (act === "azan") {
      pose.head = pose0.head ?? -0.16; pose.lean = pose0.lean ?? -0.04; pose.jaw = 0.42 + 0.14 * Math.sin((t * TAU) / 2.6 + sd);
      if (pose.idle) pose.idle = { ...pose.idle, amount: 0.25 };
      const J0 = sideJoints(x, y, H, pose), F0: Fr = { x, y, J: J0, lift: 0, u }, ear = hl(F0, -0.02, 0.04);
      if (!pose.reachB) { pose.reachB = toW(F0, add(ear, [-0.004 * u, 0.066 * u])); pose.gripB = "open"; }
      if (!pose.reachF) { pose.reachF = toW(F0, add(ear, [0.008 * u, 0.07 * u])); pose.gripF = "open"; }
    } else if (!pose.gripB && !pose.reachB && !pose.armB) pose.gripB = "fist";
    if (pose.walk !== undefined && pose.stride === undefined) pose.stride = 0.7 + 0.12 * r(9);
    if (pose.sit === undefined) y += 0.018 * u;
    J = sideFigure(c, x, y, H, fill, look, pose);
  }
  const F: Fr = { x, y, J, lift: 0, u }, L = J.local, it = pose.idle?.t ?? t, hp = L.hip, b = (look.belly ?? 0) * u;
  const sw = pose.walk !== undefined ? 0.008 * u * Math.sin(pose.walk * 2 + 0.5) : 0.003 * u * Math.sin(it * 1.1 + sd);
  if (act !== "read") loc(c, F, () => selipar(c, p, u, L.LF.a, L.LF.ft, fill));
  // lower body: jubah skirt, or trousers + songket sampin; seated: robe over the crossed legs
  loc(c, F, () => {
    if (act === "read") { const lp = lapPoly(L, u); c.fillStyle = fill; spoly(c, lp); c.fill(); if (!jubah) pattern(c, p, lp, u, "songket"); else { c.fillStyle = tn(p, 1.4); c.fill(); }
      sk(c, cv(p, 0.6), lw, () => { const k = lp[4]; c.moveTo(hp[0] + 0.02 * u, hp[1] - 0.03 * u); c.quadraticCurveTo(k[0] - 0.06 * u, k[1] - 0.03 * u, k[0] + 0.03 * u, k[1] + 0.004 * u); c.moveTo(hp[0] - 0.04 * u, -0.004 * u); c.quadraticCurveTo(k[0] - 0.1 * u, -0.02 * u, k[0] + 0.04 * u, -0.006 * u); c.moveTo(lp[1][0] + 0.02 * u, -0.012 * u); c.lineTo(lp[3][0] - 0.01 * u, -0.01 * u); }); }
    else if (jubah) { const sp = sarungPoly(L, u); c.fillStyle = fill; spoly(c, sp); c.fill(); c.fillStyle = tn(p, 1.4); c.fill();
      const hy = Math.max(...sp.map((q) => q[1])); sk(c, cv(p, 0.7), lw, () => { c.moveTo(sp[6][0] + 0.01 * u, hy - 0.012 * u); c.lineTo(sp[4][0] - 0.004 * u, hy - 0.014 * u); for (let i = 0; i < 3; i++) { c.moveTo(hp[0] - 0.03 * u + i * 0.035 * u, hp[1] + 0.1 * u); c.quadraticCurveTo(hp[0] - 0.02 * u + i * 0.035 * u + sw, (hp[1] + hy) / 2, hp[0] - 0.04 * u + i * 0.04 * u + sw * 1.4, hy - 0.02 * u); } }); }
  });
  if (act !== "read" && !jubah) { nearLeg(c, p, F, fill, 1, 1.05, "trouser"); loc(c, F, () => { const sp = sarungPoly(L, u, true); c.fillStyle = fill; spoly(c, sp); c.fill(); pattern(c, p, sp, u, "songket"); }); }
  if (act !== "read") loc(c, F, () => selipar(c, p, u, L.LB.a, L.LB.ft, fill));
  // upper body: jubah top (to the hips) or baju Melayu (to mid-thigh) with cekak musang collar + butang
  tor(c, F, () => {
    const len = jubah ? 0.34 : act === "read" ? 0.36 : 0.45;
    const tk: P2[] = [[-0.048 * u, -0.026 * u], [-0.08 * u, 0.1 * u], [-0.088 * u + sw * 0.5, len * u], [0.0 + sw, (len + 0.01) * u], [0.084 * u + sw + b, len * u], [0.084 * u + b, 0.21 * u], [0.068 * u, 0.04 * u], [0.04 * u, -0.03 * u]];
    c.fillStyle = fill; spoly(c, tk); c.fill(); c.fillStyle = tn(p, 1.4); c.fill();
    sk(c, cv(p, 0.85), lw, () => { c.moveTo(-0.02 * u, -0.05 * u); c.quadraticCurveTo(0.02 * u, -0.04 * u, 0.05 * u, -0.05 * u); c.moveTo(-0.022 * u, -0.036 * u); c.quadraticCurveTo(0.02 * u, -0.026 * u, 0.052 * u, -0.036 * u); c.moveTo(0.05 * u, -0.04 * u); c.lineTo(0.062 * u, 0.13 * u); });
    c.fillStyle = cv(p, 1); for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(0.058 * u + i * 0.001 * u, -0.012 * u + i * 0.042 * u, 0.0035 * u, 0, TAU); c.fill(); }
    sk(c, cv(p, 0.55), lw, () => { if (jubah) { for (let i = 0; i < 7; i++) { c.moveTo(0.03 * u, -0.04 * u + i * 0.012 * u); c.arc(0.03 * u, -0.04 * u + i * 0.012 * u, 0.003 * u, 0, TAU); } c.moveTo(0.05 * u, 0.24 * u); c.lineTo(0.052 * u, 0.3 * u); } // neck embroidery, pocket slit
      else { c.moveTo(0.0, 0.05 * u); c.lineTo(0.03 * u, 0.05 * u); c.lineTo(0.03 * u, 0.09 * u); c.moveTo(-0.086 * u + sw * 0.5, (len - 0.01) * u); c.lineTo(0.082 * u + sw + b, (len - 0.01) * u); } });
    sk(c, cv(p, 0.38), lw, () => { c.moveTo(-0.04 * u, 0.12 * u); c.quadraticCurveTo(-0.02 * u, 0.24 * u, -0.05 * u, (len - 0.02) * u); c.moveTo(0.04 * u, 0.2 * u); c.quadraticCurveTo(0.05 * u, 0.28 * u, 0.04 * u, (len - 0.02) * u); });
  });
  if (shawl) tor(c, F, () => { // chequered serban cloth draped over the near shoulder, fringed ends
    const s2 = sw * 0.8, pts: P2[] = [[-0.06 * u, -0.032 * u], [0.046 * u, -0.034 * u], [0.064 * u + s2, 0.23 * u], [0.032 * u + s2, 0.236 * u], [0.018 * u, 0.02 * u], [-0.05 * u, 0.02 * u], [-0.074 * u + s2 * 0.5, 0.22 * u], [-0.098 * u + s2 * 0.5, 0.212 * u]];
    c.fillStyle = fill; poly(c, pts); c.fill(); c.save(); poly(c, pts); c.clip(); pattern(c, p, pts, u, "check", 1.3); c.restore();
    sk(c, cv(p, 0.7), lw * 0.8, () => { for (let i = 0; i < 5; i++) { seg(c, [0.034 * u + s2 + i * 0.007 * u, 0.234 * u], [0.034 * u + s2 * 1.4 + i * 0.007 * u, 0.256 * u]); seg(c, [-0.096 * u + s2 * 0.5 + i * 0.005 * u, 0.212 * u], [-0.096 * u + s2 * 0.8 + i * 0.005 * u, 0.232 * u]); } });
  });
  nearArm(c, p, F, fill, 1, jubah ? "loose" : "long", "all", act !== "read");
  if (act === "stand") loc(c, F, () => tasbih(c, p, add(J.anchBL, [0.004 * u, 0.012 * u]), u, fill, (pose.walk !== undefined ? 0.25 * Math.sin(pose.walk + 0.6) : 0.06 * Math.sin(it * 1.3 + sd))));
  if (act === "read") {
    loc(c, F, () => { rehalQuran(c, p, hp[0] + 0.32 * u, 0, u, fill, Math.pow(Math.max(0, Math.sin(t * 0.7 + sd)), 8)); c.fillStyle = fill; const A = L.AB; drawHand(c, u, A.ha, A.f, "open", L.settle); });
    loc(c, F, () => { const A = L.AB; tasbih(c, p, add(A.ha, [-0.01 * u, 0.0]), u * 0.7, fill, 0.2); });
  }
  if (hasBeard) beard(c, p, F, fill, 0.08 + 0.3 * r(10), grey);
  face(c, p, F, { old: grey, tache: true, fill, eye: true });
  if (specs) hd(c, F, (k) => sk(c, cv(p, 0.9), Math.max(0.7, 0.003 * F.u) * k, () => { c.ellipse(0.33, -0.07, 0.09, 0.065, 0, 0, TAU); c.moveTo(0.24, -0.08); c.lineTo(-0.04, -0.06); }));
  if (hasSerban) serban(c, p, F, fill, sw / (HS * u)); else kopiah(c, p, F, fill);
  c.restore();
  return J;
}

// ---------------------------------------------------------------- POLIS (PDRM)
function policeCap(c: C2, p: Pal, F: Fr, fill: string, peaked: boolean) {
  hd(c, F, (k) => {
    const w = Math.max(0.7, 0.003 * F.u) * k; c.fillStyle = fill;
    if (peaked) {
      c.beginPath(); c.moveTo(0.5, -0.36); c.lineTo(0.62, -0.78); c.quadraticCurveTo(0.1, -0.92, -0.62, -0.7); c.lineTo(-0.58, -0.34); c.closePath(); c.fill(); // crown + band
      c.beginPath(); c.moveTo(0.44, -0.38); c.quadraticCurveTo(0.7, -0.38, 0.84, -0.27); c.lineTo(0.8, -0.24); c.quadraticCurveTo(0.6, -0.3, 0.42, -0.3); c.closePath(); c.fill(); // visor
      c.fillStyle = isLit(p) ? "rgba(236,228,206,0.55)" : "rgba(110,130,170,0.25)"; for (let i = 0; i < 8; i++) for (let j = 0; j < 2; j++) if ((i + j) % 2 === 0) c.fillRect(-0.56 + i * 0.13, -0.5 + j * 0.07, 0.13, 0.07); // chequered band
      sk(c, cv(p, 0.85), w, () => { c.moveTo(0.52, -0.5); c.lineTo(-0.58, -0.5); c.moveTo(0.5, -0.36); c.lineTo(-0.58, -0.36); c.moveTo(0.44, -0.36); c.quadraticCurveTo(0.66, -0.36, 0.8, -0.27); c.moveTo(0.44, -0.32); c.quadraticCurveTo(0.1, -0.2, -0.1, -0.24); });
      c.fillStyle = cv(p, 1.2); c.beginPath(); for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU, rr = i % 2 ? 0.05 : 0.1; c.lineTo(0.38 + Math.cos(a) * rr, -0.64 + Math.sin(a) * rr); } c.closePath(); c.fill(); // crest badge
    } else {
      c.beginPath(); c.moveTo(0.44, -0.33); c.bezierCurveTo(0.42, -0.78, -0.1, -0.88, -0.42, -0.72); c.bezierCurveTo(-0.62, -0.56, -0.66, -0.32, -0.62, -0.2); c.lineTo(0.1, -0.3); c.closePath(); c.fill();
      c.beginPath(); c.moveTo(0.36, -0.38); c.quadraticCurveTo(0.62, -0.42, 0.88, -0.32); c.lineTo(0.86, -0.27); c.quadraticCurveTo(0.6, -0.31, 0.4, -0.27); c.closePath(); c.fill();
      sk(c, cv(p, 0.8), w, () => { c.moveTo(0.4, -0.36); c.quadraticCurveTo(0.6, -0.39, 0.84, -0.3); c.moveTo(0.1, -0.86); c.quadraticCurveTo(0.25, -0.6, 0.4, -0.36); c.rect(-0.12, -0.62, 0.36, 0.12); });
      c.fillStyle = cv(p, 1); c.beginPath(); c.arc(0.06, -0.56, 0.04, 0, TAU); c.fill();
    }
  });
}
/** POLIS (PDRM officer): dark-blue uniform, cap with badge (seed: peaked service cap with chequered band, or patrol cap), epaulettes, chest
 *  crest + name tag, shoulder radio mic, duty belt with radio, baton, cuff pouch, trousers, polished boots, torch (o.torch). */
export type PolisOpt = { t: number; seed: number; torch?: boolean };
export function polis(c: C2, p: Pal, x: number, y: number, H: number, fill: string, pose0: SidePose, o: PolisOpt): Joints {
  const u = H, sd = o.seed, t = o.t, r = (k: number) => hash(sd * 6.13 + k * 1.9), lw = Math.max(0.8, 0.003 * u);
  const pose: SidePose = { idle: { t, seed: sd }, ...(o.torch ? { torch: "F" as const, torchOn: 1 } : {}), ...pose0 };
  if (pose.walk !== undefined && pose.stride === undefined) pose.stride = 0.95 + 0.1 * r(1);
  if (pose.sit === undefined) y += 0.02 * u;
  const look: Look = { belly: r(2) < 0.5 ? 0.004 + 0.01 * r(3) : 0 };
  c.save();
  const J = sideFigure(c, x, y, H, fill, look, pose), F: Fr = { x, y, J, lift: 0, u }, L = J.local, it = pose.idle?.t ?? t, b = (look.belly ?? 0) * u;
  const sw = pose.walk !== undefined ? 0.004 * u * Math.sin(pose.walk * 2 + 0.4) : 0;
  loc(c, F, () => boot(c, p, u, L.LF, fill));
  nearLeg(c, p, F, fill, 1, 1.04, "trouser");
  loc(c, F, () => boot(c, p, u, L.LB, fill));
  tor(c, F, () => {
    c.fillStyle = fill; poly(c, [[-0.042 * u, -0.032 * u], [-0.012 * u, -0.05 * u], [0.042 * u, -0.044 * u], [0.062 * u, -0.026 * u], [0.04 * u, -0.014 * u], [-0.03 * u, -0.022 * u]]); c.fill(); // collar
    sk(c, cv(p, 0.85), lw, () => { c.moveTo(-0.038 * u, -0.026 * u); c.quadraticCurveTo(0.01 * u, -0.04 * u, 0.06 * u, -0.024 * u); c.moveTo(0.052 * u, -0.02 * u); c.quadraticCurveTo(0.068 * u + b * 0.4, 0.12 * u, 0.064 * u + b, 0.25 * u); // placket
      for (const px of [-0.002, 0.034]) { c.rect(px * u, 0.055 * u, 0.026 * u, 0.044 * u); c.moveTo(px * u - 0.001 * u, 0.066 * u); c.lineTo(px * u + 0.027 * u, 0.066 * u); } // two chest pockets with flaps
      c.moveTo(-0.07 * u, 0.25 * u); c.lineTo(0.066 * u + b, 0.252 * u); c.moveTo(-0.07 * u, 0.29 * u); c.lineTo(0.066 * u + b, 0.29 * u); }); // duty belt
    c.fillStyle = cv(p, 1); for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(0.058 * u + i * 0.002 * u, 0.0 + i * 0.06 * u, 0.003 * u, 0, TAU); c.fill(); }
    c.beginPath(); c.arc(0.047 * u, 0.06 * u, 0.0028 * u, 0, TAU); c.arc(0.011 * u, 0.06 * u, 0.0028 * u, 0, TAU); c.fill();
    c.fillRect(0.004 * u, 0.04 * u, 0.026 * u, 0.007 * u); // name tag
    c.beginPath(); for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU, rr = i % 2 ? 0.006 * u : 0.012 * u; c.lineTo(0.045 * u + Math.cos(a) * rr, 0.03 * u + Math.sin(a) * rr); } c.closePath(); c.fill(); // PDRM crest
    c.fillRect(0.03 * u, 0.256 * u, 0.022 * u, 0.03 * u); c.fillStyle = fill; c.fillRect(0.035 * u, 0.261 * u, 0.012 * u, 0.02 * u); // buckle
    // radio pouch at the back hip with antenna, cuff pouch, epaulette with button, shoulder mic on a coiled cord
    c.fillStyle = fill; c.fillRect(-0.098 * u, 0.235 * u, 0.034 * u, 0.06 * u); sk(c, fill, 0.004 * u, () => { c.moveTo(-0.09 * u, 0.236 * u); c.lineTo(-0.096 * u, 0.18 * u); });
    sk(c, cv(p, 0.8), lw, () => { c.rect(-0.098 * u, 0.235 * u, 0.034 * u, 0.06 * u); c.moveTo(-0.094 * u, 0.25 * u); c.lineTo(-0.068 * u, 0.25 * u); c.rect(0.0, 0.26 * u, 0.024 * u, 0.026 * u); });
    c.fillStyle = fill; c.fillRect(-0.04 * u, -0.036 * u, 0.07 * u, 0.012 * u); sk(c, cv(p, 0.9), lw, () => { c.rect(-0.04 * u, -0.036 * u, 0.07 * u, 0.012 * u); }); c.fillStyle = cv(p, 1); c.beginPath(); c.arc(0.022 * u, -0.03 * u, 0.0035 * u, 0, TAU); c.fill();
    c.fillStyle = fill; c.fillRect(0.054 * u, 0.01 * u, 0.016 * u, 0.026 * u); sk(c, cv(p, 0.85), lw, () => { c.rect(0.054 * u, 0.01 * u, 0.016 * u, 0.026 * u); });
    sk(c, cv(p, 0.5), lw * 0.8, () => { for (let i = 0; i <= 12; i++) { const f = i / 12, q: P2 = [0.06 * u - f * 0.1 * u + Math.sin(f * 22) * 0.004 * u, 0.036 * u + f * 0.2 * u]; i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); } });
    sk(c, cv(p, 0.38), lw, () => { c.moveTo(-0.04 * u, 0.04 * u); c.quadraticCurveTo(-0.02 * u, 0.12 * u, -0.03 * u, 0.23 * u); c.moveTo(0.0, 0.13 * u); c.quadraticCurveTo(0.03 * u, 0.18 * u, 0.04 * u, 0.24 * u); });
  });
  loc(c, F, () => { // baton hanging at the near hip
    const q0 = torPt(F, [0.0, 0.29 * u]), q1: P2 = [q0[0] - 0.03 * u + sw, q0[1] + 0.2 * u]; c.fillStyle = fill; tube(c, q0, q1, 0.009 * u, 0.008 * u);
    sk(c, cv(p, 0.8), lw, () => { seg(c, lerp2(q0, q1, 0.08), add(lerp2(q0, q1, 0.08), [0.02 * u, 0])); seg(c, add(q0, [-0.004 * u, 0]), add(q1, [-0.004 * u, 0])); });
  });
  nearArm(c, p, F, fill, 1, "long");
  loc(c, F, () => { const A = L.AB, ua = unit(L.sh, A.el), n: P2 = [-ua[1], ua[0]]; // corporal chevrons on the upper sleeve
    sk(c, cv(p, 0.95), lw * 1.2, () => { for (let i = 0; i < 3; i++) { const q = lerp2(L.sh, A.el, 0.32 + i * 0.07); c.moveTo(q[0] + n[0] * 0.02 * u, q[1] + n[1] * 0.02 * u); c.lineTo(q[0] + ua[0] * 0.012 * u, q[1] + ua[1] * 0.012 * u); c.lineTo(q[0] - n[0] * 0.02 * u, q[1] - n[1] * 0.02 * u); } }); });
  policeCap(c, p, F, fill, r(4) < 0.55);
  face(c, p, F, { tache: r(5) < 0.6, fill });
  c.restore();
  return J;
}

/** hurricane lantern (pelita minyak tanah) hanging from (x, y) = top of the handle loop; s = total height (≈ 0.17 of the carrier).
 *  Symmetric (built as one half mirrored). glow 0..1 lights the globe + flame. Extra helper, not part of the fixed contract. */
export function lantern(c: C2, p: Pal, x: number, y: number, s: number, fill: string, glow: number, t = 0): void {
  const sym = (pts: P2[]) => { c.beginPath(); c.moveTo(0, pts[0][1]); pts.forEach(([px, py]) => c.lineTo(px, py)); [...pts].reverse().forEach(([px, py]) => c.lineTo(-px, py)); c.closePath(); c.fill(); };
  c.save(); c.translate(x, y); c.fillStyle = fill; c.strokeStyle = fill; c.lineCap = "round";
  c.lineWidth = s * 0.03; c.beginPath(); c.moveTo(-0.22 * s, 0.34 * s); c.quadraticCurveTo(-0.24 * s, 0.0, 0, 0); c.quadraticCurveTo(0.24 * s, 0.0, 0.22 * s, 0.34 * s); c.stroke(); // bail handle
  sym([[0.06 * s, 0.14 * s], [0.18 * s, 0.22 * s], [0.2 * s, 0.27 * s], [0.12 * s, 0.3 * s]]); // cap
  c.fillStyle = isLit(p) ? `rgba(246,236,206,${0.3 + 0.6 * glow})` : `rgba(90,110,150,${0.25 + 0.2 * glow})`; sym([[0.12 * s, 0.3 * s], [0.2 * s, 0.42 * s], [0.21 * s, 0.6 * s], [0.14 * s, 0.7 * s]]); // globe
  if (glow > 0.01) { const fl = 1 + 0.06 * Math.sin(t * 6.1) + 0.04 * Math.sin(t * 9.7); c.fillStyle = `rgba(255,236,170,${0.5 + 0.5 * glow})`; c.beginPath(); c.ellipse(0, 0.55 * s, 0.035 * s, 0.07 * s * fl, 0, 0, TAU); c.fill(); c.fillStyle = `rgba(255,252,236,${glow})`; c.beginPath(); c.ellipse(0, 0.57 * s, 0.015 * s, 0.035 * s * fl, 0, 0, TAU); c.fill(); }
  c.fillStyle = fill; for (const gx of [-0.2, 0.2]) c.fillRect(gx * s - 0.012 * s, 0.32 * s, 0.024 * s, 0.38 * s); // guard wires
  c.fillRect(-0.21 * s, 0.48 * s, 0.42 * s, 0.018 * s);
  sym([[0.16 * s, 0.7 * s], [0.26 * s, 0.76 * s], [0.27 * s, 0.94 * s], [0.22 * s, 1.0 * s]]); // fuel tank
  c.fillRect(0.2 * s, 0.72 * s, 0.06 * s, 0.04 * s); // wick knob
  if (isLit(p)) sk(c, "rgba(228,212,178,0.6)", Math.max(0.7, s * 0.012), () => { c.moveTo(-0.2 * s, 0.84 * s); c.lineTo(0.2 * s, 0.84 * s); c.moveTo(-0.1 * s, 0.24 * s); c.lineTo(0.1 * s, 0.24 * s); });
  c.restore();
}

// ---------------------------------------------------------------- POKOK TERAP with sprite caches (geometry in tree-height units: base (0,0), up = -y)
type TSpr = { cv: HTMLCanvasElement; ox: number; oy: number; ppu: number };
const TSPR = new Map<string, TSpr>();
const mkCv = (w: number, h: number) => { const e = document.createElement("canvas"); e.width = Math.max(2, Math.ceil(w)); e.height = Math.max(2, Math.ceil(h)); return e; };
const bucket = (v: number) => Math.pow(2, Math.ceil(Math.log2(Math.max(12, v)) * 3) / 3);
function solid(fill: string): [string, number] {
  const m = /^rgba\(([^)]+)\)$/.exec(fill.replace(/\s/g, "")); if (!m) return [fill, 1];
  const q = m[1].split(","); return [`rgb(${q[0]},${q[1]},${q[2]})`, q.length > 3 ? parseFloat(q[3]) : 1];
}
/** sprite in h-units: region [x0,x1]×[y0,y1] rendered at hb px per unit (capped at 2600 px on the long side) */
function tsprite(key: string, hb: number, x0: number, x1: number, y0: number, y1: number, fn: (g: C2, px: number) => void): TSpr {
  const hit = TSPR.get(key); if (hit) return hit;
  const ppu = hb * Math.min(1, 2600 / (hb * Math.max(x1 - x0, y1 - y0))), e = mkCv((x1 - x0) * ppu, (y1 - y0) * ppu), g = e.getContext("2d")!;
  g.translate(-x0 * ppu, -y0 * ppu); g.scale(ppu, ppu); g.lineCap = "round"; g.lineJoin = "round"; fn(g, 1 / ppu);
  const s: TSpr = { cv: e, ox: -x0 * ppu, oy: -y0 * ppu, ppu }; TSPR.set(key, s); return s;
}
type Butt = { s: number; top: number; reach: number }; type FBut = { x0: number; top: number; w: number };
type Clump = { x: number; y: number; sz: number; v: number; rot: number; rim: boolean; back: boolean; ph: number };
type Vine = { x: number; y: number; len: number; ph: number };
type TGeo = { lean: number; bend: number; side: Butt[]; front: FBut[]; clumps: Clump[]; vines: Vine[]; limbs: [P2, P2, P2, number][] };
const TGEO = new Map<number, TGeo>();
function terapGeo(sd: number): TGeo {
  const hit = TGEO.get(sd); if (hit) return hit;
  const r = (k: number) => hash(sd * 13.7 + k * 0.913);
  const side: Butt[] = [{ s: -1, top: 0.2 + 0.03 * r(1), reach: 0.22 + 0.04 * r(2) }, { s: -1, top: 0.12 + 0.03 * r(3), reach: 0.15 + 0.03 * r(4) }, { s: 1, top: 0.22 + 0.03 * r(5), reach: 0.25 + 0.04 * r(6) }, { s: 1, top: 0.11 + 0.03 * r(7), reach: 0.13 + 0.03 * r(8) }];
  const front: FBut[] = [{ x0: -0.08, top: 0.13 + 0.02 * r(9), w: 0.055 }, { x0: 0.09, top: 0.145 + 0.02 * r(10), w: 0.06 }];
  const clumps: Clump[] = [], N = 54, cx = 0, cy = -0.745, rx = 0.37, ry = 0.235;
  for (let i = 0; i < N; i++) {
    const a = i * 2.39996 + r(20), rr = Math.sqrt((i + 0.5) / N), x = cx + Math.cos(a) * rr * rx * (1 + 0.08 * Math.sin(a * 3 + sd)), y = cy + Math.sin(a) * rr * ry * (1 + 0.1 * Math.cos(a * 2 + sd));
    clumps.push({ x, y, sz: 0.13 * (0.8 + 0.45 * hash(i * 3.3 + sd)), v: Math.floor(hash(i * 5.1 + sd) * 4), rot: Math.atan2(y - cy, x - cx) + Math.PI / 2 + (hash(i * 7.9) - 0.5) * 0.8, rim: rr > 0.74, back: hash(i * 2.2 + sd) < 0.4, ph: hash(i * 9.4) * TAU });
  }
  for (let i = 0; i < 5; i++) { const a = Math.PI * (0.15 + 0.7 * (i / 4)); clumps.push({ x: Math.cos(a) * 0.34 * (i % 2 ? 1 : 0.9), y: -0.56 + 0.02 * r(30 + i), sz: 0.1, v: i % 4, rot: (i - 2) * 0.4, rim: true, back: false, ph: r(40 + i) * TAU }); } // low hanging sprays
  const vines: Vine[] = [[-0.2, -0.56, 0.24], [-0.1, -0.53, 0.32], [0.16, -0.55, 0.2], [0.26, -0.58, 0.28], [0.04, -0.52, 0.14]].map(([x, y, len], i) => ({ x, y, len: len * (0.85 + 0.3 * r(50 + i)), ph: r(60 + i) * TAU }));
  const fx = 0.006 * (r(11) - 0.5), fy = -0.47;
  const limbs: [P2, P2, P2, number][] = [[[fx, fy], [-0.12, -0.6], [-0.24, -0.74], 0.024], [[fx, fy], [0.1, -0.6], [0.25, -0.76], 0.022], [[fx, fy], [0.0, -0.66], [0.03, -0.9], 0.026], [[fx - 0.004, -0.4], [0.12, -0.46], [0.27, -0.6], 0.014], [[fx, -0.44], [-0.14, -0.5], [-0.3, -0.62], 0.013]];
  const g: TGeo = { lean: 0.012 * (r(12) - 0.5), bend: 0.012 * (r(13) - 0.5), side, front, clumps, vines, limbs };
  TGEO.set(sd, g); return g;
}
const tcx = (G: TGeo, f: number) => G.lean * f + G.bend * Math.sin(Math.PI * f / 0.5);
const thw = (f: number) => 0.034 - 0.012 * (f / 0.5) + 0.03 * Math.pow(Math.max(0, 1 - f / 0.16), 2);
const carveT = (LT: boolean, a: number) => (LT ? `rgba(228,212,178,${(0.58 * a).toFixed(3)})` : `rgba(84,104,142,${(0.28 * a).toFixed(3)})`);
/** big leathery terap leaves in a cluster around (0,0), sz = clump diameter (h-units) */
function clumpDraw(g: C2, LT: boolean, col: string, v: number, sz: number, px: number) {
  const n = 15 + v * 2, lw = Math.max(px * 0.8, sz * 0.012);
  g.fillStyle = col; g.beginPath(); g.ellipse(0, 0, sz * 0.3, sz * 0.24, 0, 0, TAU); g.fill();
  const veins: [number, number, number, number][] = [];
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (hash(i * 3.7 + v) - 0.5) * 3.6, L = sz * (0.26 + 0.14 * hash(i * 1.9 + v)), wd = L * 0.4, bx = Math.cos(a) * sz * 0.08, by = Math.sin(a) * sz * 0.06, lobed = hash(i * 8.1 + v) < 0.22;
    g.save(); g.translate(bx, by); g.rotate(a + Math.PI / 2 + 0.25 * (hash(i * 4.4) - 0.5)); g.fillStyle = col; g.beginPath();
    if (lobed) { g.moveTo(0, 0); g.quadraticCurveTo(-wd * 1.3, -L * 0.45, -wd * 0.9, -L * 0.85); g.quadraticCurveTo(-wd * 0.3, -L * 0.55, 0, -L * 1.05); g.quadraticCurveTo(wd * 0.3, -L * 0.55, wd * 0.9, -L * 0.85); g.quadraticCurveTo(wd * 1.3, -L * 0.45, 0, 0); }
    else { g.moveTo(0, 0); g.quadraticCurveTo(-wd, -L * 0.45, 0, -L); g.quadraticCurveTo(wd, -L * 0.45, 0, 0); }
    g.fill(); g.restore(); veins.push([bx, by, a, L]);
  }
  g.beginPath();
  for (const [bx, by, a, L] of veins) { const ca = Math.cos(a), sa = Math.sin(a), nx = -sa, ny = ca; g.moveTo(bx + ca * L * 0.08, by + sa * L * 0.08); g.lineTo(bx + ca * L * 0.9, by + sa * L * 0.9);
    for (let j = 1; j < 4; j++) { const q = j / 4.4, mx = bx + ca * L * q, my = by + sa * L * q; for (const s of [-1, 1]) { g.moveTo(mx, my); g.lineTo(mx + ca * L * 0.1 + nx * s * L * 0.15, my + sa * L * 0.1 + ny * s * L * 0.15); } } }
  g.strokeStyle = carveT(LT, 0.75); g.lineWidth = lw; g.stroke();
}
/** POKOK TERAP (Artocarpus odoratissimus / elasticus, ≈ 9 m in the story): straight pale trunk with big plank BUTTRESS ROOTS forming dark
 *  pockets at the base (a child-sized hollow between the two front buttresses at x ≈ 0 .. -0.07 h), lichen + moss, a bird's-nest fern in the
 *  fork, a dense rounded crown of large leathery (some lobed) leaves, spiky terap fruit, hanging lianas. (x, y) = trunk base; h = total
 *  height (a 1.6 m adult = h × 0.18). o.sway = breeze multiplier. Static parts are sprites cached per (pass, colour, size bucket);
 *  per frame only ~25 rim clumps + 5 vines are drawn. */
export type TerapOpt = { t: number; seed?: number; sway?: number };
export function terap(c: C2, p: Pal, x: number, y: number, h: number, fill: string, o: TerapOpt): void {
  if (h < 4) return;
  const [col, al] = solid(fill), sd = o.seed ?? 1, sw = o.sway ?? 1, t = o.t, G = terapGeo(sd), LT = isLit(p), hb = bucket(h), kk = `${p.mode}|${col}|${sd}|${hb}`;
  const base = tsprite("b|" + kk, hb, -0.4, 0.4, -0.82, 0.06, (g, px) => terapBase(g, LT, col, G, px));
  const crown = tsprite("c|" + kk, hb, -0.5, 0.5, -1.02, -0.4, (g, px) => terapCrown(g, LT, col, G, px, sd));
  const cb = bucket(0.16 * h), cl = [0, 1, 2, 3].map((v) => tsprite(`l|${p.mode}|${col}|${v}|${cb}`, cb / 0.16, -0.1, 0.1, -0.1, 0.1, (g, px) => clumpDraw(g, LT, col, v, 0.16, px)));
  const put = (S: TSpr) => { c.save(); c.translate(x, y); c.scale(h / S.ppu, h / S.ppu); c.drawImage(S.cv, -S.ox, -S.oy); c.restore(); };
  const gl = sw * 0.006 * Math.sin(t * 0.37 + sd);
  const clump = (q: Clump) => { const S = cl[q.v], k = (q.sz / 0.16) * (h / S.ppu), wob = sw * (0.04 * Math.sin(t * 0.9 + q.ph) + 0.02 * Math.sin(t * 2.1 + q.ph * 2)) * (q.y < -0.6 ? 1 : 0.6);
    c.save(); c.translate(x + (q.x + gl * (-q.y)) * h, y + q.y * h); c.rotate(q.rot + wob); c.scale(k, k); c.drawImage(S.cv, -S.ox, -S.oy); c.restore(); };
  c.save(); if (al < 1) c.globalAlpha *= al;
  for (const q of G.clumps) if (q.rim && q.back) clump(q);
  put(base);
  c.save(); c.translate(x, y - 0.46 * h); c.rotate(gl * 0.5); c.translate(-x, -(y - 0.46 * h)); put(crown); c.restore();
  for (const q of G.clumps) if (q.rim && !q.back) clump(q);
  // hanging lianas: slow pendulum, small leaves along them
  c.strokeStyle = col; c.fillStyle = col; c.lineCap = "round";
  for (const v of G.vines) {
    const ax = x + v.x * h, ay = y + v.y * h, L = v.len * h, dx = sw * 0.012 * h * Math.sin(t * 0.6 + v.ph);
    c.lineWidth = Math.max(0.8, 0.0028 * h); c.beginPath(); c.moveTo(ax, ay); c.quadraticCurveTo(ax + dx * 0.3 + 0.01 * h, ay + L * 0.5, ax + dx, ay + L); c.stroke();
    for (let i = 1; i < 9; i++) { const f = i / 9, qx = ax + dx * f * f + 0.01 * h * 4 * f * (1 - f) * 0.5, qy = ay + L * f, s = i % 2 ? 1 : -1; c.beginPath(); c.ellipse(qx + s * 0.006 * h, qy, 0.007 * h, 0.0035 * h, s * 0.6, 0, TAU); c.fill(); }
  }
  c.restore();
}
function terapBase(g: C2, LT: boolean, col: string, G: TGeo, px: number) {
  const lw = Math.max(px * 0.8, 0.0012), cvA = (a: number) => carveT(LT, a);
  g.fillStyle = col; g.strokeStyle = col;
  // limbs into the crown + the trunk
  for (const [a, m, b, w] of G.limbs) { g.lineWidth = w; g.beginPath(); g.moveTo(a[0], a[1]); g.quadraticCurveTo(m[0], m[1], b[0], b[1]); g.stroke(); g.lineWidth = w * 0.55; g.beginPath(); g.moveTo(b[0], b[1]); g.lineTo(b[0] + (b[0] - m[0]) * 0.35, b[1] + (b[1] - m[1]) * 0.35); g.stroke(); }
  g.beginPath(); const NS = 40;
  for (let i = 0; i <= NS; i++) { const f = (i / NS) * 0.5; g.lineTo(tcx(G, f) - thw(f) - 0.002 * Math.sin(f * 70), -f); }
  for (let i = NS; i >= 0; i--) { const f = (i / NS) * 0.5; g.lineTo(tcx(G, f) + thw(f) + 0.002 * Math.sin(f * 61 + 1), -f); }
  g.closePath(); g.fill();
  // pale smooth bark: tint, wavy fissures, lenticel dashes, lichen patches, a knot hole, a broken stub
  g.save(); g.clip(); g.fillStyle = LT ? "rgba(228,212,178,0.2)" : "rgba(70,90,128,0.1)"; g.fillRect(-0.2, -0.55, 0.4, 0.6);
  g.beginPath(); for (let i = 0; i < 9; i++) { const s = (i / 8 - 0.5) * 1.7; for (let k = 0; k <= 30; k++) { const f = 0.02 + (k / 30) * 0.48, xx = tcx(G, f) + s * thw(f) + 0.002 * Math.sin(f * 40 + i * 2); k ? g.lineTo(xx, -f) : g.moveTo(xx, -f); } }
  g.strokeStyle = cvA(0.55); g.lineWidth = lw; g.stroke();
  g.beginPath(); for (let i = 0; i < 90; i++) { const f = 0.03 + 0.46 * hash(i * 1.7), xx = tcx(G, f) + (hash(i * 2.9) - 0.5) * 1.6 * thw(f); g.moveTo(xx - 0.004, -f); g.lineTo(xx + 0.004, -f + 0.0004); }
  g.strokeStyle = cvA(0.8); g.lineWidth = lw * 1.2; g.stroke();
  for (let i = 0; i < 14; i++) { const f = 0.08 + 0.4 * hash(i * 4.3 + 9), xx = tcx(G, f) + (hash(i * 6.1) - 0.5) * 1.4 * thw(f), rr = 0.006 + 0.008 * hash(i * 2.2); g.fillStyle = cvA(0.42); g.beginPath();
    for (let k = 0; k < 9; k++) { const a = (k / 9) * TAU, q = rr * (0.7 + 0.5 * hash(i * 9 + k)); g.lineTo(xx + Math.cos(a) * q, -f + Math.sin(a) * q * 0.8); } g.closePath(); g.fill();
    g.fillStyle = col; for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(xx + (hash(i + k * 3) - 0.5) * rr, -f + (hash(i * 2 + k) - 0.5) * rr * 0.6, rr * 0.12, 0, TAU); g.fill(); } }
  g.fillStyle = LT ? "rgba(10,6,4,0.9)" : "rgba(0,0,0,0.6)"; g.beginPath(); g.ellipse(tcx(G, 0.33) + 0.01, -0.33, 0.007, 0.013, 0, 0, TAU); g.fill();
  g.strokeStyle = cvA(0.9); g.lineWidth = lw * 1.4; g.beginPath(); g.ellipse(tcx(G, 0.33) + 0.01, -0.33, 0.011, 0.018, 0, 0, TAU); g.stroke();
  g.fillStyle = LT ? "rgba(40,60,20,0.25)" : "rgba(30,50,60,0.15)"; for (let i = 0; i < 160; i++) { const f = 0.02 + 0.3 * hash(i * 3.9), xx = tcx(G, f) - thw(f) * (0.4 + 0.6 * hash(i * 1.1)); g.beginPath(); g.arc(xx, -f, 0.0016, 0, TAU); g.fill(); } // moss on the shaded side
  g.restore();
  g.fillStyle = col; g.beginPath(); g.moveTo(tcx(G, 0.28) - thw(0.28), -0.28); g.lineTo(tcx(G, 0.28) - thw(0.28) - 0.03, -0.3); g.lineTo(tcx(G, 0.28) - thw(0.28) - 0.03, -0.287); g.lineTo(tcx(G, 0.27) - thw(0.27), -0.262); g.closePath(); g.fill(); // broken branch stub
  g.strokeStyle = cvA(0.9); g.lineWidth = lw; g.beginPath(); g.ellipse(tcx(G, 0.28) - thw(0.28) - 0.03, -0.2935, 0.002, 0.0065, 0, 0, TAU); g.stroke();
  // side buttress planks: concave fins snaking out into surface roots, carved edge + grain + moss
  for (const B of G.side) {
    const s = B.s, A: P2 = [tcx(G, B.top) + s * thw(B.top) * 0.9, -B.top], w0 = thw(0.02), tip: P2 = [s * (w0 + B.reach), 0.002], ctl: P2 = [s * (w0 + B.reach * 0.12), -0.018 - B.top * 0.08];
    g.fillStyle = col; g.beginPath(); g.moveTo(A[0], A[1]); g.quadraticCurveTo(ctl[0], ctl[1], tip[0], tip[1]); g.quadraticCurveTo(tip[0] + s * 0.04, 0.0, tip[0] + s * 0.08, 0.008); g.lineTo(tip[0] + s * 0.08, 0.012); g.lineTo(s * w0 * 0.3, 0.008); g.lineTo(s * thw(0.05) * 0.8, -0.05); g.closePath(); g.fill();
    g.beginPath(); for (let k = 0; k < 5; k++) { const e = 0.004 + k * 0.006; g.moveTo(A[0] - s * e * 0.6, A[1] + e); g.quadraticCurveTo(ctl[0] - s * e, ctl[1] + e * 1.4, tip[0] - s * e * 3, tip[1] - e * 0.2 + 0.001); } g.strokeStyle = cvA(k0(LT)); g.lineWidth = lw; g.stroke();
    g.beginPath(); g.moveTo(A[0], A[1]); g.quadraticCurveTo(ctl[0], ctl[1], tip[0], tip[1]); g.strokeStyle = cvA(0.95); g.lineWidth = lw * 1.5; g.stroke();
    g.fillStyle = LT ? "rgba(60,80,30,0.3)" : "rgba(30,50,60,0.18)"; for (let i = 0; i < 40; i++) { const q = hash(i * 2.3 + s + B.top * 9), xx = lerpN(s * w0, tip[0], q), yy = -0.004 - hash(i * 5.1 + s) * 0.03 * (1 - q); g.beginPath(); g.arc(xx, yy, 0.0018, 0, TAU); g.fill(); }
    for (let i = 0; i < 3; i++) { const q = 0.3 + 0.2 * i, bx = lerpN(s * w0, tip[0], q), by = -0.022 * (1 - q) - 0.004; g.fillStyle = col; g.beginPath(); g.ellipse(bx, by, 0.008, 0.003, 0, Math.PI, TAU); g.fill(); g.strokeStyle = cvA(0.7); g.lineWidth = lw; g.beginPath(); g.ellipse(bx, by, 0.008, 0.003, 0, Math.PI, TAU); g.stroke(); } // bracket fungi
  }
  // the hollow between the two front buttresses (dark pocket) + front buttresses with carved plank faces
  const [fa, fb] = G.front; g.fillStyle = LT ? "rgba(6,3,2,0.95)" : "rgba(0,0,0,0.7)"; g.beginPath(); g.moveTo(fa.x0 + 0.01, -fa.top * 0.7); g.quadraticCurveTo(0.0, -0.17, fb.x0 - 0.01, -fb.top * 0.7); g.lineTo(fb.x0 - 0.016, 0.02); g.lineTo(fa.x0 + 0.02, 0.022); g.closePath(); g.fill();
  for (const B of G.front) {
    g.fillStyle = col; g.beginPath(); g.moveTo(B.x0, -B.top); g.quadraticCurveTo(B.x0 - B.w * 0.15, -B.top * 0.15, B.x0 - B.w * 0.9, 0.034); g.lineTo(B.x0 + B.w * 0.9, 0.03); g.quadraticCurveTo(B.x0 + B.w * 0.2, -B.top * 0.12, B.x0 + 0.01, -B.top + 0.006); g.closePath(); g.fill();
    g.beginPath(); for (let k = 0; k < 6; k++) { const f = k / 5; g.moveTo(B.x0 + 0.002, -B.top + 0.012); g.quadraticCurveTo(B.x0 - B.w * 0.1 + B.w * f * 0.3, -B.top * 0.2, B.x0 - B.w * 0.8 + B.w * 1.6 * f, 0.03); } g.strokeStyle = cvA(0.55); g.lineWidth = lw; g.stroke();
    g.beginPath(); g.moveTo(B.x0, -B.top); g.quadraticCurveTo(B.x0 - B.w * 0.15, -B.top * 0.15, B.x0 - B.w * 0.9, 0.034); g.strokeStyle = cvA(1); g.lineWidth = lw * 1.6; g.stroke();
  }
  // surface roots snaking toward the viewer, fallen leaves, ferns, seedlings at the base
  g.strokeStyle = col; g.lineCap = "round";
  for (let i = 0; i < 6; i++) { const s = i % 2 ? 1 : -1, x0 = s * (0.03 + 0.05 * hash(i * 3.1)); g.lineWidth = 0.008 * (1 - i * 0.1); g.beginPath(); g.moveTo(x0, 0.0); g.quadraticCurveTo(x0 + s * 0.06, 0.02 + 0.01 * hash(i), x0 + s * (0.12 + 0.1 * hash(i * 7)), 0.03 + 0.015 * hash(i * 5)); g.stroke(); }
  for (let i = 0; i < 46; i++) { const xx = (hash(i * 7.3) - 0.5) * 0.74, yy = 0.004 + hash(i * 3.9) * 0.04, a = (hash(i * 1.1) - 0.5) * 2.4, L = 0.012 + 0.012 * hash(i * 4.4);
    g.save(); g.translate(xx, yy); g.rotate(a); g.scale(1, 0.45); g.fillStyle = col; g.beginPath(); g.ellipse(0, 0, L, L * 0.42, 0, 0, TAU); g.fill(); g.strokeStyle = cvA(0.65); g.lineWidth = lw * 1.6; g.beginPath(); g.moveTo(-L * 0.9, 0); g.lineTo(L * 0.9, 0); g.stroke(); g.restore(); }
  for (const [fx, fy, s] of [[-0.12, 0.004, -1], [0.16, 0.006, 1], [0.03, 0.03, 1], [-0.24, 0.006, -1], [0.27, 0.01, 1]] as [number, number, number][]) for (let j = 0; j < 4; j++) {
    const a = -1.2 + j * 0.5, L = 0.035 + 0.02 * hash(fx * 10 + j); g.beginPath(); const pts: P2[] = []; for (let i = 0; i <= 8; i++) { const f = i / 8; pts.push([fx + s * Math.cos(a) * L * f, fy - Math.sin(-a) * L * f * 0.9 + L * 0.5 * f * f]); }
    pts.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]))); for (let i = 1; i < 8; i++) { const q = pts[i], ll = L * 0.16 * (1 - i / 9); g.moveTo(q[0], q[1]); g.lineTo(q[0] + s * ll * 0.3, q[1] - ll); g.moveTo(q[0], q[1]); g.lineTo(q[0] + s * ll * 0.5, q[1] + ll * 0.6); }
    g.strokeStyle = col; g.lineWidth = Math.max(px, 0.0018); g.stroke(); }
  // bird's-nest fern (paku langsuyar) in the fork
  { const fx = tcx(G, 0.47), fy = -0.47; g.fillStyle = col; for (let i = 0; i < 11; i++) { const a = -Math.PI / 2 + (i / 10 - 0.5) * 2.6, L = 0.05 + 0.02 * hash(i * 2.7); g.save(); g.translate(fx, fy); g.rotate(a + Math.PI / 2); g.beginPath(); g.moveTo(-0.004, 0); g.quadraticCurveTo(-0.01, -L * 0.5, 0, -L); g.quadraticCurveTo(0.01, -L * 0.5, 0.004, 0); g.fill(); g.strokeStyle = cvA(0.8); g.lineWidth = lw; g.beginPath(); g.moveTo(0, -0.004); g.lineTo(0, -L * 0.92); g.stroke(); g.restore(); } }
  // limb top edges carved
  g.beginPath(); for (const [a, m, b, w] of G.limbs) { g.moveTo(a[0] - w * 0.3, a[1]); g.quadraticCurveTo(m[0] - w * 0.3, m[1] - w * 0.3, b[0], b[1] - w * 0.3); } g.strokeStyle = cvA(0.7); g.lineWidth = lw; g.stroke();
}
const k0 = (LT: boolean) => (LT ? 0.5 : 0.6);
const lerpN = (a: number, b: number, k: number) => a + (b - a) * k;
function terapCrown(g: C2, LT: boolean, col: string, G: TGeo, px: number, sd: number) {
  g.fillStyle = col; g.beginPath(); g.ellipse(0, -0.745, 0.33, 0.2, 0, 0, TAU); g.fill();
  for (const q of G.clumps) { g.beginPath(); g.arc(q.x, q.y, q.sz * 0.24, 0, TAU); g.fill(); }
  for (const q of G.clumps) if (!q.rim) { g.save(); g.translate(q.x, q.y); g.rotate(q.rot); clumpDraw(g, LT, col, q.v, q.sz, px); g.restore(); }
  // sky holes through the canopy
  g.globalCompositeOperation = "destination-out";
  for (let i = 0; i < 9; i++) { const a = hash(i * 3.3 + sd) * TAU, rr = 0.45 + 0.35 * hash(i * 5.5 + sd), xx = Math.cos(a) * rr * 0.33, yy = -0.745 + Math.sin(a) * rr * 0.2, s = 0.006 + 0.01 * hash(i * 7.7);
    g.beginPath(); for (let k = 0; k < 8; k++) { const b = (k / 8) * TAU, q = s * (0.6 + 0.6 * hash(i * 11 + k)); g.lineTo(xx + Math.cos(b) * q, yy + Math.sin(b) * q); } g.closePath(); g.fill(); }
  g.globalCompositeOperation = "source-atop";
  const gr = g.createLinearGradient(0, -0.8, 0, -0.5); gr.addColorStop(0, "rgba(0,0,0,0)"); gr.addColorStop(1, col); g.globalAlpha = 0.65; g.fillStyle = gr; g.fillRect(-0.5, -0.8, 1, 0.4); g.globalAlpha = 1; // shaded underside
  g.globalCompositeOperation = "source-over";
  // moonlit rim arcs on the top clumps + spiky terap fruit hanging under the crown
  g.beginPath(); for (const q of G.clumps) if (q.y < -0.78) { g.moveTo(q.x - q.sz * 0.3, q.y - q.sz * 0.12); g.quadraticCurveTo(q.x, q.y - q.sz * 0.36, q.x + q.sz * 0.3, q.y - q.sz * 0.12); } g.strokeStyle = carveT(LT, 0.6); g.lineWidth = Math.max(px, 0.002); g.stroke();
  for (let i = 0; i < 6; i++) { const xx = -0.24 + i * 0.09 + 0.02 * hash(i * 3 + sd), yy = -0.53 - 0.03 * hash(i * 5 + sd); g.strokeStyle = col; g.lineWidth = 0.002; g.beginPath(); g.moveTo(xx, yy - 0.02); g.lineTo(xx, yy); g.stroke();
    g.fillStyle = col; g.beginPath(); g.ellipse(xx, yy + 0.011, 0.009, 0.013, 0, 0, TAU); g.fill(); g.fillStyle = carveT(LT, 0.7); for (let k = 0; k < 10; k++) { const a = hash(k * 2.1 + i) * TAU, rr = Math.sqrt(hash(k * 3.7 + i)) * 0.8; g.beginPath(); g.arc(xx + Math.cos(a) * 0.009 * rr, yy + 0.011 + Math.sin(a) * 0.013 * rr, 0.0011, 0, TAU); g.fill(); } }
}
