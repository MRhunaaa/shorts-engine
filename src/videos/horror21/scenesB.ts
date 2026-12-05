// Horror21 "Tualang Kebal" (Tinta Suluh 18), shots B: prayer, fall, permit, replant, question, end. QUALITY v2 + analytics rules.
// TRUE REPORTS (Sinar Harian x2, Utusan, Kosmo x3, Feb 2026): before starting on 5 Feb 2026 the team held solat hajat and Quran recitation;
// nearly three hours later the tree fell; the Forestry Department had given permission; Sahabat Alam Malaysia (SAM) criticised the loss of a
// heritage tree; sections of the trunk were replanted ("disemadi") in the project area.
// RESPECT: the prayer is calm and plain: men standing in a line, heads bowed, then hands raised in doa, soft morning light. No text, no book,
// nothing eerie in that shot, and it is never shown as the cause of the fall (a hard cut and the chainsaw work come between: "selepas" only).
// Workers stay far back and unharmed. No real crests or logos: the letter carries plain typed text; the banner says only "WARISAN".
// Every time comes from timeline.json via types.ts (CUE / SHOT_RANGE / heartPulse / mist). In-shot hard cuts land on half frames (snap());
// the frame straddling a hard shot boundary (crew->prayer, prayer->fall, permit->replant, question->end) is drawn by the earlier shot
// (A.chain over A+B). The question shot reuses scenesA's loop helper and ends EXACTLY on hook frame 0.
import { C2, Pal } from "../horror1/paint";
import { Shot, Light, Cam, SHOT_RANGE, CUE, W, H, NOON, DAWN, WARM, SUNRISE, MOON, move, settle, heartPulse, mist } from "./types";
import { lit, fg, fogBand, hash, clamp, lerp, gust } from "./kit";
import { penduduk } from "./cast";
import * as A from "./scenesA";
import type { LayerFn, P2 } from "./scenesA";

const { TAU, pc, DK, fmod, gs, snap, spot, cone, txt, cached, cachedBlur, glowDot, puff, moth, fallLeaf, leafV, leafS, fern, fernClump, hangVine, crown, crowns, forestRows,
  litter, rootP, mushrooms, butterfly, flyer, antTrail, gnats, groundShadow, LEAF, LEAFD, shade, poly, TB, EARTH, skyGrad, tualangTrunk, fin, limb, beeComb, bees, notch,
  chainsaw, crane, lorry, excavator, worker, lalang, birds, clouds, pebbles, tyreTracks, ribbonRW, cutsCam, forestWall } = A;
const pos = (x: number) => Math.max(0, x);

// =================================================================================================
// 1. PRAYER (24.55-28.52): a) a line of workers standing quietly in the morning mist at the edge of the clearing, heads bowed;
//    b) [solat] closer on three of them: hands raised in doa, palms up, eyes closed. Soft light shafts, dust motes, leaves drifting.
// =================================================================================================
const [PA, PB] = SHOT_RANGE("prayer"), P_SO = snap(CUE("solat"));
function prStatic(k: C2, p: Pal) {
  skyGrad(k, p, -300, 1300, ["#dcdcd0", "#ece4d2", "#e8dcc8"], ["#1a243e", "#222c48", "#262e4a"]);
  forestWall(k, p, -300, 1400, 1260, -60, 81);
  crowns(k, -300, 1400, (x) => -120 + 60 * Math.sin(x * 0.01), 110, 15, pc(p, "#6e7656", "#060c18"));
  const g = k.createLinearGradient(0, 1200, 0, 2000); g.addColorStop(0, pc(p, "#a89a70", "#121a2c")); g.addColorStop(1, pc(p, "#8e7a58", "#0e1424")); k.fillStyle = g; k.fillRect(-300, 1230, 1700, 800);
  for (let i = 0; i < 90; i++) lalang(k, -260 + hash(i * 5.7) * 1620, 1250 + hash(i * 2.1) * 700, 20 + 30 * hash(i * 2), (hash(i * 3) - 0.5) * 0.5, i + 500, pc(p, "#7a8448", "#0c1626"), 1.6);
  pebbles(k, p, -300, 1400, 1300, 1980, 80, 23, 1.4);
  for (let i = 0; i < 14; i++) leafV(k, p, -200 + hash(i * 4.4) * 1500, 1400 + hash(i * 2.2) * 560, 50 + 40 * hash(i), hash(i * 7) * TAU, 0.3, A.LITR(p, i));
}
function drawPrayer(c: C2, p: Pal, _u: number, t: number, L: LayerFn) {
  const ms = mist(t), g0 = gust(t);
  L(0.6); cached(c, p, "h21_pr_static", -300, -300, 1700, 2300, 0.45, (k) => prStatic(k, p));
  birds(c, p, t, 3, 61, 120, 10, 8);
  for (let i = 0; i < 4; i++) hangVine(c, p, 80 + i * 300, -300, 800 + 300 * hash(i * 9), 0.5 * Math.sin(t * 0.5 + i) * (0.4 + g0), LEAFD(p, i), 140 + i);
  fogBand(c, p, 1150, 160, (lit(p) ? 0.36 : 0.42) * (0.6 + ms), t, 61, -300, 1400);
  L(1);
  if (t < P_SO) { // ---- a) the line, heads bowed, still
    for (let i = 7; i >= 0; i--) { const k = 1 / (1 + 0.26 * i), Hh = 672 * k, y = 1200 + 560 * k, x = lerp(760, 250, k) + 20 * Math.sin(i * 1.7);
      groundShadow(c, p, x + 20 * k, y + 2, 110 * k, 10 * k, 0.32);
      worker(c, p, x, y, Hh, { dir: 1, head: 0.3 + 0.02 * Math.sin(t * 0.4 + i), gripF: "relaxed", gripB: "relaxed", reachF: [x + 0.08 * Hh, y - 0.5 * Hh], reachB: [x + 0.09 * Hh, y - 0.49 * Hh], idle: { t, seed: 400 + i, amount: 0.2 } }, t, 400 + i, { hat: i, vest: i });
      if (i === 3) fogBand(c, p, 1440, 60, (lit(p) ? 0.18 : 0.24) * (0.6 + ms), t * 0.8, 63, -300, 1400); }
  } else { // ---- b) three men, hands raised in doa (eased), eyes closed
    const r = settle(t, P_SO + 0.15, P_SO + 1.5, 0, 1, 0.04);
    [[760, 1880, 900, 2], [500, 1970, 1030, 1], [210, 2060, 1152, 0]].forEach(([x, y, Hh, i]) => {
      const W2 = (fx: number, fy: number): P2 => [x + fx * Hh, y - fy * Hh], dl = 0.12 * i;
      const rr = clamp(r - dl * 0.3);
      worker(c, p, x, y, Hh, { dir: 1, head: 0.32 + 0.015 * Math.sin(t * 0.5 + i), eye: 0.85, gripF: "open", gripB: "open", curlF: 0.4, curlB: 0.4,
        reachF: [lerp(W2(0.07, 0.5)[0], W2(0.085, 0.725)[0], rr), lerp(W2(0.07, 0.5)[1], W2(0.085, 0.725)[1], rr)],
        reachB: [lerp(W2(0.08, 0.49)[0], W2(0.075, 0.715)[0], rr), lerp(W2(0.08, 0.49)[1], W2(0.075, 0.715)[1], rr)], idle: { t, seed: 420 + i, amount: 0.15 } }, t, 420 + i, { hat: i + 1, vest: i });
    });
  }
  // living: dust motes in the shafts, drifting leaves, a butterfly, gnats, dew glints on the grass
  for (let i = 0; i < 30; i++) { const x = 100 + hash(i * 3.3) * 900 + 20 * Math.sin(t * 0.4 + i), y = 200 + fmod(hash(i * 1.7) * 1400 + t * (5 + 5 * hash(i)), 1400); c.fillStyle = pc(p, "rgba(255,248,226,0.45)", "rgba(170,190,230,0.3)"); c.beginPath(); c.arc(x, y, 1.4 + 1.2 * hash(i * 2), 0, TAU); c.fill(); }
  for (let i = 0; i < 7; i++) fallLeaf(c, p, t, i + 120, -50, 1130, -100, 1900, 9 + 3 * hash(i), 18);
  { const a = t * 0.8, x = 900 + 60 * Math.sin(a), y = 1050 + 40 * Math.sin(a * 1.3); butterfly(c, p, x, y, 9, Math.sin(t * 10), 0.3 * Math.sin(a), "#f2f0e4"); }
  gnats(c, p, t, 900, 800, 70, 16, 61);
  for (let i = 0; i < 16; i++) { const x = hash(i * 2.3) * 1080, y = 1500 + hash(i * 4.1) * 400, gl = Math.pow(pos(Math.sin(t * 1.3 + i * 1.9)), 8); c.fillStyle = pc(p, `rgba(255,255,250,${0.3 + 0.6 * gl})`, `rgba(170,190,230,${0.2 + 0.5 * gl})`); c.beginPath(); c.arc(x, y, 1.5 + 2 * gl, 0, TAU); c.fill(); }
  fogBand(c, p, 1880, 110, (lit(p) ? 0.14 : 0.2) * (0.6 + ms), t * 0.6, 65, -300, 1400);
  L(1.4); fg(c, p, L, () => { fern(c, 1160, 2000, 380, Math.PI + 0.8 + 0.04 * Math.sin(t * 0.7), 0, p.fig, 4); }, 10);
}
const prayerLights = (_u: number, t: number): Light[] => [spot(100, 200, 1400, 0.5, DAWN), spot(800, 300, 1000, 0.3, SUNRISE),
  spot(400, 1400, 1000, 0.42, DAWN), spot(540, 600, 1000, 0.3, SUNRISE), spot(500, 1250, 500, t >= P_SO ? 0.25 : 0.12, WARM)];
