// Horror23 "Vila Nabila" (Tinta Suluh 20), shots B: found, sleep, crowd, film, question, end. QUALITY v2 + analytics rules.
// TRUE REPORTS (The Star 18-20/11/2013 x4, Malay Mail 18-19/11/2013 x3, Utusan 2020, BH): the next day the 16-year-old was found at a friend's
// house in Bandar Dato Onn: he had simply slept there and forgot to tell his mother. Crowds kept visiting the ruins anyway (phones, torches);
// the story later inspired a horror film.
// The teen is a MINOR: unnamed, simple side-view rig, no face detail, never in distress (relief, a small sheepish beat). His mother appears
// ONLY as the word "Mak" on his phone. NEVER DRAWN: no ghost, no figure in a window, no face, no silhouette that is not a real person.
// The film screen shows only an abstract villa silhouette (no title, no poster). Generic phones, no brands.
// Every time comes from timeline.json via types.ts (CUE / SHOT_RANGE / walkPhase / heartPulse / mist). In-shot hard cuts land on half
// frames (snap()); the frame straddling a hard shot boundary (found->sleep, crowd->film, question->end) is drawn by the earlier shot
// (A.chain over A+B). The question shot reuses scenesA's loop helper and ends EXACTLY on hook frame 0.
import { C2, Pal } from "../horror1/paint";
import { Shot, Light, Cam, RGB, SHOT_RANGE, CUE, W, H, TORCH, NOON, MOON, SUNRISE, move, settle, heartPulse, walkPhase, flick } from "./types";
import { lit, fg, fogBand, hash, clamp, lerp, gust } from "./kit";
import { kawan, keluarga, kereta, handAnchor, strideLength } from "./cast";
import type { SidePose } from "./cast";
import { polis, kapcai } from "../horror7/cast";
import { policeCar } from "../horror17/scenesA";
import * as A from "./scenesA";
import type { LayerFn, P2 } from "./scenesA";

const { TAU, pc, DK, sst, pos, fmod, gs, snap, spot, cone, poly, rr, txt, cached, cachedBlur, glowDot, puff, moth, mothsAt, fireflies, flyer, leafS, lalang, crown, specks,
  INKL, shade, hi, LEAFD, FERN, GRASS, WOOD, WOOD2, ZINC, RUST, groundShadow, fernClump, bigLeaf, cat, tinyPerson, bat, gecko, drips, drawVilla, villaLights, vH, SKIN, SKIN2, SCREEN, FLASH, SODIUM } = A;
const MORN: RGB = [255, 226, 184], PROJ: RGB = [236, 240, 255], EXIT: RGB = [120, 255, 160];
const WALLC = (p: Pal, k = 0) => pc(p, ["#e6dcb8", "#d8e0c4", "#e8d4bc"][k % 3], ["#121a2c", "#111b2a", "#141a2c"][k % 3]);

