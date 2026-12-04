// Horror19 "19 Hari" (Tinta Suluh 16), shots B: found, out, chief, mystic, question, end. QUALITY v2 + analytics rules.
// TRUE REPORT: 6 July 2024, 11.29 am, the SAR team found Prebet Syafiq weak from hunger and dehydration, still with his kit and his weapon.
// By his account (katanya: amber grade + grain) he walked out following the search route's trail markers to a forward base and, seeing the
// JUPEM tent, first asked whether they were Brunei soldiers. The Army Chief (Jen Tan Sri Muhammad Hafizuddeain Jantan): to us 19 days,
// to him only two; asked about a mystical element he did not rule it out but said it is hard to prove. The inquiry's findings are not
// published: nothing here hints at desertion or misconduct; he is a serving soldier, drawn respectfully (rig only, no face detail,
// generic uniforms, no insignia text). NEVER DRAWN: ghosts, creatures, figures in the trees, faces in leaves. The device is TIME:
// the watch (runs on for us, stuck for him), trail ribbons, the jungle path.
// Times only via CUE / SHOT_RANGE / walkPhase / breathPhase / heartPulse / mist. In-shot cuts on half frames (snap()). Hard cuts
// found->out, chief->mystic: the frame straddling the boundary is drawn by the earlier shot (A.chain with scenesA's shots in the pool).
// The question shot reuses scenesA's hook helper (drawBorderHook / hookLights / HOOK_CAM0 / HOOK_AMB) and ends EXACTLY on hook frame 0.
import { C2, Pal } from "../horror1/paint";
import { Shot, Light, Cam, RGB, SHOT_RANGE, CUE, W, H, NOON, DAWN, WARM, move, settle, walkPhase, breathPhase, heartPulse, mist } from "./types";
import { lit, fogBand, fg, hash, clamp, lerp, gust } from "./kit";
import { stanley, sizeFor, walkDistance } from "./cast";
import type { SidePose, Joints } from "./cast";
import { sideFigure } from "../shared/rig4";
import type { Look } from "../shared/rig4";
import * as A from "./scenesA";
import { TAU, P2, LayerFn, pc, DK, sst, fmod, gs, snap, spot, cone, cached, glowDot, puff, flyer, fern, fernClump, leafV, leafS, trunk, rootP, litter, mushrooms, ginger, hangVine, web, antTrail, gnats,
  groundShadow, fallLeaf, butterfly, drip, rifle, tinted, soldier, surveyor, theodolite, ribbonOnTrunk, watch, drawTrail, trailLights, drawFloor, floorLights, TY, WATCH, LEAF, LEAFD, LITR, BARK, SOIL,
  INK, cvl, shade, txt, SYAFIQ_SEED, LUME } from "./scenesA";

const HW = sizeFor("adult", "wide");

// ================================================================= film look for his account ("katanya"): amber grade, grain, soft vignette
let GRAIN: HTMLCanvasElement | null = null;
function grainCv() {
  if (GRAIN) return GRAIN;
  const g = document.createElement("canvas"); g.width = 360; g.height = 640; const x = g.getContext("2d")!, im = x.createImageData(360, 640);
  for (let i = 0; i < im.data.length; i += 4) { const v = 128 + (hash(i * 0.0173 + 7.1) - 0.5) * 255; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; }
  x.putImageData(im, 0, 0); GRAIN = g; return g;
}
function katanya(c: C2, p: Pal, t: number, k = 1) {
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.filter = "none";
  if (lit(p)) { c.globalCompositeOperation = "multiply"; c.fillStyle = `rgb(255,${Math.round(255 - 40 * k)},${Math.round(255 - 90 * k)})`; c.fillRect(0, 0, W, H); }
  else { c.globalCompositeOperation = "lighter"; const lk = c.createRadialGradient(W * 0.85, H * 0.15, 0, W * 0.85, H * 0.15, 760); lk.addColorStop(0, `rgba(120,60,20,${(0.16 + 0.04 * Math.sin(t * 0.7)) * k})`); lk.addColorStop(1, "rgba(120,60,20,0)"); c.fillStyle = lk; c.fillRect(0, 0, W, H); }
  c.globalCompositeOperation = "source-over";
  const vg = c.createRadialGradient(W / 2, H * 0.48, H * 0.25, W / 2, H * 0.5, H * 0.7); vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, `rgba(12,4,0,${0.5 * k})`); c.fillStyle = vg; c.fillRect(0, 0, W, H);
  const f = Math.floor(t * 15), ox = Math.floor(hash(f * 1.7) * 300), oy = Math.floor(hash(f * 2.3) * 500);
  c.globalAlpha = 0.07 * k; c.globalCompositeOperation = "overlay"; c.drawImage(grainCv(), -ox, -oy, W + 900, H + 1500); c.globalAlpha = 1; c.globalCompositeOperation = "source-over";
  c.strokeStyle = pc(p, "rgba(40,20,10,0.22)", "rgba(0,0,0,0.3)"); c.lineWidth = 1.5; c.beginPath(); const hx = 110 + 30 * Math.sin(t * 0.4); c.moveTo(hx, 1520); c.quadraticCurveTo(hx + 20, 1580, hx - 10, 1640); c.stroke(); // a film hair
  c.restore();
}
/** phase that walks at omega (rad/s) until t1, then eases to a halt over D s (x follows the phase: the feet never slide) */
const easeStop = (ph1: number, omega: number, t: number, t1: number, D: number) => { if (t <= t1) return ph1 - omega * (t1 - t); const q = Math.min(t - t1, D); return ph1 + omega * (q - (q * q) / (2 * D)); };

