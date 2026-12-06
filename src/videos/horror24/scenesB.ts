// Horror24 "7 Hari Dalam Dusun" (Tinta Suluh 21), shots B: far, food, dhikr, strength, question, end. QUALITY v2 + analytics rules.
// TRUE REPORTS (Berita Harian 25-26/5/2022, Sinar Harian, Harian Metro, Sinar Daily, MKN): found about 4 km from where he went missing,
// no injuries, weak; taken to Hospital Jeli. He said he ate only tree leaves and drank puddle water. His son Mohd Sufian said he kept up
// zikir and selawat the whole week: his source of strength. The route he took is NOT known: the map draws only the two reported points and a
// straight dashed measuring line between them.
// RESPECT: the dhikr shot is calm and reverent (eyes closed, lips moving, a tasbih moving bead by bead, soft warm light, rain stopping, the
// first dawn light at [berselawat]). No Arabic text, no Quran as a prop, nothing eerie, no shadows creeping. No face detail beyond the rig.
// NEVER DRAWN: no ghost, no figure, no helper. Hands in close-up are his own (sleeve + rig hand), gentle, never gross.
// Every time comes from timeline.json via types.ts (CUE / SHOT_RANGE / heartPulse). In-shot hard cuts land on half frames (snap()); the
// frame straddling a hard shot boundary (found->far, far->food, dhikr->strength, question->end) is drawn by the earlier shot (A.chain over
// RAW_A + RAW_B). The question shot reuses scenesA's loop helper and ends EXACTLY on hook frame 0.
import { C2, Pal } from "../horror1/paint";
import { Shot, Light, Cam, RGB, SHOT_RANGE, CUE, W, H, WARM, DUSK, DAWN, SUNRISE, MOON, NOON, settle, heartPulse } from "./types";
import { lit, fg, fogBand, hash, clamp, lerp, gust } from "./kit";
import { penduduk, penyelamat, drawHand, handAnchor } from "./cast";
import { ambulance } from "../horror17/scenesB";
import * as A from "./scenesA";
import type { LayerFn, P2 } from "./scenesA";

const { TAU, pc, DK, sst, pos, fmod, snap, spot, cone, poly, rr, txt, cached, glowDot, puff, fireflies, flyer, butterfly, dragonfly, frog, web, antLine, groundShadow, leafS, fallLeaf, litter, lalang, fernClump, crown, specks,
  shade, GRASS, FERN, LEAFD, LITR, WOOD, WOOD2, ZINC, RUST, chain, cutsCam, SOILR, MUD, RBARK, LEAFR, HILL, BOMBA, LATEX, ridge, hillRows, skyPaint, sunDisc, rubberTree, banana, slipperPrint, rain, puddle, gnats, yaakub, YK_SEED, YK_W, AFTER, GOLD } = A;
const TEAL: RGB = [150, 190, 255];