const prayerCam = cutsCam([{ a: PA, z0: 1.08, z1: 1.12, cx0: 520, cy0: 1060, cx1: 530, cy1: 1050 }, { a: P_SO, z0: 1.06, z1: 1.1, cx0: 520, cy0: 1060, cx1: 520, cy1: 1040 }], PB);

// =================================================================================================
// 2. FALL (28.52-31.83): a) a chainsaw bites into the base (sawdust, chips, exhaust); b) [tiga] wide: the crane rope on the trunk, the crew far
//    back behind the tape; a long creak (the crown shivers, a slow lean); [tumbang] the giant comes down to the right in a slow, eased fall,
//    dust and leaves burst up, birds lift off the crown.
// =================================================================================================
const [FA, FB] = SHOT_RANGE("fall"), F_TI = snap(CUE("tiga")), F_TU = CUE("tumbang");
const PIV: P2 = [560, 1430];
const fallAng = (t: number) => {
  const lean = move(t, F_TI + 0.2, F_TU - 1.1, 0, 0.045), q = clamp((t - (F_TU - 1.1)) / 1.2), fall = (Math.PI / 2 - 0.16) * Math.pow(q, 2.3);
  const k = t - (F_TU + 0.1), bounce = k > 0 ? -0.035 * Math.exp(-k / 0.18) * Math.sin(k * 22) : 0;
  return lean + fall + bounce;
};
const IMPACT = F_TU + 0.1; // lands on the word, clear of the dissolve into permit
function fallFar(k: C2, p: Pal) {
  skyGrad(k, p, -300, 1500, ["#cfd4cc", "#e2dece", "#e8dcc6"], ["#141e38", "#1c2642", "#222a46"]);
  forestWall(k, p, -300, 1400, 1400, 420, 91);
  crowns(k, -300, 1400, (x) => 1080 + 50 * Math.sin(x * 0.012), 90, 17, pc(p, "#7a8460", "#0a1426"));
}
function fallGround(k: C2, p: Pal) {
  const g = k.createLinearGradient(0, 1380, 0, 2000); g.addColorStop(0, EARTH(p, 2)); g.addColorStop(1, EARTH(p, 1)); k.fillStyle = g; k.fillRect(-300, 1400, 1700, 620);
  tyreTracks(k, p, [[-300, 1700], [400, 1620], [1400, 1680]], 30, 0.22); tyreTracks(k, p, [[-300, 1800], [500, 1720], [1400, 1790]], 30, 0.2);
  pebbles(k, p, -300, 1400, 1420, 1980, 160, 29, 1.6);
  fin(k, p, [500, 1330], [330, 1450], [520, 1450], 10, -1, 12); fin(k, p, [620, 1330], [800, 1452], [600, 1452], 10, 1, 12); // stump buttresses
  k.fillStyle = TB(p, 1); k.fillRect(480, 1360, 160, 92);
}
/** the falling part of the tree (static, drawn rotated about PIV) */
function fallTree(k: C2, p: Pal) {
  tualangTrunk(k, p, 560, 1440, 170, 105, 250, 51);
  limb(k, p, [550, 290], [400, 190], [170, 170], 44, 14); limb(k, p, [570, 280], [720, 170], [960, 160], 42, 14); limb(k, p, [560, 260], [540, 140], [470, 40], 34, 12); limb(k, p, [560, 260], [600, 130], [700, 50], 32, 10);
  for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI, x = 560 + Math.cos(a) * 400 * (0.7 + 0.3 * hash(i)), y = 130 - Math.sin(a) * 140 + 30 * hash(i * 2); crown(k, x, y, 80 + 30 * hash(i * 3), 600 + i, LEAF(p, i), 26); }
  for (let i = 0; i < 4; i++) beeComb(k, p, [300, 420, 700, 820][i], [196, 176, 186, 200][i], 30, i);
}
function drawFall(c: C2, p: Pal, _u: number, t: number, L: LayerFn) {
  const ms = mist(t), g0 = gust(t);
  if (t < F_TI) { // ---- a) the chainsaw at the base
    L(1); cached(c, p, "h21_fl_close", -300, -300, 1700, 2400, 0.5, (k) => {
      skyGrad(k, p, -300, 1800, ["#d0d4cc", "#e2dece", "#e8dcc6"], ["#141e38", "#1c2642", "#222a46"]);
      forestWall(k, p, -300, 1400, 1580, 100, 93);
      const g = k.createLinearGradient(0, 1540, 0, 2100); g.addColorStop(0, EARTH(p, 2)); g.addColorStop(1, EARTH(p, 1)); k.fillStyle = g; k.fillRect(-300, 1560, 1700, 560);
      fin(k, p, [760, 1100], [1400, 1700], [760, 1700], 40, 1, 50);
      tualangTrunk(k, p, 1000, 1720, 760, 700, -300, 61);
      k.fillStyle = pc(p, "#d8a868", "#3a3446"); poly(k, [[640, 1380], [740, 1380], [740, 1450], [640, 1450]]); k.fill(); // the open kerf (fresh wood)
      k.fillStyle = pc(p, "#3a2a1a", "#05070d"); k.fillRect(640, 1408, 110, 14);
      litter(k, p, -300, 1400, 1640, 2100, 200, 71, 1.6);
    });
    const vib = 1.2 * Math.sin(t * 47), x = 250, y = 2060, Hh = 1152, saw: P2 = [520 + vib, 1418];
    for (let i = 0; i < 8; i++) { const q = fmod(t / 1.6 + i / 8, 1); puff(c, p, 360 + 30 * Math.sin(q * 5 + i), 1400 - q * 260, 20 + 50 * q, 0.2 * (1 - q), "200,196,190", "80,86,110"); } // exhaust
    worker(c, p, x, y, Hh, { dir: 1, lean: 0.22, head: 0.14, gripF: "fist", gripB: "fist", reachF: [saw[0] - 12, saw[1] - 60], reachB: [saw[0] - 80, saw[1] - 4], idle: { t, seed: 501, amount: 0.15 } }, t, 501, { hat: 2, vest: 1 });
    chainsaw(c, p, saw[0], saw[1], 300, 0.02, t, 1, 1);
    // sawdust spray + chips (deterministic streams), dust haze at the kerf
    for (let i = 0; i < 70; i++) { const q = fmod(t * 2.2 + hash(i * 1.7), 1), an = Math.PI * 0.75 + (hash(i * 3.1) - 0.5) * 0.9, sp = 260 + 260 * hash(i * 2.3), px = 690 + Math.cos(an) * sp * q, py = 1415 + Math.sin(an) * sp * q + 300 * q * q;
      c.fillStyle = pc(p, i % 3 ? "#d8a060" : "#b07838", "#6a6070"); c.globalAlpha = clamp((1 - q) * 1.6); c.fillRect(px, py, i % 5 ? 5 : 9, i % 5 ? 4 : 6); }
    c.globalAlpha = 1; puff(c, p, 690, 1420, 120, 0.3, "236,220,190", "90,90,110");
    for (let i = 0; i < 10; i++) { const q = fmod(t / 3 + hash(i * 9), 1); c.fillStyle = pc(p, "#e0c088", "#40404e"); c.fillRect(600 + hash(i) * 200, 1500 + q * 400, 4, 3); } // dust falling to the ground
    gnats(c, p, t, 300, 900, 80, 14, 71);
    fogBand(c, p, 1700, 90, (lit(p) ? 0.18 : 0.24) * (0.6 + ms), t, 71, -300, 1400);
    return;
  }
  // ---- b) wide: the lean, the fall, the burst
  const ang = fallAng(t), imp = t - IMPACT;
  L(0.4); cached(c, p, "h21_fl_far", -300, -300, 1700, 1800, 0.4, (k) => fallFar(k, p));
  clouds(c, p, t, 4, -100, 400, 71, 8, 0.28);
  fogBand(c, p, 1300, 120, (lit(p) ? 0.3 : 0.36) * (0.6 + ms), t, 73, -300, 1400);
  // the crane (left, far) holding a rope to the trunk: taut, then slack once the fall begins
  L(0.8); const cr = crane(c, p, 150, 1400, 8.5, { dir: 1, ang: 1.2, len: 34, drop: 0, hook: [0, 0], t });
  L(1); cached(c, p, "h21_fl_gnd", -300, 1300, 1700, 720, 0.5, (k) => fallGround(k, p));
  const att: P2 = [PIV[0] + Math.sin(ang) * 760 - Math.cos(ang) * 40, PIV[1] - Math.cos(ang) * 760 - Math.sin(ang) * 40], slack = move(t, F_TU - 1.2, F_TU - 0.1, 0, 1);
  c.strokeStyle = pc(p, "#2a2622", "#070a12"); c.lineWidth = 3; c.beginPath(); c.moveTo(cr.tip[0], cr.tip[1]); c.quadraticCurveTo((cr.tip[0] + att[0]) / 2, (cr.tip[1] + att[1]) / 2 + 40 + 360 * slack, att[0], att[1]); c.stroke();
  // the tree, rotating about the cut (the crown shivers during the creak)
  c.save(); c.translate(PIV[0], PIV[1]); c.rotate(ang); c.translate(-PIV[0], -PIV[1]);
  cached(c, p, "h21_fl_tree", -100, -200, 1300, 1660, 0.5, (k) => fallTree(k, p));
  const shiv = (0.3 + 0.7 * move(t, F_TI, F_TU - 0.6, 0, 1)) * (0.6 + g0);
  for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI, x = 560 + Math.cos(a) * 380, y = 110 - Math.sin(a) * 130; leafV(c, p, x, y, 34, 0.4 * Math.sin(t * (2 + shiv * 3) + i) * shiv + hash(i) * TAU, 0.3, LEAF(p, i)); }
  if (ang < 0.6) for (let i = 0; i < 4; i++) bees(c, p, t, [300, 420, 700, 820][i], [206, 186, 196, 210][i], 40, 6, i * 9);
  c.restore();
  // birds lift off the crown as it starts to go
  for (let i = 0; i < 14; i++) { const k = t - (F_TU - 1.0 + 0.06 * i); if (k < 0) continue; const e = 1 - Math.exp(-k / 0.9), sx = 300 + hash(i * 3.1) * 560, sy = 60 + hash(i * 2.2) * 180;
    flyer(c, sx - (200 + 500 * hash(i)) * e, sy - (250 + 300 * hash(i * 5)) * e, 9 + 4 * hash(i), 0.5 + 0.5 * Math.sin(t * 13 + i), pc(p, "#2a2620", "#03060c")); }
  // impact: a long dust wall along the ground to the right, leaves and twigs thrown up
  if (imp > -0.05) { const q = clamp(imp / 0.4);
    for (let i = 0; i < 16; i++) { const x = 640 + i * 60 + 20 * hash(i), r = (60 + 120 * hash(i * 2)) * (0.3 + 0.9 * q), y = 1440 - r * 0.4 - 80 * q * hash(i * 3); puff(c, p, x, y, r, 0.45 * (1 - 0.3 * q), "226,190,150", "90,80,100"); }
    for (let i = 0; i < 40; i++) { const k = Math.max(0, imp), an = -Math.PI / 2 + (hash(i * 4.1) - 0.5) * 1.6, v = 500 + 600 * hash(i * 2.7), x = 700 + hash(i * 1.3) * 500 + Math.cos(an) * v * k, y = 1430 + Math.sin(an) * v * k + 900 * k * k;
      c.globalAlpha = clamp(1 - k * 1.5); leafS(c, x, y, 16 + 10 * hash(i), k * 12 + i, 4, LEAF(p, i)); } c.globalAlpha = 1; }
  // the crew far back on the left, behind the tape: standing, watching (unharmed)
  for (let i = 0; i < 5; i++) { const x = 40 + i * 70, y = 1660 + 14 * hash(i), Hh = 360 - 10 * i; groundShadow(c, p, x, y, 50, 6, 0.3);
    worker(c, p, x, y, Hh, { dir: 1, head: -0.2 - 0.1 * move(t, F_TU - 1.0, F_TU, 0, 1), idle: { t, seed: 520 + i, amount: 0.3 } }, t, 520 + i, { hat: i, vest: i }); }
  for (let i = 0; i < 6; i++) { const x = -20 + i * 90; c.fillStyle = pc(p, "#c8a070", "#2a2a36"); c.fillRect(x, 1620, 6, 90); }
  for (let i = 0; i < 5; i++) { const x0 = -20 + i * 90, x1 = x0 + 90; c.strokeStyle = i % 2 ? pc(p, "#d83a2a", "#3a2030") : pc(p, "#f2eee2", "#2a3450"); c.lineWidth = 5; c.beginPath(); c.moveTo(x0, 1640); c.quadraticCurveTo((x0 + x1) / 2, 1652 + 4 * Math.sin(t * 2 + i), x1, 1640); c.stroke(); }
  ribbonRW(c, p, 520, 1640, 0.8, t, 3, 0.8);
  for (let i = 0; i < 6; i++) fallLeaf(c, p, t, i + 140, 300, 900, 0, 1400, 6, 16);
  fogBand(c, p, 1500, 90, (lit(p) ? 0.2 : 0.26) * (0.6 + ms), t * 1.2, 75, -300, 1400);
  L(1.4); fg(c, p, L, () => { for (let i = 0; i < 4; i++) lalang(c, 1060 + i * 30, 2000, 380, 0.08 * Math.sin(t + i), 980 + i, p.fig, 6); }, 9);
}
const fallLights = (_u: number, t: number): Light[] => t < F_TI
  ? [spot(200, 300, 1500, 0.5, NOON), spot(700, 1420, 500, 0.45, WARM), spot(400, 1700, 900, 0.3, NOON)]
  : [spot(200, 100, 1600, 0.55, NOON), spot(560, 900, 900, 0.32, WARM), spot(540, 1600, 1100, 0.38, NOON), spot(900, 1400, 600, 0.3 * clamp((t - IMPACT) / 0.3), WARM)];