// =================================================================================================
// 1. FOUND (21.51-27.01), late morning: a giant buttress tree off the trail. a) two SAR soldiers push through and find him sitting against a
//    buttress root (weak, slumped), his rifle leaning on the flange and his rucksack beside him; [lemah] b) medium: a soldier kneels and
//    offers water, he breathes slowly, head bowed; [senjatanya] c) close: the rifle and the rucksack, intact.
// =================================================================================================
const [FA, FB] = SHOT_RANGE("found"), F_LE = snap(CUE("lemah")), F_SE = snap(CUE("senjatanya"));
const SY = { x: 600, y: TY + 6 };
const RIF = { x: 452, y: TY + 2, ang: -Math.PI / 2 - 0.33 };
function bigTree(k: C2, p: Pal) {
  trunk(k, p, 300, TY + 16, 230, -800, 77, pc(p, "#5e5848", "#070b16"), 1.15);
  for (let i = 0; i < 6; i++) hangVine(k, p, 200 + i * 40, -700, 900 + 200 * hash(i), 0, LEAFD(p, i), 300 + i);
  for (let i = 0; i < 4; i++) { const y = 300 + i * 160; for (let j = 0; j < 7; j++) leafS(k, 330 + 40 * hash(i), y, 60 + 20 * hash(j), -Math.PI / 2 + (j - 3) * 0.4, 13, LEAF(p, i + j)); } // epiphytes
  A.bracket(k, p, 400, 760, 60, 4, 1); A.bracket(k, p, 230, 560, 48, 3, -1);
  mushrooms(k, p, 140, TY + 6, 22, 5, 3); mushrooms(k, p, 760, TY + 12, 16, 4, 6);
  rootP(k, p, [[300, TY + 10], [500, TY + 30], [700, TY + 48], [960, TY + 60]], 26, 8, 4);
  litter(k, p, -200, 1200, TY - 10, TY + 90, 300, 91, 0.9);
}
function rucksackGround(c: C2, p: Pal, x: number, y: number, s: number) {
  const f = pc(p, "#3e4628", "#05080f"); c.fillStyle = f;
  c.beginPath(); c.moveTo(x - 60 * s, y); c.lineTo(x - 66 * s, y - 150 * s); c.quadraticCurveTo(x - 50 * s, y - 196 * s, x, y - 200 * s); c.quadraticCurveTo(x + 52 * s, y - 196 * s, x + 64 * s, y - 150 * s); c.lineTo(x + 62 * s, y); c.closePath(); c.fill();
  c.beginPath(); c.ellipse(x, y - 196 * s, 56 * s, 22 * s, 0, 0, TAU); c.fill(); // lid
  c.beginPath(); c.roundRect(x + 52 * s, y - 120 * s, 28 * s, 90 * s, 8 * s); c.fill(); c.beginPath(); c.roundRect(x - 82 * s, y - 120 * s, 28 * s, 90 * s, 8 * s); c.fill(); // side pockets
  c.strokeStyle = cvl(p, 0.85); c.lineWidth = Math.max(1, 2 * s); c.beginPath();
  for (let i = 0; i < 3; i++) { const yy = y - (150 - i * 45) * s; c.moveTo(x - 62 * s, yy + 10 * s); c.lineTo(x + 62 * s, yy - 6 * s); } // compression straps (slanted)
  c.moveTo(x - 50 * s, y - 40 * s); c.lineTo(x + 46 * s, y - 40 * s); c.lineTo(x + 46 * s, y - 8 * s); // lower pocket seam
  c.moveTo(x + 10 * s, y - 196 * s); c.lineTo(x + 18 * s, y - 158 * s); c.stroke(); // lid strap
  c.fillStyle = cvl(p, 1); c.fillRect(x + 12 * s, y - 162 * s, 14 * s, 9 * s); // one lid buckle
  c.fillStyle = pc(p, "rgba(90,70,40,0.35)", "rgba(0,0,0,0.2)"); for (let i = 0; i < 8; i++) { c.beginPath(); c.ellipse(x + (hash(i * 3.1) - 0.5) * 100 * s, y - hash(i * 1.7) * 60 * s, 12 * s, 5 * s, 0, 0, TAU); c.fill(); } // mud
  c.strokeStyle = pc(p, "#2a2a1c", "#04060c"); c.lineWidth = 8 * s; c.beginPath(); c.moveTo(x - 40 * s, y - 180 * s); c.quadraticCurveTo(x - 100 * s, y - 80 * s, x - 70 * s, y + 2); c.stroke(); // shoulder strap lying out
}
function foundScene(c: C2, p: Pal, t: number, L: LayerFn) {
  const g0 = gust(t), stopT = FA + 1.7, om = TAU / 1.35;
  drawTrail(c, p, L, t, { scroll: 3100, people: () => {
    L(1); cached(c, p, "h19_bigtree", -300, -820, 1300, TY + 110 + 820, 0.6, (k) => bigTree(k, p));
    L(1);
    groundShadow(c, p, RIF.x + 40, RIF.y + 2, 80, 10, 0.4);
    rucksackGround(c, p, 520, TY + 10, 0.95);
    rifle(c, p, RIF.x, RIF.y, 0.4 * HW, RIF.ang, -1);
    // Syafiq: seated against the root, slumped, weak (breathing slowly), camouflage, patrol cap
    groundShadow(c, p, SY.x + 50, SY.y + 4, 150, 16, 0.45);
    const wk = 0.8, br = (TAU * (t - FA)) / 3.2;
    tinted(c, p, "mal", SY.x, SY.y, HW, SYAFIQ_SEED, (k) => { stanley(k, p, SY.x, SY.y, HW, p.fig, { dir: 1, breath: br, head: t < F_LE ? 0.5 : 0.55 + 0.04 * Math.sin(br) }, { t, act: "slump", weak: wk, pack: false, seed: SYAFIQ_SEED }); });
    // the soldiers who found him
    if (t < F_LE) {
      for (const [x0, sd, dly] of [[1240, 71, 0], [1460, 72, 0.35]] as [number, number, number][]) {
        const ph = easeStop(om * (stopT - FA - dly), om, t - dly, stopT - dly, 0.7), x = x0 - walkDistance(ph, HW, { stride: 0.7 });
        groundShadow(c, p, x - 20, TY + 4, 90, 12);
        soldier(c, p, x, TY, HW * (sd === 72 ? 0.97 : 1), { dir: -1, walk: ph, stride: 0.7, lean: 0.08, head: 0.12 + 0.1 * sst(stopT - 0.4, stopT + 0.5, t), idle: { t, seed: sd, amount: 0.4 } }, { t, seed: sd });
      }
    } else {
      // a soldier kneels at his side and holds out a water bottle; another stands behind with the radio
      if (t >= F_SE) { groundShadow(c, p, 1060, TY - 6, 80, 10); soldier(c, p, 1065, TY - 8, HW * 0.97, { dir: -1, idle: { t, seed: 72, amount: 0.5 } }, { t, seed: 72, act: "radio", rifle: false }); }
      const kk = settle(t, F_LE - 0.2, F_LE + 0.6, 0, 1, 0.05);
      groundShadow(c, p, 930, TY + 4, 100, 12);
      soldier(c, p, 940, TY + 2, HW, { dir: -1, posture: "kneel", lean: 0.16, head: 0.24, gripF: "bottle", holdAngF: 2.2, reachF: [lerp(800, 770, kk), TY - 0.36 * HW + 10 * (1 - kk)], gripB: "open", curlB: 0.4, reachB: [860, TY - 0.5 * HW], idle: { t, seed: 71, amount: 0.3 } }, { t, seed: 71, rifle: false, pack: false });
    }
  }, front: () => {
    for (let i = 0; i < 5; i++) fernClump(c, 120 + i * 220 + 40 * hash(i), TY + 40 + 20 * hash(i * 3), 120 + 40 * hash(i), 0.3 * Math.sin(t * 0.8 + i) * (0.5 + g0), 40 + i, LEAF(p, i), 1.8, 6);
    antTrail(c, p, t, 10, (q) => [lerp(RIF.x - 120, RIF.x + 260, q), TY + 70 + 12 * Math.sin(q * 8)], 2.6, 0.05, 5);
    for (let i = 0; i < 3; i++) { const bx = 700 + 90 * Math.sin(t * 0.5 + i * 2), by = 700 + 40 * Math.sin(t * 0.9 + i); butterfly(c, p, bx, by, 11, Math.sin(t * 8 + i), 0.2, ["#e8c050", "#c86a40", "#f0ece0"][i]); }
    web(c, p, 150, 820, 60, t, 0.8, 0.8);
    gnats(c, p, t, 620, 840, 50, 14, 7);
  } });
}
function foundShot(): Shot {
  return {
    name: "found", a: FA, b: FB, dust: 0.5,
    draw: (c, p, _u, t, L) => foundScene(c, p, t, L),
    lights: (_u, t) => trailLights(t, NOON, 1.05, [[560, TY - 120], [880, TY - 60]]).concat([spot(SY.x, SY.y - 140, 360, 0.25, NOON)]),
    amb: () => 0.34,
    cam: (_u, t) => (t < F_LE ? { z: move(t, FA - 0.3, F_LE, 1.06, 1.12), cx: move(t, FA - 0.3, F_LE, 640, 600), cy: move(t, FA - 0.3, F_LE, 900, 920), rot: 0 }
      : t < F_SE ? { z: move(t, F_LE, F_SE, 1.75, 1.85), cx: move(t, F_LE, F_SE, 660, 650), cy: 930, rot: 0 }
        : { z: move(t, F_SE, FB + 0.3, 2.3, 2.45), cx: move(t, F_SE, FB + 0.3, 470, 480), cy: move(t, F_SE, FB + 0.3, 1000, 1010), rot: 0 }),
  };
}