// =================================================================================================
// 1. FOUND (23.54-26.72): morning, a JB terrace (link house) street in Bandar Dato Onn: two-storey houses, car porches, folding gates,
//    potted bougainvillea, a kapcai, a parked patrol car. An officer waits at the friend's gate. [kawannya] the front door opens: the
//    friend's father steps out with an easy open-hand gesture (relief); the officer lifts his radio to report.
// =================================================================================================
const [FA, FB] = SHOT_RANGE("found"), F_DI = CUE("ditemui"), F_KA = CUE("kawannya");
const HG = 1420, HW = 1005; // porch floor y, house width
function houseSky(k: C2, p: Pal) {
  const g = k.createLinearGradient(0, -300, 0, 900); g.addColorStop(0, pc(p, "#b8c8d0", "#0e1830")); g.addColorStop(1, pc(p, "#f0e4c8", "#1e2a46")); k.fillStyle = g; k.fillRect(-300, -300, 1680, 1300);
  for (let i = 0; i < 7; i++) puff(k, p, -300 + hash(i * 4.4) * 1680, 40 + 260 * hash(i * 1.7), 160 + 100 * hash(i), 0.55, "252,250,244", "50,62,94");
  for (let i = 0; i < 12; i++) { const x = -300 + i * 150 + 40 * hash(i); k.fillStyle = pc(p, "#aab0a0", "#0c1428"); k.fillRect(x, 300 + 60 * hash(i * 2), 120 + 40 * hash(i), 400); for (let j = 0; j < 6; j++) k.fillRect(x + 10, 320 + j * 40 + 60 * hash(i * 2), 100, 2); } // the next row of houses beyond (hazy)
  for (let i = 0; i < 9; i++) crown(k, -300 + hash(i * 3.3) * 1680, 300 + 60 * hash(i), 80 + 40 * hash(i * 2), 1900 + i, pc(p, "#8a9470", "#0a1426"), 22);
  // a palm and the tall street tree on the left
  k.strokeStyle = pc(p, "#7a6a50", "#060a14"); k.lineWidth = 14; k.beginPath(); k.moveTo(-120, 1000); k.quadraticCurveTo(-90, 600, -40, 220); k.stroke();
  for (let j = 0; j < 9; j++) A.palmFrond(k, -40, 220, 200, (j / 9) * TAU, 0.45, pc(p, "#6e7c4a", "#08101e"), 3);
}
function linkHouse(k: C2, p: Pal, x0: number, seed: number) {
  const ink = INKL(p, 1), wc = WALLC(p, seed);
  // roof (clay tiles), fascia
  k.fillStyle = pc(p, ["#b0644a", "#9a5a44", "#a86a50"][seed % 3], "#1a1424"); poly(k, [[x0 - 20, 530], [x0 + HW + 20, 530], [x0 + HW, 360], [x0, 360]]); k.fill();
  k.strokeStyle = pc(p, "rgba(70,30,20,0.5)", "rgba(0,0,0,0.4)"); k.lineWidth = 1.5; k.beginPath(); for (let y = 375; y < 530; y += 16) { k.moveTo(x0 - 20 * (y - 360) / 170, y); k.lineTo(x0 + HW + 20 * (y - 360) / 170, y); } for (let x = x0; x < x0 + HW; x += 24) { k.moveTo(x, 360); k.lineTo(x + (x - x0 - HW / 2) * 0.04, 530); } k.stroke();
  k.fillStyle = pc(p, "#e8e4d8", "#1a2236"); k.fillRect(x0 - 24, 530, HW + 48, 18); k.strokeStyle = ink; k.lineWidth = 2; k.strokeRect(x0 - 24, 530, HW + 48, 18);
  // upper floor wall, two windows (glass reflects the sky; curtains inside), AC unit, dish
  k.fillStyle = wc; k.fillRect(x0, 548, HW, 412); k.fillStyle = shade(p, 0.18); k.fillRect(x0, 548, HW, 30);
  for (const wx of [x0 + 120, x0 + 590]) { k.fillStyle = pc(p, "#c8ccc8", "#18223a"); k.fillRect(wx - 10, 640, 320, 240);
    const gg = k.createLinearGradient(wx, 650, wx + 300, 870); gg.addColorStop(0, pc(p, "#d8e4e8", "#2a3a5a")); gg.addColorStop(1, pc(p, "#8a9aa4", "#121c34")); k.fillStyle = gg; k.fillRect(wx, 650, 300, 220);
    k.fillStyle = pc(p, ["rgba(200,120,110,0.75)", "rgba(110,150,170,0.75)", "rgba(200,180,110,0.75)"][seed % 3], "rgba(40,50,80,0.6)"); k.fillRect(wx, 650, 70, 220); k.fillRect(wx + 230, 650, 70, 220); // drawn curtains (the glass between them reflects the sky)
    k.strokeStyle = pc(p, "rgba(255,255,255,0.5)", "rgba(120,150,200,0.3)"); k.lineWidth = 3; k.beginPath(); k.moveTo(wx + 90, 860); k.lineTo(wx + 160, 660); k.moveTo(wx + 120, 860); k.lineTo(wx + 190, 660); k.stroke(); // sky glare
    k.strokeStyle = pc(p, "#8a8e90", "#0a1020"); k.lineWidth = 4; k.strokeRect(wx, 650, 300, 220); k.beginPath(); k.moveTo(wx + 150, 650); k.lineTo(wx + 150, 870); k.stroke();
    k.strokeStyle = pc(p, "#4a4a4a", "#060a14"); k.lineWidth = 2.4; k.beginPath(); for (let i = 1; i < 10; i++) { k.moveTo(wx + i * 30, 650); k.lineTo(wx + i * 30, 870); } k.moveTo(wx, 760); k.lineTo(wx + 300, 760); k.stroke(); // window grille
    k.fillStyle = pc(p, "#b8b4a8", "#141c2e"); k.fillRect(wx - 16, 878, 332, 12); }
  k.fillStyle = pc(p, "#e8e6e0", "#1a2236"); rr(k, x0 + 460, 790, 110, 76, 6); k.fill(); k.strokeStyle = ink; k.lineWidth = 1.6; k.stroke(); k.beginPath(); k.arc(x0 + 500, 828, 26, 0, TAU); k.stroke(); // AC compressor
  k.strokeStyle = pc(p, "#d8d4c8", "#1a2236"); k.lineWidth = 3; k.beginPath(); k.moveTo(x0 + 570, 820); k.lineTo(x0 + 580, 960); k.stroke();
  if (seed % 2 === 0) { k.fillStyle = pc(p, "#e8e8e4", "#1c2438"); k.beginPath(); k.ellipse(x0 + 70, 600, 30, 36, -0.4, 0, TAU); k.fill(); k.strokeStyle = ink; k.lineWidth = 2; k.stroke(); k.beginPath(); k.moveTo(x0 + 70, 600); k.lineTo(x0 + 100, 590); k.stroke(); } // generic satellite dish
  // porch slab, ground-floor wall in the porch shade, door + window, porch pillars, tiled floor
  k.fillStyle = pc(p, "#d8d4c4", "#161e30"); k.fillRect(x0 - 10, 960, HW + 20, 40); k.strokeStyle = ink; k.lineWidth = 2; k.strokeRect(x0 - 10, 960, HW + 20, 40);
  k.fillStyle = wc; k.fillRect(x0, 1000, HW, HG - 1000); k.fillStyle = shade(p, 0.3); k.fillRect(x0, 1000, HW, HG - 1000);
  k.fillStyle = pc(p, "#c8ccc8", "#18223a"); k.fillRect(x0 + 150, 1110, 380, 230); const g2 = k.createLinearGradient(0, 1120, 0, 1330); g2.addColorStop(0, pc(p, "#7a8a90", "#121c30")); g2.addColorStop(1, pc(p, "#5a6670", "#0a1222")); k.fillStyle = g2; k.fillRect(x0 + 160, 1120, 360, 210);
  k.fillStyle = pc(p, "rgba(220,200,150,0.6)", "rgba(40,50,80,0.6)"); k.fillRect(x0 + 160, 1120, 360, 60); // half-drawn blind
  k.strokeStyle = pc(p, "#3a3a3a", "#060a14"); k.lineWidth = 2.4; k.beginPath(); for (let i = 1; i < 12; i++) { k.moveTo(x0 + 160 + i * 30, 1120); k.lineTo(x0 + 160 + i * 30, 1330); } k.stroke();
  k.fillStyle = pc(p, "#c8c0b0", "#141c2e"); k.fillRect(x0 + 650, 1080, 170, HG - 1080); // door frame
  k.strokeStyle = ink; k.lineWidth = 2; k.strokeRect(x0 + 650, 1080, 170, HG - 1080);
  for (const px of [x0 + 6, x0 + HW - 34]) { k.fillStyle = pc(p, "#e4dcc8", "#182034"); k.fillRect(px, 1000, 28, HG - 1000); k.strokeStyle = ink; k.lineWidth = 1.6; k.strokeRect(px, 1000, 28, HG - 1000); }
  k.fillStyle = pc(p, "#c8b8a0", "#121a2c"); k.fillRect(x0, HG, HW, 84); k.strokeStyle = pc(p, "rgba(60,50,40,0.3)", "rgba(0,0,0,0.3)"); k.lineWidth = 1.2; k.beginPath(); for (let x = x0; x < x0 + HW; x += 60) { k.moveTo(x, HG); k.lineTo(x + (x - x0 - HW / 2) * 0.1, HG + 84); } k.moveTo(x0, HG + 40); k.lineTo(x0 + HW, HG + 40); k.stroke();
  // shoe rack by the door, a broom, a water tap + pail, potted plants
  k.fillStyle = WOOD2(p); k.fillRect(x0 + 840, 1350, 110, 70); for (let i = 0; i < 4; i++) { k.fillStyle = pc(p, ["#3a4a6a", "#c8c0b0", "#6a3a2a", "#2a2a2a"][i], "#060a14"); rr(k, x0 + 848 + i * 26, 1338, 22, 12, 5); k.fill(); }
  k.strokeStyle = pc(p, "#c8a060", "#141c2e"); k.lineWidth = 4; k.beginPath(); k.moveTo(x0 + 960, 1260); k.lineTo(x0 + 975, 1410); k.stroke();
  // low front wall + piers + the folding steel gate
  for (const px of [x0, x0 + HW - 44]) { k.fillStyle = pc(p, "#d8d2c0", "#161e30"); k.fillRect(px, 1300, 44, 200); k.fillStyle = pc(p, "#b8b0a0", "#121a2c"); k.fillRect(px - 4, 1290, 52, 14); k.strokeStyle = ink; k.lineWidth = 1.6; k.strokeRect(px, 1300, 44, 200); }
}
function houseGate(k: C2, p: Pal, x0: number) {
  k.strokeStyle = pc(p, "#3a3a3a", "#05080f"); k.lineWidth = 5; k.beginPath(); k.moveTo(x0 + 44, 1330); k.lineTo(x0 + HW - 44, 1330); k.moveTo(x0 + 44, 1496); k.lineTo(x0 + HW - 44, 1496); k.stroke();
  k.lineWidth = 3; k.beginPath(); for (let x = x0 + 60; x < x0 + HW - 44; x += 22) { k.moveTo(x, 1330); k.lineTo(x, 1496); } k.stroke();
  k.lineWidth = 2; k.beginPath(); for (let x = x0 + 60; x < x0 + HW - 80; x += 88) { k.moveTo(x, 1360); k.quadraticCurveTo(x + 44, 1400, x + 88, 1360); k.moveTo(x, 1460); k.quadraticCurveTo(x + 44, 1420, x + 88, 1460); } k.stroke();
}
function streetFront(k: C2, p: Pal) {
  // drain with grates, kerb, asphalt, road markings, a manhole, weeds in the kerb
  k.fillStyle = pc(p, "#a8a498", "#121a2c"); k.fillRect(-300, 1500, 1680, 46); k.fillStyle = pc(p, "#4a4a44", "#04070e"); k.fillRect(-300, 1512, 1680, 22);
  k.strokeStyle = pc(p, "#6a6a64", "#0a0f1c"); k.lineWidth = 2; k.beginPath(); for (let x = -300; x < 1380; x += 14) { k.moveTo(x, 1512); k.lineTo(x, 1534); } k.stroke();
  const g = k.createLinearGradient(0, 1546, 0, 2200); g.addColorStop(0, pc(p, "#6a6862", "#0b1120")); g.addColorStop(1, pc(p, "#4e4c46", "#060a14")); k.fillStyle = g; k.fillRect(-300, 1546, 1680, 700);
  for (let i = 0; i < 300; i++) { k.fillStyle = pc(p, `rgba(${hash(i) < 0.5 ? "230,226,214" : "30,28,24"},0.25)`, "rgba(60,80,120,0.12)"); k.fillRect(-300 + hash(i * 3.3) * 1680, 1550 + hash(i * 1.7) * 600, 3, 2); }
  k.fillStyle = pc(p, "#e8e0c0", "#1c2438"); for (let i = 0; i < 6; i++) k.fillRect(-300 + i * 320, 1880, 180, 10);
  k.fillStyle = pc(p, "#3a3a36", "#04070e"); k.beginPath(); k.ellipse(820, 1720, 70, 16, 0, 0, TAU); k.fill();
  for (let i = 0; i < 20; i++) lalang(k, p, -280 + hash(i * 4.4) * 1640, 1504, 18 + 14 * hash(i), (hash(i) - 0.5) * 0.6, 5100 + i, GRASS(p, i), 1.2, 5);
}
function streetLamp(k: C2, p: Pal) { k.strokeStyle = pc(p, "#8a8a84", "#0a0f1c"); k.lineWidth = 9; k.beginPath(); k.moveTo(1000, 1540); k.lineTo(1000, 640); k.quadraticCurveTo(1000, 600, 950, 600); k.lineTo(900, 600); k.stroke(); k.fillStyle = pc(p, "#6a6a64", "#0a0f1c"); rr(k, 860, 590, 70, 22, 8); k.fill(); }
function carRear(c: C2, p: Pal, x: number, y: number, s: number, col: string) {
  c.save(); c.translate(x, y); c.scale(s, s);
  c.fillStyle = col; rr(c, -150, -150, 300, 120, 26); c.fill(); poly(c, [[-120, -150], [120, -150], [100, -250], [-100, -250]]); c.fill();
  c.fillStyle = pc(p, "#2a3036", "#060a14"); poly(c, [[-104, -160], [104, -160], [88, -238], [-88, -238]]); c.fill(); c.fillStyle = pc(p, "rgba(255,255,255,0.25)", "rgba(100,130,180,0.2)"); poly(c, [[-60, -160], [-30, -160], [-10, -236], [-36, -236]]); c.fill();
  c.fillStyle = pc(p, "#c02a20", "#2a1020"); rr(c, -146, -126, 50, 28, 6); c.fill(); rr(c, 96, -126, 50, 28, 6); c.fill(); c.fillStyle = pc(p, "#e8e4d8", "#1c2438"); c.fillRect(-46, -98, 92, 26); // tail lamps, blank plate
  c.fillStyle = pc(p, "#1a1a1a", "#020308"); c.fillRect(-150, -36, 300, 16); rr(c, -140, -30, 54, 30, 6); c.fill(); rr(c, 86, -30, 54, 30, 6); c.fill();
  c.restore();
}
function houseStatic(k: C2, p: Pal) {
  for (const [x0, s] of [[38 - HW, 1], [38, 0], [38 + HW, 2]] as P2[]) linkHouse(k, p, x0, s);
}
const FX = 38; // the friend's house
const fDoor = (t: number) => sst(F_KA - 0.1, F_KA + 0.6, t);
function drawFound(c: C2, p: Pal, _u: number, t: number, L: LayerFn) {
  const g0 = gust(t);
  L(0.45); cachedBlur(c, p, "h23_f_sky", -300, -300, 1680, 1300, 0.4, 2, (k) => houseSky(k, p));
  for (let i = 0; i < 4; i++) { const q = fmod((t + i * 2.3) / 9, 1); flyer(c, lerp(1250, -150, q), 120 + i * 50 + 30 * Math.sin(q * 6 + i), 9 + i, 0.5 + 0.5 * Math.sin(t * 9 + i), pc(p, "#3a3028", "#04060e")); }
  for (let j = 0; j < 9; j++) A.palmFrond(c, -40, 220, 200, (j / 9) * TAU + 0.08 * Math.sin(t * 0.9 + j) * (0.5 + g0), 0.45, pc(p, "#6e7c4a", "#08101e"), 3);
  L(1); cached(c, p, "h23_f_houses", -1000, 340, 3080, 1200, 0.5, (k) => houseStatic(k, p));
  // overhead wires sagging across with sparrows, curtains stirring, the porch fan, clothes on a rack, the door opening
  c.strokeStyle = pc(p, "#2a2a2a", "#04070e"); c.lineWidth = 2; for (let w = 0; w < 3; w++) { c.beginPath(); c.moveTo(-300, 250 + w * 26); c.quadraticCurveTo(540, 330 + w * 26 + 6 * Math.sin(t * 0.8 + w), 1380, 240 + w * 26); c.stroke(); }
  for (let i = 0; i < 6; i++) { const x = 100 + i * 150 + 20 * hash(i), y = 250 + (i % 3) * 26 + (80 - Math.abs(x - 540) * 0.1) * (1 - Math.pow((x - 540) / 840, 2)) * 0.95, hop = Math.pow(pos(Math.sin(t * 1.3 + i * 2)), 12) * 8; c.fillStyle = pc(p, "#4a3a2a", "#04060c"); c.beginPath(); c.ellipse(x, y - 7 - hop, 8, 6, 0, 0, TAU); c.fill(); c.beginPath(); c.arc(x + 6, y - 13 - hop, 4, 0, TAU); c.fill(); }
  for (const wx of [FX + 120, FX + 590]) for (const sd of [0, 230]) { const sw = 4 * Math.sin(t * 0.7 + wx * 0.01 + sd) * (0.4 + g0); c.fillStyle = pc(p, "rgba(255,255,255,0.12)", "rgba(80,100,140,0.1)"); c.fillRect(wx + sd + 20 + sw, 650, 30, 220); }
  { const a = t * 3.2; c.strokeStyle = pc(p, "#5a5a5a", "#060a14"); c.lineWidth = 3; c.beginPath(); c.moveTo(FX + 400, 1000); c.lineTo(FX + 400, 1030); c.stroke(); c.fillStyle = pc(p, "#6a6a6a", "#0a0f1c"); for (let b = 0; b < 3; b++) { const an = a + (b * TAU) / 3; c.beginPath(); c.ellipse(FX + 400 + Math.cos(an) * 60, 1034, Math.abs(Math.cos(an)) * 60 + 4, 5, 0, 0, TAU); c.fill(); } }
  for (let i = 0; i < 5; i++) { const x = FX + 90 + i * 46, sw = 0.06 * Math.sin(t * 1.2 + i) * (0.5 + g0); c.save(); c.translate(x, 1060); c.rotate(sw); c.fillStyle = pc(p, ["#c84a3a", "#3a6a9a", "#e8d8a0", "#5a8a5a", "#f0f0ea"][i], "#141c30"); c.fillRect(-18, 0, 36, 70 + 20 * hash(i)); c.restore(); } // clothes drying in the porch
  c.strokeStyle = pc(p, "#8a8a8a", "#0a0f1c"); c.lineWidth = 2; c.beginPath(); c.moveTo(FX + 70, 1060); c.lineTo(FX + 330, 1060); c.stroke();
  { const op = fDoor(t), dx = FX + 655, dw = 160; c.fillStyle = pc(p, "#2a2018", "#020308"); c.fillRect(dx, 1085, dw, HG - 1085); const ig = c.createLinearGradient(dx, 0, dx + dw, 0); ig.addColorStop(0, pc(p, "rgba(255,214,160,0.35)", "rgba(60,50,40,0.3)")); ig.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = ig; c.fillRect(dx, 1085, dw, HG - 1085); // the hall beyond the door (warm, empty)
    const lw = dw * (1 - 0.82 * op); c.fillStyle = pc(p, "#8a5a36", "#0e1424"); c.fillRect(dx + dw - lw, 1085, lw, HG - 1085); c.strokeStyle = INKL(p, 1); c.lineWidth = 2; c.strokeRect(dx + dw - lw, 1085, lw, HG - 1085); c.fillStyle = pc(p, "#d8c080", "#2a3450"); c.fillRect(dx + dw - lw + 12, 1250, 8, 26); }
  // the kapcai by the door, the car in the porch (rear view), potted bougainvillea dropping petals, a wind chime
  kapcai(c, p, FX + 560, HG + 4, 190, p.fig, { t, dir: 1, kick: true });
  carRear(c, p, FX + 300, HG + 70, 1.1, pc(p, "#c8c8c0", "#1a2236"));
  for (const [x, s] of [[FX + 880, 1], [FX + 60, 2], [FX + HW + 60, 3], [FX - 120, 4]] as P2[]) { c.fillStyle = pc(p, "#a05a3a", "#120e1a"); poly(c, [[x - 30, 1490], [x + 30, 1490], [x + 22, 1540], [x - 22, 1540]]); c.fill();
    for (let i = 0; i < 9; i++) leafS(c, x, 1490, 50 + 30 * hash(s * 9 + i), -Math.PI / 2 + (i - 4) * 0.3 + 0.05 * Math.sin(t * 1.1 + i) * (0.5 + g0), 12, LEAFD(p, i));
    for (let i = 0; i < 10; i++) { c.fillStyle = pc(p, ["#d8307a", "#e84a8a", "#c02060"][i % 3], "#1a1022"); const a = -Math.PI / 2 + (hash(s * 7 + i) - 0.5) * 2.4, r = 40 + 30 * hash(s + i); c.beginPath(); c.arc(x + Math.cos(a) * r, 1480 + Math.sin(a) * r * 0.9, 6, 0, TAU); c.fill(); }
    const q = fmod(t / 2.6 + s * 0.3, 1); c.fillStyle = pc(p, "#d8307a", "#1a1022"); c.globalAlpha = Math.sin(q * Math.PI); c.beginPath(); c.ellipse(x + 30 * Math.sin(q * 8 + s), lerp(1450, 1560, q), 5, 3, q * 9, 0, TAU); c.fill(); c.globalAlpha = 1; }
  for (let i = 0; i < 4; i++) { const sw = 6 * Math.sin(t * 2.1 + i * 0.8); c.strokeStyle = pc(p, "#c8c0a0", "#1a2236"); c.lineWidth = 1.2; c.beginPath(); c.moveTo(FX + 600 + i * 8, 1000); c.lineTo(FX + 600 + i * 8 + sw, 1050 + i * 6); c.stroke(); c.fillStyle = pc(p, "#d8d0b0", "#1a2236"); c.fillRect(FX + 597 + i * 8 + sw, 1050 + i * 6, 6, 16); }
  // the friend's father in the doorway / porch (after [kawannya]): easy open hand, relief
  if (t >= F_KA + 0.15) { const fx = FX + 735 - 60 * sst(F_KA + 0.3, F_KA + 1.4, t), fy = HG + 40, fh = 520; groundShadow(c, p, fx, fy + 2, 70, 9, 0.3);
    keluarga(c, p, fx, fy, fh, p.fig, { dir: -1, head: 0.04, gripF: "open", reachF: [fx - 0.28 * fh, fy - 0.6 * fh + 6 * Math.sin(t * 1.5)], idle: { t, seed: 6, amount: 0.5 } }, { t, role: "bapa", seed: 6 }); }
  L(1); cached(c, p, "h23_f_gate", -1000, 1280, 3080, 240, 0.5, (k) => { for (const x0 of [38 - HW, 38, 38 + HW]) houseGate(k, p, x0); });
  { const q = fmod(t / 7, 1); cat(c, p, lerp(-100, 1100, q), 1290, 0.8, t, 1, 1); } // a cat walking along the wall tops
  cached(c, p, "h23_f_street", -300, 1490, 1680, 760, 0.5, (k) => { streetFront(k, p); streetLamp(k, p); });
  // street life: mynahs hopping, a dry leaf skittering, the patrol car parked, officers
  for (let i = 0; i < 3; i++) { const x = 640 + i * 70 + 30 * Math.sin(t * 0.4 + i), y = 1640 + 20 * i, hop = Math.pow(pos(Math.sin(t * 3 + i * 2)), 8) * 12; c.fillStyle = pc(p, "#2a2622", "#03050a"); c.beginPath(); c.ellipse(x, y - 12 - hop, 14, 9, -0.2, 0, TAU); c.fill(); c.beginPath(); c.arc(x + 12, y - 20 - hop, 6, 0, TAU); c.fill(); c.fillStyle = pc(p, "#e8b020", "#1a1a20"); c.fillRect(x + 16, y - 21 - hop, 7, 3); }
  { const q = fmod(t / 4, 1); c.save(); c.translate(lerp(-100, 1100, q), 1780 + 10 * Math.sin(q * 20)); c.rotate(q * 12); c.fillStyle = A.LITR(p, 1); c.beginPath(); c.ellipse(0, 0, 14, 5, 0, 0, TAU); c.fill(); c.restore(); }
  policeCar(c, p, -60, 1610, 0.9, 1);
  { const b = 0.5 + 0.5 * Math.sin(t * 8); c.fillStyle = `rgba(110,150,255,${0.4 + 0.6 * b})`; c.fillRect(-60 - 36, 1610 - 184, 45, 12); c.fillStyle = `rgba(255,70,50,${0.4 + 0.6 * (1 - b)})`; c.fillRect(-60 + 9, 1610 - 184, 45, 12); }
  const ox = 310, oy = 1690, oh = 600, radio = sst(F_KA + 0.4, F_KA + 0.9, t); groundShadow(c, p, ox, oy + 3, 90, 12, 0.35);
  const J = polis(c, p, ox, oy, oh, p.fig, { dir: 1, head: -0.08 + 0.06 * sst(F_KA, F_KA + 0.5, t), gripB: radio > 0.5 ? "fist" : "relaxed", reachB: radio > 0 ? [lerp(ox + 0.05 * oh, ox + 0.12 * oh, radio), lerp(oy - 0.5 * oh, oy - 0.86 * oh, radio)] : undefined, idle: { t, seed: 7, amount: 0.6 } }, { t, seed: 7 });
  if (radio > 0.5) { const an = handAnchor(J, "B"); c.save(); c.translate(an.x, an.y); c.rotate(-0.25); c.fillStyle = pc(p, "#1e1e22", "#020308"); rr(c, -9, -40, 18, 54, 4); c.fill(); c.fillRect(3, -64, 4, 26); c.restore(); }
  specks(c, p, t, 26, 0, 1080, 900, 1500, 81, 0.25);
  fg(c, p, L, () => { for (let i = 0; i < 5; i++) { c.beginPath(); c.ellipse(-60 + 30 * Math.sin(i), 80 + i * 70 + 5 * Math.sin(t * 0.7 + i), 150, 60, -0.5, 0, TAU); c.fill(); } }, 12);
}
const foundLights = (_u: number, t: number): Light[] => [spot(200, 100, 1700, 0.62, MORN), cone([-300, -100], [640, 1400], 300, 0.45, MORN, 0.5), spot(540, 1700, 1100, 0.45, MORN), spot(540, 1200, 700, 0.25, MORN), spot(FX + 735, 1250, 260, 0.25 * fDoor(t), [255, 214, 160])];
const foundCam = A.cutsCam([
  { a: FA - 0.4, z0: 1.06, z1: 1.1, cx0: 500, cy0: 1060, cx1: 540, cy1: 1080 },
  { a: snap(F_KA), z0: 1.1, z1: 1.16, cx0: 560, cy0: 1180, cx1: 590, cy1: 1200 },
], FB);

