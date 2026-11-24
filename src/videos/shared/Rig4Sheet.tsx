// QA sheet for CHARACTER RIG v4 (animated, 90 frames): ages + size guides, walk strip + foot-locked walkers with footprints,
// hands ×3 (every grip preset), postures/gestures/gaits, heads (age, hair, blink, jaw).
import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { sideFigure, drawGuides, drawHand, drawHead, footPlant, strideLength, walkDistance, ropeLine, drawGripFingers, sizeFor, GRIPS, GAITS, Look, Age, Grip, Gait, Posture, SidePose, P2 } from "./rig4";
type C2 = CanvasRenderingContext2D;

const PAPER = "#e9dfc8", INK = "#2a201b", HAIR = "#0f0a08", LINE = "rgba(240,226,198,0.85)", RED = "rgba(196,30,30,0.85)";
const TAU = Math.PI * 2;
function label(c: C2, s: string, x: number, y: number) { c.fillStyle = "#6b5a48"; c.font = "13px monospace"; c.textAlign = "center"; c.fillText(s, x, y); c.textAlign = "left"; }
function ground(c: C2, y: number, x0 = 0, x1 = 1080) { c.strokeStyle = "#a8977a"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x0, y); c.lineTo(x1, y); c.stroke(); }
function panelTitle(c: C2, s: string, y: number) { c.fillStyle = "#8a2a20"; c.font = "bold 14px monospace"; c.fillText(s, 12, y); }

