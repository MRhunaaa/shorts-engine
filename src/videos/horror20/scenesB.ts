// Horror20 "Klinik Ditutup" (Tinta Suluh 17), shots B: moved, ministry, workshop, reopen, question, end. QUALITY v2 + analytics rules.
// TRUE REPORTS (Sinar Harian 7-8/5/2019, Harian Metro, mStar, The Rakyat Post, CodeBlue, PDT Hulu Selangor portal): patients were moved to
// Klinik Kesihatan Sungai Selisek (under 5 km away); the Selangor Health Director took the matter to the Health Ministry (KKM); workers at the
// motorcycle workshop next door said they experienced nothing; a few months later the clinic reopened.
// NEVER DRAWN: no black figure, no old woman, no silhouette, face or ghost. Nurses unnamed, side view, never in face close-up; the official is
// a generic suited man at a desk (side view, no face close-up); no real logos, crests or letterheads (plain typed text only).
// Every time comes from timeline.json via types.ts (CUE / SHOT_RANGE / heartPulse). In-shot hard cuts land on half frames (snap()); the frame
// straddling a hard shot boundary (rice->moved, ministry->workshop, question->end) is drawn by the earlier shot (A.chain over A+B).
// The question shot reuses scenesA's loop helper (drawClinicHook / hookLights / HOOK_CAM0 / HOOK_AMB) and ends EXACTLY on hook frame 0.
import { C2, Pal } from "../horror1/paint";
import { Shot, Light, Cam, RGB, SHOT_RANGE, CUE, W, H, NOON, WARM, move, settle, heartPulse, cricketsOn } from "./types";
import { lit, fg, fogBand, hash, clamp, lerp, gust } from "./kit";
import { penduduk, keluarga, mak } from "./cast";
import { kapcai, kapcaiRider } from "../horror7/cast";
import { kereta } from "../horror8/cast";
import * as A from "./scenesA";
import type { LayerFn, P2 } from "./scenesA";

const { TAU, pc, DK, sst, pos, fmod, gs, snap, spot, cone, poly, rr, txt, cached, glowDot, puff, specks, leafS, lalang, banana, cicak, groundShadow, INKL, shade, nurse, SUNC, TUBE } = A;
const DUST: RGB = [255, 226, 180];

// ================================================================= shared bits
function rubberTree(k: C2, p: Pal, x: number, y: number, h: number, seed: number) {
  k.strokeStyle = pc(p, "#6a6252", "#060c18"); k.lineWidth = h * 0.035; k.beginPath(); k.moveTo(x, y); k.quadraticCurveTo(x + 10 * Math.sin(seed), y - h * 0.5, x + 18 * Math.sin(seed * 2), y - h); k.stroke();
  k.strokeStyle = pc(p, "rgba(40,30,20,0.5)", "rgba(0,0,0,0.5)"); k.lineWidth = 2; k.beginPath(); for (let i = 0; i < 3; i++) { const yy = y - h * 0.15 - i * 14; k.moveTo(x - h * 0.017, yy); k.lineTo(x + h * 0.017, yy - 10); } k.stroke(); // tapping cuts
  for (let i = 0; i < 9; i++) { k.fillStyle = pc(p, ["#6e8450", "#5e7444", "#7a8e5a"][i % 3], ["#081424", "#071020", "#0a1628"][i % 3]); k.beginPath(); k.arc(x + (hash(seed + i) - 0.5) * h * 0.5, y - h * (0.85 + 0.3 * hash(seed * 2 + i)), h * (0.1 + 0.06 * hash(i + seed)), 0, TAU); k.fill(); }
}
const sky = (k: C2, p: Pal, y0: number, y1: number) => { const g = k.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, pc(p, "#b8c4c4", "#0c1830")); g.addColorStop(1, pc(p, "#e4dcc4", "#1c2c4c")); k.fillStyle = g; k.fillRect(-300, y0, 1680, y1 - y0); };
function birdsV(c: C2, p: Pal, t: number, n: number, seed: number, y0: number) {
  for (let i = 0; i < n; i++) { const q = fmod(t / (8 + 3 * hash(i + seed)) + hash(i * 4.4 + seed), 1), bx = lerp(-150, 1250, q), by = y0 + 140 * hash(i * 3 + seed) + 30 * Math.sin(q * 9), f0 = Math.sin(t * 8 + i) * 7; c.strokeStyle = pc(p, "#2a2620", "#03060c"); c.lineWidth = 2.5; c.beginPath(); c.moveTo(bx - 10, by - f0); c.lineTo(bx, by); c.lineTo(bx + 10, by - f0); c.stroke(); }
}