// =================================================================================================
// 2. SLEEP (26.72-30.67): inside the friend's house, morning. a) the teen asleep on a mattress on the floor under a blanket, a standing fan
//    turning, his phone on the floor by the pillow buzzing: "Mak" (no other text); [tidur] slow push toward the phone. b) [terlupa] he sits
//    up and rubs his head (side view); [emak] he looks at the phone, hand to the back of his neck: a small sheepish beat.
// =================================================================================================
const [SA, SB] = SHOT_RANGE("sleep"), S_TI = CUE("tidur"), S_TE = snap(CUE("terlupa")), S_EM = CUE("emak");
const TEEN = 21;
function roomBase(k: C2, p: Pal) {
  const wg = k.createLinearGradient(0, -300, 0, 820); wg.addColorStop(0, pc(p, "#c8d4b8", "#0e1626")); wg.addColorStop(1, pc(p, "#dce4c8", "#141e30")); k.fillStyle = wg; k.fillRect(-300, -300, 1680, 1120);
  k.fillStyle = pc(p, "#b8c4a8", "#0c1424"); k.fillRect(-300, 780, 1680, 40); // skirting
  // the window (grille + curtains drawn live), a wall clock frame, a calendar (grid only), a framed landscape, a shelf with a TV (off)
  k.fillStyle = pc(p, "#f4f0e0", "#2a3a5a"); k.fillRect(60, 150, 400, 470); k.fillStyle = pc(p, "#e8f0f0", "#3a4a6a"); k.fillRect(80, 170, 360, 430);
  for (let i = 0; i < 6; i++) crown(k, 120 + i * 60, 520 - 40 * hash(i), 60, 2200 + i, pc(p, "#9ab07a", "#1e2c44"), 14); // garden through the glass
  k.strokeStyle = pc(p, "#4a4a4a", "#05080f"); k.lineWidth = 4; k.beginPath(); for (let i = 1; i < 9; i++) { k.moveTo(80 + i * 40, 170); k.lineTo(80 + i * 40, 600); } for (let j = 1; j < 4; j++) { k.moveTo(80, 170 + j * 107); k.lineTo(440, 170 + j * 107); } k.stroke();
  k.strokeStyle = pc(p, "#c8c0a8", "#1a2236"); k.lineWidth = 8; k.strokeRect(70, 160, 380, 450);
  k.fillStyle = pc(p, "#f4f0e8", "#1c2438"); k.fillRect(560, 160, 150, 190); k.strokeStyle = INKL(p, 0.6); k.lineWidth = 1.4; k.beginPath(); for (let i = 0; i <= 7; i++) { k.moveTo(570 + i * 18.5, 220); k.lineTo(570 + i * 18.5, 340); } for (let j = 0; j <= 5; j++) { k.moveTo(570, 220 + j * 24); k.lineTo(700, 220 + j * 24); } k.stroke(); k.fillStyle = pc(p, "#c84a3a", "#2a1424"); k.fillRect(560, 160, 150, 44); // calendar
  k.fillStyle = pc(p, "#8a6a40", "#141c2e"); k.fillRect(760, 200, 220, 150); k.fillStyle = pc(p, "#a8c0c8", "#1e2c48"); k.fillRect(774, 214, 192, 122); k.fillStyle = pc(p, "#7a9060", "#121e30"); poly(k, [[774, 336], [840, 270], [900, 310], [966, 250], [966, 336]]); k.fill(); // framed landscape (hills, no people)
  k.fillStyle = WOOD(p); k.fillRect(620, 520, 420, 26); k.fillStyle = WOOD2(p); k.fillRect(640, 546, 380, 240); // low cabinet
  k.fillStyle = pc(p, "#1a1a1c", "#020308"); rr(k, 680, 380, 300, 140, 6); k.fill(); k.fillStyle = pc(p, "rgba(255,255,255,0.12)", "rgba(80,100,140,0.15)"); poly(k, [[700, 390], [760, 390], [720, 510], [690, 510]]); k.fill(); // TV (off): only a diagonal sheen
  // floor tiles (perspective), the mattress, pillow, a school bag, slippers, a glass of water
  const fg0 = k.createLinearGradient(0, 820, 0, 2200); fg0.addColorStop(0, pc(p, "#d8ccb4", "#121a2a")); fg0.addColorStop(1, pc(p, "#b8ac94", "#0a101e")); k.fillStyle = fg0; k.fillRect(-300, 820, 1680, 1400);
  k.strokeStyle = pc(p, "rgba(80,70,50,0.3)", "rgba(0,0,0,0.35)"); k.lineWidth = 1.5; k.beginPath(); for (let i = -14; i <= 14; i++) { k.moveTo(540 + i * 90, 820); k.lineTo(540 + i * 260, 2200); } for (let j = 0; j < 9; j++) { const y = 820 + Math.pow(j / 9, 1.5) * 1400; k.moveTo(-300, y); k.lineTo(1380, y); } k.stroke();
  k.fillStyle = shade(p, 0.25); k.beginPath(); k.ellipse(560, 1250, 470, 70, 0, 0, TAU); k.fill();
  k.fillStyle = pc(p, "#e8e0d0", "#1c2438"); poly(k, [[120, 960], [980, 960], [1010, 1220], [90, 1220]]); k.fill(); k.fillStyle = pc(p, "#c8c0b0", "#141c2e"); poly(k, [[90, 1220], [1010, 1220], [1010, 1260], [90, 1260]]); k.fill(); k.strokeStyle = INKL(p, 0.8); k.lineWidth = 2; k.beginPath(); k.moveTo(120, 960); k.lineTo(980, 960); k.lineTo(1010, 1220); k.lineTo(1010, 1260); k.lineTo(90, 1260); k.lineTo(90, 1220); k.closePath(); k.stroke(); // mattress
  k.fillStyle = pc(p, "#3a4a6a", "#0c1428"); rr(k, 980, 1300, 150, 180, 20); k.fill(); k.fillStyle = pc(p, "#2a3650", "#08101e"); rr(k, 1000, 1330, 110, 60, 10); k.fill(); // school bag
  for (const [x, y] of [[180, 1340], [250, 1360]] as P2[]) { k.fillStyle = pc(p, "#2a5a8a", "#0a1428"); k.beginPath(); k.ellipse(x, y, 46, 16, -0.1, 0, TAU); k.fill(); } // slippers
  k.fillStyle = pc(p, "rgba(220,236,240,0.6)", "rgba(100,130,180,0.4)"); rr(k, 60, 1060, 40, 60, 6); k.fill(); // glass of water
}
const BED = { x: 540, y: 1110, h: 640 }; // lying figure: hip point; dir 1 puts the head on the pillow (left) // lying figure: floor point (feet end) + standing-height scale
const PHN: P2 = [210, 930];
function phoneMak(c: C2, p: Pal, t: number, x: number, y: number, s: number, rot = 0, buzz = 1) {
  const bz = buzz * (gs(fmod(t, 1.1) - 0.15, 0.12) + gs(fmod(t, 1.1) - 0.45, 0.12)), jx = 2.5 * bz * Math.sin(t * 90), L1 = lit(p);
  c.save(); c.translate(x + jx, y); c.rotate(rot); c.scale(s, s);
  c.fillStyle = pc(p, "#18181c", "#020308"); rr(c, -60, -110, 120, 220, 18); c.fill();
  c.fillStyle = L1 ? "#eef2f8" : "rgba(110,140,200,0.55)"; rr(c, -54, -102, 108, 204, 14); c.fill();
  c.fillStyle = L1 ? "#a8b4c8" : "rgba(80,100,150,0.5)"; c.beginPath(); c.arc(0, -46, 22, 0, TAU); c.fill(); c.fillStyle = L1 ? "#eef2f8" : "rgba(110,140,200,0.4)"; c.beginPath(); c.arc(0, -52, 8, 0, TAU); c.fill(); c.beginPath(); c.ellipse(0, -34, 13, 8, 0, Math.PI, TAU); c.fill(); // contact glyph
  txt(c, "Mak", 0, 4, 28, L1 ? "#141418" : "rgba(200,214,240,0.7)", "center", 800);
  c.fillStyle = L1 ? "#2aa04a" : "rgba(80,180,120,0.5)"; c.beginPath(); c.arc(-26, 64, 14, 0, TAU); c.fill(); c.fillStyle = L1 ? "#d83a30" : "rgba(200,90,80,0.5)"; c.beginPath(); c.arc(26, 64, 14, 0, TAU); c.fill();
  c.strokeStyle = L1 ? "#fff" : "rgba(220,230,250,0.6)"; c.lineWidth = 3; c.beginPath(); c.arc(-26, 64, 6, 0.6, 2.6); c.stroke(); c.beginPath(); c.arc(26, 66, 6, 3.6, 5.8); c.stroke(); // answer / decline glyphs
  c.restore();
  if (bz > 0.05) { c.strokeStyle = pc(p, `rgba(40,40,50,${0.5 * bz})`, `rgba(170,200,255,${0.5 * bz})`); c.lineWidth = 3; for (const sd of [-1, 1]) { c.beginPath(); c.arc(x, y, 150 * s + 10 * bz, sd < 0 ? Math.PI - 0.4 : -0.4, sd < 0 ? Math.PI + 0.4 : 0.4); c.stroke(); } }
  glowDot(c, x, y, 220 * s, (DK(p) ? 0.18 : 0.3) * (0.7 + 0.3 * bz), "170,205,255");
}
function fanStand(c: C2, p: Pal, x: number, y: number, s: number, t: number) {
  const osc = 0.6 * Math.sin(t * 0.5), sq = Math.cos(osc); c.save(); c.translate(x, y); c.scale(s, s);
  c.fillStyle = pc(p, "#e8e4dc", "#1a2236"); c.beginPath(); c.ellipse(0, 0, 70, 18, 0, 0, TAU); c.fill(); c.fillRect(-7, -330, 14, 330);
  c.translate(0, -360); c.fillStyle = pc(p, "#d8d4cc", "#161e30"); c.beginPath(); c.ellipse(-osc * 30, 0, 20, 26, 0, 0, TAU); c.fill();
  c.strokeStyle = pc(p, "#c8c4bc", "#1a2236"); c.lineWidth = 2; c.beginPath(); c.ellipse(osc * 20, 0, 110 * sq + 6, 110, 0, 0, TAU); c.stroke(); for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; c.moveTo(osc * 20, 0); c.lineTo(osc * 20 + Math.cos(a) * 110 * sq, Math.sin(a) * 110); } c.stroke();
  c.fillStyle = pc(p, "rgba(140,170,200,0.45)", "rgba(60,80,120,0.4)"); for (let b = 0; b < 3; b++) { const an = t * 26 + (b * TAU) / 3; c.beginPath(); c.ellipse(osc * 20 + Math.cos(an) * 55 * sq, Math.sin(an) * 55, 50 * sq + 4, 22, an, 0, TAU); c.fill(); }
  c.fillStyle = pc(p, "#a8a49c", "#0e1424"); c.beginPath(); c.arc(osc * 20, 0, 14, 0, TAU); c.fill(); c.restore();
}
function roomLive(c: C2, p: Pal, t: number) {
  // curtains billowing in the fan's breeze, the clock, a gecko, the mosquito-coil smoke, dust in the sunbeam
  const br = 0.5 + 0.5 * Math.sin(t * 0.5 + 1);
  for (const [x0, d] of [[66, 1], [454, -1]] as P2[]) { c.fillStyle = pc(p, "rgba(230,200,150,0.9)", "rgba(40,50,80,0.8)"); c.beginPath(); c.moveTo(x0, 140); c.lineTo(x0 + d * 110, 140); for (let i = 0; i <= 10; i++) { const y = 140 + i * 50, wv = d * (100 + 20 * Math.sin(i * 1.3 + t * 2) * br + 30 * br * (i / 10)); c.lineTo(x0 + wv, y); } c.lineTo(x0, 640); c.closePath(); c.fill(); c.strokeStyle = pc(p, "rgba(160,120,70,0.5)", "rgba(0,0,0,0.3)"); c.lineWidth = 1.5; c.beginPath(); for (let j = 1; j < 4; j++) { c.moveTo(x0 + d * j * 26, 140); c.quadraticCurveTo(x0 + d * (j * 26 + 10 * Math.sin(t * 2 + j)), 400, x0 + d * (j * 30 + 20 * br), 640); } c.stroke(); }
  { const cx = 640, cy = 440; c.fillStyle = pc(p, "#f4f0e4", "#1c2438"); c.beginPath(); c.arc(cx, cy, 46, 0, TAU); c.fill(); c.strokeStyle = INKL(p, 1); c.lineWidth = 3; c.stroke(); c.lineWidth = 2; c.beginPath(); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; c.moveTo(cx + Math.cos(a) * 38, cy + Math.sin(a) * 38); c.lineTo(cx + Math.cos(a) * 44, cy + Math.sin(a) * 44); } c.stroke();
    const hm = (t: number, per: number, off: number) => (t / per + off) * TAU - Math.PI / 2; c.lineWidth = 4; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(hm(t, 43200, 0.86)) * 22, cy + Math.sin(hm(t, 43200, 0.86)) * 22); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(hm(t, 3600, 0.33)) * 34, cy + Math.sin(hm(t, 3600, 0.33)) * 34); c.stroke();
    c.strokeStyle = pc(p, "#c41a1a", "#ff6a5a"); c.lineWidth = 1.5; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(Math.floor(t) / 60 * TAU) * 40, cy + Math.sin(Math.floor(t) / 60 * TAU) * 40); c.stroke(); }
  gecko(c, p, 520, 120, 1.3, t, 0.4);
  for (let i = 0; i < 8; i++) { const q = fmod(t * 0.12 + i / 8, 1); c.strokeStyle = pc(p, `rgba(140,140,140,${0.3 * (1 - q)})`, `rgba(120,140,180,${0.25 * (1 - q)})`); c.lineWidth = 2; c.beginPath(); c.arc(40 + 20 * Math.sin(q * 9 + i), 1240 - q * 260, 6 + 10 * q, 0, Math.PI); c.stroke(); } // mosquito-coil smoke
  c.fillStyle = pc(p, "#3a6a3a", "#0a1420"); c.beginPath(); c.arc(40, 1250, 22, 0, TAU); c.fill(); c.fillStyle = pc(p, "#d84a2a", "#3a1a20"); c.beginPath(); c.arc(56, 1244, 3, 0, TAU); c.fill(); // the coil + ember
  specks(c, p, t, 40, 80, 900, 300, 1300, 91, 0.35);
}
function blanket(c: C2, p: Pal, x0: number, x1: number, yb: number, top: number, t: number, br: number) {
  const g = c.createLinearGradient(0, top, 0, yb); g.addColorStop(0, pc(p, "#6a8ab0", "#18243e")); g.addColorStop(1, pc(p, "#4a6a90", "#0e1830")); c.fillStyle = g;
  c.beginPath(); c.moveTo(x0, yb); c.quadraticCurveTo(x0 - 10, top + 30, x0 + 40, top + 6 - br); c.bezierCurveTo(x0 + (x1 - x0) * 0.35, top - 26 - br * 1.5, x0 + (x1 - x0) * 0.6, top + 30, x1 - 40, top + 24); c.quadraticCurveTo(x1 + 30, top + 40, x1 + 24, yb); c.closePath(); c.fill();
  c.strokeStyle = INKL(p, 0.9); c.lineWidth = 2.4; c.stroke();
  c.strokeStyle = pc(p, "rgba(230,240,250,0.5)", "rgba(90,110,160,0.4)"); c.lineWidth = 3; c.beginPath(); for (let i = 0; i < 5; i++) { const x = x0 + 60 + i * (x1 - x0 - 100) / 5; c.moveTo(x, top + 20 - br * 0.5); c.quadraticCurveTo(x + 20, (top + yb) / 2, x - 6, yb - 6); } c.stroke(); // checked pattern stripes
  c.strokeStyle = pc(p, "rgba(40,60,90,0.35)", "rgba(0,0,0,0.3)"); c.lineWidth = 2; c.beginPath(); c.moveTo(x0 + 120, top + 40); c.quadraticCurveTo(x0 + 260, top + 60, x0 + 340, yb - 10); c.moveTo(x1 - 160, top + 40); c.quadraticCurveTo(x1 - 120, top + 70, x1 - 60, yb - 10); c.stroke(); void t;
}
function drawSleepA(c: C2, p: Pal, t: number, L: LayerFn) {
  L(1); cached(c, p, "h23_room", -300, -300, 1680, 2500, 0.5, (k) => roomBase(k, p));
  roomLive(c, p, t);
  fanStand(c, p, 960, 1180, 0.95, t);
  // pillow + the sleeping teen (rig "lie"), the blanket over him breathing slowly; head on the pillow (side view, small)
  c.fillStyle = pc(p, "#f4f0e6", "#202a40"); rr(c, 150, 1010, 200, 80, 34); c.fill(); c.strokeStyle = INKL(p, 0.7); c.lineWidth = 2; c.stroke();
  const br = 4 * Math.sin(t * 1.4);
  kawan(c, p, BED.x, BED.y, BED.h, p.fig, { dir: 1, posture: "lie", age: "teen", eye: 1, idle: { t, seed: TEEN, amount: 0.15 } }, { t, seed: TEEN, act: "stand" });
  blanket(c, p, 340, 970, 1150, 996, t, br);
  phoneMak(c, p, t, PHN[0], PHN[1], 0.62, -0.25, t >= S_TI - 0.3 ? 1 : 0.4);
  fg(c, p, L, () => { c.beginPath(); c.ellipse(1150, 300, 120, 400, 0.1, 0, TAU); c.fill(); }, 14);
}
// b) side view medium: he sits up cross-legged on the mattress, rubs his head; at [emak] looks at the phone, hand to the back of his neck
function drawSleepB(c: C2, p: Pal, t: number, L: LayerFn) {
  L(0.7); cached(c, p, "h23_room", -300, -300, 1680, 2500, 0.5, (k) => roomBase(k, p)); roomLive(c, p, t);
  L(1); fanStand(c, p, 990, 1500, 1.05, t);
  c.fillStyle = pc(p, "#e8e0d0", "#1c2438"); poly(c, [[60, 1480], [1080, 1480], [1100, 1600], [40, 1600]]); c.fill(); c.strokeStyle = INKL(p, 0.8); c.lineWidth = 2; c.stroke(); // mattress (side)
  const Hh = 840, x = 470, y = 1500, em = t >= S_EM, k = sst(S_TE, S_TE + 0.5, t), rub = Math.sin(t * 7) * 0.5 + 0.5;
  const pose: SidePose = em
    ? { dir: 1, posture: "cross", age: "teen", head: 0.22 + 0.04 * Math.sin(t * 1.3), lean: 0.08, gripB: "phone", holdAngB: Math.PI - 0.6, reachB: [x + 0.2 * Hh, y - 0.33 * Hh], gripF: "relaxed", reachF: [x - 0.05 * Hh, y - 0.43 * Hh + 4 * Math.sin(t * 2)], idle: { t, seed: TEEN, amount: 0.4 } }
    : { dir: 1, posture: "cross", age: "teen", head: 0.1 - 0.08 * k, lean: 0.04, gripF: "relaxed", reachF: [x + 0.01 * Hh + 8 * rub * k, lerp(y - 0.3 * Hh, y - 0.54 * Hh, k) - 5 * rub * k], eye: 0.6, idle: { t, seed: TEEN, amount: 0.4 } };
  kawan(c, p, x, y, Hh, p.fig, pose, { t, seed: TEEN, act: "stand" });
  blanket(c, p, 230, 820, 1520, 1380, t, 0);
  if (em) { glowDot(c, x + 0.2 * Hh, y - 0.33 * Hh - 30, 160, DK(p) ? 0.25 : 0.4, "170,205,255"); }
  fg(c, p, L, () => { c.beginPath(); c.ellipse(1150, 400, 140, 420, 0.1, 0, TAU); c.fill(); }, 14);
}
function drawSleep(c: C2, p: Pal, _u: number, t: number, L: LayerFn) { if (t < S_TE) drawSleepA(c, p, t, L); else drawSleepB(c, p, t, L); }
const sleepLights = (_u: number, t: number): Light[] => {
  const sun = [cone([260, 380], [520, 1150], 320, 0.55, MORN, 0.7), spot(260, 380, 700, 0.5, MORN), spot(540, 900, 1200, 0.3, MORN)];
  if (t < S_TE) return [...sun, spot(PHN[0], PHN[1], 260, 0.35 + 0.15 * gs(fmod(t, 1.1) - 0.3, 0.3), SCREEN), spot(600, 1100, 600, 0.25, MORN)];
  return [...sun, spot(600, 1100, 800, 0.3, MORN), spot(670, 1100, 280, t >= S_EM ? 0.35 : 0, SCREEN)];
};
const sleepCam = A.cutsCam([
  { a: SA, z0: 1.08, z1: 1.08, cx0: 520, cy0: 1000 },
  { a: S_TI, z0: 1.08, z1: 1.36, cx0: 520, cy0: 1000, cx1: 360, cy1: 980 },
  { a: S_TE, z0: 1.1, z1: 1.16, cx0: 540, cy0: 1140, cx1: 560, cy1: 1120 },
], SB);

