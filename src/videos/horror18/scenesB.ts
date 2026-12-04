// Horror18 "Dijaga Seorang Wanita" (Tinta Suluh 15), shots B: near, hurt, told, nobody, question, end. QUALITY v2 + analytics rules.
// TRUE REPORT (Harian Metro 20/12/2025, Buletin TV3, Bomba Baling). He was found ~500 m from the search area with cuts on his elbow and
// knees and sent to Hospital Baling. His own words (katanya): a woman looked after him the whole time -> the "told" shot gets the
// amber katanya grade + grain. NEVER DRAWN: no woman, no figure, no silhouette, no ghost, no hand, no invented object. The device is
// ABSENCE only (from scenesA's hollow): the second pressed-down spot beside him, grass bending as if someone just moved, a soft low glow.
// Times only via CUE / SHOT_RANGE / heartPulse / cricketsOn / mist. In-shot cuts on half frames (snap()). Hard cuts found->near,
// near->hurt, told->nobody: the frame straddling the boundary is drawn by the earlier shot (A.chain with scenesA's shots in the pool).
// The question shot reuses scenesA's hook helper (drawBelukarHook / hookLights / HOOK_CAM0 / HOOK_AMB) and ends EXACTLY on hook frame 0.
import { C2, Pal } from "../horror1/paint";
import { Shot, Light, Cam, RGB, SHOT_RANGE, CUE, W, H, WARM, NOON, DUSK, SUNRISE, move, settle, heartPulse, cricketsOn, mist } from "./types";
import { lit, fogBand, fg, hash, clamp, lerp, gust } from "./kit";
import { penduduk, kawan, sizeFor } from "./cast";
import type { SidePose } from "./cast";
import { sideJoints } from "../shared/rig4";
import * as A from "./scenesA";
import { TAU, P2, pc, sst, fmod, gs, snap, spot, cached, cachedBlur, glowDot, puff, flyer, fireflies, lalang, resam, fallLeaf, litter, leafS, web, ant, frog, cricket, groundShadow, rubberTree, crown, chair,
  GRASS, FERN, INKL, shade, hi, drawHollow, hollowLights, drawMap, mapLights, MAP, pakcik, PAKCIK_SEED, D2, MAN } from "./scenesA";

type LayerFn = (d: number) => void;
const DK = (p: Pal) => !lit(p);
const RED: RGB = [255, 64, 50], BLUE: RGB = [90, 140, 255];
const WOOD = (p: Pal) => pc(p, "#9a7a54", "#0f1626"), WOOD2 = (p: Pal) => pc(p, "#76593a", "#0b111f");
const SKIN = (p: Pal) => p.fig;
const cvl = (p: Pal, a = 1) => (lit(p) ? `rgba(228,212,178,${Math.min(1, 0.62 * a).toFixed(3)})` : `rgba(84,104,142,${Math.min(1, 0.3 * a).toFixed(3)})`);
function txt(g: C2, s: string, x: number, y: number, px: number, col: string, wt = 700, al: CanvasTextAlign = "center") {
  g.font = `${wt} ${Math.max(4, Math.round(px))}px "DejaVu Sans", Arial, sans-serif`; g.textAlign = al; g.textBaseline = "middle"; g.fillStyle = col; g.fillText(s, x, y);
}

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

// ================================================================= ambulance (side view sprite, light bar live)
const SPR = new Map<string, HTMLCanvasElement>();
function sprite(p: Pal, key: string, w: number, h: number, res: number, paint: (g: C2) => void) {
  const k = key + ":" + p.mode; let cv = SPR.get(k);
  if (!cv) { cv = document.createElement("canvas"); cv.width = Math.ceil(w * res); cv.height = Math.ceil(h * res); const g = cv.getContext("2d")!; g.scale(res, res); g.lineCap = "round"; g.lineJoin = "round"; paint(g); SPR.set(k, cv); }
  return cv;
}
function paintAmbulance(g: C2, p: Pal) {
  g.translate(460, 420);
  const bodyC = pc(p, "#f2eee2", "#2a3450"), dark = pc(p, "#2a2622", "#04060c"), stripe = pc(p, "#c84030", "#3a1824"), glass = pc(p, "#6a7480", "#0c1424"), ink = pc(p, "rgba(22,14,10,0.85)", "rgba(0,0,0,0.6)");
  g.fillStyle = bodyC; g.beginPath(); g.moveTo(-410, -60); g.lineTo(-410, -360); g.lineTo(230, -360); g.quadraticCurveTo(300, -350, 330, -250); g.lineTo(400, -200); g.quadraticCurveTo(420, -150, 410, -60); g.closePath(); g.fill();
  if (lit(p)) { g.strokeStyle = ink; g.lineWidth = 3; g.stroke(); }
  g.fillStyle = stripe; g.fillRect(-410, -190, 820, 26); g.fillRect(-410, -152, 820, 8);
  for (let k = 0; k < 16; k++) { g.fillStyle = k % 2 ? stripe : pc(p, "#e8d040", "#2a2a30"); g.fillRect(-410 + k * 51, -120, 51, 18); } // battenburg strip
  g.fillStyle = glass; g.beginPath(); g.moveTo(200, -340); g.lineTo(240, -340); g.quadraticCurveTo(290, -330, 312, -250); g.lineTo(200, -250); g.closePath(); g.fill();
  g.fillRect(-380, -320, 150, 70); g.fillRect(-200, -320, 150, 70);
  g.fillStyle = pc(p, "rgba(255,255,250,0.5)", "rgba(80,100,140,0.4)"); g.fillRect(-372, -312, 134, 18); g.fillRect(-192, -312, 134, 18);
  g.strokeStyle = ink; g.lineWidth = 3; g.beginPath(); g.moveTo(-405, -355); g.lineTo(-405, -65); g.moveTo(180, -355); g.lineTo(180, -65); g.moveTo(-20, -350); g.lineTo(-20, -65); g.stroke();
  g.fillStyle = dark; g.fillRect(150, -230, 24, 8); g.fillRect(-60, -230, 24, 8);
  txt(g, "AMBULANS", -100, -228, 46, pc(p, "#c84030", "#0a0e18"), 900);
  g.fillStyle = pc(p, "#f6f2e0", "#6a7a9a"); g.beginPath(); g.ellipse(400, -170, 12, 20, 0, 0, TAU); g.fill();
  g.fillStyle = dark; g.fillRect(300, -300, 16, 40);
  g.fillStyle = pc(p, "#8a8070", "#141a28"); g.fillRect(-420, -80, 830, 22);
  for (const wx of [-260, 250]) { g.fillStyle = dark; g.beginPath(); g.arc(wx, -60, 62, 0, TAU); g.fill(); g.fillStyle = pc(p, "#c8c4b8", "#2a3450"); g.beginPath(); g.arc(wx, -60, 30, 0, TAU); g.fill(); g.fillStyle = dark; g.beginPath(); g.arc(wx, -60, 10, 0, TAU); g.fill(); }
  g.fillStyle = dark; g.fillRect(140, -385, 170, 25);
}
/** ambulance side view; (x, y) = road point under the middle; L = length px; t drives the light bar + wheel spin (spin = distance moved) */
function ambulance(c: C2, p: Pal, x: number, y: number, L: number, t: number, spin = 0) {
  const cv = sprite(p, "h18_ambulans", 920, 470, 1, (g) => paintAmbulance(g, p)), k = L / 820;
  c.save(); c.translate(x, y); c.scale(k, k); c.drawImage(cv, -460, -420, 920, 470);
  for (const wx of [-260, 250]) { const a = spin / 62; c.strokeStyle = pc(p, "#5a5650", "#101828"); c.lineWidth = 5; c.beginPath(); for (let i = 0; i < 3; i++) { const b = a + (i * TAU) / 3; c.moveTo(wx + Math.cos(b) * 12, -60 + Math.sin(b) * 12); c.lineTo(wx + Math.cos(b) * 28, -60 + Math.sin(b) * 28); } c.stroke(); }
  const r = Math.pow(Math.max(0, Math.cos(t * 7)), 3), b = Math.pow(Math.max(0, Math.cos(t * 7 + Math.PI)), 3);
  c.fillStyle = pc(p, `rgb(255,${Math.round(200 - 120 * r)},${Math.round(190 - 120 * r)})`, `rgb(${Math.round(90 + 165 * r)},30,30)`); c.beginPath(); c.roundRect(150, -410, 70, 28, 8); c.fill();
  c.fillStyle = pc(p, `rgb(${Math.round(210 - 120 * b)},${Math.round(220 - 80 * b)},255)`, `rgb(30,${Math.round(40 + 80 * b)},${Math.round(90 + 165 * b)})`); c.beginPath(); c.roundRect(232, -410, 70, 28, 8); c.fill();
  if (DK(p)) { glowDot(c, 185, -396, 220, 0.6 * r, "255,60,40"); glowDot(c, 267, -396, 220, 0.6 * b, "90,140,255"); }
  c.restore();
}
const barRB = (t: number) => [Math.pow(Math.max(0, Math.cos(t * 7)), 3), Math.pow(Math.max(0, Math.cos(t * 7 + Math.PI)), 3)];