// =================================================================================================
// 2. OUT (27.01-33.65), his account (katanya, amber): a) he walks the path along the red-white trail markers (walkPhase), weary; [tanda]
//    b) he passes a marker tied on a sapling, his hand brushing it; [soalan] c) the forward base: the JUPEM tent, the theodolite, soldiers;
//    he walks in and stops; [brunei3] d) closer: he stands uncertain, a hand half raised.
// =================================================================================================
const [OA, OB] = SHOT_RANGE("out"), O_TA = snap(CUE("tanda")), O_SO = snap(CUE("soalan")), O_BR = snap(CUE("brunei3"));
const OSTR = 0.72;
const oph = (t: number) => walkPhase(t) ?? 0;
const oSeg = (t: number) => (t < O_TA ? 0 : t < O_SO ? 1 : t < O_BR ? 2 : 3);
const syWalkPose = (ph: number, t: number, extra: SidePose = {}): SidePose => ({ dir: 1, walk: ph, stride: OSTR, lean: 0.12, head: 0.16 + 0.04 * Math.sin(t * 0.6), idle: { t, seed: SYAFIQ_SEED, amount: 0.3 }, ...extra });
const O_STOP = O_SO + 0.7, O_OM = (TAU / TL_OUT_PERIOD());
function TL_OUT_PERIOD() { const a = walkPhase(OA + 1), b = walkPhase(OA + 2); return a !== null && b !== null ? TAU / (b - a) : 1.4; }
const oStopPh = (t: number) => easeStop(oph(O_STOP), O_OM, t, O_STOP, 0.7);
function forwardBase(c: C2, p: Pal, t: number) {
  // JUPEM ridge tent (blue fly), hammock, theodolite on its tripod with a surveyor at the eyepiece, two soldiers (one sits on a log), a fire
  const tx = 860, ty = TY - 30;
  c.fillStyle = pc(p, "#4a6a8a", "#0a1428"); c.beginPath(); c.moveTo(tx - 200, ty); c.lineTo(tx - 40, ty - 230); c.lineTo(tx + 260, ty - 230); c.lineTo(tx + 380, ty); c.closePath(); c.fill();
  c.fillStyle = pc(p, "#2a3a4e", "#060c1a"); c.beginPath(); c.moveTo(tx - 200, ty); c.lineTo(tx - 40, ty - 230); c.lineTo(tx - 10, ty); c.closePath(); c.fill(); // open end (dark inside)
  if (lit(p)) { c.strokeStyle = "rgba(20,30,40,0.5)"; c.lineWidth = 1.2; c.beginPath(); for (let i = 1; i < 9; i++) { const x = lerp(tx - 40, tx + 260, i / 9); c.moveTo(x, ty - 230); c.lineTo(x + 60 * (i / 9), ty); } c.stroke(); c.strokeStyle = p.ink; c.lineWidth = 2.5; c.beginPath(); c.moveTo(tx - 40, ty - 230); c.lineTo(tx + 260, ty - 230); c.stroke(); }
  c.strokeStyle = pc(p, "#9a9070", "#18202e"); c.lineWidth = 1.5; c.beginPath(); c.moveTo(tx - 40, ty - 230); c.lineTo(tx - 260, ty + 10); c.stroke(); // guy line
  // a strip of ribbons on the guy line (camp marker)
  for (let i = 0; i < 3; i++) A.ribbonRW(c, p, lerp(tx - 40, tx - 260, 0.3 + i * 0.22), lerp(ty - 230, ty + 10, 0.3 + i * 0.22), 0.7, t, 10 + i, 0.8);
  // fire: small smoke column + embers
  if (DK(p)) glowDot(c, 470, TY - 26, 50, 0.6 * (0.85 + 0.15 * Math.sin(t * 7)), "255,170,90");
  for (let i = 0; i < 6; i++) { const q = fmod(t * 0.25 + i / 6, 1); puff(c, p, 470 + 30 * Math.sin(q * 5 + i) + q * 60, TY - 40 - q * 420, 30 + 60 * q, 0.22 * (1 - q), "220,214,200", "80,90,110"); }
  c.fillStyle = pc(p, "#3a2a1a", "#05070d"); for (let i = 0; i < 4; i++) { c.save(); c.translate(470, TY - 20); c.rotate(-0.5 + i * 0.35); c.fillRect(-36, -4, 72, 8); c.restore(); }
  theodolite(c, p, 610, TY - 24, 300, t);
  surveyor(c, p, 680, TY - 22, HW * 0.92, { dir: -1, lean: 0.2, head: 0.18, gripF: "open", reachF: [612 + 30, TY - 24 - 280], gripB: "relaxed", idle: { t, seed: 12, amount: 0.3 } }, { t, seed: 12 });
  c.fillStyle = pc(p, "#5a4630", "#060810"); c.beginPath(); c.ellipse(860, TY - 2, 120, 18, 0, 0, TAU); c.fill(); // log
  soldier(c, p, 850, TY - 4, HW * 0.92, { dir: -1, posture: "chair", sit: 0.16 * HW, head: 0.1 - 0.12 * sst(O_BR - 0.4, O_BR + 0.4, t), idle: { t, seed: 81, amount: 0.5 } }, { t, seed: 81, rifle: false, pack: false });
  soldier(c, p, 990, TY - 30, HW * 0.9, { dir: -1, idle: { t, seed: 82, amount: 0.5 } }, { t, seed: 82, rifle: false });
}
function outScene(c: C2, p: Pal, t: number, L: LayerFn) {
  const s = oSeg(t), ph = oph(t), dist = (q: number) => walkDistance(q, HW, { stride: OSTR });
  if (s === 0) drawTrail(c, p, L, t, { scroll: 5000 + dist(ph), ribbons: true, people: () => { L(1); groundShadow(c, p, 560, TY + 4, 110, 14); soldier(c, p, 540, TY, HW, syWalkPose(ph, t), { t, seed: SYAFIQ_SEED, back: true, bob: 0.004 * HW * Math.sin(ph * 2) }); } });
  else if (s === 1) {
    const x = 150 + dist(ph) - dist(oph(O_TA)), rb: P2 = [560, TY - 330], touch = gs(x - 520, 120);
    drawTrail(c, p, L, t, { scroll: 6200, people: () => {
      L(1); c.strokeStyle = BARK(p, 2); c.lineWidth = 12; c.beginPath(); c.moveTo(rb[0] + 10, TY - 24); c.quadraticCurveTo(rb[0] - 4, TY - 300, rb[0] + 16, TY - 640); c.stroke(); // the sapling
      for (let j = 0; j < 7; j++) leafV(c, p, rb[0] + 12, TY - 620 + j * 40, 60 + 20 * hash(j), j % 2 ? -0.5 : Math.PI + 0.5, 0.28, LEAF(p, j));
      ribbonOnTrunk(c, p, rb[0] + 2, rb[1], 7, 1.6, t, 4, 0.8 + 0.6 * touch);
      groundShadow(c, p, x + 20, TY + 4, 110, 14);
      soldier(c, p, x, TY, HW, syWalkPose(ph, t, touch > 0.05 ? { reachB: [lerp(x + 0.2 * HW, rb[0] + 8, touch), lerp(TY - 0.5 * HW, rb[1] + 30, touch)], gripB: "open", curlB: 0.3 } : {}), { t, seed: SYAFIQ_SEED, back: true, bob: 0.004 * HW * Math.sin(ph * 2) });
    } });
  } else {
    const php = oStopPh(t), x = 40 + dist(php) - dist(oph(O_SO)), unc = sst(O_BR - 0.2, O_BR + 0.6, t);
    drawTrail(c, p, L, t, { scroll: 7400, people: () => {
      L(1); forwardBase(c, p, t);
      groundShadow(c, p, x + 30, TY + 10, 120, 14);
      const pose = syWalkPose(php, t, { lean: 0.12 - 0.1 * unc, head: 0.12 - 0.16 * unc + 0.02 * Math.sin(t * 0.8) });
      if (unc > 0.02) Object.assign(pose, { gripF: "open", curlF: 0.4, reachF: [x + 0.2 * HW, TY - (0.48 + 0.1 * unc) * HW], gripB: "relaxed", reachB: [x + 0.04 * HW, TY - 0.5 * HW] });
      soldier(c, p, x, TY + 6, HW * 1.04, pose, { t, seed: SYAFIQ_SEED, back: true, bob: 0 });
    } });
  }
  katanya(c, p, t, 1);
}
function outShot(): Shot {
  return {
    name: "out", a: OA, b: OB, dust: 0.45,
    draw: (c, p, _u, t, L) => outScene(c, p, t, L),
    lights: (_u, t) => { const s = oSeg(t); return s < 2 ? trailLights(t, DAWN, 1.0) : trailLights(t, NOON, 1.0, [[300, TY - 80], [760, TY - 160]]).concat([spot(470, TY - 30, 260, 0.3, [255, 170, 100])]); },
    amb: () => 0.32,
    cam: (_u, t) => {
      const s = oSeg(t);
      if (s === 0) return { z: move(t, OA, O_TA, 1.34, 1.42), cx: 500, cy: move(t, OA, O_TA, 880, 870), rot: 0 };
      if (s === 1) return { z: move(t, O_TA, O_SO, 1.55, 1.6), cx: move(t, O_TA, O_SO, 470, 520), cy: 850, rot: 0 };
      if (s === 2) return { z: move(t, O_SO, O_BR, 1.08, 1.12), cx: move(t, O_SO, O_BR, 560, 540), cy: 900, rot: 0 };
      return { z: move(t, O_BR, OB + 0.3, 1.5, 1.58), cx: move(t, O_BR, OB + 0.3, 420, 430), cy: 860, rot: 0 };
    },
  };
}