// =================================================================================================
// 3. CROWD (30.67-34.94): night. a) visitors walking up the hill path to the ruins with phone torches (walkPhase), photo flashes, cars parked
//    along the road below with hazard lights; b) [runtuhan] the crowd fills the courtyard; the ruin lit by dozens of phone lights.
// =================================================================================================
const [CA, CB] = SHOT_RANGE("crowd"), C_RU = snap(CUE("runtuhan"));
const cPh = (t: number) => walkPhase(t) ?? 0;
const PATH = (q: number): P2 => [lerp(520, 290, q) + 160 * Math.sin(q * 4.0), lerp(1760, 700, Math.pow(q, 0.8))];
const pathH = (y: number) => clamp(80 + (y - 700) * 0.55, 60, 700);
function hillBase(k: C2, p: Pal) {
  const g = k.createLinearGradient(0, -300, 0, 900); g.addColorStop(0, pc(p, "#3a3c40", "#02050d")); g.addColorStop(1, pc(p, "#8a6a52", "#141a30")); k.fillStyle = g; k.fillRect(-300, -300, 1680, 1200);
  for (let i = 0; i < 120; i++) { k.fillStyle = pc(p, "rgba(250,246,236,0.4)", "rgba(200,212,240,0.55)"); k.fillRect(-300 + hash(i * 5.7) * 1680, -300 + hash(i * 2.3) * 800, 1.6, 1.6); }
  // the hill, the villa silhouette on the crest (top left), the path winding up through lalang
  k.fillStyle = pc(p, "#4a4a36", "#060b18"); k.beginPath(); k.moveTo(-300, 2200); k.lineTo(-300, 640); k.quadraticCurveTo(300, 540, 700, 700); k.quadraticCurveTo(1100, 860, 1380, 1000); k.lineTo(1380, 2200); k.closePath(); k.fill();
  k.save(); k.translate(290, 610); k.scale(0.36, 0.36); k.translate(-540, -1000); A.villaStatic(k, p, "night", false); k.restore();
  k.fillStyle = pc(p, "#4a4a36", "#060b18"); k.fillRect(-300, 690, 1680, 30);
  for (let i = 0; i < 30; i++) crown(k, -300 + hash(i * 2.9) * 1680, 560 + 300 * hash(i * 1.3) + 0.3 * (-300 + hash(i * 2.9) * 1680), 40 + 60 * hash(i * 3), 2500 + i, LEAFD(p, i), 16);
  k.fillStyle = pc(p, "#8a7a5a", "#0c1222"); k.beginPath(); for (let i = 0; i <= 40; i++) { const q = i / 40, [x, y] = PATH(q), w = pathH(y) * 0.5; k.lineTo(x - w, y); } for (let i = 40; i >= 0; i--) { const q = i / 40, [x, y] = PATH(q), w = pathH(y) * 0.5; k.lineTo(x + w, y); } k.closePath(); k.fill();
  for (let i = 0; i < 360; i++) { const y = 700 + Math.pow(hash(i * 2.9), 0.9) * 1500, x = -280 + hash(i * 1.7) * 1640, [px] = PATH(clamp(1 - Math.pow((y - 700) / 1060, 1.25))); if (Math.abs(x - px) < pathH(y) * 0.5) continue; lalang(k, p, x, y, pathH(y) * (0.15 + 0.2 * hash(i)), (hash(i * 5) - 0.5) * 0.7, 6000 + i, GRASS(p, i), 1 + pathH(y) / 300, 6); }
  // the road along the bottom with parked cars (drawn live), a road sign post (blank)
  k.fillStyle = pc(p, "#4a4844", "#05080f"); k.fillRect(-300, 1800, 1680, 400); k.fillStyle = pc(p, "#d8d0b8", "#1a2236"); for (let i = 0; i < 6; i++) k.fillRect(-300 + i * 300, 1900, 160, 8);
}
type Vis = { q0: number; seed: number; side: number; up: number };
const VIS: Vis[] = Array.from({ length: 14 }, (_, i) => ({ q0: 0.08 + i * 0.065, seed: 20 + i, side: (i % 2 ? 1 : -1) * (0.2 + 0.3 * hash(i * 3.1)), up: hash(i * 7.7) < 0.55 ? 1 : 0 }));
const visQ = (v: Vis, t: number) => v.q0 + 0.018 * (t - CA);
function drawHill(c: C2, p: Pal, t: number, L: LayerFn) {
  L(1); cached(c, p, "h23_hill", -300, -300, 1680, 2500, 0.5, (k) => hillBase(k, p));
  for (let i = 0; i < 3; i++) { const q = fmod((t + i * 2.9) / 6.5, 1); bat(c, p, lerp(-120, 1220, q), 260 + i * 80 + 40 * Math.sin(q * 9 + i), 14, t, i); }
  fogBand(c, p, 760, 100, lit(p) ? 0.22 : 0.3, t, 2, -300, 1380);
  // visitors far -> near (sorted by y), tiny far, rig near
  const ph = cPh(t), vs = VIS.map((v) => ({ v, q: visQ(v, t) })).map(({ v, q }) => ({ v, q, pt: PATH(1 - q) })).sort((a, b) => a.pt[1] - b.pt[1]);
  for (const { v, pt } of vs) { const [px, py] = pt, h = pathH(py), x = px + v.side * h * 0.9;
    if (h < 260) tinyPerson(c, p, x, py, h * 0.95, ph + v.seed, v.seed, -1, v.up);
    else { groundShadow(c, p, x, py + 2, 0.15 * h, 0.02 * h, 0.3); kawan(c, p, x, py, h, p.fig, { dir: -1, walk: ph + v.seed * 0.7, head: -0.1, ...(v.up ? { gripB: "phone" as const, holdAngB: Math.PI - 0.2, reachB: [x - 0.24 * h, py - 0.62 * h] as P2 } : {}) }, { t, seed: v.seed, act: v.up ? "stand" : "torch" }); }
    const fl = gs(fmod(t * 0.5 + hash(v.seed * 3.3), 1) - 0.5, 0.025); if (fl > 0.05 && v.up) glowDot(c, x - (h < 260 ? 0.2 : 0.3) * h, py - 0.72 * h, h * 0.8, fl * 0.8, "240,246,255"); }
  // parked cars along the road with hazard blinkers
  for (const [x, s, d] of [[-40, 1, 1], [420, 1.1, 1], [880, 1, -1]] as [number, number, number][]) { kereta(c, p, x, 1870, 430 * s, pc(p, ["#7a2a2a", "#c8c8c0", "#2a3a5a"][Math.round(x) % 3 === 0 ? 0 : x > 500 ? 2 : 1], "#0c1222"), { t, dir: d as 1 | -1, headlight: 0 }); const bl = fmod(t + x * 0.01, 0.9) < 0.45 ? 1 : 0; glowDot(c, x + d * 210 * s, 1870 - 90 * s, 40, 0.6 * bl, "255,170,60"); glowDot(c, x - d * 210 * s, 1870 - 90 * s, 40, 0.6 * bl, "255,170,60"); }
  fireflies(c, t, 10, -100, 1180, 900, 1500, 71, 0.6, 10);
  for (let i = 0; i < 12; i++) { const x = -100 + i * 110 + 30 * hash(i * 5), y = 1960 + 60 * hash(i * 3); lalang(c, p, x, y, 220 + 100 * hash(i), 0.1 * Math.sin(t * 0.8 + i) * (0.5 + gust(t)), 6600 + i, pc(p, "#5e5c30", "#03060c"), 2.8, 7); }
}
const hillLights = (t: number): Light[] => {
  const ph = cPh(t), out: Light[] = [spot(290, 520, 600, 0.16, MOON), spot(540, 200, 900, 0.1, MOON)];
  for (const v of VIS) { const q = visQ(v, t), [px, py] = PATH(1 - q), h = pathH(py), x = px + v.side * h * 0.9; out.push(v.up ? spot(x - 0.3 * h, py - 0.66 * h, h * 1.2, 0.35, SCREEN) : cone([x - 0.3 * h, py - 0.55 * h], [x - 1.1 * h, py - 0.1 * h - 30 * Math.sin(t + v.seed)], h * 0.4, 0.45, TORCH, 0.6)); }
  out.push(spot(200, 1800, 500, 0.25, [255, 170, 60]), spot(800, 1800, 500, 0.22, [255, 170, 60])); void ph; return out;
};
// b) the courtyard full of visitors, the ruin lit by dozens of phone lights
type Crowd = { x: number; y: number; seed: number; up: number; dir: 1 | -1 };
const CROWD_N: Crowd[] = [{ x: 90, y: 1660, seed: 25, up: 1, dir: 1 }, { x: 400, y: 1760, seed: 31, up: 1, dir: 1 }, { x: 690, y: 1700, seed: 33, up: 0, dir: -1 }, { x: 880, y: 1790, seed: 22, up: 1, dir: -1 }];
const CROWD_F: Crowd[] = Array.from({ length: 46 }, (_, i) => ({ x: -60 + hash(i * 3.3) * 1200, y: 1150 + Math.pow(hash(i * 2.1), 1.2) * 250, seed: i, up: hash(i * 5.5) < 0.6 ? 1 : 0, dir: (hash(i * 7.1) < 0.5 ? 1 : -1) as 1 | -1 }));
function drawCourt(c: C2, p: Pal, t: number, L: LayerFn) {
  const ph = cPh(t);
  drawVilla(c, p, L, t, { tod: "night", gate: false, cat: false, front: () => {
    for (const f of [...CROWD_F].sort((a, b) => a.y - b.y)) { const h = vH(f.y) * 0.95; tinyPerson(c, p, f.x + 6 * Math.sin(t * 0.3 + f.seed), f.y, h, f.up ? 0.3 * Math.sin(t + f.seed) : ph + f.seed, f.seed, f.dir, f.up);
      const fl = gs(fmod(t * 0.45 + hash(f.seed * 3.3), 1) - 0.5, 0.02); if (fl > 0.05 && f.up) glowDot(c, f.x + f.dir * h * 0.2, f.y - h * 0.95, h, fl * 0.9, "240,246,255"); }
  }, near: () => {
    for (const n of CROWD_N) { const h = vH(n.y); groundShadow(c, p, n.x, n.y + 3, 0.16 * h, 0.02 * h, 0.35);
      kawan(c, p, n.x, n.y, h, p.fig, { dir: n.dir, head: -0.18, ...(n.up ? { gripB: "phone" as const, holdAngB: Math.PI - 0.1, reachB: [n.x + n.dir * 0.26 * h, n.y - 0.78 * h] as P2 } : {}), idle: { t, seed: n.seed, amount: 0.6 } }, { t, seed: n.seed, act: n.up ? "stand" : "torch" });
      if (n.up) glowDot(c, n.x + n.dir * 0.3 * h, n.y - 0.82 * h, 80, DK(p) ? 0.4 : 0.6, "236,244,255"); }
  } });
}
const courtLights = (t: number): Light[] => {
  const out: Light[] = [spot(540, 860, 1100, 0.2, [255, 178, 120]), spot(900, 160, 900, 0.1, MOON)];
  for (const f of CROWD_F) if (f.up) { const h = vH(f.y); out.push(spot(f.x + f.dir * h * 0.2, f.y - h * 0.9, 220, 0.2, SCREEN)); }
  for (const n of CROWD_N) { const h = vH(n.y); out.push(n.up ? spot(n.x + n.dir * 0.3 * h, n.y - 0.8 * h, 400, 0.35, SCREEN) : cone([n.x + n.dir * 0.3 * h, n.y - 0.56 * h], [540 + 200 * Math.sin(t * 0.6 + n.seed), 960], 140, 0.5, TORCH, 0.8)); }
  out.push(cone([300, 1500], [400 + 120 * Math.sin(t * 0.8), 860], 120, 0.45, TORCH, 0.8), cone([800, 1450], [700 + 120 * Math.sin(t * 0.7 + 1), 820], 120, 0.45, TORCH, 0.8), spot(540, 1000, 700, 0.22, SCREEN));
  return out;
};
function drawCrowd(c: C2, p: Pal, _u: number, t: number, L: LayerFn) { if (t < C_RU) drawHill(c, p, t, L); else drawCourt(c, p, t, L); }
const crowdCam = A.cutsCam([
  { a: CA - 0.4, z0: 1.06, z1: 1.12, cx0: 560, cy0: 1100, cx1: 520, cy1: 1020 },
  { a: C_RU, z0: 1.12, z1: 1.06, cx0: 540, cy0: 1060, cx1: 540, cy1: 1020 },
], CB);