const fallCam = cutsCam([{ a: FA, z0: 1.08, z1: 1.14, cx0: 520, cy0: 1300, cx1: 540, cy1: 1290 }, { a: F_TI, z0: 1.07, z1: 1.1, cx0: 540, cy0: 980, cx1: 560, cy1: 990 }], FB);

// =================================================================================================
// 3. PERMIT (31.83-37.5): a) top-down on a desk: a typed letter "JABATAN PERHUTANAN" (plain text, no crest) on the alignment map;
//    a rubber stamp comes down (perhutanan) and leaves a round mark; b) [kesal] two people hold a cloth banner "WARISAN" by the felled trunk.
// =================================================================================================
const [MA, MB] = SHOT_RANGE("permit"), M_PE = CUE("perhutanan"), M_KE = snap(CUE("kesal")), STAMP_T = M_PE + 1.4;
const LET = { x: 230, y: 600, w: 620, h: 820, rot: -0.035 };
function deskStatic(k: C2, p: Pal) {
  k.fillStyle = pc(p, "#8a6440", "#0e1220"); k.fillRect(-300, -300, 1700, 2500);
  k.strokeStyle = pc(p, "rgba(50,30,14,0.4)", "rgba(0,0,0,0.4)"); k.lineWidth = 3; k.beginPath(); for (let y = -300; y < 2200; y += 150) { k.moveTo(-300, y); k.lineTo(1400, y + 6); } k.stroke();
  k.lineWidth = 1.2; k.beginPath(); for (let i = 0; i < 120; i++) { const y = -300 + hash(i * 2.3) * 2500, x = -300 + hash(i * 3.1) * 1700; k.moveTo(x, y); k.bezierCurveTo(x + 100, y + 6, x + 200, y - 6, x + 320, y + 2); } k.stroke(); // grain
  // the alignment map under the letter: contours, a river, the red route line, a green dot
  k.save(); k.translate(120, 380); k.rotate(0.06); k.fillStyle = pc(p, "#ece6d0", "#1c2438"); k.fillRect(0, 0, 760, 700);
  k.strokeStyle = pc(p, "rgba(140,110,70,0.5)", "rgba(80,100,140,0.25)"); k.lineWidth = 1.5; for (let r = 0; r < 9; r++) { k.beginPath(); for (let a = 0; a <= TAU + 0.01; a += 0.2) { const rr = 40 + r * 34 + 12 * Math.sin(a * 3 + r); k.lineTo(560 + Math.cos(a) * rr, 220 + Math.sin(a) * rr * 0.7); } k.stroke(); }
  k.strokeStyle = pc(p, "rgba(70,120,170,0.7)", "rgba(80,110,160,0.4)"); k.lineWidth = 5; k.beginPath(); k.moveTo(0, 520); k.bezierCurveTo(200, 460, 300, 640, 760, 560); k.stroke();
  k.strokeStyle = pc(p, "#c4121a", "#5a2a34"); k.lineWidth = 6; k.setLineDash([18, 10]); k.beginPath(); k.moveTo(40, 0); k.bezierCurveTo(200, 200, 260, 400, 420, 700); k.stroke(); k.setLineDash([]);
  k.restore();
  // a folder edge, a ruler, paperclips, a phone face down
  k.fillStyle = pc(p, "#c8a050", "#1e1e28"); k.fillRect(-100, 1500, 520, 380); k.fillStyle = pc(p, "#b08840", "#16161e"); k.fillRect(-100, 1500, 520, 20);
  k.fillStyle = pc(p, "#e8dcb0", "#22283a"); k.save(); k.translate(880, 900); k.rotate(1.4); k.fillRect(0, 0, 500, 46); k.strokeStyle = pc(p, "rgba(40,30,20,0.6)", "rgba(0,0,0,0.4)"); k.lineWidth = 1.5; k.beginPath(); for (let i = 0; i < 50; i++) { k.moveTo(i * 10, 0); k.lineTo(i * 10, i % 5 ? 10 : 18); } k.stroke(); k.restore();
  k.strokeStyle = pc(p, "#9aa0a8", "#3a4258"); k.lineWidth = 3; for (let i = 0; i < 3; i++) { k.beginPath(); k.roundRect(140 + i * 40, 1460 - i * 8, 18, 46, 9); k.stroke(); }
  k.fillStyle = pc(p, "#26262a", "#06080e"); k.beginPath(); k.roundRect(700, 1560, 170, 320, 22); k.fill();
}
function letterStatic(k: C2, p: Pal) {
  k.fillStyle = shade(p, 0.3); k.fillRect(LET.x + 14, LET.y + 16, LET.w, LET.h);
  k.fillStyle = pc(p, "#f8f4ea", "#2a3450"); k.fillRect(LET.x, LET.y, LET.w, LET.h);
  txt(k, "JABATAN PERHUTANAN", LET.x + LET.w / 2, LET.y + 80, 40, pc(p, "#1a1410", "#0c1020"), 900);
  k.fillStyle = pc(p, "#1a1410", "#0c1020"); k.fillRect(LET.x + 60, LET.y + 120, LET.w - 120, 4);
  txt(k, "KEBENARAN", LET.x + 60, LET.y + 190, 26, pc(p, "#1a1410", "#0c1020"), 800, "left");
  k.fillStyle = pc(p, "rgba(30,24,20,0.45)", "rgba(10,14,26,0.6)");
  for (let i = 0; i < 16; i++) { const y = LET.y + 250 + i * 30 + (i > 6 ? 24 : 0); k.fillRect(LET.x + 60, y, (LET.w - 120) * (i === 6 || i === 15 ? 0.45 : 0.82 + 0.18 * hash(i * 3.3)), 9); } // unreadable typed lines
  k.strokeStyle = pc(p, "#1a2a6a", "#1a2440"); k.lineWidth = 3; k.beginPath(); k.moveTo(LET.x + 90, LET.y + 760); k.bezierCurveTo(LET.x + 130, LET.y + 700, LET.x + 160, LET.y + 790, LET.x + 200, LET.y + 740); k.bezierCurveTo(LET.x + 230, LET.y + 710, LET.x + 250, LET.y + 780, LET.x + 300, LET.y + 750); k.stroke(); // signature
}
function stampMark(c: C2, p: Pal, x: number, y: number, a: number) {
  c.save(); c.globalAlpha = a; c.translate(x, y); c.rotate(-0.18); const col = pc(p, "rgba(180,20,34,0.85)", "rgba(110,40,60,0.7)");
  c.strokeStyle = col; c.lineWidth = 6; c.beginPath(); c.arc(0, 0, 92, 0, TAU); c.stroke(); c.lineWidth = 3; c.beginPath(); c.arc(0, 0, 74, 0, TAU); c.stroke();
  txt(c, "DILULUSKAN", 0, 0, 24, col, 900); c.fillStyle = col; c.fillRect(-60, 22, 120, 4); c.fillRect(-60, -26, 120, 4);
  c.restore();
}
function drawPermit(c: C2, p: Pal, _u: number, t: number, L: LayerFn) {
  const ms = mist(t), g0 = gust(t);
  if (t < M_KE) { // ---- a) the desk
    L(1); cached(c, p, "h21_desk", -300, -300, 1700, 2500, 0.5, (k) => deskStatic(k, p));
    c.save(); c.translate(LET.x + LET.w / 2, LET.y + LET.h / 2); c.rotate(LET.rot); c.translate(-(LET.x + LET.w / 2), -(LET.y + LET.h / 2));
    cached(c, p, "h21_letter", LET.x - 20, LET.y - 20, LET.w + 60, LET.h + 60, 0.75, (k) => letterStatic(k, p));
    const sx = LET.x + LET.w - 180, sy = LET.y + LET.h - 170;
    if (t >= STAMP_T) stampMark(c, p, sx, sy, clamp((t - STAMP_T) / 0.06) * 0.95);
    c.restore();
    // the stamp in a hand: comes in from the right, presses, lifts away
    const inK = move(t, STAMP_T - 1.1, STAMP_T - 0.25, 0, 1) * (1 - move(t, STAMP_T + 0.5, STAMP_T + 1.4, 0, 1)), press = gs(t - STAMP_T, 0.12);
    if (inK > 0.001) { const hx = lerp(1300, 700, inK), hy = lerp(1500, 1260, inK) - 40 * (1 - press) * (inK > 0.98 ? 1 : 0), sc = 1 + 0.12 * (1 - press);
      c.fillStyle = shade(p, 0.35 * inK); c.beginPath(); c.ellipse(hx + 40, hy + 40, 110, 90, 0, 0, TAU); c.fill();
      c.save(); c.translate(hx, hy); c.scale(sc, sc);
      c.fillStyle = pc(p, "#3a3a40", "#0a0e18"); c.beginPath(); c.arc(0, 0, 96, 0, TAU); c.fill(); // stamp base
      c.fillStyle = pc(p, "#8a5a30", "#1a1420"); c.beginPath(); c.arc(0, 0, 50, 0, TAU); c.fill(); c.fillStyle = pc(p, "#a06a3a", "#22182a"); c.beginPath(); c.arc(-8, -8, 34, 0, TAU); c.fill(); // wooden knob
      c.fillStyle = pc(p, "#4a6a9a", "#141c30"); poly(c, [[30, -40], [500, -160], [560, 120], [40, 40]]); c.fill(); // sleeve
      c.fillStyle = pc(p, "#6a4a30", "#0a0c14"); c.beginPath(); c.ellipse(20, -6, 60, 46, 0.3, 0, TAU); c.fill(); // hand over the knob
      c.strokeStyle = pc(p, "#6a4a30", "#0a0c14"); c.lineCap = "round"; c.lineWidth = 20; c.beginPath(); for (let i = 0; i < 4; i++) { c.moveTo(0, -40 + i * 24); c.quadraticCurveTo(-50, -30 + i * 24, -40, -10 + i * 24); } c.stroke(); c.lineCap = "butt";
      c.restore(); }
    if (DK(p) && t >= STAMP_T && t < STAMP_T + 0.3) glowDot(c, LET.x + LET.w - 180, LET.y + LET.h - 170, 160, 0.3 * (1 - (t - STAMP_T) / 0.3), "255,200,170");
    // living: coffee steam, the ceiling fan's shadow sweeping, a pen rolling a little, a plant leaf, dust in the window light, a small fly
    c.fillStyle = pc(p, "#f0ece0", "#262e44"); c.beginPath(); c.arc(920, 440, 70, 0, TAU); c.fill(); c.fillStyle = pc(p, "#4a2a14", "#0a0c14"); c.beginPath(); c.arc(920, 440, 54, 0, TAU); c.fill();
    c.strokeStyle = pc(p, "#f0ece0", "#262e44"); c.lineWidth = 14; c.beginPath(); c.arc(1000, 440, 26, -1.2, 1.2); c.stroke();
    for (let i = 0; i < 6; i++) { const q = fmod(t / 2.4 + i / 6, 1); puff(c, p, 920 + 30 * Math.sin(q * 5 + i), 440 - q * 160, 16 + 34 * q, 0.22 * (1 - q), "250,248,240", "120,140,180"); }
    c.save(); c.translate(540, 1000); c.rotate(t * 2.2); c.fillStyle = shade(p, 0.07); for (let i = 0; i < 3; i++) { c.rotate(TAU / 3); c.beginPath(); c.ellipse(380, 0, 360, 60, 0, 0, TAU); c.fill(); } c.restore();
    { const rl = 6 * Math.sin(t * 0.6); c.save(); c.translate(820 + rl, 1490); c.rotate(-0.5); c.fillStyle = pc(p, "#1a2a6a", "#0c1428"); c.fillRect(-90, -8, 180, 16); c.fillStyle = pc(p, "#d8c8a0", "#2a3450"); c.fillRect(70, -9, 26, 18); c.restore(); }
    for (let i = 0; i < 8; i++) leafV(c, p, -40 + 30 * Math.sin(i), 160 + i * 40, 160 + 40 * hash(i), 0.2 + 0.25 * i + 0.04 * Math.sin(t * 0.7 + i), 0.28, LEAF(p, i));
    for (let i = 0; i < 26; i++) { const x = 200 + hash(i * 3.3) * 800 + 20 * Math.sin(t * 0.4 + i), y = fmod(hash(i * 1.7) * 1800 + t * (5 + 4 * hash(i)), 1800); c.fillStyle = pc(p, "rgba(255,248,226,0.4)", "rgba(170,190,230,0.3)"); c.beginPath(); c.arc(x, y, 1.6, 0, TAU); c.fill(); }
    { const q = fmod(t * 0.12, 1), x = lerp(120, 360, q), y = 1260 + 60 * Math.sin(q * 7); c.fillStyle = pc(p, "#1a1410", "#04060c"); c.beginPath(); c.ellipse(x, y, 6, 4, 0, 0, TAU); c.fill(); c.fillStyle = pc(p, "rgba(220,230,240,0.6)", "rgba(100,120,160,0.3)"); c.beginPath(); c.ellipse(x - 4, y - 5, 5, 3, -0.5, 0, TAU); c.ellipse(x + 4, y - 5, 5, 3, 0.5, 0, TAU); c.fill(); } // fly
    return;
  }
  // ---- b) the banner by the felled trunk
  L(0.4); cached(c, p, "h21_ban_far", -300, -300, 1700, 1700, 0.4, (k) => {
    skyGrad(k, p, -300, 1300, ["#c4c8c4", "#d8d8d0", "#e0dccc"], ["#121c34", "#1a2440", "#1e2844"]);
    forestWall(k, p, -300, 1400, 1180, 380, 101);
    crowns(k, -300, 1400, (x) => 1060 + 40 * Math.sin(x * 0.012), 80, 19, pc(p, "#7a8460", "#0a1426"));
  });
  clouds(c, p, t, 6, -100, 500, 81, 14, 0.35); birds(c, p, t, 3, 83, 300, 9, 8);
  fogBand(c, p, 1160, 100, (lit(p) ? 0.3 : 0.36) * (0.6 + ms), t, 81, -300, 1400);
  L(1); cached(c, p, "h21_ban_mid", -300, 1000, 1700, 1100, 0.5, (k) => {
    const g = k.createLinearGradient(0, 1180, 0, 2000); g.addColorStop(0, EARTH(p, 2)); g.addColorStop(1, EARTH(p, 1)); k.fillStyle = g; k.fillRect(-300, 1180, 1700, 900);
    pebbles(k, p, -300, 1400, 1300, 1980, 140, 37, 1.6); tyreTracks(k, p, [[-300, 1800], [500, 1700], [1400, 1760]], 30, 0.22);
    // the felled trunk lying across the mid-ground, cut end (rings) at the left, and the stump at right
    { const lg = k.createLinearGradient(0, 1140, 0, 1300); lg.addColorStop(0, TB(p, 2)); lg.addColorStop(0.35, TB(p, 0)); lg.addColorStop(1, TB(p, 3)); k.fillStyle = lg; }
    k.beginPath(); k.moveTo(60, 1150); k.lineTo(1400, 1130); k.lineTo(1400, 1290); k.lineTo(60, 1300); k.closePath(); k.fill();
    k.fillStyle = shade(p, 0.3); k.beginPath(); k.ellipse(700, 1306, 700, 16, 0, 0, TAU); k.fill(); // its shadow on the earth
    for (let i = 0; i < 5; i++) { const x = 300 + i * 230; k.fillStyle = TB(p, 1); poly(k, [[x, 1148], [x + 20, 1150], [x + 40 + 20 * hash(i), 1080 - 30 * hash(i * 2)], [x + 24 + 20 * hash(i), 1078 - 30 * hash(i * 2)]]); k.fill(); } // snapped branch stubs
    if (lit(p)) { k.strokeStyle = p.ink; k.lineWidth = 2; k.beginPath(); k.moveTo(60, 1150); k.lineTo(1400, 1130); k.moveTo(60, 1300); k.lineTo(1400, 1290); k.stroke(); }
    k.strokeStyle = pc(p, "rgba(70,56,40,0.3)", "rgba(0,0,0,0.3)"); k.lineWidth = 2; k.beginPath(); for (let i = 0; i < 80; i++) { const x = hash(i * 3.3) * 1400, y = 1150 + hash(i * 2.1) * 140; k.moveTo(x, y); k.lineTo(x + 14, y); } k.stroke();
    k.fillStyle = pc(p, "#d8b07a", "#3a3446"); k.beginPath(); k.ellipse(60, 1225, 40, 76, 0, 0, TAU); k.fill();
    k.strokeStyle = pc(p, "rgba(110,70,30,0.6)", "rgba(150,150,190,0.3)"); k.lineWidth = 1.5; for (let r = 6; r < 76; r += 6) { k.beginPath(); k.ellipse(60, 1225, r * 0.52, r, 0, 0, TAU); k.stroke(); } // the cut end (rings)
    fin(k, p, [930, 1320], [820, 1400], [950, 1400], 8, -1, 8); fin(k, p, [1060, 1320], [1180, 1404], [1040, 1404], 8, 1, 8); k.fillStyle = TB(p, 1); k.fillRect(930, 1300, 140, 104);
    k.fillStyle = pc(p, "#d8b07a", "#3a3446"); k.beginPath(); k.ellipse(1000, 1300, 72, 18, 0, 0, TAU); k.fill();
    for (let i = 0; i < 30; i++) leafV(k, p, -200 + hash(i * 4.4) * 1500, 1320 + hash(i * 2.2) * 600, 40 + 30 * hash(i), hash(i * 7) * TAU, 0.3, A.LITR(p, i)); // scattered dead leaves from the crown
  });
  // two people hold the banner on bamboo poles; the cloth ripples
  const y = 1520, PH = 700, wv = (x: number) => 10 * Math.sin(t * 1.6 + x * 0.012) * (0.6 + 0.5 * g0);
  groundShadow(c, p, 300, y + 4, 120, 12, 0.35); groundShadow(c, p, 780, y + 4, 120, 12, 0.35);
  penduduk(c, p, 270, y, PH, p.fig, { dir: 1, head: -0.04, gripB: "fist", reachB: [340, 1010], gripF: "fist", reachF: [350, 1130], idle: { t, seed: 61, amount: 0.4 } }, { t, seed: A.plainSeed(61) });
  penduduk(c, p, 810, y, PH * 0.97, p.fig, { dir: -1, head: -0.02, gripB: "fist", reachB: [740, 1010], gripF: "fist", reachF: [730, 1130], idle: { t, seed: 66, amount: 0.4 } }, { t, seed: A.plainSeed(66), old: true });
  for (const x of [345, 735]) { c.strokeStyle = pc(p, "#b8a060", "#2a2a30"); c.lineWidth = 12; c.beginPath(); c.moveTo(x, 830); c.lineTo(x + 2, 1400); c.stroke(); c.strokeStyle = pc(p, "rgba(60,50,20,0.5)", "rgba(0,0,0,0.4)"); c.lineWidth = 2; c.beginPath(); for (let k = 0; k < 6; k++) { c.moveTo(x - 6, 880 + k * 90); c.lineTo(x + 6, 880 + k * 90); } c.stroke(); }
  const bx0 = 352, bx1 = 728, by0 = 860, by1 = 1080;
  c.beginPath(); c.moveTo(bx0, by0); for (let x = bx0; x <= bx1; x += 12) c.lineTo(x, by0 + wv(x) * 0.4 + 6 * Math.sin((x - bx0) / (bx1 - bx0) * Math.PI)); for (let x = bx1; x >= bx0; x -= 12) c.lineTo(x, by1 + wv(x)); c.closePath();
  c.fillStyle = pc(p, "#f4f0e4", "#2a3450"); c.fill();
  c.save(); c.clip(); c.fillStyle = shade(p, 0.12); for (let i = 0; i < 6; i++) { const x = bx0 + fmod(i * 70 + t * 30, bx1 - bx0); c.fillRect(x, by0, 18, by1 - by0 + 20); } c.restore(); // cloth folds
  c.save(); c.translate((bx0 + bx1) / 2, (by0 + by1) / 2 + 6); c.transform(1, 0.02 * Math.sin(t * 1.6), 0, 1, 0, 0); txt(c, "WARISAN", 0, 0, 82, pc(p, "#c4121a", "#5a2a34"), 900); c.restore();
  // living: dust drifting off the red earth, leaves blowing, butterflies, a dragonfly
  for (let i = 0; i < 3; i++) { const q = fmod(t / 4 + i / 3, 1); puff(c, p, lerp(-200, 1300, q), 1500 + 60 * i, 80, 0.12 * Math.sin(q * Math.PI), "220,170,130", "60,50,70"); }
  for (let i = 0; i < 10; i++) { const q = fmod(t / (5 + 2 * hash(i)) + hash(i * 3.3), 1), x = lerp(-80, 1160, q), yy = 1300 + 400 * hash(i * 2.1) - 60 * Math.sin(q * Math.PI); c.globalAlpha = clamp(Math.min(q * 6, (1 - q) * 6)); leafS(c, x, yy, 18, q * 14 + i, 5, A.LITR(p, i)); c.globalAlpha = 1; }
  butterfly(c, p, 960 + 40 * Math.sin(t), 1200 + 30 * Math.sin(t * 1.3), 8, Math.sin(t * 11), 0.2, "#e8c040");
  gnats(c, p, t, 560, 1240, 60, 14, 81);
  fogBand(c, p, 1460, 70, (lit(p) ? 0.14 : 0.2) * (0.6 + ms), t * 1.2, 83, -300, 1400);
  L(1.4); fg(c, p, L, () => { for (let i = 0; i < 3; i++) lalang(c, -30 + i * 30, 2000, 380, 0.08 * Math.sin(t + i), 1000 + i, p.fig, 6); }, 9);
}
const permitLights = (_u: number, t: number): Light[] => t < M_KE
  ? [spot(200, 300, 1500, 0.6, NOON), spot(540, 1000, 900, 0.45, WARM), spot(920, 440, 300, 0.25, WARM), spot(700, 1500, 700, 0.25, NOON)]
  : [spot(300, 0, 1600, 0.5, NOON), spot(540, 970, 600, 0.35, NOON), spot(540, 1600, 1100, 0.38, NOON)];
