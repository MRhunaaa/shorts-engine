// Horror22 "Wanita Cantik" (Tinta Suluh 19, SIAPA YANG BAWA? EP 7), shots B: road, police, follow, nobody, question, end. QUALITY v2 + analytics.
// TRUE REPORTS (RTM x2, TV Sarawak, Borneo Post, Utusan Sarawak, DayakDaily, Dec 2025): he was found in a roadside hut by the main road, not
// far from where he vanished. The Limbang district police chief said Renggi CLAIMED (mendakwa) a "beautiful woman" accompanied him while he
// was cutting durian trees and that he followed her deep into the forest. His own claim -> "katanya" amber grade on police b + follow.
// The route he took is NOT known: the map draws it dashed with a "?" (only the two end points are reported).
// NEVER DRAWN: no woman, no figure, no silhouette, no long hair, no dress, no face, no hand, no reflection. ABSENCE ONLY: his glance and turn,
// flowers settling onto the trail, ferns ahead of him parting and springing back as if someone just walked through, the empty trail.
// The police chief is a generic uniform (horror7 polis: plain diamond badge, no real insignia, no text), side view, medium, no face close-up.
// Every time comes from timeline.json via types.ts (CUE / SHOT_RANGE / walk ranges / heartPulse). In-shot hard cuts land on half frames
// (snap()); the frame straddling a hard shot boundary (found->road, road->police, follow->nobody, question->end) is drawn by the earlier
// shot (A.chain over A+B). The question shot reuses scenesA's loop helper and ends EXACTLY on hook frame 0.
import { C2, Pal } from "../horror1/paint";
import { Shot, Light, Cam, RGB, SHOT_RANGE, CUE, W, H, NOON, WARM, DUSK, SUNRISE, move, settle, heartPulse, cricketsOn, mist } from "./types";
import { lit, fg, fogBand, hash, clamp, lerp, gust } from "./kit";
import { kawan } from "./cast";
import { polis } from "../horror7/cast";
import * as A from "./scenesA";
import type { LayerFn, P2 } from "./scenesA";

const { TAU, pc, DK, sst, pos, fmod, gs, snap, spot, cone, poly, rr, txt, cached, cachedBlur, glowDot, puff, specks, leafS, lalang, fern, fernClump, crown, moth, fireflies, flyer, frog, cricket, web, antLine, cicada, fallLeaf, fallingFlower, litter,
  groundShadow, INKL, shade, hi, GRASS, FERN, LEAFD, durianFlower, durianFruit, parangHeld, trunk, liana, palmFrond, bigLeaf, renggi, renggiWalk, walkPh, amber, OR, orH, cutEdge, RENGGI_SEED, R_STRIDE, AFTER } = A;
const TUBE: RGB = [228, 240, 255];

// =================================================================================================
// 1. ROAD (22.17-26.77): top-down woodcut map: the kampung, the durian orchard at the forest edge (X = where he vanished), the forest, the main
//    road with the hut (PONDOK). His route is unknown: a dashed line with "?" wanders through the forest out to the road. [hilang] a short
//    straight line between the two points: "TIDAK JAUH".
// =================================================================================================
const [RA, RB] = SHOT_RANGE("road"), R_HI = CUE("hilang");
const MP = { lost: [330, 905] as P2, hut: [650, 1046] as P2 };
const ROUTE: P2[] = [[330, 905], [370, 760], [470, 620], [610, 560], [740, 600], [800, 720], [770, 860], [700, 960], [650, 1046]];
const routeAt = (q: number): P2 => { const n = ROUTE.length - 1, f = clamp(q) * n, i = Math.min(n - 1, Math.floor(f)), k = f - i, a = ROUTE[Math.max(0, i - 1)], b = ROUTE[i], c = ROUTE[i + 1], d = ROUTE[Math.min(n, i + 2)];
  const cr = (p0: number, p1: number, p2: number, p3: number) => 0.5 * (2 * p1 + (-p0 + p2) * k + (2 * p0 - 5 * p1 + 4 * p2 - p3) * k * k + (-p0 + 3 * p1 - 3 * p2 + p3) * k * k * k); return [cr(a[0], b[0], c[0], d[0]), cr(a[1], b[1], c[1], d[1])]; };