// =================================================================================================
// 3. CHIEF (33.65-40.38): a press briefing room: backdrop with a generic emblem (no text), flags, a podium with a plain emblem disc,
//    microphones; the Army Chief (rig, side view, beret, uniform tint) at the podium; press cameras in the foreground. b) closer while he
//    speaks. [dua2] c) split screen: two dials, "19" (hands running) vs "2" (hands still).
// =================================================================================================
const [CA, CB] = SHOT_RANGE("chief"), C_MED = snap((CUE("panglima") + CUE("dua2")) / 2), C_D2 = snap(CUE("dua2"));
const CH = { x: 640, y: 1250, h: HW * 1.1 };
function emblem(c: C2, p: Pal, x: number, y: number, r: number) { // generic: wreath ring + star + crossed blades (no text, no real insignia)
  c.save(); c.translate(x, y); c.fillStyle = pc(p, "#c8a448", "#3a3a3a"); c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill();
  c.fillStyle = pc(p, "#3a4a2a", "#0c1424"); c.beginPath(); c.arc(0, 0, r * 0.8, 0, TAU); c.fill();
  c.fillStyle = pc(p, "#c8a448", "#3a3a3a");
  for (let i = 0; i < 14; i++) { const a = Math.PI * 0.6 + (i / 13) * Math.PI * 0.8; for (const s of [-1, 1]) { c.beginPath(); c.ellipse(s * Math.cos(a) * r * 0.66, Math.sin(a) * r * 0.66 - r * 0.05, r * 0.09, r * 0.04, s * (a + Math.PI / 2), 0, TAU); c.fill(); } } // wreath
  c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.14 : r * 0.34; c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr - r * 0.12); } c.closePath(); c.fill(); // star
  c.strokeStyle = pc(p, "#c8a448", "#3a3a3a"); c.lineWidth = r * 0.06; c.beginPath(); c.moveTo(-r * 0.4, r * 0.4); c.lineTo(r * 0.4, -r * 0.05); c.moveTo(r * 0.4, r * 0.4); c.lineTo(-r * 0.4, -r * 0.05); c.stroke();
  c.restore();
}
function flag(c: C2, p: Pal, x: number, y: number, h: number, t: number, kind: "mys" | "army") {
  c.strokeStyle = pc(p, "#b8a060", "#2a2a30"); c.lineWidth = 6; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - h); c.stroke();
  c.fillStyle = pc(p, "#c8a448", "#3a3a3a"); c.beginPath(); c.arc(x, y - h - 8, 9, 0, TAU); c.fill(); c.fillRect(x - 40, y - 4, 80, 8);
  const fw = 120, fh = 330, top = y - h + 20, sw = (yy: number) => 10 * Math.sin(t * 1.2 + yy * 0.02);
  c.save(); c.beginPath(); c.moveTo(x, top); for (let i = 0; i <= 10; i++) { const yy = top + (i / 10) * fh; c.lineTo(x + fw + sw(yy), yy); } c.lineTo(x, top + fh); c.closePath(); c.clip();
  if (kind === "mys") { for (let i = 0; i < 14; i++) { c.fillStyle = i % 2 ? pc(p, "#f2eee2", "#2a3450") : pc(p, "#c42a24", "#2a1420"); c.fillRect(x, top + (i / 14) * fh, fw + 20, fh / 14 + 1); } c.fillStyle = pc(p, "#1a2a6a", "#0a1230"); c.fillRect(x, top, fw + 20, fh * 0.5); c.fillStyle = pc(p, "#e8c040", "#3a3420"); c.beginPath(); c.arc(x + 40, top + fh * 0.25, 30, 0.5, Math.PI * 1.5 + 1.1); c.arc(x + 48, top + fh * 0.25, 25, Math.PI * 1.5 + 1.1, 0.5, true); c.fill(); }
  else { c.fillStyle = pc(p, "#3a5a2a", "#0a1424"); c.fillRect(x, top, fw + 20, fh); c.fillStyle = pc(p, "#b02a22", "#2a1420"); c.fillRect(x, top + fh * 0.42, fw + 20, fh * 0.16); emblem(c, p, x + fw * 0.5, top + fh * 0.5, 30); }
  c.fillStyle = shade(p, 0.25); for (let i = 0; i < 5; i++) c.fillRect(x + 10 + i * 24 + sw(top + i * 60) * 0.5, top, 8, fh); // fold shading
  c.restore();
}
function room(k: C2, p: Pal) {
  const g = k.createLinearGradient(0, -200, 0, 1400); g.addColorStop(0, pc(p, "#5a5c4a", "#060a14")); g.addColorStop(1, pc(p, "#8a8670", "#0c1220")); k.fillStyle = g; k.fillRect(-300, -300, 1700, 1700);
  // backdrop panel (dark green) with a generic emblem, wood panelling below, carpet
  k.fillStyle = pc(p, "#2e4228", "#060c18"); k.fillRect(160, 160, 900, 900);
  if (lit(p)) { k.strokeStyle = "rgba(255,250,230,0.08)"; k.lineWidth = 2; for (let i = 0; i < 14; i++) { k.beginPath(); k.moveTo(160 + i * 66, 160); k.lineTo(160 + i * 66, 1060); k.stroke(); } }
  emblem(k, p, 610, 470, 140);
  k.fillStyle = pc(p, "#8a6a48", "#0a0e18"); k.fillRect(-300, 1060, 1700, 120); if (lit(p)) { k.strokeStyle = "rgba(40,24,12,0.4)"; k.lineWidth = 1.5; k.beginPath(); for (let x = -300; x < 1400; x += 60) { k.moveTo(x, 1060); k.lineTo(x, 1180); } k.stroke(); }
  k.fillStyle = pc(p, "#6a2a26", "#0c0a14"); k.fillRect(-300, 1180, 1700, 800); // carpet
  if (lit(p)) { k.fillStyle = "rgba(30,10,8,0.18)"; for (let i = 0; i < 300; i++) k.fillRect(-300 + hash(i * 2.3) * 1700, 1180 + hash(i * 3.1) * 800, 4, 2); }
  // ceiling light panels
  for (let i = 0; i < 4; i++) { k.fillStyle = pc(p, "#f4f0e0", "#2a3450"); k.fillRect(40 + i * 280, -120, 160, 30); }
}
function podium(c: C2, p: Pal, x: number, y: number, ph: number, pw: number, mouth: P2) {
  const top = y - ph;
  c.fillStyle = pc(p, "#6a4a2e", "#0a0e18"); c.beginPath(); c.moveTo(x - pw / 2, y); c.lineTo(x - pw / 2 + 16, top + 30); c.lineTo(x + pw / 2 - 16, top + 30); c.lineTo(x + pw / 2, y); c.closePath(); c.fill();
  c.fillStyle = pc(p, "#7a5a38", "#0e1220"); c.beginPath(); c.moveTo(x - pw / 2 - 10, top + 34); c.lineTo(x - pw / 2 + 4, top); c.lineTo(x + pw / 2 + 14, top - 10); c.lineTo(x + pw / 2 + 10, top + 34); c.closePath(); c.fill(); // slanted top
  if (lit(p)) { c.strokeStyle = p.ink; c.lineWidth = 2; c.stroke(); c.strokeStyle = "rgba(40,24,12,0.35)"; c.lineWidth = 1.2; c.beginPath(); for (let i = 1; i < 7; i++) { const xx = x - pw / 2 + 16 + i * (pw - 32) / 7; c.moveTo(xx, top + 36); c.lineTo(xx + (xx - x) * 0.06, y); } c.stroke(); }
  emblem(c, p, x, top + ph * 0.45, pw * 0.26);
  // gooseneck mics toward his mouth + a bunch of press mics with foam covers (plain colours, no logos)
  c.strokeStyle = pc(p, "#2a2a28", "#04060c"); c.lineWidth = 4;
  for (const s of [0, 1]) { const b: P2 = [x + pw * 0.25 + s * 14, top - 4], e: P2 = [mouth[0] - 46 - s * 8, mouth[1] + 26 + s * 14]; c.beginPath(); c.moveTo(b[0], b[1]); c.quadraticCurveTo(b[0] + 10, (b[1] + e[1]) / 2, e[0], e[1]); c.stroke(); c.fillStyle = pc(p, "#1a1a18", "#03050a"); c.beginPath(); c.ellipse(e[0] + 6, e[1] - 3, 15, 9, -0.5, 0, TAU); c.fill(); }
  const cols = ["#c42a24", "#2a5aa8", "#e8c040", "#2a2a28", "#f2eee2", "#3a8a4a"];
  for (let i = 0; i < 6; i++) { const mx = x - pw * 0.1 + i * 20, my = top - 60 - 34 * hash(i); c.strokeStyle = pc(p, "#2a2a28", "#04060c"); c.lineWidth = 5; c.beginPath(); c.moveTo(mx - 10, top + 4); c.lineTo(mx, my); c.stroke(); c.fillStyle = pc(p, cols[i], "#0c1220"); c.beginPath(); c.roundRect(mx - 11, my - 28, 22, 32, 7); c.fill(); c.fillStyle = pc(p, "#1a1a18", "#03050a"); c.beginPath(); c.ellipse(mx, my - 31, 12, 14, 0, 0, TAU); c.fill(); }
  c.fillStyle = pc(p, "#f2eee2", "#2a3450"); c.fillRect(x - pw * 0.3, top - 14, 70, 12); // notes on the lectern
}
const CHIEF_LOOK = (p: Pal): Look => ({ age: "adult", hairStyle: "short", jacket: true, line: cvl(p, 0.95) });
function chiefFig(c: C2, p: Pal, t: number) {
  const talk = Math.max(0, Math.sin(t * 9.3) * 0.5 + Math.sin(t * 5.1 + 1) * 0.4) * (0.6 + 0.4 * Math.sin(t * 0.9));
  const gest = settle(t, CUE("panglima") + 1.4, CUE("panglima") + 2.2, 0, 1, 0.1) * (1 - sst(C_D2 - 0.8, C_D2 - 0.2, t));
  const pose: SidePose = { dir: -1, head: 0.04 + 0.03 * Math.sin(t * 0.7), jaw: 0.35 * talk, idle: { t, seed: 5, amount: 0.5 }, gripB: "relaxed", curlB: 0.5, reachB: [CH.x - 0.2 * CH.h, CH.y - 0.57 * CH.h], gripF: "open", curlF: 0.3,
    reachF: [CH.x - (0.2 + 0.05 * gest) * CH.h, CH.y - (0.6 + 0.14 * gest + 0.015 * Math.sin(t * 2.2) * gest) * CH.h] };
  let J: Joints | null = null;
  tinted(c, p, "mal", CH.x, CH.y, CH.h, 3, (k) => { J = sideFigure(k, CH.x, CH.y, CH.h, p.fig, CHIEF_LOOK(p), pose); });
  const JJ = J as unknown as Joints, Lc = JJ.local;
  // beret (dark, slumped to the back), a plain round badge over the front (no text); ribbon bar on the chest
  c.save(); c.translate(JJ.x, JJ.y); c.scale(JJ.d, 1); c.translate(Lc.head[0], Lc.head[1]); c.rotate(Lc.headPitch); c.scale(Lc.HS, Lc.HS);
  c.fillStyle = pc(p, "#2a3a26", "#04080f"); c.beginPath(); c.ellipse(-0.15, -0.78, 0.86, 0.26, -0.12, 0, TAU); c.fill(); c.beginPath(); c.ellipse(-0.55, -0.66, 0.42, 0.22, 0.4, 0, TAU); c.fill();
  c.strokeStyle = pc(p, "#1a2418", "#02050a"); c.lineWidth = 0.08; c.beginPath(); c.moveTo(-0.72, -0.5); c.quadraticCurveTo(-0.05, -0.62, 0.6, -0.52); c.stroke(); // headband
  c.fillStyle = pc(p, "#c8a448", "#3a3a3a"); c.beginPath(); c.arc(0.36, -0.72, 0.11, 0, TAU); c.fill();
  c.restore();
  c.save(); c.translate(JJ.x, JJ.y); c.scale(JJ.d, 1); const sh = Lc.sh as P2;
  const rc = ["#c42a24", "#e8c040", "#2a5aa8", "#3a8a4a", "#f2eee2"]; for (let i = 0; i < 6; i++) { c.fillStyle = pc(p, rc[i % 5], "#1a2236"); c.fillRect(sh[0] + 0.02 * CH.h + (i % 3) * 0.012 * CH.h, sh[1] + 0.06 * CH.h + Math.floor(i / 3) * 0.008 * CH.h, 0.011 * CH.h, 0.007 * CH.h); }
  c.restore();
}
function pressFg(c: C2, p: Pal, t: number) { // the backs of the press (soft, out of focus, low): heads/shoulders, a video camera, raised phones
  const f = pc(p, "#2a2420", "#02040a"); c.save(); c.filter = "blur(6px)"; c.translate(0, 140);
  for (let i = 0; i < 6; i++) { const x = -40 + i * 200 + 30 * hash(i), y = 1700 + 60 * hash(i * 2), s = 1 + 0.2 * hash(i); c.fillStyle = f; c.beginPath(); c.ellipse(x, y - 160 * s, 60 * s, 70 * s, 0, 0, TAU); c.fill(); c.beginPath(); c.moveTo(x - 160 * s, y + 200); c.quadraticCurveTo(x - 150 * s, y - 80 * s, x, y - 90 * s); c.quadraticCurveTo(x + 150 * s, y - 80 * s, x + 160 * s, y + 200); c.fill(); }
  c.fillStyle = f; c.fillRect(120, 1350, 200, 110); c.beginPath(); c.ellipse(320, 1405, 30, 46, 0, 0, TAU); c.fill(); c.fillRect(200, 1460, 16, 300); // video camera
  if (DK(p)) glowDot(c, 140, 1370, 14, 0.8 * (0.5 + 0.5 * Math.pow(Math.max(0, Math.sin(t * 3)), 4)), "255,60,40"); // tally light
  for (let i = 0; i < 3; i++) { const x = 560 + i * 180, y = 1420 - 40 * hash(i) + 8 * Math.sin(t * 0.8 + i); c.fillStyle = f; c.fillRect(x - 30, y, 60, 100); c.strokeStyle = f; c.lineWidth = 18; c.beginPath(); c.moveTo(x, y + 100); c.lineTo(x - 20, y + 360); c.stroke(); if (DK(p)) { c.fillStyle = "rgba(170,205,255,0.5)"; c.fillRect(x - 24, y + 6, 48, 86); } else { c.fillStyle = "rgba(220,236,250,0.9)"; c.fillRect(x - 24, y + 6, 48, 86); } }
  c.restore(); c.filter = "none";
}
const FLASH = [34.6, 35.9, 37.2, 38.3];
const flashAt = (t: number) => FLASH.reduce((m, f) => Math.max(m, gs(t - f, 0.06)), 0);
function chiefRoom(c: C2, p: Pal, t: number, L: LayerFn) {
  L(0.6); cached(c, p, "h19_room", -300, -300, 1700, 2280, 0.5, (k) => room(k, p));
  flag(c, p, 1000, 1180, 900, t, "army"); flag(c, p, 130, 1180, 900, t + 1.3, "mys");
  L(1); chiefFig(c, p, t); podium(c, p, CH.x - 0.36 * CH.h, CH.y + 10, 0.56 * CH.h, 250, [CH.x - 0.07 * CH.h, CH.y - 0.9 * CH.h]);
  fogBand(c, p, 900, 120, lit(p) ? 0.08 : 0.12, t * 0.4, 5, -300, 1400);
  L(1.3); pressFg(c, p, t);
  for (let i = 0; i < 3; i++) gnats(c, p, t, 300 + i * 300, 300, 40, 6, i); // dust motes in the lamp light
}
// ---- split screen: two watch dials (19 vs 2)
function dial(c: C2, p: Pal, x: number, y: number, r: number, t: number, run: boolean, num: string) {
  c.fillStyle = pc(p, "#2a2824", "#0a0f1a"); c.beginPath(); c.arc(x, y, r * 1.12, 0, TAU); c.fill();
  c.fillStyle = pc(p, "#1e221a", "#060a12"); c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
  c.strokeStyle = pc(p, "#e8e0c8", "#4a5a7a"); c.lineWidth = 2; c.beginPath(); for (let i = 0; i < 60; i++) { const a = (i / 60) * TAU, r0 = i % 5 ? r * 0.92 : r * 0.84; c.moveTo(x + Math.sin(a) * r0, y - Math.cos(a) * r0); c.lineTo(x + Math.sin(a) * r * 0.98, y - Math.cos(a) * r * 0.98); } c.stroke();
  txt(c, num, x, y + r * 0.36, r * 0.5, pc(p, "#f2ecda", "#8a9ac0"), 900);
  txt(c, "HARI", x, y + r * 0.66, r * 0.13, pc(p, "#c8bea0", "#6a7a9a"), 700, "center", 4);
  const sp = run ? t * 2.4 : 0, hA = (run ? sp * 0.08 : 0) + 0.3, mA = (run ? sp : 0) + 4.2, sA = run ? t * 9 : 0.61 * TAU + 0.02 * Math.pow(Math.max(0, Math.sin(t * TAU)), 8);
  const hand = (a: number, len: number, w: number, col: string) => { c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = col; c.beginPath(); c.moveTo(-w, r * 0.1); c.lineTo(0, -len); c.lineTo(w, r * 0.1); c.closePath(); c.fill(); c.restore(); };
  hand(hA, r * 0.45, r * 0.05, pc(p, "#d8d2bc", "#46567a")); hand(mA, r * 0.7, r * 0.035, pc(p, "#d8d2bc", "#46567a"));
  c.save(); c.translate(x, y); c.rotate(sA); c.strokeStyle = pc(p, "#c42a24", "#7a3a4a"); c.lineWidth = 3; c.beginPath(); c.moveTo(0, r * 0.18); c.lineTo(0, -r * 0.8); c.stroke(); c.restore();
  c.fillStyle = pc(p, "#8a8678", "#2a3450"); c.beginPath(); c.arc(x, y, r * 0.05, 0, TAU); c.fill();
  if (DK(p)) for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; glowDot(c, x + Math.sin(a) * r * 0.76, y - Math.cos(a) * r * 0.76, r * 0.1, 0.3, "190,255,200"); }
  if (lit(p)) { c.strokeStyle = p.ink; c.lineWidth = 3; c.beginPath(); c.arc(x, y, r * 1.12, 0, TAU); c.stroke(); }
  // strap stubs
  c.fillStyle = pc(p, "#3a3a28", "#05080f"); c.fillRect(x - r * 0.45, y - r * 1.9, r * 0.9, r * 0.8); c.fillRect(x - r * 0.45, y + r * 1.1, r * 0.9, r * 0.8);
}
function splitDials(c: C2, p: Pal, t: number) {
  const k = settle(t, C_D2, C_D2 + 0.4, 0, 1, 0.06);
  c.fillStyle = pc(p, "#c8ccc0", "#0a1222"); c.fillRect(-200, -200, 740, 2400); c.fillStyle = pc(p, "#e0c49a", "#1a1420"); c.fillRect(540, -200, 800, 2400);
  if (lit(p)) { c.fillStyle = "rgba(30,20,10,0.08)"; for (let i = 0; i < 200; i++) c.fillRect(hash(i * 2.3) * 1080, hash(i * 3.7) * 1920, 3, 3); }
  dial(c, p, 270, 900 - 30 * (1 - k), 170, t, true, "19");
  dial(c, p, 790, 900 + 30 * (1 - k), 170, t, false, "2");
  txt(c, "BAGI PASUKAN SAR", 270, 660, 28, pc(p, "#2a2a24", "#8a9ac0"), 800, "center", 2);
  txt(c, "KATANYA", 790, 660, 28, pc(p, "#5a2a10", "#c89a7a"), 800, "center", 3);
  c.fillStyle = pc(p, "#1a1410", "#02040a"); c.fillRect(536, -200, 8, 2400);
}
function chiefShot(): Shot {
  return {
    name: "chief", a: CA, b: CB, dust: 0.2,
    draw: (c, p, _u, t, L) => { if (t < C_D2) chiefRoom(c, p, t, L); else { L(1); splitDials(c, p, t); } },
    lights: (_u, t) => (t < C_D2 ? [spot(540, -100, 1500, 0.55, [255, 246, 226]), cone([900, -300], [CH.x - 60, CH.y - 600], 260, 0.45, WARM, 0.5), spot(CH.x - 40, CH.y - 640, 420, 0.35, WARM), spot(540, 1600, 900, 0.18, [255, 246, 226]),
      spot(300, 1300, 1400, 0.9 * flashAt(t), [255, 255, 250])] : [spot(270, 900, 900, 0.75, [235, 240, 255]), spot(790, 900, 900, 0.75, [255, 214, 160])]),
    amb: (_u, t) => (t < C_D2 ? 0.34 : 0.5),
    cam: (_u, t) => (t < C_MED ? { z: move(t, CA - 0.3, C_MED, 1.06, 1.12), cx: move(t, CA - 0.3, C_MED, 560, 580), cy: move(t, CA - 0.3, C_MED, 980, 960), rot: 0 }
      : t < C_D2 ? { z: move(t, C_MED, C_D2, 1.75, 1.85), cx: move(t, C_MED, C_D2, 560, 570), cy: move(t, C_MED, C_D2, 800, 780), rot: 0 }
        : { z: 1.04, cx: 540, cy: 960, rot: 0 }),
  };
}

