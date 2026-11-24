// QA sheet for the Horror5 cast (composition H5Cast, 1 frame): every character + option in the lit pass on paper, the terap tree with a
// person for scale (adult = 0.18 h), lantern, and a dark-pass strip. Red guides = head top / chin per row; grey = ground.
import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill } from "remotion";
import { PAL, Pal, C2 } from "../horror1/paint";
import { remaja, ustaz, polis, terap, orangKampung, lantern } from "./cast";
import { SIZE } from "./types";
const guides = (c: C2, y: number, H: number, x0 = 0, x1 = 1080) => {
  c.strokeStyle = "rgba(200,30,20,0.6)"; c.lineWidth = 1; c.beginPath(); c.moveTo(x0, y - H); c.lineTo(x1, y - H); c.moveTo(x0, y - 0.87 * H); c.lineTo(x1, y - 0.87 * H); c.stroke();
  c.strokeStyle = "rgba(90,70,50,0.5)"; c.beginPath(); c.moveTo(x0, y); c.lineTo(x1, y); c.stroke();
};
const label = (c: C2, p: Pal, s: string, x: number, y: number) => { c.fillStyle = p.mode === "lit" ? "rgba(60,40,30,0.8)" : "rgba(160,180,210,0.7)"; c.font = "15px monospace"; c.textAlign = "center"; c.fillText(s, x, y); };
export const CastSheet: React.FC = () => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const c = ref.current!.getContext("2d")!, p = PAL.lit, f = p.fig, t = 1.3, H = 300, Hr = H * SIZE.remaja;
    c.fillStyle = p.wall; c.fillRect(0, 0, 1080, 1920);
    // row 1: the teen
    let y = 360; guides(c, y, Hr);
    remaja(c, p, 80, y, Hr, f, {}, { t });
    remaja(c, p, 230, y, Hr, f, { walk: 1.1 }, { t });
    remaja(c, p, 370, y, Hr, f, {}, { t, seed: 1, weak: 1 });
    remaja(c, p, 520, y, Hr, f, { sit: 0.0 }, { t, weak: 1 });
    remaja(c, p, 720, y, Hr, f, { sit: 0.0 }, { t, weak: 1, sleep: 1 });
    remaja(c, p, 930, y, Hr, f, { sit: 0.26 * Hr }, { t, weak: 1 });
    ["remaja", "walk", "shorts weak", "ground weak", "asleep (curled)", "sit weak"].forEach((s, i) => label(c, p, s, [80, 230, 370, 560, 760, 950][i], y + 22));
    // row 2: healers
    y = 760; guides(c, y, H);
    ustaz(c, p, 70, y, H, f, {}, { t, seed: 1 });
    ustaz(c, p, 190, y, H, f, { walk: 2 }, { t, seed: 2 });
    ustaz(c, p, 310, y, H, f, {}, { t, seed: 3, act: "azan" });
    ustaz(c, p, 420, y, H, f, {}, { t, seed: 4, act: "read" });
    ustaz(c, p, 640, y, H, f, {}, { t, seed: 5, act: "read" });
    const Jl = ustaz(c, p, 880, y, H, f, { walk: 0.5, armF: [0.55, 0.9], gripF: "fist" }, { t, seed: 6 });
    lantern(c, p, Jl.AF.ha[0] + 6, Jl.AF.ha[1] + 6, 0.17 * H, f, 1, t);
    ustaz(c, p, 1010, y, H, f, {}, { t, seed: 7 });
    ["ustaz 1", "walk 2", "azan 3", "read 4", "read 5", "lantern 6", "7"].forEach((s, i) => label(c, p, s, [70, 190, 310, 470, 690, 880, 1010][i], y + 22));
    // row 3: police + villagers
    y = 1140; guides(c, y, H, 0, 560);
    polis(c, p, 80, y, H, f, {}, { t, seed: 1, torch: true });
    polis(c, p, 220, y, H, f, { walk: 1.4 }, { t, seed: 2 });
    polis(c, p, 360, y, H, f, { dir: -1 }, { t, seed: 3, torch: true });
    orangKampung(c, p, 480, y, H, f, {}, { t, seed: 1, torch: true });
    ["polis torch", "polis walk", "polis 3", "kampung"].forEach((s, i) => label(c, p, s, [80, 220, 360, 480][i], y + 22));
    // terap with an adult for scale (adult 0.18 h)
    const th = 700, tx = 820, ty = 1500; terap(c, p, tx, ty, th, f, { t }); orangKampung(c, p, tx + 230, ty, 0.18 * th, f, {}, { t, seed: 2 });
    remaja(c, p, tx - 30, ty + 8, 0.18 * th * SIZE.remaja, f, { sit: 0 }, { t, sleep: 1, weak: 1 });
    label(c, p, "terap 700px + adult 0.18h + teen in hollow", tx, ty + 40);
    // dark strip
    const d = PAL.dark; c.fillStyle = d.sky; c.fillRect(0, 1560, 1080, 360);
    y = 1880; remaja(c, d, 90, y, Hr, d.fig, { walk: 2 }, { t }); ustaz(c, d, 230, y, H, d.fig, {}, { t, seed: 2 }); polis(c, d, 360, y, H, d.fig, {}, { t, seed: 1, torch: true });
    terap(c, d, 700, y, 320, d.fig, { t }); terap(c, d, 980, y, 300, "rgba(3,5,10,0.6)", { t, seed: 2 });
    label(c, d, "dark pass", 540, 1590);
  }, []);
  return <AbsoluteFill style={{ background: "#000" }}><canvas ref={ref} width={1080} height={1920} /></AbsoluteFill>;
};