// =================================================================================================
// 1. MOVED (22.09-26.37): a) a kampung road by day: the green road sign "SUNGAI SELISEK" with a "< 5 KM" plate; a car and a kapcai with an
//    elderly patient pass toward it. b) [lima] the bigger Klinik Kesihatan (plain text sign, no logo): patients queue at the porch, a nurse
//    at the door.
// =================================================================================================
const [MA, MB] = SHOT_RANGE("moved"), M_PE = CUE("pesakit"), M_LI = snap(CUE("lima"));
const RY = 1480;
function roadScene(k: C2, p: Pal) {
  sky(k, p, -300, 1000);
  k.fillStyle = pc(p, "#8e9a84", "#0e1a30"); k.beginPath(); k.moveTo(-300, 900); for (let x = -300; x <= 1380; x += 40) k.lineTo(x, 760 - 90 * Math.sin(x * 0.003 + 0.4) - 30 * Math.sin(x * 0.011)); k.lineTo(1380, 1100); k.lineTo(-300, 1100); k.fill(); // hills
  { const bg = k.createLinearGradient(0, 860, 0, 1280); bg.addColorStop(0, pc(p, "#7e8c62", "#0c1828")); bg.addColorStop(1, pc(p, "#6a7a4e", "#0a1424")); k.fillStyle = bg; k.fillRect(-300, 860, 1680, 420); }
  for (let i = 0; i < 30; i++) { k.fillStyle = pc(p, ["#6e8450", "#5e7444", "#7a8e5a"][i % 3], ["#081424", "#071020", "#0a1628"][i % 3]); k.beginPath(); k.arc(-280 + hash(i * 9.1) * 1640, 980 + hash(i * 2.2) * 200, 60 + 50 * hash(i * 3), 0, TAU); k.fill(); } // belukar band behind the trees
  for (let i = 0; i < 16; i++) rubberTree(k, p, -260 + i * 105 + 40 * hash(i), 1250 - 30 * hash(i * 3), 520 + 160 * hash(i * 5), i + 3);
  for (let i = 0; i < 20; i++) { k.fillStyle = pc(p, "#7a8e5a", "#0a1628"); k.beginPath(); k.arc(-280 + i * 90, 1250 + 20 * hash(i), 40 + 30 * hash(i * 2), 0, TAU); k.fill(); } // undergrowth
  // a kampung house half hidden (left), telephone poles + sagging wires
  k.fillStyle = pc(p, "#9a7a54", "#0c1220"); k.fillRect(-60, 1080, 220, 150); k.fillStyle = pc(p, "#7a4a32", "#0a0e1a"); poly(k, [[-90, 1084], [50, 990], [190, 1084]]); k.fill(); k.fillStyle = pc(p, "#3a3028", "#03050a"); k.fillRect(10, 1120, 40, 60); k.fillRect(90, 1120, 40, 40);
  k.strokeStyle = pc(p, "#5a4e3e", "#050a14"); k.lineWidth = 10; k.beginPath(); for (const x of [-120, 420, 960]) { k.moveTo(x, 1300); k.lineTo(x, 560); k.moveTo(x - 50, 590); k.lineTo(x + 50, 590); } k.stroke();
  k.strokeStyle = pc(p, "#3a342c", "#03060c"); k.lineWidth = 2; k.beginPath(); for (const dy of [0, 20]) { k.moveTo(-300, 620 + dy); k.quadraticCurveTo(150, 680 + dy, 420, 592 + dy); k.quadraticCurveTo(690, 680 + dy, 960, 592 + dy); k.quadraticCurveTo(1170, 660 + dy, 1380, 610 + dy); } k.stroke();
  // grass verge, the road (asphalt, white edge lines, centre dashes), the far verge, drain
  k.fillStyle = pc(p, "#8a9a5c", "#0c1626"); k.fillRect(-300, 1250, 1680, RY - 120 - 1250);
  for (let i = 0; i < 80; i++) lalang(k, -280 + hash(i * 3.3) * 1640, 1300 + hash(i * 5.1) * 60, 26 + 30 * hash(i), (hash(i * 7) - 0.5) * 0.4, i + 20, pc(p, "#6a7a40", "#0a1426"), 1.6);
  const rg = k.createLinearGradient(0, RY - 120, 0, RY + 120); rg.addColorStop(0, pc(p, "#6e6c64", "#0a101c")); rg.addColorStop(1, pc(p, "#5e5c56", "#080d18")); k.fillStyle = rg; k.fillRect(-300, RY - 120, 1680, 240);
  k.fillStyle = pc(p, "#e8e0c4", "#1e2840"); k.fillRect(-300, RY - 112, 1680, 6); k.fillRect(-300, RY + 106, 1680, 6); for (let x = -280; x < 1380; x += 160) k.fillRect(x, RY - 3, 90, 7);
  for (let i = 0; i < 40; i++) { k.fillStyle = pc(p, "rgba(40,36,30,0.25)", "rgba(0,0,0,0.3)"); k.beginPath(); k.ellipse(-280 + hash(i * 2.7) * 1640, RY - 100 + hash(i * 4.9) * 200, 20 + 40 * hash(i), 4, 0, 0, TAU); k.fill(); } // patches
  k.fillStyle = pc(p, "#9aa86a", "#0c1626"); k.fillRect(-300, RY + 120, 1680, 900); k.fillStyle = pc(p, "#5e5848", "#04080f"); k.fillRect(-300, RY + 150, 1680, 30);
  for (let i = 0; i < 110; i++) lalang(k, -280 + hash(i * 4.1) * 1640, RY + 200 + hash(i * 6.3) * 600, 30 + 40 * hash(i), (hash(i * 9) - 0.5) * 0.5, i + 120, pc(p, "#6a7a40", "#0a1426"), 2);
  // the road sign (green, white border + text, no logos) and the km stone
  k.fillStyle = pc(p, "#8a8a84", "#0e1626"); k.fillRect(590, 640, 14, 600); k.fillRect(880, 640, 14, 600);
  k.fillStyle = pc(p, "#2e6a46", "#0a1a24"); rr(k, 520, 600, 440, 190, 14); k.fill(); k.strokeStyle = pc(p, "#f4f0e4", "#2a3a5a"); k.lineWidth = 7; rr(k, 532, 612, 416, 166, 10); k.stroke();
  txt(k, "SUNGAI", 740, 660, 52, pc(p, "#f8f6ee", "#3a4a6a"), "center", 900); txt(k, "SELISEK", 740, 728, 52, pc(p, "#f8f6ee", "#3a4a6a"), "center", 900);
  k.fillStyle = pc(p, "#f8f6ee", "#3a4a6a"); poly(k, [[900, 694], [930, 694], [930, 680], [952, 700], [930, 720], [930, 706], [900, 706]]); k.fill();
  k.fillStyle = pc(p, "#f4f0e4", "#1e2a44"); rr(k, 620, 800, 240, 76, 8); k.fill(); k.strokeStyle = pc(p, "#1a1410", "#060a14"); k.lineWidth = 4; rr(k, 626, 806, 228, 64, 6); k.stroke();
  txt(k, "< 5 KM", 740, 840, 44, pc(p, "#1a1410", "#3a4a6a"), "center", 900);
  k.fillStyle = pc(p, "#ece8dc", "#18223a"); rr(k, 120, 1280, 70, 96, 30); k.fill(); k.fillStyle = pc(p, "#c83a2a", "#2a1420"); k.beginPath(); k.arc(155, 1306, 26, Math.PI, 0); k.fill(); txt(k, "5", 155, 1340, 34, pc(p, "#1a1410", "#3a4a6a"), "center", 900); // km stone
}
function clinicKK(k: C2, p: Pal) {
  sky(k, p, -300, 900);
  for (let i = 0; i < 12; i++) rubberTree(k, p, -260 + i * 150 + 40 * hash(i * 3), 900, 500 + 120 * hash(i * 7), i + 30);
  // a long single-storey health clinic with a wide porch canopy (columns), many louvred windows, a plain text sign
  k.fillStyle = pc(p, "#e2dac2", "#0f1628"); k.fillRect(-300, 640, 1680, 800); k.fillStyle = pc(p, "#7aa294", "#0a1624"); k.fillRect(-300, 1300, 1680, 140);
  k.fillStyle = pc(p, "#8a5a3a", "#0c0e1a"); poly(k, [[-300, 650], [-200, 520], [1280, 520], [1380, 650]]); k.fill(); k.strokeStyle = INKL(p, 0.5); k.lineWidth = 2; k.beginPath(); for (let i = 1; i < 6; i++) { k.moveTo(-300 + i * 4, 520 + i * 22); k.lineTo(1380 - i * 4, 520 + i * 22); } k.stroke();
  for (let i = 0; i < 9; i++) { const x = -260 + i * 190; if (x > 300 && x < 760) continue; k.fillStyle = pc(p, "#7e8a82", "#0a1422"); k.fillRect(x, 820, 130, 200); k.strokeStyle = pc(p, "rgba(230,236,232,0.55)", "rgba(80,110,150,0.4)"); k.lineWidth = 3; k.beginPath(); for (let y = 832; y < 1020; y += 20) { k.moveTo(x, y); k.lineTo(x + 130, y - 4); } k.stroke(); k.strokeStyle = pc(p, "#8a8270", "#141c2e"); k.lineWidth = 8; k.strokeRect(x, 820, 130, 200); }
  // porch canopy over the entrance
  k.fillStyle = pc(p, "#c8c0a8", "#101828"); k.fillRect(220, 700, 640, 40); k.fillStyle = pc(p, "#2e5a40", "#081420"); k.fillRect(230, 640, 620, 64); k.fillStyle = pc(p, "#f2eee0", "#1e2a44"); k.fillRect(240, 648, 600, 48);
  txt(k, "KLINIK KESIHATAN", 540, 673, 40, pc(p, "#1e4a30", "#2e4a6a"), "center", 900);
  for (const x of [240, 820]) { k.fillStyle = pc(p, "#d8d0b8", "#121a2c"); k.fillRect(x, 740, 30, 760); k.fillStyle = shade(p, 0.2); k.fillRect(x + 20, 740, 10, 760); }
  k.fillStyle = pc(p, "#2a2a28", "#020408"); k.fillRect(400, 900, 280, 400); k.fillStyle = pc(p, "rgba(200,214,210,0.22)", "rgba(60,90,130,0.2)"); k.fillRect(404, 904, 134, 392); k.fillRect(542, 904, 134, 392); k.strokeStyle = pc(p, "#9a968a", "#1e2840"); k.lineWidth = 6; k.strokeRect(404, 904, 134, 392); k.strokeRect(542, 904, 134, 392); // glass doors (open hours)
  k.fillStyle = pc(p, "#f0ecdc", "#1a2438"); k.fillRect(700, 960, 70, 100); txt(k, "BUKA", 735, 980, 15, pc(p, "#2a7a4a", "#2a4a3a"), "center", 900); for (let i = 0; i < 5; i++) { k.fillStyle = INKL(p, 0.5); k.fillRect(708, 996 + i * 11, 54 * (0.5 + 0.5 * hash(i)), 3); } // opening hours board
  // forecourt, kerb, a ramp rail, a wheelchair by the column, potted plants, a bench, a parked car edge
  k.fillStyle = pc(p, "#b8b09a", "#101828"); k.fillRect(-300, 1440, 1680, 700); k.strokeStyle = pc(p, "rgba(60,50,36,0.25)", "rgba(0,0,0,0.3)"); k.lineWidth = 2; k.beginPath(); for (let i = -8; i < 16; i++) { k.moveTo(540 + i * 70, 1440); k.lineTo(540 + i * 170, 2140); } for (let y = 1470, s = 30; y < 2140; y += s, s *= 1.2) { k.moveTo(-300, y); k.lineTo(1380, y); } k.stroke();
  k.fillStyle = pc(p, "#9a927c", "#0a101e"); k.fillRect(-300, 1436, 1680, 16);
  k.strokeStyle = pc(p, "#8a8a84", "#141c2e"); k.lineWidth = 7; k.beginPath(); k.moveTo(880, 1300); k.lineTo(1100, 1420); k.moveTo(880, 1300); k.lineTo(880, 1440); k.stroke();
  for (const x of [120, 960]) { k.fillStyle = pc(p, "#a05a3a", "#120e1a"); poly(k, [[x - 30, 1440], [x + 30, 1440], [x + 22, 1490], [x - 22, 1490]]); k.fill(); for (let i = 0; i < 11; i++) leafS(k, x, 1440, 40 + 30 * hash(x + i), -Math.PI / 2 + (i - 5) * 0.3, 9, pc(p, "#5e7a3a", "#081424")); }
  k.fillStyle = pc(p, "#6a5a44", "#0a0e1a"); k.fillRect(-60, 1350, 240, 14); k.fillRect(-50, 1364, 10, 76); k.fillRect(160, 1364, 10, 76); k.fillRect(-60, 1300, 240, 10); // bench
}
function drawMoved(c: C2, p: Pal, _u: number, t: number, L: LayerFn) {
  const g0 = gust(t);
  if (t < M_LI) {
    L(0.85); cached(c, p, "h20_road", -300, -300, 1680, 2420, 0.5, (k) => roadScene(k, p));
    for (let i = 0; i < 5; i++) { const x = fmod(hash(i * 2.1) * 1600 + t * 12 * (0.6 + 0.4 * hash(i)), 1700) - 300; puff(c, p, x, 120 + i * 70, 180 + 60 * hash(i), 0.4, "246,242,230", "60,74,104"); }
    birdsV(c, p, t, 5, 3, 160);
    for (let i = 0; i < 16; i++) { const x = -200 + hash(i * 7.1) * 1480, y = 620 + hash(i * 4.3) * 200, a = 0.35 * Math.sin(t * 0.9 + i) * (0.5 + g0); leafS(c, x, y, 40, -Math.PI / 2 + a + (hash(i) - 0.5), 11, pc(p, "#6e8450", "#081424")); }
    for (let i = 0; i < 4; i++) { const bx = 60 + i * 70 + 4 * Math.sin(t * 2 + i), by = 640 + (bx < 420 ? 30 * Math.sin(((bx + 300) / 720) * Math.PI) : 0) - 6 * pos(Math.sin(t * 1.3 + i * 2)); c.fillStyle = pc(p, "#2a2620", "#03060c"); c.beginPath(); c.ellipse(bx, by, 7, 5, 0, 0, TAU); c.arc(bx + 6, by - 4, 3.5, 0, TAU); c.fill(); } // swallows on the wire
    fogBand(c, p, 1150, 100, lit(p) ? 0.16 : 0.24, t, 101, -300, 1380);
    L(1);
    // the car then the kapcai pass toward the sign (left to right), dust puffs behind
    const cx = lerp(-460, 1500, (t - MA) / 3.2), kx = lerp(-420, 1250, (t - MA - 0.35) / 3.6); // steady road speeds
    groundShadow(c, p, cx, RY + 52, 200, 14, 0.4);
    kereta(c, p, cx, RY + 50, 440, pc(p, "#8a2a24", "#120c18"), { t, dir: 1, headlight: 0, dusty: 0.4 });
    for (let i = 0; i < 6; i++) { const q = fmod(t * 1.3 + i / 6, 1); puff(c, p, cx - 230 - q * 160, RY + 40 - q * 30, 20 + 50 * q, 0.25 * (1 - q), "230,220,196", "80,90,110"); }
    const KL = 230, KH = 560, rp = kapcaiRider(kx, RY + 80, KL, KH, 1);
    groundShadow(c, p, kx + 0.5 * KL, RY + 82, 150, 10, 0.4);
    kapcai(c, p, kx, RY + 80, KL, pc(p, "#2e4a7a", "#0a1020"), { t, dir: 1, spin: -t * 14 });
    penduduk(c, p, rp.x, rp.y, KH, p.fig, { dir: 1, sit: rp.sit, lean: rp.lean, reachF: rp.reachF, reachB: rp.reachB, gripF: rp.gripF, gripB: rp.gripB, idle: { t, seed: 7, amount: 0.3 } }, { t, seed: 7, old: true });
    for (let i = 0; i < 5; i++) { const q = fmod(t * 1.6 + i / 5, 1); puff(c, p, kx - 60 - q * 120, RY + 70 - q * 20, 14 + 30 * q, 0.2 * (1 - q), "230,220,196", "80,90,110"); }
    // butterflies over the verge, grass swaying, a heat shimmer band
    for (let i = 0; i < 4; i++) { const a = t * 0.9 + i * 2, x = 150 + i * 220 + 60 * Math.sin(a), y = 1300 + 40 * Math.sin(a * 1.3 + i), f = Math.abs(Math.sin(t * 9 + i)); c.fillStyle = pc(p, ["#d8a030", "#e8e0c0", "#c06030", "#e8c040"][i], "#2a3048"); c.beginPath(); c.ellipse(x - 5 * f, y, 6 * f + 1, 8, 0.3, 0, TAU); c.ellipse(x + 5 * f, y, 6 * f + 1, 8, -0.3, 0, TAU); c.fill(); }
    for (let i = 0; i < 30; i++) lalang(c, -200 + i * 50, RY + 125, 28 + 20 * hash(i), 0.25 * Math.sin(t * 1.2 + i * 0.6) * (0.5 + g0), 300 + i, pc(p, "#6a7a40", "#0a1426"), 1.6);
    if (lit(p)) { c.fillStyle = "rgba(255,250,236,0.06)"; for (let i = 0; i < 4; i++) c.fillRect(-300, RY - 140 + i * 8 + 3 * Math.sin(t * 3 + i), 1680, 3); }
    specks(c, p, t, 24, 0, 1080, 500, 1700, 103, 0.3);
    L(1.3); for (let i = 0; i < 12; i++) lalang(c, -120 + i * 110, 1960, 120 + 60 * hash(i), 0.3 * Math.sin(t * 1.1 + i) * (0.5 + g0), 700 + i, pc(p, "#5e6a3a", "#071020"), 4);
    return;
  }
  // b) the bigger clinic: a queue of patients at the porch, a nurse at the door
  L(0.9); cached(c, p, "h20_kk", -300, -300, 1680, 2440, 0.5, (k) => clinicKK(k, p));
  for (let i = 0; i < 12; i++) { const x = -200 + hash(i * 7.1) * 1480, y = 360 + hash(i * 4.3) * 200, a = 0.35 * Math.sin(t * 0.9 + i) * (0.5 + g0); leafS(c, x, y, 40, -Math.PI / 2 + a + (hash(i) - 0.5), 11, pc(p, "#6e8450", "#081424")); }
  birdsV(c, p, t, 4, 9, 120);
  for (let i = 0; i < 3; i++) { const q = fmod(t / 5 + i / 3, 1); glowDot(c, 300 + 200 * i, 1000, 30, DK(p) ? 0.08 * Math.sin(q * Math.PI) : 0, "255,240,200"); }
  fogBand(c, p, 1000, 90, lit(p) ? 0.12 : 0.2, t, 105, -300, 1380);
  L(1); const PH = 600, py = 1500;
  for (const [x, sd, kind, dir] of [[110, 16, 0, 1], [250, 0, 1, 1], [395, 22, 2, 1]] as [number, number, number, 1 | -1][]) {
    groundShadow(c, p, x, py + 4, 70, 9, 0.35);
    if (kind === 1) mak(c, p, x, py, PH * 0.95, p.fig, { dir, idle: { t, seed: 61, amount: 0.6 } }, { t, act: "worry", seed: 61 });
    else if (kind === 0) { const J = penduduk(c, p, x, py, PH * 0.97, p.fig, { dir, lean: 0.08, gripF: "fist", reachF: [x + 0.2 * PH, py - 0.5 * PH], idle: { t, seed: sd, amount: 0.5 } }, { t, seed: sd, old: true }); const a = J.anchF.c; c.strokeStyle = pc(p, "#5a4630", "#03050a"); c.lineWidth = 6; c.beginPath(); c.moveTo(a[0], a[1] - 10); c.lineTo(a[0] + 18, py); c.stroke(); } // cane
    else penduduk(c, p, x, py, PH, p.fig, { dir, idle: { t, seed: sd, amount: 0.5 } }, { t, seed: sd });
  }
  nurse(c, p, 600, py - 6, PH * 0.97, { dir: -1, head: 0.05, gripB: "open", curlB: 0.2, reachB: [600 - 0.32 * PH, py - 0.62 * PH + 6 * Math.sin(t * 1.4)], idle: { t, seed: 63, amount: 0.6 } }, t, { act: "stand", seed: 63 }); // welcoming them in
  // a ticket in the old man's hand, the fan of a leaflet, flies, specks
  specks(c, p, t, 24, 0, 1080, 700, 1700, 107, 0.3);
  L(1.3); banana(c, p, 1140, 2000, 900, 0.1 * Math.sin(t * 0.7) * (0.6 + g0), 9); for (let i = 0; i < 10; i++) lalang(c, -150 + i * 130, 2000, 110 + 50 * hash(i), 0.3 * Math.sin(t * 1.1 + i) * (0.5 + g0), 720 + i, pc(p, "#5e6a3a", "#071020"), 4);
}
const movedLights = (_u: number, t: number): Light[] => (t < M_LI ? [spot(860, -100, 1700, 0.75, NOON), spot(540, 1400, 1100, 0.45, NOON), spot(740, 720, 400, 0.25, SUNC)] : [spot(200, -100, 1700, 0.7, NOON), spot(540, 1350, 1000, 0.45, NOON), spot(540, 1100, 400, 0.2, TUBE)]);
const movedCam = A.cutsCam([
  { a: MA, z0: 1.12, z1: 1.16, cx0: 560, cy0: 1060, cx1: 600, cy1: 1050 },
  { a: M_LI, z0: 1.14, z1: 1.24, cx0: 420, cy0: 1080, cx1: 430, cy1: 1080 },
], MB);