function draw(c: C2, frame: number) {
  const t = frame / 30;
  c.fillStyle = PAPER; c.fillRect(0, 0, 1080, 1920);
  // ---------------------------------------------------------------- A: ages standing + guides (sizeFor: adult wide = 0.35 H)
  panelTitle(c, "AGES · size bible (adult wide = 0.35H = " + sizeFor("adult", "wide") + "px, shown x0.5)", 22);
  const gA = 392, HA = sizeFor("adult", "wide") * 0.5;
  const ages: [Age, Look, string][] = [
    ["child", { age: "child", hairStyle: "short", line: LINE, hairFill: HAIR }, "child"],
    ["teen", { age: "teen", hairStyle: "crop", line: LINE, hairFill: HAIR }, "teen"],
    ["adult", { hairStyle: "short", line: LINE, hairFill: HAIR }, "adult"],
    ["adult", { hairStyle: "tudung", fem: true, line: LINE, hairFill: "#4a3a30" }, "adult fem"],
    ["elder", { age: "elder", hairStyle: "balding", line: LINE, hairFill: HAIR, thin: true }, "elder"],
  ];
  ages.forEach(([a, lk, nm], i) => {
    const x = 105 + i * 215, H = sizeFor(a, "wide") * 0.5 * (a === "adult" ? 1 : 1);
    const J = sideFigure(c, x, gA, H, INK, lk, { idle: { t, seed: i * 1.7 + 0.3 } });
    drawGuides(c, J, RED); label(c, nm, x, gA + 30);
  });
  void HA;
  ground(c, gA);
  // ---------------------------------------------------------------- B: walk strip, 8 phases (animated)
  panelTitle(c, "WALK · 8 phases (adult), heel-strike → flat → heel-off → toe-off → swing", 448);
  const gB = 650, HB = 196;
  ground(c, gB);
  for (let i = 0; i < 8; i++) {
    const ph = (i / 8) * TAU + (t * TAU) / 1.25, x = 70 + i * 134;
    const J = sideFigure(c, x, gB, HB, INK, { hairStyle: "short", line: LINE, hairFill: HAIR }, { walk: ph, idle: { t, seed: 2 } });
    const fp = footPlant(ph, HB); c.fillStyle = RED;
    for (const w of ["F", "B"] as const) if (fp[w].contact) { const ax = x + fp[w].x; c.fillRect(ax - 0.03 * HB, gB + 2, 0.138 * HB, 3); }
    void J;
  }
  // ---------------------------------------------------------------- C: foot-locked walkers with footprints (no slide) + ghost trail
  panelTitle(c, "FOOT LOCK · x = x0 + walkDistance(phase): planted foot stays on its print (red = far, blue = near)", 678);
  const gC = 900; ground(c, gC);
  const walkers: { x0: number; H: number; look: Look; age: Age; gait: Gait; per: number; nm: string }[] = [
    { x0: 40, H: 200, look: { hairStyle: "short", line: LINE, hairFill: HAIR }, age: "adult", gait: "walk", per: 1.2, nm: "adult" },
    { x0: 450, H: 132, look: { age: "child", hairStyle: "short", line: LINE, hairFill: HAIR }, age: "child", gait: "walk", per: 0.95, nm: "child" },
    { x0: 720, H: 190, look: { age: "elder", hairStyle: "kopiah", line: LINE, hairFill: "#5b4a3c", thin: true }, age: "elder", gait: "walk", per: 1.45, nm: "elder" },
  ];
  for (const W of walkers) {
    const ph = (t * TAU) / W.per, o = { gait: W.gait, age: W.age }, Ls = strideLength(W.H, o), G = GAITS[W.gait], Phi = ph / TAU;
    for (let k = 0; k <= Math.floor(Phi + 1); k++) for (const w of ["F", "B"] as const) {
      const start = w === "F" ? k : k - 0.5; if (start > Phi || start < -0.5) continue;
      const gx = W.x0 + (w === "F" ? Ls * k : Ls * (k - 0.5)) + Ls * G[w].duty * 0.5;
      c.fillStyle = w === "F" ? "rgba(196,30,30,0.6)" : "rgba(40,80,190,0.6)"; c.fillRect(gx - 0.03 * W.H, gC + (w === "F" ? 2 : 6), 0.138 * W.H, 3);
    }
    for (let g = 3; g >= 1; g--) { const tg = t - g * 0.25; if (tg < 0) continue; const pg = (tg * TAU) / W.per; c.globalAlpha = 0.13; sideFigure(c, W.x0 + walkDistance(pg, W.H, o), gC, W.H, INK, W.look, { walk: pg, gait: W.gait, age: W.age, idle: { t: tg, seed: 3 } }); c.globalAlpha = 1; }
    sideFigure(c, W.x0 + walkDistance(ph, W.H, o), gC, W.H, INK, W.look, { walk: ph, gait: W.gait, age: W.age, idle: { t, seed: 3 } });
    label(c, W.nm, W.x0 + 30, gC + 24);
  }
  // ---------------------------------------------------------------- D: hands x3, every grip
  panelTitle(c, "HANDS ×3 · palm + 4 fingers + thumb, 3 phalanges, clamped wrist, hand = 0.105H", 936);
  const HH = 760, hl = 0.105 * HH;
  const hangle: Partial<Record<Grip, number>> = { open: 0.35, relaxed: 0.3, fist: 0.3, point: Math.PI / 2, torch: Math.PI / 2, phone: Math.PI + 0.2, bottle: Math.PI / 2, rope: Math.PI / 2 - 0.2,
    wave: Math.PI + 0.15 * Math.sin((TAU * t) / 0.9), beckon: 2.25, pray: Math.PI - 0.25, ear: Math.PI + 0.1, cupMouth: Math.PI / 2, glass: Math.PI / 2, beater: 0.5, cig: Math.PI - 0.7 };
  GRIPS.forEach((g, i) => {
    const col = i % 8, row = Math.floor(i / 8), cx = 68 + col * 135, cy = 1030 + row * 165, a = hangle[g] ?? 0.3;
    c.save(); c.beginPath(); c.rect(cx - 66, cy - 85, 132, 150); c.clip();
    const dv: P2 = [Math.sin(a), Math.cos(a)], wr: P2 = [cx - dv[0] * hl * 0.45, cy - dv[1] * hl * 0.45];
    c.fillStyle = INK; // forearm stub
    const e: P2 = [wr[0] - dv[0] * hl * 0.75, wr[1] - dv[1] * hl * 0.75], n: P2 = [-dv[1], dv[0]], w0 = 0.019 * HH, w1 = 0.0135 * HH;
    c.beginPath(); c.moveTo(e[0] + n[0] * w0, e[1] + n[1] * w0); c.lineTo(wr[0] + n[0] * w1, wr[1] + n[1] * w1); c.lineTo(wr[0] - n[0] * w1, wr[1] - n[1] * w1); c.lineTo(e[0] - n[0] * w0, e[1] - n[1] * w0); c.closePath(); c.fill();
    c.beginPath(); c.arc(wr[0], wr[1], w1, 0, TAU); c.fill();
    drawHand(c, wr[0], wr[1], a, HH, g, INK, { gt: t, glow: 0.8, axis: g === "bottle" ? Math.PI : g === "beater" ? 1.6 : undefined, palm: g === "cupMouth" ? [0, 1] : undefined });
    c.restore(); label(c, g, cx, cy + 78);
  });
  // ---------------------------------------------------------------- E: postures + gestures + gaits
  panelTitle(c, "POSES · postures / gestures / gaits", 1290);
  const gE1 = 1480, HE = 190; ground(c, gE1);
  // chair
  c.fillStyle = "#8e7150"; const seat = 0.27 * HE; c.fillRect(40, gE1 - seat - 6, 70, 8); c.fillRect(42, gE1 - seat, 6, seat); c.fillRect(100, gE1 - seat, 6, seat); c.fillRect(38, gE1 - seat - 70, 6, 70);
  const posts: [Posture, number, string][] = [["chair", 60, "chair"], ["cross", 175, "cross-legged"], ["kneesUp", 290, "knees up"], ["kneel", 420, "kneel"], ["seiza", 530, "seiza"], ["crouch", 665, "crouch"], ["lie", 900, "lie"]];
  posts.forEach(([ps, x, nm], i) => {
    sideFigure(c, x, gE1, HE, INK, { hairStyle: i % 2 ? "kopiah" : "short", line: LINE, hairFill: i % 2 ? "#5b4a3c" : HAIR }, { posture: ps, sit: ps === "chair" ? seat : undefined, idle: { t, seed: i * 2.1 } });
    label(c, nm, x + (ps === "lie" ? 0 : 20), gE1 + 20);
  });
  const gE2 = 1700; ground(c, gE2);
  const H2 = 176;
  const gest: [string, SidePose, Look][] = [
    ["wave", { gripB: "wave" }, { hairStyle: "short" }], ["beckon", { gripB: "beckon" }, { hairStyle: "longTied", fem: true }], ["cupMouth", { gripB: "cupMouth", gripF: "cupMouth", jaw: 0.7 }, { hairStyle: "cap" }],
    ["ear (azan)", { gripB: "ear", gripF: "ear", jaw: 0.5 + 0.3 * Math.sin(t * 4), head: -0.12 }, { hairStyle: "kopiah" }], ["pray", { gripB: "pray", gripF: "pray", head: 0.15 }, { hairStyle: "tudung", fem: true }],
    ["phone", { gripB: "phone", torchOn: 1, head: 0.12 }, { age: "teen", hairStyle: "crop" }], ["rope", { gripB: "rope", gripF: "rope", lean: -0.12 }, { hairStyle: "helmet" }],
  ];
  gest.forEach(([nm, ps, lk], i) => {
    const x = 50 + i * 100, J = sideFigure(c, x, gE2, lk.age === "teen" ? H2 * 0.94 : H2, INK, { line: LINE, hairFill: lk.hairStyle === "tudung" ? "#4a3a30" : HAIR, ...lk }, { idle: { t, seed: i * 1.3 }, gt: t, ...ps });
    if (nm === "rope") { const [a, b] = ropeLine(J, 60); c.strokeStyle = "#7a5a3a"; c.lineWidth = 4; c.lineCap = "round"; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); drawGripFingers(c, J, "F", INK); drawGripFingers(c, J, "B", INK); }
    label(c, nm, x + 10, gE2 + 20);
  });
  const gaits: Gait[] = ["run", "tiptoe", "stagger", "limp"];
  gaits.forEach((g, i) => { const x = 760 + i * 85, per = g === "run" ? 0.7 : g === "tiptoe" ? 1.4 : 1.6; sideFigure(c, x, gE2, H2, INK, { hairStyle: "short", line: LINE, hairFill: HAIR }, { walk: (t * TAU) / per, gait: g, idle: { t, seed: i } }); label(c, g, x + 10, gE2 + 20); });
  // ---------------------------------------------------------------- F: heads
  panelTitle(c, "HEADS · age / hair / blink / jaw", 1735);
  const heads: [string, Look, Age][] = [["child", { hairStyle: "short" }, "child"], ["teen", { hairStyle: "crop" }, "teen"], ["adult talk", { hairStyle: "short" }, "adult"], ["elder", { hairStyle: "balding" }, "elder"],
    ["kopiah", { hairStyle: "kopiah" }, "elder"], ["cap", { hairStyle: "cap" }, "adult"], ["helmet", { hairStyle: "helmet" }, "adult"], ["tudung", { hairStyle: "tudung", fem: true }, "adult"], ["long tied", { hairStyle: "longTied", fem: true }, "teen"], ["peci", { hairStyle: "peci" }, "adult"]];
  heads.forEach(([nm, lk, a], i) => {
    const x = 50 + i * 104, blink = nm === "child" ? (frac(t / 1.5) < 0.12 ? 1 : 0) : nm === "elder" ? 0.5 + 0.5 * Math.sin(t * 2) : 0;
    c.save(); c.beginPath(); c.rect(x - 52, 1740, 104, 150); c.clip();
    drawHead(c, x, 1812, a === "child" ? 66 : 60, INK, { line: LINE, hairFill: lk.hairStyle === "tudung" || lk.hairStyle === "kopiah" ? "#4e3e32" : HAIR, ...lk }, { age: a, jaw: nm === "adult talk" ? 0.5 + 0.5 * Math.sin(t * 9) : 0, blink, sway: Math.sin(t * 2) });
    c.restore(); label(c, nm, x + 6, 1908);
  });
}
const frac = (v: number) => v - Math.floor(v);

export const Rig4Sheet: React.FC = () => {
  const ref = useRef<HTMLCanvasElement>(null), frame = useCurrentFrame();
  useLayoutEffect(() => { draw(ref.current!.getContext("2d")!, frame); }, [frame]);
  return <AbsoluteFill><canvas ref={ref} width={1080} height={1920} /></AbsoluteFill>;
};
