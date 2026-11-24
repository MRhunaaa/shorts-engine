// CAST for Horror7 "Beli Telur Waktu Maghrib" (Tinta Suluh 04), built on RIG v4 (../shared/rig4: real hands, foot-locked walk, age
// proportions, hair/tudung/kopiah heads). CONTRACT: exported signatures are FIXED (shot agents call them now); STUB bodies are replaced by the
// CAST agent with detailed woodcut versions (same signatures, anchors, sizes). (x, y) = ground point under the hip; feet touch y exactly (rig4).
// H = that person's standing height in px: use sizeFor(age, shot) from rig4 (adult wide 672 px, medium 1152 px; teen/child scale built in).
import { C2, Pal, hash } from "../horror1/paint";
import { sideFigure, SidePose, Joints, Look, torchCone } from "../shared/rig4";
import { Light, TORCH, RGB } from "./types";
export type { SidePose, Joints } from "../shared/rig4";
export { sizeFor, walkDistance, strideLength, footPlant, drawHand, drawHead, ropeLine, handAnchor } from "../shared/rig4";
const isLit = (p: Pal) => p.mode === "lit";

/** MAK (the mother, ~50): tudung bawal, baju kurung kedah (short tunic) with a sarong, an apron at the stove; o.act "cook" (stirring a wok
 *  with a sudip in the front hand: gt drives the stir), "worry" (hands clasped at the chest), "pray" (seated, for solat hajat), "window" (one hand on the sill). */
export type MakOpt = { t: number; act?: "stand" | "cook" | "worry" | "pray" | "window"; seed?: number };
export function mak(c: C2, p: Pal, x: number, y: number, H: number, fill: string, pose: SidePose, o: MakOpt): Joints { // STUB
  const look: Look = { age: "adult", hairStyle: "tudung", fem: true };
  return sideFigure(c, x, y, H, fill, look, { idle: { t: o.t, seed: o.seed ?? 4 }, ...(o.act === "pray" ? { posture: "seiza", gripF: "pray", gripB: "pray" } : {}), ...pose });
}
/** ADIK (the son, 17; never named; face never readable): t-shirt, track pants or shorts, selipar; o.helmet = open-face helmet on the head
 *  (riding) or held in the back hand ("hand"); o.weak 0..1 + o.dazed 0..1 for the found shot (head down, slow blinks). */
export type AdikOpt = { t: number; helmet?: "head" | "hand" | "none"; weak?: number; dazed?: number; seed?: number };
export function adik(c: C2, p: Pal, x: number, y: number, H: number, fill: string, pose: SidePose, o: AdikOpt): Joints { // STUB
  return sideFigure(c, x, y, H, fill, { age: "teen", hairStyle: o.helmet === "head" ? "helmet" : "short" }, { idle: { t: o.t, seed: o.seed ?? 2 }, ...pose });
}
/** KAKAK (the elder sister who shared the story, ~25; never named on screen): tudung sarung, t-shirt + kain batik; o.act "listen" (head turned to
 *  the window), "phone" (calling the brother: phone grip at the ear/face). */
export type KakakOpt = { t: number; act?: "stand" | "listen" | "phone" | "pray"; seed?: number };
export function kakak(c: C2, p: Pal, x: number, y: number, H: number, fill: string, pose: SidePose, o: KakakOpt): Joints { // STUB
  return sideFigure(c, x, y, H, fill, { age: "adult", hairStyle: "tudung", fem: true }, { idle: { t: o.t, seed: o.seed ?? 6 }, ...(o.act === "phone" ? { gripF: "phone" } : {}), ...pose });
}
/** AYAH / JIRAN (father + neighbours searching): seed varies kopiah/peci/cap/bare head, t-shirt or baju Melayu, kain pelikat or trousers, selipar; o.torch = torch in the front hand. */
export type OrangOpt = { t: number; seed: number; torch?: boolean; role?: "ayah" | "jiran" };
export function orang(c: C2, p: Pal, x: number, y: number, H: number, fill: string, pose: SidePose, o: OrangOpt): Joints { // STUB
  const hs = (["kopiah", "peci", "cap", "short", "balding"] as const)[Math.floor(hash(o.seed * 3.7) * 5)];
  return sideFigure(c, x, y, H, fill, { age: o.role === "ayah" ? "adult" : "adult", hairStyle: o.role === "ayah" ? "kopiah" : hs }, { idle: { t: o.t, seed: o.seed }, ...(o.torch ? { torch: "F", torchOn: 1 } : {}), ...pose });
}
/** USTAZ (the neighbour who searched with them): jubah + kopiah or serban, short beard, tasbih; o.act "azan" (hands at the ears via grip "ear", head up, jaw open),
 *  "point" (pointing the torch at the motorbike), "stand", "pray". */