function mapText(c: C2, p: Pal, s: string, x: number, y: number, px: number, col?: string, al: CanvasTextAlign = "center", wt = 800) {
  c.font = `${wt} ${Math.round(px)}px "DejaVu Sans", Arial, sans-serif`; c.textAlign = al; c.textBaseline = "middle";
  c.lineWidth = px * 0.22; c.strokeStyle = pc(p, "rgba(242,234,214,0.95)", "rgba(2,4,10,0.9)"); c.lineJoin = "round"; c.strokeText(s, x, y);
  c.fillStyle = lit(p) ? (col ?? "#1a120c") : "#05070d"; c.fillText(s, x, y);
}
function mapPaper(k: C2, p: Pal) {
  k.fillStyle = pc(p, "#e8dcc0", "#0c1424"); k.fillRect(-300, -300, 1680, 2520);
  for (let i = 0; i < 900; i++) { k.fillStyle = pc(p, `rgba(120,90,50,${0.05 + 0.08 * hash(i)})`, `rgba(40,56,90,${0.08 * hash(i)})`); k.fillRect(-300 + hash(i * 1.3) * 1680, -300 + hash(i * 2.7) * 2520, 2 + 3 * hash(i * 5), 2); }
  // the forest: a tinted mass with tree symbols, contour lines (hills)
  k.fillStyle = pc(p, "rgba(110,140,80,0.28)", "rgba(20,44,50,0.4)"); k.beginPath(); k.moveTo(-300, 980); k.bezierCurveTo(100, 960, 220, 820, 420, 880); k.bezierCurveTo(560, 920, 600, 1000, 1380, 990); k.lineTo(1380, 200); k.lineTo(-300, 200); k.closePath(); k.fill();
  k.strokeStyle = pc(p, "rgba(120,84,40,0.3)", "rgba(70,90,130,0.28)"); k.lineWidth = 1.5;
  for (const [cx, cy, n] of [[600, 640, 7], [180, 520, 5], [980, 760, 5]] as [number, number, number][]) for (let j = 1; j <= n; j++) { k.beginPath(); for (let i = 0; i <= 40; i++) { const a = (i / 40) * TAU, r = j * 30 * (1 + 0.2 * Math.sin(a * 3 + cx) + 0.1 * Math.sin(a * 5 + cy)); k.lineTo(cx + Math.cos(a) * r * 1.3, cy + Math.sin(a) * r); } k.closePath(); k.stroke(); }
  for (let i = 0; i < 520; i++) { const x = -280 + hash(i * 1.7) * 1640, y = 220 + hash(i * 2.9) * 780; const edge = 980 - (x < 420 ? 0 : 0) - (x > 200 && x < 600 ? 90 : 0); if (y > edge - 10 || hash(i * 7.3) < 0.2) continue; k.fillStyle = pc(p, "rgba(60,84,40,0.55)", "rgba(40,70,70,0.5)"); k.beginPath(); k.arc(x, y, 4 + 2 * hash(i), 0, TAU); k.fill(); k.fillRect(x - 0.8, y + 3, 1.6, 5); }
  // river
  k.strokeStyle = pc(p, "#6a8aa0", "#1e3456"); k.lineWidth = 10; k.beginPath(); k.moveTo(1380, 300); k.bezierCurveTo(1000, 420, 1100, 700, 920, 820); k.bezierCurveTo(820, 900, 960, 1100, 1380, 1200); k.stroke();
  // the main road (double line) + a small kampung road
  k.strokeStyle = pc(p, "#3a2a1a", "#8a9ac0"); k.lineWidth = 16; k.beginPath(); k.moveTo(-300, 1080); k.quadraticCurveTo(500, 1040, 1380, 1000); k.stroke();
  k.strokeStyle = pc(p, "#e8dcc0", "#0c1424"); k.lineWidth = 9; k.beginPath(); k.moveTo(-300, 1080); k.quadraticCurveTo(500, 1040, 1380, 1000); k.stroke();
  k.strokeStyle = pc(p, "#c8b088", "#24304a"); k.lineWidth = 6; k.beginPath(); k.moveTo(120, 1500); k.quadraticCurveTo(160, 1250, 200, 1070); k.moveTo(200, 1180); k.quadraticCurveTo(260, 1000, 330, 940); k.stroke();
  // kampung houses, the durian orchard (spiky dots in rows)
  for (let i = 0; i < 22; i++) { const x = 40 + hash(i * 3.3) * 300, y = 1200 + hash(i * 1.7) * 300; k.fillStyle = pc(p, "#8a6a48", "#2a3450"); k.fillRect(x - 8, y - 6, 16, 12); }
  for (let r = 0; r < 4; r++) for (let j = 0; j < 6; j++) { const x = 220 + j * 34 + (r % 2) * 17, y = 880 + r * 30; k.fillStyle = pc(p, "rgba(90,110,40,0.8)", "rgba(60,90,80,0.7)"); k.beginPath(); for (let s = 0; s < 10; s++) { const a = (s / 10) * TAU, rr2 = s % 2 ? 6 : 9; k.lineTo(x + Math.cos(a) * rr2, y + Math.sin(a) * rr2); } k.closePath(); k.fill(); }
  mapText(k, p, "KAMPUNG", 200, 1530, 26);
  mapText(k, p, "HUTAN", 720, 720, 34, pc(p, "#3a5a2a", "#8a9ac0"));
  mapText(k, p, "JALAN UTAMA", 940, 1080, 24, undefined, "center", 700);
  // compass (top right of the map area, away from the label zone)
  k.strokeStyle = pc(p, "#3a2a1a", "#8a9ac0"); k.lineWidth = 2; k.beginPath(); k.moveTo(900, 640); k.lineTo(900, 560); k.moveTo(888, 580); k.lineTo(900, 560); k.lineTo(912, 580); k.stroke();
  mapText(k, p, "U", 900, 540, 22);
}
function drawMap(c: C2, p: Pal, _u: number, t: number, L: LayerFn) {
  L(1); cached(c, p, "h22_map_paper", -300, -300, 1680, 2520, 0.6, (k) => mapPaper(k, p));
  const red = pc(p, "#b8281c", "#ff5a46");
  // the lost point (orchard edge): X + "HILANG"
  const lo = sst(RA + 0.1, RA + 0.7, t), [lx, ly] = MP.lost;
  if (lo > 0.01) { c.globalAlpha = lo; if (DK(p)) glowDot(c, lx, ly, 70, 0.45, "255,120,90"); c.strokeStyle = red; c.lineWidth = 6; const s = 16; c.beginPath(); c.moveTo(lx - s, ly - s); c.lineTo(lx + s, ly + s); c.moveTo(lx + s, ly - s); c.lineTo(lx - s, ly + s); c.stroke();
    c.lineWidth = 2.5; c.beginPath(); c.arc(lx, ly, 30 + 5 * Math.sin(t * 2.4), 0, TAU); c.stroke(); mapText(c, p, "KEBUN DURIAN", lx - 20, ly + 58, 26); mapText(c, p, "HILANG", lx - 10, ly - 54, 32, red); c.globalAlpha = 1; }
  // the unknown route: dashed, drawn on, a "?" in the forest
  const rq = sst(RA + 0.6, R_HI - 0.5, t);
  if (rq > 0.001) {
    c.strokeStyle = pc(p, "rgba(184,40,28,0.75)", "rgba(255,110,90,0.8)"); c.lineWidth = 4; c.setLineDash([14, 12]); c.lineDashOffset = -t * 16; c.beginPath();
    const n = 80; for (let i = 0; i <= n * rq; i++) { const q = i / n, [x, y] = routeAt(q); i ? c.lineTo(x + 6 * Math.sin(q * 23), y + 6 * Math.cos(q * 19)) : c.moveTo(x, y); } c.stroke(); c.setLineDash([]);
    const [hx, hy] = routeAt(rq); if (DK(p)) glowDot(c, hx, hy, 30, 0.5, "255,150,120"); c.fillStyle = red; c.beginPath(); c.arc(hx + 6 * Math.sin(rq * 23), hy + 6 * Math.cos(rq * 19), 6, 0, TAU); c.fill();
    const qa = sst(0.35, 0.55, rq); if (qa > 0.01) { c.globalAlpha = qa; mapText(c, p, "?", 560, 660, 64, red); c.globalAlpha = 1; }
  }
  // the hut on the main road: PONDOK + a small roof icon
  const hu = sst(R_HI - 1.3, R_HI - 0.6, t), [ux, uy] = MP.hut;
  if (hu > 0.01) { c.globalAlpha = hu; if (DK(p)) glowDot(c, ux, uy, 50, 0.15, "255,210,160"); c.fillStyle = pc(p, "#1a120c", "#e8ecf6"); c.beginPath(); c.moveTo(ux - 20, uy - 2); c.lineTo(ux, uy - 20); c.lineTo(ux + 20, uy - 2); c.closePath(); c.fill(); c.fillRect(ux - 14, uy - 2, 28, 16);
    mapText(c, p, "PONDOK", ux + 30, uy - 46, 30); c.globalAlpha = 1; }
  // [hilang]: the short straight line between the two points + TIDAK JAUH
  const ms = sst(R_HI, R_HI + 0.6, t);
  if (ms > 0.001) {
    const bx = lerp(lx, ux, ms), by = lerp(ly, uy, ms);
    c.strokeStyle = pc(p, "#1a120c", "#f4ecda"); c.lineWidth = 5; c.beginPath(); c.moveTo(lx, ly); c.lineTo(bx, by); c.stroke();
    const nx = -(uy - ly), ny = ux - lx, nl = Math.hypot(nx, ny), tx = (nx / nl) * 14, ty = (ny / nl) * 14; c.lineWidth = 3; c.beginPath(); c.moveTo(lx - tx, ly - ty); c.lineTo(lx + tx, ly + ty); if (ms > 0.98) { c.moveTo(ux - tx, uy - ty); c.lineTo(ux + tx, uy + ty); } c.stroke();
    const lb = sst(0.5, 1, ms); if (lb > 0.01) { c.globalAlpha = lb; mapText(c, p, "TIDAK JAUH", (lx + ux) / 2 + 40, (ly + uy) / 2 - 56, 40, red); c.globalAlpha = 1; }
  }
  // paper life: a moth crossing the lamp, dust specks, the corner curling a little
  { const a = t * 1.3; moth(c, p, 760 + 120 * Math.cos(a * 0.6), 300 + 60 * Math.sin(a), 6, 0.5 + 0.5 * Math.sin(t * 22), Math.sin(a) * 0.5); }
  specks(c, p, t, 30, 0, 1080, 400, 1500, 71, 0.28);
  c.fillStyle = shade(p, 0.12); c.beginPath(); c.moveTo(1380, 1700); c.quadraticCurveTo(1200 + 10 * Math.sin(t * 0.7), 1720, 1100, 2000); c.lineTo(1380, 2000); c.closePath(); c.fill();
}
const mapLights = (_u: number, t: number): Light[] => [spot(540, 860, 1300, 0.52, [255, 244, 224]), spot(MP.hut[0], MP.hut[1], 380, 0.12 * sst(R_HI - 1.3, R_HI, t), WARM), spot(MP.lost[0], MP.lost[1], 300, 0.1, WARM)];
const mapCam = (_u: number, t: number): Cam => {
  const k = sst(R_HI - 0.2, R_HI + 0.8, t);
  return { z: lerp(move(t, RA, R_HI, 1.08, 1.16), 1.3, k), cx: lerp(move(t, RA, R_HI, 540, 560), 500, k), cy: lerp(move(t, RA, R_HI, 820, 800), 960, k), rot: 0 };
};

