// CAST for Horror10 "Batu Putih" (Tinta Suluh 07). Reuses the horror8 rig4 cast (penyelamat = Bomba/STORM, penduduk = Orang Asli men
// (seed variants; old = Tok Batin), kawan = expedition hikers / malim gunung, phoneHands, bunga) + ONE new character: jaslinda().
// CONTRACT: jaslinda's signature is FIXED; the cast agent replaces the TEMPORARY body.
import { C2, Pal } from "../horror1/paint";
import type { SidePose, Joints } from "../shared/rig4";
import { kawan } from "../horror8/cast";
export * from "../horror8/cast";

/** Jaslinda (49, Malay woman hiker): sport tudung (fitted, chin-length), warm fleece/jacket (she was found still in warm clothing),
 *  trekking pants, hiking shoes, backpack with a rain cover, trekking pole, headlamp optional. act: hike (pole planted with walk phase),
 *  write (crouched, writing in the soil with a stick), drink (cupping water from a stream / tipping a pitcher-plant cup to her mouth),
 *  stagger (exhausted walk, holding a plastic bag of plants and mushrooms), sit (slumped against a root, arms around knees), listen
 *  (head turned sharply, frozen), cry (hands at face, shoulders shaking softly). weak 0..1 (mud, torn sleeve, droop). */
export type JaslindaOpt = { t: number; act?: "hike" | "write" | "drink" | "stagger" | "sit" | "listen" | "cry"; weak?: number; pack?: boolean; headlamp?: boolean; seed?: number };
export function jaslinda(c: C2, p: Pal, x: number, y: number, H: number, fill: string, pose0: SidePose, o: JaslindaOpt): Joints {
  return kawan(c, p, x, y, H, fill, pose0, { t: o.t, seed: 4, act: "stand" }); // TEMPORARY
}