// =================================================================================================
// 2. MINISTRY (26.37-31.65): a) an office: a suited official (generic, side view) at his desk reading a letter, files, a lamp, blinds;
//    b) [kementerian] close on the letter (plain typed text, "KKM", no letterhead or crest); a hand brings a rubber stamp down: "DIMAJUKAN".
// =================================================================================================
const [IA, IB] = SHOT_RANGE("ministry"), I_KE = snap(CUE("kementerian")), I_ST = I_KE + 0.75;
const SUIT = (p: Pal) => pc(p, "#26303e", p.fig);
function office(k: C2, p: Pal) {
  const wg = k.createLinearGradient(0, -300, 0, 1500); wg.addColorStop(0, pc(p, "#d8d0bc", "#0c1322")); wg.addColorStop(1, pc(p, "#e0d8c4", "#111a2c")); k.fillStyle = wg; k.fillRect(-300, -300, 1680, 1800);
  k.fillStyle = pc(p, "#a89a7a", "#0a101e"); k.fillRect(-300, 1100, 1680, 400); k.fillStyle = pc(p, "#7a6a50", "#060a14"); k.fillRect(-300, 1096, 1680, 8); // wainscot
  // window with venetian blinds (right/back), sky + trees beyond
  k.fillStyle = pc(p, "#e8ecd8", "#16243e"); k.fillRect(560, 260, 420, 560); for (let i = 0; i < 12; i++) { k.fillStyle = pc(p, "rgba(110,140,90,0.5)", "rgba(10,24,30,0.6)"); k.beginPath(); k.arc(580 + hash(i * 2.2) * 380, 640 + hash(i * 3.3) * 180, 40 + 30 * hash(i), 0, TAU); k.fill(); }
  k.strokeStyle = pc(p, "#c8c0a8", "#141c30"); k.lineWidth = 12; k.beginPath(); for (let y = 276; y < 820; y += 26) { k.moveTo(560, y); k.lineTo(980, y); } k.stroke();
  k.strokeStyle = pc(p, "#7a7262", "#0a1020"); k.lineWidth = 16; k.strokeRect(560, 260, 420, 560); k.lineWidth = 2; k.beginPath(); k.moveTo(600, 260); k.lineTo(600, 860); k.moveTo(940, 260); k.lineTo(940, 860); k.stroke();
  // shelf with binders (year labels), a framed certificate (blank), a wall clock, an aircon
  k.fillStyle = pc(p, "#7a5a3a", "#0a0e1a"); k.fillRect(-200, 560, 640, 16); k.fillRect(-200, 820, 640, 16);
  for (let i = 0; i < 18; i++) { const x = -190 + i * 34; k.fillStyle = pc(p, ["#3a5a8a", "#8a3a2a", "#3a6a4a", "#a08a3a"][i % 4], ["#0e1830", "#1a1020", "#0e1a20", "#1a1a20"][i % 4]); k.fillRect(x, 600 - 30 * hash(i) + 30, 30, 190 + 30 * hash(i) - 30); k.fillStyle = pc(p, "#f0ecdc", "#22304e"); k.fillRect(x + 6, 700, 18, 40); }
  for (let i = 0; i < 10; i++) { k.fillStyle = pc(p, "#e8e0c8", "#1a2236"); k.fillRect(-180 + i * 60, 776 - 40 * hash(i * 3), 50, 40 + 40 * hash(i * 3)); }
  k.fillStyle = pc(p, "#6a4a2a", "#0a0e1a"); k.fillRect(150, 300, 220, 170); k.fillStyle = pc(p, "#f4f0e2", "#1c2640"); k.fillRect(166, 316, 188, 138); k.fillStyle = INKL(p, 0.4); for (let i = 0; i < 6; i++) k.fillRect(190, 350 + i * 14, 140 * (0.5 + 0.5 * hash(i)), 3);
  k.fillStyle = pc(p, "#f0ece0", "#18223a"); rr(k, -40, 160, 520, 90, 14); k.fill(); k.strokeStyle = INKL(p, 0.5); k.lineWidth = 2; k.beginPath(); for (let i = 0; i < 6; i++) { k.moveTo(-20, 200 + i * 8); k.lineTo(460, 200 + i * 8); } k.stroke();
  // floor carpet
  const fg0 = k.createLinearGradient(0, 1500, 0, 2140); fg0.addColorStop(0, pc(p, "#7a7462", "#0a101c")); fg0.addColorStop(1, pc(p, "#6a6454", "#080d18")); k.fillStyle = fg0; k.fillRect(-300, 1500, 1680, 640);
  for (let i = 0; i < 300; i++) { k.fillStyle = pc(p, "rgba(40,34,24,0.2)", "rgba(0,0,0,0.2)"); k.fillRect(-280 + hash(i * 2.3) * 1640, 1500 + hash(i * 3.7) * 640, 3, 3); }
  // desk: top, front modesty panel, drawers; files, trays, phone, monitor back, lamp base, nameplate (blank), plant
  k.fillStyle = pc(p, "#8a6a44", "#0e1424"); k.fillRect(40, 1150, 640, 26); k.fillStyle = pc(p, "#6a4e32", "#0a0f1c"); k.fillRect(60, 1176, 600, 340);
  k.strokeStyle = INKL(p, 0.5); k.lineWidth = 2; k.beginPath(); for (let i = 0; i < 4; i++) { k.moveTo(80, 1210 + i * 75); k.lineTo(260, 1210 + i * 75); } k.stroke(); k.fillStyle = pc(p, "#c8b07a", "#1a2236"); for (let i = 0; i < 4; i++) k.fillRect(160, 1240 + i * 75, 24, 6);
  for (let i = 0; i < 6; i++) { k.fillStyle = pc(p, ["#e8e0c8", "#d8c890", "#c8d8e0"][i % 3], "#1a2238"); k.fillRect(70 + 3 * hash(i), 1150 - 14 - i * 14, 150, 13); }
  k.fillStyle = pc(p, "#3a3a38", "#05080f"); k.fillRect(260, 1100, 120, 50); k.fillRect(270, 1080, 100, 22); // in tray
  k.fillStyle = pc(p, "#2a2a28", "#04070e"); rr(k, 420, 1110, 90, 40, 10); k.fill(); k.beginPath(); k.ellipse(465, 1100, 50, 14, 0, 0, TAU); k.fill(); // phone
  k.fillStyle = pc(p, "#3a3a38", "#05080f"); k.fillRect(540, 900, 120, 200); k.fillRect(585, 1100, 30, 50); // monitor (back)
  k.fillStyle = pc(p, "#f0ecdc", "#1c2640"); poly(k, [[80, 1150], [200, 1150], [190, 1124], [90, 1124]]); k.fill(); // nameplate (blank)
  k.fillStyle = pc(p, "#7a4a2a", "#120e1a"); poly(k, [[-120, 1500], [-40, 1500], [-50, 1400], [-110, 1400]]); k.fill(); for (let i = 0; i < 14; i++) leafS(k, -80, 1400, 120 + 60 * hash(i), -Math.PI / 2 + (i - 7) * 0.22, 18, pc(p, "#5e7a3a", "#081424")); // plant
}
function drawMinistryOffice(c: C2, p: Pal, t: number, L: LayerFn) {
  L(1); cached(c, p, "h20_office", -300, -300, 1680, 2440, 0.5, (k) => office(k, p));
  // sun slats through the blinds on the wall + floor (lit pass), a ribbon on the aircon fluttering, wall clock, steam, the lamp
  c.save(); c.filter = "blur(6px)"; for (let i = 0; i < 12; i++) { const y = 880 + i * 30; c.fillStyle = pc(p, "rgba(255,244,214,0.16)", "rgba(110,130,170,0.06)"); poly(c, [[560, y], [160, y + 420], [160, y + 436], [560, y + 14]]); c.fill(); } c.restore(); c.filter = "none";
  for (let i = 0; i < 3; i++) { const fl = 14 * Math.sin(t * 6 + i * 1.3) + 6 * Math.sin(t * 13 + i); c.strokeStyle = pc(p, ["#c83a2a", "#3a7aaa", "#e8c040"][i], "#2a3048"); c.lineWidth = 4; c.beginPath(); c.moveTo(100 + i * 140, 250); c.quadraticCurveTo(110 + i * 140 + fl * 0.5, 290, 104 + i * 140 + fl, 330); c.stroke(); } // aircon ribbons
  { const cx = 470, cy = 520; c.fillStyle = pc(p, "#f4f0e4", "#1c2640"); c.beginPath(); c.arc(cx, cy, 36, 0, TAU); c.fill(); c.strokeStyle = pc(p, "#3a3430", "#04070e"); c.lineWidth = 4; c.stroke(); const sa = Math.floor(t) * (TAU / 60) - Math.PI / 2; c.lineWidth = 3; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + 18, cy - 12); c.moveTo(cx, cy); c.lineTo(cx - 4, cy - 24); c.stroke(); c.strokeStyle = pc(p, "#b4141a", "#4a2030"); c.lineWidth = 1.5; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(sa) * 30, cy + Math.sin(sa) * 30); c.stroke(); }
  c.fillStyle = pc(p, "#e8e0d0", "#1a2238"); rr(c, 600, 1110, 40, 42, 6); c.fill(); for (let i = 0; i < 3; i++) { const q = fmod(t / 2.4 + i / 3, 1); puff(c, p, 620 + 10 * Math.sin(q * 6 + i), 1100 - q * 90, 10 + 14 * q, 0.25 * (1 - q), "250,248,240", "120,140,180"); }
  { c.strokeStyle = pc(p, "#2a2a28", "#05080f"); c.lineWidth = 8; c.beginPath(); c.moveTo(250, 1150); c.lineTo(290, 1010); c.lineTo(360, 1040); c.stroke(); c.fillStyle = pc(p, "#2a2a28", "#05080f"); poly(c, [[340, 1020], [400, 1040], [380, 1080], [330, 1060]]); c.fill(); if (DK(p)) glowDot(c, 370, 1070, 120, 0.4, "255,220,160"); } // desk lamp
  // the official: seated, side view, at the right end of the desk, reading the letter; at mid-shot he signs
  L(1); const OH = 880, ox = 790, oy = 1560, sign = sst(I_KE - 1.6, I_KE - 1.2, t) * (1 - sst(I_KE - 0.5, I_KE - 0.2, t)), wr = sign * Math.sin(t * 9);
  groundShadow(c, p, ox - 40, oy + 4, 150, 14, 0.4);
  const J = keluarga(c, p, ox, oy, OH, SUIT(p), { dir: -1, sit: 0.26 * OH, head: lerp(0.32, 0.4, sign), lean: 0.18, gripF: "fist", reachF: [560 - 20 * sign, 1128 - 4 * wr], gripB: "fist", reachB: [590 + 10 * wr, 1132 - 6 * sign], idle: { t, seed: 81, amount: 0.4 } }, { t, role: "bapa", seed: 81 });
  // suit details: lapel V, tie, white shirt collar (carved over the torso)
  { const sh = J.sh, hp = J.hip, d = -1, u = OH, nx = (hp[1] - sh[1]) * d, ny = -(hp[0] - sh[0]) * d, Lq = Math.hypot(nx, ny) || 1, n: P2 = [nx / Lq, ny / Lq], f = (k: number, w: number): P2 => [lerp(sh[0], hp[0], k) + n[0] * w * u, lerp(sh[1], hp[1], k) + n[1] * w * u];
    c.fillStyle = pc(p, "#ece8dc", "#1e2a44"); poly(c, [f(-0.04, 0.02), f(0.02, 0.042), f(0.4, 0.042), f(0.34, 0.026)]); c.fill(); c.fillStyle = pc(p, "#8a2a24", "#120c18"); poly(c, [f(0.02, 0.038), f(0.48, 0.042), f(0.52, 0.034), f(0.05, 0.03)]); c.fill();
    c.strokeStyle = pc(p, "rgba(228,212,178,0.5)", "rgba(84,104,142,0.3)"); c.lineWidth = 2; c.beginPath(); const a = f(-0.02, 0.015), b = f(0.55, 0.04); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); }
  // the letter in his hands + the pen
  c.fillStyle = pc(p, "#f8f6ee", "#2a3656"); c.save(); c.translate(560, 1126); c.rotate(-0.08); c.fillRect(-70, -6, 140, 8); c.restore();
  if (sign > 0.05) { c.strokeStyle = pc(p, "#1a2a5a", "#060a14"); c.lineWidth = 4; c.beginPath(); c.moveTo(594 + 10 * wr, 1124); c.lineTo(610 + 10 * wr, 1096); c.stroke(); }
  specks(c, p, t, 30, 0, 1080, 500, 1500, 111, 0.35);
  fogBand(c, p, 900, 100, lit(p) ? 0.1 : 0.18, t, 113, -300, 1380);
  L(1.3); fg(c, p, L, () => { c.fillRect(-60, -300, 70, 2500); }, 12);
}
function letterTop(k: C2, p: Pal) {
  const g = k.createLinearGradient(0, -300, 0, 2200); g.addColorStop(0, pc(p, "#8a6a44", "#0c121e")); g.addColorStop(1, pc(p, "#6e5234", "#080c16")); k.fillStyle = g; k.fillRect(-300, -300, 1680, 2500);
  k.strokeStyle = pc(p, "rgba(40,24,12,0.35)", "rgba(0,0,0,0.4)"); k.lineWidth = 2; for (let i = 0; i < 44; i++) { const y = -300 + i * 58 + 20 * hash(i); k.beginPath(); k.moveTo(-300, y); for (let x = -300; x <= 1380; x += 60) k.lineTo(x, y + 8 * Math.sin(x * 0.01 + i) + 4 * hash(x + i)); k.stroke(); }
  k.fillStyle = pc(p, "rgba(60,40,20,0.3)", "rgba(0,0,0,0.3)"); k.beginPath(); k.arc(940, 1560, 90, 0, TAU); k.fill(); k.strokeStyle = pc(p, "rgba(90,60,30,0.4)", "rgba(0,0,0,0.3)"); k.lineWidth = 6; k.beginPath(); k.arc(900, 1720, 70, 0.3, 4.5); k.stroke(); // mug + coffee ring
  k.fillStyle = pc(p, "#5a5852", "#0c1220"); k.fillRect(-300, 1840, 1680, 300); for (let i = 0; i < 24; i++) { k.fillStyle = pc(p, "#8a867c", "#161e30"); rr(k, -260 + i * 72, 1866, 62, 52, 6); k.fill(); } // keyboard edge
  // the letter (plain A4: typed text only, no letterhead, no crest)
  k.save(); k.translate(540, 1000); k.rotate(-0.04);
  k.fillStyle = shade(p, 0.35); k.fillRect(-330, -470, 680, 960); k.fillStyle = pc(p, "#f8f6ee", "#1c2640"); k.fillRect(-340, -480, 680, 960);
  const ink = pc(p, "#1a1410", "#3a4a6a");
  txt(k, "KEPADA:", -300, -420, 22, ink, "left", 800); txt(k, "KEMENTERIAN KESIHATAN", -300, -386, 26, ink, "left", 900); txt(k, "MALAYSIA (KKM)", -300, -352, 26, ink, "left", 900);
  txt(k, "PERKARA:", -300, -290, 22, ink, "left", 800); txt(k, "KLINIK DESA GESIR TENGAH,", -300, -256, 24, ink, "left", 900); txt(k, "HULU BERNAM, HULU SELANGOR", -300, -224, 24, ink, "left", 900);
  k.fillStyle = pc(p, "rgba(30,24,20,0.45)", "rgba(40,56,90,0.6)"); for (let i = 0; i < 18; i++) k.fillRect(-300, -170 + i * 30, 600 * (i % 6 === 5 ? 0.45 : 0.82 + 0.15 * hash(i * 3.3)), 6);
  k.strokeStyle = ink; k.lineWidth = 3; k.beginPath(); k.moveTo(-300, 400); k.bezierCurveTo(-260, 360, -220, 430, -180, 380); k.bezierCurveTo(-150, 350, -120, 420, -80, 390); k.stroke(); // signature squiggle
  k.fillRect(-300, 420, 200, 3);
  k.restore();
  k.fillStyle = pc(p, "#9a9a9a", "#2a3450"); k.save(); k.translate(860, 560); k.rotate(0.2); rr(k, -14, -50, 28, 100, 12); k.strokeStyle = k.fillStyle; k.lineWidth = 5; k.stroke(); k.restore(); // paper clip
  k.fillStyle = pc(p, "#1a2a5a", "#060a14"); k.save(); k.translate(150, 1500); k.rotate(-0.6); k.fillRect(-8, -150, 16, 300); k.restore(); // pen
}
/** the rubber stamp: d 0..1 down, hold, up; the red mark appears at the impact */
function drawLetterClose(c: C2, p: Pal, t: number, L: LayerFn) {
  L(1); cached(c, p, "h20_letter", -300, -300, 1680, 2500, 0.5, (k) => letterTop(k, p));
  const down = settle(t, I_ST - 0.35, I_ST, 0, 1, 0.02) * (1 - sst(I_ST + 0.35, I_ST + 0.8, t)), mark = t >= I_ST ? 1 : 0;
  // the red mark: "DIMAJUKAN" in a rounded frame, slightly rotated, with ink texture
  if (mark) { c.save(); c.translate(600, 1220); c.rotate(-0.1); c.globalAlpha = 0.88; c.strokeStyle = pc(p, "#c4141a", "#8a2a3a"); c.lineWidth = 8; rr(c, -190, -56, 380, 112, 16); c.stroke(); c.lineWidth = 3; rr(c, -176, -44, 352, 88, 10); c.stroke();
    txt(c, "DIMAJUKAN", 0, 2, 56, pc(p, "#c4141a", "#8a2a3a"), "center", 900);
    c.globalCompositeOperation = "destination-out"; for (let i = 0; i < 40; i++) { c.fillStyle = `rgba(0,0,0,${0.3 + 0.4 * hash(i)})`; c.beginPath(); c.arc(-180 + hash(i * 3.1) * 360, -50 + hash(i * 5.3) * 100, 2 + 5 * hash(i * 7), 0, TAU); c.fill(); } c.restore(); c.globalCompositeOperation = "source-over"; }
  // the stamp + hand (dark suit sleeve, white cuff), coming down from the top right
  const sy = lerp(-60, 1150, down), sx = lerp(820, 600, Math.min(1, down * 1.3));
  if (down > 0.01 || t < I_ST + 0.8) {
    c.fillStyle = shade(p, 0.3 * down); c.beginPath(); c.ellipse(600 + 30 * (1 - down), 1230, 220 * (1.3 - 0.3 * down), 70, -0.1, 0, TAU); c.fill(); // its shadow
    c.save(); c.translate(sx, sy); c.rotate(-0.1);
    c.fillStyle = pc(p, "#2a2420", "#04060c"); rr(c, -200, 10, 400, 60, 10); c.fill(); c.fillStyle = pc(p, "#a4141a", "#2a1018"); c.fillRect(-196, 66, 392, 10); // stamp base + red pad
    c.fillStyle = pc(p, "#7a5a36", "#0a0e1a"); rr(c, -40, -150, 80, 170, 24); c.fill(); c.beginPath(); c.ellipse(0, -160, 60, 40, 0, 0, TAU); c.fill(); // wooden handle + knob
    // the fist round the knob, seen from above-right: knuckles, thumb wrapped over; the dark suit sleeve + white cuff going off to the right
    c.fillStyle = SUIT(p); poly(c, [[40, -230], [620, -60], [620, 200], [60, -110]]); c.fill();
    c.strokeStyle = pc(p, "rgba(228,212,178,0.4)", "rgba(84,104,142,0.3)"); c.lineWidth = 3; c.beginPath(); for (let i = 0; i < 3; i++) { c.moveTo(180 + i * 120, -170 + i * 30); c.quadraticCurveTo(200 + i * 120, -100 + i * 40, 170 + i * 120, -60 + i * 50); } c.stroke();
    c.fillStyle = pc(p, "#ece8dc", "#1e2a44"); poly(c, [[30, -228], [86, -212], [100, -98], [48, -110]]); c.fill(); // cuff
    const skin = pc(p, "#6a4a34", "#060a12"); c.fillStyle = skin; rr(c, -74, -214, 132, 108, 40); c.fill();
    c.strokeStyle = pc(p, "rgba(30,18,10,0.55)", "rgba(0,0,0,0.5)"); c.lineWidth = 3; c.beginPath(); for (let i = 0; i < 4; i++) { c.moveTo(-60 + i * 30, -120); c.quadraticCurveTo(-48 + i * 30, -108, -36 + i * 30, -120); } c.moveTo(-60, -180); c.quadraticCurveTo(-10, -200, 40, -176); c.stroke(); // knuckles, thumb
    c.restore();
  }
  if (t >= I_ST && t < I_ST + 0.5) for (let i = 0; i < 10; i++) { const q = (t - I_ST) / 0.5, a = (i / 10) * TAU; puff(c, p, 600 + Math.cos(a) * (200 + 80 * q), 1230 + Math.sin(a) * (60 + 40 * q), 20, 0.18 * (1 - q), "250,246,236", "120,140,180"); } // the puff of air at the thump
  specks(c, p, t, 30, 100, 1000, 300, 1700, 115, 0.35);
}
function drawMinistry(c: C2, p: Pal, _u: number, t: number, L: LayerFn) { if (t < I_KE) drawMinistryOffice(c, p, t, L); else drawLetterClose(c, p, t, L); }
const ministryLights = (_u: number, t: number): Light[] => (t < I_KE
  ? [cone([760, 500], [360, 1400], 360, 0.7, SUNC, 0.7), spot(540, 900, 1000, 0.45, NOON), spot(370, 1110, 360, 0.5, WARM), spot(700, 1100, 500, 0.3, SUNC)]
  : [spot(560, 1000, 900, 0.75, NOON), spot(600, 1230, 400, 0.3, WARM), cone([1100, -200], [560, 1000], 420, 0.5, SUNC, 0.5)]);