// =================================================================================================
// 1. NEAR (23.1-25.82): the top-down map again: the 2 km ring round the house (the search area), the torch dots fade; the find spot
//    appears just outside it ("DITEMUI"); at [pencarian] a line measures 500 m from the ring to the find spot (push in on it).
// =================================================================================================
const [NRA, NRB] = SHOT_RANGE("near"), NR_LI = CUE("lima"), NR_PE = CUE("pencarian");
const NR_MID: P2 = [(MAP.edge[0] + MAP.find[0]) / 2, (MAP.edge[1] + MAP.find[1]) / 2];
function drawNear(c: C2, p: Pal, _u: number, t: number, L: LayerFn) {
  drawMap(c, p, L, t, { ring: 1, dots: 1 - sst(NRA, NRA + 0.9, t), find: sst(NR_LI - 0.25, NR_LI + 0.3, t), measure: sst(NR_PE - 0.05, NR_PE + 0.6, t) });
  // a paper corner fold + a pencil tick at the ring (map life: the dashed ring crawls, the find circle breathes)
  L(1); c.strokeStyle = pc(p, "rgba(60,40,20,0.5)", "rgba(0,0,0,0.5)"); c.lineWidth = 2; c.beginPath(); c.moveTo(MAP.edge[0] - 26, MAP.edge[1] + 20); c.lineTo(MAP.edge[0] - 14, MAP.edge[1] + 34); c.stroke();
}
const nearCam = (_u: number, t: number): Cam => {
  const q = move(t, NR_LI - 0.2, NR_PE + 0.4, 0, 1);
  return { z: lerp(1.08, 1.75, q), cx: lerp(560, NR_MID[0] + 40, q), cy: lerp(930, NR_MID[1] + 10, q), rot: 0 };
};

