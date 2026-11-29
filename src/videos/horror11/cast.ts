// CAST for Horror11 "Kakak" (Tinta Suluh 08). Reuses rig4 casts: horror8 (penyelamat = Bomba, penduduk = villagers, kawan = the
// fathers/young men, phoneHands), horror7 mak (nenek/mother in tudung; act stand | worry | window | pray) and ONE new character: kanak().
// CONTRACT: kanak's signature is FIXED; the cast agent replaces the TEMPORARY body. MINORS: never draw their faces in close-up, never
// distressed; show them from behind / side / at distance, calm.
import { C2, Pal } from "../horror1/paint";
import type { SidePose, Joints } from "../shared/rig4";
import { kawan } from "../horror8/cast";
export * from "../horror8/cast";
export { mak, makWok } from "../horror7/cast";

/** a 5-year-old Malay girl (Sarawak kampung): age "child" proportions via rig4 (sizeFor("child", ...)), simple kampung clothes
 *  (seed variants: t-shirt + skirt, small baju kurung, or a small tudung on one of them), small slippers.
 *  act: walk (small steps, can hold hands: holdF/holdB = this hand is held up and forward as if held by a taller person; the
 *  OTHER girl's hand when side by side), play (crouched by a puddle/drain playing with a stick or leaf), sit (sitting on a rock,
 *  knees up), cold (sitting, arms hugging herself, shoulders up, small shiver synced to t), stand.
 *  holdUp 0..1 = one hand raised up and forward holding NOTHING (the eerie "someone was holding my hand" pose for the kakak shot).
 *  wet 0..1 = rain-darkened clothes, hair strands stuck. NEVER a frightened face; heads turned away or small in frame. */
export type KanakOpt = { t: number; act?: "walk" | "play" | "sit" | "cold" | "stand"; holdUp?: number; wet?: number; seed?: number };
export function kanak(c: C2, p: Pal, x: number, y: number, H: number, fill: string, pose0: SidePose, o: KanakOpt): Joints {
  return kawan(c, p, x, y, H, fill, pose0, { t: o.t, seed: o.seed ?? 3, act: "stand" }); // TEMPORARY
}