const ministryCam = A.cutsCam([
  { a: IA, z0: 1.18, z1: 1.26, cx0: 520, cy0: 1080, cx1: 540, cy1: 1070 },
  { a: I_KE, z0: 1.12, z1: 1.2, cx0: 560, cy0: 1060, cx1: 580, cy1: 1110 },
], IB);

// =================================================================================================
// 3. WORKSHOP (31.65-35.76): next door, a motorcycle workshop in daylight: one mechanic crouched at a kapcai's rear wheel with a spanner, the
//    other standing with a rag, laughing; a radio on the shelf; the clinic's closed grille glimpsed at the left. [tiada] he shrugs.
// =================================================================================================
const [KA, KB] = SHOT_RANGE("workshop"), K_TI = CUE("tiada");
const OVER = (p: Pal, k = 0) => pc(p, k ? "#3a4a6a" : "#2e3e5a", p.fig);
const BIKE = { x: 360, y: 1500, L: 430 };
function workshop(k: C2, p: Pal) {
  sky(k, p, -300, 600);
  // the clinic next door (left edge): green roof corner, cream wall, the grille
  k.fillStyle = pc(p, "#5a8460", "#0a1624"); poly(k, [[-300, 520], [-140, 430], [60, 520]]); k.fill(); k.fillStyle = pc(p, "#e4dcc4", "#111a2c"); k.fillRect(-300, 520, 340, 980); k.fillStyle = pc(p, "#7aa294", "#0a1624"); k.fillRect(-300, 1380, 340, 120);
  k.strokeStyle = pc(p, "#3e3c36", "#02050b"); k.lineWidth = 4; k.beginPath(); for (let x = -260; x < 30; x += 30) { k.moveTo(x, 900); k.lineTo(x, 1380); } k.stroke();
  // the shed: zinc roof (corrugated), back wall planks, pegboard + tools, shelves, tyres, drums
  k.fillStyle = pc(p, "#9a8a6a", "#0c1220"); k.fillRect(60, 560, 1320, 940);
  k.strokeStyle = pc(p, "rgba(40,30,18,0.4)", "rgba(0,0,0,0.4)"); k.lineWidth = 2; k.beginPath(); for (let x = 60; x < 1380; x += 46) { k.moveTo(x, 560); k.lineTo(x, 1500); } k.stroke();
  k.fillStyle = pc(p, "#a4a29a", "#121a2c"); poly(k, [[20, 600], [80, 420], [1380, 420], [1380, 600]]); k.fill(); k.strokeStyle = pc(p, "rgba(40,40,36,0.4)", "rgba(0,0,0,0.4)"); k.lineWidth = 3; k.beginPath(); for (let x = 40; x < 1380; x += 26) { k.moveTo(x + 20, 420); k.lineTo(x, 600); } k.stroke();
  k.fillStyle = pc(p, "rgba(140,80,40,0.4)", "rgba(0,0,0,0.3)"); for (let i = 0; i < 12; i++) { k.beginPath(); k.ellipse(100 + hash(i * 3.3) * 1200, 460 + hash(i * 5.1) * 120, 30 + 40 * hash(i), 8, 0, 0, TAU); k.fill(); } // rust
  k.fillStyle = pc(p, "#c8b48a", "#141a2a"); k.fillRect(420, 640, 420, 260); k.fillStyle = pc(p, "#3a3028", "#03060c"); for (let i = 0; i < 160; i++) k.fillRect(430 + (i % 20) * 20, 650 + Math.floor(i / 20) * 30, 3, 3); // pegboard
  k.strokeStyle = pc(p, "#4a4a48", "#05080f"); k.lineWidth = 8; k.lineCap = "round"; for (let i = 0; i < 9; i++) { const x = 450 + i * 44, l = 70 + 40 * hash(i); k.beginPath(); k.moveTo(x, 670); k.lineTo(x, 670 + l); k.stroke(); k.beginPath(); k.arc(x, 670 + l + 8, 10, 0, TAU); k.stroke(); } k.lineCap = "butt"; // spanners hanging
  k.fillStyle = pc(p, "#7a5a3a", "#0a0e1a"); k.fillRect(860, 840, 320, 14); k.fillRect(860, 1040, 320, 14);
  for (let i = 0; i < 6; i++) { k.fillStyle = pc(p, ["#c83a2a", "#e8c040", "#3a6aa8"][i % 3], ["#1a1020", "#1a1a20", "#0e1830"][i % 3]); k.fillRect(880 + i * 46, 980 - 40 * hash(i), 36, 60 + 40 * hash(i)); } // oil cans (no brands)
  for (let i = 0; i < 5; i++) { k.fillStyle = pc(p, "#2a2a28", "#04070e"); k.beginPath(); k.ellipse(1150, 1450 - i * 52, 90, 30, 0, 0, TAU); k.fill(); k.fillStyle = pc(p, "#5a5a54", "#0c1220"); k.beginPath(); k.ellipse(1150, 1450 - i * 52, 40, 12, 0, 0, TAU); k.fill(); } // tyre stack (right; out of the text zone, background)
  for (const x of [80, 180]) { k.fillStyle = pc(p, "#3a5a8a", "#0c162c"); k.fillRect(x, 1260, 90, 240); k.strokeStyle = INKL(p, 0.6); k.lineWidth = 3; k.beginPath(); k.moveTo(x, 1320); k.lineTo(x + 90, 1320); k.moveTo(x, 1420); k.lineTo(x + 90, 1420); k.stroke(); } // oil drums
  // floor: oily concrete
  const fg0 = k.createLinearGradient(0, 1500, 0, 2140); fg0.addColorStop(0, pc(p, "#9a9484", "#0c1424")); fg0.addColorStop(1, pc(p, "#86806e", "#0a1120")); k.fillStyle = fg0; k.fillRect(-300, 1500, 1680, 640);
  for (let i = 0; i < 30; i++) { k.fillStyle = pc(p, "rgba(30,26,20,0.3)", "rgba(0,0,0,0.35)"); k.beginPath(); k.ellipse(-200 + hash(i * 4.1) * 1500, 1520 + hash(i * 2.3) * 600, 30 + 70 * hash(i), 8 + 16 * hash(i), 0, 0, TAU); k.fill(); }
  k.fillStyle = pc(p, "#c83a2a", "#1a1020"); k.fillRect(700, 1560, 140, 60); k.fillStyle = pc(p, "#8a8a84", "#141c2e"); for (let i = 0; i < 6; i++) k.fillRect(710 + i * 22, 1550, 14, 12); // toolbox
}
function drawWorkshop(c: C2, p: Pal, _u: number, t: number, L: LayerFn) {
  const g0 = gust(t);
  L(1); cached(c, p, "h20_shop", -300, -300, 1680, 2440, 0.5, (k) => workshop(k, p));
  birdsV(c, p, t, 3, 21, 80);
  for (let i = 0; i < 4; i++) { const bx = 300 + i * 160 + 6 * Math.sin(t * 1.5 + i), by = 418 - 5 * pos(Math.sin(t * 1.9 + i * 2)); c.fillStyle = pc(p, "#5a4030", "#03060c"); c.beginPath(); c.ellipse(bx, by, 9, 6, 0, 0, TAU); c.arc(bx + 7, by - 5, 4, 0, TAU); c.fill(); } // sparrows on the roof edge
  // the radio on the shelf: speaker pulsing, music notes drifting, antenna
  { const rx = 960, ry = 800, beat = Math.pow(pos(Math.sin(t * 7.2)), 4); c.fillStyle = pc(p, "#3a3a38", "#05080f"); rr(c, rx - 70, ry - 46, 140, 46, 8); c.fill(); c.fillStyle = pc(p, "#8a8476", "#1a2236"); c.beginPath(); c.arc(rx - 30, ry - 23, 15 + 2 * beat, 0, TAU); c.fill(); c.fillRect(rx + 10, ry - 34, 46, 10);
    c.strokeStyle = pc(p, "#6a6a66", "#141c2e"); c.lineWidth = 3; c.beginPath(); c.moveTo(rx + 60, ry - 46); c.lineTo(rx + 100, ry - 170); c.stroke();
    for (let i = 0; i < 4; i++) { const q = fmod(t / 2 + i / 4, 1); c.globalAlpha = clamp(Math.min(q * 4, (1 - q) * 3)); txt(c, i % 2 ? "♪" : "♫", rx - 40 - q * 120 + 20 * Math.sin(q * 6 + i), ry - 70 - q * 160, 30, pc(p, "#2a2420", "#6a7aa0"), "center", 700); c.globalAlpha = 1; }
    c.strokeStyle = pc(p, `rgba(40,30,20,${0.3 * beat})`, `rgba(120,140,180,${0.3 * beat})`); c.lineWidth = 2; for (let k2 = 1; k2 < 3; k2++) { c.beginPath(); c.arc(rx - 30, ry - 23, 20 + k2 * 12 + 6 * beat, Math.PI * 0.7, Math.PI * 1.3); c.stroke(); } }
  // spanners swaying a little, a standing fan oscillating, a chicken outside pecking, flies
  { const fa = Math.sin(t * 0.8), fx = 700, fy = 1180; c.strokeStyle = pc(p, "#3a3a38", "#05080f"); c.lineWidth = 6; c.beginPath(); c.moveTo(fx, 1500); c.lineTo(fx, fy + 40); c.stroke(); c.fillStyle = pc(p, "#4a6a8a", "#0c162c"); c.beginPath(); c.ellipse(fx, fy, 50 * (0.4 + 0.6 * Math.abs(Math.cos(fa))), 54, 0, 0, TAU); c.fill(); c.strokeStyle = pc(p, "rgba(240,236,220,0.6)", "rgba(100,120,160,0.5)"); c.lineWidth = 2; for (let i = 0; i < 4; i++) { const a = t * 30 + i * 1.57; c.beginPath(); c.moveTo(fx, fy); c.lineTo(fx + Math.cos(a) * 40 * Math.abs(Math.cos(fa)), fy + Math.sin(a) * 44); c.stroke(); } c.fillStyle = pc(p, "#2a2a28", "#04070e"); c.fillRect(fx - 40, 1490, 80, 12); }
  { const q = fmod(t / 2.4, 1), peck = gs(q - 0.5, 0.06), hx = -80, hy = 1600; c.fillStyle = pc(p, "#a05a2a", "#120e1a"); c.beginPath(); c.ellipse(hx, hy, 40, 28, 0, 0, TAU); c.fill(); c.beginPath(); c.arc(hx + 34, hy - 26 + 30 * peck, 14, 0, TAU); c.fill(); c.fillStyle = pc(p, "#c83a2a", "#2a1018"); c.beginPath(); c.arc(hx + 36, hy - 42 + 30 * peck, 6, 0, TAU); c.fill(); c.strokeStyle = pc(p, "#c8a040", "#14161e"); c.lineWidth = 3; c.beginPath(); c.moveTo(hx - 6, hy + 26); c.lineTo(hx - 8, hy + 50); c.moveTo(hx + 8, hy + 26); c.lineTo(hx + 10, hy + 50); c.stroke(); }
  for (let i = 0; i < 4; i++) { const a = t * 2.4 + i * 1.7; c.fillStyle = pc(p, "#2a2620", "#b0b8c8"); c.beginPath(); c.arc(600 + 50 * Math.cos(a), 1300 + 30 * Math.sin(a * 1.3), 2.2, 0, TAU); c.fill(); }
  { const q = fmod(t / 1.3, 1); if (q < 0.3) { c.fillStyle = pc(p, "#1a1814", "#020408"); c.beginPath(); c.arc(BIKE.x + 180, lerp(1440, 1500, q / 0.3), 3, 0, TAU); c.fill(); } } // an oil drip from the engine
  fogBand(c, p, 1000, 110, lit(p) ? 0.1 : 0.18, t, 121, -300, 1380);
  // the kapcai on its stand
  L(1); groundShadow(c, p, BIKE.x + 0.5 * BIKE.L, BIKE.y + 4, 260, 16, 0.45);
  A_kapcai(c, p, t);
  // mechanic 1: crouched at the rear wheel with a spanner (working, small wrist turns)
  const hub: P2 = [BIKE.x, BIKE.y - 0.235 * BIKE.L], MH = 680, tw = Math.sin(t * 3.2);
  const J1 = penduduk(c, p, BIKE.x - 210, BIKE.y, MH, OVER(p), { dir: 1, posture: "crouch", lean: 0.2, head: 0.3, gripB: "fist", reachB: [hub[0] - 40 + 6 * tw, hub[1] + 8 * tw], gripF: "open", reachF: [hub[0] - 70, hub[1] - 40], idle: { t, seed: 4, amount: 0.4 } }, { t, seed: 4 });
  { const a = J1.anchB.c, ang = -0.4 + 0.3 * tw; c.strokeStyle = pc(p, "#8a8a84", "#1a2236"); c.lineWidth = 8; c.lineCap = "round"; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(a[0] + Math.cos(ang) * 60, a[1] + Math.sin(ang) * 60); c.stroke(); c.lineCap = "butt"; }
  // mechanic 2: standing at the right with a rag, laughing; at [tiada] he shrugs (palms up), then settles
  const sh = settle(t, K_TI, K_TI + 0.6, 0, 1) * (1 - sst(K_TI + 1.1, K_TI + 1.6, t)), laugh = (1 - sh) * pos(Math.sin(t * 2.1)) * (t < K_TI ? 1 : 0.6);
  const mx = 860, MH2 = 700;
  groundShadow(c, p, mx, BIKE.y + 4, 90, 10, 0.4);
  const pose2 = sh > 0.02
    ? { dir: -1 as const, head: -0.12 * sh, gripF: "open" as const, gripB: "open" as const, curlF: 0.1, curlB: 0.1, reachF: [mx - 0.22 * MH2, BIKE.y - 0.6 * MH2 - 0.08 * MH2 * sh] as P2, reachB: [mx + 0.14 * MH2, BIKE.y - 0.6 * MH2 - 0.08 * MH2 * sh] as P2, idle: { t, seed: 36, amount: 0.3 } }
    : { dir: -1 as const, head: -0.1 * laugh, jaw: 0.5 * laugh, gripB: "fist" as const, reachB: [mx - 0.16 * MH2, BIKE.y - 0.52 * MH2 + 10 * laugh] as P2, idle: { t, seed: 36, amount: 0.6 } };
  const J2 = penduduk(c, p, mx, BIKE.y, MH2, OVER(p, 1), pose2, { t, seed: 36 });
  if (sh <= 0.02) { const a = J2.anchB.c; c.fillStyle = pc(p, "#c8b48a", "#2a3450"); c.beginPath(); c.moveTo(a[0], a[1]); c.quadraticCurveTo(a[0] - 20, a[1] + 40 + 6 * Math.sin(t * 2), a[0] - 4, a[1] + 80); c.lineTo(a[0] + 14, a[1] + 70); c.quadraticCurveTo(a[0] + 4, a[1] + 34, a[0] + 10, a[1]); c.fill(); } // rag
  specks(c, p, t, 30, 0, 1080, 500, 1700, 123, 0.35);
  L(1.35); fg(c, p, L, () => { c.fillRect(1040, -300, 90, 2500); }, 12);
  for (let i = 0; i < 3; i++) { const q = fmod(t / 3 + i / 3, 1); A.puff(c, p, 140 + 30 * i, 1260 - q * 200, 30 + 40 * q, 0.12 * (1 - q), "250,248,240", "120,140,180"); } // kopi steam / exhaust haze
  void cicak; void TUBE;
}
function A_kapcai(c: C2, p: Pal, t: number) {
  kapcai(c, p, BIKE.x, BIKE.y, BIKE.L, pc(p, "#8a2a24", "#120c18"), { t, dir: 1, spin: 0.2 * Math.sin(t * 3.2) });
}
const workshopLights = (_u: number, t: number): Light[] => [spot(540, -100, 1600, 0.65, NOON), spot(540, 1400, 1000, 0.45, NOON), cone([700, 430], [600, 1500], 120, 0.55, SUNC, 0.8), cone([300, 430], [260, 1500], 90, 0.45, SUNC, 0.7), spot(960, 780, 200, 0.15 + 0.05 * Math.sin(t * 7.2), WARM)];
const workshopCam = (_u: number, t: number): Cam => ({ z: move(t, KA, KB, 1.12, 1.24) + 0.02 * settle(t, K_TI, K_TI + 0.6, 0, 1), cx: move(t, KA, KB, 540, 610), cy: move(t, KA, KB, 1100, 1110), rot: 0 });

