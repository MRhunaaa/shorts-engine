// Horror7 shots B: STUB (replaced by the shot agent).
import { Shot, SHOT_RANGE, W, H } from "./types";
const stub = (name: string): Shot => { const [a, b] = SHOT_RANGE(name); return {
  name, a, b, draw: (c, p) => { c.fillStyle = p.sky; c.fillRect(-W, -H, 3 * W, 3 * H); },
  lights: () => [], amb: () => 0.6, cam: () => ({ z: 1.05, cx: W / 2, cy: H / 2, rot: 0 }) }; };
export const SHOTS_B: Shot[] = ["azan", "empty", "nights", "found", "regret", "maghrib", "end"].map(stub);
