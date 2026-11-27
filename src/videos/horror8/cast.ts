// CAST for Horror8 "Puteri Gunung Singai" (Tinta Suluh 05), built on RIG v4 (../shared/rig4). CONTRACT: exported signatures are FIXED
// (shot agents call them now; the cast agent replaces the TEMPORARY bodies below with full detail, keeping every signature).
// (x, y) = ground point under the hip; feet touch y exactly. H = standing height in px: sizeFor(age, shot) from rig4.
// People: Stanley Kho (22, Chinese Malaysian hiker: cap, quick-dry shirt, backpack, trekking pants, shoes), his friends, Bomba/SAR
// rescuers (helmet, uniform, harness, rope, radio), Bidayuh villagers of Bau (kampung clothes, some with parang sheath / rubber boots),
// his parents (Chinese Malaysian, NO tudung/kopiah), the rumour girl ("puteri", only ever as an ink/smoke silhouette, never solid).
import { C2, Pal } from "../horror1/paint";
import type { SidePose, Joints } from "../shared/rig4";
import { orang as orang7 } from "../horror7/cast";
import { RGB } from "./types";
export type { SidePose, Joints } from "../shared/rig4";
export { sizeFor, walkDistance, strideLength, footPlant, drawHand, drawHead, ropeLine, handAnchor, torchCone } from "../shared/rig4";
export { torchConeOf } from "../horror7/cast";

/** Stanley. act: hike (walking with pack, thumbs in the straps / one hand on a trekking pole), phone (holding phone at chest, looking down),
 *  slump (sitting against a rock/root, weak), cling (on a steep slope, both hands gripping roots, body tilted to the slope), lie (on side,
 *  exhausted), helped (arm over a rescuer's shoulder, stagger), listen (head up, still). weak 0..1 = exhaustion (head droop, shoulders),
 *  pack = backpack on, headlamp = small headlamp on the cap (light comes from the shot's lights). */
export type StanleyOpt = { t: number; act?: "hike" | "phone" | "slump" | "cling" | "lie" | "helped" | "listen"; weak?: number; pack?: boolean; headlamp?: boolean; seed?: number };
export function stanley(c: C2, p: Pal, x: number, y: number, H: number, fill: string, pose0: SidePose, o: StanleyOpt): Joints {
  return orang7(c, p, x, y, H, fill, pose0, { t: o.t, seed: o.seed ?? 3 }); // TEMPORARY
}
/** a friend of Stanley (20s). act: stand, phone (calling), torch (holding a torch forward), point. */
export type KawanOpt = { t: number; seed: number; act?: "stand" | "phone" | "torch" | "point" };
export function kawan(c: C2, p: Pal, x: number, y: number, H: number, fill: string, pose0: SidePose, o: KawanOpt): Joints {
  return orang7(c, p, x, y, H, fill, pose0, { t: o.t, seed: o.seed, torch: o.act === "torch" }); // TEMPORARY
}
/** Bomba / SAR rescuer: helmet with headlamp, uniform with reflective stripes, harness, radio on the chest.
 *  act: stand, torch, radio (hand to the radio at the mouth), rope (both hands on a rope going up-slope), point, help (supporting someone). */
export type PenyelamatOpt = { t: number; seed: number; act?: "stand" | "torch" | "radio" | "rope" | "point" | "help" };
export function penyelamat(c: C2, p: Pal, x: number, y: number, H: number, fill: string, pose0: SidePose, o: PenyelamatOpt): Joints {
  return orang7(c, p, x, y, H, fill, pose0, { t: o.t, seed: o.seed, torch: o.act === "torch" }); // TEMPORARY
}
/** Bidayuh villager (Bau): act: stand, listen (head turned, still), cupEar (hand cupped at the ear), point, call (hands cupped at mouth). */
export type PendudukOpt = { t: number; seed: number; act?: "stand" | "listen" | "cupEar" | "point" | "call"; old?: boolean };
export function penduduk(c: C2, p: Pal, x: number, y: number, H: number, fill: string, pose0: SidePose, o: PendudukOpt): Joints {
  return orang7(c, p, x, y, H, fill, pose0, { t: o.t, seed: o.seed }); // TEMPORARY
}
/** Stanley's parents (Chinese Malaysian, 50s). role ibu (short permed hair, blouse) / bapa (short grey hair, polo shirt).
 *  act: stand, worry (hands clasped), deny (one hand raised palm-out, small head shake synced to t), phone. */