// =================================================================================================
// 1. FAR (19.97-25.07): a) a woodcut top-down map: the dusun hills, the kampung and road, X = HILANG, the hilltop pondok = DITEMUI, a straight
//    dashed measuring line between them (the route itself is unknown). b) [kecederaan] dusk at the kampung road: the ambulance, a generic
//    HOSPITAL sign, the stretcher. c) [lemah] medium: he sits up on the stretcher, safe, a blanket on his shoulders.
// =================================================================================================
const [FRA, FRB] = SHOT_RANGE("far"), FR_EM = CUE("empat2"), FR_KE = snap(CUE("kecederaan")), FR_LE = snap(CUE("lemah"));
const MP = { lost: [250, 930] as P2, hut: [790, 600] as P2 };
const lineQ = (t: number) => sst(FR_EM, FR_EM + 1.6, t);
function mapText(c: C2, p: Pal, s: string, x: number, y: number, px: number, col?: string, al: CanvasTextAlign = "center", wt = 800) {
  c.font = `${wt} ${Math.round(px)}px "DejaVu Sans", Arial, sans-serif`; c.textAlign = al; c.textBaseline = "middle";
  c.lineWidth = px * 0.24; c.strokeStyle = pc(p, "rgba(242,234,214,0.95)", "rgba(2,4,10,0.9)"); c.lineJoin = "round"; c.strokeText(s, x, y);
  c.fillStyle = lit(p) ? (col ?? "#1a120c") : "#05070d"; c.fillText(s, x, y);
}
const HILLS: [number, number, number, number][] = [[200, 540, 190, 130], [520, 470, 170, 120], [880, 440, 200, 120], [400, 760, 200, 140], [660, 820, 160, 120], [960, 820, 150, 120], [120, 820, 120, 100], [560, 1050, 220, 120], [900, 1080, 160, 110], [790, 600, 130, 110]];
function blob(c: C2, x: number, y: number, rx: number, ry: number, seed: number) {
  c.beginPath(); for (let i = 0; i <= 40; i++) { const a = (i / 40) * TAU, r = 1 + 0.12 * Math.sin(a * 3 + seed) + 0.06 * Math.sin(a * 7 + seed * 2); const px = x + Math.cos(a) * rx * r, py = y + Math.sin(a) * ry * r; i ? c.lineTo(px, py) : c.moveTo(px, py); } c.closePath();
}
function mapPaper(k: C2, p: Pal) {
  k.fillStyle = pc(p, "#e8dcc0", "#0c1424"); k.fillRect(-80, -80, 1240, 2080);
  for (let i = 0; i < 400; i++) { k.fillStyle = pc(p, `rgba(120,90,50,${0.04 + 0.06 * hash(i)})`, "rgba(40,56,90,0.06)"); k.fillRect(hash(i * 2.3) * 1080, hash(i * 4.1) * 1920, 2 + 30 * hash(i * 1.7), 1.5); } // fibres
  // hills: nested contours with rubber-row hatching
  HILLS.forEach(([x, y, rx, ry], i) => {
    for (let r = 0; r < 5; r++) { const s = 1 - r * 0.19; blob(k, x, y, rx * s, ry * s, i * 3 + r); k.fillStyle = pc(p, ["#ccc69a", "#b8b884", "#a4aa72", "#909c62", "#7c8c54"][r], ["#101a2e", "#121e34", "#142238", "#16263e", "#182a44"][r]); k.fill(); k.strokeStyle = pc(p, "rgba(60,44,24,0.8)", "rgba(90,110,150,0.5)"); k.lineWidth = 2; k.stroke(); }
    k.save(); blob(k, x, y, rx * 0.9, ry * 0.9, i * 3); k.clip(); k.strokeStyle = pc(p, "rgba(50,70,30,0.45)", "rgba(70,100,90,0.25)"); k.lineWidth = 1.4; k.beginPath(); for (let j = -14; j < 14; j++) { k.moveTo(x - rx, y + j * 13 + (i % 2) * 6); k.lineTo(x + rx, y + j * 13 - 30); } k.stroke(); k.restore();
  });
  // tree symbols scattered (rubber / durian)
  for (let i = 0; i < 140; i++) { const x = 40 + hash(i * 2.9) * 1000, y = 380 + hash(i * 1.7) * 900; k.fillStyle = pc(p, "rgba(60,80,40,0.6)", "rgba(60,90,90,0.45)"); k.beginPath(); k.arc(x, y, 5 + 4 * hash(i), 0, TAU); k.fill(); k.fillRect(x - 0.8, y, 1.6, 7); }
  // river
  k.strokeStyle = pc(p, "#6a8aa8", "#24406a"); k.lineWidth = 9; k.beginPath(); k.moveTo(1120, 300); k.bezierCurveTo(900, 420, 1000, 700, 640, 700); k.bezierCurveTo(440, 700, 520, 940, 380, 1150); k.bezierCurveTo(300, 1270, 100, 1260, -60, 1340); k.stroke();
  k.strokeStyle = pc(p, "rgba(255,255,250,0.5)", "rgba(120,150,200,0.4)"); k.lineWidth = 2; k.stroke();
  // red paths (dusun tracks)
  k.strokeStyle = pc(p, "#a4573a", "#3a2030"); k.lineWidth = 3; k.setLineDash([2, 0]); k.beginPath();
  for (let i = 0; i < 9; i++) { const x0 = hash(i * 3.3) * 1080, y0 = 400 + hash(i * 5.1) * 800; k.moveTo(x0, y0); k.bezierCurveTo(x0 + 120, y0 + 80, x0 + 200 * (hash(i) - 0.5), y0 + 200, x0 + 260 * (hash(i * 7) - 0.5), y0 + 320); } k.stroke();
  // kampung + road (bottom left)
  k.fillStyle = pc(p, "#9a948a", "#1a2236"); k.beginPath(); k.moveTo(-80, 1290); k.quadraticCurveTo(300, 1250, 640, 1330); k.lineTo(640, 1360); k.quadraticCurveTo(300, 1282, -80, 1322); k.closePath(); k.fill();
  for (let i = 0; i < 16; i++) { const x = 30 + hash(i * 2.2) * 420, y = 1180 + hash(i * 3.3) * 200; if (Math.abs(y - (1300 - x * 0.02)) < 30) continue; k.fillStyle = pc(p, "#7a5a3a", "#22283c"); k.fillRect(x, y, 22, 16); k.fillStyle = pc(p, "#9a9a92", "#2a3450"); poly(k, [[x - 3, y], [x + 11, y - 9], [x + 25, y]]); k.fill(); }
  // compass
  { const x = 940, y = 1300; k.strokeStyle = pc(p, "rgba(40,30,20,0.7)", "rgba(80,100,140,0.6)"); k.lineWidth = 2; k.beginPath(); k.arc(x, y, 50, 0, TAU); k.stroke(); }
  // frame border
  k.strokeStyle = pc(p, "#3a2a1a", "#2a3450"); k.lineWidth = 6; k.strokeRect(30, 340, 1020, 1160); k.lineWidth = 1.5; k.strokeRect(42, 352, 996, 1136);
}
function drawMap(c: C2, p: Pal, L: LayerFn, t: number) {
  const q = lineQ(t), [lx, ly] = MP.lost, [hx, hy] = MP.hut;
  L(1); cached(c, p, "h24_map", -80, -80, 1240, 2080, 0.6, (k) => mapPaper(k, p));
  // river shimmer, cloud shadows and mist wisps drifting across, birds, kampung smoke, compass needle
  for (let i = 0; i < 10; i++) { const s = fmod(t * 0.06 + i / 10, 1); const x = lerp(1060, 400, s), y = lerp(420, 1100, s) + 20 * Math.sin(s * 9); c.fillStyle = pc(p, "rgba(255,255,250,0.6)", "rgba(150,180,230,0.4)"); c.fillRect(x, y, 10, 2); }
  for (let i = 0; i < 3; i++) { const x = fmod(hash(i * 3.3) * 1300 + t * 30, 1500) - 200, y = 500 + i * 300; c.fillStyle = pc(p, "rgba(60,40,20,0.08)", "rgba(0,0,0,0.12)"); c.beginPath(); c.ellipse(x, y, 260, 90, 0, 0, TAU); c.fill(); }
  fogBand(c, p, 700, 60, lit(p) ? 0.22 : 0.24, t, 3, -100, 1180); fogBand(c, p, 960, 50, lit(p) ? 0.16 : 0.2, t * 1.3, 4, -100, 1180);
  for (let i = 0; i < 3; i++) { const s = fmod((t + i * 1.9) / 7, 1); flyer(c, lerp(-60, 1140, s), 420 + i * 220 + 20 * Math.sin(s * 6), 9, 0.5 + 0.5 * Math.sin(t * 8 + i), pc(p, "#3a3028", "#04060e")); }
  for (let i = 0; i < 5; i++) { const s = fmod(t * 0.08 + i / 5, 1); puff(c, p, 160 + i * 60 + s * 30, 1190 - s * 100, 6 + 20 * s, 0.25 * (1 - s)); }
  { const x = 940, y = 1300, a = -0.15 + 0.08 * Math.sin(t * 1.3) * Math.exp(-(t - FRA) * 0.6); c.fillStyle = pc(p, "#c43a2a", "#3a2a44"); poly(c, [[x + Math.sin(a) * 44, y - Math.cos(a) * 44], [x + Math.cos(a) * 7, y + Math.sin(a) * 7], [x - Math.cos(a) * 7, y - Math.sin(a) * 7]]); c.fill(); c.fillStyle = pc(p, "#3a2a1a", "#2a3450"); poly(c, [[x - Math.sin(a) * 44, y + Math.cos(a) * 44], [x + Math.cos(a) * 7, y + Math.sin(a) * 7], [x - Math.cos(a) * 7, y - Math.sin(a) * 7]]); c.fill(); mapText(c, p, "U", x + Math.sin(a) * 66, y - Math.cos(a) * 66, 24); }
  // the measuring line (straight, dashed), drawing in from X to the pondok, end ticks
  if (q > 0.005) { const ex = lerp(lx, hx, q), ey = lerp(ly, hy, q); c.strokeStyle = pc(p, "#c43a2a", "#e05040"); c.lineWidth = 6; c.setLineDash([22, 16]); c.beginPath(); c.moveTo(lx, ly); c.lineTo(ex, ey); c.stroke(); c.setLineDash([]);
    if (DK(p)) glowDot(c, ex, ey, 40, 0.4, "255,90,60"); }
  // X = HILANG (pulses), pondok = DITEMUI (ring pulses after the line arrives)
  { const pl = 1 + 0.08 * Math.sin(t * 4); c.strokeStyle = pc(p, "#c43a2a", "#e05040"); c.lineWidth = 9; c.lineCap = "round"; c.beginPath(); c.moveTo(lx - 22 * pl, ly - 22 * pl); c.lineTo(lx + 22 * pl, ly + 22 * pl); c.moveTo(lx + 22 * pl, ly - 22 * pl); c.lineTo(lx - 22 * pl, ly + 22 * pl); c.stroke(); c.lineCap = "butt"; }
  mapText(c, p, "HILANG", lx, ly + 62, 40, "#c43a2a");
  const arr = sst(FR_EM + 1.4, FR_EM + 1.9, t);
  { c.fillStyle = pc(p, "#5a3a24", "#2a3450"); c.fillRect(hx - 26, hy - 6, 52, 22); c.fillStyle = pc(p, "#8a8a80", "#3a4668"); poly(c, [[hx - 34, hy - 4], [hx, hy - 30], [hx + 34, hy - 4]]); c.fill(); c.strokeStyle = pc(p, "#1a120c", "#46507a"); c.lineWidth = 2; c.strokeRect(hx - 26, hy - 6, 52, 22); }
  if (arr > 0.01) { for (let i = 0; i < 2; i++) { const s = fmod(t * 0.7 + i * 0.5, 1); c.strokeStyle = pc(p, `rgba(196,58,42,${0.7 * (1 - s) * arr})`, `rgba(224,80,64,${0.6 * (1 - s) * arr})`); c.lineWidth = 4; c.beginPath(); c.arc(hx, hy, 40 + 70 * s, 0, TAU); c.stroke(); } c.globalAlpha = arr; mapText(c, p, "DITEMUI", hx - 10, hy - 76, 40, "#1a120c"); c.globalAlpha = 1; }
  mapText(c, p, "KAMPUNG", 230, 1420, 24, "#3a2a1a", "center", 700);
}
// b + c) the ambulance at the kampung road at dusk; the stretcher; he sits up
const RD = { gy: 1300, amb: [640, 1180] as P2 };
function rdScene(k: C2, p: Pal) {
  skyPaint(k, p, "dusk", -80, -80, 1240, 1300);
  ridge(k, -80, 1160, 1300, (x) => 820 - 60 * Math.sin(x * 0.006 + 1) - 6 * hash(Math.floor(x / 10)), HILL(p, 1)); hillRows(k, p, -80, 1160, 1300, (x) => 820 - 60 * Math.sin(x * 0.006 + 1), 8, 0.6, 201, pc(p, "#8a8e74", "#0c1528"));
  for (let i = 0; i < 8; i++) rubberTree(k, p, -40 + i * 150 + 40 * hash(i), 1000, 600 + 80 * hash(i), 14, 2200 + i, { crownR: 50, detail: 0 });
  // a kampung house on stilts (right, behind), coconut palm
  { const x0 = 620, x1 = 1100, fl = 900, wl = 700; k.fillStyle = shade(p, 0.45); k.fillRect(x0, fl, x1 - x0, 1040 - fl); k.strokeStyle = WOOD2(p); k.lineWidth = 10; k.beginPath(); for (let x = x0 + 20; x < x1; x += 110) { k.moveTo(x, fl); k.lineTo(x, 1040); } k.stroke();
    k.fillStyle = WOOD(p); k.fillRect(x0, wl, x1 - x0, fl - wl); if (lit(p)) { k.strokeStyle = "rgba(50,30,14,0.45)"; k.lineWidth = 1; k.beginPath(); for (let x = x0 + 8; x < x1; x += 14) { k.moveTo(x, wl); k.lineTo(x, fl); } k.stroke(); }
    for (const wx of [700, 820, 940]) { k.fillStyle = pc(p, "#3a2a1a", "#05080f"); k.fillRect(wx, 740, 70, 110); }
    k.fillStyle = ZINC(p); poly(k, [[x0 - 50, wl + 20], [x0 + 60, 560], [x1 - 40, 560], [x1 + 60, wl + 20]]); k.fill(); k.fillStyle = RUST(p); k.globalAlpha = 0.4; for (let i = 0; i < 6; i++) k.fillRect(x0 + hash(i * 2.2) * 460, 580 + 100 * hash(i), 10, 40); k.globalAlpha = 1; }
  // the road (asphalt) + verge
  const g = k.createLinearGradient(0, 1040, 0, 2000); g.addColorStop(0, pc(p, "#8a8452", "#0c1526")); g.addColorStop(1, pc(p, "#6a6040", "#060b16")); k.fillStyle = g; k.fillRect(-80, 1040, 1240, 960);
  k.fillStyle = pc(p, "#76746c", "#121a2c"); k.fillRect(-80, 1120, 1240, 220); k.fillStyle = pc(p, "#e8dc90", "#2a3048"); k.fillRect(-80, 1130, 1240, 5); k.fillRect(-80, 1326, 1240, 5);
  k.fillStyle = pc(p, "#f2eee2", "#323a56"); for (let x = -80; x < 1160; x += 160) k.fillRect(x, 1226, 90, 7);
  for (let i = 0; i < 300; i++) { k.fillStyle = pc(p, `rgba(40,38,34,${0.12 + 0.18 * hash(i)})`, "rgba(0,0,0,0.2)"); k.fillRect(-80 + hash(i * 3.1) * 1240, 1120 + hash(i * 1.9) * 220, 2 + 3 * hash(i), 2); }
  for (let i = 0; i < 160; i++) lalang(k, p, -60 + hash(i * 3.7) * 1200, 1340 + Math.pow(hash(i * 2.1), 0.9) * 640, 24 + 50 * hash(i), (hash(i * 5) - 0.5) * 0.6, 11000 + i, GRASS(p, i + 1), 1.6, 6);
  litter(k, p, -60, 1140, 1360, 1980, 140, 2301, 1.2);
}
/** the HOSPITAL sign (generic: blue plate, white H, an arrow) */
function hospitalSign(k: C2, p: Pal) {
  { const x = 70, y = 700; k.strokeStyle = pc(p, "#8a8a84", "#141c2c"); k.lineWidth = 10; k.beginPath(); k.moveTo(x + 40, y + 120); k.lineTo(x + 40, 1130); k.moveTo(x + 280, y + 120); k.lineTo(x + 280, 1130); k.stroke();
    k.fillStyle = pc(p, "#2a5aa8", "#0e1e44"); rr(k, x, y, 330, 120, 10); k.fill(); k.strokeStyle = pc(p, "#f4f0e6", "#46507a"); k.lineWidth = 4; rr(k, x + 8, y + 8, 314, 104, 7); k.stroke();
    k.fillStyle = pc(p, "#f4f0e6", "#46507a"); k.fillRect(x + 22, y + 22, 76, 76); k.fillStyle = pc(p, "#2a5aa8", "#0e1e44"); k.fillRect(x + 38, y + 34, 12, 52); k.fillRect(x + 70, y + 34, 12, 52); k.fillRect(x + 38, y + 54, 44, 12);
    txt(k, "HOSPITAL", x + 212, y + 48, 40, pc(p, "#f4f0e6", "#46507a"), "center", 900); k.fillStyle = pc(p, "#f4f0e6", "#46507a"); poly(k, [[x + 150, y + 84], [x + 260, y + 84], [x + 260, y + 76], [x + 290, y + 92], [x + 260, y + 108], [x + 260, y + 100], [x + 150, y + 100]]); k.fill(); }
}
function rdPole(k: C2, p: Pal) {
  // a utility pole + wires
  k.strokeStyle = pc(p, "#7a7468", "#0a1020"); k.lineWidth = 9; k.beginPath(); k.moveTo(520, 1120); k.lineTo(520, 480); k.moveTo(480, 520); k.lineTo(560, 520); k.stroke();
  k.strokeStyle = pc(p, "rgba(40,36,30,0.6)", "rgba(0,0,0,0.5)"); k.lineWidth = 1.5; k.beginPath(); k.moveTo(-80, 560); k.quadraticCurveTo(220, 600, 520, 524); k.quadraticCurveTo(820, 600, 1160, 540); k.stroke();
}
function stretcher(c: C2, p: Pal, x: number, y: number, L0: number) {
  const dk = pc(p, "#2a2622", "#02040a");
  c.strokeStyle = dk; c.lineWidth = 6; c.beginPath(); c.moveTo(x - L0 * 0.4, y - 110); c.lineTo(x - L0 * 0.3, y - 10); c.moveTo(x + L0 * 0.4, y - 110); c.lineTo(x + L0 * 0.3, y - 10); c.moveTo(x - L0 * 0.4, y - 10); c.lineTo(x + L0 * 0.4, y - 10); c.stroke();
  c.fillStyle = dk; for (const wx of [-0.33, 0.33]) { c.beginPath(); c.arc(x + wx * L0, y - 6, 10, 0, TAU); c.fill(); }
  c.fillStyle = pc(p, "#d8d4c8", "#1a2438"); rr(c, x - L0 / 2, y - 130, L0, 22, 8); c.fill(); c.strokeStyle = dk; c.lineWidth = 3; c.stroke();
}
function drawAmbulance(c: C2, p: Pal, L: LayerFn, t: number, close: boolean) {
  const g0 = gust(t), bc = 1;
  L(0.9); cached(c, p, "h24_rd", -80, -80, 1240, 2080, 0.55, (k) => { rdScene(k, p); rdPole(k, p); });
  if (!close) hospitalSign(c, p);
  sunDisc(c, p, 300, 860, 26, 0.7, "255,170,110");
  for (let i = 0; i < 3; i++) { const q = fmod((t + i * 2.3) / 9, 1); flyer(c, lerp(1220, -140, q), 300 + i * 60, 8 + i, 0.5 + 0.5 * Math.sin(t * 8 + i), pc(p, "#3a3028", "#04060e")); }
  for (let i = 0; i < 3; i++) { const x = 160 + i * 50, y = 545 + 8 * Math.sin(i); c.fillStyle = pc(p, "#3a3028", "#04060e"); c.beginPath(); c.ellipse(x + 2 * Math.sin(t * 2 + i), y, 6, 5, 0, 0, TAU); c.fill(); } // swallows on the wire
  for (let i = 0; i < 5; i++) { const q = fmod(t * 0.07 + i / 5, 1); puff(c, p, 1000 + q * 40, 560 - q * 200, 10 + 30 * q, 0.2 * (1 - q)); } // kitchen smoke
  if (DK(p)) for (const wx of [700, 820, 940]) { c.fillStyle = "rgba(255,196,120,0.6)"; c.fillRect(wx + 6, 750, 58, 90); glowDot(c, wx + 35, 795, 90, 0.35, "255,196,120"); }
  fogBand(c, p, 1060, 70, lit(p) ? 0.2 : 0.28, t, 3, -100, 1180);
  L(1);
  if (!close) {
    // wide: the ambulance on the road, rear doors open; the stretcher with him lying; a Bomba and a villager; neighbours watching
    for (let i = 0; i < 3; i++) penduduk(c, p, 700 + i * 90, 1060, 300 - 10 * i, p.fig, { dir: -1, head: 0.04 + 0.03 * Math.sin(t * 0.6 + i), idle: { t, seed: 30 + i, amount: 0.5 } }, { t, seed: 30 + i, act: "stand" }); // neighbours by the house
    ambulance(c, p, 600, 1330, 0.72, 1, t, bc);
    const sx = 330, sy = 1560; groundShadow(c, p, sx, sy + 4, 240, 16, 0.4); stretcher(c, p, sx, sy, 440);
    yaakub(c, p, sx + 10, sy - 132, YK_W * 0.95, { dir: -1, posture: "lie", head: -0.08, eye: 0.35, breath: (t * TAU) / 3.2, idle: { t, seed: YK_SEED, amount: 0.1 } }, t);
    c.fillStyle = pc(p, "#c8d4dc", "#1a2a44"); rr(c, sx - 80, sy - 168, 260, 40, 14); c.fill(); // blanket
    penyelamat(c, p, 640, 1600, 680, BOMBA(p), { dir: -1, head: 0.14, gripF: "fist", reachF: [sx + 220, sy - 120], idle: { t, seed: 61, amount: 0.4 } }, { t, seed: 61, act: "stand" });
    penduduk(c, p, 120, 1600, 680, p.fig, { dir: 1, head: 0.14, idle: { t, seed: 16, amount: 0.5 } }, { t, seed: 16, act: "stand" });
  } else {
    // medium: he sits up on the stretcher, blanket round his shoulders; the Bomba man crouches beside him; the beacon washes the scene
    const sx = 470, sy = 1640; ambulance(c, p, 980, 1420, 1.1, 1, t, bc);
    groundShadow(c, p, sx, sy + 4, 330, 20, 0.4); stretcher(c, p, sx, sy, 640);
    const up = settle(t, FR_LE, FR_LE + 0.7, 0, 1, 0.04), br = (t * TAU) / 3.4;
    yaakub(c, p, sx - 60, sy - 128, 1080, { dir: 1, posture: "kneesUp", lean: lerp(0.18, 0.06, up), head: lerp(0.26, 0.06, up) + 0.015 * Math.sin(br), eye: lerp(0.5, 0.2, up), breath: br, gripF: "relaxed", gripB: "relaxed", curlF: 0.5, curlB: 0.5, idle: { t, seed: YK_SEED, amount: 0.15 } }, t);
    c.fillStyle = pc(p, "#c8d4dc", "#1a2a44"); rr(c, sx - 240, sy - 164, 200, 36, 12); c.fill(); // folded blanket at the stretcher's foot
    penyelamat(c, p, 840, 1700, 900, BOMBA(p), { dir: -1, posture: "kneel", head: 0.18, lean: 0.08, gripF: "bottle", holdAngF: Math.PI - 0.2, reachF: [sx + 200, sy - 360], idle: { t, seed: 61, amount: 0.3 } }, { t, seed: 61, act: "stand" });
  }
  for (let i = 0; i < 14; i++) lalang(c, p, -40 + i * 84 + 20 * hash(i), 1400 + 80 * hash(i * 3), 60 + 30 * hash(i), 0.14 * Math.sin(t * 1.1 + i) * (0.5 + g0), 11400 + i, GRASS(p, i), 1.8, 6);
  fireflies(c, t, 10, 0, 1080, 1000, 1400, 211, 0.5, 10); gnats(c, p, 420, 700, 50, 7, t); specks(c, p, t, 20, 0, 1080, 900, 1500, 213, 0.3);
  fg(c, p, L, () => { for (let i = 0; i < 3; i++) leafS(c, -70, 1650 + i * 70, 300, -0.2 + i * 0.12 + 0.04 * Math.sin(t * 0.8 + i), 40, p.fig); }, 10);
}
const beacon = (t: number) => Math.pow(pos(Math.sin(t * 8)), 3);
const farLights = (_u: number, t: number): Light[] => {
  if (t < FR_KE) return [spot(540, 900, 1500, 0.62, NOON), spot(MP.hut[0], MP.hut[1], 260, 0.2 * sst(FR_EM + 1.4, FR_EM + 1.9, t), WARM), spot(MP.lost[0], MP.lost[1], 200, 0.14, WARM)];
  const b = beacon(t), b2 = Math.pow(pos(Math.sin(t * 8 + Math.PI)), 3);
  if (t < FR_LE) return [spot(300, 860, 1300, 0.34, DUSK), spot(RD.amb[0] - 60, RD.amb[1] - 160, 500, 0.24 * b, TEAL), spot(RD.amb[0] + 40, RD.amb[1] - 160, 500, 0.22 * b2, [255, 90, 60]), spot(300, 1350, 600, 0.3, DUSK), spot(820, 790, 400, 0.2, WARM)];
  return [spot(300, 860, 1300, 0.3, DUSK), spot(800, 1000, 700, 0.3 * b, TEAL), spot(900, 1000, 700, 0.26 * b2, [255, 90, 60]), cone([-200, 700], [420, 1250], 260, 0.36, DUSK, 0.5), spot(420, 1150, 520, 0.28, WARM)];
};
const farCam = cutsCam([
  { a: FRA - 0.3, z0: 1.06, z1: 1.16, cx0: 540, cy0: 920, cx1: 540, cy1: 860 },
  { a: FR_KE, z0: 1.08, z1: 1.12, cx0: 520, cy0: 1120, cx1: 500, cy1: 1120 },
  { a: FR_LE, z0: 1.14, z1: 1.2, cx0: 520, cy0: 1240, cx1: 510, cy1: 1230 },
], FRB);