// =================================================================================================
// 2. HURT (25.82-29.64): a) close on his bandaged elbow resting on his bandaged knee (clean gauze, crepe wraps, a plaster; no gore),
//    the ambulance light blinking out of focus behind. b) the ambulance on the kampung road, light bar turning, villagers watching;
//    at [hospital] it pulls away toward Hospital Baling.
// =================================================================================================
const [HUA, HUB] = SHOT_RANGE("hurt"), HU_SI = CUE("siku"), HU_AM = snap(lerp(CUE("siku"), CUE("hospital"), 0.5)), HU_HO = CUE("hospital");
function huBack(k: C2, p: Pal) {
  const g = k.createLinearGradient(0, -200, 0, 2120); g.addColorStop(0, pc(p, "#c8ccb8", "#16223a")); g.addColorStop(0.5, pc(p, "#9aa478", "#101a2e")); g.addColorStop(1, pc(p, "#7a7a52", "#0a1222")); k.fillStyle = g; k.fillRect(-200, -200, 1480, 2320);
  for (let i = 0; i < 14; i++) rubberTree(k, p, -150 + i * 100 + 40 * hash(i), 1300, -200, 30 + 20 * hash(i), 0, 8000 + i, { panel: false, detail: 0.3, col: pc(p, "#a8a490", "#122038") });
  for (let i = 0; i < 20; i++) crown(k, -200 + hash(i * 2.2) * 1480, -100 + hash(i * 1.1) * 400, 140, 8100 + i, pc(p, "#8a9a70", "#0c1830"), 24);
  k.fillStyle = pc(p, "#b08a62", "#141a2a"); k.fillRect(-200, 1250, 1480, 200); // laterite road
}
/** a crepe bandage wrapped round a joint: one smooth sleeve over the limb (dir = limb axis), spiral wrap lines, gauze weave, a tucked end */
function bandage(c: C2, p: Pal, ctr: P2, dir: P2, w: number, len: number, seed: number, tail = true) {
  const ang = Math.atan2(dir[1], dir[0]), bw = w * 1.12;
  c.save(); c.translate(ctr[0], ctr[1]); c.rotate(ang);
  c.fillStyle = pc(p, "#efe8da", "#26304a"); c.beginPath(); c.roundRect(-len / 2, -bw / 2, len, bw, bw * 0.42); c.fill();
  c.save(); c.clip();
  c.fillStyle = shade(p, 0.2); c.fillRect(-len / 2, bw * 0.12, len, bw * 0.4); // underside shade (roundness)
  c.fillStyle = pc(p, "rgba(255,255,250,0.5)", "rgba(80,100,140,0.25)"); c.fillRect(-len / 2, -bw * 0.38, len, bw * 0.14); // top sheen
  c.strokeStyle = pc(p, "rgba(110,94,74,0.55)", "rgba(0,0,0,0.4)"); c.lineWidth = 2; c.beginPath(); const step = bw * 0.36; for (let x = -len / 2 - bw; x < len / 2 + bw; x += step) { c.moveTo(x, -bw / 2); c.quadraticCurveTo(x + bw * 0.22, 0, x + bw * 0.34, bw / 2); } c.stroke(); // spiral turns
  c.strokeStyle = pc(p, "rgba(140,120,96,0.25)", "rgba(0,0,0,0.2)"); c.lineWidth = 1; c.beginPath(); for (let i = 0; i < 40; i++) { const x = -len / 2 + hash(seed + i * 1.3) * len, y = -bw / 2 + hash(seed + i * 2.9) * bw; c.moveTo(x, y); c.lineTo(x + 5, y + 1); } c.stroke(); // weave
  if (lit(p)) { c.fillStyle = "rgba(196,150,70,0.14)"; c.beginPath(); c.ellipse(len * 0.05, 0, len * 0.22, bw * 0.3, 0, 0, TAU); c.fill(); } // faint antiseptic tint (no blood)
  c.restore();
  c.strokeStyle = INKL(p, 1); c.lineWidth = 2.4; c.beginPath(); c.roundRect(-len / 2, -bw / 2, len, bw, bw * 0.42); c.stroke();
  if (tail) { c.lineWidth = 1.6; c.beginPath(); c.moveTo(len * 0.3, -bw * 0.5); c.quadraticCurveTo(len * 0.36, 0, len * 0.3, bw * 0.5); c.stroke(); c.fillStyle = pc(p, "#a8a8a0", "#3a4460"); c.fillRect(len * 0.3 - 5, -4, 10, 8); } // tucked turn + clip
  c.restore();
}
/** medium close: he sits on a low wooden bench (side view, facing right), forearm resting on his knee; the kain pelikat is hitched
 *  above the near knee (bare shin = plain fill, kain = plaid); the near elbow and knee are dressed (clean bandages), a plaster on the shin. */