export type KeluargaOpt = { t: number; role: "ibu" | "bapa"; act?: "stand" | "worry" | "deny" | "phone"; seed?: number };
export function keluarga(c: C2, p: Pal, x: number, y: number, H: number, fill: string, pose0: SidePose, o: KeluargaOpt): Joints {
  return orang7(c, p, x, y, H, fill, pose0, { t: o.t, seed: o.seed ?? 5 }); // TEMPORARY
}
/** the rumoured "puteri": a slender girl silhouette with long hair and a long flowing dress, holding out a flower (offer 0..1 = arm
 *  extension). ALWAYS drawn as ink smoke: soft edges, strands drifting, alpha = vis (0..1); dissolve 0..1 breaks it into drifting ink
 *  blots. Facing dir. No face detail (it is hearsay). */
export type PuteriOpt = { t: number; vis: number; offer?: number; dissolve?: number; dir?: 1 | -1 };
export function puteriKatanya(c: C2, p: Pal, x: number, y: number, H: number, o: PuteriOpt): void {
  c.save(); c.globalAlpha = Math.max(0, Math.min(1, o.vis)) * 0.6; c.fillStyle = p.fig; c.beginPath(); c.ellipse(x, y - H * 0.5, H * 0.09, H * 0.5, 0, 0, Math.PI * 2); c.fill(); c.restore(); // TEMPORARY
}
/** wild jungle flower (pink-white, e.g. a ginger/orchid bloom) on a stem; s = flower height px; sway with t. */
export type BungaOpt = { t: number; seed: number; open?: number };
export function bunga(c: C2, p: Pal, x: number, y: number, s: number, o: BungaOpt): void {
  c.save(); c.strokeStyle = p.ink; c.lineWidth = Math.max(1, s * 0.03); c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - s); c.stroke(); c.fillStyle = p.wall; c.beginPath(); c.arc(x, y - s, s * 0.18, 0, Math.PI * 2); c.fill(); c.restore(); // TEMPORARY
}
/** parked car (side view, hatchback / small sedan), length L px, wheels on y. headlight / interior 0..1 glow amounts (lights are added
 *  by the shot), door 0..1 open (driver door, near side). */
export type KeretaOpt = { t: number; dir?: 1 | -1; headlight?: number; door?: number; dusty?: number };
export function kereta(c: C2, p: Pal, x: number, y: number, L: number, fill: string, o: KeretaOpt): void {
  c.save(); c.fillStyle = fill; c.fillRect(x - L / 2, y - L * 0.32, L, L * 0.26); c.restore(); // TEMPORARY
}
/** close-up: two hands holding a smartphone in portrait, phone centre (cx, cy), phone height s px. screen: sent (chat with a photo
 *  bubble + tick marks), nosignal (signal bars empty, "Tiada isyarat"), viral (a social post with a blurry photo, share/like counters
 *  climbing with t), off (dark). glow = screen brightness 0..1. Thumb taps synced to tap times (s). */
export type PhoneOpt = { t: number; screen: "sent" | "nosignal" | "viral" | "off"; glow?: number; taps?: number[]; tilt?: number; seed?: number };
export function phoneHands(c: C2, p: Pal, cx: number, cy: number, s: number, o: PhoneOpt): void {
  c.save(); c.fillStyle = p.ink; c.fillRect(cx - s * 0.24, cy - s / 2, s * 0.48, s); c.restore(); // TEMPORARY
}
/** light colour for phone screens etc. (re-export for convenience) */
export const SCREEN: RGB = [170, 205, 255];
