// CAST for Horror5 "Pokok Terap". CONTRACT: exported signatures are FIXED (shot agents call them now). Bodies marked STUB are replaced
// by the cast owner (agent "h5 A") with detailed woodcut versions (same signatures, anchors and sizes), like horror4/cast.ts.
// (x, y) = point on the ground under the hip (rig convention). H = standing height in px of THAT person (SIZE.remaja × adult for the teen).
import { C2, Pal } from "../horror1/paint";
import { sideFigure, SidePose, Joints } from "../horror2/rig";
export type { SidePose, Joints } from "../horror2/rig";
// reused, already detailed: villagers (seed variety, torch), the Malaysian bomba, torch cones, oil palm (background estates in Kelantan)
export { orangKampung, bomba, torchConeOf, sawit } from "../horror4/cast";
export type { KampungOpt, BombaOpt } from "../horror4/cast";

/** THE TEEN (13, never named on screen, never a readable face: side silhouette only): slim boy, t-shirt, shorts or track pants, rubber
 *  sandals, short hair. o.weak 0..1 = exhausted/confused (bridge shot), o.sleep 0..1 = eyes closed, head dropped (memory shot). */
export type RemajaOpt = { t: number; weak?: number; sleep?: number; seed?: number };
export function remaja(c: C2, p: Pal, x: number, y: number, H: number, fill: string, pose: SidePose, o: RemajaOpt): Joints { // STUB
  return sideFigure(c, x, y, H, fill, { hair: true, thin: true }, { lean: 0.15 * (o.weak ?? 0), head: 0.3 * (o.weak ?? 0) + 0.5 * (o.sleep ?? 0), idle: { t: o.t, seed: o.seed ?? 2 }, ...pose });
}
/** PENGAMAL PERUBATAN ISLAM (8 of them in the story): kopiah or serban, jubah or baju Melayu with sampin, tasbih (prayer beads) in one hand.
 *  o.act: "stand" | "read" (sitting cross-legged on a mat, a Quran on a small rehal stand in front, head bowed) | "azan" (standing, both hands
 *  raised to the ears, head slightly up). seed varies build/headwear. */
export type UstazOpt = { t: number; seed: number; act?: "stand" | "read" | "azan" };
export function ustaz(c: C2, p: Pal, x: number, y: number, H: number, fill: string, pose: SidePose, o: UstazOpt): Joints { // STUB
  return sideFigure(c, x, y, H, fill, { peci: true, sarung: true }, { idle: { t: o.t, seed: o.seed }, ...(o.act === "read" ? { sit: 0.0 } : {}), ...pose });
}
/** POLIS (PDRM officer): dark-blue uniform, cap with badge, belt with radio + baton, boots, torch (o.torch). */
export type PolisOpt = { t: number; seed: number; torch?: boolean };
export function polis(c: C2, p: Pal, x: number, y: number, H: number, fill: string, pose: SidePose, o: PolisOpt): Joints { // STUB
  return sideFigure(c, x, y, H, fill, { jacket: true }, { idle: { t: o.t, seed: o.seed }, ...(o.torch ? { torch: "F", torchOn: 1 } : {}), ...pose });
}
/** POKOK TERAP (Artocarpus odoratissimus / elasticus, ≈ 9 m in the story): straight pale trunk with big plank BUTTRESS ROOTS that form
 *  dark pockets at the base (a child-sized hollow between two buttresses), large leathery leaves, a dense rounded crown, a few hanging
 *  aerial vines, lichen patches, a white cloth tied around the trunk is NOT in the reports: don't add it. (x, y) = trunk base; h = total tree
 *  height in px (9 m: a 1.6 m adult = h × 0.18). o.sway = breeze multiplier. Deterministic; cache static parts per pass like sawit(). */
export type TerapOpt = { t: number; seed?: number; sway?: number };
export function terap(c: C2, p: Pal, x: number, y: number, h: number, fill: string, o: TerapOpt): void { // STUB
  c.save(); c.fillStyle = fill; c.beginPath(); c.moveTo(x - 0.05 * h, y); c.lineTo(x - 0.03 * h, y - 0.6 * h); c.lineTo(x + 0.03 * h, y - 0.6 * h); c.lineTo(x + 0.05 * h, y); c.closePath(); c.fill();
  c.beginPath(); c.ellipse(x, y - 0.75 * h, 0.3 * h, 0.22 * h, 0, 0, Math.PI * 2); c.fill();
  for (const s of [-1, 1]) { c.beginPath(); c.moveTo(x, y - 0.18 * h); c.lineTo(x + s * 0.16 * h, y); c.lineTo(x + s * 0.02 * h, y); c.closePath(); c.fill(); }
  c.restore(); void p; void o;
}