const HM = { x: 330, y: 1990, h: 1500, seat: 0.3 };
function drawHurtFigure(c: C2, p: Pal, t: number) {
  const u = HM.h;
  // first a dry pass to find the knee, then the real figure with the near hand resting just past the knee
  const pose0: SidePose = { dir: 1, sit: HM.seat * u, lean: 0.12, head: 0.16 + 0.03 * Math.sin(t * 0.6), eye: 0.3, gripF: "relaxed", curlF: 0.6, breath: (t * TAU) / 3.6, idle: { t, seed: PAKCIK_SEED, amount: 0.3 } };
  const Jd = sideJoints(HM.x, HM.y, u, { age: "elder", ...pose0 });
  const knee = Jd.LB.k, ank = Jd.LB.a, seatY = HM.y - HM.seat * u;
  c.fillStyle = WOOD(p); c.fillRect(HM.x - 420, seatY - 4, 760, 30); c.strokeStyle = WOOD2(p); c.lineWidth = 22; c.beginPath(); c.moveTo(HM.x - 360, seatY + 20); c.lineTo(HM.x - 380, HM.y + 40); c.moveTo(HM.x + 260, seatY + 20); c.lineTo(HM.x + 280, HM.y + 40); c.stroke();
  if (lit(p)) { c.strokeStyle = p.ink; c.lineWidth = 2; c.strokeRect(HM.x - 420, seatY - 4, 760, 30); }
  const J = pakcik(c, p, HM.x, HM.y, u, { ...pose0, gripB: "relaxed", curlB: 0.5, reachB: [knee[0] + 0.07 * u, knee[1] - 0.035 * u] }, t);
  // bare near shin below the hitched kain (plain fill over the plaid), the kain hem just above the knee
  const v: P2 = [ank[0] - knee[0], ank[1] - knee[1]], vl = Math.hypot(v[0], v[1]), n: P2 = [-v[1] / vl, v[0] / vl], lw = 0.06 * u;
  c.fillStyle = p.fig; c.beginPath(); c.moveTo(knee[0] + n[0] * lw, knee[1] + n[1] * lw - 0.02 * u); c.lineTo(ank[0] + n[0] * lw * 0.6, ank[1] + n[1] * lw * 0.6); c.lineTo(ank[0] - n[0] * lw * 0.6, ank[1] - n[1] * lw * 0.6); c.lineTo(knee[0] - n[0] * lw, knee[1] - n[1] * lw - 0.02 * u); c.closePath(); c.fill();
  c.beginPath(); c.arc(knee[0], knee[1], lw * 1.05, 0, TAU); c.fill();
  c.strokeStyle = cvl(p, 0.9); c.lineWidth = 2.5; c.beginPath(); c.moveTo(knee[0] + n[0] * lw * 0.7, knee[1] + n[1] * lw * 0.7 + 0.04 * u); c.lineTo(ank[0] + n[0] * lw * 0.45, ank[1] + n[1] * lw * 0.45 - 0.03 * u); c.stroke(); // shin edge
  c.lineWidth = 1.2; c.beginPath(); for (let i = 0; i < 10; i++) { const q = 0.25 + 0.6 * hash(i * 3.1); c.moveTo(lerp(knee[0], ank[0], q) + (hash(i) - 0.5) * lw, lerp(knee[1], ank[1], q)); c.lineTo(lerp(knee[0], ank[0], q) + (hash(i) - 0.5) * lw + 3, lerp(knee[1], ank[1], q) + 9); } c.stroke();
  c.strokeStyle = INKL(p, 1); c.lineWidth = 3; c.beginPath(); c.moveTo(knee[0] - 0.09 * u, knee[1] - 0.06 * u); c.quadraticCurveTo(knee[0] - 0.05 * u, knee[1] - 0.02 * u, knee[0] - 0.075 * u, knee[1] + 0.06 * u); c.stroke(); // kain hem (hitched)
  bandage(c, p, [knee[0] + 0.012 * u, knee[1] + 0.02 * u], v, lw * 1.75, 0.1 * u, 3, false);
  { c.save(); c.translate(lerp(knee[0], ank[0], 0.55) + n[0] * lw * 0.3, lerp(knee[1], ank[1], 0.55)); c.rotate(Math.atan2(v[1], v[0]) + Math.PI / 2); c.fillStyle = pc(p, "#e0c8a8", "#202a44"); c.beginPath(); c.roundRect(-0.03 * u, -0.012 * u, 0.06 * u, 0.024 * u, 6); c.fill(); c.strokeStyle = INKL(p, 0.9); c.lineWidth = 1.4; c.stroke(); c.fillStyle = pc(p, "#f6f0e6", "#2a3450"); c.fillRect(-0.01 * u, -0.008 * u, 0.02 * u, 0.016 * u); c.restore(); } // plaster
  // the near elbow dressed (bandage along the forearm axis, centred on the elbow)
  const el = J.AB.el, ha = J.AB.ha;
  bandage(c, p, [lerp(el[0], ha[0], 0.06), lerp(el[1], ha[1], 0.06)], [ha[0] - el[0], ha[1] - el[1]], 0.052 * u, 0.11 * u, 9);
  return J;
}
function drawHurtClose(c: C2, p: Pal, t: number, L: LayerFn) {
  L(0.4); cachedBlur(c, p, "h18_hu_back", -200, -200, 1480, 2320, 0.3, 8, (k) => huBack(k, p));
  // the ambulance far behind (out of focus): its light bar blinking as soft red/blue bokeh, leaves of the kampung trees
  const [r, b] = barRB(t);
  if (DK(p)) { glowDot(c, 880, 1150, 140, 0.55 * r, "255,60,40"); glowDot(c, 960, 1150, 140, 0.55 * b, "90,140,255"); for (let i = 0; i < 8; i++) glowDot(c, 100 + hash(i * 3.1) * 900, 200 + hash(i * 1.7) * 700, 60 + 40 * hash(i), 0.12 + 0.05 * Math.sin(t + i), "255,240,210"); }
  for (let i = 0; i < 3; i++) fallLeaf(c, p, t, i + 30, 0, 1080, 0, 1300, 6, 28);
  L(1); drawHurtFigure(c, p, t);
  // a fly settling on the bandage, ants on the kain? no: just a gnat and dust motes in the sun
  { const a = t * 2.4, fx = 560 + 50 * Math.cos(a) + 30 * Math.sin(t * 0.7), fy = 700 + 30 * Math.sin(a * 1.3); c.fillStyle = pc(p, "#2a2018", "#020308"); c.beginPath(); c.arc(fx, fy, 3, 0, TAU); c.fill(); c.strokeStyle = pc(p, "rgba(40,30,20,0.5)", "rgba(80,100,140,0.4)"); c.lineWidth = 0.8; c.beginPath(); c.moveTo(fx - 6, fy - 3 * Math.sin(t * 60)); c.lineTo(fx + 6, fy + 3 * Math.sin(t * 60)); c.stroke(); }
  fg(c, p, L, () => { for (let i = 0; i < 4; i++) leafS(c, 1120, 1600 + i * 70, 280, Math.PI + 0.4 + i * 0.16 + 0.04 * Math.sin(t * 0.8 + i), 36, p.fig); }, 10);
}
// b) the ambulance on the kampung road
const AM_X0 = 520, AM_Y = 1300, AM_L = 760;
const amX = (t: number) => AM_X0 + move(t, HU_HO - 0.1, HUB + 1.4, 0, 1500);
function huRoad(k: C2, p: Pal) {
  const g = k.createLinearGradient(0, -200, 0, 1200); g.addColorStop(0, pc(p, "#c0c8c4", "#14203a")); g.addColorStop(1, pc(p, "#e8e0c8", "#22304a")); k.fillStyle = g; k.fillRect(-300, -200, 1700, 1400);
  for (let i = 0; i < 40; i++) rubberTree(k, p, -300 + hash(i * 2.3) * 1700, 1060 + hash(i) * 30, -200, 10 + 14 * hash(i * 3), (hash(i * 4) - 0.5) * 0.04, i * 17 + 300, { panel: false, detail: 0.4, col: pc(p, "#a8a694", "#0e1628") });
  for (let i = 0; i < 30; i++) crown(k, -300 + hash(i * 1.7) * 1700, -150 + hash(i * 2.9) * 420, 120 + 50 * hash(i), 9000 + i, pc(p, ["#8e9876", "#98a080", "#848c6c"][i % 3], "#0a1424"), 28);
  // a kampung house beyond the road (zinc roof, stilts) + a surau dome far
  k.fillStyle = pc(p, "#a08868", "#0f1626"); k.fillRect(80, 880, 300, 160); k.fillStyle = pc(p, "#a8a69a", "#18223a"); k.beginPath(); k.moveTo(50, 890); k.lineTo(150, 790); k.lineTo(310, 790); k.lineTo(410, 890); k.closePath(); k.fill();
  k.strokeStyle = pc(p, "#76593a", "#0b111f"); k.lineWidth = 8; k.beginPath(); for (const x of [90, 200, 300, 370]) { k.moveTo(x, 1040); k.lineTo(x, 1110); } k.stroke(); k.fillStyle = pc(p, "#3a2a1a", "#05080f"); k.fillRect(150, 920, 60, 70); k.fillRect(250, 920, 70, 60);
  k.fillStyle = pc(p, "#9a9a8a", "#0c1428"); k.beginPath(); k.arc(860, 920, 44, Math.PI, 0); k.fill(); k.fillRect(812, 920, 96, 100); k.fillRect(940, 850, 14, 170);
  // grass verge, the laterite road with tyre ruts, a drain, the far verge with lalang
  k.fillStyle = pc(p, "#8a9a58", "#0a1424"); k.fillRect(-300, 1100, 1700, 120);
  const rg = k.createLinearGradient(0, 1200, 0, 1460); rg.addColorStop(0, pc(p, "#c09068", "#1a1a2a")); rg.addColorStop(1, pc(p, "#a87a52", "#121424")); k.fillStyle = rg; k.fillRect(-300, 1200, 1700, 260);
  k.strokeStyle = pc(p, "rgba(90,56,30,0.45)", "rgba(0,0,0,0.4)"); k.lineWidth = 6; k.beginPath(); for (const y of [1250, 1290, 1360, 1400]) { k.moveTo(-300, y); for (let x = -300; x <= 1400; x += 40) k.lineTo(x, y + 4 * Math.sin(x * 0.02 + y)); } k.stroke();
  for (let i = 0; i < 300; i++) { k.fillStyle = pc(p, i % 2 ? "rgba(90,56,30,0.35)" : "rgba(255,230,190,0.3)", "rgba(0,0,0,0.3)"); k.beginPath(); k.ellipse(-300 + hash(i * 2.1) * 1700, 1210 + hash(i * 3.7) * 240, 3 + 3 * hash(i), 2, 0, 0, TAU); k.fill(); }
  const ng = k.createLinearGradient(0, 1460, 0, 2120); ng.addColorStop(0, pc(p, "#7a8a48", "#0a1222")); ng.addColorStop(1, pc(p, "#4a5430", "#03050b")); k.fillStyle = ng; k.fillRect(-300, 1460, 1700, 660);
  k.fillStyle = pc(p, "#6a6a5a", "#0c1220"); k.fillRect(-300, 1460, 1700, 18); // drain edge
  litter(k, p, -300, 1400, 1480, 2100, 500, 9100, 1.4);
  for (let i = 0; i < 50; i++) lalang(k, p, -300 + hash(i * 3.3) * 1700, 1120 + hash(i * 1.3) * 80, 60 + 60 * hash(i), (hash(i * 3) - 0.5) * 0.5, 9200 + i, GRASS(p, i), 1.6, 0.5);
}
const WATCHERS = [{ x: 90, y: 1520, h: sizeFor("adult", "wide") * 0.9, seed: 16, k: "p" }, { x: 250, y: 1560, h: sizeFor("adult", "wide") * 0.96, seed: 12, k: "k" }];
function drawAmbulanceRoad(c: C2, p: Pal, t: number, L: LayerFn) {
  const g0 = gust(t), x = amX(t), sp = x - AM_X0;
  L(0.5); cachedBlur(c, p, "h18_hu_road", -300, -200, 1700, 2320, 0.4, 1.5, (k) => huRoad(k, p));
  for (let i = 0; i < 4; i++) { const q = fmod((t + i * 1.7) / 7, 1); flyer(c, lerp(-120, 1200, q), 300 + i * 40 + 30 * Math.sin(q * 6 + i), 9 + i, 0.5 + 0.5 * Math.sin(t * 9 + i), pc(p, "#3a3028", "#04060e")); }
  fogBand(c, p, 1080, 60, lit(p) ? 0.22 : 0.26, t, 4, -300, 1400);
  L(1);
  // dust kicked up behind as it pulls away
  const go = sst(HU_HO - 0.1, HU_HO + 0.6, t);
  for (let i = 0; i < 10; i++) { const q = fmod(t * 0.9 + i / 10, 1), dx = x - AM_L * 0.5 - q * 260, dy = AM_Y - 30 - q * 90; puff(c, p, dx, dy, 40 + 90 * q, 0.35 * go * (1 - q), "214,180,140", "70,64,70"); }
  groundShadow(c, p, x, AM_Y + 4, AM_L * 0.55, 18, 0.5);
  ambulance(c, p, x, AM_Y, AM_L, t, sp);
  // villagers on the near verge watching it go (heads turn with it)
  for (const w of WATCHERS) {
    const look = clamp((x - w.x) / 900, -0.6, 0.6), d = (x > w.x ? 1 : -1) as 1 | -1;
    groundShadow(c, p, w.x, w.y + 3, 0.16 * w.h, 0.02 * w.h, 0.4);
    if (w.k === "p") penduduk(c, p, w.x, w.y, w.h, p.fig, { dir: d, head: -0.04 + 0.03 * Math.abs(look), idle: { t, seed: w.seed, amount: 0.5 } }, { t, seed: w.seed, act: "listen" });
    else kawan(c, p, w.x, w.y, w.h, p.fig, { dir: d, head: 0.02, idle: { t, seed: w.seed, amount: 0.5 } }, { t, seed: w.seed, act: "stand" });
  }
  // chickens scattering on the verge, a cat, lalang swaying, butterflies
  for (let i = 0; i < 3; i++) { const run = go * 120 * (i + 1), cx = 380 + i * 110 + run * (i % 2 ? 1 : -0.5), cy = 1500 + 26 * i, pk = Math.pow(Math.max(0, Math.sin(t * 2.4 + i * 1.7)), 4) * (1 - go); c.fillStyle = pc(p, ["#8a5a30", "#c8b898", "#3a2a20"][i], "#04060c"); c.beginPath(); c.ellipse(cx, cy - 22, 22, 15, -0.2, 0, TAU); c.fill(); c.beginPath(); c.arc(cx + 18, cy - 34 + 14 * pk, 8, 0, TAU); c.fill(); c.beginPath(); c.moveTo(cx - 20, cy - 26); c.lineTo(cx - 38, cy - 44); c.lineTo(cx - 28, cy - 20); c.fill(); c.strokeStyle = c.fillStyle as string; c.lineWidth = 2.4; c.beginPath(); c.moveTo(cx - 4, cy - 10); c.lineTo(cx - 6, cy); c.moveTo(cx + 4, cy - 10); c.lineTo(cx + 6, cy); c.stroke(); }
  for (let i = 0; i < 14; i++) lalang(c, p, -60 + i * 85 + 20 * hash(i), 1490 + 20 * hash(i * 2), 70 + 40 * hash(i * 3), 0.14 * Math.sin(t * 1.1 + i) * (0.5 + g0), 9300 + i, GRASS(p, i), 1.8, 0.5);
  for (let i = 0; i < 2; i++) { const bx = 500 + i * 300 + 60 * Math.sin(t * 0.7 + i), by = 1420 + 40 * Math.sin(t * 1.2 + i), f = Math.abs(Math.sin(t * 9 + i)); c.fillStyle = pc(p, ["#e8c050", "#f0ece0"][i], "#1a2440"); c.beginPath(); c.ellipse(bx - 6 * f, by, 9 * f + 2, 7, 0.3, 0, TAU); c.ellipse(bx + 6 * f, by, 9 * f + 2, 7, -0.3, 0, TAU); c.fill(); }
  L(1.3); for (let i = 0; i < 16; i++) lalang(c, p, -100 + i * 80, 1980 + 30 * hash(i), 200 + 90 * hash(i * 2), 0.08 * Math.sin(t * 0.8 + i) * (0.5 + g0), 9400 + i, pc(p, "#4a5428", "#030509"), 3, 0.6);
  fg(c, p, L, () => { lalang(c, p, -20, 1950, 800, 0.3 + 0.05 * Math.sin(t * 0.6), 9501, p.fig, 8, 0, 5); }, 9);
}
function hurtLights(_u: number, t: number): Light[] {
  const [r, b] = barRB(t);
  if (t < HU_AM) return [spot(300, 400, 1500, 0.55, NOON), spot(560, 1100, 700, 0.3, NOON), spot(900, 1150, 300, 0.3 * r, RED), spot(980, 1150, 300, 0.3 * b, BLUE)];
  const x = amX(t), k = AM_L / 820, lx = x + 220 * k;
  return [spot(700, 300, 1600, 0.6, NOON), spot(500, 1500, 900, 0.3, NOON), spot(lx - 40 * k, AM_Y - 396 * k, 260, 0.35 * r, RED), spot(lx + 40 * k, AM_Y - 396 * k, 260, 0.35 * b, BLUE)];
}
const hurtCam = (_u: number, t: number): Cam => (t < HU_AM ? { z: move(t, HUA, HU_AM, 1.06, 1.12), cx: move(t, HUA, HU_AM, 520, 560), cy: move(t, HUA, HU_AM, 1000, 980), rot: 0 }
  : { z: move(t, HU_AM, HUB + 0.4, 1.05, 1.09), cx: move(t, HU_AM, HUB + 0.4, 520, 600), cy: 1050, rot: 0 });