// =================================================================================================
// 2. POLICE (26.77-33.07): a) a press briefing: the district police chief (generic uniform, side view) speaks at a plain lectern with mics,
//    a reporter's phone and a camera on a tripod at the left. b) [mendakwa] "katanya" (amber): Renggi cutting a durian tree with his parang.
//    [menebang] the last stroke leaves the parang in the cut; he lets go, glances, turns toward the forest gap; pale flowers settle on the trail.
// =================================================================================================
const [PA, PB] = SHOT_RANGE("police"), P_ME = snap(CUE("mendakwa")), P_TE = CUE("menebang");
const BR = { floor: 1700, chief: { x: 700, y: 1700, h: 1000 } };
function briefRoom(k: C2, p: Pal) {
  const g = k.createLinearGradient(0, -300, 0, BR.floor); g.addColorStop(0, pc(p, "#c4c8c4", "#0e1628")); g.addColorStop(1, pc(p, "#d8d8cc", "#141e34")); k.fillStyle = g; k.fillRect(-300, -300, 1680, BR.floor + 300);
  // wall panels, a skirting, a plain notice board (blank sheets), a wall clock, a window with blinds, a plain backdrop banner (no crest, no text)
  k.strokeStyle = pc(p, "rgba(60,60,56,0.25)", "rgba(0,0,0,0.3)"); k.lineWidth = 2; k.beginPath(); for (let x = -300; x < 1380; x += 180) { k.moveTo(x, -300); k.lineTo(x, BR.floor); } k.moveTo(-300, 1180); k.lineTo(1380, 1180); k.stroke();
  k.fillStyle = pc(p, "#8a8e96", "#0a1222"); k.fillRect(-300, BR.floor - 40, 1680, 40);
  k.fillStyle = pc(p, "#3a4a6a", "#0a1430"); k.fillRect(420, 260, 560, 700); // plain blue backdrop panel
  k.strokeStyle = pc(p, "rgba(255,255,255,0.2)", "rgba(80,100,150,0.25)"); k.lineWidth = 2; k.beginPath(); for (let y = 300; y < 960; y += 60) { k.moveTo(420, y); k.lineTo(980, y + 8); } k.stroke();
  k.fillStyle = pc(p, "#a88a60", "#141a2c"); k.fillRect(-80, 560, 320, 230); for (let i = 0; i < 6; i++) { k.fillStyle = pc(p, "#f2eee2", "#222c46"); k.fillRect(-60 + (i % 3) * 100, 580 + Math.floor(i / 3) * 105, 80, 90); k.fillStyle = pc(p, "rgba(30,24,20,0.35)", "rgba(0,0,0,0.3)"); for (let j = 0; j < 4; j++) k.fillRect(-52 + (i % 3) * 100, 600 + Math.floor(i / 3) * 105 + j * 16, 60 * (0.5 + 0.5 * hash(i * 3 + j)), 4); } // blank notices
  k.fillStyle = pc(p, "#9aa4a8", "#0c1628"); k.fillRect(-260, 120, 300, 300); k.strokeStyle = pc(p, "#e8ecec", "#2a3656"); k.lineWidth = 4; k.beginPath(); for (let y = 130; y < 420; y += 18) { k.moveTo(-260, y); k.lineTo(40, y); } k.stroke(); // blinds
  k.fillStyle = pc(p, "#f4f2ea", "#1e2840"); k.beginPath(); k.arc(1080, 360, 46, 0, TAU); k.fill(); k.strokeStyle = INKL(p, 1); k.lineWidth = 3; k.stroke();
  // a potted plant, a chair row edge, a water dispenser
  k.fillStyle = pc(p, "#7a5a3a", "#0e1220"); poly(k, [[1080, BR.floor - 40], [1180, BR.floor - 40], [1165, BR.floor - 140], [1095, BR.floor - 140]]); k.fill();
  for (let i = 0; i < 10; i++) leafS(k, 1130, BR.floor - 140, 120 + 60 * hash(i), -Math.PI / 2 + (i - 4.5) * 0.3, 18, LEAFD(p, i));
  k.fillStyle = pc(p, "#e8e8e2", "#1a2238"); k.fillRect(1200, 1200, 120, 460); k.fillStyle = pc(p, "#8ab4d8", "#203458"); k.fillRect(1215, 1100, 90, 110);
  k.fillStyle = pc(p, "#8a8e96", "#0a1222"); k.fillRect(-300, BR.floor, 1680, 600); k.strokeStyle = pc(p, "rgba(40,40,44,0.25)", "rgba(0,0,0,0.3)"); k.lineWidth = 2; k.beginPath(); for (let i = 0; i < 6; i++) { k.moveTo(-300, BR.floor + 30 + i * i * 14); k.lineTo(1380, BR.floor + 30 + i * i * 14); } k.stroke(); // floor tiles
}
function micStand(c: C2, p: Pal, x: number, y: number, ang: number, len: number, col: string) {
  c.strokeStyle = pc(p, "#2a2a2a", "#04060c"); c.lineWidth = 4; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len); c.stroke();
  c.fillStyle = col; c.beginPath(); c.ellipse(x + Math.cos(ang) * len, y + Math.sin(ang) * len, 9, 13, ang + Math.PI / 2, 0, TAU); c.fill();
}
function drawBriefing(c: C2, p: Pal, t: number, L: LayerFn) {
  L(0.85); cached(c, p, "h22_br_room", -300, -300, 1680, BR.floor + 900, 0.5, (k) => briefRoom(k, p));
  // the clock's second hand, the blinds' shadow swaying, dust in the window light
  { const a = (t / 60) * TAU * 6 - Math.PI / 2; c.strokeStyle = pc(p, "#b8281c", "#c84040"); c.lineWidth = 2; c.beginPath(); c.moveTo(1080, 360); c.lineTo(1080 + Math.cos(a) * 40, 360 + Math.sin(a) * 40); c.stroke(); c.strokeStyle = INKL(p, 1); c.lineWidth = 4; c.beginPath(); c.moveTo(1080, 360); c.lineTo(1080 + 26, 360 - 12); c.stroke(); }
  specks(c, p, t, 26, -260, 300, 120, 900, 81, 0.35);
  L(1);
  const { x, y, h } = BR.chief, talk = clamp(0.5 + 0.5 * Math.sin(t * 8.7) * Math.sin(t * 2.1 + 1)), gest = 0.5 + 0.5 * Math.sin(t * 1.2);
  groundShadow(c, p, x - 20, y + 3, 0.16 * h, 0.02 * h, 0.3);
  polis(c, p, x, y, h, p.fig, { dir: -1, head: 0.04 + 0.03 * Math.sin(t * 0.6), jaw: 0.1 + 0.4 * talk, gripF: "open", curlF: 0.3, reachF: [x - 0.2 * h, y - 0.63 * h - 0.025 * h * gest], gripB: "relaxed", idle: { t, seed: 4, amount: 0.5 } }, { t, seed: 4 });
  // the lectern front (over his legs) + the mics (fixed, a camera light on one)
  cached(c, p, "h22_br_lect", 480, 1150, 300, 560, 0.6, (k) => { k.fillStyle = pc(p, "#7a5a3a", "#0e1424"); poly(k, [[520, 1180], [720, 1180], [700, BR.floor - 4], [540, BR.floor - 4]]); k.fill(); k.fillStyle = pc(p, "#8e6a46", "#121a2c"); k.fillRect(500, 1166, 240, 22); if (lit(p)) { k.strokeStyle = "rgba(40,24,12,0.4)"; k.lineWidth = 1.5; k.beginPath(); for (let yy = 1220; yy < BR.floor - 10; yy += 40) { k.moveTo(526, yy); k.lineTo(714, yy); } k.stroke(); } });
  micStand(c, p, 560, 1170, -1.3, 80, pc(p, "#3a3a3a", "#05070e")); micStand(c, p, 590, 1170, -1.6, 90, pc(p, "#5a3a32", "#0a0c16")); micStand(c, p, 620, 1170, -1.9, 70, pc(p, "#2a3448", "#0a1020"));
  // left foreground: a reporter's phone recording (raised), a camera on a tripod with a red tally light
  L(1.2); kawan(c, p, 110, 2060, 900, p.fig, { dir: 1, head: -0.08, gripB: "phone", holdAngB: Math.PI - 0.6, reachB: [250, 1480 + 4 * Math.sin(t * 0.9)], idle: { t, seed: 31, amount: 0.3 } }, { t, seed: 31, act: "stand" });
  c.strokeStyle = pc(p, "#2a2a2a", "#04060c"); c.lineWidth = 7; c.beginPath(); c.moveTo(-60, 1150); c.lineTo(-140, 1900); c.moveTo(-60, 1150); c.lineTo(20, 1900); c.moveTo(-60, 1150); c.lineTo(-60, 1900); c.stroke();
  c.fillStyle = pc(p, "#2e2e30", "#05070e"); rr(c, -200, 1040, 210, 110, 12); c.fill(); c.fillRect(10, 1070, 40, 50);
  if (DK(p)) glowDot(c, -170, 1056, 20, 0.6 + 0.3 * Math.sin(t * 3), "255,80,60"); c.fillStyle = "rgba(255,60,40,0.9)"; c.beginPath(); c.arc(-170, 1056, 4, 0, TAU); c.fill();
}
const briefLights = (_u: number, t: number): Light[] => [spot(540, 300, 1300, 0.5, TUBE), spot(700, 800, 600, 0.3, TUBE), spot(-100, 260, 600, 0.3, NOON), cone([-200, 400], [700, 1300], 260, 0.22, NOON, 0.5), spot(540, 1500, 900, 0.25, TUBE), spot(-170, 1056, 60, 0.3 + 0.1 * Math.sin(t * 3), [255, 80, 60])];
// ---- b) katanya: cutting the durian tree
const CHOP = 1.05; // calm chop cycle (s)
const RX = 610, RY = 1310, RH = orH(1310);
const chopK = (t: number) => fmod((t - P_ME - 0.2) / CHOP, 1);
/** hand + blade angle through the chop: windup slow (eased), strike quick, follow-through hold */
function chopPose(t: number): { hand: P2; ang: number; strike: number } {
  const re = cutEdge(), y = OR.notchY, strikeH: P2 = [re + 96, y - 56], up: P2 = [RX + 30, RY - 0.97 * RH], aS = Math.PI - 0.5, aU = 5.2;
  if (t >= P_TE) { const k = sst(P_TE + 0.25, P_TE + 0.8, t); return { hand: [lerp(strikeH[0], RX - 0.04 * RH, k), lerp(strikeH[1], RY - 0.46 * RH, k)], ang: aS, strike: 1 }; }
  if (t < P_ME + 0.2) { const k = sst(P_ME - 0.2, P_ME + 0.2, t); return { hand: [lerp(strikeH[0] + 30, up[0], k), lerp(strikeH[1] + 60, up[1], k)], ang: lerp(aS, aU, k), strike: 0 }; }
  const q = chopK(t); let k: number;
  if (q < 0.62) k = sst(0, 0.62, q); else if (q < 0.78) k = 1 - sst(0.62, 0.78, q); else k = 0;
  // a strike lands at q = 0.78 of each cycle; the very last one before [menebang] stays
  return { hand: [lerp(strikeH[0], up[0], k), lerp(strikeH[1], up[1], k)], ang: lerp(aS, aU, k), strike: q >= 0.78 ? 1 - (q - 0.78) / 0.22 : 0 };
}
function drawCutting(c: C2, p: Pal, t: number, L: LayerFn) {
  const cp = chopPose(t), cut = 0.25 + 0.75 * sst(P_ME, P_TE, t), released = t >= P_TE + 0.25, turn = sst(P_TE + 0.7, P_TE + 1.4, t);
  const trailV = sst(P_TE + 0.4, PB, t), flowers = t >= P_TE ? 6 : 0;
  A.drawOrchard(c, p, L, t, { tod: "am", cut, parang: released, trail: trailV, mouth: 0.3 + 0.7 * sst(P_TE + 0.3, P_TE + 1.5, t), extraFlowers: flowers, chips: cut, front: () => {
    // chips flying at each strike
    if (!released && cp.strike > 0) for (let i = 0; i < 7; i++) { const k = 1 - cp.strike, a = -0.6 - 1.2 * hash(i * 3.1), sp = 120 + 160 * hash(i); c.fillStyle = pc(p, i % 2 ? "#e8d2a0" : "#d4b880", "#2a3250"); c.save(); c.translate(cutEdge() + Math.cos(a) * sp * k + 10, OR.notchY + Math.sin(a) * sp * k + 300 * k * k); c.rotate(k * 9 + i); c.fillRect(-5, -2, 10, 4); c.restore(); }
    // him: facing the trunk (left), chopping with the near hand; after [menebang] he lets go, glances up, turns toward the gap
    const ang = Math.cos(turn * Math.PI * 0.94), sxx = Math.sign(ang || 1) * (0.62 + 0.38 * Math.abs(ang)); // pseudo-3D turn (squash, sign flips mid-turn)
    groundShadow(c, p, RX - 10, RY + 4, 0.17 * RH, 0.024 * RH, 0.4);
    c.save(); c.translate(RX, 0); c.scale(sxx, 1); c.translate(-RX, 0);
    const handW: P2 = [RX + (cp.hand[0] - RX) / sxx, cp.hand[1]], lean = released ? 0.04 : 0.12;
    const J = renggi(c, p, RX, RY, RH, { dir: -1, lean, head: released ? -0.12 * sst(P_TE + 0.25, P_TE + 0.6, t) : 0.12, gripB: released ? "relaxed" : "fist", reachB: handW, gripF: "relaxed", idle: { t, seed: RENGGI_SEED, amount: released ? 0.4 : 0.15 } }, t);
    if (!released) { const an = J.anchB.c; parangHeld(c, p, an[0], an[1], cp.ang, RH * 0.19); }
    c.restore();
  } });
  amber(c, p, t, 1);
}
const policeLights = (u: number, t: number): Light[] => (t < P_ME ? briefLights(u, t) : A.orchardLights(t, "am"));
const policeCam = A.cutsCam([
  { a: PA, z0: 1.12, z1: 1.18, cx0: 560, cy0: 1000, cx1: 590, cy1: 980 },
  { a: P_ME, z0: 1.34, z1: 1.42, cx0: 520, cy0: 1030, cx1: 510, cy1: 1020 },
  { a: snap(P_TE + 0.6), z0: 1.2, z1: 1.26, cx0: 600, cy0: 1040, cx1: 630, cy1: 1030 },
], PB);