// =================================================================================================
// 2. FOOD (25.07-28.5): a) after rain, a bush of young pucuk leaves dripping; his sleeved arm reaches in and plucks a young leaf (by [daun]);
//    b) a rain puddle in the red mud reflecting the sky, his boot print beside it; c) [lopak] his cupped hand scoops the water, drops falling.
// =================================================================================================
const [FOA, FOB] = SHOT_RANGE("food"), FO_DA = snap(CUE("daun")), FO_LO = snap(CUE("lopak")), FO_MI = snap((CUE("daun") + CUE("lopak")) / 2);
const HAND_H = 3000; // hand length = 0.105 * HAND_H
function bushBack(k: C2, p: Pal) {
  const g = k.createLinearGradient(0, -80, 0, 2000); g.addColorStop(0, pc(p, "#6a7448", "#060c18")); g.addColorStop(1, pc(p, "#4a5232", "#04080f")); k.fillStyle = g; k.fillRect(-80, -80, 1240, 2080);
  for (let i = 0; i < 90; i++) crown(k, -80 + hash(i * 1.7) * 1240, -80 + hash(i * 2.3) * 2000, 60 + 70 * hash(i * 3.1), 2400 + i * 5, pc(p, ["#5e6a44", "#687450", "#56603e", "#6e7852"][i & 3], ["#060c18", "#070e1a", "#050a15", "#08101c"][i & 3]), 22);
  for (let i = 0; i < 6; i++) rubberTree(k, p, -40 + i * 220 + 60 * hash(i), 2100, -200, 40 + 20 * hash(i), 2450 + i, { crownR: 120, detail: 0, panel: false });
}
/** a pucuk shoot: a stem with young reddish-bronze leaves at the tip, older green below */
function pucuk(c: C2, p: Pal, x: number, y: number, s: number, a: number, seed: number, sway: number, gone = 0) {
  const ex = x + Math.cos(a + sway) * s, ey = y + Math.sin(a + sway) * s; c.strokeStyle = pc(p, "#6a5a3a", "#070b14"); c.lineWidth = Math.max(1.5, s * 0.025); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo((x + ex) / 2 + 10, (y + ey) / 2, ex, ey); c.stroke();
  for (let i = 0; i < 4; i++) { const q = 0.3 + i * 0.18, bx = lerp(x, ex, q), by = lerp(y, ey, q), sd = i % 2 ? 1 : -1; leafS(c, bx, by, s * 0.4, a + sway + sd * 1.0, s * 0.11, LEAFD(p, seed + i)); }
  if (gone < 1) { c.globalAlpha = 1 - gone; for (let j = 0; j < 3; j++) leafS(c, ex, ey, s * (0.26 - j * 0.04), a + sway + (j - 1) * 0.5, s * 0.07, pc(p, ["#b8703a", "#c48a48", "#a86232"][j], "#141220")); c.globalAlpha = 1; }
  return [ex, ey] as P2;
}