// =================================================================================================
// 3. TOLD (29.64-35.09), "katanya" amber + grain: a) he sits on the house steps (side view), talking calmly to villagers who listen.
//    b) his account: the hollow at night, him in his spot, the empty spot beside him glowing softly; at [wanita2] the grass beside him
//    shifts, as if someone moved. Nobody is visible.
// =================================================================================================
const [TOA, TOB] = SHOT_RANGE("told"), TO_HO = snap(lerp(CUE("kepada"), CUE("wanita2"), 0.55)), TO_W2 = CUE("wanita2");
const TS = { gy: 1420, x: 300, h: sizeFor("elder", "wide") * 1.35 };
function toSteps(k: C2, p: Pal) {
  const g = k.createLinearGradient(0, -200, 0, 1400); g.addColorStop(0, pc(p, "#b8b4a0", "#14203a")); g.addColorStop(1, pc(p, "#d8ccb0", "#22304a")); k.fillStyle = g; k.fillRect(-200, -200, 1480, 1600);
  for (let i = 0; i < 12; i++) rubberTree(k, p, 500 + hash(i * 2.3) * 800, 1150, -200, 14 + 10 * hash(i), (hash(i) - 0.5) * 0.03, 9600 + i, { panel: false, detail: 0.4, col: pc(p, "#a8a490", "#0e1628") });
  for (let i = 0; i < 14; i++) crown(k, 400 + hash(i * 1.9) * 900, -100 + hash(i * 3.1) * 360, 130, 9700 + i, pc(p, "#8e9676", "#0a1424"), 26);
  // the house wall behind him (planks, a louvred window, the stilts), the serambi floor edge above the steps
  k.fillStyle = pc(p, "#9a7a54", "#0f1626"); k.fillRect(-200, 300, 560, 760); if (lit(p)) { k.strokeStyle = "rgba(50,30,14,0.45)"; k.lineWidth = 1.4; k.beginPath(); for (let y = 310; y < 1060; y += 14) { k.moveTo(-200, y); k.lineTo(360, y); } k.stroke(); }
  k.fillStyle = pc(p, "#3a2a1a", "#05080f"); k.fillRect(40, 420, 180, 220); k.strokeStyle = pc(p, "#c8b088", "#1c2640"); k.lineWidth = 3; k.beginPath(); for (let j = 1; j < 10; j++) { k.moveTo(44, 420 + j * 22); k.lineTo(216, 418 + j * 22); } k.stroke(); k.strokeStyle = WOOD2(p); k.lineWidth = 6; k.strokeRect(40, 420, 180, 220);
  k.fillStyle = WOOD2(p); k.fillRect(-200, 1050, 620, 30); k.fillStyle = pc(p, "#2a2016", "#03050b"); k.fillRect(-200, 1080, 620, 360);
  k.strokeStyle = WOOD2(p); k.lineWidth = 18; k.beginPath(); for (const x of [-120, 120, 380]) { k.moveTo(x, 1080); k.lineTo(x, 1440); } k.stroke();
  // the stairs: five wooden treads down to a concrete bottom step, stringers, a handrail
  for (let i = 0; i < 5; i++) { const y = 1080 + i * 70, x0 = 160 + i * 40; k.fillStyle = i === 4 ? pc(p, "#b8b0a0", "#141c2c") : WOOD(p); k.fillRect(x0, y, 300, 18); if (lit(p)) { k.strokeStyle = p.ink; k.lineWidth = 1.5; k.strokeRect(x0, y, 300, 18); k.strokeStyle = "rgba(50,30,14,0.4)"; k.lineWidth = 1; k.beginPath(); k.moveTo(x0 + 10, y + 9); k.lineTo(x0 + 290, y + 9); k.stroke(); } }
  k.strokeStyle = WOOD2(p); k.lineWidth = 12; k.beginPath(); k.moveTo(150, 1070); k.lineTo(330, 1440); k.stroke(); k.lineWidth = 8; k.beginPath(); k.moveTo(470, 1060); k.lineTo(640, 1420); k.moveTo(470, 900); k.lineTo(470, 1060); k.moveTo(470, 900); k.lineTo(640, 1260); k.moveTo(640, 1260); k.lineTo(640, 1420); k.stroke();
  // the yard
  const yg = k.createLinearGradient(0, 1400, 0, 2120); yg.addColorStop(0, pc(p, "#b8986c", "#0e1220")); yg.addColorStop(1, pc(p, "#8a7050", "#04060c")); k.fillStyle = yg; k.fillRect(-200, 1400, 1480, 720);
  litter(k, p, -200, 1280, 1420, 2100, 320, 9800, 1.3);
  for (let i = 0; i < 30; i++) lalang(k, p, -200 + hash(i * 2.9) * 1480, 1460 + hash(i * 1.3) * 600, 50 + 50 * hash(i), (hash(i * 3) - 0.5) * 0.4, 9900 + i, GRASS(p, i), 1.8, 0.4);
}
function drawToldSteps(c: C2, p: Pal, t: number, L: LayerFn) {
  const g0 = gust(t), talk = 0.5 + 0.5 * Math.sin(t * 9.1) * Math.sin(t * 2.3 + 1);
  L(0.95); cached(c, p, "h18_to_steps", -200, -200, 1480, 2320, 0.5, (k) => toSteps(k, p));
  for (let i = 0; i < 3; i++) { const q = fmod((t + i * 2.3) / 8, 1); flyer(c, lerp(1200, 300, q), 240 + i * 50 + 30 * Math.sin(q * 6 + i), 9 + i, 0.5 + 0.5 * Math.sin(t * 9 + i), pc(p, "#3a3028", "#04060e")); }
  for (let i = 0; i < 6; i++) leafS(c, 1010, 900 + i * 14, 160 + 30 * hash(i), -Math.PI / 2 + (i - 2.5) * 0.5 + 0.06 * Math.sin(t * 0.9 + i) * (0.5 + g0), 34, FERN(p, i)); // banana plant edge
  L(1);
  // him: seated on the 3rd tread (chair posture), side view facing right, talking calmly; a small open-hand gesture
  const seatY = 1080 + 2 * 70, feetY = 1080 + 4 * 70 + 4, sx = 300;
  groundShadow(c, p, sx + 80, feetY + 4, 120, 14, 0.35);
  const gest = 0.5 + 0.5 * Math.sin(t * 1.3);
  pakcik(c, p, sx, feetY, TS.h, { dir: 1, sit: feetY - seatY, lean: 0.06, head: 0.02 + 0.04 * Math.sin(t * 0.7), jaw: 0.15 + 0.35 * talk, gripF: "relaxed", gripB: "open", curlB: 0.3, reachB: [sx + 0.26 * TS.h, feetY - 0.42 * TS.h - 0.03 * TS.h * gest], idle: { t, seed: PAKCIK_SEED, amount: 0.5 } }, t);
  // the villagers listening: one squatting close, two standing (facing him)
  groundShadow(c, p, 640, 1640, 90, 14, 0.4); penduduk(c, p, 640, 1640, sizeFor("adult", "wide") * 1.2, p.fig, { dir: -1, posture: "crouch", head: -0.1, idle: { t, seed: 27, amount: 0.35 } }, { t, seed: 27, act: "listen" });
  groundShadow(c, p, 820, 1580, 90, 12, 0.4); kawan(c, p, 820, 1580, sizeFor("adult", "wide") * 1.12, p.fig, { dir: -1, head: 0.08, idle: { t, seed: 12, amount: 0.4 } }, { t, seed: 12, act: "stand" });
  // life: a cat washing on the bottom step, chickens, gnats in the light, a leaf falling, ants on the stringer
  { const x = 520, y = feetY - 4, lk = Math.sin(t * 3.1); c.fillStyle = pc(p, "#3a3028", "#04060c"); c.beginPath(); c.ellipse(x, y - 14, 16, 12, 0, 0, TAU); c.fill(); c.beginPath(); c.arc(x + 12, y - 28 + 3 * lk, 9, 0, TAU); c.fill(); c.beginPath(); c.moveTo(x + 6, y - 33); c.lineTo(x + 8, y - 44); c.lineTo(x + 13, y - 36); c.moveTo(x + 15, y - 36); c.lineTo(x + 19, y - 46); c.lineTo(x + 21, y - 33); c.fill(); c.strokeStyle = c.fillStyle as string; c.lineWidth = 4; c.beginPath(); c.moveTo(x - 14, y - 6); c.quadraticCurveTo(x - 32, y - 2, x - 36, y - 18 + 4 * Math.sin(t)); c.stroke(); }
  for (let i = 0; i < 2; i++) { const cx = 720 + i * 120 + 20 * Math.sin(t * 0.3 + i), cy = 1820 + 30 * i, pk = Math.pow(Math.max(0, Math.sin(t * 2.4 + i * 1.7)), 4); c.fillStyle = pc(p, ["#8a5a30", "#c8b898"][i], "#04060c"); c.beginPath(); c.ellipse(cx, cy - 22, 22, 15, -0.2, 0, TAU); c.fill(); c.beginPath(); c.arc(cx + 18, cy - 34 + 14 * pk, 8, 0, TAU); c.fill(); c.beginPath(); c.moveTo(cx - 20, cy - 26); c.lineTo(cx - 38, cy - 44); c.lineTo(cx - 28, cy - 20); c.fill(); }
  for (let i = 0; i < 7; i++) { const a = t * (2 + 0.3 * i) + i, mx = 560 + Math.cos(a) * 60, my = 900 + Math.sin(a * 1.3) * 40; c.fillStyle = pc(p, "#2a2018", "#020308"); c.beginPath(); c.arc(mx, my, 1.6, 0, TAU); c.fill(); }
  for (let i = 0; i < 2; i++) fallLeaf(c, p, t, i + 110, 300, 1000, 300, 1600, 7, 26);
  for (let i = 0; i < 8; i++) { const q = fmod(t * 0.05 + i / 8, 1); ant(c, lerp(150, 330, q), lerp(1070, 1440, q), 2.4, 1.1, pc(p, "#2a1810", "#03040a")); }
  L(1.3); for (let i = 0; i < 14; i++) lalang(c, p, -100 + i * 90, 2000 + 30 * hash(i), 200 + 80 * hash(i * 2), 0.08 * Math.sin(t * 0.8 + i) * (0.5 + g0), 9950 + i, pc(p, "#4a4428", "#030509"), 3, 0.5);
  fg(c, p, L, () => { for (let i = 0; i < 4; i++) leafS(c, 1120, 400 + i * 70, 280, Math.PI + 0.4 + i * 0.16 + 0.04 * Math.sin(t * 0.8 + i), 36, p.fig); }, 9);
}
const toGlow = (t: number) => 0.62 + 0.06 * Math.sin(t * 0.8) + 0.3 * gs(t - TO_W2 - 0.1, 0.35);
const toBend = (t: number) => gs(t - TO_W2 - 0.35, 0.5);
function drawTold(c: C2, p: Pal, _u: number, t: number, L: LayerFn) {
  if (t < TO_HO) drawToldSteps(c, p, t, L);
  else drawHollow(c, p, L, t, { tod: "night", man: "curl", glow: toGlow(t), bend: toBend(t), head: 0.36 });
  katanya(c, p, t, 1);
}
const toldLights = (_u: number, t: number): Light[] => (t < TO_HO ? [spot(900, 300, 1500, 0.55, SUNRISE), spot(380, 1100, 700, 0.35, SUNRISE), spot(700, 1600, 800, 0.2, SUNRISE)] : hollowLights(t, { tod: "night", glow: toGlow(t) }));
const toldCam = (_u: number, t: number): Cam => (t < TO_HO ? { z: move(t, TOA - 0.3, TO_HO, 1.05, 1.1), cx: move(t, TOA - 0.3, TO_HO, 560, 520), cy: move(t, TOA - 0.3, TO_HO, 1080, 1100), rot: 0 }
  : { z: move(t, TO_HO, TOB + 0.3, 1.42, 1.56), cx: move(t, TO_HO, TOB + 0.3, 600, 610), cy: move(t, TO_HO, TOB + 0.3, 960, 975), rot: 0 });

