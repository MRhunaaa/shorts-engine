// Shot index for Horror4 "Ikut Budak": A = hook, title, village, empty · B = search, nights, sound, found · C = water, memory, route, doubt, dusk, end.
import { TL, Shot } from "./types";
import { SHOTS_A } from "./scenesA";
import { SHOTS_B } from "./scenesB";
import { SHOTS_C } from "./scenesC";
export type { Shot, Light, Cam } from "./types";

export const SHOTS: Shot[] = [...SHOTS_A, ...SHOTS_B, ...SHOTS_C].sort((x, y) => x.a - y.a);
export const TOTAL_S = TL.total;
export const shotAt = (t: number) => SHOTS.find((s) => t >= s.a && t < s.b) ?? SHOTS[SHOTS.length - 1];