// ---- Yaakub's own hands, drawn close (skin + faded baju sleeve; lit by the LIT pass, never a dark mass) ----
const SKIN = (p: Pal) => pc(p, "#c68e64", "#2c2638"), SKIN2 = (p: Pal) => pc(p, "#a06a46", "#201c2e"), SKIN_OL = (p: Pal) => pc(p, "#5a3624", "#0c0c16");
const NAIL = (p: Pal) => pc(p, "#e8cdb4", "#3a3448");
const BAJU = (p: Pal) => pc(p, "#8e9aa4", "#1a2240"), BAJU2 = (p: Pal) => pc(p, "#6e7a86", "#121830"), BAJU3 = (p: Pal) => pc(p, "#b6bec4", "#242e4a");
type Rot = (q: P2) => P2;
const rotOf = (th: number, sc: number): Rot => (q) => [sc * (q[0] * Math.cos(th) - q[1] * Math.sin(th)), sc * (q[0] * Math.sin(th) + q[1] * Math.cos(th))];
/** a faded long sleeve in local space: cuff at y=0, running down +y */
function sleeve(c: C2, p: Pal, w0: number, w1: number, len: number, seed: number) {
  c.fillStyle = BAJU(p); c.beginPath(); c.moveTo(-w0 / 2, -6); c.lineTo(w0 / 2, -6); c.lineTo(w1 / 2, len); c.lineTo(-w1 / 2, len); c.closePath(); c.fill();
  c.fillStyle = BAJU2(p); c.beginPath(); c.moveTo(w0 * 0.22, -6); c.lineTo(w0 / 2, -6); c.lineTo(w1 / 2, len); c.lineTo(w1 * 0.18, len); c.closePath(); c.fill(); // shade side
  c.fillStyle = BAJU3(p); c.globalAlpha = 0.5; c.beginPath(); c.moveTo(-w0 * 0.42, 40); c.lineTo(-w0 * 0.22, 40); c.lineTo(-w1 * 0.2, len); c.lineTo(-w1 * 0.4, len); c.closePath(); c.fill(); c.globalAlpha = 1; // lit side
  c.strokeStyle = BAJU2(p); c.lineWidth = 3; c.lineCap = "round";
  for (let i = 0; i < 7; i++) { const y = 80 + i * 85 + 24 * hash(seed + i), x = (hash(seed + i * 2.3) - 0.5) * w0 * 0.5; c.beginPath(); c.moveTo(x - 34, y); c.quadraticCurveTo(x, y + 18, x + 44, y - 8); c.stroke(); } // folds
  c.fillStyle = BAJU3(p); rr(c, -w0 / 2 - 5, -12, w0 + 10, 46, 10); c.fill(); // cuff
  c.strokeStyle = BAJU2(p); c.lineWidth = 2; c.setLineDash([6, 6]); c.beginPath(); c.moveTo(-w0 / 2, 28); c.lineTo(w0 / 2, 28); c.stroke(); c.setLineDash([]); // stitching
  c.fillStyle = pc(p, "#ece6d8", "#2c3654"); c.beginPath(); c.arc(w0 * 0.3, 11, 7, 0, TAU); c.fill(); c.strokeStyle = BAJU2(p); c.lineWidth = 1.5; c.stroke(); // button
}
const pl = (c: C2, pts: P2[], w: number) => { c.lineWidth = w; c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]); c.stroke(); };
function creases(c: C2, p: Pal, at: P2, dir: number, n: number, len: number) { c.strokeStyle = SKIN2(p); c.lineWidth = 2; for (let i = 0; i < n; i++) { const o = (i - (n - 1) / 2) * 5, nx = Math.cos(dir), ny = Math.sin(dir); c.beginPath(); c.moveTo(at[0] + nx * o - ny * len, at[1] + ny * o + nx * len); c.quadraticCurveTo(at[0] + nx * (o + 3), at[1] + ny * (o + 3), at[0] + nx * o + ny * len, at[1] + ny * o - nx * len); c.stroke(); } }
function nail(c: C2, p: Pal, a: P2, b: P2, w: number) { const ang = Math.atan2(b[1] - a[1], b[0] - a[0]), m: P2 = [lerp(a[0], b[0], 0.62), lerp(a[1], b[1], 0.62)]; c.fillStyle = NAIL(p); c.beginPath(); c.ellipse(m[0], m[1], w * 0.42, w * 0.3, ang, 0, TAU); c.fill(); c.strokeStyle = SKIN2(p); c.lineWidth = 1.5; c.stroke(); if (lit(p)) { c.fillStyle = "rgba(255,250,240,0.6)"; c.beginPath(); c.ellipse(m[0] - 2, m[1] - 2, w * 0.12, w * 0.08, ang, 0, TAU); c.fill(); } }
/** the PINCH point of pinchHand in local space (back of a right hand, fingers up, thumb on the left) */
const PINCH: P2 = [-84, -306];
function pinchHand(c: C2, p: Pal, open: number) {
  const o = open, P = PINCH;
  const iT: P2 = [P[0] - 6 - 46 * o, P[1] - 6 - 10 * o], tT: P2 = [P[0] + 8 + 12 * o, P[1] + 10 + 34 * o];
  const idx: P2[] = [[-46, -176], [-70 - 8 * o, -246], [lerp(-92, -108, o), lerp(-284, -292, o)], iT];
  const thb: P2[] = [[-50, -70], [-98, -140], [lerp(-102, -106, o), lerp(-226, -204, o)], tT];
  const K: [P2, number][] = [[[-14, -184], 33], [[16, -178], 31], [[44, -164], 27]];
  const curl = (k: P2): P2[] => [k, [k[0] - 4, k[1] - 46], [k[0] - 24, k[1] - 44], [k[0] - 26, k[1] - 26]];
  const palm = () => { c.beginPath(); c.moveTo(-56, 10); c.bezierCurveTo(-64, -50, -82, -112, -62, -178); c.bezierCurveTo(-30, -198, 30, -192, 60, -162); c.bezierCurveTo(68, -110, 64, -50, 58, 10); c.closePath(); };
  c.lineJoin = "round"; c.lineCap = "round";
  for (let pass = 0; pass < 2; pass++) {
    const col = pass ? SKIN(p) : SKIN_OL(p), add = pass ? 0 : 7; c.strokeStyle = col; c.fillStyle = col;
    for (const [k, w] of K) pl(c, curl(k), w + add);
    pl(c, thb, 42 + add); pl(c, idx, 33 + add);
    palm(); if (!pass) { c.lineWidth = 7; c.stroke(); } c.fill();
  }
  // form: shade on the far edge, light across the knuckles
  c.save(); palm(); c.clip(); c.fillStyle = SKIN2(p); c.globalAlpha = 0.55; c.beginPath(); c.ellipse(70, -80, 40, 140, 0, 0, TAU); c.fill(); c.globalAlpha = 1;
  if (lit(p)) { const g = c.createRadialGradient(-10, -150, 4, -10, -150, 90); g.addColorStop(0, "rgba(255,226,196,0.5)"); g.addColorStop(1, "rgba(255,226,196,0)"); c.fillStyle = g; c.fillRect(-90, -240, 180, 180); }
  // veins + age spots (an old man's hand)
  c.strokeStyle = pc(p, "rgba(104,112,150,0.5)", "rgba(70,80,120,0.4)"); c.lineWidth = 4;
  for (const [x0, x1, x2] of [[-24, -34, -40], [8, 2, 0], [34, 36, 30]]) { c.beginPath(); c.moveTo(x0, 12); c.quadraticCurveTo(x1 + 10, -70, x2, -150); c.stroke(); }
  for (let i = 0; i < 8; i++) { c.fillStyle = pc(p, "rgba(122,72,40,0.38)", "rgba(10,10,20,0.3)"); c.beginPath(); c.ellipse(-44 + hash(i * 3.3 + 7) * 92, -20 - hash(i * 1.9 + 3) * 140, 3 + 5 * hash(i), 2 + 4 * hash(i * 2), hash(i) * 3, 0, TAU); c.fill(); }
  c.restore();
  // knuckles + joint wrinkles + finger separations
  for (const [k] of K) { creases(c, p, [k[0], k[1] + 6], -Math.PI / 2, 3, 9); if (lit(p)) { c.fillStyle = "rgba(255,228,200,0.45)"; c.beginPath(); c.ellipse(k[0], k[1] - 4, 10, 6, 0, 0, TAU); c.fill(); } }
  c.strokeStyle = SKIN_OL(p); c.lineWidth = 2.5; for (let i = 0; i < 2; i++) { const a = K[i][0], b = K[i + 1][0]; c.beginPath(); c.moveTo((a[0] + b[0]) / 2 - 6, (a[1] + b[1]) / 2 - 40); c.lineTo((a[0] + b[0]) / 2 - 2, (a[1] + b[1]) / 2 + 2); c.stroke(); }
  creases(c, p, idx[0], Math.atan2(idx[1][1] - idx[0][1], idx[1][0] - idx[0][0]), 2, 10); creases(c, p, idx[1], Math.atan2(idx[2][1] - idx[1][1], idx[2][0] - idx[1][0]), 3, 9); creases(c, p, idx[2], Math.atan2(iT[1] - idx[2][1], iT[0] - idx[2][0]), 2, 8);
  creases(c, p, thb[1], Math.atan2(thb[2][1] - thb[1][1], thb[2][0] - thb[1][0]), 3, 11); creases(c, p, thb[2], Math.atan2(tT[1] - thb[2][1], tT[0] - thb[2][0]), 2, 10);
  nail(c, p, idx[2], iT, 30); nail(c, p, thb[2], tT, 36);
  c.strokeStyle = SKIN2(p); c.lineWidth = 2; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(-46 + i * 6, 2 - i * 7); c.quadraticCurveTo(0, 10 - i * 7, 50 - i * 4, 0 - i * 7); c.stroke(); } // wrist creases
  if (lit(p)) for (let i = 0; i < 4; i++) { c.fillStyle = "rgba(255,255,255,0.75)"; c.beginPath(); c.arc(-30 + hash(i * 5.1) * 70, -40 - hash(i * 2.7) * 120, 2.5, 0, TAU); c.fill(); } // rain beads on the skin
}
/** two cupped palms seen from the front, little fingers together; water (0..1) pooled inside */
function cuppedHands(c: C2, p: Pal, water: number, t: number) {
  for (const sd of [-1, 1]) { c.save(); c.translate(sd * 98, 130); c.rotate(-sd * 0.1); sleeve(c, p, 150, 200, 1100, 3100 + sd); c.restore(); }
  c.lineJoin = "round"; c.lineCap = "round";
  const tips: P2[] = []; for (let i = 0; i < 8; i++) { const x = -158 + i * 45 + (i > 3 ? 1 : 0) * 2; tips.push([x, -92 - 26 * Math.cos((x / 170) * 1.3)]); }
  const bowl = () => { c.beginPath(); c.moveTo(-188, -40); c.bezierCurveTo(-196, 40, -150, 112, -70, 120); c.quadraticCurveTo(0, 104, 70, 120); c.bezierCurveTo(150, 112, 196, 40, 188, -40); c.bezierCurveTo(160, -96, -160, -96, -188, -40); c.closePath(); };
  for (let pass = 0; pass < 2; pass++) {
    const col = pass ? SKIN(p) : SKIN_OL(p), add = pass ? 0 : 7; c.strokeStyle = col; c.fillStyle = col;
    for (const sd of [-1, 1]) { pl(c, [[sd * 96, 150], [sd * 92, 80]], 112 + add); pl(c, [[sd * 156, 40], [sd * 206, -30], [sd * 196, -92]], 40 + add); }
    for (const q of tips) { c.beginPath(); c.arc(q[0], q[1], 22 + add / 2, 0, TAU); c.fill(); }
    bowl(); if (!pass) { c.lineWidth = 7; c.stroke(); } c.fill();
  }
  // hollow of the palms, life lines, the seam where the little fingers meet
  c.fillStyle = SKIN2(p); c.beginPath(); c.ellipse(0, -10, 146, 70, 0, 0, TAU); c.fill();
  c.strokeStyle = SKIN_OL(p); c.globalAlpha = 0.45; c.lineWidth = 2.5;
  for (const sd of [-1, 1]) { c.beginPath(); c.moveTo(sd * 150, -20); c.quadraticCurveTo(sd * 90, 40, sd * 40, 70); c.stroke(); c.beginPath(); c.moveTo(sd * 140, -50); c.quadraticCurveTo(sd * 80, -30, sd * 30, -40); c.stroke(); }
  c.beginPath(); c.moveTo(0, 112); c.lineTo(0, -60); c.stroke();
  for (let i = 0; i < 7; i++) { if (i === 3) continue; const a = tips[i], b = tips[i + 1]; c.beginPath(); c.moveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 12); c.lineTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 22); c.stroke(); }
  c.globalAlpha = 1;
  for (const sd of [-1, 1]) { nail(c, p, [sd * 206, -30], [sd * 196, -96], 32); creases(c, p, [sd * 204, -34], -Math.PI / 2 - sd * 0.15, 3, 10); }
  for (const sd of [-1, 1]) { c.strokeStyle = SKIN2(p); c.lineWidth = 2; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(sd * 46, 130 + i * 8); c.quadraticCurveTo(sd * 96, 140 + i * 8, sd * 146, 128 + i * 8); c.stroke(); } } // wrist creases
  for (let i = 0; i < 6; i++) { c.fillStyle = pc(p, "rgba(122,72,40,0.35)", "rgba(10,10,20,0.3)"); c.beginPath(); c.ellipse((hash(i * 4.1) - 0.5) * 300, 60 + hash(i * 2.2) * 50, 3 + 4 * hash(i), 2 + 3 * hash(i), 0, 0, TAU); c.fill(); }
  // the water: sky reflected, a ring, glints
  if (water > 0.01) {
    c.save(); c.beginPath(); c.ellipse(0, -14, 136, 62, 0, 0, TAU); c.clip(); c.globalAlpha = water;
    const g = c.createLinearGradient(0, -76, 0, 48); g.addColorStop(0, pc(p, "#dfe6ea", "#2c3a5e")); g.addColorStop(1, pc(p, "#9aa8b0", "#1a2440")); c.fillStyle = g; c.fillRect(-140, -80, 280, 130);
    c.fillStyle = pc(p, "rgba(80,96,60,0.5)", "rgba(8,14,26,0.5)"); for (let i = 0; i < 4; i++) { c.beginPath(); c.ellipse(-100 + i * 66, 30, 30, 14, 0, 0, TAU); c.fill(); } // canopy reflected at the rim
    c.strokeStyle = pc(p, "rgba(255,255,255,0.6)", "rgba(160,180,220,0.4)"); c.lineWidth = 2; const q = fmod(t / 1.1, 1); c.globalAlpha = water * (1 - q); c.beginPath(); c.ellipse(10, -14, 20 + q * 110, (20 + q * 110) * 0.45, 0, 0, TAU); c.stroke();
    c.restore(); c.globalAlpha = 1;
    const gl = 0.5 + 0.5 * Math.sin(t * 2.3); c.fillStyle = pc(p, `rgba(255,255,252,${0.85 * water})`, `rgba(180,200,240,${0.5 * water})`); c.beginPath(); c.ellipse(-50, -40, 34, 7, -0.1, 0, TAU); c.fill(); c.beginPath(); c.arc(40, -30, 4 + 2 * gl, 0, TAU); c.fill();
    glowDot(c, -50, -40, 40, DK(p) ? 0.1 : 0.3 * water, "255,255,250");
    c.strokeStyle = pc(p, `rgba(255,255,255,${0.7 * water})`, `rgba(150,170,210,${0.4 * water})`); c.lineWidth = 2; c.beginPath(); c.ellipse(0, -14, 136, 62, 0, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); // meniscus
  }
}
function drawBush(c: C2, p: Pal, L: LayerFn, t: number) {
  const g0 = gust(t), u = clamp((t - FOA) / (FO_DA - FOA));
  L(0.6); cached(c, p, "h24_bush_back", -80, -80, 1240, 2080, 0.4, (k) => bushBack(k, p));
  fogBand(c, p, 700, 120, lit(p) ? 0.22 : 0.3, t, 3, -100, 1180);
  for (let i = 0; i < 18; i++) { const q = fmod(t / (1.2 + hash(i)) + hash(i * 3), 1); c.fillStyle = pc(p, "rgba(240,244,250,0.7)", "rgba(140,160,200,0.5)"); c.beginPath(); c.ellipse(80 + hash(i * 2.7) * 920, lerp(300, 1800, q), 2, 4, 0, 0, TAU); c.fill(); } // drips after the rain
  L(1);
  // the bush: many shoots; the target shoot at T
  const T: P2 = [660, 900];
  for (let i = 0; i < 26; i++) { const x = 200 + hash(i * 3.1) * 760, y = 1100 + hash(i * 1.9) * 700; pucuk(c, p, x, y, 220 + 120 * hash(i), -Math.PI / 2 + (hash(i * 5) - 0.5) * 1.6, 2500 + i, 0.05 * Math.sin(t * 1.1 + i) * (0.5 + g0)); }
  for (let i = 0; i < 8; i++) { const x = 300 + hash(i * 7.1) * 600, y = 700 + hash(i * 3.3) * 500; c.fillStyle = pc(p, "rgba(255,255,250,0.7)", "rgba(160,180,220,0.5)"); const gl = Math.pow(pos(Math.sin(t * 1.3 + i * 2)), 6); c.beginPath(); c.arc(x, y, 3 + 3 * gl, 0, TAU); c.fill(); } // water beads glinting on leaves
  // his own right hand (from the bottom-right): reach, open pinch, close on the pale young shoot, pull (the stem bends), it snaps, he draws back
  const d = FO_DA - FOA, at = (q: number) => FOA + d * q;
  const reach = settle(t, at(0.04), at(0.45), 0, 1, 0.03), open = 1 - sst(at(0.42), at(0.55), t), pull = sst(at(0.55), at(0.74), t), snapT = at(0.74), back = sst(snapT, FO_DA, t), held = t >= snapT;
  const B: P2 = [430, 1170], R: P2 = [470, 762], th = -0.22 + 0.06 * pull - 0.05 * back, S = 1.15, rot = rotOf(th, S), fd: P2 = [-Math.sin(th), Math.cos(th)];
  const off = lerp(900, 0, reach) + 70 * pull + 160 * back, pr = rot(PINCH), wr: P2 = [R[0] - pr[0] + fd[0] * off, R[1] - pr[1] + fd[1] * off], pin: P2 = [wr[0] + pr[0], wr[1] + pr[1]];
  // the shoot: tip follows the fingers while held, springs back (damped) after it snaps
  const rest: P2 = [R[0] + 6 * Math.sin(t * 1.2), R[1]], pullAtSnap: P2 = [fd[0] * 70, fd[1] * 70], ts = t - snapT;
  const tip: P2 = !held ? (open < 0.4 ? [lerp(rest[0], pin[0], 1 - open / 0.4), lerp(rest[1], pin[1], 1 - open / 0.4)] : rest) : [rest[0] + pullAtSnap[0] * Math.exp(-ts * 5) * Math.cos(ts * 16), rest[1] + pullAtSnap[1] * Math.exp(-ts * 5) * Math.cos(ts * 16)];
  { const cx = B[0] + (R[0] - B[0]) * 0.55, cy = B[1] + (R[1] - B[1]) * 0.55; c.strokeStyle = pc(p, "#6e7a3e", "#070b14"); c.lineWidth = 7; c.lineCap = "round"; c.beginPath(); c.moveTo(B[0], B[1]); c.quadraticCurveTo(cx, cy, tip[0], tip[1]); c.stroke();
    for (let i = 0; i < 5; i++) { const q = 0.25 + i * 0.13, mx = (1 - q) * (1 - q) * B[0] + 2 * q * (1 - q) * cx + q * q * tip[0], my = (1 - q) * (1 - q) * B[1] + 2 * q * (1 - q) * cy + q * q * tip[1], tg = Math.atan2(tip[1] - B[1], tip[0] - B[0]); leafS(c, mx, my, 150 - i * 14, tg + (i % 2 ? 1 : -1) * 1.0, 36, LEAFD(p, 2700 + i)); }
    if (!held) { const tg = Math.atan2(tip[1] - B[1], tip[0] - B[0]); for (let j = 0; j < 3; j++) leafS(c, tip[0], tip[1], 96 - j * 14, tg + (j - 1) * 0.45, 26, pc(p, ["#bcd88a", "#a8cc72", "#cce49a"][j], "#141c20")); }
    else { c.strokeStyle = pc(p, "#9ab86a", "#0c1218"); c.lineWidth = 3; c.beginPath(); c.moveTo(tip[0], tip[1]); c.lineTo(tip[0] - 6, tip[1] - 8); c.stroke(); } } // the broken end
  c.save(); c.translate(wr[0], wr[1]); c.rotate(th); c.scale(S, S); sleeve(c, p, 132, 190, 1300, 3000); pinchHand(c, p, open); c.restore();
  if (held) { const ang = th - Math.PI / 2 - 0.5; c.strokeStyle = pc(p, "#8aa85a", "#0c1218"); c.lineWidth = 4; c.beginPath(); c.moveTo(pin[0], pin[1]); c.lineTo(pin[0] + Math.cos(ang) * 24, pin[1] + Math.sin(ang) * 24); c.stroke(); for (let j = 0; j < 3; j++) leafS(c, pin[0] + Math.cos(ang) * 20, pin[1] + Math.sin(ang) * 20, 92 - j * 14, ang + (j - 1) * 0.45, 26, pc(p, ["#bcd88a", "#a8cc72", "#cce49a"][j], "#141c20")); } // the shoot in his fingers
  for (let i = 0; i < 2; i++) { const a = t * 0.8 + i * 2.7; butterfly(c, p, 300 + 160 * Math.sin(a * 0.7 + i), 520 + 60 * Math.sin(a * 1.3 + i), 10, t, i); }
  gnats(c, p, 820, 600, 50, 7, t); specks(c, p, t, 24, 0, 1080, 300, 1500, 251, 0.3);
  web(c, p, 150, 1560, 70, t, 0.7, 1);
  fg(c, p, L, () => { for (let i = 0; i < 3; i++) leafS(c, 1150, 200 + i * 80, 320, Math.PI + 0.2 + i * 0.15 + 0.04 * Math.sin(t * 0.8 + i), 44, p.fig); }, 12);
}
function mudGround(k: C2, p: Pal) {
  const g = k.createLinearGradient(0, -80, 0, 2000); g.addColorStop(0, pc(p, "#9a5236", "#0e0a14")); g.addColorStop(1, pc(p, "#7a4228", "#08060e")); k.fillStyle = g; k.fillRect(-80, -80, 1240, 2080);
  for (let i = 0; i < 500; i++) { k.fillStyle = SOILR(p, i); k.beginPath(); k.ellipse(-60 + hash(i * 1.3) * 1200, -60 + hash(i * 2.9) * 2000, 4 + 14 * hash(i), 2 + 6 * hash(i * 3), hash(i) * 3, 0, TAU); k.fill(); }
  litter(k, p, -60, 1140, -60, 1980, 120, 2701, 2.2);
  for (let i = 0; i < 40; i++) lalang(k, p, -60 + hash(i * 3.7) * 1200, -60 + hash(i * 1.1) * 2000, 60 + 60 * hash(i), (hash(i * 5) - 0.5) * 0.7, 12000 + i, GRASS(p, i), 2.2, 6);
  slipperPrint(k, p, 820, 1500, 300, -1.2, 0.9, 0.5); slipperPrint(k, p, 650, 1720, 300, -1.3, 0.8, 0.5); // his boot/slipper prints beside the puddle
}
function drawPuddle(c: C2, p: Pal, L: LayerFn, t: number, scoop: number) {
  const g0 = gust(t);
  L(1); cached(c, p, "h24_mud", -80, -80, 1240, 2080, 0.45, (k) => mudGround(k, p));
  // the puddle: sky + the canopy reflected (upside-down crowns), a floating leaf, ripples
  const px = 520, py = 980, rx = 400, ry = 250;
  c.fillStyle = MUD(p, 0.5); c.beginPath(); c.ellipse(px, py + 14, rx * 1.05, ry * 1.08, 0, 0, TAU); c.fill();
  const sg = c.createLinearGradient(0, py - ry, 0, py + ry); sg.addColorStop(0, pc(p, "#8a949c", "#141e3a")); sg.addColorStop(1, pc(p, "#c4bca8", "#262e4c")); c.fillStyle = sg; blob(c, px, py, rx, ry, 7); c.fill();
  c.save(); blob(c, px, py, rx, ry, 7); c.clip();
  for (let i = 0; i < 10; i++) { const x = px - rx + hash(i * 3.1) * rx * 2, y = py + ry - 40 * hash(i), wob = 4 * Math.sin(t * 1.3 + i); crown(c, x + wob, y, 60 + 40 * hash(i), 2800 + i, pc(p, "rgba(70,84,50,0.8)", "rgba(6,12,24,0.8)"), 14); }
  for (let i = 0; i < 4; i++) { const x = px - rx * 0.8 + i * rx * 0.5; c.strokeStyle = pc(p, "rgba(140,130,110,0.7)", "rgba(10,16,30,0.7)"); c.lineWidth = 14; c.beginPath(); c.moveTo(x, py + ry); c.lineTo(x + 10 * Math.sin(t + i), py - ry * 0.3); c.stroke(); } // rubber trunks reflected
  glowDot(c, px + 120, py - 80, 160, DK(p) ? 0.16 : 0.18, "255,246,226");
  c.strokeStyle = pc(p, "rgba(255,255,250,0.55)", "rgba(150,170,210,0.45)"); c.lineWidth = 2;
  for (let i = 0; i < 5; i++) { const q = fmod(t / (1.4 + 0.3 * hash(i)) + hash(i * 2), 1), x = px + (hash(i * 3.3) - 0.5) * rx * 1.2, y = py + (hash(i * 5.1) - 0.5) * ry; c.globalAlpha = 1 - q; c.beginPath(); c.ellipse(x, y, 8 + q * 120, (8 + q * 120) * 0.6, 0, 0, TAU); c.stroke(); }
  c.globalAlpha = 1;
  if (scoop > 0) { const q = clamp(scoop); c.globalAlpha = 1 - q; c.lineWidth = 3; for (let r = 0; r < 3; r++) { c.beginPath(); c.ellipse(560, 960, 40 + q * 300 + r * 40, (40 + q * 300 + r * 40) * 0.6, 0, 0, TAU); c.stroke(); } c.globalAlpha = 1; }
  c.restore();
  c.strokeStyle = pc(p, "rgba(250,240,220,0.5)", "rgba(90,110,150,0.4)"); c.lineWidth = 3; blob(c, px, py, rx * 1.01, ry * 1.01, 7); c.stroke(); // wet rim
  { const lx = px - 120 + 20 * Math.sin(t * 0.4), ly = py + 40 + 10 * Math.sin(t * 0.5); c.save(); c.translate(lx, ly); c.rotate(0.5 + 0.1 * Math.sin(t * 0.3)); leafS(c, -50, 0, 100, 0, 24, LITR(p, 1)); c.restore(); } // a floating leaf
  frog(c, p, 920, 1220, 2.2, t, 0.6);
  for (let i = 0; i < 2; i++) { const q = fmod(t / 5 + i * 0.5, 1); dragonfly(c, p, lerp(-100, 1180, q), 560 + 80 * Math.sin(q * 9 + i), 26, t); }
  antLine(c, 80, 1700, 400, 1500, 12, t, pc(p, "#2a1810", "#03040a"), 0.05);
  for (let i = 0; i < 6; i++) { const q = fmod(t / 0.9 + i / 6, 1); c.fillStyle = pc(p, "rgba(240,244,250,0.8)", "rgba(140,160,200,0.5)"); c.beginPath(); c.ellipse(200 + i * 140, lerp(-40, 900, q * q), 2.5, 6, 0, 0, TAU); c.fill(); } // drops from leaves above
  for (let i = 0; i < 10; i++) lalang(c, p, -40 + i * 120, 1880 + 60 * hash(i), 180 + 60 * hash(i), 0.1 * Math.sin(t * 0.8 + i) * (0.5 + g0), 12200 + i, pc(p, "#5e5c30", "#03060c"), 3, 7);
  fg(c, p, L, () => { for (let i = 0; i < 3; i++) leafS(c, -70, 140 + i * 70, 320, 0.2 - i * 0.12 + 0.04 * Math.sin(t * 0.8 + i), 44, p.fig); }, 12);
}
function drawScoop(c: C2, p: Pal, L: LayerFn, t: number) {
  const dip = settle(t, FO_LO - 0.1, FO_LO + 0.35, 0, 1, 0.03), lift = sst(FO_LO + 0.35, FOB - 0.05, t);
  drawPuddle(c, p, L, t, sst(FO_LO + 0.2, FO_LO + 0.9, t));
  L(1);
  // both his hands, cupped, come up from below, dip into the puddle, lift with water spilling and dripping
  const wet = sst(FO_LO + 0.25, FO_LO + 0.5, t), y = lerp(1300, 1000, dip) - 230 * lift, x = 540, S = 1.2;
  c.save(); c.translate(x, y); c.scale(S, S); cuppedHands(c, p, wet, t); c.restore();
  if (wet > 0.02) {
    const src: P2[] = [[0, 112], [-120, 116], [126, 112], [-200, -10], [204, -6], [-60, 120], [70, 120]];
    for (let i = 0; i < 12; i++) { const s0 = src[i % src.length], q = fmod(t / (0.5 + 0.2 * hash(i)) + hash(i * 3.7), 1), dx = x + s0[0] * S + (hash(i * 1.3) - 0.5) * 10, dy = y + s0[1] * S + q * q * 520;
      c.globalAlpha = wet * (1 - q * 0.8); c.fillStyle = pc(p, "rgba(226,234,240,0.9)", "rgba(140,160,200,0.6)"); c.beginPath(); c.ellipse(dx, dy, 4, 9, 0, 0, TAU); c.fill();
      c.fillStyle = pc(p, "rgba(255,255,255,1)", "rgba(200,215,245,0.7)"); c.beginPath(); c.arc(dx - 1.5, dy - 3, 1.8, 0, TAU); c.fill(); }
    c.globalAlpha = wet * (0.4 + 0.3 * lift); c.strokeStyle = pc(p, "rgba(230,238,244,0.8)", "rgba(140,160,200,0.5)"); c.lineWidth = 3; c.beginPath(); c.moveTo(x, y + 112 * S); c.quadraticCurveTo(x + 4, y + 112 * S + 80, x + 2, y + 112 * S + 200 * (0.3 + lift)); c.stroke(); c.globalAlpha = 1; // thin stream from the seam
  }
}
const foodLights = (_u: number, t: number): Light[] => {
  if (t < FO_DA) return [spot(700, 400, 1400, 0.46, NOON), cone([1200, -100], [620, 1000], 220, 0.36, NOON, 0.5), spot(640, 900, 500, 0.3, NOON), spot(300, 1300, 700, 0.2, NOON)];
  return [spot(600, 900, 1300, 0.5, NOON), spot(640, 880, 520, 0.34, NOON), cone([1200, -200], [500, 1000], 260, 0.3, NOON, 0.4), spot(300, 1500, 700, 0.2, NOON)];
};
const foodCam = cutsCam([
  { a: FOA - 0.3, z0: 1.1, z1: 1.18, cx0: 540, cy0: 960, cx1: 520, cy1: 940 },
  { a: FO_MI, z0: 1.08, z1: 1.14, cx0: 540, cy0: 1000, cx1: 540, cy1: 990 },
  { a: FO_LO, z0: 1.16, z1: 1.2, cx0: 480, cy0: 920, cx1: 470, cy1: 910 },
], FOB);
const drawFood = (c: C2, p: Pal, _u: number, t: number, L: LayerFn) => { if (t < FO_DA) drawBush(c, p, L, t); else if (t < FO_LO) drawPuddle(c, p, L, t, 0); else drawScoop(c, p, L, t); };