// =================================================================================================
// 4. NOBODY (35.09-38.4): the empty hollow in the morning: both spots empty now, the second dent still pressed in the grass, dew, webs;
//    a slow push-in on the empty spot. Nothing else.
// =================================================================================================
const [NOA, NOB] = SHOT_RANGE("nobody"), NO_TA = CUE("tahu");
const drawNobody = (c: C2, p: Pal, _u: number, t: number, L: LayerFn) => drawHollow(c, p, L, t, { tod: "morning", man: "none", dew: 1, bend: 0.25 * gs(t - NO_TA - 0.3, 0.6) });
const nobodyCam = (_u: number, t: number): Cam => ({ z: move(t, NOA, NOB + 0.3, 1.08, 1.7), cx: move(t, NOA, NOB + 0.3, 560, D2[0] - 60), cy: move(t, NOA, NOB + 0.3, 990, D2[1] - 60), rot: 0 });

// =================================================================================================
// 5. QUESTION (38.4-41.45): back to the hook (scenesA): the hollow at night, him curled in one spot, the empty spot glowing faintly.
//    A slow pull-back with the heartbeat; it ENDS EXACTLY on hook frame 0 (LOOP). Local stand-in only while scenesA's exports are missing.
// =================================================================================================
const [QUA, QUB] = SHOT_RANGE("question");
type HookDraw = (c: C2, p: Pal, L: LayerFn, t: number) => void;
const SAX = A as unknown as { drawBelukarHook?: HookDraw; hookLights?: (t: number) => Light[]; HOOK_CAM0?: Cam; HOOK_AMB?: number };
const qt = (t: number) => t - QUB;                   // the hook's clock: at the end of the question it reads 0 (= hook frame 0)
const qz = (t: number) => move(t, QUA, QUB - 0.1, 0, 1);
const QCAM0: Cam = { z: 1.06, cx: 548, cy: 990, rot: 0 };
function drawQuestion(c: C2, p: Pal, _u: number, t: number, L: LayerFn) {
  if (SAX.drawBelukarHook) SAX.drawBelukarHook(c, p, L, qt(t));
  else drawHollow(c, p, L, qt(t), { tod: "night", man: "curl", glow: 0.55 });
}
const questionLights = (_u: number, t: number): Light[] => {
  const hp = heartPulse(t) * (1 - qz(t));
  const ls = SAX.hookLights ? SAX.hookLights(qt(t)) : hollowLights(qt(t), { tod: "night", glow: 0.55 });
  return ls.map((l) => (l.k === "spot" && l.col === A.EMBER ? { ...l, i: l.i * (1 + 0.25 * hp) } : l));
};
const questionCam = (_u: number, t: number): Cam => {
  const e = SAX.HOOK_CAM0 ?? QCAM0, q = qz(t), pin: P2 = [lerp(MAN.x, D2[0], 0.5) + 30, D2[1] - 120];
  return { z: lerp(1.45, e.z, q) + 0.01 * heartPulse(t) * (1 - q), cx: lerp(pin[0], e.cx, q), cy: lerp(pin[1], e.cy, q), rot: 0 };
};