// =================================================================================================
// 4. MYSTIC (40.38-45.9), katanya amber + breathPhase: a) the empty path with the trail ribbons, mist breathing, slow push-in;
//    [menolak] b) close on one ribbon, fluttering in the mist; [dibuktikan] c) close on the watch in the leaves: its second hand trembles on
//    one second and does not move on.
// =================================================================================================
const [MA, MB] = SHOT_RANGE("mystic"), M_ME = snap(CUE("menolak")), M_DI = snap(CUE("dibuktikan"));
const brA = (t: number) => 0.5 + 0.5 * Math.sin(breathPhase(t));
const MRB: P2 = [560, TY - 330];
function mysticScene(c: C2, p: Pal, t: number, L: LayerFn) {
  const b = brA(t);
  if (t < M_DI) {
    drawTrail(c, p, L, t, { scroll: 8800, ribbons: true, people: () => {
      L(1); c.strokeStyle = BARK(p, 3); c.lineWidth = 12; c.beginPath(); c.moveTo(MRB[0] + 10, TY - 24); c.quadraticCurveTo(MRB[0] - 4, TY - 300, MRB[0] + 16, TY - 640); c.stroke();
      for (let j = 0; j < 7; j++) leafV(c, p, MRB[0] + 12, TY - 620 + j * 40, 60 + 20 * hash(j), j % 2 ? -0.5 : Math.PI + 0.5, 0.28, LEAF(p, j));
      ribbonOnTrunk(c, p, MRB[0] + 2, MRB[1], 7, 1.6, t, 9, 0.5 + 0.6 * b);
      // his boot prints on the path, fading forward (the last ones half filled with water)
      for (let i = 0; i < 6; i++) { const x = 160 + i * 130, y = TY - 4 + (i % 2) * 14; c.save(); c.translate(x, y); c.fillStyle = shade(p, 0.35 - i * 0.04); c.beginPath(); c.ellipse(0, 0, 26, 8, 0.05, 0, TAU); c.fill(); if (i > 3) { c.fillStyle = pc(p, "rgba(220,230,236,0.5)", "rgba(110,130,170,0.3)"); c.beginPath(); c.ellipse(2, 0, 16, 4, 0, 0, TAU); c.fill(); } c.restore(); }
    }, front: () => { fogBand(c, p, TY - 120, 160, (lit(p) ? 0.3 : 0.34) * (0.5 + 0.6 * b), t * 0.8, 13, -300, 1400); } });
  } else drawFloor(c, p, L, t, { stuck: 1, date: 18 });
  for (let i = 0; i < 4; i++) fogBand(c, p, 700 + i * 200, 140, (lit(p) ? 0.12 : 0.16) * (0.4 + 0.6 * b), t * (0.6 + 0.2 * i), 20 + i, -300, 1400);
  katanya(c, p, t, 1);
}
function mysticShot(): Shot {
  return {
    name: "mystic", a: MA, b: MB, dust: 0.5,
    draw: (c, p, _u, t, L) => mysticScene(c, p, t, L),
    lights: (_u, t) => { const k = 0.9 + 0.12 * brA(t); return t < M_DI ? trailLights(t, DAWN, k) : floorLights(t, { col: DAWN, k: 0.85 * k }); },
    amb: (_u, t) => (t < M_DI ? 0.3 : 0.2),
    cam: (_u, t) => (t < M_ME ? { z: move(t, MA - 0.2, M_ME, 1.08, 1.22), cx: move(t, MA - 0.2, M_ME, 540, 560), cy: move(t, MA - 0.2, M_ME, 900, 880), rot: 0 }
      : t < M_DI ? { z: move(t, M_ME, M_DI, 2.3, 2.45), cx: MRB[0] + 30, cy: MRB[1] + 50, rot: 0 }
        : { z: move(t, M_DI, MB + 0.4, 2.2, 2.4), cx: WATCH.x + 10, cy: WATCH.y - 20, rot: 0 }),
  };
}

