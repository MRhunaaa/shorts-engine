// CAST for Horror4 "Ikut Budak". CONTRACT: the exported signatures below are FIXED (shot agents call them now).
// The bodies are first-pass stubs; the CAST agent replaces them with detailed versions (same signatures, same sizes, same anchors).
// All people are built on horror2/rig.ts sideFigure() (side profiles, head = 0.13 H, IK reach, grips, idle life). `fill` = silhouette colour
// for the pass (p.fig / p.ink); inner detail is CARVED into the silhouette with pale lines (lit pass = woodcut white line, dark pass = faint moon-blue).
// (x, y) = point on the ground under the hip (rig convention). H = standing height in px of THAT person (use SIZE: adult wide = 0.35*1920;
// Nathiah = SIZE.nenek * adult; the child = SIZE.budak * adult).
import { C2, Pal, hash } from "../horror1/paint";
import { sideFigure, SidePose, Joints, torchCone as rigTorchCone } from "../horror2/rig";
import { Light, TORCH, RGB } from "./types";
export type { SidePose, Joints } from "../horror2/rig";

const TAU = Math.PI * 2;
const isLit = (p: Pal) => p.mode === "lit";

/** NATHIAH (77): elderly Malay woman. Baju kurung (long loose tunic to the knees, long sleeves), kain batik sarong to the ankles,
 *  tudung (head scarf) framing the face and draping over the shoulders, selipar (rubber sandals), slight stoop.
 *  o.weak 0..1 = exhausted/slumped (found/water shots); o.sleep 0..1 = eyes closed, head dropped (end of memory shot).
 *  Use pose.sit for sitting against a palm trunk (found/water), pose.walk = walkPhase(t) when walking. */
export type NenekOpt = { t: number; weak?: number; sleep?: number; seed?: number };
export function nenek(c: C2, p: Pal, x: number, y: number, H: number, fill: string, pose: SidePose, o: NenekOpt): Joints {
  const w = o.weak ?? 0;
  const J = sideFigure(c, x, y, H, fill, { thin: true }, { lean: 0.12 + 0.18 * w, head: 0.1 + 0.25 * w + 0.4 * (o.sleep ?? 0), idle: { t: o.t, seed: o.seed ?? 3, amount: 0.6 }, ...pose });
  // stub: tudung + long skirt silhouette
  const L = J.local; c.save(); c.translate(x, y); c.scale(J.d, 1); c.fillStyle = fill;
  c.beginPath(); c.ellipse(L.head[0], L.head[1], 0.085 * H, 0.09 * H, 0, 0, TAU); c.fill();
  c.beginPath(); c.moveTo(L.hip[0] - 0.08 * H, L.hip[1]); c.lineTo(L.hip[0] + 0.08 * H, L.hip[1]); c.lineTo(L.hip[0] + 0.07 * H, -0.02 * H); c.lineTo(L.hip[0] - 0.09 * H, -0.02 * H); c.closePath(); c.fill();
  c.restore();
  return J;
}

/** THE CHILD ("budak kecil") as Nathiah described it: a small barefoot child (~6-7 years), seen ONLY as a silhouette, never a face.
 *  Child proportions (head ≈ 0.17 of the child's height — anatomically a child, NOT an oversized head), loose shirt, shorts.
 *  o.ghost 0..1 = how "wrong" it reads: edges soften and it doesn't cast light/shadow; it never looks at the camera
 *  except when o.look = 1 (only in the dusk shot). o.beckon 0..1 = slow raised-hand gesture (dusk shot, cue jangan). */
export type BudakOpt = { t: number; ghost?: number; look?: number; beckon?: number; seed?: number };
export function budak(c: C2, p: Pal, x: number, y: number, H: number, fill: string, pose: SidePose, o: BudakOpt): Joints {
  const J = sideFigure(c, x, y, H, fill, { thin: true, hair: true }, { idle: { t: o.t, seed: o.seed ?? 9, amount: 0.3 }, ...pose });
  void isLit(p);
  return J;
}

/** BOMBA (Malaysian firefighter, BBP Pontian Baru): helmet with brim + visor up, turnout jacket with two reflective bands
 *  (bands glow pale in the lit pass), trousers with band, boots, radio on the chest, torch in one hand (o.torch).
 *  Use torchConeOf(J, ...) for the beam. seed varies build/helmet tilt. */
export type BombaOpt = { t: number; seed: number; torch?: boolean };
export function bomba(c: C2, p: Pal, x: number, y: number, H: number, fill: string, pose: SidePose, o: BombaOpt): Joints {
  return sideFigure(c, x, y, H, fill, { jacket: true }, { idle: { t: o.t, seed: o.seed }, ...(o.torch ? { torch: "F", torchOn: 1 } : {}), ...pose });
}