// =================================================================================================
// 3. DHIKR (28.5-33.82): calm and reverent. In the pondok at night going to dawn: he sits cross-legged on the mat, eyes closed, lips moving
//    softly, a tasbih moving bead by bead in his hand; soft warm light on him; the rain outside slows and stops; [berselawat] the first dawn
//    light reaches him. No shadows creeping, nothing eerie.
// =================================================================================================
const [DA, DB] = SHOT_RANGE("dhikr"), D_ZI = CUE("berzikir"), D_SE = CUE("berselawat");
const DK_H = 1000, DK_X = 400;
const rainAmt = (t: number) => 1 - sst(DA + 1.2, D_ZI + 0.3, t);
const dawnK = (t: number) => sst(D_ZI - 0.6, D_SE + 0.9, t);
const lips = (t: number) => 0.06 + 0.07 * Math.pow(pos(Math.sin(t * 5.3)), 2) + 0.04 * pos(Math.sin(t * 8.9 + 1));
function tasbih(c: C2, p: Pal, x: number, y: number, s: number, t: number) {
  // a loop of 33 wooden beads hanging from the fingers; one bead passes the thumb every beat (eased step), the loop advances bead by bead
  const n = 33, beat = 0.85, k = Math.floor((t - DA) / beat), f = settle(t, DA + k * beat, DA + k * beat + 0.3, 0, 1, 0.1), off = k + f;
  const pt = (i: number): P2 => { const a = ((i + off) / n) * TAU; return [x + Math.sin(a) * s * 0.42, y + s * 0.55 - Math.cos(a) * s * 0.55]; };
  c.strokeStyle = pc(p, "rgba(60,40,24,0.7)", "rgba(10,14,26,0.8)"); c.lineWidth = 1.2; c.beginPath(); for (let i = 0; i <= n; i++) { const q = pt(i); i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); } c.stroke();
  for (let i = 0; i < n; i++) { const q = pt(i); c.fillStyle = pc(p, "#8a5a32", "#1a1a2a"); c.beginPath(); c.arc(q[0], q[1], s * 0.045, 0, TAU); c.fill(); c.fillStyle = pc(p, "rgba(255,230,190,0.5)", "rgba(120,130,170,0.4)"); c.beginPath(); c.arc(q[0] - s * 0.015, q[1] - s * 0.015, s * 0.015, 0, TAU); c.fill(); }
  const bt = pt(-off + n / 2 + off); c.strokeStyle = pc(p, "#8a5a32", "#1a1a2a"); c.lineWidth = 2; c.beginPath(); c.moveTo(bt[0], bt[1]); c.lineTo(bt[0] + 2, bt[1] + s * 0.16); c.stroke(); c.fillStyle = pc(p, "#8a5a32", "#1a1a2a"); c.beginPath(); c.arc(bt[0] + 2, bt[1] + s * 0.18, s * 0.05, 0, TAU); c.fill(); // tassel bead
}
function drawDhikr(c: C2, p: Pal, _u: number, t: number, L: LayerFn) {
  const r = rainAmt(t), dk = dawnK(t), br = (t * TAU) / 4.4;
  A.drawPondokBack(c, p, L, t, { tod: "night", tod2: "dawn", mix: dk, rain: r });
  if (dk > 0.01) sunDisc(c, p, 120, 870, 26, dk * 0.8, "255,200,150");
  L(1);
  fireflies(c, t, 10, 80, 1000, 600, 860, 301, 0.6 * (1 - dk), 10);
  const J = yaakub(c, p, DK_X, A.PD.FL - 6, DK_H, { dir: 1, posture: "cross", lean: 0.05, head: 0.2 + 0.006 * Math.sin(br), eye: 1, jaw: lips(t), breath: br,
    gripB: "relaxed", curlB: 0.55, reachB: [DK_X + 0.16 * DK_H, A.PD.FL - 0.2 * DK_H], gripF: "open", curlF: 0.45, reachF: [DK_X + 0.26 * DK_H, A.PD.FL - 0.14 * DK_H], idle: { t, seed: YK_SEED, amount: 0.04 } }, t);
  const ha = handAnchor(J, "B"); tasbih(c, p, ha.x + 6, ha.y + 6, 140, t);
  // a mug of rainwater beside him, his folded towel
  { const x = DK_X + 330, y = A.PD.FL - 8; c.fillStyle = pc(p, "#d8d4c8", "#1a2438"); rr(c, x - 22, y - 44, 44, 44, 6); c.fill(); c.strokeStyle = c.fillStyle as string; c.lineWidth = 6; c.beginPath(); c.arc(x + 26, y - 24, 12, -1.2, 1.2); c.stroke(); c.fillStyle = pc(p, "#8a6a4a", "#0c1020"); rr(c, x + 70, y - 22, 90, 22, 8); c.fill(); }
  specks(c, p, t, 26, 200, 900, 500, 1100, 303, 0.3 * (0.4 + dk));
  A.drawPondokFront(c, p, L, t, { tod: dk > 0.5 ? "dawn" : "night", rain: r, lampSway: 0.5 });
}
const dhikrLights = (_u: number, t: number): Light[] => {
  const dk = dawnK(t), se = sst(D_SE - 0.15, D_SE + 1.0, t);
  return [spot(600, 600, 1300, 0.16 + 0.2 * dk, mixRGB(MOON, DAWN, dk)), spot(DK_X + 40, A.PD.FL - 380, 460, 0.32, WARM), spot(DK_X + 60, A.PD.FL - 200, 300, 0.14, WARM),
    cone([-260, 760], [DK_X + 60, A.PD.FL - 420], 210, 0.52 * se, SUNRISE, 0.55), spot(140, 860, 600, 0.3 * dk, SUNRISE), spot(540, 1600, 900, 0.08 + 0.1 * dk, DAWN)];
};
const mixRGB = A.mixRGB;
const dhikrCam = (_u: number, t: number): Cam => ({ z: lerp(1.22, 1.34, sst(DA - 0.3, DB, t)), cx: lerp(470, 450, sst(DA, DB, t)), cy: lerp(820, 800, sst(DA, DB, t)), rot: 0 });