// =================================================================================================
// 4. FILM (34.94-38.12): a cinema: rows of empty seats, the projector beam with dust from the booth window (top right) to the screen (left),
//    the screen showing only an abstract villa silhouette (no title, no poster). [filem] the beam flickers.
// =================================================================================================
const [MA, MB] = SHOT_RANGE("film"), M_FI = CUE("filem");
const SCR = { a: [70, 330] as P2, b: [660, 420] as P2, c: [660, 860] as P2, d: [70, 930] as P2 }; // screen quad (perspective)
const PJ: P2 = [990, 300];
const beamK = (t: number) => flick(t, [M_FI, M_FI + 0.32]) * (0.92 + 0.08 * Math.sin(t * 31));
function cinemaBase(k: C2, p: Pal) {
  k.fillStyle = pc(p, "#2a2220", "#020308"); k.fillRect(-300, -300, 1680, 2500);
  // side wall panels (acoustic), the screen frame, red curtains, an exit sign glow over the side door
  for (let i = 0; i < 9; i++) { const x = 700 + i * 80; k.fillStyle = pc(p, i % 2 ? "#3a2a26" : "#32241f", "#04060c"); poly(k, [[x, 200 - i * 20], [x + 80, 180 - i * 20], [x + 80, 1100 + i * 30], [x, 1080 + i * 30]]); k.fill(); }
  k.fillStyle = pc(p, "#1a1412", "#010206"); poly(k, [[SCR.a[0] - 30, SCR.a[1] - 30], [SCR.b[0] + 30, SCR.b[1] - 20], [SCR.c[0] + 30, SCR.c[1] + 20], [SCR.d[0] - 30, SCR.d[1] + 30]]); k.fill();
  for (const sd of [0, 1]) { const x = sd ? SCR.b[0] + 30 : SCR.a[0] - 30; k.fillStyle = pc(p, "#6a1a1a", "#0a0610"); poly(k, sd ? [[x - 4, 380], [x + 60, 370], [x + 60, 900], [x - 4, 890]] : [[x - 80, 300], [x + 4, 310], [x + 4, 960], [x - 80, 980]]); k.fill(); k.strokeStyle = pc(p, "rgba(30,6,6,0.6)", "rgba(0,0,0,0.5)"); k.lineWidth = 2; k.beginPath(); for (let j = 1; j < 5; j++) { const xx = sd ? x + j * 12 : x - j * 16; k.moveTo(xx, sd ? 380 : 305); k.lineTo(xx, sd ? 895 : 970); } k.stroke(); }
  // seat rows in perspective toward the screen (backs only, empty), aisle step lights
  for (let r = 0; r < 9; r++) { const y = 1000 + Math.pow(r / 8, 1.3) * 1000, s = 0.5 + r * 0.16, n = 14 - r, x0 = 40 - r * 60, x1 = 760 + r * 70;
    for (let i = 0; i < n; i++) { const x = lerp(x0, x1, i / (n - 1)), w = (x1 - x0) / n * 0.86; k.fillStyle = pc(p, ["#5a1e1e", "#4e1a1a"][i % 2], "#05060d"); rr(k, x - w / 2, y - 70 * s, w, 90 * s, 12 * s); k.fill(); k.fillStyle = pc(p, "#3a1414", "#030409"); k.fillRect(x - w / 2, y + 10 * s, w, 14 * s); k.strokeStyle = pc(p, "rgba(255,200,180,0.12)", "rgba(80,90,130,0.15)"); k.lineWidth = 2; k.beginPath(); k.moveTo(x - w / 2 + 6, y - 66 * s); k.lineTo(x + w / 2 - 6, y - 66 * s); k.stroke(); }
    k.fillStyle = pc(p, "#2a1a16", "#020308"); k.fillRect(-300, y + 24 * s, 1680, 40 * s); }
  k.fillStyle = pc(p, "#3a2a24", "#04060c"); poly(k, [[820, 980], [900, 980], [1300, 2200], [1000, 2200]]); k.fill(); // the aisle
}
function screenImage(c: C2, p: Pal, t: number, k: number) {
  // affine map from a 1000x700 image space onto the screen quad (a -> b along x, a -> d along y)
  const { a, b, d } = SCR; c.save(); c.transform((b[0] - a[0]) / 1000, (b[1] - a[1]) / 1000, (d[0] - a[0]) / 700, (d[1] - a[1]) / 700, a[0], a[1]);
  const L1 = lit(p), g = c.createLinearGradient(0, 0, 0, 700); g.addColorStop(0, L1 ? `rgba(214,220,228,${k})` : `rgba(90,110,150,${0.5 * k})`); g.addColorStop(1, L1 ? `rgba(160,166,176,${k})` : `rgba(60,76,110,${0.5 * k})`); c.fillStyle = g; c.fillRect(0, 0, 1000, 700);
  // abstract villa silhouette: a block with a broken top, arched holes as lighter screen, a stair, trees either side; slow push
  const z = 1 + 0.04 * (t - MA); c.translate(500, 420); c.scale(z, z); c.translate(-500, -420);
  c.fillStyle = L1 ? "#1a1a1e" : "#05060c"; c.beginPath(); c.moveTo(240, 600); c.lineTo(240, 330); for (let x = 240; x <= 760; x += 20) c.lineTo(x, 320 + 14 * hash(x * 0.1) + (x > 520 && x < 600 ? 30 : 0)); c.lineTo(760, 600); c.closePath(); c.fill();
  poly(c, [[300, 330], [420, 220], [440, 240], [330, 330]]); c.fill(); poly(c, [[560, 330], [700, 240], [720, 250], [620, 330]]); c.fill(); // rafters
  for (const [x, y] of [[300, 400], [380, 400], [460, 400], [540, 400], [620, 400], [700, 400]] as P2[]) { c.fillStyle = L1 ? `rgba(120,126,136,${k})` : `rgba(40,50,80,${0.5 * k})`; c.beginPath(); c.moveTo(x - 16, y + 50); c.lineTo(x - 16, y + 12); c.arc(x, y + 12, 16, Math.PI, 0); c.lineTo(x + 16, y + 50); c.closePath(); c.fill(); } // window holes show the pale screen
  c.fillStyle = L1 ? "#1a1a1e" : "#05060c"; poly(c, [[440, 600], [560, 600], [640, 700], [360, 700]]); c.fill(); c.fillRect(0, 600, 1000, 100);
  for (const [x, r] of [[110, 140], [900, 160]] as P2[]) { c.fillRect(x - 12, 300, 24, 320); for (let i = 0; i < 14; i++) { const a = hash(x + i * 1.7) * TAU, q = r * 0.7 * Math.sqrt(hash(x + i * 2.9)); c.beginPath(); c.ellipse(x + Math.cos(a) * q, 260 + Math.sin(a) * q * 0.8, r * 0.38, r * 0.26, hash(i + x) * 3, 0, TAU); c.fill(); } }
  c.restore(); void t;
}
function drawFilm(c: C2, p: Pal, _u: number, t: number, L: LayerFn) {
  const k = beamK(t);
  L(1); cached(c, p, "h23_cinema", -300, -300, 1680, 2500, 0.5, (kk) => cinemaBase(kk, p));
  screenImage(c, p, t, 0.65 + 0.35 * k);
  // projector port glow, exit sign, aisle LEDs, dust in the beam (also drawn by the engine), a moth in the beam
  glowDot(c, PJ[0], PJ[1], 90, (DK(p) ? 0.6 : 1) * k, "236,240,255"); c.fillStyle = pc(p, "#f4f6ff", "#c8d0f0"); rr(c, PJ[0] - 24, PJ[1] - 14, 48, 28, 6); c.fill();
  c.fillStyle = pc(p, "#1a5a2a", "#0a2a14"); rr(c, 930, 820, 90, 34, 4); c.fill(); glowDot(c, 975, 837, 80, DK(p) ? 0.25 : 0.4, "120,255,160"); c.fillStyle = pc(p, "#c8ffd8", "#60c080"); c.fillRect(945, 832, 60, 10);
  for (let i = 0; i < 9; i++) { const y = 1000 + Math.pow(i / 8, 1.3) * 1000, x = 860 + (i / 8) * 260; glowDot(c, x, y, 18 + 4 * i, DK(p) ? 0.35 : 0.5, "255,200,120"); }
  { const q = fmod(t / 3.2, 1), bx = lerp(PJ[0], 400, q), by = lerp(PJ[1], 620, q) + 30 * Math.sin(t * 3); moth(c, p, bx, by, 7, 0.5 + 0.5 * Math.sin(t * 22), Math.sin(t * 2) * 0.6); }
  specks(c, p, t, 60, 300, 1000, 280, 700, 101, 0.4 * k);
  // the screen light falling on the seat tops (flickers with the picture)
  c.fillStyle = pc(p, `rgba(200,210,230,${0.06 * k})`, `rgba(90,110,160,${0.05 * k})`); poly(c, [[60, 980], [800, 980], [1200, 2000], [-300, 2000]]); c.fill();
  fg(c, p, L, () => { rr(c, -300, 1780, 700, 400, 60); c.fill(); rr(c, 480, 1820, 900, 400, 60); c.fill(); }, 14); // the seat backs right in front of us
}
const filmLights = (_u: number, t: number): Light[] => { const k = beamK(t); return [cone(PJ, [370, 630], 330, 0.75 * k, PROJ, 1), spot(370, 630, 700, 0.5 * k, PROJ), spot(500, 1300, 900, 0.18 * k, PROJ), spot(975, 837, 260, 0.3, EXIT)]; };
const filmCam = (_u: number, t: number): Cam => ({ z: move(t, MA, MB, 1.06, 1.14), cx: move(t, MA, MB, 560, 520), cy: move(t, MA, MB, 980, 900), rot: 0 });

