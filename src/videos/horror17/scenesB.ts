// Horror17 "Live Terputus" (Tinta Suluh 14), shots B: gone, found, weak, unknown, question, end. QUALITY v2 + analytics rules.
// TRUE REPORT (Sinar Harian, MalaysiaGazette, mStar, 21/6/2026): on 21 June at about 3.03 pm a member of the public found Boss Ojang weak
// in a public toilet near the rope course at Taman Botanikal Ayer Keroh; EMRS gave first aid and took him to hospital. No explanation
// has been reported, so none is shown or hinted: NEVER drawn are ghosts, creatures, faces, shadows of beings. He is a real person: rig
// silhouette, side view, no face close-up; medics and the finder are generic cast; no logos, no readable usernames.
// Every time comes from timeline.json via types.ts (CUE / SHOT_RANGE / breathPhase / heartPulse). In-shot hard cuts land on half frames
// (snap()); the frame straddling a hard shot boundary (search->gone, found->weak) is drawn by the earlier shot (A.chain over A+B).
// "unknown" gets an amber film grade + grain (the open question), done in-shot (types' tint has no amber).
// The question shot reuses scenesA's hook helper (drawLiveHook / hookLights / HOOK_CAM0 / HOOK_AMB) and ends EXACTLY on hook frame 0.
import { C2, Pal } from "../horror1/paint";
import { Shot, Light, Cam, RGB, SHOT_RANGE, CUE, W, H, NOON, MOON, TORCH, move, breathPhase, heartPulse, cricketsOn, flick } from "./types";
import { lit, fg, fogBand, hash, clamp, lerp, gust, box } from "./kit";
import { penduduk, penyelamat, sizeFor, handAnchor } from "./cast";
import * as A from "./scenesA";
import type { LayerFn, P2, Rect } from "./scenesA";

const { TAU, pc, DK, sst, pos, fmod, gs, snap, spot, cone, rr, poly, txt, cached, cachedBlur, glowDot, puff, mothsAt, fireflies, groundShadow, specks, leafS, lalang, palm, INKL, shade } = A;
const SUNC: RGB = [255, 236, 200], BLUE: RGB = [80, 130, 255], REDB: RGB = [255, 60, 40];

// ================================================================= amber film grade for the open question (unknown)
let GRAIN: HTMLCanvasElement | null = null;
function grainCv() {
  if (GRAIN) return GRAIN;
  const g = document.createElement("canvas"); g.width = 360; g.height = 640; const x = g.getContext("2d")!, im = x.createImageData(360, 640);
  for (let i = 0; i < im.data.length; i += 4) { const v = 128 + (hash(i * 0.0173 + 7.1) - 0.5) * 255; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; }
  x.putImageData(im, 0, 0); GRAIN = g; return g;
}
function amber(c: C2, p: Pal, t: number, k = 1) {
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.filter = "none";
  if (lit(p)) { c.globalCompositeOperation = "multiply"; c.fillStyle = `rgb(255,${Math.round(255 - 40 * k)},${Math.round(255 - 90 * k)})`; c.fillRect(0, 0, W, H); }
  else { c.globalCompositeOperation = "lighter"; const lk = c.createRadialGradient(W * 0.5, H * 0.45, 0, W * 0.5, H * 0.45, 900); lk.addColorStop(0, `rgba(120,64,20,${(0.14 + 0.03 * Math.sin(t * 0.7)) * k})`); lk.addColorStop(1, "rgba(120,64,20,0)"); c.fillStyle = lk; c.fillRect(0, 0, W, H); }
  c.globalCompositeOperation = "source-over";
  const vg = c.createRadialGradient(W / 2, H * 0.48, H * 0.25, W / 2, H * 0.5, H * 0.7); vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, `rgba(12,4,0,${0.5 * k})`); c.fillStyle = vg; c.fillRect(0, 0, W, H);
  const f = Math.floor(t * 15), ox = Math.floor(hash(f * 1.7) * 300), oy = Math.floor(hash(f * 2.3) * 500);
  c.globalAlpha = 0.07 * k; c.globalCompositeOperation = "overlay"; c.drawImage(grainCv(), -ox, -oy, W + 900, H + 1500); c.globalAlpha = 1; c.globalCompositeOperation = "source-over";
  c.strokeStyle = pc(p, "rgba(40,20,10,0.22)", "rgba(0,0,0,0.3)"); c.lineWidth = 1.5; c.beginPath(); const hx = 110 + 30 * Math.sin(t * 0.4); c.moveTo(hx, 1520); c.quadraticCurveTo(hx + 20, 1580, hx - 10, 1640); c.stroke(); // film hair
  c.restore();
}