const permitCam = cutsCam([{ a: MA - 0.6, z0: 1.08, z1: 1.2, cx0: 560, cy0: 1000, cx1: 560, cy1: 1020 }, { a: M_KE, z0: 1.07, z1: 1.12, cx0: 540, cy0: 1060, cx1: 545, cy1: 1050 }], MB);

// =================================================================================================
// 4. REPLANT (37.5-41.34): the project area by day: two trunk sections already stand upright; the crane lowers the third into place,
//    [ditanam] it touches down (dust); workers stand well back; a small board "TUALANG 120 TAHUN".
// =================================================================================================
const [RA, RB] = SHOT_RANGE("replant"), R_DI = CUE("ditanam");
function section(c: C2, p: Pal, x: number, yb: number, w: number, h: number, seed: number) {
  tualangTrunk(c, p, x, yb, w, w * 0.94, yb - h, seed);
  c.fillStyle = pc(p, "#dab27a", "#3a3446"); c.beginPath(); c.ellipse(x, yb - h, w * 0.47, w * 0.12, 0, 0, TAU); c.fill(); // cut top
  c.strokeStyle = pc(p, "rgba(110,70,30,0.55)", "rgba(150,150,190,0.3)"); c.lineWidth = 1.2; for (let r = 0.1; r < 1; r += 0.12) { c.beginPath(); c.ellipse(x, yb - h, w * 0.47 * r, w * 0.12 * r, 0, 0, TAU); c.stroke(); }
}
function rpStatic(k: C2, p: Pal) {
  skyGrad(k, p, -300, 1300, ["#c8d0cc", "#e0dccc", "#e8dcc4"], ["#121c34", "#1a2440", "#1e2844"]);
  forestWall(k, p, -300, 1400, 1150, 420, 111);
  crowns(k, -300, 1400, (x) => 1050 + 40 * Math.sin(x * 0.012), 80, 23, pc(p, "#7a8460", "#0a1426"));
  // the new highway embankment behind (graded slope, a culvert, geotextile patches)
  k.fillStyle = EARTH(p, 3); poly(k, [[-300, 1180], [1400, 1140], [1400, 1250], [-300, 1280]]); k.fill();
  k.fillStyle = pc(p, "#7a7a72", "#1a2032"); k.fillRect(-300, 1130, 1700, 18);
  k.fillStyle = pc(p, "#a8a8a0", "#1c2236"); k.beginPath(); k.arc(220, 1260, 30, Math.PI, TAU); k.fill();
  const g = k.createLinearGradient(0, 1250, 0, 2000); g.addColorStop(0, EARTH(p, 2)); g.addColorStop(1, EARTH(p, 1)); k.fillStyle = g; k.fillRect(-300, 1260, 1700, 800);
  pebbles(k, p, -300, 1400, 1300, 1980, 140, 41, 1.6); tyreTracks(k, p, [[-300, 1760], [500, 1660], [1400, 1720]], 30, 0.2);
  // fresh soil mounds round the bases, a small fence of pegs, the board
  for (const x of [470, 640, 810]) { k.fillStyle = EARTH(p, 0); k.beginPath(); k.ellipse(x, 1392, 120, 26, 0, 0, TAU); k.fill(); }
  section(k, p, 470, 1390, 150, 470, 71); section(k, p, 640, 1388, 140, 400, 73);
  for (const x of [110, 360]) { k.fillStyle = pc(p, "#7a5a3a", "#0c1020"); k.fillRect(x - 8, 860, 16, 560); }
  k.fillStyle = pc(p, "#f2eee2", "#26304a"); k.fillRect(70, 760, 330, 130); k.strokeStyle = pc(p, "#2e5a40", "#0a1420"); k.lineWidth = 8; k.strokeRect(70, 760, 330, 130);
  txt(k, "TUALANG", 235, 800, 44, pc(p, "#1e4a30", "#2e4a6a"), 900); txt(k, "120 TAHUN", 235, 852, 36, pc(p, "#1a1410", "#1e2a44"), 900);
}
function drawReplant(c: C2, p: Pal, _u: number, t: number, L: LayerFn) {
  const ms = mist(t), g0 = gust(t);
  L(0.6); cached(c, p, "h21_rp_far", -300, -300, 1700, 1600, 0.4, (k) => { skyGrad(k, p, -300, 1300, ["#c8d0cc", "#e0dccc", "#e8dcc4"], ["#121c34", "#1a2440", "#1e2844"]); forestWall(k, p, -300, 1400, 1150, 420, 111); crowns(k, -300, 1400, (x) => 1050 + 40 * Math.sin(x * 0.012), 80, 23, pc(p, "#7a8460", "#0a1426")); });
  clouds(c, p, t, 5, -100, 500, 91, 10, 0.32); birds(c, p, t, 4, 93, 260, 9, 8);
  fogBand(c, p, 1100, 100, (lit(p) ? 0.28 : 0.34) * (0.6 + ms), t, 91, -300, 1400);
  L(1); cached(c, p, "h21_rp_mid", -300, 600, 1700, 1500, 0.5, (k) => rpStatic(k, p));
  // the crane (right, mid) and the third section on two slings: lowered, touches down at [ditanam], settles
  const drop = move(t, RA - 0.3, R_DI, 330, 0) + 3 * Math.sin(t * 1.1) * (1 - move(t, R_DI - 0.6, R_DI, 0, 1)), sway = 0.025 * Math.sin(t * 0.9) * (1 - move(t, R_DI - 0.8, R_DI, 0, 1)), sett = R_DI <= t ? 4 * Math.exp(-(t - R_DI) / 0.25) * Math.sin((t - R_DI) * 18) : 0;
  const sx = 810, syb = 1390 - drop + sett, sh = 440, top = syb - sh;
  const cr = crane(c, p, 1010, 1300, 14, { dir: -1, ang: 1.35, len: 55, hook: [sx, top - 150], t });
  c.strokeStyle = pc(p, "#2a2622", "#070a12"); c.lineWidth = 3; c.beginPath(); c.moveTo(cr.hook[0], cr.hook[1]); c.lineTo(sx - 62, top + 6); c.moveTo(cr.hook[0], cr.hook[1]); c.lineTo(sx + 62, top + 6); c.stroke();
  c.save(); c.translate(sx, top - 150); c.rotate(sway); c.translate(-sx, -(top - 150));
  section(c, p, sx, syb, 140, sh, 75);
  c.strokeStyle = pc(p, "#e0b030", "#2a2a30"); c.lineWidth = 8; c.beginPath(); c.moveTo(sx - 66, top + 30); c.lineTo(sx + 66, top + 30); c.stroke(); // sling band
  c.restore();
  if (t > R_DI - 0.05) { const q = clamp((t - R_DI) / 1.4); for (let i = 0; i < 8; i++) puff(c, p, sx + (i - 3.5) * 40 * (1 + q), 1380 - 30 * q * hash(i), (40 + 40 * hash(i)) * (0.4 + q), 0.35 * (1 - q), "220,170,130", "70,60,80"); }
  // workers: two stand well back at left, one holds a tag line to guide the base
  groundShadow(c, p, 190, 1650, 80, 8, 0.3); groundShadow(c, p, 300, 1630, 80, 8, 0.3); groundShadow(c, p, 600, 1560, 70, 8, 0.3);
  worker(c, p, 170, 1650, 430, { dir: 1, head: -0.12, idle: { t, seed: 601, amount: 0.4 } }, t, 601, { hat: 0, vest: 0 });
  worker(c, p, 300, 1630, 412, { dir: 1, head: -0.08, idle: { t, seed: 603, amount: 0.4 } }, t, 603, { hat: 1, vest: 1, act: "point" });
  const Jg = worker(c, p, 600, 1560, 380, { dir: 1, lean: 0.12, gripF: "rope", gripB: "rope", reachF: [650, 1340], reachB: [628, 1370], idle: { t, seed: 605, amount: 0.3 } }, t, 605, { hat: 2, vest: 0 });
  void Jg; c.strokeStyle = pc(p, "#d8c8a0", "#2a3450"); c.lineWidth = 3; c.beginPath(); c.moveTo(620, 1380); c.quadraticCurveTo(700, 1360 - drop * 0.2, sx - 50, syb - 60); c.stroke(); // tag line
  // living: dust drifting, a dragonfly over a puddle, lalang at the edge, leaves on the wind, butterflies
  for (let i = 0; i < 3; i++) { const q = fmod(t / 4 + i / 3, 1); puff(c, p, lerp(-200, 1300, q), 1520 + 70 * i, 80, 0.1 * Math.sin(q * Math.PI), "220,170,130", "60,50,70"); }
  { const a = t * 1.3, x = 300 + 100 * Math.sin(a * 0.7), y = 1460 + 40 * Math.sin(a * 1.1); c.strokeStyle = pc(p, "#2a3a5a", "#2a3450"); c.lineWidth = 2; c.beginPath(); c.moveTo(x - 14, y); c.lineTo(x + 14, y); c.moveTo(x, y - 8 * Math.sin(t * 30)); c.lineTo(x, y + 8 * Math.sin(t * 30)); c.stroke(); }
  for (let i = 0; i < 26; i++) lalang(c, -200 + i * 60 + 20 * hash(i), 1270, 16 + 14 * hash(i), 0.25 * Math.sin(t * 1.2 + i * 0.7) * (0.5 + g0), 700 + i, pc(p, "#7a8448", "#0a1626"), 1.4);
  for (let i = 0; i < 8; i++) { const q = fmod(t / (5 + 2 * hash(i)) + hash(i * 3.3), 1), x = lerp(-80, 1160, q), yy = 1100 + 500 * hash(i * 2.1) - 60 * Math.sin(q * Math.PI); c.globalAlpha = clamp(Math.min(q * 6, (1 - q) * 6)); leafS(c, x, yy, 16, q * 14 + i, 5, A.LITR(p, i)); c.globalAlpha = 1; }
  for (let i = 0; i < 2; i++) butterfly(c, p, 520 + 120 * i + 40 * Math.sin(t + i), 1180 + 30 * Math.sin(t * 1.3 + i), 8, Math.sin(t * 11 + i), 0.2, ["#e8c040", "#f2f0e4"][i]);
  gnats(c, p, t, 700, 900, 70, 14, 91);
  fogBand(c, p, 1440, 70, (lit(p) ? 0.12 : 0.18) * (0.6 + ms), t * 1.2, 93, -300, 1400);
  L(1.4); fg(c, p, L, () => { for (let i = 0; i < 3; i++) lalang(c, -30 + i * 30, 2000, 380, 0.08 * Math.sin(t + i), 1100 + i, p.fig, 6); }, 9);
}
const replantLights = (_u: number, t: number): Light[] => [spot(200, 0, 1600, 0.55, NOON), spot(640, 1100, 800, 0.4, WARM), spot(540, 1600, 1100, 0.4, NOON), spot(235, 820, 300, 0.25, NOON), spot(810, 1380, 400, 0.25 * clamp((t - R_DI) / 0.3), WARM)];
const replantCam = cutsCam([{ a: RA, z0: 1.08, z1: 1.14, cx0: 540, cy0: 1060, cx1: 560, cy1: 1080 }], RB);