// =================================================================================================
// 4. REOPEN (35.76-39.43): a) daylight at the village clinic: the grille folds open, a nurse peels the "DITUTUP SEMENTARA" notice off the
//    glass; b) [semula] inside: patients at the counter again, nurses at work, sun through the louvres, the queue number ticks.
// =================================================================================================
const [RA, RB] = SHOT_RANGE("reopen"), R_SE = snap(CUE("semula")), PEEL0 = RA + 1.3, PEEL1 = RA + 2.2;
/** bottom-left corner of the notice as it is peeled (notice() pivots at its top-right corner) */
const noticeCorner = (peel: number): P2 => { const x = 462, y = 852, w = 156, h = 140, a = -0.03 - 0.5 * peel, dx = -w, dy = h - 14; return [x + w + dx * Math.cos(a) - dy * Math.sin(a), y + dx * Math.sin(a) + dy * Math.cos(a)]; };
function drawReopen(c: C2, p: Pal, _u: number, t: number, L: LayerFn) {
  if (t < R_SE) {
    const peel = move(t, PEEL0, PEEL1, 0, 1), gone = sst(PEEL1 - 0.1, PEEL1 + 0.15, t);
    A.drawClinicExt(c, p, L, t, { night: false, grilleOpen: move(t, RA + 0.1, RA + 1.1, 0, 0.92), peel, gone, lockShut: 0, lockSwing: 0, leaf: 0, tube: 0.9, catTurn: 0.4 });
    L(1); const NHh = 300, x = 372, y = A.CL.base + 4, cn = noticeCorner(peel), reachK = sst(RA + 0.9, PEEL0, t);
    groundShadow(c, p, x + 20, y + 2, 70, 8, 0.35);
    const hand: P2 = gone > 0.5 ? [x + 70, y - 0.55 * NHh] : [lerp(x + 50, cn[0], reachK), lerp(y - 0.5 * NHh, cn[1], reachK)];
    const J = nurse(c, p, x, y, NHh, { dir: 1, head: lerp(0.02, -0.06, reachK), gripB: "fist", reachB: hand, idle: { t, seed: 91, amount: 0.4 } }, t, { act: "stand", seed: 91 });
    if (gone > 0.01) { const a = J.anchB.c; c.globalAlpha = gone; c.fillStyle = pc(p, "#f6f2e6", "#7a8aa8"); c.save(); c.translate(a[0], a[1]); c.rotate(0.3); c.fillRect(-10, -4, 46, 36); c.fillStyle = pc(p, "#b4141a", "#c83a40"); c.fillRect(-4, 4, 34, 5); c.restore(); c.globalAlpha = 1; } // the folded notice in her hand
    return;
  }
  A.drawHall(c, p, L, t, { fan: t * 2.6, tubes: 0.9, sun: 0.9, queue: t < R_SE + 0.6 ? "001" : "002" });
  L(1); const top = A.HALL.ctrTop, fy = A.HALL.ctrBot - 30;
  nurse(c, p, 300, fy, 840, { dir: 1, head: 0.05, lean: 0.06, gripB: "fist", reachB: [410 + 6 * Math.sin(t * 5), top - 20], gripF: "open", reachF: [380, top - 12], idle: { t, seed: 93, amount: 0.5 } }, t, { act: "stand", seed: 93, shoes: false });
  c.fillStyle = pc(p, "#f0e8c8", "#22304e"); c.fillRect(420, top - 30, 40, 18);
  A.hallCounter(c, p, t);
  // patients in front of the counter: one at the glass talking, an old man with a cane behind, a woman waiting
  const y = 1660, PH = 860, tk = pos(Math.sin(t * 3.1));
  groundShadow(c, p, 720, y + 4, 220, 20, 0.35); groundShadow(c, p, 140, y + 12, 80, 10, 0.3);
  mak(c, p, 130, y + 10, PH * 0.93, p.fig, { dir: 1, head: 0.06, idle: { t, seed: 95, amount: 0.6 } }, { t, act: "worry", seed: 95 }); // a woman waiting her turn (left)
  const Jo = penduduk(c, p, 830, y - 16, PH * 0.96, p.fig, { dir: -1, lean: 0.08, gripF: "fist", reachF: [830 - 0.2 * PH, y - 0.5 * PH], idle: { t, seed: 16, amount: 0.5 } }, { t, seed: 16, old: true });
  { const a = Jo.anchF.c; c.strokeStyle = pc(p, "#5a4630", "#03050a"); c.lineWidth = 7; c.beginPath(); c.moveTo(a[0], a[1] - 12); c.lineTo(a[0] - 14, y - 16); c.stroke(); } // his cane
  penduduk(c, p, 640, y, PH, p.fig, { dir: -1, lean: 0.12, head: -0.02, jaw: 0.35 * tk, gripB: "open", curlB: 0.3, reachB: [520, top - 30], idle: { t, seed: 22, amount: 0.5 } }, { t, seed: 22 }); // at the counter, talking
  A.drawHallChairs(c, p, L);
  specks(c, p, t, 26, 100, 900, 1150, 1700, 131, 0.4);
  fg(c, p, L, () => { c.fillRect(-60, -300, 80, 2500); }, 10);
}
const reopenLights = (_u: number, t: number): Light[] => (t < R_SE ? [...A.extLights(t, { night: false, tube: 0.9, sun: 1, sunX: 900 }), spot(540, 1000, 300, 0.25, SUNC)] : A.hallLights(0.9, 0.9));
const reopenCam = A.cutsCam([
  { a: RA, z0: 1.7, z1: 1.95, cx0: 520, cy0: 980, cx1: 490, cy1: 990 },
  { a: R_SE, z0: 1.12, z1: 1.18, cx0: 560, cy0: 1040, cx1: 580, cy1: 1030 },
], RB);