// =================================================================================================
// 3. FOLLOW (33.07-36.67) "katanya": a) side view, he walks deeper into the forest along the flower trail (walk range), the canopy closing
//    overhead, the light dimming; ferns ahead of him part and spring back as if someone had just walked through. b) [hutan2] wide: a tiny
//    figure among giant trunks on the trail.
// =================================================================================================
const [FA, FB] = SHOT_RANGE("follow"), F_HU = snap(CUE("hutan2"));
const FLY = 1440, FLH = 600;
const fPh = (t: number) => walkPh(FA, t);
const fX = (t: number) => 230 + renggiWalk(fPh(t), FLH);
const fPan = (t: number) => 0.62 * renggiWalk(fPh(t), FLH);
function flFar(k: C2, p: Pal) {
  const g = k.createLinearGradient(0, -300, 0, 1400); g.addColorStop(0, pc(p, "#9a9c84", "#08101e")); g.addColorStop(0.6, pc(p, "#c4bc9c", "#142038")); g.addColorStop(1, pc(p, "#a8a084", "#101a30")); k.fillStyle = g; k.fillRect(-400, -300, 2600, 1700);
  for (let i = 0; i < 70; i++) trunk(k, p, -400 + hash(i * 2.3) * 2600, 1180 + 30 * hash(i), -300, 10 + 26 * hash(i * 3), (hash(i * 4) - 0.5) * 0.02, 2000 + i, { col: pc(p, ["#8a8a74", "#929278", "#82826c"][i % 3], "#0a1222"), detail: 0 });
  for (let i = 0; i < 30; i++) crown(k, -400 + hash(i * 1.7) * 2600, -260 + hash(i * 2.9) * 360, 130, 2100 + i, pc(p, "#6e7656", "#060c18"), 30);
}
function flMid(k: C2, p: Pal) {
  for (let i = 0; i < 12; i++) trunk(k, p, -300 + i * 300 + 90 * hash(i), 1300 + 20 * hash(i), -500, 34 + 40 * hash(i * 2), (hash(i * 3) - 0.5) * 0.02, 2200 + i, { col: pc(p, ["#6a6050", "#746a58", "#5e5646"][i % 3], "#070c18"), buttress: hash(i) > 0.5 ? 0.5 : 0 });
  for (let i = 0; i < 16; i++) liana(k, p, -300 + hash(i * 5.1) * 3600, -200 + 200 * hash(i), -300 + hash(i * 2.7) * 3600, 300 + 400 * hash(i * 3), 200 + 200 * hash(i * 7), 2.5, 2300 + i);
  for (let i = 0; i < 40; i++) { const x = -300 + hash(i * 6.1) * 3600; for (let j = 0; j < 7; j++) palmFrond(k, x, 1320, 90 + 70 * hash(i + j), -Math.PI / 2 + (j - 3) * 0.42, 0.3, FERN(p, i + j), 2); }
}
function flGround(k: C2, p: Pal) {
  const g = k.createLinearGradient(0, 1300, 0, 2200); g.addColorStop(0, pc(p, "#7a7048", "#0b1424")); g.addColorStop(1, pc(p, "#5a5034", "#060a14")); k.fillStyle = g; k.fillRect(-400, 1300, 4000, 900);
  litter(k, p, -400, 3600, 1320, 2180, 1400, 2400, 1.4);
  k.fillStyle = pc(p, "rgba(120,90,50,0.35)", "rgba(0,0,0,0.3)"); k.beginPath(); k.ellipse(1400, FLY + 6, 2200, 28, 0, 0, TAU); k.fill(); // the faint trodden line of the trail
  for (let i = 0; i < 10; i++) { k.strokeStyle = pc(p, "#5a4630", "#060810"); k.lineWidth = 4 + 5 * hash(i); const x0 = -300 + hash(i * 3.1) * 3800, y0 = 1360 + hash(i * 1.7) * 600; k.beginPath(); k.moveTo(x0, y0); k.bezierCurveTo(x0 + 120, y0 - 30, x0 + 240, y0 + 40, x0 + 400, y0 + 90); k.stroke(); }
  for (let i = 0; i < 200; i++) lalang(k, p, -400 + hash(i * 4.1) * 4000, 1320 + Math.pow(hash(i * 2.2), 1.2) * 820, 30 + 50 * hash(i), (hash(i * 5) - 0.5) * 0.6, 2500 + i, GRASS(p, i + 1), 1.6, 6);
}
function drawFollowWalk(c: C2, p: Pal, t: number, L: LayerFn) {
  const px = fPan(t), g0 = gust(t), close = sst(FA, FB, t), ph = fPh(t), x = fX(t), ms = mist(t);
  const lay = (d: number, f: number) => { L(d); c.translate(-px * f, 0); };
  lay(0.35, 0.3); cachedBlur(c, p, "h22_fl_far", -400, -300, 2600, 1700, 0.35, 3, (k) => flFar(k, p));
  fogBand(c, p, 1100, 120, (lit(p) ? 0.34 : 0.4) * (0.6 + ms), t, 3, -400, 2400);
  lay(0.7, 0.65); cached(c, p, "h22_fl_mid", -300, -500, 3600, 1900, 0.38, (k) => flMid(k, p));
  for (let i = 0; i < 10; i++) { const lx = -100 + i * 330, sw = 0.08 * Math.sin(t * 0.7 + i * 1.3) * (0.5 + g0); c.strokeStyle = pc(p, "#4a3e2c", "#050911"); c.lineWidth = 2.4; c.beginPath(); c.moveTo(lx, -200); c.quadraticCurveTo(lx + 40 + 200 * sw, 300, lx + 10 + 300 * sw, 760 + 80 * hash(i)); c.stroke(); }
  for (let i = 0; i < 3; i++) cicada(c, p, 300 + i * 900 + 40 * hash(i), 900 + 80 * hash(i * 3), 1.2, t + i, cricketsOn(t));
  fogBand(c, p, 1300, 80, (lit(p) ? 0.24 : 0.3) * (0.6 + ms), t * 1.2, 6, -300, 3300);
  lay(1, 1); cached(c, p, "h22_fl_gnd", -400, 1300, 4000, 900, 0.36, (k) => flGround(k, p));
  // the flower trail along the path, thicker ahead of him
  for (let i = 0; i < 110; i++) { const fx = -200 + i * 32 + 18 * hash(i * 2.3), dens = sst(fX(FA) - 200, fX(FA) + 500, fx); if (hash(i * 7.1) > 0.35 + 0.65 * dens) continue; durianFlower(c, p, fx, FLY - 14 + 34 * hash(i * 3.3), 9 + 4 * hash(i), hash(i) * TAU, 0.95); }
  for (let i = 0; i < 4; i++) { const q = fmod(t / 3.6 + i / 4, 1); fallingFlower(c, p, x + 200 + i * 160, 200, FLY, q, 10, i + 20); }
  // ferns ahead part and spring back as an unseen passer moves on ahead of him (never anything visible)
  const passX = x + 300 + 40 * Math.sin(t * 0.5);
  for (let i = 0; i < 16; i++) { const fx = 100 + i * 150 + 40 * hash(i * 9), side = i % 2 ? 1 : -1, near = gs((fx - passX) / 110, 1), after = fx < passX ? gs((fx - passX) / 260, 1) : 0, part = 0.5 * near + 0.18 * after * Math.sin((passX - fx) * 0.03);
    fernClump(c, fx, FLY + (side > 0 ? 30 : -16), 110 + 40 * hash(i), 0.07 * Math.sin(t * 1.3 + i) * (0.5 + g0), 2600 + i, FERN(p, i), 2, part * (side > 0 ? 1 : 0.6)); }
  groundShadow(c, p, x + 0.04 * FLH, FLY + 3, 0.17 * FLH, 0.02 * FLH, 0.35);
  renggi(c, p, x, FLY, FLH, { dir: 1, walk: ph, stride: R_STRIDE, head: -0.04 + 0.03 * Math.sin(t * 0.7), idle: { t, seed: RENGGI_SEED, amount: 0.3 } }, t);
  for (let i = 0; i < 12; i++) { const gx = -100 + i * 300 + 60 * hash(i), gy = FLY + 60 + 80 * hash(i * 3); lalang(c, p, gx, gy, 60 + 40 * hash(i), 0.12 * Math.sin(t * 1.1 + i) * (0.5 + g0), 2700 + i, GRASS(p, i), 1.8, 6); }
  antLine(c, -100 + px, FLY + 120, 500 + px, FLY + 140, 10, t, pc(p, "#2a1810", "#03040a"));
  for (let i = 0; i < 4; i++) fallLeaf(c, p, t, i + 130, px - 100, px + 1200, 200, FLY, 7, 22);
  for (let m = 0; m < 5; m++) { const a = t * (1.1 + 0.2 * m) + m * 2; moth(c, p, px + 300 + m * 150 + Math.cos(a) * 60, 900 + Math.sin(a * 1.3) * 60, 4, 0.5 + 0.5 * Math.sin(t * 22 + m), Math.sin(a) * 0.6); }
  // the canopy closing overhead: dark leaf masses lowering over the shot
  L(0.9); const cy = lerp(-420, -60, close);
  cached(c, p, "h22_fl_canopy", -300, -700, 1700, 900, 0.4, (k) => { for (let i = 0; i < 46; i++) crown(k, -260 + hash(i * 3.7) * 1640, -620 + hash(i * 2.1) * 620, 110 + 60 * hash(i), 2800 + i, LEAFD(p, i), 26); });
  c.save(); c.translate(0, cy + 420); for (let i = 0; i < 14; i++) leafS(c, -100 + i * 100, 180 + 40 * hash(i), 70, Math.PI / 2 + 0.3 * Math.sin(t * 0.8 + i) * (0.4 + g0) + (hash(i) - 0.5), 18, LEAFD(p, i)); c.restore();
  lay(1.3, 1.3); for (let i = 0; i < 8; i++) fernClump(c, -100 + i * 260 + 60 * hash(i * 5), 1980 + 100 * hash(i), 240 + 80 * hash(i), 0.06 * Math.sin(t * 0.8 + i) * (0.5 + g0), 2900 + i, pc(p, "#3e4c22", "#02050c"), 2.8);
  fg(c, p, L, () => { bigLeaf(c, p, -80, 1960, 420, -Math.PI / 2 + 0.5 + 0.04 * Math.sin(t * 0.6), p.fig); }, 9);
}
// ---- the deep trail (follow b wide, nobody): a perspective trail through giant trunks into a dark vanishing point
const VP: P2 = [592, 950];
const DTR: P2[] = [[540, 2020], [420, 1560], [470, 1250], [700, 1120], [640, 1010], [VP[0], VP[1] + 6]];
const dtrAt = (q: number): P2 => { const n = DTR.length - 1, f = clamp(q) * n, i = Math.min(n - 1, Math.floor(f)), k = f - i, a = DTR[Math.max(0, i - 1)], b = DTR[i], c = DTR[i + 1], d = DTR[Math.min(n, i + 2)];
  const cr = (p0: number, p1: number, p2: number, p3: number) => 0.5 * (2 * p1 + (-p0 + p2) * k + (2 * p0 - 5 * p1 + 4 * p2 - p3) * k * k + (-p0 + 3 * p1 - 3 * p2 + p3) * k * k * k); return [cr(a[0], b[0], c[0], d[0]), cr(a[1], b[1], c[1], d[1])]; };
