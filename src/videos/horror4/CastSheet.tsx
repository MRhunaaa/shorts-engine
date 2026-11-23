// QA sheet for the Horror4 cast (composition H4Cast, 1 frame): every character in the lit pass on paper + a dark-pass strip.
// Red guide lines: top of head (y - H) and chin (y - 0.87 H) per row; grey = ground. (CAST agent: extend this sheet.)
import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill } from "remotion";
import { PAL, Pal, C2 } from "../horror1/paint";
import { nenek, budak, bomba, orangKampung, pekerja, sawit, botol } from "./cast";
import { SIZE } from "./types";

const guides = (c: C2, y: number, H: number, x0 = 0, x1 = 1080) => {
  c.strokeStyle = "rgba(200,30,20,0.6)"; c.lineWidth = 1; c.beginPath(); c.moveTo(x0, y - H); c.lineTo(x1, y - H); c.moveTo(x0, y - 0.87 * H); c.lineTo(x1, y - 0.87 * H); c.stroke();
  c.strokeStyle = "rgba(90,70,50,0.5)"; c.beginPath(); c.moveTo(x0, y); c.lineTo(x1, y); c.stroke();
};
const label = (c: C2, p: Pal, s: string, x: number, y: number) => { c.fillStyle = p.mode === "lit" ? "rgba(60,40,30,0.8)" : "rgba(160,180,210,0.7)"; c.font = "15px monospace"; c.textAlign = "center"; c.fillText(s, x, y); };
const sheet = (c: C2, p: Pal) => {
  c.fillStyle = p.wall; c.fillRect(0, 0, 1080, 1920); const f = p.fig, t = 1.3;
  let y = 520, H = 330; guides(c, y, H);
  nenek(c, p, 110, y, H * SIZE.nenek, f, { idle: { t, seed: 1 } }, { t });
  nenek(c, p, 300, y, H * SIZE.nenek, f, { walk: 1.1 }, { t });
  nenek(c, p, 480, y, H * SIZE.nenek, f, { sit: 0.0 }, { t, weak: 1 });
  budak(c, p, 680, y, H * SIZE.budak, f, {}, { t });
  budak(c, p, 830, y, H * SIZE.budak, f, { walk: 2 }, { t, ghost: 1 });
  budak(c, p, 980, y, H * SIZE.budak, f, { dir: -1 }, { t, look: 1, beckon: 1 });
  ["nenek", "nenek walk", "nenek sit weak", "budak", "budak walk ghost", "budak beckon"].forEach((s, i) => label(c, p, s, [110, 300, 480, 680, 830, 980][i], y + 22));
  y = 960; guides(c, y, H);
  bomba(c, p, 110, y, H, f, {}, { t, seed: 1, torch: true });
  bomba(c, p, 280, y, H, f, { walk: 1 }, { t, seed: 2 });
  orangKampung(c, p, 450, y, H, f, {}, { t, seed: 1, torch: true });
  orangKampung(c, p, 610, y, H, f, { walk: 2 }, { t, seed: 2 });
  pekerja(c, p, 790, y, H, f, {}, { t, tool: "egrek" });
  pekerja(c, p, 970, y, H, f, { sit: 0.0, lean: 0.4 }, { t, tool: "none" });
  ["bomba torch", "bomba walk", "kampung torch", "kampung walk", "pekerja egrek", "pekerja crouch"].forEach((s, i) => label(c, p, s, [110, 280, 450, 610, 790, 970][i], y + 22));
  y = 1700; c.strokeStyle = "rgba(90,70,50,0.5)"; c.beginPath(); c.moveTo(0, y); c.lineTo(1080, y); c.stroke();
  sawit(c, p, 200, y, 380, f, { t, seed: 1, fruit: true }); sawit(c, p, 560, y, 300, f, { t, seed: 2 }); sawit(c, p, 880, y, 420, f, { t, seed: 3, fruit: true });
  botol(c, p, 1020, 1500, 60, 0.2, 0.7);
};
export const CastSheet: React.FC = () => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => { const c = ref.current!.getContext("2d")!; sheet(c, PAL.lit); }, []);
  return <AbsoluteFill style={{ background: "#000" }}><canvas ref={ref} width={1080} height={1920} /></AbsoluteFill>;
};