// =================================================================================================
// 4. STRENGTH (33.82-36.72): dawn over the dusun hills: mist lifting, birds, the pondok small on the hill; [kekuatannya] the sun clears the
//    ridge and the light rises.
// =================================================================================================
const [STA, STB] = SHOT_RANGE("strength"), ST_KE = CUE("kekuatannya");
const stT = (t: number) => t - ST_KE + 1.2; // the vista's own dawn clock: the sun is ~40 % up at [kekuatannya]
function drawStrength(c: C2, p: Pal, _u: number, t: number, L: LayerFn) { A.drawVista(c, p, L, stT(t), { tod: "dawn", trunk: false, mistK: 1.2, fire: 0.15 }); }
const strengthLights = (_u: number, t: number): Light[] => A.vistaLights(stT(t), "dawn", 0, 0.8 + 0.3 * sst(ST_KE - 0.3, ST_KE + 1.2, t));
const strengthCam = (_u: number, t: number): Cam => ({ z: lerp(1.45, 1.6, sst(STA - 0.2, STB, t)), cx: lerp(620, 660, sst(STA, STB, t)), cy: lerp(880, 860, sst(STA, STB, t)), rot: 0 });

// =================================================================================================
// 5. QUESTION (36.72-40.31): back to the hook (scenesA): from the pondok on the far hill a slow pull-back with the heartbeat to the near trunk
//    with the seven scratches; it ENDS EXACTLY on hook frame 0 (LOOP): the last question frame (QEND) draws the hook clock t = 0.
// =================================================================================================
const [QA, QB] = SHOT_RANGE("question");
const QEND = Math.floor(QB * 30 - 1e-6) / 30; // the time of the last frame inside the question shot
const qt = (t: number) => t - QEND;
const qz = (t: number) => sst(QA - 0.2, QEND, t);
function drawQuestion(c: C2, p: Pal, _u: number, t: number, L: LayerFn) { A.drawDusunHook(c, p, L, qt(t)); }
const questionLights = (_u: number, t: number): Light[] => { const hp = heartPulse(t) * (1 - qz(t)); return A.hookLights(qt(t)).map((l) => (l.k === "spot" && l.i > 0.3 ? { ...l, i: l.i + 0.05 * hp } : l)); };
const questionCam = (_u: number, t: number): Cam => {
  const e = A.HOOK_CAM0, q = qz(t), z = lerp(1.34, e.z, q);
  return { z: z + 0.01 * heartPulse(t) * (1 - q), cx: lerp(660, e.cx, q), cy: lerp(850, e.cy, q), rot: 0 };
};