const dScale = (y: number) => clamp((y - VP[1]) / 1050, 0.015, 1.2);
function dpFar(k: C2, p: Pal) {
  const g = k.createLinearGradient(0, -300, 0, 1300); g.addColorStop(0, pc(p, "#4a4a40", "#03060f")); g.addColorStop(0.65, pc(p, "#8a8064", "#0e1628")); g.addColorStop(1, pc(p, "#6e6650", "#0a1222")); k.fillStyle = g; k.fillRect(-300, -300, 1680, 1600);
  const vg = k.createRadialGradient(VP[0], VP[1] - 30, 10, VP[0], VP[1] - 30, 300); vg.addColorStop(0, pc(p, "rgba(30,26,18,0.9)", "rgba(0,0,0,0.85)")); vg.addColorStop(1, "rgba(0,0,0,0)"); k.fillStyle = vg; k.fillRect(VP[0] - 300, VP[1] - 330, 600, 600); // the dark depth
  for (let i = 0; i < 80; i++) { const z = 0.05 + 0.25 * hash(i * 1.3), x = VP[0] + (hash(i * 2.7) - 0.5) * 2600 * z, yb = VP[1] + 1050 * z * 0.25 + 4; trunk(k, p, x, yb, -300, 6 + 160 * z, 0, 3000 + i, { col: pc(p, ["#6a6656", "#726c5c", "#605c4e"][i % 3], "#080f1d"), detail: 0 }); }
}
function dpMid(k: C2, p: Pal) {
  const g = k.createLinearGradient(0, VP[1], 0, 2200); g.addColorStop(0, pc(p, "#6e6648", "#0a1222")); g.addColorStop(0.4, pc(p, "#625a3e", "#08101e")); g.addColorStop(1, pc(p, "#4e4630", "#060c18")); k.fillStyle = g; k.fillRect(-300, VP[1], 1680, 2200 - VP[1]);
  litter(k, p, -300, 1380, VP[1] + 30, 2180, 900, 3100, 1.3);
  for (let i = 0; i < 160; i++) { const y = VP[1] + 20 + Math.pow(hash(i * 2.9), 1.6) * 1200, s = dScale(y); lalang(k, p, -280 + hash(i * 1.7) * 1640, y, 60 * s + 6, (hash(i * 5) - 0.5) * 0.6, 3200 + i, GRASS(p, i), Math.max(0.8, 2 * s), 6); }
  // the trodden line of the trail (slightly bare soil)
  k.strokeStyle = pc(p, "rgba(140,104,60,0.35)", "rgba(0,0,0,0.3)"); k.lineCap = "round"; for (let i = 0; i < 60; i++) { const q0 = i / 60, q1 = (i + 1) / 60, a = dtrAt(q0), b = dtrAt(q1); k.lineWidth = 6 + 110 * dScale(a[1]); k.beginPath(); k.moveTo(a[0], a[1]); k.lineTo(b[0], b[1]); k.stroke(); }
  // giant trunks at several depths (buttresses), lianas
  for (const [x, z, s] of [[180, 0.32, 1], [900, 0.36, 2], [360, 0.18, 3], [820, 0.16, 4], [80, 0.65, 5], [1080, 0.8, 6], [520, 0.1, 7], [720, 0.08, 8]] as [number, number, number][]) { const yb = VP[1] + 1050 * z * 0.45; trunk(k, p, x, yb, -300, 30 + 260 * z, 0, 3300 + s, { col: pc(p, ["#6a6050", "#746a58", "#5e5646"][s % 3], "#070c18"), buttress: 0.7 }); }
  for (let i = 0; i < 10; i++) liana(k, p, -200 + hash(i * 5.1) * 1480, -200 + 200 * hash(i), -200 + hash(i * 2.7) * 1480, 300 + 500 * hash(i * 3), 250, 3, 3400 + i);
  for (let i = 0; i < 26; i++) { const y = VP[1] + 40 + Math.pow(hash(i * 3.7), 1.3) * 900, s = dScale(y), x = -260 + hash(i * 6.1) * 1600; for (let j = 0; j < 6; j++) palmFrond(k, x, y, (60 + 140 * s) * (0.7 + 0.5 * hash(i + j)), -Math.PI / 2 + (j - 2.5) * 0.45, 0.3, FERN(p, i + j), Math.max(1, 2.4 * s)); }
}
function drawDeepTrail(c: C2, p: Pal, L: LayerFn, t: number, o: { tod: "pm" | "dusk"; walker?: { x: number; y: number; h: number; ph: number }; ripple?: number }) {
  const g0 = gust(t), ms = mist(t), cr = cricketsOn(t), dusk = o.tod === "dusk";
  L(0.5); cachedBlur(c, p, "h22_dp_far", -300, -300, 1680, 1600, 0.4, 2.5, (k) => dpFar(k, p));
  fogBand(c, p, VP[1] - 30, 140, (lit(p) ? 0.36 : 0.44) * (0.6 + ms), t, 3, -300, 1380);
  for (let i = 0; i < 6; i++) { const x = 100 + i * 180 + 30 * hash(i), sw = 0.07 * Math.sin(t * 0.6 + i * 1.3) * (0.5 + g0); c.strokeStyle = pc(p, "#4a3e2c", "#050911"); c.lineWidth = 2; c.beginPath(); c.moveTo(x, -100); c.quadraticCurveTo(x + 30 + 180 * sw, 300, x + 10 + 260 * sw, 680 + 80 * hash(i)); c.stroke(); }
  L(1); cached(c, p, "h22_dp_mid", -300, -300, 1680, 2500, 0.42, (k) => dpMid(k, p));
  // the flower trail (perspective)
  for (let i = 0; i < 130; i++) { const q = Math.pow((i + hash(i * 1.3)) / 130, 0.9), [bx, by] = dtrAt(q), s = dScale(by), w = 90 * s + 3; durianFlower(c, p, bx + (hash(i * 2.7) - 0.5) * 2 * w, by + (hash(i * 5.3) - 0.5) * w * 0.3, 2 + 15 * s, hash(i * 3.1) * TAU, lerp(1, 0.35, q)); }
  if (DK(p)) for (let i = 0; i < 6; i++) { const [bx, by] = dtrAt(0.08 + i * 0.15); A.lowGlow(c, bx, by, 110 * dScale(by) + 20, 26 * dScale(by) + 6, 0.06, "170,186,214"); }
  // ferns lining the trail; the ripple: they part in sequence, away from us, deeper and deeper (o.ripple = position 0..1 along the trail)
  for (let i = 0; i < 22; i++) { const q = 0.06 + (i / 22) * 0.86, [bx, by] = dtrAt(q), s = dScale(by), side = i % 2 ? 1 : -1, near = o.ripple !== undefined ? gs((q - o.ripple) / 0.07, 1) : 0;
    fernClump(c, bx + side * (70 + 140 * s), by + 4, 30 + 170 * s, 0.07 * Math.sin(t * 1.2 + i) * (0.5 + g0), 3500 + i, FERN(p, i), Math.max(1, 2.4 * s), side * 0.5 * near); }
  if (o.walker) { const w = o.walker; groundShadow(c, p, w.x + 0.04 * w.h, w.y + 2, 0.17 * w.h, 0.02 * w.h, 0.35); renggi(c, p, w.x, w.y, w.h, { dir: 1, walk: w.ph, stride: R_STRIDE, idle: { t, seed: RENGGI_SEED, amount: 0.3 } }, t); }
  // life: fireflies + moths at dusk, flowers still falling, leaves, a frog, a cricket, a web catching the light, cicadas, bats over the gap
  if (dusk) { fireflies(c, t, 18, 0, 1080, 900, 1500, 51, 0.4 + 0.6 * cr, 11); for (let i = 0; i < 2; i++) { const q = fmod((t + i * 3.1) / 6, 1); flyer(c, lerp(-100, 1180, q), 520 + 80 * Math.sin(q * 7 + i), 12, 0.5 + 0.5 * Math.sin(t * 12 + i), pc(p, "#1a1c16", "#020308")); } }
  for (let i = 0; i < 5; i++) { const q = fmod(t / 5 + i / 5, 1), [bx, by] = dtrAt(0.1 + i * 0.16); fallingFlower(c, p, bx, by - 900 * dScale(by) - 100, by, q, 3 + 10 * dScale(by), i + 40); }
  for (let i = 0; i < 4; i++) fallLeaf(c, p, t, i + 150, 0, 1080, 200, 1600, 8, 22);
  frog(c, p, 860, 1500, 1.4, t, cr); cricket(c, p, 250, 1640, 24, cr * Math.pow(pos(Math.sin(t * 9)), 2), -0.1);
  web(c, p, 790, 1160, 34, t, 0.35, 0); cicada(c, p, 196, 900, 1.6, t, cr);
  for (let m = 0; m < 4; m++) { const a = t * (1.1 + 0.2 * m) + m * 2; moth(c, p, 600 + Math.cos(a) * 140, 1000 + Math.sin(a * 1.3) * 60, 4, 0.5 + 0.5 * Math.sin(t * 22 + m), Math.sin(a) * 0.6); }
  fogBand(c, p, 1150, 90, (lit(p) ? 0.26 : 0.32) * (0.6 + ms), t * 1.2, 7, -300, 1380);
  fogBand(c, p, 1500, 110, (lit(p) ? 0.16 : 0.22) * (0.6 + ms), t * 0.7, 11, -300, 1380);
  L(1.25); for (let i = 0; i < 9; i++) { const x = -100 + i * 160 + 40 * hash(i * 5); if (Math.abs(x - 500) < 140) continue; fernClump(c, x, 1900 + 160 * hash(i * 3), 230 + 80 * hash(i), 0.06 * Math.sin(t * 0.8 + i) * (0.5 + g0), 3600 + i, pc(p, "#3e4c22", "#02050c"), 2.6); }
  fg(c, p, L, () => { bigLeaf(c, p, 1160, 1980, 440, -Math.PI / 2 - 0.5 + 0.04 * Math.sin(t * 0.6), p.fig); }, 9);
}
const deepLights = (t: number, dusk: boolean, dim = 1): Light[] => dusk
  ? [spot(VP[0] + 200, 300, 1300, 0.22 * dim, DUSK), cone([1250, 100], [520, 1300], 200, 0.2 * dim, DUSK, 0.6), spot(540, 1550, 900, 0.18 * dim, DUSK), spot(VP[0], VP[1], 220, 0.04 + 0.01 * Math.sin(t * 0.7), DUSK)]
  : [spot(300, 200, 1400, 0.42 * dim, AFTER), cone([-150, 100], [560, 1350], 220, 0.32 * dim, AFTER, 0.65), spot(540, 1550, 1000, 0.28 * dim, AFTER)];