// =================================================================================================
// 5. QUESTION (45.9-48.74): back to the hook (scenesA): the watch ticking in the leaves at dusk, the stone, the ribbon. A slow pull-back
//    with the heartbeat from close on the watch; it ENDS EXACTLY on hook frame 0 (LOOP).
// =================================================================================================
const [QUA, QUB] = SHOT_RANGE("question");
type HookDraw = (c: C2, p: Pal, L: LayerFn, t: number) => void;
const SAX = A as unknown as { drawBorderHook?: HookDraw; hookLights?: (t: number) => Light[]; HOOK_CAM0?: Cam; HOOK_AMB?: number };
const qt = (t: number) => t - QUB;                   // the hook's clock: at the end of the question it reads 0 (= hook frame 0)
const qz = (t: number) => move(t, QUA, QUB - 0.1, 0, 1);
const QCAM0: Cam = { z: 1.06, cx: 540, cy: 980, rot: 0 };
function drawQuestion(c: C2, p: Pal, _u: number, t: number, L: LayerFn) {
  if (SAX.drawBorderHook) SAX.drawBorderHook(c, p, L, qt(t)); else drawFloor(c, p, L, qt(t), {});
}
const questionLights = (_u: number, t: number): Light[] => {
  const hp = heartPulse(t) * (1 - qz(t)), ls = SAX.hookLights ? SAX.hookLights(qt(t)) : floorLights(qt(t));
  return ls.concat([spot(WATCH.x, WATCH.y, 220, 0.18 * hp, [255, 120, 90])]);
};
const questionCam = (_u: number, t: number): Cam => {
  const e = SAX.HOOK_CAM0 ?? QCAM0, q = qz(t), pin: P2 = [WATCH.x + 20, WATCH.y - 40];
  return { z: lerp(1.9, e.z, q) + 0.012 * heartPulse(t) * (1 - q), cx: lerp(pin[0], e.cx, q), cy: lerp(pin[1], e.cy, q), rot: 0 };
};