// =================================================================================================
// 5. QUESTION (39.43-44.1): back to the hook (scenesA): the closed clinic at night, the tube flickering over the empty chairs. A slow pull-back
//    with the heartbeat; it ENDS on hook frame 0 (LOOP). scenesA contract: drawClinicHook(c, p, L, t), hookLights(t), HOOK_CAM0, HOOK_AMB.
// =================================================================================================
const [QA, QB] = SHOT_RANGE("question");
const qt = (t: number) => t - QB; // the hook's clock: at the end of the question it reads 0 (= hook frame 0)
const qz = (t: number) => move(t, QA, QB - 0.12, 0, 1);
function drawQuestion(c: C2, p: Pal, _u: number, t: number, L: LayerFn) { A.drawClinicHook(c, p, L, qt(t)); }
const questionLights = (_u: number, t: number): Light[] => { const hp = heartPulse(t); return A.hookLights(qt(t)).map((l) => (l.k === "spot" && l.i > 0.3 ? { ...l, i: l.i + 0.05 * hp } : l)); };
const questionCam = (_u: number, t: number): Cam => {
  const e = A.HOOK_CAM0, q = qz(t), pin: P2 = [540, 960];
  return { z: lerp(1.42, e.z, q) + 0.012 * heartPulse(t) * (1 - q), cx: lerp(pin[0], e.cx, q), cy: lerp(pin[1], e.cy, q), rot: 0 };
};

