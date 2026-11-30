// CONTRACT for Horror14 "Puteri Bukit Broga" (Tinta Suluh 11): shared by the engine (Horror4.tsx), cast.ts and the shot files (scenesA/B/C.ts).
// Do not change; add helpers in your own file.
import type { C2, Pal } from "../horror1/paint";
import TLJ from "./timeline.json";

export const TL = TLJ as unknown as {
  total: number; voice: [string, number, number, number, string][]; shots: [string, number, number][]; dissolves: number[];
  cues: Record<string, number>; walks: [number, number, number][];
  heart: { from: number; to: number; period: number }; breath: { from: number; to: number; period: number }; crickets: [number, number][]; mist: [number, number, number][];
};
export const CUE = (k: string) => { const v = TL.cues[k]; if (v === undefined) throw new Error("missing cue " + k); return v; };
export const SHOT_RANGE = (name: string): [number, number] => { const s = TL.shots.find((x) => x[0] === name); if (!s) throw new Error("missing shot " + name); return [s[1], s[2]]; };

/** heartbeat pulse 0..1 synced with the heartbeat SFX (lub at from+k*period, dub +0.22 s) */
export const heartPulse = (t: number) => {
  const h = TL.heart; if (t < h.from - 0.1 || t > h.to + 0.5) return 0;
  const q = (((t - h.from) % h.period) + h.period) % h.period;
  const g = (x: number, w: number) => Math.exp(-(x / w) * (x / w));
  return g(q, 0.07) + 0.6 * g(q - 0.22, 0.07);
};
/** walk phase synced with the footstep SFX (a step lands every period/2 from the range start, i.e. when sin(phase) crosses 0);
 *  null outside every walk range in TL.walks. Use it as SidePose.walk for: Azarul hiking (split shot), the SAR line climbing (report shot, starts 1.4 s in), Azarul following small footprints (interview shot, slow, dreamlike). */
export const walkPhase = (t: number) => {
  for (const [a, b, p] of TL.walks) if (t >= a - 0.5 && t < b + 0.5) return (2 * Math.PI * (t - a)) / p;
  return null;
};
/** breathing phase synced with the breath SFX (inhale starts at from+k*period): Azarul inside the cave, uneasy (cave shot) */
export const breathPhase = (t: number) => (2 * Math.PI * (t - TL.breath.from)) / TL.breath.period;
/** crickets audible (1) or silent (0), eased 0.4 s: insects/frogs in the picture (moths, frogs throat, cicada on trunk) may pulse with this */
export const cricketsOn = (t: number) => { let m = 0; for (const [a, b] of TL.crickets) m = Math.max(m, Math.min(1, (t - a) / 0.4, (b - t) / 0.4)); return Math.max(0, m); };

export type RGB = [number, number, number];
export type Light =
  | { k: "spot"; x: number; y: number; r: number; i: number; col: RGB }
  | { k: "cone"; ox: number; oy: number; tx: number; ty: number; w: number; r: number; i: number; col: RGB; beam?: number }; // beam = volumetric haze strength (0..1), engine draws it + dust inside
export type Cam = { z: number; cx: number; cy: number; rot: number };
/** L(depth) re-sets the transform for the following drawing calls: depth 1 = midground (lights live here), <1 background (moves less), >1 foreground (moves more). */
export type Layer = (depth: number) => void;
export type Shot = {
  name: string; a: number; b: number;
  draw: (c: C2, p: Pal, u: number, t: number, L: Layer) => void;
  lights: (u: number, t: number) => Light[];
  amb: (u: number, t: number) => number;
  cam: (u: number, t: number) => Cam;   // slow and eased; the engine adds the handheld drift
  tint?: "red" | "blue";
  dust?: number;                        // dust density in light (0..1)
};
export const W = 1080, H = 1920;
export const WARM: RGB = [255, 214, 160], TORCH: RGB = [255, 236, 200], RED: RGB = [255, 70, 40], MOON: RGB = [150, 180, 255];
/** shared light colours for this story */
export const DUSK: RGB = [255, 168, 120], NOON: RGB = [255, 246, 226], DAWN: RGB = [235, 225, 210], BEACON: RGB = [255, 60, 40], HEADLAMP: RGB = [240, 246, 255];
/** calm torch: gentle breathing brightness + optional smooth dips (no random stutter) */
export const flick = (t: number, dips: number[] = []) => {
  let b = 0.93 + 0.04 * Math.sin(t * 5.3) + 0.03 * Math.sin(t * 11.7 + 1.3);
  for (const d of dips) b *= 1 - 0.6 * Math.exp(-((t - d) / 0.18) * ((t - d) / 0.18));
  return b;
};
/** slow cinematic move: eased value between two times */
export const move = (t: number, t0: number, t1: number, a: number, b: number) => {
  const x = Math.max(0, Math.min(1, (t - t0) / (t1 - t0))); const e = x * x * x * (x * (x * 6 - 15) + 10); return a + (b - a) * e;
};
/** eased with a small overshoot + settle (heads, hands): weight, not robots */
export const settle = (t: number, t0: number, t1: number, a: number, b: number, over = 0.08) => {
  const x = Math.max(0, Math.min(1, (t - t0) / (t1 - t0)));
  const e = x < 1 ? 1 - Math.pow(1 - x, 3) * Math.cos(x * Math.PI * 0.5) + over * Math.sin(x * Math.PI) * (1 - x) * 4 : 1;
  return a + (b - a) * e;
};
/** SIZE BIBLE (fraction of frame height for a standing adult): wide 0.35, medium 0.6, close-up head 0.45 (use rig4 sizeFor). */
export const SIZE = { wide: 0.35 * H, medium: 0.6 * H, closeHead: 0.45 * H };
/** story colours: phone screen glow, Bomba/SAR orange-red beacon, hospital fluorescent, rumour red, jungle dawn green-grey */
export const PHONE: RGB = [170, 205, 255], CLOUD: RGB = [225, 232, 240], SUNRISE: RGB = [255, 200, 160], IR: RGB = [200, 255, 210], HELI: RGB = [255, 250, 235];
/** smooth 0..1 window: rises over r s at a, falls over r s at b */
export const win = (t: number, a: number, b: number, r = 0.35) => Math.max(0, Math.min(1, (t - a) / r)) * Math.max(0, Math.min(1, (b - t) / r));
/** calm breeze through palm fronds (0..~1.3), multiply frond sway by this */
export const breeze = (t: number) => 0.6 + Math.pow(Math.max(0, Math.sin(t * 0.41 + 0.6)), 3) * 0.5 + 0.2 * Math.pow(Math.max(0, Math.sin(t * 1.07 + 1.9)), 2);
/** mist / haze density 0..1 at time t (TL.mist ranges [from, to, density], eased 0.8 s; 0.15 elsewhere): use it for fogBand alpha */
export const mist = (t: number) => { let m = 0.15; for (const [a, b, v] of TL.mist) m = Math.max(m, 0.15 + (v - 0.15) * Math.max(0, Math.min(1, (t - a + 0.4) / 0.8, (b - t + 0.4) / 0.8))); return m; };