/** ORANG KAMPUNG (villager helping the search): t-shirt or baju Melayu, kain pelikat or trousers, kopiah or cap (seed decides),
 *  selipar, torch in one hand (o.torch). */
export type KampungOpt = { t: number; seed: number; torch?: boolean };
export function orangKampung(c: C2, p: Pal, x: number, y: number, H: number, fill: string, pose: SidePose, o: KampungOpt): Joints {
  return sideFigure(c, x, y, H, fill, hash(o.seed * 3.1) < 0.5 ? { peci: true, sarung: true } : { hair: true }, { idle: { t: o.t, seed: o.seed }, ...(o.torch ? { torch: "F", torchOn: 1 } : {}), ...pose });
}

/** PEKERJA KEBUN SAWIT (the oil-palm worker at Parit Wakaf who heard the sound and found her; 50): long-sleeve work shirt,
 *  towel hanging from a cap over the neck, rubber boots (but kasut getah), gloves, and an EGREK (long aluminium pole, ≈ 1.6 x his height,
 *  with a curved sickle blade at the tip) carried over the shoulder (tool "egrek") or set down ("none"). Holds a water bottle with gripF "glass" in shot water. */
export type PekerjaOpt = { t: number; tool?: "egrek" | "none"; seed?: number };
export function pekerja(c: C2, p: Pal, x: number, y: number, H: number, fill: string, pose: SidePose, o: PekerjaOpt): Joints {
  return sideFigure(c, x, y, H, fill, { jacket: true }, { idle: { t: o.t, seed: o.seed ?? 5 }, ...pose });
}

/** OIL PALM (kelapa sawit), side view. (x, y) = trunk base on the ground; h = trunk height to the crown centre (crown adds ≈ 0.9 h of fronds).
 *  Trunk covered in old frond bases ("boots") with ferns growing in them; crown of ~22 arching fronds with leaflets; fruit bunches under the crown.
 *  o.sway = breeze multiplier (types.breeze). Deterministic (seed). Draw in BOTH passes with the pass fill. */
export type SawitOpt = { t: number; seed: number; sway?: number; fruit?: boolean };
export function sawit(c: C2, p: Pal, x: number, y: number, h: number, fill: string, o: SawitOpt): void {
  const sw = (o.sway ?? 1) * 0.04;
  c.save(); c.fillStyle = fill; c.strokeStyle = fill; c.lineCap = "round";
  c.beginPath(); c.moveTo(x - 0.06 * h, y); c.lineTo(x - 0.05 * h, y - h); c.lineTo(x + 0.05 * h, y - h); c.lineTo(x + 0.06 * h, y); c.closePath(); c.fill();
  for (let i = 0; i < 18; i++) {
    const a = -Math.PI / 2 + (i / 17 - 0.5) * 3.4 + sw * Math.sin(o.t * 0.9 + i + o.seed), L = h * (0.75 + 0.2 * hash(o.seed * 7 + i));
    c.lineWidth = 0.012 * h; c.beginPath(); c.moveTo(x, y - h);
    c.quadraticCurveTo(x + Math.cos(a) * L * 0.5, y - h + Math.sin(a) * L * 0.5 - 0.2 * L, x + Math.cos(a) * L, y - h + Math.sin(a) * L + 0.25 * L); c.stroke();
  }
  c.restore();
}

/** water bottle (plastic, 500 ml) for shot water. (x, y) = cap; h = bottle height px (≈ 0.11 of the holder's height); ang = tilt from upright (rad); level 0..1 */
export function botol(c: C2, p: Pal, x: number, y: number, h: number, ang: number, level: number): void {
  c.save(); c.translate(x, y); c.rotate(ang);
  c.fillStyle = isLit(p) ? "rgba(225,232,236,0.55)" : "rgba(60,80,110,0.4)"; c.fillRect(-0.18 * h, 0.08 * h, 0.36 * h, 0.92 * h);
  c.fillStyle = isLit(p) ? "rgba(150,190,210,0.5)" : "rgba(50,70,100,0.4)"; c.fillRect(-0.18 * h, (1 - 0.92 * level) * h, 0.36 * h, 0.92 * level * h);
  c.fillStyle = p.ink; c.fillRect(-0.09 * h, 0, 0.18 * h, 0.09 * h); c.restore();
}

/** torch cone for any figure drawn with torch: "F"/"B" (bomba, orangKampung): origin at the lens, along the torch axis. */
export function torchConeOf(J: Joints, len: number, w: number, i: number, col: RGB = TORCH, beam = 0.8): Light | null {
  return rigTorchCone(J, len, w, i, col, beam);
}