// ================================================================= assembly
const [ENA, ENB] = SHOT_RANGE("end");
void cricketsOn; void W; void H; void DUST; void rr;
const RAW: Shot[] = [
  { name: "moved", a: MA, b: MB, draw: drawMoved, lights: movedLights, dust: 0.3, amb: () => 0.52, cam: movedCam },
  { name: "ministry", a: IA, b: IB, draw: drawMinistry, lights: ministryLights, dust: 0.45, amb: (_u, t) => (t < I_KE ? 0.42 : 0.4), cam: ministryCam },
  { name: "workshop", a: KA, b: KB, draw: drawWorkshop, lights: workshopLights, dust: 0.4, amb: () => 0.5, cam: workshopCam },
  { name: "reopen", a: RA, b: RB, draw: drawReopen, lights: reopenLights, dust: 0.4, amb: (_u, t) => (t < R_SE ? 0.55 : 0.5), cam: reopenCam },
  { name: "question", a: QA, b: QB, draw: drawQuestion, lights: questionLights, dust: 0.25, amb: () => A.HOOK_AMB, cam: questionCam },
  { name: "end", a: ENA, b: ENB, draw: (c) => { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = "#000"; c.fillRect(0, 0, W, H); c.restore(); }, lights: () => [], amb: () => 0, cam: () => ({ z: 1.04, cx: 540, cy: 960, rot: 0 }) },
];
const NAMES = new Set(RAW.map((s) => s.name));
/** hard cuts (rice->moved, ministry->workshop, question->end; timeline dissolves sit at ministry, reopen, question): the straddling frame is drawn by the earlier shot (A.chain over A+B) */
export const SHOTS_B: Shot[] = A.chain([...A.RAW_A, ...RAW], ["moved", "workshop", "end"]).filter((s) => NAMES.has(s.name));