// =================================================================================================
// 1. GONE (22.53-25.73): a) time-lapse over the empty resort: two days pass (sun / moon arcs, light sweeping, clouds racing)
//    b) [hilang] a friend's phone on a table: lock screen days changing, notifications piling up (no names).
// =================================================================================================
const [GA, GB] = SHOT_RANGE("gone"), G_HI = snap(CUE("hilang"));
/** daylight 0..1 during the time-lapse: night -> day -> night -> day */
const dayAt = (t: number) => 0.5 - 0.5 * Math.cos(TAU * clamp((t - GA) / (G_HI - GA)) * 1.5);
const sunPos = (t: number): P2 => { const q = fmod(((t - GA) / (G_HI - GA)) * 1.5 + 0.75, 1); return [lerp(-100, 1180, q), 520 - 380 * Math.sin(Math.PI * q)]; };
function drawGoneLapse(c: C2, p: Pal, t: number, L: LayerFn) {
  const d = dayAt(t), sp = sunPos(t);
  L(0.6); cached(c, p, "h17_who_wide", -200, -200, 1480, 2320, 0.5, (k) => A.whoWide(k, p));
  // sun by day, moon by night; star trails at night (dark pass)
  if (DK(p)) { glowDot(c, sp[0], sp[1], 260, 0.5 * d, "255,230,190"); glowDot(c, 1080 - sp[0], sp[1], 200, 0.3 * (1 - d), "190,210,255");
    c.strokeStyle = `rgba(200,212,240,${0.35 * (1 - d)})`; c.lineWidth = 1.2; for (let i = 0; i < 26; i++) { const r = 200 + hash(i) * 700, a0 = hash(i * 3.3) * TAU + (t - GA) * 0.6; c.beginPath(); c.arc(540, 1200, r, a0, a0 + 0.3); c.stroke(); } }
  c.fillStyle = pc(p, `rgba(250,240,210,${d})`, `rgba(255,236,200,${d})`); c.beginPath(); c.arc(sp[0], sp[1], 30, 0, TAU); c.fill();
  c.fillStyle = pc(p, `rgba(244,240,224,${1 - d})`, `rgba(223,230,244,${1 - d})`); c.beginPath(); c.arc(1080 - sp[0], sp[1], 24, 0, TAU); c.fill();
  for (let i = 0; i < 6; i++) { const x = fmod(hash(i * 2.1) * 1600 + (t - GA) * 900 * (0.6 + 0.4 * hash(i)), 1700) - 300; puff(c, p, x, 120 + i * 60, 160 + 60 * hash(i), 0.3 * (0.4 + 0.6 * d), "240,236,224", "50,64,96"); } // racing clouds
  fogBand(c, p, 900, 90, (lit(p) ? 0.25 : 0.35) * (1 - 0.5 * d), t, 61, -200, 1280);
  L(0.85);
  for (const [x, y, h, sd] of [[140, 1200, 300, 1], [900, 1150, 320, 2], [300, 1700, 360, 3], [860, 1760, 380, 4], [60, 1500, 280, 5], [1000, 1450, 300, 6], [440, 1000, 220, 7], [700, 1020, 240, 8]] as [number, number, number, number][])
    palm(c, p, x, y, h, (hash(sd) - 0.5) * 0.2, 0.16 * Math.sin(t * 4 + sd), sd * 17, pc(p, "#4a4030", "#04070e"), pc(p, "#3e4a26", "#050c16"));
  // shadows of the palms sweeping across the ground with the sun (lit pass shade)
  if (d > 0.05) for (let i = 0; i < 8; i++) { const bx = [140, 900, 300, 860, 60, 1000, 440, 700][i], by = [1200, 1150, 1700, 1760, 1500, 1450, 1000, 1020][i], ang = (sp[0] - 540) / 900; c.save(); c.translate(bx, by); c.rotate(-ang); c.fillStyle = shade(p, 0.18 * d); c.beginPath(); c.ellipse(-160, 6, 160, 18, 0, 0, TAU); c.fill(); c.restore(); }
  for (let i = 0; i < 10; i++) { const q = fmod((t - GA) * 0.9 + i / 10, 1); const bx = lerp(-100, 1180, q), by = 600 + 60 * Math.sin(q * 7 + i) + i * 20, fl0 = Math.sin(t * 14 + i) * 6; c.strokeStyle = pc(p, "#2a2620", "#04060c"); c.lineWidth = 2; c.globalAlpha = 0.4 + 0.6 * d; c.beginPath(); c.moveTo(bx - 9, by - fl0); c.lineTo(bx, by); c.lineTo(bx + 9, by - fl0); c.stroke(); c.globalAlpha = 1; } // birds streaking
  fireflies(c, t, 14, 40, 1040, 900, 1900, 81, (1 - d) * 0.9, 9);
  fogBand(c, p, 1300, 120, (lit(p) ? 0.22 : 0.32) * (1 - 0.4 * d), t * 3, 63, -200, 1280);
  L(1.3); specks(c, p, t, 24, 0, 1080, 300, 1700, 65, 0.25);
  fg(c, p, L, () => { for (let i = 0; i < 6; i++) { c.beginPath(); c.ellipse(i < 3 ? -40 : 1120, 1700 + (i % 3) * 120, 160, 90, 0, 0, TAU); c.fill(); } }, 10);
}
// --- b) the phone on the table
const GPH: Rect = { x: 300, y: 470, w: 480, h: 960 };
const NOTES = ["Ada berita?", "Masih belum jumpa", "Bomba masih cari", "Doakan dia selamat", "Sesiapa nampak dia?", "Dah dua hari...", "Polis dah buat laporan", "Ada sesiapa call dia?"];
const noteAt = (i: number) => G_HI + 0.12 + i * 0.17; // a new notification every 0.17 s
function tableTop(k: C2, p: Pal) {
  const g = k.createLinearGradient(0, -200, 0, 2100); g.addColorStop(0, pc(p, "#8a6a48", "#0c121e")); g.addColorStop(1, pc(p, "#6a4e34", "#070b14")); k.fillStyle = g; k.fillRect(-200, -200, 1480, 2320);
  k.strokeStyle = pc(p, "rgba(40,24,12,0.35)", "rgba(0,0,0,0.4)"); k.lineWidth = 2; for (let i = 0; i < 40; i++) { const y = -200 + i * 60 + 20 * hash(i); k.beginPath(); k.moveTo(-200, y); for (let x = -200; x <= 1280; x += 60) k.lineTo(x, y + 8 * Math.sin(x * 0.01 + i) + 4 * hash(x + i)); k.stroke(); } // wood grain
  k.strokeStyle = pc(p, "rgba(30,18,8,0.6)", "rgba(0,0,0,0.6)"); k.lineWidth = 4; k.beginPath(); for (let i = 0; i < 6; i++) { k.moveTo(-200, -200 + i * 420); k.lineTo(1280, -200 + i * 420); } k.stroke(); // planks
  // a glass of teh o ais (ring stain), keys, a charger cable, crumbs
  k.fillStyle = pc(p, "rgba(60,40,20,0.35)", "rgba(0,0,0,0.35)"); k.beginPath(); k.arc(900, 1640, 92, 0, TAU); k.fill();
  k.fillStyle = pc(p, "#c8a070", "#141c2c"); k.beginPath(); k.arc(900, 1630, 84, 0, TAU); k.fill(); k.fillStyle = pc(p, "#a46a3a", "#0e1424"); k.beginPath(); k.arc(900, 1630, 66, 0, TAU); k.fill();
  k.fillStyle = pc(p, "#e8e0cc", "#2a3450"); for (let i = 0; i < 5; i++) { k.save(); k.translate(880 + 26 * hash(i), 1610 + 26 * hash(i * 3)); k.rotate(hash(i) * 3); k.fillRect(-14, -12, 28, 24); k.restore(); } // ice
  k.strokeStyle = pc(p, "#2a2622", "#03060c"); k.lineWidth = 10; k.beginPath(); k.moveTo(540, 1450); k.bezierCurveTo(560, 1700, 300, 1650, 200, 1900); k.lineTo(150, 2150); k.stroke();
  k.strokeStyle = pc(p, "#b8a878", "#1a2438"); k.lineWidth = 5; k.beginPath(); k.arc(170, 560, 30, 0, TAU); k.stroke(); k.fillStyle = pc(p, "#a89c70", "#18223a"); for (let i = 0; i < 2; i++) { k.save(); k.translate(190 + i * 30, 610 + i * 20); k.rotate(0.6 + i * 0.3); k.fillRect(-8, 0, 16, 90); k.restore(); }
  for (let i = 0; i < 30; i++) { k.fillStyle = pc(p, "#d8c090", "#18223a"); k.fillRect(100 + hash(i * 3.3) * 900, 1500 + hash(i * 5.1) * 400, 4, 3); }
}
function lockScreen(c: C2, R: Rect, t: number, buzz: number) {
  const s = R.w / 480, X = (v: number) => R.x + v * s, Y = (v: number) => R.y + v * s;
  c.save(); rr(c, R.x, R.y, R.w, R.h, 40 * s); c.clip();
  const g = c.createLinearGradient(0, R.y, 0, R.y + R.h); g.addColorStop(0, "rgb(24,30,48)"); g.addColorStop(1, "rgb(10,12,20)"); c.fillStyle = g; c.fillRect(R.x, R.y, R.w, R.h);
  const day2 = t >= G_HI + 0.8, hh = Math.floor(lerp(9, 23, clamp((t - G_HI) / 0.8))) % 24;
  txt(c, day2 ? "Ahad, 21 Jun" : "Sabtu, 20 Jun", X(240), Y(200), 22 * s, "rgba(230,236,246,0.85)", "center", 600);
  txt(c, (day2 ? Math.floor(lerp(7, 14, clamp((t - G_HI - 0.8) / 0.6))) : hh) + ":" + String(Math.floor(fmod(t * 97, 60))).padStart(2, "0"), X(240), Y(270), 84 * s, "rgba(240,244,250,0.95)", "center", 300);
  NOTES.forEach((m, i) => { const a = sst(noteAt(i), noteAt(i) + 0.12, t); if (a < 0.01) return; const k = NOTES.filter((_, j) => noteAt(j) <= t).length - 1 - i, yy = Y(360 + k * 92) - (1 - a) * 40 * s;
    if (yy > R.y + R.h - 20) return; c.globalAlpha = a; c.fillStyle = "rgba(60,66,82,0.85)"; rr(c, X(18), yy, 444 * s, 80 * s, 18 * s); c.fill();
    c.fillStyle = "rgb(37,170,100)"; rr(c, X(32), yy + 14 * s, 26 * s, 26 * s, 7 * s); c.fill(); c.fillStyle = "rgba(220,226,236,0.6)"; rr(c, X(68), yy + 18 * s, (80 + 50 * hash(i)) * s, 10 * s, 5 * s); c.fill();
    txt(c, m, X(68), yy + 55 * s, 21 * s, "rgba(245,248,252,0.95)", "left", 600); txt(c, "kini", X(446), yy + 23 * s, 15 * s, "rgba(200,205,215,0.7)", "right", 600); c.globalAlpha = 1; });
  c.fillStyle = "rgba(255,255,255,0.6)"; rr(c, X(170), Y(930), 140 * s, 6 * s, 3 * s); c.fill();
  c.restore(); void buzz;
}
function drawGonePhone(c: C2, p: Pal, t: number, L: LayerFn) {
  const sw = move(t, G_HI, GB + 0.4, 0, 1);
  L(0.9); cached(c, p, "h17_table", -200, -200, 1480, 2320, 0.5, (k) => tableTop(k, p));
  // window light patch sweeping across the table (day -> evening), dust in it
  if (DK(p)) glowDot(c, lerp(1100, -100, sw), lerp(300, 700, sw), 520, 0.12, "255,220,170");
  for (let i = 0; i < 4; i++) { const a = t * 0.8 + i * 1.7; c.fillStyle = pc(p, "#2a1a10", "#03050a"); c.beginPath(); c.arc(130 + i * 14 + 8 * Math.sin(a), 1760 - fmod(t * 40 + i * 30, 300), 3, 0, TAU); c.fill(); } // ants to the crumbs
  { const q = fmod(t / 1.4, 1); c.strokeStyle = pc(p, `rgba(250,246,236,${0.5 * (1 - q)})`, `rgba(140,160,200,${0.4 * (1 - q)})`); c.lineWidth = 1.2; c.beginPath(); c.ellipse(900, 1630, 20 + q * 40, 20 + q * 40, 0, 0, TAU); c.stroke(); } // condensation drip ring on the teh
  for (let i = 0; i < 3; i++) { const q = fmod(t / 3 + i / 3, 1); c.fillStyle = pc(p, `rgba(250,250,240,${0.4 * (1 - q)})`, `rgba(180,200,240,${0.3 * (1 - q)})`); c.beginPath(); c.arc(860 + 30 * i, 1600 - q * 20, 3, 0, TAU); c.fill(); }
  L(1);
  let buzz = 0; NOTES.forEach((_, i) => { buzz += gs(t - noteAt(i) - 0.05, 0.05); });
  const bx = 3 * Math.sin(t * 90) * clamp(buzz);
  c.save(); c.translate(bx, 0);
  c.fillStyle = shade(p, 0.5); rr(c, GPH.x - 6, GPH.y + 14, GPH.w + 30, GPH.h + 30, 50); c.fill();
  c.fillStyle = pc(p, "#141210", "#000103"); rr(c, GPH.x - 14, GPH.y - 14, GPH.w + 28, GPH.h + 28, 50); c.fill(); c.strokeStyle = pc(p, "#5a5650", "#1a2440"); c.lineWidth = 3; c.stroke();
  if (DK(p)) { lockScreen(c, GPH, t, buzz); glowDot(c, 540, 950, 600, 0.12 + 0.12 * clamp(buzz), "150,190,255"); } else { c.fillStyle = "#000"; rr(c, GPH.x, GPH.y, GPH.w, GPH.h, 40); c.fill(); }
  c.restore();
  specks(c, p, t, 26, 100, 980, 300, 1700, 67, 0.3);
}
function drawGone(c: C2, p: Pal, _u: number, t: number, L: LayerFn) { if (t < G_HI) drawGoneLapse(c, p, t, L); else drawGonePhone(c, p, t, L); }
function goneLights(_u: number, t: number): Light[] {
  if (t < G_HI) { const d = dayAt(t), sp = sunPos(t); return [spot(sp[0], sp[1], 1400, 0.7 * d, SUNC), spot(1080 - sp[0], sp[1], 1000, 0.3 * (1 - d), MOON), spot(540, 1300, 1200, 0.15 + 0.3 * d, d > 0.5 ? NOON : MOON)]; }
  const sw = move(t, G_HI, GB + 0.4, 0, 1); return [spot(540, 950, 760, 0.5, A.SCREENC), spot(lerp(1100, -100, sw), lerp(300, 700, sw), 900, 0.4, [255, 214, 160])];
}
const goneAmb = (_u: number, t: number) => (t < G_HI ? lerp(0.08, 0.5, dayAt(t)) : 0.14);
const goneCam = A.cutsCam([{ a: GA, z0: 1.05, z1: 1.1, cx0: 540, cy0: 1050, cx1: 540, cy1: 1020 }, { a: G_HI, z0: 1.12, z1: 1.2, cx0: 540, cy0: 960, cx1: 540, cy1: 940 }], GB);