// ================================================================= assembly
const [ENA, ENB] = SHOT_RANGE("end");
const RAW: Shot[] = [
  { name: "near", a: NRA, b: NRB, draw: drawNear, lights: (_u, t) => mapLights(t), dust: 0.1, amb: () => 0.3, cam: nearCam },
  { name: "hurt", a: HUA, b: HUB, draw: (c, p, _u, t, L) => (t < HU_AM ? drawHurtClose(c, p, t, L) : drawAmbulanceRoad(c, p, t, L)), lights: hurtLights, dust: 0.4, amb: (_u, t) => (t < HU_AM ? 0.4 : 0.44), cam: hurtCam },
  { name: "told", a: TOA, b: TOB, draw: drawTold, lights: toldLights, dust: 0.45, amb: (_u, t) => (t < TO_HO ? 0.36 : 0.09), cam: toldCam },
  { name: "nobody", a: NOA, b: NOB, draw: drawNobody, lights: (_u, t) => hollowLights(t, { tod: "morning" }), dust: 0.5, amb: () => 0.4, cam: nobodyCam },
  { name: "question", a: QUA, b: QUB, draw: drawQuestion, lights: questionLights, dust: 0.3, amb: (_u, t) => (SAX.HOOK_AMB ?? 0.08) + 0.015 * heartPulse(t) * (1 - qz(t)), cam: questionCam },
  { name: "end", a: ENA, b: ENB, draw: (c) => { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = "#000"; c.fillRect(0, 0, W, H); c.restore(); }, lights: () => [], amb: () => 0, cam: () => ({ z: 1.04, cx: 540, cy: 960, rot: 0 }) },
];
void WARM; void DUSK; void settle; void cricketsOn; void mist; void fireflies; void resam; void web; void frog; void cricket; void cachedBlur; void hi; void chair; void spot; void cached; void lalang; void fogBand;
/** hard cuts (found -> near, near -> hurt, told -> nobody): the frame straddling the boundary is drawn by the earlier shot. scenesA's
 *  shots are in the pool so the found shot (A) draws the frame that straddles 23.1. Dissolve boundaries and the end are left alone. */
const POOL: Shot[] = [...(((A as unknown as { SHOTS_A?: Shot[] }).SHOTS_A) ?? []), ...RAW];
export const SHOTS_B: Shot[] = A.chain ? A.chain(RAW, ["near", "hurt", "nobody"], POOL) : RAW;
