// CAST for Horror12 "Kari Ayam" (Tinta Suluh 09, SIAPA YANG BAWA? EP 3). Reuses rig4 casts via horror11 (penyelamat = Bomba,
// penduduk = villagers, kawan = young men / Mak Yah's family, mak (horror7) = Hanisah the daughter in tudung) + ONE new character: makcik().
// CONTRACT: makcik's signature is FIXED; the cast agent replaces the TEMPORARY body. The "man and woman" Mak Yah described are NEVER drawn.
import { C2, Pal } from "../horror1/paint";
import type { SidePose, Joints } from "../shared/rig4";
import { mak } from "../horror11/cast";
export * from "../horror11/cast";

/** Mak Yah: Malay woman, 73 (age "elder": slight stoop, slower gait), tudung (bawal style, pinned), long baju kurung kedah or blouse
 *  + batik kain, rubber kampung boots or selipar, optional rattan/plastic basket for vegetables (pucuk paku) and an empty parang sheath.
 *  act: walk (slow elder steps, basket on the arm), search (bent forward scanning the ground, one hand parting fronds), lost (standing,
 *  turning head slowly, hand at chest), sit (sitting on a step/floor, knees up, hands in lap, calm, slightly dazed), peek (standing
 *  half behind a door frame / wall edge, one hand on the frame, looking out), emerge (stepping out of a doorway, one hand on the frame,
 *  squinting at daylight), stand. dazed 0..1 = slower blinks, head tilt, unfocused gaze. basket = carry the basket. */
export type MakcikOpt = { t: number; act?: "walk" | "search" | "lost" | "sit" | "peek" | "emerge" | "stand"; dazed?: number; basket?: boolean; seed?: number };
export function makcik(c: C2, p: Pal, x: number, y: number, H: number, fill: string, pose0: SidePose, o: MakcikOpt): Joints {
  return mak(c, p, x, y, H, fill, pose0, { t: o.t, act: "stand" }); // TEMPORARY
}