// ================================================================= assembly
const [ENA, ENB] = SHOT_RANGE("end");
void W; void H; void AFTER; void GOLD; void poly; void FERN; void fernClump; void fallLeaf; void banana; void RBARK; void LEAFR; void LATEX; void rain; void puddle; void ZINC; void WOOD; void WOOD2; void RUST; void groundShadow; void spot; void cone;
const RAW: Shot[] = [
  { name: "far", a: FRA, b: FRB, draw: (c, p, _u, t, L) => (t < FR_KE ? drawMap(c, p, L, t) : drawAmbulance(c, p, L, t, t >= FR_LE)), lights: farLights, dust: 0.3, amb: (_u, t) => (t < FR_KE ? 0.4 : 0.22), cam: farCam },
  { name: "food", a: FOA, b: FOB, draw: drawFood, lights: foodLights, dust: 0.35, amb: () => 0.34, cam: foodCam },
  { name: "dhikr", a: DA, b: DB, draw: drawDhikr, lights: dhikrLights, dust: 0.35, amb: (_u, t) => 0.16 + 0.1 * dawnK(t), cam: dhikrCam },
  { name: "strength", a: STA, b: STB, draw: drawStrength, lights: strengthLights, dust: 0.45, amb: (_u, t) => 0.26 + 0.06 * sst(ST_KE - 0.3, ST_KE + 1.2, t), cam: strengthCam },
  { name: "question", a: QA, b: QB, draw: drawQuestion, lights: questionLights, dust: 0.45, amb: (_u, t) => A.hookAmb(qt(t)), cam: questionCam },
  { name: "end", a: ENA, b: ENB, draw: (c) => { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = "#000"; c.fillRect(0, 0, W, H); c.restore(); }, lights: () => [], amb: () => 0, cam: () => ({ z: 1.04, cx: 540, cy: 960, rot: 0 }) },
];
const NAMES = new Set(RAW.map((s) => s.name));
/** hard cuts: who->lost (A), found->far, far->food, dhikr->strength, question->end (timeline dissolves sit at who, search, found, dhikr, question) */
export const SHOTS_B: Shot[] = chain([...A.RAW_A, ...RAW], ["lost", "far", "food", "strength", "end"]).filter((s) => NAMES.has(s.name));
