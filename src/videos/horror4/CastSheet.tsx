// QA sheet for the Horror4 cast (composition H4Cast, 1 frame): every character + options in the lit pass on paper, oil palms, props,
// a "found" mini-scene (crouching pekerja offering the bottle to Nathiah against a trunk) and a dark-pass strip.
// Red guide lines: top of head (y - H) and chin (y - 0.87 H) per row (child row: chin at y - 0.83 H); grey = ground.
import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill } from "remotion";
import { PAL, Pal, C2 } from "../horror1/paint";
import { handAnchor } from "../horror2/rig";
import { nenek, budak, bomba, orangKampung, pekerja, sawit, botol, egrek, torchConeOf } from "./cast";
import { SIZE } from "./types";

const guides = (c: C2, y: number, H: number, x0 = 0, x1 = 1080, chin = 0.87) => {
  c.strokeStyle = "rgba(200,30,20,0.6)"; c.lineWidth = 1; c.beginPath(); c.moveTo(x0, y - H); c.lineTo(x1, y - H); c.moveTo(x0, y - chin * H); c.lineTo(x1, y - chin * H); c.stroke();
  c.strokeStyle = "rgba(90,70,50,0.5)"; c.beginPath(); c.moveTo(x0, y); c.lineTo(x1, y); c.stroke();
};
const label = (c: C2, p: Pal, s: string, x: number, y: number) => { c.fillStyle = p.mode === "lit" ? "rgba(60,40,30,0.8)" : "rgba(160,180,210,0.7)"; c.font = "15px monospace"; c.textAlign = "center"; c.fillText(s, x, y); };
const band = (c: C2, y0: number, y1: number, fn: () => void) => { c.save(); c.beginPath(); c.rect(0, y0, 1080, y1 - y0); c.clip(); fn(); c.restore(); };