// =================================================================================================
// 2. FOUND (25.73-31.49): Taman Botanikal Ayer Keroh by day. a) tilt down from a rope course (platforms, cables, net bridge; no logo)
//    to a small public toilet block b) [jumpa] a member of the public at the toilet door, looking in c) [tandas2] inside: the flickering
//    tube, a cubicle door ajar, the man sitting weak on the floor (side view, slumped) d) [skytrex] wide of the park.
// =================================================================================================
const [FA, FB] = SHOT_RANGE("found"), F_JU = snap(CUE("jumpa")), F_T2 = snap(CUE("tandas2")), F_SK = snap(CUE("skytrex"));
const TB = { x: 560, y: 1500, w: 440, h: 300 }; // toilet block in the park view
function bigTree(k: C2, p: Pal, x: number, y: number, h: number, w: number, seed: number) {
  const bark = pc(p, ["#8a7a62", "#7a6a52", "#9a8a6e"][seed % 3], ["#0c1220", "#0a0f1a", "#0e1424"][seed % 3]);
  k.fillStyle = bark; k.beginPath(); k.moveTo(x - w * 1.8, y); k.quadraticCurveTo(x - w * 0.6, y - h * 0.08, x - w * 0.5, y - h * 0.2); k.lineTo(x - w * 0.42, y - h); k.lineTo(x + w * 0.42, y - h); k.lineTo(x + w * 0.5, y - h * 0.2); k.quadraticCurveTo(x + w * 0.6, y - h * 0.08, x + w * 1.8, y); k.closePath(); k.fill(); // buttress trunk
  k.strokeStyle = INKL(p, 0.5); k.lineWidth = 2; k.beginPath(); for (let i = 0; i < 9; i++) { const xx = x - w * 0.4 + (i / 8) * w * 0.8; k.moveTo(xx, y - h); k.lineTo(xx + 6 * Math.sin(i), y - h * 0.15); } k.stroke();
  k.fillStyle = shade(p, 0.25); k.fillRect(x + w * 0.1, y - h, w * 0.34, h * 0.85);
  for (let i = 0; i < 12; i++) { k.fillStyle = pc(p, "#7a8a50", "#081220"); k.beginPath(); k.ellipse(x - w * 0.4 + hash(seed + i) * w * 0.8, y - h * 0.2 - hash(seed * 2 + i) * h * 0.7, 10, 18, 0, 0, TAU); k.fill(); } // moss / epiphytes
}
function park(k: C2, p: Pal) {
  const g = k.createLinearGradient(0, -400, 0, 1300); g.addColorStop(0, pc(p, "#4e5242", "#0a1424")); g.addColorStop(0.45, pc(p, "#8a8c76", "#16243e")); g.addColorStop(0.75, pc(p, "#c8c8b0", "#1a2a48")); g.addColorStop(1, pc(p, "#d8d4bc", "#22304e")); k.fillStyle = g; k.fillRect(-200, -400, 1480, 1700);
  for (let i = 0; i < 40; i++) { k.fillStyle = pc(p, ["#5e7238", "#6e8040", "#4e6230"][i % 3], ["#06101c", "#081422", "#050c18"][i % 3]); k.beginPath(); k.arc(-200 + hash(i * 3.1) * 1480, -380 + hash(i * 1.7) * 700, 90 + 90 * hash(i * 2.3), 0, TAU); k.fill(); } // canopy
  for (let i = 0; i < 14; i++) { k.fillStyle = pc(p, "#8a9a5a", "#0a1626"); k.beginPath(); k.arc(-200 + hash(i * 5.1) * 1480, 500 + hash(i * 2.7) * 300, 60 + 60 * hash(i), 0, TAU); k.fill(); } // far crowns
  for (const [x, w, s] of [[120, 70, 1], [480, 60, 2], [860, 80, 3], [1080, 50, 4], [-120, 60, 5]] as [number, number, number][]) bigTree(k, p, x, 1520, 2000, w, s);
  // rope course: platforms around trunks, cables, net bridge, rungs, a zipline down to the right
  const plat = (x: number, y: number) => { k.fillStyle = pc(p, "#9a7a50", "#0f1626"); k.fillRect(x - 110, y, 220, 18); k.strokeStyle = pc(p, "#5a4a32", "#04070e"); k.lineWidth = 4; k.beginPath(); k.moveTo(x - 110, y + 18); k.lineTo(x - 40, y + 70); k.moveTo(x + 110, y + 18); k.lineTo(x + 40, y + 70); k.moveTo(x - 110, y); k.lineTo(x - 110, y - 70); k.moveTo(x + 110, y); k.lineTo(x + 110, y - 70); k.moveTo(x - 110, y - 70); k.lineTo(x + 110, y - 70); k.stroke(); };
  plat(120, 380); plat(480, 300); plat(860, 420);
  k.strokeStyle = pc(p, "#3a3430", "#02040a"); k.lineWidth = 3; k.beginPath(); k.moveTo(230, 310); k.lineTo(370, 230); k.moveTo(230, 378); k.quadraticCurveTo(300, 380, 370, 300); k.moveTo(590, 230); k.lineTo(750, 350); k.moveTo(590, 300); k.quadraticCurveTo(670, 380, 750, 418); k.moveTo(970, 350); k.lineTo(1300, 900); k.stroke();
  k.strokeStyle = pc(p, "#6a5a40", "#0a0e18"); k.lineWidth = 2; k.beginPath(); for (let i = 0; i < 10; i++) { const q = i / 9, x = lerp(590, 750, q), y0 = lerp(230, 350, q), y1 = lerp(300, 418, q) + 30 * Math.sin(q * Math.PI); k.moveTo(x, y0); k.lineTo(x, y1); } for (let j = 0; j < 4; j++) { k.moveTo(590, 240 + j * 18); k.quadraticCurveTo(670, 300 + j * 18 + 30, 750, 360 + j * 16); } k.stroke(); // net bridge
  k.lineWidth = 5; k.beginPath(); for (let i = 0; i < 7; i++) { const q = i / 6, x = lerp(230, 370, q), y = lerp(378, 300, q) + 18 * Math.sin(q * Math.PI); k.moveTo(x - 14, y); k.lineTo(x + 14, y); } k.stroke(); // rungs
  // ground: path, lawn, signboard (blank), bench, bins, ferns
  const lg = k.createLinearGradient(0, 1300, 0, 2100); lg.addColorStop(0, pc(p, "#8a9a5c", "#0a1424")); lg.addColorStop(1, pc(p, "#6a7a46", "#070e1a")); k.fillStyle = lg; k.fillRect(-200, 1300, 1480, 820);
  k.fillStyle = pc(p, "#b8ac8c", "#121a2a"); poly(k, [[300, 2100], [540, 1560], [640, 1560], [900, 2100]]); k.fill();
  for (let i = 0; i < 160; i++) lalang(k, -200 + hash(i * 2.9) * 1480, 1320 + hash(i * 4.3) * 780, 20 + 30 * hash(i), (hash(i * 7) - 0.5) * 0.3, i + 900, pc(p, "#6a7440", "#0a1424"), 1.5);
  for (let i = 0; i < 260; i++) { k.fillStyle = pc(p, ["#a07a48", "#8a6438", "#b8945a"][i % 3], "#0c0e18"); k.beginPath(); k.ellipse(-200 + hash(i * 1.37) * 1480, 1320 + hash(i * 2.71) * 780, 7, 3, hash(i) * 3, 0, TAU); k.fill(); }
  // toilet block: tiled roof, two doors with pictograms, louvres, a wash basin outside, a tap
  box(k, p, TB.x, TB.y - TB.h, TB.w, TB.h, pc(p, "#d8d0b8", "#141c2e"), 0.25, 301, 0.8, 3);
  k.fillStyle = pc(p, "#9a5a3a", "#0e1220"); poly(k, [[TB.x - 40, TB.y - TB.h], [TB.x + TB.w / 2, TB.y - TB.h - 120], [TB.x + TB.w + 40, TB.y - TB.h]]); k.fill();
  k.strokeStyle = INKL(p, 0.6); k.lineWidth = 2; k.beginPath(); for (let i = 1; i < 5; i++) { const yy = TB.y - TB.h - 120 + i * 24, hw = (i / 5) * (TB.w / 2 + 40); k.moveTo(TB.x + TB.w / 2 - hw, yy); k.lineTo(TB.x + TB.w / 2 + hw, yy); } k.stroke();
  for (const dx of [60, 280]) { k.fillStyle = pc(p, "#2a2622", "#020408"); k.fillRect(TB.x + dx, TB.y - 220, 100, 220); k.fillStyle = pc(p, "#e8e4d4", "#1e2840"); k.fillRect(TB.x + dx + 30, TB.y - 270, 40, 40); }
  k.fillStyle = pc(p, "#2a2622", "#0a0e18"); k.beginPath(); k.arc(TB.x + 110, TB.y - 260, 6, 0, TAU); k.fill(); k.fillRect(TB.x + 106, TB.y - 254, 8, 16); k.beginPath(); k.arc(TB.x + 330, TB.y - 260, 6, 0, TAU); k.fill(); poly(k, [[TB.x + 330, TB.y - 254], [TB.x + 322, TB.y - 238], [TB.x + 338, TB.y - 238]]); k.fill(); // pictograms
  k.strokeStyle = INKL(p, 0.8); k.lineWidth = 3; k.beginPath(); for (let i = 0; i < 5; i++) { k.moveTo(TB.x + 180, TB.y - 270 + i * 12); k.lineTo(TB.x + 260, TB.y - 270 + i * 12); } k.stroke(); // louvres
  box(k, p, TB.x + 175, TB.y - 110, 90, 30, pc(p, "#c8c0a8", "#18223a"), 0, 303, 0.8, 2);
  box(k, p, 160, 1430, 160, 90, pc(p, "#b8ae92", "#141c2e"), 0.2, 305, 0.8, 3); k.fillStyle = pc(p, "#3a2e22", "#03050a"); k.fillRect(170, 1520, 10, 60); k.fillRect(300, 1520, 10, 60); // blank signboard
  k.fillStyle = pc(p, "#6a7a46", "#0a1626"); rr(k, 940, 1480, 60, 80, 8); k.fill(); // bin
  k.fillStyle = pc(p, "#8a6a48", "#0f1626"); k.fillRect(20, 1600, 220, 18); k.fillRect(30, 1618, 12, 40); k.fillRect(218, 1618, 12, 40); // bench
}
function drawPark(c: C2, p: Pal, t: number, L: LayerFn) {
  const g0 = gust(t);
  L(0.8); cached(c, p, "h17_park", -200, -400, 1480, 2520, 0.5, (k) => park(k, p));
  // sun flecks in the canopy, swaying leaves, cable sway, a hornbill flying, butterflies, falling leaves, squirrels
  if (DK(p)) for (let i = 0; i < 10; i++) glowDot(c, hash(i * 3.3) * 1080, -200 + hash(i * 5.1) * 600, 50, 0.2 + 0.15 * Math.sin(t * 1.3 + i), "255,240,200");
  for (let i = 0; i < 14; i++) { const x = hash(i * 7.1) * 1080, y = -300 + hash(i * 4.3) * 700, a = 0.4 * Math.sin(t * 1.1 + i) * (0.5 + g0); leafS(c, x, y, 40, Math.PI / 2 + a, 10, pc(p, "#6e8040", "#081422")); }
  { const sg = 8 * Math.sin(t * 0.9) * (0.5 + g0); c.strokeStyle = pc(p, "#3a3430", "#02040a"); c.lineWidth = 3; c.beginPath(); c.moveTo(970, 350); c.quadraticCurveTo(1130, 620 + sg, 1300, 900); c.stroke(); }
  { const q = fmod(t / 7, 1), bx = lerp(-150, 1250, q), by = 140 + 40 * Math.sin(q * 5), up = Math.sin(t * 4) * 14; c.fillStyle = pc(p, "#1e1a16", "#03050b"); c.beginPath(); c.ellipse(bx, by, 30, 9, 0, 0, TAU); c.fill(); c.beginPath(); c.moveTo(bx - 8, by); c.quadraticCurveTo(bx, by - 30 - up, bx + 14, by - 4); c.fill(); c.fillStyle = pc(p, "#c8682a", "#0a0c14"); c.beginPath(); c.ellipse(bx + 34, by - 4, 12, 4, 0.2, 0, TAU); c.fill(); }
  for (let i = 0; i < 6; i++) { const a = t * 0.9 + i * 2; const x = 200 + i * 140 + 60 * Math.sin(a), y = 1300 + 80 * Math.sin(a * 1.3 + i), f = Math.abs(Math.sin(t * 9 + i)); c.fillStyle = pc(p, ["#d8a030", "#e8e0c0", "#c06030"][i % 3], "#2a3048"); c.beginPath(); c.ellipse(x - 5 * f, y, 6 * f + 1, 8, 0.3, 0, TAU); c.ellipse(x + 5 * f, y, 6 * f + 1, 8, -0.3, 0, TAU); c.fill(); }
  for (let i = 0; i < 8; i++) { const q = fmod(t / (6 + 2 * hash(i)) + hash(i * 3.3), 1), x = hash(i * 1.3) * 1080 + 60 * Math.sin(q * 9 + i), y = lerp(-100, 1600, q); c.globalAlpha = clamp(Math.min(q * 6, (1 - q) * 6)); leafS(c, x, y, 18, 1.2 * Math.sin(q * 11 + i), 5, pc(p, "#a07a48", "#0e1220")); c.globalAlpha = 1; }
  { const q = fmod(t / 5, 1), sx = lerp(860, 900, Math.sin(q * TAU) * 0.5 + 0.5), sy = lerp(1300, 700, Math.abs(Math.sin(q * Math.PI))); c.fillStyle = pc(p, "#5a4030", "#05070d"); c.beginPath(); c.ellipse(sx, sy, 8, 16, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(sx + 4, sy + 18, 4, 12, 0.4, 0, TAU); c.fill(); } // squirrel on the trunk
  for (let i = 0; i < 14; i++) lalang(c, 520 + i * 40, 1520 + 10 * hash(i), 28 + 20 * hash(i), 0.2 * Math.sin(t * 1.3 + i) * (0.5 + g0), 950 + i, pc(p, "#6a7440", "#0a1424"), 1.6);
  fogBand(c, p, 900, 120, lit(p) ? 0.2 : 0.28, t, 71, -200, 1280);
  L(1); specks(c, p, t, 30, 0, 1080, 300, 1800, 73, 0.35);
}
function drawFound(c: C2, p: Pal, _u: number, t: number, L: LayerFn) {
  if (t >= F_T2 && t < F_SK) { // c) inside: the tube, the cubicle, the man sitting weak on the floor
    A.drawToilet(c, p, t, L);
    L(1); const MH = sizeFor("adult", "medium") * 0.78;
    groundShadow(c, p, 860, 1500, 0.2 * MH, 0.025 * MH, 0.45);
    A.ojang(c, p, 900, 1500, MH, { dir: -1, breath: t * 1.4 }, t, { act: "slump", weak: 0.9 });
    specks(c, p, t, 20, 600, 1080, 900, 1500, 77, 0.3);
    return;
  }
  drawPark(c, p, t, L);
  if (t >= F_JU && t < F_T2) { // b) the finder at the toilet door
    L(1); const FH = sizeFor("adult", "wide") * 0.5; groundShadow(c, p, TB.x + 30, TB.y + 2, 0.15 * FH, 0.02 * FH, 0.35);
    penduduk(c, p, TB.x + 30, TB.y, FH, p.fig, { dir: 1, lean: 0.06 + 0.04 * Math.sin(t * 0.6), head: 0.06 }, { t, seed: 7, act: "listen" });
  }
  L(1.5); fg(c, p, L, () => { for (let i = 0; i < 5; i++) { c.beginPath(); c.ellipse(i < 3 ? -60 : 1140, 300 + i * 260, 140, 220, 0, 0, TAU); c.fill(); } }, 12);
}
function foundLights(_u: number, t: number): Light[] {
  if (t >= F_T2 && t < F_SK) return A.toiletLights(t);
  const dap = (k: number) => 0.2 + 0.08 * Math.sin(t * 0.9 + k);
  return [spot(800, -200, 1600, 0.7, NOON), spot(540, 1500, 1100, 0.4, NOON), spot(300, 1200, 300, dap(1), SUNC), spot(780, 1350, 260, dap(2), SUNC), spot(150, 1650, 220, dap(3), SUNC)];
}
const foundCam = A.cutsCam([
  { a: FA, z0: 1.45, z1: 1.4, cx0: 540, cy0: 520, cx1: 600, cy1: 1180 },
  { a: F_JU, z0: 1.9, z1: 1.98, cx0: TB.x + 150, cy0: TB.y - 230, cx1: TB.x + 160, cy1: TB.y - 230 },
  { a: F_T2, z0: 1.12, z1: 1.18, cx0: 640, cy0: 1180, cx1: 660, cy1: 1200 },
  { a: F_SK, z0: 1.05, z1: 1.09, cx0: 540, cy0: 900, cx1: 540, cy1: 880 },
], FB);

// =================================================================================================
// 3. WEAK (31.49-35.67): a) EMRS medics beside him on a stretcher outside the toilet block (blanket, oxygen bag)
//    b) [kecemasan] the ambulance (no logos) at the park road, rear doors open, the stretcher rolled in c) [hospital] it pulls away, beacons.
// =================================================================================================
const [EA, EB] = SHOT_RANGE("weak"), E_KE = snap(CUE("kecemasan")), E_HO = snap(CUE("hospital"));
const MEDIC = (p: Pal) => pc(p, "#22365e", p.fig);
function stretcher(c: C2, p: Pal, x: number, y: number, L0: number, legs = true) {
  const dk = pc(p, "#2a2622", "#02040a");
  if (legs) { c.strokeStyle = dk; c.lineWidth = 6; c.beginPath(); c.moveTo(x - L0 * 0.4, y - 110); c.lineTo(x - L0 * 0.3, y - 10); c.moveTo(x + L0 * 0.4, y - 110); c.lineTo(x + L0 * 0.3, y - 10); c.moveTo(x - L0 * 0.4, y - 10); c.lineTo(x + L0 * 0.4, y - 10); c.stroke();
    c.fillStyle = dk; for (const wx of [-0.33, 0.33]) { c.beginPath(); c.arc(x + wx * L0, y - 6, 10, 0, TAU); c.fill(); } }
  c.fillStyle = pc(p, "#d8d4c8", "#1a2438"); rr(c, x - L0 / 2, y - 130, L0, 22, 8); c.fill(); c.strokeStyle = dk; c.lineWidth = 3; c.stroke();
}
export function ambulance(c: C2, p: Pal, x: number, y: number, s: number, doors: number, t: number, beacon: number) {
  const body = pc(p, "#ece8dc", "#141e34"), dk = pc(p, "#1e1a18", "#02040a");
  c.save(); c.translate(x, y); c.scale(s, s);
  c.fillStyle = body; c.beginPath(); c.moveTo(-420, -40); c.lineTo(-420, -380); c.lineTo(180, -380); c.lineTo(260, -260); c.lineTo(400, -230); c.lineTo(410, -40); c.closePath(); c.fill(); c.strokeStyle = p.ink; c.lineWidth = 3; c.stroke();
  c.fillStyle = pc(p, "#3a4048", "#0a1424"); poly(c, [[195, -360], [255, -262], [180, -262], [180, -360]]); c.fill(); c.fillRect(-300, -330, 120, 70);
  c.fillStyle = pc(p, "#e07a2a", "#2a1a14"); c.fillRect(-420, -190, 830, 34); c.fillStyle = pc(p, "#2a5aa8", "#0c1a3a"); c.fillRect(-420, -150, 830, 16); // stripes (no text)
  c.fillStyle = pc(p, "#c83a2a", "#2a1420"); c.fillRect(-40, -320, 24, 80); c.fillRect(-68, -292, 80, 24); // plain cross panel
  c.fillStyle = dk; for (const wx of [-280, 250]) { c.beginPath(); c.arc(wx, -40, 56, 0, TAU); c.fill(); c.fillStyle = pc(p, "#8a867a", "#1a2236"); c.beginPath(); c.arc(wx, -40, 24, 0, TAU); c.fill(); c.fillStyle = dk; }
  c.fillRect(-200, -400, 200, 20); // light bar
  if (doors > 0.01) { c.fillStyle = pc(p, "#1a1814", "#000104"); c.fillRect(-418, -372, 26, 326); const dw = 150 * doors; c.fillStyle = body; c.fillRect(-420 - dw, -372, dw, 326); c.strokeStyle = p.ink; c.lineWidth = 2; c.strokeRect(-420 - dw, -372, dw, 326); c.fillStyle = pc(p, "#3a4048", "#0a1424"); c.fillRect(-420 - dw * 0.8, -340, dw * 0.6, 80); } // rear door swung open (edge-on)
  c.restore();
  if (DK(p) && beacon > 0) { const a = Math.pow(pos(Math.sin(t * 8)), 3), b = Math.pow(pos(Math.sin(t * 8 + Math.PI)), 3); glowDot(c, x - 170 * s, y - 392 * s, 120 * s, 0.8 * a * beacon, "80,130,255"); glowDot(c, x - 30 * s, y - 392 * s, 120 * s, 0.8 * b * beacon, "255,60,40");
    c.fillStyle = `rgba(150,190,255,${0.9 * a * beacon})`; c.fillRect(x - 190 * s, y - 400 * s, 60 * s, 20 * s); c.fillStyle = `rgba(255,120,100,${0.9 * b * beacon})`; c.fillRect(x - 60 * s, y - 400 * s, 60 * s, 20 * s); glowDot(c, x + 400 * s, y - 120 * s, 60 * s, 0.6, "255,240,210"); }
}
const AS = 0.75;
const ambX = (t: number) => (t < E_HO ? 720 : 720 + move(t, E_HO, EB + 0.6, 0, 900) * (0.5 + 0.5 * clamp((t - E_HO) / 1.2)));
function roadScene(k: C2, p: Pal) {
  park(k, p);
  k.fillStyle = pc(p, "#7a766a", "#0a101c"); k.fillRect(-200, 1560, 1480, 260); k.strokeStyle = pc(p, "#e8e0c4", "#1e2840"); k.lineWidth = 6; k.setLineDash([60, 50]); k.beginPath(); k.moveTo(-200, 1700); k.lineTo(1280, 1700); k.stroke(); k.setLineDash([]);
  k.fillStyle = pc(p, "#b8b09a", "#121a2c"); k.fillRect(-200, 1545, 1480, 18); k.fillRect(-200, 1818, 1480, 18);
}
function drawWeak(c: C2, p: Pal, _u: number, t: number, L: LayerFn) {
  const g0 = gust(t);
  if (t < E_KE) { // a) outside the toilet block: stretcher, two medics, oxygen bag
    L(0.7); cachedBlur(c, p, "h17_park_b", -200, -400, 1480, 2520, 0.4, 5, (k) => park(k, p));
    for (let i = 0; i < 10; i++) { const x = hash(i * 7.1) * 1080, y = -100 + hash(i * 4.3) * 600, a = 0.4 * Math.sin(t * 1.1 + i) * (0.5 + g0); leafS(c, x, y, 50, Math.PI / 2 + a, 12, pc(p, "#6e8040", "#081422")); }
    fogBand(c, p, 1100, 110, lit(p) ? 0.18 : 0.25, t, 81, -200, 1280);
    L(1); const MH = sizeFor("adult", "wide") * 1.1, gy = 1500;
    groundShadow(c, p, 540, gy + 4, 300, 26, 0.4);
    stretcher(c, p, 540, gy, 640);
    A.ojang(c, p, 540, gy - 130, MH * 0.82, { dir: -1, breath: t * 1.3 }, t, { act: "lie", weak: 0.85 });
    c.fillStyle = pc(p, "#c8d4dc", "#1a2a44"); rr(c, 470, gy - 170, 330, 50, 18); c.fill(); c.strokeStyle = INKL(p, 0.6); c.lineWidth = 2; c.stroke(); // blanket over the legs
    penyelamat(c, p, 230, gy + 30, MH, MEDIC(p), { dir: 1, lean: 0.25, head: 0.35, gripF: "open", reachF: [400, gy - 160], gripB: "open", reachB: [430, gy - 150 + 4 * Math.sin(t * 1.2)] }, { t, seed: 51, act: "stand" });
    penyelamat(c, p, 860, gy + 30, MH, MEDIC(p), { dir: -1 }, { t, seed: 52, act: "radio" });
    box(c, p, 120, gy - 40, 130, 80, pc(p, "#e07a2a", "#2a1a14"), 0.2, 501, 0.8, 3); c.fillStyle = pc(p, "#f4f0e4", "#3a4a6a"); c.fillRect(175, gy - 30, 20, 56); c.fillRect(157, gy - 12, 56, 20); // kit bag
    c.strokeStyle = pc(p, "#3a6a5a", "#0a1a1a"); c.lineWidth = 4; c.beginPath(); c.moveTo(250, gy - 10); c.bezierCurveTo(330, gy - 60, 330, gy - 160, 390, gy - 180); c.stroke(); // oxygen tube
    { const sq = 0.5 + 0.5 * Math.sin(t * 2.2); c.fillStyle = pc(p, "rgba(220,236,240,0.7)", "rgba(80,120,170,0.6)"); c.beginPath(); c.ellipse(300, gy - 70, 26 + 6 * sq, 18 + 4 * sq, 0, 0, TAU); c.fill(); } // oxygen bag breathing
    for (let i = 0; i < 6; i++) { const a = t * 1.7 + i * 1.9; c.fillStyle = pc(p, "#2a2620", "#b0b8c8"); c.beginPath(); c.arc(900 + 40 * Math.cos(a), 1250 + 30 * Math.sin(a * 1.3), 2, 0, TAU); c.fill(); }
    specks(c, p, t, 26, 0, 1080, 400, 1800, 83, 0.35);
    fg(c, p, L, () => { for (let i = 0; i < 5; i++) { c.beginPath(); c.ellipse(i < 3 ? -60 : 1140, 400 + i * 260, 140, 220, 0, 0, TAU); c.fill(); } }, 12);
    return;
  }
  // b/c) the park road with the ambulance
  L(0.75); cached(c, p, "h17_road", -200, -400, 1480, 2520, 0.5, (k) => roadScene(k, p));
  for (let i = 0; i < 12; i++) { const x = hash(i * 7.1) * 1080, y = -200 + hash(i * 4.3) * 700, a = 0.4 * Math.sin(t * 1.1 + i) * (0.5 + g0); leafS(c, x, y, 40, Math.PI / 2 + a, 10, pc(p, "#6e8040", "#081422")); }
  fogBand(c, p, 1000, 110, lit(p) ? 0.16 : 0.24, t, 85, -200, 1280);
  for (let i = 0; i < 16; i++) lalang(c, -100 + i * 80, 1550, 30 + 20 * hash(i), 0.2 * Math.sin(t * 1.3 + i) * (0.5 + g0), 990 + i, pc(p, "#6a7440", "#0a1424"), 1.6);
  L(1); const ax = ambX(t), doors = t < E_HO ? 1 - move(t, E_HO - 0.45, E_HO - 0.1, 0, 1) : 0;
  groundShadow(c, p, ax, 1712, 430 * AS, 22, 0.45);
  ambulance(c, p, ax, 1700, AS, doors, t, 1);
  if (t < E_HO) { const rx = move(t, E_KE, E_HO - 0.5, 0, 1), rear = ax - 420 * AS, sx = lerp(-80, rear - 120, rx); const MH = sizeFor("adult", "wide");
    c.save(); c.beginPath(); c.rect(-400, 0, rear + 400, 2200); c.clip(); stretcher(c, p, sx, 1700, 400, rx < 0.95); A.ojang(c, p, sx, 1570, MH * 0.62, { dir: -1, breath: t * 1.3 }, t, { act: "lie", weak: 0.85 }); c.fillStyle = pc(p, "#c8d4dc", "#1a2a44"); rr(c, sx - 40, 1545, 230, 34, 12); c.fill(); c.restore();
    penyelamat(c, p, sx - 250, 1730, MH, MEDIC(p), { dir: 1, walk: (t - E_KE) * 5, stride: 0.5, gripF: "fist", reachF: [sx - 190, 1580], gripB: "fist", reachB: [sx - 180, 1590] }, { t, seed: 53, act: "stand" });
  }
  else for (let i = 0; i < 8; i++) { const q = fmod((t - E_HO) * 0.9 + i / 8, 1); puff(c, p, ax - 420 * AS - q * 300, 1690 - q * 40, 30 + 80 * q, 0.3 * (1 - q), "230,224,206", "80,90,110"); } // dust + exhaust behind
  for (let i = 0; i < 10; i++) { const q = fmod(t / 3 + i / 10, 1), sw = t >= E_HO ? 1 : 0.3; c.globalAlpha = clamp(Math.min(q * 5, (1 - q) * 5)); leafS(c, ax - 500 + q * 300 * sw + 200 * hash(i), 1690 - 200 * Math.sin(q * Math.PI) * sw - 30 * hash(i * 2), 16, q * 9 + i, 5, pc(p, "#a07a48", "#0e1220")); c.globalAlpha = 1; } // leaves stirred
  specks(c, p, t, 24, 0, 1080, 400, 1800, 87, 0.3);
}
function weakLights(_u: number, t: number): Light[] {
  const base = [spot(800, -200, 1600, 0.7, NOON), spot(540, 1500, 1100, 0.4, NOON)];
  if (t < E_KE) return [...base, spot(540, 1350, 400, 0.2, SUNC)];
  const ax = ambX(t), a = Math.pow(pos(Math.sin(t * 8)), 3), b = Math.pow(pos(Math.sin(t * 8 + Math.PI)), 3);
  return [...base, spot(ax - 170 * AS, 1700 - 392 * AS, 500, 0.35 * a, BLUE), spot(ax - 30 * AS, 1700 - 392 * AS, 500, 0.35 * b, REDB)];
}
const weakCam = A.cutsCam([
  { a: EA, z0: 1.12, z1: 1.18, cx0: 540, cy0: 1440, cx1: 530, cy1: 1450 },
  { a: E_KE, z0: 1.12, z1: 1.16, cx0: 400, cy0: 1500, cx1: 430, cy1: 1490 },
  { a: E_HO, z0: 1.1, z1: 1.08, cx0: 580, cy0: 1490, cx1: 720, cy1: 1480 },
], EB);

// =================================================================================================
// 4. UNKNOWN (35.67-40.17): back in the empty corridor at night (amber grade, grain). His frozen live frame hangs in the air, breathing
//    slowly with the breath bed; dust drifts through it. No text, no figure: the question is left open.
// =================================================================================================
const [UA, UB] = SHOT_RANGE("unknown");
const UFR: Rect = { x: 300, y: 520, w: 480, h: 910 };
function drawUnknown(c: C2, p: Pal, _u: number, t: number, L: LayerFn) {
  const br = Math.sin(breathPhase(t));
  L(0.85); A.drawCorridor(c, p, A.HCOR, "h17_hk_cor", t, null);
  fogBand(c, p, 900, 120, lit(p) ? 0.22 : 0.32, t, 91, -200, 1280);
  L(1);
  const fy = 6 * br, rot = 0.012 * Math.sin(t * 0.4);
  c.save(); c.translate(540, 975 + fy); c.rotate(rot); c.translate(-540, -975);
  if (DK(p)) glowDot(c, 540, 975, 700, 0.22 + 0.04 * br, "150,180,240");
  c.fillStyle = pc(p, "#141210", "#000103"); rr(c, UFR.x - 12, UFR.y - 12, UFR.w + 24, UFR.h + 24, 40); c.fill();
  c.save(); rr(c, UFR.x, UFR.y, UFR.w, UFR.h, 30); c.clip(); c.fillStyle = "#000"; c.fillRect(UFR.x, UFR.y, UFR.w, UFR.h);
  const s = UFR.w / A.HS.w; c.save(); c.translate(UFR.x, UFR.y); c.scale(s, s); c.translate(-A.HS.x, -A.HS.y); A.drawCorridor(c, p, A.HCOR, "h17_hk_cor", A.HOOK_TERP, A.hookAim(A.HOOK_TERP)); c.restore();
  c.fillStyle = pc(p, "rgba(40,36,32,0.35)", "rgba(0,0,6,0.4)"); c.fillRect(UFR.x, UFR.y, UFR.w, UFR.h);
  c.restore();
  if (DK(p)) A.liveUI(c, UFR, A.HOOK_TERP + 2, { live: 0, frozen: 0, tSwitch: -99, viewers: 1420, hearts: 0, clock: "9:03" });
  c.restore();
  // moths drawn to the frozen screen, dust through it
  mothsAt(c, p, 540, 900 + fy, 300, 5, t, 41, 6);
  specks(c, p, t, 40, 150, 930, 400, 1600, 93, 0.4);
  L(1.4); fg(c, p, L, () => { c.fillRect(-40, -300, 70, 2500); c.fillRect(1070, -300, 60, 2500); }, 10);
  amber(c, p, t, 1);
}
const unknownLights = (_u: number, t: number): Light[] => { const br = Math.sin(breathPhase(t)); return [spot(540, 975, 820, 0.62 + 0.06 * br, A.SCREENC), spot(540, 900, 400, 0.4, MOON), cone([540, 1300], [540, 1700], 300, 0.3, A.SCREENC, 0.4)]; };
const unknownCam = (_u: number, t: number): Cam => ({ z: move(t, UA, UB, 1.06, 1.2) + 0.008 * Math.sin(breathPhase(t)), cx: 540, cy: move(t, UA, UB, 980, 960), rot: 0 });

// =================================================================================================
// 5. QUESTION (40.17-44.92): back to the hook (scenesA): the phone in the dark, his live stream, comments scrolling. A slow pull-back with
//    the heartbeat; it ENDS on hook frame 0 (LOOP). scenesA contract: drawLiveHook(c, p, L, t), hookLights(t), HOOK_CAM0, HOOK_AMB.
// =================================================================================================
const [QUA, QUB] = SHOT_RANGE("question");
const qt = (t: number) => t - QUB; // the hook's clock: at the end of the question it reads 0 (= hook frame 0)
const qz = (t: number) => move(t, QUA, QUB - 0.12, 0, 1);
function drawQuestion(c: C2, p: Pal, _u: number, t: number, L: LayerFn) { A.drawLiveHook(c, p, L, qt(t)); }
const questionLights = (_u: number, t: number): Light[] => { const hp = heartPulse(t); return A.hookLights(qt(t)).map((l) => (l.k === "spot" && l.i > 0.3 ? { ...l, i: l.i + 0.04 * hp } : l)); };
const questionCam = (_u: number, t: number): Cam => {
  const e = A.HOOK_CAM0, q = qz(t), pin: P2 = [e.cx, e.cy - 40];
  return { z: lerp(1.3, e.z, q) + 0.01 * heartPulse(t) * (1 - q), cx: lerp(pin[0], e.cx, q), cy: lerp(pin[1], e.cy, q), rot: 0 };
};

// ================================================================= assembly
const [ENA, ENB] = SHOT_RANGE("end");
void TORCH; void flick; void cricketsOn; void handAnchor; void cachedBlur;
const RAW: Shot[] = [
  { name: "gone", a: GA, b: GB, draw: drawGone, lights: goneLights, dust: 0.25, amb: goneAmb, cam: goneCam },
  { name: "found", a: FA, b: FB, draw: drawFound, lights: foundLights, dust: 0.3, amb: (_u, t) => (t >= F_T2 && t < F_SK ? 0.12 : 0.5), cam: foundCam },
  { name: "weak", a: EA, b: EB, draw: drawWeak, lights: weakLights, dust: 0.25, amb: () => 0.5, cam: weakCam },
  { name: "unknown", a: UA, b: UB, draw: drawUnknown, lights: unknownLights, dust: 0.45, amb: () => 0.08, cam: unknownCam },
  { name: "question", a: QUA, b: QUB, draw: drawQuestion, lights: questionLights, dust: 0.25, amb: (_u, t) => A.HOOK_AMB + 0.02 * (1 - qz(t)), cam: questionCam },
  { name: "end", a: ENA, b: ENB, draw: (c) => { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = "#000"; c.fillRect(0, 0, W, H); c.restore(); }, lights: () => [], amb: () => 0, cam: () => ({ z: 1.04, cx: 540, cy: 960, rot: 0 }) },
];
const NAMES = new Set(RAW.map((s) => s.name));
/** hard cuts (search->gone, found->weak): the straddling frame is drawn by the earlier shot (A.chain looks the previous shot up in A+B) */
export const SHOTS_B: Shot[] = A.chain([...A.SHOTS_A, ...RAW], ["gone", "weak"]).filter((s) => NAMES.has(s.name));