// =================================================================================================
// 5. QUESTION (38.12-41.0): back to the hook (scenesA): the villa at night; a slow pull-back from the black doorway with the heartbeat;
//    it ENDS EXACTLY on hook frame 0 (LOOP).
// =================================================================================================
const [QA, QB] = SHOT_RANGE("question");
const qt = (t: number) => t - QB; // the hook's clock: at the end of the question it reads 0 (= hook frame 0)
const qz = (t: number) => move(t, QA, QB - 0.1, 0, 1);
function drawQuestion(c: C2, p: Pal, _u: number, t: number, L: LayerFn) { A.drawVillaHook(c, p, L, qt(t)); }
const questionLights = (_u: number, t: number): Light[] => { const hp = heartPulse(t) * (1 - qz(t)); return A.hookLights(qt(t)).map((l) => (l.k === "spot" && l.i > 0.3 ? { ...l, i: l.i + 0.05 * hp } : l)); };
const questionCam = (_u: number, t: number): Cam => {
  const e = A.HOOK_CAM0, q = qz(t), pin: P2 = [540, 1040];
  return { z: lerp(1.4, e.z, q) + 0.012 * heartPulse(t) * (1 - q), cx: lerp(pin[0], e.cx, q), cy: lerp(pin[1], e.cy, q), rot: 0 };
};

