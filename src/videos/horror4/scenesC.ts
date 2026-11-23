// Horror4 shots C: STUB (replaced by the shot agent). Each shot = full Shot object built on types.ts + kit.ts + cast.ts.
import { Shot, SHOT_RANGE, W, H } from "./types";
import { sawit } from "./cast";
const stub = (name: string): Shot => { const [a, b] = SHOT_RANGE(name); return {
  name, a, b,
  draw: (c, p, _u, t) => { c.fillStyle = p.sky; c.fillRect(-W, -H, 3 * W, 3 * H); for (let i = 0; i < 5; i++) sawit(c, p, 100 + i * 220, 1500, 500, p.fig, { t, seed: i }); },
  lights: () => [], amb: () => 0.6, cam: () => ({ z: 1.05, cx: W / 2, cy: H / 2, rot: 0 }) }; };
export const SHOTS_C: Shot[] = ["water","memory","route","doubt","dusk","end"].map(stub);