// =================================================================================================
// 5. QUESTION (41.34-46.27): back to the hook (scenesA): the tualang at dusk. A slow pull-back with the heartbeat; it ENDS on hook frame 0
//    (LOOP). scenesA contract: drawTualangHook(c, p, L, t), hookLights(t), HOOK_CAM0, HOOK_AMB.
// =================================================================================================
const [QA, QB] = SHOT_RANGE("question");
const qt = (t: number) => t - QB; // the hook's clock: at the end of the question it reads 0 (= hook frame 0)
const qz = (t: number) => move(t, QA, QB - 0.12, 0, 1);
function drawQuestion(c: C2, p: Pal, _u: number, t: number, L: LayerFn) { A.drawTualangHook(c, p, L, qt(t)); }
const questionLights = (_u: number, t: number): Light[] => { const hp = heartPulse(t); return A.hookLights(qt(t)).map((l) => (l.k === "spot" && l.i > 0.3 ? { ...l, i: l.i + 0.05 * hp } : l)); };
const questionCam = (_u: number, t: number): Cam => {
  const e = A.HOOK_CAM0, q = qz(t), pin: P2 = [548, 930];
  return { z: lerp(1.36, e.z, q) + 0.012 * heartPulse(t) * (1 - q), cx: lerp(pin[0], e.cx, q), cy: lerp(pin[1], e.cy, q), rot: 0 };
};