function drawFollow(c: C2, p: Pal, _u: number, t: number, L: LayerFn) {
  if (t < F_HU) drawFollowWalk(c, p, t, L);
  else { const ph = fPh(t), h = 150, x = 455 + renggiWalk(ph - fPh(F_HU), h); drawDeepTrail(c, p, L, t, { tod: "pm", walker: { x, y: 1176, h, ph } }); }
  amber(c, p, t, 1);
}
const followLights = (_u: number, t: number): Light[] => {
  if (t >= F_HU) return deepLights(t, false, 0.8);
  const dim = 1 - 0.45 * sst(FA, FB, t), px = fPan(t);
  return [spot(300, 200, 1400, 0.42 * dim, AFTER), cone([-100 - px * 0.2, 0], [700, 1450], 220, 0.36 * dim, AFTER, 0.65), cone([900, -100], [1100, 1400], 160, 0.22 * dim, AFTER, 0.5), spot(fX(t) - px, FLY - 300, 520, 0.24 * dim, AFTER), spot(540, 1650, 900, 0.22 * dim, AFTER)];
};
const followCam = A.cutsCam([
  { a: FA - 0.2, z0: 1.12, z1: 1.16, cx0: 520, cy0: 1080, cx1: 540, cy1: 1070 },
  { a: F_HU, z0: 1.06, z1: 1.08, cx0: 540, cy0: 960, cx1: 545, cy1: 965 },
], FB);

