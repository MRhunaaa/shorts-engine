// QA sheet for the Horror7 cast (composition H7Cast). CAST owner: extend it (every option, hands close-ups, walk strip, dark-pass strip).
import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill } from "remotion";
import { PAL } from "../horror1/paint";
import { mak, adik, kakak, orang, ustaz, polis, kapcai, buluh, sizeFor } from "./cast";
export const CastSheet: React.FC = () => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => { const c = ref.current!.getContext("2d")!, p = PAL.lit, f = p.fig, t = 1.3; c.fillStyle = p.wall; c.fillRect(0, 0, 1080, 1920);
    const A = sizeFor("adult", "wide") * 0.5, T = sizeFor("teen", "wide") * 0.5; let y = 560;
    mak(c, p, 100, y, A, f, {}, { t, act: "cook" }); adik(c, p, 260, y, T, f, {}, { t, helmet: "hand" }); kakak(c, p, 420, y, A, f, {}, { t, act: "phone" });
    orang(c, p, 580, y, A, f, {}, { t, seed: 1, torch: true, role: "ayah" }); ustaz(c, p, 740, y, A, f, {}, { t, act: "azan" }); polis(c, p, 900, y, A, f, {}, { t, seed: 2, torch: true });
    y = 1000; kapcai(c, p, 120, y, A * 0.75, f, { t }); buluh(c, p, 750, 1400, 700, f, { t, seed: 1 });
  }, []);
  return <AbsoluteFill style={{ background: "#000" }}><canvas ref={ref} width={1080} height={1920} /></AbsoluteFill>;
};