export type UstazOpt = { t: number; act?: "stand" | "azan" | "point" | "pray"; seed?: number; torch?: boolean };
export function ustaz(c: C2, p: Pal, x: number, y: number, H: number, fill: string, pose: SidePose, o: UstazOpt): Joints { // STUB
  const g = o.act === "azan" ? { gripF: "ear" as const, gripB: "ear" as const, head: -0.15, jaw: 0.6 } : o.act === "pray" ? { posture: "seiza" as const, gripF: "pray" as const, gripB: "pray" as const } : {};
  return sideFigure(c, x, y, H, fill, { age: "adult", hairStyle: "kopiah" }, { idle: { t: o.t, seed: o.seed ?? 8 }, ...(o.torch ? { torch: "F", torchOn: 1 } : {}), ...g, ...pose });
}
/** PIHAK BERKUASA (police / civil defence searchers, day 2-10): uniform, cap, radio, torch. */
export type PolisOpt = { t: number; seed: number; torch?: boolean };
export function polis(c: C2, p: Pal, x: number, y: number, H: number, fill: string, pose: SidePose, o: PolisOpt): Joints { // STUB
  return sideFigure(c, x, y, H, fill, { age: "adult", hairStyle: "cap" }, { idle: { t: o.t, seed: o.seed }, ...(o.torch ? { torch: "F", torchOn: 1 } : {}), ...pose });
}
/** KAPCAI (underbone motorbike, e.g. a 110 cc kapcai): side view facing o.dir; (x, y) = ground under the rear wheel axle; L = wheelbase px
 *  (real 1.25 m: for an adult H px, L ≈ 0.75 H). o.headlight / o.tail 0..1 glow, o.spin = wheel rotation (rad), o.lean (rad), o.kick = on the side stand. */
export type KapcaiOpt = { t: number; dir?: 1 | -1; headlight?: number; tail?: number; spin?: number; lean?: number; kick?: boolean; basket?: boolean };
export function kapcai(c: C2, p: Pal, x: number, y: number, L: number, fill: string, o: KapcaiOpt): void { // STUB
  const d = o.dir ?? 1, r = 0.24 * L; c.save(); c.translate(x, y); c.scale(d, 1); c.fillStyle = fill; c.strokeStyle = fill; c.lineWidth = 0.05 * L;
  for (const wx of [0, L]) { c.beginPath(); c.arc(wx, -r, r, 0, Math.PI * 2); c.stroke(); }
  c.beginPath(); c.moveTo(0, -r); c.lineTo(0.45 * L, -0.85 * L); c.lineTo(0.85 * L, -0.95 * L); c.lineTo(L, -r); c.stroke(); c.restore(); void p; void isLit;
}
/** RUMPUN BULUH (bamboo clump by the river): 20-40 culms arching from one base, nodes + sheaths, leaf sprays that sway with o.sway, dead culms,
 *  leaf litter at the base. (x, y) = clump base centre; h = tallest culm height px (real 10-15 m). Cache static parts per pass. */
export type BuluhOpt = { t: number; seed: number; sway?: number };
export function buluh(c: C2, p: Pal, x: number, y: number, h: number, fill: string, o: BuluhOpt): void { // STUB
  c.save(); c.strokeStyle = fill; c.lineWidth = 0.012 * h;
  for (let i = 0; i < 18; i++) { const a = (i / 17 - 0.5) * 0.9 + (o.sway ?? 1) * 0.02 * Math.sin(o.t + i); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.sin(a) * h * 0.4, y - h * 0.6, x + Math.sin(a) * h * 0.9, y - h * Math.cos(a)); c.stroke(); }
  c.restore(); void p;
}
/** torch cone for any figure holding a torch (grip torch) */
export function torchConeOf(J: Joints, len: number, w: number, i: number, col: RGB = TORCH, beam = 0.8): Light | null { return torchCone(J, len, w, i, col, beam) as Light | null; }