// ================================================================= assembly
const [ENA, ENB] = SHOT_RANGE("end");
void W; void H; void MOON; void glowDot; void moth; void fernClump; void crown; void litter; void rootP; void mushrooms; void flyer; void antTrail; void notch; void lorry; void excavator; void beeComb; void bees; void cachedBlur; void DK; void cone; void limb;
const RAW: Shot[] = [
  { name: "prayer", a: PA, b: PB, draw: drawPrayer, lights: prayerLights, dust: 0.6, amb: () => 0.44, cam: prayerCam },
  { name: "fall", a: FA, b: FB, draw: drawFall, lights: fallLights, dust: 0.5, amb: () => 0.45, cam: fallCam },
  { name: "permit", a: MA, b: MB, draw: drawPermit, lights: permitLights, dust: 0.4, amb: (_u, t) => (t < M_KE ? 0.4 : 0.5), cam: permitCam },
  { name: "replant", a: RA, b: RB, draw: drawReplant, lights: replantLights, dust: 0.4, amb: () => 0.5, cam: replantCam },
  { name: "question", a: QA, b: QB, draw: drawQuestion, lights: questionLights, dust: 0.3, amb: () => A.HOOK_AMB, cam: questionCam },
  { name: "end", a: ENA, b: ENB, draw: (c) => { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = "#000"; c.fillRect(0, 0, W, H); c.restore(); }, lights: () => [], amb: () => 0, cam: () => ({ z: 1.04, cx: 540, cy: 960, rot: 0 }) },
];
const NAMES = new Set(RAW.map((s) => s.name));
/** hard cuts (crew->prayer, prayer->fall, permit->replant, question->end; timeline dissolves sit at road, belief, crew, permit, question):
 *  the straddling frame is drawn by the earlier shot (A.chain over A+B) */
export const SHOTS_B: Shot[] = A.chain([...A.RAW_A, ...RAW], ["prayer", "fall", "replant", "end"]).filter((s) => NAMES.has(s.name));