// ================================================================= assembly
const [ENA, ENB] = SHOT_RANGE("end");
void W; void H; void NOON; void SUNRISE; void settle; void mothsAt; void cone; void hi; void FERN; void fernClump; void bigLeaf; void bat; void drips; void ZINC; void RUST; void SKIN; void SKIN2; void FLASH; void SODIUM; void villaLights; void strideLength; void txt; void puff;
const RAW: Shot[] = [
  { name: "found", a: FA, b: FB, draw: drawFound, lights: foundLights, dust: 0.35, amb: () => 0.4, cam: foundCam },
  { name: "sleep", a: SA, b: SB, draw: drawSleep, lights: sleepLights, dust: 0.5, amb: () => 0.32, cam: sleepCam },
  { name: "crowd", a: CA, b: CB, draw: drawCrowd, lights: (_u, t) => (t < C_RU ? hillLights(t) : courtLights(t)), dust: 0.35, amb: () => 0.12, cam: crowdCam },
  { name: "film", a: MA, b: MB, draw: drawFilm, lights: filmLights, dust: 0.6, amb: () => 0.07, cam: filmCam },
  { name: "question", a: QA, b: QB, draw: drawQuestion, lights: questionLights, dust: 0.45, amb: () => A.HOOK_AMB, cam: questionCam },
  { name: "end", a: ENA, b: ENB, draw: (c) => { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = "#000"; c.fillRect(0, 0, W, H); c.restore(); }, lights: () => [], amb: () => 0, cam: () => ({ z: 1.04, cx: 540, cy: 960, rot: 0 }) },
];
const NAMES = new Set(RAW.map((s) => s.name));
/** hard cuts (found->sleep, crowd->film, question->end; timeline dissolves sit at viral, police, found, crowd, question) */
export const SHOTS_B: Shot[] = A.chain([...A.RAW_A, ...RAW], ["sleep", "film", "end"]).filter((s) => NAMES.has(s.name));