// =================================================================================================
// 4. NOBODY (36.67-40.74): the empty flower trail in the forest at dusk, mist; slow push-in toward the dark depth. [wanita4] the ferns along
//    the trail part one after another, away from us, deeper; then all is still.
// =================================================================================================
const [NA, NB] = SHOT_RANGE("nobody"), N_WA = CUE("wanita4");
const nRipple = (t: number) => (t < N_WA - 0.1 ? -1 : lerp(0.08, 1.1, sst(N_WA - 0.1, N_WA + 2.4, t)));
const nobodyCam = (_u: number, t: number): Cam => ({ z: move(t, NA - 0.2, NB + 0.2, 1.06, 1.42), cx: move(t, NA - 0.2, NB + 0.2, 560, VP[0] + 10), cy: move(t, NA - 0.2, NB + 0.2, 1040, VP[1] + 60), rot: 0 });

// =================================================================================================
// 5. QUESTION (40.74-43.44): back to the hook (scenesA): the orchard edge, the parang in the cut, the flower trail into the gap. A slow
//    pull-back with the heartbeat; it ENDS EXACTLY on hook frame 0 (LOOP).
// =================================================================================================
const [QA, QB] = SHOT_RANGE("question");
const qt = (t: number) => t - QB; // the hook's clock: at the end of the question it reads 0 (= hook frame 0)
const qz = (t: number) => move(t, QA, QB - 0.1, 0, 1);
function drawQuestion(c: C2, p: Pal, _u: number, t: number, L: LayerFn) { A.drawDurianHook(c, p, L, qt(t)); }
const questionLights = (_u: number, t: number): Light[] => { const hp = heartPulse(t); return A.hookLights(qt(t)).map((l) => (l.k === "spot" && l.i > 0.3 ? { ...l, i: l.i + 0.05 * hp } : l)); };
const questionCam = (_u: number, t: number): Cam => {
  const e = A.HOOK_CAM0, q = qz(t), pin: P2 = [700, 990];
  return { z: lerp(1.42, e.z, q) + 0.012 * heartPulse(t) * (1 - q), cx: lerp(pin[0], e.cx, q), cy: lerp(pin[1], e.cy, q), rot: 0 };
};