const sheet = (c: C2) => {
  const p = PAL.lit, f = p.fig, t = 1.3, H = 280;
  c.fillStyle = p.wall; c.fillRect(0, 0, 1080, 1920);
  // row 1: Nathiah + the child
  let y = 380; const Hn = H * SIZE.nenek, Hb = H * SIZE.budak;
  guides(c, y, Hn, 0, 560); guides(c, y, Hb, 600, 1080, 0.83);
  nenek(c, p, 70, y, Hn, f, {}, { t });
  nenek(c, p, 200, y, Hn, f, { walk: 1.1 }, { t });
  nenek(c, p, 290, y, Hn, f, { sit: 0 }, { t, weak: 1 });
  nenek(c, p, 450, y, Hn, f, { sit: 0, dir: 1 }, { t, weak: 1, sleep: 1 });
  budak(c, p, 660, y, Hb, f, {}, { t });
  budak(c, p, 780, y, Hb, f, { walk: 2 }, { t, ghost: 1 });
  budak(c, p, 900, y, Hb, f, {}, { t, look: 1 });
  budak(c, p, 1010, y, Hb, f, {}, { t, look: 1, beckon: 1, ghost: 0.5 });
  ["nenek", "walk", "sit weak", "sleep", "budak", "walk ghost", "look", "beckon"].forEach((s, i) => label(c, p, s, [70, 200, 340, 500, 660, 780, 900, 1010][i], y + 22));
  // row 2: bomba + orang kampung variety
  y = 740; guides(c, y, H);
  const J1 = bomba(c, p, 80, y, H, f, { armF: [0.9, -0.2] }, { t, seed: 1, torch: true });
  bomba(c, p, 240, y, H, f, { walk: 1 }, { t, seed: 2 });
  orangKampung(c, p, 400, y, H, f, {}, { t, seed: 1, torch: true });
  orangKampung(c, p, 540, y, H, f, { walk: 2 }, { t, seed: 2 });
  orangKampung(c, p, 680, y, H, f, {}, { t, seed: 3 });
  orangKampung(c, p, 820, y, H, f, { dir: -1 }, { t, seed: 4 });
  orangKampung(c, p, 960, y, H, f, {}, { t, seed: 6 });
  const cone = torchConeOf(J1, 120, 30, 1); if (cone && cone.k === "cone") { c.strokeStyle = "rgba(200,140,20,0.7)"; c.beginPath(); c.moveTo(cone.ox, cone.oy); c.lineTo(cone.tx, cone.ty); c.stroke(); }
  ["bomba torch", "bomba walk", "kg 1 torch", "kg 2 walk", "kg 3", "kg 4", "kg 6"].forEach((s, i) => label(c, p, s, [80, 240, 400, 540, 680, 820, 960][i], y + 22));
  // row 3: pekerja with egrek (stand / walk), found mini-scene
  y = 1110; guides(c, y, H, 0, 560);
  pekerja(c, p, 400, y, H, f, {}, { t, tool: "egrek" });
  pekerja(c, p, 470, y, H, f, { walk: 0.8, dir: -1 }, { t, tool: "egrek" });
  band(c, 780, 1140, () => {
    sawit(c, p, 1010, y, 330, f, { t, seed: 4, fruit: true });
    const Jn = nenek(c, p, 950, y, Hn, f, { sit: 0, dir: -1, lean: -0.05 }, { t, weak: 1 });
    const mouth: [number, number] = [Jn.head[0] - 0.05 * Hn, Jn.head[1] + 0.035 * Hn];
    const Jp = pekerja(c, p, 690, y, H, f, { sit: 0, reachF: [mouth[0] - 0.03 * H, mouth[1] + 0.02 * H], gripF: "glass" }, { t, tool: "none" });
    const a = handAnchor(Jp, "F"); botol(c, p, a.x - 6, a.y - 0.07 * H, 0.11 * H, 1.1, 0.6);
    egrek(c, p, 560, y - 4, 900, y - 10, H, f, 1);
  });
  label(c, p, "pekerja egrek / walk", 430, y + 22); label(c, p, "found: crouch + botol + egrek on ground", 830, y + 22);
  // row 4: palms + props on paper
  y = 1460; c.strokeStyle = "rgba(90,70,50,0.5)"; c.beginPath(); c.moveTo(0, y); c.lineTo(1080, y); c.stroke();
  sawit(c, p, 130, y, 190, f, { t, seed: 1, fruit: true }); sawit(c, p, 400, y, 150, f, { t, seed: 2 }); sawit(c, p, 640, y, 210, f, { t: 3, seed: 3, fruit: true, sway: 1.3 });
  sawit(c, p, 870, y, 90, "rgba(18,11,8,0.45)", { t, seed: 5 });
  botol(c, p, 1010, 1330, 70, 0, 0.8); botol(c, p, 1050, 1330, 70, 0.6, 0.5);
  // dark-pass strip
  const d = PAL.dark; c.fillStyle = d.wall; c.fillRect(0, 1490, 1080, 430);
  y = 1880; const g = c.createRadialGradient(540, 1700, 0, 540, 1700, 500); g.addColorStop(0, "rgba(40,56,88,0.6)"); g.addColorStop(1, "rgba(40,56,88,0)"); c.fillStyle = g; c.fillRect(0, 1490, 1080, 430);
  sawit(c, d, 900, y, 200, d.fig, { t, seed: 6, fruit: true }); sawit(c, d, 120, y, 160, d.fig, { t, seed: 7 });
  const Hd = 240;
  nenek(c, d, 300, y, Hd * SIZE.nenek, d.fig, { walk: 2.2 }, { t });
  budak(c, d, 440, y, Hd * SIZE.budak, d.fig, { walk: 1.4 }, { t, ghost: 1 });
  bomba(c, d, 580, y, Hd, d.fig, {}, { t, seed: 3, torch: true });
  pekerja(c, d, 760, y, Hd, d.fig, { walk: 2.6 }, { t, tool: "egrek" });
  orangKampung(c, d, 1000, y, Hd, d.fig, {}, { t, seed: 5, torch: true });
  label(c, d, "dark pass", 60, 1515);
};
export const CastSheet: React.FC = () => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => { const c = ref.current!.getContext("2d")!; sheet(c); }, []);
  return <AbsoluteFill style={{ background: "#000" }}><canvas ref={ref} width={1080} height={1920} /></AbsoluteFill>;
};
