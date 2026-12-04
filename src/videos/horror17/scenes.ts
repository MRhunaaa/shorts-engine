// Shot index for horror17: A + B shot files. Namespace imports so a half-written shot file (missing export while an agent edits it)
// does not break the shared bundle for the other agents.
import { TL, Shot } from "./types";
import * as A from "./scenesA";
import * as B from "./scenesB";
export type { Shot, Light, Cam } from "./types";
const pick = (m: unknown, k: string): Shot[] => ((m as Record<string, Shot[] | undefined>)[k] ?? []);
export const SHOTS: Shot[] = [...pick(A, "SHOTS_A"), ...pick(B, "SHOTS_B")].sort((x, y) => x.a - y.a);
export const TOTAL_S = TL.total;
export const shotAt = (t: number) => SHOTS.find((s) => t >= s.a && t < s.b) ?? SHOTS[SHOTS.length - 1];