// ================================================================= assembly
const [ENA, ENB] = SHOT_RANGE("end");
const RAW: Shot[] = [
  foundShot(), outShot(), chiefShot(), mysticShot(),
  { name: "question", a: QUA, b: QUB, draw: drawQuestion, lights: questionLights, dust: 0.35, amb: (_u, t) => (SAX.HOOK_AMB ?? 0.12) + 0.015 * heartPulse(t) * (1 - qz(t)), cam: questionCam },
  { name: "end", a: ENA, b: ENB, draw: (c) => { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = "#000"; c.fillRect(0, 0, W, H); c.restore(); }, lights: () => [], amb: () => 0, cam: () => ({ z: 1.04, cx: 540, cy: 960, rot: 0 }) },
];
void fg; void clamp; void mist; void cone; void flyer; void fern; void ginger; void drip; void fallLeaf; void SOIL; void LITR; void INK; void watch; void LUME; void rootP; void litter;
/** hard cuts (found -> out, chief -> mystic): the frame straddling the boundary is drawn by the earlier shot. scenesA's shots are in the
 *  pool. Dissolve boundaries (found, chief, question) and the smash to end are left alone. */
const POOL: Shot[] = [...(((A as unknown as { SHOTS_A?: Shot[] }).SHOTS_A) ?? []), ...RAW];
export type { RGB };
export const SHOTS_B: Shot[] = A.chain ? A.chain(RAW, ["out", "mystic"], POOL) : RAW;
