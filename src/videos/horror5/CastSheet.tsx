// QA sheet for the Horror5 cast (composition H5Cast). CAST owner: extend it (all options, dark-pass strip). Red guides = head top / chin.
import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill } from "remotion";
import { PAL, C2 } from "../horror1/paint";
import { remaja, ustaz, polis, terap, orangKampung } from "./cast";
import { SIZE } from "./types";
const guides = (c: C2, y: number, H: number) => { c.strokeStyle = "rgba(200,30,20,0.6)"; c.lineWidth = 1; c.beginPath(); c.moveTo(0, y - H); c.lineTo(1080, y - H); c.moveTo(0, y - 0.87 * H); c.lineTo(1080, y - 0.87 * H); c.stroke(); };
export const CastSheet: React.FC = () => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => { const c = ref.current!.getContext("2d")!, p = PAL.lit, f = p.fig, t = 1.3; c.fillStyle = p.wall; c.fillRect(0, 0, 1080, 1920);
    let y = 600, H = 360; guides(c, y, H);
    remaja(c, p, 120, y, H * SIZE.remaja, f, {}, { t }); remaja(c, p, 300, y, H * SIZE.remaja, f, { walk: 1 }, { t }); remaja(c, p, 480, y, H * SIZE.remaja, f, { sit: 0.0 }, { t, weak: 1 });
    orangKampung(c, p, 700, y, H, f, {}, { t, seed: 1, torch: true }); polis(c, p, 900, y, H, f, {}, { t, seed: 1, torch: true });
    y = 1150; guides(c, y, H);
    ustaz(c, p, 150, y, H, f, {}, { t, seed: 1 }); ustaz(c, p, 400, y, H, f, {}, { t, seed: 2, act: "read" }); ustaz(c, p, 650, y, H, f, {}, { t, seed: 3, act: "azan" });
    terap(c, p, 700, 1880, 640, f, { t });
  }, []);
  return <AbsoluteFill style={{ background: "#000" }}><canvas ref={ref} width={1080} height={1920} /></AbsoluteFill>;
};