// ================================================================= assembly
const [ENA, ENB] = SHOT_RANGE("end");
void W; void H; void NOON; void SUNRISE; void settle; void poly; void txt; void puff; void fern; void hi; void durianFruit; void palmFrond; void lalang; void crown; void cone; void litter; void bigLeaf; void trunk; void liana; void cachedBlur; void FERN; void LEAFD; void GRASS; void flyer; void glowDot; void leafS; void specks; void INKL; void shade; void rr; void pos; void gs; void cricketsOn;
const RAW: Shot[] = [
  { name: "road", a: RA, b: RB, draw: drawMap, lights: mapLights, dust: 0.3, amb: () => 0.32, cam: mapCam },
  { name: "police", a: PA, b: PB, draw: (c, p, _u, t, L) => (t < P_ME ? drawBriefing(c, p, t, L) : drawCutting(c, p, t, L)), lights: policeLights, dust: 0.4, amb: (_u, t) => (t < P_ME ? 0.4 : 0.3), cam: policeCam },
  { name: "follow", a: FA, b: FB, draw: drawFollow, lights: followLights, dust: 0.4, amb: (_u, t) => (t < F_HU ? 0.28 - 0.08 * sst(FA, FB, t) : 0.22), cam: followCam },
  { name: "nobody", a: NA, b: NB, draw: (c, p, _u, t, L) => drawDeepTrail(c, p, L, t, { tod: "dusk", ripple: nRipple(t) }), lights: (_u, t) => deepLights(t, true), dust: 0.3, amb: () => 0.17, cam: nobodyCam },
  { name: "question", a: QA, b: QB, draw: drawQuestion, lights: questionLights, dust: 0.45, amb: () => A.HOOK_AMB, cam: questionCam },
  { name: "end", a: ENA, b: ENB, draw: (c) => { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = "#000"; c.fillRect(0, 0, W, H); c.restore(); }, lights: () => [], amb: () => 0, cam: () => ({ z: 1.04, cx: 540, cy: 960, rot: 0 }) },
];
const NAMES = new Set(RAW.map((s) => s.name));
/** hard cuts (found->road, road->police, follow->nobody, question->end; timeline dissolves sit at search, night, found, follow, question) */
export const SHOTS_B: Shot[] = A.chain([...A.RAW_A, ...RAW], ["road", "police", "nobody", "end"]).filter((s) => NAMES.has(s.name));
